// English mode: layout direction flips, grading UI strings are translated, user data is left alone,
// and no course tab label is clipped.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, goTask, mock, VIEWPORTS } = require("./support/harness");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });

for (const vp of ["mobile", "tablet-p", "desktop"]) test(`English grading screen · ${vp}`, async () => {
  const s = await open(env, "staff.html", { viewport: VIEWPORTS[vp], init: () => localStorage.setItem("cm_lang", "en") });
  try {
    await staffReady(s.page);
    assert.equal(await s.page.evaluate(() => document.documentElement.dir), "ltr");
    await goTask(s.page, mock.T1);
    await s.page.waitForTimeout(400);
    const main = await s.page.locator(".main").innerText();
    for (const en of ["Enter marks", "Record marks by voice", "Not released yet", "Save marks"]) assert.ok(main.includes(en), "translated: " + en);
    for (const ar of ["اكتب الدرجات", "رصد الدرجات بالصوت", "لم تُعلن بعد"]) assert.ok(!main.includes(ar), "left in Arabic: " + ar);
    // The task title is the lecturer's own text: it must not be half-translated ("Project الواجهة…").
    assert.ok(await s.page.evaluate(() => [...document.querySelectorAll(".main [data-keep]")].some(e => e.textContent === "مشروع الواجهة الداخلية")), "task title kept as typed");
    assert.ok(!(await s.page.locator(".main").textContent()).includes("Project \u2068الواجهة"), "task title not half-translated");
    const clipped = await s.page.evaluate(() => [...document.querySelectorAll(".tabs.ctb>a")].filter(a => a.getBoundingClientRect().width && a.scrollWidth > a.clientWidth + 1).map(a => a.innerText));
    assert.deepEqual(clipped, []);
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
