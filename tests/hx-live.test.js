// Attendance for staff: starting a lecture, running it, the projector, one lecture's sheet and the course register.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, mock } = require("./support/harness");
const { pressAll } = require("./support/press");
const { CID } = mock;

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const SIZES = { phone: { width: 390, height: 844 }, tablet: { width: 834, height: 1194 }, desktop: { width: 1440, height: 900 } };
const LIVE = "44444444-4444-4444-8444-444444444444", C2 = "11111111-1111-4111-8111-111111111112";
const two = db => db.courses.push(Object.assign({}, db.courses[0], { id: C2, name: "تاريخ الأثاث" }));
// محاضرة جارية بدأت من عشر دقائق: خمسة سجّلوا، واثنان ينتظران الموافقة
const running = o => db => { const now = Date.now(), at = d => new Date(now + d).toISOString();
  db.sessions.push(Object.assign({ id: LIVE, course_id: CID, n: 4, grp: null, allow_makeup: false, radius: 80, lat: 30, lng: 31, kind: "hall", started_at: at(-6e5), ends_at: at(3e5), closed_at: null, ended: false, started_by: mock.ME }, o));
  [0, 1, 2, 3, 4, 5, 6].forEach(i => db.attendance.push({ session_id: LIVE, student_code: String(122400100 + i), status: i > 4 ? "pending" : "present", makeup: false, reason: i > 4 ? "بعيد عن القاعة 140 مترًا" : "", dist: 10, acc: 5, at: at(-5e5 + i * 3e4) })); };
const go = async (vp, o = {}) => { const s = await open(env, "staff.html?ui=new", { viewport: vp, requests: true, ...o, init: o.init || (() => { localStorage.setItem("cm_course", "11111111-1111-4111-8111-111111111111"); navigator.geolocation.getCurrentPosition = navigator.geolocation.watchPosition = (ok) => { setTimeout(() => ok({ coords: { latitude: 30, longitude: 31, accuracy: 5 }, timestamp: Date.now() }), 20); return 1; }; }) }); await staffReady(s.page); return s; };
const start = async p => { await p.locator('.nu-nav [data-sgo="live"]').first().click(); await p.waitForSelector(".nu-dlg.hxl-st"); };
const liveAt = async (vp, o = {}) => { const s = await go(vp, { tweak: running(o.sess), ...o }); await s.page.locator('.nu-nav [data-sgo="live"]').first().click(); await s.page.waitForSelector("#hxl .hxl-n"); return s; };
const sent = (s, n) => s.calls.rpc.filter(c => c.name === n);
const NO_GEO = () => { localStorage.setItem("cm_course", "11111111-1111-4111-8111-111111111111"); navigator.geolocation.getCurrentPosition = navigator.geolocation.watchPosition = (ok, no) => { setTimeout(() => no({ code: 1 }), 10); return 1; }; };

/* ---------- البدء ---------- */
test("start from any screen", async () => {
  for (const k of ["phone", "desktop"]) { const s = await go(SIZES[k], { tweak: two }), p = s.page;
    if (k === "desktop") await p.locator('.nu-nav [data-sgo="tasks"]').first().click();
    await start(p); assert.equal(await p.locator(".nu-dlg select, .sht.on").count(), 0, "nothing of the old look");
    await p.click(".hxl-st [data-course]"); await p.locator(".hxc [data-cid]", { hasText: "تصميمات" }).click(); await p.waitForSelector(".hxl-st [data-g]");
    await p.click('.hxl-st [data-g="ب"]'); await p.click(".hxl-st footer .pri"); await p.waitForSelector("#hxl .hxl-n");
    const r = sent(s, "start_session"); assert.equal(r.length, 1); assert.deepEqual([r[0].args.cid, r[0].args.p_grp, r[0].args.p_lat, r[0].args.p_minutes, r[0].args.p_radius, r[0].args.p_kind], [CID, "ب", 30, 10, 80, "hall"]);
    assert.match(await p.innerText("#hxl .hxl-n"), /0\s*\/ 6/); assert.deepEqual(s.errors, []); await s.close(); }
});
test("location refused: try again, or start without checking the place", async () => {
  const s = await go(SIZES.phone, { init: NO_GEO }), p = s.page; await start(p); await p.waitForSelector(".hxl-st [data-g]"); await p.click(".hxl-st footer .pri"); await p.waitForSelector(".hxl-st [data-nogeo]");
  assert.equal(sent(s, "start_session").length, 0); assert.match(await p.innerText(".hxl-geo"), /الموقع/); assert.equal(await p.locator(".hxl-st [data-retry]").count(), 1);
  await p.click(".hxl-st [data-nogeo]"); await p.waitForSelector("#hxl .hxl-n"); assert.equal(sent(s, "start_session")[0].args.p_lat, null); assert.deepEqual(s.errors, []); await s.close();
});
test("no students: a button to upload the list, and Start does nothing", async () => {
  const s = await go(SIZES.desktop, { tweak: db => { db.enrollments.length = 0; } }), p = s.page; await start(p); await p.waitForSelector(".hxl-st [data-upload]");
  assert.equal(await p.isDisabled(".hxl-st footer .pri"), true); await p.click(".hxl-st [data-upload]"); await p.waitForSelector("#pane-students:visible"); assert.deepEqual(s.errors, []); await s.close();
});
test("while running, Start returns to it, from another course too", async () => {
  const s = await go(SIZES.desktop, { tweak: db => { two(db); running()(db); }, init: () => localStorage.setItem("cm_course", "11111111-1111-4111-8111-111111111112") }), p = s.page;
  await p.waitForTimeout(600); await p.locator('.nu-nav [data-sgo="live"]').first().click(); await p.waitForSelector("#hxl .hxl-n");
  assert.equal(await p.locator(".nu-dlg").count(), 0); assert.match(await p.innerText("header.top .ttl"), /تصميمات/); await s.close();
});
test("start window picks the lecture due now from the schedule", async () => {
  const d = new Date(), hm = h => String((d.getHours() + h + 24) % 24).padStart(2, "0") + ":00";
  const s = await go(SIZES.desktop, { tweak: db => { two(db); db.tt = { tt: { id: "tt1", published: true, year: "2026-2027", term: 1, days: [0, 1, 2, 3, 4, 5, 6], periods: [{ from: hm(0), to: d.getHours() > 21 ? "23:59" : hm(2) }] }, cohorts: [], slots: [{ id: "s1", day: d.getDay(), p_from: 1, p_to: 1, title: "تصميمات العمارة الداخلية 5", course_id: CID, cohort_id: null, room: "مرسم 4", team: [{ g: "أ", room: "", staff: [{ e: mock.ME }] }] }] }; }, init: () => localStorage.setItem("cm_course", "11111111-1111-4111-8111-111111111112") }), p = s.page;
  await p.waitForSelector("#hxd .hxd-l.next"); await start(p); await p.waitForSelector(".hxl-st [data-g]");
  assert.match(await p.innerText(".hxl-st [data-course]"), /تصميمات/); assert.match(await p.innerText(".hxl-st"), /من جدولك/); await s.close();
});

/* ---------- المحاضرة الجارية ---------- */
test("the running lecture shows the code, the count and the arrivals at every size, with nothing cut", async () => {
  for (const vp of [...Object.values(SIZES), { width: 320, height: 640 }, { width: 1194, height: 834 }]) { const s = await liveAt(vp), p = s.page;
    await p.waitForFunction(() => /749 - 821/.test(document.querySelector("#hlCode").textContent) && document.querySelector("#hlQr svg"));
    assert.match(await p.innerText(".hxl-n"), /5\s*\/ 12/); assert.match(await p.innerText("#hlNext"), /^00:\d\d$/); assert.equal(await p.locator(".hxl-ar li").count(), 5);
    const wide = await p.evaluate(() => { const m = document.querySelector(".main"); return [m.scrollWidth - m.clientWidth, [...document.querySelectorAll("#hxl button,#hxl input")].filter(b => b.offsetWidth && (b.offsetHeight < 40 || b.scrollWidth > b.clientWidth + 1)).map(b => b.className + b.innerText)]; }); assert.deepEqual(wide, [0, []], JSON.stringify(vp));
    assert.equal(await p.locator("#pane-live .kpi:visible, #pane-live .vis:visible, #pane-live select:visible").count(), 0); assert.deepEqual(s.errors, []); await s.close(); }
});
test("manual registration: the count rises only after the answer", async () => {
  const s = await liveAt(SIZES.phone), p = s.page; await p.fill("#hlMan", "هبة"); await p.waitForSelector(".hxl-hit"); assert.equal(await p.locator(".hxl-hit").count(), 1); await p.click(".hxl-hit");
  await p.waitForSelector(".hxl-why"); assert.equal(sent(s, "mark_manual").length, 0); await p.locator(".hxl-why button", { hasText: "حاضر وأراه بنفسي" }).click();
  await p.waitForFunction(() => /6\s*\/ 12/.test(document.querySelector(".hxl-n").innerText)); const a = sent(s, "mark_manual")[0].args; assert.deepEqual([a.sid, a.code, a.p_reason], [LIVE, "122400107", "حاضر وأراه بنفسي"]);
  assert.match(await p.locator(".hxl-ar li").first().innerText(), /هبة/); await s.close();
});
test("a failed manual registration keeps the count and says so", async () => {
  const s = await liveAt(SIZES.desktop, { failRpc: ["mark_manual"] }), p = s.page; await p.fill("#hlMan", "122400108"); await p.click(".hxl-man .go"); await p.waitForSelector(".hxl-why"); await p.locator(".hxl-why button").first().click();
  await p.waitForSelector(".nu-dlg .nu-err:visible"); assert.match(await p.innerText(".hxl-n"), /5\s*\/ 12/); await s.close();
});
test("requests waiting are answered from the same screen", async () => {
  const s = await liveAt(SIZES.phone), p = s.page; assert.equal(await p.locator(".hxl-pd li").count(), 2); await p.locator(".hxl-pd [data-no]").first().click(); await p.waitForFunction(() => document.querySelectorAll(".hxl-pd li").length === 1);
  await p.locator(".hxl-pd [data-ok]").first().click(); await p.waitForFunction(() => !document.querySelector(".hxl-pd li") && /6\s*\/ 12/.test(document.querySelector(".hxl-n").innerText));
  assert.deepEqual([sent(s, "reject_many").length, sent(s, "approve_many").length], [1, 1]); await s.close();
});
test("ending needs a full swipe, and two presses on a computer", async () => {
  let s = await liveAt(SIZES.phone), p = s.page; const b = p.locator(".hxl-end .nu-sw button"); await b.scrollIntoViewIfNeeded(); const r = await b.boundingBox(), w = (await p.locator(".hxl-end .nu-sw").boundingBox()).width, y = r.y + 20, x = r.x + 20;
  await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x - w / 2, y, { steps: 5 }); await p.mouse.up(); await p.waitForTimeout(300); assert.equal(sent(s, "end_session").length, 0, "half a swipe");
  await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x - w, y, { steps: 8 }); await p.mouse.up(); await p.waitForSelector("#hxl .hxl-go"); assert.equal(sent(s, "end_session").length, 1); assert.match(await p.innerText("#hxl .hxl-done"), /المحاضرة 4/); await s.close();
  s = await liveAt(SIZES.desktop); p = s.page; await p.click(".hxl-end [data-end]"); await p.waitForTimeout(200); assert.equal(sent(s, "end_session").length, 0); await p.click(".hxl-end [data-end]"); await p.waitForSelector("#hxl .hxl-go"); assert.equal(sent(s, "end_session").length, 1); await s.close();
});
test("ending in the first five minutes asks once more", async () => {
  const s = await liveAt(SIZES.desktop, { sess: { started_at: new Date(Date.now() - 6e4).toISOString() } }), p = s.page; await p.click(".hxl-end [data-end]"); await p.click(".hxl-end [data-end]"); await p.waitForSelector(".nu-dlg"); assert.equal(sent(s, "end_session").length, 0);
  assert.match(await p.innerText(".nu-dlg"), /5 دقائق/); await p.locator(".nu-dlg footer .dng").click(); await p.waitForSelector("#hxl .hxl-go"); assert.equal(sent(s, "end_session").length, 1); await s.close();
});
test("closing registration keeps the lecture open, and it can be opened again for ten minutes", async () => {
  const s = await liveAt(SIZES.tablet), p = s.page; await p.click("[data-shut]"); await p.waitForSelector("[data-reopen10]"); assert.equal(await p.locator("#hlQr svg").count(), 0); assert.equal(await p.locator(".hxl-end:visible").count(), 1);
  await p.click("[data-reopen10]"); await p.waitForSelector("#hlQr svg"); assert.equal(sent(s, "reopen_registration")[0].args.p_minutes, 10); await s.close();
});
test("live list opens and marks a student", async () => {
  for (const k of ["phone", "desktop"]) { const s = await liveAt(SIZES[k]), p = s.page; await p.click("[data-sheet]"); await p.waitForSelector(".nu-page.hxl-sh .hxl-r"); assert.equal(await p.locator(".hxl-sh .hxl-r").count(), 12);
    await p.locator('.hxl-sh [data-f="abs"]').click(); assert.equal(await p.locator(".hxl-sh .hxl-r").count(), 5); await p.locator('.hxl-sh .hxl-r [data-mark]').first().click(); await p.waitForSelector(".hxl-why"); await p.locator(".hxl-why button").first().click();
    await p.waitForFunction(() => document.querySelectorAll(".hxl-sh .hxl-r").length === 4); assert.equal(sent(s, "mark_manual").length, 1);
    await p.locator('.hxl-sh [data-f="in"]').click(); await p.locator(".hxl-sh .hxl-r [data-undo]").first().click(); await p.locator(".nu-dlg footer .dng").click(); await p.waitForFunction(() => document.querySelectorAll(".hxl-sh .hxl-r").length === 5); assert.equal(sent(s, "cancel_attendance").length, 1);
    assert.equal(await p.locator(".hxl-sh select").count(), 0); assert.deepEqual(s.errors, []); await s.close(); }
});
test("several absent students are marked together with one reason", async () => {
  const s = await liveAt(SIZES.phone), p = s.page; await p.click("[data-sheet]"); await p.waitForSelector(".hxl-sh .hxl-r"); await p.locator('.hxl-sh [data-f="abs"]').click(); for (const i of [0, 1, 2]) await p.locator(".hxl-sh .hxl-r input").nth(i).check(); await p.click(".hxl-bar [data-many]"); await p.waitForSelector(".hxl-why"); await p.locator(".hxl-why button").first().click();
  await p.waitForFunction(() => document.querySelectorAll(".hxl-sh .hxl-r").length === 2); assert.equal(sent(s, "mark_manual_many")[0].args.codes.length, 3); await s.close();
});
test("scan a student card without internet", async () => {
  const s = await liveAt(SIZES.phone, { init: () => { localStorage.setItem("cm_course", "11111111-1111-4111-8111-111111111111"); let n = 0; window.BarcodeDetector = class { static async getSupportedFormats() { return ["qr_code"]; } async detect() { return n++ ? [] : [{ rawValue: "card:122400109" }]; } };
    navigator.mediaDevices.getUserMedia = async () => { const c = document.createElement("canvas"); c.width = c.height = 300; const x = c.getContext("2d"); setInterval(() => x.fillRect(0, 0, Math.random() * 300, 300), 60); return c.captureStream(20); }; } }), p = s.page;
  await p.click("[data-scan]"); await p.waitForSelector("#scanOv:visible"); await p.waitForFunction(() => /ريم/.test(document.querySelector("#scanRes").innerText)); assert.equal(sent(s, "scan_student")[0].args.p_payload, "card:122400109"); await p.keyboard.press("Escape"); await p.waitForSelector("#scanOv", { state: "hidden" });
  await p.waitForFunction(() => /6\s*\/ 12/.test(document.querySelector(".hxl-n").innerText)); await s.close();
});

/* ---------- البروجكتور ---------- */
test("projector: a big code and QR, dark on white in the dark look too", async () => {
  const s = await liveAt({ width: 1920, height: 1080 }), p = s.page; await p.evaluate(() => { document.documentElement.classList.add("dk"); }); await p.click("[data-proj]:visible"); await p.waitForSelector(".hxl-pj #hpQr svg");
  const r = await p.evaluate(() => { const q = document.querySelector("#hpQr svg"), c = document.querySelector("#hpCode"); return [q.getBoundingClientRect().width, parseFloat(getComputedStyle(c).fontSize), q.querySelector("rect").getAttribute("fill"), q.querySelector("path").getAttribute("fill"), c.innerText, document.querySelector(".hxl-pj").scrollHeight <= innerHeight]; });
  assert.ok(r[0] >= 480, "QR " + r[0]); assert.ok(r[1] >= 96, "code " + r[1]); assert.deepEqual(r.slice(2), ["#fff", "#000", "749 - 821", true]); await p.keyboard.press("Escape"); await p.waitForSelector(".hxl-pj", { state: "detached" }); assert.deepEqual(s.errors, []); await s.close();
});
test("projector says so when no new code arrives", async () => {
  const s = await liveAt(SIZES.desktop), p = s.page; await p.waitForSelector("#hlQr svg"); await p.click("[data-proj]:visible"); await p.waitForSelector(".hxl-pj"); assert.equal(await p.locator(".hxl-pj .stale:visible").count(), 0); s.calls.failCode = true;
  await p.evaluate(() => { const n = Date.now; Date.now = () => n() + 61e3; }); await p.waitForSelector(".hxl-pj .stale:visible", { timeout: 9000 }); assert.match(await p.innerText(".hxl-pj .stale"), /الإنترنت/); await s.close();
});
test("projector fits a phone and tablets with its buttons in reach", async () => {
  for (const vp of [SIZES.phone, SIZES.tablet, { width: 1194, height: 834 }, { width: 320, height: 640 }]) { const s = await liveAt(vp), p = s.page; await p.locator("[data-proj]:visible").first().click(); await p.waitForSelector("#hpQr svg"); const r = await p.evaluate(() => { const e = document.querySelector(".hxl-pj"); return [e.scrollWidth - e.clientWidth, [...e.querySelectorAll("button")].filter(b => { const r = b.getBoundingClientRect(); return b.offsetWidth && (r.left < 0 || r.right > innerWidth || r.height < 40); }).length]; }); assert.deepEqual(r, [0, 0], JSON.stringify(vp)); await s.close(); }
});

/* ---------- الكشف ---------- */
const reg = async (vp, o = {}) => { const s = await go(vp, o), p = s.page; await p.waitForTimeout(300); await p.evaluate(() => { const st = { v: "course", t: "reg", sv: "courses" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); }); await p.waitForSelector("#hxr"); return s; };
test("the register shows each student against each lecture, and opens one lecture", async () => {
  const s = await reg(SIZES.desktop), p = s.page; assert.equal(await p.locator("#hxr tbody tr").count(), 12); assert.equal(await p.locator("#hxr thead [data-lec]").count(), 3); assert.equal(await p.locator("#regPanel select, #regPanel .sht").count(), 0);
  await p.locator("#hxr thead [data-lec]").first().click(); await p.waitForSelector(".hxl-sh .hxl-r"); assert.match(await p.innerText(".hxl-sh h1"), /المحاضرة 1/); assert.deepEqual(s.errors, []); await s.close();
});
test("sort and warning filters narrow the register", async () => {
  const s = await reg(SIZES.desktop), p = s.page; const n = async () => p.locator("#hxr tbody tr").count(); await p.fill("#hrQ", "هبة"); await p.waitForFunction(() => document.querySelectorAll("#hxr tbody tr").length === 1); await p.fill("#hrQ", ""); await p.waitForFunction(() => document.querySelectorAll("#hxr tbody tr").length === 12);
  await p.click('#hxr [data-g="ب"]'); assert.equal(await n(), 6); await p.click('#hxr [data-sort="abs"]'); const a = await p.locator("#hxr tbody [data-ab]").allInnerTexts(); assert.deepEqual(a, a.slice().sort((x, y) => y - x)); await s.close();
});
test("an absence is corrected from the student's own page", async () => {
  for (const k of ["phone", "desktop"]) { const s = await reg(SIZES[k]), p = s.page; if (k === "phone") await p.click('#hxr [data-v="stu"]'); await p.locator("#hxr [data-stu='122400100']").first().click(); await p.waitForSelector(".hxl-one li"); const b = p.locator(".hxl-one [data-fix]").first(); await b.click(); await p.waitForSelector(".hxl-why"); await p.locator(".hxl-why button").first().click();
    await p.waitForFunction(() => !document.querySelector(".hxl-one [data-fix]")); assert.equal(sent(s, "mark_manual").length, 1); assert.deepEqual(s.errors, []); await s.close(); }
});
test("lectures: change a date, mark a day off, delete with a confirm in place", async () => {
  for (const k of ["phone", "desktop"]) { const s = await reg(SIZES[k]), p = s.page; await p.click("[data-lecs]"); await p.waitForSelector(".hxl-lm li"); assert.equal(await p.locator(".hxl-lm li").count(), 3);
    await p.locator(".hxl-lm [data-ed]").first().click(); await p.waitForSelector(".hxl-ed .nu-cal"); await p.locator('.hxl-ed [data-kind="off"]').click(); await p.locator(".nu-dlg footer .pri").last().click(); await p.waitForFunction(() => /إجازة رسمية/.test((document.querySelector(".hxl-lm li") || {}).innerText || "")); assert.equal(sent(s, "session_edit")[0].args.p_cancel, "إجازة رسمية");
    await p.locator(".hxl-lm [data-del]").last().click(); assert.equal(sent(s, "delete_session").length, 0); await p.click(".hxl-lm [data-delyes]", { delay: 950 }); await p.waitForFunction(() => document.querySelectorAll(".hxl-lm li").length === 2); assert.equal(sent(s, "delete_session").length, 1); assert.deepEqual(s.errors, []); await s.close(); }
});
test("on a phone the course's lectures come first, each opening its sheet", async () => {
  const s = await reg(SIZES.phone), p = s.page; assert.equal(await p.locator("#hxr .hxl-log li").count(), 3); assert.match(await p.locator("#hxr .hxl-log li").first().innerText(), /المحاضرة 3[\s\S]*\/ 12/); await p.locator("#hxr .hxl-log [data-sheet]").first().click(); await p.waitForSelector(".hxl-sh .hxl-r"); await s.close();
});

/* ---------- الكل ---------- */
test("a course I only help to grade shows no start button, and says who can start", async () => {
  const s = await go(SIZES.phone, { tweak: db => { db.me = { role: "assistant" }; db.courses[0].owner_email = "x@hadro.test"; db.courses[0].my_role = null; } }), p = s.page; await p.evaluate(() => { const st = { v: "course", t: "live", sv: "live" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); }); await p.waitForSelector("#hxl");
  assert.equal(await p.locator("#hxl [data-start]").count(), 0); assert.match(await p.innerText("#hxl"), /المحاضر|المعيد/); assert.deepEqual(s.errors, []); await s.close();
});
test("English: no Arabic left in the lecture screens", async () => {
  const AR = () => { const w = document.createTreeWalker(document.body, 4), o = []; while (w.nextNode()) { const n = w.currentNode, e = n.parentElement; if (e.closest("#hxl, #hxr, dialog, .hxl-on, #scanOv") && /[\u0600-\u06FF]/.test(n.data) && e.checkVisibility() && !e.closest("[data-keep],[data-no-i18n],option,textarea,script,style")) o.push(n.data.trim()); } return o; };
  const init = () => { localStorage.setItem("cm_lang", "en"); localStorage.setItem("cm_course", "11111111-1111-4111-8111-111111111111"); };
  let s = await go(SIZES.desktop, { init, tweak: running() }), p = s.page; await p.locator('.nu-nav [data-sgo="live"]').first().click(); await p.waitForSelector("#hlQr svg"); await p.waitForTimeout(300); assert.deepEqual(await p.evaluate(AR), []);
  await p.click("[data-sheet]"); await p.waitForSelector(".hxl-sh .hxl-r"); await p.waitForTimeout(300); assert.deepEqual(await p.evaluate(AR), []); await p.keyboard.press("Escape"); await p.waitForTimeout(300); await p.click("[data-proj]:visible"); await p.waitForSelector("#hpQr svg"); await p.waitForTimeout(300); assert.deepEqual(await p.evaluate(AR), []); await s.close();
  s = await reg(SIZES.desktop, { init }); p = s.page; await p.waitForTimeout(300); assert.deepEqual(await p.evaluate(AR), []); await p.click("[data-lecs]"); await p.waitForTimeout(300); assert.deepEqual(await p.evaluate(AR), []); await p.keyboard.press("Escape"); await p.waitForTimeout(300); await start(p); await p.waitForSelector(".hxl-st [data-g]"); await p.waitForTimeout(300); assert.deepEqual(await p.evaluate(AR), []); await s.close();
});
test("every control in the lecture screens does something", async () => {
  for (const [k, within, tweak, prep] of [["phone", "#hxl", running(), null], ["desktop", "#hxl", running(), null], ["desktop", "#hxl", null, null], ["phone", ".hxl-sh", running(), "[data-sheet]"], ["desktop", ".hxl-pj", running(), "[data-proj]"]]) {
    const s = await go(SIZES[k], { tweak }), p = s.page;
    const screen = async p => { for (let i = 0; i < 5 && await p.locator("dialog[open]").count(); i++) { await p.keyboard.press("Escape"); await p.waitForTimeout(80); } if (await p.locator("#scanOv:visible").count()) await p.click("#scanClose"); await p.evaluate(() => { const st = { v: "course", t: "live", sv: "live" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); }); await p.waitForSelector("#hxl"); if (prep) { await p.locator(prep + ":visible").first().click(); await p.waitForSelector(within); } };
    const r = await pressAll(p, { screen, within, calls: s.calls.rpc, errors: s.errors, mute: "#hlNext,#hlLeft,#hpNext,#hpBar,#pg-kept,#ovQbar,#ovBar,#ovCode,#ovLeft,.stale", skip: /أنهِ|إنهاء|اسحب|أغلق التسجيل/ }); assert.deepEqual([r.dead, r.covered, r.errors, r.noisy], [[], [], [], false], k + within); assert.ok(r.pressed > 3, k + within + " " + JSON.stringify(r)); await s.close(); }
});
test("the old look keeps its own lecture screen", async () => {
  const s = await open(env, "staff.html", { viewport: SIZES.desktop, tweak: running(), init: () => localStorage.setItem("cm_course", "11111111-1111-4111-8111-111111111111") }), p = s.page; await staffReady(p); await p.locator('.nav [data-sgo="live"]').first().click(); await p.waitForSelector("#bCode"); assert.equal(await p.locator("#hxl").count(), 0); assert.deepEqual(s.errors, []); await s.close();
});
