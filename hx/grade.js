// شكل التصحيح وكشف الدرجات والرصد بالصوت (الشكل الجديد).
// التصحيح والصوت وصفحة التكليف: رسم فقط، والعمل نفسه في staff.html بالمعرّفات ذاتها. كشف المادة ونافذة الاستيراد هنا كاملان.
(function () {
  "use strict";
  if (!window.HX || !HX.on) return;
  const HXG = window.HXG = {}, I = (n, c) => HX.icon(n, c), L2 = (ar, en) => CM.lang === "en" ? en : ar;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const own = t => `<bdi data-keep dir="auto">${esc(t)}</bdi>`, nb = s => `<span class="num" dir="ltr">${s}</span>`;
  const g2 = n => n == null || n === "" || !isFinite(Number(n)) ? "" : String(Math.round(Number(n) * 100) / 100);
  const num = v => { const s = CM.normDigits(v == null ? "" : String(v)).replace("٫", ".").replace(",", ".").trim(); return s === "" ? null : /^\d+(\.\d+)?$/.test(s) ? +s : NaN; };
  const bad = (v, max) => { const n = num(v); return n !== null && !(n >= 0 && n <= max); };
  const ini = n => { const p = String(n || "").trim().replace(/^(د\.|أ\.د\.|م\.)\s*/, "").split(/\s+/); return ((p[0] || "؟").charAt(0) + (p[1] ? " " + p[1].charAt(0) : "")); };
  const cn = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : n + " " + (n < 11 ? few : many);
  // لون الدرجة: ممتازة أو متوسطة أو ضعيفة أو لم تُرصد
  const tone = p => p == null ? "no" : p >= .9 ? "top" : p >= .7 ? "warn" : "bad";
  const phone = () => !matchMedia("(min-width:600px) and (min-height:500px)").matches;
  const range = max => L2("الدرجة من 0 إلى ", "The mark is from 0 to ") + g2(max);
  const day = d => d ? new Date(d).toLocaleDateString(CM.LOC, { day: "numeric", month: L2("long", "short") }) : "";
  const hader = b => b ? `<button type="button" class="nu-ib hxg-hd" data-hader aria-label="اسأل حاضر">${HX.face()}</button>` : "";

  /* ---------- عرض العمل وتصحيحه ---------- */
  HXG.frame = v => `<div class="hxg">
    <header class="hxg-top">
      <button type="button" class="hxg-b" id="grClose" aria-label="العودة للتكليف">${I("arrow_back", "bk wd")}${I("close", "ph")}<span class="xl">العودة للتكليف</span></button>
      ${v.name ? `<span class="hxg-av wd" data-keep aria-hidden="true">${esc(ini(v.name))}</span>` : ""}
      <div class="hxg-who"><div><h1 id="grName" data-keep dir="auto">${esc(v.name || v.task)}</h1><span class="hxg-n" id="grN"></span></div><p>${own(v.task)}<span class="wd"> • ${own(v.course)}${v.grp ? ` (${L2("مجموعة", "group")} ${own(v.grp)})` : ""}</span></p></div>
      <button type="button" class="hxg-b" data-prevw ${v.name ? "" : "disabled"}>${I("folder_special", "ac")}<span class="wd">عرض المشاريع السابقة</span><span class="ph">السابقة</span></button>
      <button type="button" class="hxg-b sq" id="grPrevB" aria-label="الطالب السابق">${I("chevron_left", "bk")}<span class="xl">السابق</span></button>
      <button type="button" class="hxg-b sq" id="grNext" aria-label="الطالب التالي"><span class="xl">التالي</span>${I("chevron_left", "dir")}</button>
      <details class="hxg-mn gx-menu"><summary class="hxg-b sq" aria-label="خيارات التصحيح">${I("more_vert")}</summary><div>
        <label><span>من يظهر</span><select id="grF">${[["sub", "من سلّموا"], ["ungraded", "سلّموا ولم تُرصد درجاتهم بعد"], ["all", "كل الطلبة"]].map(([k, l]) => `<option value="${k}" ${v.f === k ? "selected" : ""}>${l}</option>`).join("")}</select></label>
        <a id="grOpenNew" target="_blank" rel="noopener" hidden>${I("open_in_new")}<span>فتح العمل في نافذة جديدة</span></a></div></details>
    </header>
    <main class="hxg-main">
      <section class="hxg-card">
        <div class="hxg-fh"><i>${I("description")}</i><div class="hxg-fn"><b data-keep dir="auto">${esc(v.file)}</b>${v.meta ? `<small>${v.meta}</small>` : ""}</div>${v.state ? HX.badge(v.state[1], v.state[0]) : ""}<span id="grChips"></span>
          <div class="hxg-z">${v.url ? `<button type="button" class="nu-ib" data-zoom="-1" aria-label="تصغير" disabled>${I("zoom_out")}</button><button type="button" class="nu-ib" data-zoom="1" aria-label="تكبير">${I("zoom_in")}</button><button type="button" class="nu-ib" data-full aria-pressed="false" aria-label="ملء الشاشة">${I("fullscreen", "a")}${I("fullscreen_exit", "b")}</button>` : ""}</div></div>
        <div class="hxg-prev" id="grPrev"></div>
      </section>
      <section class="hxg-dock" id="grSide" aria-label="درجة الطالب"></section>
    </main>
    <div class="hxg-ask" id="grAsk" hidden></div></div>`;
  HXG.dock = v => `${v.msg}${v.refused ? `<div class="hxg-ref">${I("event_busy")}<span><b>${v.refused}</b> <small>لن تُرصد درجته إلا إذا قبلت عذره.</small></span><button type="button" class="nu-b" id="grExc">قبول بعذر</button></div>` : ""}
    ${v.vcOn ? `<div class="hxg-hear"><span class="hxg-wave" aria-hidden="true">${"<i></i>".repeat(7)}</span><p id="grVcTxt" role="status">${v.vcTxt}</p></div>` : ""}
    <div class="hxg-d${v.parts ? " sp" : ""}">
      ${v.parts ? `<div class="hxg-ps">${v.parts.map((p, i) => `<label><span data-keep dir="auto" title="${esc(p.name)}">${esc(p.name)}</span><span class="hxg-num"><input type="text" class="grP" data-pi="${i}" inputmode="decimal" autocomplete="off" value="${esc(p.val)}" aria-label="${esc(p.name)} ${L2("من", "out of")} ${g2(p.max)}"><small>/ ${g2(p.max)}</small></span></label>`).join("")}</div><input type="text" id="grG" value="${esc(v.grade)}" hidden>`
      : `<div class="hxg-s"><button type="button" class="hxg-b sq" data-nudge="-1" aria-label="أنقص درجة">${I("remove")}</button><label class="hxg-num"><input type="text" id="grG" inputmode="decimal" autocomplete="off" value="${esc(v.grade)}" placeholder="—" aria-label="${L2("الدرجة من", "Mark out of")} ${g2(v.max)}"><small>/ ${g2(v.max)}</small></label><button type="button" class="hxg-b sq" data-nudge="1" aria-label="زد درجة">${I("add")}</button></div>
      <input type="range" id="grR" min="0" max="${v.max}" step="${v.max > 40 ? 1 : .5}" value="${esc(num(v.grade) || 0)}" aria-label="الدرجة بالسحب">`}
      <span class="hxg-t" ${v.parts ? "" : "hidden"}><small>المجموع</small> <b id="grT"></b></span>
      <div class="hxg-ab"><button type="button" class="hxg-b" id="grVc" aria-pressed="${v.vcOn}">${v.vcOn ? HX.bars() : I("mic", "ac")}<span class="wd">${v.vcOn ? "أوقف الاستماع" : "رصد بالصوت"}</span><span class="ph">${v.vcOn ? "إيقاف" : "صوت"}</span></button><button type="button" class="hxg-b" id="grDetB" aria-expanded="${v.det}">${I("edit_note")}<span class="wd">إضافة ملاحظة</span><span class="ph">ملاحظة</span>${v.note ? `<i class="dot" title="${L2("توجد ملاحظة", "Has a note")}"></i>` : ""}</button></div>
      <button type="button" class="hxg-ok" id="grSave">${I("check_circle")}<span>اعتماد الدرجة والانتقال للتالي</span></button>
    </div>
    <div class="hxg-det" ${v.det ? "" : "hidden"}><div role="dialog" aria-label="ملاحظة للطالب">
      <header><h2>ملاحظة للطالب</h2><button type="button" class="nu-ib" id="grDetX" aria-label="إغلاق">${I("close")}</button></header>
      ${v.said ? `<p class="hxg-say">${L2("ملاحظة الطالب:", "The student's note:")} ${own("«" + v.said + "»")}</p>` : ""}
      <textarea id="grFb" maxlength="2000" rows="3" aria-label="ملاحظة للطالب" placeholder="${CM.t("اكتب ملاحظتك على هذا العمل…")}">${esc(v.note)}</textarea>
      ${v.quick.length ? `<div class="hxg-q" role="group" aria-label="درجات سريعة"><small>درجات سريعة</small><div>${v.quick.map(q => `<button type="button" class="nu-b" data-q="${q}">${nb(g2(q))}</button>`).join("")}</div></div>` : ""}
      <label class="hxg-bn"><span>بونص</span><input type="text" id="grB" inputmode="decimal" autocomplete="off" placeholder="0" value="${esc(v.bonus)}"></label>
      ${v.extra ? `<div class="hxg-x">${v.extra}</div>` : ""}
      <button type="button" class="nu-b pri" data-detok>حفظ الملاحظة</button><small class="hxg-hint">تُحفظ الملاحظة والبونص مع الدرجة عند اعتمادها.</small></div></div>`;
  HXG.empty = f => `<div class="hxg-none"><b>لا يوجد طلبة هنا</b><span>${f === "ungraded" ? "رُصدت درجات كل من سلّموا." : "غيّر «من يظهر» من قائمة الخيارات بالأعلى."}</span></div>`;
  // ما لا يخص الحفظ: التكبير، وملء الشاشة، والزيادة والنقصان، والشريط
  HXG.wireViewer = (root, o) => {
    const q = s => root.querySelector(s), box = q("#grPrev"); let z = +box.dataset.z || 1;
    root.querySelectorAll("[data-zoom]").forEach(b => b.onclick = () => { z = Math.min(3, Math.max(1, z + .5 * +b.dataset.zoom)); box.dataset.z = z; box.style.setProperty("--z", z); q('[data-zoom="-1"]').disabled = z <= 1; q('[data-zoom="1"]').disabled = z >= 3; });
    const f = q("[data-full]"); if (f) f.onclick = () => { const on = q(".hxg").classList.toggle("full"); f.setAttribute("aria-pressed", String(on)); f.setAttribute("aria-label", CM.t(on ? "إنهاء ملء الشاشة" : "ملء الشاشة")); };
    const p = q("[data-prevw]"); if (p) p.onclick = o.prev;
    const G = q("#grG"), R = q("#grR"), ok = q("[data-detok]"); if (ok) ok.onclick = () => q("#grDetX").click();
    const d = q(".hxg-det"); if (d) d.onclick = e => { if (e.target === d) q("#grDetX").click(); };
    if (!G || !R) return; const set = n => { if (G.disabled) return; G.value = g2(Math.min(o.max, Math.max(0, n))); G.dispatchEvent(new Event("input")); };
    R.disabled = G.disabled; R.oninput = () => set(+R.value); root.querySelectorAll("[data-nudge]").forEach(b => { b.disabled = G.disabled; b.onclick = () => set((num(G.value) || 0) + +b.dataset.nudge); });
  };
  HXG.syncRange = (v, max) => { const r = document.getElementById("grR"); if (!r) return; const n = num(v); r.value = n || 0; r.style.setProperty("--f", Math.min(100, (n || 0) / (max || 1) * 100) + "%"); };

  /* الأعمال السابقة: دائرة لكل عمل، وملاحظة سريعة تذهب إلى العمل الذي يُصحَّح الآن. works: [{title, date, max, total, note, url}] */
  const circle = (total, max, extra) => `<i class="hxg-c ${tone(total == null ? null : total / max)}">${extra || (total == null ? "—" : nb(g2(total)))}</i>`;
  HXG.prev = o => {
    const W = o.works, el = document.createElement("div"); let at = W.reduce((a, w, i) => w.total != null ? i : a, W.length - 1), txt = o.note || ""; el.className = "hxg-pw";
    const draw = () => { const w = W[at], ta = el.querySelector("textarea"); if (ta) txt = ta.value;
      CM.html(el, `<div class="hxg-pl">${!W.length ? HX.empty({ title: "لا أعمال سابقة لهذا الطالب", sub: "تظهر هنا أعماله الأخرى في هذه المادة." }) : `<p class="hxg-hint">اضغط على أي دائرة لتعرف اسم العمل وتفاصيله</p><div class="hxg-cs">${W.map((x, i) => `<button type="button" data-pw="${i}" aria-pressed="${i === at}" aria-label="${esc(x.title)}">${circle(x.total, x.max)}<span>${L2("مشروع ", "Work ")}${i + 1}</span></button>`).join("")}</div>
        <div class="hxg-pi"><div><small>${L2("مشروع رقم ", "Work ")}${at + 1}${w.date ? " • " + day(w.date) : ""}</small><b>${own(w.title)}</b></div><em>${w.total == null ? `<span>لم تُرصد</span>` : nb(g2(w.total) + " / " + g2(w.max))}</em></div>
        ${w.note ? `<p class="hxg-say">${L2("ملاحظتك عليه:", "Your note on it:")} ${own("«" + w.note + "»")}</p>` : ""}${/^https:/.test(w.url || "") ? `<a class="nu-b" href="${esc(w.url)}" target="_blank" rel="noopener">${I("open_in_new")}<span>افتح العمل</span></a>` : ""}`}</div>
        <label class="hxg-pn"><span>ملاحظة سريعة على العمل الحالي</span><textarea rows="3" maxlength="2000" placeholder="${CM.t("اكتب ملاحظتك على أداء الطالب…")}">${esc(txt)}</textarea><small class="hxg-hint">تُحفظ مع الدرجة عند اعتمادها.</small></label>`); };
    draw(); el.onclick = e => { const b = e.target.closest("[data-pw]"); if (b) { at = +b.dataset.pw; draw(); el.querySelector(`[data-pw="${at}"]`).focus({ preventScroll: true }); } };
    const d = HX.dialog({ title: "التسليمات السابقة", kick: o.name, body: el, actions: [{ t: "حفظ الملاحظة", primary: 1, run: () => o.save(el.querySelector("textarea").value.trim()) }] }); d.el.classList.add("hxg-pv"); return d;
  };

  /* ---------- صفحة التكليف ---------- */
  const BTN = { tkGrader: ["rate_review", "صحّح التسليمات"], tkGoSheet: ["edit_note", "اكتب الدرجات"], tkRel: ["campaign", "إعلان الدرجات للطلبة"], tkSheet: ["download", "نزّل كشف الإكسل"] };
  HXG.task = v => `<div class="hxg-task${v.run ? " run" : ""}">
    <header class="hxg-th"><button type="button" class="nu-ib" id="tkBack" aria-label="رجوع لكل التكليفات">${I("arrow_back", "bk")}</button><div><h1>${own(v.title)}${v.mid}</h1><small class="hxg-cs1">${own(v.course)}</small><small>${L2("الدرجة من", "Out of")} ${g2(v.max)}${v.grp ? ` • ${L2("مجموعة", "group")} ${own(v.grp)}` : ""}</small></div>${hader(v.hader)}${v.more}</header>
    <div class="hxg-tb"><p class="hxg-cn">${own(v.course)}</p>${v.warn}${v.pre}
      <div class="hxg-tc"><aside>${v.run ? `<section class="hxg-k"><div class="hxg-k1">${HX.badge(v.badge[1], v.badge[0])}<b>${v.count}</b></div>
        <ol>${v.steps.map(([l, on]) => `<li class="${on}">${l}</li>`).join("")}</ol>${v.txt ? `<p>${v.txt}</p>` : ""}
        ${v.main || v.voice || v.sheet || v.xl ? `<div class="hxg-go">${v.main ? `<button type="button" class="nu-b pri" id="${v.main}">${I(BTN[v.main][0])}<span>${BTN[v.main][1]}</span></button>` : ""}${v.sheet ? `<div class="hxg-g2"><button type="button" class="nu-b" id="tkGoSheet">${I(BTN.tkGoSheet[0])}<span>${BTN.tkGoSheet[1]}</span></button>` : ""}${v.voice ? `<button type="button" class="nu-b" id="tkVoice" aria-label="رصد الدرجات بالصوت">${I("mic")}<span>بالصوت</span></button>` : ""}${v.sheet ? "</div>" : ""}${v.rel ? `<button type="button" class="nu-b w" id="tkRel">${I("campaign")}<span>أعلن ما رُصد حتى الآن</span></button>` : ""}${v.xl ? `<button type="button" class="nu-b w" id="tkSheet">${I("download")}<span>نزّل كشف الإكسل</span></button>` : ""}</div>` : ""}${v.busy ? `<small role="status">${v.busy}</small>` : ""}</section>` : ""}
        ${v.dates.length ? `<div class="hxg-gt" role="group" aria-label="${L2("مواعيد المجموعات", "Dates of the groups")}">${v.dates.map(([g, d, r]) => `<div><b>${L2("مجموعة", "Group")} ${own(g)}</b><span>${esc(CM.t(d))}</span>${r ? `<small>${esc(CM.t(r))}</small>` : ""}</div>`).join("")}</div>` : ""}<div class="hxg-inf">${v.info}${v.appeal}</div></aside>
      <section class="hxg-tl"><div class="hxg-ff"><div class="hxg-fl" role="group" aria-label="تصفية الطلبة">${v.filters.map(([k, l, n]) => `<button type="button" data-tkc="${k}" aria-pressed="${v.filter === k}">${l} (${n})</button>`).join("")}</div>${v.find}</div>${v.add}
        ${v.rows.length ? `${thead(v)}<div class="hxg-rows" id="tkWrap">${v.rows.join("")}</div><div class="nu-emp" id="tkQEmpty" hidden><b>لا يوجد طلبة بهذا البحث</b></div><button type="button" class="nu-b" id="tkQMore" hidden></button>` : HX.empty({ title: "لا يوجد طلبة في هذا التصنيف" })}</section></div></div>
    ${v.run ? `<div class="hxg-save" id="tkSave" hidden><span id="tkDirty" role="status"></span><button type="button" class="nu-b" id="tkUndo">تراجع</button><button type="button" class="nu-b pri" id="tkSaveBtn">حفظ</button></div>` : ""}</div>`;
  // كارت الطالب على شبكة ثابتة: لكل خانة مكانها في كل الكروت، وُجد محتواها أو لم يوجد.
  // ضيق: الاسم والمجموع، ثم خانات متساوية (الدرجة، البونص، العمل)، ثم الملاحظة. واسع: صف جدول تحت رأس ثابت.
  HXG.row = v => { const c = esc(v.code), dis = v.dis ? "disabled" : "", P = v.parts, ro = x => `<b class="ro">${x || "—"}</b>`;
    const box = (l, h, k) => `<label class="hxg-cell ${k}"><span>${l}</span>${h}</label>`, inp = (a, val, b, l) => `<input type="text" class="hxg-in${b ? " bad" : ""}" ${dis} ${a} value="${esc(val)}" placeholder="—" inputmode="decimal" enterkeyhint="next" autocomplete="off" aria-label="${l} ${esc(v.name)}">`;
    const work = `<div class="hxg-cell w"><span aria-hidden="true">${L2("العمل", "Work")}</span>${v.work ? `<button type="button" class="nu-ib hxg-w" data-view="${c}" aria-label="${L2("افتح عمل", "Open the work of")} ${esc(v.name)}">${I("visibility")}<span aria-hidden="true">${L2("افتح", "Open")}</span></button>` : `<b class="ro">—</b>`}</div>`;
    return `<div class="hxg-row${v.dirty ? " dirty" : ""}${P ? " sp" : ""}${v.full ? " fl" : ""}" data-qname="${esc(v.nn)}" data-qcode="${c}"><span class="hxg-av" data-keep aria-hidden="true">${esc(ini(v.name))}</span>
      <div class="hxg-rn"><button type="button" data-stu="${c}" aria-label="${L2("ملف الطالب", "Student file")}: ${esc(v.name)}"><b data-keep dir="auto">${esc(v.name)}</b></button><small>${nb(c)}${v.grp ? ` • ${L2("مجموعة", "group")} ${own(v.grp)}` : ""}${v.sub ? ` <span class="s ${v.sub[1]}">${v.sub[0]}</span>` : ""}</small>${v.tags ? `<div class="hxg-tg">${v.tags}</div>` : ""}</div>
      <span class="hxg-tt" dir="ltr"><span class="sr">${L2("المجموع", "Total")}</span><b data-tot="${c}">${v.total === "" || v.total == null ? "—" : v.total}</b> / ${g2(v.max)}</span>
      ${v.more ? `<div class="hxg-mo">${v.more}</div>` : ""}
      ${P ? `<div class="hxg-rp">${P.map((p, i) => box(`${own(p.name)} <small>${L2("من", "of")} ${g2(p.max)}</small>`, v.run ? inp(`data-p="${c}" data-pi="${i}"`, p.val, p.bad, esc(p.name)) : ro(esc(p.val)), "p")).join("")}${v.full ? box(L2("بونص", "Bonus"), v.run ? inp(`data-b="${c}"`, v.bonus, v.bbad, L2("بونص", "Bonus of")) : ro(esc(v.bonus)), "b") : ""}${work}</div>`
      : `${box(L2("الدرجة", "Mark"), v.run ? inp(`data-g="${c}"`, v.grade, v.bad, L2("درجة", "Mark of")) : ro(esc(v.grade)), "g")}${v.full ? box(L2("بونص", "Bonus"), v.run ? inp(`data-b="${c}"`, v.bonus, v.bbad, L2("بونص", "Bonus of")) : ro(esc(v.bonus)), "b") : ""}${work}`}
      ${v.full && (v.run || v.fb || v.stamp) ? `<div class="hxg-cell n">${v.run ? `<input type="text" class="hxg-in fb" data-f="${c}" maxlength="2000" value="${esc(v.fb)}" placeholder="${L2("ملاحظة للطالب (اختياري)", "Note to the student (optional)")}" aria-label="${L2("ملاحظة للطالب", "Note to the student")} ${esc(v.name)}">` : `<p>${own(v.fb)}</p>`}${v.stamp ? `<button type="button" class="nu-ib" data-stamp="${c}" aria-label="نسخة مختومة" title="نسخة مختومة">${I("check_circle")}</button>` : ""}</div>` : ""}</div>`; };
  const thead = v => v.split ? "" : `<div class="hxg-row hd${v.full ? " fl" : ""}" aria-hidden="true"><span class="hxg-rn">${L2("الطالب", "Student")}</span><span class="hxg-cell g">${L2("الدرجة", "Mark")}</span>${v.full ? `<span class="hxg-cell b">${L2("بونص", "Bonus")}</span><span class="hxg-cell n">${L2("ملاحظة للطالب", "Note to the student")}</span>` : ""}<span class="hxg-cell w">${L2("العمل", "Work")}</span><span class="hxg-tt">${L2("المجموع", "Total")}</span></div>`;

  /* ---------- موجات الصوت: تتحرك مع صوت المتكلم فعلًا ----------
     على الكمبيوتر نقيس مستوى الميكروفون. على الهاتف لا يسمح النظام بفتحه مرتين، فنعتمد على إشارة المتصفح بأنه يسمع كلامًا.
     o.quiet(): البرنامج نفسه يتكلم · o.can: يمكن فتح الميكروفون للقياس */
  HXG.ear = (() => {
    let on = false, id = 0, raf = 0, st = null, ctx = null, an = null, buf = null, o = {}, talk = false, till = 0, lv = 0, floor = -60, peak = 0, t0 = 0, last = 0, H = [];
    const bars = () => document.querySelectorAll("#vcOv:not([hidden]) .hxg-wave i,#grOv:not([hidden]) .hxg-wave i");
    const free = () => { if (st) st.getTracks().forEach(t => t.stop()); if (ctx) ctx.close().catch(() => {}); st = ctx = an = null; };
    function level(now) {
      if (o.quiet && o.quiet()) return 0;
      if (!an) return talk || now < till ? .5 + .3 * Math.sin(now / 90) + .15 * Math.sin(now / 37) : 0;
      an.getFloatTimeDomainData(buf); let s = 0; for (const x of buf) s += x * x; const r = Math.sqrt(s / buf.length), db = r ? 20 * Math.log10(r) : -100;
      peak = Math.max(peak, r); floor = db < floor ? Math.max(db, -75) : Math.min(floor + .02, -42);
      return Math.min(1, Math.max(0, (db - floor - 9) / 26));
    }
    function tick() {
      if (!on) return; raf = requestAnimationFrame(tick);
      const now = performance.now(), v = level(now); lv = v > lv ? lv + (v - lv) * .6 : lv + (v - lv) * .18; H.unshift(lv); H.length = Math.min(H.length, 30); if (lv > .2) last = now;
      const B = bars(), c = (B.length - 1) / 2; B.forEach((b, i) => { b.style.transform = `scaleY(${Math.max(.14, Math.min(1, (H[Math.round(Math.abs(i - c) * 3)] || 0) * (1 - Math.abs(i - c) * .07))).toFixed(3)})`; });
      const w = B[0] && B[0].parentNode, s = last && now - last < 700 ? "on" : an && now - t0 > 4000 && peak < .0006 ? "dead" : ""; if (w && w.dataset.snd !== s) { w.dataset.snd = s; if (o.say) o.say(s); }
    }
    return {
      start(x) {
        if (x) o = x; if (on) return; on = true; const me = ++id; talk = false; till = 0; lv = peak = last = 0; H = []; t0 = performance.now(); tick();
        if (!o.can || !navigator.mediaDevices || !window.AudioContext) return;
        // بلا تنقية: التنقية تُخرج صمتًا تامًّا، فلا نفرّق بين السكوت والميكروفون المكتوم
        navigator.mediaDevices.getUserMedia({ audio: { noiseSuppression: false, echoCancellation: false, autoGainControl: false } }).then(m => {
          if (!on || me !== id) return m.getTracks().forEach(t => t.stop());
          st = m; try { ctx = new AudioContext(); const a = ctx.createAnalyser(); a.fftSize = 1024; ctx.createMediaStreamSource(m).connect(a); buf = new Float32Array(a.fftSize); ctx.resume().catch(() => {}); an = a; t0 = performance.now(); } catch (e) { free(); }
        }).catch(() => {});
      },
      talk(v) { talk = v; }, hit() { till = performance.now() + 450; },
      stop() { on = false; id++; cancelAnimationFrame(raf); free(); bars().forEach(b => { b.style.transform = ""; b.parentNode.dataset.snd = ""; }); }
    };
  })();

  /* ---------- الرصد بالصوت: الإطار فقط ---------- */
  HXG.voice = v => `<div class="hxg-vc"><header><span class="hxg-pill"><span class="y">${L2("المساعد الصوتي نشط", "Voice assistant is on")}</span><span class="n">${L2("الاستماع متوقف", "Not listening")}</span></span><h2 class="hxg-vn">${L2("الرصد بالصوت", "Voice grading")}</h2><button type="button" class="nu-ib" id="vcClose" aria-label="إغلاق">${I("close")}</button></header>
    <div class="hxg-vb"><section class="hxg-vm">
      <button type="button" class="vc-btn" id="vcMic" aria-pressed="${v.on}" ${v.sup ? "" : "disabled"}></button>
      <div class="hxg-vq"><h3>${v.parts ? "قل اسم الطالب ثم درجة كل جزء" : "قل اسم الطالب ثم درجته"}</h3><p class="hxg-vh">${own(v.title)}<br>${L2("الدرجة من", "Out of")} ${g2(v.max)}</p></div>
      ${v.parts ? `<ol class="hxg-vo">${v.parts.map(p => `<li>${own(p.name)} <small>${L2("من", "of")} ${g2(p.max)}</small></li>`).join("")}</ol>` : ""}
      <div class="hxg-vt"><span class="hxg-wave" aria-hidden="true">${"<i></i>".repeat(9)}</span><div class="vc-state"></div><div id="vcInterim" aria-live="polite" data-keep dir="auto"></div></div>
      <div id="vcMsg" class="msg small ${v.msg.startsWith("!") ? "bad" : "ok"}" ${v.msg ? "" : "hidden"}>${esc(v.msg.replace(/^!/, ""))}</div><div class="vc-perm" id="vcPerm"></div>${v.kbd}
      <details class="hxg-vx" ${v.sup ? "" : "open"}><summary>${I("edit_note")}<span>اكتب بدل الكلام</span>${I("chevron_left", "ch")}</summary><div>
        <label class="hxg-vy"><span>اكتب الجملة ثم اضغط Enter</span><input type="text" id="vcType" placeholder="${v.ex}" autocomplete="off"></label>${v.speak}${v.tips}</div></details>
    </section><section class="hxg-vl"><div class="hxg-vs" id="vcList"></div><footer id="vcBar"></footer></section></div></div>`;

  /* ---------- كشف درجات المادة كلها: جدول، ودوائر على الهاتف ----------
     o: {load(), course(), tasks(), rows(), sub(t,code), total(t,e,grade,bonus), parts, applies, refused, absent, excused, dl, avg(e), can, excuse, rpc, ensure, refresh, put, toast, norm, voice, open, io, view, hader, closed} */
  HXG.sheet = o => {
    const S = { q: "", f: "all", sort: "name", dir: 1, col: null, cf: "all", cq: "", grp: "all", edits: {}, err: "", busy: false, ready: false, fail: "", lim: 0, changed: false }, step = () => phone() ? 24 : 60; S.lim = step();
    const n = () => Object.keys(S.edits).length, pg = HX.page({ cls: "hxg-sheet", label: "كشف درجات التكليفات", dirty: () => n() > 0, busy: () => S.busy, onClose: () => { gone = true; HXG.dirty = null; removeEventListener("resize", rz); queueMicrotask(() => pg.close().then(() => { const f = after; after = null; o.closed(S.changed, !!f); if (f) f(); })); } }), el = pg.el;
    let gone = false, was = phone(), T = [], V = [], one = "", after = null; HXG.dirty = () => n() > 0;
    // شاشة تُفتح من الكشف: بعد أن يُغلق تمامًا
    const out = f => pg.leave(() => { after = f; });
    const key = (t, e) => t.id + "|" + e.student_code, raw = (t, e) => o.sub(t, e.student_code) || {}, split = k => { const [a, b] = k.split("|"); return [T.find(t => t.id === a), o.rows().find(e => e.student_code === b)]; };
    const partsV = (t, e) => { const d = S.edits[key(t, e)], P = o.parts(t), s = raw(t, e); return d && d.parts ? d.parts : P.map((_, i) => Array.isArray(s.parts) && s.parts[i] != null ? g2(s.parts[i]) : ""); };
    const orig = (t, e) => { const s = raw(t, e); return s.grade == null ? "" : g2(s.grade); };
    const sum = l => { const a = l.map(num).filter(x => x != null); return a.length ? g2(a.reduce((x, y) => x + y, 0)) : ""; };
    const val = (t, e) => { const d = S.edits[key(t, e)]; return d && d.parts ? sum(d.parts) : d && d.g != null ? d.g : orig(t, e); };
    const tot = (t, e) => { const v = num(val(t, e)); return v == null || isNaN(v) ? null : o.total(t, e, v); };
    const badK = k => { const [t, e] = split(k), d = S.edits[k]; return !t || !e ? false : d.parts ? d.parts.some((v, i) => bad(v, +o.parts(t)[i].max)) : d.g != null && bad(d.g, +t.max_grade); };
    const anyBad = () => Object.keys(S.edits).find(badK);
    // المجموع من كل التكليفات، واللون والترتيب من التكليفات التي بدأ رصدها فقط، فلا يُظلم من لم يُصحَّح عمله بعد
    let live = new Set(); const mark = () => { live = new Set(T.filter(t => o.rows().some(e => tot(t, e) != null)).map(t => t.id)); };
    const all = e => { let g = 0, m = 0, lm = 0, any = false; T.forEach(t => { if (!o.applies(t, e)) return; const x = tot(t, e); m += +t.max_grade; if (live.has(t.id)) lm += +t.max_grade; if (x != null) { g += x; any = true; } }); return { g: any ? Math.round(g * 100) / 100 : null, m, p: any && lm ? g / lm : null }; };
    const abs = (t, e) => o.applies(t, e) && o.absent(t, e), zero = (t, e) => o.applies(t, e) && tot(t, e) == null;
    const TOP = .8, LOW = .6, is = { all: () => true, abs: (e, l) => l.some(t => abs(t, e)), zero: (e, l) => l.some(t => zero(t, e)), top: e => { const p = all(e).p; return p != null && p >= TOP; }, low: e => { const p = all(e).p; return p != null && p < LOW; } };
    const colT = () => { const t = T.find(x => x.id === S.col); return t ? [t] : T; };
    // الأعمدة الظاهرة: عند اختيار مجموعة تختفي تكليفات غيرها، إلا ما فيه درجة لأحد طلبتها أو تعديل لم يُحفظ
    const cols = () => { if (S.grp === "all") return T; const l = inGrp(), ed = new Set(Object.keys(S.edits).map(k => k.split("|")[0])); return T.filter(t => ed.has(t.id) || l.some(e => o.applies(t, e))); };
    const inGrp = () => o.rows().filter(e => S.grp === "all" || e.grp === S.grp);
    const hit = (e, q) => !q || o.norm(e.name).includes(o.norm(q)) || e.student_code.includes(CM.normDigits(q).trim());
    function list() {
      const l = inGrp().filter(e => hit(e, S.q) && hit(e, S.cq) && is[S.f](e, T) && is[S.cf](e, colT())); if (S.sort === "name") return S.dir < 0 ? l.slice().reverse() : l;
      const t = T.find(x => x.id === S.sort), v = new Map(l.map(e => [e, t ? tot(t, e) : (all(e).p == null ? null : all(e).g)])); return l.slice().sort((a, b) => { const x = v.get(a), y = v.get(b); return x == null || y == null ? (x == null) - (y == null) : (x - y) * S.dir; });
    }
    const pill = e => { const a = all(e); return `<span class="hxg-sum ${a.p == null ? "no" : a.p >= TOP ? "ok" : a.p >= LOW ? "warn" : "bad"}" title="${L2("المتوسط في كشف المادة", "Average in the course sheet")}: ${o.avg(e)}">${nb((a.g == null ? "—" : g2(a.g)) + " / " + g2(a.m))}</span>`; };
    const absTag = e => { const t = T.find(x => abs(x, e)); return t ? HX.badge("bad", L2("غائب ", "Absent on ") + CM.t(o.dl(t, e))) : ""; };
    const cell = (t, e) => { const k = key(t, e), P = o.parts(t), d = S.edits[k], v = val(t, e), nm = esc(e.name) + " • " + esc(t.title);
      if (o.refused(t, e)) return `<button type="button" class="hxg-rf" data-open="${k}" aria-label="${L2("مرفوض، غائب", "Refused, absent")}: ${nm}">${I("block")}<span>مرفوض (غائب)</span></button>`;
      if (P) return `<button type="button" class="hxg-in${d ? " ed" : ""}" data-open="${k}" aria-label="${L2("درجات الأجزاء", "Part marks")}: ${nm}">${v === "" ? "—" : nb(v)}<u></u></button>`;
      return o.can() ? `<input type="text" class="hxg-in${d ? " ed" : ""}${bad(v, +t.max_grade) ? " bad" : ""}${o.applies(t, e) ? "" : " na"}" data-c="${k}" value="${esc(v)}" placeholder="${o.applies(t, e) ? "—" : "·"}" inputmode="decimal" autocomplete="off" aria-label="${nm}" ${o.applies(t, e) ? "" : `title="${L2("ليس من مجموعة هذا التكليف. إن كتبت له درجة أُضيف إليه استثناءً.", "Not in this assignment's group. Typing a mark adds the student as an exception.")}"`}>` : `<b>${v || "—"}</b>`; };
    const tr = e => `<tr data-st="${esc(e.student_code)}"><th scope="row"><div><span><b data-keep dir="auto">${esc(e.name)}</b><small>${nb(esc(e.student_code))}${e.grp ? ` • ${own(e.grp)}` : ""}</small></span>${absTag(e)}</div></th>${V.map(t => `<td data-cell="${key(t, e)}">${cell(t, e)}</td>`).join("")}<td data-sum>${pill(e)}</td></tr>`;
    const card = e => `<article data-st="${esc(e.student_code)}"><header><div><h2><b data-keep dir="auto">${esc(e.name)}</b>${absTag(e)}</h2><small>${nb(esc(e.student_code))}${e.grp ? ` • ${L2("مجموعة", "group")} ${own(e.grp)}` : ""}</small></div><span data-sum>${pill(e)}</span></header><div class="hxg-cs">${V.map(t => circ(t, e)).join("")}</div></article>`;
    const circ = (t, e) => { const r = o.refused(t, e), x = tot(t, e), k = key(t, e); return `<button type="button" data-cell="${k}" data-open="${k}" class="${S.edits[k] ? "ed" : ""}${o.applies(t, e) ? "" : " na"}" aria-label="${esc(e.name)} · ${esc(t.title)}: ${r ? L2("مرفوض", "Refused") : x == null ? L2("بلا درجة", "No mark") : g2(x)}">${r ? circle(null, 1, I("event_busy")).replace(" no", " bad") : circle(x, +t.max_grade)}<span>${r ? L2("مرفوض", "Refused") : tnum(t)}</span></button>`; };
    // رأس العمود كله زر يفتح قائمته، وبه رقم التكليف واسمه ونهايته العظمى ومجموعته
    const th = (id, l, name, sub) => { const srt = S.sort === id && (id !== "name" || S.dir < 0), on = srt || S.col === id && (S.cf !== "all" || S.cq), t = T.find(x => x.id === id), full = id === "name" ? L2("الطالب", "student") : id === "sum" ? L2("المجموع", "total") : esc(t.title);
      return `<th scope="col" ${S.sort === id ? `aria-sort="${S.dir < 0 ? "descending" : "ascending"}"` : ""}><button type="button" class="hxg-fb${on ? " on" : ""}" data-col="${id}" aria-haspopup="dialog" ${t ? `title="${full}"` : ""} aria-label="${L2("فرز وتصفية", "Sort and filter")}: ${full}"><span class="k"><b>${l}</b>${I(srt ? S.dir < 0 ? "arrow_downward" : "arrow_upward" : "filter_list")}</span>${name ? `<span class="t">${name}</span>` : ""}${sub ? `<small>${sub}</small>` : ""}</button></th>`; };
    const outOf = (m, g) => `${L2("من", "of")} ${g2(m)}${g ? ` • ${own(g)}` : ""}`;
    const bar = () => { const c = n(); if (!c && !S.err) return ""; const b = anyBad(); return `<div class="hxg-save hxg-bar"><span role="status">${c ? HXT.changes(c) : ""}</span>${b ? `<span class="b" role="alert">${range(split(b)[0].max_grade)}</span>` : S.err ? `<span class="b" role="alert">${esc(S.err)}</span>` : ""}${c ? `<button type="button" class="nu-b" data-undo ${S.busy ? "disabled" : ""}>تراجع</button>` : ""}</div>`; };
    const refresh = () => { const old = el.querySelector(".hxg-bar"), h = bar(); if (old) old.remove(); if (h) { const t = document.createElement("div"); CM.html(t, h); el.append(t.firstElementChild); } el.querySelectorAll("[data-gsave]").forEach(b => { b.disabled = !n() || !!anyBad() || S.busy; b.toggleAttribute("aria-busy", false); if (S.busy) b.setAttribute("aria-busy", "true"); }); };
    const paint = (t, e) => { mark(); const r = el.querySelector(`[data-st="${CSS.escape(e.student_code)}"]`); if (r) CM.html(r.querySelector("[data-sum]"), pill(e)); refresh(); };
    const noRows = l => !T.length ? HX.empty({ title: "لا تكليفات في هذه المادة بعد" }) : !o.rows().length ? HX.empty({ title: "لا طلبة في هذه المادة بعد", sub: "ارفع كشف الطلبة من صفحة المادة." }) : !l.length ? HX.empty({ hd: "look", title: "لا أحد بهذه التصفية", action: { t: "امسح التصفية", attr: "data-clear" } }) : "";
    // بقية القائمة تُضاف عند النزول
    const grow = (s2, l) => { s2.onscroll = l.length <= S.lim ? null : () => { if (s2.scrollTop + s2.clientHeight < s2.scrollHeight - 500) return; const b = el.querySelector("tbody,.hxg-cards"), more = l.slice(S.lim, S.lim + step()); if (!more.length) return void (s2.onscroll = null); S.lim += step(); const t = document.createElement(b.tagName === "TBODY" ? "table" : "div"); CM.html(t, more.map(phone() ? card : tr).join("")); b.append(...(t.tBodies && t.tBodies[0] ? t.tBodies[0].children : t.children)); }; };
    // البحث بالاسم يغيّر البطاقات وحدها، فلا يُعاد رسم الشاشة ولا حساب أعداد التصفية مع الكتابة
    const find = () => { const b = el.querySelector(".hxg-cards"); if (!b) return draw(); const l = list(); CM.html(b, noRows(l) || l.slice(0, S.lim).map(card).join("")); grow(el.querySelector(".hxg-sb"), l); };
    const tnum = t => L2("ت", "A") + (T.indexOf(t) + 1);
    function draw() {
      if (gone) return; const sc = el.querySelector(".hxg-sb"), y = sc ? sc.scrollTop : 0, x = sc ? sc.scrollLeft : 0, ph = phone(), c = o.course();
      const head = `<header class="hxg-sh"><button type="button" class="nu-ib" data-x aria-label="رجوع">${I("arrow_back", "bk")}</button><div><small>${c ? own(c.name) : ""}</small><h1>كشف الدرجات</h1></div>${ph ? hader(o.hader) : ""}${S.ready && T.length ? `<button type="button" class="${ph ? "nu-ib" : "nu-b"}" data-io aria-label="استيراد وتصدير">${I("swap_vert")}${ph ? "" : `<span>استيراد وتصدير</span>`}</button>${o.can() && !ph ? `<button type="button" class="nu-b" data-voice>${I("mic")}<span>رصد بالصوت</span></button>` : ""}${o.can() ? `<button type="button" class="nu-b pri" data-gsave>${ph ? "" : I("save")}<span>${ph ? "حفظ" : "حفظ الكشف"}</span></button>` : ""}` : ""}</header>`;
      if (!S.ready) return CM.html(el, head + `<div class="hxg-sm">${S.fail ? HX.failed({ title: "تعذّر تحميل الكشف", sub: S.fail, a: "data-again" }) : HX.loading("جارٍ تحميل الكشف", "sheet")}</div>`);
      T = o.tasks(); V = cols(); mark(); const l = list(), gs = [...new Set(o.rows().map(e => e.grp).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar")), cnt = k => inGrp().filter(e => is[k](e, T)).length;
      const grp = gs.length > 1 ? `<label class="hxg-sg"><span class="sr">المجموعة</span><select data-grp><option value="all">كل المجموعات</option>${gs.map(g => `<option value="${esc(g)}" ${S.grp === g ? "selected" : ""}>${L2("مجموعة ", "Group ")}${esc(g)}</option>`).join("")}</select></label>` : "";
      const max = V.reduce((a, t) => a + +t.max_grade, 0), none = noRows(l);
      if (ph) CM.html(el, head + `<div class="hxg-sm"><div class="hxg-sb">${T.length ? `<p class="hxg-tip"><b>اضغط على أي دائرة لعرض التفاصيل أو تعديل الدرجة</b><span>${CM.n(V.length, CM.W.task)}</span></p>
        <div class="hxg-tools"><div><label class="hxg-find">${I("search")}<input type="search" data-q value="${esc(S.q)}" placeholder="بحث بالاسم أو الكود…" aria-label="بحث بالاسم أو الكود" autocomplete="off"></label><button type="button" class="nu-b" data-srt>${I("swap_vert")}<span>${S.sort === "name" ? "الاسم" : S.dir < 0 ? "الأعلى" : "الأقل"}</span></button></div>
        <div class="hxg-fl" role="group" aria-label="تصفية الطلبة">${[["all", "الكل"], ["abs", L2("غائب يوم الطرح أو التسليم", "Absent on the day")], ["top", L2("متفوق", "Top")], ["low", L2("متابعة", "Follow up")], ["zero", "بلا درجة"]].map(([k, t]) => `<button type="button" data-flt="${k}" aria-pressed="${S.f === k}">${k === "abs" ? `<i class="dot"></i>` : ""}${t}${k === "top" ? " ≥80%" : k === "low" ? " <60%" : ""} (${cnt(k)})</button>`).join("")}</div>${grp}</div>` : ""}<div class="hxg-cards">${none || l.slice(0, S.lim).map(card).join("")}</div></div></div>`);
      else CM.html(el, head + `<div class="hxg-sm"><div class="hxg-si"><div><h2>${L2("درجات كل التكليفات", "Marks for every assignment")}</h2><small>${L2(`عدّل في أي خانة، والمجموع يُحسب وحده من ${g2(max)}. يُحفظ كل ما كتبته حين تضغط «حفظ الكشف».`, `Edit any cell. The total is worked out for you, out of ${g2(max)}. Nothing is saved until you press Save sheet.`)}</small></div>${grp}${V.length ? `<div class="hxg-pg" role="group" aria-label="${L2("التنقل بين التكليفات", "Move between assignments")}" hidden><button type="button" class="nu-ib" data-go="-1" aria-label="${L2("التكليفات السابقة", "Earlier assignments")}">${I("chevron_left", "bk")}</button><span aria-live="polite"></span><button type="button" class="nu-ib" data-go="1" aria-label="${L2("التكليفات التالية", "Later assignments")}">${I("chevron_left", "dir")}</button></div>` : ""}</div>
        <div class="hxg-sb tbv" style="--n:${Math.max(1, V.length)}">${T.length && o.rows().length ? `<table><thead><tr>${th("name", L2("الطالب والكود", "Student and code"))}${V.map(t => th(t.id, tnum(t), own(t.title), outOf(t.max_grade, gs.length > 1 && t.grp))).join("")}${th("sum", L2("المجموع", "Total"), "", outOf(max))}</tr></thead><tbody>${l.slice(0, S.lim).map(tr).join("")}</tbody></table>` : ""}${none}</div></div>`);
      const s2 = el.querySelector(".hxg-sb"); s2.scrollTop = y; s2.scrollLeft = x; grow(s2, l);
      if (!ph) { s2.addEventListener("scroll", sync, { passive: true }); sync(); }
      refresh();
    }
    /* ---------- التنقل بين الأعمدة: ما يظهر الآن، وزران ينقلان صفحة من الأعمدة ---------- */
    const seen = () => { const b = el.querySelector(".hxg-sb.tbv"), h = b ? [...b.querySelectorAll("thead th")] : []; if (h.length < 3) return null; const L = x => x.getBoundingClientRect(), n = L(h[0]), m = L(h[h.length - 1]), lo = Math.min(n.right, m.right), hi = Math.max(n.left, m.left), c = h.slice(1, -1), f = c.map(x => { const r = L(x); return r.left >= lo - 2 && r.right <= hi + 2; }); return { b, c, room: hi - lo, a: f.indexOf(true), z: f.lastIndexOf(true) }; };
    function sync() {
      const g = el.querySelector(".hxg-pg"); if (!g) return; const v = seen(), over = !!v && v.b.scrollWidth > v.b.clientWidth + 1; g.hidden = !over; if (v) v.b.classList.toggle("ov", over); if (!over) return;
      const x = Math.abs(v.b.scrollLeft), end = v.b.scrollWidth - v.b.clientWidth, [p, q] = g.querySelectorAll("button"); p.disabled = x < 2; q.disabled = x > end - 2;
      const t = v.a < 0 ? "" : V.length < T.length ? `${L2("يظهر", "Showing")} ${v.z - v.a + 1} ${L2("من", "of")} ${V.length}` : `${tnum(V[v.a])}${v.z > v.a ? ` ${L2("إلى", "to")} ${tnum(V[v.z])}` : ""} ${L2("من", "of")} ${V.length}`, s = g.querySelector("span"); if (t && s.textContent !== t) s.textContent = t;
    }
    const turn = d => { const v = seen(); if (!v) return; const w = v.c[0].getBoundingClientRect().width; v.b.scrollBy({ left: d * (getComputedStyle(v.b).direction === "rtl" ? -1 : 1) * Math.max(1, Math.floor((v.room + 2) / w)) * w, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); };
    // قائمة العمود: فرز وتصفية
    const shut = () => { const m = el.querySelector(".hxg-cm"); if (m) { const b = el.querySelector(`[data-col="${m.dataset.for}"]`); m.remove(); if (b) b.focus({ preventScroll: true }); } };
    function menu(b) {
      const id = b.dataset.col, was2 = el.querySelector(".hxg-cm"); if (was2) { const same = was2.dataset.for === id; shut(); if (same) return; }
      if (S.col !== id) { S.cf = "all"; S.cq = ""; } S.col = id; const m = document.createElement("div"), t = T.find(x => x.id === id); m.className = "hxg-cm"; m.dataset.stay = ""; m.dataset.for = id; m.setAttribute("role", "dialog"); m.setAttribute("aria-label", CM.t("فرز وتصفية العمود"));
      CM.html(m, `<header><b>${t ? `${tnum(t)}: ${own(t.title)}` : id === "name" ? "الطالب والكود" : "المجموع"}</b><button type="button" class="nu-ib" data-shut aria-label="إغلاق">${I("close")}</button></header>
        ${[[1, "asc", "arrow_upward", id === "name" ? "فرز تصاعدي (أ ← ي)" : "فرز تصاعدي (الأقل أولًا)"], [-1, "desc", "arrow_downward", id === "name" ? "فرز تنازلي (ي ← أ)" : "فرز تنازلي (الأعلى أولًا)"]].map(([d, k, i, l]) => `<button type="button" data-sort="${k}" aria-pressed="${S.sort === id && S.dir === d}">${I(i)}<span>${l}</span></button>`).join("")}${t ? `<button type="button" data-task="${t.id}">${I("open_in_new")}<span>${L2("افتح التكليف", "Open the assignment")}</span></button>` : ""}<hr>
        <input type="search" value="${esc(S.cq)}" placeholder="تصفية سريعة بالاسم أو الكود…" aria-label="تصفية سريعة بالاسم أو الكود" autocomplete="off">
        ${[["all", "الكل"], ["abs", t ? L2("غائب ", "Absent on ") + CM.t(o.dl(t)) : "غائب في يوم أحد التكليفات"], ["zero", "بلا درجة"]].map(([k, l]) => `<label><input type="radio" name="hxgcf" value="${k}" ${S.cf === k ? "checked" : ""}><span>${l}</span></label>`).join("")}<button type="button" class="nu-b" data-clear>مسح الفرز والتصفية</button>`);
      el.append(m); const r = b.getBoundingClientRect(), p = el.getBoundingClientRect(); m.style.top = Math.max(8, Math.min(p.height - m.offsetHeight - 8, r.bottom - p.top + 6)) + "px"; m.style.left = Math.max(8, Math.min(p.width - m.offsetWidth - 8, r.right - p.left - m.offsetWidth)) + "px"; m.querySelector("button[data-sort]").focus({ preventScroll: true });
      m.oninput = ev => { const i = ev.target; if (i.type === "radio") S.cf = i.value; else S.cq = i.value; keepMenu(); };
    }
    const keepMenu = () => { const m = el.querySelector(".hxg-cm"), f = document.activeElement; draw(); if (m && !m.isConnected) { el.append(m); if (f && m.contains(f)) f.focus({ preventScroll: true }); } };
    const clear = () => { Object.assign(S, { q: "", f: "all", sort: "name", dir: 1, cf: "all", cq: "", col: null, lim: step() }); shut(); draw(); };
    function setEdit(t, e, d) { const k = key(t, e), s = raw(t, e), P = o.parts(t); const x = Object.assign({}, S.edits[k], d); if (x.g != null && x.g.trim() === orig(t, e)) delete x.g; if (x.fb != null && x.fb.trim() === (s.feedback || "").trim()) delete x.fb; if (x.parts && x.parts.every((v, i) => v.trim() === (P && Array.isArray(s.parts) && s.parts[i] != null ? g2(s.parts[i]) : ""))) delete x.parts; if (Object.keys(x).length) S.edits[k] = x; else delete S.edits[k]; S.err = ""; }
    // الدائرة أو الخانة المقسّمة: درجتها وملاحظتها
    async function cellDlg(k) {
      const [t, e] = split(k), P = o.parts(t); try { await o.ensure([t.id]); } catch (x) { return o.toast(HX.errText(x)); } if (gone) return;
      const box = document.createElement("div"), s = raw(t, e); box.className = "hxg-cd"; const G = { g: val(t, e), parts: P ? partsV(t, e).slice() : null, fb: S.edits[k] && S.edits[k].fb != null ? S.edits[k].fb : s.feedback || "" };
      const net = () => { const v = num(P ? sum(G.parts) : G.g), x = v == null || isNaN(v) ? null : o.total(t, e, v); return P ? L2("المجموع: ", "Total: ") + nb((x == null ? "—" : g2(x)) + " / " + g2(t.max_grade)) : x != null && x !== v ? L2("تظهر للطالب بعد الخصم والبونص: ", "The student sees, after deductions and bonus: ") + nb(g2(x)) : ""; };
      const paint2 = () => { const r = o.refused(t, e), dis = r || !o.can() ? "disabled" : "";
        CM.html(box, `${r ? `<div class="hxg-ref">${I("event_busy")}<span><b>${L2("غائب ", "Absent on ")}${CM.t(o.dl(t, e))}${L2("، والتسليم مرفوض", ", work refused")}</b> <small>هكذا حُدّد في إعدادات التكليف. الاستثناء يقبل عذره ويفتح درجته.</small></span>${o.can() ? `<button type="button" class="nu-b" data-exc>استثناء</button>` : ""}</div>` : ""}
          ${P ? `<div class="hxg-cp">${P.map((p, i) => `<label><span>${own(p.name)} (${g2(p.max)})</span><input type="text" data-part="${i}" inputmode="decimal" autocomplete="off" value="${esc(G.parts[i])}" placeholder="—" ${dis}></label>`).join("")}</div>` : `<label class="hxg-cg"><span>${L2("الدرجة من ", "Mark out of ")}${g2(t.max_grade)}</span><input type="text" data-grade inputmode="decimal" autocomplete="off" value="${esc(G.g)}" placeholder="—" ${dis}></label>`}<p class="hxg-net" data-net>${net()}</p>
          <label><span>ملاحظة للطالب</span><textarea rows="2" maxlength="2000" placeholder="${CM.t("اختيارية، وتظهر للطالب مع درجته")}" ${o.can() ? "" : "disabled"}>${esc(G.fb)}</textarea></label>${/^https:/.test(s.url || "") ? `<a class="nu-b" href="${esc(s.url)}" target="_blank" rel="noopener">${I("open_in_new")}<span>افتح عمل الطالب</span></a>` : ""}`); };
      paint2(); box.oninput = ev => { const i = ev.target; if (i.dataset.part) G.parts[+i.dataset.part] = i.value; else if ("grade" in i.dataset) G.g = i.value; else G.fb = i.value; CM.html(box.querySelector("[data-net]"), net()); };
      box.onclick = async ev => { const b = ev.target.closest("[data-exc]"); if (!b || b.disabled) return; b.disabled = true; try { await o.excuse(t, e.student_code); S.changed = true; paint2(); draw(); const i = box.querySelector("[data-grade],[data-part]"); if (i) i.focus(); } catch (x) { b.disabled = false; o.toast(HX.errText(x)); } };
      const d = HX.dialog({ kick: e.name, title: `${tnum(t)}: ${t.title}`, body: box, actions: o.can() ? [{ t: "تحديث الدرجة", primary: 1, run: () => {
        if (P) { const i = G.parts.findIndex((v, j) => bad(v, +P[j].max)); if (i >= 0) throw { message: L2(`درجة «${P[i].name}» من 0 إلى ${g2(P[i].max)}`, `“${P[i].name}” is from 0 to ${g2(P[i].max)}`) }; } else if (bad(G.g, +t.max_grade)) throw { message: range(t.max_grade) };
        setEdit(t, e, P ? { parts: G.parts, fb: G.fb } : { g: G.g, fb: G.fb }); draw(); } }] : [] }); d.el.classList.add("hxg-cx");
    }
    async function save(sure) {
      if (S.busy || !n() || anyBad()) return; const gone0 = Object.keys(S.edits).filter(k => { const [t, e] = split(k); return orig(t, e) !== "" && val(t, e).trim() === ""; });
      if (gone0.length && !sure) return void HX.dialog({ title: "مسح درجات مرصودة؟", body: `<p>${L2(`سيُمسح ما رُصد من قبل: ${cn(gone0.length, "درجة واحدة", "درجتان", "درجات", "درجة")}.`, `${gone0.length} mark(s) recorded earlier will be cleared.`)}</p>`, actions: [{ t: "امسحها واحفظ", danger: 1, done: () => save(true) }, { t: "رجوع", primary: 1 }] });
      S.busy = true; S.err = ""; refresh(); let ok = 0; const by = {}; Object.keys(S.edits).forEach(k => (by[k.split("|")[0]] = by[k.split("|")[0]] || []).push(k));
      for (const id of Object.keys(by)) {
        const t = T.find(x => x.id === id), sent = by[id].map(k => [k, S.edits[k]]);
        try { await o.ensure([id]);
          const rows = sent.map(([k, d]) => { const e = split(k)[1], s = raw(t, e), P = o.parts(t), r = { code: e.student_code }; if (P) r.parts = (d.parts || partsV(t, e)).map(num); else r.grade = num(d.g != null ? d.g : orig(t, e)); r.bonus = Number(s.bonus || 0); r.feedback = d.fb != null ? d.fb.trim() : s.feedback || ""; return r; });
          await o.rpc(id, rows); rows.forEach(r => o.put(t, r)); S.changed = true; ok += rows.length; sent.forEach(([k, d]) => { if (S.edits[k] === d) delete S.edits[k]; }); await o.refresh(t); }
        catch (x) { S.err = HX.errText(x); }
      }
      S.busy = false; if (gone) return; draw(); if (ok && !S.err) o.toast(L2(`تم الحفظ: ${cn(ok, "درجة واحدة", "درجتان", "درجات", "درجة")}.`, `${ok} mark(s) saved.`));
    }
    const rz = () => { if (phone() !== was) { was = phone(); draw(); } else sync(); }; addEventListener("resize", rz);
    el.addEventListener("keydown", ev => { if (ev.key === "Escape" && el.querySelector(".hxg-cm")) { ev.preventDefault(); ev.stopPropagation(); return shut(); }
      const i = ev.target;
      // السهمان يمينًا ويسارًا: الخانة المجاورة في الصف نفسه، ما لم يكن المؤشر داخل الرقم
      if (/^Arrow(Left|Right)$/.test(ev.key) && i.closest && i.closest("td[data-cell]") && !ev.shiftKey && !ev.ctrlKey && !ev.metaKey && !ev.altKey) {
        const n = i.value == null ? 0 : i.value.length, all = i.tagName !== "INPUT" || i.selectionStart === 0 && i.selectionEnd === n, left = ev.key === "ArrowLeft"; if (!all && !(i.selectionStart === i.selectionEnd && i.selectionStart === (left ? 0 : n))) return;
        const c = [...i.closest("tr").querySelectorAll("td[data-cell] :is(input,button)")], x = c[c.indexOf(i) + (left === (getComputedStyle(el).direction === "rtl") ? 1 : -1)]; ev.preventDefault(); if (x) x.focus(); return; }
      if (!i.dataset || !i.dataset.c || !/^(Enter|ArrowDown|ArrowUp)$/.test(ev.key)) return; ev.preventDefault(); const id = i.dataset.c.split("|")[0], c = [...el.querySelectorAll(`[data-c^="${id}|"]`)], x = c[c.indexOf(i) + (ev.key === "ArrowUp" ? -1 : 1)]; if (x) { x.focus(); x.select(); } });
    el.addEventListener("focusin", ev => { const td = ev.target.closest && ev.target.closest("td[data-cell]"), h = td && el.querySelectorAll("thead th")[td.cellIndex]; el.querySelectorAll("thead th.at").forEach(x => x !== h && x.classList.remove("at")); if (h) h.classList.add("at"); if (ev.target.dataset && ev.target.dataset.c) ev.target.select(); });
    el.addEventListener("input", ev => { const i = ev.target; if (i.dataset.c) { const [t, e] = split(i.dataset.c); setEdit(t, e, { g: i.value }); i.classList.toggle("bad", bad(i.value, +t.max_grade)); i.classList.toggle("ed", !!S.edits[i.dataset.c]); return paint(t, e); }
      if ("q" in i.dataset) { S.q = i.value; S.lim = phone() ? 10 : 60; find(); } });
    el.addEventListener("change", ev => { if ("grp" in ev.target.dataset) { S.grp = ev.target.value; S.lim = 60; const b = el.querySelector(".hxg-sb"); if (b) b.scrollTo(0, 0); draw(); } });
    el.addEventListener("click", ev => { const b = ev.target.closest("button"), m = el.querySelector(".hxg-cm"); if (m && !m.contains(ev.target) && !(b && b.dataset.col)) shut(); if (!b) return; const d = b.dataset;
      if ("x" in d) return pg.leave(); if ("again" in d) return go(); if ("gsave" in d) return save(); if ("undo" in d) { S.edits = {}; S.err = ""; return draw(); }
      if (d.go) return turn(+d.go); if (d.col) return menu(b); if ("shut" in d) return shut(); if ("clear" in d) return clear(); if (d.sort) { S.sort = S.col; S.dir = d.sort === "asc" ? 1 : -1; shut(); return draw(); }
      if (d.flt) { S.f = d.flt; S.lim = step(); return draw(); } if ("srt" in d) { if (S.sort === "name") { S.sort = "sum"; S.dir = -1; } else if (S.dir < 0) S.dir = 1; else { S.sort = "name"; S.dir = 1; } return draw(); }
      if (d.open) return cellDlg(d.open); if ("hader" in d) return o.hader(k => out(() => o.go(k)));
      if (d.task) { const t = T.find(t => t.id === d.task); return out(() => o.open(t)); }
      if ("voice" in d) return pickTask(T, t => out(() => o.voice(t)));
      if ("io" in d) return n() ? HX.dialog({ title: "احفظ الكشف أولًا", body: `<p>كتبت درجات ولم تحفظها. احفظها قبل الاستيراد أو التصدير حتى تظهر في الملف.</p>`, actions: [{ t: "حسنًا", primary: 1 }] }) : o.io(one, { redraw: () => { S.changed = true; if (!gone) draw(); }, leave: out }); });
    async function go() { S.fail = ""; draw(); try { await o.load(); S.ready = true; T = o.tasks(); } catch (x) { S.fail = HX.errText(x) || "حاول مرة أخرى."; } draw(); if (o.at && !phone()) { const c = el.querySelector(`[data-col="${o.at}"]`); if (c) c.scrollIntoView({ block: "nearest", inline: "center" }); } }
    one = o.at || ""; go(); return pg;
  };
  // اختيار تكليف واحد من المادة، أو مادة من المواد
  const pick = (title, list, fn) => { const el = document.createElement("div"); el.className = "hxg-pick"; CM.html(el, list.map((x, i) => `<button type="button" data-n="${i}">${own(x.t)}<small>${x.s || ""}</small></button>`).join("")); const d = HX.dialog({ title, body: el }); el.onclick = e => { const b = e.target.closest("[data-n]"); if (b) d.close().then(() => fn(list[+b.dataset.n].v)); }; };
  const pickTask = (T, fn) => T.length === 1 ? fn(T[0]) : pick("أي تكليف ترصده بالصوت؟", T.map(t => ({ t: t.title, s: L2("من ", "out of ") + g2(t.max_grade), v: t })), fn);
  HXG.pickCourse = (cs, fn) => cs.length === 1 ? fn(cs[0].id) : pick("كشف درجات أي مادة؟", cs.map(c => ({ t: c.name, v: c.id })), fn);

  /* ---------- استيراد وتصدير ----------
     o: {course, n, tasks, at, can, export(t|null, pdf, {notes, sign}), read(t, file) → {file, rows, errs, warn}, save(t, r), photo(t, files), multi(file), nameOf, done()} */
  HXG.SHEETS = { rev: "كشف المراجعة: كل الدرجات والمحذوف منها", ctl: "كشف الكنترول النهائي: المتوسط فقط" };   // كل كشف ملف مستقل
  HXG.io = o => {
    const S = { t: o.at || "", tab: "exp", kind: "xls", notes: true, sign: true, r: null, busy: "", err: "" };
    const pg = HX.page({ cls: "hxg-io", label: "استيراد وتصدير الكشوف", small: true, busy: () => !!S.busy }), el = pg.el, task = () => o.tasks.find(t => t.id === S.t) || null;
    let at = 0; const steps = n => { const o = at; at = n; return `<ol class="hm-steps">${[L2("الملف", "File"), L2("المراجعة", "Review"), L2("الحفظ", "Save")].map((t, i) => `<li ${i <= n ? "data-on" : ""} ${i > o && i <= n ? "data-new" : ""} ${i === n ? 'aria-current="step"' : ""}>${t}</li>`).join("")}</ol>`; };
    const sw = (k, l, s) => `<label class="hxg-sw"><span>${l}${s ? `<small>${s}</small>` : ""}</span><input type="checkbox" role="switch" data-sw="${k}" ${S[k] ? "checked" : ""}></label>`;
    const exp = (k, i, l, s) => `<button type="button" class="hxg-ex" data-exp="${k}" ${S.busy ? "disabled" : ""} ${S.busy === k ? 'aria-busy="true"' : ""}><i class="${k.slice(-3)}">${I(i)}</i><span><b>${l}</b><small>${S.busy === k ? "جارٍ التجهيز…" : s}</small></span>${I("chevron_left", "dir")}</button>`;
    function draw() {
      const t = task(), P = t && t.parts && t.parts.length, r = S.r, ph = S.kind === "photo";
      const read = !r ? "" : `<div class="hxg-read"><p><b data-keep dir="auto">${esc(r.file)}</b>${HX.badge(r.rows.length ? "ok" : "warn", r.rows.length ? L2(`تمت قراءة ${cn(r.rows.length, "درجة واحدة", "درجتين", "درجات", "درجة")}`, `${r.rows.length} mark(s) read`) : "لا درجات جديدة في الملف")}</p>${r.warn.map(w => `<p class="w">${esc(w)}</p>`).join("")}
        ${r.rows.length ? `<ul>${r.rows.map(x => `<li><span>${own(o.nameOf(x.code))}<small>${nb(esc(x.code))}</small></span><b>${x.old ? `<s>${nb(esc(x.old))}</s> ` : ""}${nb(x.grade == null ? "—" : g2(x.grade) + (Number(x.bonus) ? " + " + g2(x.bonus) : ""))}</b></li>`).join("")}</ul>` : ""}${r.errs.length ? `<details ${r.rows.length && r.errs.length > 5 ? "" : "open"}><summary>${L2(cn(r.errs.length, "سطر واحد لن يُرصد", "سطران لن يُرصدا", "أسطر لن تُرصد", "سطرًا لن يُرصد"), `${r.errs.length} line(s) will not be saved`)}</summary><ul class="b">${r.errs.map(x => `<li>${own(x)}</li>`).join("")}</ul></details>` : ""}</div>`;
      CM.html(el, `<header class="hxg-ih"><div><small>${own(o.course)} • ${CM.n(o.n, CM.W.student)}</small><h1>استيراد وتصدير الكشوف</h1></div><button type="button" class="nu-ib" data-x aria-label="إغلاق">${I("close")}</button></header>
        <div class="hxg-is"><label><span>${L2("الكشف", "Sheet")}</span><select data-t><option value="">كل التكليفات في كشف واحد</option>${o.tasks.map(x => `<option value="${x.id}" ${S.t === x.id ? "selected" : ""}>${esc(x.title)}</option>`).join("")}</select></label>${o.can ? `<div class="hxg-seg" role="group" aria-label="استيراد أو تصدير"><button type="button" data-tab="exp" aria-pressed="${S.tab === "exp"}">${I("download")}<span>تصدير كشف</span></button><button type="button" data-tab="imp" aria-pressed="${S.tab === "imp"}">${I("upload_file")}<span>استيراد كشف</span></button></div>` : ""}</div>
        <div class="hxg-ib" data-on="${S.tab}"><section class="exp"><h2>${I("download")}<span>تصدير الكشف</span></h2>${t ? exp("xls", "table_view", "إكسل", "كشف هذا التكليف: الأسماء والدرجات والملاحظات") + exp("pdf", "picture_as_pdf", "PDF", "للطباعة أو الرصد باليد") : HX.groups(["rev", "ctl"].flatMap(w => [{ g: HXG.SHEETS[w], h: exp(w + "-xls", "table_view", "إكسل", "ملف مستقل") }, { g: HXG.SHEETS[w], h: exp(w + "-pdf", "picture_as_pdf", "PDF", "للطباعة والتوقيع") }]), x => x.h, true)}
          ${t ? "" : `<div class="hxg-sws">${sw("notes", "تضمين ملاحظات المصحح", "في كشف المراجعة (إكسل)")}${sw("sign", "إضافة خانات التوقيع")}</div>`}</section>
        ${o.can ? `<section class="imp"><h2>${I("upload_file")}<span>استيراد كشف درجات</span></h2>${steps(S.busy === "save" ? 2 : r && r.rows.length ? 1 : 0)}<div class="hxg-seg" role="group" aria-label="نوع الملف"><button type="button" data-kind="xls" aria-pressed="${!ph}">${I("table_view")}<span>Excel</span></button><button type="button" data-kind="photo" aria-pressed="${ph}">${I("photo_camera")}<span>صورة</span></button></div>
          ${ph && (!t || P) ? `<p class="hxg-dz off">${P ? "الصورة غير متاحة لتكليف مقسّم إلى أجزاء. استخدم Excel." : "اختر من الأعلى التكليف الذي تخصه الصورة."}</p>` : `<label class="hxg-dz">${I("cloud_upload")}<b>${ph ? "اختر صورة الكشف المكتوب باليد" : t ? "اسحب ملف Excel هنا أو اختره" : "اختر ملف Excel فيه عمود لكل تكليف"}</b><small>${ph ? "تظهر الصورة بجوار الأسماء لتنقل الدرجات منها بنفسك." : t ? "تراجع ما قُرئ أولًا، ولا يُحفظ شيء قبل موافقتك." : "تختار الأعمدة وتراجعها قبل الحفظ."}</small><input type="file" ${ph ? 'accept="image/*" multiple' : 'accept=".xlsx,.xls"'} aria-label="اختر الملف"></label>`}
          ${S.busy === "read" ? HX.loading("جارٍ قراءة الملف") : ""}${S.err ? `<p class="nu-err" role="alert">${esc(S.err)}</p>` : ""}${read}${r && r.rows.length ? `<button type="button" class="nu-b pri" data-imp ${S.busy ? 'disabled aria-busy="true"' : ""}>${I("check_circle")}<span>تأكيد الاستيراد وتحديث الكشف</span></button>` : ""}</section>` : ""}</div>`);
    }
    async function file(fs) {
      if (!fs.length || S.busy) return; const t = task(); S.err = ""; S.r = null;
      if (S.kind === "photo") return pg.close().then(() => o.photo(t, fs)); if (!t) return pg.close().then(() => o.multi(fs[0]));
      S.busy = "read"; draw(); try { S.r = await o.read(t, fs[0]); } catch (x) { S.err = x && x.message || HX.errText(x); } S.busy = ""; draw();
    }
    el.addEventListener("change", e => { const i = e.target; if (i.type === "file") return file([...i.files]); if ("t" in i.dataset) { S.t = i.value; S.r = null; S.err = ""; return draw(); } if (i.dataset.sw) S[i.dataset.sw] = i.checked; });
    el.addEventListener("dragover", e => { if (e.target.closest(".hxg-dz")) e.preventDefault(); }); el.addEventListener("drop", e => { if (!e.target.closest(".hxg-dz") || !e.dataTransfer.files.length) return; e.preventDefault(); file([...e.dataTransfer.files]); });
    el.addEventListener("click", async e => { const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
      if ("x" in d) return pg.leave(); if (d.tab) { S.tab = d.tab; return draw(); } if (d.kind) { S.kind = d.kind; S.r = null; S.err = ""; return draw(); }
      if (d.exp) { S.busy = d.exp; S.err = ""; draw(); try { await o.export(task(), d.exp.endsWith("pdf"), { which: d.exp.slice(0, 3), notes: S.notes, sign: S.sign }); } finally { S.busy = ""; draw(); } return; }
      if ("imp" in d) { S.busy = "save"; S.err = ""; draw(); try { await o.save(task(), S.r); } catch (x) { S.busy = ""; S.err = HX.errText(x); return draw(); } S.busy = ""; await pg.close(); o.done(); } });
    draw(); return pg;
  };
})();
