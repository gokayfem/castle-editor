import { C, S } from '../render/common.glsl.js';
import { defineStyle, DEFAULT } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { SKYLIB } from './_b_sky.js';
import { outward, FIXN, wave, oneGrid } from './_b_common.js';
import { COL, W, wool, yarn, even, stitch, fuzz, leaf, sprig, pom, pomFlower, daisy, stone, curl, isle, quilt } from './_b_felt.js';
const { M, TAU, PI, clamp, mix, rng, polar } = K;
// M_WALL orange roving, M_C cream roving, M_A felt by colour slot, M_B yarn by colour slot, M_F felt stones, M_ROCK brown core wool, M_FIBER flyaway hairs
const pad = (g, w, h, d, p, o = {}) => g.with({ p, r: o.rot || [0, 0, 0] }, q => q.box(w, h, d, { r: Math.min(w, h, d) * (o.k ?? .42), jit: .022, div: [Math.max(1, Math.round(w / .5)), Math.max(1, Math.round(h / .5)), Math.max(1, Math.round(d / .5))], seed: p[0] * 3 + p[1] + (o.seed ?? 0) }));
const cream = (g, t = .5) => g.set(M.C, t);
const ropeArch = (g, o, r, z, c = W.cream) => { const P = K.headPath(o.shape, o.w + r * 1.5, o.h + r * .75, 24).map(([x, y]) => [x, y, z]); yarn(g, even(P, .06), r, c, { turn: r * 5 }); };
const cone = [[W.pine], [W.rust, W.olive, W.crimson, W.rust, W.pine, W.olive, W.crimson], [W.olive, W.rust, W.crimson, W.rust, W.pine, W.crimson, W.olive, W.rust, W.crimson]];
const cone2 = [[W.pine], [W.rust, W.olive, W.pine, W.rust, W.olive, W.crimson, W.pine], [W.crimson, W.rust, W.olive, W.pine, W.crimson, W.olive, W.rust, W.pine, W.crimson]];
const quiltA = [W.rust, W.olive, W.crimson, W.pine, W.ochre], quiltB = [W.olive, W.rust, W.pine, W.crimson];
const sprinkle = (g, P, n, c, l, seed) => fuzz(g, n, c, R => P(R), { l, seed });

export default defineStyle({
  id: 'felt', n: 12, name: 'Needle felt', blurb: 'Soft wool castle with patchwork roofs, twisted yarn shores and stitched seams.', accent: '#fff2a8', chrome: { bg: '#f1e4d0', ink: '#4a2f22', hi: '#c9602f' },
  sun: { az: -80, el: 43, color: '#ffe8cc', int: 1.72, soft: .0034 }, amb: { sky: '#c3cddb', gnd: '#c49a7c', k: .5 }, exposure: 1, tone: 'none', horizon: 35,
  post: { ao: { r: .8, k: 1.4, tint: '#3a1c12' }, dof: { near: 15, far: 14, max: .009, nearBand: 9, farBand: 10 }, bloom: .06, bloomTh: .9 },
  land: { rough: .16, dome: .2, wob: .5, islet: [2.1, 1.95] },
  metrics: { towerR: 1.52, towerH: 5.7, roofH: 2.2, towerTop: .7, wallH: 3.6, gateH: 4.85, gateW: 3.1, bridgeW: 2.1, bridgeL: 9.7, win: { w: .95, h: 1.55 }, gate: { w: 1.72, h: 2.6 }, slit: { w: .3, h: .7 } },
  kit: {
    prof: t => 1.02 + .05 * (1 - K.smooth(0, .25, t)) - .03 * t, towerVariant: i => i % 2, bodyStep: .4,
    towerCarve: (u, v, w, d) => d - .05 * (K.noise3(u * 1.3, v * 1.3, 4) - .5) - .02 * (K.noise3(u * 4, v * 4, 9) - .5), wallCarve: (u, v, w, d) => d - .045 * (K.noise3(u * 1.3, v * 1.3, w) - .5),
    slitFill(g, c) { wool(g, W.dark, .3); K.pane(g, { shape: c.m.slit.shape, w: c.m.slit.w * 1.5, h: c.m.slit.h * 1.1, z: .1 }); }, slit(g, c) { ropeArch(g, c.m.slit, .06, .03); },
    towerDeco(g, c) { // one line of stitching, a few felted-in bricks, hairs
      const { R, H, k } = c, Q = c.rng, r = y => R * k.prof(clamp(y / H)), hit = (a, y) => c.ops.some(o => Math.abs(o.v + .3 - y) < .75 && Math.abs(Math.sin((o.s * TAU - a) / 2)) < .24), y0 = H * .62, P = []; for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, y = y0 + .06 * Math.sin(a * 2 + c.seed); if (!hit(a, y)) P.push([a, y]); } for (let i = 0; i + 2 < P.length; i += 2) if (P[i + 1][0] - P[i][0] < .1) { yarnDash(g, polar(P[i][0], r(P[i][1]) + .012, P[i][1]), polar(P[i + 1][0] + .02, r(P[i][1]) + .012, P[i + 1][1])); }
      for (let i = 0; i < 9; i++) { const a = i * 2.4 + Q(), y = Q.range(.7, H * .9); if (hit(a, y)) continue; g.set(M.WALL, Q() < .5 ? .2 : .8); g.with({ p: polar(a, r(y) - .01, y), r: [0, a, Q.range(-.08, .08)] }, q => q.box(Q.range(.38, .56), .24, .1, { r: .045, jit: .02, seed: i })); }
      sprinkle(g, z => { const a = z() * TAU, y = z() * H; return [polar(a, r(y), y), [Math.sin(a), 0, Math.cos(a)]]; }, 420, W.orange, .17, 5);
    },
    towerFoot: null, corbels: null, stringcourse: false, pilasters: false, niche: null,
    parapet(g, c) { // fat cream collar with rounded merlons
      const { R, H } = c, ro = R * 1.15, n = 11; cream(g); g.with({}, q => q.lathe(K.fillet([[R * .9, H - .42], [R * 1.06, H - .40], [ro, H - .16], [ro + .02, H + .14], [ro - .3, H + .16], [ro - .32, H - .1], [.05, H - .1]], .1, 4), { seg: 52 })); K.ring(g, n, ro - .15, H + .14, (q, i) => { cream(q, K.hash(i, 4)); q.with({ p: [0, .13, 0] }, z => z.box(TAU * ro / n * .56, .46, .34, { r: .105, jit: .03, seed: i })); });
      sprinkle(g, z => { const a = z() * TAU, e = z(); return e < .5 ? [polar(a, ro + .01, H - .2 + z() * .35), [Math.sin(a), .2, Math.cos(a)]] : [polar(a, ro - .15, H + .42 * z() + .1), [Math.sin(a) * .6, .8, Math.cos(a) * .6]]; }, 260, W.cream, .13, 8); stitch(g, Array.from({ length: 60 }, (_, i) => polar(i / 60 * TAU, ro + .03, H - .1)), W.stone, { closed: true, st: .19, r: .013 }); },
    drumH: .62, drum(g, c) { const { R, H, k } = c; g.set(M.WALL, .3); g.lathe([[R * .8, H - .1], [R * .82, H + k.drumH * .5], [R * .98, H + k.drumH + .06]], { seg: 32 }); },
    roof(g, c) {
      const { R, H, k, kk } = c, h = c.m.roofH * kk, r = R * 1.15, T = [0, .40, .80, 1], pat = c.idx % 2 ? cone2 : cone, pr = t => { const e = clamp(t); return [r * (1 - e) ** .92 * (1 + .05 * Math.sin(e * PI)) + .05 * (1 - e) + .02, h * e]; }, ph = c.idx * .3;
      g.with({ p: [0, H + k.drumH, 0] }, q => {
        wool(q, W.dark, .3); q.lathe(K.fillet([[.1, .05], [r * .9, -.06], [r * 1.03, -.04], [r * 1.04, .06], [r * .8, .2]], .04, 3), { seg: 40 });
        for (let row = 0; row < 3; row++) { const cols = pat[2 - row], n = cols.length, t0 = T[row], t1 = T[row + 1]; for (let i = 0; i < n; i++) { wool(q, cols[i]); const a0 = (i + row * .5) / n * TAU + ph, nu = n === 1 ? 26 : 8; q.surf((u, v) => { const t = mix(t0, t1, v), p = pr(t), a = a0 + u * TAU / n, uu = n === 1 ? 0 : u * 2 - 1, vv = v * 2 - 1, puff = .075 * (1 - uu ** 6) * (1 - (row === 2 && v > .5 ? 0 : vv ** 6)) - .01, l = p[0] + puff * .85; return [Math.sin(a) * l, p[1] + puff * .5, Math.cos(a) * l]; }, nu, 7, { loc: (u, v, s) => [u * p2(t0, r) * TAU / n, v * h * .5, i + row * 9] });
          if (n > 1) stitch(q, Array.from({ length: 6 }, (_, j) => { const p = pr(mix(t0 + .015, t1 - .015, j / 5)); return polar(a0, p[0] + .045, p[1] + .02); }), W.cream, { st: .125, r: .023 }); }
          if (row) stitch(q, Array.from({ length: 60 }, (_, j) => { const p = pr(t0); return polar(j / 60 * TAU, p[0] + .045, p[1] + .02); }), W.cream, { closed: true, st: .125, r: .023 }); }
        for (let row = 0; row < 3; row++) sprinkle(q, z => { const a = z() * TAU, t = mix(T[row], T[row + 1], z()), p = pr(t); return [polar(a, p[0] + .05, p[1] + .03), [Math.sin(a) * .8, .6, Math.cos(a) * .8]]; }, 70, [W.rust, W.olive, W.pine][row], .11, row);
        wool(q, W.dark); q.with({ p: [0, h - .03, 0] }, z => z.lathe(K.fillet([[.24, -.08], [.22, .06], [.1, .1], [.075, .26], [.06, .3]], .03, 3), { seg: 14 })); });
    },
    finial: null, barge: false, bargeMat: M.C, roofMat: M.A,
    // buildings wear the same patchwork as the towers
    gable(g, c, o) {
      const k = Object.assign(Object.create(c.k), { tileOpt: { rows: 0 }, slopeOpt: null, ridge: null }); DEFAULT.gable(g, { ...c, k }, o);
      const eo = o.eave ?? k.eaveOut, L = o.L + 2 * (o.verge ?? k.vergeOut), hw = o.D / 2, y0 = o.y - eo * o.rise / hw * .72, len = Math.hypot(hw + eo, o.rise), fl = Math.min(.12, eo * .4), prof = t => [(hw + eo) * (1 - t), mix(y0, o.y + o.rise, t) - fl * Math.sin(t * PI) * .9 + fl * .55 * (1 - t) ** 5], sag = (x, t) => -(o.sag ?? k.roofSag) * (1 - (2 * x / L) ** 2) * t;
      const rows = o.small ? 2 : Math.max(2, Math.round(len / .78)); for (const r of [0, PI]) g.with({ r: [0, r, 0] }, q => quilt(q, { L, prof, sag, rows, w: o.small ? .45 : .92, cols: quiltA, ph: r ? 3 : 0 }));
      yarn(g, even(K.sample(u => { const x = (u - .5) * L * 1.02; return [x, o.y + o.rise + sag(x, 1) + .07, 0]; }, 12), .07), o.small ? .07 : .115, W.cream, { turn: .5 }); if (!o.small) for (const s of [-1, 1]) pom(g, [s * L * .505, o.y + o.rise + .16, 0], .19, W.dark);
      if (!o.small) for (const r of [0, PI]) g.with({ r: [0, r, 0] }, q => sprinkle(q, R => { const t = R(), p = prof(t), x = (R() - .5) * L; return [[x, p[1] + sag(x, t) + .06, p[0] + .06], [0, .8, .6]]; }, Math.round(L * len * 9), W.olive, .11, 3));
    },
    leanRoof(g, c) {
      const { W: BW, D, H, rise } = c, k = Object.assign(Object.create(c.k), { tileOpt: { rows: 0 }, slopeOpt: null }); DEFAULT.leanRoof(g, { ...c, k });
      const eo = k.eaveOut, L = BW + 2 * k.vergeOut * .7, prof = t => [mix(D / 2 + eo, -D / 2 + .02, t), mix(H - eo * rise / D, H + rise, t) - .07 * Math.sin(t * PI)], sag = (x, t) => -.05 * (1 - (2 * x / L) ** 2) * t; quilt(g, { L, prof, sag, rows: Math.max(2, Math.round(Math.hypot(D + eo, rise) / .78)), w: .88, cols: quiltB, ph: 1 });
      yarn(g, even([[-L / 2, H + rise + .08, -D / 2 + .1], [L / 2, H + rise + .08, -D / 2 + .1]], .07), .10, W.cream, { turn: .5 });
    },
    pinnacle(g, c, p, s) { // stuffed post under a little four-colour cap
      const h = s * 1.15, sh = s * 2.3, r = s * .72, n = 6; g.with({ p }, q => { q.set(M.WALL, .6); q.with({ p: [0, h / 2, 0] }, b => b.box(s, h, s, { r: s * .18, jit: .015, seed: 5 })); cream(q, .5); q.with({ p: [0, h, 0] }, b => b.box(s * 1.32, s * .3, s * 1.32, { r: s * .13, jit: .015 }));
        for (let i = 0; i < n; i++) { const a0 = i / n * TAU, pr = t => r * (1 - t) ** .9 + .03; wool(q, [W.rust, W.olive, W.crimson][i % 3]); q.surf((u, v) => { const t = v, a = a0 + u * TAU / n, l = pr(t) + .05 * (1 - (u * 2 - 1) ** 6) * (1 - t); return [Math.sin(a) * l, h + .1 + sh * t, Math.cos(a) * l]; }, 5, 5, { loc: (u, v) => [u * r, v * sh, i] }); stitch(q, K.sample(t => polar(a0, pr(t * .92) + .022, h + .1 + sh * t * .92), 4), W.cream, { st: .13, r: .018 }); }
        pom(q, [0, h + sh + .12, 0], s * .2 + .03, W.dark); }); },
    flag(g, c) { const y = c.H + c.k.drumH + c.m.roofH * c.kk, s = c.idx % 2 ? 1 : -1, pw = 1.95, fh = .62; wool(g, W.dark); g.tube([[0, y, 0], [0, y + 1.0, 0]], .05, { seg: 7, raw: true }); g.with({ p: [0, y + 1.06, 0] }, q => q.ball(.12, { seg: 10 })); g.set(M.CLOTH, (W.flame + .5) / 16, 0, 0); g.with({ p: [0, y + .62, 0], r: [0, -.785 + (s < 0 ? PI : 0), 0] }, q => { for (const f of [1, -1]) q.surf((u, v) => { const e = Math.abs(v - .5) * 2, x = (.04 + u * (pw - .5 + .5 * e ** 1.3)), wv = Math.sin(x * 3.6) * .09 * Math.min(1, x * 2); return [x, (v - .5) * fh * (1 - .12 * u) + Math.sin(x * 2.6 + .4) * .08 * u, wv + f * .022]; }, 16, 6, { flip: f < 0, loc: (u, v) => [u, v, 0], swayFn: u => .04 * u }); }); },
    battlement(g, c, a, b, s) { const { h, t } = c, L = b - a, z = s * (t / 2 - .1); cream(g); pad(g, L + .1, .62, .44, [(a + b) / 2, h - .2, z], { k: .36 }); const n = Math.max(1, Math.round(L / .72)), w = L / n; for (let i = 0; i < n; i++) { cream(g, K.hash(i, 5, s + 3)); g.with({ p: [a + (i + .5) * w, h + .2, z] }, q => q.box(w * .62, .44, .42, { r: .10, jit: .03, seed: i })); }
      stitch(g, [[a, h - .44, s * (t / 2 + .115)], [b, h - .44, s * (t / 2 + .115)]], W.stone, { st: .18, r: .013 }); sprinkle(g, R => [[mix(a, b, R()), h - .3 + R() * .72, z + s * (R() < .6 ? .22 : 0)], [0, .6, s * .8]], Math.round(L * 34), W.cream, .13, 3); if (s > 0) { g.set(M.WALL, .2); pad(g, L, .2, t - .6, [(a + b) / 2, h - .2, 0]); } },
    merlon(g, w, h, d, c, i) { cream(g, K.hash(i, 3)); g.with({ p: [0, h / 2 - .06, 0] }, q => q.box(w * 1.12, h * 1.05, d * 1.45, { r: .10, jit: .03, seed: i })); },
    gateMerlons: 4, wallMerlonH: .42,
    gatehouse(g, c, o) { DEFAULT.gatehouse(g, { ...c, k: { ...c.k, wallMat: M.C } }, o); },
    gateDeco(g, c, o) { const { m } = c, w = m.gateW, T = m.gateT, H = m.gateH; for (const s of [1, -1]) { for (const x of [-1, 1]) { cream(g, .5); pad(g, .42, H - .35, .34, [o.u + x * (w / 2 - .14), (H - .35) / 2 - .1, s * (T / 2 - .02)], { k: .4 }); } cream(g, .5); pad(g, w + .16, .4, .4, [o.u, H - .3, s * (T / 2)], { k: .42 }); for (let i = 0; i < 4; i++) { cream(g, .1); pad(g, .3, .17, .1, [o.u + (K.hash(i, 3) - .5) * 1.3, 3.15 + (i % 2) * .42, s * (T / 2 + .02)]); } sprinkle(g, R => { const u = (R() - .5) * w, v = R() * H; return Math.abs(u) < m.gate.w / 2 + .3 && v < m.gate.h + .4 ? null : [[o.u + u, v, s * (T / 2 + (Math.abs(u) > w / 2 - .35 ? .17 : .01))], [0, .1, s]]; }, 190, W.cream, .13, 4); }
      cream(g, .6); pad(g, w - .5, .16, T - .5, [o.u, H - .22, 0]); },
    gateTrim(g, c) { ropeArch(g, c.m.gate, .15, .05); ropeArch(g, { ...c.m.gate, w: c.m.gate.w + .42, h: c.m.gate.h + .21 }, .09, .06); },
    gateFill(g, c) { const z = c.m.gate, top = K.headY(z.shape, z.w, z.h); wool(g, W.rust); K.bars(g, { w: z.w, h: z.h, y0: z.h * .62, nx: 5, ny: 4, r: .045, top, z: .1 }); for (const s of [1, -1]) g.with({ p: [s * z.w * .5, 0, -.25], r: [0, s * 1.2, 0] }, q => { for (let i = 0; i < 3; i++) { wool(q, i % 2 ? W.rust : W.flame); pad(q, .22, z.h * .9, .09, [-s * (.12 + i * .22), z.h * .45, 0]); } }); },
    winTrim(g, c) { const z = c.m.win; ropeArch(g, z, .1, .05); cream(g); pad(g, z.w + .42, .22, .3, [0, -.08, .06]); },
    wallDeco(g, c) { const R = c.rng, { t, h } = c, free = (u, v) => !c.ops.some(o => { const z = o.kind === 'gate' ? c.m.gate : c.m.win; return Math.abs(u - o.u) < z.w / 2 + .5 && v > o.v - .35 && v < o.v + z.h + .4; }); for (const s of [1, -1]) for (const [a, b] of c.runs) { cream(g, .0); pad(g, b - a, .5, .22, [(a + b) / 2, .12, s * (t / 2 + .02)], { k: .45 }); const n = Math.round((b - a) * 1.2); for (let i = 0; i < n; i++) { const u = R.range(a + .5, b - .3), v = R.range(.8, h - .8); if (!free(u, v)) continue; g.set(M.WALL, R() < .5 ? .15 : .75); g.with({ p: [u, v, s * (t / 2)] }, q => q.box(R.range(.34, .5), .22, .09, { r: .04, jit: .02, seed: i })); } sprinkle(g, z => { const u = mix(a, b, z()), v = z() * h; return free(u, v) ? [[u, v, s * t / 2], [0, 0, s]] : null; }, Math.round((b - a) * 36), W.orange, .16, 6); } },
    // bridge
    spanMat: M.C, pierW: .74, archTop: -.42, deckT: .16,
    spans(g, c) { DEFAULT.spans(g, { ...c, k: { ...c.k, voussoirs: false } }); c.piers = c.piers.slice(0, Math.max(0, c.na - 1)); c.eachArch((zc, r, sy, hh) => { for (const s of [1, -1]) { const P = Array.from({ length: 25 }, (_, i) => [s * (c.w * .43 + .03), sy + Math.sin(i / 24 * PI) * (hh + .1), zc + Math.cos(i / 24 * PI) * (r + .07)]); yarn(g, even(P, .06), .10, W.cream, { turn: .5 }); } }); },
    pier(g, c, z) { const { w, y1 } = c; for (const s of [1, -1]) { cream(g, .4); pad(g, .34, .1 - y1, .52, [s * (w * .43 + .05), (y1 + .1) / 2, z], { k: .45 }); } },
    deck(g, c) { const { L, w } = c, z0 = -1.4, z1 = L + .3, n = Math.round((z1 - z0) / .52), d = (z1 - z0) / n; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { cream(g, .25 + .7 * K.hash(i, j, 5)); const ww = (w - .36) / 3; g.with({ p: [(j - 1) * ww, .02, z0 + (i + .5) * d] }, q => q.box(ww * .97, .16, d * .96, { r: .055, jit: .014, seed: i * 3 + j })); } },
    rails(g, c) { const { L, w } = c, z0 = -.05, z1 = L - .02, zs = [z0 + .18, ...c.piers, z1 - .16]; for (const s of [1, -1]) { const x = s * (w / 2 - .06); cream(g, .5); g.with({ p: [x, .1, (z0 + z1) / 2] }, q => q.box(.26, .4, z1 - z0, { r: .11, div: [0, 0, 14], jit: .02 })); yarn(g, even([[x + s * .05, .28, z0], [x + s * .05, .28, z1]], .06), .085, W.cream, { turn: .42 }); yarn(g, even([[x + s * .12, -.12, z0], [x + s * .12, -.12, z1]], .06), .07, W.cream, { turn: .4 }); for (const z of zs) { cream(g, .8); g.with({ p: [x, .2, z] }, q => q.box(.4, .62, .42, { r: .15, jit: .02, seed: z })); } sprinkle(g, R => [[x + s * .12, R.range(-.1, .4), mix(z0, z1, R())], [s * .7, .7, 0]], 260, W.cream, .13, s + 3); } },
    landing: null,
    turfOpt: { droop: .62, out: .44, drip: .1, rim: .3 },
    terrace(g, c, y1) { const { k, land } = c; oneGrid(c, .5, .44, () => { K.turf(g, land, k.turfOpt); K.skirt(g, land, y1); for (const loop of land.rim(0, .3)) { g.set(M.ROCK, .5); k.cliff(g, c, loop, y1); } }); }, // a coarser grid: small steps need no more
    boulderOpt: { density: .42 },
    island(g, c) {
      const { land } = c, w = land.water, y1 = w - .5; oneGrid(c, 2.1, .34, () => { K.turf(g, land, c.k.turfOpt); K.skirt(g, land, y1);
      for (const loop of land.rim(0, .3)) { const B = rng(17); let q = 0, k = 0; while (q < loop.len - .5) { const wd = Math.min(B.range(1.3, 2.4), loop.len - q + .3), p = loop[Math.floor((q + wd / 2) / loop.len * loop.length) % loop.length], top = -.5, h = top - w + .5; q += wd; g.set(M.ROCK, B()); g.with({ p: [p.x - p.nx * .28, w - .4 + h / 2, p.z - p.nz * .28], r: [B.range(-.06, .06), Math.atan2(p.nx, p.nz), 0] }, z => z.box(wd * 1.16, h, 1.55, { r: .66, div: [2, 2, 1], jit: .10, seed: k++ * 5.1, warp: s => { s[2] += .12 * (.5 - s[1] / h) * (s[2] > 0 ? 1 : 0); } })); }
        const R = rng(8), n = Math.round(loop.len / 1.55); for (let i = 0; i < n; i++) { const p = loop[Math.floor((i + R()) / n * loop.length) % loop.length], big = R() < .42, h = big ? R.range(.72, 1.0) : R.range(.34, .55), o = big ? R.range(.26, .42) : R.range(.5, .68); stone(g, [p.x + p.nx * o, w + h * .5, p.z + p.nz * o], [big ? R.range(.5, .68) : h * 1.2, h, big ? .5 : h], R() < .85 ? W.stone : W.soil, R); }
        fuzz(g, Math.round(loop.len * 21), W.moss, (R, i) => { const p = loop[Math.floor(R() * loop.length)], q = R.range(-.3, .36); return [[p.x + p.nx * q, (q > .2 ? -.25 * R() : 0) - .02, p.z + p.nz * q], [p.nx * .6, .7, p.nz * .6]]; }, { l: .2 }); fuzz(g, Math.round(loop.len * 9), W.soil, R => { const p = loop[Math.floor(R() * loop.length)]; return [[p.x + p.nx * .5, R.range(w + .2, -.6), p.z + p.nz * .5], [p.nx, .2, p.nz]]; }, { l: .2, seed: 4 }); }
      const ring = (off, col, r, wob) => { for (const lp of land.rim(off, .16)) yarn(g, even(lp.map(p => { const q = wob(p.s, lp.len); return [p.x + p.nx * q, w + r * .8, p.z + p.nz * q]; }), r > .15 ? .06 : .085, true), r, col, { closed: true, turn: r * 7.5, seg: 10, amp: .17 }); };
      ring(.86, W.white, .17, (s, L) => .1 * wave(s, L, 3.1) + .05 * wave(s, L, 1.3, 2)); ring(1.32, W.teal, .105, (s, L) => .30 * wave(s, L, 9.5, 1) + .09 * wave(s, L, 3.2)); ring(1.62, W.teal, .055, (s, L) => .34 * wave(s, L, 15, 2) + .1 * wave(s, L, 4.1)); });
    },
    dress(g, c) {
      const { land, plan } = c, ok = (x, z, a = -.35, b = .12) => land.d(x, z) < a && land.foot(x, z) > b && !c.onPath(x, z, .15), top = (x, z) => land.top(x, z) + .02;
      const at = (t, a, r, fn, b) => { const q = plan.tr(t) + r, x = t.x + Math.sin(a) * q, z = t.z + Math.cos(a) * q; if (ok(x, z, -.3, b ?? .02)) fn(x, top(x, z), z); };
      plan.s.towers.forEach((t, i) => {
        const o = outward(c, t), a = Math.atan2(o[0], o[1]), R = rng(i * 7 + 3), f = -.785;
        at(t, f - 2.05, 1.2, (x, y, z) => { yarn(g, even([[x, y - .05, z], [x + .03, y + .45, z], [x, y + .8, z]], .06), .06, W.soil); g.with({ p: [x, y + .55, z], r: [0, f, 0] }, q => leaf(q, 1.35, 1.05, W.pine, { kind: 'oak', vein: W.olive })); });
        at(t, f - 1.5, .85, (x, y, z) => { pomFlower(g, [x, y, z], 1.0, .24, W.crimson, R); pomFlower(g, [x + .42, y, z + .25], 1.1, .25, W.crimson, R); sprig(g, [x - .1, y, z + .5], .85, W.ochre, R, { n: 2 }); });
        at(t, f - 1.02, .62, (x, y, z) => stone(g, [x, y + .2, z], [.52, .46, .5], W.pine, R)); at(t, f - .62, .16, (x, y, z) => stone(g, [x, y + .4, z], [.42, .92, .32], W.sage, R), -9); at(t, f + 1.05, .14, (x, y, z) => stone(g, [x, y + .4, z], [.38, .85, .32], W.sage, R), -9);
        at(t, f + .12, .36, (x, y, z) => { sprig(g, [x, y, z], 1.25, W.pine, R); const P = []; for (let k = 0; k <= 18; k++) { const b = f + .1 + k * .055, r = plan.tr(t) * 1.07 + .04; P.push([t.x + Math.sin(b) * r, y + .3 + .75 * Math.sin(k / 18 * PI) + k * .03, t.z + Math.cos(b) * r]); } yarn(g, even(P, .06), .042, W.sage); for (let k = 2; k < 18; k += 3) g.with({ p: P[k], r: [0, f + .1 + k * .055, 0] }, q => q.with({ r: [-.3, 0, k % 2 ? .7 : -.7] }, s => leaf(s, .42, .22, k % 2 ? W.sage : W.pine))); }, -9);
        at(t, f + .52, .85, (x, y, z) => { g.with({ p: [x, y + .02, z], r: [0, f + .2, 0] }, q => { q.with({ r: [-.35, 0, -.75] }, s => leaf(s, .85, .55, W.flame, { kind: 'oak', vein: W.rust })); q.with({ r: [-.45, 0, .7] }, s => leaf(s, .6, .4, W.rust, { kind: 'oak', vein: W.flame })); }); });
        at(t, f + .82, .75, (x, y, z) => { daisy(g, [x, y + .75, z], .3, W.pink, W.flame, R); sprig(g, [x + .1, y, z], .8, W.pine, R, { n: 3 }); }); for (const [b, r, col] of [[-1.0, 1.3, W.white], [-.72, 1.15, W.ochre], [1.15, 1.2, W.white]]) at(t, f + b, r, (x, y, z) => pom(g, [x, y + .1, z], .14, col));
      });
      for (const s of land.islets) { const R = rng(4), A = [[.55, .8, W.crimson, W.ochre, 1.05], [.95, -.75, W.flame, W.ochre, .8]]; for (const [u, v, c1, c2, l] of A) { const x = s.x + s.dx * u * .8 + s.dz * v, z = s.z + s.dz * u * .8 - s.dx * v; if (!ok(x, z, -.3)) continue; const y = top(x, z); g.with({ p: [x, y, z], r: [0, -.785, 0] }, q => { q.with({ r: [-.4, 0, .5] }, k => leaf(k, l, l * .72, c1, { kind: 'maple', vein: W.pine })); q.with({ r: [-.4, 0, -.85] }, k => leaf(k, l * .9, l * .55, c2, { vein: W.rust })); q.with({ r: [-.6, 0, -1.6] }, k => leaf(k, l * .6, l * .3, W.olive)); }); if (l < .9) pom(g, [x, y + .45, z], .2, W.rust); } }
      K.scatter(land, 1.05, 11, (x, z, d, f, R) => { if (!ok(x, z, -.5, .35)) return; const q = R(), y = top(x, z); if (q < .20) sprig(g, [x, y, z], R.range(.7, 1.0), R() < .6 ? W.pine : W.olive, R, { n: 3 }); else if (q < .34) sprig(g, [x, y, z], R.range(.7, .9), W.moss, R, { n: 3 }); else if (q < .46) pom(g, [x, y + .09, z], .13, [W.rust, W.white, W.flame][Math.floor(R() * 3)]); else if (q < .53) stone(g, [x, y + .1, z], [.34, .24, .28], W.sage, R); });
    },
    envLocal: true,
    env(g, c) { // neighbour islands pushed clear of whatever has been built, then loose yarn on the water
      const { land } = c, w = land.water, [x0, z0, x1, z1] = land.bounds(0), I = [], place = (dx, dz, dist, r) => { const l = Math.hypot(dx, dz); let d = dist; while (d < 90 && land.d(dx / l * d, dz / l * d) < r + 3.2) d += .5; const p = [dx / l * d, dz / l * d, r]; I.push(p); return p; };
      const A = place(8.0, -23.2, 25.0, 6.6), B = place(26.5, -8.6, 27.8, 7.4), D = place(-18.4, 5.4, 19.2, 5.2);
      const a = isle(g, A[0], A[1], A[2], -.1, w, 3), b = isle(g, B[0], B[1], B[2], .0, w, 8), d = isle(g, D[0], D[1], D[2], -.1, w, 5), f = -.785, R = rng(5);
      { const x = A[0] - 3.2, z = A[1] + 3.6, y = a.H(x, z) - .05; g.with({ p: [x, y, z], r: [0, f, 0], s: 1.7 }, q => { q.with({ r: [-.4, 0, 1.1] }, s => leaf(s, .8, .55, W.crimson, { vein: W.rust })); q.with({ r: [-.3, 0, -.15] }, s => leaf(s, .9, .8, W.flame, { kind: 'maple', vein: W.rust })); q.with({ r: [-.4, 0, -.9] }, s => leaf(s, .7, .6, W.flame, { kind: 'maple', vein: W.rust })); }); }
      { // patchwork field
        const n = [W.ochre, W.crimson, W.rust, W.olive]; let k = 0; for (let i = -1; i < 2; i++) for (let j = -1; j < 1; j++) { const cx = B[0] + i * 3.1 - .6, cz = B[1] + j * 3.6 + 1.2; wool(g, n[(k++ * 3 + 1) % 4]); g.surf((u, v) => { const x = cx + (u - .5) * 3.05, z = cz + (.5 - v) * 3.55; return [x, b.H(x, z) + .10 * (1 - (u * 2 - 1) ** 6) * (1 - (v * 2 - 1) ** 6) + .02, z]; }, 10, 10, { loc: (u, v, p) => [p[0], p[2], 0] }); const e = q => [q[0], b.H(q[0], q[1]) + .07, q[1]], P = [[-1.5, -1.75], [1.5, -1.75], [1.5, 1.75], [-1.5, 1.75]].map(([u, v]) => [cx + u, cz + v]); for (let s = 0; s < 4; s++) stitch(g, Array.from({ length: 6 }, (_, q) => e([mix(P[s][0], P[(s + 1) % 4][0], q / 5), mix(P[s][1], P[(s + 1) % 4][1], q / 5)])), W.cream, { st: .24, r: .035 }); }
        const [x, z] = b.at(f - .15, .86); daisy(g, [x, b.H(x, z) + .7, z], .62, W.flame, W.ochre, R); sprig(g, [x - 1.6, b.H(x - 1.6, z - .4), z - .4], .9, W.olive, R); }
      { const p = (u, v) => [D[0] + .7071 * (u + v), D[1] + .7071 * (u - v)], y = q => d.H(q[0], q[1]); let q = p(.2, 2.6); g.with({ p: [q[0], y(q), q[1]], r: [0, f, 0], s: 1.8 }, s => s.with({ r: [-.3, 0, -.1] }, k => leaf(k, .95, .85, W.crimson, { kind: 'maple', vein: W.rust }))); q = p(1.6, 1.2); for (let i = 0; i < 6; i++) stone(g, [q[0] + R.range(-1.4, 1.2), y(q) + .15, q[1] + R.range(-1.1, 1.1)], [.8, .55, .7], i % 2 ? W.pine : W.sage, R); q = p(2.6, 1.8); daisy(g, [q[0], y(q) + .8, q[1]], .4, W.rust, W.flame, R); q = p(3.0, 2.4); sprig(g, [q[0], y(q), q[1]], 1.1, W.olive, R, { n: 4 }); }
      const near = [], free = (x, z, m) => land.d(x, z) > m && land.d(x, z) < 12 && I.every(q => Math.hypot(x - q[0], z - q[1]) > q[2] * 1.25 + m * .8), cell = 4.9;
      for (let i = Math.floor((x0 - 13) / cell); i < (x1 + 13) / cell; i++) for (let j = Math.floor((z0 - 13) / cell); j < (z1 + 13) / cell; j++) { const Q = rng(K.hash(i + 90, j + 90, 6) * 9973 + 1), x = (i + Q()) * cell, z = (j + Q()) * cell, s = Q.range(1.6, 2.3); if (!free(x, z, 2.5) || near.some(q => Math.hypot(x - q[0], z - q[1]) < 5.2)) continue; near.push([x, z]); const flip = Q() < .4; curl(g, x, w + .09, z, s, W.white, { flip, r: Q.range(.10, .14), turns: Q.range(1.25, 1.55), tail: Q.range(1.6, 2.3) });
        if (Q() < .6) { const e = flip ? -1 : 1, u = Q.range(2.6, 3.6), P = K.sample(t => { const a = (t - .5) * 3.4, b = .22 * Math.sin(t * 5.5) + 1.05; return [x + .7071 * (a * e + b), w + .05, z + .7071 * (a * e - b) + 0 * u]; }, 14); if (P.every(q => free(q[0], q[2], 1.9))) yarn(g, even(P, .1), .05, W.teal, { taper: true, seg: 6, turn: .4 }); } if (Q() < .12) { wool(g, W.ochre); g.with({ p: [x + 2, w + .08, z], r: [-PI / 2 + .1, 0, Q() * 6] }, q => leaf(q, .8, .45, W.flame)); } }
    },
    water(g, c) { K.sea(g, c.land.water, 90, { rows: 12 }); },
  },
  glsl: {
    lib: `
const vec3 WOOL[16]=vec3[16](${COL.map(C).join(',')});
/// matted fibre: strands laid along bent directions at three scales (after glsl-studies textiles/19 needle felt)
/// x height, y bright loose strands
vec2 strands(vec2 p){vec2 w=nz22(p*1.3)-.5;vec2 q=p+w*.55;vec2 a=rot(.35)*q,b=rot(1.75+w.x*1.6)*q,c=rot(-.75)*q;
 float l1=1.-abs(vnoise(a*vec2(1.7,13.))-.5)*2.6,l2=1.-abs(vnoise(b*vec2(1.9,15.)+7.)-.5)*2.6,l3=1.-abs(vnoise(c*vec2(2.4,21.)+3.)-.5)*3.2;
 float f=texture(tGrain,q*.13).b;float h=max(max(l1*.85,l2),l3*.8);return vec2(sat(h*.75+f*.35-.1),smoothstep(.80,1.,l3)*.7+smoothstep(.5,.9,f)*.5);}
vec2 felt3(vec3 p,vec3 n){vec3 w=abs(n);w*=w*w;w/=w.x+w.y+w.z+1e-4;vec2 r=vec2(0);if(w.x>.12)r+=w.x*strands(p.zy);if(w.y>.12)r+=w.y*strands(p.xz);if(w.z>.12)r+=w.z*strands(p.xy);return r;}`,
    sky: SKYLIB + `
const vec3 FARC=${C('#86a4bd')};
/// combed wool that wraps with the panorama: x height, y loose bright hairs
vec2 nap_(vec2 q){vec2 w=vec2(s2(q,60.,3.),s2(q,60.,4.))-.5;q+=w*vec2(.5,.5);float a=texture(tGrain,vec2(q.x*12.+q.y*30.,q.y*120.)/96.).g,b=texture(tGrain,vec2(q.x*26.-q.y*60.,q.y*150.+q.x*8.)/96.).b,d=texture(tGrain,vec2(q.x*110.+q.y*20.,q.y*30.)/96.).r;return vec2(a*.4+b*.35+d*.25,smoothstep(.62,.86,b));}
/// one stuffed felt hill
void felt_(inout vec3 c,vec2 q,float h,float slope,vec3 col,vec2 nap){float d=h-q.y+(nap.x-.5)*.10;c*=1.-.30*smoothstep(-.45,.05,d);vec3 k=col*(.70+.55*nap.x)*mix(1.16,.72,smoothstep(0.,2.6,d))*(1.-.45*slope);k=mix(k,k*1.35+.04,nap.y*.35);c=mix(c,k,smoothstep(-.05,.06,d));}
/// running stitch d away from the seam, u along it
void sew_(inout vec3 c,float d,float u,float per,float w){float t=(fract(u*per)-.5)/per;float e=max(abs(d),abs(t)-.30/per);c*=1.-.22*smoothstep(w*2.6,w*.8,e);c=mix(c,${C('#f0dfc4')},smoothstep(w,w*.45,e));}
float h1(float x){return 2.1+2.9*roll_(x,9.,1.);}
float h2(float x){return 1.35+2.9*roll_(x,7.,4.);}
float h3(float x){return .6+3.1*roll_(x,6.,9.);}
float h4(float x){return .1+2.1*roll_(x,7.,13.);}
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5)return mix(${C('#b9c6d2')},${C('#f6ecdc')},sat(rd.y));
 vec2 q=skyQ(uv),nap=nap_(q);float w=s2(q,16.,1.)*2.6+s2(q,48.,2.)*.7;
 // sheets of dyed batting laid over each other
 float u=q.x*TAU/96.;vec3 c=mix(${C('#efcf9f')},${C('#e6d8c2')},smoothstep(-.4,.5,sin(u*3.+q.y*.12+w*.5)));c=mix(c,${C('#d8cfc0')},smoothstep(6.5,9.5,q.y+w));float e=q.y-5.4-w*.9-1.2*sin(u*2.+1.);c=mix(c,mix(${C('#dcb4a8')},${C('#ecc79c')},smoothstep(-.3,.4,sin(u*2.+2.4))),smoothstep(.5,-.3,e)*.8);c*=1.-.07*smoothstep(.5,.0,abs(e));
 c*=.86+.26*nap.x;c=mix(c,c*1.12+.03,nap.y*.4);
 // tufts of white wool
 for(int k=0;k<2;k++){float f=float(k);vec4 z=slot_(q.x+uTime*(.05+.03*f)+f*9.,6.,f+2.);float ww=mix(2.3,3.6,z.z)*(1.-.25*f);vec2 p=vec2(z.x,q.y-mix(6.6,10.8,z.y)+f*.8);float d=-9.;for(int i=0;i<6;i++){float g=float(i)-2.5;vec2 r=hash22(vec2(g+9.5+z.w*9.+f*70.,3.));float ra=ww*mix(.20,.36,r.x)*(1.-.15*abs(g));d=max(d,ra-length((p-vec2(g*ww*.30,ra*.35+(r.y-.5)*.2*ww))*vec2(.9,1.1)));}
  d=min(d,p.y+.35+.3*nap.x)+(nap.x-.5)*.55+(s2(q,130.,5.)-.5)*.35;float a=smoothstep(-.22,.30,d);c*=1.-.10*smoothstep(-.9,.1,d);c=mix(c,mix(${C('#e2cdb8')},${C('#fbf3e6')},sat(.35+p.y*.45+nap.x*.4))*(.86+.22*nap.x),a);}
 float h,g;const vec3 OL=${C('#8f9550')},PI_=${C('#5d6a44')},RU=${C('#b0562f')},OC=${C('#cfa055')},SG=${C('#a3a578')};
 h=h1(q.x);g=h1(q.x+.3)-h;felt_(c,q,h,g,mix(SG,${C('#c2ae74')},step(.55,s1(q.x,9.,31.))),nap);
 h=h2(q.x);g=h2(q.x+.3)-h;{float d=h-q.y,k=q.x+d*.55,id=floor(k*30./96.),f=fract(k*30./96.);felt_(c,q,h,g,mix(OL,PI_,hash12(vec2(mod(id,30.),3.))),nap);if(d>.05){sew_(c,min(f,1.-f)*3.2,q.y,2.6,.035);}}
 // wool trees standing in the dip between the hills
 {vec4 z=slot_(q.x,64.,3.);float cx=q.x-z.x,r=mix(.28,.62,z.z);vec2 p=vec2(z.x,q.y-h2(cx)-r*.6);if(z.y>.35){float d=r*(1.+.25*(nap.x-.5))-length(p*vec2(1.05,.92));c=mix(c,mix(PI_,z.y>.8?OC*.85:${C('#4b5a40')},.8)*(.62+.6*nap.x)*(1.05+.5*dot(p,vec2(-.4,.8))/r),smoothstep(-.05,.07,d));}}
 h=h3(q.x);g=h3(q.x+.3)-h;{float d=h-q.y,k=(q.x-d*.8)*24./96.,id=floor(k),f=fract(k),j=floor(d/1.25+.0),v=fract(d/1.25);float r=hash12(vec2(mod(id,24.),j+7.));vec3 col=r<.34?OL:r<.56?PI_:r<.8?RU:OC;felt_(c,q,h,g,col,nap);if(d>.05){float a=min(f,1.-f)*4.,b=min(v,1.-v)*1.25;c*=1.-.25*smoothstep(.16,.02,min(a,d>1.?b:9.));sew_(c,a-.0,q.y,2.25,.04);if(d>1.)sew_(c,b,q.x,2.25,.04);sew_(c,d-.20,q.x,2.25,.035);}}
 h=h4(q.x);g=h4(q.x+.3)-h;{felt_(c,q,h,g,mix(${C('#98a04e')},${C('#7a8443')},s1(q.x,20.,5.)),nap);sew_(c,h-q.y-.24,q.x,2.,.04);}
 {vec4 z=slot_(q.x+.7,48.,12.);float cx=q.x-z.x,r=mix(.35,.8,z.z);vec2 p=vec2(z.x,q.y-h4(cx)-r*.55);if(z.y>.5){float d=r*(1.+.25*(nap.x-.5))-length(p*vec2(1.05,.92));c=mix(c,mix(${C('#47563c')},z.y>.86?${C('#b9622f')}:${C('#5f7048')},step(.7,z.y))*(.62+.6*nap.x)*(1.05+.5*dot(p,vec2(-.4,.8))/r),smoothstep(-.05,.07,d));}}
 // white yarn along the far shore, then blue wool
 float sh=.34+.16*sin(q.x*TAU*20./96.)+.1*sin(q.x*TAU*47./96.+1.);c=mix(c,FARC*(.86+.26*nap.x),smoothstep(-.03,.05,sh-q.y));float tw=.75+.3*sin(q.x*TAU*192./96.+(q.y-sh)*26.);c=mix(c,${C('#e9eaea')}*tw,smoothstep(.115,.07,abs(q.y-sh)));
 return c;}`,
    surface: `
/// a yarn curl laid on the water: x inside distance, y along the thread
vec2 curl_(vec2 p,float R){float a=atan(p.y,p.x),l=length(p),pit=R*.42;float n=l/pit-a/TAU-.25,k=floor(n+.5),d=abs(n-k)*pit;if(l>R*1.02||k<0.)d=9.;float along=a*l;vec2 q=p+vec2(0.,R);float y=.30*R*sin(q.x/R*1.5);if(q.x<0.&&q.x>-R*4.2){float e=abs(q.y-y)*.95+smoothstep(-R*3.2,-R*4.2,q.x)*.08;if(e<d){d=e;along=q.x;}}return vec2(d,along);}
void surface(P p,inout S s){float fx=1.;if((p.m==M_WALL||p.m==M_C)&&p.l.z<0.&&p.aux>.5){if(p.m==M_WALL)fx=1./(1.-.55*p.aux);p.aux=sat(1.-abs(p.l.z)/.6);fx*=1.-.5*p.aux;} // carve() counts a wall's back face as deep interior
 vec3 w=p.w;if(p.m==M_FIBER){s.alb=WOOL[int(p.tint*16.)]*1.25+.03;s.rough=1.;s.spec=vec3(0.);s.sss=.8;s.n=normalize(p.gn+vec3(0,.3,0));return;}
 bool ya=p.m==M_B;vec2 f=ya?vec2(0):felt3(w,p.gn);float mot=nz3(w*.9,p.gn),m2=nz3(w*3.1+5.,p.gn);vec3 c;float bump=.03;int i=int(p.tint*16.);if(p.m==M_A&&p.aux>.6)i=9;
 s.rough=1.;s.spec=vec3(.008);s.sss=.3;s.sheen=.3;
 if(p.m==M_WALL||p.m==M_TRIM){c=mix(${C('#ad5c30')},${C('#cb7a48')},sat(mot*1.3-.15));c=mix(c,${C('#9c4c28')},smoothstep(.62,.8,m2)*.45);c*=mix(.9,1.1,p.tint);}
 else if(p.m==M_C||p.m==M_PATH){c=mix(${C('#bf9f86')},${C('#e2c9b2')},sat(p.tint*.55+mot*.75-.1));c=mix(c,${C('#a08a7e')},smoothstep(.66,.85,m2)*.28);}
 else if(p.m==M_ROCK){c=mix(${C('#6d402b')},${C('#a5633c')},sat(p.tint*.9+mot*.7-.35));c=mix(c,${C('#8a6a58')},step(.8,p.tint)*.7);bump=.045;}
 else if(p.m==M_F){c=WOOL[i]*mix(.78,1.22,mot);bump=.035;}
 else if(p.m==M_GROUND){c=mix(${C('#6f743b')},${C('#989a54')},sat(mot*1.5-.25));c=mix(c,${C('#b5a966')},smoothstep(.6,.85,m2)*.4);bump=.05;}
 else if(ya){float st=nz2(vec2(p.l.x*26.,p.l.y*2.2+p.l.x*3.)),fz=grain(w.xz*18.+w.y*9.);f=vec2(st,smoothstep(.62,.9,fz)*.6);c=WOOL[i]*(.86+.3*st);bump=.012;s.sss=.6;}
 else if(p.m==M_CLOTH){c=WOOL[15];s.sss=.6;bump=.012;f=strands(p.l.xy*vec2(1.6,.6))*.8;}
 else if(p.m==M_WATER){// long nap, dyed in streaks
  vec2 q=rot(.785)*w.xz;vec2 wv=nz22(w.xz*.22+1.)-.5;vec2 b=strands(vec2(q.y,q.x)*.62+wv*1.1),b2=strands(w.xz*1.25+3.);f=max(b,b2*.85);float d=shore(w.xz).y,lump=nz(w.xz*2.3+wv*2.)*.6+nz2(w.xz*5.1+wv)*.4;
  // four dyes carded into each other, then loose dark and pale rovings
  float dy=nz(vec2(q.x*.17,q.y*.10)+wv*1.1)+.25*(nz2(w.xz*.9)-.5)+.22*(lump-.5);c=mix(${C('#4b769f')},${C('#7c9ebc')},smoothstep(.34,.56,dy));c=mix(c,${C('#9ab4c7')},smoothstep(.58,.80,dy)*.7);c=mix(c,${C('#365f8b')},smoothstep(.60,.72,nz2(vec2(q.x*.09,q.y*.42)+wv*1.8+4.)+.18*(lump-.5))*.62);
  c*=.76+.42*lump;c=mix(c,${C('#93b9c2')},smoothstep(.64,.82,nz(w.xz*.2+21.))*.35);c=mix(c,${C('#3f749c')},smoothstep(1.8,.2,d)*.35);c*=.90;
  if(d>11.5){vec2 g=vec2(w.x+w.z,w.x-w.z)*.7071/vec2(7.6,6.2);g.x+=.5*mod(floor(g.y),2.);vec2 id=floor(g),r=hash22(id+40.);if(r.x>.22){vec2 z=(g-id-vec2(.62,.42)-(r-.5)*vec2(.14,.18))*vec2(7.6,6.2);if(r.y>.6)z.x=-z.x-1.;float R=mix(.62,.92,r.y);vec2 k=curl_(z,R),k2=curl_(z+vec2(-.12,.16),R);float on=smoothstep(11.5,12.2,d);c*=1.-.30*on*smoothstep(.26,.06,k2.x);c=mix(c,${C('#e8eaeb')}*(.80+.22*sin(k.y*13.+k.x*22.)),on*smoothstep(.135,.09,k.x));}}bump=.11;s.sheen=.35;s.h=lump*.24;}
 else c=WOOL[i]*mix(.82,1.18,mot);
 float px=smoothstep(.09,.02,p.px);c*=mix(1.,p.m==M_WATER?.62+.68*f.x:p.m==M_C?.89+.18*f.x:.82+.31*f.x,px*.9+.1);c=mix(c,c*1.4+.045,f.y*(p.m==M_WATER?.6:.38)*px);
 s.alb=c;s.h+=(f.x*bump+m2*.05)*(ya?.4:1.);s.ao*=(1.-.5*p.aux)*fx;}`,
    shade: FIXN + `vec3 shade(P p,inout S s){fixN(p,s);
 if(p.m==M_WATER){float r=0.,a=hash12(gl_FragCoord.xy)*TAU;vec4 q=uShadowVP*vec4(p.w+vec3(0,.05,0),1.);q.xyz=q.xyz*.5+.5;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){for(int i=0;i<22;i++){float k=(float(i)+.5)/22.,t=a+float(i)*2.39996;r+=texture(tShadow,vec3(q.xy+vec2(cos(t),sin(t))*sqrt(k)*.012,q.z-.0008));}r/=22.;}else r=1.;p.sh=r;}
 if(p.m==M_FIBER)return s.alb*(uSunCol*.42*p.sh+uSky*.62);
 vec3 c=shadeBase(p,s);float rim=pow(1.-sat(dot(p.gn,p.V)),3.);if(p.m!=M_WATER&&p.m!=M_FIBER)c+=s.alb*rim*(.25+.5*p.sh)*vec3(1.,.93,.84);
 return safe(c,s.alb*.7);}`,
    haze: `vec3 haze(vec3 c,P p){if(p.m==M_WATER)c=mix(c,FARC*(.86+.26*grain(p.w.xz*9.)),smoothstep(mix(3.2,.7,smoothstep(.3,.55,p.V.y)),.1,toHz())*.85);return c;}`,
    finish: `vec3 finish(vec2 uv){vec3 c=sample_(uv);c=contrast(satu(c,1.06),1.06,.5);vec2 v=uv-.5;c*=1.03-.20*dot(v,v);return c*vec3(1.015,1.,.975);}`,
  },
});
function yarnDash(g, a, b) { g.set(M.B, (W.cream + .5) / 16); g.tube([a, b], .021, { raw: true, seg: 5, capH: 1 }); }
function p2(t, r) { return r * (1 - t) + .2; }
