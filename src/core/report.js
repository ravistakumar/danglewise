// Says whether a mobile will hang level, and what to change if it won't.
import { hangUp } from "./mobile.js";
// Finds arm lengths that would work, so that the advice is something the AI can follow.
const armsOf = (m, out = []) => { out.push(m); m.hang.forEach((h) => typeof h.what === "object" && armsOf(h.what, out)); return out; };
function room(recipe, figures, i) {
  const fits = (change) => { const r = { ...recipe, mobile: structuredClone(recipe.mobile) }, all = armsOf(r.mobile); change(all[i], armsOf(all[i]).slice(1)); return !hangUp(r, figures).arms[i].kids.some((k) => k.bumps) && all; };
  const long = armsOf(recipe.mobile)[i].arm;
  for (let n = long + 1; n <= 24; n++) if (fits((a) => { a.arm = n; })) return `Make that arm ${n} cm long, or hang fewer things on it.`;
  for (let f = 0.9; f > 0.4; f -= 0.1) { let to; if (fits((a, below) => { a.arm = 24; for (const b of below) b.arm = Math.max(7, Math.round(b.arm * f)); to = a.hang.filter((h) => typeof h.what === "object").map((h) => h.what.arm); }) && to.length) return `${long === 24 ? "That arm is as long as it can be, so make" : "Make that arm 24 cm long and"} the arms that hang from it shorter (${to.join(" and ")} cm, and any arms below those shorter too), or hang fewer things on it.`; }
  return "Hang fewer things on it, or make the figures there smaller.";
}
export function judge(recipe, hung = hangUp(recipe)) {
  const problems = [], name = (n) => (n.kind === "figure" ? `"${n.figure.name}"` : `the arm with ${n.kids.map((k) => (k.node.kind === "figure" ? `"${k.node.figure.name}"` : "another arm")).join(" and ")}`), seen = new Set();
  for (const n of hung.hung) { const f = n.figure; if (seen.has(f.name)) continue; seen.add(f.name);
    if (f.bits > 1) problems.push(`"${f.name}" falls into ${f.bits} pieces when you cut it out. Move its parts until they all overlap.`);
    else if (f.area < 3) problems.push(`"${f.name}" is too thin and small to cut out and glue. Make it bigger or chunkier.`);
    else if (f.top - f.y < 0.4 || f.grip < 0.5) problems.push(`"${f.name}" would tip over, because there is no paper to hold above its middle. Give it something in the middle of the top.`);
  }
  for (const a of hung.arms) { const ends = a.kids.map((k) => k.x), left = a.x - Math.min(...ends), right = Math.max(...ends) - a.x;
    if (Math.min(left, right) < 1.2) { const heavy = a.kids.find((k) => k.x === (left < right ? Math.min(...ends) : Math.max(...ends))).node; problems.push(`${name(heavy)[0].toUpperCase()}${name(heavy).slice(1)} is so heavy that its arm would have to be tied right above it. Make the other side heavier or the arm longer.`); }
    if (a.kids.some((k) => k.bumps)) problems.push(`Things on ${name(a)} would bump into each other when they turn. ${room(recipe, hung.figures, hung.arms.indexOf(a))}`);
  }
  if (hung.tall > 150) problems.push(`The mobile would be ${Math.round(hung.tall)} cm tall. Use fewer arms below each other, or make the arms at the bottom shorter.`);
  const weak = Math.min(...hung.arms.map((a) => a.steady));
  return { name: recipe.name, works: !problems.length, tall: Math.round(hung.tall), wide: Math.round(hung.wide), pieces: hung.nodes.length, grams: Math.round(hung.grams), tilt: Math.round((Math.atan(0.1 / weak) * 1800) / Math.PI) / 10, problems };
}
