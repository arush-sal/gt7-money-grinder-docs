#!/usr/bin/env bash
# Checks the prose measure in the built stylesheet: tests/test_measure.sh [DIR]
#   DIR given: check that already-built output; else build a production site into a temporary directory.
# Running text stops at about 80 characters (DESIGN.md, Space and shape); tables and code slips keep the column.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
out=${1:-$tmp/prod}
[[ -n ${1:-} ]] || hugo --minify --environment production -d "$out" >/dev/null

fail=0
css=$(cat "$out"/css/site.min.*.css)
[[ $css =~ \.prose\>:is\(p,ul,ol,dl,blockquote\)[^{]*\{max-width:80ch ]] || { echo "no 80ch measure for prose text" >&2; fail=1; }
[[ $css =~ \.prose\>:is\(h2,h3,h4\)\{padding-right:max\(0px,100%\ -\ 80ch\) ]] || { echo "no 80ch measure for prose headings" >&2; fail=1; }
[[ $css =~ (table-wrap|slip|setup)[^{]*\{[^}]*max-width:80ch ]] && { echo "tables, code or the setup sheet are held to the measure" >&2; fail=1; }

[[ $fail == 0 ]] && echo ok
exit "$fail"
