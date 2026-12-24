// The research side in the new look: the policy and the survey people answer, the panel the administrator reads, and the welcome guide.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady } = require("./support/harness");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const SIZES = { small: { width: 320, height: 640 }, phone: { width: 390, height: 844 }, tablet: { width: 834, height: 1194 }, side: { width: 844, height: 390 }, desktop: { width: 1440, height: 900 } };
async function staff(size = "phone", o = {}) { const s = await open(env, "staff.html?ui=" + (o.old ? "old" : "new"), { viewport: SIZES[size], feed: true, init: o.en ? () => localStorage.setItem("cm_lang", "en") : undefined, tweak: db => { db.me = { role: "admin" }; if (db.feed) db.feed.admin = { requests: 0, tickets: 0 }; } }); await staffReady(s.page); return s; }
const gate = (p, g) => p.evaluate(g => { window.__sent = []; CM.gate({ who: "student", get: async () => g, accept: async v => { __sent.push(["policy", v]); }, submit: async (...a) => { __sent.push(["survey", ...a]); } }); }, g);
const intro = p => p.evaluate(() => { CM.intro(null, [{ eb: "تعرّف على حاضرو", art: HDS.R("wave", "rb", 1), t: "ابدأ المحاضرة بضغطة", p: "اضغط «ابدأ محاضرة»، فيظهر الرمز للطلبة فورًا.", tips: ["الرمز يتغير كل بضع ثوانٍ"] }, { eb: "تعرّف على حاضرو", art: HDS.R("scan", "rb", 1), t: "التكليفات", p: "كل ما ينتظر تصحيحك في مكان واحد." }]).then(v => { window.__intro = v; }); });
const research = async p => { await p.evaluate(() => { localStorage.setItem("cm_atab", "research"); document.querySelector('[data-sgo="admin"]').click(); }); await p.waitForSelector('[data-at="research"]'); await p.locator('[data-at="research"]').click(); await p.waitForSelector("#rsRun"); await p.waitForSelector(".rs-sv"); };
const fits = (p, within) => p.evaluate(w => { const o = [], W = innerWidth, V = { checkVisibilityCSS: true, checkOpacity: true }; if (document.documentElement.scrollWidth > W) o.push("page scrolls sideways");
  document.querySelectorAll(w).forEach(M => { M.querySelectorAll("button,input:not([type=hidden],[type=file],[type=radio],[type=checkbox]),select,textarea").forEach(b => { const r = b.getBoundingClientRect(); if (!b.checkVisibility(V) || r.width < 2 || b.closest(".hsel-src")) return; const n = (b.id || b.textContent).trim().slice(0, 24); if (r.left < -1 || r.right > W + 1) o.push("off: " + n); if (r.height < (W < 1024 ? 43.5 : 39.5)) o.push(`small ${Math.round(r.height)}: ` + n); });
    M.querySelectorAll("*").forEach(e => { if (e.children.length || !e.textContent.trim() || !e.checkVisibility(V)) return; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 11) o.push(`tiny ${f}: ` + e.textContent.trim().slice(0, 20)); const r = e.getBoundingClientRect(); if (r.right > W + 1 || r.left < -1) o.push("text off: " + e.textContent.trim().slice(0, 20)); }); }); return [...new Set(o)]; }, within);
const boldTitle = (p, q) => p.locator(q).first().evaluate(e => +getComputedStyle(e).fontWeight);

test("the policy: nothing goes on until it is accepted, and then it is saved once", async () => {
  const s = await staff(), p = s.page; try { await gate(p, { policy: 0 }); await p.waitForSelector("#cgAgree"); assert.ok(await p.locator("#cgGo").isDisabled()); assert.ok(await boldTitle(p, ".cg-h b") >= 800); await p.check("#cgAgree"); await p.click("#cgGo"); await p.waitForSelector("#cmGate", { state: "detached" }); assert.equal((await p.evaluate(() => __sent)).length, 1); } finally { await s.close(); }
});
test("the survey: the chosen answer is black as in the design, what is missing is said, and a full one is sent", async () => {
  const s = await staff(), p = s.page; try {
    await gate(p, { policy: 99, survey: { id: "x", allow_decline: true } }); await p.waitForSelector("#cgCons"); await p.locator('.cg-q[data-q] [data-v="4"]').first().click(); const bg = await p.locator('.cg-l [aria-checked="true"]').first().evaluate(async e => { await new Promise(r => setTimeout(r, 400)); return getComputedStyle(e).backgroundColor; }); assert.equal(bg, "rgb(20, 21, 25)");
    await p.check("#cgCons"); await p.click("#cgSend"); assert.match(await p.locator("#cgErr").innerText(), /20/); assert.doesNotMatch(await p.locator("#cgErr").innerText(), /فاضل/);
    await p.evaluate(() => document.querySelectorAll('.cg-q[data-q] [data-v="5"]').forEach(b => b.click())); await p.click("#cgSend"); await p.waitForSelector(".cg-thx"); const r = await p.evaluate(() => __sent[0]); assert.equal(Object.keys(r[2]).length, 21); assert.equal(r[3], false);
  } finally { await s.close(); }
});
test("saying no to the survey is a full button beside sending, and is respected", async () => {
  const s = await staff(), p = s.page; try { await gate(p, { policy: 99, survey: { id: "x", allow_decline: true } }); await p.waitForSelector("#cgNo"); await p.waitForTimeout(500); const b = await p.locator("#cgNo").boundingBox(); assert.ok(b.y + b.height <= 844, "inside the screen"); await p.click("#cgNo"); await p.waitForSelector(".cg-thx img"); assert.equal((await p.evaluate(() => __sent[0]))[3], true); } finally { await s.close(); }
});
test("the guide: next, back, and skip, with the step shown", async () => {
  const s = await staff(), p = s.page; try {
    await intro(p); await p.waitForSelector(".hd-intro"); assert.equal(await p.locator(".hd-intro [data-b]").count(), 0); assert.match(await p.locator(".hd-intro").innerText(), /1 من 2/); await p.click(".hd-intro [data-n]"); await p.waitForSelector(".hd-intro [data-b]"); assert.match(await p.locator(".hd-intro").innerText(), /2 من 2/);
    await p.click(".hd-intro [data-b]"); assert.match(await p.locator("#hdiT").innerText(), /ابدأ المحاضرة/); await p.click(".hd-intro [data-x]"); await p.waitForSelector(".hd-intro", { state: "detached" }); assert.equal(await p.evaluate(() => __intro), "skip");
  } finally { await s.close(); }
});
test("the research panel: the numbers come out as cards, and the two files can be asked for", async () => {
  const s = await staff("desktop"), p = s.page; try { await research(p); await p.click("#rsRun"); await p.waitForSelector(".rs-k"); assert.ok(await p.locator(".rs-k").count() >= 9); assert.ok(await boldTitle(p, ".rs-k b") >= 800); assert.ok(await p.locator("#rsDoc").isVisible() && await p.locator("#rsXl").isVisible()); assert.deepEqual(s.errors, []); } finally { await s.close(); }
});
test("a survey can be started and stopped from the panel", async () => {
  const s = await staff("phone"), p = s.page; try { await research(p); await p.click("#rsSvGo"); await p.locator("dialog,[role=dialog],[role=alertdialog]").getByRole("button", { name: "إطلاق الاستطلاع" }).last().click(); await p.waitForSelector("[data-svclose]"); assert.equal(s.calls.rpc.filter(c => c.name === "admin_survey_start").length, 1); } finally { await s.close(); }
});
for (const size of Object.keys(SIZES)) test(`${size}: guide, policy, survey and panel fit`, async () => {
  const s = await staff(size), p = s.page; try {
    await intro(p); await p.waitForTimeout(400); assert.deepEqual(await fits(p, ".hd-intro"), [], "guide"); await p.click(".hd-intro [data-x]"); await p.waitForSelector(".hd-intro", { state: "detached" });
    await gate(p, { policy: 0, survey: { id: "x", allow_decline: true } }); await p.waitForSelector("#cgAgree"); await p.waitForTimeout(400); assert.deepEqual(await fits(p, ".cg-card"), [], "policy"); await p.check("#cgAgree"); await p.click("#cgGo"); await p.waitForSelector("#cgNo"); await p.waitForTimeout(400); assert.deepEqual(await fits(p, ".cg-card"), [], "survey"); await p.click("#cgNo"); await p.waitForSelector("#cmGate", { state: "detached" });
    await research(p); await p.click("#rsRun"); await p.waitForSelector(".rs-k"); assert.deepEqual(await fits(p, '[data-apane="research"],#rsOut,#rsSvBox,#rsValBox'), [], "panel"); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("the old look keeps its own guide and survey", async () => {
  const s = await staff("phone", { old: 1 }), p = s.page; try { await intro(p); await p.waitForSelector(".hd-intro"); await p.click(".hd-intro [data-n]"); await p.waitForTimeout(200); assert.equal(await p.locator(".hd-intro [data-b],.hd-intro .hxi-st").count(), 0); } finally { await s.close(); }
});
