// تكليف جديد وتعديله (الشكل الجديد). الحفظ نفسه في staff.html (checkTask وsaveTask) لتستعمله الشاشتان.
(function () {
  "use strict";
  if (!window.HX || !HX.on) return;
  const HXF = window.HXF = {}, I = (n, c) => HX.icon(n, c), DAY = 864e5;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = v => { const s = CM.normDigits(v == null ? "" : String(v)).replace("٫", ".").replace(",", ".").trim(); return /^\d+(\.\d+)?$/.test(s) ? +s : NaN; };
  const p2 = n => String(n).padStart(2, "0"), ymd = d => d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()), noon = s => new Date(s + "T12:00:00");
  const at = (d, h, m) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m), plus = n => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); };
  const L2 = (ar, en) => CM.lang === "en" ? en : ar;   // جملة فيها رقم أو اسم: تُكتب بلغتها كاملة
  const dT = d => d.toLocaleDateString(CM.LOC, { day: "numeric", month: L2("long", "short") }), wT = d => d.toLocaleDateString(CM.LOC, { weekday: "long" }), hT = d => d.toLocaleTimeString(CM.LOC, { hour: "numeric", minute: "2-digit" });
  const dueT = d => dT(d) + " • " + hT(d), side = () => matchMedia("(min-width:1024px) and (min-height:500px)").matches, phone = () => !matchMedia("(min-width:600px) and (min-height:500px)").matches;
  let C, F, P, page, first = "";

  // تكليف دُمج من مجموعتين: لكل مجموعة موعدها وشروطها في F.grps، فلا تظهر الخانات المشتركة
  const isEx = () => F.type === "exam", EX = { term: "امتحان نهاية الترم", year: "امتحان نهاية العام" }, exMax = () => +course().exam_max > 0 ? g2(+course().exam_max) : "100";
  const isMan = () => isEx() || (F.t ? F.t.mode === "manual" : F.type === "manual" || (F.type === "parts" && F.way === "manual"));
  const course = () => C.courses.find(c => c.id === F.cid) || {};
  const people = (cid, g) => P.en.filter(e => e.course_id === cid && (!g || e.grp === g)), groups = cid => [...new Set(people(cid).map(e => e.grp).filter(Boolean))].sort();
  const who = (cid, g) => (g ? L2("مجموعة ", "Group ") + g : L2("الدفعة كاملة", "Whole class")) + (P.en.length ? " (" + CM.n(people(cid, g).length, CM.W.student) + ")" : "");
  const total = () => F.parts.reduce((a, p) => a + (num(p.max) || 0), 0), g2 = n => String(Math.round(n * 100) / 100);
  // أيام المحاضرات: ما سُجّل فعلًا، وما يُتوقع من أيام الأسابيع الثمانية الأخيرة
  function lectures(grp) {
    const now = Date.now(), mine = P.se.filter(x => x.course_id === F.cid && (!x.grp || !grp || x.grp === grp)).map(x => new Date(x.started_at)), wd = new Set(mine.filter(d => now - d < 56 * DAY).map(d => d.getDay())), out = mine.slice();
    for (let i = 1; i < 150 && wd.size; i++) { const d = plus(i); if (wd.has(d.getDay())) out.push(d); } return out;
  }
  // ما تغيّر في مواعيد المجموعات وشروطها، أو null
  const termsOut = () => {
    if (!F.grps) return null; let changed = false; const out = {};
    for (const T of Object.values(F.grps)) {
      const old = F.t.terms.groups[T.g], x = { ...old, at_home: T.home, absent_rule: T.home ? old.absent_rule : T.refuse ? "refuse" : "flag" };
      if (!T.man) { x.late = T.late ? "accept" : "close"; if (+T.due !== Date.parse(old.due_at)) x.due_at = T.due.toISOString(); }
      if (!T.home && T.day !== T.was) { if (!T.man) x.present_day = T.day || null; else if (T.day) x.due_at = new Date(T.day + "T23:59").toISOString(); }
      delete x.mode; out[T.g] = x; if (Object.keys(x).some(k => x[k] !== old[k])) changed = true;
    }
    return changed ? out : null;
  };
  const data = () => isEx() ? { exam: F.exam, man: true, title: F.title.trim(), details: "", max: num(F.max), due: "", late: "close", grp: F.grp || null, parts: null, home: true, day: "", absent: "flag", minus: {}, note: "" } : ({ mg: !!F.grps, terms: termsOut(), man: isMan(), title: F.title.trim(), details: F.details, max: F.type === "parts" ? total() : num(F.max), due: F.due ? F.due.toISOString() : "", late: F.late ? "accept" : "close", grp: F.grp || null, parts: F.type === "parts" ? F.parts.map(p => ({ name: p.name.trim(), max: num(p.max) })) : null,
    home: F.home, day: F.day, absent: F.refuse ? "refuse" : "flag", minus: F.minusOn ? Object.fromEntries(Object.entries(F.minus).map(([k, v]) => [k, num(v)])) : {}, note: F.why.trim(), made: F.made });
  const mark = () => JSON.stringify([F.cid, F.type, F.exam, F.way, F.title, F.details, F.max, +F.due, F.day, F.late, F.grp, F.parts, F.home, F.refuse, F.minusOn, F.minus, F.why, Object.values(F.grps || {}).map(T => [T.g, +T.due, T.day, T.late, T.home, T.refuse])]);

  /* ---------- اختيار اليوم والساعة: نفسه داخل الصفحة على الكمبيوتر، وفي نافذة على الأصغر ---------- */
  // o: {time, val, presets, grp, change(d)}
  function when(o) {
    const el = document.createElement("div"); el.className = "hxf-when"; let v = o.val;
    const lec = lectures(o.grp == null ? F.grp : o.grp), T = [[17, 0], [21, 0], [23, 59]], base = () => v || at(new Date(), 23, 59);
    const cal = HX.calendar({ value: v, min: F.t && v && v < new Date() ? v : new Date(), past: !o.time, lectures: lec, onPick: d => { const b = base(); set(at(d, b.getHours(), b.getMinutes())); } });
    const top = document.createElement("div"), bot = document.createElement("div"); top.className = "hxf-pre"; bot.className = "hxf-time"; if (o.presets) el.append(top); el.append(cal); if (o.time) el.append(bot);
    const next = lec.filter(d => ymd(d) > ymd(new Date())).sort((a, b) => a - b), last = lec.filter(d => ymd(d) < ymd(new Date())).sort((a, b) => b - a)[0], bef = next.map(d => new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1)).map((d, i) => [d, next[i]]).find(x => ymd(x[0]) > ymd(plus(1)));
    const pre = o.time ? [["اليوم", plus(0)], ["غدًا", plus(1)], ["بعد أسبوع", plus(7)], ...(bef ? [[L2("قبل محاضرة ", "Before ") + wT(bef[1]) + L2("", "'s lecture"), bef[0]]] : [])] : [["اليوم", plus(0)], ...(last ? [["آخر محاضرة", last]] : []), ...(next[0] ? [[L2("القادمة", "Next lecture"), next[0]]] : [])];
    const draw = () => {
      CM.html(top, pre.map(([t, d], i) => `<button type="button" data-pre="${i}" aria-pressed="${!!v && ymd(v) === ymd(d)}"><b>${esc(t)}</b><small>${dT(d)}</small></button>`).join(""));
      const b = base(), hm = p2(b.getHours()) + ":" + p2(b.getMinutes());
      if (o.time) CM.html(bot, `<span>الساعة</span>${T.map(([h, m]) => `<button type="button" data-time="${p2(h)}:${p2(m)}" aria-pressed="${hm === p2(h) + ":" + p2(m)}">${hT(at(b, h, m))}</button>`).join("")}<input type="time" data-clock value="${hm}" aria-label="ساعة أخرى">`);
    };
    const set = d => { v = d; draw(); o.change(d); }, clock = s => { const [h, m] = s.split(":").map(Number), b = base(); set(at(b, h, m)); };
    el.addEventListener("click", e => { const b = e.target.closest("[data-pre],[data-time]"); if (!b) return; if (b.dataset.time) { clock(b.dataset.time); el.querySelector(`[data-time="${b.dataset.time}"]`).focus(); return; } const d = pre[+b.dataset.pre][1]; set(at(d, 23, 59)); cal.pick(d); el.querySelector(`[data-pre="${b.dataset.pre}"]`).focus(); });
    el.addEventListener("change", e => { if ("clock" in e.target.dataset && e.target.value) clock(e.target.value); });
    draw(); return el;
  }
  function pickWhen(time, T) {
    const man = T === F ? isMan() : T.man, of = T === F ? "" : L2(" • مجموعة ", " • Group ") + T.g; let v = time ? T.due : T.day ? noon(T.day) : null; const box = document.createElement("div"), ok = document.createElement("button"); box.className = "hxf-pick"; ok.type = "button"; ok.className = "nu-b pri"; ok.dataset.ok = "";
    const say = () => { ok.disabled = !v; ok.textContent = !v ? "اختر اليوم" : time ? `${L2("تأكيد الموعد", "Set the due date")} (${dueT(v)})` : `${L2("تأكيد اليوم", "Choose")} (${wT(v)} ${dT(v)})`; }; say();
    box.append(when({ time, val: v, presets: 1, grp: T.g, change: d => { v = d; say(); } }), ok);
    const dl = HX.dialog({ title: (time ? L2("آخر موعد للتسليم", "Submission due date") : man ? L2("يوم الاستلام", "Hand-in day") : L2("يوم طرح المشروع", "Day the project was given")) + of, body: box, onClose: draw }); dl.el.classList.add("hxf-dl"); (box.querySelector(".hxf-pre [aria-pressed=true]") || box.querySelector("[data-pre]")).focus({ preventScroll: true }); dl.el.scrollTop = 0;
    ok.onclick = () => { if (time) T.due = v; else T.day = ymd(v); clear(time ? "due" : "day"); dl.close(); };
  }
  function pickCourse() {
    const L = F.t ? [course()] : C.courses, row = (c, g) => { const on = c.id === F.cid && (g || "") === (F.grp || ""); return `<button type="button" class="hxf-opt" data-c="${esc(c.id)}" data-g="${esc(g)}" aria-pressed="${on}"><span>${esc(who(c.id, g))}</span>${I(on ? "check_circle" : "radio_button_unchecked")}</button>`; };
    const dl = HX.dialog({ title: F.t ? "لمن هذا التكليف؟" : "المادة والمجموعة", body: L.map(c => `<div class="hxf-cs" role="group" aria-label="${esc(c.name)}"><b data-keep dir="auto">${esc(c.name)}</b>${row(c, "")}${groups(c.id).map(g => row(c, g)).join("")}</div>`).join(""), onClose: draw });
    dl.el.classList.add("hxf-dl"); dl.el.addEventListener("click", e => { const b = e.target.closest("[data-c]"); if (!b) return; if (b.dataset.c !== F.cid) F.minus = {}; if (isEx() && F.max === exMax()) { F.cid = b.dataset.c; F.max = exMax(); } F.cid = b.dataset.c; F.grp = b.dataset.g; dl.close(); });
  }

  /* ---------- الرسم ---------- */
  const isBad = (k, g) => !!F.bad && F.bad.k === k && (F.bad.g || "") === (g || ""), err = (k, g) => `<p class="hxf-e" data-e="${k}" role="alert" ${isBad(k, g) ? "" : "hidden"}>${isBad(k, g) ? esc(F.bad.m) : ""}</p>`, inv = (k, g) => isBad(k, g) ? 'aria-invalid="true"' : "";
  const sw = (k, on, t, s, g) => `<div class="hxf-sw"><span id="hxs-${k}${g || ""}"><b>${t}</b><small>${s}</small></span><button type="button" role="switch" data-sw="${k}" aria-checked="${!!on}" aria-labelledby="hxs-${k}${g || ""}"><i></i></button></div>`;
  const seg = (k, cur, l) => `<div class="hxf-seg" style="--n:${l.length}">${l.map(([v, t]) => `<button type="button" data-${k}="${v}" aria-pressed="${cur === v}">${t}</button>`).join("")}</div>`;
  const F1 = (l, h, c) => `<div class="hxf-f ${c || ""}"><span class="hxf-l">${l}</span>${h}</div>`, pick = (a, t, ic, on) => `<button type="button" class="hxf-in" ${a}><span${on ? "" : ' class="no"'}>${t}</span>${I(ic, ic === "keyboard_arrow_up" ? "dn" : "")}</button>`;
  function minusBox() {
    const q = CM.normDigits(F.q.trim()).replace(/[أإآ]/g, "ا"), n = Object.keys(F.minus).length, l = people(F.cid).filter(e => (!F.grp || e.grp === F.grp || e.student_code in F.minus) && (!q || String(e.name).replace(/[أإآ]/g, "ا").includes(q) || String(e.student_code).includes(q))).sort((a, b) => (b.student_code in F.pin) - (a.student_code in F.pin) || String(a.name).localeCompare(String(b.name), "ar"));
    return `<small class="hxf-n" role="status">${n ? L2("اخترت ", "Chosen: ") + CM.n(n, CM.W.student) : "لم تختر أحدًا"}</small><div class="hxf-ml">${l.map(e => { const on = e.student_code in F.minus; return `<div><label><input type="checkbox" data-mc="${esc(e.student_code)}" ${on ? "checked" : ""}><span><b data-keep dir="auto">${esc(e.name)}</b><small class="num">${esc(e.student_code)}${e.grp ? L2(" · مجموعة ", " · Group ") + esc(e.grp) : ""}</small></span></label>${on ? `<input inputmode="decimal" data-mv="${esc(e.student_code)}" value="${esc(F.minus[e.student_code])}" aria-label="${L2("قيمة خصم", "Marks off for")} ${esc(e.name)}">` : ""}</div>`; }).join("") || `<p>لا يوجد طالب بهذا الاسم.</p>`}</div>`;
  }
  const lateSw = (on, g) => sw("late", on, "السماح بالتسليم المتأخر", on ? "يُقبل بعد الموعد ويُعلَّم «متأخر»" + (C.penalty ? "، وتُخصم 10 درجات تلقائيًّا" : "") : "يُغلق التسليم عند الموعد", g);
  const refuseSw = (on, man, g) => sw("refuse", on, man ? "رفض مشروع الطالب إذا كان غائبًا يوم الاستلام" : "رفض تسليم الطالب إذا كان غائبًا يوم طرح المشروع", on ? "ويمكنك استثناء من تقبل عذره" : "يُقبل عمله ويُعلَّم «متأخر»", g);
  const placeSeg = home => F1("مكان تنفيذ المشروع", seg("place", home ? "home" : "college", [["college", "في الكلية"], ["home", "في البيت"]]), "plc"), dayTxt = d => d ? wT(noon(d)) + " " + dT(noon(d)) : "اختر اليوم";
  const grpBox = T => `<div class="hxf-box hxf-tg fw2" data-tg="${esc(T.g)}" role="group" aria-label="${L2("مجموعة", "Group")} ${esc(T.g)}"><div class="hxf-bh"><b>${L2("موعد مجموعة", "Dates of group")} <bdi data-keep>${esc(T.g)}</bdi></b></div>
        ${placeSeg(T.home)}
        ${T.man ? "" : `<div class="hxf-f${T.home ? " all" : ""}"><span class="hxf-l">آخر موعد</span>${pick("data-due", dueT(T.due), "calendar_month", 1)}</div>`}
        ${T.home ? "" : `<div class="hxf-f${T.man ? " all" : ""}"><span class="hxf-l">${T.man ? "يوم الاستلام" : "يوم طرح المشروع"}</span>${pick("data-day-pick " + inv("day", T.g), dayTxt(T.day), "calendar_month", T.day)}${err("day", T.g)}</div>`}
        ${T.man ? "" : lateSw(T.late, T.g)}${T.home ? "" : refuseSw(T.refuse, T.man, T.g)}</div>`;
  // امتحان نهاية الترم أو العام: الدرجة فقط. لا موعد ولا شروط، ولا شيء يصل إلى الطلبة
  const exBody = () => `${F.t ? "" : F1("أي امتحان؟", seg("exam", F.exam, [["term", "نهاية الترم"], ["year", "نهاية العام"]]), "fw2")}
        <label class="hxf-f fw2"><span class="hxf-l">الدرجة النهائية</span><input class="hxf-in" inputmode="decimal" data-k="max" value="${esc(F.max)}" ${inv("max")}>${err("max")}</label>
        <div class="hxf-note by fw2">${I("lock")}<b>سري: لا يظهر للطلبة</b><span>لا يمكن إعلانه، ولا يصل عنه أي إشعار. للرصد وكشف الإكسل فقط، ولا يدخل في متوسط الأعمال الفصلية.</span></div>`;
  function body() {
    const man = isMan(), parts = F.type === "parts", types = F.t ? [man ? ["manual", "رصد يدوي"] : ["app", "من التطبيق"], ["parts", "مقسّم أجزاء"]] : [["app", "من التطبيق"], ["manual", "رصد يدوي"], ["parts", "مقسّم أجزاء"], ["exam", "امتحان نهائي"]], gs = groups(F.cid), dayT = man ? "يوم الاستلام" : "يوم طرح المشروع", dayB = dayTxt(F.day);
    return `<div class="hxf-c hxf-g">
        ${F.t && (!gs.length || F.grps) ? "" : F1(F.t ? "لمن" : "المادة والمجموعة", pick("data-course", F.t ? esc(who(F.cid, F.grp)) : `<bdi data-keep>${esc(course().name)}</bdi><br>${esc(who(F.cid, F.grp))}`, "keyboard_arrow_up", 1), "fw1")}
        <label class="hxf-f fw1"><span class="hxf-l">${isEx() ? "اسم الامتحان" : man ? "اسم الرصد" : "عنوان التكليف"}</span><input type="text" class="hxf-in" data-k="title" maxlength="200" value="${esc(F.title)}" placeholder="${man ? "مثلًا: اسكتشات المرسم" : "مثلًا: تصميم فراغ داخلي"}" autocomplete="off" ${inv("title")}>${err("title")}</label>
        ${F.t && isEx() ? "" : F1("نوع التكليف", seg("type", F.type, types), "fw2 hxf-ty")}
        ${isEx() ? exBody() : `        ${!man ? `<div class="hxf-note fw2">${I("add_to_drive")}<b>${C.drive ? "التسليم عبر Google Drive الطالب" : "التسليم برابط"}</b><i>صلاحية عرض</i><span>${C.drive ? "يرفع الطالب ملفاته إلى حسابه في Google Drive ويمنح التطبيق إذن رؤيتها، أو يضع رابطًا." : "يضع الطالب رابطًا لعمله، مثل رابط Google Drive."}</span></div>` : `<div class="hxf-note by fw2">${I("edit_note")}<b>رصد دون تسليم</b><span>لن يرفع الطلبة ملفات. ترصد الدرجات من الكشف أو بالصوت بعد التقييم.</span></div>`}
        ${parts ? `<div class="hxf-box fw2"><div class="hxf-bh"><b>أجزاء التكليف <span>(${L2("المجموع", "Total")}: ${g2(total())})</span></b><button type="button" class="nu-b ink" data-padd ${F.parts.length > 9 ? "disabled" : ""}>${I("add")}إضافة جزء</button></div>
          ${F.t ? "" : seg("way", F.way, [["app", "يُسلَّم من التطبيق"], ["manual", "يُرصد يدويًّا"]])}
          <div class="hxf-ps">${F.parts.map((p, i) => `<div><input type="text" class="hxf-in" data-pn="${i}" maxlength="60" value="${esc(p.name)}" placeholder="اسم الجزء" aria-label="${L2("اسم الجزء", "Name of part")} ${i + 1}" ${F.bad && F.bad.k === "parts" && !p.name.trim() ? 'aria-invalid="true"' : ""}><input class="hxf-in" inputmode="decimal" data-pm="${i}" value="${esc(p.max)}" placeholder="الدرجة" aria-label="${L2("درجة الجزء", "Mark of part")} ${i + 1}" ${F.bad && F.bad.k === "parts" && !(num(p.max) > 0) ? 'aria-invalid="true"' : ""}>${F.parts.length > 2 ? `<button type="button" class="nu-ib" data-pdel="${i}" aria-label="${L2("احذف الجزء", "Remove part")} ${i + 1}">${I("delete")}</button>` : ""}</div>`).join("")}</div>${err("parts")}</div>` : ""}
        <label class="hxf-f"><span class="hxf-l">الدرجة النهائية</span><input class="hxf-in" inputmode="decimal" data-k="max" value="${esc(parts ? g2(total()) : F.max)}" ${parts ? "readonly" : ""} ${inv("max")}>${err("max")}</label>
        ${F.grps ? Object.values(F.grps).map(grpBox).join("") : `${man ? `<div class="hxf-f due"><span class="hxf-l">${dayT}</span>${pick("data-day-pick " + inv("day"), dayB, "calendar_month", F.day)}${err("day")}</div>` : `<div class="hxf-f due"><span class="hxf-l">آخر موعد</span>${pick("data-due " + inv("due"), F.due ? dueT(F.due) : "اختر الموعد", "calendar_month", F.due)}${err("due")}</div>`}
        ${placeSeg(F.home)}
        ${!man && !F.home ? `<div class="hxf-f fw2"><span class="hxf-l">${dayT} <small>لمقارنة حضور الطلبة به</small></span>${pick("data-day-pick " + inv("day"), dayB, "calendar_month", F.day)}${err("day")}</div>` : ""}`}
      `}</div>
      ${isEx() ? "" : `<div class="hxf-c">${man || F.grps ? "" : lateSw(F.late)}
        ${F.home || F.grps ? "" : refuseSw(F.refuse, man)}
        <details class="hxf-more" ${F.more ? "open" : ""}><summary><span><b>${man ? "خصم لطلبة معيّنين" : "المطلوب من الطلبة، وخصم لطلبة معيّنين"}</b><small>اختياري</small></span>${I("keyboard_arrow_up", "dn")}</summary>
          ${man ? "" : `<label class="hxf-f"><span class="hxf-l">المطلوب <small>يظهر للطالب</small></span><textarea class="hxf-in" data-k="details" rows="4" maxlength="4000" placeholder="المقاس، والخامة، وعدد اللوحات، وطريقة الإخراج…">${esc(F.details)}</textarea></label>`}
          ${sw("minus", F.minusOn, "خصم لطلبة معيّنين", "يُطرح من درجة هذا التكليف تلقائيًّا، ويراه الطالب")}
          ${F.minusOn ? `<div class="hxf-mt"><label class="hxf-f"><span class="hxf-l">قيمة الخصم</span><input class="hxf-in" inputmode="decimal" data-k="amt" value="${esc(F.amt)}"></label><label class="hxf-f"><span class="hxf-l">السبب</span><input type="text" class="hxf-in" data-k="why" maxlength="300" value="${esc(F.why)}" placeholder="مثلًا: تأخير المرحلة الأولى"></label><label class="hxf-f a"><span class="hxf-l">ابحث بالاسم أو الكود</span><input type="text" class="hxf-in" data-k="q" value="${esc(F.q)}" autocomplete="off"></label></div>${err("minus")}<div class="hxf-mb">${minusBox()}</div>` : ""}
        </details></div>`}`;
  }
  const goT = () => isMan() ? "إنشاء كشف الرصد" : "إنشاء وإتاحة التكليف", reach = () => { const n = people(F.cid, F.grp).length; return isEx() ? "سري: لا يظهر للطلبة ولا يمكن إعلانه" : isMan() ? "لا يراه الطلبة حتى تعلن الدرجات" : n ? L2("سيصل إشعار إلى ", "A notification goes to ") + CM.n(n, CM.W.student) : "سيظهر للطلبة في صفحتهم"; };
  function draw() {
    const el = page && page.el; if (!el || !el.isConnected) return; const sc = el.querySelector(".hxf-b"), y = sc ? sc.scrollTop : 0, a = document.activeElement, key = a && el.contains(a) && ["k", "pn", "pm", "type", "exam", "way", "place", "sw", "mc", "mv"].find(k => k in a.dataset), sel = key && (a.closest("[data-tg]") ? `[data-tg="${a.closest("[data-tg]").dataset.tg}"] ` : "") + `[data-${key}="${a.dataset[key]}"]`, man = isMan(), big = side() && !F.t, cal = big && !isEx(), busy = F.busy ? "disabled" : "";
    const top = F.err ? `<p class="hxf-err" role="alert">${esc(F.err)}</p>` : `<p class="hxf-err" hidden></p>`, warn = P.err ? `<div class="hxf-warn" role="alert"><span>تعذّر تحميل المجموعات ومواعيد المحاضرات.</span><button type="button" class="nu-b" data-again>حاول مرة أخرى</button></div>` : "";
    const foot = F.t ? `<footer class="hxf-ft"><button type="button" class="nu-b pri" data-save ${busy}>${F.busy ? "جارٍ الحفظ…" : "حفظ التعديلات"}</button><button type="button" class="nu-b" data-close ${busy}>إلغاء</button></footer>` : "";
    const cta = big ? (F.ask ? `<div class="hxf-ask" role="group" aria-label="تأكيد"><span><b>${man ? "إنشاء الكشف الآن؟" : "نشر التكليف الآن؟"}</b><small>${reach()}</small></span><button type="button" class="nu-b pri" data-yes ${busy}>${man ? "تأكيد" : "تأكيد النشر"}</button><button type="button" class="nu-b" data-no ${busy}>تراجع</button></div>` : `<button type="button" class="nu-b pri hxf-cta" data-pub ${busy}><span>${I("rocket_launch")}${F.busy ? "جارٍ الحفظ…" : man ? "إنشاء كشف الرصد" : "نشر التكليف وإرسال الإشعار"}</span><kbd dir="ltr">Ctrl+Enter</kbd></button>`)
      : phone() ? `<button type="button" class="nu-b pri hxf-cta" data-pub ${busy}>${F.busy ? "جارٍ الحفظ…" : goT()}</button>` : `<div class="hxf-swipe" ${F.busy ? "inert" : ""}></div>`;
    CM.html(el, `<header class="hxf-h"><button type="button" class="nu-ib" data-close aria-label="${F.t || phone() ? "إغلاق" : "رجوع"}" ${busy}>${F.t || phone() ? I("close") : I("arrow_back", "bk")}</button><div>${F.t ? `<small>تعديل بيانات التكليف</small><h1>${isEx() ? "تعديل الامتحان" : man ? "تعديل الرصد اليدوي" : "تعديل التكليف"}</h1>` : `<h1>إضافة تكليف جديد</h1><small>نوع التسليم والدرجة، وموعد مربوط بمحاضراتك</small>`}</div>${F.t ? "" : `<button type="button" class="nu-ib hxf-hd" data-hader aria-label="اسأل حاضر">${HX.face()}</button><button type="button" class="nu-b pri" data-pub ${busy}>${phone() ? (man ? "إنشاء" : "نشر") : goT()}</button>`}</header>
      <div class="hxf-b">${warn}${top}<div class="hxf-cols${isEx() ? " ex" : ""}"><div class="hxf-m">${body()}${cal || F.t ? "" : cta}</div>${cal ? `<aside class="hxf-c hxf-cal"><div class="hxf-bh"><b>${man ? "يوم الاستلام" : "تقويم التسليم والمحاضرات"}</b><span class="hxf-d" role="status"></span></div>${err(man ? "day" : "due")}<div data-cal></div>${cta}</aside>` : ""}</div></div>${foot}`);
    if (cal) { const put = () => { el.querySelector(".hxf-d").textContent = man ? (F.day ? wT(noon(F.day)) + " " + dT(noon(F.day)) : "") : F.due ? dueT(F.due) : ""; }; put(); el.querySelector("[data-cal]").append(when({ time: !man, val: man ? (F.day ? noon(F.day) : null) : F.due, change: d => { if (man) F.day = ymd(d); else F.due = d; clear(man ? "day" : "due"); put(); } })); }
    const s = el.querySelector(".hxf-swipe"); if (s) { const h = HX.swipe(s, man ? "اسحب لإنشاء الكشف" : "اسحب للنشر وإرسال الإشعار", () => { if (ready()) send(); else h.reset(); }); }
    const b = el.querySelector(".hxf-b"); b.scrollTop = y; const f = sel && el.querySelector(sel); if (f) f.focus({ preventScroll: true });
  }
  const clear = k => { if (!F.bad || F.bad.k !== k) return; F.bad = null; page.el.querySelectorAll(`[data-e="${k}"]`).forEach(e => { e.hidden = true; e.textContent = ""; }); page.el.querySelectorAll("[aria-invalid]").forEach(e => e.removeAttribute("aria-invalid")); };

  /* ---------- الحفظ ---------- */
  function ready() {
    const lack = Object.values(F.grps || {}).find(T => !T.home && T.refuse && !T.day), b = C.check(data()) || (lack && { k: "day", g: lack.g }); F.err = ""; F.bad = b ? { k: b.k, g: b.g, m: b.g ? L2(`اختر ${lack.man ? "يوم الاستلام" : "يوم طرح المشروع"} لمجموعة ${b.g} ليُقارن حضور الطلبة به.`, `Choose the ${lack.man ? "hand-in day" : "day the project was given"} for group ${b.g}, so attendance can be compared with it.`) : b.k === "parts" ? "اكتب اسم كل جزء ودرجته." : b.k === "day" ? "اختر اليوم من التقويم ليُقارن حضور الطلبة به، أو اختر «في البيت»." : b.k === "max" ? "اكتب درجة أكبر من صفر." : b.k === "minus" ? "قيمة الخصم أكبر من صفر ولا تزيد على الدرجة النهائية." : C.errText({ message: b.m }) } : null;
    if (!b) return true; F.ask = false; if (b.k === "minus") F.more = true; draw();
    const el = (b.g && page.el.querySelector(`[data-tg="${b.g}"]`)) || page.el, t = { title: "[data-k=title]", parts: ".hxf-ps [aria-invalid]", max: "[data-k=max]", due: "[data-due]", day: "[data-day-pick]", minus: "[data-k=amt]" }[b.k], x = [...el.querySelectorAll(t)].find(e => e.offsetParent), note = [...el.querySelectorAll(`[data-e="${b.k}"]`)].find(e => e.offsetParent);
    if (x) x.focus({ preventScroll: true }); (note || x || el).scrollIntoView({ block: "center" }); return false;
  }
  function ask() {
    if (F.busy || !ready()) return; if (side()) { F.ask = true; draw(); page.el.querySelector("[data-yes]").focus(); return; }
    const man = isMan(), r = (a, b, k) => `<div><span>${a}</span><b ${k || ""}>${b}</b></div>`, day = F.day ? wT(noon(F.day)) + " " + dT(noon(F.day)) : "", dl = HX.dialog({ title: man ? "إنشاء كشف الرصد" : "تأكيد نشر التكليف", body: `<div class="hxf-sum">${r(isEx() ? "الامتحان" : man ? "الرصد" : "التكليف", esc(F.title), 'data-keep dir="auto"')}${r("المادة", esc(course().name), 'data-keep dir="auto"')}${r("لمن", esc(who(F.cid, F.grp)))}${man ? (day ? r("يوم الاستلام", day) : "") : r("آخر موعد", dueT(F.due))}${r("الدرجة", g2(data().max))}</div><p>${reach()}</p><div class="hxf-swipe"></div>` }); dl.el.classList.add("hxf-dl");
    HX.swipe(dl.el.querySelector(".hxf-swipe"), man ? "اسحب لإنشاء الكشف" : "اسحب للنشر وإرسال الإشعار", () => dl.close().then(send)); if (matchMedia("(hover:hover)").matches) dl.el.querySelector(".nu-sw button").focus();
  }
  async function send() {
    if (F.busy || !ready()) return; F.busy = true; F.ask = false; draw(); const f = data();
    try { const id = await C.save(F.cid, f, F.t); F.busy = false; first = mark(); const cid = F.cid, man = f.man, t = F.t; await page.close(); C.done(id, cid, man, t); }
    catch (e) { F.made = f.made; F.busy = false; F.err = C.errText(e); draw(); page.el.querySelector(".hxf-b").scrollTop = 0; }
  }

  async function load() {
    P.err = ""; const ids = F.t ? [F.cid] : C.courses.map(c => c.id);
    try { const [en, se] = await Promise.all([CM.fetchAll(() => C.sb.from("enrollments").select("course_id,student_code,name,grp").in("course_id", ids).order("course_id").order("student_code")), CM.fetchAll(() => C.sb.from("sessions").select("course_id,grp,started_at").in("course_id", ids).order("started_at"))]); P.en = en; P.se = se; }
    catch (e) { P.err = HX.errText(e) || "x"; }
    if (page) { page.el.removeAttribute("data-wait"); draw(); }
  }
  // ctx: {sb, courses, cid, task, drive, penalty, check, save, errText, hader(go), done}
  HXF.open = ctx => {
    if (page && page.el.isConnected) return; C = ctx; const t = ctx.task || null, m = (t && t.minus) || {}, v = Object.values(m), ps = t && Array.isArray(t.parts) && t.parts.length ? t.parts : null, d = t && t.present_day ? new Date(String(t.present_day).length > 10 ? t.present_day : t.present_day + "T12:00:00") : null, man = t && t.mode === "manual", hand = man && t.due_at ? new Date(t.due_at) : null;
    P = { en: [], se: [], err: "" };
    F = { t, cid: t ? t.course_id : ctx.cid, grp: (t && t.grp) || "", type: t && t.exam_kind ? "exam" : ps ? "parts" : man ? "manual" : "app", way: man ? "manual" : "app", exam: (t && t.exam_kind) || "term", title: t ? t.title : "", details: (t && t.details) || "", max: t ? g2(Number(t.max_grade)) : "100", due: man ? null : t ? new Date(t.due_at) : at(plus(7), 23, 59), day: man ? (hand && ctx.hand(t) ? ymd(hand) : "") : d ? ymd(d) : "", home: !!(t && t.at_home), late: !t || t.late !== "close", refuse: !!t && t.absent_rule === "refuse",
      parts: ps ? ps.map(p => ({ name: p.name, max: g2(Number(p.max)) })) : [{ name: "", max: "50" }, { name: "", max: "50" }], minusOn: v.length > 0, minus: Object.fromEntries(Object.entries(m).map(([k, x]) => [k, String(x)])), amt: v.length ? String(v[0]) : "1", pin: Object.assign({}, m), why: (t && t.minus_note) || "", q: "", more: !!t && !!((t.details && !man) || v.length), ask: false, busy: false, bad: null, err: "", made: null, grps: null };
    if (t && t.terms && t.terms.groups) F.grps = Object.fromEntries(Object.keys(t.terms.groups).sort((a, b) => a.localeCompare(b, "ar")).map(g => { const x = t.terms.groups[g], hand = x.mode === "manual", day = hand ? (ctx.hand({ ...t, ...x, at_home: false }) ? ymd(new Date(x.due_at)) : "") : x.present_day ? (String(x.present_day).length > 10 ? ymd(new Date(x.present_day)) : x.present_day) : "";
      return [g, { g, man: hand, due: hand ? null : new Date(x.due_at), day, was: day, late: x.late !== "close", home: !!x.at_home, refuse: !x.at_home && x.absent_rule === "refuse" }]; }));
    first = mark(); let ph = phone(), sd = side(); const rz = () => { if (ph !== phone() || sd !== side()) { ph = phone(); sd = side(); F.ask = false; draw(); } };
    page = HX.page({ cls: "hxf", label: t ? "تعديل التكليف" : "إضافة تكليف جديد", small: !!t, dirty: () => mark() !== first, busy: () => F.busy, onClose: () => window.removeEventListener("resize", rz) }); page.el.setAttribute("data-wait", ""); window.addEventListener("resize", rz); wire(page.el); draw(); load();
    if (matchMedia("(hover:hover)").matches) page.el.querySelector("[data-k=title]").focus({ preventScroll: true });
  };
  function wire(el) {
    el.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b || b.disabled) return; const d = b.dataset;
      if ("close" in d) return void page.leave(); if ("pub" in d) return ask(); if ("yes" in d || "save" in d) return void send(); if ("no" in d) { F.ask = false; return draw(); } if ("again" in d) return void load();
      if ("course" in d) return pickCourse(); const w = b.closest("[data-tg]"), T = w ? F.grps[w.dataset.tg] : F; if ("due" in d) return pickWhen(true, T); if ("dayPick" in d) return pickWhen(false, T); if ("hader" in d) return C.hader(k => page.leave(() => C.go(k)));
      if (d.type) { if (d.type !== F.type) { if (d.type === "parts" && !F.t && F.parts.every(p => !p.name)) { const x = num(F.max) || 100, h = Math.floor(x) / 2; F.parts = [{ name: "", max: g2(h) }, { name: "", max: g2(x - h) }]; } if (F.type === "parts") F.max = g2(total() || 100); if (isEx()) { if (F.max === exMax()) F.max = "100"; if (F.title === EX[F.exam]) F.title = ""; } F.type = d.type; if (isEx()) { if (!F.title.trim()) F.title = EX[F.exam]; if (F.max === "100") F.max = exMax(); clear("title"); } if (d.type === "manual" || d.type === "app") F.way = d.type; F.bad = null; } }
      else if (d.exam) { if (!F.title.trim() || F.title === EX[F.exam]) F.title = EX[d.exam]; F.exam = d.exam; clear("title"); }
      else if (d.way) { F.way = d.way; F.bad = null; } else if (d.place) { T.home = d.place === "home"; if (T.home) T.refuse = false; clear("day"); }
      else if (d.sw) { const k = { late: "late", refuse: "refuse", minus: "minusOn" }[d.sw]; T[k] = !T[k]; if (k === "refuse") clear("day"); } else if ("padd" in d) { F.parts.push({ name: "", max: "" }); draw(); return el.querySelector(`[data-pn="${F.parts.length - 1}"]`).focus(); }
      else if (d.pdel) { F.parts.splice(+d.pdel, 1); } else return;
      draw();
    });
    el.addEventListener("toggle", e => { if (e.target.matches(".hxf-more")) F.more = e.target.open; }, true);
    const list = y => { CM.html(el.querySelector(".hxf-mb"), minusBox()); el.querySelector(".hxf-ml").scrollTop = y || 0; };
    el.addEventListener("input", e => {
      const i = e.target, d = i.dataset, v = i.value; if (d.k === "q") { F.q = v; return list(); } if (d.k) { F[d.k] = v; return clear(d.k === "amt" ? "minus" : d.k); }
      if (d.mv) { F.minus[d.mv] = v; return clear("minus"); }
      if (d.pn || d.pm) { F.parts[+(d.pn || d.pm)][d.pn ? "name" : "max"] = v; clear("parts"); el.querySelector("[data-k=max]").value = g2(total()); el.querySelector(".hxf-bh b span").textContent = `(${L2("المجموع", "Total")}: ${g2(total())})`; }
    });
    el.addEventListener("change", e => { const c = e.target.dataset.mc; if (!c) return; if (e.target.checked) F.minus[c] = F.amt; else delete F.minus[c]; list(el.querySelector(".hxf-ml").scrollTop); const n = el.querySelector(`[data-mc="${CSS.escape(c)}"]`); if (n) n.focus({ preventScroll: true }); });
    el.addEventListener("keydown", e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (F.t || F.ask) send(); else ask(); } });
  }
})();
