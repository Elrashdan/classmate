// iPhone voice grading. WebKit behaviour is simulated (one growing result list, silent sessions, "aborted" errors);
// this does not replace a try on a real iPhone.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path"), vm = require("vm");
const { boot, open, staffReady, goTask, VIEWPORTS, mock } = require("./support/harness");
const UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const hv = () => { const c = { window: {} }; vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(__dirname, "../voice.js"), "utf8"), c); return c.window.HV; };

async function iphone(o = {}) {
  const s = await open(env, "staff.html", { userAgent: UA, isMobile: true, viewport: VIEWPORTS.mobile, init: () => {
    window.__audio = 0; const p = (window.AudioContext || window.webkitAudioContext).prototype, c = p.createOscillator; p.createOscillator = function () { window.__audio++; return c.call(this); };
  }, ...o });
  await staffReady(s.page); await goTask(s.page, o.task || mock.T1);
  await s.page.locator("#tkVoice").first().click();
  await s.page.waitForSelector("#vcOv:not([hidden]) #vcMic", { timeout: 5000 });
  return s;
}
const list = (p, items) => p.evaluate(i => window.__sr.list(i), items);
const saved = s => s.calls.rpc.filter(c => c.name === "grade_many").flatMap(c => c.args.rows.map(r => [r.code, r.parts || r.grade]));
const until = async (f, ms = 4000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f()) return; await new Promise(r => setTimeout(r, 50)); } assert.fail("timed out"); };

test("stream: only the new words are read, even after the browser rewrites the old ones", () => {
  const st = hv().stream();
  const a = [{ t: "محمد أحمد خمسة عشر", fin: false }];
  assert.equal(st.rest(a), "محمد احمد خمسه عشر"); st.take(a);
  assert.equal(st.rest([{ t: "محمد أحمد 15 سلمى خالد", fin: false }]), "سلمي خالد");
  assert.equal(st.rest([{ t: "محمد احمد علي 15 سلمى خالد 12", fin: false }]), "سلمي خالد 12");
  assert.equal(st.rest([{ t: "محمد أحمد 15", fin: true }, { t: "سلمى خالد 12", fin: false }]), "سلمي خالد 12");
  const b = [{ t: "محمد أحمد 15", fin: true }, { t: "سلمى خالد 12", fin: true }]; st.take(b);
  assert.equal(st.rest(b), "");
  assert.equal(st.rest([...b, { t: "يوسف محمود 9", fin: false }]), "يوسف محمود 9");
});
test("tail: the beginning of the next name is not swallowed", () => {
  const HV = hv();
  assert.equal(HV.tail("محمد أحمد 17 سلمى خالد"), 2); assert.equal(HV.tail("محمد أحمد 17"), 0); assert.equal(HV.tail("محمد أحمد"), 0);
});

test("iPhone: one open session takes student after student, with no app sound", async () => {
  const s = await iphone();
  try {
    await s.page.waitForFunction(() => window.__sr.active, null, { timeout: 3000 });
    await list(s.page, [["محمد أحمد علي سبعتاشر سلمى", false]]);
    await until(() => saved(s).length === 1);
    await list(s.page, [["محمد أحمد علي 17 سلمى خالد حسن 15", false]]);
    await until(() => saved(s).length === 2);
    await list(s.page, [["محمد أحمد علي 17 سلمى خالد حسن 15", true], ["يوسف محمود إبراهيم 20", true]]);
    await until(() => saved(s).length === 3);
    assert.deepEqual(saved(s), [["122400100", 17], ["122400101", 15], ["122400102", 20]]);
    assert.deepEqual(await s.page.evaluate(() => [window.__sr.starts, window.__sr.aborts, window.__audio, window.__sr.active.continuous]), [1, 0, 0, true]);
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

test("iPhone split task: grades spread over two utterances", async () => {
  const s = await iphone({ task: mock.T2 });
  try {
    await s.page.waitForFunction(() => window.__sr.active, null, { timeout: 3000 });
    await list(s.page, [["سلمى خالد حسن 15", true]]); await s.page.waitForTimeout(600);
    await list(s.page, [["سلمى خالد حسن 15", true], ["18", true]]);
    await until(() => saved(s).length === 1); assert.deepEqual(saved(s), [["122400101", [15, 18]]]);
  } finally { await s.close(); }
});

test("iPhone: repeated 'aborted' failures stop with a clear message instead of pretending to listen", async () => {
  const s = await iphone();
  try {
    await s.page.evaluate(() => { window.__sr.failAlways = { error: "aborted" }; window.__sr.active.abort(); });
    await s.page.waitForFunction(() => /ميكروفون لوحة المفاتيح/.test(document.querySelector("#vcMsg").textContent), null, { timeout: 9000 });
    assert.equal(await s.page.locator("#vcMic").getAttribute("aria-pressed"), "false");
    const n = await s.page.evaluate(() => window.__sr.starts); await s.page.waitForTimeout(900);
    assert.equal(await s.page.evaluate(() => window.__sr.starts), n);
  } finally { await s.close(); }
});

test("iPhone: a session that receives no sound says so and points to the keyboard microphone", async () => {
  const s = await iphone();
  try {
    await s.page.waitForFunction(() => /لم يصلنا أي صوت/.test(document.querySelector("#vcMsg").textContent), null, { timeout: 20000 });
  } finally { await s.close(); }
});

test("iPhone keyboard microphone: sentences are saved one by one without Enter", async () => {
  const s = await iphone();
  try {
    await s.page.locator("#vcKbd").click();
    assert.equal(await s.page.evaluate(() => document.activeElement.id), "vcType");
    assert.equal(await s.page.evaluate(() => !!window.__sr.active), false, "the browser microphone is released");
    const dictate = v => s.page.evaluate(v => { const i = document.querySelector("#vcType"); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); }, v);
    await dictate("محمد أحمد علي سبعتاشر"); await until(() => saved(s).length === 1);
    await dictate("محمد أحمد علي 17 سلمى خالد حسن 15"); await until(() => saved(s).length === 2);
    assert.deepEqual(saved(s), [["122400100", 17], ["122400101", 15]]);
  } finally { await s.close(); }
});

test("iPhone work viewer: grades go to the student on screen, then the next", async () => {
  const s = await open(env, "staff.html", { userAgent: UA, isMobile: true, viewport: VIEWPORTS.mobile });
  try {
    await staffReady(s.page); await goTask(s.page, mock.T3);
    await s.page.locator("#tkGrader").first().click(); await s.page.waitForSelector("#grOv:not([hidden]) #grVc", { timeout: 6000 });
    await s.page.locator("#grVc").click(); await s.page.waitForFunction(() => window.__sr.active, null, { timeout: 3000 });
    await list(s.page, [["15", false]]); await until(() => saved(s).length === 1); await s.page.waitForTimeout(300);
    await list(s.page, [["15 12", false]]); await until(() => saved(s).length === 2);
    const r = saved(s); assert.deepEqual(r.map(x => x[1]), [15, 12]); assert.notEqual(r[0][0], r[1][0]);
  } finally { await s.close(); }
});
