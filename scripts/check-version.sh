#!/usr/bin/env bash
# The gt7mg release the docs name (params.gt7mgVersion) must equal the one the live installer pins:
# scripts/check-version.sh
set -euo pipefail
cd "$(dirname "$0")/.."
docs=$(sed -n 's/^ *gt7mgVersion: *\(v[0-9][0-9.]*\).*/\1/p' config/_default/hugo.yaml)
live=$(curl -fsSL --retry 3 https://dl.aru.sh/gt7mg/install.sh | sed -n 's/^GT7MG_VERSION=\(v[0-9][0-9.]*\).*/\1/p' | head -1)
if [[ -z $docs || -z $live || $docs != "$live" ]]; then
  echo "docs gt7mgVersion '$docs' != live installer GT7MG_VERSION '$live'" >&2; exit 1
fi
echo "ok $docs"
