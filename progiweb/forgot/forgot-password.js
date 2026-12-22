// ===== سكربت واجهة استعادة كلمة المرور =====
// ملاحظة: لا يُرسَل بريد فعلي، فالواجهة تجريبية

document.addEventListener('DOMContentLoaded', function () {
  setupForgotForm();
});

// التحقق من صيغة البريد
function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

// عرض أو مسح رسالة خطأ لحقل
function setFieldError(input, errorId, message) {
  const el = document.getElementById(errorId);
  if (el) el.textContent = message;
  if (input) input.classList.toggle('is-invalid', Boolean(message));
}

// ===== نموذج استعادة كلمة المرور =====
function setupForgotForm() {
  const form = document.getElementById('forgotForm');
  if (!form) return;

  const input = document.getElementById('forgotEmail');
  const message = document.getElementById('formMessage');

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    message.hidden = true;

    if (!isEmail(input.value.trim())) {
      setFieldError(input, 'forgotEmailError', 'يرجى إدخال بريد إلكتروني صحيح.');
      return;
    }
    setFieldError(input, 'forgotEmailError', '');

    // المدير والوكالات: الاستعادة تتم برمز الاستعادة داخل صفحة الدخول
    if (window.Access && Access.classify(input.value.trim()) !== 'user') {
      window.location.href = '../login/index.html?mode=reset&email=' + encodeURIComponent(input.value.trim());
      return;
    }

    // لا يُرسَل بريد فعلي في هذه النسخة التجريبية
    message.textContent = 'نسخة تجريبية: لم يُرسَل أي بريد فعلي. عند ربط الخادم سيصلك رابط الاستعادة.';
    message.hidden = false;
  });
}
