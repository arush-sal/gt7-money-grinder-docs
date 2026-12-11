// inline in <head> (layouts/baseof.html): the theme before first paint; its sha256 is in the page CSP
(function () { /* before paint: stored choice, else the system */
  var t = null; try { t = localStorage.getItem('theme'); } catch (e) {}
  document.documentElement.dataset.theme = t || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
})();
