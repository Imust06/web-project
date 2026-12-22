/* ===== نظرة عامة: مؤشرات الوكالة والرحلات القادمة وآخر الحجوزات ===== */
(function () {
  Layout.init('dashboard.html').then(function (ready) { if (!ready) return;
  const root = document.getElementById('root');
  const ag = Store.agency();

  const rules = Store.myRules();
  const bookings = Store.myBookings();
  const valid = bookings.filter(b => b.status !== 'cancelled');
  const today = Store.today();
  const week = Store.upcoming(7).filter(t => !t.blocked);

  /* الإيراد التقديري = سعر المقعد × عدد المقاعد (دون رسوم الخدمة) */
  const revenue = valid.reduce((n, b) => n + (b.trip.price || 0) * (b.seats || []).length, 0);
  const seatsSold = valid.reduce((n, b) => n + (b.seats || []).length, 0);
  const todayCount = bookings.filter(b => (b.createdAt || '').slice(0, 10) === today).length;

  const card = (label, value, note) => '<div class="card"><div class="stat-label">' + label + '</div><div class="stat-value">' + value + '</div><div class="stat-note muted">' + note + '</div></div>';
  const route = t => UI.esc(Store.cityName(t.from)) + ' ← ' + UI.esc(Store.cityName(t.to));

  let html = '<div class="page-head"><h1>نظرة عامة</h1><a class="btn" href="trips.html">+ إضافة جدول رحلات</a></div>';
  html += '<div class="grid-cards kpis">' +
    card('الجداول النشطة', UI.num(rules.filter(r => r.active).length), 'من أصل ' + UI.num(rules.length) + ' جدول') +
    card('رحلات الأسبوع القادم', UI.num(week.length), 'مجدولة خلال 7 أيام') +
    card('الحجوزات', UI.num(valid.length), 'اليوم: ' + UI.num(todayCount)) +
    card('المقاعد المباعة', UI.num(seatsSold), 'في الحجوزات المؤكدة') +
    card('الإيراد التقديري', UI.money(revenue), 'دون رسوم المنصة') + '</div>';

  if (!rules.length) {
    html += '<div class="card empty-box"><p>لم تنشئ أي جدول رحلات بعد. أضف أول جدول ليظهر للمسافرين في صفحة البحث.</p><a class="btn" href="trips.html">إنشاء أول جدول</a></div>';
  } else {
    html += '<h2 class="section-title">الرحلات القادمة</h2><div class="table-wrap"><table class="data"><thead><tr><th>التاريخ</th><th>الوقت</th><th>المسار</th><th>المقاعد</th></tr></thead><tbody>' +
      (week.slice(0, 8).map(t => '<tr><td>' + UI.esc(t.date) + '</td><td dir="ltr">' + Store.hhmm(t.depart) + '</td><td>' + route(t) + '</td><td>' + UI.num(t.sold) + ' / ' + UI.num(t.seats) + '</td></tr>').join('') ||
        '<tr><td colspan="4" class="muted">لا رحلات في الأسبوع القادم (تحقق من أيام الجداول).</td></tr>') + '</tbody></table></div>';
  }

  const recent = bookings.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 5);
  html += '<h2 class="section-title">آخر الحجوزات <a class="btn btn-outline btn-sm" href="bookings.html">عرض الكل</a></h2>';
  html += recent.length
    ? '<div class="table-wrap"><table class="data"><thead><tr><th>المرجع</th><th>المسافر</th><th>الرحلة</th><th>المقاعد</th><th>الحالة</th></tr></thead><tbody>' +
      recent.map(b => '<tr><td dir="ltr">' + UI.esc(b.ref) + '</td><td>' + UI.esc(((b.passengers || [])[0] || {}).name || '—') + '</td><td>' + route(b.trip) + ' · ' + UI.esc(b.trip.date) + '</td><td>' + UI.num((b.seats || []).length) + '</td><td>' + UI.badge('booking', b.status) + '</td></tr>').join('') + '</tbody></table></div>'
    : '<div class="card empty-box">لا توجد حجوزات على رحلات وكالتك بعد.</div>';

  root.innerHTML = html;
});
})();

