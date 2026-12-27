import { C, S } from '../render/common.glsl.js';
import { defineStyle, DEFAULT } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { SKYLIB } from './_b_sky.js';
import { plate, ribbon, wave, curlPath, firOutline, folded, outward, FIXN, oneGrid } from './_b_common.js';
const { M, TAU, PI, clamp, mix, rng } = K;
// every sheet is M_A; the colour is an index carried in the tint
const PAL = ['#fbf3e8', '#6f4d95', '#c3aedc', '#ee8f9c', '#ad94cc', '#eba0ae', '#9fc3cf', '#fbfcfd', '#2b4a78', '#f4a7a6', '#835fae', '#f7d6cf', '#e8dcc6', '#dba4bd', '#8dbccb', '#f3c879'];
const P = { cream: 0, plum: 1, lilac: 2, pink: 3, violet: 4, rose: 5, teal: 6, white: 7, navy: 8, coral: 9, purple: 10, blush: 11, sand: 12, mauve: 13, sea: 14, yolk: 15 };
const pap = (g, c, aux = 0) => g.set(M.A, (c + .5) / 16, aux), leafy = (g, c, aux = 0) => g.set(M.A, (c + .85) / 16, aux); // upper part of the slot marks thin, translucent cuttings
const rowsL = [P.plum, P.plum, P.rose, P.lilac, P.violet, P.plum, P.plum, P.purple, P.plum], rowsH = [P.plum, P.purple, P.lilac, P.teal, P.lilac, P.purple, P.plum, P.plum, P.plum], rowsR = [P.pink, P.coral, P.purple, P.lilac, P.purple, P.violet, P.plum, P.purple, P.plum];

const band = (cols, t) => (cols[clamp(Math.floor(t * 9), 0, 8)] + .5) / 16;
/** Building roofs carry the towers' colour bands, eave to ridge. */
const banded = c => { const cols = c.lean || c.kind === 'house' ? rowsR : c.kind === 'hall' ? rowsH : rowsL; return { ...c, k: Object.assign(Object.create(c.k), { tileOpt: { ...c.k.tileOpt, tint: (j, i, R, t) => band(cols, t + .02) } }) }; };
/** Fan of paper strips, like a cut fringe. */
function fringe(g, p, r, col, R, o = {}) { const n = o.n ?? 15; for (const lay of o.flat ? [0] : [0, 1]) g.with({ p, r: [(o.tilt ?? -.22) - lay * .42, o.face ?? R.range(-.9, .2), 0] }, q => { for (let i = 0; i < n; i++) { const a = mix(-1.42, 1.42, (i + lay * .5) / (n - 1)) * (o.spread ?? 1); leafy(q, col, lay * .3); q.with({ p: [0, 0, (i % 2) * .03], r: [0, R.range(-.3, .3), -a] }, z => z.leaf(r * .125, r * R.range(.84, 1.06) * (1 - lay * .12), { bend: .3 + lay * .2, cup: .1, nv: 3, nu: 1, shape: v => .5 + .9 * v - (v > .85 ? 1 : 0) })); } }); }
/** Flat cut flower with a punched centre. */
function bloom(g, p, r, col, eye, R, face = -.785) { const n = 6; g.with({ p, r: [-.75 + R.range(-.2, .2), face + R.range(-.35, .35), R() * 2] }, q => { for (let i = 0; i < n; i++) { leafy(q, col); q.with({ r: [0, 0, i / n * TAU] }, z => z.leaf(r * .92, r, { bend: -.35, cup: -.2, nv: 4, nu: 3, shape: v => Math.sin(PI * clamp(v * .84 + .14)) ** .55 })); } pap(q, eye); q.with({ p: [0, 0, .02] }, z => z.ball(r * .17, { seg: 8, s: [1, 1, .5] })); }); }
function fir(g, p, h, col, face = -.785) { const O = firOutline(h, h * .56, 5, .2); for (const a of [0, PI / 2]) { leafy(g, col); g.with({ p, r: [0, face + a + .2, 0] }, q => q.extrude(O, .035, { bevel: .006, bs: 1, crease: 20 })); } }
const frame = (g, o) => { const w = o.tw ?? .16, d = o.td ?? .07; K.mould(g, { ...o, prof: [[w, 0], [w, d], [0, d], [0, 0]] }); };

export default defineStyle({
  id: 'papercraft', n: 8, name: 'Layered papercraft', blurb: 'Cut card, petal tiles and quilled paper waves on a pale blue sheet.', accent: '#ff7f8e', chrome: { bg: '#f7ecda', ink: '#4b3a5e', hi: '#6b4796' },
  sun: { az: -128, el: 42, color: '#fff5ec', int: 1.12, soft: .0022 }, amb: { sky: '#e6ddd4', gnd: '#f0dcc6', k: .76 }, exposure: 1, tone: 'none', horizon: 35,
  post: { ao: { r: .42, k: 1.6, tint: '#8a5a34' }, dof: { near: 26, far: 34, max: .0036, nearBand: 7, farBand: 7 }, shadowEvery: 6 },
  land: { rough: 0, dome: 0, wob: .4, tm: 1.8, islet: [1.95, 1.85] },
  metrics: { roofH: 3.15, bridgeL: 9.6 },
  kit: {
    towerVariant: i => i % 2,
    prof: t => 1.04 - .1 * K.smooth(0, 1, t) + .06 * (1 - clamp(t / .4)),
    bodyStep: .5, stringcourse: false, merlonH: .34, ringH: .42, merlonN: 12, corbelN: 16,
    slitFill(g, c) { pap(g, P.sand, .9); K.pane(g, { shape: c.m.slit.shape, w: c.m.slit.w * 1.5, h: c.m.slit.h * 1.1 }); },
    towerDeco(g, c) { // a second sheet wrapped around the foot, cut on a slant
      const { R, H, k } = c, a0 = -.35 + c.rng.range(-.2, .2), hi = H * .43, lo = H * .34, th = .075, top = u => u < .5 ? mix(hi, lo, u * 2) : mix(lo, hi + .12, (u - .5) * 2); pap(g, P.cream);
      const f = off => (u, v) => { const a = a0 + u * TAU * .995, y = mix(-.35, top(u), v), r = R * k.prof(clamp(y / H)) + off + u * .03; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
      g.surf(f(th), 48, 4, { loc: (u, v, p) => [u * 8.5, p[1], 0] }); g.surf((u, v) => f(th * (1 - v))(u, 1), 48, 1, { loc: (u, v, p) => [u * 8.5, p[1], 0] });
    },
    corbels(g, c) { const { R, H, k } = c, r = R * k.prof(1), ro = R * k.ringOut, d = ro - r; pap(g, P.cream); g.lathe([[r, H - .75], [r + .02, H - .55], [ro - .12, H - .02]], { seg: 44, vy: true, crease: 30 }); K.ring(g, k.corbelN, r, H - .33, (q, i) => { pap(q, P.cream); q.with({ p: [0, 0, d * .56], r: [.44, 0, 0] }, z => z.box(TAU * r / k.corbelN * .62, .62, .05, { r: .01, seed: i })); }); },
    parapet(g, c) { const { R, H, k } = c, ro = R * k.ringOut, ri = ro - .1, h = k.ringH; pap(g, P.cream); g.lathe([[ro, H - .04], [ro, H + h], [ri, H + h], [ri, H + .05], [.02, H + .05]], { seg: 56, vy: true, crease: 30 }); g.lathe([[ro - .02, H - .04], [ro + .035, H - .04], [ro + .035, H + .07], [ro - .02, H + .07]], { seg: 56, vy: true, crease: 30 }); const n = k.merlonN, w = TAU * ro / n; K.ring(g, n, ro - .05, H + h, (q, i) => { pap(q, P.cream); k.merlon(q, w * .56, k.merlonH, .1, c, i); }, .14); },
    merlon(g, w, h, d, c, i) { pap(g, P.cream); g.with({ p: [0, h / 2 - .03, 0], r: [0, K.hash(i, 4) * .06 - .03, 0] }, q => q.box(w, h, Math.min(d, .17), { r: .012 })); },
    drumR: .8, drumH: 1.0, drumN: 8, drumShape: 'rect', 
    drum(g, c) { const { R, H, k } = c, r = R * k.drumR; pap(g, P.cream); g.lathe([[r - .1, H], [r - .1, H + k.drumH + .05]], { seg: 32, vy: true }); K.ring(g, k.drumN, r, H + .05, (q, i) => { pap(q, P.cream); q.with({ p: [0, k.drumH / 2, -.02] }, z => z.box(TAU * r / k.drumN * .62, k.drumH, .1, { r: .012 })); }); pap(g, P.sand, .7); g.lathe([[r - .08, H + .06], [r - .08, H + k.drumH]], { seg: 32, vy: true }); pap(g, P.cream); g.lathe([[r - .1, H + k.drumH * .68], [r + .05, H + k.drumH * .68], [r + .05, H + k.drumH], [r - .1, H + k.drumH]], { seg: 32, vy: true, crease: 30 }); },
    roof(g, c) {
      const { R, H, k, kk } = c, y = H + k.drumH + .02, r = R * 1.1, h = c.m.roofH * kk, pr = K.conical(r, h, .16), cols = c.idx % 2 ? rowsR : rowsL; g.with({ p: [0, y, 0] }, q => {
        pap(q, P.plum, .5); q.lathe([[.02, .1], ...K.sample(t => { const a = pr(t); return [Math.max(a[0] * .95 - .02, .01), a[1]]; }, 8)], { seg: 28, crease: 40 });
        K.tiles(q, { prof: pr, rows: 9, w: .4, shape: 'round', cut: .5, thick: .03, lift: .12, over: 1.3, jit: .12, nu: 6, fit: .93, seed: 4 + c.idx % 2, tint: j => { q.mat = M.ROOF; q.aux = 0; return (cols[Math.min(j, 8)] + .5) / 16; } });
      });
    },
    finial(g, c) { const y = c.H + c.k.drumH + c.m.roofH * c.kk - .22; pap(g, P.white); g.with({ p: [0, y, 0] }, q => q.lathe([[1, 0], [.8, .16], [.42, .3], [.36, .5], [.8, .56], [.8, .64], [.34, .7], [.3, .94], [.02, 1]].map(([a, b]) => [a * .13, b * .62]), { seg: 12, crease: 60 })); },
    flag(g, c) { const y = c.H + c.k.drumH + c.m.roofH * c.kk + .1; g.set(M.CLOTH, (P.white + .5) / 16, 0, 0); g.with({ p: [0, y, 0], r: [0, -.7, 0] }, q => q.surf((u, v) => [.34 * u, .24 + (v - .5) * .2 * (1 - u * .7), .05 * Math.sin(u * 5)], 8, 2, { loc: (u, v) => [u, v, 0], swayFn: u => .025 * u })); },
    tileH: .4, tileW: .42, tileOpt: { thick: .03, lift: .11, over: 1.3, cut: .5, nu: 6, fit: .93, jit: .1 }, bargeMat: M.TRIM, ridgeMat: M.B, pinnacleMat: M.B, vergeOut: .2,
    gable(g, c, o) { DEFAULT.gable(g, banded(c), o); }, leanRoof(g, c) { DEFAULT.leanRoof(g, banded(c)); },
    ridge(g, c, o) { pap(g, P.plum); for (const s of [1, -1]) g.surf((u, v) => { const x = (u - .5) * o.L * 1.01 * s; return [x, o.y + o.sag(x, 1) + .13 - v * .2, s * (.004 + v * .22)]; }, 8, 1, {}); if (o.small) return; for (const s of [-1, 1]) { pap(g, P.white); g.with({ p: [s * (o.L / 2 - .1), o.y, 0] }, q => q.lathe([[.1, 0], [.05, .12], [.04, .26], [.1, .3], [.1, .35], [.03, .4], [.01, .62]], { seg: 10, crease: 50 })); } },
    // walls: folded card
    battlement(g, c, a, b, s) { const { h, t, k } = c, L = b - a, z = s * (t / 2 - .05); pap(g, P.cream); K.slab(g, L, .42, .1, [(a + b) / 2, h - .15, z], { r: .01, jit: 0, loc: [a, h, 0] }); K.slab(g, L, .07, .06, [(a + b) / 2, h - .4, s * t / 2 + .02], { r: .008, jit: 0, loc: [a, 0, 0] }); const n = Math.max(1, Math.round(L / .52)), w = L / n; for (let i = 0; i < n; i++) g.with({ p: [a + (i + .5) * w, h + .04, z] }, q => k.merlon(q, w * .55, .3, .1, c, i)); },
    pilasters: false, gateMerlons: 5, wallMerlonH: .32, niche: null,
    gateDeco(g, c, o) { const { m } = c, w = m.gateW, T = m.gateT, H = m.gateH; for (const s of [1, -1]) for (const x of [-1, 1]) { pap(g, P.cream); K.slab(g, .34, H - .5, .09, [o.u + x * (w / 2 - .17), (H - .5) / 2, s * (T / 2 + .03)], { r: .01, jit: 0, loc: [x * 3, 0, s] }); } for (const s of [1, -1]) { pap(g, P.cream); K.slab(g, w + .05, .08, .08, [o.u, H - .45, s * (T / 2 + .05)], { r: .01, jit: 0 }); } },
    gateTrim(g, c) { pap(g, P.cream); frame(g, { ...c.m.gate, tw: .3, td: .09, step: .3 }); K.arch(g, { ...c.m.gate, tw: .2, td: .08, len: .4, gap: .03, r: .008, jit: 0, jz: 0, seed: 4, sink: -.03, tint: () => (P.cream + .5) / 16 }); },
    winTrim(g, c) { const z = c.m.win; pap(g, P.cream); frame(g, { ...z, tw: .15, td: .07 }); K.slab(g, z.w + .3, .1, .14, [0, -.05, .05], { r: .01, jit: 0 }); },
    // bridge: card arches, thin rails
    pierW: .5, archTop: -.38, railH: .26,
    pier(g, c, z) { const { w, y1 } = c, top = .02; for (const s of [1, -1]) { pap(g, P.cream); K.slab(g, .14, top - y1, .52, [s * (w * .43 + .03), (top + y1) / 2, z], { r: .012, jit: 0 }); K.slab(g, .2, .1, .62, [s * (w * .43 + .04), -1.42, z], { r: .012, jit: 0 }); } },
    deck(g, c) { const { L, w } = c; pap(g, P.cream); g.with({ p: [0, -.02, L / 2 - .9] }, q => q.box(w * .98, .13, L + 2.6, { r: .015, div: [0, 0, 10], loc: [0, 0, L / 2] })); },
    rails(g, c) { const { L, w, k } = c, z0 = -.05, z1 = L - .05, zs = [...c.piers, z1 - .16]; for (const s of [1, -1]) { const x = s * (w / 2 - .04); pap(g, P.cream); g.with({ p: [x, .1, (z0 + z1) / 2] }, q => q.box(.09, .36, z1 - z0, { r: .012, div: [0, 0, 8] })); K.slab(g, .05, .06, z1 - z0, [x + s * .05, -.1, (z0 + z1) / 2], { r: .01, jit: 0 }); for (const z of zs) { pap(g, P.cream); K.slab(g, .2, .62, .3, [x + s * .02, .14, z], { r: .015, jit: 0 }); } } },
    landing(g, c) { pap(g, P.cream); g.with({ p: [0, .03, c.L + .5] }, q => q.box(c.w * .8, .04, 1.0, { r: .01 })); },
    island(g, c) {
      const { land } = c, w = land.water, R = rng(3);
      pap(g, P.cream); plate(g, land, 0, -.13, -.05, { r: .012, lobe: (s, p, L) => .09 + .05 * wave(s, L, 2.6) + .03 * wave(s, L, 1.1, 1) }); pap(g, P.cream); plate(g, land, -.6, -.05, .0, { r: .01, lobe: (s, p, L) => .2 + .15 * wave(s, L, 3.7, 2) + .05 * wave(s, L, 1.4) });
      g.set(M.ROCK, .5); folded(g, land, -.05, -.16, w, { min: 1.0, max: 2.1, flare: .3 });
      const lf = (p, i) => K.noise2(p.x * .17 + i * 5.3 + 3, p.z * .17 + i * 2.1) - .5;
      const wb = p => .42 * (K.noise2(p.x * .55 + 9, p.z * .55) - .5), low = p => (land.isIslet(p.x, p.z) ? -.32 : 0);
      const st = [[.34, P.rose, -.95, .2, 4.4], [.54, P.violet, -1.12, .26, 5.2], [.76, P.mauve, -1.45, .18, 4.1], [.95, P.lilac, -1.66, .12, 4.8], [1.13, P.teal, -1.74, .12, 3.6]];
      st.forEach(([off, col, top, amp, wl], i) => { pap(g, col); ribbon(g, land, off, { y0: w, th: .055, lean: .05, top: (s, p, L) => clamp(top + amp * wave(s, L, wl, i * 1.9) + amp * .3 * wave(s, L, wl * .47, i * 3) + 1.5 * (1 - i * .19) * lf(p, i) + low(p) * (1 - i * .2), w + .12, -.2), wob: (s, p, L) => wb(p) + .025 * wave(s, L, wl * .8, i * 2.2) }); });
      // white crest strip that rolls up into quilled curls
      const wt = (s, p, L) => w + .5 + .2 * wave(s, L, 3.4, .6) + .05 * wave(s, L, 1.5), wo = (s, p, L) => wb(p) + .06 * wave(s, L, 2.9, 4); pap(g, P.white); ribbon(g, land, 1.36, { y0: w + .1, th: .05, top: wt, wob: wo });
      for (const loop of land.rim(1.36, .14)) { const n = Math.max(2, Math.round(loop.len / 3.9)); for (let k = 0; k < n; k++) { const i = Math.floor((k + R.range(.1, .7)) / n * loop.length) % loop.length, p = loop[i], r = R.range(.3, .44), y = wt(p.s, p, loop.len), o = wo(p.s, p, loop.len) + .1; pap(g, R() < .75 ? P.white : R() < .5 ? P.pink : P.sea); g.with({ p: [p.x + p.nx * o, 0, p.z + p.nz * o], r: [0, Math.atan2(p.nx, p.nz), 0] }, q => q.sweep(curlPath(r, 1.6, { run: r * 2.4, h: .3, y0: y - .34, shrink: .8, n: 34 }), [[.026, .075], [-.026, .075], [-.026, -.075], [.026, -.075]])); } }
      pap(g, P.navy); plate(g, land, 1.5, w + .02, w + .13, { r: .02, st: .45, lobe: (s, p, L) => .3 + wb(p) + .2 * wave(s, L, 4.6, 1) + .08 * wave(s, L, 1.9, 2) });
      // fans glued to the card cliff
      for (const loop of land.rim(0, .3)) { const n = Math.max(1, Math.round(loop.len / 11)); for (let k = 0; k < n; k++) { const p = loop[Math.floor((k + R.range(.2, .8)) / n * loop.length)]; fringe(g, [p.x + p.nx * .28, -.78, p.z + p.nz * .28], .46, P.cream, R, { face: Math.atan2(p.nx, p.nz), tilt: .2, n: 11, flat: true }); } }
    },
    terrace(g, c, y1) { // a raised step: stacked card with two coloured sheets round its foot
      const { land } = c; oneGrid(c, .8, .5, () => { pap(g, P.cream); plate(g, land, 0, -.13, .02, { r: .012, st: .5, lobe: (s, p, L) => .07 + .05 * wave(s, L, 2.6) + .03 * wave(s, L, 1.1, 1) }); g.set(M.ROCK, .5); folded(g, land, -.05, -.12, y1, { min: 1.0, max: 2.0, flare: .16 });
      [[.16, P.lilac, .62, .10, 3.9], [.30, P.rose, .40, .09, 3.1]].forEach(([off, col, f, amp, wl], i) => { pap(g, col); ribbon(g, land, off, { y0: y1, st: .5, step: .2, th: .05, lean: .03, top: (s, p, L) => clamp(y1 * (1 - f) + amp * wave(s, L, wl, i * 1.7) + .5 * (K.noise2(p.x * .3 + i * 4, p.z * .3) - .5), y1 + .1, -.16), wob: (s, p, L) => .025 * wave(s, L, wl * .8, i * 2.2) }); }); });
    },
    dress(g, c) {
      const { land, plan } = c, trees = [];
      plan.s.towers.forEach((t, i) => { if (i % 2) return; const o = outward(c, t), a = Math.atan2(o[0], o[1]), r = plan.tr(t); for (const [da, rr, h] of [[-.06, 1.15, 2.95], [.46, .92, 2.6], [-.5, .95, 2.6]]) { const x = t.x + Math.sin(a + da) * (r + rr), z = t.z + Math.cos(a + da) * (r + rr); if (trees.filter(q => q[3] === i).length < 2 && land.d(x, z) < -.4 && land.foot(x, z) > .3 && !c.onPath(x, z, .2)) trees.push([x, z, h, i]); } });
      K.scatter(land, 1.35, 6, (x, z, d, f, R, isl) => { if (d > -.5 || f < .3 || isl || c.onPath(x, z, .3) || trees.some(q => Math.hypot(x - q[0], z - q[1]) < 1.25)) return; const q = R(), y = land.lift(x, z); if (q < .3) return; if (q < .74) fringe(g, [x, y, z], R.range(.6, .82), [P.pink, P.purple, P.plum, P.coral, P.blush][Math.floor(R() * 5)], R, { face: -.785 + R.range(-.4, .4) }); else for (let k = 0; k < 2; k++) bloom(g, [x + (k - .5) * .5, y + .2, z + R.range(-.1, .1)], R.range(.32, .42), [P.pink, P.coral, P.blush, P.violet][Math.floor(R() * 4)], P.yolk, R); });
      for (const [x, z, h] of trees) fir(g, [x, land.lift(x, z) - .02, z], h, P.coral);
      for (const s of land.islets) { const R = rng(9), at = (u, v) => [s.x + s.dx * u + s.dz * v, s.z + s.dz * u - s.dx * v], put = (u, v, fn) => { const [x, z] = at(u, v); if (land.d(x, z) < -.35) fn(x, z, land.lift(x, z)); }; // fans and blooms on the landing rock
        put(.75, .95, (x, z, y) => { fringe(g, [x, y, z], .98, P.pink, R, { face: -.785 }); fringe(g, [x + .1, y, z + .1], .66, P.coral, R, { face: -.5 }); }); put(.7, -.85, (x, z, y) => { fringe(g, [x + .3, y, z + .1], .7, P.purple, R, { face: -.785 }); bloom(g, [x - .25, y + .3, z - .1], .40, P.pink, P.yolk, R); bloom(g, [x + .1, y + .2, z + .45], .32, P.coral, P.yolk, R); }); }
      for (const w of plan.W.values()) for (const u of [w.L * .5 - 1.75, w.L * .5 + 1.75]) { const R = rng(u * 10), q = w.at(u, 0, w.t / 2 + .42); if (c.onPath(q[0], q[2], .1)) continue; const y = land.lift(q[0], q[2]); fringe(g, [q[0], y, q[2]], .66, P.plum, R, { face: w.rot - .5 }); bloom(g, [q[0] - w.ux * .32, y + .24, q[2] - w.uz * .32], .3, P.pink, P.yolk, R, w.rot - .5); }
    },
    dressAll: true,
    water(g, c) { K.sea(g, c.land.water, 90, { rows: 10 }); },
  },
  glsl: {
    lib: `
const vec3 PALETTE[16]=vec3[16](${PAL.map(C).join(',')});
vec3 tw(vec3 n){vec3 w=abs(n);w*=w*w;return w/(w.x+w.y+w.z+1e-4);}
/// paper tooth (x) and loose fibres (y), triplanar so card folds stay continuous
vec2 paperT(vec3 p,vec3 n){vec3 w=tw(n);vec2 r=vec2(0);if(w.x>.02)r+=w.x*(texture(tGrain,p.zy*.07).gb);if(w.y>.02)r+=w.y*(texture(tGrain,p.xz*.07).gb);if(w.z>.02)r+=w.z*(texture(tGrain,p.xy*.07).gb);return r;}`,
    sky: SKYLIB + `
const vec3 SEA=${C('#a4c4d0')};
/// a cut sheet: d inside distance here, ds the same sheet seen from a little up-light, which is the shadow it throws on what lies behind
void sheet_(inout vec3 c,float d,float ds,vec3 col,float k){c*=1.-k*vec3(.95,1.,.86)*smoothstep(-.62,.12,ds);c=mix(c,col*(1.+.10*smoothstep(.075,.02,d)),over_(d));}
/// scalloped cloud with a flat, trailing foot
float cloud_(vec2 p,float s,float w){float d=min(.17*(1.-abs(p.x)/(w*.95))-abs(p.y+.12-.05*sin(p.x*1.7+s)),(w*.95-abs(p.x))*.4);for(int i=0;i<5;i++){float f=float(i)-2.;vec2 r=hash22(vec2(f+9.+s*9.,s+2.));float ra=w*mix(.25,.40,r.x)*(1.-.15*abs(f));d=max(d,min(ra-length(p-vec2(f*w*.29+(r.y-.5)*.12*w,ra*.2)),p.y+.22+.06*sin(p.x*1.7+s)));}return d;}
float fir_(vec2 q,float h){float v=q.y/h,t=fract(v*3.6);float hw=h*.34*(1.03-v)*(.5+.55*(1.-t));return max(min(hw-abs(q.x),min(q.y-.12*h,h-q.y)),min(.045*h-abs(q.x),min(q.y+.3,h*.3-q.y)));}
float hA(float x){return .9+3.0*roll_(x,9.,1.);}
float hB(float x){return .55+2.5*roll_(x,8.,4.);}
float hC(float x){return .1+2.1*roll_(x,7.,8.);}
float hS(float x,float k){float t=x*(18.+k*4.)/96.+k*.37,f=fract(t);return .16+.10*k+(.30+.25*s1(x,12.,k))*pow(.5+.5*sin((f-.25+.10*sin(f*TAU))*TAU),1.4);}
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5)return mix(${C('#cfe0e8')},${C('#ffffff')},sat(rd.y));
 vec2 q=skyQ(uv),L=vec2(-.30,.13),b=q+L;float t1=s2(q,20.,1.),gr=sg_(q,96.,96.),gf=sg_(q,288.,288.);
 vec3 c=mix(${C('#e3c5c3')},${C('#e9dfd2')},smoothstep(1.,4.6,q.y+t1*1.4));c=mix(c,${C('#a9cbc9')},smoothstep(4.4,8.,q.y+t1*1.6));c=mix(c,${C('#80b4b7')},smoothstep(7.5,13.,q.y));
 // clouds hang on threads and drift
 for(int k=0;k<2;k++){float f=float(k),dr=uTime*(.05+.03*f);vec4 z=slot_(q.x+dr+f*11.,4.,f+2.);float w=mix(3.1,4.1,z.z),y=mix(7.6,10.2,z.y)-f*1.7;vec2 p=vec2(z.x,q.y-y);sheet_(c,cloud_(p,z.w+f*5.,w),cloud_(p+L*1.5,z.w+f*5.,w),k==0?${C('#f4ead9')}:mix(${C('#a98dc0')},${C('#f0d9d6')},step(.6,z.z)),.17);}
 vec4 o,u;float h,hs,g;vec3 col;
 // far range, then the folded mountains with their caps
 h=peaks_(q.x,13.,3.,2.6,4.3,.62,o);hs=peaks_(b.x,13.,3.,2.6,4.3,.62,u);col=mix(${C('#b3a0cb')},${C('#9ccccd')},step(.5,fract(o.z*.37+.2)));col*=o.x+.35*(abs(fract((o.y-q.y)*.7)-.5)-.25)>0.?.93:1.05;sheet_(c,(h-q.y)*.85,(hs-b.y)*.85,col,.20);
 h=peaks_(q.x,8.,5.,3.9,6.8,.78,o);hs=peaks_(b.x,8.,5.,3.9,6.8,.78,u);bool pu=fract(o.z*.5+.1)<.5;float dn=o.y-q.y,cr=o.x-.42*(abs(fract(dn*.55+.2)-.5)-.25)*min(dn,2.);
 float fc=cr<0.?(o.x<-.55*dn*(.7+.3*sin(dn*2.1))/o.w?1.06:.99):(o.x>.5*dn*(.75+.25*sin(dn*1.7+2.))/o.w?.80:.89);
 col=(pu?${C('#8a69ad')}:${C('#8fcfcf')})*fc;sheet_(c,(h-q.y)*.78,(hs-b.y)*.78,col,.24);
 {float z=mix(1.35,2.1,fract(o.y*7.)),zz=z+.75*(abs(fract(o.x*.85+.3)-.5)*2.-.5)+.3*(abs(fract(o.x*2.1)-.5)-.25)-dn,d2=min((h-q.y)*.78,zz*.7);float du=u.y-b.y,z2=z+.75*(abs(fract(u.x*.85+.3)-.5)*2.-.5)+.3*(abs(fract(u.x*2.1)-.5)-.25)-du;float ins=over_((h-q.y)*.78);vec3 c0=c;sheet_(c0,d2,min((hs-b.y)*.78,z2*.7),(pu?${C('#ecd3d8')}:${C('#f6f1ea')})*mix(1.02,cr<0.?1.02:.90,1.),.24);c=mix(c,c0,ins);}
 // hills with rows of little firs along them
 h=hA(q.x);g=hA(q.x+.2)-h;sheet_(c,h-q.y,hA(b.x)-b.y,mix(${C('#8f6db3')},${C('#7a589f')},smoothstep(0.,2.,h-q.y))*(1.02-.5*g),.27);
 {vec4 z=slot_(q.x,110.,3.);float cx=q.x-z.x,ht=mix(.55,.95,z.z),y=q.y-hA(cx)+.22;if(z.y>.34)sheet_(c,fir_(vec2(z.x,y),ht),-1.,mix(${C('#5b4a86')},${C('#4f7f93')},step(.8,z.z)),0.);}
 h=hB(q.x);g=hB(q.x+.2)-h;sheet_(c,h-q.y,hB(b.x)-b.y,mix(${C('#e39aa6')},${C('#cb7f93')},smoothstep(0.,2.,h-q.y))*(1.02-.5*g),.27);
 h=hC(q.x);g=hC(q.x+.2)-h;sheet_(c,h-q.y,hC(b.x)-b.y,mix(${C('#e2b780')},${C('#cd9c66')},smoothstep(0.,1.6,h-q.y))*(1.02-.5*g),.27);
 {vec4 z=slot_(q.x+.4,72.,6.),v=slot_(b.x+.4,72.,6.);float cx=q.x-z.x,ht=mix(.8,1.45,z.z),y=q.y-hC(cx)+.30;if(z.y>.42)sheet_(c,fir_(vec2(z.x,y),ht),fir_(vec2(z.x+L.x*.6,y+L.y*.6),ht),mix(${C('#e8707a')},${C('#a94a68')},step(.62,fract(z.y*9.))),.22);}
 // the sea sheet closes the bottom
 h=hS(q.x,1.);sheet_(c,h-q.y,hS(b.x,1.)-b.y,${C('#7fa9bd')},.24);h=hS(q.x,0.);sheet_(c,h-q.y,hS(b.x,0.)-b.y,SEA,.24);
 return c*(.955+.055*gr+.05*gf);}`,
    surface: `
void surface(P p,inout S s){float fx=1.;if((p.m==M_WALL||p.m==M_C)&&p.l.z<0.&&p.aux>.5){if(p.m==M_WALL)fx=1./(1.-.55*p.aux);p.aux=sat(1.-abs(p.l.z)/.6);fx*=1.-.5*p.aux;} // carve() counts a wall's back face as deep interior
 vec2 tf=paperT(p.w,p.gn);float t=tf.x,f=tf.y,m=nz3(p.w*.7,p.gn);
 vec3 c;if(p.m==M_WATER){c=${C('#c3e0e6')};s.alb=c*(.97+.06*t+.05*(m-.5));s.h=t*.008;s.rough=.95;s.spec=vec3(.02);return;}
 int i=int(p.tint*16.);if(p.m==M_WALL||p.m==M_TRIM||p.m==M_PATH||p.m==M_ROCK||p.m==M_GROUND)i=0;if(p.m==M_GLASS)i=12;if(p.m==M_WOOD)i=0;if(p.m==M_B||(p.m==M_ROOF&&p.aux>.6))i=1;
 c=PALETTE[i];float dk=1.-smoothstep(.05,.35,luma(c));
 c*=.95+.10*t+.04*(m-.5);c=mix(c,c*1.18+.02,smoothstep(.5,.95,f)*(.12+.25*dk));
 if(p.m==M_ROOF&&p.aux<.5)c*=mix(1.12,.66,smoothstep(.18,.78,p.l.y))*(.93+.14*hash11(floor(p.l.z)*7.+floor(p.gn.x*9.)));s.alb=c;s.h=t*.005;s.rough=.92;s.spec=vec3(.025);float cut_=step(.7,fract(p.tint*16.));s.sss=mix(.18,1.,cut_);s.emi=c*cut_*.16;s.sheen=.1;if(p.m==M_CLOTH)s.sss=.6;
 s.ao=(1.-.4*p.aux)*fx;}`,
    shade: FIXN + `vec3 shade(P p,inout S s){fixN(p,s);
 if(p.m==M_WATER){float r=0.,a=hash12(gl_FragCoord.xy)*TAU;vec4 q=uShadowVP*vec4(p.w+vec3(0,.05,0),1.);q.xyz=q.xyz*.5+.5;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){for(int i=0;i<26;i++){float k=(float(i)+.5)/26.,t=a+float(i)*2.39996;r+=texture(tShadow,vec3(q.xy+vec2(cos(t),sin(t))*sqrt(k)*.03,q.z-.0008));}r/=26.;}else r=1.;p.sh=r;
  float ao=smoothstep(-.1,1.3,shore(p.w.xz).y);s.ao*=mix(.78,1.,ao);float sg=p.sh;return safe(s.alb*(vec3(.76,.82,.88)*.49*s.ao+vec3(.45)*mix(sg,1.,.04)),s.alb);}
 s.ao*=mix(.7,1.13,sat(.5+.62*dot(s.n,normalize(vec3(-.75,.25,-.15)))));
 vec3 c=safe(shadeBase(p,s),s.alb*.8);float l=max(c.r,max(c.g,c.b));return l>.80?c*((.80+(l-.80)*.34)/l):c;}`,
    haze: `
/// one loose wave cut from card: scalloped crest, tapering ends, sometimes a quilled roll. p from its foot
float strip_(vec2 p,float w,float s){float u=p.x/w,tp=sat(1.-u*u),x=u*(1.35+.75*s)+s*3.,f=fract(x);float top=sqrt(tp)*(.16+.72*tp*(f<.72?pow(f/.72,1.7):pow((1.-f)/.28,.8)));float d=min(min(top-p.y,p.y+.20*tp+.03*sin(p.x*2.+s*9.)),(1.-abs(u))*w*.8);float cx=(ceil(s*3.)-.28-s*3.)/(1.35+.75*s);if(abs(cx)<.75)d=max(d,.065-abs(length(p-vec2(cx*w+.17,.62))-.2));return d;}
vec3 haze(vec3 c,P p){if(p.m!=M_WATER)return c;float hz=toHz(),k=smoothstep(.55,.42,p.V.y);c=mix(c,SEA*(.955+.055*grain(p.w.xz*6.)+.05*grain(p.w.xz*18.)),smoothstep(mix(3.4,.7,smoothstep(.3,.55,p.V.y)),.2,hz));
 // loose strips laid towards the horizon, nearer rows larger and further apart; they leave the steep views plain
 if(k>.01&&hz<6.2){vec2 q=vec2((gl_FragCoord.x/uRes.x-.5)*uView.z*uView.w-uView.x*SKYR,-hz);vec3 c0=c;for(int i=0;i<4;i++){float f=float(i),y=-.75-.72*f-.26*f*f;vec4 z=slot_(q.x+f*5.3+uTime*(.05-.02*f),10.-f,f+4.);if(z.y<.42)continue;float w=mix(2.2,3.6,z.z)*(.8+.16*f),e=(.75+.13*f);vec2 a=(q-vec2(0,y+(fract(z.z*7.)-.5)*.3+.05*sin(uTime*.5+z.w)))/e;a.x=z.x/e;float cs=fract(z.y*9.+f*.4);vec3 col=cs<.38?${C('#f3f3ef')}:cs<.70?${C('#8fbfcb')}:cs<.90?${C('#6f9fba')}:${C('#b9a5d0')};sheet_(c0,strip_(a,w/e,z.z)*e,strip_(a+vec2(-.30,.12),w/e,z.z)*e,col,.22);}c=mix(c,c0,k);}
 return c;}`,
    finish: `
/// cut edges: the lit rim along the top of a sheet and the soft contact shade just above it on whatever lies behind
vec3 cut_(vec2 u,vec3 c){vec2 px=1./uRes;float z=zAt(u);if(z>uFocus+30.)return c;u=(floor(u*uRes)+.5)*px;vec2 a=vec2(0.,2.)*px,b=vec2(-2.,4.)*px;float u1=zAt(u+a)-z,d1=z-zAt(u-a),up=u1-d1,dn=d1-u1,dn2=2.*z-zAt(u-b)-zAt(u+b);float e=smoothstep(.10,.34,up)*(1.-smoothstep(30.,60.,up)*.5),k=max(smoothstep(.10,.34,dn),.55*smoothstep(.10,.34,dn2));k*=smoothstep(3.5,.6,max(dn,dn2));k*=smoothstep(4.,3.,z-min(min(zAt(u-b*1.5),zAt(u+b*1.5)),zAt(u-a*2.)));
 vec3 n=textureLod(tNor,u,0.).xyz,m=textureLod(tNor,u-vec2(0.,1.5)*px,0.).xyz;float f=smoothstep(.25,.7,n.y-m.y);return c*(1.+.10*e+.05*f)*(1.-k*vec3(.16,.19,.22));}
vec3 finish(vec2 uv){vec3 c=cut_(uv,sample_(uv));vec2 v=uv-vec2(.35,.7);c*=1.02-.10*dot(v,v);c=contrast(satu(c,1.04),1.06,.6);return c;}`,
  },
});
