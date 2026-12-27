// Typing in the search boxes. A phone keyboard keeps the Arabic word it is writing open inside the box: if the page swaps the box
// for a new copy meanwhile, letters are lost. So the box must stay the same one, and the results are worked out once typing pauses.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, mock } = require("./support/harness");
const PHONE = { width: 411, height: 880 }, DESK = { width: 1440, height: 900 };

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
// The students called سلمى and one more missed every lecture, so the warnings list has rows to search
const missed = db => { const who = db.enrollments.filter((e, i) => i < 3).map(e => e.student_code); db.attendance = db.attendance.filter(r => !who.includes(r.student_code)); };
const start = async (vp = PHONE, o = {}) => { const s = await open(env, "staff.html?ui=new", { viewport: vp, isMobile: vp === PHONE, tweak: missed, ...o }); await staffReady(s.page); return s; };
const tab = (p, t) => p.evaluate(t => { const st = { v: "course", t, sv: "courses" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); }, t);
const side = (p, k) => p.evaluate(k => { const b = document.createElement("a"); b.dataset.sgo = k; document.querySelector(".app").append(b); b.click(); b.remove(); }, k);
const gsheet = async p => { await p.locator('.nu-nav [data-sgo="tasks"]').first().click(); await p.locator("[data-gsheet]").click(); await p.waitForSelector(".hxg-sheet [data-cell]"); };
// Writes like a phone keyboard: one open word that grows by a letter, slower than the pause, so the results are drawn between letters
async function ime(s, word, gap = 280) {
  const cdp = await s.ctx.newCDPSession(s.page);
  for (let i = 1; i <= word.length; i++) { await cdp.send("Input.imeSetComposition", { text: word.slice(0, i), selectionStart: i, selectionEnd: i }); await s.page.waitForTimeout(gap); }
  await cdp.send("Input.insertText", { text: word }); await s.page.waitForTimeout(350); await cdp.detach();
}
const WHERE = {
  "course grade sheet": { go: gsheet, q: ".hxg-find input", rows: ".hxg-cards article" },
  "course grade sheet, column menu": { vp: DESK, go: async p => { await gsheet(p); await p.locator('[data-col="name"]').click(); }, q: '.hxg-cm input[type="search"]', rows: ".hxg-sheet tbody tr" },
  "course students": { go: p => tab(p, "students"), q: "#hxpQ", rows: ".hxp-r" },
  "course students, desktop": { vp: DESK, go: p => tab(p, "students"), q: "#hxpQ", rows: ".hxp-r" },
  "attendance register": { vp: DESK, go: p => tab(p, "reg"), q: "#hrQ", rows: "#hxr tbody tr" },
  "warnings": { go: p => side(p, "warnings"), q: "#hxsQ", rows: ".hxs-w" },
  "course report": { go: p => tab(p, "report"), q: "#hxsQ", rows: ".hxs-w" }
};
for (const [name, w] of Object.entries(WHERE)) test(`${name}: a word typed on a phone keyboard arrives whole, in the same box`, async () => {
  const s = await start(w.vp), p = s.page;
  try {
    await w.go(p); const q = p.locator(w.q).first(); await q.waitFor({ state: "attached" }); await p.waitForTimeout(400); await q.click(); await q.evaluate(i => { window.__box = i; });
    await ime(s, "سلمى");
    assert.equal(await q.inputValue(), "سلمى"); assert.ok(await q.evaluate(i => i === window.__box && i === document.activeElement), "the box was replaced");
    const l = await p.locator(w.rows).allInnerTexts(); assert.ok(l.length >= 1 && l.every(t => t.includes("سلمى")), l.join("|").slice(0, 300));
    await q.fill(""); await p.waitForTimeout(350); assert.ok(await p.locator(w.rows).count() > l.length); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("fast typing draws the results once, after the last letter", async () => {
  const s = await start(), p = s.page;
  try {
    await gsheet(p); await p.locator(".hxg-find input").click(); await p.evaluate(() => { window.__n = 0; new MutationObserver(() => window.__n++).observe(document.querySelector(".hxg-cards"), { childList: true }); });
    await p.keyboard.type("سلمى", { delay: 40 }); await p.waitForTimeout(450); assert.equal(await p.evaluate(() => window.__n), 1); assert.equal(await p.locator(".hxg-cards article").count(), 1);
  } finally { await s.close(); }
});
test("a letter put in the middle of the word leaves the cursor where it was, and Enter does not wait", async () => {
  const s = await start(), p = s.page;
  try {
    await tab(p, "students"); const q = p.locator("#hxpQ"); await q.waitFor({ state: "attached" }); await q.click(); await p.keyboard.type("سمى"); await p.waitForTimeout(350); await q.evaluate(i => i.setSelectionRange(1, 1)); await p.keyboard.type("ل");
    await p.waitForTimeout(350); assert.equal(await q.inputValue(), "سلمى"); assert.equal(await q.evaluate(i => i.selectionStart), 2); assert.equal(await p.locator(".hxp-r").count(), 1);
    await q.fill(""); await q.evaluate(i => i.focus()); await p.keyboard.type("سلمى"); await p.keyboard.press("Enter"); assert.equal(await p.locator(".hxp-r").count(), 1);
  } finally { await s.close(); }
});
test("a button pressed right after a letter works on what was typed, and a cleared search stays cleared", async () => {
  const s = await start(), p = s.page;
  try {
    await tab(p, "students"); const q = p.locator("#hxpQ"); await q.waitFor({ state: "attached" }); await q.click(); await p.waitForTimeout(350); const n = await p.locator(".hxp-r").count(); await p.keyboard.type("سلمى"); await p.locator("#hxp .hxs-f button").first().evaluate(b => b.click());
    assert.equal(await p.locator(".hxp-r").count(), 1); assert.ok(n > 1); await p.waitForTimeout(300); assert.equal(await q.inputValue(), "سلمى"); assert.equal(await p.locator(".hxp-r").count(), 1); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("the filters and counts of the grade sheet still answer after a search", async () => {
  const s = await start(), p = s.page;
  try {
    await gsheet(p); const q = p.locator(".hxg-find input"), n = await p.locator(".hxg-cards article").count(); await q.click(); await p.keyboard.type("zzzz"); await p.locator(".hxg-cards [data-clear]").click(); assert.equal(await q.inputValue(), ""); assert.equal(await p.locator(".hxg-cards article").count(), n);
    await q.click(); await p.keyboard.type("سلمى"); await p.waitForTimeout(350); await p.locator('[data-flt="zero"]').click(); assert.equal(await p.locator('[data-flt="zero"]').getAttribute("aria-pressed"), "true"); assert.equal(await q.inputValue(), "سلمى"); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
for (const [name, go, sel] of [["grade sheet", gsheet, ".hxg-find"], ["students", p => tab(p, "students"), ".hxs-q"]]) test(`${name}: one focus ring around the search bar, none inside it`, async () => {
  const s = await start(), p = s.page;
  try {
    await go(p); const i = p.locator(sel + " input").first(); await i.waitFor({ state: "attached" }); await p.waitForTimeout(300); await i.click(); await p.waitForTimeout(350);
    const c = await i.evaluate(i => { const a = getComputedStyle(i), b = getComputedStyle(i.closest("label")); return { shadow: a.boxShadow, inner: a.outlineStyle, outer: b.outlineStyle }; }); assert.deepEqual(c, { shadow: "none", inner: "none", outer: "solid" });
  } finally { await s.close(); }
});
