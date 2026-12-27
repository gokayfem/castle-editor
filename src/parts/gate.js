import { clamp, mix, TAU, PI } from '../core/rng.js';
import { uid, clone, slide, wallFor, no, yes, m1, row } from '../core/fitkit.js';

/** Carry the size settings of a new opening. */
export const sized = (o, opt) => { if (opt.w && Math.abs(opt.w - 1) > .004) o.kw = opt.w; if (opt.h && Math.abs(opt.h - 1) > .004) o.kh = opt.h; return o; };
export const gateSize = (m, opt) => ({ w: m.gate.w * (opt.w || 1), h: m.gate.h * (opt.h || 1) });
/** Where a gate can open in a wall near u, or null. */
export function placeGate({ plan, m, opt }, w, u) {
const z = gateSize(m, opt), pad = m.gatePad ?? .55, c = w.L / 2; if (Math.abs(u - c) < .45) u = c;
return slide(u, z.w + pad * 2, w.r0 + .15, w.L - w.r1 - .15, plan.openingsOn(w.id).map(o => [w.u(o.s) - plan.size(o).w / 2 - .1, w.u(o.s) + plan.size(o).w / 2 + .1]));

}

export default {
  id: 'gate', list: 'openings', p: 'g', label: 'Gate', hint: 'Point at a wall',
  verb: 'carve', name: o => ({ gate: 'Gate', window: 'Window', door: 'Door' })[o.kind],
  icon: '<path class="f" d="M4 8h24v23H4z"/><path d="M10 31V20a6 6 0 0 1 12 0v11M4 31V7h24v24M13 15v16M16 14v17M19 15v16M10 21h12M10 26h12M2 31h28"/>',
  rowsNew(m) { return [row('w', 'Width', m.gate.w, .75, 1.6), row('h', 'Height', m.gate.h, .75, 1.6)]; },
  rows(plan, o) { const id = o.id, v = (r, x) => ({ ...r, value: x }); const z = plan.size(o), bw = z.w / (o.kw || 1), bh = z.h / (o.kh || 1), g = o.kind === 'gate' || o.kind === 'door', top = Math.max(.4, plan.headroom(o)); return [v(row('kw', 'Width', bw, g ? .7 : .4, g ? 1.7 : 1.9), z.w), ...(o.sh === 'circle' ? [] : [v({ ...row('kh', 'Height', bh, g ? .7 : .35, g ? 1.7 : 2), max: Math.min(bh * 2, g ? 9 : top - .2) }, z.h)]), ...(g ? [] : [v({ ...row('v', 'Elevation', 1, 0, 1), min: .2, max: Math.max(.25, top - z.h) }, plan.O.get(id).v)])]; },
  grips(plan, o, cam, add) { const id = o.id, Y = [0, 1, 0], G = []; const a = plan.openingAt(plan.O.get(id)), z = plan.size(o); if (!a) return G; const back = a.wall && a.nx * cam.t[0] + a.nz * cam.t[2] < 0 ? -1 : 1, off = back < 0 ? -a.wall.t - .12 : .12, u = [a.nz, 0, -a.nx], sd = u[0] * cam.r[0] + u[2] * cam.r[2] < 0 ? -1 : 1, at = (s, y) => [a.p[0] + a.nx * off + u[0] * s, a.p[1] + y, a.p[2] + a.nz * off + u[2] * s]; add('kh', at(0, z.h + .45), Y, 1); add('kw', at(sd * (z.w / 2 + .45), z.h * .45), u.map(q => q * sd), 2); add('v', at(0, -.45), Y, 1); },
  fit(F) {
    const { plan, S, m, G, opt } = F;
  const f = wallFor(F); if (!f) return no(plan.W.size ? 'Point at a wall' : 'A gate needs a wall first', G); const u = placeGate(F, f.w, f.u), z = gateSize(m, opt);
  if (u === null) return no(`Not enough clear wall, a gate needs ${m1(z.w + (m.gatePad ?? .55) * 2)}`, f.w.at(clamp(f.u, f.w.r0, f.w.L - f.w.r1), 1, f.w.t / 2));
  const n = clone(S), id = uid('g'); n.openings.push(sized({ id, kind: 'gate', host: f.w.id, s: f.w.sOf(u), v: 0 }, opt));
  return yes(n, Math.abs(u - f.w.L / 2) < .01 ? 'Gate carved at the centre of the wall' : Math.abs(u - f.u) > .5 ? 'Gate slid along to clear wall' : 'Gate carved through the wall', { at: f.w.at(u, z.h / 2, f.w.t / 2), id, carve: true, host: f.w.id, nrm: [f.w.nx, 0, f.w.nz], sz: Math.max(z.w, z.h) });

  },
};
