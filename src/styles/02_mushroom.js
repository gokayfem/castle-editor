import { S } from '../render/common.glsl.js';
import { defineStyle } from '../kit/parts.js';
import { LIB } from './_glsl.js';
import { K, M, C, GL, SKYL, DEFAULT, terraceOf, withKit, patch, ab, clearOf, stick, herb, frond } from './_c_lib.js';
const { TAU, PI, clamp, mix, smooth, rng, noise2, noise3, fbm3 } = K;
// material slots: A stem, B cap skin, C warts and veil, D gills, E bark, F twig, H lit moss tuft

/** Cap surface: a high dome that goes past its widest point, so the rim turns down and in. t 0 crown .. 1 lip. */
const capR = 2.98, capH = 2.26, capE = .585;
const cap = (a, t, k, sd) => { const e = t * PI * capE, w = 1 + (.035 * Math.sin(a * 2 + sd) + .026 * Math.sin(a * 5 + sd * 2.1)) * smooth(.3, .9, t) - .05 * Math.sin(Math.min(1, t * 1.6) * PI), r = Math.sin(e) * capR * k * w, sag = .40 * t ** 3 * (noise2(Math.cos(a) * 1.5 + sd, Math.sin(a) * 1.5) - .5) * 2, ce = Math.cos(e), y = ce > 0 ? capH * ce ** 1.2 : .95 * ce; return [Math.sin(a) * r, (y + sag + .15 * (1 - t ** 4) * (noise2(Math.sin(a) * r * .75 + 9, Math.cos(a) * r * .75 + sd) - .5)) * k, Math.cos(a) * r]; };
const mini = (g, p, h, R) => { // little fly agaric
  const r = h * R.range(.42, .58), lean = [R.range(-.12, .12) * h, R.range(-.12, .12) * h], top = [p[0] + lean[0], p[1] + h, p[2] + lean[1]];
  g.set(M.C, .55); g.tube([[p[0], p[1] - .04, p[2]], [p[0] + lean[0] * .3, p[1] + h * .5, p[2] + lean[1] * .3], top], t => h * mix(.13, .075, t), { seg: 8, sub: 2 });
  g.set(M.D, .5); g.with({ p: top }, q => { q.lathe([[r * .12, -.02 * h], [r * .97, -.05 * h]], { seg: 14 }); q.set(M.B, .95); q.surf((u, v) => { const e = v * PI * .54, a = -u * TAU, k = Math.sin(e) * r; return [Math.cos(a) * k, Math.cos(e) * r * .62 - .02 * h, Math.sin(a) * k]; }, 14, 6, { flip: true, loc: (u, v) => [Math.sin(u * TAU) * v, v, Math.cos(u * TAU) * v] }); q.set(M.C, .6); for (let i = 0; i < 9; i++) { const a = i * 2.4 + R(), t = Math.sqrt((i + .6) / 10), e = t * PI * .5; q.with({ p: [Math.sin(a) * Math.sin(e) * r, Math.cos(e) * r * .62 - .01, Math.cos(a) * Math.sin(e) * r], r: [e * .8, a, 0] }, z => z.ball(r * R.range(.07, .12), { seg: 5, s: [1, .5, 1] })); } });
};
const lantern = (g, x, y, z, R) => { // acorn lamp on a crooked iron hook
  g.set(M.METAL, .3); g.tube([[x, y + .62, z], [x, y + .74, z + .2], [x, y + .68, z + .38], [x, y + .5, z + .38]], .028, { seg: 5, sub: 3 });
  g.with({ p: [x, y, z + .38] }, q => { q.set(M.GLOW, .9); q.lathe([[.02, -.26], [.09, -.2], [.165, -.06], [.175, .1], [.15, .2]], { seg: 14, crease: 80 }); q.set(M.METAL, .3); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; q.tube([[Math.sin(a) * .04, -.25, Math.cos(a) * .04], [Math.sin(a) * .178, -.04, Math.cos(a) * .178], [Math.sin(a) * .165, .17, Math.cos(a) * .165]], .014, { seg: 4, sub: 2 }); } q.set(M.WOOD, .2); q.lathe([[.0, -.32], [.03, -.27], [.05, -.24]], { seg: 8 }); q.with({ p: [0, .16, 0] }, z => K.tiles(z, { prof: t => [.24 * Math.cos(t * PI * .48) + .01, .24 * Math.sin(t * PI * .5)], rows: 5, w: .09, thick: .012, lift: .02, shape: 'round', nu: 2 })); q.tube([[0, .38, 0], [.02, .52, 0]], .022, { seg: 5, sub: 1 }); });
};
const trunkFn = (g, x, y, z, h, r, R) => { // forest giant: buttressed, leaning, forked
  const lx = R.range(-.12, .12), lz = R.range(-.12, .12), sd = R() * 50; R(); g.set(M.E, Math.round((x + 128) * 8) + Math.round((z + 128) * 8) / 4096); // tint carries the foot position, see glsl.vert
  g.with({ p: [x, y, z] }, q => { q.surf((u, v) => { const a = u * TAU, but = 1 + (1.5 * (1 - v) ** 7 + .1) * (.55 + .45 * Math.sin(a * 5 + sd)) , rr = r * mix(1, .62, v) * but * (1 + .09 * Math.sin(a * 9 + v * 6 + sd)); return [Math.sin(a) * rr + lx * h * v * v, h * v - .5, Math.cos(a) * rr + lz * h * v * v]; }, 28, 14, { loc: (u, v) => [u * TAU * r, v * h, r] });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + R.range(-.3, .3), l = r * R.range(2.2, 3.6); q.tube([[Math.sin(a) * r * .9, .5, Math.cos(a) * r * .9], [Math.sin(a) * r * 1.7, .1, Math.cos(a) * r * 1.7], [Math.sin(a + .2) * l, -.12, Math.cos(a + .2) * l]], t => r * mix(.32, .08, t), { seg: 6, sub: 3, jit: .2 }); }
    for (let i = 0; i < 2; i++) { const a = R() * TAU, y0 = h * R.range(.3, .5); q.tube([[lx * h * .3, y0, lz * h * .3], [Math.sin(a) * 1.6, y0 + 1.0, Math.cos(a) * 1.6], [Math.sin(a) * 3.4, y0 + 1.5, Math.cos(a) * 3.4]], t => r * mix(.34, .1, t), { seg: 7, sub: 4, jit: .15 }); } });
};

export default defineStyle({
  id: 'mushroom', n: 2, name: 'Fly agaric forest', blurb: 'Toadstool towers and a cobble wall on a mossy rock in a dark woodland stream.', accent: '#ffd76a', chrome: { bg: '#1b241a', ink: '#efe6cf', hi: '#d8372b' },
  horizon: 34, // keeps the painted horizon just above the gallery frame
  sun: { az: -150, el: 46, color: '#ffd9a6', int: 2.65, soft: .0018 }, amb: { sky: '#a3b4bb', gnd: '#7d6a4c', k: .58 }, exposure: .97, tone: 'none',
  post: { ao: { r: 1.0, k: 1.15, tint: '#1c1c14' }, mirror: true, bloom: .42, bloomTh: 1.0, dof: { near: 9, far: 20, max: .006, nearBand: 7.5, farBand: 14 } },
  land: { rough: .3, dome: .22, wob: .6, wf: .42 },
  metrics: { towerR: 1.12, towerH: 6.7, roofH: 1.9, towerTop: 1.9, wallH: 3.55, gateH: 4.35, wallT: 1.15, gateT: 1.6, gateW: 2.5, gate: { w: 1.4, h: 2.35 }, win: { w: 1.0, h: 1.55 }, slit: { w: .26, h: .5, shape: 'drop' } },
  kit: {
    // ---- towers: stem, veil, cap
    prof: (t, a = 0) => 1 + .42 * (1 - clamp(t / .5)) ** 1.9 - .1 * smooth(.1, .75, t) + .06 * smooth(.8, 1, t) + .035 * Math.sin(a * 5 + t * 3) * (1 - t) + .03 * Math.sin(a * 11 + t * 7),
    towerBody: withKit('towerBody', { wallMat: M.A, bodyStep: .3, bodyV: .32 }),
    towerDeco(g, c) { // moss and creepers at the foot
      const { R, H, k } = c, r = rng(c.seed + 3); for (let v = 0; v < 3; v++) { const a0 = r() * TAU, sg = r.sign(), P = []; for (let i = 0; i <= 6; i++) { const y = i / 6 * r.range(1.6, 2.6), a = a0 + sg * .22 * i + .12 * Math.sin(i * 2 + v); P.push([a, y]); } g.set(M.TRUNK, .3); g.tube(P.map(([a, y]) => K.polar(a, R * k.prof(clamp(y / H), a) + .02, y)), .016, { seg: 4, sub: 2 }); K.ivy(g, 16, q => { const p = P[1 + Math.floor(q() * 5.9)], a = p[0] + q.range(-.12, .12), y = p[1] + q.range(-.15, .2); return { p: K.polar(a, R * k.prof(clamp(y / H), a) + .04, y), r: [0, a, 0] }; }, { R: r, leaf: .19 }); }
      for (let i = 0; i < 9; i++) { const a = r() * TAU, y = r.range(.5, H * .72), w = r.range(.09, .2); g.set(M.C, .15); g.with({ p: K.polar(a, R * k.prof(clamp(y / H), a) - .005, y), r: [0, a, 0] }, q => q.leaf(w, w * r.range(1.6, 2.8), { bend: -.5, cup: -.1, nv: 3, nu: 2, id: 7, shape: v => Math.sin(PI * v ** .7) ** .6 })); } // curls of peeling skin
    },
    slitFill(g, c) { g.set(M.GLOW, .35); K.pane(g, { ...c.m.slit, w: c.m.slit.w * 1.4, h: c.m.slit.h * 1.1 }); },
    towerVariant: i => i % 2,
    towerTop(g, c) {
      const { H, k, idx } = c, kk = .62 + .38 * c.kk, sd = idx % 2 ? 4.3 : 1.2, R = rng(17 + idx % 2), y = H + .12, r = c.R * k.prof(.93, 0);
      // both caps lean back a little, so the gallery sees a sliver of gills under the rim
      g.with({ p: [0, y, 0], r: [idx % 2 ? -.17 : -.20, 0, idx % 2 ? -.21 : -.17] }, q => {
        q.set(M.B, .5); q.surf((u, v) => cap(u * TAU, v, kk, sd), 64, 26, { loc: (u, v) => [Math.sin(u * TAU) * v, v, Math.cos(u * TAU) * v] });
        // gills: almost level under the rim, dropping to the stem only close to it
        const lip = a => cap(a, 1, kk, sd); q.set(M.D, .5); q.surf((u, v) => { const a = u * TAU, p = lip(a), l = Math.hypot(p[0], p[2]) - .02, rr = mix(l, r * .98, v), fold = .012 * Math.sin(a * 42) * Math.sin(PI * clamp(v * 1.1 + .02)); return [Math.sin(a) * rr, p[1] + .10 * Math.sin(PI * clamp(v * 2.2)) * (v < .4545 ? 1 : 0) - 1.06 * smooth(.12, 1, v) ** 1.1 + fold, Math.cos(a) * rr]; }, 168, 8, { loc: (u, v) => [u, v, 0] });
        // warts, scattered evenly and flattened toward the lip
        const n = Math.round(30 * kk); for (let i = 0; i < n; i++) { const t = Math.sqrt((i + .7) / n) * .82, a = i * 2.39996 + R.range(-.3, .3), p = cap(a, t, kk, sd), e = .02, pa = cap(a + e, t, kk, sd), pt = cap(a, t + e, kk, sd), nn = [0, 1, 2], u1 = nn.map(z => pt[z] - p[z]), u2 = nn.map(z => pa[z] - p[z]), N = [u1[1] * u2[2] - u1[2] * u2[1], u1[2] * u2[0] - u1[0] * u2[2], u1[0] * u2[1] - u1[1] * u2[0]], l = Math.hypot(...N) || 1, s = R.range(.10, .19); q.set(M.C, .1 + R() * .3); q.with({ p, r: [Math.acos(clamp(N[1] / l, -1, 1)), Math.atan2(N[0], N[2]), 0] }, z => z.with({ r: [0, R() * TAU, 0] }, w => w.ball(s, { seg: 10, s: [R.range(.95, 1.3), .5, R.range(.85, 1.05)], noise: .10, freq: 1.3, seed: i }))); }
      });
      // torn veil: a flared skirt with a ragged hem, plus a second smaller tatter
      for (const [y0, len, out, s2] of [[H - .72, 1.0, .30, 3], [H - .66, .5, .22, 9]]) { g.set(M.C, .5); g.surf((u, v) => { const a = u * TAU, rag = .62 + .55 * noise2(Math.cos(a) * 2.6 + s2, Math.sin(a) * 2.6) + .16 * noise2(Math.cos(a) * 9 + s2, Math.sin(a) * 9), L = len * rag, rr = c.R * k.prof(.9, a) + .02 + out * v ** 1.35 * (1 + .2 * Math.sin(a * 11 + s2 + Math.sin(a * 3))), yy = y0 - L * v + .12 * Math.sin(v * PI); return [Math.sin(a) * rr, yy, Math.cos(a) * rr]; }, 52, 6, { loc: (u, v) => [u * 14, v, 2], auxFn: (u, v) => .25 * (1 - v) }); }
    },
    // ---- cobble wall
    stringcourse: false, merlonGap: .68, wallMerlonH: .4, pilasters: false, niche: null, gateMerlons: 4,
    merlon(g, w, h, d, c, i) { g.with({ p: [0, h / 2 - .02, 0] }, q => q.box(w * 1.12, h, d * 1.15, { r: .07, jit: .045, jf: 2.4, seed: i * 2.1 })); },
    gateTrim(g, c) { g.set(M.TRIM, .5); K.arch(g, { ...c.m.gate, tw: .36, td: .2, len: .4, seed: 4, r: .07, jit: .12, jz: .05 }); },
    winTrim(g, c) { const z = c.m.win; g.set(M.TRIM, .5); K.arch(g, { ...z, tw: .24, td: .13, len: .32, seed: 6, r: .06, jit: .14, jz: .04 }); K.slab(g, z.w + .36, .16, .22, [0, -.08, .05], { jit: .03 }); },
    wallDeco(g, c) {
      const { h, t, m, k } = c, R = rng(c.seed + 9), gs = c.ops.filter(o => o.kind === 'gate'), z = t / 2;
      for (const o of gs) for (const s of [-1, 1]) { const x = o.u + s * (m.gateW / 2 + .42); if (x > c.x0 + .3 && x < c.x1 - .3) lantern(g, x, 2.3, z, R); }
      if (!gs.length) lantern(g, c.L / 2, 2.4, z, R);
      // lamplight on the masonry: a skin over the wall that repeats its pattern and carries the glow in a negative aux
      const lamps = []; for (const o of gs) for (const s of [-1, 1]) lamps.push(o.u + s * (m.gateW / 2 + .42)); if (!gs.length) lamps.push(c.L / 2); const glow = (u, v) => Math.max(0, ...lamps.map(x => 1 / (1 + 5 * ((u - x) ** 2 + (v - 2.35) ** 2)) - .2)) * 1.25;
      const inG = (u, v) => c.ops.some(o => { const q = o.kind === 'gate' ? m.gate : m.win, w = o.kind === 'gate' ? m.gateW / 2 - .1 : q.w / 2 + .07; return Math.abs(u - o.u) < w && (o.kind === 'gate' || (v > o.v - .07 && v < o.v + q.h + .07)); });
      g.set(k.wallMat ?? M.WALL, .5); for (const x of lamps) { const e = .1; for (let i = -9; i < 9; i++) for (let j = -10; j < 8; j++) { const u = x + (i + .5) * e, v = 2.35 + (j + .5) * e; if (v > h - .4 || u < c.x0 || u > c.x1 || inG(u, v)) continue; const q = [[u - e / 2, v - e / 2], [u + e / 2, v - e / 2], [u + e / 2, v + e / 2], [u - e / 2, v + e / 2]].map(([a, b]) => g.v([a, b, z + .004], [0, 0, 1], [a, b, z], -glow(a, b) - .001)); g.quad(...q); } }
      // rounded stones standing proud of the face so the silhouette is not flat
      const inOp = (u, v) => c.ops.some(o => { const q = o.kind === 'gate' ? m.gate : m.win, w = o.kind === 'gate' ? m.gateW / 2 + .05 : q.w / 2 + .3; return Math.abs(u - o.u) < w && (o.kind === 'gate' || (v > o.v - .25 && v < o.v + q.h + .32)); });
      for (const s of [1, -1]) for (let i = 0; i < c.L * 3; i++) { const u = R.range(c.x0 + .2, c.x1 - .2), v = R.range(.1, h - .5); if (inOp(u, v)) continue; const a = R.range(.13, .24); g.set(M.ROCK, R(), s > 0 ? -glow(u, v) : 0); g.with({ p: [u, v, s * (z - .035)], r: [0, 0, R.range(-.5, .5)] }, q => q.ball(a, { seg: 7, s: [1.15, .85, .5], noise: .16, seed: i })); }
      // moss hanging off the coping, creeper by the gate
      for (const [a, b] of c.runs) for (let i = 0; i < (b - a) * 2.2; i++) { const u = R.range(a, b); g.set(M.H, R()); g.with({ p: [u, h - .02, R.sign() * R.range(.2, .5) * t] }, q => q.ball(R.range(.1, .22), { seg: 7, s: [1.4, .45, 1], noise: .3, seed: i })); }
      for (const o of c.ops) for (const s of [-1, 1]) { if (R() < .45) continue; K.ivy(g, 24, q => { const y = q() ** 1.4 * 1.5; return { p: [o.u + s * ((o.kind === 'gate' ? m.gateW / 2 : m.win.w / 2) + .28) + q.range(-.3, .3), y, z + .06 + q() * .05], r: [0, 0, 0] }; }, { R, leaf: .18 }); }
    },
    // ---- buildings: mossy shingles, a log along the ridge, small toadstools for spires and pinnacles
    tileW: .34, tileH: .34, tileOpt: { shape: 'round', thick: .045, lift: .05, jit: .22, over: 1.5, cut: .30, nu: 3 }, finial: null, bargeMat: M.F, eaveOut: .38, roofSag: .2,
    roof(g, c) { // caps for turrets and spires
      const r = c.R * (c.k.eave ?? 1.2), y = c.H + (c.k.drumH ?? 0), s = r * 1.42 / capR, sd = 2.2; g.with({ p: [0, y, 0], r: [-.05, 0, .05], s }, q => { q.set(M.B, .5); q.surf((u, v) => cap(u * TAU, v, 1, sd), 34, 12, { loc: (u, v) => [Math.sin(u * TAU) * v, v, Math.cos(u * TAU) * v] }); q.set(M.D, .5); q.surf((u, v) => { const a = u * TAU, p = cap(a, 1, 1, sd), l = Math.hypot(p[0], p[2]), rr = mix(l, .9, v); return [Math.sin(a) * rr, mix(p[1], -.75, v ** .7), Math.cos(a) * rr]; }, 60, 4, { loc: (u, v) => [u, v, 0] }); const R = rng(c.seed + 5); for (let i = 0; i < 16; i++) { const t = Math.sqrt((i + .7) / 16) * .9, a = i * 2.4 + R.range(-.3, .3); q.set(M.C, .6); q.with({ p: cap(a, t, 1, sd), r: [t * 1.1, a, 0] }, z => z.ball(R.range(.16, .3), { seg: 7, s: [1.1, .5, 1] })); } });
    },
    ridge(g, c, o) { const n = Math.max(3, Math.round(o.L / .8)), R = rng(c.seed + 4), r = o.small ? .055 : .12; g.set(M.F, .6); g.tube(Array.from({ length: n + 1 }, (_, i) => { const x = (i / n - .5) * (o.L + .1); return [x, o.y + o.sag(x, 1) + R.range(-.02, .03), R.range(-.03, .03)]; }), r, { seg: 8, sub: 2, jit: .2 }); if (o.small) return; for (let i = 0; i < n * 3; i++) { const x = R.range(-.48, .48) * o.L; g.set(M.H, R()); g.with({ p: [x, o.y + o.sag(x, 1) + .07, R.range(-.12, .12)] }, q => q.ball(R.range(.1, .2), { seg: 7, s: [1.5, .5, 1.1], noise: .3, seed: i })); } for (const x of [-.36, .1, .40]) mini(g, [x * o.L, o.y + o.sag(x * o.L, 1) + .05, 0], R.range(.35, .6), R); },
    crocket(g, c, p, i) { g.set(M.H, K.hash(i, 8)); g.with({ p }, q => q.ball(.17, { seg: 7, s: [1.2, .5, 1.1], noise: .3, seed: i })); },
    pinnacle(g, c, p, s) { const R = rng(c.seed + 31); g.with({ p }, q => { for (const [y, a, b] of [[.22, .78, .5], [.78, .62, .42], [1.22, .42, .3]]) { q.set(M.ROCK, R()); q.with({ p: [R.range(-.06, .06) * s, y * s, R.range(-.06, .06) * s], r: [R.range(-.1, .1), R() * 3, R.range(-.1, .1)] }, z => z.stone(a * s, b * s, a * s * .92, { planes: 14, round: .95, bevel: .12 * s, seed: y * 40 + c.seed })); } for (let i = 0; i < 4; i++) { q.set(M.H, R()); q.with({ p: K.polar(i * 1.7, s * .4, s * R.range(.5, 1.05)) }, z => z.ball(s * .3, { seg: 7, s: [1.2, .5, 1], noise: .3, seed: i })); } mini(q, [0, s * 1.4, 0], s * 2.3, R); }); },
    hallWinFill(g, c) { const z = c.m.win, rose = Math.abs(z.w - z.h) < .12, R = rng(c.seed + 3); g.set(M.GLOW, .35); K.pane(g, { ...z, w: z.w * 1.05, h: z.h * 1.03 }); g.set(M.F, .5); if (rose) for (let i = 0; i < 4; i++) { const a = i / 4 * PI + .2, x = Math.cos(a) * z.w * .5, y = Math.sin(a) * z.w * .5; stick(g, [-x, z.h / 2 - y, .04], [x, z.h / 2 + y, .04], .028, R, { wob: .05, seg: 5 }); } else { stick(g, [0, 0, .04], [.02, z.h * .98, .04], .028, R, { wob: .04, seg: 5 }); stick(g, [-z.w / 2, z.h * .5, .04], [z.w / 2, z.h * .47, .04], .024, R, { wob: .04, seg: 5 }); } },
    // ---- plank bridge with twig rails over cobble arches
    spanMat: M.WALL, archTop: -.66, deckT: .2, spring: -1.72, pierW: .52, pier: null,
    spans(g, c) { const R = rng(c.seed + 13); DEFAULT.spans(g, { ...c, w: c.w * 1.1, k: { ...c.k, voussoirs: false } }); c.eachArch((zc, r, sy, hh) => { const n = 9; for (const s of [1, -1]) { for (let i = 0; i < n; i++) { const a = PI * (i + .5) / n, l = PI * (r + .12) / n; g.set(M.TRIM, R(), -.02); g.with({ p: [s * c.w * .475, sy + Math.sin(a) * (hh + .13), zc + Math.cos(a) * (r + .11)], r: [PI / 2 - a, 0, 0] }, q => q.box(.22, .30 * R.range(.85, 1.15), l * .84, { r: .05, jit: .03, seed: i * 3 + zc })); } for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { g.set(M.TRIM, R(), -.02); g.with({ p: [s * c.w * .48, sy - .17 - i * .32, zc + e * (r + .16)] }, q => q.box(.26, .33, .36 + .05 * i, { r: .08, jit: .045, seed: i * 7 + zc + e })); } } }); },
    deck(g, c) { const { L, w } = c, R = rng(c.seed + 2), n = Math.round((L + 1.5) / .33), z0 = -1.5; for (let i = 0; i < n; i++) { const z = z0 + (i + .5) * (L + 1.7) / n; g.set(M.WOOD, R()); g.with({ p: [R.range(-.05, .05), .02 + R.range(-.015, .015), z], r: [R.range(-.03, .03), R.range(-.045, .045), 0] }, q => q.box(w * R.range(.94, 1.05), .11, (L + 1.7) / n * .9, { r: .03, div: [5, 0, 0], jit: .03, jf: 1.8, seed: i * 1.7, loc: [i * 2.3, 0, 0] })); } g.set(M.WOOD, .1); for (const s of [-1, 1]) g.with({ p: [s * w * .36, -.1, L / 2] }, q => q.box(.18, .16, L + .6, { r: .05, div: [0, 0, 8], jit: .02 })); },
    rails(g, c) {
      const { L, w } = c, R = rng(c.seed + 21), n = Math.max(3, Math.round(L / 1.25)); for (const s of [-1, 1]) { const x = s * (w / 2 - .02), tops = []; for (let i = 0; i <= n; i++) { const z = .05 + (L - .1) * i / n, end = i === 0 || i === n, h = end ? .78 : R.range(.6, .74); g.set(M.F, R()); stick(g, [x + s * R.range(0, .06), -.34, z], [x + s * R.range(.02, .1), h, z + R.range(-.07, .07)], end ? .1 : .06, R, { wob: .04, seg: 7, n: 3 }); tops.push([x + s * .06, h - .08, z]); }
        for (let i = 0; i < n; i++) { const a = tops[i], b = tops[i + 1]; g.set(M.F, R()); stick(g, [a[0], a[1] + .02, a[2] - .1], [b[0], b[1] + .0, b[2] + .12], .045, R, { wob: .035, sag: .05 }); g.set(M.F, R()); stick(g, [a[0], a[1] * .42, a[2]], [b[0], b[1] * R.range(.3, .55), b[2]], .032, R, { wob: .05 }); if (i % 2 === 0) { g.set(M.F, R()); stick(g, [a[0], .05, a[2] + .25], [b[0], b[1] - .06, b[2] - .3], .026, R, { wob: .05 }); } } }
    },
    landing(g, c) { const R = rng(c.seed + 5), { L, w } = c; for (let i = 0; i < 7; i++) { g.set(M.PATH, R()); g.with({ p: [(i % 2 ? .27 : -.27) * w + R.range(-.12, .12), .02, L + .45 + i * .32], r: [0, R() * 3, 0] }, q => q.stone(R.range(.34, .46), .08, R.range(.26, .36), { planes: 13, seed: i, round: .95 })); } frond(g, [w * .74, .02, L + .75], 1.5, 5, R, { pairs: 10 }); mini(g, [w * .72, .02, L + 1.6], .85, R); mini(g, [-w * .62, .02, L + 1.35], .42, R); },
    // ---- ground
    terrace: terraceOf(.5),
    turfOpt: { step: .42, rim: .3, droop: .5, out: .24, drip: 1.1 },
    cliff(g, c, loop) { const { land } = c, W = land.water, R = rng(5), st = loop.len / loop.length, row = (step, y, sy, s0, s1, out) => { let d = R() * step; while (d < loop.len) { const p = loop[Math.floor(d / st) % loop.length], a = R.range(s0, s1); g.set(M.ROCK, R()); g.with(K.shoreFrame(p, out + R.range(-.18, .14), y + R.range(-.18, .12)), q => q.with({ r: [R.range(-.2, .15), R.range(-.3, .3), R.range(-.14, .14)] }, z => z.stone(a, sy * R.range(.85, 1.15), a * .8, { planes: 13, seed: d * 9 + step, bevel: .2, round: .95, jit: .07 }))); d += a * step; } }; if (c.raised) { const e = Math.min(1, c.raised / 2.3); row(3.0, -c.raised * .5, .15 + .8 * e, .42 + .75 * e, .6 + .95 * e, -.12); return; } row(1.35, -1.0, 1.02, .75, 1.15, -.28); row(1.5, W + .32, .62, .5, .85, .28); row(2.6, W + .06, .34, .24, .5, .78); },
    dress(g, c) {
      const { land, plan } = c, R = c.rng; c.k.rimTufts(g, c, { s: 1.0, w: .045, skip: .5 });
      K.scatter(land, .36, 1, (x, z, d, f, r) => { if (d > -.06 || f < .02 || c.onPath(x, z)) return; const y = land.top(x, z), q = r(); if (q < .26) { g.set(M.H, r()); const s = r.range(.12, .3); g.soft = null; g.with({ p: [x, y + s * .1, z] }, t => t.ball(s, { seg: 8, s: [1.2, .5, 1.1], noise: .3, seed: x * 3 })); } else if (q < .6) K.tuft(g, [x, y, z], r.range(.18, .36), 5, r, { w: .045 }); else if (q < .7) { K.flower(g, [x, y, z], r.range(.1, .24), .055, { R: r, tint: r() < .6 ? .3 : .75, petals: 5 }); } });
      K.scatter(land, .92, 2, (x, z, d, f, r, isl) => { if (d > -.2 || f < .25 || c.onPath(x, z, .3)) return; const y = land.top(x, z), q = r(); if (isl && q < .5) return; if (q < .36) frond(g, [x, y, z], r.range(.8, 1.4), 5, r, { pairs: 8 }); else if (q < .55) mini(g, [x, y, z], r.range(.3, .75), r); else if (q < .92) herb(g, [x, y, z], r.range(.4, .75), 7, r); });
      for (const t of plan.s.towers) { const rr = plan.tr(t) * 1.42, ok = (a, q, m = -.25) => { const x = t.x + Math.sin(a) * q, z = t.z + Math.cos(a) * q; return land.d(x, z) > m || land.foot(x, z) < .1 || c.onPath(x, z, .2) ? null : [x, land.top(x, z), z]; };
        for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + R.range(-.25, .25), p = ok(a, rr + R.range(.18, .5)), l = R.range(.55, 1.0); if (!p) continue; i % 3 === 0 ? 0 : i % 3 === 1 ? mini(g, p, l, R) : herb(g, p, l * .65, 7, R); }
        let n = 0; for (const a of [-2.2, .75, 2.5, -1.0, 1.9, -.2]) { const p = n < 3 && ok(a + R.range(-.15, .15), rr + .32, -.12); if (p) { frond(g, p, R.range(2.3, 2.8), 6, R, { pairs: 12 }); n++; } } }
    },
    // ---- the wood around the pool
    envLocal: true, envShore: true,
    env(g, c) {
      const { land } = c, W = land.water, R = rng(77), [x0, z0, x1, z1] = land.bounds(), off = [(x0 + x1) / 2, (z0 + z1) / 2 - 4.5];
      const B = [[-15.5, 19.5, 8.6, 'tall'], [15.8, 19, 7.6, 'tall'], [14.6, 5.5, 3.4, 'low'], [-14.2, -12.5, 5.2, 'near'], [11.2, -14.2, 5.6, 'near'], [-26, 2, 6, 'tall'], [27, -6, 7, 'tall'], [2, 40, 9, 'tall']];
      const cx = [(x0 + x1) / 2, (z0 + z1) / 2];
      for (const [a, b, r, kind] of B) {
        let [x, z] = ab(a, b); [x, z] = clearOf(land, x + off[0], z + off[1], r, 2.6); const p = patch(x, z, r, W, { dome: kind === 'tall' ? .7 : .4, rough: .5 }), Y = W + 1.05, yy = (u, v, d) => p.top(u, v, d) + Y, away = Math.abs(a) > 20 || b > 30;
        K.turf(g, p, { y: yy, step: .8, rim: .5, droop: .55, out: .25, mat: M.G }); for (const l of p.rim(0, .6, .8)) { g.set(M.ROCK, .4); g.band(l, 2, (s, j) => [[-.1, .2, .5][j], [Y - .1, mix(Y, W, .5), W - .7][j]]); if (!away) K.boulders(g, l, { y: W + .2, density: .5, s: [.35, 1.05], out: .3, make: (t, q, i) => { t.tint = .02; t.stone(q * 1.1, q * .8, q, { planes: 14, round: 1, bevel: q * .3, seed: i }); } }); }
        if (kind === 'tall') { const sg = a < 0 ? 1 : -1, [dx, dz] = ab(6.0 * sg, 1.2), [ex, ez] = ab(1.0 * sg, 6); trunkFn(g, x + dx * r / 8.6, Y, z + dz, 25, 1.35, R); trunkFn(g, x + ex, Y, z + ez, 23, .9, R); }
        // planting is dense at the water's edge, where it is seen
        K.scatter(p, away ? 4.2 : 2.1, 5, (u, v, d, f, q) => { if (d > -.2) return; const y = yy(u, v, d), e = q(), edge = d > -4.2 || kind !== 'tall', s = kind === 'near' ? 1.35 : 1.1, lf = M.FIBER; if (!edge && q() < .8) return; if (e < .45) frond(g, [u, y, v], q.range(1.3, 2.3) * s, 5, q, { pairs: 6, mat: lf }); else if (e < .72) herb(g, [u, y, v], q.range(.7, 1.4) * s, 6, q, { mat: lf, nv: 3 }); else if (e < .77) mini(g, [u, y, v], q.range(.8, 1.6), q); else if (e < .9) { const h = q.range(.5, 1.0) * s; K.bush(g, [u, y + h * .4, v], h, { R: q, leaf: .46, n: 26, mat: lf }); } else { g.set(M.ROCK, q()); g.with({ p: [u, y, v] }, t => t.stone(q.range(.4, .9), .5, .6, { planes: 14, round: 1, bevel: .2, seed: u })); } }); 
      }
      // loose stones breaking the surface
      for (const loop of land.rim(1.3, .8)) for (const p of loop) { if (R() < .72) continue; const q = R.range(-.3, .9), s = R.range(.12, .34); g.set(M.ROCK, R()); g.with({ p: [p.x + p.nx * q, W - .02, p.z + p.nz * q] }, t => t.ball(s, { seg: 8, s: [1.2, .55, 1], noise: .2, seed: q * 9 })); }
    },
  },
  glsl: {
    // a tree between the lens and the castle sinks out of the way; its shadow stays, so the light does not jump as the camera turns
    vertDecl: `
#ifndef DEPTH
uniform vec3 uCam;uniform vec4 uView;uniform float uFocus;
#endif
`,
    vert: `
#ifndef DEPTH
 if(vM==M_E){vec2 ft=vec2(floor(aDat.y)/8.,fract(aDat.y)*512.)-128.,bd=vec2(sin(uView.x),cos(uView.x));float se=clamp((abs(uCam.y)-2.)/max(uFocus,1.),0.,1.);vec2 o=ft-(uCam.xz-bd*uFocus*sqrt(1.-se*se));w.y-=46.*smoothstep(-7.,-1.,dot(o,bd))*smoothstep(21.,16.,abs(dot(o,vec2(bd.y,-bd.x))));}
#else
 if(vM==M_E)w.y=min(w.y,9.);
#endif
`,
    lib: LIB + GL + `
float wH(vec2 w,float d){vec2 q=camQ(w);float r1=d+(nz(w*.5)-.5)*.5;float ring=sin(r1*8.5-uTime*2.2)*exp(-r1*.62)*smoothstep(.0,.6,d)*(.2+.8*nz(w*.3+uTime*.05));
 float ch=nz(q*vec2(.7,1.5)+uTime*vec2(.08,.05))*.65+nz2(q*vec2(1.7,3.2)-uTime*vec2(.06,.1))*.35;return ring*.036+ch*.075;}`,
    // misty wood all the way round, after refs/02: trunks fading into green light, leaf sprays, a sunlit gap in every third of the turn
    sky: SKYL + `
vec3 skyLow(vec3 rd){float y=rd.y;vec3 c=mix(${C('#141c18')},${C('#5f7f7e')},smoothstep(.1,.95,y));c+=${C('#dfe6cf')}*pow(sat(dot(rd,uSun)),10.)*1.1;float t=atan(rd.x,rd.z);c*=.45+.75*nz(vec2(t*3.,y*6.));return c;}
/// open light between the trees. gaps sit at x = 6, 38, 70
float gapL(vec2 q){vec2 k=wcell(q.x+10.,32.,0.);float s=k.y<.5?1.:k.y<1.5?.72:.6;vec2 d=vec2(k.x,q.y-10.5)*vec2(.105,.12);return s*exp(-dot(d,d))*smoothstep(16.,10.,abs(k.x));}
vec3 mistC(vec2 q){float g=gapL(q),n=nz(vec2(q.x/6.,q.y*.12+2.));vec3 c=mix(${C('#4f7168')},${C('#8fb3a2')},smoothstep(.0,7.,q.y)*(.55+.6*n));c=mix(c,${C('#3f5f55')},smoothstep(.5,.05,g)*.45);return mix(c,mix(${C('#b9cfa4')},${C('#f2e6b4')},g),g*.95);}
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5)return skyLow(rd);
 vec2 q=skyQ(uv);vec3 mi=mistC(q),c=mi;float g=gapL(q);
 for(int L=0;L<4;L++){float fl=float(L),W=L==0?2.:L==1?3.2:L==2?6.:12.,a=L==0?.26:L==1?.46:L==2?.66:.88,sd=fl*7.+2.,cov=0.,sh=0.;
  for(int i=-1;i<=1;i++){vec2 k=wcell(q.x+fl*1.3,W,float(i));vec3 h=hash32(vec2(k.y+1.,sd));if(h.z>.82-.05*fl)continue;float w=(.10+.055*W)*(.7+.6*h.x),x=k.x-(h.y-.5)*W*.7-(h.x-.5)*.16*q.y-.22*(nz(vec2(q.y*.35,k.y*3.7+sd))-.5)*W*.35,r=w*(1.-.022*q.y)*(1.+1.1*exp(-max(q.y,0.)*1.5));
   float d=abs(x)-r,y0=5.+4.*h.y,sg=h.z>.4?1.:-1.,b=abs(q.y-y0-x*sg*.75-.25*sin(x*2.))-w*.30*smoothstep(W*.62,0.,abs(x));d=min(d,max(b,-x*sg));float e=.10-.018*fl,m=smoothstep(e,-e,d);if(m>cov){cov=m;sh=sat(.5-.5*x/r*sideL(q.x-6.))*(.55+.7*nz(vec2(x*7./W+k.y*3.,q.y*.5)));}}
  vec3 tc=mix(${C('#22302a')},mix(${C('#5d5a42')},${C('#b8a878')},g),sh*sh);c=mix(c,mix(mi,tc,a*mix(.45,1.,smoothstep(-.3,3.,q.y))*mix(1.,.72,smoothstep(9.,14.,q.y))),cov);
  // canopy above, ferns and brush below, lit where they face the gap
  if(L<3){float lf=leaves(q*(1.+0.*fl),sd*1.7),top=smoothstep(.0,.07,lf-mix(.86,.50,smoothstep(3.5+fl*1.2,13.,q.y))-g*.10),hb=.5+fl*.12+(1.7-.3*fl)*nz(vec2(q.x/2.,sd))+1.3*(lf-.5),br=smoothstep(.12,-.08,q.y-hb);float lt=smoothstep(.45,.75,nz2(vec2(q.x*2.,q.y*2.4+sd))*.6+lf*.5);
   vec3 gc=mix(${C('#24402f')},mix(${C('#5f8a58')},${C('#c9d88a')},g),lt);c=mix(c,mix(mi,gc,a*.95),top*.85);c=mix(c,mix(mi,gc,a*.9),br*.9);}
  c=mix(c,mi,.16*smoothstep(.35,.7,pf(vec2(q.x/6.+uTime*.004*(1.+fl),q.y*.35+fl)))+.22*exp(-abs(q.y-1.2)*.8));}
 // shafts from the gap
 {vec2 k=wcell(q.x+10.,32.,0.);vec2 d=vec2(k.x,14.5-q.y);float an=atan(d.x,max(d.y,.01)),l=length(d),ra=smoothstep(.42,.78,nz(vec2(an*5.+k.y*3.,1.+uTime*.02))*.7+nz2(vec2(an*12.,4.-uTime*.02))*.3);c+=${C('#f6e3a8')}*ra*exp(-l*.12)*smoothstep(1.1,.3,abs(an))*(k.y<.5?.42:.28);}
 return mix(c,mistC(vec2(q.x,0.))*.92,smoothstep(.6,-.05,q.y));}`,
    surface: `
void moss(P p,inout S s,float m){vec2 q=tri2(p.w,p.gn);vec2 h=mossH(q);vec3 c=mix(${C('#232d14')},${C('#66702c')},sat(h.y*1.6-.35));s.alb=mix(s.alb,c,m);s.h=mix(s.h,h.x*.10,m);s.sheen=mix(s.sheen,.8,m);s.rough=mix(s.rough,.95,m);s.sss=mix(s.sss,.35,m);}
vec3 rockCol(float t,float n){vec3 a=mix(${C('#575249')},${C('#8f8778')},n);return mix(a,mix(${C('#6d5a45')},${C('#4c5358')},step(.5,t)),.35*abs(t-.5)*2.);}
void surface0(P p,inout S s){vec3 w=p.w;float n=nz3(w*1.3,p.gn),g=gr3(w*6.,p.gn);
 if(p.m==M_WALL||p.m==M_ROCK&&abs(p.gn.y)<2.&&false){vec2 q=faceUV(p.l);vec3 c=cobble(q*2.6);s.alb=rockCol(c.y,n)*mix(1.3,2.3,hash11(c.y*91.));s.alb*=vec3(1.30,1.20,.98)*mix(.26,1.,smoothstep(.015,.17,c.x))*(.9+.2*g);s.h=c.z*.17;s.rough=.72;moss(p,s,max(upMoss(w,p.gn,-.04),smoothstep(.68,.82,nz(q*1.1+3.)+.3*smoothstep(.9,.0,w.y))*.7));}
 else if(p.m==M_TRIM||p.m==M_PATH){s.alb=rockCol(p.tint,n)*vec3(1.95,1.8,1.5)*(.75+.5*g);s.h=fb(p.l.xy*2.+p.l.z*2.)*.05;s.rough=.75;moss(p,s,upMoss(w,p.gn,p.m==M_PATH?-.2:-.16));}
 else if(p.m==M_ROCK){vec2 q=tri2(w,p.gn);float f=fb(q*1.3);if(abs(p.l.y)<20.&&p.tint==.5&&false)f=0.;s.alb=rockCol(p.tint,sat(f*1.5-.25))*1.16*(.72+.56*g)*(p.tint<.03?.5:1.);s.alb=mix(s.alb,s.alb*vec3(.5,.52,.5),smoothstep(.55,.0,w.y-uWater));s.rough=mix(.75,.22,smoothstep(.5,.0,w.y-uWater));s.h=f*.10;moss(p,s,upMoss(w,p.gn,-.14)*smoothstep(.05,.7,w.y-uWater));}
 else if(p.m==M_A){float fib=grain(vec2(p.l.x*3.,p.l.y*.3)),f2=nz(vec2(p.l.x*3.2,p.l.y*.55));s.alb=mix(${C('#c2a981')},${C('#f4e6c9')},sat(fib*.5+f2*.7));float peel=smoothstep(.66,.70,nz(vec2(p.l.x*.9,p.l.y*.55)+p.w.xz*.08+2.)+.10*(fib-.5)+.05*smoothstep(3.,0.,p.l.y));s.alb=mix(s.alb,mix(${C('#5d3f28')},${C('#8f6a47')},fib),peel*.85);s.h=f2*.07-peel*.04;s.sss=.5;s.rough=.7;moss(p,s,smoothstep(.62,.8,nz(p.l.xy*1.6)+.6*smoothstep(1.,.0,p.l.y)));}
 else if(p.m==M_B){float v=p.l.y;vec2 dr=normalize(p.l.xz+1e-4);float st=nz(dr*3.+v*2.)*.3+nz2(p.l.xz*5.)*.7,bl=nz3(w*.9+5.,p.gn);s.alb=mix(${C('#8d1a1b')},${C('#ae2a26')},sat(st*.7+.12));s.alb=mix(s.alb,${C('#c8503a')},smoothstep(.55,.05,v)*(.25+.4*bl));s.alb=mix(s.alb,${C('#6a0c12')},smoothstep(.45,.86,v+(st-.5)*.12)*.85);s.alb=mix(s.alb,${C('#741410')},smoothstep(.6,.3,bl)*.4);if(p.tint>.9)s.alb=mix(${C('#d8402a')},${C('#a81c18')},smoothstep(.2,1.,v));s.h=st*.04+g*.005;s.rough=.5;s.coat=.28;s.sss=.3;s.spec=vec3(.05);}
 else if(p.m==M_C){s.alb=mix(${C('#cdb489')},${C('#f7ecd2')},sat(n*.9+p.tint*.4));if(p.tint<.45)s.alb*=.70;if(p.l.z>1.5){float fib=nz(vec2(p.l.x*5.,p.l.y*1.));s.alb=mix(${C('#c7a878')},${C('#f6e8c6')},sat(fib*.8+.35-p.aux));s.h=fib*.05;}s.sss=.6;s.rough=.7;}
 // gills after glsl-studies materials/20: full lamellae with half-length ones between them
 else if(p.m==M_D){float a=p.l.x*84.,f=abs(fract(a)-.5)*2.,f2=abs(fract(a+.5)-.5)*2.;float l=max(smoothstep(.35,.95,f),smoothstep(.5,1.,f2)*smoothstep(.6,.35,p.l.y));l=mix(l,.55,smoothstep(.25,.7,fwidth(a)));s.alb=mix(${C('#b08a58')},${C('#fbeac6')},l);s.sss=.7;s.emi=${C('#ffcf90')}*(.03+.15*l);s.h=0.;}
 else if(p.m==M_E){float r=1.-abs(nz(vec2(p.l.x*1.6,p.l.y*.32))*2.-1.),f=grain(vec2(p.l.x*3.,p.l.y*.8));s.alb=mix(${C('#2c1f14')},${C('#7a5a3c')},sat(r*.8+f*.5-.35));s.h=r*.32+f*.05;moss(p,s,smoothstep(.55,.72,nz3(w*.7,p.gn)+.35*smoothstep(3.,.2,p.l.y)-.05+.12*p.gn.y));}
 else if(p.m==M_ROOF){float t=hash11(floor(p.tint*911.)+p.l.z*13.),f=grain(vec2(p.l.x*2.6+t*9.,p.l.y*.6)),f2=nz(vec2(p.l.x*3.+t*20.,p.l.y*.8));s.alb=mix(${C('#3a2a1c')},${C('#a07a50')},sat(f*.55+f2*.35+t*.45-.25));s.alb=mix(s.alb,${C('#7d7768')},step(.7,t)*.45);if(p.aux<.5)s.alb*=mix(.40,1.,smoothstep(1.,.86,abs(p.l.x))*smoothstep(.0,.10,p.l.y));else s.alb*=.5;s.h=(f*.02+f2*.02);s.rough=.8;moss(p,s,smoothstep(.50,.66,nz3(w*.8,p.gn)*.75+.28*n+.14*p.l.y*step(p.aux,.5)));}
 else if(p.m==M_WOOD){float f=nz2(vec2(p.l.x*.55+p.tint*9.,p.l.z*8.)),f2=nz(vec2(p.l.x*.5,p.l.z*4.+p.tint*30.));s.alb=mix(${C('#4a3022')},${C('#a87a58')},sat(f*.45+p.tint*.5+f2*.4-.22));s.h=(f*.008+f2*.012);s.rough=.6;}
 else if(p.m==M_F){float f=grain(vec2(p.l.x*8.,p.l.y*2.));s.alb=mix(${C('#3d2415')},${C('#94643d')},sat(f*.7+p.tint*.4));s.h=f*.02;s.rough=.7;}
 else if(p.m==M_TRUNK){s.alb=${C('#3b4a1c')};}
 else if(p.m==M_METAL){s.alb=${C('#2a2420')};s.rough=.45;s.metal=.4;}
 else if(p.m==M_GLOW){if(p.tint>.85){float v=.75+.25*sin(uTime*7.+w.x*3.)*nz(vec2(uTime*2.,w.x));s.alb=${C('#ffb14a')};s.emi=mix(${C('#ff6a0c')},${C('#ffc268')},smoothstep(.24,.0,abs(p.l.y-.22)))*1.9*v;}else if(p.tint>.3&&p.tint<.4){s.alb=${C('#3a1c0a')};s.emi=${C('#ff8a24')}*.55;}else s.alb=${C('#e8c04a')};}
 else if(p.m==M_GROUND||p.m==M_H||p.m==M_G){s.alb=vec3(.1);moss(p,s,1.);float wet=smoothstep(-.15,-.7,w.y)*step(-1.,w.y);s.alb*=1.-.45*wet;if(p.m==M_GROUND)s.alb*=1.35;if(p.m==M_G)s.alb*=vec3(.36,.40,.34);else if(p.m==M_H)s.alb*=mix(.85,1.3,p.tint);else s.alb=mix(s.alb,mix(${C('#3a2b1a')},${C('#6b5a35')},n),smoothstep(.62,.72,nz(w.xz*1.1+4.))*.45);}
 else if(p.m==M_LEAF||p.m==M_FIBER){float rib=smoothstep(.10,.0,abs(p.l.x));float vn=p.l.z==5.?smoothstep(.8,1.,abs(fract(p.l.y*7.-abs(p.l.x)*3.)-.5)*2.)*.3:0.;s.alb=mix(${C('#223c1a')},${C('#87a13f')},sat(p.tint*.75+p.l.y*.2));s.alb=mix(s.alb,${C('#a9c357')},max(rib*.3,vn*.5));s.alb*=1.-.6*p.aux;if(p.m==M_FIBER)s.alb*=vec3(.5,.55,.5);s.sss=.95;s.rough=p.l.z==5.?.32:.5;s.spec=vec3(.05);}
 else if(p.m==M_FLOWER){s.alb=p.tint<.5?${C('#8a5cc4')}:${C('#e9e4ff')};s.sss=.6;}
 else if(p.m==M_GLASS){s.alb=${C('#0d0b08')};}
 else if(p.m==M_WATER){
  vec2 sh=shore(w.xz);float e=.07;float h0=wH(w.xz,sh.y),hx=wH(w.xz+vec2(e,0),shore(w.xz+vec2(e,0)).y),hz=wH(w.xz+vec2(0,e),shore(w.xz+vec2(0,e)).y);
  s.n=normalize(vec3((h0-hx)/e,1.,(h0-hz)/e));s.rough=.06;s.spec=vec3(.02);s.alb=vec3(0);}
}
void surface(P p,inout S s){surface0(p,s);if(p.aux<0.)s.emi+=s.alb*${C('#ff9a3c')}*-p.aux*2.3;
 vec3 dl=abs(dFdx(p.l))+abs(dFdy(p.l));if(p.m==M_WALL&&p.w.y<2.9&&p.w.y>-.2&&dl.z>.12*max(dl.x,dl.y))s.emi+=s.alb*${C('#ffd08a')}*.34;}`,
    shade: `vec3 shade(P p,inout S s){
 if(p.m==M_WATER){vec2 sh=shore(p.w.xz);vec2 d=s.n.xz;vec2 w=p.w.xz+d*.9;
  // clear, deep pool: navy over the deep, blue-green light where it shallows, round stones on the bed
  vec2 q0=camQ(p.w.xz);float lit=mix(.42,1.,p.sh),lf=nz(w*.13+7.)*.75+.25*nz(w*.31+3.),tp=smoothstep(.40,.74,lf),pm=max(smoothstep(2.9,.5,sh.y)*smoothstep(.30,.56,nz(w*.26+11.)),smoothstep(.44,.60,lf)*smoothstep(9.,4.,sh.y));
  vec3 c=mix(${C('#0b151a')},${C('#16303a')},smoothstep(.34,.76,nz(w*.17+2.)*.8+.2*nz(w*.5)));c=mix(c,${C('#2b6058')},tp*.60);
  float rp=nz(q0*vec2(.42,1.15)+d*1.5+uTime*vec2(.03,.07))*.7+nz2(q0*vec2(.9,2.6)-uTime*vec2(.04,.08))*.3;c=mix(c,${C('#46616f')},smoothstep(.50,.80,rp)*(.08+.24*smoothstep(.36,.70,nz(p.w.xz*.17+20.))));
  for(int k=0;k<2;k++){float ks=k==0?1.15:2.3;vec4 v=voro(w*ks+float(k)*5.);float r1=hash12(v.zw+3.),rr=mix(.24,.44,hash12(v.zw+6.)),dm=smoothstep(rr,rr*.2,v.x);vec3 pc=mix(${C('#33372e')},${C('#87826a')},hash12(v.zw+9.))*(.55+1.15*dm)*vec3(.80,.95,.85);float ps=step(k==0?.52:.40,r1)*smoothstep(.0,.05,v.y)*pm;c*=1.-.35*ps*smoothstep(rr*1.4,rr,v.x);c=mix(c,pc,ps*smoothstep(rr,rr*.78,v.x)*(k==0?.72:.30));}
  float ca=pow(1.-abs(nz(w*.8+uTime*.08)*2.-1.),6.)*pow(1.-abs(nz2(w*.7-uTime*.06)*2.-1.),2.);c+=${C('#a8dcc8')}*ca*(tp*.16+pm*.14);c*=lit;
  float nv=sat(dot(s.n,p.V)),f=.05+.95*pow(1.-nv,4.);vec3 m=mirror(d*vec2(.10,.17));float gz=smoothstep(.93,.995,normalize(uSun+p.V).y);m*=mix(1.,.55,gz);float lv=smoothstep(.54,.34,p.V.y),mg=pow(sat(dot(vec3(-p.V.x,p.V.y,-p.V.z),uSun)),6.),mk=smoothstep(.02+mg*.4,.10+mg*.7,distance(m,skyLow(normalize(vec3(-p.V.x,p.V.y,-p.V.z)))));c=mix(c,m,sat(f*mix(.6,1.5,lv)+mix(.02,.12,lv)));c=mix(c,c*.34+m*.22,mk*.72*smoothstep(5.,.5,sh.y));c+=mk*m*vec3(1.5,.8,.35)*mix(smoothstep(.12,.5,m.r-m.g*1.5)*smoothstep(.12,.24,m.g/max(m.r,1e-3))*.6,smoothstep(.10,.35,m.r-m.b*1.5)*smoothstep(.30,.5,m.g/max(m.r,1e-3))*.35,lv);
  // rings spreading from the rocks, in long clean arcs
  float q1=sh.y+(nz(p.w.xz*.35)-.5)*.35,rs=.5+.5*sin(q1*15.-uTime*1.8),sec=smoothstep(.44,.64,nz(p.w.xz*.15+3.))*smoothstep(.1,.4,sh.y)*smoothstep(2.7,.7,q1);c*=1.-.26*sec*(1.-rs);c+=${C('#9cc0c4')}*pow(rs,3.)*sec*.085*mix(.5,1.,p.sh);
  // soft sky light lying on the far water, and the low sun's glitter
  vec2 q=camQ(p.w.xz);float up=smoothstep(3.,-20.,q.y),col=exp(-pow((q.x+1.5+(nz(vec2(q.y*.14,4.))-.5)*5.)/5.5,2.));c+=${C('#8fbdd0')}*(smoothstep(.36,.78,nz(q*vec2(.34,1.25)+uTime*vec2(.04,.10))*.7+.3*nz2(q*vec2(.8,3.1)-uTime*vec2(.03,.08)))*(.03+.26*col)+.05*col)*up*mix(1.,.6,lv);
  c+=uSunCol*pow(sat(dot(s.n,normalize(uSun+p.V))),240.)*1.6*mix(1.,.07,gz)*p.sh;
  c+=${C('#bfe0dc')}*smoothstep(.09,.0,sh.x)*.10;
  float hz=toHz();vec2 sq=skyQ(gl_FragCoord.xy/uRes);float gx=gapL(vec2(sq.x,9.));
  c+=mix(${C('#7fa79a')},${C('#f0dfa6')},gx)*smoothstep(.50,.70,nz(q*vec2(.9,2.2)+uTime*vec2(.05,.10))*.6+nz2(q*vec2(1.9,4.4)-uTime*.07)*.4)*smoothstep(13.,1.,hz)*(.10+.40*gx)*lv;
  return mix(c,mistC(vec2(sq.x,0.))*.92,pow(smoothstep(mix(2.2,6.5,lv),0.,hz),1.5)*max(lv,smoothstep(1.05,.96,uView.y)));}
 s.n=offAxis(s.n,p.V);vec3 c=shadeBase(p,s);
 if(p.m==M_B)c+=${C('#ffc9b0')}*pow(sat(dot(s.n,normalize(uSun+p.V))),9.)*.20*p.sh;
 if(p.m==M_LEAF||p.m==M_H||p.m==M_GROUND)c+=s.alb*uSunCol*p.sh*.10;return c;}`,
    haze: `vec3 haze(vec3 c,P p){
 if(uPassKind!=0)return c;float lv=smoothstep(.54,.34,p.V.y),z=p.dist-uFocus,f=1.-exp(-max(z-9.,0.)*mix(.010,.050,lv));
 if(p.m==M_E||p.m==M_G||p.m==M_FIBER||p.m==M_ROCK){vec2 q=skyQ(gl_FragCoord.xy/uRes);f=max(f,step(0.,z)*smoothstep(8.,24.,p.w.y)*.75);if(f>.001){vec3 mi=mistC(max(q,vec2(-1e4,0.)));c=mix(c,mi*mix(.55,.95,smoothstep(-9.,2.,q.y)),f);}}
 return c;}`,
    finish: `vec3 finish(vec2 uv){vec3 c=sample_(uv);vec2 a=vec2((uv.x-.5)*uRes.x/uRes.y,uv.y-.5);float z=zAt(uv)-uFocus;
 vec2 e=a-vec2(-.42,.56);float th=atan(e.x,-e.y),l=length(e);float ray=smoothstep(.35,.8,nz(vec2(th*7.+uTime*.02,1.))*.8+nz2(vec2(th*17.-uTime*.03,3.))*.3);
 float g=smoothstep(.95,.0,l);c+=${S('#ffcf7a')}*mix(1.,.62,smoothstep(.8,1.05,uView.y))*(g*g*.36+ray*smoothstep(1.05,.15,l)*.07)*mix(.35,1.,smoothstep(-2.,10.,z));
 // fireflies
 for(int i=0;i<22;i++){vec3 r=hash32(vec2(i,3.));vec2 q=vec2((r.x-.5)*1.05,(r.y-.42)*.95)+.025*vec2(sin(uTime*(.3+r.z)+r.x*40.),cos(uTime*(.4+r.y)+r.z*30.));float d=length(a-q)*900.;float b=.4+.6*sin(uTime*(1.+r.z*2.)+r.x*50.);c+=${S('#ffe39a')}*(smoothstep(1.7,.3,d)+.12*smoothstep(9.,0.,d))*max(b,0.)*.9;}
 float v=dot(a,a);c*=1.-smoothstep(.12,.62,v)*mix(.34,.55,smoothstep(.75,1.,uView.y));c=contrast(satu(c,.88),1.12,.38);float lu=luma(c);c=mix(c,c*vec3(.93,1.0,1.08),smoothstep(.5,.1,lu)*.8);return c;}`,
  },
});
