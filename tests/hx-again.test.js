// Appealing again after a decision: the student's button and form, and what the lecturer sees and can reopen.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, studentReady, staffReady, mock } = require("./support/harness");
const { T1 } = mock;

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const PHONE = { width: 390, height: 844 }, PC = { width: 1169, height: 800 }, ago = h => new Date(Date.now() - h * 36e5).toISOString();
const NO = "الدرجة صحيحة حسب معايير التصحيح";

async function student(list, win, o = {}) {
  const s = await open(env, "index.html?ui=new", { viewport: o.vp || PHONE, loggedIn: false, student: true, init: o.en ? () => localStorage.setItem("cm_lang", "en") : undefined, tweak: db => {
    const t = db.student.student_tasks.tasks[2]; Object.assign(t, { released: true });
    db.student.student_appeal_windows = { [t.id]: win }; db.student.student_appeals = list.map((a, i) => Object.assign({ id: "x" + i, task_id: t.id, reason: "other", note: "راجعوا اللوحة", new_grade: null, reply: NO, created_at: ago(10 * (i + 1)), decided_at: ago(5) }, a)); } });
  await studentReady(s.page); const p = s.page, i = k => p.locator(`.nu-nav [data-stab="${k}"]:visible, .hxu-seg [data-stab="${k}"]:visible`).first();
  if (!await i("grades").count()) await i("tasks").click(); await i("grades").click(); await p.waitForSelector('#hxu[data-tab="grades"]'); return s;
}
for (const [size, vp] of [["phone", PHONE], ["desktop", PC]]) test(`${size}: a rejected appeal offers appealing again, and the form shows the earlier answer`, async () => {
  const s = await student([{ status: "rejected" }], { open: true, mode: "auto" }, { vp }), p = s.page;
  try {
    await p.waitForSelector("[data-ap]"); assert.match(await p.innerText(".hxu-ap"), /رُفض تظلمك[\s\S]*أعد التقديم/);
    if (process.env.SHOTS) await p.waitForTimeout(900), await p.screenshot({ path: `${process.env.SHOTS}/stu-${size}-1.png` });
    await p.locator("[data-ap]").click(); await p.waitForSelector(".apv-pv"); assert.match(await p.innerText("#tkOv"), /إعادة تقديم التظلم/); assert.ok((await p.innerText(".apv-pv")).includes(NO)); assert.equal(await p.locator('[name=apR]:checked').inputValue(), "other");
    if (process.env.SHOTS) { await p.waitForTimeout(500); await p.screenshot({ path: `${process.env.SHOTS}/stu-${size}-2.png` }); }
    await p.locator("#apX").click(); assert.equal(await p.innerText("#apOpen"), "إعادة تقديم التظلم"); assert.match(await p.innerText("[data-left]"), /مرتين/);
    if (process.env.SHOTS) { await p.waitForTimeout(500); await p.screenshot({ path: `${process.env.SHOTS}/stu-${size}-3.png` }); }
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("a second appeal is really sent for the same assignment", async () => {
  const s = await student([{ status: "rejected" }], { open: true, mode: "auto" }), p = s.page;
  try {
    await p.locator("[data-ap]").click(); await p.waitForSelector(".apv-pv"); if (await p.locator("#apLink").count()) await p.locator("#apLink").click();
    await p.locator("#apUrl").fill("https://example.com/p.jpg"); await p.locator("#apNote").fill("أرفقت الصورة الناقصة"); await p.locator("#apGo").click();
    await p.waitForFunction(() => !document.querySelector("#apGo")); const c = s.calls.rpc.filter(x => x.name === "student_appeal"); assert.equal(c.length, 1); assert.equal(c[0].args.p_note, "أرفقت الصورة الناقصة");
  } finally { await s.close(); }
});
test("no button while one is waiting, after three, or when closed; a grant brings it back", async () => {
  const R = { status: "rejected" };
  for (const [list, win, n] of [[[{ status: "pending", reply: "" }, R], { open: true }, 0], [[R, R, R], { open: true }, 0], [[R], { open: false, mode: "closed" }, 0], [[R, R, R], { open: true, grant: true }, 1]]) {
    const s = await student(list, win); try { await s.page.waitForTimeout(300); assert.equal(await s.page.locator("[data-ap]").count(), n, JSON.stringify([list.length, win])); } finally { await s.close(); }
  }
});
test("English: the student's wording is translated", async () => {
  const s = await student([{ status: "rejected" }], { open: true, mode: "auto" }, { en: true }), p = s.page;
  try { assert.match(await p.innerText(".hxu-ap"), /Appeal again/); await p.locator("[data-ap]").click(); await p.waitForSelector(".apv-pv"); assert.match(await p.innerText("#tkOv"), /Appeal again[\s\S]*Your earlier appeal was rejected/); await p.locator("#apX").click(); assert.match(await p.innerText("[data-left]"), /two more times/); } finally { await s.close(); }
});

async function staff(tweak, vp = PHONE, o = {}) {
  const s = await open(env, "staff.html?ui=new", { viewport: vp, requests: true, tweak: db => { const t = db.tasks.find(x => x.id === T1); t.released = true; tweak(db, t, db.appeals.find(a => a.id === "a1")); }, ...o }); await staffReady(s.page);
  await s.page.evaluate(() => { const b = document.createElement("a"); b.dataset.sgo = "requests"; document.querySelector(".app").append(b); b.click(); b.remove(); }); await s.page.waitForSelector(".hxr-card, .hxr .nu-emp b"); return s;
}
const old = (a, x) => Object.assign({}, a, { id: "old", status: "rejected", reply: NO, created_at: ago(90), decided_at: ago(80), decided_by: "د. أحمد راشد" }, x);
for (const [size, vp] of [["phone", PHONE], ["desktop", PC]]) test(`${size}: a repeated appeal is marked, with the earlier decision beside it`, async () => {
  const s = await staff((db, t, a) => db.appeals.push(old(a)), vp), p = s.page;
  try {
    const c = p.locator('.hxr-card[data-r="a1"]'); assert.match(await c.innerText(), /تظلّم مُعاد/); assert.ok((await c.locator("[data-past]").innerText()).includes(NO)); assert.equal(await p.locator('.hxr-card[data-r="a2"] [data-past]').count(), 0);
    if (process.env.SHOTS) await p.waitForTimeout(900), await p.screenshot({ path: `${process.env.SHOTS}/staff-${size}-1.png` });
    await c.locator("[data-see]").click(); await p.waitForSelector(".hxr-ev [data-past]"); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
for (const [size, vp] of [["phone", PHONE], ["desktop", PC]]) test(`${size}: appeals closed: the lecturer lets one student appeal again, once`, async () => {
  const s = await staff((db, t, a) => { t.appeal_mode = "closed"; Object.assign(a, old(a, { id: "a1" })); }, vp, { failRpc: ["appeal_grant"] }), p = s.page;
  try {
    const go = async () => { if (!await p.locator(".hxr-old[open]").count()) await p.locator(".hxr-old summary").click(); await p.locator('.hxr-o[data-r="a1"]').click(); await p.waitForSelector(".hxr-ev"); };
    await go(); const b = p.locator(".hxr-ev [data-grant]"); await b.waitFor(); if (process.env.SHOTS) { await b.scrollIntoViewIfNeeded(); await p.waitForTimeout(500); await p.screenshot({ path: `${process.env.SHOTS}/staff-${size}-2.png` }); }
    await b.click(); await p.waitForSelector(".hxr-ev .nu-err:not([hidden])"); s.calls.failRpc.clear(); await b.click(); await p.waitForFunction(() => !document.querySelector(".hxr-ev"));
    const c = s.calls.rpc.filter(x => x.name === "appeal_grant").pop().args; assert.equal(c.tid, T1); assert.ok(c.p_code); assert.match(await p.innerText(".hxr-said"), /فُتح تظلم جديد/);
    await go(); assert.equal(await b.count(), 0);
  } finally { await s.close(); }
});
test("appeals open and attempts left: no need to reopen, and the screen says so", async () => {
  const s = await staff((db, t, a) => Object.assign(a, old(a, { id: "a1" }))), p = s.page;
  try { await p.locator(".hxr-old summary").click(); await p.locator('.hxr-o[data-r="a1"]').click(); await p.waitForSelector(".hxr-ev [data-again-note]"); assert.equal(await p.locator("[data-grant]").count(), 0); } finally { await s.close(); }
});
