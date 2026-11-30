#!/bin/bash
# Snímek hry v headless Chromiu: dev/shot.sh [vystup.png] [sirka,vyska]
# Knihovny, které v systému chybí (libnspr4, libnss3, libasound2), jsou rozbalené v ~/.local/lib/chromium-libs.
cd "$(dirname "$0")/.."
OUT=${1:-dev/shots/demo.png}; SIZE=${2:-1280,720}
B=$(find ~/.cache/ms-playwright -type f -name chrome-headless-shell | sort | tail -1)
P=$(mktemp -d)
node dev/seed.js > dev/seed.html || exit 1
mkdir -p "$(dirname "$OUT")"
run(){ LD_LIBRARY_PATH=~/.local/lib/chromium-libs timeout 90 "$B" --no-sandbox --disable-gpu --user-data-dir="$P" --window-size=$SIZE "$@" 2>&1 | grep -v -e WARNING -e ERROR; }
run --virtual-time-budget=1000 --dump-dom http://localhost:8007/dev/seed.html >/dev/null
run --virtual-time-budget=${VT:-6000} --screenshot="$OUT" "http://localhost:8007/${HASH}"
rm -rf "$P" dev/seed.html
