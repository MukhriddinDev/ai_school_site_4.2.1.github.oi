/* AI School — IDE sahifasi uchun "cross-origin isolation" yordamchisi.
   GitHub Pages javob sarlavhalarini o'zgartira olmaydi, shuning uchun faqat ide.html va ide-worker.js javoblariga
   COOP/COEP sarlavhalarini qo'shamiz. Bu SharedArrayBuffer'ni yoqadi: Stop tugmasi (KeyboardInterrupt) va input() to'liq ishlaydi.
   Saytning boshqa sahifalari (YouTube videolar va h.k.) bu service worker tomonidan O'ZGARTIRILMAYDI. */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });

var SAFARI = /^((?!chrome|android).)*safari/i.test(self.navigator.userAgent);

self.addEventListener('fetch', function (e) {
  var r = e.request, u;
  try { u = new URL(r.url); } catch (x) { return; }
  if (u.origin !== self.location.origin) return;
  var p = u.pathname;
  var isPage = r.mode === 'navigate' && (/\/ide(\.html)?\/?$/.test(p));
  var isWorker = /\/assets\/js\/ide-worker\.js$/.test(p);
  if (!isPage && !isWorker) return;
  if (r.cache === 'only-if-cached' && r.mode !== 'same-origin') return;
  e.respondWith(fetch(r).then(function (res) {
    if (!res || res.status === 0 || res.type === 'opaque') return res;
    var h = new Headers(res.headers);
    h.set('Cross-Origin-Embedder-Policy', SAFARI ? 'require-corp' : 'credentialless');
    h.set('Cross-Origin-Opener-Policy', 'same-origin');
    h.set('Cross-Origin-Resource-Policy', 'same-origin');
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
  }).catch(function () { return fetch(r); }));
});
