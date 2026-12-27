import { clamp, mix, TAU, PI } from '../core/rng.js';
import { uid, q20, clone, slide, segD, no, yes, dims, m1, row } from '../core/fitkit.js';

/** Buttress types. fly: arches per pier. reach: wall face to pier. */
export const BRACES = { flying: { name: 'Flying', fly: 1, reach: 2.7 }, double: { name: 'Double', fly: 2, reach: 3.1 }, tracery: { name: 'Tracery', fly: 1, reach: 3.0, web: true }, stepped: { name: 'Stepped', fly: 0, reach: .55 } };

export default {
  id: 'brace', list: 'braces', p: 'x', label: 'Buttress', hint: 'Point at a wall, a tower or a building, or where the pier should stand',
  verb: 'add', kinds: BRACES, kind0: 'flying', name: o => BRACES[o.kind].name + ' buttress',
  icon: '<path class="f" d="M4 6h6v26H4z"/><path d="M4 6h6v26H4zM22 32V17l3.500-7L29 17v15zM10 10l12 8M10 15c7 0 11 5 12 13M2 32h29"/>',
  rowsNew(m, o) { const K = BRACES[o.kind] || BRACES.flying; return [row('n', 'How many', 1, 1, 7, { step: 1, unit: '' }), row('h', 'Height', 1, .4, 1.15, { unit: '%', step: .01 }), ...(K.fly ? [row('d', 'Reach', K.reach, .6, 2.4)] : []), row('w', 'Thickness', .52, .6, 2.2)]; },
  rows(plan, o) { const id = o.id, v = (r, x) => ({ ...r, value: x }); const K = BRACES[o.kind], X = plan.X.get(id); return X ? [v(row('h', 'Height', X.yT / (o.h || 1), .35, 1.15), X.yT), ...(K.fly && !X.link ? [v(row('len', 'Reach', 1, 1.5, 8), X.L)] : []), v(row('w', 'Thickness', .52, .6, 2.2), X.w)] : []; },
  grips(plan, o, cam, add) { const id = o.id, Y = [0, 1, 0], G = []; const X = plan.X.get(id); if (!X) return G; const n = [X.nx, 0, X.nz], x = [X.nz, 0, -X.nx], sd = x[0] * cam.r[0] + x[2] * cam.r[2] < 0 ? -1 : 1, at = (d, y, s = 0) => [X.p0[0] + n[0] * d + x[0] * s, X.y0 + y, X.p0[2] + n[2] * d + x[2] * s]; add('h', at(.3, X.yT + .8), Y, 1); add('len', at(X.L + 1.1, X.base + (X.yT - X.base) * .3), n, 1); add('w', at(X.L * .96, X.base + (X.yT - X.base) * .55, sd * (X.w + .4)), x.map(q => q * sd), 2); },
  /** A pier out on the ground, or an arch thrown across to other masonry. */
  fit({ plan, S, m, G, hit, opt, redo }) {
  const kind = BRACES[opt.kind] ? opt.kind : 'flying', K = BRACES[kind], N = Math.max(1, Math.round(opt.n || 1)), wd = .52 * (opt.w || 1) + .16; let a = null;
  if (hit.type === 'wall') a = { host: hit.id, u: hit.u, side: hit.side }; else if (hit.type === 'tower') a = { host: hit.id, s: hit.s }; else if (hit.type === 'hall') a = { host: hit.id, i: hit.side, u: (hit.s - hit.side) * plan.H.get(hit.id).side(hit.side).L };
  else { // the pier stands under the pointer and the arch flies back to the nearest masonry
    let b = null; const cand = (d, x) => { if (d > .8 && d < 8.5 && (!b || d < b.d)) b = { d, ...x }; };
    for (const w of plan.W.values()) { const dn = (G[0] - w.ox) * w.nx + (G[2] - w.oz) * w.nz, u = (G[0] - w.ox) * w.ux + (G[2] - w.oz) * w.uz; if (u > w.r0 + .2 && u < w.L - w.r1 - .2) cand(Math.abs(dn) - w.t / 2, { host: w.id, u, side: dn < 0 ? -1 : 1 }); }
    for (const h of plan.H.values()) for (let i = 0; i < h.n; i++) { const q = h.side(i), dn = (G[0] - q.o[0]) * q.nx + (G[2] - q.o[1]) * q.nz, al = (G[0] - q.o[0]) * q.ux + (G[2] - q.o[1]) * q.uz; if (Math.abs(al) < q.L / 2 - .1) cand(dn, { host: h.id, i, u: al + q.L / 2 }); }
    for (const t of S.towers) cand(Math.hypot(G[0] - t.x, G[2] - t.z) - plan.tr(t) + .3, { host: t.id, s: Math.atan2(G[0] - t.x, G[2] - t.z) / TAU });
    if (!b) return no('Point at a wall, a tower or a building', G); a = b;
  }
  const w = plan.W.get(a.host), h = plan.H.get(a.host), t = plan.T.get(a.host), n = clone(S), made = [], ops = plan.openingsOn(a.host), mates = [...plan.X.values()].filter(q => q.host === a.host).map(q => S.braces.find(b => b.id === q.id)); let L, lo, hi, u0, bl, toS, ex = {};
  if (w) { L = w.L; lo = w.r0 + .1; hi = w.L - w.r1 - .1; u0 = a.u; ex.side = a.side; toS = u => w.sOf(u); bl = ops.map(o => { const q = (o.kind === 'gate' ? m.gateW * (o.kw || 1) : plan.size(o).w) / 2 + .12; return [w.u(o.s) - q, w.u(o.s) + q]; }); for (const b of mates) if ((b.side || 1) === a.side) bl.push([w.u(b.s) - wd * .5, w.u(b.s) + wd * .5]); if (Math.abs(u0 - L / 2) > .1) for (const b of mates) if (Math.abs(L - w.u(b.s) - u0) < .45) u0 = L - w.u(b.s); }
  else if (h) { L = h.side(a.i).L; lo = .02; hi = L - .02; u0 = a.u; toS = u => a.i + u / L; bl = ops.filter(o => Math.floor(o.s) === a.i).map(o => { const q = plan.size(o).w / 2 + .1; return [(o.s - a.i) * L - q, (o.s - a.i) * L + q]; }); for (const b of mates) if (Math.floor(b.s) === a.i) bl.push([(b.s - a.i) * L - wd * .5, (b.s - a.i) * L + wd * .5]); }
  else { const r = plan.tr(t); L = TAU * r; lo = -L * 1.5; hi = L * 1.5; u0 = a.s * L; toS = u => { const s = u / L; return s - Math.round(s); }; bl = []; const block = (c, q) => { for (const k of [-2, -1, 0, 1, 2]) bl.push([c + k * L - q, c + k * L + q]); }; for (const f of plan.W.values()) if (f.A === t || f.B === t) { const o = f.A === t ? f.B : f.A; block(Math.atan2(o.x - t.x, o.z - t.z) / TAU * L, Math.asin(Math.min(1, f.t / 2 / r)) * r + .1); } for (const b of mates) block(b.s * L, wd * .5); for (const o of ops) block(o.s * L, plan.size(o).w / 2 + .1); }
  const want = N === 1 ? [u0] : t ? Array.from({ length: N }, (_, i) => u0 + i / N * L) : Array.from({ length: N }, (_, i) => lo + (i + .5) / N * (hi - lo)); let shift = 0;
  for (const u of want) {
    const q = slide(u, wd, lo, hi, bl); if (q === null || Math.abs(q - u) > (N > 1 ? 1.1 : 3)) continue; const b = dims({ id: uid('x'), kind, host: a.host, s: toS(q), ...ex }, opt, ['w', 'h']); if (K.fly) { const len = a.d !== undefined ? q20(a.d) : K.reach * (opt.d || 1); if (Math.abs(len - K.reach) > .04) b.len = clamp(len, 1.5, 8); }
    n.braces.push(b); const P = redo(n), f = P.X.get(b.id), foot = f && { x: f.p1[0], z: f.p1[2] };
    if (!f || [...plan.B.values()].some(B => segD(foot.x, foot.z, [B.p0[0], B.p0[2]], [B.p1[0], B.p1[2]]) < B.w / 2 + .45) || (!f.link && plan.solidAt(foot.x, foot.z, a.host) && K.fly)) { n.braces.pop(); continue; }
    made.push(f); bl.push([q - wd * .5, q + wd * .5]); shift = Math.max(shift, Math.abs(q - u));
  }
  if (!made.length) return no('No clear stretch for a buttress here', hit.p || G); const f = made[0], hs = w ? 'wall' : t ? 'tower' : h.k.name.toLowerCase(), lk = made.find(q => q.link);
  return yes(n, made.length > 1 ? `${made.length} buttresses brace the ${hs}` : N > 1 ? `Room for one of ${N} buttresses here` : lk ? `Arch flies ${m1(f.L)} across to the ${lk.link.name}` : f.wet ? 'Pier stands in the sea and braces the ' + hs : shift > .3 ? 'Buttress slid clear of the opening' : K.fly ? `Buttress flies ${m1(f.L)} back to the ${hs}` : `Buttress strengthens the ${hs}`, { at: [f.p1[0], f.y0 + f.yT * .5, f.p1[2]], id: f.id });

  },
};
