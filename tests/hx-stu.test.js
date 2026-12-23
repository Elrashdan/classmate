// The student screens in the new look: Home (register, today, due), absence, assignments, marks, timetable.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, studentReady, mock } = require("./support/harness");
const { pressAll } = require("./support/press");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const CID = mock.CID, SIZES = { phone: { width: 390, height: 844 }, tablet: { width: 834, height: 1194 }, desktop: { width: 1440, height: 900 } };
const item = (p, k) => p.locator(`.nu-nav [data-stab="${k}"]:visible, .hxu-seg [data-stab="${k}"]:visible`).first();
async function at(tab, size = "phone", o = {}) {
  const s = await open(env, "index.html?ui=new", { viewport: SIZES[size] || size, loggedIn: false, student: o.student || true, tweak: o.tweak, failRpc: o.failRpc, init: o.en ? () => localStorage.setItem("cm_lang", "en") : o.init });
  await studentReady(s.page); await go(s.page, tab); return s;
}
async function go(p, tab) { if (tab !== "home") { if (tab === "grades" && !await item(p, tab).count()) await item(p, "tasks").click(); await item(p, tab).click(); } await p.waitForSelector(`#hxu[data-tab="${tab}"]`); await p.waitForTimeout(250); }
const ses = (db, x) => Object.assign(db.student.student_home.courses[0].session, x);
const last = (s, n) => s.calls.rpc.filter(c => (c.name || c[0]) === n).pop();
const T1 = mock.T1, T2 = "22222222-2222-4222-8222-222222222222", T3 = "22222222-2222-4222-8222-222222222223";

/* ---------- Home ---------- */
test("home: the open lecture shows the scan button and the six boxes on the page, and the code is sent from there", async () => {
  const s = await at("home", "phone", { tweak: db => { db.student.student_check_in = { result: "present", tries_left: 5, dist: 10 }; } }), p = s.page; try {
    assert.ok(await p.locator("#hxu .hxu-reg [data-qrscan]").isVisible()); assert.equal(await p.locator(".hxu-reg .otp i").count(), 6);
    assert.ok(await p.locator(".hxu-reg [data-ci]").isDisabled()); await p.locator(".hxu-reg .codein").fill("482917"); assert.equal(await p.locator(".hxu-reg .otp").innerText().then(t => t.replace(/\s/g, "")), "482917");
    await p.locator(".hxu-reg [data-ci]").click(); await p.waitForSelector('.sht.on[data-pop^="res-"]'); assert.ok(JSON.stringify(s.calls.rpc).includes("482917")); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("home: a wrong code is said beside the boxes and no other window opens", async () => {
  const s = await at("home", "phone", { tweak: db => { db.student.student_check_in = { result: "rejected", reason: "wrong_code", tries_left: 4 }; } }), p = s.page; try {
    await p.locator(".hxu-reg .codein").fill("111111"); await p.locator(".hxu-reg [data-ci]").click(); await p.waitForSelector(".hxu-reg .cd-msg"); assert.equal(await p.locator(".sht.on:visible").count(), 0); await p.locator(".hxu-reg .codein").fill("2"); assert.equal(await p.locator(".hxu-reg .cd-msg").count(), 0);
  } finally { await s.close(); }
});
test("the middle button and the scan button both open the camera; typing the code instead comes back to the boxes", async () => {
  const s = await at("tasks"), p = s.page; try {
    await p.locator(".nu-nav .act:visible").first().click(); await p.waitForSelector("#stScan:not([hidden]) #stAlt, .ov:not([hidden])"); if (!await p.locator("#stAlt:visible").count()) { await p.keyboard.press("Escape"); await p.waitForTimeout(400); }
    await p.locator("#stAlt").click(); await p.waitForSelector('#hxu[data-tab="home"]'); await p.waitForFunction(() => document.activeElement && document.activeElement.classList.contains("codein"));
  } finally { await s.close(); }
});
for (const [name, x, re, card] of [["registered", { mine: { status: "present", at: new Date().toISOString(), via: "qr" } }, /سُجِّل حضورك/, false], ["waiting", { mine: { status: "pending", at: new Date().toISOString(), reason: "بعيد" } }, /موافقة المحاضر/, true], ["closed", { open: false }, /أُغلق التسجيل/, true], ["no tries", { tries_left: 0 }, /محاولاتك/, true], ["another group", { own: false, grp: "ب" }, /للمجموعة ب/, true]])
  test(`home: a lecture that is ${name} says so and hides the boxes`, async () => {
    const s = await at("home", "phone", { tweak: db => ses(db, x) }); try { assert.match(await s.page.innerText(".hxu-reg"), re); assert.equal(await s.page.locator(".hxu-reg .codein").count(), 0); assert.equal(await s.page.locator(".hxu-reg [data-qrcard]").count() > 0, card); } finally { await s.close(); }
  });
test("home: with no lecture it says so with the next one, and the attendance card opens", async () => {
  const s = await at("home", "phone", { student: { live: false } }); try { assert.match(await s.page.innerText(".hxu-reg"), /لا توجد محاضرة الآن/); await s.page.locator(".hxu-reg [data-qrcard]").click(); await s.page.waitForSelector("#qrOv:not([hidden])"); } finally { await s.close(); }
});
test("home: today, what is due and unread notices are there, and each opens", async () => {
  const s = await at("home", "desktop"), p = s.page; try {
    assert.match(await p.innerText(".hxu-day"), /تصميمات العمارة/); assert.match(await p.innerText(".hxu-due"), /لوحة الواجهة/); await p.locator(`.hxu-due [data-task="${T1}"]`).first().click(); await p.waitForSelector("#tkOv:not([hidden])"); await p.click("#tkClose"); await p.waitForTimeout(300);
    assert.match(await p.innerText(".hxu-nt"), /بدأت المحاضرة/); await p.locator('.hxu-nt [data-open="notif"]').first().click(); await p.waitForSelector('.sht.on[data-pop="notif"]');
  } finally { await s.close(); }
});
test("home: a warning not yet acknowledged is shown first and can be acknowledged", async () => {
  const s = await at("home", "phone", { tweak: db => { const c = db.student.student_home.courses[1]; c.seen = 0; c.level = 1; c.absences = 2; } }); try { await s.page.locator(".hxu-warn [data-ack]").click(); await s.page.waitForTimeout(300); assert.ok(JSON.stringify(s.calls.rpc).includes("ack")); } finally { await s.close(); }
});

/* ---------- Absence ---------- */
test("absence: every course shows its count, its badge and the missed lectures", async () => {
  const s = await at("abs"), p = s.page; try { const t = await p.innerText("#hxu"); assert.match(t, /تاريخ الأثاث/); assert.match(t, /المحاضرة 2/); assert.match(t, /إنذار/); assert.equal(await p.locator(".hxu-abs").count(), 2);
    assert.ok(await p.evaluate(() => document.querySelector(".hxu-abs").classList.contains("w")), "the course with a warning comes first"); assert.ok(await p.locator("#rfSync").isVisible()); } finally { await s.close(); }
});
/* ---------- Assignments ---------- */
test("assignments: due ones come as cards with a submit button; marked ones sit beside with the mark", async () => {
  const s = await at("tasks", "desktop"), p = s.page; try { assert.equal(await p.locator(".hxu-tk").count(), 2); assert.match(await p.innerText(".hxu-old"), /17/); assert.match(await p.innerText(".hxu-sum"), /2/); await p.locator(`.hxu-tk [data-task="${T1}"]`).first().click(); await p.waitForSelector("#tkOv:not([hidden]) #tkIn"); } finally { await s.close(); }
});
test("assignments: a file sent back is red with the reason, and a missed one opens the petition form", async () => {
  const s = await at("tasks", "phone", { tweak: db => { const t = db.student.student_tasks.tasks; t[0].mine = { fix: true, fix_reason: "الصورة غير واضحة", submitted_at: new Date().toISOString(), url: "x", kind: "link" }; t[1].due_at = new Date(Date.now() - 864e5).toISOString(); t[1].late = "refuse"; } }), p = s.page; try {
    assert.match(await p.innerText(".hxu-tk.bad"), /الصورة غير واضحة/); await p.locator(`[data-pt="${T2}"]`).click(); await p.waitForSelector("#tkOv:not([hidden]) #ptForm"); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("assignments: requests already sent are listed with their answer", async () => {
  const s = await at("tasks", "phone", { tweak: db => { db.student.student_petitions = [{ id: "p", task_id: T2, kind: "sick", note: "", status: "pending", created_at: new Date().toISOString() }]; } }); try { await s.page.waitForSelector(".hxu-rq"); assert.match(await s.page.innerText(".hxu-rq"), /نموذج الإضاءة[\s\S]*قيد المراجعة/); } finally { await s.close(); }
});
/* ---------- Marks ---------- */
test("marks: each course shows its marks, and an appeal opens its form", async () => {
  const s = await at("grades", "phone", { tweak: db => { db.student.student_appeal_windows = { [db.student.student_tasks.tasks[2].id]: { open: true, mode: "open" } }; } }), p = s.page; try { await p.waitForSelector("[data-ap]"); assert.match(await p.innerText(".hxu-gr"), /17/); await p.locator("[data-ap]").first().click(); await p.waitForSelector("#tkOv:not([hidden]) [id^=ap]"); assert.equal(await p.locator("#apOpen").count(), 0); } finally { await s.close(); }
});
test("marks: no appeal button when its door is closed", async () => {
  const s = await at("grades", "phone", { tweak: db => { db.student.student_appeal_windows = { [db.student.student_tasks.tasks[2].id]: { open: false, mode: "closed" } }; } }); try { await s.page.waitForTimeout(400); assert.equal(await s.page.locator("[data-ap]").count(), 0); } finally { await s.close(); }
});
/* ---------- Timetable ---------- */
test("timetable: the whole week, one day, and the lecture running now with its scan button", async () => {
  const s = await at("tt", "phone"), p = s.page; try { assert.equal(await p.locator(".hxu-wd").count(), 2); assert.ok(await p.locator(".hxu-hero [data-qrscan]:visible").count()); const d = p.locator(".hxu-days [data-twd]"); assert.equal(await d.count(), 3); await d.nth(1).click(); await p.waitForTimeout(200); assert.equal(await p.locator(".hxu-wd").count(), 1); await d.nth(0).click(); await p.waitForTimeout(200); assert.equal(await p.locator(".hxu-wd").count(), 2); } finally { await s.close(); }
});
test("nothing published or no course: each tab says what to do", async () => {
  const s = await at("home", "phone", { tweak: db => { db.student.student_home.courses = []; db.student.student_tasks.tasks = []; db.student.student_timetable = []; } }), p = s.page; try { for (const k of ["abs", "tasks", "tt"]) { await go(p, k); assert.ok((await p.innerText("#hxu")).length > 20, k); } assert.deepEqual(s.errors, []); } finally { await s.close(); }
});
test("the old look keeps its own student screens", async () => {
  const s = await open(env, "index.html", { viewport: SIZES.phone, loggedIn: false, student: true }); try { await studentReady(s.page); assert.equal(await s.page.locator("#hxu").count(), 0); assert.ok(await s.page.locator(".now").count()); } finally { await s.close(); }
});

/* ---------- Every size, language and control ---------- */
const TABS = ["home", "abs", "tasks", "grades", "tt"], FITS = { small: { width: 320, height: 640 }, ...SIZES, wide: { width: 844, height: 390 }, tabletWide: { width: 1194, height: 834 } };
for (const [size, vp] of Object.entries(FITS)) test(`${size}: nothing is cut, small or off the screen, in both languages`, async () => {
  for (const en of [false, true]) { const s = await at("home", vp, { en, student: { longNames: true } }); try { for (const tab of TABS) { if (tab !== "home") await go(s.page, tab);
    const bad = await s.page.evaluate(desk => { const o = [], M = document.querySelector("#hxu"), W = innerWidth; if (document.documentElement.scrollWidth > W) o.push("page scrolls sideways");
      M.querySelectorAll("button,input").forEach(b => { const r = b.getBoundingClientRect(); if (!b.checkVisibility() || !r.width) return; if (!b.closest(".hxu-days") && (r.left < -1 || r.right > W + 1)) o.push("off: " + b.textContent.trim().slice(0, 20)); if (r.height < (desk ? 36 : 44) - .5) o.push(`low ${Math.round(r.height)}: ` + b.className + " " + b.textContent.trim().slice(0, 20)); if (b.scrollWidth > b.clientWidth + 1) o.push("cut: " + b.textContent.trim().slice(0, 30)); });
      M.querySelectorAll("*").forEach(e => { if (e.children.length || !e.textContent.trim() || !e.checkVisibility()) return; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 11) o.push(`tiny ${f}: ` + e.textContent.trim().slice(0, 20)); });
      M.querySelectorAll("section,article").forEach(e => { const r = e.getBoundingClientRect(); if (r.right > W + 1 || r.left < -1) o.push("wide box " + e.className); }); return [...new Set(o)].slice(0, 12); }, vp.width >= 1024); assert.deepEqual(bad, [], tab + (en ? " en" : ""));
    if (en) { const ar = await s.page.evaluate(() => { const w = document.createTreeWalker(document.querySelector("#hxu"), 4), o = []; while (w.nextNode()) { const n = w.currentNode; if (/[\u0621-\u064A]/.test(n.data) && !n.parentElement.closest("[data-keep]") && n.parentElement.checkVisibility()) o.push(n.data.trim().slice(0, 40)); } return [...new Set(o)]; }); assert.deepEqual(ar, [], tab + " left in Arabic"); }
  } assert.deepEqual(s.errors, []); } finally { await s.close(); } }
});
for (const size of ["phone", "desktop"]) for (const tab of TABS) test(`${tab} · ${size}: every control answers`, async () => {
  const s = await at(tab, size); try { const r = await pressAll(s.page, { screen: async () => { await s.page.reload(); await studentReady(s.page); await go(s.page, tab); }, within: "#hxu", calls: s.calls.rpc, errors: s.errors }); assert.deepEqual([r.dead, r.covered, r.errors], [[], [], []]); assert.ok(r.pressed > 1); } finally { await s.close(); }
});
// Merged from the live site: a first load of the assignments that fails says so and can be tried again, never an endless wait.
for (const tab of ["home", "tasks", "grades"]) test(`failed first load on «${tab}»: says so, and trying again brings the data`, async () => {
  const s = await open(env, "index.html?ui=new", { viewport: { width: 390, height: 844 }, student: true, }), p = s.page;
  try {
    let bad = true; await p.route(/rpc\/student_tasks/, r => bad ? r.fulfill({ status: 500, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*" }, body: JSON.stringify({ code: "57014", message: "statement timeout" }) }) : r.fallback());
    await p.reload(); await p.waitForSelector("[data-stab]", { state: "attached" }); if (tab !== "home") { await p.evaluate(() => document.querySelector('[data-stab="tasks"]').click()); if (tab === "grades") await p.locator('.hxu-seg [data-stab="grades"]').click(); }
    const b = p.locator("#hdMain [data-tkretry]:visible").first(); await b.waitFor({ timeout: 6000 }); assert.match(await p.innerText("#hdMain"), /تعذّر تحميل التكليفات/); assert.ok((await b.boundingBox()).height >= 44);
    bad = false; await b.click(); await p.waitForFunction(() => !document.querySelector("#hdMain [data-tkretry]"), null, { timeout: 6000 }); assert.match(await p.innerText("#hdMain"), /بحث الخامات|لوحة الواجهة/);
  } finally { await s.close(); }
});
