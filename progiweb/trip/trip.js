// ===== سكربت صفحة تفاصيل الرحلة واختيار المقاعد =====

const MAX_PAX = 6;

let trip = null;
let pax = 1;
let selected = [];

document.addEventListener('DOMContentLoaded', async function () {
  await App.ready;
  App.renderStepper(document.getElementById('stepper'), 2);

  const q = App.params();
  trip = Data.getTrip(q.get('from'), q.get('to'), q.get('date'), q.get('id'));
  const content = document.getElementById('tripContent');

  // رحلة غير موجودة أو انتهى وقتها
  if (!trip) {
    content.innerHTML = '<div class="card empty-state">' +
      '<span class="empty-state__icon">' + App.icon('info', 30) + '</span>' +
      '<h2>تعذّر العثور على هذه الرحلة</h2>' +
      '<p>ربما انتهى موعدها أو تغيّر الرابط. ابحث عن رحلة جديدة.</p>' +
      '<a class="btn btn--primary" href="' + App.url('home/home.html') + '">العودة للبحث</a></div>';
    return;
  }

  pax = Math.min(MAX_PAX, Math.max(1, Number(q.get('pax')) || 1), Math.max(1, trip.freeSeats));
  renderPage();
});

// بناء الصفحة كاملة
function renderPage() {
  const cfg = Data.TYPES[trip.type];
  const from = App.cityName(trip.from);
  const to = App.cityName(trip.to);
  const amenities = Data.amenities(trip);

  document.getElementById('tripContent').innerHTML =
    '<div class="split">' +
      '<div class="stack">' +

        // ملخص الرحلة
        '<section class="card trip-hero" aria-label="ملخص الرحلة">' +
          '<div class="trip-hero__meta">' +
            '<span class="badge badge--teal">' + App.icon(cfg.icon, 16) + '&nbsp;' + cfg.label + '</span>' +
            '<span class="badge badge--muted">' + App.esc(trip.className) + '</span>' +
            '<span class="badge badge--muted">' + App.esc(trip.operator) + '</span>' +
            '<span class="badge badge--muted">' + App.formatDate(trip.date) + '</span>' +
          '</div>' +
          '<div class="timeline">' +
            '<div class="timeline__point"><strong>' + App.time(trip.depart) + '</strong><span>' + App.esc(from) + '</span><small class="timeline__date">' + App.formatDate(trip.date, false) + '</small></div>' +
            '<div class="timeline__line"><span>' + App.duration(trip.duration) + ' · ' + trip.km + ' كم</span></div>' +
            '<div class="timeline__point timeline__point--end"><strong>' + App.time(trip.arrive) + '</strong><span>' + App.esc(to) +
              (trip.nextDay ? ' <span class="next-day">(اليوم التالي)</span>' : '') + '</span><small class="timeline__date">' + App.formatDate(trip.arriveDate, false) + '</small></div>' +
          '</div>' +
        '</section>' +

        // اختيار المقاعد
        '<section class="card card--pad" aria-labelledby="seatTitle">' +
          '<h2 class="panel-title" id="seatTitle">اختر مقاعدك</h2>' +
          '<p class="muted seat-hint">اضغط على مقعد أخضر لاختياره، واضغط عليه مجدداً لإلغاء اختياره. الاختيار مؤقت إلى أن يكتمل الحجز.</p>' +
          '<div id="seatMap"></div>' +
          // دليل الألوان أسفل المخطط
          '<div class="seat-legend" aria-label="دليل ألوان المقاعد">' +
            '<span><i class="is-free"></i> أخضر = متاح</span>' +
            '<span><i class="is-taken"></i> أزرق = محجوز</span>' +
            '<span><i class="is-selected"></i> أحمر = اختيارك الحالي</span>' +
          '</div>' +
          '<div class="seat-summary" id="seatSummary" aria-live="polite"></div>' +
        '</section>' +

        // مسار الرحلة
        '<section class="card card--pad" aria-labelledby="routeTitle">' +
          '<h2 class="panel-title" id="routeTitle">مسار الرحلة</h2>' +
          '<div class="timeline-v">' +
            '<div class="timeline-v__item"><span class="timeline-v__time">' + App.time(trip.depart) + '</span>' +
              '<div class="timeline-v__body"><strong>' + App.esc(from) + '</strong><span>' + App.esc(Data.stationName(trip.type, from)) + '</span></div></div>' +
            '<div class="timeline-v__item"><span class="timeline-v__time">' + App.time(trip.arrive) + '</span>' +
              '<div class="timeline-v__body"><strong>' + App.esc(to) + '</strong><span>' + App.esc(Data.stationName(trip.type, to)) + '</span></div></div>' +
          '</div>' +
        '</section>' +

        // المرافق والسياسات
        '<section class="card card--pad" aria-labelledby="infoTitle">' +
          '<h2 class="panel-title" id="infoTitle">المرافق</h2>' +
          '<div class="chips">' + amenities.map(function (a) { return '<span class="chip">' + App.icon('check', 16) + App.esc(a) + '</span>'; }).join('') + '</div>' +
          '<h2 class="panel-title" style="margin-top:22px">معلومات مهمة</h2>' +
          '<ul class="policy-list">' +
            '<li>' + App.icon('clock', 18) + '<span>يُرجى الحضور قبل موعد الانطلاق بـ 30 دقيقة على الأقل.</span></li>' +
            '<li>' + App.icon('bag', 18) + '<span>الأمتعة المسموحة: حقيبة سفر واحدة وحقيبة يد لكل راكب.</span></li>' +
            '<li>' + App.icon('ticket', 18) + '<span>يمكن إلغاء الحجز من صفحة «حجوزاتي» قبل موعد الرحلة.</span></li>' +
          '</ul>' +
        '</section>' +
      '</div>' +

      // الملخص الجانبي
      '<aside class="side-sticky"><div class="card card--pad" id="summary"></div></aside>' +
    '</div>';

  renderSeatMap();
  renderSummary();
  renderSeatSummary();
}

// رسم خريطة المقاعد
// الحافلة والقطار: أعمدة من 4 مقاعد (2 | ممر | 2) تمتد من المقدمة إلى المؤخرة.
//   على الحاسوب يُرسم المخطط أفقياً (المقدمة يميناً)، وعلى الهاتف عمودياً (المقدمة أعلى).
// سيارة الأجرة: صفوف بسيطة مع مقعد السائق.
function seatButton(n) {
  const isTaken = trip.occupied.indexOf(n) !== -1;
  return '<button type="button" class="seat ' + (isTaken ? 'seat--taken' : 'seat--free') + '" data-seat="' + n + '"' +
    (isTaken ? ' disabled' : '') + ' aria-pressed="false" aria-label="مقعد ' + n + (isTaken ? ' محجوز' : ' متاح') + '">' +
    '<span class="seat__num">' + n + '</span></button>';
}

function renderSeatMap() {
  const layout = Data.seatLayout(trip.type);
  const isTaxi = trip.type === 'taxi';

  // كل عنصر في layout هو «عمود» (أو صف في السيارة)
  const cols = layout.map(function (col) {
    return '<div class="seat-col">' + col.map(function (cell) {
      if (cell === null) return '<span class="seat-aisle"></span>';
      if (cell === 'driver') return '<span class="seat seat--driver" title="السائق" aria-hidden="true">' + App.icon('user', 22) + '</span>';
      return seatButton(cell);
    }).join('') + '</div>';
  }).join('');

  const map = document.getElementById('seatMap');
  map.innerHTML = '<div class="vehicle' + (isTaxi ? ' vehicle--taxi' : '') + '" style="--cols:' + layout.length + '">' +
    '<div class="vehicle__front" aria-hidden="true">' +
      '<span class="vehicle__windshield"></span>' +
      '<span class="vehicle__front-label">' + App.icon(Data.TYPES[trip.type].icon, 18) + (isTaxi ? 'السائق' : 'مقدمة المركبة') + '</span>' +
    '</div>' +
    '<div class="vehicle__body">' + cols + '</div>' +
  '</div>';

  map.addEventListener('click', function (e) {
    const btn = e.target.closest('.seat[data-seat]');
    // المقاعد المحجوزة (الزرقاء) لا يمكن اختيارها أبداً
    if (!btn || btn.disabled || btn.classList.contains('seat--taken')) return;
    toggleSeat(Number(btn.getAttribute('data-seat')));
  });
}

// اختيار مقعد أو إلغاؤه
function toggleSeat(n) {
  const i = selected.indexOf(n);
  if (i !== -1) {
    selected.splice(i, 1);
  } else {
    if (selected.length >= pax) {
      // استبدال أقدم مقعد محدد عند بلوغ الحد
      if (pax === 1) selected = [];
      else { App.toast('اخترت ' + pax + ' مقاعد بالفعل. ألغِ مقعداً أو زد عدد المسافرين.', 'error'); return; }
    }
    selected.push(n);
  }
  selected.sort(function (a, b) { return a - b; });
  refreshSeats();
  renderSummary();
}

// تحديث مظهر المقاعد
function refreshSeats() {
  document.querySelectorAll('.seat[data-seat]').forEach(function (btn) {
    const on = selected.indexOf(Number(btn.getAttribute('data-seat'))) !== -1;
    btn.classList.toggle('is-selected', on);
    btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', 'مقعد ' + btn.getAttribute('data-seat') + (on ? ' مختار' : ' متاح'));
  });
  renderSeatSummary();
}

// ملخص أسفل المخطط: عدد المقاعد المختارة والسعر الإجمالي
function renderSeatSummary() {
  const box = document.getElementById('seatSummary');
  if (!box) return;
  if (!selected.length) {
    box.innerHTML = '<span class="muted">لم تختر أي مقعد بعد.</span>';
    return;
  }
  box.innerHTML =
    '<span>المقاعد المختارة: ' + App.seatTags(selected) + '</span>' +
    '<span>العدد: <strong>' + selected.length + '</strong></span>' +
    '<span>الإجمالي: <strong>' + App.price(trip.price * selected.length) + '</strong></span>';
}

// الملخص الجانبي
function renderSummary() {
  const maxPax = Math.min(MAX_PAX, trip.freeSeats);
  const total = trip.price * selected.length;
  const ready = selected.length === pax;
  const remaining = pax - selected.length;

  const box = document.getElementById('summary');
  box.innerHTML =
    '<h2 class="panel-title">ملخص الحجز</h2>' +
    '<div class="summary-route">' + App.esc(App.cityName(trip.from)) + App.icon('arrow', 18) + App.esc(App.cityName(trip.to)) + '</div>' +
    '<p class="muted" style="font-size:.9rem">' + App.formatDate(trip.date) + ' · ' + App.time(trip.depart) + '</p>' +
    '<div class="pax-control"><span class="form-label">عدد المسافرين</span>' +
      '<span class="stepper-ctl">' +
        '<button type="button" id="paxMinus" aria-label="تقليل العدد"' + (pax <= 1 ? ' disabled' : '') + '>' + App.icon('minus', 18) + '</button>' +
        '<output aria-live="polite">' + pax + '</output>' +
        '<button type="button" id="paxPlus" aria-label="زيادة العدد"' + (pax >= maxPax ? ' disabled' : '') + '>' + App.icon('plus', 18) + '</button>' +
      '</span></div>' +
    '<div class="summary-list">' +
      '<div class="summary-row"><span>المقاعد</span><span>' + App.seatTags(selected) + '</span></div>' +
      '<div class="summary-row"><span>سعر المقعد</span><span>' + App.price(trip.price) + '</span></div>' +
    '</div>' +
    '<div class="summary-total"><span>الإجمالي</span><strong>' + App.price(total) + '</strong></div>' +
    '<button type="button" class="btn btn--primary btn--lg btn--block" id="continueBtn"' + (ready ? '' : ' disabled') + '>متابعة الحجز</button>' +
    '<p class="hint">' + (ready ? 'رسوم الخدمة تُضاف في الخطوة التالية.' : 'اختر ' + remaining + (remaining === 1 ? ' مقعداً' : ' مقاعد') + ' للمتابعة.') + '</p>';

  document.getElementById('paxMinus').addEventListener('click', function () { changePax(-1); });
  document.getElementById('paxPlus').addEventListener('click', function () { changePax(1); });
  document.getElementById('continueBtn').addEventListener('click', goToCheckout);
}

// تغيير عدد المسافرين
function changePax(delta) {
  const maxPax = Math.min(MAX_PAX, trip.freeSeats);
  pax = Math.min(maxPax, Math.max(1, pax + delta));
  // إزالة المقاعد الزائدة عند تقليل العدد
  if (selected.length > pax) selected = selected.slice(0, pax);
  refreshSeats();
  renderSummary();
}

// حفظ المسودة والانتقال إلى صفحة بيانات الركاب
function goToCheckout() {
  if (selected.length !== pax) return;
  App.draft.set({ trip: trip, seats: selected.slice() });
  // يتطلب إكمال الحجز حساباً
  if (!App.getUser()) {
    window.location.href = App.url('login/index.html?next=' + encodeURIComponent('checkout/checkout.html'));
    return;
  }
  window.location.href = App.url('checkout/checkout.html');
}
