/* ===== صفحة الإعدادات: الرسوم والإلغاء والدفع، حسابات المسؤولين وأدوارهم، وسجل النشاط ===== */
(async function () {
  await DB.load();
  if (!Layout.init('settings.html')) return;
  const $ = id => document.getElementById(id);
  const PAYMENTS = { cib: 'بطاقة CIB', edahabia: 'الذهبية (بريد الجزائر)', cash: 'الدفع عند الصعود', card: 'بطاقة دولية' };
  const PERMS = ['المستخدمون', 'الوكالات', 'الرحلات', 'الحجوزات', 'المدن والمسارات', 'الشكاوى والدعم', 'التقارير', 'الإعدادات والمسؤولون'];
  const ROLE_PERMS = { super: [1, 1, 1, 1, 1, 1, 1, 1], support: [1, 0, 0, 1, 0, 1, 0, 0], accountant: [0, 0, 0, 1, 0, 0, 1, 0] };

  /* ----- الرسوم والإلغاء ووسائل الدفع ----- */
  const stored = DB.get('settings');
  const s = Object.assign({ serviceFee: 3, cancelPolicy: 'flexible', cancelWindowHours: 24, payments: {} }, Array.isArray(stored) ? {} : stored);
  $('fee').value = s.serviceFee; $('window').value = s.cancelWindowHours; $('policy').value = s.cancelPolicy;
  $('pay-list').innerHTML = Object.keys(PAYMENTS).map(k => '<label><input type="checkbox" data-pay="' + k + '"' + (s.payments[k] ? ' checked' : '') + '> ' + PAYMENTS[k] + '</label>').join('');

  $('settings-form').addEventListener('submit', e => {
    e.preventDefault();
    const fee = Number($('fee').value), win = $('window').value;
    $('fee-error').textContent = $('fee').value !== '' && fee >= 0 && fee <= 20 ? '' : 'أدخل نسبة بين 0 و20.';
    $('window-error').textContent = win !== '' && Number.isInteger(Number(win)) && win >= 0 && win <= 720 ? '' : 'أدخل عدد ساعات صحيحاً بين 0 و720.';
    if ($('fee-error').textContent || $('window-error').textContent) return;
    const payments = {}; document.querySelectorAll('[data-pay]').forEach(c => payments[c.dataset.pay] = c.checked);
    DB.set('settings', { serviceFee: fee, cancelPolicy: $('policy').value, cancelWindowHours: Number(win), payments });
    DB.log('تحديث إعدادات المنصة'); UI.toast('تم حفظ الإعدادات.'); renderLog();
  });

  /* ----- سجل النشاط ----- */
  function renderLog() {
    const log = DB.get('log').slice(0, 15);
    $('log-list').innerHTML = log.length ? log.map(l => '<div class="log-item"><strong>' + UI.esc(l.admin) + '</strong> — ' + UI.esc(l.text) + '<br><span class="muted">' + UI.dateTime(l.at) + '</span></div>').join('') : '<div class="state-box">لا توجد عمليات مسجّلة بعد.</div>';
  }
  renderLog();
})();

