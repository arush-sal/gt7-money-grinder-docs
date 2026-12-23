#!/usr/bin/env bash
# Checks facts the docs must state (or must not) in a production build: tests/test_content.sh [DIR]
#   DIR given: check that already-built output; else build into a temporary directory.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
out=${1:-$tmp/prod}
[[ -n ${1:-} ]] || hugo --minify --environment production -d "$out" >/dev/null

fail=0
# has PAGE TEXT / hasnt PAGE TEXT: fixed-string search in PAGE's HTML (PAGE relative to the site root)
has()   { grep -qF -- "$2" "$out/$1" || { echo "$1: missing '$2'" >&2; fail=1; }; }
hasnt() { ! grep -qF -- "$2" "$out/$1" || { echo "$1: must not contain '$2'" >&2; fail=1; }; }

rs=docs/race-setup/index.html gs=docs/getting-started/index.html cf=docs/configuration/index.html
ts=docs/troubleshooting/index.html

# payout tiers, the unlock, and the clean race bonus
for s in "315,800" "505,300" "757,950" "Daytona Circuit Experience" "clean race bonus" "car contact"; do has $rs "$s"; done
# car upkeep intervals, and the Known values labelled as fresh-oil power
for s in "20 races" "740 laps" "100 races" "3,700 laps" "Body Rigidity" "556 BHP" "289 BHP"; do has $rs "$s"; done
hasnt $rs "535 BHP"
# requirements: English UI, same network, arm64 untested, winget, start screen
for s in "English" "same network" "arm64" "untested" "winget" "pointer on <strong>Start</strong>"; do has $gs "$s"; done
# command reference
hasnt $cf "run -- -h"
for s in "gt7mg version" "130" "race-MMDD-HHMMSS-n.log" "never rotated" "27 min"; do has $cf "$s"; done
# troubleshooting: the program's exact strings and the apt package names
for s in "PS5 refused Remote Play" "chiaki-ng window is not in front" "chiaki-ng window is minimized" "x11-utils" \
  "tesseract-ocr-eng" "another gt7mg is running" "telemetry collector not found" "collector exited" "cannot confirm the transmission" "warn"; do has $ts "$s"; done
hasnt $ts ".env.local</code> not found"
# Garage and its settings are gone since v2.0.0 (the upgrade note in getting-started still names them)
hasnt $ts "rtps"
hasnt docs/configuration/index.html "RTPS_BIN"
# homepage: the Remote Play stop goes to the pairing step; the card counts the flags right
grep -qE 'href="?[^ >"]*getting-started/#ps5-setup"?>Remote Play' "$out/index.html" || { echo "index.html: Remote Play link" >&2; fail=1; }
hasnt index.html "two flags"

# every page (minified or not: attributes may be unquoted): en-US, American spelling (GT7 labels such as "Fully Customisable" are quoted verbatim), one terminology
for f in $(find "$out" -name '*.html'); do
  p=${f#"$out"/}
  grep -qE '<html lang="?en-US"?[ >]' "$f" || { echo "$p: lang is not en-US" >&2; fail=1; }
  if grep -qiE 'maximis|minimis|licence|colour|behaviour|\btyres?\b' "$f"; then
    echo "$p: British spelling" >&2; fail=1
  fi
  for s in "Ctrl-C" "streetpea/chiaki-ng"; do hasnt "$p" "$s"; done
done

[[ $fail == 0 ]] && echo ok
exit "$fail"
