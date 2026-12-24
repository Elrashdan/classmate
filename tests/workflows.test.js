// Core staff workflows beyond voice: grading screen resilience, manual grade entry, menus and dialogs.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, goTask, mock, VIEWPORTS } = require("./support/harness");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const go = (page, st) => page.evaluate(st => { history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); }, st);

test("grading screen shows an error with retry (not an endless spinner) when the submissions feed fails", async () => {
  const s = await open(env, "staff.html", { failRpc: ["staff_feed"] });
  try {
    await staffReady(s.page);
    await go(s.page, { v: "grade" });
    // Regression: this used to stay on "جارٍ تحميل التسليمات…" forever. Now it shows an error with a retry button.
    const retry = s.page.locator("[data-feed-retry]");
    await retry.waitFor({ timeout: 6000 });
    assert.match(await s.page.locator(".main").innerText(), /تعذّر تحميل التسليمات/);
    s.calls.failRpc.delete("staff_feed");
    // The page also retries by itself after a few seconds, so the button may already be gone.
    await retry.click({ timeout: 2000 }).catch(e => { if (!/Timeout|detached/.test(e.message)) throw e; });
    await s.page.waitForFunction(() => !document.querySelector("[data-feed-retry]") && !/جارٍ تحميل التسليمات/.test(document.querySelector(".main").textContent), null, { timeout: 10000 });
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

test("manual grade sheet: typing grades and saving sends them to the server", async () => {
  const s = await open(env, "staff.html");
  try {
    await staffReady(s.page);
    await goTask(s.page, mock.T1);
    const inputs = s.page.locator("input.gin:visible");
    await inputs.first().waitFor({ timeout: 5000 });
    await inputs.nth(0).fill("18");
    await inputs.nth(1).fill("14.5");
    // The save bar must sit above the sticky grade table (regression: it slid underneath on desktop).
    const save = s.page.locator("#tkSaveBtn");
    await save.click({ timeout: 4000 });
    await s.page.waitForTimeout(800);
    const call = s.calls.rpc.find(c => c.name === "grade_many");
    assert.ok(call, "grade_many called");
    assert.equal(call.args.rows.length, 2);
    assert.deepEqual(call.args.rows.map(r => Number(r.grade)).sort(), [14.5, 18]);
  } finally { await s.close(); }
});

test("out-of-range grade is flagged and not saved", async () => {
  const s = await open(env, "staff.html");
  try {
    await staffReady(s.page);
    await goTask(s.page, mock.T1);
    const inputs = s.page.locator("input.gin:visible");
    await inputs.first().waitFor({ timeout: 5000 });
    await inputs.nth(0).fill("35");
    await inputs.nth(0).blur();
    await s.page.waitForTimeout(300);
    assert.match(await inputs.nth(0).getAttribute("class"), /bad/);
    const save = s.page.locator("button:visible", { hasText: "حفظ الدرجات" }).first();
    if (await save.count()) { await save.click().catch(() => {}); await s.page.waitForTimeout(500); }
    const bad = s.calls.rpc.filter(c => c.name === "grade_many").flatMap(c => c.args.rows).filter(r => Number(r.grade) > 20);
    assert.equal(bad.length, 0, "a grade above the maximum must never be sent");
  } finally { await s.close(); }
});

for (const vp of ["mobile", "tablet-p", "desktop"]) {
  test(`menus and dialogs open and close · ${vp}`, async () => {
    const s = await open(env, "staff.html", { viewport: VIEWPORTS[vp] });
    try {
      await staffReady(s.page);
      // Notifications popover: opens, closes with Escape.
      await s.page.locator("#bellBtn").click();
      await s.page.waitForSelector("#bellPop:not([hidden])", { timeout: 3000 });
      await s.page.keyboard.press("Escape");
      await s.page.waitForFunction(() => document.querySelector("#bellPop").hidden, null, { timeout: 3000 });
      // New task form opens from the tasks tab and can be cancelled.
      await go(s.page, { v: "course", t: "tasks" });
      await s.page.locator("#tkNew:visible").first().click();
      await s.page.waitForSelector("#tfTitle", { state: "visible", timeout: 4000 });
      await s.page.keyboard.press("Escape");
      await s.page.waitForSelector("#tfTitle", { state: "hidden", timeout: 4000 });
      // Voice dictation dialog: opens and closes.
      await goTask(s.page, mock.T1);
      await s.page.locator("#tkVoice").first().click();
      await s.page.waitForSelector("#vcOv:not([hidden])", { timeout: 3000 });
      await s.page.locator("#vcClose").click();
      await s.page.waitForFunction(() => document.querySelector("#vcOv").hidden, null, { timeout: 3000 });
      assert.deepEqual(s.errors, []);
    } finally { await s.close(); }
  });
}
