import { S } from '../render/common.glsl.js';
import { defineStyle } from '../kit/parts.js';
import { LIB } from './_glsl.js';
import { carve } from '../core/mesher.js';
import { K, M, C, GL, SKYL, CAV, withKit, ab, planks, chain, gear, pipe, boiler, steam } from './_c_lib.js';
const { TAU, PI, clamp, mix, smooth, rng, polar } = K;
// material slots: A brick tower with a fired-brick belt, E plain brick tower, B bronze, C copper, D patinated plate, H steam

const prof = t => 1 + .09 * (1 - smooth(.195, .225, t)) + .05 * (1 - clamp(t / .2)) + .02 * (1 - t);
const LEFT = -2.356, RIGHT = .785; // seen from the gallery camera
const hoop = (g, r, y, w, h = w) => g.lathe([[r - .02, y - h], [r + w, y - h * .7], [r + w * 1.1, y], [r + w, y + h * .7], [r - .02, y + h]], { seg: 40, crease: 50 });
const domeP = (t, r, h) => [r * Math.cos(t * PI * .5) ** .82, h * Math.sin(t * PI * .5)];
const barrel = (g, x, y, z, s, m = M.C) => g.with({ p: [x, y, z] }, q => { q.set(m, .35); q.lathe([[.02, 0], [.17 * s, 0], [.2 * s, .2 * s], [.17 * s, .42 * s], [.15 * s, .42 * s], [.14 * s, .37 * s], [.01, .37 * s]], { seg: 14, crease: 40 }); q.set(M.METAL, .5); for (const e of [.07, .34]) hoop(q, .18 * s, e * s, .012, .02); });

export default defineStyle({
  id: 'steampunk', n: 10, name: 'Copper works', blurb: 'Brick towers under riveted copper domes, with pipes, gears, chains and drifting steam.', accent: '#ffc46b', chrome: { bg: '#2a2622', ink: '#efe0c8', hi: '#d98a4a' },
  horizon: 34, // keeps the painted horizon just above the gallery frame
  sun: { az: -142, el: 42, color: '#ffdcb6', int: 3.15, soft: .0045 }, amb: { sky: '#93a0a8', gnd: '#6e5646', k: .46 }, exposure: 1.0, tone: 'none',
  post: { ao: { r: 1.0, k: 1.35, tint: '#120c08' }, mirror: true, bloom: .28, bloomTh: 1.0 },
  land: { rough: .22, dome: .18, wob: .7, wf: .55, tm: 1.55, wm: 2.1, back: .85, islet: [2.2, 2.05] },
  metrics: { towerR: 1.32, towerH: 5.3, roofH: 3.0, wallH: 3.65, gateH: 4.7, gateW: 2.75, gate: { w: 1.4, h: 2.6, shape: 'round' }, win: { w: 1.02, h: 1.75, shape: 'round' }, slit: { w: .34, h: .34, shape: 'round' } },
  kit: {
    prof, merlonN: 12, merlonH: .4, wallMerlonH: .42, merlonGap: .72, stringcourse: false, niche: null, pilasters: false, corbelN: 22, ringH: .55,
    merlon(g, w, h, d, c, i) { g.with({ p: [0, h / 2 - .02, 0] }, q => q.box(w * 1.2, h, d * 1.05, { r: .025, jit: .02, seed: i * 2.1 })); },
    corbels(g, c) { const { R, H, k } = c, r = R * prof(1), ro = R * k.ringOut, d = ro - r, n = 24; g.set(c.idx % 2 ? M.E : M.A, .5); g.lathe([[r - .02, H - .7], [r + .01, H - .15], [ro - .05, H - .13], [ro, H - .09], [ro, H]], { seg: 44, vy: true, crease: 40 }); for (let i = 0; i < n; i++) { const a = i / n * TAU; g.set(c.idx % 2 ? M.E : M.A, K.hash(i, 3)); g.with({ p: polar(a, r + d * .5, H - .34), r: [0, a, 0] }, q => q.box(.2, .46, d, { r: .02, div: [0, 4, 0], seed: i, warp: v => { const t = clamp((v[1] + .23) / .4); v[2] = (v[2] + d * .5) * (.12 + .86 * t) - d * .5; v[0] *= .75 + .25 * t; } })); } },
    towerBody(g, c) { withKit('towerBody', { wallMat: c.idx % 2 ? M.E : M.A, bodyStep: .36 })(g, c); },
    towerDeco(g, c) {
      const { R, H } = c, V = c.idx % 2, r = rng(c.seed + 5), rad = y => R * prof(clamp(y / H)); g.set(M.B, .5); hoop(g, rad(H - .95), H - .95, .035, .05);
      if (!V) {
        g.set(M.D, .75); g.lathe([[rad(2.6) + .03, 2.55], [rad(3.3) + .03, 3.35]], { seg: 44, vy: true }); g.set(M.C, .5); for (const [y, w] of [[2.55, .06], [3.36, .05], [3.72, .03]]) hoop(g, rad(y) + .02, y, w, w * .9);
        const pr = rad(2.4) + .24, py = 2.5; g.set(M.METAL, .5); g.lathe([[rad(2.4) - .05, py - .05], [pr, py - .04], [pr, py + .02], [rad(2.4) - .05, py + .02]], { seg: 44, crease: 40 }); g.set(M.C, .55); g.tube(Array.from({ length: 34 }, (_, i) => polar(i / 34 * TAU, pr + .02, py + .02)), .055, { closed: true, seg: 7, sub: 1 }); g.set(M.METAL, .45); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; g.with({ p: polar(a, pr - .16, py - .19), r: [0, a, 0] }, q => q.box(.055, .28, .3, { r: .012, div: [0, 2, 0], warp: v => { v[2] = (v[2] + .15) * clamp((v[1] + .2) / .3) - .15; } })); }
        for (let i = 0; i < 20; i++) { g.set(M.B, .8); g.with({ p: polar(i / 20 * TAU + .1, rad(3.2) + .045, 3.22) }, q => q.ball(.026, { seg: 5 })); }
        g.with({ p: polar(-.2, rad(4.2) + .1, 4.2), r: [0, -.2, 0] }, q => { q.set(M.B, .4); gear(q, .36, { teeth: 14, d: .1 }); }); g.with({ p: polar(-1.12, rad(4.25), 4.25), r: [0, -1.12, 0] }, q => { q.set(M.GLASS, .2); q.with({ r: [PI / 2, 0, 0] }, z => z.lathe([[.003, .03], [.17, .02]], { seg: 14 })); q.set(M.C, .5); q.with({ r: [PI / 2, 0, 0] }, z => z.lathe([[.14, 0], [.15, .08], [.21, .08], [.24, .03], [.24, -.08]], { seg: 18, crease: 35 })); }); g.set(M.C, .6);
        const pa = -.62; pipe(g, [polar(pa, rad(3.7) - .02, 3.8), polar(pa, rad(3.7) + .1, 3.72), polar(pa, rad(3) + .12, 3.1), polar(pa, rad(2) + .33, 2.4), polar(pa, rad(1) + .12, 1.3), polar(pa, rad(.3) + .1, .5), polar(pa, rad(.2) + .1, .1)], .05, { fl: [4, 6] }); pipe(g, [polar(pa - .02, rad(.2) + .1, .16), polar(pa - .2, rad(.2) + .12, .08)], .05); pipe(g, [polar(pa + .02, rad(.2) + .1, .16), polar(pa + .2, rad(.2) + .12, .08)], .05);
        pipe(g, [polar(.42, rad(2) + .02, 1.9), polar(.45, rad(2) + .22, 1.75), polar(.46, rad(1) + .3, 1.2), polar(.48, rad(.3) + .34, .1)], .1, { fl: [1, 2, 3] });
      } else {
        const a = .08; g.set(M.METAL, .55); g.with({ p: polar(a, rad(3.7) + .3, 3.72), r: [0, a - .4, 0] }, q => { gear(q, .74, { teeth: 24, d: .15 }); q.set(M.C, .6); q.with({ r: [PI / 2, 0, 0] }, z => z.lathe([[.02, .22], [.1, .2], [.12, .1], [.12, -.3]], { seg: 10, crease: 40 })); }); g.with({ p: polar(a - .55, rad(2.9) + .12, 2.92), r: [0, a - .55, 0] }, q => { q.set(M.B, .4); gear(q, .27, { teeth: 12, d: .1 }); });
        g.set(M.C, .6); pipe(g, [polar(a + .1, rad(2.8) + .1, 2.85), polar(a + .1, rad(2) + .14, 2.0), polar(a + .1, rad(1) + .16, 1.1), polar(a + .1, rad(.2) + .16, .15)], .075, { fl: [0, 1, 3] }); g.set(M.METAL, .5); chain(g, polar(a + .32, rad(5) + .42, 5.2), polar(a + .3, rad(4) + .22, 4.2), .05, { r: .08, w: .022 });
        g.set(M.B, .4); hoop(g, rad(2.75), 2.75, .025, .035);
      }
      g.set(M.METAL, .3); for (let i = 0; i < 3; i++) { const a = i * 2.1 + c.seed; g.with({ p: polar(a, rad(4.5) + .01, 4.45), r: [0, a, 0] }, q => K.slab(q, .3, .09, .05, [0, 0, 0], { r: .015 })); }
    },
    slit(g, c) { g.set(M.TRIM, .4); K.arch(g, { shape: 'circle', w: c.m.slit.w + .02, h: c.m.slit.h + .02, tw: .09, td: .1, len: .2, seed: 3 }); g.set(M.B, .5); }, slitFill(g, c) { g.set(M.GLASS, .2); K.pane(g, { ...c.m.slit, w: c.m.slit.w * 1.3, h: c.m.slit.h * 1.1 }); },
    // ---- arcaded drum, riveted dome, lantern
    towerVariant: i => i % 2,
    drum(g, c) { const { R, H } = c, k = R / 1.32, r = 1.17 * k, CC = TAU * r, n = 11, y = H + .04, h = 1.6; g.set(M.D, c.idx % 2 ? .95 : .75); carve(g, { u0: 0, u1: CC, v0: y, v1: y + h, w0: r - .16, w1: r, wrap: true, step: .26, fine: .055, round: .02, openings: Array.from({ length: n }, (_, i) => ({ u: (i + .5) / n * CC, v: y + .62, w: .25, h: .58, shape: 'round', round: .02 })), map: (u, v, w) => [Math.sin(u / r) * w, v, Math.cos(u / r) * w], loc: (u, v, w) => [u, v, w] }); g.set(M.GLASS, .1, .5); g.lathe([[r - .15, y], [r - .15, y + h]], { seg: 18 }); g.set(M.B, .5); for (let i = 0; i < n; i++) { const a = i / n * TAU; g.tube([polar(a, r + .02, y + .2), polar(a, r + .03, y + 1.25), polar(a, r + .2, y + 1.57)], .035, { seg: 5, sub: 1 }); } },
    roof(g, c) {
      const { R, H, kk } = c, V = c.idx % 2, k = R / 1.32, Y = H + 1.65, r = 1.36 * k, h = 1.42 * k * (.6 + .4 * kk), sd = V ? .80 : .62; g.with({ p: [0, Y, 0] }, q => {
        q.set(M.B, .55); q.lathe([[1.1 * k, -.2], [r + .02, -.16], [r + .15, -.08], [r + .16, .02], [r + .05, .06], [r - .02, .1], [1.0, .08]], { seg: 48, crease: 40 }); q.tube(Array.from({ length: 32 }, (_, i) => polar(i / 32 * TAU, r + .15, .1)), .03, { closed: true, seg: 6, sub: 1 });
        q.set(M.D, sd); q.lathe(K.sample(t => domeP(t * .9, r, h), 14), { seg: 48, loc: undefined }); const nr = 9; for (let i = 0; i < nr; i++) { const a = (i + .5) / nr * TAU; q.set(M.C, .45); q.tube(K.sample(t => { const [x, y] = domeP(t * .86, r, h); return polar(a, x + .012, y); }, 10), .058, { seg: 6, sub: 1 }); q.set(M.B, .8); for (let j = 1; j < 9; j += 1) { const [x, y] = domeP(j / 10 * .86, r, h); for (const s of [-1, 1]) q.with({ p: polar(a + s * .075 / Math.max(x, .3), x + .012, y) }, z => z.ball(.018, { seg: 4 })); } }
        q.set(M.C, .4); for (const [t, w] of [[.30, .026], [.62, .022]]) { const [x, y] = domeP(t * .9, r, h); hoop(q, x, y, w, w); }
        // lantern
        const y0 = h * .93, L1 = .44; q.set(M.B, .5); q.lathe([[.66 * k, y0 - .14], [.6, y0 - .02], [.56, y0 + .06], [.5, y0 + .08], [.47, y0 + .2], [.42, y0 + .23], [.39, y0 + .28]], { seg: 24, crease: 40 }); q.set(M.GLASS, .4, .5); q.lathe([[.24, y0 + .24], [.24, y0 + .86]], { seg: 12 }); q.set(M.B, .5); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; q.tube([polar(a, .33, y0 + .24), polar(a, .31, y0 + .84)], .036, { seg: 5, sub: 1 }); } q.lathe([[.24, y0 + .78], [.4, y0 + .82], [.47, y0 + .87], [.47, y0 + .93], [.40, y0 + .97]], { seg: 24, crease: 40 }); q.set(M.D, sd + .05); q.lathe(K.sample(t => { const [a, b] = domeP(t * .94, L1 - .02, .44); return [a, b + y0 + .95]; }, 8), { seg: 20 }); q.set(M.C, .5); for (let i = 0; i < 7; i++) q.tube(K.sample(t => { const [a, b] = domeP(t * .9, L1 - .015, .44); return polar(i / 7 * TAU, a, b + y0 + .95); }, 6), .02, { seg: 4, sub: 1 }); q.set(M.B, .7); q.lathe([[.13, y0 + 1.34], [.07, y0 + 1.41], [.1, y0 + 1.47], [.035, y0 + 1.55], [.055, y0 + 1.6], [.004, y0 + 1.95]], { seg: 8 });
        // portholes, valves, stacks
        const on = (a, t, f) => { const [x, y] = domeP(t * .9, r, h), [x1, y1] = domeP(t * .9 + .03, r, h); q.with({ p: polar(a, x, y), r: [0, a, 0] }, z => z.with({ r: [-Math.atan2(x - x1, y1 - y), 0, 0] }, f)); };
        const port = (z, s) => { z.set(M.B, .75); z.with({ r: [PI / 2, 0, 0] }, w => w.lathe([[s * .55, .02], [s * .6, .09], [s, .09], [s * 1.05, .05], [s * 1.05, -.1]], { seg: 16, crease: 35 })); z.set(M.D, .5); z.with({ r: [PI / 2, 0, 0] }, w => w.lathe([[.003, .06], [s * .3, .055], [s * .6, .035]], { seg: 14 })); if (s > .2) { z.set(M.B, .6); for (let i = 0; i < 4; i++) z.with({ p: [0, 0, .06], r: [0, 0, i / 4 * PI] }, w => w.box(s * 1.1, .03, .03, { r: .008 })); } };
        if (V) { for (const a of [-1.15, -.42, .3, 1.4, 2.6]) on(a, .2, z => port(z, .1)); } else { on(-.12, .17, z => port(z, .33)); on(1.9, .2, z => port(z, .14)); on(-2.0, .25, z => port(z, .1)); }
        const stack = (a, d, y1, w) => { q.set(M.C, .5); pipe(q, [polar(a, d, -.3), polar(a, d, .3), polar(a, d, y1 * .6), polar(a, d, y1)], w, { fl: [1, 2, 3] }); };
        const valve = (a, y, l) => { q.set(M.B, .5); const p0 = polar(a, r + .1, y), p1 = polar(a, r + l, y + .1); q.tube([p0, p1], .035, { seg: 6, sub: 1 }); q.with({ p: p1 }, z => { z.ball(.07, { seg: 7 }); for (let i = 0; i < 4; i++) { const b = i / 4 * PI; z.with({ r: [0, a, b] }, w => w.tube([[-.15, 0, 0], [.15, 0, 0]], .02, { seg: 5, sub: 1 })); } }); q.with({ p: polar(a, r + l * .55, y + .05) }, z => z.ball(.055, { seg: 6 })); };
        if (c.mini) return; if (V) { stack(RIGHT + .05, r + .1, 1.35, .1); valve(RIGHT - .1, .35, .62); valve(RIGHT + .25, -.15, .7); q.set(M.C, .55); const a = LEFT + .12; pipe(q, [polar(a, r - .1, .62), polar(a, r + .3, .74), polar(a, r + .48, .55), polar(a, r + .48, -.5), polar(a, r + .42, -1.0), polar(a, r + .02, -1.55)], .1, { fl: [1, 3, 4] }); stack(LEFT + .4, r + .05, .5, .05); q.set(M.METAL, .5); for (let i = 0; i < 5; i++) { const b = i / 5 * TAU + .2; q.tube([polar(b, .42, h * .93 + .92), polar(b, r * .98, h * .33)], .01, { seg: 3, sub: 1, cap: false }); } steam(q, polar(RIGHT + .05, r + .1, 1.4), 1.9, .13, .6, [1.0, .55], 3); steam(q, polar(LEFT, r + .5, -.6), 1.7, .2, .55, [-.7, -.6], 8); }
        else { valve(LEFT + .1, .2, .42); valve(LEFT - .05, -.55, .5); stack(RIGHT, r + .06, .75, .055); valve(RIGHT + .35, .35, .3); steam(q, polar(LEFT, r + .3, -.7), 1.6, .22, .75, [-.9, -.8], 5); steam(q, polar(2.2, r + .1, -.1), 2.6, .22, .7, [.7, -.4], 6); }
      });
    },
    finial: null, flag: null,
    // ---- buildings: riveted plates, pipe ridges, smokestacks for pinnacles
    tileW: .62, tileH: .52, tileOpt: { shape: 'square', thick: .022, lift: .022, jit: .02, over: 1.16, nu: 2, cut: .02 }, bargeMat: M.C, braceMat: M.E, hallMat: M.E,
    ridge(g, c, o) { const n = Math.max(3, Math.round(o.L / .5)), r = o.small ? .05 : .085; g.set(M.C, .5); pipe(g, Array.from({ length: n + 1 }, (_, i) => { const x = (i / n - .5) * o.L; return [x, o.y + o.sag(x, 1) + .03, 0]; }), r, { sub: 1, fl: o.small ? [1] : Array.from({ length: n - 1 }, (_, i) => i + 1) }); if (!o.small) for (const s of [-1, 1]) { g.set(M.B, .6); g.with({ p: [s * (o.L / 2 - .03), o.y + .02, 0] }, q => q.lathe([[.15, -.1], [.17, 0], [.13, .06], [.07, .1], [.07, .34], [.13, .38], [.13, .44], [.05, .5], [.09, .58], [.004, .8]], { seg: 12, crease: 40 })); } },
    pinnacle(g, c, p, s) { g.with({ p }, q => { q.set(M.E, .5); q.with({ p: [0, s * .35, 0] }, b => b.box(s * 1.05, s * .75, s * 1.05, { r: .04, seed: 5 })); q.set(M.TRIM, .5); K.slab(q, s * 1.3, s * .16, s * 1.3, [0, s * .76, 0], { r: .03 }); q.set(M.B, .5); hoop(q, s * .5, s * .9, .03, .04); q.set(M.D, .75); q.lathe(K.sample(t => { const [a, b] = domeP(t * .8, s * .52, s * .62); return [a, b + s * .88]; }, 7), { seg: 20 }); pipe(q, [[0, s * 1.3, 0], [0, s * 1.75, 0], [0, s * 2.3, 0], [0, s * 2.85, 0]], s * .15, { sub: 1, fl: [1, 2] }); q.set(M.C, .7); q.lathe([[s * .15, s * 2.8], [s * .25, s * 2.98], [s * .25, s * 3.06], [s * .13, s * 3.06], [s * .11, s * 2.7]], { seg: 12, crease: 35 }); }); },
    hallWinFill(g, c) { const z = c.m.win, rose = Math.abs(z.w - z.h) < .12; g.set(M.GLASS, .8); K.pane(g, { ...z, w: z.w * 1.05, h: z.h * 1.03 }); if (rose) { g.set(M.B, .6); g.with({ p: [0, z.h / 2, .05] }, q => gear(q, z.w * .44, { teeth: 16, d: .08 })); } else { g.set(M.METAL, .5); g.tube([[0, 0, .03], [0, z.h * .98, .03]], .028, { seg: 5, sub: 1 }); for (const t of [.34, .64]) g.tube([[-z.w / 2, z.h * t, .03], [z.w / 2, z.h * t, .03]], .024, { seg: 5, sub: 1 }); } },
    // ---- wall
    winTrim(g, c) { const z = c.m.win; g.set(M.TRIM, .4); K.arch(g, { ...z, tw: .22, td: .08, len: .24, seed: 6 }); K.slab(g, z.w + .34, .14, .18, [0, -.07, .05], {}); },
    gateTrim(g, c) { g.set(M.TRIM, .45); K.arch(g, { ...c.m.gate, tw: .26, td: .12, len: .28, seed: 4 }); },
    gateFill(g, c) { // raised portcullis
      const z = c.m.gate, d = c.m.gateT / 2 - .22, r = z.w / 2, top = x => z.h - r + Math.sqrt(Math.max(0, r * r - x * x)); g.set(M.METAL, .5); for (let i = 0; i < 6; i++) { const x = (i - 2.5) * z.w / 6.2; g.tube([[x, top(x) + .05, d], [x, 1.52, d]], .036, { seg: 6, sub: 1 }); g.with({ p: [x, 1.52, d], r: [PI, 0, 0] }, q => q.lathe([[.05, 0], [.055, .04], [.004, .2]], { seg: 6 })); } for (const y of [1.66, 1.94, 2.22]) { const w = Math.min(r, y > z.h - r ? Math.sqrt(Math.max(0, r * r - (y - z.h + r) ** 2)) : r) + .05; g.with({ p: [0, y, d + .015] }, q => q.box(w * 2, .06, .05, { r: .012 })); }
    },
    gateDeco(g, c, o) {
      const { m } = c, W = m.gateW, H = m.gateH; g.set(M.PATH, .9); K.slab(g, W - .3, .1, m.gateT - .3, [o.u, H - .04, 0], { r: .01 }); for (const s of [1, -1]) g.with({ p: [o.u, 0, s * m.gateT / 2], r: [0, s < 0 ? PI : 0, 0] }, q => {
        for (const x of [-1, 1]) { q.set(M.METAL, .75); K.slab(q, .34, H - .5, .13, [x * (W / 2 - .17), (H - .5) / 2, .05], { r: .03, div: [0, 7, 0] }); K.slab(q, .44, .5, .24, [x * (W / 2 - .17), .2, .06], { r: .04 }); K.slab(q, .4, .14, .2, [x * (W / 2 - .17), 2.55, .06], { r: .03 }); q.set(M.B, .6); for (const y of [.8, 1.6, 2.3, 3.0, 3.8]) q.with({ p: [x * (W / 2 - .17), y, .13] }, z => z.ball(.035, { seg: 6, s: [1, 1, .6] })); }
        q.set(M.METAL, .6); K.slab(q, W, .16, .16, [0, H - .5, .06], { r: .03 }); K.slab(q, W - .5, .12, .12, [0, 2.98, .06], { r: .025 }); q.set(M.METAL, .3); K.slab(q, W - .6, H - 3.55, .05, [0, (H + 2.42) / 2, .0], { r: .02 });
        q.with({ p: [0, (H + 2.42) / 2, .1] }, z => { z.set(M.B, .6); z.with({ r: [PI / 2, 0, 0] }, w => w.lathe([[.29, -.06], [.29, .04], [.33, .07], [.40, .07], [.43, .03], [.43, -.06]], { seg: 28, crease: 35 })); for (let i = 0; i < 4; i++) z.with({ r: [0, 0, i / 4 * PI] }, w => w.box(.62, .05, .045, { r: .012 })); z.with({ r: [PI / 2, 0, 0] }, w => w.lathe([[.003, .08], [.07, .07], [.09, .02]], { seg: 12 })); }); q.set(M.METAL, .5); for (const x of [-1, 1]) for (const e of [-1, 1]) q.with({ p: [x * .78, (H + 2.42) / 2 + e * .2, .05] }, z => { gear(z, .11, { teeth: 8, d: .04, spokes: 4 }); });
        if (s > 0) for (const x of [-1, 1]) { q.set(M.METAL, .7); K.slab(q, .2, .2, .85, [x * .98, 2.86, .38], { r: .03 }); q.tube([[x * .98, 2.2, .06], [x * .98, 2.45, .3], [x * .98, 2.76, .6]], .05, { seg: 5, sub: 3 }); K.slab(q, .26, .07, .9, [x * .98, 2.99, .38], { r: .02 }); q.set(M.METAL, .5); chain(q, [x * 1.02, 2.78, .5], [x * 1.05, 1.5, .5], .0, { r: .075, w: .02 }); }
      });
    },
    wallDeco(g, c) {
      const { h, t, m } = c, R = rng(c.seed + 9), size = o => o.kind === 'gate' ? m.gateW / 2 : m.win.w / 2 + .25, free = (u, v, e = .1) => !c.ops.some(o => Math.abs(u - o.u) < size(o) + e && (o.kind === 'gate' || v > o.v - .25 - e && v < o.v + m.win.h + .25 + e));
      for (const [a, b] of c.runs) for (const s of [1, -1]) { const y = h - .68, z = s * (t / 2 + .19), n = Math.max(2, Math.round((b - a) / 1.15)); g.set(M.C, .6); pipe(g, Array.from({ length: n + 1 }, (_, i) => [mix(a + .05, b - .05, i / n), y, z]), .1, { sub: 1, fl: Array.from({ length: n - 1 }, (_, i) => i + 1) }); for (let i = 1; i < n; i++) { g.set(M.METAL, .5); K.slab(g, .08, .2, .16, [mix(a, b, i / n), y, s * (t / 2 + .05)], { r: .02 }); } }
      for (const [a, b] of c.runs) for (const [u, k] of [[a + .42, 0], [b - .42, 1]]) { if (!free(u, 2.5, -.02) || b - a < 1.4) continue; const v = 2.42; g.with({ p: [u, v, t / 2 + .09] }, q => { q.set(k ? M.B : M.METAL, .55); gear(q, k ? .33 : .24, { teeth: k ? 15 : 11, d: .1 }); }); g.set(M.METAL, .5); chain(g, [u + .02, v - .2, t / 2 + .12], [u + .02, v - (k ? 2.0 : 1.35), t / 2 + .12], 0, { r: .07, w: .019 }); if (!k) { g.set(M.B, .5); g.with({ p: [u + .02, v - 1.45, t / 2 + .12] }, q => q.tube(Array.from({ length: 10 }, (_, i) => [Math.cos(i / 10 * TAU) * .09, Math.sin(i / 10 * TAU) * .09, 0]), .02, { closed: true, seg: 5, sub: 1 })); } }
    },
    // ---- iron arch bridge
    pierW: .5, archTop: -.42, spring: -1.55, deck: (g, c) => { planks(g, c, { step: .35 }); g.set(M.METAL, .45); for (const s of [-1, 1]) g.with({ p: [s * (c.w / 2 + .02), -.08, c.L / 2] }, q => q.box(.13, .3, c.L + .4, { r: .025, div: [0, 0, 10] })); },
    spans(g, c) {
      const { L, w, y1 } = c, X = w / 2 + .02; for (const z of c.piers) { g.set(M.TRIM, .3); g.with({ p: [0, (y1 - 1.62) / 2, z] }, q => q.box(w + .34, -1.62 - y1, .72, { r: .05, div: [3, 2, 1], loc: [0, 0, z] })); K.slab(g, w + .42, .12, .8, [0, -1.62, z], { r: .03 }); for (const s of [-1, 1]) { g.set(M.METAL, .7); g.with({ p: [s * (X + .02), -.8, z] }, q => q.box(.26, 1.7, .32, { r: .03, div: [0, 4, 0] })); g.set(M.METAL, .5); K.slab(g, .34, .14, .42, [s * (X + .02), -1.5, z], { r: .03 }); g.set(M.B, .5); for (const y of [-1.25, -.9, -.55, -.2]) g.with({ p: [s * (X + .16), y, z] }, q => q.ball(.03, { seg: 5 })); } g.set(M.METAL, .3); g.with({ p: [0, -.9, z] }, q => q.box(w, .12, .12, { r: .02 })); }
      c.eachArch((zc, r, sy, hh) => { for (const s of [-1, 1]) { const x = s * X; g.set(M.METAL, .65); for (const [o, wd, e] of [[0, .06, 0], [.1, .035, .05]]) g.tube(K.sample(k => { const a = PI * (1 - k); return [x + s * e, sy + Math.sin(a) * (hh + o), zc + Math.cos(a) * (r + o * .5)]; }, 14), wd, { seg: 4, sub: 1, fx: 1.5 }); for (const e of [-1, 1]) for (const f of [.94, .78, .58]) { const y = sy + Math.sqrt(1 - f * f) * hh; g.set(M.METAL, .4); g.with({ p: [x, (y - .2) / 2, zc + e * f * r] }, q => q.box(.05, Math.abs(y) - .16, .05, { r: .01 })); if (f > .7) g.tube([[x, y + .02, zc + e * f * r], [x, -.22, zc + e * (f - .17) * r]], .022, { seg: 4, sub: 1 }); } g.set(M.B, .5); g.with({ p: [s * (X + .08), sy + hh + .03, zc] }, q => q.ball(.06, { seg: 7, s: [.6, 1, 1] })); } });
    },
    rails(g, c) {
      const { L, w } = c, zs = [.05, ...c.piers, L - .1]; for (const s of [-1, 1]) { const x = s * (w / 2 + .03); for (const z of zs) { g.set(M.METAL, .8); g.with({ p: [x, .25, z] }, q => q.box(.25, .85, .27, { r: .03 })); K.slab(g, .32, .09, .34, [x, .68, z], { r: .025 }); g.set(M.METAL, .95); g.with({ p: [x, .72, z] }, q => q.lathe([[.17, 0], [.12, .07], [.004, .12]], { seg: 4, crease: 20 })); K.slab(g, .3, .07, .32, [x, .02, z], { r: .02 }); }
        for (let i = 0; i < zs.length - 1; i++) { const a = zs[i] + .12, b = zs[i + 1] - .12, n = Math.max(2, Math.round((b - a) / .62)); g.set(M.METAL, .75); for (const [y, r] of [[.5, .034], [.16, .026]]) g.tube([[x, y, a], [x, y, b]], r, { seg: 6, sub: 1 }); for (let j = 0; j < n; j++) { const z0 = mix(a, b, j / n), z1 = mix(a, b, (j + 1) / n); g.set(M.METAL, .5); if (j) g.with({ p: [x, .28, z0] }, q => q.box(.05, .5, .05, { r: .01 })); g.tube([[x, .17, z0], [x, .49, z1]], .012, { seg: 3, sub: 1 }); g.tube([[x, .49, z0], [x, .17, z1]], .012, { seg: 3, sub: 1 }); } } }
      // drawbridge chains
      const z1 = c.piers[0] ?? L * .4; for (const s of [-1, 1]) { g.set(M.METAL, .6); chain(g, [s * .98, 2.82, .72], [s * (w / 2 + .03), .74, z1], .28, { r: .085, w: .024 }); }
    },
    landing(g, c) { const R = rng(c.seed + 5), { L, w } = c; for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) { if (j === 3 && i !== 1) continue; g.set(M.PATH, R()); g.with({ p: [(i - 1) * .62 * w / 1.9 + (j % 2) * .16, .01, L + .38 + j * .42], r: [0, R.range(-.06, .06), 0] }, q => q.box(.58, .09, .38, { r: .03, jit: .03, seed: i + j * 4 })); } },
    // ---- ground
    turfOpt: { droop: .12, out: .03, drip: 1.6 }, cliff(g, c, loop, y1) { // wide fractured faces, broken by leaning slabs at the foot
      K.columns(g, loop, { y1, w: [.9, 1.9], y0: -.07, fit: 1.5, flare: .40, bevel: .03, round: .15, drop: .1, split: .75, jit: .05, out: .10, jz: .14, brow: .0, seed: 21 }); K.columns(g, loop, { y1, y0: -.55, w: [.6, 1.3], fit: 1.25, flare: .40, bevel: .03, round: .12, drop: 1.0, split: .5, jit: .05, out: .24, jz: .13, seed: 57 }); },
    dress(g, c) {
      const { land, plan } = c, R = c.rng; K.scatter(land, .24, 1, (x, z, d, f, r) => { if (d > -.05 || f < .04 || c.onPath(x, z)) return; const y = land.top(x, z), q = r(), edge = d > -.6 && K.noise2(x * .7 + 3, z * .7) > .16; if (q < (edge ? 1 : .2)) K.tuft(g, [x, y, z], r.range(.12, edge ? .30 : .2), edge ? 6 : 5, r, { w: .045 }); else if (q > .965) { g.set(M.ROCK, .9); g.with({ p: [x, y + .02, z] }, t => t.stone(r.range(.07, .2), r.range(.05, .12), r.range(.07, .16), { planes: 11, seed: x * 9, round: .7 })); } });
      // flags along the wall foot, drums and scrap
      let wi = 0; for (const f of plan.W.values()) { const vat = wi++ % 2 === 0; for (const s of [1, -1]) for (let i = 0; i < f.L * 2.8; i++) { const u = R.range(f.r0 + .2, f.L - f.r1 - .2), p = f.at(u, 0, s * (f.t / 2 + R.range(.25, .95))); if (land.d(p[0], p[2]) > -.2 || c.onPath(p[0], p[2], .1)) continue; const y = land.top(p[0], p[2]); if (i % 10 === 5) barrel(g, p[0], y - .02, p[2], R.range(.8, 1.1), i % 4 ? M.C : M.WOOD); else { g.set(M.PATH, R()); g.with({ p: [p[0], y + .005, p[2]], r: [0, f.rot + R.range(-.1, .1), 0] }, q => q.box(R.range(.35, .6), .08, R.range(.28, .4), { r: .025, jit: .03, seed: i })); } }
        // pressure vessel behind the curtain wall
        const at = f.at(f.L - f.r1 - 1.15, 0, -(f.t / 2 + .82)); if (vat && f.L > 6 && land.d(at[0], at[2]) < -.55 && !c.onPath(at[0], at[2], .8)) { const y = land.top(at[0], at[2]) - .1; g.set(M.METAL, .4); g.with({ p: [at[0], y, at[2]] }, q => { q.lathe([[.62, 0], [.6, 3.0], [.92, 3.05], [.92, 3.14], [.5, 3.14]], { seg: 28, crease: 40 }); q.tube(Array.from({ length: 24 }, (_, i) => polar(i / 24 * TAU, .9, 3.5)), .02, { closed: true, seg: 5, sub: 1 }); for (let i = 0; i < 14; i++) q.tube([polar(i / 14 * TAU, .9, 3.1), polar(i / 14 * TAU, .9, 3.5)], .016, { seg: 4, sub: 1 }); }); boiler(g, [at[0], y + 3.14, at[2]], .66, 1.75, { tint: .85 }); const b = f.at(f.L - f.r1 * .5, 0, -.5); g.set(M.C, .6); pipe(g, [[at[0], y + 4.4, at[2]], [mix(at[0], b[0], .5), y + 4.75, mix(at[2], b[2], .5)], [b[0], y + 4.9, b[2]]], .09, { fl: [1, 2] }); const q0 = f.at(f.L * .5 + .6, 0, -(f.t / 2 + .6)), dr = ab(-.2, .4); steam(g, [q0[0], 3.4, q0[2]], 3.2, .3, .85, dr, 11); steam(g, [at[0] - .4, y + 5.2, at[2] - .5], 2.0, .25, .6, ab(-.5, .3), 14); } }
      for (const t of plan.s.towers) {
        const i = plan.s.towers.indexOf(t), rr = plan.tr(t), H = plan.th(t), used = [...plan.W.values()].filter(f => f.A === t || f.B === t).map(f => { const o = f.A === t ? f.B : f.A; return Math.atan2(o.x - t.x, o.z - t.z); }), gap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
        if (i % 2 === 0) for (const a of [LEFT, LEFT + .7, LEFT - .8, .8, 0]) { const d = rr + .82, x = t.x + Math.sin(a) * d, z = t.z + Math.cos(a) * d; if (used.some(u => gap(u, a) < .75) || land.d(x, z) > -.38 || c.onPath(x, z, .5)) continue; const y = land.top(x, z) - .04, P = (q, h, e = 0) => [t.x + Math.sin(a + e) * q, h, t.z + Math.cos(a + e) * q]; boiler(g, [x, y, z], .47, 1.75, { tint: .92 }); g.set(M.C, .6); pipe(g, [P(rr * .9, H - .75), P(rr + .45, H - .78), P(d - .1, H - .95), P(d, H - 1.4), P(d, 3.0), P(d, y + 1.75)], .125, { fl: [1, 3, 4, 5] }); pipe(g, [P(d, y + 1.0), P(rr + .3, y + 1.1), P(rr * .95, y + 1.1)], .1, { fl: [1] }); for (const [e, q, s] of [[-.32, d + .18, 1], [.38, d - .05, 1.15], [.52, d + .32, .7]]) { const bx = P(q, 0, e); if (land.d(bx[0], bx[2]) < -.15) barrel(g, bx[0], land.top(bx[0], bx[2]) - .02, bx[2], s); } break; }
        for (let k = 0; k < 5; k++) { const a = R() * TAU, d = rr * 1.16 + R.range(.12, .3), x = t.x + Math.sin(a) * d, z = t.z + Math.cos(a) * d; if (land.d(x, z) > -.15 || c.onPath(x, z, .1)) continue; g.set(M.PATH, R()); g.with({ p: [x, land.top(x, z), z], r: [.1, a, .08] }, q => q.stone(R.range(.14, .26), R.range(.1, .18), R.range(.12, .22), { planes: 11, seed: k, round: .6 })); }
      }
    },
  },
  glsl: {
    vert: `
#ifdef DEPTH
 if(vM==M_H)w.xyz=vec3(0.,-900.,0.);
#else
 if(vM==M_H)w.xyz+=.10*vec3(sin(uTime*.5+position.y*1.7),.6*sin(uTime*.7+position.x),cos(uTime*.43+position.y*1.3));
#endif
`,
    lib: LIB + GL + `
float gE=.58; // sine of the view elevation, set before wH: the finest chop fades out at grazing views
float wH(vec2 w,float d){vec2 q=camQ(w);float k=smoothstep(.12,.5,gE),t=uTime;vec2 a=rot(.35)*q,b=rot(-.6)*q;a+=(nz(q*.45)-.5)*.8;
 float s=nz(a*vec2(.62,1.08)+t*vec2(.12,.15))*.125+nz2(b*vec2(1.45,2.1)+t*vec2(-.16,.27))*.056+nz(rot(1.1)*q*vec2(3.2,4.1)+t*vec2(.27,.4))*.026*mix(.45,1.,k)+nz2(a*vec2(4.2,5.6)-t*vec2(.2,.25))*.014*k;
 float r1=d+(nz(w*.5)-.5)*.5;return s*mix(.35,1.,smoothstep(.0,3.5,d))+sin(r1*7.-t*1.8)*exp(-r1*1.1)*.025;}`,
    // amber harbour smog, after refs/10: cumulus lit from the left, cranes, stacks, a truss tower and a moored ship
    sky: SKYL + `
vec3 skyLow(vec3 rd){float y=rd.y;vec3 c=mix(${C('#c9b79c')},${C('#7f98a3')},smoothstep(-.05,.45,y));c=mix(c,${C('#5f7f90')},smoothstep(.4,1.,y));c+=${C('#ffcf96')}*pow(sat(dot(rd,uSun)),12.)*1.6;c=mix(c,${C('#3a2f28')},smoothstep(.0,-.3,y));return c;}
float sunX(float x){return .28+.72*exp(-pow(wrX(x-5.)/15.,2.));}
vec3 farSea(float x){return mix(${C('#b39d86')},${C('#f3d7a8')},sunX(x))*(.94+.12*nz(vec2(x/3.,uTime*.05)));}
float seg(vec2 p,vec2 a,vec2 b){vec2 u=p-a,v=b-a;return length(u-v*sat(dot(u,v)/dot(v,v)));}
float truss(vec2 p,float h,float w0,float w1){float w=mix(w0,w1,pow(sat(p.y/h),.7)),a=abs(p.x),st=h/6.,v=fract(p.y/st)*2.-1.,u=p.x/w;float d=min(abs(a-w)-.05,max(min(abs(u-v),abs(u+v))*w*.8-.024,a-w));d=min(d,max((.5-abs(fract(p.y/st)-.5))*st-.03,a-w));d=max(d,p.y-h);d=min(d,max(a-w1*2.,abs(p.y-h)-.06));return min(d,max(a-w1*1.2,max(p.y-h-.42-(w1*1.2-a)*.4,h-p.y)));}
float stack(vec2 p,float h,float w){float a=abs(p.x);return min(max(a-mix(w*1.4,w,sat(p.y/h)),p.y-h),max(a-w*1.35,abs(p.y-h+.09)-.06));}
/// steam plume leaning downwind. x cover, y light
vec2 plume(vec2 p,float s,float k){float y=p.y/s;if(y<0.||y>5.)return vec2(0);float w=.13+.30*y,u=(p.x/s-.62*y-.16*sin(y*1.5+k-uTime*.35))/w,n=nz(vec2(p.x*.9+k*3.,p.y*.9-uTime*.22))*.65+nz2(vec2(p.x*2.2-k,p.y*2.2-uTime*.4))*.35;return vec2(smoothstep(1.,.25,abs(u)*.8+(.52-n)*2.2+.1)*smoothstep(5.,.8,y)*smoothstep(.0,.12,y),sat(.5-.55*u+(n-.5)));}
/// row of sheds and mills. x distance, y tone
vec2 town(vec2 q,float W,float hh,float sd){vec2 r=vec2(9.,.5);float en=smoothstep(.34,.58,nz(vec2(q.x/3.+sd,sd)));for(int i=-1;i<=1;i++){vec2 c=wcell(q.x,W,float(i));vec3 h=hash32(vec2(c.y+3.,sd));float w=W*(.34+.3*h.x),H=hh*(.25+.9*h.y)*(.25+.75*en),a=abs(c.x),d=max(a-w,q.y-H-(h.z>.35?(w-a)*.6:0.));d=min(d,max(abs(c.x-w*.45)-.055,q.y-H-.35-.3*h.x));if(d<r.x)r=vec2(d,h.z*.6+.4*step(H,q.y));}return r;}
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5)return skyLow(rd);
 vec2 q=skyQ(uv);float sx=sunX(q.x),e=.05;vec3 hz=mix(${C('#e2c8a6')},${C('#ffeac2')},sx);
 vec3 c=mix(hz,mix(${C('#8f8c8a')},${C('#f3dfba')},sx),smoothstep(1.,11.,q.y));
 // cumulus: billows with a cream edge toward the sun
 vec2 a=vec2(q.x/6.+uTime*.004,q.y*.24);a+=(vec2(nz(a*2.+3.),nz(a*2.+9.))-.5)*.10;vec2 ld=vec2(-.7,.75);float b1=1.-bil(a*2.5),n=pf(a)*.8+b1*.24,n2=pf(a+ld*.13)*.8+(1.-bil((a+ld*.05)*2.5))*.24,cv=mix(.50,.44,smoothstep(2.,6.,q.y))+.10*sx+.05*smoothstep(.6,.3,sx);
 float den=smoothstep(cv,cv+mix(.24,.10,sx),n),lit=sat((n-n2)*3.4+.52-.25*smoothstep(cv+.1,cv+.32,n));vec3 cl=mix(mix(${C('#a79a90')},${C('#ddc09a')},sx),mix(${C('#d8bf9a')},${C('#fff4dc')},sx),smoothstep(.05,.75,lit));c=mix(c,cl,den*mix(.55,.95,smoothstep(.1,.6,lit)));
 // hills
 float h1=1.5+1.5*nz(vec2(q.x/6.,1.))+.25*nz2(vec2(q.x/2.,2.)),h2=.6+1.5*nz(vec2(q.x/6.+5.,7.))+.2*nz2(vec2(q.x,5.));c=mix(c,mix(hz,${C('#d9c2a6')},.75),smoothstep(e,-e,q.y-h1)*.8);c=mix(c,mix(hz,${C('#c4a98c')},.8),smoothstep(e,-e,q.y-h2)*.85);
 // three harbours to a turn: everything below sits in a 32 unit cell
 vec2 k=wcell(q.x-12.+16.,32.,0.),p=vec2(k.x,q.y);
 {float hc=(1.2+3.2*smoothstep(8.2,11.5,p.x)*smoothstep(15.9,14.6,p.x))*(.80+.4*nz(vec2(p.x*.9,k.y))+.10*nz2(vec2(p.x*2.6,k.y)))-9.*(1.-smoothstep(7.4,8.6,p.x));float sr=nz(vec2(p.x*1.1+q.y*.3,q.y*.55))*.65+nz2(vec2(p.x*2.2,q.y*1.5))*.35;vec3 cc=mix(${C('#a58a70')},${C('#e3c6a0')},smoothstep(.2,.9,sr));cc=mix(cc,${C('#8f8a5c')},smoothstep(.65,.15,hc-q.y+(sr-.5)*.7)*.8);c=mix(c,mix(cc,hz,.35+.3*smoothstep(2.,.0,q.y)),smoothstep(e,-e,q.y-hc));}
 vec2 t1=town(q,1.2,1.5,2.);c=mix(c,mix(${C('#a08468')},${C('#c9ab88')},t1.y),smoothstep(e,-e,t1.x)*.85);
 vec3 dk=mix(${C('#6d5542')},hz,.10);float d=truss(p-vec2(1.25,0.),4.1,.66,.27);
 d=min(d,min(stack(p-vec2(-9.4,0.),3.3,.15),stack(p-vec2(-10.5,0.),2.4,.13)));d=min(d,min(stack(p-vec2(9.6,0.),3.4,.16),stack(p-vec2(2.6,0.),2.0,.10)));
 for(int i=0;i<2;i++){vec2 g=p-(i==0?vec2(-7.4,0.):vec2(7.2,0.));g.x*=i==0?1.:-1.;d=min(d,min(max(abs(g.x)-.10,g.y-2.5),min(seg(g,vec2(-.7,1.9),vec2(2.1,3.0))-.05,min(seg(g,vec2(0.,2.9),vec2(2.1,3.0)),seg(g,vec2(0.,2.9),vec2(-.7,1.9)))-.022)));d=min(d,max(abs(g.x-1.95)-.018,max(g.y-3.,1.3-g.y)));d=min(d,max(abs(g.x-1.95)-.16,abs(g.y-1.2)-.12));}
 c=mix(c,mix(dk,hz,.35*smoothstep(1.4,.0,q.y)+.10),smoothstep(e,-e,d)*.95);
 vec2 t2=town(q+vec2(5.,0.),1.6,1.55,6.);vec3 tc=mix(${C('#4f3f33')},${C('#93775a')},t2.y);vec2 wq=vec2(q.x*5.,q.y*4.);tc+=${C('#ffb75e')}*.7*step(.86,hash12(vec2(mod(floor(wq.x),480.),floor(wq.y))))*step(abs(fract(wq.x)-.5),.25)*step(abs(fract(wq.y)-.5),.3)*step(.12,q.y);c=mix(c,mix(tc,hz,.10+.28*smoothstep(.8,.0,q.y)),smoothstep(e,-e,t2.x));
 // full-rigged ship at anchor
 {vec2 s=p-vec2(-1.9,0.);float hu=max(max(s.y-.42-.10*s.x*s.x,-s.y),abs(s.x)-1.2-.25*s.y),ri=9.,sl=9.,sh=0.;for(int i=0;i<3;i++){float mx=float(i-1)*.72,mh=i==1?2.9:2.45;vec2 m=vec2(s.x-mx,s.y);ri=min(ri,max(abs(m.x)-.022,m.y-mh));float y=(m.y-.62)/(mh-.75),f=fract(y*3.),w=mix(.40,.20,y);float ss=max(abs(m.x-.06*sin(f*3.14))-w*(1.08-.16*f),max(abs(y-.5)-.5,(abs(f-.5)-.43)*.25));if(ss<sl){sl=ss;sh=f*.8+.5*m.x;}}ri=min(ri,min(seg(s,vec2(1.2,.55),vec2(1.95,.95))-.022,min(seg(s,vec2(1.95,.95),vec2(.72,2.3)),seg(s,vec2(-1.2,.6),vec2(-.72,2.3)))-.010));vec3 sc=mix(${C('#b08d68')},${C('#eed3a8')},smoothstep(.0,.9,sh));c=mix(c,mix(sc,hz,.15),smoothstep(e*.7,-e*.7,sl)*.95);c=mix(c,mix(${C('#6b5140')},hz,.15),smoothstep(e*.7,-e*.7,min(hu,ri)));}
 // plumes
 for(int i=0;i<4;i++){vec3 u=i==0?vec3(-9.4,3.35,1.):i==1?vec3(9.6,3.45,1.15):i==2?vec3(1.3,4.6,.8):vec3(2.6,2.05,.7);vec2 v=plume(p-u.xy,u.z,float(i)*2.3+k.y);c=mix(c,mix(${C('#a89a8c')},${C('#fff1dc')},v.y),v.x*.85);}
 float mn=pf(vec2(q.x/6.+uTime*.01,q.y*.5));c=mix(c,hz,smoothstep(2.4,.2,q.y)*smoothstep(.42,.75,mn)*.5);
 return mix(c,farSea(q.x),smoothstep(.32,.0,q.y));}`,
    surface: `
vec3 plate(P p,inout S s,float am){vec2 q=vec2(atan(p.gn.x,p.gn.z)*1.35,p.w.y);float n=nz3(p.w*1.5,p.gn),st=nz(vec2(q.x*4.2,q.y*.7)),g=gr3(p.w*7.,p.gn);
 // layered verdigris wash, after glsl-studies wear/05: copper, brown tarnish, green crust, pale chalk runs
 float cv=sat(am*1.25-.35+(n-.5)*1.3+(st-.5)*.8);vec3 cu=mix(${C('#5a4236')},${C('#ae8a6e')},sat(n*.8+g*.3-.05));vec3 vd=mix(${C('#46675d')},${C('#84a896')},sat(st*.8+g*.5-.25));vd=mix(vd,${C('#b5c9b4')},smoothstep(.66,.8,nz(vec2(q.x*9.,q.y*1.3)+4.))*.45);
 vec3 c=mix(cu,${C('#4c3a28')},smoothstep(.15,.4,cv)*(1.-smoothstep(.4,.65,cv))*.6);c=mix(c,vd,smoothstep(.22,.80,cv));s.metal=mix(.75,.12,smoothstep(.35,.65,cv));s.rough=mix(.32,.55,cv);s.h=n*.02;return c*(.85+.25*g);}
void surface0(P p,inout S s){vec3 w=p.w;float n=nz3(w*1.3,p.gn),g=gr3(w*6.,p.gn);
 if(p.m==M_WALL||p.m==M_A||p.m==M_E){vec2 q=faceUV(p.l);bool tw=p.m!=M_WALL;float pl=tw?smoothstep(1.24,1.18,p.l.y):0.;vec4 b=bricks(q,pl>.5?vec2(.62,.30):vec2(.50,.235),.6);float r=hash11(b.y*57.),r2=hash11(b.y*31.+2.);
  vec3 c=mix(${C('#846a58')},${C('#bc9c86')},sat(r*.75+n*.6-.2));c=mix(c,${C('#8a6048')},step(.72,r2)*.45);c=mix(c,${C('#bfa283')},step(.86,r)*.5);
  if(p.m==M_A){float fb_=smoothstep(2.55,2.45,p.l.y)*(1.-pl);c=mix(c,mix(${C('#8a5238')},${C('#b97c58')},sat(r*.7+n*.5-.1)),fb_*.62);float up=smoothstep(3.3,3.4,p.l.y);c=mix(c,c*vec3(1.08,1.06,1.04),up);}
  c=mix(c,mix(${C('#68645f')},${C('#948d84')},sat(r*.7+n*.6-.2)),pl);
  c*=mix(tw&&p.l.y>3.4?.74:.62,1.,smoothstep(.0,.020,b.x));c*=.86+.32*g;c*=mix(1.,.72,smoothstep(.5,.75,nz(vec2(q.x*2.6,q.y*.45)+3.))*.7);if(p.m==M_WALL)c*=mix(.72,1.,smoothstep(.0,.8,w.y));
  s.alb=c;s.h=smoothstep(0.,.05,b.x)*.006+n*.03;s.rough=.85;}
 else if(p.m==M_TRIM||p.m==M_PATH){s.alb=mix(${C('#8f7764')},${C('#c8ad96')},sat(p.tint*.45+n*.7-.1))*(.80+.4*g);if(p.m==M_PATH)s.alb=mix(s.alb,${C('#8f8576')},.45)*.92;s.h=n*.04;s.rough=.85;}
 else if(p.m==M_D)s.alb=plate(p,s,p.tint);
 else if(p.m==M_ROOF){vec2 q=p.l.xy;bool t=p.aux<.5;float am=t?hash12(vec2(floor(p.tint*911.),p.l.z)):.5;s.alb=plate(p,s,sat(.18+am*.62+(n-.5)*.5));if(t){float ed=smoothstep(1.,.90,abs(q.x))*smoothstep(.0,.07,q.y);float rv=length(vec2((abs(q.x)-.80)*1.0,(fract(q.y*4.)-.5)*.42));s.alb*=mix(.45,1.,ed)*(.9+.2*am);s.alb=mix(s.alb,${C('#c49a74')},smoothstep(.10,.05,rv)*.75);s.h+=smoothstep(.11,.03,rv)*.02;}else s.alb*=.55;s.metal*=.35;s.rough=max(s.rough,.55);s.alb*=.82;}
 else if(p.m==M_C){float d=nz3(w*2.6,p.gn);s.alb=mix(${C('#54382b')},${C('#ad7f62')},sat(d*1.1+p.tint*.3-.2));s.alb=mix(s.alb,${C('#5f8a78')},smoothstep(.70,.82,nz3(w*1.9+7.,p.gn))*.6);s.metal=.6;s.rough=.32;s.emi=s.alb*${C('#ffb98a')}*.06;}
 else if(p.m==M_B){float d=nz3(w*3.,p.gn);s.alb=mix(${C('#45322a')},${C('#ab8468')},sat(d*.9+p.tint*.55-.25));s.metal=.55;s.rough=.4;}
 else if(p.m==M_METAL){float d=nz3(w*2.2,p.gn);s.alb=mix(${C('#3b3a39')},${C('#85817a')},sat(d*.8+p.tint*.4-.2));s.alb=mix(s.alb,${C('#6f452b')},smoothstep(.62,.80,nz3(w*1.6+3.,p.gn)+.1*g)*.35);s.metal=.3;s.rough=.45;}
 else if(p.m==M_GLASS){s.alb=${C('#120d0a')};s.rough=.25;if(p.tint>.3)s.emi=${C('#ffb055')}*(p.tint>.7?.55:.12);}
 else if(p.m==M_WOOD){float f=grain(vec2(p.l.x*1.4,p.l.z*9.+p.l.x)),f2=nz(vec2(p.l.x*.9,p.l.z*7.+p.tint*30.));s.alb=mix(${C('#46342c')},${C('#8e6c56')},sat(f*.55+p.tint*.45+f2*.3-.2));s.h=(f*.02+f2*.02);s.rough=.75;}
 // columnar cliff: vertical fractures and broken ledges
 else if(p.m==M_ROCK){vec2 q=tri2(w,p.gn);float f=fb(q*vec2(1.6,1.)),a=dot(w.xz,vec2(.72,.69));float fr=nz(vec2(a*3.4+nz(w.xy*1.2)*.8,w.y*.35)),cr=1.-abs(nz(vec2(a*2.2+4.,w.y*.4+nz(w.zy)*.6))*2.-1.);q=q*vec2(1.25,.80)+(vec2(nz(w.xz*.9),nz(w.zy*.9+5.))-.5)*.5;vec4 vc=voro(q);vec2 tl=hash22(vc.zw+3.)-.5;vec3 tg=normalize(vec3(p.gn.z,0.,-p.gn.x)+1e-4);if(p.gn.y<.8)s.n=normalize(s.n+tg*tl.x*.75+vec3(0,1,0)*tl.y*.55);
  s.alb=mix(${C('#5f5046')},${C('#ab9382')},sat(f*.9+hash12(vc.zw)*.35+p.tint*.15-.25))*(.80+.40*g);s.alb*=mix(.42,1.,smoothstep(.0,.045,vc.y+(g-.5)*.02));fr=0.;if(p.tint>.85)s.alb=mix(s.alb,${C('#a39a8c')},.6);s.alb=mix(s.alb,s.alb*vec3(.40,.42,.40),smoothstep(.45,.0,w.y-uWater));s.h=f*.07;s.rough=.8;s.alb=mix(s.alb,${C('#7c7443')},smoothstep(.62,.8,p.gn.y*.6+n*.5)*.6);}
 else if(p.m==M_GROUND){float f=fb(w.xz*.9);float gs=smoothstep(.36,.56,f+(grain(w.xz*5.)-.5)*.4);vec3 dirt=mix(${C('#755a44')},${C('#b5936f')},sat(n*.7+g*.5-.1)),gr=mix(${C('#54512e')},${C('#93894f')},sat(g*.6+n*.5-.05));s.alb=mix(dirt,gr,gs*.9);s.h=g*.02;s.rough=.95;}
 else if(p.m==M_LEAF){s.alb=mix(${C('#4a5024')},${C('#98964e')},sat(p.tint*.7+p.l.y*.35));s.alb*=1.-.5*p.aux;s.sss=.5;}
 else if(p.m==M_H){ivec2 g2=ivec2(gl_FragCoord.xy)&1;if(uPassKind==1||dot(p.gn,p.V)<.26||g2.x+2*g2.y!=int(p.aux*4.+.5))s.alpha=0.;}
 else if(p.m==M_WATER){gE=p.V.y;vec2 sh=shore(w.xz);float e=.09;float h0=wH(w.xz,sh.y),hx=wH(w.xz+vec2(e,0),shore(w.xz+vec2(e,0)).y),hz=wH(w.xz+vec2(0,e),shore(w.xz+vec2(0,e)).y);s.n=normalize(vec3((h0-hx)/e,1.,(h0-hz)/e));s.alb=vec3(0);}
}
void surface(P p,inout S s){surface0(p,s);
 vec3 dl=abs(dFdx(p.l))+abs(dFdy(p.l));if(p.m==M_WALL&&p.w.y<3.0&&p.w.y>-.2&&dl.z>.12*max(dl.x,dl.y))s.emi+=s.alb*${C('#ffc078')}*.42*mix(.45,1.,smoothstep(.7,-.6,p.l.z));}`,
    shade: `vec3 shade(P p,inout S s){
 // steam: opacity in r, a constant in g (cancels AO), light in b; one pixel in four per layer, gathered in finish
 if(p.m==M_H){vec3 w=p.w;float f=sat(dot(p.gn,p.V)-.36*(1.-nz3(w*2.1+vec3(0,-uTime*.45,0),p.gn))),d=nz3(w*1.5+vec3(0,-uTime*.35,0),p.gn)*.6+nz3(w*3.7+vec3(0,-uTime*.6,0),p.gn)*.4;return vec3(smoothstep(.07,.95,f*f)*p.tint*smoothstep(.12,.85,d)*.50,.3,.3*mix(.55,1.,.5+.5*dot(p.gn,uSun)));}
 if(p.m==M_WATER){vec2 sh=shore(p.w.xz);vec2 d=s.n.xz,q=camQ(p.w.xz);
  float a=nz(q*vec2(.09,.12)+2.),b=nz2(q*vec2(.22,.4)+uTime*.02),up=smoothstep(-10.,24.,q.y+q.x*.0);
  vec2 sv=gl_FragCoord.xy/uRes;float near=smoothstep(9.,.3,sh.y+(b-.5)*8.)*smoothstep(-.05,.45,sv.y+sv.x*.0);
  vec3 deep=mix(mix(${C('#34505a')},${C('#3d5f6a')},smoothstep(.0,.5,sv.y)),${C('#5e7f8a')},smoothstep(.45,1.,sv.y));deep*=.86+.28*a;vec3 c=mix(deep,mix(${C('#2f6063')},${C('#4b8883')},sat(b*1.7-.45)),near*.85);c*=mix(mix(vec3(.50,.43,.62),vec3(.36,.27,.38),near),vec3(1),p.sh);
  float lv=smoothstep(.54,.34,p.V.y),hz=toHz();vec2 sq=skyQ(sv);float nv=sat(dot(s.n,p.V)),f=.03+.97*pow(1.-nv,3.2),f0=.03+.97*pow(1.-p.V.y,3.2);c=mix(c,c*vec3(.50,.52,.56),lv);f=mix(f,.085+(f-f0)*.9+.10,lv);c=mix(c,mix(${C('#a3b7bd')},mix(${C('#b7a68f')},${C('#ffdca6')},sunX(sq.x)*.7),lv)*mix(.55,1.,p.sh),sat((f-.085)*1.35)*smoothstep(.15,.7,nz(q*vec2(.35,.7)+7.)));c*=mix(.84,1.,smoothstep(.0,.075,f));
  vec3 m=mirror(d*vec2(.05,.15));vec3 bs=skyLow(normalize(vec3(-p.V.x,p.V.y,-p.V.z)));float ms=smoothstep(.02,.10,distance(m,bs));c=mix(c,c*.52+m*.26*mix(vec3(1.05,.95,.8),vec3(1.55,1.0,.55),smoothstep(.14,.5,luma(m))),ms*.8);
  float cr=smoothstep(.10,.34,d.y*.7+d.x*.4)*.5;c+=${C('#a9c4c8')}*cr*.10*mix(.3,1.,p.sh);{float gz=smoothstep(.90,.99,normalize(uSun+p.V).y);c+=uSunCol*pow(sat(dot(s.n,normalize(uSun+p.V))),300.)*.12*mix(1.,.16,gz)*p.sh;}
  float fm=nz(p.w.xz*3.1+uTime*.12)*.6+nz2(p.w.xz*7.)*.4;float fo=(smoothstep(.30,.0,sh.x+(fm-.5)*.6)*smoothstep(.38,.6,fm)+smoothstep(.07,.0,sh.x)*.4)*mix(.25,1.,smoothstep(.35,.65,nz(p.w.xz*.7+11.)));fo=max(fo,smoothstep(.055,.0,abs(sh.x-.05-.10*fm))*smoothstep(.34,.50,nz(p.w.xz*1.7+5.))*1.25);float sw=smoothstep(.06,.0,abs(sh.y-.75-nz(p.w.xz*.8+uTime*.1)*.7))*smoothstep(.5,.68,nz(p.w.xz*1.3+3.));
  c=mix(c,${C('#d5dedb')},sat(fo*.62+sw*.40)*mix(.45,1.,p.sh));
  // far water: sun glitter, then the smog
  float fr=mix(2.2,6.5,lv),fd=pow(smoothstep(fr,0.,hz),1.5)*max(lv,smoothstep(1.05,.96,uView.y));c+=${C('#ffdca0')}*smoothstep(.57,.72,nz(q*vec2(1.3,2.6)+uTime*.09)*.55+nz2(q*vec2(2.7,5.)-uTime*.06)*.45)*sunX(sq.x)*lv*smoothstep(9.,1.,hz)*.7*p.sh;return mix(c,farSea(sq.x),fd);}
 s.n=offAxis(s.n,p.V);return shadeBase(p,s);}`,
    haze: `vec3 haze(vec3 c,P p){return c;}`,
    finish: CAV + `
vec3 finish(vec2 uv){vec3 c=sample_(uv);vec2 px=uS/uRes;
 // steam: undo the 2x2 interleave with a tent that weighs all four phases equally
 float st=0.,sl=0.,bw=0.,hs=0.,wa=0.;vec3 bg=vec3(0);vec2 t1=1./uRes;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 u=uv+vec2(i,j)*t1;float w=(i==-2||i==2?1.:2.)*(j==-2||j==2?1.:2.);vec3 q=textureLod(tRaw,u,0.).rgb;if(idAt(u)==${M.H}){hs=1.;q=pow(q,vec3(2.2));float a=q.r/max(q.g,1e-3)*.3*w;st+=a;sl+=a*q.b/max(q.g,1e-3);}else{bg+=q*w;bw+=w;if(idAt(u)==${M.WATER})wa+=w;}}
 if(st>0.)sl/=st;st/=16.;if(bw>0.)c=mix(c,bg/bw,hs);
 vec2 cv=cavity(uv,1.4);int id=idAt(uv);if(id!=${M.WATER}&&id!=${M.H}&&hs<.5){c+=${S('#ffe2b8')}*smoothstep(.10,1.,cv.x)*(.01+luma(c)*.34)*(id==${M.LEAF}||id==${M.GROUND}?.2:1.);c*=1.-smoothstep(.10,.8,cv.y)*.45;}
 {float hi=smoothstep(.6,.95,uView.y);c=mix(c,mix(mix(${S('#a89c90')},${S('#7f8a90')},hi),mix(${S('#f6ebdb')},${S('#d8cabb')},hi),sat(sl*1.4-.5)),1.-exp(-st*4.6));}
 {float sea=hs>.5?wa/max(bw,1.):id==${M.WATER}?1.:0.;c=mix(c,${S('#9fb0b5')},sea*.55*smoothstep(.8,1.,uView.y)*pow(smoothstep(.95,.0,length((uv-vec2(-.05,1.1))*vec2(.75,1.))),1.3));}vec2 a=uv-.5;c+=${S('#ffdcae')}*.05*smoothstep(.75,.0,length(uv-vec2(-.05,1.05)));c*=1.-smoothstep(.3,.8,length(a))*.14;c=contrast(satu(c,.95),1.10,.40);return c;}`,
  },
});
