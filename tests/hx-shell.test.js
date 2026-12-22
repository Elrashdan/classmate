// The new frame: the two main jobs (attendance, assignments) are one tap away on every screen and size.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, studentReady } = require("./support/harness");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });

const SIZES = { phone: { width: 390, height: 844 }, tablet: { width: 834, height: 1194 }, desktop: { width: 1440, height: 900 } };
const go = (page, st) => page.evaluate(st => { history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); }, st);
const item = (page, name) => page.locator(".nu-nav a:visible", { hasText: name });
const current = page => page.locator(".nu-nav a[aria-current=page]:visible").innerText().catch(() => "");
async function staff(viewport, o = {}) { const s = await open(env, "staff.html?ui=new", { viewport, ...o }); await staffReady(s.page); return s; }
async function student(viewport, o = {}) { const s = await open(env, "index.html?ui=new", { viewport, loggedIn: false, student: true, ...o }); await studentReady(s.page); return s; }

for (const [size, vp] of Object.entries(SIZES)) {
  test(`staff · ${size}: assignments and starting a lecture are one tap from every screen`, async () => {
    const s = await staff(vp);
    try {
      for (const st of [{ v: "home" }, { v: "courses" }, { v: "timetable" }, { v: "profile" }, { v: "course", t: "reg" }]) {
        await go(s.page, st); await s.page.waitForTimeout(350);
        await item(s.page, "التكليفات").click();
        await s.page.waitForFunction(() => { const p = document.querySelector("#tasksPanel"); return p && p.offsetParent && p.textContent.includes("مشروع الواجهة الداخلية"); });
        assert.match(await current(s.page), /التكليفات/, `from ${st.v}`);
        await go(s.page, st); await s.page.waitForTimeout(350);
        await item(s.page, "ابدأ").click();
        await s.page.waitForFunction(() => { const p = document.querySelector("#sessionArea"); return p && p.offsetParent && /ابدأ المحاضرة/.test(p.textContent); });
        assert.match(await current(s.page), /ابدأ/);
      }
      assert.deepEqual(s.errors, []);
    } finally { await s.close(); }
  });

  test(`student · ${size}: opens on Home, and registering attendance opens the choices`, async () => {
    const s = await student(vp, { init: () => localStorage.setItem("cm_stab", "grades") });
    try {
      assert.match(await current(s.page), /الرئيسية/);
      for (const tab of ["تكليفاتي", "غيابي", "درجاتي", "الرئيسية"]) {
        await item(s.page, tab).click(); await s.page.waitForTimeout(200);
        assert.match(await current(s.page), new RegExp(tab));
        await item(s.page, "حضورك").click();
        await s.page.waitForSelector('.sht.on[data-pop^="pick-"]'); await s.page.waitForTimeout(350);
        await s.page.locator('.sht.on [data-close]').first().click(); await s.page.waitForTimeout(350);
      }
      assert.deepEqual(s.errors, []);
    } finally { await s.close(); }
  });
}

test("student with no open lecture: the same button opens the attendance card", async () => {
  const s = await student(SIZES.phone, { student: { live: false } });
  try { await item(s.page, "حضورك").click(); await s.page.waitForSelector("#qrOv:not([hidden])"); } finally { await s.close(); }
});

for (const size of ["phone", "tablet"]) test(`quick actions · ${size}: every action opens what it says`, async () => {
  const s = await staff(SIZES[size]);
  try {
    const tap = async name => { await go(s.page, { v: "courses" }); await s.page.waitForTimeout(350); await s.page.locator(".nu-fab > button").click(); await s.page.locator(".nu-fab a", { hasText: name }).click(); };
    await tap("تكليف جديد"); await s.page.waitForSelector('.sht.on[data-pop="tkform"]'); assert.equal(await s.page.locator("#tfTitle").isVisible(), true);
    await s.page.locator("#tfCancel").click(); await s.page.waitForTimeout(300);
    await tap("ابدأ محاضرة"); await s.page.waitForFunction(() => { const p = document.querySelector("#sessionArea"); return p && p.offsetParent && /ابدأ المحاضرة/.test(p.textContent); });
    await tap("طلبات الطلبة"); await s.page.waitForFunction(() => { const p = document.querySelector("#tasksPanel"); return p && p.offsetParent && p.dataset.q === "req"; });
    await tap("اسأل حاضر"); await s.page.waitForFunction(() => /مساع/.test(document.body.innerText) && document.querySelector(".hc,.hcx,[id^=hc]"));
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

test("larger screens list students, warnings, team and messages, and each opens", async () => {
  const s = await staff(SIZES.desktop);
  try {
    for (const [name, sel] of [["الطلبة", "#rosterPanel"], ["الإنذارات", "#reportPanel"], ["الفريق", "#teamPanel"]]) {
      await item(s.page, name).click(); await s.page.waitForFunction(q => { const p = document.querySelector(q); return p && p.offsetParent && p.textContent.trim().length > 20; }, sel);
      assert.match(await current(s.page), new RegExp(name));
    }
    await item(s.page, "الرسائل").click(); await s.page.waitForFunction(() => document.querySelector(".hc,.hcx,[id^=hc]"));
  } finally { await s.close(); }
});

test("Back returns to the previous screen and its scroll position", async () => {
  const s = await staff({ width: 390, height: 600 });
  try {
    await item(s.page, "المواد").click(); await s.page.waitForTimeout(400); await item(s.page, "التكليفات").click(); await s.page.waitForSelector("#tasksPanel .btn[data-tkgo]"); await s.page.waitForTimeout(400);
    const y = await s.page.evaluate(() => { const m = document.querySelector("#hdMain"); m.scrollTop = 160; return m.scrollTop; });
    assert.ok(y > 40, "the list is long enough to scroll");
    await s.page.evaluate(() => { const b = [...document.querySelectorAll("#tasksPanel .btn[data-tkgo]")].find(x => x.offsetParent); b.click(); });
    await s.page.waitForSelector("#tkVoice", { state: "attached" }); await s.page.waitForTimeout(300);
    await s.page.evaluate(() => history.back()); await s.page.waitForTimeout(700);
    assert.match(await current(s.page), /التكليفات/); assert.ok(Math.abs(await s.page.evaluate(() => document.querySelector("#hdMain").scrollTop) - y) < 4, "same place in the list");
    assert.equal(await s.page.evaluate(() => document.querySelector(".nu-app").dataset.top), "1", "still the assignments screen, not a course tab");
    await s.page.evaluate(() => history.back()); await s.page.waitForTimeout(500);
    assert.match(await current(s.page), /المواد/);
  } finally { await s.close(); }
});

test("Back between two screens of the bar keeps each one's own header", async () => {
  const s = await staff(SIZES.tablet);
  try {
    await item(s.page, "التكليفات").click(); await s.page.waitForTimeout(400); await item(s.page, "الطلبة").click(); await s.page.waitForTimeout(400);
    await s.page.evaluate(() => history.back()); await s.page.waitForTimeout(600);
    assert.match(await current(s.page), /التكليفات/); assert.match(await s.page.locator("header.top").innerText(), /التكليفات/);
    assert.equal(await s.page.locator(".chd .ctb:visible").count(), 0);
  } finally { await s.close(); }
});

test("a lecturer with no course gets a way forward from Start and Assignments", async () => {
  const s = await staff(SIZES.phone, { noCourses: true });
  try { for (const n of ["التكليفات", "ابدأ"]) { await item(s.page, n).click(); await s.page.waitForTimeout(400); assert.match(await s.page.locator("#hdMain").innerText(), /أضف|أنشئ|مادة/); } assert.deepEqual(s.errors, []); } finally { await s.close(); }
});
