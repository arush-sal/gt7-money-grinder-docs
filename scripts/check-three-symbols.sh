#!/usr/bin/env bash
# Every THREE.X used by static/js/desk.js must be exported by scripts/three-entry.js, and nothing more
# (same check as scripts/build-three.sh, without needing node): scripts/check-three-symbols.sh
set -euo pipefail
cd "$(dirname "$0")/.."
used=$(grep -o 'THREE\.[A-Za-z0-9_]*' static/js/desk.js | cut -d. -f2 | sort -u)
listed=$(sed -n '/^export {/,/^}/p' scripts/three-entry.js | tr -c 'A-Za-z0-9_\n' '\n' | grep -vx -e '' -e export -e from -e three | sort -u)
if [[ "$used" != "$listed" ]]; then
  echo "scripts/three-entry.js does not match desk.js:" >&2; diff <(echo "$listed") <(echo "$used") >&2 || true; exit 1
fi
echo ok
