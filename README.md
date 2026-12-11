# GT7 Money Grinder docs

Source of the documentation site for [GT7 Money Grinder](https://github.com/arush-sal/gt7-money-grinder), built with Hugo and its own theme (`layouts/`, `assets/`; design notes in `DESIGN.md`).

- `master`: the site source. Every push deploys to GitHub Pages through `.github/workflows/pages.yml`.
- `gh-pages`: the old published output; it is no longer the Pages source once Pages is switched to Actions.

`make serve` previews it, `make test` builds it and checks the output (needs Hugo v0.172.0).

Live site: https://gt7-money-grinder.aru.sh/
