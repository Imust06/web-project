/* ===== إعدادات الدخول الموحّد: الملف الوحيد الذي تعدّله لإضافة حسابات أو تغيير المسارات ===== */
/*
  فكرة الربط:
  - صفحة الدخول الوحيدة هي واجهة المستخدم: progiweb/login/index.html
  - أي بريد غير مذكور هنا يُعامل كمستخدم عادي ويدخل واجهة المستخدم.
  - بريد المدير وبريدات الوكالات المذكورة هنا هي «حسابات مميزة»: كل واحد يُوجَّه لواجهته.
*/
window.ACCESS_CONFIG = {

  /* بريد المدير الوحيد: يمكن تفعيل حساب واحد فقط بهذا البريد، ولا يمكن لأي بريد آخر أن يصير مديراً */
  admin: {
    email: 'admin@tariqi.dz',
    name: 'مدير المنصة'
  },

  /* بريدات شركات النقل: نضيف كل بريد جديد هنا بنفس الصيغة (agencyId هو رقم الوكالة في لوحة المدير) */
  agencies: [
    { email: 'atlas@agences.tariqi.dz',  name: 'حافلات الأطلس',        agencyId: 'a4' },
    { email: 'nejma@agences.tariqi.dz',  name: 'شركة النجمة للنقل',    agencyId: 'a5' },
    { email: 'wifaq@agences.tariqi.dz',  name: 'وفاق الأجرة الجماعية', agencyId: 'a8' }
  ],

  /* حسابات المحطات (موظفو التحقق من التذاكر): city هو معرّف مدينة المحطة كما في واجهة المستخدم */
  stations: [
    { email: 'gare.alger@stations.tariqi.dz', name: 'محطة الجزائر العاصمة', city: 'alger' },
    { email: 'gare.oran@stations.tariqi.dz',  name: 'محطة وهران',            city: 'oran' }
  ],

  /* وجهة كل نوع حساب بعد الدخول (مسارات نسبية إلى صفحة progiweb/login/index.html)
     الهيكل المتوقع:  tariqi/progiweb ، tariqi/admin-app ، tariqi/agency-app ، tariqi/access */
  routes: {
    user:   '../home/home.html',
    admin:  '../../admin-app/admin/dashboard.html',
    agency: '../../agency-app/dashboard.html',
    station: '../../station-app/scan.html'
  },

  /* مفاتيح التخزين: يجب أن تطابق ما تقرؤه كل واجهة */
  keys: {
    user:    'transport-user',            /* واجهة المستخدم */
    admin:   'transport-admin-session',   /* لوحة المدير (layout.js) */
    agency:  'transport-agency-session',  /* لوحة الوكالة */
    station: 'transport-station-session', /* واجهة المحطة */
    agencyAccounts: 'transport-agency-accounts', /* حسابات وكالات ينشئها المدير من لوحته */
    banned:  'transport-banned',          /* قائمة المحظورين التي تكتبها لوحة المدير */
    secrets: 'transport-access'           /* كلمات مرور الحسابات المميزة (مُشفّرة بالتجزئة) */
  }
};
