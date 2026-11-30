/* AI School — admin panelda qo'shilgan xizmatlarni saytga chiqarish.
 * Manba: GET /api/services (faqat "Faol" belgilangan xizmatlar, admin paneldagi tartib bo'yicha).
 * - services.html: har bir yangi xizmat uchun karta (tavsif, narx, "Buyurtma berish") va buyurtma formasidagi ro'yxatga qo'shiladi.
 * - index.html: "Xizmatlar" qisqa ro'yxatiga qo'shiladi.
 * Saytda allaqachon bor xizmat (nomi bir xil) takrorlanmaydi; admin panelda narx yozilgan bo'lsa, o'sha narx ko'rsatiladi.
 * Barcha matn textContent bilan qo'yiladi (XSS yo'q). */
(function () {
  'use strict';
  var doc = document;
  function base() { var c = window.AIS_CONFIG || {}; return (c.apiUrl || 'https://ai-school-forms.ergashevm0624.workers.dev/api/lead').replace(/\/api\/lead\/?$/, ''); }
  function el(t, c, x, a) { var e = doc.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; if (a) for (var k in a) e.setAttribute(k, a[k]); return e; }
  function norm(s) { return String(s || '').toLowerCase().replace(/[‘’ʻʼ'`]/g, '').replace(/[^a-z0-9а-яё]+/gi, ' ').trim(); }
  function L() { var l = doc.documentElement.lang; return l === 'ru' || l === 'en' ? l : 'uz'; }
  var TX = {
    uz: { inc: 'Nimalar kiradi', price: 'Narx:', more: 'Batafsil ma’lumot va narx', order: 'Buyurtma berish', agreed: 'Kelishilgan holda' },
    ru: { inc: 'Что входит', price: 'Цена:', more: 'Подробнее и цена', order: 'Заказать', agreed: 'По договорённости' },
    en: { inc: 'What’s included', price: 'Price:', more: 'Details and price', order: 'Order', agreed: 'By agreement' }
  };
  var ICON = '<svg class="ico " viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 16.8l-6.2 4.5 2.4-7.4L2 9.4h7.6z"/></svg>';
  var CART = '<svg class="ico " viewBox="0 0 24 24" aria-hidden="true"><path d="M22 2 11 13"/><path d="M22 2 15 22l-4-9-9-4 20-7z"/></svg>';

  /* Tavsifni bo'laklash: 1-qator — qisqa matn; "-", "•" bilan boshlangan qatorlar — "Nimalar kiradi"; #teglar — alohida. */
  function parse(desc) {
    var lines = String(desc || '').split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean), lead = [], items = [], tags = [];
    lines.forEach(function (ln) {
      if (/^#/.test(ln)) { ln.split(/\s+/).forEach(function (t) { if (/^#\S/.test(t)) tags.push(t.replace(/_/g, ' ')); }); return; }
      if (/^[-•*–]\s*/.test(ln)) { items.push(ln.replace(/^[-•*–]\s*/, '')); return; }
      lead.push(ln);
    });
    return { lead: lead.join(' '), items: items, tags: tags };
  }

  function card(s, i) {
    var p = parse(s.description), t = TX[L()], id = 'svc-db' + s.id;
    var a = el('article', 'card svc svc-db', null, { id: id });
    var ic = el('span', 'cicon'); ic.innerHTML = ICON; a.appendChild(ic);
    a.appendChild(el('h3', null, s.title));
    if (p.lead) a.appendChild(el('p', null, p.lead));
    if (p.tags.length) { var tg = el('p', 'svc-tags'); p.tags.forEach(function (x) { tg.appendChild(el('span', null, x)); }); a.appendChild(tg); }
    var more = el('div', 'svc-more', null, { id: id + '-more' }); more.hidden = true;
    if (p.items.length) { more.appendChild(el('h4', null, t.inc)); var ul = el('ul', 'checks'); p.items.forEach(function (x) { ul.appendChild(el('li', null, x)); }); more.appendChild(ul); }
    var pr = el('p', 'svc-price'); pr.appendChild(el('span', null, t.price + ' ')); pr.appendChild(el('strong', null, s.price || t.agreed)); more.appendChild(pr);
    a.appendChild(more);
    var act = el('div', 'svc-actions');
    var mb = el('button', 'btn small line', null, { type: 'button', 'data-more': '', 'aria-expanded': 'false', 'aria-controls': id + '-more' }); mb.appendChild(el('span', 'bl', t.more)); act.appendChild(mb);
    var ob = el('a', 'btn small', null, { href: '#dev', 'data-order': 'db' + s.id }); ob.innerHTML = CART; ob.appendChild(el('span', null, t.order)); act.appendChild(ob);
    a.appendChild(act);
    return a;
  }

  function run() {
    var grid = doc.querySelector('.svc-grid'), chips = doc.querySelector('.svc-chips');
    if (!grid && !chips) return;
    fetch(base() + '/api/services', { mode: 'cors', credentials: 'omit' }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok || !Array.isArray(j.items) || !j.items.length) return;
      var CAT = window.AIS_CATALOG = window.AIS_CATALOG || { courses: [], times: [], services: [] };
      var known = {}; (CAT.services || []).forEach(function (x) { known[norm(x.uz)] = x; });
      var added = [];
      j.items.forEach(function (s) {
        var hit = known[norm(s.title)];
        if (hit) { if (s.price) hit.price = { uz: s.price, ru: s.price, en: s.price }; return; } // saytda bor xizmat: faqat narx yangilanadi
        CAT.services.push({ id: 'db' + s.id, uz: s.title, ru: s.title, en: s.title, price: { uz: s.price || TX.uz.agreed, ru: s.price || TX.ru.agreed, en: s.price || TX.en.agreed } });
        added.push(s);
      });
      if (grid) added.forEach(function (s, i) { grid.appendChild(card(s, i)); });
      if (chips) added.forEach(function (s) {
        var li = el('li', 'svc-db'), a = el('a', null, null, { href: 'services.html#svc-db' + s.id }); a.innerHTML = ICON; a.appendChild(el('span', null, s.title)); li.appendChild(a); chips.appendChild(li);
      });
      if (window.AISForms) window.AISForms.refresh();
      if (location.hash && /^#svc-db\d+$/.test(location.hash)) { var tg = doc.querySelector(location.hash); if (tg) tg.scrollIntoView({ block: 'start' }); }
    }).catch(function () {});
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', run); else run();
})();
