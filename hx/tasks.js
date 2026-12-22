// تكليفات كل المواد في قائمة واحدة (الشكل الجديد). الحساب منفصل عن الرسم ليُختبر وحده.
(function () {
  "use strict";
  const HXT = {}, ORDER = { grade: 0, ready: 1, collecting: 2, published: 3 };
  const num = x => { let n = 0; (x || []).forEach(a => { n += a.n == null ? 1 : Number(a.n) || 0; }); return n; };
  const full = (t, s) => s.grade != null && !(t.parts && t.parts.length && (!s.parts || t.parts.some((p, i) => s.parts[i] == null)));
  const listed = (t, en) => en.filter(e => e.course_id === t.course_id && (!t.grp || e.grp === t.grp));
  HXT.build = (tasks, subs, appeals, petitions, now, enroll) => {
    const by = {}; subs.forEach(s => (by[s.task_id] = by[s.task_id] || []).push(s));
    return tasks.map(t => {
      const man = t.mode !== "submit", people = listed(t, enroll || []), all = (by[t.id] || []).filter(s => !s.rejected_at), work = man ? all.filter(s => s.grade != null) : all.filter(s => s.submitted_at || s.grade != null);
      const graded = all.filter(s => full(t, s)).length, need = man ? Math.max(people.length, work.length) : work.length, left = Math.max(0, need - graded), past = !t.due_at || Date.parse(t.due_at) <= now;
      const state = t.released ? "published" : graded && !left ? "ready" : man ? (past || work.length ? "grade" : "collecting") : left ? "grade" : "collecting";
      return { id: t.id, cid: t.course_id, title: t.title, max: Number(t.max_grade), due: t.due_at, mode: t.mode, parts: t.parts, grp: t.grp, state, n: people.length, submitted: man ? null : all.filter(s => s.submitted_at).length, graded, left,
        appeals: num(appeals.filter(a => a.task_id === t.id)), petitions: num(petitions.filter(a => a.task_id === t.id)), created: t.created_at };
    });
  };
  HXT.sort = rows => rows.slice().sort((a, b) => ORDER[a.state] - ORDER[b.state] || (Date.parse(a.due) || 0) - (Date.parse(b.due) || 0));
  if (typeof module !== "undefined" && module.exports) { module.exports = HXT; if (typeof window === "undefined") return; }
  window.HXT = HXT; if (!window.HX || !HX.on) return;

  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const TABS = [["all", "كل التكليفات"], ["grade", "بحاجة إلى تصحيح"], ["collecting", "جارٍ التسليم"], ["ready", "جاهز للإعلان"], ["published", "أُعلن"]];
  const ST = { grade: ["بحاجة إلى تصحيح", "warn"], ready: ["جاهز للإعلان", "ok"], collecting: ["جارٍ التسليم", "info"], published: ["أُعلنت الدرجات", ""] };
  const FL = [["all", "الكل"], ["none", "لم يسلّم"], ["zero", "بلا درجة"]];
  const SUB = "task_id,student_code,submitted_at,late,grade,bonus,parts,rejected_at";
  const S = { data: null, err: "", busy: false, at: 0, tab: "all", cid: "", sel: null, det: null, f: "all", edits: {}, saving: false, saveErr: "", y: 0 };
  let C = null, seq = 0;
  const wide = () => matchMedia("(min-width:600px) and (min-height:500px)").matches;
  const bdg = (t, k) => HX.badge(k || "", t || "");
  const when = d => { if (!d) return "بلا موعد"; const x = new Date(d), t = new Date(); x.setHours(0, 0, 0, 0); t.setHours(0, 0, 0, 0); const k = Math.round((x - t) / 864e5), h = new Date(d).toLocaleTimeString(CM.LOC, { hour: "numeric", minute: "2-digit" });
    return k === 0 ? "اليوم " + h : k === 1 ? "غدًا " + h : k === -1 ? "أمس" : new Date(d).toLocaleDateString(CM.LOC, { weekday: "short", day: "numeric", month: "short" }); };
  const kind = r => r.parts && r.parts.length ? "مقسّم إلى أجزاء" : r.mode === "submit" ? "يُسلَّم من التطبيق" : "رصد يدوي";
  const course = id => C.courses().find(c => c.id === id) || {};
  const rows = () => S.data ? HXT.sort(HXT.build(S.data.tasks, S.data.subs, C.waiting("appeal"), C.waiting("petition"), Date.now(), S.data.en)).filter(r => !S.cid || r.cid === S.cid).sort((a, b) => (b.id === S.fresh) - (a.id === S.fresh)) : [];

  HXT.reset = () => { S.data = null; S.det = null; S.err = ""; S.at = 0; };
  HXT.stale = () => { S.at = 0; if (!HXT.dirty()) S.det = null; };
  HXT.course = () => S.cid;
  // تكليف أُنشئ الآن: يظهر أول القائمة إلى أن يفتح الشخص غيره أو يغيّر التصفية
  HXT.fresh = id => { HXT.reset(); S.tab = "all"; S.cid = ""; S.f = "all"; S.fresh = id; };
  HXT.dirty = () => Object.keys(S.edits).length;
  async function load() {
    if (S.busy) return; S.busy = true; S.err = ""; const ids = C.courses().map(c => c.id), me = ++seq;
    try {
      const tk = ids.length ? await C.sb.from("tasks").select("*").in("course_id", ids).order("due_at") : { data: [] }; if (tk.error) throw tk.error;
      const tid = tk.data.map(t => t.id), [en, subs] = ids.length ? await Promise.all([CM.fetchAll(() => C.sb.from("enrollments").select("course_id,student_code,name,grp").in("course_id", ids).order("course_id").order("student_code")), tid.length ? CM.fetchAll(() => C.sb.from("submissions").select(SUB).in("task_id", tid).order("task_id").order("student_code")) : []]) : [[], []];
      if (me === seq) { S.data = { tasks: tk.data, en, subs }; S.at = Date.now(); }
    } catch (e) { if (me === seq && !S.data) S.err = HX.errText(e); }
    S.busy = false; HXT.draw();
  }
  async function detail(r) {
    if (S.det && S.det.id === r.id && !S.det.err) return; S.det = { id: r.id, subs: null, err: "" };
    try { const q = await CM.fetchAll(() => C.sb.from("submissions").select("student_code,submitted_at,late,grade,bonus,feedback,parts,rejected_at").eq("task_id", r.id).order("student_code")); if (S.det.id !== r.id) return; S.det.subs = {}; q.forEach(s => { S.det.subs[s.student_code] = s; }); }
    catch (e) { if (S.det.id === r.id) S.det.err = HX.errText(e); }
    HXT.draw();
  }
  const bar = r => { const base = r.mode === "submit" ? r.submitted : r.n; return `<span class="hxt-bar" role="img" aria-label="${r.graded} / ${base}"><i style="width:${base ? Math.min(100, Math.round(r.graded / base * 100)) : 0}%"></i></span>`; };
  const row = r => `<button type="button" class="hxt-row${wide() && S.sel === r.id ? " on" : ""}" data-row="${r.id}" ${wide() ? `aria-pressed="${S.sel === r.id}"` : ""}><span class="hxt-r1"><small>${esc(course(r.cid).name)}${r.grp ? " · مجموعة " + esc(r.grp) : ""}</small>${bdg(...ST[r.state])}</span><b data-keep dir="auto">${esc(r.title)}</b>
      <span class="hxt-r1"><small class="num">${r.mode === "submit" ? `سلّم ${r.submitted} من ${r.n} · ` : ""}صُحّح ${r.graded}${r.mode === "submit" ? "" : " من " + r.n}</small><small>${esc(when(r.due))}</small></span>${bar(r)}
      <span class="hxt-r2"><i class="nu-bdg">${kind(r)}</i>${r.appeals ? bdg(CM.n(r.appeals, ["تظلم", "تظلمان", "تظلمات", "تظلمًا"]), "bad") : ""}${r.petitions ? bdg(CM.n(r.petitions, ["التماس", "التماسان", "التماسات", "التماسًا"]), "warn") : ""}</span></button>`;
  function pane(r) {
    if (!r) return `<section class="hxt-pane"></section>`;
    const can = C.canGrade(r.cid), d = S.det && S.det.id === r.id ? S.det : null, split = r.parts && r.parts.length, step = r.state === "published" ? 3 : r.state === "ready" ? 2 : r.submitted || r.graded ? 1 : 0;
    const people = S.data.en.filter(e => e.course_id === r.cid && (!r.grp || e.grp === r.grp)), sub = e => (d && d.subs || {})[e.student_code], of = { all: people, none: people.filter(e => !(sub(e) && sub(e).submitted_at)), zero: people.filter(e => !(sub(e) && sub(e).grade != null)) };
    const f = r.mode === "submit" ? FL : FL.filter(x => x[0] !== "none"); if (!f.some(x => x[0] === S.f)) S.f = "all";
    const body = d && d.err ? HX.failed({ title: "تعذّر تحميل الطلبة", sub: d.err, a: "data-again" }) : !d || !d.subs ? HX.loading("جارٍ تحميل الطلبة") : !people.length ? HX.empty({ title: "لا طلبة في هذا الكشف", sub: "ارفع كشف الطلبة من صفحة المادة." }) : !of[S.f].length ? HX.empty({ title: "لا أحد هنا" }) : `<div class="hxt-tb"><table><thead><tr><th>الطالب</th><th class="w">الكود</th>${r.mode === "submit" ? "<th>التسليم</th>" : ""}<th>الدرجة من ${r.max}</th>${r.mode === "submit" ? "<th></th>" : ""}</tr></thead><tbody>${of[S.f].map(e => { const s = sub(e) || {}, ed = S.edits[e.student_code], v = ed != null ? ed : s.grade == null ? "" : s.grade, bad = ed != null && !valid(ed, r);
        return `<tr><td><b data-keep dir="auto">${esc(e.name)}</b><small>${e.grp ? "مجموعة " + esc(e.grp) : ""}</small></td><td class="w num">${esc(e.student_code)}</td>${r.mode === "submit" ? `<td>${s.rejected_at ? bdg("مرفوض", "bad") : s.submitted_at ? bdg(s.late ? "سلّم متأخرًا" : "تم التسليم", s.late ? "warn" : "ok") : bdg("لم يسلّم", "bad")}</td>` : ""}<td>${split || !can ? `<b class="num">${v === "" ? "—" : esc(v)}</b>` : `<input class="hxt-g num${bad ? " bad" : ""}" type="text" inputmode="decimal" data-code="${esc(e.student_code)}" value="${esc(v)}" aria-label="الدرجة: ${esc(e.name)}" ${bad ? 'aria-invalid="true"' : ""} autocomplete="off">`}</td>${r.mode === "submit" ? `<td>${s.submitted_at ? `<button type="button" class="nu-b" data-view="${esc(e.student_code)}">افتح العمل</button>` : ""}</td>` : ""}</tr>`; }).join("")}</tbody></table></div>`;
    return `<section class="hxt-pane" aria-label="${esc(r.title)}"><header><div class="hxt-r2">${bdg(course(r.cid).name)}${bdg("الدرجة من " + r.max)}${bdg(...ST[r.state])}<i class="nu-bdg">${kind(r)}</i></div><h2 data-keep dir="auto">${esc(r.title)}</h2>
        <div class="hxt-act">${can && r.mode === "submit" && r.submitted ? `<button type="button" class="nu-b pri" data-grade>${HX.icon("assignment")}صحّح التسليمات</button>` : ""}${can ? `<button type="button" class="nu-b" data-voice>رصد بالصوت</button>` : ""}<button type="button" class="nu-b" data-open-tk>${can ? "التفاصيل والإعلان" : "افتح التكليف"}</button></div></header>
      <div class="hxt-mid"><ol class="hxt-st">${["التسليمات", "التصحيح", "الإعلان"].map((t, i) => `<li class="${i < step || step === 3 ? "ok" : ""}"><i>${i + 1}</i>${t}</li>`).join("")}</ol><div class="hxt-f" role="group" aria-label="تصفية الطلبة">${f.map(([k, t]) => `<button type="button" data-f="${k}" aria-pressed="${S.f === k}">${t} <i>${of[k].length}</i></button>`).join("")}</div></div>${split && can ? `<p class="hxt-note">هذا التكليف مقسّم إلى أجزاء. اكتب درجة كل جزء من «التفاصيل والإعلان».</p>` : ""}${body}${foot(r)}</section>`;
  }
  const valid = (v, r) => { const s = CM.normDigits(v).replace("٫", ".").replace(",", "."); return s === "" || (/^\d+(\.\d+)?$/.test(s) && +s >= 0 && +s <= r.max); };
  const foot = r => { const n = HXT.dirty(); if (!n) return ""; const bad = Object.values(S.edits).some(v => !valid(v, r));
    return `<div class="hxt-save"><span role="status">${n === 1 ? "تغيير واحد لم يُحفظ" : n === 2 ? "تغييران لم يُحفظا" : n + (n < 11 ? " تغييرات لم تُحفظ" : " تغييرًا لم يُحفظ")}</span>${bad ? `<span class="b" role="alert">الدرجة من 0 إلى ${r.max}</span>` : S.saveErr ? `<span class="b" role="alert">${esc(S.saveErr)}</span>` : ""}<button type="button" class="nu-b" data-drop ${S.saving ? "disabled" : ""}>تراجع</button><button type="button" class="nu-b pri" data-save ${bad || S.saving ? "disabled" : ""} ${S.saving ? 'aria-busy="true"' : ""}>احفظ</button></div>`; };
  async function save(r) {
    if (S.saving) return; S.saving = true; S.saveErr = ""; const ed = Object.assign({}, S.edits), at = S.det; HXT.draw();
    const list = Object.entries(ed).map(([code, v]) => { const s = at.subs[code] || {}, g = CM.normDigits(v).replace("٫", ".").replace(",", "."); return { code, grade: g === "" ? null : +g, bonus: Number(s.bonus || 0), feedback: s.feedback || "" }; });
    try { await C.rpc("grade_many", { tid: r.id, rows: list, p_source: "من كشف الدرجات" });
      list.forEach(x => { const s = at.subs[x.code] = Object.assign({ student_code: x.code, submitted_at: null }, at.subs[x.code], { grade: x.grade }); const l = S.data.subs.find(y => y.task_id === r.id && y.student_code === x.code); if (l) l.grade = x.grade; else S.data.subs.push(Object.assign({ task_id: r.id }, s)); if (S.edits[x.code] === ed[x.code]) delete S.edits[x.code]; });
      C.changed(r.cid); C.toast(r.state === "published" ? "حُفظت الدرجات، ويراها الطلبة الآن." : "حُفظت الدرجات. لم تُعلن للطلبة بعد."); }
    catch (e) { S.saveErr = HX.errText(e); }
    S.saving = false; HXT.draw();
  }
  // لا نترك درجات مكتوبة دون سؤال
  const leave = go => { if (!HXT.dirty()) return go(); HX.dialog({ title: "درجات لم تُحفظ", body: `<p>كتبت درجات ولم تحفظها. ماذا نفعل بها؟</p>`, actions: [{ t: "ابقَ هنا", primary: 1 }, { t: "تجاهلها", danger: 1, run: () => { S.edits = {}; S.saveErr = ""; go(); } }] }); };
  HXT.leave = leave;

  HXT.html = () => `<div class="hxt" id="hxt"></div>`;
  HXT.draw = () => {
    const el = document.getElementById("hxt"); if (!el || !C) return; const keep = el.querySelector(".hxt-list"), y = keep ? keep.scrollTop : 0, tb = el.querySelector(".hxt-tb"), ty = tb ? tb.scrollTop : 0, fc = document.activeElement && el.contains(document.activeElement) && document.activeElement.dataset.code;
    const cs = C.courses();
    if (!cs.length) CM.html(el, C.anyCourse() ? HX.empty({ title: "لا مواد في هذه الفترة", sub: "غيّر العام أو الفصل من «المواد».", action: { t: "افتح المواد", attr: 'data-sgo="courses"' } }) : HX.empty({ title: "لا مواد بعد", sub: C.canCreate() ? "تظهر هنا تكليفات كل موادك." : "عندما يضيفك محاضر إلى مادة ستظهر تكليفاتها هنا.", action: C.canCreate() ? { t: "أضف أول مادة", attr: 'data-sgo="newc"' } : null }));
    else if (S.err) CM.html(el, HX.failed({ title: "تعذّر تحميل التكليفات", sub: S.err, a: "data-reload" }));
    else if (!S.data) CM.html(el, HX.loading("جارٍ تحميل التكليفات"));
    else {
      const all = rows(), n = k => k === "all" ? all.length : all.filter(r => r.state === k).length, show = all.filter(r => S.tab === "all" || r.state === S.tab), ap = num([{ n: all.reduce((a, r) => a + r.appeals + r.petitions, 0) }]);
      if (wide() && !HXT.dirty() && !show.some(r => r.id === S.sel)) { S.sel = (show[0] || {}).id || null; S.f = "all"; }
      const cur = all.find(r => r.id === S.sel);
      CM.html(el, `<div class="hxt-side"><div class="hxt-top">${cs.length > 1 ? `<label class="hxt-c"><span class="sr">المادة</span><select data-course><option value="">كل المواد (${cs.length})</option>${cs.map(c => `<option value="${c.id}" ${S.cid === c.id ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>` : ""}<div class="hxt-tabs" role="group" aria-label="حالة التكليف">${TABS.map(([k, t]) => `<button type="button" data-tab="${k}" aria-pressed="${S.tab === k}">${t} <i>${n(k)}</i></button>`).join("")}</div></div>
        <div class="hxt-smart"><span><b>الأولى بالعمل أولًا</b><small>${n("grade")} للتصحيح · ${n("ready")} للإعلان${ap ? " · " + CM.n(ap, ["طلب", "طلبان", "طلبات", "طلبًا"]) : ""}</small></span><button type="button" class="nu-b" data-reqs>الطلبات</button>${C.canNew() ? `<button type="button" class="nu-b pri hxt-new" data-sgo="new">تكليف جديد</button>` : ""}</div>
        <div class="hxt-list">${show.map(row).join("") || HX.empty(all.length ? { title: "لا تكليفات في هذه الحالة" } : { title: "لا تكليفات بعد", sub: C.canNew() ? "أنشئ تكليفًا يسلّمه الطلبة أو كشف رصد يدوي." : "", action: C.canNew() ? { t: "تكليف جديد", attr: 'data-sgo="new"' } : null })}</div></div>${wide() && all.length ? pane(cur) : ""}`);
      if (wide() && cur) detail(cur);
      const l = el.querySelector(".hxt-list"), t2 = el.querySelector(".hxt-tb"); if (l) l.scrollTop = y; if (t2) t2.scrollTop = ty;
      if (fc) { const i = el.querySelector(`.hxt-g[data-code="${CSS.escape(fc)}"]`); if (i) { i.focus({ preventScroll: true }); } }
    }
  };
  HXT.mount = ctx => {
    C = ctx; const el = document.getElementById("hxt"); if (!el) return; if (S.cid && !C.courses().some(c => c.id === S.cid)) S.cid = "";
    HXT.draw(); if (C.courses().length && (!S.data || Date.now() - S.at > 30000)) load();
    el.onclick = e => { const b = e.target.closest("button"); if (!b) return; const d = b.dataset, all = rows(), r = all.find(x => x.id === (d.row || S.sel));
      if (d.tab) return leave(() => { S.tab = d.tab; S.fresh = ""; HXT.draw(); });
      if (d.row) { if (!wide()) return C.openTask(r.cid, r.id); if (d.row !== S.sel) leave(() => { S.sel = d.row; S.f = "all"; S.det = null; HXT.draw(); }); return; }
      if ("reqs" in d) return leave(() => C.openRequests(((all.filter(x => x.appeals + x.petitions).sort((a, b2) => b2.appeals + b2.petitions - a.appeals - a.petitions)[0]) || {}).cid || S.cid));
      if ("reload" in d) { S.err = ""; HXT.draw(); return load(); } if ("again" in d) { S.det = null; return HXT.draw(); }
      if (d.f) { S.f = d.f; return HXT.draw(); } if ("drop" in d) { S.edits = {}; S.saveErr = ""; return HXT.draw(); } if ("save" in d) return save(r);
      if ("grade" in d) return leave(() => C.openGrader(r.cid, r.id)); if (d.view) return leave(() => C.openGrader(r.cid, r.id, d.view)); if ("voice" in d) return leave(() => C.openVoice(r.cid, r.id)); if ("openTk" in d) return leave(() => C.openTask(r.cid, r.id)); };
    el.onchange = e => { if ("course" in e.target.dataset) leave(() => { S.cid = e.target.value; HXT.draw(); }); };
    el.oninput = e => { const c = e.target.dataset.code; if (!c) return; const s = (S.det.subs[c] || {}).grade, r = rows().find(x => x.id === S.sel), v = e.target.value; if (v.trim() === (s == null ? "" : String(s))) delete S.edits[c]; else S.edits[c] = v; S.saveErr = "";
      const bad = !valid(v, r); e.target.classList.toggle("bad", bad); if (bad) e.target.setAttribute("aria-invalid", "true"); else e.target.removeAttribute("aria-invalid"); const o = el.querySelector(".hxt-save"), h = foot(r); if (o) o.remove(); if (h) el.querySelector(".hxt-pane").insertAdjacentHTML("beforeend", h); };
    el.onkeydown = e => { if (e.key !== "Enter" || !e.target.dataset.code) return; e.preventDefault(); const l = [...el.querySelectorAll(".hxt-g")], n = l[l.indexOf(e.target) + 1]; if (n) { n.focus(); n.select(); } };
  };
  let rz = 0, was = wide(); addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (was !== wide()) { was = wide(); HXT.draw(); } }, 120); });
  addEventListener("beforeunload", e => { if (HXT.dirty()) e.preventDefault(); });
})();
