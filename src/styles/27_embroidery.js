import { C, S } from '../render/common.glsl.js';
import { defineStyle, DEFAULT } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { BANKGLSL } from './_ge_sky.js';
import { W, THREAD, vert, horz, cord, even, ply, wrap, blade, knot, bead, rosette, chain, fuzz } from './_ge_thread.js';
const { M, TAU, PI, clamp, mix, rng, polar, hash } = K;
// M_A threads run up, M_C threads run around, M_B cords and knots, M_D turf stitches, M_E wrapped boulders, M_ROOF tent segments (all carry a thread colour slot in tint)
const LUMPS = [[W.char, W.moss], [W.moss, W.sand], [W.olive, W.straw], [W.straw, W.sand], [W.char, W.fir], [W.fir, W.char], [W.hay, W.moss], [W.sand, W.straw], [W.umber, W.moss], [W.bone, W.hay], [W.fir, W.moss]];
const TENT = [W.gold, W.navy, W.pink], ROCKS = [W.char, W.sand, W.fir, W.taupe, W.sand, W.char, W.clay, W.umber, W.straw, W.char, W.taupe, W.char, W.bone, W.fir];
/** Tent roof: padded satin segments between a corded eave and a wrapped knob. */
function tent(g, r, h, n, o = {}) {
  const pr = t => [r * (1 - t) ** (1.14) * (1 + .10 * Math.sin(t * PI)) + .05 * t + .012, h * t]; horz(g, W.dark, .6); g.lathe([[.02, .02], [r * .97, -.05]], { seg: 24 });
  for (let i = 0; i < n; i++) { g.set(M.ROOF, (TENT[i % 3] + .5) / 32); const a0 = (i + (o.ph ?? 0)) / n * TAU; g.surf((u, v) => { const p = pr(v), x = u * 2 - 1, puff = .055 * (1 - Math.abs(x) ** 5) * Math.min(1, p[0] / r * 2.2), a = a0 + u * TAU / n, q = p[0] - .02 + puff; return [Math.sin(a) * q, p[1] + puff * .35, Math.cos(a) * q]; }, 8, 12, { loc: (u, v) => [(u - .5) * TAU / n * Math.max(pr(v)[0], .12), v * Math.hypot(r, h), i] }); }
  if (o.cord !== false) ply(g, Array.from({ length: o.cn ?? 72 }, (_, i) => polar(i / (o.cn ?? 72) * TAU, r + .035, -.015)), o.cr ?? .075, [W.cerise, W.pink], { closed: true, turn: (o.cr ?? .075) * 6.5, up: [0, 1, 0] });
}
/** Gold thread-wrapped rod with knobs. */
const rod = (g, y, h, r) => { horz(g, W.amber); g.with({ p: [0, y, 0] }, q => q.lathe(K.fillet([[r * 1.9, 0], [r * 1.5, h * .06], [r, h * .10], [r * 1.9, h * .16], [r * 1.9, h * .21], [r, h * .26], [r * .85, h * .80], [r * 1.35, h * .83], [r * .9, h * .87], [r * 1.7, h * .92], [r * 1.7, h * .97], [.004, h * 1.02]], r * .5, 2), { seg: 10 })); };
/** Striped satin slope in the frame of K.slopes. */
function stripes(g, o) { const n = Math.max(2, Math.round(o.L / (o.w ?? .5))), sag = o.sag || (() => 0), len = Math.hypot(o.prof(0)[0] - o.prof(1)[0], o.prof(1)[1] - o.prof(0)[1]); for (let i = 0; i < n; i++) { g.set(M.ROOF, (TENT[(i + (o.ph ?? 0)) % 3] + .5) / 32); g.surf((u, v) => { const p = o.prof(v), x = -o.L / 2 + (i + u) / n * o.L, e = u * 2 - 1, k = .05 * (1 - Math.abs(e) ** 5) + .01; return [x, p[1] + k + sag(x, v), p[0] + k * .5]; }, 6, 6, { loc: (u, v) => [(u - .5) * o.L / n, v * len, i] }); } }
const free = (c, u, v, pad = .3) => !c.ops.some(o => { const z = c.plan.size(o), gate = o.kind === 'gate', w = gate ? c.m.gateW : z.w, h = gate ? 9 : z.h; return Math.abs(u - o.u) < w / 2 + pad && v > o.v - pad && v < o.v + h + pad; });

export default defineStyle({
  id: 'embroidery', n: 27, name: 'Embroidery', blurb: 'Every stone, wave and cloud stitched in silk and wool on open linen.', accent: '#ff5fd0', chrome: { bg: '#e9dfd2', ink: '#33405a', hi: '#c4486a' },
  horizon: 15.8, sun: { az: -128, el: 36, color: '#fff0de', int: 1, soft: .0022 }, amb: { sky: '#ffffff', gnd: '#ffffff', k: 1 }, exposure: 1, tone: 'none',
  post: { ao: { k: 1.05, r: .55, tint: '#2a1508' }, mirror: false, dof: { near: 30, far: 9000, max: .006, nearBand: 6, farBand: 9 }, bloom: 0 },
  land: { rough: .10, dome: .22 },
  metrics: { roofH: 2.9, wallH: 3.55, gateH: 4.55, gate: { w: 1.32, h: 2.2 }, win: { w: .4, h: .78, shape: 'rect' }, slit: { w: .24, h: .5, shape: 'rect' }, bridgeW: 1.95 },
  kit: {
    prof: t => .955 + .175 * (1 - clamp(t)) ** 1.5, bodyStep: .5, bodyV: .5, stringcourse: false, niche: { w: .62, h: .62, shape: 'round' },
    slit(g, c) { const z = c.m.slit; horz(g, W.straw); wrap(g, z.w + .16, .1, .12, [0, -.05, .03], { k: .45 }); },
    slitFill(g, c) { horz(g, W.dark, .5); K.pane(g, { shape: 'rect', w: c.m.slit.w * 1.4, h: c.m.slit.h * 1.1, aux: .5 }); },
    towerDeco(g, c) { // plaited seam up one side, a few amber bricks
      const { R, H, k } = c, Q = c.rng, r = (y, d = 0) => R * k.prof(clamp(y / H)) + d, hit = (a, y, q = .3) => c.ops.some(o => { const z = c.plan.size(o); return y > o.v - .3 && y < o.v + z.h + .3 && Math.abs(Math.sin((o.s * TAU - a) / 2)) * 2 * R < z.w / 2 + q; });
      const a0 = .34; let run = []; const put = () => { if (run.length > 4) { ply(g, run, .085, [W.cream, W.bone, W.cream], { turn: .44, flat: .7, up: [Math.cos(a0), 0, -Math.sin(a0)] }); } run = []; }; for (let y = -.05; y < H - .2; y += .055) { if (hit(a0, y, .16)) put(); else run.push(polar(a0, r(y, .02), y)); } put();
      const brick = (a, y, w, s) => { if (hit(a, y, .32)) return; horz(g, s); g.with({ p: polar(a, r(y) - .015, y), r: [0, a, 0] }, q => q.box(w, .16, .09, { r: .04, jit: .008, seed: a + y })); };
      for (const [a, y] of [[-1.02, .5], [-.79, .52], [-.55, .5], [-.6, .86]]) brick(a, y, .30, hash(y * 9, a * 7) < .5 ? W.sand : W.clay); for (let i = 0; i < 7; i++) brick(Q() * TAU, Q.range(.4, H * .85), .3, Q() < .6 ? W.bone : W.sand);
      fuzz(g, 150, W.white, z => { const a = z() * TAU, y = z() * H; return [polar(a, r(y), y), [Math.sin(a), 0, Math.cos(a)]]; }, { l: .13, seed: c.seed });
    },
    ringOut: 1.20, ringH: .30, merlonN: 11, drumR: .82, drumN: 11, drumH: 1.06, eave: 1.05, drumShape: 'rect',
    corbels(g, c) { const { R, H, k } = c, r = R * k.prof(1), ro = R * k.ringOut, d = ro - r, n = 22; horz(g, W.cream); g.lathe([[r - .02, H - .46], [r + .05, H - .24], [ro - .10, H - .02]], { seg: 40, vy: true }); K.ring(g, n, r + d * .42, H - .26, (q, i) => { cord(q, i % 3 ? W.straw : W.tan); q.with({ r: [.5, 0, 0] }, z => z.tube([[0, -.2, 0], [0, 0, .015], [0, .2, 0]], .05, { seg: 6, sub: 2 })); }); },
    parapet(g, c) { // three fat laid cords make the ring
      const { R, H, k } = c, ro = R * k.ringOut, h = k.ringH; horz(g, W.cream); g.lathe(K.fillet([[ro - .12, H - .13], [ro + .01, H - .06], [ro + .045, H + .08], [ro + .02, H + .24], [ro - .06, H + h], [ro - .26, H + h], [ro - .27, H + .06], [.02, H + .06]], .05, 3), { seg: 52, vy: true, crease: 80 });
      ply(g, Array.from({ length: 80 }, (_, i) => polar(i / 80 * TAU, ro + .035, H - .03)), .06, [W.cream, W.bone], { closed: true, up: [0, 1, 0], turn: .5 });
      const n = k.merlonN, w = TAU * (ro - .12) / n; K.ring(g, n, ro - .12, H + h, (q, i) => k.merlon(q, w * .58, .36, .25, c, i), .14);
      fuzz(g, 70, W.white, z => { const a = z() * TAU; return [polar(a, ro + .02, H + z() * .5), [Math.sin(a), .3, Math.cos(a)]]; }, { l: .13 });
    },
    merlon(g, w, h, d, c, i) { vert(g, hash(i, 3) < .7 ? W.bone : W.cream); g.with({ p: [0, h / 2 - .03, 0] }, q => q.box(w, h, d, { r: .075, jit: .012, seed: i * 2.1, loc: [i * .7, 0, 0] })); },
    drum(g, c) { // recessed dark gallery behind little wrapped posts
      const { R, H, k } = c, r = R * k.drumR, n = k.drumN, y = H + .05, h = k.drumH; horz(g, W.dark, .7); g.lathe([[r - .16, y], [r - .16, y + h]], { seg: 20, vy: true }); K.ring(g, n, r - .04, y, (q, i) => { vert(q, i % 2 ? W.silver : W.bone, .25); q.with({ p: [0, h / 2, 0] }, z => z.box(.15, h, .12, { r: .05, seed: i })); }); },
    roof(g, c) { const { R, H, k, kk } = c, h = c.m.roofH * kk, r = R * k.eave, mini = c.mini, y = H + k.drumH; g.with({ p: [0, y, 0] }, q => { tent(q, r, h, mini ? 6 : 12, { ph: c.idx * .5, cr: mini ? .045 : .075, cn: mini ? 40 : 72 }); vert(q, W.navy); q.with({ p: [0, h - .10, 0] }, z => z.lathe(K.fillet([[.10, -.06], [.155, .02], [.13, .13], [.05, .2]], .03, 3), { seg: 12 })); }); },
    finial(g, c) { const mini = c.mini, s = mini ? .5 : 1; rod(g, c.H + c.k.drumH + c.m.roofH * c.kk + .02 * s, 1.08 * s, .064 * (mini ? .7 : 1)); }, flag: null,

    wallCarve(u, v, w, d, c) { // a second, higher arrow slit beside each window of a long wall
      for (const o of c.ops) { if (o.kind === 'gate') continue; for (const s of [1]) { const q = c.ops.find(x => x.kind === 'gate'), dir = q ? Math.sign(q.u - o.u) : 1, uu = o.u + dir * 1.15, vv = c.h - 1.42; if (uu < c.x0 + 1 || uu > c.x1 - 1 || !free(c, uu, vv + .2, .4) || c.t < .8) continue; d = Math.max(d, -Math.max(Math.abs(u - uu) - .11, Math.abs(v - vv) - .2, c.t / 2 - .32 - Math.abs(w))); } } return d; },
    battlement(g, c, a, b, s) {
      const { h, t } = c, L = b - a, z = s * (t / 2 - .13), m = (a + b) / 2; horz(g, W.cream); g.with({ p: [m, h - .16, z] }, q => q.box(L, .42, .32, { r: .06, div: [Math.ceil(L / .5), 0, 0], loc: [m, h - .16, 0] }));
      if (s > 0) { horz(g, W.blush); g.with({ p: [m, h - .27, 0] }, q => q.box(L, .12, t - .5, { r: .02, div: [Math.ceil(L), 0, 0], loc: [m, 0, 0] })); cord(g, W.pink); }
      // running stitch below the parapet
      const n0 = Math.max(1, Math.round(L / .26)); for (let i = 0; i < n0; i++) { cord(g, W.clay); const x = a + (i + .5) * L / n0, l = L / n0 * .42; g.tube([[x - l, h - .44, s * (t / 2 + .02)], [x, h - .44, s * (t / 2 + .045)], [x + l, h - .44, s * (t / 2 + .02)]], .028, { seg: 5, sub: 2 }); }
      const n = Math.max(1, Math.round(L / .66)), w = L / n; for (let i = 0; i < n; i++) g.with({ p: [a + (i + .5) * w, h + .03, z] }, q => c.k.merlon(q, Math.min(w * .58, .4), .36, .28, c, i + (s > 0 ? 0 : 50)));
    },
    wallDeco(g, c) { const { t, h } = c, R = c.rng; for (const s of [1, -1]) for (const [a, b] of c.runs) { for (let i = 0; i < Math.round((b - a) * .6); i++) { const u = R.range(a + .5, b - .3), v = R.range(.4, h - .9); if (!free(c, u, v)) continue; horz(g, R() < .7 ? W.bone : W.sand); g.with({ p: [u, v, s * (t / 2 - .01)] }, q => q.box(.32, .17, .08, { r: .035, jit: .008, seed: i })); } fuzz(g, Math.round((b - a) * 11), W.white, z => { const u = mix(a, b, z()), v = z() * h; return free(c, u, v, .1) ? [[u, v, s * t / 2], [0, 0, s]] : null; }, { l: .13, seed: s + 4 }); } },
    winTrim(g, c) { const z = c.m.win; if (z.w > .6) { ply(g, even(K.headPath(z.shape, z.w + .16, z.h + .08, 20).map(([x, y]) => [x, y, .03]), .05), .055, [W.straw, W.cream], { turn: .3 }); } horz(g, W.straw); wrap(g, z.w + .16, .10, .14, [0, -.05, .03], { k: .45 }); },
    winFill(g, c) { const z = c.m.win; horz(g, W.dark, .7); K.pane(g, { shape: z.shape, w: z.w * 1.1, h: z.h * 1.05, aux: .7 }); g.with({ r: [0, PI, 0] }, q => K.pane(q, { shape: z.shape, w: z.w * 1.1, h: z.h * 1.05, aux: .7 })); if (z.w > .7) { cord(g, W.straw); K.bars(g, { w: z.w, h: z.h, nx: 3, ny: 4, r: .03, top: K.headY(z.shape, z.w, z.h) }); } },
    hallWinFill(g, c) { const z = c.m.win; horz(g, W.dark, .7); K.pane(g, { shape: z.shape, w: z.w * 1.1, h: z.h * 1.05, aux: .7 }); if (z.w > .6) { cord(g, W.straw); g.with({ p: [0, 0, .05] }, q => K.bars(q, { w: z.w, h: z.h, nx: 3, ny: 4, r: .028, top: K.headY(z.shape, z.w, z.h) })); } },
    pilasters: false, gateMerlons: 4,
    gateFill(g, c) { const z = c.m.gate; horz(g, W.dark, .8); g.with({ p: [0, 0, -c.m.gateT / 2 + .22] }, q => { K.pane(q, { shape: z.shape, w: z.w * 1.06, h: z.h * 1.03, aux: .8 }); q.with({ r: [0, PI, 0] }, b => K.pane(b, { shape: z.shape, w: z.w * 1.06, h: z.h * 1.03, aux: .8 })); }); },
    gateTrim(g, c) { const z = c.m.gate; ply(g, even(K.headPath(z.shape, z.w + .16, z.h + .08, 24).map(([x, y]) => [x, y, .04]), .05), .095, [W.straw, W.tan, W.straw], { turn: .46 }); ply(g, even(K.headPath(z.shape, z.w + .38, z.h + .19, 24).map(([x, y]) => [x, y, .02]), .06), .04, [W.cream, W.bone], { turn: .26, seg: 5 }); },
    gateDeco(g, c, o) { // wrapped columns with coiled caps, grey silk panel in the niche
      const m = c.m, w = m.gateW / 2; for (const s of [1, -1]) { const z = s * (m.gateT / 2 + .08), H = m.gateH - 1.05; for (const x of [-1, 1]) { const u = o.u + x * (w - .16); horz(g, W.cream); g.with({ p: [u, 0, z] }, q => { q.lathe([[.23, -.4], [.215, H * .5], [.2, H]], { seg: 16, vy: true }); for (let i = 0; i < 3; i++) { ply(q, Array.from({ length: 16 }, (_, k) => polar(k / 16 * TAU, .205 - i * .012, H + .03 + i * .075)), .05, i === 1 ? [W.amber, W.straw] : [W.straw, W.bone], { closed: true, up: [0, 1, 0], turn: .2, seg: 5 }); } horz(q, W.straw); q.with({ p: [0, H + .2, 0] }, k => k.ball(.17, { s: [1, .45, 1], seg: 9 })); }); }
        const nz = c.k.niche; g.with({ p: [o.u, m.gate.h + .52, s * (m.gateT / 2 - .13)], r: [0, s < 0 ? PI : 0, 0] }, q => { vert(q, W.silver); K.pane(q, { shape: nz.shape, w: nz.w * 1.02, h: nz.h * 1.02 }); ply(q, even(K.headPath(nz.shape, nz.w + .06, nz.h + .03, 16).map(([x, y]) => [x, y, .13]), .05), .03, [W.straw, W.amber], { turn: .2, seg: 5 }); }); }
      horz(g, W.bone); g.with({ p: [o.u, m.gateH - .24, 0] }, q => q.box(m.gateW - .4, .14, m.gateT - .45, { r: .03, div: [3, 0, 0] }));
    },

    arches: 3, spanMat: M.G, voussoirs: false, pierW: .5, archTop: -.5, deckT: .16, spring: -1.3,
    spans(g, c) {
      const { w } = c, k = Object.assign(Object.create(c.k), { voussoirs: false, pier: null }); DEFAULT.spans(g, { ...c, k, w: w * .62, piers: [] });
      c.eachArch((zc, r, sy, hh) => { for (const s of [1, -1]) ply(g, K.sample(t => [s * (w / 2 - .12), sy + Math.sin(mix(.05, .95, t) * PI) * (hh + .12), zc + Math.cos(mix(.05, .95, t) * PI) * (r + .12)], 22), .045, [W.sand, W.taupe], { turn: .28, seg: 5 }); });
      for (const z of [...c.piers, .42, c.L - .3]) for (const s of [1, -1]) { const x = s * (w / 2 - .11), P = []; vert(g, W.sand); for (let y = c.y1; y < .1; y += .06) P.push([x, y, z]); g.with({ p: [x, c.y1 / 2, z] }, q => q.box(.17, -c.y1, .2, { r: .06, div: [0, 6, 0] })); ply(g, P, .125, [W.sand, W.bone, W.taupe], { turn: .56 }); }
    },
    pier: null,
    deck(g, c) { const { L, w } = c, z0 = -1.35, z1 = L + .35, n = Math.round((z1 - z0) / .30), d = (z1 - z0) / n; horz(g, W.brown, .6); g.with({ p: [0, -.10, (z0 + z1) / 2] }, q => q.box(w * .86, .08, z1 - z0, { r: .02, div: [0, 0, 20] })); for (let i = 0; i < n; i++) { horz(g, [W.sand, W.straw, W.sand, W.bone][Math.floor(hash(i, 4) * 4)]); g.with({ p: [0, .0, z0 + (i + .5) * d] }, q => q.box(w * .94, .16, d * .94, { r: .078, jit: .012, seed: i, div: [4, 0, 0], loc: [i * 1.3, 0, 0] })); } },
    railH: .62,
    rails(g, c) {
      const { L, w } = c, z0 = -.05, z1 = L - .05, zs = [z0 + .12, ...c.piers, z1 - .15]; for (const s of [1, -1]) { const x = s * (w / 2 - .04), line = (y, dx = 0) => even([[x + dx, y, z0 - .1], [x + dx, y, z1 + .1]], .06);
        ply(g, line(.06, s * .02), .125, [W.cream, W.sand, W.cream], { turn: .62 }); ply(g, line(.58), .068, [W.straw, W.bone], { turn: .36 });
        for (const z of zs) { vert(g, W.sand); g.with({ p: [x, .26, z] }, q => q.box(.17, .9, .17, { r: .075, div: [0, 3, 0] })); horz(g, W.sand); g.with({ p: [x, .74, z] }, q => q.ball(.125, { s: [1, .85, 1], seg: 9 })); for (const y of [.52, .60]) ply(g, Array.from({ length: 12 }, (_, i) => [x + Math.sin(i / 12 * TAU) * .10, y, z + Math.cos(i / 12 * TAU) * .10]), .034, [W.straw, W.tan], { closed: true, up: [0, 1, 0], turn: .2, seg: 5 }); }
        const Z = [...zs].sort((a, b) => a - b); for (let i = 0; i + 1 < Z.length; i++) { const n = Math.max(1, Math.round((Z[i + 1] - Z[i]) / .55)); for (let k = 1; k < n; k++) { cord(g, W.straw); g.tube([[x, .08, mix(Z[i], Z[i + 1], k / n)], [x, .58, mix(Z[i], Z[i + 1], k / n)]], .036, { seg: 6, sub: 2 }); } } }
    },
    landing(g, c) { const { L, w } = c, R = rng(c.seed + 5); for (let i = 0; i < 12; i++) { const x = R.range(-.85, .85) * w * .5, z = L + .5 + R() * .8, a = R() * TAU; ply(g, Array.from({ length: 9 }, (_, k) => { const t = k / 8 - .5; return [x + Math.sin(a) * t * .5 + Math.cos(a * 3 + t * 4) * .06, .07, z + Math.cos(a) * t * .5]; }), .10, R() < .5 ? [W.cream, W.bone] : [W.cream, W.sand], { turn: .42, seg: 5 }); } },

    turfOpt: { droop: .16, out: .10, drip: .0, rim: .24 },
    cliff(g, c, loop, y1) {
      const R = rng(11), H = -y1, tot = loop.len, n = loop.length; let s = 0, i = 0, last = -1; const water = c.raised === undefined ? c.land.water : y1 + .4;
      const slab = (s0, w, slot, out, top, len, dz = .5) => { const p = loop[Math.floor(((s0 % tot) + tot) % tot / tot * n) % n], fl = .20 + .10 * hash(i, 3); g.set(M.A, (slot + .5) / 32, 0); g.with({ p: [p.x + p.nx * (out - .18), top - len / 2, p.z + p.nz * (out - .18)], r: [0, Math.atan2(p.nx, p.nz), 0] }, q => q.with({ r: [-fl, 0, (hash(i, 8) - .5) * .12] }, z => z.box(w * 1.0, len, dz, { r: Math.min(.2, w * .3), div: [4, 5, 1], jit: .02, seed: i * 3.7, loc: [s0, 0, 0], warp: v => { const t = v[1] / len; v[0] *= 1.02 - t * .16; if (v[2] > 0) v[2] += .12 * (1 - 4 * t * t) + .20 * Math.cos(clamp(v[0] / w * 2.4, -1.5, 1.5)) - .14; } }))); };
      while (s < tot - .3) { let w = R() < .22 ? R.range(.42, .66) : R() < .75 ? R.range(.85, 1.25) : R.range(1.3, 1.8); if (tot - s - w < .4) w = tot - s; let c0; do c0 = ROCKS[Math.floor(R() * ROCKS.length)]; while (c0 === last || (last === W.char && c0 === W.moss)); last = c0; const o = .10 + R() * .26; slab(s + w / 2, w, c0, o, -.10 - R() * .07, H - .1 + R() * .1); if (w > .75 && R() < .5) { slab(s + w * R.range(.3, .7), w * R.range(.45, .7), ROCKS[Math.floor(R() * ROCKS.length)], o + .17, -H * R.range(.34, .56), H * .55, .42); } i++; s += w; }
      if (c.raised !== undefined && c.raised > 0 && y1 > -1.2) return; // wrapped lumps shoulder to shoulder at the foot, two skeins each
      let q = R() * .5; while (q < tot - .3) { const r = R() < .35 ? R.range(.24, .36) : R.range(.42, .72), p = loop[Math.floor(q / tot * n) % n], o = R.range(.42, .62), hh = r * R.range(.62, .95), x = p.x + p.nx * o, z = p.z + p.nz * o, y = water + hh * .55, [c0, c1] = LUMPS[Math.floor(R() * LUMPS.length)], f = R.range(.02, .22), a = Math.atan2(p.nx, p.nz); g.set(M.E, (c0 + .5) / 32); const A0 = R() * 3, A1 = R() * 3;
        g.with({ p: [x, y, z], r: [R.range(-.2, .1), a + R.range(-.25, .25), R.range(-.35, .35)] }, k => k.surf((u, v) => { const A = -u * TAU, B = (v - .5) * PI, sg = (x, e) => Math.sign(x) * Math.abs(x) ** e, cb = sg(Math.cos(B), .62), lump = 1 + .10 * Math.sin(A * 2 + A0) + .07 * Math.sin(A * 3 + A1 + B * 2); return [sg(Math.cos(A), .62) * cb * r * 1.12 * lump, sg(Math.sin(B), .7) * hh * lump, sg(Math.sin(A), .62) * cb * r * .72 * lump]; }, 18, 9, { loc: (u, v) => { const A = -u * TAU, B = (v - .5) * PI; return [Math.cos(A) * Math.cos(B) * r * 1.3, Math.sin(B) * hh * 1.2, c1 + f]; } })); q += r * R.range(1.45, 1.9) + (R() < .4 ? R.range(.4, 1.2) : 0); }
      for (let e = R(); e < tot - .3; e += R.range(.5, 2.1)) { const p = loop[Math.floor(e / tot * n) % n], k = 1 + Math.floor(R() * 3); for (let j = 0; j < k; j++) { const o = R.range(.92, 1.16), r = R.range(.11, .21), x = p.x + p.nx * o + R.range(-.25, .25), z = p.z + p.nz * o + R.range(-.25, .25); horz(g, [W.sand, W.cream, W.tan, W.moss, W.char, W.straw][Math.floor(R() * 6)]); g.with({ p: [x, water + r * .55, z], r: [0, R() * 6, R.range(-.3, .3)] }, b => b.ball(r, { s: [1.25, .85, 1], seg: 7, noise: .12, freq: 2, seed: e + j })); } }
    },
    island(g, c) {
      const { land } = c, R = rng(5), y = land.water; DEFAULT.island(g, c); for (const loop of land.rim(0, .30)) K.quay(g, c, loop, { rows: 0 });
      // plaited edge of the turf
      for (const lp of land.rim(.04, .10)) ply(g, lp.map(p => [p.x, land.top(p.x, p.z, 0) - .03, p.z]), .115, [W.olive, W.leaf], { closed: true, turn: .62, up: [0, 1, 0], flat: .8, seg: 6 });
      // low wall of wrapped bricks each side of the bridge head
      for (const loop of land.rim(0, .25)) for (const r of K.quayRuns(c, loop, { end: .7 })) { const rows = 5, bh = .24; for (let j = 0; j <= rows; j++) { let s = j % 2 ? 0 : -.18; while (s < r.len - .12) { const w = Math.min(R.range(.5, .95), r.len - s), p = r[clamp(Math.round((s + w / 2) / r.len * r.length), 0, r.length - 1)]; horz(g, j === 0 ? [W.butter, W.straw, W.sand][Math.floor(R() * 3)] : [W.bone, W.sand, W.bone, W.straw, W.cream][Math.floor(R() * 5)]); g.with(K.shoreFrame(p, .34 + R() * .03, .24 - j * bh), q => q.box(w * .98, j ? bh * .98 : bh * .9, j ? .56 : .62, { r: j ? .065 : .10, jit: .015, seed: j * 31 + s, loc: [s, j * bh, 0] })); s += w; } } }
      // white wool where the rocks meet the sea, then rings of blue stitches that follow the shore
      const wv = (s, L, w, ph) => Math.sin(s / L * TAU * Math.max(1, Math.round(L / w)) + ph); for (const lp of land.rim(.98, .13)) { ply(g, lp.map(p => { const q = .10 * wv(p.s, lp.len, 2.3, 1) + .06 * wv(p.s, lp.len, .9, 2); return [p.x + p.nx * q, y + .07, p.z + p.nz * q]; }), .135, [W.white, W.cream, W.white], { closed: true, turn: .85, up: [0, 1, 0], flat: .8, seg: 5 }); }
      [[1.16, W.pale, .10, .12], [1.32, W.blue, .06, .12], [1.48, W.pale, .10, .12], [1.65, W.blue, .14, .115], [1.83, W.pale, .34, .115], [2.02, W.blue, .58, .11], [2.24, W.pale, .76, .11]].forEach(([off, col, gap, rr], j) => { for (const lp of land.rim(off, .12, .4)) { let s = 0; while (s < lp.len - .5) { const l = R.range(.45, .85), j0 = R.range(-.07, .07), j1 = R.range(-.07, .07); if (R() > gap) { const P = []; for (let k = 0; k <= 4; k++) { const p = lp[Math.floor((s + l * k / 4) / lp.len * lp.length) % lp.length], q = .05 * wv(p.s, lp.len, 3.1, j) + mix(j0, j1, k / 4); P.push([p.x + p.nx * q, y + .02 + Math.sin(k / 4 * PI) * .045, p.z + p.nz * q]); } cord(g, R() < .06 ? W.deep : R() < .4 ? W.sage : col); g.tube(P, t => rr * (.45 + .55 * Math.sin(PI * clamp(t * .9 + .05)) ** .6), { raw: true, seg: 6, fy: .7 }); } s += l * .84; } } });
      // cream French knots gathered in the foam
      for (const lp of land.rim(1.2, .5)) for (const p of lp) if (R() < .24) { const n = 2 + Math.floor(R() * 7); for (let i = 0; i < n; i++) knot(g, [p.x + R.range(-.3, .3), y + .05, p.z + R.range(-.3, .3)], R.range(.10, .155), R() < .65 ? W.butter : W.white, R); }
    },
    rimTufts(g, c) { turfStitches(g, c, .2, .5); },
    dress(g, c) {
      const { land, plan } = c, R = c.rng, ok = (x, z, a = -.3, b = .1) => land.d(x, z) < a && land.foot(x, z) > b && !c.onPath(x, z, .1), top = (x, z) => land.top(x, z); turfStitches(g, { ...c, dressed: true }, .185, 1);
      const bush = (x, z, r, o) => { if (ok(x, z, -.25, r * .3)) rosette(g, [x, top(x, z) + r * .5, z], r, R, o); };
      // rosettes scattered over the turf, thicker behind the walls
      K.scatter(land, 1.2, 2, (x, z, d, f, r, isl) => { if (d > -.45 || f < .35 || r() < (isl ? .55 : .5)) return; bush(x, z, r.range(.22, .36) * (isl ? .8 : 1), r() < .4 ? { cols: [W.pine, W.fir, W.moss, W.olive] } : {}); });
      const T = plan.s.towers, cx = T.reduce((a, t) => a + t.x, 0) / T.length, cz = T.reduce((a, t) => a + t.z, 0) / T.length;
      for (const t of T) { // a stitched cypress on the outer side, blossoms at the foot
        const near = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), a0 = Math.atan2(t.x - cx, t.z - cz), left = near(a0, -2.36) < near(a0, .79), sg = left ? -1 : 1; for (const da of [.25, .5, .05, .8]) { const a = (left ? -2.36 : .79) + sg * da, q = plan.tr(t) * 1.2 + .75, x = t.x + Math.sin(a) * q, z = t.z + Math.cos(a) * q; if (!ok(x, z, -.3, .3)) continue; const y = top(x, z), h = 1.85, r0 = .24; g.set(M.F, (W.leaf + .5) / 32); g.with({ p: [x, y - .05, z] }, k => k.surf((u, v) => { const A = -u * TAU, r = r0 * (1 - v) ** .72 * (1 + .12 * Math.sin(v * 3)) + .012, b = 1 + .14 * Math.abs(Math.sin(u * PI * 7 + v * 24) * Math.sin(u * PI * 7 - v * 24)); return [Math.cos(A) * r * b, h * v, Math.sin(A) * r * b]; }, 28, 34, { loc: (u, v) => [u * 7, v * 24 / PI, 0] })); cord(g, W.leaf); g.with({ p: [x, y + h - .03, z] }, k => k.ball(.035, { seg: 6 })); for (const e of [-.5, .5, .95]) { const b = a + e; bush(t.x + Math.sin(b) * (q + .1), t.z + Math.cos(b) * (q + .1), .34); } break; }
        for (let i = 0; i < 9; i++) { const a = -1.1 + i / 9 * 3.3 + R.range(-.1, .1), q = plan.tr(t) * 1.16 + R.range(.12, .3), x = t.x + Math.sin(a) * q, z = t.z + Math.cos(a) * q; if (!ok(x, z, -.2, -.2) || R() < .25) continue; const y = top(x, z); if (R() < .55) { for (let k = 0; k < 6; k++) knot(g, [x + R.range(-.13, .13), y + .06 + R() * .1, z + R.range(-.13, .13)], .12, R() < .6 ? W.silver : W.white, R); knot(g, [x + .1, y + .03, z + .1], .09, W.pine, R); } else rosette(g, [x, y + .1, z], .2, R, { cols: [W.pine, W.leaf, W.lime, W.lime], n: .75 }); } }
      // planting along the wall foot: dark knots, rosettes and trailing white chain stitch
      for (const f of plan.W.values()) { const r = rng(3 + +f.id.slice(1)), gates = plan.openingsOn(f.id).filter(o => o.kind === 'gate').map(o => f.u(o.s)); for (let u = f.r0 + .3; u < f.L - f.r1 - .2; u += r.range(.38, .62)) { if (gates.some(q => Math.abs(q - u) < plan.m.gateW / 2 + .2)) continue; const p = f.at(u, 0, f.t / 2 + .28 + r() * .22), y = top(p[0], p[2]); if (!ok(p[0], p[2], -.2, -.5)) continue; const q = r(); if (q < .42) rosette(g, [p[0], y + .16, p[2]], r.range(.22, .34), r, q < .2 ? { cols: [W.fir, W.pine, W.pine, W.moss] } : { cols: [W.moss, W.leaf, W.olive, W.lime] }); else if (q < .8) { const h = r.range(.45, 1.15), s = r() < .5 ? -1 : 1, P = K.sample(t => { const e = f.at(u + s * (.10 * Math.sin(t * 7) + .22 * t), 0, f.t / 2 + .10 + .12 * (1 - t)); return [e[0], y + .06 + h * t, e[2]]; }, Math.max(3, Math.round(h / .17))); chain(g, P, .036, r() < .75 ? W.silver : W.white, r); for (let k = 1; k < P.length; k += 2) knot(g, [P[k][0], P[k][1], P[k][2]], .07, W.pine, r); } else for (let k = 0; k < 4; k++) knot(g, [p[0] + r.range(-.2, .2), y + .05, p[2] + r.range(-.1, .2)], .11, W.fir, r); }
        for (const k of [.27, .66]) { const p = f.at(f.L * k, 0, -f.t / 2 - .8); if (!ok(p[0], p[2], -.1, -.4)) continue; const y = top(p[0], p[2]), h = f.h * .82; cord(g, W.brown); g.tube([[p[0], y - .1, p[2]], [p[0] + .06, y + h * .6, p[2]], [p[0], y + h, p[2]]], .09, { seg: 6, sub: 3 }); for (const [dx, dy, r1] of [[0, .32, .8], [.62, -.05, .62], [-.58, 0, .6]]) rosette(g, [p[0] + dx * f.ux, y + h + dy, p[2] + dx * f.uz], r1, r, { n: 1.7, rows: [[.04, 4, 2], [.32, 8, 3], [.62, 13, 2], [.95, 16, 1], [1.28, 17, 1], [1.6, 15, 0]] }); } }
      for (const s of land.islets) for (const [u, v, r] of [[.1, -.55, .24], [-.2, .75, .26], [.75, .1, .2]]) { const x = s.x + s.dx * u * s.a + s.dz * v * s.b * .6, z = s.z + s.dz * u * s.a - s.dx * v * s.b * .6; bush(x, z, r, { cols: [W.pine, W.moss, W.olive, W.lime] }); }
    },
    // buildings: striped tent cloth on the roofs
    barge: false, roofSag: .06, hallMat: M.I,
    gable(g, c, o) {
      const k = Object.assign(Object.create(c.k), { tileOpt: { rows: 0 }, slopeOpt: null, ridge: null, roofMat: M.H }); DEFAULT.gable(g, { ...c, k }, o); const eo = o.eave ?? k.eaveOut, L = o.L + 2 * (o.verge ?? k.vergeOut), hw = o.D / 2, y0 = o.y - eo * o.rise / hw * .72, fl = Math.min(.12, eo * .4), prof = t => [(hw + eo) * (1 - t), mix(y0, o.y + o.rise, t) - fl * Math.sin(t * PI) * .9 + fl * .55 * (1 - t) ** 5], sag = (x, t) => -(o.sag ?? k.roofSag) * (1 - (2 * x / L) ** 2) * t;
      for (const r of [0, PI]) g.with({ r: [0, r, 0] }, q => { stripes(q, { L, prof, sag, w: o.small ? .24 : .5, ph: r ? 1 : 0 }); ply(q, even(K.sample(u => { const p = prof(0), x = (u - .5) * L; return [x, p[1] + .01, p[0] + .02]; }, 8), .06), o.small ? .035 : .065, [W.cerise, W.pink], { turn: o.small ? .24 : .42 }); for (const s of [-1, 1]) ply(q, even(K.sample(t => { const p = prof(t); return [s * L / 2, p[1] + .03 + sag(s * L / 2, t), p[0]]; }, 8), .06), o.small ? .035 : .06, [W.cerise, W.pink], { turn: o.small ? .24 : .42 }); });
      ply(g, even(K.sample(u => { const x = (u - .5) * L; return [x, o.y + o.rise + .05 + sag(x, 1), 0]; }, 10), .06), o.small ? .05 : .09, [W.navy, W.deep], { turn: .5 }); if (!o.small) for (const s of [-1, 1]) g.with({ p: [s * (L / 2 - .06), 0, 0] }, q => rod(q, o.y + o.rise + .06, .62, .038));
    },
    leanRoof(g, c) { const { W: BW, D, H, rise } = c, k = Object.assign(Object.create(c.k), { tileOpt: { rows: 0 }, slopeOpt: null, roofMat: M.H }); DEFAULT.leanRoof(g, { ...c, k }); const eo = k.eaveOut, L = BW + 2 * k.vergeOut * .7, prof = t => [mix(D / 2 + eo, -D / 2 + .02, t), mix(H - eo * rise / D, H + rise, t) - .07 * Math.sin(t * PI)], sag = (x, t) => -.05 * (1 - (2 * x / L) ** 2) * t; stripes(g, { L, prof, sag, w: .5 }); ply(g, even(K.sample(u => { const p = prof(0); return [(u - .5) * L, p[1] + .01, p[0] + .02]; }, 6), .06), .065, [W.cerise, W.pink], { turn: .42 }); },
    chimney(g, c, p, h) { horz(g, W.sand); wrap(g, .42, h, .42, [p[0], p[1] + h / 2, p[2]], { k: .25 }); ply(g, Array.from({ length: 20 }, (_, i) => { const a = i / 20 * TAU; return [p[0] + Math.sin(a) * .24, p[1] + h, p[2] + Math.cos(a) * .24]; }), .06, [W.straw, W.bone], { closed: true, up: [0, 1, 0], turn: .3 }); horz(g, W.dark, .5); g.with({ p: [p[0], p[1] + h + .02, p[2]] }, q => q.lathe([[.17, -.05], [.17, .05], [.01, .05]], { seg: 10 })); },
    ridge: null,
    pinnacle(g, c, p, s) { g.with({ p }, q => { horz(q, W.cream); q.with({ p: [0, s * .55, 0] }, b => b.box(s, s * 1.1, s, { r: s * .16, jit: .01 })); q.with({ p: [0, s * 1.12, 0] }, b => { tent(b, s * .78, s * 2.1, 6, { cr: .04, cn: 24 }); rod(b, s * 2.05, s * .8, .032); }); }); },
    water(g, c) { K.sea(g, c.land.water, 110, { rows: 12 }); },
  },
  glsl: {
    lib: THREAD + BANKGLSL + `
const vec3 LX=vec3(-.53,.57,.63); // light on the flat cloth, seen from the front
/// thread lit on the canvas: n in screen axes
vec3 silk(vec3 c,vec3 n,float gloss){n=normalize(n);float d=dot(n,LX);float hl=pow(sat(dot(n,normalize(LX+vec3(0.,0.,1.)))),12.);return c*(.52+.62*sat(d*.9+.1))+mix(c,vec3(.85),.4)*hl*gloss;}
/// bare linen, picked colours; the weave opens a little towards the viewer
vec3 cloth(vec2 p,float px){float y=max(-p.y,0.);vec2 u=vec2(p.x/(1.+.035*y),p.y>0.?p.y:-log(1.+.035*y)/.035);vec3 L=linen(u,.082);float w=.082*(1.+.035*y),f=smoothstep(.62,.22,px/w);float n=nz(p*.9)*.6+nz2(p*3.1)*.4;vec3 c=mix(${C('#b9b1aa')},${C('#d3cdc7')},sat(L.y*.55+n*.6-.1));c=mix(c*.88,c*mix(.46,1.04,smoothstep(.22,.92,L.x)),f);return c*mix(1.,.78,L.z*f);}`,
    sky: `
/// jittered patches of stitching; every patch is worked in one direction. xy centre, z id. x wraps every 48 units
vec3 patchAt(vec2 q,vec2 sz){vec2 g=q/sz,i=floor(g);float d=9.;vec3 o=vec3(0);float n=48./sz.x;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=i+vec2(x,y),k=vec2(mod(c.x,n),c.y),h=hash22(k+3.),p=(c+.15+.7*h);vec2 e=(g-p)*vec2(1.,1.15);float l=dot(e,e);if(l<d){d=l;o=vec3(p*sz,hash12(k+31.));}}return o;}
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5)return ${C('#b4c0ca')};vec2 q=skyQ(uv);float px=uView.z/uRes.y,t=uTime;gPx=px;vec2 q0=q;q.x+=t*.012;
 vec2 wq=(nz22(q*.6667)-.5)*vec2(1.1,.7);vec4 b=bank(q+wq,1.7);float grow=.25+.12*(nz(q*vec2(.3333,.5)+5.)-.5),w=.098;b.x+=grow;
 float bottom=.62+.10*nz(vec2(q.x*.5,3.))+.05*sin(q.x*3.1416);vec3 c=vec3(0);vec2 qq=q,p=vec2(0),dir=vec2(1.,0.);vec3 cell=vec3(0);bool cl=false,sat_=false;float an=0.;
 // which patch, which thread, then again from the thread's own ragged end
 for(int k=0;k<2;k++){cl=b.x>0.;vec2 sz=cl?vec2(1.2,1.6):vec2(2.,1.);cell=patchAt(qq,sz);vec4 bc=b;vec2 cc=cell.xy;
  if(cl){vec4 B=CLB[int(b.w)];vec2 ctr=vec2(cc.x-12.-B.x,cc.y-B.y);ctr.x=wrp(ctr.x,48.);vec2 e=ctr+vec2(0.,B.w*1.5+.5);sat_=(b.z+(cell.z-.5)*.7<-.30)&&fract(cell.z*5.3)>.30;an=sat_?(cell.z>.5?.55:-.5)+.4*(cell.z-.5):atan(e.y,e.x)+(cell.z-.5)*.5;}
  else{float nearC=exp(-max(-b.x,0.)*2.6);float tilt=(nz(cc*vec2(.0833,.17))-.5)*1.1+(cell.z-.5)*.55;tilt+=nearC*clamp(-b.y*b.z*1.6,-1.,1.)*.9*(b.z>-.1?1.:.5);if(fract(cell.z*7.7)>.86&&b.x>-.5)tilt=cell.z>.5?1.2:-1.15;an=tilt;}
  dir=vec2(cos(an),sin(an));vec2 r0=qq-cc;p=vec2(dot(r0,dir),dot(r0,vec2(-dir.y,dir.x)));p.y+=(cl&&!sat_?.085:.05)*sin(p.x*(cl?4.4:1.7)+cell.z*20.+p.y*2.2)+(cl&&!sat_?.16*(nz(p*1.3+cell.z*9.)-.5):0.)-p.x*p.y*(cl&&!sat_?.18:.0);if(k==1)break;
  float h=hash12(vec2(floor(p.y/w),cell.z*91.));vec2 q1=q+dir*(h-.5)*(cl?.09:.6)+vec2(0.,.0);b=bank(q1+wq,1.7);b.x+=grow;qq=q1;}
 Th o=laid(p,vec2(cl?4.2:.95,w),.9,cell.z*37.,1.9);float k=smoothstep(.09,.03,px),fl=fila(p,.20),y=q.y+(o.id-.5)*1.4;
 if(!cl){float hs=nz2(q*vec2(.1667,.3)+3.);c=mix(${C('#c3d0d8')},${C('#93a9b9')},smoothstep(.2,6.6,y+(hs-.5)*4.6));c=mix(c,${C('#7590a6')},smoothstep(.45,.72,nz(vec2(q.x*.1667+3.,q.y*.31))+(cell.z-.5)*.25)*.75*smoothstep(1.,3.,y));
  c=mix(c,${C('#c9cfd4')},smoothstep(.62,.72,nz2(cell.xy*vec2(.25,.4167)+11.)+(o.id-.5)*.12)*.8);c=mix(c,${C('#c6d1d9')},.75*exp(-sq(wrp(q.x-1.6,96.)/2.6)-sq((q.y-6.6)/1.9))*(.6+.6*cell.z));c=mix(c,${C('#e2d6cb')},step(.985,o.id)*.9);c*=.80+.34*o.id;c*=1.-.38*exp(-max(-b.x+.02,0.)*9.)*smoothstep(.6,-.7,b.z+.2);}
 else{float lit=sat(dot(normalize(vec3(b.yz*vec2(.8,1.),.8)),LX)*.75+.34+(nz2(q*.8333)-.5)*.4);vec3 cr=mix(${C('#efe4d6')},${C('#fdf8f0')},o.id);cr=mix(cr,${C('#ecd2b8')},smoothstep(.55,.75,nz(q*vec2(.75,.5)+2.))*.5);
  c=sat_?mix(${C('#a9aebb')},${C('#cfcccb')},o.id*.6+.4*lit):cr*mix(.88,1.15,lit);vec2 e=(qq-cell.xy)/vec2(.62,.75);c*=mix(1.05,.80,smoothstep(.35,1.15,length(e)));c*=mix(.80,1.,smoothstep(0.,.10,b.x));
  float rl=(nz2(vec2(p.y*2.8+cell.z*17.,p.x*.55+cell.z*5.))-.5)*1.8;c=mix(c,c*${C('#e6d6c6')},smoothstep(.12,-.42,rl)*(sat_?.35:.75));c*=1.+.16*smoothstep(0.,.5,rl);
  float rim=smoothstep(.30,.0,b.x);vec2 on=b.yz/(length(b.yz)+1e-3);c*=mix(1.,.98+.34*dot(on,normalize(vec2(-.5,.8))),rim*.8);}
 float gl=pow(o.ply,3.)*smoothstep(.35,.9,fract(o.id*7.1+p.x*.9))*o.h;
 c=silk(c,vec3(vec2(-dir.y,dir.x)*(o.g.y*.7+fl*.45)*k+dir*o.g.x*.45*k,1.),.20)*mix(1.,mix(cl?.74:.55,1.05,o.h)*mix(cl?.88:.78,cl?1.05:1.10,o.ply),k)*(1.+.30*fl*k);c+=c*gl*k*(cl?.12:.30);
 // the last stitches end raggedly above a strip of bare cloth
 float r=floor(q0.x/.55),fx=fract(q0.x/.55)*2.-1.,rg=bottom+(hash11(mod(r,64.)+9.)-.5)*.16,stitch=q0.y-(rg-.05*sqrt(1.-fx*fx));
 if(stitch<0.){vec3 L=cloth(q0,px);L*=1.-.38*smoothstep(-.16,0.,stitch);L*=1.-.30*smoothstep(.10,.0,q0.y);c=L;}
 return c;}`,
    surface: `
/// tone and fullness of the sea, sampled along whole rows so a thread keeps its colour. q=(across the view, down from the horizon)
float rn(float x,float r){float i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(hash12(vec2(i,r)),hash12(vec2(i+1.,r)),f);}
vec3 seaField(vec2 q,float r){vec2 e=nz22(q*vec2(.09,.21)+vec2(1.7,uTime*.006));float x=q.x/(1.+.05*q.y),L=smoothstep(.6,3.,q.y),n1=rn(x*.33+uTime*.02+r*.37,r),n2=rn(x*.95-uTime*.02+r*.71,r+77.),n3=rn(x*.21+uTime*.012,floor(r*.34)+300.);
 float tone=.60+(n1-.5)*.34+(n2-.5)*.26+(n3-.5)*.34+(e.x-.5)*.9,den=.86+((n1-.5)*.42+(rn(x*.62+uTime*.02,r+31.)-.5)*.62+(n3-.5)*.36+(e.y-.5)*.55)*L;
 tone+=-.12*exp(-sq((q.x+12.)/2.6)-sq((q.y-5.6)/2.2))-.26*exp(-sq((q.x-11.5)/3.)-sq((q.y-5.6)/1.6))-.20*exp(-sq((q.x-10.5)/3.5)-sq((q.y-9.4)/1.8))-.30*exp(-sq((q.x-1.)/6.5)-sq((q.y-11.6)/2.))-.36*exp(-sq((q.x-6.5)/4.5)-sq((q.y-14.4)/1.2))-.30*exp(-sq((q.x+12.)/2.4)-sq((q.y-16.7)/.6))-.22*exp(-sq((q.x+11.)/2.6)-sq((q.y-11.5)/1.8));
 tone+=.42*exp(-sq((q.x+11.6)/2.4)-sq((q.y-7.2)/1.5))+.16*exp(-sq((q.x-9.5)/3.)-sq((q.y-6.4)/1.8));tone-=.15*exp(-sq((q.x+9.)/6.)-sq((q.y-2.4)/2.2));den-=.10*exp(-sq((q.x+9.)/6.)-sq((q.y-2.8)/1.8));float bl=q.y-.15*(q.x+9.),band=(bl-15.3)/1.0,b2=(bl-12.75)/.50,gp=(bl-13.75)/.42,fd=smoothstep(4.5,1.,q.x);tone+=(.40*exp(-band*band)*(.35+1.1*n3)+.34*exp(-b2*b2)*smoothstep(1.,-3.,q.x)-.22*exp(-sq((bl-17.2)/.5)))*fd;den+=(.45*exp(-band*band)-.62*smoothstep(.62,.80,n1)*exp(-band*band)+.3*exp(-b2*b2)-.46*exp(-gp*gp)*(.4+1.2*n2))*fd;den-=.85*smoothstep(.62,.74,rn(x*.17+r*.23,floor(r*.5)+911.))*fd*smoothstep(12.2,13.6,q.y);den-=.55*exp(-sq((q.x-10.)/4.2)-sq((q.y-16.9)/1.7));
 den-=.46*exp(-sq((q.x-2.2)/5.4)-sq((q.y-12.)/1.9))+.42*exp(-sq((q.x-6.)/6.5)-sq((q.y-16.3)/1.0))+.18*exp(-sq((q.x-11.)/3.)-sq((q.y-7.)/1.));
 float gl=exp(-sq((q.x+7.2)/3.2)-sq((q.y-3.8)/2.6));den-=.10*L;tone+=gl*.14+.10*exp(-sq((q.x+4.)/7.)-sq((q.y-4.)/3.));return vec3(tone,den,gl);}
#define SK .074
#define SW .102
struct Sea{vec3 c,n;float h;};
float p_V=1.;
Sea seaAt(vec2 q,float shoreD,bool full){Sea S0;S0.h=0.;S0.c=vec3(0);S0.n=vec3(0.,0.,1.);float yy=q.y,hz=toHz();
 yy+=((nz(vec2(q.x*.09,q.y*.15)+vec2(uTime*.006,3.))-.5)*1.5-.17*(q.x+4.)*exp(-sq((q.y-15.)/3.2))*smoothstep(6.,0.,q.x))*smoothstep(.2,2.5,q.y)+.045*sin(q.x*.7+uTime*.4)*smoothstep(0.,2.,q.y);
 float v=yy<0.?yy/SW:log(1.+SK*yy)/(SK*SW),r0=floor(v),fy=v-r0;Bn b;b.h=0.;b.id=0.;b.sh=1.;b.si=0.;b.g=vec2(0);b.at=vec2(0);b.row=0.;vec3 fb=vec3(0);
 for(int k=0;k<2;k++){float r=r0+(k==0?0.:fy>.5?1.:-1.),yc=r<0.?(r+.5)*SW:(exp((r+.5)*SK*SW)-1.)/SK,wr=SW*(1.+SK*max(yc,0.));if(hz+(yc-yy)*p_V<.045)continue;
  float L=wr*mix(4.8,3.9,sat(yc/14.))*(.9+.3*hash11(r+7.)),x=q.x/L+hash11(r*1.7+3.)*5.,c0=floor(x),fr=x-c0;
  for(int j=0;j<2;j++){float c=c0+(j==0?0.:fr>.5?1.:-1.),id=hash12(vec2(c,r)),cx=c+.5+(id-.5)*.25,xc=q.x+(cx-x)*L;if(abs(x-cx)>.66)continue;vec3 f=seaField(vec2(xc,yc),r);
   float den=f.y+(id-.5)*.34-f.z*step(.60,fract(id*31.3))*.9-.34*smoothstep(2.2,1.2,shoreD),fu=smoothstep(.36,.52,den);if(fu<.02)continue;float h0=b.h;lens((x-cx)/(.66*mix(.55,1.,fu)),(v-r-.5-(fract(id*13.7)-.5)*.36)*2.,id,(1.08+.40*fract(id*23.1))*mix(.6,1.,fu),r,wr,vec2(xc,yc),b);if(b.h!=h0)fb=f;}}
 S0.h=b.h;if(b.h<=0.||!full)return S0;float tn=fb.x+(b.id-.5)*.34+(b.si-.5)*.24;
 vec3 col=mix(${C('#b4c1ca')},${C('#879cac')},smoothstep(.20,.36,tn));col=mix(col,${C('#567593')},smoothstep(.36,.50,tn));col=mix(col,${C('#355372')},smoothstep(.50,.62,tn));col=mix(col,${C('#1e3252')},smoothstep(.62,.84,tn));
 S0.c=col*(.82+.34*b.si)*mix(.46,1.14,b.sh);S0.n=vec3(b.g.x*.8,-b.g.y,1.);return S0;}
void surface(P p,inout S s){vec3 w=p.w,l=p.l,N=p.gn;int m=p.m;float slot=floor(p.tint*32.);vec3 base=SKEIN[int(clamp(slot,0.,31.))];gSheen=.35;gPx=p.px;
 bool up=abs(N.y)>.72;vec2 uv=up?vec2(l.x,l.z):vec2(l.x+l.z,l.y),sz=vec2(1.5,.11);float jit=.8,rough=1.,sd=slot,tw=2.0,vl=.56,pl=.80;
 if(m==M_A){uv=up?vec2(l.z,l.x):vec2(l.y,l.x+l.z+.06*sin(l.y*1.7+l.x*.9+slot)+l.y*(.10*sin(l.x*2.1+slot)));sz=vec2(3.2,.118);pl=.66;vl=.42;}
 else if(m==M_B){uv=vec2(l.y,l.x+l.y*.45);sz=vec2(9.,max(l.z*.9,.028));if(l.z<=0.)sz.y=.05;gSheen=.42;tw=3.;}
 else if(m==M_C)sz=vec2(2.2,.10);
 else if(m==M_ROOF){float a=mod(l.z,2.)<.5?.42:-.36;uv=rot(a)*l.xy;sz=vec2(9.,.075);gSheen=.62;tw=4.;pl=.86;vl=.66;}
 else if(m==M_E){ // wrapped lump: two skeins meet on a ridge
  float o=floor(l.z),f=(l.z-o)*4.;float side=l.x*cos(f)+l.y*sin(f)+.10*sin(l.y*5.+f);float two=step(0.,side);base=SKEIN[int(mix(slot,o,two))];sd=o*two+slot;uv=rot(two>.5?f+.95:f-.75)*l.xy;uv.y+=.05*sin(uv.x*4.);sz=vec2(3.,.112);pl=.62;vl=.42;s.ao*=mix(.55,1.,smoothstep(.0,.07,abs(side)));}
 else if(m==M_F){uv=vec2(l.x+l.y,l.x-l.y);sz=vec2(1.,.5);}
 else if(m==M_D){uv=vec2(l.y,(l.x*.5+.5)*.14+l.z);sz=vec2(9.,.14);gSheen=.40;tw=1.9;pl=.62;}
 else if(m==M_GROUND){float a=(nz(w.xz*.7)-.5)*5.;uv=rot(a)*w.xz;sz=vec2(.5,.09);}
 else if(m==M_TRIM||m==M_G||m==M_WALL||m==M_I)sz=vec2(1.7,.108);
 else if(m==M_FIBER||m==M_WATER)uv=w.xz;
 // directions along and across the thread in the world
 vec3 dx=dFdx(w),dy=dFdy(w);vec2 ux=dFdx(uv),uy=dFdy(uv);float det=ux.x*uy.y-ux.y*uy.x;vec3 T=(dx*uy.y-dy*ux.y),B=(dy*ux.x-dx*uy.x);if(det<0.){T=-T;B=-B;}T=T/(length(T)+1e-9);B=B/(length(B)+1e-9);if(abs(det)<1e-14){T=normalize(cross(N,vec3(.31,.9,.2)));B=cross(T,N);}T=normalize(T-N*dot(T,N)+1e-6);B=normalize(cross(N,T))*sign(dot(cross(N,T),B)+1e-6);gT=T;if(m==M_E)gSheen=.12;
 if(m==M_WATER){vec2 q=camQ(w.xz);q=vec2(q.x-.495,(q.y+13.97)*.5807);float px=p.px,dS=shore(w.xz).y;p_V=p.V.y/.5807;Sea S1=seaAt(q,dS,true);float k=smoothstep(.10,.03,px);
  if(S1.h>.0){vec3 c=silk(S1.c,mix(vec3(0.,0.,1.),S1.n,mix(.35,1.,k)),.34)*mix(.52,1.08,sat(S1.h*1.05));float fl=fila(vec2(q.x,q.y),.14);s.alb=c*(1.+.34*fl*k);s.alb+=c*pow(S1.h,2.)*smoothstep(.25,.8,fl)*k*.7;}
  else{vec3 L=cloth(vec2(q.x,-q.y),px);float e=.03+.004*q.y;Sea S2=seaAt(q-vec2(e*1.1,e*1.6),dS,false);s.alb=L*(S2.h>0.?.58:1.);}
  return;}
 Th o=laid(uv,sz,jit,sd,tw);float k=smoothstep(1.4,4.2,sz.y/p.px),fl=fila(uv,.22);vec3 al=base;float gr=1.;
 if(m==M_WALL||m==M_G||m==M_I){vec4 b=bricks(vec2(uv.x,uv.y),vec2(.78,.324),.7);al=mix(${C('#e2d0bd')},${C('#f0e4d5')},o.id);al=mix(al,${C('#e3ccc0')},step(.80,fract(o.id*5.1))*.6);al=mix(al,${C('#d4b99c')},smoothstep(.6,.8,nz(uv*vec2(.5,.7)))*.40);if(m==M_G)al*=vec3(.56,.44,.36);float patchy=smoothstep(.48,.62,nz(uv*vec2(.45,.6)+4.)),vis=step(.94-.75*patchy,fract(b.y*7.7));float jn=smoothstep(.030,.0,b.x)*vis;gr=1.-.42*jn;al=mix(al,${C('#cfa57c')},step(.985,b.y)*.7*float(m==M_WALL));}
 else if(m==M_TRIM){al=mix(${C('#e4cfb4')},${C('#c99f6e')},smoothstep(.35,.95,p.tint));al*=.9+.2*o.id;}
 else if(m==M_A){al=base*(.94+.38*o.id);float u=smoothstep(.50,.72,nz(vec2(l.x*1.9+slot,l.y*.45))+.25*(o.id-.5));if(slot>12.5&&slot<18.)al=mix(al,slot<13.5?SKEIN[16]:SKEIN[14]*1.05,u*.4);}
 else if(m==M_C||m==M_B||m==M_E){al=base*(.84+.34*o.id);}
 else if(m==M_ROOF){al=base*(.86+.28*o.id);}
 else if(m==M_H){al=SKEIN[23];}
 else if(m==M_D){float n=nz(w.xz*.55+3.)*.6+nz2(w.xz*1.7)*.4,t=sat(p.tint*.55+n*.9-.22);al=mix(${C('#545030')},${C('#8d8850')},smoothstep(.10,.42,t));al=mix(al,${C('#c0b886')},smoothstep(.44,.84,t));al*=1.10;o.h=sqrt(max(1.-pow(abs(l.x),3.),0.));}
 else if(m==M_GROUND){al=mix(${C('#57532f')},${C('#7d7848')},nz(w.xz*1.3));}
 else if(m==M_F){float a=abs(sin(l.x*PI+l.y*PI)*sin(l.x*PI-l.y*PI));al=mix(${C('#5a5a1c')},${C('#a9a240')},a);o.h=mix(.4,1.,a);o.g=vec2(0);o.ply=1.;}
 else if(m==M_WOOD||m==M_PATH||m==M_CLOTH){al=mix(${C('#a87f58')},${C('#d0ab80')},sat(p.tint*.6+o.id*.4));}
 else if(m==M_METAL||m==M_GLOW){al=${C('#c08a34')};gSheen=.7;}
 else if(m==M_GLASS){al=${C('#2a1710')};}
 else if(m==M_FIBER){al=base;s.alb=al;gSheen=.1;gB=N;return;}
 else if(m==M_LEAF||m==M_TRUNK||m==M_FLOWER||m==M_ROCK){al=m==M_FLOWER?SKEIN[7]:m==M_LEAF?mix(SKEIN[11],SKEIN[9],p.tint):SKEIN[14];}
 if((m==M_A||m==M_E)&&al.b<al.g*.62)al=mix(al,dot(al,vec3(.3,.6,.1))*vec3(1.12,1.,.62),.55)*(m==M_E?1.30:1.12);
 al*=1.+.34*fl*k;s.alb=al*mix(.88,mix(vl,1.05,o.h)*mix(pl,1.10,o.ply),k)*gr;s.alb*=1.+.5*k*o.h*o.h*smoothstep(.25,.8,fl);s.ao*=mix(1.,mix(.72,1.,o.h),k)*(1.-.7*p.aux);if(m==M_WALL)s.alb*=mix(vec3(1.),vec3(.34,.22,.17),smoothstep(.62,.25,abs(l.z)));
 vec3 n=N+(T*o.g.x*.55+B*(o.g.y*.75+fl*.55))*mix(.30,1.,k);gB=normalize(n);s.n=normalize(mix(N,gB,.22));
}`,
    shade: `vec3 shade(P p,inout S s){vec3 L=uSun,V=p.V;
 if(p.m==M_WATER){float sh=p.sh;return s.alb*mix(vec3(.34,.38,.48),vec3(1.),sh);}
 vec3 n=gB;float nl=dot(n,L),ng=dot(p.gn,L);float d=sat(nl*.86+.14)*smoothstep(-.12,.16,ng);float sh=p.sh*d;
 vec3 amb=mix(vec3(.235,.175,.135),vec3(.50,.435,.375),sq(n.y*.5+.5));float side=sat(dot(n,normalize(vec3(-.55,.35,.75))));amb*=.72+.55*side;
 vec3 c=s.alb*(vec3(.98,.92,.84)*sh+amb*s.ao);
 // sheen along the thread: sunlight, then the soft light of the room
 float tv=dot(gT,V),tl=dot(gT,L),cs=sqrt(max(1.-tv*tv,0.))*sqrt(max(1.-tl*tl,0.))-tv*tl;vec3 hc=mix(s.alb,vec3(.8),.30);c+=hc*gSheen*pow(sat(cs),18.)*p.sh*smoothstep(-.1,.3,ng)*s.ao*.62;
 vec3 F=normalize(vec3(-.25,.80,.55));float tf=dot(gT,F),cf=sqrt(max(1.-tv*tv,0.))*sqrt(max(1.-tf*tf,0.))-tv*tf;c+=hc*gSheen*pow(sat(cf),26.)*s.ao*.20;
 float fz=pow(1.-sat(dot(p.gn,V)),3.);c+=s.alb*fz*.16;return c;}`,
    haze: `vec3 haze(vec3 c,P p){return c;}`,
    finish: `vec3 finish(vec2 uv){vec3 c=sample_(uv);vec2 q=uv-.5;c*=1.-.16*dot(q,q)*1.6;return contrast(satu(c,1.02),1.04,.46);}`,
  },
});

/** Long and short stitches over the whole turf, laid outward from the middle of the land with some drift. */
function turfStitches(g, c, cell, dens) {
  const { land } = c, e = .12; g.set(M.D, .5); const raised = c.raised !== undefined;
  K.scatter(land, cell, 6, (x, z, d, f, R) => { if (d > -.02 || (f < -.12 && !raised) || R() > dens || (c.onPath && c.onPath(x, z, -.25))) return; const gx = land.d(x + e, z) - land.d(x - e, z), gz = land.d(x, z + e) - land.d(x, z - e), a = Math.atan2(gx, gz) + (K.noise2(x * .42 + 9, z * .42) - .5) * 3.0 + R.range(-.13, .13), l = R.range(.55, .92), s = Math.sin(a) * l / 2, k = Math.cos(a) * l / 2, x0 = x - s, z0 = z - k, x1 = x + s, z1 = z + k; const over = land.d(x1, z1); if (over > .05) { if (over > .4) return; const q = (l - over * 1.1) / l; if (q < .3) return; blade(g, [x - Math.sin(a) * over * .55, land.top(x0, z0), z - Math.cos(a) * over * .55], a, l * q, R.range(.09, .13), R.range(.03, .06), R(), land.top(x, z) - .02); return; } blade(g, [x, land.top(x0, z0), z], a, l, R.range(.09, .135), R.range(.03, .07), R(), land.top(x1, z1)); });
}
