/* ===== البيانات التجريبية المشتركة (تُولَّد بالكود وتُحفظ في localStorage) ===== */
(function () {
  const KEYS = {
    users: 'transport-users', agencies: 'transport-agencies', trips: 'transport-trips',
    bookings: 'transport-admin-bookings', routes: 'transport-routes', complaints: 'transport-complaints',
    settings: 'transport-settings', admins: 'transport-admins', log: 'transport-admin-log'
  };
  const VERSION_KEY = 'transport-seed-version', VERSION = '1';
  const TYPES = { train: 'قطار', bus: 'حافلة', taxi: 'سيارة أجرة جماعية' };

  /* مولّد أرقام عشوائية ثابت البذرة ليبقى توليد البيانات متسقاً */
  let seed = 20240607;
  function rand() {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const int = (a, b) => Math.floor(rand() * (b - a + 1)) + a;
  const pick = arr => arr[Math.floor(rand() * arr.length)];
  const isoDate = d => d.toISOString().slice(0, 10);
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

  function get(key) { try { return JSON.parse(localStorage.getItem(KEYS[key] || key)) || []; } catch (e) { return []; } }
  function set(key, val) { localStorage.setItem(KEYS[key] || key, JSON.stringify(val)); }

  function build() {
    const today = new Date();
    /* المسارات: من، إلى، المسافة، أسعار مرجعية (القطار غير متاح في بعض المسارات) */
    const noRail = ['غرداية', 'ورقلة', 'الجلفة'];
    const pairs = [['الجزائر العاصمة','وهران',430],['الجزائر العاصمة','قسنطينة',430],['الجزائر العاصمة','عنابة',600],
      ['الجزائر العاصمة','سطيف',300],['الجزائر العاصمة','بجاية',230],['الجزائر العاصمة','تلمسان',520],
      ['الجزائر العاصمة','بسكرة',430],['الجزائر العاصمة','غرداية',600],['الجزائر العاصمة','الجلفة',300],
      ['وهران','تلمسان',170],['قسنطينة','عنابة',150],['سطيف','بجاية',120],['بسكرة','ورقلة',280],['غرداية','ورقلة',200]];
    const round50 = n => Math.round(n / 50) * 50;
    const routes = pairs.map((p, i) => ({
      id: 'r' + (i + 1), from: p[0], to: p[1], km: p[2], active: i !== 13,
      prices: { train: noRail.includes(p[0]) || noRail.includes(p[1]) ? null : round50(p[2] * 3.2), bus: round50(p[2] * 2.6), taxi: round50(p[2] * 3.6) }
    }));

    const A = (id, name, type, status, wil) => ({ id, name, type, status, wilayas: wil, email: 'contact@' + id + '.dz.example', phone: '0' + pick([5, 6, 7]) + int(10000000, 99999999),
      registry: 'سجل تجاري رقم 16/00-' + int(1000000, 9999999) + ' ب 21 (تجريبي)', createdAt: addDays(today, -int(40, 400)).toISOString(), rejectReason: '' });
    const W = ['الجزائر العاصمة','وهران','قسنطينة','عنابة','سطيف'];
    const agencies = [
      A('a1', 'القطار السريع', 'train', 'approved', W), A('a2', 'خطوط الشمال الكبرى', 'train', 'approved', W), A('a3', 'قطار الهضاب', 'train', 'pending', ['سطيف','بسكرة']),
      A('a4', 'حافلات الأطلس', 'bus', 'approved', W), A('a5', 'شركة النجمة للنقل', 'bus', 'approved', W), A('a6', 'رحلات الهضاب', 'bus', 'pending', ['الجلفة','بسكرة']), A('a7', 'نقل الساحل', 'bus', 'suspended', ['عنابة','بجاية']),
      A('a8', 'وفاق الأجرة الجماعية', 'taxi', 'approved', W), A('a9', 'تاكسي الشمال', 'taxi', 'approved', W), A('a10', 'رفقة للنقل الجماعي', 'taxi', 'pending', ['غرداية','ورقلة'])
    ];
    const approved = agencies.filter(a => a.status === 'approved');

    /* المستخدمون */
    const first = [['محمد','mohamed'],['أمين','amine'],['يوسف','youcef'],['كريم','karim'],['سمير','samir'],['ياسين','yacine'],['فاطمة','fatima'],['أمينة','amina'],['سارة','sara'],['ليلى','leila'],['نور الهدى','nourelhouda'],['إيمان','imane'],['رياض','riyad'],['بلال','bilal'],['خديجة','khadidja']];
    const last = [['بن عيسى','benaissa'],['بوزيد','bouzid'],['مرابط','mrabet'],['شريف','cherif'],['بلقاسم','belkacem'],['حداد','haddad'],['زروقي','zerrouki'],['قاسمي','kassemi'],['مسعودي','messaoudi'],['بوعلام','boualem']];
    const cities = ['الجزائر العاصمة','وهران','قسنطينة','عنابة','سطيف','بجاية','تلمسان','بسكرة','غرداية','ورقلة','الجلفة','البليدة'];
    const users = [];
    for (let i = 0; i < 60; i++) {
      const f = pick(first), l = pick(last);
      users.push({ id: 'u' + (i + 1), name: f[0] + ' ' + l[0], email: f[1] + '.' + l[1] + (i + 1) + '@example.dz', phone: '0' + pick([5, 6, 7]) + int(10000000, 99999999),
        wilaya: pick(cities), createdAt: addDays(today, -int(1, 500)).toISOString(), status: i % 13 === 7 ? 'banned' : 'active' });
    }

    /* الرحلات: آخر 30 يوماً والأيام العشرة القادمة */
    const times = ['06:00', '08:30', '11:00', '14:00', '17:30', '21:00'];
    const trips = [];
    for (let i = 0; i < 320; i++) {
      const route = pick(routes);
      const type = pick(['bus', 'bus', 'taxi', 'train'].filter(t => route.prices[t]));
      const agency = pick(approved.filter(a => a.type === type));
      const off = int(-30, 10);
      let status = off < 0 ? 'completed' : (off === 0 ? 'ongoing' : 'scheduled');
      if (rand() < 0.04) status = 'cancelled';
      trips.push({ id: 't' + (i + 1), routeId: route.id, agencyId: agency.id, type, date: isoDate(addDays(today, off)), time: pick(times),
        seats: type === 'train' ? 120 : type === 'bus' ? 50 : 8, sold: 0, price: route.prices[type], status });
    }

    /* الحجوزات: لا يتجاوز عدد المقاعد المحجوزة سعة الرحلة */
    const activeUsers = users.filter(u => u.status === 'active');
    const bookings = [];
    for (let i = 0; i < 800 && bookings.length < 700; i++) {
      const trip = pick(trips), free = trip.seats - trip.sold;
      if (free < 1) continue;
      const seats = int(1, Math.min(4, free)), user = pick(activeUsers);
      let status = trip.status === 'cancelled' ? 'cancelled' : trip.date < isoDate(today) ? 'completed' : 'confirmed';
      let reason = status === 'cancelled' ? 'إلغاء الرحلة من الوكالة' : '';
      if (status !== 'cancelled' && rand() < 0.08) { status = 'cancelled'; reason = 'طلب المسافر'; }
      else if (status === 'confirmed' && rand() < 0.06) status = 'pending';
      if (status !== 'cancelled') trip.sold += seats;
      const created = new Date(Math.min(addDays(new Date(trip.date), -int(0, 6)), today));
      bookings.push({ ref: 'TRQ-' + (100000 + i * 7), userId: user.id, tripId: trip.id, seats, amount: seats * trip.price, status, cancelReason: reason, createdAt: created.toISOString() });
    }

    /* الشكاوى */
    const subjects = ['تأخر الحافلة عن الموعد','مشكلة في الدفع','لم أستلم تأكيد الحجز','طلب استرجاع المبلغ','سائق غير ملتزم','خطأ في اسم المسافر','تعذر إلغاء الحجز','ازدحام داخل المركبة','فقدان أمتعة','تغيير موعد الرحلة','سعر مختلف عن المعروض','تعذر تسجيل الدخول','طلب فاتورة','تقييم سلبي لوكالة','اقتراح إضافة مسار'];
    const complaints = subjects.map((s, i) => {
      const at = addDays(today, -int(0, 20));
      const status = i < 5 ? 'new' : i < 10 ? 'progress' : 'resolved';
      const messages = [{ from: 'user', text: 'مرحباً، ' + s + '. أرجو المساعدة في أقرب وقت.', at: at.toISOString() }];
      if (status !== 'new') messages.push({ from: 'admin', text: 'شكراً لتواصلك، نعمل على معالجة طلبك.', at: addDays(at, 1).toISOString() });
      return { id: 'c' + (i + 1), userId: pick(users).id, subject: s, status, createdAt: at.toISOString(), messages };
    });

    const settings = { serviceFee: 3, cancelPolicy: 'flexible', cancelWindowHours: 24, payments: { cib: true, edahabia: true, cash: true, card: false } };
    const admins = [
      { id: 'ad1', name: 'مدير المنصة', email: 'admin@tariqi.dz', role: 'super', active: true },
      { id: 'ad2', name: 'نادية بن سالم', email: 'support@tariqi.dz', role: 'support', active: true },
      { id: 'ad3', name: 'عمر قريشي', email: 'finance@tariqi.dz', role: 'accountant', active: true }
    ];
    const log = [{ at: new Date().toISOString(), admin: 'النظام', text: 'تم توليد البيانات التجريبية' }];
    return { users, agencies, trips, bookings, routes, complaints, settings, admins, log };
  }

  /* تهيئة البيانات مرة واحدة فقط (أو عند تغيّر الإصدار) */
  function init() {
    if (localStorage.getItem(VERSION_KEY) === VERSION && get('users').length) { sync(); return; }
    const d = build();
    Object.keys(d).forEach(k => set(k, d[k]));
    localStorage.setItem(VERSION_KEY, VERSION); sync();
  }
  function reset() { localStorage.removeItem(VERSION_KEY); init(); }

  /* تسجيل عملية إدارية في سجل النشاط */
  function log(text) {
    let admin = 'المدير';
    try { admin = JSON.parse(localStorage.getItem('transport-admin-session')).name; } catch (e) {}
    const list = get('log'); list.unshift({ at: new Date().toISOString(), admin, text });
    set('log', list.slice(0, 100));
  }

  /* ===== الربط مع واجهة المسافر (مشروع الصديق) =====
     واجهة المسافر تحفظ المستخدم في transport-user والحجوزات في transport-bookings */
  const TRAVELER = { user: 'transport-user', bookings: 'transport-bookings', banned: 'transport-banned' };
  function readLS(k, fb) { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch (e) { return fb; } }
  const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

  /* قائمة البريد المحظور تقرؤها واجهة المسافر (اختياري) */
  function syncBanned() { localStorage.setItem(TRAVELER.banned, JSON.stringify(get('users').filter(u => u.status === 'banned').map(u => u.email))); }

  /* ===== الربط مع لوحة الوكالات (agency-app) =====
     الوكالات تكتب جداولها في transport-trip-rules وإلغاءاتها في transport-trip-blocks.
     نحوّل الجداول إلى رحلات في بيانات الإدارة (14 يوماً قادمة) ليراها المدير ويلغيها */
  const CITY = {
    alger: ['الجزائر العاصمة', 36.7538, 3.0588],
    oran: ['وهران', 35.6971, -0.6308],
    constantine: ['قسنطينة', 36.3650, 6.6147],
    annaba: ['عنابة', 36.9000, 7.7667],
    setif: ['سطيف', 36.1900, 5.4100],
    bejaia: ['بجاية', 36.7509, 5.0567],
    tlemcen: ['تلمسان', 34.8783, -1.3150],
    sba: ['سيدي بلعباس', 35.1899, -0.6309],
    blida: ['البليدة', 36.4700, 2.8300],
    tizi: ['تيزي وزو', 36.7118, 4.0459],
    biskra: ['بسكرة', 34.8500, 5.7333],
    skikda: ['سكيكدة', 36.8762, 6.9067],
    batna: ['باتنة', 35.5559, 6.1741],
    chlef: ['الشلف', 36.1653, 1.3345],
    mostaganem: ['مستغانم', 35.9312, 0.0892],
    jijel: ['جيجل', 36.8200, 5.7667],
    bouira: ['البويرة', 36.3733, 3.9000],
    medea: ['المدية', 36.2675, 2.7500],
    tebessa: ['تبسة', 35.4000, 8.1200],
    djelfa: ['الجلفة', 34.6700, 3.2500],
    laghouat: ['الأغواط', 33.8000, 2.8833],
    ghardaia: ['غرداية', 32.4900, 3.6700],
    ouargla: ['ورقلة', 31.9500, 5.3167]
  };
  const cityKm = (a, b) => {
    const A = CITY[a], B = CITY[b]; if (!A || !B) return 0;
    const rad = Math.PI / 180, dLat = (B[1] - A[1]) * rad, dLng = (B[2] - A[2]) * rad;
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(A[1] * rad) * Math.cos(B[1] * rad) * Math.sin(dLng / 2) ** 2;
    return Math.round(2 * 6371 * Math.asin(Math.sqrt(x)) * 1.25);
  };
  /* تاريخ اليوم بتوقيت الجزائر */
  function todayAlgiers() {
    try { const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Algiers', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()); const g = t => p.find(x => x.type === t).value; return g('year') + '-' + g('month') + '-' + g('day'); }
    catch (e) { return new Date().toISOString().slice(0, 10); }
  }
  const addIso = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };

  function syncRules(trips, routes) {
    const rules = readLS('transport-trip-rules', []), blocks = readLS('transport-trip-blocks', []);
    const start = todayAlgiers(), wanted = {};
    let ch = false;
    rules.forEach(r => {
      if (!r || !r.active || !CITY[r.from] || !CITY[r.to]) return;
      const fromN = CITY[r.from][0], toN = CITY[r.to][0];
      for (let i = 0; i < 14; i++) {
        const date = addIso(start, i), dow = new Date(date + 'T12:00:00').getDay();
        if (r.days.indexOf(dow) === -1 || (r.validFrom && date < r.validFrom) || (r.validUntil && date > r.validUntil)) continue;
        const id = 'rule-' + r.id + '@' + date; wanted[id] = true;
        const blocked = blocks.some(b => b.date === date && b.from === r.from && b.to === r.to && b.id === 'rule-' + r.id);
        let t = trips.find(x => x.id === id);
        if (!t) {
          let route = routes.find(x => x.from === fromN && x.to === toN);
          if (!route) { route = { id: 'r' + (routes.length + 1), from: fromN, to: toN, km: cityKm(r.from, r.to), active: true, prices: { train: null, bus: null, taxi: null } }; route.prices[r.type] = r.price; routes.push(route); }
          trips.push({ id, routeId: route.id, agencyId: r.agencyId, type: r.type, date, time: hhmm(r.depart), seats: r.seats, sold: 0, price: r.price, status: blocked ? 'cancelled' : 'scheduled', ruleId: r.id, from: r.from, to: r.to, blocked });
          ch = true; continue;
        }
        /* تحديث ما تغيّر في الجدول، ومزامنة حالة الإلغاء */
        if (t.status === 'scheduled' || t.status === 'cancelled') {
          if (t.time !== hhmm(r.depart) || t.price !== r.price || t.seats !== r.seats) { t.time = hhmm(r.depart); t.price = r.price; t.seats = r.seats; ch = true; }
          if (blocked && t.status !== 'cancelled') { t.status = 'cancelled'; t.blocked = true; ch = true; }
          else if (!blocked && t.status === 'cancelled' && t.blocked) { t.status = 'scheduled'; t.blocked = false; ch = true; }
        }
      }
    });
    /* جداول حُذفت أو أُوقفت: نزيل رحلاتها القادمة التي بلا حجوزات */
    for (let i = trips.length - 1; i >= 0; i--) {
      const t = trips[i];
      if (t.ruleId && t.date >= start && !wanted[t.id] && !t.sold && t.status === 'scheduled') { trips.splice(i, 1); ch = true; }
    }
    return ch;
  }

  /* إلغاء المدير لرحلة وكالة: نكتب حجباً تقرؤه واجهة المستخدم فتختفي الرحلة من البحث */
  function blockTrip(t, reason) {
    if (!t || !t.ruleId || !t.from) return;
    const b = readLS('transport-trip-blocks', []);
    b.push({ date: t.date, from: t.from, to: t.to, id: 'rule-' + t.ruleId, by: 'admin', reason: reason || '', at: new Date().toISOString() });
    localStorage.setItem('transport-trip-blocks', JSON.stringify(b));
  }

  /* ===== شكاوى المسافرين =====
     واجهة المستخدم تكتب رسائلها في transport-user-complaints؛ نستوردها هنا كشكاوى،
     وننسخ ردود المدير وحالة الشكوى إلى نفس السجل ليراها المسافر */
  function syncComplaints() {
    const key = 'transport-user-complaints', ucs = readLS(key, []);
    if (!ucs.length) return;
    const complaints = get('complaints'), users = get('users');
    let cCh = false, uCh = false, ucCh = false;
    ucs.forEach(uc => {
      let c = complaints.find(x => x.ucId === uc.id);
      if (!c) {
        let u = users.find(x => x.email === uc.email);
        if (!u) { u = { id: 'ucu-' + uc.id, name: uc.name, email: uc.email, phone: '', wilaya: '—', createdAt: uc.at, status: 'active' }; users.push(u); uCh = true; }
        c = { id: 'cu-' + uc.id, ucId: uc.id, userId: u.id, subject: uc.subject, status: 'new', createdAt: uc.at, messages: [{ from: 'user', text: uc.text, at: uc.at }] };
        complaints.push(c); cCh = true;
      }
      const replies = c.messages.filter(m => m.from === 'admin').map(m => ({ text: m.text, at: m.at }));
      if (JSON.stringify(replies) !== JSON.stringify(uc.replies || []) || uc.status !== c.status) { uc.replies = replies; uc.status = c.status; ucCh = true; }
    });
    if (cCh) set('complaints', complaints);
    if (uCh) set('users', users);
    if (ucCh) localStorage.setItem(key, JSON.stringify(ucs));
  }

  /* استيراد مستخدم وحجوزات واجهة المسافر الحقيقية إلى بيانات الإدارة، وعكس إلغاء المسافر */
  function sync() {
    const users = get('users'), agencies = get('agencies'), trips = get('trips'), routes = get('routes'), bookings = get('bookings');
    let changed = syncRules(trips, routes);
    const tu = readLS(TRAVELER.user, null);
    if (tu && tu.email && !users.some(u => u.email === tu.email)) {
      users.push({ id: 'ut' + Date.now(), name: tu.name || tu.email, email: tu.email, phone: tu.phone || '', wilaya: tu.wilaya || '—', createdAt: new Date().toISOString(), status: 'active' });
      changed = true;
    }
    const today = new Date().toISOString().slice(0, 10);
    readLS(TRAVELER.bookings, []).forEach(fb => {
      if (!fb || !fb.ref || fb.sample || !fb.trip) return;
      const old = bookings.find(b => b.ref === fb.ref);
      if (old) {
        if (fb.status === 'cancelled' && old.status !== 'cancelled') {
          old.status = 'cancelled'; old.cancelReason = fb.cancelledBy === 'agency' ? (fb.cancelReason || 'إلغاء الرحلة من الوكالة') : 'طلب المسافر';
          const t = trips.find(x => x.id === old.tripId); if (t) t.sold = Math.max(0, t.sold - old.seats);
          changed = true;
        }
        return;
      }
      const t = fb.trip, ca = window.Data ? Data.cityById(t.from) : null, cb = window.Data ? Data.cityById(t.to) : null;
      const fromN = ca ? ca.name : t.from, toN = cb ? cb.name : t.to;
      let route = routes.find(r => r.from === fromN && r.to === toN);
      if (!route) { route = { id: 'r' + (routes.length + 1), from: fromN, to: toN, km: t.km, active: true, prices: { train: null, bus: null, taxi: null } }; route.prices[t.type] = t.price; routes.push(route); }
      const ag = agencies.find(a => a.name === t.operator), tripId = String(t.id).indexOf('rule-') === 0 ? t.id + '@' + t.date : 'x-' + t.id + '-' + t.date + '-' + t.from + t.to;
      let trip = trips.find(x => x.id === tripId);
      if (!trip) { trip = { id: tripId, routeId: route.id, agencyId: ag ? ag.id : '', type: t.type, date: t.date, time: hhmm(t.depart), seats: t.total, sold: 0, price: t.price, status: 'scheduled' }; trips.push(trip); }
      const email = (fb.contact || {}).email || (tu && tu.email), u = users.find(x => x.email === email), n = (fb.seats || []).length;
      if (fb.status !== 'cancelled') trip.sold += n;
      bookings.push({ ref: fb.ref, userId: u ? u.id : '', tripId, seats: n, amount: fb.total, status: fb.status === 'cancelled' ? 'cancelled' : (t.date < today ? 'completed' : 'confirmed'), cancelReason: '', createdAt: fb.createdAt, fromTraveler: true });
      changed = true;
    });
    if (changed) { set('users', users); set('trips', trips); set('routes', routes); set('bookings', bookings); }
    syncBanned();
    syncComplaints();
  }

  /* إلغاء حجز إدارياً: يُحدَّث في الإدارة وفي transport-bookings إن كان من واجهة المسافر */
  function cancelBooking(ref, reason) {
    const bs = get('bookings'), b = bs.find(x => x.ref === ref);
    if (!b || b.status === 'cancelled') return false;
    b.status = 'cancelled'; b.cancelReason = reason; set('bookings', bs);
    const ts = get('trips'), t = ts.find(x => x.id === b.tripId);
    if (t) { t.sold = Math.max(0, t.sold - b.seats); set('trips', ts); }
    const fl = readLS(TRAVELER.bookings, []);
    if (fl.some(x => x.ref === ref)) localStorage.setItem(TRAVELER.bookings, JSON.stringify(fl.map(x => x.ref === ref ? Object.assign({}, x, { status: 'cancelled', cancelledAt: new Date().toISOString(), cancelledBy: 'admin', cancelReason: reason }) : x)));
    return true;
  }
  /* حظر مستخدم أو رفع الحظر عنه */
  function setUserStatus(id, status) { const us = get('users'), u = us.find(x => x.id === id); if (u) { u.status = status; set('users', us); syncBanned(); } return u; }
  const userBookings = id => get('bookings').filter(b => b.userId === id);

  window.DB = { KEYS, TYPES, init, reset, get, set, log, userBookings, sync, cancelBooking, setUserStatus, blockTrip, syncComplaints };
})();
