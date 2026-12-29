// The new frame: the two main jobs (attendance, assignments) are one tap away on every screen and size.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, studentReady } = require("./support/harness");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });

const SIZES = { phone: { width: 390, height: 844 }, tablet: { width: 834, height: 1194 }, desktop: { width: 1440, height: 900 } };
const go = (page, st) => page.evaluate(st => { history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); }, st);
const item = (page, name) => page.locator(".nu-nav a:visible", { hasText: name });
const current = page => page.locator(".nu-nav a[aria-current=page]:visible").innerText().catch(() => "");
async function staff(viewport, o = {}) { const s = await open(env, "staff.html?ui=new", { viewport, ...o }); await staffReady(s.page); return s; }
async function student(viewport, o = {}) { const s = await open(env, "index.html?ui=new", { viewport, loggedIn: false, student: true, ...o }); await studentReady(s.page); return s; }

for (const [size, vp] of Object.entries(SIZES)) {
  test(`staff · ${size}: assignments and starting a lecture are one tap from every screen`, async () => {
    const s = await staff(vp);
    try {
      for (const st of [{ v: "home" }, { v: "courses" }, { v: "timetable" }, { v: "profile" }, { v: "course", t: "reg" }]) {
        await go(s.page, st); await s.page.waitForTimeout(350);
        await item(s.page, "التكليفات").click();
        await s.page.waitForFunction(() => { const p = document.querySelector("#hxt"); return p && p.offsetParent && p.textContent.includes("مشروع الواجهة الداخلية"); });
        assert.match(await current(s.page), /التكليفات/, `from ${st.v}`);
        await go(s.page, st); await s.page.waitForTimeout(350);
        await item(s.page, "ابدأ").click();
        await s.page.waitForSelector(".nu-dlg.hxl-st [data-g]"); await s.page.keyboard.press("Escape"); await s.page.waitForSelector(".nu-dlg", { state: "detached" });
      }
      assert.deepEqual(s.errors, []);
    } finally { await s.close(); }
  });

  test(`student · ${size}: opens on Home, and registering attendance opens the camera with a way to type the code`, async () => {
    const s = await student(vp, { init: () => localStorage.setItem("cm_stab", "grades") });
    try {
      assert.match(await current(s.page), /الرئيسية/);
      for (const tab of ["تكليفاتي", "غيابي", "جدولي", "الرئيسية"]) {
        await item(s.page, tab).click(); await s.page.waitForTimeout(200);
        assert.match(await current(s.page), new RegExp(tab));
        await item(s.page, "حضورك").click();
        await s.page.waitForTimeout(500); if (!await s.page.locator("#stAlt:visible").count()) { await s.page.keyboard.press("Escape"); await s.page.waitForTimeout(400); }
        assert.ok(await s.page.locator("#stAlt").isVisible()); await s.page.locator("#stClose").click(); await s.page.waitForTimeout(350);
      }
      assert.deepEqual(s.errors, []);
    } finally { await s.close(); }
  });
}

test("student with no open lecture: the same button opens the attendance card", async () => {
  const s = await student(SIZES.phone, { student: { live: false } });
  try { await item(s.page, "حضورك").click(); await s.page.waitForSelector("#qrOv:not([hidden])"); } finally { await s.close(); }
});

for (const size of ["tablet"]) test(`quick actions · ${size}: every action opens what it says`, async () => {
  const s = await staff(SIZES[size]);
  try {
    const tap = async name => { await go(s.page, { v: "courses" }); await s.page.waitForTimeout(350); await s.page.locator(".nu-fab > button").click(); await s.page.locator(".nu-fab a", { hasText: name }).click(); };
    await tap("تكليف جديد"); await s.page.waitForSelector(".hxf [data-k=title]");
    await s.page.locator(".hxf [data-close]").click(); await s.page.waitForTimeout(300);
    await tap("ابدأ محاضرة"); await s.page.waitForSelector(".nu-dlg.hxl-st [data-g]"); await s.page.keyboard.press("Escape"); await s.page.waitForSelector(".nu-dlg", { state: "detached" });
    await tap("طلبات الطلبة"); await s.page.waitForSelector(".hxr .hxr-b"); await s.page.locator(".hxr-h [data-x]").click(); await s.page.waitForTimeout(300);
    await tap("اسأل حاضر"); await s.page.waitForSelector(".nu-hader[open]");
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

test("phone: what the floating button offered is still one or two taps away", async () => {
  const s = await staff(SIZES.phone);
  try {
    await go(s.page, { v: "courses" }); await s.page.waitForTimeout(300); await s.page.locator('.hxs-ha [data-sgo="requests"]').click(); await s.page.waitForSelector(".hxr .hxr-b"); await s.page.locator(".hxr-h [data-x]").click(); await s.page.waitForTimeout(300);
    await s.page.locator('.nu-nav [data-sgo="tasks"]').click(); await s.page.locator(".hxt-new:visible").click(); await s.page.waitForSelector(".hxf [data-k=title]"); assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});

test("larger screens list students, warnings, team and messages, and each opens", async () => {
  const s = await staff(SIZES.desktop);
  try {
    for (const [name, sel] of [["الطلبة", "#rosterPanel"], ["الإنذارات", "#hxs"], ["الفريق", "#teamPanel"]]) {
      await item(s.page, name).click(); await s.page.waitForFunction(q => { const p = document.querySelector(q); return p && p.offsetParent && p.textContent.trim().length > 20; }, sel);
      assert.match(await current(s.page), new RegExp(name));
    }
    await item(s.page, "الرسائل").click(); await s.page.waitForFunction(() => document.querySelector(".hc,.hcx,[id^=hc]"));
  } finally { await s.close(); }
});

test("Back returns to the previous screen and its scroll position", async () => {
  const s = await staff({ width: 390, height: 600 });
  try {
    await item(s.page, "المواد").click(); await s.page.waitForTimeout(400); await item(s.page, "التكليفات").click(); await s.page.waitForSelector(".hxt-row"); await s.page.waitForTimeout(400);
    const y = await s.page.evaluate(() => { const m = document.querySelector("#hdMain"); m.scrollTop = 160; return m.scrollTop; });
    assert.ok(y > 40, "the list is long enough to scroll");
    await s.page.evaluate(() => document.querySelector(".hxt-row").click());
    await s.page.waitForSelector("#tkVoice", { state: "attached" }); await s.page.waitForTimeout(300);
    await s.page.evaluate(() => history.back()); await s.page.waitForTimeout(700);
    assert.match(await current(s.page), /التكليفات/); assert.ok(Math.abs(await s.page.evaluate(() => document.querySelector("#hdMain").scrollTop) - y) < 4, "same place in the list");
    assert.equal(await s.page.locator("#hxt").count(), 1, "still the list of all assignments, not a course tab");
    await s.page.evaluate(() => history.back()); await s.page.waitForTimeout(500);
    assert.match(await current(s.page), /المواد/);
  } finally { await s.close(); }
});

test("Back between two screens of the bar keeps each one's own header", async () => {
  const s = await staff(SIZES.tablet);
  try {
    await item(s.page, "التكليفات").click(); await s.page.waitForTimeout(400); await item(s.page, "الطلبة").click(); await s.page.waitForTimeout(400);
    await s.page.evaluate(() => history.back()); await s.page.waitForTimeout(600);
    assert.match(await current(s.page), /التكليفات/); assert.match(await s.page.locator("header.top").innerText(), /التكليفات/);
    assert.equal(await s.page.locator(".chd .ctb:visible").count(), 0);
  } finally { await s.close(); }
});

test("a lecturer with no course gets a way forward from Start and Assignments", async () => {
  const s = await staff(SIZES.phone, { noCourses: true });
  try { for (const n of ["التكليفات", "ابدأ"]) { await item(s.page, n).click(); await s.page.waitForTimeout(400); assert.match(await s.page.locator("#hdMain").innerText(), /أضف|أنشئ|مادة/); } assert.deepEqual(s.errors, []); } finally { await s.close(); }
});

/* ---------- The rest of the frame ---------- */
// The owner's own values, light then dark. The pale greys are plain grey at the owner's word; the design file has them warmer.
const COLOURS = {
  "lime light": { accent: "#C8F23A", muted: "#EAEAEA", border: "#DEDEDE", text: "#585C66", tint: "#EFF9C8" }, "lime dark": { accent: "#C8F23A", muted: "#22262F", border: "#2B303B", text: "#9CA3AF", tint: "#1E280B" },
  "blue dark": { accent: "#7D9EFF", on: "#090A0D", tint: "#141F3D" }, "amber dark": { accent: "#FFB45E", on: "#090A0D", tint: "#2D1D08" }, "emerald dark": { accent: "#6EE7B7", on: "#090A0D", tint: "#0E291A" }
};
test("colours are the owner's in light, dark and every accent", async () => {
  const s = await staff(SIZES.phone);
  try {
    for (const [k, want] of Object.entries(COLOURS)) {
      const [acc, mode] = k.split(" "), got = await s.page.evaluate(([a, d]) => { HX.look({ accent: a, dark: d }); const c = getComputedStyle(document.documentElement), v = n => c.getPropertyValue("--nu-" + n).trim().toUpperCase(); return { accent: v("accent"), on: v("on-accent"), muted: v("card-muted"), border: v("border-soft"), text: v("ink-muted"), tint: v("accent-tint") }; }, [acc, mode === "dark"]);
      for (const p in want) assert.equal(got[p], want[p], k + " " + p);
    }
  } finally { await s.close(); }
});

test("phone: More holds the sections the bar has no room for, and each one opens", async () => {
  const s = await staff(SIZES.phone);
  try {
    for (const [name, title] of [["الطلبة", /الطلبة/], ["الإنذارات", /الإنذارات/], ["الفريق", /الفريق/]]) {
      await s.page.locator("header.top .av[data-open=acct]").click();
      await s.page.locator(".nu-more a:visible", { hasText: name }).click();
      await s.page.waitForFunction(t => new RegExp(t).test(document.querySelector("header.top .ttl").textContent), title.source);
    }
    await s.page.locator("header.top .av[data-open=acct]").click();
    for (const t of ["الإعدادات والملف الشخصي", "تسجيل الخروج"]) assert.ok(await s.page.locator(".pop.on .mi", { hasText: t }).isVisible(), t);
  } finally { await s.close(); }
});
test("larger screens: the account menu does not repeat what the side bar shows", async () => {
  const s = await staff(SIZES.desktop);
  try { await s.page.locator(".nu-foot [data-open=acct]").click(); await s.page.waitForSelector(".pop.on .mi"); assert.equal(await s.page.locator(".nu-more a:visible").count(), 0); } finally { await s.close(); }
});

for (const [size, vp] of Object.entries(SIZES)) test(`${size}: Hader opens over the screen, does what was asked, or says what he can do`, async () => {
  const s = await staff(vp);
  try {
    const call = async () => { if (size === "phone") { assert.equal(await s.page.locator(".nu-fab").isVisible(), false, "no floating button over a phone screen"); await s.page.locator("header.top .av[data-open=acct]").click(); await s.page.locator("#goProf").click(); await s.page.locator(".hxac-r[data-sgo=help]").click(); } else await s.page.locator(".nu-foot #goHelp2").click(); await s.page.waitForSelector(".nu-hader[open]"); };
    await go(s.page, { v: "courses" }); await s.page.waitForTimeout(300); await call();
    assert.equal(await s.page.locator(".nu-hader .nu-hd-a button").count(), 4);   // three jobs, and "explain the app to me"
    await s.page.locator(".nu-hader input").fill("كلام غير مفهوم"); await s.page.keyboard.press("Enter");
    await s.page.waitForFunction(() => /أستطيع/.test(document.querySelector(".nu-hader .nu-hd-t").textContent));
    await s.page.goBack(); await s.page.waitForSelector(".nu-hader", { state: "detached" });
    if (size === "phone") assert.ok(await s.page.locator("#hxac").isVisible(), "back on Settings, where it was opened"); else assert.match(await current(s.page), /المواد/);
    await call(); await s.page.locator(".nu-hader input").fill("افتح الإنذارات"); await s.page.keyboard.press("Enter");
    await s.page.waitForFunction(() => /الإنذارات/.test(document.querySelector("header.top .ttl").textContent)); assert.equal(await s.page.locator(".nu-hader[open]").count(), 0);
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
test("Hader understands the main jobs in plain Arabic", async () => {
  const s = await staff(SIZES.phone);
  try {
    const got = await s.page.evaluate(() => ["ابدأ محاضرة", "عايز أضيف تكليف جديد", "تصحيح التكليفات", "ورّيني التظلمات", "الالتماسات", "الإنذارات", "الجدول", "الطلبة", "رسايل", "start lecture", "ما الطقس؟"].map(t => HX.route(t)));
    assert.deepEqual(got, ["live", "new", "tasks", "requests", "requests", "warnings", "tt", "students", "msgs", "live", null]);
  } finally { await s.close(); }
});

test("student: Hader answers from their own data, then takes them to absence", async () => {
  const s = await student(SIZES.tablet);
  try {
    await s.page.locator(".nu-foot #helpBtn2").click(); await s.page.waitForSelector(".nu-hader[open]");
    await s.page.locator(".nu-hader input").fill("غيابي كام"); await s.page.keyboard.press("Enter");
    await s.page.waitForFunction(() => /غبت 4 مرات/.test(document.querySelector(".nu-hader .nu-hd-t").textContent));
    await s.page.locator(".nu-hader .nu-hd-a button", { hasText: "افتح غيابي" }).click();
    await s.page.waitForFunction(() => /غيابي/.test(document.querySelector(".nu-nav a[aria-current=page]").textContent));
  } finally { await s.close(); }
});

const SIDE = { width: 844, height: 390 };
for (const who of ["staff", "student"]) test(`${who} · phone on its side: the page gets most of the height and every main button is reachable`, async () => {
  const s = who === "staff" ? await staff(SIDE) : await student(SIDE);
  try {
    const m = await s.page.evaluate(() => { const r = document.querySelector(".main").getBoundingClientRect(), a = [...document.querySelectorAll(".nu-nav .nu-list a")].filter(e => e.checkVisibility()).map(e => { const b = e.getBoundingClientRect(), h = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return b.bottom <= innerHeight + 1 && b.top >= 0 && b.height >= 44 && !!h && (h === e || e.contains(h)); }); return { h: r.height, a }; });
    assert.ok(m.h >= 250, "page height " + m.h); assert.equal(m.a.length, 5); assert.ok(m.a.every(Boolean), "a button is cut or covered " + m.a);
  } finally { await s.close(); }
});

// Measured in the owner pictures: writing fields are plain white with a soft edge; the warm grey is only for assignment and grade fields.
test("writing fields and page backgrounds carry the design values, with no older yellowish tone left", async () => {
  const seen = async (p, sel) => p.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => e.checkVisibility()).map(e => { const c = getComputedStyle(e); return [e.id, c.backgroundColor, c.borderTopColor].join(" "); }), sel);
  const s = await open(env, "staff.html?ui=new", { viewport: SIZES.desktop, loggedIn: false });
  try { await s.page.waitForSelector("#lgEmail"); assert.deepEqual(await seen(s.page, "#lgEmail,#lgPass"), ["lgEmail rgb(255, 255, 255) rgb(20, 21, 25)", "lgPass rgb(255, 255, 255) rgb(20, 21, 25)"]);
    const bg = await s.page.evaluate(() => { let e = document.elementFromPoint(8, innerHeight / 2), c; while (e && /, 0\)$/.test(c = getComputedStyle(e).backgroundColor)) e = e.parentElement; return c; }); assert.equal(bg, "rgb(236, 238, 241)"); /* the paper of the drawn world */ } finally { await s.close(); }
  const t = await staff(SIZES.desktop);
  try { await go(t.page, { v: "course", t: "team", sv: "team" }); await t.page.waitForSelector("#cName");
    const b = await t.page.evaluate(() => ["#cName", "#blCode"].map(q => { const c = getComputedStyle(document.querySelector(q)); return c.backgroundColor + " " + c.borderTopColor; })); assert.deepEqual(b, Array(2).fill("rgb(255, 255, 255) rgb(222, 222, 222)")); } finally { await t.close(); }
});
test("a chosen option and the helper's field are readable, and assignment and grade fields are plain grey", async () => {
  const s = await staff(SIZES.desktop);
  const ratio = (sel) => s.page.evaluate(sel => { const e = document.querySelector(sel), n = c => c.match(/[\d.]+/g).map(Number), L = c => { const [r, g, b] = n(c).slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
    const c = getComputedStyle(e); let bg = c.backgroundColor, p = e; while (n(bg)[3] !== undefined && n(bg)[3] < .5) bg = getComputedStyle(p = p.parentElement).backgroundColor; const [a, b] = [L(c.color), L(bg)].sort((x, y) => y - x); return (a + .05) / (b + .05); }, sel);
  try {
    await go(s.page, { v: "course", t: "tasks" }); await s.page.waitForTimeout(500);
    await s.page.locator("button:visible,a:visible", { hasText: "تكليف جديد" }).first().click(); await s.page.waitForSelector(".hxf:not([data-wait]) [data-k=title]");
    for (const q of [".hxf [data-type][aria-pressed=true]", ".hxf [data-place][aria-pressed=true]", ".hxf .hxf-l"]) assert.ok(await ratio(q) >= 4.5, q + " " + await ratio(q));
    const grey = q => s.page.evaluate(q => getComputedStyle(document.querySelector(q)).backgroundColor, q);
    assert.equal(await grey(".hxf [data-k=title]"), "rgb(234, 234, 234)");
    await s.page.keyboard.press("Escape"); await go(s.page, { v: "course", t: "tasks", tk: "22222222-2222-4222-8222-222222222221" }); await s.page.waitForSelector(".hxg-in");
    assert.equal(await grey(".hxg-in"), "rgb(234, 234, 234)");
    await s.page.locator(".nu-foot #goHelp2").click(); await s.page.waitForSelector(".nu-hader[open]"); assert.ok(await ratio(".nu-hader input") >= 4.5);
  } finally { await s.close(); }
});
for (const size of ["phone", "tablet", "desktop"]) test(`${size}: notifications open beside the page, or as a sheet on the phone, and count the unread ones`, async () => {
  const s = await staff(SIZES[size], { feed: true });
  try {
    await s.page.waitForFunction(() => /2/.test((document.querySelector("#bellBtn") || {}).textContent || ""));
    await s.page.locator("#bellBtn").click(); await s.page.waitForSelector("#bellPop .bl-n"); await s.page.waitForTimeout(350);
    const m = await s.page.evaluate(() => { const p = document.querySelector("#bellPop"), r = p.getBoundingClientRect(), n = document.querySelector(".nu-nav").getBoundingClientRect(); return { unread: p.querySelectorAll(".bl-n.new").length, w: r.width, left: r.left, bottom: innerHeight - r.bottom, vw: innerWidth, bg: getComputedStyle(p).backgroundColor, small: [...p.querySelectorAll("button")].filter(b => b.checkVisibility() && b.getBoundingClientRect().height < (innerWidth < 1024 ? 44 : 40) - .5).map(b => b.id || b.className) }; });
    assert.equal(m.unread, 2); assert.equal(m.bg, "rgb(255, 255, 255)"); assert.deepEqual(m.small, []);
    if (size === "phone") { assert.ok(m.w >= m.vw - 1, "width " + m.w); assert.ok(Math.abs(m.bottom) <= 1); } else assert.ok(m.w <= 440 && m.left >= 0, JSON.stringify(m));
    await s.page.keyboard.press("Escape"); assert.equal(await s.page.locator("#bellPop:visible").count(), 0);
  } finally { await s.close(); }
});
test("loading, empty and error share one shape, and an error offers another try", async () => {
  const s = await staff(SIZES.phone);
  try {
    const r = await s.page.evaluate(() => { const d = document.createElement("div"); let n = 0; document.body.append(d); d.innerHTML = HX.loading("جارٍ تحميل التكليفات") + HX.empty({ title: "لا تكليفات", sub: "أضف أول تكليف" }) + HX.failed({ title: "تعذّر التحميل", sub: "لا يوجد اتصال", a: 'id="again"' }); d.querySelector("#again").onclick = () => n++; d.querySelector("#again").click(); const k = [...d.children]; return { n, same: k.every(e => e.classList.contains("nu-emp")), busy: k[0].getAttribute("role"), err: k[2].getAttribute("role"), t: k[2].textContent }; });
    assert.deepEqual([r.n, r.same, r.busy, r.err], [1, true, "status", "alert"]); assert.match(r.t, /حاول مرة أخرى/);
  } finally { await s.close(); }
});

// The owner's menu: a short list, and everything else lives in Settings.
for (const [size, vp] of Object.entries(SIZES)) test(`${size}: the account menu is the short list of the design, inside the screen`, async () => {
  const s = await staff(vp);
  try {
    await s.page.locator("[data-open=acct]:visible").first().click(); await s.page.waitForTimeout(350);
    const m = await s.page.evaluate(() => { const p = document.querySelector(".pop.on"), r = p.getBoundingClientRect(), b = document.querySelector(".nu-foot [data-open=acct]").getBoundingClientRect(); return { t: [...p.querySelectorAll(".mi")].filter(x => x.offsetParent).map(x => x.querySelector("span").textContent), h: Math.min(...[...p.querySelectorAll(".mi")].filter(x => x.offsetParent).map(x => x.offsetHeight)), bg: getComputedStyle(p).backgroundColor, in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, above: r.bottom <= b.top, same: Math.abs(r.left - b.left) < 2 && Math.abs(r.right - b.right) < 2 }; });
    assert.deepEqual(m.t, ["الإعدادات والملف الشخصي", "تسجيل الخروج"]); assert.ok(m.in, "inside the screen"); assert.ok(m.h >= (size === "desktop" ? 40 : 44), "row height " + m.h);
    assert.equal(m.bg, size === "tablet" ? "rgb(255, 255, 255)" : "rgb(30, 33, 40)");
    if (size === "desktop") assert.ok(m.above && m.same, "over the account button, as wide as it");
  } finally { await s.close(); }
});
test("Settings holds appearance, language, password, help and about, and each one opens", async () => {
  const s = await staff(SIZES.phone);
  const settings = async () => { await s.page.locator("header.top .av[data-open=acct]").click(); await s.page.locator(".pop.on .mi", { hasText: "الإعدادات" }).click(); await s.page.waitForSelector("#hxac"); assert.equal(await s.page.locator(".pop.on").count(), 0, "the menu closes after a choice"); };
  try {
    await settings(); assert.equal(await s.page.locator("#hxac [data-hd-theme]").count(), 3); assert.equal(await s.page.locator("#hxac [data-lang-btn]").count(), 2); assert.equal(await s.page.locator("#hxac [data-about]").count(), 1);
    await s.page.locator("#hxac .hxac-r", { hasText: "كلمة السر" }).click(); await s.page.waitForSelector('.sht.on[data-pop="pw"]');
    await s.page.keyboard.press("Escape"); await s.page.waitForTimeout(400);
    await settings(); await s.page.locator("#hxac .hxac-r", { hasText: "المساعدة" }).click(); await s.page.waitForSelector(".hc-hero"); assert.equal(await s.page.locator('.sht.on[data-pop="set"]').count(), 0);
    assert.deepEqual(s.errors, []);
  } finally { await s.close(); }
});
// Hader is big, stands on the left, and looks and points right: towards his words, never the edge of the screen.
for (const lang of ["ar", "en"]) for (const [size, vp] of Object.entries(Object.assign({ side: { width: 844, height: 390 } }, SIZES))) test(`${size} ${lang}: Hader is large and faces his words`, async () => {
  const s = await staff(vp, { init: lang === "en" ? () => localStorage.setItem("cm_lang", "en") : undefined });
  try {
    await s.page.evaluate(() => { const b = document.querySelector("#goHelp2"); b.click(); }); await s.page.waitForSelector(".nu-hader[open]"); await s.page.waitForFunction(() => document.querySelector(".nu-hd-r").naturalWidth); await s.page.waitForTimeout(400);
    const m = await s.page.evaluate(() => { const q = x => { const r = document.querySelector(x).getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, h: r.height, c: (r.left + r.right) / 2 }; }; return { r: q(".nu-hd-r"), b: q(".nu-hd-in"), src: document.querySelector(".nu-hd-r").getAttribute("src"), W: innerWidth, H: innerHeight }; });
    assert.match(m.src, /hader-talk/); assert.ok(m.r.c < m.b.c - 60, "left of the words"); assert.ok(m.r.h >= { side: 220, phone: 260, tablet: 360, desktop: 400 }[size], "height " + m.r.h);
    assert.ok(m.r.l >= -1 && m.r.t >= 0 && m.b.r <= m.W && m.b.b <= m.H && m.b.t >= 0, "all on the screen " + JSON.stringify(m)); if (size !== "phone") assert.ok(m.b.l > m.r.c, "words beside him");
  } finally { await s.close(); }
});
for (const lang of ["ar", "en"]) test(`${lang}: Hader looks at the words on the help screen too`, async () => {
  const s = await staff(SIZES.phone, { init: lang === "en" ? () => localStorage.setItem("cm_lang", "en") : undefined });
  const left = async (img, txt) => { await s.page.waitForSelector(img); const [a, b] = await s.page.evaluate(q => q.map(x => { const r = [...document.querySelectorAll(x)].find(e => e.offsetParent).getBoundingClientRect(); return { c: (r.left + r.right) / 2, h: r.height }; }), [img, txt]); assert.ok(a.c < b.c, img + " is on the left"); assert.ok(a.h >= 130, img + " height " + a.h); };
  try {
    await s.page.locator("header.top .av[data-open=acct]").click(); await s.page.locator("#goProf").click(); await s.page.locator("#acHelp").click(); await left(".hc-rb", ".hc-bub");
  } finally { await s.close(); }
});
test("phone on its side: the whole account menu fits", async () => {
  const s = await staff({ width: 844, height: 390 });
  try { await s.page.locator("[data-open=acct]:visible").first().click(); await s.page.waitForTimeout(350); assert.ok(await s.page.evaluate(() => { const p = document.querySelector(".pop.on"), r = p.getBoundingClientRect(); return r.bottom <= innerHeight && p.scrollHeight <= p.clientHeight + 1; })); } finally { await s.close(); }
});
for (const lang of ["ar", "en"]) for (const [size, vp] of Object.entries(SIZES)) test(`student ${size} ${lang}: nothing in the lecture card is cut, and Hader celebrates once registered`, async () => {
  const s = await student(vp, { init: lang === "en" ? () => localStorage.setItem("cm_lang", "en") : undefined, tweak: db => { db.student.student_home.courses[0].session.mine = { status: "present", at: new Date().toISOString(), via: "qr" }; } });
  try {
    const m = await s.page.evaluate(() => { const card = document.querySelector(".hxu-reg"), c = card.getBoundingClientRect(), i = card.querySelector(".hxu-okr"); return { out: [...card.querySelectorAll("*")].filter(e => { const q = e.getBoundingClientRect(); return q.width && (q.left < c.left - 1 || q.right > c.right + 1); }).length, h: i ? i.getBoundingClientRect().height : 0 }; });
    assert.equal(m.out, 0); assert.ok(m.h >= 88);
  } finally { await s.close(); }
});
for (const [size, vp] of Object.entries(SIZES)) test(`${size}: the head of the system sees Administration in the menu, marked, and it opens`, async () => {
  const s = await staff(vp);
  try {
    await s.page.route(/rpc\/staff_me/, r => r.fulfill({ json: { email: "a@hadro.test", name: "د. أحمد راشد", role: "admin", status: "active", must_change_pw: false } })); await s.page.route(/rpc\/staff_feed/, r => r.fulfill({ json: { mine: [], dept: [], notes: [], unread: 0, admin: { requests: 0, tickets: 0 } } })); await s.page.reload(); await staffReady(s.page);
    await s.page.locator("[data-open=acct]:visible").first().click(); await s.page.waitForTimeout(350); if (process.env.SHOT) await s.page.screenshot({ path: process.env.SHOT + size + ".png" });
    assert.deepEqual(await s.page.evaluate(() => [...document.querySelectorAll(".pop.on .mi span")].map(x => x.textContent)), ["الإعدادات والملف الشخصي", "قسم الإدارة", "تسجيل الخروج"]); assert.equal(await s.page.locator(".pop.on .mi.top .tag").innerText(), "مسؤول");
    await s.page.locator(".pop.on .mi.top").click(); await s.page.waitForSelector("#adminArea", { state: "attached" }); assert.match(await s.page.locator("header.top .ttl").innerText(), /إدارة القسم/);
  } finally { await s.close(); }
});
test("the logo goes back to the home page from any screen, by touch and by keyboard", async () => {
  for (const [name, viewport] of [["phone", { width: 390, height: 844 }], ["desktop", { width: 1440, height: 900 }]]) {
    const s = await open(env, "staff.html?ui=new", { viewport, requests: true, feed: true }), p = s.page; try {
      await staffReady(p); const logo = p.locator("[data-home]:visible"), home = () => p.waitForFunction(() => { const a = document.querySelector('.nu-list [data-sgo="home"]'); return a.classList.contains("on") && document.querySelector("#hxd"); });
      assert.equal(await logo.count(), 1, name); const b = await logo.boundingBox(); assert.ok(b.width >= 36 && Math.abs(b.width - b.height) <= 1, JSON.stringify(b));
      for (const k of ["tasks", "warnings", "tt"]) { await p.evaluate(k => document.querySelector(`.nu-list [data-sgo="${k}"]`).click(), k); await p.waitForFunction(() => !document.querySelector('.nu-list [data-sgo="home"]').classList.contains("on")); await p.waitForTimeout(300); if (k === "tt") { await logo.focus(); await p.keyboard.press("Enter"); } else await logo.click(); await home(); }
      assert.deepEqual(s.errors, []);
    } finally { await s.close(); }
    const t = await open(env, "index.html?ui=new", { viewport, loggedIn: false, student: {} }); try {
      await studentReady(t.page); await t.page.evaluate(() => document.querySelector('.nu-list [data-stab="tasks"]').click()); await t.page.waitForTimeout(400); await t.page.locator("[data-home]:visible").click();
      await t.page.waitForFunction(() => document.querySelector('.nu-list [data-stab="home"]').classList.contains("on")); assert.deepEqual(t.errors, []);
    } finally { await t.close(); }
  }
});
