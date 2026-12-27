import { C, S } from '../render/common.glsl.js';
import { defineStyle, DEFAULT } from '../kit/parts.js';
import { carve } from '../core/mesher.js';
import * as K from '../kit/lib.js';
import { LIB } from './_glsl.js';
import { SKYKIT, pantileCone } from './_e_lib.js';
import { cloudBank, PANO, IMPASTO, DABS, agave, sage, beam, ladder, ground, slab } from './_gb_lib.js';
const { M, TAU, PI, clamp, mix, rng, smooth, noise3, noise2, fbm2 } = K;
const ADOBE = M.A, RED = M.B, TEAL = M.C, RUG = M.D, CLAY = M.E, SLAB = M.F, ROPE = M.FIBER;

// ---- sandstone ---------------------------------------------------------------------------------------------------
const square = (a, n) => { const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return (c ** n + s ** n) ** (-1 / n); };
const TL = v => v ? .60 : .655, TN = .885;
/** Radius of a butte as a multiple of the tower's: four flat faces, split into big blocks, stepped twice on the way up. */
function butte(t, a, c) {
  const v = c.idx % 2, sd = (c.seed || 1) * 3.7 + v * 5, y = t * c.H, q = (a + PI / 4) / (PI / 2), F = ((Math.floor(q) % 4) + 4) % 4, x = (q - Math.floor(q)) * 2 - 1, X = Math.sin(a) * 1.35 + sd, Z = Math.cos(a) * 1.35, h = (i, j) => K.hash(i + F * 7, j + Math.round(sd * 3)), tl = TL(v);
  const lv = t + (noise3(X * 1.1, 7.3, Z * 1.1) - .5) * .05 + (h(1, 9) - .5) * .02, k = lv < tl ? 0 : lv < TN ? 1 : 2; let r = lv < tl ? mix(1.10, .86, clamp(lv / tl) ** .85) : lv < TN ? mix(.765, .70, (lv - tl) / (TN - tl)) : mix(.635, .59, (lv - TN) / (1 - TN));
  r = mix(r, .86, smooth(tl + .012, tl, lv) * (k === 1)); if (v) r *= 1 + .13 * smooth(1, .5, t);
  // blocks: each storey is two rows, each row split once
  const m = k === 0 ? .56 * tl : k === 1 ? mix(tl, TN, .5) : 2, row = k * 2 + (lv > m + (h(k, 3) - .5) * .06 + x * (h(k, 4) - .5) * .05 ? 1 : 0), b = (h(row, 11) - .5) * .9, side = x > b ? 1 : 0; r += (h(row * 2 + side, 21) - .5) * (k ? .06 : .075) * smooth(0, .1, t); r -= .035 * (1 - smooth(.02, .07, Math.abs(x - b)));
  r += (noise3(X * 1.0, y * .36, Z * 1.0) - .5) * .09 + (noise3(X * 2.6, y * 1.3, Z * 2.6) - .5) * .035; const cr = smooth(.80, 1, Math.abs(x)); r -= cr * .10 * Math.max(0, noise3(F * 9 + sd, y * 1.15, x > 0 ? 3 : 9) - .34);
  return r * mix(square(a, 7.5), square(a, 4.5), smooth(.3, 1, t));
}
/** Overhanging cap of broken strata: a pile of angular slabs, hollow on top. */
function capRock(g, R, y0, h, seed) {
  const Q = rng(seed * 97 + 5), sq = square, L = [[0, .17, .575], [.13, .13, .67], [.25, .17, .635], [.39, .10, .74], [.47, .22, .69], [.66, .10, .735], [.74, .17, .665]];
  for (const [i, [v, k, r]] of L.entries()) { const y = y0 + (v + k / 2) * h, off = [Q.range(-.05, .05) * R, Q.range(-.05, .05) * R]; g.set(M.TRIM, Q()); g.with({ p: [off[0], y, off[1]] }, q => slab(q, a => R * r * sq(a, 4), h * (k + .03), seed * 17 + i, { n: 11, tilt: .07 }));
    for (let j = 0; j < 4; j++) { const a = Q() * TAU, w = R * Q.range(.18, .34), rr = R * r * sq(a, 4) - w * .72; g.set(M.TRIM, Q()); g.with({ p: [Math.sin(a) * rr, y + Q.range(-.03, .03), Math.cos(a) * rr], r: [0, a, 0] }, q => slab(q, w, h * k * Q.range(.7, 1.25), seed * 23 + i * 5 + j, { n: 6, tilt: .1 })); } }
  const top = y0 + h * .92; g.set(M.TRIM, .8, .3); for (let j = 0; j < 9; j++) { const a = (j + Q() * .5) / 9 * TAU; if (j % 4 === 3) continue; const w = R * Q.range(.15, .23), rr = R * .60 * sq(a, 4) - w; g.set(M.TRIM, .6 + Q() * .4); g.with({ p: [Math.sin(a) * rr, top + Q.range(-.01, .06), Math.cos(a) * rr], r: [0, a, 0] }, q => slab(q, w, .2, seed * 41 + j, { n: 6, tilt: .12 })); }
}
/** Drops the faces nobody can see: triangles whose pattern depth stays under w. */
function hollow(g, i0, w) { const I = g.I, L = g.L.a, out = []; for (let i = i0; i < I.length; i += 3) { if (L[I[i] * 3 + 2] < w && L[I[i + 1] * 3 + 2] < w && L[I[i + 2] * 3 + 2] < w) continue; out.push(I[i], I[i + 1], I[i + 2]); } I.length = i0; for (const k of out) I.push(k); }
/** Flat broken ledge of slabs along a face. Frame: x along, z out. */
function ledge(g, w, d, R) { const n = Math.max(2, Math.round(w / .42)); for (let i = 0; i < n; i++) { g.set(SLAB, R()); const x = (i + .5) / n * w - w / 2; g.with({ p: [x, -.05 + R.range(-.02, .02), d / 2 - .15], r: [R.range(-.04, .04), R.range(-.12, .12), R.range(-.04, .04)] }, q => q.box(w / n * 1.05, .13, d * R.range(.85, 1.12) + .3, { r: .035, jit: .04, seed: i * 3 + w })); } }

// ---- adobe -------------------------------------------------------------------------------------------------------
function rrOutline(W, D, RC) {
  const Sd = [W, D, W, D].map(x => x - 2 * RC), A = RC * PI / 2, st = []; let u = 0; for (const s of Sd) { st.push(u); u += s + A; }
  const at = q => { q = (q % u + u) % u; let i = 3; while (i > 0 && st[i] > q) i--; const a = q - st[i], o = i % 2 ? D / 2 : W / 2, L = Sd[i], x = a <= L ? a - L / 2 : L / 2, f = clamp((a - L) / A) * PI / 2, z = i % 2 ? W / 2 : D / 2; return { i, x: x + Math.sin(f) * RC, z: z - RC + Math.cos(f) * RC, nx: Math.sin(f), nz: Math.cos(f) }; };
  return { len: u, u0: i => st[i] + Sd[i] / 2, map(q, w) { const p = at(q), x = p.x + p.nx * w, z = p.z + p.nz * w, c = [1, 0, -1, 0][p.i], s = [0, 1, 0, -1][p.i]; return [x * c + z * s, -x * s + z * c]; } };
}
/** Hand-plastered box, open at the top: a room with its roof terrace. ops: [side, x, v, w, h, shape]. Centre at the origin, base y0. */
function adobe(g, W, D, H, o = {}) {
  const O = rrOutline(W, D, o.rc ?? .13), sd = o.seed ?? 1, y0 = o.y0 ?? -.4, ops = (o.ops || []).map(q => ({ u: O.u0(q[0]) + q[1], v: q[2], w: q[3], h: q[4], shape: q[5] || 'rect', depth: q[6] ?? .16, round: .025 }));
  g.set(o.mat ?? ADOBE, clamp(H / 8)); carve(g, { u0: 0, u1: O.len, v0: y0, v1: H, w0: -(o.t ?? .24), w1: 0, wrap: true, step: .36, vstep: .3, fine: .075, round: .065, openings: ops, extra: (u, v, w, d) => Math.max(d, v - H + .09 * noise2(u * 1.3 + sd, 3.3) + (o.broken ? .3 * smooth(.62, .8, noise2(u * .8 + sd * 7, 9)) : 0)), map: (u, v, w) => { const k = (o.batter ?? .1) * (1 - clamp(v / H)) ** 1.4 + (noise3(u * .9 + sd, v * .9, 2) - .5) * .06, [x, z] = O.map(u, w + k * clamp((w + .24) / .24)); return [x, v, z]; }, loc: (u, v, w) => [u, v, w], aux: (u, v, w, d) => w < -.11 && v < H - .3 ? 1 : 0 });
  for (const q of o.ops || []) { const [x, z] = O.map(O.u0(q[0]) + q[1], -(q[6] ?? .16) + .03), door = q[5] !== 'round' && q[4] > .7; if (door) continue; g.set(M.GLASS, .35); g.with({ p: [x, q[2], z], r: [0, q[0] * PI / 2, 0] }, z => K.pane(z, { shape: q[5] || 'rect', w: q[3], h: q[4], z: 0 })); }
  if (o.floor) { g.set(M.PATH, .5); g.with({ p: [0, o.floor - .06, 0] }, q => q.box(W - .12, .14, D - .12, { r: .03, div: [5, 0, 4], jit: .015, loc: [sd * 3, 0, 0] })); }
}
/** Row of roof poles poking out of a wall. x along, z out. */
function vigas(g, w, y, z, o = {}) { const n = Math.max(2, Math.round(w / (o.gap ?? .34))), R = rng(o.seed ?? 3); for (let i = 0; i < n; i++) { const x = (i + .5) / n * w - w / 2 + R.range(-.02, .02); g.set(M.WOOD, R(), .1); g.tube([[x, y, z - .15], [x, y - .02, z + (o.len ?? .24) * R.range(.8, 1.15)]], .042, { seg: 6, sub: 1 }); } }
/** Woven rug. Frame: hangs from the origin down -y, faces +Z. loc = pattern coordinates. */
function rug(g, w, h, o = {}) {
  const b = o.bend ?? 0; g.set(RUG, o.tint ?? .3); g.surf((u, v) => { const x = (u - .5) * w, y = -v * h; return [x, y + (o.over && v < .12 ? 0 : 0), (o.over ? .07 * smooth(0, .1, v) : 0) + .018 * Math.sin(u * 9 + v * 3) + b * Math.sin(v * PI)]; }, 12, 8, { loc: (u, v) => [u, v, w / h] });
  g.set(RUG, o.tint ?? .3); g.surf((u, v) => [(.5 - u) * w, -v * h, .018 * Math.sin((1 - u) * 9 + v * 3) - .02 + b * Math.sin(v * PI)], 6, 4, { loc: (u, v) => [u, v, w / h] });
  const n = Math.round(w / .05), R = rng(5); for (let i = 0; i < n; i++) { const x = (i + .5) / n * w - w / 2; g.set(ROPE, .8, .1, 0); g.tube([[x, -h, 0], [x + R.range(-.01, .01), -h - .09, .01]], .011, { seg: 3, sub: 1, cap: false }); }
}
/** Plank door leaf or shutter, turquoise. Origin at the foot centre. */
function teal(g, w, h, o = {}) { const n = Math.max(2, Math.round(w / .11)); for (let i = 0; i < n; i++) { g.set(o.mat ?? TEAL, K.hash(i, 3, Math.round(w * 90))); K.slab(g, w / n * .96, h, .05, [(i + .5) / n * w - w / 2, h / 2, 0], { r: .012, div: [0, 1, 0], jit: .006, seed: i + w }); } for (const y of [.2, .8]) { g.set(o.mat ?? TEAL, .1); K.slab(g, w * .94, .05, .03, [0, h * y, .035], { r: .008 }); } }
const frame = (g, w, h, z = 0, m = TEAL) => { g.set(m, .15); for (const s of [-1, 1]) K.slab(g, .055, h + .04, .08, [s * (w / 2 + .01), h / 2, z], { r: .012 }); K.slab(g, w + .16, .07, .1, [0, h + .02, z], { r: .015 }); };
function pot(g, p, r, R, m = CLAY) { g.set(m, R()); g.with({ p }, q => q.lathe([[r * .6, 0], [r * .95, r * .55], [r * 1.0, r * .95], [r * .8, r * 1.4], [r * .88, r * 1.55], [r * .72, r * 1.52], [r * .6, r * 1.1]], { seg: 11, crease: 70 })); }
/** Post-and-pole porch with a thatched or woven top. Origin at the wall, floor level. */
function porch(g, w, d, h, o = {}) {
  const R = rng(o.seed ?? 4); for (const s of o.posts || [-1, 1]) beam(g, [s * (w / 2 - .06), 0, d - .06], [s * (w / 2 - .06), h, d - .06], .085, .085, { seed: s + 3 }); g.set(M.WOOD, .5); beam(g, [-w / 2 - .06, h, d - .06], [w / 2 + .06, h, d - .06], .08, .08, { seed: 8 }); const n = Math.round(w / .17); for (let i = 0; i <= n; i++) { const x = i / n * w - w / 2; g.set(M.WOOD, R()); g.tube([[x, h + .16, -.1], [x, h + .06, d + .12]], .028, { seg: 5, sub: 1 }); }
  if (o.rug) g.with({ p: [0, h + .30, -.02], r: [-PI / 2 + .36, 0, 0] }, q => rug(q, w * .98, d + .3, { tint: o.rug, bend: -.05 })); else { g.set(M.WOOD, .85); g.with({ p: [0, h + .16, d / 2], r: [.09, 0, 0] }, q => q.box(w + .1, .05, d + .2, { r: .015, jit: .02, div: [4, 0, 3], seed: 5 })); }
}
function balcony(g, w, d, o = {}) { // timber deck and rail on brackets. origin at the wall face, deck level
  const R = rng(o.seed ?? 6), n = Math.round(w / .2); for (let i = 0; i < n; i++) { g.set(M.WOOD, R()); K.slab(g, w / n * .95, .055, d, [(i + .5) / n * w - w / 2, 0, d / 2], { r: .012, seed: i }); } for (const s of [-1, 1]) { g.set(M.WOOD, .3); beam(g, [s * w * .42, -.07, -.1], [s * w * .42, -.07, d + .1], .08, .08); beam(g, [s * w * .42, -.45, 0], [s * w * .42, -.1, d * .8], .06, .06); }
  const h = .42, post = (x, z) => { g.set(M.WOOD, R()); K.slab(g, .07, h + .08, .07, [x, h / 2, z], { r: .012 }); }; for (let i = 0; i <= 3; i++) post((i / 3 - .5) * (w - .07), d - .04); for (const s of [-1, 1]) post(s * (w / 2 - .035), .05); g.set(M.WOOD, .6); beam(g, [-w / 2 - .06, h, d - .04], [w / 2 + .06, h, d - .04], .07, .06); for (const s of [-1, 1]) beam(g, [s * (w / 2 - .035), h, 0], [s * (w / 2 - .035), h, d], .06, .06); const m = Math.round(w / .13); for (let i = 0; i < m; i++) { g.set(M.WOOD, R()); K.slab(g, .035, h, .035, [(i + .5) / m * w - w / 2, h / 2, d - .04], { r: .008 }); }
}

// ---- carved rooms: which face, how high. Dropped where the castle has a window of its own ------------------------------
function rooms(c) {
  const v = c.idx % 2, tl = c.H * TL(v), L = v ? [{ a: .27, v: 1.55, w: 1.65, h: 1.65, kind: 'room', depth: .62 }, { a: .22, v: 4.15, w: 1.7, h: 1.35, kind: 'balcony', depth: .7 }, { a: -PI / 2, v: 4.5, w: 1.75, h: 1.45, kind: 'house', depth: .45 }] : [{ a: .27, v: 1.5, w: 1.7, h: 1.75, kind: 'room', depth: .62 }, { a: -PI / 2 - .05, v: 1.5, w: 1.75, h: 1.7, kind: 'room2', depth: .62 }, { a: -PI / 2 + .06, v: 4.3, w: .62, h: 1.0, kind: 'door', depth: .2 }];
  const N = [[-PI / 2 + .28, .95, .56], [.42, .62, .3], [PI, .7, .4], [PI / 2 + .2, .6, .4]].map(([a, h, w], i) => ({ a: a + (v ? .1 : 0), v: c.H - .3 - h + (i % 2) * .1, w, h, kind: 'hole', depth: .6 })), S = []; const R = rng(c.seed + 4); for (let i = 0; i < 9; i++) S.push({ a: R() * TAU, v: R.range(2, c.H * .85), w: .16, h: .18, kind: 'peep', depth: .3 }); for (let i = 0; i < 3; i++) S.unshift({ a: -.02 + i * .24 + v * 2, v: tl - .02, w: .2, h: .22, kind: 'peep', depth: .3 });
  const r = c.R, out = [], hit = (p, q) => { let d = p.a - q.a; d = Math.abs(d - TAU * Math.round(d / TAU)) * r; return d < (p.w + q.w) / 2 + .1 && p.v < q.v + q.h + .12 && q.v < p.v + p.h + .12; }, U = c.ops.map(o => { const z = c.plan.size(o); return { a: o.s * TAU, v: o.v - .12, w: z.w + .1, h: z.h + .2 }; });
  for (const p of [...L, ...N, ...S]) if (p.v + p.h < c.H - .2 && p.v > .4 && p.w < r * 1.5 && !U.some(u => hit(p, u)) && !out.some(u => hit(p, u))) out.push(p); return out;
}

export default defineStyle({
  id: 'canyon', n: 24, name: 'Canyon pueblo', blurb: 'Red sandstone towers with adobe rooms, a natural arch and a rope bridge over a green river, in thick oil paint.', accent: '#2fd6c8', chrome: { bg: '#ecd9bd', ink: '#4a2a1e', hi: '#1f8f86' },
  horizon: 15.76,
  sun: { az: -133, el: 37, color: '#ffe3b8', int: 1, soft: .0011 }, amb: { sky: '#ffffff', gnd: '#ffffff', k: 1 }, exposure: 1, tone: 'none',
  post: { ao: { r: 1.0, k: .8, tint: '#4a1e1c' }, mirror: true, paint: { r: .8, stretch: 1.5, sharp: 300 }, bloom: .06, bloomTh: .9 },
  land: { rough: .2, dome: .12, tm: 1.6, wm: 2.35, islet: [2.75, 2.5] },
  metrics: { towerR: 1.68, towerH: 10.2, roofH: 2.5, towerTop: 1.1, wallH: 5.0, wallT: 1.1, gateT: 1.6, gateW: 3.3, gateH: 5.2, bridgeW: 1.5, parapet: .5, gate: { w: 3.7, h: 4.0, shape: 'round' }, win: { w: .56, h: .86, shape: 'rect' }, slit: { w: .4, h: .62, shape: 'rect' }, door: { w: .84, h: 1.6, shape: 'rect' } },
  kit: {
    towerVariant: i => i % 2, prof: butte,
    towerBody(g, c) {
      const { R, H, k } = c, Cr = TAU * R, L = rooms(c), T = 1.1, wr = a => ((a / TAU) % 1 + 1) % 1 * Cr; g.set(M.WALL, clamp(H / 40, 0, .49) + (c.idx % 2) * .5);
      const ops = c.ops.map(o => { const z = c.plan.size(o); return { u: wr(o.s * TAU), v: o.v, w: z.w, h: z.h, shape: z.shape, splay: .1, round: .04 }; }); for (const r of L) ops.push({ u: wr(r.a), v: r.v, w: r.w, h: r.h, shape: r.kind === 'room' || r.kind === 'room2' || r.kind === 'balcony' ? 'segment' : 'rect', depth: r.depth ?? .95, round: r.kind === 'peep' ? .02 : .07 });
      const i0 = g.I.length, tl = H * TL(c.idx % 2); carve(g, { u0: 0, u1: Cr, v0: -.5, v1: H, w0: R - T, w1: R, wrap: true, step: .24, vstep: .25, spansV: [[tl - .25, tl + .25, .08], [H * TN - .2, H * TN + .2, .09]], fine: .09, round: .05, openings: ops, map: (u, v, w) => { const a = u / R, r = w - R + R * k.prof(clamp(v / H), a, c); return [Math.sin(a) * r, v, Math.cos(a) * r]; }, loc: (u, v, w) => [u, v, w] }); hollow(g, i0, R - T + .2);
      const at = (a, v, off = 0) => ({ p: K.polar(a, R * k.prof(clamp(v / H), a, c) + off, v), r: [0, a, 0] });
      for (const o of c.ops) { const a = o.s * TAU, cc = c.slitCtx(o); g.with(at(a, o.v), q => k.slit(q, cc)); g.with(at(a, o.v, -.5), q => { q.set(M.GLASS, .2); K.pane(q, { shape: 'rect', w: cc.m.slit.w * 1.3, h: cc.m.slit.h * 1.15 }); }); }
      const Q = rng(c.seed + 9); for (const r of L) g.with(at(r.a, r.v), q => k.room(q, c, r, Q));
    },
    room(g, c, r, R) { // what stands in a carved room. origin at the sill centre on the rock face
      const d = -(r.depth ?? .95) + .04, w = r.w; if (r.kind === 'peep') { g.set(M.GLASS, .2); K.pane(g, { shape: 'rect', w, h: r.h, z: -.12 }); return; } if (r.kind === 'hole') { g.set(M.GLASS, .3); K.pane(g, { shape: 'rect', w: w * .9, h: r.h * .95, z: -.42 }); return; }
      if (r.kind === 'door') { g.with({ p: [0, 0, -.13] }, q => { teal(q, w * .92, r.h * .97); frame(q, w * .92, r.h * .97, .03); }); g.with({ p: [0, 0, 0] }, q => ledge(q, 1.8, .6, R)); for (const x of [-.62, .55]) K.bush(g, [x, .12, .2], .12, { R, leaf: .1, n: 26, id: 9 }); return; }
      if (r.kind === 'house') { g.set(ADOBE, .4); g.with({ p: [0, r.h * .52, d + .02] }, q => q.box(w * .96, r.h * 1.05, .1, { r: .03, jit: .02, div: [5, 4, 0], loc: [3, 1.6, 0] })); g.set(M.GLASS, .2); g.with({ p: [.15, 0, d + .09] }, q => K.pane(q, { shape: 'rect', w: .42, h: .86 })); g.with({ p: [.15, 0, d + .1] }, q => frame(q, .42, .86, 0, M.WOOD)); vigas(g, w * .9, r.h * .97, d + .1, { gap: .3, len: .14 }); ladder(g, [-.62, 0, .12], [-.42, 1.35, d + .2], .3); g.with({}, q => ledge(q, 2.3, .85, R)); pot(g, [.68, .02, .05], .13, R); return; }
      // plastered back wall, turquoise doors, pots on the terrace floor
      g.set(ADOBE, .3, .25); g.with({ p: [0, r.h * .5, d + .02] }, q => q.box(w * .94, r.h * .98, .08, { r: .02, jit: .02, div: [5, 4, 0], loc: [r.a * 5, 1.6, 0] }));
      const x = r.kind === 'room2' ? .1 : -.12, dw = r.kind === 'room2' ? .36 : .74, dh = r.h * .62; g.with({ p: [x, 0, d + .1] }, q => { if (dw > .5) { q.set(M.GLASS, .2); K.pane(q, { shape: 'rect', w: dw, h: dh, z: 0 }); for (const s of [-1, 1]) q.with({ p: [s * dw * .37, 0, .06], r: [0, -s * .28, 0] }, z => teal(z, dw * .38, dh)); frame(q, dw, dh, .01); } else { teal(q, dw, dh); frame(q, dw, dh, .02); } });
      g.with({ p: [x - dw / 2 - .32, r.h * .34, d + .08] }, q => { teal(q, .16, .24); }); g.set(M.GLASS, .2); g.with({ p: [x + dw / 2 + .3, r.h * .3, d + .08] }, q => K.pane(q, { shape: 'rect', w: .2, h: .3 }));
      pot(g, [w * .32, 0, -.35], .15, R); pot(g, [w * .4, 0, -.1], .1, R); g.set(M.WOOD, .5); g.with({ p: [w * .18, .1, -.28] }, q => q.box(.42, .16, .26, { r: .02, seed: 3 }));
      if (r.kind === 'balcony') g.with({ p: [.08, -.03, -.1] }, q => balcony(q, w + .35, .72, { seed: 9 }));
    },
    slit(g, c) { const { w, h } = c.m.slit; g.set(ADOBE, .5); g.with({ p: [0, h / 2, .0] }, q => { for (const [x, y, a, b] of [[0, h / 2 + .09, w + .4, .16], [0, -h / 2 - .07, w + .34, .12], [-w / 2 - .09, 0, .16, h], [w / 2 + .09, 0, .16, h]]) K.slab(q, a, b, .12, [x, y, -.01], { r: .03, jit: .02, seed: x + y, loc: [2, 2, 0] }); }); frame(g, w, h, .06); for (const s of [-1, 1]) g.with({ p: [s * (w / 2 + .01), 0, .07], r: [0, -s * .5, 0] }, q => q.with({ p: [s * w * .24, 0, 0] }, z => teal(z, w * .46, h))); },
    towerTop(g, c) { capRock(g, c.R * (c.idx % 2 ? 1.08 : 1), c.H - .1, 1.75 * c.kk, 1 + (c.idx % 2)); },

    // the wall is a ridge of living rock, worn hollow along its back
    wall(g, c) {
      const { L, h, t, k, m, ops, x0, x1 } = c, sd = c.seed * 5.3, sz = o => c.plan.size(o), cc = o => { const z = sz(o); return o.kind !== 'gate' ? { ...c, m: { ...m, win: z } } : { ...c, m: { ...m, gate: z, gateW: m.gateW + z.w - m.gate.w, gateT: t } }; };
      const free = (o, d) => { let e = d < 0 ? c.r0 * 1.12 - o.u : L - c.r1 * 1.12 - o.u; for (const q of ops) if (q !== o && (q.u - o.u) * d > 0) { const w = q.u - d * sz(q).w / 2 - o.u; if (w * d < e * d) e = w; } return e; };
      const G = ops.filter(o => o.kind === 'gate').map(o => [o.u, sz(o)]), top = u => { let y = h - .12 - .55 * noise2(u * .55 + sd, 2.5) - .22 * smooth(.5, .62, noise2(u * 1.7 + sd, 7)); for (const [q, z] of G) { const e = Math.abs(u - q) / (z.w * .5), crown = z.h + .58 + .14 * noise2(u * 2, 5); y = mix(crown - .10 * e * e, y, smooth(.8, 1.9, e)); } for (const [e, r] of [[u - x0, c.r0], [x1 - u, c.r1]]) y += .55 * smooth(1.6, 0, e - .2) * (h > 3 ? 1 : 0); return Math.min(y, h + .6); };
      const thick = (u, v) => { let k = Math.max(smooth(2.4, .3, u - x0), smooth(2.4, .3, x1 - u)) * .45 + .10; for (const o of ops) { const z = sz(o); k *= o.kind === 'gate' ? smooth(z.w * .42, z.w * .72, Math.abs(u - o.u)) : smooth(z.w * .5 + .5, z.w * .5 + 1.5, Math.abs(u - o.u)); } return k * smooth(h * 1.05, h * .3, v); };
      const face = (u, v, s) => { const b = Math.abs(noise3(u * .45 + sd, v * .75, s * 7 + 3) - .5) * 2; return (noise3(u * .8 + sd, v * .55, s * 3) - .5) * .30 + (noise3(u * .35, v * 3.0 + u * .12 + sd, s * 5) - .5) * .24 - .09 * (1 - smooth(0, .09, b)) + .16 * (1 - smooth(0, 1.3, v)); };
      g.set(M.WALL, clamp(h / 40, 0, .49), 0); const op = ops.map(o => { const z = sz(o), q = o.kind === 'gate'; return { u: o.u, v: q ? -.6 : o.v, w: z.w, h: z.h + (q ? .6 : 0), shape: z.shape, splay: q ? 0 : .1, round: q ? .11 : .05 }; });
      carve(g, { aux: (u, v, w, d) => v > top(u) - .6 ? 0 : 1 - Math.abs(2 * d - 1), u0: x0, u1: x1, v0: -.5, v1: h + .7, w0: -t / 2, w1: t / 2, step: .24, vstep: .2, fine: .11, round: .09, openings: op, extra: (u, v, w, d) => Math.max(d, (v - top(u) + .24 * (1 - smooth(t * .22, t * .36, Math.abs(w)))) * .92), map: (u, v, w) => { const s = w > 0 ? 1 : -1; let y = v, x = u; for (const [q, z] of G) { const r = Math.hypot(u - q, Math.max(0, v - z.h * .5)); const n = (noise3(u * 1.1 + sd, v * 1.1, 4) - .5) * .5 * smooth(z.w * .95, z.w * .5, r) * smooth(.1, .9, v); x += n; y += (noise3(u * 1.1, v * 1.1 + sd, 9) - .5) * .4 * smooth(z.w * .95, z.w * .5, r) * smooth(.6, 1.4, v); } return [x, y, w + s * (face(u, v, s) + thick(u, v)) * smooth(0, t * .4, Math.abs(w))]; }, loc: (u, v, w) => [u, v, w] });
      for (const o of ops) { const q0 = cc(o); if (o.kind === 'gate') g.with({ p: [o.u, 0, 0] }, q => k.gateFill(q, q0)); else { for (const s of [1, -1]) g.with({ p: [o.u, o.v, s * t / 2], r: [0, s < 0 ? PI : 0, 0] }, q => k.winTrim(q, q0, s, { ...o, nth: ops.filter(q => q.kind !== 'gate').indexOf(o), lo: free(o, -1), hi: free(o, 1) })); g.set(M.GLASS, .25); g.with({ p: [o.u, o.v, 0] }, q => { K.pane(q, { ...q0.m.win, z: .05 }); q.with({ r: [0, PI, 0] }, z => K.pane(z, { ...q0.m.win, z: .05 })); }); } }
      // fallen slabs and tufts along the top
      const R = c.rng; for (let i = 0; i < L * 1.1; i++) { const u = R.range(x0 + .5, x1 - .5), s = R.range(.12, .3); g.set(SLAB, R()); g.with({ p: [u, top(u) - .1 + s * .2, R.pick([-1, 1]) * t * R.range(.22, .42)], r: [0, R() * 3, R.range(-.12, .12)] }, q => q.stone(s * 1.4, s * .5, s, { planes: 11, seed: i, bevel: s * .12, round: .5 })); }
    },
    gateFill(g, c) { // post-and-beam gate standing open inside the arch
      const z = c.m.gate, w = Math.min(1.4, z.w * .6), h = Math.min(1.45, z.h * .6); g.with({ p: [z.w > 3 ? -.28 : 0, 0, 0] }, g => { for (const s of [-1, 1]) { g.set(M.WOOD, .25 + .2 * s, .2); beam(g, [s * w / 2, -.1, .1], [s * w / 2, h + .28, .1], .13, .13, { seed: s + 2 }); } g.set(M.WOOD, .5, .1); beam(g, [-w / 2 - .22, h + .02, .1], [w / 2 + .22, h + .1, .1], .12, .13, { seed: 5 });
      for (const s of [-1, 1]) g.with({ p: [s * (w / 2 - .05), 0, .02], r: [0, s * (s > 0 ? 1.95 : 1.25), 0] }, q => { const n = 4, W = w * .5, H = h * .93; for (let i = 0; i < n; i++) { q.set(M.WOOD, K.hash(i, s + 3), .15); K.slab(q, W / n * .95, H * (1 - .04 * K.hash(i, 8)), .06, [-s * (i + .5) / n * W, H / 2 + .04, 0], { r: .012, seed: i, jit: .012 }); } for (const y of [.2, .78]) { q.set(M.WOOD, .1, .2); K.slab(q, W, .09, .05, [-s * W / 2, H * y, .05], { r: .012 }); } });
      if (z.w > 2.4 && z.h > 2.6) { const x = z.w / 2 + (z.w > 3 ? .28 : 0); g.set(ADOBE, .4); g.with({ p: [x, .52, -.12] }, q => q.box(.34, 1.35, (c.t ?? 1.1) * .95, { r: .06, div: [0, 4, 3], jit: .05, seed: 8, taper: .3, loc: [3, 1.1, 0] })); ladder(g, [x - .72, -.02, .12], [x - .20, 1.55, -.02], .3, { side: [0, 0, 1] }); g.set(M.GLASS, .2); g.with({ p: [x - .10, 1.85, -.1], r: [0, -PI / 2, 0] }, q => K.pane(q, { shape: 'rect', w: .2, h: .3 })); pot(g, [x - .3, .0, .52], .13, rng(8)); }
      const R = rng(3); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { g.set(SLAB, R()); const x = s * (w / 2 + .28 + i * .2); if (Math.abs(x) > z.w / 2 + .1) continue; g.with({ p: [x, .12, .12 + R.range(-.15, .15)], r: [0, R() * 3, 0] }, q => q.stone(.24, .2, .2, { planes: 11, seed: i + s * 4, bevel: .03, round: .5 })); }
    }); },
    winTrim(g, c, s, o) {
      const { w, h } = c.m.win, v = o?.v ?? 1, hall = !!c.f?.side, A = !hall && s > 0 && o.nth % 2 === 0, R = rng(Math.round((o?.u ?? 0) * 10) + 3);
      const face = m => { g.set(m, .4, 0); const e = .3; for (const [x, y, a, b] of [[0, h + e / 2, w + 2 * e, e], [0, -.14, w + 2 * e, .28], [-w / 2 - e / 2, h / 2, e, h + .04], [w / 2 + e / 2, h / 2, e, h + .04]]) g.with({ p: [x, y, 0] }, q => q.box(a, b, .2, { r: .05, div: [Math.ceil(a / .3), Math.ceil(b / .3), 0], jit: .025, seed: x * 3 + y, loc: [x + 4, y + 2, 0] })); };
      if (hall) { frame(g, w, h, .05); for (const q of [-1, 1]) g.with({ p: [q * (w / 2 + .03), 0, .06], r: [0, -q * .35, 0] }, z => z.with({ p: [q * w * .25, 0, 0] }, y => teal(y, w * .48, h))); g.set(M.WOOD, .4); beam(g, [-w / 2 - .22, h + .12, .04], [w / 2 + .22, h + .12, .04], .11, .12); return; }
      if (A) { // red adobe house against the rock: rug awning, terrace on a whitewashed room
        const xa = Math.max(-1.75, o.lo + .02), xb = Math.min(1.3, Math.max(o.hi + .06, w / 2 + .16)), W = xb - xa, xc = (xa + xb) / 2, top = Math.min(h + .78, c.h - v - .1), D = .62, fz = D - .1;
        g.with({ p: [0, 0, D / 2 - .1] }, q => { q.set(RED, .5); for (const [a, b, y0, y1] of [[xa, xb, h, top], [xa, -w / 2, -.16, h], [w / 2, xb, -.16, h], [xa, xb, -.3, -.02]]) if (b - a > .05) q.with({ p: [(a + b) / 2, (y0 + y1) / 2, 0] }, z => z.box(b - a, y1 - y0, D, { r: .045, div: [Math.ceil((b - a) / .4), Math.ceil((y1 - y0) / .4), 1], jit: .02, seed: a + y0 * 3, loc: [a + 9, y0 + 3, 0] })); });
        g.with({ p: [xc, 0, 0] }, q => { vigas(q, W * .94, top - .12, fz, { gap: .27, len: .2 }); q.set(M.WOOD, .55); q.with({ p: [0, top + .03, D / 2 - .06] }, z => z.box(W + .2, .09, D + .26, { r: .025, jit: .02, div: [6, 0, 2], seed: 3 })); for (const x of [-W * .22, W * .12]) { q.set(M.GLASS, .2); q.with({ p: [x, h + .34, fz + .01] }, z => K.pane(z, { shape: 'rect', w: .15, h: .2 })); q.set(M.WOOD, .1); q.with({ p: [x, h + .57, fz] }, z => K.slab(z, .22, .05, .05, [0, 0, 0], {})); } });
        if (v > .45) { const TD = 1.2, y0 = -v; g.with({ p: [xc, y0, fz + TD / 2 - .1] }, q => { adobe(q, W + .06, TD, v + .42, { floor: v - .03, seed: 4 + (o.u | 0), ops: v > .8 ? [[0, -W * .24, .42, .26, .3, 'rect'], [0, W * .24, -.2, .5, .98, 'round', .3], [1, -.1, .5, .22, .26, 'rect']] : [] }); }); g.with({ p: [xc + W * .04, -.02, fz - .04] }, q => porch(q, Math.min(W * .74, 1.55), .74, Math.min(h + .16, 1.08), { rug: .3, seed: 6 })); pot(g, [xa + .3, -.02, fz + .35], .13, R); }
        const by = top + .05; for (let i = 0; i < 7; i++) { const x = mix(xa + .25, xb - .2, (i + .5) / 7), z = R.range(.05, D * .55); g.set(M.LEAF, R(), .1); for (let k = 0; k < 7; k++) g.with({ p: [x + R.range(-.12, .12), by + R.range(0, .3), z + R.range(-.1, .1)], r: [R.range(.1, 1.1), R() * TAU, 0] }, q => { q.set(M.LEAF, R(), .1); q.leaf(.17, .24, { bend: -.1, cup: .25, nv: 3, nu: 2, shape: t => Math.max(0, Math.sin(PI * Math.min(1, t * .9 + .12))) ** .6, id: 5 }); }); K.bush(g, [x, by + .1, z], .19, { R, leaf: .13, n: 26, id: 5 }); } return;
      }
      face(ADOBE); frame(g, w, h, .1); for (const q of [-1, 1]) g.with({ p: [q * (w / 2 + .02), 0, .11], r: [0, -q * .42, 0] }, z => z.with({ p: [q * w * .25, 0, 0] }, y => teal(y, w * .48, h))); if (s > 0 && v > .7) { g.with({ p: [0, -.08, .02] }, q => balcony(q, w + .55, .46, { seed: 3 })); if (o.hi > 1.75 && v < 2) g.with({ p: [Math.min(o.hi - .62, 1.35), -v, -.02] }, q => { q.set(M.GLASS, .1); q.with({ p: [0, 0, .06] }, z => K.pane(z, { shape: 'rect', w: .46, h: .95 })); frame(q, .46, .95, .06, M.WOOD); porch(q, .95, .8, 1.12, { seed: 9 }); pot(q, [-.62, 0, .5], .13, R); }); }
    },
    slitFill: null, gateTrim: null, corbels: null, parapet: null, drum: null,

    // rope and plank bridge
    arches: 0, pier: null, spans: null,
    deck(g, c) {
      const { L, w } = c, R = rng(c.seed + 2), sag = z => -.42 * Math.sin(clamp(z / L) * PI) ** 1.2, n = Math.round((L + .5) / .235); c.sag = sag;
      for (let i = 0; i < n; i++) { const z = -.35 + (i + .5) / n * (L + .75), e = .1; g.set(M.WOOD, R()); g.with({ p: [R.range(-.03, .03), sag(z) + .02, z], r: [Math.atan2(sag(z - e) - sag(z + e), 2 * e) + R.range(-.03, .03), R.range(-.05, .05), R.range(-.035, .035)] }, q => q.box(w * R.range(.93, 1.06), .065, .205, { r: .014, jit: .014, div: [2, 0, 0], seed: i, loc: [i * 1.7, 0, 0] })); }
      for (const s of [-1, 1]) for (const x of [.32]) { g.set(M.WOOD, .1, .3); g.tube(K.sample(t => [s * w * x, sag(t * L) - .07, t * L], 14), .055, { seg: 6, sub: 1 }); } for (let i = 1; i < 9; i++) { const z = i / 9 * L; g.set(M.WOOD, .2, .3); g.tube([[-w * .56, sag(z) - .06, z], [w * .56, sag(z) - .06, z]], .04, { seg: 5, sub: 1 }); }
      for (const [z, d] of [[.1, 1], [L - .15, -1]]) for (const s of [-1, 1]) { g.set(M.WOOD, .2, .2); beam(g, [s * w * .42, -.95, z - d * .35], [s * w * .42, sag(z + d) - .1, z + d * .85], .1, .1, { seed: z + s }); beam(g, [s * w * .42, -1.1, z - d * .3], [s * w * .42, -.1, z - d * .25], .11, .11, { seed: z + s + 4 }); }
    },
    rails(g, c) {
      const { L, w } = c, sag = c.sag || (() => 0), h = .62, n = Math.max(4, Math.round(L / .72)), top = t => sag(t * L) + h - .13 * Math.sin(t * PI);
      for (const s of [-1, 1]) { const x = s * (w / 2 + .02); for (const z of [-.08, L + .08]) { g.set(M.WOOD, .3); beam(g, [x, -.45, z], [x, h + .16, z], .15, .15, { r: .05, seed: z + s }); g.set(ROPE, .5); g.with({ p: [x, h - .04, z] }, q => q.lathe([[.085, -.07], [.1, -.03], [.1, .03], [.085, .07]], { seg: 9 })); }
        const P = K.sample(t => [x + s * .02 * Math.sin(t * PI), top(t), t * L], 26); g.set(ROPE, .8); g.tube(P, .034, { seg: 5, sub: 1 }); g.tube(K.sample(t => [x, mix(sag(t * L), top(t), .5), t * L], 20), .014, { seg: 4, sub: 1 });
        for (let i = 1; i < n; i++) { const t = i / n; g.set(ROPE, .45); g.tube([[x * .98, sag(t * L) + .0, t * L], [x + s * .015, top(t), t * L]], .025, { seg: 4, sub: 1 }); if (i % 2) g.tube([[x * .98, sag(t * L), t * L], [x, top(t), (t + .35 / n) * L]], .011, { seg: 3, sub: 1 }); } for (const [z, d] of [[-.08, -1], [L + .08, 1]]) { g.set(ROPE, .5); g.tube([[x, h - .02, z], [x + s * .1, .02, z + d * .75]], .022, { seg: 4, sub: 1 }); } }
    },
    landing(g, c) { const { L, w } = c, R = rng(c.seed + 5); for (let i = 0; i < 6; i++) { g.set(SLAB, .9 + R() * .1); const x = R.range(-.5, .6) * w * .8, z = L + .55 + R() * .8; g.with({ p: [x, .03, z], r: [0, R() * 3, 0] }, q => q.stone(R.range(.2, .36), .09, R.range(.18, .3), { planes: 11, seed: i })); } },

    // ---- island
    turfOpt: { droop: .07, out: .0, drip: .3 }, boulderOpt: { density: .62, s: [.55, 1.12], out: .5, bevel: .1, round: .45, planes: 11 }, cliffOpt: { w: [.7, 1.5], flare: .5, bevel: .05, drop: .3, split: .5, jit: .05, jz: .5, out: .2, fit: 1.2, y0: -.08, round: .4 },
    cliff(g, c, loop, y1) { DEFAULT.cliff(g, c, loop, y1); K.quay(g, c, loop, { rows: 5, bh: .33, th: .5, out: .24, y: .08, mat: SLAB, cap: true, capMat: SLAB, len: [1.0, 2.3], capLen: [.5, 1.0], r: .055, end: .9 }); },
    dress(g, c) {
      const { land, plan } = c, R = c.rng, T = plan.s.towers;
      for (const [i, t] of T.entries()) { // terraces on the free faces of each butte
        const dirs = plan.s.walls.filter(w => w.a === t.id || w.b === t.id).map(w => { const o = plan.T.get(w.a === t.id ? w.b : w.a); return Math.atan2(o.x - t.x, o.z - t.z); }), H = plan.th(t), v = i % 2, r = plan.tr(t) * 1.16, near = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))); if (H < 4.2 || r < 1.2) continue;
        for (const [f, a] of [0, -PI / 2, PI, PI / 2].entries()) { if (dirs.some(d => near(d, a) < .95) || f > 1 && !v) continue; const x = t.x + Math.sin(a) * (r + 1), z = t.z + Math.cos(a) * (r + 1); if (land.d(x - Math.sin(a) * .3, z - Math.cos(a) * .3) > .1 || c.onPath(x, z, .9) || [...plan.H.values()].some(h => Math.hypot(h.x - x, h.z - z) < Math.hypot(h.W, h.D) / 2 + .6)) continue;
          const W = f ? 2.95 : 3.0, D = 1.72, y0 = t.y || 0; g.with({ p: [t.x + Math.sin(a) * (r + D / 2 - .5), y0, t.z + Math.cos(a) * (r + D / 2 - .5)], r: [0, a, 0] }, q => {
            adobe(q, W, D, 1.92, { floor: 1.52, seed: i * 3 + f + 1, batter: .16, y0: -.5, ops: f % 2 ? [[0, -.62, .0, .62, 1.05, 'round', .24], [0, .38, .08, .36, .82, 'rect', .1]] : [[0, .72, .72, .26, .32, 'rect', .2], [0, -.1, .5, .26, .3, 'rect', .2], [1, .1, .8, .22, .3, 'rect', .2]] });
            if (f % 2) { q.with({ p: [.38, .08, D / 2 + .02] }, z => { teal(z, .36, .82); frame(z, .36, .82, .02); }); q.set(M.CLOTH, .4); q.with({ p: [.2, 1.8, D / 2 + .12] }, z => { for (let k = 0; k < 4; k++) { z.set(M.CLOTH, K.hash(k, 3)); z.with({ p: [(k - 1.5) * .22, 0, 0] }, y => y.surf((u, s) => [(u - .5) * .21, -s * (.42 + .1 * K.hash(k, 7)), .015 * Math.sin(u * 8)], 3, 3, { loc: (u, s) => [u, s, 0] })); } }); } else { q.with({ p: [.15, 1.83, D / 2 + .1] }, z => rug(z, .82, .78, { tint: .28 + v * .06, over: true })); if (v) q.with({ p: [.88, 1.83, D / 2 + .1] }, z => rug(z, .5, .5, { tint: .5, over: true })); ladder(q, [-W / 2 - .3, -.02, D / 2 - .1], [-W / 2 - .06, 1.5, -.1], .3, { side: [0, 0, 1] }); }
            const Q = rng(i * 5 + f); pot(q, [-.62, 1.47, .2], .14, Q); pot(q, [.7, 1.47, -.1], .11, Q); q.set(SLAB, .3); for (let k = 0; k < 7; k++) { const e = k < 4 ? 1 : -1; q.set(CLAY, Q()); q.with({ p: [e * (W / 2 - .12 - Q() * .35), .04 + (k % 4) * .1, D / 2 + .11] }, z => z.box(.26, .085, .06, { r: .015, jit: .01, seed: k })); }
          }); }
      }
      // open porch and a ladder against each butte where a wall leaves it
      const near2 = (x, z) => T.some(t => Math.hypot(x - t.x, z - t.z) < plan.tr(t) * 1.4 + 1.5);
      K.scatter(land, .95, 2, (x, z, d, f, r, isl) => { if (d > -.3 || f < .55 && !isl || c.onPath(x, z, .25)) return; const y = land.top(x, z), q = r(); if (near2(x, z) && f < 1.25) return; if (q < .20) agave(g, [x, y, z], r.range(.38, .62), r, { n: 13 }); else if (q < .42) sage(g, [x, y, z], r.range(.24, .4), r, { n: 20 }); });
      K.scatter(land, .42, 7, (x, z, d, f, r) => { if (d > -.12 || f < .2 || c.onPath(x, z, .05)) return; const y = land.top(x, z), q = r(); if (q < .12) { g.set(SLAB, r()); const s = r.range(.05, .13); g.with({ p: [x, y + s * .3, z], r: [0, r() * 3, 0] }, w => w.stone(s * 1.3, s * .7, s, { planes: 10, seed: r() * 90, bevel: s * .15, round: .6 })); } else if (q < .22) K.tuft(g, [x, y, z], r.range(.1, .2), 5, r, { w: .03 }); });
      for (const loop of land.rim(0, .5)) for (const p of loop) if (R() < .10) sage(g, [p.x + p.nx * .1, land.top(p.x, p.z, 0) - .06, p.z + p.nz * .1], R.range(.18, .32), R, { n: 22 });
    },
    // ---- river banks: the desert starts a river's width from the castle, wherever that stands
    envLocal: true, envShore: true,
    env(g, c) {
      const { land, plan } = c, [cx, cz] = plan.c, wy = land.water, near = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), br = [...plan.B.values()].filter(b => !b.docks).map(b => [Math.atan2(b.p1[0] - cx, b.p1[2] - cz), land.dMain(b.p1[0], b.p1[2]) - 1.7]);
      const wid = (x, z) => { const a = Math.atan2(x - cx, z - cz); let w = 4.7 + .7 * Math.cos(2 * a) + 1.0 * Math.cos(a) + 1.9 * smooth(1.25, .2, near(a, -1.75)); for (const [q, l] of br) w = mix(w, Math.max(l, 2.6), smooth(1.15, .5, near(a, q))); return w + (fbm2(x * .16 + 3, z * .16, 3)) * 2.0; };
      const under = (x, z) => { let d = 9; for (const b of plan.B.values()) { const a = b.p0, e = b.p1, vx = e[0] - a[0], vz = e[2] - a[2], t = clamp(((x - a[0]) * vx + (z - a[2]) * vz) / (vx * vx + vz * vz || 1)); d = Math.min(d, Math.hypot(x - a[0] - vx * t, z - a[2] - vz * t)); } return d; };
      const gap = (x, z, a, hw) => { const s = Math.sin(a), k = Math.cos(a), al = (x - cx) * s + (z - cz) * k, ac = (x - cx) * k - (z - cz) * s; return al < 2 ? 9 : Math.abs(ac + 1.1 * Math.sin(al * .22)) - hw; };
      const B = (x, z) => { const m = land.dMain(x, z) - wid(x, z), a = gap(x, z, -.96, 1.7), b = gap(x, z, 2.36, 2.3); return Math.min(m, a + .3 * m * 0, b); }, bl = (x, z) => { const a = -1.42, r = land.dMain(x, z) - wid(x, z) - 1.9, u = near(Math.atan2(x - cx, z - cz), a) * 9; return Math.max(0, 1 - Math.hypot(r * .52, u * .4)); };
      const H = (x, z, b = B(x, z)) => { const n = fbm2(x * .7, z * .7, 3), sink = land.d(x, z); if (sink < 2.2) b *= smooth(.6, 2.2, sink); const e = b + n * .9; let h = wy - .55 + 1.05 * smooth(-.35, .22, e) + .34 * smooth(1.0, 1.35, e + .8 * n) + .3 * smooth(2.6, 3.1, e + 1.4 * n) + .07 * Math.min(Math.max(b, 0), 6) + n * .3 * smooth(0, 1, b); const k = bl(x, z); if (k > 0) h += 2.7 * smooth(0, .75, k + n * .5) + .5 * (noise2(x * 1.6, z * 1.6) - .5) * k; return h; };
      g.set(M.HILL, .5); ground(g, H, B, [cx, cz], 30, .78, { edge: .7, tag: (x, z) => clamp(bl(x, z) * 3) });
      // broken blocks fallen round the bridge heads
      { const R = rng(41); for (const loop of land.rim(0, .5)) for (const p of loop) { if (!land.isIslet(p.x, p.z) || R() < .25) continue; const s = R.range(.45, .8), o = R.range(.45, .95); if (under(p.x + p.nx * o, p.z + p.nz * o) < s + .9) continue; g.set(M.ROCK, R()); g.with({ p: [p.x + p.nx * o, wy + s * R.range(.35, .8), p.z + p.nz * o], r: [R.range(-.3, .3), R() * 6, R.range(-.3, .3)] }, q => q.stone(s * 1.0, s * R.range(.65, .95), s * .8, { planes: 12, seed: R() * 90, bevel: s * .09, round: .35 })); } }
      const R0 = 21, cell = 1.32; for (let j = -R0; j < R0; j += cell) for (let i = -R0; i < R0; i += cell) { const r = rng(K.hash(Math.round(i * 10) + 900, Math.round(j * 10) + 900) * 9973 + 1), x = cx + i + r() * cell, z = cz + j + r() * cell, b = B(x, z); if (b < -.15 || land.d(x, z) < .8) continue; const y = H(x, z, b) - .03, q = r(), dk = bl(x, z) > .02;
        if (b < .55 ? q < .42 : q < .05) { const s = r.range(.18, b < .5 ? .5 : .36); g.set(M.HILL, dk ? .97 : .75 + r() * .2); g.with({ p: [x, y + s * .15, z], r: [r.range(-.2, .2), r() * 6, r.range(-.2, .2)] }, w => w.stone(s * 1.35, s * .8, s, { planes: 12, seed: r() * 90, bevel: s * .1, round: .45 })); }
        else if (b > .25 && noise2(x * .33 + 7, z * .33) > .50 && q > .45) sage(g, [x + r.range(-.3, .3), y, z], r.range(.3, .72), r, { fork: false, n: 26, w: .11, far: 1 }); else if (b > .3 && q > .93) agave(g, [x, y, z], r.range(.5, .85), r, { n: 13, far: 1 }); else if (b > .3 && q > .80) sage(g, [x, y, z], r.range(.14, .24), r, { fork: false, n: 8, far: 1 }); }
    },

    // ---- buildings: whitewashed adobe under clay tiles
    hallMat: ADOBE, plinth: false, quoins: false, stringcourse: false, roofRows: 9, tileW: .3, tileOpt: { shape: 'round', lift: .05, thick: .03, belly: .035, jit: .12 }, drumH: 0, eave: 1.12, barge: false, bargeMat: M.WOOD, eaveOut: .34, vergeOut: .16,
    hallDeco(g, c) { const { W, D, H } = c; for (const i of [0, 2]) { if (c.lean && i === 2) continue; g.with({ r: [0, i * PI / 2, 0] }, q => vigas(q, W * .9, H - .22, D / 2 - .02, { gap: .5, len: .2 })); } for (const [x, z] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { if (c.lean && z < 0) continue; g.set(ADOBE, .5); g.with({ p: [x * (W / 2 - .06), H * .27, z * (D / 2 - .06)] }, q => q.box(.62, H * .62 + .5, .62, { r: .12, taper: .42, jit: .03, div: [1, 5, 1], seed: x + z * 2, loc: [x * 3, H * .3, z] })); } },
    door(g, c) { const z = c.m.gate; g.with({ p: [0, 0, -.16] }, q => { teal(q, z.w * .98, z.h * .99); }); frame(g, z.w, z.h, -.02); g.set(M.WOOD, .3); beam(g, [-z.w / 2 - .25, z.h + .12, .04], [z.w / 2 + .25, z.h + .12, .04], .13, .15); g.set(SLAB, .8); K.slab(g, z.w + .5, .14, .5, [0, .02, .24], { jit: .02 }); const R = rng(c.seed); pot(g, [z.w / 2 + .32, 0, .28], .14, R); },
    battlement(g, c, a, b) { const { h, t } = c, L = b - a; g.set(ADOBE, .5); g.with({ p: [(a + b) / 2, h - .18, t / 2 - .13] }, q => q.box(L, .62, .3, { r: .1, div: [Math.ceil(L / .3), 0, 0], jit: .05, seed: a, loc: [a + 3, h, 0] })); g.with({ p: [(a + b) / 2, 0, t / 2 - .08] }, q => vigas(q, L * .9, h - .62, .06, { gap: .42, len: .22 })); },
    turret(g, c, x, z, y) { g.set(ADOBE, .5); g.with({ p: [x, y + .32, z] }, q => q.box(.62, 1.35, .62, { r: .16, taper: .22, jit: .04, div: [1, 4, 1], seed: x + z, loc: [x, y, 0] })); g.set(CLAY, .5); g.with({ p: [x, y + 1.0, z] }, q => q.lathe([[.17, 0], [.2, .1], [.13, .24], [.15, .32], [.1, .3]], { seg: 10 })); },
    flag: null,
    roof(g, c) { const { R, H, kk } = c, r = R * c.k.eave, h = c.m.roofH * kk; g.with({ p: [0, H + .02, 0] }, q => { q.set(M.ROOF, .5); pantileCone(q, r, h, { n: 16, rows: 5, rib: .04, step: .04 }); q.lathe([[.02, .04], [r * .95, 0], [r, .02]], { seg: 20 }); }); },
    finial(g, c) { const y = c.H + (c.mini ? c.m.roofH * c.kk : 0); g.set(M.WOOD, .2); for (const [a, b, w] of [[[0, y - .1, 0], [0, y + .62, 0], .05], [[-.17, y + .38, 0], [.17, y + .38, 0], .05]]) beam(g, a, b, w, w); },
    ridge(g, c, o) { const n = Math.max(2, Math.round(o.L / .32)), R = rng(c.seed); for (let i = 0; i < n; i++) { const x = (i + .5) / n * o.L - o.L / 2; g.set(M.ROOF, R()); g.with({ p: [x, o.y + o.sag(x, 1) + .02, 0], r: [0, 0, PI / 2 + R.range(-.03, .03)] }, q => q.lathe([[.115, -o.L / n * .55], [.1, o.L / n * .55]], { seg: 10 })); } if (!o.small && c.kind === 'chapel') for (const s of [-1, 1]) { g.set(M.WOOD, .2); const x = s * (o.L / 2 - .1); beam(g, [x, o.y, 0], [x, o.y + .85, 0], .07); beam(g, [x, o.y + .55, -.2], [x, o.y + .55, .2], .07); } },
    chimney(g, c, p, h) { g.set(ADOBE, .6); g.with({ p: [p[0], p[1] + h / 2, p[2]] }, q => q.box(.5, h, .5, { r: .12, taper: .2, div: [0, 3, 0], jit: .03, seed: 4, loc: [2, 2, 0] })); pot(g, [p[0], p[1] + h, p[2]], .13, rng(3)); },
    fleche(g, c) { // mission bell gable
      const { W, D, H, rise } = c, x = (c.skipL ? 1 : -1) * (W / 2 - .12); g.with({ p: [x, H + rise - .35, 0], r: [0, PI / 2, 0] }, q => { q.set(ADOBE, .5); carve(q, { u0: -.85, u1: .85, v0: -.4, v1: 1.75, w0: -.2, w1: .2, step: .25, vstep: .25, fine: .08, round: .06, openings: [{ u: 0, v: .28, w: .62, h: .85, shape: 'round', round: .03 }], extra: (u, v, w, d) => Math.max(d, v - (1.75 - .75 * smooth(.3, .5, Math.abs(u)) - .45 * smooth(.62, .7, Math.abs(u)))), map: (u, v, w) => [u, v, w] }); q.set(M.METAL, .5); q.with({ p: [0, .42, 0] }, z => z.lathe([[.24, 0], [.2, .1], [.15, .3], [.1, .42], [.02, .46]], { seg: 14 })); q.set(M.WOOD, .2); beam(q, [-.36, .95, 0], [.36, .95, 0], .08); beam(q, [0, 1.7, 0], [0, 2.4, 0], .07); beam(q, [-.18, 2.15, 0], [.18, 2.15, 0], .07); });
    },
    braceMat: ADOBE, pinnacle(g, c, p, s) { g.set(ADOBE, .6); g.with({ p: [p[0], p[1] + s * .45, p[2]] }, q => q.box(s * 1.15, s * .95, s * 1.15, { r: s * .3, taper: .3, jit: .03, seed: 5 })); pot(g, [p[0], p[1] + s * .9, p[2]], s * .3, rng(2)); }, crocket: null,
  },
  glsl: {
    vertDecl: 'uniform vec4 uView,uHz;uniform vec3 uCam;uniform float uFocus;',
    // high ground flattens out where it passes behind, before the painted distance begins
    vert: 'if(vM==M_HILL||vM==M_LEAF&&aDat.y>1.5){float dp=-((w.x-uHz.y)*sin(uView.x)+(w.z-uHz.z)*cos(uView.x)),e=clamp((uCam.y-2.)/uFocus,.05,1.),h=uWater+.55;if(w.y>h){float t=2.4*sqrt(1.-e*e)/e,z=uHz.x-7.2;w.y=mix(w.y,h,smoothstep(z-t-1.5,z-.5,dp));}}',
    lib: LIB + SKYKIT + PANO + DABS + cloudBank() + `
float bandN(float x,float s){return nz(vec2(x*.3333,s))*.65+nz2(vec2(x,s*3.+4.))*.35;}
/// one table mountain standing on the plain. p: x from its middle, y above its foot; w half width, h height, t height where the cliff meets the talus
void mesa(inout vec4 c,vec2 p,float w,float h,float t,float sd,float lit){float hh=h+(nz(vec2(p.x*.5+sd,7.))-.5)*.35-(nz2(vec2(p.x*1.7,sd))-.5)*.22-smoothstep(w*.35,w,abs(p.x))*.16*h;if(p.y>hh+.05||p.y<-.4)return;
 float n=(nz(vec2(p.y*.8+sd,sd*3.))-.5)*1.3+(nz2(vec2(p.y*2.3,sd))-.5)*.5;float a=abs(p.x)-w-n-(hh-p.y)*.28;
 float tal=max(t-p.y,0.)*2.3,ft=smoothstep(-.12,.10,p.y+(nz(vec2(p.x*.9,sd+3.))-.5)*.5);float in_=smoothstep(.06,-.04,a-tal)*smoothstep(.05,-.02,p.y-hh)*ft;if(in_<=0.)return;
 float str=nz(vec2(p.x*2.4+p.y*.5+sd,p.y*.35))*.6+nz2(vec2(p.x*6.+sd,p.y*.8))*.4,sh=smoothstep(.40,.62,str+(p.x>w*.45?.16:-.05)*(lit>.5?1.:-1.)*.6);
 vec3 f=lit>.5?mix(${C('#d99a76')},${C('#a4604a')},sh):mix(${C('#9c5f4c')},${C('#633c3c')},sh);f=mix(f,f*.72,smoothstep(.55,.62,nz(vec2(p.x*.4,p.y*5.+sd)))*.5);
 vec3 tl=lit>.5?mix(${C('#cf9068')},${C('#b8785a')},smoothstep(.4,.6,nz(p*vec2(1.2,2.)))):mix(${C('#7a5a56')},${C('#8f6a5a')},smoothstep(.45,.6,nz(p*vec2(1.2,2.))));
 vec3 m=mix(tl,f,smoothstep(-.08,.10,p.y-t-(str-.5)*.5));float tp=smoothstep(.26,.10,hh-p.y+(nz(vec2(p.x*1.5,sd))-.5)*.22);m=mix(m,lit>.5?${C('#dba07a')}:${C('#c98a66')},tp);c=vec4(mix(c.a>0.?c.rgb:m,m,in_),max(c.a,in_));}
/// scrub on the plain: x coverage, y light
vec2 scrub(vec2 p,vec2 cell,float th){vec2 g=p/cell,i=floor(g);i.x=mod(i.x,96./cell.x);vec3 h=hash32(i+vec2(5.,31.));vec2 d=(fract(g)-.5-(h.xy-.5)*.55)*cell;float r=cell.y*(.22+.3*h.z);d.y*=1.25;float l=length(d)+(nz2(p*4.)-.5)*r*.9;return vec2(step(th,h.z)*smoothstep(r,r*.75,l),sat(.5+(d.y-d.x)/r*.6));}
/// river winding to the horizon: x coverage, y across
float river(float x,float d){float a=mix(12.4,11.3,smoothstep(.2,.55,d));a=mix(a,9.9,smoothstep(.45,1.2,d));a=mix(a,10.4,smoothstep(1.25,1.9,d));a=mix(a,9.2,smoothstep(1.9,3.,d));a+=(nz(vec2(d*1.5,3.))-.5)*.5;float w=.06+.42*d+1.4*smoothstep(1.7,2.7,d);return 1.-smoothstep(w-.10,w+.04,abs(rel(x,a)));}
/// far country below and just above the horizon, in sky units with depth measured from the horizon at the usual tilt
vec4 pano(vec2 q){float el=elev();vec2 q1;if(q.y>3.2)return vec4(0);{vec2 dS=vec2(1.5,11.);vec2 u=vec2(q.x,q.y>0.?q.y:q.y*.5807/el)*dS+(vec2(nz(q*.5),nz2(q*.5))-.5)*vec2(0.,2.);vec4 D=dabs(u,144.);vec2 o=(D.xy-u)/dS*vec2(.38,.6);q1=q+vec2(o.x,q.y>0.?o.y:o.y*el/.5807)*.45;q+=vec2(o.x,q.y>0.?o.y:o.y*el/.5807);}float y=q.y>0.?q.y:q.y*.5807/el,d=-y;vec4 o=vec4(0);float hz=.14+.30*bandN(q.x,3.)*smoothstep(0.,1.,1.);
 float y1=q1.y>0.?q1.y:q1.y*.5807/el;if(y>3.2)return o;float cov=smoothstep(.02,-.04,y-hz*.55);vec3 c=mix(${C('#a87a72')},${C('#c08a72')},smoothstep(.35,.6,bandN(q.x*2.,8.)));
 float g1=smoothstep(.12,.22,d+(bandN(q.x,5.)-.5)*.35);vec2 u=vec2(q.x,d);float n=nz(vec2(q.x*.6667,d*3.2))*.6+nz2(vec2(q.x*2.,d*7.))*.4;
 vec3 pl=mix(${C('#cf9f74')},${C('#dcb285')},smoothstep(.40,.60,n));pl=mix(pl,${C('#b98a63')},smoothstep(.56,.66,nz(vec2(q.x*.8333+4.,d*5.)))*.7);pl=mix(pl,${C('#a59a62')},smoothstep(.52,.64,nz2(vec2(q.x*.5,d*4.+8.)))*.55);c=mix(c,pl,g1);
 c=mix(c,${C('#b0786a')},smoothstep(.35,.45,d+(bandN(q.x,11.)-.5)*.6)*smoothstep(.75,.6,d+(bandN(q.x,12.)-.5)*.4)*smoothstep(.45,.55,bandN(q.x*.5,14.))*.8);
 vec2 s1=scrub(vec2(q.x,d),vec2(.75,.24),.62)*vec2(smoothstep(.50,.56,nz2(vec2(q.x*.5,d*1.6+3.))),1.);c=mix(c,mix(${C('#5e5f3c')},${C('#8b8a52')},s1.y),s1.x*smoothstep(.7,1.1,d)*.85);
 float rv=river(q.x,d)*smoothstep(.12,.2,d);vec3 wc=mix(${C('#a3a898')},${C('#87906c')},smoothstep(.2,2.4,d));wc=mix(wc,${C('#d6d3bd')},smoothstep(.60,.70,nz(vec2(q.x*1.5,d*9.)))*.6);float rb=river(q.x,d-.05)*1.;c=mix(c,${C('#8a5a44')},sat(river(q.x,d+.09)-rv)*.7*smoothstep(.3,.6,d));c=mix(c,wc,rv);
 // a dark reach of water below the left mesa
 float lk=hump(rel(q.x,2.6),-3.6,3.2,.7)*smoothstep(.14,.0,abs(d-2.72-.12*rel(q.x,2.)+(nz(vec2(q.x*.8333,2.))-.5)*.3)-.34);c=mix(c,mix(${C('#566052')},${C('#858d6e')},smoothstep(-.4,.9,rel(q.x,3.4)+(n-.5)*2.)),lk);
 if(y<hz*.55+.05||cov>0.)o=vec4(c,cov);
 mesa(o,vec2(rel(q1.x,29.2),y1+1.75),7.6,2.02,1.05,3.,1.);mesa(o,vec2(rel(q1.x,-2.6),y1+2.45),5.1,2.68,1.25,1.,0.);
 mesa(o,vec2(rel(q1.x,47.),y1+1.1),4.2,1.9,.7,5.,1.);mesa(o,vec2(rel(q1.x,56.5),y1+1.6),1.5,3.1,1.2,7.,1.);mesa(o,vec2(rel(q1.x,60.8),y1+1.3),.8,2.7,1.1,8.,1.);mesa(o,vec2(rel(q1.x,70.),y1+1.9),6.,2.5,1.2,9.,0.);mesa(o,vec2(rel(q1.x,82.),y1+1.),2.6,1.7,.6,11.,0.);
 return o;}
/// where the land around the river gives way to the painted plain. A low bluff stands along that line, so the river runs out of sight behind it;
/// it is left open where the painted river comes down to meet the real one in the front view. d: distance below the horizon at the usual tilt, c: the near ground
vec3 join(vec3 c,vec2 q,float d,vec2 w){if(d>5.2)return c;float x=q.x,tn=abs(sin(uView.x*.5+.3926991)),op=mix(hump(rel(x,12.),-15.,15.,2.5),0.,smoothstep(.10,.34,tn));
 float a=nz(vec2(x*.25,31.)),b=nz2(vec2(x*.6667,37.)),r=nz(vec2(x*2.,d*2.+3.))-.5,hh=smoothstep(.28,.72,nz(vec2(x*.1667,43.))),e=3.05+1.0*(a-.5)+.45*(b-.5)+.35*(.5-hh)+r*.10,h=(.10+1.02*hh+.34*(b-.5)+.16*step(.5,nz(vec2(x*.8333,47.))))*(1.-op);
 vec4 pn=pano(q);vec3 far=mix(c,pn.rgb,pn.a);vec3 soft=mix(c,far,smoothstep(3.55,2.9,d+(nz(w*.7)-.5)*.6));if(op>.995)return soft;
 // sunlit top, streaked face in shade, scree and brush at its foot
 float k=d-e,v=k/max(h,.02),st=nz(vec2(x*1.3333+k*.5,k*.5+5.))*.62+nz2(vec2(x*4.,k*1.1))*.38;vec3 tp=mix(${C('#cf8f62')},${C('#dda877')},smoothstep(.4,.6,nz(vec2(x*.8333,d*3.))));
 vec3 fc=mix(${C('#bd7049')},${C('#8a4836')},smoothstep(.42,.60,st+(v-.4)*.24));fc=mix(fc,${C('#683430')},smoothstep(.56,.68,nz2(vec2(x*1.6667+k,3.+k*.4)))*.8);fc=mix(fc,${C('#d08a5c')},smoothstep(.13,.05,v+(st-.5)*.2));
 vec3 ft=mix(c,mix(${C('#8a4c36')},${C('#b9744c')},smoothstep(.4,.6,st)),.85);
 vec3 o=far;float t=k+.42+.30*(a-.5);o=mix(o,tp,smoothstep(-.12,.12,t+r*.35));o=mix(o,fc,smoothstep(-.03,.03,k));float fo=k-h-(st-.5)*.16;o=mix(o,ft,smoothstep(-.05,.05,fo));o=mix(o,c,smoothstep(.0,.26,fo-.06-.20*nz(vec2(x*1.5,51.))));
 vec2 s=scrub(vec2(x,k-h),vec2(.6667,.30),.55);o=mix(o,mix(${C('#4b4a2c')},${C('#8b8450')},s.y),s.x*smoothstep(-.12,.0,k-h)*smoothstep(.42,.25,k-h)*step(.45,nz(vec2(x*.5,57.))));
 return mix(o,soft,op);}`,
    sky: `vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5)return mix(${C('#c9c4b2')},${C('#a9b4ba')},smoothstep(.0,.6,rd.y));vec2 q=skyQ(uv);vec2 P=toPic(q,4.48);float sx=(uv.x-.5)*uView.z*uView.w;
 vec3 c=mix(${C('#c9c1ab')},${C('#b2b5ad')},smoothstep(.2,3.4,q.y));c=mix(c,${C('#9ba7ae')},smoothstep(2.5,7.5,q.y+sx*.28+(nz(q*vec2(.3333,.7))-.5)*3.));c=mix(c,${C('#8fa3b1')},smoothstep(.50,.66,nz(q*vec2(.3333,.55)+vec2(0.,4.)))*smoothstep(1.5,5.,q.y+sx*.2)*.6);c=mix(c,${C('#bab7a9')},smoothstep(2.,-12.,sx)*.55);
 // strokes: a warped grid of dabs, colour taken at each one's middle
 vec2 sw=(vec2(nz(q*.3333),nz2(q*.3333))-.5)*vec2(3.2,3.6)+(vec2(nz(q*.8333+3.),nz2(q*.8333))-.5)*1.1;vec2 dS=vec2(1.5,4.4);vec4 D=dabs(q*dS+sw*dS*.55,144.);vec2 o=(D.xy-q*dS-sw*dS*.55)/dS;float rk=D.z-.5;
{float cb=(q.y*3.1+nz(q*vec2(.3333,.5))*7.+nz2(q*.8333)*1.6),l=abs(fract(cb)-.5)*2.,on=smoothstep(.46,.66,nz(q*vec2(.5,.7)+vec2(0.,11.)));c*=1.-.06*smoothstep(.82,1.,l)*on;c*=1.+.03*smoothstep(.6,.8,l)*smoothstep(.95,.8,l)*on;}
 c*=1.+rk*.045;c=mix(c,${C('#dcd3bf')},smoothstep(.42,.5,rk)*.3*smoothstep(.50,.64,nz2(q*vec2(.3333,.6)+3.)));
 {float s0=smoothstep(.66,.74,nz(vec2(q.x*.5+q.y*.25,q.y*1.5+q.x*.3333)+7.))*smoothstep(3.5,5.5,q.y)*smoothstep(.45,.6,nz2(q*.3333+2.));c=mix(c,${C('#d9ceb9')},s0*.75);}
 vec2 drift=vec2(uTime*.012,0.),oP=vec2(o.x,-o.y)*.553;vec2 w1=(vec2(nz(q*.8333+3.),nz2(q*.8333))-.5)*.34,w2=(vec2(nz2(q*2.5),nz(q*2.5+4.))-.5)*.10;
 float f0=bank(P+drift+w1+w2),f=f0;if(f0>-.14){f=mix(f0,bank(P+drift+w1+oP*.6),.45);vec2 n=cbN;float U=cbU;f+=(bil(q*1.3333)-.32)*.12+rk*.10;
  if(f>-.05){float L=dot(normalize(vec3(n,.55)),normalize(vec3(-.42,-.72,.50)))*.62+(U-.5)*.72+(nz((q+o)*vec2(.5,.65)+n*.4+9.)-.5)*.95+rk*.24;
  vec3 k=mix(${C('#c0a793')},${C('#cfb394')},smoothstep(-.5,-.2,L));k=mix(k,${C('#d2b590')},smoothstep(-.12,.02,L));k=mix(k,${C('#dcc49e')},smoothstep(.12,.22,L));k=mix(k,${C('#e6d4b4')},smoothstep(.32,.42,L));k=mix(k,${C('#ecdfc6')},smoothstep(.55,.66,L));k=mix(k,${C('#b9aca4')},step(.18,rk)*smoothstep(.1,-.4,L)*.45);{float cb=f0*9.+nz(q*vec2(.8333,1.1)+2.)*3.2+nz2(q*2.5)*.8,l=abs(fract(cb)-.5)*2.,on=smoothstep(.38,.60,nz2(q*vec2(.6667,.8)+vec2(0.,5.)));k*=1.-.13*smoothstep(.80,1.,l)*on;k*=1.+.06*smoothstep(.55,.8,l)*smoothstep(.95,.8,l)*on;}
  c=mix(c,k,smoothstep(-.015,.045,f));}}
 c=mix(c,${C('#d9cfb6')},exp(-max(q.y,0.)*1.7)*.55);
 vec4 p=pano(q);return mix(c,p.rgb,p.a);}`,
    surface: `
/// sandstone: varnish streaks, thin strata, blocks
vec3 sandstone(vec2 l,vec3 w,vec3 gn,float t){float v=nz(vec2(l.x*1.7,l.y*.33))*.55+nz2(vec2(l.x*4.3+3.,l.y*.8))*.45,h=nz(vec2(l.x*.22+7.,l.y*2.6)),b=nz3(w*.9+4.,gn);
 vec3 c=mix(${C('#b9603c')},${C('#d88455')},smoothstep(.36,.62,b*.6+v*.4));c=mix(c,${C('#a34b32')},smoothstep(.52,.66,v)*.75);c=mix(c,${C('#86483a')},smoothstep(.60,.72,nz(vec2(l.x*.9+11.,l.y*.28)))*.6);c=mix(c,${C('#e0a06f')},smoothstep(.60,.72,h)*.5);c=mix(c,c*.62,smoothstep(.70,.76,nz2(vec2(l.x*.16,l.y*3.7+t*9.)))*.55);return c;}
vec3 plaster(vec3 w,vec3 gn,vec2 l,float red){float n=nz3(w*1.1,gn),m=nz3(w*3.7+5.,gn);vec3 c=red>.5?mix(${C('#a04a32')},${C('#b9603f')},smoothstep(.35,.62,n)):mix(${C('#dfbd92')},${C('#f5e0bb')},smoothstep(.34,.56,n*.7+m*.3));c=mix(c,red>.5?${C('#c98058')}:${C('#d3a97c')},smoothstep(.62,.72,m)*(red>.5?.55:.35));return c;}
/// woven rug: borders, stepped diamond, stripes
vec3 rugC(vec2 u,float asp,float k){vec2 q=vec2((u.x-.5)*asp,u.y-.5);float e=min(min(u.x,1.-u.x)*asp,min(u.y,1.-u.y));vec3 R=mix(${C('#8f2a20')},${C('#a5452c')},step(.45,k)),D=${C('#33201f')},Cr=${C('#dcb98c')},O=${C('#c4733c')};vec2 g=floor(q*22.)/22.;float d=abs(g.x)/asp*1.25+abs(g.y)*1.15;vec3 c=R;
 c=mix(c,D,step(d,.46));c=mix(c,O,step(d,.38));c=mix(c,D,step(d,.29));c=mix(c,Cr,step(d,.21));c=mix(c,R,step(d,.12));if(k>.55)c=mix(R,mix(D,Cr,step(.5,fract(q.x*5.+floor(q.y*20.)*.1))),step(.55,fract(u.y*5.5)));
 c=mix(c,Cr,step(e,.115)*step(.085,e));c=mix(c,D,step(e,.085));c=mix(c,mix(R,O,step(.5,fract((u.x*asp+u.y)*13.))),step(e,.055));return c;}
void surface(P p,inout S s){vec3 w=p.w;vec2 tq=tri2(w,p.gn);vec2 dS=p.gn.y>.6?vec2(2.7,4.6):vec2(4.2,2.3);vec4 D=dabs(tq*dS+(vec2(nz(tq*1.1),nz2(tq*1.1))-.5)*1.6,1e5);vec2 dl=D.xy/dS-tq-(vec2(nz(tq*1.1),nz2(tq*1.1))-.5)*1.6/dS;vec3 w0=w;
 float rk=D.z;bool stone=p.m==M_WALL||p.m==M_TRIM||p.m==M_ROCK||p.m==M_F||p.m==M_HILL||p.m==M_GROUND||p.m==M_A||p.m==M_B;if(stone){p.l.xy+=dl;w+=p.gn.y>.6?vec3(dl.x,0.,dl.y):abs(p.gn.x)>abs(p.gn.z)?vec3(0.,dl.y,dl.x):vec3(dl.x,dl.y,0.);s.n=normalize(s.n+(hash32(vec2(rk*311.,rk*77.))-.5)*(p.m==M_A?.2:p.m==M_WALL?.26:.40));}
 float n=nz3(w*1.3,p.gn),m=nz3(w*4.1+7.,p.gn);
 if(p.m==M_WALL||p.m==M_TRIM){bool tw=p.m==M_WALL;s.alb=sandstone(p.l.xy,w,p.gn,p.tint);if(tw&&p.gn.y<.6){vec2 q=p.l.xy+(vec2(nz(p.l.xy*.8+3.),nz2(p.l.xy*.8))-.5)*.55;vec4 b=bricks(q+vec2(0.,.4),vec2(1.25,.95),.6);float on=smoothstep(.40,.56,nz(p.l.xy*.6+9.));s.alb*=1.-.55*smoothstep(.045,.0,b.x)*on;s.alb*=.90+.22*b.y;s.n=normalize(s.n+(hash32(vec2(b.y*97.,3.))-.5)*.22);}s.alb*=.88+.24*rk;s.alb=mix(s.alb,${C('#8a4a48')},step(.90,rk)*.35);if(!tw)s.alb=mix(s.alb,${C('#c26a44')},.35);float v1=step(.5,p.tint),H=(p.tint-.5*v1)*40.;
  if(tw){float yl=nz(vec2(p.l.x*.9,p.l.y*.6)+3.);// ochre band under the upper ledge, plastered skin round the lower rooms
   if(H>6.){s.alb=mix(s.alb,mix(${C('#d59a62')},${C('#e2b47c')},m),smoothstep(.16,.05,abs(p.l.y-H*mix(.685,.63,v1))-.10+(yl-.5)*.5)*.8);float pl=smoothstep(.44,.56,yl+.30*smoothstep(3.6,2.2,p.l.y)-.35*smoothstep(3.4,4.4,p.l.y)-.02+v1*step(p.gn.x,-.4)*smoothstep(3.4,3.9,p.l.y)*(1.-smoothstep(H*.585,H*.615,p.l.y))*1.2);s.alb=mix(s.alb,mix(${C('#cf8d5c')},${C('#e3b483')},smoothstep(.35,.6,m)),pl*.75);}
   if(p.aux>.12){s.alb=mix(mix(${C('#b9672f')},${C('#d98d4c')},m)*(.8+.4*rk),s.alb,step(.5,1.-v1)*step(H,6.)*.6);if(p.gn.y>.6)s.alb=${C('#d9ab7a')};}}
  if(p.gn.y>.55)s.alb=mix(s.alb,mix(${C('#d79468')},${C('#e9b487')},n)*(tw?vec3(1.):vec3(.90,.78,.70)),smoothstep(.55,.8,p.gn.y)*.9);}
 else if(p.m==M_A||p.m==M_B){s.alb=plaster(w,p.gn,p.l.xy,p.m==M_B?1.:0.);if(p.m==M_A&&p.aux<.5){float br=smoothstep(.70,.75,nz(p.l.xy*1.3+3.)+.42*smoothstep(.60,-.1,p.l.y))*step(p.gn.y,.5);vec4 b=bricks(p.l.xy,vec2(.26,.11),.3);s.alb=mix(s.alb,mix(${C('#a9573a')},${C('#c9744d')},b.y)*mix(.55,1.,smoothstep(.0,.02,b.x)),br);}if(p.aux>.12&&p.aux<.3)s.alb=mix(s.alb,${C('#c98042')},.6);if(p.aux>.6)s.alb=mix(s.alb,${C('#c99767')},.5);s.alb*=.90+.2*rk;}
 else if(p.m==M_C){float g=grain(vec2(p.l.x*9.,p.l.y*2.));s.alb=mix(${C('#1f7f78')},${C('#4fb3a2')},sat(p.tint*.6+g*.6-.1));s.alb=mix(s.alb,${C('#1b5d5c')},smoothstep(.6,.75,m)*.5);}
 else if(p.m==M_D)s.alb=rugC(p.l.xy,max(p.l.z,.2),p.tint);
 else if(p.m==M_CLOTH)s.alb=p.tint<.35?${C('#8c9a7c')}:p.tint<.7?${C('#d8bd8d')}:${C('#a98a5c')};
 else if(p.m==M_E)s.alb=mix(${C('#a8452a')},${C('#c9693f')},p.tint);
 else if(p.m==M_F){s.alb=p.tint>.89?mix(${C('#e6cba4')},${C('#f2e0bf')},n):mix(${C('#a9573d')},${C('#cd8159')},sat(p.tint*.6+n*.5));float st=nz(vec2(dot(w.xz,vec2(.3)),w.y*5.));s.alb*=.86+.28*st;s.alb=mix(s.alb,${C('#e2ae82')},smoothstep(.6,.9,p.gn.y)*.45);}
 else if(p.m==M_ROOF)s.alb=mix(${C('#a84a30')},${C('#cc7a4e')},sat(p.tint*.7+n*.5-.1))*mix(.6,1.,smoothstep(.0,.25,p.l.y));
 else if(p.m==M_WOOD){float g=grain(vec2(p.l.x*2.+p.l.y*7.,p.l.z*1.6+p.l.x*5.));s.alb=mix(${C('#6a4530')},${C('#b58a62')},sat(g*.5+p.tint*.6));s.alb=mix(s.alb,${C('#d6ae84')},smoothstep(.6,.95,p.gn.y)*.6);s.alb*=1.-.5*p.aux;}
 else if(p.m==M_FIBER)s.alb=mix(${C('#b08a5c')},${C('#ecd0a0')},sat(p.tint*.6+.4*sin(p.l.y*90.)*.5+.2));
 else if(p.m==M_METAL)s.alb=${C('#8a6a3a')};
 else if(p.m==M_GLASS)s.alb=mix(${C('#24110f')},${C('#3b1d16')},p.tint);
 else if(p.m==M_PATH){s.alb=mix(${C('#cd9a6b')},${C('#e3b687')},smoothstep(.35,.6,n));}
 else if(p.m==M_GROUND){float f=fb(w.xz*1.1);s.alb=mix(${C('#bf7a50')},${C('#d99b6b')},smoothstep(.34,.60,f));s.alb=mix(s.alb,${C('#e6b484')},smoothstep(.56,.66,nz2(w.xz*vec2(1.4,1.9)))*.6);s.alb=mix(s.alb,${C('#a7603f')},smoothstep(.60,.70,nz(w.xz*2.3+5.))*.45);s.alb=mix(s.alb,${C('#9b5a3c')},smoothstep(-.06,-.2,w.y)*.7);s.alb*=.86+.28*rk;}
 else if(p.m==M_ROCK){vec2 q=tri2(w,p.gn);float f=nz(q*vec2(1.3,.6))*.6+nz2(q*vec2(3.1,1.4))*.4;s.alb=mix(${C('#a4583c')},${C('#d08a5e')},smoothstep(.34,.62,f*.55+p.tint*.45));s.alb=mix(s.alb,${C('#8a4c40')},smoothstep(.52,.74,nz(q*vec2(.9,.3)+8.))*.35);s.alb=mix(s.alb,${C('#e0a679')},smoothstep(.6,.9,p.gn.y)*.7);s.alb=mix(s.alb,${C('#7d6a35')},smoothstep(.62,.76,nz2(q*.9+2.))*smoothstep(-.3,.4,p.gn.y)*.35);s.alb=mix(s.alb,${C('#6b4a3c')},smoothstep(.55,.0,w.y-uWater)*.6);s.alb*=.87+.26*rk;s.alb*=.86+.28*p.tint;}
 else if(p.m==M_HILL){if(gl_FragCoord.y/uRes.y>uView.y+.004)discard;float f=fb(w.xz*.55),b=p.l.y;if(p.tint>.96){s.alb=mix(${C('#5e2f28')},${C('#7d4234')},sat(n*1.3-.2));}else if(p.tint>.7){s.alb=mix(${C('#b06a48')},${C('#d99a6c')},sat(n*1.3-.2));}else{s.alb=mix(${C('#bd7a50')},${C('#d49b6c')},smoothstep(.36,.58,f));s.alb=mix(s.alb,${C('#e0b081')},smoothstep(.57,.66,nz2(w.xz*vec2(.5,.8)+3.))*.55);s.alb=mix(s.alb,${C('#a9a064')},smoothstep(.50,.62,nz(w.xz*.33+9.))*smoothstep(1.2,3.,b)*.22);s.alb=mix(s.alb,${C('#b5714c')},smoothstep(.95,.75,p.gn.y)*.85);s.alb=mix(s.alb,${C('#7f4d38')},smoothstep(.55,.1,w.y-uWater)*.8);s.alb*=.90+.2*rk;s.alb=mix(s.alb,mix(${C('#552a22')},${C('#7d4334')},smoothstep(.2,.9,rk)),smoothstep(.02,.30,p.l.z));}}
 else if(p.m==M_LEAF){float id=p.l.z;if(p.aux>.7&&p.tint-2.*step(1.5,p.tint)<.11)id=-1.;if(p.tint>1.5){if(-skyQ(gl_FragCoord.xy/uRes).y*.5807/elev()<4.4)discard;p.tint-=2.;}float t=sat(p.tint*.5+n*.35+.3*sat(p.gn.y)-p.aux*.5);if(id<-.5)s.alb=mix(${C('#4d4a2c')},${C('#6f6a40')},n);else if(id>7.5&&id<8.5){float e=abs(p.l.x)*2.;s.alb=mix(${C('#46593f')},${C('#a2ac80')},sat(t+.25-.5*p.l.y*.5));s.alb=mix(s.alb,${C('#c5c493')},smoothstep(.7,.95,e)*.6);}else if(id>8.5)s.alb=mix(${C('#77754a')},${C('#cfc692')},sat(t*1.2))*(.85+.3*p.tint);else if(id>4.5&&id<5.5)s.alb=mix(${C('#3f4424')},${C('#7f8440')},t);else s.alb=mix(${C('#77703a')},${C('#b5a75e')},t);}
 else if(p.m==M_WATER)s.alb=vec3(1);
 else s.alb=${C('#c98a5c')};
}`,
    shade: `vec3 shade(P p,inout S s){
 if(p.m==M_WATER){vec2 w=p.w.xz,q=camQ(w),sh=shore(w);float hz=toHz();vec2 sq=skyQ(gl_FragCoord.xy/uRes);float d=hz*.5807/elev();float far=length(w-uShoreC.xy);
  // current: paint dragged along the banks, turning with them
  vec2 fl=shoreDir(w);float y=sh.y+(nz(w*.35)-.5)*1.3,al=dot(w,vec2(-fl.y,fl.x));vec2 wq=w+(vec2(nz(w*.22+uTime*.012),nz2(w*.22))-.5)*3.;
  vec2 fs=vec2(dot(wq,vec2(.55,.30))-uTime*.10,y)*vec2(1.3,3.6);vec4 D=dabs(fs,1e5);vec2 fo2=(D.xy-fs)/vec2(1.3,3.6);float rk=D.z,yd=y+fo2.y;vec2 wd=wq+fo2.x*vec2(1.4,.76);
  float st=nz(vec2(yd*2.4+nz2(w*.5)*1.2,dot(wd,vec2(.6,.35))*.55-uTime*.10))*.45+nz2(vec2(yd*6.,dot(wd,vec2(.6,.35))*1.2-uTime*.14))*.25+rk*.32;
  vec3 c=mix(${C('#525c35')},${C('#738052')},smoothstep(.36,.62,st));float big=nz(w*.16+vec2(3.,uTime*.01));c=mix(c,${C('#575c34')},smoothstep(.45,.62,big)*.6);c=mix(c,${C('#8c9170')},smoothstep(7.,2.6,hz)*.75);c*=mix(1.,.86,smoothstep(8.,15.,hz));
  c=mix(c,${C('#56655a')},smoothstep(.55,.70,nz2(w*vec2(.4,.5)+vec2(uTime*.02,9.)))*.35);
  vec2 off=vec2(nz(q*vec2(1.1,2.2)+uTime*vec2(.05,.10))-.5,nz2(q*vec2(1.1,2.2)-uTime*.06)-.5)*vec2(.05,.05);vec3 m=(mirror(off)*.4+mirror(off*1.7+vec2(0.,.012))*.35+mirror(off*.6-vec2(.004,.010))*.25);
  float isC=smoothstep(.03,.22,length(m-${C('#c0bdb2')}));float rf=isC*smoothstep(7.,.4,sh.x)*smoothstep(.30,.60,st+.12);float sd=smoothstep(.66,.30,p.sh+(nz(w*1.5)-.5)*.35);
  c=mix(c,m*vec3(.85,.78,.62)+vec3(.02,.03,.015),rf*mix(.5,.22,sd));
  c=mix(c,mix(mix(${C('#2b2a20')},${C('#40433a')},smoothstep(.42,.66,st*.7+nz(q*vec2(.5,1.6))*.3)),mix(${C('#465357')},${C('#6d7b7c')},smoothstep(.40,.64,st)),smoothstep(.6,2.2,sh.x+(nz(w*.4)-.5)*2.)*smoothstep(12.,7.5,hz)),sd*.92);c=mix(c,${C('#3d3a28')},smoothstep(1.1,.05,sh.x+(nz(w*1.7)-.5)*.9)*.55);
  // pale ridges of foam where the river turns, thin and curling
  float ln=smoothstep(.72,.80,nz(vec2(y*5.+nz(w*.9)*1.4,dot(wq,vec2(.6,.35))*.8-uTime*.12)))*smoothstep(.50,.62,nz2(w*.33+vec2(uTime*.01,4.)));c=mix(c,${C('#ccc9ac')},ln*.7*mix(1.,.22,sd));{float wl=smoothstep(.10,.04,abs(D.y-fs.y)*.5+.12*nz(w*3.))*step(.76,rk)*smoothstep(.44,.56,nz(w*.3+vec2(3.,uTime*.02)));c=mix(c,${C('#dfdac4')},wl*mix(.9,.3,sd));}
  float fo=surf(w,sh.x,.30)*smoothstep(.44,.60,nz2(w*.85+uTime*.03));c=mix(c,${C('#e2dcc4')},fo*.75*mix(1.,.45,sd));
  c=mix(c,mix(${C('#c48a5e')},${C('#dcae80')},smoothstep(.35,.62,nz(w*.55)*.7+rk*.3)),smoothstep(24.5,26.5,far+(nz(w*.4)-.5)*2.));
  return join(c,sq,d,w);}
 if(p.m==M_GLASS)return s.alb*mix(.5,1.,p.sh);
 float nl=dot(s.n,uSun);bool veg=p.m==M_LEAF;if(veg)nl=nl*.7+.28*s.n.y+.08;float wn=nz3(p.w*2.3+3.,p.gn);float dd=nl*p.sh+(wn-.5)*.14*step(.02,nl);
 float lv=smoothstep(.0,.14,dd)*.62+smoothstep(.22,.62,dd)*.38;float up=s.n.y*.5+.5;
 vec3 sT=veg?vec3(.24,.25,.30):p.m==M_A?vec3(.37,.265,.24):p.m==M_C?vec3(.38,.40,.46):p.m==M_ROCK||p.m==M_F?vec3(.20,.145,.17):vec3(.225,.165,.205);
 vec3 shd=s.alb*sT*mix(.80,1.35,up)*mix(.86,1.18,smoothstep(.38,.62,wn));shd+=s.alb*vec3(.20,.085,.03)*(1.-up)*smoothstep(5.,-2.,p.w.y)*.75;shd=mix(shd,shd*vec3(.86,.92,1.35)+vec3(.006,.006,.014),smoothstep(.52,.64,nz3(p.w*.8+9.,p.gn))*.55);
 vec3 lit=s.alb*mix(vec3(.86,.76,.70),vec3(1.10,1.04,.98),smoothstep(.5,1.,lv));vec3 c=mix(shd,lit,smoothstep(0.,.7,lv));c+=s.alb*vec3(.18,.05,.0)*smoothstep(0.,.3,lv)*smoothstep(.85,.35,lv);
 if(p.aux>.12&&(p.m==M_WALL||p.m==M_A))c=mix(c,s.alb*vec3(.80,.62,.50),.55*smoothstep(1.,.2,p.aux));// light bounced into carved rooms
 if(p.m==M_HILL){float d=toHz()*.5807/elev();c=join(c,skyQ(gl_FragCoord.xy/uRes),d,p.w.xz);}
 return c+s.emi;}`,
    haze: `vec3 haze(vec3 c,P p){return c;}`,
    finish: IMPASTO + `vec3 finish(vec2 uv){vec3 c=mix(sample_(uv),textureLod(tRaw,uv,0.).rgb,.35);vec2 px=uv*uRes/uS;
 float br=bristle(uv,2.6,.075);bool sk=isSky(uv);int id=idAt(uv);
 vec3 ln=lines(uv,1.);c=mix(c,c*${S('#6a3428')},max(ln.x*.20,ln.y*.16)*(sk||id==12||id==13?0.:1.));
 c*=1.+(br-.5)*.06;c+=(paperH(px*1.1)-.35)*.022;
 return contrast(satu(c,.95),1.12,.46);}`,
  },
});
