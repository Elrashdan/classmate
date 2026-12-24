// فلتر المواد: لوح واحد بأربع خطوات (الترم، المستوى، الشعبة، المادة)، كل خطوة تضيّق ما بعدها. تستعمله كل شاشات الشكل الجديد.
(function () {
  "use strict";
  const HXC = {};
  // المواد التي تناسب الاختيار، وما بقي من مستويات وشعب. اختيار لم يعد موجودًا يعود إلى «الكل».
  HXC.steps = (all, f, lv) => {
    const uniq = a => [...new Set(a)];
    const base = all.filter(c => (f.year === "all" || !c.academic_year || c.academic_year === f.year) && (f.term === "all" || !c.term || String(c.term) === String(f.term)));
    const levels = uniq(base.map(lv)).sort(); if (f.lvl !== "all" && !levels.includes(f.lvl)) f.lvl = "all";
    const at = base.filter(c => f.lvl === "all" || lv(c) === f.lvl), tracks = uniq(at.map(c => c.track).filter(Boolean)); if (f.trk !== "all" && !tracks.includes(f.trk)) f.trk = "all";
    return { levels, tracks, list: at.filter(c => f.trk === "all" || c.track === f.trk) };
  };
  if (typeof module !== "undefined" && module.exports) { module.exports = HXC; if (typeof window === "undefined") return; }
  window.HXC = HXC; if (!window.HX || !HX.on) return;

  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const L2 = (ar, en) => CM.lang === "en" ? en : ar, own = t => `<bdi data-keep dir="auto">${esc(t)}</bdi>`;
  HXC.button = (label, o) => `<button type="button" class="hxc-b${(o || {}).cls ? " " + o.cls : ""}" data-cfilter aria-haspopup="dialog">${HX.icon((o || {}).icon || "filter_list")}<span>${label}</span>${HX.icon("keyboard_arrow_up", "dn")}</button>`;
  /* o: {from: الزر، f: {year, term, lvl, trk}، all(): المواد، lv(c): مفتاح المستوى، lvName، years، terms: [[k, t]]، nowYear، sub(c)، norm،
        cid: المادة المختارة، any: يسمح بـ«كل المواد»، scope: {on(): المعروض موادي فقط، set(on)، n: [موادي، الكل]}، reset: الاختيار الأصلي، change(f)، pick(cid)} */
  HXC.open = o => {
    const box = document.createElement("div"), f = o.f; box.className = "hxc-in"; let ex = "", q = "";
    const lvAll = L2("كل المستويات", "All levels"), trAll = L2("كل الشعب", "All sections");
    const opts = { term: () => [["all", L2("كل الفصول", "All terms")], ...o.terms], year: () => [["all", L2("كل الأعوام", "All years")], ...o.years.map(y => [y, `<bdi dir="ltr">${esc(y)}</bdi>` + (y === o.nowYear ? " · " + L2("الحالي", "Current") : "")])],
      lvl: s => [["all", lvAll], ...s.levels.map(k => [k, esc(o.lvName(k))])], trk: s => [["all", trAll], ...s.tracks.map(t => [t, esc(t)])] };
    const field = (k, name, s) => { const l = opts[k](s), cur = l.find(x => x[0] === String(f[k])) || l[0], one = l.length < 2 || (k === "trk" && !s.tracks.length); return `<button type="button" class="hxc-f" data-fd="${k}" aria-expanded="${ex === k}" aria-label="${name}" ${one ? "disabled" : ""}><span>${k === "year" && cur[0] !== "all" ? `<bdi dir="ltr">${esc(cur[0])}</bdi>` : cur[1]}</span>${HX.icon("keyboard_arrow_up", "dn")}</button>`; };
    const menu = (keys, s) => keys.includes(ex) ? `<div class="hxc-o" role="group">${opts[ex](s).map(([k, t]) => `<button type="button" data-${ex}="${esc(k)}" aria-pressed="${String(f[ex]) === k}"><span>${t}</span>${String(f[ex]) === k ? HX.icon("check") : ""}</button>`).join("")}</div>` : "";
    const step = (n, t) => `<span class="hxc-l">${n}. ${t}</span>`;
    const draw = () => {
      const s = HXC.steps(o.all(), f, o.lv), nq = o.norm(q), list = q ? s.list.filter(c => o.norm(c.name).includes(nq)) : s.list, dirty = o.reset && ["year", "term", "lvl", "trk"].some(k => String(f[k]) !== String(o.reset[k]));
      const hit = document.activeElement && box.contains(document.activeElement) ? document.activeElement : null, sel = hit && (hit.dataset.fd ? `[data-fd="${hit.dataset.fd}"]` : hit.matches("input") ? "input" : ex ? `[data-fd="${ex}"]` : ""), pos = hit && hit.selectionStart;
      CM.html(box, `${o.scope ? `<div class="hxc-s" role="group" aria-label="المواد المعروضة">${[[1, L2("موادي في الجدول", "My timetable courses")], [0, L2("كل مواد القسم", "All department courses")]].map(([k, t], i) => `<button type="button" data-scope="${k}" aria-pressed="${o.scope.on() === !!k}">${t} <i>${o.scope.n[i]}</i></button>`).join("")}</div>` : ""}
        <div class="hxc-g"><div class="w">${step(1, L2("الترم الدراسي", "Term"))}<div class="hxc-2">${field("term", L2("الفصل الدراسي", "Term"), s)}${field("year", L2("العام الدراسي", "Academic year"), s)}</div></div>${menu(["term", "year"], s)}
        <div>${step(2, L2("المستوى", "Level"))}${field("lvl", L2("المستوى", "Level"), s)}</div><div>${step(3, L2("الشعبة", "Section"))}${field("trk", L2("الشعبة", "Section"), s)}</div>${menu(["lvl", "trk"], s)}</div>
        <div class="hxc-h">${step(4, L2("المادة", "Course"))}${dirty ? `<button type="button" class="hxc-x" data-clear>${L2("مسح الفلتر", "Clear filter")}</button>` : ""}</div>
        ${s.list.length > 8 || q ? `<label class="hxc-q">${HX.icon("search")}<input type="search" value="${esc(q)}" placeholder="ابحث باسم المادة" aria-label="ابحث عن مادة" autocomplete="off" data-no-i18n></label>` : ""}
        <div class="hxc-c">${o.any && s.list.length && !q ? `<button type="button" data-cid="" aria-pressed="${!o.cid}"><span><b>${L2("كل المواد", "All courses")} (${s.list.length})</b></span>${o.cid ? "" : HX.icon("check")}</button>` : ""}${list.map(c => { const on = String(c.id) === String(o.cid || ""); return `<button type="button" data-cid="${esc(c.id)}" aria-pressed="${on}"><span><b>${own(c.name)}</b><small>${esc(o.sub(c))}</small></span>${on ? HX.icon("check") : ""}</button>`; }).join("")}
        ${list.length ? "" : `<p class="hxc-n">${L2("لا مواد بهذا الاختيار. غيّر الترم أو المستوى.", "No courses match. Change the term or the level.")}</p>`}</div>`);
      if (sel) { const t = box.querySelector(sel); if (t) { t.focus({ preventScroll: true }); if (sel === "input") try { t.setSelectionRange(pos, pos); } catch (e) {} } }
    };
    draw();
    const d = HX.dialog({ title: L2("فلترة المقرر الدراسي", "Choose a course"), body: box }), el = d.el; el.classList.add("hxc");
    // مكانها تحت الزر الذي فتحها، وعلى الهاتف تحت الشريط العلوي بعرض الشاشة
    const place = () => { const b = o.from && o.from.isConnected ? o.from.getBoundingClientRect() : null, ph = innerWidth < 600, w = ph ? innerWidth - 16 : 360, top = b ? Math.max(8, Math.min(b.bottom + 8, innerHeight - 320)) : 60, x = ph || !b ? 8 : document.dir === "ltr" ? b.left : b.right - w;
      el.style.width = w + "px"; el.style.top = top + "px"; el.style.left = Math.max(8, Math.min(x, innerWidth - w - 8)) + "px"; el.style.maxHeight = innerHeight - top - 8 + "px"; };
    place(); addEventListener("resize", place); el.addEventListener("close", () => removeEventListener("resize", place));
    box.addEventListener("input", e => { if (e.target.matches("input")) { q = e.target.value; draw(); } });
    box.addEventListener("click", e => {
      const b = e.target.closest("button"), t = b && b.dataset; if (!b) return;
      if (t.fd) { ex = ex === t.fd ? "" : t.fd; return draw(); }
      if ("cid" in t) return void d.close().then(() => o.pick(t.cid));
      if ("clear" in t) { Object.assign(f, o.reset); ex = ""; } else if (t.scope) o.scope.set(t.scope === "1"); else { const k = ["term", "year", "lvl", "trk"].find(k => k in t); if (!k) return; f[k] = t[k]; draw(); ex = ""; }
      q = ""; HXC.steps(o.all(), f, o.lv); draw(); if (o.change) o.change(f);
    });
    return d;
  };
})();
