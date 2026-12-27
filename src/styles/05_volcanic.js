// Lava crust and temperature banding adapted from glsl-studies thermal/01 and thermal/06 (gokayfem).
import { C, S } from '../render/common.glsl.js';
import { defineStyle } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { LIB } from './_glsl.js';
import { atScreen, spiral, strap, squarish, EDGE, SKYLIB } from './_d_util.js';
const { M, TAU, PI, clamp, mix, rng, smooth, polar } = K;

/** Convex block with sloped, chamfered sides: half-widths at the foot and head, height h. */
const block = (g, w0, d0, w1, d1, h, o = {}) => { const sx = (w0 - w1) / h, sz = (d0 - d1) / h, c = o.c ?? .2, L = (x, y, z, d) => { const l = Math.hypot(x, y, z); return [x, y, z, d / l]; }; const P = [L(1, sx, 0, w0), L(-1, sx, 0, w0), L(0, sz, 1, d0), L(0, sz, -1, d0), L(0, 1, 0, h), L(0, -1, 0, .02)]; const cc = (w0 + d0) * (1 - c * .5); for (const a of [-1, 1]) for (const b of [-1, 1]) P.push(L(a, (sx + sz), b, cc)); if (o.top) for (const [x, z, w] of [[1, 0, w1], [-1, 0, w1], [0, 1, d1], [0, -1, d1]]) P.push(L(x, 1, z, h + w - o.top)); g.gem(P, { bevel: o.bevel ?? .05, round: .45, size: 9, jit: o.jit ?? .015, seed: o.seed ?? 0, loc: o.loc }); };
const tri = (g, w, h, d, z) => g.with({ p: [0, 0, z] }, q => q.extrude([[-w / 2, 0], [w / 2, 0], [0, h]], d, { bevel: .015, bs: 1 }));
/** Row of zigzag relief along x. */
const zigzag = (g, w, h, y, z, n) => { const P = []; for (let i = 0; i <= n * 2; i++) P.push([-w / 2 + w * i / (n * 2), y + (i % 2 ? h : 0), z]); g.tube(P, .032, { seg: 4, sub: 1, cap: false }); };
const chevron = (g, w, h, y, z, r = .04) => g.tube([[-w / 2, y, z], [0, y + h, z], [w / 2, y, z]], r, { seg: 4, sub: 1 });

export default defineStyle({
  id: 'volcanic', n: 5, name: 'Volcanic poster', blurb: 'Black carved stone with ram horns over flat, swirling lava.', accent: '#ffd45e', chrome: { bg: '#241817', ink: '#ffd9a8', hi: '#f0602a' },
  sun: { az: -146, el: 50, color: '#ffe2c4', int: 1.6, soft: .0009 }, amb: { sky: '#6a5a5a', gnd: '#c2441c', k: .6 }, exposure: 1, tone: 'none',
  post: { ao: { r: .8, k: .9, tint: '#120606' }, bloom: .12, bloomTh: .85, mirror: false },
  land: { water: -2.3, wob: 1.0, wf: .46, tm: 1.75, wm: 2.1, rough: .1, dome: 0, islet: [2.35, 2.0] },
  metrics: { towerR: 1.3, towerH: 6.9, roofH: 2.3, wallH: 3.6, wallT: 1.3, gateT: 1.9, gateW: 2.75, gateH: 4.75, bridgeW: 2.1, towerTop: .5, gate: { w: 1.35, h: 2.4, shape: 'pointed' }, win: { w: 1.0, h: 1.75, shape: 'pointed' }, slit: { w: .16, h: .7, shape: 'rect' } },
  kit: {
    prof: (t, a = 0) => squarish(a, 1.68) * (1.0 + .27 * (1 - t) ** 1.25),
    bodyStep: .16, bodyV: .5, corbels: null, parapet: null, drum: null, flag: null, finial: null, stringcourse: false, niche: null, pilasters: false,
    terrace(g, c, y1) { const { k, land } = c; K.turf(g, land, { ...k.turfOpt, step: .5, rim: .36 }); K.skirt(g, land, y1); for (const loop of land.rim(0, .42)) { g.set(M.ROCK, .5); k.cliff(g, c, loop, y1); } },
    // buildings: heavy basalt slabs with the fire showing through the joints
    roofMat: M.G, bargeMat: M.TRIM, tileH: .6, tileW: .78, tileOpt: { shape: 'square', thick: .09, lift: .06, jit: .3, fit: .95, nu: 2 },
    ridge(g, c, o) { const n = Math.max(2, Math.round(o.L / .8)), R = rng(c.seed + 3); for (let i = 0; i < n; i++) { const x = (i + .5) / n * o.L - o.L / 2; g.set(M.TRIM, R()); g.with({ p: [x, o.y + o.sag(x, 1) + .05, 0], r: [0, 0, R.range(-.05, .05)] }, q => q.extrude([[-.26, -.2], [.26, -.2], [.12, .14], [-.12, .14]], o.L / n * .93, { bevel: .03, r: [0, PI / 2, 0] })); } if (o.small) return; for (const s of [-1, 1]) g.with({ p: [s * (o.L / 2 - .1), o.y + .02, 0], r: [0, 0, -s * .22] }, q => { q.set(M.B, .5); q.lathe([[.17, 0], [.15, .25], [.09, .6], [.012, 1.0]], { seg: 6, crease: 30 }); }); },
    spireRoof(g, c, y, r, kk) { const h = r * 2.5; g.with({ p: [0, y, 0], r: [0, PI / 4, 0] }, q => { q.set(M.B, .5); q.lathe([[.02, -.1], [r * 1.24, -.1], [r * 1.28, .1], [r * .92, .24], [r * .5, h * .55], [.03, h]], { seg: 4, crease: 20 }); q.set(M.TRIM, .5); for (let i = 0; i < 4; i++) q.with({ r: [0, i * PI / 2, 0] }, z => z.tube([[0, .12, r * 1.24], [0, .3, r * .92], [0, h * .55, r * .52], [0, h, .02]], r * .09, { seg: 4, sub: 1 })); }); K.finial(g, [0, y + h - .06, 0], r * .9, r * .17); },
    slitFill(g, c) { g.set(M.GLOW, .5); K.pane(g, { shape: 'rect', w: .5, h: .8, z: .1 }); },
    towerDeco(g, c) {
      const { R, H, k } = c, f = v => R * (1 + .27 * (1 - clamp(v / H)) ** 1.25);
      for (let i = 0; i < 4; i++) g.with({ r: [0, i * PI / 2, 0] }, q => { // carved faces
        const at = (y, fn) => q.with({ p: [0, y, f(y) + .015], r: [-.07, 0, 0] }, fn);
        q.set(M.TRIM, .4); for (const s of [-1, 1]) { q.tube([[s * .3, H * .985, f(H) + .03], [s * .3, H * .62, f(H * .62) + .03], [s * .62, H * .5, f(H * .5) + .03], [s * .62, H * .3, f(H * .3) + .03]], .06, { seg: 4, sub: 1 }); q.tube([[s * .16, H * .98, f(H) + .02], [s * .16, H * .66, f(H * .66) + .02], [0, H * .6, f(H * .6) + .02]], .045, { seg: 4, sub: 1 }); }
        at(H * .66, z => { z.set(M.GLOW, .7); z.extrude([[-.1, 0], [.1, 0], [.13, 1.5], [-.13, 1.5]], .06, { bevel: .005, bs: 1 }); z.with({ p: [0, -.02, .02], r: [0, 0, PI / 4] }, t => t.box(.13, .13, .05, { r: .01 })); });
        at(H * .26, z => { z.set(M.GLOW, .7); z.extrude([[-.12, 0], [.12, 0], [.05, 1.5], [-.05, 1.5]], .06, { bevel: .005, bs: 1 }); });
        at(.42, z => { z.set(M.TRIM, .5); chevron(z, 1.5, .95, 0, .05, .07); chevron(z, 1.12, .7, 0, .06, .045); chevron(z, .8, .48, 0, .06, .045); z.set(M.GLOW, .6); tri(z, .36, .24, .05, .05); z.set(M.TRIM, .3); z.with({ p: [0, -.1, .04] }, t => t.box(1.9, .15, .18, { r: .03 })); });
      });
      for (let i = 0; i < 4; i++) g.with({ r: [0, PI / 4 + i * PI / 2, 0] }, q => q.with({ p: [0, -.12, f(0) * 1.17] }, z => { z.set(M.WALL, .3 + i * .1); block(z, .52, .36, .4, .22, 1.55, { seed: i * 3, c: .3, loc: [i * 4, 0, 0] }); z.set(M.TRIM, .6); z.with({ p: [0, 1.42, 0] }, t => block(t, .47, .3, .4, .24, .3, { c: .3, seed: i })); z.set(M.TRIM, .45); for (const y of [.25, .5, .75]) chevron(z, .5, .16, y, .4 - y * .09, .028); }));
      // belt courses
      g.set(M.TRIM, .5); for (const v of [H * .985, H * .5]) { const P = []; for (let i = 0; i < 32; i++) { const a = -i / 32 * TAU, r = R * k.prof(v / H, a) + .02; P.push([Math.sin(a) * r, v, Math.cos(a) * r]); } if (v > H * .9) g.tube(P, .075, { seg: 4, sub: 1, closed: true, up: [0, 1, 0] }); }
    },
    roof(g, c) { // ram head: skull block, crest, four ringed horns curling off the corners, copper disc
      const { R, H, kk } = c, u = R / 1.3; g.with({ p: [0, H, 0], s: [u, u * mix(.85, 1, kk), u] }, q => {
        q.set(M.B, .35); block(q, 1.28, 1.28, 1.5, 1.46, .5, { c: .5, seed: 1 }); q.with({ p: [0, .46, 0] }, z => block(z, 1.42, 1.4, 1.05, 1.1, 1.05, { c: .55, seed: 2, top: .3 }));
        const prof = (r, y0, a0, a1) => { const P = []; for (let i = 0; i <= 12; i++) { const a = PI * mix(a0, a1, i / 12); P.push([Math.cos(a) * (1.32 + r), y0 + Math.sin(a) * (.98 + r)]); } return P; };
        q.set(M.TRIM, .6); strap(q, 0, prof(.2, .62, -.04, 1.04), .4, .26); q.set(M.B, .2); for (const x of [-.52, .52]) strap(q, x, prof(.06, .6, -.1, 1.1), .42, .26); q.set(M.B, .1); for (const x of [-1, 1]) strap(q, x, prof(-.16, .5, -.1, 1.1), .3, .24);
        q.with({ p: [0, .72, 1.52], r: [PI / 2 - .06, 0, 0] }, z => { z.set(M.METAL, .2); z.lathe([[.62, -.16], [.64, .02], [.59, .09], [.52, .1]], { seg: 26, crease: 40 }); z.set(M.METAL, .8); z.lathe([[.53, .04], [.48, .08], [.34, .13], [.18, .16], [.01, .17]], { seg: 24, crease: 80 }); z.set(M.METAL, .3); K.ring(z, 18, .58, .1, t => t.box(.045, .03, .045, { r: .01 })); });
        q.set(M.TRIM, .75); q.with({ p: [0, 1.32, 1.5], r: [-.25, 0, 0] }, z => z.box(.2, .3, .18, { r: .03 }));
        // cheek plates and the V-shaped jaw under the disc
        for (const s of [-1, 1]) { q.set(M.B, .5); q.with({ p: [s * .84, -.12, 1.3], r: [.06, s * .3, s * .16] }, z => block(z, .26, .2, .2, .12, .95, { c: .3, seed: s + 3 })); q.with({ p: [s * 1.36, -.06, .1], r: [0, s * PI / 2, 0] }, z => { z.set(M.B, .3); block(z, .5, .16, .42, .1, .5, { c: .3, seed: s + 9 }); }); }
        for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2, fr = Math.cos(a) > 0, dir = (Math.sin(a) > 0) === fr ? -1 : 1; q.with({ p: polar(a, fr ? 1.58 : 1.42, fr ? .86 : .98), r: [-.12, a, 0] }, z => { z.set(M.A, fr ? .75 : .2); const k = fr ? 1 : .92, rad = t => k * (.29 * (1 - t) ** .6 * (1 + .1 * Math.sin(t * 88)) + .03); spiral(z, { r0: .6 * k, r1: .13, turns: 1.3, a0: PI * (dir > 0 ? .3 : .7), dir, p: .9, n: 38, sub: 2, seg: 9, lift: .3, lp: 2, rad }); }); }
        for (const s of [-1, 1]) { q.set(M.A, 0); q.tube([[s * 1.35, .1, -.15 * s - .2], [s * 1.95, -.08, -.2], [s * 2.3, .16, -.2], [s * 2.3, .52, -.18]], t => .17 * (1 - t) ** .75 + .01, { seg: 6, sub: 3 }); }
      });
    },
    merlon(g, w, h, d, c, i) { g.with({ p: [0, h / 2 - .02, 0] }, q => q.box(w * 1.05, h, d, { r: .03, taper: .14, jit: .012, seed: i * 2.1 })); },
    merlonMat: M.WALL, wallMerlonH: .4, merlonGap: .62, gateMerlons: 4,
    winSplay: .1,
    winTrim(g, c, s) { const z = c.m.win; g.set(M.TRIM, .4); K.mould(g, { ...z, tw: .16, td: .14 }); K.slab(g, z.w + .5, .16, .24, [0, -.08, .06], { rot: [0, 0, 0] }); g.set(M.TRIM, .6); K.mould(g, { shape: 'pointed', w: z.w + .5, h: z.h + .32, tw: .05, td: .07 }); },
    winFill(g, c) { const z = c.m.win; g.set(M.GLOW, .3); K.pane(g, { ...z, w: z.w * 1.25, h: z.h * 1.05, z: -.12 }); g.with({ r: [0, PI, 0] }, q => K.pane(q, { ...z, w: z.w * 1.25, h: z.h * 1.05, z: .13 })); },
    gateTrim(g, c) { const z = c.m.gate; g.set(M.TRIM, .4); K.mould(g, { ...z, tw: .2, td: .2 }); g.set(M.TRIM, .7); K.mould(g, { ...z, w: z.w + .62, h: z.h + .4, tw: .07, td: .12 }); g.set(M.TRIM, .4); K.mould(g, { ...z, w: z.w + .9, h: z.h + .56, tw: .05, td: .06 }); },
    gateFill(g, c) { const z = c.m.gate; for (const r of [0, PI]) g.with({ r: [0, r, 0] }, q => { q.set(M.GLOW, .35); K.pane(q, { ...z, w: z.w * 1.2, h: z.h * 1.03, z: -.42 }); }); },
    gateDeco(g, c, o) {
      const { m } = c, T = m.gateT / 2, W = m.gateW / 2, H = m.gateH; for (const s of [1, -1]) g.with({ p: [o.u, 0, 0], r: [0, s < 0 ? PI : 0, 0] }, q => {
        for (const x of [-1, 1]) q.with({ p: [x * (W - .12), -.1, T - .02] }, z => { z.set(M.TRIM, .35); block(z, .36, .3, .27, .2, 3.1, { c: .2, seed: x + 2 }); z.with({ p: [0, 3.0, 0] }, t => block(t, .36, .32, .33, .28, .42, { c: .3 })); z.with({ p: [0, 3.4, 0] }, t => block(t, .26, .2, .24, .18, H - 3.35, { c: .3 })); z.with({ p: [0, H + .02, 0] }, t => block(t, .33, .3, .26, .22, .5, { c: .3, top: .1 })); z.set(M.TRIM, .8); for (let i = 0; i < 6; i++) chevron(z, .34, .16, .45 + i * .38, .315 - i * .013, .028); });
        q.set(M.TRIM, .5); q.with({ p: [0, H - 1.42, T + .02] }, z => { zigzag(z, 1.5, .17, .62, .03, 6); z.box(1.62, .1, .12, { r: .02 }); z.with({ p: [0, .34, .02] }, t => { t.extrude([[-.2, -.24], [.2, -.24], [.2, .1], [0, .3], [-.2, .1]], .1, { bevel: .02 }); }); for (const x of [-1, 1]) { z.tube([[x * .3, -.0, .04], [x * .3, .36, .04], [x * .62, .36, .04], [x * .62, .12, .04], [x * .48, .12, .04]], .035, { seg: 4, sub: 1 }); } });
        q.with({ p: [0, H + .12, T - .12] }, z => { z.set(M.TRIM, .4); z.extrude([[-.62, -.2], [.62, -.2], [.62, .22], [.36, .22], [.36, .5], [-.36, .5], [-.36, .22], [-.62, .22]], .32, { bevel: .03 }); });
      });
    },
    wallDeco(g, c) { const { h, t, runs } = c; for (const [a, b] of runs) for (const s of [1, -1]) { const L = b - a; g.with({ p: [(a + b) / 2, h - .62, s * (t / 2 + .01)], r: [0, s < 0 ? PI : 0, 0] }, q => { q.set(M.TRIM, .4); q.box(L, .08, .1, { r: .02, div: [4, 0, 0] }); q.with({ p: [0, .33, 0] }, z => z.box(L, .08, .12, { r: .02, div: [4, 0, 0] })); zigzag(q, L * .98, .15, .08, .01, Math.max(2, Math.round(L / .32))); const n = Math.max(2, Math.round(L / .42)); for (let i = 0; i < n; i++) q.with({ p: [-L / 2 + (i + .5) * L / n, -.13, .02] }, z => z.box(.16, .2, .12, { r: .025, seed: i })); }); } },
    // bridge
    railH: .34, pierW: .74, spring: -1.2, archTop: -.5, landing: null,
    bridgeDeco(g, c) { const { L, w, k } = c; for (const z of c.piers) for (const s of [-1, 1]) { g.set(M.TRIM, .8); g.with({ p: [s * (w * .43 + .2), -.75, z], r: [0, s * PI / 2, 0] }, q => { for (let i = 0; i < 4; i++) chevron(q, .42, .16, -i * .24, 0, .028); }); } g.set(M.WALL, .4); for (let i = 0; i < 2; i++) K.slab(g, w * (1.1 + i * .12), .1, .42, [0, .06 - i * .06, L + .1 + i * .36], { r: .02 }); },
    // ground: slabs and tumbled blocks instead of turf
    turfOpt: { mat: M.GROUND, droop: .16, out: .05, drip: 0 }, cliffOpt: { w: [1.3, 2.7], flare: .42, bevel: .07, round: .35, drop: .6, split: .85, jit: .08, jz: .5, out: .3 }, boulderOpt: null,
    dress(g, c) {
      const { land } = c; g.set(M.ROCK, .5);
      for (const loop of land.rim(0, .3)) K.boulders(g, loop, { density: .62, s: [.5, 1.15], out: .75, y: land.water - .05, seed: 5, make: (t, s, i, R) => t.with({ r: [R.range(-.35, .35), R() * TAU, R.range(-.3, .3)] }, q => q.gem([[1, .1, .1, s * .9], [-1, .15, 0, s * .8], [0, .2, 1, s * .7], [.1, .15, -1, s * .7], [.1, 1, .1, s * .62], [0, -1, 0, s * .8], [.8, .7, .5, s * .86], [-.7, .8, .4, s * .84], [.5, .3, -.9, s * .8]], { bevel: .06, round: .35, size: 6, seed: i, jit: .04 })) });
      K.scatter(land, .85, 3, (x, z, d, f, R, isl) => { if (d > .15 || f < -.05 || (d < -1.1 && f > .9) || c.onPath(x, z, .3) || (isl && d < -.6)) return; const s = R.range(.35, .8); g.set(M.ROCK, R()); g.with({ p: [x, -.1, z], r: [R.range(-.2, .2), R() * TAU, R.range(-.25, .25)] }, q => q.gem([[1, .15, .1, s], [-1, .2, 0, s * .9], [0, .25, 1, s * .8], [.1, .2, -1, s * .8], [.15, 1, .1, s * .5], [0, -1, 0, .6], [.8, .7, .5, s * .95], [-.7, .8, .4, s * .9]], { bevel: .05, round: .35, size: 5, seed: x * 3 + z, jit: .04 })); });
    },
    envLocal: true,
    env(g, c) { // crags at the frame edges, and crust plates adrift
      const { land } = c, crag = (px, py, s, o = {}) => { const p = atScreen(px, py, land.water); if (land.d(p[0], p[2]) < s * 1.1 + 1.2) return; const R = rng(px + py); g.set(M.HILL, R()); for (let i = 0; i < (o.n ?? 4); i++) { const a = R() * TAU, r = i ? s * R.range(.5, .95) : 0, h = (o.h ?? 1) * s * (i ? R.range(.35, .7) : .85), w = s * (i ? R.range(.4, .7) : 1); g.set(M.HILL, R()); g.with({ p: [p[0] + Math.sin(a) * r * (o.ex ?? 1), land.water - .3, p[2] + Math.cos(a) * r], r: [R.range(-.05, .05), R() * TAU, R.range(-.06, .06)] }, q => q.gem([[1, .28, .1, w], [-1, .22, .15, w * .95], [.1, .25, 1, w * .85], [0, .2, -1, w * .9], [.12, 1, .08, h], [0, -1, 0, .5], [.8, .5, .7, w * 1.05], [-.8, .4, .7, w * 1.08], [.7, .45, -.8, w * 1.05], [-.7, .8, -.3, (w + h) * .74]], { bevel: .12, round: .3, size: 20, seed: i + px, jit: .12 })); } };
      crag(20, 330, 3.7, { h: 1.05, n: 6 }); crag(30, 985, 2.9, { h: .8, n: 6 }); crag(225, 1035, 2.7, { h: .8, n: 5 }); crag(1010, 610, 2.7, { h: .6, n: 6 }); crag(1000, 300, 2.8, { h: .7, n: 5 }); crag(90, 110, 4.6, { h: .7, n: 7 }); crag(330, 40, 3.2, { h: .6, n: 5 }); crag(930, 40, 4.4, { h: .7, n: 6 });
      const R = rng(12); for (let i = 0; i < 14; i++) { const p = atScreen(R.range(-300, 1300), R.range(-100, 1250), land.water); if (land.d(p[0], p[2]) < 1.4) continue; const s = R.range(.25, .7); g.set(M.HILL, .1); g.with({ p, r: [0, R() * TAU, 0] }, q => q.gem([[1, .5, .1, s], [-1, .5, 0, s * .8], [0, .5, 1, s * .5], [.1, .5, -1, s * .55], [0, 1, 0, .1], [0, -1, 0, .2], [.8, .5, .7, s * .8], [-.8, .5, -.7, s * .75]], { bevel: .05, round: .4, size: 4, seed: i, jit: .05 })); }
    },
  },
  glsl: {
    lib: LIB + SKYLIB + `
vec3 heat(float v){vec3 c=${C('#5e1a26')};c=mix(c,${C('#94262a')},step(.20,v));c=mix(c,${C('#bf3420')},step(.33,v));c=mix(c,${C('#e24e1d')},step(.45,v));c=mix(c,${C('#f26f22')},step(.60,v));c=mix(c,${C('#fb9a36')},step(.75,v));c=mix(c,${C('#ffc65c')},step(.88,v));return c;}
/// flat poster lava: broad pools, contour-hugging streaks, thin yellow seams
float sn(vec2 p){return textureLod(tNoise,p*.0625,3.2).r;} float sn2(vec2 p){return textureLod(tNoise,p*.0625+vec2(.37,.61),3.2).g;}
/// broad flat pools: slow sine warps, a few eddies, and bands that hug the shore
/// colour of the haze where the lava meets the sky; s: sine of the view's elevation
vec3 hzc(float s){return mix(${C('#e2621f')},${C('#6a2426')},smoothstep(.35,.52,s));}
float lavaV(vec2 w,vec2 sh,out float edge){float t=uTime*.05;vec2 q0=across(w),q=q0,c0=floor(q/vec2(13.,8.)-.5);for(int j=0;j<=1;j++)for(int i=0;i<=1;i++){vec2 c=c0+vec2(i,j),h=hash22(c+31.);vec2 o=(c+.5+(h-.5)*.6)*vec2(13.,8.),d=(q0-o)*vec2(1.,1.5);float a=(h.x>.5?1.:-1.)*3.4*exp(-dot(d,d)*.13);q=o+rot(a)*(q-o);}
 vec2 r=q+vec2(1.7*sin(q.y*.37+t)+.8*sin(q.y*.83+2.),1.1*sin(q.x*.31-t)+.55*sin(q.x*.71+1.+q.y*.3));
 float big=.5+.23*sin(r.y*.58+1.1*sin(r.x*.17+1.))+.17*sin(r.y*.27+r.x*.21+2.)+.04*sin(r.y*1.05+r.x*.27+t);
 float near=smoothstep(4.6,.5,sh.y);float str=.55+.27*sin(sh.y*1.7+1.1*sin(w.x*.31+w.y*.17)-t*2.)+.09*sin(sh.y*2.9+1.2*sin(w.x*.23-w.y*.31+1.));
 float v=mix(big,str,near*.75);edge=v;return v;}`,
    sky: `
/// smoke and fire above, mesas and a volcano on the horizon, cut like a screen print
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5)return mix(${C('#c2441c')},${C('#4a1a1c')},smoothstep(-.1,.6,rd.y));
 vec2 q=skyQ(uv);float px=uView.z/uRes.y,x=q.x,y=q.y,g=grain(q*9.)-.5,gl=grain(q*3.+7.)-.5,t=uTime*.12;float hi=smoothstep(.35,.52,-rd.y);
 float dry=gl*.55+g*.5; // dry brush breaks up the edges
 #define CUT(e,c1) c=mix(c,c1,smoothstep(px,-px,y-(e)))
 #define W(n,o) sin(x*6.2831853*n/96.+o)
 float w1=.5*W(2.,1.)+.35*W(5.,2.6)+.3*W(7.,.4),w2=.5*W(3.,2.)+.4*W(4.,.6)+.3*W(8.,1.7),w3=.5*W(3.,5.)+.35*W(6.,3.)+.3*W(9.,2.);
 vec3 c=mix(${C('#481a22')},${C('#54202a')},smoothstep(8.,15.,y+2.*w3+gl));
 float x1=x+t,x2=x-t*.5;
 CUT(10.6+1.6*w2+1.7*cum(x1,20.,3.)+.6*cum(x1,56.,4.)+dry*.2,${C('#5f2430')});
 CUT(8.3+1.7*w3+1.6*cum(x1+3.,24.,5.)+.55*cum(x1,70.,6.)+.2*cum(x1,170.,6.)+dry*.2,${C('#753034')});
 float e=5.7+1.9*w1+1.5*cum(x2,26.,7.)+.65*cum(x2,72.,8.)+.24*cum(x2,180.,9.)+dry*.22;CUT(e+.13,${C('#a03c22')});CUT(e,${C('#df6c1f')});
 CUT(e-1.0-.5*w2+.55*cum(x2+1.,34.,9.)+.2*cum(x2,96.,2.)+dry*.4,${C('#ef862a')});
 CUT(3.3+1.1*w3+1.1*cum(x2,30.,10.)+.45*cum(x2,84.,11.)+dry*.4,${C('#f99c37')});
 // long tongues of smoke lying across the fire
 for(int k=0;k<3;k++){float k_=float(k),X=rx(x+t*1.4,5.+k_*13.,48.),L=3.6+1.3*k_*(2.-k_)+k_*.4,Y=5.1+1.35*k_-.9*k_*(k_-1.)+.25*W(4.,k_)+.03*X;float tp=pow(sat(1.-X*X/(L*L)),.6);float up=tp*(.15+.75*cum(x+t*1.4+k_*3.,48.,20.+k_)+.22*cum(x+t*1.4,130.,k_)),dn=tp*(.12+.10*cum(x+t*1.4+9.,70.,30.+k_));float in_=smoothstep(px,-px,max(y-Y-up,Y-dn-y)+dry*.12)*step(.12,tp);c=mix(c,mix(${C('#6c2a31')},${C('#97402c')},smoothstep(px,-px,y-Y+dn*.2+dry*.15)),in_);}
 // far range, a flat wash
 float j=nw(vec2(x,3.),vec2(7.,1.),0.)-.5,j2=nw(vec2(x,9.),vec2(26.,1.),0.)-.5;
 float f=.9+3.4*nw(vec2(x,40.),vec2(2.,1.),0.)+1.1*j;f=max(f,hump(rx(x,29.,48.),.3,5.6,4.2,1.35)+.35*j);CUT(f,mix(mix(${C('#7c2f2a')},${C('#6a2628')},step(.5,nw(vec2(x+y*.8,y),vec2(9.,5.),0.)+dry*.1)),${C('#b0441f')},smoothstep(2.2,.3,y+gl)));
 // volcano: notched crater, thin runs of lava, a leaning column of smoke
 float vx=rx(x,20.5,48.);vec2 pl=vec2(vx-.10*(y-4.)*(y-4.)*.6-.4*sin(y*.8),y);float pw=(.35+.20*(y-4.))*(.75+.5*cum(y*4.+sign(pl.x)*9.-t*3.,96.,12.));c=mix(c,mix(${C('#5a2028')},${C('#8a3a2c')},step(.25,-pl.x/max(pw,.1)+gl*.4)),step(abs(pl.x),pw)*step(4.,y)*step(y,17.));
 float vh=min(hump(vx,.0,5.6,5.2,1.6),4.1+.3*abs(vx))+.22*j;vec3 vc=mix(${C('#50201f')},${C('#70302a')},step(.5,nw(vec2(vx+(vh-y)*.6*sign(vx),y*.3),vec2(12.,5.),0.)+dry*.12));vc=mix(vc,${C('#a63e20')},step(.30,vx*.8-(4.4-y)*.35+gl*.5+(nw(q,vec2(14.,8.),0.)-.5)*2.));
 for(int k=0;k<3;k++){float s_=float(k)-1.,l=vx-(s_*.3+(4.2-y)*(s_*.5+.08)+.16*sin(y*2.1+s_*2.)+.07*sin(y*5.3+s_)),wd=.035+.012*(4.2-y);wd*=step(y,4.2)*step(.5+.8*abs(s_),y);vc=mix(vc,${C('#e2501e')},step(abs(l),wd*2.));vc=mix(vc,${C('#ffb347')},step(abs(l),wd));}
 CUT(vh,mix(vc,${C('#b8461f')},smoothstep(1.9,.3,y+gl)));
 // mesa: a sheer cliff, one face lit, over a sloping skirt
 float mx=rx(x,3.6,48.),fl=nw(vec2(mx,1.),vec2(20.,1.),0.),top=5.7+.35*j+.25*step(0.,mx+.5),mh=max(abs(mx+.3*(fl-.5))<2.1+.10*(6.-y)?top:0.,hump(mx,1.2,5.6,4.3,1.3)+.25*j);
 float cr=3.5+.9*(fl-.5)*2.+.3*j2;vec3 mc;if(y>cr){float fa=nw(vec2(mx+y*.04,y*.05),vec2(17.,2.),0.)+dry*.10;mc=mix(${C('#3a181d')},${C('#5a2424')},step(.52,fa));mc=mix(mc,${C('#c94a1f')},step(.95,mx+.6*(fl-.5)+gl*.2)*step(.40,fa));mc=mix(mc,${C('#742c26')},step(top-.28,y));}
 else{float fa=nw(vec2(mx-(5.5-y)*.8*sign(mx),y*.25),vec2(12.,4.),0.)+dry*.12;mc=mix(${C('#451b20')},${C('#5e2526')},step(.5,fa));mc=mix(mc,${C('#96361f')},step(.60,fa)*step(.2,mx));}
 CUT(mh,mix(mc,${C('#a83e20')},smoothstep(2.1,.3,y+gl)));
 // black shelves close by
 float sh_=nw(vec2(x,70.),vec2(3.,1.),1.6),nh=1.5*smoothstep(.50,.53,sh_+.03*j2)+.9*smoothstep(.60,.62,sh_+.02*j)+.10*j2;vec3 nc=mix(${C('#2a1216')},${C('#43191c')},step(nh-.35-.25*j,y));nc=mix(nc,${C('#7c2a1c')},smoothstep(.9,.2,y+gl*.8));c=mix(c,nc,smoothstep(px,-px,y-nh)*step(.2,nh));
 return mix(c,hzc(-rd.y),smoothstep(1.3+.9*hi,.6*hi,y+gl*.5));}`,
    surface: `
void surface(P p,inout S s){vec3 w=p.w;float gr=gr3(w*4.,p.gn),n=nz3(w*1.1,p.gn);s.rough=.8;
 if(p.m==M_WATER){return;}
 if(p.m==M_GLOW){float v=smoothstep(1.6,-.1,p.l.y);s.emi=mix(${C('#c22a12')},${C('#ff9430')},smoothstep(.25,.9,v+.25*(gr-.5)));if(p.tint>.55)s.emi=mix(${C('#c93214')},${C('#ff9a34')},smoothstep(.35,.6,nz(w.xy*2.2+w.z*2.)));s.alb=vec3(0);return;}
 if(p.m==M_G&&p.aux>.5){float n2=nz(p.l.xy*1.7+3.);s.emi=mix(${C('#5a1a16')},mix(${C('#c8371a')},${C('#ff9a3a')},step(.60,n2)),step(.47,n2));s.alb=vec3(0);return;}
 float joint=0.;if(p.m==M_WALL||p.m==M_PATH){vec2 u=p.m==M_PATH?p.l.zx+vec2(0,.1):p.l.xy;vec4 b=bricks(u,p.m==M_PATH?vec2(.95,.62):vec2(1.15,.56),.9);if(p.m!=M_PATH||p.gn.y>.6)joint=smoothstep(.02+p.px,.004,b.x)*(p.m==M_PATH?.8:.45*smoothstep(.35,.6,n));s.h=b.y*.05;s.alb=vec3(.5+.5*b.y);}else s.alb=vec3(.4+.6*p.tint);if(p.m==M_G)joint=max(smoothstep(.93,.97,abs(p.l.x)),smoothstep(.09,.05,p.l.y))*.8;
 float cr=smoothstep(.022+p.px,.004,voro(tri2(w,p.gn)*.62+n*.5).y)*smoothstep(.5,.6,nz3(w*.45+5.,p.gn));joint=max(joint,cr*.9);s.h-=joint*.03;s.ao=1.-joint*.75;
 // a few cracks carry lava, more of them low down
 float hot=smoothstep(.022+p.px*.7,.006,voro(tri2(w,p.gn)*.55+n*.6+3.).y)*smoothstep(.62,.7,nz3(w*.5+15.,p.gn)+.2*smoothstep(1.,-2.3,w.y));if(p.m==M_WALL||p.m==M_ROCK||p.m==M_GROUND||p.m==M_HILL)s.emi=${C('#ff6a22')}*hot*(p.m==M_HILL?smoothstep(.5,.0,p.gn.y)*.8:p.gn.y>.75?.35:1.);
}`,
    shade: `
vec3 shade(P p,inout S s){vec3 w=p.w;
 if(p.m==M_WATER){vec2 sh=shore(w.xz);float g=(grain(w.xz*3.1)-.5)*smoothstep(.08,.02,p.px),e;float v=lavaV(w.xz,sh,e)+g*.035;float rr=length(w.xz)+3.*sin(atan(w.z,w.x)*3.+1.)+1.4*sin(atan(w.z,w.x)*7.);float bk=smoothstep(-.06,.06,rr-19.5+g*.7);
  v+=smoothstep(.9,.0,sh.x+.35*sin(w.x*1.3+w.z*.9)*.5)*.34;float o=.004+p.px*.10;
  #define ST(t) smoothstep(t-o,t+o,v)
  vec3 c=${C('#7d2230')};c=mix(c,${C('#a32a27')},ST(.27));c=mix(c,${C('#cc3c1f')},ST(.37));c=mix(c,${C('#e8531d')},ST(.45));c=mix(c,${C('#f26a22')},ST(.62));c=mix(c,${C('#fb8f33')},ST(.76));c=mix(c,${C('#ffb54e')},ST(.90));
  vec3 bc=${C('#571b22')};bc=mix(bc,${C('#6f2227')},ST(.40));bc=mix(bc,${C('#8b2a27')},ST(.62));bc=mix(bc,${C('#c03a20')},ST(.86));c=mix(c,bc,bk);
  // thin bright runs along the seams of the crust
  float m1=sn(w.xz*.33+7.),wd=.010+.022*smoothstep(.45,.65,m1);float k=smoothstep(wd+o,wd,abs(v-.355))*smoothstep(.54,.60,m1);c=mix(c,mix(${C('#ffb84e')},${C('#e4552a')},bk),k*.95);
  c=mix(c,c*vec3(.80,.52,.62),(1.-p.sh)*(1.-bk)*.85);
  // cooled slabs afloat, each a rough polygon with a glowing rim
  {vec2 q=across(w.xz)/vec2(3.6,2.9),ce=floor(q);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 cc=ce+vec2(i,j),h=hash22(cc+5.);if(h.x>.13)continue;vec2 d=(q-cc-.5-(hash22(cc+61.)-.5)*.8)*vec2(3.6,2.9);float a=h.y*6.28,R=.42+.45*h.y;d.y*=1.25+h.x;float m=-9.;for(int k=0;k<5;k++){float ak=a+float(k)*1.2566+.5*sin(h.x*40.+float(k)*2.3);m=max(m,dot(d,vec2(cos(ak),sin(ak)))-R*(.75+.4*sin(h.y*50.+float(k)*1.7)));}
   float far_=smoothstep(.9,1.5,sh.x);c=mix(c,mix(${C('#4a1822')},${C('#6e2430')},step(.0,d.y+d.x*.4+g*.2)),smoothstep(.01+p.px,-.01,m)*far_);}}
  c=mix(c,${C('#ffc860')},smoothstep(.15,.07,sh.x+g*.10+.04*sin(w.x*5.+w.z*4.)));
  float hz=toHz();return mix(c,hzc(abs(p.V.y)),smoothstep(3.2,.0,hz+g*1.2));}
 if(p.m==M_GLOW||p.m==M_G&&p.aux>.5)return s.emi;
 float g=(gr3(w*5.,p.gn)-.5);vec3 N=normalize(mix(p.gn,s.n,.7));float nl=dot(N,uSun);float l=sat(nl)*mix(.18,1.,p.sh)+.16*N.y+.10*(-N.x)+(s.alb.x-.7)*.10+g*.10;
 vec3 dk=${C('#171213')},md=${C('#2b2425')},li=${C('#3c3534')},hi=${C('#4e4542')};if(p.m==M_TRIM){dk=${C('#1d1716')};md=${C('#362d2b')};li=${C('#54483f')};hi=${C('#76655a')};}if(p.m==M_PATH){md=${C('#322b2b')};li=${C('#4a4140')};}
 if(p.m==M_B){dk=${C('#120e0f')};md=${C('#211b1b')};li=${C('#332d2c')};hi=${C('#51463f')};}
 if(p.m==M_HILL){dk=${C('#151011')};md=${C('#231b1c')};li=${C('#342d2d')};hi=${C('#403736')};}
 if(p.m==M_A){dk=${C('#1c1614')};md=${C('#3a2e28')};li=${C('#574a3f')};hi=${C('#85705c')};}
 vec3 c=mix(dk,md,smoothstep(.10,.16,l));c=mix(c,li,smoothstep(.34,.40,l));c=mix(c,hi,smoothstep(.70,.76,l));
 if(p.m==M_METAL){float r=sat(nl)*p.sh*.8+pow(sat(dot(N,normalize(vec3(-.35,.62,.7)))),5.)*.95+g*.35;c=mix(${C('#4a2412')},${C('#8f4a22')},smoothstep(.12,.2,r));c=mix(c,${C('#c67a3a')},smoothstep(.42,.5,r));c=mix(c,${C('#f0b870')},smoothstep(.8,.88,r));}
 if(p.m==M_HILL){float up=gl_FragCoord.y/uRes.y;c=mix(c,mix(${C('#2c1719')},${C('#3a2224')},smoothstep(.3,.4,l)),smoothstep(.72,.95,up)*.9);}
 // glow climbing from the lava, only on faces that see it
 float lo=sat(1.-(w.y-uWater)/3.4);float dn=sat(.62-N.y*.9);float u=lo*lo*dn*1.5+g*.22;vec3 red=mix(${C('#5c1a14')},${C('#b8391a')},smoothstep(.55,.62,u));float isl=p.m==M_ROCK||p.m==M_HILL||p.m==M_GROUND?1.:.65;c=mix(c,red,smoothstep(.24,.34,u)*isl);c=mix(c,${C('#f0701f')},smoothstep(.95,1.02,u)*isl);
 if(p.m==M_A){c*=1.-.55*smoothstep(.55,.9,abs(fract(p.l.y*7.)-.5)*2.);}
 if(p.m==M_PATH&&p.gn.y>.6){float k=smoothstep(1.9,.3,p.l.z+g*.8);c=mix(c,mix(${C('#8a2c16')},${C('#e8692a')},step(.55,k)),step(.2,k)*(1.-s.ao*0.)*mix(.75,1.,s.ao));}
 // reveals of openings burn from inside
 if(p.m==M_WALL&&p.l.y>-.4){float dp=smoothstep(.10,.3,p.aux)*(1.-smoothstep(.72,.9,p.aux));c=mix(c,mix(${C('#c4311a')},${C('#ff8a2c')},smoothstep(.3,.6,dot(N,vec3(.7,.3,.6))+g)),dp*step(p.gn.y,.5));dp*=step(.5,p.gn.y)*step(p.l.y,2.7);c=mix(c,mix(${C('#b83018')},${C('#ff9838')},smoothstep(.35,.65,p.aux+g)),dp);}
 c*=mix(.45,1.,s.ao);return c+s.emi;}`,
    haze: `vec3 haze(vec3 c,P p){return c;}`,
    finish: EDGE + `
vec3 finish(vec2 uv){vec2 px=uv*uRes/uS;vec3 c=sample_(uv);int id=idAt(uv);bool stone=id!=M_WATER&&id!=M_GLOW&&id!=M_METAL&&!isSky(uv);
 float g=grain(px*.55),g2=nz(px*.09);
 if(stone){float b=bend(uv,1.3);vec3 ln=lines(uv,1.5);float e=smoothstep(.35,1.,b)*smoothstep(.3,.55,g*.4+g2*.6);c=mix(c,id==M_TRIM?${S('#a87a58')}:${S('#806655')},e*(id==M_TRIM?.62:.42));c*=1.-.35*smoothstep(-.4,-1.,b);c=mix(c,${S('#0d0908')},ln.x*.6);}
 // dry sponge speckle
 float sp=smoothstep(.74,.86,g*.62+g2*.42);c=mix(c,c*1.22+.015,sp*.5);float sd=smoothstep(.72,.85,grain(px*.4+31.)*.62+nz2(px*.07)*.42);c*=1.-.14*sd;
 return contrast(c,1.03,.4);}`,
  },
});
