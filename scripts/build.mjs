// Joins the source modules into one HTML file that works offline, and refreshes the agent skill.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GUIDE, EXAMPLE } from "../src/core/prompt.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const ORDER = ["whale", "cats", "breakfast", "mila", "office"];
const virtual = { "src/web/examples.js": `export const EXAMPLES = {${ORDER.filter((k) => fs.existsSync(path.join(root, `examples/${k}.json`))).map((k) => `${JSON.stringify(k)}: ${JSON.stringify(JSON.parse(read(`examples/${k}.json`)))}`).join(",\n")}};` };

// Every module becomes a function that returns its exports, so names never clash.
function bundle(entry) {
  const ids = new Map(), out = [];
  const visit = (file) => {
    if (ids.has(file)) return ids.get(file);
    const id = `m${ids.size}`; ids.set(file, id);
    const names = [];
    let code = (virtual[file] ?? read(file)).replace(/^import\s*\{([^}]*)\}\s*from\s*"([^"]+)";?[ \t]*$/gm, (_, list, from) =>
      `const {${list.replace(/\s+as\s+/g, ": ")}} = ${visit(path.posix.join(path.posix.dirname(file), from))};`);
    if (/^import /m.test(code)) throw new Error(`unsupported import in ${file}`);
    code = code.replace(/^export\s+(const|let|class|async function|function\*?)\s+([\w$]+)/gm, (_, kind, name) => { names.push(name); return `${kind} ${name}`; });
    if (/^export\s+let /m.test(virtual[file] ?? read(file))) throw new Error(`"export let" would be frozen at its first value in ${file}`);
    if (/^export /m.test(code) || /^(const|let) [\w$]+ = [^;{(\n]*, [\w$]+ = /m.test(code.split("\n").filter((l) => names.some((n) => l.startsWith(`const ${n} =`))).join("\n"))) throw new Error(`unsupported export in ${file}`);
    out.push(`// ${file}\nconst ${id} = await (async () => {\n${code}\nreturn { ${names.join(", ")} };\n})();`);
    return id;
  };
  visit(entry);
  return out.join("\n");
}

const script = bundle("src/web/app.js").replace(/<\/script/gi, "<\\/script");
const html = read("src/web/index.html").replace("/*STYLE*/", () => read("src/web/style.css")).replace("/*SCRIPT*/", () => script);
const skill = `---
name: danglewise
description: Design a hanging mobile made of card, with every tie point worked out so that it hangs level, ready to print, cut and tie together. Use when someone asks for a mobile, a baby or nursery mobile, a name mobile, a Calder-style mobile, or a hanging decoration for a room, party or window.
license: MIT
---

# danglewise

You describe the figures and what hangs from what in a JSON recipe. The danglewise program weighs every piece, works out where to tie each thread, and makes a page to watch and print. Don't try to work out the balance yourself.

## Steps

1. Write the recipe to a file such as \`mobile.json\`, following the guide below.
2. Run \`node <danglewise folder>/bin/danglewise.mjs make mobile.json --picture\`. The danglewise folder is two levels above this file.
3. If it lists problems, fix the recipe and run it again.
4. With \`--picture\` it also saves a PNG of the mobile. Look at it if you can. Fix anything that looks wrong or unclear.
5. Give the user the HTML page. Tell them to print it on card at 100%, and that the first page explains how to put it together. It is a decoration to hang out of reach of small children, not a toy.

## Recipe guide

${GUIDE}

## Example

\`\`\`json
${EXAMPLE}
\`\`\`
`;
const front = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>danglewise: hanging mobiles that really balance</title>
<meta property="og:title" content="This mobile hangs perfectly level">
<meta property="og:description" content="Blow on it, cut something off, then print your own. Free, works with any chatbot.">
<meta property="og:type" content="website">
<meta property="og:image" content="https://ravistakumar.github.io/danglewise/docs/page.png">
<meta name="twitter:card" content="summary_large_image">
<script>location.replace("danglewise.html" + location.hash)</script>
<a href="danglewise.html">Open danglewise</a>
</html>
`;
const files = { "danglewise.html": html, "index.html": front, "skills/danglewise/SKILL.md": skill };
let stale = 0;
for (const [f, body] of Object.entries(files)) {
  const old = fs.existsSync(path.join(root, f)) ? read(f) : null;
  if (process.argv.includes("--check")) { if (old !== body) { console.error(`${f} is out of date. Run: npm run build`); stale = 1; } }
  else { fs.writeFileSync(path.join(root, f), body); console.log(`${f}  ${(body.length / 1024).toFixed(0)} KB`); }
}
process.exitCode = stale;
