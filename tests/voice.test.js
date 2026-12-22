// Voice grade dictation ("رصد الدرجات بالصوت"): end-to-end through the real staff page,
// with the Web Speech API replaced by a scriptable fake and Supabase mocked.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, goTask, mock } = require("./support/harness");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });

async function openDictation(o = {}) {
  const s = await open(env, "staff.html", o);
  await staffReady(s.page);
  await goTask(s.page, o.task || mock.T1);
  await s.page.locator("#tkVoice").first().click();
  await s.page.waitForSelector("#vcOv:not([hidden]) #vcMic", { timeout: 5000 });
  return s;
}
const sr = (page, fn, ...a) => page.evaluate(([fn, a]) => window.__sr[fn](...a), [fn, a]);
const srState = page => page.evaluate(() => ({ starts: window.__sr.starts, lang: window.__sr.lang.slice(), active: !!window.__sr.active }));

test("dictating a name and a grade auto-saves it for the right student", async () => {
  const s = await openDictation();
  try {
    await s.page.waitForFunction(() => window.__sr.active, null, { timeout: 3000 });
    assert.equal(await s.page.locator("#vcMic").getAttribute("aria-pressed"), "true");
    await sr(s.page, "say", "محمد أحمد علي سبعتاشر");
    await s.page.waitForFunction(() => document.querySelector("#vcList .vc-row"), null, { timeout: 3000 });
    await s.page.waitForFunction(() => /حُفظ تلقائيًا/.test(document.querySelector("#vcList").textContent), null, { timeout: 3000 });
    const call = s.calls.rpc.find(c => c.name === "grade_many");
    assert.ok(call, "grade_many was called");
    assert.deepEqual(call.args.rows, [{ code: "122400100", grade: 17, bonus: 0 }]);
    assert.equal(call.args.p_source, "بالإملاء الصوتي");
    // The loop keeps listening for the next student.
    await s.page.waitForFunction(() => window.__sr.active, null, { timeout: 3000 });
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

test("split task: grades land in sub-projects in spoken order", async () => {
  const s = await openDictation({ task: mock.T2 });
  try {
    await s.page.waitForFunction(() => window.__sr.active, null, { timeout: 3000 });
    await sr(s.page, "say", "سلمى خالد حسن خمستاشر تمنتاشر");
    await s.page.waitForFunction(() => /حُفظ تلقائيًا/.test(document.querySelector("#vcList").textContent), null, { timeout: 4000 });
    const call = s.calls.rpc.find(c => c.name === "grade_many");
    assert.deepEqual(call.args.rows[0].parts, [15, 18]);
    assert.equal(call.args.rows[0].code, "122400101");
  } finally { await s.close(); }
});

test("an ambiguous or unknown name is held for review, never auto-saved", async () => {
  const s = await openDictation();
  try {
    await s.page.waitForFunction(() => window.__sr.active, null, { timeout: 3000 });
    await sr(s.page, "say", "شخص غير موجود تسعتاشر");
    await s.page.waitForFunction(() => document.querySelector("#vcList .vc-row"), null, { timeout: 3000 });
    await s.page.waitForTimeout(400);
    assert.equal(s.calls.rpc.filter(c => c.name === "grade_many").length, 0);
    assert.match(await s.page.locator("#vcList .vc-row").first().getAttribute("class"), /bad|warn/);
  } finally { await s.close(); }
});

test("microphone denied: listening stops and the user is told how to allow it", async () => {
  const s = await openDictation({ init: () => { window.__srPreset = { failAlways: { error: "not-allowed" } }; } });
  try {
    await s.page.waitForFunction(() => window.__sr.active, null, { timeout: 3000 });
    await s.page.evaluate(() => { window.__sr.failAlways = { error: "not-allowed" }; });
    await s.page.locator("#vcMic").click();   // user pauses the auto-start round
    await s.page.locator("#vcMic").click();   // and starts again: now the browser refuses
    await s.page.waitForFunction(() => !document.querySelector("#vcMsg").hidden, null, { timeout: 3000 });
    assert.match(await s.page.locator("#vcMsg").textContent(), /الميكروفون/);
    const a = await srState(s.page); await s.page.waitForTimeout(800); const b = await srState(s.page);
    assert.equal(b.starts, a.starts, "no further recognition rounds after a permission refusal");
    assert.equal(await s.page.locator("#vcMic").getAttribute("aria-pressed"), "false");
  } finally { await s.close(); }
});

test("audio-capture failures back off and stop instead of spinning forever", async () => {
  const s = await openDictation();
  try {
    await s.page.evaluate(() => { window.__sr.failAlways = { error: "audio-capture" }; if (window.__sr.active) window.__sr.active.abort(); });
    await s.page.waitForTimeout(2500);
    const st = await srState(s.page);
    assert.ok(st.starts < 12, `expected backoff, saw ${st.starts} recognition starts in 2.5s`);
    await s.page.waitForFunction(() => !document.querySelector("#vcMsg").hidden, null, { timeout: 8000 });
    assert.match(await s.page.locator("#vcMsg").textContent(), /الميكروفون/);
  } finally { await s.close(); }
});

test("network errors retry with a visible notice and recover when speech returns", async () => {
  const s = await openDictation();
  try {
    await s.page.evaluate(() => { window.__sr.failAlways = { error: "network" }; if (window.__sr.active) window.__sr.active.abort(); });
    await s.page.waitForTimeout(2000);
    const st = await srState(s.page);
    assert.ok(st.starts < 10, `network retries must back off, saw ${st.starts}`);
    assert.match(await s.page.locator("#vcMsg").textContent(), /إنترنت/);
    await s.page.evaluate(() => { window.__sr.failAlways = null; });
    await s.page.waitForFunction(() => window.__sr.active, null, { timeout: 8000 });
    await sr(s.page, "say", "يوسف محمود إبراهيم عشرين");
    await s.page.waitForFunction(() => /حُفظ تلقائيًا/.test(document.querySelector("#vcList").textContent), null, { timeout: 4000 });
  } finally { await s.close(); }
});

test("unsupported Egyptian dialect falls back to standard Arabic recognition", async () => {
  const s = await openDictation({ init: () => {} });
  try {
    await s.page.evaluate(() => { window.__sr.failAlways = { error: "language-not-supported", lang: "ar-EG" }; if (window.__sr.active) window.__sr.active.abort(); });
    await s.page.waitForFunction(() => window.__sr.active, null, { timeout: 4000 });
    const st = await srState(s.page);
    assert.notEqual(st.lang[st.lang.length - 1], "ar-EG");
    await sr(s.page, "say", "مريم عمرو سيد ستاشر");
    await s.page.waitForFunction(() => /حُفظ تلقائيًا/.test(document.querySelector("#vcList").textContent), null, { timeout: 4000 });
  } finally { await s.close(); }
});

test("save failure keeps the line and explains it; nothing is lost", async () => {
  const s = await openDictation();
  try {
    s.calls.failGrade = true;
    await s.page.waitForFunction(() => window.__sr.active, null, { timeout: 3000 });
    await sr(s.page, "say", "عمر طارق فؤاد اتناشر");
    await s.page.waitForFunction(() => /لم يُحفظ تلقائيًا/.test(document.querySelector("#vcMsg").textContent), null, { timeout: 4000 });
    assert.equal(await s.page.locator("#vcList .vc-row").count(), 1);
    s.calls.failGrade = false;
    await s.page.locator("#vcSave").click();
    // Approving saves the reviewed lines and closes the dictation panel.
    await s.page.waitForFunction(() => document.querySelector("#vcOv").hidden, null, { timeout: 4000 });
    assert.equal(s.db.submissions.find(x => x.student_code === "122400104").grade, 12);
  } finally { await s.close(); }
});

test("browser without speech recognition: typed sentences still record grades", async () => {
  const s = await openDictation({ speech: "none" });
  try {
    assert.equal(await s.page.locator("#vcMic").isDisabled(), true);
    await s.page.locator("#vcType").fill("هبة مصطفى كمال 19");
    await s.page.locator("#vcType").press("Enter");
    await s.page.waitForFunction(() => /حُفظ تلقائيًا/.test(document.querySelector("#vcList").textContent), null, { timeout: 4000 });
    assert.equal(s.calls.rpc.find(c => c.name === "grade_many").args.rows[0].code, "122400107");
  } finally { await s.close(); }
});

test("leaving the page pauses listening; closing stops the microphone", async () => {
  const s = await openDictation();
  try {
    await s.page.waitForFunction(() => window.__sr.active, null, { timeout: 3000 });
    await s.page.evaluate(() => { Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true }); document.dispatchEvent(new Event("visibilitychange")); });
    await s.page.waitForFunction(() => !window.__sr.active, null, { timeout: 2000 });
    assert.equal(await s.page.locator("#vcMic").getAttribute("aria-pressed"), "false");
    await s.page.evaluate(() => { Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true }); });
    await s.page.locator("#vcClose").click();
    await s.page.waitForFunction(() => document.querySelector("#vcOv").hidden, null, { timeout: 2000 });
    const a = (await srState(s.page)).starts; await s.page.waitForTimeout(600);
    assert.equal((await srState(s.page)).starts, a);
  } finally { await s.close(); }
});

async function openViewerDictation(o = {}) {
  const s = await open(env, "staff.html", o);
  await staffReady(s.page);
  await goTask(s.page, mock.T3);
  await s.page.locator("#tkGrader").first().click();
  await s.page.waitForSelector("#grOv:not([hidden]) #grVc", { timeout: 6000 });
  await s.page.locator("#grVc").click();
  await s.page.waitForFunction(() => window.__sr.active, null, { timeout: 3000 });
  return s;
}

test("work viewer: a spoken grade is saved for the student on screen", async () => {
  const s = await openViewerDictation();
  try {
    const shown = await s.page.locator("#grOv").textContent();
    await sr(s.page, "say", "خمستاشر");
    await s.page.waitForTimeout(1200);
    const call = s.calls.rpc.find(c => c.name === "grade_many");
    assert.ok(call, "grade_many was called from the viewer");
    const who = mock.NAMES[Number(call.args.rows[0].code) - 122400100];
    assert.ok(shown.includes(who), `saved for ${who}, who must be the student on screen`);
    assert.equal(Number(call.args.rows[0].grade), 15);
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

test("work viewer: microphone failures back off and stop with a message", async () => {
  const s = await openViewerDictation();
  try {
    await s.page.evaluate(() => { window.__sr.failAlways = { error: "audio-capture" }; if (window.__sr.active) window.__sr.active.abort(); });
    await s.page.waitForTimeout(2500);
    const st = await srState(s.page);
    assert.ok(st.starts < 12, `expected backoff in viewer, saw ${st.starts}`);
    await s.page.waitForFunction(() => /الميكروفون/.test(document.querySelector("#grOv").textContent), null, { timeout: 8000 });
  } finally { await s.close(); }
});
