// ===== سكربت واجهة إنشاء الحساب =====
// ملاحظة: لا يوجد خادم، فالبيانات تُحفظ في المتصفح فقط للعرض التجريبي

document.addEventListener('DOMContentLoaded', function () {
  setupRegisterForm();
});

// عرض أو مسح رسالة خطأ لحقل
function setFieldError(input, errorId, message) {
  const el = document.getElementById(errorId);
  if (el) el.textContent = message;
  if (input) input.classList.toggle('is-invalid', Boolean(message));
}

// التحقق من صيغة البريد
function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

// ===== نموذج إنشاء الحساب =====
function setupRegisterForm() {
  const form = document.getElementById('registerForm');
  if (!form) return;

  // تعبئة قائمة الولايات (أبرز المدن)
  const wilaya = document.getElementById('wilaya');
  const cities = ['الجزائر العاصمة', 'وهران', 'قسنطينة', 'عنابة', 'سطيف', 'بجاية', 'تلمسان', 'سيدي بلعباس',
    'البليدة', 'تيزي وزو', 'بسكرة', 'سكيكدة', 'باتنة', 'الشلف', 'مستغانم', 'جيجل', 'البويرة', 'المدية',
    'تبسة', 'الجلفة', 'الأغواط', 'غرداية', 'ورقلة', 'ولاية أخرى'];
  wilaya.innerHTML = '<option value="">اختر الولاية</option>' + cities.map(function (c) {
    return '<option value="' + c + '">' + c + '</option>';
  }).join('');

  const fields = {
    fullName: document.getElementById('fullName'),
    email: document.getElementById('regEmail'),
    phone: document.getElementById('phone'),
    password: document.getElementById('regPassword'),
    confirm: document.getElementById('confirmPassword'),
    terms: document.getElementById('terms')
  };

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    let valid = true;

    const name = fields.fullName.value.trim();
    const email = fields.email.value.trim();
    const phone = fields.phone.value.replace(/[\s.-]/g, '');

    // التحقق من الاسم
    if (name.length < 3) { setFieldError(fields.fullName, 'fullNameError', 'يرجى إدخال الاسم الكامل.'); valid = false; }
    else setFieldError(fields.fullName, 'fullNameError', '');

    // التحقق من البريد
    if (!isEmail(email)) { setFieldError(fields.email, 'regEmailError', 'يرجى إدخال بريد إلكتروني صحيح.'); valid = false; }
    else if (window.Access && Access.classify(email) !== 'user') { setFieldError(fields.email, 'regEmailError', 'هذا البريد مخصص لحساب خاص بالمنصة ولا يمكن التسجيل به كمستخدم.'); valid = false; }
    else setFieldError(fields.email, 'regEmailError', '');

    // التحقق من رقم الهاتف الجزائري (05 / 06 / 07 أو بصيغة دولية)
    if (!/^(0|\+213|00213)[567]\d{8}$/.test(phone)) { setFieldError(fields.phone, 'phoneError', 'أدخل رقماً جزائرياً صحيحاً مثل 0555123456.'); valid = false; }
    else setFieldError(fields.phone, 'phoneError', '');

    // التحقق من كلمة المرور
    if (fields.password.value.length < 8) { setFieldError(fields.password, 'regPasswordError', 'كلمة المرور يجب أن تحتوي على 8 أحرف على الأقل.'); valid = false; }
    else setFieldError(fields.password, 'regPasswordError', '');

    // التحقق من تطابق كلمتي المرور
    if (fields.confirm.value !== fields.password.value || !fields.confirm.value) { setFieldError(fields.confirm, 'confirmPasswordError', 'كلمتا المرور غير متطابقتين.'); valid = false; }
    else setFieldError(fields.confirm, 'confirmPasswordError', '');

    // التحقق من الموافقة على الشروط
    const termsError = document.getElementById('termsError');
    termsError.textContent = fields.terms.checked ? '' : 'يجب الموافقة على الشروط للمتابعة.';
    if (!fields.terms.checked) valid = false;

    if (!valid) return;

    // إرسال بيانات التسجيل إلى PHP وحفظها في customers.
    const message=document.getElementById('formMessage'); message.textContent='جارٍ إنشاء الحساب...'; message.hidden=false;
    fetch('../api/auth.php',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'register',name:name,email:email,phone:phone,password:fields.password.value,city:wilaya.value})})
      .then(r=>r.json().then(d=>{if(!r.ok)throw new Error(d.message);return d;})).then(d=>{localStorage.setItem('transport-user',JSON.stringify(d.user));message.textContent=d.emailSent?'تم إنشاء الحساب وأرسلنا رسالة ترحيب إلى بريدك.':'تم إنشاء الحساب، لكن تعذر إرسال رسالة الترحيب. تحقق من إعداد Gmail SMTP.';setTimeout(()=>location.href='../home/home.html',700);}).catch(e=>{message.textContent=e.message||'تعذر التسجيل.';});
  });

  // مسح الخطأ عند الكتابة
  Object.keys(fields).forEach(function (key) {
    fields[key].addEventListener('input', function () { fields[key].classList.remove('is-invalid'); });
  });
}


