# عقد الربط بين الواجهات الثلاث (بدون دمج المشاريع)

المشاريع الثلاثة مستقلة: `progiweb` (المستخدم) و`admin-app` (المدير) و`agency-app` (الوكالات).
تتشارك البيانات عبر مفاتيح `localStorage` فقط (تعمل لأنها تُخدَّم من نفس الجذر).

| المفتاح | من يكتبه | من يقرؤه | المحتوى |
|---|---|---|---|
| `transport-user` | الدخول (progiweb) | progiweb, admin-app | المستخدم الحالي |
| `transport-admin-session` | الدخول الموحّد | admin-app | جلسة المدير |
| `transport-agency-session` | الدخول الموحّد | agency-app | جلسة الوكالة `{email,name,agencyId}` |
| `transport-access` | الدخول الموحّد | الدخول الموحّد | كلمات مرور الحسابات المميزة (مجزّأة) |
| `transport-agencies` | admin-app | progiweb, agency-app | الوكالات وحالتها؛ غير `approved` تختفي رحلاتها |
| `transport-trip-rules` | agency-app | progiweb, admin-app (يحوّلها لرحلات 14 يوماً) | جداول الرحلات `{id,agencyId,operator,type,from,to,depart,price,seats,days[],active,className,validFrom,validUntil}` |
| `transport-trip-blocks` | agency-app وadmin-app (عند إلغاء المدير) | progiweb, admin-app | رحلات ملغاة بتاريخ `{date,from,to,id}` |
| `transport-bookings` | progiweb (وagency-app تُلغي) | progiweb, agency-app, admin-app | الحجوزات؛ المقاعد غير الملغاة تُحتسب محجوزة |
| `transport-banned` | admin-app | progiweb | بريدات المستخدمين المحظورين |

معرّفات المدن (`alger`, `oran`...) هي نفسها في progiweb وagency-app.

ملاحظة: صفحات admin-app تحمّل `../../progiweb/data.js` (المدن والمشغّلون) بدل نسخه.

## مفاتيح إضافية (الجولة الأخيرة)

| المفتاح | يكتبه | يقرؤه |
|---|---|---|
| `transport-user-complaints` | المستخدم (صفحة المساعدة) + الأدمن (الردود/الحالة عبر `syncComplaints`) | المستخدم، الأدمن |
| `transport-agency-accounts` | الأدمن (إنشاء/حذف حساب شركة) + الشركة (تغيير كلمة المرور) | `access.js` |
| `transport-station-session` | `access.js` عند دخول موظف المحطة | station-app |
| `transport-settings` | الأدمن (`payments`، `serviceFee`) | المستخدم (صفحة الدفع) |

حقول جديدة في الحجز: `payment` (cash/cib/edahabia)، `paymentStatus` (paid/unpaid)، `cardLast4`، `paidAt`، `boardedAt`، `boardedBy`.
QR التذكرة: `TARIQI:<المرجع>` — تقرأه station-app.
