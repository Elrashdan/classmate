// The new look's switch, tokens and dialog. The new look is the default; the old one stays as a backup.
const test = require("node:test");
const assert = require("node:assert/strict");
const { boot, open, staffReady, VIEWPORTS } = require("./support/harness");

let env;
test.before(async () => { env = await boot(); });
test.after(async () => { await env.close(); });

const isNew = p => p.evaluate(() => document.documentElement.classList.contains("nu"));
async function staff(path = "staff.html?ui=new", o = {}) { const s = await open(env, path, o); await staffReady(s.page); return s; }
const ask = (page, body) => page.evaluate(body);

test("default is the new look, and ?ui=old still opens the old one", async () => {
  for (const f of ["staff.html", "index.html", "pg.html", "pg-admin.html"]) {
    const s = await open(env, f, { loggedIn: false, ui: null });
    try {
      assert.equal(await isNew(s.page), true, f);
      await s.page.goto(env.srv.url + "/" + f + "?ui=old"); assert.equal(await isNew(s.page), false, f + " old"); assert.equal(await s.page.locator('link[href*="hx/hx.css"]').count(), 0);
    } finally { await s.close(); }
  }
});

test("?ui=new is remembered, ?ui=old turns it off", async () => {
  const s = await open(env, "staff.html?ui=new", { loggedIn: false });
  try {
    assert.equal(await isNew(s.page), true);
    await s.page.goto(env.srv.url + "/index.html"); assert.equal(await isNew(s.page), true, "remembered on the student page");
    await s.page.goto(env.srv.url + "/staff.html?ui=old"); assert.equal(await isNew(s.page), false);
    await s.page.goto(env.srv.url + "/staff.html"); assert.equal(await isNew(s.page), false, "stays off");
    // The default for everyone is one word at the top of each page; this device's own choice still wins
    await s.page.evaluate(async () => { for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); });
    await s.page.route("**/*.html*", async r => { const x = await r.fetch(); r.fulfill({ response: x, body: (await x.text()).replace(/data-ui="(old|new)"/, 'data-ui="new"') }); });
    await s.page.goto(env.srv.url + "/staff.html"); assert.equal(await isNew(s.page), false, "the old look, kept on this device");
    await s.page.evaluate(() => localStorage.removeItem("cm_ui")); await s.page.goto(env.srv.url + "/staff.html"); assert.equal(await isNew(s.page), true, "the new default");
  } finally { await s.close(); }
});

test("dialog: a double click runs the action once", async () => {
  const s = await staff();
  try {
    await ask(s.page, () => { window.n = 0; HX.dialog({ title: "نشر", body: "<p>؟</p>", actions: [{ t: "انشر", primary: true, run: () => new Promise(r => { n++; setTimeout(r, 200); }) }] }); });
    await s.page.locator("dialog button", { hasText: "انشر" }).dblclick();
    await s.page.waitForSelector("dialog.nu-dlg", { state: "detached" });
    assert.equal(await ask(s.page, () => window.n), 1);
  } finally { await s.close(); }
});

test("dialog: a failed action keeps what was typed and says why", async () => {
  const s = await staff();
  try {
    await ask(s.page, () => { HX.dialog({ title: "رفض", body: '<label>السبب<input id="why"></label>', actions: [{ t: "أرسل", run: async () => { throw { message: "المادة مؤرشفة" }; } }] }); });
    await s.page.fill("#why", "لا جديد"); await s.page.locator("dialog button", { hasText: "أرسل" }).click();
    await s.page.waitForSelector('dialog [role="alert"]:not([hidden])');
    assert.equal(await s.page.inputValue("#why"), "لا جديد");
    assert.match(await s.page.locator('dialog [role="alert"]').innerText(), /المادة مؤرشفة/);
    assert.equal(await s.page.locator("dialog button", { hasText: "أرسل" }).isEnabled(), true, "can be tried again");
  } finally { await s.close(); }
});

test("dialog: Back and Esc close it and stay on the same screen", async () => {
  for (const viewport of [VIEWPORTS.mobile, VIEWPORTS.desktop]) {
    const s = await staff("staff.html?ui=new", { viewport });
    try {
      const before = await ask(s.page, () => JSON.stringify([location.href, history.state && history.state.v]));
      for (const how of ["back", "esc"]) {
        await ask(s.page, () => { HX.dialog({ title: "س", body: "", actions: [] }); });
        await s.page.waitForSelector("dialog.nu-dlg[open]");
        if (how === "back") await ask(s.page, () => history.back()); else await s.page.keyboard.press("Escape");
        await s.page.waitForSelector("dialog.nu-dlg", { state: "detached", timeout: 3000 });
        await s.page.waitForTimeout(150);
        assert.equal(await ask(s.page, () => JSON.stringify([location.href, history.state && history.state.v])), before, how);
      }
      assert.deepEqual(s.errors, []);
    } finally { await s.close(); }
  }
});

test("dialog: done() runs after closing, so it can open another screen", async () => {
  const s = await staff();
  try {
    await ask(s.page, () => { HX.dialog({ title: "س", body: "", actions: [{ t: "تم", run: async () => {}, done: () => history.pushState({ v: "home", mark: 1 }, "") }] }); });
    await s.page.locator("dialog button", { hasText: "تم" }).click();
    await s.page.waitForFunction(() => history.state && history.state.mark === 1);
    await s.page.waitForTimeout(200);
    assert.equal(await ask(s.page, () => history.state.mark), 1);
  } finally { await s.close(); }
});

test("accent and dark mode apply at once and are kept", async () => {
  const s = await staff();
  try {
    const css = v => s.page.evaluate(v => getComputedStyle(document.documentElement).getPropertyValue(v).trim().toUpperCase(), v);
    assert.equal(await css("--nu-accent"), "#C8F23A");
    await ask(s.page, () => HX.look({ accent: "blue", dark: true }));
    assert.equal(await css("--nu-accent"), "#7D9EFF"); assert.equal(await css("--nu-card-bg"), "#1A1D24");
    await s.page.reload(); await staffReady(s.page);
    assert.equal(await css("--nu-accent"), "#7D9EFF"); assert.equal(await css("--nu-card-bg"), "#1A1D24");
  } finally { await s.close(); }
});

test("calendar: next month's 4th is returned, a past day cannot be picked", async () => {
  const s = await staff();
  try {
    await ask(s.page, () => { window.got = null; const now = new Date(2026, 11, 22); const el = HX.calendar({ value: new Date(2026, 11, 28), min: now, lectures: [new Date(2026, 11, 23)], onPick: d => { got = [d.getFullYear(), d.getMonth(), d.getDate()]; } }); HX.dialog({ title: "الموعد", body: el, actions: [] }); });
    assert.equal(await s.page.locator('dialog [data-day="21"]').isDisabled(), true);
    await s.page.locator('dialog button[aria-label="الشهر التالي"]').click();
    await s.page.locator('dialog [data-day="4"]').click();
    assert.deepEqual(await ask(s.page, () => got), [2027, 0, 4]);
  } finally { await s.close(); }
});

test("swipe: half way does nothing, all the way and Enter confirm", async () => {
  const s = await staff();
  try {
    await ask(s.page, () => { window.n = 0; HX.dialog({ title: "س", body: '<div id="sw" style="width:320px"></div>', actions: [] }); HX.swipe(document.getElementById("sw"), "اسحب للنشر", () => n++); });
    await s.page.waitForTimeout(350);
    const k = await s.page.locator("#sw button").boundingBox(), y = k.y + k.height / 2, x = k.x + k.width / 2;
    const drag = async dx => { await s.page.mouse.move(x, y); await s.page.mouse.down(); await s.page.mouse.move(x - dx, y, { steps: 6 }); await s.page.mouse.up(); await s.page.waitForTimeout(350); };
    await drag(120); assert.equal(await ask(s.page, () => n), 0);
    await drag(320); assert.equal(await ask(s.page, () => n), 1);
    await ask(s.page, () => { HX.swipe(document.getElementById("sw"), "اسحب للنشر", () => n++); });
    await s.page.locator("#sw button").focus(); await s.page.keyboard.press("Enter"); assert.equal(await ask(s.page, () => n), 2);
  } finally { await s.close(); }
});
