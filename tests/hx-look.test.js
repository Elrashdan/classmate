// The look of the new screens as a person sees it: words never touch the edge of their box, a page has one
// unbroken background, and the pale surfaces are plain grey.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, mock } = require("./support/harness");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });
const SIZES = { phone: { width: 390, height: 844 }, tablet: { width: 834, height: 1194 }, desktop: { width: 1440, height: 900 } };
const LIVE = "44444444-4444-4444-8444-444444444444";
const running = db => { const now = Date.now(), at = d => new Date(now + d).toISOString(); db.sessions.push({ id: LIVE, course_id: mock.CID, n: 4, grp: null, radius: 80, lat: 30, lng: 31, kind: "hall", started_at: at(-6e5), ends_at: at(3e5), closed_at: null, ended: false, started_by: mock.ME });
  [0, 1, 2, 5, 6].forEach(i => db.attendance.push({ session_id: LIVE, student_code: String(122400100 + i), status: i > 4 ? "pending" : "present", makeup: false, reason: i > 4 ? "too_far:140" : "", dist: 10, at: at(-5e5) })); };
const asks = db => { db.feed.mine = [{ kind: "appeal", course_id: mock.CID, ref: mock.T1, n: 2, since: new Date().toISOString() }]; };
const show = (p, st) => p.evaluate(st => { history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); }, st);
// كل صندوق له لون أو إطار: المسافة بين كلامه وحافته 6 بكسل على الأقل
const tight = () => { const o = []; for (const e of document.querySelectorAll("#hxd *,#hxl *,#hxr *,#hxt *,dialog[open] *")) { if (!e.checkVisibility() || e.closest("svg,table,[aria-hidden=true]")) continue; const c = getComputedStyle(e), r = e.getBoundingClientRect(); if (r.width < 90 || r.height < 26) continue;
    const box = (c.backgroundColor !== "rgba(0, 0, 0, 0)" && !/, 0\)$/.test(c.backgroundColor)) || parseFloat(c.borderInlineStartWidth) > 0; if (!box || parseFloat(c.borderTopLeftRadius) < 6) continue;
    const rects = [...e.querySelectorAll("svg,img")].filter(x => x.checkVisibility()).map(x => ["icon", x.getBoundingClientRect()]), w = document.createTreeWalker(e, 4);
    while (w.nextNode()) { const t = w.currentNode; if (!t.data.trim() || t.parentElement.closest("svg") || getComputedStyle(t.parentElement).clipPath !== "none") continue; const g = document.createRange(); g.selectNodeContents(t); rects.push([t.data.trim().slice(0, 24), g.getBoundingClientRect()]); }
    const hit = rects.find(([, b]) => b.width > 2 && [b.left - r.left, r.right - b.right].some(d => d < 6 && d > -2)); if (hit) o.push(`${e.className || e.tagName} «${hit[0]}» ${Math.round(hit[1].left - r.left)}/${Math.round(r.right - hit[1].right)}`); }
  return [...new Set(o)]; };

for (const [size, viewport] of Object.entries(SIZES)) test(`${size}: words keep a distance from the edge of their box`, async () => {
  const s = await open(env, "staff.html?ui=new", { viewport, requests: true, feed: true, tweak: db => { running(db); asks(db); }, init: () => localStorage.setItem("cm_course", "11111111-1111-4111-8111-111111111111") }), p = s.page;
  try {
    await staffReady(p); const bad = {}, look = async n => { await p.waitForTimeout(450); const l = await p.evaluate(tight); if (l.length) bad[n] = l; }, away = async () => { for (let i = 0; i < 5 && await p.locator("dialog[open]").count(); i++) { await p.keyboard.press("Escape"); await p.waitForTimeout(120); } };
    await look("today");
    await p.locator('.hxd-r[data-k="appeal"]').first().click(); await p.waitForSelector(".hxr-card"); await look("requests"); await away();
    await show(p, { v: "tasks" }); await p.locator('.nu-list [data-sgo="tasks"]').click(); await look("tasks");
    await show(p, { v: "course", t: "live", sv: "live" }); await p.waitForSelector("#hxl .hxl-n"); await look("lecture");
    await p.locator("[data-sheet]").click(); await look("lecture list"); await away();
    await show(p, { v: "course", t: "reg", sv: "courses" }); await p.waitForSelector("#hxr"); await look("register");
    for (const [n, sel] of [["lectures", "[data-lecs]"], ["export", "[data-io]"]]) { await p.locator(sel).first().click(); await look(n); await away(); }
    assert.deepEqual(bad, {}); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
for (const [size, viewport] of Object.entries(SIZES)) test(`${size}: the requests page has no dark band between its tabs and its list`, async () => {
  const s = await open(env, "staff.html?ui=new", { viewport, requests: true, feed: true, tweak: asks }), p = s.page;
  try {
    await staffReady(p); await p.locator('.hxd-r[data-k="appeal"]').first().click(); await p.waitForSelector(".hxr-card"); await p.waitForTimeout(400);
    const gaps = await p.evaluate(() => { const k = [...document.querySelector("dialog.nu-page.hxr[open]").children].filter(e => e.offsetHeight && getComputedStyle(e).position !== "absolute").map(e => e.getBoundingClientRect()).sort((a, b) => a.top - b.top); return k.slice(1).map((r, i) => Math.round(r.top - k[i].bottom)).filter(g => g > 0); });
    assert.deepEqual(gaps, []);
  } finally { await s.close(); }
});
test("pale surfaces, fields and buttons are grey, not cream", async () => {
  const s = await open(env, "staff.html?ui=new", { viewport: SIZES.desktop });
  try { await staffReady(s.page); const tone = await s.page.evaluate(() => ["--nu-card-muted", "--nu-frame-inner", "--nu-border-soft"].map(k => getComputedStyle(document.documentElement).getPropertyValue(k).trim()));
    for (const h of tone) { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); assert.ok(Math.max(...c) - Math.min(...c) <= 2, h + " leans to a colour"); } } finally { await s.close(); }
});
