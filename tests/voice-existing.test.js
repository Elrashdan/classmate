// Dictation must never replace or clear a recorded mark without the lecturer's yes (lost marks, 2026-12-26).
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, goTask, mock } = require("./support/harness");
let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const SALMA = "122400101", SAY = "سلمى خالد حسن ";
const sub = (db, tid, o) => db.submissions.push({ task_id: tid, student_code: SALMA, kind: null, url: null, note: "", submitted_at: null, late: false, version: 0, bonus: 0, feedback: "", parts: null, ...o });
const three = parts => db => { const t = db.tasks.find(x => x.id === mock.T2); t.max_grade = 300; t.parts = ["مسقط افقي", "القطاع", "الواجهه"].map(name => ({ name, max: 100 })); if (parts) sub(db, mock.T2, { parts, grade: parts.reduce((a, b) => a + (b || 0), 0) }); };
async function start(ui, task, tweak) {
  const s = await open(env, "staff.html" + (ui ? "?ui=" + ui : ""), { tweak }); await staffReady(s.page); await goTask(s.page, task);
  await s.page.evaluate(() => document.querySelector("#tkVoice").click()); await s.page.waitForFunction(() => window.__sr.active);
  s.say = t => s.page.evaluate(t => window.__sr.say(t), t); s.saves = () => s.calls.rpc.filter(c => c.name === "grade_many");
  s.row = () => s.db.submissions.find(x => x.task_id === task && x.student_code === SALMA);
  s.pick = async k => { await s.page.locator(`#vcOv [data-vhad=${k}]`).click(); };
  s.saved = () => s.page.waitForFunction(() => /حُفظ/.test(document.querySelector("#vcList").textContent), null, { timeout: 4000 });
  s.asked = () => s.page.waitForSelector("#vcOv .vc-had", { timeout: 4000 });
  return s;
}
for (const ui of ["new", "old"]) {
  test(`${ui}: the reported case, 72 then "78 75 0", asks and fills the missing parts`, async () => {
    for (const [old, want] of [[[72, 0, 0], [72, 78, 75]], [[72, null, null], [72, 78, 75]]]) {
      const s = await start(ui, mock.T2, three(old));
      try {
        await s.say(SAY + "78 75 صفر"); await s.asked(); await s.page.waitForTimeout(400);
        assert.equal(s.saves().length, 0, "nothing is written before the answer"); assert.deepEqual(s.row().parts, old);
        await s.pick("fill"); await s.saved(); assert.deepEqual(s.row().parts, want); assert.deepEqual(s.errors, []);
      } finally { await s.close(); }
    }
  });
  test(`${ui}: keep leaves the old part and records the rest; replace needs its own tap`, async () => {
    let s = await start(ui, mock.T2, three([0, 0, 72]));
    try { await s.say(SAY + "78 75 صفر"); await s.asked(); assert.equal(await s.page.locator("#vcOv [data-vhad=fill]").count(), 0); await s.pick("keep"); await s.saved(); assert.deepEqual(s.row().parts, [78, 75, 72]); } finally { await s.close(); }
    s = await start(ui, mock.T2, three([72, 0, 0]));
    try { await s.say(SAY + "78 75 صفر"); await s.asked(); await s.pick("over"); await s.saved(); assert.deepEqual(s.row().parts, [78, 75, 0]); assert.match(await s.page.locator("#vcList").textContent(), /كانت 72/); } finally { await s.close(); }
  });
}
test("an assignment with one mark asks too; keep writes nothing", async () => {
  const s = await start("new", mock.T1, db => sub(db, mock.T1, { grade: 14 }));
  try { await s.say(SAY + "17"); await s.asked(); await s.pick("keep"); await s.page.waitForFunction(() => !document.querySelector("#vcOv .vc-row")); assert.equal(s.saves().length, 0); assert.equal(s.row().grade, 14);
    await s.page.waitForFunction(() => window.__sr.active); await s.say(SAY + "17"); await s.asked(); await s.pick("over"); await s.saved(); assert.equal(s.row().grade, 17); assert.deepEqual(s.errors, []); } finally { await s.close(); }
});
test("rejecting a student who has a mark asks before clearing it", async () => {
  const s = await start("new", mock.T1, db => sub(db, mock.T1, { grade: 14 }));
  try { await s.say(SAY + "مرفوض"); await s.asked(); assert.equal(await s.page.locator("#vcSave").count(), 0); await s.pick("keep"); await s.page.waitForFunction(() => !document.querySelector("#vcOv .vc-row")); assert.equal(s.calls.rpc.filter(c => c.name === "task_reject").length, 0); assert.equal(s.row().grade, 14); } finally { await s.close(); }
});
test("a mark recorded elsewhere after the page opened is seen before saving", async () => {
  const s = await start("new", mock.T1);
  try { sub(s.db, mock.T1, { grade: 11 }); await s.say(SAY + "17"); await s.asked(); assert.equal(s.saves().length, 0); assert.equal(s.row().grade, 11); } finally { await s.close(); }
});
test("no question for zeros, the same mark, or a quick correction; an unsaid bonus stays", async () => {
  let s = await start("new", mock.T2, three([0, 0, 72]));
  try { s.row().bonus = 3; await s.say(SAY + "78 75 72"); await s.saved(); assert.deepEqual(s.row().parts, [78, 75, 72]); assert.equal(s.row().bonus, 3); assert.equal(await s.page.locator(".vc-had").count(), 0); } finally { await s.close(); }
  s = await start("new", mock.T1);
  try { await s.say(SAY + "17"); await s.saved(); await s.page.waitForFunction(() => window.__sr.active); await s.say(SAY + "18"); await s.page.waitForFunction(() => /18/.test(document.querySelector("#vcOv [data-vk=grade]").value)); await s.saved(); assert.equal(s.row().grade, 18); } finally { await s.close(); }
});
test("the one-student window holds a new mark until «احفظ», and «لا» restores the old", async () => {
  const s = await open(env, "staff.html?ui=old", { tweak: db => { db.submissions.filter(x => x.task_id === mock.T3).forEach(x => { x.grade = 12; }); } });
  try {
    await staffReady(s.page); await goTask(s.page, mock.T3); await s.page.evaluate(() => document.querySelector("#tkGrader").click()); await s.page.waitForSelector("#grOv:not([hidden]) #grVc");
    const has = () => s.page.locator("#grG").inputValue(); for (let i = 0; i < 4 && (await has()) !== "12"; i++) { await s.page.keyboard.press("ArrowLeft"); await s.page.waitForTimeout(150); }
    assert.equal(await has(), "12"); await s.page.locator("#grVc").click(); await s.page.waitForFunction(() => window.__sr.active);
    const say = t => s.page.evaluate(t => window.__sr.say(t), t), n = () => s.calls.rpc.filter(c => c.name === "grade_many").length;
    await say("17"); await s.page.waitForFunction(() => document.querySelector("#grG").value === "17"); await s.page.waitForTimeout(700); assert.equal(n(), 0);
    await s.page.waitForFunction(() => window.__sr.active); await say("لا"); await s.page.waitForFunction(() => document.querySelector("#grG").value === "12");
    await s.page.waitForFunction(() => window.__sr.active); await say("17"); await s.page.waitForFunction(() => document.querySelector("#grG").value === "17"); await s.page.waitForTimeout(700);
    await s.page.waitForFunction(() => window.__sr.active); await say("احفظ"); await s.page.waitForTimeout(500); assert.equal(n(), 1); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
