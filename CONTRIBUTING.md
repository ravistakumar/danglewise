# Contributing

New example mobiles and shapes are the most welcome contributions. So are photos of real ones, with a note on how level they hang.

- No dependencies. You need Node.js 20 or newer and nothing else.
- `src/core/shapes.js` holds the shapes, and finds the cutting line around a figure and its weight. `src/core/mobile.js` works out the tie points and thread lengths, from the bottom up.
- `src/core/report.js` checks that it will hang properly. `src/core/recipe.js` reads what an AI wrote and explains mistakes. `src/core/sheets.js` lays the pieces out on paper.
- `src/core/prompt.js` is what every AI reads. If you add a shape, explain it there.
- `src/web` is the page, and `src/web/scene.js` is the mobile that turns in the breeze. `npm run build` joins everything into `danglewise.html` and refreshes `skills/danglewise/SKILL.md`. Commit both.
- `npm test` runs all the checks.

If a mobile you made hangs crooked, please open an issue with the recipe and a photo.
