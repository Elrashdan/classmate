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

// RPCs whose result shape matters for the pages under test. Unknown RPCs return null (the app guards these).
function rpcResult(db, name, args, calls) {
  switch (name) {
    case "staff_me": return { email: ME, name: "د. أحمد راشد", role: "lecturer", status: "active", must_change_pw: false, locale: "ar" };
    case "staff_gate": return null;
    case "course_profs": return {};
    case "course_bindings2": case "course_bindings": case "course_reset_requests": case "course_push_status":
    case "course_petitions": case "course_locked_students": case "course_upload_failures": case "staff_tickets": return [];
    case "course_appeals": return db.appeals;
    case "appeal_decide": {   // same outcome as the database function (its own rules are tested in tests/sql/appeal-parts.sql)
      const a = db.appeals.find(x => x.id === args.aid), s = db.submissions.find(x => x.task_id === a.task_id && x.student_code === a.student_code);
      if (args.p_accept) { s.parts = args.p_parts || null; s.grade = args.p_parts ? args.p_parts.reduce((n, v) => n + (v || 0), 0) : args.p_grade; a.new_grade = s.grade; }
      a.status = args.p_accept ? "accepted" : "rejected"; a.reply = args.p_reply; return null;
    }
    case "staff_feed": return { mine: [], notes: [], unread: 0 };
    case "grade_many": {
      if (calls.failGrade) return { __error: "network down" };
      const rows = args.rows || [];
      rows.forEach(r => {
        let s = db.submissions.find(x => x.task_id === args.tid && x.student_code === r.code);
        if (!s) { s = { task_id: args.tid, student_code: r.code, kind: null, url: null, note: "", submitted_at: null, late: false, version: 0, grade: null, bonus: 0, feedback: "", parts: null }; db.submissions.push(s); }
        if (r.parts) { s.parts = r.parts; s.grade = r.parts.reduce((a, b) => a + (b || 0), 0); } else s.grade = r.grade;
        s.bonus = r.bonus || 0; s.graded_by = ME; s.graded_at = new Date().toISOString();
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
    case "set_task_terms": { const t = db.tasks.find(x => x.id === args.tid); for (const g in t.terms.groups) Object.assign(t.terms.groups[g], args.p_groups[g]); return null; }
    case "task_reject": return (args.codes || []).length;
    default: return null;
  }
}

function filterRows(rows, params) {
  let out = rows;
  for (const [k, v] of params) {
    if (["select", "order", "limit", "offset", "on_conflict", "columns"].includes(k)) continue;
    const m = /^(eq|neq|in|is|gte|lte|gt|lt)\.(.*)$/.exec(v); if (!m) continue;
    const [, op, raw] = m;
    if (op === "eq") out = out.filter(r => String(r[k]) === raw);
    else if (op === "neq") out = out.filter(r => String(r[k]) !== raw);
    else if (op === "in") { const set = new Set(raw.replace(/^\(|\)$/g, "").split(",").map(s => s.replace(/^"|"$/g, ""))); out = out.filter(r => set.has(String(r[k]))); }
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
  const db = fixtures(), calls = { rpc: [], failGrade: false, failRpc: new Set(opts.failRpc || []) };
  if (opts.loggedIn !== false) {
    const s = session();
    await ctx.addInitScript(([k, v]) => { try { if (!localStorage.getItem(k)) localStorage.setItem(k, v); localStorage.setItem("cm_vc_speak", "0"); } catch (e) {} }, ["sb-bzurzvcfxlpfhcnuksyd-auth-token", JSON.stringify(s)]);
  }
  // First-run tours would cover the screens under test: mark them as already seen.
  if (opts.tours !== true) await ctx.addInitScript(() => { try { ["staff", "stu", "scan", "st_live", "st_reg", "st_students", "st_report", "st_tasks", "st_team", "st_log"].forEach(k => localStorage.setItem("cm_seen_" + k, "1")); } catch (e) {} });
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

module.exports = { install, ME, CID, T1, T2, T3, NAMES };
