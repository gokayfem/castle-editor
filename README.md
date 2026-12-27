# Castle editor

[Open the editor](https://gokayfem.github.io/castle-editor/) · [Build and deployment history](https://github.com/gokayfem/castle-editor/actions/workflows/pages.yml)

Pick a part, point at the castle, and the editor works out the fit, previews it, and adds or carves it when you click. One castle, twenty styles.

Parts: towers, walls, gates, bridges, windows, four buildings (hall, chapel, keep, house) that join walls, towers and each other, and four buttresses (flying, double, tracery, stepped). Every part has its own sizes; towers and buildings also have an elevation, which raises the ground under them. Select a part to change it with sliders or handles, or drag it somewhere else.

`dist/index.html` is the whole app in a single file. Open it from any web server.

## Build and run

```bash
npm ci
```

```bash
node build.mjs
```

```bash
python3 -m http.server 8123 --directory dist
```

`node build.mjs --dev` skips minifying. `--only=5,14` bundles just those styles.

## Deployment

GitHub Actions runs the randomized editing checks and builds each pull request with Node.js 24. A passing push to `main` publishes only `dist/` to GitHub Pages. You can also run the workflow manually on `main`. To roll back, revert the change on `main` and let the workflow redeploy.

Run `npm test` locally to check the placement solver. Use Chrome with WebGL 2 for interactive testing. Reference images for optional gallery comparisons are external to this repository.

## Where things are

| Path | What it does |
|---|---|
| `src/core/castle.js` | The castle as data, the plan worked out from it, picking, and the starting scenes |
| `src/core/fit.js` | `fit()`: turns a pointer hit into a finished new state plus a note |
| `src/core/dims.js` | Sizes, handles and moving for a part that already stands |
| `src/core/land.js` | Grows the island, its terraces and the landing rocks from the plan |
| `src/kit/` | Modelling vocabulary (`lib.js`) and the default parts every style can override (`parts.js`, and `annex.js` for buildings and buttresses) |
| `src/render/` | WebGL2 engine: shadows, reflections, AO, ink lines, bloom, paint filters, per-style grade |
| `src/stage.js` | Rebuilds only parts whose inputs changed, in two workers |
| `src/styles/NN_name.js` | One file per style: palette, light, geometry hooks and shaders |
| `src/main.js` | Interface, camera, undo, saving |

The preview is not an approximation. `fit()` returns the complete castle that a click would commit, and the stage draws the parts that differ from the current one.

## Add a style

Copy any file in `src/styles`, change `id` and `n`, and rebuild. The build finds it by its `NN_` prefix. A style only has to name what differs from the default kit.

## Sky and water

A style paints its own sky in `sky(rd, uv)`. `skyQ(uv)` gives world units on screen with y = 0 at the horizon and x turning with the camera; a full turn is 96 units, so patterns that repeat every 96, 48, 32 or 24 units have no seam. When `uv.x < -.5` the caller is the environment map or the mirror pass, which want a simple tone. `horizon` in the style sets how far away the water meets the sky.

## Check it

| Command | Checks |
|---|---|
| `node tools/shot.mjs 14` | Renders a style beside its gallery reference (needs `refs/gNN.jpg`; `--state=file.json` loads a castle, e.g. `tools/states/sizes.json`) |
| `node tools/play.mjs` | Places, carves, removes and undoes parts in the running app |
| `node tools/build-play.mjs` | Adds buildings and buttresses, then sizes, raises and moves parts |
| `node tools/hallwin.mjs` | Cuts a window into a building and selects buttresses |
| `node tools/touch.mjs` | The same work on a phone-sized screen, by touch |
| `node tools/fuzz.mjs 40` | Tens of thousands of random edits, checking that every accepted one leaves a sound castle (`--build` also builds the geometry) |
| `node tools/switch.mjs` | Switches through every style and edits in each |
| `node tools/cost.mjs` | Build time, triangle count and bad vertices for every part |
| `node tools/gpu.mjs` | Frame time per style |
| `node tools/motion.mjs` | Compares frames 1/30 s apart to catch water or clouds that pop or flicker |
| `node tools/chrome.mjs` | Screenshots the interface in each style |

The tools drive an installed Google Chrome.

## Credits

Hash and noise functions follow [shader-skills](https://github.com/gokayfem/shader-skills), and several material recipes are adapted from [glsl-studies](https://github.com/gokayfem/glsl-studies). Files that use them say so at the top. Rendering is built on [three.js](https://threejs.org). Type is Grenze Gotisch and Alegreya Sans.
