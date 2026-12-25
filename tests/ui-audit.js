// Layout audit of the new look. Visits every screen of docs/ui-audit.md with seeded data, saves a screenshot of each
// and prints only the faults.
//   node tests/ui-audit.js [--batch 1,2,3] [--only id,id] [--size 360x800] [--text 130] [--dark] [--en] [--list]
// Screenshots and the full log go to $AUDIT_OUT (default /tmp/hadro-audit).
const fs = require("fs"), path = require("path");
const { boot, open, staffReady, studentReady, goTask, mock } = require("./support/harness");
const { check } = require("./support/layout");
const { CID, C2, ME, T1, T2, T3 } = mock;
const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i < 0 ? d : process.argv[i + 1] && !process.argv[i + 1].startsWith("--") ? process.argv[i + 1] : true; };
const [W, H] = arg("size", "360x800").split("x").map(Number), TEXT = +arg("text", 100), EN = !!arg("en", false), DARK = !!arg("dark", false), PHONE = W < 700;
const OUT = path.join(process.env.AUDIT_OUT || "/tmp/hadro-audit", `${W}x${H}${TEXT > 100 ? "-t" + TEXT : ""}${EN ? "-en" : ""}${DARK ? "-dark" : ""}`);

/* ---------- Getting to a screen ---------- */
const prefs = c => `try{${c ? `localStorage.setItem("cm_course","${CID}");` : ""}${EN ? 'localStorage.setItem("cm_lang","en");' : ""}${DARK ? 'localStorage.setItem("cm_theme","dark");' : ""}}catch(e){}`
  + `navigator.geolocation.getCurrentPosition=navigator.geolocation.watchPosition=ok=>{setTimeout(()=>ok({coords:{latitude:30,longitude:31,accuracy:5},timestamp:Date.now()}),20);return 1};`
  + (TEXT > 100 ? `addEventListener("DOMContentLoaded",()=>{const s=document.createElement("style");s.textContent="html:not(#q#q){-webkit-text-size-adjust:${TEXT}%!important;text-size-adjust:${TEXT}%!important}";document.head.append(s)});` : "");
const view = o => ({ viewport: { width: W, height: H }, isMobile: PHONE, ...o, init: prefs(o.course !== false) + (o.init || "") });
const LONGN = "عبدالرحمن محمد عبدالفتاح إبراهيم الشرقاوي";
const press = async (p, ...sels) => { for (const s of sels) { await p.locator(s).locator("visible=true").first().click({ timeout: 4000 }); await p.waitForTimeout(350); } };
const jump = (p, k) => p.evaluate(k => { const b = document.createElement("a"); b.dataset.sgo = k; document.querySelector(".app").append(b); b.click(); b.remove(); }, k);
const route = (p, st) => p.evaluate(st => { history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); }, st);

const stu = (o = {}) => async env => { const s = await open(env, "index.html?ui=new", view({ loggedIn: false, course: false, student: { longNames: true, ...o.student }, tweak: db => { db.student.student_home.name = LONGN; if (o.tweak) o.tweak(db.student); } })); await studentReady(s.page); if (o.tab) await stab(s.page, o.tab); if (o.go) await o.go(s.page); return s; };
const stab = async (p, tab) => { const it = () => p.locator(`.nu-nav [data-stab="${tab}"]:visible, .hxu-seg [data-stab="${tab}"]:visible`).first(); if (tab === "grades" && !await it().count()) await p.locator('.nu-nav [data-stab="tasks"]:visible').first().click(); await it().click(); await p.waitForSelector(`#hxu[data-tab="${tab}"]`); };
const ses = x => d => Object.assign(d.student_home.courses[0].session, x);
const code = r => ({ tweak: d => { d.student_check_in = r; }, go: async p => { await p.locator(".hxu-reg .codein").fill("482917"); await p.locator(".hxu-reg [data-ci]").click(); await p.waitForTimeout(700); } });
const none = d => { d.student_home.courses = []; d.student_tasks.tasks = []; d.student_timetable = []; d.student_notifications = { unread: 0, push: 1, items: [] }; };

const today = new Date().getDay();
const tt = db => { db.tt = { cohorts: [], tt: { id: "tt1", days: [0, 1, 2, 3, 4, 5, 6], periods: [{ from: "00:00", to: "23:59" }, { from: "09:00", to: "11:00" }] }, slots: [
  { id: "s1", day: today, p_from: 1, p_to: 1, title: db.courses[0].name, course_id: CID, room: "مرسم 4", team: [{ g: "أ", room: "مرسم 4", staff: [{ e: ME }] }] }, { id: "s2", day: (today + 1) % 7, p_from: 2, p_to: 2, title: "تاريخ الأثاث", course_id: C2, room: "مدرج 2", team: [{ g: null, staff: [{ e: ME }] }] }] }; };
const seed = db => { tt(db); const [a, b] = db.enrollments; db.attendance = db.attendance.filter(r => r.student_code !== a.student_code && !(r.student_code === b.student_code && r.session_id !== db.sessions[0].id));
  (db.students || []).slice(0, 1).forEach(x => { x.name = LONGN; }); db.enrollments.slice(0, 1).forEach(e => { if (e.student) e.student.name = LONGN; if (e.students) e.students.name = LONGN; }); };
const running = db => { const now = Date.now(), at = d => new Date(now + d).toISOString(), id = "44444444-4444-4444-8444-444444444444";
  db.sessions.push({ id, course_id: CID, n: 4, grp: null, allow_makeup: false, radius: 80, lat: 30, lng: 31, kind: "hall", started_at: at(-6e5), ends_at: at(3e5), closed_at: null, ended: false, started_by: ME });
  [0, 1, 2, 3, 4, 5, 6].forEach(i => db.attendance.push({ session_id: id, student_code: String(122400100 + i), status: i > 4 ? "pending" : "present", makeup: false, reason: i > 4 ? "بعيد عن القاعة 140 مترًا" : "", dist: 10, acc: 5, at: at(-5e5 + i * 3e4) })); };
const stf = (o = {}) => async env => { const s = await open(env, "staff.html?ui=new", view({ longNames: true, requests: !o.empty, feed: true, noCourses: o.noCourses, tweak: db => { if (!o.noCourses) seed(db); db.me = { role: o.role || "lecturer" }; if (o.role === "admin") db.feed.admin = { requests: 1, tickets: 1 }; if (o.tweak) o.tweak(db); } })); await staffReady(s.page);
  if (o.jump) await jump(s.page, o.jump); if (o.tab) await route(s.page, { v: "course", t: o.tab, sv: "courses" }); if (o.jump || o.tab) await s.page.waitForTimeout(500); if (o.go) await o.go(s.page); return s; };
const task = (id, go) => stf({ go: async p => { await goTask(p, id); if (go) await go(p); } });
const page = (f, sel, o = {}) => async env => { const s = await open(env, f + "?ui=new", view({ course: false, loggedIn: o.loggedIn, tweak: o.tweak, student: o.student })); await s.page.waitForSelector(sel); for (let i = 0; i < 6 && await s.page.locator(".hd-intro:visible").count(); i++) { await s.page.keyboard.press("Escape"); await s.page.waitForTimeout(250); } if (o.go) await o.go(s.page); return s; };
const noStudents = db => { db.enrollments = []; db.attendance = []; db.sessions = []; db.tasks = []; db.submissions = []; };

/* ---------- Every screen: [id, batch, where it is, how to open it] ---------- */
const SCREENS = [
  ["s-home", 1, "طالب • الرئيسية: محاضرة مفتوحة", stu()],
  ["s-home-idle", 1, "طالب • الرئيسية: لا محاضرة الآن", stu({ student: { live: false } })],
  ["s-home-done", 1, "طالب • الرئيسية: سُجّل حضوره", stu({ tweak: ses({ mine: { status: "present", at: new Date().toISOString(), via: "qr" } }) })],
  ["s-home-wait", 1, "طالب • الرئيسية: ينتظر الموافقة", stu({ tweak: ses({ mine: { status: "pending", at: new Date().toISOString(), reason: "بعيد" } }) })],
  ["s-home-warn", 1, "طالب • الرئيسية: إنذار لم يُقرأ", stu({ tweak: d => Object.assign(d.student_home.courses[1], { seen: 0, level: 1, absences: 2 }) })],
  ["s-home-empty", 1, "طالب • الرئيسية: لا مواد", stu({ tweak: none })],
  ["s-abs", 1, "طالب • الغياب", stu({ tab: "abs" })],
  ["s-abs-empty", 1, "طالب • الغياب: فارغ", stu({ tab: "abs", tweak: none })],
  ["s-tasks", 1, "طالب • التكليفات", stu({ tab: "tasks" })],
  ["s-tasks-mix", 1, "طالب • التكليفات: مرفوض وفائت وطلبات", stu({ tab: "tasks", tweak: d => { const t = d.student_tasks.tasks; t[0].mine = { ...t[2].mine, graded: false, grade: null, rejected: true, rejected_at: new Date().toISOString(), reject_reason: "الملف لا يفتح، أعد رفعه بصيغة PDF" }; Object.assign(t[1], { due_at: new Date(Date.now() - 864e5).toISOString(), open: false, late: "refuse" }); } })],
  ["s-tasks-empty", 1, "طالب • التكليفات: فارغ", stu({ tab: "tasks", tweak: none })],
  ["s-grades", 1, "طالب • الدرجات", stu({ tab: "grades" })],
  ["s-grades-empty", 1, "طالب • الدرجات: فارغ", stu({ tab: "grades", tweak: none })],
  ["s-tt", 1, "طالب • الجدول", stu({ tab: "tt" })],
  ["s-tt-empty", 1, "طالب • الجدول: غير منشور", stu({ tab: "tt", tweak: none })],
  ["s-submit", 1, "طالب • نافذة تسليم تكليف", stu({ tab: "tasks", go: p => press(p, `[data-task="${T1}"]`) })],
  ["s-task-marked", 1, "طالب • نافذة تكليف مُصحَّح", stu({ tab: "tasks", go: p => press(p, `[data-task="${T3}"]`) })],
  ["s-appeal", 1, "طالب • نموذج التظلم", stu({ tab: "grades", tweak: d => { d.student_appeal_windows = { [T3]: { open: true, until: new Date(Date.now() + 864e5).toISOString() } }; }, go: p => press(p, "[data-ap]") })],
  ["s-petition", 1, "طالب • نموذج الالتماس", stu({ tab: "tasks", tweak: d => Object.assign(d.student_tasks.tasks[1], { due_at: new Date(Date.now() - 864e5).toISOString(), open: false, late: "refuse" }), go: p => press(p, `[data-pt="${T2}"]`) })],
  ["s-qr", 1, "طالب • بطاقة الحضور QR", stu({ student: { live: false }, go: p => press(p, "[data-qrcard]") })],
  ["s-scan", 1, "طالب • الكاميرا", stu({ go: p => press(p, ".hxu-reg [data-qrscan]") })],
  ["s-res-ok", 1, "طالب • نتيجة: تم التسجيل", stu(code({ result: "present", tries_left: 5, dist: 10 }))],
  ["s-res-pending", 1, "طالب • نتيجة: ينتظر المحاضر", stu(code({ result: "pending", reason: "far", tries_left: 4, dist: 140, acc: 60 }))],
  ["s-res-no", 1, "طالب • نتيجة: كود خاطئ", stu(code({ result: "rejected", reason: "wrong_code", tries_left: 4 }))],
  ["s-notif", 1, "طالب • الإشعارات", stu({ go: p => press(p, '[data-open="notif"]') })],
  ["s-notif-empty", 1, "طالب • الإشعارات: فارغ", stu({ tweak: none, go: p => press(p, '[data-open="notif"]') })],
  ["s-acct", 1, "طالب • قائمة الحساب", stu({ go: p => press(p, '[data-open="acct"]') })],
  ["s-set", 1, "طالب • الإعدادات", stu({ go: p => press(p, '[data-open="acct"]', '[data-pop="acct"] [data-open="set"]') })],
  ["s-pw", 1, "طالب • تغيير كلمة السر", stu({ go: p => press(p, '[data-open="acct"]', '[data-pop="acct"] [data-open="set"]', '[data-pop="set"] [data-open="pw"]') })],

  ["l-home", 2, "محاضر • الرئيسية", stf()],
  ["l-home-ta", 2, "معيد • الرئيسية", stf({ role: "assistant" })],
  ["l-home-empty", 2, "محاضر • الرئيسية: لا مواد", stf({ noCourses: true, empty: true })],
  ["l-tasks", 2, "محاضر • التكليفات", stf({ jump: "tasks" })],
  ["l-courses", 2, "محاضر • المواد", stf({ jump: "courses" })],
  ["l-courses-empty", 2, "محاضر • المواد: فارغ", stf({ jump: "courses", noCourses: true, empty: true })],
  ["l-tt", 2, "محاضر • الجدول", stf({ jump: "tt" })],
  ["l-warn", 2, "محاضر • الإنذارات", stf({ jump: "warnings" })],
  ["l-warn-stu", 2, "محاضر • نافذة إنذار طالب", stf({ jump: "warnings", go: p => press(p, ".hxs-w [data-p]") })],
  ["l-warn-lv", 2, "محاضر • نافذة الطلبة حسب الحالة", stf({ jump: "warnings", go: p => press(p, '.hxs-kp[data-card="all"]') })],
  ["l-warn-avg", 2, "محاضر • نافذة متوسط الحضور", stf({ jump: "warnings", go: p => press(p, '.hxs-kp[data-card="avg"]') })],
  ["l-report", 2, "محاضر • تقرير المادة", stf({ jump: "warnings", go: async p => { await press(p, "[data-report]"); const c = p.locator(`dialog[open] [data-cid="${CID}"]`); if (await c.count()) await c.first().click(); await p.waitForSelector("#reportPanel .hxs-rep"); } })],
  ["l-reqs", 2, "محاضر • الطلبات: تظلمات", stf({ jump: "requests" })],
  ["l-reqs-pt", 2, "محاضر • الطلبات: التماسات", stf({ jump: "requests", go: p => press(p, '.hxr [data-tab="pt"]') })],
  ["l-reqs-empty", 2, "محاضر • الطلبات: فارغة", stf({ jump: "requests", empty: true })],
  ["l-newc", 2, "محاضر • مادة جديدة", stf({ jump: "newc" })],
  ["l-live-start", 2, "محاضر • بدء محاضرة", stf({ jump: "live" })],
  ["l-live", 2, "محاضر • محاضرة جارية", stf({ tweak: running, jump: "live" })],
  ["l-proj", 2, "محاضر • البروجكتور", stf({ tweak: running, jump: "live", go: p => press(p, "[data-proj]") })],
  ["l-over", 2, "مادة • نظرة عامة", stf({ tab: "over" })],
  ["l-students", 2, "مادة • الطلاب", stf({ tab: "students" })],
  ["l-students-empty", 2, "مادة • الطلاب: فارغ", stf({ tab: "students", tweak: noStudents })],
  ["l-student", 2, "مادة • نافذة طالب", stf({ tab: "students", go: p => press(p, "#hxp .hxp-r") })],
  ["l-ctasks", 2, "مادة • التكليفات", stf({ tab: "tasks" })],
  ["l-ctasks-empty", 2, "مادة • التكليفات: فارغ", stf({ tab: "tasks", tweak: noStudents })],
  ["l-tools", 2, "مادة • الكشوف والأدوات", stf({ tab: "tasks", go: p => press(p, ".pg:not([data-kept]) #tkTools") })],
  ["l-reg", 2, "مادة • سجل المحاضرات", stf({ tab: "reg" })],
  ["l-lecture", 2, "مادة • نافذة محاضرة", stf({ tab: "reg", go: p => press(p, PHONE ? "#hxr .hxl-log [data-sheet]" : "#hxr thead [data-lec]") })],
  ["l-lecs", 2, "مادة • إدارة المحاضرات", stf({ tab: "reg", go: p => press(p, "[data-lecs]") })],
  ["l-team", 2, "مادة • الفريق", stf({ tab: "team" })],
  ["l-form", 2, "محاضر • تكليف جديد", stf({ jump: "tasks", go: async p => { await p.waitForSelector(".hxt-row"); await p.evaluate(() => document.querySelector('[data-sgo="new"]').click()); await p.waitForSelector(".hxf:not([data-wait]) [data-k=title]"); } })],
  ["l-task", 2, "محاضر • صفحة تكليف", task(T3)],
  ["l-viewer", 2, "محاضر • رصد الدرجات", task(T3, p => press(p, "#tkGrader"))],
  ["l-voice", 2, "محاضر • الرصد بالصوت", task(T3, p => press(p, "#tkVoice"))],
  ["l-sheet", 2, "محاضر • كشف الدرجات", stf({ jump: "tasks", go: p => press(p, "[data-gsheet]") })],
  ["l-notif", 2, "محاضر • الإشعارات", stf({ go: p => press(p, "#bellBtn") })],
  ["l-acct", 2, "محاضر • قائمة الحساب", stf({ go: p => press(p, '[data-open="acct"]') })],

  ["a-home", 3, "مسؤول • الرئيسية", stf({ role: "admin" })],
  ...Object.entries({ requests: "الطلبات", inbox: "الرسائل", staff: "الحسابات", courses: "المواد", report: "الإنذارات", log: "السجل", research: "البحث العلمي" }).map(([k, t]) => ["a-" + k, 3, "مسؤول • القسم: " + t, stf({ role: "admin", jump: "admin", go: p => press(p, `[data-at="${k}"]`) })]),
  ["a-set", 3, "الإعدادات (هيئة التدريس)", stf({ go: async p => { await p.evaluate(() => document.querySelector("#goProf").click()); await p.waitForSelector("#hxac"); } })],
  ["g-choose", 3, "الدخول • من أنت؟", page("index.html", "#hxin", { loggedIn: false })],
  ["g-login", 3, "الدخول • طالب", page("index.html", "#hxin", { loggedIn: false, go: p => press(p, "#chUg") })],
  ["g-reg", 3, "الدخول • تسجيل طالب", page("index.html", "#hxin", { loggedIn: false, go: p => press(p, "#chUg", "#tReg") })],
  ["g-reset", 3, "الدخول • نسيت كلمة السر", page("index.html", "#hxin", { loggedIn: false, go: p => press(p, "#chUg", "#rsOpen") })],
  ["g-finger", 3, "الدخول • تفعيل البصمة", page("index.html", "#sgate .hxin", { student: { live: false }, loggedIn: false, tweak: db => { db.student.student_passkey_count = 0; } })],
  ["g-staff", 3, "الدخول • هيئة التدريس", page("staff.html", "#hxin", { loggedIn: false })],
  ["g-pg", 3, "الدخول • دراسات عليا", page("pg.html", "#hxin", { loggedIn: false })],
  ["p-reg", 3, "دراسات عليا • التسجيل", page("pg.html", "#hxpg")],
  ["p-mine", 3, "دراسات عليا • موادي", page("pg.html", "#hxpg", { go: p => press(p, '.nu-nav [data-pgt="mine"]') })],
  ["p-law", 3, "دراسات عليا • اللائحة", page("pg.html", "#hxpg", { go: p => press(p, '.nu-nav [data-pgt="law"]') })],
  ...["offer", "students", "limits", "sheets"].map(k => ["o-" + k, 3, `مكتب الدراسات العليا • ${{ offer: "المطروح", students: "الطلاب", limits: "الحدود", sheets: "الكشوف" }[k]}`, page("pg-admin.html", "#hxpg", { go: k === "offer" ? null : p => press(p, `.nu-nav [data-pgt="${k}"]`) })])
];

/* ---------- Finding faults (runs in the page) ---------- */
const faults = ({ phone }) => {
  const out = new Set(), cs = getComputedStyle, V = { checkVisibilityCSS: true, checkOpacity: true }, R = e => e.getBoundingClientRect(), ok = e => e.checkVisibility(V) && R(e).width > 1 && R(e).height > 1;
  const nm = e => (e.id ? "#" + e.id : typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : e.tagName.toLowerCase()), say = e => "«" + (e.getAttribute("aria-label") || e.textContent || "").replace(/\s+/g, " ").trim().slice(0, 28) + "»";
  const dlg = [...document.querySelectorAll("dialog[open]")].pop(), layer = dlg || [...document.querySelectorAll('.sht.on, .pop[data-pop], .hd-layer:not([hidden]), .ov:not([hidden]), #stScan:not([hidden]), #qrOv:not([hidden])')].filter(ok).pop(), root = layer || document.body, W = innerWidth;
  const strip = e => { for (let q = e.parentElement; q && q !== document.body; q = q.parentElement) if (/auto|scroll/.test(cs(q).overflowX) && q.scrollWidth > q.clientWidth + 1) return true; return false; };
  const all = [...root.querySelectorAll("*")].filter(e => !e.closest("svg *,script,style,option") && ok(e));
  if (document.documentElement.scrollWidth > W + 1) out.add(`page wider than the screen by ${document.documentElement.scrollWidth - W}`);
  const CTL = "button,a[href],[role=button],[role=tab],select,summary,input:not([type=hidden]),textarea", ctl = all.filter(e => e.matches(CTL) && !e.closest("[aria-hidden=true]"));
  // Off the screen
  for (const e of all) { const r = R(e); if ((r.left < -2 || r.right > W + 2) && !strip(e) && (e.matches(CTL) || !e.children.length && e.textContent.trim())) out.add(`off screen ${nm(e)} ${say(e)}`); }
  // Touch targets: the box, or the area that really answers around it
  if (phone) for (const e of ctl) { const lb = e.closest("label"), b = /checkbox|radio|file/.test(e.type) && lb ? lb : e, r = R(b); if (r.width >= 43.5 && r.height >= 43.5) continue; if (cs(e).display === "inline" && e.closest("p")) continue;
    e.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" }); const q = R(b), x = q.x + q.width / 2, y = q.y + q.height / 2, hit = (a, c) => { const h = document.elementFromPoint(a, c); return h && (b === h || b.contains(h)); };
    const w = q.width >= 43.5 || hit(x - 21, y) && hit(x + 21, y), h = q.height >= 43.5 || hit(x, y - 21) && hit(x, y + 21); if (!w || !h) out.add(`touch ${Math.round(q.width)}x${Math.round(q.height)} ${nm(e)} ${say(e)}`); }
  // Controls on top of one another
  const lane = e => { for (let q = e; q && q !== root; q = q.parentElement) if (/fixed|sticky/.test(cs(q).position) || q !== e && /auto|scroll/.test(cs(q).overflowY) || q.matches(".nu-nav")) return q; return null; };
  for (let i = 0; i < ctl.length; i++) for (let j = i + 1; j < ctl.length; j++) { const a = ctl[i], b = ctl[j]; if (a.contains(b) || b.contains(a) || lane(a) !== lane(b) || strip(a) || strip(b)) continue; const p = R(a), q = R(b), w = Math.min(p.right, q.right) - Math.max(p.left, q.left), h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (w > 3 && h > 3 && !(a.closest(".otp,.codein,label") && b.closest(".otp,.codein,label"))) out.add(`overlap ${nm(a)} ${say(a)} on ${nm(b)} ${say(b)}`); }
  // Siblings of one kind: same gaps, same edges, same height in a row, no orphan in the last row
  const kind = e => e.tagName + "." + (typeof e.className === "string" ? e.className.trim().split(/\s+/).filter(c => !/^(on|act|new|now|w|pri|no|ok)$/.test(c))[0] || "" : "");
  for (const g of all) { if (g.closest(".nu-list")) continue; const kids = [...g.children].filter(k => ok(k) && !/absolute|fixed/.test(cs(k).position) && !/^(inline|contents)$/.test(cs(k).display)); if (kids.length < 2) continue;
    const by = {}; kids.forEach((k, i) => (by[kind(k)] = by[kind(k)] || []).push(i));
    for (const ix of Object.values(by)) { if (ix.length < 2) continue; const run = ix.filter((v, i) => i === 0 || v === ix[i - 1] + 1).map(i => kids[i]); if (run.length < 2) continue; const rs = run.map(R), rows = []; rs.forEach((r, i) => { const l = rows[rows.length - 1]; if (l && Math.abs(l.top - r.top) < Math.min(l.h, r.height) * .6) { l.i.push(i); l.bot = Math.max(l.bot, r.bottom); } else rows.push({ top: r.top, h: r.height, bot: r.bottom, i: [i] }); });
      const block = run.every(k => !/^(P|SPAN|B|SMALL|I|H\d|EM|STRONG|TR|TD|TH|OPTION|PATH)$/.test(k.tagName)); if (!block) continue;
      const gaps = rows.slice(1).map((r, i) => Math.round(r.top - rows[i].bot)); if (gaps.length > 1 && Math.max(...gaps) - Math.min(...gaps) > 2) out.add(`gaps ${[...new Set(gaps)].join("/")} in ${nm(g)} > ${nm(run[0])}`);
      const cols = Math.max(...rows.map(r => r.i.length)); if (cols === 1) { const L = rs.map(r => Math.round(r.left)), E = rs.map(r => Math.round(r.right)); if (Math.max(...L) - Math.min(...L) > 2 && Math.max(...E) - Math.min(...E) > 2 || rs.some(r => r.width > 200) && (Math.max(...L) - Math.min(...L) > 2 || Math.max(...E) - Math.min(...E) > 2)) out.add(`uneven edges in ${nm(g)} > ${nm(run[0])}`); }
      for (const r of rows) if (r.i.length > 1) { const q = r.i.map(i => rs[i]), hs = q.map(x => x.height), xs = q.slice().sort((a, b) => a.left - b.left), hg = xs.slice(1).map((x, i) => Math.round(x.left - xs[i].right)); if (Math.max(...hs) - Math.min(...hs) > 2 && run[0].matches("button,a,.nu-b,article,li,section")) out.add(`uneven heights ${hs.map(Math.round).join("/")} in ${nm(g)} > ${nm(run[0])}`); if (hg.length > 1 && Math.max(...hg) - Math.min(...hg) > 2 && !/space/.test(cs(g).justifyContent)) out.add(`gaps across ${hg.join("/")} in ${nm(g)} > ${nm(run[0])}`); }
      if (cols > 1 && rows.length > 1 && run[0].matches("button,a,.nu-b")) { const last = rows[rows.length - 1], sum = r => r.i.reduce((a, i) => a + rs[i].width, 0); if (last.i.length < cols && sum(last) < sum(rows[0]) * .8 && !strip(run[0])) out.add(`orphan in ${nm(g)} ${say(run[last.i[0]])}`); } } }
  // A filled bar or badge touching the edge of its frame
  for (const e of all) { const p = e.parentElement; if (!p || !p.matches("article,section,.nu-card,[class*=card]")) continue; if (!e.textContent.trim()) continue; const c = cs(p), t = document.createRange(); t.selectNodeContents(e); const r = t.getBoundingClientRect(), q = R(p); if (parseFloat(c.borderTopWidth) + (c.backgroundColor === "rgba(0, 0, 0, 0)" ? 0 : 1) && r.width && (r.left - q.left < 6 || q.right - r.right < 6) && r.width < q.width + 1 && !strip(e)) out.add(`text touches frame ${nm(p)} > ${nm(e)}`); }
  return [...out];
};
// At the end of the scroll nothing may stay under the bottom bar or its centre button.
const hidden = () => {
  const V = { checkVisibilityCSS: true, checkOpacity: true }, R = e => e.getBoundingClientRect(), out = new Set(); if (document.querySelector("dialog[open]")) return [];
  const H = innerHeight, bars = [...document.querySelectorAll("body *")].filter(e => { const c = getComputedStyle(e); return /fixed|sticky/.test(c.position) && c.pointerEvents !== "none" && e.checkVisibility(V) && R(e).bottom > H - 40 && R(e).height < H * .4 && R(e).top > H * .5; }), box = bars.flatMap(b => [b, ...b.querySelectorAll("button,a")]);
  const main = document.querySelector("#hdMain,main"); if (!main || !box.length) return [];
  for (const e of main.querySelectorAll("button,a,input,p,b,small,span,h2,h3,li")) { if (!e.checkVisibility(V) || bars.some(b => b.contains(e)) || e.children.length && !e.matches("button,a")) continue; const r = R(e); if (!r.width || !e.textContent.trim() && !e.matches("button,input")) continue; if (box.some(b => { const q = R(b); return Math.min(q.right, r.right) - Math.max(q.left, r.left) > 3 && Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top) > 3; })) out.add(`under the bottom bar: «${(e.textContent || e.id).trim().slice(0, 28)}»`); }
  return [...out];
};
const head = () => { const h = [...document.querySelectorAll(".nu-top,header")].filter(e => e.checkVisibility() && e.getBoundingClientRect().top < 5 && e.getBoundingClientRect().width > innerWidth * .8)[0]; return h ? Math.round(h.getBoundingClientRect().height) : 0; };
const toEnd = async p => { await p.evaluate(() => { document.scrollingElement.scrollTop = 1e6; document.querySelectorAll("#hdMain,main").forEach(m => { m.scrollTop = 1e6; }); }); await p.waitForTimeout(120); };

(async () => {
  const b = arg("batch", null), o = arg("only", null), list = SCREENS.filter(s => (!b || b.split(",").includes(String(s[1]))) && (!o || o.split(",").includes(s[0])));
  if (arg("list", false)) return console.log(list.map(s => `- \`${s[0]}\` ${s[2]}`).join("\n"));
  fs.mkdirSync(OUT, { recursive: true }); const env = await boot(), log = {}, heads = {}; let next = 0;
  const one = async ([id, , , go]) => { let s; const f = []; try {
    s = await go(env); const p = s.page; await p.waitForTimeout(700); heads[id] = await p.evaluate(head);
    await p.screenshot({ path: path.join(OUT, id + ".png") });
    const within = await p.evaluate(() => document.querySelector("dialog[open]") ? "dialog[open]" : [...document.querySelectorAll(".sht.on")].some(e => e.checkVisibility()) ? ".sht.on" : "body");
    f.push(...await p.evaluate(check, { within, skip: ".nu-nav,.hxc-b" }), ...await p.evaluate(faults, { phone: PHONE }));
    if (within === "body") { await toEnd(p); f.push(...await p.evaluate(hidden)); await p.screenshot({ path: path.join(OUT, id + "-end.png") }); }
    else if (await p.evaluate(w => { const e = [...document.querySelectorAll(w)].filter(x => x.checkVisibility()).pop(), long = e && e.scrollHeight > e.clientHeight + 8; if (long) e.scrollTop = 1e6; return long; }, within)) { await p.waitForTimeout(150); await p.screenshot({ path: path.join(OUT, id + "-end.png") }); }
    f.push(...s.errors); } catch (e) { f.push("NOT REACHED: " + e.message.split("\n")[0].slice(0, 160)); if (s) await s.page.screenshot({ path: path.join(OUT, id + ".png") }).catch(() => {}); } finally { if (s) await s.close(); } log[id] = [...new Set(f)]; };
  await Promise.all([0, 1, 2].map(async () => { while (next < list.length) await one(list[next++]); }));
  await env.close(); fs.writeFileSync(path.join(OUT, `log-${b || o || "all"}.json`), JSON.stringify({ log, heads }, null, 1));
  // A fault that repeats on several screens is one line: it is a shared cause.
  const hh = {}; for (const [id, h] of Object.entries(heads)) if (h) (hh[h] = hh[h] || []).push(id); console.log("header heights: " + Object.entries(hh).map(([h, l]) => `${h}px ${l.length > 3 ? "x" + l.length : l}`).join(" • "));
  const by = {}; for (const [id, l] of Object.entries(log)) for (const x of l) (by[x] = by[x] || []).push(id);
  const n = Object.values(log).filter(l => l.length).length; console.log(`${W}x${H} text ${TEXT}%: ${list.length} screens, ${n} with faults, ${Object.keys(by).length} different`);
  for (const [x, ids] of Object.entries(by).sort((a, c) => c[1].length - a[1].length)) console.log(`${ids.length > 4 ? ids.length + " screens" : ids.join(",")} | ${x}`);
})();
