import test from "node:test";
import assert from "node:assert/strict";
import { parseRecipe, plain, RecipeError } from "../src/core/recipe.js";
import { SHAPES } from "../src/core/shapes.js";
import { hangUp } from "../src/core/mobile.js";
import { chatPrompt, changePrompt, fixPrompt, EXAMPLE } from "../src/core/prompt.js";

const part = { shape: "oval", size: [5, 5], at: [0, 0], color: "#e4572e" }, two = (p) => ({ figures: [{ name: "a", size: 6, parts: [p] }, { name: "b", size: 6, parts: [part] }], mobile: { arm: 14, hang: ["a", "b"] } });
test("finds the recipe inside a chatty answer", () => { assert.equal(parseRecipe(`Sure! Here it is:\n\`\`\`json\n${EXAMPLE}\n\`\`\`\nEnjoy!`).name, "Breakfast in space"); });
test("reading a recipe twice changes nothing", () => { const r = parseRecipe(EXAMPLE); assert.deepEqual(parseRecipe(JSON.parse(JSON.stringify(plain(r)))), r); });
test("every shape in the guide can be hung up", () => { for (const shape of SHAPES) assert.ok(hangUp(parseRecipe(two({ ...part, shape, text: "HI", points: [[0, 0], [4, 0], [2, 4]], thick: 1 }))).nodes.length === 3, shape); });
test("short colors work", () => { assert.equal(parseRecipe(two({ ...part, color: "#fA3" })).figures[0].parts[0].color, "#ffaa33"); });
test("mistakes are explained, never crash", () => {
  const good = two(part), deep = (n) => (n ? { arm: 10, hang: ["a", deep(n - 1)] } : "b");
  for (const bad of ["", "hello", "{", '{"figures":', null, undefined, 7, [], {}, { figures: [] }, { ...good, mobile: undefined }, { ...good, mobile: "a" }, { ...good, figures: [null] }, { ...good, mobile: { arm: 14, hang: ["a"] } }, { ...good, mobile: { arm: 14, hang: ["a", "nobody"] } }, { ...good, mobile: deep(9) }, two({ ...part, shape: "blob" }), two({ ...part, color: "red" })]) {
    assert.throws(() => parseRecipe(bad), (e) => e instanceof RecipeError && e.problems.length > 0 && e.problems.every((p) => typeof p === "string" && p), JSON.stringify(bad)?.slice(0, 80));
  }
});
test("wild numbers either get an explanation or a finite mobile", () => {
  for (const v of [1e9, -1e9, 0, "7", NaN, null, {}]) for (const change of [{ size: [v, v] }, { at: [v, v] }, { turn: v }, { shape: "polygon", points: [[v, 0], [1, v], [2, 2]] }]) {
    try { const h = hangUp(parseRecipe(two({ ...part, ...change }))); assert.ok(h.nodes.every((n) => Number.isFinite(n.total)) && Number.isFinite(h.tall)); } catch (e) { assert.ok(e instanceof RecipeError, `${JSON.stringify(change)} ${e.stack}`); }
  }
});
test("the prompts carry the wish, the guide and the mobile", () => {
  assert.match(chatPrompt("a llama"), /a llama[^]*THE MOBILE[^]*Breakfast in space/);
  assert.match(changePrompt("add a hat", plain(parseRecipe(EXAMPLE))), /add a hat[^]*Breakfast in space/);
  assert.match(fixPrompt(["the hat falls"], "{ broken"), /the hat falls[^]*\{ broken/);
});
test("too many points in all are refused, and a full recipe is still hung up quickly", () => {
  const full = (lines) => ({ figures: ["a", "b"].map((name) => ({ name, size: 14, parts: Array.from({ length: lines }, (_, k) => ({ shape: "line", points: Array.from({ length: 50 }, (_, i) => [Math.cos(i * 2.6 + k) * 10, Math.sin(i * 2.6 + k) * 10]), thick: 0.3, color: "#e4572e" })) })), mobile: { arm: 24, hang: ["a", "b"] } });
  assert.throws(() => parseRecipe(full(21)), /2100. Use at most 2000/);
  const t = process.cpuUsage(); hangUp(parseRecipe(full(20))); assert.ok(process.cpuUsage(t).user < 4e6);
});
