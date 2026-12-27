import { S } from '../render/common.glsl.js';
import { defineStyle } from '../kit/parts.js';
import { LIB } from './_glsl.js';
import { carve } from '../core/mesher.js';
import { K, M, C, GL, SKYL, CAV, DEFAULT, chain, fleur, tracery, stick, ab, terraceOf } from './_c_lib.js';
const { TAU, PI, clamp, mix, smooth, rng, ring, polar } = K;
// material slots: A bridge parapet stone (takes red light), B rose petals

/** Concave square spire seen on the hip: plan point at height t, u runs corner to corner on side i. */
const RE = 1.5, RT = .5, NS = 4;
const prf = t => RT + (RE - RT) * (1 - t) ** 1.9, plan4 = (i, u, r, bow) => { const a0 = (i - .5) / NS * TAU, a1 = (i + .5) / NS * TAU, s = mix(Math.sin(a0), Math.sin(a1), u), z = mix(Math.cos(a0), Math.cos(a1), u), k = 1 + bow * (1 - (2 * u - 1) ** 2); return [s * r * k, z * r * k]; };
const roofY = c => c.H + c.k.drumH + .06;
/** A pricket: knops, spike and little leaves on an iron or stone shaft. */
const pricket = (g, h, w) => g.lathe([[w, -.1], [w, h * .3], [w * 1.45, h * .34], [w * 1.45, h * .39], [w * 1.1, h * .42], [w * .32, h * .68], [w * .5, h * .7], [w * .5, h * .74], [w * .22, h * .78], [w * .36, h * .82], [w * .16, h * .87], [.004, h]], { seg: 6, crease: 35 });
/** Black iron flying buttress. tall: post with a fleur, sloping beam and pointed arch back to the tower. low: a gablet leaning on the foot. */
function buttress(g, x, z, a, R, y0, tall) {
  g.with({ p: [x, 0, z], r: [0, a, 0] }, q => {
    q.set(M.METAL, .5); const T = (P, r) => q.tube(P, r, { seg: 6, sub: 3 });
    if (tall) {
      const d = R + 1.12, H = 3.1; q.with({ p: [0, y0, d] }, w => { w.lathe([[.2, -.4], [.2, .3], [.15, .4], [.13, .5], [.13, H * .62], [.17, H * .64], [.17, H * .68], [.12, H * .7], [.12, H - .2], [.2, H - .1], [.2, H + .08], [.1, H + .16], [.02, H + .2]], { seg: 6, crease: 40 }); fleur(w, [0, H + .05, 0], 1.5, { w: .36, levels: [[.14, 1.1], [.42, .8]] }); });
      T([[0, y0 + H, d], [0, y0 + H - .12, d - .5], [0, y0 + H - .3, R + .0]], .085); T([[0, y0 + H + .05, d], [0, y0 + H - .02, d - .5], [0, y0 + H + .3, R + .42], [0, y0 + H + .95, R + .02]], .055);
      const m = (d + R) / 2 + .02; T([[0, y0 + H * .55, d - .08], [0, y0 + H * .78, d - .2], [0, y0 + H - .22, m]], .06); T([[0, y0 + H * .3, R + .03], [0, y0 + H * .6, R + .1], [0, y0 + H * .8, R + .26], [0, y0 + H - .22, m]], .06); T([[0, y0 + H * .3, R - .02], [0, y0 + H - .1, R - .02]], .075); q.with({ p: [0, y0 + H - .35, R] }, w => pricket(w, .7, .075));
      chain(q, [0, y0 + H + .9, R + .1], [0, y0 + .5, d - .1], .45, { r: .085, w: .024 }); chain(q, [.1, y0 + H + .15, d], [.1, y0 + 5.0, R + .14], .55, { r: .085, w: .024 });
    } else {
      const d = R + .75, H = 1.25; for (const [s, h] of [[-1, 1], [1, 1]]) q.with({ p: [s * .62, y0, d - .14] }, w => w.box(.22, h * H * 2, .24, { r: .04 })); q.with({ p: [0, y0, d] }, w => {
        for (const s of [-1, 1]) { w.tube([[s * .7, H * .9, -.1], [s * .46, H * 1.25, 0], [s * .2, H * 1.55, 0], [0, H * 2.1, 0]], .075, { seg: 6, sub: 3 }); w.tube([[s * .52, H * .55, 0], [s * .46, H * 1.02, 0], [s * .22, H * 1.32, 0], [0, H * 1.5, 0]], .05, { seg: 5, sub: 3 }); w.tube([[s * .5, H * 1.18, 0], [s * .62, H * 1.34, .02], [s * .54, H * 1.46, .02]], .035, { seg: 4, sub: 2 }); } fleur(w, [0, H * 1.95, 0], 1.05, { w: .24, levels: [[.2, .9]] });
      });
      for (const s of [-1, 1]) T([[s * .62, y0 + H * .95, d - .1], [s * .5, y0 + H * 1.35, R + .28], [s * .4, y0 + H * 1.55, R]], .055);
    }
  });
}
const rose = (g, p, r, face, R, tilt = 1.0) => { for (const [s, n, op] of [[1, 6, .5], [.72, 5, .95], [.42, 4, 1.35]]) K.flower(g, p, 0, r * s, { R, tint: R() * .5 + (s < .5 ? .1 : 0), petals: n, open: op, face, tilt, mat: M.B, eye: false, pw: 1.05 }); };

/** Ogee hood over an opening: two reversed curves, crockets, a fleur. */
const ogee = (g, w, h, up, r) => { const Y = h * .62, P = s => [[s * w * .5, Y * .72, 0], [s * w * .5, Y, 0], [s * w * .42, h * .9, 0], [s * w * .2, h + up * .28, 0], [s * w * .05, h + up * .62, 0], [0, h + up, 0]]; for (const s of [-1, 1]) { g.tube(P(s), r, { seg: 6, sub: 4 }); for (const [x, y] of [[.36, .97], [.24, 1.06], [.11, 1.17]]) g.with({ p: [s * w * x, h * y, .02] }, q => q.stone(.07, .07, .07, { planes: 8, seed: x * 9 })); } };

export default defineStyle({
  id: 'gothic', n: 16, name: 'Crimson gothic', blurb: 'Violet stone, black iron and stained glass burning red over a cold night lake.', accent: '#ff3b52', chrome: { bg: '#191a33', ink: '#d9d2ee', hi: '#e0283c' },
  horizon: 34, // keeps the painted horizon just above the gallery frame
  sun: { az: -122, el: 41, color: '#e6def6', int: 1.95, soft: .0016 }, amb: { sky: '#625fa6', gnd: '#4a3768', k: .68 }, exposure: 1.0, tone: 'none',
  post: { ao: { r: 1.2, k: 1.5, tint: '#0c0a20' }, mirror: true, bloom: .38, bloomTh: .62, paint: { r: 1.0, stretch: 1.5, sharp: 420 } },
  land: { rough: .22, dome: .2, wob: .8, wf: .7 },
  metrics: { towerR: 1.3, roofH: 2.45, gateW: 2.75, gateH: 4.55, wallH: 3.75, gate: { w: 1.42, h: 2.75, shape: 'pointed' }, win: { w: .98, h: 1.75, shape: 'pointed' }, slit: { w: .32, h: .85, shape: 'pointed' } },
  kit: { bargeMat: M.METAL,
    prof: t => 1 + .1 * (1 - clamp(t / .35)) ** 1.6 + .05 * smooth(.125, .11, t) - .04 * smooth(.15, 1, t), drumShape: 'pointed', drumN: 8, drumH: 1.42, drumR: .84, merlonN: 12, flag: null, niche: null, wallMerlonH: .4, merlonGap: .74, merlonH: .44,
    merlon(g, w, h, d, c, i) { g.with({ p: [0, h / 2 - .02, 0] }, q => { q.box(w * 1.02, h, d, { r: .018, jit: .012, seed: i * 2.1 }); }); },
    slitFill(g, c) { g.set(M.GLASS, .5); K.pane(g, { ...c.m.slit, w: c.m.slit.w * 1.3, h: c.m.slit.h * 1.05, z: .12 }); },
    slit(g, c) { g.set(M.TRIM, .3); K.arch(g, { ...c.m.slit, tw: .11, td: .07, len: .22, seed: 3, r: .025 }); K.slab(g, c.m.slit.w + .26, .09, .14, [0, -.05, .02], {}); },
    towerVariant: i => i % 2,
    roof(g, c) {
      const { kk } = c, y = roofY(c), h = c.m.roofH * kk, k = c.R / 1.3; g.with({ p: [0, y, 0] }, q => {
        q.set(M.ROOF, .5, .85); for (let i = 0; i < NS; i++) q.surf((u, v) => { const [x, z] = plan4(i, u, RE * k * (1 - v * .4), .16); return [x, -.05 - .06 * (1 - (2 * u - 1) ** 2) * 1 + v * .03, z]; }, 8, 1, { flip: true });
        for (let i = 0; i < NS; i++) {
          q.set(M.ROOF, K.hash(i, 4)); q.surf((u, v) => { const r = prf(v) * k, [x, z] = plan4(i, u, r, .16 * (1 - v) ** 1.5 + .02); return [x, h * v - .1 * (1 - v) ** 4 * (1 - (2 * u - 1) ** 2), z]; }, 12, 18, { loc: (u, v) => [(u - .5) * prf(v) * k * 1.42, v * h * 1.15, i] });
          const E = K.sample(u => { const [x, z] = plan4(i, u, RE * k, .16); return [x, -.02 - .1 * (1 - (2 * u - 1) ** 2), z]; }, 10); q.set(M.METAL, .6); q.tube(E, .04, { seg: 5, sub: 1 });
          const a0 = (i - .5) / NS * TAU, at = v => { const r = prf(v) * k; return [Math.sin(a0) * r, h * v + .015, Math.cos(a0) * r]; }; q.tube(K.sample(at, 12), .055, { seg: 5, sub: 1 });
          for (const v of [.2, .36, .52, .68, .84]) q.with({ p: at(v), r: [0, a0, 0] }, z => z.tube([[0, 0, 0], [0, .07, .1], [0, .17, .1], [0, .18, .04]], w => .034 * (1 - w * .5), { seg: 4, sub: 2 }));
          // corner turret, and the iron bracket that carries it
          q.with({ p: [Math.sin(a0) * RE * k * .97, -.06, Math.cos(a0) * RE * k * .97], r: [0, a0, 0] }, z => { z.set(M.METAL, .95); if (Math.cos(a0 + .785) < .9) pricket(z, 1.45, .115); else z.lathe([[.1, -.05], [.12, .05], [.05, .14], [.01, .3]], { seg: 6, crease: 35 }); z.set(M.METAL, .5); z.tube([[0, 0, 0], [0, -.3, -.12], [0, -.62, -.34]], w => .075 * (1 - w * .6), { seg: 5, sub: 2 }); z.lathe([[.005, -.62], [.05, -.52], [.09, -.4], [.06, -.3], [.12, -.1], [.12, .0]], { seg: 6, crease: 40 }); });
        }
        // iron crown: a pierced pyramid between four prickets, then the fleur
        const R = RT * k, H = 1.25 * (.5 + .5 * kk); q.with({ p: [0, h, 0] }, z => {
          z.set(M.METAL, .5); const P = (i, u, v) => { const r = R * (1.12 - .98 * v ** .72), [x, w] = plan4(i, u, r, .03); return [x, v * H, w]; };
          for (let i = 0; i < NS; i++) {
            z.set(M.METAL, .1, .9); z.surf((u, v) => { const p = P(i, u, v); return [p[0] * .86, p[1], p[2] * .86]; }, 2, 6); z.set(M.METAL, .6);
            z.tube([P(i, 0, 0), P(i, .5, .0), P(i, 1, 0)], .06, { seg: 5, sub: 1 }); z.tube([P(i, 0, .2), P(i, .5, .2), P(i, 1, .2)], .024, { seg: 4, sub: 1 }); z.tube(K.sample(v => P(i, 0, v), 7), .045, { seg: 5, sub: 1 });
            z.tube([P(i, 0, .02), P(i, .3, .3), P(i, .5, .55)], .024, { seg: 4, sub: 2 }); z.tube([P(i, 1, .02), P(i, .7, .3), P(i, .5, .55)], .024, { seg: 4, sub: 2 }); z.tube([P(i, .5, .0), P(i, .22, .2), P(i, .1, .42)], .02, { seg: 4, sub: 2 }); z.tube([P(i, .5, .0), P(i, .78, .2), P(i, .9, .42)], .02, { seg: 4, sub: 2 });
            z.with({ p: P(i, 0, 0) }, w => pricket(w, .82, .06)); for (const v of [.4, .62, .82]) { const p = P(i, 0, v), a = (i - .5) / NS * TAU; z.with({ p, r: [0, a, 0] }, w => w.tube([[0, 0, 0], [0, .05, .08], [0, .13, .07]], .025, { seg: 4, sub: 2 })); }
          }
          fleur(z, [0, H * .88, 0], 1.7 * (.6 + .4 * kk), { w: .36, levels: [[.06, .7], [.26, 1.0]] });
        });
        // one dormer, dark lancet
        for (const i of c.idx % 2 ? [1] : []) { const a = i / 4 * TAU + .16, r = prf(.3) * k * .80; q.with({ p: [Math.sin(a) * r, h * .3, Math.cos(a) * r], r: [0, i / 4 * TAU, 0] }, z => { z.set(M.ROOF, .8, .3); z.box(.2, .3, .3, { r: .02 }); for (const s of [-1, 1]) z.with({ p: [s * .07, .2, .03], r: [0, 0, -s * .95] }, w => w.box(.24, .03, .38, { r: .01 })); z.set(M.GLASS, .15); z.with({ p: [0, -.12, .155] }, w => K.pane(w, { shape: 'pointed', w: .1, h: .24 })); }); }
      });
    },
    drum(g, c) { const { R, H, k } = c, r = R * .84, C = TAU * r, n = 8, y = H + .04, h = k.drumH; g.set(M.WALL, .5); carve(g, { u0: 0, u1: C, v0: y, v1: y + h, w0: r - .2, w1: r, wrap: true, step: .24, fine: .055, round: .02, openings: Array.from({ length: n }, (_, i) => ({ u: (i + .5) / n * C, v: y + h * .36, w: .24, h: .62, shape: 'pointed', round: .02 })), map: (u, v, w) => [Math.sin(u / r) * w, v, Math.cos(u / r) * w] }); g.set(M.GLASS, .1, .6); g.lathe([[r - .12, y], [r - .12, y + h]], { seg: 18 }); },
    finial: null,
    gateTrim(g, c) { const z = c.m.gate; g.set(M.TRIM, .55); g.with({ p: [0, 0, .12] }, q => ogee(q, z.w + .62, z.h + .22, .72, .06)); fleur(g, [0, z.h + .8, .12], .62, { w: .2, levels: [[.3, 1]] }); g.set(M.TRIM, .5); K.arch(g, { ...z, tw: .22, td: .16, len: .3, seed: 4 }); g.set(M.TRIM, .4); K.mould(g, { ...z, w: z.w + .5, h: z.h + .28, tw: .09, td: .2 }); g.set(M.TRIM, .3, -1.6); K.arch(g, { ...z, w: z.w - .06, h: z.h - .03, tw: .045, td: .05, len: .42, seed: 8, r: .01 }); },
    winTrim(g, c) { const z = c.m.win; g.set(M.TRIM, .5); K.arch(g, { ...z, tw: .13, td: .1, len: .26, seed: 6 }); K.slab(g, z.w + .36, .12, .18, [0, -.07, .05], {}); g.set(M.TRIM, .3, -1.7); K.arch(g, { ...z, w: z.w - .05, h: z.h - .03, tw: .04, td: .03, len: .24, seed: 9, r: .01 }); K.slab(g, z.w, .05, .16, [0, .02, -.04], {}); },
    winFill(g, c) { const z = c.m.win; for (const s of [1, -1]) g.with({ p: [0, 0, s * .47], r: [0, s < 0 ? PI : 0, 0] }, q => { q.set(M.GLASS, .5); K.pane(q, { ...z, w: z.w * 1.04, h: z.h * 1.02 }); q.set(M.METAL, .4); tracery(q, { ...z, z: .03, r: .032, bar: false }); }); },
    gateFill(g, c) { const z = c.m.gate, d = c.m.gateT / 2 - .22; for (const s of [1, -1]) g.with({ p: [0, 0, s * d], r: [0, s < 0 ? PI : 0, 0] }, q => { q.set(M.GLASS, .5); K.pane(q, { ...z, w: z.w * 1.04, h: z.h * 1.01 }); q.set(M.METAL, .4); tracery(q, { ...z, z: .04, r: .042, bar: false }); }); },
    pilasters: false,
    gateDeco(g, c, o) { // iron spires with a ruby, front and back
      const { m } = c, H = m.gateH; for (const x of [-1, 1]) g.with({ p: [o.u + x * (m.gateW / 2 - .16), H, -m.gateT / 2 + .14] }, q => { q.set(M.TRIM, .6); q.with({ p: [0, .3, 0] }, z => z.box(.42, .74, .42, { r: .02 })); K.slab(q, .5, .1, .5, [0, .7, 0], { r: .02 }); q.set(M.METAL, .5); fleur(q, [0, .72, 0], 1.0, { w: .34, levels: [[.1, .9], [.42, .9]] }); });
      for (const s of [1, -1]) for (const x of [-1, 1]) g.with({ p: [o.u + x * (m.gate.w / 2 + .46), 0, s * (m.gateT / 2 + .1)], r: [0, s < 0 ? PI : 0, 0] }, q => {
        q.set(M.METAL, .5); // a hanging iron lantern-spire bracketed to the pier, long pendant below
        q.lathe([[.005, 1.35], [.05, 1.6], [.03, 1.7], [.14, 2.1], [.1, 2.25], [.13, 2.3], [.13, 2.9], [.2, 2.96], [.2, 3.06], [.13, 3.1], [.13, 3.72], [.22, 3.8], [.22, 3.9], [.12, 4.0], [.04, 4.75]], { seg: 6, crease: 35 }); for (const w of [-1, 1]) { q.tube([[w * .2, 3.0, .05], [w * .2, 3.7, .05], [0, 4.35, .05]], .045, { seg: 5, sub: 1 }); q.tube([[w * .16, 2.2, .05], [w * .24, 2.6, .05], [w * .18, 3.0, .05]], .035, { seg: 4, sub: 2 }); q.with({ p: [w * .2, 3.7, .05] }, z => pricket(z, .55, .04)); }
        fleur(q, [0, H - .1, .02], 1.35, { w: .3, levels: [[.2, 1], [.48, .75]] }); q.set(M.GLOW, .9); q.with({ p: [0, 3.36, .16], s: [.42, .7, .7] }, z => z.gem([[1, 1.3, 1, .1], [-1, 1.3, 1, .1], [1, -1.3, 1, .1], [-1, -1.3, 1, .1], [0, 0, -1, .03]], { bevel: .012, size: 1 }));
        q.set(M.METAL, .5); if (s > 0) chain(q, [x * .08, 2.2, .1], [x * .5, .32, 1.7], .5, { r: .085, w: .024 });
      });
    },
    wallDeco(g, c) {
      const { L, h, t, m } = c, R = rng(c.seed + 4), ops = c.ops, clear = (u, v) => !ops.some(o => { const q = o.kind === 'gate' ? m.gate : m.win, w = o.kind === 'gate' ? m.gateW / 2 + .1 : q.w / 2 + .24; return Math.abs(u - o.u) < w && (o.kind === 'gate' || v > o.v - .2 && v < o.v + q.h + .25); });
      // black briar: hangs from the parapet beside each tower, climbs at the foot
      for (const [u0, s] of [[c.x0 + .75, 1], [c.x1 - .75, -1]]) { const strands = 7; for (let i = 0; i < strands; i++) { const u = u0 + s * i * .17 + R.range(-.05, .05), l = R.range(.7, 2.1) * (1 - Math.abs(i - 3) * .12); g.set(M.TRUNK, .2); const P = [[u, h + .05, t / 2 - .1], [u, h - .1, t / 2 + .08], [u + R.range(-.1, .1), h - l * .5, t / 2 + .06], [u + R.range(-.15, .15), h - l, t / 2 + .05]]; g.tube(P, .017, { seg: 4, sub: 2 }); K.ivy(g, Math.round(l * 9), q => { const e = q() * l; return { p: [u + q.range(-.12, .12), h - e, t / 2 + .08], r: [0, 0, 0] }; }, { R, leaf: .15, hang: PI }); if (i % 2) rose(g, [u + R.range(-.1, .1), h - l * R.range(.3, .9), t / 2 + .12], .11, 0, R); } }
      for (let i = 0; i < L * 1.4; i++) { const u = R.range(c.x0 + .3, c.x1 - .3); if (!clear(u, .4)) continue; const top = R.range(.5, 1.5); K.ivy(g, 10, q => ({ p: [u + q.range(-.2, .2), q() * top, t / 2 + .06 + q() * .06], r: [0, 0, 0] }), { R, leaf: .17 }); if (R() < .6) rose(g, [u, top * R.range(.6, 1), t / 2 + .14], .13, 0, R); }
      for (const [u0, s] of [[c.x0 + .5, 1], [c.x1 - .5, -1]]) { g.set(M.METAL, .5); chain(g, [u0 - s * .1, h - .2, t / 2 + .05], [u0 + s * 1.25, .3, t / 2 + .5], .5, { r: .085, w: .024 }); }
    },
    railMat: M.A, spanMat: M.WALL,
    terrace: terraceOf(.5),
    turfOpt: { droop: .26, out: .14, drip: 1.1 }, cliff(g, c, loop, y1) { // three tiers of broken slabs
      const { land } = c; K.columns(g, loop, { y1, w: [.6, 1.5], flare: .30, bevel: .05, round: .25, drop: .35, split: .5, jit: .06, out: .1, jz: .3, seed: 11 }); if (c.raised) return; g.set(M.ROCK, .5); K.columns(g, loop, { y1, y0: -.75, w: [.45, 1.15], flare: .26, bevel: .045, round: .2, drop: .9, split: .8, jit: .06, out: .52, jz: .3, seed: 47 }); K.columns(g, loop, { y1, y0: -1.7, w: [.35, .9], flare: .3, bevel: .04, round: .2, drop: .55, split: .6, jit: .06, out: .92, jz: .3, seed: 83 });
      const R = rng(9); for (const p of loop) { if (R() < .72) continue; const o = R.range(-.35, .1); g.set(M.ROCK, R()); g.with({ p: [p.x + p.nx * o, land.top(p.x, p.z, 0) - .06, p.z + p.nz * o], r: [R.range(-.2, .2), R() * TAU, R.range(-.2, .2)] }, q => q.stone(R.range(.25, .5), R.range(.12, .26), R.range(.2, .4), { planes: 10, seed: R() * 99, bevel: .03, round: .2 })); }
    },
    dress(g, c) {
      const { land, plan } = c, R = c.rng;
      K.scatter(land, .5, 1, (x, z, d, f, r) => { if (d > -.12 || f < .08 || c.onPath(x, z)) return; if (r() < .75) K.tuft(g, [x, land.top(x, z), z], r.range(.12, .3), 6, r, { w: .04 }); });
      K.scatter(land, 1.15, 2, (x, z, d, f, r, isl) => { if (d > -.45 || f < .3 || c.onPath(x, z, .35)) return; const y = land.top(x, z), q = r(); if (q < (isl ? .35 : .5)) { const s = r.range(.26, .46); K.bush(g, [x, y + s * .5, z], s, { R: r, leaf: .13, n: 60 }); } else if (q < .62 && !isl) { for (let i = 0; i < 4; i++) { const a = r() * TAU; g.set(M.TRUNK, .2); stick(g, [x, y - .05, z], [x + Math.sin(a) * .5, y + r.range(.4, .9), z + Math.cos(a) * .5], .025, r, { taper: .7, wob: .1, seg: 4 }); } } });
      for (const f of plan.W.values()) for (let i = 0; i < f.L * 1.6; i++) { const u = R.range(f.r0 + .2, f.L - f.r1 - .2), p = f.at(u, 0, f.t / 2 + R.range(.3, .8)); if (land.d(p[0], p[2]) > -.2 || c.onPath(p[0], p[2], .15)) continue; const y = land.top(p[0], p[2]), s = R.range(.2, .36); K.bush(g, [p[0], y + s * .4, p[2]], s, { R, leaf: .14, n: 34 }); if (i % 2) rose(g, [p[0], y + s * 1.05, p[2]], .14, f.rot, R, .7); }
      // buttresses stand on the open sides of each tower
      for (const t of plan.s.towers) { const r = plan.tr(t), used = [...plan.W.values()].filter(f => f.A === t || f.B === t).map(f => { const o = f.A === t ? f.B : f.A; return Math.atan2(o.x - t.x, o.z - t.z); }), gap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), pick = []; let n = 0;
        for (const [ax, az, o] of [[-1, 0, 0], [1, 0, 0], [0, -1, .3], [0, 1, 0], [-1, 0, .35], [1, 0, -.35], [0, -1, -.3], [0, 1, .5]]) { if (n >= 3) break; const [dx, dz] = ab(ax, az), a = Math.atan2(dx, dz) + o, tall = az >= 0, d = r + (tall ? 1.15 : .8), x = t.x + Math.sin(a) * d, z = t.z + Math.cos(a) * d; if (used.some(u => gap(u, a) < (ax > 0 ? .9 : .7)) || pick.some(u => gap(u, a) < 1) || land.d(x, z) > -.1 || land.foot(x, z) < .1 || c.onPath(x, z, .3)) continue; pick.push(a); n++; buttress(g, t.x, t.z, a, r * 1.02, land.top(x, z), tall); } }
    },
  },
  glsl: {
    lib: LIB + GL + `
float wH(vec2 w,float d){vec2 q=across(w);float r1=d+(nz(w*.6)-.5)*.4;return nz(q*vec2(.45,1.6)+uTime*vec2(.05,.04))*.09+nz2(q*vec2(1.2,3.4)-uTime*vec2(.05,.07))*.03+sin(r1*10.-uTime*1.6)*exp(-r1*.8)*.012;}`,
    // violet night, after refs/16: a full moon between torn clouds, ruined spires standing in the mist
    sky: SKYL + `
#define MOON vec2(11.2,7.5)
float moonX(float x){return wrX(x-MOON.x);}
vec3 mistC(float x){return mix(${C('#4d4678')},${C('#8a80b4')},exp(-pow(moonX(x)/9.,2.)))*(.9+.2*nz(vec2(x/6.,uTime*.02)));}
float ruins(vec2 q){float d=9.;for(int i=-1;i<=1;i++){vec2 c=wcell(q.x+7.6,19.2,float(i));float h=hash11(c.y*7.3+1.),k=hash11(c.y*3.1+5.);vec2 p=vec2(c.x,q.y);d=min(d,sdSpire(p,.42,2.9+h*1.1,2.3+k));d=min(d,sdSpire(p-vec2(.66,0.),.16,2.6+h,1.2));d=min(d,sdSpire(p+vec2(.62,0.),.13,2.9+k*.6,.9));d=min(d,sdRuin(p-vec2(2.1*sign(k-.5),0.),2.7,2.6,c.y+2.));d=min(d,sdSpire(p-vec2(3.*sign(k-.5),0.),.13,1.5+h,1.));}return d;}
float farTown(vec2 q){float d=9.;for(int i=-1;i<=1;i++){vec2 c=wcell(q.x+1.,8.,float(i));float h=hash11(c.y*5.7+2.),k=hash11(c.y*9.1+3.);vec2 p=vec2(c.x+(h-.5)*2.,q.y);d=min(d,sdSpire(p,.2,3.2+h*1.1,1.5+k*.7));d=min(d,sdRuin(p-vec2(k-.5,0.),2.4,3.6,c.y+11.));}return d;}
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5)return ${C('#2d3a5b')};
 vec2 q=skyQ(uv),d=vec2(moonX(q.x),q.y-MOON.y);float r=length(d),R=2.15,gl=exp(-pow(d.x/8.5,2.)),t=uTime*.004;
 vec3 c=mix(${C('#5b528c')},${C('#2a2549')},smoothstep(3.,12.5,q.y));c=mix(c,${C('#8d80b8')},gl*exp(-r*.13)*.95);
 // stars: a few with a four-point glint
 for(int i=0;i<2;i++){float W=i==0?1.5:4.;vec2 g=vec2(q.x/W,q.y/W),id=floor(g);vec3 h=hash32(vec2(mod(id.x,96./W),id.y)+float(i)*31.);vec2 p=(fract(g)-.2-.6*h.xy)*W;float tw=.7+.3*sin(uTime*(1.+h.x*2.)+h.y*40.),s=i==0?smoothstep(.05,.0,length(p))*step(.45,h.z):(smoothstep(.09,.0,length(p))+.05/(.05+dot(p,p)*160.)*smoothstep(.6,.0,length(p))+smoothstep(.022,.0,min(abs(p.x),abs(p.y)))*smoothstep(.42,.0,length(p))*.8)*step(.5,h.z);c+=vec3(.86,.84,1.)*s*tw*smoothstep(3.6,6.,q.y)*smoothstep(R*1.15,R*2.2,r);}
 // moon disc: maria from low noise, bright rays near the foot
 float mo=smoothstep(R+.035,R-.035,r);{vec2 m=d*.62+vec2(3.3,5.1);float a=pf(m),b=nz2(m*3.1);float ma=smoothstep(.47,.62,a+(b-.5)*.18-d.y*.035);vec3 k=mix(vec3(.86,.79,.86),vec3(.47,.42,.56),ma*.85);k*=.82+.32*nz(m*5.3);float ra=length(d-vec2(.35,-1.35));k+=vec3(.16)*exp(-ra*2.4)*(.6+.8*nz(vec2(atan(d.y+1.35,d.x-.35)*3.,1.)));k*=1.-.22*smoothstep(R*.6,R,r);c=mix(c,k,mo);}
 c+=${C('#a79bd6')}*exp(-max(r-R,0.)*.75)*.30*(1.-mo);
 // torn clouds, lit on the side that faces the moon
 vec2 a=vec2(q.x/6.,q.y*.25)+vec2(t,0.);a+=(vec2(nz(a*2.+3.),nz(a*2.+9.))-.5)*.16;vec2 ld=-normalize(vec2(clamp(d.x,-14.,14.)*smoothstep(47.,30.,abs(d.x)),d.y-.5));float bl=1.-bil(a*3.),n=pf(a)*.86+bl*.16,n2=pf(a+ld*.12)*.86+(1.-bil((a+ld*.05)*3.))*.16,cov=mix(.44,.68,smoothstep(5.,11.5,q.y))-.07*smoothstep(3.,8.,abs(d.x))*smoothstep(10.,6.,q.y);
 float den=smoothstep(cov,cov+.10,n),lit=sat((n-n2)*4.4+.40+gl*.12);vec3 cd=mix(${C('#413a68')},${C('#6f659b')},gl),cl=mix(${C('#7168a0')},${C('#c9bfe2')},gl*exp(-r*.07));
 float mg=smoothstep(4.,11.,d.x)*smoothstep(20.,12.,d.x)+smoothstep(.55,.75,nz(vec2(q.x/6.,4.)))*step(20.,abs(d.x));cd=mix(cd,${C('#563a72')},mg*.8);cl=mix(cl,${C('#8d5f9f')},mg*.75);
 vec3 cc=mix(cd,cl,smoothstep(.15,.9,lit)*(.55+.45*nz(q*vec2(1.,1.2))));c=mix(c,cc,den*mix(.92,.42,mo)*mix(1.,.35,smoothstep(R*1.1,R*.6,r)));
 // far towns, then nearer ruins, each sinking into the mist
 vec3 mi=mistC(q.x);float low=exp(-max(q.y,0.)*.34);c=mix(c,mi*1.05,sat(low*.95));
 c=mix(c,mix(mi*1.02,mix(c,${C('#5f558e')},.85),smoothstep(.2,2.6,q.y)),smoothstep(.05,-.05,farTown(q))*.85);
 c=mix(c,mi,smoothstep(.45,.75,nz(vec2(q.x/6.+t*3.,q.y*.6)))*exp(-abs(q.y-2.2)*.9)*.6);
 c=mix(c,mix(mi*.95,${C('#3f3768')},smoothstep(.1,2.2,q.y)),smoothstep(.045,-.045,ruins(q))*.92);
 float tl=.2+1.5*smoothstep(.30,.7,nz(vec2(q.x/3.,2.)))*(.5+.5*smoothstep(2.,8.,abs(d.x)))+.9*(1.-bil(vec2(q.x*.5,3.)))*nz(vec2(q.x*.5,7.))+.35*nz2(q*2.+5.);c=mix(c,mix(mi*.95,${C('#3a3158')},smoothstep(.0,1.5,q.y)),smoothstep(tl+.18,tl-.14,q.y)*.85);
 float mn=pf(vec2(q.x/6.-t*4.,q.y*.55-t*2.));c=mix(c,mi*1.04,sat(smoothstep(2.4,.0,q.y)*smoothstep(.3,.75,mn)*.9+smoothstep(.9,.0,q.y)));
 return c;}`,
    surface: `
vec3 stone(P p,inout S s,vec2 q,vec2 sz){vec4 b=bricks(q,sz,.75);float n=fb(q*1.5+b.y*7.),g=grain(q*6.);vec3 c=mix(${C('#4c4870')},${C('#aea7bc')},sat(n*1.9+b.y*.3-.62+(nz2(q*2.6+20.)-.5)*.7));c=mix(c,${C('#6d7ca6')},step(.72,hash11(b.y*77.))*.45);c=mix(c,${C('#8d6f9c')},step(.8,hash11(b.y*31.+3.))*.45);c=mix(c,${C('#8a7480')},step(.9,hash11(b.y*13.+5.))*.6);float jw=nz(q*2.3+4.);c*=mix(.62,1.,smoothstep(.0,.022,b.x+(jw-.4)*.02));c=mix(c,${C('#cfc8dc')},smoothstep(.62,.8,fb(q*vec2(1.2,3.)+9.))*.35);c*=.86+.28*g;s.h=smoothstep(0.,.05,b.x)*.014+n*.03;s.rough=.75;return c;}
void surface0(P p,inout S s){vec3 w=p.w;float n=nz3(w*1.3,p.gn),g=gr3(w*6.,p.gn);
 if(p.m==M_WALL||p.m==M_A){vec2 q=faceUV(p.l);if(p.m==M_A)q=vec2(p.l.z,p.l.y);s.alb=stone(p,s,q,vec2(.74,.36));}
 else if(p.m==M_TRIM){s.alb=mix(${C('#79739a')},${C('#bdb7c8')},sat(p.tint*.5+n*.7-.1))*(.85+.3*g);s.h=n*.04;s.rough=.7;}
 else if(p.m==M_ROOF){vec4 b=bricks(p.l.xy+vec2(p.l.z*3.7,0.),vec2(.25,.17),.35);float r=hash11(b.y*57.+p.l.z);s.alb=mix(${C('#4a2f70')},${C('#8d62ae')},sat(r*.45+n*.8-.25));s.alb=mix(s.alb,${C('#5a4a8c')},step(.8,b.y)*.6);s.alb*=mix(.5,1.,smoothstep(.0,.025,b.x))*mix(.7,1.1,sat(b.w*.5+.5));s.h=(smoothstep(0.,.04,b.x)*.03-b.w*.018);s.rough=.42;s.alb*=1.-.7*p.aux;}
 else if(p.m==M_METAL){s.alb=mix(${C('#17151d')},${C('#2c2933')},n);s.alb=mix(s.alb,${C('#5c5670')},step(.9,p.tint)*.8);s.alb*=1.-.8*p.aux;s.metal=0.;s.rough=.4;s.spec=vec3(.07);s.env=.35;}
 // leaded glass, after glsl-studies construction/11: irregular quarries, dark cames, light from behind
 else if(p.m==M_GLASS){vec4 v=voro(p.l.xy*vec2(9.5,7.)+3.);float lead=smoothstep(.0,.09,v.y),r=hash12(v.zw+5.);float sw=fb(p.l.xy*vec2(3.5,2.)+7.);vec3 c=mix(${C('#8a0210')},${C('#fb1820')},sat(sw*1.9-.45+(r-.5)*.5));c=mix(c,${C('#ff4a40')},smoothstep(.62,.78,sw+(r-.5)*.2)*.7);float fl=.9+.1*sin(uTime*2.3+w.x*2.)*sin(uTime*3.7+w.y);s.alb=${C('#200208')};s.emi=c*mix(.25,1.,lead)*1.25*(1.-.75*p.aux)*fl*(.75+.5*nz(p.l.xy*2.+uTime*.1));s.rough=.3;}
 else if(p.m==M_GLOW){s.alb=${C('#7a0510')};s.emi=${C('#ff2433')}*1.1;s.rough=.15;}
 else if(p.m==M_PATH){bool dk=abs(p.tint-.5)<1e-4&&p.l.z>-2.&&abs(p.l.x)<1.2;if(dk){vec4 b=bricks(p.l.zx+vec2(0.,.1),vec2(.62,.47),.9);s.alb=mix(${C('#6d6788')},${C('#aba4b8')},sat(b.y*.55+n*.7-.15))*(.85+.3*g);s.alb*=mix(.45,1.,smoothstep(.0,.035,b.x));s.h=smoothstep(0.,.06,b.x)*.03;}else s.alb=mix(${C('#4a4560')},${C('#837d95')},sat(p.tint*.6+n*.5-.1));s.rough=.6;}
 else if(p.m==M_ROCK){float f=fb(tri2(w,p.gn)*1.1),st=nz(vec2(dot(w.xz,vec2(.7,.7))*2.4,w.y*.5));float st2=nz2(vec2(dot(w.xz,vec2(.7,.7))*4.+f*2.,w.y*1.3));s.alb=mix(${C('#2a262e')},${C('#8f8482')},sat(f*1.5+st*.5+st2*.45+p.tint*.4-1.0))*(.75+.5*g);s.alb=mix(s.alb,${C('#4a4a3c')},smoothstep(.6,.85,p.gn.y+n*.4)*.7);s.alb=mix(s.alb,${C('#1a1c30')},smoothstep(.8,0.,w.y-uWater)*.65);s.h=f*.12+st*.05;s.rough=.7;}
 else if(p.m==M_GROUND){float f=fb(w.xz*1.7),ff=nz2(w.xz*vec2(5.,5.)+f*3.);s.alb=mix(${C('#201f1c')},${C('#6b6455')},sat(f*1.7-.55+ff*.5));s.alb=mix(s.alb,${C('#8a8078')},smoothstep(.60,.72,nz(w.xz*1.9+31.))*.55);s.alb=mix(s.alb,${C('#4c4453')},smoothstep(.55,.7,nz(w.xz*1.2+7.))*.6);s.h=grain(w.xz*4.)*.03;}
 else if(p.m==M_LEAF){s.alb=mix(${C('#1c221f')},${C('#59644c')},sat(p.tint*.8+p.l.y*.2));s.alb*=1.-.6*p.aux;s.sss=.3;s.rough=.4;}
 else if(p.m==M_B){s.alb=mix(${C('#241423')},${C('#6a4058')},sat(p.tint+p.l.y*.35));s.rough=.4;s.sss=.2;}
 else if(p.m==M_TRUNK){s.alb=${C('#1c1720')};}
 else if(p.m==M_WATER){vec2 sh=shore(w.xz);float e=.08;float h0=wH(w.xz,sh.y),hx=wH(w.xz+vec2(e,0),shore(w.xz+vec2(e,0)).y),hz=wH(w.xz+vec2(0,e),shore(w.xz+vec2(0,e)).y);s.n=normalize(vec3((h0-hx)/e,1.,(h0-hz)/e));s.alb=vec3(0);}
}
void surface(P p,inout S s){surface0(p,s);
 float red=p.aux<0.?-p.aux:0.;if(p.m==M_PATH&&abs(p.tint-.5)<1e-4&&p.l.z>-2.5&&abs(p.l.x)<1.2)red=max(red,3.4*exp(-max(p.l.z-.2,0.)*1.05));if(p.m==M_A)red=max(red,1.0*exp(-max(p.l.z,0.)*1.1)*step(.2,p.gn.y+.9));
 s.emi+=(s.alb+.05)*${C('#ff241c')}*red*1.25;}`,
    shade: `vec3 shade(P p,inout S s){
 if(p.m==M_WATER){vec2 sh=shore(p.w.xz);vec2 d=s.n.xz;vec2 q=across(p.w.xz);
  float a=nz(q*vec2(.11,.19)+2.),b=nz2(q*vec2(.30,.75)+uTime*.02),st=nz(q*vec2(1.1,5.)+a*3.);
  vec3 c=mix(${C('#2a3656')},${C('#36486b')},sat(a*1.4-.25+b*.3));c*=.93+.14*st;c=mix(c,${C('#3a6286')},smoothstep(7.,.3,sh.y)*smoothstep(.42,.66,a*.55+b*.5)*.85);
  c*=mix(.50,1.,p.sh);vec3 m=mirror(d*vec2(.10,.20));float red=sat(m.r*1.5-m.b*2.2);float ms=smoothstep(.012,.05,distance(m,${C('#2d3a5b')}));c=mix(c,c*.20+m*vec3(.20,.21,.26),ms*.95*mix(.55,1.,smoothstep(.2,.6,b+.12)));c+=vec3(1.,.10,.13)*m.r*red*1.5;
  float fo=surf(p.w.xz,sh.x,.10);float rg=0.;for(int i=0;i<3;i++){float k=.42+float(i)*.42+nz(p.w.xz*.7+float(i)*9.)*.5;rg+=smoothstep(.055,.0,abs(sh.y-k))*smoothstep(.50,.66,nz(p.w.xz*.55+float(i)*5.))*(1.-float(i)*.25);}
  c=mix(c,${C('#a9b9dc')},sat(fo*.5*smoothstep(.3,.6,nz(p.w.xz*1.7))+rg*.32)*mix(.45,1.,p.sh));
  c+=${C('#7f93c4')}*dashes(q,vec2(.45,2.4),.70)*.25*p.sh*smoothstep(6.,2.,sh.x);
  // at the low view: moon road, then the far water dissolves into the mist
  float hz=toHz(),lv=smoothstep(.54,.36,p.V.y),fr=mix(2.2,5.5,lv);vec2 sq=skyQ(gl_FragCoord.xy/uRes);if(lv>0.||hz<fr){float mx=moonX(sq.x)/(1.+hz*.15),g=exp(-mx*mx);float w1=nz(q*vec2(.8,2.6)+uTime*vec2(.03,.06)),w2=nz2(q*vec2(1.7,5.2)-uTime*vec2(.05,.04));float sp=smoothstep(.56,.70,w1*.55+w2*.45+g*.09);
   c=mix(c,c*vec3(1.12,.92,1.10),lv);c+=(${C('#a79ccb')}*g*.16+${C('#e4dcf4')}*sp*g*1.1+${C('#8f86b8')}*sp*.16*exp(-mx*mx*.12))*lv*mix(.35,1.,p.sh)*(1.-ms*.7);c=mix(c,mistC(sq.x)*(1.03+.2*(w1-.5)*smoothstep(0.,2.,hz)),pow(smoothstep(fr,0.,hz),1.6)*max(lv,smoothstep(1.05,.96,uView.y)));}
  return c;}
s.n=offAxis(s.n,p.V);vec3 c=shadeBase(p,s);
 if(p.m==M_METAL)c+=${C('#8f8ab0')}*pow(1.-sat(dot(s.n,p.V)),3.)*.16*p.sh;
 return c;}`,
    haze: `vec3 haze(vec3 c,P p){return c;}`,
    // violet ground mist, marched through a low slab between the lens and the scene
    finish: CAV + `
/// noise at a fixed level: the jittered march would otherwise ask for wide anisotropic reads
float ml_(vec2 p){return textureLod(tNoise,p*.0625,2.).r;}
float ml2_(vec2 p){return textureLod(tNoise,p*.0625+vec2(.37,.61),2.).g;}
vec3 finish(vec2 uv){vec3 c=mix(sample_(uv),textureLod(tRaw,uv,0.).rgb,.35);vec3 rd=worldAt(uv),fw=worldAt(vec2(.5));float zz=min(zAt(uv),uFocus+60.);vec3 fo=uCam+fw*uFocus;
 float tEnd=zz/max(dot(rd,fw),.2);float y1=2.4,y0=-2.3;float ta=(y1-uCam.y)/min(rd.y,-.01),tb=min((y0-uCam.y)/min(rd.y,-.01),tEnd);float acc=0.;
 if(tb>ta){for(int i=0;i<13;i++){float t=mix(ta,tb,(float(i)+fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))))/13.);vec3 w=uCam+rd*t;vec2 q=w.xz+vec2(uTime*.12,-uTime*.05);q+=2.2*(vec2(ml_(q*.17+vec2(3.,w.y*.2)),ml_(q*.17+vec2(w.y*.2,11.)))-.5);float n=ml_(q*.26+vec2(w.y*.30,-w.y*.34))*.62+(1.-abs(ml2_(q*.62+vec2(w.y*.7,-w.y*.6))*2.-1.))*.27+(1.-abs(ml_(q*1.7+w.y*1.3)*2.-1.))*.11;float r=length(w.xz-fo.xz-vec2(0.,1.));float ring=smoothstep(3.5,8.,r)*smoothstep(16.5,9.5,r);acc+=smoothstep(.55,.76,n)*ring*mix(2.0,.55,smoothstep(1.,7.,dot(w.xz-fo.xz,-normalize(fw.xz))))*exp(-(w.y+2.3)*.5)*(tb-ta)/13.;}}
 acc=1.-exp(-acc*.85);c=mix(c,mix(${S('#51447c')},${S('#7a70a8')},acc),acc*.68);
 vec2 a=uv-.5;c*=1.-smoothstep(.2,.75,length(a))*.28;float br=bristle(uv,2.0,.11);c*=.94+.12*br;c+=(paperH(uv*uRes/uS)-.35)*.02;vec2 cv=cavity(uv,1.6);int id=idAt(uv);if(id!=${M.WATER}&&id!=${M.GLASS}&&id!=${M.GLOW}){float lu=luma(c);float k=nz(uv*uRes/uS*.22);c+=${S('#cfc8ea')}*smoothstep(.06,.9,cv.x)*(.03+lu*.5)*(.35+.9*k)*(id==${M.LEAF}||id==${M.GROUND}?.15:1.);c*=1.-smoothstep(.12,.7,cv.y)*.5;}c=contrast(satu(c,.90),1.16,.29);return c;}`,
  },
});
