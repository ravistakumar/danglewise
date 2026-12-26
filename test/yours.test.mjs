import test from "node:test";
import assert from "node:assert/strict";
import { design, clean, spelled, hello, SAMPLE, MOST, WALLS, PAINTS } from "../src/core/yours.js";
import { THINGS } from "../src/core/things.js";
import { hangUp } from "../src/core/mobile.js";
import { judge } from "../src/core/report.js";
const K = Object.keys(THINGS);

test("every thing hangs well by itself and in pairs", () => { for (const a of K) for (const things of [[a], [a, a]]) { const r = design({ things }); assert.ok(r.report.works, `${a}: ${r.report.problems}`); } });
test("names of every length hang level with nothing, a few and six things", () => {
  let n = 0; for (const to of ["", "J", "Jo", "Mia", "Maya", "Oscar", "Grandma", "Bartholomew", "Zoë", "Anne Marie", "WWWWW", "IIIII"]) for (const many of [0, 1, 2, 3, 4, 6]) {
    const things = Array.from({ length: many }, (_, i) => K[(n++ * 7 + i * 5) % K.length]), r = design({ to, things }); assert.ok(r.report.works, `${to} ${things}: ${r.report.problems}`); assert.ok(r.report.tall < 80 && r.report.wide < 60);
    assert.equal(r.hung.hung.filter((h) => K.includes(h.figure.name)).length >= many, true);
  }
});
test("the name is there to read, letter by letter or on a cloud", () => {
  const read = (to) => design({ to, things: ["moon"] }).recipe.figures.filter((f) => !K.includes(f.name)).flatMap((f) => f.parts.filter((p) => p.shape === "text").map((p) => p.text));
  assert.deepEqual(read("Zoë"), ["Z", "O", "E"]); assert.deepEqual(read("Al Bo"), ["A", "L", "B", "O"]); assert.deepEqual(read("Grandma"), ["GRANDMA"]); assert.deepEqual(read("美咲"), []); assert.equal(spelled("美咲"), "");
});
test("whatever a link says, something hangs", () => {
  for (const d of [null, 4, [], {}, { to: 5, things: "whale" }, { things: ["toString", "__proto__", "whale"] }, { to: "x".repeat(99), by: "\u202e", note: "🎂".repeat(400), things: Array(50).fill("cat"), wall: "red", paint: "constructor" }]) { const c = clean(d), r = design(d); assert.ok(r.report.works); assert.ok([...c.to].length <= MOST.to && [...c.note].length <= MOST.note && c.things.length <= MOST.things); assert.ok(WALLS.includes(c.wall) && Object.hasOwn(PAINTS, c.paint)); }
});
test("the first one, and what a friend reads", () => { assert.ok(design(SAMPLE).report.works); assert.equal(hello({ to: "Maya", by: "Dad" }), "Maya, Dad made you a mobile."); assert.equal(hello({ to: "", by: "" }), "Somebody made you a mobile."); });
test("the same choices always hang the same way, and a printed one is the same mobile", () => { const d = { to: "Oscar", things: ["whale", "cat", "sun", "cake"] }, a = design(d), b = design(d); assert.deepEqual(a.recipe, b.recipe); assert.deepEqual(judge(a.recipe, hangUp(a.recipe)), a.report); });
