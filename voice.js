/*!
 * Hadro · نظام إدارة الحضور
 * © 2026 أحمد محمد راشد حامد (Ahmed Mohamed Rashed Hamed). جميع الحقوق محفوظة. All rights reserved.
 */
// Hadro — رصد الدرجات بالإملاء الصوتي: تحويل الكلام إلى (طالب، درجة أو درجات بالترتيب، بونص)، ومطابقة الاسم بكشف المادة
(function () {
  const HV = window.HV = {};

  /* ---------- تطبيع النص العربي ---------- */
  const norm = HV.norm = s => String(s || "")
    .replace(/[ً-ْٰـ]/g, "")           // التشكيل والتطويل
    .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
    .replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/[٫,،]/g, m => m === "٫" ? "." : " ")
    .replace(/(^|\s)عبد\s+ال/g, "$1عبدال")
    .toLowerCase().replace(/[^\p{L}\p{N}.\s]/gu, " ").replace(/\s+/g, " ").trim();

  /* ---------- الأعداد بالكلام (مصري وفصيح) ---------- */
  const UNITS = { "صفر": 0, "زيرو": 0, "واحد": 1, "واحده": 1, "اتنين": 2, "اثنين": 2, "اثنان": 2, "تلاته": 3, "ثلاثه": 3, "تلات": 3, "ثلاث": 3,
    "اربعه": 4, "اربع": 4, "خمسه": 5, "خمس": 5, "سته": 6, "ست": 6, "سبعه": 7, "سبع": 7, "تمانيه": 8, "تمنيه": 8, "ثمانيه": 8, "تمن": 8, "ثمان": 8,
    "تسعه": 9, "تسع": 9, "عشره": 10, "عشر": 10 };
  const TEENS = { "حداشر": 11, "احداشر": 11, "اتناشر": 12, "اطناشر": 12, "تلاتاشر": 13, "تلتاشر": 13, "اربعتاشر": 14, "اربعطاشر": 14,
    "خمستاشر": 15, "خمسطاشر": 15, "ستاشر": 16, "سطاشر": 16, "سبعتاشر": 17, "سبعطاشر": 17, "تمنتاشر": 18, "تمنطاشر": 18, "تسعتاشر": 19, "تسعطاشر": 19 };
  const TENS = { "عشرين": 20, "عشرون": 20, "تلاتين": 30, "ثلاثين": 30, "اربعين": 40, "خمسين": 50, "ستين": 60, "سبعين": 70, "تمانين": 80, "ثمانين": 80, "تسعين": 90 };
  const HUND = { "ميه": 100, "مايه": 100, "مائه": 100, "ميت": 100 };
  const FRAC = { "نص": .5, "النص": .5, "نصف": .5, "ربع": .25, "الربع": .25, "تلت": 1 / 3 };
  const strip = w => w.replace(/^و(?=\S{2,})/, "");
  // يقرأ عددًا يبدأ عند الكلمة i، ويُرجع {v, n} (القيمة وعدد الكلمات) أو null
  function readNumber(ws, i) {
    let w = ws[i]; if (w == null) return null;
    if (/^\d+(\.\d+)?$/.test(w)) {
      let v = parseFloat(w), n = 1;
      const f = ws[i + 1] && FRAC[strip(ws[i + 1])]; if (f && /^و/.test(ws[i + 1])) { v += f; n++; }
      return { v, n };
    }
    let v = null, n = 0;
    const take = (dict, word) => { const x = dict[word]; return x == null ? null : x; };
    let x = take(TEENS, w) ?? take(TENS, w) ?? take(HUND, w) ?? take(UNITS, w);
    if (x == null) {
      // «احدعشر/اثناعشر … عشر» بالفصحى: «ثلاثه عشر»
      return null;
    }
    v = x; n = 1;
    // «خمسه عشر» (فصحى) = 15
    if (UNITS[w] != null && UNITS[w] >= 1 && UNITS[w] < 10 && (ws[i + 1] === "عشر" || ws[i + 1] === "عشره")) { v = UNITS[w] + 10; n = 2; }
    // «خمسه وعشرين» = 25 · «ميه وعشره»
    for (;;) {
      const nx = ws[i + n]; if (!nx || !/^و/.test(nx)) break;
      const s = strip(nx), t = TENS[s] ?? UNITS[s] ?? TEENS[s];
      if (t != null && ((v < 10 && TENS[s] != null) || v >= 100)) { v += t; n++; continue; }
      if (FRAC[s] != null) { v += FRAC[s]; n++; }
      break;
    }
    return { v, n };
  }

  const BONUS = /^(بونص|بونس|بونيص|زياده|اضافي|اضافيه|والبونص|وبونص|وبونس|وزياده)$/;
  const SKIP = /^(الدرجه|درجه|درجته|درجتها|اخد|اخدت|خد|خدت|ياخد|تاخد|عليه|عليها|له|لها|يا|يعني|وبعدين|بعدين|الطالب|الطالبه|ده|دي|تمام|كده)$/;
  const ROWW = /^(رقم|نمره|نمرة|م)$/, CODEW = /^(كود|الكود|كوده)$/;
  // «… مرفوض»: بدل الدرجة، يظهر للطالب إن مشروعه مرفوض ويتوجّه لأستاذ المادة
  const REJ = /^(مرفوض|مرفوضه|مرفوضين|مرفوضا|رفض|ارفض|ارفضه|رفضته|اترفض|اترفضت)$/;

  // يحوّل نصًّا مسموعًا إلى قائمة {name, row, code, grade, grades, bonus, reject, raw}
  // درجات متتالية بعد الاسم («ستين خمسين ستين») تُحفظ في grades بنفس ترتيب قولها،
  // وgrade تبقى أولاها توافقًا مع التكليفات ذات الدرجة الواحدة.
  HV.parse = text => {
    const ws = norm(text).split(" ").filter(Boolean), out = [];
    let cur = { words: [], row: null, code: null, grade: null, grades: [], bonus: null, reject: false, raw: [] };
    const done = () => cur.grade != null || cur.reject;
    const flush = () => { if (done() && (cur.words.length || cur.row != null || cur.code != null)) out.push({ name: cur.words.join(" "), row: cur.row, code: cur.code, grade: cur.grade, grades: cur.grades.slice(), bonus: cur.bonus, reject: cur.reject, raw: cur.raw.join(" ") }); cur = { words: [], row: null, code: null, grade: null, grades: [], bonus: null, reject: false, raw: [] }; };
    for (let i = 0; i < ws.length;) {
      const w = ws[i];
      if (!done() && REJ.test(w) && (cur.words.length || cur.row != null || cur.code != null)) { cur.reject = true; cur.raw.push(w); i++; continue; }
      if (cur.reject && (REJ.test(w) || SKIP.test(w))) { i++; continue; }
      if (cur.grade == null && ROWW.test(w)) { const nb = readNumber(ws, i + 1); if (nb) { cur.row = Math.round(nb.v); cur.raw.push(w, ...ws.slice(i + 1, i + 1 + nb.n)); i += 1 + nb.n; continue; } }
      if (cur.grade == null && CODEW.test(w) && /^\d+$/.test(ws[i + 1] || "")) { cur.code = ws[i + 1]; cur.raw.push(w, ws[i + 1]); i += 2; continue; }
      if (BONUS.test(w) && cur.grade != null) {
        const nb = readNumber(ws, i + 1);
        if (nb) { cur.bonus = nb.v; cur.raw.push(w, ...ws.slice(i + 1, i + 1 + nb.n)); i += 1 + nb.n; continue; }
        i++; continue;
      }
      const nb = readNumber(ws, i);
      if (nb && cur.reject) { i += nb.n; continue; }
      if (nb && (cur.words.length || cur.row != null || cur.code != null) && cur.bonus == null) {
        // درجة تالية في نفس الجملة: تسكن في المشروع الفرعي التالي بالترتيب
        if (cur.grade == null) cur.grade = nb.v;
        cur.grades.push(nb.v); cur.raw.push(...ws.slice(i, i + nb.n)); i += nb.n;
        if ((ws[i] === "من") && readNumber(ws, i + 1)) { const m = readNumber(ws, i + 1); i += 1 + m.n; } // «سبعتاشر من عشرين»
        continue;
      }
      if (nb && cur.grade != null) { /* عدد بعد البونص بلا اسم جديد: نتجاهله */ i += nb.n; continue; }
      if (done()) flush();          // بداية اسم طالب جديد
      if (!SKIP.test(w)) { cur.words.push(w); cur.raw.push(w); }
      i++;
    }
    flush();
    return out;
  };

  // الرصد والعمل معروض قدامك (الطالب معروف): الكلام = درجة [+ بونص] أو «مرفوض» أو أمر تنقّل
  const CMD = [["next", /^(التالي|التاليه|بعده|بعدو|كمل|كملي|عدي|التانى|التاني)$/], ["prev", /^(السابق|السابقه|قبله|ارجع|رجوع)$/], ["save", /^(حفظ|احفظ|احفظي|سجل|سجلي|اعتمد)$/], ["clear", /^(امسح|امسحي|الغي|الغاء|غلط|لا)$/], ["stop", /^(وقف|قف|ايقاف|كفايه|خلاص)$/]];
  HV.parseOne = text => {
    const ws = norm(text).split(" ").filter(Boolean); if (!ws.length) return null;
    for (const w of ws) if (REJ.test(w)) return { reject: true };
    const p = HV.parse("طالب " + ws.join(" "))[0];
    if (p && p.grade != null) return { grade: p.grade, grades: p.grades, bonus: p.bonus };
    for (const w of ws) for (const [k, re] of CMD) if (re.test(strip(w)) || re.test(w)) return { cmd: k };
    if (ws.includes("اللي") || ws.includes("الي")) { if (ws.includes("بعده") || ws.includes("بعد")) return { cmd: "next" }; if (ws.includes("قبله") || ws.includes("قبل")) return { cmd: "prev" }; }
    return null;
  };

  /* ---------- جلسة سماع واحدة لعدة طلبة (الآيفون وإملاء لوحة المفاتيح) ----------
     النص يكبر طول الجلسة ولا يُمسح، فنتذكر ما اعتمدناه منه ونقرأ الجديد فقط.
     المقارنة بعد توحيد الأعداد («خمسة عشر» = «15») لأن المتصفح يعيد كتابة ما قيل قبل ذلك. */
  const tokens = text => {
    const ws = norm(text).split(" ").filter(Boolean), out = [];
    for (let i = 0; i < ws.length;) { const n = readNumber(ws, i); if (n) { out.push({ k: "#" + n.v, w: ws.slice(i, i + n.n).join(" ") }); i += n.n; } else { out.push({ k: ws[i], w: ws[i] }); i++; } }
    return out;
  };
  const keys = a => a.map(x => x.k).join(" ");
  const begins = (a, b) => b.length <= a.length && b.every((x, i) => x.k === a[i].k);
  // كم كلمة من أول a تقابل ما اعتُمد (b)، حتى لو تغيّرت كتابتها قليلًا
  const consumed = (a, b) => {
    if (!b.length) return 0; if (begins(a, b)) return b.length;
    let best = Math.min(a.length, b.length), cost = Infinity; const want = keys(b), end = b[b.length - 1].k;   // آخر درجة اعتُمدت علامة ثابتة: لا تُترك فتلتصق بالطالب التالي
    for (let k = Math.max(0, b.length - 2); k <= Math.min(a.length, b.length + 2); k++) { const c = lev(keys(a.slice(0, k)), want) + Math.abs(k - b.length) * .1 - (k && end[0] === "#" && a[k - 1].k === end ? 6 : 0); if (c < cost) { cost = c; best = k; } }
    return best;
  };
  HV.stream = () => {
    let base = 0, used = [], prev = [];
    const flat = R => R.slice(base).reduce((a, r) => a.concat(tokens(r.t)), []);
    const cutAt = (R, all) => used.length ? consumed(all, used) : prev.length > 1 && begins(all, prev) ? prev.length : 0;
    return {
      // R: [{t: النص, fin: نهائي؟}] · يُرجع ما لم يُعتمد بعد
      rest(R) {
        if (R.length < base) { base = 0; used = []; prev = []; }
        while (used.length && base < R.length - 1 && R[base].fin) { const n = consumed(tokens(R[base].t), used.slice(0, tokens(R[base].t).length)); prev = used.slice(0, n); used = used.slice(n); base++; }
        const all = flat(R); return all.slice(cutAt(R, all)).map(x => x.w).join(" ");
      },
      // يعتمد كل ما سُمع، إلا آخر keep كلمة (بداية اسم الطالب التالي)
      take(R, keep) { const all = flat(R); used = all.slice(0, all.length - (keep || 0)); }
    };
  };
  // عدد الكلمات بعد آخر درجة: بداية اسم لم يكتمل، فلا تضيع مع الجملة التي قبلها
  HV.tail = text => { const a = tokens(text); let n = 0; for (let i = a.length - 1; i >= 0; i--) { if (a[i].k[0] === "#" || REJ.test(a[i].w)) return n; if (SKIP.test(a[i].w) || BONUS.test(a[i].w)) return n; n++; } return 0; };

  /* ---------- مطابقة الاسم بكشف المادة ---------- */
  function lev(a, b) {
    if (a === b) return 0; const m = a.length, n = b.length; if (!m || !n) return m || n;
    let p = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
    return p[n];
  }
  const sim = (a, b) => 1 - lev(a, b) / Math.max(a.length, b.length);
  // roster: [{code, name}] بترتيب الكشف · يُرجع [{code, score}] مرتبة
  HV.match = (entry, roster) => {
    if (entry.row != null) { const e = roster[entry.row - 1]; return e ? [{ code: e.code, score: 1, by: "row" }] : []; }
    if (entry.code) { const hits = roster.filter(e => e.code === entry.code || e.code.endsWith(entry.code)); return hits.map(e => ({ code: e.code, score: hits.length === 1 ? 1 : .6, by: "code" })); }
    const h = norm(entry.name).split(" ").filter(w => w.length > 1);
    if (!h.length) return [];
    return roster.map(e => {
      const t = norm(e.name).split(" ").filter(w => w.length > 1);
      let tot = 0, last = -1, order = 0;
      h.forEach((w, k) => {
        let best = 0, at = -1;
        t.forEach((x, j) => { const s = Math.min(1, sim(w, x) + (w.length >= 3 && x.startsWith(w) ? .15 : 0)) * (j === k ? 1 : .85); if (s > best) { best = s; at = j; } });
        tot += best * (k === 0 ? 1.4 : 1);
        if (at > last) order++; last = at;
      });
      let score = tot / (h.length + .4);
      if (h.length > 1) score = score * .9 + .1 * (order / h.length);
      if (h.length === 1 && t.length) score *= .92;   // اسم واحد فقط: ثقة أقل
      return { code: e.code, score: Math.round(score * 100) / 100, by: "name" };
    }).sort((a, b) => b.score - a.score).slice(0, 4);
  };
  // مؤكد إذا كان الأول واضحًا والفرق عن الثاني كبيرًا
  HV.sure = c => !!c[0] && c[0].score >= .8 && (!c[1] || c[0].score - c[1].score >= .12);
  HV.supported = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition);
})();
