#!/usr/bin/env bash
# Checks the Content-Security-Policy and the markdown output: tests/test_csp.sh [DIR]
#   DIR given: check that already-built output; else build a production site into a temporary directory.
# Every page carries the CSP meta tag, before any script, and every inline script's sha256 is in its script-src.
# Raw HTML in markdown is off: an unminified build (the minifier drops comments) has no "raw HTML omitted".
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
out=${1:-$tmp/prod}
[[ -n ${1:-} ]] || hugo --minify --environment production -d "$out" >/dev/null

fail=0
python3 -I - "$out" <<'PY' || fail=1
import base64, hashlib, html.parser, pathlib, sys

class P(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.csp = None; self.scripts = []; self.early = False; self.styled = []; self._in = None
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'meta' and (a.get('http-equiv') or '').lower() == 'content-security-policy':
            self.csp = a.get('content') or ''
        if tag == 'script':
            if self.csp is None: self.early = True
            self._in = None if 'src' in a else []
        if 'style' in a: self.styled.append(tag)
    def handle_data(self, d):
        if self._in is not None: self._in.append(d)
    def handle_endtag(self, tag):
        if tag == 'script' and self._in is not None:
            self.scripts.append(''.join(self._in)); self._in = None

bad = 0
pages = sorted(pathlib.Path(sys.argv[1]).rglob('*.html'))
for f in pages:
    p = P(); p.feed(f.read_text(encoding='utf-8')); n = f.relative_to(sys.argv[1])
    if p.csp is None: print(f'{n}: no CSP meta tag', file=sys.stderr); bad = 1; continue
    if p.early: print(f'{n}: a script comes before the CSP meta tag', file=sys.stderr); bad = 1
    if p.styled: print(f'{n}: inline style attributes on {sorted(set(p.styled))}', file=sys.stderr); bad = 1
    d = {k: v for k, _, v in (x.strip().partition(' ') for x in p.csp.split(';') if x.strip())}
    for k in ('default-src', 'script-src', 'style-src', 'object-src', 'base-uri', 'form-action'):
        if k not in d: print(f'{n}: CSP lacks {k}', file=sys.stderr); bad = 1
    if 'unsafe-inline' in d.get('script-src', '') or 'unsafe-eval' in d.get('script-src', ''):
        print(f'{n}: script-src is unsafe', file=sys.stderr); bad = 1
    if 'unsafe-inline' in d.get('style-src', ''): print(f'{n}: style-src allows inline styles', file=sys.stderr); bad = 1
    for s in p.scripts:
        h = "'sha256-" + base64.b64encode(hashlib.sha256(s.encode()).digest()).decode() + "'"
        if h not in d.get('script-src', ''): print(f'{n}: inline script {h} not in script-src: {s[:60]!r}', file=sys.stderr); bad = 1
if not pages: print('no pages', file=sys.stderr); bad = 1
sys.exit(bad)
PY

# goldmark's renderer.unsafe: Hugo prints it only when it is on
[[ $(hugo config --environment production | grep -A1 -F '[markup.goldmark.renderer]') != *'unsafe = true'* ]] || { echo "markup.goldmark.renderer.unsafe is not false" >&2; fail=1; }
hugo --environment production -d "$tmp/raw" >/dev/null
if grep -rl --include='*.html' 'raw HTML omitted' "$tmp/raw"; then echo "markdown raw HTML was omitted (above)" >&2; fail=1; fi

[[ $fail == 0 ]] && echo ok
exit "$fail"
