import { parseRecipe, plain, RecipeError } from "../core/recipe.js";
import { hangUp } from "../core/mobile.js";
import { judge } from "../core/report.js";
import { pack, pageSvg, planSvg } from "../core/sheets.js";
import { chatPrompt, changePrompt, fixPrompt } from "../core/prompt.js";
import { Scene } from "./scene.js";
import { wake, mute, isMuted, tape, whoosh, snip, thud, chime, level, lullaby } from "./sound.js";
import { copyNow, send, shelfOf, chatTrip } from "./trip.js";
import { EXAMPLES } from "./examples.js";
import { design, clean, hello, SAMPLE, MOST } from "../core/yours.js";
import { maker } from "./bench.js";

const $ = (id) => document.getElementById(id), canvas = $("stage"), pen = canvas.getContext("2d"), online = location.protocol.startsWith("http"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
let current = null, hung = null, scene = null, report = null, problems = [], failed = null, link = "", film = null, view = null, yours = null; // yours: one that a person made by hand, and where they are with it

function toast(message) { $("toast").textContent = message; $("toast").classList.add("on"); clearTimeout(toast.timer); toast.timer = setTimeout(() => $("toast").classList.remove("on"), 3200); }
const copy = async (value, done) => toast((await copyNow(value)) ? done : "Your browser didn't allow copying."), kept = shelfOf("danglewise");
function trouble(title, list, { fixable = true } = {}) { const again = /^That isn/.test(title); if (again) list = ["This looks like ordinary chat. If your AI asked you something, answer it there first. Then copy its whole answer and paste it here. If it only chatted, send my request again."]; $("fix").textContent = again ? "Copy my request again" : "Copy a fix request for my AI"; $("fix").dataset.again = again ? "1" : "";
  problems = list; $("fix").hidden = !fixable; $("trouble").hidden = !list.length; $("trouble").querySelector("h3").textContent = title;
  $("trouble").querySelector("ul").replaceChildren(...list.map((p) => Object.assign(document.createElement("li"), { textContent: p })));
}

// Blow on it, or cut something off.
const degrees = (r) => Math.round((Math.abs(r) * 180) / Math.PI);
const missing = () => scene.items.filter((o) => o.gone);
function news(text, big = false) { $("news").textContent = text; $("news").classList.toggle("big", big); $("mend").hidden = !missing().length; }
const calmNews = () => news(yours ? "" : problems.length ? "It needs a small fix first." : "You can print it and hang it up. Tap a figure to cut it off.");
function cut(o) {
  scene.cut(o); snip(); setTimeout(thud, 750);
  if (yours?.phase === "make") { clearTimeout(cut.timer); const mine = bench.off(o.n.figure.name); say(mine ? "Now it tips over…" : "Their name has to stay.", ""); cut.timer = setTimeout(() => { if (yours?.phase === "make") { bench.again(); level(); } }, 1100); return; } const tips = hung.arms.filter((a) => !scene.hidden(scene.of.get(a))).map((a) => degrees(scene.rest(a))), most = Math.max(...tips);
  news(missing().length === 1 ? `Without the ${o.n.figure.name.replace(/ \d+$/, "")}, it tips over by ${most}°.` : `It tips over by ${most}°.`, true);
}
$("go").onclick = () => { if (film || !scene) return; if (yours?.phase === "gift") { yours.phase = "blown"; setTimeout(words, calm ? 0 : 900); } wake(); whoosh(); scene.blow(calm ? 0.35 : 1, Math.random() < 0.5 ? -1 : 1); };
$("mend").onclick = () => { if (film) return; wake(); scene.mend(); level(); calmNews(); if (innerWidth <= 820) $("go").focus({ preventScroll: true }); };
const spot = (e) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
canvas.addEventListener("click", (e) => { if (film || !scene || !view) return; const o = scene.pick(view, ...spot(e)); if (o) { wake(); cut(o); } });
let sweep = null; // moving the mouse quickly past the mobile stirs the air
canvas.addEventListener("pointermove", (e) => { if (film || !scene || !view) return; const [x, y] = spot(e); canvas.style.cursor = e.pointerType === "mouse" && scene.pick(view, x, y) ? "pointer" : ""; if (sweep && !calm) { const v = (x - sweep) / 60; if (Math.abs(v) > 0.3) scene.blow(Math.min(0.12, Math.abs(v) * 0.06), Math.sign(v)); } sweep = x; });
canvas.addEventListener("keydown", (e) => { if (film || !scene || (e.key !== "Enter" && e.key !== " ")) return; e.preventDefault(); const l = scene.items.filter((i) => i.n.kind === "figure" && !scene.hidden(i)), o = l.find((i) => yours?.phase !== "make" || yours.d.things.includes(i.n.figure.name)) ?? l[0]; wake(); if (o) cut(o); });

let last = 0;
function wall(c, w, h) { c.fillStyle = current.background; c.fillRect(0, 0, w, h); const g = c.createRadialGradient(w * 0.55, h * 0.3, 0, w * 0.55, h * 0.3, Math.max(w, h) * 0.8); g.addColorStop(0, "rgba(255,255,255,.13)"); g.addColorStop(1, "rgba(0,0,0,.13)"); c.fillStyle = g; c.fillRect(0, 0, w, h); }
function tick(now) {
  const dt = Math.min(scene?.fresh === 1 ? 0.016 : 0.1, (now - last) / 1000 || 0); last = now; // the first step after a change is small, however long the change took
  if (film) film.tick(dt);
  else if (scene) {
    if (!(scene.high > 0.12)) document.body.classList.remove("landing"); for (let left = calm ? dt * 0.4 : dt; left > 0; left -= 0.02) if (scene.step(Math.min(left, 0.02))) chime();
    const dpr = Math.min(2, devicePixelRatio || 1), cw = canvas.clientWidth, ch = canvas.clientHeight, w = Math.round(cw * dpr), h = Math.round(ch * dpr); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    pen.setTransform(1, 0, 0, 1, 0, 0); wall(pen, w, h); pen.scale(dpr, dpr); const side = innerWidth > 820 && !document.body.classList.contains("solo") ? 372 : 0, high = yours ? $("words").getBoundingClientRect().bottom + (innerWidth > 820 ? 0 : scrollY) + 34 : innerWidth > 820 ? 172 : 176, low = yours ? (yours.phase === "make" ? 286 : /^(gift|blown)$/.test(yours.phase) ? 118 : 158) : innerWidth > 820 ? 176 : 158; if (yours) { tick.top = tick.top ? tick.top + (high - tick.top) * 0.12 : high; } view = scene.view(cw, ch, innerWidth > 820 ? [side + 24, yours ? tick.top : high, cw - 24, ch - low - (yours ? 18 : 0)] : [10, yours ? tick.top : high, cw - 10, ch - low]); scene.draw(pen, view, current.background);
  }
  requestAnimationFrame(tick);
}
const pale = (c) => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * 3 + ((n >> 8) & 255) * 6 + (n & 255)) / 2550 > 0.5; };

async function open(input, { key = null, shared = false } = {}) {
  let recipe, next; const own = typeof input === "string" && input.startsWith('{"hung":') ? input : null; if (own) { try { showYours(clean(JSON.parse(own).hung), "done", key); return true; } catch { /* then it is read like any other answer */ } }
  try { recipe = parseRecipe(input); next = hangUp(recipe); } catch (e) {
    if (!(e instanceof RecipeError)) console.error(e); failed = shared ? null : input;
    trouble(typeof input === "string" && !/\{\s*["\u201c\u201d]/.test(input) ? "That isn't a mobile yet" : "Your AI slipped up. Send it this:", e instanceof RecipeError ? e.problems : ["danglewise couldn't hang this up. Ask your AI for a simpler mobile."], { fixable: !shared }); return false;
  }
  if (yours) leaveYours(); current = plain(recipe); hung = next; report = judge(recipe, hung); scene = new Scene(hung); failed = null; link = ""; trouble("", []); if (!report.works) trouble("It won't hang properly yet", report.problems);
  for (const b of $("shelf").children) b.setAttribute("aria-current", String(b.dataset.key === key)); document.documentElement.style.setProperty("--on", pale(current.background) ? "#1d2433" : "#ffffff"); document.documentElement.style.setProperty("--wall", current.background);
  $("title").textContent = current.name; $("line").textContent = current.line; document.title = `${current.name}, a danglewise mobile`; canvas.setAttribute("aria-label", `A hanging mobile: ${current.name}. ${current.line} Press Enter to cut something off.`);
  $("facts").textContent = `${report.wide} cm wide and ${report.tall} cm tall, made of ${report.pieces} pieces.`; calmNews(); makeLink(); return true;
}

const mode = () => document.querySelector("[name=mode]:checked").value, hints = { new: "Our dog Biscuit chasing everything he has ever stolen", change: "Add a guilty-looking sausage at the very bottom" };
document.querySelectorAll("[name=mode]").forEach((r) => (r.onchange = () => { $("wish").placeholder = hints[mode()]; })); $("wish").placeholder = hints.new;
const travel = chatTrip({ shelf: kept, say: toast, request: () => mode() === "change" && current ? changePrompt($("wish").value, current) : chatPrompt($("wish").value), answer: async (t) => { $("answer").value = t; await readAnswer(); if (!$("trouble").hidden) $("trouble").scrollIntoView({ block: "center" }); } });
$("fix").onclick = () => travel.leave($("fix").dataset.again ? chatPrompt($("wish").value) : fixPrompt(problems, failed ?? current));
let typing;
async function readAnswer() {
  if (film) return; if (!$("answer").value.trim()) { trouble("", []); return; }
  if (travel.own($("answer").value)) return;
  if (await open($("answer").value)) { travel.home(!problems.length); if (!problems.length) { kept.keep({ name: String(current?.name ?? current?.recipe?.name ?? document.title), text: $("answer").value }); showMine("mine0"); } history.replaceState(null, "", location.pathname + location.search); if (innerWidth <= 820) scrollTo({ top: 0, behavior: "smooth" }); toast(problems.length ? "Almost. Copy the fix request for your AI." : "It hangs level. Now blow on it."); }
}
$("answer").addEventListener("paste", () => setTimeout(readAnswer));
$("answer").addEventListener("input", (e) => { clearTimeout(typing); if (e.inputType !== "insertFromPaste") typing = setTimeout(readAnswer, 700); });
const SVG = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="${d}"/></svg>`, ON = SVG("M16.5 8.5a5 5 0 0 1 0 7M19 6a8.500 8.500 0 0 1 0 12"), OFF = SVG("m17 9 5 6m0-6-5 6");
$("sound").innerHTML = ON;
$("sound").onclick = () => { const m = !isMuted(); mute(m); $("sound").innerHTML = m ? OFF : ON; $("sound").setAttribute("aria-label", m ? "Turn the sound on" : "Turn the sound off"); };

// The printed pages: how to put it together, then the pieces in real size.
function sheets() {
  const pages = pack(hung), first = `<div><h2></h2><p></p>${planSvg(hung, 19, 14.4)}<ol><li>Print every page on the same card, at 100%. Any card from 160 to 250 g/m² works.</li><li>Cut along the thin black lines. Each piece comes twice, for the front and the back. Make a pencil mark on the empty side of the figures, where the small line at the top is.</li><li>Every number in the drawing is a thread, in cm. Cut each one about 10 cm longer than its number, so you can tie it.</li><li>Figures: lay the end of a thread on the empty side, from your pencil mark 2 cm down. Glue the other half on top, printed sides out.</li><li>Arms: glue the two halves together, printed sides out. When they are dry, push a needle through every dot.</li><li>Tie from the bottom up. The small picture or letter beside a hole shows what hangs there. The letter in the black circle is the arm itself, and the hole next to it is for the thread that goes up.</li><li>Measure before you knot: the number is from hole to hole, or from the hole to the edge of the figure. The top thread can be any length.</li><li>Still a little crooked? Put a bit of tape on the side that is too high.</li></ol><footer><p><i></i>This line must be 5 cm long. If not, print again at 100%.</p><p>A decoration, not a toy. Hang it high, out of reach of babies and small children.</p></footer></div>`;
  $("paper").innerHTML = first + pages.map((p, i) => `<div>${pageSvg(p, i + 1, pages.length)}</div>`).join(""); $("paper").querySelector("h2").textContent = current.name; $("paper").querySelector("p").textContent = `${report.wide} cm wide, ${report.tall} cm tall. You need ${pages.length} ${pages.length === 1 ? "sheet" : "sheets"} of card, scissors, glue, a ruler, a needle and thread.`; return pages;
}
$("print").onclick = () => { if (film || !hung) return; if (problems.length) { toast("It won't hang properly yet. Fix it first, then print."); return; } sheets(); print(); };

// Films the mobile in a square, with sound, right here in the browser.
const kind = typeof MediaRecorder === "undefined" ? null : ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"].find((t) => MediaRecorder.isTypeSupported(t));
if (!kind || !canvas.captureStream) $("film").hidden = true;
const slug = (n) => n.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "mobile";
function save(url, name) { const a = document.createElement("a"); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000); }
const FONT = '"Avenir Next", "Nunito Sans", "Segoe UI", system-ui, sans-serif';
function caption(x, text, y, size, color) { x.font = `800 ${size}px ${FONT}`; x.textAlign = "center"; const l = [""]; for (const w of text.split(" ")) { const t = `${l.at(-1)} ${w}`.trim(); if (x.measureText(t).width > 960 && l.at(-1)) l.push(w); else l[l.length - 1] = t; } x.fillStyle = color; l.forEach((t, i) => x.fillText(t, 540, y + i * size * 1.2)); }
const picture = (svg) => new Promise((done) => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`; });
$("film").onclick = async () => {
  if (film) { film.cancel(); return; } if (!scene) return; wake(); const c = document.createElement("canvas"); c.width = c.height = 1080; const x = c.getContext("2d"), recipe = current, set = new Scene(hung), pages = pack(hung).slice(0, 3), prints = await Promise.all(pages.map((p, i) => picture(pageSvg(p, i + 1, pages.length)))); if (film) return;
  // Cut the figure that makes the biggest mess.
  let star = null, most = 0; for (const o of set.items) if (o.n.kind === "figure") { o.gone = true; const m = Math.max(...hung.arms.map((a) => degrees(set.rest(a)))); o.gone = false; if (m > most) { most = m; star = o; } }
  const sound = tape(), chunks = [], rec = new MediaRecorder(new MediaStream([...c.captureStream(30).getVideoTracks(), ...sound.stream.getAudioTracks()]), { mimeType: kind, videoBitsPerSecond: 8e6 }), ink = pale(recipe.background) ? "#1d2433" : "#ffffff"; let dropped = false, t = 0, begun = false, step = 0;
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  rec.onstop = () => { film = null; lullaby(false); sound.stop(); $("film").textContent = "Save a video"; document.body.classList.remove("filming"); if (dropped) return; save(URL.createObjectURL(new Blob(chunks, { type: kind.split(";")[0] })), `${slug(recipe.name)}.${kind.includes("mp4") ? "mp4" : "webm"}`); toast("Your video is saved."); };
  const area = [40, 190, 1040, 880], END = 13;
  film = {
    cancel() { dropped = true; rec.stop(); toast("Filming stopped."); },
    tick(dt) {
      t += dt; if (step === 0 && t > 1.9) { step = 1; set.cut(star); snip(); setTimeout(thud, 750); } if (step === 1 && t > 5) { step = 2; set.mend(); level(); } if (step === 2 && t > 6.4) { step = 3; whoosh(); set.blow(0.5, 1); }
      for (let left = dt; left > 0; left -= 0.02) set.step(Math.min(left, 0.02)); lullaby(t < END - 0.4, t > 1.9 && t < 5);
      const v = set.view(1080, 1080, area); x.setTransform(1, 0, 0, 1, 0, 0); wall(x, 1080, 1080); set.draw(x, v, recipe.background);
      if (t > 8.2 && t < 10.4) { const k = Math.min(1, (t - 8.2) * 4, (10.4 - t) * 4); x.globalAlpha = k; wall(x, 1080, 1080); const n = prints.length, h = n > 2 ? 440 : 640, w = (h * 19) / 26.1; prints.forEach((p, i) => { if (!p) return; const px = 540 + (i - (n - 1) / 2) * (w + 24) - w / 2, py = 560 - h / 2 + (1 - k) * 40; x.fillStyle = "#fff"; x.fillRect(px - 12, py - 12, w + 20, h + 24); x.drawImage(p, px, py, w, h); }); x.globalAlpha = 1; }
      if (t < 1.9) { caption(x, "An AI thought this up.", 90, 56, ink); caption(x, "The balance is worked out for you.", 150, 38, ink); if (t > 1.1) { const o = set.flat(v, star.x, star.y - 2.2, star.z), snap = Math.abs(Math.sin((t - 1.1) * 8)) * 0.5; x.save(); x.translate(o[0], o[1]); x.strokeStyle = ink; x.lineWidth = 7; x.lineCap = "round"; for (const w of [1, -1]) { x.save(); x.rotate(w * (0.12 + snap)); x.beginPath(); x.moveTo(-34, 0); x.lineTo(46, 0); x.stroke(); x.beginPath(); x.arc(62, w * 8, 16, 0, 7); x.stroke(); x.restore(); } x.restore(); } } else if (t < 5) caption(x, `Without the ${star.n.figure.name}, it tips over by ${most}°.`, 110, 44, ink); else if (t < 8.2) { caption(x, recipe.name, 100, 60, ink); if (recipe.line) caption(x, recipe.line, 160, 34, ink); } else if (t < 10.4) caption(x, "Print it. Every hole is marked.", 110, 48, ink); else caption(x, recipe.name, 110, 60, ink);
      if (t > 10.4) { x.fillStyle = "#1d2433"; x.fillRect(0, 930, 1080, 150); caption(x, "Ask any AI for yours, then print it: danglewise", 1020, 40, "#fff"); }
      pen.setTransform(1, 0, 0, 1, 0, 0); canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; wall(pen, canvas.width, canvas.height); const side = innerWidth > 820 ? 372 : 0, s = Math.min(canvas.width - side, canvas.height) * 0.86; pen.drawImage(c, side + (canvas.width - side - s) / 2, (canvas.height - s) / 2, s, s);
      if (!begun) { rec.start(500); begun = true; } $("film").textContent = `Stop filming (${Math.ceil(Math.max(0, END - t))} s)`; if (t > END && rec.state === "recording") rec.stop();
    },
  };
  document.body.classList.add("filming"); toast("Filming. Keep this page open.");
};

// A link holds the whole recipe after the #, which browsers never send to a server.
const squeeze = async (stream, bytes) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
async function shorten(data) { const z = await squeeze(new CompressionStream("deflate-raw"), new TextEncoder().encode(JSON.stringify(data))); return btoa(String.fromCharCode(...z)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
async function unpack(s) {
  const bytes = Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)), reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), decoder = new TextDecoder(); let out = "";
  for (let part; !(part = await reader.read()).done;) { out += decoder.decode(part.value, { stream: true }); if (out.length > 60000) { reader.cancel(); throw new Error("too long"); } }
  return out + decoder.decode();
}
// The link is made as soon as a mobile opens, because Safari only allows copying right at the click.
function makeLink() { const r = current; if (online) shorten(yours ? yours.d : r).then((z) => { if (r === current) link = `${location.origin}${location.pathname}#${yours ? "hung" : "mobile"}=${z}`; }, () => {}); }
if (!online) $("share").textContent = "Copy to share";
$("share").onclick = () => { if (link) send({ title: document.title, url: link, copied: "Link copied. It opens with your mobile already hanging.", say: toast }); else if (current) send({ title: document.title, text: JSON.stringify(current, null, 2), copied: "Copied. Your friend can paste it into step 2.", say: toast }); };
const brokenLink = () => trouble("This link is broken", ["Part of the link is missing. Ask for it again, or start a new mobile."], { fixable: false });
async function fromLink() {
  if (location.hash.startsWith("#hung=")) { const h = location.hash.match(/^#hung=([\w-]{1,4000})$/); try { const d = clean(JSON.parse(await unpack(h[1]))); if (!d.to && !d.things.length) throw new Error("empty"); showYours(d, "gift"); return true; } catch { brokenLink(); return false; } }
  if (!location.hash.startsWith("#mobile=")) return false; const m = location.hash.match(/^#mobile=([\w-]+)$/) ?? [];
  try { if (!m[1] || m[1].length > 20000) throw new Error("too long"); return await open(JSON.parse(await unpack(m[1])), { shared: true }); } catch { brokenLink(); return false; }
}
addEventListener("hashchange", fromLink);

const FACES = { whale: "🐳", cats: "🐈‍⬛", breakfast: "🍳", mila: "🌤️", office: "☕" };
// Your own come first. They are kept in this browser only.
function showMine(now = "") {
  $("shelf").querySelectorAll("[data-mine]").forEach((b) => b.remove()); $("forget").hidden = !kept.list().length && !kept.wish;
  const at = $("shelf").querySelector("button:not(#begin)"); if (now) for (const b of $("shelf").querySelectorAll("button")) b.setAttribute("aria-current", "false");
  kept.list().filter((o) => typeof o.text === "string" && typeof o.name === "string").forEach((o, i) => {
    const b = document.createElement("button"); b.dataset.key = b.dataset.mine = `mine${i}`; b.title = o.name; b.setAttribute("aria-label", o.name); b.append(Object.assign(document.createElement("span"), { textContent: "⭐" })); b.append(false ? o.name : Object.assign(document.createElement("small"), { textContent: o.name }));
    b.setAttribute("aria-current", String(b.dataset.key === now)); b.onclick = () => { if (film) return; history.replaceState(null, "", location.pathname + location.search); $("answer").value = ""; open(o.text, { key: b.dataset.key }); scrollTo({ top: 0 }); }; $("shelf").insertBefore(b, at);
  });
}
$("forget").onclick = () => { kept.clear(); $("wish").value = ""; travel.home(); showMine(); travel.clean(); toast("Forgotten. Nothing of yours is kept here now."); };
{ const b = document.createElement("button"); b.dataset.key = "name"; b.setAttribute("aria-label", "Maya's name"); b.title = "Maya's name"; b.textContent = "👧"; b.onclick = () => { if (film) return; history.replaceState(null, "", location.pathname + location.search); $("answer").value = ""; trouble("", []); showYours(SAMPLE, "sample", "name"); scrollTo({ top: 0 }); }; $("shelf").append(b); }
for (const [key, r] of Object.entries(EXAMPLES)) {
  const b = document.createElement("button"); b.dataset.key = key; b.setAttribute("aria-label", r.name); b.title = r.name; b.textContent = FACES[key];
  b.onclick = () => { if (film) return; history.replaceState(null, "", location.pathname + location.search); $("answer").value = ""; open(r, { key }); if (innerWidth <= 820) scrollTo({ top: 0, behavior: "smooth" }); }; $("shelf").append(b);
}
showMine();

// Make one by hand for somebody. It is hung up again at every change, and glides to its new balance.
const bench = maker({ box: $("bench"), full: () => say(`${MOST.things} things is all it can hold.`, "Tap one up there to cut it off."), show: (d, tab) => { showYours(d, "make"); const [a, b] = { who: ["Who is it for?", "Their name hangs in the middle."], things: ["What should hang there?", innerWidth < 350 ? "Tap one up there to cut it off." : "Tap to hang it up. Tap it up there to cut it off."], note: [d.note.trim() || "What do you want to tell them?", d.note.trim() ? "They read this when they blow on it." : ""], colors: ["Pick the colors.", ""] }[tab]; say(a, b); $("mine").textContent = bench.last ? "Done" : "Next"; document.body.classList.toggle("at-things", tab === "things"); } });
function say(a, b) { $("title").textContent = a; $("line").textContent = b; $("title").classList.toggle("long", a.length > 44); }
function leaveYours() { yours = null; tick.top = 0; bench.leave(); clearTimeout(cut.timer); words(); }
function showYours(d, phase, key = null) {
  const made = design(d), same = yours && scene; if (!yours) { tick.top = 0; trouble("", []); }
  current = plain(made.recipe); hung = made.hung; report = made.report; scene = new Scene(hung, same && phase !== "gift" ? scene : null); yours = { d: made.made, phase }; failed = null; link = "";
  if (phase === "gift" && !calm) scene.lower(); if (phase !== "make") bench.leave();
  document.documentElement.style.setProperty("--on", pale(current.background) ? "#1d2433" : "#ffffff"); document.documentElement.style.setProperty("--wall", current.background);
  canvas.setAttribute("aria-label", `A hanging mobile${yours.d.to ? ` for ${yours.d.to}` : ""}. Press Enter to cut something off.`); $("facts").textContent = `${report.wide} cm wide and ${report.tall} cm tall, made of ${report.pieces} pieces.`;
  if (key !== null) for (const b of $("shelf").children) b.setAttribute("aria-current", String(b.dataset.key === key)); document.title = phase === "gift" ? hello(yours.d) : "danglewise: hang up a name and watch it find its balance"; news(""); words(); if (phase !== "make") makeLink();
}
// What the page says, and which buttons are there.
function words() {
  const p = yours?.phase, d = yours?.d, B = document.body.classList; B.toggle("solo", !!yours && !B.contains("open")); B.toggle("yours", !!yours); B.toggle("making", p === "make"); B.toggle("alone", /^(make|gift|blown)$/.test(p)); B.toggle("ready", p === "done"); B.toggle("gift", /^(gift|blown)$/.test(p)); B.toggle("warm", d?.wall === "#e0683c"); B.toggle("landing", p === "gift" && scene?.high > 0.12);
  $("whole").hidden = !yours || /^(make|gift|blown)$/.test(p) || B.contains("open"); $("go").textContent = p === "blown" ? "Again" : "Blow on it"; $("go").hidden = p === "done" || p === "make"; $("edit").hidden = $("sheet").hidden = p !== "done"; $("mine").hidden = p === "gift";
  $("mine").textContent = p === "done" ? "Send it" : p === "blown" ? "Make one back" : p === "make" ? (bench.last ? "Done" : "Next") : "Make one"; $("mic").hidden = !canBlow || !/^(sample|gift|blown)$/.test(p) || p !== "gift" && innerWidth < 350;
  if (p === "sample") say("Hang up somebody's name.", "Add things they love, and send it to them."); if (p === "done") say(d.to ? `Ready for ${d.to}.` : "Ready to send.", "Send it, or print it and hang it up for real."); if (p === "gift") say(hello(d), canBlow ? "Tap Blow on it. Or tap the microphone and really blow!" : "Blow on it."); if (p === "blown") say(d.note || (d.to ? `For ${d.to}.` : "It's all yours."), d.by);
}
$("mine").onclick = () => {
  if (film) return; wake(); const p = yours?.phase;
  if (p === "make") { if (!bench.next()) { const d = bench.done(), text = JSON.stringify({ hung: d }); kept.keep({ name: d.to || "Yours", text }); showMine("mine0"); showYours(d, "done", "mine0"); level(); for (const o of scene.items) { o.turn = Math.sin(o.turn) * 0.3; o.spin = 0; } // it faces you when it is ready
    } return; }
  if (p === "done") { sendYours(); return; }
  history.replaceState(null, "", location.pathname + location.search); document.body.classList.remove("open"); scrollTo({ top: 0 }); bench.start(p === "blown" ? { to: yours.d.by, by: yours.d.to, things: ["heart", "star"] } : null);
};
$("edit").onclick = () => { if (!film && yours) bench.start(yours.d); }; $("sheet").onclick = () => $("print").click();
$("whole").onclick = () => { document.body.classList.add("open"); words(); if (innerWidth <= 820) $("panel").scrollIntoView({ behavior: calm ? "auto" : "smooth" }); };
function sendYours() {
  const b = $("mine"), done = (t) => { b.textContent = t; if (t === "Copied" && yours?.phase === "done") say("Link copied.", `Now paste it in a chat${yours.d.to ? ` with ${yours.d.to}` : ""}.`); clearTimeout(sendYours.timer); sendYours.timer = setTimeout(() => { if (yours?.phase === "done") b.textContent = "Send it"; }, 3000); };
  if (link) send({ title: hello(yours.d), url: link, copied: "Copied", say: done }); else send({ title: hello(yours.d), text: JSON.stringify(current), copied: "Copied", say: done });
}
// Blowing on the phone itself. Only how loud it is counts, and nothing is recorded or sent.
const canBlow = !!navigator.mediaDevices?.getUserMedia && isSecureContext; let ear = null;
$("mic").onclick = async () => {
  if (ear) { ear.stop(); return; } wake(); let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch { toast("The microphone stays off. Tap Blow on it instead."); return; }
  const c = new AudioContext(), a = c.createAnalyser(), low = c.createBiquadFilter(), data = new Float32Array(1024); a.fftSize = 1024; low.type = "lowpass"; low.frequency.value = 400; c.createMediaStreamSource(stream).connect(low).connect(a); c.resume?.(); let quiet = 0, calmest = 0.02;
  const t = setInterval(() => { a.getFloatTimeDomainData(data); const loud = Math.sqrt(data.reduce((s, v) => s + v * v, 0) / data.length); if (loud > Math.max(0.05, calmest * 3)) { quiet = 0; if (scene && !film) scene.blow(Math.min(0.3, loud * 0.8) * (calm ? 0.4 : 1), 1); if (yours?.phase === "gift") { yours.phase = "blown"; words(); } } else { calmest += (loud - calmest) * 0.05; if ((quiet += 0.06) > 25) ear?.stop(); } }, 60);
  ear = { stop() { clearInterval(t); stream.getTracks().forEach((k) => k.stop()); c.close(); ear = null; $("mic").setAttribute("aria-pressed", "false"); $("mic").setAttribute("aria-label", "Blow into the microphone"); } }; $("mic").setAttribute("aria-pressed", "true"); $("mic").setAttribute("aria-label", "Turn the microphone off"); if (yours?.phase === "gift") say(hello(yours.d), "I'm listening. Blow!"); else if (!yours) toast("Now blow on your screen.");
};
document.addEventListener("visibilitychange", () => { if (document.hidden) ear?.stop(); });
const given = $("mobile-recipe"); // set when an AI agent saved this page with a mobile inside
if (!(await fromLink())) { if (!(given && (await open(given.textContent, { shared: true })))) { if (kept.away) { const [key, r] = Object.entries(EXAMPLES)[0]; await open(r, { key }); } else showYours(SAMPLE, "sample", "name"); } if (/^#(mobile|hung)=/.test(location.hash)) brokenLink(); }
document.body.classList.add("there");
requestAnimationFrame(tick);
window.danglewise = { get yours() { return yours; }, get scene() { return scene; }, get view() { return view; }, sheets };
