import { clamp, mix, TAU, PI } from '../core/rng.js';
import { uid, q4, clone, slide, segDist, along, no, yes, dims, m1, REACH, row, RISE } from '../core/fitkit.js';
import { hallD, overlap, footprint } from '../core/foot.js';
import { HALLS, furnish } from './buildings.js';

export default {
  id: 'hall', list: 'halls', p: 'h', label: 'Building', hint: 'Point at a wall, a tower, another building or open ground',
  verb: 'add', kinds: HALLS, kind0: 'chapel', name: o => HALLS[o.kind].name,
  icon: '<path class="f" d="M3 17L10 7l7 10v15H3z"/><path d="M3 17v15h26V17M10 7h12l8 11M10 7L2.500 18M10 7l7.500 11H30M17 18v14M7.500 32v-7a2.500 2.500 0 0 1 5 0v7M21 23h4M21 27h4"/>',
  rowsNew(m, o) { const K = HALLS[o.kind] || HALLS.hall; return [row('w', K.foot === 'round' ? 'Width' : 'Length', K.w, .6, 2), ...(K.foot === 'round' ? [] : [row('d', 'Width', K.d, .7, 1.8)]), row('h', 'Height', K.h, .6, 2), RISE()]; },
  rows(plan, o) { const id = o.id, v = (r, x) => ({ ...r, value: x }); const K = HALLS[o.kind], H = plan.H.get(id); return [v(row('w', K.foot === 'round' ? 'Width' : 'Length', K.w, .45, 2.2), H.W), ...(K.foot === 'round' ? [] : [v(row('d', 'Width', K.d, .6, 2), H.D)]), v(row('h', 'Height', K.h, .5, 2.2), H.H), v(RISE(), H.y), ...(o.fix === undefined ? [v(row('r', 'Turn', 1, -180, 180, { unit: '°', step: 5 }), Math.round((o.r || 0) * 180 / PI))] : [])]; },
  grips(plan, o, cam, add) { const id = o.id, Y = [0, 1, 0]; const h = plan.H.get(id), sd = i => { const q = h.box(i); return q.nx * cam.t[0] + q.nz * cam.t[2]; }, a = o.fix === 3 ? 1 : sd(1) >= sd(3) ? 1 : 3, b = o.fix === 2 ? 0 : sd(0) >= sd(2) ? 0 : 2, qa = h.box(a), qb = h.box(b), y = h.y; add('h', [h.x, y + h.H + h.rise + h.crown + 1.3, h.z], Y, 1); add('w', [qa.o[0] + qa.nx * .55, y + h.H * .55, qa.o[1] + qa.nz * .55], [qa.nx, 0, qa.nz], o.fix === 3 ? 1 : 2); add('d', [qb.o[0] + qb.nx * .55, y + h.H * .55, qb.o[1] + qb.nz * .55], [qb.nx, 0, qb.nz], o.fix === 2 ? 1 : 2); add('y', [h.x + (qa.o[0] - h.x + qb.o[0] - h.x) * 1.08, y + .1, h.z + (qa.o[1] - h.z + qb.o[1] - h.z) * 1.08], Y, 1); },
  /** They lean on walls, grow out of towers, add wings to each other, or stand alone. */
  fit({ plan, S, m, G, hit, opt }) {
  const kind = HALLS[opt.kind] ? opt.kind : 'hall', K = HALLS[kind], nm = K.name, C = [], W0 = K.w * (opt.w || 1), D0 = K.foot === 'round' ? W0 : K.d * (opt.d || 1), H0 = K.h * (opt.h || 1);
  // the axis a building joins along when its left end grows out of something: the middle, or the long wing of an L
  const zo = footprint({ kind, w: opt.w, d: opt.d }, K, { x: 0, z: 0, r: 0, W: W0, D: D0, H: H0, y: 0, rise: K.rise }).off;
  const add = (x, z, r, cost, note, o = {}) => C.push({ x, z, r: Math.atan2(Math.sin(r), Math.cos(r)), cost, note, W: W0, ...o });
  const near = f => Math.hypot(G[0] - f[0], G[2] - f[1]);
  // against a wall
  for (const w of plan.W.values()) {
    const on = hit.type === 'wall' && hit.id === w.id, dn = (G[0] - w.ox) * w.nx + (G[2] - w.oz) * w.nz, u = on ? hit.u : (G[0] - w.ox) * w.ux + (G[2] - w.oz) * w.uz; if (!on && (hit.type !== 'ground' || Math.abs(dn) > D0 / 2 + 1.5 || u < w.r0 || u > w.L - w.r1)) continue;
    const sd = on ? hit.side : dn < 0 ? -1 : 1, lo = w.r0 * .35, hi = w.L - w.r1 * .35, gates = plan.openingsOn(w.id).filter(o => o.kind === 'gate').map(o => { const q = m.gateW * (o.kw || 1) / 2 + .2; return [w.u(o.s) - q, w.u(o.s) + q]; });
    for (const f of [1, .8, .62]) { const W = W0 * f, q = slide(u, W, lo, hi, gates); if (q === null) continue; const off = K.astride ? 0 : sd * (w.t / 2 + D0 / 2 - .3), p = w.at(q, 0, off); add(p[0], p[2], w.rot + (sd < 0 ? PI : 0), (on ? 0 : .6) + Math.abs(q - u) * .4 + (1 - f) * 2, K.astride ? 'Keep stands astride the wall' : f < 1 ? `${nm} narrowed to fit against the wall` : Math.abs(q - u) > .4 ? `${nm} slid along the wall to clear ground` : q - W / 2 < w.r0 || q + W / 2 > w.L - w.r1 ? `${nm} merges with the wall and its tower` : `${nm} built against the wall`, { W, y: w.e(q), skip: K.astride ? [] : [2], host: w.id }); break; }
  }
  // growing out of a tower
  for (const t of S.towers) {
    const on = hit.type === 'tower' && hit.id === t.id, r = plan.tr(t), d = Math.hypot(G[0] - t.x, G[2] - t.z); if (!on && (hit.type !== 'ground' || d > r + W0 * .75)) continue; const want = on ? hit.s * TAU : Math.atan2(G[0] - t.x, G[2] - t.z), rs = [...plan.W.values()].filter(w => w.A === t || w.B === t).map(w => { const o = w.A === t ? w.B : w.A; return Math.atan2(o.x - t.x, o.z - t.z); });
    const base = rs[0] ?? 0; for (let i = 0; i < 8; i++) { const a = base + i * PI / 4, da = Math.abs(Math.atan2(Math.sin(a - want), Math.cos(a - want))); if (da > 1.3 || rs.some(q => Math.abs(Math.atan2(Math.sin(a - q), Math.cos(a - q))) < .7)) continue; const q = r * .62 + W0 / 2; add(t.x + Math.sin(a) * q - zo * Math.sin(a - PI / 2), t.z + Math.cos(a) * q - zo * Math.cos(a - PI / 2), a - PI / 2, (on ? .1 : .9) + da * 1.6, `${nm} grows out of the tower`, { y: t.y || 0, skip: [3], host: t.id }); }
  }
  // a wing on another building
  for (const h of plan.H.values()) {
    const on = hit.type === 'hall' && hit.id === h.id; if (!on && (hit.type !== 'ground' || hallD(h, G[0], G[2]) > W0 * .6)) continue;
    for (let i = 0; i < h.n; i++) { const q = h.side(i), rel = (G[0] - q.o[0]) * q.nx + (G[2] - q.o[1]) * q.nz, al = (G[0] - q.o[0]) * q.ux + (G[2] - q.o[1]) * q.uz; if (on ? hit.side !== i && !hit.roof : rel < 0) continue; const a = clamp(on && !hit.roof ? (hit.s - i - .5) * q.L : al, -Math.max(0, q.L / 2 - D0 / 2), Math.max(0, q.L / 2 - D0 / 2)), p = h.R || Math.abs(a) < .5 ? 0 : a, off = W0 / 2 - Math.min(.9, h.D * .3); add(q.o[0] + q.ux * p + q.nx * off - zo * Math.sin(q.rot - PI / 2), q.o[1] + q.uz * p + q.nz * off - zo * Math.cos(q.rot - PI / 2), q.rot - PI / 2, (on ? 0 : .5) + (hit.roof ? near(q.o) * .2 : 0) + Math.abs(p - a) * .2, `${nm} added as a wing of the ${h.k.name.toLowerCase()}`, { y: h.y, skip: [3], host: h.id }); }
  }
  // free standing
  if (hit.type === 'ground' || hit.type === 'bridge' || hit.type === 'brace' || hit.type === 'extra') { let r = 0, bd = 9; for (const w of plan.W.values()) { const d = segDist(G, w.A, w.B); if (d < bd) { bd = d; r = w.rot + ((G[0] - w.ox) * w.nx + (G[2] - w.oz) * w.nz < 0 ? PI : 0); } } if (K.facing === 'viewer' && opt.eye) r = Math.round(Math.atan2(opt.eye[0], opt.eye[1]) / (PI / 8)) * PI / 8; for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1], [2, 0], [-2, 0], [0, 2], [0, -2]]) add(q4(G[0]) + i * .8, q4(G[2]) + j * .8, r, 1.5 + Math.hypot(i, j) * .7, i || j ? `${nm} nudged to clear ground` : `${nm} stands on its own`, { y: hit.e || 0, skip: [], free: true }); }
  if (!C.length) return no('Point at a wall, a tower, a building or open ground', G);
  C.sort((a, b) => a.cost - b.cost); let why = `No room for a ${nm.toLowerCase()} here`;
  const doors = S.openings.filter(o => o.kind === 'gate' || o.kind === 'door').map(o => ({ o, a: plan.openingAt(o) })).filter(q => q.a);
  for (const c of C) {
    const h = { id: uid('h'), kind, x: Math.round(c.x * 1000) / 1000, z: Math.round(c.z * 1000) / 1000, r: Math.round(c.r * 1e4) / 1e4 }; dims(h, { w: c.W / K.w, d: opt.d, h: opt.h }, ['w', 'd', 'h']); if (K.foot === 'round') delete h.d; const y = q4((c.y || 0) + (opt.y || 0)); if (y > 0) h.y = y; if (c.host && c.skip.length) { h.fix = c.skip[0]; if (c.skip[0] === 2) h.on = c.host; } const f = plan.hallFrame(h);
    if (Math.hypot(h.x, h.z) > REACH) { why = 'Too far out to sea'; continue; }
    if (S.towers.some(t => { const d = hallD(f, t.x, t.z); return c.free ? d < plan.tr(t) + .25 : d < -.35 * plan.tr(t) && t.id !== c.host; })) { why = 'A tower stands in the way'; continue; }
    if ([...plan.W.values()].some(w => w.id !== c.host && along(w.A, w.B, .4).some(p => hallD(f, p[0], p[1]) < (c.free ? w.t / 2 + .1 : -.7)))) { why = 'A wall runs through this spot'; continue; }
    if ([...plan.H.values()].some(q => overlap(f, q) > (q.id === c.host ? .34 : .06) || overlap(q, f) > (q.id === c.host ? .4 : .06))) { why = 'Another building stands here'; continue; }
    if ([...plan.B.values()].some(B => along({ x: B.p0[0], z: B.p0[2] }, { x: B.p1[0], z: B.p1[2] }).some(p => hallD(f, p[0], p[1]) < B.w / 2 + .2))) { why = 'It would block the bridge'; continue; }
    if (doors.some(({ a }) => [1.1, 2].some(d => hallD(f, a.p[0] + a.nx * d, a.p[2] + a.nz * d) < .35) || (a.wall && [1.1, 2].some(d => hallD(f, a.p[0] - a.nx * (d + a.wall.t), a.p[2] - a.nz * (d + a.wall.t)) < .35)))) { why = 'It would block a doorway'; continue; }
    const n = clone(S); n.halls.push(h); for (const o of furnish(h, c.skip)) n.openings.push({ ...o, id: uid('n') });
    return yes(n, c.note + (opt.y > 0 ? `, raised ${m1(opt.y)}` : ''), { at: [h.x, y + f.H * .5, h.z], id: h.id });
  }
  return no(why, G);

  },
};
