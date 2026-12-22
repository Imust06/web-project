/* ===== صفحة المدن والمسارات: إضافة وتعديل وتفعيل/تعطيل ===== */
(async function () {
  await DB.load();
  if (!Layout.init('routes.html')) return;
  const $ = id => document.getElementById(id), wrap = $('routes-table'), CITIES_KEY = 'transport-admin-cities';

  /* قائمة المدن: من مشروع الصديق (إن وُجد) ومن المسارات، وتُحفظ لتعديلها */
  function getCities() {
    let c = DB.get(CITIES_KEY);
    if (!c.length) {
      c = Array.from(new Set((typeof Data!=='undefined' ? Data.CITIES.map(x => x.name) : []).concat(DB.get('routes').flatMap(r => [r.from, r.to]))));
      DB.set(CITIES_KEY, c);
    }
    return c;
  }
  const rows = () => DB.get('routes').map(r => Object.assign({}, r, { label: r.from + ' ← ' + r.to }));

  const table = new DataTable({
    container: wrap, pageSize: 10, searchKeys: ['label'], emptyText: 'لا توجد مسارات.', onRowClick: r => openForm(r.id),
    columns: [
      { label: 'المسار', sortKey: 'label', render: r => '<strong>' + UI.esc(r.label) + '</strong>' },
      { label: 'المسافة', sortKey: 'km', render: r => r.km + ' كم' },
      { label: 'قطار', render: r => r.prices.train ? UI.money(r.prices.train) : '—' },
      { label: 'حافلة', render: r => r.prices.bus ? UI.money(r.prices.bus) : '—' },
      { label: 'أجرة جماعية', render: r => r.prices.taxi ? UI.money(r.prices.taxi) : '—' },
      { label: 'الحالة', sortKey: 'active', render: r => '<span class="badge badge-' + (r.active ? 'green' : 'gray') + '">' + (r.active ? 'مفعّل' : 'معطّل') + '</span>' },
      { label: 'إجراءات', render: r => '<div class="row-actions"><button type="button" class="btn btn-sm btn-outline" data-act="edit">تعديل</button><button type="button" class="btn btn-sm ' + (r.active ? 'btn-danger' : '') + '" data-act="toggle">' + (r.active ? 'تعطيل' : 'تفعيل') + '</button></div>' }
    ]
  });
  const refresh = () => { table.setRows(rows()); renderCities(); };

  /* عرض المدن مع حذف المدينة غير المستخدمة في أي مسار */
  function renderCities() {
    const used = new Set(DB.get('routes').flatMap(r => [r.from, r.to]));
    $('cities-list').innerHTML = getCities().map(c => '<span class="city-chip">' + UI.esc(c) + (used.has(c) ? '' : '<button type="button" data-del="' + UI.esc(c) + '" aria-label="حذف ' + UI.esc(c) + '">×</button>') + '</span>').join('');
  }
  $('cities-list').addEventListener('click', async e => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    const r = await UI.confirm({ title: 'حذف المدينة', message: 'حذف «' + b.dataset.del + '» من القائمة؟', danger: true, confirmText: 'حذف' });
    if (!r.ok) return;
    DB.set(CITIES_KEY, getCities().filter(c => c !== b.dataset.del)); DB.log('حذف مدينة ' + b.dataset.del); UI.toast('تم حذف المدينة.'); renderCities();
  });
  $('city-form').addEventListener('submit', e => {
    e.preventDefault();
    const v = $('city-name').value.trim(), err = $('city-error'), list = getCities();
    if (!v) { err.textContent = 'أدخل اسم المدينة.'; return; }
    if (list.includes(v)) { err.textContent = 'هذه المدينة موجودة مسبقاً.'; return; }
    err.textContent = ''; list.push(v); DB.set(CITIES_KEY, list); DB.log('إضافة مدينة ' + v);
    $('city-name').value = ''; UI.toast('تمت إضافة المدينة.'); renderCities();
  });

  /* نموذج إضافة أو تعديل مسار داخل النافذة الجانبية */
  function openForm(id) {
    const r = id ? DB.get('routes').find(x => x.id === id) : { from: '', to: '', km: '', prices: {} };
    const f = (key, label, val, type) => '<div class="field"><label for="f-' + key + '">' + label + '</label><input id="f-' + key + '" ' + (type === 'text' ? 'list="city-options"' : 'type="number" min="0"') + ' value="' + UI.esc(val == null ? '' : val) + '"><p class="field-error" id="e-' + key + '"></p></div>';
    const body = UI.drawer.open(id ? 'تعديل المسار' : 'إضافة مسار',
      '<datalist id="city-options">' + getCities().map(c => '<option value="' + UI.esc(c) + '">').join('') + '</datalist>' +
      f('from', 'من', r.from, 'text') + f('to', 'إلى', r.to, 'text') + f('km', 'المسافة (كم)', r.km) +
      f('train', 'سعر القطار المرجعي (د.ج) — اتركه فارغاً إن لم يتوفر', r.prices.train) + f('bus', 'سعر الحافلة المرجعي (د.ج)', r.prices.bus) + f('taxi', 'سعر الأجرة الجماعية المرجعي (د.ج)', r.prices.taxi) +
      '<div class="drawer-actions"><button type="button" class="btn" data-act="save">حفظ</button><button type="button" class="btn btn-outline" data-close>إلغاء</button></div>');
    body.addEventListener('click', e => { if (e.target.closest('[data-act="save"]')) save(id, body); });
  }
  function save(id, body) {
    const g = k => body.querySelector('#f-' + k).value.trim(), setE = (k, m) => { body.querySelector('#e-' + k).textContent = m; return !m; };
    const routes = DB.get('routes'), from = g('from'), to = g('to'), km = Number(g('km')), p = { train: g('train'), bus: g('bus'), taxi: g('taxi') };
    let ok = true;
    ok = setE('from', from ? '' : 'اختر مدينة الانطلاق.') && ok;
    ok = setE('to', !to ? 'اختر مدينة الوصول.' : to === from ? 'يجب أن تختلف عن مدينة الانطلاق.' : routes.some(r => r.id !== id && r.from === from && r.to === to) ? 'هذا المسار موجود مسبقاً.' : '') && ok;
    ok = setE('km', km > 0 ? '' : 'أدخل مسافة صحيحة أكبر من 0.') && ok;
    ['train', 'bus', 'taxi'].forEach(k => { ok = setE(k, p[k] !== '' && !(Number(p[k]) > 0) ? 'أدخل سعراً صحيحاً أو اتركه فارغاً.' : '') && ok; });
    if (ok && !p.train && !p.bus && !p.taxi) ok = setE('bus', 'أدخل سعراً مرجعياً لوسيلة واحدة على الأقل.');
    if (!ok) return;
    const prices = { train: p.train ? Number(p.train) : null, bus: p.bus ? Number(p.bus) : null, taxi: p.taxi ? Number(p.taxi) : null };
    /* أي مدينة جديدة تُضاف إلى قائمة المدن تلقائياً */
    const cities = getCities(); [from, to].forEach(c => { if (!cities.includes(c)) cities.push(c); }); DB.set(CITIES_KEY, cities);
    if (id) { const x = routes.find(r => r.id === id); Object.assign(x, { from, to, km, prices }); }
    else routes.push({ id: 'r' + Date.now(), from, to, km, prices, active: true });
    DB.set('routes', routes); DB.log((id ? 'تعديل' : 'إضافة') + ' المسار ' + from + ' ← ' + to);
    UI.toast('تم حفظ المسار.'); UI.drawer.close(); refresh();
  }

  /* تفعيل أو تعطيل مسار بعد تأكيد */
  async function toggle(id) {
    const routes = DB.get('routes'), r = routes.find(x => x.id === id), on = !r.active;
    const c = await UI.confirm({ title: on ? 'تفعيل المسار' : 'تعطيل المسار', message: r.from + ' ← ' + r.to, danger: !on, confirmText: on ? 'تفعيل' : 'تعطيل' });
    if (!c.ok) return;
    r.active = on; DB.set('routes', routes); DB.log((on ? 'تفعيل' : 'تعطيل') + ' المسار ' + r.from + ' ← ' + r.to); UI.toast(on ? 'تم تفعيل المسار.' : 'تم تعطيل المسار.'); refresh();
  }

  wrap.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const id = b.closest('tr').dataset.id; if (b.dataset.act === 'toggle') toggle(id); else openForm(id);
  });
  $('add-route').addEventListener('click', () => openForm(null));
  $('search').addEventListener('input', e => table.setSearch(e.target.value));
  setTimeout(refresh, 200);
})();

