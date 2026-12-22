/* ===== صفحة الرحلات: مراقبة وتصفية وتفاصيل المقاعد والإيراد وإلغاء الرحلة ===== */
(async function () {
  await DB.load();
  if (!Layout.init('trips.html')) return;

  const wrap = document.getElementById('trips-table');
  const agencySelect = document.getElementById('agency-filter');
  const F = { agency: '', type: '', status: '', date: '' };

  /* تجهيز صفوف الرحلات مع الحقول المشتقة */
  function loadRows() {
    const routes = {}, agencies = {}, revenue = {};
    DB.get('routes').forEach(r => routes[r.id] = r); DB.get('agencies').forEach(a => agencies[a.id] = a);
    DB.get('bookings').forEach(b => { if (b.status !== 'cancelled') revenue[b.tripId] = (revenue[b.tripId] || 0) + b.amount; });
    return DB.get('trips').map(t => {
      const r = routes[t.routeId] || { from: '—', to: '' };
      return Object.assign({}, t, { routeLabel: r.from + ' ← ' + r.to, agencyName: (agencies[t.agencyId] || {}).name || '—', when: t.date + ' ' + t.time, revenue: revenue[t.id] || 0 });
    }).sort((a, b) => b.when.localeCompare(a.when));
  }

  const table = new DataTable({
    container: wrap, pageSize: 10, searchKeys: ['routeLabel', 'agencyName'], emptyText: 'لا توجد رحلات مطابقة للتصفية.', onRowClick: openTrip,
    columns: [
      { label: 'المسار', sortKey: 'routeLabel', render: t => '<strong>' + UI.esc(t.routeLabel) + '</strong>' },
      { label: 'الوكالة', sortKey: 'agencyName', render: t => UI.esc(t.agencyName) },
      { label: 'النوع', render: t => UI.esc(DB.TYPES[t.type]) },
      { label: 'الموعد', sortKey: 'when', render: t => UI.date(t.date) + ' - <span class="ltr">' + t.time + '</span>' },
      { label: 'المقاعد', sortKey: 'sold', render: t => t.sold + ' / ' + t.seats },
      { label: 'الإيراد', sortKey: 'revenue', render: t => UI.money(t.revenue) },
      { label: 'الحالة', sortKey: 'status', render: t => UI.badge('trip', t.status) },
      { label: 'إجراءات', render: () => '<button type="button" class="btn btn-sm btn-outline" data-act="view">التفاصيل</button>' }
    ]
  });

  function refresh() { table.setRows(loadRows()); applyFilters(); }
  function applyFilters() {
    table.setFilter(t => (!F.agency || t.agencyId === F.agency) && (!F.type || t.type === F.type) && (!F.status || t.status === F.status) && (!F.date || t.date === F.date));
  }

  /* نافذة التفاصيل: مقاعد محجوزة مقابل فارغة، والإيراد */
  function openTrip(t) {
    const pct = Math.round(t.sold / t.seats * 100), canCancel = t.status === 'scheduled' || t.status === 'ongoing';
    const body = UI.drawer.open('تفاصيل الرحلة',
      '<dl class="detail-list"><dt>المسار</dt><dd>' + UI.esc(t.routeLabel) + '</dd><dt>الوكالة</dt><dd>' + UI.esc(t.agencyName) + '</dd><dt>النوع</dt><dd>' + UI.esc(DB.TYPES[t.type]) + '</dd>' +
      '<dt>الموعد</dt><dd>' + UI.date(t.date) + ' - ' + t.time + '</dd><dt>سعر المقعد</dt><dd>' + UI.money(t.price) + '</dd><dt>الإيراد</dt><dd>' + UI.money(t.revenue) + '</dd><dt>الحالة</dt><dd>' + UI.badge('trip', t.status) + '</dd></dl>' +
      '<h3 style="margin-top:18px">المقاعد</h3><div class="seat-bar" role="img" aria-label="نسبة الحجز ' + pct + '%"><span style="width:' + pct + '%"></span></div>' +
      '<p>محجوزة: <strong>' + t.sold + '</strong> — فارغة: <strong>' + (t.seats - t.sold) + '</strong> — السعة: ' + t.seats + '</p>' +
      (canCancel ? '<div class="drawer-actions"><button type="button" class="btn btn-danger" data-act="cancel">إلغاء الرحلة</button></div>' : ''));
    body.addEventListener('click', e => { if (e.target.closest('[data-act="cancel"]')) cancelTrip(t); });
  }

  /* إلغاء رحلة: يُلغي كل حجوزاتها النشطة بسبب مسجّل */
  async function cancelTrip(t) {
    const r = await UI.confirm({ title: 'إلغاء الرحلة', message: 'ستُلغى كل الحجوزات النشطة على هذه الرحلة (' + t.sold + ' مقعداً محجوزاً).', reasonLabel: 'سبب الإلغاء (إلزامي)', danger: true, confirmText: 'إلغاء الرحلة' });
    if (!r.ok) return;
    DB.get('bookings').filter(b => b.tripId === t.id && b.status !== 'cancelled').forEach(b => DB.cancelBooking(b.ref, 'إلغاء الرحلة: ' + r.reason));
    const ts = DB.get('trips'), x = ts.find(y => y.id === t.id); x.status = 'cancelled'; x.blocked = true; DB.set('trips', ts); DB.blockTrip(x, r.reason);
    DB.log('إلغاء رحلة ' + t.routeLabel + ' بتاريخ ' + t.date + ' - السبب: ' + r.reason);
    UI.toast('تم إلغاء الرحلة وحجوزاتها.'); UI.drawer.close(); refresh();
  }

  wrap.addEventListener('click', e => { const b = e.target.closest('[data-act="view"]'); if (b) openTrip(loadRows().find(t => t.id === b.closest('tr').dataset.id)); });

  /* تعبئة قائمة الوكالات وربط عناصر التصفية */
  agencySelect.innerHTML = '<option value="">كل الوكالات</option>' + DB.get('agencies').map(a => '<option value="' + a.id + '">' + UI.esc(a.name) + '</option>').join('');
  agencySelect.addEventListener('change', e => { F.agency = e.target.value; applyFilters(); });
  document.getElementById('type-filter').addEventListener('change', e => { F.type = e.target.value; applyFilters(); });
  document.getElementById('status-filter').addEventListener('change', e => { F.status = e.target.value; applyFilters(); });
  document.getElementById('date-filter').addEventListener('change', e => { F.date = e.target.value; applyFilters(); });
  document.getElementById('search').addEventListener('input', e => table.setSearch(e.target.value));
  document.getElementById('reset-btn').addEventListener('click', () => {
    Object.keys(F).forEach(k => F[k] = ''); document.getElementById('search').value = '';
    document.querySelectorAll('.toolbar select').forEach(s => s.value = ''); document.getElementById('date-filter').value = '';
    table.setSearch(''); applyFilters();
  });

  setTimeout(refresh, 200);
})();

