// Presses every export of the new look and saves the files, so that they can be opened and read.
//   node tests/exports-files.js <folder with node_modules of exceljs, pdf-lib, xlsx, jszip> <output folder>
const fs = require("fs"), path = require("path");
const { boot, open, staffReady, studentReady, goTask, mock } = require("./support/harness");
const { CID, ME, T1, T3 } = mock, [LIBS, OUT] = [process.argv[2], process.argv[3] || "/tmp/hadro-exports"]; fs.mkdirSync(OUT, { recursive: true });
const FILES = { "exceljs.min.js": "exceljs/dist/exceljs.min.js", "pdf-lib.min.js": "pdf-lib/dist/pdf-lib.min.js", "xlsx.full.min.js": "xlsx/dist/xlsx.full.min.js", "jszip.min.js": "jszip/dist/jszip.min.js" };
const timetable = db => { db.tt = { cohorts: [{ id: "c1", level: 3, program: "عام", track: "عمارة داخلية", students: 40, groups: ["أ", "ب"], off_days: [] }], tt: { id: "tt1", published: true, academic_year: "2026/2027", term: 1, signer: "رئيس القسم", days: [0, 1, 2, 3, 4], periods: [{ from: "09:00", to: "11:00" }, { from: "11:00", to: "13:00" }] }, slots: [{ id: "s1", cohort_id: "c1", day: 0, p_from: 1, p_to: 1, title: "تصميمات العمارة الداخلية 5", course_id: CID, room: "مرسم 4", team: [{ g: "أ", room: "مرسم 4", staff: [{ e: ME }] }] }] }; };
const jump = (p, k) => p.evaluate(k => { const b = document.createElement("a"); b.dataset.sgo = k; document.querySelector(".app").append(b); b.click(); b.remove(); }, k);
const tab = (p, t) => p.evaluate(t => { const st = { v: "course", t, sv: "courses" }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); }, t);
const press = async (p, ...l) => { for (const s of l) { await p.locator(s).locator("visible=true").first().click({ timeout: 6000 }); await p.waitForTimeout(400); } };
(async () => {
  const env = await boot(), rows = [];
  const run = async (name, go, sel, o = {}) => {
    if (process.argv[4] && !new RegExp(process.argv[4]).test(name)) return;
    const s = await open(env, (o.page || "staff.html") + "?ui=new", { viewport: { width: 1280, height: 900 }, requests: true, feed: true, tweak: db => { timetable(db); if (o.admin) db.me = { role: "admin" }; if (db.feed && o.admin) db.feed.admin = { requests: 0, tickets: 0 }; }, init: `localStorage.setItem("cm_course","${CID}")` }), p = s.page;
    await s.ctx.route(/cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com/, r => { const f = FILES[r.request().url().split("/").pop()]; return f ? r.fulfill({ path: path.join(LIBS, "node_modules", f), contentType: "text/javascript", headers: { "access-control-allow-origin": "*" } }) : r.abort(); });
    try { if (o.page) await p.waitForSelector("#hxpg"); else await staffReady(p); await go(p); await p.waitForTimeout(700); const w = p.waitForEvent("download", { timeout: 25000 }); w.catch(() => {}); await press(p, sel); const d = await w, f = `${name} - ${d.suggestedFilename()}`; await d.saveAs(path.join(OUT, f)); await p.waitForTimeout(400);
      rows.push([s.errors.length ? "ERR" : "ok", f, fs.statSync(path.join(OUT, f)).size, s.errors.join(" | ")]); }
    catch (e) { rows.push(["FAIL", name, e.message.split("\n")[0], s.errors.join(" | "), await p.evaluate(() => [...document.querySelectorAll(".hd-toastpop,[role=alert]")].map(x => x.innerText).join(" / ")).catch(() => "")]); await p.screenshot({ path: path.join(OUT, name + ".png") }).catch(() => {}); }
    await s.close();
  };
  const T = (t, ...open) => async p => { await tab(p, t); await p.waitForTimeout(700); await press(p, ...open); };
  await run("register-xls", T("reg", "[data-io]"), 'dialog [data-k="xls"]'); await run("register-pdf", T("reg", "[data-io]"), 'dialog [data-k="pdf"]'); await run("register-template", T("reg", "[data-io]"), 'dialog [data-k="tpl"]');
  await run("students-xls", T("students", "[data-io]"), 'dialog button:has-text("إكسل")'); await run("students-pdf", T("students", "[data-io]"), 'dialog button:has-text("PDF")'); await run("students-template", T("students", "[data-io]"), 'dialog button:has-text("تنزيل النموذج")');
  await run("report-xls", T("report"), "#rpXls,[data-xls]");
  await run("grades-xls", T("tasks", ".pg:not([data-kept]) #tkTools"), 'dialog [data-nt="xls"]'); await run("grades-pdf", T("tasks", ".pg:not([data-kept]) #tkTools"), 'dialog [data-nt="pdf"]');
  for (const [n, id] of [["task-xls", "#tkSheet"], ["task-pdf", "#tkSheetPdf"]]) await run(n, async p => { await goTask(p, T1); await p.waitForTimeout(500); await p.evaluate(id => { const x = document.querySelector(id).closest("details"); if (x) x.open = true; }, id); await p.waitForTimeout(300); }, id);
  await run("sheet-xls", async p => { await jump(p, "tasks"); await p.waitForTimeout(500); await press(p, "[data-gsheet]"); await press(p, 'dialog[open] button:has-text("تصميمات")'); await p.waitForTimeout(600); await press(p, 'button[aria-label*="استيراد وتصدير"],button:has-text("استيراد وتصدير")'); }, '[data-exp="xls"]');
  await run("sheet-pdf", async p => { await jump(p, "tasks"); await p.waitForTimeout(500); await press(p, "[data-gsheet]"); await press(p, 'dialog[open] button:has-text("تصميمات")'); await p.waitForTimeout(600); await press(p, 'button[aria-label*="استيراد وتصدير"],button:has-text("استيراد وتصدير")'); }, '[data-exp="pdf"]');
  const RS = async p => { await p.evaluate(() => { localStorage.setItem("cm_atab", "research"); document.querySelector('[data-sgo="admin"]').click(); }); await press(p, '[data-at="research"]'); await p.waitForSelector("#rsRun"); await p.waitForTimeout(600); if (!await p.locator("#rsDoc").count()) { await press(p, "#rsRun"); await p.waitForSelector("#rsDoc"); } };
  await run("research-doc", RS, "#rsDoc", { admin: 1 }); await run("research-xls", RS, "#rsXl", { admin: 1 });
  for (const k of ["#xXls", "#xPdf"]) await run("pg-lists" + k.slice(2), p => press(p, '[data-pgt="sheets"]'), k, { page: "pg-admin.html" });
  const TTX = async p => { await jump(p, "tt"); await p.waitForTimeout(700); if (!await p.locator("#ttXls").count()) await p.locator('button:has-text("القسم")').locator("visible=true").first().click(); await p.waitForSelector("#ttXls", { state: "attached" }); await p.evaluate(() => { const d = document.querySelector("#ttXls").closest("details"); if (d) d.open = true; }); };
  for (const k of ["#ttXls", "#ttPdf"]) await run("timetable" + k.slice(3), TTX, k, { admin: 1 });
  for (const r of rows) console.log(r.filter(x => x !== "").join("  ")); await env.close(); process.exit(rows.some(r => r[0] !== "ok") ? 1 : 0);
})();
