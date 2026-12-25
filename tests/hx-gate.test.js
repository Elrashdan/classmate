// The way in: who are you, sign in (student and staff), sign up by the form, a new password, moving the account.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open } = require("./support/harness");
const { pressAll } = require("./support/press");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const SIZES = { small: { width: 320, height: 640 }, phone: { width: 390, height: 844 }, tablet: { width: 834, height: 1194 }, side: { width: 844, height: 390 }, desktop: { width: 1440, height: 900 } };
async function at(page, size = "phone", o = {}) {
  const s = await open(env, page + "?ui=new", { viewport: SIZES[size], loggedIn: false, failRpc: o.failRpc, init: o.en ? () => localStorage.setItem("cm_lang", "en") : undefined, tweak: o.tweak });
  await s.page.waitForSelector("#hxin"); await skip(s.page); return s;
}
const skip = async p => { for (let i = 0; i < 6 && await p.locator(".hd-intro:visible").count(); i++) { await p.keyboard.press("Escape"); await p.waitForTimeout(250); } };
async function to(p, step) {   // the student page: choose → login / reg / reset
  if (step === "choose") return;
  await p.click("#chUg"); await p.waitForSelector("#code"); if (step === "reg") { await p.click("#tReg"); await p.waitForSelector("#rfOpen"); }
  if (step === "reset") { await p.click("#rsOpen"); await p.waitForSelector("#rsCode"); }
}
test("who are you: Hader asks, with three doors", async () => {
  const s = await at("index.html"), p = s.page; try { assert.equal(await p.locator("#hxin .hxin-role").count(), 3); await to(p, "login"); assert.ok(await p.locator("#hxin #pass").isVisible()); await p.click("#chBack"); await p.waitForSelector(".hello.on"); await to(p, "reg"); assert.match(await p.innerText("#hxin"), /استمارة/); assert.deepEqual(s.errors, []); } finally { await s.close(); }
});
test("a tap right after the page opens is not lost", async () => {
  const s = await open(env, "index.html?ui=new", { viewport: SIZES.phone, loggedIn: false }), p = s.page;
  try { await p.evaluate(() => { Object.defineProperty(performance, "now", { value: () => 100 }); }); await p.waitForSelector("#chUg"); await p.click("#chUg"); assert.ok(await p.locator("#code").isVisible()); } finally { await s.close(); }
});
test("student sign in: an empty form says what is missing, a wrong one says so and keeps the code", async () => {
  const s = await at("index.html", "phone", { failRpc: ["student_login"] }), p = s.page; try { await to(p, "login"); await p.click("#go"); await p.waitForSelector("#hxin .msg.bad"); await p.fill("#code", "122400100"); await p.fill("#pass", "secret1"); await p.click("#go"); await p.waitForTimeout(500); assert.ok(await p.locator("#hxin .msg.bad").isVisible()); assert.equal(await p.inputValue("#code"), "122400100"); } finally { await s.close(); }
});
test("a forgotten password: the ways to confirm are there and Back returns to sign in", async () => {
  const s = await at("index.html"), p = s.page; try { await to(p, "reset"); assert.ok(await p.locator("#rsReq").isVisible()); await p.locator("#hxin header #rsBack").click(); await p.waitForSelector("#code"); } finally { await s.close(); }
});
test("staff sign in: its own way in with no other group in it, the fields, first time, forgotten password and asking for an account", async () => {
  const s = await at("staff.html"), p = s.page; try {
    assert.equal(await p.locator('#hxin .hxin-f a[href], #hxin .hxin-who').count(), 0); assert.ok(await p.locator("#hxin header #chBack").isVisible());
    await p.click("#lgPwGo"); await p.waitForSelector("#hxin .msg.bad"); await p.click("#lgForgot"); await p.waitForSelector("#lgNew2"); await p.locator("#hxin #lgBack").click(); await p.waitForSelector("#lgPass");
    await p.click("#lgFirst"); await p.waitForSelector("#lgNew2"); await p.locator("#hxin #lgBack").click(); await p.click("#lgReq"); await p.waitForSelector("#rqName"); await p.locator("#hxin #lgBack").click(); await p.waitForSelector("#lgPass"); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("the old look keeps its own way in", async () => {
  for (const f of ["index.html", "staff.html"]) { const s = await open(env, f, { viewport: SIZES.phone, loggedIn: false }); try { await s.page.waitForTimeout(900); assert.equal(await s.page.locator("#hxin").count(), 0); } finally { await s.close(); } }
});
const STEPS = [["index.html", "choose"], ["index.html", "login"], ["index.html", "reg"], ["index.html", "reset"], ["staff.html", "pass"], ["staff.html", "setpw"], ["staff.html", "req"]];
const stepIn = async (p, f, k) => { if (f === "index.html") return to(p, k); if (k === "setpw") await p.click("#lgFirst"); if (k === "req") await p.click("#lgReq"); await p.waitForTimeout(150); };
for (const size of Object.keys(SIZES)) test(`${size}: nothing is cut, small or off the screen, in both languages`, async () => {
  for (const en of [false, true]) for (const [f, k] of STEPS) { const s = await at(f, size, { en }), p = s.page; try { await stepIn(p, f, k);
    const bad = await p.evaluate(desk => { const o = [], M = document.querySelector("#hxin"), W = innerWidth; if (document.documentElement.scrollWidth > W) o.push("page scrolls sideways");
      M.querySelectorAll("button,input:not([type=file],[type=hidden]),a").forEach(b => { const r = b.getBoundingClientRect(); if (!b.checkVisibility() || !r.width) return; if (r.left < -1 || r.right > W + 1) o.push("off: " + b.textContent.trim().slice(0, 20)); if (r.height < (desk ? 36 : 44) - .5) o.push(`low ${Math.round(r.height)}: ` + b.id + b.className + " " + b.textContent.trim().slice(0, 20)); if (b.scrollWidth > b.clientWidth + 1 && b.tagName !== "INPUT") o.push("cut: " + b.textContent.trim().slice(0, 30)); });
      M.querySelectorAll("*").forEach(e => { if (e.children.length || !e.textContent.trim() || !e.checkVisibility()) return; const f = parseFloat(getComputedStyle(e).fontSize); if (f < 11) o.push(`tiny ${f}: ` + e.textContent.trim().slice(0, 20)); }); return [...new Set(o)].slice(0, 10); }, size === "desktop"); assert.deepEqual(bad, [], f + " " + k + (en ? " en" : ""));
    if (en) { const ar = await p.evaluate(() => { const w = document.createTreeWalker(document.querySelector("#hxin"), 4), o = []; while (w.nextNode()) { const n = w.currentNode; if (/[\u0621-\u064A]/.test(n.data) && !n.parentElement.closest("[data-keep]") && n.parentElement.checkVisibility()) o.push(n.data.trim().slice(0, 50)); } return [...new Set(o)]; }); assert.deepEqual(ar, [], f + " " + k + " left in Arabic"); }
    assert.deepEqual(s.errors, []); } finally { await s.close(); } }
});

// The steps after signing in: turn the fingerprint on, notices, account ready; and an account still tied to another phone.
async function inside(size, o = {}) {
  const s = await open(env, "index.html?ui=new", { viewport: SIZES[size], student: { live: false }, init: o.init, tweak: db => { db.student.student_passkey_count = o.keys ?? 0; } }); return s;
}
const lim = () => { localStorage.setItem("cm_limited", JSON.stringify({ label: "iPhone 13" })); Object.defineProperty(navigator, "userAgent", { value: "Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 Chrome/140 Mobile Safari/537.36" }); };
for (const size of ["small", "phone", "side", "desktop"]) test(`${size}: turning the fingerprint on explains why, and gives one clear button`, async () => {
  const s = await inside(size), p = s.page; try { await p.waitForSelector("#sgate .hxin", { timeout: 6000 }); assert.match(await p.innerText("#sgate"), /لماذا/); const b = await p.locator("#sgPk").boundingBox(); assert.ok(b.height >= 52); assert.equal(await p.evaluate(() => document.querySelector("#sgate").scrollWidth <= innerWidth), true); await p.locator("#sgPk").scrollIntoViewIfNeeded(); assert.ok(await p.locator("#sgPk").isEnabled()); assert.deepEqual(s.errors, []); } finally { await s.close(); }
});
test("an account tied to another phone: both phones are named and moving it is the main button", async () => {
  const s = await inside("phone", { init: lim, keys: 1 }), p = s.page; try { await p.waitForSelector("#hxin", { timeout: 6000 }); const t = await p.innerText("#hxin"); assert.match(t, /iPhone 13/); assert.ok(await p.locator("#pkLim,#mvLimGo").first().isVisible()); assert.ok(await p.locator("#hxin header #out").isVisible()); assert.deepEqual(s.errors, []); } finally { await s.close(); }
});
