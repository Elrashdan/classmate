// The old look's form saves through the shared code: the same calls, in the same order, with the same values.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, goTask, mock } = require("./support/harness");
let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const write = /^(create_task|update_task|set_task_)/;
test("old look: creating sends the assignment, then each setting that was chosen", async () => {
  const s = await open(env, "staff.html"); await staffReady(s.page); const p = s.page; p.setDefaultTimeout(6000);
  try {
    await p.evaluate(() => { const st = { v: "course", t: "tasks" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); }); await p.waitForTimeout(900); await p.waitForSelector("#tkNew", { state: "attached" }); await p.evaluate(() => document.getElementById("tkNew").click()); await p.locator("#tfTitle").fill("مشروع جديد");
    await p.evaluate(() => { document.querySelector(".tf-adv").open = true; document.querySelector(".tf-det").open = true; document.querySelector(".tf-dayrow").hidden = false; });
    await p.locator("#tfDet").fill("المطلوب"); await p.locator("#tfDue").evaluate(i => { i.value = "2027-01-04T21:00"; i.dispatchEvent(new Event("change")); }); await p.locator("#tfPres").fill("2026-12-20"); await p.evaluate(() => document.querySelector('input[name="tfAbs"][value="refuse"]').click()); await p.locator("#tfLate").selectOption("close");
    await p.locator("#tfPartsOn").check(); await p.locator("#tfMinusOn").check(); await p.locator("#tfmNote").fill("سبب"); await p.evaluate(() => document.querySelector("[data-mc]").click()); await p.evaluate(() => document.getElementById("tfSave").click()); await p.waitForSelector("#tkVoice", { state: "attached" });
    const c = s.calls.rpc.filter(x => write.test(x.name)); assert.deepEqual(c.map(x => x.name), ["create_task", "set_task_parts", "set_task_absent_rule", "set_task_present_day", "set_task_minus"]);
    const a = Object.assign({}, c[0].args); assert.deepEqual(a, { cid: mock.CID, p_title: "مشروع جديد", p_details: "المطلوب", p_max: a.p_max, p_due: new Date("2027-01-04T21:00").toISOString(), p_late: "close", p_grp: null, p_mode: "submit" });
    const { tid, ...parts } = c[1].args; assert.equal(parts.p_parts.length, 3); assert.equal(c[3].args.p_day, "2026-12-20"); assert.equal(c[4].args.p_note, "سبب"); assert.ok(c.slice(1).every(x => x.args.tid === tid));
  } finally { await s.close(); }
});
test("old look: editing sends the assignment and only the settings that changed", async () => {
  const s = await open(env, "staff.html"); await staffReady(s.page); const p = s.page; p.setDefaultTimeout(6000);
  try {
    Object.assign(s.db.tasks.find(x => x.id === mock.T3), { present_day: "2026-12-20", late: "close" }); await p.reload(); await staffReady(p); await goTask(p, mock.T3); await p.evaluate(() => document.getElementById("tkEdit").click()); await p.locator("#tfTitle").fill("اسم آخر"); await p.evaluate(() => document.querySelector('input[name="tfPlace"][value="home"]').click()); await p.evaluate(() => document.getElementById("tfSave").click()); await p.waitForSelector("#tfSave", { state: "detached" });
    const c = s.calls.rpc.filter(x => write.test(x.name)); assert.deepEqual(c.map(x => x.name), ["update_task", "set_task_place"]); assert.deepEqual([c[0].args.p_title, c[0].args.p_late, c[1].args.p_home], ["اسم آخر", "close", true]);
  } finally { await s.close(); }
});
