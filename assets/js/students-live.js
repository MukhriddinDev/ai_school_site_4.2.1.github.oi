/* AI School — "O'quvchilarimiz" sahifasi: o'quvchilar admin panel/kabinet bazasidan avtomatik chiqadi.
 * Ko'rinadi: ism, kurs, holat (o'qimoqda / bitirgan), tamomlagan yo'nalishlar, daraja, tasdiqlangan loyihalar.
 * Ko'rinmaydi: telefon, Telegram, login, yosh, izoh, to'lov, davomat (server bularni umuman yubormaydi).
 * Server javob bermasa, sahifadagi oddiy ro'yxat qoladi. Barcha matn textContent bilan qo'yiladi (XSS yo'q). */
(function () {
  'use strict';
  var doc = document, root = doc.documentElement;
  function base() { var c = window.AIS_CONFIG || {}; return (c.apiUrl || 'https://ai-school-forms.ergashevm0624.workers.dev/api/lead').replace(/\/api\/lead\/?$/, ''); }
  function el(t, c, x, a) { var e = doc.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; if (a) for (var k in a) e.setAttribute(k, a[k]); return e; }
  function L() { var l = root.lang; return l === 'ru' || l === 'en' ? l : 'uz'; }
  var TX = {
    uz: { all: 'Hammasi', study: 'O‘qimoqda', grad: 'Bitirgan', search: 'Ism yoki kurs bo‘yicha qidirish…', proj: 'loyiha', none: 'Hech kim topilmadi.', since: 'O‘qishni boshlagan', course: 'Kurs', done: 'Sertifikat, diplom va tamomlagan kurslari', level: 'Daraja', points: 'ball', projs: 'Loyihalari va amaliy ishlari', noproj: 'Hozircha tasdiqlangan loyihasi yo‘q.', open: 'Loyihani ko‘rish', close: 'Yopish', diploma: 'Diplom egasi', student: 'AI School o‘quvchisi', total: 'o‘quvchi', more: 'Batafsil' },
    ru: { all: 'Все', study: 'Учится', grad: 'Выпускник', search: 'Поиск по имени или курсу…', proj: 'проект', none: 'Никого не найдено.', since: 'Начал(а) учёбу', course: 'Курс', done: 'Сертификаты, дипломы и оконченные курсы', level: 'Уровень', points: 'баллов', projs: 'Проекты и практические работы', noproj: 'Пока нет одобренных проектов.', open: 'Открыть проект', close: 'Закрыть', diploma: 'Есть диплом', student: 'Ученик AI School', total: 'учеников', more: 'Подробнее' },
    en: { all: 'All', study: 'Studying', grad: 'Graduated', search: 'Search by name or course…', proj: 'project', none: 'No one found.', since: 'Started', course: 'Course', done: 'Certificates, diplomas and completed courses', level: 'Level', points: 'points', projs: 'Projects and practical work', noproj: 'No approved projects yet.', open: 'View project', close: 'Close', diploma: 'Diploma holder', student: 'AI School student', total: 'students', more: 'Details' }
  };
  function t(k) { return TX[L()][k]; }
  var UZM = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
  function ym(s) { var m = /^(\d{4})-(\d{2})/.exec(s || ''); if (!m) return ''; var d = new Date(+m[1], +m[2] - 1, 1); return L() === 'uz' ? m[1] + '-yil ' + UZM[d.getMonth()] : d.toLocaleDateString(L() === 'ru' ? 'ru-RU' : 'en-GB', { year: 'numeric', month: 'long' }); }
  function initials(n) { var w = String(n || '').split(/\s+/).filter(Boolean); return ((w[0] || '?')[0] + ((w[1] || '')[0] || '')).toUpperCase(); }

  var list, items = [], st = { f: '', q: '' }, ui = {}, lastFocus = null;

  function render() {
    if (!list) return;
    var q = st.q.toLowerCase(), shown = items.filter(function (s) { return (!st.f || s.status === st.f) && (!q || (s.name + ' ' + s.course + ' ' + s.completed.join(' ')).toLowerCase().indexOf(q) >= 0); });
    list.textContent = '';
    if (!shown.length) { list.appendChild(el('li', 'stu-empty', t('none'))); }
    shown.forEach(function (s) {
      var li = el('li', 'stu2' + (s.status === 'bitirgan' ? ' is-grad' : '')), b = el('button', 'stu2-btn', null, { type: 'button', 'aria-haspopup': 'dialog' });
      b.appendChild(el('span', 'mono', initials(s.name), { 'aria-hidden': 'true' }));
      var info = el('span', 'stu2-info'); info.appendChild(el('strong', null, s.name));
      info.appendChild(el('small', null, s.course || t('student')));
      var meta = el('span', 'stu2-meta');
      meta.appendChild(el('span', 'st-badge ' + (s.status === 'bitirgan' ? 'grad' : 'study'), s.status === 'bitirgan' ? '🎓 ' + t('grad') : t('study')));
      if (s.projects.length) meta.appendChild(el('span', 'st-proj', '💡 ' + s.projects.length + ' ' + t('proj')));
      if (s.level) meta.appendChild(el('span', 'st-lvl', s.level));
      info.appendChild(meta); b.appendChild(info);
      b.appendChild(el('span', 'stu2-go', '›', { 'aria-hidden': 'true' }));
      b.setAttribute('aria-label', s.name + ' — ' + t('more'));
      b.addEventListener('click', function () { open(s, b); });
      li.appendChild(b); list.appendChild(li);
    });
    if (ui.count) ui.count.textContent = shown.length + ' ' + t('total');
  }

  function tools() {
    var w = el('div', 'stu-tools'), chips = el('div', 'stu-chips', null, { role: 'group' });
    [['', 'all'], ['oqimoqda', 'study'], ['bitirgan', 'grad']].forEach(function (o) {
      var b = el('button', 'pr-chip', null, { type: 'button', 'aria-pressed': o[0] === st.f ? 'true' : 'false', 'data-k': o[1], 'data-v': o[0] });
      var n = o[0] ? items.filter(function (s) { return s.status === o[0]; }).length : items.length;
      b.appendChild(el('span', 'lab', t(o[1]))); b.appendChild(el('small', null, String(n)));
      b.addEventListener('click', function () { st.f = o[0]; [].forEach.call(chips.children, function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-v') === st.f ? 'true' : 'false'); }); render(); });
      chips.appendChild(b);
    });
    var q = el('input', null, null, { type: 'search', maxlength: '60', autocomplete: 'off', placeholder: t('search'), 'aria-label': t('search') });
    var tm; q.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { st.q = q.value.trim(); render(); }, 200); });
    ui.count = el('span', 'stu-count');
    w.appendChild(chips); w.appendChild(q); w.appendChild(ui.count); ui.q = q; ui.chips = chips; return w;
  }

  /* ---------- batafsil oyna ---------- */
  function open(s, btn) {
    close(); lastFocus = btn;
    var ov = el('div', 'bell-ov stu-ov'), m = el('div', 'bell-modal stu-modal', null, { role: 'dialog', 'aria-modal': 'true', 'aria-label': s.name, tabindex: '-1' });
    var x = el('button', 'bell-x big', '×', { type: 'button', 'aria-label': t('close') }); x.addEventListener('click', close); m.appendChild(x);
    var hd = el('div', 'stu-hd'); hd.appendChild(el('span', 'mono big', initials(s.name), { 'aria-hidden': 'true' }));
    var hn = el('div'); hn.appendChild(el('h2', null, s.name));
    var bs = el('div', 'stu2-meta'); bs.appendChild(el('span', 'st-badge ' + (s.status === 'bitirgan' ? 'grad' : 'study'), s.status === 'bitirgan' ? '🎓 ' + t('grad') : t('study')));
    if (s.diploma) bs.appendChild(el('span', 'st-badge dip', '📜 ' + t('diploma')));
    hn.appendChild(bs); hd.appendChild(hn); m.appendChild(hd);
    var dl = el('dl', 'stu-dl');
    function row(k, v) { if (!v) return; var d = el('div'); d.appendChild(el('dt', null, k)); d.appendChild(el('dd', null, v)); dl.appendChild(d); }
    row(t('course'), s.course); row(t('since'), ym(s.since)); if (s.level) row(t('level'), s.level + (s.points != null ? ' · ' + s.points + ' ' + t('points') : ''));
    m.appendChild(dl);
    if (s.completed.length) { m.appendChild(el('h3', null, t('done'))); var cw = el('div', 'stu-done'); s.completed.forEach(function (c) { cw.appendChild(el('span', null, '✓ ' + c)); }); m.appendChild(cw); }
    m.appendChild(el('h3', null, t('projs') + (s.projects.length ? ' (' + s.projects.length + ')' : '')));
    if (!s.projects.length) m.appendChild(el('p', 'stu-muted', t('noproj')));
    s.projects.forEach(function (p) {
      var a = el('a', 'stu-pj', null, { href: 'project.html?id=' + p.id });
      var th = el('span', 'stu-pj-th');
      if (p.has_image) { var im = el('img', null, null, { alt: '', loading: 'lazy' }); im.src = base() + '/api/projects/' + p.id + '/image'; im.addEventListener('error', function () { im.remove(); th.textContent = (p.title || '?')[0]; }); th.appendChild(im); } else th.textContent = (p.title || '?')[0];
      a.appendChild(th);
      var b = el('span', 'stu-pj-b'); b.appendChild(el('small', null, p.category + (p.tech ? ' · ' + p.tech : ''))); b.appendChild(el('strong', null, p.title)); if (p.summary) b.appendChild(el('span', null, p.summary)); b.appendChild(el('em', null, t('open') + ' →'));
      a.appendChild(b); m.appendChild(a);
    });
    ov.appendChild(m); ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
    doc.body.appendChild(ov); ui.ov = ov; root.classList.add('bell-lock'); m.focus();
  }
  function close() { if (!ui.ov) return; ui.ov.remove(); ui.ov = null; root.classList.remove('bell-lock'); if (lastFocus) try { lastFocus.focus(); } catch (e) {} lastFocus = null; }
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });

  function run() {
    var old = doc.querySelector('ul.students'); if (!old) return;
    if (!doc.querySelector('link[data-bell]')) { var me = doc.querySelector('script[src*="students-live.js"]'), as = me ? me.src.replace(/js\/students-live\.js.*$/, '') : 'assets/'; doc.head.appendChild(el('link', null, null, { rel: 'stylesheet', href: as + 'css/bell.css', 'data-bell': '1' })); }
    fetch(base() + '/api/students', { mode: 'cors', credentials: 'omit' }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok || !Array.isArray(j.items) || !j.items.length) return;
      items = j.items;
      list = el('ul', 'students stu2-list', null, { 'aria-live': 'polite' });
      old.parentNode.insertBefore(tools(), old); old.parentNode.replaceChild(list, old); render();
    }).catch(function () {});
  }
  doc.addEventListener('ais:lang', function () {
    if (!ui.chips) return; ui.q.placeholder = t('search'); ui.q.setAttribute('aria-label', t('search'));
    [].forEach.call(ui.chips.children, function (b) { b.querySelector('.lab').textContent = t(b.getAttribute('data-k')); }); render();
  });
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', run); else run();
})();
