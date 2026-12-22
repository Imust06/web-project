// ===== لوحة الحسابات المميزة (المدير والوكالات): تفعيل الحساب واستعادة كلمة المرور =====
// تظهر داخل بطاقة تسجيل الدخول نفسها بدل النموذج، وتعتمد على ../../access/access.js

const StaffPanel = (function () {
  let panel = null;

  // إنشاء الحاوية مرة واحدة داخل بطاقة الدخول
  function ensurePanel() {
    if (panel) return panel;
    panel = document.createElement('div');
    panel.className = 'staff-panel';
    panel.id = 'staffPanel';
    document.querySelector('.login__card').appendChild(panel);
    return panel;
  }

  // إخفاء/إظهار النموذج الأصلي وروابط التسجيل
  function toggleMain(show) {
    ['loginForm', 'loginTitle'].forEach(function (id) {
      const el = document.getElementById(id);
      if (el && id === 'loginForm') el.hidden = !show;
    });
    document.querySelectorAll('.login__subtitle, .login__register, .login__guest').forEach(function (el) { el.hidden = !show; });
    if (panel) panel.hidden = show;
  }

  // تهريب النص قبل وضعه في HTML
  function esc(text) {
    return String(text).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  // حقل كلمة مرور بسيط يعيد استعمال أصناف نموذج الدخول
  function passField(id, label, autocomplete) {
    return '<div class="field"><label class="field__label" for="' + id + '">' + label + '</label>' +
      '<div class="field__control"><input class="field__input" type="password" id="' + id + '" autocomplete="' + autocomplete + '" placeholder="8 أحرف على الأقل"></div></div>';
  }

  // وصف نوع الحساب
  function roleLabel(email) {
    const kind = Access.classify(email);
    if (kind === 'admin') return 'حساب مدير المنصة';
    if (kind === 'station') return 'حساب المحطة «' + Access.displayName(email) + '»';
    return 'حساب الوكالة «' + Access.displayName(email) + '»';
  }

  function setTitle(text) { document.getElementById('loginTitle').textContent = text; }
  function showError(msg) {
    const box = document.getElementById('staffError');
    box.textContent = msg;
    box.hidden = !msg;
  }

  // الانتقال إلى واجهة الحساب بعد نجاح الدخول
  function finish(email) {
    const kind = Access.classify(email);
    Access.startSession(kind, email);
    window.location.href = Access.routeFor(kind);
  }

  // ===== الخطوة الأخيرة: عرض رمز الاستعادة مرة واحدة =====
  function showCode(email, code) {
    setTitle('احفظ رمز الاستعادة');
    panel.innerHTML =
      '<p class="login__subtitle">هذا الرمز هو الطريقة الوحيدة لاستعادة كلمة المرور إن نسيتها، ولن يُعرض مرة أخرى.</p>' +
      '<div class="staff-code" dir="ltr" id="staffCode">' + esc(code) + '</div>' +
      '<button type="button" class="btn-ghost" id="staffCopy">نسخ الرمز</button>' +
      '<label class="remember staff-confirm"><input type="checkbox" id="staffSaved"><span>حفظت الرمز في مكان آمن</span></label>' +
      '<button type="button" class="btn-primary" id="staffContinue" disabled>متابعة إلى لوحة التحكم</button>';

    const saved = document.getElementById('staffSaved');
    const go = document.getElementById('staffContinue');
    saved.addEventListener('change', function () { go.disabled = !saved.checked; });
    go.addEventListener('click', function () { finish(email); });
    document.getElementById('staffCopy').addEventListener('click', function (e) {
      if (navigator.clipboard) navigator.clipboard.writeText(code).then(function () { e.target.textContent = 'تم النسخ ✓'; });
    });
  }

  // ===== تفعيل الحساب لأول مرة =====
  function openActivate(email) {
    ensurePanel(); toggleMain(false);
    setTitle('تفعيل ' + roleLabel(email));
    panel.innerHTML =
      '<p class="login__subtitle">هذه أول مرة تدخل بهذا البريد. اختر كلمة مرور لحسابك.</p>' +
      '<p class="form-message form-message--error" id="staffError" role="alert" hidden></p>' +
      passField('staffPass', 'كلمة المرور الجديدة', 'new-password') +
      passField('staffPass2', 'تأكيد كلمة المرور', 'new-password') +
      '<button type="button" class="btn-primary" id="staffSubmit">تفعيل الحساب</button>' +
      '<p class="login__register"><a class="link" href="#" id="staffBack">← رجوع</a></p>';

    document.getElementById('staffBack').addEventListener('click', function (e) { e.preventDefault(); close(); });
    document.getElementById('staffSubmit').addEventListener('click', async function () {
      const p1 = document.getElementById('staffPass').value;
      const p2 = document.getElementById('staffPass2').value;
      if (p1 !== p2) { showError('كلمتا المرور غير متطابقتين.'); return; }
      try {
        const code = await Access.activate(email, p1);
        showCode(email, code);
      } catch (err) { showError(err.message); }
    });
  }

  // ===== استعادة كلمة المرور برمز الاستعادة =====
  function openReset(email) {
    ensurePanel(); toggleMain(false);
    setTitle('استعادة كلمة المرور');
    panel.innerHTML =
      '<p class="login__subtitle">' + esc(roleLabel(email)) + ' — أدخل رمز الاستعادة الذي حفظته عند تفعيل الحساب.</p>' +
      '<p class="form-message form-message--error" id="staffError" role="alert" hidden></p>' +
      '<div class="field"><label class="field__label" for="staffRecovery">رمز الاستعادة</label>' +
      '<div class="field__control"><input class="field__input" type="text" id="staffRecovery" dir="ltr" placeholder="XXXX-XXXX-XXXX-XXXX" autocomplete="off"></div></div>' +
      passField('staffPass', 'كلمة المرور الجديدة', 'new-password') +
      passField('staffPass2', 'تأكيد كلمة المرور', 'new-password') +
      '<button type="button" class="btn-primary" id="staffSubmit">تغيير كلمة المرور</button>' +
      '<p class="login__register"><a class="link" href="#" id="staffBack">← رجوع</a></p>';

    document.getElementById('staffBack').addEventListener('click', function (e) { e.preventDefault(); close(); });
    document.getElementById('staffSubmit').addEventListener('click', async function () {
      const p1 = document.getElementById('staffPass').value;
      const p2 = document.getElementById('staffPass2').value;
      if (p1 !== p2) { showError('كلمتا المرور غير متطابقتين.'); return; }
      try {
        const code = await Access.reset(email, document.getElementById('staffRecovery').value, p1);
        showCode(email, code); // رمز جديد يحل محل القديم
      } catch (err) { showError(err.message); }
    });
  }

  // الرجوع إلى نموذج الدخول العادي
  function close() {
    setTitle('مرحباً بعودتك');
    toggleMain(true);
  }

  // فتح اللوحة المناسبة: تفعيل إن لم يُفعَّل الحساب، وإلا استعادة
  async function open(mode, email) {
    if (['admin','station'].includes(Access.classify(email))) {
      try { const s=await Access.staffStatus(email); if(mode==='reset'&&s.activated)openReset(email);else openActivate(email); }
      catch(e){ console.error(e); }
      return;
    }
    if (Access.classify(email)==='agency') { try { const s=await Access.agencyStatus(email); if(mode==='reset'&&s.activated)openReset(email);else openActivate(email); } catch(e){ showError(e.message); } return; }
    if (mode==='reset'&&Access.isActivated(email)) openReset(email); else openActivate(email);
  }

  return { open: open, finish: finish };
})();

