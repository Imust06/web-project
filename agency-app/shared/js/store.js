/* ===== طبقة بيانات لوحة الوكالة =====
   لوحة الوكالة مشروع مستقل: تتصل بواجهة المستخدم ولوحة المدير عبر مفاتيح localStorage فقط (العقد):
   - transport-agency-session : جلسة الوكالة (يكتبها الدخول الموحّد)
   - transport-trip-rules     : جداول رحلات الوكالات (نكتبها هنا، وتقرؤها واجهة المستخدم)
   - transport-trip-blocks    : رحلات ملغاة بتاريخ محدد (نكتبها هنا، وتقرؤها واجهة المستخدم)
   - transport-agencies       : وكالات لوحة المدير (نقرأ حالتها: معتمدة/موقوفة)
   - transport-bookings       : حجوزات المستخدمين (نقرؤها لعرض حجوزات هذه الوكالة، ونلغي حجوزات رحلة ألغتها) */
const Store = (function () {
  const K = { session: 'transport-agency-session', rules: 'transport-trip-rules', blocks: 'transport-trip-blocks', agencies: 'transport-agencies', bookings: 'transport-bookings' };
  const LOGIN_URL = '../progiweb/login/index.html';

  /* مدن واجهة المستخدم (نفس المعرّفات حتى تتطابق الرحلات) */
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
  const cityById = id => CITIES.find(c => c.id === id);

  /* أنواع النقل: السعة القياسية والدرجات */
  const TYPES = {
    train: { label: 'قطار', cap: 48, classes: ['درجة ثانية', 'درجة أولى'], rate: 3.2, speed: 90 },
    bus:   { label: 'حافلة', cap: 40, classes: ['عادية', 'مكيّفة VIP'], rate: 2.6, speed: 65 },
    taxi:  { label: 'سيارة أجرة جماعية', cap: 8, classes: ['عادية'], rate: 3.6, speed: 75 }
  };
  /* نوع الوكالة عند غياب بياناتها في لوحة المدير */
  const KNOWN_TYPE = { 'القطار السريع': 'train', 'خطوط الشمال الكبرى': 'train', 'قطار الهضاب': 'train',
    'حافلات الأطلس': 'bus', 'شركة النجمة للنقل': 'bus', 'رحلات الهضاب': 'bus', 'نقل الساحل': 'bus',
    'وفاق الأجرة الجماعية': 'taxi', 'تاكسي الشمال': 'taxi', 'رفقة للنقل الجماعي': 'taxi' };
  const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

  /* ===== أدوات التخزين ===== */
  function read(key, fb) { try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? fb : v; } catch (e) { return fb; } }
  function write(key, val) {
    localStorage.setItem(key, JSON.stringify(val)); const a=agency(); if(!a) return;
    const action=key===K.rules?'save_rules':key===K.blocks?'save_blocks':key===K.bookings?'save_bookings':''; if(!action) return;
    const field=key===K.rules?'rules':key===K.blocks?'blocks':'bookings';
    const owned=key===K.rules?val.filter(x=>x.agencyId===a.id):key===K.blocks?val.filter(x=>!x.agencyId||x.agencyId===a.id):val.filter(x=>x&&x.trip&&x.trip.operator===a.name);
    fetch('../progiweb/api/agency.php',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:action,[field]:owned})}).catch(function(){});
  }

  /* ===== الجلسة والوكالة ===== */
  const session = () => read(K.session, null);
  function logout() { try { localStorage.removeItem(K.session); } catch (e) {} location.replace(LOGIN_URL); }

  /* بيانات الوكالة الحالية: من جلسة الدخول مع حالة وسجل لوحة المدير إن وُجد */
  function agency() {
    const s = session(); if (!s) return null;
    const rec = read(K.agencies, []).find(a => a.id === s.agencyId) || null;
    return {
      id: s.agencyId, name: (rec && rec.name) || s.name, email: s.email,
      type: (rec && rec.type) || KNOWN_TYPE[s.name] || 'bus',
      status: rec ? rec.status : 'approved',
      phone: rec && rec.phone || '', wilayas: rec && rec.wilayas || [], known: Boolean(rec)
    };
  }

  async function sync() {
    const r=await fetch('../progiweb/api/agency.php?action=load',{credentials:'same-origin'});const d=await r.json();if(!r.ok)throw new Error(d.message||'تعذر تحميل بيانات الوكالة.');
    const old=read(K.rules,[]).filter(x=>x.agencyId===agency().id),blocks0=read(K.blocks,[]).filter(x=>!x.agencyId||x.agencyId===agency().id),book0=read(K.bookings,[]).filter(x=>x&&x.trip&&x.trip.operator===agency().name);
    async function save(action,key,value){const x=await fetch('../progiweb/api/agency.php',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:action,[key]:value})});if(!x.ok)throw new Error('تعذرت مزامنة بيانات الوكالة القديمة.');}
    if(!(d.rules||[]).length&&old.length){await save('save_rules','rules',old);d.rules=old;}if(!(d.blocks||[]).length&&blocks0.length){await save('save_blocks','blocks',blocks0);d.blocks=blocks0;}if(!(d.bookings||[]).length&&book0.length){await save('save_bookings','bookings',book0);d.bookings=book0;}
    localStorage.setItem(K.rules,JSON.stringify(d.rules||[]));localStorage.setItem(K.blocks,JSON.stringify(d.blocks||[]));localStorage.setItem(K.bookings,JSON.stringify(d.bookings||[]));return true;
  }  /* ===== الجداول (rules) ===== */
  const allRules = () => read(K.rules, []);
  const myRules = () => { const a = agency(); return allRules().filter(r => r.agencyId === a.id); };
  const saveRules = list => write(K.rules, list);
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

  /* حفظ جدول جديد أو تعديل موجود (يُرجع رسالة خطأ أو null) */
  function saveRule(rule) {
    const a = agency(), list = allRules();
    const dup = list.find(r => r.id !== rule.id && r.agencyId === a.id && r.from === rule.from && r.to === rule.to && r.depart === rule.depart && r.days.some(d => rule.days.indexOf(d) !== -1));
    if (dup) return 'يوجد جدول مماثل لنفس المسار والوقت في أحد هذه الأيام.';
    const i = list.findIndex(r => r.id === rule.id);
    if (i === -1) list.push(rule); else list[i] = rule;
    saveRules(list); return null;
  }
  function removeRule(id) { saveRules(allRules().filter(r => r.id !== id)); }
  function toggleRule(id) { const l = allRules(); const r = l.find(x => x.id === id); if (r) { r.active = !r.active; saveRules(l); } return r; }

  /* ===== الرحلات المولَّدة من الجداول ===== */
  const toMin = hhmm => { const p = String(hhmm).split(':'); return Number(p[0]) * 60 + Number(p[1]); };
  const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
  const today = () => { try { const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Algiers', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()); const g = t => p.find(x => x.type === t).value; return g('year') + '-' + g('month') + '-' + g('day'); } catch (e) { return iso(new Date()); } };
  const addDays = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return iso(x); };

  const blocks = () => read(K.blocks, []);
  const tripKey = (t) => t.date + '|' + t.from + '|' + t.to + '|' + t.id;
  const isBlocked = t => blocks().some(b => b.date === t.date && b.from === t.from && b.to === t.to && b.id === t.id);

  /* حجوزات هذه الوكالة (غير التجريبية) */
  function myBookings() {
    const a = agency();
    return read(K.bookings, []).filter(b => b && !b.sample && b.trip && b.trip.operator === a.name);
  }
  /* عدد المقاعد المحجوزة فعلاً لرحلة معيّنة */
  function soldFor(t, bookings) {
    return (bookings || myBookings()).filter(b => b.status !== 'cancelled' && b.trip.id === t.id && b.trip.date === t.date && b.trip.from === t.from && b.trip.to === t.to)
      .reduce((n, b) => n + (b.seats || []).length, 0);
  }

  /* رحلات الأيام القادمة (days يوماً بدءاً من اليوم) */
  function upcoming(days) {
    const out = [], bookings = myBookings(), now = new Date(), start = today();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    myRules().filter(r => r.active).forEach(r => {
      for (let i = 0; i < days; i++) {
        const date = addDays(start, i), dow = new Date(date + 'T12:00:00').getDay();
        if (r.days.indexOf(dow) === -1) continue;
        if ((r.validFrom && date < r.validFrom) || (r.validUntil && date > r.validUntil)) continue;
        const t = { id: 'rule-' + r.id, date: date, from: r.from, to: r.to, depart: r.depart, type: r.type, price: r.price, seats: r.seats, rule: r };
        t.blocked = isBlocked(t); t.sold = soldFor(t, bookings);
        out.push(t);
      }
    });
    out.sort((x, y) => x.date === y.date ? x.depart - y.depart : (x.date < y.date ? -1 : 1));
    return out;
  }

  /* إلغاء رحلة ليوم محدد: يُضاف حجب، وتُلغى حجوزاتها (تُرجع عدد الحجوزات الملغاة) */
  function cancelTrip(t, reason) {
    const b = blocks(); b.push({ date: t.date, from: t.from, to: t.to, id: t.id, agencyId: agency().id, reason: reason, at: new Date().toISOString() }); write(K.blocks, b);
    let n = 0;
    const all = read(K.bookings, []).map(x => {
      if (x && x.trip && x.status !== 'cancelled' && x.trip.operator === agency().name && x.trip.id === t.id && x.trip.date === t.date && x.trip.from === t.from && x.trip.to === t.to) {
        n++; return Object.assign({}, x, { status: 'cancelled', cancelledAt: new Date().toISOString(), cancelledBy: 'agency', cancelReason: reason || 'إلغاء الرحلة من الوكالة' });
      }
      return x;
    });
    write(K.bookings, all); return n;
  }
  function restoreTrip(t) { write(K.blocks, blocks().filter(b => !(b.date === t.date && b.from === t.from && b.to === t.to && b.id === t.id))); }

  return { K, LOGIN_URL, CITIES, TYPES, DAYS, cityName, cityById, session, logout, agency, sync, myRules, saveRule, removeRule, toggleRule, newId,
    toMin, hhmm, today, addDays, upcoming, cancelTrip, restoreTrip, myBookings, soldFor };
})();

