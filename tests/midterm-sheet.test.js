// Review sheet of a course with a midterm: two weighted columns (projects of 80, midterm of 20) that add up to the
// coursework mark, in place of a raw total, where equal totals stood beside different averages.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, mock } = require("./support/harness");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });

const id = n => `55555555-5555-4555-8555-55555555555${n}`, PAST = new Date(Date.now() - 20 * 864e5).toISOString();

// marks: one row per student, [project 1, 2, 3, midterm]. Returns the headings and each student's row by heading.
async function review(marks, o = {}) {
  const s = await open(env, "staff.html", { ui: null, init: () => { localStorage.setItem("cm_tklay", "sheet"); } });
  try {
    const t0 = s.db.tasks[0], s0 = s.db.submissions[0], es = s.db.enrollments.slice(0, marks.length), c = s.db.courses.find(c => c.id === mock.CID);
    Object.assign(c, { cw_max: o.cw || 100, exam_max: 0, midterm_pct: 20 }); s.db.enrollments = es; if (o.midGrp) es.forEach((e, i) => { e.grp = i ? "أ" : "ب"; });
    s.db.tasks = ["المشروع الأول", "المشروع الثاني", "المشروع الثالث", "امتحان الميدترم"].slice(0, o.only3 ? 3 : 4).map((title, i) => ({ ...t0, id: id(i), title, grp: i === 3 && o.midGrp ? o.midGrp : null, mode: "manual", max_grade: o.parts && o.parts[i] ? o.parts[i].reduce((a, b) => a + b, 0) : 100, due_at: PAST, released: true, parts: o.parts && o.parts[i] ? o.parts[i].map((max, k) => ({ name: "جزء " + (k + 1), max })) : null, is_midterm: i === 3 && !o.noMid }));
    if (o.minus) s.db.tasks[0].minus = { [es[0].student_code]: o.minus };
    s.db.submissions = es.flatMap((e, r) => marks[r].map((m, i) => ({ g: Array.isArray(m) ? m.reduce((a, b) => a + (b || 0), 0) : m, p: Array.isArray(m) ? m : null, i })).map(({ g: grade, p: parts, i }) => ({ ...s0, task_id: id(i), student_code: e.student_code, kind: null, url: null, submitted_at: null, grade, bonus: (o.bonus || [])[i] || 0, late_penalty: 0, parts })).filter(x => x.grade != null));
    await s.page.evaluate(([k, best]) => localStorage.setItem(k, best), ["cm_tkbest_" + mock.CID, String(o.drop ?? 1)]);
    await s.page.reload({ waitUntil: "load" }); await staffReady(s.page);
    await s.page.evaluate(() => {   // a workbook that only remembers the values written in it
      const col = n => { let r = ""; for (; n; n = Math.floor((n - 1) / 26)) r = String.fromCharCode(65 + (n - 1) % 26) + r; return r; };
      window.BOOK = {};
      window.ExcelJS = { Workbook: class { constructor() { this.worksheets = []; this.xlsx = { writeBuffer: async () => new ArrayBuffer(8) }; } addImage(o) { return (window.IMGS = window.IMGS || []).push(o.base64.slice(0, 22)); } eachSheet(f) { this.worksheets.forEach(f); } removeWorksheet(i) { this.worksheets = this.worksheets.filter(w => w.id !== i); }
        addWorksheet(name) { const R = {}, C = {}, w = { id: name, name, mergeCells() {}, addImage(i, o) { (window.PUT = window.PUT || []).push([i, o.tl.col]); }, getColumn: i => C[i] = C[i] || { letter: col(i) }, getCell: (r, c) => w.getRow(r).getCell(c), getRow: r => R[r] = R[r] || { cells: {}, getCell(c) { return this.cells[c] = this.cells[c] || { value: null }; }, eachCell(o, f) { Object.entries(this.cells).forEach(([k, x]) => (f || o)(x, +k)); } } }; window.BOOK[name] = R; this.worksheets.push(w); return w; } } };
      const st = { v: "course", t: "tasks", sv: "courses" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st }));
    });
    await s.page.locator(".pg:not([data-kept]) #tkTools").locator("visible=true").first().click();
    const drops = await s.page.locator("dialog #ntDrop option").count();
    const w = s.page.waitForEvent("download"); await s.page.locator('dialog [data-nt="rev-xls"]').first().click(); await w;
    const out = await s.page.evaluate(codes => {
      const B = BOOK["كشف المراجعة"], v = x => x && x.value && typeof x.value === "object" ? x.value.result : x && x.value, heads = Object.values(B[6].cells).map(x => x.value), at = t => heads.findIndex(h => String(h).startsWith(t)) + 1;
      return { heads, note: B[4].cells[1].value, struck: codes.map(code => Object.entries(Object.values(B).find(r => String(v(r.cells[2])) === String(code)).cells).filter(([, x]) => x.font && x.font.strike).map(([k, x]) => +k + ":" + v(x))), rows: codes.map(code => { const r = Object.values(B).find(r => String(v(r.cells[2])) === String(code)).cells; return ["المشاريع", "الميدترم", "الأعمال الفصلية", "متوسط الدرجات"].map(t => at(t) ? v(r[at(t)]) : undefined); }) };
    }, es.map(e => e.student_code));
    // the control sheet: what it says, and the header of its PDF
    const w2 = s.page.waitForEvent("download"); await s.page.locator('dialog [data-nt="ctl-xls"]').first().click(); await w2;
    await s.page.waitForFunction(() => !document.querySelector('dialog [aria-busy="true"]'));
    await s.page.evaluate(() => { HP.wbToPdf = async (wb, l, name) => { const h = l[0].hadroPage; window.DECO = { name, head: h.head, logos: (h.logos || []).map(g => g.img.width > 0 && g.url.slice(0, 22)) }; }; });
    await s.page.locator('dialog [data-nt="ctl-pdf"]').first().click(); await s.page.waitForFunction(() => window.DECO);
    const ctl = await s.page.evaluate(code => { const R = Object.values(BOOK["كشف الكنترول"]), cells = R.flatMap(r => Object.values(r.cells)); return { text: cells.map(x => x.value).join("|"), avg: R.find(r => String((r.cells[2] || {}).value) === String(code)).cells[4].value, imgs: window.IMGS, put: window.PUT, pdf: DECO }; }, es[0].student_code);
    assert.deepEqual(s.errors, []); return { ...out, drops, ctl };
  } finally { await s.close(); }
}

test("equal raw totals (236): the two weighted columns show why the averages differ, and add up to them", async () => {
  const r = await review([[80, 67, 60, 89], [78, 75, 60, 83], [84, 60, 50, 92]]);
  assert.deepEqual(r.rows, [[58.8, 17.8, 77, 77], [61.2, 16.6, 78, 78], [57.6, 18.4, 76, 76]]);
  assert.ok(r.heads.includes("المشاريع بعد حذف أقل درجة\n(من 80)") && r.heads.includes("الميدترم\n(من 20)"));
  assert.ok(!r.heads.some(h => String(h).startsWith("مجموع"))); assert.ok(!r.note.includes("ليس له ميدترم"));
});

test("the control sheet never mentions the midterm, and carries the university logo on the right and the faculty's on the left", async () => {
  const { ctl, rows } = await review([[80, 67, 60, 89]]), png = "data:image/png;base64,";
  assert.ok(!/ميد|midterm|20%/i.test(ctl.text + ctl.pdf.name + ctl.pdf.head), ctl.text); assert.equal(ctl.avg, rows[0][3]);   // same average as the review sheet
  assert.deepEqual(ctl.imgs, [png, png]); assert.ok(ctl.put[0][1] < 1 && ctl.put[1][1] >= 3);   // the sheet runs right to left: column 0 is on the right
  assert.deepEqual(ctl.pdf.logos, [png, png]);
});

test("coursework of 60 with nothing dropped: the columns are of 48 and 12; a missing midterm is a zero, no marks at all is blank", async () => {
  const r = await review([[90, 60, 60, 50], [90, 60, 60, null], [null, null, null, null]], { cw: 60, drop: 0 });
  assert.deepEqual(r.rows, [[33.6, 6, 40, 40], [33.6, 0, 34, 34], ["", "", null, null]]);
  assert.ok(r.heads.includes("المشاريع\n(من 48)") && r.heads.includes("الميدترم\n(من 12)"));
});

test("a student whose group has no midterm: projects are of 100, and the note says so", async () => {
  const r = await review([[80, 70, 60, null], [80, 70, 60, 90]], { midGrp: "أ" });
  assert.deepEqual(r.rows, [[75, "—", 75, 75], [60, 18, 78, 78]]); assert.ok(r.note.includes("ليس له ميدترم"));
});

test("a course with no midterm keeps its total column", async () => {
  const r = await review([[80, 70, 60, 90]], { noMid: true, drop: 0 });
  assert.ok(r.heads.some(h => String(h).startsWith("مجموع التكليفات"))); assert.deepEqual(r.rows, [[undefined, undefined, 75, 75]]);
});

// Every sub-mark is a whole project: three assignments of three marks are nine projects, and the lowest are dropped out of the nine.
const P3 = [100, 100, 100], NINE = [[[90, 80, 40], [70, 100, 60], [50, 90, 80]]];
test("three assignments of three sub-marks: the lowest two of the nine go, not a whole assignment", async () => {
  const r = await review(NINE.map(x => [...x, null]), { noMid: true, parts: [P3, P3, P3], drop: 2, only3: true });
  assert.equal(r.drops, 9);   // no drop, then 1 to 8
  assert.deepEqual(r.struck, [["7:40", "13:50"]]);   // the two sub-marks alone: neither their neighbours nor the totals
  assert.deepEqual(r.rows[0].slice(2), [81, 81]);   // 570 of 700
  assert.ok(r.note.includes("كل درجة فرعية في التكليف المقسّم تُحسب مشروعًا كاملًا"));
});

test("nothing dropped: a split assignment weighs what it did, and the midterm is never touched", async () => {
  const o = { parts: [P3, null, null], drop: 0 }, m = [[[90, 60, 30], 80, 70, 50]];
  assert.deepEqual((await review(m, o)).rows, [[52.8, 10, 63, 63]]);   // 330 of 500, of 80
  const r = await review(m, { ...o, drop: 1 }); assert.deepEqual(r.rows, [[60, 10, 70, 70]]); assert.deepEqual(r.struck, [["7:30"]]);   // 300 of 400
});

test("a missing sub-mark is a zero and goes first; a deduction and a bonus are shared among the sub-marks", async () => {
  const o = { noMid: true, parts: [P3, null, null], drop: 1, only3: true };
  assert.deepEqual((await review([[[90, 60, null], 80, 70, null]], o)).rows[0].slice(2), [75, 75]);   // 300 of 400
  // 180 - 18 + 30: 91, 64 and 37 of 100; dropping 37 leaves 155 + 150 of 400
  assert.deepEqual((await review([[[90, 60, 30], 80, 70, null]], { ...o, minus: 18, bonus: [30] })).rows[0].slice(2), [76, 76]);
});

test("the average a student sees counts a split assignment by its recorded sub-marks", async () => {
  const s = await open(env, "staff.html", { ui: null });
  try {
    const v = await s.page.evaluate(() => { const P = [100, 100, 100].map(max => ({ max })), one = { max: 100, grade: 40, total: 40 };
      return [CM.workAvg([{ parts: P, got: [90, 80, 70], max: 300, grade: 240, total: 240 }, one], true), CM.workAvg([{ parts: P, got: [90, null, 70], max: 300, grade: 160, total: 160 }], true), CM.workAvg([one, { max: 100, grade: 60, total: 60 }], true), CM.workAvg([{ max: 100, grade: null }], true)].map(x => x == null ? x : Math.round(x * 1000) / 10); });
    assert.deepEqual(v, [70, 80, 50, null]);
  } finally { await s.close(); }
});
