import { clamp, mix, TAU, PI } from '../core/rng.js';
import { uid, q4, clone, segDist, cross2, along, wallFor, no, yes, dims, m1, row } from '../core/fitkit.js';
import { hallD } from '../core/foot.js';
import { placeGate } from './gate.js';

export default {
  id: 'bridge', list: 'bridges', p: 'b', label: 'Bridge', hint: 'Point across the water from a gate',
  verb: 'add', name: () => 'Bridge',
  icon: '<path class="f" d="M2 13h28v7H2z"/><path d="M2 13h28M2 19h28M2 13v14M30 13v14M4 27c0-9 11-9 11 0M17 27c0-9 11-9 11 0M9 13V9M16 13V9M23 13V9M9 10h14"/>',
  rowsNew(m) { return [row('w', 'Width', m.bridgeW, .65, 1.9)]; },
  rows(plan, o) { const m = plan.m, id = o.id, v = (r, x) => ({ ...r, value: x }); const B = plan.B.get(id); return B ? [v(row('w', 'Width', m.bridgeW, .65, 1.9), B.w), ...(B.docks ? [] : [v(row('len', 'Length', 1, 4.4, 15, { step: .25 }), B.L)]), v(row('ang', 'Turn', 1, -40, 40, { unit: '°', step: 1 }), Math.round((o.ang || 0) * 180 / PI))] : []; },
  grips(plan, o, cam, add) { const id = o.id, G = []; const B = plan.B.get(id); if (!B) return G; const x = [B.dz, 0, -B.dx], sd = x[0] * cam.r[0] + x[2] * cam.r[2] < 0 ? -1 : 1, at = (k, s) => [B.p0[0] + B.dx * k + x[0] * s, mix(B.e0, B.e1, k / B.L) + .5, B.p0[2] + B.dz * k + x[2] * s]; add('w', at(B.L * .5, sd * (B.w / 2 + .5)), x.map(q => q * sd), 2); add('len', at(B.L + 2.2, 0), [B.dx, 0, B.dz], 1); },
  fit(F) {
    const { plan, S, m, G, hit, opt } = F;
  const used = new Set(S.bridges.map(b => b.gate)); let best = null;
  for (const o of S.openings) { if (o.kind !== 'gate' || used.has(o.id)) continue; const a = plan.openingAt(o); if (!a) continue; const d = Math.hypot(a.p[0] - G[0], a.p[2] - G[2]); if (!best || d < best.d) best = { d, o, a }; }
  let n = clone(S), extra = '', gate;
  if (best && (best.d < 14 || !wallFor(F, best.d * .6))) gate = best; else {
    const f = wallFor(F, 40); if (!f) return no(S.openings.some(o => o.kind === 'gate') ? 'Every gate already has a bridge' : 'A bridge starts from a gate, carve one first', G);
    const u = placeGate({ ...F, opt: {} }, f.w, f.u); if (u === null) return no('No room to open a gate here', f.w.at(f.u, 1, f.w.t / 2)); const o = { id: uid('g'), kind: 'gate', host: f.w.id, s: f.w.sOf(u), v: 0 }; n.openings.push(o); gate = { o, a: F.redo(n).openingAt(o) }; extra = 'Opens a gate, then ';
  }
  const a = gate.a, side = (G[0] - a.p[0]) * a.nx + (G[2] - a.p[2]) * a.nz, back = side < -1 && hit.type !== 'wall' && plan.land.dMain(a.p[0] - a.nx * 6.5, a.p[2] - a.nz * 6.5) > .3, want = Math.atan2(G[0] - a.p[0], G[2] - a.p[2]) - a.rot - (back ? PI : 0), w = Math.atan2(Math.sin(want), Math.cos(want)); let ang = hit.type === 'wall' && hit.id === gate.o.host ? 0 : clamp(Math.abs(w) > 1.7 ? 0 : w, -.62, .62); ang = Math.round(ang * 16) / 16;
  const reach = q4(Math.hypot(G[0] - a.p[0], G[2] - a.p[2]) - 1.2), b = dims({ id: uid('b'), gate: gate.o.id, ang }, opt, ['w']); if (back) b.back = true; if (hit.type !== 'wall') { b.len = clamp(reach, 5.4, 14); if (Math.abs(b.len - (m.bridgeL ?? 10)) < .5) delete b.len; } n.bridges.push(b); const P = F.redo(n), B = P.bridge(b);
  const ex = { x: B.p1[0], z: B.p1[2] }, sx = { x: B.p0[0] + B.dx * .5, z: B.p0[2] + B.dz * .5 };
  if (S.towers.some(t => segDist([t.x, 0, t.z], sx, ex) < plan.tr(t) + B.w / 2 + .1) || [...plan.W.values()].some(f => f.id !== gate.o.host && cross2(sx, ex, f.A, f.B)) || along(sx, ex).some(p => [...plan.H.values()].some(h => hallD(h, p[0], p[1]) < B.w / 2))) return no('Something stands in the way of the bridge', [ex.x, 0, ex.z]);
  const txt = `${extra}${extra ? 'spans' : 'Bridge spans'} ${m1(B.L)}${B.docks ? ' and lands on the next island' : ' to a landing rock'}${Math.abs(ang) > .05 ? ', turned toward your pointer' : ''}`;
  return yes(n, txt, { at: B.p1, id: b.id });

  },
};
