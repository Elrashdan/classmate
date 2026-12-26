/* حاضرو · فهم الأسئلة: يحوّل كلام المستخدم (فصحى أو عامية أو إنجليزي أو فرانكو، وبأخطاء إملائية) إلى معانٍ،
   ويطابق أسماء المواد والتكليفات والطلبة مطابقة تتحمّل الخطأ. يعمل كله داخل المتصفح: لا يُرسل السؤال ولا البيانات إلى أي خدمة.
   الإجابات نفسها في hx/ask.js. */
(() => {
  const B = {};
  const AD = "٠١٢٣٤٥٦٧٨٩", FD = "۰۱۲۳۴۵۶۷۸۹";
  B.norm = t => String(t == null ? "" : t).toLowerCase().replace(/[\u064B-\u065F\u0670\u0640\u200e\u200f\u2066-\u2069]/g, "").replace(/[٠-٩]/g, d => AD.indexOf(d)).replace(/[۰-۹]/g, d => FD.indexOf(d))
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/ء/g, "").replace(/گ/g, "ج")
    .replace(/([\u0621-\u064a])\1{2,}/g, "$1").replace(/([\u0621-\u064a])(\d)/g, "$1 $2").replace(/(\d)([\u0621-\u064a])/g, "$1 $2").replace(/[^\u0621-\u064aa-z0-9]+/g, " ").trim();
  // مسافة الأخطاء بين كلمتين، وتبديل حرفين متجاورين خطأ واحد
  B.dist = (a, b, max = 9) => {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let p2 = null, p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1); } p2 = p; p = c; }
    return p[b.length];
  };

  /* ---------- المعاني: كل معنى وكلماته ---------- */
  const LEX = {
    ABS: "غياب غيابي غيابات غبت غاب غابو غابوا غايب غايبه غايبين غائب غايبون متغيب متغيبين تغيبت اتغيبت تغيب اتغيب اغيب يغيب يغيبو فوت فوتت فاتني absence absences absent missed miss skipped",
    WARN: "انذار انذارات انذارين انذاري حرمان الحرمان منذر منذرين محروم محرومين يتحرم اتحرم اتحرمت هتحرم اتفصل يتفصل هتفصل انفصل انسحاب warning warnings dismissed banned withdrawal expelled",
    LEFT: "فاضل فاضلي فاضللي فاضلى باقي باقيلي باقى متبقي متبقيه تبقي اقدر مسموح مسموحلي ينفع left remaining allowed limit",
    ATT: "حضور حضوري حضرت احضر حضر حضروا حضرو يحضر حاضرين متحضر جا جه جاش يجي ييجي attendance attend attended present",
    REG: "سجل اسجل تسجيل سجلت يسجل اتسجل امسح register checkin sign",
    LEC: "ادرس بدرس هدرس محاضره محاضرات محاضرتي محاضراتي محاضرتين سكشن سكاشن سيكشن حصه حصص درس دروس كلاس lecture lectures class classes session section",
    NEXT: "الجايه الجاي جايه جاي القادمه القادم قادمه قادم التاليه التالي تاليه بعدها next upcoming coming",
    LAST: "اخر اخير الاخيره الاخير السابقه السابق فاتت فات last latest previous recent",
    TT: "جدول جدولي الجداول جداول مواعيد مواعيدي مواعيدنا schedule timetable",
    WHEN: "امتي امتا متي ايمتي ميعاد ميعادها ميعاده معاد معادها موعد موعدها الساعه توقيت when time",
    WHERE: "فين اين وين قاعه قاعات مدرج مرسم مكان مكانها معمل where room hall place",
    WHO: "مين who whose",
    STAFF: "دكتور دكتوره الدكتور دكاتره محاضر محاضرين معيد معيده معيدين استاذ استاذه مدرس يدرس بيدرس بيدرسلي يدرسلي بيدرسها يدرسها بيديني بيدينا بيديها بيشرح يشرح doctor professor prof teacher lecturer teaches teaching assistant instructor",
    TASK: "تكليف تكليفات تكليفاتي تكاليف واجب واجبات اسيمنت اسايمنت اساينمنت تاسك تاسكات شيت شيتات مشروع مشاريع مشروعي homework assignment assignments task tasks project projects",
    DUE: "تسليم تسليمات تسليمي اسلم اسلمه اسلمها نسلم نسلمه يتسلم ديدلاين مهله مطلوب مطلوبه المطلوب ورايا عليا علينا due deadline deadlines submit submission required",
    DONE: "سلمت سلم سلمو سلموا سلمته مسلمين مسلم يسلم يسلمو اتسلم submitted",
    GRADE: "مجموع مجموعي المجموع درجه درجات درجتي درجاتي درجاتنا نتيجه نتيجتي نتايج النتايج جبت علامه علامات علامتي تقدير تقديري نمره نمرتي نمر grade grades mark marks score scores result results",
    APPEAL: "تظلم تظلمات تظلمي اتظلم اعتراض اعترض التماس التماسات التماسي appeal appeals petition petitions objection",
    NOTIF: "اشعار اشعارات تنبيه تنبيهات نوتفكيشن نوتيفيكيشن notification notifications alerts",
    HOW: "ازاي ازي كيف كيفيه طريقه خطوات اشرح اشرحلي how steps",
    MANY: "كام كم عدد قديه how-many count number",
    WHY: "ليه لماذا سبب لي why reason",
    COURSE: "ماده مواد موادي مادتي مقرر مقررات مقرراتي كورس كورسات course courses subject subjects",
    STUD: "طالب طالبه طلبه طلاب الطلبه طلبتي طلابي student students",
    GROUP: "مجموعه مجموعات مجموعتي جروب جروبي group groups",
    MARKING: "تصحيح اصحح اصححها اصححه متصحح متصححه صحح صححت يتصحح مصحح رصد ارصد يترصد ungraded grading unmarked",
    NOW: "بدات بدا بدءت started دلوقتي دلوقت دلوقتى الان حاليا حالا جاريه شغاله now live running",
    MORE: "اكتر اكثر اعلي الاعلي most top highest worst",
    LEAST: "اقل اوطي ادني lowest least",
    AVG: "متوسط نسبه نسبتي معدل معدلي المعدل average percent percentage rate gpa",
    CODE: "كود الكود كودي رقمي code id",
    MSG: "رساله رسايل رسايلي رسالتي message messages inbox",
    OPEN: "افتح افتحلي وديني روح اذهب انقلني اعرض اعرضلي open go goto",
    NEW: "جديد جديده اضيف اضف اضافه انشي انشاء new add create",
    BEGIN: "ابدا نبدا ابدء بدء start begin",
    TEAM: "فريق الفريق team",
    HELLO: "اهلا سلام مرحبا مرحبتين ازيك هاي hi hello hey",
    THANKS: "شكرا متشكر متشكره thanks thank thx",
    PW: "باسورد باسوورد الباسورد باس السر password",
    PHONE: "هاتف هاتفي موبايل موبايلي تليفون تليفوني جهاز جهازي فون phone mobile device",
    LOSE: "نسيت ناسي نسي ضاع ضاعت مش-فاكر forgot forgotten lost",
    CHANGE: "اتغير اتغيرت اغير غير غيرت تغيير ابدل بدلت change changed switch",
    NET: "نت انترنت الانترنت اتصال شبكه واي فاي internet connection offline network wifi",
    BROKE: "مشكله خطا بيعلق معلق واقف عطلان بايظ بيفتح يفتح بيحمل بيشتغل شغال راضي عارف error problem broken stuck working",
    PLACE: "لوكيشن لوكيشني موقعي مكاني جغرافي بعيد gps location far",
    UPLOAD: "ارفع رفع يرفع اترفع بيترفع ملف ملفي ملفات درايف الدرايف upload file files drive",
    ICON: "ايقونه تطبيق ابلكيشن انزل تنزيل اثبت تثبيت install app icon homescreen",
    LATE: "متاخر متاخره اتاخرت تاخير late",
    REFUSE: "مرفوض مرفوضه اترفض رفض rejected refused",
    EXPORT: "تصدير اصدر اطلع كنترول الكنترول اكسل اطبع طباعه export excel print control",
    SPLIT: "اقسم تقسيم قسم split divide",
    IMPORT: "استيراد استورد import",
    SHOW: "لاقي الاقي لاقيه الاقيها ظاهر ظاهره بتظهر تظهر يظهر ظهرت ظهر باين باينه بتبان موجوده appear showing visible",
    REQ: "طلب طلبات الطلبات request requests",
    LINK: "مرتبط ربط linked"
  };
  const DAYS = { 6: "السبت سبت saturday", 0: "الاحد احد الحد حد sunday", 1: "الاثنين اثنين الاتنين اتنين monday", 2: "الثلاثاء ثلاثا التلات تلات الثلاثا الثلاث tuesday", 3: "الاربعاء اربعا الاربع اربع wednesday", 4: "الخميس خميس thursday", 5: "الجمعه جمعه friday" };
  const NUMS = { "اول": 1, "الاول": 1, "واحد": 1, "تاني": 2, "التاني": 2, "ثاني": 2, "الثاني": 2, "تالت": 3, "التالت": 3, "ثالث": 3, "تلاته": 3, "ثلاثه": 3, "رابع": 4, "الرابع": 4, "اربعه": 4, "خامس": 5, "خمسه": 5, "سته": 6, "سبعه": 7, "تمانيه": 8 };
  const STOP = new Set(B.norm("انا انت انتي احنا هو هي هم في فى من علي الي عن مع عايز عايزه عاوز عاوزه عايزين نفسي ممكن لو سمحت بس يا حاضر حاضرو حضرو طب طيب يعني بقي كده كدا دي ده دا دول هذا هذه ذلك التي الذي اللي الي ال و او ثم ان انه اني كان كانت يكون تكون عندي عندى عنده عندها عندنا ليا ليه لي له لها لهم لنا بتاع بتاعت بتاعتي بتاعي بتاعه بتاعها بتوع فيها فيه فيهم منها منه عليها عليه ايه اي ايوه ماذا ما هل اعرف اعرفه اشوف شوف قولي قول قوللي قل هات هاتلي وريني وريلي ورينى عرفني اخبرني محتاج اريد ارجو من فضلك فضلك لسه لسا كل كله كلها جدا خالص اوي قوي برضه برضو تاني كمان حد حاجه حاجات شي واحده بيها هنا هناك اعمل نعمل يعمل بعمل عملت عمل اخد اخدت خدت الموضوع موضوع بخصوص اسمه اسمها اسم ملخص تقرير معلومات تفاصيل بيانات بياناته بياناتها حاله حالته حالتها the a an of in on at to for my me i is are am was do does did what which can could please it its this that there any have has with and or be will you your show tell see about get give pass passed").split(" "));
  const NEGW = new Set(["مش", "لم", "ما", "لا", "مو", "not", "no", "didnt", "hasnt", "havent", "dont", "without", "بدون", "لسه", "لسا", "ماحدش", "محدش", "failed", "fail"]);
  const FOLLOW = new Set(["طب", "طيب", "و", "وفي", "وماده", "وبالنسبه", "بالنسبه"]), PRON = new Set(["فيها", "فيه", "بتاعتها", "بتاعها", "بتاعه", "ليها", "عليها", "عليه", "عنها", "هناك", "دي", "ده", "it", "its", "there"]);
  const MAP = new Map(); for (const [k, v] of Object.entries(LEX)) v.split(" ").forEach(w => { const n = B.norm(w); if (!n.includes(" ")) MAP.set(n, k); });
  const DAYM = new Map(); for (const [d, v] of Object.entries(DAYS)) v.split(" ").forEach(w => DAYM.set(B.norm(w), +d));
  const KEYS = [...MAP.keys()].filter(k => k.length > 3);

  const PRE = ["وال", "بال", "فال", "كال", "هال", "عال", "لل", "ال", "هت", "هي", "هن", "حت", "حي", "بت", "بي", "بن", "و", "ف", "ب", "ل", "ك", "ه", "ح", "ت", "ي", "ن"], SUF = ["تهم", "تها", "هم", "ها", "نا", "كم", "ين", "ات", "وا", "تي", "ته", "لي", "ي", "ه", "ك", "و", "ت"];
  // صيغ الكلمة بعد نزع السوابق واللواحق، الأقل نزعًا أولًا
  const forms = w => {
    const out = [[w, 0]], add = (x, c) => { if (x.length > 2 && !out.some(o => o[0] === x)) out.push([x, c]); };
    PRE.forEach(p => { if (w.startsWith(p)) add(w.slice(p.length), p.length); });
    out.slice().forEach(([x, c]) => SUF.forEach(s => { if (x.endsWith(s)) add(x.slice(0, -s.length), c + s.length); }));
    return out.sort((a, b) => a[1] - b[1]);
  };
  const FR = [["kh", "خ"], ["gh", "غ"], ["sh", "ش"], ["ch", "ش"], ["th", "ث"], ["dh", "ذ"], ["2", ""], ["3", "ع"], ["5", "خ"], ["6", "ط"], ["7", "ح"], ["8", "غ"], ["9", "ق"], ["b", "ب"], ["p", "ب"], ["t", "ت"], ["g", "ج"], ["j", "ج"], ["d", "د"], ["r", "ر"], ["z", "ز"], ["s", "س"], ["f", "ف"], ["v", "ف"], ["q", "ق"], ["k", "ك"], ["c", "ك"], ["l", "ل"], ["m", "م"], ["n", "ن"], ["h", "ه"], ["w", ""], ["y", ""], ["a", ""], ["e", ""], ["i", ""], ["o", ""], ["u", ""], ["x", "كس"]];
  const LIKE = { "ط": "ت", "ظ": "ز", "ض": "د", "ص": "س", "ذ": "ز", "ث": "س", "ق": "ك" }, bone = w => w.replace(/[اويه]/g, "").replace(/[طظضصذثق]/g, c => LIKE[c]).replace(/(.)\1+/g, "$1");
  B.franco = w => { let o = "", i = 0; while (i < w.length) { const f = FR.find(([a]) => w.startsWith(a, i)); if (f) { o += f[1]; i += f[0].length; } else i++; } return bone(o); };
  const BONES = new Map(); MAP.forEach((k, w) => { if (/[\u0621-\u064a]/.test(w)) { const s = bone(w); if (s.length > 1 && !BONES.has(s)) BONES.set(s, k); } });
  // كلمات فرانكو شائعة يلتبس هيكلها بغيرها
  const FRW = { fen: "WHERE", feen: "WHERE", fein: "WHERE", kam: "MANY", kaam: "MANY", meen: "WHO", min: "WHO", emta: "WHEN", amta: "WHEN", imta: "WHEN", ezay: "HOW", ezzay: "HOW", izay: "HOW", leh: "WHY", leeh: "WHY", da: "", ana: "", eh: "", el: "", fe: "", fi: "", "3ayez": "", "3awez": "", "3ayz": "", a3raf: "", "3ala": "", "3andi": "", bta3: "", bta3ty: "", mesh: "NEG", msh: "NEG", mish: "NEG", bokra: "D1", bukra: "D1", naharda: "D0", enaharda: "D0", elnaharda: "D0", ennaharda: "D0", delwa2ty: "NOW", dlw2ty: "NOW", dars: "LEC", maddet: "COURSE", madet: "COURSE", mada: "COURSE", mawad: "COURSE" };

  const concept = w => {   // [المعنى، الثقة]
    if (MAP.has(w)) return [MAP.get(w), 1];
    if (/[a-z]/.test(w)) { const s = w.replace(/s$/, ""); if (MAP.has(s)) return [MAP.get(s), .95]; if (/\d/.test(w) || w.length > 3) { const b = B.franco(w.replace(/^(el|al)-?(?=..)/, "")); if (b.length === 2 && /(^|[^kgsctd])h./.test(w)) return null; if (b.length > 1 && BONES.has(b)) return [BONES.get(b), .8]; const c = B.franco(w.replace(/^(el|al|bl|w)/, "").replace(/(y|i|ty|ti)$/, "")); if (c.length > 1 && BONES.has(c)) return [BONES.get(c), .75]; } }
    const f = forms(w); for (const [x, c] of f) if (c && MAP.has(x)) return [MAP.get(x), .9];
    if (w.length > 3) { let best = null; for (const [x] of f.slice(0, 5)) { if (x.length < 4 || x.startsWith("ال") && x.length > 5) continue; const max = x.length > 6 ? 2 : 1; for (const k of KEYS) { if (x.length < 5 && k.length === x.length && B.dist(x.split("").sort().join(""), k.split("").sort().join(""), 1)) continue; if (k[0] !== x[0] && k.slice(-3) !== x.slice(-3)) continue; const d = B.dist(x, k, max); if (d <= max && (!best || d < best[1])) best = [MAP.get(k), d, k]; } } if (best) return [best[0], .7]; }
    return null;
  };

  /* ---------- قراءة السؤال ---------- */
  B.read = (text, now) => {
    const raw = B.norm(text).split(" ").filter(Boolean), T = [], R = { text: String(text || "").trim(), c: new Set(), neg: false, day: null, days: null, follow: false, pron: false, toks: T, n: raw.length };
    const today = new Date(now || Date.now()).getDay();
    raw.forEach((w, i) => { const r = w.slice(1); if (i && w[0] === "و" && r.length > 1 && !MAP.has(w) && (NEGW.has(r) || STOP.has(r) || MAP.has(r))) raw[i] = r; });
    R.follow = FOLLOW.has(raw[0]) || (raw[0] || "").startsWith("و") && raw.length < 5 && !MAP.has(raw[0]);
    for (let i = 0; i < raw.length; i++) {
      const w = raw[i], nx = raw[i + 1] || "", two = w + " " + nx, tk = { w, i, k: null, sure: 0, stop: false }; T.push(tk);
      const set = (k, s) => { tk.k = k; tk.sure = s; R.c.add(k); };
      if (PRON.has(w)) R.pron = true;
      if (/^بعد (بكر[هاي]|غد|غدا)$/.test(two)) { R.day = (today + 2) % 7; tk.stop = true; T.push({ w: nx, i: ++i, k: "DAY", sure: 1 }); continue; }
      if (/^(قد ايه|how many|how much)$/.test(two)) { set("MANY", 1); T.push({ w: nx, i: ++i, k: "MANY", sure: 1 }); continue; }
      if (/^مش (فاكر|فاكره)$/.test(two)) { set("LOSE", 1); T.push({ w: nx, i: ++i, k: "LOSE", sure: 1 }); continue; }
      if (/^(كلم[هت]|رمز) (السر|سر|المرور)$/.test(two)) { set("PW", 1); T.push({ w: nx, i: ++i, k: "PW", sure: 1 }); continue; }
      if (/^الشاشه الرييسيه$|^home screen$/.test(two)) { set("ICON", 1); T.push({ w: nx, i: ++i, k: "ICON", sure: 1 }); continue; }
      if (/^(انهارد[هاي]?|النهارد[هاي]|نهارد[هاي]|اليوم|يومي|today)$/.test(w)) { R.day = today; R.today = true; set("DAY", 1); continue; }
      if (/^(بكر[هاي]|بكرا|غدا|غد|tomorrow)$/.test(w)) { R.day = (today + 1) % 7; R.tomorrow = true; set("DAY", 1); continue; }
      if (/^(امبارح|مبارح|امس|yesterday|embare7|mbare7)$/.test(w)) { R.day = (today + 6) % 7; R.past = true; set("DAY", 1); continue; }
      if (/^(اسبوع|الاسبوع|اسبوعي|week)$/.test(w)) { R.week = true; set("WEEK", 1); continue; }
      if (w === "من" && i === 0 || w === "من" && /^(ي|ال)?(درس|دكتور|محاضر|معيد|استاذ|لم|غاب|سلم)/.test(nx)) { set("WHO", 1); continue; }
      if (w === "ليه") { set("WHY", .6); continue; }
      if (w === "عليا" || w === "علي" && raw.length < 4 && /ايه|كام|تكليف|واجب/.test(raw.join(" "))) { set("DUE", .9); continue; }
      if (NEGW.has(w)) { R.neg = true; tk.stop = true; continue; }
      if (w in FRW) { const k = FRW[w]; if (k === "NEG") R.neg = true; else if (k === "D0" || k === "D1") { R.day = (today + +k[1]) % 7; R[k === "D0" ? "today" : "tomorrow"] = true; R.c.add("DAY"); tk.k = "DAY"; tk.sure = 1; } else if (k) set(k, 1); tk.stop = !k; continue; }
      if (/^\d+$/.test(w)) { tk.num = +w; continue; }
      if (w in NUMS) { tk.num = NUMS[w]; tk.word = true; continue; }
      const dw = DAYM.has(w) ? w : DAYM.has(w.replace(/^[بولف]/, "")) ? w.replace(/^[بولف]/, "") : "";
      if (dw && (!/^(حد|احد|اربع)$/.test(dw) || /يوم/.test(raw[i - 1] || ""))) { R.day = DAYM.get(dw); set("DAY", 1); continue; }
      if (/^(يوم|day)$/.test(w)) { tk.stop = true; continue; }
      if (STOP.has(w)) { tk.stop = true; continue; }
      // النفي العامي: مسلمش، ماسلموش، متصححتش، مظهرتش
      const ng = /^(?:ما?)?(.{2,}?)ش$/.exec(w); if (ng && !MAP.has(w)) { const dt = /^(.{3,}?)(?:ل[يوكه]|لها|لهم|لكم|لنا)$/.exec(ng[1]), c0 = concept(ng[1]), c = c0 && c0[1] >= .75 || !dt ? c0 : concept(dt[1]) || c0; if (c && c[1] >= .75) { R.neg = true; set(c[0], c[1]); continue; } if (w[0] === "م" && ng[1].length > 3) { R.neg = true; tk.w = ng[1]; continue; } }
      const c = concept(w); if (c) { set(c[0], c[1]); if (c[1] === .9 && /[\u0621-\u064a](ها|هم|ه)$/.test(w)) R.pron = true; }
    }
    return R;
  };

  /* ---------- مطابقة الأسماء (مواد، تكليفات، طلبة) ---------- */
  const bare = w => w.replace(/^(وال|بال|فال|لل|ال)(?=...)/, ""), parts = n => B.norm(n).split(" ").filter(Boolean).map(bare).filter(w => w !== "و" && w !== "في");
  B.like = (q, w) => {   // 0..1
    if (q === w) return 1; if (/^\d+$/.test(q) || /^\d+$/.test(w)) return 0;
    if (q.length > 2 && w.startsWith(q)) return .75 + .2 * q.length / w.length; if (w.length > 2 && q.startsWith(w) && q.length - w.length < 3) return .85;
    const m = Math.max(q.length, w.length); if (Math.min(q.length, w.length) < 4) return 0;
    const d = B.dist(q, w, 2), s = 1 - d / m; return d <= (m > 6 ? 2 : 1) && s >= .7 ? s * .95 : 0;
  };
  const likeW = (tk, w) => { let b = B.like(bare(tk.w), w); if (b < .8 && !tk.num) for (const [x] of forms(tk.w).slice(0, 6)) b = Math.max(b, B.like(x, w) * .95); return tk.num != null && String(tk.num) === w ? 1 : b; };
  // يعيد أفضل العناصر: hit مجموع ما طابق، tie المتساوية معه. لا يكفي أن تطابق كلمة لها معنى عام مثل «مشروع»
  B.match = (R, items, name, o = {}) => {
    if (!items.length) return null; const N = items.map(x => [x, parts(name(x))]), df = new Map(); N.forEach(([, p]) => new Set(p).forEach(w => df.set(w, (df.get(w) || 0) + 1)));
    const idf = w => Math.log(1 + N.length / (df.get(w) || 1)), qs = R.toks.filter(t => !t.stop && t.k !== "DAY" && !(o.skip && o.skip.has(t.i)));
    const S = N.map(([it, p]) => { let hit = 0, strong = 0, used = new Set(), all = 0; p.forEach(w => all += idf(w)); qs.forEach(tk => { let b = 0, bw = null; p.forEach((w, i) => { if (used.has(i)) return; const l = likeW(tk, w); if (l > b) { b = l; bw = i; } }); if (b >= (tk.k && tk.sure >= .9 ? .86 : .66)) { used.add(bw); hit += b * idf(p[bw]); if (tk.num != null) strong += .4; else if (!tk.k || tk.sure < .95) strong += 1; else strong += .35; tk.hit = tk.hit || o.tag; } }); return { it, hit, strong, cov: all ? hit / all : 0, use: used.size }; })
      .filter(x => x.strong >= .95 || x.cov >= .75 && x.use > 1 || o.loose && x.strong >= .7).sort((a, b) => b.hit - a.hit || b.cov - a.cov);
    if (!S.length) return null; const top = S[0], tie = S.filter(x => x.hit >= top.hit * .97);
    return { it: top.it, hit: top.hit, cov: top.cov, tie: tie.map(x => x.it), exact: tie.length === 1 };
  };
  // كلمات السؤال التي قد تكون اسم شخص: لا معنى مؤكد لها ولم تُنسب إلى مادة أو تكليف
  B.names = R => R.toks.filter(t => !t.stop && t.num == null && !t.hit && (!t.k || t.sure < .95 && t.k !== "DAY") && t.w.length > 1);

  /* ---------- البحث: ترتيب نتائج أثناء الكتابة ---------- */
  B.rank = (q, items, text, max = 6) => {
    const ws = B.norm(q).split(" ").filter(Boolean).map(w => ({ w, num: /^\d+$/.test(w) ? +w : null })); if (!ws.length) return [];
    return items.map(it => { const p = parts(text(it)), full = p.join(" "); let s = 0, miss = 0; ws.forEach(tk => { let b = 0; p.forEach(w => { b = Math.max(b, tk.num != null ? (w === tk.w ? 1 : w.startsWith(tk.w) ? .8 : tk.w.length > 3 && w.includes(tk.w) ? .7 : 0) : tk.w.length < 3 ? (w.startsWith(bare(tk.w)) ? .8 : 0) : likeW(tk, w), tk.w.length > 2 && w.includes(bare(tk.w)) ? .6 : 0); }); if (b < .55) miss++; s += b; });
      if (miss > (ws.length > 2 ? 1 : 0)) return null; return { it, s: s / ws.length + (full.startsWith(bare(ws[0].w)) ? .15 : 0) - miss * .2 }; }).filter(Boolean).sort((a, b) => b.s - a.s).filter((x, i, l) => l[0].s < .95 || x.s > l[0].s - .28).slice(0, max).map(x => x.it);
  };

  /* ---------- دليل الاستخدام: أقرب إجابة مكتوبة إلى معنى السؤال ---------- */
  const feats = R => { const m = new Map(); R.toks.forEach(t => { if (t.stop || t.num != null) return; const f = t.k || "=" + (forms(t.w).slice(-1)[0] || [t.w])[0]; m.set(f, Math.max(m.get(f) || 0, t.k ? t.sure : 1)); }); return m; };
  const docs = new WeakMap();
  const index = list => { if (docs.has(list)) return docs.get(list); const D = list.map(f => { const q = feats(B.read(f.q)), k = feats(B.read(f.k || "")), a = feats(B.read(String(f.a || "").replace(/<[^>]+>/g, " "))); return { f, q, k, a }; }); docs.set(list, D); return D; };
  const GEN = { MANY: .3, NOW: .4, COURSE: .5, STUD: .5, WHEN: .6, HOW: .15, WHY: .15, WHO: .3, BROKE: .7, NEW: .6, OPEN: .3, LAST: .3, LEFT: .3, DAY: .3 };
  B.guide = (q, who, list) => {
    const R = q && q.toks ? q : B.read(q), D = index(list).filter(d => d.f.who === "all" || d.f.who === who), Q = feats(R); if (!Q.size) return [];
    const has = (m, f) => { if (m.has(f)) return 1; if (f[0] !== "=") return 0; for (const x of m.keys()) if (x[0] === "=" && B.like(f.slice(1), x.slice(1)) >= .8) return .8; return 0; };
    const idf = new Map([...Q.keys()].map(f => [f, Math.log(1 + D.length / (.6 + D.filter(d => has(d.q, f) || has(d.k, f)).length)) * (GEN[f] || 1)])), all = [...idf].reduce((s, [f, v]) => s + v, 0) || 1;
    return D.map(d => { let s = 0, t = 0; Q.forEach((c, f) => { const v = Math.max(has(d.q, f), .85 * has(d.k, f), .3 * has(d.a, f)); s += v * idf.get(f) * c; t += has(d.q, f) * idf.get(f); }); const len = [...d.q.keys()].length || 1; return { f: d.f, s: s / all + .06 * t / all / Math.sqrt(len) }; }).filter(x => x.s > .22).sort((a, b) => b.s - a.s);
  };
  // كلمة شابهت معنى عامًّا وهي في الحقيقة جزء من اسم مادة أو تكليف: يُلغى معناها
  B.settle = R => { R.c = new Set(R.toks.filter(t => t.k && !(t.hit && t.sure < .95)).map(t => t.k)); return R; };
  B.has = (R, ...k) => k.every(x => Array.isArray(x) ? x.some(y => R.c.has(y)) : R.c.has(x));
  if (typeof window !== "undefined") window.HXB = B; if (typeof module !== "undefined" && module.exports) module.exports = B;
})();
