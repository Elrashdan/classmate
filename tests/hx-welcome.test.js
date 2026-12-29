// Whoever is signed out: Hader asks who you are, then each group has its own way: its welcome, then its sign in. Nobody sees a sign in first.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady } = require("./support/harness");
let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const phone = { width: 411, height: 760 }, first = (o = {}, f = "index.html") => open(env, f + "?ui=new", Object.assign({ viewport: phone, loggedIn: false, first: true }, o));
const ready = p => p.waitForSelector("body.ready", { timeout: 60000 }), asked = p => p.waitForSelector("#hxin.hello.on");
const inside = async p => { const h = await p.waitForSelector(".lp-f", { state: "attached" }), f = await h.contentFrame(); await p.waitForSelector(".lp", { state: "detached", timeout: 40000 }); return f; };   // the next screen opens under the corridor
const leave = async p => { const f = await inside(p); await f.evaluate(() => document.querySelector("header [data-in]").click()); await p.waitForSelector("#code"); await p.waitForSelector(".lp-f", { state: "detached" }); };
const staffStory = async f => { const h = await f.waitForSelector(".lp-k", { state: "attached" }), k = await h.contentFrame(); await ready(k); return k; };   // the staff and postgraduate stories play over their sign in

test("whichever page is opened first, Hader's question comes before any sign in", async () => {
  for (const f of ["index.html", "staff.html", "pg.html"]) { const s = await first({ init: () => { window.__f = 0; new MutationObserver(() => { if (document.querySelector("#lgEmail,#aEmail,#code")) sessionStorage.setItem("saw", "1"); }).observe(document, { childList: true, subtree: true }); } }, f), p = s.page; try {
    await asked(p); assert.match(await p.innerText("#hxin .hxin-b"), /أنا حاضر[\s\S]*وأنت؟/); assert.equal(await p.locator("#hxin .hxin-role").count(), 3); assert.equal(await p.evaluate(() => sessionStorage.getItem("saw")), null, f); assert.deepEqual(s.errors, []);
  } finally { await s.close(); } }
});
test("staff and postgraduates: their own welcome, their own sign in, and Back asks again", async () => {
  const s = await first(), p = s.page; try {
    for (const [r, field] of [["staff", "#lgEmail"], ["pg", "#aEmail"]]) {
      await asked(p); await p.click(`[data-role=${r}]`); const f = await inside(p); assert.ok(p.url().includes(r + ".html"));
const k = await staffStory(f); assert.match(await k.innerText("#hero"), r === "pg" ? /بوابة الدراسات العليا/ : /حاضرو/); await k.evaluate(() => document.querySelector("header [data-in]").click()); await f.waitForSelector(".lp-k", { state: "detached" });
      assert.ok(await f.locator(field).isVisible()); await p.reload(); await p.waitForSelector(field); assert.equal(await p.locator(".hd-intro,.lp-k").count(), 0);
      await p.click("#chBack");
    }
    await asked(p); assert.equal(await p.evaluate(() => localStorage.getItem("cm_role")), null); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("a student: the story, then the student sign in; a reload stays there, Back asks again and the story plays again", async () => {
  const s = await first(), p = s.page; try {
    await asked(p); await p.click("#chUg"); let f = await inside(p); await ready(f); assert.match(await f.innerText("#hero"), /حاضرو/);
    await leave(p); assert.ok(!/welcome/.test(p.url())); await p.reload(); await p.waitForSelector("#code");
    await p.click("#chTour"); await leave(p); await p.click("#chBack"); await asked(p); await p.click("#chUg"); f = await inside(p); await ready(f); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("signed out means the question, on any visit: opened again, an old visitor, an ended session, after signing out", async () => {
  const old = () => { for (const k of ["cm_welcomed", "cm_seen_stu", "cm_seen_staff", "cm_seen_pg"]) localStorage.setItem(k, "1"); };
  for (const [f, r] of [["index.html", "stu"], ["staff.html", "staff"], ["pg.html", "pg"]]) { const s = await first({ init: new Function(`(${old})();if(!sessionStorage.getItem("once")){sessionStorage.setItem("once","1");localStorage.setItem("cm_role","${r}")}`) }, f); try {
    await asked(s.page); await s.page.goto(env.srv.url + "/" + f + "?ui=new"); await asked(s.page); assert.deepEqual(s.errors, []);
  } finally { await s.close(); } }
  let s = await open(env, "staff.html?ui=new", { viewport: { width: 1169, height: 720 }, first: true }); try { await staffReady(s.page); assert.match(s.page.url(), /staff\.html/);
    await s.page.evaluate(() => document.querySelector("#out").click()); await asked(s.page); assert.ok(!/staff/.test(s.page.url())); } finally { await s.close(); }
  s = await open(env, "index.html?ui=new", { viewport: phone, loggedIn: false, first: true, student: true }); try { const p = s.page; await p.waitForFunction(() => document.querySelector("[data-stab]")); assert.equal(await p.locator("#hxin").count(), 0);
    await p.evaluate(() => document.querySelector("#out").click()); await asked(p); } finally { await s.close(); }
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
test("Hader is never cut at the waist in the open: whole beside a sign in and in the set-up steps, at one size", async () => {
  for (const viewport of [phone, { width: 1169, height: 720 }]) { const s = await open(env, "index.html?ui=new", { viewport, loggedIn: false, init: () => { localStorage.setItem("cm_role", "stu"); } }), p = s.page; try {
    await p.waitForSelector("#code"); assert.equal(await p.locator("#hxin .half, #hxin canvas").count(), 0); assert.match(await p.getAttribute("#hxin .hxin-r", "src"), /h-glance/);
    const H = []; for (const cur of ["pk", "push"]) { await p.evaluate(cur => { const g = document.querySelector("#sgate"); if (g) g.remove(); document.body.insertAdjacentHTML("beforeend", HXIN.gate({ cur, t: "t", p: "p", act: "", at: 1, tot: 2 })); }, cur); await p.waitForFunction(() => document.querySelector("#sgate .hxin-r").naturalWidth); assert.equal(await p.locator("#sgate .half").count(), 0); H.push(await p.locator("#sgate .hxin-r").evaluate(e => [e.naturalWidth, Math.round(e.getBoundingClientRect().height)].join())); }
    assert.equal(H[0], H[1], "Hader keeps one size between the set-up steps");
  } finally { await s.close(); } }
});
test("no loading screen between the question and the welcome: the corridor plays at once and stays until the next screen is whole", async () => {
  for (const r of ["staff", "pg", "stu"]) { const s = await first(), p = s.page; try {
    await asked(p); await s.ctx.route(/staff\.js|pg\.js|hd\.js|story\.js/, async x => { await new Promise(k => setTimeout(k, 1500)); await x.continue(); });
    await p.click(r === "stu" ? "#chUg" : `[data-role=${r}]`); await p.waitForTimeout(150); assert.equal((await p.evaluate(() => HXL.beat())).hader, true, "the scene needs no loading");
    const gap = await p.evaluate(() => new Promise(done => { let bad = 0; const t = setInterval(() => { const c = document.querySelector(".lp"), f = document.querySelector(".lp-f"); if (c) return; clearInterval(t); const d = f && f.contentDocument, ld = d && [...d.querySelectorAll("#ld,.hd-loader")].filter(e => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden" && +getComputedStyle(e).opacity > .05); done(d && !ld.length && (!!d.querySelector(".hd-intro .hdi-art img, #hero") || !!d.querySelector(".lp-k") && d.querySelector(".lp-k").contentDocument.body.matches(".ready"))); }, 20); }));
    assert.ok(gap, r); assert.deepEqual(s.errors, []);
  } finally { await s.close(); } }
});
test("the corridor is light enough for a phone: little drawing memory, and it keeps running while the page is busy", async () => {
  const s = await first({ viewport: { width: 360, height: 706 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }), p = s.page; try {
    await asked(p); await p.waitForTimeout(600); const c = await s.ctx.newCDPSession(p); let L = []; await c.send("DOM.enable"); c.on("LayerTree.layerTreeDidChange", e => { if (e.layers) L = e.layers; }); await c.send("LayerTree.enable");
    await s.ctx.route(/story\.js/, async x => { await new Promise(k => setTimeout(k, 2500)); await x.continue().catch(() => {}); }); await p.tap("#chUg"); await p.waitForTimeout(700);
    const mb = L.filter(l => l.drawsContent).reduce((a, l) => a + l.width * l.height * 36 / 1e6, 0); assert.ok(mb > 5 && mb < 200, "layers " + Math.round(mb) + " MB");   // it was 780, and phones dropped Hader and half the lines
    const n = await p.evaluate(async () => { const a = await HXL.beat(), t = performance.now(); while (performance.now() - t < 900); const b = await HXL.beat(); return b.n - a.n; }); assert.ok(n > 8, "drew " + n + " while the page was busy"); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("the corridor still plays where a worker cannot draw, or its script does not arrive", async () => {
  let s = await first({ init: () => { delete window.OffscreenCanvas; } }), p = s.page; try { await asked(p); await p.click("#chUg"); await p.waitForFunction(async () => { const b = await HXL.beat(); return b && b.hader && b.n > 3; }); await ready(await inside(p)); assert.deepEqual(s.errors, []); } finally { await s.close(); }
  s = await first(); p = s.page; try { await s.ctx.route(/corridor\.js/, r => r.abort()); await p.reload(); await asked(p); await p.click("#chUg"); await ready(await inside(p)); } finally { await s.close(); }
});
test("inside the corridor's page: Back asks again, and a sign in opens the page on its own", async () => {
  const s = await first(), p = s.page; try {
    await asked(p); await p.click("[data-role=staff]"); await inside(p); await p.goBack(); await p.waitForSelector(".lp-f", { state: "detached" }); assert.ok(await p.locator("#chUg").isVisible()); assert.equal(await p.evaluate(() => localStorage.getItem("cm_role")), null);
    await p.click("[data-role=staff]"); const f = await inside(p); await (await staffStory(f)).click("header [data-in]"); await f.waitForSelector(".lp-k", { state: "detached" }); await f.fill("#lgEmail", "a@b.co"); await f.fill("#lgPass", "secret12"); await f.click("#lgPwGo");
    await p.waitForSelector("#hxin", { state: "detached", timeout: 15000 }); await p.waitForFunction(() => !document.querySelector(".lp-f") && document.querySelector(".nu-app")); assert.match(p.url(), /staff\.html/); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("every welcome and sign in is in the student story's world and colours, light even on a dark phone", async () => {
  const L = [["index.html", "", ".hello.on"], ["pg.html", "pg", ".hd-intro", 2], ["index.html", "stu", "#code", 1], ["staff.html", "staff", "#lgEmail", 1], ["pg.html", "pg", "#aEmail", 1]];
  await Promise.all(L.map(async ([f, r, q, seen]) => { const s = await first({ first: seen !== 1, init: new Function(`${seen === 2 ? `sessionStorage.setItem("cm_at","${r}+");HTMLCanvasElement.prototype.getContext=(g=>function(k,...a){return /webgl/.test(k)?null:g.call(this,k,...a)})(HTMLCanvasElement.prototype.getContext);` : ""}localStorage.setItem("cm_theme","dark");localStorage.setItem("cm_role","${r}");if(!"${r}")localStorage.removeItem("cm_role");${seen ? `localStorage.setItem("cm_seen_${r}","1");` : ""}`) }, f), p = s.page; try {
    await p.waitForSelector(q); await p.waitForFunction(() => document.querySelector(".wld .scn img").naturalWidth > 0);
    const c = await p.evaluate(() => { const w = document.querySelector(".hd-intro.wld") || document.querySelector(".hxin.wld"), g = getComputedStyle(w), b = getComputedStyle(w.querySelector(".hxin-f,.hxi-f")), i = w.querySelector("input"); return [g.getPropertyValue("--nu-accent").trim(), b.backgroundColor, b.borderTopColor, i ? getComputedStyle(i).backgroundColor : "rgb(255, 255, 255)", document.documentElement.scrollWidth <= innerWidth]; });
    assert.deepEqual(c, ["#c8f23a", "rgb(255, 255, 255)", "rgb(20, 21, 25)", "rgb(255, 255, 255)", true], f + r); assert.deepEqual(s.errors, []);
  } finally { await s.close(); } }));
});
