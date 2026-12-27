import { S } from '../render/common.glsl.js';
import { defineStyle } from '../kit/parts.js';
import { LIB } from './_glsl.js';
import { carve } from '../core/mesher.js';
import { K, M, C, GL, SKYL, CAV, PROJ, withKit, ab, stick, herb, frond, leafOn, ovate, planks, terraceOf } from './_c_lib.js';
const { TAU, PI, clamp, mix, smooth, rng, ring, polar, noise2 } = K;
// material slots: A tower stone, B green stems, F pale carved wood, D shade inside the arcade, H moss

const NR = 7, RW = [.30, .19, .34, .17, .26, .21, .30], prof = t => 1 + .3 * (1 - clamp(t / .4)) ** 2 - .1 * smooth(.1, .6, t) + .16 * smooth(.72, 1, t) ** 1.5;
/** Root i on a tower: angle and radius by height fraction, so the feet in the meadow can pick up where the trunk ends. */
const rootAt = (sd, i, t, R) => { const s = i % 2 ? 1 : -1, tw = [1.5, .9, 1.9, .7, 1.3, 1.0, 1.7][i % 7], a = i / NR * TAU + sd * 1.7 + s * tw * (1 - t) ** 1.15 + .12 * Math.sin(t * 9 + i * 2); return [a, R * prof(t) + .09 + (i % 3) * .08 + .42 * (1 - clamp(t / .2)) ** 2 + .16 * smooth(.8, 1, t)]; };
const coneP = (t, k) => [(1.12 * (1 - t) ** 1.25 + .13) * k, 2.3 * t];
const lamp = (g, p, len) => g.with({ p }, q => { // pointed elven lantern on a chain
  q.set(M.METAL, .5); q.tube([[0, 0, 0], [.01, -len, 0]], .016, { seg: 4, sub: 1 }); q.with({ p: [0, -len, 0] }, z => { z.lathe([[.02, 0], [.05, -.05], [.06, -.1], [.19, -.24], [.2, -.29]], { seg: 6, crease: 30 }); for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * TAU; z.tube([[Math.sin(a) * .185, -.27, Math.cos(a) * .185], [Math.sin(a) * .2, -.42, Math.cos(a) * .2], [Math.sin(a) * .07, -.72, Math.cos(a) * .07]], .017, { seg: 4, sub: 1 }); } z.lathe([[.09, -.68], [.05, -.76], [.02, -.86], [.004, -.92]], { seg: 6 }); z.set(M.GLOW, .9); z.lathe([[.02, -.27], [.155, -.29], [.165, -.42], [.05, -.70]], { seg: 6, crease: 30 }); });
});

/** Closed bud of overlapping leaves with a curled tip: turrets, spires and pinnacles. */
function leafSpire(g, p, r, h, R, k) {
  const pr = t => [r * (1 - t) ** .8 * (1 - .32 * Math.sin(t * PI)) + .02, h * t], rows = k < 1 ? [[.55, .62, 4, 0], [.95, .55, 3, .5]] : [[.45, .55, 6, 0], [.72, .5, 5, .4], [1, .46, 4, .1]];
  g.with({ p }, q => { q.set(M.ROOF, .15, .5); q.lathe(K.sample(t => { const [a, b] = pr(t); return [a * .93, b]; }, 7), { seg: 14 });
    rows.forEach(([t1, len, m, off], j) => { for (let i = 0; i < m; i++) { const a0 = (i + off) / m * TAU + R.range(-.1, .1), w = TAU / m * .66; q.set(M.ROOF, clamp(.45 + R.range(-.35, .3)), 0); leafOn(q, (x, v, u) => { const t = t1 - v * len * 1.12, [rr, yy] = pr(clamp(t)), a = a0 + x * w, e = rr + .015 + .05 * v * r + .20 * r * clamp((v - .72) / .28) ** 2 - .03 * r * u * u; return [Math.sin(a) * e, yy + Math.min(0, t) * h, Math.cos(a) * e]; }, 20 + j * 7 + i, { nu: 4, nv: 7, flip: true }); } });
    q.set(M.B, .6); const e = r * .5; q.tube([[0, h * .9, 0], [0, h + e * .3, 0], [e * .15, h + e, 0], [e * .6, h + e * 1.35, 0], [e * .85, h + e * 1.05, 0]], t => r * .11 * (1 - t * .7), { seg: 6, sub: 3 }); });
}

export default defineStyle({
  id: 'elven', n: 15, name: 'Elven roots', blurb: 'Pale carved stone held by living roots, with leaf roofs and lantern light over a misty lake.', accent: '#ffe08a', chrome: { bg: '#38493f', ink: '#f6efd8', hi: '#e8b64c' },
  horizon: 34, // keeps the painted horizon just above the gallery frame
  sun: { az: -140, el: 50, color: '#ffe2ab', int: 2.9, soft: .008 }, amb: { sky: '#a9c0bd', gnd: '#a08350', k: .52 }, exposure: 1.0, tone: 'none',
  post: { ao: { r: 1.0, k: 1.1, tint: '#241a10' }, mirror: true, bloom: .5, bloomTh: 1.0 },
  land: { rough: .24, dome: .24, wob: .7, wf: .5 },
  metrics: { towerR: 1.3, towerH: 5.0, roofH: 3.2, towerTop: 1.4, wallH: 3.65, gateH: 4.7, gateW: 2.7, gate: { w: 1.38, h: 2.75, shape: 'round' }, win: { w: 1.0, h: 1.75, shape: 'round' }, slit: { w: .42, h: 1.0, shape: 'pointed' } },
  kit: {
    prof, towerBody: withKit('towerBody', { wallMat: M.A, bodyStep: .3, bodyV: .32 }),
    towerDeco(g, c) {
      const { R, H } = c, sd = c.seed % 7, r = rng(c.seed + 3);
      // pale interlace carved over the shaft
      const N = 6; for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const a0 = i / N * TAU + .3, P = [[.40, 0], [.46, .1], [.34, .24], [0, .45], [-.40, .62], [-.36, .78], [0, .95]]; g.set(M.TRIM, .75); g.tube(K.sample(t => { const f = t * (P.length - 1), j = Math.min(P.length - 2, Math.floor(f)), e = f - j, y = mix(P[j][1], P[j + 1][1], e), a = a0 + s * mix(P[j][0], P[j + 1][0], e * e * (3 - 2 * e)); return polar(a, R * prof(y) + .015, y * H); }, 16), .06, { seg: 6, sub: 1 }); if (i % 2 === 0) g.tube([[.2, 0], [.24, .1], [.13, .2], [0, .31]].map(([a, y]) => polar(a0 + s * a, R * prof(y) + .02, y * H)), .04, { seg: 5, sub: 3 }); }
      // living roots, braided down from the gallery
      for (let i = 0; i < NR; i++) { const w = RW[i], P = K.sample(t => { const [a, q] = rootAt(sd, i, 1 - t, R); return polar(a, q, mix(H - .05, .02, t)); }, 13); g.set(M.TRUNK, r()); g.tube(P, t => w * mix(.60, 1.0, t ** 1.2), { seg: 10, sub: 2, jit: .16, seed: i * 3 + sd }); if (i % 2 === 0) { const b = K.sample(t => { const [a, q] = rootAt(sd, i, .72 - .68 * t, R); return polar(a + (i % 4 ? .7 : -.7) * t ** 1.3 * (1.2 - .3 * t), q + .02, mix(.72, .03, t) * H); }, 8); g.tube(b, t => w * mix(.35, .6, t), { seg: 7, sub: 2, jit: .16, seed: i * 5 + 1 }); } }
      for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, a0 = i / 9 * TAU + r(), y0 = r.range(.6, .98), y1 = r.range(.0, .25), tw = r.range(.8, 2.2); g.set(M.TRUNK, r.range(.5, 1)); g.tube(K.sample(e => { const y = mix(y0, y1, e); return polar(a0 + s * tw * e + .15 * Math.sin(e * 8 + i), R * prof(y) + .05 + .02 * (i % 3), y * H + .02); }, 11), t => r.range(.05, .055) + .03 * t, { seg: 6, sub: 2, jit: .15, seed: i }); }
      for (let v = 0; v < 4; v++) { const i = Math.floor(r() * NR); K.ivy(g, 16, q => { const t = q.range(.05, .95), [a, z] = rootAt(sd, i, t, R); return { p: polar(a + q.range(-.1, .1), z + .14, t * H), r: [0, a, 0] }; }, { R: r, leaf: .17 }); }
    },
    slit(g, c) { const z = c.m.slit; g.set(M.TRIM, .8); K.arch(g, { ...z, tw: .12, td: .12, len: .24, seed: 3 }); K.slab(g, z.w + .3, .1, .2, [0, -.05, .04], {}); },
    slitFill(g, c) { g.set(M.D, .2); K.pane(g, { ...c.m.slit, w: c.m.slit.w * 1.5, h: c.m.slit.h * 1.1 }); },
    // ---- buildings: leaf-wrapped spires, root ridges, buds on the buttresses
    finial: null, bargeMat: M.F, ridgeMat: M.ROOF, roofSag: .14,
    roof(g, c) { leafSpire(g, [0, c.H + (c.k.drumH ?? 0), 0], c.R * (c.k.eave ?? 1.2) * 1.25, c.m.roofH * c.kk * 1.1 + .3, rng(c.seed + 7), 1); },
    pinnacle(g, c, p, s) { g.with({ p }, q => { q.set(M.A, .6); q.with({ p: [0, s * .42, 0] }, b => b.box(s * .95, s * .9, s * .95, { r: .06, seed: 5 })); q.set(M.TRIM, .6); K.slab(q, s * 1.2, s * .15, s * 1.2, [0, s * .9, 0], { r: .03 }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; q.set(M.TRUNK, .6); q.tube([polar(a, s * .66, -.1), polar(a + .15, s * .70, s * .45), polar(a - .1, s * .66, s * .95), polar(a + .2, s * .34, s * 1.35)], t => s * .10 * (1 - t * .5), { seg: 5, sub: 3 }); } leafSpire(q, [0, s * .95, 0], s * .82, s * 2.3, rng(c.seed + 9), .6); }); },
    ridge(g, c, o) { const n = Math.max(3, Math.round(o.L / .7)), R = rng(c.seed + 4), r = o.small ? .05 : .10; for (const s of o.small ? [0] : [-1, 1]) { g.set(M.TRUNK, .6 + s * .2); g.tube(Array.from({ length: n * 2 + 1 }, (_, i) => { const x = (i / n / 2 - .5) * (o.L + .2), a = i * 1.1 + (s > 0 ? PI : 0); return [x, o.y + o.sag(clamp(x, -o.L / 2, o.L / 2), 1) + .06 + (s ? .06 * Math.sin(a) : 0), s ? .07 * Math.cos(a) : 0]; }), r, { seg: 6, sub: 2 }); } if (o.small) return; for (const s of [-1, 1]) { const x = s * (o.L / 2 + .02); g.set(M.B, .5); g.tube([[x, o.y, 0], [x + s * .12, o.y + .35, 0], [x + s * .05, o.y + .7, .02], [x + s * .22, o.y + .95, .03], [x + s * .4, o.y + .88, .03]], t => .10 * (1 - t * .8), { seg: 7, sub: 4 }); } for (let i = 0; i < n * 4; i++) { const x = R.range(-.48, .48) * o.L; g.set(M.LEAF, R(), 0); g.with({ p: [x, o.y + o.sag(x, 1) + .1, R.range(-.1, .1)], r: [R.range(-.6, .6), R() * TAU, 0] }, q => q.leaf(R.range(.08, .14), R.range(.2, .34), { bend: .5, nv: 3, nu: 2 })); } },
    // ---- gallery and leaf roof
    towerVariant: i => i % 2,
    towerTop(g, c) {
      const { H, kk } = c, k = c.R / 1.3, R = rng(31 + c.idx % 2), vr = c.idx % 2;
      // woven gallery
      const ro = 1.58 * k; g.set(M.F, .35); g.lathe([[1.2 * k, H - .7], [1.3 * k, H - .4], [ro - .06, H - .1], [ro, H - .08], [ro + .02, H + .34], [ro - .07, H + .36], [ro - .09, H + .02], [.02, H + .02]], { seg: 44, crease: 50, vy: true }); for (const [y, w] of [[-.1, .075], [.1, .03], [.36, .075]]) { g.set(M.F, .7); g.tube(Array.from({ length: 28 }, (_, i) => polar(i / 28 * TAU, ro + .03, H + y)), w, { closed: true, seg: 7, sub: 1, jit: .08, seed: y * 9 }); }
      for (let i = 0; i < 22; i++) for (const s of [-1, 1]) { const a = i / 22 * TAU; g.set(M.F, .85); g.tube([polar(a, ro + .035, H + .1), polar(a + s * TAU / 44, ro + .055, H + .22), polar(a + s * TAU / 22, ro + .035, H + .34)], .022, { seg: 4, sub: 1, cap: false }); }
      // pointed arcade
      const r = 1.13 * k, CC = TAU * r, n = 8, y0 = H + .04, hh = 2.15; g.set(M.A, .6); carve(g, { u0: 0, u1: CC, v0: y0, v1: y0 + hh, w0: r - .2, w1: r, wrap: true, step: .24, fine: .055, round: .03, openings: Array.from({ length: n }, (_, i) => ({ u: (i + .5) / n * CC, v: y0 + .10, w: .56 * k, h: 1.40, shape: 'pointed', round: .03 })), map: (u, v, w) => [Math.sin(u / r) * w, v, Math.cos(u / r) * w], loc: (u, v, w) => [u, v, w] });
      g.set(M.D, .5); g.lathe([[r - .3, y0], [r - .3, y0 + hh]], { seg: 18 });
      for (let i = 0; i < n; i++) { const a = i / n * TAU, da = TAU / n; g.set(M.TRIM, .7); g.tube([polar(a, r + .06, y0), polar(a, r + .05, y0 + .9), polar(a, r + .16, y0 + 1.5), polar(a, r + .42, y0 + 1.95), polar(a, r + .72, y0 + 2.2)], t => .1 * mix(1.15, .7, t), { seg: 7, sub: 3 }); for (const s of [-1, 1]) { g.set(M.F, .75); g.tube([polar(a + s * .1, r + .05, y0 + .55), polar(a + s * .13, r + .06, y0 + 1.1), polar(a + s * da * .34, r + .1, y0 + 1.5), polar(a + s * da * .52, r + .2, y0 + 1.82)], .038, { seg: 5, sub: 3 }); g.tube([polar(a, r + .14, y0 + 1.42), polar(a + s * .18, r + .34, y0 + 1.85), polar(a + s * .34, r + .62, y0 + 2.12)], .04, { seg: 5, sub: 2 }); } }
      for (const i of vr ? [6, 1] : [7, 3]) g.with({ p: polar((i + .5) / n * TAU, r - .06, y0 + 1.25) }, q => lamp(q, [0, 0, 0], .05));
      // broad leaf brim: drooping blades with curled tips, laid in two decks
      const Y = y0 + 2.3, kr = k * (.55 + .45 * kk); g.with({ p: [0, Y, 0], s: 1 }, q => {
        q.set(M.ROOF, .2, .55); q.lathe([[.02, -.1], [1.35 * k, -.18], [1.72 * k, -.06], [1.5 * k, .12], [.8 * k, .5], [.02, .7]], { seg: 24 });
        const nb = 6; for (let i = 0; i < nb * 2; i++) { const top = i >= nb, a0 = (i + (top ? .5 : 0)) / nb * TAU + .25 + vr * .4 + R.range(-.1, .1), L = (top ? 1.15 : 2.0) * k * R.range(.93, 1.1), W = (top ? .80 : 1.16) * k * R.range(.95, 1.1), r0 = .52 * k, cu = top ? .02 : R.range(.0, .34), sk = R.range(-.18, .18), ph = R() * 9, up = top ? .17 : .0; q.set(M.ROOF, clamp(.35 + R.range(-.3, .35)), 0); leafOn(q, (x, v, u) => { const rr = r0 + v * L, sx = x * W + sk * v * v * L * .5, yy = .50 + up - .50 * v ** 1.2 * (top ? .8 : 1) + cu * clamp((v - .72) / .28) ** 2 - (.20 * u * u + .035 * Math.sin(u * 7 + v * 8 + ph)) * Math.sin(PI * clamp(v * .9 + .1)) + .06 * (1 - Math.abs(u)) ** 3 + .05 * Math.abs(u) ** 4, s = Math.sin(a0), z = Math.cos(a0); return [s * rr + z * sx, yy, z * rr - s * sx]; }, i, { nu: 8, nv: 12, w: v => { const q = clamp((v - .42) / .58); return Math.max(.008, (v < .42 ? .45 + .55 * Math.sin(v / .42 * PI / 2) : (1 - q) ** .82 * (1 + .55 * q)) * (1 + .035 * Math.sin(v * 34))); } }); }
        // cone of overlapping leaves
        const cy = .42; q.set(M.ROOF, .15, .5); q.lathe(K.sample(t => { const [a, b] = coneP(t, k); return [a * .96, b * kr / k + cy - .02]; }, 9), { seg: 18 });
        const rows = [[.40, .50, 7, 0], [.62, .46, 6, .4], [.82, .42, 5, .1], [1.0, .40, 3, .6]]; rows.forEach(([t1, len, m, off], j) => { for (let i = 0; i < m; i++) { const a0 = (i + off) / m * TAU + R.range(-.08, .08), w = TAU / m * .66; q.set(M.ROOF, clamp(.4 + R.range(-.35, .3)), 0); leafOn(q, (x, v, u) => { const t = t1 - v * len, [rr, yy] = coneP(clamp(t, -.1, 1), k), a = a0 + x * w, e = rr + .02 + .06 * v + .10 * clamp((v - .7) / .3) ** 2 - .03 * u * u; return [Math.sin(a) * e, yy * kr / k + cy + .02, Math.cos(a) * e]; }, 20 + j * 7 + i, { nu: 6, nv: 9, flip: true }); } });
        // stem tip, horns and the vines tying the roof
        const T = cy + 2.12 * kr / k; q.set(M.B, .6); q.tube([[0, T - .25, 0], [.02, T + .15, .01], [.05, T + .5, -.02], [.16, T + .78, -.04], [.34, T + .86, -.05], [.42, T + .74, -.05], [.34, T + .68, -.04]], t => .13 * (1 - t * .75), { seg: 8, sub: 4 }); for (let i = 0; i < 3; i++) { const a = i * 2.1; q.set(M.ROOF, .7); leafOn(q, (x, v) => { const e = .1 + .12 * Math.sin(v * PI) + .05 * v; return [Math.sin(a + x * 1.0) * e, T - .28 + v * .62, Math.cos(a + x * 1.0) * e]; }, 60 + i, { nu: 4, nv: 6 }); }
        for (const [a, h] of vr ? [[-2.2, .98], [1.35, .88]] : [[-1.9, .72], [1.0, 1.18]]) { const [x, z] = [Math.sin(a), Math.cos(a)], P = (d, y, s = 0) => [x * d * k + z * s, y, z * d * k - x * s]; q.set(M.B, .5); q.tube([P(1.0, .18), P(1.22, .3), P(1.3, .3 + h * .5, .03), P(1.24, .3 + h * .85, .06), P(1.4, .3 + h, .08), P(1.52, .3 + h * .92, .07)], t => .13 * (1 - t * .85), { seg: 7, sub: 4 }); q.set(M.ROOF, .6); leafOn(q, (u, v) => P(1.12 + .2 * Math.sin(v * 2.4), .22 + v * h * .62, u * .26), 70, { nu: 4, nv: 6 }); }
        for (const [a, s] of [[-1.0, 1], [.6, -1], [2.6, 1]]) { q.set(M.TRUNK, .8); q.tube(K.sample(t => { const [rr, yy] = coneP(mix(-.02, .62, t), k), b = a + s * 1.5 * t + .1 * Math.sin(t * 9); return [Math.sin(b) * (rr + .13 + .25 * (1 - clamp(t * 4)) ** 2), yy * kr / k + cy + .07 + .05 * Math.sin(t * 7) - .25 * (1 - clamp(t * 4)) ** 2, Math.cos(b) * (rr + .13)]; }, 12), t => .055 * (1 - t * .5), { seg: 6, sub: 2, jit: .15 }); }
      });
      // eave lantern on a curled bracket, and trailing creeper
      const la = vr ? .85 : -2.3; g.set(M.F, .5); g.tube([polar(la, 1.3 * k, Y - .35), polar(la, 1.7 * k, Y - .3), polar(la, 1.98 * k, Y - .22), polar(la, 2.05 * k, Y - .36), polar(la, 1.94 * k, Y - .4)], t => .055 * (1 - t * .5), { seg: 6, sub: 3 }); lamp(g, polar(la, 1.98 * k, Y - .24), .42);
      for (let i = 0; i < 5; i++) { const a = R() * TAU, l = R.range(.4, 1.1); K.ivy(g, 10, q => { const e = q() * l; return { p: polar(a + q.range(-.05, .05), ro + .07, H + .3 - e), r: [0, a, 0] }; }, { R, leaf: .13, hang: PI }); }
    },
    // ---- wall
    stringcourse: true, merlonGap: .70, wallMerlonH: .42, pilasters: true, niche: null, gateMerlons: 4,
    merlon(g, w, h, d, c, i) { g.with({ p: [0, h / 2 - .02, 0] }, q => q.box(w * 1.04, h, d * 1.1, { r: .035, jit: .02, seed: i * 2.1 })); },
    winTrim(g, c) { const z = c.m.win; g.set(M.TRIM, .7); K.arch(g, { ...z, tw: .15, td: .1, len: .5, seed: 6 }); K.slab(g, z.w + .34, .13, .2, [0, -.07, .05], {}); },
    gateTrim(g, c) {
      const z = c.m.gate, H = c.m.gateH, W = c.m.gateW / 2 - .34; g.set(M.TRIM, .75); K.arch(g, { ...z, tw: .15, td: .12, len: .4, seed: 4 }); for (const s of [-1, 1]) K.slab(g, .24, .14, .24, [s * (z.w / 2 + .1), z.h - z.w / 2, .04], {});
      g.with({ p: [0, 0, .1] }, q => { for (const s of [-1, 1]) { q.set(M.F, .75); q.tube([[s * W, .0, 0], [s * W, z.h * .62, 0], [s * W * .84, z.h * .92, .02], [s * W * .4, z.h + .34, .03], [0, z.h + .72, .04], [-s * W * .55, z.h + 1.12, .03], [-s * W * .95, H - .55, 0]], .078, { seg: 7, sub: 4 }); q.tube([[s * W * .92, z.h * .8, 0], [s * W * .62, z.h + .06, .02], [0, z.h + .30, .03]], .04, { seg: 6, sub: 3 }); q.set(M.METAL, .7); for (const t of [.3, .55, .8]) q.tube([[s * W * (1 - t) * .9, z.h * .86 + t * .42, .01], [s * W * (1 - t) * .8 + s * .05, z.h + .1 + t * .35, .03]], .025, { seg: 4, sub: 1 }); }
        q.set(M.METAL, .8); const dm = (y, a, b, w) => q.tube([[0, y + b, .06], [a, y, .06], [0, y - b, .06], [-a, y, .06]], w, { raw: true, closed: true, seg: 5 }); dm(z.h + 1.18, .27, .42, .04); dm(z.h + 1.18, .13, .22, .03); dm(z.h + .50, .13, .18, .028); });
      for (const s of [-1, 1]) { g.set(M.METAL, .8); const x = s * (c.m.gateW / 2 - .16); for (const y of [.75, 2.55]) g.tube([[x - .15, y + .3, .13], [x, y - .1, .14], [x + .15, y + .3, .13]], .028, { raw: true, seg: 4 }); K.slab(g, .4, .5, .26, [x, .1, .06], {}); g.set(M.TRIM, .8); K.slab(g, .4, .16, .26, [x, H - .55, .05], {}); }
    },
    wallDeco(g, c) {
      const { h, t, m } = c, R = rng(c.seed + 9), size = o => o.kind === 'gate' ? m.gateW / 2 : m.win.w / 2 + .22, free = (u, v, e = .1) => !c.ops.some(o => Math.abs(u - o.u) < size(o) + e && (o.kind === 'gate' || v > o.v - .2 - e && v < o.v + m.win.h + .2 + e));
      // branch ribs framing each bay, both faces
      for (const [a, b] of c.runs) { const n = Math.max(1, Math.round((b - a) / 3.7)), w = (b - a) / n; if (w < 1.2) continue; for (let i = 0; i < n; i++) for (const s of [1, -1]) { const u0 = a + i * w + .14, u1 = u0 + w - .28, top = h - .52, sp = 1.55, q = K.sample(e => { const an = PI * (1 - e); return [(u0 + u1) / 2 + Math.cos(an) * (u1 - u0) / 2, sp + Math.sin(an) ** .85 * (top - sp), s * (t / 2 + .03)]; }, 14); if (q.some(p => !free(p[0], p[1], -.05))) continue; g.set(M.F, R()); g.tube([[u0, 0, s * (t / 2 + .03)], [u0, sp * .6, s * (t / 2 + .03)], ...q, [u1, sp * .6, s * (t / 2 + .03)], [u1, 0, s * (t / 2 + .03)]], .062, { seg: 7, sub: 1, jit: .08 }); if (s > 0) for (const [x, d] of [[u0, 1], [u1, -1]]) { const e = (u1 - u0); g.set(M.F, .8); g.tube([[x, sp + .5, t / 2 + .04], [x + d * e * .06, top - .35, t / 2 + .04], [x + d * e * .22, top + .02, t / 2 + .04]], .042, { seg: 5, sub: 3 }); g.tube([[x, sp + 1.05, t / 2 + .04], [x + d * e * .10, sp + 1.0, t / 2 + .05], [x + d * e * .13, top + .02, t / 2 + .04]], .032, { seg: 5, sub: 3 }); } } }
      // moss and runners along the walk
      for (const [a, b] of c.runs) { for (let i = 0; i < (b - a) * 5; i++) { const u = R.range(a + .1, b - .1); g.set(M.H, R()); g.with({ p: [u, h - .28, R.range(-.24, .24) * t] }, q => q.ball(R.range(.1, .2), { seg: 7, s: [1.4, .4, 1.1], noise: .3, seed: i })); if (i % 3 === 0) K.tuft(g, [u, h - .28, R.range(-.2, .2) * t], .2, 4, R, { w: .05 }); }
        const P = K.sample(e => [mix(a, b, e), h + .12 + .55 * Math.abs(Math.sin(e * PI * Math.max(1, Math.round((b - a) / 1.8)))) * (.6 + .4 * Math.sin(e * 5)), -t / 2 + .12 + .1 * Math.sin(e * 11)], 16); g.set(M.TRUNK, .9); g.tube(P, .06, { seg: 6, sub: 2, jit: .15 }); K.ivy(g, Math.round((b - a) * 7), q => { const p = P[Math.floor(q() * 15.9)]; return { p: [p[0] + q.range(-.12, .12), p[1] + q.range(0, .16), p[2] + q.range(-.1, .1)], r: [-.7, q() * TAU, 0] }; }, { R, leaf: .2, mat: M.LEAF }); }
      for (let i = 0; i < c.L * 2.4; i++) { const u = R.range(c.x0 + .2, c.x1 - .2); if (!free(u, .5, .15)) continue; const tp = R.range(.4, 1.5); for (const s of [1, -1]) K.ivy(g, 9, q => ({ p: [u + q.range(-.24, .24), q() ** 1.3 * tp, s * (t / 2 + .05 + q() * .06)], r: [0, s < 0 ? PI : 0, 0] }), { R, leaf: .17 }); }
      for (const [a, b] of c.runs) for (let i = 0; i < (b - a) * 1.2; i++) { const u = R.range(a, b), l = R.range(.25, .7); if (!free(u, h - .6, .1)) continue; K.ivy(g, 9, q => ({ p: [u + q.range(-.1, .1), h - .3 - q() * l, t / 2 + .1], r: [0, 0, 0] }), { R, leaf: .14, hang: PI }); }
    },
    // ---- living bridge
    pierW: .7, archTop: -.45, spring: -1.5, deck: (g, c) => { planks(g, c, { step: .29, aux: z => -1.6 * Math.exp(-Math.max(z + .2, 0) * .7) }); g.set(M.WOOD, .15); for (const s of [-1, 1]) g.with({ p: [s * c.w * .4, -.13, c.L / 2] }, q => q.box(.16, .2, c.L + .8, { r: .05, div: [0, 0, 8], jit: .02 })); },
    spans(g, c) {
      const { L, w, y1 } = c, R = rng(c.seed + 8); for (const z of c.piers) { g.set(M.ROCK, .6); g.with({ p: [0, (y1 - 1.0) / 2, z] }, q => q.box(w * .7, -1.0 - y1, .74, { r: .1, div: [2, 5, 1], jit: .05, warp: p => { const f = 1 + .16 * smooth(.4, -1, p[1] / (-1.0 - y1) * 2); p[0] *= f; p[2] *= f; } })); }
      const X = w * .46; c.eachArch((zc, r, sy, hh, i) => { for (const s of [-1, 1]) for (const [o, wd] of [[0, .1], [.12, .06]]) { g.set(M.TRUNK, R()); const P = [[s * (X + .1), y1 + .35, zc - r - .28], [s * (X + .08), sy - .2, zc - r - .12]]; for (let k = 0; k <= 8; k++) { const a = PI * (1 - k / 8); P.push([s * (X + .02 + o * .3), sy + Math.sin(a) * (hh + o), zc + Math.cos(a) * (r + o)]); } P.push([s * (X + .08), sy - .2, zc + r + .12], [s * (X + .1), y1 + .35, zc + r + .28]); g.tube(P, t => wd * (1.35 - .5 * Math.sin(t * PI)), { seg: 7, sub: 2, jit: .1, seed: i * 3 + s }); } for (const s of [-1, 1]) for (const e of [-1, 1]) { g.set(M.TRUNK, R()); g.tube([[s * X, sy + .15, zc + e * r], [s * X, -.75, zc + e * r * .93], [s * X, -.25, zc + e * r * .66]], .045, { seg: 5, sub: 3 }); g.tube([[s * X, -.9, zc + e * (r + .1)], [s * X, -.5, zc + e * r * .86], [s * X, -.2, zc + e * r * .8]], .035, { seg: 5, sub: 3 }); } });
      for (const z of c.piers) for (const s of [-1, 1]) { g.set(M.TRUNK, R()); g.tube([[s * (X + .08), y1 + .2, z], [s * (X + .05), -1.2, z], [s * (X + .04), .1, z]], t => mix(.2, .12, t), { seg: 9, sub: 3, jit: .14 }); K.ivy(g, 22, q => ({ p: [s * (X + .2), .5 - q() ** 1.3 * 1.7, z + q.range(-.22, .22)], r: [0, s * PI / 2, 0] }), { R, leaf: .15 }); }
    },
    rails(g, c) {
      const { L, w } = c, R = rng(c.seed + 21), zs = [.12, ...c.piers, L - .1]; for (const s of [-1, 1]) { const x = s * (w / 2 + .02); for (const z of zs) { g.set(M.WOOD, .75); g.with({ p: [x, 0, z] }, q => q.lathe([[.12, -.35], [.115, .1], [.13, .12], [.13, .17], [.11, .2], [.11, .52], [.14, .55], [.15, .62], [.13, .72], [.07, .78], [.005, .8]], { seg: 10, crease: 45 })); }
        for (let i = 0; i < zs.length - 1; i++) { const a = zs[i], b = zs[i + 1], l = b - a, m = Math.max(3, Math.round(l / .5)); for (const [y, r] of [[.56, .042], [.12, .038]]) { g.set(M.F, R()); stick(g, [x, y, a], [x, y, b], r, R, { wob: .012, n: 5, seg: 6 }); } for (let j = 0; j < m; j++) { const z0 = a + l * j / m, z1 = a + l * (j + 1) / m; g.set(M.F, R()); g.tube([[x, .12, z0], [x + s * .03, .3, mix(z0, z1, .35)], [x, .55, z1]], .024, { seg: 5, sub: 2 }); g.set(M.F, R()); g.tube([[x, .55, z0], [x - s * .02, .34, mix(z0, z1, .6)], [x, .12, z1]], .02, { seg: 5, sub: 2 }); }
          K.ivy(g, Math.round(l * 5), q => ({ p: [x + s * .05, q.range(-.1, .5), q.range(a, b)], r: [0, s * PI / 2, 0] }), { R, leaf: .12 }); } }
      for (const s of [-1, 1]) for (let i = 0; i < L * 3; i++) { g.set(M.H, R()); g.with({ p: [s * (w / 2 - .1), .07, R.range(.2, L)] }, q => q.ball(R.range(.05, .1), { seg: 6, s: [.9, .5, 1.5], noise: .3, seed: i })); }
    },
    landing(g, c) { const R = rng(c.seed + 5), { L, w } = c; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.set(M.PATH, R()); g.with({ p: [(i - 1.5) * .46 * w / 1.9 + R.range(-.06, .06) + (j % 2) * .18, .015, L + .42 + j * .4 + R.range(-.05, .05)], r: [0, R.range(-.3, .3), 0] }, q => q.stone(R.range(.2, .27), .05, R.range(.17, .22), { planes: 12, seed: i + j * 7, round: .8 })); } },
    // ---- ground
    terrace: terraceOf(.5),
    turfOpt: { step: .34, rim: .26, droop: .42, out: .2, drip: 1.0 }, cliff(g, c, loop, y1) { // slabs above, tumbled blocks at the waterline
      const { land } = c, W = land.water; K.columns(g, loop, { y1, w: c.raised ? (c.raised < 1 ? [2.2, 3.4] : [1.7, 2.8]) : [.75, 1.5], flare: .24, bevel: .13, round: .9, drop: .3, split: c.raised ? .25 : .5, jit: .07, out: .12, jz: .28, seed: 5 }); const R = rng(5), st = loop.len / loop.length;
      const row = (step, y, sy, s0, s1, out) => { let d = R() * step; while (d < loop.len) { const p = loop[Math.floor(d / st) % loop.length], q = R.range(s0, s1); g.set(M.ROCK, R()); g.with(K.shoreFrame(p, out + R.range(-.16, .14), y + R.range(-.22, .12)), z => z.with({ r: [R.range(-.2, .12), R.range(-.35, .35), R.range(-.14, .14)] }, w => w.stone(q, sy * R.range(.8, 1.2), q * .75, { planes: 13, seed: d * 9 + step, bevel: .13, round: .85, jit: .05 }))); d += q * step; } }; if (c.raised) { const e = Math.min(1, c.raised / 2.3); row(c.raised < 1 ? 7 : 4.6, W + .16, .55 * e, .5 * e, .8 * e, .12); } else { row(1.75, W + .62, 1.0, .55, .95, .10); row(3.4, W + .12, .40, .3, .62, .5); }
    },
    dress(g, c) {
      const { land, plan } = c, R = c.rng; c.k.rimTufts(g, c, { s: 1.35, w: .06, skip: .1 });
      K.scatter(land, .34, 1, (x, z, d, f, r) => { if (d > -.05 || f < .03 || c.onPath(x, z)) return; const y = land.top(x, z), q = r(); if (q < .2) { g.set(M.H, r()); const s = r.range(.1, .26); g.with({ p: [x, y + s * .06, z] }, t => t.ball(s, { seg: 7, s: [1.3, .4, 1.1], noise: .3, seed: x * 3 })); } else if (q < .62) K.tuft(g, [x, y, z], r.range(.1, .24), 5, r, { w: .042 }); else if (q < .72) for (let i = 0; i < 3; i++) K.flower(g, [x + r.range(-.12, .12), y, z + r.range(-.12, .12)], r.range(.1, .2), .05, { R: r, tint: r() < .65 ? .8 : .2, petals: 5 }); });
      K.scatter(land, 1.15, 2, (x, z, d, f, r) => { if (d > -.25 || f < .3 || c.onPath(x, z, .3)) return; const y = land.top(x, z), q = r(); if (q < .42) frond(g, [x, y, z], r.range(.7, 1.15), 6, r, { pairs: 10 }); else if (q < .75) herb(g, [x, y, z], r.range(.25, .45), 7, r); });
      for (const t of plan.s.towers) {
        const rr = plan.tr(t), sd = (+t.id.slice(1) || 1) % 7, walls = [...plan.W.values()].filter(f => f.A === t || f.B === t).map(f => { const o = f.A === t ? f.B : f.A; return Math.atan2(o.x - t.x, o.z - t.z); }), gap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
        // the roots run out over the turf and hang down the rocks
        for (let i = 0; i < NR * 2; i++) { const [a0, r0] = rootAt(sd, i % NR, i < NR ? .02 : .05, rr), a = a0 + (i < NR ? 0 : (i % 2 ? .35 : -.35)); if (walls.some(w => gap(w, a) < .42)) continue; const w = RW[i % NR] * (i < NR ? 1 : .6), P = [polar(a0, r0 - .12, .42), polar(a, r0 + .12, .12)].map(p => [p[0] + t.x, p[1], p[2] + t.z]); let an = a, x = t.x + Math.sin(a) * (r0 + .12), z = t.z + Math.cos(a) * (r0 + .12), y = 0, over = 0; const len = R.range(4, 8); for (let k = 0; k < len; k++) { an += R.range(-.42, .42); x += Math.sin(an) * .34; z += Math.cos(an) * .34; const d = land.d(x, z); if (d > .02) { over++; if (over > 4) break; y = land.top(x, z, 0) - .42 * over; P.push([x, y, z]); x -= Math.sin(an) * .26; z -= Math.cos(an) * .26; } else { y = land.top(x, z) + .02; P.push([x, y, z]); } if (c.onPath(x, z, .1)) break; } g.set(M.TRUNK, R()); g.tube(P, q => w * mix(1.1, .22, q), { seg: 7, sub: 3, jit: .16, seed: i }); }
        for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + R.range(-.25, .25), q = rr * 1.3 + R.range(.35, .8), x = t.x + Math.sin(a) * q, z = t.z + Math.cos(a) * q; if (land.d(x, z) > -.15 || land.foot(x, z) < .1 || c.onPath(x, z, .2)) continue; const y = land.top(x, z); i % 5 < 3 ? frond(g, [x, y, z], R.range(.9, 1.45), 7, R, { pairs: 11 }) : herb(g, [x, y, z], R.range(.35, .6), 8, R); }
      }
      for (const f of plan.W.values()) for (const o of plan.openingsOn(f.id)) { if (o.kind === 'gate') continue; const u = f.u(o.s); for (let i = 0; i < 46; i++) { const e = R() * TAU, q = Math.sqrt(R()), p = f.at(u + .5 + Math.sin(e) * q * .85, 0, f.t / 2 + 1.35 + Math.cos(e) * q * .42); if (land.d(p[0], p[2]) > -.1 || c.onPath(p[0], p[2], .1)) continue; const y = land.top(p[0], p[2]), k = -(Math.max(0, 1 - q * q) + .02) * 1.1; if (i % 2) { g.set(M.GROUND, .8, k * .8); g.with({ p: [p[0], y - .01, p[2]] }, z => z.ball(.22, { seg: 8, s: [1.5, .13, 1.3], noise: .2, seed: i })); } else for (let j = 0; j < 4; j++) { g.set(M.LEAF, .9, k); g.with({ p: [p[0], y, p[2]], r: [.3, j * 1.7 + i, 0] }, z => z.leaf(.045, .16, { bend: .6, nv: 2, nu: 1 })); } } }
      for (const f of plan.W.values()) for (let i = 0; i < f.L * 1.5; i++) { const u = R.range(f.r0, f.L - f.r1), p = f.at(u, 0, (R() < .7 ? 1 : -1) * (f.t / 2 + R.range(.25, .55))); if (land.d(p[0], p[2]) > -.15 || c.onPath(p[0], p[2], .2)) continue; const y = land.top(p[0], p[2]); i % 3 ? herb(g, [p[0], y, p[2]], R.range(.25, .5), 7, R) : K.bush(g, [p[0], y + .14, p[2]], .26, { R, leaf: .15, n: 40 }); }
    },
  },
  glsl: {
    lib: LIB + GL + `
float wH(vec2 w,float d){vec2 q=across(w);float r1=d+(nz(w*.5)-.5)*.5;return nz(q*vec2(.5,1.5)+uTime*vec2(.05,.04))*.05+nz2(q*vec2(1.2,2.6)-uTime*vec2(.06,.09))*.014+sin(r1*9.-uTime*1.5)*exp(-r1*1.4)*.012;}`,
    // sunlit valley after refs/15: giant trunks sinking into pale light, cliffs with thin falls, a leaf-roofed spire
    sky: SKYL + `
/// how much of the open sky lies behind this point. gaps sit at x = 4, 36, 68
float gapL(vec2 q){vec2 k=wcell(q.x+12.,32.,0.);vec2 d=vec2(k.x,q.y-8.5)*vec2(.085,.085);return (k.y<.5?1.:.74)*exp(-dot(d,d))*smoothstep(16.,10.,abs(k.x));}
vec3 mistC(vec2 q){float g=gapL(q);vec3 c=mix(${C('#a9b88e')},${C('#7f9880')},smoothstep(2.,13.,q.y));c=mix(c,${C('#d3d9ac')},smoothstep(3.5,.0,q.y)*.6);return mix(c,mix(${C('#dfe2b6')},${C('#fdf2d8')},smoothstep(.2,.8,g)),smoothstep(.05,.85,g)*.96);}
float cliffH(float x,float s){float a=nz(vec2(x/6.,s)),b=nz(vec2(x/2.,s+3.));return 1.2+4.6*smoothstep(.36,.66,a)+1.1*floor(b*4.)/4.+.25*nz2(vec2(x*1.5,s));}
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5)return ${C('#8fb0b3')};
 vec2 q=skyQ(uv);vec3 mi=mistC(q),c=mi;float g=gapL(q),e=.06;
 c=mix(c,${C('#fffaf0')},smoothstep(.45,.75,pf(vec2(q.x/6.+uTime*.003,q.y*.22)))*g*.5);
 // giants, far to near, crowns closing over them
 for(int L=0;L<3;L++){float fl=float(L),W=L==0?4.:L==1?6.:12.,a=L==0?.40:L==1?.60:.82,sd=fl*7.+3.,cov=0.,sh=0.;
  for(int i=-1;i<=1;i++){vec2 k=wcell(q.x+fl*2.1+1.,W,float(i));vec3 h=hash32(vec2(k.y+2.,sd));if(h.z>.80)continue;float w=(.10+.075*W)*(.7+.6*h.x),x=k.x-(h.y-.5)*W*.6-.25*(nz(vec2(q.y*.3,k.y*3.7+sd))-.5)*W*.3,rr=w*(1.-.02*q.y+.9*exp(-max(q.y-.6,0.)*.9)+.35*smoothstep(8.,14.,q.y));
   float d=abs(x)-rr+.10*w*sin(x*11./w+q.y*.6+k.y),y0=6.+4.*h.y,sg=h.z>.4?1.:-1.,b=abs(q.y-y0-x*sg*.8-.3*sin(x*1.6))-w*.24*smoothstep(W*.6,0.,abs(x));d=min(d,max(b,-x*sg));float m=smoothstep(e,-e,d);if(m>cov){cov=m;sh=sat(.5-.55*x/rr*sideL(q.x-4.))*(.5+.8*nz(vec2(x*5./w+k.y*3.,q.y*.4)));}}
  vec3 tc=mix(${C('#46543c')},mix(${C('#7d7a52')},${C('#d2c48e')},g),sh*sh);c=mix(c,mix(mi,tc,a*mix(.35,1.,smoothstep(.5,5.,q.y))),cov*(1.-g*.55));
  float lf=leaves(q*vec2(1.,.9),sd*1.7),top=smoothstep(.0,.06,lf-mix(.90,.52,smoothstep(4.5+fl,13.5,q.y))-g*.16),lt=smoothstep(.40,.75,nz2(vec2(q.x*2.,q.y*2.4+sd))*.6+lf*.5);
  vec3 gc=mix(${C('#4b6242')},mix(${C('#8b9c52')},${C('#e0d98c')},g),lt);c=mix(c,mix(mi,gc,a*.95),top*.9);c=mix(c,mi,.20*smoothstep(.4,.75,pf(vec2(q.x/6.+uTime*.003*(1.+fl),q.y*.35+fl))));}
 // cliffs with falls. two depths
 for(int L=0;L<2;L++){float fl=float(L),a=L==0?.42:.66,h=cliffH(q.x+fl*17.,4.+fl*9.)*(L==0?1.:.62),m=smoothstep(e,-e,q.y-h),st=nz(vec2(q.x*2.,q.y*.45+fl*5.))*.6+nz2(vec2(q.x*2.5,q.y*1.6))*.4;
  vec3 rc=mix(${C('#5f6a50')},${C('#c3bd94')},smoothstep(.3,.75,st));rc=mix(rc,mix(${C('#6d8244')},${C('#cfca7c')},st),smoothstep(.75,.1,h-q.y+(st-.5)*.8));c=mix(c,mix(mi,rc,a*mix(.45,1.,smoothstep(.0,2.2,q.y))),m);
  vec2 k=wcell(q.x+fl*5.+2.,L==0?12.:16.,0.);float hx=hash11(k.y*3.+fl*41.),x=k.x-(hx-.5)*6.,w=.16+.16*hx+.05*(h-q.y),fa=smoothstep(w,w*.45,abs(x+.12*sin(q.y*1.1+hx*9.)))*m*(.45+.75*nz(vec2(x*6.,q.y*1.1+uTime*1.3)))*smoothstep(.0,.25,h-q.y)*smoothstep(1.6,2.4,h);c=mix(c,mix(mi,${C('#fbfaea')},.72),sat(fa*.9));c=mix(c,mi*1.08,exp(-length(vec2(x*.8,q.y-.2))*1.1)*.6*smoothstep(1.6,2.4,h));}
 // a distant hall under leaf roofs
 {vec2 k=wcell(q.x-12.4+16.,32.,0.),p=vec2(k.x,q.y-1.3)/1.15;float ax=abs(p.x),d=9.;for(int i=0;i<3;i++){float fi=float(i),y=p.y-1.1-fi*.95,w=1.05-.33*fi;d=min(d,max(ax-w*.45,max(y,-y-.95)));d=min(d,max(max(y-.42*pow(sat(1.-ax/w),1.6)-.10*sat(ax/w-.7),-y-.05+.10*sat(ax/w)),ax-w));}d=min(d,max(ax-.09*(1.-(p.y-3.2)/1.7),max(p.y-4.9,3.-p.y)));float m=smoothstep(e,-e,d);c=mix(c,mix(mi,mix(${C('#6f7d52')},${C('#a59a62')},sat(.5-p.x)),.72*mix(.4,1.,smoothstep(-.6,1.,p.y))),m);}
 // conifers and round crowns on the near shore
 for(int i=-1;i<=1;i++){vec2 k=wcell(q.x+1.5,8.,float(i));vec3 h=hash32(vec2(k.y+7.,3.));float x=k.x-(h.x-.5)*4.,hl=wrX(q.x-x-12.4);if(abs(hl)<2.4||abs(abs(hl)-32.)<2.4)continue;if(h.z>.45){float H=3.2+2.4*h.y,t=sat(q.y/H),jag=.5+.5*sin(q.y*9.+abs(x)*5.);float d=abs(x)-(1.-t)*(.75+.28*jag)*.95+.12*nz2(vec2(x*5.,q.y*5.));c=mix(c,mix(mi,mix(${C('#46583a')},${C('#93985a')},sat(.5-x*.9)*jag),.62*smoothstep(.0,2.,q.y)),smoothstep(e,-e,max(d,q.y-H)));}
  else{vec2 o=vec2(x,q.y-2.3-h.y*1.3);float d=length(o*vec2(.60+.25*h.x,1.))-.80-.35*h.y-(leaves(vec2(x*1.7,q.y*1.7),h.x*9.)-.5)*2.4;d=min(d,max(abs(x+.15*sin(q.y*2.))-.09,q.y-2.4));c=mix(c,mix(mi,mix(${C('#4d5f35')},${C('#c2bd6a')},smoothstep(-.7,.9,o.y*.8-o.x*.6+(nz2(vec2(x*4.,q.y*4.))-.5)*1.4)),.74*smoothstep(.0,1.6,q.y)),smoothstep(e,-e,d));}}
 float hb=.05+2.6*pow(nz(vec2(q.x/3.,6.)),1.6)+1.7*(leaves(q,5.)-.5);c=mix(c,mix(mi,mix(${C('#4f6338')},${C('#b9b75e')},smoothstep(.35,.7,nz2(q*vec2(2.,2.6)))),.6),smoothstep(.12,-.08,q.y-hb));
 // shafts
 {vec2 k=wcell(q.x+12.,32.,0.);vec2 d=vec2(k.x+3.,15.5-q.y);float an=atan(d.x,max(d.y,.01)),l=length(d),ra=smoothstep(.40,.78,nz(vec2(an*5.+k.y*3.,1.+uTime*.02))*.7+nz2(vec2(an*12.,4.-uTime*.02))*.3);c+=${C('#fff0c0')}*ra*exp(-l*.10)*smoothstep(1.15,.4,abs(an))*smoothstep(15.9,13.,abs(k.x))*(k.y<.5?.34:.24);}
 c=mix(c,mi,smoothstep(1.8,.1,q.y)*smoothstep(.35,.7,pf(vec2(q.x/6.-uTime*.008,q.y*.6)))*.6);
 return mix(c,mistC(vec2(q.x,0.)),smoothstep(.55,-.05,q.y));}`,
    surface: `
void moss(P p,inout S s,float m){vec2 q=tri2(p.w,p.gn);vec2 h=mossH(q);vec3 c=mix(${C('#4a5420')},${C('#8f9a3c')},sat(h.y*1.4-.25));s.alb=mix(s.alb,c,m);s.h=mix(s.h,h.x*.07,m);s.sheen=mix(s.sheen,.5,m);s.rough=mix(s.rough,.95,m);s.sss=mix(s.sss,.4,m);}
void surface0(P p,inout S s){vec3 w=p.w;float n=nz3(w*1.3,p.gn),g=gr3(w*6.,p.gn);
 // crazed limestone: big irregular slabs with a finer crack network inside
 if(p.m==M_WALL||p.m==M_A){vec2 q=faceUV(p.l);vec4 v=voro(q*vec2(1.45,1.7)+nz2(q*2.2)*.25);vec4 v2=voro(q*3.1+9.);float cr=smoothstep(.0,.05,v.y),r=hash12(v.zw+5.),c2=mix(1.,smoothstep(.0,.05,v2.y),step(.62,hash12(v.zw+1.))*.6);
  s.alb=mix(${C('#bfa67e')},${C('#f6e8c8')},sat(n*.9+r*.4-.05+(g-.5)*.4));if(p.m==M_A)s.alb=mix(s.alb,${C('#efe7d4')},.6);s.alb*=mix(.58,1.,cr)*mix(.78,1.,c2);s.h=cr*.006+n*.03;s.rough=.8;
  if(p.m==M_WALL){float dn=smoothstep(.9,.0,w.y);moss(p,s,smoothstep(.62,.85,nz(q*1.4+3.)+.35*dn)*.75);
   float T=.62;bool in_=abs(p.l.z)<.80&&w.y<3.1&&w.y>-.1&&abs(p.gn.y)<.98;}
  else moss(p,s,smoothstep(.70,.9,nz(q*1.5+7.)+.5*smoothstep(1.2,.0,p.l.y))*.8);}
 else if(p.m==M_TRIM||p.m==M_PATH){s.alb=mix(${C('#b79d74')},${C('#e6d2a8')},sat(n*.7+p.tint*.4-.05))*(.86+.28*g);s.h=n*.03;s.rough=.8;if(p.m==M_PATH)s.alb*=vec3(.86,.88,.84);moss(p,s,upMoss(w,p.gn,p.m==M_PATH?-.42:-.52)*.8);}
 else if(p.m==M_ROCK){vec2 q=tri2(w,p.gn);float f=fb(q*1.2),st=nz(vec2(dot(w.xz,vec2(.7,.7))*2.6,w.y*.6));s.alb=mix(${C('#6d675c')},${C('#cfc4ae')},sat(f*1.2+st*.3+p.tint*.25-.35))*(.86+.28*g);s.alb=mix(s.alb,s.alb*vec3(.50,.52,.44),smoothstep(.55,.0,w.y-uWater));s.h=f*.09+st*.03;s.rough=.8;moss(p,s,max(upMoss(w,p.gn,-.22),smoothstep(.66,.8,nz(q*1.2+4.)+.12*p.gn.y))*smoothstep(.0,.6,w.y-uWater));}
 else if(p.m==M_TRUNK){float r=1.-abs(nz(vec2(p.l.x*7.,p.l.y*.8))*2.-1.),f=grain(vec2(p.l.x*5.,p.l.y*1.2));s.alb=mix(${C('#54402a')},${C('#b3946c')},sat(r*.6+f*.6+p.tint*.2-.35));s.h=r*.03;s.rough=.75;moss(p,s,smoothstep(.55,.75,nz3(w*1.2,p.gn)*.8+p.gn.y*.28)*.75);}
 else if(p.m==M_F){float f=grain(vec2(p.l.x*6.,p.l.y*1.6));s.alb=mix(${C('#80613a')},${C('#cda768')},sat(f*.7+p.tint*.4-.05));s.h=f*.02;s.rough=.7;}
 else if(p.m==M_WOOD){float f=grain(vec2(p.l.x*1.4,p.l.z*9.+p.l.x)),f2=nz(vec2(p.l.x*.9,p.l.z*7.+p.tint*30.));s.alb=mix(${C('#6d4a30')},${C('#b98c60')},sat(f*.5+p.tint*.4+f2*.3-.12));s.h=(f*.02+f2*.02);s.rough=.7;}
 // leaf blade after glsl-studies plants: midrib, side veins and pale net between
 else if(p.m==M_ROOF){float x=p.l.x*2.,y=p.l.y,id=p.l.z;float mid=smoothstep(.07,.0,abs(x)),sv=abs(fract(y*6.5-abs(x)*2.1+.2)-.5)*2.,vn=smoothstep(.86,.98,sv)*smoothstep(1.,.5,abs(x));vec4 v=voro(vec2(x*5.,y*11.)+id*3.);float net=smoothstep(.10,.0,v.y);
  float a=nz3(w*1.6+id,p.gn);s.alb=mix(${C('#41602f')},${C('#8a9c48')},sat(p.tint*.6+a*.9-.3+y*.15));s.alb=mix(s.alb,${C('#a39544')},smoothstep(.64,.9,a+y*.12)*.35);s.alb=mix(s.alb,${C('#b9c47a')},max(mid*.6,vn*.38));s.alb*=1.-.18*net;s.alb=mix(s.alb,s.alb*vec3(.72,.62,.35),smoothstep(.82,1.,abs(x))*.5);if(id<59.)s.alb*=mix(.42,1.,smoothstep(.02,id<13.5?.5:.42,y));if(id>19.&&id<59.)s.alb*=vec3(.80,.90,.98);
  s.h=0.;s.rough=.5;s.sss=.45;s.spec=vec3(.04);if(p.aux>.01){s.alb=${C('#35502a')};s.h=0.;}}
 else if(p.m==M_B){s.alb=mix(${C('#5f7a33')},${C('#a9b65a')},sat(n*.6+.4*nz(vec2(p.l.x*4.,p.l.y*2.))));s.sss=.4;}
 else if(p.m==M_D){s.alb=${C('#4a321d')};s.emi=${C('#8a5524')}*(p.tint>.3?.20:.05);}
 else if(p.m==M_METAL){s.alb=mix(${C('#a87c30')},${C('#f2cb6c')},sat(p.tint*.7+n*.3));s.rough=.4;s.metal=.35;}
 else if(p.m==M_GLOW){float v=.85+.15*sin(uTime*5.+w.x*3.)*nz(vec2(uTime*1.5,w.x));s.alb=${C('#ffce7a')};s.emi=${C('#ffa838')}*2.6*v;}
 else if(p.m==M_GROUND||p.m==M_H){s.alb=vec3(.1);moss(p,s,1.);float f=fb(w.xz*.8);if(p.m==M_GROUND){s.alb=mix(${C('#566127')},${C('#b3b04c')},sat(f*1.7-.45+(grain(w.xz*7.)-.5)*.7));float bl=nz(vec2(w.x*9.+w.z*3.,w.z*5.));s.alb*=.72+.5*bl;s.h=bl*.03;float wet=smoothstep(-.12,-.6,w.y);s.alb*=1.-.45*wet;}else s.alb*=mix(.8,1.2,p.tint);}
 else if(p.m==M_LEAF||p.m==M_FIBER){float rib=smoothstep(.12,.0,abs(p.l.x));s.alb=mix(${C('#3c5420')},${C('#93a346')},sat(p.tint*.8+p.l.y*.25));s.alb=mix(s.alb,${C('#d6de86')},rib*.25);s.alb*=1.-.55*max(p.aux,0.);s.alb*=.78+.35*nz(w.xz*2.3);s.sss=.3;s.rough=.6;}
 else if(p.m==M_FLOWER){s.alb=p.tint<.5?${C('#f3a9b4')}:${C('#fff4dc')};s.sss=.6;}
 else if(p.m==M_WATER){vec2 sh=shore(w.xz);float e=.08;float h0=wH(w.xz,sh.y),hx=wH(w.xz+vec2(e,0),shore(w.xz+vec2(e,0)).y),hz=wH(w.xz+vec2(0,e),shore(w.xz+vec2(0,e)).y);s.n=normalize(vec3((h0-hx)/e,1.,(h0-hz)/e));s.alb=vec3(0);}
}
void surface(P p,inout S s){surface0(p,s);
 // sun caught in the openings, and the gold it throws on the deck
 vec3 dl=abs(dFdx(p.l))+abs(dFdy(p.l));if(p.m==M_WALL&&p.w.y<3.1&&p.w.y>-.2&&dl.z>.12*max(dl.x,dl.y))s.emi+=s.alb*${C('#ffd27a')}*.75*mix(.5,1.,smoothstep(.7,-.6,p.l.z));
 if(p.aux<0.)s.emi+=s.alb*${C('#ffcf70')}*-p.aux*1.2;
}`,
    shade: `vec3 shade(P p,inout S s){
 if(p.m==M_WATER){vec2 sh=shore(p.w.xz);vec2 d=s.n.xz,q=across(p.w.xz);
  float a=nz(q*vec2(.10,.14)+2.),b=nz2(q*vec2(.35,.7)+uTime*.02),cl=nz(p.w.xz*.55+d*3.+uTime*.03);
  vec3 c=mix(${C('#86adb3')},${C('#a0c0c1')},sat(a*1.3-.15));c*=.97+.06*b;c=mix(${C('#53798e')}*(.9+.2*b),c,p.sh);
  vec2 md=d*vec2(.05,.12);vec3 m=(mirror(md)*2.+mirror(md+vec2(.0,.012))+mirror(md-vec2(.0,.012))+mirror(md+vec2(.004,.024))+mirror(md-vec2(.004,.024)))/6.;float ms=smoothstep(.02,.10,distance(m,${C('#8fb0b3')}));
  // emerald depth where the island is mirrored
  float near=smoothstep(5.,.4,sh.y+(b-.5)*2.);vec3 em=mix(${C('#1f4a40')},${C('#3f8a66')},sat(cl*1.6-.45));em*=mix(.42,1.,smoothstep(-.2,2.6,sh.y+(b-.5)))*mix(.7,1.,p.sh);
  c=mix(c,em,sat(ms*mix(.55,.92,near)+near*.10));{vec3 mm=m/(1.+1.6*max(luma(m)-.12,0.));c+=(mm-.03)*ms*.55*vec3(1.,.90,.66)+${C('#ffbf52')}*smoothstep(.16,.6,m.r-m.b*1.3)*ms*mix(.45,.10,smoothstep(.54,.34,p.V.y));}
  float ca=pow(1.-abs(nz(p.w.xz*1.3+d*2.+uTime*.08)*2.-1.),6.);c+=${C('#a8dcae')}*ca*ms*near*.16*p.sh;
  float fo=surf(p.w.xz,sh.x,.07);float rg=0.;for(int i=0;i<2;i++){float k=.35+float(i)*.42+nz(p.w.xz*.6+float(i)*9.)*.35;rg+=smoothstep(.04,.0,abs(sh.y-k))*smoothstep(.45,.62,nz(p.w.xz*.5+float(i)*5.));}
  c=mix(c,${C('#d6e6dc')},sat(fo*.35+rg*.28)*mix(.5,1.,p.sh));c+=${C('#e8f4ea')}*dashes(q,vec2(.5,2.6),.76)*.12*p.sh;
  // low views: greener, with gold light between the ripples, and the far reach lost in the mist
  float lv=smoothstep(.54,.34,p.V.y),hz=toHz();vec2 sq=skyQ(gl_FragCoord.xy/uRes);float gx=gapL(vec2(sq.x,7.));vec3 gw=mix(${C('#3f7f68')},${C('#8db898')},sat(a*1.3-.2+.35*b));c=mix(c,mix(c,gw*(.75+.4*p.sh),.72*(1.-ms*.75)),lv);
  float w1=nz(q*vec2(.7,1.9)+uTime*vec2(.04,.08))*.6+nz2(q*vec2(1.6,4.)-uTime*.06)*.4;c+=mix(${C('#b9cf9c')},${C('#fbe9ae')},gx)*smoothstep(.50,.70,w1)*(.10+.42*gx)*mix(.35,1.,smoothstep(12.,1.,hz))*lv*mix(.5,1.,p.sh);
  return mix(c,mistC(vec2(sq.x,0.))*(1.+.12*(w1-.5)*smoothstep(0.,2.,hz)),pow(smoothstep(mix(2.2,7.,lv),0.,hz),1.4)*max(lv,smoothstep(1.05,.96,uView.y)));}
 s.n=offAxis(s.n,p.V);vec3 c=shadeBase(p,s);if(p.m==M_ROOF||p.m==M_LEAF||p.m==M_GROUND)c+=s.alb*uSunCol*p.sh*.06;return c;}`,
    haze: `vec3 haze(vec3 c,P p){return c;}`,
    finish: CAV + PROJ + `
vec3 finish(vec2 uv){vec3 c=mix(sample_(uv),textureLod(tRaw,uv,0.).rgb,.4);vec2 cv=cavity(uv,1.4);int id=idAt(uv);float asp=uRes.x/uRes.y;
 if(id!=${M.WATER}&&id!=${M.GLOW}){c+=${S('#fff0c4')}*smoothstep(.12,1.1,cv.x)*(.015+luma(c)*.16)*(id==${M.LEAF}||id==${M.H}||id==${M.GROUND}?.2:1.);c*=1.-smoothstep(.12,.8,cv.y)*.42*vec3(.8,.95,1.1);}
 // light standing in the mist behind the gate
 vec3 fw=worldAt(vec2(.5)),fo=uCam+fw*uFocus,g=projUV(vec3(fo.x*.0+uCam.x+fw.x*uFocus,3.4,uCam.z+fw.z*uFocus));vec2 e=(uv-g.xy)*vec2(asp,1.)*g.z;float th=e.x/(e.y+7.);float on=0.;for(int i=-2;i<3;i++){int k=idAt(g.xy+vec2(float(i)*.55/g.z/asp,-.4/g.z));if(k==${M.WALL}||k==${M.TRIM}||k==${M.F}||k==${M.METAL})on=1.;}float bg=on*smoothstep(.0,3.,zAt(uv)-uFocus)*float(id==${M.WATER}||isSky(uv));
 float ry=smoothstep(.30,.75,nz(vec2(th*9.+uTime*.03,2.))*.8+nz(vec2(th*21.-uTime*.02,7.))*.25);c+=${S('#ffe7a8')}*bg*ry*smoothstep(.34,.0,abs(th+.06))*smoothstep(-1.5,.5,e.y)*smoothstep(6.5,.5,e.y)*.30*vec3(1.,.95,.7);
 // drifting motes
 for(int i=0;i<18;i++){vec3 r=hash32(vec2(i,3.));vec2 q=vec2((r.x-.5)*15.,(r.y-.35)*13.)+.3*vec2(sin(uTime*(.3+r.z)+r.x*40.),cos(uTime*(.4+r.y)+r.z*30.));float d=length(e-q)/g.z*900.;float b=.5+.5*sin(uTime*(1.+r.z*2.)+r.x*50.);c+=${S('#fff0b8')}*(smoothstep(1.6,.4,d)*.8+.10*smoothstep(8.,0.,d))*b;}
 vec2 a=uv-.5;c*=1.-smoothstep(.3,.8,length(a))*.14;c*=.985+.03*paperH(uv*uRes/uS);c=contrast(satu(c,1.0),1.10,.48);return c;}`,
  },
});
