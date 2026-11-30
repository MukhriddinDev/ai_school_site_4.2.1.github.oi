/* Runs before the page is drawn: applies saved theme and hides text until the saved language is loaded. */
(function () {
  try {
    var d = document.documentElement, t = localStorage.getItem('theme');
    if (t !== 'dark' && t !== 'light') {
      t = 'dark';
    }
    d.setAttribute('data-theme', t);
    var l = localStorage.getItem('lang');
    if (l === 'ru' || l === 'en') d.classList.add('i18n-wait');
  } catch (e) {}
})();

/* Shriftlar sahifani to'smasligi uchun (render-blocking emas) keyin qo'shiladi; display=swap tufayli matn darhol ko'rinadi. */
(function () {
  var l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Manrope:wght@600;700;800&family=Onest:wght@400;500;600;700&display=swap';
  document.head.appendChild(l);
})();
