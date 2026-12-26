// "Make one for somebody": who it is for, what hangs there, a message, and the colors.
import { MOST, WALLS, PAINTS, clean, spelled } from "../core/yours.js";
import { THINGS } from "../core/things.js";
import { outlines } from "../core/shapes.js";
const TABS = { who: ["👤", "Who"], things: ["🐳", "Things"], note: ["✉️", "Message"], colors: ["🎨", "Colors"] };
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
// A small picture of a thing, from the same shapes that are printed.
export function thingSvg(key) {
  const l = THINGS[key].parts.map((p) => ({ color: p.color, polys: outlines({ turn: 0, size: [0, 0], at: [0, 0], ...p }) })), all = l.flatMap((a) => a.polys.flat()), xs = all.map((q) => q[0]), ys = all.map((q) => -q[1]), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x, h = Math.max(...ys) - y, s = Math.max(w, h) * 1.06, d = (o) => `M${o.map(([a, b]) => `${a.toFixed(2)} ${(-b).toFixed(2)}`).join("L")}Z`;
  return `<svg viewBox="${(x + w / 2 - s / 2).toFixed(2)} ${(y + h / 2 - s / 2).toFixed(2)} ${s.toFixed(2)} ${s.toFixed(2)}" aria-hidden="true">${l.map((a) => `<path fill="${a.color}" d="${a.polys.map(d).join("")}"/>`).join("")}</svg>`;
}
export function maker({ box, show, full }) {
  let d = clean({}), tab = "who", typing; const order = Object.keys(TABS);
  const change = (next, slow = false) => { d = { ...d, ...next }; clearTimeout(typing); if (slow) typing = setTimeout(() => show(d, tab), 140); else show(d, tab); };
  const field = (label, key, hold) => { const long = key === "note", f = el(long ? "textarea" : "input", { ...(long ? { rows: 2 } : { type: "text" }), maxLength: MOST[key], value: d[key], placeholder: hold, autocomplete: "off", enterKeyHint: "done", oninput: () => { if (key === "to") tell(f.value); change({ [key]: f.value }, true); }, onkeydown: (e) => { if (e.key === "Enter") { e.preventDefault(); f.blur(); } } }); f.setAttribute("aria-label", label); return f; };
  const why = el("p", { className: "why" }), tell = (v) => { why.textContent = v.trim() && !spelled(v) ? "I can't cut out these letters yet, but their name goes on top." : spelled(v).replace(/ /g, "").length > 5 ? "A long name hangs on one cloud." : "Every letter hangs on its own thread."; };
  const pick = (on, label, act, ...kids) => { const b = el("button", { type: "button", className: "pick", title: label, onclick: act }, ...kids); b.setAttribute("aria-label", label); if (on !== null) b.setAttribute("aria-pressed", String(on)); return b; };
  const rows = {
    who: () => { tell(d.to); return [el("div", { className: "row who" }, el("label", {}, "For", field("Who is it for?", "to", "Maya")), el("label", {}, "from", field("Who is it from?", "by", "you"))), why]; },
    things: () => [el("div", { className: "things" }, ...Object.keys(THINGS).map((k) => { const n = d.things.filter((t) => t === k).length, b = pick(null, `Hang up a ${k}`, () => { if (d.things.length >= MOST.things) { full(); return; } const at = box.querySelector(".things").scrollLeft; change({ things: [...d.things, k] }); draw(); box.querySelector(".things").scrollLeft = at; }); b.innerHTML = thingSvg(k) + (n ? `<i>${n}</i>` : ""); return b; }))],
    note: () => [field("Your message", "note", "Sleep tight, little one."), el("div", { className: "row ideas" }, ...["Happy birthday!", "I miss you.", "You hold us all together."].map((t) => pick(d.note === t, t, () => { change({ note: t }); draw(); }, t)))],
    colors: () => [el("div", { className: "row paints" }, ...Object.entries(PAINTS).map(([k, l]) => { const b = pick(d.paint === k, `${k} letters`, () => { change({ paint: k }); draw(); }, ...l.slice(0, 5).map((c) => { const i = el("b"); i.style.background = c; return i; })); return b; })), el("div", { className: "row walls" }, ...WALLS.map((c, i) => { const b = pick(d.wall === c, `wall ${i + 1}`, () => { change({ wall: c }); draw(); }); b.style.background = c; return b; }))],
  };
  function draw() {
    const tabs = el("div", { className: "tabs" }); tabs.setAttribute("role", "tablist");
    for (const [k, [icon, name]] of Object.entries(TABS)) { const b = el("button", { type: "button", onclick: () => go(k) }, el("span", { textContent: icon }), name); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(tab === k)); tabs.append(b); }
    box.replaceChildren(tabs, el("div", { className: `tray at-${tab}` }, ...rows[tab]()));
  }
  const now = () => { if (typing) { clearTimeout(typing); typing = 0; show(d, tab); } }, go = (k) => { now(); tab = k; draw(); show(d, tab); };
  return {
    // Every step leads on to the next one, so nobody misses a part.
    next() { const to = order[order.indexOf(tab) + 1]; if (!to) return false; go(to); return true; }, get last() { return tab === order.at(-1); }, get data() { return d; },
    start(old) { d = clean(old ?? { things: ["moon", "star"] }); tab = "who"; box.hidden = false; draw(); show(d, tab); },
    // Something was cut off the mobile itself.
    off(name) { const i = d.things.lastIndexOf(name); if (i < 0) return false; d = { ...d, things: d.things.filter((_, j) => j !== i) }; if (tab === "things") { const at = box.querySelector(".things").scrollLeft; draw(); box.querySelector(".things").scrollLeft = at; } return true; },
    again: () => show(d, tab), done() { now(); box.hidden = true; return clean(d); }, leave() { clearTimeout(typing); box.hidden = true; },
  };
}
