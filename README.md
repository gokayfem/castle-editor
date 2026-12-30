# Castle editor

[Open the editor](https://gokayfem.github.io/castle-editor/) · [Build and deployment history](https://github.com/gokayfem/castle-editor/actions/workflows/pages.yml)

[![Crown Harbour in the castle editor with the toolbar and style gallery visible](docs/crown-harbour.jpg)](https://gokayfem.github.io/castle-editor/)

Pick a part, point at the castle, and the editor works out the fit, previews it, and adds or carves it when you click. One castle, forty styles.

The original editor code, including the procedural modeling tools, and documentation are available under the [MIT License](LICENSE). Each build includes the editor, three.js and font license notices in `licenses.txt`.

> [!WARNING]
> The editor's MIT license does not cover the supplied castle designs (including Crown Harbour), gallery thumbnails or screenshots. Check for separate reuse terms or ask the rights holder before redistributing or selling these assets. Using the editor does not place your own original designs under MIT.

Choose **Start from → Crown Harbour** to explore the island from the release film. Select a tower to resize it, use Land to reshape the coast, or switch styles to see the same castle in a different setting. Undo returns to your previous castle.

| Tool | Key | Places |
|---|---|---|
| Tower, Wall, Gate, Bridge, Window | 2–6 | The castle itself. A wall joins two towers, a bridge leaves a gate, a window is cut into masonry |
| Building | 7 | Hall, chapel, keep, house, manor, bell tower, windmill, rotunda. They join walls, towers and each other |
| Buttress | 8 | Flying, double, tracery, stepped |
| Extension | 9 | Stairs up to a new doorway, balconies, docks with a boat |
| Land | L | Ground, hill, cove, path |

1 selects, X removes, Z undoes, 0 resets the view. Every part has its own sizes; towers and buildings also have an elevation, which raises the ground under them. Select a part to change it with sliders or handles, or drag it somewhere else. What depends on a part follows it: a hill carries what stands on it, stairs own the doorway they lead to, and a dock is removed if its water is.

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
| `src/parts/` | One file per part: its data, name, icon, kinds, sliders, handles, and the rule that finds where it goes |
| `src/core/fit.js` | `fit()`: turns a pointer hit into a finished new state plus a note, using the rules in `src/parts/` |
| `src/core/dims.js` | Sizes, handles and moving for a part that already stands |
| `src/core/land.js` | Grows the island, its terraces and the landing rocks from the plan, then adds and cuts the land you shaped |
| `src/core/foot.js` | Building outlines: rectangle, round, L-shaped |
| `src/kit/` | Modelling vocabulary (`lib.js`) and the default parts every style can override (`parts.js`; `annex.js` for buildings and buttresses; `extras.js` for extensions, paths and special roofs) |
| `src/render/` | WebGL2 engine: shadows, reflections, AO, ink lines, bloom, paint filters, per-style grade |
| `src/stage.js` | Rebuilds only parts whose inputs changed, in two workers |
| `src/styles/NN_name.js` | One file per style: palette, light, geometry hooks and shaders |
| `src/main.js` | Interface, camera, undo, saving |

The preview is not an approximation. `fit()` returns the complete castle that a click would commit, and the stage draws the parts that differ from the current one.

## Add a part

- **A building:** add an entry to `HALLS` in `src/parts/buildings.js` with its sizes, outline (`foot`), roof (`top`) and the doors and windows it starts with. Walls, doors and tiles come from hooks every style already has, so it works in all forty.
- **An extension:** add an entry to `EXTRAS` in `src/parts/extra.js` with a `frame` (its geometry facts) and a `fit` (where it goes), and a build function in `src/kit/extras.js`.
- **Land:** add an entry to `GROUNDS` in `src/parts/ground.js`.

Then run `node tools/sheet.mjs` to see it in every style and `node tools/parts.mjs` to build it in every style and size. Where a style needs its own version, override the hook in that style's `kit`.

A castle is plain data in eight lists. `tidy()` fills in lists that a saved castle does not have, so older saves keep opening.

## Add a style

Copy any file in `src/styles`, change `id` and `n`, and rebuild. The build finds it by its `NN_` prefix. A style only has to name what differs from the default kit.

## Sky and water

A style paints its own sky in `sky(rd, uv)`. `skyQ(uv)` gives world units on screen with y = 0 at the horizon and x turning with the camera; a full turn is 96 units, so patterns that repeat every 96, 48, 32 or 24 units have no seam. When `uv.x < -.5` the caller is the environment map or the mirror pass, which want a simple tone. `horizon` in the style sets how far away the water meets the sky.

## See-through parts and sprites

`glass: ['GLASS', 'FX']` in a style names the materials that are drawn after everything else and blended over it, far sides first. For those, the colour a shader returns is the light added in front and `s.alpha` is how much of what lies behind is held back. `K.motes()` places small camera-facing sprites (snow, fireflies, mist) in material `FX`.

## Check it

| Command | Checks |
|---|---|
| `node tools/shot.mjs 14` | Renders a style beside its gallery reference (needs `refs/gNN.jpg`; `--state=file.json` loads a castle, e.g. `tools/states/sizes.json`) |
| `node tools/play.mjs` | Places, carves, removes and undoes parts in the running app |
| `node tools/build-play.mjs` | Adds buildings and buttresses, then sizes, raises and moves parts |
| `node tools/town-play.mjs` | Shapes land and adds the newer buildings, stairs, a balcony, a dock and a path |
| `node tools/sheet.mjs` | One scene in all forty styles, side by side |
| `node tools/parts.mjs` | Builds every part in every style, at normal and extreme sizes, and looks for errors and heavy meshes |
| `node tools/hallwin.mjs` | Cuts a window into a building and selects buttresses |
| `node tools/touch.mjs` | The same work on a phone-sized screen, by touch |
| `node tools/fuzz.mjs 40` | Tens of thousands of random edits, checking that every accepted one leaves a sound castle (`--build` also builds the geometry) |
| `node tools/switch.mjs` | Switches through every style and edits in each |
| `node tools/cost.mjs` | Build time, triangle count and bad vertices for every part |
| `node tools/bench.mjs` | Builds Copper Works in Steampunk three times. Reports unique mesh build time, terrain time, index bytes and a geometry checksum. Optional arguments are scene JSON path, style number and run count. Set `CASTLE_SRC` to compare another source directory. |
| `node tools/gpu.mjs` | Frame time per style |
| `node tools/motion.mjs` | Compares frames 1/30 s apart to catch water or clouds that pop or flicker |
| `node tools/chrome.mjs` | Screenshots the interface in each style |

The tools drive an installed Google Chrome.

## Credits

Hash and noise functions follow [shader-skills](https://github.com/gokayfem/shader-skills), and several material recipes are adapted from [glsl-studies](https://github.com/gokayfem/glsl-studies). Files that use them say so at the top. Rendering is built on [three.js](https://threejs.org). Type is Grenze Gotisch and Alegreya Sans.

## Citation

If you use this repository in your work, please cite it using the BibTeX below or the [citation metadata](CITATION.cff). Please also cite any third-party work you use.

Repository maintained by [Gökay Aydoğan](https://www.researchgate.net/profile/Goekay-Aydogan-2) at [fal.ai](https://fal.ai) ([ORCID](https://orcid.org/0000-0002-2343-9433) · [gokay@fal.ai](mailto:gokay@fal.ai)).

<details>
<summary>📚 <i>BibTeX</i></summary>

```bibtex
@misc{aydogan2026castleeditor,
  author       = {Gökay Aydoğan},
  title        = {{Castle editor}},
  year         = {2026},
  howpublished = {\url{https://github.com/gokayfem/castle-editor}},
  note         = {GitHub repository, fal.ai},
  url          = {https://github.com/gokayfem/castle-editor}
}
```

</details>
