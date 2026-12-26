// Works out a hanging mobile. Everything is cut from the same card, always two layers glued together. So the weight of a
// piece is simply its area, and it doesn't matter how heavy the card is.
import { cutline, outlines, weigh } from "./shapes.js";
const EDGE = 0.12, GAP = 0.6; // the white edge around a figure, and the smallest distance between two turning things, in cm
const HOLE = 0.4; // from the edge of an arm to the middle of a hole

export function figure(f) {
  const raw = f.parts.map((p) => ({ part: p, polys: outlines(p) })), all = raw.flatMap((r) => r.polys.flat()), x0 = Math.min(...all.map((q) => q[0])), x1 = Math.max(...all.map((q) => q[0])), y0 = Math.min(...all.map((q) => q[1])), y1 = Math.max(...all.map((q) => q[1])), k = (f.size - 2 * EDGE) / Math.max(x1 - x0, y1 - y0, 0.01);
  const art = raw.map((r) => ({ color: r.part.color, text: r.part.shape === "text", polys: r.polys.map((l) => l.map(([x, y]) => [(x - x0) * k, (y - y0) * k])) })), loops = cutline(art.flatMap((a) => a.polys), EDGE), bits = loops.filter((l) => l.area > 0.03);
  const w = weigh(bits.slice(0, 1).map((l) => l.loop)), out = bits[0].loop; // small windows inside a figure stay closed, because nobody wants to cut them
  let top = -Infinity, under = -Infinity; const ys = []; for (let i = 0, j = out.length - 1; i < out.length; j = i++) if (out[j][0] > w.x !== out[i][0] > w.x) ys.push(out[j][1] + ((w.x - out[j][0]) / (out[i][0] - out[j][0])) * (out[i][1] - out[j][1])); ys.sort((a, b) => b - a); [top, under] = [ys[0], ys[1]]; for (let i = 0; i + 1 < ys.length; i += 2) if (ys[i] - ys[i + 1] > 0.8 && ys[i] > w.y + 0.4) { [top, under] = [ys[i], ys[i + 1]]; break; } // the highest place that is solid enough to hold a thread
  return { name: f.name, art, out, bits: bits.length, area: w.area, x: w.x, y: w.y, top, grip: Math.min(2.5, top - under - 0.3), w: Math.max(...out.map((q) => q[0])) - Math.min(...out.map((q) => q[0])), h: Math.max(...out.map((q) => q[1])) - Math.min(...out.map((q) => q[1])), reach: Math.max(...out.map((q) => Math.abs(q[0] - w.x))), low: Math.min(...out.map((q) => q[1])), high: Math.max(...out.map((q) => q[1])) };
}
// An arm is a flat arch. Because its ends hang down, the weight sits below the thread that holds it, and that keeps it steady.
export function arm(length) {
  const half = length / 2, rise = 0.6 + length * 0.12, thick = 1.25 + length * 0.016, mid = (x) => rise * (1 - (x / half) ** 2), n = 60, end = half + 0.55, top = [], low = [];
  for (let i = 0; i <= n; i++) { const x = end * -Math.cos((i / n) * Math.PI), r = Math.max(0, 1 - Math.max(0, (Math.abs(x) - half + 0.15) / 0.7) ** 2) ** 0.5; top.push([x, mid(x) + (thick / 2) * r]); low.push([x, mid(x) - (thick / 2) * r]); }
  const out = [...low, ...top.reverse()], w = weigh([out]); return { length, out, area: w.area, x: w.x, y: w.y, above: (x) => mid(x) + thick / 2 - HOLE, below: (x) => mid(x) - thick / 2 + HOLE, low: Math.min(...out.map((q) => q[1])), high: Math.max(...out.map((q) => q[1])) };
}

// A node knows which rings of air it sweeps when it turns: from z0 to z1 below its thread's end, out to r.
function build(node, figures, ids, level) {
  if (typeof node === "string") { const f = figures.get(node), n = ids.figure++; return { kind: "figure", id: String(n + 1), figure: f, total: f.area, rings: [{ z0: 0 - (f.high - f.top), z1: f.top - f.low, r: f.reach }], deep: f.top - f.low }; }
  const id = String.fromCharCode(65 + ids.arm++), a = arm(node.arm), kids = node.hang.map((h) => ({ ...h, node: build(h.what, figures, ids, level + 1) })), n = kids.length;
  for (const [i, k] of kids.entries()) { k.x = ((k.at ?? (n === 1 ? 0.5 : i / (n - 1))) - 0.5) * a.length; k.y = a.below(k.x); }
  const total = a.area + kids.reduce((s, k) => s + k.node.total, 0), x = (a.area * a.x + kids.reduce((s, k) => s + k.node.total * k.x, 0)) / total, y = (a.area * a.y + kids.reduce((s, k) => s + k.node.total * k.y, 0)) / total, hang = a.above(x);
  lengths(kids, a);
  const rings = [{ z0: hang - a.high, z1: hang - a.low, r: Math.max(...a.out.map((q) => Math.abs(q[0] - x))) }];
  for (const k of kids) { const off = Math.abs(k.x - x), z = hang - k.y; rings.push({ z0: z, z1: z + k.thread, r: off }); for (const g of k.node.rings) rings.push({ z0: z + k.thread + g.z0, z1: z + k.thread + g.z1, r: off + g.r }); }
  return { kind: "arm", id, arm: a, color: node.color, kids, total, x, hang, steady: hang - y, level, rings, deep: Math.max(...rings.map((g) => g.z1)) };
}
// Chooses the thread lengths: as short as possible, but so that nothing touches when everything turns on its own.
function lengths(kids, a) {
  const least = kids.map((k) => Math.max(k.thread, k.y - a.low + 1 - Math.min(0, ...k.node.rings.map((g) => g.z0)))), sweep = (k, t) => [{ z0: k.y * -1, z1: t - k.y, r: 0.05 }, ...k.node.rings.map((g) => ({ z0: t - k.y + g.z0, z1: t - k.y + g.z1, r: g.r }))];
  const bump = (i, ti, j, tj) => { const d = Math.abs(kids[i].x - kids[j].x), A = sweep(kids[i], ti), B = sweep(kids[j], tj); return A.some((p) => B.some((q) => p.r + q.r + GAP > d && p.z0 < q.z1 + GAP && q.z0 < p.z1 + GAP)); };
  // Often nothing touches at the shortest lengths, and nothing can be better than that.
  if (!kids.some((_, i) => kids.some((_, j) => j < i && bump(i, least[i], j, least[j])))) { kids.forEach((k, i) => { k.thread = Math.round(least[i] * 2) / 2; k.bumps = false; }); return; }
  const orders = (l) => (l.length < 2 ? [l] : l.flatMap((v, i) => orders([...l.slice(0, i), ...l.slice(i + 1)]).map((o) => [v, ...o]))); let best = null;
  for (const order of orders(kids.map((_, i) => i))) { const t = []; let ok = true; for (const [n, i] of order.entries()) { let v = least[i]; while (v < 120 && order.slice(0, n).some((j) => bump(i, v, j, t[j]))) v += 0.5; if (v >= 120) { ok = false; break; } t[i] = v; } if (!ok) continue; const cost = Math.max(...kids.map((k, i) => t[i] - k.y + k.node.deep)) + t.reduce((p, q) => p + q, 0) * 0.01; if (!best || cost < best.cost) best = { t, cost }; }
  kids.forEach((k, i) => { k.thread = Math.round((best ? best.t[i] : least[i]) * 2) / 2; k.bumps = !best; });
}
export function hangUp(recipe, figures = new Map(recipe.figures.map((f) => [f.name, figure(f)]))) {
  const root = build(recipe.mobile, figures, { figure: 0, arm: 0 }, 0), nodes = []; (function walk(n) { nodes.push(n); n.kids?.forEach((k) => walk(k.node)); })(root);
  return { root, figures, nodes, arms: nodes.filter((n) => n.kind === "arm"), hung: nodes.filter((n) => n.kind === "figure"), tall: root.deep, wide: 2 * Math.max(...root.rings.map((r) => r.r)), grams: root.total * 2 * 0.02 };
}
