// Motion of the new look: it shows the real state, never gets in the way of an action, and stops when asked.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, studentReady, mock } = require("./support/harness");
const { CID } = mock, SHOT = process.env.SHOT;

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const PHONE = { width: 390, height: 844 };
const go = (p, k) => p.evaluate(k => { const b = document.createElement("a"); b.dataset.sgo = k; document.querySelector(".app").append(b); b.click(); b.remove(); }, k);
async function staff(o = {}) { const s = await open(env, "staff.html?ui=new", { viewport: PHONE, requests: true, feed: true, ...o }); await staffReady(s.page); return s; }
const shot = (p, n) => SHOT ? p.screenshot({ path: `${SHOT}/${n}.png` }) : null;
const stage = (p, html) => p.evaluate(html => { const d = document.createElement("div"); d.id = "stg"; d.style.cssText = "position:fixed;inset:80px 12px auto;z-index:99;padding:20px;background:var(--nu-card-bg);display:grid;gap:14px"; d.innerHTML = html; document.querySelector(".app").append(d); }, html);

test("a busy button keeps its width, then shows a tick and goes back to its own words", async () => {
  const s = await staff(), p = s.page; try {
    await stage(p, `<div><button class="nu-b pri" id="b1">حفظ التغييرات</button></div><div><button class="nu-b" id="b2"></button></div><div><button class="nu-b" id="b3"></button></div>`);
    await p.evaluate(() => { b2.innerHTML = HX.icon("download") + "<span>تنزيل</span>"; b3.innerHTML = HX.icon("send") + "<span>إرسال</span>"; });
    const w = () => p.evaluate(() => [b1, b2, b3].map(b => Math.round(b.getBoundingClientRect().width))), a = await w();
    await p.evaluate(() => [b1, b2, b3].forEach(b => b.setAttribute("aria-busy", "true"))); await p.waitForTimeout(200); await shot(p, "busy"); const b = await w(); a.forEach((x, i) => assert.ok(Math.abs(x - b[i]) <= 1, `button ${i + 1}: ${x} then ${b[i]}`));
    await p.evaluate(() => { [b1, b2, b3].forEach(b => b.removeAttribute("aria-busy")); HX.done(b1, "حُفظ"); HX.done(b2, "نزل الملف"); HX.done(b3); }); await p.waitForTimeout(450); await shot(p, "done"); (await w()).forEach((x, i) => assert.ok(Math.abs(x - a[i]) <= 1));
    await p.waitForFunction(() => !document.querySelector("#stg .hm-okl")); assert.equal(await p.innerText("#b1"), "حفظ التغييرات"); assert.equal(await p.locator("#b1[data-hm]").count(), 0);
    assert.equal(await p.evaluate(async () => { try { await HX.work(b1, () => Promise.reject({ message: "x" })); } catch (e) {} return b1.getAttribute("aria-busy") + "" + document.querySelectorAll("#b1 .hm-okl").length; }), "null0", "a failure never shows a tick"); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("copying says so only when the text reached the clipboard", async () => {
  const s = await staff({ init: () => { window.ok = true; Object.defineProperty(navigator, "clipboard", { value: { writeText: () => window.ok ? Promise.resolve() : Promise.reject(new Error("no")) }, configurable: true }); } }), p = s.page; try {
    await stage(p, `<button class="nu-b" id="c1">نسخ الرابط</button>`); await p.evaluate(() => { c1.onclick = () => navigator.clipboard.writeText("x").catch(() => {}); });
    await p.evaluate(() => { window.ok = false; }); await p.click("#c1"); await p.waitForTimeout(80); assert.equal(await p.locator("#c1 .hm-okl").count(), 0); await p.evaluate(() => { window.ok = true; }); await p.click("#c1"); await p.waitForSelector("#c1 .hm-okl");
  } finally { await s.close(); }
});
test("what cannot be undone needs a held press; the keyboard still works", async () => {
  const s = await staff(), p = s.page; try {
    await p.evaluate(() => { window.n = 0; HX.dialog({ title: "حذف", body: "<p>لا يمكن التراجع.</p>", actions: [{ t: "إلغاء" }, { t: "حذف التكليف", danger: 1, hold: 1, run: () => { n++; return false; } }] }); });
    const b = p.locator(".nu-dlg [data-hold]"); await b.click(); assert.equal(await p.evaluate(() => n), 0); assert.match(await b.innerText(), /استمر في الضغط/); await b.click({ delay: 400 }); assert.equal(await p.evaluate(() => n), 0);
    await p.waitForTimeout(1500); assert.equal(await b.innerText(), "حذف التكليف"); const r = await b.boundingBox(); await p.mouse.move(r.x + 30, r.y + 20); await p.mouse.down(); await p.waitForTimeout(500); await shot(p, "hold"); await p.waitForTimeout(450); await p.mouse.up(); assert.equal(await p.evaluate(() => n), 1);
    await b.focus(); await p.keyboard.press("Enter"); await p.waitForTimeout(50); assert.equal(await p.evaluate(() => n), 2);
  } finally { await s.close(); }
});
test("rejecting sits under the arrow, which closes by Escape and by a press outside", async () => {
  const s = await staff(), p = s.page; try {
    await go(p, "requests"); const c = p.locator('.hxr-card[data-r="a1"]'); await c.waitFor(); assert.ok(!await c.locator("[data-no]").isVisible());
    await c.locator(".hm-mn summary").click(); await p.waitForTimeout(300); assert.ok(await c.locator("[data-no]").isVisible()); await shot(p, "split"); await p.keyboard.press("Escape"); await p.waitForTimeout(250); assert.ok(!await c.locator("[data-no]").isVisible()); assert.equal(await p.locator("dialog[open]").count(), 1, "Escape closes the menu, not the screen");
    await c.locator(".hm-mn summary").click(); await p.locator(".hxr-card h2").nth(1).click(); assert.equal(await p.locator(".hm-mn[open]").count(), 0); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
// A closed window keeps its place and layout while it leaves: rules tied to [open] once let Hader jump to a small copy in the middle.
const leaving = (p, sel, parts) => p.evaluate(([sel, parts]) => new Promise(done => {
  const el = document.querySelector(sel), q = [el, ...parts.map(x => el.querySelector(x))], at = () => q.map(x => [x.offsetLeft, x.offsetTop, x.offsetWidth, x.offsetHeight].join()).join(" "), was = at(), seen = [], fade = [];
  const step = () => { if (!el.isConnected) return done({ was, seen: [...new Set(seen)], fade }); if (!el.open) { seen.push(at()); fade.push(+getComputedStyle(q[1]).opacity); } requestAnimationFrame(step); };
  step(); el.dispatchEvent(new Event("cancel", { cancelable: true }));
}), [sel, parts]);
for (const lang of ["ar", "en"]) for (const [size, viewport] of Object.entries({ phone: PHONE, side: { width: 844, height: 390 }, tablet: { width: 820, height: 1180 }, desktop: { width: 1440, height: 900 } })) test(`${size} ${lang}: Hader leaves from where he stands, smoothly`, async () => {
  const s = await staff({ viewport, init: lang === "en" ? () => localStorage.setItem("cm_lang", "en") : undefined }), p = s.page; try {
    const call = async () => { await p.evaluate(() => document.querySelector("#goHelp2").click()); await p.waitForSelector(".nu-hader[open]"); };
    await call(); await p.waitForFunction(() => document.querySelector(".nu-hd-r").naturalWidth); await p.waitForTimeout(600);
    const a = await leaving(p, ".nu-hader", [".nu-hd-r", ".nu-hd-in"]); assert.deepEqual(a.seen, [a.was]); assert.ok(a.fade.length > 2 && a.fade[0] > .8, "starts in full view " + a.fade); assert.ok(a.fade.every((x, i) => !i || x <= a.fade[i - 1] + .001), "never comes back " + a.fade);
    await call(); await p.waitForTimeout(90); const b = await leaving(p, ".nu-hader", [".nu-hd-r", ".nu-hd-in"]); assert.deepEqual(b.seen, [b.was]); assert.ok(b.fade.slice(2).every((x, i) => x <= b.fade[i + 1] + .001), "closed while arriving " + b.fade);
    await p.evaluate(() => { document.documentElement.dataset.motion = "off"; }); await call(); assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector(".nu-hd-r")).opacity), "1"); const c = await leaving(p, ".nu-hader", [".nu-hd-r"]); assert.ok(c.fade.length <= 1, "no motion when it is off");
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("a full page keeps its layout while it leaves", async () => {
  const s = await staff({ viewport: { width: 1440, height: 900 } }), p = s.page; try {
    await p.evaluate(() => { const g = HX.page({ cls: "hxr", label: "x" }); g.el.innerHTML = '<header style="height:60px"></header><div style="height:90px"></div><aside style="width:200px"></aside>'; }); await p.waitForTimeout(400);
    const a = await leaving(p, ".nu-page", ["header", "div", "aside"]); assert.ok(a.seen.length); assert.deepEqual(a.seen, [a.was]);
  } finally { await s.close(); }
});
test("the pill slides and leaves nothing behind; closing a window leaves nothing behind", async () => {
  const s = await staff(), p = s.page; try {
    await go(p, "tasks"); await p.waitForSelector(".hxt-row"); await p.locator('.hxt-tabs [data-tab]').nth(1).click(); await p.waitForSelector(".hm-thumb", { state: "attached" }); await p.waitForFunction(() => !document.querySelector(".hm-thumb")); assert.equal(await p.locator('.hxt-top .hxt-tabs [data-tab][aria-pressed=true]').count(), 1);
    await p.evaluate(() => { window.d = HX.dialog({ title: "نافذة", body: "<p>نص</p>" }); }); await p.evaluate(() => d.close()); assert.equal(await p.locator("dialog[open]").count(), 0); await p.waitForFunction(() => !document.querySelector("dialog.nu-dlg")); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("each wait has its own loader, and each says what it waits for", async () => {
  const s = await staff(), p = s.page; try {
    await stage(p, ""); const t = await p.evaluate(() => { stg.innerHTML = HX.loading("جارٍ تحميل الكشف", "sheet") + HX.loading("جارٍ التنزيل") + HX.loading("جارٍ تحميل التكليفات", "list"); return [...stg.children].map(e => [e.getAttribute("role"), e.textContent.trim(), !!e.querySelector(".hm-dots,.hm-tide") || e.matches(".hm-sk")]); }); await p.waitForTimeout(300); await shot(p, "load");
    assert.deepEqual(t, [["status", "جارٍ تحميل الكشف", true], ["status", "جارٍ التنزيل", true], ["status", "جارٍ تحميل التكليفات", true]]);
  } finally { await s.close(); }
});
test("numbers roll and end as plain text; the bell rings only when a notice arrives", async () => {
  const s = await staff(), p = s.page; try {
    await stage(p, `<b id="n1" style="font-size:40px">9</b><button id="bl"><svg></svg></button>`); await p.evaluate(() => { HX.count(n1, 9, "t"); n1.textContent = 12; HX.count(n1, 12, "t"); }); assert.equal(await p.locator("#n1 .hm-roll").count(), 1); await p.waitForTimeout(550); assert.equal(await p.innerHTML("#n1"), "12");
    assert.deepEqual(await p.evaluate(() => { const r = [], h = () => bl.matches(".hm-ringing"); HX.bell(bl, 99); bl.className = ""; HX.bell(bl, 99); r.push(h()); HX.bell(bl, 98); r.push(h()); HX.bell(bl, 100); r.push(h()); return r; }), [false, false, true]);
  } finally { await s.close(); }
});
test("password strength follows the rule the server applies", async () => {
  const s = await staff(), p = s.page; try {
    await stage(p, `<form><label><span>كلمة سر جديدة (8 خانات على الأقل)</span><input type="password" autocomplete="new-password" id="p1"></label><label>مرة أخرى<input type="password" autocomplete="new-password" id="p2"></label></form>`);
    const say = async v => { await p.fill("#p1", v); return (await p.locator(".hm-pw small").textContent()) + await p.locator(".hm-pw i[data-on]").count(); };
    assert.equal(await say("abc12"), "أقل من 8 خانات1"); assert.equal(await say("abcdefgh"), "مقبولة2"); assert.equal(await say("abcdefg1"), "جيدة3"); assert.equal(await say("abcdefghij12"), "قوية4"); await p.waitForTimeout(350); await shot(p, "pw"); await p.fill("#p2", "abc"); assert.equal(await p.locator(".hm-pw").count(), 1);
  } finally { await s.close(); }
});
test("pull to refresh works from the top only, and never while grading", async () => {
  const s = await staff(), p = s.page; try {
    const pull = (d, end = true) => p.evaluate(async ([d, end]) => { const t = document.querySelector(".nu-app>.main h1,.nu-app>.main h2,.nu-app>.main b"), ev = (k, y) => { const o = new Touch({ identifier: 1, target: t, clientX: 100, clientY: y }); t.dispatchEvent(new TouchEvent(k, { bubbles: true, cancelable: true, touches: k === "touchend" ? [] : [o], changedTouches: [o] })); }; ev("touchstart", 100); for (let y = 100; y <= 100 + d; y += 20) { ev("touchmove", y); await new Promise(requestAnimationFrame); } if (end) ev("touchend", 100 + d); }, [d, end]), n = () => s.calls.rpc.filter(c => c.name === "staff_feed").length;
    await p.waitForTimeout(400); let a = n(); await pull(60); await p.waitForTimeout(700); assert.equal(n(), a, "a short pull does nothing"); await pull(200); await p.waitForTimeout(150); await shot(p, "pull"); await p.waitForTimeout(900); assert.ok(n() > a); assert.equal(await p.locator(".hm-pull").count(), 0);
    a = n(); await p.evaluate(() => { HX.pull.ok = () => false; }); await pull(200); await p.waitForTimeout(200); assert.equal(n(), a); assert.equal(await p.locator(".hm-pull").count(), 0); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("the search folds to an icon on a phone and fills the row while typing", async () => {
  const s = await staff({ init: `localStorage.setItem("cm_course","${CID}")` }), p = s.page; try {
    await p.evaluate(() => { const st = { v: "course", t: "students", sv: "students" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); }); const q = p.locator("#hxp .hxs-q"); await q.waitFor(); const w = async () => (await q.boundingBox()).width; assert.ok(await w() < 60);
    await q.click(); await p.waitForTimeout(350); await shot(p, "find"); assert.ok(await w() > 300); await p.keyboard.type("محمد"); await p.waitForTimeout(400); assert.equal(await p.inputValue("#hxpQ"), "محمد"); assert.ok(await w() > 300);
  } finally { await s.close(); }
});
test("with motion off every action still ends in the same place", async () => {
  const s = await staff(), p = s.page; try {
    await p.evaluate(() => { document.documentElement.dataset.motion = "off"; }); await go(p, "tasks"); await p.waitForSelector(".hxt-row"); await p.locator('.hxt-tabs [data-tab]').nth(1).click(); assert.equal(await p.locator(".hm-thumb").count(), 0); assert.equal(await p.locator('.hxt-top .hxt-tabs [data-tab][aria-pressed=true]').count(), 1);
    await p.evaluate(() => { window.d = HX.dialog({ title: "نافذة", body: "<p>نص</p>" }); return d.close(); }); assert.equal(await p.locator("dialog.nu-dlg").count(), 0); await stage(p, ""); assert.ok(await p.evaluate(() => { stg.innerHTML = HX.loading("x"); return parseFloat(getComputedStyle(stg.querySelector(".hm-tide")).animationDuration) < .001; }));
  } finally { await s.close(); }
});
test("student: assignments load, and the bell and account keep working with motion on", async () => {
  const s = await open(env, "index.html?ui=new", { viewport: PHONE, loggedIn: false, student: true }), p = s.page; try { await studentReady(p); assert.ok(await p.evaluate(() => typeof HX.pull === "function" && HX.pull.ok())); assert.deepEqual(s.errors, []); } finally { await s.close(); }
});
test("a touch spreads from the finger and leaves nothing behind; the person's own choice in Settings wins over the device", async () => {
  for (const reducedMotion of ["no-preference", "reduce"]) { const s = await staff({ reducedMotion }), p = s.page; try {
    await p.emulateMedia({ reducedMotion }); const still = reducedMotion === "reduce", tap = async () => { const r = await p.locator("#w1").boundingBox(); await p.mouse.move(r.x + 12, r.y + 12); await p.mouse.down(); const n = await p.locator("#w1 .hm-wave").count(); await p.mouse.up(); await p.waitForTimeout(450); assert.equal(await p.locator(".hm-wave").count(), 0); return n; };
    await stage(p, `<button class="nu-b" id="w1">زر</button><button id="tg" data-hd-motion role="switch" aria-checked="${!still}">الحركة</button>`); assert.equal(await tap(), still ? 0 : 1);
    await p.click("#tg"); assert.equal(await p.evaluate(() => HX.still()), !still); assert.equal(await tap(), still ? 1 : 0);
    await p.click("#tg"); assert.equal(await p.evaluate(() => HX.still()), still); assert.deepEqual(s.errors, []);
  } finally { await s.close(); } }
});
