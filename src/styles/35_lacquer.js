import { C } from '../render/common.glsl.js';
import { defineStyle, DEFAULT, room } from '../kit/parts.js';
import { sideFrame } from '../kit/annex.js';
import * as K from '../kit/lib.js';
import { carve } from '../core/mesher.js';
import { octa, prism } from './_gf_lib.js';
import * as Z from './_gf_china.js';
import { LIB35, SKY35 } from './_gf_lacglsl.js';
const { M, TAU, PI, clamp, mix, rng } = K, { box } = Z, T8 = Math.tan(PI / 8);
// materials: WALL and TRIM smooth red lacquer, WOOD columns and boards, ROOF ribbed tiles, PATH red paving, METAL gold leaf, A painted friezes, B lattice,
// C carved relief (aux: depth), D dark gaps, GROUND/ROCK/LEAF/E black lacquer ground, stone, plants and foam, GLASS dark openings

const oct = a => [a, a, 2 * a * T8], smooth_ = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Distance of a tower face from the axis: a strong straight batter up to the gold band. */
const PLAN = [1, 1, 1.16, 0], FL = 2.13, apo = c => { const k = c.R / 1.45, y = c.H - FL * k; return v => k * mix(1.54, 1.335, clamp(v / y, -.2, 1)); };
/** Pavilion on top of masonry: storey, painted frieze and hip-and-gable roof. */
function lodge(g, x, z, y0, y1, o = {}) { Z.storey(g, [x, z, 0], y0, y1, { cr: .06, pw: .75, fr: .2, ...o }); Z.xieshan(g, { e: [x + .27, z + .28, 0], y: y1 + .05, h: o.h ?? .62, gz: z - .12, tg: .5, lift: .16, tile: .135, orn: 'knob', k: .9, tip: .13 }); }
/** Double-eaved top on the towers' plan: a square with its front and back corners cut. */
function crown(g, y, k) {
  const r = (a, c) => [a * k, a * k, c * k, 0], h = v => y + v * k, tl = Math.max(.8, k), I = r(.84, .78); Z.pentRoof(g, { i: r(.94, .90), e: r(1.46, 1.35), y: h(.05), h: .27 * k, lift: .20 * k, tile: .148 * tl, r: .043 * k, tip: .13 * k });
  g.set(M.TRIM, .6); Z.chamPrism(g, r(.96, .92), h(.20), h(.44)); g.set(M.METAL, .5); Z.chamPrism(g, r(.985, .935), h(.265), h(.305), { bevel: .008 }); g.set(M.TRIM, .8); Z.chamPrism(g, r(.99, .94), h(.41), h(.46), { bevel: .012 });
  g.set(M.WOOD, .3); Z.chamPrism(g, I, h(.4), h(1.2)); const C = Z.corners8(r(.86, .80)); for (const j of Z.ends(Z.sides8(I))) Z.column(g, C[j][0], C[j][1], h(.43), h(1.04), .058 * k);
  Z.eachSide(g, I, (q, L, i) => { if (L < .05) return; q.set(M.A, i / 8, .3); box(q, L - .06, .34 * k, .05, [0, h(.71), .01], { r: .008, loc: [0, 0, i] }); q.set(M.TRIM, .7); for (const e of [-1, 1]) box(q, L, .045 * k, .08, [0, h(.71) + e * .19 * k, .01], { r: .008 }); q.set(M.A, i / 8); box(q, L + .06, .17 * k, .16, [0, h(1.07), .0], { r: .008, loc: [0, 0, i + 8] }); });
  Z.xieshan(g, { e: r(1.17, 1.14), y: h(1.22), h: .88 * k, gz: .84 * k, tg: .52, lift: .30 * k, tile: .135 * tl, r: .05 * k, k, tip: .14 * k });
}
/** Small eight-sided cap with a gourd finial. */
function cap(g, y, r, h, o = {}) { Z.pentRoof(g, { i: oct(.1 * r), e: oct(r), y, h, lift: r * .10, tile: o.tile ?? .12, r: .028 * Math.min(1.3, r / .5), tip: r * .16, beasts: 0, nv: 6, er: r * .4 }); Z.gourd(g, y + h - .03, o.f ?? r * .8); }
/** Softly beaten lacquer ground, dished up to the gold rim. */
const ground = (land, x, z, d = land.d(x, z)) => (K.fbm2(x * .9, z * .9, 2) - .5) * .09 * smooth_(-.1, -.9, d) - .02;
/** Lattice bars over an opening. */
function fret(g, w, h) { const t = .035; for (const x of [-.18, .18]) box(g, t, h, .04, [x * w, h / 2, 0], { r: .008 }); for (const y of [.32, .68]) box(g, w, t, .04, [0, y * h, 0], { r: .008 }); }
/** Gold rim: a poured lip with a wandering inner edge that hangs over the rock in soft drips. */
function lip(g, loop, runs, free) {
  const n = loop.length, key = p => p.x.toFixed(4) + p.z.toFixed(4), Q = new Set(runs.flatMap(r => r.slice(1, -1).map(key))), off = loop.map(p => Q.has(key(p)) || !!free?.(p.x, p.z));
  const F = (s, f, k) => Math.sin(s * f + k) * .5 + Math.sin(s * f * 2.37 + k * 2.1) * .3 + Math.sin(s * f * 4.9 + k * .7) * .2;
  g.set(M.METAL, .6); g.band(loop, 6, (s, j) => { const i = -.15 - .06 * F(s, 1.1, 1), o = .05 + .04 * F(s, 1.7, 4), dr = -.11 - .07 * F(s, 1.5, 2), P = [[i, .0], [i + .03, .04], [(i + o) / 2, .058], [o, .035], [o + .035, -.02], [o + .03, dr], [o - .05, dr - .02]][j]; return off[Math.round(s / loop.len * n) % n] ? [Math.min(P[0], -.02) * .5, -.12 - j * .004] : P; });
}
/** Tall black slabs leaning on the bank, each with its own thickness, tilt and chipped head. */
function slabs(g, loop, o) {
  const R = rng(o.seed), n = loop.length, tot = loop.len, step = tot / n; let s = 0;
  while (s < tot - .2) {
    let w = Math.min(R.range(.38, 1.0), tot - s); if (tot - s - w < .3) w = tot - s; const p = loop[Math.floor((s + w / 2) / step) % n], top = o.y0 - (R() < .3 ? R.range(.1, .5) : R.range(0, .06)), H = top - o.y1, a = o.lean * R.range(.75, 1.3), hw = w * .5 * R.range(1.0, 1.12), dz = o.out + R.range(.02, .20), yaw = R.range(-.30, .30); s += w; g.set(M.ROCK, R());
    const e = R.range(.05, .22), pl = [[0, Math.sin(a), Math.cos(a), dz], [0, -1, 0, H], [0, 0, -1, .55], [1, -.02 - R() * .10, R.range(-.1, .2), hw], [-1, -.02 - R() * .10, R.range(-.1, .2), hw], [R.range(-.2, .2), 1, R.range(.1, .5), -.02], [0, 1, 0, .0]]; if (R() < .75) pl.push([R() < .5 ? 1 : -1, Math.sin(a) * .7, R.range(.7, 1.2), (hw - e) * .75 + dz * .72]); if (R() < .8) pl.push([R.range(-.5, .5), .9, R.range(.7, 1.1), dz * .72 - R.range(.06, .26)]);
    g.with(K.shoreFrame(p, 0, top), q => q.with({ r: [0, yaw, 0] }, z => z.gem(pl, { bevel: .045, round: .7, jit: 0, loc: [s, top, 0], size: 8 })));
  }
}
/** Bank at the bridge head: black hewn blocks under separate gold-topped cap stones. */
function quay(g, r) {
  const n = r.length, R = rng(31), P = s => { const k = clamp(s / r.len * (n - 1), 0, n - 1.001), i = Math.floor(k), t = k - i, a = r[i], b = r[Math.min(i + 1, n - 1)]; return { x: mix(a.x, b.x, t), z: mix(a.z, b.z, t), nx: mix(a.nx, b.nx, t), nz: mix(a.nz, b.nz, t) }; };
  let y = -.12; for (let j = 0; j < 7 && y > -2.4; j++) { const h0 = R.range(.20, .44); for (let s = -R.range(0, .6); s < r.len - .1;) { const w = Math.min(R.range(.55, 1.9), r.len - s), a = Math.max(s, 0), l = s + w - a; if (l > .14) { const h = h0 * R.range(.8, 1.12); g.set(M.ROCK, R() * .6); g.with(K.shoreFrame(P(a + l / 2), .0 + j * .09 + R.range(0, .16), y - h0 / 2), q => q.with({ r: [R.range(.05, .30), R.range(-.12, .12), R.range(-.09, .09)] }, z => z.box(l - .02, h, .66, { r: .04, div: [0, 0, 0], loc: [s, j, 0] }))); } s += w; } y -= h0 * .94; }
  for (let s = .06; s < r.len - .2;) { const w = Math.min(R.range(.46, .82), r.len - s), gp = R.range(.13, .20); g.set(M.ROCK, .2); g.with(K.shoreFrame(P(s + w / 2), .12, .0), q => q.with({ r: [0, R.range(-.06, .06), R.range(-.03, .03)] }, u => { u.box(w - gp, .22, .36, { r: .035, div: [0, 0, 0], loc: [s, 9, 0] }); u.set(M.METAL, .6); u.with({ p: [0, .092, 0] }, z => z.box(w - gp + .012, .07, .37, { r: .030, div: [1, 0, 0], loc: [s, 9, 0], jit: .008 })); })); s += w; }
}

export default defineStyle({
  id: 'lacquer', n: 35, name: 'Red lacquer', blurb: 'Carved red lacquer gate towers with gold ridges on a black lacquer sea of comb-cut waves.', accent: '#58e0c8', chrome: { bg: '#1a1210', ink: '#e8d3ae', hi: '#d64a30' },
  horizon: 17.208, shoreline: 1.11,
  sun: { az: -107, el: 41, color: '#ffffff', int: 1, soft: .0011 }, amb: { sky: '#ffffff', gnd: '#ffffff', k: 1 }, exposure: 1, tone: 'none',
  post: { ao: { r: .75, k: 1.0, tint: '#120402' }, bloom: .10, bloomTh: .85 },
  land: { rough: .02, dome: .03, wob: .14, wf: .34, water: -2.3, tm: 2.85, reach: 0, back: 0, wm: 2.1, islet: [2.75, 2.5] },
  metrics: { towerR: 1.45, towerH: 5.25, roofH: 2.3, wallH: 3.5, wallT: 1.25, gateW: 2.7, gateH: 3.62, gateT: 2.2, gatePad: .5, bridgeW: 1.62, towerTop: 2.5, parapet: .5, gate: { w: 1.56, h: 2.16, shape: 'round' }, win: { w: .74, h: .74, shape: 'octagon' }, slit: { w: .24, h: .46, shape: 'round' }, door: { w: 1.0, h: 1.72, shape: 'rect' } },
  kit: {
    prof: () => 1, drumH: 0, eave: 1, corbels: null, parapet: null, drum: null, finial: null, flag: null, niche: null, stringcourse: false, pilasters: false, roofSink: .16,
    // ---- tower
    towerBody(g, c) {
      const { R, H } = c, k = R / 1.45, y = H - FL * k, ap = apo(c), at = Z.shell(g, c, PLAN, ap, { top: y - .02, th: .5 }); g.set(M.D, .2, .8); Z.chamPrism(g, PLAN.map(x => x * (ap(y) - .5)), -.3, y - .05);
      for (const q of c.ops) { const z = c.plan.size(q); g.with(at(q, -.02), w => { w.set(M.TRIM, .7); K.arch(w, { ...z, tw: .055, td: .06, len: .4, seed: 1 }); }); g.with(at(q, -.3), w => { w.set(M.GLASS, .4); K.pane(w, { shape: z.shape, w: z.w * 1.3, h: z.h * 1.1 }); }); }
    },
    towerTop(g, c) {
      const { R, H } = c, k = R / 1.45, y = H - FL * k, a = apo(c)(y - .2 * k), h = v => y + v * k, rg = e => [a + e * k, a + e * k, (a + e * k * .4) * 1.16, 0], ring = (e, v0, v1, m, t, b = .012) => { g.set(m, t); Z.chamPrism(g, rg(e), h(v0), h(v1), { bevel: b }); };
      ring(.035, -.36, -.315, M.TRIM, .9); ring(.012, -.32, -.26, M.D, .4); ring(.042, -.27, -.15, M.METAL, .6); ring(.02, -.16, -.06, M.TRIM, .6); ring(.045, -.08, .04, M.TRIM, .7); ring(-.04, .0, .07, M.PATH, .2);
      Z.parapet(g, rg(-.03), h(.02), h(.66), { t: .12 * k }); Z.storey(g, [1.0 * k, 1.0 * k, .96 * k, 0], h(.05), H + .02, { cr: .085 * k, fr: .26 * k, pw: .66 * k }); crown(g, H, k);
    },
    roundWall(g, c) { room({ wallMat: M.WALL })(g, c); g.set(M.METAL, .6); for (const v of [.3, c.H - .32]) g.lathe(K.fillet([[c.R - .02, v - .05], [c.R + (v < 1 ? .09 : .04), v - .04], [c.R + (v < 1 ? .09 : .04), v + .04], [c.R - .02, v + .05]], .012, 2), { seg: 48, crease: 40 }); },
    roof(g, c) { cap(g, c.H + .02, c.R, c.m.roofH * c.kk * .62); },
    // ---- wall
    battlement(g, c, a, b, s) {
      const { h, t } = c, L = b - a, x = (a + b) / 2, z = s * (t / 2 - .035), d = [Math.ceil(L), 0, 0]; g.set(M.WALL, .6); box(g, L, .34, .22, [x, h - .14, z], { div: d }); g.set(M.METAL, .6); box(g, L, .05, .05, [x, h - .15, s * (t / 2 + .075)], { r: .012, div: d }); g.set(M.TRIM, .8); box(g, L, .03, .03, [x, h - .24, s * (t / 2 + .075)], { r: .008 });
      g.with({ p: [x, h + .02, z], r: [0, s < 0 ? PI : 0, 0] }, q => Z.merlons(q, L, { t: .2 })); if (s > 0) { g.set(M.PATH, .4); box(g, L + .1, .1, t - .1, [x, h - .06, 0], { r: .004, div: d }); }
    },
    wallDeco(g, c) {
      const { h, t, L } = c, cuts = c.ops.filter(o => o.kind === 'gate').map(o => { const w = c.m.gateW + c.plan.size(o).w - c.m.gate.w; return [o.u - w / 2, o.u + w / 2]; }); let R = [[c.r0 * .72, L - c.r1 * .72]]; for (const [a, b] of cuts) R = R.flatMap(([p, q]) => [[p, a], [b, q]]).filter(([p, q]) => q - p > .2);
      for (const s of [1, -1]) for (const [a, b] of R) {
        const x = (a + b) / 2, w = b - a, y0 = .26, y1 = h - .42, fr = s * (t / 2 + .035); g.set(M.TRIM, .55); box(g, w, .22, .11, [x, h - .36, fr], { r: .008 }); g.set(M.WALL, .5); box(g, w, .82, .11, [x, y0 - .43, fr], { r: .01, div: [Math.ceil(w), 1, 0] });
        const l = Math.max(.12, a < c.r0 ? c.r0 * 1.02 - a + .12 : .12), r = b > L - c.r1 ? b - (L - c.r1 * 1.02) + .12 : .12, W = w - l - r; if (W < .5 || y1 - y0 < .5) continue; g.set(M.TRIM, .5); box(g, l, y1 - y0, .11, [a + l / 2, (y0 + y1) / 2, fr], { r: .008 }); box(g, r, y1 - y0, .11, [b - r / 2, (y0 + y1) / 2, fr], { r: .008 });
        const xc = a + l + W / 2, sx = s > 0 ? 1 : -1; g.with({ p: [xc, y0, s * t / 2 + s * .002], r: [0, s > 0 ? 0 : PI, 0] }, q => Z.panel(q, W, y1 - y0, .125, { seed: c.seed * 3 + Math.round(a) + (s > 0 ? 0 : 40), holes: c.ops.filter(o => o.kind !== 'gate').map(o => { const z = c.plan.size(o); return [(o.u - xc) * sx, o.v - y0 - .11, z.w + .22, z.h + .22]; }) }));
      }
    },
    winTrim(g, c) { const z = c.m.win; g.set(M.TRIM, .75); K.arch(g, { ...z, tw: .12, td: .17, len: .6, seed: 6 }); g.set(M.METAL, .6); g.with({ p: [0, 0, .075] }, q => K.arch(q, { ...z, tw: .035, td: .05, len: .6, seed: 6 })); }, winSplay: 0,
    winFill(g, c) { const z = c.m.win, d = (c.t || .34) / 2; for (const s of [1, -1]) g.with({ p: [0, 0, s * Math.max(d - .16, 0)], r: [0, s < 0 ? PI : 0, 0] }, q => { q.set(M.GLASS, .2); q.with({ p: [0, 0, -.12] }, w => K.pane(w, { ...z, w: z.w * 1.1, h: z.h * 1.06 })); q.set(M.TRIM, .5); fret(q, z.w, z.h); }); },
    hallWinTrim(g, c) { const z = c.m.win; g.set(M.TRIM, .75); K.arch(g, { ...z, tw: .09, td: .12, len: .6, seed: 6 }); }, hallWinFill(g, c) { const z = c.m.win; g.set(M.GLASS, .2); K.pane(g, { ...z, w: z.w * 1.1, h: z.h * 1.06 }); g.set(M.TRIM, .5); g.with({ p: [0, 0, .12] }, q => fret(q, z.w, z.h)); },
    gatehouse(g, c, o) {
      const { m } = c, w = m.gateW, T = m.gateT, H = m.gateH, z = m.gate, y1 = H - .2, bt = v => 1 + .15 * clamp((y1 - v) / y1, -.3, 1.3), bu = v => 1 + .035 * clamp((y1 - v) / y1, -.3, 1.3), hw = w / 2, ht = T / 2; g.set(M.WALL, .5);
      carve(g, { aux: (u, v, q, d) => (1 - Math.abs(2 * d - 1)) * (Math.abs(u - o.u) < z.w / 2 + .03 ? 1 : 0), u0: o.u - hw, u1: o.u + hw, v0: -.5, v1: y1, w0: -ht, w1: ht, step: .8, vstep: .8, fine: .05, round: .02, openings: [{ u: o.u, v: -.6, w: z.w, h: z.h + .6, shape: z.shape, round: .012 }], map: (u, v, q) => [o.u + (u - o.u) * (Math.abs(u - o.u) > z.w * .55 ? bu(v) : 1), v, q * bt(v)], loc: (u, v, q) => [u, v, q] });
      g.set(M.PATH, .5); box(g, z.w - .01, .1, T + .5, [o.u, -.02, 0], { r: .006, loc: [0, 0, 0] });
      for (const s of [1, -1]) g.with({ p: [o.u, 0, 0], r: [0, s < 0 ? PI : 0, 0] }, q => q.with({ p: [0, 0, ht * bt(0)], r: [-Math.atan(ht * .15 / y1), 0, 0] }, f => {
        f.set(M.TRIM, .7); K.arch(f, { ...z, tw: .13, td: .07, len: .2, gap: 0, jit: 0, jz: 0, seed: 4 }); f.set(M.TRIM, .9); K.arch(f, { ...z, w: z.w + .17, h: z.h + .085, tw: .04, td: .10, len: .2, gap: 0, jit: 0, jz: 0, seed: 4 });
        const py = z.h + .40, ph = Math.min(.36, y1 - z.h - .36); if (ph > .14) { f.set(M.METAL, .4); box(f, .98, ph + .06, .04, [0, py, .0], { r: .010 }); f.set(M.A, .5, .9); box(f, .90, ph - .02, .05, [0, py, .006], { r: .006, loc: [0, 0, 30] }); }
      }));
      // gold band, crenellated edge and a paved floor
      g.set(M.METAL, .6); box(g, w + .06, .085, T + .06, [o.u, y1 + .03, 0], { r: .014 }); g.set(M.TRIM, .8); box(g, w + .05, .035, T + .05, [o.u, y1 - .05, 0], { r: .01 });
      for (const [L, r, d] of [[w, 0, ht], [w, PI, ht], [T, PI / 2, hw], [T, -PI / 2, hw]]) g.with({ p: [o.u, 0, 0], r: [0, r, 0] }, q => { q.set(M.WALL, .6); box(q, L, H - y1 + .05, .2, [0, (H + y1) / 2 + .045, d - .1], {}); q.with({ p: [0, H + .06, d - .1] }, z => { if (r === 0 || r === PI) return Z.merlons(z, L, { t: .2, h: .34 }); z.set(M.WALL, .6); box(z, L - .2, .2, .2, [0, .09, 0], {}); z.set(M.TRIM, .8); box(z, L - .2, .04, .22, [0, .2, 0], {}); }); });
      g.set(M.PATH, .3); box(g, w - .2, .1, T - .2, [o.u, H - .02, 0], { r: .004 }); g.with({ p: [o.u, 0, 0], r: [0, PI / 2, 0] }, q => lodge(q, Math.min(.66, ht - .36), Math.min(1.14, hw - .22), H, H + 1.12, { window: [2, 1], plain: true, h: .60 }));
    },
    gateTrim: null, gateFill: null,
    // ---- bridge: three arches with raised rims, jointed piers and carved spandrels
    arches: 3, spans(g, c) {
      const { L, w, y1 } = c, n = Math.max(1, c.na), pw = .33, A = [], hw = w / 2 - .06, at = i => mix(L * .28, L * .61, n > 2 ? (i - 1) / (n - 2) : .5); c.piers = []; if (n === 1) A.push([.35, L - .5]); else for (let i = 0; i < n; i++) { A.push([i ? at(i) + pw : -.42, i < n - 1 ? at(i + 1) - pw : L * .905]); if (i) c.piers.push(at(i)); }
      const arcs = A.map(([a, b], i) => { const r = (b - a) / 2, top = i === n - 1 && n > 1 ? -.56 : -.48, sy = Math.max(top - r, -2.0); return { z: (a + b) / 2, r, top, sy }; }), pt = (q, t) => [q.z + Math.cos(t) * q.r, q.sy + Math.sin(t) * (q.top - q.sy)], P = [[-.6, -.2], [-.6, y1]];
      for (const q of arcs) { P.push([q.z - q.r, y1]); for (let i = 0; i <= 18; i++) P.push(pt(q, PI - i / 18 * PI)); P.push([q.z + q.r, y1]); } P.push([L + .4, y1], [L + .4, -.2]); g.set(M.WALL, .5); g.with({ r: [0, -PI / 2, 0] }, q => q.extrude([...P].reverse(), hw * 2, { bevel: .015, bs: 1, crease: 30 }));
      for (const q of arcs) { const D = [[q.z + q.r, y1 - .1]]; for (let i = 0; i <= 14; i++) D.push(pt(q, i / 14 * PI)); D.push([q.z - q.r, y1 - .1]); g.set(M.D, .1, .9); g.with({ r: [0, -PI / 2, 0] }, u => u.extrude(D, hw * 2 - .44, { bevel: 0, crease: 30 })); }
      const inArch = (z, y, e = 0) => arcs.some(q => { const a = Math.abs(z - q.z); return a < q.r + e && (y < q.sy || ((z - q.z) / (q.r + e)) ** 2 + ((y - q.sy) / (q.top - q.sy + e)) ** 2 < 1); });
      for (const s of [1, -1]) g.with({ p: [s * hw, 0, 0], r: [0, s * PI / 2, 0] }, q => { // local x runs along the bridge
        const X = z => -s * z; for (const a of arcs) for (const [e, d, t] of [[.045, .055, .8], [.125, .035, .6]]) {
          q.set(M.TRIM, t); const N = 22, O = { ...a, r: a.r + e, top: a.top + e }; for (let i = 0; i < N; i++) { let p = pt(O, i / N * PI), r = pt(O, (i + 1) / N * PI); const x = (X(p[0]) + X(r[0])) / 2, y = (p[1] + r[1]) / 2, l = Math.hypot(p[0] - r[0], p[1] - r[1]); q.with({ p: [x, y, d / 2 - .01], r: [0, 0, Math.atan2(r[1] - p[1], X(r[0]) - X(p[0]))] }, z => z.box(l + .012, .07, d + .03, { r: .008, div: [0, 0, 0] })); }
          for (const k of [-1, 1]) box(q, .07, a.sy - y1, d + .03, [X(a.z + k * (a.r + e)), (a.sy + y1) / 2, d / 2 - .01], { r: .008 });
        }
        const y0 = -1.75, z0 = -.1, z1 = L * .9, zm = (z0 + z1) / 2; q.with({ p: [X(zm), y0, 0] }, z => Z.carved(z, z1 - z0, -.40 - y0, .06, { seed: 11 + c.seed, st: .032, dens: 1.2, cut: (x, y) => { const zz = zm - s * x; return inArch(zz, y + y0, .11) || c.piers.some(p => Math.abs(zz - p) < pw * .72); } }));
        for (const p of c.piers) { const top = -.42, h = .26, m = Math.ceil((top - y1) / h); q.set(M.TRIM, .5); for (let j = 0; j < m; j++) box(q, pw * 1.36, h - .022, .06, [X(p), top - (j + .5) * h, .012], { r: .008, loc: [p, j, 0] }); }
      });
      g.set(M.TRIM, .7); box(g, w + .06, .12, L + .7, [0, -.27, L / 2 - .1], { r: .014, div: [0, 0, 8] }); g.set(M.TRIM, .9); box(g, w - .02, .05, L + .7, [0, -.38, L / 2 - .1], { r: .012 }); for (const p of c.piers) { g.set(M.WALL, .5); box(g, hw * 2 + .04, .3, pw * 2.2, [0, y1 + .5, p], {}); }
    },
    deck(g, c) { const { L, w } = c; g.set(M.PATH, .55); g.with({ p: [0, -.13, L / 2 - .2] }, q => q.box(w - .02, .22, L + 1.4, { r: .008, div: [0, 0, 6], loc: [0, 0, L / 2] })); },
    rails(g, c) {
      const { L, w } = c, z0 = .12, z1 = L - .02, n = Math.max(2, Math.round((z1 - z0) / 1.12)), st = (z1 - z0) / n; for (const s of [1, -1]) {
        const x = s * (w / 2 - .06); for (let i = 0; i <= n; i++) { const z = z0 + i * st, e = i === n, a = e ? .19 : .13, h = e ? .66 : .56; g.set(M.TRIM, .7); box(g, a, h + .1, a, [x, h / 2 - .05, z], { r: .014 }); g.set(M.TRIM, .9); box(g, a + .03, .035, a + .03, [x, h - .02, z], { r: .01 }); g.set(s < 0 && (i % 2 === 0 || e) ? M.METAL : M.TRIM, .8); g.with({ p: [x, h + .06, z] }, q => q.ball(e ? .095 : .068, { seg: 10, s: [1, .95, 1] })); }
        for (let i = 0; i < n; i++) { const zc = z0 + (i + .5) * st, l = st - .1; g.set(s < 0 && i >= n - 2 ? M.METAL : M.TRIM, .8); box(g, .07, .06, l, [x, .42, zc], { r: .018 }); g.set(M.TRIM, .6); box(g, .05, .24, l, [x, .13, zc], { r: .012 }); g.set(M.WALL, .7); box(g, .07, .30, .075, [x, .27, zc], { r: .012 }); }
        g.set(M.TRIM, .8); box(g, .16, .05, L, [x, -.0, L / 2], { r: .012 }); }
    },
    landing(g, c) {
      const { L, w } = c; g.set(M.PATH, .7); for (const [z, a, x] of [[.30, .50, 0], [.74, .36, .06]]) box(g, w - .02 - z * .15, .1, a, [x, -.01 - z * .05, L + z], { r: .010, loc: [0, 0, L + z] });
      const Q = [[0, -.5], [.22, -.45], [.3, -.25], [.2, -.1], [.32, .02], [.55, -.05], [.75, .1], [.72, .32], [.5, .42], [.3, .34], [.16, .42], [.12, .65], [-.1, .72], [-.24, .55], [-.18, .3], [-.34, .2], [-.56, .28], [-.72, .1], [-.62, -.12], [-.38, -.16], [-.2, -.06], [-.12, -.25], [-.2, -.42]], blob = (x, z, k, r) => { g.set(M.TRIM, .8); g.with({ p: [x, .02, z], r: [-PI / 2, 0, r] }, q => q.extrude(Q.map(([a, b]) => [a * k, b * k]), .1, { bevel: .035, bs: 3, crease: 80 })); };
      blob(.30, L + 1.35, .55, .3); blob(-.18, L + 1.55, .42, 2.4);
    },
    // ---- island
    island(g, c) { const { k, land } = c, y1 = land.water - .7; K.turf(g, land, { mat: M.GROUND, y: (x, z, d) => ground(land, x, z, d), lip: false, step: .2 }); K.skirt(g, land, y1, { flare: .1 }); for (const loop of land.rim(0, .16)) { lip(g, loop, K.quayRuns(c, loop, { end: .35 }), (x, z) => c.onPath(x, z, .0)); k.cliff(g, c, loop, y1); } },
    terrace(g, c, y1) { const { land } = c; K.turf(g, land, { mat: M.GROUND, y: (x, z, d) => ground(land, x, z, d), lip: false, step: .24 }); K.skirt(g, land, y1); for (const loop of land.rim(0, .2)) { lip(g, loop, []); slabs(g, loop, { y0: -.12, y1, lean: .10, out: .02, seed: 9 }); } },
    cliff(g, c, loop, y1) {
      const { land } = c, wy = land.water; slabs(g, loop, { y0: -.14, y1, lean: .34, out: .04, seed: 5 });
      g.set(M.ROCK, .5); K.boulders(g, loop, { y: wy + .1, density: 1.0, s: [.34, .62], out: .74, seed: 33, make: (z, s, i, r) => { g.tint = r(); const pl = [[.1, 1, .30, s * .74], [0, -1, 0, s], [0, 0, -1, s * .7], [1, .1, .2, s * .95], [-1, .1, .2, s * .95], [.62, -.22, 1, s * .84], [-.62, -.12, 1, s * .84], [.35, .75, 1, s * .86], [-.45, .85, .9, s * .88], [.8, .8, .2, s * 1.02]].map(([x, y, w, d]) => [x + r.range(-.15, .15), y, w + r.range(-.15, .15), d * r.range(.88, 1.1)]); z.gem(pl, { bevel: .07, round: .8, size: s * 4 }); } });
      Z.foam(g, loop, wy, { out: 1.12, seed: 4 }); for (const r of K.quayRuns(c, loop, { end: .35 })) quay(g, r);
    },
    rimTufts: null,
    dress(g, c) {
      const { land } = c, Y = (x, z) => land.lift(x, z) + ground(land, x, z);
      // shrubs: thick round the feet of the walls, a few towards the rim
      K.scatter(land, .80, 6, (x, z, d, f, r, isl) => { if (d > -.42 || f < .16 || c.onPath(x, z, .3)) return; const near = smooth_(1.15, .3, f), p = isl ? .20 : .16 + .66 * near; if (r() > p) return; const k = r.range(.46, .68) * (d > -.9 ? .72 : 1); Z.shrub(g, [x, Y(x, z) - .03, z], k, r, r() < .22 && !isl ? 2 : r() < .3 ? 1 : 0); });
      K.scatter(land, .40, 3, (x, z, d, f, r) => { if (d > -.22 || f < .14 || c.onPath(x, z, .02) || r() > .38) return; Z.tuft(g, [x, Y(x, z) - .02, z], r.range(.30, .54), r, 4 + Math.floor(r() * 3)); });
    },
    // ---- buildings
    quoins: false, plinth: false,
    hallTrim(g, c) {
      const { W, D, H, lean, rise } = c; for (let i = 0; i < 4; i++) {
        if (lean && i === 2) continue; const L = i % 2 ? D : W, cut = c.ops.filter(q => Math.floor(q.s) === i).map(q => { const z = c.plan.size(q), dr = q.kind === 'door'; return [(q.s - i - .5) * L, z.w / 2 + (dr ? .2 : .12), dr ? -1 : q.v - .12, (dr ? 0 : q.v) + z.h + .14]; }), n = Math.max(2, Math.round(L / 1.5)), px = j => mix(-L / 2 + .06, L / 2 - .06, j / n), free = (y0, y1) => { let R = [[-L / 2 - .05, L / 2 + .05]]; for (const [x, w, a, b] of cut) if (b > y0 && a < y1) R = R.flatMap(([p, q]) => [[p, x - w], [x + w, q]]).filter(([p, q]) => q - p > .1); return R; };
        g.with(sideFrame(c, i), q => {
          for (const [y0, y1, d, m, t] of [[-.45, .34, .16, M.TRIM, .4], [.32, .385, .10, M.METAL, .5], ...(H > 3.4 ? [[H * .5 - .02, H * .5 + .03, .08, M.TRIM, .7]] : [])]) for (const [a, b] of free(y0, y1)) { q.set(m, t); box(q, b - a, y1 - y0, d, [(a + b) / 2, (y0 + y1) / 2, .02], { r: .01, div: [Math.ceil(b - a), 0, 0] }); }
          for (let j = 0; j <= n; j++) { const x = px(j); if (cut.some(k => Math.abs(k[0] - x) < k[1] + .09)) continue; q.with({ p: [x, 0, .035] }, z => { z.set(M.WOOD, .6); z.lathe([[.085, .36], [.082, H - .3]], { seg: 12, vy: true }); z.set(M.TRIM, .7); z.lathe([[.12, .34], [.12, .42], [.09, .46]], { seg: 12 }); }); }
          if (!rise || i % 2 === 0) { q.set(M.A, .2 + i * .2); box(q, L + .14, .24, .12, [0, H - .17, .05], { r: .008, loc: [0, 0, 40 + i] }); q.set(M.TRIM, .8); for (const e of [-1, 1]) box(q, L + .18, .045, .17, [0, H - .17 + e * .135, .05], { r: .010 }); } else { q.set(M.TRIM, .7); for (const [a, b] of free(H - .2, H)) box(q, b - a, .08, .12, [(a + b) / 2, H - .1, .03], { r: .010 }); }
          // carved panels between the posts
          if (H > 1.6) for (let j = 0; j < n; j++) { const a = px(j) + .14, b = px(j + 1) - .14, x = (a + b) / 2; if (cut.some(k => Math.abs(k[0] - x) < k[1] + (b - a) / 2)) continue; q.with({ p: [x, .52, .004] }, z => Z.panel(z, b - a, H - .95, .06, { seed: j + i * 5 + c.seed, st: .04 })); }
        });
      }
    },
    door(g, c) {
      const z = c.m.gate; g.set(M.TRIM, .7); for (const s of [-1, 1]) box(g, .15, z.h + .12, .2, [s * (z.w / 2 + .075), z.h / 2, .05], { r: .012 }); box(g, z.w + .42, .16, .24, [0, z.h + .1, .06], { r: .012 }); g.set(M.METAL, .5); box(g, z.w + .3, .04, .03, [0, z.h + .1, .185], { r: .008 });
      g.with({ p: [0, 0, -.14] }, q => { for (const s of [-1, 1]) q.with({ p: [s * z.w / 4, 0, 0] }, w => { w.set(M.WOOD, .5); box(w, z.w / 2 - .015, z.h, .08, [0, z.h / 2, 0], { r: .01 }); w.set(M.METAL, .8); for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) w.with({ p: [(i - 1) * z.w * .14, z.h * (.14 + j * .18), .04] }, b => b.ball(.026, { seg: 6 })); }); }); g.set(M.PATH, .6); box(g, z.w + .5, .16, .6, [0, .01, .3], { r: .012, loc: [0, 0, 0] });
    },
    gable(g, c, o) { Z.gabled(g, { L: o.L, D: o.D, y: o.y, rise: o.rise, small: o.small, k: o.small ? .6 : 1, tile: o.small ? .11 : .15, eo: o.small ? .12 : .4 }); },
    ridge: null, dormer: null, chimney(g, c, p, h) { g.with({ p: [p[0], 0, p[2]] }, q => { q.set(M.WALL, .5); prism(q, .2, p[1] - .2, p[1] + h - .05, { bevel: .014 }); q.set(M.METAL, .5); prism(q, .225, p[1] + h - .2, p[1] + h - .13, { bevel: .012 }); cap(q, p[1] + h - .04, .34, .26, { tile: .1, f: .24 }); }); },
    leanRoof(g, c) { const { W, D, H, rise } = c, w = W / 2 + .24, z = v => mix(-D / 2 + .04, D / 2 + .42, v), Y = v => { const t = (z(v) + D / 2) / D; return H + .14 + rise * (1 - t) - rise * .10 * Math.sin(PI * clamp(t)); }; Z.ribSlope(g, { x0: -w, x1: w, tile: .15, nv: 7, lift: .08, y: Y, z, lo: () => -w, hi: () => w, er: .4 }); for (const s of [1, -1]) Z.hipBar(g, K.sample(v => [s * (w - .03), Y(v) + .08 * v * v + .035, z(v)], 6), .045, { tip: .12, beasts: 3 }); g.set(M.METAL, .7); box(g, w * 2, .11, .11, [0, H + rise + .2, -D / 2 + .08], { r: .02 }); },
    turret(g, c, x, z, y, r = .56) { g.with({ p: [x, 0, z] }, q => { q.set(M.WALL, .5); octa(q, r, y - .5, y + .12, { tp: -.06 }); q.set(M.TRIM, .5); octa(q, r * .72, y - .95, y - .48, { tp: -r * .6 }); q.set(M.METAL, .6); octa(q, r + .05, y + .02, y + .1, { bevel: .012 }); Z.storey(q, oct(r * .92), y + .1, y + 1.0, { cr: .05, fr: .18, pw: .8 }); cap(q, y + 1.04, r * 1.42, r * .95); }); },
    keepTop(g, c) {
      const { W, D, H } = c; g.set(M.METAL, .6); box(g, W + .12, .08, D + .12, [0, H - .02, 0], { r: .014 }); g.set(M.PATH, .5); box(g, W - .2, .1, D - .2, [0, H + .04, 0], { r: .004 }); for (const [L, r, d] of [[W, 0, D / 2], [W, PI, D / 2], [D, PI / 2, W / 2], [D, -PI / 2, W / 2]]) g.with({ r: [0, r, 0] }, q => { q.set(M.WALL, .6); box(q, L + .06, .24, .2, [0, H + .12, d - .07], {}); q.with({ p: [0, H + .22, d - .07] }, z => Z.merlons(z, L + .06, {})); });
      const k = Math.min(W, D) / 2 / 1.5; Z.storey(g, [k, k, .96 * k, 0], H + .08, H + 1.5 * k, { cr: .085 * k, fr: .26 * k, pw: .66 * k }); crown(g, H + 1.5 * k, k);
    },
    fleche(g, c) { const { W, H, rise } = c, x = c.skipL ? W * .12 : -W * .22, y = H + rise; g.with({ p: [x, 0, 0] }, q => { q.set(M.WALL, .5); octa(q, .5, y - .9, y + .22, {}); q.set(M.METAL, .6); octa(q, .54, y + .14, y + .22, { bevel: .012 }); Z.storey(q, oct(.47), y + .2, y + .95, { cr: .045, fr: .16, pw: .8 }); Z.pentRoof(q, { i: oct(.4), e: oct(.74), y: y + .98, h: .24, lift: .06, tile: .115, r: .028, tip: .1, beasts: 0 }); Z.storey(q, oct(.36), y + 1.18, y + 1.7, { cr: .035, fr: .14, pw: .8 }); cap(q, y + 1.73, .60, .62, { f: .72 }); }); },
    // ---- buttresses
    flyer(g, c, o) { DEFAULT.flyer.call(c.k, g, c, o); const { L } = c, P = K.sample(t => { const z = mix(-.02, L + (o.span ? .02 : -.05), t); return [0, mix(o.a, o.b, z / L) - .1 * Math.sin(z / L * PI) * (o.span ? -1 : 1) + .11, z]; }, 10); g.set(M.METAL, .7); g.tube(P, .05, { seg: 7, sub: 2 }); },
    bracePier(g, c, top) {
      const { L, w, base } = c, b = w * .72; g.with({ p: [0, 0, L] }, q => {
        q.set(M.WALL, .5); prism(q, [b * 1.35, b * 1.6], base - .45, top - .1, { tp: b * .5, bevel: .02 }); const y = base + (top - base) * .52; q.set(M.TRIM, .7); prism(q, [b * 1.24, b * 1.45], y - .05, y, { bevel: .01 }); q.set(M.METAL, .6); prism(q, [b * 1.26, b * 1.48], y + .01, y + .09, { bevel: .012 }); q.set(M.TRIM, .6); prism(q, [b * 1.22, b * 1.46], top - .16, top, { bevel: .014 }); q.set(M.METAL, .5); prism(q, [b * 1.16, b * 1.4], top - .24, top - .15, { bevel: .012 });
        const f = Math.max(base, c.wet ? 0 - c.y0 - .5 : base); q.set(M.TRIM, .4); prism(q, [b * 1.6, b * 1.85], f - .4, f + .16, { bevel: .02 });
      }); c.k.pinnacle(g, c, [0, top, L], w * 1.15);
    },
    pinnacle(g, c, p, s) { g.with({ p }, q => { q.set(M.TRIM, .6); octa(q, s * .5, -.02, s * .16, {}); Z.storey(q, oct(s * .42), s * .14, s * 1.05, { cr: s * .07, fr: s * .2, pw: 9 }); cap(q, s * 1.08, s * .78, s * .55, { tile: .085, f: s * .55 }); }); },
    crocket: null,
    stepped(g, c) {
      const { w, yT, L } = c, b = w * 1.5, n = 3; for (let i = 0; i < n; i++) {
        const y0 = i ? yT * .92 * i / n : Math.min(-.45, c.base - .4), y = yT * .92 * (i + 1) / n, d = L * mix(1.9, .75, i / (n - 1)); g.set(M.WALL, .5); box(g, b * (1 - i * .08), y - y0, d, [0, (y0 + y) / 2, d / 2 - .1], { r: .016, div: [0, 1, 1] }); g.set(M.METAL, .6); box(g, b * (1 - i * .08) + .05, .06, d + .025, [0, y - .1, d / 2 - .1], { r: .012 });
        const e = i < n - 1 ? L * mix(1.9, .75, (i + 1) / (n - 1)) : .02, z1 = d, z0 = e - .1, hh = (z1 - z0) * .5, Y = v => y + .03 + hh * (1 - v) * (.8 + .2 * (1 - v)), zz = v => mix(z0, z1 + .06, v); Z.ribSlope(g, { x0: -b * .62, x1: b * .62, tile: .115, nv: 3, lift: .03, y: Y, z: zz, lo: () => -b * .62, hi: () => b * .62, er: .1 }); for (const s of [1, -1]) Z.hipBar(g, K.sample(v => [s * b * .6, Y(v) + .03, zz(v)], 3), .03, { tip: .07 });
      }
    },
    water(g, c) { K.sea(g, c.land.water); },
  },
  glsl: {
    lib: `
${LIB35()}`,
    sky: SKY35,
    surface: `
/// key-fret lattice, 0 gap .. 1 bar
float fret_(vec2 u){vec2 c=floor(u),f=fract(u);if(mod(c.x+c.y,2.)>.5)f=vec2(1.-f.x,f.y);float b=0.;const float w=.10;f-=.5;vec2 a=abs(f);b=max(b,step(.5-w*.5,max(a.x,a.y)));b=max(b,step(abs(f.x),w)*step(a.y,.5));b=max(b,step(abs(f.y-.25),w)*step(0.,f.x));b=max(b,step(abs(f.y+.25),w)*step(f.x,0.));return b;}
void surface(P p,inout S s){vec3 w=p.w,N=p.gn;if(p.m==M_WATER)return;s.hs=1.;s.h=0.;
 float a=nz3(w*.9+3.,N),b=nz3(w*3.1,N),g=gr3(w*19.,N),g2=gr3(w*7.,N);
 if(p.m==M_GLASS){s.alb=vec3(.010,.004,.003);return;}
 if(p.m==M_METAL){float t=nz3(w*8.,N),k=mix(gr3(w*26.,N),g,.35);s.alb=mix(vec3(1.),vec3(.42,.27,.18),.80*smoothstep(.56,.72,t*.6+g*.4))*(.50+.85*k+.12*a);s.h=(nz3(w*11.,N)-.5)*.022;return;}
 if(p.m==M_GROUND){s.h=(a-.5)*.10+(b-.5)*.028+(nz3(w*8.,N)-.5)*.006;s.alb=vec3(.55+.55*b+.25*(g-.5),g,g2);return;}
 if(p.m==M_ROCK||p.m==M_E){s.h=(b-.5)*.012;s.alb=vec3(.7+.6*g2*b,g,a);return;}
 if(p.m==M_LEAF){s.alb=vec3(.7+.5*g,g,b);return;}
 vec3 k=${C('#cb321d')};k*=.90+.16*a+.08*(b-.5);k*=1.-.05*g2;k*=1.-.35*smoothstep(.86,.92,gr3(w*15.,N))*step(.6,a);
 if(p.m==M_ROOF){float f=fract(p.l.x),r=smoothstep(.0,.16,f)*smoothstep(.80,.64,f);k=mix(k*.30,${C('#d8513c')}*(.92+.14*b),r);k=mix(k,${C('#4a2c22')},(1.-r)*.35*g);if(N.y<-.7)k*=.45;}
 if(p.m==M_PATH&&N.y>.5){if(abs(p.tint-.5)<.01)k*=mix(1.,.22,smoothstep(1.25,.55,abs(p.l.z)));if(p.tint>.45){float z=fract(p.l.z/.80+.3)*.80,j=min(z,.80-z),e=smoothstep(.52,.70,abs(p.l.x)+(g-.5)*.12);k=mix(k,${C('#d9604a')},.50+.2*b);k*=1.-.72*smoothstep(.016,.004,j);k=mix(k,${C('#8f7a70')},e*.72*(.6+.6*g));}
  else{k=mix(k,${C('#c24b36')},.60);k=mix(k,${C('#8d6a5c')},.24*smoothstep(.42,.70,b*.6+g*.4));if(p.tint>.35){float z=fract(p.l.x/.62)*.62;k*=1.-.45*smoothstep(.012,.003,min(z,.62-z));}}}
 if(p.m==M_C){float d=p.aux;k*=mix(1.15,.45,smoothstep(.10,.75,d));k=mix(k,k*.34,smoothstep(.70,1.,d));k*=.92+.16*g;}
 if(p.m==M_B){k*=mix(.40,.92,fret_(p.l.xy*11.));if(p.aux>.5)k*=.5;}
 if(p.m==M_D)k*=.10;if(p.m==M_WOOD)k*=.82+.15*p.tint;if(p.m==M_WALL&&p.aux>.05)k*=mix(1.,.14,sat(p.aux*2.2));
 if(p.m==M_A){vec2 u=vec2(p.l.x+p.l.z*3.1,p.l.y);float id=p.l.z;vec3 q=mix(${C('#39423a')},${C('#6a6a55')},smoothstep(.35,.65,nz(u*vec2(7.,17.)+id))),au=${C('#b98f4a')};float x=fract(u.x/.52),dx=min(x,1.-x)*.52;q=mix(q,${C('#1d2620')},smoothstep(.05,.04,dx));q=mix(q,au,smoothstep(.062,.055,dx)*smoothstep(.044,.050,dx));q=mix(q,au*.9,smoothstep(.60,.66,nz(u*vec2(21.,26.)+id*3.)));q=mix(q,${C('#7a2415')},smoothstep(.62,.68,nz(u*vec2(16.,19.)+id*5.+7.))*.8);
  if(id>29.5&&id<30.5)q=mix(${C('#8a6a34')},${C('#57371a')},.5+.5*step(.52,nz(vec2(p.l.x*15.,p.l.y*17.))));k=q*(.8+.4*g)*(id>29.5&&id<30.5?.8:.42);}
 s.alb=k;}`,
    shade: `
/// one bright window in a dark studio, seen by the reflected ray
float studio(vec3 r,float soft){vec3 T=normalize(cross(vec3(0,1,0),uSun)),U=cross(uSun,T);vec2 q=vec2(dot(r,T),dot(r,U));float z=dot(r,uSun);return smoothstep(.46+soft,.46-soft,abs(q.x))*smoothstep(.34+soft,.34-soft,abs(q.y))*step(0.,z);}
vec3 shade(P p,inout S s){
 if(p.m==M_WATER){vec2 w=p.w.xz,q=camQ(w),sh=shore(w);float hz=toHz()-hoff(-p.V,gl_FragCoord.y/uRes.y),v=q.y*.58,el=p.V.y;vec2 Q=vec2(skyQ(gl_FragCoord.xy/uRes).x,-hz);if(hz<-1.2)return skyP(Q);
  // the waves lean around the rocks
  float lean=.55*exp(-max(sh.y,0.)*.75)*smoothstep(-6.,-2.,v);vec4 a=vec4(0);if(hz>.3)a=sea_(q.x,v,hz,el,false,lean);vec3 c=a.a<.5?far_(Q):a.rgb;
  // still water beyond the left tower: matt lacquer with floating foil
  float lx=laneX(48.);vec2 m=vec2(lx+9.7,v+3.9);if(m.x<-3.)m.x=-3.+(m.x+3.)*.42;float n1=nz(q*vec2(.5,1.3)),n2=nz2(vec2(q.x*1.7,v*4.)),cm=smoothstep(1.06,.94,length(m/vec2(4.7,3.35))+(n1-.5)*.34+(n2-.5)*.10);
  cm*=smoothstep(.15,.5,hz);if(cm>0.){vec2 o=vec2(lx+11.65,v+7.2);float sw=.05*sin(uTime*.23+o.y*1.9)+.03*sin(uTime*.17+o.y*5.1),f=foil_(vec2(o.x+sw,o.y)),gl=smoothstep(.40,.58,f+(nz2(q*vec2(6.,17.))-.5)*.14)*smoothstep(1.02,.86,length(m/vec2(4.7,3.35))),wr=smoothstep(3.6,4.7,o.x);gl*=mix(1.,.55*smoothstep(.35,.6,nz2(q*vec2(3.,21.))),wr);
   float st=nz(vec2(q.x*.8,v*2.6)),s2=nz2(vec2(q.x*1.6,v*5.));vec3 k=mix(${C('#100d0c')},${C('#2b2725')},smoothstep(.30,.75,st*.6+s2*.4))*(.85+.3*grain(q*17.));float gr=mix(grain(q*46.),grain(q*21.),.4);vec3 au=mix(${C('#7d5a2c')},${C('#e0b46c')},smoothstep(.15,.75,gr*.8+nz2(q*vec2(1.7,5.))*.35))*mix(1.,.6,wr);k=mix(k,au,gl*.95);c=mix(c,k,cm);}
  c*=mix(.34,1.,p.sh);c*=mix(.45,1.,smoothstep(-.05,.45,sh.x));c*=mix(1.12,.86,smoothstep(-6.,11.,q.x));return c;}
 vec3 N=s.n,V=p.V,L=uSun,H=normalize(L+V),r=reflect(-V,N);float nl=max(dot(N,L),0.)*p.sh,nv=sat(dot(N,V)),fr=pow(1.-nv,4.),h=p.w.y;
 float env=.10+.22*smoothstep(-.3,.9,r.y);
 if(p.m==M_METAL){float d=.10+.98*nl+.14*sat(N.y),st=studio(normalize(r+(vec3(nz(p.w.xy*3.1),nz(p.w.yz*3.1+3.),nz(p.w.zx*3.1+7.))-.5)*.35),.36);vec3 c=mix(${C('#241206')},${C('#a8762f')},smoothstep(.02,.70,d));c=mix(c,${C('#dcae5e')},smoothstep(.62,1.10,d));c*=s.alb;c+=${C('#ffeecb')}*(st*.80*mix(.10,1.,p.sh)+.45*pow(sat(dot(N,H)),24.)*p.sh)*s.alb.x;c+=${C('#8a4a22')}*.10*sat(-N.y*.5+.5);return c;}
 if(p.m==M_GROUND){float g=s.alb.y,f1=nz(p.w.xz*.40+vec2(6.3,2.7)),f2=nz2(p.w.xz*vec2(1.7,2.3)),sh=smoothstep(.70,.985,dot(normalize(r+vec3(f2-.5,0.,nz2(p.w.zx*1.9+7.)-.5)*1.1),normalize(vec3(.50,.66,-.56))));vec3 c=${C('#3b3432')}*(.30+.95*nl)*s.alb.x;c=mix(c,${C('#6a584b')}*(.25+.80*nl),.46*smoothstep(.42,.72,s.alb.z*.55+g*.45)*(1.-.7*smoothstep(.45,.65,f1)));c+=${C('#a9adb8')}*sh*(.03+.55*smoothstep(.56,.74,f1*.75+f2*.30))*mix(.10,1.,p.sh)*(.70+.45*g);return c*mix(.55,1.,p.sh);}
 if(p.m==M_ROCK||p.m==M_E){vec3 wq=vec3(nz(p.w.xy*1.1+p.tint*9.)-.5,nz(p.w.xz*1.0+4.)-.5,nz(p.w.zy*1.1+8.)-.5),q=normalize(r+wq*.62);float top_=smoothstep(.62,.97,q.y),st=studio(q,.30),side=smoothstep(.10,.75,q.y)*smoothstep(-.2,.6,dot(q,normalize(vec3(-.8,.2,.5)))),wet=smoothstep(-1.7,-2.3,h),g=s.alb.y;vec3 c=${C('#1d1715')}*(.55+1.1*nl)*s.alb.x;
  if(p.m==M_ROCK){float red=step(.30,p.tint)*smoothstep(.38,.74,dot(N,normalize(vec3(.78,-.12,.62))))+step(.72,p.tint)*smoothstep(.80,.97,dot(N,normalize(vec3(.10,-.10,1.))))*smoothstep(-1.0,-2.0,h);red=sat(red)*smoothstep(.30,.55,nz2(p.w.xy*2.1+p.tint*7.)*.6+g*.35);c=mix(c,${C('#9a2412')}*(.36+1.2*nl)*(.55+.6*g),red*.88);top_*=1.-.6*red;st*=1.-.5*red;}
  float lay=mix(.24,1.,p.sh);float own=smoothstep(.25,.85,hash11(floor(p.tint*61.)+.5));c+=${C('#a6adba')}*(top_*(p.m==M_E?.42:mix(.26,.62,smoothstep(-1.2,-1.7,h)))*(.25+.75*nz(p.w.xz*1.7+p.tint*5.))+st*.30*(.15+.85*own)*smoothstep(.38,.72,nz(vec2(p.w.x+p.w.z,p.w.y*.7)*1.3+p.tint*7.)))*lay;c+=${C('#565d68')}*(.15*side*own+.34*fr)*(.35+.65*p.sh);{float e=dot(normalize(N+wq*.10),normalize(vec3(-.42,.70,.58)));c+=${C('#dfe2ea')}*(.50*smoothstep(.955,.997,e)*smoothstep(.40,.66,nz(p.w.xy*1.9+p.tint*13.)))*(.35+.85*g)*mix(.25,1.,p.sh);}c=mix(c,${C('#5b4838')}*(.35+.9*nl),.30*smoothstep(.56,.76,s.alb.z*.5+g*.5));return c*mix(1.,.72,wet);}
 if(p.m==M_LEAF){float st=studio(r,.42),dd=sat(p.aux);vec3 c=${C('#2b2421')}*(.26+1.45*nl)*s.alb.x;c=mix(c,${C('#241a15')}*(.3+.8*nl),smoothstep(.55,1.,dd)*.7);c=mix(c,${C('#8a7360')}*(.22+.95*nl),.55*smoothstep(.22,.02,dd)*(.4+.8*s.alb.y));c+=${C('#d2cfcc')}*st*.38*mix(.12,1.,p.sh);c=mix(c,${C('#b9853f')}*(.2+nl),.60*smoothstep(.62,.72,s.alb.z)*smoothstep(.30,.0,dd));return c;}
 if(p.m==M_GLASS)return s.alb*(.4+nl);
 // red lacquer: deep saturated shade, a clear coat on top
 float amb=.034+.150*sat(dot(N,normalize(vec3(-.42,.42,.80))));amb*=mix(.70,1.10,smoothstep(-2.,5.,h));if(p.m==M_C)amb*=.12+1.20*sat(dot(N,normalize(vec3(-.42,.72,.55)))*1.15);float li=nl*1.16+amb;vec3 c=s.alb*li;c.gb*=mix(.82,1.,smoothstep(.05,.95,li));
 float st=studio(normalize(r+vec3(nz(p.w.xz*.9)-.5,0.,nz(p.w.zy*.9)-.5)*.10),.40);c+=vec3(1.,.72,.64)*st*(.055+.35*fr)*mix(.12,1.,p.sh);c+=${C('#ffb8a0')}*.20*pow(sat(dot(N,H)),40.)*p.sh*(p.m==M_ROOF?1.6:1.);c+=vec3(.5,.18,.14)*fr*env*.10;return c;}`,
    finish: `vec3 finish(vec2 uv){vec3 c=sample_(uv);vec2 px=uv*uRes/uS;int id=idAt(uv);vec3 ln=lines(uv,.5);float g=grain(px*.17),g2=grain(px*.41+.4),l=luma(c);
 if(id<31&&id!=12){float e=ln.y;if(id==4)c+=.25*e*c;else if(id==5||id==21)c+=e*(${C('#b9bec8')}*.15*smoothstep(.004,.05,l)+${C('#a4582a')}*.12*smoothstep(.46,.66,nz(px*.017))+${C('#9a7c60')}*.34*g);else if(id==8||id==6)c+=e*.05*g;else if(id!=18&&id!=2)c+=e*(.16*c.r+.010)*vec3(1.,.62,.52)*(.5+.7*g);}
 c*=.95+.055*g+.045*g2;vec2 q=uv-.5;c*=1.-.26*smoothstep(.25,.80,length(q*vec2(1.,1.05)+vec2(-.10,.04)));return contrast(c,1.02,.30);}`,
  },
});
