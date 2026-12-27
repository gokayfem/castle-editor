import { clamp, mix, TAU, PI } from '../core/rng.js';
import { uid, q20, clone, slide, no, yes, m1, row } from '../core/fitkit.js';
import gate, { sized } from './gate.js';

export default {
  id: 'window', list: 'openings', p: 'n', label: 'Window', hint: 'Point at a wall, a tower or a building',
  verb: 'carve', name: gate.name, rows: gate.rows, grips: gate.grips,
  icon: '<path class="f" d="M9 28V14a7 7 0 0 1 14 0v14z"/><path d="M9 28V14a7 7 0 0 1 14 0v14M6 28h20M16 7v21M9 18h14"/>',
  rowsNew(m) { return [row('w', 'Width', m.win.w, .45, 1.9), row('h', 'Height', m.win.h, .4, 1.8)]; },
  fit({ plan, S, m, G, hit, opt }) {
  const kw = opt.w || 1, kh = opt.h || 1;
  if (hit.type === 'tower') {
    const t = plan.T.get(hit.id), z = { w: m.slit.w * kw, h: m.slit.h * kh }, r = plan.tr(t), C = TAU * r, H = plan.th(t), v = clamp(q20(hit.v - z.h / 2), .5, Math.max(.5, H - z.h - (m.towerTop ?? 1.6))), u = hit.s * C, bl = [];
    const sib = plan.openingsOn(t.id); let vv = v; for (const o of sib) if (Math.abs(o.v - v) < .35) vv = o.v;
    for (const o of sib) { const q = plan.size(o); if (o.v < vv + z.h + .3 && o.v + q.h > vv - .3) for (const k of [-1, 0, 1]) bl.push([(o.s + k) * C - q.w / 2 - .15, (o.s + k) * C + q.w / 2 + .15]); }
    for (const w of plan.W.values()) if ((w.A === t || w.B === t) && vv < w.h + .5) { const o = w.A === t ? w.B : w.A, a = Math.atan2(o.x - t.x, o.z - t.z) / TAU, q = Math.asin(Math.min(1, w.t / 2 / r)) * r; for (const k of [-1, 0, 1]) bl.push([(a + k) * C - q - .1, (a + k) * C + q + .1]); }
    const q = slide(u, z.w + .1, -C, C, bl); if (q === null) return no('No room on this face of the tower', hit.p); let s = q / C; s -= Math.round(s);
    const n = clone(S), id = uid('n'), a = s * TAU; n.openings.push(sized({ id, kind: 'window', host: t.id, s, v: vv }, opt));
    return yes(n, Math.abs(q - u) > .3 ? 'Window slid clear of the wall joint' : vv !== v ? 'Window levelled with its neighbour' : 'Window follows the curve of the tower', { at: [t.x + Math.sin(a) * r, (t.y || 0) + vv + z.h / 2, t.z + Math.cos(a) * r], id, carve: true, host: t.id, nrm: [Math.sin(a), 0, Math.cos(a)], sz: Math.max(z.w, z.h) });
  }
  if (hit.type === 'hall') {
    const h = plan.H.get(hit.id), i = hit.side, q = h.side(i), sib = plan.openingsOn(h.id).filter(o => Math.floor(o.s) === i); if (hit.roof) return no('Point at a wall of the building', hit.p);
    for (const k of [.62, .45]) { const z = { w: m.win.w * k * kw, h: m.win.h * k * 1.15 * kh }, u0 = (hit.s - i) * q.L, room = Math.min(h.top(i, clamp((u0 - z.w / 2) / q.L)), h.top(i, clamp((u0 + z.w / 2) / q.L))) - .3 - z.h; if (room < .25) continue; let v = clamp(q20(hit.v - z.h / 2), .3, room); const v0 = v; for (const o of sib) if (o.kind === 'window' && Math.abs(o.v - v) < .35 && o.v <= room) v = o.v;
      const bl = sib.filter(o => { const s = plan.size(o); return o.v < v + z.h + .25 && o.v + s.h > v - .25; }).map(o => { const s = plan.size(o), c = (o.s - i) * q.L; return [c - s.w / 2 - .16, c + s.w / 2 + .16]; }), u = slide(u0, z.w + .1, .3, q.L - .3, bl); if (u === null) continue;
      const n = clone(S), id = uid('n'), a = u - q.L / 2, o = { id, kind: 'window', host: h.id, s: i + u / q.L, v, kw: k * kw, kh: k * 1.15 * kh }; n.openings.push(o); return yes(n, Math.abs(u - u0) > .3 ? 'Window slid clear of the next opening' : v !== v0 ? 'Window levelled with its neighbour' : `Window cut into the ${h.k.name.toLowerCase()}`, { at: [q.o[0] + q.ux * a, h.y + v + z.h / 2, q.o[1] + q.uz * a], id, carve: true, host: h.id, nrm: [q.nx, 0, q.nz], sz: Math.max(z.w, z.h) }); }
    return no('No clear wall left for a window', hit.p);
  }
  if (hit.type !== 'wall') return no('Point at a wall, a tower or a building', G);
  const w = plan.W.get(hit.id), sib = plan.openingsOn(w.id);
  for (const k of [1, .74]) { // full size first, then a narrower one for tight gaps
    const z = { w: m.win.w * k * kw, h: m.win.h * k * kh }, top = w.h - z.h - (m.parapet ?? .75); let v = clamp(q20(hit.v - z.h / 2), .35, Math.max(.35, top)), v0 = v;
    for (const o of sib) if (o.kind === 'window' && Math.abs(o.v - v) < .35) v = o.v;
    const bl = sib.filter(o => { const q = plan.size(o); return o.v < v + z.h + .25 && o.v + q.h > v - .25; }).map(o => { const q = plan.size(o), p = o.kind === 'gate' ? (m.gatePad ?? .55) : .15; return [w.u(o.s) - q.w / 2 - p, w.u(o.s) + q.w / 2 + p]; });
    const u = slide(hit.u, z.w + .16, w.r0 + .06, w.L - w.r1 - .06, bl); if (u === null || (k === 1 && Math.abs(u - hit.u) > 2.2)) continue;
    const n = clone(S), id = uid('n'), o = sized({ id, kind: 'window', host: w.id, s: w.sOf(u), v }, opt); if (k !== 1) o.k = k; n.openings.push(o);
    return yes(n, k !== 1 ? 'Narrower window, cut to fit the gap' : Math.abs(u - hit.u) > .3 ? 'Window slid clear of the next opening' : v !== v0 ? 'Window levelled with its neighbour' : `Window cut through ${m1(w.t)} of wall`, { at: w.at(u, v + z.h / 2, w.t / 2), id, carve: true, host: w.id, nrm: [w.nx, 0, w.nz], sz: Math.max(z.w, z.h) });
  }
  return no('No clear wall left for a window', hit.p);

  },
};
