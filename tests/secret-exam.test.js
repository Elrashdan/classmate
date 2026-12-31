// The secret final exam: made in one call, never offered for release, and left out of every average and course sheet.
// What the student can reach is locked in the database: tests/sql/secret-exam.sql.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, goTask, mock } = require("./support/harness");
const HXT = require("../hx/tasks.js");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const EX = "77777777-7777-4777-8777-777777777777", TITLE = "ورقة الامتحان", SIZES = { phone: { width: 411, height: 850 }, desktop: { width: 1169, height: 780 } };

async function form(size, o = {}) {
  const s = await open(env, "staff.html?ui=new", { viewport: SIZES[size], ...o }); await staffReady(s.page);
  await s.page.evaluate(() => document.querySelector('[data-sgo="new"]').click()); await s.page.waitForSelector(".hxf:not([data-wait]) [data-k=title]"); return s;
}
const publish = async (s, size) => { await s.page.locator(".hxf [data-pub]:visible").first().click(); if (size === "desktop") await s.page.locator(".hxf [data-yes]").click(); else await s.page.locator(".nu-dlg:last-of-type .nu-sw button").press("Enter"); };
// marks: how many students of the course have a mark in the exam. All of them when left out.
async function withExam(o = {}) {
  const s = await open(env, o.url || "staff.html?ui=new", { viewport: SIZES.desktop, init: o.init }), t0 = s.db.tasks[0];
  s.db.tasks.push({ ...t0, id: EX, title: TITLE, grp: null, mode: "manual", exam_kind: "term", released: false, is_midterm: false, at_home: true, max_grade: 60, parts: null, due_at: new Date(Date.now() - 864e5).toISOString() });
  const en = s.db.enrollments.filter(e => e.course_id === mock.CID); s.db.submissions = s.db.submissions.filter(x => x.task_id !== EX);
  en.slice(0, o.marks == null ? en.length : o.marks).forEach(e => s.db.submissions.push({ ...s.db.submissions[0], task_id: EX, student_code: e.student_code, kind: null, url: null, submitted_at: null, grade: 1, bonus: 0, parts: null, feedback: "" }));
  await s.page.reload({ waitUntil: "load" }); await staffReady(s.page); return s;
}

for (const size of ["phone", "desktop"]) test(`${size}: created secret in a single call`, async () => {
  const s = await form(size), p = s.page;
  try {
    await p.locator('.hxf [data-type="exam"]').click();
    assert.equal(await p.locator(".hxf [data-k=title]").inputValue(), "امتحان نهاية الترم");
    await p.locator('.hxf [data-exam="year"]').click(); assert.equal(await p.locator(".hxf [data-k=title]").inputValue(), "امتحان نهاية العام");
    assert.equal(await p.locator(".hxf :is([data-due],[data-day-pick],[data-sw],[data-place])").count(), 0, "no dates or conditions");
    const b = await p.locator('.hxf-ty button').evaluateAll(l => l.map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.width), e.scrollWidth <= e.clientWidth, r.height < 60]; }));
    assert.ok(b.length === 4 && b.every(x => x[0] === b[0][0] && x[1] && x[2]), "equal buttons, one line each");
    await publish(s, size); await p.waitForSelector(".hxf", { state: "detached" });
    const sent = s.calls.rpc.filter(x => /^(create|set|update)_/.test(x.name)); assert.deepEqual(sent.map(x => x.name), ["create_exam"]);
    assert.deepEqual([sent[0].args.p_kind, sent[0].args.p_max, sent[0].args.p_grp], ["year", 60, null]); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("going back to another type leaves nothing of the exam", async () => {
  const s = await form("desktop"), p = s.page;
  try {
    await p.locator('.hxf [data-type="exam"]').click(); await p.locator('.hxf [data-type="manual"]').click();
    assert.equal(await p.locator(".hxf [data-k=title]").inputValue(), ""); assert.equal(await p.locator(".hxf [data-k=max]").inputValue(), "100"); assert.ok(await p.locator(".hxf [data-place]").count());
  } finally { await s.close(); }
});
for (const ui of ["new", "old"]) for (const marks of [3, undefined]) test(`${ui} look, ${marks ? "some" : "all"} marks: no way to announce, and the Excel sheet is there`, async () => {
  const s = await withExam({ url: "staff.html?ui=" + ui, marks }), p = s.page;
  try {
    await goTask(p, EX); await p.waitForTimeout(400);
    assert.equal(await p.locator("#tkRel,#tkMid,#tkShare,[data-unrej]").count(), 0); assert.equal(await p.locator("#tkSheet").count(), 1); assert.ok(await p.locator("#tkSheet").isVisible());
    const txt = await p.locator(ui === "new" ? ".hxg-task" : ".tkh,.tkx-side").allInnerTexts(); assert.doesNotMatch(txt.join(" "), /إعلان الدرجات|جاهز للإعلان|أعلن/); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("the course marks sheet and its averages are the same with it and without it", async () => {
  const s = await withExam(), p = s.page, sheet = async () => {
    await p.evaluate(() => { const st = { v: "course", t: "tasks", sv: "courses" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); });
    const row = p.locator(".pg:not([data-kept]) [data-tk]"); await row.first().waitFor(); const list = (await row.allInnerTexts()).join("\n");
    await p.locator(".hxt-gs").locator("visible=true").first().click(); await p.waitForSelector("dialog table"); await p.waitForTimeout(400); return [list, await p.locator("dialog").last().innerText()]; };
  try {
    const [list, w] = await sheet(); assert.ok(list.includes(TITLE) && /سري/.test(list)); assert.ok(!w.includes(TITLE), "not a column in the marks sheet");
    s.db.tasks = s.db.tasks.filter(t => t.id !== EX); s.db.submissions = s.db.submissions.filter(x => x.task_id !== EX);
    await p.reload({ waitUntil: "load" }); await staffReady(p); assert.equal(w, (await sheet())[1]);
  } finally { await s.close(); }
});
test("voice: «مرفوض» never rejects in an exam", async () => {
  const s = await withExam({ marks: 0 }), p = s.page;
  try {
    await goTask(p, EX); await p.locator("#tkVoice").first().click(); await p.waitForSelector("#vcOv:not([hidden])"); assert.ok(!(await p.locator("#vcOv").innerText()).includes("مشروعك مرفوض"));
  } finally { await s.close(); }
});
test("states: never ready, never waiting on Today before the first mark", () => {
  const t = { id: "x", course_id: "c", title: "ا", mode: "manual", exam_kind: "year", max_grade: 60, due_at: "2026-01-01", grp: null }, en = ["1", "2"].map(c => ({ course_id: "c", student_code: c })), st = g => HXT.build([t], g.map((x, i) => ({ task_id: "x", student_code: String(i + 1), grade: x })), [], [], Date.now(), en)[0].state;
  assert.deepEqual([st([]), st([5]), st([5, 6])], ["new", "grade", "kept"]);
  assert.equal(HXT.build([{ ...t, exam_kind: null }], [{ task_id: "x", student_code: "1", grade: 1 }, { task_id: "x", student_code: "2", grade: 1 }], [], [], Date.now(), en)[0].state, "ready");
});
test("before the database update it says so and creates nothing", async () => {
  const s = await form("desktop"), p = s.page;
  try {
    await s.ctx.route("**/rpc/create_exam", r => r.fulfill({ status: 404, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ code: "PGRST202", message: "Could not find the function public.create_exam in the schema cache" }) }));
    await p.locator('.hxf [data-type="exam"]').click(); await publish(s, "desktop"); await p.waitForFunction(() => /قاعدة البيانات/.test(document.querySelector(".hxf-err").textContent)); assert.equal(s.db.tasks.length, 3);
  } finally { await s.close(); }
});
