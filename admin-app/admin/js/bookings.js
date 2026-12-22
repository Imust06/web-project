/* ===== صفحة الحجوزات: بحث بالرقم المرجعي وتفاصيل وإلغاء إداري بسبب مسجّل ===== */
(async function () {
  await DB.load();
  if (!Layout.init('bookings.html')) return;
  const $ = id => document.getElementById(id), wrap = $('bookings-table');

  /* دمج بيانات المسافر والرحلة والوكالة مع كل حجز */
  function loadRows() {
    const u = {}, t = {}, r = {}, a = {};
    DB.get('users').forEach(x => u[x.id] = x); DB.get('trips').forEach(x => t[x.id] = x); DB.get('routes').forEach(x => r[x.id] = x); DB.get('agencies').forEach(x => a[x.id] = x);
    return DB.get('bookings').map(b => {
      const trip = t[b.tripId] || {}, route = r[trip.routeId] || { from: '—', to: '' };
      return Object.assign({}, b, { userName: (u[b.userId] || {}).name || 'غير مسجّل', routeLabel: route.from + ' ← ' + route.to, tripDate: trip.date || '', tripTime: trip.time || '', type: trip.type, agencyName: (a[trip.agencyId] || {}).name || '—' });
    }).sort((x, y) => y.createdAt.localeCompare(x.createdAt));
  }

  const table = new DataTable({
    container: wrap, pageSize: 10, searchKeys: ['ref', 'userName'], emptyText: 'لا توجد حجوزات مطابقة.', rowKey: 'ref', onRowClick: openBooking,
    columns: [
      { label: 'الرقم المرجعي', sortKey: 'ref', render: b => '<span class="ltr"><strong>' + UI.esc(b.ref) + '</strong></span>' },
      { label: 'المسافر', sortKey: 'userName', render: b => UI.esc(b.userName) },
      { label: 'الرحلة', sortKey: 'tripDate', render: b => UI.esc(b.routeLabel) + '<br><span class="muted">' + (b.tripDate ? UI.date(b.tripDate) : '') + '</span>' },
      { label: 'المقاعد', sortKey: 'seats', render: b => b.seats },
      { label: 'المبلغ', sortKey: 'amount', render: b => UI.money(b.amount) },
      { label: 'الحالة', sortKey: 'status', render: b => UI.badge('booking', b.status) },
      { label: 'إجراءات', render: b => '<div class="row-actions"><button type="button" class="btn btn-sm btn-outline" data-act="view">التفاصيل</button>' + (b.status === 'confirmed' || b.status === 'pending' ? '<button type="button" class="btn btn-sm btn-danger" data-act="cancel">إلغاء</button>' : '') + '</div>' }
    ]
  });
  const refresh = () => table.setRows(loadRows());

  function openBooking(b) {
    const canCancel = b.status === 'confirmed' || b.status === 'pending';
    const body = UI.drawer.open('حجز ' + b.ref,
      '<dl class="detail-list"><dt>الحالة</dt><dd>' + UI.badge('booking', b.status) + '</dd><dt>المسافر</dt><dd>' + UI.esc(b.userName) + '</dd><dt>المسار</dt><dd>' + UI.esc(b.routeLabel) + '</dd>' +
      '<dt>الموعد</dt><dd>' + (b.tripDate ? UI.date(b.tripDate) + ' - ' + b.tripTime : '—') + '</dd><dt>الوسيلة</dt><dd>' + UI.esc(DB.TYPES[b.type] || '—') + '</dd><dt>الوكالة</dt><dd>' + UI.esc(b.agencyName) + '</dd>' +
      '<dt>المقاعد</dt><dd>' + b.seats + '</dd><dt>المبلغ</dt><dd>' + UI.money(b.amount) + '</dd><dt>تاريخ الحجز</dt><dd>' + UI.dateTime(b.createdAt) + '</dd>' +
      (b.cancelReason ? '<dt>سبب الإلغاء</dt><dd>' + UI.esc(b.cancelReason) + '</dd>' : '') + (b.fromTraveler ? '<dt>المصدر</dt><dd>واجهة المسافر (حقيقي محلياً)</dd>' : '') + '</dl>' +
      (canCancel ? '<div class="drawer-actions"><button type="button" class="btn btn-danger" data-act="cancel">إلغاء إداري</button></div>' : ''));
    body.addEventListener('click', e => { if (e.target.closest('[data-act="cancel"]')) cancelBooking(b.ref); });
  }

  /* إلغاء إداري: السبب إلزامي ويُسجَّل */
  async function cancelBooking(ref) {
    const r = await UI.confirm({ title: 'إلغاء الحجز ' + ref, message: 'سيُلغى الحجز وتُحرَّر مقاعده.', reasonLabel: 'سبب الإلغاء (إلزامي)', danger: true, confirmText: 'إلغاء الحجز' });
    if (!r.ok) return;
    DB.cancelBooking(ref, r.reason); DB.log('إلغاء إداري للحجز ' + ref + ' - السبب: ' + r.reason);
    UI.toast('تم إلغاء الحجز.'); UI.drawer.close(); refresh();
  }

  wrap.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const ref = b.closest('tr').dataset.id;
    if (b.dataset.act === 'cancel') cancelBooking(ref); else openBooking(loadRows().find(x => x.ref === ref));
  });
  $('search').addEventListener('input', e => table.setSearch(e.target.value));
  $('status-filter').addEventListener('change', e => { const v = e.target.value; table.setFilter(v ? b => b.status === v : null); });

  setTimeout(() => {
    refresh();
    /* البحث العام في الشريط العلوي يمرّر ?q= */
    const q = new URLSearchParams(location.search).get('q');
    if (q) { $('search').value = q; table.setSearch(q); }
  }, 200);
})();

