// The first visit: Hader asks who you are, then each group has its own way: its welcome, then its sign in. Nobody sees a sign in first.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open } = require("./support/harness");
let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const phone = { width: 411, height: 760 }, first = (o = {}, f = "index.html") => open(env, f + "?ui=new", Object.assign({ viewport: phone, loggedIn: false, first: true }, o));
const ready = p => p.waitForSelector("body.ready", { timeout: 60000 }), asked = p => p.waitForSelector("#hxin.hello.on");
const leave = async p => { await p.waitForURL(/\/welcome\//); await p.waitForSelector("header [data-in]", { state: "attached" }); await p.evaluate(() => document.querySelector("header [data-in]").click()); await p.waitForSelector("#code"); };

test("whichever page is opened first, Hader's question comes before any sign in", async () => {
  for (const f of ["index.html", "staff.html", "pg.html"]) { const s = await first({ init: () => { window.__f = 0; new MutationObserver(() => { if (document.querySelector("#lgEmail,#aEmail,#code")) sessionStorage.setItem("saw", "1"); }).observe(document, { childList: true, subtree: true }); } }, f), p = s.page; try {
    await asked(p); assert.match(await p.innerText("#hxin .hxin-b"), /أنا حاضر[\s\S]*وأنت؟/); assert.equal(await p.locator("#hxin .hxin-role").count(), 3); assert.equal(await p.evaluate(() => sessionStorage.getItem("saw")), null, f); assert.deepEqual(s.errors, []);
  } finally { await s.close(); } }
});
test("staff and postgraduates: their own welcome, their own sign in, and Back asks again", async () => {
  const s = await first(), p = s.page; try {
    for (const [r, field] of [["staff", "#lgEmail"], ["pg", "#aEmail"]]) {
      await asked(p); await p.click(`[data-role=${r}]`); await p.waitForSelector(".hd-intro"); for (let i = 0; i < 3; i++) await p.click(".hd-intro [data-n]");
      await p.waitForSelector(".hd-intro", { state: "detached" }); assert.ok(await p.locator(field).isVisible()); await p.reload(); await p.waitForSelector(field); assert.equal(await p.locator(".hd-intro").count(), 0);
      await p.click("#chBack");
    }
    await asked(p); assert.equal(await p.evaluate(() => localStorage.getItem("cm_role")), null); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("a student: the story once, then the student sign in, on later visits too", async () => {
  const s = await first(), p = s.page; try {
    await asked(p); await p.click("#chUg"); await p.waitForURL(/\/welcome\//); await ready(p); assert.match(await p.innerText("#hero"), /حاضرو/);
    await p.click("header [data-in]"); await p.waitForSelector("#code"); assert.ok(!/welcome/.test(p.url())); await p.reload(); await p.waitForSelector("#code");
    await p.click("#chTour"); await leave(p); await p.click("#chBack"); await asked(p); await p.click("#chUg"); await p.waitForSelector("#code"); assert.ok(!/welcome/.test(p.url())); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("the language chosen in the story is the app's language", async () => {
  const s = await first(), p = s.page; try {
    await asked(p); await p.click("#chUg"); await p.waitForURL(/\/welcome\//); await ready(p); await p.click("#lang"); assert.equal(await p.evaluate(() => document.documentElement.dir), "ltr"); assert.match(await p.innerText("#hero"), /Hadro/);
    await leave(p); assert.match(await p.innerText("#hxin"), /Student sign in/);
  } finally { await s.close(); }
});
test("nobody is held up: no WebGL, a broken story, a picture that does not arrive, motion off, a link with something to open, the old look", async () => {
  let s = await first({ init: () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); }; } });
  try { await asked(s.page); await s.page.click("#chUg"); await s.page.waitForSelector(".hd-intro"); await s.page.click(".hd-intro [data-n]"); await s.page.click(".hd-intro [data-n]"); await s.page.click('.hd-intro [data-a="login"]'); await s.page.waitForSelector("#code"); } finally { await s.close(); }
  s = await first(); try { await asked(s.page); await s.ctx.route(/story\.js/, r => r.abort()); await s.page.click("#chUg"); await s.page.waitForSelector("#code"); } finally { await s.close(); }
  s = await first(); try { await s.ctx.route(/hi\.webp/, r => r.abort()); await s.page.reload(); await asked(s.page); await s.page.click("[data-role=staff]"); await s.page.waitForURL(/staff\.html/); } finally { await s.close(); }
  s = await first({ init: () => localStorage.setItem("cm_hd_motion", "off") }); try { await asked(s.page); await s.page.waitForTimeout(500); const pic = () => s.page.evaluate(() => document.querySelector("canvas.hi-c").toDataURL().length), a = await pic(); await s.page.waitForTimeout(400); assert.ok(a > 9000); assert.equal(await pic(), a); } finally { await s.close(); }
  s = await open(env, "staff.html?ui=new&x=1", { viewport: phone, loggedIn: false, first: true }); try { await s.page.waitForSelector("#lgEmail", { state: "attached" }); assert.match(s.page.url(), /staff\.html/); } finally { await s.close(); }
  s = await open(env, "staff.html", { viewport: phone, loggedIn: false, first: true, ui: undefined }); try { await s.page.waitForTimeout(900); assert.ok(process.env.HADRO_UI === "new" || /staff\.html/.test(s.page.url())); } finally { await s.close(); }
});
test("Hader is never cut at the waist in the open: whole beside a sign in, or behind the edge of a box", async () => {
  for (const viewport of [phone, { width: 1169, height: 720 }]) { const s = await open(env, "index.html?ui=new", { viewport, loggedIn: false, init: () => { localStorage.setItem("cm_role", "stu"); localStorage.setItem("cm_welcomed", "1"); } }), p = s.page; try {
    await p.waitForSelector("#code"); assert.equal(await p.locator("#hxin .half, #hxin canvas").count(), 0); assert.match(await p.getAttribute("#hxin .hxin-r", "src"), /h-cheer/);
    await p.evaluate(() => document.body.insertAdjacentHTML("beforeend", HXIN.gate({ cur: "push", t: "t", p: "p", act: "", at: 2, tot: 2 }))); await p.waitForFunction(() => document.querySelector("#sgate .half").naturalWidth);
    assert.ok(await p.evaluate(() => { const f = document.querySelector("#sgate .half").getBoundingClientRect(); return [...document.querySelectorAll("#sgate .hxin-b, #sgate .hxin-w")].some(b => { const r = b.getBoundingClientRect(); return r.top < f.bottom && r.bottom > f.bottom && r.left < f.right && r.right > f.left; }); }), "covered " + viewport.width);
  } finally { await s.close(); } }
});
