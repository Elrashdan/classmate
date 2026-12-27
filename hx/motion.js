/*!
 * Hadro · © 2026 أحمد محمد راشد حامد (Ahmed Mohamed Rashed Hamed). جميع الحقوق محفوظة. All rights reserved.
 * Interaction patterns adapted from UI Moments, (c) Guanmo, MIT License (hx/UI-MOMENTS-LICENSE.txt).
 */
// حركة الشكل الجديد. تعمل فوق الشاشات ولا تغيّر عملها: إن غاب هذا الملف أو أُوقفت الحركة يبقى كل زر كما هو.
(function () {
  const HX = window.HX; if (!HX || !HX.on) return;
  const D = document, R = D.documentElement, EASE = "cubic-bezier(.16,1,.3,1)", L2 = (ar, en) => R.lang === "en" ? en : ar;
  const still = HX.still = () => R.dataset.motion === "off" || R.dataset.motion !== "on" && matchMedia("(prefers-reduced-motion:reduce)").matches;
  // من شغّل الحركة بنفسه من الإعدادات وجهازه يوقفها (توفير البطارية مثلًا): اختياره هو الذي يُنفَّذ
  const swap = (rules, on) => { for (const r of rules) { if (r.media && /prefers-reduced-motion/.test(r._hm || r.media.mediaText)) { r._hm = r._hm || r.media.mediaText; r.media.mediaText = !on ? r._hm : /no-preference/.test(r._hm) ? "all" : "not all"; } else if (r.cssRules && r.cssRules.length && !r.selectorText) swap(r.cssRules, on); } };
  HX.motion = () => { const on = R.dataset.motion === "on" && matchMedia("(prefers-reduced-motion:reduce)").matches; for (const s of D.styleSheets) try { swap(s.cssRules, on); } catch (e) {} };
  if (R.dataset.motion === "on") HX.motion(); addEventListener("load", () => { if (R.dataset.motion === "on") HX.motion(); });
  const buzz = n => { if (!still() && navigator.vibrate) try { navigator.vibrate(n); } catch (e) {} };
  const TICK = '<svg class="hm-tick" viewBox="0 0 20 20" aria-hidden="true"><path pathLength="1" d="M4.5 10.5l3.5 3.5 7.5-8"/></svg>';
  const raf = f => requestAnimationFrame(f);
  // ينتظر ما ترسمه الضغطة (قد يُعاد رسم الشاشة كلها)، ثم ينفّذ مرة واحدة
  const after = (test, f, ms) => { const t0 = performance.now(), go = () => { const x = test(); if (x) return f(x); if (performance.now() - t0 < (ms || 500)) raf(go); }; raf(go); };

  /* ---------- الأزرار ---------- */
  // علامة «تم» فوق الزر نفسه، وعرضه ثابت. تعود كما كانت وحدها.
  HX.done = (b, label, ms) => {
    if (!b || !b.isConnected) return Promise.resolve(); clearTimeout(b._hm); b.querySelectorAll(":scope>.hm-okl").forEach(x => x.remove());
    if (b.dataset.hm !== "done") b.style.setProperty("--hm-c", getComputedStyle(b).color);
    const s = D.createElement("span"); s.className = "hm-okl"; s.setAttribute("aria-hidden", "true"); s.innerHTML = TICK + (label ? "<span></span>" : ""); if (label) s.lastChild.textContent = label;
    b.append(s); b.dataset.hm = "done"; buzz(14); if (label && s.scrollWidth > b.clientWidth) s.lastChild.remove();
    return new Promise(r => { b._hm = setTimeout(() => { s.remove(); delete b.dataset.hm; b.style.removeProperty("--hm-c"); r(); }, ms || 1600); });
  };
  const fly = b => { if (still()) return; const s = D.createElement("span"); s.className = "hm-fly"; s.setAttribute("aria-hidden", "true"); s.innerHTML = '<svg viewBox="0 0 20 20"><path d="M17.5 2.5 9 11M17.5 2.5l-5 15-3.5-6.5L2.5 7.5l15-5Z"/></svg>'; if (getComputedStyle(b).position === "static") b.style.position = "relative"; b.append(s); setTimeout(() => s.remove(), 480); };
  let last = null;
  D.addEventListener("click", e => { last = e.target.closest && e.target.closest("button,a"); const b = last && last.closest("[data-fly]"); if (!b || b.disabled) return; const id = b.id; after(() => { const x = b.isConnected ? b : id && D.getElementById(id); return x && (x.disabled || x.getAttribute("aria-busy") === "true") && x; }, fly, 250); }, true);
  // النسخ: أي زر نسخ يتحول إلى علامة بعد نجاح النسخ فعلًا
  try { const c = navigator.clipboard, w = c && c.writeText; if (w) c.writeText = t => { const b = last; return w.call(c, t).then(r => { if (b && b.isConnected && b.matches(".nu-b,.hxs-mi,.btn")) HX.done(b, L2("تم النسخ", "Copied")); return r; }); }; } catch (e) {}

  /* اللمسة: دائرة تنتشر من مكان الإصبع في كل زر أو بطاقة تُضغط. إن تحوّلت اللمسة إلى تمرير تختفي. */
  let wave = null; const calm = () => { if (!wave) return; const w = wave; wave = null; w.dataset.out = ""; setTimeout(() => w.remove(), 260); };
  D.addEventListener("pointerdown", e => {
    calm(); if (e.button !== 0 || still() || !e.target.closest) return; const b = e.target.closest("button,summary,a[role=button],.filepick"); if (!b || b.disabled || b.closest(".nu-sw,.hd-toastpop,.leaflet-container") || b.matches("[role=switch],[data-holding]")) return;
    const r = b.getBoundingClientRect(); if (r.height < 34 || r.width < 34) return; const c = getComputedStyle(b); if (c.display === "inline") return; if (c.position === "static") b.style.position = "relative";
    const x = e.clientX - r.left - b.clientLeft, y = e.clientY - r.top - b.clientTop, d = 2 * Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y)), w = wave = D.createElement("span"); w.className = "hm-wave"; w.setAttribute("aria-hidden", "true"); w.innerHTML = `<i style="width:${d}px;height:${d}px;left:${x - d / 2}px;top:${y - d / 2}px"></i>`; b.append(w); setTimeout(() => { if (wave === w) calm(); else w.remove(); }, 900);
  }, true);
  ["pointerup", "pointercancel"].forEach(k => D.addEventListener(k, () => { if (wave) setTimeout(calm, 90); }, true));

  /* الضغط المطوّل على ما لا رجعة فيه. لوحة المفاتيح وقارئ الشاشة يعملان بضغطة عادية، لأن سؤال التأكيد يسبقه. */
  let hold = null;
  const drop = () => { if (!hold) return; clearTimeout(hold.t); delete hold.b.dataset.holding; hold = null; };
  D.addEventListener("pointerdown", e => { const b = e.button === 0 && e.target.closest && e.target.closest("[data-hold]"); if (!b || b.disabled) return; drop(); b.dataset.holding = ""; hold = { b, t: setTimeout(() => { const x = hold && hold.b; drop(); if (!x || !x.isConnected) return; if (navigator.vibrate) try { navigator.vibrate(12); } catch (z) {} x._go = 1; x.click(); x._held = Date.now(); }, 800) }; }, true);
  ["pointerup", "pointercancel"].forEach(k => D.addEventListener(k, drop, true));
  D.addEventListener("pointerout", e => { if (hold && !hold.b.contains(e.relatedTarget)) drop(); }, true);
  D.addEventListener("contextmenu", e => { if (e.target.closest && e.target.closest("[data-hold]")) e.preventDefault(); });
  D.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-hold]"); if (!b) return; if (b._go || e.detail === 0) { b._go = 0; return; }
    e.preventDefault(); e.stopImmediatePropagation(); const s = b.querySelector("span") || b; if (b._t || Date.now() - (b._held || 0) < 1500) return; const t = s.textContent; s.textContent = L2("استمر في الضغط", "Keep holding"); b._t = setTimeout(() => { b._t = 0; s.textContent = t; }, 1400);
  }, true);

  /* ---------- الاختيار: المؤشر ينزلق من القديم إلى الجديد ---------- */
  const SEG = ".hxg-seg,.hxt-tabs,.hxt-f,.hxu-seg,.hxu-days,.adm-tabs,.tt-seg,.hxr-t,.hxf-seg,.hxf-pre,.hxs-f,.hxs-op,.hxt-ra>div,.rgm-tg", on = b => ["aria-pressed", "aria-selected", "aria-checked"].some(a => b.getAttribute(a) === "true");
  const btns = g => [...g.querySelectorAll("button")], sameKind = g => [...D.getElementsByClassName(g.classList[0] || "-")];
  const box = (g, b) => { const a = g.getBoundingClientRect(), r = b.getBoundingClientRect(); return { x: r.left - a.left - g.clientLeft + g.scrollLeft, y: r.top - a.top - g.clientTop + g.scrollTop, w: r.width, h: r.height }; };
  D.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("button"), g = b && b.closest(SEG); if (!g || b.disabled || still()) return;
    const l = btns(g), i = l.indexOf(b), was = l.filter(on); if (on(b) || was.length > 1) return;
    const from = was[0] ? box(g, was[0]) : null, col = getComputedStyle(b).color, n = g.className ? sameKind(g).indexOf(g) : -1;
    after(() => { const h = g.isConnected ? g : n >= 0 ? sameKind(g)[n] : null, x = h && btns(h); return x && x.length === l.length && on(x[i]) && { h, b: x[i] }; }, o => slide(o.h, o.b, from, col));
  }, true);
  function slide(g, b, from, col) {
    const old = b.style.transition; b.style.transition = "none"; const c = getComputedStyle(b), bg = c.backgroundColor, sh = c.boxShadow, img = c.backgroundImage;
    if (img !== "none" || /, 0\)$|^transparent$/.test(bg)) { b.style.transition = old; return; }
    const to = box(g, b), t = D.createElement("i"), o = { duration: from ? 260 : 200, easing: EASE }; t.className = "hm-thumb"; t.setAttribute("aria-hidden", "true");
    const gs = getComputedStyle(g); if (gs.position === "static") g.style.position = "relative"; g.style.isolation = "isolate";
    Object.assign(t.style, { width: to.w + "px", height: to.h + "px", translate: `${to.x}px ${to.y}px`, background: bg, boxShadow: sh, borderRadius: c.borderRadius }); g.append(t);
    if (from) t.animate([{ translate: `${from.x}px ${from.y}px`, width: from.w + "px", height: from.h + "px" }, { translate: `${to.x}px ${to.y}px`, width: to.w + "px", height: to.h + "px" }], o);
    else t.animate([{ scale: .4, opacity: 0 }, { scale: 1, opacity: 1 }], o);
    b.animate([{ backgroundColor: "transparent", boxShadow: "none", color: col }, { backgroundColor: "transparent", boxShadow: "none", color: c.color }], o);
    setTimeout(() => { t.remove(); b.style.transition = old; }, o.duration);
  }
  // المفتاح: ينزلق حتى لو أُعيد رسم الشاشة
  D.addEventListener("click", e => {
    const s = e.target.closest && e.target.closest("[role=switch]"); if (!s || s.disabled || still()) return; const st = x => x.matches("input") ? x.checked : x.getAttribute("aria-checked") === "true", was = s.matches("input") ? !s.checked : st(s); buzz(8);
    const key = s.id ? "#" + CSS.escape(s.id) : [...s.attributes].filter(a => a.name.startsWith("data-")).map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join(""); if (!key) return;
    after(() => { if (s.isConnected) return null; const x = D.querySelector("[role=switch]" + key); return x && st(x) !== was && x; }, x => { const k = x.querySelector("i") || x, d = (st(x) ? -1 : 1) * 20 * (k.matches(".hxf-sw i") || getComputedStyle(x).direction !== "rtl" ? 1 : -1); try { k.animate([{ translate: d + "px" }, { translate: "0px" }], { duration: 260, easing: EASE, pseudoElement: "::after" }); } catch (z) {} }, 300);
  }, true);

  /* ---------- القوائم ---------- */
  D.addEventListener("click", e => { D.querySelectorAll(".hm-mn[open]").forEach(m => { if (!m.contains(e.target) || e.target.closest("[role=menu]")) m.open = false; }); }, true);
  D.addEventListener("keydown", e => { if (e.key !== "Escape") return; const m = D.querySelector(".hm-mn[open]"); if (m) { e.preventDefault(); e.stopPropagation(); m.open = false; m.querySelector("summary").focus(); } }, true);
  // تغيّر الصفوف: ما بقي ينتقل إلى مكانه، والجديد يظهر، حول رسم متزامن
  HX.flip = (root, sel, key, change) => {
    if (still() || !root) return change(); const all = () => [...root.querySelectorAll(sel)].slice(0, 40), old = new Map(all().map(x => [key(x), x.getBoundingClientRect()])); change(); if (!old.size) return;
    const now = all(), ks = now.map(key), was = [...old.keys()]; if (ks.length === was.length && ks.every((k, i) => k === was[i])) return;
    if (!ks.some(k => old.has(k))) return;
    now.forEach((x, i) => { const o = old.get(ks[i]), r = x.getBoundingClientRect(); if (!o) x.animate([{ opacity: 0, transform: "translateY(8px)" }, {}], { duration: 260, easing: EASE }); else if (Math.abs(o.top - r.top) > 1 || Math.abs(o.left - r.left) > 1) x.animate([{ transform: `translate(${o.left - r.left}px,${o.top - r.top}px)` }, { transform: "none" }], { duration: 260, easing: EASE }); });
  };
  // النافذة المغلقة تنزل ثم تختفي. لا تستقبل ضغطًا ولا يراها قارئ الشاشة.
  HX.bye = el => { if (still()) return el.remove(); el.classList.add("nu-bye"); el.inert = true; el.setAttribute("aria-hidden", "true"); setTimeout(() => el.remove(), el.matches(".nu-hader") ? 240 : 150); };

  /* ---------- الأرقام ---------- */
  const roll = (a, b) => { a = String(a); b = String(b); const w = Math.max(a.length, b.length), up = parseFloat(b) >= parseFloat(a); a = a.padStart(w); b = b.padStart(w); return `<span class="hm-roll" aria-hidden="true">${[...b].map((c, i) => c === a[i] ? `<i>${c}</i>` : up ? `<span><i>${a[i]}</i><i>${c}</i></span>` : `<span class="dn"><i>${c}</i><i>${a[i]}</i></span>`).join("")}</span>`; };
  const seen = {};
  HX.count = (el, v, k) => { const o = seen[k]; seen[k] = v; if (!el || o == null || o === v || still()) return; el.innerHTML = roll(o, v) + `<span class="hm-sr">${v}</span>`; clearTimeout(el._r); el._r = setTimeout(() => { if (el.isConnected) el.textContent = v; }, 420); };
  D.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("[data-step],[data-gstep]"), p = b && b.parentElement, i = p && p.querySelector("input"); if (!i || still()) return; const a = i.value || "0";
    after(() => i.isConnected && i.value !== a && i, () => { const c = getComputedStyle(i), o = D.createElement("span"); if (!/^[\d.]+$/.test(a + i.value)) return; p.querySelectorAll(".hm-over").forEach(x => x.remove()); if (getComputedStyle(p).position === "static") p.style.position = "relative"; o.className = "hm-over"; Object.assign(o.style, { left: i.offsetLeft + "px", top: i.offsetTop + "px", width: i.offsetWidth + "px", height: i.offsetHeight + "px", font: c.font, color: i._c || (i._c = c.color) }); o.innerHTML = roll(a, i.value); p.append(o); i.style.color = "transparent"; clearTimeout(i._r); i._r = setTimeout(() => { o.remove(); i.style.color = ""; }, 380); }, 120);
  }, true);

  /* ---------- الجرس ---------- */
  let bell = null;
  HX.bell = (b, n) => { const o = bell; bell = n; if (!b || o == null || n <= o || still()) return; b.classList.remove("hm-ringing"); void b.offsetWidth; b.classList.add("hm-ringing"); setTimeout(() => b.classList.remove("hm-ringing"), 700); };

  /* ---------- قوة كلمة السر: أول درجة هي شرط الخادم نفسه ---------- */
  D.addEventListener("input", e => {
    const i = e.target; if (!i.matches || !i.matches("input[autocomplete=new-password]")) return; const f = i.form || i.closest("dialog,.sht,.stack,.card,.panel,#app") || D, all = [...f.querySelectorAll("input[autocomplete=new-password]")]; if (all[0] !== i) return;
    const lb = i.closest("label") || i, say = (lb.textContent + " " + i.placeholder + " " + (f === D ? "" : f.textContent)).match(/(\d+) (?:أحرف|خانات|characters)/), min = say ? +say[1] : 8; let m = lb.nextElementSibling; if (!m || !m.classList.contains("hm-pw")) { m = D.createElement("div"); m.className = "hm-pw"; m.innerHTML = '<span aria-hidden="true">' + [0, 1, 2, 3].map(n => `<i style="--n:${n}"></i>`).join("") + '</span><small role="status"></small>'; lb.after(m); void m.offsetWidth; }
    const v = i.value, n = !v ? 0 : v.length < min ? 1 : Math.min(4, 2 + (v.length >= min + 4) + (/\d/.test(v) && /\D/.test(v)) * 1); m.hidden = !v;
    m.style.setProperty("--t", ["", "var(--nu-bad)", "#D97706", "var(--nu-accent-ink)", "var(--nu-accent-ink)"][n]); m.querySelectorAll("i").forEach((x, j) => x.toggleAttribute("data-on", j < n));
    m.querySelector("small").textContent = ["", L2(`أقل من ${min} خانات`, `Shorter than ${min} characters`), L2("مقبولة", "Accepted"), L2("جيدة", "Good"), L2("قوية", "Strong")][n];
  }, true);

  /* ---------- التحديث بالسحب: للمس، ومن أعلى الشاشة فقط ----------
     HX.pull = دالة تعيد التحميل وترجع وعدًا، تضعها كل صفحة. */
  let y0 = null, x0 = 0, y = 0, ring = null, busy = false;
  const top = t => { for (let x = t; x && x !== D.body; x = x.parentElement) { if (x.scrollTop > 0) return false; if (x.matches("input,textarea,select,canvas,video,.leaflet-container")) return false; } return (D.scrollingElement || R).scrollTop <= 0; };
  D.addEventListener("touchstart", e => { y0 = null; if (busy || !HX.pull || HX.pull.ok && !HX.pull.ok() || e.touches.length !== 1 || D.querySelector("dialog[open]")) return; const m = e.target.closest && e.target.closest(".nu-app>.main"); if (!m || !top(e.target)) return; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; }, { passive: true });
  D.addEventListener("touchmove", e => {
    if (y0 == null) return; const dy = e.touches[0].clientY - y0, dx = Math.abs(e.touches[0].clientX - x0);
    if (!ring) { if (dy < -4 || dx > 12 && dx > dy) { y0 = null; return; } if (dy < 12) return; const m = D.querySelector(".nu-app"); if (!m) return; ring = D.createElement("div"); ring.className = "hm-pull"; ring.dataset.drag = ""; ring.setAttribute("aria-hidden", "true"); ring.innerHTML = '<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.9"/></svg>'; ring.style.top = D.querySelector(".nu-app>.main").offsetTop + 8 + "px"; m.append(ring); }
    if (e.cancelable) e.preventDefault(); y = Math.max(0, Math.min(92, (dy - 12) * .5)); ring.style.setProperty("--y", y); ring.style.setProperty("--p", Math.min(1, y / 60) * 82);
  }, { passive: false });
  const end = async e => {
    y0 = null; const r = ring; if (!r || busy) return; ring = null; delete r.dataset.drag; const go = e.type === "touchend" && y >= 60; y = 0;
    if (go) { busy = true; r.dataset.busy = ""; r.style.setProperty("--y", 62); r.style.setProperty("--p", 28); const m = D.querySelector(".nu-app"); try { await Promise.all([HX.pull(), new Promise(z => setTimeout(z, 500))]); } catch (z) {} if (!r.isConnected && m && m.isConnected) m.append(r); busy = false; }
    r.style.setProperty("--y", 0); setTimeout(() => r.remove(), 280);
  };
  D.addEventListener("touchend", end); D.addEventListener("touchcancel", end);
})();
