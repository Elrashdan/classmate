// «بلا درجة (7)» stayed at 7 after marks were dictated (2026-12-31): the count was cached and voice saves update the marks in place.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, goTask, mock } = require("./support/harness");
let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const num = s => s.page.evaluate(() => { const b = document.querySelector('[data-tkc="ungraded"]'), o = document.querySelector('#tkF option[value="ungraded"]'); return +/\((\d+)\)/.exec((b || o).textContent)[1]; });
const bare = s => s.page.evaluate(() => [...document.querySelectorAll("#tkWrap [data-g]")].filter(i => !i.value).length);
for (const ui of ["new", "old"]) test(`${ui}: the no-mark count drops when the voice window closes`, async () => {
  const s = await open(env, "staff.html?ui=" + ui, { tweak: db => { db.submissions = db.submissions.filter(x => !(x.task_id === mock.T1 && x.student_code === "122400101"));
    // another student already has a mark, so the page holds a record for this assignment that the voice save edits in place
    db.submissions.push({ task_id: mock.T1, student_code: db.enrollments.find(e => e.student_code !== "122400101").student_code, kind: null, url: null, note: "", submitted_at: null, late: false, version: 0, grade: 12, bonus: 0, feedback: "", parts: null }); } });
  try {
    await staffReady(s.page); await goTask(s.page, mock.T1);
    const was = await num(s); assert.equal(was, await bare(s));
    await s.page.evaluate(() => document.querySelector("#tkVoice").click()); await s.page.waitForFunction(() => window.__sr.active);
    await s.page.evaluate(() => window.__sr.say("سلمى خالد حسن 17"));
    await s.page.waitForFunction(() => /حُفظ/.test(document.querySelector("#vcList").textContent), null, { timeout: 4000 });
    await s.page.evaluate(() => document.querySelector("#vcClose").click()); await s.page.waitForFunction(() => document.querySelector("#vcOv").hidden);
    assert.equal(await bare(s), was - 1); assert.equal(await num(s), was - 1); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
