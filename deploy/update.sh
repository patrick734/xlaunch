#!/usr/bin/env bash
# Pull the latest code on the VPS, rebuild, restart. Run as root: sudo /opt/xorbit/deploy/update.sh
set -euo pipefail
cd /opt/xorbit
sudo -u xorbit git pull --ff-only
sudo -u xorbit bash -c 'cd indexer && npm ci --no-audit --no-fund'
sudo -u xorbit bash -c 'cd web && npm ci --no-audit --no-fund && npm run build'
systemctl restart xorbit-indexer xorbit-web
systemctl --no-pager --lines=0 status xorbit-indexer xorbit-web
