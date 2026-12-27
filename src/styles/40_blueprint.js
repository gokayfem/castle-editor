import { C, S } from '../render/common.glsl.js';
import { defineStyle, DEFAULT, room } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { ENGRAVE, gallery, lantern, hoop, beam, shrub, kerb } from './_ga_lib.js';
const { M, TAU, PI, clamp, mix } = K;

const LEG = 1.0, LEG1 = .60, CORE = .46, FOOT = .56; // half spread of the legs at foot and top, core radius, plinth height; in tower radii of 1.35
const block = (g, w, h, d, p, o = {}) => g.with({ p, r: o.rot || [0, 0, 0] }, q => q.box(w, h, d, { r: .018, loc: p, ...o }));
/** Square stone post with a stepped cap. y = foot, h = height of the shaft. */
const post = (g, w, h, p, o = {}) => { g.set(o.mat ?? M.H, o.tint ?? .5); block(g, w, h, w, [p[0], p[1] + h / 2, p[2]]); g.set(M.C, .5); block(g, w + .12, .07, w + .12, [p[0], p[1] + h + .03, p[2]]); block(g, w + .04, o.cap ?? .1, w + .04, [p[0], p[1] + h + .06 + (o.cap ?? .1) / 2, p[2]]); };
/** Braced panel in the plane z: frame, one upright per bay and crossed diagonals. */
function truss(g, x0, x1, y0, y1, n, z, w, o = {}) {
  const P = (x, y) => o.map ? o.map(x, y) : [x, y, z], up = o.up || [0, 0, 1]; for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n); if (o.posts !== false) beam(g, P(x, y0), P(x, y1), w, w, { up, caps: false }); if (i < n) { const b = mix(x0, x1, (i + 1) / n); beam(g, P(x, y0), P(b, y1), w * .8, w * .55, { up, caps: false }); beam(g, P(x, y1), P(b, y0), w * .8, w * .45, { up, caps: false }); } }
}

export default defineStyle({
  id: 'blueprint', n: 40, name: 'Blueprint', blurb: 'White pencil on cyanotype blue, with the section drawn in the corner.', accent: '#ffd257', chrome: { bg: '#1f4173', ink: '#e4e9f2', hi: '#ffd257' },
  horizon: 15.8,
  sun: { az: -148, el: 43, color: '#ffffff', int: 1, soft: .001 }, amb: { sky: '#ffffff', gnd: '#ffffff', k: 1 }, exposure: 1, tone: 'none',
  post: { ao: { r: .55, k: .55, tint: '#0c1c3a' }, mirror: false, fxaa: false },
  land: { rough: .06, dome: .12 },
  metrics: { towerH: 7.35, roofH: 1, wallH: 3.6, gateT: 1.75, gateW: 2.75, gateH: 4.75, gate: { w: 1.5, h: 2.85, shape: 'rect' }, win: { w: .5, h: .86, shape: 'segment' }, slit: { w: .24, h: .5, shape: 'round' }, door: { w: .92, h: 1.6, shape: 'round' }, towerTop: 1.2, parapet: .5 },
  kit: {
    stringcourse: false, quoins: false, corbels: null, flag: null, drumH: 0, eave: 1, tileW: .3, hallRows: 9, wallMat: M.WALL, bargeMat: M.C, roofSag: 0, pilasters: false,
    merlonGap: .76, merlonMat: M.C, wallMerlonH: .36, gateMerlons: 4,
    merlon(g, w, h, d) { block(g, w, h, d + .02, [0, h / 2 - .02, 0], { r: .012 }); },
    prof: (t, a, c) => CORE * (1 - .18 * clamp(t)),
    towerBody(g, c) {
      const { R, H, k } = c, q = R / 1.35, u = (y, s = LEG, e = LEG1) => mix(s, e, clamp((y - FOOT) / (H - .8 - FOOT))) * q; DEFAULT.towerBody(g, { ...c, k: Object.assign(Object.create(k), { slit: null, towerFoot: null, towerDeco: null, wallMat: M.D, bodyStep: .3 }) });
      // chamfered plinth with a lower step, foot plates and four legs
      const oct = (a, ch) => { const b = a - ch; return [[a, -b], [a, b], [b, a], [-b, a], [-a, b], [-a, -b], [-b, -a], [b, -a]]; }; for (const [a, ch, y, h, m] of [[1.50, .42, FOOT, FOOT + .5, M.E], [1.62, .46, .09, .6, M.E]]) { g.set(m, .5); g.with({ p: [0, y - h / 2, 0], r: [-PI / 2, 0, 0] }, z => z.extrude(oct(a * q, ch * q), h, { bevel: .02, bs: 1 })); g.set(M.TRIM, .4, .3); const O = oct(a * q, ch * q); O.forEach((p, i) => { const e = O[(i + 1) % 8]; beam(g, [p[0], y, p[1]], [e[0], y, e[1]], .032, .032, { caps: false }); if (a < 1.6) beam(g, [p[0], y, p[1]], [p[0], -.1, p[1]], .026, .026, { caps: false }); }); }
      const T = H - .8, tiers = Math.max(2, Math.round((T - FOOT) / 1.28)), Y = K.sample(t => FOOT + (T - FOOT) * (1 - (1 - t) ** 1.0), tiers), at = (i, y) => [[-1, -1], [1, -1], [1, 1], [-1, 1]][i & 3].map(s => s * u(y)), P = (i, y) => { const a = at(i, y); return [a[0], y, a[1]]; };
      for (let i = 0; i < 4; i++) { g.set(M.C, .5); const f = at(i, FOOT); block(g, .34, .07, .34, [f[0], FOOT + .035, f[1]]); block(g, .25, .09, .25, [f[0], FOOT + .11, f[1]]); g.set(M.TRIM, .5); beam(g, P(i, FOOT + .1), P(i, T + .04), .16, .16, { up: [1, 0, 0], w1: .13, d1: .13 });
        const out = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]][i]; for (let j = 0; j < tiers; j++) { const a = Y[j], b = Y[j + 1]; g.set(M.TRIM, .4, .3); if (j) beam(g, P(i, a), P(i + 1, a), .085, .06, { up: out, caps: false }); beam(g, P(i, a + (j ? 0 : .16)), P(i + 1, b), .066, .045, { up: out, caps: false }); beam(g, P(i + 1, a + (j ? 0 : .16)), P(i, b), .066, .035, { up: out, caps: false }); if (j) { const p = P(i, a); g.set(M.C, .7); block(g, .17, .15, .17, p); } } g.set(M.TRIM, .5); beam(g, P(i, T), P(i + 1, T), .12, .12, { up: out }); }
      for (let y = FOOT + .8; y < T; y += .86) { g.set(M.TRIM, .2, .6); hoop(g, R * k.prof(clamp(y / H)) + .006, y, .016, 32); } // riveted rings of the stair core
      for (const o of c.ops) { const z = c.plan.size(o), a = o.s * TAU, r = R * k.prof(clamp(o.v / H)); g.with({ p: K.polar(a, r, o.v), r: [0, a, 0] }, p => { p.set(M.C, .5); K.mould(p, { shape: z.shape, w: z.w, h: z.h, tw: .06, td: .1, r: .015 }); }); }
    },
    slitFill(g, c) { g.set(M.GLASS, .1, 1); K.pane(g, { shape: c.m.slit.shape, w: c.m.slit.w * 1.4, h: c.m.slit.h * 1.1, z: .16, aux: 1 }); },
    towerTop(g, c) {
      const { R, H } = c, q = R / 1.35, Rg = 1.19 * q, T = H - .8;
      g.set(M.D, .4); g.lathe([[.50 * q, T - .3], [.53 * q, T], [.80 * q, H - .16], [.80 * q, H - .1]], { seg: 40, vy: true }); g.set(M.TRIM, .4); hoop(g, .80 * q, T + .06, .045, 40); g.set(M.TRIM, .5); // flared brackets carry the gallery
      const nb = Math.round(16 * q); for (let i = 0; i < nb; i++) { const a = (i + .5) / nb * TAU; const pt = t => K.polar(a, (.80 + .36 * t ** 1.7) * q, mix(T + .06, H - .12, t ** .8)), S = K.sample(pt, 4); for (let j = 0; j < 4; j++) beam(g, S[j], S[j + 1], .055, .05, { up: [Math.sin(a), 0, Math.cos(a)], caps: false }); }
      gallery(g, { y: H, R: Rg, r: .8 * q, mat: M.E, rimMat: M.C, floorMat: M.PATH, edge: M.TRIM, th: .1, cove: .05, railH: .42, posts: Math.round(18 * q), rails: [[1, .022], [.12, .012]], postR: .012, edgeR: .014, edges: [H - .01] });
      g.with({ s: [q, 1, q] }, z => {
        const L = lantern(z, { y: H, base: [.62, .56], glass: [.58, 1.0], roof: [.68, .56], n: 12, round: true, hips: 14, hipR: .013, prof: t => [Math.max(.68 * (1 - t) ** .74, .07), .58 * t], bars: [.5], frame: .032, ball: .14, spike: .42, mats: { body: M.D, frame: M.TRIM, pane: null, roof: M.K, ball: M.C, edge: M.TRIM } });
        // Fresnel lens: stacked rings between slim ribs, on a small foot
        const y0 = L.y0, yc = y0 + .46; z.set(M.FX, .5); for (const [h, r] of [[-.30, .13], [-.2, .22], [-.09, .285], [.03, .30], [.15, .27], [.25, .20], [.33, .11]]) hoop(z, r, yc + h, .016, 24); for (let i = 0; i < 8; i++) z.tube(K.sample(t => K.polar(i / 8 * TAU, .30 * Math.sin(mix(.35, PI - .35, t)), yc + .02 - .35 * Math.cos(t * PI)), 6), .009, { seg: 4, sub: 1 }); z.set(M.D, .8); z.lathe([[.12, y0], [.09, y0 + .14]], { seg: 14 }); z.set(M.GLASS, .6, .5); z.with({ p: [0, yc + .02, 0], s: [1, 1.2, 1] }, b => b.ball(.17, { seg: 14 }));
        z.set(M.C, .5); for (let i = 0; i < 7; i++) z.with({ p: K.polar((i + .5) / 7 * TAU, .72, L.y1 + .10) }, b => { b.ball(.045, { seg: 8 }); }); z.lathe([[.15, L.y1 + .53], [.15, L.y1 + .58], [.08, L.y1 + .6]], { seg: 16 });
        z.set(M.TRIM, .5); hoop(z, .625, H + .06, .018, 36); z.with({ p: K.polar(-PI / 4 - .5, .625, H + .06) , r: [0, -PI / 4 - .5, 0] }, b => { b.set(M.GLASS, .1, 1); b.box(.12, .3, .03, { r: .005 }); });
      });
    },
    roundWall(g, c) { (c.kind === 'rotunda' ? room({ wallMat: M.E }) : this.towerBody)(g, c); },
    rotundaTop(g, c) { const r = c.R * 1.03; lantern(g, { y: c.H + .1, base: [r * .72, .16], glass: [r * .66, .62], roof: [r * .8, r * .52], n: 14, round: true, hips: 14, hipR: .013, prof: t => [Math.max(r * .8 * Math.cos(t * PI * .5) ** .82, .06), r * .52 * Math.sin(t * PI * .5) ** 1.1], bars: [.5], ball: r * .09, spike: .4, frame: .035, mats: { body: M.D, frame: M.TRIM, pane: null, roof: M.K, ball: M.C, edge: M.TRIM } }); g.set(M.D, .5); g.lathe([[r * .7, c.H + .16], [r, c.H + .13]], { seg: 48 }); },
    spireRoof(g, c, y, r, kk) { const h = r * 1.5; lantern(g, { y: y - .02, base: [r * .9, .14], glass: [r * .8, r * .9], roof: [r * 1.02, h * .7], n: 10, round: true, hips: 10, hipR: .011, prof: t => [Math.max(r * 1.02 * Math.cos(t * PI * .5) ** .82, .06), h * .7 * Math.sin(t * PI * .5) ** 1.1], bars: [.5], ball: r * .2, spike: .32, frame: .03, mats: { body: M.D, frame: M.TRIM, pane: null, roof: M.K, ball: M.C, edge: M.TRIM } }); },
    battlement(g, c, a, b, s) {
      DEFAULT.battlement(g, c, a, b, s); const { h, t } = c, L = b - a; if (L < .2) return; const zf = s * (t / 2 + .005); g.set(M.TRIM, .5, .3); K.slab(g, L, .035, .05, [(a + b) / 2, h - .40, zf], { r: .008, loc: [a, 0, 0] }); K.slab(g, L, .03, .05, [(a + b) / 2, h + .035, zf - s * .015], { r: .008, loc: [a, 0, 0] });
      const n = Math.floor(L / .21); g.set(M.C, .3, .5); for (let i = 0; i < n; i++) block(g, .09, .1, .1, [a + (i + .5) / n * L, h - .47, zf + s * .01], { r: .008 });
    },
    niche: { w: .22, h: .46, shape: 'round' },
    gatehouse(g, c, o) {
      DEFAULT.gatehouse(g, { ...c, k: Object.assign(Object.create(c.k), { wallMat: M.E }) }, o); const { m } = c, w = m.gateW, T = m.gateT, H = m.gateH; for (const s of [1, -1]) {
        g.set(M.TRIM, .5, .3); for (const y of [H - .40, H + .035]) K.slab(g, w + .02, .035, .04, [o.u, y, s * (T / 2 + .005)], { r: .008 }); for (const x of [-1, 1]) K.slab(g, .04, .035, T, [o.u + x * w / 2, H - .4, 0], { r: .008 });
        for (const x of [-1, 1]) post(g, .46, Math.min(H - .55, m.gate.h + 1.2) + .3, [o.u + x * (m.gate.w / 2 + .40), -.3, s * (T / 2 - .06)]);
        g.set(M.TRIM, .5); K.mould(g, { shape: 'round', w: .22, h: .46, z: 0, tw: .001, td: .001 }); g.with({ p: [o.u, m.gate.h + .52, s * T / 2], r: [0, s < 0 ? PI : 0, 0] }, q => { q.set(M.TRIM, .5, .3); K.mould(q, { shape: 'round', w: .22, h: .46, tw: .035, td: .04, r: .01 }); });
        g.set(M.C, .5); for (const x of [-.42, -.24, .24, .42]) g.with({ p: [o.u + x * w * .8, H - .66 + (Math.abs(x) < .3 ? .14 : 0), s * T / 2] }, q => q.ball(.032, { seg: 8 })); }
      // survey pole on the far corner
      const p = [o.u - w / 2 + .1, H + .3, -T / 2 + .1]; g.set(M.TRIM, .5, .3); g.tube([p, [p[0], p[1] + 1.35, p[2]]], .004, { seg: 4, sub: 1 }); for (const d of [[.7, 0], [-.55, 0]]) g.tube([[p[0], p[1] + 1.3, p[2]], [p[0] + d[0], p[1] + 1.3, p[2] - d[0]]], .004, { seg: 4, sub: 1 }); beam(g, [p[0] - .05, p[1] + 1.24, p[2]], [p[0] + .05, p[1] + 1.38, p[2]], .012); beam(g, [p[0] - .05, p[1] + 1.38, p[2]], [p[0] + .05, p[1] + 1.24, p[2]], .012);
    },
    gateTrim(g, c) { const { w, h } = c.m.gate; g.set(M.TRIM, .5); K.mould(g, { shape: c.m.gate.shape, w, h, tw: .05, td: .07, r: .012, in: -.02 }); if (c.m.gate.shape === 'rect') { K.slab(g, w + .2, .12, .16, [0, h + .05, .05], { r: .012 }); g.set(M.C, .5); for (let i = 0; i < 9; i++) g.with({ p: [(i - 4) / 8 * w, h + .05, .135] }, q => q.ball(.02, { seg: 6 })); } },
    gateFill(g, c) { // closed iron leaves: boards behind crossed bracing
      const { w, h, shape } = c.m.gate, z0 = (c.k.gatehouse ? c.m.gateT : c.t) / 2 - .13, hy = K.headY(shape, w * .98, h), top = shape === 'rect' ? h - .02 : h * .72; for (const s of [1, -1]) { g.set(M.WOOD, .5); g.with({ p: [0, 0, s * (z0 - .06)] }, q => K.planks(q, { w: w * .98, h, n: 7, d: .05, top: x => Math.max(hy(x), .2), y0: 0 }));
        g.set(M.TRIM, .4, .3); for (const x of [-1, 1]) { const a = x < 0 ? -w / 2 + .03 : .035, b = x < 0 ? -.035 : w / 2 - .03; for (const e of [a, b]) beam(g, [e, .04, s * z0], [e, top, s * z0], .06, .05, { up: [0, 0, 1], caps: false }); const n = Math.max(2, Math.round(top / .62)); for (let i = 0; i <= n; i++) { const y = mix(.05, top, i / n); beam(g, [a, y, s * z0], [b, y, s * z0], .045, .04, { up: [0, 0, 1], caps: false }); if (i < n) { const y1 = mix(.05, top, (i + 1) / n); beam(g, x < 0 ? [a, y, s * z0] : [b, y, s * z0], x < 0 ? [b, y1, s * z0] : [a, y1, s * z0], .04, .03, { up: [0, 0, 1], caps: false }); } } } }
    },
    winTrim(g, c, s) { const z = c.m.win; g.set(M.C, .4); K.mould(g, { ...z, tw: .09, td: .08, r: .015 }); K.slab(g, z.w + .3, .09, .15, [0, -.05, .04], { r: .015 }); },
    winFill(g, c) { const z = c.m.win; g.set(M.GLASS, .1, 1); K.pane(g, { ...z, w: z.w * 1.2, h: z.h * 1.05, z: 0, aux: 1 }); g.set(M.TRIM, .4, .3); K.bars(g, { w: z.w, h: z.h, nx: 2, ny: 3, r: .012, z: .04, top: K.headY(z.shape, z.w, z.h) }); K.bars(g, { w: z.w, h: z.h, nx: 2, ny: 3, r: .012, z: -.04, top: K.headY(z.shape, z.w, z.h) }); },
    wallDeco(g, c) { // sloped wedge buttresses, kept clear of every opening
      const { x0, x1, t, h, ops } = c, G = ops.filter(o => o.kind === 'gate'), at = []; if (G.length) for (const o of G) at.push(o.u - c.m.gateW / 2 - .86, o.u + c.m.gateW / 2 + .86); else { const n = Math.floor((x1 - x0) / 3); for (let i = 0; i < n; i++) at.push(mix(x0, x1, (i + .5) / n)); }
      for (const u of at) { if (u < x0 + .35 || u > x1 - .35) continue; const clash = s => ops.some(o => { const z = c.plan.size(o); return o.kind !== 'gate' && Math.abs(o.u - u) < z.w / 2 + .42 && o.v < 2.1; }); if (clash()) continue; const H = Math.min(1.75, h * .55); for (const s of [1, -1]) { g.set(M.E, .4, .2); g.with({ p: [u, 0, s * t / 2 - s * .03], r: [0, s > 0 ? -PI / 2 : PI / 2, 0] }, q => q.extrude([[0, -.4], [.92, -.4], [.80, 0], [.24, H], [.10, H + .1], [0, H + .1]], .46, { bevel: .015, bs: 1 })); } }
    },
    // bridge: arched ribs with bracing in the spandrels, lined deck, crossed rails between block posts
    archTop: -.62, pierW: .56, spring: -1.75, voussoirs: false, spanMat: M.F, railH: .44,
    spans(g, c) { DEFAULT.spans(g, c); const { w } = c; c.eachArch((zc, r, sy, hh) => { for (const s of [1, -1]) { const x = s * (w * .43 + .015), P = (z, y) => [x, y, zc + z], arc = K.sample(t => [Math.cos(t * PI) * r, sy + Math.sin(t * PI) * hh], 18), up = [s, 0, 0]; g.set(M.TRIM, .5); for (let i = 0; i < 18; i++) for (const [d, ww] of [[.03, .06], [.17, .03]]) { const e = q => { const a = q / 18 * PI; return P(Math.cos(a) * (r + d), sy + Math.sin(a) * (hh + d)); }; beam(g, e(i), e(i + 1), ww, .06, { up, caps: false }); }
      g.set(M.TRIM, .4, .3); const n = 8; for (let i = 0; i <= n; i++) { const z = mix(-r, r, i / n), y = sy + hh * Math.sqrt(Math.max(1 - (z / r) ** 2, 0)) + .17; if (y < -.32) { beam(g, P(z, y), P(z, -.22), .035, .03, { up, caps: false }); if (i !== n / 2) { const z2 = mix(-r, r, (i + (i < n / 2 ? 1 : -1)) / n); beam(g, P(z, y), P(z2, -.22), .03, .02, { up, caps: false }); } } } } }); },
    pier(g, c, z) { const { w, k, y1 } = c, wl = c.plan.land.water - (c.b?.e0 ?? 0); for (const s of [1, -1]) { g.set(M.H, .6); block(g, .22, -.1 - y1, k.pierW, [s * (w * .43 + .06), (-.1 + y1) / 2, z]); } g.set(M.H, .5); block(g, w * .86 + .42, .5, k.pierW + .24, [0, wl + .12, z]); g.set(M.C, .4, .4); block(g, w * .86 + .36, .06, k.pierW + .18, [0, wl + .39, z]); },
    rails(g, c) {
      const { L, w, k } = c, z0 = -.05, z1 = L - .12, zs = [z0, ...c.piers, z1], h = k.railH; for (const s of [1, -1]) { const x = s * (w / 2 - .08); g.set(M.TRIM, .5); beam(g, [x, h, z0], [x, h, z1], .10, .055); beam(g, [x, .03, z0], [x, .03, z1], .08, .05); g.set(M.C, .4, .4); block(g, .16, .2, z1 - z0 + .3, [x, -.14, (z0 + z1) / 2]);
        for (let i = 0; i < zs.length - 1; i++) { const a = zs[i] + .16, b = zs[i + 1] - .16, n = Math.max(1, Math.round((b - a) / .46)); g.set(M.TRIM, .4, .3); truss(g, a, b, .05, h - .02, n, 0, .042, { map: (q, y) => [x, y, q], up: [1, 0, 0] }); } for (const z of zs) post(g, .27, h + .32, [x, -.22, z], { cap: .07 }); }
    },
    landing(g, c) { const R = K.rng(c.seed + 5), { L, w } = c; g.set(M.C, .5); block(g, w + .1, .08, .16, [0, .0, L + .62]); for (let i = 0; i < 4; i++) { g.set(M.C, .3 + R() * .3, .5); g.with({ p: [R.range(-.4, .5) * w, .03, L + .95 + R() * .6], r: [0, R() * 3, 0] }, q => q.stone(R.range(.22, .42), .05, R.range(.18, .3), { planes: 9, seed: i })); } },
    turfOpt: { droop: .02, out: .02, drip: .1 }, cliffOpt: { w: [.75, 1.7], flare: .46, bevel: .02, round: .3, jit: 0, drop: .34, seed: 29, split: .55, jz: .28, out: .04, fit: 1.2 }, boulderOpt: { density: .85, s: [.42, .80], out: .72, seed: 8, make: (g, a) => { g.set(M.ROCK, g.tint, 1); g.stone(a * 1.2, a * .95, a, { planes: 10, seed: Math.floor(g.tint * 97), bevel: .03, round: .25 }); g.aux = 0; } },
    cliff(g, c, loop, y1) {
      DEFAULT.cliff(g, c, loop, y1); g.set(M.C, .5, .2); kerb(g, loop, { w: .24, h: .2, off: -.02, skip: (x, z) => c.onPath?.(x, z, .12) }); if (c.raised) return; K.quay(g, c, loop, { rows: 3, bh: .34, th: .36, out: .16, y: .24, cap: true, mat: M.H, capMat: M.H, len: [.8, 1.6], capLen: [.6, 1.1], r: .015, max: 8 });
      // mooring posts on the kerb
      let s = 3.2; for (const p of loop) { s += .3; if (s > 7.5 && !c.onPath?.(p.x, p.z, .8)) { s = 0; g.set(M.C, .6); g.with({ p: [p.x - p.nx * .06, .08, p.z - p.nz * .06] }, q => { q.lathe(K.fillet([[.02, 0], [.17, 0], [.17, .06], [.11, .08], [.11, .34], [.15, .36], [.15, .42], [.02, .42]], .012, 1), { seg: 16, vy: true, crease: 40 }); }); } }
    },
    rimTufts: null,
    dress(g, c) {
      const { land } = c; K.scatter(land, 1.25, 11, (x, z, d, f, R, isl) => { if (d > -.42 || f < .30 || c.onPath(x, z, .5) || R() < (isl ? .50 : .42)) return; const near = f < 1.1, s = R.range(.36, .60) * (near ? 1 : .85); shrub(g, [x, land.top(x, z) - .05, z], s, R, { n: 46, puff: .21, seg: 5 }); if (near && R() < .5) { const a = R() * TAU, q = s * .7; shrub(g, [x + Math.sin(a) * s * 1.2, land.top(x, z) - .05, z + Math.cos(a) * s * 1.2], q, R, { n: 34, puff: .24, seg: 5 }); } });
      K.scatter(land, 3.1, 23, (x, z, d, f, R, isl) => { if (d > -.75 || f < 1.0 || c.onPath(x, z, 1) || isl || R() < .5) return; shrub(g, [x, land.top(x, z) - .08, z], R.range(.7, .92), R, { n: 60, puff: .185, seg: 5 }); });
      K.scatter(land, .52, 3, (x, z, d, f, R) => { if (d > -.3 || f < .14 || c.onPath(x, z) || R() < .55) return; K.tuft(g, [x, land.top(x, z), z], R.range(.20, .34), 5, R, { w: .034, mat: M.CROP ?? M.J }); });
    },
    chimney(g, c, p, h) { post(g, .4, h, p); }, pinnacleMat: M.K,
  },
  glsl: {
    defines: `#define NAVY ${C('#13233f')}\n#define DEEP ${C('#1a3258')}\n#define BLUE ${C('#224472')}\n#define PALE ${C('#8899ae')}\n#define CHALK ${C('#e8e5e2')}`,
    lib: ENGRAVE + `
float gK,gY,gF,gS,gJ,gH,gD;
float wrp(float x,float w){return x-w*floor(x/w+.5);}
/// paper tone for a pencil value: 0 deepest blue, .3 the print's own blue, 1 chalk
vec3 tint(float v){return v<.12?mix(NAVY,DEEP,sat(v/.12)):v<.30?mix(DEEP,BLUE,(v-.12)/.18):v<.62?mix(BLUE,PALE,(v-.30)/.32):mix(PALE,CHALK,sat((v-.62)/.38));}
float hair(float d,float w){float f=min(fwidth(d),.05);return (1.-smoothstep(w,w+max(f,.003)*.85,abs(d)))*min(1.,(w*2.+f)/max(f*1.6,1e-4));}
/// distance to ruled joints: level courses, uprights staggered row by row. y: a value per stone
vec2 course(vec2 q,vec2 s){float r=floor(q.y/s.y),x=q.x/s.x+.5*mod(r,2.)+.22*hash11(r+4.);return vec2(min((.5-abs(fract(q.y/s.y)-.5))*s.y,(.5-abs(fract(x)-.5))*s.x),hash12(vec2(floor(x),r)));}
/// thin construction stroke from a to b, sagging by k
float stroke_(vec2 p,vec2 a,vec2 b,float k,float w){vec2 d=b-a;float L=length(d);d/=L;vec2 q=p-a;float t=dot(q,d)/L;if(t<0.||t>1.)return 0.;float e=dot(q,vec2(-d.y,d.x))-k*t*(1.-t)*4.;return (1.-smoothstep(w*.4,w,abs(e)))*(.45+.55*nz(vec2(t*L*3.,k*9.+a.x)))*smoothstep(0.,.05,t)*smoothstep(1.,.95,t);}
`,
    sky: `// the print itself: flat blue linen with a few construction lines ruled across it
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5)return BLUE*.8;vec2 q=skyQ(uv);q.x-=12.;q.x=wrp(q.x,48.);float w=uView.z*.85/uRes.y*max(uRes.y/900.,1.);float v=.285+.03*(vnt(vec2(q.x*.125,q.y*.22+3.))-.5);float a=0.;
 a+=stroke_(q,vec2(-.2,4.38),vec2(2.96,3.11),.03,w)*.55;a+=stroke_(q,vec2(5.8,3.95),vec2(13.6,1.5),-.12,w)*.55;a+=stroke_(q,vec2(9.4,6.0),vec2(13.8,4.85),.05,w)*.5;a+=stroke_(q,vec2(15.2,6.4),vec2(21.,4.9),.05,w)*.5;a+=stroke_(q,vec2(-22.,3.2),vec2(-15.,5.1),.08,w)*.5;a+=stroke_(q,vec2(18.,2.1),vec2(23.5,3.9),-.08,w)*.45;a+=stroke_(q,vec2(-15.6,2.6),vec2(-13.4,1.4),.02,w)*.45;
 // faint dry scuffs of cloud, drifting
 vec2 c=vec2(q.x+uTime*.01,q.y);float m=smoothstep(.55,.86,vnt(vec2(c.x*.25+5.,q.y*.5+1.)))*smoothstep(2.6,4.6,q.y)*smoothstep(-24.,-22.,q.x)*smoothstep(24.,22.,q.x);vec2 r=rot(-.34)*c;a+=m*smoothstep(.52,.80,vnt(r*vec2(1.1,15.)+vec2(0.,vnt(r*1.3)*3.))*.6+nz(r*vec2(3.,24.))*.4)*.055;
 return mix(tint(v),mix(PALE,CHALK,.4),sat(a*1.2));}`,
    surface: `
void facet(P p,float tilt,float per){vec3 n=normalize(cross(dFdx(p.w),dFdy(p.w)));if(dot(n,p.V)<0.)n=-n;vec3 h=normalize(vec3(-n.z,1e-4,n.x)+1e-5),t=cross(n,h);if(abs(n.y)>.93){h=vec3(.8,0.,.6);t=vec3(-.6,0.,.8);}float c=cos(tilt),s=sin(tilt);gK=dot(p.w,h*c+t*s)/per;gY=dot(p.w,t*c-h*s);}
void surface(P p,inout S s){vec3 w=p.w,l=p.l;gK=0.;gY=0.;gF=.5;gS=.14;gJ=0.;gH=.22;gD=2.2;s.alb=vec3(.5);
 // gF, gS: pencil value in light and in shade. gJ: ruled joints. gK, gY, gH: hatching across, along, strength
 if(p.m==M_WALL){if(p.gn.y>.6){gK=(l.x+l.z)/.06;gY=l.x*1.4;gF=.46;gS=.16;gJ=.0;}else{vec2 q=vec2(l.x+l.z,l.y);vec2 b=course(q,vec2(.56,.225));gJ=hair(b.x,.002)*.20*smoothstep(.15,.5,vnt(q*vec2(2.1,3.7)));gK=(l.y+.25*l.x)/.055;gY=l.x*1.1;gF=.58;gS=.155+.05*(b.y-.5);gH=.10;}}
 else if(p.m==M_D){gK=l.x/.055;gY=l.y*.8;gF=.68;gS=.23;gH=.30;}
 else if(p.m==M_E){vec2 q=tri2(w,p.gn);gK=q.x/.055;gY=q.y;gF=p.gn.y>.6?.40:.56;gS=.20;gH=.20;if(p.gn.y<.5)gJ=hair(fract((w.x-w.z)/1.7)-.5,.006)*.35;}
 else if(p.m==M_K){gK=(l.x+l.z*.7)/.06;gY=l.y*1.2;gF=.66;gS=.26;gH=.30;}
 else if(p.m==M_C){vec2 q=tri2(w,p.gn);gK=(q.x+q.y*.3)/.05;gY=q.y*2.;gF=p.gn.y>.6?.92:.62;gS=p.gn.y>.6?.50:.18;gH=p.gn.y>.6?.07:.18;if(p.aux>.3){gF*=.8;gS*=.8;}else if(p.aux>.1){gJ=-hair(fract(l.x/.56)-.5,.014)*.8;if(p.gn.y<.6){gF=.70;gS=.40;}else{gF=.84;gS=.52;}}}
 else if(p.m==M_TRIM){gF=1.;gS=.70;gH=.0;if(p.aux>.2){gF=.90;gS=.54;}}
 else if(p.m==M_F){vec2 q=tri2(w,p.gn);gK=(q.x+q.y)/.055;gY=q.x-q.y;gF=.48;gS=.13;gH=.16;}
 else if(p.m==M_H){vec2 q=abs(p.gn.y)>.6?w.xz:vec2(abs(p.gn.x)>abs(p.gn.z)?w.z:w.x,w.y);gK=(q.x*.25+q.y)/.055;gY=q.x;gF=.60;gS=.17;gH=.20;if(abs(p.gn.y)<.6){vec2 b=course(q,vec2(.62,.30));gJ=hair(b.x,.0025)*.34;}}
 else if(p.m==M_ROOF){vec2 q=vec2(p.gn.x*p.gn.x>p.gn.z*p.gn.z?w.z:w.x,w.y);gK=q.x/.055;gY=w.y;gF=.58;gS=.20;gH=.26;vec4 b=bricks(q,vec2(.34,.24),.1);gJ=hair(b.x,.003)*.3;}
 else if(p.m==M_WOOD){gK=(l.x+l.z)/.05;gY=l.y;gF=.40;gS=.09;gH=.12;}
 else if(p.m==M_PATH){gK=l.z/.05;gY=l.x;gF=.40;gS=.13;gH=.16;gJ=max(hair(fract(l.x/.38+.5)-.5,.010),hair(fract(l.z/.95)-.5,.004))*.62*step(.5,p.gn.y);if(length(l.xz)<1.6&&w.y>3.)gJ=0.;}
 else if(p.m==M_ROCK){facet(p,(p.tint-.5)*.5,.05);float h=fract(p.tint*7.31);gY*=.6;vec3 fq=normalize(cross(dFdx(w),dFdy(w)));float h2=hash12(floor(fq.xz*2.6+20.)+p.tint*91.);gF=mix(.40,.63,step(.58,h2));gS=mix(.13,.36,step(.62,h2));gH=.15;gD=1.8;if(p.aux>.5){gF=abs(fq.y)>.75?.46:mix(.40,.68,step(.45,h2));gS=mix(.15,.42,step(.55,h2));}else if(p.gn.y>.6)gF=.44;
  if(h<.24&&abs(p.gn.y)<.5&&p.aux<.5){vec3 fn=normalize(cross(dFdx(w),dFdy(w)));vec2 u=normalize(vec2(-fn.z,fn.x)+1e-5);vec2 b=course(vec2(dot(w.xz,u),w.y),vec2(.62,.27));gJ=hair(b.x,.0025)*.32;gF+=(b.y-.5)*.08;}gS-=.10*smoothstep(.5,0.,w.y-uWater);}
 else if(p.m==M_GROUND){gK=(w.x*.6+w.z)/.06;gY=w.x-w.z;float n=nz(w.xz*2.3)*.6+nz2(w.xz*7.)*.4;gF=.335+.20*(n-.5);gS=.12+.08*(n-.5);gH=.02;}
 else if(p.m==M_LEAF){float n=nz3(w*15.,p.gn);gK=0.;gH=0.;gF=.38+.75*(n-.5)-.10*p.aux;gS=.16+.42*(n-.5);}
 else if(p.m==M_J){gF=.95;gS=.60;gH=0.;}
 else if(p.m==M_FX){gF=.95;gS=.62;gH=0.;}
 else if(p.m==M_METAL){gF=.9;gS=.4;}
 else {gK=(l.x+l.z)/.05;gY=l.y;}
}`,
    shade: `
float lens(vec2 p,float on,float hmin,float hv){float r=floor(p.y),a=0.;for(int i=0;i<2;i++){float o=float(i)*.5;float x=p.x+hash11(r*2.+float(i)+11.)*9.,c=floor(x);vec2 h=hash22(vec2(c,r*2.+float(i)));if(h.y>on)continue;vec2 d=vec2(x-c-.5-(h.x-.5)*.3,fract(p.y)-.5-(fract(h.x*17.)-.5)*.3);float L=.12+.30*fract(h.x*7.3),s=.85+.15*sin(uTime*(.3+h.x*.5)+h.y*40.);float e=(1.-abs(d.x)/(L*s))*(hmin+hv*fract(h.x*29.))-abs(d.y+(vnt(vec2(x*7.,r+h.y*9.))-.5)*.20);a=max(a,smoothstep(0.,.06,e)*(.7+.3*fract(h.y*51.)));}return a;}
vec3 shade(P p,inout S s){
 if(p.m==M_WATER){vec2 w=p.w.xz,q=camQ(w),sh=shore(w);float hz=toHz(),se=max(p.V.y,.12),t=uTime,x=q.x,Y=q.y*se;
  float v=.262+.03*(vnt(vec2(x*.16+t*.01,Y*.3))-.5);v=mix(.06,v,smoothstep(.25,.7,p.sh));v-=.11*smoothstep(1.1,.1,sh.x)*step(.1,v);
  float a=0.;// lane of light at the left, then stray cuts
  float lane=exp(-sq((x+7.4)/3.4))*smoothstep(.0,.8,hz)*smoothstep(9.5,5.5,hz);vec2 lp=vec2(x*.55+t*.008,hz*5.4);v+=lens(lp,.85*lane,.13,.26)*.115;a=max(a,lens(vec2(x*.7+3.-t*.006,hz*3.6+.3),.055,.03,.10)*.75*smoothstep(.2,1.,hz));
  // ripples ringing the rocks: thin broken level strokes that thicken against the stone
  float n1=vnt(w*1.3+t*.04),n2=vnt(w*3.3-t*.05);float d=sh.x+(n1-.5)*.6;float near=smoothstep(1.9,.15,d);float k=(Y+(n1-.5)*.42+(n2-.5)*.10)/.12;float r=gouge(k,(x*.8+n1)*1.1-t*.03,.04+.20*near,clamp(dens(k)*.8,.05,.5));a=max(a,r*near*.46);
  // a few long wandering strokes further out
  float c=Y*1.1+x*.28*sin(x*.3)+(n1-.5)*1.3+(n2-.5)*.22;float e=abs(fract(c*.8+t*.01)-.5);a=max(a,(1.-smoothstep(.0,max(fwidth(c*.8)*.9,.004),e))*smoothstep(.66,.72,vnt(vec2(x*.9,Y*1.9)+9.))*smoothstep(3.0,1.6,sh.x)*smoothstep(.3,.8,sh.x)*.36);
  return mix(tint(v),mix(PALE,CHALK,.5),sat(a*1.25));}
 if(p.m==M_GLASS)return tint(p.aux>.8?.03:.5+.3*p.gn.y);
 float nl=dot(p.gn,uSun),lt=smoothstep(.0,.75,nl)*smoothstep(.25,.75,p.sh);float v=mix(gS,gF,lt);v+=.05*p.gn.y*(1.-lt);
 if(p.m==M_TRIM&&p.l.z<4.)v+=p.aux<.1?-.34*smoothstep(.78,.95,abs(p.l.y)):.22*smoothstep(.5,.85,abs(p.l.y))-.05;
 if(gH>0.){float h=engr(gK,gY,.5,dens(gK),gD*uRes.y/900.,false);v+=(h-.5)*gH*(.62+.6*lt);}
 v+=(nz(p.w.xz*5.+p.w.y*3.)-.5)*.06*step(.2,v);
 vec3 c=tint(sat(v));c=mix(c,gJ>0.?mix(PALE,CHALK,.35):DEEP,sat(abs(gJ)*1.5)*(.55+.45*vnt(p.w.xz*5.+p.w.y*7.)));return c;
}`,
    finish: `
float sg(vec2 p,vec4 s,float w){vec2 a=s.xy,b=s.zw-a,q=p-a;float h=sat(dot(q,b)/dot(b,b));return 1.-smoothstep(w*.55,w,length(q-b*h));}
float hatchIn(vec2 p,float w){return (1.-smoothstep(w*.3,w*.9,abs(fract((p.x-p.y)*30.)-.5)/30.*.7))*.62;}
/// inset drawing. p: 0..1.73 across, 0..1 up. returns line coverage
float drawing(vec2 p,float w){float a=0.;
 // left: section through a lighthouse, mirrored about its axis
 vec2 q=vec2(abs(p.x-.43),p.y);if(p.x<.80){
  const vec4 L[25]=vec4[25](vec4(.195,.115,.18,.19),vec4(.18,.19,.128,.55),vec4(0.,.115,.195,.115),vec4(.10,.145,.10,.55),vec4(.086,.145,.086,.55),vec4(0.,.145,.10,.145),vec4(0.,.345,.10,.345),vec4(0.,.36,.10,.36),vec4(0.,.55,.21,.55),vec4(0.,.565,.21,.565),vec4(.21,.55,.21,.565),vec4(.20,.565,.20,.66),vec4(.19,.565,.19,.66),vec4(.115,.61,.20,.61),vec4(.115,.635,.20,.635),vec4(.18,.55,.128,.49),vec4(.115,.565,.115,.67),vec4(.07,.565,.07,.67),vec4(0.,.67,.12,.67),vec4(0.,.655,.12,.655),vec4(.105,.67,.105,.795),vec4(.075,.67,.075,.795),vec4(.032,.67,.032,.795),vec4(0.,.80,.122,.80),vec4(0.,.735,.105,.735));
  for(int i=0;i<25;i++)a=max(a,sg(q,L[i],i<3||i==8||i==9||i==23?w*1.25:w*.8));
  for(int i=0;i<4;i++){float r=float(i)*.036+.008;vec2 c=vec2(q.x/max(r/.115,.05),p.y);float d=length(vec2(q.x*.115/max(r,.01),(p.y-.795)*(1.75-.5*q.x/.115)))-.115;if(p.y>.795)a=max(a,(1.-smoothstep(w*.5,w*1.1,abs(d)*r/.115))*.9);}
  a=max(a,1.-smoothstep(w*.5,w,abs(length(vec2(q.x,p.y-.905))-.018)));a=max(a,sg(q,vec4(0.,.92,0.,.955),w*.8));a=max(a,sg(q,vec4(0.,.145,0.,.92),w*.5)*.6);
  a=max(a,(1.-smoothstep(w*.5,w,abs(length(vec2(q.x*1.35,p.y-.735))-.042)))*.9);a=max(a,sg(q,vec4(0.,.70,.028,.735),w*.7));
  float in_=step(.10,q.x)*step(p.y,.55)*step(.12,p.y)*step(q.x,p.y<.19?.19:mix(.18,.128,(p.y-.19)/.36));a=max(a,in_*hatchIn(p,w));
  float gr=step(.19,q.x)*step(q.x,.335)*step(.13,p.y)*step(p.y,.19);a=max(a,gr*hatchIn(p,w)*.8);a=max(a,sg(q,vec4(.19,.19,.36,.19),w*.7)*.8);a=max(a,sg(q,vec4(.19,.13,.36,.13),w*.6)*.5);
  a=max(a,sg(p,vec4(.23,.075,.63,.075),w*.6)*.7);a=max(a,sg(q,vec4(.20,.11,.20,.062),w*.6)*.7);a=max(a,sg(p,vec4(.19,.75,.33,.75),w*.6)*.6);a=max(a,sg(p,vec4(.18,.345,.70,.345),w*.6)*.5);a=max(a,sg(p,vec4(.63,.27,.76,.27),w*.6)*.6);a=max(a,sg(p,vec4(.74,.13,.74,.285),w*.6)*.6);
  a=max(a,(1.-smoothstep(w*.5,w,abs(length(vec2(q.x,(p.y-.145)*.8))-.075)))*step(.145,p.y)*.35);
 }else{
  // right: a trestle with its braced towers, mirrored too
  q=vec2(abs(p.x-1.265),p.y);const vec4 T[25]=vec4[25](vec4(0.,.53,.365,.53),vec4(0.,.50,.365,.50),vec4(.365,.50,.365,.53),vec4(0.,.465,.12,.465),vec4(0.,.48,.12,.48),vec4(.135,.70,.17,.70),vec4(.135,.70,.13,.53),vec4(.17,.70,.178,.53),vec4(.115,.50,.107,.20),vec4(.185,.50,.20,.20),vec4(.10,.20,.215,.20),vec4(.09,.185,.225,.185),vec4(.09,.185,.10,.20),vec4(.225,.185,.215,.20),vec4(.08,.18,.235,.18),vec4(.08,.18,.08,.115),vec4(.235,.18,.235,.115),vec4(.08,.115,.235,.115),vec4(0.,.375,.112,.48),vec4(0.,.36,.112,.465),vec4(0.,.375,.107,.275),vec4(0.,.39,.107,.29),vec4(.365,.50,.33,.485),vec4(.13,.60,.175,.60),vec4(.185,.42,.20,.44));
  for(int i=0;i<25;i++)a=max(a,sg(q,T[i],i<3||(i>4&&i<18)?w*1.15:w*.8));
  float b=q.x-.33;if(q.x>.186&&q.x<.335){float y=.482-.085*sq(1.-(q.x-.186)/.149);a=max(a,1.-smoothstep(w*.5,w,abs(p.y-y)));}a=max(a,sg(q,vec4(.215,.445,.235,.50),w*.6)*.8);a=max(a,sg(q,vec4(.26,.465,.24,.50),w*.6)*.8);
  if(q.x>.108&&q.x<.2&&p.y>.20&&p.y<.50){float u=(q.x-mix(.107,.115,(p.y-.2)/.3))/.085,z=abs(fract(p.y*13.)-.5)*2.;a=max(a,(1.-smoothstep(.08,.30,abs(u-z)))*.6);}
  float gr=step(.08,q.x)*step(q.x,.235)*step(.115,p.y)*step(p.y,.18)+step(.08,abs(q.x-.157))*step(q.x,.345)*step(.12,p.y)*step(p.y,.172);a=max(a,gr*hatchIn(p,w)*.8);a=max(a,sg(q,vec4(.235,.175,.345,.175),w*.6)*.6);a=max(a,sg(q,vec4(0.,.175,.08,.175),w*.6)*.6);
  a=max(a,sg(q,vec4(0.,.65,.38,.65),w*.5)*.65);a=max(a,sg(q,vec4(.345,.53,.345,.675),w*.5)*.65);a=max(a,sg(q,vec4(0.,.052,.157,.052),w*.6)*.7);a=max(a,sg(q,vec4(.157,.105,.157,.04),w*.6)*.7);}
 return a;}
/// pencil outline w pixels wide, kept on the nearer side of every edge. x silhouette, y crease
vec2 rim(vec2 u,float w){vec2 t=w*uS/uRes;vec4 c=textureLod(tNor,u,0.);float z=c.w;vec2 r=vec2(0.);const vec2 D[4]=vec2[4](vec2(1,0),vec2(0,1),vec2(.7,.7),vec2(-.7,.7));for(int k=0;k<4;k++){vec4 a=textureLod(tNor,u+D[k]*t,0.),b=textureLod(tNor,u-D[k]*t,0.);float dd=(a.w+b.w-2.*z)/.2;r.x=max(r.x,smoothstep(.5,1.4,dd));r.y=max(r.y,step(abs(dd),2.)*smoothstep(.22,.7,1.-dot(a.xyz,b.xyz)));}return r;}
vec3 finish(vec2 uv){vec2 px=uv*uRes/uS,o=uS/uRes,h=1./uRes;int id=idAt(uv);vec4 i=idv(uv);float asp=uRes.x/uRes.y;bool sea=i.a>.9,sky_=isSky(uv);const vec2 J[4]=vec2[4](vec2(.125,.375),vec2(-.375,.125),vec2(.375,-.125),vec2(-.125,-.375));vec3 c=vec3(0.);for(int k=0;k<4;k++)c+=textureLod(tRaw,uv+J[k]*h,0.).rgb*.25;
 vec3 LINE=${S('#e6e5e4')};vec2 wb=(vec2(nz(px*.02),nz2(px*.02))-.5)*1.*o;bool thin=id==${M.TRIM}||id==${M.FX},leaf=id==${M.LEAF},gr=id==${M.GROUND};float m=0.;
 float tr=0.;for(int k=0;k<4;k++){int j=idAt(uv+vec2(k%2==0?1.:-1.,k<2?1.:-1.)*1.05*o);if(j==${M.TRIM}||j==${M.FX})tr+=1.;}
 if(!sky_&&!sea&&!thin&&tr<.5){for(int k=0;k<4;k++){vec2 e=rim(uv+wb+J[k]*h*2.4,leaf?.75:id==${M.ROCK}?1.:.58);m+=max(e.x,e.y*(leaf||gr?0.:.78))*.25;}float df=0.;for(int k=0;k<4;k++){int j=idAt(uv+vec2(k<2?1.:0.,k<2?0.:1.)*(k%2==0?.7:-.7)*o);if(j!=id&&j!=${M.TRIM})df+=1.;}m=max(m,smoothstep(.5,2.5,df)*.42);}
 // the pencil bears down and lets up along its way
 float gr0=texture(tGrain,px/1024.*1.9).r;m*=.72+.48*nz(px*.045+7.)-.30*smoothstep(.55,.9,gr0);c=mix(c,LINE,sat(m)*.90);
 // horizon ruled across the sheet with a tick
 if(sky_||sea){float hy=abs(uv.y-uView.y)/o.y;float hl=(1.-smoothstep(.2,.75,hy))*(.30+.35*nz(vec2(px.x*.03,3.)));vec2 tk=vec2((uv.x-.5)*asp-.31,uv.y-uView.y)*900.;float x_=max(1.-smoothstep(.5,1.3,abs(tk.x-tk.y)),1.-smoothstep(.5,1.3,abs(tk.x+tk.y)))*step(max(abs(tk.x),abs(tk.y)),2.8);c=mix(c,LINE,max(hl,x_*.8)*(asp>0.?1.:0.));}
 // inset sheet: centred under a square view, tucked into the left corner of a wide one. the castle always stays in front
 bool wide=asp>1.18;float ch=wide?.140:.154,cw=ch*1.727;vec2 cc=wide?vec2(-.5*asp+.026+cw*.5,.024+ch*.5):vec2(.018,.092);vec2 u=vec2((uv.x-.5)*asp,uv.y)-cc;
 if(sky_||sea){vec2 d=abs(u)-vec2(cw,ch)*.5;float od=max(d.x,d.y);vec2 ds=abs(u-vec2(.004,-.005))-vec2(cw,ch)*.5;float sd=length(max(ds,0.))+min(max(ds.x,ds.y),0.);if(od>0.)c*=1.-.55*smoothstep(.007,-.004,sd);else{float w=1./900.;c=${S('#214572')}*(.985+.03*nz(px*.05));float ln=drawing((u+vec2(cw,ch)*.5)/ch,max(w*.66,.8/uRes.y)/ch);float jit=.70+.40*nz(px*.22);c=mix(c,LINE,sat(ln*jit)*.84);c=mix(c,LINE,(1.-smoothstep(.3,.9,abs(od+.0012)*900.))*.62);}}
 // linen weave, stains and scuffed edges
 float th=texture(tGrain,px*vec2(.05,1.5)/1024.).r-.5,tv=texture(tGrain,px.yx*vec2(.045,1.5)/1024.+.37).r-.5,gn=texture(tGrain,px/1024.*2.3+.11).r-.5;float big=nz(px*.012)-.5;float lu=luma(c);c*=1.+.07*th+.08*tv+.10*gn+.07*big;
 vec2 e=min(uv,1.-uv)*vec2(asp,1.);float ed=min(e.x,e.y);float sc=smoothstep(.09,.0,ed+(nz(px*.03)-.5)*.09)*smoothstep(.25,.85,texture(tGrain,px/1024.*.6).r*.6+nz(px*.12)*.5);c=mix(c,${S('#4f6f99')},sc*.34);c+=smoothstep(.72,.95,texture(tGrain,px/1024.*1.9+.51).r)*.03;
 return c;}`,
  },
});
