// Glaze craquelure adapted from glsl-studies ceramics/01 (celadon crackle); brushwork follows its layered-wash approach (gokayfem).
import { C, S } from '../render/common.glsl.js';
import { defineStyle } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { carve } from '../core/mesher.js';
import { LIB } from './_glsl.js';
import { spiral, SKYLIB } from './_d_util.js';
const { M, TAU, PI, clamp, mix, rng, smooth, polar } = K;
const WAVE = M.A, FOAM = M.B, JAR = M.C, BALL = M.D, BODY = M.E;
const round_ = v => Math.sin(PI * clamp(v * .86 + .06) ** .72) ** .7;
/** Moulded chrysanthemum head: two whorls of rounded petals and a button. */
function blossom(g, p, r, R) { const t = R(), a0 = R() * TAU; g.with({ p, r: [R.range(-.05, .45), a0, 0] }, q => { for (const [n, k, op, y] of [[10, 1, .2, 0], [7, .64, .6, .03]]) for (let i = 0; i < n; i++) { q.set(M.FLOWER, clamp(t * .7 + (k < 1 ? .3 : 0) + R.range(-.05, .05)), 0, 0); q.with({ p: [0, y, 0], r: [PI / 2 - op, (i + (k < 1 ? .5 : 0)) / n * TAU, 0] }, z => z.leaf(r * k * .74, r * k, { bend: .35, cup: .16, nv: 3, nu: 2, shape: round_, id: 3 })); } q.set(M.GLOW, t); q.with({ p: [0, r * .2, 0] }, z => z.ball(r * .2, { seg: 6, s: [1, .7, 1] })); }); }

const crm = (c, t) => { const f = clamp(t, 0, .99999) * (c.length - 1), i = Math.floor(f), k = f - i, a = c[Math.max(0, i - 1)], b = c[i], d = c[i + 1], e = c[Math.min(c.length - 1, i + 2)]; return [0, 1].map(z => .5 * (2 * b[z] + (d[z] - a[z]) * k + (2 * a[z] - 5 * b[z] + 4 * d[z] - e[z]) * k * k + (3 * b[z] - a[z] - 3 * d[z] + e[z]) * k * k * k)); };
/** Crest line of a breaking wave of height 1, seen from the front: the tail climbs from the left, rolls over and winds into a small spiral. */
const RIDGE = [[-2.7, -.06], [-2.05, .06], [-1.5, .22], [-1.02, .46], [-.62, .75], [-.22, .97], [.16, 1.03], [.45, .92], [.60, .70], [.52, .52], [.36, .53], [.36, .66]];
/** The hollow face as four lines, innermost (under the curl) to outermost (the near edge). Each is a Bezier that drops from the lip in a C and runs off to the right along the water. */
const FACE = [[[.34, .84, .02], [.02, .74, -.06], [-.06, .02, -.06], [2.9, .13, .02]], [[.10, .95, .08], [-.38, .72, .10], [-.30, -.06, .24], [2.8, .13, .34]], [[-.16, .97, .12], [-.74, .66, .24], [-.56, -.10, .56], [2.7, .08, .66]], [[-.44, .90, .14], [-1.08, .54, .36], [-.86, -.16, .92], [2.5, -.02, 1.02]]];
const bez = (q, u) => { const w = 1 - u; return [0, 1, 2].map(k => w * w * w * q[0][k] + 3 * w * w * u * q[1][k] + 3 * w * u * u * q[2][k] + u * u * u * q[3][k]); };
/** Compact breaking crest facing m * local X, H high: a hollow striped face under a rounded white lip, a shoulder falling away to a tapering tail, and foam scallops that step down it. */
function breaker(g, H, W, R, m = 1, tail = 1) {
  const X = x => m * H * (x < -.6 ? -.6 + (x + .6) * tail : x), sd = R() * 9, n = H > 1.3 ? 5 : 3, nv = n * 4, fw = m > 0;
  const face = v => { const f = clamp(v) * 2.999, a = Math.floor(f), t = f - a; return FACE[a].map((q, c) => q.map((e, d) => mix(e, FACE[a + 1][c][d], t))); };
  g.set(WAVE, R()); g.surf((u, v) => { const e = bez(face(v), u), k = .052 * Math.cos(v * n * TAU) * Math.sin(PI * clamp(u * .9 + .06)) ** .6; return [X(e[0] + k * .5 * (1 - u)), H * (e[1] + k * .8 + .13 * Math.sin(PI * smooth(.52, 1.02, u)) * (.7 + .5 * Math.sin(sd)) - .22 * smooth(.82, 1, u)), H * W * (e[2] + k * .4)]; }, 22, nv, { flip: fw, loc: (u, v) => [u, v * n, 2 + v * .99] });
  // shoulder: from the near edge of the face down to the tail
  g.set(WAVE, R()); g.surf((u, v) => { const e = bez(FACE[3], u * .62), r = crm(RIDGE, mix(.385, 0, v)), k = v ** .85; const top = [r[0], r[1], .14 + .1 * v], low = [mix(e[0], -2.2 + u * 1.5, k), mix(e[1], -.10, 1 - (1 - v) ** 1.7), mix(e[2], .16 + u * .9, k)], b = smooth(0, .35, u); return [X(mix(top[0], low[0], b)), H * (mix(top[1], low[1], b) + .02 * Math.sin(u * 22 + sd) * v * (1 - v) * 4), H * W * mix(top[2], low[2], b)]; }, 14, 9, { flip: !fw, loc: (u, v) => [v, u * 4, 3 + v * .99] });
  // the back: one long slope behind the crest, and one that follows the inner edge of the face down and along the run
  g.set(WAVE, R()); g.surf((u, v) => { const q = crm(RIDGE, u * .60), k = 1 - (1 - v) ** 1.7; return [X(q[0] - .25 * v * (1 - u)), H * mix(q[1], -.07, k), H * W * (.08 - (.30 + .75 * smooth(0, .8, u)) * v)]; }, 16, 7, { flip: fw, loc: (u, v) => [v, u * 5, 4 + v * .99] });
  g.set(WAVE, R()); g.surf((u, v) => { const q = bez(FACE[0], u * .8), k = 1 - (1 - v) ** 1.7, r = crm(RIDGE, .60), b = smooth(.30, 0, u); return [X(mix(q[0], r[0], b) + .30 * v * (1 - u)), H * mix(mix(q[1], r[1], b), -.07, k), H * W * (mix(q[2], .08, b) - (.40 + .65 * (1 - u)) * v)]; }, 16, 7, { flip: fw, loc: (u, v) => [v, 5 + u * 4, 4 + v * .99] });
  // white lip: a thin edge along the tail, full at the crest, ending in a rounded tip
  g.set(FOAM, R()); g.tube(K.sample(t => { const q = crm(RIDGE, mix(.08, 1, t)); return [X(q[0]), H * q[1], H * W * (.10 + .04 * Math.sin(t * 5 + sd))]; }, 30), t => H * (.028 + .088 * smooth(.30, .56, t) * (1 + .20 * Math.cos((t - .60) * TAU * 6)) - .012 * smooth(.85, 1, t)), { raw: true, seg: 8, capH: .9 });
  const drop = (P, r) => { g.set(FOAM, R()); g.tube(K.sample(t => { const c = crm(P, t); return [X(c[0]), H * c[1], H * W * (.16 + .16 * smooth(0, .5, t) + (P[0][0] < -.7 ? .12 : 0))]; }, 14), t => H * r * (.45 + .55 * smooth(0, .55, t)), { raw: true, seg: 7, capH: .95 }); };
  drop([[-.62, .72], [-.42, .92], [-.16, .97], [.03, .84], [.02, .68], [-.08, .66]], .088); if (H > 1.5) drop([[-1.12, .36], [-.98, .58], [-.74, .66], [-.54, .54], [-.55, .39], [-.65, .38]], .080);
}

/** Breakers are modelled once per variant and then stamped, so a whole sea costs little more than a few of them. */
const MOULDS = new Map();
function wave(g, h, k, m, dt, foot) { // foot: [where it stands, packed; minus how large it may be when turned]
  const H0 = h > 1.3 ? 2.2 : 1, id = `${H0}/${k}/${m}`; let t = MOULDS.get(id);
  if (!t) { t = new g.constructor(); const R = rng(k * 37 + (m < 0 ? 5 : 11) + H0 * 100); breaker(t, H0, [1.0, 1.12, .94][k], R, m, [1, .84, 1.14][k]); MOULDS.set(id, t); }
  g.with({ s: h / H0 }, q => { const P = t.P.a, N = t.N.a, L = t.L.a, D = t.D.a, b = q.count; for (let i = 0; i < t.count; i++) { const a = i * 3, d = i * 4; q.set(D[d], (D[d + 1] + dt) % 1, foot[0], foot[1]); q.v([P[a], P[a + 1], P[a + 2]], [N[a], N[a + 1], N[a + 2]], [L[a], L[a + 1], L[a + 2]]); } for (let i = 0; i < t.I.length; i += 3) q.tri(b + t.I[i], b + t.I[i + 1], b + t.I[i + 2]); });
}

/** Row j of the sea: how far the crest line at a (along the view's width) sits from the viewer. */
const ROW = 6.4, crest = (j, a) => j * ROW + 1.0 * Math.sin(a * .26 + j * 2.1) + .35 * Math.sin(a * .61 + j * 4.7);
/** Little covered jar, one unit across the belly, for pinnacles and ridge ends. */
function miniJar(g, p, r, sy = 1) { g.with({ p, s: [r, r * sy, r] }, q => { q.set(M.H, .5); q.lathe(K.fillet([[.02, 0], [.55, 0], [.62, .2], [.95, .72], [1.0, 1.08], [.78, 1.5], [.5, 1.74], [.46, 1.95]], .16, 3), { seg: 22, vy: true, ref: 1 }); q.set(M.METAL, .5); q.lathe(K.fillet([[.4, 1.93], [.66, 1.93], [.7, 2.0], [.66, 2.07], [.4, 2.07]], .03, 2), { seg: 20 }); q.set(M.H, .9); q.lathe(K.fillet([[.62, 2.05], [.56, 2.28], [.32, 2.6], [.08, 2.74]], .1, 2), { seg: 20, vy: true, ref: 1 }); q.set(M.METAL, .5); q.lathe([[.08, 2.7], [.2, 2.9], [.19, 3.06], [.08, 3.24], [.01, 3.4]], { seg: 12, crease: 80 }); }); }

export default defineStyle({
  id: 'porcelain', n: 14, name: 'Blue and white porcelain', blurb: 'Hand-painted cobalt under a crackled glaze, with a sculpted ceramic sea.', accent: '#e8b14a', chrome: { bg: '#f1efe9', ink: '#22356f', hi: '#b98a34' },
  sun: { az: -150, el: 52, color: '#fff4e4', int: 1.22, soft: .0042 }, amb: { sky: '#dfe3ea', gnd: '#a9a8ac', k: .56 }, exposure: 1.0, tone: 'none',
  post: { ao: { r: .8, k: 1.0, tint: '#3a4668' }, bloom: .1, bloomTh: .9, mirror: false, dof: { near: 14, far: 16, max: .011, nearBand: 8, farBand: 8 } },
  land: { water: -2.15, wob: .16, wf: .3, rough: 0, dome: 0, tm: 1.7, wm: 2.1, islet: [2.3, 1.9] },
  metrics: { towerR: 1.38, towerH: 5.55, roofH: 3.6, wallH: 3.6, gateH: 4.5, wallT: 1.15, towerTop: .6, bridgeW: 2.0, gate: { w: 1.4, h: 2.45, shape: 'ogee' }, win: { w: .95, h: 1.7, shape: 'ogee' }, slit: { w: .32, h: .66, shape: 'pointed' } },
  kit: {
    prof: t => 1.12 - .16 * t + .05 * (1 - clamp(t / .06)), corbels: null, ringOut: 1.13, ringH: .42, merlonN: 15, merlonH: .3, wallMerlonH: .3, merlonGap: .52, gateMerlons: 5, stringcourse: false, niche: null, pilasters: false, merlonMat: M.TRIM,
    parapet(g, c) {
      const { R, H, k } = c, ro = R * k.ringOut, ri = ro - .22; g.set(BALL, .3); g.lathe(K.fillet([[R * .95, H - .5], [R * 1.0, H - .36], [ro - .02, H - .2], [ro, H - .1]], .06, 3), { seg: 44, vy: true, ref: R }); g.set(M.TRIM, .5); g.lathe(K.fillet([[ro, H - .1], [ro, H + k.ringH], [ri, H + k.ringH], [ri, H + .06], [.02, H + .06]], .07, 3), { seg: 48, vy: true, crease: 40, ref: R });
      const n = k.merlonN, w = TAU * (ro - .11) / n; K.ring(g, n, ro - .11, H + k.ringH, (q, i) => { g.set(M.TRIM, K.hash(i, 9)); k.merlon(q, w * .62, k.merlonH, .24, c, i); }, .1);
    },
    merlon(g, w, h, d, c, i) { g.with({ p: [0, h / 2 - .03, 0] }, q => q.box(w, h + .06, d, { r: .075, jit: .008, seed: i })); },
    drum: null, flag: null,
    roof(g, c) { // ginger-jar bulb, waisted neck, lid with gilt rim
      const { R, H, kk } = c, h = 1.18, B = [[.74, -.36], [.74, -.02], [.84, .18], [1.06, .46], [1.16, .8], [1.08, 1.14], [.86, 1.4], [.62, 1.56], [.53, 1.72], [.53, 2.0]], sm = K.sample(t => { const f = t * (B.length - 1), i = Math.min(B.length - 2, Math.floor(f)), k = f - i, a = B[Math.max(0, i - 1)], b = B[i], d = B[i + 1], e = B[Math.min(B.length - 1, i + 2)]; return [0, 1].map(z => (z ? h : R * .92) * .5 * (2 * b[z] + (d[z] - a[z]) * k + (2 * a[z] - 5 * b[z] + 4 * d[z] - e[z]) * k * k + (3 * b[z] - a[z] - 3 * d[z] + e[z]) * k * k * k)); }, 24);
      g.with({ p: [0, H + .42, 0] }, q => {
        q.set(JAR, .2); q.lathe(sm, { seg: 44, vy: true, ref: R }); const y = 2.0 * h;
        q.set(M.METAL, .5); q.with({ p: [0, y + .02, 0] }, z => z.tube(K.sample(t => [Math.cos(-t * TAU) * R * .69, 0, Math.sin(-t * TAU) * R * .69], 32).slice(0, 32), .055, { seg: 7, sub: 1, closed: true, up: [0, 1, 0] }));
        q.set(JAR, .8); q.lathe(K.fillet([[R * .52, y - .04], [R * .68, y], [R * .67, y + .1], [R * .56, y + .34], [R * .34, y + .62], [R * .16, y + .72], [.12, y + .8]], .09, 3), { seg: 36, vy: true, ref: R, crease: 70 });
        q.set(M.METAL, .5); q.lathe(K.fillet([[.09, y + .76], [.12, y + .82], [.2, y + .96], [.17, y + 1.1], [.06, y + 1.24], [.005, y + 1.34]], .05, 3), { seg: 16, crease: 80 });
      });
    },
    finial: null,
    towerBody(g, c) { // same carve as the kit, but the pattern space is the local position so the glaze has no seam
      const { R, H, k } = c, C = TAU * R, z = c.m.slit; g.set(BODY, .5); carve(g, { u0: 0, u1: C, v0: -.5, v1: H, w0: R - .5, w1: R, wrap: true, step: .3, vstep: .5, fine: .07, round: .05, openings: c.ops.map(o => ({ u: ((o.s % 1 + 1) % 1) * C, v: o.v, w: z.w, h: z.h, shape: z.shape, splay: .5, round: .03 })), map: (u, v, w) => { const r = w * k.prof(clamp(v / H)); return [Math.sin(u / R) * r, v, Math.cos(u / R) * r]; }, loc: (u, v) => [Math.sin(u / R), v, Math.cos(u / R)] });
      for (const o of c.ops) { const a = o.s * TAU, r = R * k.prof(clamp(o.v / H)); g.with({ p: polar(a, r, o.v), r: [0, a, 0] }, q => k.slit(q, c)); g.with({ p: polar(a, r - .3, o.v), r: [0, a, 0] }, q => k.slitFill(q, c)); }
    },
    slit(g, c) { const z = c.m.slit; g.set(M.METAL, .4); K.mould(g, { ...z, tw: .07, td: .08 }); K.slab(g, z.w + .16, .06, .08, [0, -.03, .02]); },
    slitFill(g, c) { g.set(M.GLASS, .5); K.pane(g, { ...c.m.slit, w: .6, h: 1 }); },
    battlement(g, c, a, b, s) {
      const { h, t, k } = c, L = b - a, z = s * (t / 2 - .13); g.set(M.TRIM, .5); g.with({ p: [(a + b) / 2, h - .17, z] }, q => q.box(L, .42, .32, { r: .06, div: [Math.ceil(L / .5), 0, 0], loc: [(a + b) / 2, h - .17, z] }));
      if (s > 0) { g.set(M.METAL, .5); K.slab(g, L, .05, .06, [(a + b) / 2, h - .43, s * t / 2 + .015], { r: .02 }); } const n = Math.max(1, Math.round(L / k.merlonGap)), w = L / n; for (let i = 0; i < n; i++) { g.set(M.TRIM, K.hash(i, 5, s + 3)); g.with({ p: [a + (i + .5) * w, h + .03, z] }, q => k.merlon(q, w * .62, k.wallMerlonH, .28, c, i)); }
    },
    gateTrim(g, c) { const z = c.m.gate; g.set(M.METAL, .5); K.mould(g, { ...z, tw: .08, td: .1, step: .05 }); },
    winTrim(g, c) { const z = c.m.win; g.set(M.METAL, .5); K.mould(g, { ...z, tw: .07, td: .09, step: .05 }); K.slab(g, z.w + .14, .07, .1, [0, -.03, .02], { r: .03 }); },
    // bridge
    pierW: .5, archTop: -.5, spring: -1.55, voussoirs: false, spanMat: M.F, railH: .5,
    pier: null, landing: null,
    deck(g, c) { const { L, w } = c; g.set(M.PATH, .5); g.with({ p: [0, -.03, L / 2 - .9] }, q => q.box(w * .98, .16, L + 2.6, { r: .05, div: [0, 0, Math.ceil(L / .6)], loc: [0, 0, L / 2] })); },
    rails(g, c) {
      const { L, w } = c, z0 = .05, z1 = L + .1, n = Math.max(3, Math.round((z1 - z0) / 1.35)); for (const s of [1, -1]) { const x = s * (w / 2 - .1);
        for (let i = 0; i <= n; i++) { const z = mix(z0, z1, i / n), e = i === n || i === 0; g.set(M.TRIM, .6); K.slab(g, e ? .24 : .2, .66, e ? .24 : .2, [x, .3, z], { r: .06 }); g.set(BALL, .9); g.with({ p: [x, .7, z] }, q => q.ball(e ? .13 : .11, { seg: 10 })); }
        const h = z1 - z0; g.set(M.TRIM, .5); for (const [y, t] of [[.1, .12], [.5, .13]]) g.with({ p: [x, y, (z0 + z1) / 2] }, q => q.box(.13, t, h, { r: .05, div: [0, 0, Math.ceil(h / .6)] })); const m = Math.round(h / .27); for (let i = 0; i < m; i++) { g.set(M.TRIM, .4); K.slab(g, .09, .36, .11, [x, .3, z0 + (i + .5) * h / m], { r: .035 }); } }
    },
    // glazed plinth: fluted sides, a ruffle of small waves at the foot, flower border on top
    island(g, c) {
      const { land } = c, y1 = land.water - .2; K.turf(g, land, { mat: M.GROUND, y: () => 0, droop: .16, out: .1, drip: 0, rim: .2 });
      for (const loop of land.rim(0, .13)) {
        const N = 13, n = Math.max(6, Math.round(loop.len / 1.05)), fl = s => { const x = s / loop.len * n, i = Math.floor(x), f = x - i; return Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2)) * (.8 + .4 * K.hash(i, 4)); };
        g.set(M.ROCK, .5); g.band(loop, N, (s, j) => { const t = j / N, k = smooth(.12, .5, t); return [.04 + .42 * t ** 1.5 + k * .52 * (fl(s) - .6) + .08 * Math.sin(PI * clamp(t * 5)), -.04 + (y1 + .04) * t]; }, { auxFn: s => fl(s) });
        // foot ruffle
        g.set(FOAM, .3); const am = s => .5 + .5 * Math.sin(s / loop.len * TAU * Math.round(loop.len / 2.3)); g.band(loop, 8, (s, j) => { const a = am(s), h = .16 + .62 * a * a, q = [[.3, h * .4], [.42, h * .9], [.56, h * 1.1], [.72, h * 1.05], [.8, h * .75], [.76, h * .45], [.86, h * .16], [1.02 + .2 * a, .02], [1.12 + .2 * a, -.1]][j]; return [q[0], land.water + q[1]]; }, { down: true });
        const m = Math.max(3, Math.round(loop.len / 3.4)), st = loop.len / loop.length, R = rng(4); for (let i = 0; i < m; i++) { const p = loop[Math.floor((i + .3 + R() * .4) / m * loop.length) % loop.length], d = i % 2 ? 1 : -1; g.set(FOAM, R()); g.with({ p: [p.x + p.nx * .95, land.water + .26, p.z + p.nz * .95], r: [-.35, Math.atan2(p.nx, p.nz), 0] }, q => spiral(q, { r0: .34, r1: .05, turns: 1.35, a0: d > 0 ? -.9 : PI + .9, dir: d, n: 16, sub: 2, seg: 7, rad: t => .1 * (1 - t * .55) })); g.tube([0, 1, 2, 3, 4].map(k => { const q = loop[(loop.indexOf(p) + d * -1 * k * 3 + loop.length * 4) % loop.length], o = 1.12 + .06 * k; return [q.x + q.nx * o, land.water + .06 - .03 * k, q.z + q.nz * o]; }), t => .1 * (1 - t * .8), { seg: 6, sub: 2 }); }
      }
    },
    dress(g, c) {
      const { land } = c; for (const loop of land.rim(-.38, .56)) { const R = rng(9); for (const p of loop) for (let k = 0; k < 2; k++) { if (k && R() < .45) continue; const o = -k * .42 + R.range(-.07, .07), x = p.x + p.nx * o, z = p.z + p.nz * o; if (c.onPath(x, z, .12) || land.foot(x, z) < .12) continue; blossom(g, [x, .09 + R() * .06, z], R.range(.27, .36), R); if (R() < .5) { g.set(M.LEAF, R()); g.with({ p: [x, .05, z], r: [1.2, R() * TAU, 0] }, q => q.leaf(.12, .26, { bend: .5, cup: .2, nv: 2, nu: 2, shape: v => Math.sin(PI * clamp(v * .92 + .06)) ** .8 })); } } }
    },
    // buildings: glazed tiles outlined in cobalt, gilt eaves, covered jars on the piers
    roofMat: M.G, bargeMat: M.TRIM, tileH: .40, tileW: .48, tileOpt: { shape: 'round', thick: .05, lift: .06, jit: .05, belly: .035, nu: 6 },
    ridge(g, c, o) { const y = x => o.y + o.sag(x, 1); g.set(M.H, .2); g.tube(K.sample(t => { const x = (t - .5) * o.L; return [x, y(x) + .06, 0]; }, 14), o.small ? .09 : .15, { raw: true, seg: 12 }); g.set(M.METAL, .5); for (const z of [-1, 1]) g.tube(K.sample(t => { const x = (t - .5) * o.L; return [x, y(x) - (o.small ? .02 : .04), z * (o.small ? .1 : .17)]; }, 10), .028, { raw: true, seg: 5 }); if (o.small) return; const n = Math.max(2, Math.round(o.L / 1.1)); for (let i = 1; i < n; i++) { const x = (i / n - .5) * o.L; g.set(BALL, .9); g.with({ p: [x, y(x) + .25, 0] }, q => q.ball(.095, { seg: 10 })); } for (const s of [-1, 1]) miniJar(g, [s * (o.L / 2 - .16), y(o.L / 2) + .12, 0], c.kind === 'chapel' ? .27 : .2); },
    roofDeco(g, c) { const { W, D, H, rise, k } = c, sl = rise / (D / 2), z = D / 2 + k.eaveOut + .03, y = H - k.eaveOut * sl; g.set(M.METAL, .5); for (const s of [-1, 1]) g.tube([[-W / 2 - k.vergeOut, y - .01, s * z], [0, y - .03, s * z], [W / 2 + k.vergeOut, y - .01, s * z]], .04, { seg: 6, sub: 4 }); },
    pinnacle(g, c, p, s) { const h = s * 1.0; g.with({ p }, q => { q.set(M.WALL, .6); q.with({ p: [0, h / 2, 0] }, b => b.box(s * .9, h, s * .9, { r: .07 })); q.set(M.TRIM, .5); K.slab(q, s * 1.15, .13, s * 1.15, [0, h, 0], { r: .05 }); q.set(M.METAL, .5); K.slab(q, s * 1.0, .05, s * 1.0, [0, h - .1, 0], { r: .02 }); miniJar(q, [0, h + .06, 0], s * .5, 1.12); }); },
    spireRoof(g, c, y, r, kk) { g.set(M.TRIM, .5); g.lathe(K.fillet([[.02, y - .04], [r * 1.05, y - .04], [r * 1.14, y + .03], [r * 1.1, y + .14], [.02, y + .14]], .04, 2), { seg: 28 }); miniJar(g, [0, y + .12, 0], r * 1.0); },
    chimney(g, c, p, h) { g.set(M.WALL, .6); g.with({ p: [p[0], p[1] + h / 2, p[2]] }, q => q.box(.42, h, .42, { r: .07, div: [0, 3, 0] })); g.set(M.TRIM, .4); K.slab(g, .56, .13, .56, [p[0], p[1] + h + .02, p[2]], { r: .05 }); g.set(BALL, .9); g.with({ p: [p[0], p[1] + h + .06, p[2]] }, q => q.lathe(K.fillet([[.12, 0], [.17, .14], [.1, .3], [.13, .36], [.07, .36]], .04, 2), { seg: 14 })); },
    terrace(g, c, y1) { const { land } = c; K.turf(g, land, { mat: M.GROUND, y: () => 0, droop: .14, out: .08, drip: 0, rim: .2 }); for (const loop of land.rim(0, .13)) { const N = 7, n = Math.max(6, Math.round(loop.len / .9)), fl = s => { const x = s / loop.len * n, f = x - Math.floor(x); return Math.sqrt(Math.max(0, 1 - (2 * f - 1) ** 2)); }; g.set(M.ROCK, .1); g.band(loop, N, (s, j) => { const t = j / N; return [.04 + .22 * t + .22 * smooth(.1, .5, t) * (fl(s) - .6) + .06 * Math.sin(PI * clamp(t * 5)), -.04 + (y1 + .04) * t]; }, { auxFn: s => fl(s) }); } },
    // the sea: groups of breakers in loose rows with open water between them, and small curls close to the island
    envLocal: true,
    env(g, c) {
      const { land } = c, W = (a, b) => [(a + b) * .7071, (a - b) * .7071], D = (a, b) => land.d(...W(a, b)), put = (a, b, h, R, m) => { const [x, z] = W(a, b); g.with({ p: [x, land.water, z], r: [0, -PI / 4 + R.range(-.16, .16), 0] }, q => wave(q, h, Math.floor(R() * 3), m, R(), [Math.floor((x + 128) * 8) + (z + 128) / 512, -clamp((land.d(x, z) - .5) / (2 * h), .3, 1)])); };
      const fits = (a, b, h, m, k) => [[-1.8, .1], [-.8, .9], [.2, 0], [.6, 1], [2, .6], [0, -.7]].every(([x, z]) => D(a + m * x * h, b - z * h) > k);
      for (let j = -5; j <= 5; j++) { const R = rng(j * 131 + 911); let a = -33 + R() * 5; while (a < 33) {
        const n = 1 + (R() < .72) + (R() < .3), big = R.range(1.9, 2.7), left = R() < .16; for (let i = 0; i < n; i++) { const h = big * [1, .72, .86][(i + (R() < .4)) % 3], m = left && !i ? -1 : 1, b = crest(j, a) + (i % 2 ? -.9 : .2) + R.range(-.3, .3); if (Math.hypot(a, b) < 31) for (const k of [1, .72]) if (fits(a, b, h * k, m, h * k > 1.2 ? 2.0 : 1.4)) { put(a, b, h * k, R, m); break; } a += h * R.range(2.3, 2.9); }
        a += R.range(2.6, 6.2); } }
      const R = rng(77); for (const loop of land.rim(2.0, .5)) { let s = R() * 4; for (let i = 0; i < loop.length; i++) { const p = loop[i]; s -= loop.len / loop.length; if (s > 0) continue; const a = (p.x + p.z) * .7071, b = (p.x - p.z) * .7071, h = R.range(.6, 1.15); if (fits(a, b, h, 1, .75)) { put(a, b, h, R, 1); s = R.range(4.2, 7.5); } } }
    },
  },
  glsl: {
    vertDecl: 'uniform vec4 uView;',
    // a painted breaker only works from the front, so each one swings round on its foot to face the reader
    vert: 'if(aDat.w<0.){vec3 ft=vec3(floor(aDat.z)/8.-128.,uWater,fract(aDat.z)*512.-128.),r=w.xyz-ft;float a=uView.x+.7853982,c=cos(a),s=sin(a);r*=mix(1.,-aDat.w,smoothstep(0.,.5,abs(sin(a*.5))));w.xyz=ft+vec3(r.x*c+r.z*s,r.y,r.z*c-r.x*s);n=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s);}',
    lib: LIB + SKYLIB + `
float sn(vec2 p){return textureLod(tNoise,p*.0625,2.6).r;} float sn2(vec2 p){return textureLod(tNoise,p*.0625+vec2(.37,.61),2.6).g;}
vec2 w_(vec2 z){return z+vec2(.6,-.4);}
/// brush-loaded leaf: pointed lens from the origin along angle a. returns pigment
float leaf_(vec2 p,float a,float L,float W){float c=cos(a),s=sin(a);p=vec2(c*p.x+s*p.y,-s*p.x+c*p.y);float t=p.x/L;if(t<0.||t>1.)return 0.;float w=W*pow(sin(PI*pow(t,.75)),.85);float d=w-abs(p.y);float rib=smoothstep(.004,.012,abs(p.y));return smoothstep(0.,.018,d)*mix(.62,1.,smoothstep(.0,W*.9,p.y+W*.2))*mix(.45,1.,rib);}
/// peony seen from the front
float bloom_(vec2 p,float R,float ph){float r=length(p)/R;if(r>1.15)return 0.;float a=atan(p.y,p.x+1e-5)+ph;float k=0.;
 float e1=.80+.2*pow(abs(cos(a*3.5)),.7);float s1=abs(sin(a*3.5));k=smoothstep(.03,-.03,r-e1)*(.42+.5*smoothstep(.55,1.,r/e1)+.35*(1.-smoothstep(.0,.16,abs(cos(a*3.5)))));
 float e2=.55+.12*abs(cos(a*2.5+1.));if(r<e2)k=.35+.55*smoothstep(.7,1.,r/e2)+.4*(1.-smoothstep(.0,.2,abs(cos(a*2.5+1.))));
 if(r<.24)k=.95-.6*step(.5,fract(a*1.3))*step(.1,r);return min(k,1.);}
/// curved spray: stem bends with curvature k from o along angle a; alternating leaves, bud at the tip
float spray(vec2 p,vec2 o,float a,float k,float L,float sz){p-=o;float c=cos(a),s=sin(a);p=vec2(c*p.x+s*p.y,-s*p.x+c*p.y);float r=1./k,sg=sign(r);float an=atan(p.x,(r-p.y)*sg);float t=an*abs(r),d=(abs(r)-length(vec2(p.x,p.y-r)))*sg;if(t<-.1||t>L+sz*1.4||abs(d)>sz*1.8)return 0.;
 float q=smoothstep(.022,.008,abs(d)-.006*(1.-t/L))*step(0.,t)*step(t,L)*.9;float sp=sz*.72;float n0=floor(t/sp);for(int i=-1;i<=0;i++){float n=n0+float(i);if(n<0.||n*sp>L-.04)continue;float g=mod(n,2.)*2.-1.;q=max(q,leaf_(vec2(t-n*sp,d*g),.72,sz*(1.-.35*n*sp/L),sz*.27));}
 q=max(q,leaf_(vec2(t-L,d),0.,sz*.9,sz*.3));return q;}
/// repeating flowering vine, columns of width W
float vine(vec2 q,float W,float sd){float H=2.5;float c=floor(q.x/W);float yy=q.y+hash12(vec2(c,sd))*1.2;float r=floor(yy/H);vec2 p=vec2(q.x-(c+.5)*W,yy-(r+.5)*H);float m=mod(c+r,2.)*2.-1.;p.x*=m;float s=W/1.75;p/=s;float h=H/s;
 float k=0.;k=max(k,spray(p,vec2(.62,-h*.5+.05),2.5,-1.05,1.45,.34));k=max(k,spray(p,vec2(.05,-.62),.35,1.5,1.0,.33));k=max(k,spray(p,vec2(-.1,-.5),2.9,-1.6,.7,.3));k=max(k,spray(p,vec2(.2,.2),.7,1.5,1.0,.29));k=max(k,spray(p,vec2(-.12,.28),2.3,-1.5,.95,.3));k=max(k,spray(p,vec2(-.02,.35),1.4,.9,.75,.24));
 vec2 f=p-vec2(.02,.05);float b=bloom_(f,.36,sd+c);k=max(b,k*step(.37,length(f)));vec2 f2=p-vec2(.52,.9);float b2=bloom_(f2,.17,c);k=max(k*step(.17,length(f2)),b2);return k;}
/// running scroll border, v in 0..1
float scrollB(float u,float v){float x=fract(u)-.5;vec2 p=vec2(x,(v-.5)*1.1);float r=length(p);float a=atan(p.y,p.x+1e-5);float s=abs(fract(r*5.-a/TAU)-.5)*2.;return max(step(.62,s)*step(r,.46),smoothstep(.09,.05,abs(v-.5-.38*sin(u*TAU)))*step(.4,r));}
vec3 cobalt(float k,vec2 w){k=sat(k*(.82+.3*sn(w*3.)));vec3 c=mix(${C('#ece9e2')},${C('#a9bbde')},smoothstep(.0,.3,k));c=mix(c,${C('#4766b4')},smoothstep(.25,.65,k));return mix(c,${C('#1e2f74')},smoothstep(.6,1.,k));}
float crackle(vec2 q,float px){vec2 u=q+(vec2(sn(q*2.),sn2(q*2.))-.5)*.5;float a=voro(u*1.6).y/1.6,b=voro(u*3.6+7.).y/3.6;return smoothstep(.012+px*.6,.002,a)*.8+smoothstep(.007+px*.4,.001,b)*.35*smoothstep(.4,.6,sn(q));}`,
    sky: `
/// porcelain hills on the horizon: white glaze, cobalt washed down from the crests
vec3 hill(vec2 q,float d,float h,vec3 hi,vec3 lo_,float sc,float sd){float n=nw(vec2(q.x+d*.35,d*.8+sd),vec2(9.*sc,7.*sc),1.)*.6+nw2(vec2(q.x-d*.5,d*.5+sd),vec2(21.*sc,9.*sc),1.)*.4;float k=smoothstep(.36,.66,n+.20*exp(-d*.7)-.14*smoothstep(.8,h,d));return mix(hi,lo_,k);}
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5){vec3 c=mix(${C('#8ea4c0')},${C('#dfe8f0')},smoothstep(-.1,.9,rd.y));
 // softbox and window light for the glaze
 vec3 q=normalize(vec3(-.62,.62,-.35));float b=smoothstep(.80,.93,dot(rd,q));vec3 q2=normalize(vec3(-.25,.7,.62));c+=vec3(1.,.97,.92)*b*5.+vec3(.8,.9,1.)*smoothstep(.9,.97,dot(rd,q2))*2.2;return c;}
 vec2 q=skyQ(uv);float x=q.x,y=q.y;vec3 c=mix(${C('#bcd0de')},${C('#8fb2cb')},smoothstep(.5,8.,y));c=mix(c,${C('#7199b8')},smoothstep(7.,15.,y));c+=.035*exp(-sq(rx(x,13.,48.)*.14))*smoothstep(0.,7.,y);
 // soft heaps of white cloud, modelled like the foam on the sea
 vec4 K=vec4(0,0,1,-9.);float X=x+uTime*.03;for(int i=0;i<4;i++){float f=float(i);vec3 a=i==0?vec3(1.6,5.0,3.3):i==1?vec3(22.6,6.6,3.0):i==2?vec3(33.5,5.4,3.6):vec3(41.,8.6,1.9);vec4 k=puffs(vec2(rx(X,a.x,48.),y-a.y),a.z*2.7,a.z,f*17.+3.);if(k.w>K.w)K=k;}
 {float m=smoothstep(-.02,.45,K.w);float l=sat(dot(K.xyz,normalize(vec3(-.55,.70,.5))));vec3 w=mix(${C('#a3b0c6')},${C('#f3f1ee')},smoothstep(.05,.8,l));c=mix(c,w,m*.92);}
 vec3 mist=${C('#c9d8e2')};
 // three ranges, each paler and softer than the one in front
 float j=nw(vec2(x,3.),vec2(5.,1.),1.)-.5,j2=nw(vec2(x,8.),vec2(13.,1.),1.)-.5;
 float h=1.2+1.3*(.5+.5*sin(x*TAU*4./96.+1.))+hump(rx(x,20.5,48.),.0,4.5,1.6,1.3)+1.2*j;float e=h-y;c=mix(c,mix(${C('#a9c0d6')},mist,smoothstep(.2,2.6,e)),smoothstep(-.06,.10,e));
 h=max(hump(sqrt(sq(rx(x,2.3,48.))+.12),.0,5.4,3.7,1.35),hump(sqrt(sq(rx(x,22.6,48.))+.2),.1,5.6,4.5,1.25));h=max(h,hump(sqrt(sq(rx(x,35.,48.))+.2),.0,6.5,3.2,1.3));h+=1.1*j+.45*j2-.25;e=h-y;c=mix(c,mix(hill(q,e,h,${C('#e9ecf1')},${C('#93a8c9')},1.,2.),mist,smoothstep(1.6,.1,y)*.8),smoothstep(-.05,.09,e));
 h=.45+.75*(.5+.5*sin(x*TAU*6./96.+4.2))+.55*(.5+.5*sin(x*TAU*14./96.+1.))+.5*j;float sh=(.3+.62*cum(x,60.,3.)+.18*cum(x,180.,5.))*smoothstep(.50,.62,nw(vec2(x,60.),vec2(3.,1.),1.5));float e2=h+sh-y;c=mix(c,mix(${C('#2f4a86')},${C('#8aa3cc')},cum(x+y*.7,150.,8.)*.7),smoothstep(-.04,.06,e2)*step(.02,sh)*.9);e=h-y;c=mix(c,hill(q,e,h,${C('#eef0f2')},${C('#6f8cbd')},1.7,9.),smoothstep(-.04,.07,e));
 c=mix(c,${C('#86a8c0')},smoothstep(.35,.52,-rd.y)*smoothstep(5.,2.,y));return mix(c,${C('#a6c0d3')},smoothstep(.55,.0,y));}`,
    surface: `
vec3 strokes(float v,float bright,vec2 w){float f=v*2.5+(sn(vec2(w.x*.35,w.y*.3+v))-.5)*2.6;float n=.5+.27*sin(f*TAU)+.2*sin(f*TAU*2.37+1.7)+(sn2(w*vec2(1.2,3.))-.5)*.35-.10;float a=1.-bright;vec3 c=mix(${C('#ebe9e4')},${C('#8fadd3')},smoothstep(.62,.50,n)*a);c=mix(c,${C('#4467ac')},smoothstep(.46,.34,n)*a);return mix(c,${C('#263f88')},smoothstep(.28,.14,n)*a);}
void surface(P p,inout S s){vec3 w=p.w;s.rough=.42;s.coat=1.;s.spec=vec3(.04);s.sss=.35;vec2 q=p.l.xy;float k=0.;
 if(p.m==M_WALL||p.m==M_E){
  bool tw=p.m==M_E;if(tw){q.x=(atan(p.l.x,p.l.z)+PI)*1.38;k=vine(q,${(TAU * 1.38 / 4).toFixed(4)},1.);k*=smoothstep(.12,.2,q.y)*smoothstep(4.9,4.75,q.y);k=max(k,.85*max(band(q.y,.1,.035),band(q.y,4.94,.03)));}
  else{k=vine(q*.98+vec2(.3,.7),1.75,5.)*step(.35,hash12(vec2(floor((q.x*.98+.3)/1.75),floor(q.y*.5))));k*=smoothstep(.25,.4,q.y);k=max(k,.8*band(q.y,.16,.03));}
  float in_=smoothstep(.12,.2,p.aux)*(1.-smoothstep(.85,.95,p.aux));k*=1.-in_;s.alb=cobalt(k,w.xz+w.y);if(!tw){float door=in_*step(p.l.y,2.4)*step(p.gn.x*0.+.0,1.)*step(.6,abs(p.gn.x));s.alb=mix(s.alb,${C('#32488e')}*(.75+.5*sn(w.yz*5.)),door*.9*step(p.l.z,.35));}
  s.alb=mix(s.alb,s.alb*vec3(.72,.66,.6),crackle(q,p.px)*.4);}
 else if(p.m==M_F){vec2 u=vec2(p.l.x,p.l.y);k=vine(u*1.35+vec2(.2,1.6),1.5,9.)*step(abs(p.gn.y),.5);k=max(k,.8*band(p.l.y,-.24,.03));s.alb=cobalt(k,w.xz);s.alb=mix(s.alb,${C('#5d78b6')},smoothstep(-1.5,-2.2,p.l.y)*.5);s.alb=mix(s.alb,s.alb*vec3(.72,.66,.6),crackle(u,p.px)*.3);}
 else if(p.m==M_C){float y=p.l.y/1.18;if(p.tint<.5){k=vine(vec2(p.l.x,y*1.35+.25),${(TAU * 1.38 / 4).toFixed(4)},3.);k*=smoothstep(.3,.36,y)*smoothstep(1.27,1.2,y);k=max(k,.9*max(band(y,.28,.03),max(band(y,1.3,.02),band(y,1.56,.02))));if(y>1.31&&y<1.55)k=max(k,.85*scrollB(p.l.x*2.076,(y-1.31)/.24));}
  else{float v=p.l.y-2.36;k=vine(vec2(p.l.x*1.0,v*2.4+.7),${(TAU * 1.38 / 5).toFixed(4)},7.)*smoothstep(.16,.2,v)*smoothstep(.7,.6,v);k=max(k,.9*max(band(v,.15,.02),band(v,.66,.025)));}s.alb=cobalt(k,w.xz+w.y);}
 else if(p.m==M_D){if(p.tint>.6){s.alb=mix(${C('#8fa6d8')},${C('#3a55a4')},.5+.5*sn(w.xz*4.));}else{float y=fract(p.l.y);k=max(.85*band(p.l.y,5.15,.03),.85*band(p.l.y,5.41,.03));k=max(k,.8*scrollB(p.l.x*2.768,(p.l.y-5.17)/.23)*step(5.18,p.l.y)*step(p.l.y,5.40));s.alb=cobalt(k,w.xz);}}
 else if(p.m==M_TRIM){float n=sn(w.xz*2.+w.y);s.alb=mix(${C('#efece5')},${C('#dcdcdc')},smoothstep(.45,.75,n));s.alb=mix(s.alb,${C('#c4a988')},smoothstep(.52,.7,sn2(w.xz*3.+w.y*2.))*.35);}
 else if(p.m==M_PATH||p.m==M_GROUND){vec2 g=abs(fract((p.m==M_PATH?p.l.zx:w.xz)*vec2(1.7,1.7)+.5)-.5)/1.7;float l=smoothstep(.02+p.px*.5,.005,min(g.x,g.y))*step(.6,p.gn.y);s.alb=mix(${C('#e8e6e1')},${C('#a3b1cc')},l*(p.m==M_PATH?.8:.45));if(p.m==M_GROUND)s.alb=mix(s.alb,${C('#5a75b4')},.85*band(w.y,-.09,.03));s.alb=mix(s.alb,s.alb*vec3(.75,.7,.64),crackle(w.xz*.8,p.px)*.25);s.rough=.5;}
 else if(p.m==M_ROCK){float t=p.tint<.2?sat(-p.l.y/1.7):sat(-w.y/2.2);float n=sn(vec2(p.l.x*1.1,p.l.y*.8))-.5,n2=sn2(vec2(p.l.x*3.6,p.l.y*1.1))-.5;float f=p.aux+n*.55;k=smoothstep(1.08,.45,f)*smoothstep(.3,.62,t+n*.35)*(.22+.85*sat(.5+n2*3.));k*=1.-.8*smoothstep(.86,1.,t);k=max(k,vine(vec2(p.l.x,-p.l.y)*1.25+vec2(0.,1.5),1.75,11.)*smoothstep(.58,.46,t)*smoothstep(.1,.16,t));k=max(k,.8*band(p.tint<.2?p.l.y:w.y,-.2,.022));s.alb=cobalt(k,w.xz+w.y);s.alb=mix(s.alb,${C('#b99f78')},smoothstep(.75,1.,t)*.35*sn(w.xz*3.));}
 else if(p.m==M_A){float id=floor(p.l.z+.001),u=p.l.x,v=fract(p.l.z+.001),n=sn(vec2(u*3.+p.tint*20.,p.l.y*1.3))-.5,m=sn2(vec2(u*7.,p.l.y*3.+p.tint*9.))-.5;vec3 c,wh=${C('#f0efeb')};
  // each stripe of the hollow: a white ridge, dark cobalt in the groove beside it, thinning to pale glaze
  if(id<2.5){float f=fract(p.l.y+n*.16*(1.-u));c=mix(${C('#23448f')},${C('#4f7ab6')},smoothstep(.14,.44,f+m*.5+n*.2));c=mix(c,${C('#93b6d3')},smoothstep(.50,.80,f+m*.5));c=mix(c,c*vec3(.55,.62,.80),smoothstep(.40,.0,v)*smoothstep(.75,.15,u)*.8);float wl=min(f,1.-f);c=mix(c,wh,smoothstep(.19+.06*n,.10+.05*n,wl)*smoothstep(1.05,.6,u));c=mix(c,wh,max(smoothstep(.10,.03,u+n*.08),smoothstep(.96,.99,v)));c=mix(c,${C('#6d93b6')},smoothstep(.66,.95,u+n*.2));}
  // shoulder and back: white glaze below the lip, long painted strokes running down into the sea
  else{float f=fract(p.l.y*1.25+n*.8+u*.6);c=mix(${C('#dfe6eb')},${C('#7fa4c6')},smoothstep(.05,.45,u+n*.4));c=mix(c,${C('#2f559c')},smoothstep(.27,.08,abs(f-.42)+m*.16)*smoothstep(.03,.22,u+n*.15)*.9);c=mix(c,wh,smoothstep(.13,.05,abs(f-.84)+m*.08)*smoothstep(1.,.5,u));c=mix(c,${C('#6d93b6')},max(smoothstep(.42,.82,u+n*.25),(id<3.5?.9:0.)*smoothstep(2.3,3.7,p.l.y+n)));}
  c=mix(c,${C('#8fa9c4')},.6*smoothstep(9.,2.5,toHz()));
  s.alb=c;s.rough=.25;}
 else if(p.m==M_B){s.alb=mix(${C('#f1efea')},${C('#8aa4d0')},smoothstep(.6,.75,sn(vec2(p.l.x*4.,p.l.y*.6)+p.tint*9.))*.5);}
 else if(p.m==M_G){if(p.aux>.5){s.alb=${C('#8fa3cc')};}else{float u=p.l.x,v=p.l.y+(1.-sqrt(max(1.-u*u,0.)))*.0;k=.95*smoothstep(.115,.085,v);k=max(k,.7*band(v,.17,.013));vec2 m=vec2(u*.24,(v-.40)*.58);float al=mod(floor(p.l.z)+floor(p.tint*3.),2.);k=max(k,al>.5?bloom_(m,.092,p.tint*6.)*.95:max(leaf_(m+vec2(0.,.07),1.57,.15,.032),max(leaf_(m+vec2(0.,.05),.75,.10,.026),leaf_(m+vec2(0.,.05),2.39,.10,.026))));k=max(k,.55*smoothstep(.62,.74,v));k=max(k,.35*smoothstep(.86,.97,abs(u)));s.alb=cobalt(k,w.xz+w.y)*.93;}}
 else if(p.m==M_H){if(p.tint<.35){float a=p.l.x*4.;k=.75*step(.5,fract(a+p.l.y*.6))*.9;k=.85*smoothstep(.10,.03,abs(fract(p.l.x*2.2)-.5));}else{float y=p.l.y;if(p.tint<.7){float n=abs(fract(p.l.x*8./TAU)-.5)*2.;k=smoothstep(.06,-.04,abs((y-.62)-(.30-.55*n*n))-.05)*.8;k=max(k,step(y,.62+.30-.55*n*n)*step(.2,y)*.42);k=max(k,.9*max(band(y,.14,.035),max(band(y,1.52,.03),band(y,1.74,.03))));vec2 m=vec2((fract(p.l.x*4./TAU)-.5)*1.57,y-1.15);k=max(k,bloom_(m,.24,1.));}else{k=max(.9*band(y,2.18,.03),.85*bloom_(vec2((fract(p.l.x*5./TAU)-.5)*.6,y-2.4),.12,2.));}}s.alb=cobalt(k,w.xz+w.y);}
 else if(p.m==M_WOOD){vec2 g=abs(fract(vec2(p.l.x+p.l.y,p.l.x-p.l.y)*3.)-.5);s.alb=mix(${C('#2c418a')},${C('#8ea5d2')},smoothstep(.06,.02,min(g.x,g.y)));}
 else if(p.m==M_ROOF){s.alb=mix(${C('#efece5')},${C('#4c69b0')},step(.5,p.aux)*.6);}
 else if(p.m==M_FLOWER){s.alb=mix(${C('#8fa2cd')},${C('#22336e')},sat(.62+(p.tint-.5)*.5+(.6-p.l.y)*1.1));s.rough=.4;}
 else if(p.m==M_GLOW){s.alb=${C('#dfe3ea')};}
 else if(p.m==M_LEAF){s.alb=mix(${C('#33498c')},${C('#6f88bf')},p.tint);}
 else if(p.m==M_METAL){s.alb=${C('#d29340')};s.metal=.85;s.rough=.28+.12*nz3(w*5.,p.gn);s.coat=.3;s.sss=0.;s.alb*=.85+.3*nz3(w*2.,p.gn);}
 else if(p.m==M_GLASS){s.alb=${C('#1c2648')}*.6;s.coat=.2;}
 else if(p.m==M_WATER){vec2 sh=shore(w.xz);vec2 z=camQ(w.xz);vec2 a=vec2(sn(z*vec2(.12,.17)),sn2(z*vec2(.12,.17)+3.))-.5;float near=smoothstep(3.6,.4,sh.y);
  // brush lines follow the rows of curls, and ring the island close in
  float jr=-z.y/6.6,cr=sin(z.x*.26+jr*2.1)+.35*sin(z.x*.61+jr*4.7);float f=mix(z.y*.42+cr*.42+a.x*2.6+a.y*1.0,sh.y*.62+a.x*.9,near);
  float l=sn(vec2(f*3.0,z.x*.05+a.y))*.62+sn2(vec2(f*mix(6.5,3.6,near),z.x*.10+a.x))*.38;float big=sn(z*vec2(.10,.2)+20.)*.7+sn2(z*vec2(.25,.5))*.3;float busy=smoothstep(.60,.42,big)*.8+.2;
  // glaze pooled darker in the hollows, brushed with long lines
  float ho=sn(vec2(z.x*.16,z.y*.30)+31.)*.65+sn2(z*vec2(.42,.8)+5.)*.35;vec3 c=mix(${C('#5c88ab')},${C('#84a9c2')},smoothstep(.36,.60,big));c=mix(c,${C('#3f679a')},smoothstep(.50,.36,ho)*.85);
  float br=sn2(vec2(f*6.,z.x*.22))-.5;c=mix(c,${C('#4470a4')},smoothstep(.52,.45,l+br*.10)*.62*busy);c=mix(c,${C('#274684')},smoothstep(.435,.37,l+br*.08)*.85*busy);c=mix(c,${C('#dbe4ea')},smoothstep(.600,.665,l+br*.08)*.42*mix(busy,1.,near*.5));
  // ripples ringing the shore, drawn with a loaded brush
  {float d=sh.y+(a.x+a.y)*1.5;float g=smoothstep(6.4,1.2,d)*smoothstep(.15,.7,sh.x);float t=fract(d*1.05-uTime*.02);float w=.5+.5*sin(d*2.1+a.x*9.);float gate=smoothstep(.40,.58,sn(vec2(atan(w_(z).y,w_(z).x)*3.,d*.8)));c=mix(c,${C('#2f5392')},smoothstep(.30,.0,abs(t-.35))*g*.62*gate);c=mix(c,${C('#e3eaee')},smoothstep(.09+.05*w,.02,abs(t-.72))*g*.72*gate);}
  c=mix(c,${C('#34548c')},smoothstep(.62,.72,sn(z*.9)*.6+sn2(z*3.1)*.4)*.30);c=mix(c,${C('#27447e')},smoothstep(1.7,.3,sh.x)*.45);c=mix(c,${C('#e6eaee')},smoothstep(.22,.04,sh.x)*.5);
  float hz=toHz();c=mix(c,${C('#a6c0d3')}*1.2,smoothstep(3.4,.1,hz)*smoothstep(.62,.4,abs(p.V.y)));s.alb=c*.78;s.h=(l*.10+sn(z*.8)*.22)*smoothstep(1.,5.,hz);s.rough=.22;s.sss=0.;}
}`,
    shade: `vec3 shade(P p,inout S s){vec3 c=min(shadeBase(p,s),vec3(1.5));if(p.m==M_A)c=min(c,s.alb*1.22+.07+.5*max(c-.95,0.));if(p.m==M_WATER){float f=pow(1.-sat(dot(s.n,p.V)),4.);c=min(c,s.alb*1.35+.10);c+=min(envMap(reflect(-p.V,s.n),1.),vec3(1.1))*(.05+.35*f);}return c;}`,
    finish: `vec3 finish(vec2 uv){vec3 c=sample_(uv);c=contrast(satu(c,1.02),1.16,.6)*.95;return c;}`,
  },
});
