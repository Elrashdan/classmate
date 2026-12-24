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
