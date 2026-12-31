// التظلمات والالتماسات من كل المواد في شاشة واحدة، ونافذة المرفق والقرار والأعمال السابقة (الشكل الجديد).
(function () {
  "use strict";
  if (!window.HX || !HX.on) return;
  const HXR = window.HXR = {}, I = (n, c) => HX.icon(n, c), DAY = 864e5;
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const L2 = (ar, en) => CM.lang === "en" ? en : ar, own = t => `<bdi data-keep dir="auto">${esc(t)}</bdi>`;
  const g2 = n => n == null || !isFinite(Number(n)) ? "—" : String(Math.round(Number(n) * 100) / 100), of = (v, m) => `<span class="num" dir="ltr">${g2(v)}${m == null ? "" : " / " + g2(m)}</span>`;
  const num = v => { const s = CM.normDigits(v == null ? "" : String(v)).replace("٫", ".").replace(",", ".").trim(); return /^\d+(\.\d+)?$/.test(s) ? +s : NaN; };
  const dT = d => new Date(d).toLocaleDateString(CM.LOC, { weekday: "long", day: "numeric", month: L2("long", "short") }), hT = d => new Date(d).toLocaleTimeString(CM.LOC, { hour: "numeric", minute: "2-digit" }), dh = d => dT(d) + " • " + hT(d);
  const dayEnd = n => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 23, 59); };
  const WHY = { not_graded: "سلّم ولم تُرصد درجته", wrong_grade: "الدرجة مرصودة خطأ", other: "سبب آخر" }, KIND = { sick: "عذر مرضي", other: "سبب آخر" };
  let C, S, page = null, seq = 0;

  /* ---------- البيانات: طلبات كل المواد معًا، ومادة لا تُحمَّل لا تُسقط الباقي ---------- */
  async function load() {
    const me = ++seq, cs = C.courses(), ids = cs.map(c => c.id), miss = [];
    try {
      const tq = ids.length ? await C.sb.from("tasks").select("*").in("course_id", ids) : { data: [] }; if (tq.error) throw tq.error;
      const tasks = Object.fromEntries(tq.data.map(t => [t.id, t]));
      const get = (fn, k) => Promise.all(cs.map(c => C.rpc(fn, { cid: c.id }).then(l => (l || []).map(x => Object.assign(x, { k, cid: c.id, t: tasks[x.task_id] ? C.forStu(tasks[x.task_id], x.student_code, x.grp) : null })), () => { if (!miss.includes(c)) miss.push(c); return []; }))).then(l => l.flat());
      const [ap, pt] = await Promise.all([get("course_appeals", "ap"), get("course_petitions", "pt")]);
      // ما سلّمه أصحاب الطلبات المفتوحة: للدرجة الحالية بعد الخصم، ولمعرفة من انتهت مهلته ولم يسلّم
      const need = [...ap.filter(x => x.status === "pending"), ...pt.filter(x => x.status === "pending" || x.status === "accepted")], t2 = [...new Set(need.map(x => x.task_id))], who = [...new Set(need.map(x => x.student_code))];
      const pick = tb => need.length ? CM.fetchAll(() => C.sb.from(tb).select("*").in("task_id", t2).in("student_code", who).order("task_id").order("student_code")) : [];
      const [subs, exts] = await Promise.all([pick("submissions"), pick("task_extensions")]);
      if (me !== seq || !page) return;
      const at = (l, x) => l.find(s => s.task_id === x.task_id && s.student_code === x.student_code) || null;
      [...ap, ...pt].forEach(x => { x.sub = at(subs, x); x.ext = at(exts, x); x.ext = x.ext && x.ext.active !== false ? x.ext : null; });
      pt.forEach(x => { x.lapsed = x.status === "accepted" && !!x.until && new Date(x.until) < new Date() && !(x.sub && x.sub.submitted_at); });
      S.data = [...ap, ...pt]; S.miss = miss; S.err = miss.length && miss.length === cs.length ? "تعذّر الوصول إلى الخادم." : "";
    } catch (e) { if (me !== seq) return; S.err = HX.errText(e); }
    draw();
  }
  const isOpen = r => r.status === "pending" || !!r.lapsed, course = id => C.courses().find(c => c.id === id) || {};
  const shown = () => (S.data || []).filter(r => (!S.cid || r.cid === S.cid) && (!S.tid || r.task_id === S.tid));
  const open = k => shown().filter(r => r.k === k && isOpen(r)).sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)), old = k => shown().filter(r => r.k === k && !isOpen(r)).sort((a, b) => Date.parse(b.decided_at || b.created_at) - Date.parse(a.decided_at || a.created_at));
  const max = r => Number(r.max != null ? r.max : (r.t || {}).max_grade), cut = r => (r.t && r.t.minus && Number(r.t.minus[r.student_code]) || 0) + C.penalty(r.t, r.sub, r.ext), bonus = r => Number((r.sub || {}).bonus || r.cur_bonus || 0);
  const base = r => r.sub ? r.sub.grade : r.cur_grade, total = (r, g) => g == null || !isFinite(g) ? null : Math.max(0, Number(g) - cut(r)) + bonus(r);
  const split = r => !!(r.t && r.t.parts && r.t.parts.length), nameOf = r => r.name || r.student_code;

  /* ---------- القائمة ---------- */
  // تظلمات الطالب نفسه على التكليف نفسه، الأحدث أولًا: الطلب المعاد يعرض الرد الذي سبقه
  const chain = r => r.k !== "ap" ? [] : (S.data || []).filter(x => x.k === "ap" && x.task_id === r.task_id && x.student_code === r.student_code).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  const past = r => { const l = chain(r); return l.slice(l.indexOf(r) + 1).filter(x => x.status !== "pending"); };
  const pastHtml = r => { const l = past(r); return l.length ? `<p class="hxr-q" data-past><span><small>${L2("القرار السابق:", "Earlier decision:")}</small> <b>${result(l[0])}</b>${l[0].status === "accepted" && l[0].reply ? " • " + own(l[0].reply) : ""}</span></p>` : ""; };
  // بعد الرد: هل يستطيع الطالب إعادة التقديم وحده، أم يلزم أن يفتح له المحاضر تظلمًا جديدًا (appeal_grant)
  const doorOpen = t => t.appeal_mode === "closed" ? false : t.appeal_mode === "window" ? (!t.appeal_from || new Date(t.appeal_from) <= new Date()) && (!t.appeal_until || new Date(t.appeal_until) > new Date()) : true;
  const again = r => { if (r.k !== "ap" || !r.t || !r.t.released || r.status === "pending" || chain(r)[0] !== r) return ""; return r.granted ? "given" : doorOpen(r.t) && chain(r).length < 3 ? "self" : "ask"; };
  const badge = r => r.k === "ap" ? HX.badge("bad", past(r).length ? L2("تظلّم مُعاد", "Appeal again") : "تظلّم") : r.lapsed ? HX.badge("bad", "انتهت المهلة") : HX.badge("warn", "التماس بعذر");
  const said = r => r.note ? `<p class="hxr-q"><span><small>${r.k === "ap" ? "تعليق الطالب:" : "عذر الطالب:"}</small> <b data-keep dir="auto">«${esc(r.note)}»</b></span></p>` : "";
  const why = r => r.k === "ap" ? WHY[r.reason] || WHY.other : KIND[r.kind] || KIND.other;
  const result = r => r.status === "accepted" ? (r.k === "ap" ? L2("قُبل: ", "Accepted: ") + `<span class="num" dir="ltr">${g2(r.old_grade)} → ${g2(r.new_grade)}</span>` : L2("قُبل حتى ", "Accepted until ") + dT(r.until)) : L2("رُفض: ", "Rejected: ") + own(r.reply);
  function cardHtml(r) {
    const can = C.can(r.cid), f = !!(r.file_url || r.file_id);
    return `<article class="hxr-card" data-r="${esc(r.id)}"><div class="hxr-m"><div class="hxr-1">${badge(r)}<small>${own(course(r.cid).name)} • ${own(r.task)}</small><i class="nu-bdg">${r.k === "ap" ? of(total(r, base(r)), max(r)) : why(r)}</i></div>
        <h2><b data-keep dir="auto">${esc(nameOf(r))}</b> <small class="num" dir="ltr">(${esc(r.student_code)})</small></h2><small class="hxr-w">${r.k === "ap" ? why(r) + " • " : ""}${C.ago(r.created_at)}</small>${said(r)}${pastHtml(r)}</div>
      <div class="hxr-a"><button type="button" class="nu-b ink" data-see>${I("visibility")}<span>${f ? "عرض المرفق والتعليق" : "عرض التفاصيل"}</span></button>${can ? `<div class="hm-split"><button type="button" class="nu-b pri" data-ok>${r.k === "ap" ? "قبول وتعديل الدرجة" : r.lapsed ? "مدّ المهلة" : "قبول التمديد"}</button>${r.lapsed ? "" : `<details class="hm-mn"><summary class="nu-b pri" aria-label="قرار آخر">${I("keyboard_arrow_up")}</summary><div role="menu"><button type="button" role="menuitem" class="nu-b" data-no>${I("cancel")}<span>رفض الطلب</span></button></div></details>`}</div>` : ""}</div></article>`;
  }
  const oldHtml = l => l.length ? `<details class="hxr-old" ${S.old ? "open" : ""}><summary><span>${L2("القرارات السابقة", "Earlier decisions")} (${l.length})</span>${I("keyboard_arrow_up", "dn")}</summary>${l.map(r => `<button type="button" class="hxr-o" data-r="${esc(r.id)}" data-see><span><b data-keep dir="auto">${esc(nameOf(r))}</b><small>${own(r.task)}${r.decided_by ? " • " + own(r.decided_by) : ""}</small></span><i class="${r.status === "accepted" ? "ok" : "bad"}">${result(r)}</i></button>`).join("")}</details>` : "";
  function draw() {
    if (!page) return; const el = page.el, b = el.querySelector(".hxr-b"), y = b.scrollTop, l = open(S.tab), n = k => S.data ? ` (${open(k).length})` : "";
    CM.html(el.querySelector(".hxr-t"), [["ap", L2("التظلمات", "Appeals")], ["pt", L2("الالتماسات", "Petitions")]].map(([k, t]) => `<button type="button" data-tab="${k}" aria-pressed="${S.tab === k}">${t}${n(k)}</button>`).join(""));
    const only = S.tid ? (Object.values(S.data || []).find(r => r.task_id === S.tid) || {}).task || S.name : S.cid ? course(S.cid).name : "";
    HX.flip ? HX.flip(b, ".hxr-card", x => x.dataset.r, paint) : paint(); function paint() { CM.html(b, `${S.said ? `<p class="hxr-said" role="status">${I("check_circle")}<span>${S.said}</span></p>` : ""}${(S.cid || S.tid) && only ? `<p class="hxr-only"><span>${L2("تعرض طلبات:", "Showing requests for:")} ${own(only)}</span><button type="button" class="nu-b" data-all>كل المواد</button></p>` : ""}
      ${S.data && S.miss.length && !S.err ? `<p class="hxr-miss" role="alert"><span>${L2("تعذّر تحميل طلبات:", "Couldn't load requests for:")} ${S.miss.map(c => own(c.name)).join("، ")}</span><button type="button" class="nu-b" data-again>حاول مرة أخرى</button></p>` : ""}
      ${S.err ? HX.failed({ title: "تعذّر تحميل الطلبات", sub: S.err, a: "data-again" }) : !S.data ? HX.loading("جارٍ تحميل الطلبات", "list") : (l.map(cardHtml).join("") || HX.empty(S.tab === "ap" ? { hd: "peek", title: "لا تظلمات بانتظار قرارك", sub: "حين يتظلم طالب من درجته يظهر طلبه هنا." } : { hd: "peek", title: "لا التماسات بانتظار قرارك", sub: "حين يطلب طالب فتح التسليم بعد الموعد يظهر طلبه هنا." })) + oldHtml(old(S.tab))}`); }
    b.scrollTop = y;
  }

  /* ---------- القرار: القطعة نفسها في النافذة الصغيرة وبجانب المرفق ---------- */
  // تكليف مقسّم: القرار يعدّل درجات المشاريع الفرعية نفسها، والمجموع يُحسب منها ولا يُكتب
  const sumP = l => { const n = l.map(num).filter(isFinite); return n.length ? g2(n.reduce((a, b) => a + b, 0)) : ""; };
  const badP = (v, m) => !!String(v).trim() && !(num(v) >= 0 && num(v) <= Number(m));
  const typed = g => g.parts ? g.parts.map(v => v.trim()).join("|") : g.grade;
  const fresh = r => { const sp = r.sub && Array.isArray(r.sub.parts) ? r.sub.parts : [], parts = split(r) ? r.t.parts.map((_, i) => sp[i] == null ? "" : g2(sp[i])) : null, g = { parts, grade: parts ? sumP(parts) : base(r) == null ? "" : g2(base(r)), reply: "", days: 2, date: null }; g.was = typed(g); return g; };
  const until = g => g.date || dayEnd(g.days);
  function gradeBox(r, g) {
    if (g.parts) return `<div class="hxr-f" role="group" aria-label="درجات المشاريع الفرعية"><span>درجات المشاريع الفرعية</span><div class="hxr-ps">${r.t.parts.map((p, i) => `<label><span>${own(p.name)}</span><span class="hxr-pi" dir="ltr"><input type="text" inputmode="decimal" autocomplete="off" enterkeyhint="${i < g.parts.length - 1 ? "next" : "done"}" data-part="${i}" value="${esc(g.parts[i])}" placeholder="—" aria-label="${esc(p.name)} ${L2("من", "out of")} ${g2(p.max)}"><small>/ ${g2(p.max)}</small></span></label>`).join("")}</div><p class="hxr-sum" aria-live="polite"><span>${L2("المجموع الجديد", "New total")}</span><b data-sum>${of(num(g.grade), max(r))}</b></p><small data-net></small></div>`;
    return `<div class="hxr-f"><label for="hxrG">${L2("الدرجة الجديدة بعد المراجعة", "New mark after review")} (${L2("من", "out of")} ${g2(max(r))})</label><div class="hxr-st"><button type="button" class="nu-b" data-step="-1" aria-label="أنقص درجة">−</button><input id="hxrG" type="text" inputmode="decimal" dir="ltr" data-grade value="${esc(g.grade)}" autocomplete="off"><button type="button" class="nu-b" data-step="1" aria-label="زد درجة">+</button></div><small data-net></small></div>`;
  }
  const net = (r, g) => { const v = num(g.grade), t = total(r, v); return isFinite(v) && t !== v ? L2("تظهر للطالب بعد الخصم والبونص: ", "The student sees, after deductions and bonus: ") + g2(t) : ""; };
  const D = [[1, "غدًا"], [2, "يومان"], [3, "3 أيام"], [7, "أسبوع"]];
  const dayBox = g => `<div class="hxr-f"><span>افتح له التسليم حتى</span><div class="hxr-d">${D.map(([d, t]) => `<button type="button" data-days="${d}" aria-pressed="${!g.date && g.days === d}"><b>${t}</b><small>${dayEnd(d).toLocaleDateString(CM.LOC, { day: "numeric", month: L2("long", "short") })}</small></button>`).join("")}</div><button type="button" class="nu-b" data-other aria-expanded="false">${I("calendar_month")}<span data-otht>${g.date ? dT(g.date) : "يوم آخر"}</span></button><div data-cal hidden></div></div>`;
  const replyBox = (g, l) => `<label class="hxr-f"><span>${l}</span><textarea rows="3" maxlength="300" data-reply placeholder="${CM.t("اكتب ردًا يصل إلى الطالب…")}">${esc(g.reply)}</textarea></label>`;
  // يربط الخانات بالقيم g، ويستدعي upd بعد كل تغيير
  function wire(el, r, g, upd) {
    el.addEventListener("click", e => {
      const s = e.target.closest("[data-step]"), d = e.target.closest("[data-days]"), o = e.target.closest("[data-other]");
      if (s) { const i = el.querySelector("[data-grade]"), v = num(i.value); i.value = g.grade = g2(Math.min(max(r), Math.max(0, (isFinite(v) ? v : 0) + +s.dataset.step))); upd(); }
      if (d) { g.days = +d.dataset.days; g.date = null; days(); }
      if (o) { const c = el.querySelector("[data-cal]"); c.hidden = !c.hidden; o.setAttribute("aria-expanded", String(!c.hidden)); if (!c.firstChild) c.append(HX.calendar({ value: g.date, onPick: x => { g.date = new Date(x.getFullYear(), x.getMonth(), x.getDate(), 23, 59); days(); } })); if (!c.hidden) c.scrollIntoView({ block: "nearest" }); }
    });
    const days = () => { el.querySelectorAll("[data-days]").forEach(b => b.setAttribute("aria-pressed", String(!g.date && +b.dataset.days === g.days))); el.querySelector("[data-otht]").textContent = g.date ? dT(g.date) : "يوم آخر"; upd(); };
    const mark = i => i.setAttribute("aria-invalid", String(badP(i.value, r.t.parts[+i.dataset.part].max)));
    el.addEventListener("keydown", e => { if (e.key !== "Enter" || !("part" in e.target.dataset)) return; e.preventDefault(); const n = el.querySelector(`[data-part="${+e.target.dataset.part + 1}"]`) || el.querySelector("[data-reply]"); if (n) n.focus(); });
    el.addEventListener("input", e => { if ("part" in e.target.dataset) { g.parts[+e.target.dataset.part] = e.target.value; g.grade = sumP(g.parts); mark(e.target); CM.html(el.querySelector("[data-sum]"), of(num(g.grade), max(r))); } else if ("grade" in e.target.dataset) g.grade = e.target.value; else if ("reply" in e.target.dataset) g.reply = e.target.value; else return; upd(); });
  }
  function check(r, g, ok) {
    if (!ok) return g.reply.trim().length < 3 ? "اكتب سبب الرفض ليصل إلى الطالب." : "";
    if (g.parts && r.k === "ap") {
      const P = r.t.parts, i = g.parts.findIndex((v, n) => badP(v, P[n].max)); g.at = Math.max(0, i);
      return i >= 0 ? L2(`درجة «${P[i].name}» يجب أن تكون من 0 إلى ${g2(P[i].max)}.`, `The mark for “${P[i].name}” must be from 0 to ${g2(P[i].max)}.`) : g.grade === "" ? "اكتب درجة مشروع فرعي واحد على الأقل." : "";
    }
    if (r.k === "ap") { const v = num(g.grade); return v >= 0 && v <= max(r) ? "" : L2("اكتب رقمًا من 0 إلى ", "Enter a number from 0 to ") + g2(max(r)); }
    return until(g) > new Date() && until(g) - Date.now() < 60 * DAY ? "" : "اختر يومًا خلال 60 يومًا من الآن.";
  }
  async function send(r, g, ok) {
    const bad = check(r, g, ok); if (bad) throw { message: bad }; const v = num(g.grade), u = until(g), reply = g.reply.trim(), parts = ok && g.parts ? g.parts.map(x => x.trim() ? num(x) : null) : null;
    try { await (r.k === "ap" ? C.rpc("appeal_decide", Object.assign({ aid: r.id, p_accept: ok, p_grade: ok ? v : null, p_reply: reply }, parts ? { p_parts: parts } : {})) : C.rpc("petition_decide", { pid: r.id, p_accept: ok, p_until: ok ? u.toISOString() : null, p_reply: reply })); }
    catch (e) { if (!/appeal_decided/.test(String((e && e.message) || ""))) throw e; S.said = L2("سبق أن قرّر زميل في هذا الطلب، فحُدّثت القائمة.", "A colleague already decided this request. The list is up to date."); C.changed(r.cid); load(); return; }
    Object.assign(r, { status: ok ? "accepted" : "rejected", reply, decided_at: new Date().toISOString(), decided_by: C.me, lapsed: false }, ok && r.k === "ap" ? { new_grade: v, old_grade: r.old_grade == null ? base(r) : r.old_grade } : {}, ok && r.k === "pt" ? { until: u.toISOString() } : {});
    if (ok && r.k === "ap") r.sub = Object.assign({}, r.sub, { grade: v, parts });
    const n = own(nameOf(r)); S.said = !ok ? L2(`رُفض طلب ${n}، ووصل السبب إلى الطالب.`, `${n}'s request was rejected and the reason was sent.`) : r.k === "ap" ? L2(`قُبل تظلم ${n}، ودرجته الآن ${g2(v)} من ${g2(max(r))}.`, `${n}'s appeal was accepted. The mark is now ${g2(v)} out of ${g2(max(r))}.`) : L2(`قُبل التماس ${n}، والتسليم مفتوح له حتى ${dh(u)}.`, `${n}'s petition was accepted. They can submit until ${dh(u)}.`);
    S.done = true; C.changed(r.cid); draw();
  }
  const FINAL = `<p class="hxr-fin">${"القرار نهائي، ويصل إلى الطالب فورًا."}</p>`;
  function quick(r, ok) {
    const g = fresh(r), box = document.createElement("div"); box.className = "hxr-dec";
    CM.html(box, `<p class="hxr-who"><b data-keep dir="auto">${esc(nameOf(r))}</b><small>${own(r.task)}${r.k === "ap" ? " • " + L2("الدرجة الحالية", "Current mark") + " " + of(total(r, base(r)), max(r)) : ""}</small></p>${ok ? (r.k === "ap" ? gradeBox(r, g) : dayBox(g)) : ""}${ok && r.k === "pt" ? "" : replyBox(g, ok ? "رد للطالب (اختياري)" : "سبب الرفض")}${FINAL}`);
    const upd = () => { const e = dl.el.querySelector(".nu-err"); e.hidden = true; const n = box.querySelector("[data-net]"); if (n) n.textContent = net(r, g); };
    const dl = HX.dialog({ title: !ok ? "رفض الطلب" : r.k === "ap" ? "قبول وتعديل الدرجة" : r.lapsed ? "مدّ المهلة" : "قبول التمديد", body: box, actions: [ok ? { t: r.k === "ap" ? "اقبل وارصد الدرجة" : "اقبل وافتح التسليم", primary: 1, run: () => send(r, g, true).catch(e => { const i = box.querySelector(`[data-part="${g.at}"]`); if (i && check(r, g, true)) i.focus(); throw e; }) } : { t: "ارفض وأرسل السبب", danger: 1, run: () => send(r, g, false) }] });
    dl.el.classList.add("hxr-dl"); wire(box, r, g, upd); upd();
  }

  /* ---------- نافذة المرفق: الملف، والقرار بجانبه، والأعمال السابقة ---------- */
  function see(r) {
    const g = fresh(r), V = { prev: false, z: 1, ask: "", err: "", busy: false, works: null, werr: "", now: null, wait: false, w: null, fails: "", print: "" }, can = C.can(r.cid) && isOpen(r); let gone = false;
    const pg = HX.page({ cls: "hxr-ev", label: r.k === "ap" ? "مرفق التظلم والقرار" : "مرفق الالتماس والقرار", small: true, busy: () => V.busy, dirty: () => can && !V.sent && (typed(g) !== g.was || !!g.reply.trim()), onClose: () => { gone = true; } }), el = pg.el;
    const shot = (id, url, name, z) => { const img = /\.(png|jpe?g|webp|gif|heic)$/i.test(name || ""), src = id ? "https://drive.google.com/thumbnail?id=" + encodeURIComponent(id) + "&sz=w1600" : img && /^https:/.test(url || "") ? url : ""; const ic = img ? "image" : r.k === "pt" && r.kind === "sick" && !z ? "medical_information" : "note_add";
      return `<div class="hxr-shot${src ? "" : " no"}" ${src ? 'tabindex="0" role="group" aria-label="صورة المرفق"' : ""}>${src ? `<img data-shot src="${esc(src)}" alt="${esc(name || "المرفق")}" data-no-i18n referrerpolicy="no-referrer" style="width:${100 * V.z}%">` : ""}<div class="hxr-nf"><i>${I(ic)}</i><b data-keep dir="auto">${esc(name || "")}</b><small>${id || url ? "لا تظهر معاينة لهذا الملف هنا. افتحه لتراه كاملًا." : z ? "لا ملف مسلَّم لهذا العمل." : "لم يُرفق الطالب ملفًا مع هذا الطلب."}</small></div></div>`; };
    const link = u => /^https:/.test(u || "") ? `<a class="nu-b" href="${esc(u)}" target="_blank" rel="noopener">${I("open_in_new")}<span>افتح الملف</span></a>` : "";
    const upG = r.k === "pt" && r.kind === "other" && !!r.file_id && !!r.t && !!(window.HD && HD.canCheck);   // ملف رُفع ولم يُسجَّل: وقت رفعه من Google
    const cur = () => total(r, base(r));
    const state = () => r.k === "ap" ? of(cur(), max(r)) : r.sub && r.sub.submitted_at ? "سلّم عمله" : r.lapsed ? "انتهت مهلته ولم يسلّم" : r.t && r.t.due_at && new Date(r.t.due_at) > new Date() ? "لم يسلّم بعد" : "فاته الموعد";
    const want = () => r.k === "ap" ? of(total(r, num(g.grade)), max(r)) : `<span>${until(g).toLocaleDateString(CM.LOC, { day: "numeric", month: L2("long", "short") })} • ${hT(until(g))}</span>`;
    const okText = () => r.k === "ap" ? L2("قبول التظلم وتحديث الدرجة", "Accept and set the mark") + ` (<span class="num" dir="ltr">${g2(num(g.grade))} / ${g2(max(r))}</span>)` : r.lapsed ? "مدّ المهلة وافتح التسليم" : "قبول الالتماس وفتح التسليم";
    const acts = () => V.ask ? `<div class="hxr-ask" role="group"><span><b>${V.ask === "ok" ? "تأكيد القبول؟" : "تأكيد الرفض؟"}</b><small>القرار نهائي، ويصل إلى الطالب فورًا.</small></span><button type="button" class="nu-b ${V.ask === "ok" ? "pri" : "dng"}" data-sure ${V.busy ? 'disabled aria-busy="true"' : ""}>${V.ask === "ok" ? "نعم، اقبل" : "نعم، ارفض"}</button><button type="button" class="nu-b" data-nosure ${V.busy ? "disabled" : ""}>رجوع</button></div>` : `<button type="button" class="nu-b pri" data-yes>${I("check_circle")}<span>${okText()}</span></button>${r.lapsed ? "" : `<button type="button" class="nu-b red" data-rej>${I("cancel")}<span>رفض الطلب مع إرسال السبب</span></button>`}`;
    const againHtml = () => { const a = again(r); return !a ? "" : a === "ask" ? `<p class="nu-err" role="alert" ${V.err ? "" : "hidden"}>${esc(V.err)}</p><button type="button" class="nu-b pri" data-grant ${V.busy ? 'disabled aria-busy="true"' : ""}>${I("gavel")}<span>${L2("افتح له تظلمًا جديدًا", "Let them appeal again")}</span></button><small class="hxr-w">${L2("يصله إشعار، ويقدّم مرة واحدة حتى لو كان باب التظلم مغلقًا.", "They are notified and can appeal once, even while appeals are closed.")}</small>` : `<small class="hxr-w" data-again-note>${a === "given" ? L2("فتحت له تظلمًا جديدًا.", "You let them appeal again.") : L2("باب التظلم مفتوح، ويستطيع الطالب إعادة التقديم بنفسه.", "Appeals are open, so the student can appeal again.")}</small>`; };
    const decision = () => `<div class="hxr-c hxr-dc"><h3>قرار عضو هيئة التدريس</h3><div class="hxr-2"><div><small>${r.k === "ap" ? "الدرجة الحالية" : "الحالة الحالية"}</small><b>${state()}</b></div>${can ? `<div class="t"><small>${r.k === "ap" ? "الدرجة بعد القبول" : "يُفتح التسليم حتى"}</small><b data-want>${want()}</b></div>` : ""}</div><div data-now>${dayHtml(V.now)}</div>
      ${can ? (r.k === "ap" ? gradeBox(r, g) : dayBox(g)) : ""}</div><div class="hxr-c hxr-dr">${can ? `${replyBox(g, "ملاحظة الرد للطالب")}<p class="nu-err" role="alert" ${V.err ? "" : "hidden"}>${esc(V.err)}</p><div class="hxr-go">${acts()}</div>` : `<p class="hxr-res">${isOpen(r) ? "القرار لصاحب المادة أو المعيد." : result(r)}</p>${r.reply && r.status === "accepted" ? `<p class="hxr-res">${own(r.reply)}</p>` : ""}${C.can(r.cid) ? againHtml() : ""}`}</div>`;
    const main = () => `<div class="hxr-v"><div class="hxr-c hxr-fl"><div class="hxr-fh"><span>${I(r.k === "pt" && r.kind === "sick" ? "medical_information" : "image")}<b data-keep dir="auto">${esc(r.file_name || "")}</b>${r.file_name ? "" : `<b>${r.file_url ? "المرفق" : "بلا مرفق"}</b>`}</span><div><button type="button" class="nu-ib" data-z="1" aria-label="تكبير" disabled>${I("zoom_in")}</button><button type="button" class="nu-ib" data-z="-1" aria-label="تصغير" disabled>${I("zoom_out")}</button>${link(r.file_url)}</div></div>
        ${shot(r.file_id, r.file_url, r.file_name)}<div class="hxr-meta"><small>${L2("وصل الطلب", "Sent")} ${dh(r.created_at)}</small><span data-print>${V.print}</span></div>${upG ? `<div class="hxr-up"><p data-upg="${esc(r.file_id)}"></p><small>${L2("الموعد", "Due")}: ${esc(HD.at(r.t.due_at))}. ${L2("إن قبلت يُسجَّل هذا الملف وحده حين يفتح الطالب حاضرو.", "If you accept, this file is recorded by itself when the student opens Hadro.")}</small></div>` : ""}${said(r)}${pastHtml(r)}${V.fails}</div><div class="hxr-d2">${decision()}</div></div>`;
    const wt = w => w.s && w.s.grade != null ? Math.max(0, Number(w.s.grade) - (w.t.minus && Number(w.t.minus[r.student_code]) || 0) - C.penalty(w.t, w.s, w.x)) + Number(w.s.bonus || 0) : null;
    const pc = w => { const v = wt(w); return v == null ? null : v / Number(w.t.max_grade) * 100; };
    // حضوره يوم المشروع: يظهر حتى لو كان العمل في البيت، فهو معلومة للمحاضر لا شرط للتسليم. day: null إن لم يُحدَّد للمشروع يوم
    const isAbs = w => !!w.day && w.day.st === "abs", ATT = { abs: ["bad", L2("غائب", "Absent")], exc: ["warn", "غائب بعذر"], in: ["ok", "حاضر"], none: ["", "لا محاضرة مسجّلة لمجموعته"], soon: ["", "لم يأتِ بعد"] };
    const dayHtml = w => w && w.day ? `<p class="hxr-day" data-day><span><small>${w.day.label}</small> <b>${dT(w.day.at)}</b></span><i class="nu-bdg ${ATT[w.day.st][0]}">${ATT[w.day.st][1]}</i></p>` : "";
    const later = w => new Date(w.t.due_at) > new Date() || !!w.x && new Date(w.x.until) > new Date();
    const missed = w => w.t.mode === "submit" && wt(w) == null && !(w.s && w.s.submitted_at) && !later(w);
    const st = w => wt(w) != null ? "مصحَّح" : w.s && w.s.submitted_at ? "لم يُصحَّح بعد" : w.t.mode !== "submit" ? "بلا درجة" : later(w) ? "لم يسلّم بعد" : "لم يسلّم";
    const tags = w => { const l = (wt(w) == null ? [[missed(w) ? "bad" : "", st(w)]] : []).concat(w.day && (w.day.st === "abs" || w.day.st === "exc") ? [ATT[w.day.st]] : []); return l.length ? `<span class="hxr-tg">${l.map(([c, t]) => `<em class="${c}">${t}</em>`).join("")}</span>` : ""; };
    function before() {
      const L = V.works, done = (L || []).filter(w => pc(w) != null), avg = done.length ? CM.workAvg(done.map(w => ({ parts: w.t.parts, got: w.s.parts, max: w.t.max_grade, grade: w.s.grade, total: wt(w) }))) * 100 : null, sb = (L || []).filter(w => w.s && w.s.submitted_at), w = L && (L.find(x => x.t.id === V.w) || done[done.length - 1] || L[0]), mine = cur() == null ? null : cur() / max(r) * 100, i = L ? L.indexOf(w) : 0;
      const cnt = (n, t) => n ? `<i class="nu-bdg bad">${t}: <span class="num" dir="ltr">${n}</span></i>` : "";
      const top = `<div class="hxr-pt"><div><h3>الأعمال السابقة للطالب</h3><small>${own(course(r.cid).name)} • ${L2("اضغط على أي عمل لتراه مع ملاحظة تصحيحه", "Pick a work to see it with its feedback")}</small></div>${L && L.length ? `<div>${sb.length ? `<i class="nu-bdg">${L2("في الموعد", "On time")}: <span class="num" dir="ltr">${sb.filter(x => !x.s.late).length} / ${sb.length}</span></i>` : ""}${cnt(L.filter(missed).length, L2("لم يسلّم", "Not submitted"))}${cnt(L.filter(isAbs).length, L2("غائب", "Absent"))}${avg != null ? `<i class="nu-bdg t">${L2("متوسط هذه الأعمال", "Average of these works")}: <span class="num" dir="ltr">${g2(avg)}%</span></i>` : ""}</div>` : ""}</div>`;
      if (V.werr) return top + HX.failed({ title: "تعذّر تحميل الأعمال السابقة", sub: V.werr, a: "data-wagain" }); if (!L) return top + HX.loading("جارٍ تحميل الأعمال السابقة"); if (!L.length) return top + HX.empty({ title: "لا أعمال أخرى لهذا الطالب في هذه المادة" });
      const v = wt(w), un = w.s && w.s.submitted_at;
      return `${top}<div class="hxr-v"><div class="hxr-c hxr-wl"><div class="hxr-ws">${L.map((x, n) => `<button type="button" data-w="${esc(x.t.id)}" aria-pressed="${x === w}"><i class="${pc(x) == null ? missed(x) ? "bad" : "" : pc(x) >= 85 ? "ok" : pc(x) >= 60 ? "warn" : "bad"}">${g2(wt(x))}</i><span><b>${L2("عمل", "Work")} ${n + 1}</b><small data-keep dir="auto">${esc(x.t.title)}</small>${tags(x)}</span></button>`).join("")}</div>
          <div class="hxr-wi"><div><small>${L2("عمل", "Work")} ${i + 1}${un ? " • " + dT(w.s.submitted_at) + " • " + (w.s.late ? L2("متأخر", "late") : L2("في الموعد", "on time")) : ""}</small><b data-keep dir="auto">${esc(w.t.title)}</b></div><i>${of(v, w.t.max_grade)}</i></div>${dayHtml(w)}
          ${r.k === "ap" && mine != null && avg != null ? `<p class="hxr-df"><span>${L2("الدرجة محل التظلم", "The mark in question")}: <b>${of(cur(), max(r))}</b></span><span>${L2("الفارق عن المتوسط", "Against the average")}: <b class="num" dir="ltr">${mine - avg > 0 ? "+" : ""}${g2(mine - avg)}%</b></span></p>` : ""}</div>
        <div class="hxr-c"><div class="hxr-fh"><span>${I("image")}<b data-keep dir="auto">${esc((w.s && w.s.file_name) || w.t.title)}</b></span><div>${HX.badge(wt(w) != null ? "ok" : missed(w) ? "bad" : "", st(w))}${link(w.s && w.s.url)}</div></div>${shot(w.s && w.s.file_id, w.s && w.s.url, w.s && w.s.file_name, 1)}<div class="hxr-wn"><p>${w.s && w.s.feedback ? L2("ملاحظة المصحح:", "Feedback:") + ` <b data-keep dir="auto">«${esc(w.s.feedback)}»</b>` : "لا ملاحظة تصحيح على هذا العمل."}</p><button type="button" class="nu-b pri" data-back>${can ? "العودة إلى القرار" : "العودة إلى الطلب"}</button></div></div></div>`;
    }
    CM.html(el, `<header class="hxr-eh"><div class="hxr-et">${r.k === "ap" ? HX.badge("bad", "مرفق تظلّم") : HX.badge("warn", "عذر الطالب")}<div><h1><b data-keep dir="auto">${esc(nameOf(r))}</b></h1><small>${own(r.task)} • ${L2("الكود", "Code")}: <span class="num" dir="ltr">${esc(r.student_code)}</span> • ${own(course(r.cid).name)}${r.grp ? ` (${L2("مجموعة", "Group")} ${own(r.grp)})` : ""}</small></div></div><div class="hxr-eb"></div><button type="button" class="nu-ib" data-x aria-label="إغلاق">${I("close")}</button></header><div class="hxr-body"></div>`);
    const body = el.querySelector(".hxr-body");
    const paint = () => { if (gone) return; CM.html(el.querySelector(".hxr-eb"), `<button type="button" class="nu-b pri" data-prev aria-pressed="${V.prev}">${I("folder_special")}<span>الأعمال السابقة</span></button>${V.prev ? `<button type="button" class="nu-b" data-back>${I("arrow_back", "bk")}<span>العودة إلى المرفق</span></button>` : ""}`); CM.html(body, V.prev ? before() : main()); body.scrollTop = 0; shots(); if (upG && !V.prev) C.upTimes(body, r.t.due_at); };
    const shots = () => body.querySelectorAll("img[data-shot]").forEach(i => { const box = i.closest(".hxr-shot"), ok = () => { if (!i.naturalWidth) return no(); box.classList.add("on"); zoom(); }, no = () => { box.classList.add("no"); box.removeAttribute("tabindex"); i.remove(); }; if (i.complete && i.src) ok(); else { i.onload = ok; i.onerror = no; } });
    const zoom = () => { const i = body.querySelector("[data-shot]"); if (i) i.style.width = 100 * V.z + "%"; body.querySelectorAll("[data-z]").forEach(b => { b.disabled = !i || (b.dataset.z > 0 ? V.z >= 4 : V.z <= 1); }); };
    const upd = () => { const w = body.querySelector("[data-want]"), n = body.querySelector("[data-net]"), e = body.querySelector(".nu-err"); if (w) CM.html(w, want()); if (n) n.textContent = net(r, g); if (e) { V.err = ""; e.hidden = true; } if (V.ask && !V.busy) V.ask = ""; go(); };
    const go = () => { const a = body.querySelector(".hxr-go"); if (a) CM.html(a, acts()); };
    const fail = m => { V.err = m; const e = body.querySelector(".nu-err"); e.textContent = m; e.hidden = false; const f = body.querySelector(V.ask === "ok" || !V.ask ? g.parts ? `[data-part="${g.at || 0}"]` : "[data-grade]" : "[data-reply]"); if (f) f.focus(); e.scrollIntoView({ block: "nearest" }); };
    async function works() {
      V.werr = ""; V.works = null; V.wait = true; if (V.prev) paint();
      try {
        const ok = q => q.then(x => { if (x.error) throw x.error; return x.data; }), T = await ok(C.sb.from("tasks").select("*").eq("course_id", r.cid).order("due_at")), ids = T.map(t => t.id), q = tb => ids.length ? ok(C.sb.from(tb).select("*").in("task_id", ids).eq("student_code", r.student_code)) : [];
        const [ss, xs, ex, en, les] = await Promise.all([q("submissions"), q("task_extensions"), q("task_excuses"), CM.withMoves("student_code,grp", k => ok(C.sb.from("enrollments").select(k).eq("course_id", r.cid).eq("student_code", r.student_code)).then(l => l[0])), ok(C.sb.from("sessions").select("*").eq("course_id", r.cid))]);
        const came = new Set(les.length ? (await ok(C.sb.from("attendance").select("session_id,status").eq("student_code", r.student_code).in("session_id", les.map(l => l.id)))).filter(a => a.status !== "pending").map(a => a.session_id) : []);
        // مجموعته وقت المحاضرة لا مجموعته الآن، ومن حضر أي محاضرة في ذلك اليوم فهو حاضر
        const held = l => !l.cancelled && !!(l.ended || l.closed_at || new Date(l.ends_at) <= new Date()), mine = l => !l.grp || l.grp === (en ? CM.grpAt(en, Date.parse(l.started_at)) : r.grp);
        const dayOf = t => { const d = C.dayOf(t); if (!d) return null; const k = d.at.toDateString(), on = les.filter(l => new Date(l.started_at).toDateString() === k); return { at: d.at, label: d.label, st: on.some(l => came.has(l.id)) ? "in" : on.some(l => held(l) && mine(l)) ? ex.some(x => x.task_id === t.id) ? "exc" : "abs" : d.at > new Date() || k === new Date().toDateString() ? "soon" : "none" }; };
        // عمل له درجة أو تسليم يبقى معه بعد النقل مهما كانت مجموعته، وما لم يُطلب منه أصلًا لا يظهر
        const did = t => ss.some(s => s.task_id === t.id && (s.submitted_at || s.url || s.grade != null)), graded = u => ss.some(s => s.task_id === u.id && s.grade != null);
        const asked = t => did(t) || (!t.grp || t.grp === r.grp) && (!en || xs.some(x => x.task_id === t.id && x.active !== false) || !CM.notAsked(t, en, T, graded));
        const work = t => { const u = C.forStu(t, r.student_code, r.grp); return { t: u, s: ss.find(s => s.task_id === t.id), x: xs.find(s => s.task_id === t.id && s.active !== false) || null, day: dayOf(u) }; }, me = T.find(t => t.id === r.task_id);
        V.works = T.filter(t => t !== me && asked(t)).map(work); V.now = me ? work(me) : null;
      } catch (e) { V.werr = HX.errText(e); }
      V.wait = false; if (gone) return; if (V.prev) return paint(); const n = body.querySelector("[data-now]"); if (n) CM.html(n, dayHtml(V.now));
    }
    wire(body, r, g, upd);
    el.addEventListener("click", async e => {
      const b = e.target.closest("button"); if (!b || V.busy) return; const d = b.dataset;
      if ("x" in d) return pg.leave(); if ("prev" in d) { if (V.prev) return; V.prev = true; V.ask = ""; V.works || V.wait ? paint() : works(); const k = el.querySelector("[data-back]"); if (k) k.focus(); return; }
      if ("back" in d) { V.prev = false; paint(); upd(); el.querySelector("[data-prev]").focus(); return; } if ("wagain" in d) return works(); if (d.w) { V.w = d.w; paint(); el.querySelector(`[data-w="${CSS.escape(d.w)}"]`).focus(); return; }
      if (d.z) { V.z = Math.min(4, Math.max(1, V.z + .5 * d.z)); return zoom(); }
      if ("grant" in d) {
        V.busy = true; V.err = ""; paint();
        try { await C.rpc("appeal_grant", { tid: r.task_id, p_code: r.student_code }); r.granted = true; V.busy = false; const n = own(nameOf(r)); S.said = L2(`فُتح تظلم جديد للطالب ${n}، ووصله إشعار.`, `${n} can appeal again and was notified.`); S.done = true; C.changed(r.cid); draw(); pg.close(); }
        catch (x) { V.busy = false; V.err = HX.errText(x); paint(); }
        return;
      }
      if ("yes" in d || "rej" in d) { const ok = "yes" in d, m = check(r, g, ok); V.ask = ok ? "ok" : "no"; if (m) { fail(m); V.ask = ""; return; } go(); body.querySelector("[data-sure]").focus(); return; }
      if ("nosure" in d) { V.ask = ""; go(); body.querySelector("[data-yes]").focus(); return; }
      if ("sure" in d) { V.busy = true; go(); try { await send(r, g, V.ask === "ok"); V.sent = true; V.busy = false; pg.close(); } catch (x) { V.busy = false; const k = V.ask; V.ask = ""; go(); V.ask = k; fail(HX.errText(x)); V.ask = ""; } }
    });
    paint(); upd(); el.querySelector("[data-x]").focus({ preventScroll: true }); works();
    if (r.k === "ap" && r.file_id) C.print(r).then(h => { V.print = h; const p = body.querySelector("[data-print]"); if (p) CM.html(p, h); }, () => {});
    if (r.k === "pt" && r.t) C.rpc("course_upload_failures", { cid: r.cid }).then(l => { V.fails = C.fails((l || []).filter(f => f.student_code === r.student_code && f.task_id === r.task_id), r.t); const q = body.querySelector(".hxr-fl"); if (V.fails && q && !V.prev) q.insertAdjacentHTML("beforeend", V.fails); }, () => {});
  }

  /* o: {sb, rpc, me, courses(), can(cid), penalty(task, sub, ext), print(r), fails(list, task), forStu(task, code, grp), dayOf(task) -> {at, label}|null, upTimes(el, due), ago(d), hader(go), go(key), changed(cid), closed(changed), start: {tab, cid, tid, name, code}} */
  HXR.open = o => {
    if (page) return; const st = o.start || {}; C = o; S = { tab: st.tab || "ap", cid: st.cid || "", tid: st.tid || "", name: st.name || "", data: null, miss: [], err: "", said: "", done: false, old: false };
    page = HX.page({ cls: "hxr", label: "طلبات الطلبة: التظلمات والالتماسات", onClose: () => { page = null; seq++; C.closed(S.done); } }); const el = page.el;
    CM.html(el, `<header class="hxr-h"><button type="button" class="nu-ib" data-x aria-label="رجوع">${I("arrow_back", "bk")}</button><div><small>التكليفات</small><h1>التظلمات والالتماسات</h1></div><button type="button" class="nu-ib hxr-hd" data-hader aria-label="المساعد حاضر">${HX.face()}<span>المساعد</span></button></header><div class="hxr-t" role="group" aria-label="نوع الطلب"></div><div class="hxr-b"></div>`);
    el.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return; const d = b.dataset, w = b.closest("[data-r]"), r = w && S.data.find(x => x.id === w.dataset.r);
      if ("x" in d) return page.leave(); if ("hader" in d) return C.hader(k => page.close().then(() => C.go(k)));
      if (d.tab) { S.tab = d.tab; S.said = ""; S.old = false; draw(); el.querySelector(`[data-tab="${d.tab}"]`).focus(); el.querySelector(".hxr-b").scrollTop = 0; return; }
      if ("all" in d) { S.cid = S.tid = ""; return draw(); } if ("again" in d) { S.data = null; S.err = ""; draw(); return load(); }
      if (!r) return; S.said = ""; if ("see" in d) see(r); else if ("ok" in d) quick(r, true); else if ("no" in d) quick(r, false);
    });
    el.addEventListener("toggle", e => { if (e.target.matches(".hxr-old")) S.old = e.target.open; }, true);
    draw(); el.querySelector("[data-x]").focus({ preventScroll: true });
    load().then(() => { if (!page || !S.data) return; if (!st.tab && !open("ap").length && open("pt").length) { S.tab = "pt"; draw(); } const r = st.code && open(S.tab).find(x => x.student_code === st.code && (!st.tid || x.task_id === st.tid)); if (r) see(r); });
  };
})();
