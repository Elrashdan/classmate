// Grading a work, the grade sheet of a whole course, and the voice panel in the new look.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, goTask, mock } = require("./support/harness");
const { pressAll } = require("./support/press");
const { T1, T2, T3, CID } = mock;

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const SIZES = { phone: { width: 390, height: 844 }, tablet: { width: 834, height: 1194 }, desktop: { width: 1440, height: 900 } };
const start = async (viewport, o = {}) => { const s = await open(env, "staff.html?ui=new", { viewport, tweak: o.data, ...o }); await staffReady(s.page); return s; };
const viewer = async (viewport, o) => { const s = await start(viewport, o); await goTask(s.page, T3); await s.page.locator("#tkGrader").click(); await s.page.waitForSelector("#grSide #grG", { state: "attached" }); return s; };
const sheet = async (viewport, o) => { const s = await start(viewport, o); await s.page.locator('.nu-nav [data-sgo="tasks"]').first().click(); await s.page.locator("[data-gsheet]").click(); await s.page.waitForSelector(".hxg-sheet [data-cell]"); return s; };
const sent = s => s.calls.rpc.filter(x => x.name === "grade_many").map(x => x.args);
const name = s => s.page.locator("#grName").innerText();
const code = i => String(122400100 + i);
// المشروع طُرح يوم المحاضرة الثانية، ولا يُقبل ممن غاب: الطالب رقم 5 غاب عنها
const refuse = db => { const t = db.tasks.find(x => x.id === T1); t.absent_rule = "refuse"; t.present_day = db.sessions[1].started_at.slice(0, 10); };

for (const [size, vp] of Object.entries(SIZES)) test(`${size}: approve saves the grade and moves to the next student`, async () => {
  const s = await viewer(vp);
  try {
    const a = await name(s); assert.match(await s.page.locator("#grN").innerText(), /1.*3/); await s.page.locator("#grG").fill("17"); await s.page.locator("#grSave").click(); await s.page.waitForFunction(a => document.querySelector("#grName").innerText !== a, a);
    assert.equal(sent(s).length, 1); assert.equal(sent(s)[0].rows[0].grade, 17); assert.match(await s.page.locator("#grN").innerText(), /2.*3/); assert.equal(await s.page.locator("#grG").inputValue(), ""); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("a failed save stays on the same student with the grade and note still there", async () => {
  const s = await viewer(SIZES.phone);
  try {
    s.calls.failGrade = true; const a = await name(s); await s.page.locator("#grG").fill("18"); await s.page.locator("#grDetB").click(); await s.page.locator("#grFb").fill("راجع الإضاءة"); await s.page.locator("#grDetX").click(); assert.equal(await s.page.locator("#grG").inputValue(), "18");
    await s.page.locator("#grSave").click(); await s.page.waitForSelector("#grSide .bad"); assert.equal(await name(s), a); assert.equal(await s.page.locator("#grG").inputValue(), "18"); assert.equal(await s.page.locator("#grFb").inputValue(), "راجع الإضاءة");
    s.calls.failGrade = false; await s.page.locator("#grSave").click(); await s.page.waitForFunction(a => document.querySelector("#grName").innerText !== a, a); assert.equal(sent(s).at(-1).rows[0].feedback, "راجع الإضاءة");
  } finally { await s.close(); }
});
test("a grade that was typed but not approved is kept when moving away, and asked about on the way out", async () => {
  const s = await viewer(SIZES.desktop);
  try {
    await s.page.locator("#grG").fill("15"); await s.page.locator("#grNext").click(); assert.equal(await s.page.locator("#grG").inputValue(), ""); await s.page.locator("#grPrevB").click(); assert.equal(await s.page.locator("#grG").inputValue(), "15");
    await s.page.locator("#grClose").click(); const d = s.page.locator(".nu-dlg"); await d.waitFor(); assert.match(await d.innerText(), /لم تُعتمد/); await d.locator("footer .pri").click(); await s.page.waitForFunction(() => !document.querySelector(".nu-dlg")); assert.equal(await s.page.locator("#grG").inputValue(), "15"); assert.equal(sent(s).length, 0);
  } finally { await s.close(); }
});
test("plus, minus and the slider set the same grade and stay between 0 and the maximum", async () => {
  const s = await viewer(SIZES.desktop);
  try {
    const g = () => s.page.locator("#grG").inputValue(); await s.page.locator("#grG").fill("19"); await s.page.locator('[data-nudge="1"]').click(); await s.page.locator('[data-nudge="1"]').click(); assert.equal(await g(), "20"); assert.equal(await s.page.locator("#grR").inputValue(), "20");
    await s.page.locator('[data-nudge="-1"]').click(); assert.equal(await g(), "19"); await s.page.locator("#grR").fill("12"); assert.equal(await g(), "12"); await s.page.locator("#grSave").click(); await s.page.waitForTimeout(300); assert.equal(sent(s)[0].rows[0].grade, 12);
  } finally { await s.close(); }
});
test("zoom enlarges the work and full screen hides the rest until it is pressed again", async () => {
  const s = await viewer(SIZES.phone);
  try {
    const w = () => s.page.locator("#grPrev iframe").evaluate(e => e.getBoundingClientRect().width), a = await w(); assert.ok(await s.page.locator('[data-zoom="-1"]').isDisabled()); await s.page.locator('[data-zoom="1"]').click(); assert.ok(await w() > a * 1.2);
    await s.page.locator("[data-full]").click(); assert.equal(await s.page.locator("#grSave").isVisible(), false); await s.page.locator("[data-full]").click(); assert.equal(await s.page.locator("#grSave").isVisible(), true);
  } finally { await s.close(); }
});
test("earlier works open as circles, and a quick note goes to the work being graded", async () => {
  const s = await viewer(SIZES.phone, { data: db => [0, 1, 2].forEach(i => db.submissions.push({ task_id: T1, student_code: code(i), grade: 18, bonus: 0, feedback: "تكوين متوازن", submitted_at: null, parts: null })) });
  try {
    await s.page.locator("[data-prevw]").click(); const d = s.page.locator(".nu-dlg"); await d.locator("[data-pw]").first().waitFor(); assert.equal(await d.locator("[data-pw]").count(), 2); assert.match(await d.locator(".hxg-pi").innerText(), /مشروع الواجهة[\s\S]*18 \/ 20/); assert.match(await d.innerText(), /تكوين متوازن/);
    await d.locator("textarea").fill("تقدّم ملحوظ"); await d.locator("footer .pri").click(); await s.page.waitForFunction(() => !document.querySelector(".nu-dlg")); assert.equal(await s.page.locator("#grFb").inputValue(), "تقدّم ملحوظ"); await s.page.locator("#grG").fill("16"); await s.page.locator("#grSave").click(); await s.page.waitForTimeout(300); assert.equal(sent(s)[0].rows[0].feedback, "تقدّم ملحوظ"); assert.equal(sent(s)[0].tid, T3);
  } finally { await s.close(); }
});
test("Back from the viewer returns to the same place in the list", async () => {
  const s = await start({ width: 390, height: 560 }, { data: db => { for (let i = 0; i < 9; i++) db.tasks.unshift({ ...db.tasks.find(t => t.id === T1), id: "22222222-2222-4222-8222-2222222223" + String(i).padStart(2, "0"), title: "تمرين " + i, due_at: new Date(Date.now() - (30 - i) * 864e5).toISOString() }); } });
  try {
    await s.page.locator('.nu-nav [data-sgo="tasks"]').first().click(); const row = s.page.locator(".pg:not([data-kept]) .hxt-row", { hasText: "بحث الخامات" }); await row.scrollIntoViewIfNeeded(); const y = () => row.evaluate(e => Math.round(e.getBoundingClientRect().top)), y0 = await y();
    await row.click(); await s.page.locator("#tkGrader").click(); await s.page.waitForSelector("#grClose"); await s.page.locator("#grClose").click(); await s.page.locator("#gxCloseAny").click(); await s.page.locator("#tkBack").click(); await row.waitFor(); await s.page.waitForTimeout(300); assert.ok(Math.abs(await y() - y0) < 60, `${await y()} was ${y0}`);
  } finally { await s.close(); }
});
test("phone: the assignment page saves typed grades and says how many are waiting", async () => {
  const s = await start(SIZES.phone);
  try {
    await goTask(s.page, T1); const g = s.page.locator("[data-g]"); await g.nth(0).fill("14"); await g.nth(1).fill("15"); assert.match(await s.page.locator("#tkDirty").innerText(), /تغييران لم يُحفظا/); await s.page.locator("#tkSaveBtn").click(); await s.page.waitForFunction(() => document.querySelector("#tkSave").hidden);
    assert.deepEqual(sent(s)[0].rows.map(r => r.grade), [14, 15]); await s.page.locator('[data-tkc="ungraded"]').click(); assert.equal(await s.page.locator("[data-g]").count(), 10); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

test("desktop: unsaved sheet changes are counted, saved together, and kept when the save fails", async () => {
  const s = await sheet(SIZES.desktop);
  try {
    const c = (t, i) => s.page.locator(`[data-c="${t}|${code(i)}"]`), bar = s.page.locator(".hxg-bar"); await c(T1, 0).fill("14"); await c(T3, 1).fill("١٦"); assert.match(await bar.innerText(), /تغييران لم يُحفظا/);
    await c(T1, 2).fill("21"); assert.match(await bar.innerText(), /من 0 إلى 20/); assert.ok(await s.page.locator("[data-gsave]").first().isDisabled()); await c(T1, 2).fill("");
    s.calls.failGrade = true; await s.page.locator("[data-gsave]:visible").first().click(); await s.page.waitForSelector(".hxg-bar [role=alert]"); assert.equal(await c(T1, 0).inputValue(), "14"); assert.match(await bar.innerText(), /تغييران/);
    s.calls.failGrade = false; const n = sent(s).length; await s.page.locator("[data-gsave]:visible").first().click(); await s.page.waitForFunction(() => !document.querySelector(".hxg-bar")); assert.deepEqual(sent(s).slice(n).map(a => [a.tid, a.rows[0].code, a.rows[0].grade]).sort(), [[T1, code(0), 14], [T3, code(1), 16]].sort()); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
// كشف المادة العريض: 18 تكليفًا، نصفها لكل مجموعة
const many = db => { const b = db.tasks.find(t => t.id === T1); db.enrollments.forEach((e, i) => { e.grp = i % 2 ? "أ" : "ب"; }); for (let i = 0; i < 15; i++) db.tasks.push({ ...b, id: "22222222-2222-4222-8222-2222222224" + String(i).padStart(2, "0"), title: "المشروع رقم " + i + " : طبيعة صامتة بالألوان الخشب", grp: i % 2 ? "أ" : "ب" }); };
test("a wide sheet shows its scroll bar, moves by its buttons and the arrow keys, and never hides the cell in use", async () => {
  const s = await sheet({ width: 1169, height: 760 }, { data: many }), p = s.page;
  try {
    const b = p.locator(".hxg-sb.tbv"), left = () => b.evaluate(e => Math.abs(e.scrollLeft)), free = () => p.evaluate(() => { const r = document.activeElement.getBoundingClientRect(), h = [...document.querySelectorAll(".hxg-sb thead th")].map(e => e.getBoundingClientRect()); return r.right <= h[0].left + 1 && r.left >= h.at(-1).right - 1; });
    assert.notEqual(await b.evaluate(e => getComputedStyle(e).scrollbarWidth), "none"); assert.ok(await b.evaluate(e => e.scrollWidth > e.clientWidth + 100)); assert.ok(await p.locator("thead th").nth(3).evaluate(e => e.getBoundingClientRect().width) <= 100);
    assert.ok(await p.locator('[data-go="-1"]').isDisabled()); await p.locator('[data-go="1"]').click(); await p.waitForFunction(() => Math.abs(document.querySelector(".hxg-sb").scrollLeft) > 200); assert.ok(await p.locator('[data-go="-1"]').isEnabled());
    await b.evaluate(e => { e.scrollLeft = 0; }); const row = p.locator("tbody tr").first().locator("td[data-cell] :is(input,button)"), n = await row.count(); assert.equal(n, 18); await row.first().focus();
    for (let i = 1; i < n; i++) { await p.keyboard.press("ArrowLeft"); assert.ok(await free(), "column " + i); } assert.ok(await row.last().evaluate(e => e === document.activeElement)); assert.ok(await left() > 300); await p.keyboard.press("ArrowRight"); assert.ok(await row.nth(n - 2).evaluate(e => e === document.activeElement));
    await p.locator("[data-c]").first().fill("5"); await p.locator(".hxg-bar").waitFor(); assert.ok(await p.evaluate(() => document.querySelector(".hxg-sb").getBoundingClientRect().bottom <= document.querySelector(".hxg-bar").getBoundingClientRect().top), "the save bar covers the scroll bar"); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("choosing a group leaves only its assignments, and a mark typed before is never hidden or lost", async () => {
  const s = await sheet(SIZES.desktop, { data: many }), p = s.page;
  try {
    const cols = () => p.locator("thead [data-col]").evaluateAll(l => l.map(e => e.dataset.col).filter(x => x !== "name" && x !== "sum")), all = await cols(), B = "22222222-2222-4222-8222-222222222400", A = "22222222-2222-4222-8222-222222222401"; assert.equal(all.length, 18);
    await p.selectOption("[data-grp]", "أ"); let c = await cols(); assert.ok(c.includes(A)); assert.ok(!c.includes(B)); await p.selectOption("[data-grp]", "all"); await p.locator(`[data-c="${B}|${code(0)}"]`).fill("11"); await p.selectOption("[data-grp]", "أ"); c = await cols(); assert.ok(c.includes(B));
    await p.locator("[data-gsave]:visible").first().click(); await p.waitForFunction(() => !document.querySelector(".hxg-bar")); assert.deepEqual([sent(s)[0].tid, sent(s)[0].rows[0].grade], [B, 11]);
  } finally { await s.close(); }
});
test("the column menu opens the assignment itself", async () => {
  const s = await sheet(SIZES.desktop);
  try { await s.page.locator(`[data-col="${T1}"]`).click(); await s.page.locator(".hxg-cm [data-task]").click(); await s.page.waitForFunction(() => !document.querySelector(".hxg-sheet")); assert.ok(await s.page.locator("#tkVoice").isVisible()); } finally { await s.close(); }
});
test("leaving the sheet with typed grades asks first", async () => {
  const s = await sheet(SIZES.desktop);
  try { await s.page.locator("[data-c]").first().fill("9"); await s.page.locator(".hxg-sheet [data-x]").first().click(); await s.page.waitForSelector(".nu-dlg"); await s.page.locator(".nu-dlg footer .pri").click(); await s.page.waitForFunction(() => !document.querySelector(".nu-dlg")); assert.equal(await s.page.locator("[data-c]").first().inputValue(), "9"); } finally { await s.close(); }
});
test("the column menu sorts and filters", async () => {
  const s = await sheet(SIZES.desktop, { data: db => { refuse(db); [[0, 12], [1, 19], [2, 5]].forEach(([i, grade]) => db.submissions.push({ task_id: T1, student_code: code(i), grade, bonus: 0, feedback: "", parts: null })); } });
  try {
    const first = () => s.page.locator(".hxg-sheet [data-st]").evaluateAll(l => l.map(e => e.dataset.st)), menu = async () => { await s.page.locator(`[data-col="${T1}"]`).click(); await s.page.waitForSelector(".hxg-cm"); };
    await menu(); await s.page.locator('.hxg-cm [data-sort="desc"]').click(); assert.deepEqual((await first()).slice(0, 3), [code(1), code(0), code(2)]); await menu(); await s.page.locator('.hxg-cm [data-sort="asc"]').click(); assert.deepEqual((await first()).slice(0, 2), [code(2), code(0)]);
    await menu(); await s.page.locator('.hxg-cm input[value="zero"]').check(); assert.equal((await first()).length, 9); await s.page.locator('.hxg-cm input[value="abs"]').check(); assert.ok((await first()).includes(code(4))); assert.ok((await first()).length < 5);
    await s.page.locator(".hxg-cm [data-clear]").click(); assert.equal((await first()).length, 12); await menu(); await s.page.locator('.hxg-cm input[type="search"]').fill("سلمى"); await s.page.waitForTimeout(300); assert.deepEqual(await first(), [code(1)]); await s.page.keyboard.press("Escape"); assert.equal(await s.page.locator(".hxg-cm").count(), 0); assert.equal(await s.page.locator(".hxg-sheet").count(), 1);
  } finally { await s.close(); }
});
test("phone: one circle per assignment opens its grade and note", async () => {
  const s = await sheet(SIZES.phone, { data: refuse });
  try {
    const card = i => s.page.locator(`[data-st="${code(i)}"]`); assert.equal(await card(0).locator("[data-cell]").count(), 3); await card(0).locator(`[data-cell^="${T1}"]`).click(); const d = s.page.locator(".nu-dlg"); await d.locator("[data-grade]").fill("13"); await d.locator("textarea").fill("أحسنت"); await d.locator("footer .pri").click(); await s.page.waitForFunction(() => !document.querySelector(".nu-dlg"));
    assert.match(await card(0).locator(`[data-cell^="${T1}"]`).innerText(), /13/); assert.match(await s.page.locator(".hxg-bar").innerText(), /تغيير واحد/); await s.page.locator("[data-gsave]:visible").first().click(); await s.page.waitForFunction(() => !document.querySelector(".hxg-bar")); assert.equal(sent(s)[0].rows[0].grade, 13); assert.equal(sent(s)[0].rows[0].feedback, "أحسنت");
    await card(0).locator(`[data-cell^="${T2}"]`).click(); await d.locator("[data-part]").nth(0).fill("15"); await d.locator("[data-part]").nth(1).fill("12"); assert.match(await d.innerText(), /27/); await d.locator("footer .pri").click(); await s.page.waitForFunction(() => !document.querySelector(".nu-dlg")); await s.page.locator("[data-gsave]:visible").first().click(); await s.page.waitForFunction(() => !document.querySelector(".hxg-bar")); assert.deepEqual(sent(s)[1].rows[0].parts, [15, 12]); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("a student refused for absence cannot be graded until the lecturer makes an exception", async () => {
  const s = await sheet(SIZES.phone, { data: refuse });
  try {
    const cell = s.page.locator(`[data-cell="${T1}|${code(4)}"]`); assert.match(await cell.innerText(), /مرفوض/); await cell.click(); const d = s.page.locator(".nu-dlg"); assert.ok(await d.locator("[data-grade]").isDisabled()); s.page.once("dialog", x => x.accept("عذر مرضي")); await d.locator("[data-exc]").click(); await d.locator("[data-grade]:enabled").waitFor(); assert.equal(s.calls.rpc.filter(x => x.name === "set_task_excuse").length, 1); await d.locator("[data-grade]").fill("10"); await d.locator("footer .pri").click(); await s.page.waitForFunction(() => !document.querySelector(".nu-dlg")); assert.match(await cell.innerText(), /10/);
  } finally { await s.close(); }
});
test("phone filters: absent, top and needs follow-up", async () => {
  const s = await sheet(SIZES.phone, { data: db => { refuse(db); [[0, 20], [1, 4]].forEach(([i, grade]) => db.submissions.push({ task_id: T1, student_code: code(i), grade, bonus: 0, feedback: "", parts: null })); } });
  try {
    const l = () => s.page.locator(".hxg-sheet [data-st]").evaluateAll(l => l.map(e => e.dataset.st)); await s.page.locator('[data-flt="top"]').click(); assert.deepEqual(await l(), [code(0)]); await s.page.locator('[data-flt="low"]').click(); assert.deepEqual(await l(), [code(1)]); await s.page.locator('[data-flt="abs"]').click(); assert.ok((await l()).includes(code(4))); await s.page.locator('[data-flt="all"]').click(); assert.equal((await l()).length, 12);
    await s.page.locator("[data-srt]").click(); assert.equal((await l())[0], code(0)); await s.page.locator("[data-srt]").click(); assert.equal((await l())[0], code(1));
  } finally { await s.close(); }
});
test("import shows what it read before saving, and the same window exports Excel and PDF", async () => {
  const s = await sheet(SIZES.desktop);
  try {
    await s.page.locator("[data-io]:visible").first().click(); const d = s.page.locator(".hxg-io"); await d.waitFor(); for (const k of ["rev-xls", "rev-pdf", "ctl-xls", "ctl-pdf"]) assert.ok(await d.locator(`[data-exp="${k}"]`).isVisible());
    await d.locator("select[data-t]").selectOption(T1); for (const k of ["xls", "pdf"]) assert.ok(await d.locator(`[data-exp="${k}"]`).isVisible()); await s.page.evaluate(code => { const R = [["الكود", "الاسم", "الدرجة"], [code, "أ", 17], ["122400999", "ب", 5]]; window.ExcelJS = { Workbook: class { constructor() { this.xlsx = { load: async () => {} }; this.worksheets = [{ name: "s", state: "visible", rowCount: 3, getRow: r => ({ eachCell: f => R[r - 1].forEach((value, k) => f({ value }, k + 1)), getCell: k => ({ value: R[r - 1][k - 1] }) }) }]; } getWorksheet() {} } }; }, code(0));
    await d.locator('input[type="file"][accept*="xls"]').setInputFiles({ name: "كشف.xlsx", mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", buffer: Buffer.from("x") }); await d.locator(".hxg-read").waitFor(); assert.match(await d.locator(".hxg-read").innerText(), /17/); assert.match(await d.locator(".hxg-read").innerText(), /ليس من طلبة المادة/); assert.equal(sent(s).length, 0);
    await d.locator("[data-imp]").click(); await s.page.waitForFunction(() => !document.querySelector(".hxg-io")); assert.equal(sent(s)[0].rows[0].grade, 17); assert.equal(await s.page.locator(`[data-c="${T1}|${code(0)}"]`).inputValue(), "17");
  } finally { await s.close(); }
});

const dictate = async (viewport, t) => { const s = await start(viewport); await goTask(s.page, t); await s.page.locator("#tkVoice").first().click(); await s.page.waitForFunction(() => window.__sr.active, null, { timeout: 5000 }); return s; };
test("split voice fills each part", async () => {
  const s = await dictate(SIZES.phone, T2);
  try { await s.page.evaluate(() => window.__sr.say("محمد أحمد علي خمستاشر اتناشر")); await s.page.waitForSelector("#vcList .vc-row"); assert.deepEqual(await s.page.locator("#vcList .vc-part:not(.vc-part-b) input").evaluateAll(l => l.map(i => i.value)), ["15", "12"]); await s.page.waitForTimeout(300); assert.deepEqual(sent(s)[0].rows[0].parts, [15, 12]); } finally { await s.close(); }
});
for (const size of ["phone", "desktop"]) test(`${size}: the voice panel is the dark panel of the design and closes back to the assignment`, async () => {
  const s = await dictate(SIZES[size], T1);
  try { assert.equal(await s.page.locator("#vcOv .hxg-vc").evaluate(e => getComputedStyle(e).backgroundColor), "rgb(22, 24, 29)"); assert.equal(await s.page.locator("#vcMic").getAttribute("aria-pressed"), "true"); await s.page.locator("#vcClose").click(); assert.ok(await s.page.locator("#tkVoice").isVisible()); assert.deepEqual(s.errors, []); } finally { await s.close(); }
});
for (const size of ["phone", "desktop"]) test(`${size}, English: grading, the sheet and voice have no Arabic left except names`, async () => {
  const bad = p => p.evaluate(() => { const o = [], w = document.createTreeWalker([".nu-dlg", ".hxg-io", ".hxg-sheet", "#vcOv:not([hidden])", "#grOv:not([hidden])", ".hxg-task"].map(q => document.querySelector(q)).find(Boolean), NodeFilter.SHOW_TEXT); while (w.nextNode()) { const e = w.currentNode.parentElement; if (/[\u0600-\u06FF]/.test(w.currentNode.data.replace(/\u2068[^\u2069]*\u2069/g, "")) && !e.closest("[data-keep],[data-no-i18n],option,textarea") && e.checkVisibility()) o.push(w.currentNode.data.trim().slice(0, 60)); } return o; });
  const s = await viewer(SIZES[size], { init: () => localStorage.setItem("cm_lang", "en") }), p = s.page;
  try {
    const all = {}; await p.waitForTimeout(300); all.viewer = await bad(p); await p.locator("#grDetB").click(); await p.waitForTimeout(200); all.note = await bad(p); await p.locator("#grDetX").click(); await p.locator("[data-prevw]").click(); await p.waitForTimeout(300); all.prev = await bad(p); await p.locator(".nu-dlg [data-x]").click(); await p.waitForTimeout(200); await p.locator("#grClose").click(); await p.locator("#gxCloseAny").click(); await p.waitForTimeout(300); all.task = await bad(p);
    await p.locator("#tkVoice").click(); await p.waitForTimeout(400); all.voice = await bad(p); await p.locator("#vcClose").click(); await p.locator("[data-hxback],#tkBack,.hxg-th .nu-ib").first().click(); await p.locator('.nu-nav [data-sgo="tasks"]').first().click(); await p.locator("[data-gsheet]").click(); await p.waitForSelector("[data-cell]"); await p.waitForTimeout(300); all.sheet = await bad(p); await p.locator("[data-io]:visible").first().click(); await p.waitForTimeout(300); all.io = await bad(p);
    assert.deepEqual(all, { viewer: [], note: [], prev: [], task: [], voice: [], sheet: [], io: [] });
  } finally { await s.close(); }
});
for (const [size, vp] of [["phone", SIZES.phone], ["small", { width: 320, height: 640 }], ["sideways", { width: 844, height: 390 }], ["desktop", SIZES.desktop]]) test(`${size}: every control works and nothing is cut`, async () => {
  const wide = p => p.evaluate(() => [...document.querySelectorAll("dialog[open],#grOv:not([hidden]),#vcOv:not([hidden]),.main")].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.className + "#" + e.id));
  let s = await sheet(vp);
  try {
    assert.deepEqual(await wide(s.page), []); const r = await pressAll(s.page, { within: ".hxg-sheet", skip: /خيارات|«\d|التكليف:/, calls: s.calls.rpc, errors: s.errors, screen: async p => { if (await p.evaluate(() => document.querySelectorAll("dialog[open]").length === 1 && !!document.querySelector(".hxg-sheet") && !document.querySelector(".hxg-cm"))) return; await p.reload(); await staffReady(p); await p.locator('.nu-nav [data-sgo="tasks"]').first().click(); await p.locator("[data-gsheet]").click(); await p.waitForSelector(".hxg-sheet [data-cell]"); } }); assert.deepEqual([r.dead, r.covered, r.errors], [[], [], []]); assert.ok(r.pressed > 5);
  } finally { await s.close(); }
  s = await viewer(vp);
  try {
    assert.deepEqual(await wide(s.page), []); const r = await pressAll(s.page, { within: "#grOv", calls: s.calls.rpc, errors: s.errors, screen: async p => { await p.reload(); await staffReady(p); await goTask(p, T3); await p.locator("#tkGrader").click(); await p.waitForSelector("#grSide #grG", { state: "attached" }); } }); assert.deepEqual([r.dead, r.covered, r.errors], [[], [], []]); assert.ok(r.pressed > 7);
    await s.page.reload(); await staffReady(s.page); await goTask(s.page, T1); await s.page.locator("#tkVoice").first().click(); await s.page.waitForTimeout(300); assert.deepEqual(await wide(s.page), []);
  } finally { await s.close(); }
});

test("voice panel: a mark that was heard and saved is readable on its field", async () => {
  const s = await start(SIZES.phone), p = s.page;
  try {
    await goTask(p, T3); await p.locator("#tkVoice").first().click(); await p.locator(".hxg-vx>summary").click(); await p.locator("#vcType").fill("محمد أحمد علي 17"); await p.locator("#vcType").press("Enter");
    const g = p.locator("#vcOv .vc-row [data-vk=grade]"); await g.waitFor(); await p.waitForTimeout(500); assert.equal(await g.inputValue(), "17");
    const ratio = await g.evaluate(e => { const L = c => { const [r, g, b] = c.match(/[\d.]+/g).slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; }, c = getComputedStyle(e), bg = e => { for (let x = e; x; x = x.parentElement) { const b = getComputedStyle(x).backgroundColor; if (!/, 0\)$/.test(b)) return b; } return "rgb(255,255,255)"; }, [a, b] = [L(c.color), L(bg(e))].sort((x, y) => y - x); return (a + .05) / (b + .05); });
    assert.ok(ratio >= 4.5, "contrast " + ratio);
  } finally { await s.close(); }
});
