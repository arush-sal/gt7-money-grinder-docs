#!/usr/bin/env bash
# Builds the site into a temporary directory and checks that the expected files are there.
set -euo pipefail
cd "$(dirname "$0")/.."
out=$(mktemp -d); trap 'rm -rf "$out"' EXIT
hugo --minify -d "$out" >/dev/null

fail=0
need() { [[ -e "$out/$1" ]] || { echo "missing: $1" >&2; fail=1; }; }
for f in index.html docs/index.html LICENSE.txt THIRD_PARTY_NOTICES.txt robots.txt sitemap.xml CNAME \
  js/desk.js js/vendor/three.desk.min.js; do need "$f"; done
for c in getting-started configuration race-setup troubleshooting faq license; do need "docs/$c/index.html"; done
compgen -G "$out/video/monitor-*.mp4" >/dev/null || { echo "missing: video/monitor-*.mp4" >&2; fail=1; }
compgen -G "$out/css/site.min.*.css" >/dev/null || { echo "missing: fingerprinted css/site.min.*.css" >&2; fail=1; }
[[ "$(cat "$out/CNAME" 2>/dev/null)" == "gt7-money-grinder.aru.sh" ]] || { echo "CNAME content wrong" >&2; fail=1; }
# a dev-server baseURL must not leak into the pages (docs/configuration legitimately mentions http://localhost:8080)
if grep -rl --include='*.html' 'localhost:1313' "$out"; then echo "localhost:1313 found in HTML" >&2; fail=1; fi

[[ $fail == 0 ]] && echo ok
exit "$fail"
