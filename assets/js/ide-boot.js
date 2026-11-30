/* IDE yuklovchisi: avval brauzer izolyatsiyasini (SharedArrayBuffer) yoqishga urinadi, so'ng IDE skriptlarini yuklaydi. */
(function () {
  'use strict';
  var KEY = 'ais_coi_try', loaded = false;
  function load() {
    if (loaded) return; loaded = true;
    ['assets/js/ide-data.js', 'assets/js/ide.js'].reduce(function (p, src) {
      return p.then(function () { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); });
    }, Promise.resolve()).catch(function () {
      var n = document.getElementById('edLoad'); if (n) n.textContent = 'IDE yuklanmadi. Sahifani yangilang (Ctrl+F5).';
    });
  }
  function tried() { try { return sessionStorage.getItem(KEY) === '1'; } catch (e) { return true; } }
  function mark() { try { sessionStorage.setItem(KEY, '1'); } catch (e) {} }
  if (window.crossOriginIsolated || !('serviceWorker' in navigator) || !window.isSecureContext) { load(); return; }
  navigator.serviceWorker.register('coi-sw.js').then(function (reg) {
    if (navigator.serviceWorker.controller && !tried()) { mark(); location.reload(); return; }
    if (navigator.serviceWorker.controller) { load(); return; }
    var done = false;
    function go() {
      if (done) return; done = true;
      if (!tried()) { mark(); location.reload(); } else load();
    }
    navigator.serviceWorker.addEventListener('controllerchange', go);
    setTimeout(function () { if (!done) { done = true; load(); } }, 5000);
  }).catch(load);
})();
