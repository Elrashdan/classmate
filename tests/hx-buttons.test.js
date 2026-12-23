// Every control of the new look does something, nothing covers it, and nothing spills off a small phone.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, studentReady } = require("./support/harness");
const { pressAll } = require("./support/press");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const SIZES = { phone: { width: 390, height: 844 }, tablet: { width: 834, height: 1194 }, side: { width: 844, height: 390 }, desktop: { width: 1440, height: 900 } };
const FRAME = ".nu-nav,.nu-fab,.nu-app>header.top";

test("the checker itself finds a dead and a covered button", async () => {
  const ctx = await env.browser.newContext(), page = await ctx.newPage();
  try {
    const html = `<button>dead</button><div style="position:relative"><button id="u">under</button><i style="position:absolute;inset:0"></i></div><button onclick="this.textContent+='!'">works</button>`;
    const r = await pressAll(page, { screen: p => p.setContent(html) });
    assert.deepEqual(r.dead, ["button «dead»"]); assert.equal(r.covered.length, 1); assert.match(r.covered[0], /under/); assert.equal(r.pressed, 2);
  } finally { await ctx.close(); }
});

// «ابدأ محاضرة» نافذة فوق الشاشة المفتوحة: تُغلق، ثم تُفتح شاشة المحاضرة نفسها
const enter = async (p, g) => { await p.locator(`.nu-list [data-sgo="${g}"]`).click(); if (g !== "live") return; await p.waitForSelector(".nu-dlg.hxl-st"); await p.keyboard.press("Escape"); await p.waitForSelector(".nu-dlg", { state: "detached" });
  await p.evaluate(() => { const st = { v: "course", t: "live", sv: "live" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); }); await p.waitForSelector("#hxl"); };
const STAFF = { home: "home", assignments: "tasks", start: "live", courses: "courses", timetable: "tt" };
for (const [size, viewport] of Object.entries(SIZES)) {
  test(`staff frame · ${size}: every button answers`, async () => {
    const s = await open(env, "staff.html?ui=new", { viewport });
    try {
      for (const [name, g] of Object.entries(STAFF)) {
        const screen = async p => { await p.goto(env.srv.url + "/staff.html?ui=new"); await staffReady(p); await enter(p, g); await p.waitForTimeout(350); };
        const r = await pressAll(s.page, { screen, within: FRAME, calls: s.calls, errors: s.errors });
        assert.deepEqual([r.dead, r.covered, r.errors, r.noisy], [[], [], [], false], name); assert.ok(r.pressed > 5);
      }
    } finally { await s.close(); }
  });
  test(`student frame · ${size}: every button answers`, async () => {
    const s = await open(env, "index.html?ui=new", { viewport, loggedIn: false, student: true });
    try {
      for (const tab of ["home", "tasks", "abs"]) {
        const screen = async p => { await p.goto(env.srv.url + "/index.html?ui=new"); await studentReady(p); await p.locator(`.nu-list [data-stab="${tab}"]`).click(); await p.waitForTimeout(250); };
        const r = await pressAll(s.page, { screen, within: FRAME, calls: s.calls, errors: s.errors });
        assert.deepEqual([r.dead, r.covered, r.errors, r.noisy], [[], [], [], false], tab); assert.ok(r.pressed > 4);
      }
    } finally { await s.close(); }
  });
}

for (const lang of ["ar", "en"]) test(`no sideways overflow at 320 px with a very long course name · ${lang}`, async () => {
  const viewport = { width: 320, height: 640 }, bad = p => p.evaluate(() => {
    const W = document.documentElement.clientWidth, cut = [...document.querySelectorAll(".nu-nav *,header.top *,.nu-fab *")].filter(e => { const r = e.getBoundingClientRect(); return r.width > 1 && (r.right > W + 1 || r.left < -1); }).map(e => e.className || e.tagName);
    const m = document.querySelector("#hdMain"); return { page: document.documentElement.scrollWidth - W, main: m.scrollWidth - m.clientWidth, cut };
  });
  const a = await open(env, `staff.html?ui=new&lang=${lang}`, { viewport, longNames: true });
  try { await staffReady(a.page); for (const g of Object.values(STAFF)) { await enter(a.page, g); await a.page.waitForTimeout(400); assert.deepEqual(await bad(a.page), { page: 0, main: 0, cut: [] }, g); } } finally { await a.close(); }
  const b = await open(env, `index.html?ui=new&lang=${lang}`, { viewport, loggedIn: false, student: { longNames: true } });
  try { await studentReady(b.page); for (const g of ["home", "abs", "tasks", "grades"]) { await b.page.locator(g === "grades" ? '.hxu-seg [data-stab="grades"]' : `.nu-list [data-stab="${g}"]`).first().click(); await b.page.waitForTimeout(300); assert.deepEqual(await bad(b.page), { page: 0, main: 0, cut: [] }, g); } } finally { await b.close(); }
});
