// إطار شاشات الدخول: بطاقة حاضر، ثم بطاقة الخطوة. الحقول والأوامر تبقى في صفحتها، وهذا الملف يرسم ما حولها.
(function () {
  "use strict";
  if (!window.HX || !HX.on) return;
  const HXIN = window.HXIN = {}, esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const L2 = (ar, en) => CM.lang === "en" ? en : ar, I = n => HX.icon(n);
  const PLACE = { stu: () => L2("بوابة الطالب", "Student entrance"), staff: () => L2("أعضاء هيئة التدريس", "Teaching staff"), pg: () => L2("الدراسات العليا", "Postgraduate studies"), "": () => L2("الحضور والتكليفات الجامعية", "Attendance and assignments") };
  // o: who، pose، chip، title، sub، note:{ic,t}، steps:{l,at}، dark، big (البداية: الروبوت كبير على الهاتف أيضًا)
  const head = o => `<header><span class="hxin-bk"></span>${HX.mark()}<div><b data-keep>${L2("حاضرو", "Hadro")}</b><small>${PLACE[o.who || ""]()}</small></div>
    ${o.steps ? `<ol class="hxin-st">${o.steps.l.map((t, i) => `<li class="${i === o.steps.at ? "on" : i < o.steps.at ? "ok" : ""}"><i>${i < o.steps.at ? I("check") : i + 1}</i><span>${t}</span></li>`).join("")}</ol>` : ""}${CM.langBtn("nu-b wh hxin-lg") || ""}${o.out ? `<button type="button" class="nu-b wh" id="out">${I("logout")}<span>${L2("خروج", "Sign out")}</span></button>` : ""}</header>`;
  // رسمات تنتهي عند الخصر: لا تقف وحدها أبدًا، بل خلف حافة الفقاعة أو البطاقة
  const HALF = { phone: 1, win: 1, hello: 1, scan2: 1, peek: 1 };
  // دخول الطالب: يقف ويرمش وينظر إلى الخانات. الخانات بجانبه على العريض، والفقاعة بجانبه على الهاتف، فلكل جهة رسماتها
  const glance = () => { const en = CM.lang === "en", e = quiet() ? ".still.webp" : ".webp", n = l => `art/h-glance${l ? "-l" : ""}${e}`; return `<picture><source media="(min-width:900px),(max-height:499px) and (min-width:600px)" srcset="${n(!en)}"><img class="hxin-r mv" src="${n(en)}" width="233" height="421" alt=""></picture>`; };
  // خلفية كل شاشات الترحيب والدخول: مكان مرسوم من عالم حكاية الطلبة وبألوانها. hi الحرم، st المدرج، pg الحرم من أعلى
  const SCN = { stu: "hi", "": "hi", staff: "st", pg: "pg" };
  HXIN.scene = who => `<picture class="scn" aria-hidden="true"><source media="(min-aspect-ratio:1/1)" srcset="hx/bg-${SCN[who] || "hi"}-w.webp"><img src="hx/bg-${SCN[who] || "hi"}-t.webp" alt="" decoding="sync"></picture>`;
  // لوحة مانجا خلف حاضر في شاشات الدخول: إطار حبر مائل ولون واحد وخطوط تركيز، فيظهر من الخلفية المرسومة بألوانه نفسها. رأسه يخرج من أعلاها
  const RAYS = Array.from({ length: 30 }, (_, i) => { const a = i * 12 + [0, 4, -3, 2, -5][i % 5], w = [2.2, 1.1, 1.7][i % 3], r = [62, 74, 67, 80][i % 4], P = (d, q) => `${(100 + Math.cos(d * Math.PI / 180) * q).toFixed(1)} ${(104 + Math.sin(d * Math.PI / 180) * q).toFixed(1)}`; return `M${P(a, r)}L${P(a - w, 160)}L${P(a + w, 160)}Z`; }).join("");
  const PANEL = `<svg class="hxin-pn" viewBox="0 0 200 200" preserveAspectRatio="none" aria-hidden="true"><clipPath id="hxPn"><path d="M10 14L194 3L188 197L3 197Z"/></clipPath><g clip-path="url(#hxPn)"><path class="bg" d="M0 0H200V200H0Z"/><path class="ry" d="${RAYS}"/></g><path class="ed" d="M10 14L194 3L188 197L3 197Z"/></svg>`;
  HXIN.open = o => `<div id="hxin" class="hxin${o.big ? " big" : ""}${o.plain ? "" : " wld"}">${o.plain ? "" : HXIN.scene(o.who || "")}${head(o)}
    <div class="hxin-g"><aside>${o.plain ? "" : PANEL}${o.move === "glance" ? glance() : o.move ? HDS.M(o.move, "hxin-r mv" + (HALF[o.move] ? " half" : "")) : HDS.R(o.pose || "wave", "hxin-r", o.anim)}<div class="hxin-b">${o.chip ? `<em>${o.chip}</em>` : ""}<h1>${o.title}</h1>${o.sub ? `<p>${o.sub}</p>` : ""}</div>${o.why ? `<ul class="hxin-w">${o.why.map(([i, t]) => `<li>${I(i)}<span>${t}</span></li>`).join("")}</ul>` : ""}${o.note ? `<div class="hxin-n">${I(o.note.ic)}<span>${o.note.t}</span></div>` : ""}</aside><div class="hxin-f">`;
  HXIN.close = () => "</div></div></div>";
  /* حاضر المرسوم رسمة رسمة (hx/hi.webp، 25 رسمة 440×396، 12 في الثانية): يصعد من خلف البطاقة، ثم يلوّح ما دامت الشاشة مفتوحة */
  const FW = 440, FH = 396, RISE = [0, 1, 2, 3, 4, 4, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14], UP = 9, WAVE = [15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 23, 22, 21, 20, 19, 18, 17, 16];
  const quiet = () => HX.still ? HX.still() : document.documentElement.dataset.motion === "off" || matchMedia("(prefers-reduced-motion:reduce)").matches;
  let sheet = null, timer = 0, at = 0;
  const load = () => sheet = sheet || new Promise((ok, no) => { const m = new Image(); m.onload = () => ok(m); m.onerror = () => { sheet = null; no(); }; m.src = "hx/hi.webp"; });
  const hi = (cls, up) => `<canvas class="${cls} hi-c" width="${FW}" height="${FH}" data-hi="${up ? "wave" : "rise"}" aria-hidden="true"></canvas>`;
  const play = root => {
    const c = root.querySelector("canvas[data-hi]"), g = c && c.closest("#hxin"); if (!c) return;
    clearInterval(timer); const rise = c.dataset.hi === "rise" && !quiet(), x = c.getContext("2d"), talk = () => g.classList.add("on"), put = (m, f) => { x.clearRect(0, 0, FW, FH); x.drawImage(m, f % 5 * FW, (f / 5 | 0) * FH, FW, FH, 0, 0, FW, FH); };
    if (!rise) talk(); else { at = 0; setTimeout(talk, 1600); }   // الكلام والاختيارات لا تنتظر الصورة إن تأخرت
    load().then(m => { if (!c.isConnected) return; if (quiet()) return put(m, 19);
      let k = rise ? 0 : RISE.length + at; const step = () => { if (!c.isConnected) return clearInterval(timer); if (k < RISE.length) { put(m, RISE[k]); if (k === UP) talk(); } else { at = (k - RISE.length) % WAVE.length; put(m, WAVE[at]); } k++; };
      clearInterval(timer); step(); timer = setInterval(step, 84); }, talk);
  };
  // الترحيب المبدئي للكل: حاضر يصعد ويسأل، والزائر يختار مساره. o: {again: عاد إليها فلا يصعد من جديد, foot}
  HXIN.hello = o => `<div id="hxin" class="hxin hello wld">${HXIN.scene("")}${head({})}<div class="hxin-g"><aside>${hi("hxin-r", o.again)}<div class="hxin-b"><p>${L2("أهلًا وسهلًا، أنا حاضر، وهذا حاضرو.", "Welcome. I'm Hader, and this is Hadro.")}</p><h1>${L2("وأنت؟", "And you?")}</h1></div></aside>
    <div class="hxin-f"><div class="hxin-rs">${HXIN.role({ tag: "a", a: 'href="staff.html" data-role="staff"', k: "", ic: "badge", t: L2("عضو هيئة تدريس", "Teaching staff"), s: L2("الأساتذة والمعيدون", "Professors and teaching assistants") })
      + HXIN.role({ tag: "button", a: 'type="button" id="chUg"', k: "", ic: "school", t: L2("طالب", "Student"), s: L2("مرحلة البكالوريوس", "Undergraduate") })
      + HXIN.role({ tag: "a", a: 'href="pg.html" data-role="pg"', k: "", ic: "menu_book", t: L2("طالب دراسات عليا", "Postgraduate student"), s: L2("الدبلوم والماجستير والدكتوراه", "Diploma, master's and PhD") })}</div>${o.foot}</div></div></div>`;
  // الخروج من مسار إلى سؤال «وأنت؟»: ننسى الاختيار القديم
  document.addEventListener("click", e => { if (e.target.closest && e.target.closest("[data-hi-back]")) try { localStorage.removeItem("cm_role"); } catch (x) {} }, true);
  HXIN.back = () => `<a class="hxin-ln" id="chBack" href="./" data-hi-back>${L2("رجوع", "Back")}</a>`;
  // زر الرجوع الذي رسمته الخطوة ينتقل إلى أعلى الشاشة بأمره نفسه
  HXIN.after = root => {
    const g = root.querySelector("#hxin"); if (!g) return; play(g);
    const b = g.querySelector("#chBack,#rfBack,#rsBack,#mvBack,#iaBack,#lgBack,#aBack"), at = g.querySelector(".hxin-bk"); if (b && at) { const t = b.textContent.trim(); b.className = "nu-b wh hxin-back"; b.removeAttribute("style"); b.innerHTML = I("arrow_back") + `<span>${esc(t && t.length < 14 ? t : L2("رجوع", "Back"))}</span>`; if (t) b.setAttribute("aria-label", t); at.replaceWith(b); }
    (document.scrollingElement || document.body).scrollTop = 0; g.closest(".main") && (g.closest(".main").scrollTop = 0);
  };
  HXIN.role = (o) => `<${o.tag} class="hxin-role" ${o.a}><i class="${o.k}">${I(o.ic)}</i><span><b>${o.t}</b><small>${o.s}</small></span><i class="go">${I("arrow_back")}</i></${o.tag.split(" ")[0]}>`;
  // خطوات ما بعد الدخول (البصمة، الإشعارات، «حسابك جاهز») فوق الشاشة كلها. o: {cur, t, p, act, hint, msg, skip, at, tot, done}
  HXIN.gate = o => { const pk = o.cur === "pk", W = pk ? [["qr_code_2", L2("تؤكد أنك أنت من يسجّل حضورك.", "It proves that you are the one registering.")], ["lock_reset", L2("ترجع بها إلى حسابك لو فقدت الاتصال بهاتفك.", "It brings your account back if this phone loses it.")], ["shield", L2("تبقى البصمة داخل هاتفك ولا تُرسل إلينا.", "The fingerprint stays on your phone and is never sent to us.")]]
      : [["calendar_month", L2("تعرف فور بدء المحاضرة، فلا يفوتك التسجيل.", "You know when a lecture opens, so you never miss it.")], ["assignment", L2("تصلك مواعيد التسليم والدرجات.", "Deadlines and marks reach you.")]];
    return `<div class="pgate sgate hxin-over" id="sgate" role="dialog" aria-modal="true" aria-labelledby="sgT">` + HXIN.open(o.done ? { plain: 1, who: "stu", big: 1, pose: "joy", anim: 1, chip: L2("تم بنجاح", "Done"), title: L2("حسابك جاهز!", "Your account is ready!"), sub: L2("هذا الهاتف هو هاتفك المسجّل في حاضرو.", "This is your registered phone in Hadro.") }
      : { plain: 1, who: "stu", pose: "tablet", move: pk ? "" : "phone", chip: pk ? L2("خطوة مطلوبة لحماية حضورك", "A needed step to protect attendance") : L2("خطوة أخيرة", "One last step"), title: pk ? L2("لماذا البصمة؟", "Why the fingerprint?") : L2("لماذا الإشعارات؟", "Why notices?"), why: W })
      + (o.tot > 1 && !o.done ? `<div class="hxin-p" aria-label="${L2(`الخطوة ${o.at} من ${o.tot}`, `Step ${o.at} of ${o.tot}`)}"><span>${L2(`الخطوة ${o.at} من ${o.tot}`, `Step ${o.at} of ${o.tot}`)}</span>${Array.from({ length: o.tot }, (_, i) => `<i class="${i < o.at ? "on" : ""}"></i>`).join("")}</div>` : "")
      + `<h2 id="sgT">${o.t}</h2><p>${o.p}</p>${o.hint && !o.done ? `<div class="hxin-h">${I(pk ? "fingerprint" : "notifications")}<p>${o.hint}</p></div>` : ""}${o.msg ? `<p class="msg bad" role="alert">${o.msg}</p>` : ""}<div class="hxin-ga">${o.act}</div>${o.see || ""}${o.skip || ""}` + HXIN.close() + "</div>"; };
})();
