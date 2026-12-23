// The course page in the new look: overview and students (hx/course.js).
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, mock } = require("./support/harness");
const { pressAll } = require("./support/press");
const { CID } = mock;
let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const SIZES = { phone: { width: 390, height: 844 }, tablet: { width: 834, height: 1194 }, desktop: { width: 1440, height: 900 } };
const sent = (s, n) => s.calls.rpc.filter(x => x.name === n).map(x => x.args);
const absent = db => { const a = db.enrollments[0]; db.attendance = db.attendance.filter(r => r.student_code !== a.student_code); db.enrollments[1].grp = null; };
const goTab = (p, t) => p.evaluate(t => { const st = { v: "course", t, sv: t === "students" ? "students" : "courses" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); }, t);
const ROOT = { over: "#hxo", students: "#hxp" };
async function at(tab, size, o = {}) {
  const s = await open(env, "staff.html?ui=new", { viewport: SIZES[size] || size, requests: true, feed: true, ...o, init: o.en ? () => { localStorage.setItem("cm_lang", "en"); localStorage.setItem("cm_course", "11111111-1111-4111-8111-111111111111"); } : () => localStorage.setItem("cm_course", "11111111-1111-4111-8111-111111111111"), tweak: db => { absent(db); if (o.tweak) o.tweak(db); } });
  await staffReady(s.page); await goTab(s.page, tab); await s.page.waitForSelector(ROOT[tab]); await s.page.waitForTimeout(250); return s;
}

/* ---------- Students ---------- */
for (const size of Object.keys(SIZES)) test(`students · ${size}: everyone is listed, a filter counts its own, search finds one`, async () => {
  const s = await at("students", size); try {
    const row = s.page.locator("#hxp .hxp-r"); assert.equal(await row.count(), 12); assert.equal(await s.page.locator("#rosterPanel :is(.rg-h,.rs-row,#rsTbl)").count(), 0, "nothing of the old screen");
    for (const b of await s.page.locator("#hxp .hxs-f button").all()) { await b.click(); assert.equal(await row.count(), +(await b.locator("i").innerText()), await b.innerText()); }
    await s.page.locator("#hxp .hxs-f button").first().click(); await s.page.locator("#hxpQ").fill("سلمى"); assert.equal(await row.count(), 1); assert.match(await row.first().innerText(), /سلمى/); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("students: the table sorts by a column, both ways", async () => {
  const s = await at("students", "desktop"); try { const first = () => s.page.locator("#hxp .hxp-r").first().innerText(); await s.page.locator('#hxp [data-sort="ab"]').click(); assert.match(await first(), /محمد أحمد علي/); await s.page.locator('#hxp [data-sort="ab"]').click(); assert.doesNotMatch(await first(), /محمد أحمد علي/); } finally { await s.close(); }
});
test("students: one is added, a refusal stays in the window with what was typed", async () => {
  const s = await at("students", "phone"); try {
    await s.page.locator("#hxp [data-add]").click(); const d = s.page.locator("dialog[open]"); await d.locator("#hxpC").fill("122400999"); await d.locator("#hxpN").fill("منى سمير فؤاد"); await d.locator('[data-g="ب"]').click();
    s.calls.failRpc.add("add_student"); await d.locator("[data-save]").click(); await d.locator(".nu-err:not([hidden])").waitFor(); assert.equal(await d.locator("#hxpN").inputValue(), "منى سمير فؤاد"); s.calls.failRpc.clear(); s.calls.rpc.length = 0;
    await d.locator("[data-save]").click(); await s.page.waitForTimeout(400); assert.deepEqual(sent(s, "add_student"), [{ cid: CID, p_code: "122400999", p_name: "منى سمير فؤاد", p_grp: "ب", p_pin: "" }]);
  } finally { await s.close(); }
});
test("students: a student's window changes the group, marks a missed lecture and removes after asking", async () => {
  const s = await at("students", "desktop"); try {
    const o = async () => { await s.page.locator("#hxp [data-p]").first().click(); await s.page.waitForSelector("dialog[open] .hxs-pr"); return s.page.locator("dialog[open]"); };
    let d = await o(); await d.getByText("المجموعة", { exact: false }).last().click(); await s.page.locator('dialog[open] [data-g="ب"]').click(); await s.page.waitForTimeout(400); assert.equal(sent(s, "set_group").length, 1); assert.equal(sent(s, "set_group")[0].p_grp, "ب");
    d = await o(); await d.locator("[data-mark]").first().click(); await s.page.locator("dialog[open] [data-r]").first().click(); await s.page.waitForTimeout(400); assert.equal(sent(s, "mark_manual").length, 1);
    d = await o(); await d.getByText("الحساب والإزالة").click(); await s.page.locator("dialog[open] [data-rm]").click(); assert.equal(sent(s, "remove_student").length, 0, "asks first"); await s.page.locator("dialog[open] footer .danger, dialog[open] footer .dan, dialog[open] footer button").last().click(); await s.page.waitForTimeout(400); assert.equal(sent(s, "remove_student").length, 1); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("students: those without a group are split, and the new groups are shown before", async () => {
  const s = await at("students", "phone", { tweak: db => { db.enrollments[2].grp = null; } }); try { await s.page.locator("#hxp [data-split]").click(); const d = s.page.locator("dialog[open]"); assert.match(await d.innerText(), /مجموعة أ/); await d.locator("[data-save]").click(); await s.page.waitForTimeout(400); const c = sent(s, "split_groups"); assert.equal(c.length, 1); assert.deepEqual([c[0].cid, c[0].p_all, c[0].p_names.length], [CID, false, 2]); } finally { await s.close(); }
});
test("students: an empty course says how to begin", async () => {
  const s = await at("students", "phone", { tweak: db => { db.enrollments = []; db.attendance = []; } }); try { assert.match(await s.page.locator("#hxp").innerText(), /ملف إكسل|أضف/); assert.ok(await s.page.locator("#hxp [data-add]").first().isVisible()); } finally { await s.close(); }
});

/* ---------- Overview ---------- */
for (const size of Object.keys(SIZES)) test(`overview · ${size}: the course opens on it, with the lecture button first`, async () => {
  const s = await at("over", size); try {
    const t = await s.page.locator("#hxo").innerText(); assert.match(t, /تصميمات العمارة الداخلية 5/); assert.match(t, /متوسط الحضور/); assert.match(t, /المحاضرة 3[\s\S]*المحاضرة 2/); assert.match(t, /محمد أحمد علي/);
    await s.page.locator("#hxo [data-list]").first().click(); await s.page.waitForSelector("dialog[open]"); await s.page.keyboard.press("Escape"); await s.page.waitForSelector("dialog[open]", { state: "detached" }); await s.page.locator("#hxo [data-start]").first().click(); await s.page.waitForSelector("dialog[open]"); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("overview: a course card opens on it", async () => {
  const s = await at("over", "phone"); try { await s.page.evaluate(() => { const b = document.createElement("a"); b.dataset.sgo = "courses"; document.querySelector(".app").append(b); b.click(); b.remove(); }); await s.page.locator(`.hxs-c[data-c="${CID}"] [data-open]`).first().click(); await s.page.waitForSelector("#hxo"); assert.ok(await s.page.locator("#hxo").isVisible()); } finally { await s.close(); }
});

/* ---------- Every size, language and control ---------- */
const FITS = { small: { width: 320, height: 640 }, ...SIZES, wide: { width: 844, height: 390 }, tabletWide: { width: 1194, height: 834 } };
for (const [size, vp] of Object.entries(FITS)) test(`${size}: nothing is cut, small or off the screen, in both languages`, async () => {
  for (const en of [false, true]) for (const tab of ["over", "students"]) { const s = await at(tab, vp, { en, tweak: db => { db.courses[0].name = "تصميمات العمارة الداخلية والأثاث والمنشآت المؤقتة 5"; } }); try {
    const bad = await s.page.evaluate(({ r, desk }) => { const o = [], M = document.querySelector(r), W = innerWidth; if (document.documentElement.scrollWidth > W) o.push("page scrolls sideways");
      M.querySelectorAll("button,input").forEach(b => { const r = b.getBoundingClientRect(); if (!b.checkVisibility() || !r.width) return; if (!b.closest(".hxs-x,.hxs-f") && (r.left < -1 || r.right > W + 1)) o.push("off: " + b.textContent.trim().slice(0, 20)); if (r.height < (desk ? 36 : 44) - .5) o.push(`low ${Math.round(r.height)}: ` + b.className + " " + b.textContent.trim().slice(0, 20)); if (b.scrollWidth > b.clientWidth + 2 && b.tagName === "BUTTON" && getComputedStyle(b).overflow !== "hidden") o.push("cut: " + b.textContent.trim().slice(0, 24)); });
      M.querySelectorAll("*").forEach(e => { if (e.children.length || !e.textContent.trim() || !e.checkVisibility()) return; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 11) o.push(`tiny ${f}: ` + e.textContent.trim().slice(0, 20)); });
      M.querySelectorAll(".hxs-k,.hxp-r,.hxs-kp,.hxo-hd").forEach(e => { const r = e.getBoundingClientRect(); if (r.right > W + 1 || r.left < -1) o.push("wide box " + e.className); }); return [...new Set(o)].slice(0, 12).map(x => r + " " + x); }, { r: ROOT[tab], desk: vp.width >= 1024 }); assert.deepEqual(bad, []); assert.deepEqual(s.errors, []);
    if (en) { const ar = await s.page.evaluate(r => { const w = document.createTreeWalker(document.querySelector(r), 4), o = []; while (w.nextNode()) { const n = w.currentNode; if (/[\u0621-\u064A]/.test(n.data) && !n.parentElement.closest("[data-keep]") && n.parentElement.checkVisibility()) o.push(n.data.trim().slice(0, 40)); } return [...new Set(o)]; }, ROOT[tab]); assert.deepEqual(ar, [], tab + " left in Arabic"); }
  } finally { await s.close(); } }
});
for (const size of Object.keys(SIZES)) for (const tab of ["over", "students"]) test(`${tab} · ${size}: every control answers`, async () => {
  const s = await at(tab, size); try { const r = await pressAll(s.page, { screen: async () => { await s.page.reload(); await staffReady(s.page); await goTab(s.page, tab); await s.page.waitForSelector(ROOT[tab]); }, within: ROOT[tab], calls: s.calls.rpc, errors: s.errors }); assert.deepEqual([r.dead, r.covered, r.errors], [[], [], []]); assert.ok(r.pressed > 3); } finally { await s.close(); }
});
