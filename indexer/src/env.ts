import { z } from "zod";

const addr = z.string().regex(/^0x[0-9a-fA-F]{40}$/, "must be a 0x address");

const schema = z.object({
  RPC_URL: z.string().min(1).transform((s) => s.split(",").map((u) => u.trim()).filter(Boolean)),
  CHAIN_ID: z.coerce.number().int().positive().default(196),
  LAUNCHPAD: addr.transform((a) => a as `0x${string}`),
  START_BLOCK: z.coerce.bigint(),
  CONFIRMATIONS: z.coerce.bigint().default(2n),
  BATCH_BLOCKS: z.coerce.bigint().default(1000n),
  POLL_MS: z.coerce.number().int().min(200).default(1500),
  DB_PATH: z.string().default("./data/xlaunch.db"),
  HOST: z.string().default("127.0.0.1"),
  PORT: z.coerce.number().int().default(8787),
  CORS_ORIGINS: z.string().default("http://localhost:3000").transform((s) => s.split(",").map((o) => o.trim())),
  // The chain's native coin (what every pool pairs with and fees are paid in)
  NATIVE_SYMBOL: z.string().regex(/^[A-Z0-9]{2,10}$/).default("OKB"),
  // Where its USD price comes from, tried in order (okx, geckoterminal, coinbase, kraken); "off" shows amounts in the coin only
  NATIVE_USD: z
    .string()
    .default("okx,geckoterminal")
    .transform((s) => (s.trim() === "off" ? [] : s.split(",").map((x) => x.trim()).filter(Boolean)))
    .refine((l) => l.every((x) => ["okx", "geckoterminal", "coinbase", "kraken"].includes(x)), "use okx, geckoterminal, coinbase, kraken or off"),
  // Coin images and links people can upload, per visitor per hour
  UPLOADS_PER_HOUR: z.coerce.number().int().min(0).default(30),
  // Coins to leave out of every list and page (comma-separated token addresses), e.g. after a takedown request
  HIDE_TOKENS: z
    .string()
    .default("")
    .transform((s) => s.split(",").map((a) => a.trim().toLowerCase()).filter(Boolean))
    .refine((l) => l.every((a) => /^0x[0-9a-f]{40}$/.test(a)), "must be comma-separated 0x addresses"),

  // Terminal: every coin trading on the chain, from GeckoTerminal's public API ("" turns the list off)
  MARKET_API_URL: z.string().default("https://api.geckoterminal.com/api/v2").transform((s) => s.replace(/\/+$/, "")),
  MARKET_NETWORK: z.string().regex(/^[a-z0-9-]*$/).default("x-layer"),
  // Requests to that API per minute, shared by all visitors (answers are cached); the free API allows about 30
  MARKET_CALLS_PER_MIN: z.coerce.number().int().min(1).default(25),
  // A Blockscout explorer whose coin pictures fill in when GeckoTerminal has none ("" to skip; X Layer's OKLink is not Blockscout)
  EXPLORER_API_URL: z.string().default("").transform((s) => s.replace(/\/+$/, "")),
  // The wrapped native coin (WOKB on X Layer); a pair quoted the other way round trades its other token
  WETH: addr.default("0xe538905cf8410324e03A5A23C1c177a474D59b2b").transform((a) => a.toLowerCase() as `0x${string}`),

  // Terminal swaps go through the 0x Swap API; without a key the terminal only shows prices
  ZEROX_API_KEY: z.string().default(""),
  ZEROX_API_URL: z.string().default("https://api.0x.org").transform((s) => s.replace(/\/+$/, "")),
  // The only contract a 0x answer may send a swap or an approval to (0x's AllowanceHolder)
  ZEROX_ALLOWANCE_HOLDER: addr.default("0x0000000000001fF3684f28c67538d4D072C22734").transform((a) => a.toLowerCase() as `0x${string}`),
  // Protocol fee on every terminal buy and sell, in basis points (100 = 1%), taken in the native coin
  SWAP_FEE_BPS: z.coerce.number().int().min(0).max(1000).default(100),
  // Who gets it; empty means the launchpad's treasury
  SWAP_FEE_RECIPIENT: z
    .string()
    .default("")
    .refine((a) => a === "" || /^0x[0-9a-fA-F]{40}$/.test(a), "must be a 0x address or empty")
    .transform((a) => a.toLowerCase()),
  // Swap prices and quotes per visitor per hour
  SWAPS_PER_HOUR: z.coerce.number().int().min(1).default(900),
});

export type Env = z.infer<typeof schema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`);
    throw new Error(`Bad indexer settings (see .env.example):\n${lines.join("\n")}`);
  }
  return parsed.data;
}
