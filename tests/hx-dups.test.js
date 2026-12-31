// One student listed twice (a temporary number, then the real one): the hint above the list, the merge window, and the way in from the student's account.
const test = require("node:test"), assert = require("node:assert/strict");
const { boot, open, staffReady, mock } = require("./support/harness");
const { CID } = mock; let env; test.before(async () => { env = await boot(); }); test.after(async () => { await env.close(); });
const TMP = "9000005", REAL = "122601199", D = ".nu-dlg[open] .hxp-mg";
async function start(vp, o = {}) {
  const s = await open(env, "staff.html?ui=new", { viewport: vp, requests: true, feed: true, init: o.en ? () => { localStorage.setItem("cm_lang", "en"); localStorage.setItem("cm_course", "11111111-1111-4111-8111-111111111111"); } : () => localStorage.setItem("cm_course", "11111111-1111-4111-8111-111111111111"), tweak: db => {
    const e = db.enrollments[0], t = db.tasks.filter(x => x.course_id === e.course_id), b = db.submissions[0], sub = (i, student_code, grade) => ({ ...b, task_id: t[i].id, student_code, kind: null, url: null, submitted_at: null, grade });
    db.enrollments.push({ ...e, student_code: TMP, name: "لميس يحيي مصطفى", grp: "أ", source: "" }, { ...e, student_code: REAL, name: "لميس يحي مصطفى على على الدين", grp: "", source: "form" });
    db.submissions.push(sub(0, TMP, 7), sub(0, REAL, 7), sub(1, TMP, 6), ...(o.clash ? [sub(1, REAL, 4)] : [])); db.dups = o.none ? [] : [{ from: TMP, from_name: "لميس يحيي مصطفى", into: REAL, into_name: "لميس يحي مصطفى على على الدين", odd: true }]; } });
  if (vp.width < 500) await s.page.addStyleTag({ content: "html{-webkit-text-size-adjust:130%;text-size-adjust:130%}" });
  await staffReady(s.page); await s.page.evaluate(() => { const st = { v: "course", t: "students", sv: "students" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); }); await s.page.waitForSelector("#hxp"); await s.page.waitForTimeout(300); return s;
}
const sent = (s, n) => s.calls.rpc.filter(x => x.name === n).map(x => x.args), shot = async (p, n) => { if (process.env.SHOTS) { await p.waitForTimeout(400); await p.screenshot({ path: `${process.env.SHOTS}/${n}.png` }); } };
const tight = p => p.evaluate(() => [...document.querySelectorAll(".nu-dlg[open],.nu-dlg[open] *,.hxp-du,.hxp-du *")].filter(e => e.scrollWidth > e.clientWidth + 1 && !/^(SELECT|INPUT|SVG|PATH)$/i.test(e.tagName) && getComputedStyle(e).display !== "inline").map(e => e.className || e.tagName));

for (const [name, vp] of [["phone", { width: 411, height: 771 }], ["small", { width: 320, height: 640 }], ["desktop", { width: 1169, height: 760 }]]) test(`${name}: the two names are suggested, reviewed, and become one`, async () => {
  const s = await start(vp, { clash: true }), p = s.page; try {
    await p.waitForSelector(".hxp-du"); assert.match(await p.locator(".hxp-du").innerText(), /9000005[\s\S]*122601199/); assert.deepEqual(await tight(p), []); await shot(p, `d-${name}-1`);
    await p.locator("[data-dup]").click(); await p.waitForSelector(D + " [data-mk]"); const t = await p.locator(D).innerText(); assert.match(t, /يبقى في الكشف\s+لميس يحي مصطفى على على الدين/); assert.match(t, /الدرجات: درجتان/); assert.match(t, /المجموعة: أ/);
    assert.ok(await p.locator(D + " [type=submit]").isDisabled(), "two different marks wait for a choice"); assert.deepEqual(await tight(p), []); await shot(p, `d-${name}-2`);
    await p.locator(`${D} [data-mk$="|${TMP}"]`).click(); await p.locator(D + " [type=submit]").scrollIntoViewIfNeeded(); await shot(p, `d-${name}-3`); await p.locator(D + " [type=submit]").click(); await p.waitForSelector(D, { state: "detached" }); await p.waitForTimeout(400);
    const c = sent(s, "merge_student"); assert.equal(c.length, 1); assert.equal(c[0].p_from, TMP); assert.equal(c[0].p_into, REAL); assert.deepEqual(Object.values(c[0].p_pick), [TMP]); assert.equal(c[0].cid, CID);
    assert.equal(await p.locator(".hxp-du").count(), 0); assert.equal(await p.locator("#hxp .hxp-r", { hasText: "لميس" }).count(), 1); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("two people: not merged, and not suggested again", async () => {
  const s = await start({ width: 411, height: 771 }), p = s.page; try { await p.locator("[data-dup]").click(); await p.waitForSelector(D); await p.locator(D + " [data-two]").click(); await p.waitForSelector(D, { state: "detached" }); await p.waitForTimeout(400); assert.equal(sent(s, "student_dup_skip").length, 1); assert.equal(sent(s, "merge_student").length, 0); assert.equal(await p.locator(".hxp-du").count(), 0); assert.equal(await p.locator("#hxp .hxp-r", { hasText: "لميس" }).count(), 2); } finally { await s.close(); }
});
test("without a suggestion: from the account window, the real number is kept, the other can be, and a failure stays in the window", async () => {
  const s = await start({ width: 1169, height: 760 }, { none: true }), p = s.page; try {
    assert.equal(await p.locator(".hxp-du").count(), 0); await p.locator(`#hxp [data-p="${REAL}"]`).click(); await p.locator("dialog[open]").getByText("الحساب والإزالة").click(); await p.locator("dialog[open] [data-mrg]").waitFor(); await shot(p, "d-account"); await p.locator("dialog[open] [data-mrg]").click(); await p.waitForSelector(D);
    assert.ok(await p.locator(D + " [type=submit]").isDisabled()); await p.selectOption(D + " [data-mo]", TMP); await p.waitForFunction(d => !document.querySelector(d + " [type=submit]").disabled, D); assert.equal(await p.locator(D + " .hxp-mw.ok span bdi").innerText(), REAL);
    await p.locator(D + " [data-swap]").click(); await p.waitForFunction(d => !document.querySelector(d + " [type=submit]").disabled, D); assert.equal(await p.locator(D + " .hxp-mw.ok span bdi").innerText(), TMP); await p.locator(D + " [data-swap]").click(); await p.waitForFunction(d => !document.querySelector(d + " [type=submit]").disabled, D);
    s.calls.failRpc.add("merge_student"); await p.locator(D + " [type=submit]").click(); await p.waitForSelector(D + " .nu-err:visible"); assert.ok(await p.locator(D + " [type=submit]").isEnabled()); s.calls.failRpc.clear(); await p.locator(D + " [type=submit]").click(); await p.waitForSelector(D, { state: "detached" }); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("English is complete, and a database without the new functions changes nothing on the screen", async () => {
  let s = await start({ width: 1169, height: 760 }, { en: true, clash: true }); try { await s.page.locator("[data-dup]").click(); await s.page.waitForSelector(D + " [data-mk]"); const t = (await s.page.locator(".nu-dlg[open]").innerText()).replace(/لميس[^\n]*|أ|[^\n]*تصميم[^\n]*/g, ""); for (const x of ["Stays in the list", "After merging", "Two different marks", "They are two people"]) assert.ok(t.includes(x), x); } finally { await s.close(); }
  s = await open(env, "staff.html?ui=new", { requests: true, feed: true, failRpc: ["student_dups"], init: () => localStorage.setItem("cm_course", "11111111-1111-4111-8111-111111111111") }); try { await staffReady(s.page); await s.page.evaluate(() => { const st = { v: "course", t: "students", sv: "students" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); }); await s.page.waitForSelector("#hxp .hxp-r"); await s.page.waitForTimeout(300); assert.equal(await s.page.locator(".hxp-du,dialog[open]").count(), 0); assert.deepEqual(s.errors, []); } finally { await s.close(); }
});
