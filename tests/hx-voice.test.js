// Voice grading window: the waves follow the real microphone, and the layout keeps its places at every size.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, goTask, mock } = require("./support/harness");
let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
// ميكروفون اختباري: نغمة نتحكم في علوها
const mic = p => p.evaluate(() => { const c = new AudioContext(), o = c.createOscillator(), g = c.createGain(), d = c.createMediaStreamDestination(); g.gain.value = 0; o.connect(g).connect(d); o.start(); window.__vol = v => { g.gain.value = v; }; window.__mic = d.stream; navigator.mediaDevices.getUserMedia = async () => d.stream; });
async function voice(viewport) { const s = await open(env, "staff.html?ui=new", { viewport }); await staffReady(s.page); await goTask(s.page, mock.T3); await mic(s.page); await s.page.evaluate(() => document.querySelector("#tkVoice").click()); await s.page.waitForFunction(() => window.__sr.active); return s; }
const tall = p => p.locator("#vcOv .hxg-wave i").evaluateAll(l => Math.max(...l.map(e => new DOMMatrix(getComputedStyle(e).transform).d)));

test("the waves rise with the voice, fall when it stops, and say so in words", async () => {
  const s = await voice({ width: 1280, height: 800 }), p = s.page;
  try {
    await p.waitForTimeout(500); assert.ok(await tall(p) < .2, "flat before any sound");
    await p.evaluate(() => window.__vol(.3)); await p.waitForFunction(() => /صوتك يصل/.test(document.querySelector("#vcOv .vc-state").textContent)); assert.ok(await tall(p) > .5);
    await p.evaluate(() => window.__vol(0)); await p.waitForFunction(() => !/صوتك يصل/.test(document.querySelector("#vcOv .vc-state").textContent)); assert.ok(await tall(p) < .2);
    await p.locator("#vcMic").click(); assert.equal(await p.evaluate(() => window.__mic.getTracks()[0].readyState), "ended", "the microphone is released on pause");
    assert.match(await p.locator("#vcOv .hxg-pill").innerText(), /متوقف/); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("a muted microphone is reported", async () => {
  const s = await voice({ width: 1280, height: 800 });
  try { await s.page.waitForFunction(() => /لا يصل أي صوت/.test(document.querySelector("#vcOv .vc-state").textContent), null, { timeout: 9000 }); } finally { await s.close(); }
});
for (const [w, h] of [[411, 890], [834, 1100], [1169, 800], [1440, 900]]) test(`${w}: marks sit in the same place, and the window does not grow with them`, async () => {
  const s = await voice({ width: w, height: h }), p = s.page;
  try {
    const H = () => p.locator(".hxg-vc").evaluate(e => e.offsetHeight), h0 = await H();
    await p.evaluate(() => window.__sr.say("محمد أحمد علي 17")); await p.waitForSelector("#vcOv .vc-row"); await p.waitForFunction(() => window.__sr.active); await p.evaluate(() => window.__sr.say("سلمى خالد 15")); await p.waitForFunction(() => document.querySelectorAll("#vcOv .vc-row").length === 2);
    const x = await p.locator("#vcOv .vc-gr").evaluateAll(l => l.map(e => Math.round(e.getBoundingClientRect().left))); assert.equal(x[0], x[1]); if (w >= 800) assert.equal(await H(), h0);
    assert.equal(await p.locator(".hxg-vc").evaluate(e => e.scrollWidth > e.clientWidth + 1), false);
  } finally { await s.close(); }
});
for (const full of [false, true]) for (const [w, h] of [[411, 890], [834, 1100], [1169, 860], [1440, 900], [1900, 1000]]) test(`${w}${full ? " with notes" : ""}: every student card has the same grid`, async () => {
  const s = await open(env, "staff.html?ui=new", { viewport: { width: w, height: h } }), p = s.page; await staffReady(p); await goTask(p, mock.T3);
  try {
    if (full) await p.evaluate(() => document.querySelector("#tkFull").click()); await p.waitForSelector(".hxg-row[data-qcode]");
    const R = await p.locator(".hxg-row[data-qcode]").evaluateAll(l => l.map(r => { const a = r.getBoundingClientRect(); return [".g", ".b", ".w", ".n", ".hxg-tt"].map(q => { const e = r.querySelector(q); if (!e) return null; const b = e.getBoundingClientRect(); return [q, Math.round(b.left - a.left), Math.round(b.width)].join(":"); }).join("|"); }));
    assert.equal(new Set(R).size, 1, [...new Set(R)].join("\n"));
  } finally { await s.close(); }
});
for (const [w, h] of [[360, 740], [411, 890], [1169, 800]]) for (const n of [2, 3, 5]) test(`${w}: ${n} parts, the marks and the name choices share one grid`, async () => {
  const s = await open(env, "staff.html?ui=new", { viewport: { width: w, height: h }, isMobile: w < 600, tweak: db => { const t = db.tasks.find(x => x.id === mock.T2); t.max_grade = 100 * n; t.parts = ["مسقط أفقي", "القطاع", "الواجهة", "المنظور الداخلي", "الخامات"].slice(0, n).map(name => ({ name, max: 100 })); } }), p = s.page;
  try {
    await staffReady(p); if (w < 600) await p.addStyleTag({ content: "html{-webkit-text-size-adjust:130%;text-size-adjust:130%}" });
    await goTask(p, mock.T2); await p.evaluate(() => document.querySelector("#tkVoice").click()); await p.waitForFunction(() => window.__sr.active);
    await p.evaluate(n => window.__sr.say("محمد زغلول " + [60, 62, 70, 80, 90].slice(0, n).join(" ")), n); await p.waitForSelector("#vcOv .vc-yes");
    const g = await p.evaluate(() => { const c = document.querySelector("#vcOv .vc-row"), box = e => { const r = e.getBoundingClientRect(); return { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), w: Math.round(r.width), m: Math.round(r.top + r.height / 2) }; }, all = q => [...c.querySelectorAll(q)].map(box); return { gin: all(".vc-part .gin"), yes: all(".vc-yes")[0], picks: all(".vc-pick"), sel: all("select")[0], del: all("[data-vdel]")[0], over: c.scrollWidth > c.clientWidth + 1, radius: getComputedStyle(c.querySelector(".vc-part .gin")).borderTopLeftRadius }; });
    assert.equal(g.over, false); assert.equal(g.radius, "12px", "no old round field"); assert.ok(Math.abs(g.sel.m - g.del.m) <= 1, "the arrow and the X are on one line");
    assert.equal(g.gin.length, n + 1); for (let i = 0; i < g.gin.length; i += 2) { const a = g.gin[i], b = g.gin[i + 1]; assert.ok(Math.abs(a.r - g.yes.r) <= 1); assert.ok(Math.abs((b || a).l - g.yes.l) <= 1, "every row reaches both edges"); if (b) { assert.equal(a.t, b.t); assert.ok(Math.abs(a.w - b.w) <= 1); } }
    assert.ok(g.picks.length); for (const k of g.picks) assert.deepEqual([k.l, k.r], [g.yes.l, g.yes.r], "names are as wide as the confirm button");
    await p.locator("#vcOv .vc-yes").click(); await p.waitForFunction(() => !document.querySelector("#vcOv .vc-fix")); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
