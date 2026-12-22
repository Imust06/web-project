/* ===== جدول بيانات مشترك: بحث، تصفية، ترتيب، تقسيم صفحات، حالات تحميل وفراغ ===== */
class DataTable {
  /* الخيارات: container, columns[{label, render(row), sortKey}], searchKeys, pageSize, rowKey, onRowClick, emptyText */
  constructor(options) {
    this.o = Object.assign({ pageSize: 10, searchKeys: [], rowKey: 'id', emptyText: 'لا توجد نتائج مطابقة.' }, options);
    this.rows = []; this.filtered = []; this.page = 1; this.query = ''; this.filterFn = null; this.sort = { key: null, dir: 1 };
    this.setLoading();
    this.o.container.addEventListener('click', e => this.onClick(e));
    this.o.container.addEventListener('keydown', e => { if (e.key === 'Enter') { const tr = e.target.closest('tr[data-id]'); if (tr && e.target === tr) this.openRow(tr); } });
  }
  setLoading() { this.o.container.innerHTML = '<div class="state-box" role="status">جارٍ التحميل…</div>'; }
  setRows(rows) { this.rows = rows; this.apply(); }
  setSearch(q) { this.query = String(q).trim().toLowerCase(); this.page = 1; this.apply(); }
  setFilter(fn) { this.filterFn = fn; this.page = 1; this.apply(); }
  apply() {
    let r = this.rows;
    if (this.filterFn) r = r.filter(this.filterFn);
    if (this.query) r = r.filter(x => this.o.searchKeys.some(k => String(x[k] == null ? '' : x[k]).toLowerCase().includes(this.query)));
    if (this.sort.key) { const k = this.sort.key, d = this.sort.dir; r = r.slice().sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * d); }
    this.filtered = r; this.render();
  }
  render() {
    const o = this.o, total = this.filtered.length, pages = Math.max(1, Math.ceil(total / o.pageSize));
    if (this.page > pages) this.page = pages;
    if (!total) { o.container.innerHTML = '<div class="state-box">' + UI.esc(o.emptyText) + '</div>'; return; }
    const start = (this.page - 1) * o.pageSize, slice = this.filtered.slice(start, start + o.pageSize);
    const head = o.columns.map(c => {
      if (!c.sortKey) return '<th scope="col">' + c.label + '</th>';
      const on = this.sort.key === c.sortKey, mark = on ? (this.sort.dir > 0 ? ' ▲' : ' ▼') : '';
      return '<th scope="col" aria-sort="' + (on ? (this.sort.dir > 0 ? 'ascending' : 'descending') : 'none') + '"><button type="button" data-sort="' + c.sortKey + '">' + c.label + mark + '</button></th>';
    }).join('');
    const body = slice.map(r => '<tr data-id="' + UI.esc(r[o.rowKey]) + '"' + (o.onRowClick ? ' tabindex="0"' : '') + '>' + o.columns.map(c => '<td>' + c.render(r) + '</td>').join('') + '</tr>').join('');
    o.container.innerHTML = '<div class="table-wrap"><table class="data"><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table></div>' +
      '<div class="pager"><span class="muted">عرض ' + (start + 1) + '–' + (start + slice.length) + ' من ' + total + '</span><span class="row-actions">' +
      '<button type="button" class="btn btn-outline btn-sm" data-page="' + (this.page - 1) + '"' + (this.page <= 1 ? ' disabled' : '') + '>السابق</button>' +
      '<span>' + this.page + ' / ' + pages + '</span>' +
      '<button type="button" class="btn btn-outline btn-sm" data-page="' + (this.page + 1) + '"' + (this.page >= pages ? ' disabled' : '') + '>التالي</button></span></div>';
  }
  openRow(tr) { const row = this.rows.find(r => String(r[this.o.rowKey]) === tr.dataset.id); if (row && this.o.onRowClick) this.o.onRowClick(row); }
  onClick(e) {
    const s = e.target.closest('[data-sort]');
    if (s) { const k = s.dataset.sort; this.sort = { key: k, dir: this.sort.key === k ? -this.sort.dir : 1 }; return this.apply(); }
    const p = e.target.closest('[data-page]');
    if (p) { this.page = Number(p.dataset.page); return this.render(); }
    if (e.target.closest('button, a')) return;
    const tr = e.target.closest('tr[data-id]'); if (tr) this.openRow(tr);
  }
}
