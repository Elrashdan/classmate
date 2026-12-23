// Appeals and petitions of every course in one screen, the evidence window, and announcing or changing an assignment.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, mock } = require("./support/harness");
const { pressAll } = require("./support/press");
const { T3, C2 } = mock;

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const SIZES = { phone: { width: 390, height: 844 }, tablet: { width: 834, height: 1194 }, desktop: { width: 1440, height: 900 } };
const go = (p, k) => p.evaluate(k => { const b = document.createElement("a"); b.dataset.sgo = k; document.querySelector(".app").append(b); b.click(); b.remove(); }, k);
async function reqs(viewport, o = {}) { const s = await open(env, "staff.html?ui=new", { viewport, requests: true, ...o }); await staffReady(s.page); await go(s.page, "requests"); await s.page.waitForSelector(".hxr-card, .hxr .nu-emp b"); return s; }
const sent = (s, n) => s.calls.rpc.filter(x => x.name === n).map(x => x.args);
const card = (s, id) => s.page.locator(`.hxr-card[data-r="${id}"]`), tab = (s, k) => s.page.locator(`.hxr [data-tab="${k}"]`);

for (const [size, vp] of Object.entries(SIZES)) test(`${size}: requests of all courses are listed, oldest first, and each tab counts its own`, async () => {
  const s = await reqs(vp);
  try {
    assert.match(await tab(s, "ap").innerText(), /2/); assert.match(await tab(s, "pt").innerText(), /2/);
    assert.deepEqual(await s.page.locator(".hxr-card").evaluateAll(l => l.map(e => e.dataset.r)), ["a1", "a2"]); assert.match(await card(s, "a1").innerText(), /14 \/ 20/);
    await tab(s, "pt").click(); assert.deepEqual(await s.page.locator(".hxr-card").evaluateAll(l => l.map(e => e.dataset.r)), ["p2", "p1"]); assert.match(await card(s, "p2").innerText(), /تاريخ الأثاث/); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("accept needs a grade from 0 to the maximum, and is sent once", async () => {
  const s = await reqs(SIZES.phone);
  try {
    await card(s, "a1").locator("[data-ok]").click(); const d = s.page.locator(".nu-dlg"); assert.equal(await d.locator("[data-grade]").inputValue(), "14");
    await d.locator("[data-grade]").fill("101"); await d.locator("footer .pri").click(); assert.match(await d.locator(".nu-err").innerText(), /من 0 إلى 20/); assert.equal(sent(s, "appeal_decide").length, 0);
    await d.locator("[data-grade]").fill("١٧"); await d.locator("[data-step='1']").click(); await d.locator("footer .pri").click(); await s.page.waitForFunction(() => !document.querySelector(".nu-dlg"));
    assert.deepEqual(sent(s, "appeal_decide"), [{ aid: "a1", p_accept: true, p_grade: 18, p_reply: "" }]);
    assert.equal(await card(s, "a1").count(), 0); assert.match(await tab(s, "ap").innerText(), /1/); assert.match(await s.page.locator(".hxr-said").innerText(), /18/);
  } finally { await s.close(); }
});
test("reject needs a reason, which reaches the student", async () => {
  const s = await reqs(SIZES.phone);
  try {
    await card(s, "a1").locator(".hm-mn summary").click(); await card(s, "a1").locator("[data-no]").click(); const d = s.page.locator(".nu-dlg"); await d.locator("footer .dng").click(); assert.match(await d.locator(".nu-err").innerText(), /سبب الرفض/); assert.equal(sent(s, "appeal_decide").length, 0);
    await d.locator("textarea").fill("الدرجة صحيحة"); await d.locator("footer .dng").click(); await s.page.waitForFunction(() => !document.querySelector(".nu-dlg"));
    assert.deepEqual(sent(s, "appeal_decide"), [{ aid: "a1", p_accept: false, p_grade: null, p_reply: "الدرجة صحيحة" }]);
  } finally { await s.close(); }
});
test("a petition is accepted until the chosen day, and one that ran out can get more time", async () => {
  const s = await reqs(SIZES.phone);
  try {
    await tab(s, "pt").click(); await card(s, "p1").locator("[data-ok]").click(); await s.page.locator('.nu-dlg [data-days="2"]').click(); await s.page.locator(".nu-dlg footer .pri").click(); await s.page.waitForFunction(() => !document.querySelector(".nu-dlg"));
    const a = sent(s, "petition_decide")[0], u = new Date(a.p_until), w = new Date(); w.setDate(w.getDate() + 2); assert.equal(a.pid, "p1"); assert.equal(a.p_accept, true); assert.equal(u.toDateString(), w.toDateString()); assert.equal(u.getHours(), 23);
    assert.equal(await card(s, "p2").locator("[data-no]").count(), 0); await card(s, "p2").locator("[data-ok]").click(); await s.page.locator(".nu-dlg footer .pri").click(); await s.page.waitForFunction(() => !document.querySelector(".nu-dlg")); assert.equal(sent(s, "petition_decide")[1].pid, "p2");
    await s.page.waitForSelector(".hxr .nu-emp");
  } finally { await s.close(); }
});
test("a decision that fails keeps what was typed; one a colleague already took refreshes the list", async () => {
  const s = await reqs(SIZES.phone, { failRpc: ["appeal_decide"] });
  try {
    await card(s, "a1").locator("[data-ok]").click(); await s.page.locator(".nu-dlg [data-grade]").fill("19"); await s.page.locator(".nu-dlg footer .pri").click(); await s.page.waitForSelector(".nu-dlg .nu-err:not([hidden])"); assert.equal(await s.page.locator(".nu-dlg [data-grade]").inputValue(), "19"); assert.equal(await card(s, "a1").count(), 1);
    s.calls.failRpc.clear(); s.calls.decided = true; await s.page.locator(".nu-dlg footer .pri").click(); await s.page.waitForFunction(() => !document.querySelector('.hxr-card[data-r="a1"]'));
  } finally { await s.close(); }
});
for (const size of ["phone", "desktop"]) test(`${size}: the attachment opens beside the decision, zooms, and shows earlier work with a way back`, async () => {
  const s = await reqs(SIZES[size]);
  try {
    await s.page.route(/drive\.google\.com/, r => r.fulfill({ contentType: "image/svg+xml", body: '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="#c96"/></svg>' }));
    await card(s, "a1").locator("[data-see]").click(); const e = s.page.locator(".hxr-ev"); await e.locator("img[data-shot]").waitFor(); const w = () => e.locator("img[data-shot]").evaluate(i => i.getBoundingClientRect().width), w0 = await w(); await e.locator('[data-z="1"]').click(); assert.ok(await w() > w0 * 1.3);
    await e.locator("[data-grade]").fill("17"); await e.locator("[data-prev]").click(); await e.locator("[data-w]").first().waitFor(); assert.match(await e.innerText(), /بحث الخامات/); assert.ok(!/مشروع الواجهة/.test(await e.locator(".hxr-ws").innerText()));
    await e.locator("[data-back]").first().click(); assert.equal(await e.locator("[data-grade]").inputValue(), "17");
    await e.locator("[data-yes]").click(); assert.equal(sent(s, "appeal_decide").length, 0); await e.locator("[data-sure]").dblclick(); await s.page.waitForFunction(() => !document.querySelector(".hxr-ev")); assert.equal(sent(s, "appeal_decide").length, 1); assert.equal(sent(s, "appeal_decide")[0].p_grade, 17); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("earlier decisions stay readable", async () => {
  const s = await reqs(SIZES.phone);
  try { await tab(s, "pt").click(); await s.page.locator(".hxr-old summary").click(); await s.page.locator(".hxr-old").getByText("الشهادة غير واضحة").waitFor(); await s.page.waitForFunction(() => /غير واضحة/.test(document.querySelector(".hxr-old").innerText)); assert.match(await s.page.locator(".hxr-old").innerText(), /الشهادة غير واضحة/); } finally { await s.close(); }
});
test("a course that cannot load is named, and the rest still shows", async () => {
  const s = await open(env, "staff.html?ui=new", { viewport: SIZES.phone, requests: true }); await staffReady(s.page);
  try {
    let bad = true; await s.page.route(/rpc\/course_appeals/, r => bad && r.request().postData().includes(C2) ? r.fulfill({ status: 503, contentType: "application/json", body: '{"message":"down"}' }) : r.fallback());
    await go(s.page, "requests"); await s.page.waitForSelector(".hxr-card"); assert.match(await s.page.locator(".hxr-miss").innerText(), /تاريخ الأثاث/); bad = false; await s.page.locator(".hxr-miss button").click(); await s.page.waitForFunction(() => !document.querySelector(".hxr-miss"));
  } finally { await s.close(); }
});
for (const [size, viewport] of Object.entries(SIZES)) test(`${size}: every control of the requests answers`, async () => {
  const s = await open(env, "staff.html?ui=new", { viewport, requests: true });
  try {
    const screen = async p => { await p.goto(env.srv.url + "/staff.html?ui=new"); await staffReady(p); await go(p, "requests"); await p.waitForSelector(".hxr-card"); await p.waitForTimeout(250); };
    const r = await pressAll(s.page, { screen, within: ".hxr", calls: s.calls.rpc, errors: s.errors }); assert.deepEqual([r.dead, r.covered, r.errors, r.noisy], [[], [], [], false]); assert.ok(r.pressed > 6);
    const see = async p => { await screen(p); await p.locator('.hxr-card[data-r="a2"] [data-see]').click(); await p.waitForSelector(".hxr-ev [data-yes]"); await p.waitForTimeout(250); };
    const q = await pressAll(s.page, { screen: see, within: ".hxr-ev", calls: s.calls.rpc, errors: s.errors }); assert.deepEqual([q.dead, q.covered, q.errors, q.noisy], [[], [], [], false]);
  } finally { await s.close(); }
});
// المترجم يضع dir=auto على ما لا يجد له ترجمة، فلا يُستثنى إلا ما وسمته الشاشة نفسها بأنه كلام الناس
test("English: no Arabic app words outside names and what people wrote", async () => {
  const s = await reqs(SIZES.phone, { init: () => localStorage.setItem("cm_lang", "en") });
  const clean = async sel => { await s.page.waitForSelector(sel); await s.page.waitForTimeout(150); assert.deepEqual(await s.page.evaluate(sel => { const c = document.querySelector(sel).cloneNode(true); c.querySelectorAll("[data-keep],[data-no-i18n]").forEach(e => e.remove()); const at = [...c.querySelectorAll("*")].flatMap(e => ["placeholder", "aria-label", "alt"].map(a => e.getAttribute(a) || "")); return [...c.innerText.split("\n"), ...at].filter(x => /[\u0600-\u06FF]/.test(x)); }, sel), [], sel); };
  const x = () => s.page.locator(".nu-dlg [data-x], .hxr-ev [data-x]").last().click();
  try {
    await clean(".hxr"); await card(s, "a1").locator("[data-ok]").click(); await clean(".nu-dlg"); await x(); await card(s, "a1").locator(".hm-mn summary").click(); await card(s, "a1").locator("[data-no]").click(); await clean(".nu-dlg"); await x();
    await card(s, "a1").locator("[data-see]").click(); await clean(".hxr-ev"); await s.page.locator("[data-yes]").click(); await clean(".hxr-ev"); await s.page.locator("[data-nosure]").click(); await s.page.locator("[data-prev]").click(); await s.page.waitForSelector("[data-w]"); await clean(".hxr-ev"); await x();
    await s.page.locator('.hxr [data-tab="pt"]').click(); await clean(".hxr"); await card(s, "p1").locator("[data-ok]").click(); await clean(".nu-dlg"); await x(); await card(s, "p1").locator("[data-see]").click(); await clean(".hxr-ev");
  } finally { await s.close(); }
});
test("English: announcing, extending and deleting read in English", async () => {
  const s = await pane({ init: () => localStorage.setItem("cm_lang", "en") });
  const clean = async sel => { await s.page.waitForSelector(sel); await s.page.waitForTimeout(150); assert.deepEqual(await s.page.evaluate(sel => { const c = document.querySelector(sel).cloneNode(true); c.querySelectorAll("[data-keep],[data-no-i18n]").forEach(e => e.remove()); return c.innerText.split("\n").filter(x => /[\u0600-\u06FF]/.test(x)); }, sel), [], sel); };
  try {
    await s.page.locator(".hxt-pane .hxt-mn summary").click(); await clean(".hxt-mn"); await s.page.keyboard.press("Escape"); await s.page.waitForTimeout(400);
    await rel(s.page); await clean(".nu-dlg"); await s.page.locator(".nu-dlg [data-x]").click();
    for (const k of ["time", "del"]) { await s.page.locator(".hxt-pane .hxt-mn summary").click(); await s.page.locator(`[data-m="${k}"]`).click(); await clean(".nu-dlg"); await s.page.locator(".nu-dlg [data-x]").click(); await s.page.waitForFunction(() => !document.querySelector(".nu-dlg")); }
  } finally { await s.close(); }
});

/* ---------- الإعلان وقائمة التكليف ---------- */
const rel = async p => { const b = p.locator(".hxt-pane [data-rel]:visible"); if (!await b.count()) await p.locator(".hxt-pane .hxt-mn summary").click(); await b.first().click(); };
async function pane(o = {}, vp = SIZES.desktop) { const s = await open(env, "staff.html?ui=new", { viewport: vp, requests: true, ...o }); await staffReady(s.page); await s.page.locator('.nu-list [data-sgo="tasks"]').click(); await s.page.locator(".hxt-row", { hasText: "بحث الخامات" }).click(); return s; }
test("announce asks, then shows the new state", async () => {
  const s = await pane();
  try {
    await rel(s.page); const d = s.page.locator(".nu-dlg"); assert.match(await d.innerText(), /12/); assert.match(await d.innerText(), /بلا درجة/); assert.equal(sent(s, "set_task_released").length, 0);
    assert.equal(await d.locator('[data-ap="5"]').getAttribute("aria-pressed"), "true"); await d.locator("[data-go]").click(); await s.page.waitForFunction(() => !document.querySelector(".nu-dlg"));
    assert.deepEqual(sent(s, "set_task_released"), [{ tid: T3, p_released: true }]); const a = sent(s, "set_task_appeals")[0]; assert.equal(a.p_mode, "window"); const w = new Date(); w.setDate(w.getDate() + 5); assert.equal(new Date(a.p_until).toDateString(), w.toDateString());
    assert.match(await s.page.locator(".hxt-row", { hasText: "بحث الخامات" }).innerText(), /أُعلنت الدرجات/);
  } finally { await s.close(); }
});
test("phone: the assignment page announces with a swipe, and keeps no end date when asked", async () => {
  const s = await pane({}, SIZES.phone);
  try {
    await s.page.waitForSelector("#tkVoice", { state: "attached" }); await s.page.evaluate(() => document.getElementById("tkRel").click()); await s.page.locator('.nu-dlg [data-ap="0"]').click(); await s.page.locator(".nu-dlg .nu-sw button").press("Enter"); await s.page.waitForFunction(() => !document.querySelector(".nu-dlg"));
    assert.equal(sent(s, "set_task_released").length, 1); assert.equal(sent(s, "set_task_appeals").length, 0);
  } finally { await s.close(); }
});
test("assignment menu: more time, edit, full sheet, and delete that asks for the name when work exists", async () => {
  const s = await pane();
  try {
    const menu = async k => { await s.page.locator(".hxt-pane .hxt-mn summary").click(); await s.page.locator(`.hxt-mn [data-m="${k}"]`).click(); }, { title: name, due_at } = s.db.tasks.find(t => t.id === T3), due = +new Date(due_at);
    await menu("time"); await s.page.locator(".nu-dlg footer .pri").click(); await s.page.waitForFunction(() => !document.querySelector(".nu-dlg")); const u = sent(s, "update_task")[0]; assert.equal(u.tid, T3); assert.ok(Math.abs(+new Date(u.p_due) - Math.max(due, Date.now()) - 48 * 36e5) < 6e4); assert.equal(u.p_title, name);
    await menu("edit"); await s.page.waitForSelector(".hxf:not([data-wait])"); assert.equal(await s.page.locator(".hxf [data-k=title]").inputValue(), name); await s.page.keyboard.press("Escape"); await s.page.waitForFunction(() => !document.querySelector(".hxf"));
    await menu("del"); const d = s.page.locator(".nu-dlg"); await d.locator("footer .dng").click({ delay: 950 }); assert.match(await d.locator(".nu-err").innerText(), /اسم التكليف/); assert.equal(sent(s, "delete_task").length, 0); await d.locator("input").fill(name); await d.locator("footer .dng").click({ delay: 950 }); await s.page.waitForFunction(() => !document.querySelector(".nu-dlg"));
    assert.deepEqual(sent(s, "delete_task"), [{ tid: T3, p_confirm: name }]); assert.equal(await s.page.locator(".hxt-row", { hasText: "بحث الخامات" }).count(), 0);
  } finally { await s.close(); }
});
test("announcing waits for unsaved grades", async () => {
  const s = await pane();
  try { await s.page.locator('.hxt-g[data-code="122400103"]').fill("12"); await rel(s.page); assert.match(await s.page.locator(".nu-dlg").innerText(), /لم تحفظها/); } finally { await s.close(); }
});
test("editing from the menu saves and stays on the list with the new title", async () => {
  const s = await pane();
  try {
    await s.page.locator(".hxt-pane .hxt-mn summary").click(); await s.page.locator('[data-m="edit"]').click(); await s.page.locator(".hxf [data-k=title]").fill("عنوان جديد للبحث"); await s.page.locator(".hxf button", { hasText: "في البيت" }).click(); await s.page.locator(".hxf [data-save]").click();
    await s.page.locator(".hxt-row", { hasText: "عنوان جديد للبحث" }).waitFor(); assert.equal(sent(s, "update_task").length, 1); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
for (const vp of ["phone", "desktop"]) test(`${vp}: a notice about an appeal opens that very appeal`, async () => {
  const s = await open(env, "staff.html?ui=new", { viewport: SIZES[vp], requests: true, feed: true });
  try {
    await staffReady(s.page); s.db.feed.mine = [{ kind: "appeal", course_id: s.db.tasks.find(t => t.id === T3).course_id, course: "م", ref: T3, codes: ["122400101"], name: "سلمى خالد حسن", title: "بحث الخامات", n: 1, at: new Date().toISOString() }];
    await s.page.locator("#bellBtn").click(); await s.page.locator("#bellRef").click(); await s.page.locator("[data-blgo]").first().click();
    await s.page.waitForSelector(".hxr-ev [data-yes]"); assert.match(await s.page.locator(".hxr-ev h1").innerText(), /سلمى/);
  } finally { await s.close(); }
});
