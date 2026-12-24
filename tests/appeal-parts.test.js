// Answering a grade appeal on a task split into sub-projects edits the sub-project grades, and the total follows them.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, mock, VIEWPORTS } = require("./support/harness");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });

const CODE = "122400100";
function seed(db, tid, parts, grade) {
  const t = db.tasks.find(x => x.id === tid); t.released = true;
  db.submissions.push({ task_id: tid, student_code: CODE, kind: null, url: null, note: "", submitted_at: null, late: false, version: 0, grade, bonus: 0, feedback: "", parts });
  db.appeals.push({ id: "ap-" + tid, task_id: tid, task: t.title, max: t.max_grade, student_code: CODE, name: "محمد أحمد علي", grp: "أ", reason: "other", note: "درجة اللوحة الأولى أقل من المتوقع",
    file_url: null, file_id: null, old_grade: grade, cur_grade: grade, cur_bonus: 0, minus: 0, late_penalty: 0, status: "pending", created_at: new Date(Date.now() - 864e5).toISOString() });
}
async function openAppeal(s, tid, parts, grade) {
  seed(s.db, tid, parts, grade);
  await staffReady(s.page);
  await s.page.evaluate(() => { const st = { v: "course", t: "tasks" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); });
  await s.page.waitForTimeout(900);   // the leaving page stays in the DOM during the transition
  await s.page.evaluate(() => document.querySelector("#tkReqs").click());   // on phones the same action sits in the segment control
  s.page.setDefaultTimeout(6000);
  await s.page.locator("[data-qgrp^='ap|']:visible").last().click();
  await s.page.locator("[data-qopen^='ap|']:visible").last().click();
  await s.page.locator(".q-sh.on [data-apok]").waitFor();
  await s.page.waitForTimeout(400);
}
const decided = s => s.calls.rpc.filter(c => c.name === "appeal_decide");

for (const vp of ["mobile", "tablet-p", "desktop"]) test(`split task: sub-project grades are edited and the total follows · ${vp}`, async () => {
  const s = await open(env, "staff.html", { viewport: VIEWPORTS[vp] });
  try {
    await openAppeal(s, mock.T2, [12, 18], 30);
    const ins = s.page.locator("[data-app]"), sum = s.page.locator("[data-apsum]");
    assert.deepEqual(await ins.evaluateAll(l => l.map(i => i.value)), ["12", "18"]);
    assert.equal(await sum.inputValue(), "30");
    assert.equal(await sum.evaluate(e => e.readOnly), true);
    assert.equal(await s.page.locator("[data-apg]").count(), 0);   // no way to type a total on its own
    // above the sub-project's own maximum: refused, and what was typed stays
    await ins.nth(0).fill("21"); await s.page.locator("[data-apok]").click();
    assert.equal(decided(s).length, 0);
    assert.equal(await ins.nth(0).inputValue(), "21");
    await ins.nth(0).fill("١٥٫٥");
    assert.equal(await sum.inputValue(), "33.5");
    const out = await s.page.evaluate(() => { const b = document.querySelector(".q-sh .qd-bar").getBoundingClientRect(); return [...document.querySelectorAll(".q-sh .qd-bar :is(input,summary,button.btn)")].filter(e => e.matches("summary") || !e.closest("details:not([open])")).filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.left < b.left - 1 || r.right > b.right + 1 || r.bottom > innerHeight + 1); }).map(e => e.outerHTML.slice(0, 90)); });
    assert.deepEqual(out, []);
    await s.page.locator("[data-apok]").click();
    await s.page.waitForFunction(() => /ومجموعها الجديد/.test(document.body.innerText));
    assert.deepEqual(decided(s)[0].args.p_parts, [15.5, 18]);
    assert.equal(decided(s)[0].args.p_grade, 33.5);
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

test("split task: a failed save keeps the typed grades", async () => {
  const s = await open(env, "staff.html", { failRpc: ["appeal_decide"] });
  try {
    await openAppeal(s, mock.T2, [12, 18], 30);
    await s.page.locator("[data-app]").nth(1).fill("20");
    await s.page.locator("[data-apok]").click();
    await s.page.waitForTimeout(1500);
    assert.deepEqual(await s.page.locator("[data-app]").evaluateAll(l => l.map(i => i.value)), ["12", "20"]);
    assert.equal(await s.page.locator("[data-apsum]").inputValue(), "32");
  } finally { await s.close(); }
});

test("a task that is not split keeps the single grade field, and the old call", async () => {
  const s = await open(env, "staff.html");
  try {
    await openAppeal(s, mock.T1, null, 10);
    assert.equal(await s.page.locator("[data-app]").count(), 0);
    await s.page.locator("[data-apg]").fill("17");
    await s.page.locator("[data-apok]").click();
    await s.page.waitForFunction(() => /ورُصدت درجته الجديدة/.test(document.body.innerText));
    assert.equal(decided(s)[0].args.p_grade, 17);
    assert.ok(!("p_parts" in decided(s)[0].args));   // works before the database step too
  } finally { await s.close(); }
});
