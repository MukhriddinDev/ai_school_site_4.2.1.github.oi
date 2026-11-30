/* Kabinet: o'quvchi / ota-ona sahifalari (davomat, to'lov, ball, sertifikat, kalendar, xabarlar, portfolio). */
(function () {
  'use strict';
  var C = window.CAB; if (!C) return;
  var el = C.el, api = C.api, toast = C.toast, errMsg = C.errMsg, fmtDate = C.fmtDate;
  var ST = { keldi: 'Keldi', sababli: 'Sababli', sababsiz: 'Sababsiz', paid: 'To‘langan', overdue: 'Muddati o‘tgan', pending: 'Kutilmoqda' };
  var STC = { keldi: 'approved', paid: 'approved', sababli: 'pending', pending: 'pending', sababsiz: 'rejected', overdue: 'rejected' };
  function sbadge(s) { return el('span', 'badge ' + (STC[s] || ''), ST[s] || s); }
  function bar(v, max) { var b = el('div', 'bar'), i = el('i'); i.style.width = Math.max(0, Math.min(100, max ? v * 100 / max : 0)) + '%'; b.appendChild(i); return b; }
  function levelBlock(p) {
    var w = el('div', 'lvl'); w.appendChild(el('div', 'lname', p.level));
    if (p.next) { w.appendChild(bar(p.total, p.next.min)); w.appendChild(el('small', null, p.total + ' / ' + p.next.min + ' ball — keyingi daraja: ' + p.next.name)); } else w.appendChild(el('small', null, 'Eng yuqori darajaga yetgansiz 🎉'));
    return w;
  }
  C.compress = function (file, maxW, maxChars) {
    return new Promise(function (res, rej) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { rej(new Error('Rasm JPG, PNG yoki WebP bo‘lishi kerak.')); return; }
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () { URL.revokeObjectURL(url); var k = Math.min(1, maxW / im.naturalWidth), w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k), cv = document.createElement('canvas'), q = 0.82, out = '';
        for (var i = 0; i < 8; i++) { cv.width = w; cv.height = h; var x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h); out = cv.toDataURL('image/jpeg', q); if (out.length <= maxChars) { res(out); return; } q -= 0.1; w = Math.round(w * 0.8); h = Math.round(h * 0.8); }
        rej(new Error('Rasm juda katta.')); };
      im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('Rasm o‘qilmadi.')); }; im.src = url;
    });
  };

  /* ---- bosh sahifa statistikasi ---- */
  C.homeStats = function (host, kid) {
    var box = el('div', 'sec'); host.appendChild(box);
    api('GET', 'me/stats' + (kid ? '?child=' + kid : '')).then(function (j) {
      var cs = el('div', 'ccards');
      cs.appendChild(C.ccard('Davomat', j.att.total ? j.att.percent + '%' : '—', j.att.total ? j.att.keldi + ' / ' + j.att.total + ' dars' : 'Hali belgilanmagan'));
      cs.appendChild(C.ccard('Ball', String(j.points.total), j.points.rank ? j.points.rank + '-o‘rin / ' + j.points.of : ''));
      cs.appendChild(C.ccard('Daraja', j.points.level));
      cs.appendChild(C.ccard('To‘lov', j.pay.fee ? (j.pay.debt > 0 ? 'Qarz: ' + C.money(j.pay.debt) : 'Qarz yo‘q') : '—', j.pay.fee ? 'Keyingi to‘lov: ' + fmtDate(j.pay.next_due) : 'Oylik to‘lov belgilanmagan'));
      cs.appendChild(C.ccard('Sertifikatlar', String(j.certs)));
      box.appendChild(cs); var lv = levelBlock(j.points); box.appendChild(lv);
      var earned = j.badges.filter(function (b) { return b.earned; }); if (earned.length) { var bw = el('div', 'ach'); earned.forEach(function (b) { var x = el('span', 'badge approved', '★ ' + b.name, { title: b.desc }); bw.appendChild(x); }); box.appendChild(bw); }
    }).catch(function () {});
  };

  /* ---- davomat ---- */
  C.views.attendance = function () {
    var h = C.holderFor('Davomat'); if (C.needChild(h)) return;
    api('GET', C.cq('me/attendance')).then(function (j) {
      h.textContent = ''; var cs = el('div', 'ccards'), s = j.summary;
      cs.appendChild(C.ccard('Davomat', s.total ? s.percent + '%' : '—')); cs.appendChild(C.ccard('Keldi', String(s.keldi))); cs.appendChild(C.ccard('Sababli', String(s.sababli))); cs.appendChild(C.ccard('Sababsiz', String(s.sababsiz))); h.appendChild(cs);
      if (!j.items.length) { h.appendChild(el('p', 'empty card', 'Davomat hali belgilanmagan.')); return; }
      h.appendChild(C.table(['Sana', 'Mavzu', 'Guruh', 'Holat'], j.items.map(function (x) { return [fmtDate(x.lesson_date), x.topic, x.group_name, sbadge(x.status)]; })));
    }).catch(function (e) { C.fail(h, e); });
  };

  /* ---- to'lovlar ---- */
  C.views.payments = function () {
    var h = C.holderFor('To‘lovlar'); if (C.needChild(h)) return;
    api('GET', C.cq('me/payments')).then(function (j) {
      h.textContent = ''; if (!j.fee) { h.appendChild(el('p', 'empty card', 'Oylik to‘lov summasi hali belgilanmagan. Administratorga murojaat qiling.')); if (!j.history.length) return; }
      var cs = el('div', 'ccards'); cs.appendChild(C.ccard('Oylik to‘lov', j.fee ? C.money(j.fee) : '—', j.fee ? 'Har oyning ' + j.pay_day + '-sanasigacha' : '')); cs.appendChild(C.ccard('Qarzdorlik', j.debt > 0 ? C.money(j.debt) : 'Yo‘q')); cs.appendChild(C.ccard('Keyingi to‘lov', j.fee ? fmtDate(j.next_due) : '—')); cs.appendChild(C.ccard('Jami to‘langan', C.money(j.paid_total))); h.appendChild(cs);
      if (j.debt > 0) h.appendChild(el('p', 'warn', 'Qarzdorlik bor: ' + C.money(j.debt) + '. To‘lovni markaz administratoriga topshiring.'));
      if (j.months.length) { var s = el('div', 'sec'); s.appendChild(el('h3', null, 'Oylar bo‘yicha')); s.appendChild(C.table(['Oy', 'Muddat', 'Summa', 'To‘langan', 'Holat'], j.months.map(function (m) { return [m.month, fmtDate(m.due_date), C.money(m.due), C.money(m.paid), sbadge(m.status)]; }))); h.appendChild(s); }
      var s2 = el('div', 'sec'); s2.appendChild(el('h3', null, 'To‘lovlar tarixi'));
      if (!j.history.length) s2.appendChild(el('p', 'empty card', 'To‘lovlar hali kiritilmagan.')); else s2.appendChild(C.table(['Sana', 'Oy', 'Summa', 'Usul', 'Izoh'], j.history.map(function (p) { return [fmtDate(p.paid_at), p.month, C.money(p.amount), p.method, p.note]; }))); h.appendChild(s2);
    }).catch(function (e) { C.fail(h, e); });
  };

  /* ---- mening sertifikatlarim va diplomlarim ---- */
  function blobDl(name, blob) { var a = el('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800); }
  function openDoc(d) {
    var D = window.AISDocs; if (!D) { toast('Hujjat moduli yuklanmadi — sahifani yangilang', 'err'); return; }
    var m = C.modal(d.kind === 'diploma' ? 'Diplom' : 'Sertifikat', d.number); m.m.classList.add('wide');
    var kv = el('dl', 'kv'); [['Raqam', d.number], ['Berilgan sana', fmtDate(d.issued_at)], [d.kind === 'diploma' ? 'Yo‘nalish' : 'Kurs', d.kind === 'diploma' ? d.program : (d.course || d.title)], ['Holat', d.status === 'active' ? 'Valid — haqiqiy' : 'Revoked — bekor qilingan']].forEach(function (x) { kv.appendChild(el('dt', null, x[0])); kv.appendChild(el('dd', null, x[1] || '—')); }); m.m.appendChild(kv);
    var vu = D.verifyUrl(d.token), p = el('p', 'hint'); p.appendChild(document.createTextNode('QR-kod orqali tekshirish: ')); p.appendChild(el('a', null, vu, { href: vu, target: '_blank', rel: 'noopener noreferrer' })); p.style.overflowWrap = 'anywhere'; m.m.appendChild(p);
    var ft = el('div', 'ft');
    if (d.status === 'active') {
      var box = el('div', 'docprev'), n = D.pageCount(d), chain = Promise.resolve(), lab = el('p', 'hint', 'Tayyorlanmoqda…'); box.appendChild(lab);
      for (var i = 0; i < n; i++) (function (k) { if (n > 1) box.appendChild(el('p', 'pg', k === 0 ? '1-sahifa — o‘zbek tilida' : '2-sahifa — English')); var cv = el('canvas', 'dp' + (d.kind === 'diploma' ? ' portrait' : ''), null, { role: 'img', 'aria-label': 'Hujjat ko‘rinishi' }); box.appendChild(cv); chain = chain.then(function () { return D.draw(cv, d, k, 110); }); })(i);
      chain.then(function () { lab.remove(); }).catch(function () { lab.textContent = 'Ko‘rinishni chizib bo‘lmadi. Sahifani yangilang.'; });
      m.m.appendChild(box);
      var pb = el('button', 'btn pri', 'PDF yuklab olish', { type: 'button' });
      pb.addEventListener('click', function () { pb.disabled = true; pb.textContent = 'PDF tayyorlanmoqda…'; D.pdf(d).then(function (b) { blobDl('AI-School-' + d.number + '.pdf', b); }).catch(function () { toast('PDF yaratib bo‘lmadi', 'err'); }).then(function () { pb.disabled = false; pb.textContent = 'PDF yuklab olish'; }); });
      ft.appendChild(pb);
    } else m.m.appendChild(el('p', 'warn', 'Bu hujjat bekor qilingan, shuning uchun PDF yuklab bo‘lmaydi. Savollar bo‘lsa, markaz ma’muriyatiga murojaat qiling.'));
    var cb = el('button', 'btn', 'Yopish', { type: 'button' }); cb.addEventListener('click', m.close); ft.appendChild(cb); m.m.appendChild(ft);
  }
  C.views.certificates = function () {
    var h = C.holderFor('Mening sertifikatlarim va diplomlarim'); if (C.needChild(h)) return;
    api('GET', C.cq('me/documents')).then(function (j) {
      h.textContent = ''; if (!j.items.length) { h.appendChild(el('p', 'empty card', 'Hozircha sertifikat yoki diplom yo‘q. Kursni muvaffaqiyatli yakunlaganingizda shu yerda paydo bo‘ladi.')); return; }
      var g = el('div', 'ccards');
      j.items.forEach(function (c) {
        var d = el('div', 'ccard'); d.appendChild(el('div', 'l', (c.kind === 'diploma' ? 'DIPLOM' : 'SERTIFIKAT') + ' · ' + c.number));
        d.appendChild(el('div', 'v', c.kind === 'diploma' ? c.program : (c.course || c.title)));
        d.appendChild(el('div', 's', 'Berilgan sana: ' + fmtDate(c.issued_at)));
        d.appendChild(el('span', 'badge ' + (c.status === 'active' ? 'faol' : 'rad'), c.status === 'active' ? 'Valid' : 'Revoked'));
        var bs = el('div'); bs.style.marginTop = '.6rem';
        var ob = el('button', 'btn sm pri', c.status === 'active' ? 'Ko‘rish va PDF' : 'Batafsil', { type: 'button' }); ob.addEventListener('click', function () { openDoc(c); }); bs.appendChild(ob);
        var a = el('a', 'btn sm', 'QR orqali tekshirish', { href: 'verify.html?id=' + encodeURIComponent(c.token), target: '_blank', rel: 'noopener' }); a.style.marginLeft = '.4rem'; bs.appendChild(a);
        d.appendChild(bs); g.appendChild(d);
      });
      h.appendChild(g);
    }).catch(function (e) { C.fail(h, e); });
  };

  /* ---- reyting (umumiy) ---- */
  var RT = [['overall', 'Umumiy'], ['monthly', 'Oylik'], ['weekly', 'Haftalik'], ['group', 'Guruh'], ['course', 'Kurs'], ['active', 'Eng faol'], ['projects', 'Loyihalar']];
  function rankingBlock(host, forTeacher) {
    var st = { type: 'overall' }, tabs = el('div', 'tabs'), out = el('div');
    RT.forEach(function (t) { if (forTeacher && (t[0] === 'course')) return; var b = el('button', 'btn sm', t[1], { type: 'button', 'aria-pressed': String(t[0] === st.type) }); b.addEventListener('click', function () { st.type = t[0]; [].forEach.call(tabs.children, function (x) { x.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', 'true'); load(); }); tabs.appendChild(b); });
    host.appendChild(tabs); host.appendChild(out);
    function load() {
      out.textContent = ''; out.appendChild(el('p', 'empty', 'Yuklanmoqda…'));
      api('GET', C.cq('me/ranking?type=' + st.type)).then(function (j) {
        out.textContent = ''; if (!j.items.length) { out.appendChild(el('p', 'empty card', 'Bu bo‘limda hozircha ma’lumot yo‘q.')); return; }
        var ol = el('ol', 'rank'); j.items.forEach(function (r) { var li = el('li', 'r' + (r.rank <= 3 ? ' top' + r.rank : '') + (j.me && j.me.id === r.id ? ' me' : '')); li.appendChild(el('span', 'n', String(r.rank))); var nm = el('span', 'nm', r.full_name); if (r.group_name) nm.appendChild(el('small', null, r.group_name + (r.level ? ' · ' + r.level : ''))); li.appendChild(nm); li.appendChild(el('span', 'pt', r.pts + ' ball')); ol.appendChild(li); });
        out.appendChild(ol); if (j.me && !j.items.some(function (r) { return r.id === j.me.id; })) out.appendChild(el('p', 'hint', 'Sizning o‘rningiz: ' + j.me.rank + ' (' + j.me.pts + ' ball)'));
      }).catch(function (e) { C.fail(out, e); });
    }
    load();
  }
  C.views.ranking = function () { var h = C.holderFor('Reyting'); h.textContent = ''; rankingBlock(h, true); };
  C.views.points = function () {
    var h = C.holderFor('Ball va reyting'); if (C.needChild(h)) return;
    Promise.all([api('GET', C.cq('me/points')), api('GET', C.cq('me/badges'))]).then(function (a) {
      var p = a[0], b = a[1]; h.textContent = '';
      var cs = el('div', 'ccards'); cs.appendChild(C.ccard('Jami ball', String(p.total))); cs.appendChild(C.ccard('Daraja', p.level)); cs.appendChild(C.ccard('Reytingdagi o‘rin', p.rank ? p.rank + ' / ' + p.of : '—')); h.appendChild(cs); h.appendChild(levelBlock(p));
      var s0 = el('div', 'sec'); s0.appendChild(el('h3', null, 'Yutuqlar')); var g = el('div', 'achg'); b.items.forEach(function (x) { var d = el('div', 'ach1' + (x.earned ? ' on' : '')); d.appendChild(el('b', null, (x.earned ? '★ ' : '☆ ') + x.name)); d.appendChild(el('small', null, x.desc)); g.appendChild(d); }); s0.appendChild(g); h.appendChild(s0);
      var s1 = el('div', 'sec'); s1.appendChild(el('h3', null, 'Reyting')); rankingBlock(s1, false); h.appendChild(s1);
      var s2 = el('div', 'sec'); s2.appendChild(el('h3', null, 'Ball tarixi')); if (!p.items.length) s2.appendChild(el('p', 'empty card', 'Hali ball yo‘q. Darslarga qatnashing va loyihalar yuboring.')); else s2.appendChild(C.table(['Sana', 'Tur', 'Ball', 'Izoh'], p.items.map(function (x) { return [fmtDate(C.ymdLocal(x.created_at)), x.kind, (x.amount > 0 ? '+' : '') + x.amount, x.note]; }))); h.appendChild(s2);
    }).catch(function (e) { C.fail(h, e); });
  };

  /* ---- kalendar ---- */
  C.views.calendar = function () {
    var h = C.holderFor('Kalendar'); if (C.needChild(h)) return;
    var now = new Date(), y = now.getFullYear(), m = now.getMonth() + 1, MN = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'], WK = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
    function load() {
      var key = y + '-' + String(m).padStart(2, '0'); h.textContent = '';
      var nav = el('div', 'calnav'), pv = el('button', 'btn sm', '‹', { type: 'button', 'aria-label': 'Oldingi oy' }), nx = el('button', 'btn sm', '›', { type: 'button', 'aria-label': 'Keyingi oy' });
      pv.addEventListener('click', function () { m--; if (m < 1) { m = 12; y--; } load(); }); nx.addEventListener('click', function () { m++; if (m > 12) { m = 1; y++; } load(); });
      nav.appendChild(pv); nav.appendChild(el('b', null, MN[m - 1] + ' ' + y)); nav.appendChild(nx); h.appendChild(nav);
      var gridHost = el('div'); h.appendChild(gridHost); gridHost.appendChild(el('p', 'empty', 'Yuklanmoqda…'));
      api('GET', C.cq('me/calendar?month=' + key)).then(function (j) {
        gridHost.textContent = ''; var by = {}; j.items.forEach(function (i) { (by[i.date] = by[i.date] || []).push(i); });
        var g = el('div', 'cal'); WK.forEach(function (d) { g.appendChild(el('div', 'wd', d)); });
        var first = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7, days = new Date(Date.UTC(y, m, 0)).getUTCDate();
        for (var i = 0; i < first; i++) g.appendChild(el('div', 'day empty'));
        for (var d = 1; d <= days; d++) { var ds = key + '-' + String(d).padStart(2, '0'), c = el('div', 'day'); c.appendChild(el('span', 'dn', String(d))); (by[ds] || []).forEach(function (it) { c.appendChild(el('span', 'ev ' + it.type, (it.time ? it.time + ' ' : '') + it.title, { title: it.sub || '' })); }); g.appendChild(c); }
        gridHost.appendChild(g);
        if (!j.items.length) gridHost.appendChild(el('p', 'hint', 'Bu oyda dars yoki tadbir yo‘q.'));
        else { var lg = el('p', 'hint'); lg.textContent = 'Ko‘k — dars, yashil — tadbir, sariq — to‘lov kuni.'; gridHost.appendChild(lg); }
      }).catch(function (e) { C.fail(gridHost, e); });
    }
    load();
  };

  /* ---- xabarlar ---- */
  C.views.inbox = function () {
    var h = C.holderFor('Xabarlar');
    Promise.all([api('GET', 'me/notifications'), api('GET', 'me/announcements')]).then(function (a) {
      var n = a[0], an = a[1]; h.textContent = '';
      var s = el('div', 'sec'), hd = el('div', 'who'); hd.appendChild(el('h3', null, 'Bildirishnomalar' + (n.unread ? ' (' + n.unread + ' yangi)' : '')));
      if (n.unread) { var rb = el('button', 'btn sm', 'Hammasini o‘qilgan deb belgilash', { type: 'button' }); rb.addEventListener('click', function () { api('POST', 'me/notifications/read', { all: true }).then(function () { C.badge(); C.views.inbox(); }).catch(function (e) { toast(errMsg(e), 'err'); }); }); hd.appendChild(rb); }
      s.appendChild(hd);
      if (!n.items.length) s.appendChild(el('p', 'empty card', 'Bildirishnomalar yo‘q.')); else { var l = el('div', 'nlist'); n.items.forEach(function (x) { var d = el('div', 'nitem' + (x.is_read ? '' : ' new')); d.appendChild(el('b', null, x.title)); if (x.body) d.appendChild(el('span', null, x.body)); d.appendChild(el('small', null, C.fmtDT(x.created_at))); l.appendChild(d); }); s.appendChild(l); }
      h.appendChild(s);
      var s2 = el('div', 'sec'); s2.appendChild(el('h3', null, 'E’lonlar'));
      if (!an.items.length) s2.appendChild(el('p', 'empty card', 'E’lonlar yo‘q.')); else { var l2 = el('div', 'nlist'); an.items.forEach(function (x) { var d = el('div', 'nitem'); d.appendChild(el('b', null, x.title)); if (x.body) d.appendChild(el('span', null, x.body)); d.appendChild(el('small', null, (x.created_at || '').slice(0, 10) + (x.author ? ' · ' + x.author : ''))); l2.appendChild(d); }); s2.appendChild(l2); }
      h.appendChild(s2); C.badge();
    }).catch(function (e) { C.fail(h, e); });
  };

  /* ---- portfolio (o'quvchi) ---- */
  var CATS = ['Web-sayt', 'Mobil ilova', 'O‘yin', 'Sun’iy intellekt', 'Telegram bot', 'Python dastur', 'Robototexnika', 'Boshqa'];
  var CATV = ['Web-sayt', 'Mobil ilova', "O'yin", "Sun'iy intellekt", 'Telegram bot', 'Python dastur', 'Robototexnika', 'Boshqa'];
  var PST = { pending: 'Tekshiruvda', approved: 'Tasdiqlangan', rejected: 'Qaytarilgan', hidden: 'Yashirilgan' };
  function projectForm(p, reload) {
    var mm = C.modal(p ? 'Loyihani tahrirlash' : 'Yangi loyiha'), f = el('form'); f.noValidate = true; mm.m.appendChild(f);
    var t = C.field('pt', 'Nomi *', 'text', { max: '90' }), sm = C.field('ps', 'Qisqacha tavsif *', 'text', { max: '220' }), tech = C.field('pte', 'Texnologiyalar', 'text', { max: '120' }), repo = C.field('pr', 'GitHub havolasi (https://…)', 'url', { max: '200' }), demo = C.field('pd', 'Demo havolasi (https://…)', 'url', { max: '200' }), vid = C.field('pv', 'YouTube havolasi', 'url', { max: '200' });
    var cw = el('div', 'fld'); cw.appendChild(el('label', null, 'Yo‘nalish *', { for: 'pc' })); var cat = el('select', null, null, { id: 'pc' }); CATV.forEach(function (x, i) { cat.appendChild(el('option', null, CATS[i], { value: x })); }); cw.appendChild(cat); cw.appendChild(el('span', 'err'));
    var dw = el('div', 'fld'); dw.appendChild(el('label', null, 'Batafsil', { for: 'pdesc' })); var desc = el('textarea', null, null, { id: 'pdesc', rows: '4', maxlength: '3000' }); dw.appendChild(desc);
    var iw = el('div', 'fld'); iw.appendChild(el('label', null, 'Rasm (ixtiyoriy)', { for: 'pimg' })); var file = el('input', null, null, { type: 'file', id: 'pimg', accept: 'image/jpeg,image/png,image/webp' }), prev = el('img', 'prev'); prev.hidden = true; prev.alt = ''; var ier = el('span', 'err'); iw.appendChild(file); iw.appendChild(prev); iw.appendChild(ier);
    [t, sm, cw, tech, repo, demo, vid, dw, iw].forEach(function (x) { f.appendChild(x.w || x); });
    var img = { changed: false, val: null };
    if (p) { t.i.value = p.title; sm.i.value = p.summary; cat.value = p.category; tech.i.value = p.tech; repo.i.value = p.repo_url; demo.i.value = p.demo_url; vid.i.value = p.video ? 'https://youtu.be/' + p.video : ''; desc.value = p.description; }
    file.addEventListener('change', function () { var fl = file.files[0]; ier.textContent = ''; if (!fl) return; C.compress(fl, 1100, 240000).then(function (d) { img.changed = true; img.val = d; prev.src = d; prev.hidden = false; }).catch(function (er) { file.value = ''; ier.textContent = er.message; }); });
    var ft = el('div', 'ft'), cancel = el('button', 'btn', 'Bekor qilish', { type: 'button' }), save = el('button', 'btn pri', p ? 'Saqlash va qayta yuborish' : 'Yuborish', { type: 'submit' }); ft.appendChild(cancel); ft.appendChild(save); f.appendChild(ft); cancel.addEventListener('click', mm.close);
    var refs = { title: t, summary: sm, tech: tech, repo_url: repo, demo_url: demo, video: vid, category: { w: cw, err: cw.querySelector('.err') } };
    f.addEventListener('submit', function (e) { e.preventDefault(); C.showErr(refs, null); save.disabled = true;
      var b = { title: t.i.value.trim(), summary: sm.i.value.trim(), category: cat.value, tech: tech.i.value.trim(), repo_url: repo.i.value.trim(), demo_url: demo.i.value.trim(), video: vid.i.value.trim(), description: desc.value };
      if (img.changed) b.image = img.val;
      api(p ? 'PUT' : 'POST', p ? 'me/portfolio/' + p.id : 'me/portfolio', b).then(function () { mm.close(); toast(p ? 'Saqlandi, qayta tekshiruvga yuborildi' : 'Yuborildi. O‘qituvchi tekshiradi.', 'ok'); reload(); }).catch(function (x) { save.disabled = false; if (x.fields) C.showErr(refs, x.fields); toast(errMsg(x), 'err'); });
    });
    t.i.focus();
  }
  C.views.portfolio = function () {
    var h = C.holderFor('Mening portfolioim');
    function load() {
      api('GET', 'me/portfolio').then(function (j) {
        h.textContent = ''; var hd = el('div', 'who'), add = el('button', 'btn pri', '+ Loyiha qo‘shish', { type: 'button' }); add.addEventListener('click', function () { projectForm(null, load); }); hd.appendChild(add);
        var pl = el('a', 'btn', 'Ochiq portfolio sahifam', { href: 'portfolio.html?u=' + encodeURIComponent(C.S.user.username), target: '_blank', rel: 'noopener' }); hd.appendChild(pl); h.appendChild(hd);
        h.appendChild(el('p', 'hint', 'Loyihangiz o‘qituvchi tomonidan tasdiqlangach, sayt galereyasida va ochiq portfolioda ko‘rinadi va ball beriladi.'));
        if (!j.items.length) { h.appendChild(el('p', 'empty card', 'Hali loyiha qo‘shmagansiz.')); return; }
        j.items.forEach(function (p) {
          var c = el('div', 'card sec pcard'), top = el('div', 'who'); top.appendChild(el('h3', null, p.title)); top.appendChild(el('span', 'badge ' + (p.status === 'approved' ? 'approved' : p.status === 'rejected' ? 'rejected' : 'pending'), PST[p.status] || p.status)); c.appendChild(top);
          c.appendChild(el('p', null, p.summary)); c.appendChild(el('p', 'hint', p.category + (p.tech ? ' · ' + p.tech : '')));
          if (p.teacher_note) c.appendChild(el('p', 'warn', 'O‘qituvchi izohi: ' + p.teacher_note)); if (p.status === 'rejected' && p.reject_reason) c.appendChild(el('p', 'warn', 'Sabab: ' + p.reject_reason));
          var ac = el('div', 'who'), ed = el('button', 'btn sm', 'Tahrirlash', { type: 'button' }), dl = el('button', 'btn sm dng', 'O‘chirish', { type: 'button' }); ed.addEventListener('click', function () { projectForm(p, load); });
          dl.addEventListener('click', function () { if (!window.confirm('Loyihani o‘chirasizmi?')) return; api('DELETE', 'me/portfolio/' + p.id).then(function () { toast('O‘chirildi', 'ok'); load(); }).catch(function (e) { toast(errMsg(e), 'err'); }); });
          ac.appendChild(ed); ac.appendChild(dl); c.appendChild(ac); h.appendChild(c);
        });
      }).catch(function (e) { C.fail(h, e); });
    }
    load();
  };
  C.views.feed = function () {
    var h = C.holderFor('Maktab loyihalari');
    api('GET', 'me/projects/feed').then(function (j) {
      h.textContent = ''; if (!j.items.length) { h.appendChild(el('p', 'empty card', 'Hozircha tasdiqlangan loyihalar yo‘q.')); return; }
      j.items.forEach(function (p) {
        var c = el('div', 'card sec pcard'); c.appendChild(el('h3', null, p.title)); c.appendChild(el('p', 'hint', p.author + ' · ' + p.category + (p.tech ? ' · ' + p.tech : ''))); c.appendChild(el('p', null, p.summary));
        var ln = el('div', 'who'); [['GitHub', p.repo_url], ['Demo', p.demo_url]].forEach(function (x) { if (x[1]) ln.appendChild(el('a', 'btn sm', x[0], { href: x[1], target: '_blank', rel: 'noopener noreferrer' })); });
        var lk = el('button', 'btn sm' + (p.liked ? ' pri' : ''), '♥ ' + p.likes, { type: 'button' }); lk.addEventListener('click', function () { api('POST', 'me/projects/' + p.id + '/like', {}).then(function (r) { p.liked = r.liked ? 1 : 0; p.likes = r.likes; lk.textContent = '♥ ' + r.likes; lk.classList.toggle('pri', r.liked); }).catch(function (e) { toast(errMsg(e), 'err'); }); });
        var cm = el('button', 'btn sm', '💬 ' + p.comments, { type: 'button' }), box = el('div'); box.hidden = true; ln.appendChild(lk); ln.appendChild(cm); c.appendChild(ln); c.appendChild(box);
        cm.addEventListener('click', function () { box.hidden = !box.hidden; if (!box.hidden) loadComments(p, box, cm); });
        h.appendChild(c);
      });
    }).catch(function (e) { C.fail(h, e); });
  };
  function loadComments(p, box, btn) {
    box.textContent = ''; box.appendChild(el('p', 'empty', 'Yuklanmoqda…'));
    api('GET', 'me/projects/' + p.id + '/comments').then(function (j) {
      box.textContent = ''; j.items.forEach(function (k) { var d = el('div', 'nitem'); d.appendChild(el('b', null, k.author)); d.appendChild(el('span', null, k.body)); box.appendChild(d); });
      var f = el('form', 'cmf'), i = el('input', null, null, { type: 'text', maxlength: '400', placeholder: 'Fikringiz…', 'aria-label': 'Izoh' }), go = el('button', 'btn sm pri', 'Yuborish', { type: 'submit' }); f.appendChild(i); f.appendChild(go); box.appendChild(f);
      f.addEventListener('submit', function (e) { e.preventDefault(); if (!i.value.trim()) return; go.disabled = true; api('POST', 'me/projects/' + p.id + '/comments', { body: i.value }).then(function () { p.comments++; btn.textContent = '💬 ' + p.comments; loadComments(p, box, btn); }).catch(function (x) { go.disabled = false; toast(errMsg(x), 'err'); }); });
    }).catch(function (e) { box.textContent = ''; box.appendChild(el('p', 'empty', errMsg(e))); });
  }
})();
