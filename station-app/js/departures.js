/* ===== انطلاقات اليوم من هذه المحطة: الحجوزات والصعود والمبالغ غير المستلمة ===== */
(async function () {
  await Store.load();
  if (!Layout.init('departures.html')) return;
  const me = Store.session(), list = Store.todays();
  const groups = {};
  list.forEach(b => {
    const t = b.trip, key = t.id + '|' + t.to;
    (groups[key] = groups[key] || { t: t, seats: 0, boarded: 0, unpaid: 0, bookings: 0 });
    const g = groups[key]; g.bookings++; g.seats += (b.seats || []).length;
    if (b.boardedAt) g.boarded += (b.seats || []).length;
    if (b.paymentStatus !== 'paid') g.unpaid += b.total || 0;
  });
  const rows = Object.keys(groups).map(k => groups[k]).sort((a, b) => a.t.depart - b.t.depart);
  document.getElementById('root').innerHTML =
    '<div class="page-head"><h1>انطلاقات اليوم</h1></div><p class="muted">محطة ' + UI.esc(Store.cityName(me.city)) + ' · ' + UI.esc(Store.today()) + '</p>' +
    (rows.length
      ? '<div class="table-wrap"><table class="data"><thead><tr><th>الوقت</th><th>الوجهة</th><th>الوكالة</th><th>المقاعد المحجوزة</th><th>صعدوا</th><th>مبالغ غير مستلمة</th></tr></thead><tbody>' +
        rows.map(g => '<tr><td dir="ltr">' + Store.hhmm(g.t.depart) + '</td><td>' + UI.esc(Store.cityName(g.t.to)) + '</td><td>' + UI.esc(g.t.operator) + '</td><td>' + UI.num(g.seats) + '</td><td>' + UI.num(g.boarded) + ' / ' + UI.num(g.seats) + '</td><td>' + (g.unpaid ? UI.money(g.unpaid) : '—') + '</td></tr>').join('') + '</tbody></table></div>'
      : '<div class="card empty-box">لا توجد حجوزات تنطلق من هذه المحطة اليوم.</div>');
})();
