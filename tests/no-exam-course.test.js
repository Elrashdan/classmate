// A course with no final exam (التشريح الفنى since 2026-12-30): coursework is the whole 100,
// the midterm keeps its own fixed share of it, and nothing on screen or in the sheets speaks of an exam.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { boot, open, staffReady, mock, VIEWPORTS } = require("./support/harness");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });

const root = path.join(__dirname, ".."), CODE = "122400106", PAST = new Date(Date.now() - 20 * 864e5).toISOString();
const id = n => `55555555-5555-4555-8555-55555555555${n}`;

test("the bylaw lists anatomy as 100 coursework in both copies, and leaves «سج 40105» alone", () => {
  const w = {}; new Function("window", fs.readFileSync(path.join(root, "catalog.js"), "utf8"))(w);
  const pick = p => w.CATALOG.filter(c => c.c === "40105" && (c.p || "") === p).map(c => [c.cw, c.ex, c.tot]);
  assert.deepEqual(pick(""), [[100, 0, 100]]); assert.deepEqual(pick("سج"), [[60, 40, 100]]);
  assert.match(fs.readFileSync(path.join(root, "schema.sql"), "utf8"), /^\(4,'عام','40105','','التشريح الفنى',1,1,'','',2,100,0\),/m);
});

const course = ui => open(env, "staff.html", { ui, viewport: VIEWPORTS.desktop, tweak: db => {
    Object.assign(db.courses.find(c => c.id === mock.CID), { name: "التشريح الفنى", bylaw_code: "40105", cw_max: 100, exam_max: 0, midterm_pct: 20 });
    const base = db.tasks[0], sub = db.submissions[0];
    db.tasks = [["المشروع الأول", false], ["المشروع الثاني", false], ["المشروع الثالث", false], ["امتحان الميد ترم", true]]
      .map(([title, is_midterm], i) => ({ ...base, id: id(i), title, is_midterm, grp: null, max_grade: 100, due_at: PAST, released: true, mode: "manual" }));
    db.submissions = [90, 80, 70, 50].map((grade, i) => ({ ...sub, task_id: id(i), student_code: CODE, kind: null, url: null, submitted_at: null, grade, bonus: 0 }));
  } });
const tasks = async s => { await staffReady(s.page); await s.page.evaluate(() => { const st = { v: "course", t: "tasks", sv: "courses" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); }); };

test("old look: the course card says 100 coursework, 20 of it the midterm, and no exam", async () => {
  const s = await course(undefined);
  try {
    await tasks(s);
    const card = s.page.locator(".tk-set").first(); await card.waitFor({ state: "attached" });
    const text = (await card.textContent()).replace(/\s+/g, " ");
    assert.match(text, /المجموع 100 · أعمال فصلية 100/); assert.doesNotMatch(text, /الامتحان \d/); assert.match(text, /20% ثابتة من الأعمال الفصلية · 20 من 100/);
  } finally { await s.close(); }
});

// The real workbooks, when exceljs is at hand: LIBS=<folder with node_modules/exceljs>
test("new look: both sheets give 20 to the midterm and 80 to the projects, with no exam column", { skip: !process.env.LIBS }, async () => {
  const s = await course(null);
  try {
    await tasks(s);
    await s.ctx.route(/cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com/, r => r.fulfill({ path: path.join(process.env.LIBS, "node_modules/exceljs/dist/exceljs.min.js"), contentType: "text/javascript", headers: { "access-control-allow-origin": "*" } }));
    await s.page.locator(".pg:not([data-kept]) #tkTools").locator("visible=true").first().click();
    if (process.env.SHOT) { await s.page.waitForTimeout(900); await s.page.screenshot({ path: process.env.SHOT }); }
    const Excel = require(path.join(process.env.LIBS, "node_modules/exceljs"));
    const read = async k => { const w = s.page.waitForEvent("download"); await s.page.locator(`dialog [data-nt="${k}-xls"]`).first().click(); const wb = new Excel.Workbook(); await wb.xlsx.readFile(await (await w).path()); await s.page.waitForFunction(() => !document.querySelector('dialog [aria-busy="true"]'));
      const rows = []; wb.worksheets[0].eachRow(r => rows.push(r.values.slice(1).map(v => v && typeof v === "object" ? v.result ?? (v.richText || []).map(x => x.text).join("") : v))); return rows; };
    const ctl = await read("ctl"), rev = await read("rev"), row = R => R.find(r => r.some(v => String(v) === CODE));
    if (process.env.SHOW) console.log(JSON.stringify([ctl.slice(0, 5), row(ctl), rev.slice(0, 8), row(rev)], null, 1));
    assert.equal(row(ctl)[3], 74);   // 50% of 20 + 80% of 80
    assert.ok(row(rev).includes(74)); assert.ok(!JSON.stringify([ctl, rev]).includes("الامتحان"));
  } finally { await s.close(); }
});
