/* Admin paneli: SERTIFIKATLAR VA DIPLOMLAR bo'limi.
 * admin.js ichidagi yordamchilar window.ADM orqali olinadi. Barcha dinamik matn textContent orqali qo'yiladi (XSS yo'q).
 * Hujjat dizayni va PDF — docs.js (AISDocs): ko'rib chiqish va PDF bir xil kod bilan chiziladi. */
(function () {
  'use strict';
  var A, D = window.AISDocs;
  function el(t, c, txt, a) { var e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; if (a) for (var k in a) e.setAttribute(k, a[k]); return e; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function dmy(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? m[3] + '.' + m[2] + '.' + m[1] : (s || ''); }
  var TYPE = { computer: 'Kompyuter savodxonligi', ai: 'Sun‘iy intellekt', general: 'Sertifikat', diploma: 'Diplom' };
  var KIND_OPTS = [['computer', 'Sertifikat — Kompyuter savodxonligi'], ['ai', 'Sertifikat — Sun‘iy intellekt'], ['diploma', 'Diplom (2 sahifa: o‘zbek + ingliz)']];
  var FLD = { student_id: 'O‘quvchi', new_student: 'Yangi o‘quvchi ismi', issued_at: 'Sana', course: 'Kurs nomi', program_name: 'Yo‘nalish', learning_outcomes: 'Bilim va ko‘nikmalar', certificate_type: 'Hujjat turi', title: 'Sarlavha' };
  function errText(e) {
    if (e && e.code === 'validation' && e.fields) return 'Tekshiring: ' + Object.keys(e.fields).map(function (k) { return FLD[k] || k; }).join(', ');
    if (e && e.code === 'db_migration') return 'Hujjatlar bazasi hali yangilanmagan. D1 Console’da worker/documents_schema.sql ni bajaring.';
    if (e && e.code === 'not_found') return 'Serverdagi kod eski: sertifikat bo‘limi Cloudflare Worker’da yo‘q. worker/worker-bitta-fayl.js ni Worker’ga qayta joylab Deploy qiling (yo‘riqnomaga qarang).';
    return A.errMsg(e);
  }
  function badge(st) { return el('span', 'badge ' + (st === 'active' ? 'faol' : 'rad'), st === 'active' ? 'Valid' : 'Revoked'); }
  function slug(d) { return 'AI-School-' + (d.number || 'hujjat') + '.pdf'; }
  function blobDownload(name, blob) { var a = el('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800); }

  /* ---------- ko'rib chiqish canvaslari ---------- */
  function previewBox(doc, note) {
    var box = el('div', 'docprev'), n = D.pageCount(doc), i;
    var cans = []; for (i = 0; i < n; i++) { var c = el('canvas', doc.kind === 'diploma' ? 'dp portrait' : 'dp', null, { role: 'img', 'aria-label': (doc.kind === 'diploma' ? 'Diplom, ' + (i + 1) + '-sahifa' : 'Sertifikat') + ' ko‘rinishi' }); cans.push(c); }
    var lab = el('p', 'hint', 'Tayyorlanmoqda…'); box.appendChild(lab);
    cans.forEach(function (c, k) { if (n > 1) box.appendChild(el('p', 'pg', k === 0 ? '1-sahifa — o‘zbek tilida' : '2-sahifa — English')); box.appendChild(c); });
    var chain = Promise.resolve(); cans.forEach(function (c, k) { chain = chain.then(function () { return D.draw(c, doc, k, 110); }); });
    chain.then(function () { lab.textContent = note || ''; if (!note) lab.remove(); }).catch(function () { lab.textContent = 'Ko‘rib chiqishni chizib bo‘lmadi (shrift yoki QR yuklanmadi). Sahifani yangilang.'; lab.className = 'warn'; });
    return box;
  }
  function pdfButton(doc, cls) {
    var b = el('button', cls || 'btn pri', 'PDF yuklab olish', { type: 'button' });
    b.addEventListener('click', function () {
      b.disabled = true; b.textContent = 'PDF tayyorlanmoqda…';
      D.pdf(doc).then(function (blob) { blobDownload(slug(doc), blob); A.toast('PDF tayyor: ' + slug(doc), 'ok'); }).catch(function () { A.toast('PDF yaratib bo‘lmadi', 'err'); }).then(function () { b.disabled = false; b.textContent = 'PDF yuklab olish'; });
    });
    return b;
  }

  /* ---------- hujjatni ko'rish ---------- */
  function openView(doc) {
    var body = el('div'); var mm;
    var meta = el('dl', 'kv'); [['Turi', TYPE[doc.kind === 'diploma' ? 'diploma' : doc.type] || ''], ['O‘quvchi', doc.full_name], ['Raqam', doc.number], [doc.kind === 'diploma' ? 'Yo‘nalish' : 'Kurs', doc.kind === 'diploma' ? doc.program : (doc.course || doc.title)], ['Berilgan sana', dmy(doc.issued_at)], ['Holat', doc.status === 'active' ? 'Valid — haqiqiy' : 'Revoked — bekor qilingan']].forEach(function (x) { meta.appendChild(el('dt', null, x[0])); meta.appendChild(el('dd', null, x[1] || '—')); });
    var vu = D.verifyUrl(doc.token), lk = el('a', null, vu, { href: vu, target: '_blank', rel: 'noopener noreferrer' }); lk.style.overflowWrap = 'anywhere';
    var dd = el('dd'); dd.appendChild(lk); meta.appendChild(el('dt', null, 'Tekshirish manzili (QR)')); meta.appendChild(dd);
    body.appendChild(meta);
    if (doc.status !== 'active') body.appendChild(el('p', 'warn', 'Bu hujjat bekor qilingan: tekshirish sahifasida “Revoked” deb ko‘rsatiladi. PDF’da QR-kod baribir shu manzilga olib boradi.'));
    body.appendChild(previewBox(doc));
    mm = A.modal(doc.kind === 'diploma' ? 'Diplom' : 'Sertifikat', body, [{ text: 'Yopish' }]);
    mm.el.classList.add('wide'); var ft = mm.el.querySelector('.ft'); ft.insertBefore(pdfButton(doc), ft.firstChild);
  }

  /* ---------- yaratish / tahrirlash formasi ---------- */
  function openForm(existing, done) {
    var edit = !!existing, ES = existing || {};
    var body = el('div'), msg = el('p', 'warn'); msg.hidden = true; body.appendChild(msg);
    function fld(label, node, full) { var w = el('div', 'fld' + (full ? ' full' : '')); w.appendChild(el('label', null, label)); w.appendChild(node); return w; }
    var grid = el('div', 'fgrid'); body.appendChild(grid);
    // hujjat turi
    var sel = el('select', null, null, { 'aria-label': 'Hujjat turi' }); KIND_OPTS.forEach(function (o) { sel.appendChild(el('option', null, o[1], { value: o[0] })); });
    if (edit) { sel.value = ES.kind === 'diploma' ? 'diploma' : ES.type === 'ai' ? 'ai' : 'computer'; if (ES.kind === 'diploma' || ES.type === 'general') sel.disabled = true; if (ES.type === 'general') { sel.appendChild(el('option', null, 'Sertifikat (maxsus nom)', { value: 'general' })); sel.value = 'general'; } }
    grid.appendChild(fld('Hujjat turi', sel, true));
    // o'quvchi
    var stuWrap = el('div', 'full'); grid.appendChild(stuWrap);
    var mode = 'existing', picked = null, stuQ = el('input', null, null, { type: 'search', placeholder: 'O‘quvchi ismi yoki loginini yozing…', maxlength: '60', 'aria-label': 'O‘quvchini qidirish', autocomplete: 'off' }), stuList = el('div', 'stu-list', null, { role: 'listbox', 'aria-label': 'O‘quvchilar ro‘yxati' }), chosen = el('div', 'stu-chosen'), newName = el('input', null, null, { type: 'text', maxlength: '80', placeholder: 'Familiya Ism Otasining ismi', 'aria-label': 'Yangi o‘quvchining to‘liq F.I.Sh.' });
    chosen.hidden = true;
    var rb1 = el('input', null, null, { type: 'radio', name: 'stm', id: 'stm1', checked: 'checked' }), rb2 = el('input', null, null, { type: 'radio', name: 'stm', id: 'stm2' });
    if (edit) { stuWrap.appendChild(fld('O‘quvchi', el('input', null, null, { type: 'text', value: ES.full_name, disabled: 'disabled' }), true)); }
    else {
      var rg = el('div', 'tools stu-mode'); var l1 = el('label'), l2 = el('label'); l1.appendChild(rb1); l1.appendChild(document.createTextNode(' Mavjud o‘quvchilar ro‘yxatidan')); l2.appendChild(rb2); l2.appendChild(document.createTextNode(' Yangi o‘quvchi kiritish')); rg.appendChild(l1); rg.appendChild(l2); stuWrap.appendChild(rg);
      var ex = el('div', 'stu-pick'), pickBox = el('div'); pickBox.appendChild(stuQ); pickBox.appendChild(stuList); ex.appendChild(pickBox); ex.appendChild(chosen);
      var nw = el('div'); nw.hidden = true; nw.appendChild(newName); nw.appendChild(el('p', 'hint', 'Kabinet uchun login va parol avtomatik yaratiladi va saqlangandan keyin BIR MARTA ko‘rsatiladi.')); stuWrap.appendChild(ex); stuWrap.appendChild(nw);
      rb1.addEventListener('change', function () { mode = 'existing'; ex.hidden = false; nw.hidden = true; dirty(); }); rb2.addEventListener('change', function () { mode = 'new'; ex.hidden = true; nw.hidden = false; newName.focus(); dirty(); });
      // O'quvchi tanlangach qolganlari yashiriladi; "Boshqa o'quvchi" bilan ro'yxat qaytadi.
      function pick(u) {
        picked = u; pickBox.hidden = !!u; chosen.hidden = !u; chosen.textContent = '';
        if (u) {
          var ic = el('span', 'stu-ok', '✓'); ic.setAttribute('aria-hidden', 'true'); chosen.appendChild(ic);
          var nm = el('div', 'stu-nm'); nm.appendChild(el('b', null, u.full_name)); if (u.username) nm.appendChild(el('small', null, 'Login: ' + u.username)); chosen.appendChild(nm);
          var ch = el('button', 'btn sm', 'Boshqa o‘quvchi', { type: 'button' }); ch.addEventListener('click', function () { pick(null); stuQ.focus(); }); chosen.appendChild(ch);
        }
        dirty();
      }
      var tm, seq = 0;
      function loadStu() {
        var my = ++seq; stuList.textContent = ''; stuList.appendChild(el('p', 'hint', 'Yuklanmoqda…'));
        A.api('GET', 'users?status=student&per=200' + (stuQ.value.trim() ? '&q=' + encodeURIComponent(stuQ.value.trim()) : '')).then(function (j) {
          if (my !== seq) return; stuList.textContent = '';
          if (!j.items.length) { stuList.appendChild(el('p', 'hint', 'O‘quvchi topilmadi. Boshqacha yozib ko‘ring yoki “Yangi o‘quvchi kiritish”ni tanlang.')); return; }
          j.items.forEach(function (u) {
            var b = el('button', 'stu-item', null, { type: 'button', role: 'option', 'aria-selected': 'false' }); b.appendChild(el('span', null, u.full_name)); if (u.username) b.appendChild(el('small', null, u.username)); if (u.group_name) b.appendChild(el('em', null, u.group_name));
            b.addEventListener('click', function () { pick({ id: u.id, full_name: u.full_name, username: u.username }); }); stuList.appendChild(b);
          });
        }).catch(function (e) { if (my !== seq) return; stuList.textContent = ''; stuList.appendChild(el('p', 'warn', errText(e))); });
      }
      stuQ.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(loadStu, 300); });
      stuQ.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var f = stuList.querySelector('.stu-item'); if (f) f.click(); } });
      loadStu();
      newName.addEventListener('input', dirty);
    }
    // sana
    var dt = el('input', null, null, { type: 'date', 'aria-label': 'Berilgan sana' }); dt.value = ES.issued_at || today(); grid.appendChild(fld('Berilgan sana', dt));
    var numShow = el('input', null, null, { type: 'text', disabled: 'disabled', value: edit ? ES.number : '…' }); grid.appendChild(fld(edit ? 'Hujjat raqami (o‘zgarmaydi)' : 'Hujjat raqami (avtomatik)', numShow));
    // sertifikat maydonlari
    var course = el('input', null, null, { type: 'text', maxlength: '120', 'aria-label': 'Kurs nomi' }); course.value = edit && ES.kind !== 'diploma' ? (ES.course || '') : '';
    var cWrap = fld('Kurs nomi', course, true); grid.appendChild(cWrap); var cHint = el('p', 'hint', 'Bo‘sh qoldirsangiz, hujjat turiga mos standart nom yoziladi.'); cWrap.appendChild(cHint);
    var title = el('input', null, null, { type: 'text', maxlength: '140', 'aria-label': 'Sertifikat sarlavhasi' }); title.value = edit && ES.type === 'general' ? ES.title : ''; var tWrap = fld('Sertifikat sarlavhasi', title, true); grid.appendChild(tWrap);
    // diplom maydonlari
    var dWrap = el('div', 'full'); grid.appendChild(dWrap);
    var pre = el('select', null, null, { 'aria-label': 'Tayyor yo‘nalish' }); pre.appendChild(el('option', null, 'Tayyor yo‘nalishni tanlang (matn avtomatik to‘ldiriladi)…', { value: '' })); D.PRESETS.forEach(function (p) { pre.appendChild(el('option', null, p.program, { value: p.key })); });
    var pn = el('input', null, null, { type: 'text', maxlength: '100', 'aria-label': 'Yo‘nalish (o‘zbekcha)' }), pe = el('input', null, null, { type: 'text', maxlength: '100', 'aria-label': 'Yo‘nalish (inglizcha)' });
    var ou = el('textarea', null, null, { rows: '6', maxlength: '900', 'aria-label': 'Bilim va ko‘nikmalar (o‘zbekcha)' }), oe = el('textarea', null, null, { rows: '6', maxlength: '900', 'aria-label': 'Bilim va ko‘nikmalar (inglizcha)' });
    if (edit && ES.kind === 'diploma') { pn.value = ES.program || ''; pe.value = ES.program_en || ''; ou.value = ES.outcomes || ''; oe.value = ES.outcomes_en || ''; }
    dWrap.appendChild(fld('Yo‘nalish — tayyor tanlov', pre, false)); dWrap.appendChild(el('div'));
    var g2 = el('div', 'fgrid'); g2.appendChild(fld('Ta’lim yo‘nalishi (o‘zbekcha)', pn)); g2.appendChild(fld('Field of Study (English)', pe)); g2.appendChild(fld('O‘zlashtirilgan bilim va ko‘nikmalar — har bir qator alohida band', ou)); g2.appendChild(fld('Acquired Knowledge and Skills — one item per line', oe)); dWrap.appendChild(g2);
    dWrap.appendChild(el('p', 'hint', 'Ingliz sahifasi o‘zbekcha sahifaning aynan tarjimasi bo‘lishi uchun ikkala matnni to‘ldiring. Matn ramkaga sig‘masa, avtomatik kichraytiriladi.'));
    pre.addEventListener('change', function () { var p = D.PRESETS.filter(function (x) { return x.key === pre.value; })[0]; if (!p) return; pn.value = p.program; pe.value = p.program_en; ou.value = p.outcomes; oe.value = p.outcomes_en; dirty(); });
    var meta = null, ptype = '';
    function curType() { return sel.value; }
    function sync() { var dip = curType() === 'diploma', gen = curType() === 'general'; dWrap.hidden = !dip; cWrap.hidden = dip; tWrap.hidden = !gen; cHint.hidden = gen; }
    sel.addEventListener('change', function () { sync(); dirty(); updateNum(); });
    function updateNum() { if (edit || !meta) return; numShow.value = curType() === 'diploma' ? meta.next.diploma : meta.next.certificate; }
    sync();
    var prevHold = el('div'); body.appendChild(prevHold);
    var mm, saveBtn, prevBtn, previewed = false;
    function dirty() { previewed = false; if (saveBtn && !edit) saveBtn.disabled = true; }
    [dt, course, title, pn, pe, ou, oe].forEach(function (x) { x.addEventListener('input', dirty); });
    dt.addEventListener('change', function () { if (!edit) A.api('GET', 'documents/meta?date=' + dt.value).then(function (j) { meta = j; updateNum(); }).catch(function () {}); });
    function studentName() { if (edit) return ES.full_name; if (mode === 'new') return newName.value.trim(); return picked ? picked.full_name : ''; }
    function collect() {
      var t = curType(), b = { kind: t === 'diploma' ? 'diploma' : 'certificate', issued_at: dt.value };
      if (b.kind === 'certificate') { b.certificate_type = t; if (course.value.trim()) b.course = course.value.trim(); else if (edit) b.course = ''; if (t === 'general') b.title = title.value.trim(); }
      else { b.program_name = pn.value.trim(); b.program_name_en = pe.value.trim(); b.learning_outcomes = ou.value.trim(); b.learning_outcomes_en = oe.value.trim(); }
      if (!edit) { if (mode === 'new') b.new_student = { full_name: newName.value.trim() }; else b.student_id = picked ? picked.id : 0; }
      return b;
    }
    function check(b) {
      if (!edit && mode === 'existing' && !b.student_id) return 'O‘quvchini ro‘yxatdan tanlang (ism ustiga bosing).';
      if (!edit && mode === 'new' && b.new_student.full_name.length < 3) return 'Yangi o‘quvchining to‘liq ismini kiriting.';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(b.issued_at || '')) return 'Berilgan sanani kiriting.';
      if (b.kind === 'diploma' && (b.program_name || '').length < 2) return 'Ta’lim yo‘nalishini kiriting.';
      if (b.certificate_type === 'general' && (b.title || '').length < 2) return 'Sertifikat sarlavhasini kiriting.';
      return '';
    }
    function previewDoc(b) {
      var t = curType(), d = { kind: b.kind, type: b.kind === 'diploma' ? 'general' : t, full_name: studentName(), number: edit ? ES.number : (meta ? (b.kind === 'diploma' ? meta.next.diploma : meta.next.certificate) : ''), issued_at: b.issued_at, token: edit ? ES.token : null };
      if (b.kind === 'certificate') { d.course = b.course || ''; d.title = b.title || ''; } else { d.program = b.program_name; d.program_en = b.program_name_en; d.outcomes = b.learning_outcomes; d.outcomes_en = b.learning_outcomes_en; }
      d.templates = meta && meta.templates ? meta.templates[b.kind === 'diploma' ? 'diploma' : 'certificate_' + d.type] : null;
      return d;
    }
    function doPreview() {
      var b = collect(), er = check(b); if (er) { msg.hidden = false; msg.textContent = er; return; } msg.hidden = true;
      prevHold.textContent = ''; var pd = previewDoc(b);
      prevHold.appendChild(el('h4', null, 'Ko‘rib chiqish'));
      prevHold.appendChild(previewBox(pd, edit ? '' : 'Raqam va QR-kod saqlangandan keyin yakuniy bo‘ladi (hozirgi QR — namuna).'));
      previewed = true; if (saveBtn) saveBtn.disabled = false; prevHold.scrollIntoView && prevHold.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    function doSave() {
      var b = collect(), er = check(b); if (er) { msg.hidden = false; msg.textContent = er; return; }
      saveBtn.disabled = true; prevBtn.disabled = true;
      var req = edit ? A.api('PUT', 'documents/' + ES.kind + '/' + ES.id, b) : A.api('POST', 'documents', b);
      req.then(function (j) { mm.close(); A.toast(edit ? 'Hujjat yangilandi' : 'Hujjat yaratildi: ' + j.item.number, 'ok'); if (done) done(); if (j.new_student) showCreds(j.new_student, j.item); else openView(j.item); })
        .catch(function (e) { msg.hidden = false; msg.textContent = errText(e); saveBtn.disabled = false; prevBtn.disabled = false; });
    }
    mm = A.modal(edit ? 'Hujjatni tahrirlash' : 'Yangi sertifikat yoki diplom', body, [{ text: 'Bekor qilish' }, { text: 'Ko‘rib chiqish', fn: doPreview }, { text: edit ? 'Saqlash' : 'Tasdiqlash va saqlash', cls: 'pri', fn: doSave }]);
    mm.el.classList.add('wide'); var bs = mm.el.querySelectorAll('.ft button'); prevBtn = bs[1]; saveBtn = bs[2]; if (!edit) saveBtn.disabled = true;
    if (!edit) A.api('GET', 'documents/meta?date=' + dt.value).then(function (j) { meta = j; updateNum(); }).catch(function (e) { numShow.value = '—'; msg.hidden = false; msg.textContent = errText(e); });
    else A.api('GET', 'documents/meta?date=' + dt.value).then(function (j) { meta = j; }).catch(function () {});
  }
  function showCreds(c, item) {
    var b = el('div'); b.appendChild(el('p', null, 'Yangi o‘quvchi uchun kabinet yaratildi. Login va parolni o‘quvchiga bering — parol faqat hozir ko‘rsatiladi, birinchi kirishda o‘zgartiriladi.'));
    var dl = el('dl', 'kv'); [['Login', c.username], ['Vaqtinchalik parol', c.password]].forEach(function (x) { dl.appendChild(el('dt', null, x[0])); var dd = el('dd', null, x[1]); dd.style.fontFamily = 'ui-monospace,Consolas,monospace'; dd.style.fontSize = '1.1rem'; dl.appendChild(dd); }); b.appendChild(dl);
    var cp = el('button', 'btn sm', 'Nusxalash', { type: 'button' }); cp.addEventListener('click', function () { try { navigator.clipboard.writeText('Login: ' + c.username + '\nParol: ' + c.password).then(function () { A.toast('Nusxalandi', 'ok'); }); } catch (e) { A.toast('Nusxalab bo‘lmadi — qo‘lda yozib oling', 'err'); } }); b.appendChild(cp);
    A.modal('Yangi o‘quvchi kabineti', b, [{ text: 'Hujjatni ko‘rish', cls: 'pri', fn: function (close) { close(); openView(item); } }]);
  }

  /* ---------- shablon matnlari ---------- */
  var TPL_LABEL = { certificate_computer: 'Sertifikat — Kompyuter savodxonligi', certificate_ai: 'Sertifikat — Sun‘iy intellekt', certificate_general: 'Sertifikat — maxsus nom', diploma: 'Diplom' };
  var KEY_LABEL = { org: 'Markaz nomi (pastki sarlavha)', title: 'Sertifikat nomi', course: 'Standart kurs nomi', teacher: 'O‘qituvchi', director: 'Markaz rahbari', org_en: 'Center name', title_en: 'Certificate title', course_en: 'Default course name', teacher_en: 'Instructor', director_en: 'Head of Education Center' };
  var TPL_KEYS = { certificate_computer: ['org', 'title', 'course', 'teacher'], certificate_ai: ['org', 'title', 'course', 'teacher'], certificate_general: ['org', 'teacher'], diploma: ['org', 'director'] };
  function viewTemplates(hold) {
    hold.textContent = ''; hold.appendChild(el('p', 'empty', 'Yuklanmoqda…'));
    A.api('GET', 'doc-templates').then(function (j) {
      hold.textContent = ''; hold.appendChild(el('p', 'hint', 'Shablon matnlari barcha hujjatlarga qo‘llanadi (PDF har safar bazadan qayta chiziladi). Bo‘sh qoldirilgan maydon standart qiymatni oladi. Dizayn (ranglar, ramka, joylashuv) kodda saqlanadi.'));
      var tw = el('div', 'tw'), t = el('table'); var hr = el('tr'); ['Shablon', 'Til', 'Faol', ''].forEach(function (h) { hr.appendChild(el('th', null, h)); }); var th = el('thead'); th.appendChild(hr); t.appendChild(th); var tb = el('tbody');
      j.items.forEach(function (it) {
        var tr = el('tr'); tr.appendChild(el('td', null, TPL_LABEL[it.template_type] || it.template_type)); tr.appendChild(el('td', null, it.language === 'uz' ? 'O‘zbekcha' : 'English')); var ta = el('td'); ta.appendChild(el('span', 'badge ' + (it.is_active ? 'on' : 'off'), it.is_active ? 'Ha' : 'Yo‘q')); tr.appendChild(ta);
        var td = el('td'), eb = el('button', 'btn sm', 'Tahrirlash', { type: 'button' }); eb.addEventListener('click', function () { editTemplate(it, function () { viewTemplates(hold); }); }); td.appendChild(eb); tr.appendChild(td); tb.appendChild(tr);
      });
      t.appendChild(tb); tw.appendChild(t); hold.appendChild(tw);
    }).catch(function (e) { hold.textContent = ''; hold.appendChild(el('p', 'empty card', errText(e))); });
  }
  function editTemplate(it, done) {
    var b = el('div'), msg = el('p', 'warn'); msg.hidden = true; b.appendChild(msg); var ins = {};
    var keys = TPL_KEYS[it.template_type].map(function (k) { return it.language === 'en' ? k + '_en' : k; });
    keys.forEach(function (k) { var w = el('div', 'fld'); w.appendChild(el('label', null, KEY_LABEL[k] || k)); var i = el('input', null, null, { type: 'text', maxlength: '160' }); i.value = (it.design_settings && it.design_settings[k]) || ''; ins[k] = i; w.appendChild(i); b.appendChild(w); });
    var ac = el('label', 'chk'); var cb = el('input', null, null, { type: 'checkbox' }); cb.checked = !!it.is_active; ac.appendChild(cb); ac.appendChild(document.createTextNode(' Faol (o‘chirilsa, standart matn ishlatiladi)')); b.appendChild(ac);
    A.modal((TPL_LABEL[it.template_type] || '') + ' — ' + (it.language === 'uz' ? 'o‘zbekcha' : 'English'), b, [{ text: 'Bekor qilish' }, { text: 'Saqlash', cls: 'pri', fn: function (close, btn) { var ds = {}; keys.forEach(function (k) { ds[k] = ins[k].value.trim(); }); btn.disabled = true; A.api('PUT', 'doc-templates/' + it.id, { design_settings: ds, is_active: cb.checked }).then(function () { close(); A.toast('Saqlandi', 'ok'); done(); }).catch(function (e) { btn.disabled = false; msg.hidden = false; msg.textContent = errText(e); }); } }]);
  }

  /* ---------- asosiy ko'rinish ---------- */
  function view() {
    A = window.ADM; var main = A.main();
    var nb = el('button', 'btn pri', '+ Yangi hujjat', { type: 'button' }); nb.addEventListener('click', function () { openForm(null, load); });
    main.appendChild(A.topbar('Sertifikatlar va diplomlar', [nb]));
    var tabs = el('div', 'tools'), t1 = el('button', 'btn sm pri', 'Berilgan hujjatlar', { type: 'button' }), t2 = el('button', 'btn sm', 'Shablon matnlari', { type: 'button' }); tabs.appendChild(t1); tabs.appendChild(t2); main.appendChild(tabs);
    var pane1 = el('div'), pane2 = el('div'); pane2.hidden = true; main.appendChild(pane1); main.appendChild(pane2);
    t1.addEventListener('click', function () { pane1.hidden = false; pane2.hidden = true; t1.className = 'btn sm pri'; t2.className = 'btn sm'; });
    t2.addEventListener('click', function () { pane1.hidden = true; pane2.hidden = false; t2.className = 'btn sm pri'; t1.className = 'btn sm'; viewTemplates(pane2); });
    var st = { q: '', kind: '', type: '', status: '', from: '', to: '' }, tm;
    var tools = el('div', 'tools');
    var q = el('input', null, null, { type: 'search', placeholder: 'Ism, raqam, kurs yoki sana (2026-11-14)…', 'aria-label': 'Qidirish', maxlength: '60' }); q.style.minWidth = '260px';
    function mkSel(label, opts, key) { var s = el('select', null, null, { 'aria-label': label }); opts.forEach(function (o) { s.appendChild(el('option', null, o[1], { value: o[0] })); }); s.addEventListener('change', function () { st[key] = s.value; if (key === 'kind' && s.value === 'diploma') { st.type = ''; } load(); }); return s; }
    var sk = mkSel('Hujjat turi', [['', 'Barcha hujjatlar'], ['certificate', 'Sertifikatlar'], ['diploma', 'Diplomlar']], 'kind');
    var sc = mkSel('Kurs bo‘yicha', [['', 'Barcha kurslar'], ['computer', 'Kompyuter savodxonligi'], ['ai', 'Sun‘iy intellekt'], ['general', 'Boshqa sertifikatlar']], 'type');
    var ss = mkSel('Holat', [['', 'Barcha holatlar'], ['active', 'Valid'], ['revoked', 'Revoked']], 'status');
    var df = el('input', null, null, { type: 'date', 'aria-label': 'Sanadan' }), dtt = el('input', null, null, { type: 'date', 'aria-label': 'Sanagacha' });
    [df, dtt].forEach(function (x) { x.style.padding = '.45rem .6rem'; x.addEventListener('change', function () { st.from = df.value; st.to = dtt.value; load(); }); });
    tools.appendChild(q); tools.appendChild(sk); tools.appendChild(sc); tools.appendChild(ss); tools.appendChild(el('span', 'hint', 'Sana:')); tools.appendChild(df); tools.appendChild(dtt); pane1.appendChild(tools);
    q.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { st.q = q.value.trim(); load(); }, 350); });
    var box = el('div'); pane1.appendChild(box);
    function load() {
      var qs = ['q', 'kind', 'type', 'status', 'from', 'to'].filter(function (k) { return st[k]; }).map(function (k) { return k + '=' + encodeURIComponent(st[k]); }).join('&');
      A.api('GET', 'documents' + (qs ? '?' + qs : '')).then(function (j) {
        box.textContent = ''; if (!j.items.length) { box.appendChild(el('p', 'empty card', 'Hujjat topilmadi.')); return; }
        var tw = el('div', 'tw'), t = el('table'), th = el('thead'), hr = el('tr'); ['Raqam', 'Turi', 'O‘quvchi', 'Kurs / yo‘nalish', 'Sana', 'Holat', ''].forEach(function (h) { hr.appendChild(el('th', null, h)); }); th.appendChild(hr); t.appendChild(th); var tb = el('tbody');
        j.items.forEach(function (it) {
          var tr = el('tr'); tr.appendChild(el('td', null, it.number)); tr.appendChild(el('td', null, it.kind === 'diploma' ? 'Diplom' : 'Sertifikat'));
          tr.appendChild(el('td', null, it.full_name)); tr.appendChild(el('td', null, it.kind === 'diploma' ? it.program : (it.course || it.title))); tr.appendChild(el('td', null, dmy(it.issued_at)));
          var sd = el('td'); sd.appendChild(badge(it.status)); tr.appendChild(sd);
          var ac = el('td'); ac.style.whiteSpace = 'nowrap';
          function act(txt, fn, cls) { var b = el('button', 'btn sm ' + (cls || ''), txt, { type: 'button' }); b.style.marginRight = '.3rem'; b.addEventListener('click', function () { b.disabled = true; fn(b); setTimeout(function () { b.disabled = false; }, 600); }); ac.appendChild(b); }
          function full(cb) { A.api('GET', 'documents/' + it.kind + '/' + it.id).then(function (j) { cb(j.item); }).catch(function (e) { A.toast(errText(e), 'err'); }); }
          act('Ko‘rish', function () { full(openView); });
          if (it.status === 'active') act('⬇ PDF', function (b) { full(function (d) { b.textContent = '…'; D.pdf(d).then(function (blob) { blobDownload(slug(d), blob); A.toast('PDF yuklab olindi: ' + slug(d), 'ok'); }).catch(function () { A.toast('PDF yaratib bo‘lmadi', 'err'); }).then(function () { b.textContent = '⬇ PDF'; }); }); }, 'pri');
          act('Tahrirlash', function () { full(function (d) { openForm(d, load); }); });
          act('QR tekshirish', function () { window.open(D.verifyUrl(it.token), '_blank', 'noopener'); });
          if (it.status === 'active') act('Bekor qilish', function () { A.confirmBox(it.number + ' (' + it.full_name + ') bekor qilinsinmi? Tekshirish sahifasida “Revoked” deb ko‘rsatiladi. Keyin tiklash mumkin.', 'Bekor qilish', true).then(function (ok) { if (ok) A.api('POST', 'documents/' + it.kind + '/' + it.id + '/revoke', {}).then(function () { A.toast('Hujjat bekor qilindi', 'ok'); load(); }).catch(function (e) { A.toast(errText(e), 'err'); }); }); }, 'dng');
          else act('Tiklash', function () { A.api('POST', 'documents/' + it.kind + '/' + it.id + '/restore', {}).then(function () { A.toast('Hujjat qayta faollashtirildi', 'ok'); load(); }).catch(function (e) { A.toast(errText(e), 'err'); }); });
          tr.appendChild(ac); tb.appendChild(tr);
        });
        t.appendChild(tb); tw.appendChild(t); box.appendChild(tw); if (j.items.length >= 300) box.appendChild(el('p', 'hint', 'Faqat oxirgi 300 ta ko‘rsatildi — qidiruvdan foydalaning.'));
      }).catch(function (e) { box.textContent = ''; box.appendChild(el('p', 'empty card', errText(e))); });
    }
    load();
  }
  window.ADM_DOCS = { view: view, openView: openView };
})();
