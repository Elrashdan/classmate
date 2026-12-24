// Student page: recorded grades are shown, and a failed grades request says so and can be retried
// instead of leaving the student on an endless «loading» screen.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, mock, VIEWPORTS } = require("./support/harness");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });

const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
const home = () => ({ code: "122400100", name: "طالب تجريبي", now_ms: Date.now(), courses: [{ id: mock.CID, name: "مادة تجريبية", grp: "أ", label: "", absences: 0, level: 0, seen: 0, held: 0, missed: [], session: null }] });
const task = (id, title, mine, o = {}) => ({ id, course_id: mock.CID, course: "مادة تجريبية", title, details: "", max: 100, due_at: new Date(Date.now() - 20 * 864e5).toISOString(), late: "close", mode: "submit", grp: null, released: true, parts: null, open: false, minus: 0, absent_rule: "late",
  mine: { kind: "link", url: "https://example.com/w", submitted_at: null, late: false, late_manual: false, version: 1, graded: true, rejected: false, fix: false, bonus: 0, late_penalty: 0, feedback: "", parts: null, ...mine }, ...o });
const TASKS = [task("t1", "مرصود", { grade: 82 }), task("t2", "ملفه يحتاج إصلاحًا", { grade: 66, fix: true }), task("t3", "غاب يومه", { grade: 55 }, { absent_rule: "refuse", refused: true }), task("t4", "صفر", { grade: 0 })];

async function student(tab, { fail = false, lang = "ar", vp = "mobile" } = {}) {
  const ctx = await env.browser.newContext({ viewport: VIEWPORTS[vp], locale: "ar-EG" });
  await mock.install(ctx, { loggedIn: false });
  await ctx.addInitScript(([t, l]) => { localStorage.setItem("cm_token", "t"); localStorage.setItem("cm_stab", t); localStorage.setItem("cm_lang", l); }, [tab, lang]);
  const st = { fail };
  await ctx.route(/\/rpc\/student_(home|tasks)/, r => {
    if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: CORS });
    const send = (body, status = 200) => r.fulfill({ status, contentType: "application/json", headers: CORS, body: JSON.stringify(body) });
    if (r.request().url().includes("student_home")) return send(home());
    return st.fail ? send({ code: "57014", message: "canceling statement due to statement timeout" }, 500) : send({ now_ms: Date.now(), tasks: TASKS });
  });
  const page = await ctx.newPage(), errors = [];
  page.on("pageerror", e => errors.push(e.message));
  await page.goto(env.srv.url + "/index.html?ui=" + (process.env.HADRO_UI || "old"), { waitUntil: "load" });
  // hd.js swallows clicks for 350ms after a drag, and its clock starts at page load.
  await page.waitForFunction(() => performance.now() > 500);
  return { page, st, errors, close: () => ctx.close() };
}

test("every released grade is shown, including a file to fix, an absence and a zero", async () => {
  const s = await student("grades");
  try {
    await s.page.waitForSelector("[data-task]");
    for (const [id, g] of [["t1", "82"], ["t2", "66"], ["t3", "55"], ["t4", "0"]]) assert.equal(await s.page.locator(`[data-task="${id}"] .end b`).innerText(), g);
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

for (const tab of ["grades", "tasks", "home"]) test(`failed request on «${tab}»: says so, and retry loads the data`, async () => {
  const s = await student(tab, { fail: true });
  try {
    const retry = s.page.locator("#app [data-tkretry]").first();
    await retry.waitFor({ timeout: 5000 });
    assert.equal(await s.page.locator("#app .msg.warn", { has: s.page.locator("[data-tkretry]") }).count(), 1);
    s.st.fail = false;
    await retry.evaluate(b => b.click());   // the first-visit fingerprint sheet covers the page here
    await s.page.waitForFunction(() => !document.querySelector("#app [data-tkretry]"), null, { timeout: 5000 });
    if (tab === "grades") assert.equal(await s.page.locator('[data-task="t1"] .end b').innerText(), "82");
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

test("a later failure keeps the grades already on screen", async () => {
  const s = await student("grades");
  try {
    await s.page.waitForSelector('[data-task="t1"]');
    s.st.fail = true;
    const again = s.page.waitForResponse(r => r.url().includes("student_tasks") && r.status() === 500);
    await s.page.locator('[data-task="t1"]').evaluate(b => b.click());   // opening a task forces a refresh
    await again; await s.page.waitForTimeout(200);
    assert.ok((await s.page.locator("#tkIn").innerText()).includes("82"));
    assert.equal(await s.page.locator("[data-tkretry]").count(), 0);
  } finally { await s.close(); }
});

test("the failure message is translated in English mode", async () => {
  const s = await student("grades", { fail: true, lang: "en" });
  try {
    await s.page.locator("#app [data-tkretry]").first().waitFor({ timeout: 5000 });
    const box = await s.page.locator("#app .msg.warn", { has: s.page.locator("[data-tkretry]") }).innerText();
    assert.ok(box.includes("Try again")); assert.doesNotMatch(box, /[\u0600-\u06ff]/);
  } finally { await s.close(); }
});
