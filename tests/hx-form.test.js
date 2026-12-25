// New assignment and editing one, in the new look: what is sent, once, and that nothing typed is lost.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, goTask, mock } = require("./support/harness");
const { pressAll } = require("./support/press");
const { T2, T3, CID } = mock;

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const SIZES = { phone: { width: 390, height: 844 }, tablet: { width: 834, height: 1194 }, wide: { width: 1194, height: 834 }, desktop: { width: 1440, height: 900 } };
const wait = p => p.waitForSelector(".hxf [data-k=title]");
async function form(size, o = {}) {
  const s = await open(env, "staff.html?ui=new", { viewport: SIZES[size], ...o }); await staffReady(s.page);
  await s.page.locator('.nu-list [data-sgo="tasks"]').click(); await s.page.waitForSelector(".hxt-row");
  await s.page.evaluate(() => document.querySelector('[data-sgo="new"]').click()); await wait(s.page); await s.page.waitForSelector(".hxf:not([data-wait])"); return s;
}
const title = (s, t = "اسكتشات الأسبوع الرابع") => s.page.locator(".hxf [data-k=title]").fill(t);
const home = s => s.page.locator('.hxf [data-place="home"]').click();
const sent = (s, n) => s.calls.rpc.filter(x => x.name === n).map(x => x.args);
const publish = async (s, size) => {
  await s.page.locator(".hxf [data-pub]:visible").first().click();
  if (size === "desktop" || size === "wide") await s.page.locator(".hxf [data-yes]").dblclick();
  else await s.page.locator(".nu-dlg:last-of-type .nu-sw button").press("Enter");
};

for (const size of Object.keys(SIZES)) test(`${size}: publish creates it once and shows it first`, async () => {
  const s = await form(size);
  try {
    await title(s); await home(s); await publish(s, size);
    await s.page.waitForSelector(".hxf", { state: "detached" }); await s.page.waitForSelector(".hxt-row");
    const c = sent(s, "create_task"); assert.equal(c.length, 1); assert.equal(c[0].p_title, "اسكتشات الأسبوع الرابع"); assert.equal(c[0].cid, CID); assert.equal(c[0].p_mode, "submit"); assert.equal(c[0].p_late, "accept"); assert.equal(c[0].p_grp, null);
    const due = new Date(c[0].p_due), want = new Date(Date.now() + 7 * 864e5); assert.deepEqual([due.getDate(), due.getHours(), due.getMinutes()], [want.getDate(), 23, 59]);
    assert.equal(sent(s, "set_task_place")[0].p_home, true);
    await s.page.waitForFunction(() => /الأسبوع الرابع/.test((document.querySelector(".hxt-row") || {}).innerText || "")); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("nothing is sent until it is complete, and the missing field says so", async () => {
  const s = await form("desktop");
  try {
    await s.page.locator(".hxf [data-pub]:visible").first().click(); assert.match(await s.page.locator(".hxf [data-e=title]").innerText(), /اكتب عنوان/);
    assert.equal(await s.page.evaluate(() => document.activeElement.dataset.k), "title");
    await title(s); await s.page.locator(".hxf [data-pub]:visible").first().click(); assert.match(await s.page.locator(".hxf [data-e=day]").innerText(), /يوم/); assert.equal(sent(s, "create_task").length, 0);
  } finally { await s.close(); }
});
test("parts must be complete", async () => {
  const s = await form("desktop");
  try {
    await title(s); await home(s); await s.page.locator('.hxf [data-type="parts"]').click();
    const n = s.page.locator(".hxf [data-pn]"), m = s.page.locator(".hxf [data-pm]"); assert.equal(await n.count(), 2);
    await n.nth(0).fill("الاسكتش"); await n.nth(1).fill(""); await m.nth(0).fill("30"); await m.nth(1).fill("٧٠"); assert.equal(await s.page.locator(".hxf [data-k=max]").inputValue(), "100");
    await s.page.locator(".hxf [data-pub]:visible").first().click(); assert.equal(await n.nth(1).getAttribute("aria-invalid"), "true"); assert.equal(sent(s, "create_task").length, 0);
    await n.nth(1).fill("النهائي"); await publish(s, "desktop"); await s.page.waitForSelector(".hxf", { state: "detached" });
    assert.deepEqual(sent(s, "set_task_parts")[0].p_parts, [{ name: "الاسكتش", max: 30 }, { name: "النهائي", max: 70 }]); assert.equal(sent(s, "create_task")[0].p_max, 100);
  } finally { await s.close(); }
});
for (const size of ["phone", "desktop"]) test(`${size}: due date comes from the calendar`, async () => {
  const s = await form(size);
  try {
    await title(s); await home(s); const box = size === "phone" ? ".nu-dlg" : ".hxf-cal"; if (size === "phone") await s.page.locator(".hxf [data-due]").click();
    await s.page.locator(`${box} button[aria-label="الشهر التالي"]`).click(); await s.page.locator(`${box} [data-day="4"]`).click(); await s.page.locator(`${box} [data-time="21:00"]`).click();
    if (size === "phone") { await s.page.locator(".nu-dlg [data-ok]").click(); await s.page.waitForSelector(".nu-dlg", { state: "detached" }); }
    await publish(s, size); await s.page.waitForSelector(".hxf", { state: "detached" });
    /* the calendar opens on the month of the default due date, a week from today */ const n = new Date(); n.setDate(n.getDate() + 7); const want = new Date(n.getFullYear(), n.getMonth() + 1, 4, 21, 0); assert.equal(sent(s, "create_task")[0].p_due, want.toISOString());
  } finally { await s.close(); }
});
test("a project done in class sends its day and the absent rule", async () => {
  const s = await form("phone");
  try {
    await title(s); await s.page.locator(".hxf [data-day-pick]").click(); await s.page.locator(".nu-dlg [data-pre]").first().click(); await s.page.locator(".nu-dlg [data-ok]").click(); await s.page.waitForSelector(".nu-dlg", { state: "detached" });
    await s.page.locator('.hxf [data-sw="refuse"]').click(); await s.page.locator('.hxf [data-sw="late"]').click(); await publish(s, "phone"); await s.page.waitForSelector(".hxf", { state: "detached" });
    assert.match(sent(s, "set_task_present_day")[0].p_day, /^\d{4}-\d\d-\d\d$/); assert.equal(sent(s, "set_task_absent_rule")[0].p_rule, "refuse"); assert.equal(sent(s, "create_task")[0].p_late, "close"); assert.equal(sent(s, "set_task_place").length, 0);
  } finally { await s.close(); }
});
test("recorded by hand: no notification is promised and the mode is sent", async () => {
  const s = await form("desktop");
  try {
    await title(s); await home(s); await s.page.locator('.hxf [data-type="manual"]').click(); await s.page.locator(".hxf [data-pub]:visible").first().click(); assert.doesNotMatch(await s.page.locator(".hxf-ask").innerText(), /إشعار إلى/);
    await s.page.locator(".hxf [data-yes]").click(); await s.page.waitForSelector(".hxf", { state: "detached" }); const c = sent(s, "create_task")[0]; assert.equal(c.p_mode, "manual"); assert.equal(c.p_due, null); assert.equal(c.p_late, "accept");
  } finally { await s.close(); }
});
test("what to do, the group and a deduction for one student are sent", async () => {
  const s = await form("phone");
  try {
    await title(s); await home(s); await s.page.locator(".hxf [data-course]").click(); await s.page.locator('.nu-dlg [data-g="أ"]').first().click(); await s.page.waitForSelector(".nu-dlg", { state: "detached" });
    await s.page.locator(".hxf-more>summary").click(); await s.page.locator(".hxf [data-k=details]").fill("لوحة 50×70"); await s.page.locator('.hxf [data-sw="minus"]').click(); await s.page.locator(".hxf [data-k=amt]").fill("2"); await s.page.locator(".hxf [data-k=why]").fill("تأخير"); await s.page.locator(".hxf [data-mc]").first().check();
    await publish(s, "phone"); await s.page.waitForSelector(".hxf", { state: "detached" }); const c = sent(s, "create_task")[0]; assert.equal(c.p_grp, "أ"); assert.equal(c.p_details, "لوحة 50×70");
    const m = sent(s, "set_task_minus")[0]; assert.deepEqual(Object.values(m.p_minus), [2]); assert.equal(m.p_note, "تأخير");
  } finally { await s.close(); }
});
test("ticking a student for a deduction never moves the list under the finger", async () => {
  const s = await form("phone");
  try {
    await s.page.locator(".hxf-more>summary").click(); await s.page.locator('.hxf [data-sw="minus"]').click(); const names = () => s.page.evaluate(() => [...document.querySelectorAll(".hxf [data-mc]")].map(e => e.dataset.mc)), before = await names();
    const top = () => s.page.evaluate(() => document.querySelector(".hxf-ml").scrollTop); await s.page.evaluate(() => { document.querySelector(".hxf-ml").scrollTop = 120; }); const y = await top(); assert.ok(y > 50);
    await s.page.evaluate(() => document.querySelectorAll(".hxf [data-mc]")[5].click()); assert.deepEqual(await names(), before); assert.equal(await top(), y); assert.equal(await s.page.locator(".hxf [data-mv]").count(), 1);
  } finally { await s.close(); }
});
for (const size of ["phone", "desktop"]) test(`${size}: publishing offline keeps the form`, async () => {
  const s = await form(size, { failRpc: ["create_task"] });
  try {
    await title(s); await home(s); await publish(s, size); await s.page.waitForSelector(".hxf-err:not([hidden])"); assert.equal(await s.page.locator(".hxf [data-k=title]").inputValue(), "اسكتشات الأسبوع الرابع");
    assert.equal(await s.page.locator("body").evaluate(b => /أُضيف التكليف/.test(b.innerText)), false); assert.equal(await s.page.locator(".hxf [data-pub]:visible").first().isEnabled(), true);
  } finally { await s.close(); }
});
test("a second try after a half-done save finishes the same assignment", async () => {
  const s = await form("desktop", { failRpc: ["set_task_parts"] });
  try {
    await title(s); await home(s); await s.page.locator('.hxf [data-type="parts"]').click(); await s.page.locator(".hxf [data-pn]").nth(0).fill("أول"); await s.page.locator(".hxf [data-pn]").nth(1).fill("ثانٍ");
    await publish(s, "desktop"); await s.page.waitForSelector(".hxf-err:not([hidden])"); s.calls.failRpc.clear(); await publish(s, "desktop"); await s.page.waitForSelector(".hxf", { state: "detached" });
    assert.equal(sent(s, "create_task").length, 1); assert.equal(sent(s, "update_task").length, 1);
  } finally { await s.close(); }
});
for (const how of ["the close button", "the back button", "Escape"]) test(`leaving with text asks first: ${how}`, async () => {
  const s = await form("phone"), go = () => how === "Escape" ? s.page.keyboard.press("Escape") : how === "the back button" ? s.page.evaluate(() => history.back()) : s.page.locator(".hxf [data-close]").click();
  try {
    await title(s); await go(); await s.page.locator(".nu-dlg", { hasText: "تتجاهل" }).waitFor(); await s.page.getByRole("button", { name: "أكمل الكتابة" }).click(); await s.page.waitForSelector(".nu-dlg", { state: "detached" }); assert.equal(await s.page.locator(".hxf [data-k=title]").inputValue(), "اسكتشات الأسبوع الرابع");
    await go(); await s.page.getByRole("button", { name: "تجاهل ما كتبته" }).click(); await s.page.waitForSelector(".hxf", { state: "detached" }); await s.page.waitForSelector(".hxt-row"); assert.equal(sent(s, "create_task").length, 0);
  } finally { await s.close(); }
});
test("leaving an untouched form does not ask", async () => {
  const s = await form("phone"); try { await s.page.evaluate(() => history.back()); await s.page.waitForSelector(".hxf", { state: "detached" }); await s.page.waitForSelector(".hxt-row"); } finally { await s.close(); }
});
test("computer: the side menu stays usable beside the form", async () => {
  const s = await form("desktop");
  try { const b = await s.page.locator('.nu-list [data-sgo="courses"]').boundingBox(); await s.page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await s.page.waitForSelector(".hxf", { state: "detached" }); await s.page.waitForSelector("#hxs[data-ready]"); } finally { await s.close(); }
});
for (const size of ["phone", "desktop"]) test(`${size}: editing sends only what changed and keeps the rest`, async () => {
  const s = await open(env, "staff.html?ui=new", { viewport: SIZES[size] }); await staffReady(s.page);
  try {
    Object.assign(s.db.tasks.find(x => x.id === T3), { details: "نص قديم", at_home: true, late: "close" }); await s.page.reload(); await staffReady(s.page); await goTask(s.page, T3);
    await s.page.evaluate(() => document.getElementById("tkEdit").click()); await wait(s.page); assert.equal(await s.page.locator(".hxf [data-k=title]").inputValue(), "بحث الخامات والإضاءة");
    assert.equal(await s.page.locator('.hxf [data-type="manual"]').count(), 0); await title(s, "بحث الخامات"); await s.page.locator(".hxf [data-save]").dblclick(); await s.page.waitForSelector(".hxf", { state: "detached" });
    const u = sent(s, "update_task"); assert.equal(u.length, 1); assert.deepEqual([u[0].tid, u[0].p_title, u[0].p_details, u[0].p_late, u[0].p_max], [T3, "بحث الخامات", "نص قديم", "close", 20]);
    assert.equal(s.calls.rpc.filter(x => /^set_task/.test(x.name)).length, 0);
  } finally { await s.close(); }
});
test("editing a split assignment recorded by hand shows its parts", async () => {
  const s = await open(env, "staff.html?ui=new", { viewport: SIZES.desktop }); await staffReady(s.page);
  try { await goTask(s.page, T2); await s.page.evaluate(() => document.getElementById("tkEdit").click()); await wait(s.page); assert.equal(await s.page.locator(".hxf [data-pn]").count(), 2); assert.equal(await s.page.locator(".hxf [data-k=max]").inputValue(), "40"); assert.equal(await s.page.locator('.hxf [data-type="parts"]').getAttribute("aria-pressed"), "true"); } finally { await s.close(); }
});
for (const [size, viewport] of Object.entries(SIZES)) test(`${size}: every control of the form answers, and nothing is cut`, async () => {
  const s = await open(env, "staff.html?ui=new", { viewport });
  try {
    const screen = async p => { await p.goto(env.srv.url + "/staff.html?ui=new"); await staffReady(p); await p.locator('.nu-list [data-sgo="tasks"]').click(); await p.waitForSelector(".hxt-row"); await p.evaluate(() => document.querySelector('[data-sgo="new"]').click()); await p.waitForSelector(".hxf:not([data-wait])"); await p.locator('.hxf [data-type="parts"]').click(); await p.waitForTimeout(300); };
    const r = await pressAll(s.page, { screen, within: ".hxf", skip: /«اسحب/, calls: s.calls.rpc, errors: s.errors }); assert.deepEqual([r.dead, r.covered, r.errors, r.noisy], [[], [], [], false]); assert.ok(r.pressed > 14);
    await screen(s.page); const bad = await s.page.evaluate(() => { const f = document.querySelector(".hxf"), out = []; if (f.scrollWidth > f.clientWidth + 1) out.push("sideways"); f.querySelectorAll("button,input,textarea").forEach(e => { const b = e.getBoundingClientRect(); if (b.width && !e.closest(".hxf-cal") && !e.matches("[type=checkbox]") && b.height < (innerWidth >= 1024 ? 40 : 44) - .5) out.push(e.outerHTML.slice(0, 90) + Math.round(b.height)); }); f.querySelectorAll("*").forEach(e => { if (e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12) out.push("small " + e.textContent.slice(0, 30)); }); return out; }); assert.deepEqual(bad, []);
  } finally { await s.close(); }
});
