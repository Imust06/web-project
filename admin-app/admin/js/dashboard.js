/* ===== منطق صفحة نظرة عامة: مؤشرات ورسوم وقوائم من البيانات التجريبية ===== */
(async function () {
  await DB.load();
  if (!Layout.init('dashboard.html')) return;

  const root = document.getElementById('dashboard-root');
  const isoDay = d => d.toISOString().slice(0, 10);
  const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return d; };
  const sum = (arr, f) => arr.reduce((a, x) => a + f(x), 0);

  /* بطاقة مؤشر مع مقارنة بالأمس */
  function statCard(label, value, today, yesterday, note) {
    let foot = '<div class="stat-note">' + note + '</div>';
    if (yesterday !== null) {
      if (yesterday === 0) foot = '<div class="stat-note">أمس: 0</div>';
      else {
        const pct = Math.round((today - yesterday) / yesterday * 100);
        foot = '<div class="stat-note"><span class="stat-delta ' + (pct >= 0 ? 'up' : 'down') + '">' + (pct >= 0 ? '▲ ' : '▼ ') + Math.abs(pct) + '%</span> عن أمس (' + UI.num(yesterday) + ')</div>';
      }
    }
    return '<div class="card"><div class="stat-label">' + label + '</div><div class="stat-value">' + value + '</div>' + foot + '</div>';
  }

  function render() {
    const users = DB.get('users'), agencies = DB.get('agencies'), trips = DB.get('trips');
    const bookings = DB.get('bookings'), routes = DB.get('routes'), complaints = DB.get('complaints');
    const tripById = {}, routeById = {}, userById = {};
    trips.forEach(t => tripById[t.id] = t); routes.forEach(r => routeById[r.id] = r); users.forEach(u => userById[u.id] = u);
    const routeName = b => { const r = routeById[(tripById[b.tripId] || {}).routeId]; return r ? r.from + ' ← ' + r.to : '—'; };

    const today = isoDay(new Date()), yest = isoDay(daysAgo(1));
    const valid = bookings.filter(b => b.status !== 'cancelled');
    const onDay = (list, d) => list.filter(b => b.createdAt.slice(0, 10) === d);

    /* المؤشرات */
    const bToday = onDay(bookings, today).length, bYest = onDay(bookings, yest).length;
    const rToday = sum(onDay(valid, today), b => b.amount), rYest = sum(onDay(valid, yest), b => b.amount);
    const tToday = trips.filter(t => t.date === today).length, tYest = trips.filter(t => t.date === yest).length;
    const activeUsers = users.filter(u => u.status === 'active').length;
    const approved = agencies.filter(a => a.status === 'approved').length;
    const pending = agencies.filter(a => a.status === 'pending');
    const openComplaints = complaints.filter(c => c.status !== 'resolved');
    const lateComplaints = openComplaints.filter(c => Date.now() - new Date(c.createdAt) > 3 * 864e5);

    /* بيانات الرسوم */
    const labels = [], perDay = [];
    for (let i = 29; i >= 0; i--) { const d = daysAgo(i); labels.push(d.getDate() + '/' + (d.getMonth() + 1)); perDay.push(onDay(bookings, isoDay(d)).length); }
    const revByType = { train: 0, bus: 0, taxi: 0 };
    valid.forEach(b => { const t = tripById[b.tripId]; if (t) revByType[t.type] += b.amount; });
    const statusColors = { confirmed: '--green', pending: '--amber', completed: '--gray', cancelled: '--red' };
    const statusItems = Object.keys(statusColors).map(s => ({ label: UI.statusLabel('booking', s), value: bookings.filter(b => b.status === s).length, color: statusColors[s] }));

    /* أكثر 5 مسارات طلباً */
    const byRoute = {};
    valid.forEach(b => { const t = tripById[b.tripId]; if (t) byRoute[t.routeId] = (byRoute[t.routeId] || 0) + 1; });
    const top = Object.keys(byRoute).sort((a, b) => byRoute[b] - byRoute[a]).slice(0, 5);
    const topMax = top.length ? byRoute[top[0]] : 1;

    /* آخر 8 حجوزات */
    const last = bookings.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8);

    /* التنبيهات */
    const alerts = [];
    if (pending.length) alerts.push('<a class="alert-item" href="agencies.html"><span>وكالات بانتظار الموافقة</span><strong>' + pending.length + '</strong></a>');
    if (lateComplaints.length) alerts.push('<a class="alert-item" href="complaints.html"><span>شكاوى متأخرة (أكثر من 3 أيام)</span><strong>' + lateComplaints.length + '</strong></a>');

    root.innerHTML =
      '<div class="grid-cards stats">' +
        statCard('الحجوزات اليوم', UI.num(bToday), bToday, bYest) +
        statCard('الإيرادات اليوم', UI.money(rToday), rToday, rYest) +
        statCard('المستخدمون النشطون', UI.num(activeUsers), 0, null, 'من أصل ' + users.length + ' مستخدماً') +
        statCard('الوكالات المعتمدة', UI.num(approved), 0, null, 'من أصل ' + agencies.length + ' وكالات') +
        statCard('الرحلات اليوم', UI.num(tToday), tToday, tYest) +
        statCard('الشكاوى المفتوحة', UI.num(openComplaints.length), 0, null, 'المتأخرة منها: ' + lateComplaints.length) +
      '</div>' +
      '<div class="grid-2 dash-block">' +
        '<section class="card"><h2>حجوزات آخر 30 يوماً</h2><div class="chart" id="chart-line"></div></section>' +
        '<section class="card"><h2>الإيرادات حسب وسيلة النقل (د.ج)</h2><div class="chart" id="chart-bar"></div></section>' +
      '</div>' +
      '<div class="grid-2 dash-block">' +
        '<section class="card"><h2>توزيع الحجوزات حسب الحالة</h2><div class="chart" id="chart-donut"></div></section>' +
        '<section class="card"><h2>أكثر 5 مسارات طلباً</h2>' + (top.length ? top.map(id => {
          const r = routeById[id]; return '<div class="rank-row"><span>' + UI.esc(r.from + ' ← ' + r.to) + '</span><strong>' + byRoute[id] + ' حجز</strong><div class="rank-bar"><span style="width:' + Math.round(byRoute[id] / topMax * 100) + '%"></span></div></div>';
        }).join('') : '<div class="state-box">لا توجد حجوزات بعد.</div>') + '</section>' +
      '</div>' +
      '<div class="grid-2 dash-block">' +
        '<section class="card"><h2>آخر 8 حجوزات</h2>' + (last.length ? '<div class="table-wrap compact"><table class="data"><thead><tr><th>الرقم المرجعي</th><th>المسافر</th><th>المسار</th><th>المبلغ</th><th>الحالة</th></tr></thead><tbody>' +
          last.map(b => '<tr><td><span class="ltr">' + UI.esc(b.ref) + '</span></td><td>' + UI.esc((userById[b.userId] || {}).name || '—') + '</td><td>' + UI.esc(routeName(b)) + '</td><td>' + UI.money(b.amount) + '</td><td>' + UI.badge('booking', b.status) + '</td></tr>').join('') +
          '</tbody></table></div>' : '<div class="state-box">لا توجد حجوزات بعد.</div>') + '</section>' +
        '<section class="card"><h2>تنبيهات تحتاج انتباهاً</h2>' + (alerts.length ? alerts.join('') : '<div class="state-box">لا توجد تنبيهات حالياً.</div>') + '</section>' +
      '</div>';

    Charts.line(document.getElementById('chart-line'), labels, perDay);
    Charts.bar(document.getElementById('chart-bar'), [DB.TYPES.train, 'حافلة', 'سيارة أجرة'], [revByType.train, revByType.bus, revByType.taxi]);
    Charts.donut(document.getElementById('chart-donut'), statusItems);
  }

  /* حالة التحميل ثم الرسم، مع حالة خطأ وزر إعادة المحاولة */
  function load() {
    root.innerHTML = '<div class="state-box" role="status">جارٍ التحميل…</div>';
    setTimeout(() => {
      try { render(); }
      catch (e) {
        root.innerHTML = '<div class="state-box"><p>تعذر تحميل البيانات التجريبية.</p><button type="button" class="btn btn-sm" id="retry">إعادة المحاولة</button><button type="button" class="btn btn-outline btn-sm" id="reseed">إعادة تحميل البيانات</button></div>';
        document.getElementById('retry').addEventListener('click', load);
        document.getElementById('reseed').addEventListener('click', async () => { await DB.reset(); load(); });
      }
    }, 250);
  }
  load();
})();

