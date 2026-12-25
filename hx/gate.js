// إطار شاشات الدخول: بطاقة حاضر، ثم بطاقة الخطوة. الحقول والأوامر تبقى في صفحتها، وهذا الملف يرسم ما حولها.
(function () {
  "use strict";
  if (!window.HX || !HX.on) return;
  const HXIN = window.HXIN = {}, esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const L2 = (ar, en) => CM.lang === "en" ? en : ar, I = n => HX.icon(n);
  const PLACE = { stu: () => L2("بوابة الطالب", "Student entrance"), staff: () => L2("أعضاء هيئة التدريس", "Teaching staff"), pg: () => L2("الدراسات العليا", "Postgraduate studies"), "": () => L2("الحضور والتكليفات الجامعية", "Attendance and assignments") };
  // o: who، pose، chip، title، sub، note:{ic,t}، steps:{l,at}، dark، big (البداية: الروبوت كبير على الهاتف أيضًا)
  HXIN.open = o => `<div id="hxin" class="hxin${o.dark ? " dk1" : ""}${o.big ? " big" : ""}"><header><span class="hxin-bk"></span>${HX.mark()}<div><b data-keep>${L2("حاضرو", "Hadro")}</b><small>${PLACE[o.who || ""]()}</small></div>
    ${o.steps ? `<ol class="hxin-st">${o.steps.l.map((t, i) => `<li class="${i === o.steps.at ? "on" : i < o.steps.at ? "ok" : ""}"><i>${i < o.steps.at ? I("check") : i + 1}</i><span>${t}</span></li>`).join("")}</ol>` : ""}${CM.langBtn("nu-b wh hxin-lg") || ""}${o.out ? `<button type="button" class="nu-b wh" id="out">${I("logout")}<span>${L2("خروج", "Sign out")}</span></button>` : ""}</header>
    <div class="hxin-g"><aside>${o.move ? HDS.M(o.move, "hxin-r mv") : HDS.R(o.pose || "wave", "hxin-r", o.anim)}<div class="hxin-b">${o.chip ? `<em>${o.chip}</em>` : ""}<h1>${o.title}</h1>${o.sub ? `<p>${o.sub}</p>` : ""}</div>${o.why ? `<ul class="hxin-w">${o.why.map(([i, t]) => `<li>${I(i)}<span>${t}</span></li>`).join("")}</ul>` : ""}${o.note ? `<div class="hxin-n">${I(o.note.ic)}<span>${o.note.t}</span></div>` : ""}</aside><div class="hxin-f">`;
  HXIN.close = () => "</div></div></div>";
  // زر الرجوع الذي رسمته الخطوة ينتقل إلى أعلى الشاشة بأمره نفسه
  HXIN.after = root => {
    const g = root.querySelector("#hxin"); if (!g) return;
    const b = g.querySelector("#chBack,#rfBack,#rsBack,#mvBack,#iaBack,#lgBack,#aBack"), at = g.querySelector(".hxin-bk"); if (b && at) { const t = b.textContent.trim(); b.className = "nu-b wh hxin-back"; b.removeAttribute("style"); b.innerHTML = I("arrow_back") + `<span>${esc(t && t.length < 14 ? t : L2("رجوع", "Back"))}</span>`; if (t) b.setAttribute("aria-label", t); at.replaceWith(b); }
    (document.scrollingElement || document.body).scrollTop = 0; g.closest(".main") && (g.closest(".main").scrollTop = 0);
  };
  HXIN.role = (o) => `<${o.tag} class="hxin-role" ${o.a}><i class="${o.k}">${I(o.ic)}</i><span><b>${o.t}</b><small>${o.s}</small></span><i class="go">${I("arrow_back")}</i></${o.tag.split(" ")[0]}>`;
  // خطوات ما بعد الدخول (البصمة، الإشعارات، «حسابك جاهز») فوق الشاشة كلها. o: {cur, t, p, act, hint, msg, skip, at, tot, done}
  HXIN.gate = o => { const pk = o.cur === "pk", W = pk ? [["qr_code_2", L2("تؤكد أنك أنت من يسجّل حضورك.", "It proves that you are the one registering.")], ["lock_reset", L2("ترجع بها إلى حسابك لو فقدت الاتصال بهاتفك.", "It brings your account back if this phone loses it.")], ["shield", L2("تبقى البصمة داخل هاتفك ولا تُرسل إلينا.", "The fingerprint stays on your phone and is never sent to us.")]]
      : [["calendar_month", L2("تعرف فور بدء المحاضرة، فلا يفوتك التسجيل.", "You know when a lecture opens, so you never miss it.")], ["assignment", L2("تصلك مواعيد التسليم والدرجات.", "Deadlines and marks reach you.")]];
    return `<div class="pgate sgate hxin-over" id="sgate" role="dialog" aria-modal="true" aria-labelledby="sgT">` + HXIN.open(o.done ? { who: "stu", big: 1, pose: "joy", anim: 1, chip: L2("تم بنجاح", "Done"), title: L2("حسابك جاهز!", "Your account is ready!"), sub: L2("هذا الهاتف هو هاتفك المسجّل في حاضرو.", "This is your registered phone in Hadro.") }
      : { who: "stu", pose: "tablet", move: pk ? "" : "phone", chip: pk ? L2("خطوة مطلوبة لحماية حضورك", "A needed step to protect attendance") : L2("خطوة أخيرة", "One last step"), title: pk ? L2("لماذا البصمة؟", "Why the fingerprint?") : L2("لماذا الإشعارات؟", "Why notices?"), why: W })
      + (o.tot > 1 && !o.done ? `<div class="hxin-p" aria-label="${L2(`الخطوة ${o.at} من ${o.tot}`, `Step ${o.at} of ${o.tot}`)}"><span>${L2(`الخطوة ${o.at} من ${o.tot}`, `Step ${o.at} of ${o.tot}`)}</span>${Array.from({ length: o.tot }, (_, i) => `<i class="${i < o.at ? "on" : ""}"></i>`).join("")}</div>` : "")
      + `<h2 id="sgT">${o.t}</h2><p>${o.p}</p>${o.hint && !o.done ? `<div class="hxin-h">${I(pk ? "fingerprint" : "notifications")}<p>${o.hint}</p></div>` : ""}${o.msg ? `<p class="msg bad" role="alert">${o.msg}</p>` : ""}<div class="hxin-ga">${o.act}</div>${o.skip || ""}` + HXIN.close() + "</div>"; };
  HXIN.who = on => `<nav class="hxin-who" aria-label="${L2("نوع الحساب", "Kind of account")}">${[["staff", L2("هيئة التدريس", "Staff"), "staff.html"], ["stu", L2("طالب", "Student"), "./"], ["pg", L2("دراسات عليا", "Postgrad"), "pg.html"]].map(([k, t, h]) => k === on ? `<span aria-current="page">${t}</span>` : `<a href="${h}" data-who="${k}">${t}</a>`).join("")}</nav>`;
})();
