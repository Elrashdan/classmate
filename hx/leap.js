// الانتقال من سؤال «وأنت؟» إلى ترحيب الفئة بلا شاشة تحميل: تكبر البطاقة التي اختارها الزائر فتصير ممرًا يجري فيه حاضر،
// وتُحمَّل الشاشة التالية تحته في إطار كامل، فإذا جهزت صغر الممر حتى موضع حاضر فيها واختفى. المشهد لوحة واحدة صغيرة محمَّلة من قبل
// (hx/corridor.js) تُرسم خارج الصفحة في Worker، فلا يتقطع والشاشة التالية تُبنى. وبعد نجاح الدخول تُفتح الصفحة وحدها بلا إطار.
(function () {
  "use strict";
  if (!window.HX || !HX.on) return;
  const D = document, L2 = (ar, en) => D.documentElement.lang === "en" ? en : ar, quiet = () => HX.still ? HX.still() : matchMedia("(prefers-reduced-motion:reduce)").matches;
  let host = null; try { host = parent !== window && parent.HXL && parent.HXL.is(window) ? parent.HXL : null; } catch (e) {}

  /* ---------- حكاية فوق شاشة دخول مرسومة ومنتظرة (welcome/staff): تنتهي فتظهر من غير تحميل ---------- */
  let kid = null, after = null;
  const can = () => { try { return navigator.onLine !== false && !(navigator.connection && navigator.connection.saveData) && !!D.createElement("canvas").getContext("webgl2"); } catch (e) { return false; } };
  const story = src => new Promise(end => {
    const f = D.createElement("iframe"), u = D.getElementById("app"), l = D.documentElement.lang === "en" ? "en" : "ar"; f.className = "lp-k"; f.title = L2("حكاية حاضرو", "The Hadro story");
    f.style.cssText = "position:fixed;inset:0;width:100%;height:100%;border:0;z-index:900;background:#fff"; f.src = src; kid = f; if (u) u.inert = true;
    after = async () => {
      for (let i = 0; i < 40 && !D.querySelector("#hxin"); i++) await new Promise(k => setTimeout(k, 100));   // الدخول يُرسم أولًا
      if (kid !== f) return; let n = "ar"; try { n = localStorage.getItem("cm_lang") === "en" ? "en" : "ar"; } catch (e) {} if (n !== l) return location.reload();   // غيّر اللغة داخل الحكاية
      kid = null; if (u) u.inert = false; const x = () => { f.remove(); end(); }; if (look) look(); if (quiet()) return x();
      f.animate({ opacity: [1, 0] }, { duration: 320, easing: "ease-out", fill: "forwards" }).finished.then(x, x);
    };
    f.onload = () => { try { f.contentWindow.document.URL; } catch (e) { after(); } }; D.body.append(f);
  });
  let look = null, heard = null;
  window.HXK = { can, story, is: w => !!kid && kid.contentWindow === w, ready: r => { if (heard) heard(r); else if (r.go) r.go(); }, done: () => after && after() };

  /* ---------- داخل الإطار: صفحة الترحيب والدخول ---------- */
  if (host) {
    const alone = () => host.alone(location.href); let seen = false, busy = 0;
    if (D.documentElement.dataset.page === "home") return alone();
    const pic = () => D.querySelector(".hd-intro .hdi-art img") || D.querySelector("#hxin .hxin-r"); heard = r => { seen = true; host.ready(r); }; look = () => {
      if (kid) return;
      const art = pic();
      if (art) { if (!seen) { seen = true; const ok = () => host.ready({ box: () => pic().getBoundingClientRect() }); const wait = i => new Promise(k => !i || i.complete !== false ? k() : (i.onload = i.onerror = k)); Promise.all([wait(art), wait(D.querySelector(".wld .scn img"))]).then(ok); } return; }
      if (seen && !D.querySelector(".hd-intro, #hxin") && (D.querySelector(".hd-loader") || D.querySelector(".nu-app"))) return alone();   // تم الدخول
      if (!seen && !busy && D.querySelector(".nu-app")) busy = setTimeout(alone, 60);
    };
    new MutationObserver(look).observe(D.documentElement, { childList: true, subtree: true });
    D.addEventListener("click", e => { if (e.target.closest && e.target.closest("[data-hi-back]")) { e.preventDefault(); e.stopImmediatePropagation(); try { localStorage.removeItem("cm_role"); } catch (x) {} host.back(); } }, true);
    return;
  }

  /* ---------- الصفحة الرئيسية: المشهد ---------- */
  const CSS = `.lp-f{position:fixed;inset:0;width:100%;height:100%;border:0;z-index:900;background:var(--nu-card-bg)}
.lp{direction:ltr;position:fixed;inset:0;z-index:950;overflow:hidden;background:var(--nu-card-bg);--k:var(--nu-ink);clip-path:inset(0);contain:strict}.lp-e{position:fixed;z-index:951;border:4px solid var(--nu-ink);border-radius:24px;pointer-events:none;box-sizing:border-box}
.lp-w{position:absolute;inset:0;transform-origin:0 0}.lp-c{position:absolute;inset:0;width:100%;height:100%;display:block}
.lp-n{position:absolute;inset:auto 0 max(20px,env(safe-area-inset-bottom));display:grid;justify-items:center;z-index:2}.lp-n button{min-height:48px;padding:8px 22px;border-radius:14px;border:3px solid var(--nu-ink);background:var(--nu-card-bg);color:var(--nu-ink);font:800 16px/1.6 Cairo,system-ui,sans-serif;cursor:pointer}`;
  let F = null, st = null, S = null;   // F: الإطار، S: المشهد
  const src = (D.currentScript && D.currentScript.src || "hx/leap.js").replace("leap.js", "corridor.js"), img = new Image(); let asked = false, wk = null, run = null;
  // العامل يُجهَّز مع السؤال ومعه صورة حاضر. فإن تعذر رسمت الصفحة المشهد بنفسها
  const crew = () => { if (wk || bad || !window.Worker || !HTMLCanvasElement.prototype.transferControlToOffscreen || !window.OffscreenCanvas) return; try { const w = wk = new Worker(src); w.onmessage = e => { if (e.data === "no") lost(w); }; w.onerror = () => lost(w); w.postMessage({ pic: new URL("hx/run.webp", D.baseURI).href }); } catch (e) { wk = null; bad = true; } };
  let bad = false; const lost = w => { if (wk !== w) return; w.terminate(); wk = null; bad = true; if (S) scene(); };
  const here = () => window.HXC ? Promise.resolve() : new Promise((k, x) => { const s = D.createElement("script"); s.src = src; s.onload = k; s.onerror = x; D.head.append(s); });
  const drop = () => { if (run) run.stop(); run = null; if (wk) wk.terminate(); wk = null; };
  function scene() {
    const s = S, g = getComputedStyle(s), v = k => g.getPropertyValue("--nu-" + k).trim(), W = innerWidth, H = innerHeight, cv = D.createElement("canvas"); cv.className = "lp-c"; cv.setAttribute("aria-hidden", "true");
    const o = { W, H, w: Math.min(W * .94, H * 1.15), h: s.m[2], r: Math.min(2, devicePixelRatio || 1, 1600 / Math.max(W, H)), still: quiet(), c: { bg: v("card-bg"), ink: v("ink"), soft: v("card-muted"), lime: v("accent"), tint: v("accent-tint") } };
    s.querySelector(".lp-w").replaceChildren(cv); crew();
    if (wk) { const f = cv.transferControlToOffscreen(); wk.postMessage({ cv: f, o }, [f]); return; }
    here().then(() => { if (S !== s) return; run = window.HXC(cv, o, f => requestAnimationFrame(f)); const k = () => run && run.hader(img); if (img.complete && img.naturalWidth) k(); else { img.onload = k; if (!img.src) img.src = "hx/run.webp"; } }, () => {});
  }
  const HXL = window.HXL = {
    is: w => !!F && F.contentWindow === w,
    // تُنادى مع سؤال «وأنت؟» حتى يكون المشهد حاضرًا قبل الاختيار
    warm() { if (asked) return; asked = true; const s = D.createElement("style"); s.textContent = CSS; D.head.append(s); crew(); if (!wk && !img.src) { here().catch(() => {}); img.src = "hx/run.webp"; } },
    // o: {from: العنصر المضغوط, src, url: العنوان الذي يظهر, back(), fail(), skip(): زر «الدخول مباشرة»}
    go(o) {
      if (S || F) return true; HXL.warm(); st = o; const t0 = performance.now(), q = quiet();
      S = D.createElement("div"); S.className = "lp" + (q ? " q" : ""); S.setAttribute("role", "status"); S.setAttribute("aria-label", L2("تُفتح الشاشة", "Opening"));
      S.innerHTML = `<div class="lp-w"></div><div class="lp-n"></div>`; const W = innerWidth, H = innerHeight, h = Math.min(H * .5, W * 1.05);
      F = D.createElement("iframe"); F.className = "lp-f"; F.title = L2("حاضرو", "Hadro"); F.src = o.src; F.onload = () => { try { F.contentWindow.document.URL; } catch (e) { location.assign(o.src); } };   // متصفح يعزل الإطار: تُفتح الصفحة وحدها
      const E = D.createElement("div"); E.className = "lp-e";
      D.body.append(S, E); S.E = E; S.at = t0; S.m = [W / 2, H * .87 - h / 2, h]; scene();
      const r = o.from.getBoundingClientRect(), a = move(r, true, q ? 0 : 520);
      // الإطار يبدأ بعد أن تملأ الحركة الشاشة، فلا يزاحمها
      a.then(() => { if (F) D.body.insertBefore(F, S); const u = D.getElementById("app"); if (u) { u.inert = true; } });
      try { history.pushState({ leap: 1 }, "", o.url || location.href); st.pushed = true; } catch (e) {}
      S.late = setTimeout(() => { if (!S) return; const n = S.querySelector(".lp-n"); n.innerHTML = `<button type="button">${L2("الدخول مباشرة", "Go to sign in")}</button>`; n.firstChild.onclick = () => o.skip(); }, 7000);
      S.fail = setTimeout(() => o.skip(), 30000); return true;
    },
    // تناديها الشاشة التالية حين تكتمل. r: {box(): موضع حاضر فيها, go(): تبدأ حركتها}
    ready(r) {
      if (!S || S.done) { if (r.go) r.go(); return; } S.done = true; clearTimeout(S.late); clearTimeout(S.fail); S.querySelector(".lp-n").textContent = "";
      const q = quiet(); setTimeout(async () => {
        if (!S) return; let b = null; try { b = r.box && r.box(); } catch (e) {} if (!b || !b.height || b.top > innerHeight) b = { left: innerWidth / 2 - 60, top: innerHeight * .4, width: 120, height: 200 };
        await move(b, false, q ? 0 : 640); if (!S) return; if (r.go) r.go(); const s = S; S = null;
        try { F && F.focus({ preventScroll: true }); } catch (e) {}
        if (!q) await Promise.all([s, s.E].map(e => e.animate({ opacity: [1, 0] }, { duration: 200, fill: "forwards" }).finished)); s.remove(); s.E.remove(); drop();
      }, q ? 0 : Math.max(0, 1700 - (performance.now() - S.at)));
    },
    // خروج من الإطار إلى الصفحة الرئيسية: تُرسم الشاشة تحته أولًا ثم يتلاشى
    leave(draw) {
      const f = F, s = S; F = S = null; if (s) { clearTimeout(s.late); clearTimeout(s.fail); } const u = D.getElementById("app"); if (u) u.inert = false; if (draw) draw();
      let l = "ar"; try { l = localStorage.getItem("cm_lang") === "en" ? "en" : "ar"; } catch (e) {} if (l !== (D.documentElement.lang === "en" ? "en" : "ar")) { [f, s, s && s.E].forEach(e => e && !e.isConnected && D.body.append(e)); return location.reload(); }   // غيّر اللغة داخل الإطار
      const o = [f, s, s && s.E].filter(e => e && e.isConnected), end = () => { o.forEach(e => e.remove()); if (s) drop(); }; if (quiet() || !o.length) return end();
      Promise.all(o.map(e => e.animate({ opacity: [1, 0] }, { duration: 320, easing: "ease-out", fill: "forwards" }).finished)).then(end, end);
    },
    back() { if (!F) return; const b = st.back, now = () => { if (F) HXL.leave(b); }; if (st.pushed) { history.back(); setTimeout(now, 400); } else now(); },
    done() { HXL.leave(st.done); },
    // للاختبار: كم رسمة خرجت حتى الآن، وهل حضر حاضر
    beat: () => run ? Promise.resolve({ n: run.n, hader: run.on }) : new Promise(k => { if (!wk) return k(null); const w = wk, f = e => { if (e.data && e.data.n !== undefined) { w.removeEventListener("message", f); k(e.data); } }; w.addEventListener("message", f); w.postMessage({ ask: 1 }); }),
    alone(u) { location.replace(u); }
  };
  addEventListener("popstate", () => { if (F || S) HXL.leave(st.back); });
  // يحرك الممر بين مستطيل صغير والشاشة كلها، ومركزه حاضر
  function move(r, open, ms) {
    const W = innerWidth, H = innerHeight, [hx, hy, hh] = S.m, p = 12, l = Math.max(0, r.left - p), t = Math.max(0, r.top - p), R = Math.min(W, r.left + r.width + p), B = Math.min(H, r.top + r.height + p), cx = (l + R) / 2, cy = (t + B) / 2;
    const s = open ? Math.max((R - l) / W, (B - t) / H, .3) : (B - t - 2 * p) / hh, far = { clipPath: `inset(${t}px ${W - R}px ${H - B}px ${l}px round 24px)` }, full = { clipPath: "inset(0px 0px 0px 0px round 0px)" };
    const wf = { transform: `translate(${cx - s * hx}px,${cy - s * hy}px) scale(${s})` }, w1 = { transform: "translate(0px,0px) scale(1)" }, ef = { inset: `${t}px ${W - R}px ${H - B}px ${l}px`, borderRadius: "24px" }, e1 = { inset: "-6px", borderRadius: "0px" };
    const o = { duration: ms, easing: open ? "cubic-bezier(.5,0,.15,1)" : "cubic-bezier(.65,0,.2,1)", fill: "forwards" }, k = (a, b) => open ? [a, b] : [b, a];
    return Promise.all([S.animate(k(far, full), o), S.querySelector(".lp-w").animate(k(wf, w1), o), S.E.animate(k(ef, e1), o)].map(a => a.finished));
  }
})();
