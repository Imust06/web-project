/* ===== رسوم بيانية بسيطة بـ SVG: خطي، أعمدة، دائري (الاتجاه من اليمين إلى اليسار) ===== */
const Charts = (function () {
  const W = 600, H = 220, PL = 12, PR = 48, PT = 14, PB = 28;
  const fmt = n => Number(n).toLocaleString('en-US');
  const niceMax = v => { const p = Math.pow(10, Math.floor(Math.log10(v || 1))); return Math.ceil((v || 1) / p) * p; };
  /* خطوط الشبكة وقيم المحور الصادي (على اليمين لأن الواجهة RTL) */
  function grid(max) {
    let s = '';
    for (let i = 0; i <= 4; i++) {
      const y = PT + (H - PT - PB) * i / 4;
      s += '<line class="ch-grid" x1="' + PL + '" x2="' + (W - PR) + '" y1="' + y + '" y2="' + y + '"/><text class="ch-text" x="' + (W - PR + 6) + '" y="' + (y + 4) + '">' + fmt(Math.round(max * (4 - i) / 4)) + '</text>';
    }
    return s;
  }
  const xAt = (i, n) => (W - PR) - i * (W - PL - PR) / Math.max(n - 1, 1);
  const yAt = (v, max) => PT + (H - PT - PB) * (1 - v / max);

  /* رسم خطي: القيمة الأولى هي الأقدم وتظهر في أقصى اليمين */
  function line(el, labels, values) {
    const max = niceMax(Math.max.apply(null, values)), n = values.length;
    const pts = values.map((v, i) => xAt(i, n).toFixed(1) + ',' + yAt(v, max).toFixed(1));
    const step = Math.ceil(n / 6);
    const xl = labels.map((l, i) => i % step === 0 ? '<text class="ch-text" text-anchor="middle" x="' + xAt(i, n) + '" y="' + (H - 8) + '">' + l + '</text>' : '').join('');
    el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="رسم خطي">' + grid(max) +
      '<polygon class="ch-area" points="' + xAt(0, n) + ',' + (H - PB) + ' ' + pts.join(' ') + ' ' + xAt(n - 1, n) + ',' + (H - PB) + '"/><polyline class="ch-line" points="' + pts.join(' ') + '"/>' + xl + '</svg>';
  }
  /* رسم أعمدة */
  function bar(el, labels, values) {
    const max = niceMax(Math.max.apply(null, values)), n = values.length, slot = (W - PL - PR) / n, bw = Math.min(48, slot * 0.55);
    let s = grid(max);
    values.forEach((v, i) => {
      const cx = (W - PR) - slot * (i + 0.5), y = yAt(v, max);
      s += '<rect class="ch-bar" x="' + (cx - bw / 2) + '" y="' + y + '" width="' + bw + '" height="' + (H - PB - y) + '" rx="5"><title>' + labels[i] + ': ' + fmt(v) + '</title></rect><text class="ch-text" text-anchor="middle" x="' + cx + '" y="' + (H - 8) + '">' + labels[i] + '</text>';
    });
    el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="رسم أعمدة">' + s + '</svg>';
  }
  /* رسم دائري: items = [{label, value, color}] وcolor اسم متغير CSS مثل --green */
  function donut(el, items) {
    const total = items.reduce((a, b) => a + b.value, 0) || 1, r = 60, c = 2 * Math.PI * r;
    let off = 0, s = '';
    items.forEach(it => {
      const len = c * it.value / total;
      s += '<circle cx="90" cy="90" r="' + r + '" fill="none" stroke-width="26" style="stroke:var(' + it.color + ')" stroke-dasharray="' + len + ' ' + (c - len) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 90 90)"><title>' + it.label + ': ' + fmt(it.value) + '</title></circle>';
      off += len;
    });
    el.innerHTML = '<svg viewBox="0 0 180 180" style="max-width:220px;margin:auto" role="img" aria-label="رسم دائري">' + s + '<text x="90" y="96" text-anchor="middle" class="ch-text" style="font-size:18px;font-weight:700;fill:var(--text)">' + fmt(total) + '</text></svg>' +
      '<div class="legend">' + items.map(it => '<span><i style="background:var(' + it.color + ')"></i>' + it.label + ' (' + fmt(it.value) + ')</span>').join('') + '</div>';
  }
  return { line, bar, donut };
})();
