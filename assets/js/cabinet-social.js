/* Kabinet: chat (guruh va shaxsiy), xabarlar polling orqali yangilanadi. */
(function () {
  'use strict';
  var C = window.CAB; if (!C) return;
  var el = C.el, api = C.api, toast = C.toast, errMsg = C.errMsg;
  var EMO = ['👍', '❤️', '😂', '🎉', '🔥', '👏'];
  function hm(s) { return C.hmLocal(s); }
  function dmy(s) { return C.fmtDate(C.ymdLocal(s)); }
  C.views.chat = function () {
    var h = C.holderFor(C.S.user.role === 'parent' ? 'Ustoz bilan chat' : 'Chat'); h.textContent = '';
    var wrap = el('div', 'chat'), list = el('div', 'rooms'), pane = el('div', 'pane'); wrap.appendChild(list); wrap.appendChild(pane); h.appendChild(wrap);
    var cur = null, last = 0, timer = null, tick = 0, replyTo = null, mods = false, items = [];
    function alive() { return document.body.contains(wrap); }
    function stop() { clearInterval(timer); timer = null; }
    function showPane(on) { wrap.classList.toggle('open', on); }
    function loadRooms() {
      api('GET', 'me/chat/rooms').then(function (j) {
        list.textContent = '';
        function item(name, sub, room, unread) { var b = el('button', 'room' + (cur && cur.room === room ? ' on' : ''), null, { type: 'button' }); var t = el('span', 'rn', name); if (sub) t.appendChild(el('small', null, sub)); b.appendChild(t); if (unread) b.appendChild(el('span', 'cnt', String(unread))); b.addEventListener('click', function () { openRoom({ room: room, name: name }); }); list.appendChild(b); }
        if (j.groups.length) list.appendChild(el('div', 'rh', 'Guruhlar')); j.groups.forEach(function (g) { item(g.name, 'Guruh chati', g.room, g.unread); });
        if (j.contacts.length) list.appendChild(el('div', 'rh', C.S.user.role === 'parent' ? 'O‘qituvchilar' : 'Shaxsiy xabarlar')); j.contacts.forEach(function (x) { item(x.full_name, { teacher: 'O‘qituvchi', student: 'O‘quvchi', parent: 'Ota-ona' }[x.role], x.room, x.unread); });
        if (!j.groups.length && !j.contacts.length) list.appendChild(el('p', 'empty', 'Suhbatdoshlar yo‘q. Guruhga biriktirilgandan keyin chat ochiladi.'));
        C.badge();
      }).catch(function (e) { list.textContent = ''; list.appendChild(el('p', 'empty', errMsg(e))); });
    }
    function openRoom(r) {
      cur = r; last = 0; items = []; replyTo = null; stop(); pane.textContent = '';
      var hd = el('div', 'ch'), bk = el('button', 'btn sm back', '‹ Orqaga', { type: 'button' }); bk.addEventListener('click', function () { stop(); cur = null; showPane(false); loadRooms(); }); hd.appendChild(bk); hd.appendChild(el('b', null, r.name)); pane.appendChild(hd);
      var box = el('div', 'msgs'), rep = el('div', 'replying'); rep.hidden = true; var form = el('form', 'compose'), ta = el('textarea', null, null, { rows: '1', maxlength: '1000', placeholder: 'Xabar yozing…', 'aria-label': 'Xabar' }), fl = el('input', null, null, { type: 'file', accept: 'image/jpeg,image/png,image/webp', 'aria-label': 'Rasm' }), at = el('button', 'btn sm', '📎', { type: 'button', 'aria-label': 'Rasm biriktirish' }), go = el('button', 'btn pri', 'Yuborish', { type: 'submit' }), q = null;
      fl.hidden = true; var imgData = null, pv = el('span', 'hint'); at.addEventListener('click', function () { fl.click(); });
      fl.addEventListener('change', function () { var f = fl.files[0]; if (!f) return; C.compress(f, 900, 240000).then(function (d) { imgData = d; pv.textContent = 'Rasm biriktirildi ✓'; }).catch(function (er) { fl.value = ''; toast(er.message, 'err'); }); });
      form.appendChild(ta); form.appendChild(at); form.appendChild(fl);
      if (C.S.user.role === 'student') { var ql = el('label', 'qchk'), qi = el('input', null, null, { type: 'checkbox' }); ql.appendChild(qi); ql.appendChild(document.createTextNode(' Savol')); form.appendChild(ql); q = qi; }
      form.appendChild(go); pane.appendChild(box); pane.appendChild(rep); pane.appendChild(pv); pane.appendChild(form); showPane(true);
      function setReply(m) { replyTo = m; rep.hidden = !m; rep.textContent = ''; if (m) { rep.appendChild(el('span', null, '↪ ' + m.sender + ': ' + (m.body || '').slice(0, 60))); var x = el('button', 'btn sm', '×', { type: 'button', 'aria-label': 'Bekor qilish' }); x.addEventListener('click', function () { setReply(null); }); rep.appendChild(x); } }
      function render(scroll) {
        var atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 80; box.textContent = ''; var day = '';
        if (!items.length) box.appendChild(el('p', 'empty', 'Hali xabarlar yo‘q. Birinchi bo‘lib yozing!'));
        items.forEach(function (m) {
          var d = dmy(m.created_at); if (d !== day) { day = d; box.appendChild(el('div', 'dsep', d)); }
          var mine = m.sender_id === meId, b = el('div', 'msg' + (mine ? ' mine' : '') + (m.deleted ? ' del' : ''));
          if (!mine) b.appendChild(el('div', 'who1', m.sender + (m.sender_role === 'teacher' ? ' · ustoz' : '')));
          if (m.reply_to && m.reply_sender) b.appendChild(el('div', 'quote', m.reply_sender + ': ' + (m.reply_body || '…')));
          if (m.deleted) b.appendChild(el('i', null, 'Xabar o‘chirildi')); else {
            if (m.is_question) b.appendChild(el('span', 'badge pending', 'Savol'));
            if (m.body) b.appendChild(el('div', 'tx', m.body));
            if (m.image) { var im = el('img', 'mi', null, { alt: 'Rasm', loading: 'lazy' }); im.src = m.image; b.appendChild(im); }
          }
          var meta = el('div', 'mt', hm(m.created_at) + (m.edited && !m.deleted ? ' · tahrirlangan' : '')); b.appendChild(meta);
          if (m.reactions && m.reactions.length) { var rx = el('div', 'rx'); m.reactions.forEach(function (r) { var x = el('button', 'btn sm' + (r.mine ? ' pri' : ''), r.emoji + ' ' + r.n, { type: 'button' }); x.addEventListener('click', function () { react(m, r.emoji); }); rx.appendChild(x); }); b.appendChild(rx); }
          if (!m.deleted) {
            var ac = el('div', 'acts'); function act(l, fn, cls) { var x = el('button', 'btn sm' + (cls ? ' ' + cls : ''), l, { type: 'button' }); x.addEventListener('click', fn); ac.appendChild(x); }
            act('↪', function () { setReply(m); ta.focus(); });
            EMO.forEach(function (e) { act(e, function () { react(m, e); }); });
            if (mine) act('✎', function () { var nt = window.prompt('Xabarni tahrirlash', m.body); if (nt == null || !nt.trim()) return; api('PUT', 'me/chat/msg/' + m.id, { body: nt }).then(function () { full(); }).catch(function (e) { toast(errMsg(e), 'err'); }); });
            if (mine || mods) act('🗑', function () { if (!window.confirm('Xabarni o‘chirasizmi?')) return; api('DELETE', 'me/chat/msg/' + m.id).then(function () { full(); }).catch(function (e) { toast(errMsg(e), 'err'); }); }, 'dng');
            if (!mine) act('⚑', function () { var rs = window.prompt('Shikoyat sababi (ixtiyoriy)', ''); if (rs === null) return; api('POST', 'me/chat/msg/' + m.id + '/report', { reason: rs }).then(function () { toast('Shikoyat yuborildi', 'ok'); }).catch(function (e) { toast(errMsg(e), 'err'); }); }, 'dng');
            b.appendChild(ac);
          }
          box.appendChild(b);
        });
        if (scroll || atEnd) box.scrollTop = box.scrollHeight;
      }
      function react(m, e) { api('POST', 'me/chat/msg/' + m.id + '/react', { emoji: e }).then(function () { full(); }).catch(function (x) { toast(errMsg(x), 'err'); }); }
      function full() { return api('GET', 'me/chat/' + r.room).then(function (j) { if (!cur || cur.room !== r.room) return; meId = j.me; mods = j.moderator; items = j.items; last = items.length ? items[items.length - 1].id : 0; render(true); C.badge(); }).catch(function (e) { box.textContent = ''; box.appendChild(el('p', 'empty', errMsg(e))); }); }
      function poll() {
        if (!alive() || !cur || cur.room !== r.room) { stop(); return; } tick++;
        if (tick % 6 === 0) { full(); return; }
        api('GET', 'me/chat/' + r.room + '?after=' + last).then(function (j) { if (!cur || cur.room !== r.room || !j.items.length) return; j.items.forEach(function (m) { items.push(m); }); last = j.items[j.items.length - 1].id; render(false); C.badge(); }).catch(function () {});
      }
      ta.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit ? form.requestSubmit() : go.click(); } });
      form.addEventListener('submit', function (e) { e.preventDefault(); var t = ta.value.trim(); if (!t && !imgData) return; go.disabled = true;
        var b = { body: t }; if (imgData) b.image = imgData; if (replyTo) b.reply_to = replyTo.id; if (q && q.checked) b.is_question = true;
        api('POST', 'me/chat/' + r.room, b).then(function () { ta.value = ''; imgData = null; fl.value = ''; pv.textContent = ''; if (q) q.checked = false; setReply(null); go.disabled = false; full(); }).catch(function (x) { go.disabled = false; toast(x.code === 'rate' ? 'Juda tez yozyapsiz, biroz kuting.' : errMsg(x), 'err'); }); });
      full().then(function () { loadRooms(); }); timer = setInterval(poll, 5000);
    }
    var meId = C.S.user.id; loadRooms();
  };
})();
