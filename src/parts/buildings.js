// Buildings. One entry is one building: its sizes in metres, its outline, its roof, and the doors and windows it starts with.
// Sizes: w along the ridge (or across a round one), d depth, h to the eaves, rise of the gable, crown: what stands above a flat top.
// facing: 'viewer' turns a free-standing one towards the camera instead of squaring it to the nearest wall.
// foot: left out = rectangle, 'round', or 'L' (two wings, `wing` metres deep). top: kit hook that builds the roof
// (left out: gable or battlements). The masonry, trims, doors and tiles come from hooks every style already has, so a new
// entry works in all styles; a style can still replace the hook named in `top` or `body`.
import { clamp } from '../core/rng.js';
import { footprint } from '../core/foot.js';

const even = n => Array.from({ length: n }, (_, i) => (i + .5) / n);
export const HALLS = {
  hall: { name: 'Hall', w: 5.4, d: 3.5, h: 3.1, rise: 2.0, slot: 1.7, furnish: homely },
  chapel: { name: 'Chapel', w: 6.6, d: 3.3, h: 4.3, rise: 2.7, slot: 1.55,
    furnish({ H, nw, add, skip }) { for (const s of [0, 2]) even(nw).forEach(f => add(s, f, .95, { kw: .62, kh: clamp((H - 1.7) / 1.8, .6, 1.7) })); add(1, .5, H - .75, { kw: 1.05, kh: .66, sh: 'circle' }); const ds = skip.includes(3) ? 1 : 3; add(ds === 3 ? 3 : 1, .5, 0, { kind: 'door', kw: 1.05, kh: 1.05 }); if (ds === 3) add(3, .5, H - .75, { kw: 1.05, kh: .66, sh: 'circle' }); } },
  keep: { name: 'Keep', w: 4.1, d: 4.1, h: 7.0, rise: 0, astride: true,
    furnish({ W, H, add, skip }) { add(skip.includes(0) ? 1 : 0, .5, 0, { kind: 'door' }); for (const s of [0, 1, 2, 3]) { add(s, .5, H * .52, { kw: .7, kh: .72 }); if (W > 3 && H > 5) for (const f of [.27, .73]) add(s, f, H * .28, { kw: .34, kh: .5 }); } } },
  house: { name: 'House', w: 3.3, d: 2.8, h: 2.3, rise: 1.7, slot: 1.7, furnish: homely },
  belfry: { name: 'Bell tower', w: 2.7, d: 2.7, h: 7.2, rise: 0, crown: 4.7, top: 'belfry',
    furnish({ H, add, skip }) { add(skip.includes(0) ? 1 : 0, .5, 0, { kind: 'door', kw: .9 }); for (const s of [0, 1, 2, 3]) { add(s, .5, H * .44, { kw: .36, kh: .5 }); if (H > 5) add(s, .5, H * .7, { kw: .36, kh: .5 }); } } },
  mill: { name: 'Windmill', w: 3.1, d: 3.1, h: 5.3, rise: 0, crown: 2.3, foot: 'round', top: 'millTop', facing: 'viewer',
    furnish({ H, add, skip }) { const d = [0, 1, 3, 2].find(s => !skip.includes(s)); add(d, .5, 0, { kind: 'door', kw: .9, kh: .92 }); for (const s of [0, 1, 2, 3]) if (s !== d) add(s, .5, H * .22, { kw: .42, kh: .42 }); for (const s of [1, 3]) add(s, .5, H * .56, { kw: .36, kh: .36 }); } },
  rotunda: { name: 'Rotunda', w: 5.4, d: 5.4, h: 3.0, rise: 0, crown: 3.4, foot: 'round', top: 'rotundaTop',
    furnish({ H, add, skip }) { const d = [0, 1, 3, 2].find(s => !skip.includes(s)), kh = clamp((H - 1.5) / 1.8, .35, 1.1); add(d, .5, 0, { kind: 'door' }); for (const s of [0, 1, 2, 3]) for (const f of s === d ? [.1, .9] : [.17, .5, .83]) add(s, f, .8, { kw: .55, kh }); } },
  manor: { name: 'Manor', w: 6.4, d: 5.8, h: 3.5, rise: 1.9, foot: 'L', wing: 2.9,
    furnish({ F, H, add, skip }) { const two = H > 3, v0 = two ? .55 : clamp(H * .3, .6, 1.2), kh = two ? .5 : .7; let door = false; for (let s = 0; s < F.n; s++) { const L = F.side(s).L, n = Math.max(1, Math.floor((L - .4) / 1.35)); even(n).forEach((f, i) => { const d = !door && !skip.includes(s) && s !== 2 && i === n - 1; if (d) { door = true; add(s, f, 0, { kind: 'door' }); } else add(s, f, v0, { kw: .5, kh }); if (two) add(s, f, H - 1.25, { kw: .46, kh: .42 }); }); } } },
};
/** Houses and halls: a door in the middle, windows around it, a small one in each gable. */
function homely({ H, nw, add, k }) { const dr = Math.floor(nw / 2), vv = clamp(H * .3, .6, 1.2), kh = clamp((H - vv - .55) / 1.8, .35, .85); even(nw).forEach((f, i) => i === dr ? add(0, f, 0, { kind: 'door' }) : add(0, f, vv, { kw: .62, kh })); even(nw).forEach(f => add(2, f, vv, { kw: .62, kh })); for (const s of [1, 3]) { add(s, .5, H * .98, { kw: .5, kh: .42 }); if (k === HALLS.hall) for (const f of [.28, .72]) add(s, f, vv, { kw: .55, kh }); } }

/** Size of a building in metres. */
export const sizeOf = h => { const k = HALLS[h.kind] || HALLS.hall, W = k.w * (h.w || 1); return { k, W, D: k.foot === 'round' ? W : k.d * (h.d || 1), H: k.h * (h.h || 1) }; };
/** Windows and a door for a new building. skip: walls that lean on something (0 front, 1 right, 2 back, 3 left). */
export function furnish(h, skip = []) {
  const { k, W, D, H } = sizeOf(h), O = [], add = (side, f, v, x) => { if (!skip.includes(side)) O.push({ kind: 'window', host: h.id, s: side + f, v, ...x }); };
  k.furnish({ k, W, D, H, F: footprint(h, k, { x: 0, z: 0, r: 0, W, D, H, y: 0, rise: k.rise }), nw: Math.max(1, Math.floor((W - .5) / (k.slot || 1.7))), add, skip }); return O;
}
