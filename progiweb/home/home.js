// ===== سكربت الصفحة الرئيسية =====

document.addEventListener('DOMContentLoaded', function () {
  const host = document.getElementById('searchHost');
  App.renderSearchForm(host, { date: App.todayStr() }, 'sf');

  renderRecent();
  renderPopularRoutes();
  setupTypeButtons();

  // إخفاء دعوة إنشاء الحساب إن كان المستخدم مسجلاً
  if (App.getUser()) {
    const cta = document.getElementById('ctaSection');
    if (cta) cta.hidden = true;
  }
});

// عرض عمليات البحث الأخيرة تحت نموذج البحث
function renderRecent() {
  const list = App.getRecentSearches().filter(function (r) { return Data.cityById(r.from) && Data.cityById(r.to); });
  if (!list.length) return;

  const box = document.createElement('div');
  box.className = 'recent';
  box.innerHTML = '<span class="recent__label">عمليات بحثك الأخيرة:</span>' + list.map(function (r) {
    return '<button type="button" class="recent__chip" data-from="' + r.from + '" data-to="' + r.to + '">' +
      App.esc(App.cityName(r.from)) + App.icon('arrow', 16) + App.esc(App.cityName(r.to)) + '</button>';
  }).join('') + '<button type="button" class="recent__clear" id="clearRecent">مسح</button>';
  document.getElementById('searchHost').appendChild(box);

  box.addEventListener('click', function (e) {
    const chip = e.target.closest('.recent__chip');
    if (chip) {
      document.getElementById('sfFrom').value = chip.getAttribute('data-from');
      document.getElementById('sfTo').value = chip.getAttribute('data-to');
      document.getElementById('sfDate').focus();
    }
    if (e.target.closest('#clearRecent')) { App.clearRecentSearches(); box.remove(); }
  });
}

// قائمة الوجهات الشائعة
const POPULAR_ROUTES = [
  ['alger', 'oran'], ['alger', 'constantine'], ['alger', 'annaba'],
  ['oran', 'tlemcen'], ['setif', 'bejaia'], ['alger', 'ghardaia']
];

// عرض بطاقات الوجهات الشائعة مع أقل سعر تقريبي
function renderPopularRoutes() {
  const grid = document.getElementById('routeGrid');
  grid.innerHTML = POPULAR_ROUTES.map(function (r) {
    const types = Data.typesAvailable(r[0], r[1]);
    const km = Data.roadKm(Data.cityById(r[0]), Data.cityById(r[1]));
    return '<button type="button" class="route-card" data-from="' + r[0] + '" data-to="' + r[1] + '">' +
      '<span class="route-card__cities">' + App.esc(App.cityName(r[0])) + App.icon('arrow', 20) + App.esc(App.cityName(r[1])) + '</span>' +
      '<span class="route-card__meta"><span>حوالي ' + km + ' كم</span><span class="route-card__types">' +
        types.map(function (t) { return App.icon(Data.TYPES[t].icon, 18); }).join('') + '</span></span>' +
      '<span class="route-card__price"><small class="muted">ابتداءً من </small>' + App.price(Data.startingPrice(r[0], r[1])) + '</span>' +
    '</button>';
  }).join('');

  // عند اختيار وجهة نعبّئ النموذج ونمرّر الصفحة إليه
  grid.addEventListener('click', function (e) {
    const card = e.target.closest('.route-card');
    if (!card) return;
    document.getElementById('sfFrom').value = card.getAttribute('data-from');
    document.getElementById('sfTo').value = card.getAttribute('data-to');
    scrollToSearch();
    document.getElementById('sfDate').focus({ preventScroll: true });
  });
}

// أزرار أنواع النقل: تحديد النوع في النموذج
function setupTypeButtons() {
  document.querySelectorAll('[data-pick-type]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const radio = document.querySelector('input[name="sfType"][value="' + btn.getAttribute('data-pick-type') + '"]');
      if (radio) radio.checked = true;
      scrollToSearch();
      document.getElementById('sfFrom').focus({ preventScroll: true });
    });
  });
}

// تمرير الصفحة إلى بطاقة البحث
function scrollToSearch() {
  document.getElementById('searchHost').scrollIntoView({ behavior: 'smooth', block: 'center' });
}
