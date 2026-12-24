// Today, the one course filter of the new look, and switching the language.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, mock } = require("./support/harness");
const { pressAll } = require("./support/press");
const HXD = require("../hx/today.js");
const HXC = require("../hx/pick.js");
const { CID } = mock;

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const SIZES = { phone: { width: 390, height: 844 }, tablet: { width: 834, height: 1194 }, desktop: { width: 1440, height: 900 } };
const go = async (vp, o = {}) => { const s = await open(env, "staff.html?ui=new", { viewport: vp, requests: true, ...o }); await staffReady(s.page); return s; };
const home = async (vp, o) => { const s = await go(vp, o); await s.page.waitForSelector("#hxd .hxd-r"); return s; };
const en = () => localStorage.setItem("cm_lang", "en");
const C2 = "11111111-1111-4111-8111-111111111112";
const more = db => { const c = db.courses[0]; Object.assign(c, { term: null, academic_year: null });
  db.courses.push(...[["x1", "رسم معماري", 1, "", null], ["x2", "سينوغرافيا العرض", 3, "سينوغرافيا", null], ["x3", "تاريخ العمارة", 2, "", "2020/2021"]].map(([id, name, level, track, y]) => Object.assign({}, c, { id, name, level, track, academic_year: y }))); };

/* ---------- الحساب ---------- */
const NOW = new Date(2026, 11, 23, 10, 30).getTime(), day = d => new Date(NOW + d * 864e5).toISOString();
const R = (id, x) => Object.assign({ id, cid: "c", title: id, max: 20, due: day(-1), mode: "submit", state: "grade", n: 12, submitted: 5, graded: 2, left: 3 }, x);
test("Today ranks by job: students waiting in a running lecture, grading, requests, then warnings", () => {
  const feed = [{ kind: "warn", course_id: "c", ref: "", n: 2 }, { kind: "petition", course_id: "c", ref: "a", n: 1 }, { kind: "appeal", course_id: "c", ref: "a", n: 2 }, { kind: "appeal", course_id: "d", ref: "b", n: 1 }, { kind: "att", course_id: "c", ref: "s", n: 4, live: true }];
  const b = HXD.build([R("a"), R("r", { state: "ready", left: 0 }), R("s", { state: "collecting", due: day(2) }), R("far", { state: "collecting", due: day(9) }), R("p", { state: "published", due: day(1) })], feed, NOW);
  assert.deepEqual(b.todo.map(x => [x.k, x.n]), [["att", 4], ["grade", 3], ["appeal", 3], ["petition", 1], ["warn", 2]]);
  assert.deepEqual(b.ready.map(r => r.id), ["r"]); assert.deepEqual(b.soon.map(r => r.id), ["s"]);
});
test("the next lecture is the one still ahead today, else the first of the coming days", () => {
  const P = [{ from: "09:00", to: "11:00" }, { from: "11:00", to: "13:00" }], wd = new Date(NOW).getDay(), S = (id, d, p) => ({ id, day: (wd + d) % 7, p_from: p, p_to: p });
  assert.deepEqual([HXD.next([S("a", 0, 2), S("b", 0, 1)], P, NOW)].map(x => [x.s.id, x.now]), [["b", true]]);
  assert.deepEqual([HXD.next([S("a", 0, 2), S("c", 1, 1)], P, NOW)].map(x => [x.s.id, x.min, x.days]), [["a", 30, 0]]);
  assert.equal(HXD.next([S("c", 1, 1)], P, NOW).days, 1); assert.equal(HXD.next([], P, NOW), null);
  assert.equal(HXD.next([S("b", 0, 1)], P, NOW, new Set(["b"])).days, 7);
});
test("each step of the filter narrows the ones after it, and a choice that no longer exists is dropped", () => {
  const c = (id, y, t, l, tr) => ({ id, academic_year: y, term: t, level: l, track: tr }), L = [c("a", "26", 1, 3, "x"), c("b", "26", 1, 3, "y"), c("d", "26", 2, 1, ""), c("e", "25", 1, 2, ""), c("n", null, null, 3, "x")];
  const f = { year: "26", term: "1", lvl: "all", trk: "all" }; let s = HXC.steps(L, f, x => String(x.level));
  assert.deepEqual([s.levels, s.tracks, s.list.map(x => x.id)], [["3"], ["x", "y"], ["a", "b", "n"]]);
  Object.assign(f, { lvl: "3", trk: "x" }); assert.deepEqual(HXC.steps(L, f, x => String(x.level)).list.map(x => x.id), ["a", "n"]);
  f.term = "2"; s = HXC.steps(L, f, x => String(x.level)); assert.deepEqual([f.lvl, f.trk, s.list.map(x => x.id)], ["3", "x", ["n"]]);
  f.year = "25"; f.term = "1"; f.lvl = "1"; HXC.steps(L, f, x => String(x.level)); assert.equal(f.lvl, "all");
});

/* ---------- «اليوم» ---------- */
for (const [size, vp] of Object.entries(SIZES)) test(`${size}: Today shows the work of every course with no course card to switch`, async () => {
  const s = await home(vp, { feed: true, tweak: db => { db.feed.mine = [{ kind: "appeal", course_id: CID, ref: "a", n: 2, since: new Date().toISOString() }, { kind: "warn", course_id: C2, ref: "", n: 3, since: new Date().toISOString() }]; } });
  try {
    const t = await s.page.locator("#hdMain").innerText();
    assert.doesNotMatch(t, /تبديل|المادة المعروضة|الحضور في كل محاضرة/); assert.match(t, /مطلوب منك الآن/);
    assert.equal(await s.page.locator('.hxd-r[data-k="appeal"]').count(), 1); assert.match(t, /تاريخ الأثاث/);
    for (const [n, h] of await s.page.evaluate(() => [...document.querySelectorAll("#hxd button")].filter(b => b.checkVisibility()).map(b => [b.innerText, b.getBoundingClientRect().height]))) assert.ok(h >= (vp.width >= 1024 ? 40 : 44), `${n} ${h}`);
    assert.ok(await s.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("an item of Today opens the work itself", async () => {
  const s = await home(SIZES.phone, { feed: true, tweak: db => { db.feed.mine = [{ kind: "appeal", course_id: CID, ref: "a", n: 2, since: new Date().toISOString() }]; } });
  try {
    await s.page.locator('.hxd-r[data-k="appeal"]').click(); await s.page.waitForSelector("dialog.nu-page[open]"); await s.page.goBack(); await s.page.waitForSelector("dialog.nu-page", { state: "detached" });
    await s.page.locator('.hxd-r[data-k="grade"]', { hasText: "بحث الخامات" }).click(); await s.page.waitForSelector("#tkGrader, #grG, .hxg", { state: "attached" });
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
for (const [size, vp] of [...Object.entries(SIZES), ["small", { width: 320, height: 640 }]]) test(`${size}: a running lecture leads Today with its counter and attendance, and opens its list`, async () => {
  const s = await home(vp, { tweak: db => { const n = Date.now(), x = Object.assign({}, db.sessions[0], { id: "live1", n: 4, course_id: CID, started_at: new Date(n - 6e4).toISOString(), ends_at: new Date(n + 6e5).toISOString(), closed_at: null, ended: false }); db.sessions.push(x);
    db.attendance.push(...db.enrollments.slice(0, 5).map((e, i) => ({ session_id: "live1", student_code: e.student_code, status: i ? "present" : "pending" }))); } });
  try {
    const c = s.page.locator(".hxd-l.live"); await c.waitFor(); await s.page.waitForFunction(() => /4\s*\/\s*12/.test(document.querySelector(".hxd-l.live").innerText));
    for (const b of await s.page.evaluate(() => [...document.querySelectorAll("#hxd section, #hxd button")].filter(e => e.checkVisibility()).map(e => { const r = e.getBoundingClientRect(); return { x: r.x, width: r.width }; }))) { assert.ok(b.x >= 0 && b.x + b.width <= vp.width, JSON.stringify(b)); }
    assert.match(await c.innerText(), /محاضرة جارية الآن[\s\S]*\d\d?:\d\d/); await c.locator("button").click(); await s.page.waitForSelector("#hxl .hxl-n");
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("with nothing running, the next lecture of the timetable is offered and Start opens that course", async () => {
  const wd = new Date().getDay(), tt = { tt: { id: "tt1", periods: [{ from: "09:00", to: "11:00" }] }, cohorts: [], slots: [{ id: "s1", cohort_id: null, day: (wd + 1) % 7, p_from: 1, p_to: 1, course_id: C2, title: "تاريخ الأثاث", room: "B-204", team: [{ g: "أ", room: "", staff: [{ e: mock.ME }] }] }] };
  const s = await home(SIZES.phone, { tweak: db => { db.tt = tt; } });
  try {
    const c = s.page.locator(".hxd-l.next"); await s.page.waitForFunction(() => /B-204/.test((document.querySelector(".hxd-l.next") || {}).innerText || "")); assert.match(await c.innerText(), /غدًا[\s\S]*تاريخ الأثاث/);
    await c.locator("button").click(); await s.page.waitForFunction(() => /تاريخ الأثاث/.test((document.querySelector(".hxl-st [data-course]") || {}).innerText || "")); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("grades that are ready are released from Today, and the row leaves only after the server agrees", async () => {
  const s = await home(SIZES.tablet, { tweak: db => { db.enrollments.filter(e => e.course_id === CID).forEach(e => db.submissions.push({ task_id: mock.T1, student_code: e.student_code, grade: 15, parts: null, submitted_at: null })); } });
  try {
    const r = s.page.locator(".hxd-p", { hasText: "مشروع الواجهة الداخلية" }); await r.locator("button").click();
    await s.page.locator(".nu-dlg .nu-sw button, .nu-dlg [data-go]").first().waitFor(); assert.equal(await r.count(), 1);
    const h = s.page.locator(".nu-dlg .nu-sw button"); await h.focus(); await s.page.keyboard.press("Enter");
    await r.waitFor({ state: "detached" }); assert.ok(s.calls.rpc.some(c => c.name === "set_task_released"));
  } finally { await s.close(); }
});
test("nothing waiting: Today says so", async () => {
  const s = await go(SIZES.phone, { requests: false, tweak: db => { db.tasks.length = 0; } });
  try { await s.page.waitForSelector("#hxd .hxd-e"); assert.match(await s.page.locator("#hxd").innerText(), /لا شيء ينتظرك الآن/); } finally { await s.close(); }
});

/* ---------- فلتر المواد ---------- */
const openTasks = async s => { await s.page.locator('.nu-list [data-sgo="tasks"]').click(); await s.page.waitForSelector(".hxt-row"); };
for (const [size, vp] of Object.entries(SIZES)) test(`${size}: assignments are filtered from one designed panel: term, level, section, course`, async () => {
  const s = await go(vp, { tweak: more });
  try {
    await openTasks(s); assert.equal(await s.page.locator("select:not([data-tsort],[data-tgrp]):visible").count(), 0);
    const all = await s.page.locator(".hxt-row").count(), b = s.page.locator("[data-cfilter]:visible"); assert.ok((await b.boundingBox()).height >= (vp.width >= 1024 ? 40 : 44));
    await b.click(); const d = s.page.locator("dialog.hxc[open]"); await d.waitFor(); assert.equal(await d.locator("select").count(), 0);
    assert.deepEqual((await d.locator(".hxc-l").allInnerTexts()).map(t => t.replace(/\s+/g, " ").trim()), ["1. الترم الدراسي", "2. المستوى", "3. الشعبة", "4. المادة"]);
    const r = await d.boundingBox(); assert.ok(r.x >= 0 && r.x + r.width <= vp.width && r.y >= 0 && r.y + r.height <= vp.height + 1, JSON.stringify(r));
    await d.locator('[data-fd="lvl"]').click(); await d.locator('[data-lvl]', { hasText: "الأول" }).click();
    assert.deepEqual((await d.locator("[data-cid]:visible b").allInnerTexts()).map(t => t.trim()), ["كل المواد (1)", "رسم معماري"]);
    await d.locator("[data-clear]").click(); await d.locator("[data-cid]", { hasText: "تاريخ الأثاث" }).click(); await d.waitFor({ state: "detached" });
    assert.equal(await s.page.locator(".hxt-row").count(), 1); assert.match(await b.innerText(), /تاريخ الأثاث/); assert.ok(all > 1);
    await b.click(); await s.page.keyboard.press("Escape"); await d.waitFor({ state: "detached" });
    await b.click(); await s.page.goBack(); await d.waitFor({ state: "detached" }); assert.equal(await s.page.locator(".hxt-row").count(), 1); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("another term is chosen from the same panel and its courses follow", async () => {
  const s = await go(SIZES.phone, { tweak: more });
  try {
    await openTasks(s); await s.page.locator("[data-cfilter]:visible").click(); const d = s.page.locator("dialog.hxc[open]");
    await d.locator('[data-fd="year"]').click(); await d.locator('[data-year="2020/2021"]').click(); assert.match(await d.innerText(), /تاريخ العمارة/);
    assert.equal(await s.page.evaluate(() => localStorage.getItem("cm_year")), "2020/2021");
  } finally { await s.close(); }
});
for (const [size, vp] of Object.entries(SIZES)) test(`${size}: Courses uses the same panel; a level narrows the cards and a course opens`, async () => {
  const s = await go(vp, { tweak: more });
  try {
    await s.page.locator('.nu-list [data-sgo="courses"]').click(); await s.page.waitForSelector(".hxs-c"); const n = await s.page.locator(".hxs-c:visible").count();
    await s.page.locator("[data-cfilter]:visible").click(); const d = s.page.locator("dialog.hxc[open]"); await d.locator('[data-fd="lvl"]').click(); await d.locator("[data-lvl]", { hasText: "الأول" }).click();
    await s.page.waitForFunction(() => [...document.querySelectorAll(".hxs-c")].filter(x => x.offsetParent).length === 1); assert.ok(n > 1);
    await d.locator("[data-cid]", { hasText: "رسم معماري" }).click(); await d.waitFor({ state: "detached" }); await s.page.waitForFunction(() => /رسم معماري/.test((document.querySelector(".top .ttl") || {}).innerText || ""));
    await s.page.locator('[data-chg]:visible').first().click(); await d.waitFor(); await d.locator("[data-cid]", { hasText: "تاريخ الأثاث" }).first().click(); await s.page.waitForFunction(() => /تاريخ الأثاث/.test(document.querySelector(".top .ttl").innerText));
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

/* ---------- اللغة ---------- */
for (const size of ["phone", "desktop"]) test(`${size}: the language switches both ways, also when the address carries a # part`, async () => {
  const s = await go(SIZES[size]);
  try {
    for (const l of ["en", "ar"]) { await s.page.evaluate(() => { history.replaceState(history.state, "", location.href.split("#")[0] + "#top"); }); await s.page.locator('[data-open="acct"]:visible').first().click(); await s.page.locator(".nu-acct [role=menuitem]:visible", { hasText: /الإعدادات|Settings/ }).first().click();
      await s.page.locator(`[data-lang-btn="${l}"]:visible`).click(); await s.page.waitForFunction(x => document.documentElement.lang === x && document.querySelector("#hxd .hxd-r"), l); }
  } finally { await s.close(); }
});
for (const size of ["phone", "desktop"]) test(`${size}: Today and the filter in English hold no Arabic but names`, async () => {
  const s = await home(SIZES[size], { init: en, feed: true, tweak: db => { more(db); db.feed.mine = ["appeal", "petition", "att", "warn"].map((kind, i) => ({ kind, course_id: CID, ref: "r" + i, n: i + 1, since: new Date().toISOString() })); } });
  const left = root => s.page.evaluate(q => { const o = [], w = document.createTreeWalker(document.querySelector(q), 4); while (w.nextNode()) { const n = w.currentNode, p = n.parentElement; if (/[؀-ۿ]/.test(n.data) && p.offsetParent && !p.closest("[data-keep],[data-no-i18n]")) o.push(n.data.trim()); } return o; }, root);
  try {
    assert.deepEqual(await left("#hxd"), []); assert.deepEqual(await left(".top .ttl"), []); await openTasks(s); assert.deepEqual(await left(".top .ttl"), []);
    await s.page.locator("[data-cfilter]:visible").click(); await s.page.locator('[data-fd="lvl"]').click(); assert.deepEqual(await left("dialog.hxc"), []);
    await s.page.keyboard.press("Escape"); await s.page.locator('.nu-list [data-sgo="courses"]').click(); await s.page.waitForSelector(".hxs-c"); assert.deepEqual(await left(".top .ttl"), []); assert.deepEqual(await left(".hxs-h"), []);
  } finally { await s.close(); }
});
for (const [size, vp] of Object.entries(SIZES)) test(`${size}: every button of Today answers`, async () => {
  const s = await home(vp, { feed: true, tweak: db => { db.feed.mine = ["appeal", "warn"].map(kind => ({ kind, course_id: CID, ref: kind === "warn" ? "" : mock.T1, n: 2, since: new Date().toISOString() })); } });
  try { const r = await pressAll(s.page, { screen: async () => { await s.page.reload(); await staffReady(s.page); await s.page.waitForSelector("#hxd .hxd-r"); }, within: "#hxd", calls: s.calls.rpc, errors: s.errors }); assert.deepEqual([r.dead, r.covered, r.errors], [[], [], []]); assert.ok(r.pressed > 3); assert.deepEqual(s.errors, []); } finally { await s.close(); }
});
