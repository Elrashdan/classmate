// إطار شاشات الدخول: بطاقة حاضر، ثم بطاقة الخطوة. الحقول والأوامر تبقى في صفحتها، وهذا الملف يرسم ما حولها.
(function () {
  "use strict";
  if (!window.HX || !HX.on) return;
  const HXIN = window.HXIN = {}, esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const L2 = (ar, en) => CM.lang === "en" ? en : ar, I = n => HX.icon(n);
  const PLACE = { stu: () => L2("بوابة الطالب", "Student entrance"), staff: () => L2("أعضاء هيئة التدريس", "Teaching staff"), "": () => L2("الحضور والتكليفات الجامعية", "Attendance and assignments") };
  // o: who، pose، chip، title، sub، note:{ic,t}، steps:{l,at}، dark، big (البداية: الروبوت كبير على الهاتف أيضًا)
  HXIN.open = o => `<div id="hxin" class="hxin${o.dark ? " dk1" : ""}${o.big ? " big" : ""}"><header><span class="hxin-bk"></span>${HX.mark()}<div><b data-keep>${L2("حاضرو", "Hadro")}</b><small>${PLACE[o.who || ""]()}</small></div>
    ${o.steps ? `<ol class="hxin-st">${o.steps.l.map((t, i) => `<li class="${i === o.steps.at ? "on" : i < o.steps.at ? "ok" : ""}"><i>${i < o.steps.at ? I("check") : i + 1}</i><span>${t}</span></li>`).join("")}</ol>` : ""}${CM.langBtn("nu-b wh hxin-lg") || ""}</header>
    <div class="hxin-g"><aside>${HDS.R(o.pose || "wave", "hxin-r", o.anim)}<div class="hxin-b">${o.chip ? `<em>${o.chip}</em>` : ""}<h1>${o.title}</h1>${o.sub ? `<p>${o.sub}</p>` : ""}</div>${o.note ? `<div class="hxin-n">${I(o.note.ic)}<span>${o.note.t}</span></div>` : ""}</aside><div class="hxin-f">`;
  HXIN.close = () => "</div></div></div>";
  // زر الرجوع الذي رسمته الخطوة ينتقل إلى أعلى الشاشة بأمره نفسه
  HXIN.after = root => {
    const g = root.querySelector("#hxin"); if (!g) return;
    const b = g.querySelector("#chBack,#rfBack,#rsBack,#mvBack,#iaBack,#lgBack"), at = g.querySelector(".hxin-bk"); if (b && at) { const t = b.textContent.trim(); b.className = "nu-b wh hxin-back"; b.removeAttribute("style"); b.innerHTML = I("arrow_back") + `<span>${esc(t && t.length < 14 ? t : L2("رجوع", "Back"))}</span>`; if (t) b.setAttribute("aria-label", t); at.replaceWith(b); }
    (document.scrollingElement || document.body).scrollTop = 0; g.closest(".main") && (g.closest(".main").scrollTop = 0);
  };
  HXIN.role = (o) => `<${o.tag} class="hxin-role" ${o.a}><i class="${o.k}">${I(o.ic)}</i><span><b>${o.t}</b><small>${o.s}</small></span><i class="go">${I("arrow_back")}</i></${o.tag.split(" ")[0]}>`;
  HXIN.who = on => `<nav class="hxin-who" aria-label="${L2("نوع الحساب", "Kind of account")}">${[["staff", L2("هيئة التدريس", "Staff"), "staff.html"], ["stu", L2("طالب", "Student"), "./"], ["pg", L2("دراسات عليا", "Postgrad"), "pg.html"]].map(([k, t, h]) => k === on ? `<span aria-current="page">${t}</span>` : `<a href="${h}" data-who="${k}">${t}</a>`).join("")}</nav>`;
})();
