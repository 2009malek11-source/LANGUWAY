# ربط المواقع الخمسة بمشروع Supabase الموحّد `languway`
URL: https://vswynduzyaepnapyflfm.supabase.co — المفتاح العام (publishable) فقط في المتصفح؛ لا service_role ولا Client Secret.

| الموقع | site_id | الحساب | ما يستخدمه من المشروع |
|---|---|---|---|
| MAIN | main | نعم (LANGUWAY ID) | الدخول، الملف، لوحة الإدارة، إحصاءات مجهولة |
| ENGLISH | english | نعم | الدخول + تقدم خاص بالموقع + شهادات + إحصاءات |
| GERMAN | german | نعم | نفسه |
| SPANISH | spanish | نعم | نفسه |
| TRANSLATE | translate | **لا — بلا حساب** | إحصاءات وأخطاء مجهولة فقط (central_log / central_log_error)، تظهر في لوحة الإدارة. لا تقدّم ولا شهادات ولا دخول |

المخطط يفرض ذلك: `lw_site_ok` يشمل translate، و`lw_learn_site_ok` لا يشمله، فلا يمكن حفظ تقدّم باسمه.
هو مدرج في قائمة المواقع داخل `lw-config.js` وفي مبدّل المشاريع في لوحة الإدارة.

## إعدادات Authentication (لوحة Supabase، يدوياً)
- Site URL: رابط MAIN الرسمي (بعد قرارك).
- Redirect URLs: auth.html و account.html لكل موقع يسجّل الدخول (main، english، german، spanish). translate لا يحتاج رابط إعادة توجيه لأنه بلا دخول؛ يُضاف فقط إن قررت لاحقاً إضافة حسابات له.
- Providers → Google: أدخل Client ID/Secret هنا فقط. Manual linking: مفعّل.
