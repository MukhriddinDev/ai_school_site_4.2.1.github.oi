/* AI School — yangiliklar qo'ng'iroqchasi (barcha sahifalarda).
 * - Sarlavhada qo'ng'iroqcha va o'qilmagan yangiliklar soni.
 * - Bosilganda ro'yxat; yangilik ustiga bosilsa to'liq matni oynada ochiladi va "o'qildi" deb belgilanadi.
 * - "Hammasini o'qildi" tugmasi.
 * O'qilganlar shu brauzerda (localStorage) saqlanadi. Barcha matn textContent bilan qo'yiladi (XSS yo'q). */
(function () {
  'use strict';
  if (window.AISBell) return;
  var doc = document, root = doc.documentElement;
  // Server manzili config.js dan olinadi (u bell.js dan keyin yuklansa ham ishlaydi).
  function base() { var c = window.AIS_CONFIG || {}; return (c.apiUrl || 'https://ai-school-forms.ergashevm0624.workers.dev/api/lead').replace(/\/api\/lead\/?$/, ''); }
  var ME = doc.currentScript && doc.currentScript.src, ASSETS = ME ? ME.replace(/js\/bell\.js(\?.*)?$/, '') : 'assets/';
  var KEY = 'ais_news_read', items = null, loading = null, btns = [], panel = null, modal = null, lastFocus = null;

  var TXT = {
    uz: { title: 'Yangiliklar', bell: 'Yangiliklar', unread: 'ta o‘qilmagan', none: 'Hozircha yangiliklar yo‘q.', fail: 'Yangiliklarni yuklab bo‘lmadi.', readAll: 'Hammasini o‘qildi', allRead: 'Hammasi o‘qilgan', all: 'Barcha yangiliklar', close: 'Yopish', isNew: 'Yangi', loading: 'Yuklanmoqda…', notFound: 'Yangilik topilmadi.', marked: 'Hammasi o‘qilgan deb belgilandi' },
    ru: { title: 'Новости', bell: 'Новости', unread: 'непрочитанных', none: 'Пока новостей нет.', fail: 'Не удалось загрузить новости.', readAll: 'Прочитать все', allRead: 'Все прочитаны', all: 'Все новости', close: 'Закрыть', isNew: 'Новое', loading: 'Загрузка…', notFound: 'Новость не найдена.', marked: 'Все отмечены как прочитанные' },
    en: { title: 'News', bell: 'News', unread: 'unread', none: 'No news yet.', fail: 'Could not load news.', readAll: 'Mark all as read', allRead: 'All read', all: 'All news', close: 'Close', isNew: 'New', loading: 'Loading…', notFound: 'News item not found.', marked: 'All marked as read' }
  };
  function L() { var l = (root.lang || 'uz').slice(0, 2); return TXT[l] ? l : 'uz'; }
  function t(k) { return TXT[L()][k]; }
  function el(tag, c, x, a) { var e = doc.createElement(tag); if (c) e.className = c; if (x != null) e.textContent = x; if (a) for (var k in a) e.setAttribute(k, a[k]); return e; }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  function readSet() { try { var a = JSON.parse(store(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function isRead(id) { return readSet().indexOf(Number(id)) >= 0; }
  function saveRead(a) { store(KEY, JSON.stringify(a.slice(-400))); }
  function markRead(id) { id = Number(id); var a = readSet(); if (a.indexOf(id) < 0) { a.push(id); saveRead(a); } refresh(); fire(); }
  function markAll() { var a = readSet(); (items || []).forEach(function (n) { if (a.indexOf(n.id) < 0) a.push(n.id); }); saveRead(a); refresh(); fire(); }
  function fire() { try { doc.dispatchEvent(new CustomEvent('ais:newsread')); } catch (e) {} }
  function unread() { var a = readSet(); return (items || []).filter(function (n) { return a.indexOf(n.id) < 0; }).length; }
  var UZM = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
  function fmt(s) { try { var d = new Date(String(s).replace(' ', 'T') + 'Z'); if (isNaN(d)) return ''; if (L() === 'uz') return d.getDate() + '-' + UZM[d.getMonth()] + ', ' + d.getFullYear(); return d.toLocaleDateString(L() === 'ru' ? 'ru-RU' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' }); } catch (e) { return ''; } }
  function get(p) { return fetch(base() + p, { mode: 'cors', credentials: 'omit' }).then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || 'http'); return j; }); }); }
  function load(force) {
    if (items && !force) return Promise.resolve(items);
    if (loading) return loading;
    loading = get('/api/news').then(function (j) { items = (j.items || []).map(function (n) { n.id = Number(n.id); return n; }); return items; }).catch(function (e) { items = null; throw e; }).then(function (x) { loading = null; refresh(); return x; }, function (e) { loading = null; refresh(); throw e; });
    return loading;
  }

  /* ---------- qo'ng'iroqcha tugmasi ---------- */
  var ICON = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';
  function button(cls) {
    var b = el('button', 'bell-btn ' + (cls || ''), null, { type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' });
    b.innerHTML = ICON; var c = el('span', 'bell-n'); c.hidden = true; b.appendChild(c);
    b.addEventListener('click', function (e) { e.stopPropagation(); if (panel && panel._btn === b) closePanel(); else openPanel(b); });
    btns.push(b); refresh(); load().catch(function () {}); return b;
  }
  function refresh() {
    var n = unread();
    btns = btns.filter(function (b) { return b.isConnected || !b.parentNode; });
    btns.forEach(function (b) {
      var c = b.querySelector('.bell-n'); c.textContent = n > 99 ? '99+' : String(n); c.hidden = !n; b.classList.toggle('has', n > 0);
      var lab = t('bell') + (n ? ': ' + n + ' ' + t('unread') : ''); b.setAttribute('aria-label', lab); b.title = lab;
    });
    if (panel) renderList();
  }

  /* ---------- ro'yxat paneli ---------- */
  function openPanel(b) {
    closePanel(); lastFocus = b;
    panel = el('div', 'bell-panel', null, { role: 'dialog', 'aria-label': t('title') }); panel._btn = b; b.setAttribute('aria-expanded', 'true');
    var hd = el('div', 'bell-hd'); hd.appendChild(el('strong', null, t('title')));
    var ra = el('button', 'bell-readall', t('readAll'), { type: 'button' }); ra.addEventListener('click', function (e) { e.stopPropagation(); markAll(); }); hd.appendChild(ra);
    var x = el('button', 'bell-x', '×', { type: 'button', 'aria-label': t('close') }); x.addEventListener('click', closePanel); hd.appendChild(x);
    panel.appendChild(hd); panel._ra = ra;
    var list = el('div', 'bell-list'); panel.appendChild(list); panel._list = list;
    var ft = el('a', 'bell-all', t('all') + ' →', { href: ASSETS.replace(/assets\/$/, '') + 'news.html' }); panel.appendChild(ft);
    panel.addEventListener('click', function (e) { e.stopPropagation(); });
    doc.body.appendChild(panel); place(); renderList();
    if (!items) { list.textContent = ''; list.appendChild(el('p', 'bell-empty', t('loading'))); load().catch(function () { if (panel) { list.textContent = ''; list.appendChild(el('p', 'bell-empty', t('fail'))); } }); }
    setTimeout(function () { var f = panel && panel.querySelector('.bell-item, .bell-readall'); if (f) f.focus(); }, 30);
  }
  function place() {
    if (!panel) return; var b = panel._btn, r = b.getBoundingClientRect(), w = Math.min(380, window.innerWidth - 16);
    if (window.innerWidth <= 600) { panel.classList.add('sheet'); panel.style.cssText = ''; return; }
    panel.classList.remove('sheet');
    panel.style.width = w + 'px'; panel.style.top = (r.bottom + 10) + 'px';
    panel.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.right - w)) + 'px';
  }
  function closePanel() { if (!panel) return; panel._btn.setAttribute('aria-expanded', 'false'); panel.remove(); panel = null; }
  function renderList() {
    var list = panel._list, a = readSet(); list.textContent = '';
    panel._ra.disabled = !unread(); panel._ra.textContent = unread() ? t('readAll') + ' (' + unread() + ')' : t('allRead');
    if (!items) return;
    if (!items.length) { list.appendChild(el('p', 'bell-empty', t('none'))); return; }
    items.forEach(function (n) {
      var u = a.indexOf(n.id) < 0, it = el('button', 'bell-item' + (u ? ' unread' : ''), null, { type: 'button' });
      var top = el('span', 'bell-top'); if (u) top.appendChild(el('span', 'bell-dot', null, { 'aria-label': t('isNew') })); top.appendChild(el('span', 'bell-t', n.title)); it.appendChild(top);
      it.appendChild(el('span', 'bell-d', fmt(n.created_at))); if (n.excerpt) it.appendChild(el('span', 'bell-e', n.excerpt));
      it.addEventListener('click', function () { open(n.id); }); list.appendChild(it);
    });
  }

  /* ---------- to'liq yangilik oynasi ---------- */
  function open(id) {
    id = Number(id); closePanel(); closeModal(); if (!lastFocus) lastFocus = doc.activeElement;
    var ov = el('div', 'bell-ov'), m = el('div', 'bell-modal', null, { role: 'dialog', 'aria-modal': 'true', 'aria-label': t('title'), tabindex: '-1' });
    var x = el('button', 'bell-x big', '×', { type: 'button', 'aria-label': t('close') }); x.addEventListener('click', closeModal); m.appendChild(x);
    var body = el('div', 'bell-body'); body.appendChild(el('p', 'bell-empty', t('loading'))); m.appendChild(body);
    ov.appendChild(m); ov.addEventListener('mousedown', function (e) { if (e.target === ov) closeModal(); });
    doc.body.appendChild(ov); modal = ov; root.classList.add('bell-lock'); m.focus();
    get('/api/news/' + id).then(function (j) {
      var n = j.item; body.textContent = '';
      body.appendChild(el('span', 'bell-d', fmt(n.created_at))); var h = el('h2', null, n.title); body.appendChild(h); m.setAttribute('aria-label', n.title);
      if (n.has_image) { var im = el('img', 'bell-img', null, { alt: n.title, loading: 'lazy' }); im.src = base() + '/api/news/' + n.id + '/image'; im.addEventListener('error', function () { im.remove(); }); body.appendChild(im); }
      body.appendChild(el('div', 'bell-full', n.body));
      markRead(id);
    }).catch(function () { body.textContent = ''; body.appendChild(el('p', 'bell-empty', t('notFound'))); });
  }
  function closeModal() { if (!modal) return; modal.remove(); modal = null; root.classList.remove('bell-lock'); if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} } lastFocus = null; }

  doc.addEventListener('click', function () { closePanel(); });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (modal) closeModal(); else if (panel) { var b = panel._btn; closePanel(); b.focus(); } } });
  window.addEventListener('resize', place); window.addEventListener('scroll', function () { if (panel && !panel.classList.contains('sheet')) place(); }, { passive: true });
  doc.addEventListener('ais:lang', function () { refresh(); });
  window.addEventListener('storage', function (e) { if (e.key === KEY) refresh(); });

  /* ---------- uslublar va avtomatik joylash ---------- */
  if (!doc.querySelector('link[data-bell]')) { var lk = el('link', null, null, { rel: 'stylesheet', href: ASSETS + 'css/bell.css', 'data-bell': '1' }); doc.head.appendChild(lk); }
  function auto() {
    var ctrl = doc.querySelector('.site-header .ctrl'); if (!ctrl || ctrl.querySelector('.bell-btn')) return;
    var b = button('icon-btn'), th = ctrl.querySelector('#themeBtn'); ctrl.insertBefore(b, th || ctrl.firstChild);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', auto); else auto();

  window.AISBell = { button: button, open: open, markRead: markRead, markAll: markAll, isRead: isRead, load: load, unread: unread, items: function () { return items || []; }, t: t, fmt: fmt };
})();
