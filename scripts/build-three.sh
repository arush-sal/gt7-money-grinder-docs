#!/usr/bin/env bash
# Rebuilds assets/js/vendor/three.desk.min.js: three.js tree-shaken to the symbols in scripts/three-entry.js
# (the ones assets/js/desk.js uses), bundled and minified with esbuild (npx). Pinned versions: same input, same file.
# Hugo fingerprints it and maps the bare import 'three' in desk.js to it (import map in layouts/baseof.html).
#   scripts/build-three.sh            needs node/npm; fetches three (temporary directory) and esbuild (npx)
#   scripts/build-three.sh --check    only checks that three-entry.js matches desk.js (no network; for CI)
set -euo pipefail
THREE=0.187.0 ESBUILD=0.28.2
cd "$(dirname "$0")/.."
OUT=assets/js/vendor/three.desk.min.js
# every THREE.X in desk.js must be exported by the entry file, and nothing more
used=$(grep -o 'THREE\.[A-Za-z0-9_]*' assets/js/desk.js | cut -d. -f2 | sort -u)
listed=$(sed -n '/^export {/,/^}/p' scripts/three-entry.js | tr -c 'A-Za-z0-9_\n' '\n' | grep -vx -e '' -e export -e from -e three | sort -u)
if [[ "$used" != "$listed" ]]; then
  echo "scripts/three-entry.js does not match desk.js:" >&2; diff <(echo "$listed") <(echo "$used") >&2 || true; exit 1
fi
if [[ ${1:-} == --check ]]; then echo "three-entry.js matches desk.js"; exit 0; fi
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
npm install -s --no-save --no-audit --no-fund --prefix "$T" "three@$THREE" >/dev/null
cp scripts/three-entry.js "$T/entry.js"
(cd "$T" && npx --yes "esbuild@$ESBUILD" entry.js --bundle --minify --format=esm --target=es2020 --legal-comments=none \
  --log-level=warning --outfile=out.js)
{
  echo "/* three.js r$(cut -d. -f2 <<<"$THREE") (npm three@$THREE), MIT licence (three.LICENSE.txt), (c) 2010-2026 three.js authors. https://threejs.org/"
  echo "   Only the parts desk.js uses (scripts/three-entry.js), tree-shaken and minified with esbuild $ESBUILD."
  echo "   Rebuild: scripts/build-three.sh */"
  cat "$T/out.js"
} > "$OUT"
echo "$OUT: $(wc -c < "$OUT") bytes, $(gzip -9c "$OUT" | wc -c) gzip"
