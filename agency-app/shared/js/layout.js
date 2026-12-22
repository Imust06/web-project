/* ===== هيكل لوحة الوكالة: حماية الجلسة، القائمة الجانبية، الشريط العلوي ===== */
const Layout = (function () {
  const NAV = [
    ['dashboard.html', 'نظرة عامة', 'home'],
    ['trips.html', 'الجداول والرحلات', 'bus'],
    ['bookings.html', 'الحجوزات', 'ticket'],
    ['profile.html', 'ملف الوكالة', 'building']
  ];

  /* يُرجع false ويحوّل لصفحة الدخول الموحّدة إن لم توجد جلسة وكالة */
  async function init(activePage) {
    if (!Store.session()) { location.replace(Store.LOGIN_URL); return false; }
    try { await Store.sync(); } catch (e) { console.warn(e); }
    const ag = Store.agency();

    document.getElementById('sidebar').innerHTML =
      '<div class="brand"><span class="brand-mark">' + UI.icon('route') + '</span>طريقي <small class="muted">للوكالات</small></div><nav aria-label="القائمة الرئيسية">' +
      NAV.map(i => '<a class="nav-link' + (i[0] === activePage ? ' active' : '') + '" href="' + i[0] + '"' + (i[0] === activePage ? ' aria-current="page"' : '') + '>' + UI.icon(i[2]) + i[1] + '</a>').join('') + '</nav>';

    document.getElementById('topbar').innerHTML =
      '<button type="button" class="icon-btn menu-btn" id="menu-btn" aria-label="فتح القائمة" aria-expanded="false">' + UI.icon('menu') + '</button>' +
      '<strong class="topbar-title">' + UI.esc(ag.name) + '</strong><span class="topbar-spacer"></span>' + UI.themeButton() +
      '<div class="menu-wrap"><button type="button" class="btn btn-outline" data-pop="pop-ag">' + UI.esc(ag.name) + '</button>' +
      '<div class="popover hidden" id="pop-ag"><div class="muted" style="padding:6px 12px" dir="ltr">' + UI.esc(ag.email) + '</div>' +
      '<button type="button" id="logout-btn">' + UI.icon('logout') + ' تسجيل الخروج</button></div></div>';

    UI.bindTheme();
    const sb = document.getElementById('sidebar'), mb = document.getElementById('menu-btn');
    mb.addEventListener('click', () => { const o = sb.classList.toggle('open'); mb.setAttribute('aria-expanded', o); });
    document.addEventListener('click', e => {
      const t = e.target.closest('[data-pop]');
      document.querySelectorAll('.popover').forEach(p => { if (!t || p.id !== t.dataset.pop) p.classList.add('hidden'); });
      if (t) document.getElementById(t.dataset.pop).classList.toggle('hidden');
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { document.querySelectorAll('.popover').forEach(p => p.classList.add('hidden')); sb.classList.remove('open'); } });
    document.getElementById('logout-btn').addEventListener('click', async () => {
      const r = await UI.confirm({ title: 'تسجيل الخروج', message: 'هل تريد إنهاء الجلسة؟', confirmText: 'تسجيل الخروج' });
      if (r.ok) Store.logout();
    });

    /* تنبيه إن كانت الوكالة غير معتمدة من الإدارة */
    if (ag.status !== 'approved') {
      const page = document.getElementById('page');
      const b = document.createElement('div'); b.className = 'notice notice--warn'; b.setAttribute('role', 'alert');
      b.textContent = 'حالة وكالتك: ' + UI.statusLabel('agency', ag.status) + '. لا تظهر رحلاتك للمسافرين حتى تُعتمد من إدارة المنصة.';
      page.insertBefore(b, page.firstChild);
    }
    return true;
  }
  return { init };
})();


