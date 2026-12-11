// inline at the end of every page (layouts/baseof.html); its sha256 is in the page CSP
(function () {
  var r = document.documentElement, b = document.getElementById('theme');
  function label() {
    var d = r.dataset.theme === 'dark';
    b.textContent = d ? 'Lights off' : 'Lights on'; // names the current state; also its accessible name
  }
  b.addEventListener('click', function () {
    r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', r.dataset.theme); } catch (e) {}
    label();
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
    var t = null; try { t = localStorage.getItem('theme'); } catch (x) {}
    if (!t) { r.dataset.theme = e.matches ? 'dark' : 'light'; label(); }
  });
  label();
  b.hidden = false; // without JS it could do nothing

  // a table or code slip too wide for the column scrolls: only then is it a region, focusable by keyboard and
  // named after the heading above it ("Install table", "Install code 2")
  function heading(el) {
    for (var n = el; n && n !== document.body; n = n.parentElement)
      for (var p = n.previousElementSibling; p; p = p.previousElementSibling) if (/^H[1-6]$/.test(p.tagName)) return p.textContent.trim();
    return document.title;
  }
  function tables() {
    var seen = {};
    document.querySelectorAll('.table-wrap, .slip pre').forEach(function (w) {
      var h = heading(w.closest('.slip') || w) + (w.tagName === 'PRE' ? ' code' : ' table'); seen[h] = (seen[h] || 0) + 1;
      if (w.scrollWidth > w.clientWidth) {
        w.setAttribute('role', 'region'); w.tabIndex = 0;
        w.setAttribute('aria-label', h + (seen[h] > 1 ? ' ' + seen[h] : ''));
      } else { w.removeAttribute('role'); w.removeAttribute('tabindex'); w.removeAttribute('aria-label'); }
    });
  }
  tables();
  addEventListener('resize', tables);
  if (document.fonts) document.fonts.ready.then(tables);

  document.querySelectorAll('[data-view]').forEach(function (sec) {
    var seg = sec.querySelector('.seg'), note = sec.querySelector('.view-note');
    var notes = { fast: 'Showing the Fast sheet. Race on this one.', slow: 'Showing the Slow sheet. Lobby only, never race on it.', compare: 'Showing both sheets side by side.' };
    seg.hidden = false;
    seg.querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        sec.dataset.view = btn.dataset.v;
        seg.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === btn)); });
        note.textContent = notes[btn.dataset.v];
        tables();
      });
    });
  });
})();
