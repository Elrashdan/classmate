// The adaptive layout: at any width, words stay in their boxes, buttons do not squeeze the text beside them, and nothing scrolls sideways.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, studentReady, mock } = require("./support/harness");
const { check } = require("./support/layout");
const timetable = require("./support/tt");
const { CID, C2, ME } = mock, LONG = "تصميمات العمارة الداخلية والأثاث والمنشآت المؤقتة 5", WIDTHS = [320, 390, 480, 700, 834, 1100, 1440, 1920];
// A long course name in the top bar is cut on purpose: the page itself shows it in full
const REAL = /text outside|squeezed|search hint|scrolls sideways/;

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const go = (p, k) => p.evaluate(k => { const b = document.createElement("a"); b.dataset.sgo = k; document.querySelector(".app").append(b); b.click(); b.remove(); }, k);
const tweak = db => { db.courses[0].name = LONG; timetable(db, { me: ME, long: LONG, mine: [[0, 5, 5, CID, LONG, "مرسم 4", "أ"], [1, 2, 2, C2, "تاريخ الأثاث", "مدرج 2"]] }); };
async function sweep(p, within, name) {
  const bad = {}; for (const w of WIDTHS) { await p.setViewportSize({ width: w, height: w < 600 ? 844 : 1000 }); await p.waitForTimeout(350); const r = (await p.evaluate(check, { within })).filter(x => REAL.test(x)); if (r.length) bad[w] = r; }
  assert.deepEqual(bad, {}, name);
}
for (const k of ["home", "tasks", "courses", "tt", "warnings", "requests", "live", "newc"]) test(`staff · ${k}: tidy from 320 to 1920`, async () => {
  const s = await open(env, "staff.html?ui=new", { viewport: { width: 1440, height: 900 }, requests: true, feed: true, tweak, init: `localStorage.setItem("cm_course","${CID}")` }), p = s.page;
  try { await staffReady(p); if (k !== "home") await go(p, k); await p.waitForTimeout(600); await sweep(p, ["requests", "live", "newc"].includes(k) ? "dialog[open]" : "#hdMain", k); assert.deepEqual(s.errors, []); } finally { await s.close(); }
});
test("student · home: tidy from 320 to 1920", async () => {
  const s = await open(env, "index.html?ui=new", { viewport: { width: 1440, height: 900 }, loggedIn: false, student: { longNames: true } }); try { await studentReady(s.page); await sweep(s.page, "main", "home"); } finally { await s.close(); }
});
test("the timetable turns from a week of columns to one day at a time as the room shrinks", async () => {
  const s = await open(env, "staff.html?ui=new", { viewport: { width: 1920, height: 1000 }, tweak }), p = s.page;
  try { await staffReady(p); await go(p, "tt"); await p.waitForSelector(".hxs-week.co"); await p.setViewportSize({ width: 834, height: 1100 }); await p.waitForSelector(".hxs-week.ag"); await p.setViewportSize({ width: 390, height: 844 }); await p.waitForSelector(".hxs-days"); assert.equal(await p.locator(".hxs-week").count(), 0); } finally { await s.close(); }
});
// Android's "font size" setting enlarges the text only, and not the boxes: at 130% on a 411px phone every screen must still hold its words.
test("a phone with its text enlarged to 130% keeps every screen tidy", async () => {
  const init = `localStorage.setItem("cm_course","${CID}");addEventListener("DOMContentLoaded",()=>{const s=document.createElement("style");s.textContent="html:not(#q#q){-webkit-text-size-adjust:130%!important;text-size-adjust:130%!important}";document.head.prepend(s)})`;
  const s = await open(env, "staff.html?ui=new", { viewport: { width: 411, height: 771 }, isMobile: true, requests: true, feed: true, tweak, init }), p = s.page, bad = {};
  try {
    await staffReady(p); const tx = await p.evaluate(() => HX.tx); assert.ok(tx < 1 && tx > .8, "the size is measured: " + tx);
    for (const k of ["home", "tasks", "courses", "tt", "warnings"]) { if (k !== "home") await go(p, k); await p.waitForTimeout(500); const r = (await p.evaluate(check, { within: "#hdMain" })).filter(x => REAL.test(x)); if (r.length) bad[k] = r;
      const nav = await p.locator(".nu-list a>span,.nu-list .act>span").evaluateAll(l => l.filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent)); if (nav.length) bad[k + " bar"] = nav; }
    assert.deepEqual(bad, {}); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
