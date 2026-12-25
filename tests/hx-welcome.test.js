// The first-visit tour (welcome/): shown once, always lets you in, follows the app's language, and never traps anyone.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open } = require("./support/harness");
let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const phone = { width: 411, height: 760 }, first = (o = {}) => open(env, "index.html?ui=new", Object.assign({ viewport: phone, loggedIn: false, first: true }, o));
const ready = p => p.waitForSelector("body.ready", { timeout: 60000 });

test("a first visit opens the tour once, and Sign in leads to «who are you»", async () => {
  const s = await first(), p = s.page; try {
    await p.waitForURL(/\/welcome\//); await ready(p); assert.match(await p.innerText("#hero"), /حاضرو/);
    await p.click("header [data-in]"); await p.waitForSelector("#chLog"); assert.ok(!/welcome/.test(p.url()));
    await p.reload(); await p.waitForSelector("#chLog"); assert.ok(!/welcome/.test(p.url()));
    await p.click("#chTour"); await p.waitForURL(/\/welcome\//); await p.goBack(); await p.waitForSelector("#chLog"); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("the tour can be left before it finishes loading", async () => {
  const s = await first(), p = s.page; try { await p.waitForURL(/\/welcome\//); await p.waitForSelector("header [data-in]"); await p.evaluate(() => document.querySelector("header [data-in]").click()); await p.waitForSelector("#chLog"); } finally { await s.close(); }
});
test("the language chosen in the tour is the app's language", async () => {
  const s = await first(), p = s.page; try {
    await p.waitForURL(/\/welcome\//); await ready(p); await p.click("#lang"); assert.equal(await p.evaluate(() => document.documentElement.dir), "ltr"); assert.match(await p.innerText("#hero"), /Hadro/);
    await p.click("header [data-in]"); await p.waitForSelector("#chLog"); assert.match(await p.innerText("#hxin"), /Who are you/);
  } finally { await s.close(); }
});
test("no tour: a link with something to open, a device without WebGL, a broken tour, the old look", async () => {
  for (const [u, o] of [["index.html?ui=new&x=1", {}], ["index.html?ui=new", { init: () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : g.call(this, k, ...a); }; } }]]) {
    const s = await open(env, u, Object.assign({ viewport: phone, loggedIn: false, first: true }, o)); try { await s.page.waitForSelector("#chLog"); assert.ok(!/welcome/.test(s.page.url())); } finally { await s.close(); }
  }
  const s = await first({ loggedIn: false, ui: null }); try { await s.page.waitForURL(/\/welcome\//); await s.ctx.route(/story\.js/, r => r.abort()); await s.page.reload(); await s.page.waitForSelector("#chLog"); } finally { await s.close(); }
  const o = await open(env, "index.html", { viewport: phone, loggedIn: false, first: true }); try { await o.page.waitForTimeout(1200); assert.ok(process.env.HADRO_UI === "new" || !/welcome/.test(o.page.url())); } finally { await o.close(); }
});
