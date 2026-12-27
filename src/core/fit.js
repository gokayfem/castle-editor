// Fit solver. It never edits the live castle: it returns a full candidate state plus a sentence explaining the fit.
// The renderer diffs candidate against current, so the preview *is* the result.
import { clamp, mix, TAU, PI } from './rng.js';
import { segD } from './land.js';
import { Plan, HALLS, BRACES, clone, frontOf, furnish, remove, hallD, KEYS } from './castle.js';

// ids continue from the state being edited, so the same pointer position always proposes the same parts
let NEXT = 100; const uid = p => p + (NEXT++), q20 = x => Math.round(x * 20) / 20, q4 = x => Math.round(x * 4) / 4;
export const seedIds = S => { NEXT = 1 + Math.max(9, ...KEYS.flatMap(k => (S[k] || []).map(o => +o.id.slice(1) || 0))); };
const segDist = (p, a, b) => segD(p[0], p[2], [a.x, a.z], [b.x, b.z]);
const cross2 = (a, b, c, d) => { const o = (p, q, r) => (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
const no = (note, at) => ({ ok: false, note, at }), yes = (state, note, x = {}) => ({ ok: true, state, note, ...x });
const m1 = x => x.toFixed(1) + ' m', REACH = 22;
/** Carry only the size settings that differ from the default. */
const dims = (o, opt, keys) => { for (const k of keys) { const v = opt[k]; if (v !== undefined && v !== null && Math.abs(v - (k === 'y' ? 0 : 1)) > .004) o[k] = v; } return o; };

/** Slide an interval [c-w/2, c+w/2] into [lo,hi] around blockers [[a,b],...]. Returns centre or null. */
export function slide(c, w, lo, hi, blocks) {
  let gaps = [[lo, hi]];
  for (const [a, b] of blocks) gaps = gaps.flatMap(([x, y]) => b <= x || a >= y ? [[x, y]] : [[x, Math.min(a, y)], [Math.max(b, x), y]]);
  let best = null; for (const [x, y] of gaps) { if (y - x < w) continue; const q = clamp(q20(c), x + w / 2, y - w / 2); if (best === null || Math.abs(q - c) < Math.abs(best - c)) best = q; } return best;
}
/** How much of building a lies inside footprint b, 0..1. */
const overlap = (a, b) => { let n = 0; for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) { const x = (i / 6 - .5) * a.W * .96, z = (j / 6 - .5) * a.D * .96; if (hallD(b, a.x + x * a.c + z * a.s, a.z - x * a.s + z * a.c) < 0) n++; } return n / 49; };

/**
 * tool: tower wall gate bridge window hall brace erase.
 * opt: {k, w, h, d, y: size of the new part, kind, n: buttresses in a row, land, eye}
 */
export function fit(tool, plan, hit, opt = {}) {
  const S = plan.s, m = plan.m, G = hit.ground || hit.p; seedIds(S); if (hit.type === 'none' && !G) return no('Point at the castle or the ground');
  return { tower: fitTower, wall: fitWall, gate: fitGate, bridge: fitBridge, window: fitWindow, hall: fitHall, brace: fitBrace, erase: fitErase }[tool]();

  function fitTower() {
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
      const d = hallD(h, x, z); if (d > r + .7 || d < -Math.min(h.W, h.D) * .42) continue; const C = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => { const p = a * h.W / 2, q = b * h.D / 2; return [h.x + p * h.c + q * h.s, h.z - p * h.s + q * h.c]; }).sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z))[0]; [x, z] = C; note = `Tower built onto the corner of the ${h.k.name.toLowerCase()}`; if (!opt.y && h.y) opt = { ...opt, y: h.y };
    }
    if (!note) {
      for (let i = 0; i < 6; i++) for (const t of S.towers) { const q = r + plan.tr(t) + 1.4, dx = x - t.x, dz = z - t.z, l = Math.hypot(dx, dz) || .01; if (l < q) { x = t.x + dx / l * q; z = t.z + dz / l * q; note = 'Nudged clear of the next tower'; } }
      for (const w of plan.W.values()) { const a = { x: w.A.x, z: w.A.z }, b = { x: w.B.x, z: w.B.z }, q = r + w.t / 2 + .5, dd = segDist([x, 0, z], a, b); if (dd < q) { const sd = (x - w.ox) * w.nx + (z - w.oz) * w.nz >= 0 ? 1 : -1; x += w.nx * sd * (q - dd); z += w.nz * sd * (q - dd); note = 'Nudged clear of the wall'; } }
      for (const B of plan.B.values()) { const rx = x - B.p0[0], rz = z - B.p0[2], al = rx * B.dx + rz * B.dz, ac = rx * B.dz - rz * B.dx, q = B.w / 2 + r + .5; if (al > -1 && al < B.L + 1 && Math.abs(ac) < q) { const s = (ac < 0 ? -1 : 1) * (q - Math.abs(ac)); x += B.dz * s; z -= B.dx * s; note = 'Moved off the bridge'; } }
    }
    for (const t of S.towers) if (Math.hypot(x - t.x, z - t.z) < r + plan.tr(t) + .6) return no('No room for a tower here', [x, 0, z]);
    if (Math.hypot(x, z) > REACH) return no('Too far out to sea', [x, 0, z]);
    const n = clone(S), id = uid('t'); n.towers.push(tower(id, x, z));
    return yes(n, note || (opt.y > 0 ? `Rock rises ${m1(opt.y)} to carry the tower` : plan.land.d(x, z) > 0 ? 'Tower on new rock, the island grows to carry it' : guides.length ? 'Tower lined up with its neighbour' : 'Tower on solid ground'), { at: [x, 0, z], id, guides });
  }
  function fitWall() {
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
  }
  function wallFor(max = 5) {
    if (hit.type === 'wall') return { w: plan.W.get(hit.id), u: hit.u }; let b = null;
    for (const w of plan.W.values()) { const d = segDist(G, w.A, w.B); if (!b || d < b.d) b = { d, w, u: (G[0] - w.ox) * w.ux + (G[2] - w.oz) * w.uz }; } return b && b.d < max ? b : null;
  }
  function gateSize() { return { w: m.gate.w * (opt.w || 1), h: m.gate.h * (opt.h || 1) }; }
  function placeGate(w, u) {
    const z = gateSize(), pad = m.gatePad ?? .55, c = w.L / 2; if (Math.abs(u - c) < .45) u = c;
    return slide(u, z.w + pad * 2, w.r0 + .15, w.L - w.r1 - .15, plan.openingsOn(w.id).map(o => [w.u(o.s) - plan.size(o).w / 2 - .1, w.u(o.s) + plan.size(o).w / 2 + .1]));
  }
  function fitGate() {
    const f = wallFor(); if (!f) return no(plan.W.size ? 'Point at a wall' : 'A gate needs a wall first', G); const u = placeGate(f.w, f.u), z = gateSize();
    if (u === null) return no(`Not enough clear wall, a gate needs ${m1(z.w + (m.gatePad ?? .55) * 2)}`, f.w.at(clamp(f.u, f.w.r0, f.w.L - f.w.r1), 1, f.w.t / 2));
    const n = clone(S), id = uid('g'); n.openings.push(size({ id, kind: 'gate', host: f.w.id, s: f.w.sOf(u), v: 0 }));
    return yes(n, Math.abs(u - f.w.L / 2) < .01 ? 'Gate carved at the centre of the wall' : Math.abs(u - f.u) > .5 ? 'Gate slid along to clear wall' : 'Gate carved through the wall', { at: f.w.at(u, z.h / 2, f.w.t / 2), id, carve: true, host: f.w.id, nrm: [f.w.nx, 0, f.w.nz], sz: Math.max(z.w, z.h) });
  }
  function size(o) { if (opt.w && Math.abs(opt.w - 1) > .004) o.kw = opt.w; if (opt.h && Math.abs(opt.h - 1) > .004) o.kh = opt.h; return o; }
  function fitBridge() {
    const used = new Set(S.bridges.map(b => b.gate)); let best = null;
    for (const o of S.openings) { if (o.kind !== 'gate' || used.has(o.id)) continue; const a = plan.openingAt(o); if (!a) continue; const d = Math.hypot(a.p[0] - G[0], a.p[2] - G[2]); if (!best || d < best.d) best = { d, o, a }; }
    let n = clone(S), extra = '', gate;
    if (best && (best.d < 14 || !wallFor(best.d * .6))) gate = best; else {
      const f = wallFor(40); if (!f) return no(S.openings.some(o => o.kind === 'gate') ? 'Every gate already has a bridge' : 'A bridge starts from a gate, carve one first', G); const q = opt; opt = { ...opt, w: 1, h: 1 };
      const u = placeGate(f.w, f.u); opt = q; if (u === null) return no('No room to open a gate here', f.w.at(f.u, 1, f.w.t / 2)); const o = { id: uid('g'), kind: 'gate', host: f.w.id, s: f.w.sOf(u), v: 0 }; n.openings.push(o); gate = { o, a: new Plan(n, m, opt.land || {}).openingAt(o) }; extra = 'Opens a gate, then ';
    }
    const a = gate.a, side = (G[0] - a.p[0]) * a.nx + (G[2] - a.p[2]) * a.nz, back = side < -1 && hit.type !== 'wall' && plan.land.dMain(a.p[0] - a.nx * 6.5, a.p[2] - a.nz * 6.5) > .3, want = Math.atan2(G[0] - a.p[0], G[2] - a.p[2]) - a.rot - (back ? PI : 0), w = Math.atan2(Math.sin(want), Math.cos(want)); let ang = hit.type === 'wall' && hit.id === gate.o.host ? 0 : clamp(Math.abs(w) > 1.7 ? 0 : w, -.62, .62); ang = Math.round(ang * 16) / 16;
    const reach = q4(Math.hypot(G[0] - a.p[0], G[2] - a.p[2]) - 1.2), b = dims({ id: uid('b'), gate: gate.o.id, ang }, opt, ['w']); if (back) b.back = true; if (hit.type !== 'wall') { b.len = clamp(reach, 5.4, 14); if (Math.abs(b.len - (m.bridgeL ?? 10)) < .5) delete b.len; } n.bridges.push(b); const P = new Plan(n, m, opt.land), B = P.bridge(b);
    const ex = { x: B.p1[0], z: B.p1[2] }, sx = { x: B.p0[0] + B.dx * .5, z: B.p0[2] + B.dz * .5 };
    if (S.towers.some(t => segDist([t.x, 0, t.z], sx, ex) < plan.tr(t) + B.w / 2 + .1) || [...plan.W.values()].some(f => f.id !== gate.o.host && cross2(sx, ex, f.A, f.B)) || along(sx, ex).some(p => [...plan.H.values()].some(h => hallD(h, p[0], p[1]) < B.w / 2))) return no('Something stands in the way of the bridge', [ex.x, 0, ex.z]);
    const txt = `${extra}${extra ? 'spans' : 'Bridge spans'} ${m1(B.L)}${B.docks ? ' and lands on the next island' : ' to a landing rock'}${Math.abs(ang) > .05 ? ', turned toward your pointer' : ''}`;
    return yes(n, txt, { at: B.p1, id: b.id });
  }
  function along(a, b, st = .6) { const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L / st); return Array.from({ length: n + 1 }, (_, i) => [mix(a.x, b.x, i / n), mix(a.z, b.z, i / n)]); }

  function fitWindow() {
    const kw = opt.w || 1, kh = opt.h || 1;
    if (hit.type === 'tower') {
      const t = plan.T.get(hit.id), z = { w: m.slit.w * kw, h: m.slit.h * kh }, r = plan.tr(t), C = TAU * r, H = plan.th(t), v = clamp(q20(hit.v - z.h / 2), .5, Math.max(.5, H - z.h - (m.towerTop ?? 1.6))), u = hit.s * C, bl = [];
      const sib = plan.openingsOn(t.id); let vv = v; for (const o of sib) if (Math.abs(o.v - v) < .35) vv = o.v;
      for (const o of sib) { const q = plan.size(o); if (o.v < vv + z.h + .3 && o.v + q.h > vv - .3) for (const k of [-1, 0, 1]) bl.push([(o.s + k) * C - q.w / 2 - .15, (o.s + k) * C + q.w / 2 + .15]); }
      for (const w of plan.W.values()) if ((w.A === t || w.B === t) && vv < w.h + .5) { const o = w.A === t ? w.B : w.A, a = Math.atan2(o.x - t.x, o.z - t.z) / TAU, q = Math.asin(Math.min(1, w.t / 2 / r)) * r; for (const k of [-1, 0, 1]) bl.push([(a + k) * C - q - .1, (a + k) * C + q + .1]); }
      const q = slide(u, z.w + .1, -C, C, bl); if (q === null) return no('No room on this face of the tower', hit.p); let s = q / C; s -= Math.round(s);
      const n = clone(S), id = uid('n'), a = s * TAU; n.openings.push(size({ id, kind: 'window', host: t.id, s, v: vv }));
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
      const n = clone(S), id = uid('n'), o = size({ id, kind: 'window', host: w.id, s: w.sOf(u), v }); if (k !== 1) o.k = k; n.openings.push(o);
      return yes(n, k !== 1 ? 'Narrower window, cut to fit the gap' : Math.abs(u - hit.u) > .3 ? 'Window slid clear of the next opening' : v !== v0 ? 'Window levelled with its neighbour' : `Window cut through ${m1(w.t)} of wall`, { at: w.at(u, v + z.h / 2, w.t / 2), id, carve: true, host: w.id, nrm: [w.nx, 0, w.nz], sz: Math.max(z.w, z.h) });
    }
    return no('No clear wall left for a window', hit.p);
  }

  // ---- buildings: they lean on walls, grow out of towers, add wings to each other, or stand alone -------------------
  function fitHall() {
    const kind = HALLS[opt.kind] ? opt.kind : 'hall', K = HALLS[kind], nm = K.name, C = [], W0 = K.w * (opt.w || 1), D0 = K.d * (opt.d || 1), H0 = K.h * (opt.h || 1);
    const add = (x, z, r, cost, note, o = {}) => C.push({ x, z, r: Math.atan2(Math.sin(r), Math.cos(r)), cost, note, W: W0, ...o });
    const near = f => Math.hypot(G[0] - f[0], G[2] - f[1]);
    // against a wall
    for (const w of plan.W.values()) {
      const on = hit.type === 'wall' && hit.id === w.id, dn = (G[0] - w.ox) * w.nx + (G[2] - w.oz) * w.nz, u = on ? hit.u : (G[0] - w.ox) * w.ux + (G[2] - w.oz) * w.uz; if (!on && (hit.type !== 'ground' || Math.abs(dn) > D0 / 2 + 1.5 || u < w.r0 || u > w.L - w.r1)) continue;
      const sd = on ? hit.side : dn < 0 ? -1 : 1, lo = w.r0 * .35, hi = w.L - w.r1 * .35, gates = plan.openingsOn(w.id).filter(o => o.kind === 'gate').map(o => { const q = m.gateW * (o.kw || 1) / 2 + .2; return [w.u(o.s) - q, w.u(o.s) + q]; });
      for (const f of [1, .8, .62]) { const W = W0 * f, q = slide(u, W, lo, hi, gates); if (q === null) continue; const off = kind === 'keep' ? 0 : sd * (w.t / 2 + D0 / 2 - .3), p = w.at(q, 0, off); add(p[0], p[2], w.rot + (sd < 0 ? PI : 0), (on ? 0 : .6) + Math.abs(q - u) * .4 + (1 - f) * 2, kind === 'keep' ? 'Keep stands astride the wall' : f < 1 ? `${nm} narrowed to fit against the wall` : Math.abs(q - u) > .4 ? `${nm} slid along the wall to clear ground` : q - W / 2 < w.r0 || q + W / 2 > w.L - w.r1 ? `${nm} merges with the wall and its tower` : `${nm} built against the wall`, { W, y: w.e(q), skip: kind === 'keep' ? [] : [2], host: w.id }); break; }
    }
    // growing out of a tower
    for (const t of S.towers) {
      const on = hit.type === 'tower' && hit.id === t.id, r = plan.tr(t), d = Math.hypot(G[0] - t.x, G[2] - t.z); if (!on && (hit.type !== 'ground' || d > r + W0 * .75)) continue; const want = on ? hit.s * TAU : Math.atan2(G[0] - t.x, G[2] - t.z), rs = [...plan.W.values()].filter(w => w.A === t || w.B === t).map(w => { const o = w.A === t ? w.B : w.A; return Math.atan2(o.x - t.x, o.z - t.z); });
      const base = rs[0] ?? 0; for (let i = 0; i < 8; i++) { const a = base + i * PI / 4, da = Math.abs(Math.atan2(Math.sin(a - want), Math.cos(a - want))); if (da > 1.3 || rs.some(q => Math.abs(Math.atan2(Math.sin(a - q), Math.cos(a - q))) < .7)) continue; const q = r * .62 + W0 / 2; add(t.x + Math.sin(a) * q, t.z + Math.cos(a) * q, a - PI / 2, (on ? .1 : .9) + da * 1.6, `${nm} grows out of the tower`, { y: t.y || 0, skip: [3], host: t.id }); }
    }
    // a wing on another building
    for (const h of plan.H.values()) {
      const on = hit.type === 'hall' && hit.id === h.id; if (!on && (hit.type !== 'ground' || hallD(h, G[0], G[2]) > W0 * .6)) continue;
      for (let i = 0; i < 4; i++) { const q = h.side(i), rel = (G[0] - q.o[0]) * q.nx + (G[2] - q.o[1]) * q.nz, al = (G[0] - q.o[0]) * q.ux + (G[2] - q.o[1]) * q.uz; if (on ? hit.side !== i && !hit.roof : rel < 0) continue; const a = clamp(on && !hit.roof ? (hit.s - i - .5) * q.L : al, -Math.max(0, q.L / 2 - D0 / 2), Math.max(0, q.L / 2 - D0 / 2)), p = Math.abs(a) < .5 ? 0 : a, off = W0 / 2 - Math.min(.9, h.D * .3); add(q.o[0] + q.ux * p + q.nx * off, q.o[1] + q.uz * p + q.nz * off, q.rot - PI / 2, (on ? 0 : .5) + (hit.roof ? near(q.o) * .2 : 0) + Math.abs(p - a) * .2, `${nm} added as a wing of the ${h.k.name.toLowerCase()}`, { y: h.y, skip: [3], host: h.id }); }
    }
    // free standing
    if (hit.type === 'ground' || hit.type === 'bridge' || hit.type === 'brace') { let r = 0, bd = 9; for (const w of plan.W.values()) { const d = segDist(G, w.A, w.B); if (d < bd) { bd = d; r = w.rot + ((G[0] - w.ox) * w.nx + (G[2] - w.oz) * w.nz < 0 ? PI : 0); } } for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1], [2, 0], [-2, 0], [0, 2], [0, -2]]) add(q4(G[0]) + i * .8, q4(G[2]) + j * .8, r, 1.5 + Math.hypot(i, j) * .7, i || j ? `${nm} nudged to clear ground` : `${nm} stands on its own`, { y: hit.e || 0, skip: [], free: true }); }
    if (!C.length) return no('Point at a wall, a tower, a building or open ground', G);
    C.sort((a, b) => a.cost - b.cost); let why = `No room for a ${nm.toLowerCase()} here`;
    const doors = S.openings.filter(o => o.kind === 'gate' || o.kind === 'door').map(o => ({ o, a: plan.openingAt(o) })).filter(q => q.a);
    for (const c of C) {
      const h = { id: uid('h'), kind, x: Math.round(c.x * 1000) / 1000, z: Math.round(c.z * 1000) / 1000, r: Math.round(c.r * 1e4) / 1e4 }; dims(h, { w: c.W / K.w, d: opt.d, h: opt.h }, ['w', 'd', 'h']); const y = q4((c.y || 0) + (opt.y || 0)); if (y > 0) h.y = y; if (c.host && c.skip.length) { h.fix = c.skip[0]; if (c.skip[0] === 2) h.on = c.host; } const f = plan.hallFrame(h);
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
  }

  // ---- flying buttresses: a pier out on the ground, or an arch thrown across to other masonry -------------------------
  function fitBrace() {
    const kind = BRACES[opt.kind] ? opt.kind : 'flying', K = BRACES[kind], N = Math.max(1, Math.round(opt.n || 1)), wd = .52 * (opt.w || 1) + .16; let a = null;
    if (hit.type === 'wall') a = { host: hit.id, u: hit.u, side: hit.side }; else if (hit.type === 'tower') a = { host: hit.id, s: hit.s }; else if (hit.type === 'hall') a = { host: hit.id, i: hit.side, u: (hit.s - hit.side) * plan.H.get(hit.id).side(hit.side).L };
    else { // the pier stands under the pointer and the arch flies back to the nearest masonry
      let b = null; const cand = (d, x) => { if (d > .8 && d < 8.5 && (!b || d < b.d)) b = { d, ...x }; };
      for (const w of plan.W.values()) { const dn = (G[0] - w.ox) * w.nx + (G[2] - w.oz) * w.nz, u = (G[0] - w.ox) * w.ux + (G[2] - w.oz) * w.uz; if (u > w.r0 + .2 && u < w.L - w.r1 - .2) cand(Math.abs(dn) - w.t / 2, { host: w.id, u, side: dn < 0 ? -1 : 1 }); }
      for (const h of plan.H.values()) for (let i = 0; i < 4; i++) { const q = h.side(i), dn = (G[0] - q.o[0]) * q.nx + (G[2] - q.o[1]) * q.nz, al = (G[0] - q.o[0]) * q.ux + (G[2] - q.o[1]) * q.uz; if (Math.abs(al) < q.L / 2 - .1) cand(dn, { host: h.id, i, u: al + q.L / 2 }); }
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
      n.braces.push(b); const P = new Plan(n, m, opt.land), f = P.X.get(b.id), foot = f && { x: f.p1[0], z: f.p1[2] };
      if (!f || [...plan.B.values()].some(B => segD(foot.x, foot.z, [B.p0[0], B.p0[2]], [B.p1[0], B.p1[2]]) < B.w / 2 + .45) || (!f.link && plan.solidAt(foot.x, foot.z, a.host) && K.fly)) { n.braces.pop(); continue; }
      made.push(f); bl.push([q - wd * .5, q + wd * .5]); shift = Math.max(shift, Math.abs(q - u));
    }
    if (!made.length) return no('No clear stretch for a buttress here', hit.p || G); const f = made[0], hs = w ? 'wall' : t ? 'tower' : h.k.name.toLowerCase(), lk = made.find(q => q.link);
    return yes(n, made.length > 1 ? `${made.length} buttresses brace the ${hs}` : N > 1 ? `Room for one of ${N} buttresses here` : lk ? `Arch flies ${m1(f.L)} across to the ${lk.link.name}` : f.wet ? 'Pier stands in the sea and braces the ' + hs : shift > .3 ? 'Buttress slid clear of the opening' : K.fly ? `Buttress flies ${m1(f.L)} back to the ${hs}` : `Buttress strengthens the ${hs}`, { at: [f.p1[0], f.y0 + f.yT * .5, f.p1[2]], id: f.id });
  }

  function fitErase() {
    let id = null, kind = '';
    if (hit.type === 'bridge') { id = hit.id; kind = 'bridge'; } if (hit.type === 'brace') { id = hit.id; kind = 'buttress'; }
    if (['wall', 'tower', 'hall'].includes(hit.type)) { const o = openingUnder(plan, hit); if (o) { id = o.id; kind = o.kind; } else { id = hit.id; kind = hit.type === 'hall' ? plan.H.get(hit.id).k.name.toLowerCase() : hit.type; } }
    if (!id) return no('Point at the part to remove', G); const n = remove(S, id), dn = k => S[k].length - n[k].length, lost = [], hole = ['gate', 'window', 'door'].includes(kind);
    if (kind === 'tower' && dn('walls')) lost.push(dn('walls') === 1 ? 'its wall' : `its ${dn('walls')} walls`); const op = dn('openings') - (hole ? 1 : 0); if (op && hit.type !== 'hall') lost.push(op === 1 ? '1 opening' : `${op} openings`); if (kind !== 'buttress' && dn('braces')) lost.push(dn('braces') === 1 ? 'its buttress' : 'its buttresses'); if (kind !== 'bridge' && dn('bridges')) lost.push('the bridge');
    return yes(n, (hole ? `Fill the ${kind} back in` : `Remove the ${kind}`) + (lost.length ? ` with ${lost.join(', ').replace(/, ([^,]*)$/, ' and $1')}` : ''), { at: hit.p, id, erase: true });
  }
}
/** The opening under the pointer on a wall, tower or building. */
export function openingUnder(plan, hit) {
  const w = plan.W.get(hit.id), t = plan.T.get(hit.id), h = plan.H.get(hit.id), sd = h && h.side(hit.side).L, u = w ? hit.u : t ? hit.s * TAU * plan.tr(t) : hit.s * sd; let r = null;
  for (const o of plan.openingsOn(hit.id)) { if (h && Math.floor(o.s) !== hit.side) continue; const z = plan.size(o), c = w ? w.u(o.s) : t ? o.s * TAU * plan.tr(t) : o.s * sd; if (Math.abs(u - c) < z.w / 2 + .15 && hit.v > o.v - .15 && hit.v < o.v + z.h + .15) r = o; } return r;
}
