// Hader in the messages: each state has its own move, every picture named in the code exists, and motion off gives the still picture.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { boot, open, studentReady, staffReady } = require("./support/harness");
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
// The assistant is one tap away on every main screen of a phone, and takes no room from the title. Wider screens have it in the side bar.
for (const [who, attr, tabs] of [["staff", "sgo", ["home", "tasks", "courses", "tt"]], ["student", "stab", ["home", "abs", "tasks", "tt"]]]) for (const lang of ["ar", "en"]) test(`phone, ${who}, ${lang}: Hader opens from the top bar of every main screen`, async () => {
  const st = who === "student", s = await open(env, (st ? "index.html" : "staff.html") + "?ui=new&lang=" + lang, { viewport: { width: 360, height: 780 }, isMobile: true, ...(st ? { loggedIn: false, student: true } : {}) }), p = s.page;
  try {
    await (st ? studentReady : staffReady)(p);
    for (const k of tabs) {
      await p.locator(`.nu-nav [data-${attr}="${k}"]:visible`).first().tap(); await p.waitForTimeout(300);
      const b = p.locator("header.top .nu-th"); assert.equal(await b.count(), 1, k);
      const m = await p.evaluate(() => { const h = document.querySelector("header.top"), r = [...h.children].filter(e => e.offsetWidth && e.checkVisibility()).map(e => e.getBoundingClientRect()).sort((a, b) => a.x - b.x), n = h.querySelector(".nu-th").getBoundingClientRect(); return { w: n.width, h: n.height, over: h.scrollWidth - h.clientWidth, hit: r.some((x, i) => i && x.left < r[i - 1].right - 1), ttl: h.querySelector(".ttl").offsetWidth }; });
      assert.ok(m.w >= 44 && m.h >= 44 && m.over <= 0 && !m.hit && m.ttl >= 95, k + JSON.stringify(m));
      await b.tap(); await p.waitForSelector(".nu-hader[open]"); await p.locator(".nu-hader [data-x]").tap(); await p.waitForSelector(".nu-hader", { state: "detached" });
    }
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("wider screens keep Hader in the side bar only", async () => {
  const s = await open(env, "staff.html?ui=new", { viewport: { width: 834, height: 1100 } }); try { await staffReady(s.page); assert.equal(await s.page.locator("header.top .nu-th:visible").count(), 0); assert.equal(await s.page.locator("#goHelp2:visible").count(), 1); assert.equal(await s.page.locator("header.top").count(), 1); } finally { await s.close(); }
});
