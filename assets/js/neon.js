/* 3D tilt (kartalar) — faqat sichqoncha bor qurilmalarda, harakat kamaytirilmagan bo'lsa */
(function () {
  'use strict';
  if (!window.matchMedia || !matchMedia('(hover:hover) and (pointer:fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var sel = '.card, .stat';
  function bind(el) {
    if (el.classList.contains('tilt')) return;
    el.classList.add('tilt');
    var raf = 0;
    el.addEventListener('pointermove', function (e) {
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty('--ry', ((x - .5) * 10).toFixed(2) + 'deg');
        el.style.setProperty('--rx', ((.5 - y) * 8).toFixed(2) + 'deg');
        el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        el.classList.add('tilting');
      });
    });
    el.addEventListener('pointerleave', function () {
      el.classList.remove('tilting');
      el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg');
    });
  }
  function scan(root) { (root || document).querySelectorAll(sel).forEach(bind); }
  scan();
  if ('MutationObserver' in window) new MutationObserver(function (m) { m.forEach(function (x) { x.addedNodes.forEach(function (n) { if (n.nodeType === 1) { if (n.matches && n.matches(sel)) bind(n); scan(n); } }); }); }).observe(document.body, { childList: true, subtree: true });
})();
