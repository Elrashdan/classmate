// عالم الحكاية: شارع الجامعة، الممر، المدرج، فضاء الدرجات. كل مكان مجموعة مستقلة بعيدة عن الأخرى.
import { T, C, Build, BOX, PLANE, BALL, CYL, CONE, canvasTex } from "./ink.js";
let seed = 7; const R = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
const K = { wall: { c: "#eceef1", d: "#bcc1ca" }, leaf: { c: "#b9e03a", d: "#93b926" }, lawn: { c: "#e4f3b4", d: "#c3da7c" }, tile: { c: "#c6cad2", d: "#a9aeb9", id: .32 }, sun: { c: "#e6f8a6", d: "#e6f8a6", g: 1 }, ceil: { c: "#f3f4f7", d: "#f3f4f7" }, line: { c: "#c6cad2", d: "#a9aeb9", id: .31 }, floor: { c: "#fff", d: "#d6dae0", id: .31 }, wall2: { c: "#dcdfe4", d: "#a9aeb9" }, trim: { c: "#ffffff", d: "#c6cad2" }, win: { c: "#8b919d", d: "#8b919d" }, lamp: { c: "#fff", d: "#fff", g: 1 }, limeW: { c: C.lime, d: C.lime, g: 1 }, pale: { c: "#eefac4", d: "#eefac4", g: 1 }, lime: { c: C.lime, d: "#a5cc25" }, road: { c: "#f0f1f4", d: "#c8ccd5", id: .32 }, paper: { c: "#fff", d: "#c6cad2" }, ink: { c: "#2a2d34", d: C.ink }, mid: { c: "#ced2d9", d: "#9fa5b1" }, white: { c: "#fff", d: "#cfd3da" } };
const pl = (b, x, y, z, w, h, st, rot) => b.add(PLANE, [x, y, z], rot, [w, h, 1], st);
const place = (g, x) => { g.position.x = x; return g; };

// كلية: دوران أو ثلاثة، عقود في الأرضي، وشبابيك منتظمة وأعمدة بينها
function faculty(b, x, z, w, h, dep, side, lime) {
  const st = lime ? K.wall2 : K.wall, fx = x - side * w / 2, n = Math.max(3, Math.round(dep / 3.4)), p = dep / n, fl = Math.round((h - 4.4) / 3.2);
  b.box(x, h / 2, z, w, h, dep, st); b.box(x, h + .25, z, w + .9, .5, dep + .9, K.trim); b.box(x, 4.3, z, w + .5, .28, dep + .5, K.trim); b.box(x, .25, z, w + 1.2, .5, dep + 1.2, K.trim);
  for (let i = 0; i < n; i++) {
    const q = z - dep / 2 + (i + .5) * p; b.box(fx - side * .02, 1.7, q, .1, 2.6, p * .5, K.win); b.add(ARCH, [fx - side * .02, 3, q], [0, 0, Math.PI / 2], [p * .25, .1, p * .25], K.win);
    for (let r = 0; r < fl; r++) { b.box(fx - side * .02, 5.9 + r * 3.2, q, .1, 1.7, p * .42, R() > .84 ? K.limeW : K.win); b.box(fx - side * .1, 4.98 + r * 3.2, q, .24, .14, p * .54, K.trim); }
  }
  for (let i = 0; i <= n; i++) b.box(fx - side * .12, h / 2, z - dep / 2 + i * p, .3, h, .5, K.trim);
  const m = Math.max(2, Math.round(w / 3.4)); for (const f of [-1, 1]) for (let i = 0; i < m; i++) for (let r = 0; r < fl + 1; r++) b.box(x - w / 2 + (i + .5) * w / m, r ? 5.9 + (r - 1) * 3.2 : 2, z + f * (dep / 2 + .02), 1.3, r ? 1.7 : 2.6, .1, K.win);
}
const ARCH = new T.CylinderGeometry(1, 1, 1, 14, 1), POLE = new T.CylinderGeometry(1, 1, 1, 9, 1), LEAF = new T.ConeGeometry(1, 1, 5), HEAD = new T.SphereGeometry(1, 14, 10), BUSH = new T.IcosahedronGeometry(1, 2);
const palm = (b, x, z, h, k) => { b.add(POLE, [x, h / 2, z], [0, 0, 0], [.17, h, .17], K.trim); for (let q = 0; q < 9; q++) { const a = q / 9 * 6.283 + k; b.add(LEAF, [x + Math.cos(a) * 1.05, h - .12, z + Math.sin(a) * 1.05], [Math.sin(a) * 1.95, 0, -Math.cos(a) * 1.95], [.32, 2.4, .1], K.leaf); } };
const tree = (b, x, z, s) => { b.add(POLE, [x, s * .8, z], [0, 0, 0], [.13 * s, s * 1.6, .13 * s], K.trim); for (const [a, c, d, r] of [[0, 2.3, 0, 1], [.7, 1.9, .3, .7], [-.7, 1.95, -.2, .75]]) b.add(BUSH, [x + a * s, c * s, z + d * s], [a, c, 0], [r * s, r * s * .92, r * s], K.leaf); };
const student = (b, x, z, k) => { const c = k % 3 ? { c: "#8b919d", d: "#6d727d" } : K.lime; b.add(HEAD, [x, 1.62, z], [0, 0, 0], [.17, .2, .17], K.mid).box(x, 1.12, z, .42, .62, .26, c).box(x - .1, .42, z, .14, .82, .16, K.ink).box(x + .1, .42, z + .12, .14, .82, .16, K.ink).box(x, 1.14, z + .2, .3, .42, .16, K.ink); };
export function avenue() {
  const g = new T.Group(), b = new Build(), tz = -62, L = K.lime;
  // ساحة الجامعة: ممشى مبلّط، ونجيلة على الجانبين
  b.box(0, -.12, -20, 120, .2, 150, K.lawn); b.box(0, -.06, -20, 10.4, .2, 150, K.road); for (const s of [-1, 1]) { b.box(s * 5.3, .08, -20, .3, .26, 118, K.trim); b.box(s * 12.4, -.04, -20, 2, .2, 118, K.road); }
  for (let i = 0; i < 26; i++) b.box(0, .045, 28 - i * 3.4, 10.2, .012, .05, K.tile); for (const x of [-2.6, 0, 2.6]) b.box(x, .046, -20, .05, .012, 118, K.tile);
  // كليات منخفضة بعيدة عن الممشى حتى تظهر السماء
  for (const [z, d, h, w] of [[10, 17, 10.8, 10], [-12, 19, 14, 11], [-35, 18, 10.8, 10]]) for (const s of [-1, 1]) faculty(b, s * (19.5 + w / 2), z - (s > 0 ? 3 : 0), w, s > 0 ? h : 24.8 - h, d, s, s > 0);
  for (let i = 0; i < 6; i++) faculty(b, -50 + i * 20, 62 + (i % 2) * 6, 17, i % 2 ? 23.6 : 20.4, 9, 1, i % 2);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const z = 7 - i * 11; palm(b, s * 6.6, z, R(5.2, 6.8), i); tree(b, s * R(9, 10.3), z - 5.5, R(1.3, 1.7)); b.box(s * 7.1, .42, z - 5.4, .8, .12, 2.4, K.trim); for (const q of [-.9, .9]) b.box(s * 7.1, .2, z - 5.4 + q, .6, .4, .14, K.ink); b.box(s * 9.2, .4, z, 1, .75, 6.4, K.leaf); }
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const z = 1.6 - i * 11; b.add(POLE, [s * 5.3, 2, z], [0, 0, 0], [.07, 4, .07], K.ink).add(HEAD, [s * 5.3, 4.15, z], [0, 0, 0], [.3, .3, .3], K.lamp); }
  [[-3.6, -7, 1], [-3, -7.4, 3], [3.4, -13, 2], [2.6, -24, 0], [-1.8, -30, 4], [-2.6, -30.5, 6], [3.9, -37, 5], [-12.4, -5, 1], [12.3, -9, 3], [12.6, -20, 2], [-12.5, -24, 0]].forEach(q => student(b, ...q));
  // قاعة الجامعة الكبرى: درج وأعمدة وواجهة مثلثة فيها الساعة، وفوقها القبة
  for (let i = 0; i < 5; i++) b.box(0, .3 + i * .5, tz + 15 - i * 1, 24 - i * .6, .5, 12, i % 2 ? K.mid : K.white);
  b.box(0, 9.5, tz, 24, 15, 14, L); b.box(0, 17.3, tz, 25.4, .8, 15.4, L); b.box(0, 9.2, tz + 7.1, 5, 11.6, .2, K.ink); for (const s of [-1, 1]) b.box(s * 5.6, 8, tz + 7.1, 2.4, 8, .2, K.ink);
  for (let i = 0; i < 6; i++) { const x = -9.25 + i * 3.7; b.add(CYL, [x, 8.9, tz + 10.6], [0, 0, 0], [.72, 12.2, .72], K.white).box(x, 15.2, tz + 10.6, 1.9, .6, 1.9, K.white).box(x, 2.85, tz + 10.6, 1.9, .5, 1.9, K.white); }
  b.box(0, 16.3, tz + 9.4, 22.6, 1.7, 5.4, K.white); const gab = new T.Shape(); gab.moveTo(-12, 0); gab.lineTo(12, 0); gab.lineTo(0, 7.4); gab.closePath(); const tr2 = new T.Shape(); tr2.moveTo(-9.6, .75); tr2.lineTo(9.6, .75); tr2.lineTo(0, 6.5); tr2.closePath();
  b.add(new T.ExtrudeGeometry(gab, { depth: 5.8, bevelEnabled: false }), [0, 17.2, tz + 6.4], [0, 0, 0], [1, 1, 1], K.white).add(new T.ExtrudeGeometry(tr2, { depth: .1, bevelEnabled: false }), [0, 17.2, tz + 12.2], [0, 0, 0], [1, 1, 1], L);
  b.add(CYL, [0, 21.5, tz - 1], [0, 0, 0], [9.6, 8, 9.6], K.white).add(CYL, [0, 25.8, tz - 1], [0, 0, 0], [10.3, .7, 10.3], L); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + .2; b.box(Math.sin(a) * 9.6, 23, tz - 1 + Math.cos(a) * 9.6, 1.3, 3.4, .3, K.ink, [0, a, 0]); }
  b.add(new T.SphereGeometry(1, 40, 16, 0, 6.2832, 0, Math.PI / 2), [0, 26.1, tz - 1], [0, 0, 0], [9.4, 10.4, 9.4], L); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI; b.add(new T.TorusGeometry(1, .012, 4, 24, Math.PI), [0, 26.1, tz - 1], [0, a, 0], [9.44, 10.44, 9.44], K.white); }
  b.add(CYL, [0, 37.4, tz - 1], [0, 0, 0], [1.5, 2.4, 1.5], K.white).add(BALL, [0, 38.7, tz - 1], [0, 0, 0], [1.6, 1.3, 1.6], L).add(POLE, [0, 42, tz - 1], [0, 0, 0], [.1, 5, .1], K.ink);
  for (const s of [-1, 1]) { faculty(b, s * 24, tz, 23, 13.8, 11, 1, true); for (let i = 0; i < 7; i++) { b.box(s * (14.6 + i * 3.2), 2.3, tz + 5.6, 1.6, 3.2, .16, K.win); b.box(s * (14.6 + i * 3.2), 6.4, tz + 5.6, 1.5, 2, .16, K.win); b.box(s * (14.6 + i * 3.2), 10, tz + 5.6, 1.5, 2, .16, K.win); } b.add(POLE, [s * 9.4, 4.4, tz + 20], [0, 0, 0], [.09, 9, .09], K.ink).box(s * 9.4 + 1.1, 8, tz + 20, 2.1, 1.3, .05, L); }
  // شمس ليمونية خلف القبة
  b.add(new T.CircleGeometry(1, 64), [0, 34, -120], [0, 0, 0], [34, 34, 1], K.sun);
  for (let i = 1; i < 4; i++) b.add(new T.RingGeometry(1, 1 + .005, 80), [0, 34, -119], [0, 0, 0], [34 + i * 8, 34 + i * 8, 1], K.pale);
  g.add(b.mesh());
  const sky = canvasTex(1024, 1024, (x, w, h) => {
    const q = x.createLinearGradient(0, h, 0, 0); q.addColorStop(0, "#f4fbdc"); q.addColorStop(.38, "#ffffff"); q.addColorStop(.7, "#eceef2"); q.addColorStop(1, "#d9dde4"); x.fillStyle = q; x.fillRect(0, 0, w, h); x.lineJoin = "round";
    for (let i = 0; i < 9; i++) { const X = R(24, w - 240), Y = R(h * .22, h * .74), s = R(.6, 1.25), P = [[0, 0, 26], [34, -16, 34], [76, -26, 42], [120, -10, 32], [150, 2, 22]]; x.save(); x.translate(X, Y); x.scale(s, s * 1.5); for (const [st, g] of [[C.ink, 2.6], ["#fff", 0]]) { x.fillStyle = st; x.beginPath(); for (const [a, b, r] of P) { x.moveTo(a + r + g, b); x.arc(a, b, r + g, 0, 7); } x.rect(-10 - g, -4 - g, 170 + g * 2, 27 + g * 2); x.fill(); } x.fillStyle = "#e4e7ec"; x.fillRect(4, 12, 142, 9); x.restore(); }
  });
  const sb = new Build(); for (let i = 0; i < 4; i++) sb.add(new T.CylinderGeometry(150, 150, 220, 14, 1, true, i * Math.PI / 2 + Math.PI / 4, Math.PI / 2), [0, 70, -10], [0, 0, 0], [1, 1, 1], { c: "#fff", d: "#fff", g: 1, id: 1 }); const sm = sb.mesh(sky); sm.castShadow = sm.receiveShadow = false; g.add(sm);
  const clock = canvasTex(512, 512, (x) => { x.fillStyle = C.paper; x.fillRect(0, 0, 512, 512); x.translate(256, 256); x.strokeStyle = x.fillStyle = C.ink; x.lineWidth = 20; x.beginPath(); x.arc(0, 0, 238, 0, 7); x.stroke(); for (let i = 0; i < 12; i++) { x.save(); x.rotate(i * Math.PI / 6); x.fillRect(-8, -218, 16, i % 3 ? 34 : 60); x.restore(); } });
  const cb = new Build(); cb.add(new T.CircleGeometry(1, 48), [0, 20.3, tz + 12.4], [0, 0, 0], [2.3, 2.3, 1], { c: "#fff", d: "#fff", g: 1 }); g.add(cb.mesh(clock));
  const hands = [[.24, 1.25, .05], [.16, 1.85, .09]].map(([w, l, z]) => { const m = new Build().box(0, l / 2 - .2, 0, w, l, .04, K.ink).mesh(); m.position.set(0, 20.3, tz + 12.42 + z); g.add(m); return m; });
  g.setTime = (h, m) => { hands[0].rotation.z = -(h % 12 + m / 60) * Math.PI / 6; hands[1].rotation.z = -m * Math.PI / 30; };
  // سطح يقف عليه حاضر ليرمي التكليف
  const rf = new Build(); rf.box(0, 19.5, 27, 7, 1, 7, K.mid); rf.box(0, 9, 27, 6.4, 20, 6.4, K.wall); for (const s of [-1, 1]) { rf.box(s * 3.3, 20.35, 27, .3, .8, 7, K.trim); } rf.box(0, 20.35, 30.4, 7, .8, .3, K.trim); for (const q of [-1.8, 0, 1.8]) { rf.box(q, 20.0, 27, .035, .012, 7, K.dark || K.trim); rf.box(0, 20.0, 27 + q, 7, .012, .035, K.dark || K.trim); } g.roof = rf.mesh(); g.add(g.roof);
  // الطائرة الورقية
  const P = new T.BufferGeometry(), v = [[0, 0, -1.1], [.75, .1, .8], [.12, 0, .8], [0, -.36, .8], [-.12, 0, .8], [-.75, .1, .8]], tri = [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]], pos = [], nor = []; for (const q of tri) { const [a, c, d] = q.map(i => new T.Vector3(...v[i])), n = c.clone().sub(a).cross(d.clone().sub(a)).normalize(); for (const k of [a, c, d]) { pos.push(k.x, k.y, k.z); nor.push(n.x, n.y, n.z); } }
  P.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); P.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); const pb = new Build(); for (let i = 0; i < 4; i++) { const f = new T.BufferGeometry(); f.setAttribute("position", new T.Float32BufferAttribute(pos.slice(i * 9, i * 9 + 9), 3)); f.setAttribute("normal", new T.Float32BufferAttribute(nor.slice(i * 9, i * 9 + 9), 3)); pb.add(f, [0, 0, 0], [0, 0, 0], [1, 1, 1], i % 3 ? K.mid : K.paper); }
  g.plane = pb.mesh(); g.add(g.plane);
  g.path = new T.CatmullRomCurve3([[.6, 21.75, 25.7], [.3, 22, 16], [-3.2, 16.5, 2], [2.8, 12, -14], [-2, 13, -28], [0, 17, -40], [0, 20, -48.4]].map(p => new T.Vector3(...p)));
  g.dash = Array.from({ length: 34 }, (_, i) => { const m = new Build().box(0, 0, 0, .07, .07, .5, K.limeW).mesh(); m.castShadow = false; m.position.copy(g.path.getPointAt(i / 34)); m.lookAt(g.position.clone().add(g.path.getPointAt(Math.min(1, i / 34 + .01)))); g.add(m); return m; });
  return g;
}

export const QR = canvasTex(660, 660, (x) => {
  x.fillStyle = C.paper; x.fillRect(0, 0, 660, 660); x.fillStyle = "#101114"; const n = 25, s = 22, o = 55;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (R() > .52) x.fillRect(o + i * s, o + j * s, s, s);
  for (const [a, b] of [[0, 0], [18, 0], [0, 18]]) { x.fillStyle = C.paper; x.fillRect(o + (a - .5) * s, o + (b - .5) * s, 8 * s, 8 * s); x.fillStyle = "#101114"; x.fillRect(o + a * s, o + b * s, 7 * s, 7 * s); x.fillStyle = C.paper; x.fillRect(o + (a + 1) * s, o + (b + 1) * s, 5 * s, 5 * s); x.fillStyle = C.moss; x.fillRect(o + (a + 2) * s, o + (b + 2) * s, 3 * s, 3 * s); }
});
const words = (w, h, bg, fg, draw) => { const all = (x, en) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = x.strokeStyle = fg; x.textAlign = "center"; x.textBaseline = "middle"; draw(x, en); }, t = canvasTex(w, h, all); t.say = en => { all(t.image.getContext("2d"), en); t.needsUpdate = true; }; return t; };


let EN = false; const texts = []; export const say = en => { EN = en; texts.forEach(t => t.say(en)); }; // كل لافتة مكتوبة تتبدل مع اللغة
const label = (...a) => { const t = words(...a); texts.push(t); return t; };
const FLAT = { c: "#fff", d: "#fff", g: 1 };
const loose = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const stack = (b, x, y, z, h, w = 1.05, d = .8) => { const n = Math.round(h / .055); for (let i = 0; i < n; i++) b.box(x + R(-.03, .03), y + (i + .5) * h / n, z + R(-.03, .03), w, h / n, d, i % 7 === 5 ? K.mid : K.paper, [0, R(-.05, .05), 0]); };

// المدرج من ناحية المقاعد: المنصة والشاشة، وأمامهما 52 طالبًا يُسجَّلون أربعةً أربعة
export function stage() {
  const g = new T.Group(), b = new Build(), f = new Build(), rows = 7;
  b.box(0, -.2, -1.6, 20, .4, 6.6, K.floor); b.box(0, -.02, 1.68, 20, .08, .1, K.limeW); b.box(0, -.8, 9, 22, .2, 26, K.white); for (let i = 0; i < 7; i++) b.box(-9 + i * 3, .012, -1.6, .035, .012, 6.4, K.line);
  f.box(0, 5, -5, 24, 14, .3, K.wall2); f.box(0, 11.4, 6, 24, .3, 24, K.ceil); for (const s of [-1, 1]) { f.box(s * 9.4, 5, 6, .3, 14, 24, K.wall); for (let i = 0; i < 6; i++) { b.box(s * 9.2, 5, -3 + i * 3.6, .3, 12, .5, K.trim); b.box(s * 9.2, 6, -1.2 + i * 3.6, .1, 3.4, 1.3, K.limeW); } }
  for (let i = 0; i < 5; i++) { f.box(0, 11, -2 + i * 4, 22, .5, .3, K.mid); for (const s of [-1, 0, 1]) f.box(s * 5.6, 10.9, i * 4, 3, .12, .5, K.lamp); }
  b.box(0, 5.35, -4.7, 7, 9.5, .3, K.ink); b.box(0, 5.35, -4.6, 6.6, 9.1, .3, K.limeW);
  b.box(2.7, .75, -1.6, 1.3, 1.5, .8, K.ink).box(2.7, 1.55, -1.6, 1.5, .12, 1, K.lime).box(2.6, 1.9, -1.7, .8, .55, .06, K.trim, [-.2, 0, 0]); // منصة الإلقاء والحاسوب
  const q = new Build(); pl(q, 0, 4.2, -4.4, 6, 6, FLAT); g.add(q.mesh(QR));
  let n = 0; const count = label(1024, 340, C.ink, C.lime, (x, en) => { x.direction = "ltr"; x.font = "900 230px Cairo"; x.fillText(`${n} / 52`, 512, 190); }), cq = new Build(); pl(cq, 0, 8.55, -4.4, 6, 2, FLAT); g.add(cq.mesh(count));
  const seats = []; for (let r = 0; r < rows; r++) {
    const y = -.7 + r * .55, z = 5 + r * 1.75; b.box(0, y - 1.5, z, 19, 3, 1.75, r % 2 ? K.mid : K.white); b.box(0, y + .03, z - .82, 1.7, .08, .1, K.limeW);
    for (const s of [-1, 1]) { b.box(s * 5, y + .86, z - .55, 8, .09, .5, K.trim); b.box(s * 5, y + .45, z - .72, 8, .8, .07, K.wall); b.box(s * 5, y + .72, z + .62, 8, .6, .08, K.trim); for (let i = 0; i < 4; i++) seats.push([s * (1.55 + i * 1.22), y, z]); }
  }
  for (let i = seats.length - 1; i > 0; i--) { const j = Math.floor(R(0, i + 1)); [seats[i], seats[j]] = [seats[j], seats[i]]; }
  const G = { c: "#8b919d", d: "#6d727d" }, body = new T.CapsuleGeometry(.29, .44, 6, 14);
  const crew = loose(13, k => [0, 1].map(on => { const c = new Build(); for (const [x, y, z] of seats.slice(k * 4, k * 4 + 4)) { c.add(BALL, [x, y + 1.56, z + .2], [0, 0, 0], [.23, .26, .23], on ? K.ink : K.mid).add(body, [x, y + .98, z + .22], [0, 0, 0], [1.1, 1, .8], on ? K.lime : G); if (on) c.box(x + .26, y + 1.25, z - .16, .2, .34, .04, K.ink); } const m = c.mesh(); g.add(m); return m; }));
  g.fill = k => { const v = Math.round(cl(k) * 12); crew.forEach((c, i) => { c[0].visible = i >= v; c[1].visible = i < v; }); if (v * 4 !== n) { n = v * 4; count.say(EN); } };
  g.add(b.mesh(), f.mesh(null, false)); return place(g, 400);
}
const cl = x => Math.min(1, Math.max(0, x));

// غرفة مكتب: مكتب أمام حاضر يخفي نصفه السفلي، وشباك ليموني، ورف كتب
function room(b, f) {
  f.box(0, 4, -3, 26, 12, .3, K.wall); f.box(0, 9, 2, 26, .3, 12, K.ceil); b.box(0, -.1, 2, 26, .2, 14, K.floor); b.box(0, .25, -2.8, 26, .5, .12, K.trim);
  b.box(0, .96, .95, 5.4, .1, 1.6, K.trim).box(0, .5, .25, 5.1, .9, .1, K.mid).box(0, .5, 1.6, 5.1, .86, .08, K.wall).box(0, .88, 1.66, 5.1, .05, .04, K.limeW); for (const s of [-1, 1]) b.box(s * 2.55, .48, .95, .12, .95, 1.5, K.mid);
  for (const s of [-1, 1]) { b.box(s * 4.7, 3.6, -2.75, 2.7, 3.6, .2, K.trim).box(s * 4.7, 3.6, -2.68, 2.4, 3.3, .2, K.limeW).box(s * 4.7, 3.6, -2.6, .09, 3.3, .2, K.trim).box(s * 4.7, 3.6, -2.6, 2.4, .09, .2, K.trim); }
  for (let i = 0; i < 2; i++) for (const s of [-1, 1]) for (let q = 0; q < 9; q++) b.box(s * 7.6 - .9 + q * .22, 1.3 + i * 1.2, -2.5, .16, R(.6, .95), .5, R() > .75 ? K.lime : R() > .5 ? K.ink : K.trim);
}
export function office() {
  const g = new T.Group(), b = new Build(), f = new Build(); room(b, f);
  for (const [x, h, z] of [[-1.55, 1.15, .75], [1.6, .9, .8], [-2.3, .5, 1.05], [2.3, 1.3, .6]]) stack(b, x, 1.01, z, h);
  b.box(0, 4.35, -2.75, 3.5, 3.3, .14, K.ink);
  const N = [["منى سمير", "Mona"], ["يوسف علي", "Youssef"], ["سارة حسن", "Sara"], ["كريم عادل", "Karim"]], M = [17, 15, 19, 16]; let n = 0;
  const sheet = label(1000, 940, "#ffffff", C.ink, (x, en) => { // كشف الدرجات: صف يمتلئ مع كل اسم يُقال
    x.fillStyle = C.ink; x.fillRect(0, 0, 1000, 150); x.fillStyle = C.lime; x.font = "900 88px Cairo"; x.direction = en ? "ltr" : "rtl"; x.fillText(en ? "Grades" : "كشف الدرجات", 500, 80);
    N.forEach((q, i) => { const y = 248 + i * 194; if (i < n) { x.fillStyle = i === n - 1 ? C.lime : "#eefac4"; x.fillRect(0, y - 95, 1000, 190); } x.fillStyle = C.ink; x.font = "800 96px Cairo"; x.textAlign = en ? "left" : "right"; x.direction = en ? "ltr" : "rtl"; x.fillText(q[en ? 1 : 0], en ? 60 : 940, y + 4); x.textAlign = "center"; x.direction = "ltr"; x.font = "900 118px Cairo"; if (i < n) x.fillText(M[i], en ? 850 : 150, y + 6); else x.fillRect((en ? 850 : 150) - 50, y - 5, 100, 10); x.fillStyle = "#c6cad2"; x.fillRect(0, y + 92, 1000, 5); });
  }); const sq = new Build(); pl(sq, 0, 4.35, -2.66, 3.3, 3.1, FLAT); g.add(sq.mesh(sheet)); g.mark = v => { if (v !== n) { n = v; sheet.say(EN); } };
  // جبل الورق فوق المكتب
  const h = new Build(); for (let i = 0; i < 84; i++) { const a = R(0, 6.283), r = Math.sqrt(R()), k = 1 - r; h.box(Math.cos(a) * r * 2.1, k * .62 * R(.6, 1), .95 + Math.sin(a) * r * .6 - k * .1, 1, .03, .74, R() > .9 ? K.lime : R() > .35 ? K.paper : K.mid, [R(-.2, .4), R(0, 6.3), R(-.25, .25)]); } g.heap = h.mesh(); g.heap.position.y = 1; g.add(g.heap);
  g.sheets = loose(24, i => { const m = new Build().box(0, 0, 0, .62, .82, .012, i % 6 ? K.paper : K.lime).mesh(); m.k = [(i % 2 ? 1 : -1) * R(.55, 1.9), R(0, 1), i % 4 ? R(-1.6, -.3) : R(.2, .9), R(0, 6)]; g.add(m); return m; });
  g.rain = (k, t) => g.sheets.forEach(m => { const [x, p, z, q] = m.k, u = (p + k * 1.4 + t * .1) % 1; m.visible = k > 0 && k < 1; m.position.set(x + Math.sin(u * 9 + q) * .25, 7 - u * 5.6, z); m.rotation.set(u * 7 + q, q + u * 5, u * 3); }); // تتساقط
  g.swirl = (k, t) => g.sheets.forEach((m, i) => { const [, p, , q] = m.k, u = cl(k * 1.7 - p * .7), a = q + u * 7, r = 2.1 * (1 - u) + .2; m.visible = k > 0 && u < .86 && u > 0; m.position.set(Math.cos(a) * r, 1.3 + Math.sin(u * Math.PI) * 2.1, -.75 + Math.sin(a) * r * .3); m.rotation.set(a * 1.2 * (1 - u) + 1.57 * u, a * (1 - u), 0); }); // تدور وتدخل الرزمة
  g.bars = loose(7, i => { const m = new Build().box(0, 0, 0, .1, 1, .07, K.lime).mesh(); m.castShadow = false; m.position.set(.84 + i * .14, 2.28, .3); g.add(m); return m; });
  g.wave = (k, t) => g.bars.forEach((m, i) => { m.visible = k > .02; m.scale.y = Math.max(.05, k * (.14 + .42 * Math.abs(Math.sin(t * 7 + i * 1.7) * Math.sin(t * 3.1 + i))) * (1 - i * .06)); });
  g.add(b.mesh(), f.mesh(null, false)); return place(g, 600);
}

// حائط السجلات: بطاقة لكل طالب، ودوائر حضوره. بطاقة واحدة تخرج من مكانها
export function records() {
  const g = new T.Group(), b = new Build(), f = new Build(); f.box(0, 5, -2.6, 40, 16, .3, K.wall2); b.box(0, .45, .85, 14, 1.1, 1.1, K.trim).box(0, .93, 1.42, 14, .06, .05, K.limeW); b.box(0, -.1, 2, 40, .2, 14, K.floor);
  const card = (b, x, y, z, miss, hot) => { b.box(x, y, z, 1.36, 1.72, .1, hot ? K.lime : K.paper).add(BALL, [x, y + .42, z + .06], [0, 0, 0], [.21, .24, .06], hot ? K.ink : K.mid).add(new T.CapsuleGeometry(.2, .14, 5, 12), [x, y + .02, z + .06], [0, 0, Math.PI / 2], [1, 1, .3], hot ? K.ink : K.mid); b.box(x, y - .3, z + .06, .86, .08, .02, hot ? K.ink : K.line); for (let i = 0; i < 5; i++) b.add(new T.CircleGeometry(1, 18), [x - .44 + i * .22, y - .58, z + .07], [0, 0, 0], [.082, .082, 1], i < 5 - miss ? (hot ? K.ink : K.limeW) : hot ? K.paper : K.win); };
  for (let i = -6; i <= 6; i++) for (let j = 0; j < 6; j++) if (i || j !== 2) card(b, i * 1.56, .5 + j * 1.92, -2.35, R() > .7 ? 1 : R() > .8 ? 2 : 0); b.box(0, 4.34, -2.42, 1.36, 1.72, .04, K.ink); const u = new Build(); card(u, 0, 4.34, -2.35, 3); g.plain = u.mesh(); g.add(g.plain);
  const c = new Build(); card(c, 0, 0, 0, 3, true); g.hot = new T.Group(); g.hot.add(c.mesh());
  const tag = label(560, 190, C.ink, C.lime, (x, en) => { x.font = "900 104px Cairo"; x.direction = en ? "ltr" : "rtl"; x.fillText(en ? "3 missed" : "3 غيابات", 280, 100); }), tq = new Build(); pl(tq, 0, 1.18, .08, 1.36, .46, FLAT); g.hot.add(tq.mesh(tag)); g.add(g.hot);
  const e = new Build(), v = new T.Shape(); v.moveTo(-.5, .32); v.lineTo(.5, .32); v.lineTo(0, -.06); v.closePath(); e.box(0, 0, 0, 1.1, .74, .08, K.paper).add(new T.ExtrudeGeometry(v, { depth: .03, bevelEnabled: false }), [0, .02, .04], [0, 0, 0], [1, 1, 1], K.lime); g.mail = e.mesh(); g.add(g.mail);
  g.add(b.mesh(), f.mesh(null, false)); return place(g, 1000);
}

// انفجار الأختام: أشعة مانجا وطلبات تتطاير مختومة
export function burst() {
  const g = new T.Group(), f = new Build(), b = new Build(); pl(f, 0, 0, -9, 120, 80, { ...K.limeW, id: 0 });
  for (let i = 0; i < 52; i++) { const a = i / 52 * 6.283 + R(-.03, .03), r0 = R(4.5, 7), w = R(.12, .5), s = new T.Shape(); s.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); s.lineTo(Math.cos(a - w * .06) * 50, Math.sin(a - w * .06) * 50); s.lineTo(Math.cos(a + w * .06) * 50, Math.sin(a + w * .06) * 50); f.add(new T.ExtrudeGeometry(s, { depth: .01, bevelEnabled: false }), [0, 0, -8.8], [0, 0, 0], [1, 1, 1], { ...FLAT, id: 0 }); }
  g.add(f.mesh(null, false)); const ck = new T.Shape(); ck.moveTo(-1, .05); ck.lineTo(-.62, .42); ck.lineTo(-.22, .02); ck.lineTo(.68, .92); ck.lineTo(1.05, .55); ck.lineTo(-.22, -.72); ck.closePath(); const CK = new T.ExtrudeGeometry(ck, { depth: .1, bevelEnabled: false });
  g.fly = loose(26, i => { const c = new Build().box(0, 0, 0, 1.1, 1.5, .03, K.paper); for (let q = 0; q < 2; q++) c.box(q ? .12 : 0, .48 - q * .26, .02, q ? .56 : .8, .1, .02, K.line); c.add(new T.CircleGeometry(1, 28), [0, -.36, .025], [0, 0, 0], [.38, .38, 1], K.lime).add(CK, [0, -.38, .03], [0, 0, 0], [.24, .24, .2], K.ink); const m = c.mesh(); m.k = [i / 26 * 6.283 + R(-.2, .2), R(0, 1), R(.5, 1.3), R(0, 6)]; g.add(m); return m; });
  g.tick = t => g.fly.forEach(m => { const [a, p, s, q] = m.k, u = (p + t * .16 * s) % 1, r = 2 + u * 9; m.position.set(Math.cos(a) * r, Math.sin(a) * r * 1.05, -3.5 + u * 3); m.rotation.set(Math.sin(t * s + q) * .5, Math.cos(t * s * 1.3 + q) * .6, q + t * s * .5); m.scale.setScalar(.35 + u * .8); });
  return place(g, 1200);
}

// مكتب الإدارة بعد أن انتهت الطلبات: رزم مرتبة، وجدول الأسبوع على الحائط
export function admin() {
  const g = new T.Group(), b = new Build(), f = new Build(); room(b, f); for (const [x, h] of [[-1.5, .6], [1.65, .42]]) { stack(b, x, 1.01, .85, h); b.box(x, 1.01 + h + .02, .85, 1.05, .03, .8, K.lime); }
  b.box(0, 4.35, -2.75, 3.7, 3.3, .14, K.ink);
  const tb = label(1100, 970, "#ffffff", C.ink, (x, en) => { x.fillStyle = C.ink; x.fillRect(0, 0, 1100, 150); x.fillStyle = C.lime; x.font = "900 88px Cairo"; x.direction = en ? "ltr" : "rtl"; x.fillText(en ? "Week timetable" : "جدول الأسبوع", 550, 80); const on = [2, 0, 1, 0, 2, 1, 2, 0, 1, 0, 2, 2, 0, 1, 2, 0, 2, 1, 0, 1]; on.forEach((v, i) => { const X = 28 + (i % 5) * 210, Y = 178 + Math.floor(i / 5) * 196; x.fillStyle = v === 2 ? C.lime : v ? "#ced2d9" : "#f0f1f4"; x.fillRect(X, Y, 194, 178); if (v) { x.fillStyle = C.ink; x.fillRect(X + 24, Y + 44, 120, 16); x.fillRect(X + 24, Y + 84, 80, 12); } }); });
  const q = new Build(); pl(q, 0, 4.35, -2.66, 3.5, 3.1, FLAT); g.add(q.mesh(tb)); g.add(b.mesh(), f.mesh(null, false));
  return place(g, 1400);
}

export function edge() {
  const g = new T.Group(), b = new Build(); pl(b, 0, 2, -5, 40, 20, { c: "#eceef1", d: "#eceef1", g: 1, id: 0 });
  for (let i = 0; i < 90; i++) { const x = R(-9, 9), y = R(-1, 6), l = R(.5, 2.2); b.box(x, y, -4.9, .022, l, .01, { c: "#cfd3da", d: "#cfd3da", g: 1, id: 0 }, [0, 0, -.7]); }
  b.add(new T.CircleGeometry(1, 48), [0, 1.2, -4.8], [0, 0, 0], [2.7, 2.7, 1], { ...K.limeW, id: 0 });
  g.add(b.mesh()); g.lid = new Build().box(0, -2, .75, 40, 4, 1.1, { c: C.paper, d: C.paper, g: 1 }).mesh(); g.lid.receiveShadow = false; g.add(g.lid);
  return place(g, 800);
}
