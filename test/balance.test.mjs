import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { parseRecipe } from "../src/core/recipe.js";
import { hangUp } from "../src/core/mobile.js";
import { judge } from "../src/core/report.js";
import { AREA, pack } from "../src/core/sheets.js";
import { Scene } from "../src/web/scene.js";

globalThis.Path2D ??= class { moveTo() {} lineTo() {} closePath() {} addPath() {} };
const dir = new URL("../examples/", import.meta.url), examples = fs.readdirSync(dir).map((f) => [f, parseRecipe(fs.readFileSync(new URL(f, dir), "utf8"))]);
// Weight and middle of a piece, measured again from its cutting line alone.
const measure = (l) => { let a = 0, x = 0; l.forEach((p, i) => { const q = l[(i + 1) % l.length], c = p[0] * q[1] - q[0] * p[1]; a += c / 2; x += ((p[0] + q[0]) * c) / 6; }); return { a: Math.abs(a), x: x / a }; };
const inside = (l, x, y) => { let hit = false; l.forEach((p, i) => { const q = l[(i + 1) % l.length]; if (p[1] > y !== q[1] > y && x < p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0])) hit = !hit; }); return hit; };
const weight = (n) => (n.kind === "figure" ? measure(n.figure.out).a : measure(n.arm.out).a + n.kids.reduce((s, k) => s + weight(k.node), 0));

for (const [file, recipe] of examples) {
  const hung = hangUp(recipe);
  test(`${file}: works, and both sides of every arm weigh the same`, () => {
    assert.deepEqual(judge(recipe, hung).problems, []);
    for (const n of hung.arms) { const m = measure(n.arm.out); let pull = m.a * (m.x - n.x), all = m.a; for (const k of n.kids) { const w = weight(k.node); pull += w * (k.x - n.x); all += w; } assert.ok(Math.abs(pull / all) < 0.03, `${n.id} is off by ${(pull / all).toFixed(3)} cm`); }
  });
  test(`${file}: every thread is above the middle of its figure and on card`, () => {
    for (const n of hung.hung) { const f = n.figure; assert.ok(Math.abs(measure(f.out).x - f.x) < 0.05, f.name); for (const y of [0.1, 0.4]) assert.ok(inside(f.out, f.x, f.top - y), f.name); }
    for (const n of hung.arms) for (const [x, y] of [[n.x, n.hang], ...n.kids.map((k) => [k.x, k.y])]) assert.ok(inside(n.arm.out, x, y), n.id);
  });
  test(`${file}: nothing touches, whichever way everything turns`, () => {
    const s = new Scene(hung); let seed = 7; const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let round = 0; round < 60; round++) {
      for (const o of s.items) o.turn = random() * 7; s.place();
      const dots = s.items.map((o) => { const n = o.n, l = n.kind === "arm" ? n.arm.out : n.figure.out, step = Math.max(1, Math.floor(l.length / 40)), px = n.kind === "arm" ? n.x : n.figure.x, py = n.kind === "arm" ? n.hang : n.figure.top; return l.filter((_, i) => i % step === 0).map(([x, y]) => [o.x + (x - px) * Math.cos(o.turn), o.y + py - y, o.z + (x - px) * Math.sin(o.turn)]); });
      dots.forEach((a, i) => dots.slice(i + 1).forEach((b, j) => { for (const p of a) for (const q of b) assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) > 0.3, `pieces ${i} and ${i + j + 1} touch`); }));
    }
  });
  test(`${file}: every piece is printed twice, on the page, without overlaps`, () => {
    const pages = pack(hung); assert.equal(pages.flat().length, hung.nodes.length * 2);
    for (const page of pages) {
      const loops = page.map((i) => (i.node.kind === "arm" ? i.node.arm.out : i.node.figure.out).map(([x, y]) => (i.back ? [-x, y] : [x, y])).map(([x, y]) => [[x, y], [-y, x], [-x, -y], [y, -x]][i.quarter]).map(([x, y]) => [x + i.x, y + i.y]));
      for (const l of loops) { for (const [x, y] of l) assert.ok(x >= 0 && y >= 0 && x <= AREA[0] && y <= AREA[1]); for (const o of loops) if (o !== l) assert.ok(!l.some(([x, y]) => inside(o, x, y))); }
    }
  });
}
test("cutting something off tips the mobile, and hanging it back levels it", () => {
  const s = new Scene(hangUp(examples.find(([f]) => f === "whale.json")[1])), root = s.hung.root, settle = () => { for (let i = 0; i < 3000; i++) s.step(0.02); };
  assert.ok(Math.abs(s.rest(root)) < 0.01); s.cut(s.items.find((o) => o.n.kind === "figure" && o.n.figure.name === "whale")); settle();
  assert.ok(Math.abs(s.of.get(root).tip) > 0.5); s.mend(); settle(); assert.ok(Math.abs(s.of.get(root).tip) < 0.02);
});
test("problems are explained", () => {
  const ball = (name, size, ...more) => ({ name, size, parts: [{ shape: "oval", size: [5, 5], at: [0, 0], color: "#e4572e" }, ...more] }), ask = (figures, mobile) => { const r = parseRecipe({ figures, mobile }); return judge(r).problems.join(" "); };
  assert.match(ask([ball("a", 14), ball("b", 3)], { arm: 7, hang: ["a", "b"] }), /so heavy/);
  assert.match(ask([ball("a", 5, { shape: "box", size: [1, 1], at: [8, 0], color: "#e4572e" }), ball("b", 5)], { arm: 14, hang: ["a", "b"] }), /"a" falls into 2 pieces/);
  assert.match(ask([{ name: "hook", size: 8, parts: [{ shape: "box", size: [1, 8], at: [0, 0], color: "#e4572e" }, { shape: "box", size: [7, 1], at: [3.5, -3.5], color: "#e4572e" }] }, ball("b", 5)], { arm: 14, hang: ["b", "hook"] }), /"hook" would tip over/);
});
test("a crowded arm gets advice that works", () => {
  const fig = (name, size) => ({ name, size, parts: [{ shape: "oval", size: [5, 5], at: [0, 0], color: "#e4572e" }] });
  const crowd = (a, b, c) => parseRecipe({ figures: [fig("big", 12), fig("small", 7)], mobile: { arm: a, hang: ["big", { arm: b, hang: ["small", "small"] }, { arm: c, hang: ["small", "small"] }] } });
  const said = judge(crowd(24, 20, 20)).problems.find((p) => /bump/.test(p)), to = said.match(/shorter \((\d+) and (\d+) cm/);
  assert.match(said, /as long as it can be/); assert.ok(!judge(crowd(24, +to[1], +to[2])).problems.some((p) => /bump/.test(p)));
});
