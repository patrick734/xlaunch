# Xorbit

A coin launchpad for [X Layer](https://web3.okx.com/xlayer) (chain 196, gas paid in OKB). No bonding curve: each launch puts a new coin straight into a Uniswap v4 pool with locked liquidity, paired with OKB, in one transaction. Creators set a buy tax and a sell tax that is paid to them in OKB.

Xorbit is an independent project. It is not made by or affiliated with OKX, X Layer or Uniswap.

```
contracts/   Foundry: XorbitToken, XorbitLaunchpad (launcher + Uniswap v4 hook), XorbitRouter
indexer/     Node 22: follows the chain into SQLite, serves JSON + a live event stream
web/         Next.js: launches board, coin pages with charts and trading, two-step launch form, analytics, earnings; light and dark themes
```

**Going live on a server:** see [DEPLOY.md](DEPLOY.md) (Ubuntu VPS, systemd, Caddy with automatic HTTPS).

## How a launch works

1. `XorbitLaunchpad.launch` mints a fixed 1,000,000,000 supply ERC-20 (no owner, no mint, no tax code in the token).
2. It opens an OKB/coin Uniswap v4 pool at the configured starting price (`START_TICK`, about 55 OKB market cap by default, about $4,700 at $85 per OKB).
3. The whole supply goes in as one-sided liquidity from that price upwards. The launchpad owns the position and has no way to remove it, so the liquidity is locked for good.
4. Optionally the creator buys in the same transaction (the dev buy, capped by `MAX_DEV_BUY_WEI`).

## Fees

All fees are taken in OKB by the launchpad, which is the pool's hook:

| Fee | Who gets it | Rules |
| --- | --- | --- |
| Platform fee | Treasury | Owner sets it, up to 2%. Each coin keeps the rate it launched with. |
| Creator fee (buy tax / sell tax) | Coin creator | Set at launch, up to 10% each. The site's launch form sets one creator fee for both sides. The creator can lower them, never raise them. |
| Anti-sniper fee | Treasury | Buys only. Starts at `SNIPE_BPS` (99% by default) at launch, falls to zero over `SNIPE_WINDOW_SECONDS`. The whole fee on a buy never passes 99%; the anti-sniper part shrinks to fit. It goes to the treasury so a creator gains nothing by sniping their own coin. |

Fees are booked as the PoolManager's OKB claim tokens and paid out with `claim(account)`, which anyone can call; the OKB always goes to `account`. Only exact-input swaps are accepted. Coins trade through `XorbitRouter`, or Uniswap's own Universal Router and Quoter.

## Status

- 59 Foundry tests (including fuzz tests) pass against the real Uniswap v4 contracts on a fork of X Layer mainnet.
- The deploy script, then a launch, a buy and a sell through the website, were rehearsed on a local fork of X Layer mainnet.
- **Not audited.** Get an independent audit before putting real money through it.
- Testing uses a fork of X Layer mainnet, where the official Uniswap v4 contracts live.

Uniswap v4 on X Layer mainnet, from [Uniswap's deployment list](https://developers.uniswap.org/docs/protocols/v4/deployments) ("X Layer: 196") and checked on chain:
PoolManager `0x360E68faCcca8cA495c1B759Fd9EEe466db9FB32`, V4Quoter `0x8928074CA1b241D8Ec02815881c1Af11E8bC5219`.

## Contracts

Needs Foundry and Node 22.

```sh
cd contracts
npm ci
git clone --depth 1 --branch v1.10.0 https://github.com/foundry-rs/forge-std lib/forge-std
forge build
XLAYER_RPC_URL=https://rpc.xlayer.tech forge test
node script/export-abi.mjs
```

### Deploy to X Layer mainnet

Copy `contracts/.env.example` to `contracts/.env` and fill in `OWNER` (a multisig) and `TREASURY`. Import the deployer key into an encrypted Foundry keystore (it prompts for the key; never paste it into a file or chat):

```sh
cast wallet import xorbit-deployer --interactive
```

Then:

```sh
cd contracts
set -a; source .env; set +a
forge script script/Deploy.s.sol --rpc-url xlayer --account xorbit-deployer --sender <deployer address> --broadcast
```

Addresses and the deploy block are written to `contracts/deployments/196.json`. Gas is paid in OKB.

## Indexer

```sh
cd indexer
npm ci
cp .env.example .env
npm start
```

Set `LAUNCHPAD` and `START_BLOCK` from the deployments file. API:

- `/coins?sort=trending|mcap|volume|new|active&q=&creator=` (each coin carries a `spark`: market cap after its last 48 trades), `/coins/:token`, `/coins/:token/trades`, `/coins/:token/candles?tf=60`
- `/trades`, `/traders/:address/trades`, `/stats?range=24h|7d|30d|all` (totals, per-hour or per-day series, top coins), `/price` (OKB/USD), `/events` (server-sent events)
- `POST /uploads` and `/img/:hash`: coin pictures and links, see below

Optional settings: `NATIVE_USD` (price sources tried in order: `okx`, `geckoterminal`, `coinbase`, `kraken`, or `off`; only used to show dollar values), `UPLOADS_PER_HOUR` (per visitor), `HIDE_TOKENS` (comma-separated coins to leave out of every list and page, for takedown requests).

**Terminal** (`/terminal`): every coin trading on the chain, from every DEX. The indexer reads pairs, prices and candles from GeckoTerminal's public API (cached, at most `MARKET_CALLS_PER_MIN` requests a minute for the whole site; `MARKET_NETWORK=x-layer`). With `ZEROX_API_KEY` set, coins from other DEXes can be bought and sold with OKB through the 0x Swap API (only if 0x supports X Layer, chain 196; otherwise the terminal shows prices only); the key stays on the server. Every terminal swap carries a protocol fee of `SWAP_FEE_BPS` (default 100 = 1%) in OKB, paid to `SWAP_FEE_RECIPIENT` or, when that is empty, the launchpad treasury. A 0x answer that would send a swap or an approval anywhere but `ZEROX_ALLOWANCE_HOLDER` is refused. Coins launched here keep trading through the launchpad, with no terminal fee on top.

### Coin pictures and links

The launch form sends the picture (shrunk to a 512px square WebP in the browser) and the X, Telegram and website links to `POST /uploads` before the launch transaction. The indexer checks the picture really is a PNG, JPEG, GIF or WebP, normalises the links, and stores them under the SHA-256 of the record. The coin's on-chain `image` field is then `xorbit:<that hash>`, so what the site shows is exactly what the creator committed to on chain. Uploads that no launch used are deleted after two days. Coins launched straight from the contract can still use an `https://` or `ipfs://` image link.

## Site

```sh
cd web
npm ci
cp .env.example .env.local
npm run build
npm start
```

Set `NEXT_PUBLIC_LAUNCHPAD`, `NEXT_PUBLIC_ROUTER` and `NEXT_PUBLIC_API_URL`. `NEXT_PUBLIC_SITE_NAME` sets the name shown everywhere. `NEXT_PUBLIC_SITE_URL` (e.g. https://xorbit.fun) is used for share previews and the sitemap. Optional `NEXT_PUBLIC_OPERATOR`, `NEXT_PUBLIC_CONTACT_EMAIL`, `NEXT_PUBLIC_GOVERNING_LAW`, `NEXT_PUBLIC_X_URL` and `NEXT_PUBLIC_TELEGRAM_URL` fill in the Terms, Privacy and footer. Pages: /docs (fees read live from the contract), /terms, /privacy, plus a first-visit welcome that asks people to accept the Terms. Logo files for socials are in `web/public/brand/`. Wallets: any browser wallet (EIP-6963). Coins without a picture get a generated block pattern. Amounts show in dollars when the indexer has an OKB/USD price, otherwise in OKB. `NEXT_PUBLIC_NATIVE_SYMBOL` (OKB) and `NEXT_PUBLIC_BUY_PRESETS` (0.2,1,2,10) set the coin name and the quick-buy amounts.

## Local demo on a fork

```sh
anvil --fork-url https://rpc.xlayer.tech --port 8547 --block-time 1
```

In another terminal, deploy with `--rpc-url http://127.0.0.1:8547 --unlocked --sender <any address you funded with anvil_setBalance>`, then fill it with demo coins and trades:

```sh
cd indexer
RPC_URL=http://127.0.0.1:8547 LAUNCHPAD=<launchpad> ROUTER=<router> API_URL=http://localhost:8787 npm run seed-fork
```

Point the indexer and the site at `http://127.0.0.1:8547`. Move the fork's `deployments/196.json` out of the repo afterwards so it is never mistaken for a mainnet deployment.
