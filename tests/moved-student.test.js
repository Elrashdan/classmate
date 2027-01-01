// A student moved between groups: the grade on the old group's project stands in for the same-numbered
// project of the new group, so that one is neither shown as missing nor averaged as a zero.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, mock, VIEWPORTS } = require("./support/harness");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });

const COURSE = "60e0b49d-997f-49d6-b540-0feb26d3baa8";   // listed in CM.ALT_COURSES
const MOVED = "122400106", STAYED = "122400107";          // both now in group «ب»
const id = n => `44444444-4444-4444-8444-44444444444${n}`;
const PAST = new Date(Date.now() - 20 * 864e5).toISOString();
// [id, title, group]
const T = [[1, "المشروع الأول جروب أ طبيعه صامته الوان", "أ"], [2, "المشروع الحادي عشر : واجهة - جروب أ", "أ"],
  [3, "المشروع الاول : طبيعه صامتة رصاص", "ب"], [4, "المشروع الثاني : مشروع منزلي ١", "ب"], [5, "المشروع الحادي عشر : رسم منزلي", "ب"]];

async function sheet(course, ui) {
  const s = await open(env, "staff.html", { ui, viewport: VIEWPORTS.desktop, init: () => { localStorage.setItem("cm_tklay", "sheet"); } });
  const swap = JSON.parse(JSON.stringify(s.db).split(mock.CID).join(course));
  const base = swap.tasks[0];
  swap.tasks = T.map(([n, title, grp]) => ({ ...base, id: id(n), title, grp, max_grade: 100, due_at: PAST, released: true }));
  const sub = (n, code, grade) => ({ ...swap.submissions[0], task_id: id(n), student_code: code, kind: null, url: null, submitted_at: null, grade });
  swap.submissions = [sub(1, MOVED, 80), sub(2, MOVED, 60), sub(4, MOVED, 70), sub(4, STAYED, 70)];
  Object.assign(s.db, swap);
  await s.page.reload({ waitUntil: "load" });
  await staffReady(s.page);
  return s;
}
const average = async (s, code) => s.page.evaluate(async code => {
  const st = { v: "course", t: "tasks" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st }));
  for (let i = 0; i < 40; i++) { const c = document.querySelector(`[data-gbavg="${code}"]`); if (c) return c.textContent; await new Promise(r => setTimeout(r, 100)); }
  return null;
}, code);

test("staff average: the covered projects are not zeros; other students are unaffected", async () => {
  const s = await sheet(COURSE);
  try {
    assert.equal(await average(s, MOVED), "70%");    // (80 + 60 + 70) / 3
    assert.equal(await average(s, STAYED), "23%");   // 70 / 3: really missing two projects
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

test("staff average: a course that did not opt in is counted as before", async () => {
  const s = await sheet(mock.CID);
  try { assert.equal(await average(s, MOVED), "42%"); } finally { await s.close(); }   // 210 / 5
});

// Recorded moves (enrollments.grp_moves) and single assignments the lecturer spared (enrollments.spared), in any course.
const day = n => new Date(Date.now() - n * 864e5).toISOString();
async function moved(o = {}) {
  const s = await open(env, "staff.html", { ui: o.ui, init: () => { localStorage.setItem("cm_tklay", "sheet"); } });
  const base = s.db.tasks[0], sub = (n, code, grade) => ({ ...s.db.submissions[0], task_id: id(n), student_code: code, kind: null, url: null, submitted_at: null, grade });
  const M = s.db.enrollments.find(e => e.student_code === MOVED); M.grp_moves = [{ from: o.from ?? "أ", to: "ب", at: day(10) }]; if (o.spared) M.spared = [id(3)];
  s.db.tasks = [[1, "قبل النقل", 20], [2, "بعد النقل", 5], [3, "بعد النقل أيضًا", 4]].map(([n, title, d]) => ({ ...base, id: id(n), title, grp: "ب", mode: "manual", max_grade: 100, due_at: day(d), released: true }));
  s.db.submissions = [sub(2, MOVED, 60), sub(2, STAYED, 60), sub(1, STAYED, 60), sub(3, STAYED, 60)];
  if (o.old) await s.page.route(/\/rest\/v1\/enrollments\?.*grp_moves/, r => r.fulfill({ status: 400, contentType: "application/json", headers: { "access-control-allow-origin": "*" }, body: JSON.stringify({ code: "42703", message: "column enrollments.grp_moves does not exist" }) }));
  await s.page.reload({ waitUntil: "load" }); await staffReady(s.page); return s;
}
const names = (s, n) => s.page.evaluate(async tk => { const st = { v: "course", t: "tasks", tk }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); await new Promise(r => setTimeout(r, 900)); return document.querySelector(".app .main .pg:not([data-kept])").textContent; }, id(n));   // the app may keep the assignments page ready, hidden, beside the open one

test("a move on record: work due before it is not asked, work due after it still is", async () => {
  const s = await moved();
  try {
    assert.equal(await average(s, MOVED), "30%");   // (60 + 0) / 2
    assert.equal(await average(s, STAYED), "60%");
    const who = s.db.enrollments.find(e => e.student_code === MOVED).name;
    assert.ok(!(await names(s, 1)).includes(who), "not in the list of the earlier assignment");
    assert.ok((await names(s, 3)).includes(who), "in the list of the later one");
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

test("a spared assignment is left out; a first group is not a move; a database without the columns works as before", async () => {
  for (const [o, want] of [[{ spared: true }, "60%"], [{ from: "" }, "20%"], [{ old: true }, null]]) {
    const s = await moved(o); try { const got = await average(s, MOVED); if (want) assert.equal(got, want, JSON.stringify(o)); else assert.ok(got, "the course still opens"); } finally { await s.close(); }
  }
});

test("the group at a date follows every move", async () => {
  const s = await open(env, "staff.html");
  try {
    const got = await s.page.evaluate(() => { const e = { grp: "أ", grp_moves: [{ from: "ب", to: "أ", at: "2026-11-20" }, { from: "أ", to: "ب", at: "2026-11-10" }] }; return ["2026-11-01", "2026-11-15", "2026-11-25"].map(d => CM.grpAt(e, Date.parse(d))).concat(CM.grpAt({ grp: "ب" }, 0)); });
    assert.deepEqual(got, ["أ", "ب", "أ", "ب"]);
  } finally { await s.close(); }
});

test("student: the covered project is not listed as «not graded», a really missing one still is", async () => {
  const ctx = await env.browser.newContext({ viewport: VIEWPORTS.mobile, locale: "ar-EG" });
  try {
    await mock.install(ctx, { loggedIn: false });
    await ctx.addInitScript(() => { localStorage.setItem("cm_token", "t"); localStorage.setItem("cm_stab", "grades"); });
    const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
    const mine = grade => ({ kind: null, url: null, submitted_at: null, version: 0, graded: true, grade, bonus: 0, late_penalty: 0, feedback: "", parts: null });
    const G = { 1: 80, 2: 60 };
    const tasks = T.map(([n, title, grp]) => ({ id: id(n), course_id: COURSE, course: "م", title, details: "", max: 100, due_at: PAST, late: "accept", mode: "submit", grp, released: true, parts: null, open: true, minus: 0, absent_rule: "flag", mine: G[n] ? mine(G[n]) : null }));
    const home = { code: MOVED, name: "طالب تجريبي", now_ms: Date.now(), courses: [{ id: COURSE, name: "م", grp: "ب", label: "", absences: 0, level: 0, seen: 0, held: 0, missed: [], session: null }] };
    await ctx.route(/\/rpc\/student_(home|tasks)/, r => r.request().method() === "OPTIONS" ? r.fulfill({ status: 204, headers: CORS })
      : r.fulfill({ status: 200, contentType: "application/json", headers: CORS, body: JSON.stringify(r.request().url().includes("student_home") ? home : { now_ms: Date.now(), tasks }) }));
    const page = await ctx.newPage(); await page.goto(env.srv.url + "/index.html?ui=" + (process.env.HADRO_UI || "old"), { waitUntil: "load" });
    await page.waitForSelector("[data-task]");
    const ids = await page.locator("[data-task]").evaluateAll(l => l.map(b => b.dataset.task));
    assert.deepEqual([...new Set(ids)].sort(), [id(1), id(2), id(4)]);
    assert.match(await page.locator(`[data-task="${id(4)}"]`).innerText(), /لم تُرصد لك درجة/);
  } finally { await ctx.close(); }
});

test("project numbers are read from real titles", async () => {
  const s = await open(env, "staff.html");
  try {
    const got = await s.page.evaluate(() => ["المشروع الأول جروب أ", "المشروع الاول : طبيعه", "المشروع السادس مشروع منزلي ٣", "المشروع الثالث: رسم", "المشروع الثاني عشر : لوحة", "المشروع الحادي عشر - واجهة", "رسم الجسم", "امتحان ميد تيرم"].map(CM.projNo));
    assert.deepEqual(got, ["الاول", "الاول", "السادس", "الثالث", "الثاني عشر", "الحادي عشر", null, null]);
  } finally { await s.close(); }
});

test("a grade earned in the old group stays in sight: in the new group's grade sheet", async () => {
  const s = await sheet(COURSE);
  try {
    await s.page.evaluate(() => localStorage.setItem("cm_gbmode", "all")); await s.page.reload({ waitUntil: "load" }); await staffReady(s.page);
    const avg = await average(s, MOVED), cols = g => s.page.evaluate(async g => { document.querySelector(`.pg:not([data-kept]) [data-gbg="${g}"]`).click(); await new Promise(r => setTimeout(r, 200)); return [...document.querySelectorAll(".pg:not([data-kept]) .gb-in")].filter(i => i.value).map(i => i.dataset.gb.slice(35).replaceAll("|", ":") + "=" + i.value).sort(); }, g);
    const b = await cols("ب"); assert.deepEqual(b, [`1:${MOVED}=80`, `2:${MOVED}=60`, `4:${MOVED}=70`, `4:${STAYED}=70`]);   // 1 and 2 belong to group أ
    assert.equal(await average(s, MOVED), avg);
    // one assignment at a time: the group's own work opens first, and an old-group one lists only the student who has a grade in it
    const one = await s.page.evaluate(async n => {
      const q = x => document.querySelector(".pg:not([data-kept]) " + x), wait = () => new Promise(r => setTimeout(r, 200));
      q('[data-gbmode="one"]').click(); await wait(); const first = q("#gb1T").value; q("#gb1T").value = n; q("#gb1T").dispatchEvent(new Event("change")); await wait();
      return { first, rows: [...document.querySelectorAll(".pg:not([data-kept]) .gb1-r")].map(r => r.dataset.gbr + "=" + r.querySelector(".gb-in").value) };
    }, id(1));
    assert.ok([3, 4, 5].map(id).includes(one.first)); assert.deepEqual(one.rows, [`${MOVED}=80`]);
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

test("new look: a moved student is still listed beside the old group's assignment, and that work counts in the students list", async () => {
  const s = await sheet(COURSE, null);
  try {
    await s.page.locator('.nu-nav [data-sgo="tasks"]').first().click(); await s.page.locator(`[data-row="${id(1)}"]`).first().click();
    await s.page.waitForSelector(`.hxt-pane [data-code="${MOVED}"]`);
    assert.equal(await s.page.locator(`.hxt-pane [data-code="${MOVED}"]`).inputValue(), "80");
    assert.equal(await s.page.locator(`.hxt-pane [data-code="${STAYED}"]`).count(), 0);   // never worked in group أ
    const done = await s.page.evaluate(async code => { const st = { v: "course", t: "students" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); for (let i = 0; i < 40; i++) { const b = document.querySelector(`#rosterPanel [data-p="${code}"]`); if (b) return b.closest(".hxp-r").querySelector(".t").textContent.match(/\d+/g).map(Number); await new Promise(r => setTimeout(r, 100)); } return null; }, MOVED);
    assert.deepEqual(done, [3, 3]);
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

test("final sheet: a moved student's marks are all there, and coursework is out of that student's own assignments", async () => {
  const s = await sheet(COURSE, null);
  try {
    s.db.courses.find(c => c.id === COURSE).cw_max = 100;
    await s.page.reload({ waitUntil: "load" }); await staffReady(s.page);
    // a workbook that only remembers the values written in it
    await s.page.evaluate(() => {
      const col = n => { let o = ""; for (; n; n = Math.floor((n - 1) / 26)) o = String.fromCharCode(65 + (n - 1) % 26) + o; return o; };
      window.BOOK = {}; const click = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) window.NAMED = this.download; click.call(this); };
      window.ExcelJS = { Workbook: class { constructor() { this.worksheets = []; this.xlsx = { writeBuffer: async () => new ArrayBuffer(8) }; }
        addImage() { return 1; }
        eachSheet(f) { this.worksheets.forEach(f); }
        removeWorksheet(id) { this.worksheets = this.worksheets.filter(w => w.id !== id); window.LEFT = this.worksheets.map(w => w.name); }
        addWorksheet(name) { const R = {}, C = {}, w = { id: Object.keys(window.BOOK).length + 1, name, mergeCells() {}, addImage() {}, getColumn: i => C[i] = C[i] || { letter: col(i) }, getCell: (r, c) => w.getRow(r).getCell(c), getRow: r => R[r] = R[r] || { number: r, cells: {}, getCell(c) { return this.cells[c] = this.cells[c] || { value: null }; }, eachCell(o, f) { Object.entries(this.cells).forEach(([k, x]) => (f || o)(x, +k)); } } }; window.BOOK[name] = R; this.worksheets.push(w); return w; } } };
      const st = { v: "course", t: "tasks", sv: "courses" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st }));
    });
    await s.page.locator(".pg:not([data-kept]) #tkTools").locator("visible=true").first().click();
    // the review sheet and the control sheet are two files, each with nothing of the other
    const save = async k => { const w = s.page.waitForEvent("download"); await s.page.locator(`dialog [data-nt="${k}-xls"]`).first().click(); await w; await s.page.waitForFunction(() => !document.querySelector('dialog [aria-busy="true"]')); return s.page.evaluate(() => [NAMED.split(" - ")[0], LEFT]); };
    assert.deepEqual(await save("ctl"), ["كشف الكنترول", ["كشف الكنترول"]]); await s.page.evaluate(() => { window.BOOK = {}; });
    assert.deepEqual(await save("rev"), ["كشف المراجعة", ["كشف المراجعة", "تفاصيل التسليم"]]);
    const r = await s.page.evaluate(code => {
      const v = x => x && x.value && typeof x.value === "object" && "result" in x.value ? x.value.result : x && x.value, at = (n, c) => Object.values(BOOK[n]).find(r => String(v(r.cells[c])) === code).cells;
      const row = at("كشف المراجعة", 2), head = BOOK["كشف المراجعة"][6].cells, find = t => Object.keys(head).find(k => String(head[k].value).startsWith(t));
      return { marks: Object.keys(head).filter(k => /^المشروع/.test(head[k].value)).map(k => v(row[k])).filter(x => typeof x === "number").sort(), work: v(row[find("الأعمال الفصلية")]), final: v(at("كشف الكنترول", 2)[4]) };
    }, MOVED);
    assert.deepEqual(r, { marks: [60, 70, 80], work: 70, final: 70 });   // (80 + 60 + 70) / 3, not / 5
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
