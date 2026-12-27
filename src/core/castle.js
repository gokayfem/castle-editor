// The castle as data, and the plan that resolves it into geometry frames under one style's proportions.
// Every part carries optional multipliers (w, h, d) and an elevation y; the rock rises to carry whatever is lifted.
import { clamp, mix, TAU, PI } from './rng.js';
import { makeLand, segD } from './land.js';
import { footprint, hallD } from './foot.js';
import { clone, frontOf } from './fitkit.js';
import { KEYS } from '../parts/index.js';
import { HALLS, sizeOf, furnish } from '../parts/buildings.js';
import { BRACES } from '../parts/brace.js';
import { EXTRAS } from '../parts/extra.js';
import { groundFrame, trail } from '../parts/ground.js';
export { HALLS, BRACES, EXTRAS, KEYS, clone, frontOf, furnish, hallD };

export const EMPTY = () => Object.fromEntries(KEYS.map(k => [k, []]));
export const tidy = s => ({ ...EMPTY(), ...s });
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

/** Every kind of building, extension and land at once: a small harbour town around the gatehouse. */
export function harbour() {
  const s = starter(); let n = 30; s.openings = s.openings.filter(o => o.id !== 'n1'); s.grounds.push({ id: 'l20', kind: 'hill', x: 10.5, z: -8.5, w: 1.1, d: 1.1 });
  for (const h of [{ id: 'h21', kind: 'manor', x: -1.4, z: -8, r: 0 }, { id: 'h22', kind: 'mill', x: 10.5, z: -8.5, r: -PI / 4, y: 1.5 }, { id: 'h23', kind: 'belfry', x: -9.4, z: -8, r: 0 }, { id: 'h24', kind: 'rotunda', x: 9.2, z: 6.6, r: -PI / 4 }]) { s.halls.push(h); for (const o of furnish(h)) s.openings.push({ ...o, id: 'n' + n++ }); }
  const door = (by, host, o) => s.openings.push({ id: 'n' + n++, kind: 'window', host, s: 0, v: 2, aw: .82, ah: 1.62, by, ...o });
  s.extras.push({ id: 'e25', kind: 'stairs', host: 'w1', side: 1, s: .1307, dir: 1, t: .2, hh: 2.2 }, { id: 'e26', kind: 'balcony', host: 't1', s: -.09, v: 2.84 }, { id: 'e27', kind: 'stairs', host: 't2', s: -.14, dir: 1, hh: 2.4 }, { id: 'e28', kind: 'dock', x: -9.475, z: .21, r: -1.167, len: 3.5 }); door('e25', 'w1'); door('e27', 't2');
  s.grounds.push({ id: 'l29', kind: 'path', from: s.openings.find(o => o.host === 'h21' && o.kind === 'door').id, x: -1, z: -5.25 }); return s;
}

/** Resolved geometry for one state under one style's proportions. */
export class Plan {
  constructor(state, metrics, landCfg) {
    state = tidy(state); this.m = metrics; this.s = state; this.T = new Map(state.towers.map(t => [t.id, t])); this.W = new Map(); this.H = new Map(); this.O = new Map(state.openings.map(o => [o.id, o])); this.B = new Map(); this.X = new Map(); this.E = new Map(); this.G = new Map();
    const n = state.towers.length + state.halls.length || 1; this.c = [[...state.towers, ...state.halls].reduce((a, t) => a + t.x, 0) / n, [...state.towers, ...state.halls].reduce((a, t) => a + t.z, 0) / n];
    for (const w of state.walls) { const f = this.wallFrame(w); if (f) this.W.set(w.id, f); } for (const h of state.halls) this.H.set(h.id, this.hallFrame(h));
    // Each elevated footprint supplies a conservative lower bound for its
    // distance. A terrace can skip distant shapes without changing blend order.
    const lifts = [];
    for (const t of state.towers) if (t.y > 0) {
      const radius = this.tr(t) * 1.12;
      lifts.push({ e: t.y, x: t.x, z: t.z, radius, d: (x, z) => Math.hypot(x - t.x, z - t.z) - radius });
    }
    for (const h of this.H.values()) if (h.y > 0) {
      lifts.push({ e: h.y, x: h.x, z: h.z, radius: Math.hypot(h.W, h.D) / 2 + .1, d: (x, z) => hallD(h, x, z) - .1 });
    }
    const segment = (e, a, b, half, margin) => lifts.push({
      e, x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2,
      radius: Math.hypot(a[0] - b[0], a[1] - b[1]) / 2 + half + margin,
      d: (x, z) => segD(x, z, a, b) - half - margin
    });
    for (const w of this.W.values()) {
      const e = Math.min(w.e0, w.e1);
      if (e > 0) segment(e, [w.A.x, w.A.z], [w.B.x, w.B.z], w.t / 2, .1);
      for (const [a, b] of w.flat) {
        const g = Math.round(w.e((a + b) / 2) * 100) / 100;
        if (g > e + .05) {
          const p = w.at(a, 0, 0), q = w.at(b, 0, 0);
          segment(g, [p[0], p[2]], [q[0], q[2]], w.t / 2, .2);
        }
      }
    }
    for (const o of state.grounds) {
      const q = groundFrame(o);
      if (!q) continue;
      this.G.set(o.id, q);
      if (q.e > 0) lifts.push({ e: q.e, x: q.x, z: q.z, radius: Math.max(q.a, q.b),
        slope: Math.min(q.a, q.b) / Math.max(q.a, q.b), d: (x, z) => q.d(x, z) + .72 });
    }
    this.land = makeLand(state, landCfg, t => this.tr(t), { halls: [...this.H.values()], hallD, lifts, pieces: [...this.G.values()] });
    for (const o of state.extras) if (o.kind !== 'dock') { const q = EXTRAS[o.kind]?.frame(this, o); if (q) this.E.set(o.id, q); }
    // proportions differ between styles, so openings are kept inside whatever wall or tower they now sit in
    this.s = { ...state, openings: state.openings.map(o => { if (o.by) { const d = this.E.get(o.by)?.door; return d ? { ...o, ...d } : o; } if (o.kind === 'gate' || o.kind === 'door') return o; const v = Math.min(o.v, Math.max(.2, this.headroom(o) - this.size(o).h)); return v === o.v ? o : { ...o, v }; }) }; this.O = new Map(this.s.openings.map(o => [o.id, o]));
    for (const b of state.bridges) { const q = this.span(b); if (!q) continue; this.B.set(b.id, q); this.land.paths.push([[q.p0[0] - q.dx * 2.4, q.p0[2] - q.dz * 2.4], [q.p0[0] + q.dx, q.p0[2] + q.dz], q.w / 2], [[q.p1[0] - q.dx, q.p1[2] - q.dz], [q.p1[0] + q.dx * .5, q.p1[2] + q.dz * .5], q.w / 2]); if (!q.docks) this.land.addIslet(q.p1[0], q.p1[2], q.dx, q.dz, q.w, q.e1); }
    for (const b of state.braces) { const q = this.brace(b); if (q) this.X.set(b.id, q); }
    for (const o of state.extras) if (o.kind === 'dock') { const q = EXTRAS.dock.frame(this, o); if (q) { this.E.set(o.id, q); this.land.paths.push([[q.start.x, q.start.z], [q.x + q.dx * .6, q.z + q.dz * .6], q.w / 2]); } }
    for (const o of state.grounds) if (o.kind === 'path') { const q = trail(this, o); if (q) { this.G.set(o.id, q); for (let i = 0; i < q.pts.length - 1; i++) this.land.paths.push([q.pts[i], q.pts[i + 1], q.w / 2]); } }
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
  /** Building frame, see foot.js. A point on wall i is s = i + fraction. */
  hallFrame(h) { const { k, W, D, H } = sizeOf(h), host = h.on && this.W.get(h.on), lean = !!host && k.rise > 0 && !k.foot && H + 1.1 < host.h, rise = !k.rise ? 0 : lean ? Math.min(D * .62, k.rise) : k.rise * mix(1, D / k.d, .8); return footprint(h, k, { x: h.x, z: h.z, r: h.r || 0, W, D, H, y: h.y || 0, lean, rise, crown: (k.crown || 0) * mix(1, W / k.w, .6) }); }
  /** Size of an opening on its host. */
  size(o) {
    const m = this.m, H = this.H?.has(o.host) || o.host?.[0] === 'h', b = o.kind === 'gate' ? m.gate : o.kind === 'door' ? m.door || { w: Math.min(1.02, m.gate.w * .74), h: Math.min(1.75, m.gate.h * .84), shape: m.gate.shape } : this.T.has(o.host) ? m.slit : m.win, k = o.k || 1, a = (o.kw || 1) * k, c = (o.kh || 1) * k; if (o.aw) return { ...b, w: o.aw * a, h: o.ah * c }; if (a === 1 && c === 1 && !o.sh && !H) return b;
    const w = b.w * a, h = b.h * c; return { ...b, w, h: o.sh === 'circle' ? w : h, shape: o.sh || b.shape };
  }
  /** Highest point an opening's head may reach on its host. */
  headroom(o) { const m = this.m, w = this.W.get(o.host), t = this.T.get(o.host), h = this.H.get(o.host); if (w) return w.h - (m.parapet ?? .75); if (t) return this.th(t) - (m.towerTop ?? 1.6); if (h) { const i = Math.floor(o.s), f = o.s - i, q = this.size(o).w / 2 / h.side(i).L; return Math.min(h.top(i, clamp(f - q)), h.top(i, clamp(f + q))) - (h.k.rise ? .3 : .75); } return 99; }
  openingsOn(id) { return this.s.openings.filter(o => o.host === id); }
  /** World frame of an opening: position of sill centre on the outer face, outward normal. */
  openingAt(o) {
    const w = this.W.get(o.host); if (w) { const u = w.u(o.s), p = w.at(u, o.v, w.t / 2); return { p, nx: w.nx, nz: w.nz, rot: w.rot, u, wall: w }; }
    const h = this.H.get(o.host); if (h) { const q = h.at(o.s); return { p: [q.x, h.y + o.v, q.z], nx: q.nx, nz: q.nz, rot: q.rot, hall: h, u: q.u, side: q.i }; }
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
    if (h) { const q = h.at(b.s, h.R ? -.06 : 0); return { p: [q.x, h.y, q.z], nx: q.nx, nz: q.nz, top: Math.max(1, h.top(q.i, b.s - q.i) - .12), u: q.u }; }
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
    return { id: b.id, kind: b.kind, K, p0: a.p, p1, nx: a.nx, nz: a.nz, rot: Math.atan2(a.nx, a.nz), L, w, y0, yT: yT - y0, yE: yE - y0, base: base - y0, wet, link, host: b.host, s: b.s, side: b.side || 1, seed: +b.id.slice(1) || 1 };
  }
  /**
   * One face of masonry, unrolled: x runs along it to the right as you look at it, round hosts go all the way around.
   * i: 1 or -1 for the two faces of a wall, the wall number for a building. ops: openings and joints as boxes on the face.
   */
  face(host, i = 1) {
    const m = this.m, w = this.W.get(host), h = this.H.get(host), t = this.T.get(host), box = (o, c) => { const z = this.size(o), p = (o.kind === 'gate' ? Math.max(z.w, m.gateW * (o.kw || 1)) : z.w) / 2; return { o, kind: o.kind, x0: c - p, x1: c + p, v0: o.kind === 'window' ? o.v : 0, v1: (o.v || 0) + z.h + (o.kind === 'gate' ? .4 : 0) }; }, round = L => A => { A.ops = A.ops.flatMap(o => [-1, 0, 1].map(k => ({ ...o, x0: o.x0 + k * L, x1: o.x1 + k * L }))); return A; };
    if (w) { const sd = i < 0 ? -1 : 1, X = u => sd > 0 ? u : w.L - u; return { host, type: 'wall', name: 'wall', i: sd, len: w.L, lo: (sd > 0 ? w.r0 : w.r1) + .05, hi: w.L - (sd > 0 ? w.r1 : w.r0) - .05, top: w.h, y: Math.min(w.e0, w.e1), room: () => w.h - (m.parapet ?? .75), X: s => X(w.u(s)), S: x => w.sOf(X(x)), at: (x, out = 0) => { const p = w.at(X(x), 0, sd * (w.t / 2 + out)); return { x: p[0], y: p[1], z: p[2], nx: w.nx * sd, nz: w.nz * sd, rot: w.rot + (sd < 0 ? PI : 0) }; }, ops: this.openingsOn(host).map(o => box(o, X(w.u(o.s)))) }; }
    if (h && !h.R) { i = Math.floor(i) % h.n; const q = h.side(i), L = q.L, top = x => h.top(i, clamp(x / L, .02, .98)); return { host, type: 'hall', name: h.k.name.toLowerCase(), i, len: L, lo: 0, hi: L, top: h.H, y: h.y, room: x => top(x) - (h.k.rise ? .3 : .75), X: s => (s - i) * L, S: x => i + clamp(x / L, .001, .999), at: (x, out = 0) => { const a = x - L / 2; return { x: q.o[0] + q.ux * a + q.nx * out, y: h.y, z: q.o[1] + q.uz * a + q.nz * out, nx: q.nx, nz: q.nz, rot: q.rot }; }, ops: this.openingsOn(host).filter(o => Math.floor(o.s) === i).map(o => box(o, (o.s - i) * L)) }; }
    if (h || t) {
      const R = h ? h.R : this.tr(t), L = TAU * R, c = h || t, r0 = h ? h.r - PI / 4 : 0, y = c.y || 0, top = h ? h.H : this.th(t), A = { host, type: h ? 'hall' : 'tower', name: h ? h.k.name.toLowerCase() : 'tower', i: 0, R, cx: c.x, cz: c.z, len: L, lo: -L, hi: 2 * L, top, y, room: () => top - (h ? .6 : m.towerTop ?? 1.6), X: s => h ? s / 4 * L : s * L, S: x => { const s = x / L; return h ? ((s % 1 + 1) % 1) * 4 % 4 : s - Math.round(s); }, at: (x, out = 0) => { const a = r0 + x / R, nx = Math.sin(a), nz = Math.cos(a); return { x: c.x + nx * (R + out), y, z: c.z + nz * (R + out), nx, nz, rot: a }; } };
      A.ops = this.openingsOn(host).map(o => box(o, A.X(o.s))); if (t) for (const f of this.W.values()) if (f.A.id === t.id || f.B.id === t.id) { const o = f.A.id === t.id ? f.B : f.A, a = Math.atan2(o.x - t.x, o.z - t.z) * R, q = Math.asin(Math.min(1, f.t / 2 / R)) * R + .1; A.ops.push({ solid: true, o: {}, x0: a - q, x1: a + q, v0: 0, v1: f.h + .6 }); } return round(L)(A);
    } return null;
  }
  /** The hand-made piece of land at a point: paths first, then the smallest. */
  groundAt(x, z) { let b = null; for (const q of this.G.values()) if (q.d(x, z) < (q.kind === 'path' ? .1 : 0)) { const a = q.kind === 'path' ? 0 : q.a * q.b; if (!b || a < b.a) b = { a, id: q.id }; } return b?.id || null; }
  /** Places people walk out of: gates (both ways), doors, the foot of stairs, the head of a dock, a bridge end on land. */
  doorways() {
    if (this._dw) return this._dw; const D = []; for (const o of this.s.openings) { if (o.kind !== 'gate' && o.kind !== 'door') continue; const a = this.openingAt(o); if (!a) continue; const out = o.kind === 'gate' ? this.gateT(a.wall) / 2 - a.wall.t / 2 + .1 : .35, add = (id, sg, k) => D.push({ id, x: a.p[0] + a.nx * k, z: a.p[2] + a.nz * k, nx: a.nx * sg, nz: a.nz * sg, name: o.kind }); const br = [...this.B.values()].filter(b => b.gate.id === o.id), front = br.some(b => Math.cos(b.rot - a.rot) > 0), back = br.some(b => Math.cos(b.rot - a.rot) < 0); if (!front) add(o.id, 1, out); if (o.kind === 'gate' && !back) add(o.id + 'b', -1, -a.wall.t - out); }
    for (const e of this.E.values()) if (e.kind === 'stairs' && !e.foot) D.push({ id: e.id, x: e.start.x, z: e.start.z, nx: -Math.cos(e.start.rot) * e.dir, nz: Math.sin(e.start.rot) * e.dir, name: 'stairs' }); else if (e.kind === 'dock') D.push({ id: e.id, x: e.start.x, z: e.start.z, nx: -e.dx, nz: -e.dz, name: 'dock' }); for (const b of this.B.values()) if (b.docks) D.push({ id: b.id, x: b.p1[0] + b.dx * .5, z: b.p1[2] + b.dz * .5, nx: b.dx, nz: b.dz, name: 'bridge' }); return this._dw = D;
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
    if (h.R) { const top = h.y + h.H + h.crown * .7, ox = o.x - h.x, oz = o.z - h.z, a = d.x * d.x + d.z * d.z, b = ox * d.x + oz * d.z, q = b * b - a * (ox * ox + oz * oz - h.R * h.R); if (q < 0 || a < 1e-8) continue; let k = (-b - Math.sqrt(q)) / a, p = at(k), roof = false; if (p[1] > top) { k = (top - o.y) / d.y; p = at(k); roof = true; if (Math.hypot(p[0] - h.x, p[2] - h.z) > h.R) continue; } if (k < 0 || p[1] < -.3 || k >= best.t) continue; const s = (((Math.atan2(p[0] - h.x, p[2] - h.z) - h.r) / TAU * 4 + .5) % 4 + 4) % 4, v = p[1] - h.y; best = { t: k, type: 'hall', id: h.id, side: Math.floor(s), s, v, p, roof: roof || v > h.H }; continue; }
    h.cells.forEach((c, j) => { const b = boxHit(o, d, c, c.W / 2, c.D / 2, -.3, h.y + h.H + c.rise * .55 + h.crown * .8); if (!b || b.t >= best.t) return; const i = b.ax === 0 ? (b.sg > 0 ? 1 : 3) : b.ax === 2 ? (b.sg > 0 ? 0 : 2) : b.q[2] > 0 ? 0 : 2, [x, y, z] = b.q, f = i === 0 ? x / c.W : i === 1 ? -z / c.D : i === 2 ? -x / c.W : z / c.D, s = h.wallOf(j, i, clamp(f + .5, .001, .999));
      best = { t: b.t, type: 'hall', id: h.id, side: Math.floor(s), s, v: y - h.y, p: at(b.t), roof: b.ax === 1 || y - h.y > c.top(i, clamp(f + .5)) }; });
  }
  for (const e of plan.E.values()) for (const f of e.boxes) { const b = boxHit(o, d, f, f.hx, f.hz, f.y0, f.y1); if (b && b.t < best.t) best = { t: b.t, type: 'extra', id: e.id, p: at(b.t) }; }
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
    best.ground = flat; best.e ??= g.e; best.under = plan.groundAt(flat[0], flat[2]); // plan position under the cursor even when masonry is in front
  }
  return best;
}

/** Take a part away, with everything that stands on it or belongs to it. */
export function remove(S, id) {
  const n = clone(tidy(S)); n.grounds = n.grounds.filter(g => g.id !== id); n.towers = n.towers.filter(t => t.id !== id); n.halls = n.halls.filter(h => h.id !== id); const T = new Set(n.towers.map(t => t.id)); n.walls = n.walls.filter(w => w.id !== id && T.has(w.a) && T.has(w.b));
  const H = new Set([...T, ...n.walls.map(w => w.id), ...n.halls.map(h => h.id)]); n.extras = n.extras.filter(e => e.id !== id && (!e.host || H.has(e.host))); const E = new Set(n.extras.map(e => e.id)); n.openings = n.openings.filter(o => o.id !== id && H.has(o.host) && (!o.by || E.has(o.by))); n.braces = n.braces.filter(b => b.id !== id && H.has(b.host)); const O = new Set(n.openings.map(o => o.id)); n.bridges = n.bridges.filter(b => b.id !== id && O.has(b.gate));
  const D = new Set([...O, ...[...O].map(o => o + 'b'), ...E, ...n.bridges.map(b => b.id)]); n.grounds = n.grounds.filter(g => g.kind !== 'path' || (D.has(g.from) && (!g.to || D.has(g.to)))); return n;
}
/** Takes out docks that no longer reach water and paths whose doorway is gone, after an edit. P: the plan of S. */
export function strand(S, P) { const lost = S.extras.filter(e => !P.E.get(e.id)), ways = S.grounds.filter(g => g.kind === 'path'); if (ways.length) { const D = new Set(P.doorways().map(d => d.id)); lost.push(...ways.filter(g => !D.has(g.from) || g.to && !D.has(g.to))); } return { S: lost.reduce((n, e) => remove(n, e.id), S), lost }; }
export const find = (S, id) => { for (const k of KEYS) { const o = S[k]?.find(x => x.id === id); if (o) return { o, list: k }; } return null; };
