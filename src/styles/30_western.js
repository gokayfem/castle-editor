import { C, S } from '../render/common.glsl.js';
import { defineStyle, DEFAULT, room } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { LIB } from './_glsl.js';
import { SKYKIT } from './_e_lib.js';
import { cloudBank, PANO, DABS, sage, slab, beam, ladder, ground } from './_gb_lib.js';
const { M, TAU, PI, clamp, mix, rng, smooth, noise2, fbm2 } = K;
const STONE = M.TRIM, STAVE = M.A, TIN = M.B, STEEL = M.C, BOARD = M.WALL;

// ---- carpentry ---------------------------------------------------------------------------------------------------
/** Upright board: loc y runs along the grain. Frame: foot at the origin, face +Z. */
const board = (g, w, y0, y1, d, x, z, R, o = {}) => { g.set(o.mat ?? BOARD, R(), o.aux ?? 0); g.with({ p: [x, (y0 + y1) / 2, z], r: [0, 0, R.range(-.008, .008)] }, q => q.box(w, y1 - y0, d, { r: .02, jit: .008, seed: R() * 90, div: [0, Math.max(1, Math.round((y1 - y0) / .8)), 0], loc: [R() * 9, (y0 + y1) / 2, 0], warp: o.point ? p => { const h = (y1 - y0) / 2; if (p[1] > h - .12) p[1] -= Math.abs(p[0]) / w * .16; } : undefined })); };
const bolt = (g, p, r = .035) => { g.set(M.METAL, .3); g.with({ p }, q => q.ball(r, { seg: 5 })); };
const wire = (g, P, r = .015, o = {}) => { g.set(M.METAL, .1, 0); g.tube(P, r, { seg: 3, sub: 1, cap: false, ...o }); };
/** Strand of barbed wire between two points, sagging. */
function barbed(g, a, b, R, sag = .06) { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), at = t => [mix(a[0], b[0], t), mix(a[1], b[1], t) - sag * Math.sin(t * PI), mix(a[2], b[2], t)]; wire(g, K.sample(at, 6), .013); const n = Math.max(1, Math.round(L / .3)); for (let i = 0; i < n; i++) { const p = at((i + .5) / n), e = .055; for (const s of [-1, 1]) wire(g, [[p[0] - e * s, p[1] - e, p[2] - e * .5], [p[0] + e * s, p[1] + e, p[2] + e * .5]], .011); } }
/** Loose coil of barbed wire along x. */
function coil(g, x0, x1, y, z, R) { const L = x1 - x0; if (L < .5) return; const n = Math.max(2, Math.round(L / .40)), ph = R() * 6; const P = K.sample(t => { const a = t * n * TAU + ph, r = .235 + .035 * Math.sin(t * 23 + ph); return [x0 + t * L + .09 * Math.sin(a), y + .20 + Math.sin(a) * r, z + Math.cos(a) * r * .45]; }, n * 11); wire(g, P, .0125); for (let i = 4; i < P.length; i += 13) { const p = P[i], e = .045; wire(g, [[p[0] - e, p[1] - e * .6, p[2]], [p[0] + e, p[1] + e * .6, p[2]]], .010); } }
/** Square timber frame with crossed braces, narrowing upwards: half width b(y). */
function lattice(g, b, H, bays, R, o = {}) {
  const w = o.w ?? .2; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.set(M.WOOD, R()); beam(g, [sx * b(0), .02, sz * b(0)], [sx * b(H), H, sz * b(H)], w, w, { seed: sx + sz * 3, r: .025 }); }
  const cut = (f, y0, y1) => (o.skip || []).some(q => q.f === f && q.y0 < y1 && q.y1 > y0);
  for (let f = 0; f < 4; f++) g.with({ r: [0, f * PI / 2, 0] }, q => { for (let i = 0; i < bays; i++) { const y0 = H * i / bays, y1 = H * (i + 1) / bays, a = b(y0), e = b(y1), k = w * .45; if (i) { q.set(M.WOOD, R()); beam(q, [-a - .16, y0, a + k + .02], [a + .16, y0 + R.range(-.03, .03), a + k + .02], .1, .19, { seed: i + f, r: .018 }); for (const s of [-1, 1]) bolt(q, [s * a, y0, a + k + .08], .03); }
    const ya = y0 + (i ? .14 : .3), yb = y1 - .14; if (cut(f, ya, yb)) continue; for (const s of [-1, 1]) { q.set(M.WOOD, R()); beam(q, [-s * a * .97, ya, a + .02 + s * .035], [s * e * .97, yb, e + .02 + s * .035], .075, .13, { seed: i * 3 + s, r: .015 }); } } });
}
/** Faceted cone of tin sheets. y0 eave, h rise. */
function tinCone(g, r, y0, h, o = {}) {
  const n = o.n ?? 12, R = rng(o.seed ?? 8); for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, am = (a0 + a1) / 2, P = (a, q, y) => [Math.sin(a) * q, y, Math.cos(a) * q], A = P(a0, r, y0), B = P(a1, r, y0 - R.range(-.015, .02)), T = [0, y0 + h, 0]; g.set(TIN, R()); const nn = [Math.sin(am) * h, r * Math.cos(PI / n), Math.cos(am) * h], l = Math.hypot(...nn), N = nn.map(x => x / l);
    const m = 5, id = []; for (let j = 0; j <= m; j++) { const t = j / m * .97; for (const [p, u] of [[A, 0], [B, 1]]) id.push(g.v(p.map((v, k) => mix(v, T[k], t)), N, [u * (1 - t) * r * TAU / n, t * Math.hypot(r, h), i], 0, 0)); } for (let j = 0; j < m; j++) g.quad(id[j * 2], id[j * 2 + 1], id[j * 2 + 3], id[j * 2 + 2]);
    g.set(TIN, .02); g.tube([[A[0] * 1.01, A[1] + .015, A[2] * 1.01], [0, y0 + h + .01, 0]], .022, { seg: 4, sub: 1 }); }
  g.set(TIN, .3, .8); g.lathe([[.02, y0 + .12], [r * .97, y0 - .03], [r * 1.01, y0 - .035], [r * 1.01, y0 + .01]], { seg: n, crease: 20, a0: 0 });
  g.set(TIN, .1); g.lathe([[r * .13, y0 + h * .88], [r * .1, y0 + h * 1.0], [.02, y0 + h * 1.05]], { seg: 10 });
}
/** Wind pump wheel turned toward the usual view. */
function fan(g, y, r, dir = -.72) {
  g.set(M.METAL, .3); g.tube([[0, y - r * 1.55, 0], [0, y, 0]], .045, { seg: 6, sub: 1 }); g.with({ p: [0, y, 0], r: [0, dir, 0] }, q => { q.set(M.METAL, .2); q.with({ p: [0, 0, .1] }, z => z.ball(r * .13, { seg: 8 })); q.tube(K.sample(t => [Math.sin(t * TAU) * r * .42, Math.cos(t * TAU) * r * .42, .1], 18), .013, { seg: 4, sub: 1, cap: false }); for (let i = 0; i < 10; i++) q.with({ p: [0, 0, .1], r: [0, 0, (i + .5) / 10 * TAU], o: 'ZYX' }, z => { z.set(M.METAL, .2); z.tube([[0, 0, 0], [0, r * .4, 0]], .013, { seg: 3, sub: 1 }); z.set(TIN, .35 + .5 * K.hash(i, 4), .4); z.with({ p: [0, r * .68, 0], r: [0, .40, 0] }, s => s.box(r * .30, r * .60, .02, { r: .006, warp: p => { p[0] *= mix(.55, 1.2, (p[1] / (r * .62)) + .5); }, loc: [i, 0, 0] })); }); q.set(M.METAL, .2); q.tube([[0, 0, .06], [0, 0, -r * 1.05]], .018, { seg: 4, sub: 1 }); q.set(TIN, .7, .4); q.with({ p: [0, 0, -r * 1.25] }, z => z.box(.018, r * .42, r * .5, { r: .006 })); });
}
/** Tank deck, rail, barrel. Frame: centre of the deck. */
function tank(g, R, y0, H, Q) {
  const s = R * 1.0, n = 9; g.set(M.WOOD, .3); for (const x of [-.7, 0, .7]) beam(g, [x * s, y0 - .1, -s * 1.12], [x * s, y0 - .1, s * 1.12], .13, .16, { seed: x + 2 }); for (let i = 0; i < n; i++) { g.set(M.WOOD, Q()); beam(g, [-s, y0 + .03, ((i + .5) / n * 2 - 1) * s], [s, y0 + .03, ((i + .5) / n * 2 - 1) * s], s * 2 / n * .94, .07, { seed: i }); }
  for (let f = 0; f < 4; f++) g.with({ r: [0, f * PI / 2, 0] }, q => { q.set(M.WOOD, Q()); beam(q, [-s - .06, y0 - .01, s], [s + .06, y0 - .01, s], .09, .2, { seed: f, r: .02 }); q.set(M.WOOD, Q()); beam(q, [-s, y0 + .46, s - .03], [s, y0 + .46, s - .03], .07, .09, { seed: f + 5, r: .015 }); q.set(M.WOOD, Q()); beam(q, [-s, y0 + .27, s - .03], [s, y0 + .27, s - .03], .045, .07, { seed: f + 9, r: .012 }); for (const x of [-1, -.34, .34]) { q.set(M.WOOD, Q()); K.slab(q, x < -.9 ? .12 : .08, x < -.9 ? .68 : .54, x < -.9 ? .12 : .08, [x * s, y0 + (x < -.9 ? .3 : .25), s - .02], { r: .015 }); } });
  const r = R * .80, h = H - y0; for (let i = 0; i < 24; i++) { const a = (i + .5) / 24 * TAU; g.set(STAVE, Q()); g.with({ p: [Math.sin(a) * (r - .035), y0 + .08 + h / 2, Math.cos(a) * (r - .035)], r: [0, a, 0] }, q => q.box(TAU * r / 24 * .985, h, .08, { r: .012, div: [0, 4, 0], loc: [i * 1.7, h / 2, 0], warp: p => { p[2] += .035 * (1 - (p[1] / h * 2) ** 2); } })); }
  g.set(M.METAL, .5); for (const v of [.12, .5, .86]) { const e = r + .02 + .035 * (1 - (v * 2 - 1) ** 2), y = y0 + .08 + h * v; g.lathe([[e, y - .035], [e + .015, y - .03], [e + .015, y + .03], [e, y + .035]], { seg: 28, vy: true }); }
}
/** Boarded lookout around a hole cut in a timber tower. Origin at the sill, face +Z. */
function hatch(g, z, R) { const W = z.w + .52, y0 = -.3, y1 = z.h + .34, n = Math.max(4, Math.round(W / .19)); for (let i = 0; i < n; i++) { const x = ((i + .5) / n - .5) * W; if (Math.abs(x) < z.w / 2) { board(g, W / n * .96, y0, 0, .06, x, 0, R); board(g, W / n * .96, z.h, y1, .06, x, 0, R); } else board(g, W / n * .96, y0, y1, .06, x, 0, R); } g.set(M.GLASS, .1); K.pane(g, { shape: 'rect', w: z.w, h: z.h, z: -.1 }); casing(g, z); }
function casing(g, { w, h }) { for (const s of [-1, 1]) { g.set(M.WOOD, .6); K.slab(g, .09, h + .1, .07, [s * (w / 2 + .03), h / 2, .06], { r: .015 }); } g.set(M.WOOD, .8); beam(g, [-w / 2 - .14, h + .05, .07], [w / 2 + .14, h + .05, .07], .08, .1); g.set(M.WOOD, .7); beam(g, [-w / 2 - .16, -.05, .09], [w / 2 + .16, -.05, .09], .13, .07); }
const shutter = (g, w, h, R) => { const n = Math.max(2, Math.round(w / .13)); for (let i = 0; i < n; i++) board(g, w / n * .96, .02, h - .02, .04, ((i + .5) / n - .5) * w, 0, R); g.set(M.WOOD, .75); for (const y of [.2, .8]) beam(g, [-w / 2, h * y, .035], [w / 2, h * y, .035], .03, .07); };
/** Raking prop from the wall face to the ground. */
const prop = (g, x, y, R, d = .85) => { g.set(M.WOOD, R()); beam(g, [x, y, .08], [x + R.range(.2, .5), .02, d], .1, .13, { seed: x }); g.set(M.WOOD, R()); K.slab(g, .1, .4, .1, [x + .4, .06, d + .06], { r: .02 }); };

const brush = (g, p, r, R, o = {}) => { // sagebrush: a fan of stubby strokes with ink-dark tips
  const n = o.n ?? Math.round(66 * (r / .5) ** .7), far = o.far ? 2 : 0; g.soft = [...g.world([p[0], p[1] - r * .25, p[2]]), .85]; g.set(M.LEAF, .05 + far, .9, 0); g.with({ p: [p[0], p[1] + r * .3, p[2]] }, q => q.ball(r * .5, { s: [1, .75, 1], noise: .2, freq: 2.4, seed: R() * 9, seg: 8 }));
  for (let i = 0; i < n; i++) { const t = Math.sqrt((i + .5) / n), a = i * 2.39996 + R.range(-.25, .25), th = t * 1.02 + R.range(-.1, .1), l = r * R.range(.80, 1.15) * mix(1, .86, t), e = r * .42 * t; g.set(M.LEAF, R() + far, clamp(t * .3), 0); g.with({ p: [p[0] + Math.sin(a) * e, p[1] + r * .06, p[2] + Math.cos(a) * e], r: [th, a, 0] }, q => q.leaf(l * .20, l, { bend: -.16, cup: .2, nv: 3, nu: 1, shape: v => Math.min(1.1, .35 + 1.15 * v) * (v > .8 ? .55 : 1), id: 11 })); } g.soft = null;
};
const ticks = (g, p, h, R, far = 0) => { g.set(M.LEAF, .5 + far, .6); for (let i = 0; i < 3; i++) g.with({ p, r: [R.range(-.1, .1), R() * .6 - .8, (i - 1) * .42 + R.range(-.1, .1)], o: 'YZX' }, q => q.leaf(.035, h * R.range(.7, 1.1), { bend: 0, cup: 0, nv: 1, nu: 1, shape: v => 1 - v * .8, id: 12 })); };

export default defineStyle({
  id: 'western', n: 30, name: 'Western poster', blurb: 'Timber water towers, a plank stockade and a railway trestle over a dry canyon, printed in ink and halftone.', accent: '#3fb6a8', chrome: { bg: '#f0d8b0', ink: '#2a1610', hi: '#b4522a' },
  horizon: 16.223,
  sun: { az: -127, el: 38, color: '#ffffff', int: 1, soft: .0006 }, amb: { sky: '#ffffff', gnd: '#ffffff', k: 1 }, exposure: 1, tone: 'none',
  post: { ao: { r: .6, k: .42, tint: '#1c0d08' }, mirror: false, paint: null, bloom: 0, fxaa: true },
  land: { rough: .30, dome: .16, tm: 2.42, wm: 3.25, wob: .36, back: .42, reach: 1.0, islet: [2.7, 2.4] },
  metrics: { towerR: 1.18, towerH: 7.0, roofH: .85, towerTop: 2.4, wallH: 3.15, wallT: .5, gateT: .5, gateW: 2.5, gateH: 4.1, bridgeW: 1.35, parapet: .05, gate: { w: 1.62, h: 2.3, shape: 'rect' }, win: { w: .56, h: .62, shape: 'rect' }, slit: { w: .42, h: .55, shape: 'rect' }, door: { w: .86, h: 1.7, shape: 'rect' } },
  kit: {
    prof: (t, a) => mix(.90, .68, t) * (Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5) ** (-1 / 5),
    towerBody(g, c) {
      const { R, H } = c, Q = rng(c.seed * 7 + 1), Hp = Math.max(H * .5, H - 1.85), b = y => R * mix(.90, .68, clamp(y / H)), skip = c.ops.map(o => { const a = o.s * TAU, f = ((Math.round(a / (PI / 2)) % 4) + 4) % 4, z = c.plan.size(o); return { o, z, f, da: a - Math.round(a / (PI / 2)) * PI / 2, y0: o.v - .3, y1: o.v + z.h + .34 }; });
      lattice(g, b, Hp, Math.max(1, Math.round(Hp / 1.72)), Q, { skip: [] }); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.set(STONE, Q()); g.with({ p: [x * b(0), .1, z * b(0)] }, q => q.box(.4, .46, .4, { r: .03, taper: .12, jit: .015, seed: x + z * 3 })); }
      g.set(M.GLASS, .1); g.with({ p: [0, Hp - .62, 0] }, q => q.box(b(Hp) * 1.35, 1.1, b(Hp) * 1.35, { r: .02, div: [3, 1, 3], warp: p => { if (p[1] < 0) { p[1] += .45 * Math.abs(Math.sin(p[0] * 7 + p[2] * 5)); p[0] *= .8; p[2] *= .8; } } }));
      g.set(M.METAL, .5); g.lathe([[.1, -.3], [.1, Hp]], { seg: 9 }); for (let y = 1; y < Hp; y += 1.3) g.lathe([[.1, y - .05], [.15, y - .04], [.15, y + .04], [.1, y + .05]], { seg: 9 });
      g.with({ p: [0, 0, 0], r: [0, PI, 0] }, q => ladder(q, [.3, 0, b(0) + .12], [.3, Hp, b(Hp) + .1], .34));
      for (const s of skip) g.with({ r: [0, s.f * PI / 2, 0] }, q => { const e = b(s.o.v + s.z.h / 2), x = clamp(Math.tan(s.da) * e, -Math.max(0, e - s.z.w / 2 - .18), Math.max(0, e - s.z.w / 2 - .18)); q.with({ p: [x, s.o.v, e + .19], r: [-.03, 0, 0] }, w => hatch(w, s.z, Q)); });
    },
    towerTop(g, c) { const { R, H, kk } = c, Q = rng(17 + c.idx), Hp = Math.max(H * .5, H - 1.85), h = c.m.roofH * kk; tank(g, R, Hp + .1, H, Q); tinCone(g, R * 1.08, H - .02, h, { seed: 3 + c.idx }); fan(g, H + h + .80, .52); },
    roof(g, c) { const { R, H, kk } = c, h = c.m.roofH * kk; tinCone(g, R * 1.12, H, h, { n: 10 }); }, finial(g, c) { const y = c.H + (c.mini ? c.m.roofH * c.kk : 0); fan(g, y + .6, .38); }, eave: 1.1,

    wall(g, c) {
      const { L, h, t, k, m, ops } = c, R = rng(c.seed * 13 + 3), x0 = c.r0 * .82, x1 = L - c.r1 * .82, sz = o => c.plan.size(o), n = Math.max(3, Math.round((x1 - x0) / .31)), w = (x1 - x0) / n, gates = ops.filter(o => o.kind === 'gate').map(o => ({ o, z: sz(o), a: o.u - sz(o).w / 2 - .32, b: o.u + sz(o).w / 2 + .32 })), wins = ops.filter(o => o.kind !== 'gate').map(o => ({ o, z: sz(o), a: o.u - sz(o).w / 2, b: o.u + sz(o).w / 2 }));
      for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * w, top = h - .04 + R.range(-.09, .09), z = R.range(-.012, .012); if (gates.some(q => x > q.a && x < q.b)) continue; const q = wins.find(q => x + w * .3 > q.a && x - w * .3 < q.b); if (q) { board(g, w * .97, -.4, q.o.v, .1, x, z, R); if (q.o.v + q.z.h < top - .1) board(g, w * .97, q.o.v + q.z.h, top, .1, x, z, R, { point: 1 }); } else board(g, w * .97, -.4, top, .1, x, z, R, { point: 1 }); }
      let run = [[x0, x1]]; for (const q of gates) run = run.flatMap(([a, b]) => q.b < a || q.a > b ? [[a, b]] : [[a, q.a], [q.b, b]]).filter(q => q[1] - q[0] > .25);
      for (const [a, b] of run) { const l = b - a; for (const y of [.55, h * .62, h - .42]) { const cut = wins.filter(q => q.o.v < y + .1 && q.o.v + q.z.h > y - .1); let r2 = [[a, b]]; for (const q of cut) r2 = r2.flatMap(([p, e]) => [[p, Math.min(e, q.a)], [Math.max(p, q.b), e]]); for (const [p, e] of r2) if (e - p > .2) { g.set(M.WOOD, R()); beam(g, [p, y, -.12], [e, y + R.range(-.03, .03), -.12], .1, .15, { seed: y }); } }
        for (const s of [1, -1]) for (const [y, z] of [[.1, .24], [.23, .17], [.1, .37]]) { g.set(M.WOOD, R()); beam(g, [a + R() * .2, y, s * z], [b - R() * .2, y + R.range(-.02, .03), s * (z + R.range(-.03, .05))], .1, .1, { seed: y + a, r: .03 }); } for (let x = a + .45; x < b - .2; x += R.range(.9, 1.5)) { g.set(M.WOOD, R()); beam(g, [x, .42, .15], [x + .12, .0, .55], .075, .09, { seed: x }); }
        if (l > 2.2) { const e = R() < .5 ? a + .3 : b - .3, d = e < (a + b) / 2 ? 1 : -1; for (const x of l > 3.4 ? [a + l * .22, b - l * .2] : [e + d * .5]) if (!wins.some(q => x > q.a - .3 && x < q.b + .3)) prop(g, x, h * .60, R); const y = h * .66; if (!wins.some(q => q.o.v + q.z.h > y - .3 && q.a < e + d * 1.3 && q.b > e)) { g.set(M.WOOD, .8); beam(g, [e, y - .1, .1], [e + d * 1.25, y + .12, .1], .06, .17, { seed: 4 }); } }
        coil(g, a + .1, b - .1, h - .06, 0, R); for (let x = a + .5; x < b; x += 1.7) { g.set(M.METAL, .2); g.tube([[x, h - .4, -.1], [x + .03, h + .42, -.12]], .02, { seg: 4, sub: 1 }); } barbed(g, [a, h + .12, -.05], [b, h + .14, -.05], R, .02); }
      for (const q of gates) g.with({ p: [q.o.u, 0, 0] }, z => k.gateFrame(z, c, q.z, R)); for (const q of wins) for (const s of [1, -1]) g.with({ p: [q.o.u, q.o.v, s * .05], r: [0, s < 0 ? PI : 0, 0] }, z => { casing(z, q.z); if (s > 0) for (const e of [-1, 1]) z.with({ p: [e * (q.z.w / 2 + .04), 0, .1], r: [0, -e * .45, 0] }, y => y.with({ p: [e * q.z.w * .25, 0, 0] }, x => shutter(x, q.z.w * .48, q.z.h, R))); });
    },
    gateFrame(g, c, z, R) {
      const { h } = c, w = z.w / 2 + .15, zb = -.9, H = Math.max(h + .35, z.h + .9), post = (x, y1, d, s = .235) => { g.set(BOARD, R(), 0); g.with({ p: [x, (y1 - .5) / 2, d] }, q => q.box(s, y1 + .5, s, { r: .03, jit: .015, seed: x + d * 3, div: [0, 4, 0], loc: [x * 3, 0, 9] })); g.set(M.WOOD, .9); g.with({ p: [x, y1 + .02, d] }, q => q.box(s * .8, .06, s * .8, { r: .02 })); };
      post(-w, H + .12, .1); post(w, H + .2, .1); post(-w, H + .1, zb); post(w, H + .36, -.42); post(w + .33, H + .02, .02, .17);
      const n = Math.max(4, Math.round(z.w / .25)); for (let i = 0; i < n; i++) board(g, z.w / n * .97, z.h + .08, H - .08 + R.range(-.07, .05), .08, ((i + .5) / n - .5) * z.w, .06, R, { point: 1 });
      g.set(M.WOOD, .85); beam(g, [-w - .02, z.h + .06, .2], [w + .02, z.h + .2, .2], .1, .2, { seed: 3 }); g.set(M.WOOD, .4); beam(g, [-w, H - .4, -.02], [w, H - .4, -.02], .08, .14);
      for (const s of [-1, 1]) { for (const y of [z.h * .45, z.h + .1, H - .2]) { g.set(M.WOOD, R()); beam(g, [s * w, y, zb], [s * w, y, .05], .08, .16, { seed: y + s }); } if (s > 0) for (let i = 0; i < 3; i++) g.with({ p: [s * (w + .03), 0, zb * (i + .8) / 3.2], r: [0, PI / 2, 0] }, q => board(q, .26, -.3, H - .35, .06, 0, 0, R)); }
      g.set(M.WOOD, .3); beam(g, [-w, H - .1, zb], [w, H - .06, zb], .1, .16);
      // leaf standing open on the inside
      g.with({ p: [w - .16, 0, zb + .1], r: [0, 1.15, 0] }, q => { const W = z.w * .62, hh = z.h * .97, m = Math.max(3, Math.round(W / .22)); for (let i = 0; i < m; i++) board(q, W / m * .97, .06, hh, .06, -(i + .5) / m * W, 0, R, {}); q.set(M.WOOD, .9); for (const y of [.18, .84]) beam(q, [-W, hh * y, .05], [0, hh * y, .05], .05, .14); q.set(M.WOOD, .8); beam(q, [-W * .95, hh * .2, .055], [-W * .05, hh * .82, .055], .05, .13); });
      for (const [y, d] of [[H + .05, .1], [H - .12, .1]]) barbed(g, [-w, y, d], [w, y + .06, d], R, .05); for (const s of [-1, 1]) for (const y of [H + .04, H - .12]) barbed(g, [s * w, y, .1], [s * w, y + (s > 0 ? .12 : 0), zb], R, .04); barbed(g, [-w, H + .02, zb], [w, H + .2, zb], R, .06);
      for (const s of [-1, 1]) prop(g, s * (w + .25), h * .56, R, .8);
    },
    slitFill: null, slit: null, gatehouse: null, corbels: null, parapet: null, drum: null, flag: null,

    // ---- railway trestle
    arches: 0, spans: null, pier: null,
    deck(g, c) {
      const { L, w, plan, b } = c, R = rng(c.seed + 2), wy = plan.land.water - b.e0, z0 = -1.9, z1 = L + .55, n = Math.round((z1 - z0) / .3); for (let i = 0; i < n; i++) { g.set(M.WOOD, R()); const z = z0 + (i + .5) / n * (z1 - z0), e = R.range(-.04, .04); beam(g, [-w * .55 + e, .0, z], [w * .55 + e, .0, z], .225, .13, { seed: i, r: .02, loc: i * 1.3 }); }
      for (const s of [-1, 1]) { const x = s * w * .34; g.set(M.WOOD, .2, .3); beam(g, [x, -.17, -.2], [x, -.17, L + .2], .18, .22, { seed: s }); g.set(STEEL, .2); g.with({ p: [x, .1, (z0 + z1) / 2] }, q => { q.box(.1, .03, z1 - z0 + .3, { r: .008 }); q.with({ p: [0, .06, 0] }, y => y.box(.03, .1, z1 - z0 + .3, { r: .006 })); }); g.set(STEEL, .9); g.with({ p: [x, .20, (z0 + z1) / 2] }, q => q.box(.10, .05, z1 - z0 + .3, { r: .012 })); }
      const m = Math.max(1, Math.round((L - 1.0) / 1.45)), zs = []; for (let i = 0; i <= m; i++) zs.push(mix(.62, L - .42, i / m)); const H = -.28 - wy, xt = w * .43, xb = w * .60, px = y => mix(xt, xb, clamp((-.28 - y) / H)), y1 = -.28 - H * .47;
      for (const [i, z] of zs.entries()) { g.set(M.WOOD, R()); beam(g, [-w * .62, -.32, z], [w * .62, -.32, z], .17, .18, { seed: i }); for (const s of [-1, 1]) { g.set(M.WOOD, R()); beam(g, [s * xt, -.3, z], [s * xb, wy - .25, z], .17, .17, { seed: i + s * 3, r: .025 }); g.set(M.WOOD, R()); K.slab(g, .13, .44, .13, [s * w * .60, .08, z + .03], { r: .02 }); }
        g.set(M.WOOD, R()); beam(g, [-px(y1) - .16, y1, z + .1], [px(y1) + .16, y1 + .02, z + .1], .08, .15, { seed: i }); for (const s of [-1, 1]) { g.set(M.WOOD, R()); beam(g, [-s * px(y1), y1 + .06, z + .1 + s * .03], [s * xt, -.42, z + .1 + s * .03], .06, .11, { seed: i + s }); g.set(M.WOOD, R()); beam(g, [-s * xb * .97, wy + .12, z + .1 + s * .03], [s * px(y1), y1 - .06, z + .1 + s * .03], .06, .11, { seed: i + s + 4 }); }
        if (i) for (const s of [-1, 1]) { const zp = zs[i - 1]; g.set(M.WOOD, R()); beam(g, [s * (px(y1) + .1), y1 + .04, zp], [s * (px(y1) + .1), y1 + .04, z], .06, .13, { seed: z }); g.set(M.WOOD, R()); const u = i % 2; beam(g, [s * (px(y1) + .09), y1 + .05, u ? zp : z], [s * (xt + .09), -.4, u ? z : zp], .055, .11, { seed: z + 3 }); } }
    },
    rails: null, treadMat: BOARD, floorMat: BOARD, corbelMat: BOARD,
    /** The bridge is a bare track, so stairs and balconies get rough posts and rails. */
    railShort(g, c) { const { L, w } = c, R = rng(c.seed + 9), n = Math.max(1, Math.round(L / .85)); for (const s of [1, -1]) { const x = s * (w / 2 - .07); for (let i = 0; i <= n; i++) { const z = mix(.06, L - .06, i / n); g.set(BOARD, R(), 0); beam(g, [x, -.08, z], [x + R.range(-.015, .015), .78, z], .1, .1, { seed: i }); } for (const [y, d] of [[.72, .1], [.4, .08]]) { g.set(M.WOOD, R(), 0); beam(g, [x + s * .05, y + R.range(-.03, .03), -.05], [x + s * .05, y + R.range(-.03, .03), L + .05], .045, d, { seed: y * 9 }); } } },
    landing(g, c) { const { L, w } = c, R = rng(c.seed + 5); for (let i = 0; i < 5; i++) { g.set(M.PATH, R()); g.with({ p: [R.range(-.4, .7) * w, .02, L + .95 + R() * .7], r: [0, R() * 3, 0] }, q => q.stone(R.range(.16, .28), .045, R.range(.14, .22), { planes: 11, seed: i })); } },

    // ---- mesa
    turfOpt: { droop: .12, out: .10, drip: .5 }, cliffOpt: { w: [.7, 1.5], flare: .42, bevel: .025, drop: .32, split: .55, jit: .04, jz: .50, out: -.06, fit: 1.03, y0: -.10, round: .05 }, boulderOpt: { density: .62, s: [.5, .95], out: .62, bevel: .04, round: .08, planes: 11 },
    dress(g, c) {
      const { land } = c; K.scatter(land, 1.0, 2, (x, z, d, f, r) => { if (d > -.3 || f < .45 || c.onPath(x, z, .35)) return; const y = land.top(x, z), q = r(); if (q < .30) brush(g, [x, y - .02, z], r.range(.30, .46) * (r() < .30 ? 1.8 : 1), r); else if (q < .36) sage(g, [x, y, z], r.range(.24, .42), r, { n: 20, core: .3 }); }); K.scatter(land, .5, 7, (x, z, d, f, r) => { if (d > -.12 || f < .2 || c.onPath(x, z, .05)) return; const y = land.top(x, z), q = r(); if (q < .32) ticks(g, [x, y - .01, z], r.range(.1, .2), r); else if (q < .37) { const s = r.range(.05, .1); g.set(M.ROCK, .6 + r() * .4); g.with({ p: [x, y + s * .2, z], r: [0, r() * 3, 0] }, w => w.stone(s * 1.3, s * .7, s, { planes: 10, seed: r() * 90 })); } });
    },
    envLocal: true, envShore: false,
    env(g, c) {
      const { land, plan } = c, [cx, cz] = plan.c, wy = land.water, near = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), path = (x, z, r) => { for (const b of plan.B.values()) { const vx = b.p1[0] - b.p0[0], vz = b.p1[2] - b.p0[2], t = clamp(((x - b.p0[0]) * vx + (z - b.p0[2]) * vz) / (vx * vx + vz * vz || 1)); if (Math.hypot(x - b.p0[0] - vx * t, z - b.p0[2] - vz * t) < r) return true; } return false; };
      const mound = (x, z, a, d0, rx, ry) => { const u = near(Math.atan2(x - cx, z - cz), a) * Math.hypot(x - cx, z - cz), v = land.dMain(x, z) - d0; return Math.min(1 - Math.hypot(u / rx, v / ry), (land.d(x, z) - 1.4) * .5); };
      const A = (x, z) => mound(x, z, .73, 8.0, 2.7, 2.4), F = (x, z) => A(x, z) + (fbm2(x * .8, z * .8, 2) - .5 + .25) * .2, H = (x, z, b = F(x, z)) => { return wy - .4 + 1.75 * smooth(0, .20, b) + .30 * smooth(.42, .56, b) + noise2(x * 1.3, z * 1.3) * .08; };
      g.set(M.HILL, .5); ground(g, H, F, [cx, cz], 26, .3, { edge: .12, tag: () => 0 });
      { let X = cx; while (land.d(X, cz) < 6.1 && X > cx - 40) X -= .5; const Q = rng(77); for (const [dx, dz, top, r] of [[-1.2, -1.4, 2.8, 2.3], [-.2, 1.6, 2.2, 1.8], [-.9, 4.0, 1.75, 1.8], [-.6, 6.6, .95, 1.6], [.7, -2.6, 1.0, 1.1], [1.1, .2, .75, .9], [.9, 3.0, .6, .9], [-4, 1.2, 2.6, 2.6], [-4.2, 5.2, 1.9, 2.4], [-3.4, 9, 1.3, 2.2], [-5, -3, 2.4, 2.5]]) { const x = X + dx, z = cz + dz; if (path(x, z, r + 1) || land.d(x, z) < r + 1.2) continue; g.set(M.ROCK, 2.35 + Q() * .3, .6); g.with({ p: [x, wy + top / 2 - .4, z], r: [0, Q() * 3, 0] }, q => slab(q, r, top + .8, Q() * 40, { n: 7, tilt: .10, lean: .16, bevel: .05, jit: .05, round: .1 })); if (Q() < .3) sage(g, [x + r * .3, wy + top - .05, z + r * .2], Q.range(.35, .55), Q, { n: 20, core: .2, far: 1 }); } }
      const R0 = 17, cell = .95; for (let j = -R0; j < R0; j += cell) for (let i = -R0; i < R0; i += cell) { const r = rng(K.hash(Math.round(i * 20) + 900, Math.round(j * 20) + 900) * 9973 + 1), x = cx + i + r() * cell, z = cz + j + r() * cell, d = land.d(x, z), q = r(), f = F(x, z); if (d < .35 || f > -.12 && f < .05) continue; const y = f > 0 ? H(x, z, f) : wy, p = mix(.62, .06, smooth(1.0, 4.4, d)); if (path(x, z, .9)) continue; { const px = x - cx, pz = z - cz, a = (px - pz) * .7071 - 2.2, b = -(px + pz) * .7071 - 4.6; if (Math.min(a, b, d * 1.2 - 2.6) > -.6) continue; }
        if (f <= 0 && q < p) { const s = r.range(.05, d < 2 ? .27 : .15) * (r() < .2 ? 1.5 : 1); g.set(M.ROCK, 2.35 + r() * .5); g.with({ p: [x, y + s * .28, z], r: [0, r() * 6, 0] }, w => w.stone(s * 1.35, s * .72, s, { planes: 10, seed: r() * 90, bevel: s * .06, round: .1 })); } else if (q > (x - cx > 10.8 && d > 3 ? .80 : .955) && d > 1.2 || f > .3 && q > .8 && y < wy + 2) sage(g, [x, y - .02, z], r.range(.32, .55), r, { n: 22, core: .3, far: 1 }); else if (q > .90 && Math.hypot(x - cx, z - cz) < 14) ticks(g, [x, y, z], r.range(.12, .22), r, 2); }
    },
    envWater: null,

    // ---- buildings: board walls under shingles and tin
    roundWall: room({ wallMat: BOARD }), hallMat: BOARD, plinth: false, quoins: false, stringcourse: false, tileW: .24, tileOpt: { shape: 'square', lift: .035, thick: .025, jit: .22 }, eaveOut: .34, vergeOut: .24, bargeMat: M.WOOD, drumH: 0,
    hallDeco(g, c) { const { W, D, H } = c, R = rng(c.seed + 9); for (const [x, z] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { if (c.lean && z < 0) continue; g.set(M.WOOD, R()); g.with({ p: [x * (W / 2 - .02), H / 2 - .2, z * (D / 2 - .02)] }, q => q.box(.2, H + .3, .2, { r: .02, div: [0, 3, 0], loc: [x, 0, z] })); g.set(STONE, R()); g.with({ p: [x * (W / 2 - .02), .06, z * (D / 2 - .02)] }, q => q.box(.36, .36, .36, { r: .03 })); } for (let i = 0; i < 4; i++) { if (c.lean && i === 2) continue; const L = i % 2 ? D : W; g.with({ r: [0, i * PI / 2, 0] }, q => { const z = (i % 2 ? W : D) / 2 + .03; q.set(M.WOOD, R()); beam(q, [-L / 2, H - .1, z], [L / 2, H - .1, z], .1, .16); if (!c.ops.some(o => o.kind === 'door' && Math.floor(o.s) === i)) { q.set(M.WOOD, R()); beam(q, [-L / 2, .32, z], [L / 2, .32, z], .1, .14); } }); } },
    hallWinTrim(g, c) { const z = c.m.win, R = rng(4); g.with({ p: [0, 0, 0] }, q => { casing(q, z); for (const s of [-1, 1]) q.with({ p: [s * (z.w / 2 + .05), 0, .07], r: [0, -s * .3, 0] }, y => y.with({ p: [s * z.w * .25, 0, 0] }, x => shutter(x, z.w * .48, z.h, R))); }); }, hallWinFill(g, c) { g.set(M.GLASS, .1); K.pane(g, { ...c.m.win, z: 0 }); },
    door(g, c) { const z = c.m.gate, R = rng(c.seed); g.with({ p: [0, 0, -.12] }, q => shutter(q, z.w * .98, z.h * .99, R)); casing(g, z); g.set(M.WOOD, .7); K.slab(g, z.w + .5, .12, .55, [0, .04, .26], { r: .02 }); for (const s of [-1, 1]) { g.set(M.WOOD, .4); beam(g, [s * (z.w / 2 + .3), -.1, .8], [s * (z.w / 2 + .3), z.h + .22, .8], .1); } g.with({ p: [0, z.h + .32, .42], r: [.2, 0, 0] }, q => { const n = 6; for (let i = 0; i < n; i++) { q.set(TIN, R()); K.slab(q, (z.w + .9) / n * .98, .03, 1.0, [((i + .5) / n - .5) * (z.w + .9), 0, 0], { r: .008 }); } }); },
    battlement(g, c, a, b, s) { const { h, t } = c, R = rng(Math.round(a * 7) + 40), n = Math.max(2, Math.round((b - a) / .3)), z = s * (t / 2 - .06); for (let i = 0; i < n; i++) board(g, (b - a) / n * .97, h - .7, h + .42 + R.range(-.07, .07), .09, a + (i + .5) / n * (b - a), z, R, { point: 1 }); g.set(M.WOOD, .7); beam(g, [a, h - .42, z + s * .08], [b, h - .42, z + s * .08], .08, .16); if (s > 0) coil(g, a + .2, b - .2, h + .38, z, R); },
    turret(g, c, x, z, y) { const R = rng(7); g.set(M.WOOD, .4); g.with({ p: [x, y + .5, z] }, q => q.box(.3, 1.9, .3, { r: .03, div: [0, 3, 0] })); g.set(M.WOOD, .9); g.with({ p: [x, y + 1.48, z] }, q => q.box(.4, .08, .4, { r: .02 })); },
    ridge(g, c, o) { g.set(TIN, .5); const n = Math.max(2, Math.round(o.L / .8)); for (let i = 0; i < n; i++) { const x = (i + .5) / n * o.L - o.L / 2; g.set(TIN, K.hash(i, 5)); g.with({ p: [x, o.y + o.sag(x, 1) + .02, 0] }, q => q.box(o.L / n * .99, .05, .34, { r: .015, div: [0, 0, 2], warp: s => { s[1] -= Math.abs(s[2]) * .8; } })); } if (!o.small && c.kind === 'chapel') { const x = (c.skipL ? -1 : 1) * (o.L / 2 - .15); g.set(M.WOOD, .5); beam(g, [x, o.y, 0], [x, o.y + 1, 0], .09); beam(g, [x, o.y + .68, -.26], [x, o.y + .68, .26], .09); } },
    chimney(g, c, p, h) { g.set(M.METAL, .5); g.with({ p }, q => { q.lathe([[.13, 0], [.13, h + .1], [.16, h + .12], [.16, h + .2], [.13, h + .22]], { seg: 11 }); tinCone(q, .26, h + .36, .16, { n: 8 }); }); },
    fleche(g, c) { const { W, H, rise } = c, x = (c.skipL ? 1 : -1) * W * .24, y = H + rise, R = rng(3); g.with({ p: [x, y - .5, 0] }, q => { lattice(q, v => .42, 1.55, 1, R, { w: .13 }); q.set(M.METAL, .5); q.with({ p: [0, .72, 0] }, z => z.lathe([[.24, 0], [.2, .1], [.15, .3], [.1, .4], [.02, .44]], { seg: 12 })); tinCone(q, .72, 1.55, .6, { n: 8 }); q.set(M.WOOD, .4); beam(q, [0, 2.1, 0], [0, 2.85, 0], .07); beam(q, [-.2, 2.6, 0], [.2, 2.6, 0], .07); }); },
    braceMat: BOARD, pinnacle(g, c, p, s) { g.set(M.WOOD, .5); g.with({ p: [p[0], p[1] + s * .5, p[2]] }, q => q.box(s * .5, s * 1.2, s * .5, { r: .03 })); g.with({ p }, q => tinCone(q, s * .62, s * 1.05, s * .5, { n: 8 })); }, crocket: null,
  },
  glsl: {
    vertDecl: 'uniform vec4 uView,uHz;uniform vec3 uCam;uniform float uFocus;',
    // blocks and mounds of the plain sink into it where they pass behind, before the painted distance begins
    vert: 'if(vM==M_HILL||(vM==M_ROCK||vM==M_LEAF)&&aDat.y>1.5){float dp=-((w.x-uHz.y)*sin(uView.x)+(w.z-uHz.z)*cos(uView.x)),e=clamp((uCam.y-2.)/uFocus,.05,1.),h=uWater-.25;if(w.y>h){float t=2.6*sqrt(1.-e*e)/e,z=uHz.x-6.6;w.y=mix(w.y,h,smoothstep(z-t-2.5,z-2.5,dp));}}',
    lib: LIB + SKYKIT + PANO + DABS + cloudBank() + `
vec2 scr(){return gl_FragCoord.xy/uRes.y*1000.;}
/// halftone screen turned 45 degrees: distance inside a dot of area k
float dots(vec2 px,float pitch,float k){vec2 q=rot(.7854)*px/pitch;return smoothstep(-.10,.10,sqrt(k)*.62-length(fract(q)-.5));}
/// ragged dry-ink edge
float dry(float x,vec2 p,float w){return smoothstep(-.06,.06,x+(grain(p*2.7)-.5)*w+(nz(p*1.9)-.5)*w*.8);}
/// lens-shaped glints lying in rows. q: sky units
float glint(vec2 q,float den){float r=0.;for(int k=0;k<2;k++){float o=float(k)*.5;float i=floor(q.y/.30+o);float y=(fract(q.y/.30+o)-.5)*.30;float cw=1.1;float sh=hash11(i*3.1+float(k)*17.)*cw,x=q.x+sh,j=floor(x/cw);vec2 h=hash22(vec2(j-87.*floor(j/87.),i+float(k)*31.));float hx=(fract(x/cw)-.5)*cw-(h.x-.5)*.5,w=.20+.42*h.y,hh=.028+.040*h.x;float tw=.5+.5*sin(uTime*.5+h.x*40.);
 y-=(h.y-.5)*.10+.03*sin(x*7.+h.x*9.);float d=hh*(1.-hx*hx/(w*w))-abs(y);r=max(r,smoothstep(-.004,.006,d)*step(1.-den*(.75+.25*tw),fract(h.x*7.7+h.y*3.3)));}return r;}
/// the shaded canyon wall and its flooded foot, one painted field
vec3 pond(vec2 q){float x=rel(q.x,3.4);vec3 c=mix(${C('#8f573d')},${C('#754730')},smoothstep(.5,-5.5,q.y));c=mix(c,${C('#8b6450')},smoothstep(1.2,4.6,x+(nz(q*vec2(.5,.3))-.5)*2.)*smoothstep(26.,14.,x)*.7);c=mix(c,${C('#6f412d')},smoothstep(.50,.62,nz(q*vec2(.3333,.5)+3.))*.5);
 float den=mix(.28,.95,smoothstep(-2.6,-1.6,x)*smoothstep(4.8,.8,x))*max(max(smoothstep(4.2,2.2,x),.30),smoothstep(14.,26.,x))*smoothstep(.0,-.8,q.y);vec3 g=mix(${C('#d79c61')},${C('#c08152')},smoothstep(2.4,.8,abs(x))*0.+smoothstep(-.5,-2.6,x)*.8);return mix(c,g,glint(q,den)*smoothstep(.10,.32,nz2(q*vec2(1.5,2.))+.12));}
void butte(inout vec4 o,vec2 p,float w,float h,float t,float sd,vec3 a,vec3 b,vec3 tp){float hh=h+(nz(vec2(p.x*.6667+sd,7.))-.5)*.30-smoothstep(w*.5,w,abs(p.x))*.12*h;if(p.y>hh+.06||p.y<-.3)return;float n=(nz(vec2(p.y*.9+sd,sd*3.))-.5)*.5;float e=abs(p.x)-w-n-(hh-p.y)*.28-max(t-p.y,0.)*max(t-p.y,0.)*3.4/max(t,.2);float in_=smoothstep(.02,-.02,e)*smoothstep(.02,-.02,p.y-hh)*smoothstep(-.03,.03,p.y+(nz(vec2(p.x*.5,sd+3.))-.5)*.5);if(in_<=0.)return;
 float v=p.y/hh,g=grain(p*3.)-.5,up=smoothstep(t-.10,t+.05,p.y+(nz(vec2(p.x*1.5,sd))-.5)*.4);float s=nz(vec2(p.x*1.15+sd*3.,p.y*.22))*.7+nz2(vec2(p.x*3.6,p.y*.35+sd))*.3+g*.04;vec3 m=a;m=mix(m,b,smoothstep(.0,.012,s-mix(.62,.45,v))*up);m=mix(m,b*.86,smoothstep(.0,.012,nz2(vec2(p.x*5.+sd,p.y*.3))-mix(.86,.66,v))*up);m=mix(m,b,smoothstep(.0,.02,nz2(vec2(p.x*3.2-p.y*2.2*sign(p.x),p.y*1.1+sd))-.74)*(1.-up)*.75);
 float cp=hh-p.y+(nz(vec2(p.x*1.5,sd))-.5)*.16;m=mix(m,b,smoothstep(.0,.012,.20-cp)*step(.10,cp)*smoothstep(.40,.45,nz(vec2(p.x*.9,sd+5.)))*.9);m=mix(m,tp,smoothstep(.115,.095,cp));float ln=smoothstep(.030,.014,abs(p.y-hh+.012));ln=max(ln,smoothstep(.030,.014,abs(e+.012))*step(t*.7,p.y));m=mix(m,${C('#4a2418')},ln*.8);o=vec4(mix(o.a>0.?o.rgb:m,m,in_),max(o.a,in_));}
/// one fold of land, everything below its edge line. d, top: distance below the horizon; cl: height of the broken bank under the edge
void fold(inout vec4 o,float x,float d,float top,float cl,float sd,vec3 a,vec3 b){float k=smoothstep(-.012,.012,d-top);if(k<=0.)return;float h=d-top,g=grain(vec2(x,d)*3.)-.5;vec3 m=mix(a,b,smoothstep(.50,.515,nz(vec2(x*.3333+sd,d*2.3))+g*.05));
 if(cl>0.){float lo=cl*(.55+.8*nz(vec2(x*.8333+sd,1.)));float in_=smoothstep(.012,-.012,h-lo),z=x*1.6667+h*1.1;float s=nz(vec2(z,sd))*.6+nz2(vec2(z*2.5,sd+h*.4))*.4;vec3 f=mix(${C('#d9996a')},${C('#a5674a')},smoothstep(.50,.515,s+g*.04+h*.12));f=mix(f,${C('#6f412d')},smoothstep(.655,.67,s)*.9);m=mix(m,f,in_);}
 m=mix(m,${C('#5a2f1f')},smoothstep(.034,.016,h)*smoothstep(.34,.42,nz(vec2(x*.8333,sd+7.)))*.9);o=vec4(mix(o.a>0.?o.rgb:m,m,k),max(o.a,k));}
/// q.y: 0 at the horizon. The skyline dips below it between the mesas, where air() shows instead
vec4 pano(vec2 q){float el=elev(),y=q.y>0.?q.y:q.y*.5807/el,d=-y,x=q.x;vec4 o=vec4(0);if(y>2.4)return o;float n1=nz(vec2(x*.25,3.)),n2=nz(vec2(x*.3333,9.)),n3=nz(vec2(x*.25,15.)),n4=nz(vec2(x*.1667,23.));
 butte(o,vec2(rel(x,19.6),y+1.25),1.75,.62,.22,12.,${C('#a07060')},${C('#865648')},${C('#a87866')});butte(o,vec2(rel(x,7.7),y+1.45),1.55,.80,.42,4.,${C('#bf7850')},${C('#a5603f')},${C('#cd8a5a')});
 butte(o,vec2(rel(x,48.),y+1.4),2.0,2.6,.9,8.,${C('#cf8a5e')},${C('#a65c40')},${C('#e0a070')});butte(o,vec2(rel(x,53.6),y+1.3),1.0,2.2,.8,9.,${C('#cf8a5e')},${C('#a65c40')},${C('#e0a070')});butte(o,vec2(rel(x,82.),y+1.2),2.6,1.3,.5,11.,${C('#c98457')},${C('#a05a40')},${C('#dd9a6a')});butte(o,vec2(rel(x,40.),y+1.2),3.4,.7,.3,13.,${C('#a07060')},${C('#865648')},${C('#a87866')});
 fold(o,x,d,1.02+.35*n1,0.,2.,${C('#b87350')},${C('#a5654a')});fold(o,x,d,1.36+.4*n2,0.,5.,${C('#a07056')},${C('#94664f')});
 {float ds=glint(vec2(x,(d-1.4)*1.3),.30);o.rgb=mix(o.rgb,${C('#f0dfc0')},ds*hump(d,1.6,2.0,.05)*smoothstep(.40,.45,nz(vec2(x*.25,2.))));}
 butte(o,vec2(rel(x,27.3),y+2.35),5.9,2.42,1.05,3.,${C('#dd976a')},${C('#a5664e')},${C('#e2a271')});butte(o,vec2(rel(x,68.),y+2.1),6.5,2.4,1.0,10.,${C('#c07a55')},${C('#8f543f')},${C('#d29064')});
 fold(o,x,d,2.02+.55*n3,0.,9.,${C('#a8987a')},${C('#b8a582')});fold(o,x,d,2.35+1.0*smoothstep(.75,.25,n4),0.,14.,${C('#d8946a')},${C('#cc8860')});fold(o,x,d,2.50+.55*n1,.42,19.,${C('#a99a78')},${C('#c9a07a')});fold(o,x,d,2.98+.40*n2,.30,27.,${C('#d2975f')},${C('#dba66e')});
 // the near canyon wall on the left
 {float px=rel(x,0.);float jg=(nz(vec2(y*1.3,6.))-.5)*.5,cr=(nz(vec2(x*.6667,2.))-.5)*.5,top=.16+.12*nz(vec2(x*.5,4.))-.28*smoothstep(3.6,5.4,px)-.42*smoothstep(-2.3,-2.55,px+cr)-.62*smoothstep(-6.0,-6.3,px+cr)-.60*smoothstep(-9.2,-9.5,px+cr),e=px-5.1-(top-y)*.42-max(-.4-y,0.)*.35-jg,e2=-px-12.2-(top-y)*.42-max(-1.9-y,0.)*.5-jg*1.6;e=max(e,e2);float in_=smoothstep(.02,-.02,e)*smoothstep(.02,-.02,y-top);if(in_>0.){vec3 m=pond(vec2(q.x,y));m=mix(m,mix(${C('#c27a4e')},${C('#a55f40')},step(.5,nz(vec2(x*.8333,y*4.)))),smoothstep(.36,.34,top-y+(nz(vec2(x*1.3333,2.))-.5)*.35));m=mix(m,mix(${C('#bd8157')},${C('#a86c4b')},step(.52,nz(vec2(x*.3333+3.,y*3.2))+(grain(vec2(x,y)*3.)-.5)*.10)),.62*smoothstep(-2.6,-.1,y-(nz(vec2(x*.6667,9.))-.5)*.6));m=mix(m,${C('#4a2418')},max(smoothstep(.040,.02,abs(y-top+.015)),smoothstep(.04,.015,abs(e+.015))*step(-1.6,y))*.8);o=vec4(mix(o.a>0.?o.rgb:m,m,in_),max(o.a,in_));}}
 return o;}
/// the open sky without its clouds
vec3 air(vec2 q,vec2 px){float side=.5+.5*sin((q.x-8.2)*TAU/48.),g=grain(q*3.)-.5,g2=grain(q*7.+3.)-.5,sd=smoothstep(.42,.60,side+(nz(q*vec2(.3333,.5)+5.)-.5)*.5+g*.10);
 vec3 c=mix(${C('#f2d6a6')},${C('#e8c08a')},smoothstep(.1,1.7,q.y+(nz(q*vec2(.3333,.8))-.5)*1.2));vec3 hi=mix(mix(${C('#b4744c')},${C('#8a4d38')},smoothstep(2.6,4.0,q.y)),mix(${C('#a89478')},${C('#5f554d')},smoothstep(1.2,4.2,q.y)),sd);hi=mix(hi,${C('#a35f40')},smoothstep(5.4,7.0,q.y+g)*(1.-sd));
 float lo=smoothstep(mix(1.9,.2,sd),mix(3.6,2.7,sd),q.y+(nz(vec2(q.x*.25,3.))-.5)*1.2);c=mix(c,hi,lo);
 c=mix(c,c*1.18+.02,smoothstep(.16,.30,g+(nz(q*.6667+3.)-.5)*.5)*smoothstep(3.,5.,q.y)*.35);
 {float v=nz(q*vec2(.5,.8)+20.)*.6+nz2(q*vec2(1.6667,2.4))*.4+g*.25;c=mix(c,c*1.16+.004,smoothstep(.50,.58,v)*smoothstep(2.,4.,q.y)*.55);c=mix(c,c*1.9+.02,smoothstep(.24,.34,g2+g*.4)*smoothstep(.45,.75,nz(q*.5+9.))*smoothstep(3.6,5.5,q.y)*.5);}
 // halftone wedges under the clouds
 {float t1=1.2+1.9*nz(vec2(q.x*.1667+2.,5.)),wd=smoothstep(.02,-.02,q.y-t1-1.1)*smoothstep(-.4,.5,q.y),k=smoothstep(-.6,2.0,q.y)*(.40+.40*nz(q*vec2(.3333,.5)))+.10*sd;c=mix(c,mix(c*vec3(.86,.74,.60),${C('#c09a6c')},.4*sd),dots(px,5.0,k)*wd*.9);float t2=.9+1.4*nz(vec2(q.x*.25+30.,15.));c=mix(c,mix(c,${C('#a8937c')},.30*sd+.06),smoothstep(-.02,.02,q.y-t2-.7)*smoothstep(3.0,2.2,q.y));}
 // long dry strokes high up
 {float s=nz(vec2(q.x*.5+q.y*.7,q.y*1.5+q.x*.3333)+7.)*.75+nz2(vec2(q.x*1.5+q.y*1.6,q.y*4.+q.x*1.))*.25+g2*.10;c=mix(c,mix(${C('#b4714a')},${C('#cf9a66')},sd),smoothstep(.655,.675,s)*smoothstep(2.6,3.8,q.y)*.9);}
 return c;}
/// flooded hollow behind the castle: positive inside
float hollow(vec2 p,float sh){float a=(p.x-p.y)*.7071-2.2,b=-(p.x+p.y)*.7071-4.6;return min(min(smin(a,b,3.),sh*1.2-2.6),25.-length(p)+(nz(p*.12+7.)-.5)*7.)+(nz(p*.33)-.5)*1.3;}`,
    sky: `vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5)return mix(${C('#e6c08e')},${C('#84715f')},smoothstep(.0,.6,rd.y));vec2 q=skyQ(uv);vec2 P=toPic(q,4.48);float g=grain(q*3.)-.5,g2=grain(q*7.+3.)-.5;vec3 c=air(q,scr());
 vec2 drift=vec2(uTime*.012,0.);vec2 w1=(vec2(nz(q*.6667+3.),nz2(q*.6667))-.5)*.42,w2=(vec2(nz2(q*1.6667),nz(q*1.6667+4.))-.5)*.16;float f=bank(P+drift+w1+w2);vec2 n=cbN;float U=cbU;float ro=smoothstep(.42,.62,nz(q*.8333+8.));f+=(bil(q*1.)-.32)*.05+(g*.10+g2*.05)*ro;
 if(f>-.02){float dk=smoothstep(1.9,.7,P.y+w1.x)*smoothstep(9.,7.6,mod(P.x+drift.x+1.85,17.6863)-1.85);vec2 sw=q*vec2(.6667,.9)+n*.35+w1*1.5;float L=(U-.42)*1.40+.45*smoothstep(3.2,3.6,P.y)+dot(normalize(vec3(n,.7)),vec3(-.30,-.80,.30))*.50+(nz(sw+9.)-.5)*.62+(nz2(sw*2.5)-.5)*.20;L+=(g*.12+g2*.05)*smoothstep(.40,.60,nz(q*vec2(.8333,1.)+1.));
  vec3 k=mix(${C('#b9703f')},${C('#cb8149')},smoothstep(-.42,-.36,L));k=mix(k,${C('#d69752')},smoothstep(-.20,-.12,L));k=mix(k,${C('#dfa968')},smoothstep(.02,.06,L));k=mix(k,${C('#e9c792')},smoothstep(.15,.17,L));k=mix(k,${C('#edd0a2')},smoothstep(.27,.33,L));k=mix(k,${C('#f1dab2')},smoothstep(.50,.56,L+(nz2(sw*1.7+3.)-.5)*.6));
  {float b=nz(q*vec2(.5,.8)+n*.4+w1*2.+30.)*.7+nz2(q*vec2(1.3333,2.)+w1*4.)*.3+(g*.16+g2*.08);vec3 u=mix(${C('#9d5535')},${C('#b5673c')},smoothstep(.40,.44,b));u=mix(u,${C('#c47a45')},smoothstep(.50,.54,b));u=mix(u,${C('#dba36c')},smoothstep(.69,.73,b)*.8);k=mix(k,u,smoothstep(.45,.55,dk+g*.2));}
  float cb=f*6.5+nz(sw*1.3333+2.)*4.2,l=abs(fract(cb)-.5)*2.;float ln=smoothstep(.84,.97,l)*smoothstep(.36,.50,nz2(q*vec2(.6667,.8)+vec2(0.,5.)))*smoothstep(-.25,.05,g+g2*.6+.1);k=mix(k,k*vec3(.88,.77,.62),ln*.85);k=mix(k,k*vec3(1.16,1.20,1.24),smoothstep(.16,.02,l)*step(L,.1)*.55*smoothstep(.42,.52,nz(q*.8333)));
  c=mix(c,k,smoothstep(-.010,.010,f));}
 vec4 p=pano(q);return mix(c,p.rgb,p.a);}`,
    surface: `
/// dark streaks along wood. a: along the grain, b: across
float woodInk(float a,float b,float s){float n=grain(vec2(b*7.+s*13.,a*.55+s*5.)),m=nz2(vec2(b*9.+s*3.,a*.9));return smoothstep(.60,.66,n*.7+m*.45);}
void surface(P p,inout S s){vec3 w=p.w;float n=nz3(w*1.3,p.gn),m=nz3(w*4.1+7.,p.gn),g=gr3(w*3.,p.gn);s.rough=0.;
 if(p.m==M_WOOD){float k=woodInk(p.l.z+p.tint*7.,p.l.x+p.l.y,p.tint);s.alb=mix(${C('#744a2d')},${C('#98683f')},step(.5,fract(p.tint*7.3)*.6+m*.4));s.alb=mix(s.alb,${C('#3a2014')},k*.8);}
 else if(p.m==M_WALL){float x=p.l.x,y=p.l.y,t=p.tint;if(abs(t-.5)<.0001){float i=floor(x/.27);t=hash11(i+3.);x=fract(x/.27)*.27;s.alb=mix(${C('#66412a')},${C('#855a3a')},t);s.alb=mix(s.alb,${C('#140a07')},smoothstep(.030,.018,min(x,.27-x)));}else s.alb=mix(${C('#66412a')},${C('#855a3a')},t);float k=woodInk(y+t*9.,x*1.3,t);s.alb=mix(s.alb,${C('#331c11')},k*.75);}
 else if(p.m==M_A){float k=woodInk(p.l.y+p.tint*9.,p.l.x,p.tint);s.alb=mix(${C('#7d4d2b')},${C('#a06b3c')},p.tint);s.alb=mix(s.alb,${C('#371d10')},k*.7);}
 else if(p.m==M_B){float st=grain(vec2(p.l.x*6.+p.l.z*3.,p.l.y*.7)),r=nz(vec2(p.l.x*2.+p.l.z*9.,p.l.y*1.1));s.alb=mix(${C('#c5b299')},${C('#8f8071')},step(.55,st*.6+p.tint*.5));s.alb=mix(s.alb,${C('#a9623c')},smoothstep(.56,.60,r+(st-.5)*.3)*.85);s.alb=mix(s.alb,${C('#e6d6bb')},step(.70,st)*.7);if(p.aux>.5)s.alb=${C('#5a463a')};else if(p.aux>.3)s.alb=mix(${C('#8a776a')},${C('#a58a76')},step(.5,p.tint));}
 else if(p.m==M_C)s.alb=p.gn.y>.5&&p.tint>.5?${C('#f3e2c6')}:${C('#4a3a34')};
 else if(p.m==M_METAL)s.alb=mix(${C('#2a1c18')},${C('#4a3c36')},p.tint);
 else if(p.m==M_TRIM)s.alb=mix(${C('#a89c90')},${C('#c9bba8')},step(.5,m+p.tint*.3-.1));
 else if(p.m==M_ROOF){float k=woodInk(p.l.y*3.,p.l.x,p.tint);s.alb=mix(${C('#8f5f40')},${C('#b98a62')},p.tint);s.alb=mix(s.alb,${C('#4a2a1c')},k*.6);}
 else if(p.m==M_GLASS)s.alb=${C('#1a0e0b')};
 else if(p.m==M_PATH)s.alb=mix(${C('#e9cfa4')},${C('#f3dfbb')},p.tint);
 else if(p.m==M_GROUND){float f=nz(w.xz*.40)*.75+nz2(w.xz*1.2)*.25;s.alb=mix(${C('#e0a067')},${C('#e9b179')},smoothstep(.46,.52,f+(g-.5)*.10));s.alb=mix(s.alb,${C('#d18c54')},smoothstep(.62,.645,nz(w.xz*vec2(.5,.7)+5.)+(g-.5)*.08)*.45);s.alb=mix(s.alb,${C('#c4a878')},smoothstep(.66,.685,nz2(w.xz*.4+9.)+(g-.5)*.10)*.5);s.alb=mix(s.alb,${C('#7a4a2c')},step(.80,nz2(w.xz*5.3))*.9);if(p.gn.y<.5)s.alb=${C('#d9965e')};}
 else if(p.m==M_ROCK){if(p.tint>1.5&&-skyQ(gl_FragCoord.xy/uRes).y*.5807/elev()<3.6)discard;float t=fract(p.tint*5.7);s.alb=mix(${C('#c98458')},${C('#dfa478')},step(.45,t));s.alb=mix(s.alb,${C('#b86c46')},step(.8,t));vec2 q=tri2(w,p.gn);s.alb=mix(s.alb,s.alb*vec3(.84,.74,.68),smoothstep(.60,.63,nz(q*vec2(2.6,.7)+p.tint*9.)+(g-.5)*.2));s.alb=mix(s.alb,s.alb*vec3(1.12,1.14,1.16),step(.62,nz2(q*vec2(1.2,.5)+4.)));if(p.aux>.3)s.alb=mix(${C('#4a2519')},${C('#5f3324')},step(.5,n));else if(p.gn.y>.8&&w.y>-.9&&p.tint<1.5){float f=nz(w.xz*.55)*.65+nz2(w.xz*1.7)*.35;s.alb=mix(${C('#e2a267')},${C('#eeb981')},smoothstep(.47,.50,f+(g-.5)*.12));}}
 else if(p.m==M_HILL){if(gl_FragCoord.y/uRes.y>uView.y)discard;bool dk=p.l.z>.5;float up=smoothstep(.80,.88,p.gn.y+(m-.5)*.12);vec2 q=tri2(w,p.gn);float str=nz(vec2((q.x+q.y*.3)*2.4,w.y*.5));vec3 f=dk?mix(${C('#4a2519')},${C('#6a3828')},step(.55,str)):mix(${C('#a9593a')},${C('#c87a50')},step(.5,str));vec3 t=dk?mix(${C('#5d3022')},${C('#6d3b2a')},step(.5,n)):mix(${C('#c8744c')},${C('#dc9464')},step(.5,n));s.alb=mix(f,t,up);if(w.y<uWater+.03)discard;}
 else if(p.m==M_LEAF){float id=p.l.z,far=step(1.5,p.tint),t=p.tint-2.*far;if(far>.5&&-skyQ(gl_FragCoord.xy/uRes).y*.5807/elev()<3.6)discard;if(id>11.5)s.alb=${C('#5f4a2c')};else if(id>10.5){float v=p.l.y;s.alb=mix(${C('#8a8552')},${C('#b0a86e')},step(.45,t));s.alb=mix(s.alb,${C('#cfc691')},step(.78,t));s.alb=mix(s.alb,${C('#4a4527')},step(v,.30+.12*sin(t*50.)));s.alb=mix(s.alb,${C('#2b2616')},step(.84,v)*step(.45,fract(t*7.)));}else if(p.aux>.7)s.alb=${C('#4b482c')};else{s.alb=mix(${C('#8b8758')},${C('#b8b07c')},step(.5,t));}}
 else if(p.m==M_WATER)s.alb=vec3(1);
 else s.alb=${C('#c98a5c')};
}`,
    shade: `vec3 shade(P p,inout S s){vec2 px=scr();
 if(p.m==M_WATER){vec2 w=p.w.xz,sh=shore(w);vec2 sq=skyQ(gl_FragCoord.xy/uRes),aq=vec2(sq.x,sq.y>0.?sq.y:sq.y*.5807/elev());float d=toHz()*.5807/elev(),gr=grain(w*1.7)-.5;vec2 r=w-uShoreC.xy;float ds=sh.x;
  float f=nz(w*.24)*.6+nz2(w*.6+3.)*.4;vec3 c=mix(${C('#e9c899')},${C('#f1d8b0')},smoothstep(.45,.49,f+gr*.10));
  float pt=nz(w*.17+vec2(4.,8.))*.65+nz2(w*.5)*.35;c=mix(c,${C('#e4b27a')},smoothstep(.53,.55,pt+gr*.10));c=mix(c,${C('#d6985f')},smoothstep(.60,.62,pt+gr*.12)*.9);
  // the plain beyond the stream bed
  float pl=min(r.x-11.4,ds-3.2)+(nz(w*vec2(.3,.45))-.5)*1.2;if(pl>-.3){vec3 o=mix(${C('#d2975f')},${C('#e2ae78')},smoothstep(.49,.51,nz(w*.55+3.)+gr*.08));o=mix(o,${C('#b9743f')},smoothstep(.70,.715,nz2(w*vec2(1.1,3.)+2.))*.7);c=mix(c,o,smoothstep(-.03,.03,pl));c=mix(c,${C('#8a5232')},smoothstep(.05,.02,abs(pl))*smoothstep(.40,.48,nz(w*.6+5.))*.85);}
  // wheel tracks follow the rock at a distance, like a dry stream bed
  float wb=(nz(w*.11+2.)-.5)*1.8+(nz2(w*.33)-.5)*.16,s1=shore(w+vec2(1.3,.4)).x,s2=shore(w-vec2(1.3,.4)).x,s3=shore(w+vec2(-.4,1.3)).x,s4=shore(w-vec2(-.4,1.3)).x,tr=(ds+s1+s2+s3+s4)*.2+wb,tk=smoothstep(.55,.85,length(vec2(s1-s2,s3-s4))/2.72);for(int i=0;i<5;i++){float fi=float(i),at=1.1+fi*.78;float al=dot(w,vec2(.55,.35)),br=smoothstep(.50,.60,nz(vec2(al*.35+fi*9.,fi*3.+al*.1)));float l=smoothstep(.014,-.014,abs(tr-at)-(i==1||i==3?.075:.032)*br+.004);vec3 lc=i==1||i==3?${C('#c17c46')}:${C('#4a2c1c')};c=mix(c,lc,l*step(.02,br)*.9*smoothstep(26.,16.,length(r))*step(pl,-.1)*step(.5,tk+gr*.3));}
  {float al=dot(w,vec2(.62,.40)),i=floor(tr*3.2),h=hash11(i*3.7),st=nz2(vec2(al*.75+h*40.,i*5.))+gr*.05,o=abs(fract(tr*3.2)-.5+.25*sin(al*.8+h*9.));c=mix(c,h<.55?${C('#b87b4c')}:${C('#5a3824')},smoothstep(.0,.03,st-.68-o*.42)*smoothstep(.9,1.4,ds)*smoothstep(.36,.44,nz(w*.22+7.))*step(pl,-.1)*tk*.9);}
  c=mix(c,${C('#d9a873')},smoothstep(.55,.0,ds+(nz(w*1.8)-.5)*.8+gr*.3)*.65);c=mix(c,${C('#7a4c32')},step(.80,nz2(w*4.6))*.85);
  float hl=hollow(r,ds);if(hl>-4.2){vec2 pq=aq;vec3 fl=mix(${C('#9c9472')},${C('#aaa27f')},step(.5,nz(w*.4)+gr*.2));fl=mix(fl,${C('#8a8767')},step(.62,nz2(w*.7+3.)));vec3 bn=mix(${C('#d08a54')},${C('#b5633f')},step(.55,nz(w*vec2(.5,.6)+8.)+gr*.15));c=mix(c,bn,smoothstep(-3.95,-3.85,hl+gr*.3));c=mix(c,fl,smoothstep(-2.95,-2.85,hl+gr*.3));float e=hl+gr*.12+.12*sin(sq.x*5.);c=mix(c,pond(pq),smoothstep(-.03,.03,e));}
  float sd=smoothstep(.55,.45,p.sh+(nz(w*2.6)-.5)*.35+gr*.35);vec3 dk=c*vec3(.175,.110,.105)+vec3(.008,.004,.003);c=mix(c,dk,sd*(hl>0.?.0:.93));
  c=mix(c,mix(${C('#d9ab78')},${C('#ecd0a4')},step(.5,f)),smoothstep(31.,34.,length(r)));vec4 pn=pano(sq);pn.rgb=d<3.9?mix(air(aq,px),pn.rgb,pn.a):pn.rgb;return mix(c,pn.rgb,smoothstep(.02,-.02,d-3.45+(nz(sq*vec2(.3333,1.))-.5)*.7));}
 if(p.m==M_GLASS)return s.alb;
 float g=grain(p.w.xz*3.+p.w.y*2.3)-.5,nl=dot(s.n,uSun);bool rock=p.m==M_ROCK,veg=p.m==M_LEAF;if(veg)nl=nl*.6+.35*s.n.y+.10;
 float sh=smoothstep(.52,.44,p.sh+g*.3);if(veg)sh*=.7;float lv=smoothstep(.0,.05,nl+g*.10)*(1.-sh);
 bool wd=p.m==M_WOOD||p.m==M_WALL||p.m==M_A||p.m==M_ROOF;vec3 sT=veg?vec3(.62,.58,.52):p.m==M_WALL?vec3(.27,.225,.225):wd?vec3(.150,.120,.130):p.m==M_B?vec3(.34,.30,.30):vec3(.160,.118,.135);if(wd)s.alb*=1.12;vec3 dk=s.alb*sT;vec3 lit=s.alb*mix(.80,1.06,smoothstep(.36,.42,nl+g*.12))*(wd?1.12:1.);
 if(rock){vec2 q=tri2(p.w,p.gn);float t=fract(p.tint*9.1);float vd=smoothstep(-.30,-.36,nl+(t-.5)*.55+g*.2);dk=mix(s.alb*vec3(.23,.265,.38),${C('#1c0f0c')},vd);dk=mix(dk,s.alb*vec3(.42,.42,.5),step(.80,grain(q*5.+t*7.))*.35);if(t>.7)dk=mix(dk,dk*.45,dots(px,3.0,.20)*(1.-vd));
  float ha=smoothstep(.25,.0,nl)*step(.55,abs(fract((q.x+q.y*.12+nz(q*3.)*.05)*11.)-.5)*2.*(.8+.5*nz2(q*vec2(6.,1.5))));lit=mix(lit,s.alb*vec3(.30,.18,.15),ha*.8*step(nl,.22));if(t<.22)lit=mix(lit,lit*vec3(.80,.68,.62),dots(px,3.4,.25));}
 vec3 c=mix(dk,lit,lv);if(p.aux>.05&&(p.m==M_WOOD))c*=1.-.35*p.aux;
 if(p.m==M_C)c=p.gn.y>.5&&p.tint>.5?mix(s.alb*.55,s.alb,1.-sh):s.alb*.35;
 // big blocks out on the plain pale with the distance
 if((p.m==M_ROCK&&p.tint>1.5&&p.aux>.3)||p.m==M_HILL){float dp=dot(uHz.yz-p.w.xz,vec2(sin(uView.x),cos(uView.x)));float e=elev(),z=uHz.x-9.1,k=smoothstep(z-2.6*sqrt(1.-e*e)/e,z,dp);c=mix(c,mix(${C('#a8653f')},${C('#e2ae78')},smoothstep(.02,.40,luma(c))),.92*smoothstep(.0,.75,k));}
 return c+s.emi;}`,
    haze: `vec3 haze(vec3 c,P p){return c;}`,
    finish: `
/// ink outside a silhouette: how far a neighbour stands in front of this pixel. Wires get none, they are ink already
float outline(vec2 uv,float w){vec2 t=w*uS/uRes;uv=(floor(uv*uRes)+.5)/uRes;float z=textureLod(tNor,uv,0.).w,r=0.;if(z>400.)z=60.;vec2 D[8]=vec2[8](vec2(1,0),vec2(-1,0),vec2(0,1),vec2(0,-1),vec2(.7,.7),vec2(-.7,-.7),vec2(.7,-.7),vec2(-.7,.7));for(int k=0;k<8;k++)for(int j=0;j<2;j++){vec2 q=(floor((uv+D[k]*t*(j==0?.58:1.))*uRes)+.5)/uRes;float a=textureLod(tNor,q,0.).w;if(a<26.&&z-a>.14){vec2 q2=(floor((q+D[k]*.7*uS/uRes)*uRes)+.5)/uRes;if(z-textureLod(tNor,q2,0.).w<.14)continue;float ir=idv(q2).r,i1=idv(q).r;int m=int(ir*32.+.5);if(abs(ir-i1)>.004||abs(ir*32.-float(m))>.12)continue;if(m==M_METAL||m==M_LEAF||m==M_WATER||j==1&&(m==M_WOOD||m==M_WALL||m==M_A||m==M_B||m==M_C||m==M_ROOF||m==M_PATH||m==M_TRIM))continue;r=max(r,smoothstep(.14,.32,z-a));}}return r;}
/// creases and joints inside one material. Neighbours of another material (wires, leaves) never count
vec2 inner(vec2 u,float w){vec2 t=w*uS/uRes,r=vec2(0);u=(floor(u*uRes)+.5)/uRes;vec4 i=idv(u);float z=textureLod(tNor,u,0.).w;for(int k=0;k<2;k++){vec2 d=k==0?vec2(t.x,0):vec2(0,t.y),q=(floor((u+d)*uRes)+.5)/uRes,p=(floor((u-d)*uRes)+.5)/uRes;vec4 a=idv(q),b=idv(p);if(abs(a.r-i.r)>.006||abs(b.r-i.r)>.006)continue;vec4 na=textureLod(tNor,q,0.),nb=textureLod(tNor,p,0.);if(abs(na.w-z)+abs(nb.w-z)<.6)r.x=max(r.x,smoothstep(.25,.75,1.-dot(na.xyz,nb.xyz)));r.y=max(r.y,step(.01,abs(a.g-i.g)));}return r;}
vec3 finish(vec2 uv){vec3 c=sample_(uv);vec2 px=uv*uRes/uS;bool sk=isSky(uv);int id=idAt(uv);float wob=nz(px*.045);vec2 u2=uv+(vec2(nz(px*.09),nz2(px*.09))-.5)*1.1*uS/uRes;
 float k=outline(u2,mix(1.1,2.1,smoothstep(.30,.62,wob)));if(!sk&&id!=M_LEAF&&id!=M_METAL&&id!=M_WATER&&id!=M_C){bool wd=id==M_WOOD||id==M_A||id==M_WALL;float lw=wd?.52:.62;vec2 l2=inner(u2,lw);k=max(k,max(l2.x*(wd?.62:.8),(id==M_TRIM||id==M_HILL||id==M_ROCK&&textureLod(tNor,uv,0.).y>.8?0.:l2.y)*.85));}
 c=mix(c,${S('#1b0e0a')},sat(k)*.94);
 // worn print: missing specks, paper grain
 float gr=grain(px*.31),g2=grain(px*.9+7.);c=mix(c,c*1.22+.02,smoothstep(.70,.78,gr)*.30);c=mix(c,c*.80,smoothstep(.30,.22,gr)*.28);c*=.93+.14*g2;c*=.97+.06*grain(px*2.3+3.);c=mix(c,c*vec3(1.02,.985,.95),.5);
 return c;}`,
  },
});
