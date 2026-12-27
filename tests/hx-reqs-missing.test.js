// Reviewing an appeal or petition: earlier work shows what was not submitted or has no grade, what was graded in an old group,
// and whether the student was absent on each project's day.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, mock } = require("./support/harness");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const id = n => `77777777-7777-4777-8777-77777777777${n}`, DAY = 864e5;
const at = (n, h, m) => { const d = new Date(Date.now() - n * DAY); d.setHours(h, m, 0, 0); return d.toISOString(); };
const SIZES = { phone: { width: 390, height: 844 }, small: { width: 320, height: 640 }, tablet: { width: 834, height: 1194 }, desktop: { width: 1440, height: 900 } };

async function see(size, o = {}) {
  const s = await open(env, "staff.html?ui=new" + (o.lang ? "&lang=" + o.lang : ""), { viewport: SIZES[size], requests: true }), db = s.db, a = db.appeals[0], me = a.student_code, base = db.tasks[0];
  const e = db.enrollments.find(x => x.student_code === me && x.course_id === mock.CID); e.grp_moves = [{ from: "ب", to: "أ", at: at(12, 12, 0) }];
  const T = (n, title, x) => ({ ...base, id: id(n), title, mode: "submit", grp: null, max_grade: 20, due_at: at(5, 23, 59), ...x });
  db.tasks = [base, T(1, "سلّمه وحضر", { due_at: at(9, 23, 59) }), T(2, "لم يسلّمه وغاب", { due_at: at(8, 23, 59), at_home: true }), T(3, "يدوي بلا درجة", { due_at: at(7, 23, 59), mode: "manual" }), T(4, "درجته في مجموعته القديمة", { grp: "ب", mode: "manual", due_at: at(20, 23, 59) }),
    T(5, "قبل نقله إلى المجموعة", { grp: "أ", due_at: at(20, 23, 59) }), T(6, "موعده لم يأت", { due_at: at(-5, 23, 59) }), T(7, "مجموعة أخرى", { grp: "ب", due_at: at(3, 23, 59) }), T(8, "غاب بعذر", { due_at: at(6, 23, 59) }), T(9, "يدوي بلا يوم", { mode: "manual", due_at: at(8, 10, 44) })];
  Object.assign(base, { due_at: at(8, 23, 59), mode: "submit" });
  const S = (n, grade, sub) => ({ ...db.submissions[0], task_id: n, student_code: me, submitted_at: sub, grade, url: null });
  db.submissions = [S(base.id, 14, at(8, 20, 0)), S(id(1), 16, at(9, 20, 0)), S(id(4), 11, null)];
  const L = (n, d, grp, x) => ({ ...db.sessions[0], id: id(n), n, grp, started_at: at(d, 9, 0), ends_at: at(d, 10, 0), closed_at: at(d, 10, 0), ...x });
  // day 20 was a lecture of his old group, which he attended; day 7 was a lecture of the other group only
  db.sessions = [L(1, 9, null), L(2, 8, "أ"), L(3, 7, "ب"), L(4, 20, "ب"), L(5, 6, null), L(6, 5, null, { cancelled: "إجازة" })];
  db.attendance = [1, 4].map(n => ({ session_id: id(n), student_code: me, status: "present", makeup: false, at: at(9, 9, 0) })); db.attendance.push({ session_id: id(2), student_code: me, status: "pending", makeup: false, at: at(8, 9, 0) });
  db.task_excuses = [{ task_id: id(8), student_code: me, reason: "مرضي" }];
  if (o.pt) Object.assign(db.petitions[0], { student_code: me, task_id: base.id, grp: "أ" });
  await staffReady(s.page); await s.page.evaluate(() => { const b = document.createElement("a"); b.dataset.sgo = "requests"; document.querySelector(".app").append(b); b.click(); b.remove(); });
  await s.page.waitForSelector(".hxr-card"); if (o.pt) await s.page.locator('.hxr [data-tab="pt"]').click();
  await s.page.locator(`.hxr-card[data-r="${o.pt ? "p1" : "a1"}"] [data-see]`).click(); return s;
}
const row = (s, n) => s.page.locator(`.hxr-ws [data-w="${id(n)}"]`);

for (const pt of [false, true]) test(`${pt ? "petition" : "appeal"}: missing work, old-group grades and absences are all in the earlier work`, async () => {
  const s = await see("phone", { pt });
  try {
    await s.page.locator(".hxr-dc [data-day] .bad").waitFor(); assert.match(await s.page.locator(".hxr-dc [data-day]").innerText(), /يوم التسليم[\s\S]*غائب/);
    await s.page.locator("[data-prev]").click(); await row(s, 1).waitFor();
    assert.doesNotMatch(await row(s, 1).innerText(), /غائب|لم يسلّم/); assert.match(await row(s, 1).innerText(), /16/);
    assert.match(await row(s, 2).innerText(), /لم يسلّم[\s\S]*غائب/);
    assert.match(await row(s, 3).innerText(), /بلا درجة/); assert.doesNotMatch(await row(s, 3).innerText(), /غائب/);
    assert.match(await row(s, 4).innerText(), /11/); assert.doesNotMatch(await row(s, 4).innerText(), /غائب/);
    assert.equal(await row(s, 5).count(), 0); assert.equal(await row(s, 7).count(), 0);
    assert.match(await row(s, 6).innerText(), /لم يسلّم بعد/);
    assert.match(await row(s, 8).innerText(), /غائب بعذر/); assert.doesNotMatch(await row(s, 9).innerText(), /غائب/);
    const top = await s.page.locator(".hxr-pt").innerText(); assert.match(top, /لم يسلّم:\s*2/); assert.match(top, /غائب:\s*1/);
    await row(s, 2).click(); assert.match(await s.page.locator(".hxr-wl [data-day]").innerText(), /يوم التسليم[\s\S]*غائب/);
    await row(s, 1).click(); assert.match(await s.page.locator(".hxr-wl [data-day]").innerText(), /حاضر/);
    await row(s, 3).click(); assert.match(await s.page.locator(".hxr-wl [data-day]").innerText(), /لا محاضرة مسجّلة/);
    await row(s, 9).click(); assert.equal(await s.page.locator(".hxr-wl [data-day]").count(), 0);
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
for (const size of Object.keys(SIZES)) for (const lang of ["ar", "en"]) test(`${size} ${lang}: the new marks fit`, async () => {
  const s = await see(size, { lang: lang === "en" ? "en" : "" });
  try {
    await s.page.locator(".hxr-dc [data-day] .bad").waitFor(); if (process.env.SHOT) await s.page.screenshot({ path: `${process.env.SHOT}/day-${size}-${lang}.png` });
    await s.page.locator("[data-prev]").click(); await row(s, 2).click();
    const out = await s.page.locator(".hxr-body").evaluate(b => { const w = b.getBoundingClientRect(); return [...b.querySelectorAll(".hxr-pt *,.hxr-wl *")].filter(x => { const r = x.getBoundingClientRect(), p = x.closest("button"), q = p && p.getBoundingClientRect(); return r.width && (r.left < w.left - 1 || r.right > w.right + 1 || q && (r.left < q.left - 1 || r.right > q.right + 1 || r.bottom > q.bottom + 1)); }).map(x => x.outerHTML.slice(0, 90)); });
    if (process.env.SHOT) await s.page.screenshot({ path: `${process.env.SHOT}/prev-${size}-${lang}.png` });
    assert.deepEqual(out, []); if (lang === "en") assert.doesNotMatch(await s.page.locator(".hxr-ws em").allInnerTexts().then(l => l.join(" ")), /[\u0621-\u064a]/); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
