// عالم الحكاية: المكتبة، رف المقررات، قاعة الحلقة، سلم الساعات، قبعات التخرج. كل مكان مجموعة مستقلة بعيدة عن الأخرى.
import { T, C, Build, BOX, PLANE, BALL, CYL, CONE, canvasTex } from "./ink.js";
let seed = 7; const R = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
const K = { wall: { c: "#eceef1", d: "#bcc1ca" }, leaf: { c: "#b9e03a", d: "#93b926" }, lawn: { c: "#e4f3b4", d: "#c3da7c" }, tile: { c: "#c6cad2", d: "#a9aeb9", id: .32 }, sun: { c: "#e6f8a6", d: "#e6f8a6", g: 1 }, ceil: { c: "#f3f4f7", d: "#f3f4f7" }, line: { c: "#c6cad2", d: "#a9aeb9", id: .31 }, floor: { c: "#fff", d: "#d6dae0", id: .31 }, wall2: { c: "#dcdfe4", d: "#a9aeb9" }, trim: { c: "#ffffff", d: "#c6cad2" }, win: { c: "#8b919d", d: "#8b919d" }, lamp: { c: "#fff", d: "#fff", g: 1 }, limeW: { c: C.lime, d: C.lime, g: 1 }, pale: { c: "#eefac4", d: "#eefac4", g: 1 }, lime: { c: C.lime, d: "#a5cc25" }, road: { c: "#f0f1f4", d: "#c8ccd5", id: .32 }, paper: { c: "#fff", d: "#c6cad2" }, ink: { c: "#2a2d34", d: C.ink }, mid: { c: "#ced2d9", d: "#9fa5b1" }, white: { c: "#fff", d: "#cfd3da" } };
const pl = (b, x, y, z, w, h, st, rot) => b.add(PLANE, [x, y, z], rot, [w, h, 1], st);
const place = (g, x) => { g.position.x = x; return g; };

const words = (w, h, bg, fg, draw) => { const all = (x, en) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = x.strokeStyle = fg; x.textAlign = "center"; x.textBaseline = "middle"; draw(x, en); }, t = canvasTex(w, h, all); t.say = en => { all(t.image.getContext("2d"), en); t.needsUpdate = true; }; return t; };


let EN = false; const texts = []; export const say = en => { EN = en; texts.forEach(t => t.say(en)); }; // كل لافتة مكتوبة تتبدل مع اللغة
const label = (...a) => { const t = words(...a); texts.push(t); return t; };
const FLAT = { c: "#fff", d: "#fff", g: 1 };
const loose = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const stack = (b, x, y, z, h, w = 1.05, d = .8) => { const n = Math.round(h / .055); for (let i = 0; i < n; i++) b.box(x + R(-.03, .03), y + (i + .5) * h / n, z + R(-.03, .03), w, h / n, d, i % 7 === 5 ? K.mid : K.paper, [0, R(-.05, .05), 0]); };

const cl = x => Math.min(1, Math.max(0, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;

const G1 = { c: "#8b919d", d: "#6d727d" }, tones = [K.trim, K.mid, K.wall2, K.wall, K.win];
// صف كتب واقفة على رف، يبدأ من x0 حتى x1
const books = (b, x0, x1, y, z, h, d = .7, lime = .1) => { for (let x = x0; x < x1 - .12;) { const w = Math.min(R(.13, .3), x1 - x), t = h * R(.68, .96), q = R(); b.box(x + w / 2, y + t / 2, z, w * .93, t, d, q < lime ? K.lime : q < lime + .12 ? K.ink : tones[Math.floor(R(0, 4.99))], R() > .93 ? [0, 0, .12] : [0, 0, 0]); x += w; } };
// كتاب نائم: غلاف وصفحات
const lying = (b, x, y, z, w, h, d, st, ry = 0) => { b.box(x, y + h / 2, z, w, h, d, st, [0, ry, 0]).box(x + Math.sin(ry) * .04, y + h / 2, z + .035, w * .95, h * .66, d, K.paper, [0, ry, 0]); };
const tower = (b, x, z, n, w = 1.3, y = 0) => { for (let i = 0; i < n; i++) { const h = R(.16, .3), q = R(); lying(b, x + R(-.09, .09), y, z + R(-.06, .06), w * R(.86, 1.04), h, w * .74, q < .2 ? K.lime : q < .34 ? K.ink : q < .6 ? K.mid : q < .8 ? K.win : K.trim, R(-.22, .22)); y += h; } return y; };

// قاعة المكتبة: رفوف عالية على الجانبين وشباك مقوس في آخرها، وحاضر نائم بين أبراج الكتب، وفوقه لافتة التسجيل
export function library() {
  const g = new T.Group(), b = new Build(), f = new Build();
  b.box(0, -.1, -10, 30, .2, 60, K.floor); for (let i = 0; i < 16; i++) b.box(0, .012, 10 - i * 2.6, 30, .012, .045, K.line); for (let i = -4; i <= 4; i++) if (i) b.box(i * 2.6, .013, -10, .045, .012, 60, K.line); b.box(0, .02, -12, 3.4, .03, 44, K.pale);
  f.box(0, 9, -29, 40, 24, .4, K.wall); const A = new T.Shape(); A.moveTo(-3.6, 0); A.lineTo(3.6, 0); A.lineTo(3.6, 9); A.absarc(0, 9, 3.6, 0, Math.PI, false); A.closePath(); const E = (s, z, st) => f.add(new T.ExtrudeGeometry(A, { depth: .2, bevelEnabled: false, curveSegments: 28 }), [0, 1.6 + (1 - s) * 4, z], [0, 0, 0], [s, s, 1], st); E(1.12, -28.8, K.trim); E(1, -28.6, K.limeW);
  for (const x of [-1.75, 0, 1.75]) f.box(x, 7, -28.35, .13, 11.4, .1, K.trim); for (const y of [4, 7, 10]) f.box(0, y, -28.35, 7.1, .13, .1, K.trim);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { // خزانة ثم عمود
    const z = 1.6 - i * 5, x = s * 6.6; b.box(s * 7.25, 5, z, .3, 10, 4.5, K.wall2); for (const q of [-1, 1]) b.box(x, 5, z + q * 2.24, 1.3, 10, .16, K.trim); b.box(x, 10.1, z, 1.7, .3, 5, K.trim); b.box(x, .14, z, 1.5, .28, 4.7, K.mid);
    for (let r = 0; r < 6; r++) { const y = .3 + r * 1.62; b.box(x, y, z, 1.3, .1, 4.4, K.trim); for (let o = z - 2.1; o < z + 2.05;) { const w = R(.15, .34), t = 1.4 * R(.62, .95), c = R(); b.box(x, y + .05 + t / 2, o + w / 2, .95, t, w * .92, c < .1 ? K.lime : c < .2 ? K.ink : tones[Math.floor(R(0, 4.99))]); o += w; } }
    f.box(0, 12.2, z - 2.5, 15.6, .5, .5, K.trim); if (i % 2) b.box(s * 5.6, 4.4, z, .08, 8.9, .08, K.ink, [0, 0, -s * .13]).box(s * 5.6, 4.4, z + .7, .08, 8.9, .08, K.ink, [0, 0, -s * .13]); }
  for (let i = 0; i < 4; i++) { b.box(0, 11.4, -3 - i * 6, .05, 2, .05, K.ink); b.add(BALL, [0, 10.2, -3 - i * 6], [0, 0, 0], [.42, .42, .42], K.lamp).add(new T.TorusGeometry(1, .07, 6, 28), [0, 10.2, -3 - i * 6], [Math.PI / 2, 0, 0], [.62, .62, .62], K.ink); }
  tower(b, -1.75, -.1, 11); tower(b, 1.85, -.35, 7); tower(b, -2.75, 1.2, 4, 1.15); tower(b, 2.75, .9, 12, 1.2); tower(b, -.35, -1.35, 9, 1.4); tower(b, 1, -1.7, 14, 1.3); tower(b, -3.3, -1.7, 16, 1.3); tower(b, 3.7, -2, 9, 1.3);
  for (const [x, z, a] of [[-1.35, 1.75, .5], [1.5, 1.7, -.6]]) { b.box(x - .28 * Math.cos(a), .07, z + .28 * Math.sin(a), .58, .09, .8, K.paper, [0, a, .13]).box(x + .28 * Math.cos(a), .07, z - .28 * Math.sin(a), .58, .09, .8, K.paper, [0, a, -.13]); }
  // لافتة التسجيل ذات الوجهين
  const s = new T.Group(), c = new Build(); c.box(0, 0, 0, 3.7, 1.5, .16, K.ink); s.add(c.mesh()); const face = (ar, en, bg, fg) => label(920, 350, bg, fg, (x, e) => { x.direction = e ? "ltr" : "rtl"; x.font = `900 ${e ? 92 : 106}px Cairo`; x.fillText(e ? en : ar, 460, 182); });
  const q0 = new Build(), q1 = new Build(); pl(q0, 0, 0, .1, 3.5, 1.32, FLAT); pl(q1, 0, 0, -.1, 3.5, 1.32, FLAT, [0, Math.PI, 0]); s.add(q0.mesh(face("التسجيل مغلق", "Registration closed", "#ced2d9", C.ink)), q1.mesh(face("التسجيل مفتوح", "Registration open", C.lime, C.ink))); s.position.set(0, 4.35, .1); g.add(s); g.sign = s;
  g.hang = (d, k) => { s.position.y = 4.35 + 6 * (1 - d) - Math.sin(d * Math.PI * 2) * .25 * d; s.rotation.y = Math.PI * k; rope.position.y = s.position.y - 4.35; }; const rp = new Build(); for (const x of [-1.5, 1.5]) rp.box(x, 8.7, .1, .05, 7.4, .05, K.ink); const rope = rp.mesh(); g.add(rope);
  g.add(b.mesh(), f.mesh(null, false)); return place(g, 0);
}

// رف اللائحة: ثلاثة صفوف بأسمائها، كتب اللائحة ليمونية، وثلاثة منها تخرج إلى حاضر
export function shelf() {
  const g = new T.Group(), b = new Build(), f = new Build(); f.box(0, 6, -3, 60, 22, .3, K.wall); b.box(0, -.1, 2, 60, .2, 14, K.floor); for (let i = -9; i <= 9; i++) b.box(i * 1.7, .012, 2, .04, .012, 14, K.line);
  const Y = [.62, 3.02, 5.42], W = 4.1; b.box(0, 4, -2.7, W * 2 + .5, 8.4, .2, K.wall2); for (const s of [-1, 1]) b.box(s * (W + .12), 4, -2, .24, 8.4, 1.5, K.trim); b.box(0, 8.3, -2, W * 2 + .9, .34, 1.7, K.trim); b.box(0, .2, -2, W * 2 + .5, .5, 1.6, K.mid);
  const N = [["متطلبات عامة", "General"], ["مقررات إجبارية", "Mandatory"], ["مقررات اختيارية", "Electives"]].reverse(), hole = [-2.05, .2, 2.2], T3 = [["دراسات الأثاث", "Furniture"], ["نظريات التصميم", "Design theory"], ["مناهج البحث", "Research"]];
  Y.forEach((y, r) => { b.box(0, y, -2, W * 2, .16, 1.5, K.trim).box(0, y + 1.98, -1.4, W * 2, .42, .1, K.ink); books(b, -W + .05, hole[r] - .32, y + .08, -2.05, 1.68, 1, 0); books(b, hole[r] + .32, W - .05, y + .08, -2.05, 1.68, 1, 0); b.box(hole[r], y + .9, -2.6, .62, 1.7, .05, K.ink);
    const t = label(1000, 128, C.ink, C.lime, (x, e) => { x.direction = e ? "ltr" : "rtl"; x.font = "900 92px Cairo"; x.fillText(N[r][e ? 1 : 0], 500, 70); }), q = new Build(); pl(q, 0, y + 1.98, -1.33, 3.2, .41, FLAT); g.add(q.mesh(t)); });
  // بقية كتب اللائحة تضيء في مكانها
  const lit = new Build(); Y.forEach((y, r) => { for (const x of [-3.3, -1, 1.15, 3.2]) if (Math.abs(x - hole[r]) > .7) lit.box(x + r * .17, y + .8, -1.52, .34, 1.45, .12, K.lime).box(x + r * .17, y + 1.2, -1.45, .2, .07, .03, K.ink).box(x + r * .17, y + .42, -1.45, .2, .07, .03, K.ink); }); g.lit = lit.mesh(); g.add(g.lit);
  g.pick = Y.map((y, r) => { const m = new T.Group(), c = new Build(); c.box(0, 0, 0, 1.24, 1.66, .3, K.lime).box(.03, 0, 0, 1.24, 1.56, .22, K.paper).box(-.55, 0, .155, .1, 1.66, .02, K.ink); m.add(c.mesh()); const t = label(560, 560, C.lime, C.ink, (x, e) => { x.direction = e ? "ltr" : "rtl"; const w = T3[r][e ? 1 : 0].split(" "), z = w.length > 1 ? 118 : e ? 112 : 124; x.font = `900 ${z}px Cairo`; w.forEach((s, i) => x.fillText(s, 280, 280 + (i - (w.length - 1) / 2) * 150)); x.fillRect(120, 500, 320, 14); }), q = new Build(); pl(q, .07, .06, .16, 1.02, 1.02, FLAT); m.add(q.mesh(t)); m.home = [hole[r], y + .92, -2]; g.add(m); return m; });
  // k من 0 إلى 1: خروج الكتاب من الرف ودورانه حتى يقف في صف أمام حاضر
  g.out = (k, t, to) => g.pick.forEach((m, r) => { const u = ss(r * .2, r * .2 + .6, k), [x, y, z] = m.home, [X, Q, Z] = to[r]; m.position.set(mix(x, X, u) + Math.sin(u * Math.PI) * .3, mix(y, Q, u) + Math.sin(u * Math.PI) * .5 + Math.sin(t * 1.6 + r * 2) * .05 * u, mix(z, Z, ss(0, .75, u))); m.rotation.y = mix(-Math.PI / 2, Math.PI * 2 + (1 - r) * .12, u); m.scale.setScalar(mix(1, .92, u)); });
  g.add(b.mesh(), f.mesh(null, false)); return place(g, 300);
}

// قاعة الحلقة الدراسية: طاولة طويلة، وطلبة حولها، وكرسي واحد خال، وعدد المقاعد الباقية على الحائط
export function seminar() {
  const g = new T.Group(), b = new Build(), f = new Build(); f.box(0, 5, -4, 40, 16, .3, K.wall); b.box(0, -.1, 2, 40, .2, 18, K.floor); b.box(0, .3, -3.8, 40, .6, .14, K.trim); f.box(0, 9.6, 2, 40, .3, 14, K.ceil);
  for (const s of [-1, 1]) for (const q of [0, 1]) { const x = s * (4.6 + q * 3.4); b.box(x, 4.3, -3.75, 2.9, 4.6, .2, K.trim).box(x, 4.3, -3.68, 2.6, 4.3, .2, K.limeW).box(x, 4.3, -3.6, .1, 4.3, .2, K.trim).box(x, 4.9, -3.6, 2.6, .1, .2, K.trim); }
  for (const s of [-1, 1]) f.box(s * 3, 9.3, 0, 2.6, .12, .5, K.lamp);
  b.box(0, 1.02, 1.1, 9.4, .14, 2, K.trim).box(0, .92, 2.04, 9.4, .1, .06, K.limeW).box(0, .5, 1.95, 9, .86, .08, K.wall).box(0, .5, 2, .06, .86, .03, K.line); for (const x of [-3, 3]) b.box(x, .5, 2, .06, .86, .03, K.line);
  const chair = (b, x, z, st) => b.box(x, 1.12, z, 1, 1.5, .14, st).box(x, .62, z + .45, 1, .12, .9, st).box(x - .4, .3, z + .4, .1, .6, .7, K.ink).box(x + .4, .3, z + .4, .1, .6, .7, K.ink), body = new T.CapsuleGeometry(.3, .52, 6, 14);
  [-3.75, -2.35, 2.35, 3.75].forEach((x, i) => { chair(b, x, -.65, K.mid); b.add(BALL, [x, 2.26, -.1], [0, 0, 0], [.27, .31, .27], K.mid).add(body, [x, 1.5, -.1], [0, 0, 0], [1.15, 1, .8], i % 2 ? G1 : K.ink); b.box(x, 1.12, .95, .6, .03, .78, K.paper).box(x + .42, 1.16, .9, .05, .05, .6, K.ink, [0, .3, 0]); });
  const e = new Build(); chair(e, 0, -.65, K.lime); g.seat = e.mesh(); g.add(g.seat);
  let n = 1; b.box(0, 5.05, -3.7, 4.5, 2.7, .16, K.ink); const s = label(1040, 610, "#ffffff", C.ink, (x, en) => { x.fillStyle = C.ink; x.fillRect(0, 0, 1040, 176); x.fillStyle = C.lime; x.direction = en ? "ltr" : "rtl"; x.font = "900 94px Cairo"; x.fillText(en ? "Prof. Mona Samir" : "أ.د. منى سمير", 520, 94); x.fillStyle = n ? "#fff" : C.lime; x.fillRect(0, 176, 1040, 434); x.fillStyle = C.ink; x.font = "900 128px Cairo"; if (n) { x.fillText(en ? "1 place left" : "بقي مقعد واحد", 520, 330); } else x.fillText(en ? "Booked" : "تم الحجز", 520, 330); for (let i = 0; i < 5; i++) { x.fillStyle = i < 5 - n ? C.ink : "#c8f23a"; x.fillRect(150 + i * 152, 470, 132, 70); if (i >= 5 - n) { x.strokeStyle = C.ink; x.lineWidth = 9; x.strokeRect(154 + i * 152, 474, 124, 62); } } });
  const q = new Build(); pl(q, 0, 5.05, -3.6, 4.3, 2.52, FLAT); g.add(q.mesh(s)); g.left = v => { if (v !== n) { n = v; s.say(EN); } };
  g.add(b.mesh(), f.mesh(null, false)); return place(g, 600);
}

// سلم الساعات: كل درجة كتب عليها عدد الساعات، وآخرها منصة
export const STEP = i => [-4.2 + i * 1.72, .95 + i * .92, -i * .35];
export function hours() {
  const g = new T.Group(), b = new Build(), f = new Build(); f.box(4, 9, -9, 90, 50, .3, K.wall); b.add(new T.CircleGeometry(1, 64), [4.2, 8.2, -8.7], [0, 0, 0], [5.6, 5.6, 1], K.sun); for (let i = 1; i < 4; i++) f.add(new T.RingGeometry(1, 1.012, 72), [4.2, 8.2, -8.72], [0, 0, 0], [5.6 + i * 1.6, 5.6 + i * 1.6, 1], K.mid); b.box(4, -.1, 0, 90, .2, 20, K.floor);
  for (const s of [-1, 1]) for (let r = 0; r < 8; r++) { const x = 4 + s * 15; b.box(x, r * 2.1, -8, 12, .16, 1.2, K.trim); books(b, x - 5.9, x + 5.9, r * 2.1 + .08, -8.1, 1.8, .9, .06); }
  g.on = []; for (let i = 0; i < 6; i++) { const [x, y, z] = STEP(i), h = .46, n = Math.round(y / h); for (let q = 0; q < n; q++) { const t = y / n; lying(b, x + (q === n - 1 ? 0 : R(-.1, .1)), q * t, z, i === 5 ? 2.5 : 1.62, t * .97, 1.5, q === n - 1 ? K.ink : [K.mid, K.trim, K.win, K.wall2][(q + i) % 4]); }
    const t = label(300, 150, C.lime, C.ink, x2 => { x2.direction = "ltr"; x2.font = "900 128px Cairo"; x2.fillText((i + 1) * 4, 150, 84); }), m = new T.Group(), p = new Build(), c = new Build(); c.box(0, 0, 0, 1.02, .56, .08, K.ink); pl(p, 0, 0, .05, .92, .46, FLAT); m.add(c.mesh(), p.mesh(t)); m.position.set(x, y - .52, z + .86); g.add(m); g.on.push(m); }
  g.light = k => g.on.forEach((m, i) => { const u = cl((k - i) * 3); m.visible = u > 0; m.scale.setScalar(u < 1 ? .4 + u * .8 : 1); });
  g.add(b.mesh(), f.mesh(null, false)); return place(g, 900);
}

// قبعات التخرج: أشعة مانجا وقبعات وشهادات تتطاير حول منصة حاضر
export function caps() {
  const g = new T.Group(), f = new Build(), b = new Build(); pl(f, 0, 0, -9, 120, 80, { ...K.limeW, id: 0 });
  for (let i = 0; i < 52; i++) { const a = i / 52 * 6.283 + R(-.03, .03), r0 = R(4.5, 7), w = R(.12, .5), s = new T.Shape(); s.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); s.lineTo(Math.cos(a - w * .06) * 50, Math.sin(a - w * .06) * 50); s.lineTo(Math.cos(a + w * .06) * 50, Math.sin(a + w * .06) * 50); f.add(new T.ExtrudeGeometry(s, { depth: .01, bevelEnabled: false }), [0, 0, -8.8], [0, 0, 0], [1, 1, 1], { ...FLAT, id: 0 }); }
  // منصة من كتابين
  lying(b, 0, -2.26, 0, 4.6, .42, 2.6, K.ink); lying(b, .12, -2.7, 0, 5.2, .44, 2.8, K.mid, .05); lying(b, -.1, -3.2, 0, 5.8, .5, 3, K.trim, -.04); b.box(0, -8, 0, 5.4, 9.6, 2.8, K.wall2); g.add(b.mesh()); g.add(f.mesh(null, false));
  g.fly = loose(22, i => { const c = new Build(); if (i % 4 === 3) { c.add(CYL, [0, 0, 0], [0, 0, Math.PI / 2], [.17, 1.25, .17], K.paper).add(CYL, [0, 0, 0], [0, 0, Math.PI / 2], [.2, .16, .2], K.lime); } else { c.box(0, .22, 0, 1.5, .09, 1.5, K.ink, [0, Math.PI / 4, 0]).add(CYL, [0, -.06, 0], [0, 0, 0], [.46, .5, .46], G1).add(BALL, [0, .3, 0], [0, 0, 0], [.08, .06, .08], K.lime).box(.42, .28, .3, 1, .035, .05, K.lime, [0, -.62, 0]).box(.84, .02, .6, .07, .5, .07, K.lime).box(.84, -.28, .6, .15, .22, .15, K.lime); } const m = c.mesh(); m.k = [i / 22 * 6.283 + R(-.15, .15), R(0, 1), R(.5, 1.1), R(0, 6)]; g.add(m); return m; });
  g.tick = t => g.fly.forEach(m => { const [a, p, s, q] = m.k, u = (p + t * .13 * s) % 1, r = 2.6 + u * 8; m.position.set(Math.cos(a) * r, .6 + Math.sin(a) * r * 1.05, -4 + u * 2.6); m.rotation.set(.5 + Math.sin(t * s + q) * .6, q + t * s * .7, Math.cos(t * s * 1.3 + q) * .5); m.scale.setScalar(.4 + u * .75); });
  return place(g, 1200);
}

export function edge() {
  const g = new T.Group(), b = new Build(); pl(b, 0, 2, -5, 40, 20, { c: "#eceef1", d: "#eceef1", g: 1, id: 0 });
  for (let i = 0; i < 90; i++) { const x = R(-9, 9), y = R(-1, 6), l = R(.5, 2.2); b.box(x, y, -4.9, .022, l, .01, { c: "#cfd3da", d: "#cfd3da", g: 1, id: 0 }, [0, 0, -.7]); }
  b.add(new T.CircleGeometry(1, 48), [0, 1.2, -4.8], [0, 0, 0], [2.7, 2.7, 1], { ...K.limeW, id: 0 });
  g.add(b.mesh()); g.lid = new Build().box(0, -2, .75, 40, 4, 1.1, { c: C.paper, d: C.paper, g: 1 }).mesh(); g.lid.receiveShadow = false; g.add(g.lid);
  return place(g, 800);
}
