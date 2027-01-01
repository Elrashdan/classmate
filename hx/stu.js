// شاشات الطالب: الرئيسية (تسجيل الحضور من الصفحة نفسها)، الغياب، التكليفات، الدرجات، الجدول.
// الرسم هنا فقط؛ البيانات والأوامر من index.html، وكل زر يحمل السمة التي تربطها renderHome بأمرها.
(function () {
  "use strict";
  const HXU = {}, D = { SHORT: 864e5 };
  // ما يظهر في صفحة التكليفات: المطلوب، والفائت، والسابق
  HXU.split = (list, cat, order) => { const by = k => list.filter(t => k.includes(cat(t))); return { todo: by(["todo"]).sort(order), missed: by(["missed"]).sort((a, b) => order(b, a)), old: by(["done", "graded", "wait"]).sort((a, b) => order(b, a)), n: { todo: by(["todo"]).length, wait: by(["done"]).length, graded: by(["graded"]).length } }; };
  HXU.hours = (slots, periods) => { const min = v => { const [h, m] = String(v || "0:0").split(":").map(Number); return h * 60 + m; }, p = n => (periods || [])[n - 1] || {}; return Math.round((slots || []).reduce((a, s) => a + Math.max(0, min(p(s.p_to || s.p_from).to) - min(p(s.p_from).from)), 0) / 6) / 10; };
  if (typeof module !== "undefined" && module.exports) { module.exports = HXU; if (typeof window === "undefined") return; }
  window.HXU = HXU; if (!window.HX || !HX.on) return;

  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const L2 = (ar, en) => CM.lang === "en" ? en : ar, own = t => `<bdi data-keep dir="auto">${esc(t)}</bdi>`, num = v => `<bdi class="num">${v}</bdi>`;
  const I = n => HX.icon(n), dots = l => l.filter(Boolean).join(" • ");
  const card = (cls, title, end, body) => `<section class="hxu-k ${cls}"><header><h2>${title}</h2>${end || ""}</header>${body}</section>`;
  const link = (t, a) => `<button type="button" class="hxu-ln" ${a}>${t}</button>`;
  const say = t => esc(t).replace(/(\d) م(?![\u0600-\u06FF])/g, "$1\u00a0م");
  const T1 = t => esc(t).replace(/: /, ":<br>");
  const none = t => `<p class="hxu-no">${t}</p>`;
  const kinds = { ok: "ok", warn: "warn", bad: "bad", none: "" };
  const cols = (main, side) => `<div class="hxu-c"><div class="hxu-m">${main}</div><div class="hxu-s">${side}</div></div>`;
  const wrap = (tab, h) => `<div class="pg"><div id="hxu" class="hxu" data-tab="${tab}">${h}</div></div>`;
  // أول تحميل فشل: رسالة وزر إعادة بدل انتظار بلا نهاية
  const fail = () => `<div class="hxu-fail" role="alert"><b>${L2("تعذّر تحميل التكليفات والدرجات الآن.", "Assignments and marks could not load.")}</b><p>${L2("سنحاول مرة أخرى تلقائيًّا خلال ثوانٍ.", "We will try again in a few seconds.")}</p><button type="button" class="nu-b dark" data-tkretry>${L2("أعد المحاولة", "Try again")}</button></div>`;
  const seg = (m, on) => `<div class="hxu-seg hxu-ph" role="group" aria-label="${L2("التكليفات والدرجات", "Assignments and marks")}">${[["tasks", L2("التكليفات", "Assignments")], ["grades", L2("الدرجات", "Marks")]].map(([k, t]) => `<button type="button" data-stab="${k}" aria-pressed="${k === on}">${t}</button>`).join("")}</div>`;
  const empty = (img, t, s, act) => `<section class="hxu-k hxu-em">${HDS.M(img, "hxu-er")}<h2>${t}</h2>${s ? `<p>${s}</p>` : ""}${act || ""}</section>`;
  const tm = d => new Date(d).toLocaleTimeString(CM.LOC, { hour: "numeric", minute: "2-digit" });
  const where = (m, s) => dots([s.room ? own(s.room) : "", ...(s.staff || []).map(x => own(x.n))]);

  /* ---------- نتيجة تسجيل الحضور: رسالة واحدة في المنتصف، وحاضر كبير بتعبيره ----------
     r من describe() في index.html: كل سطر فيه نوع: "" تحقَّق، وx السبب، وq ما يفعله الطالب الآن. */
  const POSE = { already: "peace", closed: "sleep", too_far: "think", no_location: "think", expired_qr: "scan", bad_qr: "scan", expired_code: "scan", other_group: "point", net: "sorry" };
  HXU.result = (r, c) => {
    const ok = r.k === "ok", of = k => (r.checks || []).filter(x => x[0] === k).map(x => x[1]), good = of(""), why = of("x"), next = of("q");
    const pose = ok && r.why !== "already" ? "joy" : r.k === "warn" ? "tablet" : POSE[r.why] || "sorry";
    return `<div class="hxok ${r.k}"><div class="hxok-a"><img src="art/h-${pose}${pose === "joy" ? "" : ".still"}.webp" width="640" height="640" alt=""></div>
      <h2>${T1(r.title)}</h2><p class="c">${own(c.name)}</p>${why.map(t => `<p>${say(t)}</p>`).join("")}
      ${good.length ? `<ul class="g">${good.map(t => `<li>${I("check")}<span>${say(t)}</span></li>`).join("")}</ul>` : ""}${next.length ? `<div class="n"><b>${ok ? L2("ملاحظة", "Note") : L2("ماذا تفعل الآن؟", "What to do now")}</b>${next.map(t => `<p>${say(t)}</p>`).join("")}</div>` : ""}
      <footer>${r.retry ? `<button type="button" class="nu-b pri" data-retry="${esc(c.id)}">${L2("أعد المحاولة", "Try again")}</button>` : ""}<button type="button" class="nu-b${r.retry ? "" : ok ? " pri" : " dark"}" data-close>${L2("حسنًا", "OK")}</button></footer></div>`;
  };

  /* ---------- الرئيسية ---------- */
  function reg(m, c) {
    const s = c.session, mine = s.mine, done = mine && mine.status !== "pending", can = m.can(c), sl = m.slotOf(c), res = m.results[c.id], busy = m.busy === c.id, v = m.drafts[c.id] || "";
    const lec = L2("المحاضرة ", "Lecture ") + s.n, sub = dots([lec, ...(sl && where(m, sl) ? [where(m, sl)] : [s.grp ? L2("مجموعة ", "Group ") + own(s.grp) : L2("الدفعة كاملة", "Whole class")])]);
    const end = s.ends_in_ms > 0 && m.at ? tm(m.at + s.ends_in_ms) : "";
    const bad = res && res.k !== "ok", code = bad && res.src === "code" && m.why(res), left = s.tries_left;
    const tries = left > 0 && left < 5 ? " " + (left === 1 ? L2("بقيت لك محاولة واحدة.", "One try left.") : left === 2 ? L2("بقيت لك محاولتان.", "Two tries left.") : L2(`بقيت لك ${left} محاولات.`, `${left} tries left.`)) : "";
    const notes = [can && !s.own ? L2(`محاضرة المجموعة ${s.grp}، وسيُسجَّل حضورك تعويضيًّا.`, `This is group ${s.grp}'s lecture; it counts as a make-up.`) : "", can && s.kind === "outdoor" ? L2("محاضرة خارجية: الرمز على هاتف المحاضر أو المعيد.", "Outdoor lecture: the code is on the lecturer's phone.") : ""].filter(Boolean);
    let b;
    if (done) b = `<div class="hxu-ok">${HDS.M("win", "hxu-okr")}<div><b>${mine.makeup ? L2("سُجِّل حضورك التعويضي", "Your make-up is recorded") : L2("سُجِّل حضورك", "Your attendance is recorded")}</b><small>${tm(mine.at)}${mine.status === "manual" ? " • " + L2("سجّلك المحاضر", "Recorded by the lecturer") : mine.via === "scan" ? " • " + L2("بمسح بطاقة الحضور", "By scanning your card") : mine.via === "qr" ? " • " + L2("بمسح رمز القاعة", "By scanning the hall code") : ""}</small></div></div>`;
    else if (can) b = `<button type="button" class="hxu-scan" data-qrscan="${c.id}" ${busy ? "disabled" : ""}><i>${I("qr_code_scanner")}</i><span><b>${L2("امسح رمز الحضور", "Scan the attendance code")}</b><small>${s.kind === "outdoor" ? L2("وجّه الكاميرا إلى هاتف المحاضر", "Point the camera at the lecturer's phone") : L2("وجّه الكاميرا إلى شاشة القاعة", "Point the camera at the hall screen")}</small></span>${HDS.M("scan2", "hxu-scr")}</button>
      <div class="cd-in hxu-code${code ? " bad" : ""}"><span class="hxu-lb">${L2("أو اكتب الرمز المكوّن من 6 أرقام", "Or type the 6-digit code")}</span><div class="hxu-cr"><label class="otp" dir="ltr" for="ci-${c.id}">${Array.from({ length: 6 }, (_, i) => `<i class="${i < v.length ? "f" : i === v.length ? "c" : ""}">${esc(v[i] || "")}</i>`).join("")}<input type="text" class="codein" id="ci-${c.id}" inputmode="numeric" maxlength="6" autocomplete="one-time-code" aria-label="${L2("رمز الحضور من 6 أرقام", "Attendance code, 6 digits")}" value="${esc(v)}" ${busy ? "disabled" : ""}></label>
        <button type="button" class="nu-b dark" data-ci="${c.id}" ${v.length !== 6 || m.busy ? "disabled" : ""}${busy ? ' aria-busy="true"' : ""}>${L2("سجّل", "Register")}</button></div>
        ${code ? `<p class="cd-msg" role="alert">${esc(CM.t(res.title))}.${tries}</p>` : busy ? `<p class="hxu-hp hd" role="status">${HDS.M("run", "hxu-run")}${L2("جارٍ تحديد موقعك وتسجيل حضورك…", "Finding your location and registering…")}</p>` : `<p class="hxu-hp">${L2("يتغير الرمز كل بضع ثوانٍ، فاكتب الظاهر الآن. ويتحقق حاضرو من أنك في مكان المحاضرة.", "The code changes every few seconds, so type the one showing now. Hadro checks that you are at the lecture.")}${tries}</p>`}</div>`;
    else {
      const w = m.limited ? [L2("سجّل حضورك من هاتفك المرتبط بالحساب.", "Register from the phone linked to your account.")]
        : mine ? [L2("طلبك بانتظار موافقة المحاضر", "Waiting for the lecturer's approval"), mine.reason ? own(mine.reason) : ""]
        : !s.open ? [L2("أُغلق التسجيل بالرمز", "Registering by code is closed"), L2("إن كنت موجودًا، فاعرض بطاقة الحضور على المحاضر أو المعيد ليمسحها.", "If you are here, show your attendance card to the lecturer or assistant."), "oops"]
        : !s.own && !s.allow_makeup ? [L2(`محاضرة اليوم للمجموعة ${s.grp}`, `Today's lecture is for group ${s.grp}`), L2("محاضرتك في موعدها الخاص. وللتعويض اطلب من المحاضر إتاحة الحضور التعويضي.", "Yours is at its own time. For a make-up, ask the lecturer to allow it.")]
        : [L2("استُنفدت محاولاتك في هذه المحاضرة", "No tries left in this lecture"), L2("كُتب الرمز خطأً 5 مرات. اعرض بطاقة الحضور على المحاضر.", "The code was wrong 5 times. Show your card to the lecturer."), "shock"];
      b = `<div class="hxu-st${w[2] ? " hd" : ""}">${w[2] ? HDS.M(w[2], "hxu-sth") : ""}<b>${w[0]}</b>${w[1] ? `<small>${w[1]}</small>` : ""}</div>${m.limited ? "" : `<button type="button" class="nu-b dark" data-qrcard>${I("qr_code_2")}<span>${L2("اعرض بطاقة الحضور", "Show the attendance card")}</span></button>`}`;
    }
    return `<section class="hxu-k hxu-reg${done ? " done" : ""}" data-course="${c.id}"><header><i class="hxu-ic">${I(done ? "check_circle" : "qr_code_scanner")}</i><div><h2>${own(c.name)}</h2><p>${sub}</p></div>
      <div class="hxu-bs">${done ? HX.badge("ok", L2("حاضر", "Present")) : s.open ? HX.badge("ok", L2("مفتوحة الآن", "Open now")) : HX.badge("", L2("التسجيل مغلق", "Closed"))}${end && s.open && !done ? `<span class="nu-bdg">${L2("حتى ", "Until ")}${end}</span>` : ""}</div></header>
      ${notes.length ? `<p class="hxu-hp">${notes.join(" ")}</p>` : ""}${b}
      ${bad && !code && can ? `<div class="hxu-bad" role="alert"><b>${esc(CM.t(res.title))}</b>${res.retry ? `<button type="button" class="nu-b dark" data-retry="${c.id}">${L2("أعد المحاولة", "Try again")}</button>` : ""}</div>` : ""}
      ${can ? link(L2("بلا إنترنت؟ اعرض بطاقة الحضور", "No internet? Show the attendance card"), "data-qrcard") : ""}</section>`;
  }
  function idle(m) {
    const n = m.next();
    return `<section class="hxu-k hxu-reg hxu-idle"><div class="hxu-ib">${HDS.R("sleep", "hxu-er")}<div><h2>${L2("لا توجد محاضرة الآن", "No lecture right now")}</h2>${n ? `<p>${L2("التالية: ", "Next: ")}<b>${own(n.title)}</b></p><p>${dots([esc(CM.t(n.day)) + " " + esc(n.time), n.room ? own(n.room) : ""])}</p>` : `<p>${L2("حين يبدأ المحاضر محاضرته يظهر هنا زر تسجيل الحضور.", "When a lecture starts, the button to register shows here.")}</p>`}</div></div>
      <div class="hxu-a"><button type="button" class="nu-b dark" data-qrcard>${I("qr_code_2")}<span>${L2("بطاقة الحضور", "Attendance card")}</span></button>${m.tt && (m.tt.slots || []).length ? `<button type="button" class="nu-b" data-stab="tt">${I("calendar_month")}<span>${L2("جدولي", "Timetable")}</span></button>` : ""}</div><p class="hxu-hp">${L2("بطاقة الحضور تعمل دون إنترنت.", "The attendance card works offline.")}</p></section>`;
  }
  const mins = v => { const [h, n] = String(v).split(":").map(Number); return h * 60 + n; }, hm = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
  // حالة محاضرة في الجدول: الآن، قادمة، انتهت
  function slotState(m, s, day) {
    if (day !== new Date().getDay()) return "";
    const f = m.from(s), t = m.to(s); if (!f || !t) return "";
    const c = m.courses.find(c => c.session && c.session.mine && c.session.mine.status !== "pending" && m.match(s, c));
    if (c) return "in"; if (m.courses.some(c => c.session && m.match(s, c))) return "now"; return hm() < mins(f) ? "next" : hm() < mins(t) ? "now" : "past";
  }
  const slotBadge = (m, s, st) => { if (st === "in") return HX.badge("ok", L2("حاضر", "Present")); if (st === "now") return `<span class="nu-bdg hxu-now">${L2("الآن", "Now")}</span>`; if (st === "past") return `<span class="nu-bdg">${L2("انتهت", "Ended")}</span>`; if (st !== "next") return "";
    const d = mins(m.from(s)) - hm(); return `<span class="nu-bdg">${d <= 90 ? L2("بعد ", "In ") + (d < 60 ? (CM.lang === "en" ? d + " min" : CM.n(d, CM.W.minute)) : L2("ساعة", "1 h")) : L2("قادمة", "Later")}</span>`; };
  const slotRow = (m, s, day) => { const st = slotState(m, s, day); return `<div class="hxu-r${st === "now" || st === "in" ? " on" : ""}"><time>${esc(m.t12(m.from(s)))}${m.to(s) ? `<small>${esc(m.t12(m.to(s)))}</small>` : ""}</time><div><b>${own(s.title)}</b>${where(m, s) || s.note ? `<small>${dots([where(m, s), s.note ? own(s.note) : ""])}</small>` : ""}</div>${slotBadge(m, s, st)}</div>`; };
  const cn = (n, w, en) => CM.lang === "en" ? `${n} ${en}${n === 1 ? "" : "s"}` : CM.n(n, w);
  function today(m) {
    const all = link(L2("الأسبوع كاملًا", "Whole week"), 'data-stab="tt"');
    if (!m.tt || !(m.tt.slots || []).length) return card("hxu-day", L2("محاضراتك اليوم", "Today's lectures"), "", none(m.tt === null ? L2("لم يُنشر جدول دراسي لدفعتك بعد.", "No timetable is published for your class yet.") : L2("لا توجد لك محاضرات في الجدول.", "You have no lectures in the timetable.")));
    const now = new Date().getDay(); let off = 0; for (; off < 7; off++) if (m.day((now + off) % 7).length) break;
    const d = (now + off) % 7, l = m.day(d);
    return card("hxu-day", off === 0 ? L2("محاضراتك اليوم", "Today's lectures") : off === 1 ? L2("محاضراتك غدًا", "Tomorrow's lectures") : L2("محاضراتك يوم ", "Lectures on ") + esc(CM.t(m.days[d])), all, `<div class="hxu-l">${l.map(s => slotRow(m, s, d)).join("")}</div>`);
  }
  function due(m) {
    const h = L2("مواعيد التسليم القادمة", "Coming deadlines"), all = link(L2("كل التكليفات", "All assignments"), 'data-stab="tasks"');
    if (m.tasks == null) return card("hxu-due", h, "", m.tasksErr ? fail() : none(L2("جارٍ تحميل التكليفات…", "Loading assignments…"), "list"));
    const l = m.tasks.filter(t => m.cat(t) === "todo").sort(m.order).slice(0, 4);
    return card("hxu-due", h, all, l.length ? `<div class="hxu-l">${l.map(t => { const ms = Date.parse(t.due_at) - m.now(), fix = t.mine && (t.mine.fix || t.mine.rejected), st = m.state(t); return `<div class="hxu-r"><div><b>${own(t.title)}</b><small class="${fix || ms < D.SHORT ? "b" : ""}">${esc(CM.t(fix ? st[1] : m.rel(t)))}</small><small>${own(m.cname(t.course_id))}</small></div><button type="button" class="nu-b ${ms < D.SHORT || fix ? "dark" : "wh"}" data-task="${t.id}">${fix || t.mode === "manual" || ms >= D.SHORT ? L2("التفاصيل", "Details") : L2("سلّم", "Submit")}</button></div>`; }).join("")}</div>` : none(L2("لا توجد تكليفات مطلوبة منك الآن.", "Nothing is due from you now.")));
  }
  function notices(m) {
    const l = (m.notes || []).filter(n => !n.read_at).slice(0, 3); if (!m.unread || !l.length) return "";
    return card("hxu-nt", L2("إشعارات غير مقروءة", "Unread notices"), HX.badge("bad", L2(m.unread + " جديد", m.unread + " new")), `<div class="hxu-l">${l.map(n => `<button type="button" class="hxu-r${m.group(n) === "warn" ? " w" : ""}" data-open="notif">${I({ warn: "warning", task: "assignment", session: "event_available" }[m.group(n)] || "notifications")}<div><b>${own(CM.t(n.title))}</b>${n.body ? `<small>${own(CM.t(n.body))}</small>` : ""}</div></button>`).join("")}</div>`);
  }
  function warns(m) {
    return m.courses.filter(c => (c.level || 0) > (c.seen || 0)).map(c => `<section class="hxu-k hxu-warn lv${c.level}" role="alert">${HDS.M("shock", "hxu-wh")}<header>${I("warning")}<h2>${esc(CM.t(CM.WARN[c.level].t))} ${L2("في", "in")} ${own(c.name)}</h2></header><p>${esc(m.absText(c))}</p>${c.ackErr ? `<p class="b">${esc(CM.t(c.ackErr))}</p>` : ""}<button type="button" class="nu-b dark" data-ack="${c.id}">${L2("اطّلعت على الإنذار", "I have read the warning")}</button></section>`).join("");
  }
  HXU.home = m => {
    const live = m.limited ? [] : m.courses.filter(c => c.session);
    return wrap("home", (m.top || "") + cols(warns(m) + (live.length ? live.map(c => reg(m, c)).join("") : m.limited ? "" : idle(m)) + today(m), due(m) + notices(m) + m.setup));
  };

  /* ---------- الغياب ---------- */
  HXU.abs = m => {
    const add = card("hxu-add", L2("سجّلت مواد جديدة؟", "Registered new courses?"), "", `<p class="hxu-hp">${L2("ارفع استمارة التسجيل من نظام ابن الهيثم، فتُضاف إلى موادك هنا.", "Upload the registration form from Ibn Al-Haytham and they are added here.")}</p><button type="button" class="nu-b dark" id="rfSync">${I("upload_file")}<span>${L2("أضف موادي من الاستمارة", "Add my courses from the form")}</span></button>`);
    if (!m.courses.length) return wrap("abs", empty("look", L2("كودك غير موجود في أي مادة حاليًّا", "Your code is not in any course yet"), L2("أضف موادك من استمارة التسجيل، أو تواصل مع المحاضر.", "Add your courses from the registration form, or contact the lecturer.")) + add);
    const max = CM.THR[CM.THR.length - 1], l = m.courses.slice().sort((a, b) => (b.absences || 0) - (a.absences || 0));
    const one = c => { const n = c.absences || 0, lv = CM.lvl(n), p = m.pct(c), bad = lv >= 3, miss = c.missed || [];
      return `<article class="hxu-k hxu-abs${lv ? bad ? " x" : " w" : ""}"><header><div><h2>${own(c.name)}</h2><p>${dots([n ? (CM.lang === "en" ? `Absent ${CM.times(n)}` : "غبت " + CM.times(n)) + (c.held ? L2(" من ", " of ") + c.held : "") : c.held ? L2("لم تغب أي مرة", "Never absent") : L2("لم تُحتسب أي محاضرة بعد", "No lecture counted yet"), c.grp ? L2("مجموعة ", "Group ") + own(c.grp) : ""])}</p></div>${HX.badge(bad ? "bad" : lv ? "warn" : "ok", lv ? CM.t(CM.WARN[lv].t) : p == null ? L2("منتظم", "Regular") : L2("حضور ", "Attended ") + p + "%")}</header>
        <div class="hxu-mt" role="img" aria-label="${n} / ${max}">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? bad ? "x" : lv ? "w" : "g" : ""}"></i>`).join("")}</div>
        <div class="hxu-ml"><span>${L2("الإنذار الأول: غيابان", "First warning: 2")}</span><span>${L2(`الانسحاب الإجباري: ${max}`, `Forced withdrawal: ${max}`)}</span></div>
        ${n ? `<p class="hxu-hp${lv ? " t" : ""}">${esc(m.after(n))}</p>` : ""}${miss.length ? `<div class="hxu-ch">${miss.map(x => `<span>${L2("المحاضرة ", "Lecture ")}${x.n} • ${esc(CM.fmtD(x.at))}</span>`).join("")}</div>` : ""}
        ${m.can(c) ? `<button type="button" class="nu-b dark" data-qrscan="${c.id}">${I("qr_code_scanner")}<span>${L2("المحاضرة جارية: سجّل حضورك", "Lecture running: register")}</span></button>` : ""}</article>`; };
    const a = m.att(), warned = l.filter(c => CM.lvl(c.absences)).length;
    const sum = `<section class="hxu-k hxu-3"><header><h2>${L2("ملخص الحضور", "Attendance summary")}</h2></header><div class="hxu-n"><div class="g"><b>${a.pct == null ? "–" : num(a.pct + "%")}</b><small>${L2("متوسط الحضور", "Average")}</small></div><div><b>${num(m.courses.reduce((s, c) => s + (c.absences || 0), 0))}</b><small>${L2("مرات الغياب", "Absences")}</small></div><div class="${warned ? "w" : ""}"><b>${num(warned)}</b><small>${L2("مواد عليها إنذار", "With a warning")}</small></div></div></section>`;
    const rules = card("", L2("قواعد الغياب", "Absence rules"), "", `<div class="hxu-l">${CM.THR.map((n, i) => `<div class="hxu-r s"><i class="hxu-no1">${n}</i><div><b>${esc(CM.t(CM.WARN[i + 1].t))}</b><small>${CM.lang === "en" ? `When absent ${CM.times(n)}` : "عند الغياب " + CM.times(n)}</small></div></div>`).join("")}</div><p class="hxu-hp">${L2("إن كان لك عذر، فاعرضه على المحاضر؛ فهو من يعدّل الغياب.", "If you have an excuse, show it to the lecturer, who can change the absence.")}</p>`);
    return wrap("abs", cols(l.map(one).join(""), sum + rules + add));
  };

  /* ---------- التكليفات ---------- */
  const REQ = { pending: ["warn", "قيد المراجعة", "Under review"], accepted: ["ok", "مقبول", "Accepted"], rejected: ["bad", "مرفوض", "Rejected"], withdrawn: ["", "مسحوب", "Withdrawn"] };
  function asked(m, list, title) {
    const l = (list || []).filter(x => x.status !== "withdrawn").map(x => [x, (m.tasks || []).find(t => t.id === x.task_id)]).filter(x => x[1]); if (!l.length) return "";
    return card("hxu-rq", title, "", `<div class="hxu-l">${l.map(([x, t]) => { const s = REQ[x.status] || REQ.pending; return `<button type="button" class="hxu-r" data-task="${t.id}"><div><b>${own(t.title)}</b><small>${x.reply ? own(x.reply) : esc(CM.fmtD(x.created_at))}</small></div>${HX.badge(s[0], L2(s[1], s[2]))}</button>`; }).join("")}</div>`);
  }
  HXU.tasks = m => {
    if (m.tasks == null) return wrap("tasks", seg(m, "tasks") + `<section class="hxu-k hxu-em">${m.tasksErr ? fail() : HX.loading(L2("جارٍ تحميل التكليفات…", "Loading assignments…"))}</section>`);
    if (!m.tasks.length) return wrap("tasks", seg(m, "tasks") + empty("peek", L2("لا توجد تكليفات في موادك بعد", "No assignments in your courses yet"), L2("سيصلك إشعار حين يُنشر تكليف جديد.", "You will be notified when one is posted.")));
    const g = HXU.split(m.tasks, m.cat, m.order);
    const big = t => { const x = t.mine || {}, bad = x.fix || x.rejected, [k, s] = m.state(t), soon = Date.parse(t.due_at) - m.now() < D.SHORT;
      return `<article class="hxu-k hxu-tk${bad ? " bad" : ""}"><header><div><h2>${own(t.title)}</h2><p>${own(m.cname(t.course_id))}</p><p>${L2("الدرجة من ", "Marked out of ") + m.g(t.max)}</p></div>${HX.badge(bad || soon ? "bad" : kinds[k] || "", CM.t(x.fix ? L2("أعد الرفع", "Upload again") : x.rejected ? L2("مرفوض", "Rejected") : s))}</header>
        ${x.fix ? `<p class="hxu-why"><b>${L2("ملاحظة المحاضر: ", "Lecturer's note: ")}</b>${x.fix_reason ? own(x.fix_reason) : L2("الملف لم يُرفع بشكل صحيح.", "The file did not upload correctly.")}</p>` : x.rejected ? `<p class="hxu-why">${L2("توجّه إلى أستاذ المادة.", "See the course lecturer.")}</p>` : t.details ? `<p class="hxu-de">${own(t.details)}</p>` : ""}
        <p class="hxu-du">${I("schedule")}<span>${t.present_day ? L2("يوم الطرح: ", "Presented on: ") + esc(m.pres(t)) + " • " : ""}${L2("آخر موعد: ", "Due: ")}${esc(m.dueShort(t))}</span></p>
        <button type="button" class="nu-b ${bad ? "dark" : "pri"}" data-task="${t.id}">${I(x.rejected ? "visibility" : "upload_file")}<span>${x.rejected ? L2("افتح التكليف", "Open the assignment") : x.fix ? L2("أعد التسليم", "Submit again") : L2("سلّم التكليف", "Submit the assignment")}</span></button></article>`; };
    const old = t => { const x = t.mine || {}, has = x.grade != null, [k, s] = m.state(t); return `<button type="button" class="hxu-r${has ? " on" : ""}" data-task="${t.id}"><div><b>${own(t.title)}</b><small>${own(m.cname(t.course_id))}</small>${x.submitted_at ? `<small>${esc(CM.fmtD(x.submitted_at))}</small>` : ""}</div>${has ? `<span class="nu-bdg hxu-gd">${num(m.g(m.tot(x)) + " / " + m.g(t.max))}</span>` : HX.badge(k === "warn" ? "warn" : "info", CM.t(s))}</button>`; };
    const miss = t => `<div class="hxu-r x"><div><b>${own(t.title)}</b><small>${own(m.cname(t.course_id))}</small><small>${esc(CM.t(m.state(t)[1]))}</small></div>${m.canPt(t) ? `<button type="button" class="nu-b dark" data-pt="${t.id}">${L2("قدّم التماسًا", "Send a petition")}</button>` : `<button type="button" class="nu-b wh" data-task="${t.id}">${L2("التفاصيل", "Details")}</button>`}</div>`;
    const sum = `<section class="hxu-k hxu-3 hxu-sum"><header><h2>${L2("ملخص التسليمات", "Submissions")}</h2></header><div class="hxu-n"><div><b>${num(g.n.todo)}</b><small>${L2("مطلوب منك", "To submit")}</small></div><div class="i"><b>${num(g.n.wait)}</b><small>${L2("بانتظار التصحيح", "To be marked")}</small></div><div class="g"><b>${num(g.n.graded)}</b><small>${L2("مُصحّح", "Marked")}</small></div></div></section>`;
    return wrap("tasks", seg(m, "tasks") + cols((g.todo.length ? g.todo.map(big).join("") : empty("ok", L2("لا شيء مطلوب منك الآن", "Nothing is due from you now"), L2("سيصلك إشعار حين يُنشر تكليف جديد.", "You will be notified when one is posted."))) + (g.missed.length ? card("hxu-ms", L2("فات موعدها", "Missed"), "", `<div class="hxu-l">${g.missed.map(miss).join("")}</div><p class="hxu-hp">${L2("لديك عذر؟ قدّم التماسًا بفتح التسليم، ويقرر أستاذ المادة.", "Have an excuse? Ask to reopen it, and the lecturer decides.")}</p>`) : ""),
      sum + (g.old.length ? card("hxu-old", L2("التسليمات السابقة", "Earlier submissions"), "", `<div class="hxu-l">${g.old.map(old).join("")}</div>`) : "") + asked(m, m.petitions, L2("التماساتي", "My petitions"))));
  };

  /* ---------- الدرجات ---------- */
  HXU.grades = m => {
    if (m.tasks == null) return wrap("grades", seg(m, "grades") + `<section class="hxu-k hxu-em">${m.tasksErr ? fail() : HX.loading(L2("جارٍ تحميل الدرجات…", "Loading marks…"), "list")}</section>`);
    const per = m.courses.map(c => { const l = m.tasks.filter(t => t.course_id === c.id); return { c, l, avg: m.avg(l) }; }).filter(x => x.l.length);
    if (!per.length) return wrap("grades", seg(m, "grades") + empty("cover", L2("لا توجد درجات بعد", "No marks yet"), L2("تظهر هنا درجة كل تكليف حين يعلنها المحاضر.", "Each mark shows here when the lecturer announces it.")));
    const one = x => { const ap = x.l.filter(m.canAp);
      return `<article class="hxu-k hxu-gr"><header><div><h2>${own(x.c.name)}</h2><p>${L2(`${x.l.filter(t => t.mine && t.mine.grade != null).length} من ${x.l.length} مُصحّحة`, `${x.l.filter(t => t.mine && t.mine.grade != null).length} of ${x.l.length} marked`)}</p></div>${x.avg == null ? "" : HX.badge(x.avg >= 75 ? "ok" : x.avg >= 50 ? "warn" : "bad", L2("المتوسط ", "Average ") + x.avg + "%")}</header>
        <div class="hxu-gb">${x.l.slice().sort((a, b) => Date.parse(b.due_at) - Date.parse(a.due_at)).map(t => { const y = t.mine || {}, has = y.grade != null; return `<button type="button" data-task="${t.id}"><small>${own(t.title)}</small><b>${has ? num(m.g(m.tot(y)) + " / " + m.g(t.max)) : `<span>${t.released ? L2("لم تُرصد", "Not marked") : L2("لم تُعلن", "Not announced")}</span>`}</b></button>`; }).join("")}</div>
        ${ap.map(t => { const no = (m.again(t) || {}).status === "rejected", u = (m.wins[t.id] || {}).until, e = u ? esc(CM.fmtD(u)) : ""; return `<div class="hxu-ap"><span>${no ? L2(`رُفض تظلمك على ${own(t.title)}، ويمكنك إعادة تقديمه${e ? " حتى " + e : ""}`, `Your appeal on ${own(t.title)} was rejected. You can appeal again${e ? " until " + e : ""}`) : L2("التظلم مفتوح على ", "Appeals are open on ") + own(t.title) + (e ? L2(" حتى ", " until ") + e : "")}</span><button type="button" class="nu-b dark" data-ap="${t.id}">${m.again(t) ? L2("أعد التقديم", "Appeal again") : L2("قدّم تظلمًا", "Appeal")}</button></div>`; }).join("")}</article>`; };
    const all = m.tasks, avg = m.avg(all), g = all.filter(t => t.mine && t.mine.grade != null).length;
    const sum = `<section class="hxu-k hxu-3"><header><h2>${L2("ملخص الدرجات", "Marks summary")}</h2></header><div class="hxu-n"><div class="g"><b>${avg == null ? "–" : num(avg + "%")}</b><small>${L2("المتوسط", "Average")}</small></div><div><b>${num(g)}</b><small>${L2("مُصحّح", "Marked")}</small></div><div class="i"><b>${num(all.filter(t => m.cat(t) === "done").length)}</b><small>${L2("بانتظار التصحيح", "To be marked")}</small></div></div></section>`;
    return wrap("grades", seg(m, "grades") + cols(per.map(one).join(""), sum + (asked(m, m.appeals, L2("حالة تظلماتي", "My appeals")) || card("", L2("التظلم على درجة", "Appealing a mark"), "", `<p class="hxu-hp">${m.limited ? L2("قدّم التظلم من هاتفك المرتبط بالحساب.", "Appeal from the phone linked to your account.") : L2("اضغط أي درجة لترى تفاصيلها. وحين يكون باب التظلم مفتوحًا يظهر زر «قدّم تظلمًا» تحت المادة.", "Press any mark to see its details. While appeals are open, an Appeal button shows under the course.")}</p>`))));
  };

  /* ---------- الجدول ---------- */
  HXU.tt = m => {
    const T = m.tt; if (!T || !(T.slots || []).length) return wrap("tt", empty("sleep", T === null ? L2("لم يُنشر جدول دراسي لدفعتك بعد", "No timetable is published for your class yet") : L2("لا توجد لك محاضرات في الجدول", "You have no lectures in the timetable"), L2("حين يُنشر الجدول يظهر هنا.", "It shows here once published.")));
    const days = (T.days && T.days.length ? T.days : [6, 0, 1, 2, 3, 4]).filter(d => m.day(d).length), now = new Date().getDay(), at = days.includes(m.pick) ? m.pick : null;
    const chips = `<div class="hxu-days" role="group" aria-label="${L2("أيام الأسبوع", "Days")}"><button type="button" data-twd="-1" aria-pressed="${at === null}">${L2("كل الأسبوع", "All week")}</button>${days.map(d => `<button type="button" data-twd="${d}" aria-pressed="${at === d}" class="${d === now ? "t" : ""}">${esc(CM.t(m.days[d]))}</button>`).join("")}</div>`;
    const order = days.includes(now) ? [now, ...days.filter(d => d !== now)] : days;
    const wk = (at === null ? order : [at]).map(d => `<section class="hxu-k hxu-wd${d === now ? " t" : ""}"><header><h2>${esc(CM.t(m.days[d]))}${d === now ? " • " + L2("اليوم", "today") : ""}</h2><small>${cn(m.day(d).length, CM.W.lecture, "lecture")}</small></header><div class="hxu-l">${m.day(d).map(s => slotRow(m, s, d)).join("")}</div></section>`).join("");
    const c = m.limited ? null : m.courses.find(m.can), sl = c && m.slotOf(c), run = sl || m.day(now).find(s => slotState(m, s, now) === "now");
    const hero = c || run ? `<section class="hxu-hero"><p><em>${L2("المحاضرة الحالية", "Current lecture")}</em>${run ? `<bdi>${esc(m.t12(m.from(run)))} – ${esc(m.t12(m.to(run)))}</bdi>` : ""}</p><h2>${own(c ? c.name : run.title)}</h2>${run && where(m, run) ? `<small>${where(m, run)}</small>` : ""}${c ? `<button type="button" class="nu-b pri" data-qrscan="${c.id}">${I("qr_code_scanner")}<span>${L2("امسح رمز الحضور", "Scan the attendance code")}</span></button>` : ""}</section>` : "";
    const h = HXU.hours(T.slots, T.periods), names = [...new Map(T.slots.map(s => [s.title, s])).values()];
    const sum = `<section class="hxu-k hxu-3"><header><h2>${L2("ملخص الأسبوع", "This week")}</h2></header><div class="hxu-n"><div><b>${num(T.slots.length)}</b><small>${L2("محاضرات", "Lectures")}</small></div><div class="l"><b>${num(h)}</b><small>${L2("ساعات", "Hours")}</small></div><div><b>${num(names.length)}</b><small>${L2("مواد", "Courses")}</small></div></div></section>`;
    return wrap("tt", `<div class="hxu-c"><div class="hxu-m"><div class="hxu-ph">${hero}</div>${chips}${wk}</div><div class="hxu-s"><div class="hxu-dt">${hero}</div>${sum}${card("", L2("موادك في الجدول", "Your courses"), "", `<div class="hxu-l">${names.map(s => `<div class="hxu-r s"><div><b>${own(s.title)}</b></div><small>${cn(T.slots.filter(x => x.title === s.title).length, CM.W.lecture, "lecture")}</small></div>`).join("")}</div>`)}</div></div>`);
  };
})();
