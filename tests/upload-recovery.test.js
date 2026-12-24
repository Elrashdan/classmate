// A file that reached the student's Drive but was never recorded in Hadro can be found and recorded,
// and staff see the exact upload time.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, goTask, mock, VIEWPORTS } = require("./support/harness");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });

const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
const CODE = "122400100", H = 36e5, MD5 = "a".repeat(32);
const iso = d => new Date(Date.now() + d).toISOString();
const file = (title, o = {}) => ({ id: "drive-file-000001", name: `${CODE} - طالب تجريبي - ${title}.jpg`, mimeType: "image/jpeg", size: "2048", md5Checksum: MD5, createdTime: "2026-11-08T19:58:07.000Z", modifiedTime: "2026-11-08T19:58:12.000Z", webViewLink: "https://drive.google.com/file/d/drive-file-000001/view", ...o });

// o.due: ms from now · o.drive: files in Drive · o.submit(n): reply of the nth student_submit ("abort" drops the connection)
async function student(o = {}) {
  const ctx = await env.browser.newContext({ viewport: VIEWPORTS[o.vp || "mobile"], locale: "ar-EG" });
  await mock.install(ctx, { loggedIn: false });
  await ctx.addInitScript(([lang, marker, code]) => { localStorage.setItem("cm_token", "t"); localStorage.setItem("cm_stab", "tasks"); localStorage.setItem("cm_lang", lang); if (marker && !sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage.setItem("cm_upl_" + code, JSON.stringify(marker)); } }, [o.lang || "ar", o.marker || null, CODE]);
  const st = { mine: o.mine || null, ext: null, petitions: [], submits: [], sent: [], due: iso(o.due ?? 5 * H) };
  await ctx.route(/\/rpc\/student_(home|tasks|submit|petition|petitions)$/, async r => {
    if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: CORS });
    const send = (b, status = 200) => r.fulfill({ status, contentType: "application/json", headers: CORS, body: JSON.stringify(b) }), name = r.request().url().split("/").pop(), a = JSON.parse(r.request().postData() || "{}");
    if (name === "student_home") return send({ code: CODE, name: "طالب تجريبي", now_ms: Date.now(), courses: [{ id: mock.CID, name: "مادة تجريبية", grp: "أ", label: "", absences: 0, level: 0, seen: 0, held: 0, missed: [], session: null }] });
    if (name === "student_tasks") return send({ now_ms: Date.now(), tasks: [{ id: "t1", course_id: mock.CID, course: "مادة تجريبية", title: "مشروع منزلي", details: "", max: 100, due_at: st.due, late: "close", mode: "submit", grp: null, released: true, parts: null, minus: 0, absent_rule: "flag", at_home: true, ext_until: st.ext, mine: st.mine }] });
    if (name === "student_petitions") return send(st.petitions);
    if (name === "student_petition") { st.sent.push(a); st.petitions = [{ id: "p1", task_id: "t1", kind: "other", note: a.p_note, status: "pending", reply: "", until: null, created_at: iso(0) }]; return send({ id: "p1" }); }
    st.submits.push(a); const rep = o.submit && o.submit(st.submits.length);
    if (rep === "abort") return r.abort("connectionfailed");
    if (rep) return send({ message: rep, code: "P0001" }, 400);
    st.mine = { kind: "drive", url: a.p_url, file_id: a.p_file_id, file_name: a.p_name, size: a.p_size, submitted_at: iso(0), late: false, version: 1, graded: false }; return send({ submitted_at: iso(0), late: false, version: 1 });
  });
  const page = await ctx.newPage(), errors = []; page.setDefaultTimeout(8000); page.on("pageerror", e => errors.push(e.message));
  const load = async () => {
    await page.goto(env.srv.url + "/index.html" + (o.ui || "?ui=old"), { waitUntil: "load" });
    await page.evaluate(files => { window.TR = []; HD.authorize = async () => "tok"; HD.hasToken = () => true; HD.folders = async () => "dir"; HD.shareAnyone = async id => { TR.push("share " + id); }; HD.trash = async id => { TR.push("trash " + id); }; HD.meta = async () => ({}); HD.account = async () => "student@example.com"; HD.findUploads = async () => files; HD.upload = async (f, p, name) => ({ ...files[0], name }); }, o.drive || []);
    await page.waitForFunction(() => performance.now() > 500);
  };
  const task = async () => { if (o.ui) await page.locator('[data-stab="tasks"]').first().evaluate(b => b.click()); if (new Date(st.due) < Date.now() && !st.ext && !o.ui) await page.locator('[data-tkf="missed"]').first().evaluate(b => b.click()); await page.locator('[data-task="t1"],[data-pt="t1"]').first().evaluate(b => b.click()); await page.waitForSelector("#tkTitle"); await page.waitForTimeout(200); };
  await load();
  return { page, st, errors, load, task, marker: () => page.evaluate(c => JSON.parse(localStorage.getItem("cm_upl_" + c) || "{}"), CODE), close: () => ctx.close() };
}
const click = (p, sel) => p.locator(sel).first().evaluate(b => b.click());

test("before the deadline: an earlier upload is found and recorded with its Drive time", async () => {
  const s = await student({ drive: [file("مشروع آخر", { id: "drive-file-000002" }), file("مشروع منزلي")] });
  try {
    await s.task(); await click(s.page, "#rcvFind"); await s.page.waitForSelector("[data-rcv]");
    assert.equal(await s.page.locator("[data-rcv]").count(), 1, "only the file of this assignment");
    assert.match(await s.page.locator(".rcv-f").innerText(), /9:58:07/);
    if (process.env.SHOTS) await s.page.locator(".rcv").screenshot({ path: `${process.env.SHOTS}/student-found.png` });
    await click(s.page, "[data-rcv]"); await s.page.waitForSelector(".tk-sub");
    assert.equal(s.st.submits.length, 1); assert.equal(s.st.submits[0].p_file_id, "drive-file-000001"); assert.equal(s.st.submits[0].p_modified, "2026-11-08T19:58:12.000Z");
    assert.equal(await s.page.locator("#rcvFind").count(), 0); assert.deepEqual(await s.marker(), {}); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

test("a renamed assignment: the student picks from the unrecorded files", async () => {
  const s = await student({ drive: [file("الاسم القديم")] });
  try { await s.task(); await click(s.page, "#rcvFind"); await s.page.waitForSelector("[data-rcv]"); assert.match(await s.page.locator(".rcv").innerText(), /اختر الملف/); } finally { await s.close(); }
});

for (const ui of ["", "?ui=new"]) test("nothing found: says which Google account was searched" + (ui && " · new look"), async () => {
  const s = await student({ ui, due: -48 * H, drive: [] });
  try { await s.task(); await click(s.page, "#rcvFind"); await s.page.waitForSelector("#rcvAcct"); assert.match(await s.page.locator(".rcv").innerText(), /student@example\.com/); assert.deepEqual(s.errors, []); if (process.env.SHOTS) await s.page.locator(".rcv").screenshot({ path: process.env.SHOTS + "/none.png" }); } finally { await s.close(); }
});

test("after the deadline: the file goes to the lecturer, and is recorded by itself once accepted", async () => {
  const s = await student({ due: -48 * H, drive: [file("مشروع منزلي")] });
  try {
    await s.task(); await click(s.page, "#rcvFind"); await s.page.waitForSelector("[data-rcv]"); await click(s.page, "[data-rcv]");
    await s.page.waitForSelector(".ap-st.pending");
    assert.equal(s.st.submits.length, 0); assert.equal(s.st.sent[0].p_kind, "other"); assert.equal(s.st.sent[0].p_file_id, "drive-file-000001"); assert.match(s.st.sent[0].p_note, /9:58:07/);
    assert.equal(await s.page.locator("#rcvFind,[data-rcv]").count(), 0);
    s.st.ext = iso(24 * H); s.st.petitions[0].status = "accepted"; s.st.petitions[0].until = s.st.ext;
    await s.load(); await s.page.waitForFunction(c => localStorage.getItem("cm_upl_" + c) === "{}", CODE, { timeout: 8000 });
    assert.equal(s.st.submits.length, 1); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

test("connection lost while recording: the file is kept and recorded on the next visit", async () => {
  let down = true;
  const s = await student({ drive: [file("مشروع منزلي")], submit: () => down ? "abort" : null });
  try {
    await s.task(); await s.page.setInputFiles("#tkFile", { name: "w.jpg", mimeType: "image/jpeg", buffer: Buffer.from("x") });
    await s.page.waitForSelector("#tkGo:not([disabled])"); await click(s.page, "#tkGo");
    await s.page.waitForSelector('[data-rcv="p"]', { timeout: 15000 });
    assert.ok(!(await s.page.evaluate(() => TR)).some(x => x.startsWith("trash")), "file not deleted");
    down = false; const n = s.st.submits.length; await s.load();
    await s.page.waitForFunction(c => localStorage.getItem("cm_upl_" + c) === "{}", CODE, { timeout: 8000 });
    assert.equal(s.st.submits.length, n + 1);
  } finally { await s.close(); }
});

test("a refused submission still removes the file, and is not retried", async () => {
  const s = await student({ drive: [file("مشروع منزلي")], submit: () => "bad_file" });
  try {
    await s.task(); await s.page.setInputFiles("#tkFile", { name: "w.jpg", mimeType: "image/jpeg", buffer: Buffer.from("x") });
    await s.page.waitForSelector("#tkGo:not([disabled])"); await click(s.page, "#tkGo"); await s.page.waitForSelector("#tkIn .msg.bad");
    assert.ok((await s.page.evaluate(() => TR)).includes("trash drive-file-000001")); assert.deepEqual(await s.marker(), {}); assert.equal(s.st.submits.length, 1);
  } finally { await s.close(); }
});

test("page closed mid-upload: the next visit says so; an answered submission clears it", async () => {
  const s = await student({ marker: { t1: { at: Date.now() - H, name: "w.jpg", note: "" } }, drive: [file("مشروع منزلي")] });
  try {
    await s.task(); assert.match(await s.page.locator(".rcv").innerText(), /لم يكتمل تسجيله/);
    s.st.mine = { kind: "drive", url: "https://drive.google.com/x", file_id: "drive-file-000001", file_name: "w.jpg", submitted_at: iso(0), version: 1 };
    await s.load(); await s.page.waitForFunction(c => localStorage.getItem("cm_upl_" + c) === "{}", CODE, { timeout: 8000 });
    assert.equal(s.st.submits.length, 0);
  } finally { await s.close(); }
});

test("a newer submission is never replaced by an older interrupted upload", async () => {
  const s = await student({ marker: { t1: { at: Date.now() - H, name: "w.jpg", note: "", shared: true, meta: file("قديم") } }, mine: { kind: "link", url: "https://example.com/new", submitted_at: iso(-6e4), version: 2 } });
  try { await s.page.waitForFunction(c => localStorage.getItem("cm_upl_" + c) === "{}", CODE, { timeout: 8000 }); assert.equal(s.st.submits.length, 0); } finally { await s.close(); }
});

test("English: the recovery box is translated", async () => {
  const s = await student({ lang: "en", due: -48 * H, drive: [file("x")] });
  try { await s.task(); await click(s.page, "#rcvFind"); await s.page.waitForSelector("[data-rcv]"); const t = (await s.page.locator(".rcv").innerText()).replace(/122400100.*jpg/, ""); assert.doesNotMatch(t, /[\u0600-\u06ff]/); } finally { await s.close(); }
});

for (const vp of ["mobile", "desktop"]) test(`staff: exact upload time in the list and the request · ${vp}`, async () => {
  const s = await open(env, "staff.html", { viewport: VIEWPORTS[vp] });
  try {
    await staffReady(s.page);
    Object.assign(s.db.submissions[0], { kind: "drive", file_id: "drive-file-000001", file_name: "w.jpg", url: "https://drive.google.com/x", submitted_at: "2026-11-09T10:00:05.000Z", file_modified: "2026-11-08T19:58:12.000Z" });
    const due = s.db.tasks[2].due_at = "2026-11-08T21:59:00.000Z";
    await s.ctx.route(/\/rpc\/course_petitions$/, r => r.request().method() === "OPTIONS" ? r.fulfill({ status: 204, headers: CORS }) : r.fulfill({ status: 200, contentType: "application/json", headers: CORS, body: JSON.stringify([{ id: "p1", task_id: mock.T3, task: "بحث", student_code: "122400104", name: "طالب", grp: "أ", kind: "other", note: "رفعت ملفي", file_id: "drive-file-000001", file_url: "https://drive.google.com/x", file_name: "w.jpg", status: "pending", reply: "", until: null, created_at: iso(-H) }]) }));
    await s.page.reload(); await staffReady(s.page);
    await s.page.evaluate(() => { HD.canCheck = true; HD.meta = async () => ({ createdTime: "2026-11-08T19:58:07.000Z", modifiedTime: "2026-11-08T19:58:12.000Z" }); });
    await goTask(s.page, mock.T3); await s.page.waitForTimeout(400);
    const txt = await s.page.locator("#tkWrap").textContent();
    assert.match(txt, /12:00:05/); assert.match(txt, /9:58:12/);
    assert.ok(await s.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "no sideways scroll");
    if (process.env.SHOTS) await s.page.screenshot({ path: `${process.env.SHOTS}/staff-list-${vp}.png` });
    await s.page.evaluate(() => { const st = { v: "course", t: "tasks" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); });
    await click(s.page, "#tkReqs"); await click(s.page, "[data-qgrp]"); await click(s.page, "[data-qopen]");
    await s.page.waitForFunction(() => /9:58:07/.test((document.querySelector("[data-upg]") || {}).textContent || ""));
    await s.page.waitForTimeout(500);
    assert.match(await s.page.locator(".q-sh").innerText(), /قبل الموعد/); assert.match(await s.page.locator(".q-sh").innerText(), /عرض الملف المرفوع/);
    if (process.env.SHOTS) await s.page.screenshot({ path: `${process.env.SHOTS}/staff-req-${vp}.png` });
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

for (const lang of ["ar", "en"]) test(`new look: the student finds an earlier upload and sends it to the lecturer · ${lang}`, async () => {
  const s = await student({ ui: "?ui=new", lang, due: -48 * H, drive: [file("مشروع منزلي"), file("مشروع منزلي", { id: "drive-file-000003" })] });
  try {
    await s.page.addStyleTag({ content: "html{-webkit-text-size-adjust:130%;text-size-adjust:130%}" }); await s.task(); if (process.env.SHOTS) await s.page.screenshot({ path: `${process.env.SHOTS}/nu-find-${lang}.png` });
    await click(s.page, "#rcvFind"); await s.page.waitForSelector("[data-rcv]"); await s.page.locator(".rcv").scrollIntoViewIfNeeded(); await s.page.waitForTimeout(300);
    assert.deepEqual(await s.page.evaluate(() => [...document.querySelectorAll(".rcv,.rcv *")].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline").map(e => e.className || e.tagName)), []);
    if (process.env.SHOTS) await s.page.screenshot({ path: `${process.env.SHOTS}/nu-rcv-${lang}.png` });
    await click(s.page, "[data-rcv]"); await s.page.waitForFunction(() => !document.querySelector("[data-rcv]")); assert.equal(s.st.sent.length, 1); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
for (const lang of ["ar", "en"]) test(`new look: Google's upload time against the student's own group date · ${lang}`, async () => {
  const s = await open(env, "staff.html?ui=new", { viewport: { width: 411, height: 771 }, init: `localStorage.setItem("cm_lang","${lang}")` });
  try {
    const t = s.db.tasks[2], g = { mode: "submit", late: "accept", at_home: true, present_day: null, absent_rule: "flag" };
    Object.assign(t, { grp: null, due_at: "2026-11-20T21:59:00.000Z", terms: { groups: { "أ": { ...g, due_at: "2026-11-07T21:59:00.000Z" }, "ب": { ...g, due_at: "2026-11-20T21:59:00.000Z" } }, who: {} } });
    s.db.petitions = [{ id: "p1", task_id: t.id, task: "بحث", student_code: "122400104", name: "طالب", grp: "أ", kind: "other", note: "رفعت ملفي", file_id: "drive-file-000001", file_url: "https://drive.google.com/x", file_name: "w.jpg", status: "pending", reply: "", until: null, created_at: iso(-H) }];
    s.db.feed = { mine: [{ kind: "petition", n: 1, course_id: t.course_id, ref: t.id }], notes: [], unread: 0 };
    await s.page.reload(); await s.page.addStyleTag({ content: "html{-webkit-text-size-adjust:130%;text-size-adjust:130%}" }); await staffReady(s.page);
    await s.page.evaluate(() => { HD.canCheck = true; HD.meta = async () => ({ createdTime: "2026-11-08T19:58:07.000Z", modifiedTime: "2026-11-08T19:58:12.000Z" }); });
    await s.page.locator('[data-sgo="tasks"]:visible').first().click(); await s.page.locator("[data-reqs]:visible,[data-req]:visible").first().click(); await s.page.locator('.hxr [data-tab="pt"]').click(); await s.page.locator('.hxr-card [data-see]').click();
    await s.page.waitForFunction(() => /9:58:07/.test((document.querySelector(".hxr-up [data-upg]") || {}).textContent || "")); const txt = await s.page.locator(".hxr-up").innerText();
    assert.match(txt, lang === "en" ? /After the due|late|after/i : /بعد الموعد/, "late for group أ, although the other group still had time"); if (lang === "en") assert.doesNotMatch(txt, /[\u0621-\u064A]/);
    await s.page.locator(".hxr-up").scrollIntoViewIfNeeded(); if (process.env.SHOTS) await s.page.screenshot({ path: `${process.env.SHOTS}/nu-req-${lang}.png` }); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
