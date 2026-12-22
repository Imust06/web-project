/* ===== صفحة التقارير: اختيار الفترة والنوع، جدول ورسم، وتصدير CSV فعلي ===== */
(async function () {
  await DB.load();
  if (!Layout.init('reports.html')) return;
  const $ = id => document.getElementById(id), root = $('report-root');
  const isoDay = d => d.toISOString().slice(0, 10);
  let current = null; /* آخر تقرير معروض، وهو ما يُصدَّر */

  $('to-date').value = isoDay(new Date());
  const start = new Date(); start.setDate(start.getDate() - 29); $('from-date').value = isoDay(start);

  /* بناء التقرير: رأس الجدول والصفوف والبيانات الرقمية للرسم */
  function build(type, from, to) {
    const trips = {}, agencies = DB.get('agencies');
    DB.get('trips').forEach(t => trips[t.id] = t);
    const list = DB.get('bookings').filter(b => { const d = b.createdAt.slice(0, 10); return d >= from && d <= to; });
    if (type === 'agencies') {
      const rows = agencies.map(a => {
        const bs = list.filter(b => (trips[b.tripId] || {}).agencyId === a.id), ok = bs.filter(b => b.status !== 'cancelled');
        const tc = DB.get('trips').filter(t => t.agencyId === a.id && t.date >= from && t.date <= to).length;
        return [a.name, DB.TYPES[a.type], tc, bs.length, ok.reduce((s, b) => s + b.amount, 0), bs.length ? Math.round((bs.length - ok.length) / bs.length * 100) : 0];
      });
      return { title: 'أداء الوكالات', head: ['الوكالة', 'النوع', 'الرحلات', 'الحجوزات', 'الإيراد (د.ج)', 'نسبة الإلغاء %'], rows, labels: rows.map(r => r[0].slice(0, 10)), values: rows.map(r => r[4]), bar: true };
    }
    const days = [];
    for (let d = new Date(from + 'T00:00:00Z'); isoDay(d) <= to; d.setUTCDate(d.getUTCDate() + 1)) days.push(isoDay(d));
    const rows = days.map(day => {
      const bs = list.filter(b => b.createdAt.slice(0, 10) === day), ok = bs.filter(b => b.status !== 'cancelled'), bad = bs.filter(b => b.status === 'cancelled');
      if (type === 'revenue') return [day, ok.length, ok.reduce((s, b) => s + b.amount, 0)];
      if (type === 'bookings') return [day, bs.length, ok.length, bad.length];
      return [day, bad.length, bad.reduce((s, b) => s + b.amount, 0)];
    });
    const heads = { revenue: ['التاريخ', 'الحجوزات المؤكدة', 'الإيراد (د.ج)'], bookings: ['التاريخ', 'كل الحجوزات', 'مؤكدة', 'ملغاة'], cancellations: ['التاريخ', 'عدد الإلغاءات', 'قيمة الحجوزات الملغاة (د.ج)'] };
    const titles = { revenue: 'الإيرادات', bookings: 'الحجوزات', cancellations: 'الإلغاءات' };
    const col = type === 'revenue' ? 2 : 1;
    return { title: titles[type], head: heads[type], rows, labels: days.map(d => Number(d.slice(8)) + '/' + Number(d.slice(5, 7))), values: rows.map(r => r[col]) };
  }

  function run() {
    const from = $('from-date').value, to = $('to-date').value, err = $('report-error'), type = $('report-type').value;
    if (!from || !to) { err.textContent = 'اختر تاريخ البداية والنهاية.'; return; }
    if (from > to) { err.textContent = 'تاريخ البداية يجب أن يسبق تاريخ النهاية.'; return; }
    if ((new Date(to) - new Date(from)) / 864e5 > 365) { err.textContent = 'الفترة القصوى سنة واحدة.'; return; }
    err.textContent = '';
    root.innerHTML = '<div class="state-box" role="status">جارٍ إعداد التقرير…</div>';
    setTimeout(() => {
      const r = current = build(type, from, to); r.name = 'report-' + type + '-' + from + '_' + to + '.csv';
      if (!r.rows.length || r.rows.every(x => x.slice(1).every(v => !v))) { root.innerHTML = '<div class="state-box">لا توجد بيانات في هذه الفترة.</div>'; return; }
      root.innerHTML = '<section class="card report-block"><h2>' + r.title + ' — ' + UI.date(from) + ' إلى ' + UI.date(to) + '</h2><div class="chart" id="report-chart"></div></section>' +
        '<div class="table-wrap"><table class="data"><thead><tr>' + r.head.map(h => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' +
        r.rows.map(row => '<tr>' + row.map((v, i) => '<td>' + (i === 0 && /^\d{4}-/.test(v) ? UI.date(v) : typeof v === 'number' ? UI.num(v) : UI.esc(v)) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
      (r.bar ? Charts.bar : Charts.line)($('report-chart'), r.labels, r.values);
    }, 200);
  }

  /* تصدير CSV فعلي من الجدول المعروض (مع BOM ليظهر العربي صحيحاً في Excel) */
  $('export-btn').addEventListener('click', () => {
    if (!current || !current.rows.length) { UI.toast('اعرض تقريراً أولاً ثم صدّره.', 'warn'); return; }
    const q = v => '"' + String(v).replace(/"/g, '""') + '"';
    const csv = '\ufeff' + [current.head].concat(current.rows).map(r => r.map(q).join(',')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = current.name;
    document.body.appendChild(a); a.click(); a.remove(); DB.log('تصدير تقرير ' + current.title); UI.toast('تم تصدير الملف.');
  });
  $('run-btn').addEventListener('click', run);
  $('report-type').addEventListener('change', run);
  run();
})();

