// Merging the assignments of two groups into one: the window, its checks, and the joint sheet afterwards.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, mock, VIEWPORTS } = require("./support/harness");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });

const A = "55555555-5555-4555-8555-555555555551", B = "55555555-5555-4555-8555-555555555552", C = "55555555-5555-4555-8555-555555555553";
const MOVED = "122400106";   // now in «ب», graded in both
async function course(o = {}) {
  const s = await open(env, "staff.html", { viewport: o.viewport, init: o.init });
  const base = s.db.tasks[0], sub = (task_id, i, grade) => ({ ...s.db.submissions[0], task_id, student_code: String(122400100 + i), kind: null, url: null, submitted_at: null, grade });
  s.db.tasks = [{ ...base, id: A, title: "المشروع الثاني : الهيكل العظمي جروب أ", grp: "أ", max_grade: 100 }, { ...base, id: B, title: "المشروع الثاني : هيكل عظمي جروب ب", grp: "ب", max_grade: 100, ...o.b },
    { ...base, id: C, title: "رسم الجسم جروب ب", grp: "ب", max_grade: 50 }];
  s.db.submissions = [0, 1, 2, 3, 4, 5, 6].map(i => sub(A, i, 60 + i)).concat([6, 7, 8, 9, 10, 11].map(i => sub(B, i, 80 + i)));
  await s.page.reload({ waitUntil: "load" }); await staffReady(s.page);
  await s.page.evaluate(() => { const st = { v: "course", t: "tasks" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); });
  await s.page.waitForSelector(".tk-cardmenu");
  return s;
}
async function openMerge(page) {
  await page.locator(".card.tk", { hasText: "الهيكل العظمي" }).locator(".tk-cardmenu>summary").click();
  await page.locator(`[data-tkmg="${A}"]:visible`).click();
  await page.waitForSelector('[data-pop="tkmg"].on #mgBox');
}

const SIZES = { "mobile-s": VIEWPORTS["mobile-s"], phone: { width: 411, height: 890 }, "laptop-s": { width: 1169, height: 760 }, desktop: VIEWPORTS.desktop };
for (const vp of Object.keys(SIZES)) test(`merge two groups into one sheet · ${vp}`, async () => {
  const s = await course({ viewport: SIZES[vp] });
  try {
    if (vp === "phone") await s.page.addStyleTag({ content: "html{-webkit-text-size-adjust:130%;text-size-adjust:130%}" });   // Android large text
    await openMerge(s.page);
    assert.equal(await s.page.inputValue("#mgB"), B);   // same project number is offered first
    assert.equal(await s.page.inputValue("#mgT"), "المشروع الثاني : الهيكل العظمي");
    assert.match(await s.page.locator("#mgBox").innerText(), /12 درجة/);
    const seg = s.page.locator(`[data-mgp^="${MOVED}|"]`);
    assert.equal(await seg.count(), 2);
    assert.equal(await s.page.locator(`[data-mgp="${MOVED}|${B}"]`).getAttribute("aria-pressed"), "true");
    await s.page.locator(`[data-mgp="${MOVED}|${A}"]`).click();
    await s.page.fill("#mgT", "");
    await s.page.locator("#mgGo").click();
    assert.match(await s.page.locator("#mgBox .msg.bad").innerText(), /اكتب اسم التكليف الجديد/);
    assert.ok(!s.calls.rpc.some(c => c.name === "merge_tasks"));
    await s.page.fill("#mgT", "الهيكل العظمي");
    assert.equal(await s.page.locator("#mgErr").count(), 0, "the message goes once a name is typed");
    const over = await s.page.evaluate(() => { const b = document.querySelector('[data-pop="tkmg"]'); return b.scrollWidth - b.clientWidth; });
    assert.ok(over <= 1, "no sideways overflow");
    if (process.env.SHOTS) { await s.page.waitForTimeout(500); await s.page.screenshot({ path: `${process.env.SHOTS}/merge-${vp}.png` }); }
    await s.page.locator("#mgGo").click();
    await s.page.waitForFunction(() => /الهيكل العظمي/.test((document.querySelector(".tkh h2") || {}).textContent || ""), null, { timeout: 8000 });
    assert.deepEqual(s.calls.rpc.find(c => c.name === "merge_tasks").args, { p_a: A, p_b: B, p_title: "الهيكل العظمي", p_pick: { [MOVED]: A } });
    await s.page.waitForSelector("input.gin", { state: "attached" });
    const g = await s.page.locator("input[data-g]").evaluateAll(l => Object.fromEntries(l.map(i => [i.dataset.g, i.value])));
    assert.equal(Object.keys(g).length, 12);
    assert.equal(g[MOVED], "66"); assert.equal(g["122400100"], "60"); assert.equal(g["122400111"], "91");
    assert.ok(!(await s.page.locator(".app.ov").count()), "no leftover dim layer");
    if (process.env.SHOTS) { await s.page.waitForTimeout(500); await s.page.screenshot({ path: `${process.env.SHOTS}/sheet-${vp}.png` }); }
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

test("assignments that differ cannot be merged, and the reason is shown", async () => {
  const s = await course({ b: { released: true } });
  try {
    await openMerge(s.page);
    assert.match(await s.page.locator("#mgBox .msg.bad").innerText(), /معلنة/);
    assert.ok(await s.page.locator("#mgGo").isDisabled());
    await s.page.selectOption("#mgB", C);
    assert.match(await s.page.locator("#mgBox .msg.bad").innerText(), /الدرجة العظمى مختلفة/);
    await s.page.locator('[data-pop="tkmg"] .lec-act [data-close]').click();
    await s.page.waitForFunction(() => !document.querySelector('[data-pop="tkmg"].on'));
  } finally { await s.close(); }
});

test("a failed merge keeps the window open with the reason; English is translated", async () => {
  const s = await course({ init: () => localStorage.setItem("cm_lang", "en") });
  try {
    await openMerge(s.page);
    s.calls.failRpc.add("merge_tasks");
    const txt = await s.page.locator('[data-pop="tkmg"]').innerText();
    for (const en of ["Merge two groups' assignments", "New assignment name", "After merging", "Merge assignments"]) assert.ok(txt.includes(en), en);
    await s.page.locator("#mgGo").click();
    await s.page.waitForSelector("#mgBox .msg.bad");
    assert.ok(await s.page.locator("#mgGo").isEnabled());
    assert.equal(s.db.tasks.length, 3);
    if (process.env.SHOTS) await s.page.screenshot({ path: `${process.env.SHOTS}/en.png` });
  } finally { await s.close(); }
});

test("tasks for the whole class do not offer merging", async () => {
  const s = await course({ b: { grp: null } });
  try {
    s.db.tasks = s.db.tasks.filter(t => t.id !== C);
    await s.page.reload({ waitUntil: "load" }); await staffReady(s.page);
    await s.page.evaluate(() => { const st = { v: "course", t: "tasks" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); });
    await s.page.waitForSelector(".tk-cardmenu");
    assert.equal(await s.page.locator("[data-tkmg]").count(), 0);
  } finally { await s.close(); }
});
