import { C, S } from '../render/common.glsl.js';
import { defineStyle, DEFAULT } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { LIB } from './_glsl.js';
import { SKYKIT, wallFeet } from './_e_lib.js';
import { rpath, frame, bar, railing, ladder, crate, cloudBank, turfAux } from './_gg_lib.js';
const { M, TAU, PI, clamp, mix, rng, polar, ring } = K;
// WALL orange panel, TRIM grey steel, ROOF radome, WOOD walkway, METAL dark steel, A pale cabinet, B yellow rail, C steel door, D concrete, E white liner,
// FLOWER dry grass, LEAF frosted twigs, GLOW lamp, FX sea mist

const RT = 1.185; // tower girth over metrics.towerR
const at = (a, r, y) => ({ p: polar(a, r, y), r: [0, a, 0] });
/** Curved steel door with a frame, on a drum of radius r. */
function door(g, a, r, w = .52, h = 1.12) {
  g.with(at(a, r - .02, .1), q => { q.set(M.METAL, .5); q.with({ p: [0, 0, .03] }, z => frame(z, w, h, .06, .13, { r: .05, foot: true, bevel: .015 })); q.set(M.C, .4); K.slab(q, w, h, .06, [0, h / 2, .035], { r: .015, jit: 0 }); q.set(M.C, .15); K.slab(q, w * .74, h * .3, .03, [0, h * .72, .065], { r: .01, jit: 0 }); K.slab(q, w * .74, h * .3, .03, [0, h * .3, .065], { r: .01, jit: 0 }); q.set(M.METAL, .8); bar(q, [w * .32, h * .5, .1], [w * .18, h * .5, .1], .018, 5); });
}
/** Wall lamp: a hooded tube light. */
function lamp(g, w = .5) { g.set(M.METAL, .2); K.slab(g, w + .1, .1, .16, [0, .07, .08], { r: .03, jit: 0 }); g.set(M.GLOW, .5); K.slab(g, w * .9, .085, .12, [0, .0, .15], { r: .035, jit: 0 }); }
/** Frosted shrub: a bundle of forked twigs thick with rime. */
function frost(g, p, r, R, o = {}) {
  const n = Math.round((o.n ?? 42) * (r / .4) ** .9); g.soft = [...g.world([p[0], p[1] - r * .25, p[2]]), .72];
  if (!o.bare) { g.set(M.LEAF, .30, .62); g.with({ p: [p[0], p[1] + r * .32, p[2]] }, q => q.rock(r * .60, r * .54, r * .60, { seed: R() * 90, k: .1, noise: .3, seg: 9, planes: 9 })); }
  for (let i = 0; i < n; i++) {
    const y = 1 - .98 * (i + .5) / n, a = i * 2.39996 + R() * .7, k = Math.sqrt(1 - y * y), L = r * R.range(.80, 1.12), d = [Math.sin(a) * k * .94, y * .90 + .16, Math.cos(a) * k * .94], P = t => [p[0] + d[0] * L * t, p[1] + d[1] * L * t + .10 * r * Math.sin(t * 3), p[2] + d[2] * L * t], tn = R(); g.set(M.LEAF, tn, .5, 0);
    g.tube([P(.3), P(.7), P(1)], t => .020 * (1.1 - t * .6) * (r > .7 ? 1.6 : 1), { seg: 3, sub: 1, cap: false, auxFn: t => .60 * (1 - t) });
    const m = o.twigs ?? 10; for (let j = 0; j < m; j++) { const t = .46 + .58 * (j + R()) / m, q = P(t), l = r * R.range(.13, .23), b = a + R.range(-1.9, 1.9); g.set(M.LEAF, clamp(tn * .3 + t * .75), .50 * (1 - t), 0); g.with({ p: q, r: [Math.acos(clamp(d[1], -1, 1)) * R.range(.3, 1) + R.range(-.45, .35), b, R() * 3] }, z => z.leaf(l * .24, l, { bend: R.range(-.3, .3), cup: .8, nv: 1, nu: 2, shape: v => v < .5 ? 1.1 : .35 })); }
  }
  g.soft = null;
}
const dryTuft = (g, p, h, R) => K.tuft(g, p, h, 7, R, { mat: M.FLOWER, w: .035 });

export default defineStyle({
  id: 'arctic', n: 37, name: 'Arctic station', blurb: 'An orange research post with white radomes, on black basalt in a cold green sea.', accent: '#3fd8ff', chrome: { bg: '#dfe7ee', ink: '#22303c', hi: '#d9661c' },
  horizon: 15.8, glass: ['FX'],
  sun: { az: -133, el: 35, color: '#fff1dc', int: 1.75, soft: .0011 }, amb: { sky: '#8d98ab', gnd: '#5a5654', k: 1 }, exposure: 1, tone: 'none',
  post: { ao: { r: .8, k: 1.15, tint: '#0c1220' }, mirror: true, bloom: .16, bloomTh: 1.0 },
  land: { rough: .12, dome: .1 },
  metrics: { towerH: 6.3, roofH: 1.95, parapet: .25, gate: { w: 1.42, h: 2.35, shape: 'rect' }, win: { w: 2.0, h: 1.48, shape: 'rect' }, slit: { w: .3, h: .52, shape: 'round' }, bridgeW: 2.0 },
  kit: {
    prof: () => RT, bodyStep: .2, bodyV: .5, eave: 1.0, drumH: 1.12, ringOut: RT, ringH: .1, stringcourse: false, winSplay: 0, corbelMat: M.TRIM,
    // ---- towers
    towerFoot(g, c) { // round kerbed platform
      const r = c.R * RT; g.set(M.WOOD, .4, 0); g.lathe([[r - .05, .1], [r + .42, .1]].reverse(), { seg: 44 }); g.set(M.D, .5); g.lathe(K.fillet([[r + .4, .06], [r + .4, .2], [r + .56, .2], [r + .58, -.5]].reverse(), .03, 2), { seg: 48, vy: true, crease: 35 });
      for (const a of [-1.15, .05]) { g.set(M.TRIM, .4); g.with(at(a, r + .52, .02), q => K.slab(q, .3, .34, .12, [0, 0, .04], { r: .02, jit: 0 })); }
    },
    towerDeco(g, c) {
      const r = c.R * RT, H = c.H, y1 = H - .74; const hoop = (y, w, m, t = .5) => { g.set(m, t); g.tube(Array.from({ length: 40 }, (_, i) => polar(i / 40 * TAU, r + w * 1.1 + .012, y)), w, { seg: 6, sub: 1, closed: true }); };
      hoop(y1, .040, M.METAL, .5); hoop(y1 - .095, .026, M.METAL, .3); hoop(y1 + .075, .014, M.METAL, .6); hoop(H * .235 + .1, .021, M.METAL, .6);
      ring(g, 9, r + .03, y1 - .05, q => { q.set(M.METAL, .2); K.slab(q, .07, .24, .12, [0, 0, .02], { r: .015, jit: 0 }); });
      const clear = (a, y, w = .4, h = .8) => !c.ops.some(o => { const d = Math.atan2(Math.sin(o.s * TAU - a), Math.cos(o.s * TAU - a)), z = c.plan.size(o); return Math.abs(d) * r < z.w / 2 + w && y < o.v + z.h + .3 && y + h > o.v - .3; });
      const pipe = (a, y, z, w, tn) => { g.set(M.METAL, tn); g.tube([polar(a, r + .045, y), polar(a, r + .045, y - .12), polar(a + .012, r + .035, (y + z) / 2), polar(a, r + .045, z + .1), polar(a, r + .02, z)], w, { seg: 5, sub: 2 }); g.set(M.METAL, .25); for (let q = z + .4; q < y - .2; q += .9) g.with(at(a, r + .02, q), e => K.slab(e, w * 5.5, .05, .06, [0, 0, 0], { r: .008, jit: 0 })); };
      for (const [a, z, w, tn] of [[-.50, H * .235 + .16, .016, .55], [-.46, H * .55, .012, .3], [.40, .15, .020, .45], [.445, .15, .013, .25], [-1.42, .1, .017, .5], [1.35, .1, .02, .4], [2.6, .1, .02, .5]]) if (clear(a, z, .16, y1 - z)) pipe(a, y1 - .08, z, w, tn);
      if (clear(-.66, 0, .4, 1.2)) door(g, -.66, r); if (clear(.06, 0, .4, 1.2)) door(g, .06, r, .46);
      for (const [a, y, w, h] of [[-1.28, H - 1.35, .24, .22], [-.02, H - 1.32, .26, .2], [-1.6, H * .52, .14, .26], [-1.2, .5, .1, .14]]) if (clear(a, y)) g.with(at(a, r, y), q => { q.set(M.METAL, .55); K.slab(q, w, h, .16, [0, 0, .07], { r: .025, jit: 0 }); q.set(M.A, .3); K.slab(q, w * .7, h * .6, .03, [0, .01, .15], { r: .01, jit: 0 }); });
      for (const [a, y, w, h, t] of [[-.35, H * .42, .16, .1, .9], [-1.02, H * .3, .12, .07, .7], [.32, H * .3, .18, .5, .1]]) if (clear(a, y, .2, .5)) g.with(at(a, r + .012, y), q => { q.set(t > .5 ? M.E : M.WALL, t > .5 ? t : .12); K.slab(q, w, h, .02, [0, 0, 0], { r: .008, jit: 0 }); });
      // caged ladder, base to deck
      let lh = H - .85; for (const f of c.plan.W.values()) for (const [p, d] of [[f.at(0, 0, 0), 1], [f.at(f.L, 0, 0), -1]]) if (c.t && Math.hypot(p[0] - c.t.x, p[2] - c.t.z) < r + .8 && Math.abs(Math.atan2(Math.sin(Math.atan2(f.ux * d, f.uz * d) - .8), Math.cos(Math.atan2(f.ux * d, f.uz * d) - .8))) < 1.1) lh = Math.min(lh, f.h + .1);
      g.with({ p: polar(.76, r + .10, .1), r: [0, .02, 0] }, q => { q.set(M.METAL, .02); ladder(q, lh, .27, { z: .05, r: .021 }); }); g.set(M.METAL, .1); for (let y = .7; y < lh; y += 1.1) bar(g, polar(.76, r - .05, y), polar(.76, r + .14, y), .018, 4);
      g.set(M.METAL, .3); for (let i = 0; i < c.ops.length; i++) { const o = c.ops[i], a = o.s * TAU; if (o.v > 1.4) g.tube([polar(a, r + .05, o.v - .1), polar(a + .02, r + .06, o.v - .3), polar(a - .05, r + .05, o.v - .42)], .018, { seg: 5, sub: 3 }); }
    },
    slit(g, c) { const z = c.m.slit; g.set(M.METAL, .85); K.arch(g, { ...z, tw: .07, td: .16, sink: .04, n: 15, gap: 0, jit: 0, jz: 0, r: .02 }); K.slab(g, z.w + .14, .07, .2, [0, -.03, .04], { r: .02, jit: 0 }); g.set(M.METAL, .2); K.slab(g, .16, .12, .16, [0, -.13, .05], { r: .03, jit: 0 }); },
    slitFill(g, c) { g.set(M.GLASS, .2); K.pane(g, { shape: c.m.slit.shape, w: c.m.slit.w * 1.5, h: c.m.slit.h * 1.1, z: .16 }); },
    corbels(g, c) { // rounded orange shoulder up to the deck
      const { R, H } = c, r = R * RT; g.set(M.WALL, .75); g.lathe([[r - .1, H - .72], [r + .03, H - .64], [r + .045, H - .5], [r + .04, H - .30], [r, H - .16], [r - .07, H - .05], [r - .16, H + .005], [r - .19, H - .06]], { seg: 52, vy: true, crease: 75 });
      if (!c.mini) for (const a of [-1.05, -.25, 1.2, 2.6]) g.with(at(a, r - .02, H - .16), q => q.with({ r: [-.95, 0, 0] }, z => { z.set(M.A, .4); K.slab(z, .2, .05, .13, [0, .05, 0], { r: .015, jit: 0 }); }));
    },
    parapet(g, c) {
      const { R, H } = c, r = R * RT - .18; g.set(M.WOOD, .6); g.lathe([[.02, H + .02], [r, H + .02]].reverse(), { seg: 44 }); g.set(M.TRIM, .4); g.lathe(K.fillet([[r - .05, H], [r - .05, H + .09], [r + .03, H + .09], [r + .03, H - .05]].reverse(), .015, 1), { seg: 44, crease: 40 });
      g.set(M.METAL, .75); const n = Math.max(8, Math.round(26 * r / 1.42)); railing(g, Array.from({ length: n }, (_, i) => polar((i + .5) / n * TAU, r - .02, H + .06)), .36, { closed: true, r: .0185, rails: [1, .5], sub: 1 });
    },
    drum(g, c) { // lattice stand
      const { R, H, k } = c, h = k.drumH, r0 = R * .52, r1 = R * .40, y0 = H + .03, y1 = H + h - .06, n = 6, P = (i, y, r) => polar(i / n * TAU + .32, r, y); g.set(M.E, .25);
      for (let i = 0; i < n; i++) { bar(g, P(i, y0, r0), P(i, y1, r1), .040, 6); bar(g, P(i, y0 + .03, r0), P(i + 1, y0 + .03, r0), .034, 5); bar(g, P(i, y1 - .16, r1 + .02), P(i + 1, y1 - .16, r1 + .02), .024, 5); bar(g, P(i, y0 + .04, r0), P(i + 1, y1 - .17, r1), .025, 5); bar(g, P(i + 1, y0 + .04, r0), P(i, y1 - .17, r1), .025, 5); }
      g.set(M.METAL, .4); g.lathe([[.02, y0 + .62], [r1 * .3, y0 + .62], [r1 * .3, y1], [.02, y1]], { seg: 12, crease: 30 }); g.set(M.TRIM, .7); g.lathe(K.fillet([[.02, y1 - .02], [r1 + .02, y1 - .02], [R * .46, y1 + .02], [R * .46, y1 + .075], [.02, y1 + .075]], .012, 1), { seg: 30, crease: 40 });
    },
    roof(g, c) { // radome. A turret or spire gets a small one on a short collar.
      const { R, H, k, kk } = c, y = H + k.drumH + .02; const r = c.mini ? R * .82 : R * .625, up = c.mini ? .12 : 0; if (c.mini) { g.set(M.TRIM, .6); g.lathe([[R * 1.0, y - .06], [R * 1.0, y + .06], [R * .55, y + .12], [R * .55, y + .3], [.02, y + .3]], { seg: 22, crease: 30 }); }
      g.set(M.ROOF, .5); g.with({ p: [0, y + r * .9 + up, 0] }, q => q.ball(r, { seg: 40 })); if (c.mini) return; g.set(M.METAL, .5); g.lathe([[.085, y + r * 1.88], [.085, y + r * 1.93], [.03, y + r * 1.94], [.02, y + r * 1.94 + .06], [.004, y + r * 1.94 + .07]], { seg: 10, crease: 40 });
    },
    finial(g, c) { if (c.mini) return; const r = c.R * RT - .16, y = c.H; g.with(at(-2.0 + .6 * (c.idx % 2) * 4.4, r, y), q => { q.set(M.METAL, .6); K.slab(q, .1, .3, .1, [0, .2, 0], { r: .02, jit: 0 }); bar(q, [0, .3, 0], [0, 1.15, 0], .022, 5); q.set(M.A, .8); bar(q, [0, .7, 0], [0, 1.45, 0], .013, 4); q.set(M.METAL, .4); bar(q, [-.09, .95, 0], [.09, .95, 0], .012, 4); }); },
    flag: null, topDeco: null,
    // ---- wall: orange lips either side of a grey walkway
    battlement(g, c, a, b, s) {
      const { h, t } = c, L = b - a, z = s * (t / 2 - .08); g.set(M.WALL, .7); g.with({ p: [(a + b) / 2, h - .16, z] }, q => q.box(L, .52, .2, { r: .06, div: [Math.ceil(L / .8), 0, 0], loc: [(a + b) / 2, h - .16, z] }));
      if (s > 0) { const n = Math.max(1, Math.round(L / .72)); g.set(M.METAL, .75); railing(g, K.sample(i => [mix(a + .08, b - .08, i), h + .06, z - .04], n), .28, { r: .0165, rails: [1] }); }
    },
    wallDeco(g, c) {
      const { h, t, m } = c, R = c.rng, hit = (u, w, y0 = 0, y1 = 9) => c.ops.some(o => { const z = c.plan.size(o), g = o.kind === 'gate', hw = g ? m.gateW / 2 + .1 + (z.w - m.gate.w) / 2 : z.w / 2 + .16; return Math.abs(o.u - u) < hw + w && (g || (y0 < o.v + z.h + .15 && y1 > o.v - .15)); });
      for (const [a, b] of c.runs) { g.set(M.WOOD, .5); K.slab(g, b - a, .06, t - .3, [(a + b) / 2, h - .2, 0], { r: .01, jit: 0, loc: [(a + b) / 2, 0, 0] }); }
      for (const s of [1, -1]) g.with({ r: [0, s < 0 ? PI : 0, 0] }, q => { const X = u => s < 0 ? -u : u;
        for (const [a, b] of c.runs) { const a0 = a + .18, b0 = b - .18, y = h - .92, z = t / 2 + .07; if (b0 - a0 < .8) continue;
          q.set(M.METAL, .35); q.tube([[X(a0), y, z - .12], [X(a0 + .06), y, z], [X(b0 - .06), y, z], [X(b0), y, z - .12]], .045, { seg: 7, sub: 2 }); q.tube([[X(a0 + .02), y - .1, z - .12], [X(a0 + .08), y - .1, z - .01], [X(b0 - .08), y - .1, z - .01], [X(b0 - .02), y - .1, z - .12]], .024, { seg: 5, sub: 2 });
          for (let u = a0 + .35; u < b0 - .1; u += .95) { q.set(M.METAL, .15); K.slab(q, .1, .24, .13, [X(u), y - .04, z - .02], { r: .02, jit: 0 }); } const e = b0 - .42; q.set(M.METAL, .2); K.slab(q, .3, .2, .17, [X(e), y, z], { r: .04, jit: 0 }); q.tube([[X(e - .14), y - .06, z + .03], [X(e - .2), y - .36, z + .06], [X(e - .02), y - .44, z + .05], [X(e + .14), y - .28, z + .04], [X(e + .12), y - .04, z + .02]], .016, { seg: 4, sub: 4 });
          const u0 = (a0 + b0) / 2 - .1; q.with({ p: [X(u0 + .1), h - 1.13, t / 2 + .02] }, z => lamp(z, .42));
          // cabinets, units and cables along the foot
          let u = a0 + .12; const kinds = s > 0 ? [0, 1, 2, 3, 0, 4] : [1, 0, 2]; let k = c.seed + (a > c.runs[0][0] ? 2 : 0); if (s > 0 && a < c.x0 + .1) u += .4; while (u < b0 - .2) { const kind = kinds[k++ % kinds.length], w = [.5, .62, .44, .56, .5, .4][kind], hh = [.44, .4, .34, .52, .46, .3][kind]; if (R() < .18) { u += .35; continue; } if (!hit(u + w / 2, w / 2, 0, hh)) q.with({ p: [X(u + w / 2), -.02, t / 2 + .3 + R.range(0, .1)], r: [0, R.range(-.05, .05), 0] }, z => { crate(z, w, hh, .42, { tint: kind === 4 ? 0 : R.range(.35, .9), fan: kind === 3, mat: kind === 4 ? M.WALL : M.A }); if (kind === 0) z.with({ p: [0, hh, 0] }, v => crate(v, w * .96, hh * .9, .4, { tint: .85 })); }); u += w + R.range(.06, .3); }
          if (s > 0 && a < c.x0 + .1 && !hit(a0 + .16, .2)) q.with({ p: [a0 + .16, 0, t / 2] }, z => { z.set(M.METAL, .2); ladder(z, h + .25, .32, { r: .018, z: .14 }); });
          const uc = b0 - .5; if (!hit(uc, .2, .8, 2.2)) { q.set(M.METAL, .3); for (const d of [0, .13]) q.tube([[X(uc + d), y - .06, z], [X(uc + d * 1.4 + .05), y - .7, z + .02], [X(uc - .08 + d * .6), y - 1.4, z], [X(uc + d), .35, z + .06]], .016, { seg: 4, sub: 4 }); q.set(M.A, .8); K.slab(q, .34, .42, .2, [X(uc - .28), 1.3, t / 2 + .08], { r: .04, jit: 0 }); }
          if (!hit(a0 + .3, .2, 1.4, 1.8)) { q.set(M.E, .8); K.slab(q, .2, .12, .02, [X(a0 + .3), 1.6, t / 2 + .01], { r: .005, jit: 0 }); }
        } });
    },
    pilasters: false, niche: null, gateMerlons: 0,
    gatehouse(g, c, o) {
      const { m } = c, w = m.gateW, T = m.gateT, H = m.gateH, z = m.gate; g.set(M.WALL, .5);
      // body with a recessed blind arch, a roof well and rounded shoulders
      const ops = [{ u: o.u, v: -.6, w: z.w, h: z.h + .6, shape: 'rect', round: .03 }]; if (H - z.h > 1.9) ops.push({ u: o.u, v: z.h + .58, w: .86, h: .56, shape: 'round', round: .02, depth: .06 }); const f = [[o.u, 0]];
      DEFAULT.wall; K; carveBox(g, o.u, w, H, T, ops);
      g.set(M.WALL, .8); for (const [L, r, off] of [[w + .06, 0, T / 2 - .10], [w + .06, PI, T / 2 - .10], [T + .06, PI / 2, w / 2 - .10], [T + .06, -PI / 2, w / 2 - .10]]) g.with({ p: [o.u, 0, 0], r: [0, r, 0] }, q => q.with({ p: [0, H - .42, off] }, b => b.box(L, .95, .25, { r: .07, div: [3, 0, 0], loc: [o.u + r, H - .4, off] }))); g.set(M.WOOD, .55); K.slab(g, w - .3, .06, T - .3, [o.u, H - .22, 0], { r: .01, jit: 0, loc: [o.u, 0, 0] }); g.set(M.A, .75); K.slab(g, .42, .2, .36, [o.u - .55, H - .10, .12], { r: .03, jit: 0 }); g.set(M.METAL, .7); K.slab(g, .62, .05, .34, [o.u + .45, H - .17, -.18], { r: .015, jit: 0 });
      for (const s of [1, -1]) for (const x of [-1, 1]) { const u = o.u + x * (w / 2 - .02), h = Math.min(H - .75, H * .83); g.set(M.WALL, .6); K.slab(g, .5, h + .2, .44, [u, h / 2 - .1, s * (T / 2 + .1)], { r: .06, jit: 0, div: [0, 6, 0], loc: [u, h / 2, s] }); g.set(M.TRIM, .75); K.slab(g, .56, .12, .5, [u, h + .02, s * (T / 2 + .1)], { r: .025, jit: 0 }); K.slab(g, .44, .1, .38, [u, h + .1, s * (T / 2 + .1)], { r: .03, jit: 0 }); if (s > 0) { g.set(M.E, .9); K.slab(g, .16, x > 0 ? .26 : .14, .02, [u, 1.5, T / 2 + .325], { r: .005, jit: 0 }); g.set(M.METAL, .3); K.slab(g, .07, .09, .05, [u + .1, 2.6, T / 2 + .34], { r: .01, jit: 0 }); } }
      for (const s of [1, -1]) g.with({ p: [o.u, 0, s * T / 2], r: [0, s < 0 ? PI : 0, 0] }, q => c.k.gateTrim(q, c, s)); g.set(M.METAL, .5); K.slab(g, .3, .15, .06, [o.u + .1, H - .62, T / 2 + .03], { r: .02, jit: 0 });
    },
    gateTrim(g, c) { const z = c.m.gate; g.set(M.METAL, .35); g.with({ p: [0, 0, .06] }, q => frame(q, z.w * .94, z.h * .97, .13, .24, { r: .3, foot: true, bevel: .03 })); // steel portal with rounded corners
      if (z.w > 1.1 && z.h > 1.8) g.with({ p: [0, z.h + .16, .14] }, q => lamp(q, z.w * .72)); g.set(M.D, .4); for (const x of [-1, 1]) K.slab(g, .24, .5, .3, [x * (z.w / 2 + .2), .2, .16], { r: .03, jit: 0 }); },
    winTrim(g, c, s) { const z = c.m.win; g.set(M.C, .75); g.with({ p: [0, 0, .02] }, q => frame(q, z.w - .06, z.h - .06, .07, .10, { r: Math.min(.2, z.w * .12), bevel: .025 })); g.set(M.METAL, .3); if (z.w > 1.2 && s > 0) { g.with({ p: [-z.w / 2 - .14, z.h * .3, .1], r: [PI / 2, 0, 0] }, q => q.lathe([[.12, 0], [.12, .06], [.05, .06], [.05, .1], [.01, .1]], { seg: 14, crease: 30 })); g.tube([[-z.w / 2 - .06, z.h * .28, .14], [-z.w * .38, z.h * .12, .12], [-z.w * .3, z.h * .3, .08], [-z.w * .28, z.h * .42, .06]], .014, { seg: 4, sub: 4 }); } },
    winFill(g, c) { const z = c.m.win, W = z.w + .02, H = z.h + .02, sm = z.w < 1; for (const s of [1, -1]) g.with({ p: [0, 0, 0], r: [0, s < 0 ? PI : 0, 0] }, q => { const d = c.t / 2 - .1; q.set(M.C, .5); K.slab(q, W, H, .06, [0, H / 2, d], { r: .01, jit: 0 }); if (sm) { q.set(M.GLASS, .4); K.slab(q, W * .72, H * .72, .04, [0, H * .52, d + .03], { r: .02, jit: 0 }); return; }
      q.set(M.C, .75); for (const [x, y, w, h] of [[-.27, .70, .40, .42], [-.27, .27, .40, .36], [.25, .54, .42, .80]]) K.slab(q, W * w, H * h, .04, [x * W, y * H, d + .035], { r: .015, jit: 0 }); q.set(M.METAL, .5); for (let i = 0; i < 4; i++) K.slab(q, .08, .13, .08, [-W * .38 + i * .15, H * .36, d + .07], { r: .015, jit: 0 }); bar(q, [-W * .42, H * .30, d + .08], [-W * .08, H * .30, d + .08], .018, 5); q.set(M.E, .7); K.slab(q, W * .13, H * .07, .01, [-W * .25, H * .82, d + .06], { r: .003, jit: 0 }); K.slab(q, W * .06, H * .08, .01, [W * .2, H * .62, d + .06], { r: .003, jit: 0 }); q.set(M.METAL, .7); for (const y of [.2, .5, .8]) K.slab(q, .07, .12, .06, [W * .475, H * y, d + .05], { r: .015, jit: 0 }); }); },
    hallWinTrim(g, c) { const z = c.m.win; g.set(M.METAL, .55); g.with({ p: [0, 0, .02] }, q => frame(q, z.w - .04, z.h - .04, .08, .12, { r: Math.min(.16, z.w * .2), bevel: .02 })); },
    hallWinFill(g, c) { const z = c.m.win; g.set(M.GLASS, .5); K.slab(g, z.w, z.h, .05, [0, z.h / 2, .1], { r: .01, jit: 0 }); g.set(M.METAL, .5); K.slab(g, .05, z.h, .07, [0, z.h / 2, .12], { r: .015, jit: 0 }); K.slab(g, z.w, .05, .07, [0, z.h * .55, .12], { r: .015, jit: 0 }); },
    door(g, c) { const z = c.m.gate; g.set(M.METAL, .35); g.with({ p: [0, 0, .05] }, q => frame(q, z.w * .96, z.h * .97, .11, .2, { r: .2, foot: true, bevel: .025 })); for (const s of [-1, 1]) { g.set(M.C, .4 + s * .1); K.slab(g, z.w * .49, z.h, .08, [s * z.w * .25, z.h / 2, -.16], { r: .02, jit: 0 }); g.set(M.C, .1); for (const y of [.27, .72]) K.slab(g, z.w * .34, z.h * .34, .03, [s * z.w * .25, z.h * y, -.115], { r: .012, jit: 0 }); } g.set(M.B, .5); bar(g, [z.w * .06, z.h * .4, -.07], [z.w * .06, z.h * .56, -.07], .02, 5); g.set(M.D, .5); K.slab(g, z.w + .6, .16, .55, [0, .02, .26], { r: .02, jit: 0 }); g.with({ p: [0, z.h + .15, .1] }, q => lamp(q, z.w * .6)); },
    // ---- bridge: concrete piers, steel arches, plate deck
    arches: 3, pierW: .5, archTop: -.40, spring: -1.55, deckT: .16,
    spans(g, c) {
      const { L, w, y1, na } = c, zs = [.35, ...c.piers, L - .1]; for (let i = 0; i < na; i++) { const a = zs[i] + .2, b = zs[i + 1] - .2, m = (a + b) / 2, r = (b - a) / 2, sy = -2.05, hh = 1.56, A = t => [m + Math.cos(t) * r * -1, sy + Math.sin(t) * hh];
        for (const s of [-1, 1]) { const x = s * (w / 2 - .14); g.with({ p: [x, 0, 0], r: [0, -PI / 2, 0] }, q => { q.set(M.TRIM, .7); q.sweep(K.sample(t => A(PI * (1 - t)), 20), K.rrect(.16, .24, .03, 1)); q.set(M.TRIM, .35); const n = 7; for (let k = 0; k <= n; k++) { const z = mix(a + .12, b - .12, k / n), u = (z - m) / r, y = sy + hh * Math.sqrt(Math.max(0, 1 - u * u)); if (-.34 - y > .09) K.slab(q, .07, -.3 - y, .11, [z, (-.3 + y) / 2, 0], { r: .015, jit: 0 }); } q.tube(K.sample(t => { const z = mix(a, b, t), u = (z - m) / r; return [z, sy + .30 + (hh - .05) * Math.sqrt(Math.max(0, 1 - u * u * 1.1)) * .92, 0]; }, 8), .022, { seg: 4, sub: 1 }); }); }
        g.set(M.TRIM, .3); for (let k = 1; k < 5; k++) { const z = mix(a, b, k / 5); K.slab(g, w - .3, .1, .1, [0, -.36, z], { r: .02, jit: 0 }); } }
      g.set(M.TRIM, .5); for (const s of [-1, 1]) { g.with({ p: [s * (w / 2 - .06), -.24, L / 2] }, q => q.box(.16, .34, L + .9, { r: .03, div: [0, 0, Math.ceil(L)] })); g.set(M.TRIM, .75); g.with({ p: [s * (w / 2 - .01), -.10, L / 2] }, q => q.box(.2, .07, L + .9, { r: .02, div: [0, 0, Math.ceil(L)] })); g.set(M.TRIM, .5); } g.set(M.D, .3); K.slab(g, w * .9, .5, .5, [0, -.35, 0], { r: .04 }); if (!c.docks) K.slab(g, w * .96, .5, .5, [0, -.33, L + .15], { r: .04 });
      for (const z of c.piers) { g.set(M.D, .5); for (const s of [-1, 1]) { const x = s * (w / 2 + .02); K.slab(g, .36, .1 - y1 + .3, .46, [x, (.1 + y1 + .3) / 2 - .02, z], { r: .035, jit: 0, div: [0, 5, 0], loc: [z, 0, s] }); K.slab(g, .46, 1.0, .56, [x, y1 + .75, z], { r: .05, jit: 0, loc: [z + 3, 0, s] }); } K.slab(g, w - .2, .3, .3, [0, -.55, z], { r: .03, jit: 0 }); K.slab(g, w - .2, -y1 - 1.6, .2, [0, (y1 - 1.6) / 2, z], { r: .03, jit: 0, loc: [z, 0, 0] }); }
    },
    pier: null,
    deck(g, c) { const { L, w } = c, z0 = -1.6, z1 = L + .55; g.set(M.PATH, .5); g.with({ p: [0, -.02, (z0 + z1) / 2] }, q => q.box(w - .2, .14, z1 - z0, { r: .015, div: [0, 0, Math.ceil(L / .8)], loc: [0, 0, (z0 + z1) / 2] })); g.set(M.TRIM, .8); for (const z of c.piers) K.slab(g, w - .25, .02, .05, [0, .055, z], { r: .005, jit: 0 }); },
    rails(g, c) {
      const { L, w } = c, zs = [.05, ...c.piers, L - .05]; for (const s of [-1, 1]) { const x = s * (w / 2 - .02); g.set(M.D, .5); g.with({ p: [x, .08, L / 2] }, q => q.box(.24, .18, L + .1, { r: .025, div: [0, 0, Math.ceil(L)], loc: [x, 0, 0] }));
        const n = Math.round(L / .72); for (let i = 0; i < n; i++) { g.set(M.TRIM, .55 + .25 * K.hash(i, s + 2)); K.slab(g, .27, .07, L / n * .955, [x, .19, (i + .5) * L / n], { r: .02, jit: 0 }); }
        for (const z of zs) { g.set(M.D, .75); K.slab(g, .34, .62, .34, [x, .28, z], { r: .03, jit: 0 }); K.slab(g, .4, .1, .4, [x, .58, z], { r: .025, jit: 0 }); }
        for (let i = 0; i < zs.length - 1; i++) { const a = zs[i] + .16, b = zs[i + 1] - .16, m = Math.max(2, Math.round((b - a) / .66)), P = K.sample(t => [x + s * .03, .2, mix(a, b, t)], m); g.set(M.B, .5); railing(g, P, s > 0 ? .34 : .24, { r: .02, rails: s > 0 ? [1, .5] : [1] }); } }
    },
    landing(g, c) { const { L, w } = c; g.set(M.PATH, .4); K.slab(g, w + .1, .1, .7, [0, .0, L + .72], { r: .02, jit: 0, loc: [0, 0, L + .7] }); },
    // ---- buildings: flat-roofed orange modules with kerbs, vents and a radome where a spire would stand
    plinth: true, quoins: false, roofSink: .05, eaveOut: .16, vergeOut: .12, roofSag: 0, barge: false,
    hallTrim(g, c) { const { W, D, H, rise, lean } = c; for (let i = 0; i < 4; i++) { if (lean && i === 2) continue; const Lx = i % 2 ? D : W, o = i % 2 ? W / 2 : D / 2; g.with({ r: [0, i * PI / 2, 0] }, q => { const cut = c.ops.filter(z => z.kind === 'door' && Math.floor(z.s) === i).map(z => { const x = (z.s - i - .5) * Lx, w = c.plan.size(z).w / 2 + .14; return [x - w, x + w]; }); let run = [[-Lx / 2 - .07, Lx / 2 + .07]]; for (const [a, b] of cut) run = run.flatMap(([p, r]) => [[p, a], [b, r]]); q.set(M.D, .5); for (const [a, b] of run) if (b - a > .1) K.slab(q, b - a, .46, .16, [(a + b) / 2, 0, o + .03], { r: .025, jit: 0, loc: [a, 0, 0] });
      if (!(rise && i % 2)) { q.set(M.METAL, .4); q.tube([[-Lx / 2 + .1, H - .52, o + .05], [Lx / 2 - .1, H - .52, o + .05]], .035, { seg: 6, sub: 1 }); for (let x = -Lx / 2 + .4; x < Lx / 2; x += .9) { q.set(M.METAL, .2); K.slab(q, .08, .15, .1, [x, H - .52, o + .03], { r: .015, jit: 0 }); } } for (const x of [-1, 1]) { q.set(M.WALL, .65); K.slab(q, .2, H + .1, .1, [x * (Lx / 2 - .08), H / 2 - .05, o + .02], { r: .035, jit: 0, div: [0, 5, 0], loc: [x, H / 2, 0] }); } }); } },
    tileW: .62, tileH: .5, tileOpt: { shape: 'square', lift: .012, jit: 0, thick: .02, cut: 0, drop: .04, fit: 1.0 }, roofMat: M.J,
    ridge(g, c, o) { g.set(M.TRIM, .6); g.with({ p: [0, o.y + .03, 0] }, q => q.box(o.L, .12, .3, { r: .04, div: [4, 0, 2], warp: s => { s[1] -= Math.abs(s[2]) * .6; } })); if (o.small) return; for (const s of [-1, 1]) { g.set(M.METAL, .5); bar(g, [s * (o.L / 2 - .2), o.y, 0], [s * (o.L / 2 - .2), o.y + .7, 0], .02, 5); } },
    chimney(g, c, p, h) { g.set(M.TRIM, .6); g.with({ p: [p[0], p[1], p[2]] }, q => { q.lathe([[.2, 0], [.2, h], [.25, h], [.25, h + .1], [.17, h + .1], [.17, h - .1]], { seg: 16, crease: 40 }); q.set(M.METAL, .4); for (const y of [.35, .7]) q.lathe([[.2, h * y - .03], [.225, h * y - .02], [.225, h * y + .02], [.2, h * y + .03]], { seg: 16 }); for (let i = 0; i < 4; i++) bar(q, polar(i * PI / 2, .2, h + .08), polar(i * PI / 2, .2, h + .22), .014, 4); q.lathe([[.27, h + .2], [.04, h + .32], [.01, h + .33]], { seg: 14 }); }); },
    turret(g, c, x, z, y, r = .56) { const { k } = c; g.with({ p: [x, 0, z] }, q => { q.set(M.WALL, .6); q.lathe(K.fillet([[.03, y - 1.2], [r * .55, y - .95], [r * .98, y - .5], [r, y - .3], [r, y + .62], [r * .82, y + .76], [.02, y + .76]], .06, 2), { seg: 26, vy: true, crease: 45 }); q.set(M.METAL, .4); q.tube(Array.from({ length: 24 }, (_, i) => polar(i / 24 * TAU, r + .03, y + .42)), .03, { seg: 5, sub: 1, closed: true }); q.set(M.GLASS, .4); for (const a of [0, 1, 2, 3]) q.with({ p: polar(a * PI / 2 + PI / 4, r - .02, y - .06), r: [0, a * PI / 2 + PI / 4, 0] }, w => K.slab(w, .34, .2, .06, [0, 0, 0], { r: .03, jit: 0 })); k.spireRoof(q, c, y + .74, r * .9, .42); }); },
    keepTop(g, c) { const { k, W, D, H } = c; g.set(M.WALL, .75); for (let i = 0; i < 4; i++) { const L = i % 2 ? D : W, o = i % 2 ? W / 2 : D / 2; g.with({ r: [0, i * PI / 2, 0] }, q => { q.set(M.WALL, .75); q.with({ p: [0, H - .02, o - .08] }, b => b.box(L + .1, .62, .32, { r: .08, div: [4, 0, 0], loc: [i * 5, H, 0] })); q.set(M.METAL, .75); railing(q, K.sample(t => [mix(-L / 2 + .5, L / 2 - .5, t), H + .27, o - .1], Math.max(2, Math.round(L / .7))), .28, { r: .017 }); }); } g.set(M.WOOD, .5); K.slab(g, W - .3, .08, D - .3, [0, H + .06, 0], { r: .01, jit: 0 }); for (const [x, z] of [[-.7, .3], [.5, -.4]]) g.with({ p: [x, H + .08, z] }, q => crate(q, .8, .5, .6, { tint: .7 })); const a = W / 2 - .02, b = D / 2 - .02; for (const [x, z] of [[-a, b], [a, b], [a, -b], [-a, -b]]) k.turret(g, c, x, z, H, Math.min(.6, W * .15)); },
    fleche(g, c) { const { k, W, H, rise } = c, y = H + rise, x = -W * .22; g.with({ p: [x, 0, 0] }, q => { q.set(M.WALL, .6); q.lathe(K.fillet([[.62, y - .7], [.62, y + .45], [.5, y + .58], [.02, y + .58]], .05, 2), { seg: 28, vy: true }); q.set(M.METAL, .4); q.tube(Array.from({ length: 24 }, (_, i) => polar(i / 24 * TAU, .64, y + .3)), .03, { seg: 5, sub: 1, closed: true }); const s = { ...c, R: 1.0, H: y + .56, idx: 0, k: Object.assign(Object.create(k), { drumH: .7 }), kk: 1 }; k.drum(q, s); k.roof(q, s); }); },
    // ---- buttresses: steel struts on concrete footings
    crocket: null, braceMat: M.WALL,
    pinnacle(g, c, p, s) { g.with({ p }, q => { q.set(M.TRIM, .7); K.slab(q, s * 1.2, .12, s * 1.2, [0, .04, 0], { r: .03, jit: 0 }); q.set(M.METAL, .4); bar(q, [0, 0, 0], [0, .9, 0], .03, 5); q.set(M.GLOW, .3); q.with({ p: [0, .92, 0] }, z => z.ball(.07, { seg: 8 })); }); },
    // ---- ground
    turfOpt: { droop: .24, out: .2, drip: 1.4 }, cliffOpt: { w: [.55, 1.05], flare: .30, bevel: .022, drop: .5, split: .6, jit: .05, jz: .4, out: .16, fit: 1.2, y0: -.14, round: .12 }, boulderOpt: { density: .72, s: [.42, .92], out: .5, bevel: .04, round: .12, planes: 11 },
    island(g, c) { const { k, land } = c, y1 = land.water - .7; turfAux(g, land, k.turfOpt); K.skirt(g, land, y1); for (const loop of land.rim(0, .3)) { g.set(M.ROCK, .5); k.cliff(g, c, loop, y1); } },
    cliff(g, c, loop, y1) {
      DEFAULT.cliff(g, c, loop, y1); const bh = .3; for (const r of K.quayRuns(c, loop, { end: .55 })) { const R = rng(Math.round(r.len * 9) + 3), P = s => r[clamp(Math.round(s / r.len * (r.length - 1)), 0, r.length - 1)];
        for (let j = 0; j < 3; j++) { let s = j * .12; while (s < r.len - .1 - j * .2) { const w = Math.min(R.range(.9, 1.6), r.len - s), n = Math.max(1, Math.round(w / .5)), tc = .08 + .22 * R() + .1 * (j === 0); for (let i = 0; i < n; i++) { const p = P(s + (i + .5) * w / n); g.set(M.D, tc); g.with(K.shoreFrame(p, .24 + (j === 1 ? .05 : 0), .06 - j * bh), q => q.box(w / n * 1.04, bh * .95, .5, { r: .02, jit: 0, loc: [s + i, j, 0] })); } s += w; } }
        let s = .05; while (s < r.len - .2) { const w = Math.min(R.range(.55, .8), r.len - s), p = P(s + w / 2); if (R() > .10) { g.set(M.A, .62 + R() * .25); g.with(K.shoreFrame(p, .2, .26), q => q.box(w * .94, .13, .40, { r: .03, jit: .006, seed: s, loc: [s, 0, 0] })); } if (R() < .4) { g.set(M.D, .15); g.with(K.shoreFrame(p, .5, -.25), q => q.box(.3, .5, .1, { r: .02, jit: 0 })); } s += w; } } },
    rimTufts(g, c) { const R = rng(31); for (const loop of c.land.rim(0, .3)) for (const p of loop) if (R() < .2) dryTuft(g, [p.x - p.nx * R.range(.05, .3), c.land.top(p.x, p.z, 0) - .02, p.z - p.nz * R.range(.05, .3)], R.range(.1, .18), R); },
    dress(g, c) {
      const { land, plan } = c, water = land.water; c.k.rimTufts(g, c);
      K.scatter(land, .3, 1, (x, z, d, f, r, isl) => { if (d > -.12 || f < .3 || c.onPath(x, z)) return; const n = K.noise2(x * .8 + 9, z * .8 + 4); if (n < (isl ? .44 : .60) || r() < .1) return; dryTuft(g, [x, land.top(x, z), z], r.range(.09, .17), r); });
      K.scatter(land, 1.12, 7, (x, z, d, f, r, isl) => { if (d > -.45 || f < .75 || c.onPath(x, z, .35) || r() < .06) return; const s = r.range(.34, .56) * (isl ? .85 : 1); frost(g, [x, land.top(x, z) - .03, z], s, r); });
      for (const t of plan.s.towers) { const r = rng(+t.id.slice(1) * 7 + 2), n = 9; for (let i = 0; i < n; i++) { const a = i / n * TAU + r.range(-.2, .2), q = plan.tr(t) * RT + r.range(1.0, 1.45), x = t.x + Math.sin(a) * q, z = t.z + Math.cos(a) * q; if (land.d(x, z) > -.3 || land.foot(x, z) < .55 || c.onPath(x, z, .3) || r() < .28) continue; frost(g, [x, land.top(x, z) - .03, z], r.range(.42, .66), r); if (r() < .6) dryTuft(g, [x + .3, land.top(x, z), z + .15], .16, r); } }
      wallFeet(c, .95, 3, (u, f, r) => { const p = f.at(u, 0, f.t / 2 + r.range(.95, 1.35)); if (r() < .06 || c.onPath(p[0], p[2], .35) || land.d(p[0], p[2]) > -.35) return; frost(g, [p[0], land.top(p[0], p[2]) - .03, p[2]], r.range(.50, .72), r); });
      // rime-covered crags behind the walls, on the seaward side only
      for (const f of plan.W.values()) { const r = rng(+f.id.slice(1) + 9); for (const k of [.28, .68]) { const p = f.at(f.L * k, 0, -f.t / 2 - .75), y = land.top(p[0], p[2]), sd = land.d(p[0], p[2]); if (sd > -.15 || sd < -2.6 || Math.hypot(p[0] - f.at(f.L / 2, 0, 0)[0], p[2] - f.at(f.L / 2, 0, 0)[2]) < 1.2) continue; const hh = f.h * .98, nx = p[0] - f.at(f.L * k, 0, 0)[0], nz = p[2] - f.at(f.L * k, 0, 0)[2], q = Math.hypot(nx, nz) || 1;
        for (const [t, v, dz, s] of [[0, 1.0, 0, .62], [.55, .80, .1, .74], [-.6, .84, .05, .70], [.25, .86, .35, .72], [-.35, .62, .30, .95], [.8, .50, .25, .95], [-1.0, .42, .2, .95], [.1, .36, .45, 1.15], [.2, .05, .4, 1.4]]) { const o = [p[0] + t * f.ux + nx / q * dz, y + hh * v - s * .12, p[2] + t * f.uz + nz / q * dz]; g.set(M.J, .2, .32); g.with({ p: o, r: [0, r() * 6, r.range(-.2, .2)] }, z => z.rock(s * .84, s * 1.05, s * .74, { seed: 5 + t * 7, k: .02, noise: .45, seg: v > .7 ? 30 : 18, planes: 22 })); if (v > .7) frost(g, o, s * .92, r, { n: 9, twigs: 8, bare: 1 }); } } }
      { const R = rng(12); K.scatter(land, 1.9, 21, (x, z, d, f, r) => { if (d > -.4 || f < .4 || c.onPath(x, z, .2) || r() < .55) return; g.set(M.ROCK, r()); g.with({ p: [x, land.top(x, z) + .03, z] }, q => q.stone(.13, .09, .11, { seed: r() * 99 })); }); }
      // spray drifting off the foot of the rocks
      { const R = rng(5), puff = (x, y, z, s, k) => K.motes(g, 1, () => ({ p: [x, y, z], s, tint: R(), aux: k }), { seed: 1 }); for (const loop of land.rim(0, .5)) for (const p of loop) {
          const k = K.noise2(p.x * .42 + 3, p.z * .42), lee = .7071 * (p.nx - p.nz); if (R() < .80 - .50 * clamp((k - .46) * 5)) continue; const o = R.range(1.5, 2.9), s = R.range(1.0, 1.9) * (.8 + .6 * clamp((k - .4) * 4));
          puff(p.x + p.nx * o, water + s * .36, p.z + p.nz * o, s, R.range(.35, .85)); if (lee > .15 && R() < .42) { const e = R.range(2.4, 5.2), q = R.range(1.7, 2.7); puff(p.x + p.nx * 1.4 + e * .7071, water + q * .34, p.z + p.nz * 1.4 - e * .7071, q, R.range(.35, .75)); } } }
    },
    env: null,
  },
  glsl: {
    lib: LIB + SKYKIT + cloudBank({ seed: 11 }) + `
/// chop on open water: height at a point, p in camera-aligned world units
float seaH(vec2 q){float t=uTime;vec2 r=q+(vec2(nz(q*.31),nz2(q*.31+5.))-.5)*.55;return .42*nz(r*vec2(.42,.70)+vec2(t*.04,t*.03))+.33*(1.-bil(r*vec2(1.3,2.2)+vec2(-t*.05,t*.06)))+.25*nz2(r*vec2(3.6,6.0)+vec2(t*.12,-t*.09));}
float line_(float d,float w,float px){return 1.-smoothstep(w,w+px*1.2,abs(d));}`,
    sky: `// cold clear sky, sunlit cumulus with grey-blue bellies, veils on the left, haze along the sea
vec3 sky(vec3 rd,vec2 uv){if(uPassKind==1)return ${C('#c4cfdb')};if(uv.x<-.5){float y=rd.y;vec3 c=mix(${C('#dfe6ee')},${C('#6f93bb')},smoothstep(0.,.75,y));float n=nz(vec2(atan(rd.x,-rd.z)*2.5465,y*3.));c=mix(c,vec3(.93),smoothstep(.45,.62,n)*smoothstep(.02,.2,y)*.8);return c+vec3(1.,.94,.82)*2.2*pow(sat(dot(rd,uSun)),24.);}
 vec2 q=skyQ(uv),d=vec2(uTime*.016,0.),v=q+d;float y=q.y;
 vec3 c=mix(${C('#c4d5e4')},${C('#94b5d6')},smoothstep(0.,3.6,y));c=mix(c,${C('#6d96c4')},smoothstep(2.6,8.,y));c=mix(c,${C('#5b86b8')},smoothstep(8.,16.,y));
 float side=cos((q.x-2.)*.0654498)*.5+.5;c=mix(c,${C('#cdd4de')},side*side*(.42+.75*(nz(vec2(v.x*.1667,y*.2)+2.)-.3))*smoothstep(1.,6.,y));
 // streaks of high ice cloud
 vec2 cq=vec2(v.x*.16667+y*.10,y*.62-v.x*.0);float ci=nz(cq*vec2(1.,1.)+3.)*.6+nz2(vec2(v.x*.6667+y*.5,y*1.9)+7.)*.4;c=mix(c,${C('#e4e9f0')},smoothstep(.54,.76,ci)*.40*smoothstep(1.2,3.5,y));
 vec2 w1=v+(vec2(nz(v*.6667),nz2(v*.6667+3.))-.5)*.62+(vec2(nz2(v*1.8333),nz(v*1.8333+9.))-.5)*.22;
 float b1=1.-bil(v*vec2(.5,.62)+vec2(uTime*.004,2.)),b2=1.-bil(v*1.3333+vec2(5.,-uTime*.006)),b3=nz2(v*3.3333+1.),b0=nz(v*.3333+vec2(4.,uTime*.003));float bump=(b1-.55)*.62+(b2-.55)*.30+(b3-.5)*.14;
 vec3 o=cloudB(w1);if(o.x>-1.1){float k=clamp(o.z*.5,.35,1.),F=o.x+bump*k*.62+.20*k;vec3 o1=cloudB(w1+vec2(-.22,.42)*k),o2=cloudB(w1+vec2(-.45,1.25)*k);
  float up=smoothstep(.10,.55,o.y);float occ=smoothstep(-.45,1.45,(max(o1.x,-.7)*.5+max(o2.x,-.7)*.5)/k+bump*mix(.12,.50,up)),lit=1.-occ;lit=lit*mix(.70,1.05,smoothstep(.0,.60,o.y+bump*.12))+.24*smoothstep(.20,.85,o.y+bump*.3);
  float soft=mix(.12,.70,smoothstep(.44,.62,b0))+.95*smoothstep(.45,.0,o.y);float a=smoothstep(-.06,soft,F);
  vec3 cl=mix(${C('#aeb7c8')},${C('#c2c7d2')},smoothstep(0.,.32,lit));cl=mix(cl,${C('#dcdee3')},smoothstep(.26,.62,lit));cl=mix(cl,${C('#f3f3f2')},smoothstep(.58,.98,lit));cl*=.98+.06*(b3-.5);cl=mix(cl,c,.08+.30*smoothstep(3.,.5,y));c=mix(c,cl,a*.98);}
 c=mix(c,${C('#dee4ec')},exp(-y*.95)*.72);float mist=nz(vec2(q.x*.3333+uTime*.02,y*.9+3.));c=mix(c,${C('#e8edf3')},smoothstep(.42,.7,mist)*smoothstep(2.2,.0,y)*.55);return c;}`,
    surface: `
/// seams of a steel skin: panel grid with bolts. returns x groove, y bolts
vec2 panels(vec2 l,vec2 s,float px,float sd){vec2 g=l/s,c=floor(g);vec2 f=abs(fract(g)-.5)*s;float d=min(s.x*.5-f.x,s.y*.5-f.y);vec2 e=s*.5-f;float b=length(vec2(e.x-.045,mod(l.y,.38)-.19));return vec2(1.-smoothstep(.006,.006+px*1.3,d),1.-smoothstep(.012,.012+px,min(b,length(e-vec2(.05)))));}
void surface(P p,inout S s){if(p.m==M_WATER){s.alb=vec3(.1);s.rough=.62;return;}if(p.m==M_FX){float d=length(p.l.xy);float a=smoothstep(1.,.10,d)*smoothstep(-.95,-.25,p.l.y+.25*sin(p.l.x*3.+p.tint*20.));vec2 u=vec2(p.l.x*1.1+p.l.y*.45,p.l.y*1.15-p.l.x*.35)+p.tint*37.;float nn=nz(u*1.6+vec2(uTime*.05,-uTime*.08))*.55+nz2(u*vec2(3.4,2.4)+vec2(uTime*.04,-uTime*.12))*.45;s.alpha=a*sqrt(a)*smoothstep(.36,.80,nn+.12*a)*.42*min(p.aux,1.1);s.alb=vec3(1);s.rough=.62;return;}vec3 w=p.w;float n=nz3(w*1.1,p.gn),m=nz3(w*4.7+5.,p.gn),f=gr3(w*9.,p.gn);s.rough=.62;
 if(p.m==M_WALL){vec2 l=vec2(p.l.x,p.l.y);float side=abs(p.gn.y);vec2 pn=p.tint<.3?vec2(0):side>.7?vec2(0):panels(l+vec2(.13,.2),vec2(1.257,1.9),p.px,0.);
  float inner=0.;s.alb=mix(${C('#d0713a')},${C('#db7d45')},smoothstep(.3,.7,n));float st=nz(vec2(l.x*3.2,l.y*.28)+3.)*.6+nz2(vec2(l.x*9.,l.y*.6))*.4;s.alb*=mix(.90,1.04,smoothstep(.3,.62,st));s.alb=mix(s.alb,${C('#e9a066')},smoothstep(.70,.80,m*.6+f*.4)*.30);
  s.alb=mix(s.alb,${C('#7a3a16')},smoothstep(.68,.82,nz(vec2(l.x*2.1,l.y*1.1)+17.))*.22);s.alb*=1.-.30*pn.x;s.alb*=1.-.10*pn.y;s.alb*=.94+.12*f;s.h=-pn.x*.004;s.rough=mix(.42,.62,m);s.spec=vec3(.05);
  if(p.tint<.3)s.alb*=.86;}
 else if(p.m==M_TRIM){s.alb=mix(${C('#858a90')},${C('#c3c6c8')},sat(p.tint*.9+(n-.5)*.4));s.alb*=.86+.24*f;s.alb=mix(s.alb,${C('#4b4a4b')},smoothstep(.62,.78,m)*.4);s.rough=.5;s.metal=.25;}
 else if(p.m==M_ROOF){float a=atan(p.l.x,p.l.z),r=length(p.l);float el=asin(clamp(p.l.y/r,-1.,1.));float k=3.;float ln=min(abs(fract(a/TAU*6.+.2)-.5)*TAU/6.*cos(el)*r,min(abs(el-.62)*r,abs(el+.18)*r));ln=min(abs(.5-abs(fract(a/TAU*6.+.2)-.5))*TAU/6.*cos(el)*r,min(abs(el-.62)*r,abs(el+.18)*r));
  s.alb=mix(${C('#cdcfd1')},${C('#dfe0e0')},n);s.alb*=1.-.20*(1.-smoothstep(.003,.003+p.px,ln));s.alb=mix(s.alb,${C('#a9a9a8')},smoothstep(.60,.78,nz(vec2(a*3.,p.l.y*1.2)))*.25);s.rough=.42;s.h=-(1.-smoothstep(.0,.03,ln))*.0015;}
 else if(p.m==M_WOOD){vec2 l=abs(p.gn.y)>.6?w.xz:p.l.xy;float g=grain(vec2(l.x*1.2,l.y*7.)),pl=abs(fract(l.y/.22)-.5)*.22;s.alb=mix(${C('#7d7c7d')},${C('#aeadab')},sat(g*.7+n*.4-.05));s.alb*=1.-.45*(1.-smoothstep(.006,.006+p.px,.11-pl));s.alb=mix(s.alb,${C('#dfe5ee')},smoothstep(.62,.74,nz(w.xz*1.3+3.)*.7+m*.3)*step(.7,p.gn.y)*.55);s.rough=.8;}
 else if(p.m==M_METAL){s.alb=mix(${C('#454a50')},${C('#92979c')},sat(p.tint+(n-.5)*.3));s.alb*=.82+.3*f;s.rough=.45;s.metal=.35;}
 else if(p.m==M_A){s.alb=mix(${C('#8b9096')},${C('#d3d5d6')},sat(p.tint+(n-.5)*.25));s.alb*=.88+.18*f;s.alb=mix(s.alb,${C('#6d655e')},smoothstep(.62,.76,m)*.25);s.alb=mix(s.alb,${C('#eef2f7')},smoothstep(.7,.9,p.gn.y)*.45*smoothstep(.35,.55,n));s.rough=.55;}
 else if(p.m==M_B){s.alb=${C('#c98a2c')};s.alb*=.8+.35*f;s.rough=.4;s.metal=.2;}
 else if(p.m==M_C){s.alb=mix(${C('#8a9298')},${C('#b4babd')},sat(p.tint*.8+(n-.5)*.4));s.alb*=.86+.24*f;s.alb=mix(s.alb,${C('#39393b')},smoothstep(.62,.8,nz(vec2(p.l.x*2.,p.l.y*.5)+2.))*.35);s.rough=.5;s.metal=.2;}
 else if(p.m==M_D){vec2 q=tri2(w,p.gn);s.alb=mix(${C('#5f646b')},${C('#a6a8a9')},sat(p.tint*.85+(n-.5)*.5));s.alb*=.80+.34*f;s.alb*=mix(.72,1.,smoothstep(.36,.52,nz(vec2(q.x*2.6,q.y*.4)+7.)));s.alb=mix(s.alb,${C('#e9eef5')},smoothstep(.72,.9,p.gn.y)*.70*smoothstep(.50,.62,nz(w.xz*1.7+2.)));s.alb*=mix(.45,1.,smoothstep(0.,.9,w.y-uWater));s.rough=mix(.35,.85,smoothstep(0.,.6,w.y-uWater));}
 else if(p.m==M_E){s.alb=mix(${C('#c9ccce')},${C('#eceded')},p.tint);s.rough=.6;}
 else if(p.m==M_J&&p.tint<.3){vec2 q=tri2(w,p.gn);float a=nz(q*2.3),b=nz2(q*7.),g=grain(q*9.);float cr=smoothstep(.0,.13,abs(a-.5));s.alb=mix(${C('#77777c')},${C('#e9ebee')},sat(cr*.55+b*.5+g*.35-.10+.25*p.gn.y));s.h=(a*.5+b*.5+g*.2)*.16;s.rough=.95;s.sss=.3;}
 else if(p.m==M_J){s.alb=mix(${C('#8d9298')},${C('#b9bcbf')},sat(p.tint*.5+n*.5));s.alb*=.85+.25*f;s.alb=mix(s.alb,${C('#eef2f8')},smoothstep(.44,.54,n*.7+m*.3+.10*p.gn.y));s.rough=.6;}
 else if(p.m==M_PATH){vec2 l=p.l.xz;float bx=.5-abs(fract(l.x/.62+.5)-.5),bz=.5-abs(fract(l.y/1.55)-.5);float ln=min(bx*.62,bz*1.55),rib=abs(fract(l.x/.62*9.)-.5);vec2 dm=abs(fract(vec2(l.x*8.,l.y*8.))-.5);s.alb=mix(${C('#33343a')},${C('#4e4f55')},n*.6+f*.4);s.alb*=mix(1.,.62,smoothstep(.30,.12,abs(fract(l.y*11.)-.5))*smoothstep(.06,.02,p.px));s.alb=mix(s.alb,${C('#a7a6a3')},(1.-smoothstep(.012,.012+p.px*1.2,ln))*.75*step(.5,p.gn.y));s.alb=mix(s.alb,${C('#c9d1dc')},smoothstep(.66,.80,nz(w.xz*1.7)*.7+m*.3)*step(.5,p.gn.y)*.5);s.rough=mix(.35,.6,m);s.metal=.3;s.spec=vec3(.06);}
 else if(p.m==M_ROCK){vec2 q=tri2(w,p.gn);float a=nz(q*vec2(1.9,.8)),b=nz2(q*4.3),g=grain(q*7.);s.alb=mix(${C('#1c1f25')},${C('#5c5f64')},smoothstep(.25,.75,a*.5+b*.3+p.tint*.25));s.alb*=.58+.75*mix(g,nz2(q*vec2(17.,9.)),.5);s.alb*=mix(.55,1.,smoothstep(.02,.10,abs(nz(q*vec2(1.3,.55)+21.)-.5)));s.ao=.40+.30*sat(p.gn.y);s.h=(a*.6+b*.3)*.12+nz2(q*vec2(9.,5.))*.012;
  float wet=smoothstep(.85,.1,w.y-uWater+(b-.5)*.6);s.alb*=mix(1.,.55,wet);s.rough=mix(.72,.28,wet);float sn=smoothstep(.76,.86,p.gn.y*.72+a*.42+(b-.5)*.3-.32*smoothstep(1.7,.2,w.y-uWater));s.alb=mix(s.alb,${C('#eef2f8')},sn);s.rough=mix(s.rough,.9,sn);s.spec=vec3(.045);}
 else if(p.m==M_GROUND){float a=nz(w.xz*.95+3.),b=nz2(w.xz*3.1),g=grain(w.xz*5.);float g2=nz2(w.xz*11.+3.);float gr=smoothstep(.545,.66,nz(w.xz*.8+vec2(9.,4.))*.66+b*.30+(g2-.5)*.22+.075*p.aux);gr*=smoothstep(-.30,-.06,w.y+.06);s.alb=mix(${C('#dcdfe4')},${C('#e9eaec')},b);s.alb=mix(s.alb,mix(${C('#4e4424')},${C('#99844f')},smoothstep(.25,.75,g2*.6+nz2(w.xz*vec2(23.,17.))*.5)),gr*.92);s.h=(a*.6+b*.40)*.22*(1.-gr*.5)+g*.008;s.sss=.35*(1.-gr);s.rough=.92;
  float ft=smoothstep(.30,.27,abs(nz2(w.xz*2.3+31.)-.5)*2.)*0.;s.alb*=1.-ft;s.alb=mix(s.alb,s.alb*vec3(.74,.82,.94),smoothstep(-.10,-.34,w.y));p.aux=0.;}
 else if(p.m==M_LEAF){float t=sat(p.tint*.6+n*.4);s.alb=mix(${C('#5b534e')},mix(${C('#c4c3c7')},${C('#f6f7f8')},smoothstep(.15,.7,t)),sat(1.30-p.aux*1.45));s.sss=.55;s.rough=.95;s.emi=s.alb*vec3(.15,.155,.17);}
 else if(p.m==M_FLOWER){s.alb=mix(${C('#6f5f34')},${C('#b7a063')},p.tint);s.sss=.4;}
 else if(p.m==M_GLASS){s.alb=${C('#1c2a36')};s.rough=.12;s.spec=vec3(.06);s.coat=.8;}
 else if(p.m==M_GLOW){s.alb=vec3(.9);s.emi=vec3(1.9,1.75,1.45);}
 else if(p.m==M_WATER){s.alb=vec3(.1);}
 else s.alb=vec3(.5);
}`,
    shade: `
vec3 waterC(P p){vec2 w=p.w.xz,q=camQ(w),sh=shore(w);float hz=toHz(),t=uTime;float far=smoothstep(5.5,.3,hz);
 float e=.05,h=seaH(q),hx=seaH(q+vec2(e,0.)),hy=seaH(q+vec2(0.,e));vec2 g=vec2(hx-h,hy-h)/e;float fine=nz(q*vec2(7.,15.)+vec2(t*.2,-t*.14))-.5;
 // depth colour: pale and hazy at the skyline, ink blue nearer, green where the light gets under it
 vec3 c=mix(${C('#a2b4c7')},${C('#708ca7')},smoothstep(.1,1.6,hz));c=mix(c,${C('#476580')},smoothstep(1.2,4.2,hz));c=mix(c,${C('#2c4a63')},smoothstep(3.8,7.2,hz));c=mix(c,${C('#182f44')},smoothstep(6.8,10.5,hz));
 float gz=nz(q*vec2(.16,.30)+vec2(2.3,6.1))*.6+nz2(q*vec2(.45,.85)+vec2(-t*.012,3.))*.4;float teal=smoothstep(.47,.64,gz+.10*smoothstep(4.,1.,sh.y))*smoothstep(5.,10.,hz);c=mix(c,${C('#22505f')},teal*.75);c=mix(c,${C('#2f727b')},smoothstep(.58,.74,gz+.05*(h-.5))*smoothstep(7.,11.,hz)*.62);
 c=mix(c,${C('#16263a')},smoothstep(.55,.36,gz)*smoothstep(6.,11.,hz)*.62);
 float sl=clamp(g.y*.50+g.x*.36+fine*.55,-1.2,1.2);float cr=smoothstep(.50,.62,nz(q*vec2(.22,.42)+vec2(t*.015,7.)));c*=1.+sl*mix(.26,.12,far)*mix(1.,.72,smoothstep(8.,12.,hz));c+=${C('#7f9dbd')}*sat(sl-.12)*mix(.085,.08,far)*(.5+cr);c=mix(c,c*.78,smoothstep(.0,-.6,sl)*.5);c*=.90+.20*nz(q*vec2(.5,1.1)+vec2(-t*.02,11.));
 // the castle keeps the sun off, and stands in the water
 float sd=1.-smoothstep(.3,.7,p.sh+(h-.5)*.8);c=mix(c,c*vec3(.44,.52,.66),sd*.80);
 vec2 gm=vec2(nz(q*vec2(1.1,2.6)+t*.06),nz(q*vec2(1.1,2.6)+vec2(9.,t*.07)))-.5;vec3 m=mirror(vec2(gm.x*.020,gm.y*.05-.004));float isC=smoothstep(.03,.25,length(m-${C('#c4cfdb')}));vec3 mr=mix(vec3(luma(m)),m,.62);c=mix(c,mr*.42+c*.30,isC*smoothstep(8.5,1.,sh.x)*(.22+.50*smoothstep(.40,.62,nz(q*vec2(1.3,4.)+t*.05)))*.8);
 // sun on the swell: pale level lozenges on the left
 vec2 lq=vec2(laneX(48.),q.y);float path=exp(-sq((lq.x+9.6)/(2.6+hz*.10)))*smoothstep(.5,1.6,hz)*smoothstep(9.,4.,hz);float lz=nz(lq*vec2(.95,3.9)+vec2(t*.05,t*.02))*.72+nz2(lq*vec2(1.9,7.2)-vec2(t*.05,0.))*.28;c=mix(c,${C('#d2cfc6')},smoothstep(.590,.605,lz)*path*.62);
 // foam: a boiling edge against the rock, lace torn off it, then loose threads
 float n1=nz(w*1.3+vec2(t*.05,-t*.04)),n2=nz2(w*4.6-t*.08),n3=grain(w*3.2+t*.03);vec2 lw=w*.80+(vec2(nz(w*.9+t*.03),nz2(w*.9+7.))-.5)*2.4;vec4 v1=voro(lw);vec4 v2=voro(lw*2.35+3.);
 float d=sh.x+(n1-.5)*.9;float en=nz(w*.62+9.);float edge=smoothstep(.35+1.1*smoothstep(.38,.62,en),.05,d)*smoothstep(.40,.62,n2*.6+n3*.4+.30*smoothstep(.55,.0,d));float reach=smoothstep(1.7,.30,d+(nz(w*.55+3.)-.5)*3.0);
 float lace=max(smoothstep(.10,.015,v1.y)*smoothstep(.40,.56,n2*.5+n3*.5+.08),smoothstep(.09,.01,v2.y)*.75*smoothstep(.45,.62,n1));lace*=reach*smoothstep(.36,.56,en+.12);
 float mil=smoothstep(1.4,.1,d)*.22;c=mix(c,${C('#8fb0bd')},mil);float mk=max(edge,lace*.85);vec3 fc=mix(${C('#aebdcf')},${C('#f4f7fa')},smoothstep(.2,.8,n2*.5+n3*.6))*mix(vec3(.50,.58,.70),vec3(1.),smoothstep(.25,.7,p.sh));c=mix(c,fc,sat(mk)*.93);
 // loose threads and drifting pans of ice, larger towards the skyline on the right
 vec2 ic=q*vec2(.62,1.75)+vec2(t*.02,0.);vec2 id=floor(ic),fr=fract(ic)-.5;vec3 rn=hash32(id+40.);vec2 o=(rn.xy-.5)*.5,dd=fr-o;float hw=mix(.10,.34,rn.z*rn.z);float len=abs(dd.x)/hw;float sp=(1.-len*len)*.17*(.6+.7*rn.x)+(nz(ic*3.+9.)-.5)*.10;float fl=smoothstep(0.,.02+p.px,sp-abs(dd.y))*step(.91+.035*smoothstep(6.,10.,hz),fract(rn.x*17.+rn.y*5.))*smoothstep(.8,2.,sh.x)*step(len,1.);c=mix(c,mix(${C('#c5d2e0')},${C('#f5f7f9')},smoothstep(-.05,.05,-dd.y))*mix(.62,1.,smoothstep(.2,.7,p.sh)),fl*.95);
 float sx=(gl_FragCoord.x/uRes.x-.5)*uView.z*uView.w-uView.x*SKYR;float pack=nz(vec2(sx*.3333,hz*2.4+3.))*.65+nz2(vec2(sx*1.1667,hz*6.))*.35;c=mix(c,${C('#e6ebf1')},smoothstep(.56,.60,pack+.10*sin(sx*.0654*2.-1.1)-.05*hz)*smoothstep(2.0,.5,hz)*smoothstep(.0,.12,hz)*.85);
 // wind foam streaks
 float wk=smoothstep(.735,.765,nz(q*vec2(.55,3.4)+vec2(t*.05,t*.015)))*smoothstep(.5,.6,nz2(q*.23+4.))*smoothstep(1.5,4.,hz);c=mix(c,${C('#dfe8ef')},wk*.75);
 // sea smoke
 float sm=nz(vec2(sx*.1667+t*.02,hz*.55+t*.01)+5.)*.6+nz2(vec2(sx*.5-t*.02,hz*1.1)+1.)*.4;c=mix(c,${C('#d5dee8')},smoothstep(.45,.70,sm)*smoothstep(4.2,.2,hz)*.60);c=mix(c,${C('#ccd6e2')},exp(-hz*3.2)*.65);return c;}
vec3 shade(P p,inout S s){
 if(p.m==M_WATER)return waterC(p);
 if(p.m==M_FX){float k=mix(.62,1.,smoothstep(.1,.8,p.sh));return mix(${C('#aebfd2')},${C('#f3f6f9')},k)*s.alpha*.92;}
 if((p.m==M_WALL)&&abs(p.l.z)<.70&&abs(p.gn.x)>.5&&p.w.y<2.9&&p.w.y>-.3&&p.tint<.55&&p.tint>.45&&p.aux>.05){s.alb=mix(${C('#9c9f9f')},${C('#c9c8c3')},nz(p.w.xy*2.)*.6+.4*sat(p.w.y*.4));float g1=min(abs(fract(p.l.z*1.7+.1)-.5)*.59,abs(fract(p.w.y*.8+.15)-.5)*1.25);s.alb*=1.-.55*(1.-smoothstep(.012,.02,g1));s.alb*=.80+.35*grain(p.w.zy*vec2(3.,1.)*3.);s.emi+=s.alb*vec3(.34,.33,.30)*smoothstep(-.4,1.6,p.w.y);}
 vec3 c=shadeBase(p,s);if(p.m==M_GROUND||p.m==M_LEAF||p.m==M_ROCK)c+=s.alb*vec3(.020,.030,.050)*p.sh;if(p.m==M_GROUND||p.m==M_LEAF)c+=s.alb*vec3(-.05,-.022,.045)*(.5+.5*s.n.y)*mix(.4,1.,s.ao);return c;}`,
    haze: `vec3 haze(vec3 c,P p){float k=smoothstep(4.,30.,p.dist-uFocus)*.16+.05*smoothstep(1.0,-.2,p.w.y-uWater);return p.m==M_WATER||p.m==M_FX?c:mix(c,${C('#b9c7d8')},k);}`,
    finish: `vec3 finish(vec2 uv){vec2 t=1./uRes;vec3 c=sample_(uv);vec3 b=(sample_(uv+vec2(t.x,0.))+sample_(uv-vec2(t.x,0.))+sample_(uv+vec2(0.,t.y))+sample_(uv-vec2(0.,t.y)))*.25;float lc=luma(c),lm=max(max(luma(sample_(uv+t)),luma(sample_(uv-t))),luma(b)*1.25);c*=min(1.,max(lm,.02)*1.06/max(lc,1e-3));c+=(c-b)*.50*(isSky(uv)?0.:1.);
 vec2 v=uv-.5;c*=1.-.16*smoothstep(.45,.85,length(v));c+=(grain(uv*uRes/uS*.9)-.5)*.018;return contrast(satu(c,1.04),1.03,.5);}`,
  },
});
import { carve } from '../core/mesher.js';
/** Gate body: solid block with real openings. */
function carveBox(g, u, w, H, T, ops) { carve(g, { aux: (a, b, z, d) => 1 - Math.abs(2 * d - 1), u0: u - w / 2, u1: u + w / 2, v0: -.5, v1: H - .3, w0: -T / 2, w1: T / 2, step: .5, vstep: .45, fine: .085, round: .06, openings: ops, map: (a, b, z) => [a, b, z], loc: (a, b, z) => [a, b, z] }); }
