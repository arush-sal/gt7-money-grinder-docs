# GT7 Money Grinder docs

Source of the documentation site for [GT7 Money Grinder](https://gt7-money-grinder.aru.sh/), built with Hugo and its own theme (`layouts/`, `assets/`; design notes in `DESIGN.md`).

- `master`: the site source. Every push deploys to GitHub Pages through `.github/workflows/pages.yml`.
- `gh-pages`: the old published output; it is no longer the Pages source once Pages is switched to Actions.

`make serve` previews it (Hugo environment `development`), `make test` builds it (`production`, the live URL) and checks the output; needs Hugo v0.172.0. Per-environment settings: `config/<environment>/`.

Live site: https://gt7-money-grinder.aru.sh/
