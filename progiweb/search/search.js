// ===== سكربت صفحة نتائج البحث =====

// حالة البحث الحالية (من الرابط)
const state = {
  from: '', to: '', date: '', pax: 1, type: 'all',
  trips: [],
  filters: { types: [], times: [], maxPrice: 0, onlyAvailable: false },
  sort: 'earliest',
  openId: null,   // الرحلة التي فُتح مخطط مقاعدها
  seats: []       // المقاعد المختارة مؤقتاً (لا تُعدّ حجزاً)
};

document.addEventListener('DOMContentLoaded', async function () {
  await App.ready;
  const q = App.params();
  state.from = q.get('from') || '';
  state.to = q.get('to') || '';
  state.date = q.get('date') || App.todayStr();
  state.pax = Math.min(6, Math.max(1, Number(q.get('pax')) || 1));
  state.type = q.get('type') || 'all';

  App.renderStepper(document.getElementById('stepper'), 1);
  App.renderSearchForm(document.getElementById('searchHost'), state, 'sf');

  // البحث يحتاج مدينتين صحيحتين
  if (!Data.cityById(state.from) || !Data.cityById(state.to) || state.from === state.to) {
    showNoSearch();
    return;
  }

  // قيمة بدائية لنوع النقل من الرابط
  if (state.type !== 'all') state.filters.types = [state.type];
  setupFilters();
  setupSeatEvents();
  loadTrips();

  document.getElementById('sortSelect').addEventListener('change', function (e) {
    state.sort = e.target.value;
    renderTrips();
  });

  const toggle = document.getElementById('filtersToggle');
  toggle.innerHTML = App.icon('filter', 18) + ' تصفية';
  toggle.addEventListener('click', function () {
    document.getElementById('filters').classList.toggle('is-open');
  });
});

// عرض رسالة عند غياب بيانات البحث
function showNoSearch() {
  document.getElementById('dateStrip').hidden = true;
  document.querySelector('.results-layout').innerHTML =
    '<div class="card empty-state" style="grid-column:1/-1">' +
      '<span class="empty-state__icon">' + App.icon('search', 30) + '</span>' +
      '<h2>ابدأ بتحديد وجهتك</h2>' +
      '<p>اختر مدينتي المغادرة والوصول والتاريخ من النموذج أعلاه لعرض الرحلات.</p>' +
    '</div>';
}

// توليد رحلات اليوم المختار
function loadTrips() {
  state.openId = null; state.seats = [];
  state.trips = Data.generateTrips(state.from, state.to, state.date);
  renderDateStrip();

  // ضبط شريط السعر حسب أسعار الرحلات
  const prices = state.trips.map(function (t) { return t.price; });
  const range = document.getElementById('priceRange');
  if (prices.length) {
    const min = Math.floor(Math.min.apply(null, prices) / 50) * 50;
    const max = Math.ceil(Math.max.apply(null, prices) / 50) * 50;
    range.min = min; range.max = max; range.step = 50;
    range.value = max;
    state.filters.maxPrice = max;
    document.getElementById('priceMin').textContent = App.price(min);
  }
  range.disabled = !prices.length;
  updatePriceLabel();

  // تحديد خانات نوع النقل حسب الرابط
  document.querySelectorAll('input[name="type"]').forEach(function (c) {
    c.checked = state.filters.types.indexOf(c.value) !== -1;
  });
  renderTrips();
}

// شريط الأيام (سبعة أيام حول التاريخ المختار دون الماضي)
function renderDateStrip() {
  const today = App.todayStr();
  let start = Data.addDays(state.date, -3);
  if (start < today) start = today;
  const strip = document.getElementById('dateStrip');
  let html = '';
  for (let i = 0; i < 7; i++) {
    const d = Data.addDays(start, i);
    const dt = new Date(d + 'T12:00:00');
    const weekday = dt.toLocaleDateString('ar-DZ-u-nu-latn', { weekday: 'long' });
    const label = dt.toLocaleDateString('ar-DZ-u-nu-latn', { day: 'numeric', month: 'short' });
    html += '<button type="button" class="date-chip' + (d === state.date ? ' is-active' : '') + '" data-date="' + d + '">' +
      '<strong>' + label + '</strong><span>' + weekday + '</span></button>';
  }
  strip.innerHTML = html;
  strip.querySelectorAll('.date-chip').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.date = btn.getAttribute('data-date');
      // تحديث الرابط دون إعادة تحميل الصفحة
      const q = App.params();
      q.set('date', state.date);
      history.replaceState(null, '', 'search.html?' + q.toString());
      const dateInput = document.getElementById('sfDate');
      if (dateInput) dateInput.value = state.date;
      loadTrips();
    });
  });
}

// ربط عناصر التصفية
function setupFilters() {
  const f = state.filters;

  document.querySelectorAll('input[name="type"]').forEach(function (c) {
    c.addEventListener('change', function () {
      f.types = Array.from(document.querySelectorAll('input[name="type"]:checked')).map(function (x) { return x.value; });
      renderTrips();
    });
  });
  document.querySelectorAll('input[name="time"]').forEach(function (c) {
    c.addEventListener('change', function () {
      f.times = Array.from(document.querySelectorAll('input[name="time"]:checked')).map(function (x) { return x.value; });
      renderTrips();
    });
  });
  document.getElementById('priceRange').addEventListener('input', function (e) {
    f.maxPrice = Number(e.target.value);
    updatePriceLabel();
    renderTrips();
  });
  document.getElementById('onlyAvailable').addEventListener('change', function (e) {
    f.onlyAvailable = e.target.checked;
    renderTrips();
  });
  document.getElementById('resetFilters').addEventListener('click', function () {
    f.types = []; f.times = []; f.onlyAvailable = false;
    document.querySelectorAll('.filters input[type="checkbox"]').forEach(function (c) { c.checked = false; });
    const range = document.getElementById('priceRange');
    range.value = range.max;
    f.maxPrice = Number(range.max);
    updatePriceLabel();
    renderTrips();
  });
}

function updatePriceLabel() {
  const range = document.getElementById('priceRange');
  document.getElementById('priceCurrent').textContent = range.disabled ? '' : 'حتى ' + App.price(Number(range.value));
}

// تحديد فترة اليوم لوقت الانطلاق
function dayPart(minutes) {
  if (minutes < 360) return 'night';
  if (minutes < 720) return 'morning';
  if (minutes < 1080) return 'afternoon';
  return 'evening';
}

// تطبيق التصفية والترتيب
function filteredTrips() {
  const f = state.filters;
  let list = state.trips.filter(function (t) {
    if (f.types.length && f.types.indexOf(t.type) === -1) return false;
    if (f.times.length && f.times.indexOf(dayPart(t.depart)) === -1) return false;
    if (f.maxPrice && t.price > f.maxPrice) return false;
    if (f.onlyAvailable && t.freeSeats < state.pax) return false;
    return true;
  });
  list = list.slice().sort(function (a, b) {
    if (state.sort === 'cheapest') return a.price - b.price;
    if (state.sort === 'shortest') return a.duration - b.duration;
    return a.depart - b.depart;
  });
  return list;
}

// بطاقة رحلة واحدة
function tripCard(t) {
  const cfg = Data.TYPES[t.type];
  const enough = t.freeSeats >= state.pax;
  let seatsText, seatsClass = '';
  if (t.freeSeats === 0) { seatsText = 'مكتملة'; seatsClass = 'is-full'; }
  else if (!enough) { seatsText = 'متبقّي ' + t.freeSeats + ' فقط'; seatsClass = 'is-low'; }
  else if (t.freeSeats <= 5) { seatsText = 'متبقّي ' + t.freeSeats + ' مقاعد'; seatsClass = 'is-low'; }
  else seatsText = t.freeSeats + ' مقعداً متاحاً';

  const q = new URLSearchParams({ from: t.from, to: t.to, date: t.date, id: t.id, pax: Math.min(state.pax, Math.max(1, t.freeSeats)) });

  return '<article class="card trip-card">' +
    '<div class="trip-card__main">' +
      '<div class="trip-card__top">' +
        '<span class="trip-card__type">' + App.icon(cfg.icon, 20) + cfg.label + '</span>' +
        '<span>' + App.esc(t.operator) + '</span>' +
        '<span class="badge badge--muted">' + App.esc(t.className) + '</span>' +
      '</div>' +
      '<div class="timeline">' +
        '<div class="timeline__point"><strong>' + App.time(t.depart) + '</strong><span>' + App.esc(App.cityName(t.from)) + '</span><small class="timeline__date">' + App.formatDate(t.date, false) + '</small></div>' +
        '<div class="timeline__line"><span>' + App.duration(t.duration) + '</span></div>' +
        '<div class="timeline__point timeline__point--end"><strong>' + App.time(t.arrive) + '</strong><span>' + App.esc(App.cityName(t.to)) +
          (t.nextDay ? ' <span class="next-day">(اليوم التالي)</span>' : '') + '</span><small class="timeline__date">' + App.formatDate(t.arriveDate, false) + '</small></div>' +
      '</div>' +
    '</div>' +
    '<div class="trip-card__side">' +
      '<div class="trip-card__price">' + App.price(t.price) + '<small>للمقعد الواحد</small></div>' +
      '<span class="seats-left ' + seatsClass + '">' + seatsText + '</span>' +
      (t.freeSeats === 0
        ? '<button type="button" class="btn btn--outline btn--sm" disabled>غير متاحة</button>'
        : '<button type="button" class="btn btn--primary btn--sm" data-open="' + t.id + '" aria-expanded="' + (state.openId === t.id) + '">' +
            (state.openId === t.id ? 'إخفاء المقاعد' : 'اختر المقعد') + '</button>' +
          '<a class="trip-card__details" href="' + App.url('trip/trip.html?' + q.toString()) + '">تفاصيل الرحلة</a>') +
    '</div>' +
    (state.openId === t.id ? '<div class="trip-card__seats">' + seatPanel(t) + '</div>' : '') +
  '</article>';
}

// عرض القائمة
function renderTrips() {
  const list = filteredTrips();
  const title = document.getElementById('resultsTitle');
  title.innerHTML = App.esc(App.cityName(state.from)) + ' ← ' + App.esc(App.cityName(state.to)) +
    '<small>' + App.formatDate(state.date) + ' · ' + list.length + (list.length === 1 ? ' رحلة' : ' رحلات') + '</small>';

  const box = document.getElementById('tripList');
  if (!list.length) {
    const hasAny = state.trips.length > 0;
    box.innerHTML = '<div class="card empty-state">' +
      '<span class="empty-state__icon">' + App.icon('search', 30) + '</span>' +
      '<h2>' + (hasAny ? 'لا توجد رحلات تطابق التصفية' : 'لا توجد رحلات في هذا اليوم') + '</h2>' +
      '<p>' + (hasAny ? 'جرّب تخفيف عوامل التصفية لعرض المزيد من الرحلات.' : 'جرّب يوماً آخر من الشريط أعلاه.') + '</p>' +
      (hasAny ? '<button type="button" class="btn btn--primary" id="emptyReset">إعادة ضبط التصفية</button>' : '') +
    '</div>';
    const reset = document.getElementById('emptyReset');
    if (reset) reset.addEventListener('click', function () { document.getElementById('resetFilters').click(); });
    return;
  }
  box.innerHTML = list.map(tripCard).join('');
}


// ===== اختيار المقاعد داخل بطاقة الرحلة =====

// عدد المقاعد المطلوب اختيارها لهذه الرحلة
function wantedSeats(t) { return Math.min(state.pax, Math.max(1, t.freeSeats)); }

// لوحة المقاعد: مخطط علوي للمركبة + دليل الألوان + الملخص
// الحافلة والقطار: أعمدة (2 | ممر | 2)، سيارة الأجرة: صفوف مع مقعد السائق
function seatPanel(t) {
  const layout = Data.seatLayout(t.type);
  const isTaxi = t.type === 'taxi';
  const cols = layout.map(function (col) {
    return '<div class="seat-col">' + col.map(function (cell) {
      if (cell === null) return '<span class="seat-aisle"></span>';
      if (cell === 'driver') return '<span class="seat seat--driver" title="السائق" aria-hidden="true">' + App.icon('user', 22) + '</span>';
      const taken = t.occupied.indexOf(cell) !== -1;
      const on = state.seats.indexOf(cell) !== -1;
      return '<button type="button" class="seat ' + (taken ? 'seat--taken' : 'seat--free') + (on ? ' is-selected' : '') + '" data-seat="' + cell + '"' +
        (taken ? ' disabled' : '') + ' aria-pressed="' + on + '" aria-label="مقعد ' + cell + (taken ? ' محجوز' : on ? ' مختار' : ' متاح') + '">' +
        '<span class="seat__num">' + cell + '</span></button>';
    }).join('') + '</div>';
  }).join('');

  return '<h3 class="panel-title">اختر ' + (wantedSeats(t) === 1 ? 'مقعدك' : wantedSeats(t) === 2 ? 'مقعدين' : wantedSeats(t) + ' مقاعد') + '</h3>' +
    '<div class="seat-map"><div class="vehicle' + (isTaxi ? ' vehicle--taxi' : '') + '" style="--cols:' + layout.length + '">' +
      '<div class="vehicle__front" aria-hidden="true"><span class="vehicle__windshield"></span>' +
        '<span class="vehicle__front-label">' + App.icon(Data.TYPES[t.type].icon, 18) + (isTaxi ? 'السائق' : 'مقدمة المركبة') + '</span></div>' +
      '<div class="vehicle__body">' + cols + '</div></div></div>' +
    '<div class="seat-legend" aria-label="دليل ألوان المقاعد">' +
      '<span><i class="is-free"></i> أخضر = متاح</span>' +
      '<span><i class="is-taken"></i> أزرق = محجوز</span>' +
      '<span><i class="is-selected"></i> أحمر = اختيارك الحالي</span></div>' +
    '<div class="seat-summary" data-role="summary"></div>' +
    '<div class="seat-actions"><button type="button" class="btn btn--primary" data-role="continue" disabled>متابعة الحجز</button></div>';
}

// تحديث الملخص وزر المتابعة دون إعادة رسم القائمة
function refreshSeatPanel(card) {
  const t = state.trips.find(function (x) { return x.id === state.openId; });
  if (!t || !card) return;
  card.querySelectorAll('.seat[data-seat]').forEach(function (b) {
    const on = state.seats.indexOf(Number(b.getAttribute('data-seat'))) !== -1;
    b.classList.toggle('is-selected', on);
    b.setAttribute('aria-pressed', String(on));
  });
  const need = wantedSeats(t);
  const left = need - state.seats.length;
  card.querySelector('[data-role="summary"]').innerHTML = state.seats.length
    ? '<span>المقاعد: ' + App.seatTags(state.seats) + '</span><span>العدد: <strong>' + state.seats.length + '</strong></span>' +
      '<span>الإجمالي: <strong>' + App.price(t.price * state.seats.length) + '</strong></span>'
    : '<span class="muted">لم تختر أي مقعد بعد.</span>';
  const btn = card.querySelector('[data-role="continue"]');
  btn.disabled = left !== 0;
  btn.textContent = left === 0 ? 'متابعة الحجز' : 'اختر ' + left + (left === 1 ? ' مقعداً' : ' مقاعد') + ' للمتابعة';
}

// ربط أحداث القائمة (مرة واحدة): فتح المخطط، اختيار مقعد، المتابعة
function setupSeatEvents() {
  document.getElementById('tripList').addEventListener('click', function (e) {
    const open = e.target.closest('[data-open]');
    if (open) {
      const id = open.getAttribute('data-open');
      state.openId = state.openId === id ? null : id;
      state.seats = [];
      renderTrips();
      const card = document.querySelector('.trip-card__seats');
      if (card) { refreshSeatPanel(card.closest('.trip-card')); card.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
      return;
    }
    const card = e.target.closest('.trip-card');
    const seat = e.target.closest('.seat[data-seat]');
    if (seat && card) {
      // المقعد المحجوز (الأزرق) لا يُختار أبداً
      if (seat.disabled || seat.classList.contains('seat--taken')) return;
      const t = state.trips.find(function (x) { return x.id === state.openId; });
      const n = Number(seat.getAttribute('data-seat'));
      const i = state.seats.indexOf(n);
      if (i !== -1) state.seats.splice(i, 1);
      else {
        if (state.seats.length >= wantedSeats(t)) {
          if (wantedSeats(t) === 1) state.seats = [];
          else { App.toast('اخترت ' + wantedSeats(t) + ' مقاعد بالفعل. ألغِ مقعداً أولاً.', 'error'); return; }
        }
        state.seats.push(n);
      }
      state.seats.sort(function (a, b) { return a - b; });
      refreshSeatPanel(card);
      return;
    }
    if (e.target.closest('[data-role="continue"]')) {
      const t = state.trips.find(function (x) { return x.id === state.openId; });
      if (!t || state.seats.length !== wantedSeats(t)) return;
      App.draft.set({ trip: t, seats: state.seats.slice() });
      window.location.href = App.getUser()
        ? App.url('checkout/checkout.html')
        : App.url('login/index.html?next=' + encodeURIComponent('checkout/checkout.html'));
    }
  });
}
