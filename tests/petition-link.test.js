// A petition's file link comes from the student: only an https address may become a link the lecturer can press.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, mock } = require("./support/harness");
let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });

for (const [url, links] of [["https://drive.google.com/file/d/abc/view", 1], ["javascript:document.title='RAN'", 0], ["data:text/html,x", 0]]) test(`petition file ${url.split(":")[0]}: ${links ? "a link" : "no link"}`, async () => {
  const s = await open(env, "staff.html?ui=old", { requests: true, tweak: db => { db.courses = db.courses.filter(c => c.id === mock.CID); const p = db.petitions.find(p => p.id === "p1"); Object.assign(p, { kind: "other", note: "تعذّر الرفع", file_url: url, file_id: null }); } });
  try {
    await staffReady(s.page);
    await s.page.evaluate(() => { const st = { v: "course", t: "tasks" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); });
    await s.page.waitForTimeout(900);   // the leaving page stays in the DOM during the transition
    await s.page.evaluate(() => document.querySelector("#tkReqs").click()); s.page.setDefaultTimeout(6000);
    await s.page.locator(`[data-qgrp='pt|${mock.T3}']:visible`).last().click(); await s.page.locator("[data-qopen='pt|p1']:visible").last().click();
    await s.page.locator(".qd .qd-main:visible").last().waitFor();
    assert.equal(await s.page.locator(".qd a.qd-file:visible").count(), links); assert.equal(await s.page.locator('a[href^="javascript:"],a[href^="data:"]').count(), 0);
  } finally { await s.close(); }
});
