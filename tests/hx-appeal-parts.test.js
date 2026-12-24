// New look: accepting an appeal on a split assignment edits each sub-project's grade, and the total follows them.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, mock } = require("./support/harness");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const SIZES = { phone: { width: 411, height: 860 }, small: { width: 320, height: 640 }, desktop: { width: 1169, height: 760 } };
const LONG = "اللوحة الثانية: القطاعات الرأسية والتفاصيل التنفيذية";

async function reqs(viewport, o = {}) {
  const s = await open(env, "staff.html?ui=new" + (o.lang === "en" ? "&lang=en" : ""), { viewport, requests: true, ...o }), db = s.db, a = db.appeals[0], t = db.tasks.find(x => x.id === mock.T2);
  Object.assign(t, { released: true, parts: [{ name: "اللوحة الأولى", max: 20 }, { name: LONG, max: 20 }] }); db.appeals = [Object.assign(a, { id: "sp", task_id: t.id, task: t.title, max: 40, cur_grade: 30, old_grade: 30 })];
  db.submissions.push({ task_id: t.id, student_code: a.student_code, kind: null, url: null, note: "", submitted_at: null, late: false, version: 0, grade: 30, bonus: 0, feedback: "", parts: [12, 18] });
  await staffReady(s.page); if (o.zoom) await s.page.addStyleTag({ content: "html{-webkit-text-size-adjust:130%;text-size-adjust:130%}" });
  await s.page.evaluate(() => { const b = document.createElement("a"); b.dataset.sgo = "requests"; document.querySelector(".app").append(b); b.click(); b.remove(); });
  await s.page.waitForSelector('.hxr-card[data-r="sp"]'); return s;
}
const sent = s => s.calls.rpc.filter(x => x.name === "appeal_decide").map(x => x.args);
const vals = w => w.locator("[data-part]").evaluateAll(l => l.map(i => i.value));
const spill = w => w.evaluate(e => { const b = e.getBoundingClientRect(); return [...e.querySelectorAll(".hxr-f *, footer *, .hxr-go *")].filter(x => { const r = x.getBoundingClientRect(); return r.width && (r.left < b.left - 1 || r.right > b.right + 1); }).map(x => x.outerHTML.slice(0, 90)); });

for (const [size, vp] of Object.entries(SIZES)) for (const lang of size === "desktop" ? ["ar"] : ["ar", "en"]) test(`${size} ${lang}: one field per sub-project, the total is only shown, and the parts are sent`, async () => {
  const s = await reqs(vp, { zoom: size !== "desktop", lang });
  try {
    await s.page.locator('[data-r="sp"] [data-ok]').click(); const d = s.page.locator(".nu-dlg"), ok = d.locator("footer .pri"), sum = d.locator("[data-sum]");
    await d.locator("[data-part]").first().waitFor(); assert.deepEqual(await vals(d), ["12", "18"]); assert.equal(await sum.innerText(), "30 / 40"); assert.equal(await d.locator("[data-grade]").count(), 0);
    await d.locator("[data-part='0']").fill("21"); assert.equal(await d.locator("[data-part='0']").getAttribute("aria-invalid"), "true"); await ok.click(); assert.match(await d.locator(".nu-err").innerText(), /اللوحة الأولى/); assert.equal(sent(s).length, 0); assert.deepEqual(await vals(d), ["21", "18"]);
    await d.locator("[data-part='0']").fill(""); await d.locator("[data-part='1']").fill(""); await ok.click(); assert.ok((await d.locator(".nu-err").innerText()).trim()); assert.equal(sent(s).length, 0);
    await d.locator("[data-part='0']").fill("١٥٫٥"); await d.locator("[data-part='0']").press("Enter"); assert.equal(await s.page.evaluate(() => document.activeElement.dataset.part), "1"); await d.locator("[data-part='1']").fill("18"); assert.equal(await sum.innerText(), "33.5 / 40");
    assert.deepEqual(await spill(d), []); if (process.env.SHOT) await s.page.screenshot({ path: `${process.env.SHOT}/ap-${size}-${lang}.png` });
    await ok.click(); await s.page.waitForFunction(() => !document.querySelector(".nu-dlg")); assert.deepEqual(sent(s), [{ aid: "sp", p_accept: true, p_grade: 33.5, p_reply: "", p_parts: [15.5, 18] }]);
    assert.match(await s.page.locator(".hxr-said").innerText(), /33\.5/); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
for (const size of ["phone", "desktop"]) test(`${size}: beside the attachment the same fields are used, and a failed save keeps them`, async () => {
  const s = await reqs(SIZES[size], { zoom: size === "phone", failRpc: ["appeal_decide"] });
  try {
    await s.page.locator('[data-r="sp"] [data-see]').first().click(); const w = s.page.locator(".hxr-ev"); await w.locator("[data-part]").first().waitFor(); await w.locator("[data-part='1']").fill("20");
    assert.match(await w.locator("[data-want]").innerText(), /32 \/ 40/); assert.match(await w.locator("[data-yes]").innerText(), /32 \/ 40/); assert.deepEqual(await spill(w), []);
    if (process.env.SHOT) { await w.locator("[data-sum]").scrollIntoViewIfNeeded(); await s.page.screenshot({ path: `${process.env.SHOT}/see-${size}.png` }); }
    await w.locator("[data-yes]").click(); await w.locator("[data-sure]").click(); await w.locator(".nu-err:not([hidden])").waitFor(); assert.deepEqual(await vals(w), ["12", "20"]); assert.match(await w.locator("[data-sum]").innerText(), /32/);
    s.calls.failRpc.clear(); await w.locator("[data-yes]").click(); await w.locator("[data-sure]").click(); await s.page.waitForFunction(() => !document.querySelector(".hxr-ev")); assert.deepEqual(sent(s).pop().p_parts, [12, 20]);
  } finally { await s.close(); }
});
test("rejecting an appeal on a split assignment sends no grades", async () => {
  const s = await reqs(SIZES.phone);
  try {
    await s.page.locator('[data-r="sp"] .hm-mn summary').click(); await s.page.locator('[data-r="sp"] [data-no]').click(); const d = s.page.locator(".nu-dlg"); await d.locator("textarea").fill("الدرجات صحيحة"); await d.locator("footer .dng").click(); await s.page.waitForFunction(() => !document.querySelector(".nu-dlg"));
    assert.deepEqual(sent(s), [{ aid: "sp", p_accept: false, p_grade: null, p_reply: "الدرجات صحيحة" }]);
  } finally { await s.close(); }
});
