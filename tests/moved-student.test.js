// A student moved between groups: the grade on the old group's project stands in for the same-numbered
// project of the new group, so that one is neither shown as missing nor averaged as a zero.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, mock, VIEWPORTS } = require("./support/harness");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });

const COURSE = "60e0b49d-997f-49d6-b540-0feb26d3baa8";   // listed in CM.ALT_COURSES
const MOVED = "122400106", STAYED = "122400107";          // both now in group «ب»
const id = n => `44444444-4444-4444-8444-44444444444${n}`;
const PAST = new Date(Date.now() - 20 * 864e5).toISOString();
// [id, title, group]
const T = [[1, "المشروع الأول جروب أ طبيعه صامته الوان", "أ"], [2, "المشروع الحادي عشر : واجهة - جروب أ", "أ"],
  [3, "المشروع الاول : طبيعه صامتة رصاص", "ب"], [4, "المشروع الثاني : مشروع منزلي ١", "ب"], [5, "المشروع الحادي عشر : رسم منزلي", "ب"]];

async function sheet(course) {
  const s = await open(env, "staff.html", { init: () => { localStorage.setItem("cm_tklay", "sheet"); } });
  const swap = JSON.parse(JSON.stringify(s.db).split(mock.CID).join(course));
  const base = swap.tasks[0];
  swap.tasks = T.map(([n, title, grp]) => ({ ...base, id: id(n), title, grp, max_grade: 100, due_at: PAST, released: true }));
  const sub = (n, code, grade) => ({ ...swap.submissions[0], task_id: id(n), student_code: code, kind: null, url: null, submitted_at: null, grade });
  swap.submissions = [sub(1, MOVED, 80), sub(2, MOVED, 60), sub(4, MOVED, 70), sub(4, STAYED, 70)];
  Object.assign(s.db, swap);
  await s.page.reload({ waitUntil: "load" });
  await staffReady(s.page);
  return s;
}
const average = async (s, code) => s.page.evaluate(async code => {
  const st = { v: "course", t: "tasks" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st }));
  for (let i = 0; i < 40; i++) { const c = document.querySelector(`[data-gbavg="${code}"]`); if (c) return c.textContent; await new Promise(r => setTimeout(r, 100)); }
  return null;
}, code);

test("staff average: the covered projects are not zeros; other students are unaffected", async () => {
  const s = await sheet(COURSE);
  try {
    assert.equal(await average(s, MOVED), "70%");    // (80 + 60 + 70) / 3
    assert.equal(await average(s, STAYED), "23%");   // 70 / 3: really missing two projects
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

test("staff average: a course that did not opt in is counted as before", async () => {
  const s = await sheet(mock.CID);
  try { assert.equal(await average(s, MOVED), "42%"); } finally { await s.close(); }   // 210 / 5
});

test("student: the covered project is not listed as «not graded», a really missing one still is", async () => {
  const ctx = await env.browser.newContext({ viewport: VIEWPORTS.mobile, locale: "ar-EG" });
  try {
    await mock.install(ctx, { loggedIn: false });
    await ctx.addInitScript(() => { localStorage.setItem("cm_token", "t"); localStorage.setItem("cm_stab", "grades"); });
    const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
    const mine = grade => ({ kind: null, url: null, submitted_at: null, version: 0, graded: true, grade, bonus: 0, late_penalty: 0, feedback: "", parts: null });
    const G = { 1: 80, 2: 60 };
    const tasks = T.map(([n, title, grp]) => ({ id: id(n), course_id: COURSE, course: "م", title, details: "", max: 100, due_at: PAST, late: "accept", mode: "submit", grp, released: true, parts: null, open: true, minus: 0, absent_rule: "flag", mine: G[n] ? mine(G[n]) : null }));
    const home = { code: MOVED, name: "طالب تجريبي", now_ms: Date.now(), courses: [{ id: COURSE, name: "م", grp: "ب", label: "", absences: 0, level: 0, seen: 0, held: 0, missed: [], session: null }] };
    await ctx.route(/\/rpc\/student_(home|tasks)/, r => r.request().method() === "OPTIONS" ? r.fulfill({ status: 204, headers: CORS })
      : r.fulfill({ status: 200, contentType: "application/json", headers: CORS, body: JSON.stringify(r.request().url().includes("student_home") ? home : { now_ms: Date.now(), tasks }) }));
    const page = await ctx.newPage(); await page.goto(env.srv.url + "/index.html?ui=" + (process.env.HADRO_UI || "old"), { waitUntil: "load" });
    await page.waitForSelector("[data-task]");
    const ids = await page.locator("[data-task]").evaluateAll(l => l.map(b => b.dataset.task));
    assert.deepEqual([...new Set(ids)].sort(), [id(1), id(2), id(4)]);
    assert.match(await page.locator(`[data-task="${id(4)}"]`).innerText(), /لم تُرصد لك درجة/);
  } finally { await ctx.close(); }
});

test("project numbers are read from real titles", async () => {
  const s = await open(env, "staff.html");
  try {
    const got = await s.page.evaluate(() => ["المشروع الأول جروب أ", "المشروع الاول : طبيعه", "المشروع السادس مشروع منزلي ٣", "المشروع الثالث: رسم", "المشروع الثاني عشر : لوحة", "المشروع الحادي عشر - واجهة", "رسم الجسم", "امتحان ميد تيرم"].map(CM.projNo));
    assert.deepEqual(got, ["الاول", "الاول", "السادس", "الثالث", "الثاني عشر", "الحادي عشر", null, null]);
  } finally { await s.close(); }
});
