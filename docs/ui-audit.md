# UI layout audit (hx/, `?ui=new`)

Branch `claude/project-thread-0iv54z`, started from `claude/project-thread-dluql1`. Not merged into main; needs Ahmed's approval.

## How to continue
- `cd tests && node ui-audit.js --batch 2` (360x800). Options: `--size 768x1024`, `--size 411x771 --text 130` (his real phone), `--only id,id`, `--dark`, `--en`, `--list`. Prints faults only; screenshots (`id.png`, `id-end.png` at full scroll) and the log are in `/tmp/hadro-audit/<size>/`.
- Openers and seed data for each screen are in `SCREENS` in that file. The top-bar course name is skipped on purpose (it is cut there and shown in full on the page).
- All layout fixes are at the end of `hx/hx.css`, under «ضبط التخطيط المشترك». Tokens: multiples of 4, gaps 8/12/16, touch 44.
- At most 2 visual rounds per batch, then stop and wait for «كمّل».

## Status
- [x] Step 1: inventory, script, shared fixes
- [x] Batch 1: student
- [x] Batch 2: lecturer / TA
- [x] Batch 3: admin, login, settings, postgraduate
- [x] Finish: dark and English check, cache number `b458` / `hadro-v264`, trial copy. See the end of «Finish» for the test results
- [ ] Merge into main: waits for Ahmed

## Shared fixes done
- Header: one height on every phone screen (60px; 67px at Android text 130%), buttons in the same place (was 60 to 68).
- Bottom bar: the centre button is raised above the bar ON PURPOSE (Ahmed, 2026-12-24); do not move it inside. Pages keep enough space at the end of the scroll so it covers nothing there.
- Windows (`.sht`): 44px close, eye and link buttons, one title style, 16px sides, real divider line.
- Lecture row (`.hxu-r` with a time): the state badge goes under the name when narrow, so no empty block.

## Batch 1 done
- Task window: the dates box had collapsed to zero height and its text sat on the details. Every part now keeps its height, with 16px between parts.
- Petition form: rebuilt like the appeal form (rows, full-width upload, two buttons).
- Notices: one count per filter, unread count under a stronger title.
- Task, absence and marks cards: name and badge on the first row, details below at full width.
- Camera, attendance card, account set-up, timetable day chips, check-in result (course name no longer cut).

## Left from batch 1
- A notice about a course with a very long name takes 4 lines; the script lists it (`s-notif`). Left as is: the name is shown in full.
- The desktop side bar cuts a long student name; the full name is in Settings.
- Appeal steps use ١ ٢ ٣ while the rest of the app uses 1 2 3 (text, not layout).
- The petition window also offers "لم تُرصد درجتي؟ قدّم تظلمًا" above the form (existing behaviour).

- Tests run for this batch: hx-stu, hx-shell, hx-layout, hx-buttons (114). 3 failed at first, fixed and re-run alone: two from the account set-up buttons at 320px, one that already failed every Thursday (test data had no Friday).
- The "360x800 with 130% text" condition is checked at 411x771: clean apart from the same long notice.

## Batch 3 done
- Accounts: one card for every account, "إجراءات" in one place; the add form opens from «إضافة حساب» and closes after saving or with «إلغاء».
- Admin tabs look and scroll like the course tabs, at the top on phones. Header buttons are full width. Research fields are full width.
- Settings: the course badge sits below the name. Phone grading page: 16px of real sideways scroll removed.
- Sign-in: "نسيت كلمة السر؟" no longer covers the field, account types on one line, full-width sign-up button, readable legal footer.
- Merged main (PR 102). Merging two groups' assignments has a new-look window: `HXT.merge` in `hx/tasks.js`, tests in `tests/hx-merge.test.js`.

## Finish
- Dark: the count on a selected tab was invisible. English: the notices window opened off screen, and some strings were not translated.
- Full suite once: 13 of 554 tests failed at first. One real fault: opening the department page on a phone flashed the hidden assignments page for 160ms (`hx/ui.js`, the page fade now skips `[data-kept]`). One test looked at that hidden page too and was corrected (`hx-grade`). The rest failed only under load and pass alone.
- Left: at 360px in English "My timetable" and "Department management" are cut with an ellipsis; the postgraduate lists have cards of uneven height on wide screens; the long Google button on the reset page takes two lines.
- Not tested: Safari, a real phone, screen readers.
- Trial copy keeps its own `config.js`, `mock.js`, `demo.js`, and three extra lines at the top of `hd-2.css` that hide scrollbars.

## Batch 2 done
- Lecture sheet: title and course on their own lines, the two buttons below in equal halves.
- Course report: alert card is 2 + 3 equal buttons, first and last chart bars have room, numbers sit under their labels, "لم يطّلع منهم 2".
- Assignments: sort (work first, name, date, newest, oldest, group) and group filter are back, in the course and in "all assignments". They were in the old screen and missing in the new one. Sort shows with 2 or more tasks, the group filter when a task belongs to a group. No server change.
- Assignments: one "تكليف جديد" button, no tab box inside a box, no single leftover button.
- Grading: grade written once, steps next to each other, arrows aligned, rounded corners stay while scrolling, voice grading header on a grid.
- Notifications: one count, stronger title, the list no longer runs under the hint.
- Form, requests, register, student page, viewer: names shown in full, 44px buttons.

## Left from batch 2
- Remaining lines printed by the script were looked at: line boxes that touch without the words touching, and very long course names on 2 or 3 lines (shown in full on purpose).
- 768: "تصدير/عرض الكل" links beside very long titles can take two lines.
- Report alert card after sending: checked in the trial copy, the card goes away and the tab count clears (its demo data used not to record the notice).

- Tests run for this batch: 17 hx files (388 tests). 5 failed at first; 2 were a real sideways scroll on the grading page (fixed), 3 expected no select on the tasks page (test updated for the sort and group lists). All pass now.
- Done in batch 3, from Ahmed's screenshots: admin accounts (two cards built differently, "..." out of line, the add form repeats the "إضافة حساب" button).

## Screens

### Batch 1
- `s-home` طالب • الرئيسية: محاضرة مفتوحة
- `s-home-idle` طالب • الرئيسية: لا محاضرة الآن
- `s-home-done` طالب • الرئيسية: سُجّل حضوره
- `s-home-wait` طالب • الرئيسية: ينتظر الموافقة
- `s-home-warn` طالب • الرئيسية: إنذار لم يُقرأ
- `s-home-empty` طالب • الرئيسية: لا مواد
- `s-abs` طالب • الغياب
- `s-abs-empty` طالب • الغياب: فارغ
- `s-tasks` طالب • التكليفات
- `s-tasks-mix` طالب • التكليفات: مرفوض وفائت وطلبات
- `s-tasks-empty` طالب • التكليفات: فارغ
- `s-grades` طالب • الدرجات
- `s-grades-empty` طالب • الدرجات: فارغ
- `s-tt` طالب • الجدول
- `s-tt-empty` طالب • الجدول: غير منشور
- `s-submit` طالب • نافذة تسليم تكليف
- `s-task-marked` طالب • نافذة تكليف مُصحَّح
- `s-appeal` طالب • نموذج التظلم
- `s-petition` طالب • نموذج الالتماس
- `s-qr` طالب • بطاقة الحضور QR
- `s-scan` طالب • الكاميرا
- `s-res-ok` طالب • نتيجة: تم التسجيل
- `s-res-pending` طالب • نتيجة: ينتظر المحاضر
- `s-res-no` طالب • نتيجة: كود خاطئ
- `s-notif` طالب • الإشعارات
- `s-notif-empty` طالب • الإشعارات: فارغ
- `s-acct` طالب • قائمة الحساب
- `s-set` طالب • الإعدادات
- `s-pw` طالب • تغيير كلمة السر

### Batch 2
- `l-home` محاضر • الرئيسية
- `l-home-ta` معيد • الرئيسية
- `l-home-empty` محاضر • الرئيسية: لا مواد
- `l-tasks` محاضر • التكليفات
- `l-courses` محاضر • المواد
- `l-courses-empty` محاضر • المواد: فارغ
- `l-tt` محاضر • الجدول
- `l-warn` محاضر • الإنذارات
- `l-warn-stu` محاضر • نافذة إنذار طالب
- `l-report` محاضر • تقرير المادة
- `l-reqs` محاضر • الطلبات: تظلمات
- `l-reqs-pt` محاضر • الطلبات: التماسات
- `l-reqs-empty` محاضر • الطلبات: فارغة
- `l-newc` محاضر • مادة جديدة
- `l-live-start` محاضر • بدء محاضرة
- `l-live` محاضر • محاضرة جارية
- `l-proj` محاضر • البروجكتور
- `l-over` مادة • نظرة عامة
- `l-students` مادة • الطلاب
- `l-students-empty` مادة • الطلاب: فارغ
- `l-student` مادة • نافذة طالب
- `l-ctasks` مادة • التكليفات
- `l-ctasks-empty` مادة • التكليفات: فارغ
- `l-tools` مادة • الكشوف والأدوات
- `l-reg` مادة • سجل المحاضرات
- `l-lecture` مادة • نافذة محاضرة
- `l-lecs` مادة • إدارة المحاضرات
- `l-team` مادة • الفريق
- `l-form` محاضر • تكليف جديد
- `l-task` محاضر • صفحة تكليف
- `l-viewer` محاضر • رصد الدرجات
- `l-voice` محاضر • الرصد بالصوت
- `l-sheet` محاضر • كشف الدرجات
- `l-notif` محاضر • الإشعارات
- `l-acct` محاضر • قائمة الحساب

### Batch 3
- `a-home` مسؤول • الرئيسية
- `a-requests` مسؤول • القسم: الطلبات
- `a-inbox` مسؤول • القسم: الرسائل
- `a-staff` مسؤول • القسم: الحسابات
- `a-courses` مسؤول • القسم: المواد
- `a-report` مسؤول • القسم: الإنذارات
- `a-log` مسؤول • القسم: السجل
- `a-research` مسؤول • القسم: البحث العلمي
- `a-set` الإعدادات (هيئة التدريس)
- `g-choose` الدخول • من أنت؟
- `g-login` الدخول • طالب
- `g-reg` الدخول • تسجيل طالب
- `g-reset` الدخول • نسيت كلمة السر
- `g-finger` الدخول • تفعيل البصمة
- `g-staff` الدخول • هيئة التدريس
- `g-pg` الدخول • دراسات عليا
- `p-reg` دراسات عليا • التسجيل
- `p-mine` دراسات عليا • موادي
- `p-law` دراسات عليا • اللائحة
- `o-offer` مكتب الدراسات العليا • المطروح
- `o-students` مكتب الدراسات العليا • الطلاب
- `o-limits` مكتب الدراسات العليا • الحدود
- `o-sheets` مكتب الدراسات العليا • الكشوف

## Faults waiting (360x800, after the shared fixes)

### Batch 2
```
l-lecture,l-task,l-viewer,l-voice | ellipsis small «تصميمات العمارة الداخلية 5 المتقدم»
l-lecture,l-task,l-viewer,l-voice | text off screen «تصميمات العمارة الداخلية 5 المتقدم»
l-lecture,l-task,l-viewer,l-voice | off screen bdi «تصميمات العمارة الداخلية 5 ا»
l-reqs,l-reqs-pt,l-reqs-empty | squeezed 2 lines in 160/360 .hxr-h «التظلمات والالتماسات»
l-task,l-viewer,l-voice | ellipsis small «• من 20»
l-task,l-viewer,l-voice | text off screen «• من 20»
l-task,l-viewer,l-voice | touch 240x40 #tkQ «ابحث بالاسم أو الكود»
l-task,l-viewer,l-voice | touch 34x34 .btn.sm «ابحث بالصوت»
l-viewer,l-voice | touch 105x32 button «ملف الطالب: سلمى خالد حسن»
l-viewer,l-voice | touch 93x32 button «ملف الطالب: عمر طارق فؤاد»
l-viewer,l-voice | touch 97x32 button «ملف الطالب: محمد أحمد علي»
l-viewer,l-voice | touch 96x32 button «ملف الطالب: مريم عمرو سيد»
l-viewer,l-voice | touch 105x32 button «ملف الطالب: نور الهدى سامي»
l-viewer,l-voice | touch 140x32 button «ملف الطالب: يوسف محمود إبراه»
l-viewer,l-voice | touch 115x32 button «ملف الطالب: أحمد سعيد رمضان»
l-viewer,l-voice | touch 125x32 button «ملف الطالب: خالد عبد الرحمن »
l-viewer,l-voice | touch 85x32 button «ملف الطالب: ريم وائل عادل»
l-viewer,l-voice | touch 99x32 button «ملف الطالب: زياد حسام الدين»
l-viewer,l-voice | touch 115x32 button «ملف الطالب: فاطمة يحيى زكريا»
l-viewer,l-voice | touch 122x32 button «ملف الطالب: هبة مصطفى كمال»
l-tasks | text taller than small «تصميمات العمارة الداخلية 5 المتقدم»
l-tasks | clamped small «تصميمات العمارة الداخلية 5 المتقدم»
l-tasks | words overlap «تصميمات العمارة الداخلية 5 المتقدم» / «مشروع الواجهة الداخلية»
l-tasks | words overlap «تصميمات العمارة الداخلية 5 المتقدم» / «لوحات التصميم المجمّعة»
l-tasks | words overlap «تصميمات العمارة الداخلية 5 المتقدم» / «بحث الخامات والإضاءة»
l-tt | text outside button «خميس»
l-tt | touch 40x44 button «السبت»
l-tt | touch 40x44 button «الأحد»
l-tt | touch 40x44 button «الاثنين»
l-tt | touch 40x44 button «الثلاثاء»
l-tt | touch 40x44 button «الأربعاء»
l-tt | touch 40x44 button «الخميس»
l-tt | touch 40x44 button «الجمعة»
l-live-start | text taller than span «تصميمات العمارة الداخلية 5 المتقدم»
l-live | words overlap «رمز الحضور المتجدد» / «749 - 821»
l-proj | text taller than p «مريم عمرو سيد»
l-proj | text taller than p «(06:21 ص)»
l-proj | text taller than p «يوسف محمود إبراهيم»
l-proj | text taller than p «(06:20 ص)»
l-proj | text taller than p «سلمى خالد حسن»
l-proj | text taller than p «محمد أحمد علي»
l-proj | text taller than p «(06:19 ص)»
l-proj | words overlap «الحاضرون الآن» / «5»
l-proj | touch 39x44 button «EN»
l-proj | touch 28x44 button «ليموني»
l-proj | touch 28x44 button «أزرق»
l-proj | touch 28x44 button «برتقالي»
l-proj | touch 28x44 button «أخضر»
l-ctasks | squeezed 2 lines in 152/314 .ts-r.mt-r «تُحجز له 20% ثابتة من الأعمال الفص»
l-ctasks | touch 82x38 .btn.sm «حدِّده»
l-ctasks | gaps -96/60 in .rg-ha.no-print > #tkReqs
l-ctasks-empty | uneven edges in .rg-ha.no-print > #tkNew
l-reg | label breaks .nu-b «إدارة المحاضرات»
l-reg | touch 48x38 .btn.sm «ابحث بالصوت»
l-lecture | ellipsis small «• الأحد، 20 ديسمبر • الدفعة كاملة»
l-lecture | text off screen «• الأحد، 20 ديسمبر • الدفعة كاملة»
l-lecture | words overlap «كشف المحاضرة 3» / «أعد فتحها»
l-lecture | words overlap «تصميمات العمارة الداخلية 5 المتقدم» / «أعد فتحها»
l-lecture | words overlap «تصميمات العمارة الداخلية 5 المتقدم» / «تعديل»
l-team | text touches frame .card.pad0 > .tm-more
l-team | text touches frame .card.pad0 > .tm-empty
l-form | text taller than span «• الدفعة كاملة (12 طالبًا)»
l-form | clamped span «• الدفعة كاملة (12 طالبًا)»
l-form | text taller than span «31 ديسمبر • 11:59 م»
l-form | gaps 448/12 in .hxf-c.hxf-g > .hxf-f.fw1
l-viewer | ellipsis h1 «سلمى خالد حسن»
l-viewer | touch 36x42 #grG «الدرجة من 20»
l-viewer | touch 316x32 #grR «الدرجة بالسحب»
l-viewer | gaps across 4/164 in .hxg-top > #grClose
l-voice | squeezed 2 lines in 99/342 header «الرصد بالصوت»
```

### Batch 3
```
o-offer,o-students,o-limits,o-sheets | text taller than .hsel-v «الفصل الدراسي الأول 2026/2027»
g-staff,g-pg | touch 145x26 .linkish «عن البرنامج وحقوق الملكية»
a-staff | touch 40x44 .btn.sm «إجراءات»
a-courses | search hint cut: needs 150 has 144
a-research | touch 202x24 #rsDec «»
a-research | touch 83x24 input «»
g-login | overlap #pass «» on #rsOpen «نسيت كلمة السر؟»
g-reset | label breaks .btn.block «تأكيد بحساب Google الذي سلّمت منه »
g-pg | words overlap «ليس لك حساب بعد؟» / «Hadro»
g-pg | words overlap «ليس لك حساب بعد؟» / «· نظام إدارة الحضور»
g-pg | words overlap «أنشئ حسابك» / «· نظام إدارة الحضور»
g-pg | overlap #aPass «» on #aForgot «نسيت كلمة السر؟»
```

## دمج تحديثات main (2026-12-24، بعد الظهر)
- PR 103 و104 داخل الفرع. تواريخ كل مجموعة بعد الدمج تظهر في الشكل الجديد في: نافذة الدمج، وصفحة التكليف، ونموذج التعديل (قسم لكل مجموعة)، والتمديد 48 ساعة (يُختار لمن)، وقائمة التكليفات، و«اليوم»، وطلبات الطلبة (الموعد هو موعد مجموعة الطالب).
- كارت «ابحث عن ملفك» عند الطالب، ووقت التسليم بالثواني، ووقت الرفع من Google في نافذة الالتماس.
- الاختبارات: tests/hx-terms.test.js، والجديد في tests/upload-recovery.test.js.
- PR 107 داخل الفرع: الرد على تظلم تكليف مقسّم بخانة لكل مشروع فرعي ومجموع محسوب للعرض فقط، في نافذة القبول وفي نافذة المرفق (`hx/reqs.js`)، والقرار يُرسل `p_parts`. الاختبار: tests/hx-appeal-parts.test.js.
- قائمة التكليفات شكلها واحد في «التكليفات» وداخل المادة (`goRow` و`tabsRow` و`smart` في hx/tasks.js). عدّ الرصد اليدوي يشمل من له درجة ثم نُقل إلى مجموعة أخرى، فلا يظهر «7 من 6».
- التقرير والإنذارات بشكل واحد (`cards` و`strip` و`list` في hx/staff.js)، والكروت الأربعة تفتح قوائمها، ورسالة واتساب للطالب وللمجموعة، والرسم البياني على خط واحد في كل المقاسات.
- الحركة (hx/motion.js): دائرة اللمس، ونمو الأعمدة، واهتزاز خفيف. من يشغّلها من «الإعدادات» تعمل ولو أوقفها جهازه.
- مقارنة أزرار النسخة الحالية بالشكل الجديد في شاشات المادة والتكليف والطالب: لم يبق إجراء ناقص؛ الفرق الوحيد ألوان الواجهة (4 بدل 8).

## التشغيل على الموقع الحي (2026-12-24، مساءً)
- اللوجو في الشريط العلوي والجانبي زر يرجع للصفحة الرئيسية (`HX.home` في hx/ui.js). شاشات الدخول تبقى كما هي.
- الشكل الافتراضي كلمة واحدة في أول كل صفحة: `<html … data-ui="old">` أو `"new"` في index.html وstaff.html وpg.html وpg-admin.html.
- الرجوع للشكل القديم: على جهاز واحد افتح الموقع بـ `?ui=old` (والعودة بـ `?ui=new`، والاختيار يُحفظ في `cm_ui`)؛ وللجميع اعكس (Revert) الطلب الصغير الذي غيّر `data-ui`.
- فحص التصدير: `LANG=C.UTF-8 node tests/exports-files.js <مجلد المكتبات> <مجلد الحفظ>` يضغط كل زر تصدير ويحفظ الملفات.
- 2026-12-24: الشكل الجديد هو الافتراضي (`data-ui="new"`). اختبارات `tests/hx-ui.test.js` تتأكد من الافتراضي ومن أن `?ui=old` يعمل في الصفحات الأربع.
- عطل على الهاتف صُلح: نافذة تُفتح من قائمة سفلية (تعديل، دمج، حذف، إعلان الدرجات، كل الكشوف) كانت تُغلق وحدها، لأن القائمة ترجع خطوتها في السجل بعد إغلاقها. الآن تأخذ النافذة خطوة القائمة (`mark` في hx/ui.js و`openSheets` في hd.js). الاختبار: tests/menu-dialog.test.js.
- رابط الالتماس في الشكل القديم يقبل `https:` فقط، مثل الجديد. الاختبار: tests/petition-link.test.js.
