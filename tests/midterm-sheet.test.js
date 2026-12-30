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
    s.db.tasks = ["المشروع الأول", "المشروع الثاني", "المشروع الثالث", "امتحان الميدترم"].map((title, i) => ({ ...t0, id: id(i), title, grp: i === 3 && o.midGrp ? o.midGrp : null, mode: "manual", max_grade: 100, due_at: PAST, released: true, parts: null, is_midterm: i === 3 && !o.noMid }));
    s.db.submissions = es.flatMap((e, r) => marks[r].map((grade, i) => ({ ...s0, task_id: id(i), student_code: e.student_code, kind: null, url: null, submitted_at: null, grade, bonus: 0, late_penalty: 0, parts: null })).filter(x => x.grade != null));
    await s.page.evaluate(([k, best]) => localStorage.setItem(k, best), ["cm_tkbest_" + mock.CID, String(o.drop ?? 1)]);
    await s.page.reload({ waitUntil: "load" }); await staffReady(s.page);
    await s.page.evaluate(() => {   // a workbook that only remembers the values written in it
      const col = n => { let r = ""; for (; n; n = Math.floor((n - 1) / 26)) r = String.fromCharCode(65 + (n - 1) % 26) + r; return r; };
      window.BOOK = {};
      window.ExcelJS = { Workbook: class { constructor() { this.worksheets = []; this.xlsx = { writeBuffer: async () => new ArrayBuffer(8) }; } eachSheet(f) { this.worksheets.forEach(f); } removeWorksheet(i) { this.worksheets = this.worksheets.filter(w => w.id !== i); }
        addWorksheet(name) { const R = {}, C = {}, w = { id: name, name, mergeCells() {}, getColumn: i => C[i] = C[i] || { letter: col(i) }, getCell: (r, c) => w.getRow(r).getCell(c), getRow: r => R[r] = R[r] || { cells: {}, getCell(c) { return this.cells[c] = this.cells[c] || { value: null }; }, eachCell(o, f) { Object.entries(this.cells).forEach(([k, x]) => (f || o)(x, +k)); } } }; window.BOOK[name] = R; this.worksheets.push(w); return w; } } };
      const st = { v: "course", t: "tasks", sv: "courses" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st }));
    });
    await s.page.locator(".pg:not([data-kept]) #tkTools").locator("visible=true").first().click();
    const w = s.page.waitForEvent("download"); await s.page.locator('dialog [data-nt="rev-xls"]').first().click(); await w;
    const out = await s.page.evaluate(codes => {
      const B = BOOK["كشف المراجعة"], v = x => x && x.value && typeof x.value === "object" ? x.value.result : x && x.value, heads = Object.values(B[6].cells).map(x => x.value), at = t => heads.findIndex(h => String(h).startsWith(t)) + 1;
      return { heads, note: B[4].cells[1].value, rows: codes.map(code => { const r = Object.values(B).find(r => String(v(r.cells[2])) === String(code)).cells; return ["المشاريع", "الميدترم", "الأعمال الفصلية", "متوسط الدرجات"].map(t => at(t) ? v(r[at(t)]) : undefined); }) };
    }, es.map(e => e.student_code));
    assert.deepEqual(s.errors, []); return out;
  } finally { await s.close(); }
}

test("equal raw totals (236): the two weighted columns show why the averages differ, and add up to them", async () => {
  const r = await review([[80, 67, 60, 89], [78, 75, 60, 83], [84, 60, 50, 92]]);
  assert.deepEqual(r.rows, [[58.8, 17.8, 77, 77], [61.2, 16.6, 78, 78], [57.6, 18.4, 76, 76]]);
  assert.ok(r.heads.includes("المشاريع بعد حذف أقل درجة\n(من 80)") && r.heads.includes("الميدترم\n(من 20)"));
  assert.ok(!r.heads.some(h => String(h).startsWith("مجموع"))); assert.ok(!r.note.includes("ليس له ميدترم"));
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
