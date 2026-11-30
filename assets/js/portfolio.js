/* Ochiq o'quvchi portfoliosi (faqat tasdiqlangan loyihalar va faol sertifikatlar). */
(function () {
  'use strict';
  var CFG = window.AIS_CONFIG || {}, BASE = (CFG.apiUrl || '').replace(/\/api\/lead\/?$/, '');
  function el(t, c, txt, a) { var e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; if (a) for (var k in a) e.setAttribute(k, a[k]); return e; }
  var out = document.getElementById('pr');
  function fmt(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? m[3] + '.' + m[2] + '.' + m[1] : (s || ''); }
  function bad(t) { out.textContent = ''; out.appendChild(el('p', 'warn card', t)); }
  var m = /[?&]u=([A-Za-z0-9_.-]{3,32})/.exec(location.search); if (!m) { bad('Portfolio topilmadi.'); return; }
  fetch(BASE + '/api/portfolio/' + encodeURIComponent(m[1]), { mode: 'cors', credentials: 'omit' }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { s: r.status, j: j }; }); }).then(function (x) {
    if (x.s === 404) { bad('Bunday o‘quvchi portfoliosi topilmadi.'); return; } if (!x.j.ok) { bad('Yuklab bo‘lmadi.'); return; }
    var j = x.j; document.title = j.student.full_name + ' — portfolio | AI School'; out.textContent = '';
    var hd = el('section', 'card'); hd.appendChild(el('h1', null, j.student.full_name)); hd.appendChild(el('p', 'hint', 'AI School o‘quvchisi' + (j.student.since ? ' · ' + fmt(j.student.since) + ' dan' : '') + ' · Daraja: ' + j.level + ' · ' + j.points + ' ball'));
    if (j.badges.length) { var b = el('div', 'ach'); j.badges.forEach(function (x) { b.appendChild(el('span', 'badge approved', '★ ' + x.name, { title: x.desc })); }); hd.appendChild(b); } out.appendChild(hd);
    var s1 = el('section', 'sec'); s1.appendChild(el('h2', null, 'Loyihalar')); if (!j.projects.length) s1.appendChild(el('p', 'empty card', 'Hali tasdiqlangan loyihalar yo‘q.'));
    var g = el('div', 'pgrid'); j.projects.forEach(function (p) { var c = el('div', 'card pcard'); if (p.has_image) { var im = el('img', 'pimg', null, { alt: p.title, loading: 'lazy' }); im.src = BASE + '/api/projects/' + p.id + '/image'; c.appendChild(im); } c.appendChild(el('h3', null, p.title)); c.appendChild(el('p', 'hint', p.category + (p.tech ? ' · ' + p.tech : ''))); c.appendChild(el('p', null, p.summary));
      var ln = el('div', 'who'); [['GitHub', p.repo_url], ['Demo', p.demo_url]].forEach(function (y) { if (y[1] && /^https:\/\//.test(y[1])) ln.appendChild(el('a', 'btn sm', y[0], { href: y[1], target: '_blank', rel: 'noopener noreferrer' })); }); c.appendChild(ln); g.appendChild(c); }); s1.appendChild(g); out.appendChild(s1);
    if (j.certificates.length) { var s2 = el('section', 'sec'); s2.appendChild(el('h2', null, 'Sertifikatlar')); var cg = el('div', 'ccards'); j.certificates.forEach(function (c) { var d = el('div', 'ccard'); d.appendChild(el('div', 'l', c.number)); d.appendChild(el('div', 'v', c.title)); d.appendChild(el('div', 's', fmt(c.issued_at))); d.appendChild(el('a', 'btn sm', 'Tekshirish', { href: 'verify.html?n=' + encodeURIComponent(c.number) })); cg.appendChild(d); }); s2.appendChild(cg); out.appendChild(s2); }
  }).catch(function () { bad('Tarmoq xatosi. Internetni tekshiring.'); });
})();
