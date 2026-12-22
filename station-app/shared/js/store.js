/* ===== طبقة بيانات واجهة المحطة =====
   مشروع مستقل يتصل بالباقي عبر localStorage فقط:
   - transport-station-session : جلسة موظف المحطة {email,name,city}
   - transport-bookings        : الحجوزات (نقرؤها، ونكتب paymentStatus وboardedAt عند الاستلام/الصعود) */
const Store = (function () {
  const K = { session: 'transport-station-session', bookings: 'transport-bookings' };
  const LOGIN_URL = '../progiweb/login/index.html';
  const CITIES = [
    { id: 'alger', name: 'الجزائر العاصمة', rail: true },
    { id: 'oran', name: 'وهران', rail: true },
    { id: 'constantine', name: 'قسنطينة', rail: true },
    { id: 'annaba', name: 'عنابة', rail: true },
    { id: 'setif', name: 'سطيف', rail: true },
    { id: 'bejaia', name: 'بجاية', rail: true },
    { id: 'tlemcen', name: 'تلمسان', rail: true },
    { id: 'sba', name: 'سيدي بلعباس', rail: true },
    { id: 'blida', name: 'البليدة', rail: true },
    { id: 'tizi', name: 'تيزي وزو', rail: true },
    { id: 'biskra', name: 'بسكرة', rail: true },
    { id: 'skikda', name: 'سكيكدة', rail: true },
    { id: 'batna', name: 'باتنة', rail: true },
    { id: 'chlef', name: 'الشلف', rail: true },
    { id: 'mostaganem', name: 'مستغانم', rail: false },
    { id: 'jijel', name: 'جيجل', rail: false },
    { id: 'bouira', name: 'البويرة', rail: false },
    { id: 'medea', name: 'المدية', rail: false },
    { id: 'tebessa', name: 'تبسة', rail: false },
    { id: 'djelfa', name: 'الجلفة', rail: false },
    { id: 'laghouat', name: 'الأغواط', rail: false },
    { id: 'ghardaia', name: 'غرداية', rail: false },
    { id: 'ouargla', name: 'ورقلة', rail: false }
  ];
  const cityName = id => (CITIES.find(c => c.id === id) || { name: id }).name;
  const read = (k, fb) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch (e) { return fb; } };

  const session = () => read(K.session, null);
  async function logout() { try { await api({action:'logout'}); } finally { localStorage.removeItem(K.session); location.replace(LOGIN_URL); } }

  const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  /* تاريخ اليوم بتوقيت الجزائر */
  function today() {
    try { const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Algiers', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()); const g = t => p.find(x => x.type === t).value; return g('year') + '-' + g('month') + '-' + g('day'); }
    catch (e) { return new Date().toISOString().slice(0, 10); }
  }

  let bookings = [];
  async function api(body) {
    const r = await fetch('../progiweb/api/management.php', {method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const d = await r.json();
    if (!r.ok) {const e=new Error(d.message || 'تعذر الاتصال بالخادم.');e.status=r.status;throw e;}
    return d;
  }
  async function load() {
    try { bookings = (await api({action:'load'})).bookings || []; }
    catch (e) { if(e.status===401)location.replace(LOGIN_URL); else document.body.textContent='تعذر تحميل حجوزات المحطة. تحقق من تشغيل MySQL واستيراد ملفات SQL.'; throw e; }
  }
  const allBookings = () => bookings;
  /* استخراج المرجع من نص الباركود (TARIQI:REF) أو من إدخال يدوي */
  const parseRef = text => String(text || '').trim().replace(/^TARIQI:/i, '').toUpperCase();
  const find = ref => allBookings().find(b => b && !b.sample && String(b.ref).toUpperCase() === ref) || null;

  /* تحديث حجز (يُرجع الحجز بعد التعديل) */
  async function update(ref, patch) {
    const i=bookings.findIndex(b=>b && b.ref===ref);
    if(i<0) throw new Error('الحجز غير موجود.');
    await api({action:'update_booking',ref,patch});
    bookings[i]=Object.assign({},bookings[i],patch);
    return bookings[i];
  }
  /* فحص صلاحية التذكرة في هذه المحطة اليوم: يُرجع {ok, level, message} */
  function check(b) {
    const me = session();
    if (!b) return { ok: false, level: 'bad', message: 'لا يوجد حجز بهذا المرجع.' };
    if (b.status === 'cancelled') return { ok: false, level: 'bad', message: 'هذا الحجز ملغى.' };
    if (b.trip.date !== today()) return { ok: false, level: 'warn', message: 'الرحلة بتاريخ ' + b.trip.date + ' وليست اليوم.' };
    if (b.trip.from !== me.city) return { ok: false, level: 'warn', message: 'هذه الرحلة تنطلق من ' + cityName(b.trip.from) + ' وليس من هذه المحطة.' };
    if (b.boardedAt) return { ok: false, level: 'warn', message: 'سبق تأكيد صعود هذا الحجز.' };
    return { ok: true, level: 'good', message: 'تذكرة صالحة.' };
  }

  /* حجوزات اليوم التي تنطلق من هذه المحطة */
  function todays() {
    const me = session();
    return allBookings().filter(b => b && !b.sample && b.trip && b.status !== 'cancelled' && b.trip.date === today() && b.trip.from === me.city);
  }

  return { load, K, LOGIN_URL, CITIES, cityName, session, logout, hhmm, today, parseRef, find, update, check, todays };
})();
