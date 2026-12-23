/* ===== المنطق المشترك للواجهة: أيقونات، تنسيق، تنبيهات، تأكيد، نافذة جانبية ===== */
(function () {
  const P = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/>',
    eye: '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M17.9 17.9A10.9 10.9 0 0112 19C5 19 1 12 1 12a18 18 0 015.1-5.9M9.9 4.2A10.7 10.7 0 0112 4c7 0 11 8 11 8a18 18 0 01-2.2 3.2M1 1l22 22"/>',
    bell: '<path d="M18 8a6 6 0 00-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 01-3.4 0"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    home: '<path d="M3 11l9-8 9 8v10a1 1 0 01-1 1h-5v-7H9v7H4a1 1 0 01-1-1z"/>',
    users: '<path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8"/>',
    building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01"/>',
    bus: '<rect x="3" y="3" width="18" height="15" rx="2"/><path d="M3 11h18M7 18v3M17 18v3M7 15h.01M17 15h.01"/>',
    ticket: '<path d="M2 9V6a1 1 0 011-1h18a1 1 0 011 1v3a3 3 0 000 6v3a1 1 0 01-1 1H3a1 1 0 01-1-1v-3a3 3 0 000-6z"/>',
    map: '<path d="M1 6v16l7-4 8 4 7-4V2l-7 4-8-4z"/><path d="M8 2v16M16 6v16"/>',
    chat: '<path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>',
    chart: '<path d="M18 20V10M12 20V4M6 20v-6"/>',
    settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    logout: '<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 6l-10 7L2 6"/>',
    lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/>',
    close: '<path d="M18 6L6 18M6 6l12 12"/>',
    route: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 000-7h-11a3.5 3.5 0 010-7H15"/><circle cx="18" cy="5" r="3"/>'
  };
  const icon = (n, cls) => '<svg class="icon ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (P[n] || '') + '</svg>';

  /* حالات العرض: [النص، لون الشارة] */
  const STATUS = {
    user: { active: ['نشط', 'green'], banned: ['محظور', 'red'] },
    agency: { pending: ['بانتظار الموافقة', 'amber'], approved: ['معتمدة', 'green'], suspended: ['موقوفة', 'gray'], rejected: ['مرفوضة', 'red'] },
    trip: { scheduled: ['مجدولة', 'teal'], ongoing: ['قيد التنفيذ', 'amber'], completed: ['منتهية', 'green'], cancelled: ['ملغاة', 'red'] },
    booking: { confirmed: ['مؤكد', 'green'], pending: ['قيد التأكيد', 'amber'], completed: ['مكتمل', 'gray'], cancelled: ['ملغى', 'red'] },
    complaint: { new: ['جديدة', 'red'], progress: ['قيد المعالجة', 'amber'], resolved: ['محلولة', 'green'] }
  };
  const badge = (group, s) => { const x = (STATUS[group] || {})[s] || [s, 'gray']; return '<span class="badge badge-' + x[1] + '">' + x[0] + '</span>'; };
  const statusLabel = (group, s) => ((STATUS[group] || {})[s] || [s])[0];

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => Number(n).toLocaleString('en-US');
  const money = n => num(n) + ' د.ج';
  const date = iso => new Date(iso).toLocaleDateString('ar-DZ-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
  const dateTime = iso => date(iso) + ' - ' + new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

  /* ===== الوضع الداكن ===== */
  function toggleTheme() {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('transport-theme', next); } catch (e) {}
  }
  const themeButton = () => '<button type="button" class="icon-btn" data-theme-toggle aria-label="تبديل الوضع الفاتح/الداكن">' + icon('moon', 'icon-moon') + icon('sun', 'icon-sun') + '</button>';
  function bindTheme() { document.querySelectorAll('[data-theme-toggle]').forEach(b => b.addEventListener('click', toggleTheme)); }

  /* ===== التنبيهات المنبثقة ===== */
  function toast(msg, type) {
    let root = document.getElementById('toast-root');
    if (!root) { root = document.createElement('div'); root.id = 'toast-root'; root.className = 'toast-root'; root.setAttribute('aria-live', 'polite'); document.body.appendChild(root); }
    const t = document.createElement('div'); t.className = 'toast ' + (type || ''); t.textContent = msg; root.appendChild(t);
    setTimeout(() => t.remove(), 4000);
  }

  /* ===== نافذة التأكيد: تُرجع {ok, reason} ===== */
  function confirmBox(o) {
    return new Promise(resolve => {
      const ov = document.createElement('div'); ov.className = 'overlay';
      ov.innerHTML = '<div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="cf-title"><h3 id="cf-title">' + esc(o.title) + '</h3><p class="muted">' + esc(o.message || '') + '</p>' +
        (o.reasonLabel ? '<div class="field"><label for="cf-reason">' + esc(o.reasonLabel) + '</label><textarea id="cf-reason" rows="3"></textarea><p class="field-error" id="cf-err"></p></div>' : '') +
        '<div class="modal-actions"><button type="button" class="btn btn-outline" data-x="no">تراجع</button><button type="button" class="btn ' + (o.danger ? 'btn-danger' : '') + '" data-x="yes">' + esc(o.confirmText || 'تأكيد') + '</button></div></div>';
      document.body.appendChild(ov);
      const prev = document.activeElement;
      const done = (ok, reason) => { document.removeEventListener('keydown', onKey); ov.remove(); if (prev && prev.focus) prev.focus(); resolve({ ok, reason }); };
      const onKey = e => { if (e.key === 'Escape') done(false); };
      document.addEventListener('keydown', onKey);
      ov.addEventListener('click', e => {
        if (e.target === ov) return done(false);
        const x = e.target.closest('[data-x]'); if (!x) return;
        if (x.dataset.x === 'no') return done(false);
        const r = ov.querySelector('#cf-reason');
        if (r && !r.value.trim()) { r.setAttribute('aria-invalid', 'true'); ov.querySelector('#cf-err').textContent = 'السبب إلزامي، اكتبه قبل المتابعة.'; return r.focus(); }
        done(true, r ? r.value.trim() : '');
      });
      ov.querySelector('[data-x="no"]').focus();
    });
  }

  /* ===== النافذة الجانبية للتفاصيل ===== */
  const drawer = {
    el: null, prev: null,
    open(title, html) {
      this.close();
      const ov = document.createElement('div'); ov.className = 'overlay drawer-overlay';
      ov.innerHTML = '<aside class="drawer" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="drawer-head"><h2>' + esc(title) + '</h2><button type="button" class="icon-btn" data-close aria-label="إغلاق">' + icon('close') + '</button></div><div class="drawer-body">' + html + '</div></aside>';
      document.body.appendChild(ov); this.el = ov; this.prev = document.activeElement;
      ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-close]')) this.close(); });
      this.onKey = e => { if (e.key === 'Escape') this.close(); };
      document.addEventListener('keydown', this.onKey);
      ov.querySelector('[data-close]').focus();
      return ov.querySelector('.drawer-body');
    },
    close() {
      if (!this.el) return;
      document.removeEventListener('keydown', this.onKey); this.el.remove(); this.el = null;
      if (this.prev && this.prev.focus) this.prev.focus();
    }
  };

  window.UI = { icon, badge, statusLabel, STATUS, esc, num, money, date, dateTime, toggleTheme, themeButton, bindTheme, toast, confirm: confirmBox, drawer };
})();
