/* AI SCHOOL PYTHON IDE — Pyodide ishchisi (Web Worker).
   Python kodi shu yerda, brauzer ichida bajariladi; interfeys qotib qolmaydi.
   Himoya qatlamlari: tarmoq/Worker/XHR foydalanuvchi kodi uchun yopiladi, chiqish hajmi cheklanadi,
   `js`/`pyodide` modullarini foydalanuvchi kodidan import qilish taqiqlanadi.
   DIQQAT: bu to'liq sandbox EMAS — bu faqat foydalanuvchining o'z brauzeri ichidagi qo'shimcha to'siqlar. */
'use strict';

var post = self.postMessage.bind(self);
var py = null, intBuf = null, inFlag = null, inData = null, canBlock = false;
var outBuf = '', outKind = 'out', outLast = 0, outTotal = 0, truncated = false;
var OUT_MAX = 2 * 1024 * 1024;
var NET = ['fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'Worker', 'SharedWorker', 'importScripts', 'indexedDB', 'caches', 'BroadcastChannel'];
var saved = {}, closed = false;

function saveNet() {
  NET.forEach(function (n) {
    var own = Object.getOwnPropertyDescriptor(self, n);
    saved[n] = { own: own || null, val: self[n] };
  });
}
function closeNet() {
  if (closed) return; closed = true;
  NET.forEach(function (n) {
    try {
      var v = n === 'fetch' ? function () { return Promise.reject(new TypeError('Tarmoq IDE ichida o‘chirilgan')); } : undefined;
      Object.defineProperty(self, n, { value: v, configurable: true, writable: true });
    } catch (e) {}
  });
}
function openNet() {
  if (!closed) return; closed = false;
  NET.forEach(function (n) {
    try {
      var s = saved[n];
      if (s.own) Object.defineProperty(self, n, s.own); else delete self[n];
      if (self[n] === undefined && s.val !== undefined) Object.defineProperty(self, n, { value: s.val, configurable: true, writable: true });
    } catch (e) {}
  });
}

function flush() {
  if (!outBuf) return;
  post({ type: 'out', kind: outKind, text: outBuf });
  outBuf = ''; outLast = performance.now();
}
self.ais_flush = function () { flush(); };
self.ais_out = function (kind, text) {
  if (outTotal > OUT_MAX) {
    if (!truncated) { truncated = true; flush(); post({ type: 'out', kind: 'sys', text: '\n[Chiqish hajmi cheklovga yetdi (2 MB). Keyingi chiqish ko‘rsatilmaydi.]\n' }); }
    return;
  }
  outTotal += text.length;
  if (kind !== outKind && outBuf) flush();
  outKind = kind; outBuf += text;
  var now = performance.now();
  if (outBuf.length > 8192 || now - outLast > 40) flush();
};
self.ais_plot = function (b64) { flush(); post({ type: 'plot', png: b64 }); };
self.ais_input = function (prompt) {
  flush();
  if (!canBlock) return null;
  Atomics.store(inFlag, 0, 0);
  post({ type: 'input', prompt: String(prompt) });
  for (;;) {
    var r = Atomics.wait(inFlag, 0, 0, 250);
    if (r !== 'timed-out') break;
  }
  var state = Atomics.load(inFlag, 0), len = Atomics.load(inFlag, 1);
  Atomics.store(inFlag, 0, 0);
  if (state === 2) return null;
  var copy = new Uint8Array(len);
  for (var i = 0; i < len; i++) copy[i] = inData[i];
  return new TextDecoder().decode(copy);
};
self.ais_can_block = function () { return canBlock; };

var HELPER = String.raw`
import sys, io, builtins, os, time, ast, traceback, json, base64, difflib, types, re, warnings, codeop, shutil, importlib, reprlib, pprint
import js

os.environ['MPLBACKEND'] = 'agg'
warnings.filterwarnings('ignore', message='FigureCanvasAgg is non-interactive')

WORK = '/work'
USER_NAMES = set(['<console>', '<selection>', 'mashq.py'])
_out = js.ais_out
_input_js = js.ais_input
_flush = js.ais_flush
_plot = js.ais_plot
_can_block = js.ais_can_block
_BLOCKED = set(['js', 'pyodide_js', 'micropip', 'pyodide', '_pyodide', '_pyodide_core', 'pyodide_http'])
_orig_import = builtins.__import__

def _guard_import(name, globals=None, locals=None, fromlist=(), level=0):
    if level == 0 and name.split('.')[0] in _BLOCKED:
        try:
            fn = sys._getframe(1).f_code.co_filename
        except Exception:
            fn = ''
        if fn in USER_NAMES or fn.startswith(WORK):
            raise ImportError("'%s' moduli xavfsizlik sababli IDE ichida taqiqlangan" % name.split('.')[0])
    return _orig_import(name, globals, locals, fromlist, level)
builtins.__import__ = _guard_import

class _Stream(io.TextIOBase):
    def __init__(self, kind):
        self._k = kind
    def writable(self):
        return True
    def isatty(self):
        return False
    @property
    def encoding(self):
        return 'utf-8'
    def write(self, s):
        if not isinstance(s, str):
            s = str(s)
        _out(self._k, s)
        return len(s)
    def flush(self):
        pass

sys.stdout = _Stream('out')
sys.stderr = _Stream('err')

def _input(prompt=''):
    prompt = '' if prompt is None else str(prompt)
    r = _input_js(prompt)
    if r is None:
        if not _can_block():
            raise EOFError("input() hozir bu rejimda ishlamaydi: sahifani yangilang (Ctrl+F5), shunda to'liq rejim yoqiladi.")
        raise KeyboardInterrupt
    return str(r)
builtins.input = _input

_real_sleep = time.sleep
def _sleep(s):
    _flush()
    _real_sleep(s)
time.sleep = _sleep

def _clean_modules():
    for m in list(sys.modules):
        f = getattr(sys.modules[m], '__file__', None)
        if f and str(f).startswith(WORK):
            del sys.modules[m]

def _safe_path(p):
    p = os.path.normpath(p.replace('\\', '/')).lstrip('/')
    if p.startswith('..') or p == '.':
        return None
    return os.path.join(WORK, p)

_snapshot = {}
def sync_files(files):
    global _snapshot
    shutil.rmtree(WORK, ignore_errors=True)
    os.makedirs(WORK, exist_ok=True)
    _snapshot = {}
    for p, c in files.items():
        full = _safe_path(p)
        if not full:
            continue
        os.makedirs(os.path.dirname(full), exist_ok=True)
        with open(full, 'w', encoding='utf-8', newline='') as f:
            f.write(c)
        _snapshot[os.path.relpath(full, WORK)] = c
    os.chdir(WORK)
    if WORK not in sys.path:
        sys.path.insert(0, WORK)
    importlib.invalidate_caches()
    _clean_modules()

def diff_files():
    now = {}
    for root, dirs, fs in os.walk(WORK):
        dirs[:] = [d for d in dirs if d != '__pycache__']
        for fn in fs:
            full = os.path.join(root, fn)
            rel = os.path.relpath(full, WORK)
            try:
                if os.path.getsize(full) > 300000:
                    continue
                with open(full, 'r', encoding='utf-8', newline='') as f:
                    now[rel] = f.read()
            except Exception:
                continue
    ch = {}
    for rel, c in now.items():
        if _snapshot.get(rel) != c:
            ch[rel] = c
    for rel in _snapshot:
        if rel not in now:
            ch[rel] = None
    return ch

def _collect_plots():
    mp = sys.modules.get('matplotlib.pyplot')
    if mp is None:
        return
    for n in list(mp.get_fignums()):
        try:
            fig = mp.figure(n)
            buf = io.BytesIO()
            fig.savefig(buf, format='png', dpi=110, bbox_inches='tight', facecolor=fig.get_facecolor())
            _plot(base64.b64encode(buf.getvalue()).decode())
        except Exception as e:
            _out('err', 'Grafikni chizishda xato: %s\n' % e)
    try:
        mp.close('all')
    except Exception:
        pass

def prepare(code):
    if re.search(r'matplotlib|pylab', code):
        import matplotlib
        matplotlib.use('agg')
        import matplotlib.pyplot as plt
        plt.show = lambda *a, **k: _collect_plots()

def _hint_name(ev, g):
    msg = str(ev)
    m = re.search(r"name '(\w+)' is not defined", msg)
    if not m:
        return None
    pool = list(g.keys()) + dir(builtins)
    c = difflib.get_close_matches(m.group(1), pool, n=1, cutoff=0.6)
    return c[0] if c else None

def _fmt(et, ev, tb, filename, g):
    nxt = tb.tb_next if tb is not None else None
    if issubclass(et, SyntaxError) and nxt is None:
        text = ''.join(traceback.format_exception_only(et, ev))
    else:
        text = ''.join(traceback.format_exception(et, ev, nxt))
    line = None
    if isinstance(ev, SyntaxError):
        line = ev.lineno
    else:
        t = nxt
        while t is not None:
            if t.tb_frame.f_code.co_filename in (filename, '<console>', '<selection>', 'mashq.py'):
                line = t.tb_lineno
            t = t.tb_next
    _out('err', text if text.endswith('\n') else text + '\n')
    return {'type': et.__name__, 'message': str(ev), 'line': line, 'name_hint': _hint_name(ev, g) if et is NameError else None,
            'col': getattr(ev, 'offset', None) if isinstance(ev, SyntaxError) else None}

def run(code, filename):
    g = sys.modules['__main__'].__dict__
    USER_NAMES.add(filename)
    t0 = time.perf_counter()
    err = None
    try:
        co = compile(code, filename, 'exec')
        exec(co, g)
    except SystemExit as e:
        _out('sys', "\n[Dastur sys.exit(%s) bilan tugadi]\n" % (e.code,))
    except KeyboardInterrupt:
        err = {'type': 'KeyboardInterrupt', 'message': '', 'line': None}
    except BaseException:
        et, ev, tb = sys.exc_info()
        err = _fmt(et, ev, tb, filename, g)
    finally:
        try:
            _collect_plots()
        except Exception:
            pass
    return json.dumps({'err': err, 'ms': round((time.perf_counter() - t0) * 1000, 1)})

_rbuf = []
def repl(line):
    g = sys.modules['__main__'].__dict__
    _rbuf.append(line)
    src = '\n'.join(_rbuf)
    try:
        co = codeop.compile_command(src, '<console>', 'single')
    except (SyntaxError, OverflowError, ValueError):
        _rbuf.clear()
        et, ev, tb = sys.exc_info()
        _fmt(et, ev, tb, '<console>', g)
        return 'error'
    if co is None:
        return 'more'
    _rbuf.clear()
    try:
        exec(co, g)
    except SystemExit:
        pass
    except KeyboardInterrupt:
        _out('sys', 'KeyboardInterrupt\n')
    except BaseException:
        et, ev, tb = sys.exc_info()
        _fmt(et, ev, tb, '<console>', g)
        _collect_plots()
        return 'error'
    _collect_plots()
    return 'ok'

def repl_reset():
    _rbuf.clear()

_R = reprlib.Repr()
_R.maxstring = 80; _R.maxother = 80; _R.maxlist = 6; _R.maxdict = 4; _R.maxtuple = 6; _R.maxset = 6; _R.maxlevel = 2

def _size(v):
    try:
        if hasattr(v, 'shape') and not callable(v.shape):
            return 'x'.join(str(x) for x in v.shape) if len(v.shape) else '1'
        if isinstance(v, (list, tuple, dict, set, frozenset, str, bytes)):
            return str(len(v))
    except Exception:
        pass
    return ''

def _short(v):
    try:
        mod = type(v).__module__
        if mod.startswith('pandas'):
            n = type(v).__name__
            if hasattr(v, 'shape'):
                return '%s (%s)' % (n, ' x '.join(str(x) for x in v.shape))
        if mod.startswith('numpy') and hasattr(v, 'dtype') and hasattr(v, 'shape') and len(getattr(v, 'shape', ())) > 0:
            return 'array of %s, shape %s' % (v.dtype, tuple(v.shape))
        if callable(v) and hasattr(v, '__name__') and not isinstance(v, type):
            return '<funksiya %s>' % v.__name__
        if isinstance(v, type):
            return '<sinf %s>' % v.__name__
        s = _R.repr(v)
        return s.replace('\n', ' ')[:140]
    except Exception:
        return '<ko‘rsatib bo‘lmaydi>'

def _expandable(v):
    return isinstance(v, (list, tuple, dict, set, frozenset)) and len(v) > 0

def _row(k, v):
    kind = 'var'
    if isinstance(v, type):
        kind = 'class'
    elif isinstance(v, (types.FunctionType, types.BuiltinFunctionType, types.MethodType)):
        kind = 'func'
    return {'name': str(k), 'type': type(v).__name__, 'size': _size(v), 'value': _short(v), 'kind': kind, 'exp': _expandable(v)}

_HIDDEN = {}
for _k in ('js', 'WORK', 'USER_NAMES'):
    _o = sys.modules['__main__'].__dict__.get(_k)
    if _o is not None:
        _HIDDEN[_k] = _o

def variables():
    g = sys.modules['__main__'].__dict__
    rows = []
    for k, v in list(g.items()):
        if k.startswith('_') or isinstance(v, types.ModuleType):
            continue
        if k in _HIDDEN and _HIDDEN[k] is v:
            continue
        rows.append(_row(k, v))
    return json.dumps(rows)

def _children(obj):
    if isinstance(obj, dict):
        return [(repr(k), v) for k, v in list(obj.items())[:200]]
    if isinstance(obj, (list, tuple)):
        return [('[%d]' % i, v) for i, v in enumerate(obj[:200])]
    if isinstance(obj, (set, frozenset)):
        return [('{%d}' % i, v) for i, v in enumerate(list(obj)[:200])]
    return []

def _resolve(path):
    g = sys.modules['__main__'].__dict__
    obj = g[path[0]]
    for i in path[1:]:
        obj = _children(obj)[i][1]
    return obj

def detail(path_json):
    path = json.loads(path_json)
    obj = _resolve(path)
    kids = [dict(_row(n, v), name=n) for n, v in _children(obj)]
    try:
        mod = type(obj).__module__
        if mod.startswith('pandas') and hasattr(obj, 'to_string'):
            text = obj.to_string(max_rows=60, max_cols=20)
        elif mod.startswith('numpy') and hasattr(obj, 'shape'):
            import numpy as np
            text = np.array2string(obj, threshold=400, edgeitems=4)
        else:
            text = pprint.pformat(obj, width=70, compact=True)
    except Exception as e:
        text = repr(obj)
    return json.dumps({'children': kids, 'text': text[:20000]})

def check(code):
    try:
        compile(code, 'main.py', 'exec')
        return 'null'
    except SyntaxError as e:
        return json.dumps({'line': e.lineno or 1, 'col': e.offset or 1, 'endLine': getattr(e, 'end_lineno', None) or e.lineno or 1,
                           'endCol': getattr(e, 'end_offset', None) or (e.offset or 1) + 1, 'msg': e.msg, 'type': type(e).__name__})
    except Exception as e:
        return json.dumps({'line': 1, 'col': 1, 'endLine': 1, 'endCol': 2, 'msg': str(e), 'type': type(e).__name__})

def analyze(code):
    try:
        tree = ast.parse(code)
    except SyntaxError as e:
        return json.dumps({'error': 'Sintaksis xatosi (%d-qator): %s' % (e.lineno or 0, e.msg)})
    funcs, classes, imports, loops, ifs, prints, inputs, tries, comps = [], [], set(), 0, 0, 0, 0, 0, 0
    tips = []
    for n in ast.walk(tree):
        if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef)):
            funcs.append('%s(%s)' % (n.name, ', '.join(a.arg for a in n.args.args)))
        elif isinstance(n, ast.ClassDef):
            classes.append(n.name)
        elif isinstance(n, ast.Import):
            for a in n.names: imports.add(a.name.split('.')[0])
        elif isinstance(n, ast.ImportFrom):
            if n.module: imports.add(n.module.split('.')[0])
        elif isinstance(n, (ast.For, ast.While)):
            loops += 1
        elif isinstance(n, ast.If):
            ifs += 1
        elif isinstance(n, ast.Try):
            tries += 1
        elif isinstance(n, (ast.ListComp, ast.DictComp, ast.SetComp, ast.GeneratorExp)):
            comps += 1
        elif isinstance(n, ast.Call) and isinstance(n.func, ast.Name):
            if n.func.id == 'print': prints += 1
            elif n.func.id == 'input': inputs += 1
    for n in ast.walk(tree):
        if isinstance(n, ast.For) and isinstance(n.iter, ast.Call) and isinstance(n.iter.func, ast.Name) and n.iter.func.id == 'range' \
           and n.iter.args and isinstance(n.iter.args[0], ast.Call) and isinstance(n.iter.args[0].func, ast.Name) and n.iter.args[0].func.id == 'len':
            tips.append("%d-qator: 'for i in range(len(x))' o‘rniga 'for el in x' yoki 'for i, el in enumerate(x)' yozing — qisqaroq va tezroq." % n.lineno)
        if isinstance(n, ast.Compare):
            for op, c in zip(n.ops, n.comparators):
                if isinstance(op, (ast.Eq, ast.NotEq)) and isinstance(c, ast.Constant) and c.value in (True, False, None) and isinstance(c.value, (bool, type(None))):
                    tips.append("%d-qator: 'x == %r' o‘rniga 'x is %r' (yoki shunchaki 'if x:') ishlating." % (n.lineno, c.value, c.value))
        if isinstance(n, (ast.For, ast.While)):
            for b in ast.walk(n):
                if isinstance(b, ast.AugAssign) and isinstance(b.op, ast.Add) and isinstance(b.value, (ast.Constant, ast.JoinedStr)) \
                   and isinstance(getattr(b.value, 'value', ''), str):
                    tips.append("%d-qator: siklda matnni '+=' bilan yig‘ish sekin; ro‘yxatga yig‘ib '\"\".join(...)' ishlating." % b.lineno)
                    break
        if isinstance(n, ast.For) and len(n.body) == 1 and isinstance(n.body[0], ast.Expr) and isinstance(n.body[0].value, ast.Call) \
           and isinstance(n.body[0].value.func, ast.Attribute) and n.body[0].value.func.attr == 'append':
            tips.append("%d-qator: bunday 'append' sikli o‘rniga list comprehension ishlatsa bo‘ladi: [ifoda for x in ...]." % n.lineno)
        if isinstance(n, ast.ExceptHandler) and n.type is None:
            tips.append("%d-qator: yalang 'except:' barcha xatoni yutadi; aniq xato turini yozing (masalan 'except ValueError:')." % n.lineno)
        if isinstance(n, ast.FunctionDef):
            for d in n.args.defaults:
                if isinstance(d, (ast.List, ast.Dict, ast.Set)):
                    tips.append("%d-qator: funksiya argumentida o‘zgaruvchan boshlang‘ich qiymat ([] yoki {}) xavfli; None qo‘ying va ichida yarating." % n.lineno)
    names = {n.id for n in ast.walk(tree) if isinstance(n, ast.Name) and isinstance(n.ctx, ast.Store)}
    return json.dumps({'funcs': funcs, 'classes': classes, 'imports': sorted(imports), 'loops': loops, 'ifs': ifs, 'prints': prints,
                       'inputs': inputs, 'tries': tries, 'comps': comps, 'vars': sorted(names)[:30], 'tips': tips[:8]})

def grade(code, cases_json, test, mode_json):
    cases = json.loads(cases_json) or [{'inputs': []}]
    results = []
    last_ns = None
    last_out = ''
    fatal = None
    for ci, case in enumerate(cases):
        ns = {'__name__': '__main__'}
        buf = io.StringIO()
        it = iter(case.get('inputs', []))
        old_out, old_err, old_in = sys.stdout, sys.stderr, builtins.input
        def fake_input(prompt=''):
            buf.write(str(prompt))
            try:
                v = next(it)
            except StopIteration:
                raise EOFError('Mashq uchun kiritish qiymatlari tugadi: kodingiz kutilganidan ko‘p input() so‘rayapti.')
            buf.write(str(v) + '\n')
            return str(v)
        sys.stdout = sys.stderr = buf
        builtins.input = fake_input
        try:
            exec(compile(code, 'mashq.py', 'exec'), ns)
        except BaseException as e:
            sys.stdout, sys.stderr, builtins.input = old_out, old_err, old_in
            line = None
            tb = e.__traceback__
            while tb is not None:
                if tb.tb_frame.f_code.co_filename == 'mashq.py':
                    line = tb.tb_lineno
                tb = tb.tb_next
            fatal = '%s: %s%s' % (type(e).__name__, e, (' (%d-qator)' % line) if line else '')
            break
        finally:
            sys.stdout, sys.stderr, builtins.input = old_out, old_err, old_in
        out = buf.getvalue()
        last_ns, last_out = ns, out
        if 'expect' in case:
            exp = case['expect']
            ok = exp.lower().replace(' ', '') in out.lower().replace(' ', '')
            label = case.get('label') or ('Kiritish %s uchun chiqishda %r bo‘lishi kerak' % (case.get('inputs'), exp))
            results.append({'ok': ok, 'msg': label})
    if fatal is None and test and last_ns is not None:
        def ok_(cond, msg):
            results.append({'ok': bool(cond), 'msg': msg})
        env = dict(last_ns)
        env.update({'out': last_out, 'ns': last_ns, 'ok': ok_})
        old = sys.stdout
        sys.stdout = io.StringIO()
        try:
            exec(compile(test, 'test.py', 'exec'), env)
        except BaseException as e:
            results.append({'ok': False, 'msg': 'Tekshiruv paytida xato: %s: %s' % (type(e).__name__, e)})
        finally:
            sys.stdout = old
    try:
        _collect_plots()
    except Exception:
        pass
    return json.dumps({'results': results, 'fatal': fatal, 'out': last_out[:2000]})
`;

function status(state, text) { post({ type: 'status', state: state, text: text || '' }); }

async function ensurePackages(code) {
  openNet();
  try {
    var want = [];
    if (/pandas/.test(code) && /\.(plot|hist|scatter|bar|boxplot)\s*\(/.test(code)) want.push('matplotlib');
    var cb = function (m) { flush(); post({ type: 'out', kind: 'sys', text: String(m) + '\n' }); };
    await py.loadPackagesFromImports(code, { messageCallback: cb, errorCallback: cb });
    if (want.length) await py.loadPackage(want, { messageCallback: cb, errorCallback: cb });
  } finally { closeNet(); }
}

function resetOut() { outBuf = ''; outTotal = 0; truncated = false; outLast = 0; outKind = 'out'; }

function runPy(expr, vars) {
  Object.keys(vars || {}).forEach(function (k) { py.globals.set(k, vars[k]); });
  return py.runPython(expr);
}

function toPyFiles(files) {
  var d = py.toPy(files || {});
  return d;
}

self.onmessage = async function (ev) {
  var m = ev.data || {};
  try {
    if (m.type === 'init') {
      saveNet();
      var base = m.pyodide;
      if (m.intSab && m.inSab) {
        intBuf = new Int32Array(m.intSab);
        inFlag = new Int32Array(m.inSab, 0, 2);
        inData = new Uint8Array(m.inSab, 8);
        canBlock = true;
      }
      status('loading', 'Python yuklanmoqda…');
      importScripts(base + 'pyodide.js');
      py = await self.loadPyodide({ indexURL: base });
      if (intBuf) py.setInterruptBuffer(intBuf);
      py.runPython(HELPER);
      post({ type: 'ready', version: py.version, canBlock: canBlock });
      closeNet();
      try { self.postMessage = undefined; } catch (e) {}
      status('ready', 'Tayyor');
      return;
    }
    if (!py) return;
    if (m.type === 'run' || m.type === 'grade') {
      resetOut();
      if (intBuf) intBuf[0] = 0;
      status('running', m.type === 'run' ? 'Bajarilmoqda…' : 'Tekshirilmoqda…');
      var res;
      try {
        if (m.files) { py.globals.set('_a_files', py.toPy(m.files)); py.runPython('sync_files(dict(_a_files))'); py.globals.delete('_a_files'); }
        await ensurePackages(m.code);
        if (intBuf) intBuf[0] = 0;
        status('running', m.type === 'run' ? 'Bajarilmoqda…' : 'Tekshirilmoqda…');
        py.globals.set('_a_code', m.code);
        py.runPython('prepare(_a_code)');
        if (m.type === 'run') {
          py.globals.set('_a_fn', m.filename || 'main.py');
          res = py.runPython('run(_a_code, _a_fn)');
        } else {
          py.globals.set('_a_cases', JSON.stringify(m.cases || []));
          py.globals.set('_a_test', m.test || '');
          res = py.runPython('grade(_a_code, _a_cases, _a_test, "{}")');
        }
        flush();
        var payload = { type: 'done', id: m.id, kind: m.type };
        if (m.type === 'run') {
          var r = JSON.parse(res); payload.err = r.err; payload.ms = r.ms;
          payload.vars = JSON.parse(py.runPython('variables()'));
          payload.changes = JSON.parse(py.runPython('import json as _j\n_j.dumps(diff_files())'));
        } else { payload.grade = JSON.parse(res); }
        post(payload);
      } catch (e) {
        flush();
        post({ type: 'done', id: m.id, kind: m.type, fatal: String(e && e.message || e) });
      }
      status('ready', 'Tayyor');
      return;
    }
    if (m.type === 'repl') {
      resetOut(); if (intBuf) intBuf[0] = 0;
      status('running', 'Bajarilmoqda…');
      var st = 'error';
      try {
        if (m.line && /(^|\n)\s*(import|from)\s/.test(m.line)) await ensurePackages(m.line);
        py.globals.set('_a_line', m.line);
        st = py.runPython('repl(_a_line)');
        if (st === 'ok') py.runPython('prepare("")');
      } catch (e) { post({ type: 'out', kind: 'err', text: String(e.message || e) + '\n' }); }
      flush();
      var v = [];
      try { v = JSON.parse(py.runPython('variables()')); } catch (e) {}
      post({ type: 'repl-done', status: st, vars: v });
      status('ready', 'Tayyor');
      return;
    }
    if (m.type === 'repl-reset') { py.runPython('repl_reset()'); return; }
    if (m.type === 'check') {
      py.globals.set('_a_code', m.code);
      post({ type: 'check', id: m.id, res: JSON.parse(py.runPython('check(_a_code)')) });
      return;
    }
    if (m.type === 'analyze') {
      py.globals.set('_a_code', m.code);
      post({ type: 'analyze', id: m.id, res: JSON.parse(py.runPython('analyze(_a_code)')) });
      return;
    }
    if (m.type === 'detail') {
      py.globals.set('_a_path', JSON.stringify(m.path));
      post({ type: 'detail', id: m.id, res: JSON.parse(py.runPython('detail(_a_path)')) });
      return;
    }
  } catch (e) {
    post({ type: 'fatal', message: String(e && e.message || e) });
  }
};
