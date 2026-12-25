// حاضر المرسوم: رسمات أنمي حقيقية متتابعة على ورقة شفافة، تُعرض رسمة وراء رسمة كما يفعل رسامو الأنمي (12 رسمة في الثانية). لا مجسم له.
import { T, C, Build, PLANE, inkMat } from "./ink.js";
const S = { // w×h حجم الرسمة وu طول الوحدة بالبكسل، x إزاحة جسمه عن وسط الرسمة. تقصها frames/cuts.py، وhero وbrake من حكاية الطالب
  hero: { w: 301, h: 456, u: 184, x: -.014 }, brake: { w: 352, h: 390, u: 153, x: .216 }, jump: { w: 400, h: 712, u: 189, x: .06 }, desk: { w: 280, h: 431, u: 274, x: .09 }, cry: { w: 291, h: 240, u: 264, x: .11 },
  voice: { w: 442, h: 456, u: 260, x: .28 }, lens: { w: 593, h: 546, u: 264, x: 0 }, arms: { w: 848, h: 470, u: 200, x: 0 }, tea: { w: 330, h: 388, u: 254, x: .06 } };
const SHARED = { hero: 1, brake: 1 };   // رسمات حكاية الطالب نفسها
export class Drawn {
  async load() {
    this.root = new T.Group(); this.m = {};
    const pics = {}; for (const k in S) { pics[k] = new Image(); pics[k].src = `${SHARED[k] ? "../" : ""}v/${k}.webp`; }   // تُطلب كلها معًا
    for (const k in S) {
      const s = S[k], i = pics[k]; await i.decode(); const t = new T.Texture(i); t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true;
      s.c = Math.round(i.naturalWidth / s.w); s.r = Math.round(i.naturalHeight / s.h);
      const m = new Build().add(PLANE, [0, .5, 0], [0, 0, 0], [1, 1, 1], { c: "#fff", d: "#fff", g: 1, id: .5 }).mesh(); m.material = inkMat(t); m.castShadow = m.receiveShadow = false; m.scale.set(s.w / s.u, s.h / s.u, 1); m.position.x = s.x; m.visible = false; m.frustumCulled = false; this.m[k] = m; this.root.add(m);
    }
    this.sh = new Build().add(new T.CircleGeometry(1, 40), [0, .03, 0], [-Math.PI / 2, 0, 0], [.56, .24, 1], { c: "#8f95a1", d: "#8f95a1", g: 1, id: 0 }).mesh(null, false); return this;
  }
  // يضع الرسمة رقم n من اللقطة k، وظلها على الأرض عند الارتفاع g
  at(set, k, n, x, y, z, g = null, scale = 1) {
    this.root.visible = true; if (this.root.parent !== set) set.add(this.root, this.sh); for (const q in this.m) this.m[q].visible = q === k;
    const s = S[k]; n = Math.max(0, Math.floor(n)); const e = 1.2, W = s.c * s.w, Q = s.r * s.h; // هامش بكسل حتى لا تتسرب حافة الرسمة المجاورة
    this.m[k].material.uniforms.uCell.value.set((s.w - 2 * e) / W, (s.h - 2 * e) / Q, ((n % s.c) * s.w + e) / W, 1 - ((Math.floor(n / s.c) + 1) * s.h - e) / Q); this.root.position.set(x, y, z); this.root.scale.setScalar(scale);
    this.sh.visible = g !== null; if (g !== null) { this.sh.position.set(x, g, z); this.sh.scale.setScalar(scale * Math.max(.45, 1 - (y - g) * .28)); }
  }
  // مستطيل حاضر على الشاشة بالبكسل
  box(cam, w, h) { const p = this.root.position, g = this.root.parent.position, k = Object.keys(this.m).find(q => this.m[q].visible) || "hero", c = this.root.scale.x, H = S[k].h / S[k].u * c, W = S[k].w / S[k].u * c, a = new T.Vector3(p.x + g.x, p.y, p.z).project(cam), b = new T.Vector3(p.x + g.x, p.y + H, p.z).project(cam), hh = (b.y - a.y) / 2 * h, ww = hh * W / H, x = (a.x + b.x + 2) / 4 * w; return { left: x - ww / 2, top: (1 - b.y) / 2 * h, width: ww, height: hh }; }
  hide() { this.root.visible = this.sh.visible = false; }
  look(p, o) { this.root.rotation.y = Math.atan2(p.x - o.x - this.root.position.x, p.z - this.root.position.z); }
}
