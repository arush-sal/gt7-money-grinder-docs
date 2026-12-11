.PHONY: serve build test three

# live preview at http://localhost:1313
serve:
	hugo server

# build the site into public/
build:
	hugo --minify

# build into a temporary directory and check the output
test:
	bash tests/test_build.sh

# rebuild static/js/vendor/three.desk.min.js (needs node/npm)
three:
	scripts/build-three.sh
