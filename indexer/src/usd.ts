import type { Env } from "./env.ts";

export type UsdPrice = { usd: number; at: number } | null;

type Source = { url: (env: Env) => string; read: (j: any, env: Env) => number };

/** Where the native coin's dollar price can come from. OKB trades on OKX; GeckoTerminal prices the wrapped coin on chain. */
const SOURCES: Record<string, Source> = {
  okx: {
    url: (env) => `https://www.okx.com/api/v5/market/ticker?instId=${env.NATIVE_SYMBOL}-USDT`,
    read: (j) => Number(j?.data?.[0]?.last),
  },
  geckoterminal: {
    url: (env) => `${env.MARKET_API_URL}/simple/networks/${env.MARKET_NETWORK}/token_price/${env.WETH}`,
    read: (j, env) => Number(j?.data?.attributes?.token_prices?.[env.WETH]),
  },
  coinbase: {
    url: (env) => `https://api.coinbase.com/v2/prices/${env.NATIVE_SYMBOL}-USD/spot`,
    read: (j) => Number(j?.data?.amount),
  },
  kraken: {
    url: (env) => `https://api.kraken.com/0/public/Ticker?pair=${env.NATIVE_SYMBOL}USD`,
    read: (j) => Number((Object.values(j?.result ?? {})[0] as any)?.c?.[0]),
  },
};
export const USD_SOURCES = Object.keys(SOURCES);

/**
 * Keeps the native coin's USD spot price fresh (once a minute), trying each source in NATIVE_USD in order. It is only
 * used to show dollar values next to amounts; nothing on chain depends on it. Returns a getter; null until the first answer.
 */
export function startUsd(env: Env, signal: AbortSignal): () => UsdPrice {
  let latest: UsdPrice = null;
  const sources = env.NATIVE_USD.map((name) => [name, SOURCES[name]!] as const);
  if (!sources.length) return () => null;

  const tick = async () => {
    for (const [name, src] of sources) {
      try {
        const res = await fetch(src.url(env), { signal: AbortSignal.timeout(8000), headers: { Accept: "application/json" } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const usd = src.read(await res.json(), env);
        if (!Number.isFinite(usd) || usd <= 0 || usd > 1e7) throw new Error(`odd price ${usd}`);
        latest = { usd, at: Math.floor(Date.now() / 1000) };
        return;
      } catch (e) {
        console.warn(`${env.NATIVE_SYMBOL}/USD from ${name} failed:`, e instanceof Error ? e.message : e);
      }
    }
  };
  void tick();
  const t = setInterval(tick, 60_000);
  t.unref();
  signal.addEventListener("abort", () => clearInterval(t), { once: true });
  // A price older than 15 minutes is treated as unknown rather than shown stale.
  return () => (latest && Date.now() / 1000 - latest.at < 900 ? latest : null);
}
