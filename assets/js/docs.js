/* AI School — sertifikat va diplom dizayni hamda PDF yaratish.
 *
 * Bitta chizish kodi ham ko'rib chiqish (preview), ham PDF uchun ishlatiladi, shuning uchun ular bir xil bo'ladi.
 * Hamma o'lcham MILLIMETRDA. Matn hech qachon ramkadan chiqmaydi: uzun matn avtomatik kichraytiriladi,
 * sig'masa so'nggi qatori "…" bilan qisqartiriladi.
 *
 * Ochiq API:  AISDocs.draw(canvas, doc, pageIndex, dpi) -> Promise
 *             AISDocs.pageCount(doc)  -> 1 (sertifikat) | 2 (diplom)
 *             AISDocs.pdf(doc)        -> Promise<Blob>   (300 DPI, chop etishga tayyor)
 *             AISDocs.verifyUrl(token), AISDocs.PRESETS, AISDocs.fmtDate(...)
 */
(function (root) {
  'use strict';

  /* ---------------- brend ranglari ---------------- */
  var NAVY = '#07142F', NAVY2 = '#0B1F46', NAVY3 = '#12306B', GOLD = '#E3A834', GOLD_D = '#9A6F1B', GOLD_L = '#F7E3A3';
  var INK = '#0B1B33', GRAY = '#5C6A82', LGRAY = '#E9EDF3', CREAM = '#FBF6E9', WHITE = '#FFFFFF';
  var HOST = 'ai-school.uz';
  var A4 = { w: 210, h: 297 };

  /* ---------------- shriftlar (docs.css da o'z serverimizdan yuklanadi) ---------------- */
  var SERIF = '"Playfair Display", "Times New Roman", serif';
  var BODY = '"Cormorant Garamond", "Playfair Display", "Times New Roman", serif';
  var SANS = '"Onest", "Segoe UI", Arial, sans-serif';
  var FONT_SPECS = ['700 20px "Playfair Display"', '900 20px "Playfair Display"', 'italic 400 20px "Playfair Display"',
    '500 20px "Cormorant Garamond"', '600 20px "Cormorant Garamond"', 'italic 500 20px "Cormorant Garamond"', 'italic 600 20px "Cormorant Garamond"',
    '500 20px "Onest"', '600 20px "Onest"'];
  var SAMPLE = "AaBbOoGgʻʼ ‘’ Аб Ğş";

  /* ---------------- matnlar ---------------- */
  var MONTHS_UZ = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
  var MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function fmtDate(s, lang) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); if (!m) return s || '';
    var d = +m[3], mo = +m[2] - 1, y = m[1];
    if (lang === 'en') return d + ' ' + MONTHS_EN[mo] + ' ' + y;
    return d + ' ' + MONTHS_UZ[mo] + ' ' + y;
  }

  /* Standart matnlar. Ma'lumotlar bazasidagi document_templates.design_settings ularning ustidan yoziladi. */
  var DEFAULTS = {
    certificate_computer: {
      org: 'SUNʼIY INTELLEKT VA DASTURLASH MARKAZI', org_en: 'ARTIFICIAL INTELLIGENCE AND PROGRAMMING CENTER',
      title: 'KOMPYUTER SAVODXONLIGI BOʻYICHA SERTIFIKAT', title_en: 'CERTIFICATE IN COMPUTER LITERACY',
      course: 'Kompyuter savodxonligi', course_en: 'Computer Literacy',
      teacher: 'Ergashev Muxriddin', teacher_en: 'Mukhriddin Ergashev'
    },
    certificate_ai: {
      org: 'SUNʼIY INTELLEKT VA DASTURLASH MARKAZI', org_en: 'ARTIFICIAL INTELLIGENCE AND PROGRAMMING CENTER',
      title: 'SUNʼIY INTELLEKT BOʻYICHA SERTIFIKAT', title_en: 'CERTIFICATE IN ARTIFICIAL INTELLIGENCE',
      course: 'Sunʼiy intellekt', course_en: 'Artificial Intelligence',
      teacher: 'Ergashev Muxriddin', teacher_en: 'Mukhriddin Ergashev'
    },
    certificate_general: {
      org: 'SUNʼIY INTELLEKT VA DASTURLASH MARKAZI', org_en: 'ARTIFICIAL INTELLIGENCE AND PROGRAMMING CENTER',
      title: 'SERTIFIKAT', title_en: 'CERTIFICATE',
      course: '', course_en: '',
      teacher: 'Ergashev Muxriddin', teacher_en: 'Mukhriddin Ergashev'
    },
    diploma: {
      org: 'SUNʼIY INTELLEKT VA DASTURLASH MARKAZI', org_en: 'ARTIFICIAL INTELLIGENCE AND PROGRAMMING CENTER',
      director: 'Ergashev Muxriddin', director_en: 'Mukhriddin Ergashev'
    }
  };

  /* Diplom yo'nalishlari (admin formasida tayyor tanlov; matnni tahrirlash mumkin). */
  var PRESETS = [
    {
      key: 'computer', program: 'Kompyuter savodxonligi', program_en: 'Computer Literacy',
      outcomes: 'Kompyuter va Windows operatsion tizimida erkin ishlash\nFayllar va papkalarni boshqarish, klaviaturada tez yozish\nMicrosoft Word, Excel va PowerPoint dasturlarida hujjat, jadval va taqdimot tayyorlash\nInternetdan xavfsiz foydalanish, elektron pochta bilan ishlash',
      outcomes_en: 'Confident work with the computer and the Windows operating system\nManaging files and folders, fast touch typing\nCreating documents, spreadsheets and presentations in Microsoft Word, Excel and PowerPoint\nSafe use of the internet and e-mail'
    },
    {
      key: 'ai', program: 'Sunʼiy intellekt', program_en: 'Artificial Intelligence',
      outcomes: 'Sunʼiy intellekt va mashinaviy oʻrganish asoslari\nNeyron tarmoqlar va maʼlumotlar tahlili tushunchalari\nSunʼiy intellekt vositalaridan amaliy masalalarda foydalanish\nOʻz loyihasini yaratish va himoya qilish',
      outcomes_en: 'Fundamentals of artificial intelligence and machine learning\nBasics of neural networks and data analysis\nApplying AI tools to practical tasks\nBuilding and presenting an independent project'
    },
    {
      key: 'python', program: 'Python dasturlash', program_en: 'Python Programming',
      outcomes: 'Python tilida dasturlash asoslari: oʻzgaruvchilar, shartlar, tsikllar, funksiyalar\nTelegram botlar va veb-ilovalar yaratish\nAvtomatlashtirish va maʼlumotlarni qayta ishlash\nAmaliy loyiha ustida mustaqil ishlash',
      outcomes_en: 'Python fundamentals: variables, conditions, loops and functions\nBuilding Telegram bots and web applications\nAutomation and data processing\nIndependent work on a practical project'
    }
  ];

  function verifyUrl(token) { return 'https://' + HOST + '/verify/' + token; }

  /* ---------------- yordamchilar ---------------- */
  function rng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function mk(w, h) {
    if (typeof document !== 'undefined') { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    return root.__AIS_createCanvas(w, h);
  }
  function goldGrad(ctx, x0, y0, x1, y1) {
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, GOLD_D); g.addColorStop(0.28, GOLD); g.addColorStop(0.5, GOLD_L); g.addColorStop(0.72, GOLD); g.addColorStop(1, GOLD_D);
    return g;
  }
  function font(style, weight, size, family) { return (style ? style + ' ' : '') + weight + ' ' + size + 'px ' + family; }
  function setFont(ctx, spec) { ctx.font = font(spec.style, spec.weight, spec.size, spec.family); }

  /* Harflar orasi ochiq (tracking) matn: o'rtaga yoki chapga */
  function trackWidth(ctx, text, sp) { var w = 0; for (var i = 0; i < text.length; i++) w += ctx.measureText(text[i]).width + (i < text.length - 1 ? sp : 0); return w; }
  function trackText(ctx, text, x, y, sp, align) {
    var w = trackWidth(ctx, text, sp), cx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x, a = ctx.textAlign;
    ctx.textAlign = 'left';
    for (var i = 0; i < text.length; i++) { ctx.fillText(text[i], cx, y); cx += ctx.measureText(text[i]).width + sp; }
    ctx.textAlign = a;
  }
  /* Bir qatorli matnni kenglikka sig'dirish (kichraytirish) */
  function fitOne(ctx, text, spec, maxW, minSize, sp) {
    var s = spec.size, o = { style: spec.style, weight: spec.weight, family: spec.family, size: s };
    for (; s >= minSize; s -= 0.25) { o.size = s; setFont(ctx, o); var w = sp ? trackWidth(ctx, text, sp * (s / spec.size)) : ctx.measureText(text).width; if (w <= maxW) return { size: s, fits: true, sp: sp ? sp * (s / spec.size) : 0 }; }
    o.size = minSize; setFont(ctx, o); return { size: minSize, fits: false, sp: sp ? sp * (minSize / spec.size) : 0 };
  }
  function wrapLines(ctx, text, maxW) {
    var out = [], paras = String(text).split('\n');
    paras.forEach(function (p) {
      var words = p.split(/\s+/).filter(Boolean), line = '';
      if (!words.length) { out.push(''); return; }
      words.forEach(function (w) {
        var t = line ? line + ' ' + w : w;
        if (ctx.measureText(t).width <= maxW || !line) line = t; else { out.push(line); line = w; }
      });
      out.push(line);
    });
    return out;
  }
  function ellipsize(ctx, line, maxW) { var t = line; while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1); return t.replace(/\s+$/, '') + '…'; }
  /* Paragraf: balandlik va kenglikka sig'guncha shrift kichraytiriladi. Qaytaradi: {bottom, size, lines} */
  function paragraph(ctx, text, x, y, w, h, o) {
    var size = o.size, min = o.min || o.size * 0.6, lh = o.lh || 1.28, lines, bullets = !!o.bullets, indent = bullets ? (o.indent || 4.2) : 0;
    ctx.textBaseline = 'alphabetic';
    for (; ; size -= 0.2) {
      setFont(ctx, { style: o.style, weight: o.weight, family: o.family, size: size });
      lines = [];
      if (bullets) { String(text).split('\n').filter(function (t) { return t.trim(); }).forEach(function (t) { wrapLines(ctx, t.trim(), w - indent).forEach(function (l, i) { lines.push({ t: l, b: i === 0 }); }); }); }
      else wrapLines(ctx, text, w).forEach(function (l) { lines.push({ t: l, b: false }); });
      if (lines.length * size * lh <= h + 0.001 || size <= min) break;
    }
    var maxLines = Math.max(1, Math.floor(h / (size * lh)));
    if (lines.length > maxLines) { lines = lines.slice(0, maxLines); lines[maxLines - 1].t = ellipsize(ctx, lines[maxLines - 1].t, w - indent); }
    ctx.fillStyle = o.color || INK;
    var cy = y + size * (o.first == null ? 0.95 : o.first);
    lines.forEach(function (l) {
      if (o.align === 'center' && !bullets) { ctx.textAlign = 'center'; ctx.fillText(l.t, x + w / 2, cy); }
      else {
        ctx.textAlign = 'left';
        if (bullets && l.b) { diamond(ctx, x + 1.1, cy - size * 0.3, 0.95, o.bulletColor || GOLD_D); ctx.fillStyle = o.color || INK; }
        ctx.fillText(l.t, x + indent, cy);
      }
      cy += size * lh;
    });
    return { bottom: y + lines.length * size * lh, size: size, lines: lines.length };
  }
  function diamond(ctx, cx, cy, r, fill) { ctx.beginPath(); ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
  function line(ctx, x0, y0, x1, y1, style, lw, dash) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.strokeStyle = style; ctx.lineWidth = lw; if (dash) ctx.setLineDash(dash); ctx.stroke(); ctx.setLineDash([]); }
  function rect(ctx, x, y, w, h, stroke, lw) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.strokeRect(x, y, w, h); }
  function rrect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r); ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r); ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r); ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath(); }
  function divider(ctx, cx, y, half, col) {
    line(ctx, cx - half, y, cx - 4, y, col, 0.25); line(ctx, cx + 4, y, cx + half, y, col, 0.25);
    diamond(ctx, cx, y, 1.7, col); diamond(ctx, cx - 5.2, y, 0.7, col); diamond(ctx, cx + 5.2, y, 0.7, col);
  }

  /* AI School logotipi (saytdagi favicon bilan bir xil: to'q ko'k kvadrat + oltin neyron tarmoq) */
  function logo(ctx, x, y, s, ring) {
    var k = s / 48, P = [[8, 26], [18, 12], [30, 16], [40, 10], [14, 34], [26, 38], [38, 30]];
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    rrect(ctx, 0, 0, 48, 48, 10); ctx.fillStyle = '#07142F'; ctx.fill();
    if (ring) { ctx.lineWidth = 1.1; ctx.strokeStyle = ring; rrect(ctx, 0.6, 0.6, 46.8, 46.8, 9.6); ctx.stroke(); }
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(8, 26); ctx.lineTo(18, 12); ctx.lineTo(30, 16); ctx.lineTo(40, 10);
    ctx.moveTo(18, 12); ctx.lineTo(14, 34); ctx.lineTo(26, 38); ctx.lineTo(30, 16);
    ctx.moveTo(14, 34); ctx.lineTo(8, 26); ctx.moveTo(26, 38); ctx.lineTo(38, 30); ctx.lineTo(40, 10); ctx.moveTo(30, 16); ctx.lineTo(38, 30); ctx.stroke();
    P.forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], 3.2, 0, Math.PI * 2); ctx.fillStyle = '#07142F'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = GOLD; ctx.stroke(); });
    ctx.restore();
  }

  /* QR-kod: oq fon (jim joy bilan) ustida to'q ko'k modullar */
  function qrDraw(ctx, text, x, y, size, pad) {
    var Q = root.qrcode; if (!Q) throw new Error('qr.js yuklanmagan');
    var q = Q(0, 'Q'); q.addData(text); q.make();
    var n = q.getModuleCount(), tot = n + 8, cell = size / tot; // 4 modul jim joy
    ctx.fillStyle = WHITE; ctx.fillRect(x, y, size, size);
    ctx.fillStyle = NAVY;
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) ctx.fillRect(x + (c + 4) * cell - 0.004, y + (r + 4) * cell - 0.004, cell + 0.008, cell + 0.008);
    return size;
  }
  function sealSlot(ctx, cx, cy, r, col, lab1, lab2) {
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 0.28; ctx.setLineDash([1.4, 1.4]); ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(cx, cy, r - 2.2, 0, Math.PI * 2); ctx.lineWidth = 0.18; ctx.stroke(); ctx.restore();
    ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.font = font('', 600, 2.1, SANS); trackText(ctx, lab1, cx, cy + 0.3, 0.5, 'center');
    ctx.font = font('italic', 500, 2.6, BODY); ctx.fillText(lab2, cx, cy + 3.6);
  }
  function sigSlot(ctx, x, y, w, name, role, col, nameCol, sans) {
    line(ctx, x, y, x + w, y, col, 0.3);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = nameCol; var f = fitOne(ctx, name, { style: '', weight: 600, family: SERIF, size: 4.4 }, w, 3, 0); ctx.font = font('', 600, f.size, SERIF); ctx.fillText(name, x + w / 2, y + 5.4);
    ctx.fillStyle = col; ctx.font = font('italic', 500, 3.3, BODY); ctx.fillText(role, x + w / 2, y + 9.4);
  }
  function labelVal(ctx, x, y, w, lab, val, labCol, valCol, align) {
    ctx.textAlign = align || 'left'; var ax = align === 'center' ? x + w / 2 : x;
    ctx.fillStyle = labCol; ctx.font = font('', 600, 2.35, SANS); trackText(ctx, lab.toUpperCase(), ax, y, 0.45, align || 'left');
    ctx.fillStyle = valCol; var f = fitOne(ctx, val, { style: '', weight: 600, family: SANS, size: 4 }, w, 2.8, 0); ctx.font = font('', 600, f.size, SANS); ctx.textAlign = align || 'left'; ctx.fillText(val, ax, y + 5.6);
  }

  /* ===================== SERTIFIKAT 1: KOMPYUTER SAVODXONLIGI (yorug', gorizontal) ===================== */
  function icoMonitor(ctx, x, y, s, col) { ctx.strokeStyle = col; ctx.lineWidth = 0.55; rrect(ctx, x, y, s, s * 0.68, 1.2); ctx.stroke(); line(ctx, x + s * 0.5, y + s * 0.68, x + s * 0.5, y + s * 0.84, col, 0.55); line(ctx, x + s * 0.28, y + s * 0.86, x + s * 0.72, y + s * 0.86, col, 0.55); }
  function icoDoc(ctx, x, y, s, col) { ctx.strokeStyle = col; ctx.lineWidth = 0.55; ctx.beginPath(); ctx.moveTo(x + s * 0.12, y); ctx.lineTo(x + s * 0.68, y); ctx.lineTo(x + s * 0.88, y + s * 0.2); ctx.lineTo(x + s * 0.88, y + s); ctx.lineTo(x + s * 0.12, y + s); ctx.closePath(); ctx.stroke(); for (var i = 0; i < 4; i++) line(ctx, x + s * 0.26, y + s * (0.38 + i * 0.14), x + s * 0.74, y + s * (0.38 + i * 0.14), col, 0.4); }
  function icoGrid(ctx, x, y, s, col) { ctx.strokeStyle = col; ctx.lineWidth = 0.55; rrect(ctx, x, y, s, s * 0.82, 1); ctx.stroke(); for (var i = 1; i < 3; i++) { line(ctx, x + s * i / 3, y, x + s * i / 3, y + s * 0.82, col, 0.4); line(ctx, x, y + s * 0.82 * i / 3, x + s, y + s * 0.82 * i / 3, col, 0.4); } }
  function icoSlide(ctx, x, y, s, col) { ctx.strokeStyle = col; ctx.lineWidth = 0.55; rrect(ctx, x, y, s, s * 0.7, 1); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + s * 0.2, y + s * 0.55); ctx.lineTo(x + s * 0.4, y + s * 0.35); ctx.lineTo(x + s * 0.55, y + s * 0.48); ctx.lineTo(x + s * 0.8, y + s * 0.2); ctx.stroke(); line(ctx, x + s * 0.5, y + s * 0.7, x + s * 0.5, y + s * 0.95, col, 0.5); }
  function icoGlobe(ctx, x, y, s, col) { var cx = x + s / 2, cy = y + s * 0.45, r = s * 0.45; ctx.strokeStyle = col; ctx.lineWidth = 0.55; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.45, r, 0, 0, Math.PI * 2); ctx.stroke(); line(ctx, cx - r, cy, cx + r, cy, col, 0.4); line(ctx, cx, cy - r, cx, cy + r, col, 0.4); }
  function icoKeys(ctx, x, y, s, col) { ctx.strokeStyle = col; ctx.lineWidth = 0.55; rrect(ctx, x, y + s * 0.12, s, s * 0.6, 1); ctx.stroke(); for (var r = 0; r < 2; r++) for (var c = 0; c < 5; c++) { ctx.fillStyle = col; ctx.fillRect(x + s * (0.1 + c * 0.17), y + s * (0.24 + r * 0.2), s * 0.11, s * 0.1); } line(ctx, x + s * 0.25, y + s * 0.62, x + s * 0.75, y + s * 0.62, col, 0.5); }

  function drawCertComputer(ctx, W, H, d, t) {
    var PW = 74, Pb = 58; // chap panel: tepada kengroq, pastda torroq
    ctx.fillStyle = WHITE; ctx.fillRect(0, 0, W, H);
    // och kulrang nuqtali to'r (o'ng tomon)
    ctx.fillStyle = LGRAY; for (var gx = 92; gx < W - 8; gx += 6) for (var gy = 10; gy < H - 8; gy += 6) { ctx.beginPath(); ctx.arc(gx, gy, 0.28, 0, Math.PI * 2); ctx.fill(); }
    // o'ng-yuqori va pastki-o'ng burchak chiziqlari
    ctx.strokeStyle = LGRAY; ctx.lineWidth = 0.5; for (var i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(W - 40 + i * 3, 0); ctx.lineTo(W, 40 - i * 3); ctx.stroke(); }
    // chap panel
    var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, NAVY2); g.addColorStop(1, NAVY);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(PW, 0); ctx.lineTo(Pb, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
    ctx.beginPath(); ctx.moveTo(PW + 3.2, 0); ctx.lineTo(Pb + 3.2, H); ctx.strokeStyle = goldGrad(ctx, 0, 0, 0, H); ctx.lineWidth = 0.9; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(PW + 5.4, 0); ctx.lineTo(Pb + 5.4, H); ctx.lineWidth = 0.25; ctx.stroke();
    // panel ichida: logotip + nom
    logo(ctx, 8, 12, 16, GOLD);
    ctx.fillStyle = WHITE; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.font = font('', 900, 5.9, SERIF); trackText(ctx, 'AI SCHOOL', 27, 21.2, 0.45, 'left');
    ctx.fillStyle = GOLD; ctx.font = font('', 600, 1.95, SANS); trackText(ctx, 'EDUCATION CENTER', 27.2, 25.6, 0.55, 'left');
    // minimalistik piktogrammalar
    var items = [[icoMonitor, 'Kompyuter va Windows'], [icoDoc, 'Microsoft Word'], [icoGrid, 'Microsoft Excel'], [icoSlide, 'PowerPoint'], [icoGlobe, 'Internet va xavfsizlik'], [icoKeys, 'Tez yozish']];
    var y0 = 48; items.forEach(function (it, i) {
      var yy = y0 + i * 15.2; it[0](ctx, 10, yy, 8.6, GOLD);
      ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.font = font('', 500, 3.2, SANS); ctx.textAlign = 'left'; ctx.fillText(it[1], 24, yy + 5.4);
      if (i < items.length - 1) line(ctx, 10, yy + 11.2, 56 - i * 1.4, yy + 11.2, 'rgba(227,168,52,0.28)', 0.2);
    });
    // QR (panel pastida, oq kartada)
    var qs = 27, qx = 9, qy = H - qs - 15; ctx.save(); rrect(ctx, qx - 2, qy - 2, qs + 4, qs + 4, 2); ctx.fillStyle = WHITE; ctx.fill(); ctx.restore();
    qrDraw(ctx, verifyUrl(d.token), qx, qy, qs);
    ctx.fillStyle = 'rgba(255,255,255,0.78)'; ctx.textAlign = 'left';
    var f1 = fitOne(ctx, d.token, { style: '', weight: 500, family: SANS, size: 2 }, 44, 1.2, 0); ctx.font = font('', 500, f1.size, SANS);
    ctx.fillText(HOST + '/verify/', 9, H - 10.6); ctx.fillText(d.token, 9, H - 7.4);
    ctx.fillStyle = GOLD; ctx.font = font('', 600, 2, SANS); trackText(ctx, 'HAQIQIYLIKNI TEKSHIRING', 9, qy - 4.4, 0.4, 'left');

    // asosiy maydon
    var L = 92, R = W - 16, CW = R - L, CX = (L + R) / 2;
    ctx.textAlign = 'center'; ctx.fillStyle = GRAY; ctx.font = font('', 600, 2.6, SANS); trackText(ctx, t.org, CX, 27, 0.75, 'center');
    // sarlavha
    var tl = wrapLines((function () { ctx.font = font('', 700, 9, SERIF); return ctx; })(), t.title, CW);
    var ts = 9.4, maxTitleW = CW; for (; ts > 5.6; ts -= 0.2) { ctx.font = font('', 700, ts, SERIF); tl = wrapLines(ctx, t.title, maxTitleW); if (tl.length <= 2 && tl.every(function (l) { return ctx.measureText(l).width <= maxTitleW; })) break; }
    ctx.fillStyle = NAVY; ctx.textAlign = 'center'; var ty = 53; tl.slice(0, 2).forEach(function (l, i) { ctx.fillText(l, CX, ty + i * ts * 1.18); });
    var after = ty + (Math.min(tl.length, 2) - 1) * ts * 1.18;
    ctx.fillStyle = GOLD_D; ctx.font = font('italic', 600, 4.6, BODY); trackText(ctx, t.title_en, CX, after + 9, 0.9, 'center');
    divider(ctx, CX, after + 15.5, 36, goldGrad(ctx, CX - 36, 0, CX + 36, 0));
    ctx.fillStyle = GRAY; ctx.font = font('italic', 500, 4.4, BODY); ctx.fillText('Ushbu sertifikat taqdim etiladi', CX, after + 26);
    // ism
    var nm = d.full_name || ''; var nf = fitOne(ctx, nm, { style: '', weight: 700, family: SERIF, size: 15 }, CW, 6.6, 0), ny = after + 44;
    ctx.fillStyle = NAVY; ctx.font = font('', 700, nf.size, SERIF); ctx.textAlign = 'center'; ctx.fillText(nm, CX, ny);
    line(ctx, CX - Math.min(CW / 2, ctx.measureText(nm).width / 2 + 6), ny + 3.2, CX + Math.min(CW / 2, ctx.measureText(nm).width / 2 + 6), ny + 3.2, goldGrad(ctx, L, 0, R, 0), 0.5);
    // matn
    var course = d.course || t.course, courseEn = d.type === 'general' ? '' : t.course_en;
    var body = course ? 'AI School ta’lim markazida «' + course + '» kursini muvaffaqiyatli tamomlagani uchun berildi.' : 'AI School ta’lim markazida ta’lim dasturini muvaffaqiyatli tamomlagani uchun berildi.';
    var p1 = paragraph(ctx, body, L + 6, ny + 8.5, CW - 12, 16, { family: BODY, weight: 600, size: 5.9, min: 3.6, align: 'center', color: INK, lh: 1.22 });
    if (courseEn) paragraph(ctx, 'for successfully completing the “' + courseEn + '” course at AI School.', L + 6, p1.bottom + 0.8, CW - 12, 9, { family: BODY, weight: 500, style: 'italic', size: 4.2, min: 3, align: 'center', color: GRAY, lh: 1.2 });
    // pastki qator: raqam, sana, imzo, muhr
    var by = H - 31, cw = 54;
    line(ctx, L, by - 8.5, R, by - 8.5, LGRAY, 0.4);
    labelVal(ctx, L, by, 52, 'Sertifikat raqami · No.', d.number || '', GRAY, NAVY);
    labelVal(ctx, L, by + 12.5, 52, 'Berilgan sana · Date', fmtDate(d.issued_at, 'uz'), GRAY, NAVY);
    sealSlot(ctx, CX + 28, by + 6.5, 12.2, 'rgba(92,106,130,0.55)', 'MUHR', 'seal');
    sigSlot(ctx, R - 50, by + 6.5, 50, t.teacher, 'O‘qituvchi · Instructor', GRAY, NAVY);
    // tashqi ramka
    ctx.strokeStyle = goldGrad(ctx, 0, 0, W, H); ctx.lineWidth = 0.5; ctx.strokeRect(2.8, 2.8, W - 5.6, H - 5.6);
    ctx.lineWidth = 0.18; ctx.strokeRect(4.1, 4.1, W - 8.2, H - 8.2);
  }

  /* ===================== SERTIFIKAT 2: SUN'IY INTELLEKT (to'q ko'k, markaziy kompozitsiya) ===================== */
  function drawCertAI(ctx, W, H, d, t) {
    var g = ctx.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W * 0.72); g.addColorStop(0, NAVY3); g.addColorStop(0.55, NAVY2); g.addColorStop(1, '#040C1E');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // neyron tarmoq naqshi (qat'iy tasodifiy, doim bir xil ko'rinadi)
    var r = rng(20260), pts = [], i, j;
    for (i = 0; i < 90; i++) { var x = r() * W, y = r() * H; pts.push([x, y, 0.5 + r() * 1.3]); }
    ctx.lineWidth = 0.16;
    pts.forEach(function (p, a) { var near = pts.map(function (q, b) { return [b, (p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1])]; }).filter(function (z) { return z[0] !== a && z[1] < 1400; }).sort(function (u, v) { return u[1] - v[1]; }).slice(0, 3);
      near.forEach(function (z) { if (z[0] > a) { ctx.strokeStyle = 'rgba(157,178,224,0.30)'; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(pts[z[0]][0], pts[z[0]][1]); ctx.stroke(); } }); });
    pts.forEach(function (p) { ctx.beginPath(); ctx.arc(p[0], p[1], p[2] * 0.62, 0, Math.PI * 2); ctx.fillStyle = 'rgba(247,227,163,0.55)'; ctx.fill(); });
    // markaz matn uchun qorong'i niqob
    var m = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, W * 0.5); m.addColorStop(0, 'rgba(5,13,32,0.93)'); m.addColorStop(0.6, 'rgba(5,13,32,0.78)'); m.addColorStop(1, 'rgba(5,13,32,0)');
    ctx.fillStyle = m; ctx.fillRect(0, 0, W, H);
    // oltin ramka: qo'sh chiziq + burchak kesiklari + elektron "pad"lar
    var o = 6, gl = goldGrad(ctx, 0, 0, W, H);
    function cutFrame(inset, cut, lw) { ctx.beginPath(); ctx.moveTo(inset + cut, inset); ctx.lineTo(W - inset - cut, inset); ctx.lineTo(W - inset, inset + cut); ctx.lineTo(W - inset, H - inset - cut); ctx.lineTo(W - inset - cut, H - inset); ctx.lineTo(inset + cut, H - inset); ctx.lineTo(inset, H - inset - cut); ctx.lineTo(inset, inset + cut); ctx.closePath(); ctx.strokeStyle = gl; ctx.lineWidth = lw; ctx.stroke(); }
    cutFrame(o, 10, 0.7); cutFrame(o + 2.2, 8.2, 0.2);
    [[o + 10, o], [W - o - 10, o], [o + 10, H - o], [W - o - 10, H - o]].forEach(function (c) { ctx.beginPath(); ctx.arc(c[0], c[1], 1.15, 0, Math.PI * 2); ctx.fillStyle = NAVY; ctx.fill(); ctx.strokeStyle = gl; ctx.lineWidth = 0.4; ctx.stroke(); });
    // yuqori markaz: logotip
    var CX = W / 2; logo(ctx, CX - 10, 17, 20, GOLD);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = WHITE; ctx.font = font('', 900, 6.2, SERIF); trackText(ctx, 'AI SCHOOL', CX, 46.6, 0.9, 'center');
    ctx.fillStyle = GOLD; ctx.font = font('', 600, 2.2, SANS); trackText(ctx, t.org, CX, 51.8, 0.8, 'center');
    // sarlavha
    var CW = W - 70, ts = 8.8, tl; for (; ts > 5.4; ts -= 0.2) { ctx.font = font('', 700, ts, SERIF); tl = wrapLines(ctx, t.title, CW); if (tl.length <= 2 && tl.every(function (l) { return ctx.measureText(l).width <= CW; })) break; }
    ctx.fillStyle = WHITE; var ty = 68; tl.slice(0, 2).forEach(function (l, k) { ctx.fillText(l, CX, ty + k * ts * 1.18); });
    var after = ty + (Math.min(tl.length, 2) - 1) * ts * 1.18;
    ctx.fillStyle = GOLD_L; ctx.font = font('italic', 600, 4.4, BODY); trackText(ctx, t.title_en, CX, after + 8, 0.9, 'center');
    divider(ctx, CX, after + 13.4, 34, gl);
    ctx.fillStyle = 'rgba(255,255,255,0.78)'; ctx.font = font('italic', 500, 4.3, BODY); ctx.fillText('Ushbu sertifikat taqdim etiladi', CX, after + 23);
    var nm = d.full_name || '', nw = W - 74, nf = fitOne(ctx, nm, { style: '', weight: 700, family: SERIF, size: 15 }, nw, 6.6, 0), ny = after + 39;
    ctx.font = font('', 700, nf.size, SERIF); ctx.fillStyle = goldGrad(ctx, CX - nw / 2, 0, CX + nw / 2, 0); ctx.fillText(nm, CX, ny);
    var hw = Math.min(nw / 2, ctx.measureText(nm).width / 2 + 8); line(ctx, CX - hw, ny + 3.4, CX + hw, ny + 3.4, 'rgba(247,227,163,0.55)', 0.3);
    var course = d.course || t.course, courseEn = d.type === 'general' ? '' : t.course_en;
    var body = course ? 'AI School ta’lim markazida «' + course + '» kursini muvaffaqiyatli tamomlagani uchun berildi.' : 'AI School ta’lim markazida ta’lim dasturini muvaffaqiyatli tamomlagani uchun berildi.';
    var p1 = paragraph(ctx, body, 40, ny + 8, W - 80, 15, { family: BODY, weight: 600, size: 5.7, min: 3.6, align: 'center', color: 'rgba(255,255,255,0.94)', lh: 1.22 });
    if (courseEn) paragraph(ctx, 'for successfully completing the “' + courseEn + '” course at AI School.', 40, p1.bottom + 0.8, W - 80, 8, { family: BODY, weight: 500, style: 'italic', size: 4, min: 3, align: 'center', color: 'rgba(247,227,163,0.85)', lh: 1.2 });
    // pastki qator
    var by = H - 36;
    labelVal(ctx, 22, by + 2, 56, 'Sertifikat raqami · No.', d.number || '', GOLD, WHITE);
    labelVal(ctx, 22, by + 14, 56, 'Berilgan sana · Date', fmtDate(d.issued_at, 'uz'), GOLD, WHITE);
    sigSlot(ctx, W - 22 - 54, by + 8, 54, t.teacher, 'O‘qituvchi · Instructor', 'rgba(255,255,255,0.7)', WHITE);
    var qs = 25, qx = CX - qs / 2, qy = by - 4; ctx.save(); rrect(ctx, qx - 1.8, qy - 1.8, qs + 3.6, qs + 3.6, 2); ctx.fillStyle = WHITE; ctx.fill(); ctx.restore();
    qrDraw(ctx, verifyUrl(d.token), qx, qy, qs);
    ctx.textAlign = 'center'; var u = HOST + '/verify/' + d.token, uf = fitOne(ctx, u, { style: '', weight: 500, family: SANS, size: 1.9 }, 86, 1.2, 0); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = font('', 500, uf.size, SANS); ctx.fillText(u, CX, qy + qs + 4.6);
    sealSlot(ctx, 84, by + 9.5, 11.4, 'rgba(247,227,163,0.5)', 'MUHR', 'seal');
  }

  /* ===================== DIPLOM (portret, 2 sahifa: uz / en) ===================== */
  function guilloche(ctx, cx, cy, R, alpha) {
    ctx.save(); ctx.lineWidth = 0.12; for (var k = 0; k < 46; k++) {
      ctx.beginPath(); var ph = k * Math.PI * 2 / 46;
      for (var a = 0; a <= 360; a += 1) { var th = a * Math.PI / 180, rr = R * (0.62 + 0.18 * Math.sin(7 * th + ph) + 0.12 * Math.sin(11 * th - ph * 2)); var x = cx + rr * Math.cos(th), y = cy + rr * Math.sin(th); if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.closePath(); ctx.strokeStyle = 'rgba(154,111,27,' + alpha + ')'; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.98, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(154,111,27,' + (alpha * 1.4) + ')'; ctx.lineWidth = 0.2; ctx.stroke(); ctx.restore();
  }
  function waveBand(ctx, x0, y0, x1, y1, amp, wl, col) {
    var len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len, nx = -uy, ny = ux;
    [0, Math.PI].forEach(function (ph) { ctx.beginPath(); for (var s = 0; s <= len; s += 0.4) { var o = Math.sin(s / wl * Math.PI * 2 + ph) * amp; var x = x0 + ux * s + nx * o, y = y0 + uy * s + ny * o; if (s === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.strokeStyle = col; ctx.lineWidth = 0.22; ctx.stroke(); });
  }
  function cornerOrn(ctx, x, y, sx, sy, col) {
    ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy); ctx.strokeStyle = col; ctx.lineWidth = 0.3;
    for (var r = 3; r <= 13; r += 2.6) { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI / 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(15.5, 0); ctx.lineTo(15.5, 5.5); ctx.moveTo(0, 15.5); ctx.lineTo(5.5, 15.5); ctx.lineWidth = 0.5; ctx.stroke();
    diamond(ctx, 15.5, 8, 1.1, col); diamond(ctx, 8, 15.5, 1.1, col); diamond(ctx, 1.4, 1.4, 1.4, col);
    ctx.restore();
  }
  function drawDiploma(ctx, W, H, d, t, lang) {
    var en = lang === 'en', CX = W / 2;
    ctx.fillStyle = CREAM; ctx.fillRect(0, 0, W, H);
    // jilo: markazda yengil naqsh (guilloche)
    guilloche(ctx, CX, 150, 78, 0.075);
    // ramkalar
    var gl = goldGrad(ctx, 0, 0, W, H);
    ctx.strokeStyle = NAVY; ctx.lineWidth = 0.9; ctx.strokeRect(7, 7, W - 14, H - 14);
    ctx.strokeStyle = gl; ctx.lineWidth = 0.55; ctx.strokeRect(9.4, 9.4, W - 18.8, H - 18.8);
    ctx.lineWidth = 0.2; ctx.strokeRect(17.6, 17.6, W - 35.2, H - 35.2); ctx.strokeRect(18.6, 18.6, W - 37.2, H - 37.2);
    // to'lqinsimon chegara bandi (burchaklarni bezak yopadi)
    var a = 12.2, b = 16.2, mid = (a + b) / 2; var wc = 'rgba(154,111,27,0.65)';
    waveBand(ctx, 28, mid, W - 28, mid, 1.15, 5, wc); waveBand(ctx, 28, H - mid, W - 28, H - mid, 1.15, 5, wc);
    waveBand(ctx, mid, 28, mid, H - 28, 1.15, 5, wc); waveBand(ctx, W - mid, 28, W - mid, H - 28, 1.15, 5, wc);
    [[9.4, 9.4, 1, 1], [W - 9.4, 9.4, -1, 1], [9.4, H - 9.4, 1, -1], [W - 9.4, H - 9.4, -1, -1]].forEach(function (c) { ctx.save(); ctx.fillStyle = CREAM; ctx.fillRect(c[2] > 0 ? c[0] : c[0] - 19, c[3] > 0 ? c[1] : c[1] - 19, 19, 19); ctx.restore(); cornerOrn(ctx, c[0] + c[2] * 1.4, c[1] + c[3] * 1.4, c[2], c[3], 'rgba(154,111,27,0.95)'); });
    ctx.strokeStyle = gl; ctx.lineWidth = 0.55; ctx.strokeStyle = gl;
    var L = 30, CWd = W - 60;
    // yuqori qism
    logo(ctx, CX - 11.5, 25, 23, GOLD);
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center'; ctx.fillStyle = NAVY; ctx.font = font('', 900, 10.5, SERIF); trackText(ctx, 'AI SCHOOL', CX, 60.5, 1.5, 'center');
    ctx.fillStyle = GOLD_D; var org = en ? t.org_en : t.org; var of = fitOne(ctx, org, { style: '', weight: 600, family: SANS, size: 2.7 }, CWd, 1.8, 0.7); ctx.font = font('', 600, of.size, SANS); trackText(ctx, org, CX, 67, of.sp, 'center');
    divider(ctx, CX, 72.5, 42, gl);
    // DIPLOM sarlavhasi (matn ichida mahalliy oltin gradient)
    var title = en ? 'DIPLOMA' : 'DIPLOM', tf = fitOne(ctx, title, { style: '', weight: 700, family: SERIF, size: 19 }, CWd, 12, 3); ctx.font = font('', 700, tf.size, SERIF);
    var tw = trackWidth(ctx, title, tf.sp), tg = ctx.createLinearGradient(CX - tw / 2, 0, CX + tw / 2, 0); tg.addColorStop(0, '#9A6F1B'); tg.addColorStop(0.5, '#D9A53A'); tg.addColorStop(1, '#9A6F1B');
    ctx.fillStyle = tg; trackText(ctx, title, CX, 89, tf.sp, 'center');
    ctx.fillStyle = GRAY; ctx.font = font('italic', 500, 5, BODY); ctx.fillText(en ? 'This diploma is proudly presented to' : 'Ushbu diplom', CX, 99.5);
    // ism (bir yoki ikki qator)
    var nm = d.full_name || '', ny = 112, nf = fitOne(ctx, nm, { style: '', weight: 700, family: SERIF, size: 12 }, CWd, 8, 0); ctx.fillStyle = NAVY;
    if (nf.fits) { ctx.font = font('', 700, nf.size, SERIF); ctx.fillText(nm, CX, ny); var hw = Math.min(CWd / 2, ctx.measureText(nm).width / 2 + 8); line(ctx, CX - hw, ny + 3.2, CX + hw, ny + 3.2, gl, 0.5); }
    else { ctx.font = font('', 700, 8, SERIF); var nl = wrapLines(ctx, nm, CWd).slice(0, 2); nl.forEach(function (l, i) { ctx.fillText(l, CX, ny - 3 + i * 9); }); var wmax = Math.max.apply(null, nl.map(function (l) { return ctx.measureText(l).width; })); var hw2 = Math.min(CWd / 2, wmax / 2 + 8); line(ctx, CX - hw2, ny - 3 + (nl.length - 1) * 9 + 3, CX + hw2, ny - 3 + (nl.length - 1) * 9 + 3, gl, 0.5); }
    // asosiy matn
    var main = en ? 'for successfully completing the educational program at AI School and demonstrating the required learning outcomes.' : 'ga AI School ta\u2019lim markazida ta\u2019lim dasturini muvaffaqiyatli tamomlagani va belgilangan oʻquv natijalariga erishgani uchun taqdim etiladi.';
    var p = paragraph(ctx, main, L + 6, 122, CWd - 12, 21, { family: BODY, weight: 600, size: 5.2, min: 3.8, align: 'center', color: INK, lh: 1.22 });
    // yo'nalish
    var pg = en ? (d.program_en || d.program || '') : (d.program || ''), py = 149.5;
    ctx.textAlign = 'center'; ctx.fillStyle = GRAY; ctx.font = font('', 600, 2.5, SANS); trackText(ctx, (en ? 'Field of Study' : 'Ta\u2019lim yoʻnalishi').toUpperCase(), CX, py, 0.6, 'center');
    var pf = fitOne(ctx, pg, { style: '', weight: 700, family: SERIF, size: 7 }, CWd, 4.4, 0); ctx.font = font('', 700, pf.size, SERIF); ctx.fillStyle = NAVY; ctx.fillText(pg, CX, py + 7.6);
    // o'zlashtirilgan bilim va ko'nikmalar
    var oy = 169; ctx.fillStyle = GRAY; ctx.font = font('', 600, 2.5, SANS); trackText(ctx, (en ? 'Acquired Knowledge and Skills' : 'Oʻzlashtirilgan bilim va koʻnikmalar').toUpperCase(), CX, oy, 0.6, 'center');
    var outcomes = en ? (d.outcomes_en || d.outcomes || '') : (d.outcomes || '');
    paragraph(ctx, outcomes, L + 6, oy + 3.2, CWd - 12, 206 - (oy + 3.2), { family: BODY, weight: 600, size: 4.6, min: 3.2, bullets: true, color: INK, lh: 1.28, indent: 4.4 });
    // pastki qism: raqam/sana + QR
    var by = 212; line(ctx, L, by, W - L, by, 'rgba(154,111,27,0.45)', 0.25);
    labelVal(ctx, L, by + 7, 62, en ? 'Diploma Number' : 'Diplom raqami', d.number || '', GRAY, NAVY);
    labelVal(ctx, L, by + 20, 62, en ? 'Date of Issue' : 'Berilgan sana', fmtDate(d.issued_at, en ? 'en' : 'uz'), GRAY, NAVY);
    var qs = 27, qx = W - L - qs, qy = by + 5; ctx.save(); ctx.strokeStyle = 'rgba(154,111,27,0.6)'; ctx.lineWidth = 0.3; ctx.strokeRect(qx - 1.2, qy - 1.2, qs + 2.4, qs + 2.4); ctx.restore();
    qrDraw(ctx, verifyUrl(d.token), qx, qy, qs);
    ctx.textAlign = 'right'; ctx.fillStyle = GRAY; ctx.font = font('italic', 500, 3, BODY);
    var cap = en ? 'Scan the QR code to verify the authenticity of this diploma.' : 'QR-kod orqali diplom haqiqiyligini tekshirish mumkin.';
    wrapLines(ctx, cap, 60).slice(0, 2).forEach(function (l, i) { ctx.fillText(l, qx - 4.5, qy + 3.4 + i * 3.6); });
    var u = HOST + '/verify/' + d.token, uf = fitOne(ctx, u, { style: '', weight: 500, family: SANS, size: 1.8 }, 74, 1.1, 0); ctx.font = font('', 500, uf.size, SANS); ctx.fillStyle = GRAY; ctx.fillText(u, qx - 4.5, qy + 14.5);
    // rahbar imzosi + muhr
    var sy = 256;
    sigSlot(ctx, L, sy, 62, en ? t.director_en : t.director, en ? 'Head of Education Center' : 'Ta\u2019lim markazi rahbari', GRAY, NAVY);
    sealSlot(ctx, CX + 8, sy - 3, 11, 'rgba(154,111,27,0.65)', en ? 'SEAL' : 'MUHR', en ? 'official seal' : 'rasmiy muhr');
    ctx.textAlign = 'right'; ctx.fillStyle = GRAY; ctx.font = font('italic', 500, 3.1, BODY); ctx.fillText(en ? 'Signature and official seal' : 'Imzo va muhr uchun joy', W - L, sy + 9.4);
  }

  /* ---------------- umumiy kirish ---------------- */
  function normalize(doc) {
    var d = {}; for (var k in doc) d[k] = doc[k];
    d.kind = d.kind === 'diploma' ? 'diploma' : 'certificate';
    d.type = d.type === 'ai' || d.type === 'computer' ? d.type : 'general';
    var key = d.kind === 'diploma' ? 'diploma' : 'certificate_' + d.type;
    var t = {}, def = DEFAULTS[key], k2; for (k2 in def) t[k2] = def[k2];
    // ma'lumotlar bazasidagi shablon (uz + en) standart matnlar ustidan yoziladi
    ['uz', 'en'].forEach(function (lg) { var ds = d.templates && d.templates[lg]; if (ds) for (k2 in def) if (typeof ds[k2] === 'string' && ds[k2]) t[k2] = ds[k2]; });
    if (d.kind === 'certificate' && d.type === 'general' && d.title) t.title = String(d.title).toUpperCase();
    d.token = d.token || 'PREVIEW-0000000000000000000000'; // saqlanmagan hujjatlar uchun namunaviy QR
    return { d: d, t: t };
  }
  function ensureFonts() {
    if (typeof document === 'undefined' || !document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all(FONT_SPECS.map(function (s) { return document.fonts.load(s, SAMPLE).catch(function () { return null; }); })).then(function () { return document.fonts.ready; }).catch(function () { return null; });
  }
  function pageCount(doc) { return doc && doc.kind === 'diploma' ? 2 : 1; }
  function pageSize(doc, idx) { return doc && doc.kind === 'diploma' ? { w: A4.w, h: A4.h } : { w: A4.h, h: A4.w }; }
  function draw(canvas, doc, idx, dpi) {
    return ensureFonts().then(function () {
      var n = normalize(doc), size = pageSize(n.d), k = (dpi || 96) / 25.4, ctx = canvas.getContext('2d');
      canvas.width = Math.round(size.w * k); canvas.height = Math.round(size.h * k);
      ctx.save(); ctx.scale(canvas.width / size.w, canvas.height / size.h); ctx.textBaseline = 'alphabetic';
      if (n.d.kind === 'diploma') drawDiploma(ctx, size.w, size.h, n.d, n.t, idx === 1 ? 'en' : 'uz');
      else if (n.d.type === 'computer') drawCertComputer(ctx, size.w, size.h, n.d, n.t);
      else drawCertAI(ctx, size.w, size.h, n.d, n.t);
      ctx.restore(); return { w: size.w, h: size.h };
    });
  }

  /* ---------------- PDF yozuvchi (har sahifa 300 DPI JPEG, A4) ---------------- */
  function toJpeg(canvas, q) {
    if (canvas.toBlob) return new Promise(function (res, rej) { canvas.toBlob(function (b) { if (!b) return rej(new Error('jpeg')); b.arrayBuffer().then(function (ab) { res(new Uint8Array(ab)); }); }, 'image/jpeg', q); });
    return canvas.encode('jpeg', Math.round(q * 100)).then(function (b) { return new Uint8Array(b); });
  }
  function concat(parts) { var n = 0, i; for (i = 0; i < parts.length; i++) n += parts[i].length; var out = new Uint8Array(n), o = 0; for (i = 0; i < parts.length; i++) { out.set(parts[i], o); o += parts[i].length; } return out; }
  function pdfEsc(s) { return String(s).replace(/[^\x20-\x7E]/g, '?').replace(/([\\()])/g, '\\$1'); }
  function buildPdf(pages, meta) {
    var enc = new TextEncoder(), chunks = [], offs = [], pos = 0, objs = 4 + pages.length * 3; // 0-ob'ekt + katalog + sahifalar daraxti + 3*sahifa + info
    function push(b) { var u = typeof b === 'string' ? enc.encode(b) : b; chunks.push(u); pos += u.length; }
    function begin(n) { offs[n] = pos; push(n + ' 0 obj\n'); }
    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'.replace(/[\u0080-￿]/g, function (c) { return c; }));
    var kids = []; for (var i = 0; i < pages.length; i++) kids.push((3 + i * 3) + ' 0 R');
    begin(1); push('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
    begin(2); push('<< /Type /Pages /Count ' + pages.length + ' /Kids [' + kids.join(' ') + '] >>\nendobj\n');
    pages.forEach(function (p, idx) {
      var po = 3 + idx * 3, co = po + 1, io = po + 2, W = (p.w * 72 / 25.4).toFixed(2), H = (p.h * 72 / 25.4).toFixed(2);
      begin(po); push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /XObject << /Im0 ' + io + ' 0 R >> /ProcSet [/PDF /ImageC] >> /Contents ' + co + ' 0 R >>\nendobj\n');
      var cs = 'q ' + W + ' 0 0 ' + H + ' 0 0 cm /Im0 Do Q';
      begin(co); push('<< /Length ' + cs.length + ' >>\nstream\n' + cs + '\nendstream\nendobj\n');
      begin(io); push('<< /Type /XObject /Subtype /Image /Width ' + p.px + ' /Height ' + p.py + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.jpeg.length + ' >>\nstream\n'); push(p.jpeg); push('\nendstream\nendobj\n');
    });
    var info = objs - 1; begin(info);
    push('<< /Title (' + pdfEsc(meta.title) + ') /Author (AI School) /Subject (' + pdfEsc(meta.subject) + ') /Creator (AI School) /Producer (AI School) >>\nendobj\n');
    var xr = pos; push('xref\n0 ' + objs + '\n0000000000 65535 f \n');
    for (var n = 1; n < objs; n++) push(('0000000000' + offs[n]).slice(-10) + ' 00000 n \n');
    push('trailer\n<< /Size ' + objs + ' /Root 1 0 R /Info ' + info + ' 0 R >>\nstartxref\n' + xr + '\n%%EOF\n');
    return concat(chunks);
  }
  /* 300 DPI PDF. Sertifikat — 1 sahifa, diplom — 2 sahifa. Qaytaradi: Uint8Array */
  function pdfBytes(doc, opt) {
    opt = opt || {}; var dpi = opt.dpi || 300, q = opt.quality || 0.93, n = pageCount(doc), pages = [], i = 0;
    var canvas = mk(10, 10);
    function next() {
      if (i >= n) { var nn = normalize(doc); return Promise.resolve(buildPdf(pages, { title: (doc.kind === 'diploma' ? 'AI School Diploma ' : 'AI School Certificate ') + (doc.number || ''), subject: verifyUrl(nn.d.token) })); }
      return draw(canvas, doc, i, dpi).then(function (sz) { return toJpeg(canvas, q).then(function (jpeg) { pages.push({ w: sz.w, h: sz.h, px: canvas.width, py: canvas.height, jpeg: jpeg }); i++; return next(); }); });
    }
    return next();
  }
  function pdf(doc, opt) { return pdfBytes(doc, opt).then(function (u8) { return new Blob([u8], { type: 'application/pdf' }); }); }

  var API = { draw: draw, pageCount: pageCount, pdf: pdf, pdfBytes: pdfBytes, verifyUrl: verifyUrl, PRESETS: PRESETS, DEFAULTS: DEFAULTS, fmtDate: fmtDate, pageSize: pageSize, ensureFonts: ensureFonts, HOST: HOST };
  root.AISDocs = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
