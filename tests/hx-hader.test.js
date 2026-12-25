// Hader in the messages: each state has its own move, every picture named in the code exists, and motion off gives the still picture.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { boot, open, studentReady } = require("./support/harness");
const ROOT = path.join(__dirname, "..");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const at = async (tweak, tab, o = {}) => { const s = await open(env, "index.html?ui=new", { viewport: { width: 390, height: 844 }, loggedIn: false, student: true, tweak, ...o }); await studentReady(s.page); if (tab) { await s.page.locator(`.nu-nav [data-stab="${tab}"]:visible`).first().click(); await s.page.waitForSelector(`#hxu[data-tab="${tab}"]`); } return s; };
const ses = x => db => Object.assign(db.student.student_home.courses.find(c => c.session).session, x);
const src = (s, q) => s.page.locator(q).first().getAttribute("src");

test("every move named in the code has its moving and its still picture", () => {
  const files = ["index.html", "staff.html", "hd.js", ...fs.readdirSync(path.join(ROOT, "hx")).filter(f => f.endsWith(".js")).map(f => "hx/" + f)], used = new Set();
  for (const f of files) for (const m of fs.readFileSync(path.join(ROOT, f), "utf8").matchAll(/\b(?:HDS|H)\.M\("(\w+)"|\b(?:hd|move): "(\w+)"|\bempty\("(\w+)"|"(oops|shock)"\]/g)) used.add(m[1] || m[2] || m[3] || m[4]);
  assert.ok(used.size >= 12, [...used].join(" "));
  for (const n of used) for (const e of [".webp", ".still.webp"]) assert.ok(fs.existsSync(path.join(ROOT, "art", "h-" + n + e)), n + e);
});
for (const [name, tweak, tab, q, move] of [
  ["attendance recorded", ses({ mine: { status: "present", at: new Date().toISOString(), via: "code" } }), "", ".hxu-ok img", "win"],
  ["registration closed", ses({ open: false }), "", ".hxu-st img", "oops"],
  ["no assignments", db => { db.student.student_tasks.tasks = []; }, "tasks", ".hxu-em img", "peek"]
]) test(`${name}: Hader shows it, and stands still when motion is off`, async () => {
  let s = await at(tweak, tab); try { assert.equal(await src(s, q), `art/h-${move}.webp`); assert.ok(await s.page.locator(q).first().evaluate(async e => { await e.decode(); return e.naturalWidth > 0; })); assert.deepEqual(s.errors, []); } finally { await s.close(); }
  s = await at(tweak, tab, { init: () => localStorage.setItem("cm_hd_motion", "off") }); try { assert.equal(await src(s, q), `art/h-${move}.still.webp`); } finally { await s.close(); }
});
test("a mark is cheered only when it is a good one", async () => {
  for (const [grade, n] of [[17, 1], [6, 0]]) {
    const s = await at(db => { db.student.student_tasks.tasks[2].mine.grade = grade; }, "tasks"), p = s.page; try { await p.locator('.hxu-seg [data-stab="grades"]').click(); await p.locator(".hxu-gb button").filter({ hasText: String(grade) }).first().click(); await p.waitForSelector(".tk-grade"); assert.equal(await p.locator(".tk-gh").count(), n); } finally { await s.close(); }
  }
});
