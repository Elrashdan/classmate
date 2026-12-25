// The first visit: Hader asks who you are, then each group has its own way: its welcome, then its sign in. Nobody sees a sign in first.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open } = require("./support/harness");
let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const phone = { width: 411, height: 760 }, first = (o = {}, f = "index.html") => open(env, f + "?ui=new", Object.assign({ viewport: phone, loggedIn: false, first: true }, o));
const ready = p => p.waitForSelector("body.ready", { timeout: 60000 }), asked = p => p.waitForSelector("#hxin.hello.on");
const inside = async p => { const h = await p.waitForSelector(".lp-f", { state: "attached" }), f = await h.contentFrame(); await p.waitForSelector(".lp", { state: "detached", timeout: 40000 }); return f; };   // the next screen opens under the corridor
const leave = async p => { const f = await inside(p); await f.evaluate(() => document.querySelector("header [data-in]").click()); await p.waitForSelector("#code"); await p.waitForSelector(".lp-f", { state: "detached" }); };

test("whichever page is opened first, Hader's question comes before any sign in", async () => {
  for (const f of ["index.html", "staff.html", "pg.html"]) { const s = await first({ init: () => { window.__f = 0; new MutationObserver(() => { if (document.querySelector("#lgEmail,#aEmail,#code")) sessionStorage.setItem("saw", "1"); }).observe(document, { childList: true, subtree: true }); } }, f), p = s.page; try {
    await asked(p); assert.match(await p.innerText("#hxin .hxin-b"), /أنا حاضر[\s\S]*وأنت؟/); assert.equal(await p.locator("#hxin .hxin-role").count(), 3); assert.equal(await p.evaluate(() => sessionStorage.getItem("saw")), null, f); assert.deepEqual(s.errors, []);
  } finally { await s.close(); } }
});
test("staff and postgraduates: their own welcome, their own sign in, and Back asks again", async () => {
  const s = await first(), p = s.page; try {
    for (const [r, field] of [["staff", "#lgEmail"], ["pg", "#aEmail"]]) {
      await asked(p); await p.click(`[data-role=${r}]`); let f = await inside(p); assert.ok(p.url().includes(r + ".html")); for (let i = 0; i < 3; i++) await f.click(".hd-intro [data-n]");
      await f.waitForSelector(".hd-intro", { state: "detached" }); assert.ok(await f.locator(field).isVisible()); await p.reload(); await p.waitForSelector(field); assert.equal(await p.locator(".hd-intro").count(), 0);
      await p.click("#chBack");
    }
    await asked(p); assert.equal(await p.evaluate(() => localStorage.getItem("cm_role")), null); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("a student: the story once, then the student sign in, on later visits too", async () => {
  const s = await first(), p = s.page; try {
    await asked(p); await p.click("#chUg"); const f = await inside(p); await ready(f); assert.match(await f.innerText("#hero"), /حاضرو/);
    await leave(p); assert.ok(!/welcome/.test(p.url())); await p.reload(); await p.waitForSelector("#code");
    await p.click("#chTour"); await leave(p); await p.click("#chBack"); await asked(p); await p.click("#chUg"); await p.waitForSelector("#code"); assert.ok(!/welcome/.test(p.url())); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("the language chosen in the story is the app's language", async () => {
  const s = await first(), p = s.page; try {
    await asked(p); await p.click("#chUg"); const f = await inside(p); await ready(f); await f.click("#lang"); assert.equal(await f.evaluate(() => document.documentElement.dir), "ltr"); assert.match(await f.innerText("#hero"), /Hadro/);
    await leave(p); await p.waitForFunction(() => document.documentElement.lang === "en" && document.querySelector("#code")); assert.match(await p.innerText("#hxin"), /Student sign in/);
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
    await p.waitForSelector("#code"); assert.equal(await p.locator("#hxin .half, #hxin canvas").count(), 0); assert.match(await p.getAttribute("#hxin .hxin-r", "src"), /h-glance/);
    await p.evaluate(() => document.body.insertAdjacentHTML("beforeend", HXIN.gate({ cur: "push", t: "t", p: "p", act: "", at: 2, tot: 2 }))); await p.waitForFunction(() => document.querySelector("#sgate .half").naturalWidth);
    assert.ok(await p.evaluate(() => { const f = document.querySelector("#sgate .half").getBoundingClientRect(); return [...document.querySelectorAll("#sgate .hxin-b, #sgate .hxin-w")].some(b => { const r = b.getBoundingClientRect(); return r.top < f.bottom && r.bottom > f.bottom && r.left < f.right && r.right > f.left; }); }), "covered " + viewport.width);
  } finally { await s.close(); } }
});
test("no loading screen between the question and the welcome: the corridor plays at once and stays until the next screen is whole", async () => {
  for (const r of ["staff", "pg", "stu"]) { const s = await first(), p = s.page; try {
    await asked(p); await s.ctx.route(/staff\.js|pg\.js|hd\.js|story\.js/, async x => { await new Promise(k => setTimeout(k, 1500)); await x.continue(); });
    await p.click(r === "stu" ? "#chUg" : `[data-role=${r}]`); assert.ok(await p.locator(".lp .lp-h img").evaluate(i => i.complete && i.naturalWidth > 0), "the scene needs no loading");
    const gap = await p.evaluate(() => new Promise(done => { let bad = 0; const t = setInterval(() => { const c = document.querySelector(".lp"), f = document.querySelector(".lp-f"); if (c) return; clearInterval(t); const d = f && f.contentDocument, ld = d && [...d.querySelectorAll("#ld,.hd-loader")].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden" && +getComputedStyle(e).opacity > .05); done(d && !ld.length && !!d.querySelector(".hd-intro .hdi-art img, #hero")); }, 20); }));
    assert.ok(gap, r); assert.deepEqual(s.errors, []);
  } finally { await s.close(); } }
});
test("inside the corridor's page: Back asks again, and a sign in opens the page on its own", async () => {
  const s = await first(), p = s.page; try {
    await asked(p); await p.click("[data-role=staff]"); await inside(p); await p.goBack(); await p.waitForSelector(".lp-f", { state: "detached" }); assert.ok(await p.locator("#chUg").isVisible()); assert.equal(await p.evaluate(() => localStorage.getItem("cm_role")), null);
    await p.click("[data-role=staff]"); const f = await inside(p); for (let i = 0; i < 3; i++) await f.click(".hd-intro [data-n]"); await f.fill("#lgEmail", "a@b.co"); await f.fill("#lgPass", "secret12"); await f.click("#lgPwGo");
    await p.waitForSelector("#hxin", { state: "detached", timeout: 15000 }); await p.waitForFunction(() => !document.querySelector(".lp-f") && document.querySelector(".nu-app")); assert.match(p.url(), /staff\.html/); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("every welcome and sign in is in the student story's world and colours, light even on a dark phone", async () => {
  const L = [["index.html", "", ".hello.on"], ["staff.html", "staff", ".hd-intro"], ["pg.html", "pg", ".hd-intro"], ["index.html", "stu", "#code", 1], ["staff.html", "staff", "#lgEmail", 1], ["pg.html", "pg", "#aEmail", 1]];
  await Promise.all(L.map(async ([f, r, q, seen]) => { const s = await first({ first: !seen, init: new Function(`localStorage.setItem("cm_theme","dark");localStorage.setItem("cm_role","${r}");if(!"${r}")localStorage.removeItem("cm_role");${seen ? `localStorage.setItem("cm_seen_${r}","1");` : ""}`) }, f), p = s.page; try {
    await p.waitForSelector(q); await p.waitForFunction(() => document.querySelector(".wld .scn img").naturalWidth > 0);
    const c = await p.evaluate(() => { const w = document.querySelector(".hd-intro.wld") || document.querySelector(".hxin.wld"), g = getComputedStyle(w), b = getComputedStyle(w.querySelector(".hxin-f,.hxi-f")), i = w.querySelector("input"); return [g.getPropertyValue("--nu-accent").trim(), b.backgroundColor, b.borderTopColor, i ? getComputedStyle(i).backgroundColor : "rgb(255, 255, 255)", document.documentElement.scrollWidth <= innerWidth]; });
    assert.deepEqual(c, ["#c8f23a", "rgb(255, 255, 255)", "rgb(20, 21, 25)", "rgb(255, 255, 255)", true], f + r); assert.deepEqual(s.errors, []);
  } finally { await s.close(); } }));
});
