/* Loyiha yuborish sahifasi: chip, hisoblagich, jonli ko'rinish, drag&drop (projects.js ustiga qo'shimcha) */
(function () {
  'use strict';
  function $(s, r) { return (r || document).querySelector(s); }
  function init() {
    var form = $('#prForm'); if (!form) return;
    var els = form.elements, sel = els.category;
    // 1) Bo'lim chiplari
    if (sel) {
      var fld = sel.closest('.field'), box = document.createElement('div'); box.className = 'cat-chips'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Bo‘lim');
      [].forEach.call(sel.options, function (o) {
        if (!o.value && !o.text.trim()) return; if (o.value === '' ) return;
        var b = document.createElement('button'); b.type = 'button'; b.className = 'cat-chip'; b.textContent = o.value || o.text; b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', function () { sel.value = o.value || o.text; sel.dispatchEvent(new Event('change', { bubbles: true })); });
        box.appendChild(b);
      });
      fld.classList.add('js-chips'); sel.parentNode.insertBefore(box, sel);
      sel.addEventListener('change', function () { [].forEach.call(box.children, function (b) { b.setAttribute('aria-pressed', String(b.textContent === sel.value)); }); });
    }
    // 2) Belgi hisoblagichlari
    ['title', 'summary', 'description'].forEach(function (n) {
      var f = els[n]; if (!f) return; var c = document.createElement('span'); c.className = 'cnt'; c.setAttribute('aria-hidden', 'true'); f.parentNode.insertBefore(c, f.nextSibling);
      var max = +f.getAttribute('maxlength') || 0;
      function u() { c.textContent = f.value.length + ' / ' + max; c.classList.toggle('warn', max && f.value.length > max * 0.92); }
      f.addEventListener('input', u); u();
    });
    // 3) Jonli ko'rinish
    var T = { tag: $('#pvTag'), title: $('#pvTitle'), sum: $('#pvSum'), tech: $('#pvTech'), author: $('#pvAuthor'), av: $('#pvAv'), letter: $('#pvLetter'), img: $('#pvImg') };
    function ini(s) { s = String(s || '').trim(); return s ? s.charAt(0).toUpperCase() : '?'; }
    function live() {
      T.tag.textContent = (sel && sel.value) || 'Bo‘lim';
      T.title.textContent = els.title.value.trim() || 'Loyiha nomi';
      T.sum.textContent = els.summary.value.trim() || 'Qisqa tavsif shu yerda ko‘rinadi.';
      T.author.textContent = els.author.value.trim() || 'Muallif';
      T.av.textContent = ini(els.author.value); T.letter.textContent = ini(els.title.value);
      T.tech.textContent = ''; String(els.tech.value || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 6).forEach(function (t) { var s = document.createElement('span'); s.textContent = t; T.tech.appendChild(s); });
      progress();
    }
    // 4) Anketa to'lish foizi (majburiy 6 ta)
    var pb = $('#ppBar'), pt = $('#ppText');
    function progress() {
      var n = 0; ['title', 'summary', 'category', 'author', 'contact'].forEach(function (k) { if (els[k] && String(els[k].value).trim()) n++; }); if (els.consent && els.consent.checked) n++;
      pt.textContent = n + ' / 6'; pb.style.width = Math.round(n / 6 * 100) + '%';
    }
    form.addEventListener('input', live); form.addEventListener('change', live); live();
    // 5) Rasm: drag&drop + preview
    var drop = $('#prDrop'), inp = $('#prImg'), prev = $('#prPrev');
    ['dragenter', 'dragover'].forEach(function (ev) { drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { drop.addEventListener(ev, function () { drop.classList.remove('over'); }); });
    drop.addEventListener('drop', function (e) { e.preventDefault(); var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (!f) return; try { var dt = new DataTransfer(); dt.items.add(f); inp.files = dt.files; inp.dispatchEvent(new Event('change', { bubbles: true })); } catch (x) { } });
    function syncImg() { var on = !prev.hidden && !!prev.getAttribute('src'); drop.classList.toggle('has', on); if (on) { T.img.src = prev.src; T.img.hidden = false; } else { T.img.hidden = true; T.img.removeAttribute('src'); } }
    new MutationObserver(syncImg).observe(prev, { attributes: true, attributeFilter: ['src', 'hidden'] }); syncImg();
    // 6) Muvaffaqiyatdan so'ng yon panelni yashirish
    new MutationObserver(function () { $('#psubSide').hidden = form.hidden; var pr = $('.psub-progress'); if (pr) pr.hidden = form.hidden; }).observe(form, { attributes: true, attributeFilter: ['hidden'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
