/* AI School kabineti (o'quvchi / o'qituvchi / ota-ona). Barcha matn textContent orqali; token faqat sessionStorage'da. */
(function () {
  'use strict';
  var CFG = window.AIS_CONFIG || {}, BASE = (CFG.apiUrl || '').replace(/\/api\/lead\/?$/, '');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function el(t, c, txt, a) { var e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; if (a) for (var k in a) e.setAttribute(k, a[k]); return e; }
  var app = $('#app'), S = { token: null, user: null, perms: [] }, main, idleT, route = 'home', pollT, kids = [], child = 0;
  function store(k, v) { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  try { var th = localStorage.getItem('ais_admin_theme'); if (th) document.documentElement.setAttribute('data-theme', th); } catch (e) {}
  function toast(m, k) { var t = el('div', 'toast ' + (k || ''), m); $('#toasts').appendChild(t); setTimeout(function () { t.remove(); }, 4500); }
  var ROLE = { student: 'O‘quvchi', teacher: 'O‘qituvchi', parent: 'Ota-ona' };
  var ERR = { net: 'Tarmoq xatosi. Internetni tekshiring.', config: 'Server manzili sozlanmagan.', db_config: 'Tizim hali sozlanmagan. Administratorga murojaat qiling.', bad_credentials: 'Login yoki parol noto‘g‘ri.', locked: 'Juda ko‘p xato urinish. 15 daqiqadan keyin qayta urining.', forbidden: 'Bu amal uchun huquqingiz yo‘q.', must_change: 'Avval parolni o‘zgartiring.', unauth: 'Sessiya tugadi. Qayta kiring.' };
  function errMsg(e) { return ERR[e && e.code] || 'Xatolik: ' + (e && e.code || 'noma’lum'); }
  function api(method, path, body) {
    if (!BASE) return Promise.reject({ code: 'config' });
    var h = {}; if (body !== undefined) h['Content-Type'] = 'application/json'; if (S.token) h.Authorization = 'Bearer ' + S.token;
    return fetch(BASE + '/api/' + path, { method: method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined, mode: 'cors', credentials: 'omit', cache: 'no-store' }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.status === 401 && S.token) { endSession('Sessiya tugadi. Qayta kiring.'); throw { code: 'unauth', silent: true }; }
        if (!r.ok || !j.ok) throw { code: j.error || 'http_' + r.status, fields: j.fields, status: r.status };
        return j;
      });
    }, function () { throw { code: 'net' }; });
  }
  function endSession(msg) { clearInterval(pollT); S.token = null; S.user = null; store('ais_cab_tok', null); store('ais_cab_user', null); clearTimeout(idleT); renderLogin(msg); }
  function bumpIdle() { clearTimeout(idleT); if (S.token) idleT = setTimeout(function () { endSession('Faolsizlik tufayli sessiya yopildi.'); }, 30 * 60 * 1000); }
  ['click', 'keydown'].forEach(function (ev) { document.addEventListener(ev, bumpIdle, true); });
  function fmtDate(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? m[3] + '.' + m[2] + '.' + m[1] : (s || ''); }
  function utcToLocal(s) { if (!s) return null; var d = new Date(String(s).replace(' ', 'T') + (/[zZ]$|[+-]\d\d:?\d\d$/.test(String(s)) ? '' : 'Z')); return isNaN(d) ? null : d; }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtDT(s) { var d = utcToLocal(s); return d ? d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) : (s || ''); }
  function hmLocal(s) { var d = utcToLocal(s); return d ? p2(d.getHours()) + ':' + p2(d.getMinutes()) : ''; }
  function ymdLocal(s) { var d = utcToLocal(s); return d ? d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) : (s || '').slice(0, 10); }
  var WD = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
  function weekday(s) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? WD[new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).getUTCDay()] : ''; }
  var EYE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>', EYE_OFF = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.4 10.4 0 0 1 12 19C5.6 19 2 12 2 12a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A9.1 9.1 0 0 1 12 4c6.4 0 10 8 10 8a18.6 18.6 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24"/><path d="M2 2l20 20"/></svg>';
  function pwToggle(i) { var wrap = el('div', 'pw'), b = el('button', 'pw-eye', null, { type: 'button', 'aria-label': 'Parolni ko‘rsatish', title: 'Parolni ko‘rsatish', 'aria-pressed': 'false' }); b.innerHTML = EYE; b.addEventListener('click', function () { var show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.innerHTML = show ? EYE_OFF : EYE; var t = show ? 'Parolni yashirish' : 'Parolni ko‘rsatish'; b.setAttribute('aria-label', t); b.title = t; b.setAttribute('aria-pressed', show ? 'true' : 'false'); var p = i.value.length; i.focus(); try { i.setSelectionRange(p, p); } catch (e) {} }); wrap.appendChild(i); wrap.appendChild(b); return wrap; }
  function field(id, label, type, opts) { var w = el('div', 'fld'); w.appendChild(el('label', null, label, { for: id })); var i = el('input', null, null, { type: type || 'text', id: id, autocomplete: (opts && opts.ac) || 'off', maxlength: (opts && opts.max) || '200' }); w.appendChild(type === 'password' ? pwToggle(i) : i); w.appendChild(el('span', 'err')); return { w: w, i: i, err: w.querySelector('.err') }; }
  function showErr(refs, fields) { Object.keys(refs).forEach(function (n) { var r = refs[n], bad = fields && fields[n]; r.w.classList.toggle('bad', !!bad); r.err.textContent = bad ? ({ required: 'Majburiy', short: 'Kamida 8 belgi', same: 'Yangi parol eskisiga o‘xshamasin', bad: 'Noto‘g‘ri', date: 'Sana noto‘g‘ri', format: 'Format noto‘g‘ri' }[bad] || 'Noto‘g‘ri') : ''; }); }

  /* ---------- kirish ---------- */
  function renderLogin(msg) {
    app.textContent = ''; var box = el('div', 'login'), c = el('div', 'card'), h = el('h1'); h.appendChild(el('b', null, 'AI')); h.appendChild(document.createTextNode(' School kabineti'));
    c.appendChild(h); c.appendChild(el('p', 'sub', 'O‘quvchi, o‘qituvchi va ota-onalar uchun. Login va parolni markaz administratori beradi.'));
    var err = el('div', 'msg'); err.hidden = true; if (msg) { err.textContent = msg; err.hidden = false; } c.appendChild(err);
    var f = el('form'), u = field('lu', 'Login', 'text', { ac: 'username', max: '32' }), p = field('lp', 'Parol', 'password', { ac: 'current-password' }), go = el('button', 'btn pri', 'Kirish', { type: 'submit' });
    f.noValidate = true; f.appendChild(u.w); f.appendChild(p.w); f.appendChild(go); c.appendChild(f);
    var back = el('a', null, '← Saytga qaytish', { href: 'index.html' }); back.style.display = 'inline-block'; back.style.marginTop = '1rem'; c.appendChild(back);
    f.addEventListener('submit', function (e) { e.preventDefault(); err.hidden = true; go.disabled = true;
      api('POST', 'auth/login', { username: u.i.value.trim(), password: p.i.value }).then(function (j) { S.token = j.token; S.user = j.user; store('ais_cab_tok', j.token); store('ais_cab_user', JSON.stringify(j.user)); start(); }).catch(function (x) { go.disabled = false; err.textContent = errMsg(x); err.hidden = false; });
    });
    box.appendChild(c); app.appendChild(box); u.i.focus();
  }

  /* ---------- parol majburiy o'zgartirish / profil formasi ---------- */
  function passwordForm(forced) {
    var f = el('form'), o = field('po', 'Joriy parol', 'password', { ac: 'current-password' }), n = field('pn', 'Yangi parol (kamida 8 belgi)', 'password', { ac: 'new-password' }), n2 = field('pn2', 'Yangi parolni takrorlang', 'password', { ac: 'new-password' }), go = el('button', 'btn pri', 'Parolni o‘zgartirish', { type: 'submit' });
    f.noValidate = true; [o, n, n2].forEach(function (x) { f.appendChild(x.w); }); f.appendChild(go);
    var refs = { old: o, new: n };
    f.addEventListener('submit', function (e) { e.preventDefault(); showErr(refs, null);
      if (n.i.value !== n2.i.value) { n2.w.classList.add('bad'); n2.err.textContent = 'Parollar mos kelmadi'; return; } n2.w.classList.remove('bad'); n2.err.textContent = '';
      go.disabled = true;
      api('POST', 'auth/password', { old: o.i.value, new: n.i.value }).then(function () { toast('Parol o‘zgartirildi', 'ok'); if (S.user) S.user.must_change = 0; if (forced) startShell(); else { o.i.value = n.i.value = n2.i.value = ''; go.disabled = false; } })
        .catch(function (x) { go.disabled = false; if (x.fields) showErr(refs, x.fields); toast(errMsg(x), 'err'); });
    });
    return f;
  }
  function renderForce() {
    app.textContent = ''; var box = el('div', 'login'), c = el('div', 'card'); c.appendChild(el('h1', null, 'Yangi parol o‘rnating'));
    c.appendChild(el('p', 'sub', 'Birinchi kirish. Administrator bergan vaqtinchalik parolni o‘zingiz bilgan parolga almashtiring.'));
    c.appendChild(passwordForm(true)); var out = el('button', 'btn', 'Chiqish', { type: 'button' }); out.style.marginTop = '.8rem'; out.addEventListener('click', logout); c.appendChild(out); box.appendChild(c); app.appendChild(box);
  }
  function logout() { api('POST', 'auth/logout', {}).catch(function () {}).then(function () { endSession(); }); }

  /* ---------- qobiq ---------- */
  function navList() {
    var r = S.user.role, p = S.perms || [], n = [['home', 'Bosh sahifa']];
    if (r === 'student') n.push(['lessons', 'Darslar'], ['attendance', 'Davomat'], ['payments', 'To‘lovlar'], ['points', 'Ball va reyting'], ['certificates', 'Sertifikat va diplomlarim'], ['portfolio', 'Portfolio'], ['feed', 'Loyihalar'], ['chat', 'Chat'], ['calendar', 'Kalendar'], ['inbox', 'Xabarlar']);
    else if (r === 'teacher') { n.push(['groups', 'Guruhlarim'], ['lessons', 'Darslar'], ['mark', 'Davomat belgilash'], ['students', 'O‘quvchilar'], ['award', 'Ball qo‘yish']); if (p.indexOf('projects.review') >= 0) n.push(['review', 'Loyihalarni tekshirish']); if (p.indexOf('reports.view') >= 0) n.push(['reports', 'Hisobotlar']); n.push(['ranking', 'Reyting'], ['chat', 'Chat'], ['calendar', 'Kalendar'], ['inbox', 'Xabarlar']); }
    else n.push(['lessons', 'Darslar'], ['attendance', 'Davomat'], ['payments', 'To‘lovlar'], ['points', 'Ball va reyting'], ['certificates', 'Sertifikat va diplomlarim'], ['chat', 'Ustoz bilan chat'], ['calendar', 'Kalendar'], ['inbox', 'Xabarlar']);
    n.push(['profile', 'Profil']); return n;
  }
  function badgeRefresh() {
    api('GET', 'me/notifications').then(function (j) { setBadge('inbox', j.unread); }).catch(function () {});
    api('GET', 'me/chat/rooms').then(function (j) { var n = 0; (j.groups || []).concat(j.contacts || []).forEach(function (x) { n += x.unread || 0; }); setBadge('chat', n); }).catch(function () {});
  }
  function setBadge(r, n) { var b = document.querySelector('.side .nav[data-r="' + r + '"]'); if (!b) return; var o = b.querySelector('.cnt'); if (o) o.remove(); if (n > 0) b.appendChild(el('span', 'cnt', n > 99 ? '99+' : String(n))); }
  function startShell() {
    var prep = [];
    if (S.user.role === 'teacher') prep.push(api('GET', 'me/perms').then(function (j) { S.perms = j.perms; }).catch(function () {}));
    if (S.user.role === 'parent') prep.push(api('GET', 'me/overview').then(function (j) { kids = j.children.map(function (k) { return { id: k.id, full_name: k.full_name }; }); child = Number(load('ais_cab_child')) || 0; if (!kids.some(function (k) { return k.id === child; })) child = kids.length ? kids[0].id : 0; }).catch(function () {}));
    Promise.all(prep).then(buildShell);
  }
  function buildShell() {
    app.textContent = ''; bumpIdle();
    var shell = el('div', 'shell'), side = el('nav', 'side', null, { 'aria-label': 'Kabinet menyu' }), br = el('div', 'brand'); br.appendChild(el('b', null, 'AI')); br.appendChild(document.createTextNode(' SCHOOL')); side.appendChild(br);
    navList().forEach(function (n) { var b = el('button', 'nav', null, { type: 'button', 'data-r': n[0] }); b.appendChild(el('span', null, n[1])); b.addEventListener('click', function () { go(n[0]); side.classList.remove('open'); }); side.appendChild(b); });
    side.appendChild(el('div', 'sp')); var out = el('button', 'nav', 'Chiqish', { type: 'button' }); out.addEventListener('click', logout); side.appendChild(out);
    main = el('main', 'main'); shell.appendChild(side); shell.appendChild(main); app.appendChild(shell); window.__side = side;
    var lr = load('ais_cab_route'); go(navList().some(function (n) { return n[0] === lr; }) ? lr : 'home'); badgeRefresh(); clearInterval(pollT); pollT = setInterval(badgeRefresh, 60000);
  }
  function topbar(title) {
    var t = el('div', 'top'), bg = el('button', 'btn burger', '☰', { type: 'button', 'aria-label': 'Menyu' }); bg.addEventListener('click', function () { window.__side.classList.toggle('open'); });
    t.appendChild(bg); t.appendChild(el('h2', null, title));
    var tb = el('button', 'btn sm', 'Mavzu', { type: 'button', 'aria-label': 'Yorug‘/qorong‘i mavzu' }); tb.addEventListener('click', function () { var d = document.documentElement, n = d.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; d.setAttribute('data-theme', n); try { localStorage.setItem('ais_admin_theme', n); } catch (e) {} });
    if (S.user.role === 'parent' && kids.length) { var cs = el('select', 'kid', null, { 'aria-label': 'Farzand' }); kids.forEach(function (k) { var o = el('option', null, k.full_name, { value: String(k.id) }); if (k.id === child) o.selected = true; cs.appendChild(o); }); cs.addEventListener('change', function () { child = Number(cs.value); store('ais_cab_child', String(child)); go(route); }); t.appendChild(cs); }
    if (window.AISBell) t.appendChild(window.AISBell.button()); t.appendChild(tb); t.appendChild(el('span', 'badge', S.user.full_name + ' · ' + ROLE[S.user.role])); return t;
  }
  function go(r) {
    route = r; store('ais_cab_route', r); [].forEach.call(document.querySelectorAll('.side .nav'), function (b) { if (b.getAttribute('data-r') === r) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    main.textContent = ''; var role = S.user.role;
    if (CAB.views[r]) return CAB.views[r]();
    if (r === 'profile') return viewProfile();
    if (r === 'lessons') return viewLessons();
    if (r === 'groups' && role === 'teacher') return viewGroups();
    return viewHome();
  }
  function holderFor(title) { main.appendChild(topbar(title)); var h = el('div'); h.appendChild(el('p', 'empty', 'Yuklanmoqda…')); main.appendChild(h); return h; }
  function fail(h, e) { if (e && e.silent) return; h.textContent = ''; h.appendChild(el('p', 'empty card', errMsg(e))); }
  function ccard(l, v, s) { var c = el('div', 'ccard'); c.appendChild(el('div', 'l', l)); c.appendChild(el('div', 'v', v || '—')); if (s) c.appendChild(el('div', 's', s)); return c; }
  function lessonRow(x, canDel, reload) {
    var r = el('div', 'lesson'), d = el('div', 'd', fmtDate(x.lesson_date)); d.appendChild(el('small', null, weekday(x.lesson_date) + (x.lesson_time ? ', ' + x.lesson_time : ''))); r.appendChild(d);
    var t = el('div', 't', x.topic); if (x.notes) t.appendChild(el('small', null, x.notes)); t.appendChild(el('small', null, x.group_name || '')); r.appendChild(t);
    var a = el('div'); if (canDel) { var b = el('button', 'btn sm dng', 'O‘chirish', { type: 'button' }); b.addEventListener('click', function () { if (!window.confirm('Bu darsni o‘chirasizmi?')) return; api('DELETE', 'me/lessons/' + x.id).then(function () { toast('O‘chirildi', 'ok'); reload(); }).catch(function (e) { toast(errMsg(e), 'err'); }); }); a.appendChild(b); } r.appendChild(a); return r;
  }
  function lessonList(items, canDel, reload, empty) { var w = el('div', 'lessons'); if (!items.length) { w.appendChild(el('p', 'empty card', empty || 'Darslar yo‘q')); return w; } items.forEach(function (x) { w.appendChild(lessonRow(x, canDel, reload)); }); return w; }

  /* ---------- bosh sahifa ---------- */
  function viewHome() {
    var h = holderFor('Bosh sahifa');
    api('GET', 'me/overview').then(function (j) {
      h.textContent = '';
      if (j.role === 'student') {
        var g = j.groups[0], n = j.lessons[0], cs = el('div', 'ccards');
        cs.appendChild(ccard('Mening kursim', j.course)); cs.appendChild(ccard('Guruhim', j.groups.map(function (x) { return x.name; }).join(', '), g && g.schedule));
        cs.appendChild(ccard('O‘qituvchi', g && g.teacher, g && g.teacher_phone)); cs.appendChild(ccard('Keyingi dars', n ? fmtDate(n.lesson_date) + (n.lesson_time ? ', ' + n.lesson_time : '') : 'Rejalashtirilmagan', n && n.topic));
        h.appendChild(cs); if (!j.groups.length) h.appendChild(el('p', 'warn', 'Siz hali guruhga biriktirilmagansiz. Administratorga murojaat qiling.'));
        var s = el('div', 'sec'); s.appendChild(el('h3', null, 'Yaqin darslar')); s.appendChild(lessonList(j.lessons, false, viewHome, 'Yaqin darslar rejalashtirilmagan')); h.appendChild(s);
        if (CAB.homeStats) CAB.homeStats(h, 0);
      } else if (j.role === 'teacher') {
        var cs2 = el('div', 'ccards'); cs2.appendChild(ccard('Guruhlar', String(j.groups.length))); cs2.appendChild(ccard('O‘quvchilar', String(j.students))); cs2.appendChild(ccard('Keyingi dars', j.lessons[0] ? fmtDate(j.lessons[0].lesson_date) + (j.lessons[0].lesson_time ? ', ' + j.lessons[0].lesson_time : '') : 'Rejalashtirilmagan', j.lessons[0] && j.lessons[0].group_name)); h.appendChild(cs2);
        if (!j.groups.length) h.appendChild(el('p', 'warn', 'Sizga hali guruh biriktirilmagan. Administratorga murojaat qiling.'));
        var s2 = el('div', 'sec'); s2.appendChild(el('h3', null, 'Yaqin darslar')); s2.appendChild(lessonList(j.lessons, false, viewHome, 'Yaqin darslar rejalashtirilmagan')); h.appendChild(s2);
      } else {
        if (!j.children.length) h.appendChild(el('p', 'warn', 'Sizga hali farzand biriktirilmagan. Administratorga murojaat qiling.'));
        j.children.forEach(function (k) {
          var s3 = el('div', 'sec'); s3.appendChild(el('h3', null, k.full_name)); var cs3 = el('div', 'ccards'), g3 = k.groups[0];
          cs3.appendChild(ccard('Kurs', k.course)); cs3.appendChild(ccard('Guruh', k.groups.map(function (x) { return x.name; }).join(', '), g3 && g3.schedule)); cs3.appendChild(ccard('O‘qituvchi', g3 && g3.teacher, g3 && g3.teacher_phone)); s3.appendChild(cs3);
          s3.appendChild(lessonList(k.lessons, false, viewHome, 'Yaqin darslar rejalashtirilmagan')); h.appendChild(s3);
          if (CAB.homeStats) CAB.homeStats(s3, k.id);
        });
      }
    }).catch(function (e) { fail(h, e); });
  }

  /* ---------- darslar ---------- */
  function viewLessons() {
    main.appendChild(topbar('Darslar')); var role = S.user.role, st = { scope: 'upcoming', child: 0, group: 0 }, wrap = el('div'), list = el('div'), tabs = el('div', 'tabs'), who = el('div', 'who');
    function tab(label, scope) { var b = el('button', 'btn sm', label, { type: 'button', 'aria-pressed': String(st.scope === scope) }); b.addEventListener('click', function () { st.scope = scope; [].forEach.call(tabs.children, function (x) { x.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', 'true'); refresh(); }); tabs.appendChild(b); }
    tab('Kelgusi', 'upcoming'); tab('O‘tgan', 'past');
    function refresh() {
      list.textContent = ''; list.appendChild(el('p', 'empty', 'Yuklanmoqda…'));
      if (role === 'parent' && !st.child) { list.textContent = ''; list.appendChild(el('p', 'empty card', 'Farzand tanlang')); return; }
      api('GET', 'me/lessons?scope=' + st.scope + (role === 'parent' ? '&child=' + st.child : '') + (role === 'teacher' && st.group ? '&group=' + st.group : '')).then(function (j) { list.textContent = ''; list.appendChild(lessonList(j.items, role === 'teacher', refresh, st.scope === 'upcoming' ? 'Kelgusi darslar yo‘q' : 'O‘tgan darslar yo‘q')); }).catch(function (e) { fail(list, e); });
    }
    if (role === 'parent') {
      var sel = el('select', null, null, { 'aria-label': 'Farzand' }); sel.appendChild(el('option', null, '— Farzandni tanlang —', { value: '' })); who.appendChild(sel); wrap.appendChild(who);
      api('GET', 'me/overview').then(function (j) { j.children.forEach(function (k) { sel.appendChild(el('option', null, k.full_name, { value: String(k.id) })); }); if (j.children.length === 1) { sel.value = String(j.children[0].id); st.child = j.children[0].id; refresh(); } }).catch(function (e) { toast(errMsg(e), 'err'); });
      sel.addEventListener('change', function () { st.child = Number(sel.value) || 0; refresh(); });
    }
    if (role === 'teacher') {
      var gs = el('select', null, null, { 'aria-label': 'Guruh' }); gs.appendChild(el('option', null, 'Barcha guruhlar', { value: '' })); who.appendChild(gs);
      var add = el('button', 'btn pri', '+ Dars qo‘shish', { type: 'button' }); who.appendChild(add); wrap.appendChild(who);
      var groups = []; api('GET', 'me/groups').then(function (j) { groups = j.groups; groups.forEach(function (g) { gs.appendChild(el('option', null, g.name, { value: String(g.id) })); }); }).catch(function (e) { toast(errMsg(e), 'err'); });
      gs.addEventListener('change', function () { st.group = Number(gs.value) || 0; refresh(); });
      add.addEventListener('click', function () { lessonForm(groups, refresh); });
    }
    wrap.appendChild(tabs); wrap.appendChild(list); main.appendChild(wrap);
    if (role !== 'parent') refresh();
  }
  function lessonForm(groups, reload) {
    if (!groups.length) { toast('Sizga guruh biriktirilmagan', 'err'); return; }
    var ov = el('div', 'ov'), m = el('div', 'modal', null, { role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Yangi dars' }), f = el('form'); f.noValidate = true; m.appendChild(el('h3', null, 'Yangi dars'));
    var gw = el('div', 'fld'); gw.appendChild(el('label', null, 'Guruh *', { for: 'lg' })); var gsel = el('select', null, null, { id: 'lg' }); groups.forEach(function (g) { gsel.appendChild(el('option', null, g.name, { value: String(g.id) })); }); gw.appendChild(gsel); gw.appendChild(el('span', 'err')); f.appendChild(gw);
    var tp = field('lt', 'Mavzu *', 'text', { max: '140' }), dt = field('ld', 'Sana *', 'date'), tm = field('ltm', 'Vaqt', 'time'), nt = el('div', 'fld'); nt.appendChild(el('label', null, 'Izoh / materiallar', { for: 'ln' })); var nta = el('textarea', null, null, { id: 'ln', rows: '3', maxlength: '1000' }); nt.appendChild(nta);
    [tp, dt, tm].forEach(function (x) { f.appendChild(x.w); }); f.appendChild(nt);
    var ft = el('div', 'ft'), cancel = el('button', 'btn', 'Bekor qilish', { type: 'button' }), save = el('button', 'btn pri', 'Saqlash', { type: 'submit' }); ft.appendChild(cancel); ft.appendChild(save); f.appendChild(ft); m.appendChild(f); ov.appendChild(m); document.body.appendChild(ov);
    var refs = { topic: tp, lesson_date: dt, lesson_time: tm, group_id: { w: gw, err: gw.querySelector('.err') } };
    function close() { ov.remove(); } cancel.addEventListener('click', close); ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); }); tp.i.focus();
    f.addEventListener('submit', function (e) { e.preventDefault(); showErr(refs, null); save.disabled = true;
      api('POST', 'me/lessons', { group_id: Number(gsel.value), topic: tp.i.value.trim(), lesson_date: dt.i.value, lesson_time: tm.i.value, notes: nta.value }).then(function () { close(); toast('Dars qo‘shildi', 'ok'); reload(); }).catch(function (x) { save.disabled = false; if (x.fields) showErr(refs, x.fields); toast(errMsg(x), 'err'); });
    });
  }

  /* ---------- guruhlar (o'qituvchi) ---------- */
  function viewGroups() {
    var h = holderFor('Guruhlarim');
    api('GET', 'me/groups').then(function (j) {
      h.textContent = ''; if (!j.groups.length) { h.appendChild(el('p', 'empty card', 'Sizga hali guruh biriktirilmagan.')); return; }
      j.groups.forEach(function (g) {
        var s = el('div', 'sec'); s.appendChild(el('h3', null, g.name + (g.course ? ' · ' + g.course : ''))); if (g.schedule) s.appendChild(el('p', 'hint', g.schedule));
        if (!g.students.length) s.appendChild(el('p', 'empty card', 'Guruhda o‘quvchilar yo‘q'));
        else { var tw = el('div', 'tw'), tb = el('table'), th = el('tr'); ['#', 'Ism familiya', 'Login', 'Telefon'].forEach(function (x) { th.appendChild(el('th', null, x)); }); tb.appendChild(el('thead')).appendChild(th); var body = el('tbody'); g.students.forEach(function (u, i) { var r = el('tr'); [String(i + 1), u.full_name, u.username, u.phone].forEach(function (x) { r.appendChild(el('td', null, x)); }); body.appendChild(r); }); tb.appendChild(body); tw.appendChild(tb); s.appendChild(tw); }
        h.appendChild(s);
      });
    }).catch(function (e) { fail(h, e); });
  }

  /* ---------- profil ---------- */
  function viewProfile() {
    var h = holderFor('Profil');
    api('GET', 'auth/me').then(function (j) {
      var u = j.user; h.textContent = ''; var c = el('div', 'card form-card sec'), dl = el('dl', 'kv');
      [['Ism familiya', u.full_name], ['Login', u.username], ['Rol', ROLE[u.role]], ['Kurs', u.course], ['O‘qishni boshlagan sana', fmtDate(u.start_date)]].forEach(function (x) { if (!x[1]) return; dl.appendChild(el('dt', null, x[0])); dl.appendChild(el('dd', null, x[1])); });
      c.appendChild(dl); c.appendChild(el('p', 'hint', 'Ism, login va boshqa muhim ma’lumotlarni faqat administrator o‘zgartiradi.')); h.appendChild(c);
      var c2 = el('div', 'card form-card sec'); c2.appendChild(el('h3', null, 'Aloqa ma’lumotlari')); c2.appendChild(el('p', null, ''));
      var f = el('form'), ph = field('pph', 'Telefon', 'tel', { ac: 'tel', max: '30' }), tg = field('ptg', 'Telegram (@username)', 'text', { max: '40' }), go = el('button', 'btn pri', 'Saqlash', { type: 'submit' }); ph.i.value = u.phone || ''; tg.i.value = u.tg || ''; f.noValidate = true; f.appendChild(ph.w); f.appendChild(tg.w); f.appendChild(go); c2.appendChild(f); h.appendChild(c2);
      f.addEventListener('submit', function (e) { e.preventDefault(); go.disabled = true; api('PUT', 'auth/profile', { phone: ph.i.value, tg: tg.i.value }).then(function () { go.disabled = false; toast('Saqlandi', 'ok'); }).catch(function (x) { go.disabled = false; toast(errMsg(x), 'err'); }); });
      var c3 = el('div', 'card form-card sec'); c3.appendChild(el('h3', null, 'Parolni o‘zgartirish')); c3.appendChild(passwordForm(false)); h.appendChild(c3);
    }).catch(function (e) { fail(h, e); });
  }

  /* ---------- boshqa modullar uchun ---------- */
  var CAB = window.CAB = { S: S, views: {}, el: el, api: api, field: field, showErr: showErr, toast: toast, errMsg: errMsg, fmtDate: fmtDate, fmtDT: fmtDT, hmLocal: hmLocal, ymdLocal: ymdLocal, weekday: weekday, holderFor: holderFor, fail: fail, ccard: ccard, topbar: topbar, go: go, base: BASE, main: function () { return main; },
    child: function () { return child; },
    cq: function (path) { return S.user.role === 'parent' ? path + (path.indexOf('?') < 0 ? '?' : '&') + 'child=' + child : path; },
    needChild: function (h) { if (S.user.role === 'parent' && !child) { h.textContent = ''; h.appendChild(el('p', 'empty card', 'Sizga hali farzand biriktirilmagan.')); return true; } return false; },
    money: function (n) { return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' so‘m'; },
    table: function (cols, rows) { var tw = el('div', 'tw'), tb = el('table'), th = el('tr'); cols.forEach(function (x) { th.appendChild(el('th', null, x)); }); tb.appendChild(el('thead')).appendChild(th); var body = el('tbody'); rows.forEach(function (r) { var tr = el('tr'); r.forEach(function (x) { var td = el('td'); if (x && x.nodeType) td.appendChild(x); else td.textContent = x == null ? '' : String(x); tr.appendChild(td); }); body.appendChild(tr); }); tb.appendChild(body); tw.appendChild(tb); return tw; },
    modal: function (title, label) { var ov = el('div', 'ov'), m = el('div', 'modal', null, { role: 'dialog', 'aria-modal': 'true', 'aria-label': label || title }); m.appendChild(el('h3', null, title)); ov.appendChild(m); document.body.appendChild(ov); function close() { ov.remove(); } ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); }); return { m: m, close: close }; },
    badge: badgeRefresh, hasPerm: function (p) { return (S.perms || []).indexOf(p) >= 0; } };

  /* ---------- boshlash ---------- */
  function start() { if (S.user && S.user.must_change) renderForce(); else startShell(); }
  var tk = load('ais_cab_tok'), us = load('ais_cab_user');
  if (tk && us) { try { S.token = tk; S.user = JSON.parse(us); api('GET', 'auth/me').then(function (j) { S.user = j.user; store('ais_cab_user', JSON.stringify(j.user)); start(); }).catch(function (e) { if (!e || !e.silent) renderLogin(); }); } catch (e) { renderLogin(); } }
  else renderLogin();
})();
