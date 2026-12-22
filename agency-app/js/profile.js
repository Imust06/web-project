/* ===== ملف الوكالة: عرض بيانات الحساب والحالة ===== */
(function () {
  Layout.init('profile.html').then(function (ready) { if (!ready) return;
  const ag = Store.agency(), t = Store.TYPES[ag.type];
  const row = (k, v) => '<div class="detail-row"><span class="muted">' + k + '</span><strong>' + v + '</strong></div>';
  document.getElementById('root').innerHTML =
    '<div class="page-head"><h1>ملف الوكالة</h1></div>' +
    '<div class="card"><div class="detail-list">' +
      row('اسم الوكالة', UI.esc(ag.name)) +
      row('نوع النقل', t.label) +
      row('البريد (حساب الدخول)', '<span dir="ltr">' + UI.esc(ag.email) + '</span>') +
      row('رقم الوكالة', '<span dir="ltr">' + UI.esc(ag.id) + '</span>') +
      row('الحالة لدى الإدارة', UI.badge('agency', ag.status)) +
      (ag.phone ? row('الهاتف', '<span dir="ltr">' + UI.esc(ag.phone) + '</span>') : '') +
    '</div></div>' +
    '<div class="card" style="margin-top:16px"><h2 class="section-title" style="margin-top:0">تغيير كلمة المرور</h2>' +
    '<form id="pw" novalidate style="max-width:420px"><div class="form-error hidden" id="pw-err" role="alert"></div>' +
    '<div class="field"><label for="pwCur">كلمة المرور الحالية</label><input type="password" id="pwCur" autocomplete="current-password"></div>' +
    '<div class="field"><label for="pwNew">كلمة المرور الجديدة (8 أحرف على الأقل)</label><input type="password" id="pwNew" autocomplete="new-password"></div>' +
    '<div class="field"><label for="pwNew2">تأكيد كلمة المرور الجديدة</label><input type="password" id="pwNew2" autocomplete="new-password"></div>' +
    '<button type="submit" class="btn">حفظ كلمة المرور</button></form></div>';

  document.getElementById('pw').addEventListener('submit', async function (e) {
    e.preventDefault();
    const err = document.getElementById('pw-err');
    const fail = m => { err.textContent = m; err.classList.remove('hidden'); };
    const n1 = document.getElementById('pwNew').value;
    if (n1 !== document.getElementById('pwNew2').value) return fail('كلمتا المرور الجديدتان غير متطابقتين.');
    try {
      await Access.changePassword(ag.email, document.getElementById('pwCur').value, n1);
      err.classList.add('hidden'); e.target.reset(); UI.toast('تم تغيير كلمة المرور.');
    } catch (x) { fail(x.message); }
  });
});
})();

