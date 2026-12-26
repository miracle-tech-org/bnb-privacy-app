#!/usr/bin/env bash
# Builds and (re)starts BNB Privacy on the VPS from the code that is checked out. Run from anywhere:
#   bash /var/bnb-privacy-hackathon/scripts/deploy-vps.sh
#   - installs dependencies, compiles contracts and syncs ABIs + deployed addresses into client and server
#   - builds the web app and publishes it to $WEB_ROOT (default /var/www/payveil)
#   - starts or reloads the API under pm2, without touching other pm2 apps
# Uses the system Node when it is new enough (>= 22); otherwise nvm's Node 22 (servers whose default must stay older).
set -euo pipefail
cd "$(dirname "$0")/.."

node_major() { command -v node >/dev/null && node -p 'process.versions.node.split(".")[0]' || echo 0; }
if [ "$(node_major)" -lt 22 ]; then
  export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
  # shellcheck disable=SC1091
  . "$NVM_DIR/nvm.sh"
  nvm use 22 >/dev/null
fi
export PAYVEIL_NODE="$(command -v node)"
# Prefer the pm2 that already runs this server's apps (on PATH, else an nvm install)
PM2="${PM2:-$(command -v pm2 || ls -d "${NVM_DIR:-$HOME/.nvm}"/versions/node/*/bin/pm2 2>/dev/null | head -1)}"
WEB_ROOT="${WEB_ROOT:-/var/www/payveil}"

[ -f server/.env ] || { echo "✖ server/.env is missing (copy server/.env.example and fill it in)"; exit 1; }
[ -f client/.env ] || { echo "✖ client/.env is missing (copy client/.env.example and fill it in)"; exit 1; }

echo "▶ Node $(node -v), pm2 $PM2, commit $(git rev-parse --short HEAD 2>/dev/null || echo '?')"

echo "▶ Install dependencies"
install_deps() { npm ci --prefix "$1" --no-audit --no-fund "${@:2}" || npm install --prefix "$1" --no-audit --no-fund "${@:2}"; }
install_deps contracts
install_deps client
install_deps server --omit=dev

echo "▶ Build (contracts, ABIs, web app)"
npm run build

echo "▶ Publish web app to $WEB_ROOT"
mkdir -p "$WEB_ROOT"
rm -rf "${WEB_ROOT:?}"/*
cp -r client/dist/. "$WEB_ROOT"/

echo "▶ Start or reload API"
"$PM2" startOrReload ecosystem.config.cjs --update-env
"$PM2" save >/dev/null

port=$(grep -E '^PORT=' server/.env | cut -d= -f2)
for _ in $(seq 1 15); do
  if curl -fsS "http://127.0.0.1:${port:-5000}/api/health"; then echo; echo "✔ BNB Privacy deployed"; exit 0; fi
  sleep 2
done
echo "✖ API did not become healthy; see: $PM2 logs payveil-api"
exit 1
