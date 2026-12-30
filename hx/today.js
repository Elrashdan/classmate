// شاشة «اليوم»: المحاضرة، ثم المطلوب الآن من كل المواد، ثم الجاهز للإعلان، ثم المواعيد القريبة. الحساب منفصل عن الرسم ليُختبر وحده.
(function () {
  "use strict";
  const HXD = {}, WEEK = 7 * 864e5, KEEP = ["reset", "appeal", "petition", "att", "warn"];
  const sum = l => l.reduce((a, x) => a + (Number(x.n) || 0), 0), min = t => { const [h, m] = String(t || "0:0").split(":").map(Number); return h * 60 + m; };
  HXD.build = (rows, feed, now) => {
    const of = k => (feed || []).filter(x => x.kind === k && Number(x.n) > 0), todo = [], one = k => { const l = of(k); if (l.length) todo.push({ k, n: sum(l), l, cids: [...new Set(l.map(x => x.course_id))] }); };
    const att = l => l.forEach(x => todo.push({ k: "att", n: Number(x.n), l: [x], cids: [x.course_id] }));
    one("reset"); att(of("att").filter(x => x.live)); rows.filter(r => r.state === "grade" && r.left > 0).forEach(r => todo.push({ k: "grade", n: r.left, r, cids: [r.cid] }));
    one("appeal"); one("petition"); att(of("att").filter(x => !x.live)); of("warn").forEach(x => todo.push({ k: "warn", n: Number(x.n), l: [x], cids: [x.course_id] }));
    const soon = rows.filter(r => { const d = Date.parse(r.due) - now; return !r.released && r.state !== "published" && r.state !== "ready" && d > 0 && d <= WEEK; }).sort((a, b) => Date.parse(a.due) - Date.parse(b.due));
    return { todo, ready: rows.filter(r => r.state === "ready"), soon };
  };
  // أقرب محاضرة في الجدول لم ينته وقتها. gone: ما أُقيم منها اليوم
  HXD.next = (slots, periods, now, gone) => {
    const d = new Date(now), hm = d.getHours() * 60 + d.getMinutes(), p = n => (periods || [])[n - 1] || {}; let best = null;
    (slots || []).forEach(s => { let days = (s.day - d.getDay() + 7) % 7; const a = min(p(s.p_from).from), b = min(p(s.p_to).to); if (days === 0 && (hm >= b || (gone && gone.has(s.id)))) days = 7; const m = days * 1440 + a - hm; if (!best || m < best.min) best = { s, days, min: m, now: days === 0 && m <= 0, from: p(s.p_from).from }; });
    return best;
  };
  if (typeof module !== "undefined" && module.exports) { module.exports = HXD; if (typeof window === "undefined") return; }
  window.HXD = HXD; if (!window.HX || !HX.on) return;

  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const L2 = (ar, en) => CM.lang === "en" ? en : ar, own = t => `<bdi data-keep dir="auto">${esc(t)}</bdi>`, I = HX.icon;
  // العدد مع اسمه، والمفرد والمثنى بلا رقم
  const cn = (n, one, two, few, many, e1, en) => CM.lang === "en" ? n + " " + (n === 1 ? e1 : en) : n === 1 ? one : n === 2 ? two : n + " " + (n % 100 >= 3 && n % 100 <= 10 ? few : many);
  let C = null, live = null, liveAt = 0, busy = false, tm = 0, more = false;
  const root = () => document.getElementById("hxd"), el = q => root() && root().querySelector(q);
  const names = ids => ids.slice(0, 2).map(id => own((C.course(id) || {}).name || "")).join(L2(" و", ", ")) + (ids.length > 2 ? L2(` و${cn(ids.length - 2, "مادة أخرى", "مادتين أخريين", "مواد أخرى", "مادة أخرى")}`, ` +${ids.length - 2}`) : "");
  const W = {
    reset: x => [cn(x.n, "طالب ينتظر استعادة كلمة السر", "طالبان ينتظران استعادة كلمة السر", "طلبة ينتظرون استعادة كلمة السر", "طالبًا ينتظرون استعادة كلمة السر", "student waiting to reset a password", "students waiting to reset their passwords"), "lock_reset", "warn"],
    att: x => [cn(x.n, "طلب حضور معلّق", "طلبا حضور معلّقان", "طلبات حضور معلّقة", "طلب حضور معلّقًا", "attendance request waiting", "attendance requests waiting"), "person_check", "bad"],
    grade: x => [x.r.mode === "submit" ? cn(x.n, "تسليم واحد بحاجة إلى تصحيح", "تسليمان بحاجة إلى تصحيح", "تسليمات بحاجة إلى تصحيح", "تسليمًا بحاجة إلى تصحيح", "submission to grade", "submissions to grade") : cn(x.n, "درجة واحدة لم تُرصد", "درجتان لم تُرصدا", "درجات لم تُرصد", "درجة لم تُرصد", "mark not entered", "marks not entered"), "rate_review", "acc"],
    appeal: x => [cn(x.n, "تظلّم واحد بانتظار المراجعة", "تظلّمان بانتظار المراجعة", "تظلّمات بانتظار المراجعة", "تظلّمًا بانتظار المراجعة", "appeal to review", "appeals to review"), "gavel", "warn"],
    petition: x => [cn(x.n, "التماس تسليم بانتظار ردك", "التماسا تسليم بانتظار ردك", "التماسات تسليم بانتظار ردك", "التماس تسليم بانتظار ردك", "late work petition to answer", "late work petitions to answer"), "medical_information", "bad"],
    warn: x => [cn(x.n, "طالب وصل إلى إنذار جديد ولم يُبلَّغ", "طالبان وصلا إلى إنذار جديد ولم يُبلَّغا", "طلبة وصلوا إلى إنذار جديد ولم يُبلَّغوا", "طالبًا وصلوا إلى إنذار جديد ولم يُبلَّغوا", "student reached a new warning, not notified", "students reached a new warning, not notified"), "warning", "warn"],
    adm: x => [x.t, x.ic, "info"]
  };
  const todoRow = (x, i) => { const [t, ic, tone] = W[x.k](x), g = x.k === "grade"; return `<button type="button" class="hxd-r" data-k="${x.k}" data-i="${i}"><i class="hxd-i ${tone}">${I(ic)}</i><span><b>${g ? own(x.r.title) : t}</b><small>${g ? `<span class="hxd-w">${t}</span><span class="nu-wd"> • </span>` : ""}${g ? `<span class="nu-wd">` : ""}${x.sub || names(x.cids)}${g ? "</span>" : ""}${g ? `<span class="nu-wd"> • ` + (x.r.mode === "submit" ? L2("يفتح عارض التصحيح", "opens the grading viewer") : L2("يفتح كشف الرصد", "opens the mark list")) + "</span>" : ""}</small></span>${g ? `<em class="hxd-go">${L2("صحّح", "Grade")}<span class="nu-wd"> ${L2("الآن", "now")}</span></em>` : I("chevron_left", "dir")}</button>`; };
  const day = d => { const x = new Date(d), t = new Date(); x.setHours(0, 0, 0, 0); t.setHours(0, 0, 0, 0); const k = Math.round((x - t) / 864e5); return k === 0 ? L2("اليوم ", "Today ") + new Date(d).toLocaleTimeString(CM.LOC, { hour: "numeric", minute: "2-digit" }) : k === 1 ? L2("غدًا", "Tomorrow") : k === 2 ? L2("بعد غد", "In 2 days") : new Date(d).toLocaleDateString(CM.LOC, { weekday: "long" }); };
  const left = s => { const ms = Date.parse(s.ends_at) - Date.now(); if (s.closed_at || !(ms > 0)) return ""; const m = Math.floor(ms / 6e4), x = Math.floor(ms / 1000) % 60; return String(m).padStart(2, "0") + ":" + String(x).padStart(2, "0"); };
  function lecture() {
    if (live && live.length) return live.map(s => { const c = C.course(s.course_id) || {}, exp = HXT.people(s.course_id, s.grp), in1 = new Set(exp.map(e => e.student_code)), p = s.att ? s.att.filter(a => a.status !== "pending" && in1.has(a.student_code)).length : null, w = s.att ? s.att.filter(a => a.status === "pending").length : 0, t = left(s);
      return `<section class="hxd-l live" data-cid="${esc(s.course_id)}"><i class="hxd-i acc">${I("sensors")}</i><div class="hxd-lt"><p><em class="hxd-live">${L2("محاضرة جارية الآن", "Lecture running now")}</em><small class="nu-ph">${L2("المحاضرة", "Lecture")} ${s.n}</small>${s.grp ? `<small>${L2("المجموعة", "Group")} ${own(s.grp)}</small>` : ""}${w ? `<small class="w">${cn(w, "طلب ينتظر موافقتك", "طلبان ينتظران موافقتك", "طلبات تنتظر موافقتك", "طلبًا ينتظر موافقتك", "request waits for you", "requests wait for you")}</small>` : ""}</p><h2>${own(c.name)}<span class="nu-wd"> • ${L2("المحاضرة", "Lecture")} ${s.n}</span></h2></div>
        <div class="hxd-n"><span><small>${L2("العدّاد", "Time left")}</small><b class="num" data-left="${esc(s.id)}">${t || `<i>${L2("أُغلق التسجيل", "Closed")}</i>`}</b></span><span><small>${L2("الحضور", "Present")}</small><b class="num"><bdi dir="ltr">${p == null ? "–" : p}<i> / ${exp.length}</i></bdi></b></span></div>
        <button type="button" class="nu-b pri" data-live="${esc(s.course_id)}">${I("person_check")}<span>${L2("افتح الكشف", "Open the list")}</span></button></section>`; }).join("");
    const tt = C.timetable(), today = new Date().toDateString(), P = tt && tt.tt ? tt.tt.periods : [], slots = tt && tt.slots || [], match = s => C.courses().find(c => String(c.id) === String(s.course_id) || c.name === s.title), held = new Set((live && live.done || []).filter(x => new Date(x.started_at).toDateString() === today).map(x => x.course_id)), n = HXD.next(slots, P, Date.now(), new Set(slots.filter(s => { const c = match(s); return c && held.has(c.id); }).map(s => s.id)));
    if (tt === null || live === null) return `<section class="hxd-l wait" aria-busy="true"><i class="hxd-i">${I("schedule")}</i><div class="hxd-lt"><p><small>${L2("جارٍ تحميل محاضراتك", "Loading your lectures")}</small></p></div></section>`;
    const c = n && match(n.s), room = n && (n.s.myRoom || n.s.room), g = n && (n.s.myGroups || []).join(L2("، ", ", ")), when = !n ? "" : n.now ? L2("موعدها الآن", "Due now") : n.days === 0 && n.min < 60 ? L2("بعد ", "In ") + cn(n.min, "دقيقة واحدة", "دقيقتين", "دقائق", "دقيقة", "minute", "minutes") : (n.days === 0 ? L2("اليوم", "Today") : n.days === 1 ? L2("غدًا", "Tomorrow") : new Date(Date.now() + n.days * 864e5).toLocaleDateString(CM.LOC, { weekday: "long" })) + " " + new Date(2000, 0, 1, ...n.from.split(":").map(Number)).toLocaleTimeString(CM.LOC, { hour: "numeric", minute: "2-digit" });
    const go = C.canStart(); return `<section class="hxd-l next"><i class="hxd-i">${I("schedule")}</i><div class="hxd-lt"><p><small>${n ? L2("المحاضرة التالية من الجدول", "Next lecture in the timetable") + " • " + when : L2("لا محاضرات لك في الجدول", "No lectures in your timetable")}</small></p><h2>${n ? own(n.s.title) : L2("ابدأ محاضرة في أي وقت", "Start a lecture any time")}</h2>${g || room ? `<p class="hxd-ls"><small>${[g ? L2("المجموعة", "Group") + " " + own(g) : "", room ? own(room) : ""].filter(Boolean).join(" • ")}</small></p>` : ""}</div>${go ? `<button type="button" class="nu-b dark" data-live="${c ? esc(c.id) : ""}">${I("play_arrow")}<span>${L2("ابدأ", "Start")}</span></button>` : ""}</section>`;
  }
  const model = () => { const d = HXD.build(HXT.all(), C.feed() || [], Date.now()); d.todo = d.todo.filter(x => x.k !== "grade" || C.canGrade(x.r.cid)).concat(C.admin()); d.ready = d.ready.filter(r => C.canEdit(r.cid, HXT.task(r.id))); return d; };
  HXD.html = () => `<div class="hxd" id="hxd"></div>`;
  HXD.draw = () => {
    const r = root(); if (!r || !C) return; const cs = C.courses();
    if (!C.anyCourse()) return CM.html(r, HX.empty({ title: "لا مواد بعد", sub: C.canCreate() ? "أضف أول مادة لتبدأ." : "عندما يضيفك محاضر إلى مادة يظهر عملك هنا.", action: C.canCreate() ? { t: "أضف أول مادة", attr: 'data-sgo="newc"' } : null }));
    const err = HXT.error(), ok = HXT.ready() && C.feed(), m = ok ? model() : null, fe = !C.feed() && C.feedErr(), foc = document.activeElement && r.contains(document.activeElement) ? [...r.querySelectorAll("button")].indexOf(document.activeElement) : -1;
    const show = m ? (more ? m.todo : m.todo.slice(0, 6)) : [];
    CM.html(r, `${C.period() ? `<p class="hxd-per"><span>${L2("تعرض فترة", "Showing")} ${C.period()}</span><button type="button" class="nu-b" data-now>${L2("الترم الحالي", "Current term")}</button></p>` : ""}${lecture()}
      <div class="hxd-g"><section class="hxd-c hxd-t"><header><h2>${L2("مطلوب منك الآن", "Needed from you now")}</h2>${m && m.todo.length ? `<i class="nu-bdg">${m.todo.length}</i>` : ""}</header>
        ${err || fe ? HX.failed({ title: "تعذّر تحميل المطلوب منك", sub: err || fe, a: "data-again" }) : !m ? HX.loading("جارٍ التحميل") : show.length ? show.map(todoRow).join("") + (m.todo.length > show.length ? `<button type="button" class="nu-b hxd-all" data-more>${L2("اعرض الكل", "Show all")} (${m.todo.length})</button>` : "") : `<div class="hxd-e">${HDS.M("ok", "hxd-hd")}<b>${L2("لا شيء ينتظرك الآن", "Nothing is waiting for you")}</b><p>${cs.length ? L2("أنجزت كل التصحيحات والطلبات المطلوبة.", "All grading and requests are done.") : L2("لا مواد لك في هذا الترم.", "You have no courses this term.")}</p></div>`}</section>
      ${m ? `<div class="hxd-s">${m.ready.length ? `<section class="hxd-c"><header><h2>${L2("جاهز للإعلان", "Ready to release")}</h2>${HX.badge("ok", L2("اكتمل الرصد", "All marked"))}</header>${m.ready.map((x, i) => `<div class="hxd-p${i ? "" : " on"}"><span><b>${own(x.title)}</b><small>${own((C.course(x.cid) || {}).name)}</small><small>${L2("صُحّح", "Graded")} <bdi class="num" dir="ltr">${x.graded} / ${x.mode === "submit" ? x.submitted || x.graded : x.n || x.graded}</bdi></small></span><button type="button" class="nu-b dark" data-rel="${esc(x.id)}">${L2("أعلن", "Release")}</button></div>`).join("")}</section>` : ""}
        <section class="hxd-c"><header><h2>${L2("مواعيد قادمة (خلال 7 أيام)", "Due in the next 7 days")}</h2></header>${m.soon.map(x => `<button type="button" class="hxd-r sm" data-k="soon" data-id="${esc(x.id)}"><span><b>${own(x.title)}</b><small>${own((C.course(x.cid) || {}).name)}${x.dates ? ` • ${L2("مجموعة", "Group")} ${own(x.dueGrp.join(L2(" و", " and ")))}` : ""}</small><small>${x.mode === "submit" ? `${L2("سلّم", "Handed in")} <bdi class="num" dir="ltr">${x.submitted} / ${x.n}</bdi>` : `${L2("الدرجة العظمى", "Out of")} ${x.max}`}</small></span><em class="hxd-d">${day(x.due)}</em></button>`).join("") || `<p class="hxd-no">${L2("لا مواعيد تسليم خلال 7 أيام.", "Nothing is due in the next 7 days.")}</p>`}</section></div>` : ""}</div>`);
    if (foc > -1) { const b = r.querySelectorAll("button")[foc]; if (b) b.focus({ preventScroll: true }); }
    document.querySelectorAll('.nu-nav [data-sgo="home"]').forEach(a => { let i = a.querySelector("i.n"); const n = m ? m.todo.length : 0; if (n && !i) { i = document.createElement("i"); i.className = "n"; a.append(i); } if (i) { i.textContent = n > 99 ? "99+" : n; i.hidden = !n; } });
  };
  async function loadLive() {
    if (busy || !C || Date.now() - liveAt < 12000) return; busy = true;
    try { const ids = C.courses().map(c => c.id); let l = [], done = [];
      if (ids.length) { const t0 = new Date(); t0.setHours(0, 0, 0, 0); const SEL = "id,course_id,n,grp,started_at,ends_at,closed_at,ended", [a, b] = await Promise.all([C.sb.from("sessions").select(SEL).in("course_id", ids).eq("ended", false), C.sb.from("sessions").select("id,course_id,started_at").in("course_id", ids).eq("ended", true).gte("started_at", t0.toISOString())]); if (a.error) throw a.error; l = a.data; done = b.data || [];
        await Promise.all(l.map(async s => { try { s.att = await CM.fetchAll(() => C.sb.from("attendance").select("student_code,status").eq("session_id", s.id).order("student_code")); } catch (e) {} })); }
      l.done = done; live = l; liveAt = Date.now(); }
    catch (e) { if (!live) { live = []; live.done = []; } }
    busy = false; HXD.draw();
  }
  HXD.stale = () => { liveAt = 0; };
  HXD.running = () => (live || []).filter(s => !s.ended).map(s => String(s.course_id));
  HXD.mount = ctx => {
    C = ctx; const r = root(); if (!r) return; HXT.hook = HXD.draw; HXD.draw(); HXT.need(); loadLive();
    clearInterval(tm); tm = setInterval(() => { const x = root(); if (!x || !x.isConnected) return clearInterval(tm); if (document.hidden || !x.offsetParent) return; (live || []).forEach(s => { const b = x.querySelector(`[data-left="${CSS.escape(String(s.id))}"]`), t = left(s); if (b && t) b.textContent = t; else if (b && !b.querySelector("i")) HXD.draw(); }); if ((live || []).length ? Date.now() - liveAt > 15000 : Date.now() - liveAt > 60000) loadLive(); }, 1000);
    r.onclick = e => { const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
      if ("live" in d) return C.openLive(d.live); if ("now" in d) return C.thisTerm(); if ("more" in d) { more = true; return HXD.draw(); } if ("again" in d) { HXT.reset(); C.reload(); HXT.need(); return HXD.draw(); }
      if (d.rel) return HXT.act("release", d.rel); if (d.id) return C.openTask(HXT.task(d.id).course_id, d.id);
      const x = d.k && model().todo[+d.i]; if (!x) return;
      if (x.k === "grade") return x.r.mode === "submit" ? C.openGrader(x.r.cid, x.r.id) : C.openTask(x.r.cid, x.r.id);
      if (x.k === "adm") return x.go(b); if (x.k === "reset") return C.openResets(); if (x.k === "appeal" || x.k === "petition") return C.openRequests({ tab: x.k === "appeal" ? "ap" : "pt" }); C.openItem(x.l[0]); };
  };
})();
