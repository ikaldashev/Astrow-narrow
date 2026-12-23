#!/usr/bin/env bash
set -euo pipefail
export PATH="$PATH:/usr/local/bin"

ROOT=/volume1/docker/Dockers/website
SITE="$ROOT/astro-narrow"
NAME=my-astro-website
HOST=ikaldashev-blogg.ddnsfree.com
cd "$ROOT"

fetch_cves() {
  [ -d "$SITE/dist" ] || return 0
  # skip if the feed is less than 10 minutes old
  [ -n "$(find "$SITE/dist/cves.json" -mmin -10 2>/dev/null)" ] && return 0
  docker run --rm -v "$SITE":/app -w /app node:22-bookworm node scripts/fetch-cves.mjs \
    || echo "CVE fetch failed, keeping the old feed"
}

# auto mode: only refresh the CVE feed if nothing changed
if [ "${1:-}" = auto ] && [ -f .last-build ]; then
  changed=$(find "$SITE" \( -name node_modules -o -name .astro -o -name dist -o -name 'dist-*' -o -name @eaDir -o -name .pnpm-store \) -prune -o -newer .last-build -print)
  if [ -z "$changed" ]; then fetch_cves; exit 0; fi
fi
mkdir /tmp/astro-deploy.lock 2>/dev/null || exit 0
trap 'rmdir /tmp/astro-deploy.lock' EXIT
touch .build-start

# 1. build into a new folder (the old site keeps running)
rm -rf "$SITE/dist-new"
docker run --rm -v "$SITE":/app -v astro_store:/store -w /app \
  -e CI=true -e COREPACK_ENABLE_DOWNLOAD_PROMPT=0 -e ASTRO_SITE="https://$HOST" \
  node:22-bookworm sh -c "corepack enable && pnpm config set store-dir /store && pnpm install --no-frozen-lockfile && pnpm run build --outDir dist-new"

# 2. swap and restart
rm -rf "$SITE/dist-old"
if [ -d "$SITE/dist" ]; then mv "$SITE/dist" "$SITE/dist-old"; fi
mv "$SITE/dist-new" "$SITE/dist"
cp -p "$SITE/dist-old/cves.json" "$SITE/dist/" 2>/dev/null || true
docker rm -f "$NAME" 2>/dev/null || true
docker run -d --restart unless-stopped --name "$NAME" -p 4321:4321 \
  -v "$SITE":/app -w /app node:22-bookworm \
  sh -c "rm -rf .astro && exec node_modules/.bin/astro preview --host 0.0.0.0 --port 4321 --allowed-hosts $HOST"
mv .build-start .last-build

fetch_cves
