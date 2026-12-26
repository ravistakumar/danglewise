// The mobile, alive: every arm turns on its thread, and tips when its weights don't match any more.
import { art } from "../core/sheets.js";
const path = (l) => { const p = new Path2D(); l.forEach((q, i) => (i ? p.lineTo(...q) : p.moveTo(...q))); p.closePath(); return p; };
export class Scene {
  // "old" is the scene before a change. Everything glides from its old place, so nothing jumps.
  constructor(hung, old = null) {
    this.hung = hung; this.time = 0; this.gust = 0; this.falling = [];
    this.items = hung.nodes.map((n, i) => ({ n, i, gone: false, turn: 0, spin: 0, tip: 0, rock: 0, phase: i * 2.399, art: n.kind === "arm" ? null : [false, true].map((b) => art(n.figure, b).map((a) => { const p = new Path2D(); a.polys.forEach((l) => p.addPath(path(l))); return { p, color: a.color }; })), out: path(n.kind === "arm" ? n.arm.out : n.figure.out) }));
    this.of = new Map(this.items.map((i) => [i.n, i])); this.fresh = 0; if (old) this.follow(old); this.place();
  }
  follow(old) {
    const names = (s) => { const seen = {}; return new Map(s.items.map((o) => { const k = o.n.kind === "arm" ? "/arm" : o.n.figure.name; seen[k] = (seen[k] ?? 0) + 1; return [`${k} ${seen[k]}`, o]; })); }, was = names(old); let kick = 0;
    for (const [k, o] of names(this)) { const p = was.get(k); if (!p || old.hidden(p)) { o.born = true; kick++; continue; } o.from = { x: p.x, y: p.y, z: p.z, up: { ...p.up } }; if (o.n.kind === "arm") o.was = p.n.arm.length / o.n.arm.length; for (const q of ["turn", "spin", "tip", "rock", "phase"]) o[q] = p[q]; }
    this.fresh = 1; this.time = old.time; this.gust = old.gust; this.side = old.side; this.falling = old.falling; this.seen = old.seen; this.broad = old.broad;
    // It wobbles until it has found its balance again.
    if (kick || this.items.length !== old.items.length) for (const o of this.items) if (o.n.kind === "arm") o.rock += (o.i % 2 ? 1 : -1) * 0.9;
  }
  // The start of a present: everything comes down from the ceiling, crooked, and finds its balance.
  lower() { this.high = 1; for (const o of this.items) { o.turn = o.phase % 1.2; if (o.n.kind === "arm") { o.tip = o.i % 2 ? 0.5 : -0.45; o.rock = 0; } } this.place(); }
  weight(n) { const i = this.of.get(n); if (i.gone) return 0; return n.kind === "arm" ? n.arm.area + n.kids.reduce((s, k) => s + this.weight(k.node), 0) : n.total; }
  // The angle at which an arm comes to rest with what still hangs on it.
  rest(n) { let x = n.arm.area * (n.arm.x - n.x), y = n.arm.area * (n.hang - n.arm.y); for (const k of n.kids) { const w = this.weight(k.node); x += w * (k.x - n.x); y += w * (n.hang - k.y); } return Math.atan2(x, y); }
  blow(power = 1, side = 1) { this.gust = Math.min(2.2, this.gust + power); this.side = side; }
  step(dt) {
    this.fresh = Math.max(0, this.fresh - dt * 1.7); if (this.high) this.high = Math.max(0, this.high - dt * 0.55); this.time += dt; this.gust *= Math.exp(-dt * 0.8); const t = this.time; let chimes = 0;
    for (const o of this.items) {
      const arm = o.n.kind === "arm", breeze = Math.sin(t * 0.43 + o.phase) * 0.35 + Math.sin(t * 0.21 + o.phase * 1.7) * 0.3, wind = this.gust * (Math.sin(t * 1.3 + o.phase * 3) * 2.2 + (o.i % 2 ? 2.4 : -2.4) * (this.side ?? 1)) * (arm ? 0.55 : 1.3), was = Math.floor(o.turn / Math.PI + 0.5);
      o.spin += (breeze * (arm ? 0.5 : 0.8) + wind - (arm ? 0.5 : 0.7) * Math.sin(o.turn) - o.spin * 0.55) * dt; o.turn += o.spin * dt; if (Math.floor(o.turn / Math.PI + 0.5) !== was) chimes++;
      if (arm) { const goal = this.rest(o.n); o.rock += ((goal - o.tip) * 26 + Math.sin(t * 2.1 + o.phase) * this.gust * 1.1 - o.rock * 1.7) * dt; o.tip += o.rock * dt; }
    }
    for (const f of this.falling) { f.v += 420 * dt; f.y += f.v * dt; f.roll += f.w * dt; } this.falling = this.falling.filter((f) => f.y < 260); this.place(); return chimes;
  }
  place() { // where the thread of every piece ends, in cm: x to the right, y down, z towards us
    const go = (n, x, y, z, up) => { const o = this.of.get(n); Object.assign(o, { x, y, z, up }); if (!n.kids) return; const c = Math.cos(o.turn), s = Math.sin(o.turn), a = Math.cos(o.tip), b = Math.sin(o.tip); for (const k of n.kids) { const dx = k.x - n.x, dy = n.hang - k.y, u = dx * a - dy * b, v = dx * b + dy * a; const hx = x + u * c, hy = y + v, hz = z + u * s; go(k.node, hx, hy + k.thread, hz, { x: hx, y: hy, z: hz }); } }; go(this.hung.root, 0, 0, 0, { x: 0, y: -40, z: 0 });
    const m = this.fresh ** 3; if (m) for (const o of this.items) { if (!o.from) { const s = 14 * m; o.y += s; continue; } for (const k of ["x", "y", "z"]) { o[k] += (o.from[k] - o[k]) * m; o.up[k] += (o.from.up[k] - o.up[k]) * m; } }
  }
  hidden(o) { if (o.gone) return true; for (const a of this.hung.arms) if (a.kids.some((k) => k.node === o.n)) return this.hidden(this.of.get(a)); return false; }
  cut(o) { // everything below falls too
    const all = []; (function go(n) { all.push(n); n.kids?.forEach((k) => go(k.node)); })(o.n); for (const n of all) { const q = this.of.get(n); if (this.hidden(q)) continue; this.falling.push({ o: q, x: q.x, y: q.y, z: q.z, turn: q.turn, tip: q.tip, v: 0, roll: 0, w: (q.i % 2 ? 1 : -1) * (0.6 + (q.i % 3) * 0.5) }); } o.gone = true;
  }
  mend() { for (const o of this.items) o.gone = false; this.falling = []; }
  reach() { // how high and how low things are right now, in cm from the hook. A tipped arm swings up
    let up = -3, down = this.hung.tall; for (const o of this.items) { if (this.hidden(o)) continue; const s = 150 / (150 - o.z), y = o.y * s + o.z * 0.05; if (o.n.kind === "arm") for (const e of [-1, 1]) { const dx = (e * o.n.arm.length) / 2 - o.n.x; up = Math.min(up, y + dx * Math.sin(o.tip) - 1.5); down = Math.max(down, y + dx * Math.sin(o.tip) + 1); } else down = Math.max(down, y + (o.n.figure.top - o.n.figure.low) * s); }
    const now = this.seen ?? (this.seen = { up, down }); now.up += (up - now.up) * 0.06; now.down += (down - now.down) * 0.06; return now;
  }
  view(w, h, [left, top, right, bottom]) { const { up, down } = this.reach(), goal = this.hung.wide * 0.94 + 3, wide = (this.broad = this.broad ? this.broad + (goal - this.broad) * 0.08 : goal), tall = down - up + 1, k = Math.min((right - left) / wide, (bottom - top) / tall, h / 58); return { k, x: (left + right) / 2, y: top + Math.max(0, (bottom - top - tall * k) * 0.35) - up * k - (this.high ? this.high ** 3 * h * 1.1 : 0) }; }
  // Things nearer to us look a little bigger.
  flat(v, x, y, z) { const s = 150 / (150 - z); return [v.x + x * v.k * s, v.y + (y * s + z * 0.05) * v.k, s * v.k]; }
  // An arm that turns has a near end and a far end. This puts both exactly where their threads begin.
  bar(c, v, o) {
    const n = o.n, co = Math.cos(o.turn), si = Math.sin(o.turn), a = Math.cos(o.tip), b = Math.sin(o.tip), wide = 1 + ((o.was ?? 1) - 1) * this.fresh ** 3, grow = o.born ? 1 - this.fresh ** 3 : 1, at = (dx, dy) => { const u = dx * a - dy * b; return this.flat(v, o.x + u * co, o.y + dx * b + dy * a, o.z + u * si); };
    const ends = [n.kids[0], n.kids.at(-1)].map((k) => [k.x - n.x, n.hang - k.y]), [p, q] = ends.map((e) => at(...e)), o0 = at(0, 0), o1 = at(0, 1), Y = [o1[0] - o0[0], o1[1] - o0[1]], long = ends[1][0] - ends[0][0], more = ends[1][1] - ends[0][1], X = [0, 1].map((i) => (q[i] - p[i] - Y[i] * more) / long); if (Math.abs(X[0]) < 0.03 * v.k) X[0] = 0.03 * v.k * Math.sign(X[0] || 1);
    c.save(); c.translate(...[0, 1].map((i) => p[i] - X[i] * ends[0][0] - Y[i] * ends[0][1])); c.transform(X[0] * wide * grow, X[1] * wide * grow, -Y[0] * grow, -Y[1] * grow, 0, 0); c.translate(-n.x, -n.hang);
  }
  draw(c, v, wall) {
    const dark = parseInt(wall.slice(1), 16), light = ((dark >> 16) * 3 + ((dark >> 8) & 255) * 6 + (dark & 255)) / 2550 > 0.5, line = light ? "#1d243399" : "#ffffffaa";
    const shown = this.items.filter((o) => !this.hidden(o)), shade = (o, p, f) => { c.save(); c.translate(p[0], p[1]); const n = o.n; c.rotate(f ? f.roll : 0); const turn = Math.cos(f ? f.turn : o.turn), s = p[2]; c.scale(Math.abs(turn) < 0.03 ? 0.03 * Math.sign(turn || 1) : turn, 1); c.rotate(f ? f.tip : o.tip); const grow = o.born ? 1 - this.fresh ** 3 : 1; c.scale(s * grow * (1 + ((o.was ?? 1) - 1) * this.fresh ** 3), -s * grow); c.translate(n.kind === "arm" ? -n.x : -n.figure.x, n.kind === "arm" ? -n.hang : -n.figure.top); };
    // soft shadows on the wall behind
    c.save(); c.globalAlpha = light ? 0.1 : 0.2; c.fillStyle = "#000"; for (const o of shown) { shade(o, this.flat(v, o.x + 3.2, o.y + 3.5, 0)); c.fill(o.out); c.restore(); } c.restore();
    c.lineWidth = Math.max(1, v.k * 0.07); c.strokeStyle = line;
    const jobs = [...shown.map((o) => ({ o, z: o.z })), ...this.falling.map((f) => ({ o: f.o, f, z: f.z }))].sort((a, b) => a.z - b.z);
    for (const { o, f } of jobs) {
      const at = f ?? o; if (!f) { const a = this.flat(v, o.up.x, o.up.y, o.up.z), b = this.flat(v, o.x, o.y, o.z); c.beginPath(); if (o.n === this.hung.root) { a[1] = b[1] - (this.high ? 200 : 3) * v.k; c.save(); c.fillStyle = line.slice(0, 7); c.beginPath(); c.arc(a[0], a[1], Math.max(3, v.k * 0.3), 0, 7); c.fill(); c.restore(); c.beginPath(); } c.moveTo(a[0], o.n === this.hung.root ? a[1] : a[1] - 0.45 * v.k); c.lineTo(b[0], b[1]); c.stroke(); }
      const cos = Math.cos(at.turn); if (o.n.kind === "arm" && !f) this.bar(c, v, o); else shade(o, this.flat(v, at.x, at.y, at.z), f);
      if (o.n.kind === "arm") { c.fillStyle = o.n.color; c.fill(o.out); } else { c.fillStyle = "#fff"; c.fill(o.out); for (const a of o.art[cos < 0 ? 1 : 0]) { c.fillStyle = a.color; c.fill(a.p); } }
      c.fillStyle = `rgba(20,16,40,${0.28 * (1 - Math.abs(cos)) ** 1.3})`; c.fill(o.out); c.restore();
    }
  }
  pick(v, px, py) { // the figure under a finger, with some room around it
    let best = null; for (const o of this.items) { if (o.n.kind === "arm" || this.hidden(o)) continue; const p = this.flat(v, o.x, o.y, o.z), f = o.n.figure, y = p[1] + ((f.top - f.low) / 2) * p[2], r = Math.max((Math.max(f.w, f.h) / 2) * p[2], 26), d = Math.hypot(px - p[0], py - y); if (d < r && (!best || d / r < best.d)) best = { o, d: d / r }; } return best?.o ?? null;
  }
}
