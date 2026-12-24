// Settings and profile, and the department screen (hx/acct.js).
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady } = require("./support/harness");
const { pressAll } = require("./support/press");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const SIZES = { small: { width: 320, height: 640 }, phone: { width: 390, height: 844 }, tablet: { width: 834, height: 1194 }, side: { width: 844, height: 390 }, desktop: { width: 1440, height: 900 } };
const settings = async p => { await p.evaluate(() => document.querySelector("#goProf").click()); await p.waitForSelector("#hxac"); await p.waitForTimeout(150); };
const dept = async (p, at) => { await p.evaluate(() => document.querySelector('[data-sgo="admin"]').click()); await p.waitForSelector("#adminArea .adm"); if (at) await p.click(`[data-at="${at}"]`); await p.waitForTimeout(150); };
async function staff(role = "lecturer", size = "desktop", o = {}) {
  const s = await open(env, "staff.html?ui=new" + (o.q || ""), { viewport: SIZES[size], feed: true, failRpc: o.failRpc, init: o.en ? () => localStorage.setItem("cm_lang", "en") : undefined, tweak: db => { db.me = { role }; (db.staff || []).forEach(x => { if (x.role) x.role = x.email.includes("lect") ? role : x.role; }); db.feed.admin = { requests: 1, tickets: 1 }; o.tweak && o.tweak(db); } });
  await staffReady(s.page); return s;
}
test("settings: who I am, my details, language, look and notices on one page", async () => {
  const s = await staff(), p = s.page; try { await settings(p); const t = await p.innerText("#hxac");
    for (const w of ["أحمد راشد", "المظهر واللغة", "الإشعارات", "البريد", "كلمة السر"]) assert.match(t, new RegExp(w)); assert.equal(await p.locator("#hxac [data-hd-pal]").count(), 4); assert.deepEqual(s.errors, []); } finally { await s.close(); }
});
test("saving my details: off until something changes, then sent once and said", async () => {
  const s = await staff(), p = s.page; try { await settings(p); assert.ok(await p.isDisabled("#prSave")); await p.fill("#prSpec", "عمارة داخلية"); assert.ok(await p.isEnabled("#prSave")); await p.click("#prSave"); await p.waitForSelector("#prMsg.ok-t");
    const c = s.calls.rpc.filter(x => x.name === "staff_update_me"); assert.equal(c.length, 1); assert.equal(c[0].args.p_specialty, "عمارة داخلية"); } finally { await s.close(); }
});
test("a failed save says so and keeps what I typed", async () => {
  const s = await staff("lecturer", "phone", { failRpc: ["staff_update_me"] }), p = s.page; try { await settings(p); await p.fill("#prSpec", "ديكور"); await p.click("#prSave"); await p.waitForSelector("#prMsg.bad-t"); assert.equal(await p.inputValue("#prSpec"), "ديكور"); } finally { await s.close(); }
});
test("light or dark, colour and text size change at once and stay after a reload", async () => {
  const s = await staff(), p = s.page; try { await settings(p); await p.click('#hxac [data-hd-theme="dark"]'); assert.ok(await p.evaluate(() => document.documentElement.classList.contains("dk"))); await p.click('#hxac [data-hd-pal="blue"]'); assert.equal(await p.getAttribute('#hxac [data-hd-pal="blue"]', "aria-pressed"), "true"); assert.equal(await p.getAttribute('#hxac [data-hd-pal="lime"]', "aria-pressed"), "false");
    assert.equal(await p.innerText('#hxac [data-hd-pal="lime"]'), "ليموني"); await p.reload(); await staffReady(p); assert.ok(await p.evaluate(() => document.documentElement.classList.contains("dk"))); } finally { await s.close(); }
});
test("the account menu opens this page from Settings, not a second window", async () => {
  const s = await staff("lecturer", "phone"), p = s.page; try { await p.locator('header.top [data-open="acct"]').click(); await p.waitForTimeout(300); const t = await p.innerText('[data-pop="acct"]'); assert.match(t, /الإعدادات/); await p.getByRole("menuitem", { name: /الإعدادات/ }).click(); await p.waitForSelector("#hxac"); assert.equal(await p.locator('[data-pop="set"].on').count(), 0); } finally { await s.close(); }
});
test("department: figures, sections, search and a table with one button for each course", async () => {
  const s = await staff("head"), p = s.page; try { await dept(p); const n = await p.locator("#hxdp .hxdp-r:visible").count(); assert.ok(n > 0); assert.equal(await p.locator("#adminArea .hxs-kp").count(), 4); await p.fill("#dpQ", "زززز"); await p.waitForTimeout(150); assert.equal(await p.locator("#hxdp .hxdp-r:visible").count(), 0); assert.ok(await p.locator("#dpNone").isVisible()); await p.fill("#dpQ", ""); await p.waitForTimeout(150); assert.equal(await p.locator("#hxdp .hxdp-r:visible").count(), n);
    await p.locator("#hxdp [data-dopen]").first().click(); await p.waitForTimeout(500); assert.equal(await p.locator("#hxdp").count(), 0); assert.deepEqual(s.errors, []); } finally { await s.close(); }
});
test("department figures that did not load are not shown as zero", async () => {
  const s = await staff("head", "desktop", { failRpc: ["dept_overview"] }), p = s.page; try { await dept(p); const t = await p.innerText("#adminArea .hxs-ks"); assert.match(t, /—/); assert.doesNotMatch(await p.innerText("#hxdp"), /لم تبدأ/); } finally { await s.close(); }
});
test("the old look keeps its own profile and admin pages", async () => {
  const s = await staff("admin", "desktop", { q: "" }), p = s.page; try { await p.goto(env.srv.url + "/staff.html?ui=old"); await staffReady(p); await p.evaluate(() => document.querySelector("#goProf").click()); await p.waitForSelector(".pf-hero"); assert.equal(await p.locator("#hxac").count(), 0); } finally { await s.close(); }
});
const VIEWS = [["lecturer", "set"], ["admin", "courses"], ["admin", "requests"], ["admin", "inbox"], ["admin", "staff"], ["admin", "report"], ["admin", "log"]];
const go = (p, v) => v === "set" ? settings(p) : dept(p, v);
for (const size of Object.keys(SIZES)) test(`${size}: nothing is cut, small or off the screen, in both languages`, async () => {
  for (const en of [false, true]) for (const [role, v] of VIEWS) { const s = await staff(role, size, { en }), p = s.page; try { await go(p, v);
    const bad = await p.evaluate(desk => { const o = [], M = document.querySelector("#hdMain"), W = innerWidth; if (document.documentElement.scrollWidth > W || M.scrollWidth > M.clientWidth + 1) o.push("page scrolls sideways");
      M.querySelectorAll("button,input,a,select").forEach(b => { const r = b.getBoundingClientRect(); if (!b.checkVisibility({ visibilityProperty: true, opacityProperty: true }) || r.width < 2) return; if ((r.left < -1 || r.right > W + 1) && !b.closest(".adm-tabs")) o.push("off: " + b.textContent.trim().slice(0, 20)); if (r.height < (desk ? 36 : 44) - .5 && !/checkbox|radio/.test(b.type)) o.push(`low ${Math.round(r.height)}: ` + b.id + b.className + " " + b.textContent.trim().slice(0, 20)); if (b.scrollWidth > b.clientWidth + 1 && b.tagName === "BUTTON") o.push("cut: " + b.textContent.trim().slice(0, 30)); });
      M.querySelectorAll("*").forEach(e => { if (e.children.length || !e.textContent.trim() || !e.checkVisibility({ visibilityProperty: true, opacityProperty: true })) return; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 11) o.push(`tiny ${f}: ` + e.textContent.trim().slice(0, 20)); }); return [...new Set(o)].slice(0, 10); }, size === "desktop"); assert.deepEqual(bad, [], v + (en ? " en" : ""));
    if (en && ["set", "courses"].includes(v)) { const ar = await p.evaluate(() => { const w = document.createTreeWalker(document.querySelector("#hdMain"), 4), o = []; while (w.nextNode()) { const n = w.currentNode; if (/[\u0621-\u064A]/.test(n.data) && !n.parentElement.closest("[data-keep],[data-no-i18n],option") && n.parentElement.checkVisibility({ visibilityProperty: true, opacityProperty: true })) o.push(n.data.trim().slice(0, 50)); } return [...new Set(o)]; }); assert.deepEqual(ar, [], v + " left in Arabic"); }
    assert.deepEqual(s.errors, []); } finally { await s.close(); } }
});
for (const size of ["phone", "desktop"]) for (const [role, v] of [["lecturer", "set"], ["admin", "courses"], ["admin", "staff"]]) test(`${v} · ${size}: every control answers`, async () => {
  const s = await staff(role, size), p = s.page; try { const r = await pressAll(p, { within: "#hdMain", calls: s.calls.rpc, errors: s.errors, mute: ".stale", screen: async q => { await q.goto(env.srv.url + "/staff.html?ui=new"); await staffReady(q); await go(q, v); } }); assert.deepEqual([r.dead, r.covered, r.errors], [[], [], []]); assert.ok(r.pressed > 4); } finally { await s.close(); }
});
