// The assignment sheet marks what is missing in red, in Excel (conditional formatting) and in the PDF (painted cells).
//   node tests/entry-sheet-red.js <folder with node_modules of exceljs> [output folder]
const fs = require("fs"), path = require("path"), assert = require("assert");
const LIBS = process.argv[2] || path.join(__dirname, ".."), OUT = process.argv[3];
const ExcelJS = require(path.join(LIBS, "node_modules/exceljs"));
global.window = global; global.ExcelJS = ExcelJS;
new Function(fs.readFileSync(path.join(__dirname, "../pack.js"), "utf8"))();
const HP = global.HP, RED = "FFF8D3D3", url = "https://example.com/w";
const row = (n, name, s, x) => ({ n, code: String(122400100 + n), name, grp: "أ", s, ...x });
const base = { title: "مشروع الواجهة", sub: "تصميمات", max: 20, dl: "يوم التسليم", taskId: "t", taskTitle: "مشروع" };
const red = ws => { const out = {}; ws.eachRow((r, i) => { if (i < 6) return; r.eachCell({ includeEmpty: true }, (c, j) => { if (c.fill && c.fill.fgColor && c.fill.fgColor.argb === RED) (out[i] = out[i] || []).push(j); }); }); return out; };
const make = async (name, o) => {
  const wb = new ExcelJS.Workbook(), ws = await HP.entrySheet(wb, { ...base, ...o });
  if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await wb.xlsx.writeFile(path.join(OUT, name + ".xlsx")); }
  assert.deepStrictEqual(red(ws), {}, name + ": the Excel file keeps its own cells unpainted, so red goes away once a mark is typed");
  const rules = ws.conditionalFormattings.map(c => c.ref); ws.hadroMark(); return { red: red(ws), rules };
};
(async () => {
  const all = n => Array.from({ length: n }, (_, i) => i + 1);
  let r = await make("submit", { withWork: true, rows: [row(1, "درجته كاملة", { url, kind: "link", grade: 17 }), row(2, "سلّم بلا درجة", { url, kind: "link", grade: null }), row(3, "لم يسلّم", null), row(4, "غائب مرفوض", null, { refused: true }), row(5, "سلّم ورقيًا", { grade: 12 }), row(6, "صفر", { url, kind: "link", grade: 0 })] });
  assert.deepStrictEqual(r.red, { 7: [3, 5], 8: all(8), 9: all(8) }); assert.deepStrictEqual(r.rules, ["A6:H11", "C6:C11", "E6:E11"]);
  r = await make("fresh", { withWork: true, rows: [row(1, "سلّم", { url, kind: "link", grade: null }), row(2, "لم يسلّم", null)] });
  assert.deepStrictEqual(r.red, { 7: all(8) }, "nothing marked yet: only who did not hand in");
  r = await make("manual", { withWork: false, rows: [row(1, "له درجة", { grade: 9 }), row(2, "بلا درجة", null)] });
  assert.deepStrictEqual(r.red, { 7: [3, 5] });
  r = await make("manual-blank", { withWork: false, rows: [row(1, "أ", null), row(2, "ب", null)] });
  assert.deepStrictEqual(r.red, {}, "a blank sheet to fill by hand stays clean");
  const parts = [{ name: "اللوحة الأولى", max: 10 }, { name: "اللوحة الثانية", max: 10 }];
  r = await make("parts", { withWork: true, parts, rows: [row(1, "كامل", { url, kind: "link", grade: 15, parts: [7, 8] }), row(2, "ينقصه جزء", { url, kind: "link", grade: 7, parts: [7, null] }), row(3, "سلّم بلا درجة", { url, kind: "link", grade: null, parts: null }), row(4, "لم يسلّم", null)] });
  assert.deepStrictEqual(r.red, { 7: [3, 6, 7], 8: [3, 5, 6, 7], 9: all(10) });
  console.log("entry-sheet-red: ok");
})().catch(e => { console.error(e); process.exit(1); });
