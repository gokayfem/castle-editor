// Nacre interference bands adapted from glsl-studies materials/06 (thin film), coral branching from materials/13 (gokayfem).
import { C, S } from '../render/common.glsl.js';
import { defineStyle } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { LIB } from './_glsl.js';
import { atScreen, spiral, EDGE, SKYLIB } from './_d_util.js';
const { M, TAU, PI, clamp, mix, rng, smooth, polar } = K;
const NACRE = M.A, PEARL = M.B, CORAL = M.C, PLATE = M.D, BUBBLE = M.E, FISH = M.F;
const pearls = (g, pts, r, seg = 5) => { g.set(PEARL, .5); for (const p of pts) g.with({ p }, q => q.ball(r * (.9 + .2 * K.hash(p[0] * 91, p[1] * 57)), { seg })); };
/** Points at even spacing along a polyline. */
const even = (f, n) => K.sample(f, n);
/** Ribbed scallop fan standing in the XY plane, hinge at the origin, domed towards +Z. */
function scallop(g, r, o = {}) {
  const n = o.n ?? 9, sp = o.sp ?? 1.12, d = o.d ?? .32; g.set(NACRE, o.tint ?? .5, 1); g.surf((u, v) => { const a = (u * 2 - 1) * sp, rb = Math.cos((u * n) * TAU), e = r * v * (1 - .16 * Math.abs(u * 2 - 1) ** 2.5) * (1 + .035 * rb * v); return [Math.sin(a) * e, Math.cos(a) * e, d * r * Math.sin(PI * clamp(v * .86)) * Math.cos((u * 2 - 1) * 1.3) + .035 * r * rb * smooth(.1, .5, v) + .02]; }, n * 4, 5, { flip: true, loc: (u, v) => [u * n, v * r * 2, 1] });
  g.set(M.TRIM, .7); g.with({ p: [0, .02 * r, .06 * r] }, q => q.box(r * .52, r * .17, r * .2, { r: r * .05 }));
}
/** Snail: a short coiled cone lying on its side. */
const snail = (g, p, r, a, t = .5) => g.with({ p, r: [0, a, 0] }, q => { q.set(NACRE, t, 0); spiral(q, { r0: r * .55, r1: .01, turns: 2.1, a0: -.6, p: .8, n: 20, sub: 1, seg: 7, lift: r * .35, rad: u => r * .46 * (1 - u) ** .9 + .008 }); });
/** Staghorn coral: forks that lean outward and up. */
function staghorn(g, p, h, R, tint, o = {}) {
  const fan = o.fan ?? R() * TAU, go = (a, d, len, r, k) => { const b = [a[0] + d[0] * len, a[1] + d[1] * len, a[2] + d[2] * len], m = [mix(a[0], b[0], .5) + R.range(-.06, .06) * len, mix(a[1], b[1], .5), mix(a[2], b[2], .5) + R.range(-.06, .06) * len]; g.set(CORAL, tint, k / 4); g.tube([a, m, b], t => r * (1 - .14 * t), { seg: 5, sub: 2, capH: .9 }); if (k >= (o.depth ?? 3)) return; const n = k === 0 ? 3 : 2; for (let i = 0; i < n; i++) { const s = (i - (n - 1) / 2) * R.range(.5, .8) * (n === 2 ? 1.25 : 1), c = Math.cos(s), q = Math.sin(s), f = [Math.sin(fan), 0, Math.cos(fan)], along = d[0] * f[0] + d[2] * f[2], up = d[1], na = along * c + up * q, nu = up * c - along * q + .26, off = R.range(-.25, .25); const v = [f[0] * na + f[2] * off, nu, f[2] * na - f[0] * off], l = Math.hypot(...v); go(b, v.map(x => x / l), len * R.range(.68, .88), r * .88, k + 1); } };
  for (let i = 0; i < (o.stems ?? 2); i++) go(p, [Math.sin(fan) * (i - .5) * .3, 1, Math.cos(fan) * (i - .5) * .3], h * .36, h * (o.r ?? .055), 0);
}
/** Knobbly mound coral. */
const mound = (g, p, r, R, tint) => { const n = Math.round(8 + r * 22); g.set(CORAL, tint, .1); g.with({ p }, q => q.ball(r * .8, { seg: 9, s: [1, .75, 1] })); for (let i = 0; i < n; i++) { const a = i * 2.39996, y = 1 - (i + .5) / n, q = Math.sqrt(1 - y * y), k = r * .86; g.set(CORAL, tint, .3 + .7 * R()); g.with({ p: [p[0] + Math.sin(a) * q * k, p[1] + y * k * .8, p[2] + Math.cos(a) * q * k] }, z => z.ball(r * R.range(.24, .36), { seg: 5 })); } };
/** Ruffled plate coral growing out from a rock face. */
const plate = (g, p, r, a, R, tint) => { const sd = R() * 9; for (const s of [0, 1]) { g.set(PLATE, tint, s); g.with({ p, r: [.12, a, 0] }, q => q.surf((u, v) => { const b = u * TAU, e = r * v * (1 + .12 * Math.sin(b * 3 + sd) + .06 * Math.sin(b * 7 + sd * 2)); return [Math.sin(b) * e, .22 * r * v * v + .05 * r * v * Math.sin(b * 5 + sd) - s * .05 * (1 - v * .7), Math.cos(b) * e * .8]; }, 26, 5, { flip: s > 0, loc: (u, v) => [u * TAU, v, 0] })); } };

export default defineStyle({
  id: 'shell', n: 4, name: 'Pearl shell', blurb: 'Mother-of-pearl towers with seashell roofs on a sunlit reef.', accent: '#ff9fb0', chrome: { bg: '#0f5f73', ink: '#fff1ea', hi: '#ffb9bd' }, horizon: 20,
  sun: { az: -156, el: 52, color: '#fff0de', int: 1.42, soft: .0024 }, amb: { sky: '#b4dbe2', gnd: '#b0949f', k: .64 }, exposure: 1, tone: 'none',
  post: { ao: { r: .75, k: 1.05, tint: '#33303f' }, bloom: .14, bloomTh: .9, mirror: true },
  land: { water: -2.3, wob: .8, wf: .45, tm: 1.85, wm: 2.1, rough: .12, dome: 0, islet: [2.35, 2.05] },
  metrics: { towerR: 1.4, towerH: 5.5, roofH: 2.4, wallH: 3.75, wallT: 1.25, gateT: 1.7, gateW: 2.75, gateH: 4.6, bridgeW: 2.05, towerTop: .5, gate: { w: 1.4, h: 2.45, shape: 'round' }, win: { w: 1.05, h: 1.6, shape: 'round' }, slit: { w: .34, h: .66, shape: 'round' } },
  kit: {
    terrace(g, c, y1) { const { land } = c, k = Object.assign(Object.create(c.k), { cliffOpt: { ...c.k.cliffOpt, w: [1.2, 2.5] }, boulderOpt: c.k.boulderOpt && { ...c.k.boulderOpt, density: .3 } }); K.turf(g, land, { ...k.turfOpt, step: .55, rim: .4 }); K.skirt(g, land, y1); for (const loop of land.rim(0, .5)) { g.set(M.ROCK, .5); k.cliff(g, { ...c, k }, loop, y1); } },
    // buildings: rows of little scallops, pearl ridges, turret shells on the piers
    roofMat: M.G, bargeMat: M.TRIM, tileH: .42, tileW: .54, tileOpt: { shape: 'round', thick: .05, lift: .075, jit: .1, belly: .06, nu: 8, narrow: .12 },
    ridge(g, c, o) { const y = x => o.y + o.sag(x, 1); g.set(M.TRIM, .5); g.tube(K.sample(t => { const x = (t - .5) * o.L; return [x, y(x) + .03, 0]; }, 14), o.small ? .08 : .13, { raw: true, seg: 9 }); const n = Math.round(o.L / (o.small ? .16 : .24)); pearls(g, K.sample(t => { const x = (t - .5) * o.L * .98; return [x, y(x) + (o.small ? .11 : .19), 0]; }, n), o.small ? .05 : .085, 7); if (o.small) return; for (const s of [-1, 1]) g.with({ p: [s * (o.L / 2 - .02), y(o.L / 2) - .06, 0], r: [0, s * PI / 2, 0] }, q => scallop(q, .52, { tint: .3, n: 7 })); },
    roofDeco(g, c) { const { W, D, H, rise, k } = c, sl = rise / (D / 2), L = W + k.vergeOut * 2; for (const s of [-1, 1]) { pearls(g, K.sample(t => [(t - .5) * L, H - k.eaveOut * sl - .06, s * (D / 2 + k.eaveOut)], Math.round(L / .2)), .055, 5); for (const e of [-1, 1]) pearls(g, K.sample(t => [e * (L / 2 + .03), mix(H - k.eaveOut * sl, H + rise, t) - .05 - .18 * Math.sin(t * PI) * .5, s * mix(D / 2 + k.eaveOut, 0, t)], 22), .05, 5); } },
    pinnacle(g, c, p, s) { const h = s * 1.05; g.with({ p }, q => { q.set(M.WALL, .6); q.with({ p: [0, h / 2, 0] }, b => b.box(s * .9, h, s * .9, { r: .07, jit: .01, seed: 5 })); q.set(M.TRIM, .5); q.lathe(K.fillet([[.02, h - .06], [s * .62, h - .06], [s * .7, h + .02], [s * .62, h + .12], [.02, h + .12]], .04, 2), { seg: 18 }); pearls(q, K.sample(t => polar(t * TAU, s * .66, h + .13), 13).slice(0, 12), s * .085, 6); turritella(q, h + .08, s * .5, s * 2.5); }); },
    towerVariant: i => i % 2, prof: t => 1.0 + .22 * (1 - clamp(t)) ** 1.6, bodyV: .3, bodyStep: .36, flag: null, niche: null, pilasters: false, stringcourse: false, finial: null,
    towerDeco(g, c) {
      const { R, H, k, idx } = c, sg = idx % 2 ? -1 : 1, pf = v => R * k.prof(clamp(v / H)), hem = a => H * .47 + .62 * Math.sin(a * sg + .4) + .16 * Math.sin(a * 2 + 1);
      // rolled lip of the shell that wraps the lower half, edged with pearls
      const L = K.sample(t => { const a = -t * TAU, y = hem(a); return polar(a, pf(y) + .02, y); }, 56).slice(0, 56); g.set(NACRE, .3, .5); g.tube(L, t => .085 + .02 * Math.sin(t * TAU * 9), { raw: true, closed: true, seg: 7 }); pearls(g, even(t => { const a = t * TAU, y = hem(a) - .17; return polar(a, pf(y) + .05, y); }, 58), .062);
      // second sweep of pearls and a collar strand hung in swags
      pearls(g, even(t => { const a = t * TAU * .62 + .9 * sg, y = mix(H * .1, H * .4, t); return polar(a, pf(y) + .05, y); }, 34), .06); pearls(g, even(t => { const a = t * TAU, y = H - .95 - .42 * Math.abs(Math.sin(a * 2)); return polar(a, pf(y) + .05, y); }, 58), .05);
      // fans pressed into the wall
      const free = a => !c.ops.some(o => { let d = Math.abs(((o.s * TAU - a) % TAU + TAU) % TAU); return Math.min(d, TAU - d) < .55; }), fan = (a, y, r, o) => free(a) && g.with({ p: polar(a, pf(y) - .03, y), r: [-.12, a, 0] }, q => scallop(q, r, o));
      fan(.3, .2, 1.12, { n: 11, tint: .6 }); fan(-1.35, .25, .85, { tint: .2 }); fan(-.95, H * .66, .4, { tint: .2 }); fan(PI / 4 - .15, H * .7, .5, { tint: .7 }); fan(2.6, .4, .8, { tint: .4 }); fan(-2.3, H * .56, .6, { tint: .5 }); fan(PI, H * .66, .5, { tint: .3 });
      for (const [a, y, r] of [[-1.25, H * .62, .2], [.25, H * .6, .17], [2.0, H * .6, .2]]) if (free(a)) g.with({ p: polar(a, pf(y), y), r: [0, a, 0] }, q => { snail(q, [0, 0, .04], r, 0, .4); pearls(q, even(t => [Math.cos(t * TAU) * r * 1.15, Math.sin(t * TAU) * r * 1.15, .03], 10), .045, 5); });
    },
    slit(g, c) { const z = c.m.slit; g.set(NACRE, .4, .4); K.mould(g, { ...z, tw: .12, td: .16, step: .08 }); g.set(NACRE, .7, .2); K.mould(g, { ...z, w: z.w + .26, h: z.h + .16, tw: .06, td: .1, step: .1 }); },
    slitFill(g, c) { g.set(M.GLASS, .5); K.pane(g, { ...c.m.slit, w: .6, h: 1 }); },
    corbelN: 16, ringOut: 1.2, ringH: .34, merlonN: 11, merlonH: .36, merlonMat: M.TRIM,
    corbels(g, c) { const { R, H, k } = c, ro = R * k.ringOut, n = k.corbelN; g.set(M.WALL, .5); g.lathe([[R - .02, H - .75], [R + .04, H - .3], [ro - .1, H - .12], [ro, H - .03]], { seg: 40, vy: true, crease: 60 }); K.ring(g, n, R, H - .5, q => { g.set(M.TRIM, .4); q.with({ p: [0, .08, .12] }, z => z.box(.17, .5, .26, { r: .05, taper: -.3 })); }); K.ring(g, n, R + .17, H - .2, q => { g.set(M.TRIM, .6); q.tube(K.sample(t => [Math.cos(PI * t) * TAU * R / n * .42, Math.sin(PI * t) * .14, 0], 6), .035, { raw: true, seg: 4 }); }, PI / n); },
    merlon(g, w, h, d, c, i) { g.with({ p: [0, h / 2 - .03, 0] }, q => q.box(w * 1.05, h + .06, d, { r: .055, jit: .015, seed: i * 1.7 })); },
    wallMerlonH: .34, merlonGap: .6, gateMerlons: 4,
    drumR: .82, drumH: 1.25, drumN: 9, drumShape: 'round', drumIn: M.GLASS,
    roof(g, c) {
      const { R, H, idx, kk, k } = c, y0 = H + 1.36, u = R / 1.4, conch = idx % 2, h = mix(.85, 1, kk);
      // rim: ruffled mantle with two upswept lips
      const lip = (a, b, w) => { let d = Math.abs(((a - b) % TAU + TAU + PI) % TAU - PI); return Math.exp(-d * d * w); }, ruff = a => .055 * Math.sin(a * 9) + .04 * Math.sin(a * 5 + 1), A = PI / 4, up = a => lip(a, A + .1, 9) * .62 + lip(a, A - PI - .25, 14) * .34, out = a => lip(a, A + .1, 7) * .36 + lip(a, A - PI - .25, 14) * .16;
      g.with({ p: [0, y0, 0], s: [u, u * h, u] }, q => {
        const capH = conch ? 1.0 : 1.42, r1 = conch ? 1.02 : .3, rim = 1.66, R_ = v => conch ? mix(rim, r1, v ** .62) : r1 + (rim - r1) * (1 - v ** 1.9) ** .72, pt = (a, v, d) => { const e = (1 - v) ** 3.2, r = (R_(v) + out(a) * e) * (1 + ruff(a) * e) * (1 + .012 * Math.cos(a * 22) * (1 - v)) + d; return [Math.sin(a) * r, capH * v + (up(a) + ruff(a * 1.3) * 1.2 - .1) * e, Math.cos(a) * r]; };
        q.set(NACRE, .5, 0); q.surf((s, v) => pt(s * TAU, v, 0), 60, 12, { flip: false, loc: (s, v) => [s * TAU, v * 2.2, 0] }); q.set(NACRE, .2, .5); q.surf((s, v) => { const p = pt(s * TAU, v * .5, -.02), f = v; return [p[0] * (1 - .5 * f), p[1] - .07 * (1 - f) - .12 * f, p[2] * (1 - .5 * f)]; }, 40, 3, { flip: true, loc: (s, v) => [s * TAU, v, 0] });
        g.set(M.TRIM, .7); q.tube(K.sample(t => { const p = pt(-t * TAU, 0, 0); return [p[0], p[1] - .03, p[2]]; }, 72).slice(0, 72), .055, { raw: true, closed: true, up: [0, 1, 0], seg: 6 });
        pearls(q, even(t => { const p = pt(t * TAU, conch ? .3 : .2, .02); return p; }, 52), .048, 5);
        if (conch) { // turreted whorls that lean over and curl at the tip
          const N = 4.2, TH = 2.35; q.set(NACRE, .6, 0); q.surf((s, v) => { const a = s * TAU, w = v * N - s, f = w - Math.floor(w), t = clamp((Math.floor(w) + s) / N + f / N), b = Math.sin(PI * clamp(f * .92 + .06)) ** .55, r = (1.2 * (1 - v) ** .92 + .07) * (.80 + .24 * b), le = .14 * v * v; return [Math.sin(a) * r - .7071 * le, .78 + TH * v ** .94, Math.cos(a) * r - .7071 * le]; }, 34, 46, { loc: (s, v) => [s * TAU, v * 6, 0] });
          q.with({ p: [-.1, .78 + TH - .1, -.1], r: [0, -PI / 4, 0] }, z => { z.set(NACRE, .6, 0); spiral(z, { r0: .3, r1: .03, turns: 1.25, a0: 0, dir: 1, p: .85, n: 22, sub: 2, seg: 8, rad: t => .15 * (1 - t) ** .5 + .035, tube: {} }); }); pearls(q, even(t => { const v = .1 + t * .55, a = -v * N * TAU + .6, r = 1.2 * (1 - v) ** .92 * .86 + .09; return [Math.sin(a) * r, .78 + TH * v ** .94, Math.cos(a) * r]; }, 46), .045, 5);
        } else q.with({ s: 1.1, p: [.08, capH + .36, .08], r: [-.5, -PI / 4 + .2, 0] }, z => { // nautilus coil
          z.set(NACRE, .7, 0); spiral(z, { r0: .72, r1: .01, turns: 1.95, a0: PI * 1.3, dir: -1, p: 1.25, n: 56, sub: 2, seg: 14, lift: .34, rad: t => .43 * (1 - t) ** 1.25 * (1 + .03 * Math.sin(t * 150)) + .02, tube: {} }); });
        // small turret on the left lip
        const p = pt(A - PI - .25, 0, 0); q.set(M.TRIM, .5); q.with({ p: [p[0] * .97, p[1] - .12, p[2] * .97] }, z => z.lathe([[.13, 0], [.13, .22], [.17, .26], [.15, .34], [.09, .46], [.05, .56], [.07, .62], [.01, .72]], { seg: 10, crease: 50 }));
      });
    },
    // walls
    gateTrim(g, c) { const z = c.m.gate; g.set(M.TRIM, .6); K.mould(g, { ...z, tw: .22, td: .24 }); g.set(NACRE, .3, .5); K.mould(g, { ...z, w: z.w + .46, h: z.h + .25, tw: .1, td: .2 }); const P = K.resample(K.headPath('round', z.w + .24, z.h + .13, 24), .15); pearls(g, P.map(p => [p[0], p[1], .15]), .055); },
    winTrim(g, c) { const z = c.m.win; g.set(M.TRIM, .6); K.mould(g, { ...z, tw: .15, td: .16 }); const P = K.resample(K.headPath('round', z.w + .3, z.h + .17, 24), .15); pearls(g, P.map(p => [p[0], p[1], .05]), .055); K.slab(g, z.w + .44, .11, .22, [0, -.06, .05], { rot: [0, 0, 0] }); },
    gateDeco(g, c, o) {
      const { m } = c, T = m.gateT / 2, H = m.gateH, W = m.gateW / 2; for (const s of [1, -1]) g.with({ p: [o.u, 0, 0], r: [0, s < 0 ? PI : 0, 0] }, q => {
        for (const x of [-1, 1]) q.with({ p: [x * (W - .16), 0, T + .1] }, z => { z.set(M.TRIM, .5); z.lathe([[.24, -.1], [.24, .16], [.17, .24], [.2, .5], [.12, .74], [.1, 1.5], [.13, 1.58], [.1, 1.66], [.12, 2.2], [.17, 2.7], [.2, 2.84], [.15, 2.92]], { seg: 14, crease: 50 }); pearls(z, even(t => polar(t * TAU, .14, 1.58), 9), .045, 5); z.set(NACRE, .5, 0); z.with({ p: [0, 3.12, .02] }, y => y.ball(.27, { seg: 14, s: [1, .92, .9] })); z.with({ p: [0, 3.18, .22] }, y => spiral(y, { r0: .15, r1: .01, turns: 1.6, p: .8, n: 14, sub: 1, seg: 5, rad: t => .06 * (1 - t) + .01 })); });
        q.with({ p: [0, m.gate.h + .36, T + .06], r: [-.1, 0, 0] }, z => scallop(z, .46, { n: 7, tint: .6 })); for (const x of [-1, 1]) q.with({ p: [x * .62, m.gate.h + .3, T + .02], r: [-.06, 0, -x * .35] }, z => scallop(z, .34, { n: 7, tint: .3 })); g.set(M.TRIM, .5); K.slab(q, m.gateW, .1, .12, [0, H - .45, T + .02], { r: .04 }); pearls(q, even(t => [(t - .5) * (m.gateW - .1), H - .57, T + .04], 16), .05, 5);
      });
    },
    wallDeco(g, c) {
      const { h, t, runs, ops, m } = c, R = rng(c.seed + 3); for (const s of [1, -1]) g.with({ r: [0, s < 0 ? PI : 0, 0] }, q => { for (const [a, b] of runs) { const L = b - a, x = s * (a + b) / 2; g.set(M.TRIM, .5); K.slab(q, L, .09, .12, [x, h - .44, t / 2 + .02], { r: .035 }); pearls(q, even(k => [x + (k - .5) * (L - .1), h - .56, t / 2 + .03], Math.round(L / .19)), .048, 5);
        const n = Math.max(1, Math.round(L / .95)); for (let i = 0; i < n; i++) { const u = x + (i + .5 - n / 2) * L / n, w = s * u, clear = ops.every(o => Math.abs(o.u - w) > (o.kind === 'gate' ? m.gateW / 2 + .2 : m.win.w / 2 + .35)); if (clear && R() < .8) q.with({ p: [u, h - 1.35 - R() * .3, t / 2], r: [-.08, 0, R.range(-.25, .25)] }, z => scallop(z, R.range(.36, .46), { n: 7, tint: R() })); } } });
    },
    // bridge
    voussoirs: true, pierW: .62, archTop: -.42, spring: -1.3, railH: .4, landing: null,
    rails(g, c) {
      const { L, w } = c, z0 = -.05, z1 = L + .05, zs = [z0 + .15, ...c.piers, z1 - .15]; for (const s of [1, -1]) { const x = s * (w / 2 - .1); g.set(M.WALL, .5); g.with({ p: [x, .15, (z0 + z1) / 2] }, q => q.box(.18, .36, z1 - z0, { r: .04, div: [0, 0, Math.ceil(L / .5)], loc: [x, 0, L / 2] })); const n = Math.round((z1 - z0) / .5); for (let i = 0; i < n; i++) { g.set(M.TRIM, K.hash(i, 2, s)); K.slab(g, .27, .11, (z1 - z0) / n - .015, [x, .37, z0 + (i + .5) * (z1 - z0) / n], { r: .04 }); }
        pearls(g, even(t => [x + s * .1, -.12, mix(z0, z1, t)], Math.round(L / .3)), .045, 5);
        for (const z of zs) { g.set(M.TRIM, .5); K.slab(g, .34, .62, .36, [x, .24, z], { r: .06 }); g.with({ p: [x, .54, z] }, q => { q.set(M.TRIM, .7); q.lathe([[.2, 0], [.21, .06], [.12, .11], [.17, .2], [.17, .29], [.1, .38], [.04, .44], [.01, .5]], { seg: 12, crease: 50 }); }); } }
    },
    // reef
    turfOpt: { mat: M.GROUND, droop: .28, out: .12, drip: .5 }, cliffOpt: { w: [.75, 1.6], flare: .32, bevel: .2, round: .95, drop: .3, split: .8, jit: .12, jz: .42 }, boulderOpt: { density: .75, s: [.4, .85], out: .5 },
    dress(g, c) {
      const { land } = c; const back = (x, z) => (x - z) * .7071; // away from the default camera
      K.scatter(land, .74, 5, (x, z, d, f, R, isl) => {
        if (d > -.12 || f < .16 || c.onPath(x, z, .18)) return; const y = land.top(x, z), rim = d > -.85, k = R(), t = R();
        if (rim && k < .13) staghorn(g, [x, y - .05, z], R.range(.7, 1.15), R, t * .2, { fan: PI / 4 + R.range(-.5, .5) }); else if (rim && k < .2) staghorn(g, [x, y - .05, z], R.range(.45, .7), R, .45 + t * .2, { fan: PI / 4 + R.range(-.6, .6), r: .07, depth: 3 }); else if (k < (rim ? .62 : f < .75 ? .7 : .06)) mound(g, [x, y + .02, z], R.range(.2, .42), R, t); else if (k < (f < .8 ? .86 : .18)) { if (t < .5) snail(g, [x, y + .1, z], R.range(.14, .24), R() * TAU, R()); else g.with({ p: [x, y, z], r: [-.5, R.range(-1.2, .3), 0] }, q => scallop(q, R.range(.26, .42), { n: 7, tint: R() })); }
      });
      // shells leaning on the walls, and one big pink tree of coral behind the first shore
      K.scatter(land, .8, 9, (x, z, d, f, R) => { if (d > -.3 || f < .2 || f > .55 || c.onPath(x, z, .35)) return; if (R() < .5) g.with({ p: [x, land.top(x, z), z], r: [-.25, -PI / 4 + R.range(-.5, .5), 0] }, q => scallop(q, R.range(.4, .62), { tint: R() })); });
      for (const loop of land.rim(-.62, .3)) { const p = loop.reduce((a, b) => (b.x * .9 + b.z * .3 < a.x * .9 + a.z * .3 ? b : a)); if (!c.onPath(p.x, p.z, .4) && loop.len > 9) { const R = rng(6); staghorn(g, [p.x, 0, p.z], 3.0, R, .1, { fan: PI / 4, stems: 3, depth: 3, r: .042 }); } }
      for (const loop of land.rim(.12, .3)) { const R = rng(23), n = Math.round(loop.len / 1.3); for (let i = 0; i < n; i++) { const p = loop[Math.floor((i + R()) / n * loop.length) % loop.length], y = R.range(-1.5, -.25), a = Math.atan2(p.nx, p.nz); if (c.onPath(p.x, p.z, .2)) continue; const k = R(), o = .12 - y * .16; if (k < .22) plate(g, [p.x + p.nx * (o + .08), y, p.z + p.nz * (o + .08)], R.range(.35, .62), a, R, R()); else if (k < .85) mound(g, [p.x + p.nx * o, y, p.z + p.nz * o], R.range(.24, .44), R, R()); else staghorn(g, [p.x + p.nx * o, y, p.z + p.nz * o], .7, R, R() * .6, { fan: a + PI / 2, depth: 2, r: .07 }); } }
    },
    envLocal: true, waterLocal: true,
    env(g, c) {
      const { land } = c, reef = (px, py, s, n = 5) => { const p = atScreen(px, py, land.water); if (land.d(p[0], p[2]) < s + 1.5) return; const R = rng(px * 3 + py); for (let i = 0; i < n; i++) { const a = R() * TAU, r = i ? s * R.range(.4, 1) : 0, q = s * (i ? R.range(.35, .65) : .8); g.set(M.HILL, R()); g.with({ p: [p[0] + Math.sin(a) * r * 1.3, land.water - q * .25, p[2] + Math.cos(a) * r * 1.3] }, z => z.ball(q, { seg: 15, s: [1.15, R.range(.55, .85), 1.1], noise: .5, freq: 2.6 / Math.sqrt(q), seed: i * 5 + px })); } };
      reef(50, 470, 2.4, 6); reef(20, 650, 1.3, 4); reef(955, 380, 2.2, 6); reef(965, 580, 1.7, 5); reef(1010, 480, 1.4, 4); reef(-60, 560, 1.8, 4); reef(1060, 700, 1.6, 4); reef(20, 1010, 1.4, 4); reef(620, 1070, 1.5, 4); reef(960, 1040, 1.6, 4);
      const R = rng(5); for (const [px, py] of [[165, 480], [560, 330], [790, 330], [825, 655], [610, 770], [380, 90 + 640]]) { const p = atScreen(px, py + 100, land.water); if (land.d(p[0], p[2]) < .1) continue; for (let i = 0; i < 11; i++) { const r = R.range(.025, .105), s = R() * 7; g.set(BUBBLE, R(), r); g.with({ p: [p[0] + R.range(-.35, .35), 0, p[2] + R.range(-.35, .35)] }, q => q.surf((u, v) => { const a = -u * TAU, b = (v - .5) * PI, k = Math.cos(b); return [Math.cos(a) * k * r, Math.sin(b) * r, Math.sin(a) * k * r]; }, 7, 5, { loc: () => [s, r, 0] })); } }
      for (let i = 0; i < 34; i++) { const p = atScreen(R.range(380, 760), R.range(640, 960), land.water + .03); if (land.d(p[0], p[2]) < .4) continue; g.set(FISH, R()); g.with({ p, r: [-PI / 2, R() * TAU, 0] }, q => q.leaf(R.range(.05, .09), R.range(.13, .24), { bend: .3, nv: 3, nu: 2, shape: v => Math.sin(PI * clamp(v * .8 + .1)) * (v > .82 ? 1.5 : 1) })); }
    },
  },
  glsl: {
    vert: ` if(vM==M_E){float h=mod(aLoc.x+uTime*(.25+aLoc.y*4.),7.);w.y+=h-2.2;w.x+=.10*sin(h*3.+aLoc.x*9.);w.z+=.08*cos(h*2.6+aLoc.x*5.);}`,
    lib: LIB + SKYLIB + `
float lo(vec2 p){return textureLod(tNoise,p*.0625,2.4).r;}
/// open water behind everything, by screen position
vec3 openc(vec2 uv){float asp=uRes.x/uRes.y;vec2 q=vec2((uv.x-.5)*asp,uv.y);vec3 c=mix(${C('#2f93ab')},${C('#3c8ea6')},smoothstep(.70,.95,uv.y));c=mix(c,${C('#1f7494')},smoothstep(-.05,.5,q.x)*.8);vec2 e=(q-vec2(-.18,.80))*vec2(2.,2.6);return mix(c,${C('#62b4c4')},exp(-dot(e,e))*.8);}
/// sunlight gathered by the swell: soft, stretched, broken curves with a hot core here and there
float suncells(vec2 z,float px){float t=uTime*.16;vec2 u=z*vec2(.36,.62)+vec2(sin(z.y*.9+t)+.6*sin(z.y*1.9-t*1.3+z.x*.6),sin(z.x*.8-t*.8)+.6*sin(z.x*1.5+t*1.1+z.y))*.24;float a=voro(u).y;float br=smoothstep(.40,.62,lo(z*vec2(.75,1.1)+vec2(t*.2,9.)));float k=smoothstep(.26,.0,a);return (k*k*.40+smoothstep(.075+px,.0,a)*.85*br)*br;}
vec3 pastel(float t){return vec3(.84,.74,.80)+vec3(.15,.17,.17)*cos(TAU*(t+vec3(.0,.40,.62)));}
/// sunlight focused by ripples, 0..1+
float caust(vec2 p){vec2 u=mod(p*1.05,TAU)-250.;vec2 i=u;float c=1.,t=uTime*.45+3.;for(int n=0;n<4;n++){float k=t*(1.-3.5/float(n+1));i=u+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));c+=1./length(vec2(u.x/(sin(i.x+k)/.005),u.y/(cos(i.y+k)/.005)));}c/=4.;c=1.17-pow(c,1.4);return pow(abs(c),8.);}`,
    sky: `vec3 sky(vec3 rd,vec2 uv){if(uPassKind==1)return mix(${C('#2b6d80')},${C('#5fa9b8')},smoothstep(-.4,.9,rd.y));if(uv.x<-.5){vec3 c=mix(${C('#2b6d80')},${C('#a8dbe2')},smoothstep(-.4,.9,rd.y));c+=vec3(1.,.95,.88)*smoothstep(.78,.96,dot(rd,normalize(vec3(-.6,.66,-.2))))*3.4;c+=vec3(1.,.75,.8)*smoothstep(.85,.98,dot(rd,normalize(vec3(-.3,.25,.9))))*.9;return c;}
 float asp=uRes.x/uRes.y;vec2 q=vec2((uv.x-.5)*asp,uv.y);vec3 c=openc(uv);
 // underside of the surface: stretched ripples and one bright window
 float d=(uv.y-.865)/.135;if(d>-.3){float e=smoothstep(-.25,.55,d+.25*(lo(vec2(q.x*7.,3.))-.5));float z=1./(1.5-min(d,1.));vec2 s=vec2(q.x*5.4/z-uView.x/TAU*16.,z*2.6);s+=(vec2(lo(s*1.1+3.),lo(s*1.3+20.))-.5)*vec2(1.6,1.1);float a=lo(s*vec2(1.3,2.8)+uTime*vec2(.08,.05)),b=nz2(s*vec2(2.6,4.6)-uTime*vec2(.06,.08));float r=a*.6+b*.4;vec3 w=mix(${C('#37869e')},${C('#4f9bb0')},smoothstep(.42,.70,r));float win=exp(-sq((q.x+.25)*2.9))*sat(d*1.1+.25);w=mix(w,${C('#8cc3cd')},smoothstep(.55,.76,r)*(.12+.36*win)*smoothstep(1.15,.7,d));w=mix(w,${C('#eef8f4')},smoothstep(.57,.72,r+win*.05)*win*.42);w+=${C('#c4e4de')}*win*sat(d*1.1)*(.45+.35*smoothstep(.4,.65,a));c=mix(c,w,e*.85);}
 float low=smoothstep(.50,.34,-rd.y);if(low>0.){vec2 k=skyQ(uv);float x=k.x,y=k.y;vec3 far=c;float j=nw(vec2(x,3.),vec2(4.,1.),0.)-.5,j2=nw(vec2(x,9.),vec2(15.,1.),0.)-.5,j3=nw(vec2(x,5.),vec2(43.,1.),0.)-.5;
  // reef walls standing off in the blue, three deep, the nearer the darker
  for(int i=0;i<3;i++){float f=float(i),h=i==0?1.5+max(hump(rx(x,9.5,48.),2.2,3.,3.4,.8),hump(rx(x,33.,48.),3.,3.,4.6,.8)):i==1?.8+max(hump(rx(x,-1.4,48.),2.1,2.2,6.2,.62),max(hump(rx(x,25.6,48.),2.6,2.4,7.0,.6),hump(rx(x,37.5,48.),1.2,2.4,3.4,.7))):.5+max(hump(rx(x,2.8,48.),1.6,2.4,2.3,.7),max(hump(rx(x,20.6,48.),1.4,2.6,2.9,.7),hump(rx(x,34.,48.),2.,3.,2.0,.8)));
   h+=(1.9*j+.9*j2+.22*j3)*(1.-.12*f)*(f==1.?1.:.8);float e=h-y;float n=nw(vec2(x+e*.35,y*.8),vec2(6.+3.*f,7.+3.*f),1.)*.72+nw2(vec2(x-e*.3,y),vec2(19.,14.),1.)*.28;
   vec3 rc=mix(${C('#0f4a5e')},${C('#2f8b9b')},smoothstep(.36,.70,n+.22*exp(-e*1.4)));rc=mix(rc,${C('#7fd0cc')},smoothstep(.56,.74,n+.12*exp(-e*2.))*smoothstep(.45,.62,nw(vec2(x,y),vec2(5.,5.),1.))*.45);
   float veil=i==0?.70:i==1?.42:.22;c=mix(c,mix(rc,far,max(veil,smoothstep(2.4,.15,y))),smoothstep(-.03,.10,e)*low);}
  // schools of small fish
  for(int s_=0;s_<3;s_++){vec2 o=s_==0?vec2(4.6,8.2):s_==1?vec2(20.4,5.2):vec2(35.,6.6);float dir=s_==1?-1.:1.;vec2 d=vec2(rx(x-uTime*.10*dir,o.x,48.)*dir,y-o.y-.15*sin(uTime*.3+o.x));if(abs(d.x)<2.4&&abs(d.y)<1.3)for(int i=0;i<8;i++){vec2 h=hash22(vec2(float(i),float(s_)*7.+3.));vec2 g=d-vec2((h.x-.5)*4.,(h.y-.5)*2.*(.35+.65*abs(h.x-.5)*2.));float sz=.15+.07*h.y;g/=sz;g.y+=.12*sin(g.x*2.-uTime*5.+h.x*20.);float b=1.-length(g*vec2(1.,2.5)),tl=min(.55-abs(g.x+1.25),(-g.x-.85)*.9-abs(g.y)+.02);float m=smoothstep(-.12,.12,max(b,tl));vec3 fc=s_==1?mix(${C('#8fc9d2')},${C('#d9f2ee')},smoothstep(-.2,.3,g.y)):${C('#0d4358')};c=mix(c,fc,m*.8*low);}}
  // a pair of yellow tangs
  {vec2 g=vec2(rx(x+uTime*.14,3.4,48.),y-3.1-.2*sin(uTime*.4));for(int i=0;i<2;i++){vec2 u=(g-vec2(float(i)*1.5,-float(i)*.9))/(.34-.08*float(i));u.y+=.08*sin(u.x*2.+uTime*4.);float b=1.-length(u*vec2(.95,1.45)),tl=min(.42-abs(u.x-1.28),(u.x-.8)*.8-abs(u.y)+.04);float m=smoothstep(-.08,.08,max(b,tl));vec3 fc=mix(${C('#e8b83a')},${C('#f8dc7a')},smoothstep(-.3,.5,u.y));fc=mix(fc,${C('#2c5f86')},smoothstep(.10,.04,abs(u.x+.15+.25*u.y))+smoothstep(.10,.04,abs(u.x-.42+.2*u.y)));fc=mix(fc,${C('#10242e')},smoothstep(.10,.06,length(u-vec2(-.70,.10))));c=mix(c,fc,m*.9*low);}}
 }
 return c;}`,
    surface: `
/// mother of pearl: q.x along, q.y across the growth lines
vec3 nacre(vec2 q,P p,out float line){float nv=sat(dot(p.gn,p.V));float n=lo(q*vec2(1.1,2.)+p.tint*9.)-.5;float f=q.y*2.3+n*.8;line=smoothstep(.62,1.,.5+.5*sin(f*TAU));vec3 b=mix(${C('#f6ded4')},${C('#ecbdb4')},.5+.5*sin(f*2.1+n*8.));b=mix(b,${C('#d69f97')},line*.6);vec3 ir=pastel(n*2.4+nv*1.5+q.y*.35+p.tint);float k=smoothstep(.42,.64,lo(q*vec2(1.6,1.9)+31.+nv*2.));b=mix(b,ir,.22+.38*k);return b*.84+ir*sq(k)*.10*vec3(.7,1.1,1.2);}
void surface(P p,inout S s){vec3 w=p.w;s.rough=.55;s.sss=.45;s.coat=.25;float cs=caust(w.xz*.55+w.y*.35)*step(0.,p.gn.y);
 if(p.m==M_WALL||p.m==M_TRIM){float n=nz3(w*1.1,p.gn),f=gr3(w*2.4,p.gn);vec3 c=mix(${C('#f3dfd2')},${C('#e4c3b5')},smoothstep(.35,.7,n));if(p.m==M_TRIM)c=mix(${C('#f3dfd2')},${C('#e3c1b3')},smoothstep(.35,.7,n+p.tint*.2-.1));
  else{bool tw=p.l.z>1.0;vec4 b=bricks(p.l.xy+vec2(0.,.03),vec2(.62,.42),.6);float j=smoothstep(.035,.008,b.x);c*=.95+.09*b.y;c=mix(c,${C('#e6c4d6')},.35*step(.62,b.y));vec2 q=vec2(p.l.x*1.1,p.l.y);float ln;vec3 na=nacre(q.yx*vec2(1.,.9)+b.y*2.,p,ln);
   c=mix(c,na,step(.70,b.y)*.6);c=mix(c,${C('#c9a094')},j*.24);s.h=-j*.008+f*.012;
   if(tw){float a=p.l.x/1.4;float sg=1.;float hem=2.585+.62*sin(a+.4)+.16*sin(a*2.+1.),h2=2.585+.62*sin(-a+.4)+.16*sin(a*2.+1.);float y=p.l.y;float hh=mod(floor(p.tint*2.+.01),2.)>.5?h2:hem;hh=max(hem,h2)*0.+hh;float k=smoothstep(hh+.02,hh-.02,y);float d=hh-y;float l2;vec3 sh=nacre(vec2(p.l.x*.7+d*.4,d*.9),p,l2);c=mix(c,sh,k);s.rough=mix(s.rough,.2,k);s.coat=mix(s.coat,1.,k);s.h=mix(s.h,.03*l2,k);s.emi=k*sq(pastel(d*.8+dot(p.gn,p.V)*1.6+nz(p.l.xy)*1.2).g)*0.*vec3(1);}}
  s.alb=c;float in_=smoothstep(.1,.3,p.aux);s.alb=mix(s.alb,s.alb*vec3(1.05,.92,.80),in_*.6);}
 else if(p.m==M_A){float ln;vec2 q=p.l.z>.5?vec2(p.l.x*.2,p.l.y*1.2):vec2(p.l.x*.55,p.l.y);vec3 c=nacre(q,p,ln);if(p.l.z>.5){float r=.5+.5*cos(p.l.x*TAU);c=mix(c*vec3(.86,.70,.70),c,smoothstep(.05,.6,r));c=mix(c,${C('#f3cfc6')},.25*(1.-r));}s.alb=c;s.h=p.l.z>.5?0.:ln*.014;s.rough=.3;s.coat=p.l.z>.5?.35:.8;s.sss=.6;}
 else if(p.m==M_B){float f=1.-sat(dot(p.gn,p.V));s.alb=mix(${C('#fbeee6')},pastel(f*1.4+.1),.25+.3*f);s.rough=.12;s.coat=1.;s.sss=.7;}
 else if(p.m==M_C){vec3 a=p.tint<.22?${C('#d9746c')}:p.tint<.62?${C('#93809f')}:p.tint<.86?${C('#c0a083')}:${C('#a35a66')};vec3 b=p.tint<.22?${C('#f4ada0')}:p.tint<.62?${C('#d8c6d8')}:p.tint<.86?${C('#ead8c0')}:${C('#d98f92')};float n=gr3(w*5.,p.gn);s.alb=mix(a,b,sat(p.aux*.75+n*.5-.15));s.h=n*.03;s.rough=.7;s.sss=.8;s.coat=0.;}
 else if(p.m==M_D){float r=p.l.y;vec3 a=p.tint<.5?${C('#cf7f74')}:${C('#cf9f8f')};s.alb=mix(a,${C('#e8c0b2')},sat(.45*smoothstep(.7,1.,r)+.10*sin(r*11.+nz(w.xz*2.)*4.)));s.rough=.7;s.sss=.7;s.coat=0.;}
 else if(p.m==M_G){float u=p.l.x,v=p.l.y;if(p.aux>.5){s.alb=${C('#b98d86')};}else{float ln;vec2 h=vec2(u*.26,(1.02-v)*.60);float an=atan(h.x,h.y),ra=length(h);float rb=.5+.5*cos(an*30.);vec3 c=nacre(vec2(p.tint*5.+an*.4,ra*2.6+p.tint*3.),p,ln);c=mix(c,p.tint<.34?${C('#f2b9b4')}:p.tint<.67?${C('#f6e0d2')}:${C('#d5c0e2')},.42);c=mix(c*vec3(.72,.56,.58),c,smoothstep(.0,.55,rb));c=mix(c,${C('#fff0e6')},smoothstep(.13,.04,v)*.55);c*=mix(.62,1.,smoothstep(.72,.45,v));s.alb=c*.95;s.emi=c*vec3(1.,.86,.84)*.13;s.h=rb*.012;s.rough=.24;s.coat=.8;s.sss=.6;}}
 else if(p.m==M_WOOD){float g=nz(p.l.xy*vec2(9.,1.3));s.alb=mix(${C('#8d5f55')},${C('#c99a88')},g);s.rough=.6;s.coat=.2;}
 else if(p.m==M_ROOF){float ln;s.alb=nacre(p.l.xy*vec2(.6,1.4),p,ln);s.rough=.3;s.coat=.7;}
 else if(p.m==M_PATH){vec4 b=bricks(p.l.xz+vec2(.1,0.),vec2(.72,.62),.55);float j=smoothstep(.03+p.px,.006,b.x)*step(.5,p.gn.y);float ln;vec3 na=nacre(p.l.xz*.6+b.y*5.,p,ln);s.alb=mix(${C('#ecc3b6')},${C('#e2a79c')},b.y);s.alb=mix(s.alb,na,.25+.5*step(.55,b.y));s.alb=mix(s.alb,${C('#b88d84')},j*.5);s.h=-j*.03;s.rough=.35;s.coat=.7;}
 else if(p.m==M_ROCK||p.m==M_GROUND){bool g=p.m==M_GROUND;float n=nz3(w*.8,p.gn),f=nz3(w*2.7+4.,p.gn),h=gr3(w*2.,p.gn);vec3 c=mix(${C('#9c807a')},${C('#e2c0b2')},smoothstep(.28,.66,n*.6+f*.4));c=mix(c,${C('#8f7a96')},smoothstep(.55,.70,nz3(w*.6+20.,p.gn))*.6);c=mix(c,${C('#b98a5c')},smoothstep(.58,.70,nz3(w*1.3+40.,p.gn))*.45);c=mix(c,${C('#7c8a78')},smoothstep(.58,.72,nz3(w*.9+60.,p.gn))*.4);
  if(g){vec4 b=voro(w.xz*1.15+(nz(w.xz)-.5)*.5);vec3 t=mix(${C('#e4bfae')},${C('#d9b0a8')},hash12(b.zw+3.));t=mix(t,pastel(hash12(b.zw)+.2),.18);c=mix(mix(c,t,.55),c*.62,smoothstep(.06,.01,b.y)*.8);}
  c*=.82+.28*smoothstep(.3,.7,h*.4+f*.6);float wet=smoothstep(-1.2,-2.3,w.y);c=mix(c,c*vec3(.45,.62,.66),wet*.8);s.alb=c;s.h=f*.07+h*.018;s.rough=mix(.75,.3,wet);s.sss=.2;s.coat=wet*.5;}
 else if(p.m==M_HILL){float n=nz3(w*1.2,p.gn),f=gr3(w*1.6,p.gn);s.alb=mix(${C('#16303a')},${C('#6f8f88')},smoothstep(.42,.74,n*.7+f*.3)*smoothstep(-.1,.8,p.gn.y));s.h=n*.22+f*.03;s.rough=.9;s.coat=0.;}
 else if(p.m==M_GLASS){s.alb=${C('#6a4a40')};s.coat=0.;s.rough=.8;}
 else if(p.m==M_F){s.alb=mix(${C('#d99a4a')},${C('#7c5a3a')},p.tint);s.coat=.3;}
 if(p.m!=M_WATER&&p.m!=M_E){s.emi+=s.alb*vec3(.95,1.,.92)*cs*p.sh*.34*smoothstep(-.1,.6,p.gn.y);}
}`,
    shade: `vec3 shade(P p,inout S s){vec3 w=p.w;if(p.m==M_E){float f=1.-sat(dot(p.gn,p.V));vec3 c=mix(${C('#3a93a6')},${C('#e9fbfb')},smoothstep(.55,.95,f)*.85);c+=vec3(1.)*smoothstep(.93,.98,dot(reflect(-p.V,p.gn),normalize(vec3(-.5,.8,.1))))*1.2;return c;}
 if(p.m!=M_WATER)return shadeBase(p,s);
 vec2 z=across(w.xz);vec2 sh=shore(w.xz);vec2 e=vec2(lo(w.xz*1.3+uTime*.10),lo(w.zx*1.3-uTime*.09+7.))-.5;vec2 e2=vec2(nz(w.xz*2.1+uTime*.13),nz2(w.zx*2.1-uTime*.12))-.5;
 // sandy floor seen through the water, with refraction wobble and sun nets
 vec2 f=w.xz+p.rd.xz/max(-p.rd.y,.25)*2.6+e*.9;float n=lo(f*.42),m=lo(f*1.3)*.6+nz2(f*1.7)*.4;vec3 c=mix(${C('#2a7f8b')},${C('#5fb0b4')},smoothstep(.36,.68,n));float sun=smoothstep(.0,.15,lo(z*vec2(.115,.17)+vec2(13.,5.))-.47+.09*smoothstep(2.5,6.5,sh.y));vec2 zf=across(f-e*.5);c=mix(${C('#1a5866')},c,.22+.78*sun);float net=suncells(zf,p.px)*sun*smoothstep(.12,.03,p.px);c+=${C('#d2f7ea')}*net*.62;
 float reef=smoothstep(.54,.64,lo(f*.36+40.)*.8+m*.2);c=mix(c,mix(${C('#1b444f')},${C('#567f7a')},smoothstep(.42,.70,m))+${C('#a8ded2')}*net*.22,reef*.82);
 // deep shade in front of the castle
 vec2 sd=shoreDir(w.xz);float fr=dot(sd,normalize(vec2(.12,1.)));float deep=smoothstep(9.5,3.,sh.y+(n-.5)*4.)*smoothstep(-.55,.35,fr);deep=max(deep,(1.-p.sh)*.8);deep=max(deep,smoothstep(2.6,.1,sh.y)*.8);c=mix(c,${C('#142c3a')},deep*.92);
 // mirror and glints on the surface
 vec3 N=normalize(vec3(e.x*.5+e2.x*.7,1.,e.y*.5+e2.y*.7));float F=.05+.5*pow(1.-sat(dot(N,p.V)),2.2);vec3 mi=mirror(vec2(e.x*.030+.003*sin(z.y*7.+e.x*20.),e.y*.03));c=mix(c,mi,sat(F*.6+deep*.07)*(.4+.6*smoothstep(.35,.65,lo(vec2(z.x*.8,z.y*3.)+uTime*.1))));
 c+=vec3(1.)*smoothstep(.60,.72,nz(vec2(z.x*.9,z.y*2.6)+uTime*.1)*.6+nz2(vec2(z.x*2.,z.y*6.))*.4)*.10*(1.-deep);
 float rp=0.;for(int i=0;i<4;i++){float k=float(i);rp+=smoothstep(.045+p.px,.0,abs(sh.y-(.18+k*.30+.07*sin(z.x*1.3+k*2.)+.12*e.x)))*smoothstep(.40,.62,lo(w.xz*.7+k*11.+uTime*.03))*(1.-k*.2);}c+=${C('#bfe9ea')}*rp*.22;c=mix(c,${C('#9fd5d6')},smoothstep(.12,.0,sh.x)*.35);
 return c;}`,
    haze: `vec3 haze(vec3 c,P p){vec2 z=across(p.w.xz);if(p.m==M_WATER||p.m==M_HILL){float h=toHz();float far=smoothstep(9.5,1.,h);vec3 t=openc(gl_FragCoord.xy/uRes);if(p.m==M_HILL){c=mix(c,${C('#2b7687')},.22);c=mix(c,${C('#2c8a98')},smoothstep(.5,-.1,p.w.y-uWater)*.45);}return mix(c,t,far*(p.m==M_HILL?.55:1.));}return mix(c,${C('#3a93a6')},.03+.10*smoothstep(-.5,-2.3,p.w.y));}`,
    finish: EDGE + `vec3 finish(vec2 uv){vec3 c=sample_(uv);float asp=uRes.x/uRes.y;vec2 q=vec2((uv.x-.5)*asp,uv.y);int id=idAt(uv);bool bg=isSky(uv)||id==M_WATER||id==M_HILL;
 // light shafts from the bright window
 vec2 o=q-vec2(-.30,1.22);float a=atan(o.x,-o.y),r=length(o);float s=textureLod(tNoise,vec2(a*8.+uTime*.05,.5)*.0625,2.).r*.6+textureLod(tNoise,vec2(a*19.-uTime*.07,3.)*.0625,1.5).g*.4;s=smoothstep(.40,.72,s);float m=smoothstep(.62,.05,abs(a-.12))*smoothstep(.20,.42,r)*smoothstep(1.02,.45,r);c+=vec3(.74,.88,.86)*s*m*(bg?.13:.05);c+=vec3(.40,.52,.50)*m*(bg?.10:.02);
 return contrast(satu(c,bg?.94:1.08),1.10,.5);}`,
  },
});
/** Turret shell: a tall cone of rounded whorls that wind to a pearl. */
function turritella(g, y0, r, h) { const n = 7; g.set(NACRE, .35, 0); g.surf((u, v) => { const a = u * TAU, t = clamp(v), w = (t * n + u) % 1, f = Math.min(1, t * 5), e = r * (1 - t) ** .92 * (1 + .16 * Math.sin(PI * w) * f - .05) + .012; return [Math.sin(a) * e, y0 + h * t, Math.cos(a) * e]; }, 18, 46, { flip: false, loc: (u, v) => [u * 2, v * n * .43 + u * .43, 0] }); g.set(PEARL, .5); g.with({ p: [0, y0 + h + .03, 0] }, q => q.ball(r * .24, { seg: 8 })); }
