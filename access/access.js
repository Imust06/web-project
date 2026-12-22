/* ===== منطق الدخول الموحّد (واجهة أمامية تجريبية: لا خادم ولا مصادقة حقيقية) ===== */
/*
  تنبيه مهم: كل شيء هنا يُحفظ في متصفح الزائر (localStorage)، فيمكن لأي شخص يعرف الكود
  أن يعدّله. هذا يكفي للعرض والتجربة فقط. الحماية الحقيقية تحتاج خادماً يتحقق من كلمة المرور.
*/
window.Access = (function () {
  const CFG = window.ACCESS_CONFIG;
  const K = CFG.keys;

  /* ===== أدوات صغيرة ===== */
  const norm = function (email) { 
    return String(email || '').trim().toLowerCase(); 
  };

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key); 
      return raw ? JSON.parse(raw) : fallback; 
    } catch (e) {
      return fallback; 
    }
  }
  function writeJSON(key, value) { localStorage.setItem(key, JSON.stringify(value)); }

  /* ===== تصنيف البريد: admin أو agency أو user ===== */
  function findAgency(email) {
    const e = norm(email);
    /* حسابات الملف + الحسابات التي ينشئها المدير من لوحته */
    const all = CFG.agencies.concat(readJSON(K.agencyAccounts, []));
    return all.find(function (a) { return norm(a.email) === e; }) || null;
  }
  function findStation(email) {
    const e = norm(email);
    return (CFG.stations || []).find(function (a) { return norm(a.email) === e; }) || null;
  }
  async function resolveKind(email) {
    const kind=classify(email);
    if(kind!=='user') return kind;
    try {
      const r=await fetch('../api/agency.php?action=status&email='+encodeURIComponent(norm(email)),{credentials:'same-origin'});
      if(!r.ok)return kind;
      const d=await r.json();
      const list=readJSON(K.agencyAccounts,[]).filter(a=>norm(a.email)!==norm(email));
      list.push({email:norm(email),name:d.name,agencyId:d.agencyId});writeJSON(K.agencyAccounts,list);
      return 'agency';
    } catch(e){return kind;}
  }
  function classify(email) {
    const e = norm(email);
    if (e === norm(CFG.admin.email)) return 'admin';
    if (findAgency(e)) return 'agency';
    if (findStation(e)) return 'station';
    return 'user';
  }
  function displayName(email) {
    const kind = classify(email);
    if (kind === 'admin') return CFG.admin.name;
    if (kind === 'agency') return findAgency(email).name;
    if (kind === 'station') return findStation(email).name;
    return '';
  }

  /* ===== تجزئة كلمة المرور (SHA-256 مع ملح عشوائي؛ بديل بسيط إن لم يتوفر WebCrypto) ===== */
  function fallbackHash(text) {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 'f' + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
  }
  async function hash(text, salt) {
    const data = salt + ':' + text;
    if (window.crypto && crypto.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data));
      return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    }
    return fallbackHash(data);
  }
  function randomHex(bytes) {
    const arr = new Uint8Array(bytes);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(arr);
    else for (let i = 0; i < bytes; i++) arr[i] = Math.floor(Math.random() * 256);
    return Array.from(arr).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }

  /* رمز الاستعادة: 16 حرفاً بلا أحرف متشابهة، يُعرض مرة واحدة بصيغة XXXX-XXXX-XXXX-XXXX */
  function newRecoveryCode() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const arr = new Uint8Array(16);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(arr);
    else for (let i = 0; i < 16; i++) arr[i] = Math.floor(Math.random() * 256);
    const chars = Array.from(arr).map(function (b) { return alphabet[b % alphabet.length]; }).join('');
    return chars.match(/.{4}/g).join('-');
  }
  const normCode = function (code) { return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); };

  /* ===== سجل الحسابات المميزة المفعّلة ===== */
  function secrets() { return readJSON(K.secrets, {}); }
  function isActivated(email) { return Boolean(secrets()[norm(email)]); }

  async function saveSecret(email, password) {
    const e = norm(email);
    const salt = randomHex(16);
    const code = newRecoveryCode();
    const all = secrets();
    all[e] = {
      salt: salt,
      hash: await hash(password, salt),
      recovery: await hash(normCode(code), salt),
      at: new Date().toISOString()
    };
    writeJSON(K.secrets, all);
    return code;
  }

  /* تفعيل حساب مميز لأول مرة: يحدد كلمة المرور ويُرجع رمز الاستعادة (يُعرض مرة واحدة)
     حساب المدير يُنشأ مرة واحدة فقط: إن كان مفعّلاً لا يمكن تفعيله مجدداً */
  async function staffRequest(body) {
    const r=await fetch('../api/management.php',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const d=await r.json();
    if(!r.ok) throw new Error(d.message||'تعذر الاتصال بالخادم.');
    return d;
  }
  async function staffStatus(email) {
    const r=await fetch('../api/management.php?action=status&email='+encodeURIComponent(norm(email)),{credentials:'same-origin'});
    const d=await r.json();
    if(!r.ok) throw new Error(d.message||'تعذر قراءة الحساب.');
    return d;
  }
  async function activate(email, password) {
    const kind = classify(email);
    if (kind === 'user') throw new Error('هذا البريد ليس حساباً مميزاً.');
    if (kind==='admin'||kind==='station') return (await staffRequest({action:'activate',email:norm(email),password})).recovery;
    if (isActivated(email)) throw new Error(kind === 'admin' ? 'حساب المدير مُفعّل مسبقاً ولا يمكن إنشاؤه مرة أخرى.' : 'هذا الحساب مُفعّل مسبقاً.');
    if (String(password || '').length < 8) throw new Error('يجب ألا تقل كلمة المرور عن 8 أحرف.');
    if (kind === 'agency') { const r = await fetch('../api/agency.php', {method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'activate',email:norm(email),password:password})}); const d=await r.json(); if(!r.ok) throw new Error(d.message||'تعذر التفعيل.'); return d.recovery; }
    return saveSecret(email, password);
  }

  /* التحقق من كلمة المرور */
  async function verify(email, password) {
    if (['admin','station'].includes(classify(email))) { try { await staffRequest({action:'login',email:norm(email),password}); return true; } catch(e) { return false; } }
    if (classify(email) === 'agency') { const r=await fetch('../api/agency.php',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'login',email:norm(email),password:password})}); return r.ok; }
    const rec = secrets()[norm(email)];
    if (!rec) return false;
    return (await hash(password, rec.salt)) === rec.hash;
  }

  /* استعادة كلمة المرور برمز الاستعادة: تُغيَّر كلمة المرور ويُصدَر رمز جديد */
  async function reset(email, code, newPassword) {
    if (['admin','station'].includes(classify(email))) return (await staffRequest({action:'reset',email:norm(email),code,password:newPassword})).recovery;
    if (classify(email) === 'agency') { const r=await fetch('../api/agency.php',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'reset',email:norm(email),code:code,password:newPassword})}); const d=await r.json(); if(!r.ok) throw new Error(d.message||'تعذرت الاستعادة.'); return d.recovery; }
    const rec = secrets()[norm(email)];
    if (!rec) throw new Error('هذا الحساب غير مُفعّل بعد.');
    if ((await hash(normCode(code), rec.salt)) !== rec.recovery) throw new Error('رمز الاستعادة غير صحيح.');
    if (String(newPassword || '').length < 8) throw new Error('يجب ألا تقل كلمة المرور عن 8 أحرف.');
    return saveSecret(email, newPassword);
  }

  /* تغيير كلمة المرور من داخل اللوحة: تتطلب الكلمة الحالية، ورمز الاستعادة يبقى كما هو */
  async function changePassword(email, current, next) {
    if (['admin','station'].includes(classify(email))) { await staffRequest({action:'change_password',current,next}); return; }
    if (classify(email) === 'agency') { const r=await fetch('../api/agency.php',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'change_password',current:current,next:next})}); const d=await r.json(); if(!r.ok) throw new Error(d.message||'تعذر تغيير كلمة المرور.'); return; }
    if (!(await verify(email, current))) throw new Error('كلمة المرور الحالية غير صحيحة.');
    if (String(next || '').length < 8) throw new Error('يجب ألا تقل كلمة المرور الجديدة عن 8 أحرف.');
    const all = secrets(), rec = all[norm(email)];
    rec.hash = await hash(next, rec.salt);
    writeJSON(K.secrets, all);
  }

  async function agencyStatus(email) { const r=await fetch('../api/agency.php?action=status&email='+encodeURIComponent(norm(email)),{credentials:'same-origin'}); const d=await r.json(); if(!r.ok) throw new Error(d.message||'تعذر قراءة حالة الحساب.'); return d; }
  /* ===== الجلسات: كل واجهة تقرأ مفتاحها كما هو ===== */
  function startSession(kind, email) {
    const at = new Date().toISOString();
    if (kind === 'admin') {
      /* الشكل نفسه الذي تقرؤه لوحة المدير في layout.js */
      writeJSON(K.admin, { email: norm(email), name: CFG.admin.name, role: 'super', demo: true, at: at });
    } else if (kind === 'agency') {
      const a = findAgency(email);
      writeJSON(K.agency, { email: norm(email), name: a.name, agencyId: a.agencyId, at: at });
    } else if (kind === 'station') {
      const st = findStation(email);
      writeJSON(K.station, { email: norm(email), name: st.name, city: st.city, at: at });
    }
  }
  function endSession(kind) { try { localStorage.removeItem(K[kind]); } catch (e) {} }
  function getSession(kind) { return readJSON(K[kind], null); }

  /* مسار الوجهة نسبةً إلى صفحة الدخول */
  function routeFor(kind) { return CFG.routes[kind]; }

  /* حراسة لوحة الوكالة (أو أي واجهة): تحوّل لصفحة الدخول إن لم توجد جلسة بهذا الدور
     مثال داخل لوحة الوكالة:  if (!Access.guard('agency', '../progiweb/login/index.html')) return; */
  function guard(kind, loginUrl) {
    if (getSession(kind)) return true;
    location.replace(loginUrl);
    return false;
  }

  /* المستخدم المحظور من لوحة المدير لا يدخل واجهة المستخدم */
  function isBanned(email) {
    const list = readJSON(K.banned, []);
    return Array.isArray(list) && list.indexOf(norm(email)) !== -1;
  }

  return {
    classify: classify, resolveKind: resolveKind, displayName: displayName, isActivated: isActivated,
    activate: activate, verify: verify, reset: reset, changePassword: changePassword, agencyStatus: agencyStatus, staffStatus: staffStatus,
    startSession: startSession, endSession: endSession, getSession: getSession,
    routeFor: routeFor, guard: guard, isBanned: isBanned, norm: norm
  };
})();
