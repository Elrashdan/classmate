// Password-reset requests: one designed card in the course page and in the bell, a row in Today, and the link of the phone alert.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, mock } = require("./support/harness");
let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const CID = mock.CID;
const SIZES = { phone: { width: 411, height: 914 }, desktop: { width: 1169, height: 800 } };
const R1 = "b9c70211-0000-4000-8000-000000000001", R2 = "0a1b2c33-0000-4000-8000-000000000002";
async function at(viewport, hash = "", ui = "new") {
  const s = await open(env, "staff.html?ui=" + ui + hash, { viewport, requests: true, tweak: db => {
    const e = db.enrollments[0], f = db.enrollments[1], own = db.courses.slice(0, 2), t = new Date(Date.now() - 4 * 6e4).toISOString();
    db.resets = [[R1, e], [R2, f]].map(([id, x]) => ({ id, student_code: x.student_code, name: x.name, device_label: "Firefox · Windows", created_at: t }));
    const it = (c, r) => ({ kind: "reset", course_id: c.id, course: c.name, ref: r.id, title: r.name, code: r.student_code, device: r.device_label, n: 1, since: t });
    db.feed = { mine: [it(own[0], db.resets[0]), it(own[1], db.resets[0]), it(own[0], db.resets[1])], notes: [], unread: 0, dept: [], admin: {} };
  } });
  await staffReady(s.page); return s;
}
const fits = p => p.evaluate(() => [...document.querySelectorAll(".nu-rs, .nu-rs *")].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline").map(e => e.className || e.tagName));
const decided = s => s.calls.rpc.filter(x => x.name === "decide_reset").map(x => x.args);

for (const [size, vp] of Object.entries(SIZES)) test(`${size}: the bell counts a request once, shows its check number, and approves it`, async () => {
  const s = await at(vp), p = s.page;
  try {
    await p.waitForFunction(() => /2/.test((document.querySelector("#bellBtn .dot") || {}).textContent || ""));
    await p.click("#bellBtn"); await p.waitForSelector("#bellPop .nu-rs article"); assert.equal(await p.locator("#bellPop [data-rs]").count(), 2);
    const c = p.locator(`#bellPop [data-rs="${R1}"]`), t = await c.innerText(); assert.match(t, /B9C702/); assert.ok(s.db.courses.slice(0, 2).every(x => t.includes(x.name)), "both courses are named"); assert.deepEqual(await fits(p), []);
    await c.locator("[data-rsok]").click(); await p.waitForFunction(() => document.querySelectorAll("#bellPop [data-rs]").length === 1); assert.deepEqual(decided(s), [{ rid: R1, p_ok: true }]);
    s.db.resets = []; await p.locator(`#bellPop [data-rs="${R2}"] [data-rsno]`).click(); await p.waitForFunction(() => !document.querySelector("#bellPop [data-rs]")); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("Today lists it first and opens the bell", async () => {
  const s = await at(SIZES.phone), p = s.page;
  try { await p.evaluate(() => { const b = document.createElement("a"); b.dataset.sgo = "home"; document.querySelector(".app").append(b); b.click(); b.remove(); }); await p.waitForSelector('.hxd-r[data-k="reset"]'); assert.equal(await p.locator(".hxd-t .hxd-r").first().getAttribute("data-k"), "reset"); await p.click('.hxd-r[data-k="reset"]'); await p.waitForSelector("#bellPop .nu-rs"); } finally { await s.close(); }
});
test("the phone alert's link opens the bell, now or in a page already open", async () => {
  const s = await at(SIZES.phone, "#reset=" + R1), p = s.page;
  try {
    await p.waitForSelector(`#bellPop [data-rs="${R1}"]`); assert.equal(await p.evaluate(() => location.hash), ""); await p.click("#bellX");
    await p.evaluate(h => { location.hash = h; }, "#reset=" + R2); await p.waitForFunction(() => { const b = document.querySelector("#bellPop"); return b && !b.hidden; }); assert.equal(await p.evaluate(() => location.hash), ""); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
for (const [size, vp] of Object.entries(SIZES)) test(`${size}: the course page shows the same card; a failed answer keeps it`, async () => {
  const s = await at(vp), p = s.page;
  try {
    await p.evaluate(() => { const b = document.createElement("a"); b.dataset.sgo = "courses"; document.querySelector(".app").append(b); b.click(); b.remove(); }); await p.locator(`.hxs-c[data-c="${CID}"] [data-open]`).first().click();
    await p.waitForSelector("#rsReqs .nu-rs article"); assert.deepEqual(await fits(p), []); const c = p.locator(`#rsReqs [data-rs="${R1}"]`);
    const [a, b] = await c.locator(".a button").evaluateAll(l => l.map(x => x.getBoundingClientRect())); assert.ok(Math.abs(a.width - b.width) < 1 && a.top === b.top && a.height >= 40, "two equal buttons on one line");
    await p.route(/rpc\/decide_reset/, r => r.fulfill({ status: 503, contentType: "application/json", body: '{"message":"down"}' })); await c.locator("[data-rsok]").click(); await p.waitForFunction(() => !document.querySelector("#rsReqs [aria-busy]")); assert.equal(await c.count(), 1); assert.ok(await c.locator("[data-rsok]").isEnabled());
    await p.unroute(/rpc\/decide_reset/); await c.locator("[data-rsno]").click(); await p.waitForFunction(id => !document.querySelector(`#rsReqs [data-rs="${id}"]`), R1); assert.deepEqual(decided(s).pop(), { rid: R1, p_ok: false });
  } finally { await s.close(); }
});
test("the old look still opens the request", async () => {
  const s = await at(SIZES.desktop, "", "old"), p = s.page;
  try { await p.click("#bellBtn"); await p.waitForSelector("#bellPop .bl-it"); assert.match(await p.locator("#bellPop").innerText(), /استعادة كلمة السر/); assert.equal(await p.locator("#bellPop .bl-it").count(), 2); } finally { await s.close(); }
});
