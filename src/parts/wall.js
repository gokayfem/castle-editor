import { clamp, mix, TAU, PI } from '../core/rng.js';
import { uid, q4, clone, segDist, cross2, frontOf, no, yes, dims, m1, REACH, row, RISE } from '../core/fitkit.js';

export default {
  id: 'wall', list: 'walls', p: 'w', label: 'Wall', hint: 'Point between two towers, or away from one',
  verb: 'add', name: () => 'Wall',
  icon: '<path class="f" d="M3 14h26v16H3z"/><path d="M3 30V11h5v3h5v-3h6v3h5v-3h5v19zM3 20h26M3 25h26M11 14v6M20 14v6M7 20v5M16 20v5M25 20v5M11 25v5M20 25v5"/>',
  rowsNew(m) { return [row('h', 'Height', m.wallH, .55, 1.9), row('w', 'Thickness', m.wallT, .7, 2)]; },
  rows(plan, o) { const m = plan.m, id = o.id, v = (r, x) => ({ ...r, value: x }); const w = plan.W.get(id), b = w.h / (o.h || 1); return [v(row('h', 'Height', b, .55, 1.9), w.h), v(row('w', 'Thickness', m.wallT, .7, 2), w.t), v(RISE(), Math.min(w.e0, w.e1))]; },
  grips(plan, o, cam, add) { const Y = [0, 1, 0], id = o.id; const w = plan.W.get(id), c = (w.r0 + w.L - w.r1) / 2, sd = w.nx * cam.t[0] + w.nz * cam.t[2] < 0 ? -1 : 1, u = mix(c, w.r0, .62); add('h', w.at(c, w.h + .9, 0), Y, 1); add('w', w.at(u, w.h * .62, sd * (w.t / 2 + .35)), [w.nx * sd, 0, w.nz * sd], 2); add('y', w.at(u, .05, sd * (w.t / 2 + .5)), Y, 1); },
  fit({ plan, S, m, G, hit, opt }) {
  if (!S.towers.length) return no('Place a tower first, walls hang between towers', G);
  const has = (a, b) => S.walls.some(w => (w.a === a && w.b === b) || (w.a === b && w.b === a)); let best = null; const wall = (id, a, b, f) => dims({ id, a, b, f }, opt, ['w', 'h']);
  for (let i = 0; i < S.towers.length; i++) for (let j = i + 1; j < S.towers.length; j++) {
    const a = S.towers[i], b = S.towers[j], L = Math.hypot(a.x - b.x, a.z - b.z); if (has(a.id, b.id) || L > 21) continue;
    if (S.towers.some(t => t !== a && t !== b && segDist([t.x, 0, t.z], a, b) < plan.tr(t) + .5)) continue;
    if (S.walls.some(w => { const f = plan.W.get(w.id); return f && ![w.a, w.b].includes(a.id) && ![w.a, w.b].includes(b.id) && cross2(a, b, f.A, f.B); })) continue;
    const d = segDist(G, a, b) + L * .04; if (!best || d < best.d) best = { d, a, b, L };
  }
  if (best && best.d < 3.4) { const n = clone(S), id = uid('w'), e = Math.abs((best.a.y || 0) - (best.b.y || 0)); n.walls.push(wall(id, best.a.id, best.b.id, frontOf(best.a, best.b, plan.c, opt.eye))); return yes(n, `Wall joins the two towers, ${m1(best.L - plan.tr(best.a) - plan.tr(best.b))}${e > .1 ? `, climbing ${m1(e)}` : ''}`, { at: [(best.a.x + best.b.x) / 2, 0, (best.a.z + best.b.z) / 2], id }); }
  // nothing to join: run out from the nearest tower and finish with a new one
  const near = [...S.towers].sort((p, q) => Math.hypot(p.x - G[0], p.z - G[2]) - Math.hypot(q.x - G[0], q.z - G[2]))[0], d = Math.hypot(near.x - G[0], near.z - G[2]), min = m.towerR * 2 + 2.6;
  if (hit.type === 'wall') return no('Already walled. Point between two open towers, or out past one', hit.p); if (d < 1.6) return no('Point where the wall should run to', G);
  const k = Math.max(min, Math.min(d, 13)) / d; let x = q4(near.x + (G[0] - near.x) * k), z = q4(near.z + (G[2] - near.z) * k); for (const t of S.towers) { if (Math.abs(t.x - x) < .4) x = t.x; if (Math.abs(t.z - z) < .4) z = t.z; } const N = { x, z };
  if (Math.hypot(x, z) > REACH) return no('Too far out to sea', G);
  if (S.towers.some(t => t !== near && (segDist([t.x, 0, t.z], near, N) < plan.tr(t) + .6 || Math.hypot(t.x - x, t.z - z) < m.towerR * 2 + 1.2))) return no('Another tower is in the way', G);
  if ([...plan.W.values()].some(f => f.A !== near && f.B !== near && cross2(near, N, f.A, f.B))) return no('Would cross another wall', G);
  if ([...plan.B.values()].some(B => cross2(near, N, { x: B.p0[0], z: B.p0[2] }, { x: B.p1[0], z: B.p1[2] }))) return no('Would cut across the bridge', G);
  const n = clone(S), tid = uid('t'), id = uid('w'), T = { id: tid, x, z, k: 1 }; for (const q of ['w', 'h', 'y']) if (near[q]) T[q] = near[q]; n.towers.push(T); n.walls.push(wall(id, near.id, tid, frontOf(near, N, plan.c, opt.eye)));
  return yes(n, `Wall runs out ${m1(d * k)} and ends in a new tower`, { at: [x, 0, z], id });

  },
};
