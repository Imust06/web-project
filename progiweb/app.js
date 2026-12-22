// ===== المنطق المشترك بين كل صفحات الموقع =====
// يشمل: الوضع الداكن، رأس الموقع وتذييله، حساب المستخدم التجريبي، الحجوزات، ونموذج البحث

// ----- تطبيق الوضع المحفوظ فوراً لمنع الوميض -----
(function () {
  let theme = null;
  try { theme = localStorage.getItem('transport-theme'); } catch (e) { theme = null; }
  if (theme !== 'dark' && theme !== 'light') {
    theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.setAttribute('data-theme', theme);
})();

const APP_BASE_URL = new URL('.', document.currentScript.src);

const App = (function () {

  // إنشاء رابط صحيح من جذر المشروع مهما كان عمق الصفحة الحالية
  function url(path) { return new URL(String(path || ''), APP_BASE_URL).href; }

  // مفاتيح التخزين المحلي
  const KEYS = {
    theme: 'transport-theme',
    user: 'transport-user',
    bookings: 'transport-bookings',
    draft: 'transport-draft'
  };

  // ----- تخزين آمن -----
  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* تجاهل */ }
  }

  // ----- أدوات عامة -----

  // تهريب النص قبل إدراجه في HTML
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // تنسيق السعر: 1 500 د.ج (فاصل الآلاف مسافة ضيقة غير قابلة للكسر كي لا ينقلب ترتيب الأرقام في RTL)
  function price(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' د.ج';
  }

  // تنسيق الدقائق إلى HH:MM
  function time(minutes) {
    const h = Math.floor(minutes / 60) % 24;
    const m = minutes % 60;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  }

  // تنسيق المدة: 5 س 30 د
  function duration(minutes) {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    if (!h) return m + ' د';
    return m ? h + ' س ' + m + ' د' : h + ' س';
  }

  // تنسيق التاريخ بالعربية
  function formatDate(dateStr, withWeekday) {
    const d = new Date(dateStr + 'T12:00:00');
    try {
      return d.toLocaleDateString('ar-DZ-u-nu-latn', {
        weekday: withWeekday === false ? undefined : 'long',
        day: 'numeric', month: 'long', year: 'numeric'
      });
    } catch (e) { return dateStr; }
  }

  // تاريخ + وقت بتنسيق موحّد: «الجمعة 18 ديسمبر 2026 · 08:30»
  function dateTime(dateStr, minutes) {
    return formatDate(dateStr) + ' · ' + time(minutes);
  }

  function params() { return new URLSearchParams(window.location.search); }
  function cityName(id) { const c = Data.cityById(id); return c ? c.name : ''; }
  // تاريخ اليوم بتوقيت الجزائر
  function todayStr() { return Data.nowAlgiers().date; }

  // ----- الأيقونات -----
  const ICONS = {
    train: '<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M8 21l2-4M16 21l-2-4"/><circle cx="9" cy="14" r="0.8"/><circle cx="15" cy="14" r="0.8"/>',
    bus: '<rect x="4" y="4" width="16" height="13" rx="2"/><path d="M4 11h16M6 17v2M18 17v2"/><circle cx="8" cy="14" r="0.8"/><circle cx="16" cy="14" r="0.8"/>',
    taxi: '<path d="M5 17l1.5-5a2 2 0 0 1 1.9-1.4h7.2a2 2 0 0 1 1.9 1.4L19 17v3h-2v-1.5H7V20H5z"/><path d="M10 7h4M7 14h.01M17 14h.01"/>',
    all: '<path d="M4 7h16M4 12h16M4 17h10"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.4c2.2.6 3.5 2.5 3.5 5.6"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    arrow: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    ticket: '<path d="M3 9a2 2 0 0 0 0 6v3a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-3a2 2 0 0 1 0-6V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1z"/><path d="M14 5v14" stroke-dasharray="2 3"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5L15.5 10"/>',
    wallet: '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/>',
    headset: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="2"/><rect x="17" y="14" width="4" height="6" rx="2"/>',
    pin: '<path d="M12 21s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4-2v-4z"/>',
    chevron: '<path d="M6 9l6 6 6-6"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3.5 7l8.5 6 8.5-6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    print: '<path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><rect x="7" y="14" width="10" height="7" rx="1"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    seat: '<path d="M7 4h6a2 2 0 0 1 2 2v7H7zM5 13h14v3a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM8 18v3M16 18v3"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    bag: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>'
  };

  // رسم أيقونة SVG
  function icon(name, size) {
    const s = size || 20;
    return '<svg class="icon" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" aria-hidden="true">' +
      (ICONS[name] || '') + '</svg>';
  }

  // استبدال عناصر data-icon الموجودة في الصفحة بأيقونات
  function hydrateIcons(root) {
    (root || document).querySelectorAll('[data-icon]').forEach(function (el) {
      el.innerHTML = icon(el.getAttribute('data-icon'), Number(el.getAttribute('data-size')) || 20);
      el.removeAttribute('data-icon');
    });
  }

  // ----- حساب المستخدم التجريبي -----
  function getUser() { return read(KEYS.user, null); }
  function setUser(user) { write(KEYS.user, user); }
  function logout() {
    try { localStorage.removeItem(KEYS.user); } catch (e) { /* تجاهل */ }
    window.location.href = url('login/index.html');
  }

  // التأكد من تسجيل الدخول، وإلا التحويل إلى صفحة الدخول مع العودة لاحقاً
  function requireAuth() {
    if (getUser()) return true;
    const basePath = new URL(APP_BASE_URL).pathname;
    const page = window.location.pathname.startsWith(basePath) ? window.location.pathname.slice(basePath.length) : window.location.pathname.split('/').pop();
    window.location.replace(url('login/index.html?next=' + encodeURIComponent(page + window.location.search)));
    return false;
  }

  // ----- الحجوزات (محفوظة محلياً للعرض التجريبي) -----
  function getBookings() { return read(KEYS.bookings, []); }
  function saveBookings(list) { write(KEYS.bookings, list); }
  function getBooking(ref) {
    return getBookings().find(function (b) { return b.ref === ref; }) || null;
  }
  async function addBooking(booking) {
    const r=await fetch(url('api/auth.php'),{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'add_booking',booking})});
    const d=await r.json();if(!r.ok)throw new Error(d.message||'تعذر حفظ الحجز.');
    saveBookings([booking,...getBookings()]);
  }
  async function updateBooking(ref, changes) {
    const r=await fetch(url('api/network.php'),{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'cancel',ref})});
    const d=await r.json();if(!r.ok)throw new Error(d.message||'تعذر تحديث الحجز.');
    saveBookings(getBookings().map(b=>b.ref===ref?d.booking:b));
  }

  // توليد رقم مرجعي للحجز
  function newRef() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = 'TR-';
    for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  // حالة الحجز: ملغى أو قادم أو سابق
  function bookingState(b) {
    if (b.status === 'cancelled') return 'cancelled';
    const t = b.trip;
    // وقت الانطلاق بتوقيت الجزائر
    return Data.toTimestamp(t.date, t.depart) < Date.now() ? 'past' : 'upcoming';
  }

  // إضافة حجزين تجريبيين لأول مرة ليظهر المثال في صفحة «حجوزاتي»
  function seedSampleBookings() {
    if (getBookings().length || read('transport-seeded', false)) return;
    write('transport-seeded', true);
    const user = getUser() || { name: 'مسافر', email: '', phone: '' };

    function make(type, from, to, daysOffset, seats) {
      const date = Data.addDays(todayStr(), daysOffset);
      const trips = Data.generateTrips(from, to, date, true);
      let trip = trips.find(function (t) { return t.type === type; });
      if (!trip) {
        // في حال استبعاد رحلات اليوم نحاول بتاريخ لاحق
        trip = Data.generateTrips(from, to, Data.addDays(date, 1)).find(function (t) { return t.type === type; });
      }
      if (!trip) return null;
      return {
        ref: newRef(), status: 'confirmed', sample: true,
        createdAt: new Date().toISOString(),
        trip: trip, seats: seats,
        passengers: seats.map(function (s, i) { return { name: i === 0 ? user.name : 'مرافق', seat: s }; }),
        contact: { phone: user.phone || '', email: user.email || '' },
        fee: 50 * seats.length,
        total: trip.price * seats.length + 50 * seats.length
      };
    }

    const sample = [make('bus', 'alger', 'constantine', 5, [7, 8]), make('train', 'oran', 'alger', -20, [3])]
      .filter(Boolean);
    saveBookings(sample);
  }

  // ----- الوضع الفاتح والداكن -----
  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem(KEYS.theme, theme); } catch (e) { /* تجاهل */ }
  }
  function currentTheme() { return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'; }

  // ----- التنبيهات المنبثقة -----
  function toast(message, kind) {
    let box = document.getElementById('toastBox');
    if (!box) {
      box = document.createElement('div');
      box.id = 'toastBox';
      box.className = 'toast-box';
      box.setAttribute('role', 'status');
      box.setAttribute('aria-live', 'polite');
      document.body.appendChild(box);
    }
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ' toast--' + kind : '');
    el.textContent = message;
    box.appendChild(el);
    setTimeout(function () { el.classList.add('is-leaving'); }, 3200);
    setTimeout(function () { el.remove(); }, 3600);
  }

  // ----- النوافذ المنبثقة -----
  function modal(options) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML =
      '<div class="modal ' + (options.wide ? 'modal--wide' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(options.title || '') + '">' +
        '<div class="modal__head"><h2 class="modal__title">' + esc(options.title || '') + '</h2>' +
        '<button type="button" class="icon-btn" data-close aria-label="إغلاق">' + icon('close') + '</button></div>' +
        '<div class="modal__body"></div>' +
        (options.actions ? '<div class="modal__actions"></div>' : '') +
      '</div>';
    document.body.appendChild(overlay);
    document.body.classList.add('no-scroll');

    const body = overlay.querySelector('.modal__body');
    if (typeof options.body === 'string') body.innerHTML = options.body; else if (options.body) body.appendChild(options.body);

    function close() {
      overlay.remove();
      document.body.classList.remove('no-scroll');
      document.removeEventListener('keydown', onKey);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay || e.target.closest('[data-close]')) close();
    });

    if (options.actions) {
      const actions = overlay.querySelector('.modal__actions');
      options.actions.forEach(function (a) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn ' + (a.className || 'btn--outline');
        btn.textContent = a.label;
        btn.addEventListener('click', function () {
          if (a.onClick) a.onClick(close);
          if (!a.keepOpen) close();
        });
        actions.appendChild(btn);
      });
    }
    const first = overlay.querySelector('.modal__actions .btn, [data-close]');
    if (first) first.focus();
    return { el: overlay, close: close };
  }

  // ----- رأس الموقع وتذييله -----
  const NAV = [
    { href: url('home/home.html'), label: 'الرئيسية', page: 'home' },
    { href: url('search/search.html'), label: 'البحث عن رحلة', page: 'search' },
    { href: url('bookings/bookings.html'), label: 'حجوزاتي', page: 'bookings' },
    { href: url('help/help.html'), label: 'المساعدة', page: 'help' }
  ];

  function brandHtml(href) {
    return '<a class="brand" href="' + href + '"><span class="brand__logo" aria-hidden="true">' +
      '<svg viewBox="0 0 24 24"><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M6 15.8C6 9 18 15 18 8.2"/></svg>' +
      '</span><span class="brand__name">طريقي</span></a>';
  }

  function renderHeader() {
    const host = document.getElementById('siteHeader');
    if (!host) return;
    const page = document.body.getAttribute('data-page');
    const user = getUser();

    const links = NAV.map(function (n) {
      return '<a href="' + n.href + '"' + (n.page === page ? ' class="is-active" aria-current="page"' : '') + '>' + n.label + '</a>';
    }).join('');

    let account;
    if (user) {
      const initial = esc((user.name || 'م').trim().charAt(0));
      account =
        '<div class="user-menu" id="userMenu">' +
          '<button type="button" class="user-menu__btn" id="userMenuBtn" aria-haspopup="true" aria-expanded="false">' +
            '<span class="avatar">' + initial + '</span>' +
            '<span class="user-menu__name">' + esc(user.name) + '</span>' + icon('chevron', 16) +
          '</button>' +
          '<div class="user-menu__panel" id="userMenuPanel" hidden>' +
            '<a href="' + url('profile/profile.html') + '">' + icon('user', 18) + ' حسابي</a>' +
            '<a href="' + url('bookings/bookings.html') + '">' + icon('ticket', 18) + ' حجوزاتي</a>' +
            '<button type="button" id="logoutBtn">' + icon('logout', 18) + ' تسجيل الخروج</button>' +
          '</div>' +
        '</div>';
    } else {
      const basePath = new URL(APP_BASE_URL).pathname;
      const nextPage = window.location.pathname.startsWith(basePath) ? window.location.pathname.slice(basePath.length) : '';
      account = '<a class="btn btn--primary btn--sm" href="' + url('login/index.html?next=' + encodeURIComponent(nextPage + window.location.search)) + '">تسجيل الدخول</a>';
    }

    host.innerHTML =
      '<header class="site-header"><div class="container header__inner">' +
        brandHtml(url('home/home.html')) +
        '<nav class="main-nav" id="mainNav" aria-label="القائمة الرئيسية">' + links + '</nav>' +
        '<div class="header__actions">' +
          '<button type="button" class="icon-btn" id="themeBtn" aria-label="تبديل الوضع">' + icon(currentTheme() === 'dark' ? 'sun' : 'moon') + '</button>' +
          account +
          '<button type="button" class="icon-btn nav-toggle" id="navToggle" aria-label="فتح القائمة" aria-expanded="false">' + icon('menu') + '</button>' +
        '</div>' +
      '</div></header>';

    // زر الوضع
    document.getElementById('themeBtn').addEventListener('click', function () {
      const next = currentTheme() === 'dark' ? 'light' : 'dark';
      setTheme(next);
      this.innerHTML = icon(next === 'dark' ? 'sun' : 'moon');
    });

    // قائمة الجوال
    const navToggle = document.getElementById('navToggle');
    const nav = document.getElementById('mainNav');
    navToggle.addEventListener('click', function () {
      const open = nav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.innerHTML = icon(open ? 'close' : 'menu');
    });

    // قائمة المستخدم
    const menuBtn = document.getElementById('userMenuBtn');
    if (menuBtn) {
      const panel = document.getElementById('userMenuPanel');
      menuBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        const willOpen = panel.hidden;
        panel.hidden = !willOpen;
        menuBtn.setAttribute('aria-expanded', String(willOpen));
      });
      document.addEventListener('click', function (e) {
        if (!panel.hidden && !e.target.closest('#userMenu')) {
          panel.hidden = true;
          menuBtn.setAttribute('aria-expanded', 'false');
        }
      });
      document.getElementById('logoutBtn').addEventListener('click', logout);
    }
  }

  function renderFooter() {
    const host = document.getElementById('siteFooter');
    if (!host) return;
    host.innerHTML =
      '<footer class="site-footer"><div class="container footer__inner">' +
        '<div class="footer__about">' + brandHtml(url('home/home.html')) +
          '<p>منصة لاستكشاف وحجز وسائل النقل بين المدن الجزائرية: القطار والحافلة وسيارة الأجرة الجماعية.</p></div>' +
        '<div class="footer__col"><h3>روابط سريعة</h3>' +
          '<a href="' + url('home/home.html') + '">الرئيسية</a><a href="' + url('search/search.html') + '">البحث عن رحلة</a><a href="' + url('bookings/bookings.html') + '">حجوزاتي</a><a href="' + url('help/help.html') + '">المساعدة</a>' +
          '<a href="' + url('about.html') + '">من نحن</a><a href="' + url('terms.html') + '">الشروط والخصوصية</a></div>' +
        '<div class="footer__col"><h3>حسابي</h3>' +
          '<a href="' + url('profile/profile.html') + '">الملف الشخصي</a><a href="' + url('login/index.html') + '">تسجيل الدخول</a><a href="' + url('signup/register.html') + '">إنشاء حساب</a></div>' +
      '</div>' +
      '<div class="container footer__note">واجهة تجريبية: الرحلات والأسعار والحجوزات بيانات للعرض فقط ولا يتم أي حجز أو دفع فعلي.</div>' +
      '</footer>';
  }

  // ----- شريط الخطوات -----
  function renderStepper(el, current) {
    const steps = ['البحث', 'اختيار الرحلة والمقعد', 'بيانات الركاب', 'التأكيد'];
    el.innerHTML = '<ol class="stepper">' + steps.map(function (s, i) {
      const n = i + 1;
      const cls = n < current ? 'is-done' : (n === current ? 'is-current' : '');
      return '<li class="stepper__item ' + cls + '"' + (n === current ? ' aria-current="step"' : '') + '>' +
        '<span class="stepper__num">' + (n < current ? icon('check', 14) : n) + '</span><span class="stepper__label">' + s + '</span></li>';
    }).join('') + '</ol>';
  }

  // ----- نموذج البحث المشترك (الرئيسية والبحث) -----
  function cityOptions(selected, placeholder) {
    return '<option value="">' + placeholder + '</option>' + Data.CITIES.map(function (c) {
      return '<option value="' + c.id + '"' + (c.id === selected ? ' selected' : '') + '>' + c.name + '</option>';
    }).join('');
  }

  function renderSearchForm(host, values, prefix) {
    const v = values || {};
    const p = prefix || 'sf';
    const today = todayStr();
    const max = Data.addDays(today, 90);
    const types = [['all', 'الكل'], ['train', 'القطار'], ['bus', 'الحافلة'], ['taxi', 'سيارة الأجرة']];
    const current = v.type || 'all';

    host.innerHTML =
      '<form class="search-form" id="' + p + 'Form" novalidate>' +
        '<div class="seg" role="radiogroup" aria-label="نوع النقل">' +
          types.map(function (t) {
            return '<label class="seg__item"><input type="radio" name="' + p + 'Type" value="' + t[0] + '"' + (t[0] === current ? ' checked' : '') + '>' +
              '<span>' + icon(t[0] === 'all' ? 'all' : t[0], 18) + t[1] + '</span></label>';
          }).join('') +
        '</div>' +
        '<div class="search-form__grid">' +
          '<div class="form-field"><label for="' + p + 'From">من</label>' +
            '<select id="' + p + 'From">' + cityOptions(v.from, 'مدينة المغادرة') + '</select></div>' +
          '<button type="button" class="swap-btn" id="' + p + 'Swap" aria-label="عكس الوجهتين">' + icon('swap', 20) + '</button>' +
          '<div class="form-field"><label for="' + p + 'To">إلى</label>' +
            '<select id="' + p + 'To">' + cityOptions(v.to, 'مدينة الوصول') + '</select></div>' +
          '<div class="form-field"><label for="' + p + 'Date">تاريخ السفر</label>' +
            '<input type="date" id="' + p + 'Date" min="' + today + '" max="' + max + '" value="' + esc(v.date || today) + '"></div>' +
          '<div class="form-field"><label for="' + p + 'Pax">عدد المسافرين</label>' +
            '<select id="' + p + 'Pax">' + [1, 2, 3, 4, 5, 6].map(function (n) {
              return '<option value="' + n + '"' + (Number(v.pax || 1) === n ? ' selected' : '') + '>' + n + (n === 1 ? ' مسافر' : ' مسافرين') + '</option>';
            }).join('') + '</select></div>' +
          '<button class="btn btn--amber btn--lg search-form__submit" type="submit">' + icon('search', 20) + ' ابحث عن رحلة</button>' +
        '</div>' +
        '<p class="form-error" id="' + p + 'Error" role="alert"></p>' +
      '</form>';

    const form = host.querySelector('form');
    const from = document.getElementById(p + 'From');
    const to = document.getElementById(p + 'To');
    const date = document.getElementById(p + 'Date');
    const pax = document.getElementById(p + 'Pax');
    const error = document.getElementById(p + 'Error');

    // عكس الوجهتين
    document.getElementById(p + 'Swap').addEventListener('click', function () {
      const tmp = from.value; from.value = to.value; to.value = tmp;
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      let msg = '';
      if (!from.value) msg = 'يرجى اختيار مدينة المغادرة.';
      else if (!to.value) msg = 'يرجى اختيار مدينة الوصول.';
      else if (from.value === to.value) msg = 'مدينة المغادرة والوصول يجب أن تكونا مختلفتين.';
      else if (!date.value || date.value < today) msg = 'يرجى اختيار تاريخ سفر صحيح (اليوم أو بعده).';
      else if (date.value > max) msg = 'يمكن الحجز خلال 90 يوماً القادمة فقط.';
      error.textContent = msg;
      if (msg) return;

      const type = form.querySelector('input[type="radio"]:checked').value;
      saveRecentSearch(from.value, to.value);
      const q = new URLSearchParams({ from: from.value, to: to.value, date: date.value, pax: pax.value });
      if (type !== 'all') q.set('type', type);
      window.location.href = url('search/search.html?' + q.toString());
    });

    return form;
  }

  // ----- عمليات البحث الأخيرة (محفوظة محلياً) -----
  function getRecentSearches() { return read('transport-recent', []); }
  function clearRecentSearches() { try { localStorage.removeItem('transport-recent'); } catch (e) { /* تجاهل */ } }
  function saveRecentSearch(from, to) {
    const list = getRecentSearches().filter(function (r) { return !(r.from === from && r.to === to); });
    list.unshift({ from: from, to: to });
    write('transport-recent', list.slice(0, 4));
  }

  // ----- التذكرة -----

  // رمز توضيحي (ليس رمز QR حقيقياً) يُولَّد من الرقم المرجعي
  // رمز QR حقيقي يحمل مرجع الحجز (يقرؤه موظف المحطة)؛ إن لم يُحمَّل qr.js نعرض الرمز التوضيحي
  function qrCode(ref) {
    try { if (window.QR) return QR.svg('TARIQI:' + ref, { size: 110 }); } catch (e) {}
    return pseudoCode(ref);
  }

  // نص حالة الدفع في التذكرة
  function paymentText(b) {
    const m = { cash: 'عند المحطة', cib: 'بطاقة CIB', edahabia: 'البطاقة الذهبية' }[b.payment] || 'عند المحطة';
    const paid = b.paymentStatus ? b.paymentStatus === 'paid' : false;
    return m + ' · ' + (paid ? 'مدفوع' : 'لم يُدفع بعد');
  }

  function pseudoCode(ref) {
    const n = 21;
    const rand = Data.rng(Data.hash(ref));
    let cells = '';
    function finder(x, y) {
      return '<rect x="' + x + '" y="' + y + '" width="7" height="7" fill="currentColor"/>' +
        '<rect x="' + (x + 1) + '" y="' + (y + 1) + '" width="5" height="5" fill="var(--surface)"/>' +
        '<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="3" height="3" fill="currentColor"/>';
    }
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const inFinder = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
        if (!inFinder && rand() > 0.52) cells += '<rect x="' + x + '" y="' + y + '" width="1" height="1" fill="currentColor"/>';
      }
    }
    return '<svg class="pseudo-code" viewBox="0 0 21 21" role="img" aria-label="رمز توضيحي للتذكرة" shape-rendering="crispEdges">' +
      cells + finder(0, 0) + finder(n - 7, 0) + finder(0, n - 7) + '</svg>';
  }

  // وسم الحالة
  function statusBadge(state) {
    const map = {
      upcoming: ['badge--teal', 'قادمة'],
      past: ['badge--muted', 'منتهية'],
      cancelled: ['badge--danger', 'ملغاة']
    };
    const m = map[state] || map.upcoming;
    return '<span class="badge ' + m[0] + '">' + m[1] + '</span>';
  }

  // أرقام المقاعد على شكل وسوم صغيرة (تتجنب مشاكل ترتيب الأرقام في RTL)
  function seatTags(seats) {
    if (!seats || !seats.length) return '—';
    return seats.map(function (s) { return '<span class="seat-tag">' + s + '</span>'; }).join('');
  }

  // رسم التذكرة
  function ticketHtml(b) {
    const t = b.trip;
    const cfg = Data.TYPES[t.type];
    const state = bookingState(b);
    return '<article class="ticket' + (state === 'cancelled' ? ' ticket--cancelled' : '') + '">' +
      '<div class="ticket__main">' +
        '<div class="ticket__top"><span class="ticket__type">' + icon(cfg.icon, 20) + ' ' + cfg.label + ' · ' + esc(t.operator) + '</span>' + statusBadge(state) + '</div>' +
        '<div class="ticket__route">' +
          '<div><strong>' + time(t.depart) + '</strong><span>' + esc(cityName(t.from)) + '</span></div>' +
          '<div class="ticket__line" aria-hidden="true"><span>' + duration(t.duration) + '</span></div>' +
          '<div><strong>' + time(t.arrive) + '</strong><span>' + esc(cityName(t.to)) + '</span></div>' +
        '</div>' +
        '<dl class="ticket__info">' +
          '<div><dt>التاريخ</dt><dd>' + formatDate(t.date) + '</dd></div>' +
          '<div><dt>الدرجة</dt><dd>' + esc(t.className) + '</dd></div>' +
          '<div><dt>المقاعد</dt><dd>' + seatTags(b.seats) + '</dd></div>' +
          '<div><dt>الإجمالي</dt><dd>' + price(b.total) + '</dd></div>' +
          '<div><dt>الدفع</dt><dd>' + paymentText(b) + '</dd></div>' +
          (b.boardedAt ? '<div><dt>الصعود</dt><dd>تم الصعود ✓</dd></div>' : '') +
        '</dl>' +
        '<div class="ticket__pax"><h3>الركاب</h3><ul>' + b.passengers.map(function (p) {
          return '<li><span>' + esc(p.name) + '</span><span class="muted">مقعد ' + p.seat + '</span></li>';
        }).join('') + '</ul></div>' +
      '</div>' +
      '<div class="ticket__side">' +
        qrCode(b.ref) +
        '<span class="ticket__ref">' + esc(b.ref) + '</span>' +
        '<small>اعرض الرمز عند الصعود</small>' +
      '</div>' +
    '</article>';
  }

  async function refreshNetwork() {
    const r=await fetch(url('api/network.php'),{credentials:'same-origin',cache:'no-store'});
    const d=await r.json();if(!r.ok)throw new Error(d.message||'تعذر تحميل بيانات النظام.');
    window.TransitNetwork=d;saveBookings(d.own||[]);
    if(d.settings) write('transport-settings',d.settings);
    return d;
  }
  const ready=refreshNetwork().catch(e=>{console.error(e);window.TransitNetwork={};return null;});
  // ----- التشغيل عند تحميل الصفحة -----
  document.addEventListener('DOMContentLoaded', function () {
    // أول زيارة بعد الدخول: إضافة حجزين تجريبيين للعرض
    // الحجوزات من قاعدة البيانات
    renderHeader();
    renderFooter();
    hydrateIcons(document);
  });

  return {
    esc: esc, price: price, time: time, dateTime: dateTime, duration: duration, formatDate: formatDate,
    params: params, cityName: cityName, todayStr: todayStr, url: url,
    icon: icon, hydrateIcons: hydrateIcons,
    ready, refreshNetwork, getUser: getUser, setUser: setUser, logout: logout, requireAuth: requireAuth,
    getBookings: getBookings, getBooking: getBooking, addBooking: addBooking, updateBooking: updateBooking,
    newRef: newRef, bookingState: bookingState, seedSampleBookings: seedSampleBookings,
    toast: toast, modal: modal, renderStepper: renderStepper, renderSearchForm: renderSearchForm,
    ticketHtml: ticketHtml, statusBadge: statusBadge, seatTags: seatTags,
    getRecentSearches: getRecentSearches, clearRecentSearches: clearRecentSearches,
    draft: {
      get: function () { try { return JSON.parse(sessionStorage.getItem(KEYS.draft)); } catch (e) { return null; } },
      set: function (v) { try { sessionStorage.setItem(KEYS.draft, JSON.stringify(v)); } catch (e) { /* تجاهل */ } },
      clear: function () { try { sessionStorage.removeItem(KEYS.draft); } catch (e) { /* تجاهل */ } }
    }
  };
})();

