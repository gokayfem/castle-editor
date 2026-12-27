import { clamp, mix, TAU, PI } from '../core/rng.js';
import { uid, q4, clone, slide, segDist, no, yes, dims, m1, REACH, row, RISE } from '../core/fitkit.js';
import { hallD } from '../core/foot.js';

export default {
  id: 'tower', list: 'towers', p: 't', label: 'Tower', hint: 'Point at the sea or the grass, or at a wall to split it',
  verb: 'add', name: () => 'Tower',
  icon: '<path class="f" d="M8 13h16v19H8z"/><path d="M8 32V14M24 32V14M6 14V8h4v3h4V8h4v3h4V8h4v6zM14 32v-5a2 2 0 0 1 4 0v5M4 32h24"/>',
  rowsNew(m) { return [row('w', 'Width', 2 * m.towerR, .6, 2), row('h', 'Height', m.towerH, .5, 2.2), RISE()]; },
  rows(plan, o) { const m = plan.m, v = (r, x) => ({ ...r, value: x }); const b = 2 * m.towerR * (.55 + .45 * o.k), h = m.towerH * o.k; return [v(row('w', 'Width', b, .6, 2), b * (o.w || 1)), v(row('h', 'Height', h, .5, 2.2), h * (o.h || 1)), v(RISE(), o.y || 0)]; },
  grips(plan, o, cam, add) { const Y = [0, 1, 0], m = plan.m; const R = plan.tr(o), H = plan.th(o), y = o.y || 0; add('h', [o.x, y + H + m.roofH * plan.tk(o) + 1.7, o.z], Y, 1); add('w', [o.x + cam.r[0] * (R + .75), y + H * .5, o.z + cam.r[2] * (R + .75)], cam.r, 2); add('y', [o.x + cam.t[0] * (R + .5), y + .1, o.z + cam.t[2] * (R + .5)], Y, 1); },
  fit({ plan, S, m, G, hit, opt }) {
  const k = opt.k || 1, r = m.towerR * (.55 + .45 * k) * (opt.w || 1), tower = (id, x, z) => dims({ id, x, z, k }, opt, ['w', 'h', 'y']);
  if (hit.type === 'wall') { // stand it on the wall line and split the wall around it
    const w = plan.W.get(hit.id), u = slide(hit.u, r * 2, w.r0 + .9, w.L - w.r1 - .9, plan.openingsOn(w.id).map(o => [w.u(o.s) - plan.size(o).w / 2 - .35, w.u(o.s) + plan.size(o).w / 2 + .35]));
    if (u === null) return no('No free stretch of wall wide enough for a tower', hit.p);
    { const p = w.at(u, 0, 0); if (S.towers.some(t => Math.hypot(t.x - p[0], t.z - p[2]) < r + plan.tr(t) + .3)) return no('Too close to the next tower', p); }
    const n = clone(S), id = uid('t'), W = n.walls.find(x => x.id === hit.id), p = w.at(u, 0, 0), s = w.sOf(u), w2 = { ...W, id: uid('w'), a: id, b: W.b, f: W.f ?? (w.flip ? -1 : 1) }, t = tower(id, p[0], p[2]); if (!opt.y && w.e(u) > .01) t.y = q4(w.e(u)); W.f = w2.f; n.towers.push(t); W.b = id; n.walls.push(w2);
    for (const o of [...n.openings, ...n.braces]) if (o.host === W.id) { if (o.s < s) o.s /= s; else { o.host = w2.id; o.s = (o.s - s) / (1 - s); } }
    return yes(n, 'Tower set into the wall, wall splits around it', { at: p, id });
  }
  let x = q4(G[0]), z = q4(G[2]), note = null; const guides = [];
  for (const t of S.towers) { if (Math.abs(t.x - x) < .4) { x = t.x; guides.push([t.x, t.z, 'x']); } if (Math.abs(t.z - z) < .4) { z = t.z; guides.push([t.x, t.z, 'z']); } }
  for (const h of plan.H.values()) { // a tower near a building snaps to its nearest corner and merges with it
    const d = hallD(h, x, z); if (d > r + .7 || d < -Math.min(h.W, h.D) * .42) continue; const C = h.corners.slice().sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z))[0]; [x, z] = C; note = `Tower built onto the corner of the ${h.k.name.toLowerCase()}`; if (!opt.y && h.y) opt = { ...opt, y: h.y };
  }
  if (!note) {
    for (let i = 0; i < 6; i++) for (const t of S.towers) { const q = r + plan.tr(t) + 1.4, dx = x - t.x, dz = z - t.z, l = Math.hypot(dx, dz) || .01; if (l < q) { x = t.x + dx / l * q; z = t.z + dz / l * q; note = 'Nudged clear of the next tower'; } }
    for (const w of plan.W.values()) { const a = { x: w.A.x, z: w.A.z }, b = { x: w.B.x, z: w.B.z }, q = r + w.t / 2 + .5, dd = segDist([x, 0, z], a, b); if (dd < q) { const sd = (x - w.ox) * w.nx + (z - w.oz) * w.nz >= 0 ? 1 : -1; x += w.nx * sd * (q - dd); z += w.nz * sd * (q - dd); note = 'Nudged clear of the wall'; } }
    for (const B of plan.B.values()) { const rx = x - B.p0[0], rz = z - B.p0[2], al = rx * B.dx + rz * B.dz, ac = rx * B.dz - rz * B.dx, q = B.w / 2 + r + .5; if (al > -1 && al < B.L + 1 && Math.abs(ac) < q) { const s = (ac < 0 ? -1 : 1) * (q - Math.abs(ac)); x += B.dz * s; z -= B.dx * s; note = 'Moved off the bridge'; } }
  }
  for (const t of S.towers) if (Math.hypot(x - t.x, z - t.z) < r + plan.tr(t) + .6) return no('No room for a tower here', [x, 0, z]);
  if (Math.hypot(x, z) > REACH) return no('Too far out to sea', [x, 0, z]);
  const n = clone(S), id = uid('t'), T = tower(id, x, z), up = plan.land.lift(x, z); if (!opt.y && up > 0) T.y = q4(up); n.towers.push(T);
  return yes(n, note || (opt.y > 0 ? `Rock rises ${m1(opt.y)} to carry the tower` : plan.land.d(x, z) > 0 ? 'Tower on new rock, the island grows to carry it' : guides.length ? 'Tower lined up with its neighbour' : up > 0 ? 'Tower stands on the rise' : 'Tower on solid ground'), { at: [x, 0, z], id, guides });

  },
};
