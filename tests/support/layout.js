// Finds what a person calls "messy": words outside their box, words that sit on each other, a label squeezed by the
// button beside it, a button whose label breaks into lines, a search field that ignores the room it has.
// Runs in the page. Returns short readable lines; an empty list means the screen is tidy at this width.
exports.check = ({ within, skip }) => {
  const out = new Set(), W = innerWidth, V = { checkVisibilityCSS: true, checkOpacity: true }, cs = getComputedStyle, eps = 1.5;
  const roots = [...document.querySelectorAll(within)].filter(r => r.checkVisibility(V)), top = [...document.querySelectorAll("dialog[open]")].pop();
  const vis = e => e.checkVisibility(V), nm = e => (typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : e.tagName.toLowerCase()), say = s => s.replace(/\s+/g, " ").trim().slice(0, 34);
  const ink = c => c && c !== "transparent" && !/rgba\([^)]*, 0\)$/.test(c), strip = e => { for (let q = e; q && q !== document.body; q = q.parentElement) if (/auto|scroll/.test(cs(q).overflowX) && q.scrollWidth > q.clientWidth + 1) return q; return null; };
  if (document.documentElement.scrollWidth > W + 1) out.add(`page scrolls sideways ${document.documentElement.scrollWidth - W}`);
  for (const M of roots) {
    if (top && !top.contains(M) && !M.contains(top)) continue;
    const texts = [], tw = document.createTreeWalker(M, 4);
    while (tw.nextNode()) { const n = tw.currentNode, p = n.parentElement; if (!n.data.trim() || !p || p.closest("svg,script,style,option,noscript,.nu-fab-l" + (skip ? "," + skip : "")) || !vis(p) || cs(p).clipPath !== "none" || cs(p).position === "absolute" && p.offsetWidth < 3) continue; const g = document.createRange(); g.selectNodeContents(n); const rs = [...g.getClientRects()].filter(r => r.width > 1 && r.height > 1); if (rs.length) texts.push({ n, p, rs, b: g.getBoundingClientRect() }); }
    for (const t of texts) {
      const s = strip(t.p);
      // 1. outside the box that carries it
      for (let q = t.p; q && q !== M.parentElement; q = q.parentElement) { const c = cs(q), r = q.getBoundingClientRect(); if (q === s) break; if (c.display === "inline" || c.display === "contents") continue;
        if (/hidden|clip/.test(c.overflowX) && c.textOverflow === "ellipsis" && q.scrollWidth > q.clientWidth + 1) { out.add(`ellipsis ${nm(q)} «${say(t.n.data)}»`); break; }
        const box = ink(c.backgroundColor) || parseFloat(c.borderInlineStartWidth) > 0 || /hidden|clip/.test(c.overflowX); if (!box) continue;
        if (t.b.left < r.left - eps || t.b.right > r.right + eps) { out.add(`text outside ${nm(q)} «${say(t.n.data)}»`); break; }
        if (r.height > 8 && (t.b.bottom > r.bottom + 3 || t.b.top < r.top - 3) && !/auto|scroll/.test(c.overflowY) && q.tagName !== "TR") { out.add(`text taller than ${nm(q)} «${say(t.n.data)}»`); break; }
        break; }
      if (!s && (t.b.left < -eps || t.b.right > W + eps)) out.add(`text off screen «${say(t.n.data)}»`);
      const lc = t.p.closest("*"), k = cs(lc); if (k.webkitLineClamp !== "none" && lc.scrollHeight > lc.clientHeight + 2) out.add(`clamped ${nm(lc)} «${say(t.n.data)}»`);
    }
    // 2. a button label on more than one line
    M.querySelectorAll("button,a[role=button],[role=tab],.nu-bdg").forEach(b => { if (!vis(b) || b.offsetHeight > 76 || (skip && b.closest(skip))) return; const l = texts.filter(t => b.contains(t.n)); if (!l.length || b.querySelector("small,b+*,p,div") || l.length > 3) return; for (const t of l) if (new Set(t.rs.map(r => Math.round(r.top / 4))).size > 1) { out.add(`label breaks ${nm(b)} «${say(t.n.data)}»`); } });
    // 3. words squeezed beside a control: three lines or more, or two short ones, while the row has a neighbour that takes the room
    M.querySelectorAll("*").forEach(row => { if (!vis(row) || (skip && row.closest(skip))) return; const c = cs(row); if (!/flex|grid/.test(c.display) || /column/.test(c.flexDirection) && /flex/.test(c.display)) return; const kids = [...row.children].filter(k => vis(k) && k.offsetWidth > 4), rw = row.clientWidth; if (kids.length < 2) return;
      for (const k of kids) { const r = k.getBoundingClientRect(), near = kids.filter(o => { if (o === k) return false; const q = o.getBoundingClientRect(); return q.top < r.bottom - 4 && q.bottom > r.top + 4; }), ctl = near.filter(o => o.matches("button,.nu-b,input,label") || o.querySelector("button,.nu-b,input")); if (!ctl.length || k.matches("button,.nu-b,input") || k.querySelector("button,input,table")) continue;
        for (const t of texts) { if (!k.contains(t.n)) continue; const lines = new Set(t.rs.map(x => Math.round(x.top / 6))).size; if (lines >= 3 && r.width < rw * .7 || lines === 2 && r.width < rw * .5 && r.width < 170) { out.add(`squeezed ${lines} lines in ${Math.round(r.width)}/${rw} ${nm(row)} «${say(t.n.data)}»`); break; } } } });
    // 4. a search field that leaves room beside it, or that has too little
    M.querySelectorAll("input[type=search],.hxc-q input,.hxs-q input").forEach(i => { if (!vis(i)) return; const box = i.closest("label,.hxc-q,.nu-q") || i, r = box.getBoundingClientRect(), row = box.parentElement, R = row.getBoundingClientRect(), pad = parseFloat(cs(row).paddingLeft) + parseFloat(cs(row).paddingRight); if (strip(row)) return; const same = [...row.children].filter(o => o !== box && vis(o)).map(o => o.getBoundingClientRect()).filter(q => q.top < r.bottom - 4 && q.bottom > r.top + 4), used = same.reduce((a, q) => a + q.width + 12, 0) + r.width; const free = R.width - pad - used; if (free > 60 && r.width < 720) out.add(`search leaves ${Math.round(free)} free, is ${Math.round(r.width)}`);
      const m = document.createElement("canvas").getContext("2d"), f = cs(i); m.font = `${f.fontWeight} ${f.fontSize} ${f.fontFamily}`; const need = m.measureText(i.placeholder).width, room = i.clientWidth - parseFloat(f.paddingLeft) - parseFloat(f.paddingRight); if (i.placeholder && !i.value && need > room + 2) out.add(`search hint cut: needs ${Math.round(need)} has ${Math.round(room)}`); });
    // 5. words on words
    const flat = texts.filter(t => !strip(t.p)).flatMap(t => t.rs.map(r => ({ t, r })));
    for (let i = 0; i < flat.length && i < 700; i++) for (let j = i + 1; j < flat.length && j < 700; j++) { const a = flat[i], b = flat[j]; if (a.t.p === b.t.p) continue; const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top); if (w > 3 && h > Math.min(a.r.height, b.r.height) * .45) { const fx = e => { for (let q = e; q && q !== document.body; q = q.parentElement) if (/fixed|sticky|absolute/.test(cs(q).position)) return q; return null; }; if (fx(a.t.p) !== fx(b.t.p)) continue; out.add(`words overlap «${say(a.t.n.data)}» / «${say(b.t.n.data)}»`); } }
    // 6. unexplained empty room: a page column much narrower than its space, or a card far shorter than its neighbour
    M.querySelectorAll("*").forEach(g => { if (!vis(g) || (skip && g.closest(skip))) return; const c = cs(g); if (!/grid|flex/.test(c.display) || g.clientWidth < 560 || /column/.test(c.flexDirection) && /flex/.test(c.display)) return; const ks = [...g.children].filter(vis).map(k => k.getBoundingClientRect()).filter(r => r.width > 120 && r.height > 60); if (ks.length < 2) return; const lo = Math.min(...ks.map(r => r.left)), hi = Math.max(...ks.map(r => r.right)), G = g.getBoundingClientRect(), free = G.width - (hi - lo) - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight); if (free > 200) out.add(`empty ${Math.round(free)} of ${Math.round(G.width)} beside ${nm(g)}`); });
  }
  return [...out];
};
