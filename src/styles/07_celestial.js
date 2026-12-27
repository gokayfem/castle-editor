// Opal play-of-colour (domains that flash when their lattice faces the half vector) adapted from glsl-studies materials/10 (gokayfem).
import { C, S } from '../render/common.glsl.js';
import { defineStyle } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { carve } from '../core/mesher.js';
import { LIB } from './_glsl.js';
import { SKYLIB } from './_d_util.js';
const { M, TAU, PI, clamp, mix, rng, smooth, polar } = K;
const OPAL = M.A, RIBBON = M.B, AMETHYST = M.C, PEARL = M.D, CLEAR = M.E, BANNER = M.F;
/** Offset in a tower's frame that reads as (right, up) from the default camera. */
const face = (x, y, z = 0) => [x * .7071 - z * .7071, y, x * .7071 + z * .7071];
/** Hexagonal crystal: prism with a pointed tip. */
const crystal = (g, r, h, sd = 0, k = .5) => { const P = [[0, -1, 0, .1]]; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + sd, q = r * (1 + .22 * Math.sin(i * 2.4 + sd * 7)), l = Math.hypot(1, k); P.push([Math.sin(a), -.06, Math.cos(a), q], [Math.sin(a), k, Math.cos(a), (q * .12 + h * k) / l]); } g.gem(P, { bevel: r * .1, round: .25, size: h * 3, seed: sd }); };
/** Double-ended gemstone that hangs in the air. */
const jewel = (g, p, r, h, mat, sd = 0) => { g.set(mat, sd % 1); g.with({ p, r: [0, sd, 0] }, q => { const P = [], l = Math.hypot(h, r); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; P.push([Math.sin(a) * h / l, r / l, Math.cos(a) * h / l, r * h / l], [Math.sin(a) * h / l, -r / l, Math.cos(a) * h / l, r * h / l]); } q.gem(P, { bevel: r * .07, round: .2, size: h * 3 }); }); };
/** Crescent moon in the plane that faces the default camera. */
const moon = (g, p, r, a, w = .24) => { g.set(M.METAL, .8); g.with({ p, r: [0, -PI / 4, 0] }, q => q.tube(K.sample(t => { const b = a + (t - .5) * PI * 1.36; return [Math.cos(b) * r * (1 - .17 * Math.sin(PI * t)), Math.sin(b) * r * (1 - .17 * Math.sin(PI * t)), 0]; }, 26), t => r * (w * Math.sin(PI * clamp(t)) ** .8 + .012), { raw: true, seg: 9, fy: .5, fx: .8 })); };
/** Cloth-like band that winds down the skirt, with gilt edges. */
function ribbon(g, R, H, prof, a0, da, y0, y1, w0, w1, lift) {
  const at = (t, v, up = 0) => { t = clamp(t); const a = a0 + da * t ** .82, y = mix(y0, y1, t ** 1.12) + (v - .5) * mix(w0, w1, t ** .8), r = R * prof(clamp(y / H)) + lift + .13 * Math.sin(PI * v) + up - .3 * smooth(.86, 1, t) - .2 * smooth(.1, 0, t); return [Math.sin(a) * r, Math.max(y, .02), Math.cos(a) * r]; };
  for (const s of [0, 1]) { g.set(RIBBON, a0 % 1); g.surf((u, v) => at(u, v, -s * .07), 22, 6, { flip: (da > 0) !== (s > 0), loc: (u, v) => [u * 3, v, 0] }); }
  g.set(M.METAL, .6); for (const v of [0, 1]) g.tube(K.sample(t => at(t, v), 22), .032, { raw: true, seg: 5 });
}
/** Splits a rim loop where the predicate fails, so kerbs stop at bridge heads. */
const runs = (loop, ok) => { const f = loop.map(ok), n = loop.length; if (f.every(Boolean)) return [{ P: [...loop, loop[0]], closed: true }]; const s = f.findIndex((v, i) => v && !f[(i + n - 1) % n]), out = []; if (s < 0) return out; let cur = []; for (let i = 0; i < n; i++) { const k = (s + i) % n; if (f[k]) cur.push(loop[k]); else if (cur.length) { if (cur.length > 2) out.push({ P: cur }); cur = []; } } if (cur.length > 2) out.push({ P: cur }); return out; };

export default defineStyle({
  id: 'celestial', n: 7, name: 'Celestial opal', blurb: 'Ivory and opal towers with gold moons, adrift on a sea of stars.', accent: '#8fe6ff', chrome: { bg: '#14152c', ink: '#efe6ff', hi: '#c9a0ff' },
  sun: { az: -152, el: 44, color: '#fff0da', int: 1.62, soft: .0022 }, amb: { sky: '#cfcbe6', gnd: '#9a8ab4', k: .84 }, exposure: 1, tone: 'none',
  post: { ao: { r: .7, k: .85, tint: '#1c1238' }, bloom: .42, bloomTh: .80, mirror: true },
  land: { water: -2.3, wob: .7, wf: .42, tm: 1.9, wm: 2.0, rough: .12, dome: 0, islet: [2.35, 2.0] },
  metrics: { towerR: 1.26, towerH: 5.5, roofH: 2.3, wallH: 3.75, wallT: 1.25, gateT: 1.6, gateW: 2.5, gateH: 4.35, bridgeW: 2.0, towerTop: .5, gate: { w: 1.55, h: 2.75, shape: 'pointed' }, win: { w: 1.0, h: 1.9, shape: 'pointed' }, slit: { w: .34, h: 1.0, shape: 'pointed' } },
  kit: {
    towerVariant: i => i % 2, prof: t => 1 + .82 * (1 - clamp(t / .5)) ** 2.3, bodyV: .32, bodyStep: .34, corbels: null, flag: null, niche: null, stringcourse: false, pilasters: false,
    towerFoot(g, c) { const { R, k } = c, r = R * k.prof(0); g.set(M.TRIM, .4); g.lathe(K.fillet([[r - .1, .22], [r + .1, .2], [r + .2, .1], [r + .2, -.2]], .05, 2), { seg: 48, crease: 60 }); g.set(M.METAL, .5); g.tube(K.sample(t => polar(-t * TAU, r + .13, .19), 40).slice(0, 40), .035, { raw: true, closed: true, up: [0, 1, 0], seg: 5 }); },
    towerDeco(g, c) {
      const { R, H, k, idx } = c, pf = v => R * k.prof(clamp(v / H)), sg = idx % 2 ? -1 : 1, h = H * .5;
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .35; ribbon(g, R, H, k.prof, a, sg * 1.75, h * 1.02,   .62, .3, 1.25, .1); ribbon(g, R, H, k.prof, a + 1.15, -sg * 1.2, h * .8, .4, .12, .85, .03); }
      // blind arcade of opal lights
      const n = 8, y0 = H * .5, hh = H * .36, w = TAU * R / n * .62; K.ring(g, n, 0, 0, (q, i, a) => {
        const hit = c.ops.some(o => { let d = Math.abs(((o.s * TAU - a) % TAU + TAU) % TAU); d = Math.min(d, TAU - d); return d < .5 && o.v < y0 + hh && o.v + c.m.slit.h > y0; }), r = pf(y0 + hh / 2) * .985;
        if (!hit) q.with({ p: [0, y0, r + .02] }, z => { z.set(OPAL, K.hash(i, c.seed)); K.pane(z, { shape: 'pointed', w, h: hh }); z.set(M.METAL, .5); K.mould(z, { shape: 'pointed', w, h: hh, tw: .05, td: .09, step: .14 }); z.set(M.TRIM, .5); K.mould(z, { shape: 'pointed', w: w + .14, h: hh + .12, tw: .08, td: .07, step: .14 }); });
      });
      K.ring(g, n, 0, 0, (q, i) => { q.set(M.TRIM, .6); q.tube([[0, y0 - .3, pf(y0 - .3) + .03], [0, y0 + .2, pf(y0 + .2) + .05], [0, H - .5, R + .05]], .055, { seg: 6, sub: 2 }); }, PI / n);
      g.set(M.METAL, .5); for (const y of [y0 - .16, y0 + hh + .22]) g.tube(K.sample(t => polar(-t * TAU, pf(y) + .02, y), 36).slice(0, 36), .04, { raw: true, closed: true, up: [0, 1, 0], seg: 5 });
    },
    slit(g, c) { const z = c.m.slit; g.set(M.METAL, .5); K.mould(g, { ...z, tw: .07, td: .1, step: .1 }); },
    slitFill(g, c) { g.set(M.GLASS, .5); K.pane(g, { ...c.m.slit, w: .6, h: 1.2 }); },
    parapet(g, c) {
      const { R, H } = c, a = R * 1.0, b = R * 1.22; g.set(M.TRIM, .5); g.lathe(K.fillet([[a, H - .62], [a + .04, H - .46], [b - .12, H - .22], [b, H - .14], [b, H + .12], [b - .1, H + .2], [.02, H + .2]], .05, 3), { seg: 44, vy: true, crease: 50 });
      g.set(M.METAL, .5); g.tube(K.sample(t => polar(-t * TAU, b + .01, H - .13), 40).slice(0, 40), .045, { raw: true, closed: true, up: [0, 1, 0], seg: 5 }); K.ring(g, 24, b + .01, H + .02, q => q.ball(.055, { seg: 5 })); K.ring(g, 16, b - .16, H - .33, q => q.box(.07, .16, .12, { r: .02 }));
    },
    // open belfry: eight pointed arches around a violet light
    drum(g, c) {
      const { R, H, idx } = c, r = R * .93, C = TAU * r, n = 8, y = H + .16, h = idx % 2 ? 1.75 : 2.0; g.set(M.TRIM, .3); const ops = []; for (let i = 0; i < n; i++) ops.push({ u: (i + .5) / n * C, v: y + .12, w: C / n * .66, h: h * .8, shape: 'pointed', round: .02 });
      carve(g, { u0: 0, u1: C, v0: y, v1: y + h, w0: r - .2, w1: r, wrap: true, step: .24, vstep: .3, fine: .06, round: .03, openings: ops, map: (u, v, w) => [Math.sin(u / r) * w, v, Math.cos(u / r) * w] });
      K.ring(g, n, r, y, q => { q.set(M.METAL, .5); q.with({ p: [0, .12, -.01] }, z => K.mould(z, { shape: 'pointed', w: C / n * .68, h: h * .81, tw: .035, td: .06, step: .14 })); }, PI / n);
      K.ring(g, n, r + .03, y, q => { q.set(M.TRIM, .7); q.lathe([[.09, 0], [.09, .1], [.055, .14], [.055, h * .72], [.1, h * .78], [.1, h * .98]], { seg: 7, crease: 40 }); q.with({ p: [0, h * .98, 0] }, z => z.lathe([[.1, 0], [.1, .16], [.13, .19], [.07, .26], [.012, .72]], { seg: 6, crease: 30 })); });
      g.set(M.GLASS, .9, 1); g.lathe([[r * .72, y], [r * .72, y + h]], { seg: 24, vy: true }); g.set(M.TRIM, .4); g.lathe([[.02, y + h - .02], [r + .05, y + h - .02], [r + .05, y + h + .08], [.02, y + h + .08]], { seg: 32, crease: 30 });
    },
    roof(g, c) {
      const { R, H, idx, kk } = c, round = idx % 2, y = H + .16 + (round ? 1.75 : 2.0) + .04, r = R * (round ? .93 : .86), h = (round ? 1.42 : 1.95) * mix(.85, 1, kk), pr = round ? t => [Math.max(r * Math.cos(t * PI / 2) ** .8, .05), h * Math.sin(t * PI / 2) ** .95] : t => [Math.max(r * (1 - t ** 1.9) ** .9, .05), h * t];
      g.with({ p: [0, y, 0] }, q => {
        q.set(OPAL, .4, 1); q.lathe(K.sample(pr, 18), { seg: 40, vy: true, crease: 80, ref: 1 }); const n = round ? 10 : 8, rib = (a, da, t0, t1, w, m) => { q.set(m, .6); q.tube(K.sample(t => { const s = mix(t0, t1, t), p = pr(s); return polar(a + da * t, p[0] + .02, p[1]); }, 14), w, { raw: true, seg: 6 }); };
        for (let i = 0; i < n; i++) { const a = i / n * TAU; rib(a, 0, 0, .97, .045, M.TRIM); if (round) { q.set(M.METAL, .5); for (const s of [1, -1]) rib(a, s * TAU / n, .02, .5, .024, M.METAL); } else for (const s of [1, -1]) rib(a, s * TAU / n * .5, .0, .42, .034, M.TRIM); }
        q.set(M.TRIM, .5); const f = h - .06; q.lathe([[.2, f - .06], [.17, f + .06], [.08, f + .12], [.13, f + .2], [.05, f + .3], [.035, f + .5]], { seg: 14, crease: 50 });
        const my = f + (round ? .98 : .92); if (round) { moon(q, [0, my, 0], .54, -PI * .42, .3); q.set(M.TRIM, .8); q.lathe([[.03, f + .4], [.05, f + .62], [.02, f + .72], [.02, my + .1], [.06, my + .2], [.01, my + .62]], { seg: 8 }); jewel(q, [0, my + .32, 0], .1, .2, AMETHYST, .3); } else moon(q, [.0, my + .12, 0], .6, PI * 1.22, .3);
      });
    },
    finial: null,
    // tilted orbit with pearls, and gems that hang around it
    topDeco(g, c) {
      const { R, H, idx } = c, s = idx % 2, o = H + (s ? .75 : 1.2), rr = R * 2.25, ax = s ? [0, .06] : [0, .04];
      g.with({ p: [0, o, 0], r: [0, -PI / 4, 0] }, q => q.with({ r: [ax[1], 0, s ? .16 : .24] }, z => { z.set(M.METAL, .9); const P = r => K.sample(t => polar(-t * TAU, r, 0), 72).slice(0, 72); z.tube(P(rr), .02, { raw: true, closed: true, up: [0, 1, 0], seg: 4 }); z.with({ p: [.15, -.12, 0], r: [.05, 0, .06] }, y => y.tube(P(rr * .8), .009, { raw: true, closed: true, up: [0, 1, 0], seg: 3 })); for (const [a, b, m] of [[.5, .07, PEARL], [1.35, .13, PEARL], [2.2, .06, M.METAL], [3.3, .08, M.METAL], [4.4, .1, PEARL], [5.3, .06, M.METAL], [5.9, .05, M.METAL]]) { z.set(m, .5); z.with({ p: polar(a + s, rr, 0) }, y => y.ball(b, { seg: 10 })); } }));
      const y = H + 1; if (s) { jewel(g, face(-1.6, y + 3.35), .2, .55, AMETHYST, .2); jewel(g, face(-2.1, y + 2.45), .15, .36, AMETHYST, .6); jewel(g, face(2.0, y + 1.5), .12, .34, CLEAR, .4); g.set(PEARL, .9); g.with({ p: face(-2.95, y + 3.4) }, q => q.ball(.26, { seg: 16 })); g.set(PEARL, .1); g.with({ p: face(-2.05, y - .3) }, q => q.ball(.2, { seg: 14 })); moon(g, face(2.0, y - 1.35), .32, PI * -.28, .26); moon(g, face(-2.2, y - 1.6), .22, PI * 1.1, .26); g.set(M.METAL, .5); }
      else { jewel(g, face(1.95, y + 2.1), .16, .42, CLEAR, .1); jewel(g, face(-2.15, y + .95), .14, .34, AMETHYST, .5); jewel(g, face(-2.3, y - .55), .14, .36, CLEAR, .7); g.set(PEARL, .7); g.with({ p: face(1.85, y - .25) }, q => q.ball(.23, { seg: 14 })); moon(g, face(-2.15, y - 2.0), .32, PI * 1.1, .26); }
    },
    terrace(g, c, y1) { const { land } = c, k = Object.assign(Object.create(c.k), { cliffOpt: { ...c.k.cliffOpt, w: [1.2, 2.5] }, boulderOpt: c.k.boulderOpt && { ...c.k.boulderOpt, density: .3 } }); K.turf(g, land, { ...k.turfOpt, step: .55, rim: .4 }); K.skirt(g, land, y1); for (const loop of land.rim(0, .5)) { g.set(M.ROCK, .5); k.cliff(g, { ...c, k }, loop, y1); } },
    // buildings: crystal shingles under a gilt ridge, crystal pinnacles
    roofMat: M.G, bargeMat: M.TRIM, tileH: .40, tileW: .46, tileOpt: { shape: 'point', thick: .05, lift: .06, jit: .05, nu: 4 },
    ridge(g, c, o) { const at = x => [x, o.y + o.sag(x, 1) + .06, 0], n = Math.max(2, Math.round(o.L / .42)); g.set(M.TRIM, .6); g.tube(K.sample(t => at((t - .5) * o.L), 12), .1, { raw: true, seg: 8 }); g.set(M.METAL, .6); g.tube(K.sample(t => { const p = at((t - .5) * o.L); return [p[0], p[1] + .1, 0]; }, 12), .035, { raw: true, seg: 6 }); if (o.small) return; for (let i = 1; i < n; i++) { const p = at((i / n - .5) * o.L); g.set(M.TRIM, .7); g.with({ p: [p[0], p[1] + .1, 0] }, q => q.lathe([[.05, 0], [.065, .06], [.03, .12], [.045, .17], [.008, i % 2 ? .42 : .3]], { seg: 6, crease: 40 })); }
      for (const s of [-1, 1]) { const p = at(s * (o.L / 2 - .1)); g.set(M.TRIM, .6); g.with({ p }, q => q.lathe([[.13, -.05], [.11, .18], [.15, .24], [.07, .34], [.03, .6]], { seg: 10, crease: 40 })); if (c.kind === 'chapel') moon(g, [p[0], p[1] + .92, 0], .3, -PI * .42, .3); else jewel(g, [p[0], p[1] + .78, 0], .1, .22, AMETHYST, .3); } },
    pinnacle(g, c, p, s) { const h = s * 1.15; g.with({ p }, q => { q.set(M.TRIM, .6); q.with({ p: [0, h / 2, 0] }, b => b.box(s * .86, h, s * .86, { r: .04 })); K.slab(q, s * 1.12, .1, s * 1.12, [0, h, 0], {}); q.set(OPAL, .4); for (let i = 0; i < 4; i++) q.with({ r: [0, i * PI / 2, 0], }, z => z.with({ p: [0, h * .16, s * .435] }, y => { y.set(OPAL, K.hash(i, 3)); K.pane(y, { shape: 'pointed', w: s * .42, h: h * .66 }); y.set(M.METAL, .5); K.mould(y, { shape: 'pointed', w: s * .42, h: h * .66, tw: .03, td: .04, step: .12 }); })); spike(q, h + .05, s * .52, s * 2.5); }); },
    spireRoof(g, c, y, r, kk) { g.set(M.TRIM, .5); g.lathe(K.fillet([[.02, y - .02], [r * 1.0, y - .02], [r * 1.12, y + .06], [r * 1.12, y + .16], [.02, y + .2]], .03, 2), { seg: 24, crease: 50 }); K.ring(g, 8, r * .98, y + .14, q => { q.set(M.TRIM, .6); q.lathe([[.07, 0], [.05, .2], [.08, .26], [.01, .62]], { seg: 6, crease: 30 }); }); const hh = r * 1.75, pr = t => [Math.max(r * .9 * (1 - t ** 1.9) ** .9, .04), hh * t]; g.with({ p: [0, y + .16, 0] }, q => { q.set(OPAL, .4, 1); q.lathe(K.sample(pr, 14), { seg: 28, vy: true, crease: 80 }); for (let i = 0; i < 8; i++) { q.set(i % 2 ? M.METAL : M.TRIM, .6); q.tube(K.sample(t => { const a = pr(t * .97); return polar(i / 8 * TAU, a[0] + .012, a[1]); }, 12), .03, { raw: true, seg: 5 }); } q.set(M.TRIM, .5); q.lathe([[.1, hh - .08], [.1, hh + .04], [.03, hh + .12], [.02, hh + .34]], { seg: 8 }); if (kk > .5) moon(q, [0, hh + .62, 0], .3, PI * 1.22, .3); }); },
    merlonMat: M.TRIM, wallMerlonH: .24, merlonGap: .56, gateMerlons: 4,
    merlon(g, w, h, d, c, i) { g.with({ p: [0, h / 2 - .03, 0] }, q => q.box(w * 1.0, h + .05, d, { r: .03, seed: i })); },
    gateTrim(g, c) { const z = c.m.gate; g.set(M.TRIM, .6); K.mould(g, { ...z, tw: .2, td: .24 }); g.set(M.METAL, .5); K.mould(g, { ...z, w: z.w + .42, h: z.h + .28, tw: .06, td: .17 }); g.set(M.TRIM, .5); K.mould(g, { ...z, w: z.w + .6, h: z.h + .42, tw: .1, td: .12 }); g.set(M.TRIM, .7); for (const x of [-1, 1]) g.with({ p: [x * (z.w / 2 + .1), 0, .14] }, q => q.lathe([[.13, 0], [.13, .14], [.07, .22], [.07, 1.5], [.12, 1.58], [.12, 1.7]], { seg: 9, crease: 40 })); },
    winTrim(g, c) { const z = c.m.win; g.set(M.TRIM, .6); K.mould(g, { ...z, tw: .13, td: .13 }); g.set(M.METAL, .5); K.mould(g, { ...z, w: z.w + .28, h: z.h + .2, tw: .035, td: .07 }); K.slab(g, z.w + .34, .09, .2, [0, -.05, .04]); },
    gateDeco(g, c, o) { const { m } = c, T = m.gateT / 2, H = m.gateH; for (const s of [1, -1]) g.with({ p: [o.u, 0, 0], r: [0, s < 0 ? PI : 0, 0] }, q => { q.set(OPAL, .8); q.with({ p: [0, H - .98, T + .04] }, z => { z.set(M.METAL, .5); z.with({ r: [0, 0, PI / 4] }, y => y.box(.3, .3, .07, { r: .02 })); }); jewel(q, [0, H - .98, T + .08], .13, .2, OPAL, .5); for (const x of [-1, 1]) bracket(q, [x * (m.gateW / 2 - .12), H - .1, T], .34); }); },
    wallDeco(g, c) {
      const { h, t, runs: rn, ops, m } = c; for (const s of [1, -1]) g.with({ r: [0, s < 0 ? PI : 0, 0] }, q => {
        for (const [a, b] of rn) { const L = b - a, x = s * (a + b) / 2; q.set(M.METAL, .5); K.slab(q, L, .05, .06, [x, h - .42, t / 2 + .015], { r: .02 }); const n = Math.max(1, Math.round(L / 2.6)); for (let i = 0; i <= n; i++) bracket(q, [x - L / 2 + .3 + (L - .6) * i / n, h - .05, t / 2], .27); }
        for (const o of ops) if (o.kind === 'gate') for (const x of [-1, 1]) q.with({ p: [s * o.u + x * (m.gateW / 2 + .22), 2.0, t / 2 + .06] }, z => { z.set(M.METAL, .5); z.extrude([[-.2, 0], [.2, 0], [0, -.72]], .03, { bevel: .01, bs: 1 }); z.with({ p: [0, .02, .02] }, y => y.tube([[-.24, 0, 0], [.24, 0, 0]], .025, { seg: 5, sub: 1 })); z.set(BANNER, .5); z.with({ p: [0, -.035, .025] }, y => y.extrude([[-.145, 0], [.145, 0], [0, -.52]], .02, { bevel: .005, bs: 1 })); });
      });
    },
    // bridge
    pierW: .5, archTop: -.45, spring: -1.35, voussoirs: false, landing: null, railH: .46,
    pier(g, c, z) { const { w, y1 } = c; for (const s of [1, -1]) { g.set(M.TRIM, .6); g.with({ p: [s * (w * .43 + .06), 0, z] }, q => q.lathe([[.3, y1], [.28, -2.1], [.2, -1.95], [.17, -.3], [.22, -.2], [.22, 0]], { seg: 8, crease: 30 })); } },
    deck(g, c) { const { L, w } = c; g.set(M.PATH, .5); g.with({ p: [0, -.02, L / 2 - .9] }, q => q.box(w * .97, .15, L + 2.7, { r: .04, div: [0, 0, Math.ceil(L / .6)], loc: [0, 0, L / 2] })); },
    rails(g, c) {
      const { L, w } = c, n = Math.max(2, Math.round(L / 2.4)), h = .46; for (const s of [1, -1]) { const x = s * (w / 2 - .06); g.set(M.TRIM, .6); for (const [y, t] of [[-.02, .11], [h, .09]]) g.with({ p: [x, y, L / 2] }, q => q.box(t + .03, t, L, { r: .035, div: [0, 0, Math.ceil(L / .7)] }));
        g.set(M.METAL, .5); g.with({ p: [x + s * .06, -.12, L / 2] }, q => q.box(.04, .04, L, { r: .015, div: [0, 0, 6] })); const m = Math.round(L / .3); for (const k of [0, 1]) { g.set(M.TRIM, .5); const P = []; for (let i = 0; i <= m; i++) P.push([x + (k - .5) * .02, (i + k) % 2 ? .03 : h - .04, i / m * L]); g.tube(P, .022, { raw: true, seg: 4 }); }
        for (let i = 0; i <= n; i++) { const e = i === 0 || i === n; g.set(M.TRIM, .7); g.with({ p: [x, -.1, mix(.05, L - .02, i / n)], s: e ? 1.25 : 1 }, q => { q.lathe([[.15, 0], [.15, .1], [.1, .16], [.09, .56], [.14, .62], [.14, .7], [.08, .76], [.09, .86], [.012, 1.22]], { seg: 6, crease: 30 }); q.set(M.METAL, .5); q.with({ p: [0, .66, 0] }, z => z.lathe([[.15, -.03], [.165, 0], [.15, .03]], { seg: 6, crease: 60 })); }); } }
    },
    bridgeDeco(g, c) { c.eachArch((zc, r, sy, hh) => { for (const s of [1, -1]) { g.set(M.METAL, .5); g.tube(K.sample(t => { const a = PI * t; return [s * (c.w * .43 + .03), sy + Math.sin(a) * (hh + .1), zc + Math.cos(a) * (r + .08)]; }, 20), .032, { raw: true, seg: 5 }); g.set(M.TRIM, .7); g.tube(K.sample(t => { const a = PI * t; return [s * (c.w * .43 + .03), sy + Math.sin(a) * (hh + .19), zc + Math.cos(a) * (r + .18)]; }, 20), .05, { raw: true, seg: 5 }); } }); },
    // island: dark crystal, ivory kerb, amethyst
    turfOpt: { droop: .14, out: .04, drip: 0 }, cliffOpt: { w: [.7, 1.7], flare: .3, bevel: .045, round: .3, drop: .1, split: .9, jit: .05, jz: .32 }, boulderOpt: { density: .45, s: [.22, .5], out: .5 },
    dress(g, c) {
      const { land } = c, ring = (o, r, mat, y, flat, keep = () => true) => { for (const loop of land.rim(o, .36)) for (const { P, closed } of runs(loop, p => !c.onPath(p.x, p.z, .05) && land.foot(p.x, p.z) > r && keep(p))) { g.set(mat, .5); const Q = P.map(p => [p.x, land.top(p.x, p.z) + y, p.z]); if (closed) Q.pop(); g.tube(Q, r, { raw: true, seg: 7, fy: flat, up: [0, 1, 0], closed: !!closed }); } };
      ring(-.08, .075, M.TRIM, .05, 1); ring(-.2, .028, M.METAL, .06, 1); ring(-.95, .035, M.TRIM, .03, .6, p => K.noise2(p.x * .5 + 9, p.z * .5) > .42);
      const cluster = (x, y, z, s, n, R, lean) => { for (let i = 0; i < n; i++) { const a = R() * TAU, k = i / n, h = s * R.range(.6, 1.15) * (1 - k * .5); g.set(AMETHYST, R(), 1 - k); g.with({ p: [x + Math.sin(a) * s * .3 * k, y - .06, z + Math.cos(a) * s * .3 * k], r: [Math.cos(a) * (.12 + k * .6) + lean[0], 0, -Math.sin(a) * (.12 + k * .6) + lean[1]] }, q => crystal(q, h * R.range(.10, .155), h, R() * 3)); } };
      K.scatter(land, 1.05, 4, (x, z, d, f, R) => { if (d > -.32 || f < .22 || c.onPath(x, z, .3)) return; const rim = d > -1.0, near = f < .8; if (R() > (rim ? .4 : near ? .5 : .1)) return; cluster(x, land.top(x, z), z, R.range(.7, 1.35) * (rim ? 1 : .8), 5 + Math.floor(R() * 4), R, [0, 0]); });
      for (const loop of land.rim(.2, .3)) { const R = rng(17), n = Math.round(loop.len / 2.1); for (let i = 0; i < n; i++) { const p = loop[Math.floor((i + R()) / n * loop.length) % loop.length]; cluster(p.x + p.nx * .12, R.range(-1.7, -.7), p.z + p.nz * .12, R.range(.3, .55), 4, R, [p.nz * .9, -p.nx * .9]); } }
      K.scatter(land, .62, 8, (x, z, d, f, R) => { if (d > -.2 || f < .1) return; if (R() < .42) { g.set(M.GLOW, R()); g.with({ p: [x, land.top(x, z) + .08 + R() ** 3 * 1.2, z] }, q => q.ball(R.range(.026, .062), { seg: 6 })); } });
    },
  },
  glsl: {
    lib: LIB + SKYLIB + `
float lo(vec2 p){return textureLod(tNoise,p*.0625,2.4).r;}
vec3 pastel(float t){return .70+.30*cos(TAU*(t+vec3(.02,.36,.62)));}
/// nearest lattice domain: xyz = id, w = distance
vec4 dom(vec3 x){vec3 i=floor(x-.5),f=x-i;float b=9.;vec3 id=vec3(0);for(int k=0;k<8;k++){vec3 g=vec3(k&1,(k>>1)&1,k>>2);vec3 h=vec3(hash13(i+g+200.),hash13(i+g+317.),hash13(i+g+441.));vec3 r=g+.5+(h-.5)*.9-f;float d=dot(r,r);if(d<b){b=d;id=h;}}return vec4(id,sqrt(b));}
/// play of colour at a body position q. returns rgb, a = how strongly the patch flashes
vec4 opal(vec3 q,vec3 V){q+=(lo(q.xy*2.+q.z)-.5)*.9;vec3 i=floor(q-.5),f=q-i,H=normalize(V+uSun);vec4 s=vec4(0);float t=1e-4;for(int k=0;k<8;k++){vec3 g=vec3(k&1,(k>>1)&1,k>>2);vec3 h=vec3(hash13(i+g+200.),hash13(i+g+317.),hash13(i+g+441.));vec3 r=g+.5+(h-.5)*.9-f;float w=exp(-dot(r,r)*11.);float a=abs(dot(normalize(h-.5+1e-3),H));s+=w*vec4(pastel(h.x*.7+a*.45+.35),smoothstep(.25,.95,a));t+=w;}return s/t;}
/// one star layer. q in screen-true units
float stars(vec2 q,float cell,float r,float keep){vec2 i=floor(q/cell);vec2 h=hash22(i+77.),o=(h*.7+.15)*cell;float b=hash12(i+13.);if(b>keep)return 0.;float d=length(q-i*cell-o);float s=r*(.5+1.2*hash12(i+31.));return smoothstep(s*1.5,0.,d)*(.55+.45*sin(uTime*(1.+h.x*2.)+h.y*40.))*(.4+.6*h.x);}
float flare(vec2 q,float cell,float keep){vec2 i=floor(q/cell);vec2 h=hash22(i+7.),o=(h*.6+.2)*cell;if(hash12(i+3.)>keep)return 0.;vec2 d=abs(q-i*cell-o);float g=exp(-dot(d,d)*90.);return g*.9+.5*exp(-d.x*60.)*exp(-d.y*6.5)+.5*exp(-d.y*60.)*exp(-d.x*6.5);}
/// deep space painted on the sea floor. q.x runs across the view, q.y towards the viewer (already foreshortened)
vec3 space(vec2 q){float a=lo(q*.42+3.)*.7+lo(q*1.1+8.)*.3,b=lo(q*1.05+a*2.5+20.)*.62+lo(q*2.9+a*2.)*.26+nz2(q*3.1)*.12;vec3 c=mix(${C('#080a18')},${C('#17254a')},smoothstep(.36,.84,a)*.42);
 vec2 h=(q-vec2(-11.,-1.6))*vec2(.12,.34);float left=exp(-dot(h,h));c+=${C('#4d6fae')}*left*(.42+.66*smoothstep(.28,.82,b))*.80;
 float low=smoothstep(1.,10.,q.y+q.x*.45);c=mix(c,${C('#46366f')},low*(.25+.7*smoothstep(.35,.7,a)));
 // milky ribbons of magenta dust with bright cores
 vec2 u=rot(-.95)*(q-vec2(2.4,6.4)),v=rot(.5)*(q-vec2(11.6,-6.4));float r=exp(-sq(u.y*.62+(a-.5)*2.6))*exp(-sq(u.x*.2));r=max(r,exp(-sq(v.y*.75+(a-.5)*2.))*exp(-sq(v.x*.2))*.8);
 float n=smoothstep(.38,.82,b);c+=${C('#2b5da6')}*r*.75*smoothstep(.3,.65,a);c+=${C('#a94a9c')}*r*n*.92;c+=${C('#ffb4b4')}*r*r*n*n*n*.75;
 return c;}
vec3 starfield(vec2 q,float px){float s=stars(q,.62,.008+px*.55,.24)*.75+stars(q+31.,2.6,.026+px*.6,.44)*1.4+stars(q+77.,.36,.002+px*.5,.16)*.45;return vec3(.86,.9,1.)*s+vec3(.7,.86,1.)*flare(q*1.25,8.5,.42)*1.25;}`,
    sky: `
/// wrapped star layer: c cells a turn. r: size in units
float wst(vec2 q,float c,float r,float keep,float sd){float w=96./c;vec2 i=floor(q/w),k=vec2(mod(i.x,c),i.y)+sd;vec2 h=hash22(k),d=q-(i+h*.7+.15)*w;if(hash12(k+13.)>keep)return 0.;float s=r*(.5+1.3*h.x*h.x);return smoothstep(s*1.6,0.,length(d))*(.35+.65*h.y)*(.72+.28*sin(uTime*(1.+h.x*2.)+h.y*40.));}
float wfl(vec2 q,float c,float keep,float sd){float w=96./c;vec2 i=floor(q/w),k=vec2(mod(i.x,c),i.y)+sd;vec2 h=hash22(k),d=abs(q-(i+h*.6+.2)*w);if(hash12(k+3.)>keep)return 0.;float a=.6+.4*sin(uTime*1.3+h.x*30.);return (exp(-dot(d,d)*160.)*1.3+.6*exp(-d.x*70.)*exp(-d.y*7.)+.6*exp(-d.y*70.)*exp(-d.x*7.))*a;}
/// a wheel of light trails round c, seen at a slant. a: tilt, k: squash. rgb, a = cover
vec3 wheel(vec2 q,vec2 c,float per,float a,float k,float R,vec3 co,vec3 ci){vec2 d=rot(a)*vec2(rx(q.x,c.x,per),q.y-c.y);d.y*=k;float r=length(d);if(r>R*1.75)return vec3(0);float an=atan(d.y,d.x)/TAU;float sp=an+uTime*.004;
 float t1=textureLod(tNoise,vec2(sp+r*.10,r*1.05/R*2.),0.).r,t2=textureLod(tNoise,vec2(sp*2.+r*.16,r*3.1/R*2.+.3),0.).g;
 float x=(r-R)/R,band=exp(-sq(x/(x<0.?.13:.24))),arc=.16+.84*smoothstep(-.8,.75,sin((an-.12)*TAU)+.35*sin(an*TAU*2.+1.));float f=band*smoothstep(.36,.80,t1*.6+t2*.4+band*.20)*arc;
 float core=exp(-sq((x+.02+.02*sin(an*TAU*2.))/.040))*arc,c2=exp(-sq((x-.11-.03*sin(an*TAU+1.))/.022))*arc*.6;
 float thin=0.;for(int i=0;i<4;i++){float fi=float(i),rr=.24+.10*fi;thin+=smoothstep(.012,.0,abs(x-rr+.03*sin(an*TAU+fi*2.)))*smoothstep(.35,.9,sin((an+fi*.31)*TAU))*.5;}
 return mix(ci,co,sat(x*5.+.55))*f*.95+mix(ci,vec3(1.,.90,.76),.8)*(core*.80*(.45+.75*t2)+c2*.7)+co*thin+co*band*.14*arc;}
/// clouds, dust and star wheels above the horizon. hi: 1 for the steep views, where the horizon stays dark
vec3 heaven(vec2 q,float px,float hi){float x=q.x,y=q.y;vec2 z=vec2(x+uTime*.02,y);
 float a=nw(z,vec2(2.,2.),1.5)*.6+nw2(z,vec2(5.,5.),1.)*.4,b=nw(z+vec2(a*4.,-a*3.),vec2(6.,6.),1.)*.55+nw2(z+vec2(-a*3.,a*2.),vec2(15.,15.),0.)*.30+nw(z,vec2(37.,37.),0.)*.15;
 vec3 c=mix(${C('#33376f')},${C('#141a3e')},smoothstep(1.,6.5,y));c=mix(c,${C('#0a0c20')},smoothstep(5.,13.,y));c+=${C('#24407c')}*smoothstep(.42,.75,a)*.55*smoothstep(15.,5.,y);
 // two rivers of rose dust, leaning opposite ways
 float r1=rx(x,15.,48.)-(y-8.)*.75+(a-.5)*5.,r2=rx(x,33.,48.)+(y-6.)*1.1+(a-.5)*5.;float r=max(exp(-sq(r1*.42))*smoothstep(1.5,6.,y),exp(-sq(r2*.40))*.9*smoothstep(1.,4.,y));float n=smoothstep(.38,.76,b);
 c+=${C('#4a3aa0')}*r*.60;c+=${C('#a8408f')}*r*n*.80;c+=${C('#ff9f98')}*r*r*n*n*n*.95;c*=1.-.45*r*smoothstep(.52,.36,b);
 // a warm veil on one side of the sky
 float vl=exp(-sq(rx(x,-3.,96.)*.13))*smoothstep(1.,9.,y);c+=${C('#b9a58c')}*vl*.42*(.6+.8*a);
 float dim=smoothstep(.4,3.,y);vec3 st=vec3(.88,.92,1.)*(wst(q,160.,.024+px*.5,.32,7.)*.8+wst(q,64.,.045+px*.5,.5,31.)*1.5+wst(q,288.,.012+px*.5,.28,77.)*.45)+vec3(.75,.88,1.)*wfl(q,16.,.55,5.);
 st+=${C('#ffd9a0')}*wst(q,40.,.035+px*.5,.3,99.);c+=st*dim;
 c+=wheel(q,vec2(5.9,4.9),48.,.24,1.36,3.9,${C('#8a5cf0')},${C('#e9b8ff')});c+=wheel(q,vec2(19.6,5.0),48.,-.26,1.36,4.2,${C('#5a8cf0')},${C('#ffd2b4')});
 // shooting star
 {vec2 d=rot(.55)*vec2(rx(x,17.,48.),y-11.6);c+=vec3(.8,.9,1.)*exp(-abs(d.y)*60.)*smoothstep(0.,1.3,d.x)*step(d.x,1.35)*.9;}
 // gilt crescents
 for(int i=0;i<2;i++){float R=i==0?.98:.42;vec2 d=vec2(rx(x,i==0?1.9:23.6,i==0?96.:48.),y-(i==0?8.6:5.0));if(i==1)d.x=-d.x;d=rot(.35)*d;float o=length(d)-R,in_=length(d-vec2(.42,.12)*R)-R*.86;float m=smoothstep(px,-px,max(o,-in_));float sh=.5+.5*dot(normalize(d),normalize(vec2(-.6,.8)));vec3 g=mix(${C('#8a5a24')},${C('#ffe0a0')},sh*sh*(.75+.5*nw(q,vec2(60.,60.),0.)));c=mix(c,g,m);c+=${C('#ffc878')}*exp(-max(o,0.)*2.2/R)*.16;}
 c=mix(c,mix(${C('#0a0e24')},c,.35),hi*smoothstep(7.,1.,y));vec3 c0=c;
 // cloud banks, lit along their crowns, thinning into the haze
 vec3 mist=mix(${C('#857db8')},${C('#0b0f28')},hi);float lit=mix(1.,.12,hi);
 for(int i=0;i<3;i++){float f=float(i),n1=sin(x*TAU*3./96.+f*2.1)*.5+sin(x*TAU*5./96.+f*4.)*.5;float h=2.0-f*.65+n1*(1.1-.2*f)+1.0*cum(x+uTime*(.05+.03*f),40.+f*14.,20.+f)+.38*cum(x+uTime*(.05+.03*f),120.+f*30.,30.+f)+(a-.5)*1.6+(b-.5)*.28;float e=h-y;float k=smoothstep(-.06,.42,e);vec3 cc=mix(${C('#d6c8f0')},${C('#6a64ac')},smoothstep(.0,1.3,e+(b-.5)*1.2));cc=mix(cc,${C('#ffd8d0')},exp(-e*e*9.)*.40*smoothstep(-.4,.8,n1));c=mix(c,mix(cc*lit*(.62+.12*f),mist,smoothstep(.8,3.0,e)),k*(.62+.14*f));}
 c=mix(c,mist,smoothstep(1.0,.0,y));return mix(c,c0,hi);}
vec3 sky(vec3 rd,vec2 uv){if(uPassKind==1)return ${C('#12163a')};if(uv.x<-.5){vec3 c=mix(${C('#3a3266')},${C('#7f8bd0')},smoothstep(-.6,.8,rd.y));vec3 q=normalize(vec3(-.66,.6,-.2));c+=vec3(1.,.9,.78)*smoothstep(.72,.95,dot(rd,q))*3.2;c+=vec3(.5,.8,1.)*smoothstep(.8,.97,dot(rd,normalize(vec3(.6,.4,.6))))*1.6;c+=vec3(.9,.5,.9)*smoothstep(.85,.98,dot(rd,normalize(vec3(-.2,.15,.95))))*1.2;return c;}
 float hi=smoothstep(.32,.52,-rd.y),px=uView.z/uRes.y;
 // looking down, the backdrop is the same starry water carried on past its edge
 vec3 c=vec3(0);if(hi>0.){vec2 z=across((uCam+rd*((-2.3-uCam.y)/min(rd.y,-.2))).xz);vec2 u=vec2(z.x,z.y*.58);c=space(u)+starfield(u,px);}return hi<1.?mix(heaven(skyQ(uv),px,hi),c,hi):c;}`,
    surface: `
void surface(P p,inout S s){vec3 w=p.w;s.rough=.4;s.coat=.5;s.sss=.5;s.spec=vec3(.04);vec3 q=vec3(p.l.xy,p.w.x+p.w.z);
 if(p.m==M_WALL||p.m==M_TRIM||p.m==M_B){
  float n=nz3(w*.9,p.gn),v=smoothstep(.035,.0,abs(nz3(w*.55+4.,p.gn)-.5));s.alb=mix(${C('#f5eadd')},${C('#ead9d0')},smoothstep(.4,.7,n));s.alb=mix(s.alb,${C('#cdb2a8')},v*.25*step(float(p.m),.5));
  if(p.m!=M_TRIM){vec4 o=opal(vec3(tri2(w,p.gn)*1.1,p.tint*7.),p.V);float k=(p.m==M_B?.34:.20)*(.35+.65*o.a);s.alb=mix(s.alb,o.rgb,k);s.emi=o.rgb*o.a*(p.m==M_B?.10:.045);}
  if(p.m==M_WALL&&p.l.z>1.2){float y=p.l.y;vec4 o=opal(vec3(p.l.x*1.5+y*.8,y*1.3-p.l.x*.5,3.),p.V);float k=smoothstep(2.72,2.6,y);vec3 g=mix(o.rgb,${C('#3fa2e6')},.55);g=mix(g,${C('#4a5ad8')},.45*smoothstep(.45,.7,nz(p.l.xy*.8)));s.alb=mix(s.alb,g*.8,k);s.emi=mix(s.emi,g*(.10+.42*o.a*o.a),k);s.rough=mix(s.rough,.12,k);s.coat=mix(s.coat,1.,k);}
  if(p.m==M_WALL){float in_=smoothstep(.1,.3,p.aux);s.emi+=${C('#ffd9a0')}*in_*.16;}
  if(p.m==M_B){s.coat=1.;s.rough=.22;s.emi+=.05*vec3(1.,.95,1.);}}
 else if(p.m==M_A){vec4 o=opal(vec3(p.l.xy*(p.aux>.5?vec2(1.6,1.9):vec2(2.1)),p.tint*9.),p.V);vec3 g=mix(o.rgb,p.aux>.5?${C('#b9d4f4')}:${C('#6f9ff2')},p.aux>.5?.55:.42);s.alb=g*.72;s.emi=g*(.08+(p.aux>.5?.22:.5)*o.a*o.a);s.rough=.1;s.coat=1.;}
 else if(p.m==M_G){vec4 o=opal(vec3(p.w.x*1.3+p.w.z*.4,p.w.y*1.5,p.w.z*1.1-p.w.x*.3),p.V);if(p.aux>.5){s.alb=${C('#b9b0dc')}*.6;}else{float u=p.l.x,e=1.-abs(u);float tip=p.l.y*1.45-abs(u)*.5;vec3 g=mix(o.rgb,mix(${C('#8fb6f2')},${C('#d9c6f6')},p.tint),.55);g*=u>0.?.74:1.;g=mix(g,${C('#fbf1ff')},smoothstep(.09+p.px*2.,.0,abs(u))*.7);s.alb=g*g*.62;s.emi=g*(.05+.30*o.a*o.a);float rm=smoothstep(.10+p.px*3.,.03,tip);s.alb=mix(s.alb,${C('#eab765')},rm*.8);s.metal=rm*.6;s.n=normalize(s.n+vec3(.22*u));}s.rough=.12;s.coat=1.;}
 else if(p.m==M_PATH){vec4 o=opal(vec3(p.l.xz*vec2(1.2,1.),2.),p.V);float n=nz(p.l.xz*1.3);s.alb=mix(${C('#d9cfda')},o.rgb*.92,.34+.4*o.a)*.62;s.emi=o.rgb*o.a*.04;s.rough=.16;s.coat=1.;
  // gilt inlay: two slow curves that braid along the deck
  float a=.62*sin(p.l.z*.62+.4),b=-.5*sin(p.l.z*.62+1.3);float e=min(abs(p.l.x-a),abs(p.l.x-b)*1.2);float g=smoothstep(.045+p.px*.4,.02,e)*step(.5,p.gn.y);float f=step(0.,(p.l.x-a)*(b-p.l.x))*step(.5,p.gn.y)*smoothstep(.2,.5,abs(a-b));s.alb=mix(s.alb,mix(${C('#f0c68c')},o.rgb,.45),f*.6);s.metal=g*.8;s.alb=mix(s.alb,${C('#e2ae5c')},g);}
 else if(p.m==M_METAL){s.alb=${C('#eab765')};s.metal=.9;s.rough=.24;s.coat=0.;s.sss=0.;s.emi=${C('#ffb45a')}*.05+p.tint*p.tint*${C('#ffc070')}*.10;}
 else if(p.m==M_C){float fr=pow(1.-sat(dot(p.gn,p.V)),2.);float fc=.5+.5*sin(dot(p.gn,vec3(5.1,3.3,-6.7))+p.tint*5.);vec3 c=mix(${C('#3f1582')},${C('#b678ee')},fc);c=mix(c,${C('#f0cdfb')},smoothstep(.72,1.,fc)*.6+.35*fr);s.alb=c;s.emi=c*(.12+.3*fr+.22*fc*fc);s.rough=.07;s.coat=1.;s.sss=.3;}
 else if(p.m==M_D){vec3 c=p.tint<.3?${C('#a774e8')}:${C('#dcd6f2')};float f=1.-sat(dot(p.gn,p.V));s.alb=mix(c,pastel(f*1.6+p.tint),.45);s.emi=s.alb*.16;s.rough=.08;s.coat=1.;}
 else if(p.m==M_E){s.alb=${C('#d8e6ff')};s.emi=${C('#bcd2ff')}*(.22+.4*pow(1.-sat(dot(p.gn,p.V)),1.5));s.rough=.05;s.coat=1.;}
 else if(p.m==M_F){float y=-p.l.y;s.alb=mix(${C('#b52a86')},${C('#5b2cae')},sat(y*2.));s.emi=s.alb*.3;s.rough=.6;s.coat=0.;}
 else if(p.m==M_GLASS){if(p.aux>.5){float n=8.;float a=fract(p.l.x*n/TAU*1.0)-.5;float y=p.l.y-floor(p.l.y);vec2 u=vec2(a*.75,fract(p.l.y*.55)-.35);float r=length(u);float g=.5+.5*cos(r*46.);vec3 c=mix(${C('#3b2fb0')},${C('#a58cff')},g*smoothstep(.5,.1,r));s.alb=c*.4;s.emi=c*(.9+.5*smoothstep(.35,.0,r));}else{s.alb=${C('#4c3cae')}*.5;s.emi=${C('#7a68f0')}*.55;}s.coat=.4;s.rough=.2;}
 else if(p.m==M_GLOW){s.alb=vec3(1.,.8,.5);s.emi=${C('#ffb45c')}*4.6;}
 else if(p.m==M_ROCK||p.m==M_GROUND){bool g=p.m==M_GROUND;float n=nz3(w*.8,p.gn),f=nz3(w*3.1+5.,p.gn);vec3 c=mix(${C('#191825')},${C('#46445c')},smoothstep(.35,.75,n*.8+f*.2));if(g){c=mix(${C('#2c2a38')},${C('#625b6c')},smoothstep(.38,.72,fb(w.xz*1.1)));c=mix(c,${C('#4d4c42')},.4*smoothstep(.5,.7,nz(w.xz*.7)));s.h=f*.03;}
  s.rough=g?.7:.3;s.coat=g?0.:.7;s.sss=0.;
  if(!g){float t=sat(-w.y/2.3);float y=w.y+1.25+(lo(w.xz*.9)-.5)*1.6;float v=smoothstep(.16,.02,abs(y))*smoothstep(.35,.62,nz3(w*vec3(1.2,.8,1.2)+9.,p.gn));float se=smoothstep(.022,.0,abs(nz3(w*vec3(.5,1.,.5)+3.,p.gn)-.5))*smoothstep(.45,.65,nz3(w*.5+19.,p.gn));s.emi=${C('#8a3df0')}*(v*.62+se*.45)+${C('#ff9af0')}*v*v*.12;c=mix(c,${C('#a79fbc')},smoothstep(.58,1.05,t+(n-.5)*.5)*.85);vec4 o=opal(w*1.4,p.V);s.emi+=o.rgb*o.a*o.a*smoothstep(.58,.72,nz3(w*.9+30.,p.gn))*.25;}
  s.alb=c;}
 else if(p.m==M_WOOD){float g=nz(p.l.xy*vec2(9.,1.2));s.alb=mix(${C('#3a2a72')},${C('#6a52b8')},g);s.emi=s.alb*.12;s.rough=.3;}
 else if(p.m==M_ROOF){s.alb=${C('#cfc4ea')};s.rough=.2;s.coat=1.;}
 else if(p.m==M_WATER){vec2 z=across(w.xz);vec2 e=vec2(lo(w.xz*1.1+uTime*.05),lo(w.zx*1.1-uTime*.05+9.))-.5;vec2 u=vec2(z.x,z.y*.58)+e*.10;vec2 sh=shore(w.xz);float d=sh.y;vec3 c=space(u);c+=starfield(u,p.px)*smoothstep(.2,.9,sh.x);
  // towards the horizon the sea turns into a mirror of the sky
  float hz=toHz(),hi=smoothstep(.32,.52,abs(p.V.y)),mr=smoothstep(9.,.0,hz)*(1.-hi);if(mr>.001){vec2 sq_=skyQ(gl_FragCoord.xy/uRes);float rp=(lo(vec2(sq_.x*1.3,hz*9.))-.5)*min(hz,1.);c=mix(c,heaven(vec2(sq_.x+rp*.5,max(hz*1.15+rp*.7,0.)),uView.z/uRes.y,hi)*mix(.62,1.,smoothstep(2.2,.0,hz)),mr*mr*(3.-2.*mr));}
  vec3 m=mirror(vec2(e.x*.018+.0016*sin(z.y*8.+e.y*6.),e.y*.014));float ml=smoothstep(.22,.5,luma(m));c=mix(c,m*vec3(.62,.55,.6),ml*.5*(.5+.5*smoothstep(.3,.7,nz(vec2(z.x*.5,z.y*5.)))));
  // glowing ripples hugging the shore, broken into long arcs
  float ph=lo(w.xz*.5+5.);float k=0.;for(int i=0;i<5;i++){float f=float(i);float r=.24+f*.23+.04*f*f+.085*sin(w.x*.62+f*1.9)+.07*sin(w.z*.8-f*1.3+w.x*.2);float a=smoothstep(.42,.60,lo(w.xz*.45+f*13.+uTime*.02));float q=abs(d-r);k+=(smoothstep(.016+p.px*.6,.0,q)+.16*exp(-q*q*220.))*a*(1.-f*.14);}
  float g=exp(-sh.x*2.6);vec3 rc=mix(${C('#a9dcff')},${C('#cdb4ff')},smoothstep(.4,.6,nz(w.xz*.3+2.)));c+=rc*k*.85+${C('#4f78d0')}*g*.22+vec3(1.)*smoothstep(.09,.01,sh.x)*.35*rc;
  s.alb=vec3(0);s.emi=c;s.coat=0.;s.sss=0.;}
}`,
    shade: `vec3 shade(P p,inout S s){if(p.m==M_WATER)return s.emi;if(p.m==M_GLOW)return s.emi;vec3 c=shadeBase(p,s);if(p.m==M_WALL||p.m==M_TRIM||p.m==M_B||p.m==M_G){float m=max(c.r,max(c.g,c.b));if(m>.82)c*=(.82+.30*(1.-exp(-(m-.82)*2.6)))/m;}return c;}`,
    finish: `vec3 finish(vec2 uv){vec3 c=sample_(uv);c=contrast(satu(c,1.08),1.04,.4);float v=length((uv-.5)*vec2(1.,.9));return c*(1.-.22*smoothstep(.45,.8,v));}`,
  },
});
/** Gilt shield bracket under a parapet. */
function bracket(g, p, s) { g.with({ p }, q => { q.set(M.TRIM, .7); q.with({ p: [0, -.12, s * .3] }, z => z.box(s, s * .55, s * .62, { r: .03 })); q.set(M.METAL, .3); q.with({ p: [0, -.12 - s * .3, s * .28] }, z => z.lathe([[.01, -s * 1.15], [s * .2, -s * .5], [s * .42, 0], [.01, .01]], { seg: 6, crease: 30 })); }); }
/** Tapering crystal on a gilt ring, with a pearl tip. */
function spike(g, y, r, h) { g.set(M.METAL, .5); g.with({ p: [0, y, 0] }, q => { q.lathe([[r * 1.02, -.02], [r * 1.1, .03], [r * 1.0, .08]], { seg: 12, crease: 60 }); q.set(OPAL, .3, 1); q.lathe([[r, .04], [r * .78, h * .2], [r * .42, h * .62], [.03, h]], { seg: 6, crease: 20 }); q.set(M.TRIM, .5); for (let i = 0; i < 6; i++) q.tube([polar(i / 6 * TAU, r + .005, .05), polar(i / 6 * TAU, r * .78 + .005, h * .2), polar(i / 6 * TAU, r * .42 + .005, h * .62), [0, h, 0]], .02, { raw: true, seg: 4 }); q.set(M.METAL, .5); q.with({ p: [0, h + .04, 0] }, z => z.ball(.06, { seg: 8 })); }); }
