/* ===== هيكل لوحة الإدارة: حماية الجلسة، القائمة الجانبية، الشريط العلوي ===== */
const Layout = (function () {
  const SESSION_KEY = 'transport-admin-session';
  const NAV = [
    { t: 'عام', items: [['dashboard.html', 'نظرة عامة', 'home']] },
    { t: 'الإدارة', items: [['users.html', 'المستخدمون', 'users'], ['agencies.html', 'الوكالات', 'building'], ['trips.html', 'الرحلات', 'bus'], ['bookings.html', 'الحجوزات', 'ticket'], ['routes.html', 'المدن والمسارات', 'map']] },
    { t: 'الدعم والتحليل', items: [['complaints.html', 'الشكاوى والدعم', 'chat'], ['reports.html', 'التقارير', 'chart'], ['settings.html', 'الإعدادات', 'settings']] }
  ];
  const ROLES = { super: 'مدير عام', support: 'مشرف دعم', accountant: 'محاسب' };

  function getSession() { try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch (e) { return null; } }

  /* تشغيل الهيكل: يُرجع false ويحوّل لصفحة الدخول إن لم توجد جلسة */
  function init(activePage) {
    const session = getSession();
    if (!session) { location.replace('login.html'); return false; }
    DB.init();
    const pending = DB.get('agencies').filter(a => a.status === 'pending').length;
    const fresh = DB.get('complaints').filter(c => c.status === 'new').length;

    document.getElementById('sidebar').innerHTML =
      '<div class="brand"><span class="brand-mark">' + UI.icon('route') + '</span>طريقي</div><nav aria-label="القائمة الرئيسية">' +
      NAV.map(g => '<div class="nav-title">' + g.t + '</div>' + g.items.map(i =>
        '<a class="nav-link' + (i[0] === activePage ? ' active' : '') + '" href="' + i[0] + '"' + (i[0] === activePage ? ' aria-current="page"' : '') + '>' + UI.icon(i[2]) + i[1] + '</a>').join('')).join('') + '</nav>';

    document.getElementById('topbar').innerHTML =
      '<button type="button" class="icon-btn menu-btn" id="menu-btn" aria-label="فتح القائمة" aria-expanded="false">' + UI.icon('menu') + '</button>' +
      '<form class="topbar-search" id="global-search" role="search"><input type="search" placeholder="بحث عام: الرقم المرجعي للحجز…" aria-label="بحث عام"></form><span class="topbar-spacer"></span>' +
      UI.themeButton() +
      '<div class="menu-wrap"><button type="button" class="icon-btn" data-pop="pop-notif" aria-label="الإشعارات">' + UI.icon('bell') + (pending + fresh ? '<span class="dot">' + (pending + fresh) + '</span>' : '') + '</button>' +
      '<div class="popover hidden" id="pop-notif"><a href="agencies.html">وكالات بانتظار الموافقة: ' + pending + '</a><a href="complaints.html">شكاوى جديدة: ' + fresh + '</a></div></div>' +
      '<div class="menu-wrap"><button type="button" class="btn btn-outline" data-pop="pop-admin">' + UI.esc(session.name) + '</button>' +
      '<div class="popover hidden" id="pop-admin"><div class="muted" style="padding:6px 12px">' + (ROLES[session.role] || session.role) + ' (تجريبي)</div><button type="button" id="logout-btn">' + UI.icon('logout') + ' تسجيل الخروج</button></div></div>';

    UI.bindTheme();
    const sb = document.getElementById('sidebar'), mb = document.getElementById('menu-btn');
    mb.addEventListener('click', () => { const o = sb.classList.toggle('open'); mb.setAttribute('aria-expanded', o); });
    /* القوائم المنبثقة: إغلاق بالنقر خارجها أو بمفتاح Escape */
    document.addEventListener('click', e => {
      const t = e.target.closest('[data-pop]');
      document.querySelectorAll('.popover').forEach(p => { if (!t || p.id !== t.dataset.pop) p.classList.add('hidden'); });
      if (t) document.getElementById(t.dataset.pop).classList.toggle('hidden');
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { document.querySelectorAll('.popover').forEach(p => p.classList.add('hidden')); sb.classList.remove('open'); } });
    document.getElementById('global-search').addEventListener('submit', e => {
      e.preventDefault(); const v = e.target.querySelector('input').value.trim();
      if (v) location.href = 'bookings.html?q=' + encodeURIComponent(v);
    });
    document.getElementById('logout-btn').addEventListener('click', async () => {
      const r = await UI.confirm({ title: 'تسجيل الخروج', message: 'هل تريد إنهاء الجلسة التجريبية؟', confirmText: 'تسجيل الخروج' });
      if (r.ok) { try { await fetch('../../progiweb/api/management.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'logout'})}); } finally { localStorage.removeItem(SESSION_KEY); location.replace('login.html'); } }
    });
    return true;
  }
  return { init, getSession, ROLES };
})();
