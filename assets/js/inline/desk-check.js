// inline on the home page (layouts/baseof.html); its sha256 is in the page CSP
(function () { /* the desk: a wide window (--desk-min) and WebGL, else the plain sheet; desk.js shows it once drawn */
  var r = document.documentElement, late = false;
  var wide = matchMedia('(min-width: ' + getComputedStyle(r).getPropertyValue('--desk-min').trim() + ')');
  function go() {
    if (!wide.matches) { late = true; return; } // narrow: maybe later, if the window grows
    wide.removeEventListener('change', go);
    try {
      var g = document.createElement('canvas'), x = g.getContext('webgl2') || g.getContext('webgl');
      if (!x) return;
      var l = x.getExtension('WEBGL_lose_context'); if (l) l.loseContext();
    } catch (e) { return; }
    r.classList.add('desk-ok');
    Promise.all([import('three'), import(document.getElementById('desk').dataset.module)])
      .then(function (m) { m[1].default(late); }, function () { r.classList.remove('desk-ok'); });
  }
  wide.addEventListener('change', go);
  go();
})();
