/* Hujjat haqiqiyligini tekshirish (ommaviy). Ma'lumot faqat serverdan (bazadan) olinadi; matn textContent orqali qo'yiladi. */
(function () {
  'use strict';
  var CFG = window.AIS_CONFIG || {}, BASE = (CFG.apiUrl || '').replace(/\/api\/lead\/?$/, '');
  function el(t, c, txt) { var e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; }
  var out = document.getElementById('vr'), inp = document.getElementById('vn');
  var TYPE = { computer: 'Sertifikat — Kompyuter savodxonligi', ai: 'Sertifikat — Sun‘iy intellekt', general: 'Sertifikat', diploma: 'Diplom' };
  function fmt(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? m[3] + '.' + m[2] + '.' + m[1] : (s || ''); }
  function msg(cls, t) { out.textContent = ''; out.appendChild(el('p', cls, t)); }
  function show(raw) {
    var key = String(raw || '').trim(), isTok = /^[a-f0-9]{32}$/i.test(key);
    if (!isTok) key = key.toUpperCase();
    if (!isTok && !/^[A-Z0-9-]{6,24}$/.test(key)) { msg('warn', 'Raqam formati noto‘g‘ri. Masalan: AIS-2026-0001'); return; }
    if (isTok) key = key.toLowerCase();
    msg('empty', 'Tekshirilmoqda…');
    fetch(BASE + '/api/verify/' + encodeURIComponent(key), { mode: 'cors', credentials: 'omit', cache: 'no-store' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { s: r.status, j: j }; }); })
      .then(function (x) {
        if (x.s === 404) { out.textContent = ''; var b = el('div', 'vres bad'); b.appendChild(el('div', 'vst', '✗ Hujjat topilmadi')); b.appendChild(el('p', null, 'Bu ma’lumot bo‘yicha AI School hujjati bazada yo‘q. Hujjat soxta bo‘lishi yoki raqam/QR noto‘g‘ri kiritilgan bo‘lishi mumkin.')); out.appendChild(b); return; }
        if (x.s === 429) { msg('warn', 'Juda ko‘p so‘rov. Bir daqiqadan keyin qayta urinib ko‘ring.'); return; }
        if (!x.j.ok) { msg('warn', 'Tekshirib bo‘lmadi. Keyinroq urinib ko‘ring.'); return; }
        render(x.j.item);
      }).catch(function () { msg('warn', 'Tarmoq xatosi. Internetni tekshiring.'); });
  }
  function render(c) {
    var ok = c.status === 'active'; out.textContent = '';
    var box = el('article', 'vres ' + (ok ? 'good' : 'bad'));
    var head = el('div', 'vhead'); var img = el('img'); img.src = 'assets/images/favicon.svg'; img.alt = 'AI School logotipi'; img.width = 44; img.height = 44; head.appendChild(img);
    var hb = el('div'); hb.appendChild(el('div', 'vbrand', 'AI SCHOOL')); hb.appendChild(el('div', 'vsub', 'Sun‘iy intellekt va dasturlash markazi')); head.appendChild(hb); box.appendChild(head);
    box.appendChild(el('div', 'vst', ok ? '✓ VALID — hujjat haqiqiy' : '✗ REVOKED — hujjat bekor qilingan'));
    if (!ok) box.appendChild(el('p', null, 'Bu hujjat AI School tomonidan bekor qilingan va haqiqiy deb hisoblanmaydi.'));
    var dl = el('dl', 'kv');
    [['Hujjat turi', TYPE[c.kind === 'diploma' ? 'diploma' : c.type] || 'Sertifikat'], ['O‘quvchining F.I.Sh.', c.full_name], [c.kind === 'diploma' ? 'Ta’lim yo‘nalishi' : 'Kurs', c.program || c.title], ['Hujjat raqami', c.number], ['Berilgan sana', fmt(c.issued_at)], ['Holat', ok ? 'Valid' : 'Revoked']].forEach(function (x) { dl.appendChild(el('dt', null, x[0])); dl.appendChild(el('dd', null, x[1] || '—')); });
    box.appendChild(dl);
    if (c.masked) box.appendChild(el('p', 'hint', 'Maxfiylik uchun ism qisman yashirilgan (raqam bo‘yicha qidiruv). To‘liq ismni ko‘rish uchun hujjatdagi QR-kodni skanerlang.'));
    out.appendChild(box);
  }
  document.getElementById('vf').addEventListener('submit', function (e) { e.preventDefault(); show(inp.value); });
  var q = new URLSearchParams(location.search), id = q.get('id') || q.get('n');
  if (id) { inp.value = id; show(id); }
})();
