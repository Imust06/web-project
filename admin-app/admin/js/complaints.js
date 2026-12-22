/* ===== صفحة الشكاوى والدعم: عرض المحادثة والرد وتغيير الحالة ===== */
(async function () {
  await DB.load();
  if (!Layout.init('complaints.html')) return;
  const $ = id => document.getElementById(id), wrap = $('complaints-table');

  const rows = () => {
    const u = {}; DB.get('users').forEach(x => u[x.id] = x);
    return DB.get('complaints').map(c => Object.assign({}, c, { userName: (u[c.userId] || {}).name || 'مستخدم', count: c.messages.length }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  };

  const table = new DataTable({
    container: wrap, pageSize: 10, searchKeys: ['subject', 'userName'], emptyText: 'لا توجد شكاوى مطابقة.', onRowClick: c => openComplaint(c.id),
    columns: [
      { label: 'الموضوع', sortKey: 'subject', render: c => '<strong>' + UI.esc(c.subject) + '</strong>' },
      { label: 'المستخدم', sortKey: 'userName', render: c => UI.esc(c.userName) },
      { label: 'التاريخ', sortKey: 'createdAt', render: c => UI.date(c.createdAt) },
      { label: 'الرسائل', sortKey: 'count', render: c => c.count },
      { label: 'الحالة', sortKey: 'status', render: c => UI.badge('complaint', c.status) },
      { label: 'إجراءات', render: () => '<button type="button" class="btn btn-sm btn-outline" data-act="view">فتح</button>' }
    ]
  });
  const refresh = () => table.setRows(rows());

  /* نافذة المحادثة: الرسائل وكتابة رد وتغيير الحالة */
  function openComplaint(id) {
    const c = rows().find(x => x.id === id);
    const msgs = c.messages.map(m => '<div class="msg ' + m.from + '"><small>' + (m.from === 'admin' ? 'الدعم' : UI.esc(c.userName)) + ' — ' + UI.dateTime(m.at) + '</small>' + UI.esc(m.text) + '</div>').join('');
    const body = UI.drawer.open(c.subject,
      '<p>' + UI.badge('complaint', c.status) + ' <span class="muted">' + UI.esc(c.userName) + '</span></p>' + msgs +
      '<div class="field reply-box"><label for="reply">ردّك</label><textarea id="reply" rows="3"></textarea><p class="field-error" id="reply-error"></p></div>' +
      '<div class="drawer-actions"><button type="button" class="btn" data-act="send">إرسال الرد</button></div>' +
      '<div class="field" style="margin-top:18px"><label for="new-status">تغيير الحالة</label><select id="new-status"><option value="new">جديدة</option><option value="progress">قيد المعالجة</option><option value="resolved">محلولة</option></select></div>' +
      '<div class="drawer-actions"><button type="button" class="btn btn-outline" data-act="status">حفظ الحالة</button></div>');
    body.querySelector('#new-status').value = c.status;
    body.addEventListener('click', e => {
      const b = e.target.closest('[data-act]'); if (!b) return;
      if (b.dataset.act === 'send') send(id, body); else setStatus(id, body.querySelector('#new-status').value);
    });
  }

  function send(id, body) {
    const text = body.querySelector('#reply').value.trim();
    if (!text) { body.querySelector('#reply-error').textContent = 'اكتب نص الرد قبل الإرسال.'; return; }
    const list = DB.get('complaints'), c = list.find(x => x.id === id);
    c.messages.push({ from: 'admin', text, at: new Date().toISOString() });
    if (c.status === 'new') c.status = 'progress';
    DB.set('complaints', list); DB.syncComplaints(); DB.log('رد على الشكوى: ' + c.subject); UI.toast('تم إرسال الرد.'); refresh(); openComplaint(id);
  }
  function setStatus(id, status) {
    const list = DB.get('complaints'), c = list.find(x => x.id === id);
    if (c.status === status) { UI.toast('الحالة لم تتغير.', 'warn'); return; }
    c.status = status; DB.set('complaints', list); DB.syncComplaints(); DB.log('تغيير حالة الشكوى «' + c.subject + '» إلى ' + UI.statusLabel('complaint', status)); UI.toast('تم تحديث الحالة.'); refresh(); openComplaint(id);
  }

  wrap.addEventListener('click', e => { const b = e.target.closest('[data-act="view"]'); if (b) openComplaint(b.closest('tr').dataset.id); });
  $('search').addEventListener('input', e => table.setSearch(e.target.value));
  $('status-filter').addEventListener('change', e => { const v = e.target.value; table.setFilter(v ? c => c.status === v : null); });
  setTimeout(refresh, 200);
})();

