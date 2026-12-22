/* ===== الجداول والرحلات: إنشاء الجداول وإيقافها وإلغاء رحلة بتاريخ محدد ===== */
(function () {
  Layout.init('trips.html').then(function (ready) { if (!ready) return;
  const root = document.getElementById('root');
  const ag = Store.agency(), cfg = Store.TYPES[ag.type];
  const routeOf = r => UI.esc(Store.cityName(r.from)) + ' ← ' + UI.esc(Store.cityName(r.to));

  /* ===== الصفحة ===== */
  function render() {
    const rules = Store.myRules();
    let html = '<div class="page-head"><h1>الجداول والرحلات</h1><button type="button" class="btn" id="addBtn">+ إضافة جدول</button></div>' +
      '<p class="muted">الجدول هو رحلة متكررة (مسار + وقت + أيام). تظهر رحلاته تلقائياً للمسافرين في صفحة البحث.</p>';

    html += '<h2 class="section-title">جداولي</h2>';
    html += rules.length
      ? '<div class="table-wrap"><table class="data"><thead><tr><th>المسار</th><th>الوقت</th><th>الأيام</th><th>السعر</th><th>المقاعد</th><th>الحالة</th><th></th></tr></thead><tbody>' +
        rules.map(r => '<tr><td>' + routeOf(r) + '<br><small class="muted">' + UI.esc(r.className || '') + '</small></td><td dir="ltr">' + Store.hhmm(r.depart) + '</td>' +
          '<td><div class="day-chips">' + r.days.map(d => '<span class="day-chip">' + Store.DAYS[d] + '</span>').join('') + '</div></td>' +
          '<td>' + UI.money(r.price) + '</td><td>' + UI.num(r.seats) + '</td><td>' + (r.active ? '<span class="badge badge-green">فعّال</span>' : '<span class="badge badge-gray">موقوف</span>') + '</td>' +
          '<td class="row-actions"><button type="button" class="btn btn-outline btn-sm" data-act="edit" data-id="' + r.id + '">تعديل</button> ' +
          '<button type="button" class="btn btn-outline btn-sm" data-act="toggle" data-id="' + r.id + '">' + (r.active ? 'إيقاف' : 'تفعيل') + '</button> ' +
          '<button type="button" class="btn btn-danger btn-sm" data-act="del" data-id="' + r.id + '">حذف</button></td></tr>').join('') + '</tbody></table></div>'
      : '<div class="card empty-box">لا توجد جداول بعد. اضغط «إضافة جدول» للبدء.</div>';

    const up = Store.upcoming(14);
    html += '<h2 class="section-title">الرحلات القادمة (14 يوماً)</h2>';
    html += up.length
      ? '<div class="table-wrap"><table class="data"><thead><tr><th>التاريخ</th><th>الوقت</th><th>المسار</th><th>المقاعد المباعة</th><th>الحالة</th><th></th></tr></thead><tbody>' +
        up.map((t, i) => '<tr><td>' + UI.esc(t.date) + '</td><td dir="ltr">' + Store.hhmm(t.depart) + '</td><td>' + routeOf(t) + '</td><td>' + UI.num(t.sold) + ' / ' + UI.num(t.seats) + '</td>' +
          '<td>' + (t.blocked ? '<span class="badge badge-red">ملغاة</span>' : '<span class="badge badge-teal">مجدولة</span>') + '</td>' +
          '<td class="row-actions">' + (t.blocked ? '<button type="button" class="btn btn-outline btn-sm" data-act="restore" data-i="' + i + '">استعادة</button>' : '<button type="button" class="btn btn-danger btn-sm" data-act="cancel" data-i="' + i + '">إلغاء هذه الرحلة</button>') + '</td></tr>').join('') + '</tbody></table></div>'
      : '<div class="card empty-box">لا توجد رحلات قادمة.</div>';
    root.innerHTML = html;
    root._up = up;
    document.getElementById('addBtn').addEventListener('click', () => openForm(null));
  }

  /* ===== نموذج الجدول (نافذة جانبية) ===== */
  function cityOptions(sel) {
    return Store.CITIES.filter(c => ag.type !== 'train' || c.rail).map(c => '<option value="' + c.id + '"' + (c.id === sel ? ' selected' : '') + '>' + UI.esc(c.name) + '</option>').join('');
  }
  // محدد وقت بنظام 24 ساعة: قائمة للساعات وقائمة للدقائق (كل 5 دقائق)
  function timePick(id, minutes) {
    const h = Math.floor(minutes / 60), m = minutes % 60 - (minutes % 5);
    let hs = '', ms = '';
    for (let i = 0; i < 24; i++) hs += '<option value="' + i + '"' + (i === h ? ' selected' : '') + '>' + String(i).padStart(2, '0') + '</option>';
    for (let i = 0; i < 60; i += 5) ms += '<option value="' + i + '"' + (i === m ? ' selected' : '') + '>' + String(i).padStart(2, '0') + '</option>';
    return '<div class="time-pick" dir="ltr"><select id="' + id + 'H" aria-label="الساعة">' + hs + '</select><span>:</span><select id="' + id + 'M" aria-label="الدقيقة">' + ms + '</select></div>';
  }
  const timeVal = (body, id) => Number(body.querySelector('#' + id + 'H').value) * 60 + Number(body.querySelector('#' + id + 'M').value);

  function openForm(rule) {
    const r = rule || { id: '', from: '', to: '', depart: 480, price: '', seats: cfg.cap, days: [0, 1, 2, 3, 4, 5, 6], className: cfg.classes[0], validFrom: '', validUntil: '' };
    const body = UI.drawer.open(rule ? 'تعديل الجدول' : 'إضافة جدول رحلات',
      '<form id="rf" novalidate><div class="form-error hidden" id="rf-err" role="alert"></div><div class="form-grid">' +
      '<div class="field"><label for="rfFrom">من</label><select id="rfFrom"><option value="">اختر المدينة</option>' + cityOptions(r.from) + '</select></div>' +
      '<div class="field"><label for="rfTo">إلى</label><select id="rfTo"><option value="">اختر المدينة</option>' + cityOptions(r.to) + '</select></div>' +
      '<div class="field"><label>وقت الانطلاق (24 ساعة)</label>' + timePick('rfTime', r.depart) + '</div>' +
      '<div class="field"><label for="rfClass">الدرجة</label><select id="rfClass">' + cfg.classes.map(c => '<option' + (c === r.className ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></div>' +
      '<div class="field"><label for="rfPrice">سعر المقعد (د.ج)</label><input type="number" id="rfPrice" min="100" step="10" value="' + UI.esc(r.price) + '"></div>' +
      '<div class="field"><label for="rfSeats">عدد المقاعد المتاحة (حتى ' + cfg.cap + ')</label><input type="number" id="rfSeats" min="1" max="' + cfg.cap + '" value="' + r.seats + '"></div>' +
      '<div class="field span-2"><label>أيام التشغيل</label><div class="days-pick">' + Store.DAYS.map((d, i) => '<label><input type="checkbox" name="day" value="' + i + '"' + (r.days.indexOf(i) !== -1 ? ' checked' : '') + '> ' + d + '</label>').join('') + '</div></div>' +
      '<div class="field"><label for="rfFromD">يبدأ من تاريخ (اختياري)</label><input type="date" id="rfFromD" value="' + (r.validFrom || '') + '"></div>' +
      '<div class="field"><label for="rfUntil">ينتهي في تاريخ (اختياري)</label><input type="date" id="rfUntil" value="' + (r.validUntil || '') + '"></div>' +
      (rule ? '' : '<div class="field span-2"><label class="check"><input type="checkbox" id="rfRet"> إضافة رحلة العودة أيضاً</label><div id="retBox" class="hidden" style="margin-top:8px"><label>وقت انطلاق العودة</label>' + timePick('rfRetTime', 1020) + '</div></div>') +
      '</div><button type="submit" class="btn btn-block">' + (rule ? 'حفظ التعديلات' : 'حفظ الجدول') + '</button></form>');

    const ret = body.querySelector('#rfRet');
    if (ret) ret.addEventListener('change', () => body.querySelector('#retBox').classList.toggle('hidden', !ret.checked));

    body.querySelector('#rf').addEventListener('submit', e => {
      e.preventDefault();
      const err = body.querySelector('#rf-err');
      const fail = m => { err.textContent = m; err.classList.remove('hidden'); };
      const from = body.querySelector('#rfFrom').value, to = body.querySelector('#rfTo').value;
      const departMin = timeVal(body, 'rfTime');
      const price = Number(body.querySelector('#rfPrice').value), seats = Number(body.querySelector('#rfSeats').value);
      const days = Array.from(body.querySelectorAll('input[name=day]:checked')).map(x => Number(x.value));
      const vf = body.querySelector('#rfFromD').value, vu = body.querySelector('#rfUntil').value;
      if (!from || !to) return fail('اختر مدينة الانطلاق ومدينة الوصول.');
      if (from === to) return fail('مدينة الانطلاق والوصول يجب أن تختلفا.');
      if (!(price >= 100)) return fail('أدخل سعراً صحيحاً (100 د.ج على الأقل).');
      if (!(seats >= 1 && seats <= cfg.cap)) return fail('عدد المقاعد بين 1 و' + cfg.cap + '.');
      if (!days.length) return fail('اختر يوماً واحداً على الأقل.');
      if (vf && vu && vu < vf) return fail('تاريخ النهاية قبل تاريخ البداية.');

      const base = { agencyId: ag.id, operator: ag.name, type: ag.type, price: price, seats: seats, days: days, active: rule ? rule.active : true, className: body.querySelector('#rfClass').value, validFrom: vf, validUntil: vu };
      const first = Object.assign({}, base, { id: rule ? rule.id : Store.newId(), from: from, to: to, depart: departMin });
      let e1 = Store.saveRule(first);
      if (!e1 && ret && ret.checked) {
        e1 = Store.saveRule(Object.assign({}, base, { id: Store.newId(), from: to, to: from, depart: timeVal(body, 'rfRetTime') }));
      }
      if (e1) return fail(e1);
      UI.drawer.close(); UI.toast('تم حفظ الجدول، وسيظهر للمسافرين في البحث.'); render();
    });
  }

  /* ===== الإجراءات في الجداول ===== */
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'edit') return openForm(Store.myRules().find(r => r.id === b.dataset.id));
    if (act === 'toggle') { const r = Store.toggleRule(b.dataset.id); UI.toast(r.active ? 'تم تفعيل الجدول.' : 'تم إيقاف الجدول: لن يظهر للمسافرين.'); return render(); }
    if (act === 'del') {
      const r = await UI.confirm({ title: 'حذف الجدول', message: 'سيختفي الجدول من البحث. الحجوزات الحالية تبقى كما هي.', confirmText: 'حذف', danger: true });
      if (r.ok) { Store.removeRule(b.dataset.id); UI.toast('تم حذف الجدول.'); render(); }
      return;
    }
    const t = root._up[Number(b.dataset.i)];
    if (act === 'restore') { Store.restoreTrip(t); UI.toast('أُعيدت الرحلة.'); return render(); }
    if (act === 'cancel') {
      const r = await UI.confirm({ title: 'إلغاء الرحلة', message: t.sold ? 'لهذه الرحلة ' + t.sold + ' مقعد محجوز، وستُلغى حجوزاتها ويُبلَّغ المسافرون.' : 'ستختفي هذه الرحلة من البحث لهذا التاريخ فقط.', reasonLabel: 'سبب الإلغاء', confirmText: 'إلغاء الرحلة', danger: true });
      if (r.ok) { const n = Store.cancelTrip(t, r.reason); UI.toast('أُلغيت الرحلة' + (n ? ' و' + n + ' حجز.' : '.')); render(); }
    }
  });

  render();
});
})();

