# danglewise

**Hang up somebody's name with a whale, a moon and a cake. It works out the balance for you. Send it to them, or print it and hang it up for real.**

**[Open danglewise](https://ravistakumar.github.io/danglewise/)** on your phone or computer. Nothing to install, no account.

[![A mobile with the name Oscar, a moon, a star, a dog and a rocket hangs still, then turns in the air, and a message appears: Fly high, little captain, Grandpa. Then someone presses Make one, types Oscar, and hangs up a whale, a dog and a rocket. They tap the whale to cut it off: everything tips over and finds its balance again. They write the message, pick a color and press Send it. A friend opens the link, the mobile comes down from the ceiling, and when they press Blow on it they can read the message. Then someone asks an AI for four cats and one fish, copies its answer and pastes it back, and the printed sheets slide in.](docs/film.gif)](docs/film.mp4)

<sub>66 seconds, no sound. [Sharper video](docs/film.mp4). The page is real. The chats are mock-ups, and the AI's answer is [one of the examples](examples/cats.json).</sub>

## Make one for somebody

1. [Open danglewise](https://ravistakumar.github.io/danglewise/) and press **Make one**. Type their name: every letter hangs on its own thread.
2. Tap a whale, a rocket or any of the 18 things to hang it up. Tap it on the mobile to cut it off. Everything tips over, and then finds its new balance.
3. Write a message, pick the colors and press **Done**.
4. Press **Send it**. On a phone, pick who gets it. On a computer the link is copied, so paste it into a message. The link holds the whole mobile. Your own copy stays in your browser.

Your friend sees it come down from the ceiling. When they blow on it, your message appears. They can tap the button, or tap the microphone and really blow: the page only listens to how loud it is, and nothing is recorded or sent.

**Print it** gives the same mobile on paper, with every hole in the right place.

## Ask your AI for any other one

1. [Open danglewise](https://ravistakumar.github.io/danglewise/).
2. On a computer, press **Or ask an AI for one**. On a phone, scroll down. Say what should hang there and tap **ChatGPT**, **Claude** or **Gemini**. Your request is copied and the chat opens: paste it there and send it. Any other chatbot works too. The answer looks like code. That is right: copy all of it.
3. Come back and press **Paste the answer**. Press **Blow on it**. Tap a figure to cut it off, and watch the mobile tip.
4. Press **Print it** and use card. Cut out the pieces, glue them and tie them together. The first page shows how.

The whole app is one file, so you can also keep it: open [`danglewise.html`](danglewise.html) here on GitHub, press the download button, and open the saved file on your computer. It works offline. danglewise itself sends nothing anywhere: the only thing that sees your idea is the chatbot you paste it into.

![A mobile with a whale, a boat, a moon and stars hangs level. The whale is cut off and everything tips over. It is hung back up and turns in the breeze](docs/demo.gif)

## How it works

Mobiles look simple until you make one. Every thread has to be tied at exactly the right spot, and moving one figure moves all the others. danglewise weighs each piece from its outline, works out every hole and thread length, and prints the pieces with the holes already marked. You only have to think up something lovely.

A baby's name with a sleepy sun. Your dog chasing everything he has ever stolen. The office, in orbit around the coffee.

```mermaid
flowchart TD
    A[Your idea] --> B[Your AI writes<br/>a small recipe]
    B --> C[danglewise<br/>works out every balance point]
    C -->|good| D[Print it, hang it up]
    C -->|a problem| E[A message to paste<br/>back to your AI]
    E --> B
```

## Making it for real

You need card, scissors, glue, a ruler, a needle and thread.

- Print every page on the **same card**, at 100%. Any card from 160 to 250 g/m² works, because only the weight of one piece compared with another matters. A4 and Letter both work.
- Each piece comes twice, for the front and the back. Figures: glue the two halves with the thread between them. Arms: glue first, let them dry, then make the holes.
- Tie it from the bottom up. The drawing shows how long each thread is, and beside each hole is a tiny picture or letter that says what hangs there.
- Still a little crooked? A drop of glue or a bit of tape on the side that is too high fixes it.

It is a decoration, not a toy. Hang it high, out of reach of babies and small children.

## Let your AI agent do all of it

You need [Node.js](https://nodejs.org) 20 or newer and a copy of this repository. There is nothing else to install.

**Apps that support MCP** (Claude Desktop, Cursor and many others): add this to the app's MCP settings, with your own path.

```json
{
  "mcpServers": {
    "danglewise": { "command": "node", "args": ["/path/to/danglewise/bin/danglewise.mjs", "mcp"] }
  }
}
```

Then say "make a mobile with my daughter's name and three foxes". The AI gets a picture of the hanging mobile, so it can look at its own design and improve it. The page lands in a `danglewise` folder in your home folder.

**Coding agents** (Claude Code, Codex and others that read skills): point the agent at [`skills/danglewise/SKILL.md`](skills/danglewise/SKILL.md).

**Scripts:**

```bash
node bin/danglewise.mjs make examples/whale.json --picture
```

It writes the page and a picture, and exits with 0 when the mobile hangs level and 1 when the recipe needs changes, and says which. `--json` prints the same as data.

## What a recipe looks like

<details>
<summary>See a complete example</summary>

The AI draws figures from simple shapes and says what hangs from what. It never has to think about balance. This is a complete mobile:

```json
{
  "name": "Day and night",
  "background": "#23395b",
  "figures": [
    { "name": "sun", "size": 8, "parts": [{ "shape": "oval", "size": [8, 8], "at": [0, 0], "color": "#ffbf3c" }] },
    { "name": "star", "size": 5, "parts": [{ "shape": "star", "size": [5, 5], "at": [0, 0], "color": "#fff3b0" }] }
  ],
  "mobile": { "arm": 20, "color": "#ffffff", "hang": ["sun", { "arm": 12, "color": "#ffffff", "hang": ["star", "star"] }] }
}
```

The full format is in the [guide the AI reads](skills/danglewise/SKILL.md), and there are five mobiles to start from in [`examples`](examples).

</details>

## Good to know

- **How does it know the weight?** Everything is cut from the same card, so twice the area weighs twice as much. danglewise measures the area inside each cutting line, including the arms.
- **What does it check?** That every figure is one solid piece and hangs upright, that no side is too heavy for its arm, and that nothing can touch, whichever way it turns. If something is wrong, the page writes a fix request for your AI.
- **What does it leave out?** The weight of the thread, glue and ink. They are small, but they are why a real one may need that drop of glue.
- **How sure is it?** The tests weigh and balance every example in a second way. Nobody has hung a real one yet. If yours goes wrong, please [open an issue](https://github.com/ravistakumar/danglewise/issues) with a photo.

## Licence

[MIT](LICENSE). The mobiles you make are yours.
