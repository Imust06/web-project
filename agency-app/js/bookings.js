/* ===== حجوزات الوكالة: بحث وتصفية وقائمة الركاب ===== */
(function () {
  Layout.init('bookings.html').then(function (ready) { if (!ready) return;
  const root = document.getElementById('root');
  const route = t => UI.esc(Store.cityName(t.from)) + ' ← ' + UI.esc(Store.cityName(t.to));
  const state = { q: '', status: '', date: '' };

  root.innerHTML =
    '<div class="page-head"><h1>الحجوزات</h1></div>' +
    '<form class="toolbar" id="filters"><input type="search" id="q" placeholder="بحث بالمرجع أو اسم المسافر" aria-label="بحث">' +
    '<select id="st" aria-label="الحالة"><option value="">كل الحالات</option><option value="confirmed">مؤكد</option><option value="cancelled">ملغى</option></select>' +
    '<input type="date" id="dt" aria-label="تاريخ الرحلة"></form><div id="list"></div>';

  function filtered() {
    return Store.myBookings().filter(b => {
      if (state.status && b.status !== state.status) return false;
      if (state.date && b.trip.date !== state.date) return false;
      if (state.q) {
        const hay = (b.ref + ' ' + (b.passengers || []).map(p => p.name).join(' ')).toLowerCase();
        if (hay.indexOf(state.q.toLowerCase()) === -1) return false;
      }
      return true;
    }).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  }

  function render() {
    const list = filtered(), box = document.getElementById('list');
    if (!list.length) { box.innerHTML = '<div class="card empty-box">لا توجد حجوزات مطابقة.</div>'; return; }
    box.innerHTML = '<div class="table-wrap"><table class="data"><thead><tr><th>المرجع</th><th>المسافرون</th><th>الرحلة</th><th>المقاعد</th><th>المبلغ</th><th>الدفع</th><th>الحالة</th></tr></thead><tbody>' +
      list.map(b => '<tr data-ref="' + UI.esc(b.ref) + '"><td dir="ltr">' + UI.esc(b.ref) + '</td><td>' + UI.esc((b.passengers || []).map(p => p.name).join('، ') || '—') + '</td>' +
        '<td>' + route(b.trip) + '<br><small class="muted">' + UI.esc(b.trip.date) + ' · ' + Store.hhmm(b.trip.depart) + '</small></td><td>' + UI.esc((b.seats || []).join('، ')) + '</td>' +
        '<td>' + UI.money((b.trip.price || 0) * (b.seats || []).length) + '</td><td>' + (b.paymentStatus === 'paid' ? '<span class="badge badge-green">مدفوع</span>' : '<span class="badge badge-amber">عند المحطة</span>') + '</td><td>' + UI.badge('booking', b.status) + (b.boardedAt ? ' <span class="badge badge-teal">صعد</span>' : '') + '</td></tr>').join('') + '</tbody></table></div>';
  }

  /* قائمة ركاب الرحلة (للطباعة) عند النقر على حجز */
  document.getElementById('list').addEventListener('click', e => {
    const tr = e.target.closest('tr[data-ref]'); if (!tr) return;
    const b = Store.myBookings().find(x => x.ref === tr.dataset.ref); if (!b) return;
    const same = Store.myBookings().filter(x => x.status !== 'cancelled' && x.trip.id === b.trip.id && x.trip.date === b.trip.date && x.trip.from === b.trip.from && x.trip.to === b.trip.to);
    const rows = [];
    same.forEach(x => (x.passengers || []).forEach(p => rows.push({ seat: p.seat, name: p.name, ref: x.ref })));
    rows.sort((a, c) => a.seat - c.seat);
    const body = UI.drawer.open('قائمة ركاب الرحلة',
      '<p><strong>' + route(b.trip) + '</strong><br><span class="muted">' + UI.esc(b.trip.date) + ' · ' + Store.hhmm(b.trip.depart) + '</span></p>' +
      (rows.length ? '<ul class="manifest">' + rows.map(r => '<li><span>مقعد ' + UI.esc(r.seat) + ' — ' + UI.esc(r.name) + '</span><span dir="ltr" class="muted">' + UI.esc(r.ref) + '</span></li>').join('') + '</ul>' : '<p class="muted">لا ركاب مؤكدون.</p>') +
      '<button type="button" class="btn no-print" id="printBtn" style="margin-top:16px">طباعة القائمة</button>');
    body.querySelector('#printBtn').addEventListener('click', () => window.print());
  });

  document.getElementById('filters').addEventListener('submit', e => e.preventDefault());
  document.getElementById('q').addEventListener('input', e => { state.q = e.target.value.trim(); render(); });
  document.getElementById('st').addEventListener('change', e => { state.status = e.target.value; render(); });
  document.getElementById('dt').addEventListener('change', e => { state.date = e.target.value; render(); });
  render();
});
})();

