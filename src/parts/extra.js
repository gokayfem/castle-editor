// Extensions: things fixed to masonry or to the shore. One entry in EXTRAS is one extension: `frame` turns its settings
// into geometry facts, `fit` finds where it goes. A frame gives: x, z, y, rot (where the mesh starts), boxes (what a pointer
// can hit), door (an opening that belongs to it) and probe (ground points that must stay clear of other masonry).
import { clamp, mix, TAU, PI } from '../core/rng.js';
import { uid, q20, q4, r3, clone, slide, segD, along, faceFor, no, yes, m1, abs, row } from '../core/fitkit.js';
import { hallD } from '../core/foot.js';

const DOOR = [.82, 1.62];
/** Boxes along a face, following the curve of a tower. */
const run = (A, a, b, d, y0, y1) => { const n = A.R ? Math.max(1, Math.ceil((b - a) / (A.R * .6))) : 1; return Array.from({ length: n }, (_, i) => { const p = A.at(mix(a, b, (i + .5) / n), d / 2); return { x: p.x, z: p.z, c: Math.cos(p.rot), s: Math.sin(p.rot), hx: (b - a) / n / 2 * (A.R ? (A.R + d / 2) / A.R : 1), hz: d / 2, y0, y1 }; }); };
/** Where along the face the landing's doorway sits. */
const doorX = q => q.dir > 0 ? q.b - q.land / 2 : q.a + q.land / 2;
const probes = (A, a, b, d) => { const n = Math.max(2, Math.ceil((b - a) / .5)); return Array.from({ length: n + 1 }, (_, i) => A.at(mix(a, b, i / n), d)).map(p => [p.x, p.z]); };
/** Stretches of a face that are taken, for an extension between heights v0 and v1. */
function taken(plan, A, v0, v1, id) {
  const B = A.ops.filter(o => o.v0 < v1 && o.v1 > v0).map(o => [o.x0 - .12, o.x1 + .12]), wrap = ([a, b]) => A.R ? [-1, 0, 1].map(k => [a + k * A.len, b + k * A.len]) : [[a, b]];
  for (const e of plan.E.values()) if (e.id !== id && e.host === A.host && e.A.i === A.i && e.v0 < v1 && e.v1 > v0) B.push(...wrap([e.a - .1, e.b + .1])); for (const x of plan.X.values()) if (x.host === A.host && x.side === (A.type === 'wall' ? A.i : x.side)) { const c = A.X(x.s); if (A.type !== 'hall' || A.R || Math.floor(x.s) === A.i) B.push(...wrap([c - x.w - .1, c + x.w + .1])); } return B;
}
const blocked = (plan, q, host) => q.probe.some(([x, z]) => plan.solidAt(x, z, host)) || [...plan.B.values()].some(B => q.probe.some(([x, z]) => segD(x, z, [B.p0[0], B.p0[2]], [B.p1[0], B.p1[2]]) < B.w / 2 + .15)) || q.host && plan.doorways().some(d => d.id !== q.id && q.low && q.probe.some(([x, z]) => Math.hypot(x - d.x, z - d.z) < .8));

export const EXTRAS = {
  /** A flight of steps along a face: up to the wall walk, or to a doorway it cuts for itself. */
  stairs: { name: 'Stairs', hint: 'Point at a wall, a tower or a building', w: 1.05,
    frame(plan, o) {
      const A = plan.face(o.host, o.side ?? 1); if (!A) return null; const w = 1.05 * (o.w || 1), x = A.X(o.s), dir = o.dir || 1, f = A.at(clamp(x + dir * .1, A.R ? -1e9 : 0, A.R ? 1e9 : A.len), w * .6), g = plan.land.d(f.x, f.z) > -.05 ? Math.max(plan.land.water + .1, A.y - 3) : plan.land.lift(f.x, f.z), full = A.type === 'wall', walk = A.top - .3;
      const H0 = o.hh ?? (full ? walk : 2.4), H = full ? Math.min(H0, walk) : Math.min(H0, Math.max(.8, A.room(x) - DOOR[1] - .1)), up = full && H > walk - .3, tread = o.t || .26, land = .95, yT = A.at(x).y + (up ? walk : H), climb = yT - g, n = Math.max(3, Math.round(climb / .2)), L = n * tread, T = L + land, end = x + dir * T;
      const p = A.at(x), a = Math.min(x, end), b = Math.max(x, end), q = { id: o.id, kind: 'stairs', host: o.host, A, x: p.x, z: p.z, y: g, rot: p.rot, dir, w, n, tread, L, land, T, H: climb, up, R: A.R || 0, a, b, v0: 0, v1: yT - A.y, low: true, foot: g - plan.land.water < .3 };
      const cx = x + dir * (L + land / 2); q.boxes = [...run(A, Math.min(cx - land / 2, cx + land / 2), Math.max(cx - land / 2, cx + land / 2), w, g, yT + .5), ...[0, 1, 2].flatMap(i => { const u = x + dir * L * i / 3, v = x + dir * L * (i + 1) / 3; return run(A, Math.min(u, v), Math.max(u, v), w, g, g + climb * (i + 1) / 3); })];
      q.probe = probes(A, a, b, w * .8); if (!up) q.door = { s: A.S(cx), v: yT - A.y }; q.gap = up ? [cx - land / 2, cx + land / 2] : null; q.top = A.at(cx, w / 2); q.top.y = yT; q.mid = A.at(x + dir * L * .5, w); q.mid.y = g + climb * .5; q.start = A.at(x - dir * .5, w / 2); return q;
    },
    rowsNew: () => [row('w', 'Width', 1.05, .7, 1.8)],
    rows: (plan, o, q) => [{ ...abs('hh', 'Height', .8, Math.max(1, q.A.type === 'wall' ? q.A.top - .3 : q.A.room(q.A.X(o.s)) - DOOR[1] - .1), { reset: q.A.type === 'wall' ? q.A.top - .3 : 2.4 }), value: q.v1 }, { ...row('w', 'Width', 1.05, .7, 1.8), value: q.w }],
    grips(plan, o, cam, add, q) { add('hh', [q.top.x, q.top.y + 1.2, q.top.z], [0, 1, 0], 1); add('w', [q.mid.x + q.mid.nx * .35, q.mid.y + .5, q.mid.z + q.mid.nz * .35], [q.mid.nx, 0, q.mid.nz], 1); },
    fit(F, f) {
      const { plan, S, opt } = F, { A, x } = f, wall = A.type === 'wall', walk = A.top - .3, best = { c: 1e9 }, want = opt.hh ?? (wall ? walk : 2.4); let why = 'No clear stretch for stairs here';
      const pref = A.R ? (Math.sin((x - A.X(A.S(x))) || 1) >= 0 ? 1 : -1) : x < A.len / 2 ? 1 : -1;
      [1, .8, .64, .5, .38].forEach((k, i) => { const hh = r3(want * k); if (hh < .8 && i) return; [.26, .2].forEach((t, j) => { for (const dir of [pref, -pref]) {
        const T = Math.max(3, Math.round(hh / .2)) * t + .95, hard = taken(plan, { ...A, ops: A.ops.filter(o => o.solid || o.kind !== 'window' || o.o.by) }, 0, hh + 1.5), c = slide(x, T, A.lo, A.hi, hard); if (c === null) continue; const s = r3(A.S(c - dir * T / 2) * 1e2) / 1e2, o = { id: 'e0', kind: 'stairs', host: A.host, s, dir }; if (wall) o.side = A.i; else if (A.type === 'hall' && !A.R) o.side = Math.floor(A.i);
        if (t !== .26) o.t = t; if (opt.w && Math.abs(opt.w - 1) > .004) o.w = opt.w; if (!wall || i) o.hh = hh; else if (opt.hh !== undefined) o.hh = opt.hh; const q = EXTRAS.stairs.frame(plan, o); if (!q || q.a < A.lo - .25 && !A.R || q.b > A.hi + .25 && !A.R) continue; if (blocked(plan, q, A.host)) { why = 'Something stands where the steps would land'; continue; }
        const hid = A.ops.filter(w => w.kind === 'window' && !w.solid && (w.x1 > q.a && w.x0 < q.b && w.v0 < q.v1 || q.door && w.v0 < q.v1 + DOOR[1] + .1 && w.v1 > q.v1 - .1 && w.x1 > doorX(q) - DOOR[0] / 2 - .1 && w.x0 < doorX(q) + DOOR[0] / 2 + .1)), cost = i * 1.1 + j * .35 + Math.abs(c - x) * .35 + hid.length * .55 + (dir === pref ? 0 : .12) + (q.foot ? 2 : 0) + (q.door && hid.some(w => w.v1 > q.v1 + .2 && Math.abs((w.x0 + w.x1) / 2 - (dir > 0 ? q.b : q.a)) < 1) ? .5 : 0); if (cost < best.c) Object.assign(best, { c: cost, o, q, hid, i, shift: Math.abs(c - x) }); } }); });
      if (!best.o) return no(why, F.hit.p || F.G); const n = clone(S), { o, q, hid } = best; o.id = uid('e'); const gone = new Set(hid.map(w => w.o.id)); n.openings = n.openings.filter(w => !gone.has(w.id)); n.extras.push(o);
      if (q.door) n.openings.push({ id: uid('n'), kind: 'window', host: A.host, s: q.door.s, v: q.door.v, aw: DOOR[0], ah: DOOR[1], by: o.id });
      return yes(n, `${q.up ? `Stairs climb ${m1(q.H)} to the wall walk` : A.R ? `Stairs curl ${m1(q.H)} up the ${A.name} to a new door` : `Stairs climb ${m1(q.H)} to a new door`}${gone.size ? `, filling ${gone.size === 1 ? 'a window' : gone.size + ' windows'} behind them` : best.i && !opt.hh ? ', as high as this stretch allows' : ''}`, { at: [q.top.x, q.top.y, q.top.z], id: o.id });
    } },

  /** A railed platform: under the window you point at, or with a doorway of its own. */
  balcony: { name: 'Balcony', hint: 'Point high on a wall, a tower or a building', w: 2.3, d: 1.0,
    frame(plan, o) {
      const A = plan.face(o.host, o.side ?? 1); if (!A) return null; const w = 2.3 * (o.w || 1), d = 1.0 * (o.d || 1), x = A.X(o.s), p = A.at(x), v = Math.min(o.v, Math.max(1.2, A.room(x) - .5)), y = p.y + v, q = { id: o.id, kind: 'balcony', host: o.host, A, x: p.x, z: p.z, y, rot: p.rot, w, d, R: A.R || 0, a: x - w / 2, b: x + w / 2, v0: v - .55, v1: v + .9 };
      q.boxes = run(A, q.a, q.b, d, y - .3, y + .75); q.probe = probes(A, q.a, q.b, d * .8); q.door = { s: A.S(x), v }; q.top = A.at(x, d); q.top.y = y; q.end = A.at(x + w / 2, d * .6); return q;
    },
    rowsNew: () => [row('w', 'Width', 2.3, .55, 2.2), row('d', 'Depth', 1, .6, 1.8)],
    rows: (plan, o, q) => [{ ...row('w', 'Width', 2.3, .55, 2.6), value: q.w }, { ...row('d', 'Depth', 1, .6, 1.8), value: q.d }, { ...abs('v', 'Elevation', 1.2, Math.max(1.3, q.A.room(q.A.X(o.s)) - 1.2)), value: q.v0 + .55 }],
    grips(plan, o, cam, add, q) { const e = q.end; add('w', [e.x + e.nz * .45, q.y + .45, e.z - e.nx * .45], [e.nz, 0, -e.nx], 2); add('d', [q.top.x + q.top.nx * .4, q.y + .45, q.top.z + q.top.nz * .4], [q.top.nx, 0, q.top.nz], 1); add('v', [q.top.x + q.top.nx * .1, q.y - .75, q.top.z + q.top.nz * .1], [0, 1, 0], 1); },
    fit(F, f) {
      const { plan, S, opt } = F, { A } = f, under = f.v === null ? null : A.ops.find(o => o.kind === 'window' && !o.o.by && !o.solid && f.x > o.x0 - .2 && f.x < o.x1 + .2 && f.v > o.v0 - .5 && f.v < o.v1 + .3 && o.v0 > 1.15), wd = 2.3 * (opt.w || 1), room = A.room(f.x); let x = under ? (under.x0 + under.x1) / 2 : f.x; const v = r3(under ? Math.max(1.2, under.v0 - .06) : clamp(q20((f.v ?? 2.6) - .8), 1.35, Math.max(1.35, room - DOOR[1] - .08)));
      if (!under && room < 1.35 + .9) return no(`This ${A.name} is too low for a balcony`, F.hit.p || F.G); const bl = taken(plan, { ...A, ops: A.ops.filter(o => o !== under && (o.solid || o.kind !== 'window' || o.o.by || (o.v0 < v - .1 && o.v1 > v + .1) || (Math.abs((o.x0 + o.x1) / 2 - x) < 1e9 && o.v0 < v + DOOR[1] && o.v1 > v && !under && o.x0 < x + .5 && o.x1 > x - .5))) }, v - .5, v + .95);
      let wi = null, c = null; for (const k of [1, .75, .55]) { c = slide(x, wd * k, A.lo + .05, A.hi - .05, bl); if (c !== null && (!under || Math.abs(c - x) < wd * k / 2 - .3)) { wi = k; break; } c = null; } if (c === null) return no('No clear stretch for a balcony here', F.hit.p || F.G); if (under) c = clamp(c, x - .4, x + .4);
      const o = { id: uid('e'), kind: 'balcony', host: A.host, s: r3(A.S(c) * 1e2) / 1e2, v }; if (A.type === 'wall' || A.type === 'hall' && !A.R) o.side = A.i; const W = (opt.w || 1) * wi; if (Math.abs(W - 1) > .004) o.w = r3(W); if (opt.d && Math.abs(opt.d - 1) > .004) o.d = opt.d;
      const q = EXTRAS.balcony.frame(plan, o); if (blocked(plan, q, A.host)) return no('Something stands in the way of the balcony', F.hit.p || F.G); const n = clone(S); n.extras.push(o); if (!under) { const ah = Math.min(DOOR[1], Math.max(.9, room - v - .05)); n.openings = n.openings.filter(w => !A.ops.some(p => p.o.id === w.id && p.kind === 'window' && !p.solid && p.x0 < c + .5 && p.x1 > c - .5 && p.v1 > v - .1 && p.v0 < v + ah + .1)); n.openings.push({ id: uid('n'), kind: 'window', host: A.host, s: o.s, v, aw: .9, ah: r3(ah), by: o.id }); }
      return yes(n, under ? 'Balcony hung under the window' : A.R ? `Balcony curves around the ${A.name}, with its own door` : wi < 1 ? 'Shorter balcony, cut to fit the gap' : `Balcony with its own door, ${m1(v)} up the ${A.name}`, { at: [q.top.x, q.y, q.top.z], id: o.id });
    } },

  /** Steps down the rock and a jetty out over the water, with a boat tied up. */
  dock: { name: 'Dock', hint: 'Point at the water near the shore', w: 1.6,
    frame(plan, o) {
      const L = plan.land, dx = Math.sin(o.r || 0), dz = Math.cos(o.r || 0), w = 1.6 * (o.w || 1); let d = 0; while (d < 16 && L.dMain(o.x + dx * d, o.z + dz * d) < -.12) d += .1; if (d >= 16) return null; const x = o.x + dx * d, z = o.z + dz * d, y = L.lift(o.x + dx * Math.max(0, d - .6), o.z + dz * Math.max(0, d - .6)), deck = L.water + .52, drop = y - deck, n = Math.max(2, Math.round(drop / .2)), st = n * .25, len = o.len ?? 4.5;
      const at = k => [x + dx * k, z + dz * k], q = { id: o.id, kind: 'dock', x, z, y, rot: o.r || 0, dx, dz, w, len, n, st, drop, deck, a: 0, b: 0, v0: 0, v1: 0, side: o.boat || 1 }, box = (a, b, y0, y1, e = 0) => { const [bx, bz] = at((a + b) / 2); return { x: bx, z: bz, c: dz, s: dx, hx: w / 2 + e, hz: (b - a) / 2, y0, y1 }; };
      q.boxes = [box(-.3, st, deck - .4, y), box(st, st + len, deck - .2, deck + .3)]; q.probe = Array.from({ length: Math.ceil((st + len) / .5) + 2 }, (_, i) => at(i * .5 - .5)); q.start = { x: o.x, z: o.z }; q.tip = at(st + len); return q;
    },
    rowsNew: () => [row('w', 'Width', 1.6, .6, 2)],
    rows: (plan, o, q) => [{ ...abs('len', 'Length', 2, 10, { step: .25, reset: 4.5 }), value: q.len }, { ...row('w', 'Width', 1.6, .6, 2), value: q.w }, { ...row('r', 'Turn', 1, -180, 180, { unit: '°', step: 5 }), value: Math.round((o.r || 0) * 180 / PI) }],
    grips(plan, o, cam, add, q) { const y = q.deck + .5, m = q.st + q.len * .5; add('len', [q.tip[0] + q.dx * .7, y, q.tip[1] + q.dz * .7], [q.dx, 0, q.dz], 1); const sd = q.dz * cam.r[0] - q.dx * cam.r[2] < 0 ? -1 : 1; add('w', [q.x + q.dx * m + q.dz * sd * (q.w / 2 + .45), y, q.z + q.dz * m - q.dx * sd * (q.w / 2 + .45)], [q.dz * sd, 0, -q.dx * sd], 2); },
    fit(F) {
      const { plan, S, G, opt } = F, L = plan.land, g = (x, z) => { const e = .2, a = L.dMain(x + e, z) - L.dMain(x - e, z), b = L.dMain(x, z + e) - L.dMain(x, z - e), l = Math.hypot(a, b) || 1; return [a / l, b / l]; }; if (!S.towers.length && !S.halls.length && !S.grounds.length) return no('A dock needs a shore to start from', G);
      const wet = L.dMain(G[0], G[2]) > 0; let x = G[0], z = G[2]; for (let i = 0; i < 90 && Math.abs(L.dMain(x, z)) > .06; i++) { const q = g(x, z), s = clamp(Math.abs(L.dMain(x, z)), .04, .5) * (L.dMain(x, z) > 0 ? -1 : 1); x += q[0] * s; z += q[1] * s; } if (Math.abs(L.dMain(x, z)) > .3) return no('Point near the shore', G); const far = Math.hypot(x - G[0], z - G[2]); if (far > (wet ? 13 : 4)) return no('Point at the water near the shore', G);
      const nrm = [0, 1, 2, 3, 4, 5].reduce((a, i) => { const q = g(x + Math.sin(i) * .5, z + Math.cos(i) * .5); return [a[0] + q[0], a[1] + q[1]]; }, [0, 0]), out = Math.atan2(nrm[0], nrm[1]), want = wet && far > 2 ? Math.atan2(G[0] - x, G[2] - z) - out : 0, base = clamp(Math.atan2(Math.sin(want), Math.cos(want)), -.7, .7), W = 1.6 * (opt.w || 1), len0 = wet ? clamp(far - 2.2, 2.5, 9) : 4.5; let why = 'No open water for a dock here';
      for (const da of [0, .25, -.25, .5, -.5]) for (const sh of [0, .8, -.8, 1.6, -1.6]) for (const k of [1, .7, .5]) {
        const r = Math.round((out + base + da) * 24) / 24, dx = Math.sin(r), dz = Math.cos(r), o = { id: 'e0', kind: 'dock', x: r3(x - dx * 1.1 + nrm[1] / 6 * sh), z: r3(z - dz * 1.1 - nrm[0] / 6 * sh), r: r3(r), len: q4(Math.max(2, len0 * k)) }; if (opt.w && Math.abs(opt.w - 1) > .004) o.w = opt.w; const q = EXTRAS.dock.frame(plan, o); if (!q) continue;
        if (q.drop < .3) continue; const line = along({ x: q.x + dx * (q.st * .7), z: q.z + dz * (q.st * .7) }, { x: q.tip[0] + dx * .5, z: q.tip[1] + dz * .5 }, .4); if (line.some(([a, b]) => [-1, 0, 1].some(s => L.d(a + dz * s * W * .6, b - dx * s * W * .6) < .1))) continue; if (blocked(plan, q)) { why = 'Something stands in the way of the dock'; continue; } if ([...plan.E.values()].some(e => e.kind === 'dock' && [0, .5, 1].some(t => Math.hypot(e.x + e.dx * (e.st + e.len * t) - (q.x + dx * (q.st + q.len * t)), e.z + e.dz * (e.st + e.len * t) - (q.z + dz * (q.st + q.len * t))) < (e.w + q.w) / 2 + 1.6))) { why = 'Too close to the next dock'; continue; }
        const free = sd => [.35, .6, .85].every(t => { const a = q.x + dx * (q.st + q.len * t) + dz * sd * (q.w / 2 + .9), b = q.z + dz * (q.st + q.len * t) - dx * sd * (q.w / 2 + .9); return L.d(a, b) > .5 && ![...plan.B.values()].some(B => segD(a, b, [B.p0[0], B.p0[2]], [B.p1[0], B.p1[2]]) < B.w / 2 + .7); }); if (!free(1) && free(-1)) o.boat = -1; else if (!free(1)) o.boat = 9; o.id = uid('e');
        const n = clone(S); n.extras.push(o); return yes(n, `Steps go down to a dock, ${m1(q.len)} over the water${o.boat === 9 ? '' : ', boat tied up'}`, { at: [q.tip[0], q.deck, q.tip[1]], id: o.id });
      } return no(why, G);
    } },
};

export default {
  id: 'extra', list: 'extras', p: 'e', label: 'Extension', hint: 'Point at a wall, a tower or a building, or at the water for a dock',
  verb: 'add', kinds: EXTRAS, kind0: 'stairs', name: o => EXTRAS[o.kind].name,
  icon: '<path class="f" d="M3 31V25h6v-5h6v-5h6v-5h8v21z"/><path d="M3 31V25h6v-5h6v-5h6v-5h8v21zM3 25v-8l18-15h8M9 20v-8M15 15V7M21 10V2M29 10V2"/>',
  rowsNew: (m, o) => (EXTRAS[o.kind] || EXTRAS.stairs).rowsNew(m, o),
  rows(plan, o) { const q = plan.E.get(o.id); return q ? EXTRAS[o.kind].rows(plan, o, q) : []; },
  grips(plan, o, cam, add) { const q = plan.E.get(o.id); if (q) EXTRAS[o.kind].grips(plan, o, cam, add, q); },
  fit(F) { const K = EXTRAS[F.opt.kind] ? F.opt.kind : 'stairs'; if (K === 'dock') return EXTRAS.dock.fit(F); const f = faceFor(F); return f ? EXTRAS[K].fit(F, f) : no('Point at a wall, a tower or a building', F.G); },
};
