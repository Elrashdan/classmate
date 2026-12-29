/*!
 * Hadro · © 2026 أحمد محمد راشد حامد (Ahmed Mohamed Rashed Hamed). جميع الحقوق محفوظة. All rights reserved.
 */
// حاضر يشرح التطبيق: جولة تضيء الأزرار الحقيقية على الشاشة، ودروس قصيرة بصور الشاشات (hx/tour، يلتقطها tests/tour-shots.js).
// لا تغيّر شيئًا في بيانات أحد: تنتقل بين الشاشات فقط، والضغط على الجزء المضاء يعني «التالي».
(function () {
  const HX = window.HX; if (!HX || !HX.on) return;
  const D = document, L2 = (ar, en) => D.documentElement.lang === "en" ? en : ar, esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const seen = (w, v) => { try { return v ? localStorage.setItem("cm_tour_" + w, "1") : localStorage.getItem("cm_tour_" + w); } catch (e) { return "1"; } };
  const first = q => [...D.querySelectorAll(q)].find(e => !e.closest("dialog,[data-kept]") && e.getClientRects().length && e.checkVisibility({ visibilityProperty: true }));
  // زر الحضور يرتفع فوق شريطه: نحيط بما يُرى منه كله
  const box = e => { const l = [e, ...(e.closest(".nu-nav") ? e.children : [])].map(x => x.getBoundingClientRect()).filter(r => r.width); return { left: Math.min(...l.map(r => r.left)), top: Math.min(...l.map(r => r.top)), right: Math.max(...l.map(r => r.right)), bottom: Math.max(...l.map(r => r.bottom)) }; };
  const nav = (a, k) => `.nu-nav [data-${a}="${k}"]`, ACT = ".nu-nav .act";

  /* ---------- الجولة السريعة: جملة واحدة لكل خطوة. at: ما يُضاء، والبديل بعد || ---------- */
  const TOUR = {
    student: c => [
      { hd: "wave", go: "home", t: L2(`أهلًا${c.name ? " " + c.name : ""}، أنا حاضر`, `Hello${c.name ? " " + c.name : ""}, I am Hadir`), p: L2("سأشرح لك التطبيق في أقل من دقيقة. ويمكنك فتح الشرح لاحقًا من أيقونتي.", "I will explain the app in under a minute. You can open this again from my icon."), hello: 1 },
      !c.limited && { hd: "scan", go: "home", at: [ACT], t: L2("سجّل حضورك", "Check in to your lecture"), p: L2("عندما تبدأ المحاضرة، اضغط هذا الزر ووجّه الكاميرا إلى الرمز على شاشة القاعة.", "When the lecture starts, press this button and point the camera at the code on the hall screen.") },
      { hd: "think", go: "abs", at: [nav("stab", "abs"), ".hxu-abs"], t: L2("غيابك وإنذاراتك", "Your absences and warnings"), p: L2("هنا عدد مرات غيابك في كل مادة، وكم يتبقى على الإنذار التالي.", "Here is how often you were absent in each course, and how close the next warning is.") },
      { hd: "send", go: "tasks", at: [nav("stab", "tasks"), ".hxu-tk"], t: L2("تكليفاتك", "Your assignments"), p: L2("هنا المطلوب منك وآخر موعد له. تسلّم ملفك من الزر داخل التكليف.", "Here is what you have to hand in and when. You hand in your file from the button on the assignment.") },
      { hd: "ok", go: "grades", at: ['.hxu-seg [data-stab="grades"]||' + nav("stab", "grades"), ".hxu-gb"], t: L2("درجاتك", "Your marks"), p: L2("تظهر الدرجة هنا بعد أن يعلنها المحاضر. اضغط عليها لترى تفاصيلها.", "A mark appears here once your lecturer releases it. Press it to see the details.") },
      { hd: "point", go: "tt", at: [nav("stab", "tt")], t: L2("جدولك", "Your timetable"), p: L2("مواعيد محاضراتك وأماكنها، يومًا بيوم.", "The times and places of your lectures, day by day.") },
      { hd: "wave", go: "home", at: ["header.top .nu-th||#helpBtn2", 'header.top [data-open="notif"]'], t: L2("الإشعارات وأنا", "Notifications and me"), p: L2("الجرس لكل جديد. وأيقونتي لأي سؤال: اكتبه بطريقتك وسأجيبك.", "The bell shows what is new. My icon is for any question: ask it your own way.") }
    ],
    staff: c => [
      { hd: "wave", go: "home", t: L2("أهلًا بك، أنا حاضر", "Hello, I am Hadir"), p: L2("سأشرح لك التطبيق في أقل من دقيقة. ويمكنك فتح الشرح لاحقًا من أيقونتي.", "I will explain the app in under a minute. You can open this again from my icon."), hello: 1 },
      { hd: "point", go: "home", at: [nav("sgo", "live")], t: L2("ابدأ المحاضرة", "Start the lecture"), p: L2("من هنا تفتح تسجيل الحضور، ويظهر الرمز الذي يمسحه الطلبة من شاشة القاعة.", "Open attendance from here. The code your students scan appears for the hall screen.") },
      { hd: "tablet", go: "home", at: [".hxd-t"], t: L2("مطلوب منك الآن", "Needed from you now"), p: L2("صفحة اليوم تجمع ما ينتظرك: التصحيح والطلبات والإنذارات.", "The Today page gathers what is waiting for you: marking, requests and warnings.") },
      { hd: "point", go: "tasks", at: [nav("sgo", "tasks"), c.run && '.main [data-sgo="new"]'], t: L2("التكليفات", "Assignments"), p: c.run ? L2("أنشئ تكليفًا جديدًا من هنا، وصحّح ما سُلّم، ثم أعلن الدرجات.", "Create an assignment here, mark what was handed in, then release the marks.") : L2("هنا تكليفات موادك وحالة كل تكليف.", "The assignments of your courses, and where each one stands.") },
      { hd: "point", go: "courses", at: [nav("sgo", "courses")], t: L2("المواد", "Courses"), p: L2("افتح أي مادة لتجد طلبتها وكشف الحضور والتقرير والفريق.", "Open a course to find its students, attendance register, report and team.") },
      { hd: "point", go: "tt", at: [nav("sgo", "tt")], t: L2("الجدول", "Timetable"), p: L2("مواعيد محاضراتك وأماكنها خلال الأسبوع.", "The times and places of your lectures through the week.") },
      { hd: "tablet", go: "home", at: [nav("sgo", "students") + '||header.top [data-open="acct"]', nav("sgo", "warnings")], t: L2("الطلبة والإنذارات", "Students and warnings"), p: first(nav("sgo", "students")) ? L2("ابحث عن أي طالب، وتابع من اقترب من الإنذار.", "Look up any student, and follow who is close to a warning.") : L2("تجدهما في قائمة حسابك، ومعهما الفريق والرسائل والإعدادات.", "They are in your account menu, with the team, messages and settings.") },
      { hd: "wave", go: "home", at: ["header.top .nu-th||#goHelp2"], t: L2("اسألني في أي وقت", "Ask me at any time"), p: L2("اكتب سؤالك بطريقتك: من غاب اليوم؟ ومن لم يسلّم؟", "Ask in your own words: who was absent today, or who has not handed in?") }
    ]
  };
  /* ---------- الدروس بالصور. shot: اسم الصورة. faq: السؤال الذي يعرض حاضر الدرس مع إجابته ---------- */
  const thr = () => (window.CM && CM.THR) || [2, 3, 4, 5];
  // الشرح يعرض خطوات هاتف من يقرؤه وحده، وعلى الكمبيوتر يظهر الآيفون وأندرويد معًا
  const UA = navigator.userAgent || "", AND = /Android/i.test(UA), IOS = !AND && (/iPhone|iPad|iPod/.test(UA) || navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  // أول زر على الآيفون يختلف بالإصدار والمتصفح (CM.iosBar). وما لا نعرفه نعرض له الأشكال الثلاثة
  const iosBar = () => {
    const v = IOS ? CM.iosBar() : "", at = L2("تجدها بجوار عنوان الموقع في Safari. وإن رأيت زر المشاركة، وهو مربع يخرج منه سهم، فاضغطه مباشرة.", "Next to the site's address in Safari. If you see the Share button, a square with an arrow, press that instead.");
    const M = { hd: "point", shot: "i-share", t: L2("اضغط «مشاركة»", "Press Share"), p: L2("تجدها في القائمة التي فُتحت.", "It is in the menu that opened.") };
    return { chrome: [{ hd: "point", shot: "i-chr", t: L2("اضغط زر المشاركة", "Press the Share button"), p: L2("مربع يخرج منه سهم، بجوار عنوان الموقع أعلى Chrome.", "A square with an arrow, next to the site's address at the top of Chrome.") }],
      share: [{ hd: "point", shot: "i-old", t: L2("اضغط زر المشاركة", "Press the Share button"), p: L2("مربع يخرج منه سهم، أسفل الشاشة في Safari.", "A square with an arrow, at the bottom of the screen in Safari.") }],
      menu: [{ hd: "point", shot: "i-m27", t: L2("اضغط الخطوط الثلاثة", "Press the three lines"), p: at }, M],
      dots: [{ hd: "point", shot: "i-m26", t: L2("اضغط النقاط الثلاث", "Press the three dots"), p: at }, M]
    }[v] || [{ hd: "point", shot: "i-any", t: L2("افتح حاضرو في Safari", "Open Hadro in Safari"), p: L2("ثم اضغط ما تراه من هذه الأزرار بجوار عنوان الموقع. يختلف الزر بحسب إصدار الآيفون.", "Then press whichever of these you see next to the site's address. It depends on the iPhone's version.") }, M];
  };
  const HOME = "كيف أضيف الموقع إلى الشاشة الرئيسية؟", icon = { hd: "ok", shot: "i-icon", t: L2("افتح حاضرو من أيقونته", "Open Hadro from its icon"), p: L2("تجد الأيقونة على شاشة هاتفك. ادخل منها كل مرة، وليس من المتصفح.", "The icon is on your phone's screen. Use it every time, not the browser.") };
  const LESSONS = {
    student: c => [
      !c.limited && { k: "pk", ic: "fingerprint", t: L2("تفعيل البصمة", "Turning on the fingerprint"), faq: "كيف أفعّل الدخول بالبصمة؟", go: "home", act: L2("افتح الرئيسية", "Open the home page"), s: [
        { hd: "point", shot: "s-pk", t: L2("اضغط «فعّل البصمة الآن»", "Press “Turn it on now”"), p: L2("تظهر هذه الشاشة بعد دخولك إن لم تكن البصمة مفعّلة. وتجد الزر أيضًا في الصفحة الرئيسية تحت «جهّز حسابك».", "This screen appears after you sign in if the fingerprint is not on yet. The button is also on the home page, under “Set up your account”.") },
        { hd: "ok", shot: "p-ask", t: L2("وافق على سؤال الهاتف", "Accept the phone's question"), p: AND ? L2("اضغط «متابعة» أو «حفظ»، ثم ضع إصبعك أو اكتب رمز قفل الهاتف.", "Press Continue or Save, then use your finger or type your screen lock.") : L2("اضغط «متابعة»، ثم انظر إلى الهاتف أو ضع إصبعك. ويمكنك كتابة رمز القفل بدلًا منهما.", "Press Continue, then look at the phone or use your finger. You can type your passcode instead.") },
        !AND && { hd: "think", shot: "p-cloud", t: L2("لم يظهر السؤال على الآيفون؟", "No question on your iPhone?"), p: L2("افتح «الإعدادات»، ثم اسمك، ثم iCloud، ثم «كلمات السر»، وشغّل المزامنة. ثم ارجع وحاول مرة أخرى.", "Open Settings, your name, iCloud, then Passwords, and turn syncing on. Then come back and try again.") },
        { hd: "joy", shot: "s-pkin", t: L2("بعدها ادخل بلمسة", "Then sign in with a touch"), p: L2("اضغط «الدخول بالبصمة» في صفحة الدخول. وترجع بها إلى حسابك إن ظهر أنه مرتبط بهاتف آخر.", "Press “Use fingerprint” on the sign-in page. It also brings your account back if it shows as linked to another phone.") }].filter(Boolean) },
      !AND && { k: "ios", ic: "phone_iphone", t: L2("حاضرو على شاشة الآيفون", "Hadro on the iPhone screen"), faq: HOME, go: "home", act: L2("ارجع إلى حاضرو", "Back to Hadro"), s: [...iosBar(),
        { hd: "point", shot: "i-add", t: L2("اختر «إضافة إلى الشاشة الرئيسية»", "Choose “Add to Home Screen”"), p: L2("بجانبها مربع فيه علامة زائد. إن لم تجدها فاسحب القائمة لأعلى حتى تظهر، أو اضغط السهم المتجه لأسفل.", "It has a plus sign in a square. If you cannot see it, swipe the list up, or press the arrow that points down.") },
        { hd: "ok", shot: "i-ok", t: L2("اضغط «إضافة»", "Press Add"), p: L2("إن رأيت «فتح كتطبيق ويب» فاتركه مفعّلًا.", "If you see “Open as Web App”, leave it on.") }, icon,
        !c.limited && { hd: "joy", shot: "s-pkin", t: L2("ادخل ببصمتك أول مرة", "Use your fingerprint the first time"), p: L2("اختر «طالب»، ثم «الدخول بالبصمة»، فينتقل حسابك إلى الأيقونة. لذلك فعّل البصمة قبل أن تضيف الأيقونة.", "Choose Student, then “Use fingerprint”, and your account moves to the icon. So turn the fingerprint on before you add the icon.") }].filter(Boolean) },
      !IOS && { k: "and", ic: "phone_iphone", t: L2("حاضرو على شاشة أندرويد", "Hadro on the Android screen"), faq: HOME, go: "home", act: L2("ارجع إلى حاضرو", "Back to Hadro"), s: [
        { hd: "point", shot: "a-bar", t: L2("اضغط النقاط الثلاث", "Press the three dots"), p: L2("تجدها بجوار عنوان الموقع أعلى Chrome.", "They are next to the site's address at the top of Chrome.") },
        { hd: "point", shot: "a-menu", t: L2("اختر «التثبيت وإنشاء اختصار»", "Choose “Install and create shortcut”"), p: L2("اسمها في بعض الهواتف «إضافة إلى الشاشة الرئيسية».", "On some phones it is called “Add to Home screen”.") },
        { hd: "ok", shot: "a-ok", t: L2("اضغط «تثبيت»", "Press Install"), p: L2("انتظر قليلًا حتى تظهر الأيقونة.", "Wait a moment for the icon to appear.") }, icon] },
      !c.limited && { k: "att", ic: "qr_code_scanner", t: L2("تسجيل الحضور", "Checking in to a lecture"), faq: "كيف أسجّل حضوري في المحاضرة؟", go: "home", act: L2("افتح الرئيسية", "Open the home page"), s: [
        { hd: "scan", shot: "s-wall", t: L2("انظر إلى شاشة القاعة", "Look at the hall screen"), p: L2("يعرض المحاضر هذا الرمز عند بدء المحاضرة.", "The lecturer shows this code when the lecture starts.") },
        { hd: "scan", shot: "s-scan", t: L2("اضغط «امسح رمز الحضور»", "Press “Scan the attendance code”"), p: L2("وجّه الكاميرا إلى الرمز. وإذا طلب الهاتف إذن الكاميرا أو الموقع فاضغط «سماح».", "Point the camera at the code. If the phone asks for the camera or your location, press Allow.") },
        { hd: "think", shot: "s-code", t: L2("الكاميرا لا تعمل؟", "Is the camera not working?"), p: L2("اكتب الأرقام الستة الظاهرة على شاشة القاعة الآن، ثم اضغط «سجّل».", "Type the six digits on the hall screen now, then press Register.") },
        { hd: "joy", shot: "s-ok", t: L2("انتظر هذه الرسالة", "Wait for this message"), p: L2("لا يُحتسب حضورك إلا بعد أن ترى «تم تسجيل حضورك».", "You are counted present only once you see that your attendance has been recorded.") }] },
      !c.limited && { k: "hand", ic: "upload_file", t: L2("تسليم تكليف", "Handing in an assignment"), faq: "كيف أسلّم تكليفًا؟", go: "tasks", act: L2("افتح تكليفاتي", "Open my assignments"), s: [
        { hd: "point", shot: "s-task", t: L2("اضغط «سلّم التكليف»", "Press “Submit the assignment”"), p: L2("تجده في صفحة «تكليفاتي»، وفوقه آخر موعد.", "It is on the Assignments page, under the due date.") },
        { hd: "tablet", shot: "s-file", t: L2("اختر ملفك", "Choose your file"), p: L2("اضغط هنا واختر الملف أو الصورة من هاتفك.", "Press here and choose the file or photo from your phone.") },
        { hd: "send", shot: "s-send", t: L2("اضغط «سلّم عبر Google Drive»", "Press “Submit via Google Drive”"), p: L2("في المرة الأولى يطلب Google موافقتك. وافق، ثم انتظر حتى يكتمل الرفع.", "The first time, Google asks for your approval. Accept, then wait for the upload to finish.") },
        { hd: "ok", shot: "s-done", t: L2("هكذا يظهر التسليم", "This is a handed-in assignment"), p: L2("إذا رأيت اسم ملفك هنا فقد وصل. لا تحذفه من Google Drive.", "If your file name is here, it arrived. Do not delete it from Google Drive.") }] },
      { k: "abs", ic: "event_busy", t: L2("الغياب والإنذارات", "Absences and warnings"), faq: "أعرف غيابي وإنذاراتي منين؟", go: "abs", act: L2("افتح غيابي", "Open my absences"), s: [
        { hd: "point", shot: "s-abs", t: L2("كل خانة ملوّنة غياب", "Each coloured box is an absence"), p: L2("لكل مادة شريط خاص بها، وتحته ما يحدث إن غبت مرة أخرى.", "Each course has its own bar. Below it is what happens if you miss another lecture.") },
        { hd: "think", shot: "s-abs", t: L2("متى يصلك الإنذار؟", "When do you get a warning?"), p: (([a, b, d, e]) => L2(`الإنذار الأول عند الغياب رقم ${a}، والثاني عند ${b}، والثالث والنهائي عند ${d}، والانسحاب الإجباري عند ${e}.`, `First warning at absence ${a}, second at ${b}, third and final at ${d}, forced withdrawal at ${e}.`))(thr()) }] },
      !c.limited && { k: "appeal", ic: "gavel", t: L2("الدرجات والتظلم", "Marks and appeals"), faq: "كيف أتظلّم على درجة؟", go: "grades", act: L2("افتح درجاتي", "Open my marks"), s: [
        { hd: "point", shot: "s-mark", t: L2("درجتك هنا", "Your mark is here"), p: L2("إذا رأيت «لم تُعلن» فالمحاضر لم يعلن الدرجة بعد.", "If it says Not announced, your lecturer has not released the mark yet.") },
        { hd: "point", shot: "s-appeal", t: L2("اضغط «قدّم تظلمًا»", "Press “Appeal”"), p: L2("يظهر الزر فقط ما دام باب التظلم مفتوحًا.", "The button appears only while appeals are open.") },
        { hd: "send", shot: "s-why", t: L2("املأ الخطوات ثم أرسل", "Fill in the steps, then send"), p: L2("أكمل المطلوب بالترتيب، ثم اضغط «إرسال التظلم». ويصلك الرد في الإشعارات.", "Complete what is asked in order, then press Send. The reply comes in your notifications.") }] }
    ],
    staff: c => [
      { k: "live", ic: "play_circle", t: L2("بدء محاضرة", "Starting a lecture"), faq: "كيف أبدأ محاضرة؟", go: "live", act: L2("ابدأ محاضرة", "Start a lecture"), s: [
        { hd: "point", shot: "t-go", t: L2("اضغط «ابدأ»", "Press Start"), p: L2("تجده في شريط التنقل من أي شاشة.", "It is in the navigation bar on every screen.") },
        { hd: "tablet", shot: "t-set", t: L2("اختر المادة والمجموعة", "Choose the course and group"), p: L2("راجع المكان والمدة، ثم اضغط «ابدأ الآن».", "Check the place and the time, then press Start now.") },
        { hd: "point", shot: "s-wall", t: L2("اعرض الرمز على شاشة القاعة", "Show the code on the hall screen"), p: L2("يمسحه الطلبة بهواتفهم، ويظهر عدد الحاضرين أمامك.", "Students scan it with their phones, and you see how many are present.") },
        { hd: "wave", shot: "t-end", t: L2("اسحب لإنهاء المحاضرة", "Slide to end the lecture"), p: L2("من لم يسجّل حتى الآن يُحتسب غائبًا.", "Anyone who has not registered by then counts as absent.") }] },
      c.run && { k: "new", ic: "note_add", t: L2("إنشاء تكليف", "Creating an assignment"), go: "new", act: L2("أنشئ تكليفًا", "Create an assignment"), s: [
        { hd: "point", shot: "t-new", t: L2("اضغط «تكليف جديد»", "Press “New assignment”"), p: L2("تجده أعلى صفحة التكليفات.", "It is at the top of the Assignments page.") },
        { hd: "tablet", shot: "t-form", t: L2("اكتب العنوان والتفاصيل", "Write the title and details"), p: L2("اختر المادة ونوع التكليف، ثم الدرجة وآخر موعد.", "Choose the course and the kind of assignment, then the mark and the due date.") },
        { hd: "send", shot: "t-pub", t: L2("اضغط «نشر»", "Press Publish"), p: L2("يظهر التكليف للطلبة في صفحة تكليفاتهم.", "The assignment appears on your students' Assignments page.") }] },
      c.run && { k: "grade", ic: "rate_review", t: L2("التصحيح وإعلان الدرجات", "Marking and releasing"), faq: "كيف أنشئ تكليفًا وأرصد الدرجات؟", go: "tasks", act: L2("افتح التكليفات", "Open assignments"), s: [
        { hd: "point", shot: "t-mark", t: L2("اضغط «صحّح التسليمات»", "Press “Mark submissions”"), p: L2("داخل التكليف، بعد أن يسلّم الطلبة.", "Inside the assignment, once students have handed in.") },
        { hd: "tablet", shot: "t-give", t: L2("اختر الدرجة ثم اعتمدها", "Set the mark, then confirm it"), p: L2("تُحفظ الدرجة وينتقل بك إلى الطالب التالي.", "The mark is saved and the next student opens.") },
        { hd: "send", shot: "t-rel", t: L2("أعلن الدرجات", "Release the marks"), p: L2("لا يرى الطلبة أي درجة قبل أن تضغط هذا الزر.", "Students see no marks until you press this button.") }] }
    ]
  };
  const lessons = c => LESSONS[c.who](c).filter(Boolean);

  /* ---------- العرض ---------- */
  let ctx = null, now = null;
  const HOLE = r => r ? `M${r.x + 14} ${r.y}h${r.w - 28}a14 14 0 0 1 14 14v${r.h - 28}a14 14 0 0 1 -14 14h${28 - r.w}a14 14 0 0 1 -14 -14v${28 - r.h}a14 14 0 0 1 14 -14Z` : "M14 0h0a0 0 0 0 1 0 0v0a0 0 0 0 1 0 0h0a0 0 0 0 1 0 0v0a0 0 0 0 1 0 0Z";
  // حجم حاضر واحد في كل خطوة: لوحات الرسمات مختلفة، فنقيس طوله هو لا طول الصورة. [عرض اللوحة، ارتفاعها، طول جسمه، موضع قدميه، منتصفه]
  const A = [400, 400, 356, 372, 198], B1 = [246, 420, 417, 419, 118], POSE = { wave: A, point: A, tablet: A, joy: A, think: A, scan: [400, 400, 353, 370, 186], ok: B1, send: [382, 421, 417, 419, 168] };
  const hader = k => { const [w, h, b, f, m] = POSE[k], q = v => `calc(var(--hr)*${(v / b).toFixed(4)})`; return `<img src="art/h-${k}${HX.still && HX.still() ? ".still" : ""}.webp" width="${w}" height="${h}" alt="" data-k="${k}" style="height:${q(h)};bottom:${q(f - h)};left:calc(50% - var(--hr)*${(m / b).toFixed(4)})">`; };
  function play(o) {
    const c = o.c, el = D.createElement("dialog"); el.className = "nu-tour"; el.dataset.keep = ""; el.setAttribute("aria-label", L2("حاضر يشرح التطبيق", "Hadir explains the app"));
    el.innerHTML = `<div class="nu-tr-dim"></div><i class="nu-tr-o" hidden></i><i class="nu-tr-o" hidden></i><div class="nu-tr-c"><figure class="nu-tr-f" hidden><img alt=""><i class="nu-tr-o"></i></figure><div class="nu-tr-g"><span class="nu-tr-r"></span><div class="nu-hd-in"><span class="nu-hd-tag" aria-hidden="true"><i>${HX.mark ? HX.mark() : ""}<b>${L2("حاضر", "Hadir")}</b></i></span><div class="nu-tr-t" aria-live="polite"></div><div class="nu-hd-x" hidden></div><footer></footer></div></div></div>`;
    const $ = q => el.querySelector(q), dim = $(".nu-tr-dim"), O = [...el.querySelectorAll(":scope>.nu-tr-o")], C = $(".nu-tr-c"), F = $(".nu-tr-f"), G = $(".nu-tr-g"), T = $(".nu-tr-t"), X = $(".nu-hd-x"), B = $("footer");
    let S = [], i = 0, st = null, scr = false, last = "", tm = 0, les = null;
    const me = HX.layer(el, () => { clearInterval(tm); now = null; }), quit = then => me.close().then(() => { if (then) then(); });
    const marks = () => (st.at || []).filter(Boolean).map(a => a.split("||").map(first).find(Boolean)).filter(Boolean).slice(0, 2);
    // موضع الكلام: أقرب مكان إلى المضاء لا يغطيه. تُعاد الحسبة لأن الشاشة خلفه قد تُرسم من جديد.
    const place = () => {
      if (!st || !el.open) return; const W = innerWidth, H = innerHeight, E = marks();
      if (!scr && E.length) { const e = E[E.length - 1]; if (!e.closest(".nu-nav,header.top")) e.scrollIntoView({ block: e.offsetHeight > H * .4 ? "start" : "nearest" }); scr = E.length >= (st.at || []).filter(Boolean).length; }
      const lights = cap => E.map(e => { const r = box(e), x = Math.max(4, r.left - 6), y = Math.max(4, r.top - 6); return { x, y, w: Math.min(W - 4, r.right + 6) - x, h: Math.min(H - 4, y + Math.min(H * cap, r.bottom - r.top + 12)) - y }; }).filter(r => r.w > 30 && r.h > 30); let R = lights(.4);
      const pic = !!st.shot; if (pic) F.style.setProperty("--gh", G.offsetHeight + "px"); el.dataset.sm = ""; delete el.dataset.sm; let w = G.offsetWidth, h = G.offsetHeight, best = null;
      const cost = (x, y) => { let a = 0; for (const r of R) { const ox = Math.min(x + w, r.x + r.w + 8) - Math.max(x, r.x - 8), oy = Math.min(y + h, r.y + r.h + 8) - Math.max(y, r.y - 8); if (ox > 0 && oy > 0) a += ox * oy; } return a; };
      const find = () => { best = null; const m = R[R.length - 1], mx = m ? m.x + m.w / 2 : W / 2, my = m ? m.y + m.h / 2 : H / 2, X2 = Math.max(12, W - w - 12), Y2 = Math.max(12, H - h - 12);
        for (let y = 12; ; y = Math.min(Y2, y + 16)) { for (let x = 12; ; x = Math.min(X2, x + 32)) { const k = cost(x, y) * 1e3 + Math.hypot(x + w / 2 - mx, y + h / 2 - my); if (!best || k < best.k) best = { x, y, k }; if (x >= X2) break; } if (y >= Y2) break; } return best.k < 1e4; };
      if (!pic && !find()) {   // شاشة صغيرة أو خط كبير: حاضر أصغر، ثم ضوء أقصر، ثم الزر وحده
        el.dataset.sm = "1"; w = G.offsetWidth; h = G.offsetHeight; for (const cap of [.4, .28, .16]) { R = lights(cap); if (find()) break; }
        while (best.k >= 1e4 && R.length) { R = R.slice(0, -1); find(); }
      }
      const key = JSON.stringify([R, best, W, H, pic]); if (key === last) return; last = key;
      dim.style.clipPath = `path(evenodd,"M0 0H${W}V${H}H0Z${HOLE(R[0])}${HOLE(R[1])}")`;
      O.forEach((e, n) => { const r = R[n]; e.hidden = !r; if (r) e.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.w}px;height:${r.h}px`; });
      G.style.transform = pic ? "" : `translate(${Math.round(best.x)}px,${Math.round(best.y)}px)`; el.dataset.on = "1";
    };
    const btn = (k, t, cls) => `<button type="button" class="nu-b ${cls || ""}" data-b="${k}">${esc(t)}</button>`;
    const show = n => {
      i = n; st = S[n]; scr = false; last = ""; const N = S.length, hello = st.hello && o.offer, end = n === N - 1;
      if (st.go && c.at !== st.go) { c.at = st.go; c.go(st.go); }
      el.classList.toggle("pic", !!st.shot); const R0 = $(".nu-tr-r"), I0 = R0.firstElementChild; if (!I0 || I0.dataset.k !== st.hd) R0.innerHTML = hader(st.hd);
      T.innerHTML = `<header><h2>${esc(st.t)}</h2>${st.list || N < 2 || hello ? "" : `<small dir="ltr">${n + 1} / ${N}</small>`}<button type="button" class="nu-ib" data-b="x" aria-label="${L2("إغلاق الشرح", "Close")}">${HX.icon("close")}</button></header>${st.p ? `<p>${esc(st.p)}</p>` : ""}`;
      X.hidden = !st.list; X.innerHTML = (st.list || []).map(l => `<button type="button" class="nu-hd-i" data-l="${l.k}">${HX.icon(l.ic)}<span><b>${esc(l.t)}</b></span>${HX.icon("chevron_left", "go")}</button>`).join("");
      B.innerHTML = st.list ? (st.done ? btn("x", L2("ابدأ الاستخدام", "Start using the app"), "pri") : "") : hello ? btn("x", L2("ليس الآن", "Not now")) + btn("n", L2("ابدأ الجولة", "Start the tour"), "pri") : (n ? btn("p", L2("السابق", "Back")) : les ? btn("m", L2("كل الشروح", "All guides")) : "") + (end && les ? btn("a", les.act, "pri") : btn("n", L2("التالي", "Next"), "pri"));
      B.hidden = !B.innerHTML; F.hidden = !st.shot;
      const lg = L2("ar", "en"), P = s => (HX.SHOTS || {})[s]; const s = st.shot && P(st.shot);
      if (s) { const im = F.querySelector("img"), r = s[lg]; im.width = s.w; im.height = s.h; im.src = `hx/tour/${st.shot}-${lg}.webp`; im.alt = st.t; F.style.setProperty("--ar", s.w / s.h); F.style.aspectRatio = s.w + "/" + s.h; F.querySelector("i").style.cssText = `left:${r[0]}%;top:${r[1]}%;width:${r[2]}%;height:${r[3]}%`; } else F.hidden = true;
      const nx = S[n + 1]; if (nx && nx.shot) new Image().src = `hx/tour/${nx.shot}-${lg}.webp`;
      place(); const f = B.querySelector(".pri") || X.querySelector("button"); if (f) f.focus({ preventScroll: true });
    };
    const menu = done => { les = null; S = [{ hd: done ? "joy" : "point", go: done ? "home" : "", done, t: done ? L2("هذا كل شيء", "That is everything") : L2("ماذا أشرح لك؟", "What shall I explain?"), p: done ? L2("وهذه شروح بالصور، خطوة بخطوة، متى احتجت إليها.", "Here are picture guides, step by step, whenever you need them.") : "",
      list: [...(done ? [] : [{ k: "tour", ic: "play_circle", t: L2("جولة سريعة في التطبيق", "A quick tour of the app") }]), ...lessons(c)] }]; show(0); };
    const tour = () => { les = null; S = TOUR[c.who](c).filter(Boolean); show(0); };
    const lesson = k => { les = lessons(c).find(l => l.k === k); if (!les) return menu(); S = les.s; show(0); };
    const next = () => { if (i < S.length - 1) show(i + 1); else if (!les) menu(true); };
    el.addEventListener("click", e => {
      const l = e.target.closest("[data-l]"); if (l) return l.dataset.l === "tour" ? tour() : lesson(l.dataset.l);
      const b = e.target.closest("[data-b]"), k = b && b.dataset.b;
      if (k === "x") return void quit(); if (k === "n") return next(); if (k === "p") return show(i - 1); if (k === "m") return menu(); if (k === "a") { const g = les.go; return void quit(() => c.go(g)); }
      if (e.target.classList.contains("nu-tr-o") && !st.list) next();
    });
    seen(c.who, 1); now = me; me.open(); tm = setInterval(place, 250); addEventListener("resize", place); el.addEventListener("close", () => removeEventListener("resize", place));
    if (o.lesson) lesson(o.lesson); else if (o.menu) menu(); else tour();
  }

  const get = () => { const c = ctx && ctx(); return c && window.HDS ? c : null; };
  const start = o => { const c = get(); if (!c || now) return false; if (c.leave) { c.leave(); setTimeout(() => { const c = get(); if (c && !c.leave) start(o); }, 350); return true; } HX.clear(() => { if (!now) play({ ...o, c }); }); return true; };
  // تُعرض مرة واحدة لكل جهاز، ولا تظهر فوق نافذة أو أثناء محاضرة مفتوحة للتسجيل
  let tm = 0;
  const busy = () => D.hidden || now || [...D.querySelectorAll("dialog[open],[aria-modal=true],.pgate,.sht.on,.pop.on,.intro")].some(e => e.getClientRects().length && e.checkVisibility({ visibilityProperty: true })) || D.activeElement && /^(INPUT|TEXTAREA)$/.test(D.activeElement.tagName);
  HX.tour = {
    // كل صفحة تعطي: who وname وgo(شاشة) وما يخص المستخدم، وquiet إن لم يكن الوقت مناسبًا للعرض
    use: f => { ctx = f; }, open: () => start({ menu: 1 }), lesson: k => start({ lesson: k }),
    faq: (q, who) => { const c = get(), l = c && c.who === who ? lessons(c).filter(x => x.faq === q) : []; return l.map(x => ({ t: l.length > 1 ? x.t : L2("شاهد الشرح بالصور", "See it in pictures"), call: () => start({ lesson: x.k }) })); },
    // زر الشرح داخل شاشات الإعداد: البصمة، أو الإضافة إلى الشاشة الرئيسية
    see: k => `<button type="button" class="nu-b nu-see" data-tour="${k}">${HX.icon("play_circle")}<span>${L2("شاهد الشرح بالصور", "See it in pictures")}</span></button>`,
    offer: () => { if (tm) return; const c = get(); if (!c || c.quiet || seen(c.who)) return; tm = setTimeout(() => { tm = 0; const c = get(); if (!c || c.quiet || seen(c.who) || busy()) return; start({ offer: 1 }); }, 1500); }
  };
  D.addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-tour]"); if (!b) return; e.preventDefault(); const a = b.closest(".app"); if (a && a.querySelector(".sht.on,.pop.on")) HDS.close(a); b.dataset.tour ? HX.tour.lesson(b.dataset.tour) : HX.tour.open(); });
})();
