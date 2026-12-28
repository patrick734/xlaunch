#!/usr/bin/env bash
# Pull the latest code on the VPS, rebuild, restart. Run as root: sudo /opt/xlaunch/deploy/update.sh
set -euo pipefail
cd /opt/xlaunch
sudo -u xlaunch git pull --ff-only
sudo -u xlaunch bash -c 'cd indexer && npm ci --no-audit --no-fund'
sudo -u xlaunch bash -c 'cd web && npm ci --no-audit --no-fund && npm run build'
systemctl restart xlaunch-indexer xlaunch-web
systemctl --no-pager --lines=0 status xlaunch-indexer xlaunch-web
