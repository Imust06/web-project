/* ===== هيكل واجهة المحطة: حماية الجلسة والقائمة ===== */
const Layout = (function () {
  const NAV = [['scan.html', 'التحقق من التذكرة', 'ticket'], ['departures.html', 'انطلاقات اليوم', 'bus']];
  function init(active) {
    if (!Store.session()) { location.replace(Store.LOGIN_URL); return false; }
    const me = Store.session();
    document.getElementById('sidebar').innerHTML =
      '<div class="brand"><span class="brand-mark">' + UI.icon('route') + '</span>طريقي <small class="muted">للمحطات</small></div><nav aria-label="القائمة الرئيسية">' +
      NAV.map(i => '<a class="nav-link' + (i[0] === active ? ' active' : '') + '" href="' + i[0] + '"' + (i[0] === active ? ' aria-current="page"' : '') + '>' + UI.icon(i[2]) + i[1] + '</a>').join('') + '</nav>';
    document.getElementById('topbar').innerHTML =
      '<button type="button" class="icon-btn menu-btn" id="menu-btn" aria-label="فتح القائمة" aria-expanded="false">' + UI.icon('menu') + '</button>' +
      '<strong class="topbar-title">' + UI.esc(me.name) + '</strong><span class="topbar-spacer"></span>' + UI.themeButton() +
      '<button type="button" class="btn btn-outline" id="logout-btn">' + UI.icon('logout') + ' خروج</button>';
    UI.bindTheme();
    const sb = document.getElementById('sidebar'), mb = document.getElementById('menu-btn');
    mb.addEventListener('click', () => { const o = sb.classList.toggle('open'); mb.setAttribute('aria-expanded', o); });
    document.getElementById('logout-btn').addEventListener('click', async () => {
      const r = await UI.confirm({ title: 'تسجيل الخروج', message: 'هل تريد إنهاء الجلسة؟', confirmText: 'خروج' });
      if (r.ok) Store.logout();
    });
    return true;
  }
  return { init };
})();
