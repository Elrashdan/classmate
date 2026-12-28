// Assignments of all courses in one list: states, order, counts, saving a grade beside the list.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, mock } = require("./support/harness");
const { pressAll } = require("./support/press");
const HXT = require("../hx/tasks.js");
const { T1, T2, T3, CID } = mock;

const NOW = Date.parse("2026-12-22T10:00:00Z"), day = d => new Date(NOW + d * 864e5).toISOString();
const T = (id, x) => Object.assign({ id, course_id: "c", title: id, max_grade: 20, due_at: day(-1), mode: "submit", parts: null, released: false, grp: null }, x);
const S = (task_id, code, grade, x) => Object.assign({ task_id, student_code: code, submitted_at: day(-2), grade, parts: null, rejected_at: null }, x);
const EN = ["1", "2", "3"].map(c => ({ course_id: "c", student_code: c, grp: "أ" }));
const st = (t, subs) => HXT.build([t], subs, [], [], NOW, EN)[0].state;
test("each state follows from the work that arrived and its grades", () => {
  assert.equal(st(T("a", { released: true }), [S("a", "1", 15)]), "published");
  assert.equal(st(T("a"), [S("a", "1", 15), S("a", "2", 12)]), "ready");
  assert.equal(st(T("a"), [S("a", "1", 15), S("a", "2", null)]), "grade");
  assert.equal(st(T("a", { mode: "manual" }), []), "grade");
  assert.equal(st(T("a", { mode: "manual", due_at: day(2) }), []), "collecting");
  assert.equal(st(T("a", { due_at: day(2) }), []), "collecting");
  assert.equal(st(T("a", { mode: "manual" }), ["1", "2", "3"].map(c => S("a", c, 9, { submitted_at: null }))), "ready");
  assert.equal(st(T("a", { parts: [{ name: "x", max: 10 }, { name: "y", max: 10 }] }), [S("a", "1", 7, { parts: [7, null] })]), "grade");
  assert.equal(st(T("a"), [S("a", "1", null, { rejected_at: day(-1) })]), "collecting");
});
test("work handed in after the grades were announced needs grading again, and only that work", () => {
  const b = (t, subs) => HXT.build([t], subs, [], [], NOW, EN)[0], R = { released: true };
  const r = b(T("a", R), [S("a", "1", 15), S("a", "2", null), S("a", "3", 0)]);
  assert.equal(r.state, "grade"); assert.equal(r.left, 1); assert.equal(r.released, true);   // a recorded zero is a grade
  assert.ok(HXT.inTab(r, "grade") && HXT.inTab(r, "published") && HXT.inTab(r, "all") && !HXT.inTab(r, "ready"));
  assert.equal(b(T("a", R), [S("a", "1", 15), S("a", "2", null, { submitted_at: null })]).state, "published");
  assert.equal(b(T("a", R), [S("a", "1", 15), S("a", "2", null, { rejected_at: day(-1) })]).state, "published");
  assert.equal(b(T("a", { ...R, mode: "manual" }), [S("a", "1", 15)]).state, "published");
  assert.equal(b(T("a", { ...R, parts: [{ name: "x", max: 10 }, { name: "y", max: 10 }] }), [S("a", "1", 7, { parts: [7, null] })]).state, "published");
});
test("work that needs grading comes first, oldest first", () => {
  const r = HXT.sort(HXT.build([T("pub", { released: true }), T("late", { due_at: day(-1), mode: "manual" }), T("col", { due_at: day(3) }), T("old", { due_at: day(-5), mode: "manual" }), T("ready")], [S("ready", "1", 9)], [], [], NOW, EN));
  assert.deepEqual(r.map(x => x.id), ["old", "late", "ready", "col", "pub"]);
});

let env;
test("the lecturer can order assignments by name, date or group, and show one group", () => {
  const l = HXT.build([T("ب", { due_at: day(3), created_at: day(-1) }), T("أ", { due_at: day(5), created_at: day(-3), grp: "ب" }), T("ج", { due_at: day(1), created_at: day(-2), grp: "أ" })], [], [], [], NOW, EN), ids = (r, by) => HXT.order(r, by).map(x => x.id).join("");
  assert.equal(ids(l, "az"), "أبج"); assert.equal(ids(l, "due"), "جبأ"); assert.equal(ids(l, "new"), "بجأ"); assert.equal(ids(l, "old"), "أجب"); assert.equal(ids(l, "grp"), "جأب");
  assert.equal(ids(HXT.ofGroup(l, "أ"), "az"), "بج"); assert.equal(HXT.ofGroup(l, "all").length, 3);
});
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const SIZES = { phone: { width: 390, height: 844 }, tablet: { width: 834, height: 1194 }, desktop: { width: 1440, height: 900 } };
async function list(viewport, o = {}) { const s = await open(env, "staff.html?ui=new", { viewport, ...o }); await staffReady(s.page); await s.page.locator('.nu-list [data-sgo="tasks"]').click(); return s; }

for (const [size, vp] of Object.entries(SIZES)) test(`${size}: every tab's count equals the rows it shows`, async () => {
  const s = await list(vp);
  try {
    await s.page.waitForSelector(".hxt-row"); assert.equal(await s.page.locator(".hxt-row").count(), 3);
    for (const b of await s.page.locator(".hxt-tabs button").all()) { const n = +(await b.innerText()).match(/\d+/)[0]; await b.click(); assert.equal(await s.page.locator(".hxt-row").count(), n, await b.innerText()); }
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("a late submission on announced grades is counted, and the viewer opens on it", async () => {
  const s = await list(SIZES.desktop), p = s.page;
  try {
    const l = s.db.submissions.filter(x => x.task_id === T3 && x.submitted_at), last = l[l.length - 1]; s.db.tasks.find(t => t.id === T3).released = true;
    l.forEach((x, i) => { x.grade = x === last ? null : i; });
    await p.reload(); await staffReady(p); await p.locator('.nu-list [data-sgo="tasks"]').click(); await p.locator('.hxt-tabs [data-tab="grade"]').click();
    const row = p.locator(`.hxt-row[data-row="${T3}"]`); await row.waitFor(); assert.match(await row.innerText(), /بحاجة إلى تصحيح[\s\S]*أُعلنت الدرجات/);
    await row.click(); assert.equal(await p.locator(".hxt-pane [data-rel]").count(), 0); await p.locator(".hxt-pane [data-grade]").first().click();
    await p.locator("#grOv:not([hidden])").waitFor(); const name = s.db.enrollments.find(e => e.student_code === last.student_code).name;
    await p.waitForFunction(n => document.querySelector("#grOv").innerText.includes(n), name);
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("no course yet: says so and opens the new course window", async () => {
  const s = await list(SIZES.phone, { noCourses: true });
  try { await s.page.getByRole("button", { name: "أضف أول مادة" }).click(); await s.page.waitForSelector(".nu-dlg .hxs-nw"); } finally { await s.close(); }
});
test("a list that cannot load offers another try, and the try works", async () => {
  const s = await open(env, "staff.html?ui=new", { viewport: SIZES.phone }); await staffReady(s.page);
  try {
    let fail = true; await s.page.route(/rest\/v1\/submissions/, r => fail ? r.fulfill({ status: 503, contentType: "application/json", body: '{"message":"down"}' }) : r.fallback());
    await s.page.reload(); await staffReady(s.page); await s.page.locator("#hxd").getByRole("button", { name: "حاول مرة أخرى" }).waitFor(); await s.page.locator('.nu-list [data-sgo="tasks"]').click(); await s.page.getByRole("button", { name: "حاول مرة أخرى" }).waitFor();
    fail = false; await s.page.getByRole("button", { name: "حاول مرة أخرى" }).click(); await s.page.waitForSelector(".hxt-row");
  } finally { await s.close(); }
});
test("phone: a card opens its assignment, and Back returns to the list", async () => {
  const s = await list(SIZES.phone);
  try { await s.page.locator(".hxt-row", { hasText: "مشروع الواجهة" }).click(); await s.page.waitForSelector("#tkVoice", { state: "attached" }); await s.page.goBack(); await s.page.waitForSelector(".hxt-row"); } finally { await s.close(); }
});
test("computer: a grade typed beside the list is saved once, keeps the old note, and is counted until saved", async () => {
  const s = await list(SIZES.desktop);
  try {
    s.db.submissions.find(x => x.task_id === T3).feedback = "ملاحظة قديمة";
    await s.page.locator(".hxt-row", { hasText: "بحث الخامات" }).click(); await s.page.waitForSelector(".hxt-pane .hxt-g");
    const box = s.page.locator('.hxt-pane .hxt-g[data-code="122400100"]'); await box.fill("25"); await box.blur(); assert.equal(await s.page.locator(".hxt-save [data-save]").isDisabled(), true);
    await box.fill("17"); assert.match(await s.page.locator(".hxt-save").innerText(), /تغيير واحد لم يُحفظ/);
    await s.page.locator(".hxt-save [data-save]").dblclick(); await s.page.waitForFunction(() => !document.querySelector(".hxt-save"));
    const c = s.calls.rpc.filter(x => x.name === "grade_many"); assert.equal(c.length, 1); assert.equal(c[0].args.tid, T3); assert.deepEqual(c[0].args.rows, [{ code: "122400100", grade: 17, bonus: 0, feedback: "ملاحظة قديمة" }]);
    assert.equal(await s.page.locator('.hxt-pane .hxt-g[data-code="122400100"]').inputValue(), "17");
  } finally { await s.close(); }
});
test("computer: a failed save keeps the typed grade", async () => {
  const s = await list(SIZES.desktop, { failRpc: ["grade_many"] });
  try {
    await s.page.locator(".hxt-row", { hasText: "بحث الخامات" }).click(); await s.page.locator('.hxt-g[data-code="122400100"]').fill("12"); await s.page.locator(".hxt-save [data-save]").click();
    await s.page.waitForSelector(".hxt-save [role=alert]"); assert.equal(await s.page.locator('.hxt-g[data-code="122400100"]').inputValue(), "12");
  } finally { await s.close(); }
});
for (const [size, viewport] of Object.entries(SIZES)) test(`${size}: every control of the list answers`, async () => {
  const s = await open(env, "staff.html?ui=new", { viewport });
  try {
    const screen = async p => { await p.goto(env.srv.url + "/staff.html?ui=new"); await staffReady(p); await p.locator('.nu-list [data-sgo="tasks"]').click(); await p.waitForSelector(".hxt-row"); await p.waitForTimeout(350); };
    const r = await pressAll(s.page, { screen, within: ".hxt,header.top", skip: /^input\.?|«الدرجة/, calls: s.calls.rpc, errors: s.errors });
    assert.deepEqual([r.dead, r.covered, r.errors, r.noisy], [[], [], [], false]); assert.ok(r.pressed > 6);
  } finally { await s.close(); }
});
test("computer: a new assignment starts from the list", async () => {
  const s = await list(SIZES.desktop);
  try { await s.page.locator('.hxt [data-sgo="new"]').click(); await s.page.waitForSelector(".hxf [data-k=title]"); } finally { await s.close(); }
});
test("small laptop: the round button never sits on the save bar", async () => {
  const s = await list({ width: 1280, height: 800 });
  try { await s.page.locator(".hxt-row", { hasText: "بحث الخامات" }).click(); await s.page.locator('.hxt-g[data-code="122400100"]').fill("12"); assert.equal(await s.page.locator(".hxt-save [role=status]").innerText(), "تغيير واحد لم يُحفظ"); await s.page.locator(".hxt-save [data-save]").click({ timeout: 3000 }); await s.page.waitForFunction(() => !document.querySelector(".hxt-save")); } finally { await s.close(); }
});
test("someone moved to another group after being marked is one of the sheet's people, so it never reads 7 of 6", () => {
  const en = [["1", "أ"], ["2", "أ"], ["3", "ب"], ["4", "ب"]].map(([c, grp]) => ({ course_id: "c", student_code: c, grp })), g = c => S("a", c, 9, { submitted_at: null }), b = l => HXT.build([T("a", { mode: "manual", grp: "أ" })], l, [], [], NOW, en)[0];
  assert.deepEqual((({ n, graded, state }) => [n, graded, state])(b([g("1"), g("2"), g("3")])), [3, 3, "ready"]);
  assert.deepEqual((({ n, graded, left, state }) => [n, graded, left, state])(b([g("1"), g("3")])), [3, 2, 1, "grade"]);   // one of the group is still without a mark
});
// The bottom-bar list and the list inside a course are the same screen: same parts, order, words and icons.
for (const [size, viewport] of Object.entries({ phone: { width: 411, height: 860 }, small: { width: 320, height: 640 }, tablet: { width: 700, height: 1000 }, pc: { width: 1169, height: 760 }, wide: { width: 1440, height: 900 } })) test(`${size}: assignments look the same from the bottom bar and inside a course`, async () => {
  const s = await open(env, "staff.html?ui=new", { viewport, requests: true, init: () => localStorage.setItem("cm_course", "11111111-1111-4111-8111-111111111111") });
  try {
    const p = s.page; await staffReady(p); if (viewport.width < 800) await p.addStyleTag({ content: "html{-webkit-text-size-adjust:130%;text-size-adjust:130%}" });
    const look = root => p.evaluate(root => { const e = document.querySelector(root), b = [...e.querySelectorAll(".hxt-go button")], key = x => x.querySelector("path").getAttribute("d").slice(0, 40) + x.className.replace(/\s+/g, " "), t = x => Math.round(x.getBoundingClientRect().top);
      return { order: [...e.querySelectorAll(".hxt-tabs,.hxt-go,.hxt-ars,.hxt-smart,.hxt-list")].map(x => x.classList[0]), tops: [...e.querySelectorAll(".hxt-tabs,.hxt-go,.hxt-ars,.hxt-smart,.hxt-list")].every((x, i, l) => !i || t(x) >= t(l[i - 1]) - 30), paint: b.filter(x => x.id !== "tkTools").map(x => { const c = getComputedStyle(x); return [c.backgroundColor, c.borderRadius, c.color, Math.round(x.offsetHeight)].join(); }), btns: b.filter(x => x.id !== "tkTools").map(key), words: b.filter(x => x.id !== "tkTools").map(x => x.innerText.replace(/\(\d+\)/, "").trim()), tabs: [...e.querySelectorAll(".hxt-tabs button")].map(x => x.innerText.replace(/\d+/, "").trim()),
        spill: b.filter(x => x.scrollWidth > x.clientWidth + 1 || x.getBoundingClientRect().left < -1 || x.getBoundingClientRect().right > innerWidth + 1).map(x => x.innerText), wide: document.documentElement.scrollWidth - innerWidth }; }, root);
    await p.evaluate(() => { const b = document.createElement("a"); b.dataset.sgo = "tasks"; document.querySelector(".app").append(b); b.click(); b.remove(); }); await p.waitForSelector("#hxt .hxt-row"); await p.waitForTimeout(700); if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/all-${size}.png` }); const a = await look("#hxt");
    await p.evaluate(() => { const st = { v: "course", t: "tasks" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); }); await p.waitForSelector(".pg:not([data-kept]) #hxcT .hxt-row"); await p.waitForTimeout(900); if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/crs-${size}.png` }); const c = await look(".pg:not([data-kept]) #hxcT");
    assert.deepEqual(c, a); assert.deepEqual(a.spill, []); assert.equal(a.tops, true); assert.equal(await p.locator(".pg:not([data-kept]) #tkTools").count(), 1); assert.match(await p.locator(".pg:not([data-kept]) #hxcT .hxt-smart").innerText(), /مجموع الدرجات/);
    await p.locator(".pg:not([data-kept]) #hxcT [data-ctreqs]").click(); await p.waitForSelector(".hxr-card"); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
