// Reads what a chatbot wrote and turns it into a clean mobile, or a list of things to fix.
import { LETTERS } from "./font.js";
import { SHAPES } from "./shapes.js";
export class RecipeError extends Error { constructor(problems) { super(problems.join("\n")); this.problems = problems; } }

// Every whole { ... } in the text, newest first: a copied chat starts with the request, and the example in it is not the answer.
// Small ones are left out, because an AI may quote a piece of its recipe afterwards. An object that never ends means the answer was cut off.
function objects(text) {
  const all = []; let start = -1, depth = 0, quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === "\\") i++; else if (c === '"') quoted = false; continue; }
    if (depth && c === '"') quoted = true;
    else if (c === "{") { if (depth || /^\{\s*["\u201c\u201d]/.test(text.slice(i, i + 80))) { if (!depth++) start = i; } }
    else if (c === "}" && depth && !--depth) all.push(text.slice(start, i + 1));
  }
  const keys = (t) => { try { return Object.keys(JSON.parse(t)); } catch { return []; } }, most = all.reduce((a, t) => (t.length > a.length ? t : a), ""), like = keys(most);
  return { whole: all.filter((t) => t.length > most.length * 0.3 || keys(t).filter((k) => like.includes(k)).length > 2).reverse(), cut: depth > 0 && all.length > 0 && text.length - start > 40 };
}
function readJson(input) {
  if (input && typeof input === "object") return input;
  const text = String(input ?? "");
  if (text.length > 200000) throw new RecipeError(["That is far too long to be a mobile."]);
  const { whole, cut } = objects(text), tries = [text, ...(cut ? [] : [...whole, ...[...text.matchAll(/```[a-z]*\s*([\s\S]*?)```/gi)].map((m) => m[1]).reverse(), text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)])];
  for (const t of tries) for (const fix of [(x) => x, (x) => x.replace(/[\u201c\u201d]/g, '"').replace(/,(\s*[}\]])/g, "$1")]) {
    try { const v = JSON.parse(fix(t.trim())); if (v && typeof v === "object") return v; } catch { /* try the next one */ }
  }
  throw new RecipeError([text.includes("{") ? "The answer is cut off or has a typing mistake in it. Ask your AI to send the whole recipe again as one JSON code block." : "There is no mobile in this text. Copy your AI's whole answer, with the part between { and }."]);
}
const text = (v, max) => (typeof v === "string" || typeof v === "number" ? String(v).replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, " ").trim().slice(0, max) : "");
const letters = (v, max) => [...text(v, 40).toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")].filter((c) => c === " " || LETTERS.includes(c)).join("").trim().slice(0, max);

export function parseRecipe(input) {
  const raw = readJson(input), problems = [], obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : null);
  const num = (v, what, min, max, usual) => { if (v === undefined || v === null) return usual; const n = Number(v); if (!Number.isFinite(n) || typeof v === "object") { problems.push(`${what} should be a number.`); return usual; } return Math.round(Math.min(max, Math.max(min, n)) * 1000) / 1000; };
  const pair = (v, what, min, max, usual) => { if (v === undefined || v === null) return [...usual]; if (!Array.isArray(v) || v.length !== 2) { problems.push(`${what} should be a list of 2 numbers.`); return [...usual]; } return v.map((x, i) => num(x, what, min, max, usual[i])); };
  const color = (v, what, usual) => { if (v === undefined || v === null) return usual; if (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase(); if (typeof v === "string" && /^#[0-9a-f]{3}$/i.test(v)) return v.toLowerCase().replace(/[0-9a-f]/g, "$&$&"); problems.push(`${what} should look like "#e09f3e".`); return usual; };
  const recipe = { name: text(raw.name, 40) || "A mobile", line: text(raw.line, 120), background: color(raw.background, '"background"', "#fbd9c5"), figures: [], mobile: null };
  const list = Array.isArray(raw.figures) ? raw.figures : []; if (!list.length) problems.push('The recipe needs "figures", for example "figures": [{ "name": "moon", "size": 8, "parts": [{ "shape": "moon", "size": [6, 8], "at": [0, 0], "color": "#ffd166" }] }].'); if (list.length > 12) problems.push("There can be at most 12 different figures.");
  const names = new Set();
  list.slice(0, 12).forEach((l, i) => {
    const o = obj(l); if (!o) { problems.push(`Figure ${i + 1} should look like { "name": "moon", "size": 8, "parts": [...] }.`); return; }
    const name = text(o.name, 24) || `figure ${i + 1}`, w = `"${name}"`; if (names.has(name.toLowerCase())) problems.push(`Two figures are called ${w}. Give each its own name.`); names.add(name.toLowerCase());
    const parts = Array.isArray(o.parts) ? o.parts : []; if (!parts.length) problems.push(`${w} needs "parts".`); if (parts.length > 30) problems.push(`${w} can have at most 30 parts.`);
    recipe.figures.push({ name, size: num(o.size, `${w}: "size"`, 3, 14, 7), parts: parts.slice(0, 30).map((q, j) => {
      const p = obj(q) ?? {}, at = `${w}, part ${j + 1}`, shape = text(p.shape, 20).toLowerCase(); if (!SHAPES.includes(shape)) problems.push(`${at}: "shape" should be one of: ${SHAPES.join(", ")}.`);
      const part = { shape, size: pair(p.size, `${at}: "size"`, 0.05, 100, [2, 2]), at: pair(p.at, `${at}: "at"`, -100, 100, [0, 0]), turn: num(p.turn, `${at}: "turn"`, -360, 360, 0), color: color(p.color, `${at}: "color"`, "#e07a5f") };
      if (shape === "polygon" || shape === "line") { const least = shape === "line" ? 2 : 3; if (!Array.isArray(p.points) || p.points.length < least || p.points.length > 60) { problems.push(`${at}: "points" should be a list of ${least} to 60 points, like [[0, 0], [2, 3], [4, 0]].`); part.points = [[0, 0], [1, 1], [2, 0]]; } else part.points = p.points.map((v) => pair(v, `${at}: every point`, -100, 100, [0, 0])); }
      if (shape === "line") part.thick = num(p.thick, `${at}: "thick"`, 0.05, 20, 0.3);
      if (shape === "text") { part.text = letters(p.text, 12); if (!part.text) problems.push(`${at}: "text" needs at least one letter from A to Z.`); }
      return part;
    }) });
  });
  const known = new Map(recipe.figures.map((f) => [f.name.toLowerCase(), f.name])), used = new Set(); let arms = 0, hung = 0;
  const read = (v, level) => {
    if (typeof v === "string") { const n = known.get(text(v, 24).toLowerCase()); if (!n) { if (list.length) problems.push(`The mobile hangs up "${text(v, 24)}", but there is no figure with that name.`); return null; } used.add(n); hung++; return n; }
    const o = obj(v); if (!o) { problems.push('Everything in "hang" should be the name of a figure, or another arm like { "arm": 16, "hang": ["star", "moon"] }.'); return null; }
    if (o.figure !== undefined && o.hang === undefined) return read(String(o.figure), level);
    arms++; if (level > 5 || arms > 12) { if (arms === 13 || level === 6) problems.push("The mobile can have at most 12 arms, and at most 6 below each other."); return null; }
    const hang = Array.isArray(o.hang) ? o.hang : []; if (hang.length < 2 || hang.length > 5) problems.push(`Every arm needs 2 to 5 things in its "hang" list. One arm has ${hang.length}.`);
    const seen = [];
    return { arm: num(o.arm, '"arm"', 7, 24, 16), color: color(o.color, 'The arm\'s "color"', "#3d405b"), hang: hang.slice(0, 5).map((h) => {
      const q = obj(h), at = q && q.at !== undefined ? num(q.at, '"at"', 0, 1, 0.5) : undefined; seen.push(at); return { what: read(h, level + 1), at, thread: q && q.thread !== undefined ? num(q.thread, '"thread"', 2, 40, 5) : 5 };
    }) };
  };
  recipe.mobile = raw.mobile === undefined ? null : read(raw.mobile, 0);
  if (!problems.length && (!recipe.mobile || typeof recipe.mobile === "string")) problems.push('The recipe needs "mobile", for example "mobile": { "arm": 20, "hang": ["moon", "star"] }.');
  if (hung > 16) problems.push("The mobile can hold at most 16 figures.");
  if (!problems.length) for (const f of recipe.figures) if (!used.has(f.name)) problems.push(`"${f.name}" is never hung up. Add it to a "hang" list, or remove it.`);
  const dots = recipe.figures.flatMap((f) => f.parts).reduce((a, p) => a + (p.points?.length ?? 0), 0); if (dots > 2000) problems.push(`All "points" together are ${dots}. Use at most 2000 in the whole recipe, with simpler shapes.`);
  if (problems.length) throw new RecipeError([...new Set(problems)].slice(0, 12));
  return recipe;
}
// The shape an AI writes, which is easier to read: figures by name, arms inside arms.
export function plain(recipe) { const out = (n) => (typeof n === "string" ? n : { arm: n.arm, color: n.color, hang: n.hang.map((h) => { const w = out(h.what), more = { ...(h.at !== undefined && { at: h.at }), ...(h.thread !== 5 && { thread: h.thread }) }; return Object.keys(more).length ? (typeof w === "string" ? { figure: w, ...more } : { ...w, ...more }) : w; }) }); return { ...recipe, mobile: out(recipe.mobile) }; }
