/*!
 * Hadro · © 2026 أحمد محمد راشد حامد (Ahmed Mohamed Rashed Hamed). جميع الحقوق محفوظة. All rights reserved.
 */
// Hadro offline cache: the student page (and its QR) must open with no internet.
// Network first (so updates arrive), cache as fallback. Never touches Supabase API calls.
const CACHE = "hadro-v300";
const CDN = [];
// ملفات الـJS والـCSS بتتطلب برقم النسخة (?v=bNN)، فينفع تتاخد من الذاكرة على طول من غير ما نستنى الشبكة.
// القائمة دي لازم تطابق الروابط اللي في index.html وstaff.html بالحرف (نفس ?v=)، وإلا التخزين المسبق
// بيحفظ نسخة محدش بيطلبها والصفحة متفتحش بدون إنترنت. tests/offline.test.js بيتأكد من التطابق.
const LOCAL = ["./", "index.html", "staff.html", "icon.svg", "icon-192.png", "logos/capital-university.png?v=b492", "logos/fine-arts.png?v=b492", "manifest.json", "vendor/jsQR.js",
  "ui.css?v=b231", "ui-legacy.css?v=b231", "ui-staff.css?v=b231", "ui-tools.css?v=b476", "hd.css?v=b449", "hd-2.css?v=b484", "editor-overrides.css?v=b409",
  "hx/ui.js?v=b485", "hx/brain.js?v=b472", "hx/ask.js?v=b490", "hx/pick.js?v=b448", "hx/tasks.js?v=b481", "hx/today.js?v=b485", "hx/live.js?v=b472", "hx/staff.js?v=b472", "hx/course.js?v=b488", "hx/stu.js?v=b472", "hx/gate.js?v=b483", "hx/leap.js?v=b472", "hx/tour-shots.js?v=b483", "hx/tour.js?v=b483", "hx/corridor.js?v=b472", "hx/run.webp", "hx/acct.js?v=b483", "hx/form.js?v=b472", "hx/reqs.js?v=b490", "hx/grade.js?v=b491", "hx/hx.css?v=b491", "hx/motion.css?v=b479", "hx/motion.js?v=b479", "hx/mark.webp", "hx/hader-talk.webp", "hx/hi.webp", "hx/cairo-ar.woff2", "hx/cairo-lat.woff2",
  "config.js?v=b231", "vendor/supabase.js?v=b231", "vendor/qrcode.js?v=b231", "common.js?v=b490", "hd.js?v=b482", "i18n-en.js?v=b488",
  "catalog.js?v=b486", "regform.js?v=b231", "drive.js?v=b472", "pack.js?v=b492", "research.js?v=b451", "timetable.js?v=b472", "voice.js?v=b435"];
const CACHE_HOSTS = ["cdn.jsdelivr.net", "cdnjs.cloudflare.com", "fonts.googleapis.com", "fonts.gstatic.com"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all([...LOCAL, ...CDN].map(u => c.add(new Request(u, { cache: "reload" })).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  // الخطوط والمكتبات الخارجية مبتتغيرش: بننقلها للنسخة الجديدة بدل ما نحمّلها تاني
  e.waitUntil((async () => {
    const keys = await caches.keys(), now = await caches.open(CACHE);
    for (const k of keys.filter(k => k !== CACHE)) {
      const old = await caches.open(k);
      for (const r of await old.keys()) { const h = new URL(r.url).hostname; if (CACHE_HOSTS.includes(h)) { const m = await old.match(r); if (m) await now.put(r, m).catch(() => {}); } }
      await caches.delete(k);
    }
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const mine = url.origin === location.origin;
  if (!mine && !CACHE_HOSTS.includes(url.hostname)) return;
  if (mine && url.pathname.includes("/art/")) return;   // الرسومات والفيديو: المتصفح يتولاها مباشرة (طلبات Range للفيديو، خصوصًا سفاري)
  if (mine && url.pathname.includes("/welcome/")) return;   // جولة أول زيارة: ملفاتها كبيرة ولا حاجة إليها دون إنترنت
  const fixed = !mine || url.searchParams.has("v");   // ثابتة: خط/مكتبة خارجية أو ملف برقم نسخته
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (fixed) {
      const hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone()).catch(() => {});
      return res;
    }
    // الصفحات: نتحقق من الخادم (no-cache) عشان التحديث يوصل فورًا، ولو الشبكة بطيئة
    // نفتح النسخة المحفوظة، لكن طلب الشبكة يكمل في الخلفية ويحدّث المحفوظة للفتحة التالية.
    const net = fetch(req.url, { cache: "no-cache", credentials: "same-origin" })
      .then(async res => { if (res && res.ok) await cache.put(req, res.clone()).catch(() => {}); return res; });
    e.waitUntil(net.then(() => {}, () => {}));
    try {
      return await Promise.race([net, new Promise((_, rej) => setTimeout(() => rej(new Error("slow")), 4000))]);
    } catch (err) {
      const hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === "navigate") { const page = await cache.match("index.html"); if (page) return page; }
      throw err;
    }
  })());
});

// إشعارات Hadro (Web Push): تصل حتى والموقع مغلق
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) { d = { title: "Hadro", body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "Hadro", { body: d.body || "", icon: "icon-192.png", badge: "favicon-32.png", tag: d.tag, dir: "rtl", lang: "ar", data: { url: d.url || "./" } })
    .then(() => self.clients.matchAll({ type: "window" })).then(ws => ws.forEach(w => w.postMessage({ hadro: "push" }))));   // الصفحة المفتوحة تحدّث جرسها فورًا
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "./";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(ws => { const w = ws.find(x => x.url.startsWith(self.registration.scope)); if (w) { w.focus(); return w.navigate ? w.navigate(url).catch(() => {}) : null; } return self.clients.openWindow(url); }));
});
