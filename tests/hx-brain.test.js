// Hader and the search: many ways of asking one thing get one right answer, from the person's own data only.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, studentReady } = require("./support/harness");
const S = require("./support/brain"), Q = require("./support/questions");

const w = S.load("ar"); global.B = w.HXB;
for (const who of ["student", "staff"]) test(`${who}: every known phrasing gets the right kind of answer`, async () => {
  const bad = [];
  for (const talk of Q[who]) { const ctx = {}; for (const [q, want] of talk) { const r = await w.HXA.ask(q, S[who](), ctx); if (!r || !(want[0] === "?" ? r.say.includes(want.slice(1)) : r.k === want)) bad.push(`${q} -> ${r && r.k}: ${r && r.say} (want ${want})`); } }
  assert.deepEqual(bad, []);
});
test("numbers agree with the course page rules: absences, makeups, cancelled lectures, and what is left", async () => {
  const past = n => new Date(S.NOW - n * 864e5).toISOString(), s = (id, grp, x) => ({ id, grp, ended: true, started_at: past(5), ends_at: past(5), ...x }), e = { student_code: "1", grp: "أ" };
  const F = { sessions: [s("a", "أ"), s("b", "أ"), s("c", "ب"), s("d", "أ", { cancelled: true }), s("e", "أ", { ended: false, ends_at: new Date(S.NOW + 9e6).toISOString() })], att: { c: { 1: { status: "present" } }, b: { 1: { status: "pending" } } } };
  assert.equal(w.HXA.absences(F, e, S.NOW), 1);
  const m = S.student(), r = await w.HXA.ask("فاضلي كام غياب في التاريخ", m, {}); assert.match(r.say, /غبت 3 مرات/); assert.match(r.say, /بعد غياب واحد آخر/); assert.match(r.say, /غيابين آخرين إلى الانسحاب/);
});
test("a follow-up keeps the subject, and a pronoun keeps the course", async () => {
  const ctx = {}, m = S.student(), a = q => w.HXA.ask(q, m, ctx);
  await a("غيابي في التاريخ"); assert.match((await a("ومحاضرتها الجايه امتي")).say, /تاريخ الأثاث/); assert.match((await a("والخامات؟")).say, /تكنولوجيا الخامات/);
});
test("a failed load is an error, never a wrong answer", async () => {
  const m = S.student(); m.tasks = async () => { throw new Error("offline"); }; await assert.rejects(() => w.HXA.ask("ورايا ايه", m, {}));
});
test("the log keeps no student codes and nothing about a named student", () => {
  const sent = []; w.CM.rpc = async (n, a) => { sent.push(a); };
  w.HXA.log("غياب 122400100", { k: "none" }, "staff"); w.HXA.log("غياب سلمى", { k: "stu", ok: true }, "staff"); assert.deepEqual(sent.map(x => x.p_q), ["غياب #"]);
});
test("English: the same engine answers in English", async () => {
  const e = S.load("en"); const r = await e.HXA.ask("how many absences do i have", S.student(), {}); assert.match(r.say, /4 absences/); assert.doesNotMatch(r.say, /[\u0621-\u064a]/);
});
test("search forgives spelling, and an exact name comes alone and first", () => {
  const l = ["محمد أحمد علي", "يوسف محمود إبراهيم", "أحمد سعيد رمضان", "إسراء مصطفى"], f = q => w.HXB.rank(q, l, x => x);
  assert.deepEqual([...f("محمد")], ["محمد أحمد علي"]); assert.equal(f("اسراء مصطفي")[0], "إسراء مصطفى"); assert.equal(f("ابراهييم")[0], "يوسف محمود إبراهيم"); assert.equal(f("زرافة").length, 0);
});

let env; test.before(async () => { env = await boot(); }); test.after(async () => { await env.close(); });
const zoom = () => addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = "html{-webkit-text-size-adjust:130%;text-size-adjust:130%}"; document.head.append(s); });
const say = p => p.locator(".nu-hader .nu-hd-t"), ask = async (p, q) => { await p.locator(".nu-hader input").fill(q); await p.keyboard.press("Enter"); };
const inside = p => p.evaluate(() => { const r = document.querySelector(".nu-hd-in").getBoundingClientRect(), i = document.querySelector(".nu-hd-r").getBoundingClientRect(), x = document.querySelector(".nu-hd-in"); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && i.top >= 0 && [...x.querySelectorAll("*")].filter(e => e.checkVisibility() && !e.closest(".nu-hd-tag")).every(e => { const b = e.getBoundingClientRect(); return b.left >= r.left - 1 && b.right <= r.right + 1; }); });
for (const [size, viewport, o] of [["phone, large text", { width: 411, height: 860 }, { init: zoom }], ["tablet", { width: 834, height: 1194 }, {}], ["desktop", { width: 1169, height: 780 }, {}], ["phone on its side", { width: 844, height: 390 }, {}]]) test(`${size}: a long answer fits the screen, and a tapped student opens`, async () => {
  const s = await open(env, "staff.html?ui=new", { viewport, ...o }); await staffReady(s.page);
  try {
    await s.page.evaluate(() => document.querySelector("#goHelp2").click()); await s.page.waitForSelector(".nu-hader[open]"); await ask(s.page, "مين اكتر واحد بيغيب");
    await s.page.waitForSelector(".nu-hader .nu-hd-i"); await s.page.waitForTimeout(350); assert.ok(await inside(s.page), "the answer stays on the screen");
    const name = await s.page.locator(".nu-hd-i b").first().innerText(); await s.page.locator(".nu-hd-i").first().click();
    await s.page.waitForFunction(n => { const p = document.querySelector("#pane-students"); return p && !p.hidden && p.innerText.includes(n); }, name); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("staff search: a question goes to Hader, a misspelt course and screen are found, and a student from another course opens there", async () => {
  const s = await open(env, "staff.html?ui=new", { viewport: { width: 1169, height: 780 }, tweak: db => { db.courses.push({ ...db.courses[0], id: "11111111-1111-4111-8111-111111111119", name: "تاريخ الأثاث" }); db.enrollments.push({ ...db.enrollments[0], course_id: "11111111-1111-4111-8111-111111111119", student_code: "133300777", name: "إسراء مصطفى نصار" }); } }); await staffReady(s.page);
  const type = async q => { await s.page.locator("#topQ").fill(q); }, hit = t => s.page.locator("#topQR [data-sqk]", { hasText: t }).first();
  try {
    await type("تصميمت"); await hit("تصميمات العمارة").waitFor(); await type("انزارات"); await hit("الإنذارات").waitFor();
    await type("مين غاب اخر محاضره"); await s.page.locator("#topQR [data-sqk=q]").click(); await s.page.locator(".nu-hd-a button", { hasText: "تصميمات العمارة" }).click();   /* two courses and none open: he asks which one */
    await s.page.waitForFunction(() => /حضر \d+ من \d+/.test((document.querySelector(".nu-hader .nu-hd-t") || {}).textContent || "")); await s.page.keyboard.press("Escape"); await s.page.waitForSelector(".nu-hader", { state: "detached" });
    await type("اسراء مصطفي"); await hit("إسراء مصطفى").click(); await s.page.waitForFunction(() => { const p = document.querySelector("#pane-students"); return p && !p.hidden && /إسراء مصطفى/.test(p.innerText); });
    assert.equal(await s.page.evaluate(() => localStorage.getItem("cm_course")), "11111111-1111-4111-8111-111111111119"); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("staff home: the next lecture comes from the published timetable, and the work to mark is what the page shows", async () => {
  const s = await open(env, "staff.html?ui=new", { viewport: { width: 1169, height: 780 }, tweak: db => { const day = (new Date().getDay() + 1) % 7, p = { e: db.courses[0].owner_email, n: "د. أحمد راشد", k: "prof" };
    db.tt = { tt: { id: "tt1", published: true, days: [0, 1, 2, 3, 4, 5, 6], periods: [{ from: "09:00", to: "11:00" }, { from: "11:00", to: "13:00" }] }, cohorts: [{ id: "c", level: 3, groups: ["أ"] }], slots: [{ id: "s", cohort_id: "c", day, p_from: 2, p_to: 2, title: db.courses[0].name, course_id: db.courses[0].id, room: "مرسم 7", staff: [p], team: [{ g: "أ", room: "مرسم 7", staff: [p] }] }] }; } }); await staffReady(s.page);
  try {
    await s.page.evaluate(() => document.querySelector("#goHelp2").click()); await s.page.waitForSelector(".nu-hader[open]"); await ask(s.page, "محاضرتي الجاية امتى"); await s.page.waitForFunction(() => /غدًا الساعة 11:00.*مرسم 7/.test(document.querySelector(".nu-hd-t").textContent));
    await ask(s.page, "فاضل كام واحد مصححتلوش"); await s.page.waitForFunction(() => /لم تُرصد بعد/.test(document.querySelector(".nu-hd-t").textContent));
    const [n, page] = await s.page.evaluate(() => [+/: (\d+)/.exec(document.querySelector(".nu-hd-t").textContent)[1], HXT.all().filter(r => r.state === "grade").reduce((a, r) => a + r.left, 0)]); assert.ok(n > 0); assert.equal(n, page); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("old look: the search still works and Hader's row is not offered", async () => {
  const s = await open(env, "staff.html?ui=old", { viewport: { width: 1169, height: 780 } }); await staffReady(s.page);
  try { await s.page.locator("#topQ").fill("مشروع الوجهه"); await s.page.locator("#topQR [data-sqk=t]").first().waitFor(); assert.equal(await s.page.locator("#topQR [data-sqk=q]").count(), 0); assert.deepEqual(s.errors, []); } finally { await s.close(); }
});
test("help centre: a question about one's own data is answered above the guide", async () => {
  const s = await open(env, "index.html?ui=new", { viewport: { width: 411, height: 860 }, loggedIn: false, student: true, init: zoom }); await studentReady(s.page);
  try { await s.page.evaluate(() => document.querySelector("#helpBtn2").click()); await ask(s.page, "كلام غير مفهوم"); await s.page.waitForFunction(() => /أستطيع/.test(document.querySelector(".nu-hd-t").textContent)); await s.page.locator(".nu-hd-a button", { hasText: "راسل الإدارة" }).click();
    await s.page.locator('[data-hct="ask"]').click(); await s.page.locator("#hcQ").fill("غيابي كام"); await s.page.waitForSelector(".hc-data"); assert.match(await s.page.locator(".hc-data").innerText(), /غبت 4 مرات/); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("Hader: a moved student is not asked for what was due before the move, nor for the other group's work", async () => {
  const day = n => new Date(Date.now() + n * 864e5).toISOString(), t = (id, title, grp, due) => ({ id, course_id: "c1", title, grp, max_grade: 10, mode: "submit", due_at: day(due) });
  const tasks = [t("a1", "لوحة أولى", "أ", -30), t("b1", "لوحة ثانية", "ب", -30), t("b2", "لوحة ثالثة", "ب", -2)];
  const say = async (x, subs = {}) => { const m = S.staff(), e = (await m.students(["20230103"], true))[0]; Object.assign(e, x); m.students = async () => [e]; m.student = async () => ({ sessions: [], att: {}, tasks, subs }); const r = await w.HXA.ask("تكليفات 20230103", m, {}); return [r.say, (r.rows || []).map(y => y.t)]; };
  const mv = { grp_moves: [{ from: "أ", to: "ب", at: day(-10) }] };
  let r = await say({}); assert.match(r[0], /0 من 2/); assert.deepEqual(Array.from(r[1]).sort(), ["لوحة ثالثة", "لوحة ثانية"]);
  r = await say(mv); assert.match(r[0], /0 من 1/); assert.deepEqual(Array.from(r[1]), ["لوحة ثالثة"]);
  r = await say({ ...mv, spared: ["b2"] }); assert.match(r[0], /0 من 0/);
  r = await say(mv, { a1: { grade: 7 } }); assert.match(r[0], /1 من 2/);
});
