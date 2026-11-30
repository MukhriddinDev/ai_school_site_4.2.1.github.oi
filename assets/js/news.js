/* AI School — yangiliklar (ommaviy, faqat o'qish). */
(function () {
  'use strict';
  var CFG = window.AIS_CONFIG || {}, BASE = (CFG.apiUrl || '').replace(/\/api\/lead\/?$/, '');
  function $(s) { return document.querySelector(s); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function d(s) { if (window.AISBell) return window.AISBell.fmt(s); try { return new Date(s.replace(' ', 'T') + 'Z').toLocaleDateString('uz-UZ', { year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) { return ''; } }
  function get(p) { return fetch(BASE + p, { mode: 'cors', credentials: 'omit' }).then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || 'x'); return j; }); }); }
  function fail(host, m) { host.textContent = ''; var b = el('div', 'pr-empty'); b.appendChild(el('p', null, m)); host.appendChild(b); }
  document.addEventListener('DOMContentLoaded', function () {
    var grid = $('#newsGrid'), one = $('#newsOne'); if (!grid) return;
    var id = new URLSearchParams(location.search).get('id');
    if (/^\d{1,9}$/.test(id || '')) {
      grid.hidden = true; one.hidden = false;
      get('/api/news/' + id).then(function (j) { var n = j.item; document.title = n.title + ' — AI School'; var h = $('#prTitle'); if (h) h.textContent = n.title; var l = $('#prLead'); if (l) l.textContent = d(n.created_at);
        if (n.has_image) { var im = el('img'); im.alt = n.title; im.src = BASE + '/api/news/' + n.id + '/image'; var c = el('div', 'pr-cover'); c.appendChild(im); one.appendChild(c); }
        one.appendChild(el('p', 'pr-desc', n.body)); if (window.AISBell) window.AISBell.markRead(n.id); var a = el('a', null, '← Barcha yangiliklar'); a.href = 'news.html'; var p = el('p'); p.appendChild(a); one.appendChild(p);
      }).catch(function () { fail(one, 'Yangilik topilmadi.'); });
      return;
    }
    var B = window.AISBell, tools = el('div', 'news-tools'), info = el('p'), ra = el('button', 'btn small', 'Hammasini o‘qildi'); ra.type = 'button'; tools.appendChild(info); tools.appendChild(ra); tools.hidden = true; grid.parentNode.insertBefore(tools, grid);
    var cards = [];
    function paint() { if (!B) return; var u = 0; cards.forEach(function (c) { var r = B.isRead(c.id); c.a.classList.toggle('is-read', r); c.tag.hidden = r; if (!r) u++; }); info.textContent = u ? u + ' ta o‘qilmagan yangilik' : 'Barcha yangiliklar o‘qilgan ✓'; ra.disabled = !u; tools.hidden = !cards.length; }
    ra.addEventListener('click', function () { if (B) { B.load().then(function () { B.markAll(); }).catch(function () { B.markAll(); }); } });
    document.addEventListener('ais:newsread', paint);
    get('/api/news').then(function (j) {
      grid.textContent = ''; if (!j.items.length) { fail(grid, 'Hozircha yangiliklar yo‘q.'); return; }
      j.items.forEach(function (n) { var a = el('a', 'pr-card'); a.href = 'news.html?id=' + n.id; var tag = el('span', 'news-new', 'Yangi'); a.appendChild(tag); cards.push({ id: Number(n.id), a: a, tag: tag });
        a.addEventListener('click', function (e) { if (!B || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); B.open(n.id); }); var t = el('div', 'pr-thumb'); if (n.has_image) { var im = el('img'); im.loading = 'lazy'; im.alt = n.title; im.src = BASE + '/api/news/' + n.id + '/image'; t.appendChild(im); } else t.textContent = 'N'; a.appendChild(t);
        var b = el('div', 'pr-body'); b.appendChild(el('span', 'pr-tag', d(n.created_at))); b.appendChild(el('h3', null, n.title)); b.appendChild(el('p', null, n.excerpt)); a.appendChild(b); grid.appendChild(a); });
      paint();
    }).catch(function () { fail(grid, 'Yangiliklarni yuklab bo‘lmadi. Keyinroq urinib ko‘ring.'); });
  });
})();
