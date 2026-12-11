#!/usr/bin/env bash
# Checks the theme's output: tests/test_frontend.sh [DIR]
#   DIR given: check that already-built output; else build a production site into a temporary directory.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
out=${1:-$tmp/prod}
[[ -n ${1:-} ]] || hugo --minify --environment production -d "$out" >/dev/null

fail=0
bad() { echo "$1" >&2; fail=1; }
home=$out/index.html

# 404: themed, with the chapter list
grep -Eq 'aria-label="?Chapters' "$out/404.html" 2>/dev/null || bad "404.html missing or without the chapter list"

# desk: no static module script; loaded by import() only after the capability check
grep -Eq '<script[^>]*type=["]?module[^>]*src=' "$home" && bad "home has a static module script (desk must load on demand)"
grep -q 'import(' "$home" || bad "home has no dynamic import of the desk"
# fingerprinted JS with SRI (import map integrity for the dynamically imported modules)
desk=$(compgen -G "$out/js/desk.min.*.js" | head -1 || true)
three=$(compgen -G "$out/js/vendor/three.desk.min.*.js" | head -1 || true)
[[ -n $desk ]] || bad "missing fingerprinted js/desk.min.*.js"
[[ -n $three ]] || bad "missing fingerprinted js/vendor/three.desk.min.*.js"
for f in $desk $three; do
  grep -q "\"/${f#"$out"/}\":\"sha" "$home" || grep -q "\"/${f#"$out"/}\": *\"sha" "$home" || bad "no integrity for ${f#"$out"/}"
done
[[ -e $out/js/desk.js ]] && bad "unminified js/desk.js shipped"
if [[ -n $desk ]]; then
  grep -q 'Layout edit' "$desk" && bad "layout editor shipped in the production desk bundle"
  (( $(wc -l < "$desk") < 20 )) || bad "desk bundle is not minified"
fi
# no hand-hashed video name in the script; video comes from the page
[[ -n $desk ]] && grep -q 'monitor-d77b98ac' "$desk" && bad "video name hard-coded in desk.js"

# logo and touch icon budgets
logo=$(grep -oE 'class="?brand"?[^>]*><img src="?[^" >]*' "$home" | sed -E 's/.*src="?//' || true)
[[ -n $logo && -e $out$logo ]] || bad "brand logo not found ($logo)"
[[ -n $logo && -e $out$logo ]] && (( $(wc -c < "$out$logo") < 8000 )) || bad "logo over 8 KB"
[[ $logo == *.*.* ]] || bad "logo not fingerprinted"
(( $(wc -c < "$out/apple-touch-icon.png") < 25000 )) || bad "apple-touch-icon over 25 KB"

# FAQ questions are headings with ids; long chapters have a contents list
(( $(grep -o '<h2 id=' "$out/docs/faq/index.html" | wc -l) >= 5 )) || bad "FAQ questions are not h2 with ids"
for c in getting-started race-setup; do grep -Eq 'id="?TableOfContents' "$out/docs/$c/index.html" || bad "no contents on $c"; done

# theme toggle: name from its visible text, hidden until the script runs
grep -Eq 'aria-label="?Lights"?[ >]' "$home" && bad "toggle aria-label differs from its visible label"
grep -Eq '<button[^>]*id="?theme"?[^>]*hidden' "$home" || bad "toggle not hidden without JS"

# tables: no generic region labels; no nested aside in the setup sheet
grep -rEq 'aria-label=("Table"|Table[ >])' "$out" --include='*.html' && bad 'tables labelled "Table"'
grep -Eq '<aside class="?side' "$out/docs/race-setup/index.html" && bad "setup sheet has a nested aside"

# wide tables can be scrolled by keyboard without JS: focusable regions in the markup (JS drops that where they fit)
grep -Eq 'class="?table-wrap"?[^>]*tabindex="?0' "$out/docs/configuration/index.html" || bad "table wrappers not focusable without JS"
grep -Eq '<pre[^>]*tabindex="?0' "$out/docs/getting-started/index.html" || bad "code slips not focusable without JS"

# the clipboard's notes on the desk, from data/ (same lines as the owner's original scribbles)
for n in 'Daytona Tri-Oval, 37 laps' 'K20C swap' 'Slow sheet -\u003e lobby' 'Fast sheet -\u003e Start' 'never race on Slow!' \
  'Comfort Hard (Slow)' 'Racing Soft (Fast)' 'Restrictor 70%' 'Rivals: Beat Tomahawk X VGT' 'grid: start from 20' 'R1 = nitrous'; do
  grep -qF "$n" "$home" || bad "clipboard note missing: $n"
done

# setup sheet PP comes from data/beat.yaml
for v in $(grep -E 'setting: PP' data/beat.yaml | grep -oE '[0-9]+\.[0-9]+' | head -2); do
  (( $(grep -o "PP $v" "$out/docs/race-setup/index.html" | wc -l) >= 1 )) || bad "PP $v from data/beat.yaml not on the setup sheet"
done

# American spelling in theme copy (GT7 labels stay verbatim: data/beat.yaml's "Tyres" row)
grep -rniE --exclude-dir=vendor '\b(tyres?|colour|centre|licence|grey)\b' layouts assets/js | grep -v '"Tyres"' && bad "British spelling in theme copy"

[[ $fail == 0 ]] && echo ok
exit "$fail"
