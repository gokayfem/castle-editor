// Land you shape by hand, on top of the island the castle grows for itself. Each kind says what it does to the one distance
// field that draws turf, cliffs and shoreline: `add` joins ground to it, `cut` takes ground away, `lift` raises a terrace.
import { clamp, mix, PI } from '../core/rng.js';
import { uid, q4, r3, clone, segD, along, no, yes, m1, REACH, abs, row } from '../core/fitkit.js';

/** Signed distance to an ellipse, good enough for a shoreline that is wobbled anyway. */
const oval = (x0, z0, r, a, b) => { const c = Math.cos(r), s = Math.sin(r); return (x, z) => { const dx = x - x0, dz = z - z0, p = dx * c - dz * s, q = dx * s + dz * c, k = Math.hypot(p / a, q / b), g = Math.hypot(p / a / a, q / b / b); return k < 1e-4 ? -Math.min(a, b) : k * (k - 1) / g; }; };
export const GROUNDS = {
  ground: { name: 'Ground', w: 6, d: 6, hint: 'Point at the sea or the shore to add ground' },
  hill: { name: 'Hill', w: 6, d: 6, y: 1.5, hint: 'Point at the island or the sea; what stands there rides up with it' },
  cove: { name: 'Cove', w: 5, d: 5, hint: 'Point at the shore to let the sea in' },
  path: { name: 'Path', w: 1.1, hint: 'Point where the path from the nearest door should lead' },
};
/** Settings turned into field and outline. Paths need the finished land, see trail(). */
export function groundFrame(o) { const K = GROUNDS[o.kind]; if (o.kind === 'path') return null; const a = K.w * (o.w || 1) / 2, b = K.d * (o.d || 1) / 2, e = o.kind === 'hill' ? o.y ?? K.y : 0; return { id: o.id, kind: o.kind, x: o.x, z: o.z, r: o.r || 0, a, b, e, d: oval(o.x, o.z, o.r || 0, a, b) }; }
/** A path runs from a doorway to where you pointed, leaving the door square on. */
export function trail(plan, o) {
  const A = plan.doorways().find(d => d.id === o.from), B = o.to && plan.doorways().find(d => d.id === o.to); if (!A) return null; const p0 = [A.x, A.z], p3 = B ? [B.x, B.z] : [o.x, o.z], L = Math.hypot(p3[0] - p0[0], p3[1] - p0[1]), k = Math.min(L * .45, 3.2), p1 = [p0[0] + A.nx * k, p0[1] + A.nz * k], p2 = B ? [p3[0] + B.nx * k, p3[1] + B.nz * k] : [mix(p3[0], p1[0], .35), mix(p3[1], p1[1], .35)];
  const n = Math.max(3, Math.ceil(L / .45)), pts = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = 1 - t; return [0, 1].map(j => s * s * s * p0[j] + 3 * s * s * t * p1[j] + 3 * s * t * t * p2[j] + t * t * t * p3[j]); }); return { id: o.id, kind: 'path', pts, w: 1.1 * (o.w || 1), L, end: p3, d: (x, z) => { let d = 1e9; for (let i = 0; i < n; i++) d = Math.min(d, segD(x, z, pts[i], pts[i + 1])); return d - 1.1 * (o.w || 1) / 2; } };
}
const size = (o, K) => [{ ...row('w', o.kind === 'path' ? 'Width' : 'Length', K.w, o.kind === 'path' ? .7 : .4, o.kind === 'path' ? 2 : 2.6) }, ...(K.d ? [row('d', 'Width', K.d, .4, 2.6)] : [])];

export default {
  id: 'land', list: 'grounds', p: 'l', label: 'Land', hint: 'Point at the sea to add ground, or at the island to raise or cut it',
  verb: 'add', kinds: GROUNDS, kind0: 'ground', name: o => GROUNDS[o.kind].name, verbOf: o => o.kind === 'cove' ? 'cut' : 'add',
  icon: '<path class="f" d="M2 21c3-7 8-3 11-7s9-6 17 6l-3 9H6z"/><path d="M2 21c3-7 8-3 11-7s9-6 17 6c-9 3-19 3-28 1zM4 24l2 6M10 24.500V31M16 25v7M22 24.500V31M28 23l-2 7"/>',
  rowsNew: (m, o) => { const K = GROUNDS[o.kind] || GROUNDS.ground; return [...size(o, K), ...(K.y ? [row('y', 'Height', 1, .5, 6, { step: .25, start: K.y })] : [])]; },
  rows(plan, o) { const K = GROUNDS[o.kind], q = plan.G.get(o.id); if (!q) return []; const R = size(o, K), out = [{ ...R[0], value: q.kind === 'path' ? q.w : q.a * 2 }]; if (K.d) out.push({ ...R[1], value: q.b * 2 }); if (K.y) out.push({ ...row('y', 'Height', 1, .5, 6, { step: .25, start: K.y }), value: q.e }); if (K.d) out.push({ ...row('r', 'Turn', 1, -90, 90, { unit: '°', step: 5 }), value: Math.round((o.r || 0) * 180 / PI) }); return out; },
  grips(plan, o, cam, add) {
    const q = plan.G.get(o.id); if (!q) return; if (q.kind === 'path') return; const y = q.kind === 'cove' ? .1 : q.e + .15, c = Math.cos(q.r), s = Math.sin(q.r), ax = [c, 0, -s], az = [s, 0, c], sg = v => v[0] * cam.t[0] + v[2] * cam.t[2] < 0 ? -1 : 1, u = sg(ax), w = sg(az);
    add('w', [q.x + ax[0] * u * (q.a + .4), y, q.z + ax[2] * u * (q.a + .4)], ax.map(v => v * u), 2); add('d', [q.x + az[0] * w * (q.b + .4), y, q.z + az[2] * w * (q.b + .4)], az.map(v => v * w), 2); add('y', [q.x, q.e + .9, q.z], [0, 1, 0], 1);
  },
  fit({ plan, S, G, hit, opt, redo }) {
    const kind = GROUNDS[opt.kind] ? opt.kind : 'ground', K = GROUNDS[kind], L = plan.land; if (Math.hypot(G[0], G[2]) > REACH) return no('Too far out to sea', G); const x = q4(G[0]), z = q4(G[2]), n = clone(S), o = { id: uid('l'), kind, x, z };
    if (kind === 'path') {
      const D = plan.doorways(), near = D.map(d => ({ d, l: Math.hypot(d.x - G[0], d.z - G[2]) })).sort((a, b) => a.l - b.l); if (!D.length) return no('A path starts from a gate, a door, stairs or a dock', G); let to = near[0].l < 1.7 ? near.shift() : null; const src = near.filter(q => !S.grounds.some(g => g.kind === 'path' && to && (g.from === q.d.id && g.to === to.d.id || g.to === q.d.id && g.from === to.d.id))); if (!src.length) return no('Point where the path should lead', G); let why = null;
      for (const q of src.slice(0, 4)) {
        if (q.l < 1.7 || q.l > 26) continue; const p = { id: o.id, kind, from: q.d.id, x, z }; if (to) p.to = to.d.id; if (opt.w && Math.abs(opt.w - 1) > .004) p.w = opt.w; const t = trail(plan, p), e = L.lift(q.d.x, q.d.z); if (!t) continue;
        if (t.pts.some(([a, b], i) => i > 1 && i < t.pts.length - 2 && plan.solidAt(a, b))) { why ||= 'Something stands in the way of the path'; continue; } if (t.pts.some(([a, b]) => L.d(a, b) > -.15)) { why ||= 'The path would run into the water'; continue; } if (t.pts.some(([a, b]) => Math.abs(L.lift(a, b) - e) > .05)) { why ||= 'A path stays on one level'; continue; }
        n.grounds.push(p); return yes(n, to ? `Path links the ${q.d.name} to the ${to.d.name}` : `Path leads ${m1(t.L)} from the ${q.d.name}`, { at: [x, e, z], id: o.id });
      } return no(why || 'No clear way for a path here', G);
    }
    for (const k of ['w', 'd']) if (opt[k] && Math.abs(opt[k] - 1) > .004) o[k] = opt[k]; if (K.y && opt.y !== undefined && opt.y !== K.y) o.y = opt.y; const q = groundFrame(o), at = [x, q.e, z], cells = []; for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) { const a = x + i / 6 * q.a, b = z + j / 6 * q.b; if (q.d(a, b) < 0) cells.push([a, b]); }
    const dry = cells.filter(([a, b]) => L.d(a, b) < 0).length / cells.length;
    if (kind === 'ground') { if (dry > .93) return no('Already solid ground, point nearer the shore', G); if ([...plan.E.values()].some(e => e.kind === 'dock' && q.d(...e.tip) < .5)) return no('It would bury the dock', G); n.grounds.push(o); let near = 1e9; for (let i = 0; i < 16; i++) near = Math.min(near, L.dMain(x + Math.sin(i * PI / 8) * q.a, z + Math.cos(i * PI / 8) * q.b)); return yes(n, near > 1 ? 'A new island rises here' : dry < .1 ? 'The island reaches out to here' : 'The shore moves out here', { at, id: o.id }); }
    if (kind === 'cove') {
      if (dry < .12) return no('Open water already, point at the island', G); if ([...plan.G.values()].some(g => g.kind === 'path' && g.pts.some(([a, b]) => q.d(a, b) < .5))) return no('It would cut the path', G); n.grounds.push(o); const P = redo(n), cut = cells.filter(([a, b]) => L.d(a, b) < 0 && P.land.d(a, b) > 0).length / cells.length; if (cut < .08) return no('Masonry stands here, there is no spare ground to cut', G);
      return yes(n, dry > .97 ? 'A pool opens in the island' : cut < dry * .6 ? 'The sea cuts in and stops short of the masonry' : 'The sea cuts in here', { at, id: o.id });
    }
    const up = r3(q.e), lifted = []; for (const [l, r] of [['towers', t => plan.tr(t)], ['halls', h => Math.min(plan.H.get(h.id).W, plan.H.get(h.id).D) / 2]]) for (const t of n[l]) if (q.d(t.x, t.z) < Math.max(.2, r(t) * .6) && (t.y || 0) < up) { t.y = up; lifted.push(t); } n.grounds.push(o);
    return yes(n, `Hill rises ${m1(up)}${lifted.length ? ` and lifts ${lifted.length > 1 ? lifted.length + ' parts of the castle' : lifted[0].kind ? 'the building' : 'the tower'} with it` : dry < .3 ? ' out of the sea' : ''}`, { at, id: o.id });
  },
};
