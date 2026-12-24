// Merging the assignments of two groups in the new look: opened from the assignment page and from «all assignments».
const test = require("node:test"), assert = require("node:assert/strict");
const { boot, open, staffReady, goTask } = require("./support/harness");
let env; test.before(async () => { env = await boot(); }); test.after(async () => { await env.close(); });
const A = "55555555-5555-4555-8555-555555555551", B = "55555555-5555-4555-8555-555555555552", C = "55555555-5555-4555-8555-555555555553", MOVED = "122400106";
async function start(vp, o = {}) {
  const s = await open(env, "staff.html?ui=new", { viewport: vp, init: o.init, tweak: db => { const base = db.tasks[0], b0 = db.submissions[0], sub = (task_id, i, grade) => ({ ...b0, task_id, student_code: String(122400100 + i), kind: null, url: null, submitted_at: null, grade });
    db.tasks = [{ ...base, id: A, title: "المشروع الثاني : الهيكل العظمي جروب أ", grp: "أ", max_grade: 100 }, { ...base, id: B, title: "المشروع الثاني : هيكل عظمي جروب ب", grp: "ب", max_grade: 100 }, { ...base, id: C, title: "رسم الجسم جروب ب", grp: "ب", max_grade: 50 }];
    db.submissions = [0, 1, 2, 3, 4, 5, 6].map(i => sub(A, i, 60 + i)).concat([6, 7, 8, 9, 10, 11].map(i => sub(B, i, 80 + i))); } });
  if (vp.width < 500) await s.page.addStyleTag({ content: "html{-webkit-text-size-adjust:130%;text-size-adjust:130%}" });
  await staffReady(s.page); return s;
}
const D = ".nu-dlg[open] .hxt-mg";
const fromPage = async p => { await goTask(p, A); await p.locator("details.dd:has(#tkMerge)>summary").click(); await p.locator("#tkMerge").click(); await p.waitForSelector(D); };
for (const [name, vp] of [["phone", { width: 411, height: 771 }], ["small", { width: 320, height: 640 }], ["desktop", { width: 1169, height: 760 }]]) test(`${name}: two groups become one sheet`, async () => {
  const s = await start(vp), p = s.page;
  try {
    await fromPage(p);
    assert.equal(await p.inputValue(D + " [data-mb]"), B); assert.equal(await p.inputValue(D + " [data-mt]"), "المشروع الثاني : الهيكل العظمي");
    assert.match(await p.locator(D).innerText(), /12 درجة/); assert.equal(await p.locator(`${D} [data-mp="${MOVED}|${B}"]`).getAttribute("aria-pressed"), "true");
    await p.locator(`${D} [data-mp="${MOVED}|${A}"]`).click(); await p.fill(D + " [data-mt]", ""); await p.locator(D + " [type=submit]").click();
    assert.match(await p.locator(D + " .nu-err").innerText(), /اكتب اسم التكليف الجديد/); assert.ok(!s.calls.rpc.some(c => c.name === "merge_tasks"));
    await p.fill(D + " [data-mt]", "الهيكل العظمي"); assert.equal(await p.locator(D + " .nu-err:visible").count(), 0);
    assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll(".nu-dlg[open],.nu-dlg[open] *")].filter(e => e.scrollWidth > e.clientWidth + 1 && !/^(SELECT|INPUT|SVG|PATH)$/i.test(e.tagName) && getComputedStyle(e).display !== "inline").map(e => e.className || e.tagName)), []);
    if (process.env.SHOTS) { await p.waitForTimeout(400); await p.locator(D + " [data-mb]").scrollIntoViewIfNeeded(); await p.screenshot({ path: `${process.env.SHOTS}/m-${name}.png` }); await p.locator(D + " [type=submit]").scrollIntoViewIfNeeded(); await p.screenshot({ path: `${process.env.SHOTS}/m-${name}-end.png` }); }
    await p.locator(D + " [type=submit]").click(); await p.waitForSelector(D, { state: "detached" });
    assert.deepEqual(s.calls.rpc.find(c => c.name === "merge_tasks").args, { p_a: A, p_b: B, p_title: "الهيكل العظمي", p_pick: { [MOVED]: A } });
    await p.waitForFunction(() => [...document.querySelectorAll("h1,h2")].some(h => h.textContent.includes("الهيكل العظمي") && !h.textContent.includes("المشروع"))); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("what differs is explained, a failure keeps the window open, and English is complete", async () => {
  const s = await start({ width: 1169, height: 760 }, { init: 'localStorage.setItem("cm_lang","en")' }), p = s.page;
  try {
    await fromPage(p); const txt = await p.locator(".nu-dlg[open]").innerText(); for (const en of ["Merge two groups' assignments", "New assignment name", "After merging", "Merge assignments", "Assignment of group"]) assert.ok(txt.includes(en), en);
    await p.selectOption(D + " [data-mb]", C); assert.ok(await p.locator(D + " .hxt-rw").isVisible()); assert.ok(await p.locator(D + " [type=submit]").isDisabled());
    await p.selectOption(D + " [data-mb]", B); s.calls.failRpc.add("merge_tasks"); await p.locator(D + " [type=submit]").click(); await p.waitForSelector(D + " .nu-err:visible"); assert.ok(await p.locator(D + " [type=submit]").isEnabled()); assert.equal(s.db.tasks.length, 3);
  } finally { await s.close(); }
});
test("the menu of «all assignments» on a computer opens the same window", async () => {
  const s = await start({ width: 1440, height: 900 }), p = s.page;
  try {
    await p.locator('[data-sgo="tasks"]:visible').first().click(); await p.locator(`.hxt-list [data-row="${A}"]`).first().click(); await p.locator(".hxt-pane .hxt-mn>summary").click(); await p.locator('.hxt-pane [data-m="merge"]').click(); await p.waitForSelector(D);
    assert.equal(await p.inputValue(D + " [data-mb]"), B); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
