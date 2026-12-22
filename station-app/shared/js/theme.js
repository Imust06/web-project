/* تطبيق الوضع المحفوظ داخل head قبل رسم الصفحة لمنع الوميض */
(function () {
  var saved = null;
  try { saved = localStorage.getItem('transport-theme'); } catch (e) {}
  var dark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.setAttribute('data-theme', saved || (dark ? 'dark' : 'light'));
})();
