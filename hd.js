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
  const R = (pose, cls, anim) => `<img class="${cls == null ? "rb" : cls}" src="art/h-${pose}${anim ? "" : ".still"}.webp" alt="" ${anim ? "" : 'loading="lazy"'}>`;
  const ring = (v, s, w, col, lab) => { s = s || 54; w = w || 6; col = col || "var(--limeink)"; v = Math.max(0, Math.min(100, Number(v) || 0)); const r = (s - w) / 2, c = 2 * Math.PI * r, t = String(lab == null ? Math.round(v) + "%" : lab), fs = Math.round((s - 2 * w) * (t.length > 3 ? .29 : .36));
    return `<div class="ring ${s > 80 ? "big" : ""}" style="width:${s}px;height:${s}px;--rfs:${fs}px"><svg width="${s}" height="${s}" aria-hidden="true"><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="var(--soft)" stroke-width="${w}"/><circle cx="${s / 2}" cy="${s / 2}" r="${r}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${(c * v / 100).toFixed(2)} ${c.toFixed(2)}"/></svg><b class="num">${esc(t)}</b></div>`; };
  const spark = (a, col) => { if (!a || a.length < 2) return ""; col = col || "var(--limeink)"; const mx = Math.max(...a), mn = Math.min(...a), W = 120, H = 30; const pts = a.map((v, i) => `${(i / (a.length - 1) * W).toFixed(1)},${(H - 2 - (v - mn) / (mx - mn || 1) * (H - 4)).toFixed(1)}`).join(" "); return `<svg class="sp" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="2" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`; };
  const LOGO = c => `<svg class="logo ${c || ""}" viewBox="14 22 160 160" aria-hidden="true"><g transform="translate(-14 -6)"><path d="M92 172V130L76 34" fill="none" stroke="currentColor" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><path d="M92 128Q92 98 121 98Q150 98 150 128V172" fill="none" stroke="currentColor" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/><circle cx="122" cy="60" r="17" fill="var(--lime)"/></g></svg>`;
  const ini = n => { const p = String(n || "").trim().replace(/^(د\.|أ\.د\.|م\.)\s*/, "").split(/\s+/); return (p[0] || "؟").charAt(0); };
  const avc = n => { let h = 0; for (const ch of String(n || "")) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return ["", "c1", "c2", "c3", "c4", "c5"][h % 6]; };
  const attrs = a => a ? " " + a : "";
  /* ---------- الهيكل: شريط علوي، تنقّل، قائمة الحساب ---------- */
  // o.items: [{k,l,ic,ctr,n,x6,a}]  o.on  o.me:{name,sub,av}  o.help:{a}
  const nav = o => `<nav class="nav" aria-label="التنقل"><div class="brand"><span class="lg">${LOGO()}</span><span class="only-dk">حاضرو</span><button type="button" class="clp" data-mini title="تصغير القائمة" aria-label="تصغير القائمة" aria-expanded="true">${I("side")}</button></div>${o.items.map(it => `<a href="#" role="button" class="${it.k === o.on ? "on" : ""} ${it.ctr ? "ctr" : ""} ${it.x6 ? "x6" : ""}"${it.k === o.on ? ' aria-current="page"' : ""}${attrs(it.a)}>${I(it.ic)}<span>${esc(it.l)}</span>${it.n ? `<i class="n">${esc(it.n)}</i>` : ""}</a>`).join("")}${o.help ? `<div class="help">${R("point", "")}<b>هل تحتاج إلى مساعدة؟</b><p>اسألني عن أي شيء في حاضرو</p><button type="button"${attrs(o.help.a)}>اسأل حاضر</button></div>` : ""}${o.me ? `<button type="button" class="me" data-open="acct" aria-haspopup="menu" aria-label="الحساب: ${esc(o.me.name)}"><span class="av s ${avc(o.me.name)}">${esc(ini(o.me.name))}</span><span class="only-dk">${esc(o.me.short || o.me.name)}<small>${esc(o.me.sub || "")}</small></span></button>` : ""}</nav>`;
  // o: {title, sub, back:{a}, actions, bell:{n,a}, me:{name}, search}
  const topbar = o => `<header class="top">${o.back ? `<button type="button" class="ib" aria-label="رجوع"${attrs(o.back.a)}>${I("chev", "flip")}</button>` : ""}<div class="ttl"><b>${o.title}</b>${o.sub ? `<small>${o.sub}</small>` : ""}</div>${o.search || ""}${o.actions || ""}${o.bell ? `<button type="button" class="ib" aria-label="الإشعارات${o.bell.n ? " (" + o.bell.n + " غير مقروءة)" : ""}"${attrs(o.bell.a)}>${I("bell")}${o.bell.n ? `<span class="dot">${o.bell.n > 9 ? "9+" : o.bell.n}</span>` : ""}</button>` : ""}${o.me ? `<button type="button" class="av ${avc(o.me.name)}" aria-label="الحساب" aria-haspopup="menu" data-open="acct">${esc(ini(o.me.name))}</button>` : ""}</header>`;
  // o: {name, sub, items:[{ic,t,s,a,dng,hr}]}
  const acct = o => `<div class="pop" data-pop="acct" role="menu" aria-label="الحساب"><div class="who"><span class="av ${avc(o.name)}">${esc(ini(o.name))}</span><div><b>${esc(o.name)}</b><small>${esc(o.sub || "")}</small></div></div><hr>${o.items.map(it => it.hr ? "<hr>" : `<button type="button" role="menuitem" class="mi${it.dng ? " dng" : ""}"${attrs(it.a)}>${I(it.ic)}<span>${esc(it.t)}</span>${it.s ? `<small>${esc(it.s)}</small>` : ""}</button>`).join("")}</div>`;
  // شاشات الترحيب والدخول: الروبوت فوق، والورقة البيضاء تحت (WL في صفحة التصميم)
  const WLLOGO = `<div class="wel-logo"><span class="lg">${LOGO()}</span> حاضرو</div>`;
  const wl = o => `<div class="wl${o.cls ? " " + o.cls : ""}"><div class="wl-top${o.topc ? " " + o.topc : ""}">${o.top || ""}</div><div class="wl-hero">${o.bub ? `<div class="wl-bub">${o.bub}</div>` : ""}<div class="wl-bot"><span class="wl-halo"></span>${R(o.pose || "wave", "rb", o.anim)}</div>${o.chips || ""}</div><div class="wl-sheet"><div class="wl-in">${o.body}</div></div></div>`;
  const shell = o => `<div class="app ${o.bare ? "bare" : ""}">${o.bare ? "" : topbar(o.top || {})}${o.bare || !o.nav ? "" : nav(o.nav)}<main class="main" id="hdMain">${o.body}</main><div class="scrim" data-close></div>${o.acct ? acct(o.acct) : ""}${o.extra || ""}</div>`;
  const sheet = (k, body, o) => { o = o || {}; return `<div class="sht ${o.cls || ""}${o.on ? " on" : ""}" data-pop="${k}" role="dialog" aria-modal="true"${o.label ? ` aria-label="${esc(o.label)}"` : ""}><div class="grab"></div>${o.title ? `<div class="sh-h"><b>${o.title}</b><button type="button" class="ib" aria-label="إغلاق" data-close>${I("x")}</button></div>` : ""}${body}</div>`; };
  const empty = (t, pose, sub) => `<div class="empty">${R(pose || "think", "rb")}<b>${esc(t)}</b>${sub ? `<p>${sub}</p>` : ""}</div>`;
  const loading = t => `<div class="hd-load" role="status">${R("think", "rb", 1)}<span>${esc(t || "جارٍ التحميل…")}</span></div>`;

  /* ---------- المظهر: فاتح/داكن، اللون، الحركة، حجم الخط ---------- */
  const PALS = [["lime", "#c8f23a", "حاضرو"], ["mint", "#7ce0c3", "نعناعي"], ["sky", "#8fb6ff", "سماوي"], ["sun", "#ffd166", "شمسي"], ["rose", "#ff9eb5", "وردي"], ["violet", "#c3a6ff", "بنفسجي"], ["sand", "#e6c8a0", "رملي"], ["coal", "#121517", "فحمي"]];
  const FS = [.9, 1, 1.1, 1.2];
  const theme = () => { const t = st.get("cm_theme"); return t === "light" || t === "dark" ? t : "auto"; };
  const isDark = () => { const t = theme(); return t === "dark" || (t === "auto" && !!window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches); };
  const pal = () => st.get("cm_hd_pal") || "lime";
  const fs = () => { const v = +(st.get("cm_hd_fs") || 1); return FS.indexOf(v) >= 0 ? v : 1; };
  const motionOff = () => st.get("cm_hd_motion") === "off";
  function look(el) {
    const list = el ? [el] : Array.from(D.querySelectorAll(".screen"));
    const dk = isDark();
    D.documentElement.classList.toggle("dk", dk);
    if (motionOff()) D.documentElement.dataset.motion = "off";
    /* حجم الخط يكبّر النص وحده عبر --fs، أما المسافات والأزرار والشريط السفلي فتبقى بمقاسها */
    const z = fs();
    list.forEach(s => { s.classList.toggle("dark", dk); s.dataset.pal = pal(); s.style.zoom = ""; if (z === 1) s.style.removeProperty("--fs"); else s.style.setProperty("--fs", String(z)); });
    const mc = D.querySelector('meta[name="theme-color"]'); if (mc && D.body && D.body.classList.contains("hd")) mc.content = dk ? "#0b0d0e" : "#e9ece7";
  }
  function setTheme(t) { if (t === "auto") st.del("cm_theme"); else st.set("cm_theme", t); const r = D.documentElement; if (t === "auto") delete r.dataset.theme; else r.dataset.theme = t; look(); }
  function appearance() {
    const t = theme();
    const body = `<div class="ap">
      <small class="ap-k">الوضع</small>
      <div class="modes">${[["auto", "تلقائي", "a"], ["light", "فاتح", "l"], ["dark", "داكن", "d"]].map(([k, l, c]) => `<button type="button" class="${t === k ? "on" : ""}" data-hd-theme="${k}" aria-pressed="${t === k}"><span class="mp ${c}"><i></i><i></i><i></i></span>${l}</button>`).join("")}</div>
      <small class="ap-k">لون الواجهة</small>
      <div class="pal">${PALS.map(([k, c, l]) => `<button type="button" class="${pal() === k ? "on" : ""}" data-hd-pal="${k}" aria-pressed="${pal() === k}"><i style="background:${c}"></i>${l}</button>`).join("")}</div>
      <div class="card ap-row"><div class="t"><b>الحركة</b><small>حركة القوائم والصفحات وحاضر</small></div><button type="button" class="tg ${motionOff() ? "" : "on"}" data-hd-motion role="switch" aria-checked="${!motionOff()}" aria-label="الحركة"><i></i></button></div>
      <div class="card ap-row"><div class="t"><b>حجم الخط</b><small>${Math.round(fs() * 100)}%</small></div><div class="chips"><button type="button" class="chip" dir="ltr" data-hd-fs="-1" aria-label="تصغير الخط">A−</button><button type="button" class="chip" dir="ltr" data-hd-fs="1" aria-label="تكبير الخط">A+</button></div></div>
    </div>`;
    return sheet("look", body, { title: "المظهر", label: "المظهر" });
  }

  /* ---------- التشغيل: فتح وإغلاق القوائم والنوافذ ---------- */
  const openK = new Set();
  function appOf(el) { return (el && el.closest && (el.closest(".app") || el.closest(".screen"))) || D.querySelector(".screen .app"); }
  function place(p, btn, app) {
    if (!btn || !app) return;
    if (p.dataset.pop === "acct") { ["top", "left", "right", "bottom"].forEach(k => p.style[k] = ""); p.style.insetInlineStart = p.style.insetInlineEnd = ""; p.classList.remove("fnav");
      if (btn.closest(".nav") && app.offsetWidth >= 600) { const a = app.getBoundingClientRect(), r = btn.getBoundingClientRect(), nr = btn.closest(".nav").getBoundingClientRect(), rtl = getComputedStyle(app).direction === "rtl";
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
    p.classList.add("on"); app.classList.add("ov"); openK.add(k); place(p, btn, app);
    p.dispatchEvent(new CustomEvent("hd-open", { bubbles: true }));
    const isSh = p.classList.contains("sht"), f = p.querySelector("[autofocus]") || (isSh ? (p.querySelector("input:not([type=hidden]):not([type=checkbox]):not([type=radio]),textarea") || (p.tabIndex = -1, p)) : p.querySelector(".mi,button:not([data-close]):not(.dng),input")); if (f && !matchMedia("(hover:none)").matches) setTimeout(() => { try { f.focus({ preventScroll: true }); } catch (e) {} }, 60);
    return true;
  }
  function close(app) {
    app = app || D.querySelector(".screen .app"); if (!app) return;
    app.querySelectorAll(".pop.on,.sht.on").forEach(x => { x.classList.remove("on"); x.dispatchEvent(new CustomEvent("hd-close", { bubbles: true })); });
    app.classList.remove("ov"); openK.clear();
  }
  function toggle(k, btn) { const app = appOf(btn), p = app && app.querySelector(`[data-pop="${k}"]`); if (p && p.classList.contains("on")) { close(app); return false; } return open(k, btn); }
  function toast(t, o) {
    o = o || {}; const app = D.querySelector(".screen .app"); if (!app) return;
    app.querySelectorAll(".toast").forEach(x => x.remove());
    const el = D.createElement("div"); el.className = "toast" + (o.bad ? " bad" : ""); el.setAttribute("role", "status"); el.textContent = t; app.appendChild(el);
    setTimeout(() => el.remove(), o.ms || 2800);
  }
  // يرسم الشاشة ويحافظ على مكان التمرير والقوائم المفتوحة
  function render(el, html, o) {
    o = o || {};
    const was = !!el.querySelector(".app .nav"), m = el.querySelector(".main"), top = m && !o.top ? m.scrollTop : 0, keep = o.keepOpen === false ? new Set() : new Set(openK), mini = !!el.querySelector(".app.mini");
    const foc = D.activeElement && el.contains(D.activeElement) && D.activeElement.id;
    const vals = {}; el.querySelectorAll("input[id],textarea[id]").forEach(i => { if (i.type !== "file" && i.type !== "checkbox" && i.type !== "radio" && !i.hasAttribute("data-nokeep") && i.value) vals[i.id] = i.value; });
    el.classList.add("screen"); D.body.classList.add("hd");
    if (CM.html) CM.html(el, html); else el.innerHTML = html;
    look(el);
    const app = el.querySelector(".app"); if (app && (mini || (!was && st.get("cm_hd_mini") === "1"))) app.classList.add("mini"); if (app) { if (was) app.classList.add("calm"); miniLab(app); }
    openK.clear();
    keep.forEach(k => { const p = el.querySelector(`[data-pop="${k}"]`); if (p) { p.classList.add("on"); openK.add(k); if (app) app.classList.add("ov"); } });
    el.querySelectorAll(".pop.on[data-pop],.sht.on[data-pop]").forEach(p => { openK.add(p.dataset.pop); if (app) app.classList.add("ov"); });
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
    if (app && !app.querySelector(".pop.on,.sht.on")) app.classList.remove("ov");
  }
  function leave(el) { el.classList.remove("screen", "dark"); el.style.zoom = ""; el.style.removeProperty("--fs"); delete el.dataset.pal; D.body.classList.remove("hd"); D.documentElement.classList.remove("dk"); openK.clear(); }
  // زرار تصغير القائمة: النص والوصف حسب الحالة
  function miniLab(app) { const m = app.classList.contains("mini"), t = m ? "توسيع القائمة" : "تصغير القائمة"; app.querySelectorAll(".clp[data-mini]").forEach(b => { b.title = t; b.setAttribute("aria-label", t); b.setAttribute("aria-expanded", String(!m)); }); }
  const scrollTop = () => { const m = D.querySelector(".screen .main"); if (m) m.scrollTop = 0; };

  D.addEventListener("click", e => {
    const t = e.target; if (!t || !t.closest) return;
    const scr = t.closest(".screen"); if (!scr) return;
    if (t.closest('a[href="#"]')) e.preventDefault();
    const app = t.closest(".app") || scr;
    const mn = t.closest("[data-mini]"); if (mn) { app.classList.add("tg"); clearTimeout(app._tg); app._tg = setTimeout(() => app.classList.remove("tg"), 450); app.classList.toggle("mini"); st.set("cm_hd_mini", app.classList.contains("mini") ? "1" : ""); miniLab(app); return; }
    const op = t.closest("[data-open]"); if (op) { e.preventDefault(); toggle(op.dataset.open, op); return; }
    if (t.closest("[data-close]")) { close(app); return; }
    const th = t.closest("[data-hd-theme]"); if (th) { setTheme(th.dataset.hdTheme); scr.querySelectorAll("[data-hd-theme]").forEach(b => { const on = b === th; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); return; }
    const pl = t.closest("[data-hd-pal]"); if (pl) { st.set("cm_hd_pal", pl.dataset.hdPal); look(); scr.querySelectorAll("[data-hd-pal]").forEach(b => { const on = b === pl; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); return; }
    const mo = t.closest("[data-hd-motion]"); if (mo) { const off = !motionOff(); st.set("cm_hd_motion", off ? "off" : ""); if (off) D.documentElement.dataset.motion = "off"; else delete D.documentElement.dataset.motion; mo.classList.toggle("on", !off); mo.setAttribute("aria-checked", !off); return; }
    const fz = t.closest("[data-hd-fs]"); if (fz) { const i = Math.max(0, Math.min(FS.length - 1, FS.indexOf(fs()) + +fz.dataset.hdFs)); st.set("cm_hd_fs", String(FS[i])); look(); const s = fz.closest(".ap-row"); if (s) s.querySelector("small").textContent = Math.round(FS[i] * 100) + "%"; return; }
    const sg = t.closest(".seg button,.days button"); if (sg && !sg.hasAttribute("data-keep-seg")) { sg.parentElement.querySelectorAll(".on").forEach(x => x.classList.remove("on")); sg.classList.add("on"); }
    // نقرة على عنصر في قائمة الحساب تقفلها
    if (t.closest(".pop .mi")) close(app);
  });
  D.addEventListener("keydown", e => { if (e.key === "Escape" && openK.size) { close(); } });
  if (window.matchMedia) { try { matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => look()); } catch (e) {} }
  new MutationObserver(() => look()).observe(D.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  D.addEventListener("cm-look", () => look());

  // b313: النوافذ السفلية على الهاتف تتبع الإصبع، وتُغلق بالسحب لأسفل أو بالضغط خارجها أو بزر الرجوع في النظام
  const SHQ = ".sht.on,details.dd[open]>.dd-m";
  const isBottom = el => { if (!el || !el.isConnected) return false; const r = el.getBoundingClientRect(); return r.height > 0 && r.bottom >= innerHeight - 4 && r.width >= innerWidth * .9 && innerWidth < 600; };
  const openSheets = () => [...D.querySelectorAll(SHQ)].filter(el => !el.closest("#tkOv") && isBottom(el));
  function shut(sh) {
    if (!sh) return;
    if (sh.classList.contains("dd-m")) { const d = sh.parentElement; if (d) d.open = false; return; }
    const ov = sh.closest("#tkOv"); if (ov) { const sc = ov.querySelector(".scrim"); if (sc) sc.click(); return; }
    const x = sh.querySelector(":scope [data-close]:not(.scrim),:scope .dlg-x,:scope .sh-x"); if (x) { x.click(); return; }
    const app = appOf(sh), sc = app && app.querySelector(":scope>.scrim[data-close],:scope>.scrim"); if (sc) { sc.click(); if (!sh.classList.contains("on")) return; }
    close(app);
  }
  let dg = null, dgEnd = 0;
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
      setTimeout(() => { dgEnd = 0; shut(sh); requestAnimationFrame(tidy); }, red ? 0 : 190);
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
    sq = 0; const on = openSheets().length > 0;
    try {
      if (on && !hs().hdSh) history.pushState(Object.assign({}, hs(), { hdSh: 1 }), "");
      else if (!on && hs().hdSh) { ign++; history.back(); }
    } catch (e) {}
  }
  const hQ = () => { if (!sq) { sq = 1; setTimeout(hSync, 60); } };
  new MutationObserver(hQ).observe(D.documentElement, { subtree: true, attributes: true, attributeFilter: ["class", "open"] });
  window.addEventListener("popstate", e => {
    if (ign) { ign--; e.stopImmediatePropagation(); return; }
    const o = openSheets(); if (o.length && !(e.state && e.state.hdSh)) { e.stopImmediatePropagation(); o.forEach(shut); }
  });
  window.HDS = { wl, WLLOGO, I, R, ring, spark, LOGO, esc, ini, avc, nav, topbar, acct, shell, sheet, empty, loading, appearance, open, close, toggle, toast, keep, render, leave, look, scrollTop, setTheme, isDark, P };
})();
