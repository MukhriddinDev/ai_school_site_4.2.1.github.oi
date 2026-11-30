/* AI School admin paneli. Barcha dinamik matn textContent orqali qo'yiladi. Token faqat sessionStorage'da (cookie yo'q). */
(function () {
  'use strict';
  var CFG = window.AIS_CONFIG || {}, BASE = (CFG.apiUrl || '').replace(/\/api\/lead\/?$/, '');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function el(t, c, txt, a) { var e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; if (a) for (var k in a) e.setAttribute(k, a[k]); return e; }
  var app = $('#app'), S = { token: null, user: null }, idleT;
  function store(k, v) { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} }
  function load(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  try { var th = localStorage.getItem('ais_admin_theme'); if (th) document.documentElement.setAttribute('data-theme', th); else if (window.matchMedia && !matchMedia('(prefers-color-scheme: dark)').matches) document.documentElement.setAttribute('data-theme', 'light'); } catch (e) {}
  function toast(m, k) { var t = el('div', 'toast ' + (k || ''), m); $('#toasts').appendChild(t); setTimeout(function () { t.remove(); }, 4500); }

  var ROLE_NAME = { super_admin: 'Super Admin', admin: 'Admin', editor: 'Editor', moderator: 'Moderator' };
  var CATS = ['Web-sayt', 'Mobil ilova', "O'yin", "Sun'iy intellekt", 'Telegram bot', 'Python dastur', 'Robototexnika', 'Boshqa'];
  var ST = { pending: 'Tekshiruvda', approved: 'Tasdiqlangan', rejected: 'Rad etilgan', hidden: 'Yashirilgan' };
  var APPST = ['yangi', 'jarayonda', "bog'lanildi", 'yozildi', 'rad etildi'], STUST = ['faol', 'kutmoqda', 'bitirgan', "to'xtagan"];
  var UROLE = { student: 'O‘quvchi', teacher: 'O‘qituvchi', parent: 'Ota-ona' };
  var ALL = ['super_admin', 'admin', 'editor', 'moderator'], ED = ['super_admin', 'admin', 'editor'], AD = ['super_admin', 'admin'], SA = ['super_admin'];
  function T(f, l, t, o) { var x = { n: f, l: l, t: t || 'text' }; if (o) for (var k in o) x[k] = o[k]; return x; }
  var RUI = {
    projects: { label: 'Loyihalar', read: ALL, write: ALL, del: ED, statusOpts: ST, add: ED,
      cols: [['title', 'Nomi'], ['category', "Bo'lim"], ['author', 'Muallif'], ['status', 'Holat', 'st'], ['featured', '★', 'bool'], ['source', 'Manba'], ['created_at', 'Sana', 'date']],
      form: [T('title', 'Nomi', 'text', { req: 1, full: 1 }), T('summary', 'Qisqa tavsif', 'text', { req: 1, full: 1 }), T('category', "Bo'lim", 'select', { opts: CATS, req: 1 }), T('status', 'Holat', 'select', { opts: Object.keys(ST), lab: ST }), T('author', 'Muallif', 'text', { req: 1 }), T('author_class', 'Sinf / guruh'), T('contact', 'Aloqa (faqat admin)'), T('tech', 'Texnologiyalar'), T('repo_url', 'GitHub (https://)'), T('demo_url', 'Demo (https://)'), T('video', 'YouTube havola', 'text', { full: 1 }), T('description', 'Batafsil tavsif', 'textarea', { full: 1 }), T('reject_reason', 'Rad etish sababi', 'text', { full: 1 }), T('image', 'Rasm', 'image', { full: 1 }), T('featured', 'Tanlangan (bosh sahifada ajratiladi)', 'check')] },
    news: { label: 'Yangiliklar', read: ALL, write: ED, del: ED,
      cols: [['title', 'Sarlavha'], ['published', 'Holat', 'pub'], ['created_at', 'Sana', 'date']],
      form: [T('title', 'Sarlavha', 'text', { req: 1, full: 1 }), T('body', 'Matn', 'textarea', { req: 1, full: 1, rows: 10 }), T('image', 'Rasm', 'image', { full: 1 }), T('published', "E'lon qilish", 'check')] },
    students: { label: "O'quvchilar ro'yxati", read: AD, write: AD, del: AD, csv: true, statusOpts: STUST,
      cols: [['name', 'Ism'], ['phone', 'Telefon'], ['course', 'Kurs'], ['group_name', 'Guruh'], ['status', 'Holat', 'st'], ['joined_at', 'Boshlagan']],
      form: [T('name', 'Ism familiya', 'text', { req: 1, full: 1 }), T('phone', 'Telefon'), T('tg', 'Telegram'), T('age', 'Yosh', 'number'), T('course', 'Kurs'), T('group_name', 'Guruh'), T('status', 'Holat', 'select', { opts: STUST }), T('joined_at', 'Boshlagan sana', 'date'), T('notes', 'Izoh', 'textarea', { full: 1 })] },
    courses: { label: 'Kurslar', read: ALL, write: ED, del: ED,
      cols: [['title', 'Nomi'], ['price', 'Narx'], ['duration', 'Davomiyligi'], ['active', 'Faol', 'act'], ['sort', 'Tartib']],
      form: [T('title', 'Nomi', 'text', { req: 1, full: 1 }), T('description', 'Tavsif', 'textarea', { full: 1 }), T('price', 'Narx'), T('duration', 'Davomiyligi'), T('schedule', 'Jadval', 'text', { full: 1 }), T('sort', 'Tartib raqami', 'number'), T('active', 'Saytda ko‘rsatilsin', 'check', { def: true })] },
    services: { label: 'Xizmatlar', read: ALL, write: ED, del: ED,
      cols: [['title', 'Nomi'], ['price', 'Narx'], ['active', 'Faol', 'act'], ['sort', 'Tartib']],
      form: [T('title', 'Nomi', 'text', { req: 1, full: 1 }), T('description', 'Tavsif', 'textarea', { full: 1 }), T('price', 'Narx'), T('sort', 'Tartib raqami', 'number'), T('active', 'Saytda ko‘rsatilsin', 'check', { def: true })] },
    applications: { label: 'Murojaatlar', read: ['super_admin', 'admin', 'moderator'], write: ['super_admin', 'admin', 'moderator'], del: AD, csv: true, statusOpts: null, statusList: APPST, add: ['super_admin', 'admin', 'moderator'],
      cols: [['name', 'Ism'], ['phone', 'Telefon'], ['kind', 'Tur'], ['course', 'Kurs / xizmat', 'cs'], ['status', 'Holat', 'st'], ['created_at', 'Sana', 'date']],
      form: [T('name', 'Ism', 'text', { req: 1 }), T('phone', 'Telefon', 'text', { req: 1 }), T('kind', 'Tur', 'select', { opts: ['enroll', 'dev', 'order'], lab: { enroll: 'Kursga yozilish', dev: 'Dasturlash', order: 'Buyurtma' } }), T('status', 'Holat', 'select', { opts: APPST }), T('tg', 'Telegram'), T('course', 'Kurs'), T('time', 'Vaqt'), T('age', 'Yosh'), T('service', 'Xizmat'), T('budget', 'Byudjet'), T('deadline', 'Muddat'), T('details', 'Tafsilot', 'textarea', { full: 1 }), T('comment', 'Izoh (mijoz)', 'textarea', { full: 1 }), T('note', 'Ichki eslatma', 'textarea', { full: 1 })] },
    content: { label: 'Sayt matnlari', read: ALL, write: ED, del: ED,
      cols: [['key', 'Kalit'], ['value', 'Qiymat', 'cut']],
      form: [T('key', 'Kalit (kichik harf, nuqta, tire)', 'text', { req: 1, full: 1, hint: 'Masalan: home.title' }), T('value', 'Qiymat', 'textarea', { full: 1, rows: 6 })] },
    admins: { label: 'Administratorlar', read: SA, write: SA, del: SA,
      cols: [['username', 'Login'], ['role', 'Rol', 'role'], ['active', 'Faol', 'act'], ['last_login', 'Oxirgi kirish']],
      form: [T('username', 'Login', 'text', { req: 1 }), T('role', 'Rol', 'select', { opts: ALL, lab: ROLE_NAME }), T('password', 'Parol (kamida 10 belgi)', 'password', { full: 1, hint: "Tahrirlashda bo'sh qoldirsangiz o'zgarmaydi" }), T('active', 'Faol', 'check', { def: true })] },
    users: { label: 'Foydalanuvchilar', read: AD, write: AD, del: AD, statusOpts: UROLE, import: true,
      cols: [['full_name', 'Ism familiya'], ['username', 'Login'], ['role', 'Rol', 'urole'], ['group_name', 'Guruh'], ['phone', 'Telefon'], ['active', 'Faol', 'act'], ['last_login', 'Oxirgi kirish', 'date']],
      form: [T('full_name', 'Ism familiya', 'text', { req: 1, full: 1 }), T('username', 'Login (lotin harf, raqam, _ . -)', 'text', { req: 1 }), T('role', 'Rol', 'select', { opts: ['student', 'teacher', 'parent'], lab: UROLE, hint: "Yaratilgandan keyin rolni o'zgartirib bo'lmaydi" }), T('password', 'Parol (kamida 8 belgi)', 'password', { full: 1, hint: "Bo'sh qoldirsangiz, tizim o'zi yaratadi va bir marta ko'rsatadi. Tahrirlashda bo'sh qoldirsangiz o'zgarmaydi." }), T('phone', 'Telefon'), T('tg', 'Telegram'), T('course_id', "Kurs (o'quvchi uchun)", 'ref', { ref: 'courses', lab: 'title' }), T('group_id', "Guruh (o'quvchi uchun)", 'ref', { ref: 'groups', lab: 'name' }), T('children', "Farzandlari (ota-ona uchun)", 'text', { full: 1, hint: "O'quvchi loginlari, vergul bilan: ali01, vali02" }), T('start_date', "O'qishni boshlagan sana", 'date'), T('notes', 'Izoh', 'textarea', { full: 1 }), T('active', 'Faol', 'check', { def: true })] },
    groups: { label: 'Guruhlar', read: AD, write: AD, del: AD,
      cols: [['name', 'Guruh'], ['course', 'Kurs'], ['teacher', "O'qituvchi"], ['schedule', 'Jadval'], ['members', "O'quvchilar"], ['active', 'Faol', 'act']],
      form: [T('name', 'Guruh nomi', 'text', { req: 1, full: 1 }), T('course_id', 'Kurs', 'ref', { ref: 'courses', lab: 'title' }), T('teacher_id', "O'qituvchi", 'ref', { ref: 'users?status=teacher', lab: 'full_name' }), T('schedule', 'Dars jadvali', 'text', { full: 1, hint: 'Masalan: Du-Chor-Ju 15:00' }), T('active', 'Faol', 'check', { def: true })] },
    lessons: { label: 'Darslar', read: AD, write: AD, del: AD,
      cols: [['lesson_date', 'Sana'], ['lesson_time', 'Vaqt'], ['topic', 'Mavzu'], ['group_name', 'Guruh']],
      form: [T('group_id', 'Guruh', 'ref', { ref: 'groups', lab: 'name', req: 1 }), T('topic', 'Mavzu', 'text', { req: 1, full: 1 }), T('lesson_date', 'Sana', 'date', { req: 1 }), T('lesson_time', 'Vaqt (HH:MM)'), T('notes', 'Izoh / materiallar', 'textarea', { full: 1 })] },
    audit: { label: 'Audit jurnali', read: AD, write: [], del: [], readonly: true,
      cols: [['created_at', 'Vaqt', 'date'], ['username', 'Kim'], ['action', 'Amal'], ['resource', "Bo'lim"], ['target_id', 'ID'], ['detail', 'Tafsilot', 'cut'], ['ip', 'IP']], form: [] }
  };
  var MOD = ['super_admin', 'admin', 'moderator'];
  var PERMS = { 'payments.view': 'To‘lovlarni ko‘rish', 'certificates.issue': 'Sertifikat berish', 'reports.view': 'Hisobotlarni ko‘rish', 'points.award': 'Ball berish', 'projects.review': 'Loyihalarni tekshirish' };
  var PAYM = ['naqd', 'karta', "o'tkazma"], STU = { ref: 'users?status=student', lab: 'full_name', req: 1 };
  RUI.users.form.push(T('perms', 'Ustoz huquqlari (faqat o‘qituvchi uchun)', 'perms', { full: 1, hint: 'Belgilanmagan huquq — ustoz u bo‘limni ko‘rmaydi va API ham rad etadi.' }));
  RUI.payments = { label: 'To‘lovlar', read: AD, write: AD, del: AD, cols: [['paid_at', 'Sana'], ['student', 'O‘quvchi'], ['month', 'Oy'], ['amount', 'Summa', 'money'], ['method', 'Usul'], ['note', 'Izoh', 'cut']],
    form: [T('student_id', 'O‘quvchi', 'ref', STU), T('month', 'Qaysi oy uchun (YYYY-MM)', 'text', { req: 1, hint: 'Masalan: 2026-11' }), T('amount', 'Summa (so‘m)', 'number', { req: 1 }), T('method', 'Usul', 'select', { opts: PAYM }), T('paid_at', 'To‘langan sana', 'date', { hint: 'Bo‘sh qoldirsangiz — bugun' }), T('note', 'Izoh', 'text', { full: 1 })] };
  RUI.fees = { label: 'Oylik to‘lov summalari', read: AD, write: AD, del: AD, cols: [['student', 'O‘quvchi'], ['monthly_fee', 'Oylik summa', 'money'], ['start_month', 'Boshlanish oyi'], ['pay_day', 'To‘lov kuni']],
    form: [T('student_id', 'O‘quvchi', 'ref', STU), T('monthly_fee', 'Oylik to‘lov (so‘m)', 'number', { req: 1 }), T('start_month', 'Hisob boshlanadigan oy (YYYY-MM)', 'text', { req: 1, hint: 'Qarz shu oydan boshlab hisoblanadi' }), T('pay_day', 'Har oyning nechanchi sanasigacha (1–28)', 'number', { hint: 'Standart: 5' })] };
  RUI.points = { label: 'Ballar', read: AD, write: AD, del: AD, cols: [['created_at', 'Sana', 'date'], ['student', 'O‘quvchi'], ['kind', 'Tur'], ['amount', 'Ball'], ['note', 'Izoh', 'cut']],
    form: [T('student_id', 'O‘quvchi', 'ref', STU), T('kind', 'Tur', 'select', { opts: ['faollik', 'bonus', 'jarima'] }), T('amount', 'Ball (−1000 … 1000)', 'number', { req: 1 }), T('note', 'Izoh', 'text', { full: 1 })] };
  RUI.certificates = { label: 'Sertifikatlar', read: AD, write: AD, del: AD, cols: [['number', 'Raqam'], ['student', 'O‘quvchi'], ['title', 'Nomi'], ['issued_at', 'Sana'], ['status', 'Holat', 'cst']],
    form: [T('student_id', 'O‘quvchi', 'ref', STU), T('title', 'Sertifikat nomi', 'text', { req: 1, full: 1 }), T('course', 'Kurs', 'text', { full: 1 }), T('issued_at', 'Berilgan sana', 'date', { hint: 'Bo‘sh qoldirsangiz — bugun' }), T('status', 'Holat', 'select', { opts: ['active', 'revoked'], lab: { active: 'Faol', revoked: 'Bekor qilingan' } })] };
  RUI.announcements = { label: 'E’lonlar', read: AD, write: AD, del: AD, cols: [['created_at', 'Sana', 'date'], ['title', 'Sarlavha'], ['audience', 'Kimga', 'aud'], ['author', 'Muallif']],
    form: [T('title', 'Sarlavha', 'text', { req: 1, full: 1 }), T('body', 'Matn', 'textarea', { full: 1, rows: 5 }), T('audience', 'Kimga', 'select', { opts: ['all', 'students', 'teachers', 'parents', 'group'], lab: { all: 'Hammaga', students: 'O‘quvchilarga', teachers: 'O‘qituvchilarga', parents: 'Ota-onalarga', group: 'Bitta guruhga' } }), T('group_id', 'Guruh (faqat “Bitta guruhga” uchun)', 'ref', { ref: 'groups', lab: 'name' })] };
  RUI.events = { label: 'Tadbirlar', read: AD, write: AD, del: AD, cols: [['event_date', 'Sana'], ['event_time', 'Vaqt'], ['title', 'Nomi'], ['kind', 'Turi']],
    form: [T('title', 'Nomi', 'text', { req: 1, full: 1 }), T('event_date', 'Sana', 'date', { req: 1 }), T('event_time', 'Vaqt (HH:MM)'), T('kind', 'Turi', 'select', { opts: ['tadbir', 'imtihon', 'bayram', 'dam olish'] }), T('group_id', 'Guruh (bo‘sh = hamma uchun)', 'ref', { ref: 'groups', lab: 'name' }), T('notes', 'Izoh', 'textarea', { full: 1, rows: 3 })] };
  var EXTRA = [['docs', 'Sertifikat va diplomlar', AD], ['reports', 'Hisobotlar', AD], ['modreports', 'Chat shikoyatlari', MOD], ['settings', 'Ball va daraja sozlamalari', AD]];
  function extraOk(r) { return EXTRA.some(function (x) { return x[0] === r && x[2].indexOf(S.user.role) >= 0; }); }
  var ORDER = ['projects', 'applications', 'news', 'users', 'groups', 'lessons', 'payments', 'fees', 'points', 'announcements', 'events', 'students', 'courses', 'services', 'content', 'admins', 'audit'];

  /* ---------- API ---------- */
  function api(method, path, body, raw) {
    if (!BASE) return Promise.reject({ code: 'config' });
    var h = {}; if (body !== undefined) h['Content-Type'] = 'application/json'; if (S.token) h.Authorization = 'Bearer ' + S.token;
    return fetch(BASE + '/api/admin/' + path, { method: method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined, mode: 'cors', credentials: 'omit', cache: 'no-store' }).then(function (r) {
      if (raw && r.ok) return r;
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.status === 401 && S.token) { endSession(); throw { code: 'unauth' }; }
        if (!r.ok || !j.ok) throw { code: j.error || 'http_' + r.status, fields: j.fields, status: r.status };
        return j;
      });
    }, function () { throw { code: 'net' }; });
  }
  var ERR = { db_migration: 'Hujjatlar bazasi yangilanmagan: worker/documents_schema.sql ni D1 Console’da bajaring.', net: 'Tarmoq xatosi. Internetni tekshiring.', config: 'Server manzili sozlanmagan.', db_config: 'Baza (D1) ulanmagan — yo‘riqnomaga qarang.', forbidden: 'Bu amal uchun huquqingiz yo‘q.', conflict: 'Bunday yozuv allaqachon bor.', locked: 'Juda ko‘p xato urinish. 15 daqiqadan keyin qayta urining.', bad_credentials: 'Login yoki parol noto‘g‘ri.', rate: 'Juda ko‘p so‘rov. Biroz kuting.', bad_key: 'Sozlash kaliti noto‘g‘ri.', already_setup: 'Administrator allaqachon yaratilgan — tizimga kiring.', setup_config: 'Serverda ADMIN_SETUP_KEY sirri o‘rnatilmagan.', last_super: 'Oxirgi super adminni o‘chirib/pasaytirib bo‘lmaydi.', self: 'O‘zingizni o‘chirib yoki pasaytirib bo‘lmaydi.', not_found: 'Yozuv topilmadi.', validation: 'Ba’zi maydonlar noto‘g‘ri.' };
  function errMsg(e) { return ERR[e && e.code] || 'Xatolik: ' + (e && e.code || 'noma’lum'); }
  function endSession(msg) { S.token = null; S.user = null; store('ais_admin_tok', null); store('ais_admin_user', null); renderLogin(msg); }
  function bumpIdle() { clearTimeout(idleT); if (S.token) idleT = setTimeout(function () { endSession('Faolsizlik tufayli sessiya yopildi.'); }, 30 * 60 * 1000); }
  ['click', 'keydown'].forEach(function (ev) { document.addEventListener(ev, bumpIdle, true); });

  /* ---------- umumiy UI ---------- */
  function modal(title, body, buttons) {
    var ov = el('div', 'ov'), m = el('div', 'modal', null, { role: 'dialog', 'aria-modal': 'true', 'aria-label': title }), prev = document.activeElement;
    m.appendChild(el('h3', null, title)); m.appendChild(body); var ft = el('div', 'ft');
    function close(v) { ov.remove(); document.removeEventListener('keydown', esc); if (prev && prev.focus) prev.focus(); return v; }
    function esc(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', esc);
    (buttons || []).forEach(function (b) { var x = el('button', 'btn ' + (b.cls || ''), b.text, { type: 'button' }); x.addEventListener('click', function () { if (b.fn) b.fn(close, x); else close(); }); ft.appendChild(x); });
    m.appendChild(ft); ov.appendChild(m); ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); }); document.body.appendChild(ov);
    var f = m.querySelector('input,select,textarea,button'); if (f) f.focus(); return { close: close, el: m };
  }
  function confirmBox(text, okText, danger) { return new Promise(function (res) { var p = el('p', null, text); modal('Tasdiqlang', p, [{ text: 'Bekor qilish', fn: function (c) { c(); res(false); } }, { text: okText || 'Ha', cls: danger ? 'dng' : 'pri', fn: function (c) { c(); res(true); } }]); }); }
  function fmtDate(s) { if (!s) return ''; var d = new Date(String(s).replace(' ', 'T') + (String(s).length <= 10 ? '' : 'Z')); return isNaN(d) ? s : d.toLocaleString('uz-UZ', { year: 'numeric', month: '2-digit', day: '2-digit', hour: String(s).length > 10 ? '2-digit' : undefined, minute: String(s).length > 10 ? '2-digit' : undefined }); }
  function compress(file) {
    return new Promise(function (res, rej) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { rej(new Error('Rasm JPG, PNG yoki WebP bo‘lsin')); return; }
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () { URL.revokeObjectURL(url); var k = Math.min(1, 1100 / im.naturalWidth), w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k), cv = document.createElement('canvas'), q = .82, out;
        for (var i = 0; i < 8; i++) { cv.width = w; cv.height = h; var c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.drawImage(im, 0, 0, w, h); out = cv.toDataURL('image/jpeg', q); if (out.length <= 240000) { res(out); return; } if (q > .5) q -= .12; else { w = Math.round(w * .8); h = Math.round(h * .8); } }
        rej(new Error('Rasmni kichraytirib bo‘lmadi')); };
      im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('Rasmni o‘qib bo‘lmadi')); }; im.src = url;
    });
  }
  function download(name, blobParts, type) { var a = el('a'); a.href = URL.createObjectURL(new Blob(blobParts, { type: type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

  /* ---------- kirish ---------- */
  var EYE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>', EYE_OFF = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.4 10.4 0 0 1 12 19C5.6 19 2 12 2 12a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A9.1 9.1 0 0 1 12 4c6.4 0 10 8 10 8a18.6 18.6 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24"/><path d="M2 2l20 20"/></svg>';
  function pwToggle(i) { var wrap = el('div', 'pw'), b = el('button', 'pw-eye', null, { type: 'button', 'aria-label': 'Parolni ko‘rsatish', title: 'Parolni ko‘rsatish', 'aria-pressed': 'false' }); b.innerHTML = EYE; b.addEventListener('click', function () { var show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.innerHTML = show ? EYE_OFF : EYE; var t = show ? 'Parolni yashirish' : 'Parolni ko‘rsatish'; b.setAttribute('aria-label', t); b.title = t; b.setAttribute('aria-pressed', show ? 'true' : 'false'); var p = i.value.length; i.focus(); try { i.setSelectionRange(p, p); } catch (e) {} }); wrap.appendChild(i); wrap.appendChild(b); return wrap; }
  function field(id, label, type, opts) { var w = el('div', 'fld'); w.appendChild(el('label', null, label, { for: id })); var i = el('input', null, null, { id: id, type: type || 'text', autocomplete: opts && opts.ac || 'off' }); w.appendChild(type === 'password' ? pwToggle(i) : i); w.appendChild(el('span', 'err')); return { w: w, i: i }; }
  function renderLogin(msg) {
    app.textContent = ''; var box = el('div', 'login'), c = el('div', 'card'), h = el('h1'); h.appendChild(el('b', null, 'AI SCHOOL')); h.appendChild(document.createTextNode(' Admin')); c.appendChild(h);
    c.appendChild(el('p', 'sub', 'Faqat vakolatli xodimlar uchun.'));
    var err = el('div', 'msg'); err.hidden = !msg; err.textContent = msg || ''; err.setAttribute('role', 'alert'); c.appendChild(err);
    var u = field('lu', 'Login', 'text', { ac: 'username' }), p = field('lp', 'Parol', 'password', { ac: 'current-password' }), go = el('button', 'btn pri', 'Kirish', { type: 'submit' }), f = el('form'); f.noValidate = true;
    f.appendChild(u.w); f.appendChild(p.w); f.appendChild(go); c.appendChild(f);
    f.addEventListener('submit', function (e) { e.preventDefault(); err.hidden = true; go.disabled = true;
      api('POST', 'login', { username: u.i.value.trim(), password: p.i.value }).then(function (j) { S.token = j.token; S.user = j.user; store('ais_admin_tok', j.token); store('ais_admin_user', JSON.stringify(j.user)); p.i.value = ''; renderShell(); }).catch(function (x) { go.disabled = false; err.hidden = false; err.textContent = errMsg(x); p.i.value = ''; p.i.focus(); }); });
    var sw = el('button', 'btn sm', 'Birinchi administratorni yaratish', { type: 'button' }); sw.style.marginTop = '1rem'; c.appendChild(sw);
    sw.addEventListener('click', function () { renderSetup(); });
    box.appendChild(c); app.appendChild(box); u.i.focus();
  }
  function renderSetup() {
    app.textContent = ''; var box = el('div', 'login'), c = el('div', 'card'); c.appendChild(el('h1', null, 'Birinchi administrator'));
    c.appendChild(el('p', 'sub', 'Bu faqat bir marta ishlaydi. Sozlash kaliti — Cloudflare Worker’da siz kiritgan ADMIN_SETUP_KEY sirri.'));
    var err = el('div', 'msg'); err.hidden = true; c.appendChild(err);
    var k = field('sk', 'Sozlash kaliti', 'password'), u = field('su', 'Login (lotin harf, raqam)', 'text', { ac: 'username' }), p = field('sp', 'Parol (kamida 10 belgi)', 'password', { ac: 'new-password' }), go = el('button', 'btn pri', 'Yaratish', { type: 'submit' }), back = el('button', 'btn', 'Orqaga', { type: 'button' }), f = el('form'); f.noValidate = true;
    [k, u, p].forEach(function (x) { f.appendChild(x.w); }); f.appendChild(go); f.appendChild(document.createTextNode(' ')); f.appendChild(back); c.appendChild(f);
    back.addEventListener('click', function () { renderLogin(); });
    f.addEventListener('submit', function (e) { e.preventDefault(); err.hidden = true; go.disabled = true;
      api('POST', 'setup', { key: k.i.value, username: u.i.value.trim(), password: p.i.value }).then(function () { toast('Administrator yaratildi. Endi kiring.', 'ok'); renderLogin(); }).catch(function (x) { go.disabled = false; err.hidden = false; err.textContent = x.fields ? (x.fields.password ? 'Parol kamida 10 belgi bo‘lsin.' : 'Login 3–32 belgi: lotin harf, raqam, . _ -') : errMsg(x); }); });
    box.appendChild(c); app.appendChild(box); k.i.focus();
  }

  /* ---------- qobiq ---------- */
  var route = 'dashboard', main, pending = {};
  function renderShell() {
    app.textContent = ''; bumpIdle();
    var shell = el('div', 'shell'), side = el('nav', 'side', null, { 'aria-label': 'Admin menyu' }); var br = el('div', 'brand'); br.appendChild(el('b', null, 'AI')); br.appendChild(document.createTextNode(' SCHOOL')); side.appendChild(br);
    function nav(id, label) { var b = el('button', 'nav', null, { type: 'button', 'data-r': id }); b.appendChild(el('span', null, label)); b.addEventListener('click', function () { go(id); side.classList.remove('open'); }); side.appendChild(b); return b; }
    nav('dashboard', 'Bosh panel');
    ORDER.forEach(function (k) { if (RUI[k].read.indexOf(S.user.role) >= 0) nav(k, RUI[k].label); });
    EXTRA.forEach(function (x) { if (x[2].indexOf(S.user.role) >= 0) nav(x[0], x[1]); });
    if (S.user.role === 'super_admin') nav('backup', 'Zaxira nusxa');
    side.appendChild(el('div', 'sp'));
    var out = el('button', 'nav', 'Chiqish', { type: 'button' }); out.addEventListener('click', function () { api('POST', 'logout', {}).catch(function () {}).then(function () { endSession(); }); }); side.appendChild(out);
    main = el('main', 'main'); shell.appendChild(side); shell.appendChild(main); app.appendChild(shell);
    shell.__side = side; window.__side = side; var lr = load('ais_admin_route'); go(lr && ((RUI[lr] && RUI[lr].read.indexOf(S.user.role) >= 0) || lr === 'dashboard' || extraOk(lr) || (lr === 'backup' && S.user.role === 'super_admin')) ? lr : 'dashboard');
    api('GET', 'dashboard').then(function (j) { var n = (j.applications || []).filter(function (x) { return x.status === 'yangi'; })[0]; if (n && n.n) { var b = side.querySelector('[data-r=applications]'); if (b) { var p = el('span', 'pill', String(n.n)); b.appendChild(p); } } }).catch(function () {});
  }
  function topbar(title, extra) {
    var t = el('div', 'top'), bg = el('button', 'btn burger', '☰', { type: 'button', 'aria-label': 'Menyu' }); bg.addEventListener('click', function () { window.__side.classList.toggle('open'); });
    t.appendChild(bg); t.appendChild(el('h2', null, title)); if (extra) extra.forEach(function (x) { t.appendChild(x); });
    var tb = el('button', 'btn sm', 'Mavzu', { type: 'button', 'aria-label': 'Yorug‘/qorong‘i mavzu' }); tb.addEventListener('click', function () { var d = document.documentElement, n = d.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'; d.setAttribute('data-theme', n); try { localStorage.setItem('ais_admin_theme', n); } catch (e) {} });
    if (window.AISBell) t.appendChild(window.AISBell.button()); t.appendChild(tb); t.appendChild(el('span', 'badge', S.user.username + ' · ' + ROLE_NAME[S.user.role])); return t;
  }
  function go(r) {
    route = r; store('ais_admin_route', r); [].forEach.call(document.querySelectorAll('.side .nav'), function (b) { if (b.getAttribute('data-r') === r) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    main.textContent = ''; if (r === 'dashboard') return viewDash(); if (r === 'backup') return viewBackup(); if (extraOk(r)) return r === 'docs' ? (window.ADM_DOCS ? window.ADM_DOCS.view() : main.appendChild(el('p', 'empty card', 'Hujjatlar moduli yuklanmadi (admin-docs.js).'))) : r === 'reports' ? viewReports() : r === 'settings' ? viewSettings() : viewMod(); if (RUI[r]) return viewList(r);
  }

  window.ADM = { el: el, api: api, modal: modal, toast: toast, errMsg: errMsg, topbar: topbar, confirmBox: confirmBox, main: function () { return main; } };

  /* ---------- bosh panel ---------- */
  function svg(t, a) { var e = document.createElementNS('http://www.w3.org/2000/svg', t); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function sumBy(arr, st) { var n = 0; (arr || []).forEach(function (x) { if (!st || x.status === st) n += x.n; }); return n; }
  function viewDash() {
    main.appendChild(topbar('Bosh panel')); var holder = el('div'); main.appendChild(holder); holder.appendChild(el('p', 'empty', 'Yuklanmoqda…'));
    api('GET', 'dashboard').then(function (j) {
      holder.textContent = ''; var st = el('div', 'stats');
      function stat(n, l, to) { var c = el('button', 'card stat', null, { type: 'button' }); c.style.cursor = 'pointer'; c.appendChild(el('div', 'n', String(n))); c.appendChild(el('div', 'l', l)); c.addEventListener('click', function () { go(to); }); st.appendChild(c); }
      if (j.applications) { stat(sumBy(j.applications, 'yangi'), 'Yangi murojaatlar', 'applications'); stat(sumBy(j.applications), 'Jami murojaatlar', 'applications'); }
      stat(sumBy(j.projects, 'pending'), 'Tekshiruvdagi loyihalar', 'projects'); stat(sumBy(j.projects, 'approved'), 'Tasdiqlangan loyihalar', 'projects');
      if (j.students) stat(sumBy(j.students, 'faol'), 'Faol o‘quvchilar', 'students'); stat(j.news, 'E’lon qilingan yangiliklar', 'news'); if (j.admins !== undefined) stat(j.admins, 'Administratorlar', 'admins');
      holder.appendChild(st); var ch = el('div', 'charts');
      if (AD.indexOf(S.user.role) >= 0) api('GET', 'lms-dashboard').then(function (d) { stat(d.students, 'O‘quvchilar (kabinet)', 'users'); stat(d.teachers, 'O‘qituvchilar', 'users'); stat(d.groups, 'Faol guruhlar', 'groups'); stat(d.att_percent + '%', 'O‘rtacha davomat', 'reports'); stat(money(d.income_month), 'Shu oy tushumi', 'payments'); stat(d.debtors + ' ta / ' + money(d.debt), 'Qarzdorlar', 'reports'); stat(d.certificates, 'Berilgan sertifikatlar', 'certificates'); if (d.reports) stat(d.reports, 'Yangi chat shikoyatlari', 'modreports'); }).catch(function () {});
      if (j.daily) { var c1 = el('div', 'card chart'); c1.appendChild(el('h3', null, 'Murojaatlar — oxirgi 30 kun')); var map = {}; j.daily.forEach(function (d) { map[d.d] = d.n; }); var days = [], mx = 1, i;
        for (i = 29; i >= 0; i--) { var d = new Date(Date.now() - i * 864e5), k = d.toISOString().slice(0, 10); days.push([k, map[k] || 0]); mx = Math.max(mx, map[k] || 0); }
        var sv = svg('svg', { viewBox: '0 0 300 120', role: 'img', 'aria-label': 'Murojaatlar grafigi' }); days.forEach(function (x, ix) { var h = Math.round(x[1] / mx * 90); var r = svg('rect', { x: ix * 10 + 1, y: 100 - h, width: 8, height: h, rx: 2, class: 'bar' }); var tt = svg('title', {}); tt.textContent = x[0] + ': ' + x[1]; r.appendChild(tt); sv.appendChild(r); });
        var t1 = svg('text', { x: 0, y: 114 }); t1.textContent = days[0][0].slice(5); var t2 = svg('text', { x: 300, y: 114, 'text-anchor': 'end' }); t2.textContent = days[29][0].slice(5) + ' (maks ' + mx + ')'; sv.appendChild(t1); sv.appendChild(t2); c1.appendChild(sv); ch.appendChild(c1); }
      function bars(title, rows, lab) { var c = el('div', 'card'); c.appendChild(el('h3', null, title)); var b = el('div', 'bars'), m = 1; rows.forEach(function (x) { m = Math.max(m, x.n); }); if (!rows.length) b.appendChild(el('p', 'empty', 'Ma’lumot yo‘q'));
        rows.forEach(function (x) { var r = el('div', 'r'); r.appendChild(el('span', null, lab[x.status] || x.status)); var t = el('span', 't'), i = el('i'); i.style.width = Math.round(x.n / m * 100) + '%'; t.appendChild(i); r.appendChild(t); r.appendChild(el('b', null, String(x.n))); b.appendChild(r); }); c.appendChild(b); ch.appendChild(c); }
      bars('Loyihalar holati', j.projects, ST); if (j.applications) bars('Murojaatlar holati', j.applications, {}); if (j.students) bars('O‘quvchilar', j.students, {});
      holder.appendChild(ch);
    }).catch(function (e) { holder.textContent = ''; holder.appendChild(el('p', 'empty', errMsg(e))); });
  }

  /* ---------- ro'yxat + CRUD ---------- */
  function cell(c, row, key) {
    var v = row[c[0]], td = el('td'), t = c[2];
    if (t === 'st') { var s = el('span', 'badge ' + String(v).replace(/[^a-z]/g, ''), (ST[v] || v)); td.appendChild(s); }
    else if (t === 'bool') td.textContent = v ? '★' : '';
    else if (t === 'pub') td.appendChild(el('span', 'badge ' + (v ? 'on' : 'off'), v ? 'E’lon qilingan' : 'Qoralama'));
    else if (t === 'act') td.appendChild(el('span', 'badge ' + (v ? 'on' : 'off'), v ? 'Ha' : 'Yo‘q'));
    else if (t === 'date') td.textContent = fmtDate(v);
    else if (t === 'role') td.textContent = ROLE_NAME[v] || v;
    else if (t === 'urole') td.textContent = UROLE[v] || v;
    else if (t === 'money') td.textContent = money(v);
    else if (t === 'cst') td.appendChild(el('span', 'badge ' + (v === 'active' ? 'on' : 'off'), v === 'active' ? 'Faol' : 'Bekor qilingan'));
    else if (t === 'aud') td.textContent = { all: 'Hammaga', students: 'O‘quvchilar', teachers: 'O‘qituvchilar', parents: 'Ota-onalar', group: 'Guruh' }[v] || v;
    else if (t === 'cs') td.textContent = row.course || row.service || '';
    else { var sp = el('span', t === 'cut' ? 'cut' : null, v == null ? '' : String(v)); td.appendChild(sp); }
    return td;
  }
  function money(n) { return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' so‘m'; }
  function viewList(k) {
    var R = RUI[k], st = { q: '', status: '', page: 1 }, timer;
    var extra = [];
    if (R.csv) { var cb = el('button', 'btn', 'CSV yuklab olish', { type: 'button' }); cb.addEventListener('click', function () { cb.disabled = true; api('GET', k + '/export.csv', undefined, true).then(function (r) { return r.blob(); }).then(function (b) { download(k + '.csv', [b], 'text/csv'); }).catch(function (e) { toast(errMsg(e), 'err'); }).then(function () { cb.disabled = false; }); }); extra.push(cb); }
    if (R.import && R.write.indexOf(S.user.role) >= 0) { var ib = el('button', 'btn', 'CSV import', { type: 'button' }); ib.addEventListener('click', function () { openImport(load2); }); extra.push(ib); }
    var canAdd = !R.readonly && R.write.indexOf(S.user.role) >= 0 && (!R.add || R.add.indexOf(S.user.role) >= 0);
    if (canAdd) { var ab = el('button', 'btn pri', '+ Qo‘shish', { type: 'button' }); ab.addEventListener('click', function () { openForm(k, null, load2); }); extra.push(ab); }
    main.appendChild(topbar(R.label, extra));
    var tools = el('div', 'tools'), q = el('input', null, null, { type: 'search', placeholder: 'Qidirish…', 'aria-label': 'Qidirish', maxlength: '60' }); tools.appendChild(q);
    var list = R.statusOpts || R.statusList;
    if (R.statusOpts || R.statusList) { var sel = el('select', null, null, { 'aria-label': 'Holat bo‘yicha' }); sel.appendChild(el('option', null, 'Barcha holatlar', { value: '' })); (R.statusList || Object.keys(R.statusOpts)).forEach(function (s) { sel.appendChild(el('option', null, (R.statusOpts && R.statusOpts[s]) || s, { value: s })); }); sel.addEventListener('change', function () { st.status = sel.value; st.page = 1; load2(); }); tools.appendChild(sel); }
    main.appendChild(tools); var box = el('div'), pg = el('div', 'pager'); main.appendChild(box); main.appendChild(pg);
    q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { st.q = q.value.trim(); st.page = 1; load2(); }, 350); });
    function load2() {
      var qs = '?page=' + st.page + (st.q ? '&q=' + encodeURIComponent(st.q) : '') + (st.status ? '&status=' + encodeURIComponent(st.status) : '');
      api('GET', k + qs).then(function (j) {
        if (route !== k) return; box.textContent = ''; pg.textContent = '';
        if (!j.items.length) { box.appendChild(el('p', 'empty card', 'Hozircha yozuv yo‘q.')); return; }
        var tw = el('div', 'tw'), tb = el('table'), th = el('tr');
        R.cols.forEach(function (c) { th.appendChild(el('th', null, c[1])); }); th.appendChild(el('th', null, 'Amallar')); tb.appendChild(el('thead')).appendChild(th); var body = el('tbody');
        j.items.forEach(function (row) {
          var tr = el('tr'); R.cols.forEach(function (c) { tr.appendChild(cell(c, row, k)); }); var ac = el('td'), w = el('div', 'act'); w.style.display = 'flex'; w.style.gap = '.35rem'; w.style.flexWrap = 'wrap';
          function B(t, cls, fn) { var b = el('button', 'btn sm ' + (cls || ''), t, { type: 'button' }); b.addEventListener('click', fn); w.appendChild(b); }
          if (k === 'projects' && R.write.indexOf(S.user.role) >= 0) {
            B('Oldindan ko‘rish', 'pri', function () { openProject(row.id, load2); });
            if (row.status !== 'approved') B('Tasdiqlash', '', function () { quick(k, row.id, { status: 'approved' }, load2); });
            if (row.status === 'pending') B('Rad etish', '', function () { var i = el('input', null, null, { type: 'text', maxlength: '200', placeholder: 'Sababi (ixtiyoriy)' }); modal('Loyihani rad etish', i, [{ text: 'Bekor qilish' }, { text: 'Rad etish', cls: 'dng', fn: function (c) { c(); quick(k, row.id, { status: 'rejected', reject_reason: i.value }, load2); } }]); });
            if (row.status === 'approved') B('Yashirish', '', function () { quick(k, row.id, { status: 'hidden' }, load2); });
            B(row.featured ? '★ Olib tashlash' : '☆ Tanlash', '', function () { quick(k, row.id, { featured: !row.featured }, load2); });
          }
          if (R.readonly) { } else if (R.write.indexOf(S.user.role) >= 0) B('Tahrirlash', '', function () { openForm(k, row.id, load2); });
          if (k === 'users' && R.write.indexOf(S.user.role) >= 0) B('Parolni tiklash', '', function () { confirmBox(row.username + ' uchun yangi parol yaratilsinmi? Eski parol ishlamay qoladi.', 'Tiklash').then(function (ok) { if (!ok) return; api('PUT', 'users/' + row.id, { reset: true }).then(function (j) { showCreds(row.username, j.password); }).catch(function (e) { toast(errMsg(e), 'err'); }); }); }); 
          if (R.del.indexOf(S.user.role) >= 0 && !R.readonly) B('O‘chirish', 'dng', function () { confirmBox('Rostdan o‘chirasizmi? Bu amalni qaytarib bo‘lmaydi.', 'O‘chirish', true).then(function (ok) { if (ok) api('DELETE', k + '/' + row.id).then(function () { toast('O‘chirildi', 'ok'); load2(); }).catch(function (e) { toast(errMsg(e), 'err'); }); }); });
          if (R.readonly) B('Ko‘rish', '', function () { openView(k, row); });
          ac.appendChild(w); tr.appendChild(ac); body.appendChild(tr);
        });
        tb.appendChild(body); tw.appendChild(tb); box.appendChild(tw);
        var pages = Math.ceil(j.total / j.per); if (pages > 1) { var pv = el('button', 'btn sm', '←', { type: 'button' }), nx = el('button', 'btn sm', '→', { type: 'button' }); pv.disabled = st.page <= 1; nx.disabled = st.page >= pages; pv.addEventListener('click', function () { st.page--; load2(); }); nx.addEventListener('click', function () { st.page++; load2(); }); pg.appendChild(pv); pg.appendChild(el('span', null, st.page + ' / ' + pages + ' (jami ' + j.total + ')')); pg.appendChild(nx); }
      }).catch(function (e) { box.textContent = ''; box.appendChild(el('p', 'empty card', errMsg(e))); });
    }
    load2();
  }

  function csvC(v) { var x = String(v == null ? '' : v); if (/^[=+\-@\t\r]/.test(x)) x = "'" + x; return /[",;\n\r]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }
  function showCreds(user, pw) {
    var box = el('div'); box.appendChild(el('p', 'warn', 'Bu parol faqat hozir ko‘rsatiladi. Uni foydalanuvchiga yetkazing — keyin ko‘rib bo‘lmaydi. Birinchi kirishda foydalanuvchi parolni o‘zgartiradi.'));
    var dl = el('dl', 'kv'); dl.appendChild(el('dt', null, 'Login')); dl.appendChild(el('dd', null, user)); dl.appendChild(el('dt', null, 'Parol')); var pd = el('dd', null, pw); pd.style.fontFamily = 'ui-monospace,Consolas,monospace'; pd.style.fontSize = '1.2rem'; dl.appendChild(pd); box.appendChild(dl);
    modal('Kirish ma’lumotlari', box, [{ text: 'Nusxalash', cls: 'pri', fn: function (close, btn) { try { navigator.clipboard.writeText('Login: ' + user + '\nParol: ' + pw).then(function () { toast('Nusxalandi', 'ok'); }, function () { toast('Nusxalab bo‘lmadi', 'err'); }); } catch (e) { toast('Nusxalab bo‘lmadi', 'err'); } return false; } }, { text: 'Yopish' }]);
  }
  function openImport(reload) {
    var box = el('div'); box.appendChild(el('p', null, 'Har bir qatorga bittadan foydalanuvchi yozing (yoki CSV fayl tanlang). Ustunlar ; yoki vergul bilan ajratiladi:'));
    var code = el('p', 'hint', 'Ism familiya ; telefon ; rol ; guruh nomi ; login'); code.style.fontFamily = 'ui-monospace,Consolas,monospace'; box.appendChild(code);
    box.appendChild(el('p', 'hint', 'Faqat ism majburiy. Rol: student, teacher yoki parent (bo‘sh bo‘lsa student). Guruh nomi mavjud guruhga mos kelishi kerak. Login bo‘sh bo‘lsa avtomatik beriladi. Bir martada 200 tagacha qator.'));
    var ta = el('textarea', null, null, { rows: '8', placeholder: 'Ali Karimov;+998901112233;student;Python-1', 'aria-label': 'Foydalanuvchilar ro‘yxati' }); ta.style.width = '100%'; box.appendChild(ta);
    var fi = el('input', null, null, { type: 'file', accept: '.csv,.txt,text/csv,text/plain', 'aria-label': 'CSV fayl' }); fi.style.marginTop = '.5rem'; box.appendChild(fi);
    fi.addEventListener('change', function () { var f = fi.files[0]; if (!f) return; if (f.size > 2e5) { toast('Fayl juda katta', 'err'); fi.value = ''; return; } var fr = new FileReader(); fr.onload = function () { ta.value = String(fr.result || '').replace(/^\uFEFF/, ''); }; fr.readAsText(f); });
    var out = el('div'); box.appendChild(out);
    modal('Ommaviy import', box, [{ text: 'Yopish' }, { text: 'Import qilish', cls: 'pri', fn: function (close, btn) {
      var lines = ta.value.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean), rows = [];
      lines.forEach(function (ln, i) { var d = ln.indexOf(';') >= 0 ? ';' : ln.indexOf('\t') >= 0 ? '\t' : ','; var c = ln.split(d).map(function (x) { return x.trim().replace(/^"|"$/g, ''); }); if (i === 0 && /^(ism|full_name|name|fio)/i.test(c[0])) return; rows.push({ full_name: c[0] || '', phone: c[1] || '', role: (c[2] || 'student').toLowerCase(), group: c[3] || '', username: c[4] || '' }); });
      if (!rows.length) { toast('Qator topilmadi', 'err'); return false; } if (rows.length > 200) { toast('200 tadan ko‘p qator', 'err'); return false; }
      btn.disabled = true; out.textContent = ''; var res = [], idx = 0, ERRN = { name: 'Ism noto‘g‘ri', username: 'Login noto‘g‘ri', group: 'Guruh topilmadi', exists: 'Login band', fail: 'Xatolik' };
      function next() {
        if (idx >= rows.length) { btn.disabled = false; var okn = res.filter(function (x) { return x.ok; }).length; out.appendChild(el('p', 'warn', okn + ' / ' + rows.length + ' ta foydalanuvchi yaratildi. Parollar faqat hozir ko‘rsatiladi — faylni yuklab oling.'));
          var bad = res.filter(function (x) { return !x.ok; }); bad.forEach(function (x) { out.appendChild(el('p', 'hint', (x.row + 1) + '-qator (' + (rows[x.row].full_name || '—') + '): ' + (ERRN[x.error] || x.error))); });
          if (okn) { var dl = el('button', 'btn pri', 'Loginlar va parollarni yuklab olish (CSV)', { type: 'button' }); dl.addEventListener('click', function () { var t = ['full_name,role,username,password'].concat(res.filter(function (x) { return x.ok; }).map(function (x) { return [x.full_name, x.role, x.username, x.password].map(csvC).join(','); })).join('\r\n'); download('foydalanuvchilar-parollar.csv', ['\uFEFF' + t], 'text/csv'); }); out.appendChild(dl); }
          reload(); return; }
        var chunk = rows.slice(idx, idx + 10); api('POST', 'users-import', { rows: chunk }).then(function (j) { j.results.forEach(function (x) { x.row += idx; res.push(x); }); idx += chunk.length; next(); }).catch(function (e) { toast(errMsg(e), 'err'); btn.disabled = false; });
      }
      next(); return false; } }]);
  }
  function safeUrl(u) { u = String(u || '').trim(); return /^https?:\/\/[^\s]+$/i.test(u) ? u : ''; }
  function openProject(id, reload) {
    var wrap = el('div', 'pv'); wrap.appendChild(el('p', 'empty', 'Yuklanmoqda…'));
    var mm = modal('Loyihani oldindan ko‘rish', wrap, [{ text: 'Yopish' }]); mm.el.classList.add('wide');
    api('GET', 'projects/' + id).then(function (j) {
      var it = j.item || {}; wrap.textContent = '';
      var canW = RUI.projects.write.indexOf(S.user.role) >= 0;
      var head = el('div', 'pv-head'), bd = el('div', 'pv-badges');
      bd.appendChild(el('span', 'badge ' + String(it.status || '').replace(/[^a-z]/g, ''), ST[it.status] || it.status || ''));
      if (it.category) bd.appendChild(el('span', 'badge pv-cat', it.category));
      bd.appendChild(el('span', 'badge ' + (it.student_id ? 'on' : ''), it.student_id ? 'Kabinet (LMS foydalanuvchi)' : it.source === 'admin' ? 'Admin qo‘shgan' : 'Saytdagi forma orqali'));
      if (it.featured) bd.appendChild(el('span', 'badge pv-star', '★ Tanlangan'));
      head.appendChild(bd); head.appendChild(el('h4', 'pv-title', it.title || '')); head.appendChild(el('p', 'pv-sum', it.summary || '')); wrap.appendChild(head);
      var grid = el('div', 'pv-grid'), left = el('div', 'pv-left'), right = el('div', 'pv-right');
      var cover = el('div', 'pv-cover');
      if (/^data:image\/(jpeg|png|webp);base64,/.test(String(it.image || ''))) { var im = el('img', null, null, { alt: 'Loyiha rasmi' }); im.src = it.image; cover.appendChild(im); }
      else { cover.classList.add('none'); cover.appendChild(el('span', null, 'Rasm yuborilmagan')); }
      left.appendChild(cover);
      left.appendChild(el('h5', 'pv-h', 'Batafsil tavsif'));
      left.appendChild(el('div', 'pv-desc' + (it.description ? '' : ' mute'), it.description || 'Batafsil tavsif yozilmagan.'));
      var techs = String(it.tech || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      if (techs.length) { left.appendChild(el('h5', 'pv-h', 'Texnologiyalar')); var tw = el('div', 'pv-tech'); techs.slice(0, 20).forEach(function (t) { tw.appendChild(el('span', 'pv-chip', t)); }); left.appendChild(tw); }
      var dl = el('dl', 'kv');
      function kv(a, b) { dl.appendChild(el('dt', null, a)); dl.appendChild(el('dd', null, b || '—')); }
      kv('Muallif', it.author); kv('Sinf / guruh', it.author_class); kv('Aloqa (faqat admin)', it.contact); kv('Yuborilgan', fmtDate(it.created_at)); if (it.updated_at) kv('Yangilangan', fmtDate(it.updated_at));
      if (it.reject_reason) kv('Rad etish sababi', it.reject_reason); if (it.teacher_note) kv('O‘qituvchi izohi', it.teacher_note);
      right.appendChild(dl);
      var links = [['GitHub', it.repo_url], ['Jonli demo', it.demo_url], ['Video', it.video]].filter(function (x) { return x[1]; });
      if (links.length) { right.appendChild(el('h5', 'pv-h', 'Havolalar')); var lw = el('div', 'pv-links'); links.forEach(function (x) { var u = safeUrl(x[1]); if (u) { var a = el('a', 'btn sm', x[0] + ' ↗', { href: u, target: '_blank', rel: 'noopener noreferrer' }); lw.appendChild(a); } else lw.appendChild(el('span', 'badge off', x[0] + ': noto‘g‘ri havola')); }); right.appendChild(lw); }
      grid.appendChild(left); grid.appendChild(right); wrap.appendChild(grid);
      if (canW) {
        var act = el('div', 'pv-act');
        function PB(t, cls, fn) { var b = el('button', 'btn ' + (cls || ''), t, { type: 'button' }); b.addEventListener('click', function () { b.disabled = true; fn(b); }); act.appendChild(b); }
        function done() { mm.close(); reload(); }
        if (it.status !== 'approved') PB('✓ Tasdiqlash', 'pri', function (b) { api('PUT', 'projects/' + id, { status: 'approved' }).then(function () { toast('Tasdiqlandi', 'ok'); done(); }).catch(function (e) { b.disabled = false; toast(errMsg(e), 'err'); }); });
        if (it.status !== 'rejected') PB('✕ Rad etish', 'dng', function (b) { b.disabled = false; var inp = el('input', null, null, { type: 'text', maxlength: '200', placeholder: 'Sababi (ixtiyoriy)' }); modal('Loyihani rad etish', inp, [{ text: 'Bekor qilish' }, { text: 'Rad etish', cls: 'dng', fn: function (c, bb) { bb.disabled = true; api('PUT', 'projects/' + id, { status: 'rejected', reject_reason: inp.value.trim() }).then(function () { c(); toast('Rad etildi', 'ok'); done(); }).catch(function (e) { bb.disabled = false; toast(errMsg(e), 'err'); }); } }]); });
        if (it.status === 'approved') PB('Yashirish', '', function (b) { api('PUT', 'projects/' + id, { status: 'hidden' }).then(function () { toast('Saqlandi', 'ok'); done(); }).catch(function (e) { b.disabled = false; toast(errMsg(e), 'err'); }); });
        if (RUI.projects.write.indexOf(S.user.role) >= 0 && ED.indexOf(S.user.role) >= 0) PB('Tahrirlash', '', function () { mm.close(); openForm('projects', id, reload); });
        wrap.appendChild(act);
      }
    }).catch(function (e) { wrap.textContent = ''; wrap.appendChild(el('p', 'empty card', errMsg(e))); });
  }
  function quick(k, id, patch, reload) { api('PUT', k + '/' + id, patch).then(function () { toast('Saqlandi', 'ok'); reload(); }).catch(function (e) { toast(errMsg(e), 'err'); }); }
  function openView(k, row) { var dl = el('dl', 'kv'); Object.keys(row).forEach(function (x) { dl.appendChild(el('dt', null, x)); dl.appendChild(el('dd', null, row[x] == null ? '' : String(row[x]))); }); modal('Yozuv #' + row.id, dl, [{ text: 'Yopish' }]); }
  function openForm(k, id, reload) {
    var R = RUI[k], form = el('form'), grid = el('div', 'fgrid'), refs = {}, imgState = { changed: false, val: null }; form.noValidate = true; form.appendChild(grid);
    R.form.forEach(function (f) {
      if (f.n === 'password' && false) return;
      var w = el('div', 'fld' + (f.t === 'check' ? ' chk' : '') + (f.full ? ' full' : '')), inp, id2 = 'f_' + f.n;
      if (f.t === 'check') { inp = el('input', null, null, { type: 'checkbox', id: id2 }); inp.checked = !!f.def; w.appendChild(inp); w.appendChild(el('label', null, f.l, { for: id2 })); }
      else {
        w.appendChild(el('label', null, f.l + (f.req ? ' *' : ''), { for: id2 }));
        if (f.t === 'textarea') { inp = el('textarea', null, null, { id: id2, rows: String(f.rows || 4) }); }
        else if (f.t === 'perms') { inp = el('div', 'permbox'); Object.keys(PERMS).forEach(function (pk) { var lb = el('label', 'permi'), cb = el('input', null, null, { type: 'checkbox', value: pk }); lb.appendChild(cb); lb.appendChild(document.createTextNode(' ' + PERMS[pk])); inp.appendChild(lb); }); }
        else if (f.t === 'ref') { inp = el('select', null, null, { id: id2 }); inp.appendChild(el('option', null, '— tanlanmagan —', { value: '' })); }
        else if (f.t === 'select') { inp = el('select', null, null, { id: id2 }); f.opts.forEach(function (o) { inp.appendChild(el('option', null, (f.lab && f.lab[o]) || o, { value: o })); }); }
        else if (f.t === 'image') { inp = el('input', null, null, { type: 'file', id: id2, accept: 'image/jpeg,image/png,image/webp' }); var pv = el('img', 'prev'); pv.hidden = true; pv.alt = 'Rasm'; var rm = el('button', 'btn sm', 'Rasmni olib tashlash', { type: 'button' }); rm.hidden = true; w.appendChild(inp); w.appendChild(pv); w.appendChild(rm);
          inp.addEventListener('change', function () { var file = inp.files[0]; if (!file) return; compress(file).then(function (d) { imgState.changed = true; imgState.val = d; pv.src = d; pv.hidden = false; rm.hidden = false; }).catch(function (e) { inp.value = ''; toast(e.message, 'err'); }); });
          rm.addEventListener('click', function () { imgState.changed = true; imgState.val = ''; pv.hidden = true; rm.hidden = true; inp.value = ''; }); refs[f.n] = { f: f, inp: inp, pv: pv, rm: rm, w: w }; grid.appendChild(w); return; }
        else inp = el('input', null, null, { type: f.t === 'number' ? 'number' : f.t === 'date' ? 'date' : f.t === 'password' ? 'password' : 'text', id: id2, autocomplete: f.t === 'password' ? 'new-password' : 'off' });
        w.appendChild(inp);
      }
      if (f.hint) w.appendChild(el('span', 'hint', f.hint)); w.appendChild(el('span', 'err')); refs[f.n] = { f: f, inp: inp, w: w }; grid.appendChild(w);
    });
    var refReady = [];
    Object.keys(refs).forEach(function (n) { var r = refs[n]; if (r.f.t !== 'ref') return; r.ready = api('GET', r.f.ref + (r.f.ref.indexOf('?') >= 0 ? '&' : '?') + 'per=200').then(function (j) { j.items.forEach(function (it) { r.inp.appendChild(el('option', null, String(it[r.f.lab]) + (it.username ? ' (' + it.username + ')' : ''), { value: String(it.id) })); }); }).catch(function () {}); refReady.push(r.ready); });
    function fill(item) { Object.keys(refs).forEach(function (n) { var r = refs[n], v = item[n]; if (r.f.t === 'perms') { var have = String(v || '').split(','); [].forEach.call(r.inp.querySelectorAll('input'), function (c) { c.checked = have.indexOf(c.value) >= 0; }); } else if (r.f.t === 'check') r.inp.checked = !!v; else if (r.f.t === 'image') { if (v) { r.pv.src = v; r.pv.hidden = false; r.rm.hidden = false; } } else if (r.f.t === 'ref') { r.ready.then(function () { r.inp.value = v ? String(v) : ''; }); } else if (r.f.t !== 'password' && v != null) r.inp.value = v; }); }
    function collect() { var o = {}; Object.keys(refs).forEach(function (n) { var r = refs[n], f = r.f; if (f.t === 'perms') { o[n] = [].filter.call(r.inp.querySelectorAll('input'), function (c) { return c.checked; }).map(function (c) { return c.value; }); } else if (f.t === 'check') o[n] = r.inp.checked; else if (f.t === 'image') { if (imgState.changed) o[n] = imgState.val; } else if (f.t === 'password') { if (r.inp.value || !id) o[n] = r.inp.value; } else if (f.t === 'number') o[n] = r.inp.value === '' ? 0 : Number(r.inp.value); else if (f.t === 'ref') o[n] = r.inp.value === '' ? 0 : Number(r.inp.value); else o[n] = r.inp.value; }); return o; }
    function showErr(fields) { Object.keys(refs).forEach(function (n) { var r = refs[n], bad = fields && fields[n]; r.w.classList.toggle('bad', !!bad); var e = r.w.querySelector('.err'); if (e) e.textContent = bad ? ({ required: 'Majburiy', short: 'Juda qisqa', format: 'Format noto‘g‘ri', https: 'https:// bilan boshlansin', youtube: 'YouTube havolasi noto‘g‘ri', bad: 'Noto‘g‘ri qiymat', date: 'Sana noto‘g‘ri', self: 'O‘zingizni o‘zgartirib bo‘lmaydi', last_super: 'Oxirgi super admin', unknown: 'Bunday o‘quvchi topilmadi' }[bad] || 'Noto‘g‘ri') : ''; }); }
    var m = modal((id ? 'Tahrirlash' : 'Yangi yozuv') + ' — ' + R.label, form, [{ text: 'Bekor qilish' }, { text: 'Saqlash', cls: 'pri', fn: function (close, btn) { submit(close, btn); } }]);
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    function submit(close, btn) { showErr(null); btn.disabled = true; var body = collect(); (id ? api('PUT', k + '/' + id, body) : api('POST', k, body)).then(function (j) { close(); if (j && j.password) showCreds(body.username || '', j.password); else toast('Saqlandi', 'ok'); reload(); }).catch(function (e) { btn.disabled = false; if (e.fields) { showErr(e.fields); toast(errMsg(e), 'err'); } else toast(errMsg(e), 'err'); }); }
    if (id) api('GET', k + '/' + id).then(function (j) { fill(j.item); }).catch(function (e) { toast(errMsg(e), 'err'); }); else if (k === 'projects') { refs.status.inp.value = 'approved'; }
  }

  /* ---------- hisobotlar / sozlamalar / shikoyatlar ---------- */
  var REPS = [['attendance', 'Davomat'], ['payments', 'To‘lovlar va qarzdorlik'], ['ranking', 'Reyting'], ['certificates', 'Sertifikatlar'], ['teachers', 'O‘qituvchilar faoliyati'], ['income', 'Daromad (shu yil)'], ['courses', 'Kurslar bo‘yicha']];
  function viewReports() {
    var st = { name: 'attendance' }, sel = el('select', null, null, { 'aria-label': 'Hisobot turi' });
    REPS.forEach(function (x) { sel.appendChild(el('option', null, x[1], { value: x[0] })); }); sel.style.padding = '.45rem .7rem';
    var csv = el('button', 'btn', 'CSV (Excel)', { type: 'button' }), pr = el('button', 'btn', 'Chop etish / PDF', { type: 'button' });
    main.appendChild(topbar('Hisobotlar', [sel, csv, pr])); var out = el('div', 'rep'); main.appendChild(out);
    function load() { out.textContent = ''; out.appendChild(el('p', 'empty', 'Yuklanmoqda…')); api('GET', 'reports/' + st.name).then(function (j) { out.textContent = ''; var nm = REPS.filter(function (x) { return x[0] === st.name; })[0][1]; out.appendChild(el('h3', 'rep-t', nm + ' — ' + new Date().toISOString().slice(0, 10)));
      if (!j.rows.length) { out.appendChild(el('p', 'empty card', 'Ma’lumot yo‘q')); return; }
      var tw = el('div', 'tw'), tb = el('table'), th = el('tr'); j.columns.forEach(function (c) { th.appendChild(el('th', null, c)); }); tb.appendChild(el('thead')).appendChild(th); var body = el('tbody'); j.rows.forEach(function (r) { var tr = el('tr'); r.forEach(function (v) { tr.appendChild(el('td', null, v == null ? '' : String(v))); }); body.appendChild(tr); }); tb.appendChild(body); tw.appendChild(tb); out.appendChild(tw);
    }).catch(function (e) { out.textContent = ''; out.appendChild(el('p', 'empty card', errMsg(e))); }); }
    sel.addEventListener('change', function () { st.name = sel.value; load(); });
    csv.addEventListener('click', function () { csv.disabled = true; api('GET', 'reports/' + st.name + '?format=csv', undefined, true).then(function (r) { return r.blob(); }).then(function (b) { download(st.name + '.csv', [b], 'text/csv'); }).catch(function (e) { toast(errMsg(e), 'err'); }).then(function () { csv.disabled = false; }); });
    pr.addEventListener('click', function () { window.print(); });
    load();
  }
  function viewSettings() {
    main.appendChild(topbar('Ball va daraja sozlamalari')); var h = el('div'); main.appendChild(h); h.appendChild(el('p', 'empty', 'Yuklanmoqda…'));
    api('GET', 'settings').then(function (j) {
      h.textContent = ''; var c = el('div', 'card form-card'); c.style.marginBottom = '1rem'; c.appendChild(el('h3', null, 'Avtomatik ballar'));
      function num(l, v) { var w = el('div', 'fld'); w.appendChild(el('label', null, l)); var i = el('input', null, null, { type: 'number', min: '0', max: '1000' }); i.value = v; w.appendChild(i); c.appendChild(w); return i; }
      var pa = num('Darsga kelganda (har dars uchun ball)', j.points.present), pj = num('Loyiha tasdiqlanganda', j.points.project);
      var sv = el('button', 'btn pri', 'Ballarni saqlash', { type: 'button' }); c.appendChild(sv); h.appendChild(c);
      sv.addEventListener('click', function () { sv.disabled = true; api('PUT', 'settings', { points: { present: Number(pa.value), project: Number(pj.value) } }).then(function () { toast('Saqlandi', 'ok'); }).catch(function (e) { toast(e.fields ? 'Qiymat 0–1000 oralig‘ida bo‘lsin' : errMsg(e), 'err'); }).then(function () { sv.disabled = false; }); });
      var c2 = el('div', 'card form-card'); c2.appendChild(el('h3', null, 'Darajalar')); c2.appendChild(el('p', 'hint', 'Birinchi daraja 0 balldan boshlanadi, keyingilari o‘sib borishi kerak.'));
      var rows = el('div'), list = j.levels.map(function (l) { return { name: l.name, min: l.min }; });
      function draw() { rows.textContent = ''; list.forEach(function (l, i) { var r = el('div', 'who'), n = el('input', null, null, { type: 'text', maxlength: '30', 'aria-label': 'Daraja nomi' }), m = el('input', null, null, { type: 'number', min: '0', 'aria-label': 'Minimal ball' }); n.value = l.name; m.value = l.min; n.addEventListener('input', function () { l.name = n.value; }); m.addEventListener('input', function () { l.min = Number(m.value); }); r.appendChild(n); r.appendChild(m); r.appendChild(el('span', 'hint', 'ball dan')); if (list.length > 2) { var d = el('button', 'btn sm dng', '×', { type: 'button', 'aria-label': 'O‘chirish' }); d.addEventListener('click', function () { list.splice(i, 1); draw(); }); r.appendChild(d); } rows.appendChild(r); }); }
      draw(); c2.appendChild(rows); var add = el('button', 'btn sm', '+ Daraja qo‘shish', { type: 'button' }), sv2 = el('button', 'btn pri', 'Darajalarni saqlash', { type: 'button' }); add.addEventListener('click', function () { var mx = list.length ? list[list.length - 1].min : 0; list.push({ name: '', min: mx + 100 }); draw(); }); c2.appendChild(add); c2.appendChild(document.createTextNode(' ')); c2.appendChild(sv2); h.appendChild(c2);
      sv2.addEventListener('click', function () { sv2.disabled = true; api('PUT', 'settings', { levels: list }).then(function () { toast('Saqlandi', 'ok'); }).catch(function (e) { toast(e.fields ? 'Darajalar noto‘g‘ri: nomlar to‘ldirilsin, ballar o‘sib borsin, birinchisi 0' : errMsg(e), 'err'); }).then(function () { sv2.disabled = false; }); });
    }).catch(function (e) { h.textContent = ''; h.appendChild(el('p', 'empty card', errMsg(e))); });
  }
  function viewMod() {
    main.appendChild(topbar('Chat shikoyatlari')); var h = el('div'); main.appendChild(h);
    function load() { h.textContent = ''; h.appendChild(el('p', 'empty', 'Yuklanmoqda…')); api('GET', 'modreports').then(function (j) {
      h.textContent = ''; if (!j.items.length) { h.appendChild(el('p', 'empty card', 'Shikoyatlar yo‘q.')); return; }
      j.items.forEach(function (x) { var c = el('div', 'card'); c.style.marginBottom = '.8rem'; var top = el('div', 'who'); top.appendChild(el('b', null, x.sender)); top.appendChild(el('span', 'badge ' + (x.status === 'new' ? 'pending' : 'on'), x.status === 'new' ? 'Yangi' : x.status === 'resolved' ? 'Hal qilindi' : 'Rad etildi')); top.appendChild(el('span', 'hint', (x.group_name || 'Shaxsiy xabar') + ' · ' + fmtDate(x.created_at))); c.appendChild(top);
        c.appendChild(el('p', null, x.deleted ? '[Xabar o‘chirilgan]' : x.body)); c.appendChild(el('p', 'hint', 'Shikoyat qildi: ' + x.reporter + (x.reason ? ' — ' + x.reason : '')));
        if (x.status === 'new') { var ac = el('div', 'who'), d1 = el('button', 'btn sm dng', 'Xabarni o‘chirish va yopish', { type: 'button' }), d2 = el('button', 'btn sm', 'Rad etish (xabar joyida)', { type: 'button' });
          d1.addEventListener('click', function () { api('PUT', 'modreports/' + x.id, { status: 'resolved', delete_message: true }).then(function () { toast('Bajarildi', 'ok'); load(); }).catch(function (e) { toast(errMsg(e), 'err'); }); });
          d2.addEventListener('click', function () { api('PUT', 'modreports/' + x.id, { status: 'dismissed' }).then(function () { toast('Bajarildi', 'ok'); load(); }).catch(function (e) { toast(errMsg(e), 'err'); }); }); ac.appendChild(d1); ac.appendChild(d2); c.appendChild(ac); }
        h.appendChild(c); });
    }).catch(function (e) { h.textContent = ''; h.appendChild(el('p', 'empty card', errMsg(e))); }); }
    load();
  }

  /* ---------- zaxira ---------- */
  function viewBackup() {
    main.appendChild(topbar('Zaxira nusxa')); var c = el('div', 'card');
    c.appendChild(el('h3', null, 'Zaxira nusxa olish')); c.appendChild(el('p', null, 'Loyihalar, yangiliklar, o‘quvchilar, kurslar, xizmatlar, murojaatlar va sayt matnlarini bitta JSON faylga yuklab olasiz. Administratorlar va parollar zaxiraga kirmaydi.'));
    var b = el('button', 'btn pri', 'Zaxirani yuklab olish', { type: 'button' }); b.addEventListener('click', function () { b.disabled = true; api('GET', 'backup').then(function (j) { download('ai-school-zaxira-' + new Date().toISOString().slice(0, 10) + '.json', [JSON.stringify(j)], 'application/json'); toast('Zaxira yuklab olindi', 'ok'); }).catch(function (e) { toast(errMsg(e), 'err'); }).then(function () { b.disabled = false; }); }); c.appendChild(b);
    main.appendChild(c); var c2 = el('div', 'card'); c2.style.marginTop = '1rem'; c2.appendChild(el('h3', null, 'Zaxiradan tiklash'));
    c2.appendChild(el('div', 'warn', 'Diqqat: faylda bor jadvallardagi hozirgi ma’lumotlar BUTUNLAY almashtiriladi. Avval hozirgi holatning zaxirasini oling.'));
    var fi = el('input', null, null, { type: 'file', accept: 'application/json,.json', 'aria-label': 'Zaxira fayli' }), cf = el('input', null, null, { type: 'text', placeholder: 'Tasdiqlash uchun RESTORE deb yozing', autocomplete: 'off' }), rb = el('button', 'btn dng', 'Tiklash', { type: 'button' });
    [fi, cf].forEach(function (x) { x.style.display = 'block'; x.style.margin = '.6rem 0'; x.style.padding = '.5rem'; }); c2.appendChild(fi); c2.appendChild(cf); c2.appendChild(rb);
    rb.addEventListener('click', function () { var f = fi.files[0]; if (!f) { toast('Zaxira faylini tanlang', 'err'); return; } if (cf.value !== 'RESTORE') { toast('RESTORE deb yozing', 'err'); return; }
      f.text().then(function (t) { var j; try { j = JSON.parse(t); } catch (e) { throw { code: 'bad_file' }; } return api('POST', 'restore', { confirm: 'RESTORE', tables: j.tables }); }).then(function (j) { toast('Tiklandi: ' + Object.keys(j.counts).map(function (k) { return k + ' ' + j.counts[k]; }).join(', '), 'ok'); cf.value = ''; fi.value = ''; }).catch(function (e) { toast(e.code === 'bad_file' ? 'Fayl JSON emas' : (e.code === 'restore_failed' ? 'Tiklash muvaffaqiyatsiz (hech narsa o‘zgarmadi)' : errMsg(e)), 'err'); }); });
    main.appendChild(c2);
    var c3 = el('div', 'card'); c3.style.marginTop = '1rem'; c3.appendChild(el('h3', null, 'Kabinet (LMS) zaxirasi'));
    c3.appendChild(el('p', null, 'Foydalanuvchilar (parol xeshlari bilan), guruhlar, darslar, davomat, to‘lovlar, sertifikatlar, ballar, e’lonlar va tadbirlar. Chat va bildirishnomalar kirmaydi. Fayl maxfiy — xavfsiz joyda saqlang.'));
    var lb = el('button', 'btn pri', 'LMS zaxirasini yuklab olish', { type: 'button' }); lb.addEventListener('click', function () { lb.disabled = true; api('GET', 'backup-lms').then(function (j) { download('ai-school-lms-zaxira-' + new Date().toISOString().slice(0, 10) + '.json', [JSON.stringify(j)], 'application/json'); toast('LMS zaxirasi yuklab olindi', 'ok'); }).catch(function (e) { toast(errMsg(e), 'err'); }).then(function () { lb.disabled = false; }); }); c3.appendChild(lb);
    c3.appendChild(el('div', 'warn', 'Tiklashda faylda bor LMS jadvallaridagi hozirgi ma’lumotlar BUTUNLAY almashtiriladi.'));
    var fi2 = el('input', null, null, { type: 'file', accept: 'application/json,.json', 'aria-label': 'LMS zaxira fayli' }), cf2 = el('input', null, null, { type: 'text', placeholder: 'Tasdiqlash uchun RESTORE deb yozing', autocomplete: 'off' }), rb2 = el('button', 'btn dng', 'LMS ni tiklash', { type: 'button' });
    [fi2, cf2].forEach(function (x) { x.style.display = 'block'; x.style.margin = '.6rem 0'; x.style.padding = '.5rem'; }); c3.appendChild(fi2); c3.appendChild(cf2); c3.appendChild(rb2);
    rb2.addEventListener('click', function () { var f = fi2.files[0]; if (!f) { toast('Zaxira faylini tanlang', 'err'); return; } if (cf2.value !== 'RESTORE') { toast('RESTORE deb yozing', 'err'); return; }
      f.text().then(function (t) { var j; try { j = JSON.parse(t); } catch (e) { throw { code: 'bad_file' }; } return api('POST', 'restore-lms', { confirm: 'RESTORE', tables: j.tables }); }).then(function (j) { toast('Tiklandi: ' + Object.keys(j.counts).map(function (k) { return k + ' ' + j.counts[k]; }).join(', '), 'ok'); cf2.value = ''; fi2.value = ''; }).catch(function (e) { toast(e.code === 'bad_file' ? 'Fayl JSON emas' : errMsg(e), 'err'); }); });
    main.appendChild(c3);
  }

  /* ---------- boshlash ---------- */
  document.title = 'Admin panel — AI School';
  var tok = load('ais_admin_tok'), usr = load('ais_admin_user');
  if (tok && usr) { try { S.token = tok; S.user = JSON.parse(usr); api('GET', 'me').then(function (j) { S.user = j.user; renderShell(); }).catch(function () { endSession(); }); } catch (e) { endSession(); } }
  else renderLogin();
  window.__ADMIN = { S: S };
})();
