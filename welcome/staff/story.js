// الحكاية: لقطات متتابعة، كل لقطة كادر يدخل من أسفل ويكبر حتى يملأ الشاشة ثم يخرج من أعلى. a = موضع التمرير داخل اللقطة بوحدة ارتفاع الشاشة.
import { T, C, Stage, look } from "./ink.js";
import { Drawn } from "./hader.js";
import * as World from "./world.js";

const $ = q => document.querySelector(q), V = (...p) => new T.Vector3(...p), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
await Promise.all([document.fonts.load("900 40px Cairo", "مدرج 09"), document.fonts.load("800 40px Cairo", "09:00")]);
const load = async k => { $("#pc").textContent = k; $("#ld").style.setProperty("--k", k / 100); await new Promise(r => setTimeout(r, 0)); };
await load(35); const stage = new Stage($("#c")), H = await new Drawn().load(); await load(50);
const ave = World.avenue(); await load(65); const hall = World.stage(); await load(75); const off = World.office(), rec = World.records(); await load(88); const bur = World.burst(), adm = World.admin(), ed = World.edge(); await load(95);
const sets = [ave, hall, off, rec, bur, adm, ed]; stage.scene.add(...sets);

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
const SHOTS = [
  { set: ave, L: 1.5, shape: "cut", sun: V(-.3, .62, .8), span: 24, // الغلاف: ساحة الجامعة صباحًا، وحاضر يضبط وشاحه قبل المحاضرة
    rails: { tall: rail([{ a: 0, p: [.1, .8, 12.6], l: [0, 11, -20], f: 46, r: -.03 }, { a: .85, p: [.7, 1, 11.4], l: [0, 4.4, -8], f: 44 }, { a: 1.5, p: [1, 1.1, 10.8], l: [.1, 2.6, -6], f: 44 }, { a: 2.5, p: [1.2, 4.5, 6], l: [0, 2, -14], f: 42 }]), short: rail([{ a: 0, p: [.1, .8, 12.6], l: [0, 9.2, -20], f: 46, r: -.03 }, { a: .85, p: [.7, 1, 11.4], l: [0, 4.4, -8], f: 44 }, { a: 1.5, p: [1, 1.1, 10.8], l: [.1, 2.6, -6], f: 44 }, { a: 2.5, p: [1.2, 4.5, 6], l: [0, 2, -14], f: 42 }]), wide: rail([{ a: 0, p: [-.6, .9, 13.4], l: [6.6, 7.2, -20], f: 44, r: -.02 }, { a: .85, p: [.7, 1, 11.4], l: [0, 4.4, -8], f: 44 }, { a: 1.5, p: [1, 1.1, 10.8], l: [.1, 2.6, -6], f: 44 }, { a: 2.5, p: [1.2, 4.5, 6], l: [0, 2, -14], f: 42 }]) },
    cam(a) { return this.rails[wideScreen() ? "wide" : innerHeight < 680 ? "short" : "tall"](a); },
    go(a, t) { ave.setTime(8, 50); ave.roof.visible = ave.plane.visible = false; ave.dash.forEach(m => m.visible = false); fog("#ffffff", 40, 190); const T = beat(t);
      H.at(ave, "brake", a < .5 ? swing([13, 14, 15], T >> 2) : a < .95 ? pick([15, 16, 17, 18], (a - .5) / .45) : swing([19, 20, 21], T >> 2), .3, 0, 6.6, .07); this.focus = V(0, 1, 2); } },
  { set: hall, L: 3.1, far: a => 1 + .32 * (1 - ss(.8, 1.3, a)) + .14 * ss(2.2, 2.6, a), title: "الحضور", shape: "box", span: 17, sun: V(.3, .8, .6), // من وجه حاضر على المنصة إلى آخر صف، ثم عودة لقفزته
    cam: rail([{ a: -1, p: [1.4, 1.2, 5.4], l: [0, 2.6, 0], f: 48, r: -.06 }, { a: 0, p: [.9, 1.1, 5.4], l: [0, 2.5, 0], f: 48, r: -.04 }, { a: .75, p: [-.5, 1.3, 5.8], l: [0, 2.7, 0], f: 48, r: .02 }, { a: 1.25, p: [0, 5.2, 13], l: [0, 3, 0], f: 48 }, { a: 1.75, p: [0, 9.2, 21], l: [0, 2.8, 2], f: 48 }, { a: 2.1, p: [0, 8.4, 19.5], l: [0, 3, 1], f: 48 }, { a: 2.55, p: [0, 2.6, 8], l: [0, 2.9, 0], f: 48 }, { a: 3.1, p: [.4, 2, 7.6], l: [0, 2.9, 0], f: 48, r: .03 }, { a: 4.1, p: [.6, 3.4, 8.4], l: [0, 2.6, 0], f: 48 }]),
    go(a, t) { fog("#ffffff", 40, 110); const T = beat(t); hall.fill((a - 1.05) / .85);
      if (a < 2.5) H.at(hall, "hero", a < .15 ? 19 : a < .8 ? pick(span(19, 28), (a - .15) / .65) : 28, 0, 0, 0, .02);
      else H.at(hall, "jump", a < 2.82 ? pick(span(0, 7), (a - 2.5) / .32) : 8 + (T * 1 % 24), 0, 0, 0, .02, 1.05);
      this.focus = V(0, 0, 4); } },
  { set: off, L: 3.2, far: () => 1.22, title: "الرصد", shape: "slant2", span: 9, sun: V(-.35, .75, .7),
    cam: rail([{ a: -1, p: [-1, 2.3, 7], l: [0, 2.3, 0], f: 44, r: .06 }, { a: 0, p: [-.6, 2.1, 5.7], l: [0, 2.35, 0], f: 44, r: .04 }, { a: .8, p: [.3, 2.1, 5], l: [0, 2.15, 0], f: 44, r: -.02 }, { a: 1.35, p: [.25, 2.1, 4.7], l: [.05, 2.1, 0], f: 44, r: -.03 }, { a: 1.8, p: [-.2, 2.3, 5.6], l: [.1, 2.65, 0], f: 47 }, { a: 3.2, p: [.2, 2.4, 5.9], l: [.1, 2.75, 0], f: 47 }, { a: 4.2, p: [.5, 3.4, 7], l: [0, 2.5, 0], f: 46 }]),
    go(a, t) { fog("#ffffff", 40, 90); const T = beat(t), up = ss(.35, .85, a), down = ss(1.5, 2.05, a); off.heap.scale.y = Math.max(.02, up * (1 - down * .97)); off.heap.scale.x = off.heap.scale.z = mix(.8, 1, up) * mix(1, .75, down); off.heap.visible = up > .01 && down < .98;
      if (a < 1.5) off.rain(cl((a - .12) / .75), t); else off.swirl((a - 1.5) / .75, t); off.wave(ss(1.6, 1.8, a), still ? a * 3 : t); off.mark(Math.min(4, Math.max(0, Math.floor((a - 1.85) / .22))));
      if (a < .62) H.at(off, "desk", 0, 0, .8 - Math.abs(Math.sin(cl((a - .3) / .32) * 9)) * .04, 0, null); else if (a < 1.5) H.at(off, "cry", T % 8, 0, 1 + up * .56, .1, null, 1.02);
      else H.at(off, "voice", a < 1.78 ? pick(span(0, 4), (a - 1.5) / .28) : a < 2.5 ? pick(span(5, 14), (a - 1.78) / .72) : swing(span(13, 17), T >> 1), -.12, .99, .2, null, 1.02);
      this.focus = V(0, 1.5, 0); } },
  { set: rec, L: 2.6, far: () => 1.1, title: "المتابعة", shape: "hex", span: 9, sun: V(.35, .75, .7),
    cam: rail([{ a: -1, p: [-3, 2.6, 7], l: [-2.4, 3, 0], f: 44, r: -.05 }, { a: 0, p: [-1.5, 2.1, 6.2], l: [-.8, 2.5, 0], f: 44, r: -.05 }, { a: .45, p: [.2, 2, 5.3], l: [0, 2.2, 0], f: 44 }, { a: .95, p: [.2, 2.1, 5.4], l: [0, 2.35, 0], f: 44, r: .02 }, { a: 1.4, p: [-.25, 2.3, 6.3], l: [0, 2.95, 0], f: 44, r: 0 }, { a: 2.6, p: [.25, 2.4, 6.4], l: [0, 3, 0], f: 44 }, { a: 3.6, p: [.6, 3.4, 7.6], l: [0, 2.6, 0], f: 44 }]),
    go(a, t) { fog("#ffffff", 40, 90); const T = beat(t), k = ss(1.02, 1.3, a), m = ss(1.75, 2.3, a);
      H.at(rec, "lens", a < .08 ? 0 : a < .16 ? 1 : a < .24 ? 2 : a < .55 ? [3, 4, 5][Math.min(2, Math.floor((a - .24) / .1))] : a < .7 ? 6 + (T & 1) : a < 1 ? 8 : a < 1.12 ? 10 + (a > 1.06) : a < 1.24 ? 12 : swing(span(14, 22), T >> 1), 0, .68, 0, null);
      rec.hot.visible = k > .02; rec.plain.visible = !rec.hot.visible; rec.hot.position.set(0, mix(4.34, 4, k), mix(-2.3, -.9, k + Math.sin(k * Math.PI) * .25)); rec.hot.scale.setScalar(1 + k * .12 + Math.sin(k * Math.PI) * .15); rec.hot.rotation.z = Math.sin(t * 2) * .025 * k * (still ? 0 : 1);
      rec.mail.visible = m > .02 && m < .99; rec.mail.position.set(mix(1, .1, m), mix(2.2, 4.1, m) + Math.sin(m * Math.PI) * .5, .5 - m * 1.1); rec.mail.rotation.set(0, -.5 + m * .5, -.35 + m * .35); rec.mail.scale.setScalar(ss(0, .2, m) * mix(.8, .55, m)); this.focus = V(0, 2, 0); } },
  { set: bur, L: 1.2, title: "الإدارة", shape: "slant", span: 12, sun: V(-.3, .6, .8),
    cam: rail([{ a: -1, p: [0, -1, 12], l: [0, 0, 0], f: 44, r: -.1 }, { a: 0, p: [-.4, 0, 9.8], l: [0, .1, 0], f: 44, r: -.05 }, { a: 1.2, p: [.4, .2, 9], l: [0, .1, 0], f: 44, r: .05 }, { a: 2.2, p: [0, 1, 11], l: [0, 0, 0], f: 44 }]),
    go(a, t) { fog("#c8f23a", 900, 999); bur.tick(t + a * 2); H.at(bur, "arms", a < -.4 ? 0 : a < -.2 ? 1 : a < -.05 ? 2 : 3 + beat(t) % 11, 0, -1.5, 0, null, 1.3); this.focus = V(0, 0, 0); } },
  { set: adm, L: 1.3, far: () => 1.08, shape: "cut", span: 9, sun: V(-.35, .75, .7),
    cam: rail([{ a: -1, p: [.9, 2.4, 7.6], l: [0, 2.6, 0], f: 44, r: -.04 }, { a: 0, p: [.5, 2.2, 5.7], l: [0, 2.65, 0], f: 44, r: -.02 }, { a: 1.3, p: [-.25, 2.1, 5.4], l: [0, 2.6, 0], f: 44 }, { a: 2.3, p: [-.6, 3.2, 7.8], l: [0, 2.6, 0], f: 44 }]),
    go(a, t) { fog("#ffffff", 40, 90); const T = beat(t); H.at(adm, "tea", a < -.1 ? 0 : a < .4 ? pick(span(1, 7), (a + .1) / .5) : swing(span(7, 13), T >> 2), 0, .8, 0, null); this.focus = V(0, 1.5, 0); } },
  { set: ed, L: .5, last: true, shape: "box", sun: V(-.3, .7, .75), span: 5, // واقف على حافة بطاقة الدخول
    cam: () => ({ pos: V(0, 1.5, 8), look: V(0, 1.22, 0), fov: 26, roll: 0 }),
    go(a, t) { fog("#fff", 900, 999); const T = beat(t); H.at(ed, "hero", still ? 14 : a < -.2 ? 0 : a < .05 ? pick(span(0, 9), (a + .2) / .25) : swing(span(10, 18), T >> 1), 0, 0, .75, null, .95); this.focus = V(0, 0, 0); } }
];
let at = 0; for (const s of SHOTS) { if (s !== SHOTS[0]) at += s.title ? .62 : .04; s.s = at; at += s.L + 1; } const END = at - 1;
export const marks = SHOTS.map(s => s.s);

const quiet = matchMedia("(prefers-reduced-motion:reduce)"); let still = quiet.matches; try { const m = localStorage.getItem("cm_hd_motion"); if (m) still = m === "off"; } catch { }
const caps = [...document.querySelectorAll("[data-s]")].map(e => ({ e, s: +e.dataset.s, a: e.dataset.a.split(" ").map(Number), up: +(e.dataset.up || 0) })), chaps = [...document.querySelectorAll("[data-ch]")].map(e => ({ e, s: SHOTS[+e.dataset.ch].s }));
let FULL = .56, w = 0, h = 0, q = Math.min(devicePixelRatio || 1, 1.75), y = 0, ty = 0, t = 0, last = 0, slow = 0, dirty = 3, iris = still ? 9 : 0, live = false;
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
  if (!still && live) { slow = slow * .95 + (dt > .03 ? 1 : 0) * .05; if (slow > .6 && q > 1.3) { q = Math.max(1.3, q - .2); slow = 0; size(); } }
}
$("#sc").addEventListener("scroll", () => { ty = $("#sc").scrollTop / h; }, { passive: true }); addEventListener("resize", size);
// العربية هي الأصل، والإنجليزية من data-en. تتبدل الكلمات واتجاه الصفحة ولافتة المدرج
let en = false; try { en = localStorage.getItem("cm_lang") === "en"; } catch { } const said = [...document.querySelectorAll("[data-en]")].map(e => [e, e.innerHTML]);
const speak = () => { const d = document.documentElement; d.lang = en ? "en" : "ar"; d.dir = en ? "ltr" : "rtl"; for (const [e, ar] of said) e.innerHTML = en ? e.dataset.en : ar; $("#lang").textContent = en ? "ع" : "EN"; $("#lang").setAttribute("aria-label", en ? "العربية" : "English"); $("#lang").lang = en ? "ar" : "en"; $("#sc").setAttribute("aria-label", en ? "Hadro for staff, scroll down" : "حكاية المحاضر والمسؤول، مرّر للأسفل"); World.say(en); dirty = 3; };
$("#lang").onclick = () => { en = !en; try { if (en) localStorage.setItem("cm_lang", "en"); else localStorage.removeItem("cm_lang"); localStorage.setItem("cm_i18n", "1"); } catch { } speak(); sync(); };
const mo = $("#mo"), sync = () => { mo.setAttribute("aria-pressed", !still); mo.querySelector("span").textContent = en ? still ? "Motion is off" : "Motion is on" : still ? "الحركة متوقفة" : "الحركة تعمل"; }; mo.onclick = () => { still = !still; iris = 9; dirty = 3; try { localStorage.setItem("cm_hd_motion", still ? "off" : "on"); } catch { } sync(); }; speak(); sync();
$("#again").onclick = () => $("#sc").scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
size(); y = ty; for (const s of SHOTS) { sets.forEach(g => g.visible = g === s.set); s.go(0, 0); stage.r.compile(stage.scene, stage.cam); if (window.__host) await new Promise(k => setTimeout(k, 16)); } words(); paint(); await load(100);
document.body.classList.add("ready");
// داخل مشهد الانتقال (hx/leap.js): ننتظر حتى يصل الممر إلى موضع حاضر، ثم تبدأ الحكاية
const go = () => { live = true; dirty = 3; }, host = window.__host;
if (host) { iris = 9; dirty = 3; host.ready({ go, box: () => H.box(stage.cam, w, h) }); } else setTimeout(go, still ? 0 : 260); requestAnimationFrame(frame);
window.__s = { go(v, T0 = 1.3) { y = ty = v; t = T0; iris = 9; live = true; still = true; dirty = 0; paint(); words(); }, marks, END, get q() { return q; }, stage, get y() { return y; } };
