#!/usr/bin/env bash
# Infra/SEO/licence checks on a built site: tests/test_infra.sh [DIR]  (DIR given: already-built output; else build)
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
out=${1:-$tmp/prod}
[[ -n ${1:-} ]] || hugo --minify --environment production -d "$out" >/dev/null

fail=0
bad() { echo "$*" >&2; fail=1; }

# Open Graph / Twitter / theme-color on every page
while IFS= read -r f; do
  for t in 'property=og:title' 'property=og:description' 'property=og:url' 'property=og:type' 'property=og:image' \
    'name=twitter:card' 'name=theme-color' 'name=description'; do
    grep -qE "${t%%=*}=\"?${t#*=}" "$f" || bad "$f: missing $t"
  done
done < <(find "$out" -name index.html)

# JSON-LD on the home page parses and is a SoftwareApplication
ld=$(grep -oE '<script type="?application/ld\+json"?>[^<]*' "$out/index.html" | head -1 | sed 's/^[^>]*>//')
[[ -n $ld ]] || bad "home: no JSON-LD"
python3 -I -c 'import json,sys; d=json.loads(sys.argv[1]); assert d["@type"]=="SoftwareApplication"' "$ld" 2>/dev/null \
  || bad "home: JSON-LD does not parse as SoftwareApplication"

grep -q '^Sitemap: https://' "$out/robots.txt" || bad "robots.txt: no Sitemap: line"
grep -q 'GNU AFFERO GENERAL PUBLIC LICENSE' "$out/LICENSE.txt" || bad "LICENSE.txt is not AGPLv3"
if grep -rIl 'Business Source' "$out"; then bad "Business Source text in output"; fi
grep -q 'three.js' "$out/THIRD_PARTY_NOTICES.txt" || bad "THIRD_PARTY_NOTICES.txt does not list three.js"

# footer edit link points at the page's source file on GitHub
grep -q 'github.com/arush-sal/gt7-money-grinder-docs/edit/master/content/docs/faq.md' "$out/docs/faq/index.html" \
  || bad "faq: edit link is not /edit/master/content/..."

# every page's footer links the privacy policy, and the policy page exists
for f in $(find "$out" -name '*.html'); do
  grep -qE 'href="?[^ >"]*/docs/privacy/"?>Privacy' "$f" || bad "${f#"$out"/}: footer has no Privacy link"
done
grep -q 'localStorage' "$out/docs/privacy/index.html" || bad "privacy page missing or incomplete"

# documented gt7mg version is shown (config params.gt7mgVersion)
v=$(sed -n 's/^ *gt7mgVersion: *\(v[0-9.]*\).*/\1/p' config/_default/hugo.yaml)
[[ -n $v ]] && grep -q "gt7mg $v" "$out/docs/index.html" || bad "documented gt7mg version not shown"

[[ $fail == 0 ]] && echo ok
exit "$fail"
