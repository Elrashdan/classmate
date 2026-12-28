/* حاضرو: أدوات التصميم الجديد (b231). كل الشاشات الجديدة تُرسم داخل .screen وتستعمل HDS. */
(function () {
  "use strict";
  /* b309: لو ملف تنسيق وصل ناقص أو اتقطع (حصل على موبايل: نص hd.css بس اللي اتطبق)، علامة نهايته بتبقى ناقصة،
     فنحمّله تاني مرة واحدة برابط جديد يتخطى أي نسخة ناقصة محفوظة في المتصفح أو في الشبكة */
  (function cssGuard() {
    try {
      const cs = getComputedStyle(document.documentElement);
      [["hd.css", "--hd-end-1"], ["hd-2.css", "--hd-end-2"]].forEach(([f, v]) => {
        if (cs.getPropertyValue(v).trim()) return;
        const l = document.querySelector('link[rel="stylesheet"][href^="' + f + '"]');
        if (!l || l.dataset.retry) return;
        const n = l.cloneNode(); n.dataset.retry = "1";
        n.href = l.getAttribute("href") + (l.getAttribute("href").includes("?") ? "&" : "?") + "r=" + Date.now();
        n.onload = () => l.remove(); l.after(n);
      });
    } catch (e) {}
  })();
  const CM = window.CM || {}, D = document, esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const st = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, del: k => { try { localStorage.removeItem(k); } catch (e) {} } };
  const P = 
{
home:'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
absent:'M8 3v3M16 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM9.5 12.5l5 5M14.5 12.5l-5 5',
scan:'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 8h3v3H8zM13 13h3v3h-3zM13 8h3M8 16h3',
task:'M9 4h6M9 4a2 2 0 0 0-2 2H6a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-1a2 2 0 0 0-2-2M9 13l2 2 4-4',
grade:'M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z',
cal:'M8 3v3M16 3v3M4 8h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM8 12h2M14 12h2M8 16h2',
bell:'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0',
search:'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14zM20 20l-4-4',
book:'M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h10',
live:'M12 12m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14',
shield:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
users:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7M18 14a6 6 0 0 1 4 7',
chart:'M4 20V10M10 20V4M16 20v-7M22 20H2',
log:'M12 8v4l3 2M12 3a9 9 0 1 1-9 9',
gear:'M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-2.7-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.6 1.6 0 0 0 3.1 15H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.1-2.7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.6 1.6 0 0 0 9.7 4.4V4a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z',
chev:'M15 6l-6 6 6 6',
chevd:'M6 9l6 6 6-6',
plus:'M12 5v14M5 12h14',
x:'M6 6l12 12M18 6 6 18',
check:'M5 12.5l4.5 4.5L19 7.5',
filter:'M4 5h16l-6 8v6l-4-2v-4z',asc:'M12 19V5M6 11l6-6 6 6',desc:'M12 5v14M6 13l6 6 6-6',
more:'M5 12h.01M12 12h.01M19 12h.01',
clock:'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM12 7v5l3 2',
pin:'M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11zM12 8a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
upload:'M12 15V4M7 9l5-5 5 5M5 15v4a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4',
download:'M12 4v11M7 10l5 5 5-5M5 19h14',
file:'M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7zM14 3v4h4M9 13h6M9 17h4',
mic:'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
finger:'M7 11a5 5 0 0 1 10 0v2M12 11v4c0 2-1 4-2 5M9 14c0 2-.5 3.5-1.5 5M15 13v2c0 2-.4 3.6-1 5M4.5 8.5A8.5 8.5 0 0 1 19.5 8.5M17.5 17.5c.3-1 .5-2.2.5-3.5',
lock:'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
moon:'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z',
sun:'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
copy:'M9 9h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1zM5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1',
globe:'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM3 12h18M12 3c2.5 2.5 3.5 5.5 3.5 9S14.5 18.5 12 21c-2.5-2.5-3.5-5.5-3.5-9S9.5 5.5 12 3z',
help:'M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zM9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01',
key:'M14 10a4 4 0 1 0-3.2 3.9L13 16h2v2h2v2h3v-3l-5.1-5.1A4 4 0 0 0 14 10zM9.5 9.5h.01',
out:'M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 8l-4 4 4 4M6 12h10',
play:'M7 5l12 7-12 7z',
stop:'M7 7h10v10H7z',
qr:'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 18h2M18 18h2v2',
phone:'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2',
spark:'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18',
edit:'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',trash:'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
eye:'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
warn:'M12 4 2.5 20h19zM12 10v4M12 17h.01',
send:'M4 12 20 4l-6 16-3-7z',
undo:'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
proj:'M3 5h18v11H3zM8 20h8M12 16v4',
group:'M4 6h16M4 12h16M4 18h10',
sort:'M7 4v16M4 7l3-3 3 3M17 20V4M14 17l3 3 3-3',
star:'M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z',
inbox:'M3 13h5l1.5 3h5L16 13h5M5 5h14l2 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6z',
link:'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
wifi:'M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0M12 19.5h.01M3 3l18 18',
grid:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
list:'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
layers:'M12 3 2 8l10 5 10-5zM2 13l10 5 10-5',
hash:'M5 9h14M5 15h14M10 4 8 20M16 4l-2 16'
};;
  P.asc = "M12 19V5M6 11l6-6 6 6"; P.desc = "M12 5v14M6 13l6 6 6-6";
  P.refresh = "M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"; P.cam = "M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM12 10a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z";
  P.side = "M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM15 4v16M10 9.5 7.5 12l2.5 2.5";
  P.home2 = P.home; P.msg = "M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1z"; P.google = "M20 12.2c0-.6-.1-1.2-.2-1.7H12v3.3h4.5a3.9 3.9 0 0 1-1.7 2.5v2.1h2.7c1.6-1.5 2.5-3.6 2.5-6.2zM12 20c2.3 0 4.2-.8 5.5-2.1l-2.7-2.1c-.7.5-1.7.8-2.8.8-2.2 0-4-1.5-4.7-3.4H4.6v2.1A8 8 0 0 0 12 20zM7.3 13.2a4.8 4.8 0 0 1 0-3V8H4.6a8 8 0 0 0 0 7.2zM12 7.4c1.2 0 2.3.4 3.2 1.2l2.4-2.4A8 8 0 0 0 4.6 8l2.7 2.1C8 8.9 9.8 7.4 12 7.4z";
  const I = (n, c) => `<svg class="${c || ""}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n] || ""}"/></svg>`;
  // الشكل الجديد: وضعية الكلام هي صورة صاحب التصميم، ينظر ويشير إلى اليمين، فمكانها دائمًا يسار الكلام
  const R = (pose, cls, anim) => NU && (pose === "point" || cls === "hc-rb") ? `<img class="${cls} hd-talk" src="hx/hader-talk.webp" width="430" height="673" alt="">` : `<img class="${cls == null ? "rb" : cls}" src="art/h-${pose}${anim ? "" : ".still"}.webp" alt="" ${anim ? "" : 'loading="lazy"'}>`;
  // حركات حاضر في الرسائل (art/h-<name>.webp): تتحرك ما لم تُوقف الحركة، وإلا فصورتها الثابتة
  const M = (name, cls) => R(name, cls, !(NU && HX.still && HX.still()));
  const ring = (v, s, w, col, lab) => { s = s || 54; w = w || 6; col = col || "var(--limeink)"; v = Math.max(0, Math.min(100, Number(v) || 0)); const r = (s - w) / 2, c = 2 * Math.PI * r, t = String(lab == null ? Math.round(v) + "%" : lab), fs = Math.round((s - 2 * w) * (t.length > 3 ? .29 : .36));
    return `<div class="ring ${s > 80 ? "big" : ""}" style="width:${s}px;height:${s}px;--rfs:${fs}px"><svg width="${s}" height="${s}" aria-hidden="true"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="var(--soft)" stroke-width="${w}"/><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${(c * v / 100).toFixed(2)} ${c.toFixed(2)}"/></svg><b class="num">${esc(t)}</b></div>`; };
  const spark = (a, col) => { if (!a || a.length < 2 || !a.some(v => v > 0)) return ""; col = col || "var(--limeink)"; const mx = Math.max(...a), W = 120, H = 30; const pts = a.map((v, i) => `${(i / (a.length - 1) * W).toFixed(1)},${(H - 3 - v / mx * (H - 7)).toFixed(1)}`).join(" "); return `<svg class="sp" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><line x1="0" y1="${H - 2}" x2="${W}" y2="${H - 2}" stroke="currentColor" stroke-opacity=".28" stroke-width="1" vector-effect="non-scaling-stroke"/><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`; };
  const LOGO = c => `<svg class="logo ${c || ""}" viewBox="14 22 160 160" aria-hidden="true"><g transform="translate(-14 -6)"><path d="M92 172V130L76 34" fill="none" stroke="currentColor" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><path d="M92 128Q92 98 121 98Q150 98 150 128V172" fill="none" stroke="currentColor" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><circle cx="122" cy="60" r="17" fill="var(--lime)"/></g></svg>`;
  const ini = n => { const p = String(n || "").trim().replace(/^(د\.|أ\.د\.|م\.)\s*/, "").split(/\s+/); return (p[0] || "؟").charAt(0); };
  const avc = n => { let h = 0; for (const ch of String(n || "")) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return ["", "c1", "c2", "c3", "c4", "c5"][h % 6]; };
  const attrs = a => a ? " " + a : "";
  const NU = !!(window.HX && HX.on);   // الشكل الجديد (hx/ui.js)
  /* ---------- الهيكل: شريط علوي، تنقّل، قائمة الحساب ---------- */
  // o.items: [{k,l,ic,ctr,n,x6,a}]  o.on  o.me:{name,sub,av}  o.help:{a}
  const nav = o => `<nav class="nav" aria-label="التنقل"><div class="brand"><span class="lg">${LOGO()}</span><span class="only-dk">حاضرو</span><button type="button" class="clp" data-mini title="تصغير القائمة" aria-label="تصغير القائمة" aria-expanded="true">${I("side")}</button></div>${o.items.map(it => `<a href="#" role="button" class="${it.k === o.on ? "on" : ""} ${it.ctr ? "ctr" : ""} ${it.x6 ? "x6" : ""}"${it.k === o.on ? ' aria-current="page"' : ""}${attrs(it.a)}>${I(it.ic)}<span>${esc(it.l)}</span>${it.n ? `<i class="n">${esc(it.n)}</i>` : ""}</a>`).join("")}${o.help ? `<div class="help">${R("point", "")}<b>هل تحتاج إلى مساعدة؟</b><p>اسألني عن أي شيء في حاضرو</p><button type="button"${attrs(o.help.a)}>اسأل مساعد حاضرو</button></div>` : ""}${o.me ? `<button type="button" class="me" data-open="acct" aria-haspopup="menu" aria-label="الحساب: ${esc(o.me.name)}"><span class="av s ${avc(o.me.name)}">${esc(ini(o.me.name))}</span><span class="only-dk">${esc(o.me.short || o.me.name)}<small>${esc(o.me.sub || "")}</small></span></button>` : ""}</nav>`;
  // o: {title, sub, back:{a}, actions, bell:{n,a}, me:{name}, search}
  const topbar = o => `<header class="top">${NU ? HX.home() : ""}${o.back ? `<button type="button" class="ib" aria-label="رجوع"${attrs(o.back.a)}>${I("chev", "flip")}</button>` : ""}<div class="ttl"><b>${o.title}</b>${o.sub ? `<small>${o.sub}</small>` : ""}</div>${o.search || ""}${o.actions || ""}${NU && o.hader ? `<button type="button" class="ib only-ph nu-th" aria-label="اسأل حاضر"${attrs(o.hader.a)}>${HX.face()}</button>` : ""}${o.bell ? `<button type="button" class="ib" aria-label="الإشعارات${o.bell.n ? " (" + o.bell.n + " غير مقروءة)" : ""}"${attrs(o.bell.a)}>${I("bell")}${o.bell.n ? `<span class="dot">${o.bell.n > 9 ? "9+" : o.bell.n}</span>` : ""}</button>` : ""}${o.me ? `<button type="button" class="av ${avc(o.me.name)}" aria-label="الحساب وملفي الشخصي" title="الحساب وملفي الشخصي" aria-haspopup="menu" data-open="acct"><span data-keep>${esc(ini(o.me.name))}</span></button>` : ""}</header>`;
  // o: {name, sub, items:[{ic,t,s,a,dng,hr}]}
  const acct = o => `<div class="pop" data-pop="acct" role="menu" aria-label="الحساب"><div class="who"><span class="av ${avc(o.name)}">${esc(ini(o.name))}</span><div><b>${esc(o.name)}</b><small>${esc(o.sub || "")}</small></div></div><hr>${o.more || ""}${o.items.map(it => it.hr ? "<hr>" : `<button type="button" role="menuitem" class="mi${it.dng ? " dng" : ""}"${attrs(it.a)}>${I(it.ic)}<span>${esc(it.t)}</span>${it.s ? `<small>${esc(it.s)}</small>` : ""}</button>`).join("")}</div>`;
  // شاشات الترحيب والدخول: الروبوت فوق، والورقة البيضاء تحت (WL في صفحة التصميم)
  const WLLOGO = `<div class="wel-logo"><span class="lg">${LOGO()}</span> حاضرو</div>`;
  const wl = o => `<div class="wl${o.cls ? " " + o.cls : ""}"><div class="wl-top${o.topc ? " " + o.topc : ""}">${o.top || ""}</div><div class="wl-hero">${o.bub ? `<div class="wl-bub">${o.bub}</div>` : ""}<div class="wl-bot"><span class="wl-halo"></span>${R(o.pose || "wave", "rb", o.anim)}</div>${o.chips || ""}</div><div class="wl-sheet"><div class="wl-in">${o.body}</div></div></div>`;
  const shell = o => `<div class="app ${o.bare ? "bare" : ""}">${o.bare ? "" : topbar(o.top || {})}${o.bare || !o.nav ? "" : nav(o.nav)}<main class="main" id="hdMain">${o.body}</main><div class="scrim" data-close></div>${o.acct ? acct(o.acct) : ""}${o.extra || ""}</div>`;
  const sheet = (k, body, o) => { o = o || {}; return `<div class="sht ${o.cls || ""}${o.on ? " on" : ""}" data-pop="${k}" role="dialog" aria-modal="true"${o.label ? ` aria-label="${esc(o.label)}"` : ""}><div class="grab"></div>${o.title ? `<div class="sh-h"><b>${o.title}</b><button type="button" class="ib" aria-label="إغلاق" data-close>${I("x")}</button></div>` : ""}${body}</div>`; };
  const empty = (t, pose, sub) => `<div class="empty">${R(pose || "think", "rb")}<b>${esc(t)}</b>${sub ? `<p>${sub}</p>` : ""}</div>`;
  const loading = t => `<div class="hd-load" role="status">${R("think", "rb", 1)}<span>${esc(t || "جارٍ التحميل…")}</span></div>`;

  /* ---------- المظهر: فاتح/داكن، اللون، الحركة، حجم الخط ---------- */
  const PALS = NU ? HX.ACCENTS : [["lime", "#c8f23a", "حاضرو"], ["mint", "#7ce0c3", "نعناعي"], ["sky", "#8fb6ff", "سماوي"], ["sun", "#ffd166", "شمسي"], ["rose", "#ff9eb5", "وردي"], ["violet", "#c3a6ff", "بنفسجي"], ["sand", "#e6c8a0", "رملي"], ["coal", "#121517", "فحمي"]];
  const FS = [.9, 1, 1.1, 1.2];
  const theme = () => { const t = st.get("cm_theme"); return t === "light" || t === "dark" ? t : "auto"; };
  const isDark = () => { const t = theme(); return t === "dark" || (t === "auto" && !!window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches); };
  const pal = () => NU ? HX.accent() : st.get("cm_hd_pal") || "lime";
  const fs = () => { const v = +(st.get("cm_hd_fs") || 1); return FS.indexOf(v) >= 0 ? v : 1; };
  const motionOff = () => st.get("cm_hd_motion") === "off";
  function look(el) {
    const list = el ? [el] : Array.from(D.querySelectorAll(".screen"));
    const dk = isDark();
    D.documentElement.classList.toggle("dk", dk);
    if (motionOff()) D.documentElement.dataset.motion = "off"; else if (NU && st.get("cm_hd_motion") === "on") D.documentElement.dataset.motion = "on";
    /* حجم الخط يكبّر النص وحده عبر --fs، أما المسافات والأزرار والشريط السفلي فتبقى بمقاسها */
    const z = +(fs() * (NU ? HX.tx || 1 : 1)).toFixed(3); if (NU) D.documentElement.style.setProperty("--tx", z);
    list.forEach(s => { s.classList.toggle("dark", dk); s.dataset.pal = pal(); s.style.zoom = ""; if (z === 1) s.style.removeProperty("--fs"); else s.style.setProperty("--fs", String(z)); });
    const mc = D.querySelector('meta[name="theme-color"]'); if (mc && D.body && D.body.classList.contains("hd")) mc.content = NU ? (dk ? "#090A0D" : "#16181D") : dk ? "#0b0d0e" : "#e9ece7";
  }
  function setTheme(t) { if (t === "auto") st.del("cm_theme"); else st.set("cm_theme", t); const r = D.documentElement; if (t === "auto") delete r.dataset.theme; else r.dataset.theme = t; look(); }
  function appearance() {
    const t = theme();
    const body = `<div class="ap">
      <small class="ap-k">الوضع</small>
      <div class="modes">${[["auto", "تلقائي", "a"], ["light", "فاتح", "l"], ["dark", "داكن", "d"]].map(([k, l, c]) => `<button type="button" class="${t === k ? "on" : ""}" data-hd-theme="${k}" aria-pressed="${t === k}"><span class="mp ${c}"><i></i><i></i><i></i></span>${l}</button>`).join("")}</div>
      <small class="ap-k">لون الواجهة</small>
      <div class="pal">${PALS.map(([k, c, l]) => `<button type="button" class="${pal() === k ? "on" : ""}" data-hd-pal="${k}" aria-pressed="${pal() === k}" aria-label="لون الواجهة: ${l}"><i style="background:${c};box-shadow:inset 0 0 0 1px rgba(127,127,127,.55)">${pal() === k ? "✓" : ""}</i>${l}</button>`).join("")}</div>
      <div class="card ap-row"><div class="t"><b>الحركة</b><small>حركة القوائم والصفحات وحاضر</small></div><button type="button" class="tg ${motionOff() ? "" : "on"}" data-hd-motion role="switch" aria-checked="${!motionOff()}" aria-label="الحركة"><i></i></button></div>
      <div class="card ap-row"><div class="t"><b>حجم الخط</b><small>${Math.round(fs() * 100)}%</small></div><div class="chips" dir="ltr"><button type="button" class="chip" data-hd-fs="-1" aria-label="تصغير الخط">A−</button><button type="button" class="chip" data-hd-fs="1" aria-label="تكبير الخط">A+</button></div></div>
    </div>`;
    return sheet("look", body, { title: "المظهر", label: "المظهر" });
  }

  /* ---------- التشغيل: فتح وإغلاق القوائم والنوافذ ---------- */
  const openK = new Set();
  function syncHidden(root) { (root || D).querySelectorAll(".pop[data-pop],.sht[data-pop]").forEach(p => { const on = p.classList.contains("on") || p.classList.contains("st"); p.toggleAttribute("inert", !on); p.setAttribute("aria-hidden", String(!on)); }); }
  function appOf(el) { return (el && el.closest && (el.closest(".app") || el.closest(".screen"))) || D.querySelector(".screen .app"); }
  function place(p, btn, app) {
    if (!btn || !app) return;
    if (p.dataset.pop === "acct") { ["top", "left", "right", "bottom"].forEach(k => p.style[k] = ""); p.style.insetInlineStart = p.style.insetInlineEnd = ""; p.classList.remove("fnav");
      if (btn.closest(".nav,.nu-nav") && app.offsetWidth >= 600) { const a = app.getBoundingClientRect(), r = btn.getBoundingClientRect(), nr = btn.closest(".nav,.nu-nav").getBoundingClientRect(), rtl = getComputedStyle(app).direction === "rtl";
        if (NU && app.offsetWidth >= 1024) { p.style.top = "auto"; p.style.bottom = a.bottom - r.top + 8 + "px"; p.style.left = r.left - a.left + "px"; p.style.right = a.right - r.right + "px"; return; }
        p.classList.add("fnav"); p.style.top = Math.max(12, Math.min(r.bottom - a.top - p.offsetHeight, app.offsetHeight - p.offsetHeight - 12)) + "px";
        p.style.insetInlineEnd = ""; p.style.insetInlineStart = ""; if (rtl) { p.style.left = "auto"; p.style.right = (a.right - nr.left + 10) + "px"; } else { p.style.right = "auto"; p.style.left = (nr.right - a.left + 10) + "px"; } }
      return; }
    if (!(p.classList.contains("lecp") || (p.classList.contains("xf") && app.offsetWidth >= 600 && btn.classList.contains("xh")))) return;
    const a = app.getBoundingClientRect(), r = btn.getBoundingClientRect();
    let x = r.left - a.left + r.width / 2 - p.offsetWidth / 2; x = Math.max(12, Math.min(app.offsetWidth - p.offsetWidth - 12, x));
    p.style.insetInlineStart = ""; p.style.insetInlineEnd = ""; p.style.top = Math.min(r.bottom - a.top + 6, app.offsetHeight - p.offsetHeight - 12) + "px"; p.style.left = x + "px"; p.style.right = "auto";
  }
  function open(k, btn) {
    const app = appOf(btn); if (!app) return false;
    const p = app.querySelector(`.pop[data-pop="${k}"],.sht[data-pop="${k}"]`); if (!p) return false;
    app.querySelectorAll(".pop.on,.sht.on").forEach(x => { if (x !== p) { x.classList.remove("on"); openK.delete(x.dataset.pop); } });
    p.classList.add("on"); app.classList.add("ov"); openK.add(k); syncHidden(app); place(p, btn, app);
    p.dispatchEvent(new CustomEvent("hd-open", { bubbles: true }));
    const isSh = p.classList.contains("sht"), f = p.querySelector("[autofocus]") || (isSh ? (p.querySelector("input:not([type=hidden]):not([type=checkbox]):not([type=radio]),textarea") || (p.tabIndex = -1, p)) : p.querySelector(".mi,button:not([data-close]):not(.dng),input")); if (f && !matchMedia("(hover:none)").matches) setTimeout(() => { try { f.focus({ preventScroll: true }); } catch (e) {} }, 60);
    return true;
  }
  function close(app) {
    app = app || D.querySelector(".screen .app"); if (!app) return;
    app.querySelectorAll(".pop.on,.sht.on").forEach(x => { x.classList.remove("on"); x.dispatchEvent(new CustomEvent("hd-close", { bubbles: true })); });
    app.classList.remove("ov"); openK.clear(); syncHidden(app);
  }
  function toggle(k, btn) { const app = appOf(btn), p = app && app.querySelector(`[data-pop="${k}"]`); if (p && p.classList.contains("on")) { close(app); return false; } return open(k, btn); }
  /* b392: نظام رسائل سريعة عام — كل رسالة إعلامية/نجاح/معلومة تظهر popup
     سفليًا فوق شريط التنقل 5 ثوانٍ بشريط عدّ تنازلي، وتختفي وحدها أو
     بـ× أو بالسحب لتحت/يمين/شمال، بلا إزاحة أي محتوى في الصفحة. */
  function toast(t, o) {
    o = o || {}; const ms = o.ms || 5000;
    D.querySelectorAll(".hd-toastpop").forEach(x => x.remove());
    const el = D.createElement("div");
    el.className = "hd-toastpop" + (o.bad ? " bad" : o.info ? " info" : " ok");
    el.setAttribute("role", o.bad ? "alert" : "status");
    el.style.setProperty("--ms", ms + "ms");
    if (window.HX && HX.on) { const ic = D.createElement("span"); ic.className = "hd-toastpop-i"; ic.setAttribute("aria-hidden", "true"); if (o.hd) { ic.className += " hd"; ic.innerHTML = M(o.hd, ""); } else ic.innerHTML = HX.icon(o.bad ? "error" : o.info ? "info" : "check"); el.append(ic); }
    const tx = D.createElement("span"); tx.className = "hd-toastpop-t"; tx.textContent = t;
    const x = D.createElement("button"); x.type = "button"; x.className = "hd-toastpop-x";
    x.setAttribute("aria-label", D.documentElement.lang === "en" ? "Dismiss" : "تجاهل"); x.textContent = "×";
    const bar = D.createElement("i"); bar.className = "hd-toastpop-bar";
    el.append(tx, x, bar); ([...D.querySelectorAll("dialog[open]")].pop() || D.body).appendChild(el);   // النافذة المفتوحة تغطي الصفحة، فتظهر الرسالة داخلها
    requestAnimationFrame(() => el.classList.add("on"));
    let gone = false;
    const kill = () => { if (gone) return; gone = true; el.classList.remove("on"); setTimeout(() => el.remove(), 220); };
    const timer = setTimeout(kill, ms);
    x.onclick = () => { clearTimeout(timer); kill(); };
    let sx = null, sy = null;
    el.addEventListener("pointerdown", e => { if (e.target === x) return; sx = e.clientX; sy = e.clientY; el.setPointerCapture(e.pointerId); el.classList.add("drag"); });
    el.addEventListener("pointermove", e => { if (sx == null) return; const dx = e.clientX - sx, dy = Math.max(0, e.clientY - sy);
      el.style.transform = `translate(${dx}px,${dy}px)`; el.style.opacity = String(Math.max(.25, 1 - Math.max(Math.abs(dx), dy) / 220)); });
    const up = e => { if (sx == null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = sy = null; el.classList.remove("drag");
      if (dy > 56 || Math.abs(dx) > 72) { clearTimeout(timer); kill(); } else { el.style.transform = ""; el.style.opacity = ""; } };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    return el;
  }
  // يرسم الشاشة ويحافظ على مكان التمرير والقوائم المفتوحة
  function render(el, html, o) {
    o = o || {};
    const was = !!el.querySelector(".app .nav,.app .nu-nav"), m = el.querySelector(".main"), top = m && !o.top ? m.scrollTop : 0, keep = o.keepOpen === false ? new Set() : new Set(openK), mini = !NU && !!el.querySelector(".app.mini");
    const foc = D.activeElement && el.contains(D.activeElement) && D.activeElement.id;
    const vals = {}; el.querySelectorAll("input[id],textarea[id]").forEach(i => { if (i.type !== "file" && i.type !== "checkbox" && i.type !== "radio" && !i.hasAttribute("data-nokeep") && i.value) vals[i.id] = i.value; });
    el.classList.add("screen"); D.body.classList.add("hd");
    if (CM.html) CM.html(el, html); else el.innerHTML = html;
    look(el);
    const app = el.querySelector(".app"); if (app && (mini || (!NU && !was && st.get("cm_hd_mini") === "1"))) app.classList.add("mini"); if (app) { if (was) app.classList.add("calm"); miniLab(app); }
    openK.clear();
    keep.forEach(k => { const p = el.querySelector(`[data-pop="${k}"]`); if (p) { p.classList.add("on"); openK.add(k); if (app) app.classList.add("ov"); } });
    el.querySelectorAll(".pop.on[data-pop],.sht.on[data-pop]").forEach(p => { openK.add(p.dataset.pop); if (app) app.classList.add("ov"); }); syncHidden(el);
    Object.keys(vals).forEach(id => { const i = D.getElementById(id); if (i && !i.value && el.contains(i)) i.value = vals[id]; });
    const n = el.querySelector(".main"); if (n && top) n.scrollTop = top;
    if (foc) { const f = D.getElementById(foc); if (f) try { f.focus({ preventScroll: true }); } catch (e) {} }
  }
  // يعيد رسم جزء من الشاشة ويُبقي القوائم والنوافذ المفتوحة فيه مفتوحة في مكانها بدون حركة
  function keep(el, fn) {
    const was = el ? [...el.querySelectorAll(".pop.on[data-pop],.sht.on[data-pop]")].map(p => [p.dataset.pop, p.getAttribute("style") || ""]) : [];
    fn();
    if (!el) return;
    const app = appOf(el);
    was.forEach(([k, sty]) => { const p = el.querySelector(`[data-pop="${k}"]`); if (!p) { openK.delete(k); return; }
      p.style.transition = "none"; if (sty) p.setAttribute("style", sty + ";transition:none"); p.classList.add("on"); openK.add(k);
      void p.offsetWidth; requestAnimationFrame(() => { p.style.transition = ""; }); });
    if (app && !app.querySelector(".pop.on,.sht.on")) app.classList.remove("ov"); syncHidden(el);
  }
  function leave(el) { el.classList.remove("screen", "dark"); el.style.zoom = ""; el.style.removeProperty("--fs"); delete el.dataset.pal; D.body.classList.remove("hd"); D.documentElement.classList.remove("dk"); openK.clear(); }
  // زرار تصغير القائمة: النص والوصف حسب الحالة
  function miniLab(app) { const m = app.classList.contains("mini"), t = m ? "توسيع القائمة" : "تصغير القائمة"; app.querySelectorAll(".clp[data-mini]").forEach(b => { b.title = t; b.setAttribute("aria-label", t); b.setAttribute("aria-expanded", String(!m)); }); }
  const scrollTop = () => requestAnimationFrame(() => { const m = D.querySelector(".screen .main"); if (m && m.scrollTop) m.scrollTop = 0; });

  D.addEventListener("click", e => {
    const t = e.target; if (!t || !t.closest) return;
    const scr = t.closest(".screen"); if (!scr) return;
    if (t.closest('a[href="#"]')) e.preventDefault();
    const app = t.closest(".app") || scr;
    const mn = t.closest("[data-mini]"); if (mn) { app.classList.add("navtg"); clearTimeout(app._tg); app._tg = setTimeout(() => app.classList.remove("navtg"), 450); app.classList.toggle("mini"); st.set("cm_hd_mini", app.classList.contains("mini") ? "1" : ""); miniLab(app); return; }
    const op = t.closest("[data-open]"); if (op) { e.preventDefault(); toggle(op.dataset.open, op); return; }
    if (t.closest("[data-close]")) { close(app); return; }
    const th = t.closest("[data-hd-theme]"); if (th) { setTheme(th.dataset.hdTheme); scr.querySelectorAll("[data-hd-theme]").forEach(b => { const on = b === th; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); return; }
    const pl = t.closest("[data-hd-pal]"); if (pl) { if (NU) HX.look({ accent: pl.dataset.hdPal }); else st.set("cm_hd_pal", pl.dataset.hdPal); look(); scr.querySelectorAll("[data-hd-pal]").forEach(b => { const on = b === pl; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); const i = b.querySelector("i"); if (i) i.textContent = on ? "✓" : ""; }); return; }
    const mo = t.closest("[data-hd-motion]"); if (mo && NU) { const on = mo.getAttribute("aria-checked") !== "true"; st.set("cm_hd_motion", on ? "on" : "off"); D.documentElement.dataset.motion = on ? "on" : "off"; if (HX.motion) HX.motion(); mo.classList.toggle("on", on); mo.setAttribute("aria-checked", on); return; }
    if (mo) { const off = !motionOff(); st.set("cm_hd_motion", off ? "off" : ""); if (off) D.documentElement.dataset.motion = "off"; else delete D.documentElement.dataset.motion; mo.classList.toggle("on", !off); mo.setAttribute("aria-checked", !off); return; }
    const fz = t.closest("[data-hd-fs]"); if (fz) { const i = Math.max(0, Math.min(FS.length - 1, FS.indexOf(fs()) + +fz.dataset.hdFs)); st.set("cm_hd_fs", String(FS[i])); look(); const s = fz.closest(".ap-row"); if (s) s.querySelector("small").textContent = Math.round(FS[i] * 100) + "%"; return; }
    const sg = t.closest(".seg button,.days button"); if (sg && !sg.hasAttribute("data-keep-seg")) { sg.parentElement.querySelectorAll(".on").forEach(x => x.classList.remove("on")); sg.classList.add("on"); }
    // نقرة على عنصر في قائمة الحساب تقفلها
    if (t.closest(".pop .mi,.nu-set-r")) close(app);
  });
  D.addEventListener("keydown", e => { if (e.key !== "Escape") return; const dd = D.querySelector("details.dd[open]"); if (dd) { dd.open = false; const sm = dd.querySelector("summary"); if (sm) sm.focus(); return; } if (openK.size) close(); });
  if (window.matchMedia) { try { matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => look()); } catch (e) {} }
  new MutationObserver(() => look()).observe(D.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  D.addEventListener("cm-look", () => look());

  // b313: النوافذ السفلية على الهاتف تتبع الإصبع، وتُغلق بالسحب لأسفل أو بالضغط خارجها أو بزر الرجوع في النظام
  const SHQ = ".sht.on,details.dd[open]>.dd-m";
  const isBottom = el => { if (!el || !el.isConnected) return false; const r = el.getBoundingClientRect(); return r.height > 0 && r.bottom >= innerHeight - 4 && r.width >= innerWidth * .9 && innerWidth < 600; };
  // تحت نافذة مفتوحة لا تُحسب إلا القوائم التي بداخلها
  const openSheets = () => { const top = [...D.querySelectorAll("dialog[open]")].pop(); return [...D.querySelectorAll(SHQ)].filter(el => !el.closest("#tkOv") && (!top || top.contains(el)) && isBottom(el)); };
  function shut(sh) {
    if (!sh) return;
    if (sh.classList.contains("dd-m")) { const d = sh.parentElement; if (d) d.open = false; return; }
    const ov = sh.closest("#tkOv"); if (ov) { const sc = ov.querySelector(".scrim"); if (sc) sc.click(); return; }
    const x = sh.querySelector(":scope [data-close]:not(.scrim),:scope .dlg-x,:scope .sh-x"); if (x) { x.click(); return; }
    const app = appOf(sh), sc = app && app.querySelector(":scope>.scrim[data-close],:scope>.scrim"); if (sc) { sc.click(); if (!sh.classList.contains("on")) return; }
    close(app);
  }
  let dg = null, dgEnd = -1e9;
  D.addEventListener("click", e => { if (performance.now() - dgEnd < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
  const noDrag = t => t.closest("input,textarea,select,[contenteditable],.no-drag,.gq-seg,.tabs,.seg,.days");
  function dStart(x, y, t) {
    const sh = t.closest(SHQ); if (!sh || !isBottom(sh) || noDrag(t)) return;
    // b322: المقبض والعنوان ثابتان أعلى اللوح، فالسحب منهما يُغلق اللوح حتى لو كان المحتوى ممرَّرًا
    const r = sh.getBoundingClientRect(), grab = !!t.closest(".grab,.sh-h"), head = grab || (y - r.top < 56 && sh.scrollTop <= 0);
    if (!grab) { let n = t; while (n && n !== sh.parentElement) { if (n.scrollTop > 0) return; n = n.parentElement; } }
    if (!head && sh.scrollTop > 0) return;
    dg = { sh, y0: y, y: y, t0: performance.now(), lt: performance.now(), v: 0, on: false, h: r.height };
  }
  function dMove(y, ev) {
    if (!dg) return; const dy = y - dg.y0;
    if (!dg.on) { if (dy < -4) { dg = null; return; } if (dy < 7) return; dg.on = true; dg.sh.style.transition = "none"; dg.sh.classList.add("dragging"); }
    const now = performance.now(); dg.v = (y - dg.y) / Math.max(1, now - dg.lt); dg.y = y; dg.lt = now;
    dg.sh.style.transform = `translateY(${Math.max(0, dy)}px)`;
    if (ev && ev.cancelable) ev.preventDefault();
  }
  function dEnd() {
    if (!dg) return; const g = dg; dg = null; if (!g.on) return;
    const dy = g.y - g.y0, sh = g.sh, red = D.documentElement.dataset.motion === "off" || matchMedia("(prefers-reduced-motion: reduce)").matches;
    dgEnd = performance.now();
    const tidy = () => { sh.style.transition = ""; sh.style.transform = ""; sh.classList.remove("dragging"); };
    if (dy > g.h * .3 || (g.v > .5 && dy > 20)) {
      sh.style.transition = red ? "none" : "transform .2s cubic-bezier(.2,.7,.3,1)"; sh.style.transform = "translateY(110%)";
      setTimeout(() => { dgEnd = -1e9; shut(sh); requestAnimationFrame(tidy); }, red ? 0 : 190);
    } else { sh.style.transition = red ? "none" : "transform .22s cubic-bezier(.2,.8,.3,1.1)"; sh.style.transform = "translateY(0)"; setTimeout(tidy, 240); }
  }
  D.addEventListener("touchstart", e => { if (e.touches.length === 1) dStart(e.touches[0].clientX, e.touches[0].clientY, e.target); }, { passive: true });
  D.addEventListener("touchmove", e => { if (dg && e.touches.length === 1) dMove(e.touches[0].clientY, e); }, { passive: false });
  D.addEventListener("touchend", dEnd, { passive: true });
  D.addEventListener("touchcancel", () => { if (dg && dg.on) { dg.y = dg.y0; dEnd(); } dg = null; }, { passive: true });
  D.addEventListener("pointerdown", e => { if (e.pointerType === "mouse" && e.button === 0 && e.target.closest) dStart(e.clientX, e.clientY, e.target); });
  D.addEventListener("pointermove", e => { if (e.pointerType === "mouse" && dg) dMove(e.clientY, e); });
  D.addEventListener("pointerup", e => { if (e.pointerType === "mouse") dEnd(); });
  // زر الرجوع: فتح نافذة سفلية يضيف خطوة في السجل، والرجوع يغلقها بدل أن يغادر الصفحة
  let ign = 0, sq = 0;
  const hs = () => history.state || {};
  function hSync() {
    sq = 0; if (window.HX && HX.backing && HX.backing()) return; const on = openSheets().length > 0;
    try {
      if (on && !hs().hdSh) history.pushState(Object.assign({}, hs(), { hdSh: 1 }), "");
      else if (!on && hs().hdSh) { ign++; history.back(); }
    } catch (e) {}
  }
  const hQ = () => { if (!sq) { sq = 1; setTimeout(hSync, 60); } };
  new MutationObserver(hQ).observe(D.documentElement, { subtree: true, attributes: true, attributeFilter: ["class", "open"] });
  D.addEventListener("nu-back", hQ);
  window.addEventListener("popstate", e => {
    if (ign) { ign--; e.stopImmediatePropagation(); return; }
    const o = openSheets(); if (o.length && !(e.state && e.state.hdSh)) { e.stopImmediatePropagation(); o.forEach(shut); }
  });
  // قائمة الحساب تُغلق مع أي اختيار منها، حتى لو كانت الشاشة المطلوبة مفتوحة من قبل
  if (NU) D.addEventListener("click", e => { const m = e.target.closest && e.target.closest(".pop.nu-acct :is(.mi,.nu-more a)"); if (m && !m.dataset.open) close(m.closest(".app")); }, true);
  window.HDS = { backed: () => ign > 0 && !!ign--, wl, WLLOGO, I, R, M, ring, spark, LOGO, esc, ini, avc, nav, topbar, acct, shell, sheet, empty, loading, appearance, open, close, toggle, toast, keep, render, leave, look, scrollTop, setTheme, isDark, P };
})();

/* b325: قائمة الاختيار الجديدة: كل <select> داخل الواجهة الجديدة يصير زرًّا محددًا بنظام الأزرار ونافذة اختيار تفتح بحركة
   (منبثقة تحت الزر على التابلت والكمبيوتر، ومن تحت لفوق على الموبايل). الـ select الأصلي يبقى مخفيًّا ويستقبل القيمة
   ويُطلق change كما هو، فلا يتغير أي منطق. يُستثنى data-spick (له بحث) و multiple و data-native */
(function () {
  if (window.HDSEL) return;
  const D = document, esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const CHEV = '<svg class="hsel-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
  const TICK = '<svg class="hsel-tick" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const T = s => (window.CM && CM.t) ? CM.t(s) : s;
  const ok = s => s.tagName === "SELECT" && !s.multiple && !(s.size > 1) && !s.hasAttribute("data-spick") && !s.hasAttribute("data-native") && !s.__hsel && s.closest(".screen");
  let n = 0, cur = null;
  const txt = s => { const o = s.options[s.selectedIndex]; return o ? o.text : ""; };
  function sync(s) {
    const h = s.__hsel; if (!h) return;
    const t = txt(s), l = h.querySelector(".hsel-v");
    if (l.textContent !== t) l.textContent = t;
    h.disabled = s.disabled; h.title = t;
    const ph = s.selectedIndex < 0 || (s.value === "" && /^[—–\-\s]|اختر|…$/.test(t));
    h.classList.toggle("ph", ph);
  }
  function enhance(s) {
    if (!ok(s)) return;
    // سرعة: لا قياس تخطيط لكل قائمة (getComputedStyle/offsetHeight كانا يجبران المتصفح على إعادة حساب التخطيط
    // لكل قائمة مخفية في النوافذ عند كل تنقّل). الشكل يُعرف من سياق القائمة، والارتفاع من قواعد CSS الثابتة.
    const bare = !!s.closest(".rgm-sel,.tt-who,.tt-term");
    const inForm = !!s.closest("label.f,label.fld,.fld,.dd-sel,.rq-sel,.stf-sel,.gq-pick,.tk-fsel,.tk-sortrow,.tt-ed td,td");
    const b = D.createElement("button");
    b.type = "button"; b.id = "hsb" + (++n);
    b.className = "hsel " + (bare ? "hsel-bare" : inForm ? "hsel-f" : "btn sm hsel-p") + (s.className ? " " + s.className.split(/\s+/).filter(c => c && !/^(f|fld)$/.test(c)).map(c => "x-" + c).join(" ") : "");
    b.setAttribute("aria-haspopup", "listbox"); b.setAttribute("aria-expanded", "false");
    const al = s.getAttribute("aria-label"); if (al) b.setAttribute("aria-label", al);
    b.innerHTML = `<span class="hsel-v"></span>${CHEV}`;
    if (s.style.width) b.style.width = s.style.width;
    s.__hsel = b; s.classList.add("hsel-src"); s.tabIndex = -1; s.setAttribute("aria-hidden", "true");
    s.parentNode.insertBefore(b, s);
    b.__src = s; sync(s);
  }
  /* تزامن القيمة لو الكود غيّرها برمجيًّا */
  for (const k of ["value", "selectedIndex"]) {
    const d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, k);
    if (d && d.set) Object.defineProperty(HTMLSelectElement.prototype, k, { configurable: true, enumerable: d.enumerable, get: d.get, set(v) { d.set.call(this, v); if (this.__hsel) sync(this); } });
  }
  function close(back) {
    if (!cur) return; const { b, m, bg } = cur; cur = null;
    b.setAttribute("aria-expanded", "false"); b.classList.remove("on");
    m.classList.add("out"); if (bg) bg.classList.add("out");
    setTimeout(() => { m.remove(); if (bg) bg.remove(); }, 160);
    if (back) b.focus({ preventScroll: true });
  }
  function open(b) {
    const s = b.__src; if (!s || s.disabled) return;
    if (cur) { const same = cur.b === b; close(); if (same) return; }
    const host = b.closest(".screen") || D.body, ph = host.getBoundingClientRect().width < 600 || matchMedia("(max-width:599px)").matches && host === D.body;
    const m = D.createElement("div"), id = b.id + "-l";
    m.className = "hsel-m" + (ph ? " sheet" : ""); m.id = id; m.setAttribute("role", "listbox"); m.tabIndex = -1;
    const lab = b.getAttribute("aria-label") || (s.closest("label") && (s.closest("label").querySelector("span:not(.sr)") || {}).textContent) || "";
    if (lab) m.setAttribute("aria-label", lab.trim());
    let i = 0, h = ph ? `<div class="hsel-g"></div>${lab.trim() ? `<div class="hsel-hd">${esc(lab.trim())}</div>` : ""}` : "";
    const row = o => { const sel = o.index === s.selectedIndex; return `<button type="button" role="option" class="hsel-o${sel ? " on" : ""}" id="${id}-${o.index}" data-i="${o.index}" aria-selected="${sel}"${o.disabled ? " disabled" : ""}><span>${esc(o.text)}</span>${TICK}</button>`; };
    for (const c of s.children) {
      if (c.tagName === "OPTGROUP") { h += `<div class="hsel-og">${esc(c.label)}</div>`; for (const o of c.children) if (!o.hidden) h += row(o); }
      else if (c.tagName === "OPTION" && !c.hidden) h += row(c);
      i++;
    }
    m.innerHTML = h;
    let bg = null;
    if (ph) { bg = D.createElement("div"); bg.className = "hsel-bg"; host.appendChild(bg); bg.addEventListener("click", () => close(true)); }
    host.appendChild(m);
    if (!ph) {
      const r = b.getBoundingClientRect(), hr = host === D.body ? { left: 0, top: 0, width: innerWidth, height: innerHeight } : host.getBoundingClientRect();
      const rtl = getComputedStyle(b).direction === "rtl", w = Math.min(Math.max(r.width, 220), 380, hr.width - 24);
      m.style.width = w + "px";
      let x = rtl ? r.right - hr.left - w : r.left - hr.left; x = Math.max(12, Math.min(x, hr.width - w - 12));
      const below = hr.top + hr.height - r.bottom - 12, above = r.top - hr.top - 12, need = Math.min(m.scrollHeight, 360);
      const up = below < need && above > below;
      m.style.left = x + "px"; m.style.maxHeight = Math.max(160, Math.min(360, up ? above - 6 : below - 6)) + "px";
      if (up) { m.style.bottom = (hr.top + hr.height - r.top + 6) + "px"; m.classList.add("up"); } else m.style.top = (r.bottom - hr.top + 6) + "px";
    }
    cur = { b, m, bg, s };
    b.setAttribute("aria-expanded", "true"); b.setAttribute("aria-controls", id); b.classList.add("on");
    const on = m.querySelector(".hsel-o.on") || m.querySelector(".hsel-o:not([disabled])");
    if (on) { on.scrollIntoView({ block: "nearest" }); on.focus({ preventScroll: true }); } else m.focus();
  }
  function pick(i) {
    if (!cur) return; const { s } = cur;
    const changed = s.selectedIndex !== i; s.selectedIndex = i; close(true);
    if (changed) { s.dispatchEvent(new Event("input", { bubbles: true })); s.dispatchEvent(new Event("change", { bubbles: true })); }
  }
  D.addEventListener("click", e => {
    const t = e.target; if (!t.closest) return;
    const b = t.closest("button.hsel"); if (b) { e.preventDefault(); open(b); return; }
    const o = t.closest(".hsel-m .hsel-o"); if (o) { if (!o.disabled) pick(+o.dataset.i); return; }
    if (cur && !t.closest(".hsel-m")) close();
  }, true);
  D.addEventListener("keydown", e => {
    const t = e.target;
    if (t.classList && t.classList.contains("hsel") && (e.key === "ArrowDown" || e.key === "ArrowUp") && !cur) { e.preventDefault(); open(t); return; }
    if (!cur) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(true); return; }
    if (e.key === "Tab") { close(); return; }
    const os = [...cur.m.querySelectorAll(".hsel-o:not([disabled])")]; if (!os.length) return;
    let k = os.indexOf(D.activeElement);
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); k = k < 0 ? 0 : (k + (e.key === "ArrowDown" ? 1 : -1) + os.length) % os.length; os[k].focus(); }
    else if (e.key === "Home" || e.key === "End") { e.preventDefault(); os[e.key === "Home" ? 0 : os.length - 1].focus(); }
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) { const q = e.key.toLowerCase(), f = os.slice(k + 1).concat(os.slice(0, k + 1)).find(o => o.textContent.trim().toLowerCase().startsWith(q)); if (f) f.focus(); }
  }, true);
  addEventListener("resize", () => close());
  D.addEventListener("scroll", e => { if (cur && !(e.target.closest && e.target.closest(".hsel-m"))) close(); }, true);
  /* القائمة من تحت على الموبايل: سحب لتحت للإغلاق */
  let dy = null;
  D.addEventListener("touchstart", e => { const m = e.target.closest && e.target.closest(".hsel-m.sheet"); dy = m && (m.scrollTop <= 0 || e.target.closest(".hsel-g,.hsel-hd")) ? { y: e.touches[0].clientY, m } : null; }, { passive: true });
  D.addEventListener("touchmove", e => { if (!dy) return; const d = e.touches[0].clientY - dy.y; if (d > 0) { dy.m.style.transition = "none"; dy.m.style.transform = `translateY(${d}px)`; } }, { passive: true });
  D.addEventListener("touchend", e => { if (!dy) return; const d = e.changedTouches[0].clientY - dy.y, m = dy.m; dy = null; m.style.transition = ""; if (d > 90) close(true); else m.style.transform = ""; });
  const scan = r => { (r || D).querySelectorAll && (r || D).querySelectorAll("select:not(.hsel-src)").forEach(enhance); };
  let q = false;
  const mo = new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === "childList") { for (const x of m.addedNodes) if (x.nodeType === 1) { if (x.tagName === "SELECT") enhance(x); else if (x.querySelector) scan(x); } if (m.target.tagName === "SELECT" || m.target.tagName === "OPTGROUP") sync(m.target.closest("select")); }
      else if (m.type === "attributes" && m.target.tagName === "SELECT") sync(m.target);
    }
    if (cur && !cur.s.isConnected) close();
  });
  const start = () => { mo.observe(D.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["disabled"] }); scan(); };
  if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", start); else start();
  window.HDSEL = { scan, sync, close };
})();

/* b325: النوافذ القديمة التي تُضاف مباشرة إلى الصفحة (تأكيد/تنبيه، سياسة الاستخدام والاستطلاع، رصد المشاريع الفرعية، تذكير الاستمارة)
   كانت تظهر بالشكل القديم لأنها خارج .screen. ندخلها في طبقة .screen فتأخذ ألوان التصميم الجديد ووضعه الفاتح/الداكن،
   وعلى الهاتف تصير قائمة من تحت تُغلق بالسحب لأسفل، وعلى التابلت والكمبيوتر نافذة في المنتصف. */
(function () {
  const D = document, SEL = ".ap-dlg,.cg-ov,.sheet-ov,.fd-dlg";
  const wrap = n => {
    if (!(n instanceof HTMLElement) || n.parentNode !== D.body || !n.matches(SEL) || !D.querySelector(".screen:not(.hd-layer)")) return;
    const a = D.activeElement, w = D.createElement("div");
    w.className = "screen hd-layer hd-lg"; if (n.style.zIndex) w.style.zIndex = n.style.zIndex;
    D.body.insertBefore(w, n); w.appendChild(n);
    if (window.HDS && HDS.look) HDS.look(w);
    if (a && n.contains(a) && a !== D.activeElement) try { a.focus({ preventScroll: true }); } catch (e) {}
    new MutationObserver((m, o) => { if (!w.contains(n)) { o.disconnect(); w.remove(); } }).observe(w, { childList: true });
    swipe(n);
  };
  // السحب لأسفل يغلق (ما عدا السياسة والاستطلاع لأنهما إلزاميان، ونوافذ التأكيد لأنها في المنتصف)
  function swipe(n) {
    if (n.matches(".cg-ov,.cm-dlg,.fd-dlg")) return;
    let y0 = null, box = null, dy = 0;
    n.addEventListener("pointerdown", e => {
      box = e.target.closest(".ap-box,.sheet"); if (!box || innerWidth >= 600) { box = null; return; }
      if (box.scrollTop > 0 && !e.target.closest(".sh-hd,.ap-h")) { box = null; return; }
      if (e.target.closest("input,textarea,select,button,label")) { box = null; return; }
      y0 = e.clientY; dy = 0; box.style.transition = "none";
    });
    n.addEventListener("pointermove", e => { if (y0 == null || !box) return; dy = Math.max(0, e.clientY - y0); box.style.transform = dy ? `translateY(${dy}px)` : ""; });
    const end = () => { if (y0 == null || !box) return; const b = box; y0 = null; box = null; b.style.transition = "transform .22s ease";
      if (dy > 90) { b.style.transform = "translateY(110%)"; setTimeout(() => n.dispatchEvent(new MouseEvent("click", { bubbles: true })), 180); } else b.style.transform = ""; };
    n.addEventListener("pointerup", end); n.addEventListener("pointercancel", end);
  }
  const go = () => { [...D.body.children].forEach(wrap); new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(wrap))).observe(D.body, { childList: true }); };
  if (D.body) go(); else D.addEventListener("DOMContentLoaded", go);
})();
