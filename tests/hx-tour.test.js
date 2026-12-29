// Hader explains the app: a tour that lights the real buttons, and picture lessons made from the app's own screens.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { boot, open, studentReady, staffReady } = require("./support/harness");
const ROOT = path.join(__dirname, "..");
let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const idle = db => db.student.student_home.courses.forEach(c => { c.session = null; });
const big = () => addEventListener("DOMContentLoaded", () => { const s = document.createElement("style"); s.textContent = "html{-webkit-text-size-adjust:130%!important;text-size-adjust:130%!important}"; document.head.append(s); });
const start = async (who, w, h, lang, o = {}) => { const st = who === "student", s = await open(env, `${st ? "index" : "staff"}.html?ui=new&lang=${lang}`, { tour: true, viewport: { width: w, height: h }, isMobile: w < 1000, ...(st ? { loggedIn: false, student: true, tweak: idle } : {}), ...o }); await (st ? studentReady : staffReady)(s.page); s.page.setDefaultTimeout(8000); return s; };
const T = ".nu-tour[open]", hit = (p, q) => p.locator(q).first()[p.viewportSize().width < 1000 ? "tap" : "click"]();

test("every lesson picture exists in both languages, with its frame inside the picture", () => {
  const src = fs.readFileSync(path.join(ROOT, "hx/tour.js"), "utf8"), shots = JSON.parse(/HX\.SHOTS = (\{.*\});/.exec(fs.readFileSync(path.join(ROOT, "hx/tour-shots.js"), "utf8"))[1]), used = new Set([...src.matchAll(/shot: "([\w-]+)"/g)].map(m => m[1]));
  assert.ok(used.size > 15); assert.deepEqual([...used].sort(), Object.keys(shots).sort());
  for (const k of used) for (const l of ["ar", "en"]) { assert.ok(fs.statSync(path.join(ROOT, "hx/tour", `${k}-${l}.webp`)).size > 1500, k); const [x, y, w, h] = shots[k][l]; assert.ok(x >= 0 && y >= 0 && x + w <= 100.5 && y + h <= 100.5 && w > 3 && h > 2, k + l); }
});
test("each lesson opened from a how-to answer matches a real question", () => {
  const faq = fs.readFileSync(path.join(ROOT, "common.js"), "utf8");
  for (const m of fs.readFileSync(path.join(ROOT, "hx/tour.js"), "utf8").matchAll(/faq: "([^"]+)"/g)) assert.ok(faq.includes(`q: "${m[1]}"`), m[1]);
});
// Every step: Hader's words are on the screen, never over the lit button, and nothing is cut.
const check = async (p, name) => {
  if (p !== check.page) { check.page = p; check.fresh = true; }
  await p.waitForTimeout(p.viewportSize().width < 1000 ? 650 : 750);
  const r = await p.evaluate(() => { const t = document.querySelector(".nu-tour[open]"), b = t.querySelector(".nu-hd-in"), B = b.getBoundingClientRect(), f = t.querySelector(".nu-tr-f:not([hidden])"), im = t.querySelector(".nu-tr-r img"), H = im.getBoundingClientRect();
    const L = [...t.querySelectorAll(":scope>.nu-tr-o:not([hidden])")].map(e => e.getBoundingClientRect()), over = (a, c) => Math.min(a.right, c.right) - Math.max(a.left, c.left) > 1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 1;
    return { in: B.left >= 0 && B.top >= 0 && B.right <= innerWidth + .5 && B.bottom <= innerHeight + .5, over: L.some(l => over(l, B)), cut: [...b.querySelectorAll("h2,p,.nu-b")].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent), wrap: new Set([...b.querySelectorAll("footer .nu-b")].map(e => Math.round(e.getBoundingClientRect().top))).size,
      size: Math.round(t.querySelector(".nu-tr-r").getBoundingClientRect().height), body: Math.round(H.height * ({ ok: 417 / 420, send: 417 / 421, scan: 353 / 400 }[im.dataset.k] || 356 / 400)), hader: im.complete && im.naturalWidth > 0 && H.top >= -1, pic: !f || (() => { const F = f.getBoundingClientRect(), i = f.querySelector("img"); return i.naturalWidth > 0 && F.width > 120 && F.top >= 0 && F.left >= 0 && F.right <= innerWidth && !over(F, B); })(), lit: L.length, h: t.querySelector("h2").textContent, B: [B.left, B.top, B.right, B.bottom].map(Math.round) }; });
  assert.ok(Math.abs(r.size - r.body) <= 1, name + " Hader " + r.body + " of " + r.size); if (r.size !== check.size && name !== "hello" && !check.fresh) assert.equal(r.size, check.size, name); check.size = r.size; check.fresh = false;
  assert.ok(r.in && !r.over && !r.cut.length && r.wrap <= 1 && r.hader && r.pic, name + " " + JSON.stringify(r)); return r;
};
for (const [who, w, h, lang, o] of [["student", 390, 844, "ar"], ["student", 411, 780, "ar", { init: big }], ["student", 320, 640, "en"], ["student", 1169, 780, "ar"], ["staff", 411, 780, "ar", { init: big }], ["staff", 360, 740, "en"], ["staff", 820, 1180, "ar"], ["staff", 1440, 900, "en"], ["staff", 844, 390, "ar"]])
  test(`${who} ${w}x${h} ${lang}${o ? " large text" : ""}: the whole tour and every lesson fit, and the real buttons are lit`, async () => {
    const s = await start(who, w, h, lang, o), p = s.page; try {
      await p.waitForSelector(T); let lit = 0, n = 0; await check(p, "hello");
      while (await p.locator(T + ' [data-b="n"]').count()) { await hit(p, T + ' [data-b="n"]'); const r = await check(p, "step " + ++n); lit += r.lit > 0; }
      assert.equal(n, who === "student" ? 7 : 8); if (h > 500) assert.equal(lit, n - 1);
      for (const k of await p.$$eval(T + " [data-l]", e => e.map(x => x.dataset.l))) { await hit(p, `${T} [data-l="${k}"]`); await check(p, k); while (await p.locator(T + ' [data-b="n"]').count()) { await hit(p, T + ' [data-b="n"]'); await check(p, k); } while (await p.locator(T + ' [data-b="p"]').count()) await hit(p, T + ' [data-b="p"]'); await hit(p, T + ' [data-b="m"]'); }
      assert.deepEqual(s.errors, []);
    } finally { await s.close(); }
  });
test("the offer comes once, and never while a lecture is open for registration", async () => {
  let s = await start("student", 390, 844, "ar"), p = s.page; try {
    await p.waitForSelector(T); await hit(p, T + ' [data-b="x"]'); await p.waitForSelector(".nu-tour", { state: "detached" }); assert.equal(await p.evaluate(() => localStorage.getItem("cm_tour_student")), "1");
    await p.reload(); await studentReady(p); await p.waitForTimeout(2300); assert.equal(await p.locator(".nu-tour").count(), 0);
  } finally { await s.close(); }
  s = await start("student", 390, 844, "ar", { tweak: undefined }); try { await s.page.waitForTimeout(2300); assert.equal(await s.page.locator(".nu-tour").count(), 0); } finally { await s.close(); }
});
test("the lit button moves on, the phone's Back button and Esc close it, and the app still works", async () => {
  const s = await start("student", 390, 844, "ar"), p = s.page; try {
    await p.waitForSelector(T); await hit(p, T + ' [data-b="n"]'); await p.waitForTimeout(600); await hit(p, T + " > .nu-tr-o"); await p.waitForSelector("#hxu[data-tab=abs]");
    await p.goBack(); await p.waitForSelector(".nu-tour", { state: "detached" }); assert.ok(await p.locator("#hxu").count());
    await hit(p, "header.top .nu-th"); await p.locator(".nu-hader .nu-b").filter({ hasText: "اشرح لي التطبيق" }).tap(); await p.waitForSelector(T); await p.keyboard.press("Escape"); await p.waitForSelector(".nu-tour", { state: "detached" });
    await hit(p, '.nu-nav [data-stab="tasks"]'); await p.waitForSelector("#hxu[data-tab=tasks]"); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("a how-to question offers its lesson, and the lesson ends by opening the real screen", async () => {
  const s = await start("student", 390, 844, "ar", { tour: false }), p = s.page; try {
    await hit(p, "header.top .nu-th"); await p.fill(".nu-hader input", "كيف أسلّم تكليفًا؟"); await p.keyboard.press("Enter"); await p.locator(".nu-hader .nu-b").filter({ hasText: "شاهد الشرح بالصور" }).tap(); await p.waitForSelector(T + ".pic");
    while (await p.locator(T + ' [data-b="n"]').count()) await hit(p, T + ' [data-b="n"]');
    await hit(p, T + ' [data-b="a"]'); await p.waitForSelector("#hxu[data-tab=tasks]"); await p.waitForSelector(".nu-tour", { state: "detached" }); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("the guide opens from the account settings, and from Hader while an assignment is open", async () => {
  const s = await start("student", 390, 844, "ar", { tour: false }), p = s.page; try {
    await hit(p, 'header.top [data-open="acct"]'); await hit(p, '.nu-acct [data-open="set"]'); await p.waitForTimeout(400); await p.locator("[data-tour]:visible").tap(); await p.waitForSelector(T); await p.waitForTimeout(700); assert.equal(await p.locator(T).count(), 1); await hit(p, T + ' [data-b="x"]'); await p.waitForSelector(".nu-tour", { state: "detached" });
    await hit(p, '.nu-nav [data-stab="tasks"]'); await hit(p, ".hxu-tk [data-task]"); await p.waitForSelector("#tkOv:not([hidden]) #tkTitle"); await p.waitForTimeout(400); await p.evaluate(() => HX.tour.open()); await p.waitForSelector(T); assert.ok(await p.locator("#tkOv").evaluate(e => e.hidden)); await p.waitForTimeout(600); assert.equal(await p.locator(T).count(), 1); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("staff: opened over a page with nothing written, the guide closes the page first; unsaved words are asked about", async () => {
  const s = await start("staff", 390, 844, "ar", { tour: false }), p = s.page; try {
    for (const words of ["", "لوحة"]) {
      await hit(p, '.nu-nav [data-sgo="tasks"]'); await hit(p, '.main [data-sgo="new"]'); await p.waitForSelector(".hxf:not([data-wait])"); if (words) await p.fill(".hxf [data-k=title]", words); await p.evaluate(() => HX.tour.open());
      if (words) { await p.waitForSelector(".nu-dlg[open]"); assert.equal(await p.locator(T).count(), 0); assert.equal(await p.inputValue(".hxf [data-k=title]"), words); }
      else { await p.waitForSelector(T); assert.equal(await p.locator(".hxf[open]").count(), 0); await hit(p, T + ' [data-b="x"]'); await p.waitForSelector(".nu-tour", { state: "detached" }); }
    }
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("motion off: Hader and the light stand still", async () => {
  const s = await start("student", 390, 844, "ar", { init: () => localStorage.setItem("cm_hd_motion", "off") }), p = s.page; try {
    await p.waitForSelector(T); assert.match(await p.locator(T + " .nu-tr-r img").getAttribute("src"), /h-wave\.still\.webp/); await hit(p, T + ' [data-b="n"]'); await p.waitForTimeout(400);
    assert.equal(await p.locator(T + " > .nu-tr-o").first().evaluate(e => getComputedStyle(e, "::after").animationName), "none");
  } finally { await s.close(); }
});
// The first button to press differs by phone: each student must see the pictures for the phone in hand.
const ip = v => `Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ${v} Mobile/15E148 Safari/604.1`;
const droid = "Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";
for (const [name, ua, lesson, first, w, h, lang] of [["Safari 27", ip("Version/27.0"), "ios", "i-m27", 320, 640, "ar"], ["Safari 26", ip("Version/26.1"), "ios", "i-m26", 390, 844, "en"], ["Safari 18", ip("Version/18.5"), "ios", "i-old", 390, 660, "ar"], ["Chrome on iPhone", ip("CriOS/143.0.0.0"), "ios", "i-chr", 390, 844, "ar"], ["another iPhone browser", ip("FxiOS/140.0"), "ios", "i-any", 844, 390, "ar"], ["Android", droid, "and", "a-bar", 360, 740, "en"]])
  test(`${name}: the home screen lesson starts with the button this phone has, and every picture fits`, async () => {
    const s = await start("student", w, h, lang, { userAgent: ua, tour: false }), p = s.page; try {
      await p.evaluate(() => HX.tour.open()); await p.waitForSelector(T);
      const L = await p.evaluate(() => HX.tour.faq("كيف أضيف الموقع إلى الشاشة الرئيسية؟", "student").length); assert.equal(L, 1);
      await p.locator(T + ' [data-b="x"]').first().tap(); await p.waitForSelector(".nu-tour", { state: "detached" });
      for (const k of ["pk", lesson]) {
        await p.evaluate(k => HX.tour.lesson(k), k); await p.waitForSelector(T + ".pic"); const src = [];
        for (;;) { await check(p, k); src.push(await p.locator(T + " .nu-tr-f img").first().getAttribute("src")); if (!await p.locator(T + ' [data-b="n"]').count()) break; await hit(p, T + ' [data-b="n"]'); }
        if (k === lesson) assert.ok(src[0].includes(`/${first}-${lang}.`), src[0]); else assert.equal(src.some(x => x.includes("p-cloud")), ua !== droid);
        await hit(p, T + ' [data-b="x"]'); await p.waitForSelector(".nu-tour", { state: "detached" });
      }
      assert.deepEqual(s.errors, []);
    } finally { await s.close(); }
  });
test("the set-up screens open their own lesson, and closing it returns to the same screen", async () => {
  for (const [keys, title] of [[0, "فعّل البصمة الآن"], [1, "اضغط النقاط الثلاث"]]) {
    const s = await open(env, "index.html?ui=new&lang=ar", { viewport: { width: 390, height: 844 }, isMobile: true, userAgent: ip("Version/26.1"), student: { live: false }, tweak: db => { db.student.student_passkey_count = keys; } }), p = s.page; p.setDefaultTimeout(8000); try {
      await p.locator("#sgate .nu-see").tap(); await p.waitForSelector(T + ".pic"); await check(p, title); assert.ok((await p.locator(T).innerText()).includes(title), title);
      await hit(p, T + ' [data-b="x"]'); await p.waitForSelector(".nu-tour", { state: "detached" }); assert.ok(await p.locator("#sgate").isVisible()); assert.deepEqual(s.errors, []);
    } finally { await s.close(); }
  }
});
