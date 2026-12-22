/* ===== صفحة المستخدمين: بحث وتصفية وترتيب وتفاصيل وحظر/رفع حظر ===== */
(async function () {
  await DB.load();
  if (!Layout.init('users.html')) return;

  const wrap = document.getElementById('users-table');

  /* دمج عدد الحجوزات مع كل مستخدم */
  function loadRows() {
    const counts = {};
    DB.get('bookings').forEach(b => { counts[b.userId] = (counts[b.userId] || 0) + 1; });
    return DB.get('users').map(u => Object.assign({}, u, { bookingsCount: counts[u.id] || 0 }));
  }

  const table = new DataTable({
    container: wrap, pageSize: 10, searchKeys: ['name', 'email', 'phone', 'wilaya'],
    emptyText: 'لا يوجد مستخدمون مطابقون للبحث.', onRowClick: openUser,
    columns: [
      { label: 'الاسم', sortKey: 'name', render: u => '<strong>' + UI.esc(u.name) + '</strong>' },
      { label: 'البريد', render: u => '<span class="ltr">' + UI.esc(u.email) + '</span>' },
      { label: 'الهاتف', render: u => '<span class="ltr">' + UI.esc(u.phone || '—') + '</span>' },
      { label: 'الولاية', sortKey: 'wilaya', render: u => UI.esc(u.wilaya) },
      { label: 'تاريخ التسجيل', sortKey: 'createdAt', render: u => UI.date(u.createdAt) },
      { label: 'الحجوزات', sortKey: 'bookingsCount', render: u => u.bookingsCount },
      { label: 'الحالة', sortKey: 'status', render: u => UI.badge('user', u.status) },
      { label: 'إجراءات', render: u => '<div class="row-actions"><button type="button" class="btn btn-sm btn-outline" data-act="view">التفاصيل</button>' +
          '<button type="button" class="btn btn-sm ' + (u.status === 'banned' ? '' : 'btn-danger') + '" data-act="ban">' + (u.status === 'banned' ? 'رفع الحظر' : 'حظر') + '</button></div>' }
    ]
  });

  function refresh() { table.setRows(loadRows()); }

  /* حظر أو رفع حظر بعد تأكيد */
  async function toggleBan(id) {
    const u = DB.get('users').find(x => x.id === id); if (!u) return;
    const ban = u.status !== 'banned';
    const r = await UI.confirm({ title: ban ? 'حظر المستخدم' : 'رفع الحظر', message: (ban ? 'سيُمنع ' : 'سيُسمح من جديد لـ ') + u.name + (ban ? ' من الدخول والحجز.' : ' بالدخول والحجز.'), danger: ban, confirmText: ban ? 'حظر' : 'رفع الحظر' });
    if (!r.ok) return;
    DB.setUserStatus(id, ban ? 'banned' : 'active');
    DB.log((ban ? 'حظر المستخدم ' : 'رفع الحظر عن ') + u.name);
    UI.toast(ban ? 'تم حظر المستخدم.' : 'تم رفع الحظر.');
    UI.drawer.close(); refresh();
  }

  /* نافذة التفاصيل مع حجوزات المستخدم */
  function openUser(row) {
    const trips = {}, routes = {};
    DB.get('trips').forEach(t => trips[t.id] = t); DB.get('routes').forEach(r => routes[r.id] = r);
    const list = DB.userBookings(row.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10);
    const body = UI.drawer.open(row.name,
      '<dl class="detail-list"><dt>البريد</dt><dd><span class="ltr">' + UI.esc(row.email) + '</span></dd><dt>الهاتف</dt><dd><span class="ltr">' + UI.esc(row.phone || '—') + '</span></dd>' +
      '<dt>الولاية</dt><dd>' + UI.esc(row.wilaya) + '</dd><dt>تاريخ التسجيل</dt><dd>' + UI.date(row.createdAt) + '</dd><dt>الحالة</dt><dd>' + UI.badge('user', row.status) + '</dd></dl>' +
      '<div class="drawer-section"><h3>حجوزات المستخدم (' + row.bookingsCount + ')</h3>' + (list.length ?
        '<div class="table-wrap"><table class="data"><thead><tr><th>المرجع</th><th>المسار</th><th>المبلغ</th><th>الحالة</th></tr></thead><tbody>' +
        list.map(b => { const t = trips[b.tripId], r = t && routes[t.routeId]; return '<tr><td><span class="ltr">' + UI.esc(b.ref) + '</span></td><td>' + UI.esc(r ? r.from + ' ← ' + r.to : '—') + '</td><td>' + UI.money(b.amount) + '</td><td>' + UI.badge('booking', b.status) + '</td></tr>'; }).join('') +
        '</tbody></table></div>' : '<div class="state-box">لا توجد حجوزات لهذا المستخدم.</div>') + '</div>' +
      '<div class="drawer-actions"><button type="button" class="btn ' + (row.status === 'banned' ? '' : 'btn-danger') + '" data-act="ban">' + (row.status === 'banned' ? 'رفع الحظر' : 'حظر المستخدم') + '</button></div>');
    body.addEventListener('click', e => { if (e.target.closest('[data-act="ban"]')) toggleBan(row.id); });
  }

  /* أزرار الجدول */
  wrap.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const id = b.closest('tr').dataset.id;
    if (b.dataset.act === 'ban') toggleBan(id);
    else openUser(loadRows().find(u => u.id === id));
  });

  /* البحث والتصفية */
  document.getElementById('search').addEventListener('input', e => table.setSearch(e.target.value));
  document.getElementById('status-filter').addEventListener('change', e => { const v = e.target.value; table.setFilter(v ? u => u.status === v : null); });
  document.getElementById('sync-btn').addEventListener('click', async () => { await DB.sync(); refresh(); UI.toast('تمت المزامنة مع واجهة المسافر.'); });

  setTimeout(refresh, 200);
})();

