// أسلوب الحبر: كل مجسم يُرسم مرتين في تمريرة واحدة (لون + اتجاه السطح)، ثم تُستخرج خطوط الحبر من الفرق بينهما.
import * as T from "three";
T.ColorManagement.enabled = false;

export const C = { ink: "#141519", coal: "#1b1d22", iron: "#33363e", ash: "#6d717b", fog: "#c6cad2", paper: "#ffffff", lime: "#c8f23a", moss: "#86a81a", deep: "#3d4d0c" };
const rgb = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; };

const vert = `
attribute vec3 aLit; attribute vec3 aDark; attribute vec2 aFx;
varying vec3 vLit, vDark, vN, vW, vV; varying vec2 vFx, vUv2; varying float vZ; uniform vec4 uCell;
#include <common>
#include <shadowmap_pars_vertex>
void main(){
  vLit=aLit; vDark=aDark; vFx=aFx; vUv2=uv*uCell.xy+uCell.zw;
  #include <beginnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
  vN=normalize(transformedNormal); vW=(modelMatrix*vec4(transformed,1.)).xyz; vZ=-mvPosition.z; vV=mvPosition.xyz;
}`;
const frag = `
layout(location=0) out vec4 oCol; layout(location=1) out vec4 oNrm;
varying vec3 vLit, vDark, vN, vW, vV; varying vec2 vFx, vUv2; varying float vZ;
uniform vec3 uFog; uniform vec2 uFogR; uniform vec3 uTint; uniform float uHatch;
#ifdef HAS_MAP
uniform sampler2D map;
#endif
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main(){
  vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n;
  if(vZ<14. && abs(dot(n,normalize(vV)))<.015) discard; // سطح نراه من حافته تمامًا: عمقه غير دقيق فيترك نقاطًا مرتعشة فوق ما أمامه
  vec3 lit=vLit, dark=vDark;
  #ifdef HAS_MAP
    vec4 tx=texture2D(map,vUv2); if(tx.a<.5) discard; lit*=tx.rgb; dark*=tx.rgb;
  #endif
  float d=dot(n,directionalLights[0].direction), s=getShadowMask();
  float l=min(smoothstep(-.02,.02,d-.08), smoothstep(.35,.65,s));
  vec3 c=mix(dark,lit,l);
  // تهشير بالحبر عند حد الظل، كثافته ثابتة مهما بعد المجسم
  float f=exp2(floor(log2(46./max(vZ,.5)))), h=abs(fract((vW.x*.6+vW.y+vW.z*.6)*f)-.5)*2.;
  float band=(1.-smoothstep(.1,.46,d))*l*step(.5,s);
  c=mix(c,dark,band*smoothstep(.34,.22,h)*uHatch);
  c=mix(c,lit,vFx.x);                       // الأسطح المضيئة لا تتظلل
  c=mix(c,uFog,(1.-vFx.x*.6)*smoothstep(uFogR.x,uFogR.y,vZ));
  oCol=vec4(c*uTint,1.); oNrm=vec4(n*.5+.5,vFx.y);
}`;

const shared = { uFog: { value: new T.Color(C.ink) }, uFogR: { value: new T.Vector2(900, 1000) }, uTint: { value: new T.Color("#fff") }, uHatch: { value: 1 } };
export const look = shared;
export function inkMat(map) {
  const m = new T.ShaderMaterial({ glslVersion: T.GLSL3, lights: true, vertexShader: vert, fragmentShader: frag, side: T.DoubleSide, defines: map ? { HAS_MAP: 1 } : {}, uniforms: T.UniformsUtils.clone(T.UniformsLib.lights) });
  Object.assign(m.uniforms, shared); m.uniforms.uCell = { value: new T.Vector4(1, 1, 0, 0) }; if (map) m.uniforms.map = { value: map };
  return m;
}
const base = inkMat();

let ids = 1;
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
// يجمع أشكالًا كثيرة في مجسم واحد حتى يبقى الرسم سريعًا على الهاتف
export class Build {
  constructor() { this.p = []; this.n = []; this.u = []; this.a = []; this.b = []; this.f = []; this.i = []; }
  add(g, pos = [0, 0, 0], rot = [0, 0, 0], scl = [1, 1, 1], st = {}) {
    const lit = rgb(st.c || C.paper), dark = rgb(st.d || C.ash), id = st.id ?? ((ids = (ids * 73 + 41) % 251), (ids + 2) / 255);
    M.compose(new T.Vector3(...pos), Q.setFromEuler(E.set(...rot)), new T.Vector3(...scl));
    const q = g.clone().applyMatrix4(M), o = this.p.length / 3, P = q.attributes.position, N = q.attributes.normal, U = q.attributes.uv;
    for (let k = 0; k < P.count; k++) {
      this.p.push(P.getX(k), P.getY(k), P.getZ(k)); this.n.push(N.getX(k), N.getY(k), N.getZ(k)); this.u.push(U ? U.getX(k) : 0, U ? U.getY(k) : 0);
      this.a.push(...lit); this.b.push(...dark); this.f.push(st.g || 0, id);
    }
    if (q.index) for (let k = 0; k < q.index.count; k++) this.i.push(o + q.index.getX(k)); else for (let k = 0; k < P.count; k++) this.i.push(o + k);
    return this;
  }
  box(x, y, z, w, h, d, st, rot) { return this.add(BOX, [x, y, z], rot, [w, h, d], st); }
  mesh(map, cast = true) {
    const g = new T.BufferGeometry(), F = (n, a, s) => g.setAttribute(n, new T.Float32BufferAttribute(a, s));
    F("position", this.p, 3); F("normal", this.n, 3); F("uv", this.u, 2); F("aLit", this.a, 3); F("aDark", this.b, 3); F("aFx", this.f, 2); g.setIndex(this.i);
    const m = new T.Mesh(g, map ? inkMat(map) : base); m.castShadow = cast; m.receiveShadow = true; return m;
  }
}
export const BOX = new T.BoxGeometry(1, 1, 1), PLANE = new T.PlaneGeometry(1, 1), BALL = new T.SphereGeometry(1, 40, 28), CYL = new T.CylinderGeometry(1, 1, 1, 28), CONE = new T.ConeGeometry(1, 1, 24);

export function canvasTex(w, h, draw) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
}

// ---- الكادر: يعرض المشهد داخل مضلع أو دائرة ومعه الإطار وخطوط الحبر
const POLY = 8;
export class Stage {
  constructor(canvas) {
    const r = this.r = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    r.outputColorSpace = T.LinearSRGBColorSpace; r.autoClear = false; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(40, 1, .1, 400);
    const l = this.light = new T.DirectionalLight("#fff", 1); l.castShadow = true; l.shadow.mapSize.set(1536, 1536); l.shadow.bias = -.0006; l.shadow.normalBias = .03; this.scene.add(l, l.target);
    this.rt = new T.WebGLRenderTarget(4, 4, { count: 2, samples: 4, depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType) });
    const v = `varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }`;
    this.post = new T.ShaderMaterial({
      depthTest: false, depthWrite: false, transparent: true, vertexShader: v,
      uniforms: { tC: { value: this.rt.textures[0] }, tN: { value: this.rt.textures[1] }, tD: { value: this.rt.depthTexture }, uK: { value: new T.Vector2() }, uTx: { value: new T.Vector2() }, uSize: { value: new T.Vector2() }, uW: { value: 1 }, uIris: { value: 9 }, uB: { value: 0 }, uR: { value: 0 }, uP: { value: Array.from({ length: POLY }, () => new T.Vector2()) }, uInk: { value: new T.Color(C.ink) }, uFrame: { value: new T.Color(C.ink) } },
      fragmentShader: `
varying vec2 v; uniform sampler2D tC,tN,tD; uniform vec2 uK,uTx,uSize,uP[${POLY}]; uniform float uW,uIris,uB,uR; uniform vec3 uInk,uFrame;
float hs(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);} 
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
float dz(vec2 u){return 1.-texture2D(tD,u).x;}
void main(){
  vec2 px=v*uSize; float ac=0.,mx=-1e5;
  for(int i=0;i<${POLY};i++){vec2 a=uP[i]*uSize,b=uP[(i+1)%${POLY}]*uSize,e=b-a;float L=length(e);if(L<.5)continue;float q=dot(px-a,vec2(e.y,-e.x)/L)+uR;mx=max(mx,q);q=max(q,0.);ac+=q*q;}
  float sd=(ac>0.?sqrt(ac):mx)-uR;
  float ci=length(px-uSize*vec2(.5,.62))-uIris*length(uSize); sd=max(sd,ci);
  float al=clamp(.5-sd,0.,1.); if(al<=0.) discard;
  vec2 w=vec2(ns(px/(uW*17.)),ns(px/(uW*17.)+7.))-.5; vec2 u=(v*uK)+w*uTx*uW*1.1, m=uK-uTx;
  vec2 o=uTx*uW*.62; vec4 n0=texture2D(tN,min(u,m)); float d0=dz(min(u,m)), en=0., ed=0., ei=0.;
  for(int k=0;k<4;k++){ float a=float(k)*.7854; vec2 q=vec2(cos(a),sin(a))*o; vec2 A=clamp(u+q,uTx,m),B=clamp(u-q,uTx,m);
    vec4 na=texture2D(tN,A),nb=texture2D(tN,B); float da=dz(A),db=dz(B);
    en=max(en,length(na.xyz-nb.xyz)); ei=max(ei,step(.004,abs(na.w-nb.w))); ed=max(ed,abs(da+db-2.*d0)/max(max(d0,max(da,db)),1e-6)); }
  float far=smoothstep(.0022,.0125,d0);
  float e=max(max(smoothstep(.22,.5,en)*far,smoothstep(.04,.12,ed)*mix(.55,1.,far)),ei*mix(.35,1.,far));
  vec3 c=texture2D(tC,min(v*uK,m)).rgb;
  c=mix(c,uInk,e*.96);
  c+=(hs(floor(px/uW))-.5)*.035;                // حبيبات الورق
  float b=smoothstep(-uB-.7,-uB+.7,sd)*step(.01,uB); c=mix(c,uFrame,b);
  gl_FragColor=vec4(c,al);
}` });
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.post); this.quad.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(this.quad); this.qc = new T.Camera();
  }
  size(w, h, dpr) { this.w = w; this.h = h; this.d = dpr; this.r.setPixelRatio(1); this.r.setSize(Math.round(w * dpr), Math.round(h * dpr), false); this.W = Math.round(w * dpr); this.H = Math.round(h * dpr); this.rt.setSize(this.W, this.H); }
  clear(c) { this.r.setRenderTarget(null); this.r.setViewport(0, 0, this.W, this.H); this.r.setScissorTest(false); this.r.setClearColor(c, 1); this.r.clear(); }
  // f: {x,y,w,h بالبكسل من أعلى اليسار, poly, border, iris, line}
  draw(f, view) {
    const { r, d, cam, light } = this, w = Math.max(2, Math.round(f.w * d)), h = Math.max(2, Math.round(f.h * d));
    const k = Math.min(1, this.W / w, this.H / h), rw = Math.round(w * k), rh = Math.round(h * k), as = w / h, t = Math.tan(view.fov * Math.PI / 360);
    cam.fov = Math.atan(Math.max(t, t * .75 / as)) * 360 / Math.PI; cam.aspect = as; cam.near = view.near || .15; cam.far = view.far || 400; cam.position.copy(view.pos); cam.up.set(Math.sin(view.roll || 0), Math.cos(view.roll || 0), 0); cam.lookAt(view.look); cam.updateProjectionMatrix();
    const key = view.sun && [view.set, ...view.sun.toArray().map(n => n.toFixed(2)), ...(view.focus || view.look).toArray().map(n => Math.round(n / 3)), view.live ? performance.now() : 0].join(); if (view.sun && key !== this.key) { this.key = key; const s = view.span || 20, c = new T.Vector3().copy(view.focus || view.look); c.set(...c.toArray().map(n => Math.round(n / 3) * 3)); light.target.position.copy(c); light.position.copy(c).addScaledVector(view.sun, s * 2); const q = light.shadow.camera; q.left = q.bottom = -s; q.right = q.top = s; q.near = .5; q.far = s * 4.5; q.updateProjectionMatrix(); r.shadowMap.needsUpdate = true; }
    this.rt.viewport.set(0, 0, rw, rh); this.rt.scissor.set(0, 0, rw, rh); this.rt.scissorTest = true;
    r.setRenderTarget(this.rt); r.setClearColor(view.bg || "#d9dde4", 1); r.clear(); r.render(this.scene, cam);
    const u = this.post.uniforms; u.uK.value.set(rw / this.W, rh / this.H); u.uTx.value.set(1 / this.W, 1 / this.H); u.uSize.value.set(w, h); u.uW.value = Math.max(1, (f.line || 1.7) * d); u.uIris.value = f.iris ?? 9; u.uB.value = (f.border || 0) * d; u.uR.value = (f.round || 0) * d + .01;
    const P = f.poly || [[0, 0], [1, 0], [1, 1], [0, 1]]; for (let i = 0; i < POLY; i++) u.uP.value[i].set(...(P[i] || P[P.length - 1]));
    r.setRenderTarget(null); r.setScissorTest(false); r.setViewport(Math.round(f.x * d), this.H - Math.round(f.y * d) - h, w, h); r.render(this.qs, this.qc);
  }
}
export { T };
