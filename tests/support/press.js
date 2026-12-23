// Presses every visible control of a screen, one at a time from a fresh copy of it, and reports the ones a person
// would call broken: nothing happens (dead), or something else sits on top of them (covered).
const LIST = "button,a[href],[role=button],[role=tab],[role=menuitem],summary,select,input:not([type=hidden]),textarea";

// Runs in the page: the visible, enabled controls inside `within`, with a readable name for each.
const collect = ({ LIST, within }) => {
  const roots = [...document.querySelectorAll(within)], seen = new Set();
  return roots.flatMap(r => [...r.querySelectorAll(LIST)]).filter(e => !seen.has(e) && seen.add(e)).map((e, i) => {
    e.dataset.press = i;
    const vis = e.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true }) && e.getBoundingClientRect().width > 1;
    const chosen = e.matches('[aria-pressed=true],[aria-selected=true],[aria-current],[aria-checked=true],.on');
    return { i, vis: vis && !e.disabled && e.tabIndex > -2, chosen, field: e.matches("input,select,textarea"), name: `${e.tagName.toLowerCase()}${e.id ? "#" + e.id : ""} «${(e.getAttribute("aria-label") || e.innerText || e.placeholder || "").replace(/\s+/g, " ").trim().slice(0, 40)}»` };
  }).filter(x => x.vis);
};
const snap = mute => { const c = document.documentElement.cloneNode(true); if (mute) c.querySelectorAll(mute).forEach(e => e.remove()); c.querySelectorAll("[data-press]").forEach(e => e.removeAttribute("data-press"));
  return c.outerHTML + location.href + JSON.stringify(history.state) + [...document.querySelectorAll("input,select,textarea")].map(e => e.value + e.checked).join() + (document.activeElement && document.activeElement.matches("input,textarea,select") ? "typing" : ""); };

async function pressAll(page, { screen, skip, mute = "", within = "body", calls = [], errors = [] }) {
  const out = { dead: [], covered: [], errors: [], pressed: 0, noisy: false };
  let opened = 0; const other = p => { opened++; p.close().catch(() => {}); };
  page.context().on("page", other); page.on("filechooser", () => { opened++; }); page.on("dialog", d => { if (d.type() === "beforeunload") return d.accept().catch(() => {}); opened++; d.dismiss().catch(() => {}); }); page.on("download", () => { opened++; });
  await screen(page); await page.waitForTimeout(200); const all = await page.evaluate(collect, { LIST, within });
  // Waits until the screen stops changing; one that never does would hide dead buttons, so the caller must know.
  const settle = async () => { let a = await page.evaluate(snap, mute); for (let i = 0; i < 25; i++) { await page.waitForTimeout(160); const b = await page.evaluate(snap, mute); if (a === b) return; a = b; } out.noisy = true; };
  for (const c of all) {
    if (skip && skip.test(c.name)) continue;
    await screen(page); await settle();
    const left = await page.evaluate(collect, { LIST, within }); const now = left.find(x => x.i === c.i && x.name === c.name) || left.find(x => x.name === c.name); if (!now) continue;
    const at = await page.evaluate(i => { const e = document.querySelector(`[data-press="${i}"]`); e.scrollIntoView({ block: "center", inline: "center", behavior: "instant" }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, h = document.elementFromPoint(x, y);
      const lb = e.closest("label") || (e.id && document.querySelector(`label[for="${CSS.escape(e.id)}"]`)); return { x, y, hit: !!h && (e === h || e.contains(h) || (!!lb && lb.contains(h))), by: h ? h.tagName.toLowerCase() + "." + h.className : "off screen" }; }, now.i);
    if (!at.hit) { out.covered.push(`${c.name} by ${at.by}`); continue; }
    const before = await page.evaluate(snap, mute), n = calls.length, o = opened, er = errors.length;
    await page.mouse.click(at.x, at.y); await page.waitForTimeout(260); out.pressed++;
    let after = await page.evaluate(snap, mute).catch(() => "left the page");
    // Some answers arrive a moment later (a scroll that ends in a focused field, numbers fetched again)
    for (let i = 0; i < 6 && after === before && calls.length === n && opened === o && !c.chosen && !c.field; i++) { await page.waitForTimeout(150); after = await page.evaluate(snap, mute).catch(() => "left the page"); }
    if (after === before && calls.length === n && opened === o && !c.chosen && !c.field) out.dead.push(c.name);
    if (errors.length > er) out.errors.push(`${c.name}: ${errors[er]}`);
  }
  page.context().off("page", other);
  return out;
}
module.exports = { pressAll };
