import { C } from '../render/common.glsl.js';
import { carve } from '../core/mesher.js';
import { defineStyle, DEFAULT } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { T, TESS, tileRows, hip, caps, tiled, tiledPoly, course } from './_ge_mosaic.js';
const { M, TAU, PI, clamp, mix, rng, hash } = K, Q = PI / 2;
// M_A laid tesserae (tint = colour slot), M_K grout bed, M_WALL ashlar, M_TRIM single dressed blocks, M_G bridge masonry, M_GROUND flagstones, M_E smooth plaster behind tiles
const half = t => .865 + .055 * (1 - clamp(t)) + .05 * (1 - clamp(t / .12)) ** 2, ROOM = 1.42; // half width of the square tower in tower radii, height of the top room
const faceOf = a => { const k = Math.round(a / Q); return [((k % 4) + 4) % 4, Math.tan(a - k * Q), k]; };
/** Carved square shaft from v0 to v1. hf(v) half width. */
function shaft(g, o) { const S0 = o.w * 2, C0 = S0 * 4, cr = []; for (let i = 1; i < 6; i++) cr.push([(i + .5) * S0 - .1, (i + .5) * S0 + .1, .05]); carve(g, { u0: S0 * 1.5, u1: S0 * 5.5, v0: o.v0, v1: o.v1, w0: o.w - .42, w1: o.w, wrap: true, step: .55, vstep: .45, fine: .07, round: .025, spansU: cr, openings: o.ops.map(p => ({ ...p, u: S0 * 1.5 + ((((p.k + p.x * .5) * S0 - S0 * 1.5) % C0) + C0) % C0, splay: 0, round: .02 })), map: (u, v, w) => { const q = u / S0, f = Math.round(q), x = (q - f) * 2, h = o.hf(v) + (w - o.w), a = f * Q, s = Math.sin(a), e = Math.cos(a); return [s * h + e * x * h, v, e * h - s * x * h]; }, loc: (u, v, w) => { const q = u / S0, f = Math.round(q); return [(q - f) * S0 + ((f % 4) + 4) % 4 * 11.3 + o.w, v, w - o.w]; } }); }
const sides = (g, fn) => { for (let f = 0; f < 4; f++) g.with({ r: [0, f * Q, 0] }, q => fn(q, f)); };
const ROCKS = 12;

export default defineStyle({
  id: 'mosaic', n: 32, name: 'Roman mosaic', blurb: 'A sunlit limestone castle standing in a sea and sky of glass and gold tiles.', accent: '#ff7a2f', chrome: { bg: '#e6dcc9', ink: '#25335c', hi: '#b5532f' },
  horizon: 15.8, sun: { az: -111, el: 37, color: '#fff0dc', int: 1, soft: .0008 }, amb: { sky: '#ffffff', gnd: '#ffffff', k: 1 }, exposure: 1, tone: 'none',
  post: { ao: { k: 1.0, r: .6, tint: '#2a1a0c' }, mirror: false, bloom: 0 },
  land: { rough: .08, dome: .05 },
  metrics: { towerH: 5.2, roofH: 1.42, wallH: 3.6, wallT: 1.2, gateH: 4.75, gateW: 2.7, gateT: 1.75, bridgeW: 2.05, gate: { w: 1.3, h: 2.35 }, win: { w: .42, h: .74, shape: 'rect' }, slit: { w: .26, h: .52, shape: 'rect' } },
  kit: {
    towerVariant: i => i % 2, prof: (t, a = 0) => half(t) / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))), stringcourse: false, niche: null, winSplay: 0,
    towerBody(g, c) {
      const { R, H } = c, z = c.m.slit, w = R * half(.5), hf = v => R * half(v / H), at = c.ops.map(o => { const [f, x, k] = faceOf(o.s * TAU); return { f, x, k, o, z: c.plan.size(o) }; }); g.set(M.WALL, .5);
      const extra = []; // narrow loops on the sides that have none
      for (let f = 0; f < 4; f++) { if (at.some(p => p.f === f)) continue; extra.push({ k: f, x: hash(f, c.idx, 3) < .5 ? -.12 : .16, v: H * (.60 + .08 * hash(f, c.idx)), w: .24, h: .50, shape: 'rect' }); }
      shaft(g, { w, v0: -.5, v1: H, hf, ops: [...at.map(p => ({ k: p.k, x: p.x, v: p.o.v, w: p.z.w, h: p.z.h, shape: p.z.shape })), ...extra] });
      g.set(M.GLASS, .2, .8); for (const p of [...at.map(q => ({ k: q.k, x: q.x, v: q.o.v, w: q.z.w, h: q.z.h })), ...extra]) g.with({ r: [0, p.k * Q, 0] }, q => q.with({ p: [p.x * w, p.v + p.h / 2, hf(p.v + p.h / 2) - .15] }, b => b.box(p.w * 1.3, p.h * 1.2, .03, { r: .005 })));
      for (const p of at) { const s = p.z; if (s.w > .5) g.with({ r: [0, p.k * Q, 0] }, q => q.with({ p: [p.x * hf(p.o.v), p.o.v, hf(p.o.v)] }, b => { b.set(M.TRIM, .6); K.arch(b, { ...s, tw: .15, td: .08, len: .24, seed: 6 }); K.slab(b, s.w + .34, .12, .18, [0, -.06, .04], {}); })); }
      const w0 = R * half(0); sides(g, (q, f) => { course(q, w0 * 2 + .30, .34, .30, [0, .13, w0 + .02], { len: .62, seed: f + c.seed * 7, r: .05 }); course(q, w0 * 2 + .10, .10, .16, [0, .34, w0 + .02], { len: .9, seed: f + 40, r: .04 }); });
    },
    towerTop(g, c) {
      const { R, H, m, kk } = c, w = R * half(1) + .015, h = ROOM; g.set(M.WALL, .5); const n = Math.max(2, Math.round(w * 2 / 1.1)), ops = []; for (let f = 0; f < 4; f++) for (let i = 0; i < n; i++) ops.push({ k: f, x: ((i + .5) / n * 2 - 1) * .92, v: H + .44, w: .38, h: .58, shape: 'rect' });
      shaft(g, { w, v0: H - .02, v1: H + h, hf: () => w, ops }); g.set(M.GLASS, .2, .8); g.with({ p: [0, H + h / 2, 0] }, q => q.box(w * 2 - .30, h - .1, w * 2 - .30, { r: .01 }));
      sides(g, (q, f) => { course(q, w * 2 + .30, .13, .22, [0, H + .13, w + .03], { len: .8, seed: f + 3, r: .035 }); course(q, w * 2 + .18, .09, .16, [0, H + .02, w + .02], { len: .8, seed: f + 13, r: .03 }); course(q, w * 2 + .14, .12, .16, [0, H + h - .05, w + .02], { len: .9, seed: f + 23, r: .03 }); });
      const e = w + .12, y = H + h + .03, rh = m.roofH * kk; g.set(M.TRIM, .3); g.with({ p: [0, y - .02, 0] }, q => q.box(e * 2 - .06, .07, e * 2 - .06, { r: .02 }));
      if (c.k.towerVariant(c.idx)) return hip(g, e, e, y + .02, rh, { seed: 3, w: .27 });
      // every other tower turns a small pediment to the left
      const y0 = y + .02, C0 = [-e, y0, e], C1 = [e, y0, e], C2 = [e, y0, -e], C3 = [-e, y0, -e], A = [0, y + rh, 0], P = [-e - .02, y + rh * .60, 0], o = { w: .27 }; tiledPoly(g, [C0, C1, A], [1, 0, 0], { ...o, seed: 3, eave: true }); tiledPoly(g, [C0, A, P], [1, 0, 0], { ...o, seed: 9 }); tiledPoly(g, [C1, C2, A], [0, 0, -1], { ...o, seed: 4, eave: true }); tiledPoly(g, [C2, C3, A], [-1, 0, 0], { ...o, seed: 5, eave: true }); tiledPoly(g, [C3, P, A], [-1, 0, 0], { ...o, seed: 6 });
      caps(g, C1, A, .25, { seed: 4 }); caps(g, C2, A, .25, { seed: 5 }); caps(g, P, A, .25, { seed: 6 }); caps(g, C0, P, .20, { seed: 7 }); caps(g, C3, P, .20, { seed: 8 });
      g.set(M.TRIM, .75); { const b = g.count, x = -e + .09, z = e - .04; for (const [a, v] of [[-z, y], [z, y], [0, y + rh * .60 - .04]]) g.v([x, v, a], [-1, 0, 0], [a, v, 0]); g.quad(b, b + 1, b + 2, b + 2); } g.with({ p: [-e + .10, y + .05, 0] }, q => q.box(.10, .10, e * 2 - .1, { r: .025 }));
    },
    merlon(g, w, h, d, c, i) { g.with({ p: [0, h / 2 - .02, 0] }, q => q.box(w * 1.02, h, Math.max(d, .34), { r: .035, jit: .012, seed: i * 2.1, loc: [i * 1.7, 0, 0] })); },
    merlonMat: M.TRIM, merlonGap: .84, wallMerlonH: .40, gateMerlons: 4,
    slit: null, slitFill: null,
    winTrim(g, c) { const z = c.m.win; if (z.w < .6) return; g.set(M.TRIM, .6); K.arch(g, { ...z, tw: .16, td: .09, len: .26, seed: 6 }); K.slab(g, z.w + .36, .13, .2, [0, -.06, .05], {}); },
    winFill(g, c) { const z = c.m.win; g.set(M.GLASS, .2, .7); const t = (c.t ?? c.m.wallT) / 2 - (z.w > .6 ? .26 : .15); for (const r of [0, PI]) g.with({ r: [0, r, 0] }, q => K.pane(q, { shape: z.shape, w: z.w * 1.06, h: z.h * 1.03, aux: .7, z: t })); if (z.w > .6) for (const r of [0, PI]) g.with({ r: [0, r, 0], p: [0, 0, r ? -t - .05 : t + .05] }, g => { g.set(M.TRIM, .4); K.bars(g, { w: z.w, h: z.h, nx: 1, ny: 2, r: .05, top: K.headY(z.shape, z.w, z.h) }); }); },
    hallWinFill(g, c) { const z = c.m.win; g.set(M.GLASS, .2, .7); K.pane(g, { shape: z.shape, w: z.w * 1.06, h: z.h * 1.03, aux: .7 }); if (z.w > .5) { g.set(M.TRIM, .4); g.with({ p: [0, 0, .06] }, q => K.bars(q, { w: z.w, h: z.h, nx: 1, ny: 2, r: .045, top: K.headY(z.shape, z.w, z.h) })); } },
    gateTrim(g, c) { const z = c.m.gate; g.set(M.TRIM, .7); K.arch(g, { ...z, tw: .24, td: .10, len: .26, gap: .024, seed: 4, r: .02 }); },
    gateFill(g, c) { const z = c.m.gate; g.set(M.GLASS, .5, .55); for (const r of [0, PI]) g.with({ p: [0, 0, -c.m.gateT / 2 + .3], r: [0, r, 0] }, q => K.pane(q, { shape: z.shape, w: z.w * 1.04, h: z.h * 1.02, aux: .55 })); },
    pilasters: false,
    gateDeco(g, c, o) { const m = c.m, w = m.gateW / 2, T2 = m.gateT / 2; for (const s of [1, -1]) g.with({ p: [o.u, 0, 0], r: [0, s < 0 ? PI : 0, 0] }, q => {
      const H = m.gateH - 1.02; for (const x of [-1, 1]) { const u = x * (w - .20), n = Math.round(H / .46); for (let j = 0; j < n; j++) { q.set(M.TRIM, hash(j, x, s), 0); q.with({ p: [u, -.2 + (j + .5) * (H + .2) / n, T2 + .08] }, b => b.box(.46, (H + .2) / n - .008, .30, { r: .025, jit: .008, seed: j + x * 9, loc: [j * 2.1, 0, 0] })); } q.set(M.TRIM, .8); for (const [a, y, h, d] of [[.56, H + .05, .10, .40], [.64, H + .15, .11, .47], [.52, H + .24, .09, .36]]) q.with({ p: [u, y, T2 + .09] }, b => b.box(a, h, d, { r: .025, seed: y })); q.with({ p: [u, .02, T2 + .10] }, b => b.box(.58, .34, .42, { r: .03, seed: 2 })); }
      course(q, m.gateW - .8, .12, .17, [0, m.gate.h + .40, T2 + .03], { len: .7, seed: 3 }); course(q, m.gateW - .8, .07, .12, [0, m.gate.h + .30, T2 + .02], { len: .9, seed: 8 }); }); },

    arches: 3, voussoirs: false, spanMat: M.G, pierW: .50, archTop: -.52, deckT: .16, spring: -1.28, railH: .30,
    bridgeDeco(g, c) { const { w } = c; c.eachArch((zc, r, sy, hh) => { for (const s of [1, -1]) g.with({ p: [s * w * .43, sy, zc], r: [0, s * Q, 0] }, q => { g.set(M.TRIM, .5); K.arch(q, { shape: 'round', w: 1, h: .5, tw: .22, td: .09, n: Math.round((r + hh) * 1.57 / .19) | 1, gap: .026, r: .02, jit: .02, seed: s + 5, ell: [r * 2, hh * 2] }); }); }); },
    pier(g, c, z) { const { w, y1 } = c; for (const s of [1, -1]) { g.set(M.G, .5); g.with({ p: [s * (w * .43 + .06), (y1 - .2) / 2, z] }, q => q.box(.24, -.2 - y1, .5, { r: .03, div: [0, 4, 0], loc: [z, 0, s * 3] })); g.set(M.TRIM, .5); K.slab(g, .36, .24, .66, [s * (w * .43 + .07), c.land.water + .10 - (c.b?.e0 || 0), z], { r: .04 }); } },
    deck(g, c) { const { L, w } = c; g.set(M.PATH, .5); g.with({ p: [0, -.03, L / 2 - .9] }, q => q.box(w * .96, .14, L + 2.6, { r: .03, div: [0, 0, Math.ceil(L / .6)], loc: [0, 0, L / 2] })); },
    rails(g, c) { const { L, w, k } = c, z0 = -.1, z1 = L - .1, zs = [z0 + .15, ...c.piers, z1 - .15]; for (const s of [1, -1]) { const x = s * (w / 2 - .10); g.set(M.G, .5); g.with({ p: [x, .12, (z0 + z1) / 2] }, q => q.box(.24, .42, z1 - z0, { r: .02, div: [0, 0, Math.ceil(L / .5)], loc: [x, .1, L / 2] })); const n = Math.round((z1 - z0) / .60); for (let i = 0; i < n; i++) { g.set(M.TRIM, K.hash(i, 2, s)); K.slab(g, .32, .13, (z1 - z0) / n - .015, [x, .38, z0 + (i + .5) * (z1 - z0) / n], { div: [0, 0, 1], seed: i, r: .03 }); } g.set(M.TRIM, .75); K.slab(g, w * .02 + .10, .09, z1 - z0, [s * (w / 2 + .01), -.13, (z0 + z1) / 2], { div: [0, 0, 8], r: .03 }); for (const z of zs) { g.set(M.TRIM, .8); K.slab(g, .40, .74, .42, [x, .22, z], { r: .035, seed: z }); } } },
    landing(g, c) { const { L, w } = c; for (let i = 0; i < 3; i++) { g.set(M.TRIM, .35 + .2 * i); K.slab(g, w * .335, .16, .62, [(i - 1) * w * .34, .0, L + .22], { r: .03, seed: i }); } },

    turfOpt: { droop: .10, out: .02, drip: 0, rim: .3 },
    cliff(g, c, loop, y1) {
      const { land } = c; g.set(M.ROCK, .5); K.columns(g, loop, { y1, w: [.70, 1.35], flare: .34, out: .20, jz: .20, y0: -.16, drop: .16, bevel: .028, round: .25, jit: .012, split: .6 }); if (c.raised !== undefined && c.raised > 0 && y1 > -1.2) return;
      g.set(M.ROCK, .5); K.boulders(g, loop, { y: land.water + .10, density: .66, s: [.42, .72], out: .66, make: (t, a, i, R) => { g.set(M.ROCK, R() < .72 ? .585 + .08 * R() : .75 + .02 * R(), 0); t.stone(a * 1.2, a * .92, a * .95, { planes: 8, seed: i * 3 + 21, bevel: a * .09, round: .4, jit: a * .015 }); } });
    },
    island(g, c) {
      const { land } = c, R = rng(5), y = land.water; DEFAULT.island(g, c);
      for (const lp of land.rim(-.24, .12)) { let s = 0, i = 0; const n = lp.length; while (s < lp.len - .2) { let w = R.range(.45, 1.0); if (lp.len - s - w < .3) w = lp.len - s; const p = lp[Math.floor((s + w / 2) / lp.len * n) % n]; g.set(M.TRIM, .35 + R() * .5, .001 + R() * .2); g.with({ p: [p.x, land.top(p.x, p.z) - .05 + R() * .03, p.z], r: [R.range(-.03, .03), Math.atan2(p.nx, p.nz), R.range(-.03, .03)] }, q => q.box(w - .03, .26, .62 + R() * .1, { r: .055, jit: .03, seed: i * 3.7, div: [2, 0, 1], loc: [s, 0, 3], warp: v => { v[0] *= 1 + v[2] * .16; } })); s += w; i++; } }
      for (const loop of land.rim(0, .25)) K.quay(g, c, loop, { rows: 4, bh: .27, th: .46, out: .30, y: .10, cap: true, mat: M.TRIM, capMat: M.TRIM, len: [.38, .72], capLen: [.6, .95], r: .028, end: .6 });
      for (const lp of land.rim(1.78, .16)) { g.set(M.K, .5); g.band(lp, 1, (s, j) => [j ? .80 : -.95, y + .012]); }
      tileRows(g, land, [[.78, [T.teal, T.mint, T.deep, T.sage]], [1.12, [T.white, T.white, T.white, T.pale]], [1.47, [T.teal, T.sage, T.mint, T.deep]], [1.82, [T.deep, T.navy, T.deep, T.pine]], [2.17, [T.teal, T.mint, T.teal, T.sage]], [2.50, [T.white, T.white, T.pale]]], y + .014);
    },
    rimTufts: null,
    dress(g, c) {
      const { land, plan } = c, ok = (x, z, a = -.5, b = .15) => land.d(x, z) < a && land.foot(x, z) > b && !c.onPath(x, z, .2), top = (x, z) => land.top(x, z), R = c.rng;
      const bush = (x, z, r, q) => { if (!ok(x, z, -.35, r * .1)) return; for (let i = 0; i < 7; i++) { const a = i * 2.4 + q() * 1, d = i ? r * q.range(.35, .75) : 0, s = r * q.range(.42, .62); g.set(M.LEAF, q(), 0); g.with({ p: [x + Math.sin(a) * d, top(x, z) + s * .45, z + Math.cos(a) * d], r: [q() * 3, q() * 3, 0] }, k => k.ball(s, { s: [1, .82, 1], seg: 12, jit: s * .30, jf: 5 / s * .3 })); } };
      for (const f of plan.W.values()) { const r = rng(3 + +f.id.slice(1)), gates = plan.openingsOn(f.id).filter(o => o.kind === 'gate').map(o => f.u(o.s)); for (let u = f.r0 + .4; u < f.L - f.r1 - .3; u += r.range(.55, 1.0)) { if (gates.some(q => Math.abs(q - u) < plan.m.gateW / 2 + .2)) continue; const p = f.at(u, 0, f.t / 2 + .34 + r() * .5); if (r() < .75) bush(p[0], p[2], r.range(.18, .34), r); } for (const k of [.28, .7]) { const p = f.at(f.L * k, 0, -f.t / 2 - 1.0); bush(p[0], p[2], .55, r); } }
    },
    // buildings: the same ashlar under the same pantiles
    hallMat: M.WALL, roofMat: M.H, bargeMat: M.TRIM, braceMat: M.WALL, eaveOut: .24, vergeOut: .16, roofSag: .02, tileOpt: { rows: 0 }, slopeOpt: null, ridge: null,
    /** Round roofs: a many-sided cone of the same pantiles. */
    spireRoof(g, c, y, r, kk) {
      const n = r > 2 ? 14 : r > 1 ? 10 : 8, h = r * (r > 2 ? .56 : .72), w = r > 1 ? .27 : .17, A = [0, y + h, 0], C = Array.from({ length: n }, (_, i) => { const a = (i + .5) / n * TAU; return [Math.sin(a) * r * 1.05, y + .03, Math.cos(a) * r * 1.05]; }); g.set(M.TRIM, .3); g.lathe([[.05, y - .06], [r * 1.01, y - .06], [r * 1.02, y + .03], [.05, y + .03]], { seg: n * 3, crease: 40 });
      for (let i = 0; i < n; i++) { const p = C[i], q = C[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[2] - p[2]); tiledPoly(g, [p, q, A], [(q[0] - p[0]) / l, 0, (q[2] - p[2]) / l], { w, seed: 3 + i, eave: true }); caps(g, p, A, w * .8, { seed: 4 + i }); } g.set(M.TRIM, .7); g.with({ p: [0, y + h, 0] }, q => q.ball(Math.min(.22, r * .16), { seg: 10 }));
    },
    gable(g, c, o) { const k = Object.assign(Object.create(c.k), { ridge: null }); DEFAULT.gable(g, { ...c, k }, o); const eo = o.eave ?? k.eaveOut, L = o.L + 2 * (o.verge ?? k.vergeOut), hw = o.D / 2, y0 = o.y - eo * o.rise / hw * .72 + .05, e = hw + eo, a = [-L / 2, o.y + o.rise + .05, 0], b = [L / 2, o.y + o.rise + .05, 0]; tiled(g, [-L / 2, y0, e], [L / 2, y0, e], b, a, { seed: 2, w: o.small ? .16 : .235 }); tiled(g, [L / 2, y0, -e], [-L / 2, y0, -e], a, b, { seed: 3, w: o.small ? .16 : .235 }); caps(g, a, b, o.small ? .16 : .26); },
    leanRoof(g, c) { const { W: BW, D, H, rise } = c, k = Object.create(c.k); DEFAULT.leanRoof(g, { ...c, k }); const eo = k.eaveOut, L = BW + 2 * k.vergeOut * .7; tiled(g, [-L / 2, H - eo * rise / D + .05, D / 2 + eo], [L / 2, H - eo * rise / D + .05, D / 2 + eo], [L / 2, H + rise + .05, -D / 2 + .02], [-L / 2, H + rise + .05, -D / 2 + .02], { seed: 5 }); },
    pinnacle(g, c, p, s) { g.with({ p }, q => { q.set(M.WALL, .6); q.with({ p: [0, s * .55, 0] }, b => b.box(s, s * 1.1, s, { r: .03, seed: 5 })); q.set(M.TRIM, .6); K.slab(q, s * 1.2, .1, s * 1.2, [0, s * 1.1, 0], {}); hip(q, s * .66, s * .66, s * 1.14, s * .8, { w: s * .26, tl: .26, cap: s * .28, seed: 2 }); }); },
    finial: null, flag: null,
    water(g, c) { K.sea(g, c.land.water, 110, { rows: 12 }); },
  },
  glsl: {
    lib: TESS + `
const vec3 LX=vec3(-.70,.46,.55); // the sun as seen from the front, for the flat sky panel
/// what hangs behind the sea: a night-blue sky of tile fans, and the first rows under the white line. m: x across, y up from the horizon. a: 0 when m lies lower than those rows
vec4 backdrop(vec2 m,float px){float h=crv(m.x),dh=(crv(m.x+.15)-crv(m.x-.15))/.3;float x0=m.x+dh*(m.y-h)/(1.+dh*dh);dh=(crv(x0+.15)-crv(x0-.15))/.3;float v=(m.y-crv(x0)-dh*(m.x-x0))/sqrt(1.+dh*dh);vec2 ax=normalize(vec2(1.,dh)),p;Ts t;vec3 c,n;float inT;
 if(v<-5.*TH)return vec4(0);float sd=1.,r;
 // drifting patch of pale tiles
 float cw=-1.,cy=0.;for(int i=0;i<4;i++){vec4 K=i==0?vec4(9.75,1.42,2.25,.44):i==1?vec4(21.,2.3,2.7,.5):i==2?vec4(31.5,1.9,2.,.42):vec4(-19.5,2.6,2.4,.46);float dx=m.x-K.x;dx-=48.*floor(dx/48.+.5);float e=1.-sq(dx/K.z);if(e>0.){cw=K.w*pow(e,.35);cy=K.y-.06*dx+.10*sin(dx*1.7+uTime*.2);}}
 if(cw>0.&&abs(m.y-cy)<cw){float d=m.y-cy;p=vec2(m.x,d+TH*.5);ax=vec2(1.,0.);t=tsr(p,vec2(.40,TH*.86),7.);bool rim=cw-abs(d)<TH*.62;if(rim){t=tsr(vec2(m.x,cw-abs(d)),vec2(.44,TH*.62),9.);}float k=t.id;c=rim?GL[0]:k<.45?GL[1]:k<.8?GL[2]:GL[15];}
 else if(v<2.*TH){p=vec2(x0,v);t=tsr(p,vec2(.44,TH),2.);r=t.row;float k=t.id;if(r<-.5){c=r>-1.5?(k<.93?GL[0]:GL[14]):r>-4.5?(k<.55?GL[1]:k<.80?GL[2]:k<.86?GL[0]:GL[15]):x0<-6.||x0>14.?(k<.8?GL[0]:GL[2]):(k<.5?GL[1]:k<.8?GL[15]:GL[3]);}else c=k<.35?GL[6]:k<.60?GL[12]:k<.92?GL[8]:k<.95?GL[0]:GL[9];}
 else{ // fans of rows, each swung from its own centre
  vec2 cs=vec2(8.,4.6),mm=m+(nz22(m*vec2(.3333,.40))-.5)*2.4,g=mm/cs,i0=floor(g);float bd=9.,b2=9.;vec2 cc=vec2(0),hh=vec2(0);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 k=i0+vec2(i,j),w=vec2(mod(k.x,6.),k.y),h2=hash22(w+11.),q=(k+.2+.6*h2)*cs,e=(mm-q)/cs;float d=dot(e,e);b2=min(b2,max(d,bd));if(d<bd){bd=d;cc=q;hh=hash22(w+47.);}}
  float R=6.5+11.*hh.x,a=(hh.y<.5?1.5708:-1.5708)+(hash11(hh.x*91.)-.5)*1.3;vec2 O=cc+vec2(cos(a),sin(a))*R,e=m-O;float l=length(e),rw=(floor(l/TH)+.5)*TH;p=vec2(atan(e.x,abs(e.y))*rw,l);t=tsr(p,vec2(.39,TH),hh.x*50.);ax=vec2(e.y,-e.x)/l*sign(e.y);if(e.y<0.)t.b.y=-t.b.y;t.e=min(t.e,(sqrt(b2)-sqrt(bd))*2.6-.014);
  float k=t.id,k2=fract(k*37.3),side=sin((m.x+1.)*.1309),z=nz(m*vec2(.3333,.42)+3.)+(k2-.5)*.34;vec3 b=mix(GL[8],GL[12],smoothstep(.36,.60,z+side*.22+.02*m.y));b=mix(b,GL[6],smoothstep(.56,.74,z+side*.22));b=mix(b,GL[9],smoothstep(-.2,-.9,side)*smoothstep(1.5,4.5,m.y)*step(.25,k2));
  b=mix(b,GL[10],step(.70,nz(vec2(p.x*.21,t.row*.83+hh.x*20.)))*step(.2,k2)*.8);c=b*(.8+.45*k2);float q=hash11(k*511.);if(q<.034)c=GL[11]*1.1;else if(q<.070)c=GL[0];else if(q<.10)c=mix(GL[10],GL[2],.4);}
 vec3 col=tile(c,t,m,ax,px,n,inT);float d=dot(n,LX);vec3 H=normalize(LX+vec3(.10*sin(uTime*.5),.12*sin(uTime*.37+1.),1.));float gl=pow(sat(dot(n,H)),60.),lit=.50+.72*sat(d);bool gold=c.r>c.b*3.;
 col=col*lit+(gold?c*1.1:vec3(.75,.80,.85)*.30)*gl;float sh=smoothstep(-.012,.030,t.e+dot(t.b,vec2(dot(ax,LX.xy),dot(vec2(-ax.y,ax.x),LX.xy)))*.02);vec3 gr=groutC(m)*vec3(.94,.96,1.03)*mix(.38,.98,sh);return vec4(mix(gr,col,inT),1.);}`,
    sky: `vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5)return ${C('#6f7f95')};vec2 q=skyQ(uv);return backdrop(vec2(q.x-12.,max(q.y,0.)),uView.z/uRes.y).rgb;}`,
    surface: `
#define LS 1.62
float seaSh=1.;
float seaCrest(float i,float x){float a=hash11(i*7.3+2.)*6.283,b=hash11(i*3.1+5.)*6.283;return i*LS+.44*sin(x*(.55+.25*hash11(i+31.))+a+uTime*.10)+.20*sin(x*1.37+b-uTime*.07);}
const int SQ[40]=int[40](0,1,2,6,5,3,6,1, 6,5,4,1,6,6,3,5, 0,4,4,6,1,6,5,3, 1,2,3,6,5,4,6,3, 7,6,3,1,5,6,15,4);
/// the sea in overlapping waves of tiles, nearest wave on top. m=(across, down)
vec3 seaTiles(vec2 m,float px,out vec3 n,out float inT){
 float i0=floor(m.y/LS),L=-99.,v=0.,s=0.;vec2 ax=vec2(1.,0.);float sq_=0.,fc=-1.;
 for(int k=2;k>=-2;k--){float i=i0+float(k),cw=5.2+2.6*hash11(i+3.),cx=floor(m.x/cw+hash11(i*5.7)),h=hash12(vec2(cx,i+40.));
  if(h<.52){float Rf=mix(1.25,cw*.48,hash12(vec2(cx+7.,i))),X=(cx+.5+.0*h-hash11(i*5.7))*cw+(cw*.5-Rf)*(h/.26-1.)*.9,Y=seaCrest(i,X)+Rf*.90;vec2 d=m-vec2(X,Y);float l=length(d);if(l<Rf){L=i;v=Rf-l;float rw=Rf-(floor(v/TH)+.5)*TH;s=atan(d.x,-d.y)*max(rw,.12);ax=normalize(vec2(-d.y,-d.x)+1e-4);sq_=floor(h*97.);if(l<TH*1.15){fc=TH*1.15-l;}break;}}
  float cr=seaCrest(i,m.x);if(m.y>cr){float g=(seaCrest(i,m.x+.12)-seaCrest(i,m.x-.12))/.24;float x0=m.x+g*(m.y-cr)/(1.+g*g);g=(seaCrest(i,x0+.12)-seaCrest(i,x0-.12))/.24;L=i;v=max((m.y-seaCrest(i,x0)-g*(m.x-x0))/sqrt(1.+g*g),0.);s=x0;ax=normalize(vec2(1.,-g));break;}}
 // the patch of long cream slivers where the sun sits on the water
 vec2 m0=m;m.x=laneX(48.)-.495;vec2 gq=(m-vec2(-9.75,4.0))/vec2(2.95,3.35);float gt=max(max(-12.9-m.x,0.)/6.5,max(m.x+8.4,0.)/3.6);gq.y/=sqrt(max(1.-gt*gt,1e-3));float ge=max(max(gq.x+.16*(nz(m*vec2(.35,2.9))-.5)*2.,gt+.5*(nz(m*vec2(.35,2.9)+7.)-.5)),abs(gq.y)+(.04+.10*gt)*sin(m.x*2.));
 if(ge<1.){vec2 u=vec2(m.x+uTime*.02,m.y+.05*sin(m.x*1.3)+.03*sin(m.x*3.1+uTime*.12));float e=-1.,big=0.;
  for(int k=0;k<2;k++){float rh=.235,r=floor(u.y/rh+float(k)*.37),lw=.95+.5*hash11(r*2.3+float(k)*7.),x=u.x/lw+hash11(r*3.7+float(k)*11.)*7.,c=floor(x),f=x-c,id=hash12(vec2(c+float(k)*31.,r));float pk=.22+.56*fract(id*7.3),t=f<pk?f/pk:(1.-f)/(1.-pk),wd=(.022+.040*fract(id*13.7))*pow(smoothstep(0.,1.,t),1.25)*(.80+.5*nz(vec2(u.x*5.,r*3.+float(k))));float yy=(fract(u.y/rh+float(k)*.37)-.5)*rh+(fract(id*5.1)-.5)*.10+(f-.5)*.05*(fract(id*3.)-.5);if(id<.62)e=max(e,wd-abs(yy)-.004);}
  float n1=nz(vec2(u.x*.55,u.y*2.6)+3.),n2=nz2(vec2(u.x*1.6,u.y*5.)+9.);vec3 b=mix(GL[3],GL[15],smoothstep(.60,.30,n1)*.35);b=mix(b,mix(GL[5],GL[8],.5),smoothstep(.36,.55,n1));b=mix(b,mix(GL[6],GL[8],.35),smoothstep(.54,.70,n1+.25*(n2-.5)));b*=.70+.62*n2;b+=vec3(.05,.06,.06)*smoothstep(.55,.9,nz2(m*vec2(7.,9.)));b*=.8+.4*grain(m*8.);
  float ln=abs(n1+.25*(n2-.5)-.5);b*=mix(.72,1.,smoothstep(.0,.03,ln));
  inT=1.;n=normalize(vec3((nz22(m*3.)-.5)*.3,1.));float w=max(px*.8,.004);vec3 cr=GL[0]*(.78+.40*nz(m*5.))*(.9+.2*grain(m*9.));b*=mix(1.,.62,smoothstep(-.035,-.005,e));return mix(b,cr,smoothstep(-w,w,e));}m=m0;
 int sq0=int(mod(L*3.+sq_+100.,5.))*8,ro=int(min(floor(v/TH),7.));Ts t=tsr(vec2(s,v),vec2(.43,TH),L*1.7+sq_);vec3 c=GL[SQ[sq0+ro]];float k=t.id;
 if(ro>0||SQ[sq0]!=0){if(k<.12)c=GL[1];else if(k<.22)c=GL[3];else if(k<.29)c=GL[5];else if(k<.315)c=GL[0];else if(k<.33)c=GL[4];}t.b.y=-t.b.y;if(fc>0.){t.e=min(fc-.03,.1);t.id=.4;c=GL[2];}
 seaSh=smoothstep(-.02,.02,t.e+dot(t.b,vec2(dot(ax,vec2(-.83,.56)),dot(vec2(-ax.y,ax.x),vec2(-.83,.56))))*.020);return tile(c,t,m,ax,px,n,inT);}
/// bump from a height field, by screen derivatives
vec3 bumpH(vec3 N,vec3 w,float h){vec3 dx=dFdx(w),dy=dFdy(w),r1=cross(dy,N),r2=cross(N,dx);float det=dot(dx,r1);vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);float lm=.55*abs(det),gl=length(g);g*=min(1.,lm/max(gl,1e-9));return normalize(abs(det)*N-g);}
/// weathered limestone. returns colour, h height
vec3 lime(vec2 p,float id,out float h){vec2 o=p+id*vec2(37.,19.);float a=nz(o*1.3),b=nz2(o*3.1),g=grain(p*7.),f=nz(p*.55+3.),v=nz2(p*vec2(5.5,4.)+id*9.);vec3 c=mix(${C('#d2c4b5')},${C('#f9f1ea')},smoothstep(.10,.80,a*.6+id*.4));
 c=mix(c,${C('#d1ab7e')},smoothstep(.72,1.,fract(id*7.7))*.50*(.5+a));c=mix(c,${C('#ddc4a4')},smoothstep(.55,.8,b)*.35);c=mix(c,${C('#a59c90')},smoothstep(.62,.9,fract(id*3.3))*.45);
 float st=smoothstep(.46,.70,f+.30*(v-.5)+.12*(id-.5));c=mix(c,${C('#8d8172')},st*(.30+.35*v));float sp=smoothstep(.50,.80,grain(p*3.+id)+.35*(nz2(p*13.)-.5))*smoothstep(.38,.66,f+.25*(b-.5));c*=1.-.34*sp;c*=.84+.32*g;h=.004*g+.035*a+.012*b;return c;}
float tn(vec3 p){return n3(p);}
float cracks(vec2 p,float th){vec2 q=p+(nz22(p*2.6)-.5)*.55+(nz22(p*8.)-.5)*.10;vec4 v=voro(q*.75);return smoothstep(th,th*.25,v.y)*smoothstep(.58,.68,nz(p*.6+9.));}
/// irregular coursed blocks: x joint distance, y id, zw local
vec4 ashlar(vec2 uv,vec2 sz,bool big){vec2 q=uv+(nz22(uv*.9+5.)-.5)*(big?vec2(.10,.12):vec2(.05,.03))+(nz22(uv*3.7)-.5)*(big?.040:.014);vec4 b=blk(q,sz,.95,.022);float r=floor(q.y/sz.y),id=b.y;if(big&&hash12(vec2(floor(q.x/2.6),r+9.))<.14){vec4 v=voro(q*vec2(1.0,1.55)+7.);float d=v.y*.8;b.x=min(b.x,d);id=fract(id+hash12(v.zw)*.6);}b.x+=(nz(uv*8.)-.5)*.012;return vec4(b.x,id,b.zw);}
void surface(P p,inout S s){vec3 w=p.w,l=p.l,N=p.gn;int m=p.m;float px=p.px,h=0.;s.rough=1.;gB=N;
 if(m==M_WATER){vec2 q=camQ(w.xz);float hz=toHz(),sx=(gl_FragCoord.x/uRes.x-.5)*uView.z*uView.w-uView.x*SKYR-12.;vec4 b=backdrop(vec2(sx,-hz),px);if(b.a>.5){s.alb=b.rgb;s.env=1.;return;}
  vec3 n;float in_;vec2 mm=vec2(q.x-.495,(q.y+13.97)*.5807);vec3 c=seaTiles(mm,px,n,in_);s.alb=mix(groutC(mm)*mix(.45,1.05,seaSh),c,in_);n=mix(vec3(0.,0.,1.),n,in_);float cc=cos(gAz),ss=sin(gAz);s.n=normalize(vec3(cc,0.,-ss)*n.x-vec3(ss,0.,cc)*n.y+vec3(0.,1.,0.)*n.z);s.coat=in_;return;}
 if(m==M_A){vec3 c=GL[int(clamp(floor(p.tint*16.),0.,15.))];float id=p.aux;float v=nz2(w.xz*vec2(4.7,5.3)+id*57.);c*=.72+.60*nz(w.xz*2.6+id*91.);c=mix(c,vec3(.50,.53,.50),smoothstep(.62,.92,v)*.16);c*=.88+.24*grain(w.xz*9.);s.alb=c;s.n=normalize(N+vec3(nz(w.xz*3.+id*40.)-.5,0.,nz2(w.xz*3.+id*40.)-.5)*.25);s.coat=1.;return;}
 if(m==M_K){s.alb=groutC(w.xz)*.75;return;}
 vec2 uv=abs(N.y)>.72?l.xz:vec2(l.x+l.z,l.y);
 if(m==M_WALL||m==M_G){vec4 b=ashlar(uv,m==M_G?vec2(.50,.235):vec2(1.08,.50),m==M_WALL);float id=b.y;vec3 c=lime(uv,id,h);{float q=fract(id*13.7);c=mix(c,c*vec3(.70,.655,.60),smoothstep(.80,.92,q)*(.55+.45*nz(uv*2.3+id*7.)));c=mix(c,c*vec3(.88,.83,.75),smoothstep(.62,.66,q)*step(q,.78)*.8);c=mix(c,${C('#fbf4ec')},step(q,.16)*.35);}float jw=(m==M_G?.004:.006)+(m==M_G?.007:.014)*nz(uv*3.),j=smoothstep(jw+max(px*.8,.005),jw*.3,b.x);h+=.012*smoothstep(0.,.07,b.x);c=mix(c,c*vec3(1.10,1.07,1.02),smoothstep(.09,.03,b.x)*.6);c=mix(c,${C('#6a543c')},j*.86);
  float k=cracks(uv,.014);c=mix(c,${C('#6a563f')},k*.6);float low=smoothstep(1.3,.0,w.y+.7*(nz(uv*1.7)-.5));if(m==M_WALL)c=mix(c,c*${C('#e6d6bf')}*1.12,.18+low*.35);if(N.z>.5&&m==M_WALL&&abs(l.z)<.01)c*=.97;s.alb=c;gB=bumpH(N,w,h);s.ao*=1.-.4*j;return;}
 if(m==M_TRIM){float id=p.tint;vec3 c=lime(uv+id*17.,id,h);c=mix(c,${C('#f4e8d6')},.15);if(p.aux>.0005){c=mix(c,${C('#97936c')},smoothstep(.45,.7,nz(w.xz*1.3))*.40);c=mix(c,${C('#d3bd99')},.35);}float k=cracks(uv*1.3+id*9.,.012);c=mix(c,${C('#6b5439')},k*.5);s.alb=c;gB=bumpH(N,w,h);return;}
 if(m==M_ROOF){float id=p.tint;vec3 c=mix(${C('#b05a3c')},${C('#dd9c7c')},id);c=mix(c,${C('#cd7c5c')},.4);float n=nz(w.xz*3.+w.y*2.+id*30.);c*=.74+.5*n;c=mix(c,${C('#d9a27c')},smoothstep(.62,.8,nz2(w.xz*4.+w.y*3.+id*11.))*.45);c*=mix(1.,.55,smoothstep(.76,.90,l.y)*step(l.z,.5));c*=mix(1.,.72,smoothstep(.06,.0,l.y)*step(l.z,.5));c*=mix(1.,.62,smoothstep(.80,1.,abs(l.x))*step(l.z,1.5));c+=.05*smoothstep(.5,.0,abs(l.x+.2))*step(l.z,.5);s.alb=c*(l.z>1.5?.45:1.);s.ao*=1.-.6*p.aux;h=.012*n+.006*grain(w.xz*7.+w.y);gB=bumpH(N,w,h);return;}
 if(m==M_H){s.alb=${C('#5a2a16')};return;}
 if(m==M_PATH){vec2 q=vec2(uv.y,uv.x)+(nz22(uv*1.9)-.5)*.05;vec4 b=blk(q.yx,vec2(.66,.50),.8,.02);b.x+=(nz(uv*8.)-.5)*.010;vec3 c=lime(uv,b.y,h);c=mix(c,${C('#e0b483')},smoothstep(.55,.95,fract(b.y*5.3))*.6);c=mix(c,${C('#efdfca')},.12);float j=smoothstep(.020,.006,b.x);c=mix(c,${C('#77603f')},j*.80);h+=.014*smoothstep(0.,.07,b.x);s.alb=c;gB=bumpH(N,w,h);s.ao*=1.-.3*j;return;}
 if(m==M_GROUND){vec2 q=w.xz+(nz22(w.xz*1.7)-.5)*.28;vec4 v=voro(q*1.15);float id=hash12(v.zw+3.);vec3 c=lime(w.xz+id*9.,id,h);c=mix(c,${C('#e2d5bf')},.35);{float q=fract(id*7.7);c*=q>.80?vec3(.80,.74,.64):q>.62?vec3(.90,.90,.78):q<.14?vec3(1.05,1.03,1.):vec3(1.);}float mo=smoothstep(.46,.68,nz(w.xz*.62+4.)+.12*(id-.5));c=mix(c,mix(${C('#7d8054')},${C('#a6a274')},nz2(w.xz*3.)),mo*.70);float jw=.014+.022*nz(w.xz*2.7),j=smoothstep(jw+.012,jw*.4,v.y/1.15);c=mix(c,mix(${C('#6d5c3e')},${C('#5c6038')},mo),j*.72);h=h*1.2+.018*smoothstep(0.,.10,v.y);s.alb=c;gB=bumpH(N,w,h);s.ao*=1.-.35*j;return;}
 if(m==M_ROCK){float id=p.tint,k=fract(id*5.17);vec3 o=l+id*vec3(17.,5.,11.);float a=tn(o*.9),b=tn(o*3.1),g=grain((abs(N.y)>.7?w.xz:vec2(w.x+w.z,w.y))*6.)*.7+.3*b,e=tn(o*.6+7.);vec3 c=k<.33?mix(${C('#cdb79c')},${C('#f0e0cc')},a):k<.45?mix(${C('#8a7d70')},${C('#b3a493')},a):k<.88?mix(${C('#4c4648')},${C('#786f6b')},a):mix(${C('#b08a60')},${C('#dcbd94')},a);c=mix(c,${C('#b87c48')},smoothstep(.60,.78,e)*.62);c=mix(c,${C('#e8d8c2')},smoothstep(.58,.76,b)*.35);c=mix(c,${C('#6e6257')},smoothstep(.62,.80,tn(o*1.7+3.))*.45);
  float cr=smoothstep(.030,.010,abs(e-.47))*smoothstep(.5,.62,a);c=mix(c,${C('#4a3a2c')},cr*.35);c*=.70+.60*g;c*=mix(.80,1.,smoothstep(.30,.5,tn(o*6.)));c=mix(c,c*vec3(.55,.60,.50),smoothstep(.35,-.05,w.y-uWater)*.6);h=.05*a+.02*b+.008*g;s.alb=c;gB=bumpH(N,w,h*1.3);return;}
 if(m==M_LEAF){float id=p.tint;vec3 q=w*7.;vec2 u=abs(N.y)>.6?q.xz:abs(N.x)>abs(N.z)?q.zy:q.xy;vec4 v=voro(u+id*7.);float k=hash12(v.zw);vec3 c=mix(${C('#1d3a30')},${C('#4d6b4c')},k);c=mix(c,${C('#8d8a58')},step(.80,fract(k*7.))*.6);c*=.35+.9*smoothstep(.0,.16,v.y);s.alb=c*(.7+.5*tn(w*3.));h=.03*smoothstep(0.,.2,v.y);gB=bumpH(N,w,h);return;}
 if(m==M_GLASS){s.alb=${C('#3a271a')};s.ao*=1.-p.aux;return;}
 if(m==M_WOOD||m==M_CLOTH||m==M_TRUNK){s.alb=${C('#7a5536')};return;}
 vec3 c=lime(uv,p.tint,h);s.alb=c;gB=bumpH(N,w,h);}`,
    shade: `vec3 shade(P p,inout S s){vec3 L=uSun,V=p.V,n=p.m==M_WATER||p.m==M_A?s.n:gB;
 if(p.m==M_WATER&&s.env>.5)return s.alb*mix(vec3(.42,.46,.52),vec3(1.),p.sh);
 float nl=sat(dot(n,L)),ng=smoothstep(-.02,.12,dot(p.gn,L)),sh=p.sh*ng;
 vec3 amb=mix(vec3(.24,.18,.13),vec3(.23,.20,.175),n.y*.5+.5);float side=sat(dot(n,normalize(vec3(-.25,.10,.95))));amb*=.56+1.12*side;
 if(p.m==M_WATER||p.m==M_A||p.m==M_K)amb=vec3(.24,.25,.26);
 if(p.m==M_A)s.alb*=vec3(.95,.945,.95);vec3 c=s.alb*(vec3(1.36,1.30,1.225)*nl*sh+amb*s.ao);
 if(s.coat>.0){vec3 H=normalize(L+V+vec3(.05*sin(uTime*.5+p.w.x),0.,.05*sin(uTime*.41+p.w.z)));c+=vec3(1.,.97,.9)*pow(sat(dot(n,H)),90.)*.42*s.coat*sh+vec3(.55,.65,.75)*pow(1.-sat(dot(n,V)),4.)*.10*s.coat;}
 return c;}`,
    haze: `vec3 haze(vec3 c,P p){return c;}`,
    finish: `vec3 finish(vec2 uv){vec3 c=sample_(uv);return contrast(satu(c,1.02),1.05,.45);}`,
  },
});
