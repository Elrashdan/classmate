// الحكاية: لقطات متتابعة، كل لقطة كادر يدخل من أسفل ويكبر حتى يملأ الشاشة ثم يخرج من أعلى. a = موضع التمرير داخل اللقطة بوحدة ارتفاع الشاشة.
import { T, C, Stage, look } from "./ink.js";
import { Drawn } from "./hader.js";
import * as World from "./world.js";

const $ = q => document.querySelector(q), V = (...p) => new T.Vector3(...p), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
await Promise.all([document.fonts.load("900 40px Cairo", "مدرج 09"), document.fonts.load("800 40px Cairo", "09:00")]);
const load = async k => { $("#pc").textContent = k; $("#ld").style.setProperty("--k", k / 100); await new Promise(r => setTimeout(r, 0)); };
await load(35); const stage = new Stage($("#c")), H = await new Drawn().load(); await load(50);
const ave = World.avenue(); await load(65); const cor = World.corridor(); await load(75); const hall = World.hall(); await load(88); const gr = World.grades(), ed = World.edge(); await load(95);
const sets = [ave, cor, hall, gr, ed]; stage.scene.add(...sets);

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

const SHOTS = [
  { set: ave, L: 1.7, shape: "cut", sun: V(-.3, .62, .8), span: 24,
    rails: { tall: rail([{ a: 0, p: [.9, .75, 12.6], l: [0, 11.5, -20], f: 46, r: .03 }, { a: .9, p: [-.5, 1, 11.6], l: [0, 4.6, -8], f: 44 }, { a: 1.7, p: [-.9, 1, 11.4], l: [.1, 2.6, -6], f: 44 }, { a: 2.7, p: [-1.2, 4.5, 6], l: [0, 2, -14], f: 42 }]), short: rail([{ a: 0, p: [.9, .75, 12.6], l: [0, 9.4, -20], f: 46, r: .03 }, { a: .9, p: [-.5, 1, 11.6], l: [0, 4.6, -8], f: 44 }, { a: 1.7, p: [-.9, 1, 11.4], l: [.1, 2.6, -6], f: 44 }, { a: 2.7, p: [-1.2, 4.5, 6], l: [0, 2, -14], f: 42 }]), wide: rail([{ a: 0, p: [1.1, .9, 13.4], l: [6.6, 7.2, -20], f: 44, r: .02 }, { a: .9, p: [-.5, 1, 11.6], l: [0, 4.6, -8], f: 44 }, { a: 1.7, p: [-.9, 1, 11.4], l: [.1, 2.6, -6], f: 44 }, { a: 2.7, p: [-1.2, 4.5, 6], l: [0, 2, -14], f: 42 }]) },
    cam(a) { return this.rails[innerWidth > innerHeight ? "wide" : innerHeight < 680 ? "short" : "tall"](a); }, // العنوان يمين الساعة على الشاشة العريضة، وحاضر فوق زر التمرير على القصيرة
    go(a, t) { ave.setTime(8, 59); ave.roof.visible = ave.plane.visible = false; ave.dash.forEach(m => m.visible = false); fog("#ffffff", 40, 190); const T = beat(t);
      if (a > 1.5) { const k = cl((a - 1.5) / .8); H.at(ave, "run", 1 + Math.floor(k * 14), .3 - k * .2, 0, 6.6 + k * k * 4.4, .07); } // ينطلق نحونا
      else H.at(ave, "hero", a < .46 ? still ? 14 : T < 12 ? [0, 0, 1, 1, 2, 3, 4, 5, 6, 7, 8, 9][T] : swing(span(10, 18), T >> 1) : a < .98 ? pick(span(19, 29), (a - .46) / .52) : a < 1.1 ? pick([30, 31, 32], (a - .98) / .12) : a < 1.28 ? 33 + (T >> 1) % 3 : pick(span(36, 41), (a - 1.28) / .22), .3, 0, 6.6, .07);
      this.focus = V(0, 1, 2); } },
  { set: cor, L: 1.9, shape: "slant", sun: V(.78, .5, .22), span: 26,
    rel: rail([{ a: -1, p: [1.6, .5, 5.6], l: [0, 1.5, 0], f: 42, r: -.12 }, { a: 0, p: [1.3, .45, 5], l: [0, 1.5, 0], f: 44, r: -.1 }, { a: .9, p: [-1.5, .7, 4.4], l: [.1, 1.4, 0], f: 44, r: .06 }, { a: 1.3, p: [-.5, .6, 4.9], l: [.1, 1.3, 0], f: 44, r: .03 }, { a: 1.9, p: [.2, 1.1, 4.5], l: [.05, 1.25, 0], f: 42, r: 0 }, { a: 2.9, p: [.9, 2.6, 5.4], l: [0, 1.2, 0], f: 44, r: 0 }]),
    dist: 0, la: 0, lt: 0,
    // المسافة المقطوعة تتراكم من التمرير ومن الوقت، ومنها رسمة الجري فتوافق القدم الأرض. وعند باب المدرج يفرمل
    go(a, t) {
      const v = 1 - ss(.98, 1.12, a); this.dist = Math.max(0, this.dist + ((a - this.la) * 9 + cl(t - this.lt, 0, .1) * 5.5) * v); this.la = a; this.lt = t; const z = this.zz = -38 + this.dist % 20;
      if (a < 1.05) H.at(cor, "run", 1 + Math.floor(cl((a + .35) / 1.35) * 5.99) * 7 + Math.floor(this.dist / 3.2 * 7) % 7, .1, 0, z, 0); // كل دورة سبع رسمات، والزاوية تدور مع الكاميرا
      else H.at(cor, "brake", a < 1.36 ? pick(span(0, 12), (a - 1.05) / .31) : a < 1.52 ? pick([13, 14, 15], (a - 1.36) / .16) : a < 1.62 ? pick([16, 17, 18], (a - 1.52) / .1) : swing([19, 20, 21], beat(t) >> 2), .1, 0, z, 0);
      fog("#f7fde2", 26, 75); cor.end.position.z = z - 27; cor.tick(z, t); this.focus = V(0, 1, -26);
    },
    cam(a) { const v = this.rel(a), z = this.zz; v.pos.z += z; v.look.z += z; return v; } },
  { set: hall, L: 3.4, title: "الحضور", shape: "box", span: 17, sun: V(.3, .75, .65),
    back: rail([{ a: -1, p: [0, 1.9, 9.5], l: [0, 2.6, 0], f: 44 }, { a: 0, p: [0, 1.7, 7.4], l: [0, 2.5, 0], f: 44 }, { a: .9, p: [.2, 1.6, -.6], l: [.2, .4, -16], f: 46 }, { a: 1.3, p: [1.75, 1.62, -2.7], l: [1.75, .1, -16], f: 60, r: .02 }, { a: 1.95, p: [1.68, 1.54, -2.95], l: [1.7, .1, -16], f: 60, r: .02 }, { a: 2.2, p: [1.7, 1.5, -3.1], l: [1.7, .1, -16], f: 60, r: .02 }]), face: rail([{ a: 2.08, p: [1.1, .55, -9.3], l: [2.4, .3, -6.5], f: 46, r: -.05 }, { a: 2.5, p: [1.2, .5, -9.4], l: [2.45, .25, -6.5], f: 46, r: -.05 }, { a: 2.95, p: [2, .4, -9.6], l: [2.5, .3, -6.5], f: 45, r: -.03 }, { a: 3.4, p: [2.55, .6, -10], l: [2.5, .35, -6.5], f: 45, r: 0 }, { a: 4.4, p: [2.7, 1.8, -10.6], l: [2.5, .5, -6.5], f: 46 }]),
    cam(a) { return (a < 2.1 ? this.back : this.face)(a); }, // قطع سينمائي: من خلف كتفه، ثم وجهه
    go(a, t) {
      const o = ss(.12, .75, a) * 1.75, y0 = -.5; hall.doors[0].rotation.y = o; hall.doors[1].rotation.y = -o; fog("#ffffff", 30, 90);
      // جالس على البنش في الصف الثالث: من خلفه يصوّر الرمز على السبورة، ثم تلف الكاميرا مع الممر فنراه من أمامه
      const T = beat(t); // جالس على البنش في الصف الثالث يصوّر الرمز على السبورة، ثم نراه من أمامه وقد سُجّل حضوره
      if (a < 2.1) H.at(hall, "scan", a < 1.12 ? 0 : a < 1.42 ? pick(span(1, 13), (a - 1.12) / .3) : swing(span(13, 17), T >> 1), 2.5, -.22, -6.5, null, .95);
      else H.at(hall, "joy", a < 2.3 ? swing(span(0, 5), T >> 1) : a < 2.6 ? pick(span(6, 11), (a - 2.3) / .3) : a < 2.76 ? pick([12, 13, 14, 15], (a - 2.6) / .16) : swing(span(16, 25), T >> 1), 2.5, -.5, -6.5, null, 1);
      const k = ss(1.42, 1.54, a) * (1 - ss(1.76, 1.84, a)), c = ss(1.78, 1.94, a); hall.aim(V(2.02, 1.03, -6.6), k); hall.scan.visible = k > .5; hall.scan.position.set(0, hall.sy + Math.sin(a * 16) * 4.4, hall.sz + .5); hall.check.visible = c > .01; hall.check.scale.setScalar(Math.max(.001, c * (1 + Math.sin(c * Math.PI) * .18))); this.focus = V(1, -1, -7);
    } },
  { set: ave, L: 2.5, title: "التكليفات", shape: "slant2", sun: a => V(.45, .65, -.65).lerp(V(-.5, .7, .55), ss(.1, .42, a)), span: 26,
    turn: rail([{ a: -1, p: [1.1, 22.7, 33.4], l: [.2, 20.8, 6], f: 50, r: .05 }, { a: 0, p: [.6, 22, 31.6], l: [.15, 20.8, 6], f: 50, r: .03 }, { a: .6, p: [.4, 22.2, 30.9], l: [.1, 20.8, 6], f: 50 }]), // من خلف حاضر، وتنطلق الطائرة من يده نحو مبنى الجامعة
    view(a, t) {
      const E = V(.4, 22.2, 30.9), G = V(.1, 20.8, 6); if (a < .6) return this.turn(a);
      const u = cl((a - .42) / 1.63), P = ave.path, q = P.getPointAt(cl(u)), b = P.getPointAt(cl(u - .055)), k = ss(.6, 1.1, a), hold = ss(1.75, 2.1, a), far = V(0, 17.5, -33).lerp(V(0, 14, -20), ss(2.1, 3.3, a));
      const pos = E.lerp(b.add(V(Math.sin(u * 7) * 1.1, 1.5, 2.6)).lerp(far, hold), k), l = G.lerp(q.lerp(P.getPointAt(cl(u + .07)), .55).lerp(V(0, 20.5, -52), hold), k); return { pos, look: l, fov: 50, roll: Math.sin(u * 8) * .16 * (1 - hold) * k };
    },
    go(a, t) {
      ave.setTime(11, 40 + cl((a - .3) / 1.75) * 18); ave.roof.visible = true; fog("#ffffff", 50, 220); const u = cl((a - .42) / 1.63);
      const T = beat(t); H.at(ave, "throw", a < -.05 ? pick([0, 1, 2, 3], (a + .5) / .45) : a < .12 ? swing(span(4, 7), T >> 1) : a < .38 ? pick(span(8, 12), (a - .12) / .26) : a < .46 ? pick([13, 14], (a - .38) / .08) : a < .58 ? pick([15, 16, 17], (a - .46) / .12) : swing(span(18, 21), T >> 1), -.45, 20, 26.3, 20.02);
      const b0 = a < .6 ? V(.4, 22.2, 30.9) : this.view(a, t).pos, p = ave.path.getPointAt(cl(u)), n = ave.path.getPointAt(cl(u + .012)); ave.plane.visible = a > .42 && u < .995; ave.plane.position.copy(p); ave.plane.lookAt(p.clone().multiplyScalar(2).sub(n)); ave.plane.rotateZ(Math.sin(u * 14) * .5 + Math.sin(t * 3) * .06); ave.plane.scale.setScalar(mix(.4, 1.35, ss(.42, 1, a)));
      ave.dash.forEach((m, i) => m.visible = i / 34 < u - .02 && i / 34 > u - .32 && i > 0 && i < 31 && m.position.distanceTo(b0) > 4); this.focus = a < .3 ? V(0, 20, 25) : p.clone().add(V(0, -6, -6));
    } },
  { set: gr, L: 1.7, title: "الدرجات", shape: "hex", sun: V(-.35, .7, .75), span: 12,
    cam: rail([{ a: -1, p: [0, .4, 8.6], l: [0, 2.6, 0], f: 40 }, { a: 0, p: [-.8, .2, 7.6], l: [.1, 2.7, 0], f: 42, r: -.08 }, { a: .8, p: [1.15, .8, 7.7], l: [.1, 2.8, -.4], f: 42, r: .08 }, { a: 1.7, p: [.5, 2.2, 8.4], l: [.05, 2.7, -1], f: 42, r: 0 }, { a: 2.7, p: [0, 5, 9], l: [0, 2.6, -1], f: 44 }]),
    go(a, t) { fog("#c8f23a", 60, 260); const T = beat(t); H.at(gr, "grade", a < .12 ? swing([0, 1, 2], T >> 2) : a < .48 ? pick(span(3, 7), (a - .12) / .36) : a < .6 ? pick([8, 9], (a - .48) / .12) : a < .88 ? pick(span(10, 13), (a - .6) / .28) : swing(span(14, 17), T >> 1), -.68, innerWidth > innerHeight ? -.35 : -.85, 1.6, null, innerWidth > innerHeight ? 1.05 : 1.2); gr.tick(t + a * 2.2); gr.sheet.position.set(1.1 - ss(.2, 1.3, a) * .5, 4.1 + Math.sin(t * 1.1) * .1 + ss(0, 1.2, a) * .5, -2.2 + ss(.3, 1.3, a) * 1.1); gr.sheet.rotation.set(-.06, -.32 + ss(0, 1.4, a) * .3, -.09 + Math.sin(t) * .02); this.focus = V(0, 1.5, 0); } },
  { set: ed, L: .5, last: true, shape: "box", sun: V(-.3, .7, .75), span: 5,
    cam: () => ({ pos: V(0, 1.05, 6.2), look: V(0, .95, 0), fov: 34, roll: 0 }),
    go(a, t) { fog("#fff", 900, 999); H.at(ed, "edge", still ? 21 : a < .1 ? pick(span(0, 16), (a + .5) / .6) : swing(span(17, 26), beat(t)), 0, -.1, .05, null, 1.5); this.focus = V(0, 0, 0); } }
];
let at = 0; for (const s of SHOTS) { if (s !== SHOTS[0]) at += s.title ? .62 : .04; s.s = at; at += s.L + 1; } const END = at - 1;
export const marks = SHOTS.map(s => s.s);

const quiet = matchMedia("(prefers-reduced-motion:reduce)"); let still = quiet.matches; try { const m = localStorage.getItem("cm_hd_motion"); if (m) still = m === "off"; // مفتاح الحركة نفسه في إعدادات التطبيق
 } catch { }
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
    const o = V(s.set.position.x, 0, 0), sway = still || (s.set === hall && a < .9) ? 0 : 1, fix = v => { v.pos.add(o); v.look.add(o); v.pos.x += Math.sin(t * .6) * .035 * sway; v.pos.y += Math.sin(t * .83) * .025 * sway; v.sun = (s.sun.call ? s.sun(a) : s.sun.clone()).normalize(); v.span = s.span; v.focus = s.focus.clone().add(o); H.look(v.pos, o); s.set.updateMatrixWorld(true); return v; };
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
const speak = () => { const d = document.documentElement; d.lang = en ? "en" : "ar"; d.dir = en ? "ltr" : "rtl"; for (const [e, ar] of said) e.innerHTML = en ? e.dataset.en : ar; $("#lang").textContent = en ? "ع" : "EN"; $("#lang").setAttribute("aria-label", en ? "العربية" : "English"); $("#lang").lang = en ? "ar" : "en"; $("#sc").setAttribute("aria-label", en ? "Hadro's story, scroll down" : "حكاية حاضرو، مرّر للأسفل"); hall.say(en); dirty = 3; };
$("#lang").onclick = () => { en = !en; try { if (en) localStorage.setItem("cm_lang", "en"); else localStorage.removeItem("cm_lang"); localStorage.setItem("cm_i18n", "1"); } catch { } speak(); sync(); };
const mo = $("#mo"), sync = () => { mo.setAttribute("aria-pressed", !still); mo.querySelector("span").textContent = en ? still ? "Motion is off" : "Motion is on" : still ? "الحركة متوقفة" : "الحركة تعمل"; }; mo.onclick = () => { still = !still; iris = 9; dirty = 3; try { localStorage.setItem("cm_hd_motion", still ? "off" : "on"); } catch { } sync(); }; speak(); sync();
$("#again").onclick = () => $("#sc").scrollTo({ top: 0, behavior: still ? "auto" : "smooth" });
size(); y = ty; for (const s of SHOTS) { sets.forEach(g => g.visible = g === s.set); s.go(0, 0); stage.r.compile(stage.scene, stage.cam); if (window.__host) await new Promise(k => setTimeout(k, 16)); } words(); paint(); await load(100);
document.body.classList.add("ready");
// داخل مشهد الانتقال (hx/leap.js): ننتظر حتى يصل الممر إلى موضع حاضر، ثم تبدأ الحكاية
const go = () => { live = true; dirty = 3; }, host = window.__host;
if (host) { iris = 9; dirty = 3; host.ready({ go, box: () => H.box(stage.cam, w, h) }); } else setTimeout(go, still ? 0 : 260); requestAnimationFrame(frame);
window.__s = { go(v, T0 = 1.3) { y = ty = v; t = T0; iris = 9; live = true; still = true; dirty = 0; paint(); words(); }, marks, END, get q() { return q; }, stage, get y() { return y; } };
