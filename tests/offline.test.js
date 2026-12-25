// Offline support: the service worker must precache exactly the asset URLs the pages request,
// and the student page must open with no network after one online visit.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const { boot, mock } = require("./support/harness");
const ROOT = path.resolve(__dirname, "..");

const swList = () => {
  const src = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const m = src.match(/const LOCAL = \[([\s\S]*?)\];/);
  return [...m[1].matchAll(/"([^"]+)"/g)].map(x => x[1]);
};
const pageAssets = f => [...fs.readFileSync(path.join(ROOT, f), "utf8").matchAll(/(?:href|src)="([^"#:]+\?v=b\d+)"/g)].map(x => x[1]);

test("service worker precache list matches the versioned assets of index.html and staff.html", () => {
  const list = swList();
  for (const u of list) if (u !== "./") assert.ok(fs.existsSync(path.join(ROOT, u.split("?")[0])), "precached file exists: " + u);
  for (const f of ["index.html", "staff.html"]) for (const u of pageAssets(f)) assert.ok(list.includes(u), `${f} requests ${u} but sw.js does not precache it`);
});

test("student page opens offline after one online visit", async () => {
  const env = await boot();
  try {
    const ctx = await env.browser.newContext({ viewport: { width: 390, height: 844 }, locale: "ar-EG", serviceWorkers: "allow" });
    await ctx.addInitScript(() => { try { localStorage.setItem("cm_welcomed", "1"); } catch (e) {} });   // not a first visit: the tour would take the page away
    await mock.install(ctx, { loggedIn: false });
    const page = await ctx.newPage();
    await page.goto(env.srv.url + "/index.html", { waitUntil: "load" });
    await page.evaluate(() => navigator.serviceWorker.ready);
    // Wait until the install step has stored the page itself.
    await page.waitForFunction(async () => (await caches.keys()).length && !!(await caches.match("index.html")), null, { timeout: 15000 });
    await ctx.setOffline(true);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.reload({ waitUntil: "load" });
    const text = await page.locator("body").innerText();
    assert.ok(text.trim().length > 50, "page rendered content offline");
    assert.deepEqual(errors, []);
    await ctx.close();
  } finally { await env.close(); }
});
