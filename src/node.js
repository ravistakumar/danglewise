// Shared by the command line and the MCP server: check a mobile and save it as a page and a preview picture.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { parseRecipe, plain } from "./core/recipe.js";
import { hangUp } from "./core/mobile.js";
import { art, still } from "./core/sheets.js";
import { judge } from "./core/report.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const version = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8")).version;
export const fileName = (name) => name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "mobile";

export function mobilePage(recipe) {
  const page = fs.readFileSync(path.join(root, "danglewise.html"), "utf8");
  const data = `<script type="application/json" id="mobile-recipe">${JSON.stringify(plain(recipe)).replace(/</g, "\\u003c")}</script>\n`;
  const at = page.lastIndexOf('<script type="module">');
  return page.slice(0, at) + data + page.slice(at);
}

// The mobile as it hangs, as a PNG file. This is how an AI can look at its own design.
export function snapshot(recipe, width = 720, height = 720) {
  const hung = hangUp(recipe), all = still(hung), W = width * 2, H = height * 2, px = Buffer.alloc(W * H * 3), hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), wall = hex(recipe.background);
  for (let i = 0; i < px.length; i++) px[i] = wall[i % 3];
  const xs = all.flatMap(({ node: q, x }) => (q.kind === "arm" ? q.arm.out.map((p) => x + p[0] - q.x) : q.figure.out.map((p) => x + p[0] - q.figure.x))), left = Math.min(...xs), right = Math.max(...xs), k = Math.min((W * 0.92) / (right - left), (H * 0.92) / (hung.tall + 3)), X = (x) => (x - (left + right) / 2) * k + W / 2, Y = (y) => (y - (hung.tall - 3) / 2) * k + H / 2;
  const fill = (polys, color) => { // every loop turns the same way around what it fills, so the winding decides
    const c = hex(color), ys = polys.flat().map((p) => p[1]);
    for (let j = Math.max(0, Math.floor(Math.min(...ys))); j <= Math.min(H - 1, Math.max(...ys)); j++) {
      const hits = []; for (const l of polys) l.forEach((p, i) => { const q = l[(i + 1) % l.length]; if (p[1] <= j + 0.5 !== q[1] <= j + 0.5) hits.push([p[0] + ((j + 0.5 - p[1]) / (q[1] - p[1])) * (q[0] - p[0]), q[1] > p[1] ? 1 : -1]); });
      hits.sort((u, v) => u[0] - v[0]); let turns = 0; hits.forEach(([x, way], i) => { turns += way; if (turns) for (let q = Math.max(0, Math.round(x)); q < Math.min(W, Math.round(hits[i + 1]?.[0] ?? x)); q++) px.set(c, (j * W + q) * 3); });
    }
  };
  const thread = wall[0] * 3 + wall[1] * 6 + wall[2] > 1275 ? "#5a6070" : "#c8ccd8";
  for (const { x, y, thread: long } of all) fill([[[X(x) - 1.5, Y(y - Math.min(long, 3 + (y > 0) * 1e3))], [X(x) + 1.5, Y(y - Math.min(long, 3 + (y > 0) * 1e3))], [X(x) + 1.5, Y(y)], [X(x) - 1.5, Y(y)]]], thread);
  for (const { node: q, x, y } of all) { const put = (l) => l.map((p) => (q.kind === "arm" ? [X(x + p[0] - q.x), Y(y + q.hang - p[1])] : [X(x + p[0] - q.figure.x), Y(y + q.figure.top - p[1])])); if (q.kind === "arm") fill([put(q.arm.out)], q.color); else { fill([put(q.figure.out)], "#ffffff"); for (const a of art(q.figure, false)) fill(a.polys.map(put), a.color); } }
  const rows = Buffer.alloc((width * 3 + 1) * height); // four dots become one, for smooth edges
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) for (let c = 0; c < 3; c++) { const at = (j * 2 * W + i * 2) * 3 + c; rows[j * (width * 3 + 1) + 1 + i * 3 + c] = (px[at] + px[at + 3] + px[at + W * 3] + px[at + W * 3 + 3]) >> 2; }
  const chunk = (type, body) => { const b = Buffer.concat([Buffer.from(type), body]), out = Buffer.alloc(b.length + 8); out.writeUInt32BE(body.length); b.copy(out, 4); let crc = 0xffffffff; for (const v of b) { crc ^= v; for (let k = 0; k < 8; k++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1; } out.writeUInt32BE((crc ^ 0xffffffff) >>> 0, b.length + 4); return out; };
  const head = Buffer.alloc(13); head.writeUInt32BE(width); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", zlib.deflateSync(rows)), chunk("IEND", Buffer.alloc(0))]);
}

// Writes <name>.html, and <name>.png if a picture is wanted, once it hangs level. Existing files are
// never replaced: the next mobile with the same name gets a number.
export function saveMobile(input, folder, { withPicture = false } = {}) {
  const recipe = parseRecipe(input), report = judge(recipe);
  if (!report.works) return report;
  fs.mkdirSync(folder, { recursive: true });
  let base = path.join(folder, fileName(recipe.name));
  for (let i = 2, first = base; fs.existsSync(`${base}.html`) || fs.existsSync(`${base}.png`); i++) base = `${first}-${i}`;
  fs.writeFileSync(`${base}.html`, mobilePage(recipe), { flag: "wx" });
  if (withPicture) fs.writeFileSync(`${base}.png`, snapshot(recipe), { flag: "wx" });
  return { ...report, html: `${base}.html`, ...(withPicture && { picture: `${base}.png` }) };
}
