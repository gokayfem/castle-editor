// The castle as data, and the plan that resolves it into geometry frames under one style's proportions.
// Every part carries optional multipliers (w, h, d) and an elevation y; the rock rises to carry whatever is lifted.
import { clamp, mix, TAU, PI } from './rng.js';
import { makeLand, segD } from './land.js';

export const clone = s => JSON.parse(JSON.stringify(s));
export const EMPTY = () => ({ towers: [], walls: [], openings: [], bridges: [], halls: [], braces: [] });
export const tidy = s => ({ ...EMPTY(), ...s });
/** Buildings in world units: length along the ridge, depth, height to the eaves, roof rise. */
export const HALLS = {
  hall: { name: 'Hall', w: 5.4, d: 3.5, h: 3.1, rise: 2.0 },
  chapel: { name: 'Chapel', w: 6.6, d: 3.3, h: 4.3, rise: 2.7 },
  keep: { name: 'Keep', w: 4.1, d: 4.1, h: 7.0, rise: 0 },
  house: { name: 'House', w: 3.3, d: 2.8, h: 2.3, rise: 1.7 },
};
/** Buttress types. fly: arches per pier. reach: wall face to pier. */
export const BRACES = { flying: { name: 'Flying', fly: 1, reach: 2.7 }, double: { name: 'Double', fly: 2, reach: 3.1 }, tracery: { name: 'Tracery', fly: 1, reach: 3.0, web: true }, stepped: { name: 'Stepped', fly: 0, reach: .55 } };

/** The gallery castle: two towers, a wall with a gate and two windows, a bridge to a landing rock. */
export function starter() {
  return tidy({
    towers: [{ id: 't1', x: -6.6, z: 0, k: 1 }, { id: 't2', x: 6.6, z: 0, k: 1 }],
    walls: [{ id: 'w1', a: 't1', b: 't2', f: 1 }],
    openings: [{ id: 'g1', kind: 'gate', host: 'w1', s: .5, v: 0 }, { id: 'n1', kind: 'window', host: 'w1', s: .27, v: .95 }, { id: 'n2', kind: 'window', host: 'w1', s: .73, v: .95 },
      { id: 'n3', kind: 'window', host: 't1', s: -.09, v: 2.9 }, { id: 'n4', kind: 'window', host: 't2', s: -.09, v: 2.9 }],
    bridges: [{ id: 'b1', gate: 'g1', ang: 0 }],
  });
}
export const twoTowers = () => ({ ...EMPTY(), towers: starter().towers });
export function courtyard() {
  const s = starter(); s.towers.push({ id: 't3', x: 6.6, z: -9.5, k: .85 }, { id: 't4', x: -6.6, z: -9.5, k: .85 }, { id: 't5', x: 0, z: -13, k: 1.15 });
  s.walls.push({ id: 'w2', a: 't2', b: 't3' }, { id: 'w3', a: 't3', b: 't5' }, { id: 'w4', a: 't5', b: 't4' }, { id: 'w5', a: 't4', b: 't1' });
  s.openings.push({ id: 'n5', kind: 'window', host: 'w2', s: .5, v: .8 }, { id: 'n6', kind: 'window', host: 'w5', s: .5, v: .8 }); return s;
}
/** A chapel in a ring of flying buttresses on a raised rock, tied to the curtain wall. */
export function abbey() {
  const s = starter(); s.towers[1].y = 1.5; s.towers[1].h = 1.15; s.towers.push({ id: 't3', x: 6.6, z: -10.5, k: .85, y: 1.5 }); s.walls.push({ id: 'w2', a: 't2', b: 't3' });
  const c = { id: 'h20', kind: 'chapel', x: -1.6, z: -6.4, r: 0, y: 1.5 }, k = { id: 'h21', kind: 'house', x: -6.7, z: -3.4, r: PI / 2, y: 0 }; s.halls.push(c, k); let n = 30; for (const o of furnish(c, [])) s.openings.push({ ...o, id: 'n' + n++ }); for (const o of furnish(k, [2])) s.openings.push({ ...o, id: 'n' + n++ });
  for (const [i, u] of [[0, .24], [0, .5], [0, .76]]) s.braces.push({ id: 'x' + n++, kind: 'flying', host: 'h20', s: i + u }); for (const u of [.24, .5, .76]) s.braces.push({ id: 'x' + n++, kind: 'double', host: 'h20', s: 2 + u }); return s;
}

/** Windows and a door for a new building. skip: sides that lean on something (0 front, 1 right, 2 back, 3 left). */
export function furnish(h, skip = []) {
  const K = HALLS[h.kind], W = K.w * (h.w || 1), D = K.d * (h.d || 1), H = K.h * (h.h || 1), O = [], add = (side, f, v, x) => { if (!skip.includes(side)) O.push({ kind: 'window', host: h.id, s: side + f, v, ...x }); }, slots = L => Math.max(1, Math.floor((L - .5) / (h.kind === 'chapel' ? 1.55 : 1.7)));
  const nw = slots(W), even = n => Array.from({ length: n }, (_, i) => (i + .5) / n);
  if (h.kind === 'chapel') { for (const s of [0, 2]) even(nw).forEach(f => add(s, f, .95, { kw: .62, kh: clamp((H - 1.7) / 1.8, .6, 1.7) })); add(1, .5, H - .75, { kw: 1.05, kh: .66, sh: 'circle' }); const ds = skip.includes(3) ? 1 : 3; add(ds === 3 ? 3 : 1, .5, 0, { kind: 'door', kw: 1.05, kh: 1.05 }); if (ds === 3) add(3, .5, H - .75, { kw: 1.05, kh: .66, sh: 'circle' }); }
  else if (h.kind === 'keep') { add(skip.includes(0) ? 1 : 0, .5, 0, { kind: 'door' }); for (const s of [0, 1, 2, 3]) { add(s, .5, H * .52, { kw: .7, kh: .72 }); if (W > 3 && H > 5) for (const f of [.27, .73]) add(s, f, H * .28, { kw: .34, kh: .5 }); } }
  else { const dr = Math.floor(nw / 2), vv = clamp(H * .3, .6, 1.2), kh = clamp((H - vv - .55) / 1.8, .35, .85); even(nw).forEach((f, i) => i === dr ? add(0, f, 0, { kind: 'door' }) : add(0, f, vv, { kw: .62, kh })); even(nw).forEach(f => add(2, f, vv, { kw: .62, kh })); for (const s of [1, 3]) { add(s, .5, H * .98, { kw: .5, kh: .42 }); if (h.kind === 'hall') for (const f of [.28, .72]) add(s, f, vv, { kw: .55, kh }); } }
  return O;
}

/** +1 when the front of a wall a->b is on its left-hand side: away from the castle's middle, else toward the viewer. */
export function frontOf(A, B, c, eye) {
  const L = Math.hypot(B.x - A.x, B.z - A.z) || 1, nx = -(B.z - A.z) / L, nz = (B.x - A.x) / L, o = nx * ((A.x + B.x) / 2 - c[0]) + nz * ((A.z + B.z) / 2 - c[1]); if (Math.abs(o) > .9) return o < 0 ? -1 : 1;
  const e = eye ? nx * eye[0] + nz * eye[1] : Math.abs(nz) > .01 ? nz : nx; return e < 0 ? -1 : 1;
}
/** Signed distance from a point to a building's footprint. */
export const hallD = (f, x, z) => { const dx = x - f.x, dz = z - f.z, a = Math.abs(dx * f.c - dz * f.s) - f.W / 2, b = Math.abs(dx * f.s + dz * f.c) - f.D / 2; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0); };

/** Resolved geometry for one state under one style's proportions. */
export class Plan {
  constructor(state, metrics, landCfg) {
    state = tidy(state); this.m = metrics; this.s = state; this.T = new Map(state.towers.map(t => [t.id, t])); this.W = new Map(); this.H = new Map(); this.O = new Map(state.openings.map(o => [o.id, o])); this.B = new Map(); this.X = new Map();
    const n = state.towers.length + state.halls.length || 1; this.c = [[...state.towers, ...state.halls].reduce((a, t) => a + t.x, 0) / n, [...state.towers, ...state.halls].reduce((a, t) => a + t.z, 0) / n];
    for (const w of state.walls) { const f = this.wallFrame(w); if (f) this.W.set(w.id, f); } for (const h of state.halls) this.H.set(h.id, this.hallFrame(h));
    const lifts = []; for (const t of state.towers) if (t.y > 0) lifts.push({ e: t.y, d: (x, z) => Math.hypot(x - t.x, z - t.z) - this.tr(t) * 1.12 }); for (const h of this.H.values()) if (h.y > 0) lifts.push({ e: h.y, d: (x, z) => hallD(h, x, z) - .1 }); for (const w of this.W.values()) { const e = Math.min(w.e0, w.e1); if (e > 0) lifts.push({ e, d: (x, z) => segD(x, z, [w.A.x, w.A.z], [w.B.x, w.B.z]) - w.t / 2 - .1 }); for (const [a, b] of w.flat) { const g = Math.round(w.e((a + b) / 2) * 100) / 100, p = w.at(a, 0, 0), q = w.at(b, 0, 0); if (g > e + .05) lifts.push({ e: g, d: (x, z) => segD(x, z, [p[0], p[2]], [q[0], q[2]]) - w.t / 2 - .2 }); } }
    this.land = makeLand(state, landCfg, t => this.tr(t), { halls: [...this.H.values()], hallD, lifts });
    // proportions differ between styles, so openings are kept inside whatever wall or tower they now sit in
    this.s = { ...state, openings: state.openings.map(o => { if (o.kind === 'gate' || o.kind === 'door') return o; const v = Math.min(o.v, Math.max(.2, this.headroom(o) - this.size(o).h)); return v === o.v ? o : { ...o, v }; }) }; this.O = new Map(this.s.openings.map(o => [o.id, o]));
    for (const b of state.bridges) { const q = this.span(b); if (!q) continue; this.B.set(b.id, q); this.land.paths.push([[q.p0[0] - q.dx * 2.4, q.p0[2] - q.dz * 2.4], [q.p0[0] + q.dx, q.p0[2] + q.dz], q.w / 2], [[q.p1[0] - q.dx, q.p1[2] - q.dz], [q.p1[0] + q.dx * .5, q.p1[2] + q.dz * .5], q.w / 2]); if (!q.docks) this.land.addIslet(q.p1[0], q.p1[2], q.dx, q.dz, q.w, q.e1); }
    for (const b of state.braces) { const q = this.brace(b); if (q) this.X.set(b.id, q); }
  }
  tr(t) { return this.m.towerR * (.55 + .45 * t.k) * (t.w || 1); }
  th(t) { return this.m.towerH * t.k * (t.h || 1); }
  /** Roof scale: follows the tower's girth, with a little of its height. */
  tk(t) { return t.k * (t.w || 1) ** .75 * (t.h || 1) ** .25; }
  wallFrame(w) {
    let A = this.T.get(w.a), B = this.T.get(w.b); if (!A || !B) return null;
    const L = Math.hypot(B.x - A.x, B.z - A.z) || 1; let ux = (B.x - A.x) / L, uz = (B.z - A.z) / L, nx = -uz, nz = ux, flip = false;
    // a wall remembers which face is its front, so later towers never flip a gate
    const f = w.f ?? frontOf(A, B, this.c); if (f < 0) { [A, B] = [B, A]; ux = -ux; uz = -uz; nx = -nx; nz = -nz; flip = true; }
    const r0 = this.tr(A), r1 = this.tr(B), low = Math.min(this.th(A), this.th(B)), h = Math.min(this.m.wallH * Math.min(1, .35 + .65 * Math.min(A.k, B.k)) * (w.h || 1), Math.max(1.4, low - .5)), t = this.m.wallT * (w.w || 1), e0 = A.y || 0, e1 = B.y || 0;
    // the climb between towers of different elevation: level through gates, even everywhere else
    const flat = e0 === e1 ? [] : this.s.openings.filter(o => o.host === w.id && o.kind === 'gate').map(o => { const u = (flip ? 1 - o.s : o.s) * L, q = this.m.gateW * (o.kw || 1) / 2 + .15; return [Math.max(r0, u - q), Math.min(L - r1, u + q)]; }).sort((a, b) => a[0] - b[0]), run = x => { let q = clamp(x, r0, L - r1) - r0; for (const [a, b] of flat) q -= clamp(x - a, 0, b - a); return q; }, tot = run(L - r1) || 1;
    const e = e0 === e1 ? () => e0 : u => e0 + (e1 - e0) * run(u) / tot;
    return { id: w.id, A, B, L, ux, uz, nx, nz, flip, r0, r1, u0: r0, u1: L - r1, h, t, e0, e1, e, flat, ox: A.x, oz: A.z,
      at: (u, v, d) => [A.x + ux * u + nx * d, v + e(u), A.z + uz * u + nz * d], u: s => (flip ? 1 - s : s) * L, sOf: u => flip ? 1 - u / L : u / L, rot: Math.atan2(nx, nz) };
  }
  /** Building frame. Sides run counter-clockwise from the front; a point on side i is s = i + fraction. */
  hallFrame(h) {
    const K = HALLS[h.kind] || HALLS.hall, W = K.w * (h.w || 1), D = K.d * (h.d || 1), H = K.h * (h.h || 1), r = h.r || 0, c = Math.cos(r), s = Math.sin(r), y = h.y || 0, host = h.on && this.W.get(h.on), lean = !!host && K.rise > 0 && H + 1.1 < host.h, rise = lean ? Math.min(D * .62, K.rise) : K.rise * mix(1, (D / K.d), .8);
    const sides = [[0, D / 2, 0, 1, 1, 0, W], [W / 2, 0, 1, 0, 0, -1, D], [0, -D / 2, 0, -1, -1, 0, W], [-W / 2, 0, -1, 0, 0, 1, D]], wp = (a, b) => [h.x + a * c + b * s, h.z - a * s + b * c];
    return { id: h.id, kind: h.kind, x: h.x, z: h.z, r, c, s, y, W, D, H, lean, rise: K.rise ? rise : 0, k: K, h,
      side(i) { const q = sides[i & 3], o = wp(q[0], q[1]); return { o, nx: q[2] * c + q[3] * s, nz: -q[2] * s + q[3] * c, ux: q[4] * c + q[5] * s, uz: -q[4] * s + q[5] * c, L: q[6], rot: r + (i & 3) * PI / 2 }; },
      /** Height of the masonry at fraction f of side i. */
      top(i, f) { i &= 3; if (!K.rise) return H; if (lean) return i === 0 ? H : i === 2 ? H + rise : H + rise * (i === 1 ? f : 1 - f); return i % 2 ? H + rise * (1 - Math.abs(f * 2 - 1)) : H; } };
  }
  /** Size of an opening on its host. */
  size(o) {
    const m = this.m, H = this.H?.has(o.host) || o.host?.[0] === 'h', b = o.kind === 'gate' ? m.gate : o.kind === 'door' ? m.door || { w: Math.min(1.02, m.gate.w * .74), h: Math.min(1.75, m.gate.h * .84), shape: m.gate.shape } : this.T.has(o.host) ? m.slit : m.win, k = o.k || 1, a = (o.kw || 1) * k, c = (o.kh || 1) * k; if (a === 1 && c === 1 && !o.sh && !H) return b;
    const w = b.w * a, h = b.h * c; return { ...b, w, h: o.sh === 'circle' ? w : h, shape: o.sh || b.shape };
  }
  /** Highest point an opening's head may reach on its host. */
  headroom(o) { const m = this.m, w = this.W.get(o.host), t = this.T.get(o.host), h = this.H.get(o.host); if (w) return w.h - (m.parapet ?? .75); if (t) return this.th(t) - (m.towerTop ?? 1.6); if (h) { const i = Math.floor(o.s), f = o.s - i, q = this.size(o).w / 2 / h.side(i).L; return Math.min(h.top(i, clamp(f - q)), h.top(i, clamp(f + q))) - (h.k.rise ? .3 : .75); } return 99; }
  openingsOn(id) { return this.s.openings.filter(o => o.host === id); }
  /** World frame of an opening: position of sill centre on the outer face, outward normal. */
  openingAt(o) {
    const w = this.W.get(o.host); if (w) { const u = w.u(o.s), p = w.at(u, o.v, w.t / 2); return { p, nx: w.nx, nz: w.nz, rot: w.rot, u, wall: w }; }
    const h = this.H.get(o.host); if (h) { const i = Math.floor(o.s), q = h.side(i), a = (o.s - i - .5) * q.L; return { p: [q.o[0] + q.ux * a, h.y + o.v, q.o[1] + q.uz * a], nx: q.nx, nz: q.nz, rot: q.rot, hall: h, u: (o.s - i) * q.L, side: i }; }
    const t = this.T.get(o.host); if (!t) return null; const a = o.s * TAU, r = this.tr(t); return { p: [t.x + Math.sin(a) * r, o.v + (t.y || 0), t.z + Math.cos(a) * r], nx: Math.sin(a), nz: Math.cos(a), rot: a, tower: t, r };
  }
  bridge(b) { return this.B.get(b.id) || null; }
  /** A bridge leaves the gate, and either docks on another island or ends on its own landing rock. */
  span(b) {
    const g = this.O.get(b.gate), o = g && this.openingAt(g); if (!o) return null;
    const a = o.rot + (b.back ? PI : 0) + (b.ang || 0), dx = Math.sin(a), dz = Math.cos(a), gT = this.gateT(o.wall) / 2 - .06, out = (b.back ? -gT - o.wall.t / 2 : gT - o.wall.t / 2), p0 = [o.p[0] + o.nx * out, o.p[1], o.p[2] + o.nz * out]; let L = clamp(b.len ?? this.m.bridgeL ?? 10, 4.4, 16), wet = false, docks = false;
    for (let d = .6; d < 15; d += .2) { const q = this.land.dMain(p0[0] + dx * d, p0[2] + dz * d); if (q > .5) wet = true; else if (wet && q < -.5) { L = d + .2; docks = true; break; } }
    const e0 = o.p[1], p1 = [p0[0] + dx * L, e0, p0[2] + dz * L]; let e1 = e0; if (docks) { e1 = Math.max(this.land.lift(p1[0] + dx * .4, p1[2] + dz * .4), 0); if (Math.abs(e1 - e0) > L * .4) e1 = e0; } p1[1] = e1;
    return { id: b.id, p0, p1, dx, dz, L, docks, e0, e1, ang: b.ang || 0, rot: a, gate: o, w: this.m.bridgeW * (b.w || 1), seed: +b.id.slice(1) || 1 };
  }
  gateT(w) { return Math.max(this.m.gateT ?? 1.6, w ? w.t + (this.m.gateT ?? 1.6) - this.m.wallT : 0); }
  /** Where a buttress meets its host: foot of the face, outward normal, and how high it may push. */
  anchor(b) {
    const w = this.W.get(b.host), t = this.T.get(b.host), h = this.H.get(b.host);
    if (w) { const u = w.u(b.s), sd = b.side || 1, p = w.at(u, 0, sd * w.t / 2); return { p, nx: w.nx * sd, nz: w.nz * sd, top: w.h - .25, u }; }
    if (h) { const i = Math.floor(b.s), q = h.side(i), a = (b.s - i - .5) * q.L; return { p: [q.o[0] + q.ux * a, h.y, q.o[1] + q.uz * a], nx: q.nx, nz: q.nz, top: Math.max(1, h.top(i, b.s - i) - .12), u: (b.s - i) * q.L }; }
    if (t) { const a = b.s * TAU, r = this.tr(t) * .97; return { p: [t.x + Math.sin(a) * r, t.y || 0, t.z + Math.cos(a) * r], nx: Math.sin(a), nz: Math.cos(a), top: this.th(t) - (this.m.towerTop ?? 1) - .1, tower: t }; } return null;
  }
  /** Height of whatever stands at a point, for arches that land on other masonry. */
  solidAt(x, z, skip) {
    for (const t of this.s.towers) if (t.id !== skip && Math.hypot(x - t.x, z - t.z) < this.tr(t)) return { id: t.id, top: (t.y || 0) + this.th(t) - (this.m.towerTop ?? 1), name: 'tower' };
    for (const h of this.H.values()) if (h.id !== skip && hallD(h, x, z) < 0) return { id: h.id, top: h.y + h.H - .1, name: h.k.name.toLowerCase() };
    for (const w of this.W.values()) if (w.id !== skip && segD(x, z, [w.A.x, w.A.z], [w.B.x, w.B.z]) < w.t / 2) return { id: w.id, top: w.e((x - w.ox) * w.ux + (z - w.oz) * w.uz) + w.h - .25, name: 'wall' }; return null;
  }
  brace(b) {
    const a = this.anchor(b), K = BRACES[b.kind] || BRACES.flying; if (!a) return null; let L = K.fly ? clamp(b.len ?? K.reach, 1.5, 8) : K.reach * (b.w || 1), link = null; const y0 = a.p[1], w = .52 * (b.w || 1);
    if (K.fly) for (let d = 1; d < L + 1.1; d += .1) { const q = this.solidAt(a.p[0] + a.nx * d, a.p[2] + a.nz * d, b.host); if (q) { if (d < 1.2) break; link = q; L = d + .12; break; } }
    let yT = y0 + Math.min(a.top, (a.tower ? a.top * .86 : a.top) * (b.h || 1)); const p1 = [a.p[0] + a.nx * L, 0, a.p[2] + a.nz * L]; let yE = 0; if (link) { yE = Math.min(yT, link.top); if (yE < y0 + 1.3) link = null; }
    const d = this.land.d(p1[0], p1[2]), wet = !link && d > -.3, base = link ? y0 : wet ? this.land.water - .7 : this.land.lift(p1[0], p1[2]); p1[1] = base;
    return { id: b.id, kind: b.kind, K, p0: a.p, p1, nx: a.nx, nz: a.nz, rot: Math.atan2(a.nx, a.nz), L, w, y0, yT: yT - y0, yE: yE - y0, base: base - y0, wet, link, host: b.host, seed: +b.id.slice(1) || 1 };
  }
}

// ---- picking ---------------------------------------------------------------------------------------------
/** Ray against an upright box in its own frame. */
function boxHit(o, d, f, hx, hz, y0, y1) {
  const L = (v, w) => { const x = v.x - w * f.x, z = v.z - w * f.z; return [x * f.c - z * f.s, v.y, x * f.s + z * f.c]; }, O = L(o, 1), D = L(d, 0), lo = [-hx, y0, -hz], hi = [hx, y1, hz]; let a = 0, b = 1e9, ax = -1, sg = 0;
  for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-7) { if (O[i] < lo[i] || O[i] > hi[i]) return null; continue; } let p = (lo[i] - O[i]) / D[i], q = (hi[i] - O[i]) / D[i], s = -1; if (p > q) { [p, q] = [q, p]; s = 1; } if (p > a) { a = p; ax = i; sg = s; } b = Math.min(b, q); } if (a >= b || ax < 0) return null; return { t: a, ax, sg, q: [0, 1, 2].map(i => O[i] + D[i] * a) };
}
export function pick(plan, o, d) {
  let best = { t: 1e9, type: 'none' }; const at = k => [o.x + d.x * k, o.y + d.y * k, o.z + d.z * k];
  for (const t of plan.s.towers) { // capped cylinder
    const e = t.y || 0, r = plan.tr(t) * 1.06, h = e + plan.th(t) + plan.m.roofH * .7 * plan.tk(t), ox = o.x - t.x, oz = o.z - t.z, a = d.x * d.x + d.z * d.z, b = ox * d.x + oz * d.z, c = ox * ox + oz * oz - r * r, q = b * b - a * c;
    if (q < 0 || a < 1e-8) continue; const k = (-b - Math.sqrt(q)) / a, p = at(k), y = p[1]; if (k > 0 && y > -.3 && y < h && k < best.t) best = { t: k, type: 'tower', id: t.id, s: Math.atan2(p[0] - t.x, p[2] - t.z) / TAU, v: y - e, p };
  }
  for (const w of plan.W.values()) for (const side of [1, -1]) {
    const dn = d.x * w.nx + d.z * w.nz; if (Math.abs(dn) < 1e-5 || dn * side > 0) continue;
    const k = -(((o.x - w.ox) * w.nx + (o.z - w.oz) * w.nz) - side * w.t / 2) / dn, p = at(k), u = (p[0] - w.ox) * w.ux + (p[2] - w.oz) * w.uz, v = p[1] - w.e(u);
    if (k > 0 && k < best.t && u > w.r0 * .7 && u < w.L - w.r1 * .7 && p[1] > -.3 && v < w.h + .7) best = { t: k, type: 'wall', id: w.id, u, v, p, side };
  }
  for (const h of plan.H.values()) {
    const b = boxHit(o, d, h, h.W / 2, h.D / 2, -.3, h.y + h.H + h.rise * .55); if (!b || b.t >= best.t) continue; let i = b.ax === 0 ? (b.sg > 0 ? 1 : 3) : b.ax === 2 ? (b.sg > 0 ? 0 : 2) : b.q[2] > 0 ? 0 : 2; const [x, y, z] = b.q, f = i === 0 ? x / h.W : i === 1 ? -z / h.D : i === 2 ? -x / h.W : z / h.D;
    best = { t: b.t, type: 'hall', id: h.id, side: i, s: i + clamp(f + .5, .001, .999), v: y - h.y, p: at(b.t), roof: b.ax === 1 || y - h.y > h.top(i, clamp(f + .5)) };
  }
  for (const b of plan.X.values()) {
    const c = Math.cos(b.rot), s = Math.sin(b.rot), f = { x: b.p0[0], z: b.p0[2], c, s }, mid = { x: b.p0[0] + b.nx * b.L, z: b.p0[2] + b.nz * b.L, c, s }; let q = null;
    if (!b.link) q = boxHit(o, d, mid, b.w * .62, .5, b.y0 + b.base, b.y0 + b.yT * .92);
    if (b.K.fly && !(q && q.t < best.t)) { const dn = d.x * c - d.z * s; if (Math.abs(dn) > .02) { const k = -((o.x - f.x) * c - (o.z - f.z) * s) / dn, p = at(k), z = (p[0] - f.x) * b.nx + (p[2] - f.z) * b.nz, y = p[1] - b.y0, tp = mix(b.yT, b.link ? b.yE : b.yT * .66, z / b.L); if (k > 0 && z > 0 && z < b.L && y < tp + .15 && y > tp - .6 - z / b.L * b.yT * .45) q = { t: k }; } }
    if (q && q.t < best.t) best = { t: q.t, type: 'brace', id: b.id, p: at(q.t) };
  }
  if (d.y < -.01) { // the terraces first, then the turf
    const down = y => at((y - o.y) / d.y); let g = null; for (const L of plan.land.terraces()) { const p = down(L.e), t = (L.e - o.y) / d.y; if (L.d(p[0], p[2]) < 0 && t < best.t && (!g || t < g.t)) g = { t, p, e: L.e }; } const k = -o.y / d.y; if (!g) g = { t: k, p: at(k), e: 0 }; const flat = g.p;
    if (g.t < best.t) best = { t: g.t, type: 'ground', p: g.p, e: g.e };
    for (const B of plan.B.values()) { const t = (mix(B.e0, B.e1, .5) - o.y) / d.y, p = at(t), rx = p[0] - B.p0[0], rz = p[2] - B.p0[2], al = rx * B.dx + rz * B.dz, ac = rx * B.dz - rz * B.dx; if (t <= best.t + .2 && al > .2 && al < B.L && Math.abs(ac) < B.w * .6) best = { t, type: 'bridge', id: B.id, p }; }
    best.ground = flat; best.e ??= g.e; // plan position under the cursor even when masonry is in front
  }
  return best;
}

export function remove(S, id) {
  const n = clone(tidy(S)); n.towers = n.towers.filter(t => t.id !== id); n.halls = n.halls.filter(h => h.id !== id); const T = new Set(n.towers.map(t => t.id)); n.walls = n.walls.filter(w => w.id !== id && T.has(w.a) && T.has(w.b));
  const H = new Set([...T, ...n.walls.map(w => w.id), ...n.halls.map(h => h.id)]); n.openings = n.openings.filter(o => o.id !== id && H.has(o.host)); n.braces = n.braces.filter(b => b.id !== id && H.has(b.host)); const O = new Set(n.openings.map(o => o.id)); n.bridges = n.bridges.filter(b => b.id !== id && O.has(b.gate)); return n;
}
export const KEYS = ['towers', 'walls', 'openings', 'bridges', 'halls', 'braces'];
export const find = (S, id) => { for (const k of KEYS) { const o = S[k]?.find(x => x.id === id); if (o) return { o, list: k }; } return null; };
