// Guards the feel of voice grading: Egyptian recognition first, no app sounds in an open microphone,
// no half sentences taken, and a quick commit. Each check here failed on the version before it.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, goTask, mock } = require("./support/harness");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });

// Counts every oscillator the page starts, with the time and whether the microphone was open.
const countTones = () => {
  window.__tones = [];
  const p = (window.AudioContext || window.webkitAudioContext).prototype, orig = p.createOscillator;
  p.createOscillator = function () { const o = orig.call(this), st = o.start.bind(o); o.start = t => { window.__tones.push({ at: Date.now(), hz: o.frequency.value, open: !!(window.__sr && window.__sr.active) }); return st(t); }; return o; };
};
async function dictation(o = {}) {
  const s = await open(env, "staff.html", { init: countTones, ...o });
  await staffReady(s.page); await goTask(s.page, o.task || mock.T1);
  await s.page.locator("#tkVoice").first().click();
  await s.page.waitForFunction(() => window.__sr.active, null, { timeout: 5000 });
  return s;
}
const interim = (p, t) => p.evaluate(t => window.__sr.interim(t), t);
const rows = p => p.locator("#vcList .vc-row").count();

test("one dialect error never moves the device off Egyptian Arabic for good", async () => {
  const s = await dictation();
  try {
    await s.page.evaluate(() => { window.__sr.failNext = { error: "language-not-supported" }; window.__sr.active.abort(); });
    await s.page.waitForFunction(() => window.__sr.starts >= 3, null, { timeout: 4000 });
    assert.equal(await s.page.evaluate(() => window.__sr.lang.at(-1)), "ar-EG", "retried in Egyptian Arabic");
    await s.page.reload(); await staffReady(s.page); await goTask(s.page, mock.T1);
    await s.page.locator("#tkVoice").first().click();
    await s.page.waitForFunction(() => window.__sr.active, null, { timeout: 5000 });
    assert.equal(await s.page.evaluate(() => window.__sr.lang[0]), "ar-EG");
  } finally { await s.close(); }
});

test("a device already stuck on another dialect returns to Egyptian Arabic", async () => {
  const s = await dictation({ init: () => { try { localStorage.setItem("cm_sr_lang_i", "1"); } catch (e) {} } });
  try { assert.equal(await s.page.evaluate(() => window.__sr.lang[0]), "ar-EG"); } finally { await s.close(); }
});

test("no tone is played into an open microphone, round after round", async () => {
  const s = await dictation();
  try {
    await s.page.waitForTimeout(300); await s.page.evaluate(() => { window.__tones.length = 0; });
    for (let i = 0; i < 3; i++) { await s.page.evaluate(() => window.__sr.active && window.__sr.active.abort()); await s.page.waitForTimeout(250); }
    assert.equal(await s.page.evaluate(() => window.__tones.length), 0);
  } finally { await s.close(); }
});

const ANDROID = "Mozilla/5.0 (Linux; Android 14; SM-A346E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";
test("rhythm: speak cue, wait, saved cue, next-student cue, and the microphone opens only after the cue", async () => {
  const s = await dictation();
  try {
    assert.deepEqual(await s.page.evaluate(() => window.__tones.map(t => t.hz)), [660]);
    await s.page.evaluate(() => { window.__tones.length = 0; window.__sr.opened = 0; const st = window.webkitSpeechRecognition.prototype.start; window.webkitSpeechRecognition.prototype.start = function () { window.__sr.opened = Date.now(); return st.call(this); }; });
    await interim(s.page, "محمد أحمد علي سبعتاشر");
    await s.page.waitForFunction(() => window.__sr.opened, null, { timeout: 3000 });
    const r = await s.page.evaluate(() => ({ hz: window.__tones.map(t => t.hz), gap: window.__sr.opened - window.__tones[0].at }));
    assert.deepEqual(r.hz, [880, 1175, 660]);
    assert.ok(r.gap >= 265 && r.gap < 600, `next round opened ${r.gap} ms after the saved cue`);
  } finally { await s.close(); }
});
test("silence on Android: no cues, a longer session is asked for, then a quiet pause", async () => {
  const s = await dictation({ userAgent: ANDROID });
  try {
    await s.page.evaluate(() => { window.__tones.length = 0; });
    const quiet = () => s.page.evaluate(() => { const a = window.__sr.active; a.onerror({ error: "no-speech" }); a._end(); });
    await quiet(); await s.page.waitForTimeout(500);
    assert.equal(await s.page.evaluate(() => window.__sr.active.continuous), true);
    for (let i = 0; i < 3; i++) { await quiet(); await s.page.waitForTimeout(500); }
    assert.equal(await s.page.evaluate(() => !!window.__sr.active), false);
    assert.equal(await s.page.locator("#vcMic").getAttribute("aria-pressed"), "false");
    assert.match(await s.page.locator("#vcMsg").textContent(), /لم تتكلم/);
    assert.equal(await s.page.evaluate(() => window.__tones.length), 0);
    await s.page.locator("#vcMic").click(); await s.page.waitForFunction(() => window.__sr.active, null, { timeout: 2000 });
    assert.equal(await s.page.evaluate(() => window.__sr.active.continuous), false);
  } finally { await s.close(); }
});
test("silence on a computer keeps waiting", async () => {
  const s = await dictation();
  try {
    for (let i = 0; i < 6; i++) { await s.page.evaluate(() => { const a = window.__sr.active; a.onerror({ error: "no-speech" }); setTimeout(() => a._end(), 1); }); await s.page.waitForTimeout(450); }
    assert.equal(await s.page.locator("#vcMic").getAttribute("aria-pressed"), "true");
  } finally { await s.close(); }
});

test("single-grade task: a number or a stray word alone does not cut the sentence", async () => {
  const s = await dictation();
  try {
    const before = await s.page.evaluate(() => window.__sr.starts);
    for (const t of ["لا", "سبعتاشر"]) { await interim(s.page, t); await s.page.waitForTimeout(1000); }
    assert.equal(await s.page.evaluate(() => window.__sr.starts), before, "the same listening round is still open");
    await interim(s.page, "محمد أحمد علي سبعتاشر");
    await s.page.waitForFunction(() => document.querySelector("#vcList .vc-row.ok"), null, { timeout: 1500 });
  } finally { await s.close(); }
});

test("a complete sentence is taken within a second, even when the browser repeats it", async () => {
  const s = await dictation();
  try {
    const t0 = Date.now(); await interim(s.page, "سلمى خالد حسن خمستاشر");
    await s.page.waitForTimeout(300); await interim(s.page, "سلمى خالد حسن خمستاشر");
    await s.page.waitForFunction(() => document.querySelector("#vcList .vc-row"), null, { timeout: 2500 });
    const ms = Date.now() - t0; assert.ok(ms < 1100, `took ${ms} ms`);
  } finally { await s.close(); }
});

test("split task: waits for the remaining grades, then takes them all", async () => {
  const s = await dictation({ task: mock.T2 });
  try {
    await interim(s.page, "سلمى خالد حسن خمستاشر"); await s.page.waitForTimeout(1000);
    assert.equal(await rows(s.page), 0, "one grade of two: keep waiting");
    await interim(s.page, "سلمى خالد حسن خمستاشر تمنتاشر");
    await s.page.waitForFunction(() => /حُفظ تلقائيًا/.test(document.querySelector("#vcList").textContent), null, { timeout: 2500 });
    assert.deepEqual(s.calls.rpc.find(c => c.name === "grade_many").args.rows[0].parts, [15, 18]);
  } finally { await s.close(); }
});
