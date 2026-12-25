// Every figure is made of simple shapes. Here each one becomes a list of points, in centimetres, with y going up.
import { strokes } from "./font.js";
export const SHAPES = ["oval", "box", "triangle", "star", "heart", "drop", "moon", "half", "polygon", "line", "text"];
const TAU = Math.PI * 2, around = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * TAU, i));
function capsule(x0, y0, x1, y1, thick) { const a = Math.atan2(y1 - y0, x1 - x0), r = thick / 2, out = []; for (let i = 0; i <= 8; i++) { const t = a - Math.PI / 2 + (i / 8) * Math.PI; out.push([x1 + r * Math.cos(t), y1 + r * Math.sin(t)]); } for (let i = 0; i <= 8; i++) { const t = a + Math.PI / 2 + (i / 8) * Math.PI; out.push([x0 + r * Math.cos(t), y0 + r * Math.sin(t)]); } return out; }
// Shapes that fit in a box from -1 to 1. They are stretched to the size of the part.
const UNIT = {
  oval: () => around(64, (t) => [Math.cos(t), Math.sin(t)]),
  box: () => { const r = 0.18; return [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sy], q) => Array.from({ length: 5 }, (_, i) => { const t = (q + i / 4) * (Math.PI / 2); return [sx * (1 - r) + r * Math.cos(t), sy * (1 - r) + r * Math.sin(t)]; })); },
  triangle: () => [[0, 1], [-1, -1], [1, -1]],
  star: () => around(10, (t, i) => { const r = i % 2 ? 0.45 : 1; return [(r * Math.sin(t)) / 0.951, (r * Math.cos(t) - 0.0955) / 0.9045]; }),
  heart: () => around(48, (t) => [(16 * Math.sin(t) ** 3) / 16, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5) / 14.5]),
  drop: () => around(40, (t) => [Math.sin(t) * Math.sin(t / 2) * 1.299, Math.cos(t)]),
  moon: () => [...Array.from({ length: 25 }, (_, i) => { const t = Math.PI / 2 + (i / 24) * Math.PI; return [Math.cos(t) * 2 + 1, Math.sin(t)]; }), ...Array.from({ length: 23 }, (_, i) => { const t = -Math.PI / 2 - ((i + 1) / 24) * Math.PI; return [Math.cos(t) * 1.1 + 1, Math.sin(t)]; })],
  half: () => Array.from({ length: 25 }, (_, i) => { const t = (i / 24) * Math.PI; return [Math.cos(t), Math.sin(t) * 2 - 1]; }),
};
// A line with corners becomes a flowing curve through the same points.
const soft = (l) => (l.length < 3 ? l : l.slice(1).flatMap((q, i) => { const p = l[i], o = l[i - 1] ?? p, r = l[i + 2] ?? q; return [0, 0.2, 0.4, 0.6, 0.8].map((t) => [0, 1].map((k) => 0.5 * (2 * p[k] + (q[k] - o[k]) * t + (2 * o[k] - 5 * p[k] + 4 * q[k] - r[k]) * t * t + (3 * p[k] - o[k] - 3 * q[k] + r[k]) * t ** 3))); }).concat([l.at(-1)]));
// One part can give several outlines, for example one for each stroke of a letter.
export function outlines(p) {
  const [w, h] = p.size, a = (-p.turn * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), place = (l) => l.map(([x, y]) => [p.at[0] + x * c - y * s, p.at[1] + x * s + y * c]);
  if (p.shape === "polygon") return [place(p.points)];
  if (p.shape === "line") { const l = soft(p.points); return l.slice(1).map((q, i) => place(capsule(...l[i], ...q, p.thick))); }
  if (p.shape === "text") return strokes(p.text, w, h).map((q) => place(capsule(...q.line, Math.max(q.thick, 0.12))));
  return [place(UNIT[p.shape]().map(([x, y]) => [(x * w) / 2, (y * h) / 2]))];
}
// How far a point is from an outline: negative inside.
export function away(poly, x, y) {
  let d = Infinity, inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j], [bx, by] = poly[i], ex = bx - ax, ey = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1)));
    d = Math.min(d, (x - ax - t * ex) ** 2 + (y - ay - t * ey) ** 2); if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside ? -Math.sqrt(d) : Math.sqrt(d);
}
// Lowers f to the distance from one outline, minus "edge" (negative inside). Exact close to the line that will be cut, and cut off further away, because only that line matters.
function press(f, nx, p, [i0, i1, j0, j1], x0, y0, step, edge) {
  const w = i1 - i0, reach = Math.abs(edge) + step * 2; if (w < 1 || j1 <= j0) return;
  const near = new Float64Array(w * (j1 - j0)).fill(reach * reach), hits = Array.from({ length: j1 - j0 }, () => []);
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, ay] = p[j], [bx, by] = p[i], ex = bx - ax, ey = by - ay, l = ex * ex + ey * ey || 1;
    for (let v = Math.max(j0, Math.floor((Math.min(ay, by) - reach - y0) / step)); v < Math.min(j1, Math.ceil((Math.max(ay, by) + reach - y0) / step) + 1); v++) {
      const y = y0 + v * step; if (ay > y !== by > y) hits[v - j0].push((ex * (y - ay)) / ey + ax);
      let s = 0, e = 1; if (ey) { s = (y - reach - ay) / ey; e = (y + reach - ay) / ey; if (s > e) [s, e] = [e, s]; s = Math.max(0, Math.min(1, s)); e = Math.max(0, Math.min(1, e)); } // the piece of this side that is near this row
      const xa = ax + ex * s, xb = ax + ex * e, to = Math.min(i1, Math.ceil((Math.max(xa, xb) + reach - x0) / step) + 1);
      for (let u = Math.max(i0, Math.floor((Math.min(xa, xb) - reach - x0) / step)); u < to; u++) { const x = x0 + u * step, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / l)), q = (x - ax - t * ex) ** 2 + (y - ay - t * ey) ** 2, k = (v - j0) * w + u - i0; if (q < near[k]) near[k] = q; }
    }
  }
  for (let v = j0; v < j1; v++) { const h = hits[v - j0].sort((a, b) => a - b); let n = 0; for (let u = i0; u < i1; u++) { while (n < h.length && h[n] <= x0 + u * step) n++; const d = Math.sqrt(near[(v - j0) * w + u - i0]), z = (n % 2 ? -d : d) - edge, k = v * nx + u; if (z < f[k]) f[k] = z; } }
}
// The line to cut along: all shapes together with a thin white edge. Returns the loops, biggest first, and holes with a negative area.
export function cutline(polys, edge) {
  const step = 0.1, boxes = polys.map((p) => [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))]), pad = edge + step * 2;
  const x0 = Math.min(...boxes.map((b) => b[0])) - pad, y0 = Math.min(...boxes.map((b) => b[1])) - pad, nx = Math.ceil((Math.max(...boxes.map((b) => b[2])) + pad - x0) / step) + 1, ny = Math.ceil((Math.max(...boxes.map((b) => b[3])) + pad - y0) / step) + 1, f = new Float64Array(nx * ny).fill(1);
  polys.forEach((p, k) => { const [a, b, c, d] = boxes[k]; press(f, nx, p, [Math.max(0, Math.floor((a - pad - x0) / step)), Math.min(nx, Math.ceil((c + pad - x0) / step) + 1), Math.max(0, Math.floor((b - pad - y0) / step)), Math.min(ny, Math.ceil((d + pad - y0) / step) + 1)], x0, y0, step, edge); });
  for (let k = 0; k < f.length; k++) if (Math.abs(f[k]) < 1e-9) f[k] = 1e-9;
  // Walk along the edge of the grid's inside, keeping the inside on the left.
  const next = new Map(), pts = new Map(), pt = (a, b) => { const k = a < b ? a * nx * ny + b : b * nx * ny + a; if (!pts.has(k)) { const t = f[a] / (f[a] - f[b]), ax = a % nx, ay = (a - ax) / nx, bx = b % nx, by = (b - bx) / nx; pts.set(k, [x0 + (ax + (bx - ax) * t) * step, y0 + (ay + (by - ay) * t) * step]); } return k; };
  const TABLE = { 1: [[3, 0]], 2: [[0, 1]], 3: [[3, 1]], 4: [[1, 2]], 5: [[3, 0], [1, 2]], 6: [[0, 2]], 7: [[3, 2]], 8: [[2, 3]], 9: [[2, 0]], 10: [[0, 1], [2, 3]], 11: [[2, 1]], 12: [[1, 3]], 13: [[1, 0]], 14: [[0, 3]] };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, c = [a, a + 1, a + 1 + nx, a + nx], m = c.reduce((s, k, q) => s + (f[k] < 0 ? 1 << q : 0), 0); for (const [p, q] of TABLE[m] ?? []) next.set(pt(c[q], c[(q + 1) % 4]), pt(c[p], c[(p + 1) % 4])); }
  const loops = []; while (next.size) { const loop = []; let k = next.keys().next().value; while (next.has(k)) { loop.push(pts.get(k)); const n = next.get(k); next.delete(k); k = n; } if (loop.length > 5) loops.push(loop); }
  const l = loops.map((loop) => ({ loop, ...weigh([loop]) })); const sign = Math.sign(l.reduce((a, b) => (Math.abs(b.area) > Math.abs(a.area) ? b : a), { area: 0 }).area) || 1;
  return l.map((o) => ({ ...o, area: o.area * sign })).sort((a, b) => b.area - a.area);
}
// Area and centre of weight of loops, holes included.
export function weigh(loops) {
  let area = 0, x = 0, y = 0;
  for (const p of loops) for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const c = p[j][0] * p[i][1] - p[i][0] * p[j][1]; area += c / 2; x += ((p[j][0] + p[i][0]) * c) / 6; y += ((p[j][1] + p[i][1]) * c) / 6; }
  return { area, x: x / area, y: y / area };
}
