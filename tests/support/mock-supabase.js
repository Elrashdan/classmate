// In-browser-network mock of the Supabase project used by Hadro.
// Intercepts REST (PostgREST), RPC and Auth calls with Playwright's page.route so the real
// supabase-js client runs unchanged against deterministic fixtures. Nothing reaches production.
const SB = "https://bzurzvcfxlpfhcnuksyd.supabase.co";
const ME = "lecturer@hadro.test";
const CID = "11111111-1111-4111-8111-111111111111";
const T1 = "22222222-2222-4222-8222-222222222221";   // single-grade task (out of 20)
const T2 = "22222222-2222-4222-8222-222222222222";   // task split into two sub-projects
const T3 = "22222222-2222-4222-8222-222222222223";   // students submit links; graded one by one in the viewer

const NAMES = ["محمد أحمد علي", "سلمى خالد حسن", "يوسف محمود إبراهيم", "مريم عمرو سيد", "عمر طارق فؤاد", "نور الهدى سامي",
  "خالد عبد الرحمن نبيل", "هبة مصطفى كمال", "أحمد سعيد رمضان", "ريم وائل عادل", "زياد حسام الدين", "فاطمة يحيى زكريا"];

function fixtures() {
  const now = Date.now(), iso = d => new Date(now + d).toISOString();
  const enroll = NAMES.map((name, i) => ({ course_id: CID, student_code: String(122400100 + i), name, grp: i < 6 ? "أ" : "ب", source: "sheet", added_at: iso(-30 * 864e5) }));
  const sessions = [1, 2, 3].map(n => ({ id: `33333333-3333-4333-8333-33333333333${n}`, course_id: CID, n, grp: null, allow_makeup: false, radius: 80, lat: null, lng: null,
    started_at: iso(-(10 - n * 2) * 864e5), ends_at: iso(-(10 - n * 2) * 864e5 + 3600e3), closed_at: iso(-(10 - n * 2) * 864e5 + 3600e3), ended: true, started_by: ME }));
  const attendance = [];
  sessions.forEach((s, k) => enroll.forEach((e, i) => { if ((i + k) % 5) attendance.push({ session_id: s.id, student_code: e.student_code, status: "present", makeup: false, reason: "", dist: 12, acc: 10, device_id: null, at: s.started_at }); }));
  const task = (id, title, extra) => Object.assign({ id, course_id: CID, title, details: "", max_grade: 20, due_at: iso(-2 * 864e5), late: "accept", mode: "manual", grp: null, released: false,
    created_by: ME, created_at: iso(-9 * 864e5), absent_rule: "flag", present_day: null, at_home: false, parts: null, appeal_mode: "auto", minus: {}, minus_note: "", is_midterm: false }, extra || {});
  const tasks = [task(T1, "مشروع الواجهة الداخلية"), task(T2, "لوحات التصميم المجمّعة", { max_grade: 40, parts: [{ name: "اللوحة الأولى", max: 20 }, { name: "اللوحة الثانية", max: 20 }] }),
    task(T3, "بحث الخامات والإضاءة", { mode: "submit" })];
  const submissions = enroll.slice(0, 3).map((e, i) => ({ task_id: T3, student_code: e.student_code, kind: "link", url: "https://example.com/work-" + i, file_id: null, file_name: null, mime: null, size: null, md5: null,
    file_modified: null, note: "", submitted_at: iso(-3 * 864e5), late: false, version: 1, grade: null, bonus: 0, feedback: "", graded_by: null, graded_at: null, check_state: null, checked_at: null, parts: null }));
  return {
    staff: [{ email: ME, name: "د. أحمد راشد", role: "lecturer", status: "active", created_at: iso(-90 * 864e5) }, { email: "admin@hadro.test", name: "مسؤول القسم", role: "admin", status: "active", created_at: iso(-90 * 864e5) }],
    settings: [{ id: 1, domain: "hadro.test" }],
    courses: [{ id: CID, name: "تصميمات العمارة الداخلية 5", owner_email: ME, archived: false, created_at: iso(-60 * 864e5), academic_year: null, term: null, level: 3, track: "عمارة داخلية", dept: "الديكور", program: "عام", bylaw_code: "", cw_max: 40, exam_max: 60, credits: 3, auto_created: false, prof_name: "", owner_auto: false, no_owner: false, midterm_pct: 20 }],
    course_tas: [], enrollments: enroll, sessions, attendance, attempts: [], audit: [], tasks, submissions, task_excuses: [], task_extensions: [], warning_notices: [], warning_announced: [], submission_log: [], appeals: []
  };
}

// The student side: one course with an open lecture (o.live !== false), one with a first warning, three tasks.
// Field names follow student_home / student_tasks / student_timetable / student_notifications in schema.sql.
// Requests of students in two courses: two appeals and a petition here, a petition whose extra time ran out there.
const C2 = "11111111-1111-4111-8111-111111111112", T4 = "22222222-2222-4222-8222-222222222224";
function requests(db) {
  const iso = d => new Date(Date.now() + d * 36e5).toISOString(), who = i => ({ student_code: db.enrollments[i].student_code, name: db.enrollments[i].name, grp: db.enrollments[i].grp });
  db.courses.push(Object.assign({}, db.courses[0], { id: C2, name: "تاريخ الأثاث" })); db.enrollments.push(Object.assign({}, db.enrollments[2], { course_id: C2 }));
  db.tasks.push(Object.assign({}, db.tasks.find(t => t.id === T3), { id: T4, course_id: C2, title: "بحث الطرز", due_at: iso(-90) }));
  db.submissions.push(...[[T1, 0, 14], [T3, 0, 16]].map(([task_id, i, grade]) => ({ task_id, student_code: db.enrollments[i].student_code, kind: "link", url: "https://example.com/w", note: "", submitted_at: iso(-72), late: false, version: 1, grade, bonus: 0, feedback: "تكوين متوازن", parts: null })).filter(x => !db.submissions.some(s => s.task_id === x.task_id && s.student_code === x.student_code)));
  const a = { reason: "wrong_grade", note: "أرفقت صفحة التحليل اللوني ولم تُحتسب.", file_id: "f1", file_url: "https://example.com/a.jpg", file_name: "التحليل_اللوني.jpg", max: 20, cur_grade: 14, cur_bonus: 0, old_grade: 14, status: "pending", reply: "" };
  db.appeals = [{ id: "a1", task_id: T1, task: "مشروع الواجهة", ...who(0), ...a, created_at: iso(-20) }, { id: "a2", task_id: T3, task: "بحث الخامات", ...who(1), ...a, note: "", reason: "not_graded", file_id: null, cur_grade: null, old_grade: null, created_at: iso(-5) }];
  const p = { note: "دخلت المستشفى يوم التسليم.", file_id: "f2", file_url: "https://example.com/c.pdf", file_name: "تقرير_طبي.pdf", kind: "sick", status: "pending", reply: "", until: null };
  db.petitions = [{ id: "p1", task_id: T3, task: "بحث الخامات", ...who(3), ...p, created_at: iso(-10) }, { id: "p2", task_id: T4, task: "بحث الطرز", ...who(2), ...p, kind: "other", file_id: null, file_url: null, status: "accepted", until: iso(-3), created_at: iso(-60) },
    { id: "p3", task_id: T3, task: "بحث الخامات", ...who(4), ...p, status: "rejected", reply: "الشهادة غير واضحة", decided_by: "د. أحمد راشد", created_at: iso(-200) }];
}
const S1 = "44444444-4444-4444-8444-444444444441";
function studentFixtures(o = {}) {
  const now = Date.now(), iso = d => new Date(now + d).toISOString(), day = new Date().getDay();
  const long = o.longNames ? " المتقدم في العمارة الداخلية والأثاث والمنشآت المؤقتة والمعارض الفنية" : "";
  const c1 = { id: CID, name: "تصميمات العمارة الداخلية 5" + long, grp: "أ", label: "المستوى الثالث", absences: 1, level: 0, seen: 0, missed: [{ n: 2, at: iso(-6 * 864e5) }],
    session: o.live === false ? null : { id: S1, n: 4, grp: null, allow_makeup: false, kind: "hall", open: true, ends_in_ms: 6e5, own: true, tries_left: 5, mine: null } };
  const c2 = { id: "11111111-1111-4111-8111-111111111112", name: "تاريخ الأثاث", grp: "أ", label: "المستوى الثالث", absences: 3, level: 1, seen: 1, missed: [], session: null };
  const task = (id, title, due, mine, x) => Object.assign({ id, course_id: CID, course: c1.name, title, details: "ارفع اللوحة النهائية بصيغة PDF.", max: 20, due_at: iso(due), late: "accept", mode: "submit", grp: null, released: false, parts: null, open: true,
    ext_until: null, ext_reason: null, absent_rule: "flag", present_day: null, at_home: false, absent_due: false, refused: false, excused: false, mine }, x || {});
  const sub = { kind: "link", url: "https://example.com/w", file_id: null, file_name: null, mime: null, size: null, submitted_at: iso(-4 * 864e5), late: false, version: 1, note: "", graded: true, grade: 17, parts: null, bonus: 0, feedback: "تكوين متوازن" };
  return {
    student_home: { code: "122400100", name: "محمد أحمد علي", now_ms: now, courses: [c1, c2] },
    student_tasks: { now_ms: now, tasks: [task(T1, "لوحة الواجهة", 5 * 36e5, null), task(T2, "نموذج الإضاءة", 6 * 864e5, null), task(T3, "بحث الخامات", -2 * 864e5, sub, { released: true })] },
    student_timetable: [{ tt: "t1", year: "2026-2027", term: 1, days: [0, 1, 2, 3, 4, 5, 6].filter(d => d !== 5 || (day + 1) % 7 === 5 || day === 5), periods: [{ from: "09:00", to: "11:00" }, { from: "11:00", to: "13:00" }, { from: "13:00", to: "15:00" }],
      slots: [{ day, p_from: 1, p_to: 1, title: c1.name, course_id: CID, grp: "أ", room: "مرسم 4", staff: [{ n: "د. أحمد راشد" }], note: "" }, { day: (day + 1) % 7, p_from: 2, p_to: 2, title: c2.name, course_id: c2.id, grp: "أ", room: "مدرج 2", staff: [], note: "" }] }],
    student_notifications: { unread: 1, push: 1, items: [{ id: 2, kind: "session", title: "بدأت المحاضرة 4", body: c1.name, created_at: iso(-3e5), read_at: null }, { id: 1, kind: "grades", title: "أُعلنت درجة «بحث الخامات»", body: "", created_at: iso(-864e5), read_at: iso(-864e4) }] },
    student_qr_key: { key: "00".repeat(32), now_ms: now }, student_appeals: [], student_petitions: [], student_appeal_windows: {}, student_form_due: { due: false }, student_passkey_count: 1, student_ticket_unread: 0, student_tickets: []
  };
}

// RPCs whose result shape matters for the pages under test. Unknown RPCs return null (the app guards these).
function rpcResult(db, name, args, calls) {
  if (db.student && name in db.student) return db.student[name];
  if (/^(research_|admin_survey)/.test(name)) return require("./mock-research")(db, name, args);
  if (/^pg_/.test(name)) return require("./mock-pg")(db, name, args);
  switch (name) {
    case "staff_me": return Object.assign({ email: ME, name: "د. أحمد راشد", role: "lecturer", status: "active", must_change_pw: false, locale: "ar" }, db.me);
    case "staff_gate": return null;
    case "course_profs": return {};
    case "dept_overview": return db.courses.filter(c => !c.archived).map((c, i) => { const l = db.sessions.filter(x => x.course_id === c.id); return { course_id: c.id, students: db.enrollments.filter(e => e.course_id === c.id).length, lectures: l.length, last_at: l.length ? l[l.length - 1].started_at : null, live: false, avg_pct: l.length ? 82 - i : null, tasks: db.tasks.filter(t => t.course_id === c.id).length, graded_tasks: 1 }; });
    case "admin_staff_requests": return db.staffReqs || []; case "admin_tickets": return db.tickets || [];
    case "staff_push_status": return !!db.push; case "staff_update_me": return null; case "my_warning_alerts": return [];
    case "course_bindings2": case "course_bindings": case "course_push_status":
    case "course_locked_students": case "course_upload_failures": case "staff_tickets": return [];
    case "course_appeals": return (db.appeals || []).filter(a => db.tasks.some(t => t.id === a.task_id && t.course_id === args.cid));
    case "appeal_grant": return null;
    case "course_petitions": return (db.petitions || []).filter(a => db.tasks.some(t => t.id === a.task_id && t.course_id === args.cid));
    case "appeal_decide": case "petition_decide": {
      const l = name === "appeal_decide" ? db.appeals : db.petitions, x = l.find(y => y.id === (args.aid || args.pid)); if (calls.decided) { x.status = "accepted"; return { __error: "appeal_decided" }; }
      // Same outcome as the database function (its own rules are tested in tests/sql/appeal-parts.sql).
      if (name === "appeal_decide" && args.p_accept) {
        const t = db.tasks.find(y => y.id === x.task_id), s = db.submissions.find(y => y.task_id === x.task_id && y.student_code === x.student_code), cut = !!(t && t.parts && t.parts.length);
        if (cut && !args.p_parts) return { __error: "appeal_parts" };
        if (s) { s.parts = cut ? args.p_parts : null; s.grade = cut ? args.p_parts.reduce((n, v) => n + (v || 0), 0) : args.p_grade; }
      }
      Object.assign(x, { status: args.p_accept ? "accepted" : "rejected", reply: args.p_reply, new_grade: args.p_grade, until: args.p_until, decided_by: "د. أحمد راشد", decided_at: new Date().toISOString() }); return null;
    }
    case "set_task_released": { const t = db.tasks.find(x => x.id === args.tid); t.released = args.p_released; return null; }
    case "set_task_appeals": { const t = db.tasks.find(x => x.id === args.tid); Object.assign(t, { appeal_mode: args.p_mode, appeal_from: args.p_from, appeal_until: args.p_until }); return null; }
    case "delete_task": db.tasks.splice(db.tasks.findIndex(x => x.id === args.tid), 1); return null;
    case "tt_list": return db.tt ? [{ id: "tt1", published: true }] : null;
    case "tt_get": return db.tt || null;
    case "course_reset_requests": return (db.resets || []).filter(r => db.enrollments.some(e => e.course_id === args.cid && e.student_code === r.student_code));
    case "decide_reset": { if (!(db.resets || []).some(r => r.id === args.rid)) return { __error: "not_found" }; db.resets = db.resets.filter(r => r.id !== args.rid); if (db.feed) db.feed.mine = db.feed.mine.filter(x => x.ref !== args.rid); return null; }
    case "staff_feed": return db.feed || { mine: [], notes: [], unread: 0 };
    case "grade_many": {
      if (calls.failGrade) return { __error: "network down" };
      const rows = args.rows || [];
      rows.forEach(r => {
        let s = db.submissions.find(x => x.task_id === args.tid && x.student_code === r.code);
        if (!s) { s = { task_id: args.tid, student_code: r.code, kind: null, url: null, note: "", submitted_at: null, late: false, version: 0, grade: null, bonus: 0, feedback: "", parts: null }; db.submissions.push(s); }
        if (r.parts) { s.parts = r.parts; s.grade = r.parts.reduce((a, b) => a + (b || 0), 0); } else s.grade = r.grade;
        if ("feedback" in r) s.feedback = r.feedback; s.bonus = r.bonus || 0; s.graded_by = ME; s.graded_at = new Date().toISOString();
      });
      return rows.length;
    }
    case "merge_tasks": {   // same outcome as the database function (its own rules are tested in tests/sql/merge-tasks.sql)
      const keep = db.tasks.find(t => t.id === args.p_a), gone = db.tasks.find(t => t.id === args.p_b);
      const inBoth = code => [keep, gone].every(t => db.submissions.some(s => s.task_id === t.id && s.student_code === code));
      db.submissions = db.submissions.filter(s => ![keep.id, gone.id].includes(s.task_id) || !inBoth(s.student_code) || args.p_pick[s.student_code] === s.task_id);
      const who = {}; db.submissions.forEach(s => { const t = [keep, gone].find(x => x.id === s.task_id); if (t) who[s.student_code] = t.grp; });
      db.submissions.forEach(s => { if (s.task_id === gone.id) s.task_id = keep.id; });
      const terms = t => ({ due_at: t.due_at, late: t.late, mode: t.mode, absent_rule: t.absent_rule, present_day: t.present_day, at_home: t.at_home });
      db.tasks = db.tasks.filter(t => t !== gone); Object.assign(keep, { title: args.p_title, grp: null, terms: { groups: { [keep.grp]: terms(keep), [gone.grp]: terms(gone) }, who } });
      return { id: keep.id, graded: db.submissions.filter(s => s.task_id === keep.id && s.grade != null).length };
    }
    case "create_exam": {
      const id = "99999999-9999-4999-8999-" + String(db.tasks.length).padStart(12, "0");
      db.tasks.push(Object.assign({}, db.tasks[0], { id, course_id: args.cid, title: args.p_title, details: "", max_grade: args.p_max, due_at: new Date().toISOString(), late: "close", grp: args.p_grp, mode: "manual", exam_kind: args.p_kind, released: false, at_home: true, created_at: new Date().toISOString(), parts: null }));
      return id;
    }
    // Same outcome as the database functions (their own rules are tested in tests/sql/merge-students.sql)
    case "student_dups": return (db.dups || []).filter(d => [d.from, d.into].every(c => db.enrollments.some(e => e.course_id === args.cid && e.student_code === c)));
    case "student_dup_skip": db.dups = (db.dups || []).filter(d => ![d.from, d.into].every(c => [args.p_a, args.p_b].includes(c))); return null;
    case "merge_student_look": case "merge_student": {
      const ids = db.tasks.filter(t => t.course_id === args.cid).map(t => t.id), ses = db.sessions.filter(x => x.course_id === args.cid).map(x => x.id), two = [args.p_from, args.p_into], en = c => db.enrollments.find(e => e.course_id === args.cid && e.student_code === c), F = en(args.p_from), T = en(args.p_into);
      const sub = c => db.submissions.filter(s => ids.includes(s.task_id) && s.student_code === c && s.grade != null), clash = sub(args.p_from).map(f => ({ f, i: sub(args.p_into).find(s => s.task_id === f.task_id) })).filter(x => x.i && x.i.grade !== x.f.grade), att = db.attendance.filter(r => ses.includes(r.session_id) && two.includes(r.student_code));
      if (!F || !T) return { __error: "not_found" };
      if (name === "merge_student_look") return { att: new Set(att.map(r => r.session_id)).size, marks: new Set(two.flatMap(c => sub(c).map(s => s.task_id))).size, grp: T.grp || F.grp || "", clash: clash.map(x => ({ id: x.f.task_id, title: db.tasks.find(t => t.id === x.f.task_id).title, from: x.f.grade, into: x.i.grade })) };
      if (clash.some(x => !two.includes((args.p_pick || {})[x.f.task_id]))) return { __error: "dup_pick" };
      const mine = (l, k, keep) => l.filter(r => !(r.student_code === args.p_from && l.some(y => y !== r && y[k] === r[k] && y.student_code === args.p_into) && !keep(r)) && !(r.student_code === args.p_into && l.some(y => y !== r && y[k] === r[k] && y.student_code === args.p_from && keep(y))));
      db.submissions = mine(db.submissions, "task_id", r => (args.p_pick || {})[r.task_id] === args.p_from); db.attendance = mine(db.attendance, "session_id", () => false);
      [...db.submissions, ...db.attendance].forEach(r => { if (r.student_code === args.p_from) r.student_code = args.p_into; }); T.grp = T.grp || F.grp; db.enrollments = db.enrollments.filter(e => e !== F); return null;
    }
    case "create_task": {
      const id = "99999999-9999-4999-8999-" + String(db.tasks.length).padStart(12, "0");
      db.tasks.push(Object.assign({}, db.tasks[0], { id, course_id: args.cid, title: args.p_title, details: args.p_details, max_grade: args.p_max, due_at: args.p_due || new Date().toISOString(), late: args.p_late, grp: args.p_grp, mode: args.p_mode, created_at: new Date().toISOString(), parts: null }));
      return id;
    }
    case "update_task": { const t = db.tasks.find(x => x.id === args.tid); if (t) Object.assign(t, { title: args.p_title, details: args.p_details, max_grade: args.p_max, late: args.p_late, grp: args.p_grp }, args.p_due ? { due_at: args.p_due } : {}); return null; }
    case "set_task_terms": { const t = db.tasks.find(x => x.id === args.tid); for (const g in t.terms.groups) Object.assign(t.terms.groups[g], args.p_groups[g]); return null; }
    case "task_reject": return (args.codes || []).length;
    // المحاضرة: كل نداء يغيّر البيانات كما يفعل الخادم، حتى ترى الشاشة أثره
    case "start_session": {
      if (db.sessions.some(x => x.course_id === args.cid && !x.ended)) return { __error: "session_running" };
      const n = db.sessions.filter(x => x.course_id === args.cid).length + 1, id = "55555555-5555-4555-8555-" + String(db.sessions.length).padStart(12, "0"), t = Date.now();
      db.sessions.push({ id, course_id: args.cid, n, grp: args.p_grp || null, allow_makeup: !!args.p_makeup, radius: args.p_radius, lat: args.p_lat, lng: args.p_lng, kind: args.p_kind, started_at: new Date(t).toISOString(), ends_at: new Date(t + args.p_minutes * 6e4).toISOString(), closed_at: null, ended: false, started_by: ME }); return id;
    }
    case "close_session": case "end_session": case "reopen_registration": case "reopen_session": {
      const s = db.sessions.find(x => x.id === args.sid), t = new Date().toISOString();
      if (name === "close_session") s.closed_at = t; else if (name === "end_session") { s.ended = true; s.closed_at = s.closed_at || t; } else { s.ended = false; s.closed_at = null; s.ends_at = new Date(Date.now() + (args.p_minutes || 720) * 6e4).toISOString(); }
      return name === "reopen_session" ? { ok: true, retracted: 0 } : null;
    }
    case "current_code": case "current_qr": {
      if (calls.failCode) return { __error: "network down" };
      const s = db.sessions.find(x => x.id === args.sid), code = name === "current_code"; if (!s || s.ended || s.closed_at) return { open: false };
      return { open: true, code: calls.code ? calls.code() : "749821", token: "tok" + calls.rpc.length, ms_left: calls.codeLeft || (code ? 28000 : 14000), step_ms: code ? 30000 : 15000, ends_in_ms: Date.parse(s.ends_at) - Date.now() };
    }
    case "mark_manual": case "mark_manual_many": case "approve_many": case "approve_attendance": case "cancel_attendance": case "reject_many": case "reject_attendance": {
      const codes = args.codes || [args.code], add = !/cancel|reject/.test(name);
      codes.forEach(code => { const i = db.attendance.findIndex(r => r.session_id === args.sid && r.student_code === code); if (i > -1) db.attendance.splice(i, 1);
        if (add) db.attendance.push({ session_id: args.sid, student_code: code, status: /mark/.test(name) ? "manual" : "present", makeup: false, reason: args.p_reason || "", dist: null, acc: null, device_id: null, at: new Date().toISOString() }); });
      return codes.length;
    }
    case "scan_student": {
      const code = String(args.p_payload).split(":")[1], e = db.enrollments.find(x => x.student_code === code); if (!e) return { result: "not_ours" };
      db.attendance.push({ session_id: args.sid, student_code: code, status: "present", via: "scan", makeup: false, reason: "", at: new Date().toISOString() }); return { result: "present", code, name: e.name, grp: e.grp, makeup: false };
    }
    case "session_edit": { const s = db.sessions.find(x => x.id === args.sid); s.started_at = args.p_date + s.started_at.slice(10); s.cancelled = args.p_cancel || null; return null; }
    case "delete_session": db.sessions.splice(db.sessions.findIndex(x => x.id === args.sid), 1); return null;
    case "session_add_off": db.sessions.push({ id: "66666666-6666-4666-8666-666666666666", course_id: args.cid, n: db.sessions.length + 1, grp: args.p_grp || null, started_at: args.p_date + "T09:00:00Z", ends_at: args.p_date + "T09:00:00Z", closed_at: args.p_date + "T09:00:00Z", ended: true, cancelled: args.p_reason, started_by: ME }); return null;
    default: return null;
  }
}

function filterRows(rows, params) {
  let out = rows;
  for (const [k, v] of params) {
    if (["select", "order", "limit", "offset", "on_conflict", "columns"].includes(k)) continue;
    const m = /^(eq|neq|in|is|gte|lte|gt|lt|ilike)\.(.*)$/.exec(v); if (!m) continue;
    const [, op, raw] = m;
    if (op === "eq") out = out.filter(r => String(r[k]) === raw);
    else if (op === "neq") out = out.filter(r => String(r[k]) !== raw);
    else if (op === "in") { const set = new Set(raw.replace(/^\(|\)$/g, "").split(",").map(s => s.replace(/^"|"$/g, ""))); out = out.filter(r => set.has(String(r[k]))); }
    else if (op === "ilike") { const re = new RegExp("^" + raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/%/g, ".*").replace(/_/g, ".") + "$", "i"); out = out.filter(r => re.test(String(r[k]))); }
    else if (op === "is") out = out.filter(r => (raw === "null" ? r[k] == null : String(r[k]) === raw));
  }
  return out;
}

const b64u = o => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = () => b64u({ alg: "HS256", typ: "JWT" }) + "." + b64u({ sub: "u-lecturer", email: ME, role: "authenticated", aud: "authenticated", exp: Math.floor(Date.now() / 1000) + 3600 * 24 }) + ".sig";
function session() {
  const t = jwt();
  return { access_token: t, token_type: "bearer", expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, refresh_token: "r-test",
    user: { id: "u-lecturer", aud: "authenticated", role: "authenticated", email: ME, app_metadata: { provider: "email" }, user_metadata: {}, created_at: new Date().toISOString() } };
}

// Installs the mock on a browser context. opts.loggedIn seeds a staff session in localStorage.
async function install(ctx, opts = {}) {
  const db = fixtures(); if (opts.student) db.student = studentFixtures(opts.student === true ? {} : opts.student);
  if (opts.longNames) db.courses[0].name = "تصميمات العمارة الداخلية 5 المتقدم في الأثاث والمنشآت المؤقتة والمعارض الفنية";
  if (opts.noCourses) db.courses = [];
  if (opts.feed) { const at = d => new Date(Date.now() - d).toISOString(); db.feed = { mine: [], dept: [], unread: 2, notes: [{ id: 3, title: "تظلم جديد", body: "سلمى خالد حسن · مشروع الواجهة", at: at(6e5), read: false }, { id: 2, title: "سُلّم بحث الخامات", body: "3 تسليمات جديدة", at: at(72e5), read: false }, { id: 1, title: "أُغلقت المحاضرة 3", body: "حضر 9 من 12", at: at(9e7), read: true }] }; }
  if (opts.requests) requests(db);
  const calls = { rpc: [], failGrade: false, failRpc: new Set(opts.failRpc || []) };
  if (opts.loggedIn !== false) {
    const s = session();
    await ctx.addInitScript(([k, v]) => { try { if (!localStorage.getItem(k)) localStorage.setItem(k, v); localStorage.setItem("cm_vc_speak", "0"); if (!localStorage.getItem("hadro-pg-auth")) localStorage.setItem("hadro-pg-auth", v); } catch (e) {} }, ["sb-bzurzvcfxlpfhcnuksyd-auth-token", JSON.stringify(s)]);
  }
  // No push support: the first-login "turn on notifications" step would cover every screen in a test browser.
  if (opts.student) await ctx.addInitScript(() => { try { delete window.PushManager; if (!localStorage.getItem("cm_token")) { localStorage.setItem("cm_token", "test-token"); localStorage.setItem("cm_last_code", "122400100"); } } catch (e) {} });
  // First-run tours would cover the screens under test: mark them as already seen.
  if (opts.tours !== true) await ctx.addInitScript(() => { try { ["staff", "stu", "pg", "scan", "st_live", "st_reg", "st_students", "st_report", "st_tasks", "st_team", "st_log"].forEach(k => localStorage.setItem("cm_seen_" + k, "1")); } catch (e) {} });
  // Third-party hosts (fonts, Google) are unreachable in CI: answer them empty so pages do not stall.
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google\.com|apis\.google\.com|example\.com/, r => r.fulfill({ status: 200, contentType: "text/html", body: "" }));
  await ctx.route(SB + "/**", async route => {
    const req = route.request(), url = new URL(req.url()), p = url.pathname, method = req.method();
    const json = (body, status = 200, headers = {}) => route.fulfill({ status, contentType: "application/json", headers: Object.assign({ "access-control-allow-origin": "*", "access-control-expose-headers": "content-range" }, headers), body: JSON.stringify(body) });
    if (method === "OPTIONS") return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" } });
    if (p.startsWith("/auth/v1/")) {
      if (p.endsWith("/user")) return json(session().user);
      if (p.endsWith("/token")) return json(session());
      if (p.endsWith("/logout")) return route.fulfill({ status: 204, headers: { "access-control-allow-origin": "*" } });
      return json({});
    }
    if (p.startsWith("/rest/v1/rpc/")) {
      const name = p.slice("/rest/v1/rpc/".length); let args = {};
      try { args = JSON.parse(req.postData() || "{}"); } catch (e) {}
      calls.rpc.push({ name, args });
      if (calls.failRpc.has(name)) return json({ message: "service unavailable" }, 503);
      const r = rpcResult(db, name, args, calls);
      if (r && r.__error) return json({ message: r.__error }, 503);
      return json(r);
    }
    if (p.startsWith("/rest/v1/")) {
      const table = p.slice("/rest/v1/".length), rows = db[table];
      if (!rows) return json([]);
      if (method !== "GET" && method !== "HEAD") return json([]);
      let out = filterRows(rows, url.searchParams);
      const single = /vnd\.pgrst\.object/.test(req.headers()["accept"] || "");
      if (single) return json(out[0] || null);
      const rng = req.headers()["range"]; let from = 0;
      if (rng) { const m = /(\d+)-(\d+)/.exec(rng); if (m) { from = +m[1]; out = out.slice(from, +m[2] + 1); } }
      const lim = url.searchParams.get("limit"); if (lim) out = out.slice(0, +lim);
      return json(out, 200, { "content-range": `${from}-${from + out.length - 1}/${filterRows(rows, url.searchParams).length}` });
    }
    return json({});
  });
  return { db, calls };
}

module.exports = { install, ME, CID, C2, T1, T2, T3, T4, NAMES };
