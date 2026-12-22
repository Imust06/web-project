// ===== مولّد رمز QR بسيط (بلا مكتبات) =====
// يدعم النمط البايتي (Byte) ومستوى تصحيح الأخطاء L، من النسخة 1 إلى 4 (حتى 78 بايت)
// الاستعمال:  QR.svg('TARIQI:TRQ-ABC123', { size: 120 })  ← يعيد وسم <svg> جاهزاً

const QR = (function () {
  // سعة كل نسخة بمستوى L: [عدد كلمات البيانات، كلمات تصحيح الأخطاء]، ومواضع أنماط المحاذاة
  const VERSIONS = {
    1: { data: 19, ecc: 7, align: [] },
    2: { data: 34, ecc: 10, align: [6, 18] },
    3: { data: 55, ecc: 15, align: [6, 22] },
    4: { data: 80, ecc: 20, align: [6, 26] }
  };

  // ===== حقل غالوا GF(256) لحساب ريد-سولومون =====
  const EXP = new Array(512), LOG = new Array(256);
  (function () {
    let x = 1;
    for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();
  const gmul = function (a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; };

  // كثير حدود المولّد لعدد كلمات التصحيح المطلوب
  function generator(n) {
    let poly = [1];
    for (let i = 0; i < n; i++) {
      const next = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gmul(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly;
  }

  // كلمات تصحيح الأخطاء (باقي القسمة)
  function eccWords(data, n) {
    const gen = generator(n), res = new Array(n).fill(0);
    data.forEach(function (d) {
      const factor = d ^ res.shift();
      res.push(0);
      for (let i = 0; i < n; i++) res[i] ^= gmul(gen[i + 1], factor);
    });
    return res;
  }

  // ===== تحويل النص إلى بتات البيانات =====
  function toBytes(text) { return Array.from(new TextEncoder().encode(text)); }

  function buildCodewords(bytes, ver) {
    const cfg = VERSIONS[ver], bits = [];
    const push = function (val, len) { for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1); };
    push(0x4, 4);                 // نمط البايت
    push(bytes.length, 8);        // عدد البايتات (8 بتات للنسخ 1-9)
    bytes.forEach(function (b) { push(b, 8); });
    const capBits = cfg.data * 8;
    push(0, Math.min(4, capBits - bits.length)); // نهاية البيانات
    while (bits.length % 8) bits.push(0);
    const words = [];
    for (let i = 0; i < bits.length; i += 8) words.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let pad = 0xec; words.length < cfg.data; pad ^= 0xec ^ 0x11) words.push(pad);
    return words.concat(eccWords(words, cfg.ecc));
  }

  // ===== رسم المصفوفة =====
  function makeMatrix(ver, codewords, mask) {
    const size = 17 + 4 * ver;
    const m = [], fn = []; // m: القيم، fn: هل الخلية وظيفية (لا تُقنَّع)
    for (let i = 0; i < size; i++) { m.push(new Array(size).fill(0)); fn.push(new Array(size).fill(false)); }
    const set = function (r, c, v) { m[r][c] = v ? 1 : 0; fn[r][c] = true; };

    // أنماط الكشف في الزوايا الثلاث مع الفواصل
    const finder = function (r0, c0) {
      for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
        const rr = r0 + r, cc = c0 + c;
        if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
        const on = (r >= 0 && r <= 6 && (c === 0 || c === 6)) || (c >= 0 && c <= 6 && (r === 0 || r === 6)) || (r >= 2 && r <= 4 && c >= 2 && c <= 4);
        set(rr, cc, on);
      }
    };
    finder(0, 0); finder(0, size - 7); finder(size - 7, 0);

    // أنماط التوقيت
    for (let i = 8; i < size - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }

    // أنماط المحاذاة
    const al = VERSIONS[ver].align;
    al.forEach(function (r0) {
      al.forEach(function (c0) {
        if (fn[r0][c0]) return; // تتداخل مع نمط كشف
        for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) {
          set(r0 + r, c0 + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
        }
      });
    });

    // الوحدة الداكنة الثابتة ومناطق معلومات الصيغة (تُحجز ثم تُملأ)
    set(size - 8, 8, true);
    for (let i = 0; i < 9; i++) { if (!fn[8][i]) set(8, i, false); if (!fn[i][8]) set(i, 8, false); }
    for (let i = 0; i < 8; i++) { if (!fn[8][size - 1 - i]) set(8, size - 1 - i, false); if (!fn[size - 1 - i][8]) set(size - 1 - i, 8, false); }

    // وضع البيانات بشكل متعرج من أسفل اليمين
    const bits = [];
    codewords.forEach(function (w) { for (let i = 7; i >= 0; i--) bits.push((w >> i) & 1); });
    let idx = 0, up = true;
    for (let col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--; // عمود التوقيت
      for (let k = 0; k < size; k++) {
        const r = up ? size - 1 - k : k;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (fn[r][c]) continue;
          let bit = idx < bits.length ? bits[idx++] : 0;
          if (maskFn(mask, r, c)) bit ^= 1;
          m[r][c] = bit;
        }
      }
      up = !up;
    }

    // معلومات الصيغة: مستوى L (01) + رقم القناع + BCH
    const fmt = formatBits(mask);
    for (let i = 0; i < 15; i++) {
      const bit = (fmt >> i) & 1;
      // النسخة الأولى حول نمط الكشف العلوي الأيسر
      if (i < 6) m[i][8] = bit; else if (i < 8) m[i + 1][8] = bit; else m[8][15 - i] = bit;
      if (i < 8) m[8][size - 1 - i] = bit; else m[size - 15 + i][8] = bit;
    }
    // الوحدة الداكنة ثابتة
    m[size - 8][8] = 1;
    return m;
  }

  function maskFn(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return (r * c) % 2 + (r * c) % 3 === 0;
      case 6: return ((r * c) % 2 + (r * c) % 3) % 2 === 0;
      default: return ((r + c) % 2 + (r * c) % 3) % 2 === 0;
    }
  }

  function formatBits(mask) {
    const data = (0x1 << 3) | mask; // مستوى L = 01
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537);
    return ((data << 10) | rem) ^ 0x5412;
  }

  // درجة العقوبة لاختيار أفضل قناع
  function penalty(m) {
    const n = m.length; let score = 0;
    for (let r = 0; r < n; r++) {
      for (const get of [function (i) { return m[r][i]; }, function (i) { return m[i][r]; }]) {
        let run = 1;
        for (let i = 1; i < n; i++) {
          if (get(i) === get(i - 1)) { run++; if (run === 5) score += 3; else if (run > 5) score++; } else run = 1;
        }
      }
    }
    for (let r = 0; r < n - 1; r++) for (let c = 0; c < n - 1; c++) {
      const v = m[r][c];
      if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) score += 3;
    }
    let dark = 0; m.forEach(function (row) { row.forEach(function (v) { dark += v; }); });
    score += Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
    return score;
  }

  // ===== الواجهة العامة =====
  function matrix(text) {
    const bytes = toBytes(text);
    let ver = 0;
    for (let v = 1; v <= 4; v++) { if (bytes.length <= VERSIONS[v].data - 2) { ver = v; break; } }
    if (!ver) throw new Error('النص أطول من سعة المولّد.');
    const words = buildCodewords(bytes, ver);
    let best = null, bestScore = Infinity;
    for (let mask = 0; mask < 8; mask++) {
      const m = makeMatrix(ver, words, mask), s = penalty(m);
      if (s < bestScore) { best = m; bestScore = s; }
    }
    return best;
  }

  // وسم SVG: الخلايا الداكنة مستطيلات، مع هامش هادئ (quiet zone) بيضاء
  function svg(text, opts) {
    const o = opts || {}, m = matrix(text), n = m.length, quiet = 4, total = n + quiet * 2;
    let path = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (m[r][c]) path += 'M' + (c + quiet) + ' ' + (r + quiet) + 'h1v1h-1z';
    return '<svg class="qr" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' ' + total + '" width="' + (o.size || 120) + '" height="' + (o.size || 120) + '" role="img" aria-label="' + (o.label || 'رمز QR للتذكرة') + '" shape-rendering="crispEdges">' +
      '<rect width="' + total + '" height="' + total + '" fill="#fff"/><path d="' + path + '" fill="#000"/></svg>';
  }

  return { svg: svg, matrix: matrix };
})();
if (typeof window !== 'undefined') window.QR = QR;
