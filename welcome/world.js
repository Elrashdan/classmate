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

export function corridor() {
  const g = new T.Group(), b = new Build(), f = new Build(), n = 19, Lk = 76;
  b.box(0, -.1, -Lk / 2, 6, .2, Lk + 6, K.floor); for (let i = 0; i < 40; i++) b.box(0, .005, -i * 2, 6, .012, .04, K.line); for (const x of [-1.5, 0, 1.5]) b.box(x, .006, -Lk / 2, .035, .012, Lk, K.line); b.box(-2.5, .012, -Lk / 2, .22, .012, Lk, K.lime);
  f.box(0, 4.5, -Lk / 2, 6, .2, Lk + 6, K.ceil); 
  // الشبابيك يمينًا ترمي أشرطة ضوء على الأرض
  b.box(3.05, .55, -Lk / 2, .25, 1.1, Lk + 6, K.mid); b.box(3.05, 4.05, -Lk / 2, .25, .9, Lk + 6, K.mid); b.box(2.93, 1.13, -Lk / 2, .5, .1, Lk + 6, K.white);
  for (let i = 0; i <= n; i++) { const z = 1.5 - i * 4; b.box(3.05, 2.4, z, .3, 2.7, 1.1, K.mid); b.box(3.05, 2.4, z - 2, .08, 2.7, .08, K.white); b.box(3.05, 2.5, z - 2, .08, .08, 3, K.white); }
  pl(f, 14, 3, -Lk / 2, 90, 26, { ...K.pale, id: 0 }, [0, -Math.PI / 2, 0]);
  for (let i = 0; i < 9; i++) { const z = 2 - i * 10; f.add(CYL, [9, 1, z], [0, 0, 0], [.16, 6, .16], K.trim); for (let q = 0; q < 7; q++) { const a = q / 7 * 6.283; f.add(CONE, [9 + Math.cos(a), 3.900, z + Math.sin(a)], [Math.sin(a) * 1.95, 0, -Math.cos(a) * 1.95], [.3, 2.2, .1], K.lime); } }
  // خزائن وأبواب ولوحة إعلانات يسارًا
  b.box(-3.05, 2.2, -Lk / 2, .25, 4.6, Lk + 6, K.mid); b.box(-2.9, .2, -Lk / 2, .2, .4, Lk + 6, K.ink);
  for (let i = 0; i < 8; i++) {
    const z = -i * 10; for (let k = 0; k < 5; k++) { const q = z - k * .92; b.box(-2.66, 1.35, q, .55, 2.5, .88, k === 2 ? K.lime : K.trim); for (let y = 0; y < 3; y++) b.box(-2.375, 2.2 - y * .11, q, .02, .045, .5, K.ink); b.box(-2.36, 1.3, q + .28, .05, .22, .06, K.paper); }
    b.box(-2.9, 1.45, z - 6.2, .14, 2.9, 1.7, K.ink); b.box(-2.82, 1.42, z - 6.2, .1, 2.7, 1.45, K.wall); b.box(-2.76, 1.950, z - 6.2, .04, .9, .7, K.limeW); b.box(-2.74, 1.25, z - 5.65, .1, .1, .22, K.paper); b.box(-2.7, 3.3, z - 6.2, .4, .5, .1, K.paper);
  }
  for (let i = 0; i < 15; i++) { f.box(0, 4.36, -3 - i * 5, 1.1, .12, 2.5, K.ink); f.box(0, 4.29, -3 - i * 5, .8, .06, 2.2, K.lamp); }
  g.end = new Build().box(0, 2.2, 0, 6, 4.6, .3, K.wall2).box(0, 1.6, .2, 2.6, 3.2, .1, K.limeW).mesh(null, false); g.add(g.end);
  g.add(b.mesh(), f.mesh(null, false));
  g.sheets = Array.from({ length: 14 }, () => { const m = new Build().box(0, 0, 0, .42, .58, .012, K.paper).mesh(); m.k = [R(-1.6, 1.6), R(.7, 3), R(.8, 7), R(0, 6)]; g.add(m); return m; });
  g.tick = (z, t) => g.sheets.forEach(m => { const [x, y, d, p] = m.k; m.position.set(x + Math.sin(t * 1.3 + p) * .3, y + Math.sin(t * 2 + p) * .25, z - d - ((t * 1.5 + p) % 3)); m.rotation.set(t * 2.1 + p, t * 1.4 + p, p); });
  return place(g, 200);
}

export const QR = canvasTex(660, 660, (x) => {
  x.fillStyle = C.paper; x.fillRect(0, 0, 660, 660); x.fillStyle = "#101114"; const n = 25, s = 22, o = 55;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (R() > .52) x.fillRect(o + i * s, o + j * s, s, s);
  for (const [a, b] of [[0, 0], [18, 0], [0, 18]]) { x.fillStyle = C.paper; x.fillRect(o + (a - .5) * s, o + (b - .5) * s, 8 * s, 8 * s); x.fillStyle = "#101114"; x.fillRect(o + a * s, o + b * s, 7 * s, 7 * s); x.fillStyle = C.paper; x.fillRect(o + (a + 1) * s, o + (b + 1) * s, 5 * s, 5 * s); x.fillStyle = C.moss; x.fillRect(o + (a + 2) * s, o + (b + 2) * s, 3 * s, 3 * s); }
});
const words = (w, h, bg, fg, draw) => { const all = (x, en) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = x.strokeStyle = fg; x.textAlign = "center"; x.textBaseline = "middle"; draw(x, en); }, t = canvasTex(w, h, all); t.say = en => { all(t.image.getContext("2d"), en); t.needsUpdate = true; }; return t; };

export function hall() {
  const g = new T.Group(), b = new Build(), f = new Build(), rows = 11, dy = .52, dz = 1.75;
  // الباب من الخارج
  const W = { ...K.mid, id: .41 }, F = { ...K.ink, id: .47 }; f.box(-5.6, 3, 0, 7.2, 6, .3, W); f.box(5.6, 3, 0, 7.2, 6, .3, W); f.box(0, 5.2, 0, 4, 1.6, .3, W); b.box(0, -.1, 5, 18, .2, 10, K.white); for (let i = 0; i < 6; i++) b.box(0, .01, i * 1.5 + .7, 18, .012, .05, K.ink);
  pl(f, 0, 6, 11.5, 40, 24, K.pale); f.box(0, -.09, 9, 18, .2, 6, K.white); b.box(0, 4.3, .1, 4.32, .22, .5, F); for (const s of [-1, 1]) { b.box(s * 2.05, 2.095, .1, .22, 4.19, .5, F); b.box(s * 5, 1.1, .2, 5, .12, .12, K.ink); b.box(s * 3.9, 2.7, .22, 1.7, 2.3, .1, K.ink); b.box(s * 3.9, 2.7, .28, 1.5, 2.1, .1, K.paper); for (let i = 0; i < 4; i++) b.box(s * 3.9, 3.3 - i * .36, .34, 1.1 - (i % 2) * .3, .08, .02, K.trim); }
  // المدرج ينحدر نحو الشاشة
  for (let r = 0; r < rows; r++) {
    const y = -r * dy, z = -3.4 - r * dz; b.box(0, y - 3, z, 26, 6, dz, r % 2 ? K.mid : K.white);
    for (const s of [-1, 1]) { b.box(s * 6.7, y + .92, z - .25, 9.4, .1, .62, K.trim); b.box(s * 1.9, y + .52, z + .12, .14, 1.04, 1.5, K.trim); b.box(s * 6.7, y + .5, z - .5, 9.4, .8, .08, K.wall); b.box(s * 6.7, y + .46, z + .42, 9.4, .1, .5, K.ink); b.box(s * 6.7, y + .78, z + .68, 9.4, .62, .08, K.trim);
      for (let i = 0; i < 6; i++) if (R() > .34 && r > 1 && !(s > 0 && r < 5 && i < 3)) { const x = s * (2.9 + i * 1.5 + R(-.2, .2)), q = R() > .82 ? K.lime : { c: "#6d727d", d: "#4a4e58" }; b.add(BALL, [x, y + 1.62, z + .36], [0, 0, 0], [.21, .25, .22], q).add(new T.CapsuleGeometry(.28, .42, 6, 14), [x, y + 1.05, z + .4], [0, 0, 0], [1.1, 1, .8], q); } }
    b.box(0, y + .05, z + dz / 2 - .3, 3.6, .1, .12, K.limeW);
  }
  const by = -rows * dy, bz = -3.4 - rows * dz; b.box(0, by - .1, bz - 5, 30, .2, 12, K.white); b.box(0, by + .35, bz - 6.5, 22, .7, 5, K.trim);
  f.box(0, by + 8, bz - 10.4, 34, 20, .4, K.wall2); for (const s of [-1, 1]) { f.box(s * 13.2, 1, -12, .4, 18, 34, K.wall); for (let i = 0; i < 7; i++) { b.box(s * 12.9, 2.6, -5 - i * 3.6, .3, 9, .5, K.trim); b.box(s * 12.88, 3.4, -6.8 - i * 3.6, .1, 2.4, .9, K.limeW); } }
  f.box(0, 8.6, -12, 27, .3, 36, K.ceil); for (let i = 0; i < 6; i++) { f.box(0, 8.2, -5 - i * 4, 27, .5, .3, K.mid); for (const s of [-1, 0, 1]) f.box(s * 6.5, 8.05, -7 - i * 4, 3.2, .12, .5, K.lamp); }
  // الشاشة
  const sy = by + 6.7, sz = bz - 9.9; b.box(0, sy, sz, 10.4, 10.4, .4, K.ink); b.box(0, sy, sz + .12, 9.9, 9.9, .3, K.limeW); g.sy = sy; g.sz = sz;
  b.box(6.600, by + 1.5, bz - 5.6, 1.5, 1.7, .9, K.ink); b.add(BALL, [6.6, by + 3.35, bz - 6.2], [0, 0, 0], [.27, .32, .28], K.ink).add(new T.CapsuleGeometry(.36, .8, 6, 14), [6.6, by + 2.3, bz - 6.2], [0, 0, 0], [1.1, 1, .8], K.ink);
  g.add(b.mesh(), f.mesh(null, false));
  const q = new Build(); pl(q, 0, sy, sz + .3, 9.2, 9.2, { c: "#fff", d: "#fff", g: 1 }); g.add(q.mesh(QR));
  const sign = words(768, 192, C.ink, C.lime, (x, en) => { x.font = "900 118px Cairo"; x.direction = en ? "ltr" : "rtl"; x.fillText(en ? "Hall 2" : "مدرج 2", en ? 215 : 570, 100); x.fillStyle = C.paper; x.font = "800 128px Cairo"; x.direction = "ltr"; x.fillText("09:00", en ? 560 : 200, 102); }); const sg = new Build(); pl(sg, 0, 5.15, .2, 4, 1, { c: "#fff", d: "#fff", g: 1 }); g.add(sg.mesh(sign)); g.say = en => sign.say(en);
  g.doors = [-1, 1].map(s => { const h = new T.Group(); h.position.set(s * 1.95, 0, 0); const d = new Build(); d.box(-s * .935, 2.1, 0, 1.85, 4.15, .14, K.trim); d.box(-s * .97, 2.8, .01, 1.0, 1.7, .18, K.ink); d.box(-s * .97, 2.8, .01, .82, 1.5, .2, K.limeW); d.box(-s * .97, 2.8, .02, .05, 1.5, .22, K.ink); d.box(-s * .97, .55, .01, 1.5, .7, .18, K.mid); d.box(-s * 1.72, 1.75, .14, .09, .9, .12, K.paper); if (s < 0) d.box(1.95, 2.1, .01, .19, 4.15, .2, K.mid); h.add(d.mesh(null, false)); g.add(h); return h; });
  // شعاع المسح: أربعة خطوط من الهاتف إلى أركان الرمز، وإطار يتحرك فوقه
  g.beam = Array.from({ length: 4 }, () => { const m = new Build().box(0, 0, .5, .035, .035, 1, K.limeW).mesh(); m.castShadow = false; g.add(m); return m; });
  g.scan = new Build().box(0, 0, 0, 9.9, .22, .1, K.limeW).mesh(); g.scan.castShadow = false; g.add(g.scan);
  g.aim = (from, k) => { g.beam.forEach((m, i) => { m.visible = k > .01; m.position.copy(from); m.lookAt(g.localToWorld(new T.Vector3((i & 1 ? 1 : -1) * 4.6, sy + (i & 2 ? 1 : -1) * 4.6, sz + .4))); const L = from.distanceTo(new T.Vector3((i & 1 ? 1 : -1) * 4.6, sy + (i & 2 ? 1 : -1) * 4.6, sz + .4)); m.scale.set(1 + L * .02, 1 + L * .02, L * k); }); };
  // علامة تأكيد مجسمة
  const ck = new T.Shape(); ck.moveTo(-1, .05); ck.lineTo(-.62, .42); ck.lineTo(-.22, .02); ck.lineTo(.68, .92); ck.lineTo(1.05, .55); ck.lineTo(-.22, -.72); ck.closePath();
  g.check = new Build().add(new T.CircleGeometry(1, 48), [0, 0, 0], [0, 0, 0], [5.6, 5.6, 1], K.limeW).add(new T.RingGeometry(.86, .92, 48), [0, 0, .06], [0, 0, 0], [5.6, 5.6, 1], K.ink).add(new T.ExtrudeGeometry(ck, { depth: .3, bevelEnabled: false }), [0, -.25, .1], [0, 0, 0], [3, 3, 1], K.ink).mesh(); g.check.position.set(0, sy, sz + .7); g.check.castShadow = false; g.add(g.check);
  return place(g, 400);
}

export function grades() {
  const g = new T.Group(), b = new Build(), f = new Build();
  pl(f, 0, 6, -14, 120, 70, { ...K.limeW, id: 0 }); // أشعة مانجا خلف القفزة
  const cx = 0, cy = 3.2; for (let i = 0; i < 46; i++) { const a = i / 46 * 6.283 + R(-.03, .03), r0 = R(7, 11), w = R(.12, .5), s = new T.Shape(); s.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); s.lineTo(Math.cos(a - w * .06) * 50, Math.sin(a - w * .06) * 50); s.lineTo(Math.cos(a + w * .06) * 50, Math.sin(a + w * .06) * 50); f.add(new T.ExtrudeGeometry(s, { depth: .01, bevelEnabled: false }), [cx, cy, -13.8], [0, 0, 0], [1, 1, 1], { c: "#fff", d: "#fff", g: 1, id: 0 }); }
  // جبل الأوراق
  for (let i = 0; i < 90; i++) { const a = R(0, 6.283), r = Math.pow(R(), .6) * 6.5, h = Math.max(0, 1 - r / 6.5); b.box(Math.cos(a) * r, -2.4 + h * 1.9 + R(-.1, .1), Math.sin(a) * r * .7 - .5, 1.7, R(.05, .35), 2.3, R() > .86 ? K.lime : R() > .5 ? K.paper : K.mid, [R(-.25, .25), R(0, 6.3), R(-.25, .25)]); }
  b.box(0, -3.6, 0, 40, 1.6, 26, K.mid); g.add(b.mesh(), f.mesh(null, false));
  const sheet = canvasTex(620, 840, (x) => {
    x.fillStyle = "#fff"; x.fillRect(0, 0, 620, 840); x.strokeStyle = "#8d929d"; x.lineWidth = 7; x.lineCap = "round"; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(560, 330 + i * 52); x.lineTo(i % 3 === 2 ? 250 : 70, 330 + i * 52); x.stroke(); }
    x.fillStyle = C.ink; x.textAlign = "center"; x.textBaseline = "middle"; x.font = "900 144px Cairo"; x.direction = "ltr"; x.fillText("18 / 20", 310, 160); x.strokeStyle = C.moss; x.lineWidth = 20; x.beginPath(); x.ellipse(306, 158, 282, 122, -.05, .3, 6.7); x.stroke();
    x.strokeStyle = C.moss; x.lineWidth = 34; x.beginPath(); x.moveTo(170, 610); x.lineTo(270, 710); x.lineTo(470, 460); x.stroke();
  });
  g.sheet = new Build().add(PLANE, [0, 0, 0], [0, 0, 0], [3.1, 4.2, 1], { c: "#fff", d: "#b9bdc6" }).mesh(sheet); g.add(g.sheet);
  g.fly = Array.from({ length: 22 }, (_, i) => { const m = new Build().box(0, 0, 0, .7, .95, .015, i % 5 ? K.paper : K.lime).mesh(); m.k = [R(-7, 7), R(0, 11), R(-7, -2.8), R(0, 6), R(.4, 1)]; g.add(m); return m; });
  g.tick = t => g.fly.forEach(m => { const [x, y, z, p, s] = m.k; m.position.set(x + Math.sin(t * s + p) * .7, 9 - ((y + t * s) % 11), z); m.rotation.set(t * s * 1.4 + p, p + t * s, t * .5 + p); });
  return place(g, 600);
}

export function edge() {
  const g = new T.Group(), b = new Build(); pl(b, 0, 2, -5, 40, 20, { c: "#eceef1", d: "#eceef1", g: 1, id: 0 });
  for (let i = 0; i < 90; i++) { const x = R(-9, 9), y = R(-1, 6), l = R(.5, 2.2); b.box(x, y, -4.9, .022, l, .01, { c: "#cfd3da", d: "#cfd3da", g: 1, id: 0 }, [0, 0, -.7]); }
  b.add(new T.CircleGeometry(1, 48), [0, 1.2, -4.8], [0, 0, 0], [2.7, 2.7, 1], { ...K.limeW, id: 0 });
  g.add(b.mesh()); g.lid = new Build().box(0, -2, .75, 40, 4, 1.1, { c: C.paper, d: C.paper, g: 1 }).mesh(); g.lid.receiveShadow = false; g.add(g.lid);
  return place(g, 800);
}
