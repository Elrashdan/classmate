// الحكاية: لقطات متتابعة، كل لقطة كادر يدخل من أسفل ويكبر حتى يملأ الشاشة ثم يخرج من أعلى. a = موضع التمرير داخل اللقطة بوحدة ارتفاع الشاشة.
import { T, C, Stage, look } from "./ink.js";
import { Drawn } from "./hader.js";
import * as World from "./world.js";

const $ = q => document.querySelector(q), V = (...p) => new T.Vector3(...p), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
await Promise.all([document.fonts.load("900 40px Cairo", "مكتبة 09"), document.fonts.load("800 40px Cairo", "09:00")]);
const load = async k => { $("#pc").textContent = k; $("#ld").style.setProperty("--k", k / 100); await new Promise(r => setTimeout(r, 0)); };
await load(35); const stage = new Stage($("#c")), H = await new Drawn().load(); await load(50);
const lib = World.library(); await load(65); const shf = World.shelf(); await load(75); const sem = World.seminar(), hrs = World.hours(); await load(88); const cap = World.caps(), ed = World.edge(); await load(95);
const sets = [lib, shf, sem, hrs, cap, ed]; stage.scene.add(...sets);

// مسار كاميرا ناعم يمر بكل المفاتيح
function rail(keys) {
  const at = (f, a) => { let i = 0; while (i < keys.length - 2 && a > keys[i + 1].a) i++; const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(keys.length - 1, i + 2)], h = k2.a - k1.a, t = cl((a - k1.a) / h), g = n => { const p0 = f(k0)[n], p1 = f(k1)[n], p2 = f(k2)[n], p3 = f(k3)[n], m1 = k0 === k1 ? 0 : (p2 - p0) / (k2.a - k0.a) * h, m2 = k3 === k2 ? 0 : (p3 - p1) / (k3.a - k1.a) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * p2 + (t3 - t2) * m2; }; return [0, 1, 2].map(g); };
  return a => { const p = at(k => k.p, a), l = at(k => k.l, a), f = at(k => [k.f, k.r || 0, 0], a); return { pos: V(...p), look: V(...l), fov: f[0], roll: f[1] }; };
}
const SHAPE = { // [شكل الكادر, شكله وهو يملأ الشاشة]
  cut: [[[.0, .0], [.86, 0], [1, .12], [1, 1], [.14, 1], [0, .88]], [[0, 0], [1, 0], [1, 0], [1, 1], [0, 1], [0, 1]]],
  slant: [[[0, .1], [1, 0], [1, .9], [0, 1]], [[0, 0], [1, 0], [1, 1], [0, 1]]],
  slant2: [[[0, 0], [1, .1], [1, 1], [0, .9]], [[0, 0], [1, 0], [1, 1], [0, 1]]],
  hex: [[[.5, 0], [1, .24], [1, .76], [.5, 1], [0, .76], [0, .24]], [[.5, 0], [1, 0], [1, 1], [.5, 1], [0, 1], [0, 0]]],
  box: [[[0, 0], [1, 0], [1, 1], [0, 1]], [[0, 0], [1, 0], [1, 1], [0, 1]]]
};
const pick = (l, k) => l[Math.min(l.length - 1, Math.max(0, Math.floor(k * l.length)))], beat = t => Math.floor(t * 12); // الرسم على اثنين: 12 رسمة في الثانية
const span = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const swing = (l, n) => { const m = 2 * l.length - 2, i = ((n % m) + m) % m; return l[i < l.length ? i : m - i]; }; // ذهاب وعودة بلا قفزة
const fog = (c, a, b) => { look.uFog.value.set(c); look.uFogR.value.set(a, b); };

const wideScreen = () => innerWidth > innerHeight;
const slow = t => Math.floor(t * 7.5) % 30; // حركات الموقع نفسها: 30 رسمة في أربع ثوان، تعود إلى أولها بلا قفزة
const TO = { tall: [[-1.32, 3.98, .5], [0, 4.2, .4], [1.32, 3.98, .5]], wide: [[-2.6, 2.9, .5], [2.05, 3.5, .4], [3.5, 2.5, .6]] };
const SHOTS = [
  { set: lib, L: 2.7, shape: "cut", sun: V(.35, .75, .6), span: 12, far: a => 1.02, // الغلاف: حاضر نائم بين كتبه في المكتبة، ثم تنقلب اللافتة: التسجيل مفتوح
    rails: { tall: rail([{ a: 0, p: [.5, 1.5, 8.6], l: [.05, 2.7, 0], f: 48, r: -.025 }, { a: .8, p: [-.3, 1.3, 6.4], l: [0, 1.75, 0], f: 46, r: .01 }, { a: 1.15, p: [-.2, 1.5, 7.2], l: [0, 2.5, 0], f: 48 }, { a: 1.8, p: [0, 1.6, 7.4], l: [0, 2.45, 0], f: 49, r: 0 }, { a: 2.7, p: [.25, 1.7, 7.1], l: [0, 2.3, 0], f: 49, r: .015 }, { a: 3.7, p: [.5, 3.4, 7.6], l: [0, 2.6, -2], f: 46 }]), wide: rail([{ a: 0, p: [1.2, 1.5, 8.2], l: [2.5, 2.35, 0], f: 44, r: -.02 }, { a: .8, p: [-.3, 1.4, 6.6], l: [0, 1.9, 0], f: 44, r: .01 }, { a: 1.15, p: [-.2, 1.6, 7.8], l: [0, 2.6, 0], f: 46 }, { a: 1.8, p: [0, 1.6, 8], l: [0, 2.6, 0], f: 46 }, { a: 2.7, p: [.25, 1.7, 7.7], l: [0, 2.6, 0], f: 46, r: .015 }, { a: 3.7, p: [.5, 3.4, 8], l: [0, 2.6, -2], f: 46 }]) },
    cam(a) { return this.rails[wideScreen() ? "wide" : "tall"](a); },
    go(a, t) { fog("#ffffff", 26, 70); const T = beat(t); lib.hang(ss(.62, .98, a), ss(1.12, 1.42, a));
      if (a < 1.42) H.at(lib, "sleep", slow(t), 0, 0, .7, .03); else H.at(lib, "hero", a < 1.54 ? 29 : a < 1.66 ? 30 : a < 1.78 ? 31 : swing(span(32, 35), T >> 1), 0, a < 1.66 ? Math.sin(cl((a - 1.42) / .24) * Math.PI) * .45 : 0, .7, .03);
      this.focus = V(0, 1, 0); } },
  { set: shf, L: 3.1, title: "المقررات", shape: "slant2", span: 9, sun: V(-.3, .7, .75), far: () => 1.12, // رف اللائحة: تضيء مقرراتها وحدها، ثم تخرج ثلاثة كتب إليه
    cam: rail([{ a: -1, p: [1.6, 5.6, 7.4], l: [0, 5.4, 0], f: 48, r: .05 }, { a: 0, p: [.9, 4.3, 7.8], l: [0, 4, 0], f: 48, r: .03 }, { a: .7, p: [-.4, 2.6, 6.9], l: [0, 2.7, 0], f: 48, r: -.015 }, { a: 1.5, p: [-.2, 2.6, 7.2], l: [0, 2.75, 0], f: 48 }, { a: 2.1, p: [.2, 2.2, 7.3], l: [0, 2.45, .5], f: 48 }, { a: 3.1, p: [.35, 2.1, 7], l: [0, 2.35, .5], f: 48, r: .015 }, { a: 4.1, p: [.6, 3.4, 8], l: [0, 2.6, 0], f: 46 }]),
    go(a, t) { fog("#ffffff", 40, 90); shf.lit.visible = a > .95; shf.lit.position.z = ss(.95, 1.25, a) * .34 - .3; shf.out(ss(1.75, 2.6, a), still ? 0 : t, TO[wideScreen() ? "wide" : "tall"]);
      H.at(shf, a < 2.2 ? "think" : "tablet", slow(t), 0, 0, .3, .02); this.focus = V(0, 1.5, 0); } },
  { set: sem, L: 3.1, title: "المقاعد", shape: "hex", span: 10, sun: V(.35, .75, .7), far: () => 1.1, // كرسي واحد خال، ثم يظهر حاضر خلف الطاولة ومعه ورقة الحجز
    cam: rail([{ a: -1, p: [-3.4, 2.8, 8.4], l: [-1.4, 3.2, 0], f: 48, r: -.05 }, { a: 0, p: [-1.8, 2.7, 8.2], l: [-.5, 3.4, 0], f: 48, r: -.03 }, { a: .7, p: [-.2, 2.6, 7.9], l: [0, 3.3, 0], f: 48 }, { a: 1.35, p: [.15, 2.4, 6.6], l: [0, 2.75, 0], f: 48, r: .015 }, { a: 1.9, p: [0, 2.5, 6.7], l: [0, 3.05, 0], f: 48 }, { a: 3.1, p: [-.3, 2.5, 6.4], l: [0, 3.05, 0], f: 48, r: -.01 }, { a: 4.1, p: [-.6, 3.4, 7.6], l: [0, 2.8, 0], f: 46 }]),
    go(a, t) { fog("#ffffff", 40, 90); const T = beat(t), u = cl((a - 1.5) / .3), up = u < .62 ? 1.12 * Math.sin(u / .62 * Math.PI / 2) : 1 + .12 * (1 - ss(.62, 1, u)); sem.left(a > 1.86 ? 0 : 1); sem.seat.visible = a < 1.66;
      if (a < 1.5) H.hide(); else H.at(sem, "paper", swing(span(0, 5), T >> 2), 0, mix(-1.7, 1.04, up), .02, null); this.focus = V(0, 1.5, 0); } },
  { set: hrs, L: 3, title: "الساعات", shape: "slant", span: 9, sun: V(-.35, .75, .7), far: () => 1.16, // يقفز من كتاب إلى كتاب، وكل درجة تزيد ساعاته
    cam(a) { const p = this.pos(cl((a - .1) / 2.5) * 5), k = ss(2.2, 3, a); return { pos: V(p[0] + mix(1.1, .1, k), p[1] + mix(1.5, 1.2, k), p[2] + mix(6.7, 7.6, k)), look: V(p[0] + mix(.35, 0, k), p[1] + mix(1.35, 1.3, k), p[2]), fov: 48, roll: mix(-.03, .01, k) }; },
    pos(q) { const i = Math.min(4, Math.floor(q)), f = q - i, A = World.STEP(i), B = World.STEP(i + 1), e = ss(.1, .9, f); return [0, 1, 2].map(n => mix(A[n], B[n], e)); },
    go(a, t) { fog("#ffffff", 40, 110); const T = beat(t), q = cl((a - .1) / 2.5) * 5, i = Math.min(4, Math.floor(q)), f = q - i, e = cl((f - .2) / .6), A = World.STEP(i), B = World.STEP(i + 1), at = [0, 1, 2].map(n => mix(A[n], B[n], ss(0, 1, e))), y = at[1] + Math.sin(e * Math.PI) * .85, air = e > 0 && e < 1; hrs.light(i + (e > .85 ? 1 : 0) + .7);
      const top = q >= 4.8; H.at(hrs, top ? "hero" : air ? "joy" : "point", top ? still ? 14 : pick(span(0, 12), (a - 2.5) / .3) + (a > 2.8 ? swing(span(0, 6), T >> 1) : 0) : slow(t), at[0], y + (air ? .1 : 0), at[2] + .15, mix(A[1], B[1], e > .5 ? 1 : 0) + .02); this.focus = V(at[0], at[1], 0); } },
  { set: cap, L: 1.5, shape: "cut", span: 12, sun: V(-.3, .6, .8), // رقصة التخرج
    cam: rail([{ a: -1, p: [0, -1, 11], l: [0, 0, 0], f: 44, r: -.08 }, { a: 0, p: [-.4, .1, 9], l: [0, .35, 0], f: 44, r: -.04 }, { a: 1.5, p: [.4, .3, 8.2], l: [0, .35, 0], f: 44, r: .04 }, { a: 2.5, p: [0, 1, 11], l: [0, 0, 0], f: 44 }]),
    go(a, t) { fog("#c8f23a", 900, 999); cap.tick(t + a * 2); H.at(cap, "dance", beat(t) % 8, 0, -1.83, 0, -1.82, 1.18); this.focus = V(0, 0, 0); } },
  { set: ed, L: .5, last: true, shape: "box", sun: V(-.3, .7, .75), span: 5, // واقف على حافة بطاقة الدخول
    cam: () => ({ pos: V(0, 1.5, 8), look: V(0, 1.22, 0), fov: 26, roll: 0 }),
    go(a, t) { fog("#fff", 900, 999); H.at(ed, "peace", still ? 0 : slow(t), 0, 0, .75, null, .95); this.focus = V(0, 0, 0); } }
];
let at = 0; for (const s of SHOTS) { if (s !== SHOTS[0]) at += s.title ? .62 : .04; s.s = at; at += s.L + 1; } const END = at - 1;
export const marks = SHOTS.map(s => s.s);

const quiet = matchMedia("(prefers-reduced-motion:reduce)"); let still = quiet.matches; try { const m = localStorage.getItem("cm_hd_motion"); if (m) still = m === "off"; } catch { }
const caps = [...document.querySelectorAll("[data-s]")].map(e => ({ e, s: +e.dataset.s, a: e.dataset.a.split(" ").map(Number), up: +(e.dataset.up || 0) })), chaps = [...document.querySelectorAll("[data-ch]")].map(e => ({ e, s: SHOTS[+e.dataset.ch].s }));
let FULL = .56, w = 0, h = 0, q = Math.min(devicePixelRatio || 1, 1.75), y = 0, ty = 0, t = 0, last = 0, lag = 0, dirty = 3, iris = still ? 9 : 0, live = false;
function size() { w = innerWidth; h = $("#sc").clientHeight || innerHeight; FULL = h < 680 ? .42 : .56; $("#end").style.top = FULL * 100 + "%"; stage.size(w, h, Math.min(q, 1.75)); $("#pg").style.height = (END + 1) * h + "px"; ty = $("#sc").scrollTop / h; dirty = 3; }
const rect = (a, s) => {
  const wide = w > h, tE = cl(a + 1), u = cl(a - s.L), full = s.last ? FULL : 1;
  if (a < 0) { const e = ss(.12, 1, tE), W = mix(wide ? .7 : .86, 1, e), Hh = mix(.6, 1, e) * full; return { e, x: (1 - W) / 2 * w, y: (1 - tE) * h, w: W * w, h: Hh * h }; }
  if (u > 0 && !s.last) { const e = 1 - ss(0, .88, u), W = mix(wide ? .7 : .86, 1, e), Hh = mix(.6, 1, e); return { e, x: (1 - W) / 2 * w, y: (1 - u - Hh) * h, w: W * w, h: Hh * h }; }
  return { e: 1, x: 0, y: 0, w, h: full * h + (s.last ? 3 : 0) };
};
const shape = (n, e) => SHAPE[n][0].map((p, i) => [mix(p[0], SHAPE[n][1][i][0], e), mix(p[1], SHAPE[n][1][i][1], e)]);
function paint() {
  stage.clear("#ffffff"); if (stage.r.getContext().isContextLost()) return;
  for (const s of SHOTS) {
    const a = y - s.s; if (a <= -1 || (a >= s.L + 1 && !s.last)) continue;
    const r = rect(a, s); if (r.y >= h || r.y + r.h <= 0) continue;
    sets.forEach(g => g.visible = g === s.set); s.go(a, t);
    const o = V(s.set.position.x, 0, 0), sway = still ? 0 : 1, fix = v => { if (s.far && w > h) v.pos.sub(v.look).multiplyScalar(s.far(a)).add(v.look); v.pos.add(o); v.look.add(o); v.pos.x += Math.sin(t * .6) * .035 * sway; v.pos.y += Math.sin(t * .83) * .025 * sway; v.sun = (s.sun.call ? s.sun(a) : s.sun.clone()).normalize(); v.span = s.span; v.focus = s.focus.clone().add(o); H.look(v.pos, o); s.set.updateMatrixWorld(true); return v; };
    stage.draw({ ...r, poly: shape(s.shape, r.e), border: (1 - ss(.9, 1, r.e)) * 3.5, round: 22 * (1 - ss(.8, 1, r.e)), iris: s === SHOTS[0] ? iris : 9, line: Math.max(1.35, Math.min(w, h) / 330) }, fix(s.view ? s.view(a, t) : s.cam(a), a));
  }
}
function words() {
  for (const c of caps) { const a = y - SHOTS[c.s].s, [i, o] = c.a, k = c.s === 0 && i < 0 ? (live ? 1 : 0) : ss(i, i + .16, a), x = ss(o - .14, o, a); c.e.style.visibility = k > .01 && x < .99 ? "visible" : "hidden"; c.e.style.opacity = 1 - x; c.e.style.setProperty("--in", k); c.e.style.translate = `0 ${(-(a - Math.max(0, i)) * c.up - x * .06) * h}px`; }
  for (const c of chaps) { const p = (c.s - 1 - .31 - y + 1) ; c.e.style.translate = `0 ${p * h}px`; c.e.style.opacity = ss(.03, .16, p); c.e.style.visibility = p > -.4 && p < 1.2 ? "visible" : "hidden"; }
  const e = SHOTS.at(-1), a = y - e.s, p = cl(-a); $("#end").style.translate = `0 ${p * h}px`; $("#end").style.visibility = p < .99 ? "visible" : "hidden"; $("#end").inert = p > .2; $("#cue").style.opacity = 1 - ss(.05, .3, y); $("#bar").style.scale = `${cl(y / END)} 1`; document.body.classList.toggle("fin", p < .3);
}
function frame(n) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (n - last) / 1000 || .016); last = n;
  const d = ty - y; if (still) { if (d) { y = ty; dirty = 2; } } else { t += dt; y += Math.abs(d) < .0004 ? d : d * (1 - Math.exp(-dt * 9)); if (live && iris < 1.2) iris += dt * .9 * (iris + .12) * 3; else if (iris < 9 && live) iris = 9; if (live || !host) dirty = 1; }
  if (!dirty || document.hidden) return; dirty--; paint(); words();
  if (!still && live) { lag = lag * .95 + (dt > .03 ? 1 : 0) * .05; if (lag > .6 && q > 1.3) { q = Math.max(1.3, q - .2); lag = 0; size(); } }
}
$("#sc").addEventListener("scroll", () => { ty = $("#sc").scrollTop / h; }, { passive: true }); addEventListener("resize", size);
// العربية هي الأصل، والإنجليزية من data-en. تتبدل الكلمات واتجاه الصفحة واللافتات
let en = false; try { en = localStorage.getItem("cm_lang") === "en"; } catch { } const said = [...document.querySelectorAll("[data-en]")].map(e => [e, e.innerHTML]);
const speak = () => { const d = document.documentElement; d.lang = en ? "en" : "ar"; d.dir = en ? "ltr" : "rtl"; for (const [e, ar] of said) e.innerHTML = en ? e.dataset.en : ar; $("#lang").textContent = en ? "ع" : "EN"; $("#lang").setAttribute("aria-label", en ? "العربية" : "English"); $("#lang").lang = en ? "ar" : "en"; $("#sc").setAttribute("aria-label", en ? "Hadro for postgraduates, scroll down" : "حكاية طالب الدراسات العليا، مرّر للأسفل"); World.say(en); dirty = 3; };
$("#lang").onclick = () => { en = !en; try { if (en) localStorage.setItem("cm_lang", "en"); else localStorage.removeItem("cm_lang"); localStorage.setItem("cm_i18n", "1"); } catch { } speak(); sync(); };
const mo = $("#mo"), sync = () => { mo.setAttribute("aria-pressed", !still); mo.querySelector("span").textContent = en ? still ? "Motion is off" : "Motion is on" : still ? "الحركة متوقفة" : "الحركة تعمل"; }; mo.onclick = () => { still = !still; iris = 9; dirty = 3; try { localStorage.setItem("cm_hd_motion", still ? "off" : "on"); } catch { } sync(); }; speak(); sync();
$("#again").onclick = () => $("#sc").scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
size(); y = ty; for (const s of SHOTS) { sets.forEach(g => g.visible = g === s.set); s.go(0, 0); stage.r.compile(stage.scene, stage.cam); if (window.__host) await new Promise(k => setTimeout(k, 16)); } words(); paint(); await load(100);
document.body.classList.add("ready");
// داخل مشهد الانتقال (hx/leap.js): ننتظر حتى يصل الممر إلى موضع حاضر، ثم تبدأ الحكاية
const go = () => { live = true; dirty = 3; }, host = window.__host;
if (host) { iris = 9; dirty = 3; host.ready({ go, box: () => H.box(stage.cam, w, h) }); } else setTimeout(go, still ? 0 : 260); requestAnimationFrame(frame);
window.__s = { go(v, T0 = 1.3) { y = ty = v; t = T0; iris = 9; live = true; still = true; dirty = 0; paint(); words(); }, marks, END, get q() { return q; }, stage, get y() { return y; } };
