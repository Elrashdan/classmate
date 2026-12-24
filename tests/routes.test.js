// Every public page and every logged-in staff screen, at every viewport in the QA matrix:
// it must render without script errors and without content spilling sideways off the screen.
// Set SHOTS=<dir> to also save a screenshot of each screen for visual review.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { boot, open, staffReady, VIEWPORTS, mock } = require("./support/harness");

const SHOTS = process.env.SHOTS;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });

// Elements wider than the viewport, or poking out of it sideways (ignores intentionally scrollable strips).
const overflowReport = page => page.evaluate(() => {
  const W = document.documentElement.clientWidth, out = [];
  const scroller = el => { for (let p = el.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p).overflowX; if (o === "auto" || o === "scroll" || o === "hidden" || o === "clip") return true; } return false; };
  for (const el of document.querySelectorAll("body *")) {
    if (!el.getClientRects().length) continue;
    const cs = getComputedStyle(el); if (cs.visibility === "hidden" || cs.position === "fixed" && cs.opacity === "0") continue;
    const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
    if ((r.right > W + 1 || r.left < -1) && !scroller(el)) out.push(`${el.tagName.toLowerCase()}.${[...el.classList].slice(0, 2).join(".")} [${Math.round(r.left)}..${Math.round(r.right)}]`);
  }
  return { docOverflow: document.documentElement.scrollWidth - W, offenders: out.slice(0, 5) };
});

async function check(page, errors, name) {
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + ".png") });
  const o = await overflowReport(page);
  assert.deepEqual(errors, [], `${name}: script errors`);
  assert.ok(o.docOverflow <= 1, `${name}: page scrolls sideways by ${o.docOverflow}px`);
  assert.deepEqual(o.offenders, [], `${name}: elements outside the viewport`);
}

const PUBLIC = ["index.html", "staff.html", "pg.html", "pg-admin.html", "share.html", "privacy.html"];
for (const [vpName, viewport] of Object.entries(VIEWPORTS)) {
  test(`public pages render cleanly · ${vpName}`, async () => {
    for (const p of PUBLIC) {
      const s = await open(env, p, { viewport, loggedIn: false });
      try { await s.page.waitForTimeout(700); await check(s.page, s.errors, `public-${p.replace(".html", "")}-${vpName}`); }
      finally { await s.close(); }
    }
  });
}

// Logged-in staff screens reached through the app's own history router.
const STAFF = [
  ["home", { v: "home" }], ["courses", { v: "courses" }], ["grading", { v: "grade" }], ["timetable", { v: "timetable" }], ["profile", { v: "profile" }],
  ["course-live", { v: "course", t: "live" }], ["course-register", { v: "course", t: "reg" }], ["course-students", { v: "course", t: "students" }],
  ["course-report", { v: "course", t: "report" }], ["course-tasks", { v: "course", t: "tasks" }], ["course-team", { v: "course", t: "team" }],
  ["course-log", { v: "course", t: "log" }], ["task-manual", { v: "course", t: "tasks", tk: mock.T1 }], ["task-parts", { v: "course", t: "tasks", tk: mock.T2 }],
  ["task-submit", { v: "course", t: "tasks", tk: mock.T3 }]
];
for (const ui of ["", "?ui=new"]) for (const [vpName, viewport] of Object.entries(VIEWPORTS)) {
  test(`staff screens render cleanly · ${vpName}${ui}`, async () => {
    const s = await open(env, "staff.html" + ui, { viewport });
    try {
      await staffReady(s.page);
      for (const [name, st] of STAFF) {
        await s.page.evaluate(st => { history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); }, st);
        await s.page.waitForTimeout(500);
        await check(s.page, s.errors, `staff-${name}-${vpName}${ui && "-new"}`);
      }
    } finally { await s.close(); }
  });
}
