// A mobile for somebody, made by hand: their name, up to six things, and a message. danglewise decides what hangs
// from what, by trying ways to hang it until one is level, short and never bumps into itself.
import { THINGS } from "./things.js";
import { LETTERS } from "./font.js";
import { parseRecipe } from "./recipe.js";
import { hangUp, figure } from "./mobile.js";
import { judge } from "./report.js";
export const MOST = { to: 12, by: 20, note: 120, things: 6 };
export const WALLS = ["#16325c", "#2a2359", "#0f5e5a", "#8a2846", "#e0683c", "#f7c59f", "#bfe3f2", "#f6d9e4"];
export const PAINTS = { party: ["#ef476f", "#ff9f1c", "#26a96c", "#2f86d6", "#8f5cd9"], rose: ["#e4387a", "#f27da5"], sea: ["#1f7a8c", "#38a3c0"], leaf: ["#2f855a", "#7bb342"], night: ["#30365e", "#5a639c"] };
const neat = (v, most) => [...String(v ?? "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]+/g, " ").replace(/ +/g, " ").trim()].slice(0, most).join("").trim();
export const spelled = (v) => [...neat(v, MOST.to).toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")].filter((c) => c === " " || LETTERS.includes(c)).join("").trim();
// Whatever a link says, this makes something that can hang.
export function clean(d) {
  const o = d && typeof d === "object" ? d : {}; return { to: neat(o.to, MOST.to), by: neat(o.by, MOST.by), note: neat(o.note, MOST.note), things: (Array.isArray(o.things) ? o.things : []).filter((t) => Object.hasOwn(THINGS, t)).slice(0, MOST.things), wall: WALLS.includes(o.wall) ? o.wall : WALLS[0], paint: Object.hasOwn(PAINTS, o.paint) ? o.paint : "party" };
}
const pale = (c) => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * 3 + ((n >> 8) & 255) * 6 + (n & 255)) / 2550 > 0.5; };
// A short name hangs letter by letter. A long one is written on a cloud, so everybody can still read it.
function nameOf(d) {
  const word = spelled(d.to), l = [...word.replace(/ /g, "")], colors = PAINTS[d.paint]; if (!l.length) return { figures: [], hang: [] };
  if (l.length > 5) return { figures: [{ name: "name", size: 14, parts: [{ shape: "oval", size: [15, 6], at: [0, 0], color: colors[0] }, { shape: "oval", size: [7, 4], at: [-2.6, 2.4], color: colors[0] }, { shape: "oval", size: [6, 3.4], at: [3, 2.2], color: colors[0] }, { shape: "text", size: [11.4, 2.7], at: [0, 0], color: "#ffffff", text: word }] }], hang: ["name"] };
  const figures = [], hang = l.map((c, i) => { const color = colors[i % colors.length], name = `${c} ${i + 1}`; figures.push({ name, size: l.length > 4 ? 5 : 6, parts: [{ shape: "oval", size: [7, 7], at: [0, 0], color }, { shape: "text", size: [c === "I" ? 1.4 : 3.2, 4], at: [0, 0], color: "#ffffff", text: c }] }); return name; });
  return { figures, hang };
}
const row = (color, hang, arm) => ({ arm, color, hang });
// All the ways to hang up a few things, from flat to deep.
function* ways(l, color, top = true) {
  if (l.length === 1) { yield l[0]; return; }
  const arms = top ? [24, 20, 17] : [10, 13, 16, 19];
  if (l.length === 2 || (l.length === 3 && !top)) for (const a of arms) yield row(color, l, a);
  for (let k = 1; k < l.length; k++) for (const left of l.slice(0, k).length === 1 ? [l[0]] : ways(l.slice(0, k), color, false)) for (const right of ways(l.slice(k), color, false)) for (const a of top ? arms : arms.slice(1)) if (l.length > 2) yield row(color, [left, right], a);
}
// How much things cover each other when everything faces you.
export function covered(hung) {
  const l = []; (function go(n, x, y) { if (n.kids) for (const k of n.kids) go(k.node, x + k.x - n.x, y + n.hang - k.y + k.thread); else l.push([x - n.figure.w / 2 - 0.5, y, x + n.figure.w / 2 + 0.5, y + n.figure.h]); })(hung.root, 0, 0);
  let all = 0; l.forEach((a, i) => l.slice(i + 1).forEach((b) => { all += Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])); })); return all;
}
const known = new Map(); // weighing a figure takes the longest, so it is done once
export function design(input) {
  const d = clean(input), color = pale(d.wall) ? "#3d3350" : "#fff4dc", name = nameOf(d), things = d.things.length + name.hang.length < 2 ? [...d.things, "star", "heart"].slice(0, 2) : d.things, used = [...new Set(things)], figures = [...used.map((t) => ({ name: t, size: THINGS[t].size, parts: THINGS[t].parts })), ...name.figures];
  const base = { name: d.to ? `For ${d.to}` : "A mobile", line: d.note, background: d.wall, figures }, letters = name.hang.length > 1 ? row(color, name.hang, name.hang.length < 3 ? 9 : name.hang.length < 4 ? 15 : 23) : name.hang[0];
  let best = null, tried = 0, over = 0; const weigh = (r) => new Map(r.figures.map((f) => { const k = JSON.stringify(f); if (!known.has(k)) { if (known.size > 200) known.clear(); known.set(k, figure(f)); } return [f.name, known.get(k)]; }));
  const tries = !things.length ? [letters] : letters ? things.length === 1 ? [20, 24, 16, 12].flatMap((a) => [row(color, [things[0], letters], a), row(color, [letters, things[0]], a)]) : named(things, letters, color) : ways(things, color);
  for (const mobile of tries) {
    if (typeof mobile === "string" || tried > 160) break; tried++; let recipe; try { recipe = parseRecipe({ ...base, mobile }); } catch (e) { if (tried === 1) throw e; continue; }
    const hung = hangUp(recipe, weigh(recipe)); const report = judge(recipe, hung), cost = report.problems.length * 1000 + hung.tall + hung.wide * 0.25 + (over = covered(hung)) * 3; if (!best || cost < best.cost) best = { recipe, hung, report, cost, over }; if (best.report.works && tried > (best.over > 0.5 ? 36 : 12)) break;
  }
  return { ...best, made: d };
}
// The name hangs below the things, or beside them.
function* named(things, letters, color) {
  const n = things.length; for (let k = Math.floor(n / 2); k >= 0; k--) for (const left of k ? ways(things.slice(0, k), color, false) : [null]) for (const right of n - k ? ways(things.slice(k), color, false) : [null]) for (const a of [24, 20]) {
    if (left && right) { yield row(color, [left, letters, right], a); yield row(color, [left, row(color, [letters, right], Math.max(12, a - 6))], a); } else for (const thread of [5, 11]) { const low = { what: letters, thread }; yield row(color, [left ?? low, right ?? low].reverse(), a); }
  }
}
export const hello = (d) => `${d.to ? `${d.to}, ` : ""}${d.by || (d.to ? "somebody" : "Somebody")} made you a mobile.`;
// The one that everybody sees first.
export const SAMPLE = { to: "Maya", by: "Dad", note: "Sleep tight, little one.", things: ["whale", "moon", "star"], wall: WALLS[0], paint: "party" };
