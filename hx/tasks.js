// تكليفات كل المواد في قائمة واحدة (الشكل الجديد). الحساب منفصل عن الرسم ليُختبر وحده.
(function () {
  "use strict";
  const HXT = {}, ORDER = { grade: 0, ready: 1, collecting: 2, published: 3, new: 4, kept: 5 };
  const num = x => { let n = 0; (x || []).forEach(a => { n += a.n == null ? 1 : Number(a.n) || 0; }); return n; };
  const full = (t, s) => s.grade != null && !(t.parts && t.parts.length && (!s.parts || t.parts.some((p, i) => s.parts[i] == null)));
  // تكليف دُمج من مجموعتين: موعد كل مجموعة إن اختلفا. الرصد اليدوي بلا يوم استلام محدد بلا موعد (يوم الاستلام يُحفظ 23:59)
  const dates = t => { const G = t.terms && t.terms.groups; if (!G) return null; const l = Object.keys(G).sort((a, b) => a.localeCompare(b, "ar")).map(g => { const d = new Date(G[g].due_at); return { g, due: G[g].mode === "manual" && !(d.getHours() === 23 && d.getMinutes() === 59) ? null : G[g].due_at }; });
    return new Set(l.map(x => Date.parse(x.due) || 0)).size > 1 ? l : null; };
  HXT.build = (tasks, subs, appeals, petitions, now, enroll) => {
    const by = {}; subs.forEach(s => (by[s.task_id] = by[s.task_id] || []).push(s));
    // نُقل إلى مجموعة التكليف بعد موعده: ليس من كشفه (CM.notAsked)
    const got = new Set(subs.filter(s => s.grade != null).map(s => s.task_id + "|" + s.student_code)), off = (t, e) => typeof CM !== "undefined" && CM.notAsked(t, e, tasks, u => got.has(u.id + "|" + e.student_code));
    return tasks.map(t => {
      // كشف التكليف كما في صفحته: طلبة مجموعته، ومن له عمل فيه ثم نُقل إلى مجموعة أخرى. دون هذا يظهر «7 من 6»
      const man = t.mode !== "submit", all0 = by[t.id] || [], done = new Set(all0.filter(s => s.submitted_at || s.grade != null).map(s => s.student_code)), people = (enroll || []).filter(e => e.course_id === t.course_id && (done.has(e.student_code) || (!t.grp || e.grp === t.grp) && !off(t, e))), inn = new Set(people.map(e => e.student_code));
      const all = all0.filter(s => !s.rejected_at && (!man || !inn.size || inn.has(s.student_code))), work = man ? all.filter(s => s.grade != null) : all.filter(s => s.submitted_at || s.grade != null);
      const graded = all.filter(s => full(t, s)).length, need = man ? Math.max(people.length, work.length) : work.length, left = Math.max(0, need - graded), G = dates(t), ds = G && G.map(x => Date.parse(x.due)).filter(x => x).sort((a, b) => a - b), last = G && ds.length ? ds[ds.length - 1] : Date.parse(t.due_at), near = G && ds.length ? ds.find(x => x > now) || last : 0, past = !t.due_at || last <= now;
      // درجات معلنة ثم وصل تسليم جديد (التماس مقبول أو تسليم استثنائي): يعود إلى «بحاجة إلى تصحيح». يُحسب ما لا درجة له إطلاقًا، والصفر المرصود درجة
      const late = t.released && !man ? work.filter(s => s.grade == null).length : 0;
      const state = late ? "grade" : t.released ? "published" : graded && !left ? (t.exam_kind ? "kept" : "ready") : t.exam_kind && !work.length ? "new" : man ? (past || work.length ? "grade" : "collecting") : left ? "grade" : "collecting";
      return { id: t.id, cid: t.course_id, title: t.title, max: Number(t.max_grade), due: t.exam_kind ? null : near ? new Date(near).toISOString() : t.due_at, ...(G ? { dates: G, dueGrp: G.filter(x => Date.parse(x.due) === near).map(x => x.g) } : {}), mode: t.mode, exam: t.exam_kind || null, parts: t.parts, grp: t.grp, state, released: !!t.released, n: people.length, extra: people.filter(e => t.grp && e.grp !== t.grp).map(e => e.student_code), off: (enroll || []).filter(e => e.course_id === t.course_id && t.grp && e.grp === t.grp && !inn.has(e.student_code)).map(e => e.student_code), submitted: man ? null : all.filter(s => s.submitted_at).length, graded, left: late || left,
        appeals: num(appeals.filter(a => a.task_id === t.id)), petitions: num(petitions.filter(a => a.task_id === t.id)), created: t.created_at };
    });
  };
  // التكليف المعلن الذي ينتظر تصحيحًا يظهر في التبويبين
  HXT.inTab = (r, k) => k === "all" || r.state === k || k === "published" && r.released;
  HXT.sort = rows => rows.slice().sort((a, b) => ORDER[a.state] - ORDER[b.state] || (Date.parse(a.due) || 0) - (Date.parse(b.due) || 0));
  // ترتيب يختاره المستخدم. key: مفتاح الاسم من صفحة المادة (يقرأ «الأول» و«الثاني» أعدادًا)
  HXT.key = t => String(t.title);
  HXT.order = (rows, by) => {
    const name = (a, b) => HXT.key(a).localeCompare(HXT.key(b), "ar", { numeric: true, sensitivity: "base" }), at = x => Date.parse(x) || 0, due = r => r.due ? at(r.due) : 8e15;
    const cmp = { az: name, new: (a, b) => at(b.created) - at(a.created), old: (a, b) => at(a.created) - at(b.created), due: (a, b) => due(a) - due(b), grp: (a, b) => !a.grp - !b.grp || String(a.grp || "").localeCompare(String(b.grp || ""), "ar") }[by];
    return cmp ? rows.slice().sort((a, b) => cmp(a, b) || name(a, b)) : HXT.sort(rows);
  };
  // تكليفات الدفعة كلها تظهر مع أي مجموعة
  HXT.ofGroup = (rows, g) => !g || g === "all" ? rows : rows.filter(r => !r.grp || r.grp === g);
  if (typeof module !== "undefined" && module.exports) { module.exports = HXT; if (typeof window === "undefined") return; }
  window.HXT = HXT; if (!window.HX || !HX.on) return;

  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const TABS = [["all", "كل التكليفات"], ["grade", "بحاجة إلى تصحيح"], ["collecting", "جارٍ التسليم"], ["ready", "جاهز للإعلان"], ["published", "أُعلن"]];
  const ST = { grade: ["بحاجة إلى تصحيح", "warn"], ready: ["جاهز للإعلان", "ok"], collecting: ["جارٍ التسليم", "info"], published: ["أُعلنت الدرجات", ""], new: ["لم يبدأ الرصد", ""], kept: ["اكتمل الرصد", "ok"] };
  const FL = [["all", "الكل"], ["none", "لم يسلّم"], ["zero", "بلا درجة"]];
  const SUB = "task_id,student_code,submitted_at,late,grade,bonus,parts,rejected_at";
  const S = { data: null, err: "", busy: false, at: 0, tab: "all", cid: "", grp: "all", sel: null, det: null, f: "all", edits: {}, saving: false, saveErr: "", y: 0 };
  let C = null, seq = 0;
  const wide = () => HX.room() >= 840 && HX.tall(); // القائمة والتكليف جنبًا إلى جنب حين يتسع المكان لهما. القرار هنا وحده، والتنسيق يتبعه بـ .two
  const bdg = (t, k) => HX.badge(k || "", t || "");
  const when = d => { if (!d) return "بلا موعد"; const x = new Date(d), t = new Date(); x.setHours(0, 0, 0, 0); t.setHours(0, 0, 0, 0); const k = Math.round((x - t) / 864e5), h = new Date(d).toLocaleTimeString(CM.LOC, { hour: "numeric", minute: "2-digit" });
    return k === 0 ? "اليوم " + h : k === 1 ? "غدًا " + h : k === -1 ? "أمس" : new Date(d).toLocaleDateString(CM.LOC, { weekday: "short", day: "numeric", month: "short" }); };
  const kind = r => r.exam ? (r.exam === "year" ? "امتحان نهاية العام" : "امتحان نهاية الترم") + " • سري" : r.parts && r.parts.length ? "مقسّم إلى أجزاء" : r.mode === "submit" ? "يُسلَّم من التطبيق" : "رصد يدوي";
  const course = id => C.courses().find(c => c.id === id) || {};
  const SORTS = [["work", "الأولى بالعمل", "Needs work first"], ["az", "الاسم", "Name"], ["due", "أقرب موعد", "Nearest due date"], ["new", "الأحدث", "Newest"], ["old", "الأقدم", "Oldest"], ["grp", "المجموعة", "Group"]];
  const by = () => { let k = ""; try { k = localStorage.getItem("cm_hxtsort") || localStorage.getItem("cm_tksort") || ""; } catch (e) {} return SORTS.some(x => x[0] === k) ? k : "work"; };
  HXT.setSort = k => { try { localStorage.setItem("cm_hxtsort", k); } catch (e) {} };
  // صف واحد: الترتيب، والمجموعة حين تكون في المادة تكليفات لمجموعات
  const groupsOf = l => [...new Set(l.map(r => r.grp).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar"));
  const arrange = (l, g) => { const gs = groupsOf(l), sel = (a, t, os, v) => `<label class="hxt-ar"><span>${t}</span><select ${a}>${os.map(([k, x]) => `<option value="${esc(k)}" ${k === v ? "selected" : ""}>${esc(x)}</option>`).join("")}</select></label>`;
    return l.length < 2 ? "" : `<div class="hxt-ars">${sel("data-tsort", L2("الترتيب", "Sort by"), SORTS.filter(x => x[0] !== "grp" || gs.length).map(([k, a, e]) => [k, L2(a, e)]), by())}${gs.length ? sel("data-tgrp", L2("المجموعة", "Group"), [["all", L2("كل المجموعات", "All groups")], ...gs.map(x => [x, L2("مجموعة ", "Group ") + x])], g || "all") : ""}</div>`; };
  const every = () => S.data ? HXT.sort(HXT.build(S.data.tasks, S.data.subs, C.waiting("appeal"), C.waiting("petition"), Date.now(), S.data.en)) : [];
  const scoped = () => { const ids = new Set(C.shown().map(c => c.id)); return every().filter(r => S.cid ? r.cid === S.cid : ids.has(r.cid)); };
  const rows = () => { const l = scoped(); if (!groupsOf(l).includes(S.grp)) S.grp = "all"; return HXT.order(HXT.ofGroup(l, S.grp), by()).sort((a, b) => (b.id === S.fresh) - (a.id === S.fresh)); };
  // ما تحتاجه شاشة «اليوم» من البيانات نفسها
  HXT.all = every; HXT.ready = () => !!S.data; HXT.error = () => S.data ? "" : S.err; HXT.task = id => S.data && S.data.tasks.find(t => t.id === id); HXT.people = (cid, grp) => S.data ? S.data.en.filter(e => e.course_id === cid && (!grp || e.grp === grp)) : [];
  HXT.use = ctx => { C = ctx; }; HXT.act = (k, id) => { const r = every().find(x => x.id === id); if (r) act(k, r); };
  const key = () => C.courses().map(c => c.id).join();
  HXT.need = () => { if (S.key !== undefined && S.key !== key()) { HXT.reset(); S.busy = false; } if (C.courses().length ? !S.data || Date.now() - S.at > 30000 : !S.data) load(); };

  HXT.reset = () => { S.data = null; S.det = null; S.err = ""; S.at = 0; };
  HXT.stale = () => { S.at = 0; if (!HXT.dirty()) S.det = null; };
  HXT.course = () => S.cid;
  // تكليف أُنشئ الآن: يظهر أول القائمة إلى أن يفتح الشخص غيره أو يغيّر التصفية
  HXT.fresh = id => { HXT.reset(); S.tab = "all"; S.cid = ""; S.f = "all"; S.fresh = id; };
  HXT.only = cid => { S.tab = "all"; S.cid = cid; S.sel = null; S.f = "all"; };
  HXT.dirty = () => Object.keys(S.edits).length;
  async function load() {
    if (S.busy) return; S.busy = true; S.err = ""; S.key = key(); const ids = C.courses().map(c => c.id), me = ++seq;
    try {
      const tk = ids.length ? await C.sb.from("tasks").select("*").in("course_id", ids).order("due_at") : { data: [] }; if (tk.error) throw tk.error;
      const tid = tk.data.map(t => t.id), [en, subs] = ids.length ? await Promise.all([CM.withMoves("course_id,student_code,name,grp", k => CM.fetchAll(() => C.sb.from("enrollments").select(k).in("course_id", ids).order("course_id").order("student_code"))), tid.length ? CM.fetchAll(() => C.sb.from("submissions").select(SUB).in("task_id", tid).order("task_id").order("student_code")) : []]) : [[], []];
      if (me === seq) { S.data = { tasks: tk.data, en, subs }; S.at = Date.now(); }
    } catch (e) { if (me === seq && !S.data) S.err = HX.errText(e); }
    if (me !== seq) return; S.busy = false; HXT.draw();
  }
  async function detail(r) {
    if (S.det && S.det.id === r.id && !S.det.err) return; S.det = { id: r.id, subs: null, err: "" };
    try { const q = await CM.fetchAll(() => C.sb.from("submissions").select("student_code,submitted_at,late,grade,bonus,feedback,parts,rejected_at").eq("task_id", r.id).order("student_code")); if (S.det.id !== r.id) return; S.det.subs = {}; q.forEach(s => { S.det.subs[s.student_code] = s; }); }
    catch (e) { if (S.det.id === r.id) S.det.err = HX.errText(e); }
    HXT.draw();
  }
  const bar = r => { const base = r.mode === "submit" ? r.submitted : r.n; return `<span class="hxt-bar" role="img" aria-label="${r.graded} / ${base}"><i style="width:${base ? Math.min(100, Math.round(r.graded / base * 100)) : 0}%"></i></span>`; };
  const byGrp = r => r.dates ? `<span class="hxt-gd">${r.dates.map(x => `<small>${L2("مجموعة", "Group")} <bdi data-keep>${esc(x.g)}</bdi>: ${esc(when(x.due))}</small>`).join("")}</span>` : "";
  const row = (r, own) => `<button type="button" class="hxt-row${!own && wide() && S.sel === r.id ? " on" : ""}" ${own ? "data-tk" : "data-row"}="${r.id}" ${!own && wide() ? `aria-pressed="${S.sel === r.id}"` : ""}><span class="hxt-r1"><small>${own ? (r.grp ? "مجموعة " + esc(r.grp) : "كل المجموعات") : esc(course(r.cid).name) + (r.grp ? " • مجموعة " + esc(r.grp) : "")}</small></span><b data-keep dir="auto">${esc(r.title)}</b>
      <span class="hxt-r1"><small class="num">${r.mode === "submit" ? `سلّم ${r.submitted} من ${r.n} • ` : ""}صُحّح ${r.graded}${r.mode === "submit" ? "" : " من " + r.n}</small>${r.dates || r.exam ? "" : `<small>${esc(when(r.due))}</small>`}</span>${byGrp(r)}${bar(r)}
      <span class="hxt-r2">${bdg(...ST[r.state])}${r.released && r.state !== "published" ? bdg(...ST.published) : ""}<i class="nu-bdg">${kind(r)}</i>${r.appeals ? bdg(CM.n(r.appeals, ["تظلم", "تظلمان", "تظلمات", "تظلمًا"]), "bad") : ""}${r.petitions ? bdg(CM.n(r.petitions, ["التماس", "التماسان", "التماسات", "التماسًا"]), "warn") : ""}</span></button>`;
  // أزرار التكليف: عمل أول واحد (لايم)، وثانٍ بجانبه، والباقي مجموع في ⋮ تحت عناوينه. o: {can, own}
  const deeds = (r, { can, own }) => { const g = can && r.mode === "submit" && r.submitted && ["data-grade", "assignment", "صحّح التسليمات"], v = can && ["data-voice", "mic", "رصد بالصوت"], a = own && !r.exam && !r.released && ["data-rel", "campaign", "أعلن الدرجات"];
    if (r.exam) return [r.state !== "kept" && v, ["data-open-tk", "table_view", "الكشف والإكسل"], r.state === "kept" && v].filter(Boolean);
    return (r.state === "ready" ? [a, v, g] : [g, v, a]).filter(Boolean); };
  // تكليف لمجموعة، وفي مادته تكليف آخر لمجموعة أخرى يملك تعديله
  const mates = r => !!(C.merge && r.grp && S.data.tasks.some(t => String(t.course_id) === String(r.cid) && t.grp && t.grp !== r.grp && (t.exam_kind || null) === (r.exam || null) && C.canEdit(r.cid, t)));
  const menu = (r, own, rest) => { const q = r.appeals + r.petitions, G = "الدرجات والتصحيح", l = [...rest.map(([a, i, t]) => ({ g: G, a, i, t })), ...(q ? [{ g: G, a: "data-treq", i: "gavel", t: L2("طلبات الطلبة", "Student requests") + ` (${q})` }] : []), ...(own && r.released ? [{ g: G, a: 'data-m="hide"', i: "visibility_off", t: "إخفاء الدرجات" }] : []),
      ...(r.exam ? [] : [{ g: "التكليف", a: "data-open-tk", i: "open_in_new", t: "كل التفاصيل" }]), ...(own ? [{ g: "التكليف", a: 'data-m="edit"', i: "edit", t: "تعديل" }, ...(r.mode === "submit" ? [{ g: "التكليف", a: 'data-m="time"', i: "more_time", t: "تمديد الموعد +48 ساعة" }] : []), ...(mates(r) ? [{ g: "التكليف", a: 'data-m="merge"', i: "groups", t: "دمج مع مجموعة أخرى" }] : []), { g: "", a: 'data-m="del"', i: "delete", t: "حذف التكليف" }] : [])];
    return `<details class="hxt-mn"><summary aria-label="خيارات التكليف">${HX.icon("more_vert")}</summary><div role="menu">${HX.groups(l, x => `<button type="button" role="menuitem" ${x.a}>${HX.icon(x.i)}<span>${x.t}</span></button>`)}</div></details>`; };
  function pane(r) {
    if (!r) return `<section class="hxt-pane"></section>`;
    const can = C.canGrade(r.cid), own = C.canEdit(r.cid, S.data.tasks.find(t => t.id === r.id)), dl = deeds(r, { can, own }), d = S.det && S.det.id === r.id ? S.det : null, split = r.parts && r.parts.length, step = r.state === "published" ? 3 : r.state === "ready" || r.state === "kept" ? 2 : r.submitted || r.graded ? 1 : 0;
    // طلبة مجموعة التكليف، ثم من له عمل فيه ونُقل إلى مجموعة أخرى: درجته تبقى ظاهرة
    const crew = S.data.en.filter(e => e.course_id === r.cid), people = crew.filter(e => (!r.grp || e.grp === r.grp) && !r.off.includes(e.student_code)).concat(crew.filter(e => r.extra.includes(e.student_code))), sub = e => (d && d.subs || {})[e.student_code], of = { all: people, none: people.filter(e => !(sub(e) && sub(e).submitted_at)), zero: people.filter(e => !(sub(e) && sub(e).grade != null)) };
    const f = r.mode === "submit" ? FL : FL.filter(x => x[0] !== "none"); if (!f.some(x => x[0] === S.f)) S.f = "all";
    const body = d && d.err ? HX.failed({ title: "تعذّر تحميل الطلبة", sub: d.err, a: "data-again" }) : !d || !d.subs ? HX.loading("جارٍ تحميل الطلبة") : !people.length ? HX.empty({ title: "لا طلبة في هذا الكشف", sub: "ارفع كشف الطلبة من صفحة المادة." }) : !of[S.f].length ? HX.empty({ title: "لا أحد هنا" }) : `<div class="hxt-tb"><table><thead><tr><th>الطالب</th><th class="w">الكود</th>${r.mode === "submit" ? "<th>التسليم</th>" : ""}<th>الدرجة من ${r.max}</th>${r.mode === "submit" ? "<th></th>" : ""}</tr></thead><tbody>${of[S.f].map(e => { const s = sub(e) || {}, ed = S.edits[e.student_code], v = ed != null ? ed : s.grade == null ? "" : s.grade, bad = ed != null && !valid(ed, r);
        return `<tr><td><b data-keep dir="auto">${esc(e.name)}</b><small>${e.grp ? "مجموعة " + esc(e.grp) : ""}</small></td><td class="w num">${esc(e.student_code)}</td>${r.mode === "submit" ? `<td>${s.rejected_at ? bdg("مرفوض", "bad") : s.submitted_at ? bdg(s.late ? "سلّم متأخرًا" : "تم التسليم", s.late ? "warn" : "ok") : bdg("لم يسلّم", "bad")}</td>` : ""}<td>${split || !can ? `<b class="num">${v === "" ? "—" : esc(v)}</b>` : `<input class="hxt-g num${bad ? " bad" : ""}" type="text" inputmode="decimal" data-code="${esc(e.student_code)}" value="${esc(v)}" aria-label="الدرجة: ${esc(e.name)}" ${bad ? 'aria-invalid="true"' : ""} autocomplete="off">`}</td>${r.mode === "submit" ? `<td>${s.submitted_at ? `<button type="button" class="nu-b" data-view="${esc(e.student_code)}">افتح العمل</button>` : ""}</td>` : ""}</tr>`; }).join("")}</tbody></table></div>`;
    return `<section class="hxt-pane" aria-label="${esc(r.title)}"><header><div class="hxt-r2">${bdg(course(r.cid).name)}${bdg("الدرجة من " + r.max)}${bdg(...ST[r.state])}${r.released && r.state !== "published" ? bdg(...ST.published) : ""}<i class="nu-bdg">${kind(r)}</i>${r.appeals || r.petitions ? bdg(CM.n(r.appeals + r.petitions, ["طلب", "طلبان", "طلبات", "طلبًا"]), "warn") : ""}</div>
        <div class="hxt-hd"><div><h2 data-keep dir="auto">${esc(r.title)}</h2>${byGrp(r)}</div><div class="hxt-act">${can ? dl.slice(0, 2).map(([a, i, t], k) => `<button type="button" class="nu-b${k ? "" : " pri"}" ${a}>${HX.icon(i)}<span>${t}</span></button>`).reverse().join("") + menu(r, own, dl.slice(2)) : `<button type="button" class="nu-b" data-open-tk>افتح التكليف</button>`}</div></div></header>
      <div class="hxt-mid"><ol class="hxt-st">${(r.exam ? ["الرصد", "كشف الإكسل"] : ["التسليمات", "التصحيح", "الإعلان"]).map((t, i) => `<li class="${i < step || step === 3 ? "ok" : ""}"><i>${i + 1}</i>${t}</li>`).join("")}</ol><div class="hxt-f" role="group" aria-label="تصفية الطلبة">${f.map(([k, t]) => `<button type="button" data-f="${k}" aria-pressed="${S.f === k}">${t} <i>${of[k].length}</i></button>`).join("")}</div></div>${split && can ? `<p class="hxt-note">هذا التكليف مقسّم إلى أجزاء. اكتب درجة كل جزء من «كل التفاصيل».</p>` : ""}${body}${foot(r)}</section>`;
  }
  const valid = (v, r) => { const s = CM.normDigits(v).replace("٫", ".").replace(",", "."); return s === "" || (/^\d+(\.\d+)?$/.test(s) && +s >= 0 && +s <= r.max); };
  const foot = r => { const n = HXT.dirty(); if (!n) return ""; const bad = Object.values(S.edits).some(v => !valid(v, r));
    return `<div class="hxt-save"><span role="status">${HXT.changes(n)}</span>${bad ? `<span class="b" role="alert">الدرجة من 0 إلى ${r.max}</span>` : S.saveErr ? `<span class="b" role="alert">${esc(S.saveErr)}</span>` : ""}<button type="button" class="nu-b" data-drop ${S.saving ? "disabled" : ""}>تراجع</button><button type="button" class="nu-b pri" data-save ${bad || S.saving ? "disabled" : ""} ${S.saving ? 'aria-busy="true"' : ""}>احفظ</button></div>`; };
  async function save(r) {
    if (S.saving) return; S.saving = true; S.saveErr = ""; const ed = Object.assign({}, S.edits), at = S.det; HXT.draw();
    const list = Object.entries(ed).map(([code, v]) => { const s = at.subs[code] || {}, g = CM.normDigits(v).replace("٫", ".").replace(",", "."); return { code, grade: g === "" ? null : +g, bonus: Number(s.bonus || 0), feedback: s.feedback || "" }; });
    try { await C.rpc("grade_many", { tid: r.id, rows: list, p_source: "من كشف الدرجات" });
      list.forEach(x => { const s = at.subs[x.code] = Object.assign({ student_code: x.code, submitted_at: null }, at.subs[x.code], { grade: x.grade }); const l = S.data.subs.find(y => y.task_id === r.id && y.student_code === x.code); if (l) l.grade = x.grade; else S.data.subs.push(Object.assign({ task_id: r.id }, s)); if (S.edits[x.code] === ed[x.code]) delete S.edits[x.code]; });
      C.changed(r.cid); C.toast(r.exam ? "حُفظت الدرجات. سرية، ولا يراها الطلبة." : r.released ? "حُفظت الدرجات، ويراها الطلبة الآن." : "حُفظت الدرجات. لم تُعلن للطلبة بعد."); }
    catch (e) { S.saveErr = HX.errText(e); }
    S.saving = false; HXT.draw();
  }
  // لا نترك درجات مكتوبة دون سؤال
  const leave = go => { if (!HXT.dirty()) return go(); HX.dialog({ title: "درجات لم تُحفظ", body: `<p>كتبت درجات ولم تحفظها. ماذا نفعل بها؟</p>`, actions: [{ t: "ابقَ هنا", primary: 1 }, { t: "تجاهلها", danger: 1, run: () => { S.edits = {}; S.saveErr = ""; go(); } }] }); };
  HXT.leave = leave;

  /* ---------- أعمال التكليف: إعلان الدرجات، وتمديد الموعد، والإخفاء، والحذف. تُفتح من هنا ومن صفحة التكليف ----------
     api: {appeals(t, days), release(t, on), extend(t, due), terms(t, groups), remove(t, typed)}، وdone(t) بعد النجاح */
  let was = null; const L2 = (ar, en) => CM.lang === "en" ? en : ar, side = () => matchMedia("(min-width:1024px) and (min-height:500px)").matches;
  HXT.release = (t, o) => {
    const keep = t.appeal_mode && t.appeal_mode !== "auto", box = document.createElement("div"); let ap = !o.appeals ? "keep" : keep ? "keep" : "5", busy = false; box.className = "hxt-rel";
    const A = [...(keep ? [["keep", "كما حُدّد من قبل"]] : []), ["3", "3 أيام"], ["5", "5 أيام"], ["7", "أسبوع"], ["0", "دون موعد"]];
    CM.html(box, `<p class="hxt-rk"><span>${L2("الطلبة المستلمون", "Students who will see it")}: <b>${CM.n(o.n, CM.W.student)}</b></span></p>${o.none ? `<p class="hxt-rw">${L2(CM.n(o.none, CM.W.student) + " بلا درجة حتى الآن. يظهر لكل منهم «لم تُرصد لك درجة»، وما ترصده بعد الإعلان يظهر مباشرة.", CM.n(o.none, CM.W.student) + " with no mark yet. They will see “No mark yet”, and marks added later appear at once.")}</p>` : ""}
      ${o.appeals ? `<div class="hxt-ra"><b>فترة التظلم</b><div role="group" aria-label="فترة التظلم">${A.map(([k, x]) => `<button type="button" data-ap="${k}" aria-pressed="${ap === k}">${x}</button>`).join("")}</div></div>` : ""}<p class="nu-err" role="alert" hidden></p><div class="hxt-rg"></div>`);
    const dl = HX.dialog({ title: "إعلان درجات التكليف للطلبة", kick: t.title, body: box }), er = box.querySelector(".nu-err"), at = box.querySelector(".hxt-rg"); let sw = null;
    const go = async () => {
      if (busy) return; busy = true; er.hidden = true; const b = at.querySelector("[data-go]"); if (b) { b.disabled = true; b.setAttribute("aria-busy", "true"); }
      try { if (o.appeals && ap !== "keep" && !(ap === "0" && !keep)) await o.api.appeals(t, +ap); await o.api.release(t, true); t.released = true; await dl.close(); o.done(t); }
      catch (e) { busy = false; er.textContent = HX.errText(e); er.hidden = false; if (b) { b.disabled = false; b.removeAttribute("aria-busy"); } if (sw) sw.reset(); }
    };
    if (side()) CM.html(at, `<button type="button" class="nu-b pri" data-go>${HX.icon("campaign")}<span>إعلان الدرجات وإشعار الطلبة</span><kbd>Ctrl+Enter</kbd></button>`); else sw = HX.swipe(at, "اسحب لتأكيد الإعلان", go);
    dl.el.addEventListener("click", e => { const b = e.target.closest("[data-ap],[data-go]"); if (!b || busy) return; if ("go" in b.dataset) return go(); ap = b.dataset.ap; box.querySelectorAll("[data-ap]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
    dl.el.addEventListener("keydown", e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && side()) { e.preventDefault(); go(); } });
  };
  HXT.hide = (t, o) => HX.dialog({ title: "إخفاء الدرجات عن الطلبة؟", body: "<p>لن يرى الطلبة درجات هذا التكليف حتى تعلنها مرة أخرى. الدرجات نفسها لا تُحذف.</p>", actions: [{ t: "إخفاء الدرجات", primary: 1, run: () => o.api.release(t, false).then(() => { t.released = false; }), done: () => o.done(t) }, { t: "رجوع" }] });
  // تكليف مدموج: لكل مجموعة موعدها، فيُختار من يُمدَّد لها
  function extendGrps(t, o) {
    const G = t.terms.groups, ks = Object.keys(G).filter(g => G[g].mode !== "manual").sort((a, b) => a.localeCompare(b, "ar")), f = d => new Date(d).toLocaleString(CM.LOC, { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }), to = g => new Date(Math.max(Date.now(), Date.parse(G[g].due_at) || 0) + 48 * 36e5).toISOString(), nx = Object.fromEntries(ks.map(g => [g, to(g)]));
    HX.dialog({ title: "تمديد الموعد 48 ساعة", body: `<div class="hxt-xg">${ks.map(g => `<label><input type="checkbox" data-xg="${esc(g)}" checked><span><b>${L2("مجموعة", "Group")} <bdi data-keep>${esc(g)}</bdi></b><small>${L2("الموعد الحالي", "Current due date")}: ${f(G[g].due_at)}</small><small>${L2("الموعد الجديد", "New due date")}: ${f(nx[g])}</small></span></label>`).join("")}</div>`,
      actions: [{ t: "تمديد الموعد", primary: 1, run: el => { const on = [...el.querySelectorAll("[data-xg]:checked")].map(i => i.dataset.xg); if (!on.length) throw { message: "اختر مجموعة واحدة على الأقل." };
        const all = Object.fromEntries(Object.keys(G).map(g => [g, { ...G[g], ...(on.includes(g) ? { due_at: nx[g] } : {}) }])), send = Object.fromEntries(Object.entries(all).map(([g, { mode, ...x }]) => [g, x]));
        return o.api.terms(t, send).then(() => { t.terms = { ...t.terms, groups: all }; t.due_at = ks.map(g => all[g].due_at).sort((a, b) => Date.parse(b) - Date.parse(a))[0]; }); }, done: () => o.done(t) }, { t: "رجوع" }] });
  }
  HXT.extend = (t, o) => { if (t.terms && t.terms.groups) return extendGrps(t, o); const u = new Date(Math.max(Date.now(), Date.parse(t.due_at) || 0) + 48 * 36e5), f = d => new Date(d).toLocaleString(CM.LOC, { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
    HX.dialog({ title: "تمديد الموعد 48 ساعة", body: `<div class="hxf-sum"><div><span>الموعد الحالي</span><b>${t.due_at ? f(t.due_at) : "بلا موعد"}</b></div><div><span>الموعد الجديد</span><b>${f(u)}</b></div></div>`, actions: [{ t: "تمديد الموعد", primary: 1, run: () => o.api.extend(t, u.toISOString()).then(() => { t.due_at = u.toISOString(); }), done: () => o.done(t) }, { t: "رجوع" }] }); };
  HXT.remove = (t, o) => HX.dialog({ title: "حذف التكليف؟", body: o.work ? `<p>${L2("سيُحذف معه ", "This also deletes ")}<b>${L2(o.work === 1 ? "عمل طالب واحد" : o.work === 2 ? "عمل طالبين" : "أعمال " + CM.n(o.work, CM.W.student), "the work of " + CM.n(o.work, CM.W.student))}</b>${L2("، ولا يمكن التراجع.", ". It cannot be undone.")}</p><label><span>اكتب اسم التكليف للتأكيد: <b data-keep dir="auto">${esc(t.title)}</b></span><input type="text" autocomplete="off" data-no-i18n></label>` : `<p><b data-keep dir="auto">${esc(t.title)}</b></p><p>لا تسليمات فيه ولا درجات. لا يمكن التراجع عن الحذف.</p>`,
    actions: [{ t: "حذف التكليف", danger: 1, hold: 1, run: el => { const i = el.querySelector("input"), v = i ? i.value : ""; if (i && v.trim() !== t.title.trim()) { i.focus(); throw { message: "اكتب اسم التكليف كما هو لتأكيد الحذف." }; } return o.api.remove(t, v.trim()); }, done: () => o.done(t, true) }, { t: "رجوع" }] });
  /* دمج تكليف مجموعتين. o: {partners, to, title, block(a, b): سبب المنع، both(a, b): من له درجة في الاثنين، info(a, b): ما سيحدث، num، run(b, title, pick)، done(r, title)} */
  HXT.merge = (a, o) => {
    const box = document.createElement("form"), f = { b: o.to, title: o.title, pick: {}, busy: false, err: "" }, nm = t => `${esc(t.title)} (${esc(t.grp)})`; box.className = "hxt-mg"; box.noValidate = true;
    const at = () => o.partners.find(x => x.id === f.b);
    const draw = () => {
      const b = at(), bad = b ? o.block(a, b) : "", both = b && !bad ? o.both(a, b) : [], ask = both.filter(x => x.ga !== x.gb);
      CM.html(box, `<div class="hxt-mg1"><span>تكليف مجموعة <bdi data-keep>${esc(a.grp)}</bdi></span><b data-keep dir="auto">${esc(a.title)}</b></div>
        <label><span>ادمجه مع</span><select data-mb data-native><option value="">اختر التكليف</option>${o.partners.map(x => `<option value="${esc(x.id)}" data-keep ${x.id === f.b ? "selected" : ""}>${nm(x)}</option>`).join("")}</select></label>
        ${bad ? `<p class="hxt-rw" role="alert">${esc(bad)}</p>` : ""}
        ${b && !bad ? `<label><span>اسم التكليف الجديد</span><input type="text" data-mt maxlength="200" autocomplete="off" data-no-i18n value="${esc(f.title)}"></label>
        <section><h3>بعد الدمج</h3><ul>${o.info(a, b, both)}</ul></section>
        ${ask.length ? `<section><h3>طلبة لهم درجة في التكليفين: ${ask.length}</h3><p>اختر الدرجة التي تُعتمد لكل طالب. المحدد الآن هو درجة مجموعته الحالية.</p>${ask.map(x => `<div class="hxt-mgs"><b data-keep dir="auto">${esc(x.name)}</b><div role="group" aria-label="${esc(x.name)}">${[[a, x.ga], [b, x.gb]].map(([t, v]) => `<button type="button" data-mp="${esc(x.code)}|${esc(t.id)}" aria-pressed="${(f.pick[x.code] || x.def) === t.id}"><span>مجموعة ${esc(t.grp)}</span><b class="num">${o.num(v)}</b></button>`).join("")}</div></div>`).join("")}</section>` : ""}
        <p class="hxt-mgn">لا يمكن فصل التكليفين من التطبيق بعد الدمج.</p>` : ""}
        <p class="nu-err" role="alert" ${f.err ? "" : "hidden"}>${esc(f.err)}</p>
        <button type="submit" class="nu-b pri" ${!b || bad || f.busy ? "disabled" : ""} ${f.busy ? 'aria-busy="true"' : ""}>${f.busy ? "جارٍ الدمج…" : "ادمج التكليفين"}</button>`);
    };
    draw(); const dl = HX.dialog({ title: "دمج تكليف مجموعتين", body: box });
    box.addEventListener("change", e => { if (!e.target.matches("[data-mb]")) return; f.b = e.target.value; f.pick = {}; f.err = ""; draw(); });
    box.addEventListener("input", e => { if (e.target.matches("[data-mt]")) { f.title = e.target.value; if (f.err) { f.err = ""; const p = box.querySelector(".nu-err"); p.textContent = ""; p.hidden = true; } } });
    box.addEventListener("click", e => { const x = e.target.closest("[data-mp]"); if (!x || f.busy) return; const [code, id] = x.dataset.mp.split("|"); f.pick[code] = id; draw(); });
    box.addEventListener("submit", async e => {
      e.preventDefault(); const b = at(); if (!b || f.busy || o.block(a, b)) return;
      const title = f.title.trim(), pick = {}; if (!title) { f.err = "اكتب اسم التكليف الجديد."; draw(); return void box.querySelector("[data-mt]").focus(); }
      o.both(a, b).forEach(x => { pick[x.code] = f.pick[x.code] || x.def; }); f.busy = true; f.err = ""; draw(); let r;
      try { r = await o.run(b, title, pick); } catch (x) { f.busy = false; f.err = HX.errText(x); draw(); return void box.querySelector(".nu-err").scrollIntoView({ block: "center" }); }
      await dl.close(); o.done(r, title);
    });
  };
  // المهمة من قائمة هذه الشاشة: الأعداد من البيانات المحمّلة، ثم تُحدَّث القائمة
  function act(k, r) {
    const t = S.data.tasks.find(x => x.id === r.id), all = S.data.subs.filter(s => s.task_id === r.id), o = { api: C.api, n: r.n, none: Math.max(0, r.n - all.filter(s => s.grade != null).length), work: all.filter(s => s.submitted_at || s.grade != null).length, appeals: C.canGrade(r.cid),
      done: (x, gone) => { if (gone) { S.data.tasks = S.data.tasks.filter(y => y !== t); S.sel = null; } C.changed(r.cid); C.toast(gone ? L2("حُذف التكليف.", "Assignment deleted.") : k === "release" ? "أُعلنت الدرجات، ويراها كل طالب في صفحته." : k === "hide" ? "أُخفيت الدرجات عن الطلبة." : "مُدّد الموعد 48 ساعة.", !gone && k === "release" ? { hd: "send" } : null); HXT.draw(); } };
    if (k === "edit") return C.edit(t); if (k === "merge") return C.merge(r.cid, r.id); if (k === "sheet") return C.openTask(r.cid, r.id); HXT[{ release: "release", hide: "hide", time: "extend", del: "remove" }[k]](t, o);
  }

  // رأس القائمة واحد في «التكليفات» وداخل المادة: الحالات، ثم الأزرار بترتيبها وأيقوناتها. الفرق في الخصائص، وفي «الكشوف والأدوات» التي تخص مادة واحدة
  const tabsRow = (a, on, n) => `<div class="hxt-tabs" role="group" aria-label="حالة التكليف">${TABS.map(([k, t]) => `<button type="button" ${a}="${k}" aria-pressed="${on === k}">${t} <i>${n(k)}</i></button>`).join("")}</div>`;
  const goBtn = (a, ic, t, c) => `<button type="button" class="nu-b${c ? " " + c : ""}" ${a}>${HX.icon(ic)}<span>${t}</span></button>`;
  const goRow = o => `<div class="hxt-go">${o.sheet ? goBtn(o.sheet, "table_view", "كشف الدرجات", "hxt-gs") : ""}${o.reqs ? goBtn(o.reqs, "gavel", L2("الطلبات", "Requests") + (o.n ? ` (${o.n})` : "")) : ""}${o.tools || ""}${o.fresh ? goBtn(o.fresh, "add", "تكليف جديد", "pri hxt-new") : ""}</div>`;
  const smart = (n, more) => `<p class="hxt-smart">${by() === "work" ? "<b>الأولى بالعمل أولًا</b>" : ""}<small>${n("grade")} للتصحيح • ${n("ready")} للإعلان</small>${more || ""}</p>`;
  const asks = l => l.reduce((a, r) => a + r.appeals + r.petitions, 0);

  // تكليفات مادة واحدة داخل صفحتها: الرأس والصفوف نفسها، من بيانات المادة المفتوحة. الضغط يفتح صفحة التكليف (data-tk)
  HXT.inCourse = (raw, tab, can, g, busy) => { if (!groupsOf(raw).includes(g)) g = "all"; const all = HXT.ofGroup(raw, g), n = k => k === "all" ? all.length : all.filter(r => HXT.inTab(r, k)).length, show = HXT.order(all, by()).filter(r => HXT.inTab(r, tab)), has = raw.length > 0;
    const tools = has || can ? goBtn(`id="tkTools" ${busy ? 'disabled aria-busy="true"' : ""}`, has ? "download" : "upload_file", busy ? "جارٍ الفحص…" : has ? "الكشوف والأدوات" : "استيراد", "hxt-tl") : "";
    return `<div class="hxt-in" id="hxcT"><div class="hxt-top">${has ? tabsRow("data-ctb", tab, n) : ""}${goRow(has ? { sheet: 'id="tkGs"', reqs: "data-ctreqs", n: asks(raw), tools, fresh: can && "data-ctnew" } : { tools })}</div>
      ${arrange(raw, g)}${has ? smart(n, `<small>${L2("مجموع الدرجات", "Total marks")} <bdi class="num">${Math.round(all.reduce((a, r) => a + r.max, 0) * 100) / 100}</bdi></small>`) : ""}
      <div class="hxt-list">${show.map(r => row(r, true)).join("") || HX.empty(has ? { title: "لا تكليفات في هذه الحالة" } : { title: "لا تكليفات بعد", sub: can ? "أنشئ تكليفًا يسلّمه الطلبة أو كشف رصد يدوي." : "", action: can ? { t: "تكليف جديد", attr: "data-ctnew" } : null })}</div></div>`; };

  HXT.changes = n => n === 1 ? "تغيير واحد لم يُحفظ" : n === 2 ? "تغييران لم يُحفظا" : n + (n < 11 ? " تغييرات لم تُحفظ" : " تغييرًا لم يُحفظ");
  HXT.html = () => `<div class="hxt" id="hxt"></div>`;
  // الصف الباقي ينتقل إلى مكانه الجديد حين يتغير التبويب أو تتغير حالة تكليف
  HXT.draw = () => { const el = document.getElementById("hxt"); return HX.flip && el ? HX.flip(el, ".hxt-list>[data-row]", x => x.dataset.row, paint) : paint(); };
  const paint = () => {
    if (HXT.hook) HXT.hook();
    const el = document.getElementById("hxt"); if (!el || !C) return; const keep = el.querySelector(".hxt-list"), y = keep ? keep.scrollTop : 0, tb = el.querySelector(".hxt-tb"), ty = tb ? tb.scrollTop : 0, fc = document.activeElement && el.contains(document.activeElement) && document.activeElement.dataset.code;
    const cs = C.courses();
    if (!cs.length) CM.html(el, C.anyCourse() ? HX.empty({ title: "لا مواد في هذه الفترة", sub: "غيّر العام أو الفصل من «المواد».", action: { t: "افتح المواد", attr: 'data-sgo="courses"' } }) : HX.empty({ title: "لا مواد بعد", sub: C.canCreate() ? "تظهر هنا تكليفات كل موادك." : "عندما يضيفك محاضر إلى مادة ستظهر تكليفاتها هنا.", action: C.canCreate() ? { t: "أضف أول مادة", attr: 'data-sgo="newc"' } : null }));
    else if (S.err) CM.html(el, HX.failed({ title: "تعذّر تحميل التكليفات", sub: S.err, a: "data-reload" }));
    else if (!S.data) CM.html(el, HX.loading("جارٍ تحميل التكليفات", "list"));
    else {
      const all = rows(), n = k => k === "all" ? all.length : all.filter(r => HXT.inTab(r, k)).length, show = all.filter(r => HXT.inTab(r, S.tab));
      if (wide() && !HXT.dirty() && !show.some(r => r.id === S.sel)) { S.sel = (show[0] || {}).id || null; S.f = "all"; }
      was = wide(); const cur = was || HXT.dirty() ? all.find(r => r.id === S.sel) : null;
      CM.html(el, `<div class="hxt-top">${tabsRow("data-tab", S.tab, n)}${goRow({ sheet: "data-gsheet", reqs: "data-reqs", n: asks(all), fresh: C.canNew() && 'data-sgo="new"' })}</div>
        <div class="hxt-side">${arrange(scoped(), S.grp)}${smart(n)}
        <div class="hxt-list">${show.map(r => row(r)).join("") || HX.empty(all.length ? { title: "لا تكليفات في هذه الحالة" } : { title: "لا تكليفات بعد", sub: C.canNew() ? "أنشئ تكليفًا يسلّمه الطلبة أو كشف رصد يدوي." : "", action: C.canNew() ? { t: "تكليف جديد", attr: 'data-sgo="new"' } : null })}</div></div>${wide() && cur ? pane(cur) : ""}`);
      el.classList.toggle("two", !!(wide() && cur)); if (cur) detail(cur);
      const l = el.querySelector(".hxt-list"), t2 = el.querySelector(".hxt-tb"); if (l) l.scrollTop = y; if (t2) t2.scrollTop = ty;
      if (fc) { const i = el.querySelector(`.hxt-g[data-code="${CSS.escape(fc)}"]`); if (i) { i.focus({ preventScroll: true }); } }
    }
  };
  // زر الفلتر في الشريط العلوي: اسم المادة، أو المستوى والشعبة، أو «كل المواد»
  HXT.filter = () => HXC.button(label(), { icon: "assignment" });
  const label = () => { const c = S.cid && course(S.cid), n = C ? C.shown().length : 0; return c && c.name ? `<bdi data-keep dir="auto">${esc(c.name)}</bdi>` : (C && C.scopeName() ? esc(C.scopeName()) : L2("كل المواد", "All courses")) + ` (${n})`; };
  HXT.head = () => { const b = document.querySelector("header.top [data-cfilter]>span"); if (b && document.getElementById("hxt")) CM.html(b, label()); };
  HXT.pick = from => leave(() => C.filter({ from, cid: S.cid, any: 1, change: () => { if (S.cid && !C.shown().some(c => c.id === S.cid)) S.cid = ""; HXT.need(); HXT.draw(); HXT.head(); }, pick: id => { S.cid = id; HXT.draw(); HXT.head(); } }));
  HXT.mount = ctx => {
    C = ctx; const el = document.getElementById("hxt"); if (!el) return; if (S.cid && !C.courses().some(c => c.id === S.cid)) S.cid = "";
    HXT.need(); HXT.draw(); HXT.head();
    el.onclick = e => { const b = e.target.closest("button"); if (!b) return; const d = b.dataset, all = rows(), r = all.find(x => x.id === (d.row || S.sel));
      if (d.tab) return leave(() => { S.tab = d.tab; S.fresh = ""; HXT.draw(); });
      if (d.row) { if (!wide()) return C.openTask(r.cid, r.id); if (d.row !== S.sel) leave(() => { S.sel = d.row; S.f = "all"; S.det = null; HXT.draw(); }); return; }
      if ("gsheet" in d) return leave(() => C.openSheet(S.cid));
      if ("reqs" in d) return leave(() => C.openRequests({ cid: S.cid }));
      if ("treq" in d) return leave(() => C.openRequests({ tid: r.id, name: r.title, tab: r.appeals ? "ap" : "pt" }));
      if ("rel" in d) return leave(() => act("release", r)); if (d.m) { b.closest("details").open = false; return leave(() => act(d.m, r)); }
      if ("reload" in d) { S.err = ""; HXT.draw(); return load(); } if ("again" in d) { S.det = null; return HXT.draw(); }
      if (d.f) { S.f = d.f; return HXT.draw(); } if ("drop" in d) { S.edits = {}; S.saveErr = ""; return HXT.draw(); } if ("save" in d) return save(r);
      if ("grade" in d) return leave(() => C.openGrader(r.cid, r.id)); if (d.view) return leave(() => C.openGrader(r.cid, r.id, d.view)); if ("voice" in d) return leave(() => C.openVoice(r.cid, r.id)); if ("openTk" in d) return leave(() => C.openTask(r.cid, r.id)); };
    el.onchange = e => { const d = e.target.dataset, v = e.target.value; if ("tsort" in d) leave(() => { HXT.setSort(v); HXT.draw(); }); else if ("tgrp" in d) leave(() => { S.grp = v; HXT.draw(); }); };
    el.oninput = e => { const c = e.target.dataset.code; if (!c) return; const s = (S.det.subs[c] || {}).grade, r = rows().find(x => x.id === S.sel), v = e.target.value; if (v.trim() === (s == null ? "" : String(s))) delete S.edits[c]; else S.edits[c] = v; S.saveErr = "";
      const bad = !valid(v, r); e.target.classList.toggle("bad", bad); if (bad) e.target.setAttribute("aria-invalid", "true"); else e.target.removeAttribute("aria-invalid"); const o = el.querySelector(".hxt-save"), h = foot(r); if (o) o.remove(); if (h) el.querySelector(".hxt-pane").insertAdjacentHTML("beforeend", h); };
    el.onkeydown = e => { if (e.key !== "Enter" || !e.target.dataset.code) return; e.preventDefault(); const l = [...el.querySelectorAll(".hxt-g")], n = l[l.indexOf(e.target) + 1]; if (n) { n.focus(); n.select(); } };
  };
  HX.onRoom(() => { if (was !== wide()) { was = wide(); HXT.draw(); } }); // was: ما رُسمت به الشاشة آخر مرة
  document.addEventListener("click", e => document.querySelectorAll(".hxt-mn[open]").forEach(m => { if (!m.contains(e.target)) m.open = false; }));
  document.addEventListener("keydown", e => { const m = e.key === "Escape" && document.querySelector(".hxt-mn[open]"); if (m) { m.open = false; m.querySelector("summary").focus(); } });
  addEventListener("beforeunload", e => { if (HXT.dirty()) e.preventDefault(); });
})();
