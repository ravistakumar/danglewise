// Lays all pieces out on as few pages as possible, and draws the pages in real size. The pages fit both A4 and Letter.
import { away } from "./shapes.js";
export const AREA = [19, 25.6]; // the printable part of a page, in cm
const G = 0.25, NX = Math.floor(AREA[0] / G), NY = Math.floor(AREA[1] / G);
// Every piece comes twice: the picture, and its mirror image for the other side.
export function pieces(hung) {
  const out = []; for (const n of hung.nodes) for (const back of [false, true]) { const loop = n.kind === "arm" ? n.arm.out : n.figure.out; out.push({ node: n, back, loop: back ? loop.map(([x, y]) => [-x, y]) : loop }); } return out;
}
function mask(loop, quarter) {
  const t = loop.map(([x, y]) => [[x, y], [-y, x], [-x, -y], [y, -x]][quarter]), x0 = Math.min(...t.map((p) => p[0])) - 0.2, y0 = Math.min(...t.map((p) => p[1])) - 0.2, w = Math.ceil((Math.max(...t.map((p) => p[0])) + 0.2 - x0) / G), h = Math.ceil((Math.max(...t.map((p) => p[1])) + 0.2 - y0) / G), cells = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (away(t, x0 + (i + 0.5) * G, y0 + (j + 0.5) * G) < 0.12 + G * 0.72) cells.push([i, j]);
  cells.sort((a, b) => Math.min(a[0], w - 1 - a[0], a[1], h - 1 - a[1]) - Math.min(b[0], w - 1 - b[0], b[1], h - 1 - b[1])); return { quarter, x0, y0, w, h, cells };
}
export function pack(hung) {
  const list = pieces(hung).map((p) => ({ ...p, turns: [0, 1, 2, 3].map((q) => mask(p.loop, q)).filter((m) => m.w <= NX && m.h <= NY) })), long = (p) => Math.max(...p.turns.map((m) => m.h)), size = (p) => p.turns[0].w * p.turns[0].h;
  // A few orders are tried, and the one that needs the least paper wins.
  let best = null; for (const order of [(a, b) => long(b) - long(a), (a, b) => size(b) - size(a), (a, b) => b.turns[0].cells.length - a.turns[0].cells.length]) { const pages = fill([...list].sort(order)), cost = pages.length * 1e4 + Math.max(...pages.at(-1).map((i) => i.y)); if (!best || cost < best.cost) best = { pages, cost }; }
  // A last page with only a few small pieces is a waste of card, so shuffle a little and try again.
  let seed = 11; const luck = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 40 && best.pages.length > 1 && best.pages.at(-1).length < 5; i++) { const by = new Map(list.map((p) => [p, long(p) * (0.6 + luck() * 0.8)])), pages = fill([...list].sort((a, b) => by.get(b) - by.get(a))), cost = pages.length * 1e4 + Math.max(...pages.at(-1).map((i) => i.y)); if (cost < best.cost) best = { pages, cost }; }
  return best.pages;
}
function fill(list) {
  const pages = [];
  const spot = (page, p) => { let best = null; for (const m of p.turns) { for (let j = 0; j <= NY - m.h && (!best || j + m.h <= best.end); j++) for (let i = 0; i <= NX - m.w; i++) { if (m.cells.some(([a, b]) => page.used[(j + b) * NX + i + a])) continue; const end = j + m.h, cost = end * 100 + i; if (!best || cost < best.cost) best = { m, i, j, end, cost }; break; } } return best; };
  for (const p of list) { let page = null, at = null; for (const g of pages) if ((at = spot(g, p))) { page = g; break; } if (!page) { page = { used: new Uint8Array(NX * NY), items: [] }; pages.push(page); at = spot(page, p); } for (const [a, b] of at.m.cells) page.used[(at.j + b) * NX + at.i + a] = 1; page.items.push({ node: p.node, back: p.back, quarter: at.m.quarter, x: at.i * G - at.m.x0, y: at.j * G - at.m.y0 }); }
  return pages.map((p) => p.items);
}
const f = (v) => String(Math.round(v * 1000) / 1000), d = (l) => `M${l.map((p) => `${f(p[0])} ${f(p[1])}`).join("L")}Z`, esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
// Words must stay readable on the mirrored side, unless they are the figure itself.
export function art(figure, back) { return figure.art.map((a) => { if (!back || !a.text || figure.art.length < 2) return a; const x = a.polys.flat().map((p) => p[0]), m = Math.min(...x) + Math.max(...x); return { ...a, polys: a.polys.map((l) => l.map((p) => [m - p[0], p[1]])) }; }); }
export function draw(node, back = false) { // one piece, upright, y going up
  if (node.kind === "arm") return `<path d="${d(node.arm.out)}" fill="${node.color}"/>`;
  return `<path d="${d(node.figure.out)}" fill="#fff"/>${art(node.figure, back).map((a) => `<path d="${a.polys.map(d).join("")}" fill="${a.color}"${a.polys.length > 1 ? ' fill-rule="nonzero"' : ""}/>`).join("")}`;
}
const bright = (c) => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * 3 + ((n >> 8) & 255) * 6 + (n & 255)) / 2550 > 0.55; };
export function pageSvg(items, number, count) {
  const body = items.map(({ node, back, quarter, x, y }) => {
    const arm = node.kind === "arm", ink = arm && !bright(node.color) ? "#fff" : "#1d2433", text = (s, tx, ty, size) => `<text transform="translate(${f(tx)} ${f(ty)}) scale(${back ? -1 : 1} -1)" font-size="${size}" text-anchor="middle" fill="${ink}">${esc(s)}</text>`;
    const dot = (hx, hy) => `<circle cx="${f(hx)}" cy="${f(hy)}" r=".13" fill="#fff" stroke="#1d2433" stroke-width=".04"/><circle cx="${f(hx)}" cy="${f(hy)}" r=".04"/>`;
    // Beside every lower hole: a tiny picture of what hangs there, or the letter of the arm.
    const label = (k) => { const far = 0.72, to = k.x > node.arm.x ? -1 : 1, tx = k.x + to * far, edge = Math.abs(k.x) > node.arm.length / 2 - 1, y = edge ? (node.arm.below(tx) + node.arm.above(tx)) / 2 : k.y + 0.12, g = k.node.figure; if (k.node.kind === "arm") return text(k.node.id, tx, y - 0.17, 0.5); const z = 0.8 / Math.max(g.w, g.h); return `<g transform="translate(${f(tx)} ${f(y)}) scale(${f(z)}) translate(${f(-g.x)} ${f(-(g.low + g.high) / 2)})">${draw(k.node, back)}<path d="${d(g.out)}" fill="none" stroke="#1d2433" stroke-width="${f(0.02 / z)}"/></g>`; };
    const marks = arm ? dot(node.x, node.hang) + node.kids.map((k) => dot(k.x, k.y) + label(k)).join("") + `<circle cx="${f(node.x + (node.x > 0 ? -0.62 : 0.62))}" cy="${f(node.hang)}" r=".33" fill="#1d2433" stroke="#fff" stroke-width=".04"/>${text(node.id, node.x + (node.x > 0 ? -0.62 : 0.62), node.hang - 0.16, 0.44).replace(/fill="[^"]*"/, 'fill="#fff"')}` : `<path d="M${f(node.figure.x)} ${f(node.figure.top - 0.18)}v.42" stroke="#1d2433" stroke-width=".06"/>`;
    return `<g transform="translate(${f(x)} ${f(y)}) rotate(${quarter * 90})${back ? " scale(-1 1)" : ""}">${draw(node, back)}<path d="${d(arm ? node.arm.out : node.figure.out)}" fill="none" stroke="#1d2433" stroke-width=".025"/>${marks}</g>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${AREA[0]} ${AREA[1] + 0.5}" width="${AREA[0]}cm" height="${AREA[1] + 0.5}cm" font-family="Avenir Next, Segoe UI, system-ui, sans-serif" font-weight="700"><g transform="translate(0 ${AREA[1]}) scale(1 -1)">${body}</g><text x="${AREA[0]}" y="${AREA[1] + 0.4}" text-anchor="end" font-size=".32" fill="#5d6679">danglewise, card ${number} of ${count}</text></svg>`;
}
// The place on an arm that is furthest from every thread, for its letter.
const clear = (n) => { let best = 0, room = 0; for (let u = -0.36; u <= 0.361; u += 0.04) { const at = u * n.arm.length, d = Math.min(Math.abs(at - n.x), ...n.kids.map((k) => Math.abs(at - k.x))); if (d > room + 1e-6) { room = d; best = at; } } return best; };
// Where everything hangs when it is still, seen from the front. y goes down here.
export function still(hung) { const out = []; (function go(n, x, y, thread) { out.push({ node: n, x, y, thread }); n.kids?.forEach((k) => go(k.node, x + k.x - n.x, y + n.hang - k.y + k.thread, k.thread)); })(hung.root, 0, 0, 4); return out; }
// The drawing that shows how to tie it all together, with the length of every thread.
export function planSvg(hung, width = 19, height = 15) {
  const all = still(hung), xs = all.flatMap(({ node: n, x }) => (n.kind === "arm" ? n.arm.out.map((p) => x + p[0] - n.x) : [x - n.figure.reach, x + n.figure.reach])), x0 = Math.min(...xs), x1 = Math.max(...xs), y1 = hung.tall, k = Math.min((width - 1) / (x1 - x0), (height - 0.6) / (y1 + 4)), X = (x) => (x - (x0 + x1) / 2) * k + width / 2, Y = (y) => (y + 4) * k + 0.3;
  const threads = all.map(({ x, y, thread }) => `<path d="M${f(X(x))} ${f(Y(y - thread))}V${f(Y(y))}" stroke="#1d2433" stroke-width=".04"/>`).join("");
  const things = all.map(({ node: n, x, y }) => `<g transform="translate(${f(X(x))} ${f(Y(y))}) scale(${f(k)} ${f(-k)}) translate(${f(-n.x || -n.figure?.x)} ${f(-(n.kind === "arm" ? n.hang : n.figure.top))})">${draw(n)}<path d="${d(n.kind === "arm" ? n.arm.out : n.figure.out)}" fill="none" stroke="#1d2433" stroke-width="${f(0.03 / k)}"/></g>`).join("");
  const tag = (x, y, s, dark) => `<g transform="translate(${f(x)} ${f(y)})"><rect x="${f(-0.17 * s.length - 0.08)}" y="-.27" width="${f(0.34 * s.length + 0.16)}" height=".54" rx=".27" fill="${dark ? "#1d2433" : "#fff"}" stroke="#1d2433" stroke-width=".03"/><text y=".14" text-anchor="middle" font-size=".4" fill="${dark ? "#fff" : "#1d2433"}">${s}</text></g>`;
  const tags = all.map(({ node: n, x, y, thread }, i) => (i ? tag(X(x), Y(y - thread / 2), `${thread}`) : "") + (n.kind === "arm" ? ((u) => tag(X(x + u - n.x), Y(y + n.hang - (n.arm.above(u) + n.arm.below(u)) / 2), n.id, true))(clear(n)) : "")).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}cm" height="${height}cm" font-family="Avenir Next, Segoe UI, system-ui, sans-serif" font-weight="700">${threads}${things}${tags}</svg>`;
}
