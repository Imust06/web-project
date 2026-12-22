// ===== إدارة الوضع الفاتح والداكن =====

// مفتاح التخزين المحلي للوضع المختار
const THEME_KEY = 'transport-theme';

// قراءة الوضع المحفوظ (مع حماية من أخطاء التخزين)
function getSavedTheme() {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch (error) {
    return null;
  }
}

// حفظ الوضع المختار في التخزين المحلي
function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (error) {
    // تجاهل الخطأ: الوضع يعمل حتى لو تعذّر الحفظ
  }
}

// تطبيق الوضع على الصفحة
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
}

// تحديد الوضع الأولي: المحفوظ أولاً، ثم تفضيل النظام، ثم الفاتح
(function initTheme() {
  const saved = getSavedTheme();
  if (saved === 'dark' || saved === 'light') {
    applyTheme(saved);
  } else {
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyTheme(prefersDark ? 'dark' : 'light');
  }
})();

// ===== تفعيل عناصر الصفحة بعد اكتمال تحميلها =====
document.addEventListener('DOMContentLoaded', function () {
  setupThemeToggle();
  setupPasswordToggle();
  setupLoginForm();
});

// ===== زر تبديل الوضع =====
function setupThemeToggle() {
  const button = document.getElementById('themeToggle');
  if (!button) return;

  // تحديث حالة الزر وفق الوضع الحالي
  function updateButton() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    button.setAttribute('aria-pressed', String(isDark));
    button.setAttribute('aria-label', isDark ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن');
  }

  updateButton();

  button.addEventListener('click', function () {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const nextTheme = isDark ? 'light' : 'dark';
    applyTheme(nextTheme);
    saveTheme(nextTheme);
    updateButton();
  });
}

// ===== إظهار وإخفاء كلمة المرور =====
function setupPasswordToggle() {
  const input = document.getElementById('password');
  const button = document.getElementById('passwordToggle');
  if (!input || !button) return;

  button.addEventListener('click', function () {
    const willShow = input.type === 'password';
    input.type = willShow ? 'text' : 'password';
    button.classList.toggle('is-visible', willShow);
    button.setAttribute('aria-pressed', String(willShow));
    button.setAttribute('aria-label', willShow ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور');
  });
}

// ===== نموذج تسجيل الدخول (سلوك تجريبي فقط) =====
function setupLoginForm() {
  const form = document.getElementById('loginForm');
  if (!form) return;

  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const emailError = document.getElementById('emailError');
  const passwordError = document.getElementById('passwordError');

  // عرض أو مسح رسالة خطأ لحقل معيّن
  function setError(input, errorElement, message) {
    errorElement.textContent = message;
    input.classList.toggle('is-invalid', Boolean(message));
  }

  // التحقق البسيط من صيغة البريد الإلكتروني
  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  // مسح الخطأ عند بدء الكتابة من جديد
  emailInput.addEventListener('input', function () {
    setError(emailInput, emailError, '');
  });
  passwordInput.addEventListener('input', function () {
    setError(passwordInput, passwordError, '');
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();

    const email = emailInput.value.trim();
    const password = passwordInput.value;
    let isValid = true;

    // التحقق من البريد الإلكتروني
    if (!email) {
      setError(emailInput, emailError, 'يرجى إدخال البريد الإلكتروني.');
      isValid = false;
    } else if (!isValidEmail(email)) {
      setError(emailInput, emailError, 'صيغة البريد الإلكتروني غير صحيحة.');
      isValid = false;
    }

    // التحقق من كلمة المرور
    if (!password) {
      setError(passwordInput, passwordError, 'يرجى إدخال كلمة المرور.');
      isValid = false;
    }

    if (!isValid) {
      hideMessage();
      return;
    }

    // توجيه الدخول: المستخدم العادي يدخل مباشرة، والمدير والوكالات يمرّون بالتحقق من كلمة المرور
    routeLogin(email, password, function (message) { setError(passwordInput, passwordError, message); });
  });
}

// ===== توجيه الدخول حسب نوع البريد =====
// user: مستخدم عادي | admin: مدير المنصة | agency: شركة نقل (انظر access/access-config.js)
async function routeLogin(email, password, showPasswordError) {
  const kind = window.Access ? await Access.resolveKind(email) : 'user';

  if (kind === 'user') {
    // المستخدم المحظور من لوحة المدير لا يدخل
    if (window.Access && Access.isBanned(email)) {
      showFormMessage('هذا الحساب موقوف. تواصل مع الدعم.');
      return;
    }
    try { const r=await fetch('../api/auth.php',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'login',email:email,password:password})}); const d=await r.json(); if(!r.ok){showFormMessage(d.message||'تعذر تسجيل الدخول.');return;} localStorage.setItem(USER_KEY,JSON.stringify(d.user)); window.location.href=getNextPage(); } catch(e) { showFormMessage('تعذر الاتصال بالخادم.'); }
    return;
  }

  if (kind === 'agency') {
    try { const status=await Access.agencyStatus(email); if(!status.activated){StaffPanel.open('activate',email);return;} if(status.status!=='approved'){showFormMessage('حساب الوكالة غير معتمد أو موقوف.');return;} if(!(await Access.verify(email,password))){showPasswordError('كلمة المرور غير صحيحة.');return;} StaffPanel.finish(email); }
    catch(e){showFormMessage(e.message||'تعذر الاتصال بخادم الوكالات.');} return;
  }
  // حساب مميز لم يُفعَّل بعد: ننتقل إلى خطوة اختيار كلمة المرور
  if (kind === 'admin' || kind === 'station') {
      try {
        const status=await Access.staffStatus(email);
        if(!status.activated){StaffPanel.open('activate',email);return;}
        if(!(await Access.verify(email,password))){showPasswordError('كلمة المرور غير صحيحة.');return;}
        StaffPanel.finish(email);
      } catch(e) { showFormMessage(e.message); }
      return;
    }
    if (!Access.isActivated(email)) {
    StaffPanel.open('activate', email);
    return;
  }

  // حساب مفعّل: التحقق من كلمة المرور ثم التوجيه إلى واجهته
  const ok = await Access.verify(email, password);
  if (!ok) { showPasswordError('كلمة المرور غير صحيحة.'); return; }
  StaffPanel.finish(email);
}

// عرض رسالة حالة تحت النموذج
function showFormMessage(text) {
  const message = document.getElementById('formMessage');
  if (!message) return;
  message.textContent = text;
  message.hidden = false;
}

// فتح لوحة الاستعادة تلقائياً عند القدوم من صفحة «نسيت كلمة المرور» لبريد مميز
document.addEventListener('DOMContentLoaded', function () {
  const params = new URLSearchParams(window.location.search);
  const email = (params.get('email') || '').trim();
  if (params.get('mode') === 'reset' && window.Access && typeof StaffPanel !== 'undefined' && Access.classify(email) !== 'user') {
    StaffPanel.open('reset', email);
  }
});

// ===== الدخول التجريبي (بدون خادم) =====

// مفتاح حساب المستخدم التجريبي (نفس المفتاح المستخدم في بقية الصفحات)
const USER_KEY = 'transport-user';

// إنشاء جلسة محلية وتحويل المستخدم إلى الصفحة المطلوبة
function demoLogin(email) {
  let user = null;
  try { user = JSON.parse(localStorage.getItem(USER_KEY)); } catch (error) { user = null; }

  // نحافظ على بيانات الحساب المحلي إن كان بنفس البريد، وإلا ننشئ اسماً من البريد
  if (!user || user.email !== email) {
    const name = email.split('@')[0].replace(/[._-]+/g, ' ');
    user = { name: name, email: email, phone: '', wilaya: '' };
  }
  try { localStorage.setItem(USER_KEY, JSON.stringify(user)); } catch (error) { /* تجاهل */ }

  window.location.href = getNextPage();
}

// قراءة الصفحة التالية من الرابط مع قبول أسماء صفحات الموقع فقط
function getNextPage() {
  const next = new URLSearchParams(window.location.search).get('next');
  // السماح بمسارات داخل المشروع فقط ومنع المسارات الخارجية أو الصعود خارج المجلد
  if (next && /^(?!\/)(?!.*(?:\.\.))[a-z0-9_/-]+\.html(?:\?[\w=&% .\-]*)?$/i.test(next)) return '../' + next;
  return '../home/home.html';
}

// ===== إخفاء رسالة الحالة =====
function hideMessage() {
  const message = document.getElementById('formMessage');
  if (!message) return;
  message.hidden = true;
  message.textContent = '';
}

