// Phone: a window opened from a bottom-sheet menu must stay open, and the phone's Back must close it and nothing else.
// Regression: closing the menu took its own history step back, and the window read that as "Back" and closed itself.
const test = require("node:test"), assert = require("node:assert/strict");
const { boot, open, staffReady, goTask, mock } = require("./support/harness");
let env; test.before(async () => { env = await boot(); }); test.after(async () => { await env.close(); });
const MENU = "details.dd:has(#tkDel)";
async function phone() { const s = await open(env, "staff.html?ui=new", { viewport: { width: 411, height: 771 }, isMobile: true }); await staffReady(s.page); await goTask(s.page, mock.T1); await s.page.waitForTimeout(500); return s; }
const here = p => p.evaluate(() => [document.querySelectorAll("dialog[open]").length, (history.state || {}).tk || null, (history.state || {}).hdSh || 0]);
// Real taps: the open menu records its own Back step shortly after it settles.
const menu = async (p, wait) => { const m = p.locator(MENU + ">summary"); await m.tap(); await p.waitForTimeout(wait); };
for (const wait of [0, 300, 600]) for (const id of ["tkEdit", "tkDel"]) test(`${id} pressed ${wait} ms after the menu opens: the window stays`, async () => {
  const s = await phone(), p = s.page;
  try {
    await menu(p, wait); await p.locator("#" + id).tap();
    await p.waitForTimeout(900); assert.deepEqual(await here(p), [1, mock.T1, 0]);
    await p.goBack(); await p.waitForTimeout(400); assert.deepEqual(await here(p), [0, mock.T1, 0], "Back closes the window and stays in the assignment");
    assert.equal(await p.locator("#tkVoice").count(), 1); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("closing the window with its button leaves no extra Back step", async () => {
  const s = await phone(), p = s.page;
  try {
    await menu(p, 600); await p.locator("#tkDel").tap(); await p.waitForTimeout(500);
    await p.locator("dialog[open] [data-x]").tap(); await p.waitForTimeout(500); assert.deepEqual(await here(p), [0, mock.T1, 0]);
    await menu(p, 600); await p.goBack(); await p.waitForTimeout(400);
    assert.equal(await p.locator(MENU + "[open]").count(), 0, "Back still closes a menu"); assert.equal((await here(p))[1], mock.T1);
    await p.goBack(); await p.waitForTimeout(500); assert.notEqual((await here(p))[1], mock.T1, "the next Back leaves the assignment"); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
