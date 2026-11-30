/* AI School — Loyihalar: ro'yxat, tafsilot va yuborish. Barcha matn textContent bilan qo'yiladi (XSS yo'q). */
(function () {
  'use strict';
  var CFG = window.AIS_CONFIG || {}, BASE = (CFG.apiUrl || '').replace(/\/api\/lead\/?$/, '');
  function $(s, r) { return (r || document).querySelector(s); }
  function el(t, c, txt) { var e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; }
  function api(path, opts) {
    if (!BASE) return Promise.reject(new Error('config'));
    return fetch(BASE + path, Object.assign({ mode: 'cors', credentials: 'omit' }, opts || {})).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) { var e = new Error(j.error || 'http_' + r.status); e.data = j; throw e; } return j; });
    });
  }
  function fmtDate(s) { if (window.AISBell) return window.AISBell.fmt(s); try { return new Date(s.replace(' ', 'T') + 'Z').toLocaleDateString('uz-UZ', { year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) { return ''; } }
  function errBox(host, msg) { host.textContent = ''; var b = el('div', 'pr-empty'); b.appendChild(el('p', null, msg)); host.appendChild(b); }
  function errText(e) {
    if (e.message === 'config' || e.message === 'db_config') return 'Loyihalar bazasi hali ulanmagan. Iltimos, keyinroq urinib ko‘ring.';
    return 'Ma’lumotni yuklab bo‘lmadi. Internetni tekshirib, sahifani yangilang.';
  }

  /* ------------ baholash va yuborish ------------ */
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  function clientId() { var c = store('ais_cid'); if (!/^[a-f0-9]{32}$/.test(c || '')) { var a = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(a); c = [].map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); store('ais_cid', c); } return c; }
  function myRates() { try { return JSON.parse(store('ais_rated') || '{}') || {}; } catch (e) { return {}; } }
  function isUstoz(p) { var a = String(p.author || '').toLowerCase(); return a.indexOf('ergashev') >= 0 && /mu(x|kh|h)riddin/.test(a); }
  function projUrl(p) { return location.origin + '/project.html?id=' + p.id; }
  function stars(p, big) {
    var w = el('div', 'pr-rate' + (big ? ' big' : '')), mine = myRates()[p.id] || 0, row = el('div', 'pr-stars'); row.setAttribute('role', 'radiogroup'); row.setAttribute('aria-label', 'Loyihani baholang (1–5 yulduz)');
    var info = el('span', 'pr-rinfo'), bs = [];
    function paint(n) { bs.forEach(function (b, i) { b.classList.toggle('on', i < n); }); }
    function txt() { info.textContent = p.votes ? '★ ' + Number(p.rating).toFixed(1) + ' · ' + p.votes + ' baho' : 'Hali baholanmagan'; }
    for (var i = 1; i <= 5; i++) (function (n) {
      var b = el('button', 'pr-star', '★'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', n === mine ? 'true' : 'false'); b.setAttribute('aria-label', n + ' yulduz'); b.title = n + ' yulduz';
      b.addEventListener('mouseenter', function () { paint(n); }); b.addEventListener('focus', function () { paint(n); });
      b.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation(); bs.forEach(function (x) { x.disabled = true; });
        api('/api/projects/' + p.id + '/rate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stars: n, client: clientId() }) }).then(function (j) {
          var m = myRates(); m[p.id] = n; store('ais_rated', JSON.stringify(m)); mine = n; p.rating = j.rating; p.votes = j.votes; txt(); flash(w, 'Rahmat! Bahoingiz: ' + n + ' ★');
          bs.forEach(function (x, k) { x.setAttribute('aria-checked', k + 1 === n ? 'true' : 'false'); });
        }).catch(function (er) { flash(w, er.message === 'db_migration' ? 'Baholash hali yoqilmagan.' : er.message === 'rate' ? 'Juda ko‘p urinish, keyinroq.' : 'Baholab bo‘lmadi.'); })
          .then(function () { bs.forEach(function (x) { x.disabled = false; }); paint(mine); });
      });
      bs.push(b); row.appendChild(b);
    })(i);
    row.addEventListener('mouseleave', function () { paint(mine); }); paint(mine); txt();
    w.appendChild(row); w.appendChild(info); return w;
  }
  function flash(w, m) { var t = w.querySelector('.pr-flash'); if (!t) { t = el('span', 'pr-flash'); t.setAttribute('role', 'status'); w.appendChild(t); } t.textContent = m; clearTimeout(t._t); t._t = setTimeout(function () { t.textContent = ''; }, 2600); }
  function shareBtn(p, cls) {
    var b = el('button', cls || 'pr-share', 'Yuborish'); b.type = 'button'; b.setAttribute('aria-label', '“' + p.title + '” loyihasini yuborish');
    b.insertAdjacentHTML('afterbegin', '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4 20-7z"/></svg>');
    b.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation(); var url = projUrl(p), text = p.title + ' — AI School loyihasi';
      if (navigator.share) { navigator.share({ title: p.title, text: text, url: url }).catch(function () {}); return; }
      sharePanel(b, url, text);
    });
    return b;
  }
  function sharePanel(anchor, url, text) {
    var old = document.querySelector('.pr-sharebox'); if (old) old.remove();
    var box = el('div', 'pr-sharebox'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Loyihani yuborish');
    var tg = el('a', 'btn small', 'Telegram orqali'); tg.href = 'https://t.me/share/url?url=' + encodeURIComponent(url) + '&text=' + encodeURIComponent(text); tg.target = '_blank'; tg.rel = 'noopener noreferrer'; box.appendChild(tg);
    var cp = el('button', 'btn small ghost', 'Havolani nusxalash'); cp.type = 'button'; cp.addEventListener('click', function () { var ok = function () { cp.textContent = 'Nusxalandi ✓'; setTimeout(function () { box.remove(); }, 900); }; if (navigator.clipboard) navigator.clipboard.writeText(url).then(ok).catch(function () { prompt('Havola:', url); }); else prompt('Havola:', url); }); box.appendChild(cp);
    document.body.appendChild(box); var r = anchor.getBoundingClientRect(), bw = Math.min(260, window.innerWidth - 16);
    box.style.left = Math.max(8, Math.min(window.innerWidth - bw - 8, r.left + window.scrollX)) + 'px'; box.style.top = (r.bottom + window.scrollY + 6) + 'px'; box.style.width = bw + 'px';
    setTimeout(function () { document.addEventListener('click', function off(ev) { if (!box.contains(ev.target)) { box.remove(); document.removeEventListener('click', off); } }); }, 0);
  }

  /* ------------ ro'yxat ------------ */
  function card(p) {
    var wrap = el('div', 'pr-card'), a = el('a', 'pr-link'); a.href = 'project.html?id=' + encodeURIComponent(p.id); wrap.appendChild(a);
    var th = el('div', 'pr-thumb');
    if (p.has_image) { var im = el('img'); im.loading = 'lazy'; im.alt = p.title; im.src = BASE + '/api/projects/' + p.id + '/image'; th.appendChild(im); }
    else th.textContent = (p.title || '?').charAt(0).toUpperCase();
    a.appendChild(th);
    if (p.featured) wrap.appendChild(el('span', 'pr-feat', '★ Tanlangan'));
    var b = el('div', 'pr-body'); b.appendChild(el('span', 'pr-tag', p.category)); b.appendChild(el('h3', null, p.title)); b.appendChild(el('p', null, p.summary));
    var m = el('div', 'pr-meta'); m.appendChild(el('span', null, (isUstoz(p) ? '👨‍🏫 ' : '') + p.author + (p.author_class ? ' · ' + p.author_class : ''))); b.appendChild(m); a.appendChild(b);
    var act = el('div', 'pr-act'); act.appendChild(stars(p)); act.appendChild(shareBtn(p)); wrap.appendChild(act); return wrap;
  }
  function initList() {
    var grid = $('#prGrid'), chips = $('#prChips'), q = $('#prQ'), pager = $('#prPager');
    var own0 = new URLSearchParams(location.search).get('owner'), st = { cat: '', q: '', page: 1, owner: own0 === 'oquvchi' ? 'oquvchi' : 'ustoz' }, timer;
    var tabs = el('div', 'pr-owner'); tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Loyihalar turi');
    var OWN = [['ustoz', 'Ustoz loyihalari', 'Ergashev Muxriddin tomonidan yaratilgan loyihalar'], ['oquvchi', 'O‘quvchilar loyihalari', 'AI School o‘quvchilarining tayyor ishlari']], tb = {};
    var sub = el('p', 'pr-ownsub'), cta = document.querySelector('.pr-cta');
    OWN.forEach(function (o) { var b = el('button', 'pr-otab'); b.type = 'button'; b.setAttribute('role', 'tab'); b.appendChild(el('span', null, o[1])); b.appendChild(el('small', 'n', '')); b.addEventListener('click', function () { setOwner(o[0]); }); tb[o[0]] = b; tabs.appendChild(b); });
    var tools = document.querySelector('.pr-tools'); tools.parentNode.insertBefore(tabs, tools); tools.parentNode.insertBefore(sub, tools);
    function setOwner(o, first) { st.owner = o; st.page = 1; OWN.forEach(function (x) { tb[x[0]].setAttribute('aria-selected', x[0] === o ? 'true' : 'false'); if (x[0] === o) sub.textContent = x[2]; }); if (cta) cta.hidden = o !== 'oquvchi'; try { var u = new URL(location.href); u.searchParams.set('owner', o); history.replaceState(null, '', u); } catch (e) {} if (!first) load(); }
    setOwner(st.owner, true);
    function load() {
      grid.textContent = ''; for (var i = 0; i < 3; i++) grid.appendChild(el('div', 'pr-skel'));
      var qs = '?page=' + st.page + '&owner=' + st.owner + (st.cat ? '&category=' + encodeURIComponent(st.cat) : '') + (st.q ? '&q=' + encodeURIComponent(st.q) : '');
      api('/api/projects' + qs).then(function (j) {
        if (j.owners) { tb.ustoz.querySelector('.n').textContent = String(j.owners.ustoz || 0); tb.oquvchi.querySelector('.n').textContent = String(j.owners.oquvchi || 0); }
        else j.items = j.items.filter(function (p) { return isUstoz(p) === (st.owner === 'ustoz'); }); /* eski server: mijozda ajratamiz */
        if (!chips.children.length) {
          var counts = {}; (j.counts || []).forEach(function (c) { counts[c.category] = c.n; });
          [''].concat(j.categories).forEach(function (c) {
            var b = el('button', 'pr-chip', c || 'Hammasi'); b.type = 'button'; b.setAttribute('aria-pressed', c === st.cat ? 'true' : 'false'); b.dataset.cat = c;
            if (c && counts[c]) b.appendChild(el('small', null, String(counts[c])));
            b.addEventListener('click', function () { st.cat = c; st.page = 1; [].forEach.call(chips.children, function (x) { x.setAttribute('aria-pressed', x.dataset.cat === c ? 'true' : 'false'); }); load(); });
            chips.appendChild(b);
          });
        }
        grid.textContent = '';
        if (!j.items.length) { var e = el('div', 'pr-empty'); e.appendChild(el('p', null, st.q || st.cat ? 'Hech narsa topilmadi. Boshqa so‘z yoki bo‘limni sinab ko‘ring.' : (st.owner === 'ustoz' ? 'Hozircha ustoz loyihalari yo‘q.' : 'Hozircha tasdiqlangan o‘quvchi loyihalari yo‘q. Birinchi bo‘lib loyihangizni yuboring!'))); grid.appendChild(e); }
        else j.items.forEach(function (p) { grid.appendChild(card(p)); });
        pager.textContent = ''; var pages = Math.ceil(j.total / j.per);
        if (pages > 1) {
          var prev = el('button', 'btn ghost', '← Oldingi'), next = el('button', 'btn ghost', 'Keyingi →'); prev.type = next.type = 'button';
          prev.disabled = st.page <= 1; next.disabled = st.page >= pages;
          prev.addEventListener('click', function () { st.page--; load(); window.scrollTo({ top: grid.offsetTop - 120 }); }); next.addEventListener('click', function () { st.page++; load(); window.scrollTo({ top: grid.offsetTop - 120 }); });
          pager.appendChild(prev); pager.appendChild(el('span', null, st.page + ' / ' + pages)); pager.appendChild(next);
        }
      }).catch(function (e) { errBox(grid, errText(e)); });
    }
    q.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(function () { st.q = q.value.trim(); st.page = 1; load(); }, 350); });
    load();
  }

  /* ------------ tafsilot ------------ */
  function initDetail() {
    var host = $('#prDetail'), id = new URLSearchParams(location.search).get('id');
    if (!/^\d{1,9}$/.test(id || '')) { errBox(host, 'Loyiha topilmadi.'); return; }
    api('/api/projects/' + id).then(function (j) {
      var p = j.item; document.title = p.title + ' — AI School loyihalari';
      var md = document.querySelector('meta[name=description]'); if (md) md.setAttribute('content', p.summary);
      var h1 = $('#prTitle'); if (h1) h1.textContent = p.title; var lead = $('#prLead'); if (lead) lead.textContent = p.summary; var bc = $('#prCrumb'); if (bc) bc.textContent = p.title;
      host.textContent = '';
      var main = el('div'), side = el('aside', 'pr-side');
      if (p.has_image) { var c = el('div', 'pr-cover'), im = el('img'); im.alt = p.title; im.src = BASE + '/api/projects/' + p.id + '/image'; c.appendChild(im); main.appendChild(c); }
      if (p.description) main.appendChild(el('p', 'pr-desc', p.description));
      if (p.video) { var v = el('div', 'pr-video'), f = el('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/' + p.video; f.title = p.title + ' — video'; f.loading = 'lazy'; f.allowFullscreen = true; f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin'); v.appendChild(f); main.appendChild(v); }
      var dl = el('dl'); function row(k, val) { if (!val) return; var d = el('div'); d.appendChild(el('dt', null, k)); d.appendChild(el('dd', null, val)); dl.appendChild(d); }
      row('Bo‘lim', p.category); row('Turi', p.is_ustoz || isUstoz(p) ? 'Ustoz loyihasi' : 'O‘quvchi loyihasi'); row('Muallif', p.author + (p.author_class ? ' · ' + p.author_class : '')); row('Texnologiyalar', p.tech); row('Qo‘shilgan', fmtDate(p.created_at));
      side.appendChild(dl);
      var links = el('div', 'pr-links');
      [['GitHub', p.repo_url], ['Jonli demo', p.demo_url]].forEach(function (x) { if (!x[1]) return; var a = el('a', 'btn small', x[0]); a.href = x[1]; a.target = '_blank'; a.rel = 'noopener noreferrer'; links.appendChild(a); });
      if (links.children.length) side.appendChild(links);
      var rb = el('div', 'pr-rbox'); rb.appendChild(el('dt', null, 'Baholash')); rb.appendChild(stars(p, true)); side.appendChild(rb);
      var sb = el('div', 'pr-links'); sb.appendChild(shareBtn(p, 'btn small')); side.appendChild(sb);
      host.appendChild(main); host.appendChild(side);
    }).catch(function (e) { errBox(host, e.message === 'not_found' ? 'Bunday loyiha topilmadi yoki hali tasdiqlanmagan.' : errText(e)); });
  }

  /* ------------ yuborish ------------ */
  function compress(file, maxW, maxChars) {
    return new Promise(function (res, rej) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { rej(new Error('Rasm JPG, PNG yoki WebP bo‘lishi kerak.')); return; }
      if (file.size > 12 * 1024 * 1024) { rej(new Error('Rasm juda katta (12 MB dan oshmasin).')); return; }
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        URL.revokeObjectURL(url);
        var w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, maxW / w); w = Math.round(w * k); h = Math.round(h * k);
        var cv = document.createElement('canvas'), q = 0.82, out;
        for (var tries = 0; tries < 8; tries++) {
          cv.width = w; cv.height = h; var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(im, 0, 0, w, h);
          out = cv.toDataURL('image/jpeg', q); if (out.length <= maxChars) { res(out); return; }
          if (q > 0.5) q -= 0.12; else { w = Math.round(w * 0.8); h = Math.round(h * 0.8); }
        }
        rej(new Error('Rasmni yetarlicha kichraytirib bo‘lmadi. Boshqa rasm tanlang.'));
      };
      im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('Rasmni o‘qib bo‘lmadi.')); };
      im.src = url;
    });
  }
  function initSubmit() {
    var form = $('#prForm'), st = $('#prStatus'), imgData = '', prev = $('#prPrev');
    function status(t, m) { st.className = 'fstatus ' + (t || ''); st.textContent = m || ''; }
    function ferr(name, msg) { var f = form.elements[name]; if (!f) return; var fl = f.closest('.field'); if (fl) { fl.classList.toggle('bad', !!msg); var p = fl.querySelector('.ferr'); if (p) p.textContent = msg || ''; } }
    $('#prImg').addEventListener('change', function (e) {
      var f = e.target.files[0]; imgData = ''; prev.hidden = true; ferr('image', '');
      if (!f) return;
      compress(f, 1100, 240000).then(function (d) { imgData = d; prev.src = d; prev.hidden = false; }).catch(function (er) { e.target.value = ''; ferr('image', er.message); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); status('');
      var v = function (n) { return (form.elements[n].value || '').trim(); }, bad = 0;
      var rules = { title: [3, 'Sarlavha kamida 3 belgi'], summary: [10, 'Qisqa tavsif kamida 10 belgi'], author: [2, 'Ismingizni yozing'], contact: [5, 'Telefon yoki Telegram yozing'] };
      Object.keys(rules).forEach(function (k) { var m = v(k).length < rules[k][0] ? rules[k][1] : ''; ferr(k, m); if (m) bad++; });
      if (!v('category')) { ferr('category', 'Bo‘limni tanlang'); bad++; } else ferr('category', '');
      if (!form.elements.consent.checked) { ferr('consent', 'Rozilik kerak'); bad++; } else ferr('consent', '');
      ['repo_url', 'demo_url'].forEach(function (k) { var m = v(k) && !/^https:\/\//i.test(v(k)) ? 'Havola https:// bilan boshlansin' : ''; ferr(k, m); if (m) bad++; });
      if (bad) { status('err', 'Iltimos, belgilangan maydonlarni to‘g‘rilang.'); var f = form.querySelector('.field.bad input, .field.bad select, .field.bad textarea'); if (f) f.focus(); return; }
      var btn = $('button[type=submit]', form); btn.disabled = true; status('info', 'Yuborilmoqda…');
      var body = { title: v('title'), summary: v('summary'), description: v('description'), category: v('category'), author: v('author'), author_class: v('author_class'), contact: v('contact'), tech: v('tech'), repo_url: v('repo_url'), demo_url: v('demo_url'), video: v('video'), image: imgData, consent: true, website: v('website') };
      api('/api/projects/submit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function () {
        form.hidden = true; var ok = $('#prOk'); ok.hidden = false; ok.focus();
      }).catch(function (er) {
        btn.disabled = false;
        if (er.data && er.data.fields) { var map = { video: 'YouTube havolasi noto‘g‘ri', repo_url: 'https:// havola kerak', demo_url: 'https:// havola kerak', image: 'Rasm mos emas' }; Object.keys(er.data.fields).forEach(function (k) { ferr(k, map[k] || 'To‘g‘ri to‘ldiring'); }); status('err', 'Ba’zi maydonlar noto‘g‘ri to‘ldirilgan.'); }
        else if (er.message === 'rate') status('err', 'Juda ko‘p urinish. Bir necha daqiqadan keyin qayta yuboring.');
        else status('err', errText(er));
      });
    });
  }
  document.addEventListener('DOMContentLoaded', function () { if ($('#prGrid')) initList(); if ($('#prDetail')) initDetail(); if ($('#prForm')) initSubmit(); });
})();
