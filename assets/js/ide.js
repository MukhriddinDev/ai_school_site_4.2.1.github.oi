/* AI SCHOOL PYTHON IDE — asosiy interfeys (Monaco + Pyodide Web Worker).
   Barcha matnlar o'zbek tilida. Foydalanuvchi fayllari faqat shu brauzerning localStorage'ida saqlanadi. */
(function () {
  'use strict';
  var D = window.IDE_DATA || {}, CFG = window.AIS_CONFIG || {};
  var CDN = window.IDE_CDN || { monaco: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.2/min', pyodide: 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/' };
  var doc = document;

  /* ---------------- yordamchilar ---------------- */
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function el(tag, cls, text, attrs) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }
  function ls(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); return true; } catch (e) { return null; }
  }
  function jget(k, d) { try { var s = ls(k); return s ? JSON.parse(s) : d; } catch (e) { return d; } }
  var ICONS = {
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    filePlus: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M12 12v6M9 15h6"/>',
    folderPlus: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 11v5M9.5 13.5h5"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
    play: '<polygon points="6 4 20 12 6 20 6 4"/>',
    playSel: '<polygon points="4 4 14 10 4 16 4 4"/><path d="M4 20h16M17 8l4 3-4 3"/>',
    stop: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
    restart: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
    clear: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    expand: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    format: '<path d="M4 6h16M4 12h10M4 18h14"/>',
    book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    bot: '<rect x="3" y="8" width="18" height="12" rx="3"/><path d="M12 8V4M8 13h.01M16 13h.01M9 17h6"/><circle cx="12" cy="3" r="1"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    chev: '<path d="M9 6l6 6-6 6"/>',
    panels: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M9 14h12"/>',
    open: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v1H3z"/><path d="M3 10h19l-2 8a2 2 0 0 1-2 1.5H5a2 2 0 0 1-2-2z"/>'
  };
  function ico(n, cls) {
    var NS = 'http://www.w3.org/2000/svg', s = doc.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'i ' + (cls || ''));
    s.innerHTML = ICONS[n] || '';
    return s;
  }
  function fillIcons(root) { $$('[data-ico]', root).forEach(function (h) { if (!h.firstChild || h.firstChild.nodeName !== 'svg') h.insertBefore(ico(h.getAttribute('data-ico')), h.firstChild); }); }

  var toastT = null;
  function toast(msg, kind) {
    var t = $('#ideToast'); if (!t) return;
    t.textContent = msg; t.className = 'toast show ' + (kind || '');
    clearTimeout(toastT); toastT = setTimeout(function () { t.className = 'toast'; }, 2800);
  }

  /* ---------------- sozlamalar ---------------- */
  var DEF = { fontSize: 15, tabSize: 4, theme: 'dark', wrap: false, minimap: true, timeout: 30, showTime: true, clearPlots: true, showFuncs: false };
  var ST = Object.assign({}, DEF, jget('ais_ide_settings', {}));
  function saveSettings() { ls('ais_ide_settings', JSON.stringify(ST)); }

  /* ---------------- modal ---------------- */
  function modal(opts) {
    var wrap = el('div', 'modal-wrap'), box = el('div', 'modal', null, { role: 'dialog', 'aria-modal': 'true', 'aria-label': opts.title || '' });
    var h = el('div', 'modal-h'); h.appendChild(el('strong', null, opts.title || ''));
    var cx = el('button', 'ibtn', null, { type: 'button', 'aria-label': 'Yopish' }); cx.appendChild(ico('x')); h.appendChild(cx);
    var body = el('div', 'modal-b'); if (opts.body) body.appendChild(opts.body);
    var foot = el('div', 'modal-f');
    function close(v) { doc.removeEventListener('keydown', onKey, true); wrap.remove(); if (opts.onClose) opts.onClose(v); }
    function onKey(e) { if (e.key === 'Escape') { e.stopPropagation(); close(null); } }
    (opts.buttons || []).forEach(function (b) {
      var bt = el('button', 'tbtn ' + (b.cls || ''), b.text, { type: 'button' });
      bt.addEventListener('click', function () { if (b.action) { var r = b.action(); if (r === false) return; close(r); } else close(b.value); });
      foot.appendChild(bt);
    });
    cx.addEventListener('click', function () { close(null); });
    wrap.addEventListener('mousedown', function (e) { if (e.target === wrap) close(null); });
    box.appendChild(h); box.appendChild(body); if ((opts.buttons || []).length) box.appendChild(foot);
    wrap.appendChild(box); $('#ide').appendChild(wrap);
    doc.addEventListener('keydown', onKey, true);
    return { close: close, box: box, body: body };
  }
  function askText(title, def, label) {
    return new Promise(function (res) {
      var b = el('div', 'fld'); if (label) b.appendChild(el('label', null, label));
      var inp = el('input', 'tinput', null, { type: 'text', value: def || '', maxlength: '80', spellcheck: 'false' });
      b.appendChild(inp);
      var m = modal({ title: title, body: b, buttons: [{ text: 'Bekor qilish', value: null }, { text: 'OK', cls: 'primary', action: function () { return inp.value.trim() || false; } }], onClose: function (v) { res(v); } });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { var v = inp.value.trim(); if (v) m.close(v); } });
      setTimeout(function () { inp.focus(); inp.select(); }, 30);
    });
  }
  function askConfirm(title, text, okText) {
    return new Promise(function (res) {
      var p = el('p', null, text);
      modal({ title: title, body: p, buttons: [{ text: 'Bekor qilish', value: false }, { text: okText || 'Ha', cls: 'danger', value: true }], onClose: function (v) { res(!!v); } });
    });
  }

  /* ---------------- fayl tizimi (localStorage) ---------------- */
  var FS = { files: {}, dirs: [] };
  var FS_KEY = 'ais_ide_fs_v1';
  function loadFS() {
    var j = jget(FS_KEY, null);
    if (j && j.files && Object.keys(j.files).length) { FS.files = j.files; FS.dirs = j.dirs || []; return; }
    FS.files = JSON.parse(JSON.stringify(D.STARTER_FILES || { 'main.py': '' })); FS.dirs = ['examples', 'mashqlar'];
    persistFS();
  }
  function persistFS() {
    var ok = ls(FS_KEY, JSON.stringify({ files: FS.files, dirs: FS.dirs }));
    if (ok === null) toast('Brauzer xotirasi to‘ldi yoki yopiq: fayllar saqlanmadi', 'err');
  }
  function validPath(p) {
    if (!p || p.length > 120) return false;
    if (/^\/|\.\.|\\|\/\/|[<>:"|?*\u0000-\u001f]/.test(p)) return false;
    return !/(^|\/)\.?$/.test(p);
  }
  function langFor(p) {
    var m = /\.([A-Za-z0-9]+)$/.exec(p), x = m ? m[1].toLowerCase() : '';
    return { py: 'python', json: 'json', md: 'markdown', js: 'javascript', html: 'html', css: 'css', txt: 'plaintext', csv: 'plaintext' }[x] || 'plaintext';
  }
  function allDirs() {
    var set = {};
    FS.dirs.forEach(function (d) { set[d] = 1; });
    Object.keys(FS.files).forEach(function (f) { var parts = f.split('/'); parts.pop(); var cur = ''; parts.forEach(function (p) { cur = cur ? cur + '/' + p : p; set[cur] = 1; }); });
    return Object.keys(set).sort();
  }

  /* ---------------- muharrir (Monaco, zaxira: textarea) ---------------- */
  var Ed = { mode: null, inst: null, monaco: null, models: {}, views: {}, ta: null, ready: false, queue: [], cur: null, changeCb: null, cursorCb: null };
  var tabs = [], active = null, dirty = {}, mon = null;
  var saveT = null, checkT = null, checkId = 0;

  function whenEditor(cb) { if (Ed.ready) cb(); else Ed.queue.push(cb); }
  function edReady(mode) { Ed.mode = mode; Ed.ready = true; var q = Ed.queue; Ed.queue = []; q.forEach(function (f) { f(); }); }

  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = doc.createElement('script'); s.src = src; s.crossOrigin = 'anonymous';
      s.onload = res; s.onerror = function () { rej(new Error('yuklanmadi: ' + src)); };
      doc.head.appendChild(s);
    });
  }
  function setupMonacoThemes(m) {
    m.editor.defineTheme('ais-dark', {
      base: 'vs-dark', inherit: true,
      rules: [
        { token: 'keyword', foreground: 'F4C85C' }, { token: 'string', foreground: '7EE0A8' }, { token: 'comment', foreground: '6F86B8', fontStyle: 'italic' },
        { token: 'number', foreground: '6FD5F7' }, { token: 'type', foreground: '9BB8FF' }, { token: 'delimiter', foreground: 'B7C6E8' }
      ],
      colors: {
        'editor.background': '#0A1736', 'editor.foreground': '#E9EEFB', 'editor.lineHighlightBackground': '#112456', 'editorLineNumber.foreground': '#4C6196',
        'editorLineNumber.activeForeground': '#E3A834', 'editor.selectionBackground': '#24509F88', 'editorCursor.foreground': '#E3A834',
        'editorIndentGuide.background1': '#1B2F66', 'editorGutter.background': '#0A1736', 'minimap.background': '#091330'
      }
    });
    m.editor.defineTheme('ais-light', {
      base: 'vs', inherit: true,
      rules: [{ token: 'keyword', foreground: '0B5FB3', fontStyle: 'bold' }, { token: 'string', foreground: '0F7B4A' }, { token: 'comment', foreground: '6B7C9C', fontStyle: 'italic' }, { token: 'number', foreground: 'B05A00' }],
      colors: { 'editor.background': '#FFFFFF', 'editor.lineHighlightBackground': '#EEF3FF', 'editorCursor.foreground': '#0B5FB3' }
    });
  }
  function guessType(model, name) {
    var txt = model.getValue(), re = new RegExp('^\\s*' + name + '\\s*=\\s*(.*)$', 'm'), m = re.exec(txt);
    if (!m) return null;
    var r = m[1];
    if (/^(f|r|b)?["']/.test(r) || /^(str|input)\(/.test(r)) return 'str';
    if (/^\[|^list\(/.test(r)) return 'list';
    if (/^\{|^dict\(/.test(r)) return 'dict';
    return null;
  }
  function registerPython(m) {
    var K = m.languages.CompletionItemKind, rules = m.languages.CompletionItemInsertTextRule;
    m.languages.registerCompletionItemProvider('python', {
      triggerCharacters: ['.'],
      provideCompletionItems: function (model, pos) {
        var word = model.getWordUntilPosition(pos), range = { startLineNumber: pos.lineNumber, endLineNumber: pos.lineNumber, startColumn: word.startColumn, endColumn: word.endColumn };
        var line = model.getLineContent(pos.lineNumber).slice(0, pos.column - 1);
        var dot = /([A-Za-z_][\w]*)\.\w*$/.exec(line);
        if (dot) {
          var list = (D.MODULES || {})[dot[1]], kind = K.Function;
          if (!list) { var t = guessType(model, dot[1]); list = t && (D.METHODS || {})[t]; kind = K.Method; }
          if (list) return { suggestions: list.map(function (n) { return { label: n, kind: kind, insertText: n, range: range }; }) };
          return { suggestions: [] };
        }
        var sug = [];
        (D.KEYWORDS || []).forEach(function (k) { sug.push({ label: k, kind: K.Keyword, insertText: k, range: range }); });
        (D.BUILTINS || []).forEach(function (k) { sug.push({ label: k, kind: K.Function, insertText: k, range: range }); });
        (D.SNIPPETS || []).forEach(function (s) { sug.push({ label: s[0], kind: K.Snippet, insertText: s[1], insertTextRules: rules.InsertAsSnippet, detail: s[2], documentation: s[2], range: range }); });
        var seen = {}, txt = model.getValue(), re = /(?:def|class)\s+([A-Za-z_]\w*)|^([A-Za-z_]\w*)\s*=/gm, mm;
        while ((mm = re.exec(txt))) { var n = mm[1] || mm[2]; if (n && !seen[n]) { seen[n] = 1; sug.push({ label: n, kind: mm[1] ? K.Function : K.Variable, insertText: n, range: range }); } }
        return { suggestions: sug };
      }
    });
    m.languages.registerDocumentFormattingEditProvider('python', {
      provideDocumentFormattingEdits: function (model) { return [{ range: model.getFullModelRange(), text: formatPython(model.getValue()) }]; }
    });
  }
  function formatPython(t) {
    t = t.replace(/\r\n?/g, '\n').replace(/^\t+/gm, function (s) { return new Array(s.length + 1).join('    '); });
    t = t.split('\n').map(function (l) { return l.replace(/[ \t]+$/, ''); }).join('\n');
    t = t.replace(/\n{4,}/g, '\n\n\n');
    return t.replace(/\s+$/, '') + '\n';
  }
  function monacoOpts() {
    return { fontSize: ST.fontSize, tabSize: ST.tabSize, wordWrap: ST.wrap ? 'on' : 'off', minimap: { enabled: ST.minimap && window.innerWidth > 860 }, theme: ST.theme === 'dark' ? 'ais-dark' : 'ais-light' };
  }
  function initEditor() {
    var host = $('#edHost');
    loadScript(CDN.monaco + '/vs/loader.js').then(function () {
      window.MonacoEnvironment = {
        getWorkerUrl: function () {
          var src = "self.MonacoEnvironment={baseUrl:'" + CDN.monaco + "/'};importScripts('" + CDN.monaco + "/vs/base/worker/workerMain.js');";
          return URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
        }
      };
      window.require.config({ paths: { vs: CDN.monaco + '/vs' } });
      window.require(['vs/editor/editor.main'], function () {
        var m = window.monaco; mon = m; Ed.monaco = m;
        setupMonacoThemes(m); registerPython(m);
        host.textContent = '';
        Ed.inst = m.editor.create(host, Object.assign({
          model: null, automaticLayout: true, insertSpaces: true, scrollBeyondLastLine: false, renderWhitespace: 'selection', glyphMargin: true,
          bracketPairColorization: { enabled: true }, autoClosingBrackets: 'always', autoClosingQuotes: 'always', autoSurround: 'languageDefined',
          fontFamily: "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", fontLigatures: false, smoothScrolling: true,
          cursorSmoothCaretAnimation: 'on', padding: { top: 10, bottom: 10 }, quickSuggestions: { other: true, comments: false, strings: false },
          suggestOnTriggerCharacters: true, tabCompletion: 'on', ariaLabel: 'Python kod muharriri', accessibilitySupport: 'auto'
        }, monacoOpts()));
        var E = Ed.inst, KM = m.KeyMod, KC = m.KeyCode;
        E.addCommand(KM.CtrlCmd | KC.Enter, function () { cmdRun(); });
        E.addCommand(KM.CtrlCmd | KM.Shift | KC.Enter, function () { cmdRunSel(); });
        E.addCommand(KC.F9, function () { cmdRunSel(); });
        E.addCommand(KC.F5, function () { cmdRun(); });
        E.addCommand(KM.CtrlCmd | KC.KeyS, function () { cmdSave(); });
        E.onDidChangeCursorPosition(function (e) { var s = $('#sbPos'); if (s) s.textContent = 'Qator ' + e.position.lineNumber + ', ustun ' + e.position.column; });
        edReady('monaco');
      });
    }).catch(function () {
      host.textContent = '';
      var ta = el('textarea', 'ed-fallback', null, { spellcheck: 'false', 'aria-label': 'Python kod muharriri (oddiy rejim)', wrap: 'off' });
      host.appendChild(ta); Ed.ta = ta;
      ta.addEventListener('input', function () { if (Ed.cur) { Ed.models[Ed.cur] = ta.value; onEdit(Ed.cur); } });
      ta.addEventListener('keydown', function (e) {
        if (e.key === 'Tab') { e.preventDefault(); var s = ta.selectionStart; ta.setRangeText('    ', s, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); e.shiftKey ? cmdRunSel() : cmdRun(); }
        if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) { e.preventDefault(); cmdSave(); }
      });
      toast('Monaco muharriri yuklanmadi (internet?). Oddiy muharrir yoqildi.', 'err');
      var n = $('#edNote'); if (n) n.hidden = false;
      edReady('textarea');
    });
  }
  var EditorAPI = {
    has: function (p) { return Object.prototype.hasOwnProperty.call(Ed.models, p); },
    ensure: function (p) {
      if (EditorAPI.has(p)) return;
      if (Ed.mode === 'monaco') {
        var uri = mon.Uri.parse('file:///' + encodeURI(p));
        var old = mon.editor.getModel(uri); if (old) old.dispose();
        var model = mon.editor.createModel(FS.files[p] || '', langFor(p), uri);
        model.onDidChangeContent(function () { onEdit(p); });
        Ed.models[p] = model;
      } else Ed.models[p] = FS.files[p] || '';
    },
    show: function (p) {
      EditorAPI.ensure(p);
      if (Ed.mode === 'monaco') {
        if (Ed.cur && EditorAPI.has(Ed.cur)) Ed.views[Ed.cur] = Ed.inst.saveViewState();
        Ed.inst.setModel(Ed.models[p]);
        if (Ed.views[p]) Ed.inst.restoreViewState(Ed.views[p]);
        Ed.inst.focus();
      } else { if (Ed.cur) Ed.models[Ed.cur] = Ed.ta.value; Ed.ta.value = Ed.models[p]; }
      Ed.cur = p;
    },
    get: function (p) {
      if (!EditorAPI.has(p)) return FS.files[p];
      if (Ed.mode === 'monaco') return Ed.models[p].getValue();
      return p === Ed.cur ? Ed.ta.value : Ed.models[p];
    },
    set: function (p, text) {
      if (!EditorAPI.has(p)) { FS.files[p] = text; return; }
      if (Ed.mode === 'monaco') Ed.models[p].setValue(text); else { Ed.models[p] = text; if (p === Ed.cur) Ed.ta.value = text; }
    },
    dispose: function (p) {
      if (!EditorAPI.has(p)) return;
      if (Ed.mode === 'monaco') Ed.models[p].dispose();
      delete Ed.models[p]; delete Ed.views[p]; if (Ed.cur === p) Ed.cur = null;
    },
    selection: function () {
      if (Ed.mode === 'monaco' && Ed.inst) { var s = Ed.inst.getSelection(); return s && !s.isEmpty() ? Ed.inst.getModel().getValueInRange(s) : ''; }
      if (Ed.ta) return Ed.ta.value.slice(Ed.ta.selectionStart, Ed.ta.selectionEnd);
      return '';
    },
    line: function () {
      if (Ed.mode === 'monaco' && Ed.inst) { var p = Ed.inst.getPosition(); return p ? Ed.inst.getModel().getLineContent(p.lineNumber) : ''; }
      if (Ed.ta) { var v = Ed.ta.value, i = Ed.ta.selectionStart, a = v.lastIndexOf('\n', i - 1) + 1, b = v.indexOf('\n', i); return v.slice(a, b < 0 ? v.length : b); }
      return '';
    },
    markers: function (p, owner, list) {
      if (Ed.mode !== 'monaco' || !EditorAPI.has(p)) return;
      mon.editor.setModelMarkers(Ed.models[p], owner, list.map(function (x) {
        return { severity: mon.MarkerSeverity.Error, message: x.msg, startLineNumber: x.line, startColumn: x.col || 1, endLineNumber: x.endLine || x.line, endColumn: x.endCol || 1000 };
      }));
    },
    focus: function () { if (Ed.mode === 'monaco' && Ed.inst) Ed.inst.focus(); else if (Ed.ta) Ed.ta.focus(); },
    reveal: function (line) { if (Ed.mode === 'monaco' && Ed.inst) { Ed.inst.revealLineInCenter(line); Ed.inst.setPosition({ lineNumber: line, column: 1 }); } },
    insert: function (text) {
      if (Ed.mode === 'monaco' && Ed.inst) { var s = Ed.inst.getSelection(); Ed.inst.executeEdits('ais', [{ range: s, text: text, forceMoveMarkers: true }]); Ed.inst.focus(); }
      else if (Ed.ta) { Ed.ta.setRangeText(text, Ed.ta.selectionStart, Ed.ta.selectionEnd, 'end'); Ed.ta.dispatchEvent(new Event('input')); }
    },
    options: function () {
      if (Ed.mode === 'monaco' && Ed.inst) {
        mon.editor.setTheme(ST.theme === 'dark' ? 'ais-dark' : 'ais-light');
        Ed.inst.updateOptions({ fontSize: ST.fontSize, tabSize: ST.tabSize, wordWrap: ST.wrap ? 'on' : 'off', minimap: { enabled: ST.minimap && window.innerWidth > 860 } });
        Object.keys(Ed.models).forEach(function (p) { Ed.models[p].updateOptions({ tabSize: ST.tabSize }); });
      } else if (Ed.ta) { Ed.ta.style.fontSize = ST.fontSize + 'px'; Ed.ta.style.whiteSpace = ST.wrap ? 'pre-wrap' : 'pre'; }
    },
    format: function () {
      if (Ed.mode === 'monaco' && Ed.inst) { Ed.inst.getAction('editor.action.formatDocument').run(); }
      else if (active) { EditorAPI.set(active, formatPython(EditorAPI.get(active))); }
    }
  };

  function onEdit(p) {
    if (p === 'mashq-dummy') return;
    dirty[p] = EditorAPI.get(p) !== FS.files[p];
    renderTabs();
    clearTimeout(saveT); saveT = setTimeout(function () { saveFile(p, true); }, 2500);
    clearTimeout(checkT); checkT = setTimeout(function () { checkSyntax(p); }, 700);
    EditorAPI.markers(p, 'run', []);
  }

  /* ---------------- tablar va fayllar ---------------- */
  function openFile(p) {
    if (!(p in FS.files)) return;
    if (tabs.indexOf(p) < 0) tabs.push(p);
    active = p; ls('ais_ide_open', JSON.stringify({ tabs: tabs, active: active }));
    whenEditor(function () { EditorAPI.show(p); checkSyntax(p); });
    renderTabs(); renderTree(); mobileView('editor');
  }
  function closeTab(p) {
    if (dirty[p]) saveFile(p, true);
    var i = tabs.indexOf(p); if (i < 0) return;
    tabs.splice(i, 1); EditorAPI.dispose(p); delete dirty[p];
    if (active === p) { active = tabs[Math.max(0, i - 1)] || null; if (active) whenEditor(function () { EditorAPI.show(active); }); else if (Ed.mode === 'monaco' && Ed.inst) Ed.inst.setModel(null); else if (Ed.ta) Ed.ta.value = ''; }
    ls('ais_ide_open', JSON.stringify({ tabs: tabs, active: active }));
    renderTabs(); renderTree(); $('#edEmpty').hidden = tabs.length > 0;
  }
  function renderTabs() {
    var host = $('#tabs'); host.textContent = '';
    tabs.forEach(function (p) {
      var t = el('div', 'tab' + (p === active ? ' on' : ''), null, { role: 'tab', 'aria-selected': p === active ? 'true' : 'false', title: p });
      var name = el('button', 'tab-n', p.split('/').pop() + (dirty[p] ? ' ●' : ''), { type: 'button' });
      name.addEventListener('click', function () { openFile(p); });
      var x = el('button', 'tab-x', null, { type: 'button', 'aria-label': p + ' ni yopish' }); x.appendChild(ico('x'));
      x.addEventListener('click', function (e) { e.stopPropagation(); closeTab(p); });
      t.addEventListener('auxclick', function (e) { if (e.button === 1) closeTab(p); });
      t.appendChild(name); t.appendChild(x); host.appendChild(t);
    });
    $('#edEmpty').hidden = tabs.length > 0;
    var s = $('#sbFile'); if (s) s.textContent = active || '—';
  }
  function saveFile(p, silent) {
    if (!(p in FS.files) || !EditorAPI.has(p)) return;
    FS.files[p] = EditorAPI.get(p); dirty[p] = false; persistFS(); renderTabs();
    if (!silent) toast('Saqlandi: ' + p, 'ok');
  }
  function saveAll() { Object.keys(Ed.models).forEach(function (p) { if (p in FS.files) FS.files[p] = EditorAPI.get(p); dirty[p] = false; }); persistFS(); renderTabs(); }

  /* ---------------- fayl daraxti ---------------- */
  var openDirs = jget('ais_ide_opendirs', null) || { examples: true, mashqlar: true };
  function renderTree() {
    var host = $('#tree'); host.textContent = '';
    var dirs = allDirs(), files = Object.keys(FS.files).sort();
    function level(prefix, depth) {
      var subDirs = dirs.filter(function (d) { return d.indexOf(prefix) === 0 && d.slice(prefix.length).indexOf('/') < 0 && d.length > prefix.length; });
      subDirs.forEach(function (d) {
        var li = el('div', 'node dir', null, { style: 'padding-left:' + (8 + depth * 14) + 'px' });
        var b = el('button', 'node-n', null, { type: 'button', 'aria-expanded': openDirs[d] ? 'true' : 'false' });
        var ch = ico('chev', 'chv' + (openDirs[d] ? ' open' : '')); b.appendChild(ch); b.appendChild(ico('folder', 'fi')); b.appendChild(el('span', null, d.split('/').pop()));
        b.addEventListener('click', function () { openDirs[d] = !openDirs[d]; ls('ais_ide_opendirs', JSON.stringify(openDirs)); renderTree(); });
        li.appendChild(b); li.appendChild(nodeActs(d, true)); host.appendChild(li);
        if (openDirs[d]) level(d + '/', depth + 1);
      });
      files.filter(function (f) { return f.indexOf(prefix) === 0 && f.slice(prefix.length).indexOf('/') < 0; }).forEach(function (f) {
        var li = el('div', 'node file' + (f === active ? ' on' : ''), null, { style: 'padding-left:' + (8 + depth * 14 + 16) + 'px' });
        var b = el('button', 'node-n', null, { type: 'button', title: f });
        b.appendChild(ico('file', 'fi')); b.appendChild(el('span', null, f.slice(prefix.length)));
        b.addEventListener('click', function () { openFile(f); });
        li.appendChild(b); li.appendChild(nodeActs(f, false)); host.appendChild(li);
      });
    }
    level('', 0);
  }
  function nodeActs(path, isDir) {
    var a = el('span', 'node-a');
    var r = el('button', 'ibtn sm', null, { type: 'button', title: 'Nomini o‘zgartirish', 'aria-label': path + ' nomini o‘zgartirish' }); r.appendChild(ico('edit'));
    r.addEventListener('click', function (e) { e.stopPropagation(); doRename(path, isDir); });
    var d = el('button', 'ibtn sm', null, { type: 'button', title: 'O‘chirish', 'aria-label': path + ' ni o‘chirish' }); d.appendChild(ico('clear'));
    d.addEventListener('click', function (e) { e.stopPropagation(); doDelete(path, isDir); });
    a.appendChild(r); a.appendChild(d); return a;
  }
  function uniquePath(p) { if (!(p in FS.files)) return p; var m = /^(.*?)(\.[^./]*)?$/.exec(p), i = 2; while ((m[1] + '_' + i + (m[2] || '')) in FS.files) i++; return m[1] + '_' + i + (m[2] || ''); }
  function newFile() {
    var base = active && active.indexOf('/') > 0 ? active.slice(0, active.lastIndexOf('/') + 1) : '';
    askText('Yangi fayl', base + 'yangi.py', 'Fayl nomi (papka/fayl.py)').then(function (v) {
      if (!v) return;
      if (!/\.[A-Za-z0-9]+$/.test(v)) v += '.py';
      if (!validPath(v)) { toast('Noto‘g‘ri fayl nomi', 'err'); return; }
      if (v in FS.files) { openFile(v); return; }
      FS.files[v] = v.slice(-3) === '.py' ? '# ' + v.split('/').pop() + '\n\n' : ''; persistFS(); openFile(v);
    });
  }
  function newFolder() {
    askText('Yangi papka', '', 'Papka nomi').then(function (v) {
      if (!v) return; v = v.replace(/\/+$/, '');
      if (!validPath(v)) { toast('Noto‘g‘ri papka nomi', 'err'); return; }
      if (allDirs().indexOf(v) < 0) FS.dirs.push(v);
      openDirs[v] = true; persistFS(); renderTree();
    });
  }
  function doRename(path, isDir) {
    askText('Nomini o‘zgartirish', path, isDir ? 'Papkaning yangi nomi' : 'Faylning yangi nomi').then(function (v) {
      if (!v || v === path) return;
      if (!validPath(v)) { toast('Noto‘g‘ri nom', 'err'); return; }
      saveAll();
      var oldTabs = tabs.slice(), oldActive = active;
      if (isDir) {
        if (allDirs().indexOf(v) >= 0) { toast('Bunday papka bor', 'err'); return; }
        Object.keys(FS.files).forEach(function (f) { if (f.indexOf(path + '/') === 0) { FS.files[v + f.slice(path.length)] = FS.files[f]; delete FS.files[f]; } });
        FS.dirs = FS.dirs.map(function (d) { return d === path ? v : (d.indexOf(path + '/') === 0 ? v + d.slice(path.length) : d); });
      } else {
        if (v in FS.files) { toast('Bunday fayl bor', 'err'); return; }
        FS.files[v] = FS.files[path]; delete FS.files[path];
      }
      oldTabs.forEach(function (t) { EditorAPI.dispose(t); });
      tabs = oldTabs.map(function (t) { return isDir ? (t.indexOf(path + '/') === 0 ? v + t.slice(path.length) : t) : (t === path ? v : t); });
      active = oldActive ? (isDir ? (oldActive.indexOf(path + '/') === 0 ? v + oldActive.slice(path.length) : oldActive) : (oldActive === path ? v : oldActive)) : null;
      persistFS(); renderTabs(); renderTree(); if (active) whenEditor(function () { EditorAPI.show(active); });
    });
  }
  function doDelete(path, isDir) {
    askConfirm(isDir ? 'Papkani o‘chirish' : 'Faylni o‘chirish', '"' + path + '" ' + (isDir ? 'va ichidagi barcha fayllar ' : '') + 'o‘chiriladi. Bu amalni bekor qilib bo‘lmaydi.', 'O‘chirish').then(function (yes) {
      if (!yes) return;
      var gone = isDir ? Object.keys(FS.files).filter(function (f) { return f.indexOf(path + '/') === 0; }) : [path];
      gone.forEach(function (f) { delete FS.files[f]; if (tabs.indexOf(f) >= 0) { tabs.splice(tabs.indexOf(f), 1); EditorAPI.dispose(f); delete dirty[f]; } });
      if (isDir) FS.dirs = FS.dirs.filter(function (d) { return d !== path && d.indexOf(path + '/') !== 0; });
      if (gone.indexOf(active) >= 0 || (active && !(active in FS.files))) active = tabs[0] || null;
      persistFS();
      if (!Object.keys(FS.files).length) { FS.files['main.py'] = '# yangi dastur\n'; persistFS(); }
      if (!active) openFile(tabs[0] || Object.keys(FS.files).sort()[0]); else { renderTabs(); renderTree(); whenEditor(function () { EditorAPI.show(active); }); }
    });
  }
  function openFromComputer() { $('#fileIn').click(); }
  function onFilesPicked(ev) {
    var list = Array.prototype.slice.call(ev.target.files || []), last = null, left = list.length;
    if (!left) return;
    list.forEach(function (f) {
      if (f.size > 500 * 1024) { toast(f.name + ': fayl juda katta (500 KB dan oshmasin)', 'err'); if (!--left) done(); return; }
      var r = new FileReader();
      r.onload = function () {
        var t = String(r.result || '');
        if (t.indexOf('\u0000') >= 0) toast(f.name + ': matn fayli emas', 'err');
        else { var nm = f.name.replace(/[^\w.\- ]/g, '_'), p = uniquePath(nm); FS.files[p] = t; last = p; }
        if (!--left) done();
      };
      r.onerror = function () { if (!--left) done(); };
      r.readAsText(f);
    });
    function done() { persistFS(); ev.target.value = ''; if (last) { openFile(last); toast('Fayl ochildi: ' + last, 'ok'); } }
  }
  function downloadActive() {
    if (!active) return;
    var blob = new Blob([EditorAPI.get(active)], { type: 'text/plain;charset=utf-8' }), a = el('a');
    a.href = URL.createObjectURL(blob); a.download = active.split('/').pop(); doc.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function copyActive() {
    if (!active) return;
    var t = EditorAPI.get(active);
    function fb() { var ta = el('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; doc.body.appendChild(ta); ta.select(); try { doc.execCommand('copy'); toast('Kod nusxalandi', 'ok'); } catch (e) { toast('Nusxalab bo‘lmadi', 'err'); } ta.remove(); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { toast('Kod nusxalandi', 'ok'); }, fb); else fb();
  }

  /* ---------------- konsol ---------------- */
  var con = { out: null, inp: null, prompt: null, hist: [], hi: 0, mode: 'repl', partial: false, total: 0 };
  function conAppend(kind, text) {
    var o = con.out, last = o.lastChild;
    if (last && last.nodeType === 1 && last.getAttribute('data-k') === kind && last.tagName === 'SPAN') last.appendChild(doc.createTextNode(text));
    else { var s = el('span', 'c-' + kind); s.setAttribute('data-k', kind); s.appendChild(doc.createTextNode(text)); o.appendChild(s); }
    con.total += text.length; con.partial = text.slice(-1) !== '\n';
    while (con.total > 500000 && o.firstChild) { con.total -= (o.firstChild.textContent || '').length; o.removeChild(o.firstChild); }
    var near = o.scrollHeight - o.scrollTop - o.clientHeight < 80; if (near || kind === 'inp') o.scrollTop = o.scrollHeight;
  }
  function conBlock(node) { con.out.appendChild(node); con.out.scrollTop = con.out.scrollHeight; }
  function conClear() { con.out.textContent = ''; con.total = 0; con.partial = false; toast('Konsol tozalandi'); }
  function setPrompt(text, mode) {
    con.mode = mode; con.prompt.textContent = text; con.inp.placeholder = mode === 'input' ? 'Qiymat kiriting va Enter bosing…' : (K.busy ? 'Dastur bajarilmoqda…' : 'Python buyrug‘ini yozing va Enter bosing');
    con.inp.disabled = K.busy && mode !== 'input'; con.inp.classList.toggle('inmode', mode === 'input');
  }
  function conSubmit() {
    var v = con.inp.value; con.inp.value = '';
    if (con.mode === 'input') { sendInput(v); return; }
    if (K.busy || !K.ready) return;
    if (v.trim() && con.hist[con.hist.length - 1] !== v) con.hist.push(v); con.hi = con.hist.length;
    conAppend('inp', con.prompt.textContent + ' ' + v + '\n');
    startBusy('repl'); K.w.postMessage({ type: 'repl', line: v });
  }

  /* ---------------- Python yadrosi (Web Worker) ---------------- */
  var K = { w: null, ready: false, busy: false, canBlock: false, intBuf: null, inFlag: null, inData: null, inSab: null, pending: null, runId: 0, cbs: {}, stopReq: null,
    t0: 0, deadline: 0, remain: 0, limitT: null, tick: null, memT: null, killT: null, inputMode: false, lastErr: null, lastCode: '', version: '', gradeCb: null, kind: null };
  function setState(state, text) {
    var s = $('#kState'), d = $('#kDot');
    var map = { loading: 'Yuklanmoqda…', ready: 'Tayyor', running: 'Bajarilmoqda', error: 'Xato' };
    s.textContent = text || map[state] || state; d.className = 'dot ' + state;
    $('#ide').setAttribute('data-kernel', state);
    var rb = $('[data-act=run]'), rs = $('[data-act=runsel]'), st = $('[data-act=stop]');
    var busy = K.busy; rb.disabled = rs.disabled = busy; st.disabled = !busy;
    $('#ide').classList.toggle('is-busy', busy);
  }
  function startKernel() {
    clearTimers();
    if (K.w) { try { K.w.terminate(); } catch (e) {} }
    K.ready = false; K.busy = false; K.inputMode = false; K.cbs = {};
    var iso = window.crossOriginIsolated === true && typeof SharedArrayBuffer !== 'undefined';
    K.canBlock = iso;
    if (iso) { K.intBuf = new Int32Array(new SharedArrayBuffer(4)); K.inSab = new SharedArrayBuffer(8 + 65536); K.inFlag = new Int32Array(K.inSab, 0, 2); K.inData = new Uint8Array(K.inSab, 8); }
    try { K.w = new Worker('assets/js/ide-worker.js'); } catch (e) { setState('error', 'Python yadrosi ishga tushmadi'); conAppend('err', 'Web Worker yaratib bo‘lmadi: ' + e.message + '\n'); return; }
    K.w.onmessage = onKernelMsg;
    K.w.onerror = function (e) { setState('error', 'Python yadrosi xatosi'); conAppend('err', 'Python yadrosi xatosi: ' + (e.message || 'noma’lum') + '\n'); };
    K.w.postMessage({ type: 'init', pyodide: CDN.pyodide, intSab: iso ? K.intBuf.buffer : null, inSab: iso ? K.inSab : null });
    setState('loading'); setPrompt('>>>', 'repl'); updateMode();
  }
  function updateMode() {
    var m = $('#sbMode'); if (!m) return;
    m.textContent = K.canBlock ? 'To‘liq rejim' : 'Cheklangan rejim';
    m.title = K.canBlock ? 'Stop tugmasi va input() to‘liq ishlaydi' : 'Brauzer izolyatsiyasi yoqilmadi: input() ishlamaydi, Stop kernelni qayta ishga tushiradi. Sahifani yangilang (Ctrl+F5).';
    m.className = 'sb-mode ' + (K.canBlock ? 'full' : 'lim');
  }
  function onKernelMsg(ev) {
    var m = ev.data || {};
    switch (m.type) {
      case 'status':
        if (m.state === 'loading') setState('loading', m.text);
        else if (m.state === 'ready') { if (!K.busy) setState('ready'); }
        else if (m.state === 'running') setState('running', m.text || 'Bajarilmoqda…');
        break;
      case 'ready':
        K.ready = true; K.version = m.version; K.canBlock = m.canBlock; updateMode(); $('#kVer').textContent = 'Python 3.12 · Pyodide ' + m.version;
        conAppend('sys', 'Python tayyor (Pyodide ' + m.version + '). Kod yozing va Ctrl + Enter bosing.\n');
        setState('ready'); setPrompt('>>>', 'repl');
        if (K.pending) { var p = K.pending; K.pending = null; runCode(p.code, p.filename); }
        break;
      case 'out': conAppend(m.kind, m.text); break;
      case 'plot': addPlot(m.png); break;
      case 'input': enterInput(m.prompt); break;
      case 'done': finishRun(m); break;
      case 'repl-done': finishRepl(m); break;
      case 'check': if (K.cbs[m.id]) { K.cbs[m.id](m.res); delete K.cbs[m.id]; } break;
      case 'analyze': case 'detail': if (K.cbs[m.id]) { K.cbs[m.id](m.res); delete K.cbs[m.id]; } break;
      case 'fatal': conAppend('err', 'IDE xatosi: ' + m.message + '\n'); break;
    }
  }
  function ask(type, payload) {
    return new Promise(function (res, rej) {
      if (!K.ready) { rej(new Error('Python hali tayyor emas')); return; }
      var id = ++checkId; K.cbs[id] = res; payload.type = type; payload.id = id; K.w.postMessage(payload);
      setTimeout(function () { if (K.cbs[id]) { delete K.cbs[id]; rej(new Error('Vaqt tugadi')); } }, 15000);
    });
  }
  function checkSyntax(p) {
    if (!K.ready || K.busy || p !== active || langFor(p) !== 'python') return;
    var code = EditorAPI.get(p); if (code == null) return;
    ask('check', { code: code }).then(function (r) {
      if (p !== active) return;
      EditorAPI.markers(p, 'syntax', r ? [{ line: r.line, col: r.col, endLine: r.endLine, endCol: r.endCol, msg: translateSyntax(r.msg) }] : []);
      var s = $('#sbCheck'); if (s) { s.textContent = r ? '⚠ Sintaksis xatosi: ' + r.line + '-qator' : '✓ Sintaksis to‘g‘ri'; s.className = r ? 'bad' : 'good'; }
    }, function () {});
  }
  function translateSyntax(msg) {
    var t = {
      "expected ':'": "':' (ikki nuqta) kerak", 'invalid syntax': 'Sintaksis xato (yozilishi noto‘g‘ri)', 'unexpected indent': 'Kutilmagan bo‘sh joy (indent)',
      'unindent does not match any outer indentation level': 'Chekinish (indent) boshqa qatorlar bilan mos emas', "expected an indented block": 'Bu yerda surilgan (indent) blok kerak'
    };
    if (t[msg]) return t[msg];
    if (/was never closed/.test(msg)) return 'Qavs yopilmagan: ' + msg;
    if (/unterminated string literal/.test(msg)) return 'Matn qo‘shtirnog‘i yopilmagan';
    if (/expected an indented block/.test(msg)) return 'Bu yerda surilgan (indent) blok kerak';
    return msg;
  }

  function clearTimers() { clearTimeout(K.limitT); clearTimeout(K.killT); clearInterval(K.tick); clearInterval(K.memT); K.limitT = K.killT = K.tick = K.memT = null; }
  function startBusy(kind) {
    K.busy = true; K.kind = kind; K.stopReq = null; K.t0 = performance.now();
    K.remain = Math.max(1, ST.timeout) * 1000; K.deadline = Date.now() + K.remain;
    K.limitT = setTimeout(function () { if (K.busy && !K.inputMode) { stopRun('timeout'); } }, K.remain);
    K.tick = setInterval(function () { $('#kTime').textContent = ((performance.now() - K.t0) / 1000).toFixed(1) + ' s'; }, 200);
    if (K.canBlock && performance.measureUserAgentSpecificMemory) K.memT = setInterval(function () {
      try { performance.measureUserAgentSpecificMemory().then(function (r) { if (K.busy && r.bytes > 1.6e9) stopRun('memory'); }, function () {}); } catch (e) {}
    }, 4000);
    setState('running'); setPrompt(con.prompt.textContent, con.mode);
  }
  function endBusy() { clearTimers(); K.busy = false; K.inputMode = false; setState('ready'); setPrompt('>>>', 'repl'); }
  function stopRun(reason) {
    if (!K.busy) return; K.stopReq = reason || 'user';
    if (K.canBlock) {
      Atomics.store(K.intBuf, 0, 2); Atomics.store(K.inFlag, 0, 2); Atomics.notify(K.inFlag, 0);
      clearTimeout(K.killT); K.killT = setTimeout(function () { if (K.busy) { conAppend('sys', '\nDastur to‘xtamadi — kernel qayta ishga tushirilmoqda…\n'); hardRestart(); } }, 2500);
    } else { hardRestart(reason === 'timeout' ? 'Vaqt limiti tugadi — kernel qayta ishga tushirildi.' : 'To‘xtatildi — kernel qayta ishga tushirildi (o‘zgaruvchilar tozalandi).'); }
  }
  function hardRestart(msg) {
    var wasGrade = K.kind === 'grade', cb = K.gradeCb; K.gradeCb = null;
    clearTimers(); K.busy = false; K.inputMode = false;
    if (msg) conAppend('sys', '\n' + msg + '\n');
    renderVars([]); startKernel();
    if (wasGrade && cb) cb({ fatal: msg || 'Tekshiruv to‘xtatildi' });
  }

  function dedent(t) {
    var lines = t.replace(/\r\n?/g, '\n').split('\n'), min = 1e9;
    lines.forEach(function (l) { if (l.trim()) { var m = /^[ \t]*/.exec(l)[0].length; if (m < min) min = m; } });
    if (min === 1e9 || min === 0) return t; return lines.map(function (l) { return l.slice(min); }).join('\n');
  }
  function runCode(code, filename) {
    if (K.busy) { toast('Dastur hali bajarilmoqda. Avval “To‘xtatish” ni bosing.', 'err'); return; }
    if (!K.ready) { K.pending = { code: code, filename: filename }; conAppend('sys', 'Python yuklanmoqda… tayyor bo‘lgach kod avtomatik bajariladi.\n'); return; }
    saveAll(); EditorAPI.markers(active, 'run', []);
    if (ST.clearPlots) clearPlots();
    var d = new Date(), tm = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ':' + ('0' + d.getSeconds()).slice(-2);
    conAppend('sys', (con.partial ? '\n' : '') + '▶ ' + filename + '  [' + tm + ']\n');
    K.runId++; K.lastErr = null; K.lastCode = code; startBusy('run');
    K.w.postMessage({ type: 'run', id: K.runId, code: code, filename: filename, files: FS.files });
  }
  function cmdRun() {
    if (!active) { toast('Avval fayl oching yoki yarating', 'err'); return; }
    var p = active; if (langFor(p) !== 'python') { toast('Faqat .py fayllarni bajarish mumkin', 'err'); return; }
    runCode(EditorAPI.get(p), p);
  }
  function cmdRunSel() {
    if (!active) return;
    var sel = EditorAPI.selection(), code = sel ? dedent(sel) : dedent(EditorAPI.line());
    if (!code.trim()) { toast('Bajarish uchun kod qismini belgilang yoki qator ustiga turing', 'err'); return; }
    if (!sel) toast('Belgilangan qism yo‘q — joriy qator bajarildi');
    runCode(code, '<selection>');
  }
  function cmdSave() { if (active) saveFile(active); else toast('Saqlash uchun fayl yo‘q'); }
  function cmdRestart() {
    if (K.busy) { hardRestart('Kernel qayta ishga tushirildi.'); return; }
    conAppend('sys', (con.partial ? '\n' : '') + '↻ Kernel qayta ishga tushirilmoqda…\n'); renderVars([]); startKernel();
  }

  function finishRun(m) {
    var wasStopped = K.stopReq, kind = m.kind;
    var ms = K.t0 ? performance.now() - K.t0 : 0;
    endBusy();
    if (kind === 'grade') { var cb = K.gradeCb; K.gradeCb = null; if (cb) cb(m.fatal ? { fatal: m.fatal } : m.grade); return; }
    if (m.fatal) conAppend('err', 'IDE xatosi: ' + m.fatal + '\n');
    var err = m.err, secs = ((m.ms != null ? m.ms : ms) / 1000).toFixed(2) + ' s';
    if (err && err.type === 'KeyboardInterrupt' && wasStopped) {
      var why = wasStopped === 'timeout' ? 'Vaqt limiti (' + ST.timeout + ' s) tugadi — dastur to‘xtatildi (cheksiz sikl bo‘lishi mumkin).' : wasStopped === 'memory' ? 'Xotira sarfi juda oshib ketdi — dastur to‘xtatildi.' : 'Bajarish foydalanuvchi tomonidan to‘xtatildi.';
      conAppend('sys', '\n■ ' + why + '\n'); err = null;
    } else if (err) {
      K.lastErr = err; conAppend('sys', '\n✗ Xato bilan tugadi' + (ST.showTime ? ' — ' + secs : '') + '\n');
      showErrorHelp(err);
      if (err.line && active && active !== null && langFor(active) === 'python') { EditorAPI.markers(active, 'run', [{ line: err.line, col: err.col || 1, msg: err.type + ': ' + err.message }]); }
    } else if (!m.fatal) conAppend('sys', '\n✓ Muvaffaqiyatli bajarildi' + (ST.showTime ? ' — ' + secs : '') + '\n');
    $('#kLast').textContent = err ? 'Oxirgi: xato' : 'Oxirgi: ' + secs;
    if (m.vars) renderVars(m.vars);
    if (m.changes) mergeChanges(m.changes);
    if (K.pending) { var p = K.pending; K.pending = null; runCode(p.code, p.filename); }
  }
  function finishRepl(m) {
    var more = m.status === 'more'; endBusy(); setPrompt(more ? '...' : '>>>', 'repl');
    if (m.vars) renderVars(m.vars);
    con.inp.focus();
  }
  function mergeChanges(ch) {
    var any = false;
    Object.keys(ch).forEach(function (p) {
      if (!validPath(p)) return;
      if (ch[p] === null) { if (p in FS.files && tabs.indexOf(p) < 0) { delete FS.files[p]; any = true; } }
      else if (FS.files[p] !== ch[p] || !(p in FS.files)) {
        if (EditorAPI.has(p)) EditorAPI.set(p, ch[p]);
        FS.files[p] = ch[p]; any = true;
      }
    });
    if (any) { persistFS(); renderTree(); toast('Dastur yaratgan/o‘zgartirgan fayllar “Fayllar” panelida yangilandi'); }
  }

  function enterInput(prompt) {
    K.inputMode = true; clearTimeout(K.limitT); K.remain = Math.max(500, K.deadline - Date.now());
    setPrompt(prompt || '▸', 'input'); con.inp.disabled = false; con.inp.focus(); activateBottom('console');
  }
  function sendInput(v) {
    var bytes = new TextEncoder().encode(v).slice(0, 60000);
    conAppend('inp', (con.prompt.textContent === '▸' ? '' : con.prompt.textContent) + v + '\n');
    K.inData.set(bytes); Atomics.store(K.inFlag, 1, bytes.length); Atomics.store(K.inFlag, 0, 1); Atomics.notify(K.inFlag, 0);
    K.inputMode = false; K.deadline = Date.now() + K.remain; clearTimeout(K.limitT);
    K.limitT = setTimeout(function () { if (K.busy && !K.inputMode) stopRun('timeout'); }, K.remain);
    setPrompt('>>>', 'repl'); con.inp.disabled = true;
  }

  /* ---------------- xatolarni tushuntirish (mahalliy) ---------------- */
  function explainError(e) {
    if (!e) return null;
    var t = e.type, msg = e.message || '', line = e.line ? ' (' + e.line + '-qator)' : '', m;
    var out = { title: t + line, text: '', fix: '' };
    if (t === 'SyntaxError' || t === 'IndentationError' || t === 'TabError') {
      out.text = 'Python kodni o‘qiy olmadi — yozilishida xato bor.';
      if (/expected ':'/.test(msg)) out.fix = 'if, for, while, def, class kabi qatorlar oxirida ikki nuqta (:) bo‘lishi kerak.';
      else if (/was never closed|unmatched|closing parenthesis/.test(msg)) out.fix = 'Qavslarni sanab chiqing: har bir ochilgan qavs ( [ { yopilishi kerak.';
      else if (/unterminated string/.test(msg)) out.fix = 'Matnni boshlagan va tugatgan qo‘shtirnoqlar bir xil bo‘lishi va bir qatorda yopilishi kerak.';
      else if (/indent/.test(msg)) out.fix = 'Chekinish (bo‘sh joy) xato: blok ichidagi qatorlar bir xil, odatda 4 ta bo‘sh joy bilan surilishi kerak. Tab va bo‘sh joyni aralashtirmang.';
      else if (/invalid syntax|Missing parentheses|Perhaps you forgot a comma/.test(msg)) out.fix = 'Ko‘rsatilgan qator va undan oldingi qatorni tekshiring: ortiqcha/yetishmayotgan belgi, = o‘rniga == yoki vergul yetishmayotgan bo‘lishi mumkin.';
      else out.fix = 'Ko‘rsatilgan qatorni va undan oldingi qatorni diqqat bilan o‘qing.';
    } else if (t === 'NameError') {
      m = /name '(\w+)'/.exec(msg); out.text = 'Python "' + (m ? m[1] : 'bu nom') + '" nomini tanimaydi.';
      out.fix = (e.name_hint ? '"' + e.name_hint + '" nomini nazarda tutgandirsiz? ' : '') + 'O‘zgaruvchi ishlatishdan oldin yaratilganini, katta-kichik harflar to‘g‘riligini va funksiya nomi imlosini tekshiring. Matn bo‘lsa qo‘shtirnoqqa oling.';
    } else if (t === 'TypeError') {
      if (/can only concatenate str/.test(msg) || /unsupported operand type/.test(msg)) { out.text = 'Turli turdagi qiymatlar ustida mos kelmaydigan amal bajarildi (masalan matn + son).'; out.fix = 'Sonni matnga str(son) bilan, matnni songa int(matn) bilan o‘giring yoki f-satr ishlating: f"Yosh: {yosh}".'; }
      else if (/not callable/.test(msg)) { out.text = 'Funksiya bo‘lmagan narsani funksiyadek chaqirdingiz.'; out.fix = 'Shu nom bilan o‘zgaruvchi yaratgan bo‘lishingiz mumkin (masalan sum = 5). Nomni o‘zgartiring.'; }
      else if (/positional argument/.test(msg)) { out.text = 'Funksiyaga noto‘g‘ri sondagi argument berildi.'; out.fix = 'Funksiya e’lon qilinishida nechta argument kutilganini tekshiring.'; }
      else if (/not subscriptable/.test(msg)) { out.text = 'Bu qiymatdan indeks yoki kalit bilan element olib bo‘lmaydi.'; out.fix = 'O‘zgaruvchi aslida None yoki son bo‘lib qolmaganini tekshiring.'; }
      else { out.text = 'Qiymat turi amal uchun mos emas.'; out.fix = 'type(o‘zgaruvchi) bilan turini ko‘ring va kerak bo‘lsa int(), str(), float() bilan o‘giring.'; }
    } else if (t === 'ValueError') {
      if (/invalid literal for int/.test(msg)) { out.text = 'Matnni songa o‘girib bo‘lmadi — kiritilgan qiymat son emas.'; out.fix = 'int(input()) ga faqat raqam kiriting yoki try/except ValueError bilan xatoni ushlang.'; }
      else { out.text = 'Funksiya to‘g‘ri turdagi, lekin yaroqsiz qiymat oldi.'; out.fix = 'Berilgan qiymatni tekshiring (masalan math.sqrt ga manfiy son bermang).'; }
    } else if (t === 'ZeroDivisionError') { out.text = 'Nolga bo‘lish mumkin emas.'; out.fix = 'Bo‘luvchi 0 emasligini if bilan tekshiring yoki try/except ZeroDivisionError ishlating.'; }
    else if (t === 'IndexError') { out.text = 'Ro‘yxatda bunday indeks yo‘q (indeks uzunlikdan katta).'; out.fix = 'Indekslar 0 dan boshlanadi va oxirgisi len(ro‘yxat) - 1. len() bilan tekshiring yoki sikl uchun range(len(...)) ni to‘g‘ri bering.'; }
    else if (t === 'KeyError') { out.text = 'Lug‘atda bunday kalit yo‘q: ' + msg; out.fix = 'Kalit imlosini tekshiring yoki lug‘at.get(kalit, standart) ishlating.'; }
    else if (t === 'AttributeError') { out.text = 'Bu obyektda bunday xususiyat yoki metod yo‘q.'; out.fix = 'Metod nomi imlosini (katta-kichik harf) tekshiring; dir(obyekt) bilan mavjud nomlarni ko‘ring. O‘zgaruvchi None bo‘lib qolgan bo‘lishi ham mumkin.'; }
    else if (t === 'ModuleNotFoundError' || t === 'ImportError') {
      m = /No module named '([\w.]+)'/.exec(msg); out.text = 'Kutubxona topilmadi' + (m ? ': ' + m[1] : '') + '.';
      out.fix = 'Brauzerdagi Python (Pyodide) hamma kutubxonani qo‘llamaydi. Mavjud: math, random, datetime, statistics, json, re, collections, itertools, NumPy, Pandas, Matplotlib va boshqalar. tkinter, pygame, requests, turtle kabilar ishlamaydi. Nomni imlosini ham tekshiring.';
    } else if (t === 'FileNotFoundError') { out.text = 'Fayl topilmadi.'; out.fix = 'Fayl nomi va papkasi to‘g‘riligini tekshiring; fayl “Fayllar” panelida bo‘lishi kerak.'; }
    else if (t === 'RecursionError') { out.text = 'Funksiya o‘zini cheksiz chaqirib yubordi (rekursiya chegarasi).'; out.fix = 'Rekursiyada to‘xtash sharti (base case) borligini tekshiring.'; }
    else if (t === 'EOFError') { out.text = 'input() qiymat kutdi, lekin kiritish imkoni yo‘q yoki tugadi.'; out.fix = 'Sahifani yangilang (Ctrl+F5) — to‘liq rejimda input() ishlaydi.'; }
    else if (t === 'MemoryError') { out.text = 'Xotira yetmadi.'; out.fix = 'Juda katta ro‘yxat/massiv yaratmang yoki siklni cheklang.'; }
    else if (t === 'OverflowError') { out.text = 'Son haddan tashqari katta.'; out.fix = 'Hisoblashni soddalashtiring yoki butun sonlardan foydalaning.'; }
    else if (t === 'AssertionError') { out.text = 'assert sharti bajarilmadi.'; out.fix = 'assert yozilgan shartni tekshiring.'; }
    else { out.text = 'Dastur ishlashi paytida ' + t + ' xatosi yuz berdi: ' + msg; out.fix = 'Xato matnidagi qator raqamiga qarang va o‘sha joyni tekshiring.'; }
    return out;
  }
  function showErrorHelp(err) {
    var ex = explainError(err); if (!ex) return;
    var box = el('div', 'con-help'), h = el('strong', null, '💡 Tushuntirish: ' + ex.title);
    box.appendChild(h); box.appendChild(el('p', null, ex.text)); if (ex.fix) box.appendChild(el('p', 'fix', 'Qanday tuzatiladi: ' + ex.fix));
    var row = el('div', 'con-help-a');
    var bt = el('button', 'tbtn small', 'AI yordamchidan so‘rash', { type: 'button' }); bt.addEventListener('click', function () { aiTask('err'); });
    row.appendChild(bt);
    if (err.line) { var g = el('button', 'tbtn small', err.line + '-qatorga o‘tish', { type: 'button' }); g.addEventListener('click', function () { EditorAPI.reveal(err.line); }); row.appendChild(g); }
    box.appendChild(row); conBlock(box);
  }

  /* ---------------- o'zgaruvchilar paneli ---------------- */
  var varRows = [];
  function renderVars(rows) {
    varRows = rows || []; var tb = $('#varBody'); tb.textContent = '';
    var shown = varRows.filter(function (r) { return ST.showFuncs || r.kind === 'var'; });
    $('#varEmpty').hidden = shown.length > 0;
    $('#varCount').textContent = shown.length ? String(shown.length) : '';
    shown.forEach(function (r) { addVarRow(tb, r, [r.name], 0); });
  }
  function addVarRow(tb, r, path, depth) {
    var tr = el('tr', 'vrow'), n = el('td', 'v-n'), name = el('span', 'v-name', r.name, { style: 'padding-left:' + (depth * 14) + 'px' });
    if (r.exp) {
      var caret = el('button', 'v-caret', null, { type: 'button', 'aria-label': r.name + ' ni ochish', 'aria-expanded': 'false' }); caret.appendChild(ico('chev'));
      n.appendChild(caret); caret.addEventListener('click', function () { toggleChildren(tr, r, path, depth, caret); });
    } else n.appendChild(el('span', 'v-nocaret'));
    n.appendChild(name); tr.appendChild(n);
    tr.appendChild(el('td', 'v-t', r.type)); tr.appendChild(el('td', 'v-s', r.size));
    var v = el('td', 'v-v'); v.appendChild(el('span', 'v-text', r.value, { title: r.value }));
    var eye = el('button', 'ibtn sm', null, { type: 'button', title: 'To‘liq ko‘rish', 'aria-label': r.name + ' ni to‘liq ko‘rish' }); eye.appendChild(ico('eye'));
    eye.addEventListener('click', function () { showVarDetail(r, path); }); v.appendChild(eye); tr.appendChild(v);
    tr.addEventListener('dblclick', function () { showVarDetail(r, path); });
    tb.appendChild(tr); return tr;
  }
  function toggleChildren(tr, r, path, depth, caret) {
    var open = caret.getAttribute('aria-expanded') === 'true';
    if (open) { var nx = tr.nextSibling; while (nx && +nx.getAttribute('data-d') > depth) { var rm = nx; nx = nx.nextSibling; rm.remove(); } caret.setAttribute('aria-expanded', 'false'); caret.classList.remove('open'); return; }
    if (K.busy) return;
    ask('detail', { path: path }).then(function (res) {
      caret.setAttribute('aria-expanded', 'true'); caret.classList.add('open'); var ref = tr;
      res.children.forEach(function (c, i) {
        var tmp = doc.createElement('tbody'); var row = addVarRow(tmp, c, path.concat([i]), depth + 1); row.setAttribute('data-d', String(depth + 1));
        ref.parentNode.insertBefore(row, ref.nextSibling); ref = row;
      });
    }, function (e) { toast(e.message, 'err'); });
  }
  function showVarDetail(r, path) {
    if (K.busy) return;
    ask('detail', { path: path }).then(function (res) {
      var b = el('div', 'vd'); b.appendChild(el('p', 'muted', 'Tur: ' + r.type + (r.size ? ' · o‘lcham: ' + r.size : '')));
      b.appendChild(el('pre', 'vd-pre', res.text));
      modal({ title: r.name, body: b, buttons: [{ text: 'Yopish', value: true }] });
    }, function (e) { toast(e.message, 'err'); });
  }

  /* ---------------- grafiklar ---------------- */
  var plots = [];
  function addPlot(b64) {
    plots.push(b64); if (plots.length > 20) plots.shift(); renderPlots(); activateRight('plots');
  }
  function clearPlots() { plots = []; renderPlots(); }
  function renderPlots() {
    var host = $('#plotList'); host.textContent = ''; $('#plotEmpty').hidden = plots.length > 0; $('#plotCount').textContent = plots.length ? String(plots.length) : '';
    plots.forEach(function (b, i) {
      var card = el('figure', 'plot'), img = el('img', null, null, { alt: (i + 1) + '-grafik', src: 'data:image/png;base64,' + b });
      var cap = el('figcaption'); cap.appendChild(el('span', null, 'Grafik ' + (i + 1)));
      var z = el('button', 'ibtn sm', null, { type: 'button', title: 'Alohida oynada ko‘rish', 'aria-label': 'Grafikni kattalashtirish' }); z.appendChild(ico('expand'));
      z.addEventListener('click', function () { var big = el('img', 'plot-big', null, { alt: (i + 1) + '-grafik', src: img.src }); modal({ title: 'Grafik ' + (i + 1), body: big, buttons: [{ text: 'Yuklab olish', action: function () { var a = el('a'); a.href = img.src; a.download = 'grafik-' + (i + 1) + '.png'; doc.body.appendChild(a); a.click(); a.remove(); return false; } }, { text: 'Yopish', value: true }] }); });
      var dl = el('button', 'ibtn sm', null, { type: 'button', title: 'Yuklab olish', 'aria-label': 'Grafikni yuklab olish' }); dl.appendChild(ico('download'));
      dl.addEventListener('click', function () { var a = el('a'); a.href = img.src; a.download = 'grafik-' + (i + 1) + '.png'; doc.body.appendChild(a); a.click(); a.remove(); });
      cap.appendChild(z); cap.appendChild(dl); card.appendChild(img); card.appendChild(cap); host.appendChild(card);
    });
  }

  /* ---------------- panel boshqaruvi ---------------- */
  var LAYOUT = Object.assign({ rightW: 340, bottomH: 270, filesH: 220, hideRight: false, hideBottom: false, hideFiles: false }, jget('ais_ide_layout', {}));
  function applyLayout() {
    var ide = $('#ide');
    ide.style.setProperty('--right-w', LAYOUT.rightW + 'px'); ide.style.setProperty('--bottom-h', LAYOUT.bottomH + 'px'); ide.style.setProperty('--files-h', LAYOUT.filesH + 'px');
    ide.classList.toggle('hide-right', LAYOUT.hideRight); ide.classList.toggle('hide-bottom', LAYOUT.hideBottom); ide.classList.toggle('hide-files', LAYOUT.hideFiles);
    ls('ais_ide_layout', JSON.stringify(LAYOUT));
    $$('#panelMenu input').forEach(function (i) { var k = i.getAttribute('data-panel'); i.checked = !LAYOUT['hide' + k]; });
  }
  function splitter(node, axis, get, set, min, max, invert) {
    node.addEventListener('pointerdown', function (e) {
      e.preventDefault(); node.setPointerCapture(e.pointerId); var start = axis === 'x' ? e.clientX : e.clientY, v0 = get();
      $('#ide').classList.add('dragging');
      function mv(ev) { var d = (axis === 'x' ? ev.clientX : ev.clientY) - start; if (invert) d = -d; set(Math.max(min, Math.min(max(), v0 + d))); applyLayout(); }
      function up() { node.removeEventListener('pointermove', mv); node.removeEventListener('pointerup', up); node.removeEventListener('pointercancel', up); $('#ide').classList.remove('dragging'); }
      node.addEventListener('pointermove', mv); node.addEventListener('pointerup', up); node.addEventListener('pointercancel', up);
    });
    node.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 40 : 15, dir = 0;
      if (axis === 'x') dir = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; else dir = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
      if (!dir) return; e.preventDefault(); if (invert) dir = -dir; set(Math.max(min, Math.min(max(), get() + dir * step))); applyLayout();
    });
  }
  function activateBottom(name) {
    $$('#bottomTabs [role=tab]').forEach(function (t) { var on = t.getAttribute('data-tab') === name; t.setAttribute('aria-selected', on ? 'true' : 'false'); });
    $$('.bpane').forEach(function (p) { p.hidden = p.getAttribute('data-pane') !== name; });
    if (LAYOUT.hideBottom) { LAYOUT.hideBottom = false; applyLayout(); }
  }
  function activateRight(name) {
    $$('#rightTabs [role=tab]').forEach(function (t) { var on = t.getAttribute('data-tab') === name; t.setAttribute('aria-selected', on ? 'true' : 'false'); });
    $$('.rpane').forEach(function (p) { p.hidden = p.getAttribute('data-pane') !== name; });
    if (LAYOUT.hideRight) { LAYOUT.hideRight = false; applyLayout(); }
  }
  function mobileView(v) { var ide = $('#ide'); ide.setAttribute('data-mview', v); $$('.mnav button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-v') === v ? 'true' : 'false'); }); }
  function toggleFullscreen() {
    var ide = $('#ide');
    if (doc.fullscreenElement) doc.exitFullscreen(); else if (ide.requestFullscreen) ide.requestFullscreen().catch(function () { ide.classList.toggle('pseudo-full'); }); else ide.classList.toggle('pseudo-full');
  }

  /* ---------------- sozlamalar oynasi ---------------- */
  function openSettings() {
    var b = el('div', 'set');
    function row(label, input) { var r = el('label', 'set-r'); r.appendChild(el('span', null, label)); r.appendChild(input); b.appendChild(r); return input; }
    function sel(opts, val) { var s = el('select', 'tinput'); opts.forEach(function (o) { var op = el('option', null, o[1], { value: o[0] }); if (String(o[0]) === String(val)) op.selected = true; s.appendChild(op); }); return s; }
    function chk(val) { var c = el('input', null, null, { type: 'checkbox' }); c.checked = !!val; return c; }
    var fs = row('Shrift o‘lchami', sel([12, 13, 14, 15, 16, 18, 20, 22].map(function (x) { return [x, x + ' px']; }), ST.fontSize));
    var ts = row('Tab kengligi', sel([[2, '2 bo‘sh joy'], [4, '4 bo‘sh joy'], [8, '8 bo‘sh joy']], ST.tabSize));
    var th = row('Muharrir mavzusi', sel([['dark', 'Qorong‘i'], ['light', 'Yorug‘']], ST.theme));
    var wr = row('Qatorlarni o‘rash', chk(ST.wrap)); var mm = row('Minimap (kichik xarita)', chk(ST.minimap));
    var to = row('Vaqt limiti', sel([[10, '10 soniya'], [30, '30 soniya'], [60, '1 daqiqa'], [120, '2 daqiqa'], [300, '5 daqiqa']], ST.timeout));
    var sw = row('Bajarilish vaqtini ko‘rsatish', chk(ST.showTime)); var cp = row('Har bajarishda eski grafiklarni tozalash', chk(ST.clearPlots));
    var sf = row('O‘zgaruvchilar panelida funksiya/sinflarni ham ko‘rsatish', chk(ST.showFuncs));
    var rst = el('button', 'tbtn danger', 'IDE ni boshlang‘ich holatga qaytarish (fayllar o‘chadi)', { type: 'button' });
    rst.addEventListener('click', function () {
      askConfirm('IDE ni tiklash', 'Barcha fayllaringiz o‘chiriladi va boshlang‘ich namunalar qaytariladi. Davom etasizmi?', 'Ha, tiklash').then(function (y) {
        if (!y) return; try { ['ais_ide_fs_v1', 'ais_ide_open', 'ais_ide_progress', 'ais_ide_layout', 'ais_ide_opendirs'].forEach(function (k) { localStorage.removeItem(k); }); } catch (e) {}
        location.reload();
      });
    });
    b.appendChild(rst);
    modal({ title: 'Sozlamalar', body: b, buttons: [{ text: 'Bekor qilish', value: false }, { text: 'Saqlash', cls: 'primary', action: function () {
      ST.fontSize = +fs.value; ST.tabSize = +ts.value; ST.theme = th.value; ST.wrap = wr.checked; ST.minimap = mm.checked; ST.timeout = +to.value; ST.showTime = sw.checked; ST.clearPlots = cp.checked; ST.showFuncs = sf.checked;
      saveSettings(); applySettings(); renderVars(varRows); toast('Sozlamalar saqlandi', 'ok'); return true;
    } }] });
  }
  function applySettings() { $('#ide').setAttribute('data-ide-theme', ST.theme); whenEditor(function () { EditorAPI.options(); }); }

  /* ---------------- AI yordamchi ---------------- */
  var aiBusy = false, aiAvail = null;
  function aiUrl() { return CFG.apiUrl ? CFG.apiUrl.replace(/\/api\/lead\/?$/, '/api/ai') : ''; }
  function aiMsg(role, text, opts) {
    var host = $('#aiLog'), m = el('div', 'ai-m ' + role);
    if (role === 'bot') renderRich(m, text); else m.appendChild(el('p', null, text));
    if (opts && opts.cls) m.classList.add(opts.cls);
    host.appendChild(m); host.scrollTop = host.scrollHeight; return m;
  }
  function renderRich(host, text) {
    var parts = String(text).split(/```/);
    parts.forEach(function (part, i) {
      if (i % 2 === 1) {
        var code = part.replace(/^[a-zA-Z0-9]*\n/, '').replace(/\n$/, ''), box = el('div', 'ai-code'), pre = el('pre'); pre.appendChild(el('code', null, code));
        var bar = el('div', 'ai-code-a'), put = el('button', 'tbtn small', 'Muharrirga qo‘yish', { type: 'button' }), cp = el('button', 'tbtn small', 'Nusxalash', { type: 'button' });
        put.addEventListener('click', function () { if (!active) { toast('Avval fayl oching', 'err'); return; } EditorAPI.insert(code); toast('Kod muharrirga qo‘yildi', 'ok'); });
        cp.addEventListener('click', function () { if (navigator.clipboard) navigator.clipboard.writeText(code).then(function () { toast('Nusxalandi', 'ok'); }); });
        bar.appendChild(put); bar.appendChild(cp); box.appendChild(pre); box.appendChild(bar); host.appendChild(box);
      } else {
        part.split(/\n{2,}/).forEach(function (para) {
          if (!para.trim()) return; var p = el('p');
          para.split(/(`[^`]+`)/).forEach(function (seg) { if (/^`[^`]+`$/.test(seg)) p.appendChild(el('code', null, seg.slice(1, -1))); else p.appendChild(doc.createTextNode(seg)); });
          host.appendChild(p);
        });
      }
    });
  }
  function currentCode() { var sel = EditorAPI.selection(); return sel || (active ? EditorAPI.get(active) : '') || ''; }
  function callAI(payload) {
    var url = aiUrl();
    if (!url) return Promise.resolve({ ok: false, error: 'ai_config' });
    var ctl = window.AbortController ? new AbortController() : null, to = setTimeout(function () { if (ctl) ctl.abort(); }, 30000);
    return fetch(url, { method: 'POST', mode: 'cors', credentials: 'omit', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { clearTimeout(to); if (r.ok && j.ok) { aiAvail = true; return j; } if (j.error === 'ai_config') aiAvail = false; return { ok: false, error: j.error || ('http_' + r.status) }; }); })
      .catch(function () { clearTimeout(to); return { ok: false, error: 'net' }; });
  }
  function aiLocalNote() { return 'AI xizmati hozircha ulanmagan (administrator Worker’ga ANTHROPIC_API_KEY qo‘shgach ishlaydi). Mahalliy yordamchi — xatolarni tushuntirish, kod tahlili va maslahatlar — kalitsiz ishlaydi.'; }
  function aiTask(task, extra) {
    if (aiBusy) return; activateBottom('ai');
    var code = currentCode(), labels = { err: 'Xatoni tushuntir', fix: 'Xatoni tuzat', opt: 'Kodni optimallashtir', what: 'Kod nima qiladi?', ask: extra || '', write: extra || '' };
    aiMsg('me', labels[task] || task);
    var localDone = Promise.resolve(), needApi = true;
    if (task === 'err' || task === 'fix') {
      if (K.lastErr) { var ex = explainError(K.lastErr); aiMsg('bot', '**' + ex.title + '**\n\n' + ex.text + (ex.fix ? '\n\n' + ex.fix : '')); }
      else aiMsg('bot', 'Oxirgi bajarishda xato yo‘q. Kodni bajarib ko‘ring (Ctrl + Enter) — xato chiqsa, uni shu yerda tushuntiraman.');
      if (!K.lastErr && task === 'err') needApi = false;
    }
    if (task === 'what' || task === 'opt') {
      localDone = ask('analyze', { code: code }).then(function (r) {
        if (r.error) { aiMsg('bot', r.error); needApi = false; return; }
        var lines = [];
        if (task === 'what') {
          lines.push('Kod tahlili:');
          if (r.inputs) lines.push('• Foydalanuvchidan ' + r.inputs + ' marta ma’lumot so‘raydi (input).');
          if (r.prints) lines.push('• ' + r.prints + ' ta print() chaqiruvi bor — ekranga chiqaradi.');
          if (r.funcs.length) lines.push('• Funksiyalar: ' + r.funcs.join(', '));
          if (r.classes.length) lines.push('• Sinflar: ' + r.classes.join(', '));
          if (r.imports.length) lines.push('• Modullar: ' + r.imports.join(', '));
          if (r.loops) lines.push('• Sikllar soni: ' + r.loops); if (r.ifs) lines.push('• Shart operatorlari (if): ' + r.ifs);
          if (r.tries) lines.push('• Xatolarni ushlash (try/except): ' + r.tries); if (r.comps) lines.push('• Comprehension/generatorlar: ' + r.comps);
          if (r.vars.length) lines.push('• Asosiy o‘zgaruvchilar: ' + r.vars.slice(0, 12).join(', '));
        } else {
          lines.push(r.tips.length ? 'Kodingiz uchun maslahatlar:' : 'Kodda aniq optimallashtirish maslahati topilmadi — yaxshi yozilgan.');
          r.tips.forEach(function (t) { lines.push('• ' + t); });
        }
        aiMsg('bot', lines.join('\n'));
      }, function () { aiMsg('bot', 'Kodni tahlil qilish uchun Python tayyor bo‘lishini kuting.'); needApi = false; });
    }
    aiBusy = true; var thinking = null;
    localDone.then(function () {
      if (!needApi && task !== 'ask' && task !== 'write') return { ok: false, error: 'skip' };
      thinking = aiMsg('bot', 'AI o‘ylamoqda…', { cls: 'thinking' });
      return callAI({ task: task, code: code.slice(0, 6000), error: K.lastErr ? (K.lastErr.type + ': ' + K.lastErr.message + (K.lastErr.line ? ' (' + K.lastErr.line + '-qator)' : '')) : '', question: (extra || '').slice(0, 800) });
    }).then(function (r) {
      if (thinking) thinking.remove(); aiBusy = false;
      if (r.ok) aiMsg('bot', r.text);
      else if (r.error === 'skip') { /* mahalliy javob yetarli */ }
      else if (r.error === 'rate') aiMsg('bot', 'Juda ko‘p so‘rov. Bir daqiqadan so‘ng qayta urinib ko‘ring.');
      else if (r.error === 'ai_config') aiMsg('bot', aiLocalNote());
      else if (r.error === 'net') aiMsg('bot', 'AI xizmatiga ulanib bo‘lmadi. Internetni tekshiring.');
      else aiMsg('bot', 'AI hozir javob bera olmadi (' + r.error + '). Keyinroq urinib ko‘ring.');
    });
  }
  function initAI() {
    $$('[data-ai]').forEach(function (b) { b.addEventListener('click', function () { aiTask(b.getAttribute('data-ai')); }); });
    var f = $('#aiForm'), inp = $('#aiIn');
    f.addEventListener('submit', function (e) { e.preventDefault(); var q = inp.value.trim(); if (!q) return; inp.value = ''; aiTask(/^(yoz|yarat|tuz|kod yoz|dastur)/i.test(q) ? 'write' : 'ask', q); });
    aiMsg('bot', 'Salom! Men Python yordamchisiman. Xatoni tushuntirish, tuzatish, kodni optimallashtirish yoki Python bo‘yicha savolingizga javob berish mumkin. Pastdagi tugmalarni bosing yoki savol yozing.');
  }

  /* ---------------- o'rganish (Learning) ---------------- */
  var PROG = jget('ais_ide_progress', { ex: {}, quiz: {} }), lessonSel = null, levelFilter = 'all';
  function saveProg() { ls('ais_ide_progress', JSON.stringify(PROG)); }
  function totalEx() { var n = 0; (D.LESSONS || []).forEach(function (l) { n += l.ex.length; }); return n; }
  function renderLearn() {
    var host = $('#learnList'); host.textContent = '';
    var done = Object.keys(PROG.ex).filter(function (k) { return PROG.ex[k]; }).length, tot = totalEx();
    $('#learnProg').style.width = Math.round(done / tot * 100) + '%'; $('#learnProgT').textContent = done + ' / ' + tot + ' mashq bajarildi';
    (D.LESSONS || []).forEach(function (l) {
      if (levelFilter !== 'all' && l.level !== levelFilter) return;
      var d = l.ex.filter(function (e) { return PROG.ex[e.id]; }).length;
      var b = el('button', 'les' + (lessonSel === l.id ? ' on' : '') + (d === l.ex.length ? ' done' : ''), null, { type: 'button' });
      b.appendChild(el('span', 'les-t', l.title)); b.appendChild(el('span', 'les-m', l.level + ' · ' + d + '/' + l.ex.length));
      b.addEventListener('click', function () { lessonSel = l.id; renderLearn(); renderLesson(l); }); host.appendChild(b);
    });
    if (!lessonSel) { var first = (D.LESSONS || [])[0]; if (first) { lessonSel = first.id; renderLearn(); renderLesson(first); } }
  }
  function codeBlock(code, runnable) {
    var box = el('div', 'lcode'), pre = el('pre'); pre.appendChild(el('code', null, code)); box.appendChild(pre);
    var a = el('div', 'lcode-a'), load = el('button', 'tbtn small', 'Muharrirga yuklash', { type: 'button' }), run = el('button', 'tbtn small primary', 'Bajarib ko‘rish', { type: 'button' });
    load.addEventListener('click', function () { var p = uniquePath('mashqlar/misol.py'); FS.files[p] = code; persistFS(); openFile(p); toast('Namuna ' + p + ' fayliga yuklandi', 'ok'); });
    run.addEventListener('click', function () { var p = uniquePath('mashqlar/misol.py'); FS.files[p] = code; persistFS(); openFile(p); setTimeout(cmdRun, 120); closeDrawer(); });
    a.appendChild(load); if (runnable) a.appendChild(run); box.appendChild(a); return box;
  }
  function renderLesson(l) {
    var host = $('#lessonView'); host.textContent = ''; host.scrollTop = 0;
    host.appendChild(el('span', 'lv-lvl', l.level)); host.appendChild(el('h3', null, l.title));
    l.intro.forEach(function (t) { host.appendChild(el('p', null, t)); });
    host.appendChild(el('h4', null, 'Namuna kod')); host.appendChild(codeBlock(l.code, true));
    /* test */
    host.appendChild(el('h4', null, 'Python testi'));
    var qz = el('div', 'quiz'), sel = {};
    l.quiz.forEach(function (q, qi) {
      var qb = el('fieldset', 'q'); qb.appendChild(el('legend', null, (qi + 1) + '. ' + q.q));
      q.o.forEach(function (o, oi) { var lab = el('label', 'q-o'), r = el('input', null, null, { type: 'radio', name: l.id + 'q' + qi, value: String(oi) }); r.addEventListener('change', function () { sel[qi] = oi; }); lab.appendChild(r); lab.appendChild(el('span', null, o)); qb.appendChild(lab); });
      qb.appendChild(el('p', 'q-why')); qz.appendChild(qb);
    });
    var res = el('p', 'q-res'), chk = el('button', 'tbtn primary', 'Javoblarni tekshirish', { type: 'button' });
    var prev = PROG.quiz[l.id]; if (prev) res.textContent = 'Oxirgi natija: ' + prev.score + ' / ' + prev.total;
    chk.addEventListener('click', function () {
      var score = 0; $$('.q', qz).forEach(function (qb, qi) {
        var q = l.quiz[qi], why = $('.q-why', qb), ok = sel[qi] === q.a; if (ok) score++;
        qb.classList.toggle('ok', ok); qb.classList.toggle('bad', !ok);
        why.textContent = sel[qi] == null ? 'Javob tanlanmagan. To‘g‘ri javob: ' + q.o[q.a] : (ok ? '✓ To‘g‘ri. ' : '✗ Noto‘g‘ri. To‘g‘ri javob: ' + q.o[q.a] + '. ') + q.why;
      });
      res.textContent = 'Natija: ' + score + ' / ' + l.quiz.length; PROG.quiz[l.id] = { score: score, total: l.quiz.length }; saveProg();
    });
    host.appendChild(qz); host.appendChild(chk); host.appendChild(res);
    /* mashqlar */
    host.appendChild(el('h4', null, 'Amaliy mashqlar'));
    l.ex.forEach(function (e) { host.appendChild(exerciseCard(l, e)); });
  }
  function exPath(e) { return 'mashqlar/' + e.id + '.py'; }
  function exerciseCard(l, e) {
    var card = el('div', 'ex' + (PROG.ex[e.id] ? ' done' : '')), h = el('div', 'ex-h');
    h.appendChild(el('strong', null, e.title)); h.appendChild(el('span', 'ex-st', PROG.ex[e.id] ? '✓ Bajarildi' : 'Bajarilmagan')); card.appendChild(h);
    card.appendChild(el('p', null, e.task));
    var hint = el('p', 'ex-hint', 'Maslahat: ' + e.hint); hint.hidden = true; card.appendChild(hint);
    var a = el('div', 'ex-a'), open = el('button', 'tbtn small', 'Mashqni muharrirda ochish', { type: 'button' }), chk = el('button', 'tbtn small primary', 'Tekshirish', { type: 'button' }), hb = el('button', 'tbtn small', 'Maslahat', { type: 'button' });
    var out = el('div', 'ex-res', null, { 'aria-live': 'polite' });
    open.addEventListener('click', function () { var p = exPath(e); if (!(p in FS.files)) { FS.files[p] = '# Mashq: ' + e.title + '\n# ' + e.task + '\n' + e.starter; persistFS(); } openFile(p); closeDrawer(); });
    hb.addEventListener('click', function () { hint.hidden = !hint.hidden; });
    chk.addEventListener('click', function () {
      var p = exPath(e); if (!(p in FS.files)) { toast('Avval mashqni muharrirda oching va yeching', 'err'); return; }
      if (K.busy) { toast('Python band. Biroz kuting yoki To‘xtatish ni bosing', 'err'); return; }
      if (!K.ready) { toast('Python hali yuklanmoqda…', 'err'); return; }
      saveAll(); var code = FS.files[p]; out.textContent = 'Tekshirilmoqda…'; out.className = 'ex-res'; chk.disabled = true;
      runGrade(code, e).then(function (g) {
        chk.disabled = false; out.textContent = '';
        if (g.fatal) { out.className = 'ex-res bad'; out.appendChild(el('p', null, 'Kod ishlamadi: ' + g.fatal)); var tip = explainError({ type: (g.fatal.split(':')[0] || 'Error'), message: g.fatal }); if (tip && tip.fix) out.appendChild(el('p', 'fix', tip.fix)); return; }
        var pass = g.results.filter(function (r) { return r.ok; }).length, all = g.results.length, okAll = all > 0 && pass === all;
        out.className = 'ex-res ' + (okAll ? 'ok' : 'bad');
        out.appendChild(el('p', 'ex-score', okAll ? '🎉 Barakalla! Mashq to‘g‘ri bajarildi (' + pass + '/' + all + ')' : 'Natija: ' + pass + ' / ' + all + ' tekshiruvdan o‘tdi'));
        var ul = el('ul'); g.results.forEach(function (r) { ul.appendChild(el('li', r.ok ? 'ok' : 'bad', (r.ok ? '✓ ' : '✗ ') + r.msg)); }); out.appendChild(ul);
        if (okAll) { PROG.ex[e.id] = true; saveProg(); card.classList.add('done'); $('.ex-st', card).textContent = '✓ Bajarildi'; var d = $('#learnProg'); renderLearnProgressOnly(); }
      });
    });
    a.appendChild(open); a.appendChild(chk); a.appendChild(hb); card.appendChild(a); card.appendChild(out); return card;
  }
  function renderLearnProgressOnly() {
    var done = Object.keys(PROG.ex).filter(function (k) { return PROG.ex[k]; }).length, tot = totalEx();
    $('#learnProg').style.width = Math.round(done / tot * 100) + '%'; $('#learnProgT').textContent = done + ' / ' + tot + ' mashq bajarildi';
  }
  function runGrade(code, e) {
    return new Promise(function (res) {
      K.gradeCb = res; K.runId++; startBusy('grade');
      K.w.postMessage({ type: 'grade', id: K.runId, code: code, cases: e.cases || [], test: e.test || '', files: FS.files });
    });
  }
  function openDrawer() { $('#learnDrawer').hidden = false; $('#ide').classList.add('drawer-open'); renderLearn(); var c = $('#learnClose'); if (c) c.focus(); }
  function closeDrawer() { $('#learnDrawer').hidden = true; $('#ide').classList.remove('drawer-open'); }

  /* ---------------- ishga tushirish ---------------- */
  function bindUI() {
    fillIcons(doc);
    con.out = $('#conOut'); con.inp = $('#conIn'); con.prompt = $('#conPrompt');
    $$('[data-act]').forEach(function (b) {
      b.addEventListener('click', function () {
        var a = b.getAttribute('data-act');
        ({ newfile: newFile, openfile: openFromComputer, save: cmdSave, run: cmdRun, runsel: cmdRunSel, stop: function () { stopRun('user'); }, restart: cmdRestart, clear: conClear, settings: openSettings, full: toggleFullscreen,
          format: function () { EditorAPI.format(); }, copy: copyActive, download: downloadActive, learn: openDrawer, ai: function () { activateBottom('ai'); $('#aiIn').focus(); }, newfolder: newFolder, upload: openFromComputer })[a]();
      });
    });
    $('#fileIn').addEventListener('change', onFilesPicked);
    con.inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); conSubmit(); }
      else if (e.key === 'ArrowUp' && con.mode === 'repl') { e.preventDefault(); if (con.hi > 0) { con.hi--; con.inp.value = con.hist[con.hi] || ''; } }
      else if (e.key === 'ArrowDown' && con.mode === 'repl') { e.preventDefault(); if (con.hi < con.hist.length) { con.hi++; con.inp.value = con.hist[con.hi] || ''; } }
      else if ((e.ctrlKey || e.metaKey) && e.key === 'c' && K.busy && !con.inp.value) { e.preventDefault(); stopRun('user'); }
    });
    $('#conBox').addEventListener('click', function (e) { if (!window.getSelection().toString() && !e.target.closest('button')) con.inp.focus(); });
    $$('#bottomTabs [role=tab]').forEach(function (t) { t.addEventListener('click', function () { activateBottom(t.getAttribute('data-tab')); }); });
    $$('#rightTabs [role=tab]').forEach(function (t) { t.addEventListener('click', function () { activateRight(t.getAttribute('data-tab')); }); });
    $('#plotClear').addEventListener('click', clearPlots);
    $('#learnClose').addEventListener('click', closeDrawer);
    $$('#learnFilter button').forEach(function (b) { b.addEventListener('click', function () { levelFilter = b.getAttribute('data-lv'); $$('#learnFilter button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); renderLearn(); }); });
    $$('.mnav button').forEach(function (b) { b.addEventListener('click', function () { var v = b.getAttribute('data-v'); if (v === 'learn') { openDrawer(); return; } mobileView(v); if (v === 'console') activateBottom('console'); if (v === 'ai') activateBottom('ai'); if (v === 'vars') activateRight('vars'); if (v === 'plots') activateRight('plots'); }); });
    $$('[data-close-pane]').forEach(function (b) { b.addEventListener('click', function () { var k = b.getAttribute('data-close-pane'); LAYOUT['hide' + k] = true; applyLayout(); }); });
    var pm = $('#panelMenu'), pb = $('#panelBtn');
    pb.addEventListener('click', function (e) { e.stopPropagation(); pm.hidden = !pm.hidden; pb.setAttribute('aria-expanded', pm.hidden ? 'false' : 'true'); });
    doc.addEventListener('click', function (e) { if (!e.target.closest('#panelMenu') && !e.target.closest('#panelBtn')) { pm.hidden = true; pb.setAttribute('aria-expanded', 'false'); } });
    $$('#panelMenu input').forEach(function (i) { i.addEventListener('change', function () { LAYOUT['hide' + i.getAttribute('data-panel')] = !i.checked; applyLayout(); }); });
    $('#varFuncs').addEventListener('change', function (e) { ST.showFuncs = e.target.checked; saveSettings(); renderVars(varRows); });
    $('#varFuncs').checked = ST.showFuncs;
    splitter($('#splitV'), 'x', function () { return LAYOUT.rightW; }, function (v) { LAYOUT.rightW = v; }, 220, function () { return Math.min(700, $('#ide').clientWidth - 360); }, true);
    splitter($('#splitH'), 'y', function () { return LAYOUT.bottomH; }, function (v) { LAYOUT.bottomH = v; }, 110, function () { return $('#ide').clientHeight - 260; }, true);
    splitter($('#splitR'), 'y', function () { return LAYOUT.filesH; }, function (v) { LAYOUT.filesH = v; }, 90, function () { return $('#ide').clientHeight - 340; }, false);
    doc.addEventListener('keydown', function (e) {
      var inIde = e.target && e.target.closest && e.target.closest('#ide');
      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) { if (inIde) { e.preventDefault(); cmdSave(); } }
      else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && inIde && !(e.target.closest && e.target.closest('.monaco-editor'))) { e.preventDefault(); e.shiftKey ? cmdRunSel() : cmdRun(); }
    });
    doc.addEventListener('fullscreenchange', function () { $('#ide').classList.toggle('is-full', !!doc.fullscreenElement); });
    window.addEventListener('beforeunload', function () { try { saveAll(); } catch (e) {} });
    doc.addEventListener('visibilitychange', function () { if (doc.hidden) { try { saveAll(); } catch (e) {} } });
  }
  function init() {
    loadFS(); bindUI(); applyLayout(); applySettings(); mobileView('editor'); renderTree(); renderPlots(); renderVars([]); initAI();
    var o = jget('ais_ide_open', null), startTabs = o && o.tabs ? o.tabs.filter(function (p) { return p in FS.files; }) : [];
    if (!startTabs.length) startTabs = ['main.py'];
    tabs = []; startTabs.forEach(function (p) { tabs.push(p); }); active = (o && o.active && o.active in FS.files) ? o.active : tabs[0];
    renderTabs();
    startKernel(); initEditor();
    whenEditor(function () { EditorAPI.options(); tabs.forEach(function (p) { EditorAPI.ensure(p); }); EditorAPI.show(active); renderTabs(); $('#edLoad').hidden = true; });
    var hash = location.hash.replace('#', ''); if (hash === 'learn') openDrawer();
    window.AIS_IDE = { runCode: runCode, runGrade: runGrade, aiTask: aiTask, stopRun: stopRun, FS: FS, K: K, EditorAPI: EditorAPI, explainError: explainError, openFile: openFile, getState: function () { return { ready: K.ready, busy: K.busy, canBlock: K.canBlock, active: active, tabs: tabs, plots: plots.length, vars: varRows }; } };
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
