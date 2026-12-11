.PHONY: serve build test three

# live preview at http://localhost:1313
serve:
	hugo server

# build the site into public/
build:
	hugo --minify

# build once into a temporary directory and run every tests/test_*.sh against it
test:
	d=$$(mktemp -d) && trap 'rm -rf "$$d"' EXIT && hugo --minify --environment production -d "$$d" >/dev/null && \
	for t in tests/test_*.sh; do echo "== $$t"; bash "$$t" "$$d" || exit 1; done && bash scripts/check-three-symbols.sh

# rebuild static/js/vendor/three.desk.min.js (needs node/npm)
three:
	scripts/build-three.sh
