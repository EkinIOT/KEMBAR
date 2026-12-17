// Pasang tema sebelum halaman digambar supaya tidak berkedip terang lalu gelap.
(function () {
  var saved = null;
  try { saved = localStorage.getItem('kembar-theme'); } catch (e) {}
  var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
})();
