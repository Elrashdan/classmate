// The buttons to write marks and to dictate them went missing once marks were announced (2026-12-31): they must stay on the assignment page at every stage.
const test = require("node:test"), assert = require("node:assert/strict");
const { boot, open, staffReady, goTask, mock } = require("./support/harness");
let env; test.before(async () => { env = await boot(); }); test.after(async () => { await env.close(); });
const SIZES = { small: { width: 320, height: 640 }, phone: { width: 411, height: 771 }, desktop: { width: 1169, height: 760 } }, iso = d => new Date(Date.now() + d * 864e5).toISOString();
// Group أ is marked by hand and group ب uploads, as in the merged assignment he reported.
async function start(vp, stage) {
  const s = await open(env, "staff.html?ui=new", { viewport: SIZES[vp], tweak: db => {
    const base = db.tasks[0], b0 = db.submissions[0], terms = m => ({ mode: m, due_at: iso(-5), late: "accept", at_home: true, present_day: null, absent_rule: "flag" });
    db.tasks = [{ ...base, ...terms("submit"), id: mock.T1, title: "المشروع الأول : رسم جسم", grp: null, max_grade: 100, parts: null, released: stage === "done", terms: { groups: { "أ": terms("manual"), "ب": terms("submit") }, who: {} } }];
    const code = db.enrollments.find(e => e.grp === "ب").student_code;
    db.submissions = stage === "wait" ? [] : [{ ...b0, task_id: mock.T1, student_code: code, submitted_at: iso(-6), late: false, grade: stage === "grade" ? null : 78, parts: null }];
  } });
  if (vp !== "desktop") await s.page.addStyleTag({ content: "html{-webkit-text-size-adjust:130%;text-size-adjust:130%}" });
  await staffReady(s.page); await goTask(s.page, mock.T1); return s;
}
for (const [vp, stage] of [["phone", "done"], ["phone", "rel"], ["phone", "grade"], ["phone", "wait"], ["small", "done"], ["desktop", "done"], ["desktop", "rel"]]) test(`${vp}, ${stage}: both buttons are on the page and work`, async () => {
  const s = await start(vp, stage), p = s.page;
  try {
    for (const id of ["tkGoSheet", "tkVoice"]) { assert.equal(await p.locator("#" + id).count(), 1); assert.ok(await p.locator(".hxg-go #" + id).isVisible(), id); }
    const [a, b] = await p.evaluate(() => ["tkGoSheet", "tkVoice"].map(i => { const e = document.getElementById(i), r = e.getBoundingClientRect(); return { w: Math.round(r.width), y: Math.round(r.top), h: Math.round(r.height), cut: e.scrollWidth > e.clientWidth + 1 }; }));
    assert.deepEqual([a.w, a.h, a.cut, b.cut], [b.w, b.h, false, false], "equal size, no cut or wrapped text"); if (vp !== "small") assert.equal(a.y, b.y, "one row");
    if (process.env.SHOTS) { await p.waitForTimeout(500); await p.screenshot({ path: `${process.env.SHOTS}/r-${vp}-${stage}.png` }); }
    await p.locator("#tkGoSheet").click(); await p.waitForFunction(() => document.activeElement.matches("#tkWrap [data-g]"));
    await p.evaluate(() => document.querySelector("#tkVoice").click()); await p.waitForFunction(() => window.__sr.active); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
