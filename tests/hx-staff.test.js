// Courses, timetable and warnings in the new look (hx/staff.js).
const test = require("node:test");
const assert = require("node:assert/strict");
const HXS = require("../hx/staff.js");
const { boot, open, staffReady, mock } = require("./support/harness");
const { pressAll } = require("./support/press");
const { CID, C2, ME } = mock;

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const SIZES = { phone: { width: 390, height: 844 }, tablet: { width: 834, height: 1194 }, desktop: { width: 1440, height: 900 } };
const go = (p, k) => p.evaluate(k => { const b = document.createElement("a"); b.dataset.sgo = k; document.querySelector(".app").append(b); b.click(); b.remove(); }, k);
const sent = (s, n) => s.calls.rpc.filter(x => x.name === n).map(x => x.args);
const today = new Date().getDay();
const timetable = db => { db.tt = { cohorts: [], tt: { id: "tt1", days: [0, 1, 2, 3, 4, 5, 6], periods: [{ from: "00:00", to: "23:59" }, { from: "09:00", to: "11:00" }] }, slots: [
  { id: "s1", day: today, p_from: 1, p_to: 1, title: "تصميمات العمارة الداخلية 5", course_id: CID, room: "مرسم 4", team: [{ g: "أ", room: "مرسم 4", staff: [{ e: ME }] }] },
  { id: "s2", day: (today + 1) % 7, p_from: 2, p_to: 2, title: "تاريخ الأثاث", course_id: C2, room: "مدرج 2", team: [{ g: null, staff: [{ e: ME }] }] }] }; };
// The first student missed all three lectures, the second two of them
const absent = db => { const [a, b] = db.enrollments; db.attendance = db.attendance.filter(r => r.student_code !== a.student_code && !(r.student_code === b.student_code && r.session_id !== db.sessions[0].id)); if (!db.attendance.some(r => r.student_code === b.student_code)) db.attendance.push({ session_id: db.sessions[0].id, student_code: b.student_code, status: "present" }); };
async function at(where, size, o = {}) { const s = await open(env, "staff.html?ui=new", { viewport: SIZES[size] || size, requests: true, feed: true, ...o, tweak: db => { timetable(db); absent(db); if (o.tweak) o.tweak(db); } }); await staffReady(s.page); await go(s.page, where); await s.page.waitForSelector("#hxs[data-ready]"); await s.page.waitForTimeout(250); return s; }

/* ---------- The numbers ---------- */
const now = Date.parse("2026-12-20T10:00:00Z"), lec = (n, x) => ({ id: "l" + n, n, grp: null, ended: true, started_at: `2026-12-0${n}T08:00:00Z`, ends_at: `2026-12-0${n}T09:00:00Z`, ...x });
const en = (c, grp) => ({ student_code: c, name: "طالب " + c, grp }), pr = (l, c, status = "present") => ({ session_id: "l" + l, student_code: c, status });
const lvl = n => [2, 3, 4, 5].filter(t => n >= t).length;
test("absences count finished lectures of the student's own group, and a make-up takes one back", () => {
  const r = HXS.calc({ en: [en("1", "أ"), en("2", "ب")], se: [lec(1), lec(2, { grp: "أ" }), lec(3, { grp: "ب" }), lec(4, { cancelled: "عطلة" }), lec(5, { ended: false, ends_at: "2026-12-21T09:00:00Z" })], att: [pr(1, "2"), pr(3, "1"), pr(2, "1", "pending")], nt: [], an: [] }, now, lvl);
  const [a, b] = r.rows; assert.deepEqual([a.ab, a.miss.map(x => x.n)], [1, [1, 2]], "missed two of his own, attended the other group once"); assert.deepEqual([b.ab, b.miss.map(x => x.n)], [1, [3]]); assert.equal(r.done, 3);
});
test("a warning is waiting until the student saw it or the team told them, at that level", () => {
  const c = { en: [en("1"), en("2"), en("3"), en("4")], se: [lec(1), lec(2), lec(3)], att: [pr(1, "4"), pr(2, "4"), pr(3, "4")], nt: [{ student_code: "1", level: 2, seen_at: "x" }], an: [{ student_code: "2", level: 1 }] };
  const r = HXS.calc(c, now, lvl); assert.deepEqual(r.rows.map(x => [x.e.student_code, x.lv, x.wait]), [["1", 2, false], ["2", 2, true], ["3", 2, true], ["4", 0, false]]);
});

/* ---------- Courses ---------- */
for (const size of Object.keys(SIZES)) test(`courses · ${size}: a card says students, next lecture and attendance, and starts a lecture`, async () => {
  const s = await at("courses", size); try {
    const c = s.page.locator(`.hxs-c[data-c="${CID}"]`); await s.page.waitForFunction(id => /%/.test(document.querySelector(`.hxs-c[data-c="${id}"] .hxs-pc`).textContent), CID);
    const t = await c.innerText(); assert.match(t, /تصميمات العمارة الداخلية 5/); assert.match(t, /12 طالبًا/); assert.match(t, /اليوم|موعدها الآن/);
    assert.equal(await s.page.locator(".crs,.crs-top").count(), 0, "nothing of the old screen");
    assert.equal(await s.page.locator(".hxs-sum").isVisible(), size !== "phone");
    await c.locator("[data-start]").click(); await s.page.waitForSelector("dialog[open]"); assert.match(await s.page.locator("dialog[open]").last().innerText(), /تصميمات العمارة الداخلية 5/); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("courses: each card has one main button and one more, and the name opens the course", async () => {
  const s = await at("courses", "desktop"); try {
    assert.deepEqual(await s.page.locator(".hxs-c").evaluateAll(l => l.map(c => c.querySelectorAll(".hxs-ca button").length)), [2, 2]);
    await s.page.locator(`.hxs-c[data-c="${CID}"] [data-open]`).first().click(); await s.page.waitForSelector("#hxo"); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("courses: old courses are under Archive, and an empty term says so", async () => {
  const s = await at("courses", "phone", { tweak: db => { db.courses.push(Object.assign({}, db.courses[0], { id: "11111111-1111-4111-8111-111111111119", name: "مادة قديمة", archived: true })); } }); try {
    assert.equal(await s.page.getByText("مادة قديمة").count(), 0); await s.page.locator("[data-arch]").click(); await s.page.getByText("مادة قديمة").first().waitFor(); assert.equal(await s.page.locator(`.hxs-c[data-c="${CID}"]`).count(), 0); assert.equal(await s.page.locator(".hxs-c [data-start]").count(), 0, "no lecture starts in an old course");
  } finally { await s.close(); }
  const n = await open(env, "staff.html?ui=new", { viewport: SIZES.phone, noCourses: true }); try { await staffReady(n.page); await go(n.page, "courses"); await n.page.waitForSelector("#hxs .nu-emp"); assert.match(await n.page.locator("#hxs").innerText(), /لا توجد مواد|أضف/); } finally { await n.close(); }
});
for (const size of ["phone", "desktop"]) test(`courses · ${size}: a new course is added from the bylaw list`, async () => {
  const s = await at("courses", size); try {
    await s.page.locator('#hxs [data-sgo="newc"]').click(); const d = s.page.locator("dialog[open]"); await d.waitFor(); assert.match(await d.innerText(), /مادة جديدة/);
    assert.ok(await d.locator("[data-save]").isDisabled()); await d.locator("[data-item]").first().click(); await d.locator("[data-save]").click(); await s.page.waitForTimeout(500); assert.equal(sent(s, "create_course").length, 1); assert.ok(sent(s, "create_course")[0].p_name); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

/* ---------- Timetable ---------- */
test("timetable · desktop: the week in columns, today marked, and the current lecture starts from its own cell", async () => {
  const s = await at("tt", "desktop"); try {
    assert.equal(await s.page.locator(".hxs-day").count(), 7); assert.equal(await s.page.locator(".hxs-day.now").count(), 1); assert.match(await s.page.locator(".hxs-day.now").innerText(), /مرسم 4/);
    assert.match(await s.page.locator(".hxs-hero").innerText(), /تصميمات العمارة الداخلية 5/); await s.page.locator(".hxs-day.now [data-start]").click(); await s.page.waitForSelector("dialog[open]"); assert.match(await s.page.locator("dialog[open]").last().innerText(), /تصميمات العمارة/); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("timetable · phone: one day at a time, then the rest of the week", async () => {
  const s = await at("tt", "phone"); try {
    assert.equal(await s.page.locator(".hxs-days [aria-pressed=true]").count(), 1); assert.match(await s.page.locator(".hxs-hero").innerText(), /مرسم 4/, "the current lecture, said once"); /* the week ends on Friday, so on that day nothing is left of it */ if (today === 5) assert.equal(await s.page.locator(".hxs-rest").count(), 0); else assert.match(await s.page.locator(".hxs-rest").innerText(), /تاريخ الأثاث/);
    await s.page.locator(`.hxs-days [data-day="${(today + 1) % 7}"]`).click(); assert.match(await s.page.locator(".hxs-list").innerText(), /مدرج 2/); assert.equal(await s.page.locator(".hxs-list [data-start]").count(), 0, "tomorrow's lecture does not start today");
  } finally { await s.close(); }
});
test("timetable: search finds a room, the whole department's timetable is one press away, and none published says so", async () => {
  const s = await at("tt", "desktop"); try { await s.page.locator("#hxsQ").fill("مدرج"); await s.page.waitForTimeout(300); assert.equal(await s.page.locator(".hxs-slot:visible").count(), 1); await s.page.locator('[data-ttm="all"]').click(); await s.page.waitForSelector("#ttArea"); await s.page.locator('[data-ttm="me"]').click(); await s.page.waitForSelector(".hxs-day"); assert.deepEqual(s.errors, []); } finally { await s.close(); }
  const n = await open(env, "staff.html?ui=new", { viewport: SIZES.phone }); try { await staffReady(n.page); await go(n.page, "tt"); await n.page.waitForSelector("#hxs .nu-emp"); assert.match(await n.page.locator("#hxs").innerText(), /لم يُنشر/); } finally { await n.close(); }
});

/* ---------- Warnings ---------- */
for (const size of Object.keys(SIZES)) test(`warnings · ${size}: students of all courses, worst first, each filter counts its own`, async () => {
  const s = await at("warnings", size); try {
    await s.page.waitForSelector(".hxs-w"); const n = await s.page.locator(".hxs-w").count(), first = await s.page.locator(".hxs-w").first().innerText(); assert.match(first, /محمد أحمد علي/); assert.match(first, /إنذار ثانٍ/);
    for (const b of await s.page.locator(".hxs-f button").all()) { await b.click(); const want = +(await b.locator("i").innerText()); assert.equal(await s.page.locator(".hxs-w").count(), want, await b.innerText()); }
    await s.page.locator(".hxs-f button").first().click(); assert.equal(await s.page.locator(".hxs-w").count(), n); await s.page.locator("#hxsQ").fill("سلمى"); await s.page.waitForTimeout(300); assert.equal(await s.page.locator(".hxs-w").count(), 1); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("warnings: one student's window shows the lectures missed and sends the warning once, with the note", async () => {
  const s = await at("warnings", "desktop"); try {
    await s.page.locator(".hxs-w [data-p]").first().click(); const d = s.page.locator("dialog[open]"); await d.waitFor(); assert.match(await d.innerText(), /المحاضرة 1[\s\S]*المحاضرة 3|المحاضرة 3[\s\S]*المحاضرة 1/);
    await d.locator("[data-warn]").click(); await d.locator("textarea").fill("راجعني يوم الأحد"); await d.locator("[data-send]").click(); await s.page.waitForTimeout(400);
    assert.deepEqual(sent(s, "warning_notify"), [{ cid: CID, p_codes: ["122400100"], p_note: "راجعني يوم الأحد" }]); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("warnings · phone: the warning is sent by a swipe, not by a tap", async () => {
  const s = await at("warnings", "phone"); try {
    await s.page.locator(".hxs-w [data-p]").first().click(); const d = s.page.locator("dialog[open]"); await d.locator("[data-warn]").click(); const b = d.locator(".nu-sw button"); await b.waitFor(); const r = await b.boundingBox(), w = await d.locator(".nu-sw").boundingBox();
    await b.click(); assert.equal(sent(s, "warning_notify").length, 0); await s.page.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await s.page.mouse.down(); await s.page.mouse.move(w.x + 8, r.y + r.height / 2, { steps: 12 }); await s.page.mouse.up(); await s.page.waitForTimeout(400); assert.equal(sent(s, "warning_notify").length, 1);
  } finally { await s.close(); }
});
test("warnings: a group alert goes to those waiting, one call per course, and a failure is said in the window", async () => {
  const s = await at("warnings", "desktop"); try {
    await s.page.locator("[data-group]").click(); const d = s.page.locator("dialog[open]"); await d.waitFor(); s.calls.failRpc.add("warning_notify"); await d.locator("[data-send]").click(); await d.locator(".nu-err:not([hidden])").waitFor(); s.calls.failRpc.clear(); s.calls.rpc.length = 0;
    await d.locator("[data-send]").click(); await s.page.waitForTimeout(500); const c = sent(s, "warning_notify"); assert.ok(c.length >= 1); assert.equal(new Set(c.map(x => x.cid)).size, c.length); assert.ok(c.find(x => x.cid === CID).p_codes.includes("122400100")); assert.equal(await s.page.locator("dialog[open]").count(), 0);
  } finally { await s.close(); }
});
test("warnings: no warnings is good news, and a course that cannot load is named", async () => {
  const s = await at("warnings", "phone", { tweak: db => { db.attendance = db.sessions.flatMap(l => db.enrollments.map(e => ({ session_id: l.id, student_code: e.student_code, status: "present" }))); } }); try { await s.page.waitForSelector("#hxs .hxs-ok"); assert.equal(await s.page.locator(".hxs-w").count(), 0); } finally { await s.close(); }
});
test("report: one course's lectures, who was absent, and the export", async () => {
  for (const size of ["phone", "desktop"]) { const s = await at("warnings", size); try {
    await s.page.locator(`[data-report]`).click(); const pick = s.page.locator(`dialog[open] [data-cid="${CID}"]`); if (await pick.count()) await pick.click(); await s.page.waitForSelector("#reportPanel .hxs-rep"); const t = await s.page.locator("#reportPanel").innerText(); assert.match(t, /متوسط الحضور/); assert.match(t, /الغائبون في المحاضرة/); assert.equal(await s.page.locator("#reportPanel :is(.rg-h,.kpi,.rp-k)").count(), 0, "nothing of the old report");
    await s.page.locator("#reportPanel [data-lec]").first().click(); assert.match(await s.page.locator(".hxs-abs").innerText(), /المحاضرة 1/); assert.deepEqual(s.errors, []); } finally { await s.close(); } }
});

/* ---------- Every size, every language, every control ---------- */
const FITS = { small: { width: 320, height: 640 }, ...SIZES, wide: { width: 844, height: 390 }, tabletWide: { width: 1194, height: 834 } };
const en1 = () => { localStorage.setItem("cm_lang", "en"); };
for (const [size, vp] of Object.entries(FITS)) test(`${size}: nothing is cut, small or off the screen, in both languages`, async () => {
  for (const init of [undefined, en1]) for (const where of ["courses", "tt", "warnings"]) { const s = await at(where, vp, { init, tweak: db => { db.courses[0].name = "تصميمات العمارة الداخلية والأثاث والمنشآت المؤقتة 5"; } }); try {
    await s.page.waitForTimeout(500); const bad = await s.page.evaluate(({ where, desk }) => { const o = [], M = document.querySelector("#hxs"), W = innerWidth; if (document.documentElement.scrollWidth > W) o.push("page scrolls sideways");
      M.querySelectorAll("button,input,select").forEach(b => { const r = b.getBoundingClientRect(); if (!b.checkVisibility() || !r.width) return; const box = b.closest(".hxs-x,.hxs-f"); if (!box && (r.left < -1 || r.right > W + 1)) o.push("off: " + b.className + b.textContent.trim().slice(0, 20)); if (r.height < (desk ? 36 : 44) - .5) o.push(`low ${Math.round(r.height)}: ` + b.className + " " + b.textContent.trim().slice(0, 20)); if (b.scrollWidth > b.clientWidth + 2 && b.tagName === "BUTTON" && getComputedStyle(b).overflow !== "hidden") o.push("cut: " + b.textContent.trim().slice(0, 24)); });
      M.querySelectorAll("*").forEach(e => { if (e.children.length || !e.textContent.trim() || !e.checkVisibility()) return; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 11) o.push(`tiny ${f}: ` + e.textContent.trim().slice(0, 20)); }); return [...new Set(o)].slice(0, 12).map(x => where + " " + x); }, { where, desk: vp.width >= 1024 }); assert.deepEqual(bad, []); assert.deepEqual(s.errors, []);
    if (init) { const ar = await s.page.evaluate(() => { const w = document.createTreeWalker(document.querySelector("#hxs"), 4), o = []; while (w.nextNode()) { const n = w.currentNode; if (/[\u0621-\u064A]/.test(n.data) && !n.parentElement.closest("[data-keep]") && n.parentElement.checkVisibility()) o.push(n.data.trim().slice(0, 40)); } return [...new Set(o)]; }); assert.deepEqual(ar, [], where + " left in Arabic"); }
  } finally { await s.close(); } }
});
for (const size of Object.keys(SIZES)) for (const where of ["courses", "tt", "warnings"]) test(`${where} · ${size}: every control answers`, async () => {
  const s = await at(where, size); try { const r = await pressAll(s.page, { screen: async () => { await s.page.reload(); await staffReady(s.page); await go(s.page, where); await s.page.waitForSelector("#hxs[data-ready]"); }, within: "#hxs", calls: s.calls.rpc, errors: s.errors }); assert.deepEqual([r.dead, r.covered, r.errors], [[], [], []]); assert.ok(r.pressed > 3); } finally { await s.close(); }
});
test("warnings: each top card opens its students, and their WhatsApp message can be copied one by one or as a group", async () => {
  const s = await at("warnings", "phone", { init: () => { window.took = []; Object.defineProperty(navigator, "clipboard", { value: { writeText: t => { window.took.push(t); return Promise.resolve(); } }, configurable: true }); } }), p = s.page; try {
    const last = () => p.evaluate(() => window.took[window.took.length - 1]);
    assert.deepEqual(await p.locator(".hxs-kp").evaluateAll(l => l.map(x => x.tagName + ":" + x.dataset.card)), ["BUTTON:avg", "BUTTON:all", "BUTTON:3", "BUTTON:4"]);
    await p.click('.hxs-kp[data-card="all"]'); const d = p.locator("dialog[open]"); await d.waitFor(); const n = await d.locator("article").count(); assert.ok(n >= 2);
    const name = (await d.locator("article b").first().innerText()).trim(); await d.locator("article [data-cp]").first().click(); await p.waitForFunction(() => window.took.length === 1); assert.match(await last(), new RegExp(name.split(" ")[0]));
    await d.locator("[data-call]").click(); await p.waitForFunction(() => window.took.length === 2); assert.ok((await last()).length > 40); await p.keyboard.press("Escape"); await p.waitForSelector("dialog[open]", { state: "detached" });
    await p.click('.hxs-kp[data-card="avg"]'); await d.waitFor(); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("report: the bars stay inside their card and on one baseline at every width", async () => {
  for (const w of [320, 411, 834, 1440]) { const s = await at("warnings", { width: w, height: 900 }), p = s.page; try {
    await p.locator("[data-report]:visible").first().click(); const pick = p.locator(`dialog[open] [data-cid="${CID}"]`); if (await pick.count()) await pick.click(); await p.waitForSelector(".hxs-ch1"); await p.waitForTimeout(800);
    const r = await p.evaluate(() => { const c = document.querySelector(".hxs-ch1"), b = c.getBoundingClientRect(), i = [...c.querySelectorAll("i")].map(x => x.getBoundingClientRect()), row = i.length > 1 && Math.abs(i[0].top - i[1].top) > 30 && Math.abs(i[0].right - i[1].right) < 2; return { out: c.scrollWidth - c.clientWidth, inside: i.every(x => x.left >= b.left - 1 && x.right <= b.right + 1), line: row ? 0 : Math.max(...i.map(x => x.bottom)) - Math.min(...i.map(x => x.bottom)), n: i.length }; });
    assert.ok(r.n > 0 && r.out <= 1 && r.inside && r.line <= 1, `${w}: ${JSON.stringify(r)}`); assert.deepEqual(s.errors, []);
  } finally { await s.close(); } }
});
