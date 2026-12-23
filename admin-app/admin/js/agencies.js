/* ===== صفحة الوكالات: مراجعة طلبات الانضمام وقبول/رفض/إيقاف/إعادة تفعيل ===== */
(function () {
  if (!Layout.init('agencies.html')) return;
  const $ = id => document.getElementById(id), wrap = $('agencies-table');

  /* إعدادات كل إجراء: الحالة الجديدة وهل السبب إلزامي */
  const ACTIONS = {
    accept: { title: 'قبول الوكالة', ok: 'قبول', status: 'approved', toast: 'تم اعتماد الوكالة.' },
    reject: { title: 'رفض الطلب', ok: 'رفض', status: 'rejected', reason: true, danger: true, toast: 'تم رفض الطلب.' },
    suspend: { title: 'إيقاف الوكالة', ok: 'إيقاف', status: 'suspended', reason: true, danger: true, toast: 'تم إيقاف الوكالة.' },
    reactivate: { title: 'إعادة تفعيل الوكالة', ok: 'تفعيل', status: 'approved', toast: 'تمت إعادة تفعيل الوكالة.' }
  };
  const rows = () => DB.get('agencies').map(a => Object.assign({}, a, { typeLabel: DB.TYPES[a.type], wilayasText: a.wilayas.join('، ') }));

  const table = new DataTable({
    container: wrap, pageSize: 10, searchKeys: ['name', 'typeLabel', 'wilayasText'], emptyText: 'لا توجد وكالات مطابقة.', onRowClick: openAgency,
    columns: [
      { label: 'الوكالة', sortKey: 'name', render: a => '<strong>' + UI.esc(a.name) + '</strong>' },
      { label: 'النوع', sortKey: 'typeLabel', render: a => UI.esc(a.typeLabel) },
      { label: 'الولايات المخدومة', render: a => UI.esc(a.wilayasText) },
      { label: 'تاريخ الانضمام', sortKey: 'createdAt', render: a => UI.date(a.createdAt) },
      { label: 'الحالة', sortKey: 'status', render: a => UI.badge('agency', a.status) },
      { label: 'إجراءات', render: a => '<button type="button" class="btn btn-sm ' + (a.status === 'pending' ? '' : 'btn-outline') + '" data-act="view">' + (a.status === 'pending' ? 'مراجعة الطلب' : 'التفاصيل') + '</button>' }
    ]
  });
  const refresh = () => table.setRows(rows());

  /* ===== جداول الوكالة (للعرض فقط: تديرها الوكالة من لوحتها) ===== */
  function schedulesHtml(a) {
    const rules = JSON.parse(localStorage.getItem('transport-trip-rules') || '[]').filter(r => r.agencyId === a.id);
    if (!rules.length) return '<h3 style="margin-top:18px">جداول الرحلات</h3><p class="muted">لم تنشئ الوكالة جداول بعد.</p>';
    const cityN = id => (window.Data && Data.cityById(id) ? Data.cityById(id).name : id);
    const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    return '<h3 style="margin-top:18px">جداول الرحلات (' + rules.length + ')</h3><ul class="plain-list">' + rules.map(r =>
      '<li>' + UI.esc(cityN(r.from)) + ' ← ' + UI.esc(cityN(r.to)) + ' · <span class="ltr">' + hhmm(r.depart) + '</span> · ' + UI.money(r.price) + ' · ' + (r.active ? 'فعّال' : 'موقوف') + '</li>').join('') + '</ul>';
  }

  /* ===== حساب دخول الوكالة (يُنشئه المدير؛ الوكالة تختار كلمة مرورها عند أول دخول) ===== */
  const ACC_KEY = 'transport-agency-accounts', SEC_KEY = 'transport-access';
  const accounts = () => JSON.parse(localStorage.getItem(ACC_KEY) || '[]');
  const secrets = () => JSON.parse(localStorage.getItem(SEC_KEY) || '{}');
  function accountHtml(a) {
    const head = '<h3 style="margin-top:18px">حساب الدخول</h3>';
    if (a.status !== 'approved') return head + '<p class="muted">يُنشأ حساب الدخول بعد اعتماد الوكالة.</p>';
    const acc = accounts().find(x => x.agencyId === a.id);
    if (acc) {
      const active = Boolean(secrets()[acc.email.toLowerCase()]);
      return head + '<p><span class="ltr">' + UI.esc(acc.email) + '</span> ' + (active ? '<span class="badge badge-green">مفعّل</span>' : '<span class="badge badge-amber">بانتظار أول دخول</span>') + '</p>' +
        '<div class="drawer-actions"><button type="button" class="btn btn-sm btn-danger" data-act="rm-account">إلغاء الحساب وإعادة تعيينه</button></div>';
    }
    return head + '<div class="field"><label for="acc-email">بريد دخول الوكالة</label><input type="email" id="acc-email" class="ltr" placeholder="agence@example.dz"><p class="field-error" id="acc-error"></p></div>' +
      '<div class="drawer-actions"><button type="button" class="btn btn-sm" data-act="mk-account">إنشاء الحساب</button></div>' +
      '<p class="muted">عند أول دخول بهذا البريد تختار الوكالة كلمة مرورها بنفسها.</p>';
  }
  function createAccount(a, body) {
    const email = body.querySelector('#acc-email').value.trim().toLowerCase(), err = body.querySelector('#acc-error');
    const fail = m => { err.textContent = m; };
    const adminEmail = ((JSON.parse(localStorage.getItem('transport-admin-session') || 'null')) || {}).email;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('أدخل بريداً صحيحاً.');
    if (email === String(adminEmail || '').toLowerCase()) return fail('هذا بريد المدير ولا يصلح لوكالة.');
    if (accounts().some(x => x.email.toLowerCase() === email)) return fail('هذا البريد مستعمل لوكالة أخرى.');
    if (DB.get('users').some(u => String(u.email).toLowerCase() === email)) return fail('هذا البريد مسجّل كمسافر، اختر بريداً آخر.');
    const list = accounts(); list.push({ email: email, name: a.name, agencyId: a.id });
    localStorage.setItem(ACC_KEY, JSON.stringify(list));
    DB.log('إنشاء حساب دخول للوكالة ' + a.name + ' (' + email + ')');
    UI.toast('تم إنشاء حساب الوكالة. أعطها البريد لتفعّله عند أول دخول.'); UI.drawer.close(); refresh();
  }
  async function removeAccount(a) {
    const r = await UI.confirm({ title: 'إلغاء حساب الدخول', message: 'سيُحذف الحساب وكلمة مروره، ويمكنك إنشاؤه من جديد.', confirmText: 'إلغاء الحساب', danger: true });
    if (!r.ok) return;
    const list = accounts(), acc = list.find(x => x.agencyId === a.id);
    localStorage.setItem(ACC_KEY, JSON.stringify(list.filter(x => x.agencyId !== a.id)));
    if (acc) { const sec = secrets(); delete sec[acc.email.toLowerCase()]; localStorage.setItem(SEC_KEY, JSON.stringify(sec)); }
    DB.log('إلغاء حساب دخول الوكالة ' + a.name); UI.toast('تم إلغاء الحساب.'); UI.drawer.close(); refresh();
  }

  /* نافذة المراجعة: أزرار تتغير حسب الحالة */
  function openAgency(a) {
    const btn = (k, label, cls) => '<button type="button" class="btn ' + cls + '" data-act="' + k + '">' + label + '</button>';
    const buttons = { pending: btn('accept', 'قبول', '') + btn('reject', 'رفض', 'btn-danger'), approved: btn('suspend', 'إيقاف الوكالة', 'btn-danger'), suspended: btn('reactivate', 'إعادة التفعيل', ''), rejected: btn('accept', 'قبول بعد المراجعة', '') }[a.status];
    const body = UI.drawer.open(a.name,
      '<dl class="detail-list"><dt>النوع</dt><dd>' + UI.esc(a.typeLabel) + '</dd><dt>الحالة</dt><dd>' + UI.badge('agency', a.status) + '</dd>' +
      '<dt>البريد</dt><dd><span class="ltr">' + UI.esc(a.email) + '</span></dd><dt>الهاتف</dt><dd><span class="ltr">' + UI.esc(a.phone) + '</span></dd>' +
      '<dt>السجل التجاري</dt><dd>' + UI.esc(a.registry) + '</dd><dt>الولايات المخدومة</dt><dd>' + UI.esc(a.wilayasText) + '</dd><dt>تاريخ الطلب</dt><dd>' + UI.date(a.createdAt) + '</dd>' +
      (a.rejectReason ? '<dt>السبب المسجّل</dt><dd>' + UI.esc(a.rejectReason) + '</dd>' : '') + '</dl>' + schedulesHtml(a) + accountHtml(a) + '<div class="drawer-actions">' + buttons + '</div>');
    body.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'mk-account') return createAccount(a, body);
      if (b.dataset.act === 'rm-account') return removeAccount(a);
      act(a.id, b.dataset.act);
    });
  }

  /* تنفيذ إجراء بعد تأكيد (والسبب إلزامي عند الرفض والإيقاف) */
  async function act(id, kind) {
    const c = ACTIONS[kind], a = DB.get('agencies').find(x => x.id === id);
    const r = await UI.confirm({ title: c.title, message: a.name, danger: !!c.danger, confirmText: c.ok, reasonLabel: c.reason ? 'السبب (إلزامي)' : '' });
    if (!r.ok) return;
    const list = DB.get('agencies'), x = list.find(y => y.id === id);
    x.status = c.status; x.rejectReason = r.reason || ''; DB.set('agencies', list);
    DB.log(c.title + ': ' + a.name + (r.reason ? ' - السبب: ' + r.reason : ''));
    UI.toast(c.toast); UI.drawer.close(); refresh();
  }

  wrap.addEventListener('click', e => { const b = e.target.closest('[data-act="view"]'); if (b) openAgency(rows().find(a => a.id === b.closest('tr').dataset.id)); });
  $('search').addEventListener('input', e => table.setSearch(e.target.value));
  $('status-filter').addEventListener('change', e => { const v = e.target.value; table.setFilter(v ? a => a.status === v : null); });
  setTimeout(refresh, 200);
})();
