// Windows and pop-up lists: no control may keep the browser's own raw look, and nothing sits outside its field.
const test = require("node:test"), assert = require("node:assert");
const { boot, open, staffReady } = require("./support/harness");
let env; test.before(async () => { env = await boot(); }); test.after(() => env.close());
const SIZES = { small: { width: 320, height: 640 }, phone: { width: 390, height: 844 }, tablet: { width: 834, height: 1194 }, desktop: { width: 1440, height: 900 } };
async function newCourse(size, lang) {
  const s = await open(env, "staff.html?ui=old", { viewport: SIZES[size], feed: true, init: lang === "en" ? () => localStorage.setItem("cm_lang", "en") : undefined, tweak: db => { db.me = { role: "admin" }; if (db.feed) db.feed.admin = { requests: 0, tickets: 0 }; } });
  await staffReady(s.page); await s.page.evaluate(() => { const b = document.createElement("a"); b.dataset.sgo = "newc"; document.querySelector(".app").append(b); b.click(); b.remove(); }); await s.page.waitForSelector(".sht.on .spick-in"); await s.page.waitForTimeout(350); return s;
}
for (const size of Object.keys(SIZES)) for (const lang of ["ar", "en"]) test(`new course · ${size} · ${lang}: the microphone is inside the search field and the regulation list is one clear row per course`, async () => {
  const s = await newCourse(size, lang), p = s.page;
  try {
    await p.locator(".spick-in").click(); await p.waitForTimeout(250);
    const m = await p.evaluate(() => { const R = e => e.getBoundingClientRect(), i = R(document.querySelector(".spick-in")), mic = R(document.querySelector(".spick .mic-s")), L = document.querySelector(".spick-l"), l = R(L), o = [...L.querySelectorAll(".spick-o")], a = R(o[0]), b = R(o[1]), c = getComputedStyle(o[1]), sh = R(document.querySelector(".sht.on"));
      return { mic: mic.top >= i.top - 1 && mic.bottom <= i.bottom + 1 && mic.left >= i.left && mic.right <= i.right, n: o.length, h: a.height, below: b.top >= a.bottom - 1, wide: a.width > l.width * .85, raw: /outset|inset/.test(c.borderTopStyle), under: l.top >= i.bottom - 1, side: l.left >= sh.left && l.right <= sh.right, own: L.scrollHeight > L.clientHeight + 1 && l.height <= 340, name: o[0].querySelector("b") && o[0].querySelector("b").innerText, code: o[0].querySelector("small") && o[0].querySelector("small").innerText, page: document.documentElement.scrollWidth - innerWidth }; });
    assert.deepEqual([m.mic, m.below, m.wide, m.raw, m.under, m.side, m.own, m.page], [true, true, true, false, true, true, true, 0]); assert.ok(m.n > 5); assert.ok(m.h >= 44); assert.ok(m.name && !/\d{5}/.test(m.name), "name " + m.name); assert.match(m.code, /\d{5}/);
    await p.locator(".spick-o").nth(1).click(); await p.waitForTimeout(250); assert.ok(await p.locator("#ncSave").isEnabled());
    const k = await p.evaluate(() => { const e = document.querySelector("#ncInfo"), c = getComputedStyle(e); return { shown: e.checkVisibility(), pad: parseFloat(c.paddingTop), closed: !document.querySelector(".spick-l").checkVisibility() }; }); assert.ok(k.shown && k.closed && k.pad >= 10, JSON.stringify(k));
    await p.locator(".spick-in").click(); await p.waitForTimeout(150); assert.ok(await p.locator(".spick-o").count() > 5, "pressing the field again shows every course, not only the chosen one"); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
