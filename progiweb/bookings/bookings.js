// ===== سكربت صفحة حجوزاتي =====

const TABS = [
  { key: 'upcoming', label: 'القادمة' },
  { key: 'past', label: 'السابقة' },
  { key: 'cancelled', label: 'الملغاة' }
];

let activeTab = 'upcoming';

document.addEventListener('DOMContentLoaded', async function () {
  await App.ready;
  if (!App.requireAuth()) return;

  // فتح تبويب محدد من الرابط
  const wanted = App.params().get('tab');
  if (TABS.some(function (t) { return t.key === wanted; })) activeTab = wanted;

  render();
});

// تجميع الحجوزات حسب الحالة
function grouped() {
  const out = { upcoming: [], past: [], cancelled: [] };
  App.getBookings().forEach(function (b) { out[App.bookingState(b)].push(b); });
  out.upcoming.sort(function (a, b) { return a.trip.date.localeCompare(b.trip.date) || a.trip.depart - b.trip.depart; });
  out.past.sort(function (a, b) { return b.trip.date.localeCompare(a.trip.date); });
  return out;
}

// رسم التبويبات والقائمة
function render() {
  const groups = grouped();

  const tabs = document.getElementById('tabs');
  tabs.innerHTML = TABS.map(function (t) {
    return '<button type="button" role="tab" class="tab' + (t.key === activeTab ? ' is-active' : '') + '" data-tab="' + t.key + '" aria-selected="' + (t.key === activeTab) + '">' +
      t.label + '<span class="tab__count">' + groups[t.key].length + '</span></button>';
  }).join('');
  tabs.querySelectorAll('.tab').forEach(function (btn) {
    btn.addEventListener('click', function () { activeTab = btn.getAttribute('data-tab'); render(); });
  });

  const list = document.getElementById('bookingList');
  const items = groups[activeTab];

  if (!items.length) {
    const texts = {
      upcoming: ['لا توجد رحلات قادمة', 'ابحث عن رحلتك القادمة واحجز مقعدك.'],
      past: ['لا توجد رحلات سابقة', 'ستظهر هنا رحلاتك المنتهية.'],
      cancelled: ['لا توجد حجوزات ملغاة', 'الحجوزات التي تلغيها ستظهر هنا.']
    }[activeTab];
    list.innerHTML = '<div class="card empty-state"><span class="empty-state__icon">' + App.icon('ticket', 30) + '</span>' +
      '<h2>' + texts[0] + '</h2><p>' + texts[1] + '</p>' +
      (activeTab === 'upcoming' ? '<a class="btn btn--primary" href="' + App.url('home/home.html') + '">البحث عن رحلة</a>' : '') + '</div>';
    return;
  }

  list.innerHTML = items.map(card).join('');
  list.querySelectorAll('[data-view]').forEach(function (btn) {
    btn.addEventListener('click', function () { viewTicket(btn.getAttribute('data-view')); });
  });
  list.querySelectorAll('[data-cancel]').forEach(function (btn) {
    btn.addEventListener('click', function () { askCancel(btn.getAttribute('data-cancel')); });
  });
}

// بطاقة حجز
function card(b) {
  const t = b.trip;
  const cfg = Data.TYPES[t.type];
  const state = App.bookingState(b);
  return '<article class="card booking-card">' +
    '<div class="booking-card__top">' +
      '<span class="trip-card__type">' + App.icon(cfg.icon, 20) + cfg.label + '</span>' +
      '<span>' + App.statusBadge(state) + (b.sample ? ' <span class="badge badge--amber">مثال تجريبي</span>' : '') + '</span>' +
    '</div>' +
    '<div class="timeline">' +
      '<div class="timeline__point"><strong>' + App.time(t.depart) + '</strong><span>' + App.esc(App.cityName(t.from)) + '</span></div>' +
      '<div class="timeline__line"><span>' + App.duration(t.duration) + '</span></div>' +
      '<div class="timeline__point timeline__point--end"><strong>' + App.time(t.arrive) + '</strong><span>' + App.esc(App.cityName(t.to)) + '</span></div>' +
    '</div>' +
    '<div class="booking-card__info">' +
      '<span>' + App.icon('calendar', 16) + ' <strong>' + App.formatDate(t.date) + '</strong></span>' +
      '<span>المقاعد: ' + App.seatTags(b.seats) + '</span>' +
      '<span>الإجمالي: <strong>' + App.price(b.total) + '</strong></span>' +
      '<span>الرقم: <strong class="booking-card__ref">' + App.esc(b.ref) + '</strong></span>' +
    '</div>' +
    '<div class="booking-card__actions">' +
      '<button type="button" class="btn btn--primary btn--sm" data-view="' + App.esc(b.ref) + '">' + App.icon('ticket', 16) + ' عرض التذكرة</button>' +
      (state === 'upcoming' ? '<button type="button" class="btn btn--danger btn--sm" data-cancel="' + App.esc(b.ref) + '">' + App.icon('trash', 16) + ' إلغاء الحجز</button>' : '') +
    '</div>' +
  '</article>';
}

// عرض التذكرة في نافذة
function viewTicket(ref) {
  const b = App.getBooking(ref);
  if (!b) return;
  App.modal({
    title: 'تذكرة الرحلة',
    wide: true,
    body: App.ticketHtml(b),
    actions: [
      { label: 'طباعة', className: 'btn--outline', keepOpen: true, onClick: function () { window.print(); } },
      { label: 'إغلاق', className: 'btn--primary' }
    ]
  });
}

// تأكيد الإلغاء
function askCancel(ref) {
  const b = App.getBooking(ref);
  if (!b) return;
  App.modal({
    title: 'إلغاء الحجز',
    body: '<p>هل تريد إلغاء حجزك من <strong>' + App.esc(App.cityName(b.trip.from)) + '</strong> إلى <strong>' +
      App.esc(App.cityName(b.trip.to)) + '</strong> بتاريخ ' + App.formatDate(b.trip.date, false) + '؟</p>' +
      '<p class="muted" style="margin-top:8px">سيُحرَّر مقعدك ويُنقل الحجز إلى تبويب «الملغاة».</p>',
    actions: [
      { label: 'تراجع', className: 'btn--outline' },
      {
        label: 'نعم، ألغِ الحجز', className: 'btn--primary',
        onClick: async function () {
          try { await App.updateBooking(ref, { status: 'cancelled', cancelledAt: new Date().toISOString() }); } catch(e) { App.toast(e.message,'error'); return; }
          App.toast('تم إلغاء الحجز.', 'success');
          render();
        }
      }
    ]
  });
}
