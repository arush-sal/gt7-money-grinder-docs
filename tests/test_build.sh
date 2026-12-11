#!/usr/bin/env bash
# Checks a production build of the site: tests/test_build.sh [DIR]
#   DIR given: check that already-built output (CI checks what it deploys); else build into a temporary directory.
# Also checks that a development build does not carry the live URL (Hugo environments: config/<env>/).
set -euo pipefail
cd "$(dirname "$0")/.."
LIVE=https://gt7-money-grinder.aru.sh/
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
out=${1:-$tmp/prod}
[[ -n ${1:-} ]] || hugo --minify --environment production -d "$out" >/dev/null

fail=0
need() { [[ -e "$out/$1" ]] || { echo "missing: $1" >&2; fail=1; }; }
for f in index.html docs/index.html LICENSE.txt THIRD_PARTY_NOTICES.txt robots.txt sitemap.xml CNAME; do need "$f"; done
for c in getting-started configuration race-setup troubleshooting faq license; do need "docs/$c/index.html"; done
for g in js/desk.min.*.js js/vendor/three.desk.min.*.js video/monitor.*.mp4; do
  compgen -G "$out/$g" >/dev/null || { echo "missing: fingerprinted $g" >&2; fail=1; }
done
compgen -G "$out/css/site.min.*.css" >/dev/null || { echo "missing: fingerprinted css/site.min.*.css" >&2; fail=1; }
[[ "$(cat "$out/CNAME" 2>/dev/null)" == "gt7-money-grinder.aru.sh" ]] || { echo "CNAME content wrong" >&2; fail=1; }
grep -q "<loc>${LIVE}docs/</loc>" "$out/sitemap.xml" 2>/dev/null || { echo "production sitemap lacks $LIVE" >&2; fail=1; }
# a dev-server baseURL must not leak into the pages (docs/configuration legitimately mentions http://localhost:8080)
if grep -rl --include='*.html' 'localhost:1313' "$out"; then echo "localhost:1313 found in HTML" >&2; fail=1; fi

hugo --environment development -d "$tmp/dev" >/dev/null
grep -q "$LIVE" "$tmp/dev/sitemap.xml" && { echo "development build uses the live URL" >&2; fail=1; }

[[ $fail == 0 ]] && echo ok
exit "$fail"
