// Every part the editor can place, in dock order. A part is one file here: where its data lives (`list`), its name, icon and
// hint, its kinds, the sliders and handles it offers, and the rule that finds where it goes (`fit`). Meshes come from
// src/kit, where styles can override them. To add a building, add an entry to buildings.js; an extension, to extra.js.
import tower from './tower.js';
import wall from './wall.js';
import gate from './gate.js';
import bridge from './bridge.js';
import window from './window.js';
import hall from './building.js';
import brace from './brace.js';
import extra from './extra.js';
import land from './ground.js';
export const PARTS = [tower, wall, gate, bridge, window, hall, brace, extra, land], PART = Object.fromEntries(PARTS.map(p => [p.id, p])), KEYS = ['towers', 'walls', 'openings', 'bridges', 'halls', 'braces', 'extras', 'grounds'];
/** The definition behind a placed part, from the list it sits in. */
export const defOf = list => PARTS.find(p => p.list === list);
export { HALLS } from './buildings.js';
export { BRACES } from './brace.js';
export { EXTRAS } from './extra.js';
export { GROUNDS } from './ground.js';
