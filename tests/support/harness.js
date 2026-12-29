// Shared browser setup for the Hadro test suite: static server + mocked Supabase + optional fake speech.
const path = require("path");
const { chromium } = require("playwright");
const server = require("./server");
const mock = require("./mock-supabase");

const VIEWPORTS = {
  "mobile-s": { width: 320, height: 640 }, "mobile": { width: 390, height: 844 }, "mobile-l": { width: 430, height: 932 },
  "tablet-p": { width: 768, height: 1024 }, "tablet-l": { width: 1024, height: 768 },
  "desktop": { width: 1366, height: 768 }, "desktop-l": { width: 1440, height: 900 }, "desktop-xl": { width: 1920, height: 1080 }
};

async function boot(o = {}) {
  const srv = await server.start();
  const browser = await chromium.launch(o.bars ? { ignoreDefaultArgs: ["--hide-scrollbars"] } : {});
  return { srv, browser, close: async () => { await browser.close(); await srv.close(); } };
}

// Opens a page with the backend mocked. o.speech: "fake" (default) | "none" (no Web Speech API) | "native".
async function open(env, pathName, o = {}) {
  const ctxOpts = { viewport: o.viewport || VIEWPORTS.desktop, locale: "ar-EG" };
  if (o.userAgent) ctxOpts.userAgent = o.userAgent;
  if (o.isMobile) Object.assign(ctxOpts, { isMobile: true, hasTouch: true });
  const ctx = await env.browser.newContext(ctxOpts);
  if ((o.speech || "fake") === "fake") await ctx.addInitScript({ path: path.join(__dirname, "fake-speech.js") });
  if (o.speech === "none") await ctx.addInitScript(() => { delete window.SpeechRecognition; delete window.webkitSpeechRecognition; Object.defineProperty(window, "webkitSpeechRecognition", { value: undefined }); });
  if (!o.first) await ctx.addInitScript(() => { try { sessionStorage.setItem("cm_direct", "1"); } catch (e) {} });   // straight to the sign in. o.first: as a visitor who is signed out meets it: Hader asks who you are, then that group's own welcome
  if (!o.tour) await ctx.addInitScript(() => { try { localStorage.setItem("cm_tour_student", "1"); localStorage.setItem("cm_tour_staff", "1"); } catch (e) {} });   // Hader's offer to explain the app. o.tour: as someone who has not seen it
  if (o.init) await ctx.addInitScript(o.init);
  const m = await mock.install(ctx, { loggedIn: o.loggedIn, failRpc: o.failRpc, student: o.student, longNames: o.longNames, noCourses: o.noCourses, tours: o.first === true, feed: o.feed, requests: o.requests }); if (o.tweak) o.tweak(m.db);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push("pageerror: " + e.message));
  page.on("console", msg => { if (msg.type() === "error" && !/Failed to load resource|net::ERR|favicon/.test(msg.text())) errors.push("console: " + msg.text()); });
  // HADRO_UI=new runs a test written for the old look, unedited, in the new one
  // Every other test names its look, so they do not depend on which one is the default (o.ui: null keeps the default).
  if (o.ui !== null && !/[?&]ui=/.test(pathName)) pathName += (pathName.includes("?") ? "&" : "?") + "ui=" + (process.env.HADRO_UI === "new" ? "new" : "old");
  await page.goto(env.srv.url + "/" + pathName, { waitUntil: "load" });
  return { ctx, page, errors, db: m.db, calls: m.calls, close: () => ctx.close() };
}

// Waits for the staff app to finish its first render after login.
async function staffReady(page) {
  await page.waitForFunction(() => document.querySelector(".app .main") && !document.querySelector(".loader"), null, { timeout: 15000 });
  await page.waitForTimeout(300);
}

// Waits for the student app to finish its first render.
async function studentReady(page) {
  await page.waitForFunction(() => document.querySelector(".app .main .pg") && document.querySelector("[data-stab]"), null, { timeout: 15000 });
  await page.waitForTimeout(400);
}

// Navigates inside the staff app through its own history router (same path the back button uses).
async function goTask(page, tk) {
  await page.evaluate(tk => { const st = { v: "course", t: "tasks", tk }; history.pushState(st, ""); dispatchEvent(new PopStateEvent("popstate", { state: st })); }, tk);
  await page.waitForSelector("#tkVoice", { state: "attached", timeout: 10000 });
}

module.exports = { boot, open, staffReady, studentReady, goTask, VIEWPORTS, mock };
