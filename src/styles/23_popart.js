import { S } from '../render/common.glsl.js';
import { carve } from '../core/mesher.js';
import { defineStyle, DEFAULT } from '../kit/parts.js';
import { sideFrame } from '../kit/annex.js';
import * as K from '../kit/lib.js';
import * as Q from './_ga_pop.js';
const { M, TAU, PI, clamp, mix } = K, { cushion, gored, vtube, hoopPath } = Q;

// tint of a part = the ink it is printed with (see _ga_pop INKS); from 20 up a pattern of inks
const T = i => (i + .5) / 32, BASE0 = 20, CROWN = 21, BASE1 = 22, PEAR = 23;
const vinyl = (g, i, a = 0) => g.set(M.A, T(i), a), tube = (g, i, ...a) => { g.set(M.A, T(i), .2); vtube(g, ...a); }, paint = (g, i, a = 0) => g.set(M.E, T(i), a);
const cube = (g, s, p, o = {}) => { g.set(o.mat ?? M.B, o.tint ?? .2, o.aux ?? 0); g.with({ p, r: [0, o.r ?? 0, 0] }, q => q.box(s, o.h ?? s, o.d ?? s, { r: o.b ?? s * .13, loc: p })); };
/** Frame of soft tube around an opening. */
function frame(g, z, r, o = {}) {
  const b = Math.min(.42 + r, z.w * .5 + r), H = K.headPath(z.shape, z.w, z.h, 22), foot = o.foot ?? .04;
  if (K.isClosed(z.shape)) { const P = K.grow(H, r * .8).map(p => [p[0], p[1], 0]); vtube(g, [...P, P[0]], r, { up: [0, 0, 1], end: false, step: .08, flip: o.flip }); return; }
  let P = z.shape === 'rect' ? hoopPath(z.w + r * 1.9, z.h + r * .95, b, -foot) : K.resample([[z.w / 2 + r * .8, -foot], ...K.grow(H, r * .8).filter(p => p[1] > .02), [-z.w / 2 - r * .8, -foot]], .07);
  const L = P.reduce((a, p, i) => i ? a + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0, 0), leg = z.h + r - b + foot; vtube(g, P.map(p => [p[0], p[1], 0]), r, { up: [0, 0, 1], step: .1, seams: o.seams === false ? [] : z.shape === 'rect' ? [r * 1.0, leg, leg + b * 1.45, L - leg - b * 1.45, L - leg, L - r * 1.0] : [], ...o.tube });
}
/** The turf is roomier than the walls need: a round lobe around every tower, a bay behind each long wall. */
function spread(c) {
  const p = c.plan, L = p.land; if (!L.lobes) {
    const d0 = L.d, f0 = L.field, q = L.lobes = [], T = p.s.towers; for (const t of T) { const C = L.comps.find(k => k.t.some(a => Math.hypot(a[0] - t.x, a[1] - t.z) < 1.7)), N = C ? T.filter(o => C.t.some(a => Math.hypot(a[0] - o.x, a[1] - o.z) < 1.7)) : [t], x = N.reduce((a, o) => a + o.x, 0) / N.length, z = N.reduce((a, o) => a + o.z, 0) / N.length, l = Math.hypot(t.x - x, t.z - z), k = l > .1 ? .75 / l : 0; q.push([t.x + (t.x - x) * k, t.z + (t.z - z) * k, p.tr(t) + (T.indexOf(t) % 2 ? 2.0 : 2.35)]); }
    for (const f of p.W.values()) { if (f.L < 9) continue; const x = f.ox + f.ux * f.L * .82 - f.nx * 3.8, z = f.oz + f.uz * f.L * .82 - f.nz * 3.8; if (![...p.B.values()].some(b => [b.p0, b.p1].some(e => Math.hypot(e[0] - x, e[2] - z) < 4.5))) q.push([x, z, 3.4]); }
    L.d = (x, z) => { let d = d0(x, z); const w = .11 * Math.sin(x * 1.1 + z * .6 + 1) + .09 * Math.sin(z * 1.3 - x * .5); for (const s of q) { const e = Math.hypot(x - s[0], z - s[1]) - s[2] + w, h = Math.max(1.1 - Math.abs(d - e), 0) / 1.1; d = Math.min(d, e) - h * h * .275; } return d; }; L.field = (a, st) => f0.call(L, a + 3, st); L._f = null;
  }
  if (c.raised === undefined && c.land !== L) c.land.d = L.d;
}
/** Painted pillar of square blocks. kind 0 stepped, 1 notched, 2 plain with a yellow top. */
function totem(g, p, h, w, kind, seed) {
  const box = (x0, x1, y0, y1, z0, z1, aux = 0) => { g.set(M.C, (seed % 16 + .5) / 16, aux); const e = [(x0 + x1) / 2 * w, (y0 + y1) / 2 * h, (z0 + z1) / 2 * w]; g.with({ p: e }, q => q.box((x1 - x0) * w, (y1 - y0) * h, (z1 - z0) * w, { r: .012, loc: [e[0], e[1], e[2]] })); };
  g.with({ p: [p[0], p[1] - .05, p[2]] }, () => {
    if (kind === 0) { box(-.5, .5, 0, .33, -.5, .74); box(-.5, .5, .33, .66, -.5, .56); box(-.5, .5, .66, 1, -.5, .46); }
    else if (kind === 1) { box(-.5, .5, 0, .24, -.5, .5); box(.06, .5, .24, .40, -.5, .5, 1); box(-.5, .06, .24, .40, -.5, -.05, 1); box(-.5, .5, .40, .62, -.5, .5); box(-.5, .22, .62, .74, -.5, .22, 1); box(-.5, .12, .74, .86, -.5, .5, 1); box(.12, .5, .80, .86, -.5, .5); box(-.5, .5, .86, 1, -.5, .5); }
    else { box(-.5, .5, 0, .66, -.5, .5); box(-.44, .44, .66, 1, -.44, .44); }
  });
}
/** Ball on a neck, on top of anything. */
const ball = (g, r, y, i = Q.Y) => { vinyl(g, i); gored(g, K.sample(t => { const a = (t - .5) * PI * .985; return [Math.cos(a) * r, y + Math.sin(a) * r]; }, 10), { n: 5, k: 11, a0: -.4, pinch: .012, girth: r, nv: 16 }); };
const pear = (g, r, y, h, i = PEAR) => { vinyl(g, i); gored(g, [[.45, 0], [.84, .035], [.99, .16], [1, .30], [.88, .48], [.68, .66], [.48, .82], [.33, .95], [.26, 1.06]].map(([a, b]) => [a * r, y + b * h]), { n: 5, k: 12, a0: -.16, pinch: .035, girth: r, nv: 20 }); };
/** Rounded slab with a glossy skin (gatehouse box, ledges). */
const pad = (g, w, h, d, p, i, r = .14) => { vinyl(g, i, .5); g.with({ p }, q => q.box(w, h, d, { r, div: [3, 1, 3], loc: p })); };

export default defineStyle({
  id: 'popart', n: 23, name: 'Bouncy castle riso', blurb: 'An inflatable castle printed in pink, yellow and blue ink.', accent: '#19e3c2', chrome: { bg: '#f7efe4', ink: '#1d2444', hi: '#f0408c' },
  horizon: 15.6, sun: { az: -113, el: 44, color: '#ffffff', int: 1, soft: .0006 }, amb: { sky: '#ffffff', gnd: '#ffffff', k: 1 }, exposure: 1, tone: 'none',
  post: { ao: { k: .001 }, mirror: false, bloom: 0, fxaa: false }, // lines and dots are smoothed where they are drawn
  land: { rough: 0, dome: 0, wob: .30, wf: .26, tm: 1.8, wm: 2.75, reach: .3, back: 1.1, islet: [2.55, 2.3] },
  metrics: { towerH: 5.0, roofH: 3.3, wallH: 3.7, wallT: 1.2, gateT: 1.7, gateW: 2.75, gateH: 4.5, gate: { w: 1.5, h: 2.5, shape: 'rect' }, win: { w: .62, h: .95, shape: 'round' }, slit: { w: .74, h: 1.45, shape: 'round' }, door: { w: .9, h: 1.55, shape: 'round' }, towerTop: 1.2, parapet: .3 },
  kit: {
    towerVariant: i => i % 2, stringcourse: false, quoins: false, corbels: null, flag: null, drumH: 0, eave: 1, wallMat: M.WALL, plinth: false, barge: false, pilasters: false, niche: null,
    prof: t => 1.065 - .05 * clamp((t - .86) / .14) ** 2 - .10 * (1 - clamp((t - .02) / .22)) ** 2,
    towerBody(g, c) {
      const { R, H, k, idx } = c, odd = idx % 2, L = TAU * R; g.set(M.D, odd ? .9 : .1); // loc.y counts down from the crown
      carve(g, { u0: 0, u1: L, v0: -.4, v1: H, w0: R - .5, w1: R, wrap: true, step: .24, vstep: .3, fine: .07, round: .04, openings: c.ops.map(o => { const z = c.plan.size(o); return { u: ((o.s % 1 + 1) % 1) * L, v: o.v, w: z.w, h: z.h, shape: z.shape, splay: .3, round: .03 }; }), extra: null, map: (u, v, w) => { const a = u / R, r = w * k.prof(clamp(v / H)); return [Math.sin(a) * r, v, Math.cos(a) * r]; }, loc: (u, v, w) => [u / R, H - v, w / R] });
      for (const o of c.ops) { const a = o.s * TAU, r = R * k.prof(clamp(o.v / H)), cc = c.slitCtx(o); g.with({ p: K.polar(a, r, o.v), r: [0, a, 0] }, q => k.slit(q, cc)); g.with({ p: K.polar(a, r - .3, o.v), r: [0, a, 0] }, q => k.slitFill(q, cc)); }
      vinyl(g, odd ? BASE1 : BASE0); cushion(g, { R: R * 1.34, r0: R * .7, h: .92, y: .80, n: odd ? 8 : 5, a0: odd ? -.60 : -.10, pinch: .05, fat: .62 });
    },
    towerFoot: null, towerDeco: null,
    slit(g, c) { const z = c.m.slit, r = Math.min(.095, z.w * .16); vinyl(g, Q.Y, .2); g.with({ p: [0, 0, .03] }, q => frame(q, z, r, { foot: .02, seams: false })); paint(g, Q.Q); K.slab(g, z.w + r * 1.4, .07, .22, [0, -.02, .02], { r: .02 }); },
    slitFill(g, c) { const z = c.m.slit; g.set(M.GLASS, .2); K.pane(g, { shape: z.shape, w: z.w * 1.4, h: z.h * 1.1 }); },
    towerTop(g, c) {
      const { R, H, idx } = c, odd = idx % 2, q = R / 1.35, k = .45 + .55 * q;
      g.with({ s: [q, k, q], p: [0, H * (1 - k), 0] }, z => {
        vinyl(z, CROWN); cushion(z, { R: 1.80, r0: .8, h: .70, y: H + .60, n: 5, a0: -.16, pinch: .05, fat: .6 });
        vinyl(z, odd ? Q.B : Q.P); cushion(z, { R: 1.43, r0: .6, h: .62, y: H + 1.66, n: 5, a0: -.12, pinch: .05, fat: .62 });
        const h = odd ? 1.42 : 1.05; pear(z, 1.0, H + 2.05, h); ball(z, .58, H + 2.05 + h + .42);
      });
    },
    spireRoof(g, c, y, r, kk) { const h = 1.5 * kk, q = r * 1.12; vinyl(g, CROWN); cushion(g, { R: q * 1.15, r0: q * .4, h: q * .42, y: y + q * .2, n: 7, k: 8, nv: 10, pinch: .09, fat: .6 }); vinyl(g, Q.P); cushion(g, { R: q * .92, r0: q * .3, h: q * .36, y: y + q * .74, n: 7, k: 8, nv: 10, pinch: .09, fat: .6 }); pear(g, q * .66, y + q * .95, h * .75); ball(g, q * .36, y + q * .95 + h * .75 + q * .3); },
    turret(g, c, x, z, y, r = .56) { g.with({ p: [x, 0, z] }, q => { q.set(M.D, .1); q.lathe(K.sample(t => [r * (.92 + .1 * Math.sin(t * PI)), y - .9 + t * 1.9], 8), { seg: 28, vy: true }); vinyl(q, Q.B); cushion(q, { R: r * 1.3, r0: r * .5, h: r * .5, y: y - .75, n: 7, k: 8, nv: 10 }); c.k.spireRoof(q, c, y + .95, r * .95, .5); }); },
    // walls: soft coping in front, a walk between two rows of blocks
    battlement(g, c, a, b, s) {
      const { h, t } = c, L = b - a, z = s * (t / 2 - .19), n = Math.max(1, Math.round((L + .1) / .73)), w = L / n; if (L < .15) return; // (three of every four cubes keep a yellow face)
      paint(g, Q.B); g.with({ p: [(a + b) / 2, h - .2, s * (t / 2 - .16)] }, q => q.box(L, .3, .32, { r: .03, loc: [(a + b) / 2, h - .2, 0] }));
      if (s > 0) { const cut = a + L * (L < 2 ? .5 : .52), r = .285; for (const [u, v, i, e] of [[a - .04, cut + .02, Q.P, 0], [cut - .02, b + .04, Q.Y, 1]]) { const m = v - u, S = m > 1.5 ? [m * (e ? .92 : .5)] : []; tube(g, i, [[u, h - .30, t / 2 + .03], [v, h - .30, t / 2 + .03]], r, { seams: S, cap: .12, seed: u, up: [0, 0, 1], step: .4 }); } }
      else { paint(g, Q.L); g.with({ p: [(a + b) / 2, h + .09, s * (t / 2 - .52)] }, q => q.box(L, .24, .13, { r: .03, loc: [(a + b) / 2, h, 0] })); }
      for (let i = 0; i < n; i++) cube(g, .33, [a + (i + .5) * w, h + .12, z], { h: .33, b: .025, tint: s > 0 ? (K.hash(i, 3, 5) < .45 ? .15 : .35) : (K.hash(i, 7, 2) < .5 ? .65 : .85) });
    },
    gatehouse(g, c, o) {
      const { k, m } = c, w = m.gateW, D = m.gateT, H = m.gateH, z = m.gate, y0 = H - .82; g.set(M.WALL, .9);
      carve(g, { aux: (u, v, q, d) => 1 - Math.abs(2 * d - 1), u0: o.u - w / 2, u1: o.u + w / 2, v0: -.5, v1: y0 + .1, w0: -D / 2, w1: D / 2, step: .6, vstep: .5, fine: .085, round: .08, openings: [{ u: o.u, v: -.6, w: z.w, h: z.h + .6, shape: z.shape, round: .05 }], extra: null, map: (u, v, q) => [u, v, q], loc: (u, v, q) => [u - o.u, v, q] });
      g.with({ p: [o.u, 0, 0] }, q => {
        pad(q, w + .12, .74, D + .12, [0, y0 + .40, 0], Q.Q, .17); for (const s of [1, -1]) { tube(q, Q.P, [[-w / 2 - .10, y0 - .16, s * (D / 2 + .16)], [w / 2 + .10, y0 - .16, s * (D / 2 + .16)]], .35, { seams: [w * .30], up: [0, 0, 1], seed: s, cap: .26, step: .4 }); }
        const y = y0 + .77; paint(q, Q.Y); q.with({ p: [0, y - .02, 0] }, b => b.box(w - .75, .05, D - .75, { r: .02 })); for (const [L, r, d] of [[w + .02, 0, D / 2 - .16], [w + .02, PI, D / 2 - .16], [D - .3, PI / 2, w / 2 - .16], [D - .3, -PI / 2, w / 2 - .16]]) q.with({ r: [0, r, 0] }, b => { paint(b, r === PI ? Q.L : Q.B); b.with({ p: [0, y + .03, d - .06] }, v => v.box(L, .2, .2, { r: .04 })); });
        const put = (n, L, r, d, back) => { for (let i = 0; i < n; i++) q.with({ r: [0, r, 0] }, b => cube(b, .33, [-L / 2 + (n > 1 ? i / (n - 1) : .5) * L, y + .19, d], { h: .33, b: .025, tint: back ? .75 : K.hash(i, 5, n) < .5 ? .15 : .35 })); }; put(4, w - .34, 0, D / 2 - .13, 0); put(4, w - .34, PI, D / 2 - .13, 1); put(1, D - .4, PI / 2, w / 2 - .13, 1); put(1, D - .4, -PI / 2, w / 2 - .13, 0);
        for (const s of [1, -1]) q.with({ p: [0, 0, s * D / 2], r: [0, s < 0 ? PI : 0, 0] }, b => k.gateTrim(b, c, s));
      });
    },
    gateTrim(g, c) { const z = c.m.gate, big = c.t > .5, r = big ? Math.min(.33, z.w * .24) : Math.min(.13, z.w * .15); vinyl(g, Q.P, .2); g.with({ p: [0, 0, r * .62] }, q => frame(q, z, r, { foot: big ? .18 : .02, seams: big })); },
    winTrim(g, c) { const z = c.m.win, r = Math.min(.09, z.w * .15); vinyl(g, Q.Y, .2); g.with({ p: [0, 0, .04] }, q => frame(q, z, r, { seams: false })); if (!K.isClosed(z.shape)) { paint(g, Q.Q); K.slab(g, z.w + r * 2.4, .08, .2, [0, -.04, .05], { r: .025 }); } },
    winFill(g, c) { const z = c.m.win; for (const [r, d] of [[0, .02], [PI, .02]]) g.with({ r: [0, r, 0] }, q => { q.set(M.GLASS, .2); K.pane(q, { ...z, w: z.w * 1.3, h: z.h * 1.08, z: d }); }); },
    hallWinFill(g, c) { const z = c.m.win; g.set(M.GLASS, .2); K.pane(g, { ...z, w: z.w * 1.3, h: z.h * 1.08, z: 0 }); },
    door(g, c) { const z = c.m.gate; c.k.gateTrim(g, { ...c, t: .3 }, 1); const hy = K.headY(z.shape, z.w, z.h); g.set(M.WOOD, .5); g.with({ p: [0, 0, -.16] }, q => K.planks(q, { w: z.w * .98, h: z.h, n: Math.max(4, Math.round(z.w / .17)), top: x => Math.max(.2, hy(x)), d: .08, seed: c.seed })); g.with({ p: [z.w * .27, z.h * .42, -.06] }, q => ball(q, .06, 0)); paint(g, Q.W); K.slab(g, z.w + .5, .12, .46, [0, .02, .26], { r: .03 }); },
    // buildings: striped walls between soft tubes, roofs like air mattresses
    hallTrim(g, c) { const { W, D, H, rise } = c; for (let i = 0; i < 4; i++) { const L = i % 2 ? D : W, cut = c.ops.filter(q => q.kind === 'door' && Math.floor(q.s) === i).map(q => { const x = (q.s - i - .5) * L, w = c.plan.size(q).w / 2 + .3; return [x - w, x + w]; }); let run = [[-L / 2 - .1, L / 2 + .1]]; for (const [a, b] of cut) run = run.flatMap(([p, q]) => a > p && b < q ? [[p, a], [b, q]] : [[p, q]]); for (const [a, b] of run) if (b - a > .3) g.with(sideFrame(c, i, 0, 0, .04), q => { tube(q, i % 2 ? Q.Y : Q.P, [[a, .10, 0], [b, .10, 0]], .17, { up: [0, 0, 1], seams: b - a > 1.6 ? [(b - a) / 2] : [] }); }); if (!rise) g.with(sideFrame(c, i, 0, H * .52, .02), q => { tube(q, i % 2 ? Q.P : Q.Y, [[-L / 2 - .08, 0, 0], [L / 2 + .08, 0, 0]], .13, { up: [0, 0, 1], seams: [L / 2] }); }); } },
    gable(g, c, o) {
      const { k } = c, eo = o.eave ?? k.eaveOut, L = o.L + 2 * (o.verge ?? k.vergeOut), hw = o.D / 2, y0 = o.y - eo * o.rise / hw * .72, len = Math.hypot(hw + eo, o.y + o.rise - y0), n = Math.max(2, Math.round(len / (o.small ? .24 : .46))), r = len / n * .56;
      paint(g, Q.P); g.with({ r: [0, PI / 2, 0] }, q => q.extrude([[-hw - eo * .8, y0 + .02], [hw + eo * .8, y0 + .02], [0, o.y + o.rise]], L - .2, { bevel: .03 }));
      for (const s of [1, -1]) for (let i = 0; i < n; i++) { const t = (i + .45) / n, z = s * (hw + eo) * (1 - t), y = mix(y0, o.y + o.rise, t) + .02; tube(g, i % 2 ? Q.Y : Q.P, [[-L / 2, y, z], [L / 2, y, z]], r, { up: [0, 0, 1], seams: L > 2 ? [L * .33, L * .67] : [], seg: 12, seed: i * 3 + s }); }
      tube(g, Q.B, [[-L / 2 - .08, o.y + o.rise + r * .5, 0], [L / 2 + .08, o.y + o.rise + r * .5, 0]], r * 1.05, { up: [0, 0, 1], seams: L > 2 ? [L * .5] : [], seg: 14 }); if (!o.small) for (const s of [-1, 1]) g.with({ p: [s * (L / 2 - .12), 0, 0] }, q => ball(q, c.kind === 'chapel' ? .24 : .2, o.y + o.rise + r * 1.6 + .1));
    },
    leanRoof(g, c) { const { W, D, H, rise, k } = c, L = W + .5, eo = .25, len = Math.hypot(D + eo, rise), n = Math.max(2, Math.round(len / .46)), r = len / n * .56; paint(g, Q.P); g.with({ r: [0, -PI / 2, 0] }, q => q.extrude([[-D / 2, H - .1], [D / 2 + eo * .7, H - .2], [-D / 2, H + rise]], L - .2, { bevel: .03 })); for (let i = 0; i < n; i++) { const t = (i + .45) / n; tube(g, i % 2 ? Q.Y : Q.P, [[-L / 2, mix(H - .15, H + rise, t), mix(D / 2 + eo, -D / 2, t)], [L / 2, mix(H - .15, H + rise, t), mix(D / 2 + eo, -D / 2, t)]], r, { up: [0, 0, 1], seams: [L * .5], seg: 12, seed: i }); } k.chimney?.(g, c, [W * .3, H + rise * .4, -D * .1], rise * .7 + .9); },
    chimney(g, c, p, h) { totem(g, p, h + .1, .4, 2, 5); g.with({ p }, q => ball(q, .2, h + .2)); },
    crocket: null, pinnacle(g, c, p, s) { g.with({ p }, q => { cube(q, s * 1.1, [0, s * .5, 0], { tint: .1 }); vinyl(q, Q.P); cushion(q, { R: s * .72, r0: s * .2, h: s * .3, y: s * 1.25, n: 6, k: 7, nv: 8 }); ball(q, s * .42, s * 1.8); }); },
    // bridge
    archTop: -.5, pierW: .46, spring: -1.55, spanMat: M.F, voussoirs: false, deckT: .1,
    spans(g, c) { DEFAULT.spans(g, c); const x = c.w * .43; c.eachArch((zc, r, sy, hh) => { for (const s of [1, -1]) for (const [d, w, i, o] of [[.035, .07, Q.W, .03], [.10, .05, Q.L, .015]]) g.with({ p: [s * (x + o), sy, zc], r: [0, s * PI / 2, 0] }, q => { paint(q, i); q.sweep(K.sample(t => [Math.cos(t * PI) * (r - .02 + d), Math.sin(t * PI) * (hh - .02 + d)], 26), K.rrect(w, .06, .012, 1, 0, 0)); }); }); for (const s of [1, -1]) { paint(g, Q.P); K.slab(g, .07, .10, c.L + .5, [s * (x + .06), -.13, c.L / 2], { r: .015 }); paint(g, Q.B); K.slab(g, .06, .06, c.L + .5, [s * (x + .05), -.22, c.L / 2], { r: .012 }); } },
    pier(g, c, z) { const { w, k, y1 } = c, top = -.08; for (const s of [1, -1]) { g.set(M.H, .9); K.slab(g, .34, top - y1, k.pierW * .95, [s * (w * .43 + .07), (top + y1) / 2, z], { r: .02, loc: [z, 0, s], warp: q => { const f = 1 + .12 * K.smooth(-.1, -1, q[1] / (top - y1) * 2); q[0] *= f; q[2] *= f; } }); } },
    deck(g, c) { const { L, w } = c; g.set(M.PATH, .5); g.with({ p: [0, -.03, L / 2 - .9] }, q => q.box(w * .92, .13, L + 2.6, { r: .02, div: [0, 0, 2], loc: [0, 0, L / 2] })); },
    rails(g, c) {
      const { L, w } = c, z0 = -.05, z1 = L - .02, zs = [z0 + .15, ...c.piers, z1 - .15], m = (z0 + z1) / 2; for (const s of [1, -1]) { const x = s * (w / 2 - .06);
        for (const [i, y, h, d, o] of [[Q.B, .02, .13, .15, .0], [Q.W, .10, .05, .17, 0], [Q.P, .375, .05, .10, .02], [Q.Y, .425, .05, .15, .0], [Q.W, .455, .025, .07, -.02]]) { paint(g, i); K.slab(g, d, h, z1 - z0, [x + s * o, y, m], { r: .012, div: [0, 0, 0], jit: 0 }); }
        for (const z of zs.slice(1)) { cube(g, .34, [x, .27, z], { h: .62, b: .03, tint: .45 }); } for (let i = 0; i < zs.length - 1; i++) { const n = Math.max(2, Math.round((zs[i + 1] - zs[i]) / .36)); for (let j = 1; j < n; j++) { paint(g, [Q.Y, Q.V, Q.R, Q.W][(j + (s > 0 ? 0 : 1)) % 4]); K.slab(g, .055, .28, .065, [x, .24, mix(zs[i], zs[i + 1], j / n)], { r: .01, jit: 0 }); } } }
    },
    landing(g, c) { // a broken ring of pale stones and two painted blocks
      const R = K.rng(c.seed + 5), z = c.L + .70; for (let i = 0; i < 4; i++) { const a = -1.6 + i * .98, r = .74 + R() * .10; g.set(M.K, 2); g.with({ p: [.1 + Math.sin(a) * r, .03, z + Math.cos(a) * r * .85], r: [0, a + R.range(-.2, .2), 0] }, q => q.stone(.44, .19, .29, { planes: 11, seed: i + 3, bevel: .03, round: .3, jit: .02 })); } cube(g, .48, [-.12, .24, c.L + 1.95], { tint: .55, b: .012 }); cube(g, .30, [.72, .16, c.L + 1.15], { tint: .75, b: .012 });
    },
    // island
    turfOpt: { droop: .10, out: .05, drip: .1, lipMat: M.J, step: .3 }, cliffOpt: { w: [.55, 1.25], flare: .5, bevel: .022, round: .28, jit: 0, drop: .10 }, boulderOpt: null, island(g, c) { spread(c); DEFAULT.island(g, c); },
    cliff(g, c, loop, y1) { const k = c.raised ? .7 : 1; Q.crags(g, loop, y1, { k, first: Math.round(loop.len) % 7 }); Q.lumps(g, loop, c.land.water + .02, c.raised ? { k: .42, density: .3, out: .5 } : { k }); if (!c.raised) K.quay(g, c, loop, { rows: 4, bh: .21, th: .34, out: .16, y: .10, cap: true, mat: M.H, capMat: M.G, len: [.4, .8], capLen: [.5, .8], r: .015, max: 3.4 }); },
    rimTufts: null,
    dress(g, c) {
      spread(c); const { land, plan } = c, ts = plan.s.towers, free = (x, z, m = .55, f = .5) => land.d(x, z) < -m && land.foot(x, z) > f && !c.onPath(x, z, .5); let n = ts.length, mx = 0, mz = 0; for (const t of ts) { mx += t.x / n; mz += t.z / n; }
      const tt = [], put = (x, z, h, w, kind, seed) => tt.push([x, z]) && totem(g, [x, land.top(x, z), z], h, w, kind, seed); ts.forEach((t, i) => { const l = Math.hypot(t.x - mx, t.z - mz), a0 = l > .1 ? Math.atan2(t.x - mx, t.z - mz) : -PI / 2, R = plan.tr(t), odd = i % 2; if (i > 3) return; for (const [a, d] of odd ? [[-.57, 1.12], [.5, 1.0], [0, .9]] : [[0, 2.1], [.4, 1.8], [-.4, 1.5], [0, 1.0]]) { const x = t.x + Math.sin(a0 + a) * (R + d), z = t.z + Math.cos(a0 + a) * (R + d); if (free(x, z, .42, .28)) { put(x, z, odd ? 3.8 : 3.7, odd ? .92 : .66, odd ? 2 : 0, i * 4 + 1); break; } } });
      let k = 0; for (const f of plan.W.values()) { if (f.L < 7 || k > 1) continue; for (const q of [5.2, 4.8, 4.4, 3.7, 3.1, 2.6, 2.2, 1.75]) { const u = f.L * .5 + 2.3, x = f.ox + f.ux * u - f.nx * q, z = f.oz + f.uz * u - f.nz * q; if (!free(x, z, .55, .6)) continue; put(x, z, 5.0, .98, 1, 8 + k); k++; break; } }
      K.scatter(land, 1.7, 9, (x, z, d, f, r, isl) => { if (d > -.45 || f < .35 || c.onPath(x, z, .25) || r() < .35 || tt.some(t => Math.hypot(t[0] - x, t[1] - z) < 1.1)) return; const y = land.top(x, z), q = r(); if (q < .55) { const s = r.range(.16, .30); g.set(M.K, r()); g.with({ p: [x, y + s * .15, z], r: [0, r() * 6, 0] }, w => w.stone(s * 1.25, s * .55, s, { planes: 16, seed: Math.floor(r() * 99), round: .8, bevel: .05 })); } else if (q < .75) { const s = r.range(.2, .26); g.set(M.Q, r()); g.with({ p: [x, y + s * .3, z], r: [.3, r() * 6, 0] }, w => w.ball(s, { seg: 14 })); } else K.tuft(g, [x, y, z], r.range(.18, .28), 6, r, { w: .045 }); });
    },
  },
  glsl: {
    lib: Q.shapesGLSL({ sky: Q.SKY, tube: Q.TUBE, two: Q.SKY2, worm: Q.WORMS, sea: Q.SEA }) + Q.PRINT + `
int gI,gI2;float gV,gT,gSeam,gFlat;vec3 gF;
/// which side of a block this is: 0 top, 1 towards -x, 2 towards +z, 3 +x, 4 -z
int face(vec3 n){return n.y>.62?0:n.x*.707-n.z*.707<-.05&&n.x<-.4?1:n.z>.4?2:n.x>.4?3:4;}
float wrp(float x,float w){return x-w*floor(x/w+.5);}
vec2 turn(vec2 w,float a){float c=cos(a),s=sin(a);return vec2(w.x*c-w.y*s,w.x*s+w.y*c);}
/// where a point of the world lies on the page seen from the front, in page units
vec2 page(vec3 w){w-=vec3(-.8,3.,1.5);float z=(1.-dot(w,vec3(-.57566,.58070,.57566))/289.7)*.0253;return vec2(500.+dot(w,vec3(.70711,0.,.70711))/z,500.-dot(w,vec3(.41062,.81412,-.41062))/z);}
vec2 fragPg(){return vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)*1000./uRes.y;}
`,
    sky: `// flat ink shapes, one giant inflatable on top of them, all swaying a little
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5)return ink(${Q.L},0);if(uv.y<uView.y-.012)return ink(${Q.B},1); // behind the water
 gPx=1000./uRes.y;vec2 pg=vec2(uv.x*uRes.x,(1.-uv.y)*uRes.y)*gPx;vec2 q=skyQ(uv);q.x-=12.;float t=uTime,A=q.x*TAU/96.;
 // the page is mirrored at its sides and top so the picture joins after a full turn
 float far=smoothstep(12.5,17.,abs(wrp(q.x,48.)*step(abs(wrp(q.x,96.)),24.)+24.*step(24.,abs(wrp(q.x,96.)))));vec2 p=vec2(500.+fold(q.x,-12.,12.,.12)/.0253,322.-q.y/.0253);{float e=(p.x-500.)*.0253;p.x+=25.7*sign(e)*smoothstep(8.6,12.1,abs(e));}p.y=fold(p.y,-6.,2000.,14.);p.y=min(p.y,322.);
 p+=far*vec2(60.*sin(A*3.+p.y*.012),34.*sin(A*5.+p.x*.009));vec2 s=p+vec2(3.5*sin(p.y*.016+t*.23)+2.*sin(p.x*.011-t*.17),4.*sin(p.x*.0135+t*.27)+2.*sin(p.y*.02+t*.19))*smoothstep(322.,250.,p.y);
 float gr=speck(pg);vec3 c=mix(ink(${Q.B},1),ink(${Q.L},1)*1.08,smoothstep(200.,262.,s.y+(gr-.5)*70.+30.*sin(s.x*.012+1.))),k=c;
 // giant inflatable: shadow, body, shine
 vec3 a=vec3(99.,0.,0.),b=a;vec2 o=vec2(6.,9.);for(int i=K_tube0;i<K_tube0+3;i++){vec3 d=shape(s,i,16.);if(d.x<a.x)a=d;}vec3 hl=shape(s,K_tube0+3,8.);float aa=max(gPx*.75,.3);
 float body=smoothstep(aa,-aa,a.x)*smoothstep(-aa,aa,hl.x),sh=0.;
 // what the ring covers is not drawn
 if(body<1.){layPage(s,pg,K_sky0,K_skyM,c,k);for(int i=K_tube0;i<K_tube0+3;i++){vec3 d=shape(s-o,i,3.);if(d.x<b.x)b=d;}if(b.x<aa)sh=smoothstep(aa,-aa,b.x)*smoothstep(-aa,aa,shape(s-o,K_tube0+3,8.).x);}
 if(sh>0.&&body<1.){float l=luma(c);vec3 u=mix(mix(ink(${Q.N},1),vec3(.028,.075,.27),.6),ink(${Q.G},1),smoothstep(.08,.30,c.r-c.g));if(c.g>c.b)u=ink(${Q.O},2);c=mix(c,u,sh*(.94-.25*step(.8,gr)));}
 float rim=2.4*max(dot(a.yz,normalize(vec2(-.35,-1.))),0.);float inh=smoothstep(aa,-aa,hl.x);c=mix(c,ink(${Q.W},1),smoothstep(aa,-aa,a.x-rim)*step(.3,rim)*(1.-inh));
 if(body>0.){vec3 y=ink(${Q.Y},1);float dn=max(dot(a.yz,normalize(vec2(.35,1.))),0.);y=mix(y,ink(${Q.R},0),.42*smoothstep(-11.,-1.,a.x+(gr-.5)*12.)*smoothstep(.35,.9,dn)*smoothstep(150.,190.,s.y));y=mix(y,ink(${Q.C},1),.35*smoothstep(-22.,-8.,a.x+(gr-.5)*8.)*smoothstep(.3,.9,-a.z));
  float dk=length(s-vec2(925.,136.));y=mix(y,ink(${Q.R},0),.35*dots(pg,3.8,.75*smoothstep(18.,13.,dk)));y=mix(y,ink(${Q.R},0),.4*dots(pg,3.8,.6*smoothstep(150.,128.,abs(s.x-788.)+110.)*smoothstep(100.,125.,s.y)*smoothstep(170.,150.,s.y)));
  vec3 z=y;layPage(s,pg,K_two0,K_twoM,z,k);
  // wrinkles fan out from the folds
  c=mix(c,z,body);}
 // hem of the ring
 {float e=smoothstep(1.6+aa,1.6-aa,abs(hl.x+.6))*smoothstep(.25,.8,-hl.z);c=mix(c,ink(${Q.N},2),e*(1.-smoothstep(170.,185.,s.y)));}
 vec2 wq=s+vec2(4.*sin(t*.21+s.y*.02),3.*sin(t*.33+s.x*.012));lay(wq,pg,K_worm0,K_worm1,c,k);
 return c;}`,
    surface: `
void surface(P p,inout S s){vec3 l=p.l,n=p.gn;gPx=1000./uRes.y;gI=int(p.tint*32.);gI2=-1;gV=0.;gT=0.;gSeam=0.;gFlat=1.;gF=vec3(0.);s.alb=vec3(.5);
 if(p.m==M_A){gFlat=0.;int k=gI;if(k==${BASE0})gI=l.y<-.10?${Q.Y}:l.y<.30?${Q.B}:${Q.Y};else if(k==${CROWN})gI=l.y>.17?${Q.Y}:${Q.P};else if(k==${BASE1})gI=int(mod(floor(l.x),8.))==0?${Q.Y}:${Q.B};else if(k==${PEAR})gI=${Q.Y};
  if(p.aux>.1&&p.aux<.42)gSeam=smoothstep(.31,.35,p.aux)*.8;
  if(p.aux<.1&&l.z>0.){float e=abs(fract(l.x+.5)-.5)*l.z;float dash=k<${BASE0}?1.:1.;if(l.z>.36)gSeam=smoothstep(.026,.014,e)*step(.28,fract(l.y*9.))*step(abs(l.y),.92);}}
 else if(p.m==M_TRIM||p.m==M_METAL){gI=${Q.Y};gFlat=0.;}
 else if(p.m==M_ROOF){gI=${Q.P};gFlat=0.;}
 else if(p.m==M_WALL){gI=${Q.B};}
}`,
    shade: `
/// blown-up skin: flat ink, a stippled edge into the shade, hard white glints combed along the seams
vec3 skin(P p,int i,vec2 pg){vec3 n=p.gn,l=p.l;bool tube=p.aux>.1&&p.aux<.42,ring=p.aux<.1;float g=(speck(pg)-.5)*(p.aux>.42?.25:tube?.6:1.),st=ring?vnt(vec2(l.x*34.,l.y*1.3+float(i)))-.5:tube?(vnt(vec2(l.y*31.,l.x*4.))-.5)*.8:0.;
 float nl=dot(n,uSun),sh=smoothstep(.3,.7,p.sh);float t=nl+(tube?.26:.0)-(1.-sh)*(tube?.22:.14);vec3 c=ink(i,1);
 c=mix(c,ink(i,0),smoothstep(.66,.90,nl+g*.35+st*.16)*sh*.8);
 c=mix(c,ink(i,2),smoothstep(.10,-.12,t+g*.28+st*.20));c=mix(c,ink(i,3),smoothstep(-.34,-.52,t+g*.24+st*.16)*.8);
 float f=1.-sat(dot(n,p.V));c=mix(c,ink(i,0),smoothstep(.55,.60,f)*smoothstep(.74,.69,f)*smoothstep(.05,-.2,nl)*.5);
 vec3 h=normalize(uSun+p.V*.9);float s=dot(n,h),w=0.;if(tube){vec3 a=dFdx(p.w),b=dFdy(p.w);vec3 ax=normalize(cross(b,n)*dFdx(l.y)+cross(n,a)*dFdy(l.y)+1e-6);s=dot(n,normalize(h-ax*dot(h,ax)));float k=vnt(vec2(l.y*2.1+3.,float(i)));w=smoothstep(.984,.993,s+st*.008)*smoothstep(.46,.56,k+st*.1)*.75+smoothstep(.90,.95,s+st*.04)*smoothstep(.72,.86,vnt(vec2(l.y*26.,7.)))*.30;c=mix(c,ink(i,0),smoothstep(.93,.965,s+st*.03)*.55*sh);}
 else{int k=int(p.tint*32.);w=smoothstep(.928,.964,s+st*.014+g*.012);if(p.aux>.42)w*=.4;if(k==${PEAR})w=.55*smoothstep(.925,.96,s+st*.01);if(ring){float f=fract(l.x);w*=smoothstep(.05,.10,f)*smoothstep(.46,.38,f+st*.06);w+=.7*smoothstep(.90,.925,s+st*.03)*smoothstep(.60,.63,f)*smoothstep(.70,.67,f)+.45*smoothstep(.88,.92,s+st*.10)*step(.25,st);
  // the foot of a tower shines in short dashes on both sides of a seam
  if(k==${BASE0}||k==${BASE1}){float cb=vnt(vec2(l.y*30.,floor(l.x+.5)*7.))-.5;vec2 a=vec2((f-.13-cb*.05)/.075,(l.y-.30)/.26),b=vec2((f-.90+cb*.05)/.055,(l.y-.26)/.22);w=max(w*.4,(smoothstep(1.,.55,length(a)+cb*.5)+.7*smoothstep(1.,.55,length(b)+cb*.6))*smoothstep(-.15,.25,nl));}}}
 c=mix(c,ink(${Q.W},0),sat(w)*step(.3,sh));
 // creases gather where the skin is drawn in
 if(ring)c=mix(c,ink(i,2),step(.20,st)*smoothstep(.55,.95,abs(l.y))*.6);
 return c;}
/// far water: rows of torn lenses
float lens(vec2 p,float on,out float id){float r=floor(p.y),a=0.;id=0.;for(int i=0;i<2;i++){float o=float(i);float x=p.x+hash11(r*2.+o+11.)*9.,c=floor(x);vec2 h=hash22(vec2(c,r*2.+o));if(h.y>on)continue;float L=.18+.32*fract(h.x*7.3);vec2 d=vec2(x-c-.5-(h.x-.5)*.25,fract(p.y)-.5-(fract(h.x*17.)-.5)*.34);float s=.86+.14*sin(uTime*(.35+h.x*.5)+h.y*40.),n=vnt(vec2(x*7.+h.x*30.,r));float e=(1.-pow(abs(d.x)/(L*s),1.5))*(.06+.42*sq(fract(h.x*29.))*(.4+n)+.14*n)-abs(d.y+(n-.5)*.22);if(e>-.03){float q=smoothstep(-.03,.05,e);if(q>a){a=q;id=h.x;}}}return a;}
vec3 sea(P p,vec2 pg){float t=uTime;vec2 w=p.w.xz;vec2 q=page(p.w);q=vec2(fold(q.x,-24.,1024.,24.),fold(q.y,318.,1026.,16.));
 vec2 f=q+vec2(4.5*sin(q.y*.021+t*.31)+2.5*sin(q.x*.017-t*.23),4.5*sin(q.x*.018+t*.37)+2.2*sin(q.y*.034-t*.29+q.x*.01));
 vec3 c=ink(${Q.B},1),k=ink(${Q.B},4);float gr=speck(pg);float lt=smoothstep(.42,.62,vnt(f*.008+vec2(3.,9.)));c=mix(c,ink(${Q.L},1),lt*.6);k=mix(k,ink(${Q.L},4),lt*.6);
 layPage(f,pg,K_sea0,K_seaM,c,k);
 // lane of light under one side of the sky
 {float hz=toHz()/.0253;vec2 v=vec2(500.+(laneX(96.)-.495)/.0253,hz+322.);float lim=250.+14.*sin(v.y*.05),dn=575.+20.*sin(v.x*.02+1.)+.05*v.x;float m=smoothstep(lim+3.,lim-3.,v.x)*smoothstep(dn+2.,dn-2.,v.y)*smoothstep(-3.,3.,v.x+430.+60.*sin(v.y*.021)-90.*sq((v.y-450.)/130.));
  if(m>0.&&v.x>-900.){vec3 b=mix(ink(${Q.B},1),ink(${Q.L},1),.45*smoothstep(.4,.7,vnt(v*.012)));c=mix(c,b,m);k=mix(k,ink(${Q.B},4),m);float id,on=.72*smoothstep(262.,205.,v.x)*smoothstep(-260.,40.,v.x)*smoothstep(600.,560.,v.y);float a=lens(vec2(v.x/62.+t*.010,v.y/6.7),on+.06*step(v.x,300.),id);vec3 y=id>.95||(v.x<70.&&id>.66)?ink(${Q.E},1):mix(ink(${Q.Y},1),ink(${Q.C},1),.55);c=mix(c,y,a*m);k=mix(k,ink(${Q.Y},4),a*m);}}
 // far off the pattern runs out into a flat strip of sea, so the two prints never touch
 {float fd=toHz(),x=laneX(96.),a=.40+.15*sin(x*TAU/16.+1.)+.11*sin(x*TAU/9.6+.4)+.05*sin(x*TAU/4.+2.),aa=uView.z/uRes.y;float g=.07+.06*sin(x*TAU/12.+3.);c=mix(c,ink(${Q.L},1),smoothstep(a+g+aa,a+g-aa,fd));k=mix(k,ink(${Q.L},4),smoothstep(a+g+aa,a+g-aa,fd));float r=smoothstep(a+aa,a-aa,fd);vec3 z=mix(ink(${Q.B},1),ink(${Q.N},1),dots(pg,6.2,.42*smoothstep(a,0.,fd)));c=mix(c,z,r);k=mix(k,ink(${Q.N},1),r);}
 // rings, dots and torn foam around the rocks
 vec2 sh=shore(w);float n1=vnt(w*.62+t*.05),n2=vnt(w*1.7-t*.06),n4=vnt(w*3.+vec2(t*.08,0.)),aa;float e=mix(sh.y,sh.x,.5)+(n1-.5)*.62+(n2-.5)*.24+.05*sin(t*.6+n1*9.);aa=clamp(fwidth(e)*.75,p.px*.4,p.px*2.);
 if(e<1.6){float r2=smoothstep(1.24+aa,1.24-aa,e);c=mix(c,ink(${Q.B},1),r2);k=mix(k,ink(${Q.N},4),r2);
  // a darker swell inside the ring, thick here and thin there
  float cr=.98+.30*(vnt(w*.45+20.)-.5),r4=smoothstep(cr+aa,cr-aa,e+(n2-.5)*.25);c=mix(c,ink(${Q.N},0)*.62,r4);k=mix(k,ink(${Q.D},1),r4);
  float ed=.68+(n4-.5)*.08+(n2-.5)*.20;float r1=smoothstep(ed+aa,ed-aa,e);if(r1>0.){vec3 z=ink(${Q.W},1),zk=ink(${Q.W},4);float hu=vnt(w*.75+7.+n2);vec3 di=hu<.55?ink(${Q.B},1):hu<.68?ink(${Q.V},1):ink(${Q.P},1);float in_=.30+(n4-.5)*.16+(n2-.5)*.10,v=mix(.0,.36,smoothstep(in_-.03,in_+.03,e));v+=.34*smoothstep(.54,.70,vnt(w*1.15+3.))*smoothstep(in_+.02,in_+.14,e);float d=dots(pg,6.2,v);z=mix(z,di,d);zk=mix(zk,mix(ink(${Q.N},1),di*.3,.4),d);
   c=mix(c,z,r1);k=mix(k,zk,r1);}
  }
 return mix(k,c,smoothstep(.35,.65,p.sh));}
vec3 shade(P p,inout S s){vec2 pg=fragPg();vec3 n=p.gn,l=p.l;float sh=smoothstep(.35,.65,p.sh),gr=speck(pg);int F=face(n);
 if(p.m==M_WATER)return sea(p,pg);
 if(gFlat<.5){vec3 c=skin(p,gI,pg);return mix(c,ink(${Q.D},1),gSeam*.85);}
 if(p.m==M_GLASS)return mix(ink(${Q.D},1),ink(${Q.X},1),.5)+.0*l.x;
 if(p.m==M_WALL){float u=l.x-.53*l.y;vec3 c,k;
  if(abs(n.x)>.55&&p.aux>.02&&(p.tint<.7||abs(l.x)<1.2)){c=mix(ink(${Q.W},1),ink(${Q.L},1),dots(pg,6.,.30+.25*smoothstep(1.4,0.,l.y)));return mix(ink(${Q.H},1)*mix(vec3(1.),ink(${Q.N},1),dots(pg,6.,.4)),c,max(sh,.55));}
  if(n.y>.6)return ink(${Q.L},sh>.5?1:2);
  bool pl=p.tint>.7;int i=${Q.B};float a=wrp(u-1.88-.33,3.31),b=wrp(u-3.72-.40,3.31),e=wrp(u-2.54-.28,3.31),aa=p.px*1.2;c=ink(${Q.B},1);
  if(!pl){c=mix(c,ink(${Q.N},0)*.75,smoothstep(.28+aa,.28-aa,abs(e)));c=mix(c,ink(${Q.Y},1),smoothstep(.33+aa,.33-aa,abs(a)));c=mix(c,ink(${Q.P},1),smoothstep(.40+aa,.40-aa,abs(b)));float yy=step(abs(a),.33);c=mix(c,ink(${Q.O},1),yy*dots(pg,4.2,.34*smoothstep(1.2,.0,l.y)+.30*smoothstep(2.7,3.3,l.y)));}else c=mix(c,ink(${Q.L},1),.5*smoothstep(.3,.7,vnt(l.xy*1.2)));
  if(sh<.5&&n.z<.5)c=mix(c,ink(${Q.N},1),.55);return c;}
 if(p.m==M_D){ // tower shaft: pale skin with long glints; the crown throws a blue shade on it
  if(l.z<.93)return mix(ink(${Q.H},0),ink(${Q.L},1),dots(pg,4.,.4));
  float g=gr-.5,sz=atan(uSun.x,uSun.z),th=wrp(l.x-sz,TAU),nl=cos(th),x=th/1.5708;bool od=p.tint>.5;vec3 c=ink(${Q.S},1);float q=x+g*.10;
  c=mix(c,ink(${Q.S},0),smoothstep(.06,.10,q)*smoothstep(.34,.30,q)+.55*smoothstep(-.42,-.36,q)*smoothstep(-.12,-.16,q)+.5*smoothstep(.44,.46,q)*smoothstep(.52,.50,q));
  if(od)c=mix(c,ink(${Q.P},1),smoothstep(-.02,.02,x-.52+.10*(l.y-2.2)+g*.12));
  c=mix(c,ink(${Q.S},2),smoothstep(.86,1.06,x+g*.34)*(od?0.:1.));c=mix(c,ink(${Q.G},1),smoothstep(1.32,1.5,abs(x)+g*.3)*.8);c=mix(c,ink(${Q.E},0),smoothstep(.028,.018,abs(x-1.12)));
  // shade under the crown: deepest a little past the front, stippled where it turns away
  float dp=1.02*pow(sat((x+.2)/1.36),1.9)-.8*sat(x-1.16);float hd=smoothstep(.02,-.02,l.y-dp);vec3 bl=x>1.12?mix(ink(${Q.B},1),ink(${Q.E},1),step(.62,gr)*.7):ink(${Q.B},1);c=mix(c,bl*(x<.9?.88:1.),hd);if(sh<.5&&hd<.5&&l.y<2.)c=mix(c,ink(${Q.S},2),.5);
  if(od){c=mix(c,ink(${Q.P},1),step(2.72,l.y));c=mix(c,mix(ink(${Q.B},1),ink(${Q.Q},1),dots(pg,3.4,.3*smoothstep(3.0,3.4,l.y))),step(2.98,l.y));}
  float seam=smoothstep(.022,.010,min(abs(l.y-.66),od?min(abs(l.y-2.98),abs(l.y-2.72)):9.));c=mix(c,ink(${Q.G},3),seam*step(.3,fract(l.x*8.))*.8);
  float pk=step(.72,vnt(vec2(l.x*26.,1.)))*smoothstep(3.0,3.5,l.y);c=mix(c,ink(${Q.S},2),pk*(od?0.:.7));return c;}
 if(p.m==M_B||p.m==M_C){int i=${Q.Y};float v=0.;int d=${Q.O};
  if(p.m==M_B){int t=int(p.tint*10.);if(t<=2)i=F==0?${Q.Y}:F==1?${Q.C}:${Q.Y};else if(t==3)i=F==0?${Q.Y}:F==1?${Q.Y}:${Q.L};else if(t==4)i=F==0?${Q.Y}:F==1?${Q.C}:${Q.L};else if(t==5)i=F==0?${Q.Y}:F==1?${Q.P}:${Q.B};else if(t==6)i=F==0?${Q.Q}:F==1?${Q.L}:${Q.B};else if(t==7)i=F==0?${Q.L}:F==1?${Q.Q}:${Q.L};else i=F==0?${Q.Y}:F==1?${Q.L}:${Q.B};
   if(F==1&&(t<=2||t==4)){d=${Q.H};v=.12;}if(F==2&&t<=2){d=${Q.R};v=.10;}if(F==2&&t>4){d=${Q.V};v=.12;}if(t<=4)sh=1.;}
  else{ // painted bands, the lit side and the dark side of each band in inks that go together
   int sd=int(p.tint*16.),a=(int(floor(l.y/.42+8.))+sd)&7;
   if(F==0){i=sd==1||sd%3==1&&sd!=5?${Q.P}:${Q.Y};if(sd>7&&l.y<4.6)i=l.y>3.?${Q.X}:${Q.P};else if(sd>7){float z=fract((l.x+l.z*.3)*2.2);i=z<.5?${Q.L}:z<.62?${Q.W}:${Q.P};}}
   else{ivec2 e=a==0?ivec2(${Q.P},${Q.N}):a==1?ivec2(${Q.C},${Q.O}):a==2?ivec2(${Q.P},${Q.G}):a==3?ivec2(${Q.Y},${Q.O}):a==4?ivec2(${Q.B},${Q.N}):a==5?ivec2(${Q.Y},${Q.R}):a==6?ivec2(${Q.P},${Q.G}):ivec2(${Q.Y},${Q.P});i=F==1?e.x:e.y;if(F!=1){v=.20;d=i==${Q.O}?${Q.N}:i==${Q.R}?${Q.G}:i==${Q.P}?${Q.G}:${Q.B};}}
   if(sd==5&&l.y>2.53){v=0.;if(F==1)i=l.z<-.32+.30*(3.8-l.y)?${Q.Y}:${Q.P};else if(F!=0)i=${Q.B};}
   if(p.aux>.5&&F!=1&&F!=2)i=${Q.X};}
  vec3 c=mix(ink(i,1),ink(i,2),(1.-sh)*(p.m==M_C?.45:1.));if(v>0.)c=mix(c,ink(d,1),dots(pg,3.8,v));return c;}
 if(p.m==M_E){vec3 c=ink(gI,1);if(F==0)c=mix(c,ink(gI,0),.25);else if(F==1)c=mix(c,ink(gI,0),.1);else c=mix(c,ink(gI,2),.55);return sh>.5||F==2?c:mix(c,ink(gI,3),.55);}
 if(p.m==M_PATH){vec2 q=vec2(l.x/.405+.5*step(.5,1.)*0.,l.z/.405);vec2 a=abs(fract(q)-.5),dd=(.5-a)*.405;float ck=mod(floor(q.x)+floor(q.y),2.);float e=min(dd.x,dd.y);int i=ck<.5?${Q.Y}:${Q.X};vec3 c=ink(i,1);if(ck<.5&&hash12(floor(q))>.965)c=ink(${Q.R},1);if(ck<.5)c=mix(c,ink(${Q.C},1),.35*smoothstep(.5,.7,vnt(q*.6)));if(n.y<.5)c=ink(${Q.L},1);return c;}
 if(p.m==M_F){vec3 c;if(abs(n.x)>.7){c=n.x<0.?mix(ink(${Q.T},1),ink(${Q.L},1),dots(pg,5.,.42)):mix(ink(${Q.L},1),ink(${Q.N},1),dots(pg,5.,.3));}else{c=mix(ink(${Q.X},1),ink(${Q.O},0),dots(pg,5.4,.30));}return c;}
 if(p.m==M_H){if(p.tint>.85&&abs(l.z)>.5){float y=l.y;vec3 c;if(F==1||n.x<-.5)c=mix(ink(${Q.P},0),ink(${Q.W},1),smoothstep(-.2,-1.2,y+(gr-.5)*.6));else c=ink(${Q.L},n.z>.4?1:2);if(y>1.05)c=F==1||n.x<-.5?ink(${Q.Y},1):ink(${Q.R},1);return sh>.5||F!=1?c:mix(c,ink(${Q.H},2),.6);}
  vec3 c=ink(${Q.P},F==0?0:1);c=mix(c,ink(${Q.G},1),dots(pg,3.4,F==1?.10:.36));if(fract(p.tint*7.3)>.72)c=mix(ink(${Q.R},1),ink(${Q.G},1),dots(pg,3.4,.25));return sh>.5?c:mix(c,ink(${Q.G},2),.55);}
 if(p.m==M_G){vec3 c=F==0||n.y>.45?ink(${Q.W},1):F==1?ink(${Q.S},1):mix(ink(${Q.W},1),ink(${Q.P},1),dots(pg,3.4,.45));return sh>.5?c:mix(c,ink(${Q.H},1),.6);}
 if(p.m==M_J){return ink(${Q.N},n.x<-.3?0:1);}
 if(p.m==M_WOOD){return ink(p.tint>.5?${Q.P}:p.tint>.25?${Q.W}:${Q.B},1);}
 if(p.m==M_Q){float a=atan(l.x,l.z)/TAU*6.;int j=int(mod(floor(a+9.),4.));vec3 c=ink(j==0?${Q.P}:j==1?${Q.Q}:j==2?${Q.B}:${Q.S},dot(n,uSun)>.1?1:2);return sh>.5?c:c*.6;}
 if(p.m==M_K&&p.tint>1.){vec3 c=F==0?ink(${Q.W},0):dot(n,uSun)>.3?ink(${Q.S},0):ink(${Q.P},0);return sh>.5?c:mix(c,ink(${Q.H},1),.6);}
 if(p.m==M_K){float nl=dot(n,uSun);int i=p.tint>.8?${Q.G}:${Q.L};vec3 c=mix(ink(i,1),ink(${Q.Q},1),dots(pg,4.4,.30+.35*nl));c=mix(c,ink(${Q.O},2),smoothstep(.2,-.3,nl)*.7);return sh>.5?c:mix(c,ink(${Q.N},1),.6);}
 if(p.m==M_LEAF)return ink(p.tint>.5?${Q.O}:${Q.L},1);
 if(p.m==M_GROUND){vec3 c=ink(${Q.Y},1);c=mix(c,ink(${Q.C},1),.10);vec2 gd=vec2(dFdx(l.z),dFdy(l.z));float fr=dot(normalize(gd+1e-7),normalize(vec2(-.8,-.6)));float rim=smoothstep(-1.3,-.05,l.z+(gr-.5)*.25)*smoothstep(.1,.9,fr);
  c=mix(c,ink(${Q.W},1),rim*.8);c=mix(c,ink(${Q.O},1),.8*dots(pg,7.2,mix(.13,.04,rim)));float dn=.40+.22*smoothstep(-.2,-2.4,l.z);vec3 k=mix(mix(ink(${Q.Y},1),ink(${Q.O},1),.42),ink(${Q.O},4),dots(pg,5.4,dn+(gr-.5)*.22));return mix(k,c,sh);}
 if(p.m==M_ROCK){if(p.aux>.5)return ink(${Q.N},2);sh=mix(1.,sh,smoothstep(.02,.16,dot(n,uSun)));int i=int(p.aux*40.),d=int(l.z+.01);float v=l.z-float(d);vec3 c=ink(i,1),k=ink(i,4);
  if(v>.02){float h=dots(pg,fract(p.tint*37.)>.5?6.2:4.4,v);c=mix(c,ink(d,1),h);k=mix(k,ink(d,4),h);}
  c=mix(c,ink(${Q.W},0),smoothstep(.034+p.px,.034-p.px,l.x)*step(.5,l.y));return mix(k,c,sh);}
 return ink(${Q.B},1);
}`,
    finish: `/// id of the nearest surface within a pixel and a half: antialiased edge pixels hold a mix of two ids, which is neither
int nid(vec2 uv){vec2 h=1.5/uRes;int b=idAt(uv);vec4 n0=textureLod(tNor,uv,0.);float z=n0.w;int own=b;for(int k=0;k<4;k++){vec2 u=uv+vec2(k==0?h.x:k==1?-h.x:0.,k==2?h.y:k==3?-h.y:0.);vec4 n=textureLod(tNor,u,0.);if(n.w<z-.12){int j=idAt(u);if(j!=own||dot(n.xyz,n0.xyz)<.99){z=n.w;b=j;}}}return b;}
/// ink line at uv; a: extra width in pixels
float edge(vec2 uv,float a,int id){vec2 px=uv*uRes/uS,o=uS/uRes;vec4 i=idv(uv);bool out_=i.a>.9||id>30;
 // heavy line around the inflatables and the rocks, a fine one inside
 bool big=false,small=false;for(int k=0;k<4;k++){vec2 u=uv+vec2(k==0?1.:k==1?-1.:0.,k==2?1.:k==3?-1.:0.)*1.6*o;int j=idAt(u);bool q=j==${M.A}||j==${M.D}||j==${M.ROCK}||j==${M.J}||j==${M.C};big=big||q;small=small||j==${M.B}||j==${M.E}||j==${M.PATH}||j==${M.F}||j==${M.H}||j==${M.G};}
 vec2 wb=(vec2(nz(px*.05),nz2(px*.05))-.5)*.22*o;float lw=big&&!small?.62:id==${M.B}?.36:.44;lw+=a/uS;vec3 l=lines(uv+wb,lw);if(abs(uv.y-uView.y)<.004&&out_)l*=0.;
 bool veg=id==${M.LEAF};float ln=id==${M.ROCK}||id==${M.H}||id==${M.G}?seams(uv+wb,.62+a/uS):0.;return max(max(l.x,ln*.9),max(l.y*(id==${M.WALL}||id==${M.PATH}?.6:0.),l.z*(small&&!big?.55:.95)))*(veg?.3:1.);}
vec3 finish(vec2 uv){vec2 px=uv*uRes/uS,o=uS/uRes,h=1./uRes;vec3 c=vec3(0.);int id=idAt(uv);vec4 i=idv(uv);bool out_=i.a>.9||id>30;const vec2 J[4]=vec2[4](vec2(.125,.375),vec2(-.375,.125),vec2(.375,-.125),vec2(-.125,-.375));
 for(int k=0;k<4;k++)c+=textureLod(tRaw,uv+J[k]*h,0.).rgb*.25;// a cheap look round first, so that only pixels beside an edge pay for the full line
 vec4 n0=textureLod(tNor,uv,0.);float m=0.;for(int k=0;k<8;k++){float t=float(k)*.7854;vec2 u=uv+vec2(cos(t),sin(t))*(1.*o+1.*h);vec4 n1=textureLod(tNor,u,0.),i1=idv(u);if(abs(i1.r-i.r)>.01||abs(i1.g-i.g)>.008||dot(n1.xyz,n0.xyz)<.90||abs(n1.w-n0.w)>.14)m=1.;}
 if(m>0.){int ni=nid(uv);m=0.;for(int k=0;k<4;k++)m+=edge(uv+J[k]*h*2.6,0.,ni)*.25;m=smoothstep(.0,.92,m);}
 // a thin slip of bare paper beside the tall parts, where the plates did not meet
 if(out_&&m<.5){float a=0.;for(int k=0;k<10;k++){float t=float(k)*.6283;vec2 u=uv+vec2(cos(t),sin(t))*(k%2==0?3.4:2.6)*o;int j=idAt(u);if(j==${M.A}||j==${M.D})a+=1.;}c=mix(c,${S('#f6efe8')},smoothstep(.5,1.5,a)*.9);}
 c=mix(c,${S('#1b2140')},m);
 // riso: pinholes, uneven ink, paper tooth
 vec2 pg=px/.9,pa=vec2(pg.x*.92+pg.y*.39,pg.y*.92-pg.x*.39),pb=vec2(pg.x*.31-pg.y*.95,pg.y*.31+pg.x*.95);float g1=hash12(floor(pa*.9))*.5+hash12(floor(pb*1.47)+17.)*.5,g3=hash12(floor(pb*.93)+91.)*.5+hash12(floor(pa*1.93)+57.)*.5,g2=nz(px*.030),bl=smoothstep(.0,.35,c.b-c.r);
 c=mix(c,${S('#dfe4ea')},smoothstep(.72,.95,g1)*(.04+.17*bl)*(.4+.6*g2)*(1.-m*.8));c*=1.-smoothstep(.30,.05,g3)*(.04+.08*bl);c+=(g3-.5)*.04;
 return c;}`,
  },
});
