// Hadro — ترجمة نص الإشعار للإنجليزي بنفس قاموس الموقع (i18n-en.js) ونفس طريقة المطابقة اللي في common.js.
// لو القاموس ماوصلش أو الجملة مالهاش ترجمة، النص بيفضل عربي زي ما هو. © 2026 أحمد محمد راشد حامد.
const DICT_URL = "https://elrashdan.github.io/classmate/i18n-en.js";
let cached = null, cachedAt = 0;

// قوالب الإشعارات اللي بتطلع من السيرفر: بتتجرب الأول، وأي جزء متغير جواها (اسم مادة، عنوان تكليف، اسم شخص) بيفضل زي ما هو
// إلا لو كان له ترجمة كاملة في القاموس (زي «إنذار أول»). كده اسم المادة مايتقطعش ويتترجم نصه.
export const NOTIF = {
  "«{0}» · آخر موعد للتسليم {1}": "“{0}” · Due {1}",
  "«{0}» حتى {1}": "“{0}” until {1}",
  "{0} · درجتك {1} من {2}": "{0} · Your mark: {1} out of {2}",
  "{0} · درجتك الجديدة {1} من {2}": "{0} · Your new mark: {1} out of {2}",
  "أُعلنت درجات «{0}»": "Marks released for “{0}”",
  "تكليف جديد في {0}": "New assignment in {0}",
  "تظلم جديد · «{0}»": "New grade appeal · “{0}”",
  "فُتح لك تظلم جديد · «{0}»": "A new grade appeal was opened for you · “{0}”",
  "يمكنك تقديم تظلم على درجة هذا التكليف من صفحته.": "You can appeal this assignment’s mark from its page.",
  "رُفض تظلمك في «{0}»": "Your grade appeal in “{0}” was rejected",
  "قُبل تظلمك في «{0}»": "Your grade appeal in “{0}” was accepted",
  "أصلح ملفه · «{0}»": "File fixed · “{0}”",
  "مشكلة في ملفك · «{0}»": "Problem with your file · “{0}”",
  "مشروعك مرفوض · «{0}»": "Your project was rejected · “{0}”",
  "توجّه لأستاذ المادة ({0}).": "See the course lecturer ({0}).",
  "التماس تسليم · «{0}»": "Late-submission request · “{0}”",
  "رُفض التماس التسليم · «{0}»": "Late-submission request rejected · “{0}”",
  "{0} ({1}) أعاد رفع ملفه. الملف مختلف عن الذي سُلِّم في الموعد؛ يُرجى مراجعته.": "{0} ({1}) re-uploaded their file. It differs from the one submitted on time; please review it.",
  "{0} ({1}) أعاد رفع ملفه. البصمة متطابقة: هو الملف نفسه الذي سُلِّم في الموعد.": "{0} ({1}) re-uploaded their file. The fingerprint matches: it is the same file submitted on time.",
  "{0} ({1}) أعاد رفع ملفه. لا توجد بصمة سابقة للمقارنة.": "{0} ({1}) re-uploaded their file. There is no earlier fingerprint to compare.",
  "تمت الموافقة على حسابك في Hadro": "Your Hadro account was approved",
  "لم تتم الموافقة على طلب حسابك": "Your account request was not approved",
  "ادخل الآن ببريدك الجامعي واختر كلمة السر.": "Sign in now with your university email and choose a password.",
  "طلب تسجيل جديد": "New sign-up request",
  "أُضفت إلى فريق مادة «{0}»": "You were added to the team of “{0}”",
  "مادة «{0}» أصبحت ضمن موادك": "“{0}” is now one of your courses",
  "أُضفت وفق الجدول الدراسي محاضرًا مشاركًا، وظهرت المادة في موادك.": "You were added as a co-lecturer per the timetable, and the course now appears in your courses.",
  "أُضفت وفق الجدول الدراسي معيدًا، وظهرت المادة في موادك.": "You were added as a teaching assistant per the timetable, and the course now appears in your courses.",
  "وفق الجدول الدراسي أنت المحاضر المسؤول عن هذه المادة، ويمكنك بدء المحاضرات وإنشاء التكليفات مباشرة.": "Per the timetable you are the lecturer in charge of this course, and you can start lectures and create assignments directly.",
  "رد على رسالتك: {0}": "Reply to your message: {0}",
  "رد جديد: {0}": "New reply: {0}",
  "مشكلة جديد: {0}": "New problem: {0}",
  "شكوى جديد: {0}": "New complaint: {0}",
  "استفسار جديد: {0}": "New question: {0}",
  "اقتراح جديد: {0}": "New suggestion: {0}",
  "{0} · {1} (طالب)": "{0} · {1} (Student)",
  "تصحيح: إنذار الغياب في {0}": "Correction: absence warning in {0}",
  "إنذار الغياب الذي وصلك في هذه المادة لم يعد صحيحًا بعد تعديل في سجل الحضور. ليس لديك أي غياب فيها، وحالتك الآن: منتظم.": "The absence warning you received in this course is no longer valid after a change to the attendance record. You have no absences in it, and your status is now: Regular.",
  "إنذار الغياب الذي وصلك في هذه المادة لم يعد صحيحًا بعد تعديل في سجل الحضور. غيابك الفعلي {0}، وحالتك الآن: {1}.": "The absence warning you received in this course is no longer valid after a change to the attendance record. Your actual absences: {0}, and your status is now: {1}.",
  "مرة واحدة": "once",
  "مرتان": "twice",
  "{0} مرات": "{0} times",
  "تذكير من مسؤول القسم · {0}": "Reminder from the department admin · {0}",
  "فُتح لك تسليم استثنائي": "An exceptional submission was opened for you",
  "أُزلت من مادة «{0}»": "You were removed from “{0}”",
  "أُزلت من فريق مادة «{0}»": "You were removed from the team of “{0}”",
  "وفق الجدول الدراسي أصبحت هذه المادة مع {0}.": "Per the timetable, this course is now with {0}.",
  "لم تعد هذه المادة مسندة إليك في الجدول الدراسي.": "This course is no longer assigned to you in the timetable.",
  "وفق آخر تعديل في الجدول الدراسي، لم تعد هذه المادة مسندة إليك.": "After the latest timetable change, this course is no longer assigned to you.",
  "{0} · درجتك الجديدة {1} من {2} · {3}": "{0} · Your new mark: {1} out of {2} · {3}",
  "{0} ({1}) · عذر مرضي ومرفق شهادة": "{0} ({1}) · Medical excuse, certificate attached",
  "{0} ({1}) · {2}. برجاء المتابعة والرد.": "{0} ({1}) · {2}. Please follow up and reply.",
  "{0} ({1}). برجاء المتابعة والرد.": "{0} ({1}). Please follow up and reply.",
  "{0} ({1}) · بانتظار الرد من {2}. برجاء المتابعة والرد.": "{0} ({1}) · awaiting a reply since {2}. Please follow up and reply.",
  "تنبيه من {0}: {1} في {2}": "Notice from {0}: {1} in {2}",
  "غبت {0} مرة. التزم بالحضور، فالغياب القادم له عواقب على المادة.": "You were absent {0} time(s). Keep attending; your next absence has consequences for this course.",
  "غبت {0} مرات. التزم بالحضور، فالغياب القادم له عواقب على المادة.": "You were absent {0} times. Keep attending; your next absence has consequences for this course.",
  "السبب: {0}": "Reason: {0}"
};

export function makeTranslator(EN, PRI = NOTIF) {
  const AR = /[؀-ۿ]/, norm = s => String(s).replace(/\s+/g, " ").trim();
  const ISO = v => AR.test(v) ? "⁨" + v + "⁩" : v;
  const pats = Object.keys(EN).filter(k => /\{\d+\}/.test(k)).map(k => {
    const parts = k.split(/\{(\d+)\}/), lits = [], idx = []; let skip = false;
    parts.forEach((p, i) => { if (i % 2) { if (skip) skip = false; else idx.push(+p); } else if (i && !p && i < parts.length - 1) skip = true; else lits.push(p); });
    return { lits, idx, en: EN[k], w: lits.join("").trim().length };
  }).filter(p => p.lits.slice(1, -1).every(l => l.trim())).sort((a, b) => b.w - a.w);
  const match = (s, L) => {
    if (!s.startsWith(L[0]) || !s.endsWith(L[L.length - 1])) return null;
    const caps = []; let pos = L[0].length;
    for (let i = 1; i < L.length - 1; i++) { const j = s.indexOf(L[i], pos); if (j < 0) return null; caps.push(s.slice(pos, j)); pos = j + L[i].length; }
    const end = s.length - L[L.length - 1].length; if (end < pos) return null;
    caps.push(s.slice(pos, end)); return caps;
  };
  const pri = Object.keys(PRI).filter(k => /\{\d+\}/.test(k)).map(k => ({ lits: k.split(/\{\d+\}/), idx: [...k.matchAll(/\{(\d+)\}/g)].map(m => +m[1]), en: PRI[k], w: k.replace(/\{\d+\}/g, "").trim().length })).sort((a, b) => b.w - a.w);
  // الجزء المتغير بيتترجم بس لو كان من الكلمات الثابتة دي؛ أي نص كتبه حد (عنوان رسالة، سبب) بيفضل زي ما اتكتب
  const VOCAB = ["إنذار أول", "إنذار ثانٍ", "إنذار ثالث ونهائي", "انسحاب إجباري", "منتظم", "مرة واحدة", "مرتان", "محاضر", "معيد"];
  const exact = v => VOCAB.includes(v) ? (PRI[v] ?? EN[v] ?? null) : /^\d+ مرات$/.test(v) ? v.replace(" مرات", " times") : null;
  const viaPri = s => {
    if (PRI[s] != null) return PRI[s];
    for (const P of pri) { const m = match(s, P.lits); if (!m) continue;
      return norm(P.en.replace(/\{(\d+)\}/g, (x, d) => { const v = norm(m[P.idx.indexOf(+d)] || ""); if (!AR.test(v)) return v; const t = exact(v); return t != null ? t : ISO(v); })); }
    return null;
  };
  const cache = new Map();
  const segs = (s, depth) => {
    if (depth > 1 || !s.includes(" · ")) return null;
    let any = false; const out = s.split(" · ").map(x => { const t = x && AR.test(x) ? tr(x, depth + 1) : null; if (t != null) { any = true; return t; } return AR.test(x) ? ISO(x) : x; });
    return any ? out.join(" · ") : null;
  };
  const tr = (s, depth = 0) => {
    if (cache.has(s)) return cache.get(s);
    let r = EN[s];
    if (r == null) { let fb = null; for (const P of pats) {
      const m = match(s, P.lits); if (!m) continue; let ok = true;
      const out = norm(P.en.replace(/\{(\d+)\}/g, (x, d) => { const j = P.idx.indexOf(+d); const v = j < 0 ? "" : norm(m[j] || ""); if (!AR.test(v)) return v; const t = depth < 2 ? tr(v, depth + 1) : null; if (t == null) ok = false; return t != null ? t : ISO(v); }));
      if (ok) { r = out; break; } if (fb == null) fb = out;
    } if (r == null && fb != null) r = segs(s, depth) || fb; }
    if (r == null) r = segs(s, depth);
    if (r == null) { const mm = /^(.*[^\s\d]) ([\d٠-٩]+|[↑↓▲▼])$/.exec(s); if (mm) { const t = tr(mm[1], depth + 1); if (t != null) r = t + " " + mm[2]; } }
    if (r === undefined) r = null;
    cache.set(s, r); return r;
  };
  // نص الإشعار ممكن يبقى كذا سطر: كل سطر يتترجم لوحده
  return text => { if (!text || !AR.test(text)) return text; return String(text).split("\n").map(line => { const k = norm(line); if (!k || !AR.test(k)) return line; const t = viaPri(k) ?? tr(k); return t != null ? t : line; }).join("\n"); };
}

export function parseDict(js) {
  const a = js.indexOf("HADRO_EN = {") + 11, b = js.lastIndexOf("}");
  return JSON.parse(js.slice(a, b + 1));
}

export async function englishTranslator(fetchFn = fetch) {
  if (cached && Date.now() - cachedAt < 15 * 60e3) return cached;
  const r = await fetchFn(DICT_URL + "?t=" + Math.floor(Date.now() / 900e3), { headers: { "Cache-Control": "no-cache" } });
  if (!r.ok) throw new Error("dict " + r.status);
  cached = makeTranslator(parseDict(await r.text())); cachedAt = Date.now();
  return cached;
}
