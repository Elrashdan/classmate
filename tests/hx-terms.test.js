// New look: a merged assignment keeps each group's own date and attendance rule, everywhere it is shown or changed.
const test = require("node:test"), assert = require("node:assert/strict");
const { boot, open, staffReady, goTask } = require("./support/harness");
let env; test.before(async () => { env = await boot(); }); test.after(async () => { await env.close(); });
const A = "55555555-5555-4555-8555-555555555551", B = "55555555-5555-4555-8555-555555555552", H = 36e5, DAY = 24 * H;
const iso = d => new Date(Date.now() + d).toISOString(), end = d => { const x = new Date(Date.now() + d); x.setHours(23, 59, 0, 0); return x.toISOString(); };
const SIZES = { small: { width: 320, height: 640 }, phone: { width: 411, height: 771 }, desktop: { width: 1169, height: 760 } };
// kind: "submit" merged and uploaded from the app · "manual" merged and marked by hand · "two" not merged yet
async function start(kind, vp, o = {}) {
  const s = await open(env, "staff.html?ui=new", { viewport: SIZES[vp], init: o.init, tweak: db => {
    const base = { ...db.tasks[0], at_home: false, present_day: null, late: "accept", absent_rule: "flag", max_grade: 100, released: false }, b0 = db.submissions[0], one = g => db.enrollments.find(e => e.grp === g).student_code;
    const m = kind === "two" ? "manual" : kind, ga = { mode: m, due_at: m === "manual" ? end(-9 * DAY) : iso(-5 * DAY), late: "accept", at_home: m !== "manual", present_day: null, absent_rule: m === "manual" ? "refuse" : "flag" }, gb = { ...ga, due_at: m === "manual" ? end(-2 * DAY) : iso(3 * DAY), absent_rule: "flag" };
    if (kind === "two") { db.tasks = [{ ...base, ...ga, id: A, title: "المشروع الثاني : الهيكل العظمي جروب أ", grp: "أ" }, { ...base, ...gb, id: B, title: "المشروع الثاني : هيكل عظمي جروب ب", grp: "ب" }]; db.submissions = []; return; }
    db.tasks = [{ ...base, ...ga, due_at: gb.due_at, id: A, title: "المشروع الثاني : الهيكل العظمي", grp: null, terms: { groups: { "أ": ga, "ب": gb }, who: {} } }];
    const sub = c => ({ ...b0, task_id: A, student_code: c, kind: "drive", file_id: "drive-file-000001", file_name: "عمل.jpg", mime: "image/jpeg", url: "https://drive.google.com/file/d/x/view", submitted_at: iso(-3 * DAY), file_modified: iso(-3 * DAY - H), late: false, grade: null });
    db.submissions = m === "submit" ? [sub(one("أ")), sub(one("ب"))] : [];
  } });
  s.one = g => s.db.enrollments.find(e => e.grp === g).student_code;
  if (vp !== "desktop") await s.page.addStyleTag({ content: "html{-webkit-text-size-adjust:130%;text-size-adjust:130%}" });
  await staffReady(s.page); return s;
}
const wide = p => p.evaluate(() => [...document.querySelectorAll(".nu-dlg[open],.nu-dlg[open] *,.nu-page,.nu-page *,.hxg-gt,.hxg-gt *,.hxg-row *")].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 1 && !/^(SELECT|INPUT|SVG|PATH|TEXTAREA)$/i.test(e.tagName) && getComputedStyle(e).display !== "inline" && !/auto|scroll|hidden|clip/.test(getComputedStyle(e).overflowX)).map(e => String(e.className || e.tagName)));
const side = p => p.evaluate(() => [document.scrollingElement, ...document.querySelectorAll("main,.screen,.hxg-task")].filter(e => { const l = e.scrollLeft; e.scrollLeft = -50; const m = e.scrollLeft !== l; e.scrollLeft = l; return m; }).length);
const shot = async (p, n) => { if (process.env.SHOTS) { await p.waitForTimeout(450); await p.screenshot({ path: `${process.env.SHOTS}/t-${n}.png` }); } };
const edit = async p => { await p.evaluate(() => document.querySelector("#tkEdit").click()); await p.waitForSelector(".hxf [data-tg]"); };

for (const vp of Object.keys(SIZES)) test(`${vp}: the merge window, the page and the form show both groups' dates`, async () => {
  let s = await start("two", vp), p = s.page;
  try {
    await goTask(p, A); await p.locator("details.dd:has(#tkMerge)>summary").click(); await p.locator("#tkMerge").click(); await p.waitForSelector(".nu-dlg[open] .hxt-mg");
    const txt = await p.locator(".nu-dlg[open] .hxt-mg").innerText(); assert.match(txt, /يبقى لكل مجموعة موعدها/); assert.match(txt, /مجموعة أ: الاستلام/); assert.match(txt, /مجموعة ب: الاستلام/);
    await p.locator(".nu-dlg[open] .hxt-mg ul").scrollIntoViewIfNeeded(); assert.deepEqual(await wide(p), []); await shot(p, "merge-" + vp); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
  s = await start("submit", vp); p = s.page;
  try {
    await goTask(p, A); assert.equal(await p.locator(".hxg-gt>div").count(), 2); assert.match(await p.locator(".hxg-gt").innerText(), /مجموعة أ[\s\S]*آخر موعد للرفع[\s\S]*مجموعة ب[\s\S]*آخر موعد للرفع/);
    const row = g => p.locator(`.hxg-row[data-qcode="${s.one(g)}"]`).innerText();
    assert.match(await row("أ"), /متأخر/); assert.doesNotMatch(await row("ب"), /متأخر/); assert.match(await row("ب"), /\d+[:٫]\d+[:٫]\d+[\s\S]*على Drive: /, "exact time and Drive's own time");
    assert.deepEqual(await wide(p), []); assert.equal(await side(p), 0, "no sideways scroll"); await shot(p, "page-" + vp); await p.locator(`.hxg-row[data-qcode="${s.one("أ")}"]`).scrollIntoViewIfNeeded(); await shot(p, "rows-" + vp);
    await edit(p); assert.equal(await p.locator(".hxf [data-tg]").count(), 2); assert.equal(await p.locator(".hxf [data-course]").count(), 0); assert.equal(await p.locator('.hxf [role=switch][data-sw="late"]').count(), 2);
    await p.locator('[data-tg="ب"] [data-place="college"]').click(); assert.equal(await p.locator('[data-tg="أ"] [data-day-pick]').count(), 0, "group أ is not touched");
    assert.deepEqual(await wide(p), []); await p.locator('[data-tg="أ"]').scrollIntoViewIfNeeded(); await shot(p, "form-" + vp); await p.locator('[data-tg="ب"]').scrollIntoViewIfNeeded(); await shot(p, "form2-" + vp); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

test("the form saves what changed for one group only, and asks for a day before refusing the absent", async () => {
  const s = await start("submit", "phone"), p = s.page, was = structuredClone(s.db.tasks[0].terms.groups);
  try {
    await goTask(p, A); await edit(p); const b = p.locator('[data-tg="ب"]');
    await b.locator('[data-place="college"]').click(); await b.locator('[data-sw="refuse"]').click(); await p.locator(".hxf [data-save]").click();
    assert.match(await b.locator('[data-e="day"]').innerText(), /يوم طرح المشروع لمجموعة ب/); assert.equal(await p.locator('[data-tg="أ"] [data-e="day"]:visible').count(), 0); assert.ok(!s.calls.rpc.some(c => c.name === "update_task"));
    await shot(p, "form-err"); await b.locator("[data-day-pick]").click(); await p.waitForSelector(".hxf-dl[open]"); assert.match(await p.locator(".hxf-dl[open]").innerText(), /مجموعة ب/); await shot(p, "pick"); await p.locator('.hxf-dl[open] [data-pre="0"]').click(); await p.locator(".hxf-dl[open] [data-ok]").click(); await p.waitForSelector(".hxf-dl[open]", { state: "detached" });
    await b.locator('[data-sw="late"]').click(); await p.locator(".hxf [data-save]").click(); await p.waitForSelector(".hxf", { state: "detached" });
    const sent = s.calls.rpc.find(c => c.name === "set_task_terms").args, day = new Date(), k = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    const { mode: m1, ...oldA } = was["أ"], { mode: m2, ...oldB } = was["ب"]; assert.deepEqual(sent, { tid: A, p_groups: { "أ": oldA, "ب": { ...oldB, at_home: false, absent_rule: "refuse", present_day: k, late: "close" } } });
    for (const n of ["set_task_place", "set_task_absent_rule", "set_task_present_day"]) assert.ok(!s.calls.rpc.some(c => c.name === n), n); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("saving a new title leaves the groups' dates alone", async () => {
  const s = await start("manual", "desktop"), p = s.page;
  try {
    await goTask(p, A); await shot(p, "manual"); await edit(p); assert.equal(await p.locator('.hxf [data-tg] [data-sw="late"]').count(), 0); assert.equal(await p.locator('[data-tg="أ"] [data-sw="refuse"]').getAttribute("aria-checked"), "true"); await shot(p, "form-manual");
    await p.fill(".hxf [data-k=title]", "اسم آخر"); await p.locator(".hxf [data-save]").click(); await p.waitForSelector(".hxf", { state: "detached" });
    assert.equal(s.calls.rpc.find(c => c.name === "update_task").args.p_title, "اسم آخر"); assert.ok(!s.calls.rpc.some(c => c.name === "set_task_terms")); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("48 more hours go to the chosen group", async () => {
  const s = await start("submit", "phone"), p = s.page, was = structuredClone(s.db.tasks[0].terms.groups);
  try {
    await goTask(p, A); await p.evaluate(() => document.querySelector("#tkExt48").click()); await p.waitForSelector(".hxt-xg"); assert.deepEqual(await wide(p), []); await shot(p, "extend");
    await p.locator('[data-xg="أ"]').uncheck(); await p.locator('[data-xg="ب"]').uncheck(); await p.locator(".nu-dlg[open] .nu-b.pri").click(); assert.match(await p.locator(".nu-dlg[open] .nu-err").innerText(), /مجموعة واحدة/); assert.ok(!s.calls.rpc.some(c => c.name === "set_task_terms"));
    await p.locator('[data-xg="ب"]').check(); await p.locator(".nu-dlg[open] .nu-b.pri").click(); await p.waitForSelector(".hxt-xg", { state: "detached" });
    const g = s.calls.rpc.find(c => c.name === "set_task_terms").args.p_groups; assert.equal(g["أ"].due_at, was["أ"].due_at); assert.equal(Date.parse(g["ب"].due_at) - Date.parse(was["ب"].due_at), 48 * H); assert.ok(!s.calls.rpc.some(c => c.name === "update_task"));
  } finally { await s.close(); }
});
test("all assignments and today: both dates in the list, the nearest one with its group", async () => {
  const s = await start("submit", "phone"), p = s.page;
  try {
    const soon = p.locator('.hxd-r[data-k="soon"]'); await soon.first().waitFor(); assert.match(await soon.first().innerText(), /مجموعة ب/); assert.doesNotMatch(await soon.first().innerText(), /مجموعة أ/);
    await p.locator('[data-sgo="tasks"]:visible').first().click(); const r = p.locator(`.hxt-list [data-row="${A}"]`); await r.waitFor(); assert.equal(await r.locator(".hxt-gd small").count(), 2); assert.deepEqual(await wide(p), []); await shot(p, "list"); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("English is complete for the groups' dates", async () => {
  const s = await start("manual", "desktop", { init: 'localStorage.setItem("cm_lang","en")' }), p = s.page;
  try {
    await goTask(p, A); const t = await p.locator(".hxg-gt").innerText(); assert.match(t, /Group أ/); assert.doesNotMatch(t.replace(/[أب]\n/g, ""), /[\u0621-\u064A]{2}/); await shot(p, "en");
    await edit(p); const f = await p.locator('[data-tg="أ"]').innerText(); assert.doesNotMatch(f, /[\u0621-\u064A]{2}/); await shot(p, "en-form");
  } finally { await s.close(); }
});
