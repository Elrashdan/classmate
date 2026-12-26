// ممر الانتقال (hx/leap.js) مرسومًا في لوحة واحدة صغيرة بدل عشرات الطبقات، فلا تنفد ذاكرة الرسم في الموبايل وتختفي منه أجزاء.
// يعمل داخل Worker، فيظل حاضر يجري والصفحة التالية تُبنى. وحيث لا يتاح ذلك تستعمله الصفحة نفسها بالدالة ذاتها.
(function (G) {
  "use strict";
  const N = 13, FW = 224, STEP = 42, LOOP = 3200, P = 640;
  // o: {W, H, w, h, r: كثافة الرسم, still, c: {bg, ink, soft, lime, tint}}
  function start(cv, o, raf) {
    const { W, H, w, h, r, c } = o, g = cv.getContext("2d", { alpha: false }), ox = W / 2, oy = H * .44, x0 = -w / 2, x1 = w / 2, y0 = H * .05 - oy, y1 = H * .89 - oy, fh = y1 - y0;
    let pic = null, t0 = 0, on = true, n = 0;
    cv.width = Math.round(W * r); cv.height = Math.round(H * r); g.lineJoin = "miter"; g.imageSmoothingQuality = "medium";
    g.fillStyle = c.bg; g.fillRect(0, 0, 1, 1); const [R, A, B] = g.getImageData(0, 0, 1, 1).data, fog = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    fog.addColorStop(0, `rgb(${R},${A},${B})`); fog.addColorStop(.38, `rgb(${R},${A},${B})`); fog.addColorStop(1, `rgba(${R},${A},${B},0)`);
    const at = (x, y, z) => { const s = P / (P - z); return [ox + x * s, oy + y * s]; };
    const poly = (p, fill, line) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (line) { g.lineWidth = line; g.strokeStyle = c.ink; g.stroke(); } };
    // إطار في عمق z: خطه إلى الداخل
    const ring = (z, k, inset, color) => { const s = P / (P - z), b = k * s, i = (inset + k / 2) * s, [ax, ay] = at(x0, y0, z), [bx, by] = at(x1, y1, z); g.lineWidth = b; g.strokeStyle = color; g.strokeRect(ax + i, ay + i, bx - ax - 2 * i, by - ay - 2 * i); };
    const near = z => Math.min(z, 600), edge = z => Math.max(1.2, 5 * P / (P - z));
    function draw(ms) {
      g.setTransform(r, 0, 0, r, 0, 0); g.fillStyle = c.bg; g.fillRect(0, 0, W, H);
      const K = 9, e = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => [ox + x * K, oy + y * K]), m = [ox, oy];
      poly([m, e[3], e[2]], c.soft); poly([m, e[0], e[1]], c.tint); g.lineWidth = 2.5; g.strokeStyle = c.ink; g.beginPath(); for (const q of e) { g.moveTo(ox, oy); g.lineTo(q[0], q[1]); } g.stroke();
      const L = []; for (let i = 0; i < 8; i++) L.push([o.still ? 400 - i * 520 : 620 - ((ms / LOOP + i / 8) % 1) * 5220, i]);
      for (const [z, i] of L.sort((a, b) => a[0] - b[0])) {
        if (i % 2) { const f = z - 300, a = y0 + fh * .22, b = a + fh * .34, l = edge(z - 150), zn = near(z - 14); if (f < 560) for (const x of [x0, x1]) poly([at(x, a, zn), at(x, a, f), at(x, b, f), at(x, b, zn)], c.soft, l); if (z - 170 < 560) poly([at(-w * .18, y0, zn), at(w * .18, y0, zn), at(w * .18, y0, z - 170), at(-w * .18, y0, z - 170)], c.lime, l); if (z < 600) ring(z, 7, 0, c.ink); }
        else if (z < 600) { ring(z, 6, 16, c.lime); ring(z, 16, 0, c.ink); }
      }
      g.save(); g.translate(ox, oy); g.scale(w * .24, H * .22); g.fillStyle = fog; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
      if (pic) { g.fillStyle = "rgba(20,21,25,.2)"; g.beginPath(); g.ellipse(ox, H * .885 - H * .017, H * .13, H * .017, 0, 0, 7); g.fill(); const i = o.still ? 4 : Math.floor(ms / STEP) % N, pw = h * FW / 427; g.drawImage(pic, i * FW, 0, FW, 427, ox - pw / 2, H * .87 - h, pw, h); }
      n++;
    }
    const tick = t => { if (!on) return; if (!t0) t0 = t; draw(t - t0); if (!o.still) raf(tick); };
    draw(0); if (!o.still) raf(tick);
    return { hader(p) { pic = p; if (o.still) draw(0); }, stop() { on = false; }, get n() { return n; }, get on() { return !!pic; } };
  }
  if (typeof document !== "undefined") { G.HXC = start; return; }
  let s = null, pic = null;
  G.onmessage = ({ data: d }) => {
    if (d.pic) fetch(d.pic).then(x => x.blob()).then(b => createImageBitmap(b)).then(p => { pic = p; if (s) s.hader(p); G.postMessage("ok"); }, () => G.postMessage("no"));
    if (d.cv) { s = start(d.cv, d.o, f => G.requestAnimationFrame(f)); if (pic) s.hader(pic); }
    if (d.ask) G.postMessage({ n: s ? s.n : 0, hader: !!s && s.on });
  };
})(self);
