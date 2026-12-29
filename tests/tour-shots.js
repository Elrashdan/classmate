// يلتقط صور شرح حاضر (hx/tour/*.webp) من التطبيق نفسه ببيانات تجريبية، ويكتب مكان الإطار في hx/tour-shots.js.
// أعد تشغيله بعد أي تغيير في شكل هذه الشاشات:  node tests/tour-shots.js
const fs = require("fs"), path = require("path");
const { boot, open, studentReady, staffReady, goTask, mock } = require("./support/harness");
const art = require("./support/phone-art");
const OUT = path.join(__dirname, "../hx/tour"), { T1, T3, CID, ME } = mock, LIVE = "44444444-4444-4444-8444-444444444444";
const PH = { width: 390, height: 844 }, only = process.argv.slice(2);
const ready = () => { localStorage.setItem("cm_course", "11111111-1111-4111-8111-111111111111"); localStorage.setItem("cm_hd_motion", "off"); localStorage.setItem("cm_theme", "light");
  navigator.geolocation.getCurrentPosition = navigator.geolocation.watchPosition = ok => { setTimeout(() => ok({ coords: { latitude: 30, longitude: 31, accuracy: 8 } }), 10); return 1; }; };
const running = db => { const n = Date.now(), at = d => new Date(n + d).toISOString();
  db.sessions.push({ id: LIVE, course_id: CID, n: 4, grp: null, allow_makeup: false, radius: 80, lat: 30, lng: 31, kind: "hall", started_at: at(-6e5), ends_at: at(3e5), closed_at: null, ended: false, started_by: ME });
  [0, 1, 2, 3, 4].forEach(i => db.attendance.push({ session_id: LIVE, student_code: String(122400100 + i), status: "present", makeup: false, reason: "", dist: 10, acc: 5, at: at(-5e5 + i * 3e4) })); };
const tab = async (p, k) => { if (k === "grades") { await tab(p, "tasks"); await p.click('.hxu-seg [data-stab="grades"]'); } else await p.locator(`.nu-nav [data-stab="${k}"]`).click(); await p.waitForSelector(`#hxu[data-tab="${k}"]`); };
const sgo = async (p, k) => { await p.locator(`.nu-nav [data-sgo="${k}"]`).first().click(); await p.waitForTimeout(500); };
const live = async p => { await sgo(p, "live"); await p.waitForSelector("#hxl .hxl-n"); };
const task = async p => { await tab(p, "tasks"); await p.locator(".hxu-tk [data-task]").first().click(); await p.waitForSelector("#tkIn .tk-form,#tkIn .tk-sub"); };
const file = { name: "work.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(240000) };
const appeal = db => { db.student.student_appeal_windows = { [db.student.student_tasks.tasks[2].id]: { open: true, mode: "open" } }; };
const allMarked = db => { const one = db.submissions.find(s => s.task_id === T3); db.submissions = db.submissions.filter(s => s.task_id !== T3).concat(db.enrollments.map((e, i) => ({ ...one, student_code: e.student_code, grade: 14 + i % 6 }))); };
// اسم الصورة: {من يراها، تجهيز البيانات، الوصول إلى الشاشة، ما يحيط به الإطار، ارتفاع القص}
const S = {
  "s-wall": { staff: 1, vp: { width: 1000, height: 600 }, tweak: running, to: async p => { await live(p); await p.click("[data-proj]:visible"); await p.waitForSelector(".hxl-pj #hpQr svg"); }, at: ".hxl-pj #hpQr", full: 1 },
  "s-scan": { at: ".hxu-scan", h: 320 },
  "s-code": { at: ".hxu-cr", h: 300 },
  "s-ok": { tweak: db => { db.student.student_check_in = { result: "present", tries_left: 5, dist: 10 }; }, to: async p => { await p.fill("#hxu .otp input", "123456"); await p.click("[data-ci]"); await p.waitForSelector(".hxok:visible"); }, at: ".hxok h2", h: 440 },
  "s-task": { to: p => tab(p, "tasks"), at: ".hxu-tk .nu-b", h: 330 },
  "s-file": { to: task, at: "#tkIn .filepick", h: 330 },
  "s-send": { to: async p => { await task(p); await p.setInputFiles("#tkFile", file); await p.waitForSelector("#tkGo:not([disabled])"); }, at: "#tkGo", h: 330 },
  "s-done": { tweak: db => { const t = db.student.student_tasks.tasks[0]; t.mine = { kind: "drive", url: "https://example.com/w", file_id: "f1", file_name: "work.pdf", mime: "application/pdf", size: 240000, submitted_at: new Date().toISOString(), late: false, version: 1, note: "", graded: false, grade: null, bonus: 0 }; },
    to: async p => { await p.evaluate(() => { HD.canCheck = false; }); await tab(p, "tasks"); await p.locator('.hxu-old [data-task], .hxu [data-task]').filter({ hasText: "لوحة الواجهة" }).first().click(); await p.waitForSelector("#tkIn .tk-sub"); }, at: "#tkIn .tk-file", h: 330 },
  "s-abs": { to: p => tab(p, "abs"), at: ".hxu-abs .hxu-mt", h: 300 },
  "s-mark": { to: p => tab(p, "grades"), at: ".hxu-gb .on, .hxu-gb button:last-child", h: 320 },
  "s-appeal": { tweak: appeal, to: async p => { await tab(p, "grades"); await p.waitForSelector("[data-ap]"); }, at: "[data-ap]", h: 330 },
  "s-why": { tweak: appeal, to: async p => { await tab(p, "grades"); await p.click("[data-ap]"); await p.waitForSelector("#tkIn .apv-bar"); }, at: "#tkIn .apv-bar .btn.primary, #tkIn .apv-bar button:last-child", h: 400 },
  "s-pk": { student: { live: false }, login: 1, tweak: db => { db.student.student_passkey_count = 0; }, wait: "#sgate .hxin", at: "#sgPk", h: 400 },
  "s-pkin": { out: 1, wait: "#chUg", to: async p => { await p.click("#chUg"); await p.waitForSelector("#pkIn"); }, at: "#pkIn", h: 330 },
  ...Object.fromEntries(art.keys.map(k => [k, { art: 1, at: "[data-at]" }])),
  "t-go": { staff: 1, at: '.nu-nav [data-sgo="live"]', h: 300 },
  "t-set": { staff: 1, to: async p => { await sgo(p, "live"); await p.waitForSelector(".hxl-st [data-g]"); }, at: ".hxl-st footer .pri", h: 470 },
  "t-end": { staff: 1, tweak: running, to: live, at: ".hxl-end .nu-sw", h: 420 },
  "t-new": { staff: 1, to: p => sgo(p, "tasks"), at: '.main [data-sgo="new"], .main [data-new]', h: 300 },
  "t-form": { staff: 1, to: async p => { await sgo(p, "tasks"); await p.evaluate(() => document.querySelector('[data-sgo="new"]').click()); await p.waitForSelector(".hxf:not([data-wait])"); }, at: ".hxf label:has([data-k=title]), .hxf [data-k=title]", h: 420 },
  "t-pub": { staff: 1, to: async p => { await sgo(p, "tasks"); await p.evaluate(() => document.querySelector('[data-sgo="new"]').click()); await p.waitForSelector(".hxf:not([data-wait])"); }, at: ".hxf [data-pub]", h: 300 },
  "t-mark": { staff: 1, to: p => goTask(p, T3), at: "#tkGrader", h: 340 },
  "t-give": { staff: 1, to: async p => { await goTask(p, T3); await p.click("#tkGrader"); await p.waitForSelector("#grSide #grG", { state: "attached" }); await p.fill("#grG", "17"); }, at: "#grSave", h: 330 },
  "t-rel": { staff: 1, tweak: allMarked, to: p => goTask(p, T3), at: "#tkRel", h: 340 }
};
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const env = await boot(), jobs = Object.entries(S).filter(([k]) => !only.length || only.includes(k)).flatMap(([k, s]) => ["ar", "en"].map(l => [k, s, l]));
  const f = path.join(__dirname, "../hx/tour-shots.js"), pos = only.length && fs.existsSync(f) ? JSON.parse(/HX\.SHOTS = (\{.*\});/.exec(fs.readFileSync(f, "utf8"))[1]) : {}, bad = [];
  const shoot = async ([k, s, lang]) => {
    const vp = { ...(s.vp || PH) }, o = await open({ srv: env.srv, browser: { newContext: c => env.browser.newContext({ ...c, deviceScaleFactor: s.vp ? 1 : 2 }) } }, `${s.staff ? "staff" : "index"}.html?ui=new&lang=${lang}`, { viewport: vp, isMobile: !s.vp, requests: !!s.staff && !s.vp, ...(s.staff ? {} : s.out ? { loggedIn: false } : s.login ? { student: s.student } : { loggedIn: false, student: true }), tweak: s.tweak, init: ready }), p = o.page;
    try {
      p.setDefaultTimeout(9000); if (s.art) { const a = art(k, lang); s.h = a.h; await p.setViewportSize({ width: 390, height: a.h }); await p.route("**/art-page", r => r.fulfill({ contentType: "text/html", body: a.html })); await p.goto(env.srv.url + "/art-page"); await p.evaluate(() => document.fonts.ready); vp.height = a.h; } else if (s.wait) await p.waitForSelector(s.wait); else await (s.staff ? staffReady : studentReady)(p); if (s.to) await s.to(p); await p.waitForTimeout(500);
      const at = p.locator(s.at).filter({ visible: true }).first(); await at.scrollIntoViewIfNeeded(); await at.evaluate(e => { if (!e.closest(".nu-nav")) e.scrollIntoView({ block: "center" }); }); await p.waitForTimeout(250);
      const r = await at.evaluate(e => { const l = [e, ...(e.closest(".nu-nav") ? e.children : [])].map(x => x.getBoundingClientRect()).filter(r => r.width), x = Math.min(...l.map(r => r.left)), y = Math.min(...l.map(r => r.top)); return { x, y, width: Math.max(...l.map(r => r.right)) - x, height: Math.max(...l.map(r => r.bottom)) - y }; }), h = s.full ? vp.height : s.h, y = s.full ? 0 : Math.max(0, Math.min(vp.height - h, r.y + r.height / 2 - h * .6)), clip = { x: 0, y, width: vp.width, height: h };
      const png = await p.screenshot({ clip }), webp = await p.evaluate(async b => { const i = new Image(); i.src = "data:image/png;base64," + b; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; c.getContext("2d").drawImage(i, 0, 0); return c.toDataURL("image/webp", .8).split(",")[1]; }, png.toString("base64"));
      fs.writeFileSync(path.join(OUT, `${k}-${lang}.webp`), Buffer.from(webp, "base64")); const q = v => Math.round(v * 1000) / 10;
      (pos[k] = pos[k] || { w: vp.width, h })[lang] = [q(r.x / vp.width), q((r.y - y) / h), q(r.width / vp.width), q(r.height / h)]; pos[k].h = h;
    } catch (e) { bad.push(k + " " + lang + ": " + e.message.split("\n")[0]); } finally { await o.close(); }
  };
  await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift());) await shoot(j); }));
  const sorted = Object.fromEntries(Object.keys(S).filter(k => pos[k]).map(k => [k, pos[k]]));
  fs.writeFileSync(f, `// يكتبه tests/tour-shots.js: مقاس كل صورة في hx/tour، ومكان الإطار فيها بالنسبة المئوية [يسار، أعلى، عرض، ارتفاع].\nif (window.HX) HX.SHOTS = ${JSON.stringify(sorted)};\n`);
  await env.close(); if (bad.length) { console.error(bad.join("\n")); process.exit(1); } console.log("ok", Object.keys(sorted).length);
})();
