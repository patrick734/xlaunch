# Putting xLaunch live on a VPS

This sets up one Ubuntu server (22.04 or 24.04) that runs everything:

```
https://yourdomain/        the site      (Next.js, 127.0.0.1:3000)
https://yourdomain/api/    the indexer   (Node, 127.0.0.1:8787)
Caddy in front             HTTPS certificates, renewed automatically
```

Contracts are deployed once, from the same server. Every command block below is meant to be pasted into the VPS shell as root (or prefix with `sudo`).

## Before you start

- A VPS with at least 2 GB RAM (the site build needs it; on 1 GB, add swap first, see the end).
- A domain or subdomain with an **A record pointing at the VPS IP** (Caddy needs this to get the HTTPS certificate). Add the same record for `www`. Remove any parking records, including AAAA ones.
- On Lightsail: attach a **static IP** before setting DNS (the default IP changes when the instance stops), and open **HTTPS (443)** in the instance's firewall next to SSH and HTTP.
- On X Layer mainnet: a **deployer wallet** with a little OKB for gas (0.05 OKB is plenty), an **owner** address (use a multisig, e.g. Safe) and a **treasury** address for platform fees.
- An independent audit of the contracts before real money goes through them.

## 1. Server packages

```sh
apt-get update && apt-get install -y git curl ufw nano gnupg debian-keyring debian-archive-keyring apt-transport-https
curl -fsSL https://deb.nodesource.com/setup_22.x -o /tmp/nodesource_setup.sh
bash /tmp/nodesource_setup.sh
apt-get install -y nodejs
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
apt-get update && apt-get install -y caddy
ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable
node -v
```

`node -v` should print v22.13 or newer.

## 2. A user for xLaunch, and the code

The repo is private, so the server gets its own read-only deploy key.

```sh
useradd --system --create-home --home-dir /var/lib/xlaunch --shell /bin/bash xlaunch
sudo -u xlaunch mkdir -p -m 700 /var/lib/xlaunch/.ssh
sudo -u xlaunch ssh-keygen -t ed25519 -N "" -f /var/lib/xlaunch/.ssh/id_ed25519 -C xlaunch-vps
cat /var/lib/xlaunch/.ssh/id_ed25519.pub
```

Copy the printed line into GitHub: **patrick734/xlaunch → Settings → Deploy keys → Add deploy key** (leave "Allow write access" off). Then:

```sh
mkdir -p /opt/xlaunch && chown xlaunch:xlaunch /opt/xlaunch
sudo -u xlaunch bash -c 'ssh-keyscan github.com >> ~/.ssh/known_hosts && git clone git@github.com:patrick734/xlaunch.git /opt/xlaunch'
```

## 3. Deploy the contracts (once)

Switch to the xlaunch user and install Foundry:

```sh
sudo -iu xlaunch
curl -L https://foundry.paradigm.xyz | bash
~/.foundry/bin/foundryup
export PATH="$HOME/.foundry/bin:$PATH"
cd /opt/xlaunch/contracts
npm ci --no-audit --no-fund
git clone --depth 1 --branch v1.10.0 https://github.com/foundry-rs/forge-std lib/forge-std
forge build
cp .env.example .env
nano .env
```

In `.env` fill in `OWNER` and `TREASURY`. The defaults are: start market cap about 55 OKB, about $4,700 (`START_TICK=167200`), platform fee 1%, anti-sniper 99% falling to 0 over 60 s, launch fee 0.02 OKB, creator buy at launch up to 20 OKB. Save with Ctrl+O, Enter, Ctrl+X.

Run the tests against a fork of live X Layer, then put the deployer key into an encrypted keystore. It asks for the private key and a password; type them there, never into a file or a chat:

```sh
set -a; source .env; set +a
forge test
cast wallet import xlaunch-deployer --interactive
```

Deploy, replacing the address with your deployer wallet's address:

```sh
forge script script/Deploy.s.sol --rpc-url "$XLAYER_RPC_URL" --account xlaunch-deployer --sender 0xYOUR_DEPLOYER_ADDRESS --broadcast
cat deployments/196.json
```

Keep the output: `launchpad`, `router` and `deployBlock` are needed next.

Optional: publish the source on OKLink, X Layer's explorer. It needs a free OKLink API key (oklink.com, account, API); put it in place of YOUR_OKLINK_KEY. If this step fails, the deploy itself still went through:

```sh
forge script script/Deploy.s.sol --rpc-url "$XLAYER_RPC_URL" --resume --verify --verifier oklink --verifier-url https://www.oklink.com/api/v5/explorer/contract/verify-source-code-plugin/XLAYER --verifier-api-key YOUR_OKLINK_KEY --account xlaunch-deployer --sender 0xYOUR_DEPLOYER_ADDRESS
``` The deployer key isn't needed any more, so remove it from the server and go back to root:

```sh
rm ~/.foundry/keystores/xlaunch-deployer
exit
```

## 4. Indexer

```sh
cd /opt/xlaunch/indexer
sudo -u xlaunch npm ci --no-audit --no-fund
sudo -u xlaunch mkdir -p data
sudo -u xlaunch cp .env.example .env
sudo -u xlaunch nano .env
```

Set `LAUNCHPAD` (from deployments/196.json), `START_BLOCK` (its `deployBlock`) and `CORS_ORIGINS=https://yourdomain`. Leave `HOST=127.0.0.1`.

## 5. Site

```sh
cd /opt/xlaunch/web
sudo -u xlaunch npm ci --no-audit --no-fund
sudo -u xlaunch cp .env.example .env.production.local
sudo -u xlaunch nano .env.production.local
```

Set `NEXT_PUBLIC_LAUNCHPAD`, `NEXT_PUBLIC_ROUTER` and `NEXT_PUBLIC_API_URL=https://yourdomain/api`. These are built into the site, so rebuild after any change:

```sh
sudo -u xlaunch npm run build
```

## 6. Start both as services

```sh
cp /opt/xlaunch/deploy/xlaunch-indexer.service /opt/xlaunch/deploy/xlaunch-web.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now xlaunch-indexer xlaunch-web
systemctl --no-pager status xlaunch-indexer xlaunch-web
journalctl -u xlaunch-indexer -n 20 --no-pager
```

Both restart on their own if they crash and start again after a reboot.

## 7. HTTPS with Caddy

Replace `xlaunch.yourdomain.com` with your domain:

```sh
DOMAIN=xlaunch.yourdomain.com
cp /opt/xlaunch/deploy/Caddyfile /etc/caddy/Caddyfile
sed -i "s/xlaunch.example.com/$DOMAIN/g" /etc/caddy/Caddyfile
systemctl reload caddy
curl -s https://$DOMAIN/api/health
```

The last line should print `{"ok":true,...}`. Open `https://yourdomain` in a browser: the terminal loads, and once someone launches, coins and trades appear live.

## Updating later

After new commits are pushed to GitHub:

```sh
/opt/xlaunch/deploy/update.sh
```

It pulls, reinstalls, rebuilds the site and restarts both services.

## Useful

```sh
journalctl -u xlaunch-indexer -f
journalctl -u xlaunch-web -f
systemctl restart xlaunch-indexer xlaunch-web
```

The indexer's database (`/opt/xlaunch/indexer/data`) can always be rebuilt from the chain: stop the indexer, move the `data` folder aside and start it again.

On a 1 GB server, add swap before building the site:

```sh
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
```
