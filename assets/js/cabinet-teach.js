/* Kabinet: o'qituvchi sahifalari (davomat belgilash, o'quvchilar, loyihalarni tekshirish, hisobotlar). */
(function () {
  'use strict';
  var C = window.CAB; if (!C) return;
  var el = C.el, api = C.api, toast = C.toast, errMsg = C.errMsg, fmtDate = C.fmtDate;
  var AL = [['keldi', 'Keldi'], ['sababli', 'Sababli'], ['sababsiz', 'Sababsiz']];
  /* ---- davomat belgilash ---- */
  C.views.mark = function () {
    var h = C.holderFor('Davomat belgilash'), st = { group: 0 };
    api('GET', 'me/groups').then(function (g) {
      h.textContent = ''; if (!g.groups.length) { h.appendChild(el('p', 'empty card', 'Sizga hali guruh biriktirilmagan.')); return; }
      var who = el('div', 'who'), sel = el('select', null, null, { 'aria-label': 'Guruh' }); sel.appendChild(el('option', null, 'Barcha guruhlar', { value: '' })); g.groups.forEach(function (x) { sel.appendChild(el('option', null, x.name, { value: String(x.id) })); }); who.appendChild(sel); h.appendChild(who);
      var box = el('div'); h.appendChild(box); sel.addEventListener('change', function () { st.group = Number(sel.value) || 0; load(); });
      function load() {
        box.textContent = ''; box.appendChild(el('p', 'empty', 'Yuklanmoqda…'));
        var gq = st.group ? '&group=' + st.group : '';
        Promise.all([api('GET', 'me/lessons?scope=upcoming' + gq), api('GET', 'me/lessons?scope=past' + gq)]).then(function (a) {
          var items = a[0].items.concat(a[1].items).sort(function (x, y) { return (y.lesson_date + (y.lesson_time || '')).localeCompare(x.lesson_date + (x.lesson_time || '')); }).slice(0, 40);
          box.textContent = ''; if (!items.length) { box.appendChild(el('p', 'empty card', 'Darslar yo‘q. Avval “Darslar” bo‘limida dars qo‘shing.')); return; }
          var l = el('div', 'lessons'); items.forEach(function (x) { var r = el('div', 'lesson'), d = el('div', 'd', fmtDate(x.lesson_date)); d.appendChild(el('small', null, C.weekday(x.lesson_date) + (x.lesson_time ? ', ' + x.lesson_time : ''))); r.appendChild(d); var t = el('div', 't', x.topic); t.appendChild(el('small', null, x.group_name)); r.appendChild(t); var b = el('button', 'btn sm pri', 'Davomat', { type: 'button' }); b.addEventListener('click', function () { attForm(x); }); r.appendChild(el('div')).appendChild(b); l.appendChild(r); }); box.appendChild(l);
        }).catch(function (e) { C.fail(box, e); });
      }
      load();
    }).catch(function (e) { C.fail(h, e); });
  };
  function attForm(les) {
    var mm = C.modal('Davomat: ' + les.topic + ' (' + fmtDate(les.lesson_date) + ')'), body = el('div'); mm.m.appendChild(body); body.appendChild(el('p', 'empty', 'Yuklanmoqda…'));
    api('GET', 'me/lesson/' + les.id + '/attendance').then(function (j) {
      body.textContent = ''; if (!j.items.length) { body.appendChild(el('p', 'empty card', 'Guruhda o‘quvchilar yo‘q.')); return; }
      var all = el('button', 'btn sm', 'Hammasi keldi', { type: 'button' }); body.appendChild(all); var tw = el('div', 'tw'), tb = el('table'), tbody = el('tbody'), sel = {};
      j.items.forEach(function (u, i) { var tr = el('tr'); tr.appendChild(el('td', null, String(i + 1))); tr.appendChild(el('td', null, u.full_name)); var td = el('td', 'attc'); sel[u.id] = u.status || ''; AL.forEach(function (a) { var lb = el('label', 'att ' + a[0]), r = el('input', null, null, { type: 'radio', name: 'a' + u.id, value: a[0] }); if (u.status === a[0]) r.checked = true; r.addEventListener('change', function () { sel[u.id] = a[0]; }); lb.appendChild(r); lb.appendChild(document.createTextNode(' ' + a[1])); td.appendChild(lb); }); tr.appendChild(td); tbody.appendChild(tr); });
      tb.appendChild(tbody); tw.appendChild(tb); body.appendChild(tw);
      all.addEventListener('click', function () { [].forEach.call(tbody.querySelectorAll('input[value="keldi"]'), function (r) { r.checked = true; r.dispatchEvent(new Event('change')); }); });
      var ft = el('div', 'ft'), cl = el('button', 'btn', 'Yopish', { type: 'button' }), sv = el('button', 'btn pri', 'Saqlash', { type: 'button' }); ft.appendChild(cl); ft.appendChild(sv); body.appendChild(ft); cl.addEventListener('click', mm.close);
      sv.addEventListener('click', function () { var marks = []; Object.keys(sel).forEach(function (id) { if (sel[id]) marks.push({ student_id: Number(id), status: sel[id] }); }); if (!marks.length) { toast('Hech kim belgilanmagan', 'err'); return; } sv.disabled = true;
        api('PUT', 'me/lesson/' + les.id + '/attendance', { marks: marks }).then(function (r) { mm.close(); toast('Saqlandi: ' + r.saved + ' ta o‘quvchi', 'ok'); }).catch(function (e) { sv.disabled = false; toast(errMsg(e), 'err'); }); });
    }).catch(function (e) { body.textContent = ''; body.appendChild(el('p', 'empty', errMsg(e))); });
  }
  /* ---- o'quvchilar ---- */
  C.views.students = function () {
    var h = C.holderFor('O‘quvchilarim');
    api('GET', 'me/students').then(function (j) {
      h.textContent = ''; if (!j.items.length) { h.appendChild(el('p', 'empty card', 'O‘quvchilar yo‘q.')); return; }
      h.appendChild(C.table(['Ism familiya', 'Guruh', 'Davomat', 'Ball', ''], j.items.map(function (u) { var b = el('button', 'btn sm', 'Batafsil', { type: 'button' }); b.addEventListener('click', function () { card(u.id); }); return [u.full_name, u.group_name, u.att_total ? u.att_percent + '%' : '—', String(u.pts), b]; })));
    }).catch(function (e) { C.fail(h, e); });
  };
  function card(id) {
    var mm = C.modal('O‘quvchi kartochkasi'), body = el('div'); mm.m.appendChild(body); body.appendChild(el('p', 'empty', 'Yuklanmoqda…'));
    api('GET', 'me/student/' + id).then(function (j) {
      body.textContent = ''; var u = j.student; body.appendChild(el('h3', null, u.full_name)); body.appendChild(el('p', 'hint', [u.username, u.phone, u.tg].filter(Boolean).join(' · ')));
      var cs = el('div', 'ccards'); cs.appendChild(C.ccard('Davomat', j.att.total ? j.att.percent + '%' : '—', j.att.keldi + ' / ' + j.att.total)); cs.appendChild(C.ccard('Ball', String(j.points.total), j.points.level)); cs.appendChild(C.ccard('Reyting', j.points.rank ? j.points.rank + ' / ' + j.points.of : '—'));
      if (j.pay) cs.appendChild(C.ccard('To‘lov', j.pay.debt > 0 ? 'Qarz: ' + C.money(j.pay.debt) : 'Qarz yo‘q', j.pay.fee ? 'Keyingi: ' + fmtDate(j.pay.next_due) : '')); body.appendChild(cs);
      var ac = el('div', 'who');
      if (true) { var pb = el('button', 'btn sm pri', '+ Ball berish', { type: 'button' }); pb.addEventListener('click', function () { pointsForm(id, function () { mm.close(); card(id); }); }); ac.appendChild(pb); }
      if (C.hasPerm('certificates.issue')) { var cb = el('button', 'btn sm pri', 'Sertifikat berish', { type: 'button' }); cb.addEventListener('click', function () { certForm(id, function () { mm.close(); card(id); }); }); ac.appendChild(cb); }
      body.appendChild(ac);
      var ea = j.badges.filter(function (b) { return b.earned; }); if (ea.length) { var bw = el('div', 'ach'); ea.forEach(function (b) { bw.appendChild(el('span', 'badge approved', '★ ' + b.name)); }); body.appendChild(bw); }
      if (j.attendance.length) { body.appendChild(el('h4', null, 'So‘nggi davomat')); body.appendChild(C.table(['Sana', 'Mavzu', 'Holat'], j.attendance.map(function (x) { return [fmtDate(x.lesson_date), x.topic, x.status]; }))); }
      if (j.history.length) { body.appendChild(el('h4', null, 'Ball tarixi')); body.appendChild(C.table(['Sana', 'Tur', 'Ball', 'Izoh'], j.history.map(function (x) { return [fmtDate(C.ymdLocal(x.created_at)), x.kind, (x.amount > 0 ? '+' : '') + x.amount, x.note]; }))); }
      if (j.certificates.length) { body.appendChild(el('h4', null, 'Sertifikatlar')); body.appendChild(C.table(['Raqam', 'Nomi', 'Sana', 'Holat'], j.certificates.map(function (x) { return [x.number, x.title, fmtDate(x.issued_at), x.status === 'active' ? 'Faol' : 'Bekor']; }))); }
      if (j.projects.length) { body.appendChild(el('h4', null, 'Loyihalar')); body.appendChild(C.table(['Nomi', 'Holat'], j.projects.map(function (x) { return [x.title, x.status]; }))); }
      var ft = el('div', 'ft'), cl = el('button', 'btn', 'Yopish', { type: 'button' }); ft.appendChild(cl); body.appendChild(ft); cl.addEventListener('click', mm.close);
    }).catch(function (e) { body.textContent = ''; body.appendChild(el('p', 'empty', errMsg(e))); });
  }
  function pointsForm(id, done) {
    var mm = C.modal('Ball berish'), f = el('form'); f.noValidate = true; mm.m.appendChild(f);
    var a = C.field('pa', 'Ball (−1000 … 1000) *', 'number'), n = C.field('pn', 'Izoh', 'text', { max: '200' }), kw = el('div', 'fld'); kw.appendChild(el('label', null, 'Turi', { for: 'pk' })); var k = el('select', null, null, { id: 'pk' }); [['faollik', 'Faollik'], ['bonus', 'Bonus'], ['jarima', 'Jarima']].forEach(function (x) { k.appendChild(el('option', null, x[1], { value: x[0] })); }); kw.appendChild(k);
    a.i.min = '-1000'; a.i.max = '1000'; f.appendChild(a.w); f.appendChild(kw); f.appendChild(n.w);
    var ft = el('div', 'ft'), cl = el('button', 'btn', 'Bekor qilish', { type: 'button' }), sv = el('button', 'btn pri', 'Saqlash', { type: 'submit' }); ft.appendChild(cl); ft.appendChild(sv); f.appendChild(ft); cl.addEventListener('click', mm.close);
    f.addEventListener('submit', function (e) { e.preventDefault(); sv.disabled = true; api('POST', 'me/points', { student_id: id, amount: Number(a.i.value), kind: k.value, note: n.i.value }).then(function () { mm.close(); toast('Ball berildi', 'ok'); done(); }).catch(function (x) { sv.disabled = false; C.showErr({ amount: a }, x.fields); toast(errMsg(x), 'err'); }); });
  }
  function certForm(id, done) {
    var mm = C.modal('Sertifikat berish'), f = el('form'); f.noValidate = true; mm.m.appendChild(f);
    var tw = el('div', 'fld'); tw.appendChild(el('label', null, 'Sertifikat turi', { for: 'cty' })); var ty = el('select', null, null, { id: 'cty' });
    [['computer', 'Kompyuter savodxonligi'], ['ai', 'Sun‘iy intellekt'], ['general', 'Boshqa (o‘z nomi bilan)']].forEach(function (o) { ty.appendChild(el('option', null, o[1], { value: o[0] })); }); tw.appendChild(ty); f.appendChild(tw);
    var t = C.field('ct', 'Sertifikat nomi *', 'text', { max: '140' }), c = C.field('cc', 'Kurs (bo‘sh qoldirsangiz, standart nom)', 'text', { max: '120' }); f.appendChild(t.w); f.appendChild(c.w);
    function sync() { t.w.hidden = ty.value !== 'general'; } ty.addEventListener('change', sync); sync();
    var ft = el('div', 'ft'), cl = el('button', 'btn', 'Bekor qilish', { type: 'button' }), sv = el('button', 'btn pri', 'Berish', { type: 'submit' }); ft.appendChild(cl); ft.appendChild(sv); f.appendChild(ft); cl.addEventListener('click', mm.close);
    f.addEventListener('submit', function (e) { e.preventDefault(); sv.disabled = true; api('POST', 'me/certificates', { student_id: id, certificate_type: ty.value, title: t.i.value.trim(), course: c.i.value.trim() }).then(function (r) { mm.close(); toast('Sertifikat berildi: ' + r.number, 'ok'); done(); }).catch(function (x) { sv.disabled = false; C.showErr({ title: t }, x.fields); toast(errMsg(x), 'err'); }); });
  }
  /* ---- ball qo'yish: faol o'quvchilarga ixtiyoriy ball ---- */
  C.views.award = function () {
    var h = C.holderFor('Ball qo‘yish');
    api('GET', 'me/students').then(function (j) {
      h.textContent = '';
      if (!j.items.length) { h.appendChild(el('p', 'empty card', 'Guruhlaringizda faol o‘quvchi yo‘q.')); return; }
      h.appendChild(el('p', 'hint', 'Faol o‘quvchilarni belgilang, ixtiyoriy ball miqdorini yozing (manfiy son — jarima) va “Ball berish”ni bosing. O‘quvchi va uning bildirishnomasiga darhol yetib boradi.'));
      var groups = {}; j.items.forEach(function (u) { groups[u.group_id] = u.group_name; });
      var bar = el('div', 'who award-bar'), gs = el('select', null, null, { 'aria-label': 'Guruh' }); gs.appendChild(el('option', null, 'Barcha guruhlar', { value: '' })); Object.keys(groups).forEach(function (g) { gs.appendChild(el('option', null, groups[g], { value: g })); });
      var q = el('input', null, null, { type: 'search', placeholder: 'Ism bo‘yicha qidirish…', 'aria-label': 'O‘quvchini qidirish', maxlength: '60' });
      bar.appendChild(gs); bar.appendChild(q); h.appendChild(bar);
      var sel = {}, tw = el('div', 'tw'), tb = el('table', 'award-t'), thead = el('thead'), hr = el('tr'), allCb = el('input', null, null, { type: 'checkbox', 'aria-label': 'Hammasini tanlash' });
      var th0 = el('th'); th0.appendChild(allCb); hr.appendChild(th0); ['Ism familiya', 'Guruh', 'Joriy ball', 'Tez'].forEach(function (x) { hr.appendChild(el('th', null, x)); }); thead.appendChild(hr); tb.appendChild(thead);
      var tbody = el('tbody'); tb.appendChild(tbody); tw.appendChild(tb); h.appendChild(tw);
      var rows = j.items.map(function (u) {
        var tr = el('tr'), cb = el('input', null, null, { type: 'checkbox', 'aria-label': u.full_name + ' ni tanlash' }), td0 = el('td'); td0.appendChild(cb); tr.appendChild(td0);
        tr.appendChild(el('td', null, u.full_name)); tr.appendChild(el('td', null, u.group_name)); var pt = el('td', 'pts', String(u.pts)); tr.appendChild(pt);
        var qd = el('td', 'quick'); [5, 10, -5].forEach(function (n) { var b = el('button', 'btn sm' + (n < 0 ? ' dng' : ''), (n > 0 ? '+' : '') + n, { type: 'button', title: u.full_name + ': ' + (n > 0 ? '+' : '') + n + ' ball' }); b.addEventListener('click', function () { give([u.id], n, n < 0 ? 'jarima' : 'faollik', '', b); }); qd.appendChild(b); }); tr.appendChild(qd);
        cb.addEventListener('change', function () { if (cb.checked) sel[u.id] = 1; else delete sel[u.id]; upd(); });
        tr.addEventListener('click', function (e) { if (e.target === tr || e.target.tagName === 'TD' && !e.target.classList.contains('quick')) { cb.checked = !cb.checked; cb.dispatchEvent(new Event('change')); } });
        tbody.appendChild(tr); return { u: u, tr: tr, cb: cb, pt: pt };
      });
      function visible() { var g = gs.value, s = q.value.trim().toLowerCase(); return rows.filter(function (r) { return (!g || String(r.u.group_id) === g) && (!s || r.u.full_name.toLowerCase().indexOf(s) >= 0); }); }
      function filter() { var v = visible(); rows.forEach(function (r) { r.tr.hidden = v.indexOf(r) < 0; }); allCb.checked = v.length > 0 && v.every(function (r) { return r.cb.checked; }); }
      gs.addEventListener('change', filter); q.addEventListener('input', filter);
      allCb.addEventListener('change', function () { visible().forEach(function (r) { r.cb.checked = allCb.checked; if (allCb.checked) sel[r.u.id] = 1; else delete sel[r.u.id]; }); upd(); });
      var f = el('form', 'card form-card sec award-f'); f.noValidate = true;
      var cnt = el('p', 'hint', 'Hech kim tanlanmagan'); f.appendChild(cnt);
      var g2 = el('div', 'award-g'), a = C.field('awA', 'Ball (−1000…1000) *', 'number'); a.i.min = '-1000'; a.i.max = '1000'; a.i.step = '1'; a.i.placeholder = 'masalan 15';
      var kw = el('div', 'fld'); kw.appendChild(el('label', null, 'Turi', { for: 'awK' })); var k = el('select', null, null, { id: 'awK' }); [['faollik', 'Faollik'], ['bonus', 'Bonus'], ['jarima', 'Jarima']].forEach(function (x) { k.appendChild(el('option', null, x[1], { value: x[0] })); }); kw.appendChild(k);
      var n = C.field('awN', 'Izoh (o‘quvchiga ko‘rinadi)', 'text', { max: '200' }); g2.appendChild(a.w); g2.appendChild(kw); g2.appendChild(n.w); f.appendChild(g2);
      var go = el('button', 'btn pri', 'Ball berish', { type: 'submit' }); go.disabled = true; f.appendChild(go); h.appendChild(f);
      a.i.addEventListener('input', function () { var v = Number(a.i.value); if (v < 0 && k.value !== 'jarima') k.value = 'jarima'; else if (v > 0 && k.value === 'jarima') k.value = 'faollik'; });
      function upd() { var c = Object.keys(sel).length; cnt.textContent = c ? c + ' ta o‘quvchi tanlandi' : 'Hech kim tanlanmagan'; go.disabled = !c; filter(); }
      function give(ids, amount, kind, note, btn) {
        if (btn) btn.disabled = true;
        return api('POST', 'me/points', { student_ids: ids, amount: amount, kind: kind, note: note }).then(function (r) {
          (r.ids || ids).forEach(function (id) { rows.forEach(function (x) { if (x.u.id === id) { x.u.pts = (Number(x.u.pts) || 0) + amount; x.pt.textContent = String(x.u.pts); x.tr.classList.add('flash'); setTimeout(function () { x.tr.classList.remove('flash'); }, 1200); } }); });
          toast((amount > 0 ? '+' : '') + amount + ' ball: ' + (r.saved || ids.length) + ' ta o‘quvchiga berildi', 'ok'); return true;
        }).catch(function (e) { toast(errMsg(e), 'err'); return false; }).then(function (ok) { if (btn) btn.disabled = false; return ok; });
      }
      f.addEventListener('submit', function (e) {
        e.preventDefault(); var v = parseInt(a.i.value, 10); a.w.classList.remove('bad'); a.err.textContent = '';
        if (!v || v < -1000 || v > 1000) { a.w.classList.add('bad'); a.err.textContent = '−1000 dan 1000 gacha, 0 bo‘lmagan butun son'; a.i.focus(); return; }
        var ids = Object.keys(sel).map(Number); if (!ids.length) return;
        give(ids, v, k.value, n.i.value.trim(), go).then(function (ok) { if (!ok) return; rows.forEach(function (r) { r.cb.checked = false; }); sel = {}; a.i.value = ''; n.i.value = ''; upd(); });
      });
      filter();
    }).catch(function (e) { C.fail(h, e); });
  };
  /* ---- loyihalarni tekshirish ---- */
  C.views.review = function () {
    var h = C.holderFor('Loyihalarni tekshirish');
    function load() {
      api('GET', 'me/review/projects').then(function (j) {
        h.textContent = ''; if (!j.items.length) { h.appendChild(el('p', 'empty card', 'Tekshirish uchun loyihalar yo‘q.')); return; }
        j.items.forEach(function (p) {
          var c = el('div', 'card sec pcard'), top = el('div', 'who'); top.appendChild(el('h3', null, p.title)); top.appendChild(el('span', 'badge ' + (p.status === 'approved' ? 'approved' : p.status === 'rejected' ? 'rejected' : 'pending'), { pending: 'Kutilmoqda', approved: 'Tasdiqlangan', rejected: 'Qaytarilgan', hidden: 'Yashirin' }[p.status] || p.status)); c.appendChild(top);
          c.appendChild(el('p', 'hint', p.student + ' · ' + p.category + (p.tech ? ' · ' + p.tech : ''))); c.appendChild(el('p', null, p.summary)); if (p.description) c.appendChild(el('p', 'hint', p.description));
          var ln = el('div', 'who'); [['GitHub', p.repo_url], ['Demo', p.demo_url]].forEach(function (x) { if (x[1]) ln.appendChild(el('a', 'btn sm', x[0], { href: x[1], target: '_blank', rel: 'noopener noreferrer' })); }); c.appendChild(ln);
          var note = el('input', null, null, { type: 'text', maxlength: '300', placeholder: 'Izoh o‘quvchiga (ixtiyoriy)', 'aria-label': 'Izoh' }); note.value = p.teacher_note || ''; c.appendChild(note);
          var ac = el('div', 'who'), ok = el('button', 'btn sm pri', 'Tasdiqlash', { type: 'button' }), no = el('button', 'btn sm dng', 'Qaytarish', { type: 'button' });
          function send(status) { api('PUT', 'me/review/projects/' + p.id, { status: status, teacher_note: note.value, reject_reason: status === 'rejected' ? note.value : '' }).then(function () { toast(status === 'approved' ? 'Tasdiqlandi, ball berildi' : 'Qaytarildi', 'ok'); load(); }).catch(function (e) { toast(errMsg(e), 'err'); }); }
          ok.addEventListener('click', function () { send('approved'); }); no.addEventListener('click', function () { send('rejected'); }); ac.appendChild(ok); ac.appendChild(no); c.appendChild(ac); h.appendChild(c);
        });
      }).catch(function (e) { C.fail(h, e); });
    }
    load();
  };
  /* ---- hisobotlar ---- */
  var REP = [['attendance', 'Davomat'], ['ranking', 'Reyting'], ['certificates', 'Sertifikatlar'], ['payments', 'To‘lovlar (qarz)']];
  C.views.reports = function () {
    var h = C.holderFor('Hisobotlar'), st = { name: 'attendance', rows: null }, who = el('div', 'who no-print'), sel = el('select', null, null, { 'aria-label': 'Hisobot turi' });
    REP.forEach(function (x) { if (x[0] === 'payments' && !C.hasPerm('payments.view')) return; sel.appendChild(el('option', null, x[1], { value: x[0] })); }); who.appendChild(sel);
    var csv = el('button', 'btn sm', 'CSV (Excel)', { type: 'button' }), pr = el('button', 'btn sm', 'Chop etish / PDF', { type: 'button' }); who.appendChild(csv); who.appendChild(pr); h.appendChild(who);
    var out = el('div', 'rep'); h.appendChild(out);
    function load() { out.textContent = ''; out.appendChild(el('p', 'empty', 'Yuklanmoqda…')); api('GET', 'me/reports/' + st.name).then(function (j) { out.textContent = ''; out.appendChild(el('h3', 'rep-t', REP.filter(function (x) { return x[0] === st.name; })[0][1] + ' hisoboti — ' + fmtDate(new Date().toISOString().slice(0, 10)))); out.appendChild(j.rows.length ? C.table(j.columns, j.rows) : el('p', 'empty card', 'Ma’lumot yo‘q')); }).catch(function (e) { C.fail(out, e); }); }
    sel.addEventListener('change', function () { st.name = sel.value; load(); });
    csv.addEventListener('click', function () { fetch(C.base + '/api/me/reports/' + st.name + '?format=csv', { headers: { Authorization: 'Bearer ' + C.S.token }, credentials: 'omit' }).then(function (r) { if (!r.ok) throw new Error(); return r.blob(); }).then(function (b) { var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = st.name + '.csv'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); }).catch(function () { toast('Yuklab bo‘lmadi', 'err'); }); });
    pr.addEventListener('click', function () { window.print(); });
    load();
  };
})();
