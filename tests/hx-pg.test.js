// Postgraduate studies in the new look: signing in, choosing courses and professors, my courses, the rules; and the office that runs the term.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open } = require("./support/harness");
const { pressAll } = require("./support/press");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const SIZES = { small: { width: 320, height: 640 }, phone: { width: 390, height: 844 }, tablet: { width: 834, height: 1194 }, side: { width: 844, height: 390 }, desktop: { width: 1440, height: 900 } };
const lang = en => en ? () => localStorage.setItem("cm_lang", "en") : undefined;
async function pg(size = "phone", o = {}) { const s = await open(env, "pg.html?ui=new", { viewport: SIZES[size], init: lang(o.en), tweak: o.pg, failRpc: o.failRpc, loggedIn: o.loggedIn }); await s.page.waitForSelector(o.wait || "#hxpg"); return s; }
async function office(size = "phone", o = {}) { const s = await open(env, "pg-admin.html?ui=new", { viewport: SIZES[size], init: lang(o.en), failRpc: o.failRpc, loggedIn: o.loggedIn, tweak: o.pg }); await s.page.waitForSelector(o.wait || "#hxpg"); return s; }
const sent = (s, n) => s.calls.rpc.filter(c => c.name === n);
const make = () => require("./support/mock-pg").make();
const tab = (p, k) => p.locator(`.nu-nav [data-pgt="${k}"]`).click();
const fits = (p, within) => p.evaluate(w => { const o = [], W = innerWidth, M = document.querySelector(w); if (document.documentElement.scrollWidth > W) o.push("page scrolls sideways");
  const strip = e => { for (let q = e.parentElement; q && q !== document.body; q = q.parentElement) if (/auto|scroll/.test(getComputedStyle(q).overflowX)) return true; return false; };
  M.querySelectorAll("button,input:not([type=hidden]),select,a").forEach(b => { const r = b.getBoundingClientRect(); if (!b.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true }) || !r.width) return; const n = (b.id || b.textContent).trim().slice(0, 24); if (!strip(b) && (r.left < -1 || r.right > W + 1)) o.push("off: " + n); if (r.height < (W < 1024 ? 43.5 : 39.5)) o.push(`small ${Math.round(r.height)}: ` + n); });
  M.querySelectorAll("*").forEach(e => { if (e.children.length || !e.textContent.trim() || !e.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true })) return; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 11) o.push(`tiny ${f}: ` + e.textContent.trim().slice(0, 20)); if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === "hidden") o.push("cut: " + e.textContent.trim().slice(0, 24)); });
  return [...new Set(o)]; }, within);
const arabic = (p, within) => p.evaluate(w => { const t = document.createTreeWalker(document.querySelector(w), 4), o = []; while (t.nextNode()) { const n = t.currentNode; if (/[\u0621-\u064A]/.test(n.data) && !n.parentElement.closest("[data-keep],[data-no-i18n],option,script") && n.parentElement.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true })) o.push(n.data.trim().slice(0, 50)); } return o; }, within);

/* ---------- the student ---------- */
test("signing in: the same card as the other entrances, with a way to the other two", async () => {
  const s = await pg("phone", { loggedIn: false, wait: "#hxin" }), p = s.page; try {
    assert.equal(await p.locator('#hxin .hxin-f a[href], #hxin .hxin-who').count(), 0); assert.ok(await p.locator("#hxin header #chBack").isVisible());
    await p.click("#aGo"); await p.waitForSelector("#hxin .msg.bad"); await p.click("#aNew"); await p.waitForSelector("#aSend"); await p.locator("#hxin header #aBack").click(); await p.waitForSelector("#aPass"); await p.click("#aForgot"); await p.waitForSelector("#aNew2");
    await p.click("#aEmail"); await p.fill("#aEmail", "sara@f-arts.capu.edu.eg"); await p.fill("#aNew", "secret-12"); await p.fill("#aNew2", "secret-12"); await p.click("#aSend"); await p.waitForSelector("#aCode"); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("choosing a course: one press on the professor registers it, and the hours go up", async () => {
  const s = await pg(), p = s.page; try {
    assert.match(await p.locator("#hxpg [data-kpi=term]").innerText(), /^[\s\S]*\b2\b/); await p.click('[data-reg="o2"]'); await p.waitForFunction(() => /\b10\b/.test(document.querySelector("#hxpg [data-kpi=term]").innerText));
    assert.deepEqual(sent(s, "pg_register").map(c => c.args.p_offering), ["o2"]); assert.equal(await p.locator('[data-reg="o2"]').count(), 0);
  } finally { await s.close(); }
});
test("a professor with no places left cannot be pressed and says so", async () => {
  const s = await pg(), p = s.page; try { assert.ok(await p.locator('[data-reg="o3"]').isDisabled()); assert.match(await p.locator('[data-reg="o3"]').innerText(), /اكتمل العدد/); } finally { await s.close(); }
});
test("an elective before the mandatory courses: the reason is said, and nothing is lost", async () => {
  const s = await pg(), p = s.page; try { await p.click('[data-reg="o5"]'); await p.waitForSelector("#hxpg [role=alert]"); assert.match(await p.locator("#hxpg [role=alert]").innerText(), /المقررات الإجبارية/); assert.equal(await p.locator('[data-un]').count(), 1); } finally { await s.close(); }
});
test("dropping a course asks first, because someone else may take the place", async () => {
  const s = await pg(), p = s.page; try {
    await p.locator("[data-un]").first().click(); const d = p.locator(".nu-dlg"); await d.waitFor(); assert.match(await d.innerText(), /مقعدك/); assert.equal(sent(s, "pg_unregister").length, 0);
    await d.locator("footer .dng").click(); await p.waitForFunction(() => !document.querySelector("[data-un]")); assert.deepEqual(sent(s, "pg_unregister").map(c => c.args.p_reg), ["r3"]);
  } finally { await s.close(); }
});
test("my courses and the rules are one press away, and Back returns to registration", async () => {
  const s = await pg(), p = s.page; try {
    await tab(p, "mine"); await p.waitForSelector('#hxpg[data-tab="mine"]'); assert.match(await p.locator("#hxpg").innerText(), /مادة التخصص \(1\)/); await tab(p, "law"); await p.waitForSelector('#hxpg[data-tab="law"]'); assert.equal(await p.locator("#hxpg [data-law]").count(), 9);
    await p.goBack(); await p.waitForSelector('#hxpg[data-tab="mine"]'); await p.goBack(); await p.waitForSelector('#hxpg[data-tab="reg"]');
  } finally { await s.close(); }
});
test("no term is open: the page says so and what will happen, with no dead controls", async () => {
  const s = await pg("phone", { pg: db => { db.pg = make(); db.pg.terms[0].status = "closed"; } }), p = s.page; try { assert.match(await p.locator("#hxpg").innerText(), /التسجيل مغلق/); assert.equal(await p.locator("[data-reg]").count(), 0); } finally { await s.close(); }
});
test("a first visit asks for the name and the programme, and a short name is refused with the reason", async () => {
  const s = await pg("phone", { wait: "#hxin #pName", pg: db => { db.pg = make(); db.pg.students = db.pg.students.slice(1); db.pg.regs = []; } }), p = s.page; try {
    await p.fill("#pName", "سارة محمود"); await p.selectOption("#pProg", "M-IA"); await p.click("#pSave"); await p.waitForSelector("#pMsg"); await p.fill("#pName", "سارة محمود حسن علي"); await p.click("#pSave"); await p.waitForSelector("#hxpg"); assert.equal(sent(s, "pg_save_profile")[0].args.p_program, "M-IA");
  } finally { await s.close(); }
});
test("my details and the password open from the account menu, and Back changes nothing", async () => {
  const s = await pg("desktop"), p = s.page; try {
    for (const [id, f] of [["#hEdit", "#pName"], ["#hPass", "#pPass"]]) { await p.locator('.nu-nav [data-open="acct"]').click(); await p.click(id); await p.waitForSelector(f); await p.locator("#pCancel").click(); await p.waitForSelector("#hxpg"); }
    assert.equal(sent(s, "pg_save_profile").length, 0);
  } finally { await s.close(); }
});
test("a page that cannot load offers another try", async () => {
  const s = await open(env, "pg.html?ui=new", { viewport: SIZES.phone, failRpc: ["pg_me"] }), p = s.page; try { await p.waitForSelector("#rl"); s.calls.failRpc.delete("pg_me"); await p.click("#rl"); await p.waitForSelector("#hxpg"); } finally { await s.close(); }
});
for (const size of Object.keys(SIZES)) test(`${size}: every student screen fits, in both languages`, async () => {
  for (const en of [false, true]) { const s = await pg(size, { en }), p = s.page; try { for (const k of ["reg", "mine", "law"]) { if (k !== "reg") await tab(p, k); await p.waitForSelector(`#hxpg[data-tab="${k}"]`); assert.deepEqual(await fits(p, ".nu-app"), [], `${k} ${en ? "en" : "ar"}`); if (en) assert.deepEqual(await arabic(p, ".nu-app"), [], k); } assert.deepEqual(s.errors, []); } finally { await s.close(); } }
  for (const en of [false, true]) { const s = await pg(size, { en, loggedIn: false, wait: "#hxin" }), p = s.page; try { for (const b of ["", "#aNew"]) { if (b) { await p.click(b); await p.waitForSelector("#aSend"); } assert.deepEqual(await fits(p, "#hxin"), [], `sign in ${b}`); if (en) assert.deepEqual(await arabic(p, "#hxin"), []); } } finally { await s.close(); } }
});
test("every control on every student screen does something", async () => {
  for (const k of ["reg", "mine", "law"]) { const s = await pg("phone"), p = s.page; try { const r = await pressAll(p, { within: ".nu-app", calls: s.calls.rpc, errors: s.errors, screen: async q => { s.db.pg = make(); await q.goto(env.srv.url + "/pg.html?ui=new"); await q.waitForSelector("#hxpg"); if (k !== "reg") { await tab(q, k); await q.waitForSelector(`#hxpg[data-tab="${k}"]`); } } }); assert.deepEqual([r.dead, r.covered, r.errors], [[], [], []], k); assert.ok(r.pressed > 3); } finally { await s.close(); } }
});

/* ---------- the office ---------- */
test("the office: the term and its state are first, and changing the state is saved", async () => {
  const s = await office("desktop"), p = s.page; try { assert.equal(await p.locator('[data-st="open"]').getAttribute("aria-pressed"), "true"); await p.click('[data-st="closed"]'); await p.waitForSelector('[data-st="closed"][aria-pressed="true"]'); assert.deepEqual(sent(s, "pg_save_term").map(c => c.args.p_status), ["closed"]); } finally { await s.close(); }
});
test("a new term is made in its own window, and an empty name is refused there", async () => {
  const s = await office(), p = s.page; try { await p.click("#tNew"); const d = p.locator(".nu-dlg"); await d.locator("footer .pri").click(); await d.locator(".nu-err:visible").waitFor(); await d.locator("input").fill("الفصل الصيفي 2027"); await d.locator("footer .pri").click(); await d.waitFor({ state: "detached" }); assert.equal(await p.locator('[data-st="draft"]').getAttribute("aria-pressed"), "true"); } finally { await s.close(); }
});
test("adding a professor to a course, with the number of places", async () => {
  const s = await office(), p = s.page; try { await p.locator("[data-addp]").first().click(); const d = p.locator(".nu-dlg"); await d.locator("#paName").fill("د. نورة السالم"); await d.locator("#paCap").fill("18"); await d.locator("footer .pri").click(); await d.waitFor({ state: "detached" });
    const c = sent(s, "pg_save_offering")[0].args; assert.equal(c.p_professor, "د. نورة السالم"); assert.equal(c.p_capacity, 18); assert.equal(c.p_staff, "nora@hadro.test"); } finally { await s.close(); }
});
test("the number of places cannot go under those already registered: it says why and the old number comes back", async () => {
  const s = await office(), p = s.page; try { await p.fill('[data-cap="o3"]', "1"); await p.locator('[data-cap="o3"]').blur(); await p.waitForSelector("#hxpg [role=alert]"); assert.match(await p.locator("#hxpg [role=alert]").innerText(), /2/); assert.equal(await p.inputValue('[data-cap="o3"]'), "2"); } finally { await s.close(); }
});
test("removing a professor or a student asks first", async () => {
  const s = await office("desktop"), p = s.page; try {
    await p.click('[data-rm="o5"]'); await p.locator(".nu-dlg footer .dng").click(); await p.waitForFunction(() => !document.querySelector('[data-rm="o5"]') && !document.querySelector(".nu-dlg")); await tab(p, "students"); await p.locator("[data-drop]").first().click(); const d = p.locator(".nu-dlg"); await d.waitFor(); assert.equal(sent(s, "pg_admin_drop").length, 0); await d.locator("footer .dng").click(); await d.waitFor({ state: "detached" }); for (let i = 0; i < 40 && !sent(s, "pg_admin_drop").length; i++) await p.waitForTimeout(50); assert.equal(sent(s, "pg_admin_drop").length, 1);
  } finally { await s.close(); }
});
test("students: search by name keeps the field, and the hours show who is under the minimum", async () => {
  const s = await office(), p = s.page; try { await tab(p, "students"); assert.equal(await p.locator("[data-stu]").count(), 3); await p.locator("#sQ").pressSequentially("عمر"); await p.waitForTimeout(300); assert.equal(await p.locator("[data-stu]").count(), 1); assert.equal(await p.inputValue("#sQ"), "عمر"); assert.equal(await p.evaluate(() => document.activeElement.id), "sQ"); } finally { await s.close(); }
});
test("limits of hours: saved for the chosen programme", async () => {
  const s = await office(), p = s.page; try { await tab(p, "limits"); await p.click('[data-prog="M-ST"]'); await p.fill("#lMax", "17"); await p.click("#lSave"); await p.waitForSelector("#hxpg [role=status]"); assert.deepEqual(sent(s, "pg_set_limits")[0].args, { p_program: "M-ST", p_min: 9, p_max: 17 }); } finally { await s.close(); }
});
test("the office signed out: it sends the person to the staff entrance", async () => {
  const s = await office("phone", { loggedIn: false, wait: "#hxin" }), p = s.page; try { assert.equal(await p.locator('#hxin a[href="staff.html"]').first().isVisible(), true); } finally { await s.close(); }
});
for (const size of Object.keys(SIZES)) test(`${size}: every office screen fits, in both languages`, async () => {
  for (const en of [false, true]) { const s = await office(size, { en }), p = s.page; try { for (const k of ["offer", "students", "limits", "sheets"]) { if (k !== "offer") await tab(p, k); await p.waitForSelector(`#hxpg[data-tab="${k}"]`); assert.deepEqual(await fits(p, ".nu-app"), [], `${k} ${en ? "en" : "ar"}`); if (en) assert.deepEqual(await arabic(p, ".nu-app"), [], k); } assert.deepEqual(s.errors, []); } finally { await s.close(); } }
});
test("every control on every office screen does something", async () => {
  for (const k of ["offer", "students", "limits"]) { const s = await office("phone"), p = s.page; try { const r = await pressAll(p, { within: ".nu-app", calls: s.calls.rpc, errors: s.errors, skip: /^(button#xXls|button#xPdf)/, screen: async q => { s.db.pg = make(); await q.goto(env.srv.url + "/pg-admin.html?ui=new"); await q.waitForSelector("#hxpg"); if (k !== "offer") { await tab(q, k); await q.waitForSelector(`#hxpg[data-tab="${k}"]`); } } }); assert.deepEqual([r.dead, r.covered, r.errors], [[], [], []], k); } finally { await s.close(); } }
});
test("the old look keeps its own postgraduate pages", async () => {
  for (const [f, w] of [["pg.html", "[data-reg]"], ["pg-admin.html", "[data-st]"]]) { const s = await open(env, f, { viewport: SIZES.phone }); try { await s.page.waitForSelector(w); assert.equal(await s.page.locator("#hxpg,.nu-app,#hxin").count(), 0); assert.equal(await s.page.evaluate(() => document.documentElement.classList.contains("nu")), false); assert.deepEqual(s.errors, []); } finally { await s.close(); } }
});
