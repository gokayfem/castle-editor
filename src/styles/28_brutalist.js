import { C, S } from '../render/common.glsl.js';
import { defineStyle } from '../kit/parts.js';
import { sideFrame } from '../kit/annex.js';
import * as K from '../kit/lib.js';
import { carve } from '../core/mesher.js';
import { faceAt, facetBody, faceFrame, prism } from './_gf_lib.js';
import { STORM } from './_gf_storm.js';
const { M, TAU, PI, clamp, mix, rng } = K;
// materials: WALL and TRIM board-marked concrete, PATH bridge deck, A paving plates, GROUND grit, ROCK cast cliff panels, B natural rock, C rubble,
// D dark recesses, GLASS glazing, METAL rails and mullions

const WAIST = .687, SLOT = .17;
/** Half width of the shaft at height v: wide foot, narrow waist, flared head. */
const half = c => { const k = c.R / 1.35, y = c.H * WAIST; return v => k * (v < y ? mix(1.47, .98, v / y) : mix(.98, 1.295, (v - y) / (c.H - y))); };
const box = (g, w, h, d, p, o = {}) => g.with({ p, r: o.rot || [0, 0, 0] }, q => q.box(w, h, d, { r: o.r ?? .014, div: [Math.ceil(w / 1.2), 0, 0], loc: p, ...o }));
const sideOf = s => ((faceAt(s * TAU, 4)[0] % 4) + 4) % 4;
/** Square slab with a sunken panel and a deep L-shaped groove in its top. s half side */
function capSlab(g, s, y0, y1, o = {}) {
  const k = s / 1.195, a = [-.74 * k, .67 * k], b = [-.41 * k, .79 * k], gw = .13 * k, h = y1 - y0, fl = y1 - Math.min(.5, h * .75); g.set(M.TRIM, .5);
  const hole = [[a[0], b[0]], [a[1], b[0]], [a[1], b[1]], [a[0], b[1]]].map(([x, z]) => [x, -z]).reverse(); // extruded along +y below: x stays, z = -y
  g.with({ p: [0, (y0 + y1) / 2, 0], r: [-PI / 2, 0, 0] }, q => q.extrude([[-s, -s], [s, -s], [s, s], [-s, s]], h, { bevel: .014, bs: 1, crease: 30, holes: [hole] }));
  g.set(M.D, .3); box(g, a[1] - a[0], .1, b[1] - b[0], [(a[0] + a[1]) / 2, fl - .05, (b[0] + b[1]) / 2], { r: .002 });
  // the panel leaves the groove open along two sides, except at the ends of the L
  g.set(M.TRIM, .5, .25); const P = [[a[0] + gw, b[0] + gw], [a[1] - .05 * k, b[0] + gw], [a[1] - .05 * k, b[0]], [a[1] + .01, b[0]], [a[1] + .01, b[1] + .01], [a[0] - .01, b[1] + .01], [a[0] - .01, .05 * k], [a[0] + gw, .05 * k]]; g.with({ p: [0, (fl + y1 - .055) / 2 - .02, 0], r: [-PI / 2, 0, 0] }, q => q.extrude(P.map(([x, z]) => [x, -z]).reverse(), y1 - .055 - fl + .04, { bevel: .008, bs: 1, crease: 30 }));
}
/** Recessed glazed band under a floating slab. */
function clerestory(g, s, y0, y1, n) {
  g.set(M.GLASS, .5); prism(g, s, y0, y1, { bevel: .004 }); for (let f = 0; f < 4; f++) g.with({ r: [0, f * PI / 2, 0] }, q => { for (let i = 0; i <= n; i++) { const e = i === 0 || i === n; q.set(M.METAL, e ? .2 : .5); if (i < n || !e) box(q, e ? .09 : .024, y1 - y0, e ? .09 : .05, [(i / n * 2 - 1) * (s - (e ? .02 : 0)), (y0 + y1) / 2, s + (e ? -.02 : .015)], { r: .004 }); } q.set(M.METAL, .3); box(q, s * 2, .04, .04, [0, y0 + .02, s + .01], { r: .004 }); });
}
const topPart = (g, s, k, y, H) => { const a = y + H * .42; clerestory(g, s * .775, y - .1, a + .02, Math.max(3, Math.round(6 * k))); capSlab(g, s * .925, a, y + H); };

export default defineStyle({
  id: 'brutalist', n: 28, name: 'Brutalist concrete', blurb: 'Board-marked concrete towers, slabs and broken rock on a slate sea, under a storm sky with a small red sun.', accent: '#ff5a4e', chrome: { bg: '#26282d', ink: '#d8d3cc', hi: '#d5474e' },
  horizon: 16.888, shoreline: 1.11,
  sun: { az: -122, el: 35, color: '#fff1e2', int: 1, soft: .0012 }, amb: { sky: '#ffffff', gnd: '#ffffff', k: 1 }, exposure: 1, tone: 'none',
  post: { ao: { r: 1.1, k: 1.0, tint: '#050506' }, bloom: .10, bloomTh: .8 },
  land: { rough: 0, dome: 0, wob: .16, wf: .30, water: -2.3, tm: 2.72, reach: 0, back: 0, islet: [2.6, 2.45] },
  metrics: { towerR: 1.35, towerH: 7.18, roofH: 1.2, wallH: 3.6, wallT: 1.05, gateW: 3.1, gateH: 3.34, gateT: 1.7, gatePad: .5, bridgeW: 1.95, towerTop: .3, parapet: .45, gate: { w: 2.12, h: 2.45, shape: 'rect' }, win: { w: .46, h: .82, shape: 'rect' }, slit: { w: .17, h: .5, shape: 'rect' }, door: { w: .95, h: 1.75, shape: 'rect' } },
  kit: {
    prof: () => 1, drumH: 0, eave: 1, corbels: null, parapet: null, drum: null, finial: null, flag: null, niche: null, stringcourse: false, pilasters: false,
    // ---- tower
    towerBody(g, c) {
      const { R, H } = c, k = R / 1.35, ap = half(c), y = H * WAIST, sw = SLOT * Math.sqrt(k), low = y * .455, near = (f, x, v0, v1) => c.ops.some(q => { const z = c.plan.size(q); return sideOf(q.s) === f && Math.abs(Math.tan(faceAt(q.s * TAU, 4)[1]) * ap(q.v) - x) < z.w / 2 + .4 && q.v < v1 + .12 && q.v + z.h > v0 - .12; });
      // built-in windows: one high on every face, one at the waist over the full-height slots
      const own = []; for (let f = 0; f < 4; f++) { const v = H - .86; if (!near(f, 0, v, v + .66)) own.push({ s: f / 4, v, w: .36 * k, h: .62, splay: .5 }); if (f % 2 && !near(f, 0, y, y + .62)) own.push({ s: f / 4, v: y + .02, w: .46 * k, h: .62 }); }
      const slot = [0, 1, 2, 3].map(f => f % 2 ? y - .03 : low), at = [.13, .26].map(x => x * k), cc = { ...c, plan: { size: q => q.id ? c.plan.size(q) : { w: q.w, h: q.h, shape: 'rect' } }, ops: [...c.ops, ...own] };
      facetBody(g, cc, { n: 4, ap, rad: (a, v) => ap(v) / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))), bands: [y, low, y - .03], corners: [.5], th: .62, step: .5, vstep: .7, round: .012, opRound: .006, top: H,
        spansU: [0, 1, 2, 3, 4].flatMap(f => [-1, 1].map(s => { const m = f * TAU / 4 * R, a = m + s * at[0], b = m + s * at[1]; return [Math.min(a, b), Math.max(a, b), .022]; })),
        extra: (u, v, w, d, a) => { const [f, e] = faceAt(a, 4), x = Math.abs(ap(v) * Math.tan(e)), F = ((f % 4) + 4) % 4; let q = Math.max(x - sw, v - slot[F]); d = Math.max(d, -q * .85); if (F % 2 === 0) { q = Math.max(x - sw * 1.25, v - y + .03, (R - .15) - w); d = Math.max(d, -q * .85); } return d; } });
      // inner core seen at the back of the slots and windows
      g.set(M.D, .5); const t = .5 * k; g.with({ p: [0, 0, 0] }, q => { const n = 12, V = []; for (let i = 0; i <= n; i++) { const v = mix(-.4, H - .06, i / n); V.push([Math.max(ap(v) - t, .1), v]); } for (let f = 0; f < 4; f++) q.with({ r: [0, f * PI / 2, 0] }, z => { const b = z.count; for (const [s, v] of V) for (const e of [-1, 1]) z.v([e * s, v, s], [0, 0, 1], [e * s, v, 0]); for (let i = 0; i < n; i++) z.quad(b + i * 2, b + i * 2 + 1, b + i * 2 + 3, b + i * 2 + 2); }); });
      // things inside the slots: ledges, a glazed box
      for (let f = 0; f < 4; f++) g.with({ r: [0, f * PI / 2, 0] }, q => { const v = low + .02, z = ap(v); if (f % 2) { q.set(M.TRIM, .8); box(q, sw * 2 + .02, .05, .34, [0, v - .3, z - .17], { r: .006 }); q.set(M.GLASS, .3); box(q, sw * 2, .34, .1, [0, v, z - .16], { r: .004 }); q.set(M.METAL, .5); for (const e of [-.05, .06]) box(q, .02, .36, .03, [e, v, z - .1], { r: .003 }); q.set(M.TRIM, .8); for (const e of [.14, .46]) box(q, sw * 1.2, .035, .2, [sw * .4, y - .6 - e, ap(y - .6) - .2], { r: .004 }); } else { q.set(M.TRIM, .7); box(q, sw * 2 + .02, .07, .3, [0, v - .28, z - .2], { r: .006 }); } });
      for (const q of cc.ops) { const z = cc.plan.size(q); g.with(faceFrame(cc, q, { n: 4, ap }, -.3), w => { w.set(M.GLASS, .4); K.pane(w, { shape: z.shape, w: z.w * 1.25, h: z.h * 1.1 }); if (!q.id) { w.set(M.METAL, .5); box(w, .03, z.h * 1.1, .05, [z.w * .12, z.h / 2, .02], { r: .004 }); } }); }
      // thin balcony slab at the waist
      if (c.idx % 2 === 0 && !near(3, 0, y - .3, y)) g.with({ r: [0, -PI / 2, 0] }, q => { q.set(M.TRIM, .8); q.with({ p: [0, y - .06, ap(y) + .26] }, z => z.box(1.52 * k, .11, .74, { r: .012, loc: [0, y, 0], warp: s => { s[1] += s[1] < 0 ? .055 * clamp((s[2] + .1) / .4) : 0; } })); });
      g.set(M.TRIM, .3, .6); box(g, (ap(H) - .2) * 2, .06, (ap(H) - .2) * 2, [0, H - .09, 0], { r: .004 });
    },
    towerTop(g, c) { const k = c.R / 1.35; topPart(g, 1.295 * k, k, c.H, c.m.roofH * c.kk); },
    roof(g, c) { const s = c.R * 1.05; topPart(g, s, s / 1.295, c.H + (c.k.drumH || 0), c.m.roofH * c.kk); },
    // ---- wall: flush lit slab, gutter, thin back parapet, fins at the gate
    battlement(g, c, a, b, s) {
      const { h, t } = c, L = b - a, x = (a + b) / 2; if (s > 0) { g.set(M.WALL, .5); box(g, L, .5, .70, [x, h - .25, t / 2 - .338], { r: .012 }); g.set(M.D, .8); box(g, L, .06, t * .5, [x, h - .27, -t * .28], { r: .002 }); const n = Math.max(1, Math.round(L / 4)); if (!c.overGate) for (let i = 0; i <= n; i++) { const u = clamp(a + i * L / n, a + .06, b - .06); fin(g, u, h, t); } }
      else { g.set(M.WALL, .6); box(g, L, .5, .11, [x, h - .22, -t / 2 + .043], { r: .012 }); }
    },
    wallDeco(g, c) { for (const o of c.ops) if (o.kind !== 'gate' && !o.id) continue; },
    winTrim: null, winSplay: 0,
    winFill(g, c) { const z = c.m.win, d = (c.t || .34) / 2; for (const s of [1, -1]) g.with({ p: [0, 0, s * Math.max(d - .3, 0)], r: [0, s < 0 ? PI : 0, 0] }, q => { q.set(M.GLASS, .2); K.pane(q, { ...z, w: z.w * 1.08, h: z.h * 1.04 }); q.set(M.METAL, .3); if (z.w > .3) box(q, .025, z.h, .04, [z.w * .18, z.h / 2, .02], { r: .004 }); if (z.w > .9) box(q, .025, z.h, .04, [-z.w * .22, z.h / 2, .02], { r: .004 }); }); },
    hallWinTrim: null, hallWinFill(g, c) { const z = c.m.win; g.set(M.GLASS, .4); K.pane(g, { ...z, w: z.w * 1.05, h: z.h * 1.03 }); g.set(M.METAL, .3); const n = Math.max(2, Math.round(z.w / .3)); for (let i = 1; i < n; i++) box(g, .025, z.h, .04, [(i / n - .5) * z.w, z.h / 2, .02], { r: .004 }); },
    gatehouse(g, c, o) { // a plain frame standing out from the wall; the wall head runs on above it
      const { m } = c, w = m.gateW, T = m.gateT, H = Math.min(m.gateH - .3, c.h - .42), z = m.gate; g.set(M.WALL, .95);
      carve(g, { aux: () => 0, u0: o.u - w / 2, u1: o.u + w / 2, v0: -.5, v1: H, w0: -T / 2, w1: T / 2, step: .7, vstep: .7, fine: .05, round: .012, openings: [{ u: o.u, v: -.6, w: z.w, h: z.h + .6, shape: z.shape, round: .008 }], map: (u, v, q) => [u, v, q], loc: (u, v, q) => [u, v, q] }); g.set(M.PATH, .5); box(g, z.w - .01, .1, T + .3, [o.u, -.01, 0], { r: .006, loc: [0, 0, 0] });
      for (const s of [1, -1]) c.k.battlement(g, { ...c, overGate: true }, o.u - w / 2 + .1, o.u + w / 2 - .1, s);
    },
    gateTrim: null, gateFill: null,
    // ---- bridge: flat slab between solid parapets, one wall-like pier, a curved haunch at the bank
    arches: 1, spans(g, c) {
      const { L, w, y1 } = c, zp = clamp(L * .33, 1.4, 4.2), up = -.62; c.zp = zp; c.piers = [zp]; const P = [[-.6, -.25], [-.6, -1.75], [.15, -1.75]]; const a = .15, b = zp - .3; for (let i = 1; i <= 10; i++) { const t = i / 11; P.push([mix(a, b, t), mix(-1.75, -1.5, t) + (up + 1.62) * Math.sin(t * PI) ** .62]); } P.push([b, -1.5], [zp + .3, -1.5]);
      const e = Math.min(2.9, (L - zp) * .6); for (let i = 1; i <= 8; i++) { const t = i / 8; P.push([zp + .3 + e * t, mix(-1.25, up, 1 - (1 - t) ** 2.2)]); } P.push([L + .5, up], [L + .5, -.25]); g.set(M.WALL, .5); g.with({ r: [0, -PI / 2, 0] }, q => q.extrude(P, w * .74, { bevel: .014, bs: 1, crease: 25 }));
      g.set(M.WALL, .6); box(g, w + .02, -.4 - y1, .72, [0, (-.4 + y1) / 2, zp], { r: .016, div: [2, 5, 1] });
    },
    deck(g, c) { const { L, w } = c; g.set(M.PATH, .5); g.with({ p: [0, -.17, L / 2 - .2] }, q => q.box(w - .02, .4, L + 1.7, { r: .012, div: [1, 0, 10], loc: [0, 0, L / 2] })); },
    rails(g, c) {
      const { L, w } = c, z0 = .1, z1 = L - .15; for (const s of [1, -1]) { const x = s * (w / 2 - .07); g.set(M.TRIM, .6); g.with({ p: [x, -.06, (z0 + z1) / 2] }, q => q.box(.16, .76, z1 - z0, { r: .014, div: [0, 0, 8], loc: [x, 0, L / 2] })); box(g, .24, .52, .44, [x, .15, z1 - .1], { r: .014 });
        g.set(M.METAL, .5); const a = Math.min(c.zp + 1.2, L * .5), n = Math.max(2, Math.round((z1 - a) / .55)); g.tube([[x + s * .02, .42, a], [x + s * .02, .42, z1 - .3]], .014, { seg: 5, sub: 1 }); for (let i = 0; i <= n; i++) box(g, .018, .09, .018, [x + s * .02, .37, mix(a, z1 - .3, i / n)], { r: .003 }); }
    },
    landing(g, c) { const { L, w } = c; g.set(M.PATH, .7); box(g, w - .1, .12, 1.0, [0, -.0, L + .55], { r: .014 }); g.set(M.A, .3); box(g, w * .9, .1, .8, [-.05, -.02, L + 1.35], { r: .014, rot: [.03, .04, 0] }); },
    // ---- island: smooth concrete rim over leaning cast panels, broken rock at the waterline
    island(g, c) { const { k, land } = c, y1 = land.water - .7; K.turf(g, land, { mat: M.GROUND, y: () => 0, lip: false, step: .4 }); K.skirt(g, land, y1, { flare: .1 }); for (const loop of land.rim(0, .22)) { rim(g, loop); k.cliff(g, c, loop, y1); } },
    terrace(g, c, y1) { const { land } = c; K.turf(g, land, { mat: M.GROUND, y: () => 0, lip: false, step: .3 }); K.skirt(g, land, y1); for (const loop of land.rim(0, .22)) { rim(g, loop); panels(g, loop, { y0: -.42, y1, lean: .12, out: .04, seed: 9 }); } },
    cliff(g, c, loop, y1) {
      const { land } = c; panels(g, loop, { y0: -.46, y1, lean: .35, out: .03, seed: 5 });
      g.set(M.B, .5); K.boulders(g, loop, { y: land.water + .02, density: .66, s: [.50, .95], out: .74, seed: 33, make: (z, s, i, r) => { g.tint = r(); z.stone(s * 1.12, s * .92, s, { planes: 9, seed: i * 3 + 7, bevel: .028, round: .25, jit: .05 }); } });
      for (const r of K.quayRuns(c, loop, { end: .35 })) blockQuay(g, r);
    },
    rimTufts: null,
    dress(g, c) {
      const { land, plan } = c, R = c.rng, Y = (x, z) => land.lift(x, z), ok = (x, z, m = .2) => land.d(x, z) < -m;
      // paving plates around every tower foot
      for (const t of plan.s.towers) { const k = plan.tr(t) / 1.35, a = 1.47 * k, y = t.y || 0; for (let f = 0; f < 4; f++) g.with({ p: [t.x, y, t.z], r: [0, f * PI / 2, 0] }, q => { const L = a * 2 + .62, n = Math.max(2, Math.round(L / 1.15)), w = L / n; for (let i = 0; i < n; i++) { const x = -a + (i + .5) * w - .0, h = K.hash(i, f, 3), W = .62 + .12 * h, fx = x * Math.cos(f * PI / 2) + (a + W / 2) * Math.sin(f * PI / 2), fz = -x * Math.sin(f * PI / 2) + (a + W / 2) * Math.cos(f * PI / 2); if (!ok(t.x + fx, t.z + fz, .45)) continue; q.set(M.A, h); box(q, w - .012, .1, W, [x, -.040 + h * .008, a + W / 2 - .03], { r: .006 }); } }); }
      // ragged rocks, each a cluster of broken pieces
      const crag = (x, z, s, r, m = M.B) => { const y = Y(x, z), n = 8; for (let i = 0; i < n; i++) { const a = r() * TAU, q = i ? s * r.range(.35, .85) : 0, k = s * (i ? r.range(.26, .55) : .85); g.set(m, r.range(.2, 1)); g.with({ p: [x + Math.sin(a) * q, y + k * (i ? r.range(.2, 1.1) : .42), z + Math.cos(a) * q], r: [r.range(-.3, .3), r() * TAU, r.range(-.3, .3)] }, v => v.stone(k * r.range(.85, 1.1), k * r.range(.75, 1.05), k * r.range(.7, .95), { planes: i ? 10 : 17, seed: r() * 99, bevel: k * .04, round: .2, jit: k * .34 })); } for (let i = 0; i < 12; i++) { const a = r() * TAU, q = s * r.range(.9, 1.9), k = r.range(.03, .075); g.set(M.C, r()); g.with({ p: [x + Math.sin(a) * q, y + k * .4, z + Math.cos(a) * q], r: [0, r() * TAU, 0] }, v => v.stone(k * 1.2, k * .8, k, { planes: 10, seed: r() * 99, bevel: .008, round: .4 })); } };
      K.scatter(land, 2.05, 6, (x, z, d, f, r, isl) => { if (d > -.45 || f < .55 || c.onPath(x, z, .5) || r() > (isl ? .5 : .55)) return; crag(x, z, r.range(.26, .50) * (d > -1.1 ? 1.35 : 1), r); });
      // gravel: small stones in drifts, thickest near the rim
      K.scatter(land, .082, 3, (x, z, d, f, r) => { const drift = K.fbm2(x * .55 + 20, z * .55 + 4, 3); if (d > -.05 || f < .12 || c.onPath(x, z, -.1) || r() > .11 + clamp((drift - .33) * 6) * .78) return; const k = r.range(.018, .054) * (r() < .09 ? 2.1 : 1); g.set(M.C, r()); g.with({ p: [x, Y(x, z) - k * .2, z], r: [r.range(-.3, .3), r() * TAU, r.range(-.3, .3)] }, v => pebble(v, k, r)); });
      // pale broken slabs where the bridge lands
      for (const s of land.islets) { const at = (a, b) => [s.x + s.dx * a + s.dz * b, s.z + s.dz * a - s.dx * b]; for (let i = 0; i < 11; i++) { const [x, z] = at(R.range(-.75, .15), -R.range(.2, 1.15)), k = R.range(.16, .36); if (!ok(x, z, .4)) continue; g.set(M.C, R.range(.8, 1), 1); g.with({ p: [x, Y(x, z) + .06 + .1 * R(), z], r: [R.range(-.16, .16), R() * TAU, R.range(-.16, .16)] }, v => v.stone(k * 1.35, k * .30, k * .9, { planes: 14, seed: R() * 99, bevel: .014, round: .25 })); } }
    },
    // ---- buildings
    quoins: false, plinth: false,
    hallTrim(g, c) { const { W, D, H, lean, rise } = c; for (let i = 0; i < 4; i++) { if (lean && i === 2) continue; const L = i % 2 ? D : W, cut = c.ops.filter(q => Math.floor(q.s) === i).map(q => { const z = c.plan.size(q); return [(q.s - i - .5) * L, z.w / 2 + .14, q.kind === 'door' ? -1 : q.v, q.v + z.h, z]; }), n = Math.max(2, Math.round(L / 1.35)); g.with(sideFrame(c, i), q => {
        for (let j = 0; j <= n; j++) { const e = j === 0 || j === n, x = (j / n - .5) * (L - .24); if (!e && cut.some(k => Math.abs(k[0] - x) < k[1] + .12)) continue; q.set(M.WALL, K.hash(j, i)); q.with({ p: [x, H / 2 - .2, .06] }, z => z.box(.24, H + .4, .3, { r: .012, div: [0, 3, 0], loc: [j, H / 2, i], warp: s => { s[2] += s[2] > 0 ? .16 * clamp(-s[1] / H + .5) : 0; } })); }
        for (const [x, , a, b, z] of cut) if (a >= 0) { q.set(M.TRIM, .6); box(q, z.w + .34, .1, .36, [x, b + .07, .12], { r: .01 }); box(q, z.w + .24, .08, .2, [x, a - .05, .06], { r: .01 }); }
        if (!rise || i % 2 === 0) { q.set(M.TRIM, .5); box(q, L + .3, .22, .34, [0, H - .02, .02], { r: .012 }); } }); } },
    door(g, c) { const z = c.m.gate; g.set(M.TRIM, .5); for (const s of [-1, 1]) box(g, .2, z.h + .1, .36, [s * (z.w / 2 + .1), z.h / 2, .06], { r: .012 }); box(g, z.w + .7, .22, .8, [0, z.h + .16, .26], { r: .012 }); g.set(M.D, .6); box(g, z.w, z.h, .06, [0, z.h / 2, -.2], { r: .004 }); g.set(M.METAL, .5); for (const x of [-.18, .02, .3]) box(g, .02, z.h, .03, [x * z.w, z.h / 2, -.16], { r: .003 }); g.set(M.PATH, .6); box(g, z.w + .6, .14, .7, [0, .01, .32], { r: .012 }); },
    /** Top-heavy roof block over a strip of shadow, folded into deep concrete ribs. */
    gable(g, c, o) {
      const y0 = o.y + (o.small ? 0 : .12), y1 = o.y + o.rise + .08, h = y1 - y0, d = o.D / 2, L = o.L / 2 + .16, out = o.small ? .08 : .34, a = d * .86; if (o.small) { g.set(M.TRIM, .5); box(g, o.L + .1, .14, o.D + .16, [0, o.y + .04, 0], {}); return; }
      const S_ = [[-d - .02, y0], [-d - out, y0 + h * .42], [-a, y1], [a, y1], [d + out, y0 + h * .42], [d + .02, y0]]; g.set(M.TRIM, .5); g.with({ r: [0, PI / 2, 0] }, q => q.extrude(S_.map(([z, y]) => [-z, y]).reverse(), L * 2, { bevel: .014, bs: 1, crease: 25 }));
      const n = Math.max(3, Math.round(L * 2 / .62)); for (const s of [1, -1]) for (let i = 0; i <= n; i++) { const x = (i / n - .5) * (L * 2 - .16); g.set(M.WALL, K.hash(i, 4)); const Q = [[d - .1, y0 + .02], [d + out + .10, y0 + h * .40], [d + out + .10, y0 + h * .52], [a, y1 + .10], [a - .3, y1 + .10], [a - .3, y0 + .02]]; g.with({ p: [x, 0, 0], r: [0, s > 0 ? -PI / 2 : PI / 2, 0] }, q => q.extrude(Q, .12, { bevel: .01, bs: 1, crease: 25 })); }
      g.set(M.D, .6); box(g, L * 2 - .3, .16, o.D - .1, [0, y0 - .06, 0], { r: .004 }); if (c.kind !== 'chapel') { g.set(M.TRIM, .7); const w = Math.min(a * 1.1, 1.3); g.with({ p: [L * .3, y1 + .06, 0] }, q => { q.set(M.GLASS, .4); prism(q, [w * .7, w * .42], 0, .22, { bevel: .004 }); q.set(M.TRIM, .6); prism(q, [w * .82, w * .54], .2, .44, { bevel: .012 }); }); }
    },
    ridge: null, chimney(g, c, p, h) { g.set(M.WALL, .6); g.with({ p: [p[0], 0, p[2]] }, q => { prism(q, [.2, .3], p[1], p[1] + h + .1, { bevel: .012 }); q.set(M.D, .3); prism(q, [.13, .22], p[1] + h, p[1] + h + .115, { bevel: .004 }); }); }, dormer: null,
    leanRoof(g, c) { const { W, D, H, rise } = c; g.set(M.TRIM, .5); g.with({ r: [0, -PI / 2, 0] }, q => q.extrude([[D / 2 + .4, H + .02], [D / 2 + .4, H + .24], [-D / 2 + .02, H + rise + .14], [-D / 2 + .02, H - .1], [D / 2 - .1, H - .1]], W + .3, { bevel: .014, bs: 1, crease: 25 })); const n = Math.max(2, Math.round(W / .8)); for (let i = 0; i <= n; i++) { g.set(M.WALL, .5); g.with({ p: [(i / n - .5) * (W + .1), 0, 0], r: [0, -PI / 2, 0] }, q => q.extrude([[D / 2 + .46, H - .04], [D / 2 + .46, H + .32], [-D / 2 + .02, H + rise + .24], [-D / 2 + .02, H + rise]], .1, { bevel: .01, bs: 1, crease: 25 })); } },
    turret(g, c, x, z, y, r = .56) { const s = r * .86; g.with({ p: [x, 0, z] }, q => { q.set(M.WALL, .5); prism(q, s, y - 1.2, y + .5, { tp: -.16, bevel: .014 }); topPart(q, s * 1.18, .5, y + .5, .9); }); },
    keepTop(g, c) { const { W, D, H } = c, s = Math.min(W, D) / 2; g.set(M.TRIM, .4, .4); box(g, W - .1, .1, D - .1, [0, H - .02, 0], {}); g.set(M.WALL, .5); for (const [x, z, a, b] of [[0, 1, W + .3, .22], [0, -1, W + .3, .22], [1, 0, .22, D - .1], [-1, 0, .22, D - .1]]) box(g, a, .5, b, [x * (W / 2 + .04), H + .2, z * (D / 2 + .04)], { r: .014 }); clerestory(g, s * .7, H, H + .85, 6); capSlab(g, s * .98, H + .8, H + 1.6); g.set(M.WALL, .6); g.with({ p: [W * .34, 0, -D * .34] }, q => { prism(q, [.34, .42], H, H + 2.7, { bevel: .014 }); q.set(M.D, .5); prism(q, [.24, .32], H + 2.6, H + 2.715, { bevel: .004 }); }); },
    fleche(g, c) { const { W, H, rise } = c, x = c.skipL ? W * .12 : -W * .22, y = H + rise; g.with({ p: [x, 0, 0] }, q => { for (const s of [-1, 1]) { q.set(M.WALL, .5); q.with({ p: [s * .34, 0, 0] }, z => prism(z, [.13, .62], y - .8, y + 3.4 + s * .45, { tp: .18, bevel: .014 })); } q.set(M.D, .6); prism(q, [.24, .34], y - .6, y + 1.5, { bevel: .01 }); q.set(M.TRIM, .6); for (const v of [1.5, 2.3]) box(q, .6, .16, .8, [0, y + v, 0], {}); q.set(M.METAL, .5); q.with({ p: [0, y + 2.75, 0] }, z => z.lathe([[.02, -.3], [.15, -.28], [.12, -.05], [.05, .05], [.01, .08]], { seg: 12 })); }); },
    // ---- props instead of arches
    flyer(g, c, o) {
      const { L, w } = c, e = o.span ? L + .1 : L, th = o.th * 1.15, P = o.span ? [[-.1, o.a], [e, o.b], [e, o.b - th * 1.9], [mix(0, e, .74), mix(o.a, o.b, .74) - th], [mix(0, e, .26), mix(o.a, o.b, .26) - th], [-.1, o.a - th * 1.9]] : [[-.1, o.a], [e, o.b], [e, o.b - th * .9], [-.1, o.a - th * (o.web ? 3.1 : 2.0)]];
      g.set(M.WALL, .5); const holes = []; if (o.web) for (const [p, q] of [[.10, .36], [.44, .66], [.73, .88]]) { const f = z => mix(o.a, o.b, z) - .16, b = z => mix(o.a - th * 3.1, o.b - th * .9, z) + .16; if (f(q) - b(q) > .08) holes.push([[p * e, b(p)], [q * e, b(q)], [q * e, f(q)], [p * e, f(p)]]); }
      g.with({ r: [0, -PI / 2, 0] }, q => q.extrude(P.reverse(), w * .92, { bevel: .014, bs: 1, crease: 25, holes })); g.set(M.TRIM, .6); g.with({ r: [0, -PI / 2, 0] }, q => q.extrude([[e, o.b - .02], [e, o.b + .09], [-.1, o.a + .09], [-.1, o.a - .02]], w * 1.14, { bevel: .01, bs: 1, crease: 25 }));
    },
    bracePier(g, c, top) { const { L, w, base } = c, H = top - base, y = base + H * .62, a = w * .98, b = w * .62; g.with({ p: [0, 0, L] }, q => { q.set(M.WALL, .5); prism(q, [a, a * 1.25], base - .45, y, { tp: a - b, bevel: .014, loc: [0, y / 2, 0] }); prism(q, [b * 1.18, b * 1.4], y - .01, top, { tp: -(b * .22), bevel: .014 }); q.set(M.A, .5); box(q, a * 2 + .5, .3, a * 2.5 + .5, [0, Math.max(base + .0, c.wet ? 0 - c.y0 - .5 : base + .0), 0], {}); }); c.k.pinnacle(g, c, [0, top, L], w * 1.25); },
    pinnacle(g, c, p, s) { g.with({ p }, q => { q.set(M.D, .6); prism(q, s * .42, -.02, s * .3, { bevel: .006 }); q.set(M.TRIM, .6); prism(q, s * .74, s * .26, s * .82, { bevel: .014 }); }); },
    stepped(g, c) { const { w, yT, L } = c; g.set(M.WALL, .5); const y0 = Math.min(-.45, c.base - .4); g.with({ r: [0, -PI / 2, 0] }, q => q.extrude([[-.1, y0], [L * 2.0, y0], [L * 1.2, yT * .5], [.34, yT * .94], [-.1, yT * .94]], w * 1.3, { bevel: .014, bs: 1, crease: 25 })); g.set(M.A, .4); box(g, w * 1.3 + .5, .34, L * 2.15 + .4, [0, .02 + c.base, L * .95], {}); },
    water(g, c) { K.sea(g, c.land.water); },
  },
  glsl: {
    lib: `
/// flat diamond facets on a jittered brick grid: x coverage, yz random
vec3 facets(vec2 u,vec2 s,float sd,float dens){float r=floor(u.y/s.y),x=u.x/s.x+hash11(r*3.17+sd)*7.;vec2 id=vec2(floor(x),r);vec3 h=hash32(id*vec2(1.,1.7)+sd*13.+vec2(3.,200.));float l=.18+.30*h.z,o=(h.y-.5)*(1.-2.*l),fx=(fract(x)-.5-o)/l,fy=(fract(u.y/s.y)-.5)*2.+.35*fx*(h.x*4.-1.)*.3;float e=1.-abs(fx)*(.8+.2*sin(fx*9.+h.z*20.))-abs(fy)*(1.6+1.2*h.y);return vec3(smoothstep(.0,.16,e)*step(h.x,dens),h.yz);}
`,
    sky: `
const uint storm[${STORM.d.split(' ').length}]=uint[](${STORM.d.split(' ').map(h => '0x' + h.match(/../g).reverse().join('') + 'u').join(',')});
float hoff(vec3 rd,float v){return 1.11*max(sin(asin(clamp(-rd.y,-1.,1.))+(v-.5)*.0873),.05);}
float stormAt(int i,int j){j=clamp(j,0,${STORM.h - 1});i=(i%${STORM.w}+${STORM.w})%${STORM.w};int k=j*${STORM.w}+i;return float((storm[k>>2]>>uint((k&3)*8))&255u);}
/// smooth brightness of the cloud layout; p in cells
float layout_(vec2 p){p-=.5;vec2 i=floor(p+.5),f=p-i;vec2 a=.5*(.5-f)*(.5-f),c=.5*(.5+f)*(.5+f),b=1.-a-c;int x=int(i.x),y=int(i.y);float r=0.;
 r+=a.y*(a.x*stormAt(x-1,y-1)+b.x*stormAt(x,y-1)+c.x*stormAt(x+1,y-1));r+=b.y*(a.x*stormAt(x-1,y)+b.x*stormAt(x,y)+c.x*stormAt(x+1,y));r+=c.y*(a.x*stormAt(x-1,y+1)+b.x*stormAt(x,y+1)+c.x*stormAt(x+1,y+1));return r/255.;}
vec3 stormC(float v){float k=smoothstep(.23,.37,v);return pow(vec3(mix(.775,.86,k),mix(.84,.91,k),1.)*v*.985,vec3(2.2));}
/// q painted-sky units (x right, y above the horizon)
vec3 skyP(vec2 q){float t=uTime;vec2 e=q*vec2(1.,1.35);
 float n1=nz(e*vec2(.6667,.9)+vec2(t*.010,0.)),n2=nz2(e*vec2(1.6667,2.)-vec2(t*.016,t*.01)),n3=nz(e*vec2(4.1667,5.)+n2*.8+vec2(t*.02,0.)),n4=nz2(e*vec2(10.6667,12.)+n3);
 vec2 w=vec2((n1-.5)*.30+(n2-.5)*.42+(n3-.5)*.34+(n4-.5)*.12,(n2-.5)*.30+(n1-.5)*.10+(n3-.5)*.28+(n4-.5)*.10);
 vec2 p=q+w+vec2(.35*sin(t*.03),0.);float y=${(643 / 2000 * 25.3).toFixed(4)}-p.y;y=abs(mod(y+${(643 / 2000 * 25.3).toFixed(4)},${(643 / 2000 * 50.6).toFixed(4)})-${(643 / 2000 * 25.3).toFixed(4)});
 float px=(p.x-12.)/25.3*2000.+1000.;float v=layout_(vec2(mod(px,3794.47)/3794.47*${STORM.w}.,y/${(643 / 2000 * 25.3).toFixed(4)}*${STORM.h}.));
 float hi=smoothstep(.25,.8,v);v+=((n3-.5)*.20+(n2-.5)*.14+(n4-.5)*.045)*(.30+.8*hi)*smoothstep(0.,1.2,q.y);
 vec3 c=stormC((${STORM.lo.toFixed(1)}+${(STORM.hi - STORM.lo).toFixed(1)}*clamp(v,-.12,1.25))/255.);
 // the red sun, its glow and the lit streaks above it: once per turn
 vec2 s=vec2(mod(q.x-3.346+48.,96.)-48.,q.y-.873);float r=length(s);
 if(abs(s.x)<14.){float st=nz(vec2(s.x*.55+t*.01,s.y*5.+n1))*.6+nz2(vec2(s.x*1.6,s.y*11.+n2*2.))*.4;
  float g1=exp(-sq(s.x/1.05)-sq((s.y-.60)/.20)),g2=exp(-sq((s.x-.25)/1.75)-sq((s.y-1.27)/.24))*smoothstep(.36,.66,st+.05),g3=exp(-sq(s.x/3.6)-sq((s.y-.55)/.75)),g4=exp(-sq((s.x+3.2)/2.)-sq((s.y-1.13)/.05));
  c=mix(c,${C('#a5424c')},g1*.62*(.55+.8*st));c=mix(c,${C('#8b4650')},g2*.60);c+=${C('#5a2a34')}*g3*.30*(.6+.8*st);c=mix(c,${C('#6a434e')},g4*.3*st);
  float d=smoothstep(.455,.415,r);c=mix(c,mix(${C('#dc3a48')},${C('#f04e57')},smoothstep(-.4,.4,s.y+(n3-.5)*.3)),d);c+=${C('#a8323e')}*.26*exp(-max(r-.43,0.)*5.5)*(1.-d);}
 c=mix(c,${C('#434650')},.35*smoothstep(1.1,.0,q.y)*(1.-smoothstep(.5,.40,r)));return c;}
vec3 skyLow(vec2 q){return skyP(q);}
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5)return mix(${C('#4a4f59')},${C('#33373f')},smoothstep(.0,.7,rd.y));
 return skyP(skyQ(uv)+vec2(0.,hoff(rd,uv.y)));}`,
    surface: `
/// board-marked concrete on a wall: h along the face, v up. returns tone (1 = clean), bump in s.h
float cast_(vec2 u,float sd,inout S s,float big){float t=1.;vec2 L=vec2(1.31,.97)*big;float lift=floor(u.y/L.y),fy=u.y-lift*L.y,hx=u.x+hash11(lift+sd)*0.6,col=floor(hx/L.x),fx=hx-col*L.x;
 float a=nz(u*vec2(.75,.55)+sd),b=nz2(u*vec2(2.6,1.5)+sd),st=nz(vec2(u.x*7.5+sd,u.y*.42)),s2=nz2(vec2(u.x*21.,u.y*1.1+sd)),g=grain(u*vec2(26.,15.)),g2=grain(u*7.);
 t*=.78+.42*a;t*=.82+.36*b;t*=.86+.27*st;t*=.87+.26*s2;t*=.86+.28*g;t*=.90+.20*grain(u*vec2(58.,30.));t*=.92+.16*g2;t*=1.-.16*smoothstep(.55,.75,nz(u*vec2(1.7,.8)+sd+9.));
 t*=.965+.07*hash12(vec2(col+sd*3.,lift));float bx=u.x/.135,bd=floor(bx),be=min(fract(bx),1.-fract(bx));t*=.955+.09*hash12(vec2(bd,lift+sd));t*=1.-.13*smoothstep(.11,.02,be)*step(.35,hash12(vec2(floor(bx+.5),lift+sd+5.)));
 // pour lines and form joints: thin, broken, stained underneath
 float jl=min(fy,L.y-fy),j1=smoothstep(.020,.002,jl)*(.25+.9*smoothstep(.35,.62,b)),jv=min(fx,L.x-fx),j2=smoothstep(.016,.002,jv)*step(.62,hash12(vec2(floor(hx/L.x+.5),lift+sd*2.)));
 t*=1.-.46*j1;t*=1.-.34*j2;t*=1.+.05*smoothstep(.02,.05,fy)*smoothstep(.12,.05,fy);t*=1.-.07*smoothstep(.10,.0,L.y-fy);
 float dr=smoothstep(.55,.80,nz2(vec2(u.x*3.6+sd,lift*3.)))*exp(-(L.y-fy)*1.5);t*=1.-.46*dr*(.45+st);{float da=smoothstep(.56,.80,nz(vec2(u.x*2.3+sd*3.,u.y*.16+sd))*.62+nz2(vec2(u.x*6.7,u.y*.35+sd))*.38);t*=1.-.34*da*(.5+.7*b);t*=1.-.20*smoothstep(.58,.74,nz2(u*vec2(.9,.62)+sd*2.+3.)*.7+g2*.3);}
 // tie holes with a thread of rust and damp below
 vec2 T=vec2(.655,.485)*big,ti=floor(vec2(hx,u.y)/T),tf=vec2(hx,u.y)-(ti+.5)*T;float th=hash12(ti+sd*7.);if(th<.36){float d=length(tf)-.015-.02*th;t*=1.-.78*smoothstep(.010,-.004,d);t*=1.-.14*smoothstep(.022,.0,abs(tf.x+(g-.5)*.01))*smoothstep(-.34,-.02,tf.y)*step(tf.y,0.);}
 t*=1.-.45*smoothstep(.80,.90,grain(u*vec2(13.,12.)+3.)*.6+g*.4);s.h+=(b-.5)*.012+(st-.5)*.004;return t;}
/// relief lit from the sun side on whichever plane the surface faces; three sizes of roughness
float emb(vec3 w,vec3 n,float f,vec3 k){vec3 a=abs(n);vec2 u,d;if(a.y>a.x&&a.y>a.z){u=w.xz;d=uSun.xz;}else if(a.x>a.z){u=w.zy;d=uSun.zy;}else{u=w.xy;d=uSun.xy;}u*=f;d*=.22;
 float r=(nz(u)-nz(u+d))*k.x;u*=2.7;r+=(nz2(u)-nz2(u+d))*k.y;u*=3.1;r+=(nz(u)-nz(u+d))*k.z;return r;}
/// pebbles: xy offset from the centre, zw cell id
vec4 peb(vec2 x){vec2 n=floor(x),f=x-n,o=vec2(0),id=n;float d=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),r=g+hash22(n+g)*.8+.1-f;float q=dot(r,r);if(q<d){d=q;o=r;id=n+g;}}return vec4(-o,id);}
/// one layer of loose stones lit from the sun side: x brightness, y coverage
vec2 gravel(vec2 u,float keep){vec4 v=peb(u);vec3 h=hash32(v.zw+3.);float r=.24+.26*h.x,d=length(v.xy*vec2(1.,.8+.4*h.y))/r,on=step(h.z,keep);float in_=smoothstep(1.,.82,d)*on;vec2 sd=vec2(-.79,-.62);float lit=.98+.42*dot(v.xy/r,sd)+.30*(h.y-.5),shd=smoothstep(1.9,.9,d)*smoothstep(.35,-.5,dot(v.xy/r,sd))*on;return vec2(mix(1.-.55*shd,lit,in_),in_);}
void surface(P p,inout S s){vec3 w=p.w,N=p.gn;if(p.m==M_WATER)return;s.hs=1.;s.h=0.;
 if(p.m==M_GLASS){vec2 u=vec2(dot(w.xz,vec2(-N.z,N.x)),w.y);s.alb=mix(${C('#0b0c0e')},${C('#3a3d42')},.55*smoothstep(.45,.75,nz(u*vec2(2.2,1.1)+3.))*step(.25,fract(u.x*2.7)))*(.35+.3*grain(u*9.));return;}
 if(p.m==M_METAL){s.alb=${C('#3a3a3a')}*(.7+.6*gr3(w*13.,N));return;}
 bool top=abs(N.y)>.72;
 if(p.m==M_GROUND||p.m==M_A||((p.m==M_PATH||p.m==M_TRIM||p.m==M_WALL||p.m==M_D)&&top)){vec2 u=w.xz;float a=nz(u*.55),b=nz2(u*1.7),c=nz(u*5.),g=grain(u*19.),g2=grain(u*7.);
  if(p.m==M_GROUND){vec3 k=mix(${C('#7d7873')},${C('#b3aca5')},sat(a*.9+b*.6-.28));k=mix(k,${C('#6b6661')},smoothstep(.60,.78,b*.6+c*.4)*.55);float dr=smoothstep(.46,.60,nz(u*.55+vec2(7.,3.))*.6+nz2(u*1.3+5.)*.4);
   vec2 g1=gravel(u*8.5+(b-.5),.03+.80*dr),g3=gravel(u*19.+(b-.5)*2.,.05+.85*dr),g4=gravel(u*41.,.10+.85*dr);
   s.h+=(c-.5)*.012;k*=mix(1.,g4.x,.55);k*=mix(1.,g3.x,.85);k*=.86+.42*smoothstep(.35,.65,nz(u*.9+11.))*(1.-dr);k*=mix(k/k,vec3(g1.x),.85);k=mix(k,k*1.12,g1.y*.6);k*=(.90+.20*g)*(.82+.36*g2);k*=clamp(1.+emb(w,N,2.6,vec3(.35,.6,.9)),.4,1.6);s.alb=k*.82;return;}
  float t=(.72+.56*a)*(.80+.40*b)*(.86+.28*g)*(.90+.2*g2)*(.88+.24*c);t*=1.-.22*smoothstep(.54,.76,b*.55+c*.45);t*=1.-.5*smoothstep(.80,.90,grain(u*11.+3.)*.6+g*.4);
  vec3 k=${C('#b9b2ab')};if(p.m==M_A){k=${C('#b2aaa1')};t*=.86+.3*p.tint;}if(p.m==M_PATH){k=${C('#cfc6bd')};float z=p.l.z,j=abs(fract(z/2.6)-.5)*2.6;if(abs(p.l.z)>.001)t*=1.-.35*smoothstep(1.288,1.296,j);t*=.84+.3*nz(vec2(p.l.x*5.,p.l.z*.7));}
  if(p.m==M_TRIM&&p.aux>.1)t*=p.aux>.55?.45:.93;if(p.m==M_D)t*=.10;s.alb=k*t*.66;s.h+=(c-.5)*.012;return;}
 if(p.m==M_WALL||p.m==M_TRIM||p.m==M_PATH||p.m==M_A||p.m==M_D){vec2 u=vec2(dot(w.xz,normalize(vec2(-N.z,N.x)+1e-5)),w.y);float t=cast_(u,floor(N.x*3.+4.)*3.+floor(N.z*3.+4.),s,1.)*(1.+emb(w,N,3.1,vec3(.25,.45,.7)));s.alb=${C('#c3b9b0')}*t*(p.m==M_WALL?.78+.24*p.tint:.90);if(p.m==M_D)s.alb*=.16;return;}
 if(p.m==M_ROCK){vec2 u=vec2(dot(w.xz,normalize(vec2(-N.z,N.x)+1e-5)),w.y);if(abs(p.tint-.575)<.03)u=vec2(abs(N.x)>abs(N.z)?w.z:w.x,w.y);if(top)u=w.xz;float t=mix(1.,cast_(u,floor(p.tint*17.)*1.7,s,2.3),.8),c=nz3(w*1.1+p.tint*9.,N),e=nz3(w*4.,N),wet=smoothstep(-1.55,-2.15,w.y+(c-.5)*.9+(e-.5)*.35);
  vec3 k=mix(${C('#4c4946')},${C('#b0a8a0')},sat(p.tint*1.05+c*.6-.34));k*=1.-.17*smoothstep(-.7,-1.5,w.y+(nz3(w*vec3(2.1,.3,2.1)+5.,N)-.5)*1.8);k*=t*(.66+.68*e)*(.76+.48*gr3(w*11.,N))*(.86+.28*gr3(w*31.,N));k*=1.-.5*smoothstep(.70,.80,gr3(w*7.+4.,N));k*=1.-.45*smoothstep(.55,.75,nz3(w*vec3(2.6,.5,2.6),N))*sat(1.-p.tint);k*=mix(vec3(1.),vec3(.35,.34,.32),wet);k*=clamp(1.+emb(w,N,3.7,vec3(.28,.45,.75)),.35,1.7);s.alb=k*.80;s.h+=(c-.5)*.02;return;}
 // natural rock and rubble
 {float a=nz3(w*1.4+p.tint*7.,N),b=nz3(w*4.6,N),c=nz3(w*13.,N),g=gr3(w*17.,N),r=abs(nz3(w*2.3+3.,N)*2.-1.),wet=smoothstep(-1.72,-2.18,w.y+(a-.5)*.7+(b-.5)*.3)*step(p.w.y,-1.);vec3 k=mix(${C('#55514e')},${C('#bcb3aa')},sat(a*.9+p.tint*.7-.26));k=mix(k,${C('#8a7663')},.18*smoothstep(.55,.75,b));k*=(.66+.62*b)*(.72+.56*c)*(.72+.56*g)*(.80+.40*gr3(w*41.,N));k*=1.-.55*smoothstep(.07,.0,r)*smoothstep(.42,.60,a);k*=1.-.20*smoothstep(.62,.78,c*.6+g*.4);k*=mix(1.,.34,wet);if(p.m==M_C){k*=.92+.3*p.tint;if(p.aux>.5)k*=1.16;}if(p.m==M_B)k*=clamp(1.+emb(w,N,2.3,vec3(1.0,1.35,1.6)),.28,1.9);s.alb=k*.82;s.h+=((a-.5)*.10+(b-.5)*.034-.02*smoothstep(.10,.0,r))*(p.m==M_C?.3:1.);}
}`,
    shade: `vec3 shade(P p,inout S s){
 if(p.m==M_WATER){vec2 w=p.w.xz,q=camQ(w),sh=shore(w);float hz=toHz()-hoff(-p.V,gl_FragCoord.y/uRes.y),t=uTime;if(hz<0.)return skyP(vec2(skyQ(gl_FragCoord.xy/uRes).x,-hz));
  float qy=q.y*.58,sx=laneX(96.)-.495,bk=smoothstep(-47.,-28.,sx),near=smoothstep(3.,12.,hz),fz=mix(1.9,1.,smoothstep(0.,7.,hz));
  // swell, chop and ripple; brightness follows the slope towards the eye
  vec2 u=vec2(q.x+t*.10,qy+t*.05),d=vec2(.05,.13);vec2 wp=vec2(nz(u*.45)-.5,nz2(u*.45+3.)-.5);
  vec2 p1=u*vec2(.55,1.25)*fz+wp*1.6,p2=u*vec2(1.5,3.6)*fz+wp*1.2+vec2(-t*.06,t*.05),p3=u*vec2(3.6,9.)*fz+vec2(t*.10,-t*.06),p4=u*vec2(9.,22.)*fz-vec2(t*.12,0.);
  float s1=nz(p1)-nz(p1+vec2(.08,.30)),s2=nz2(p2)-nz2(p2+vec2(.10,.42)),s3=nz(p3)-nz(p3+vec2(.12,.55)),s4=grain(p4)-.5,big=nz(u*vec2(.16,.30)+t*.01),mid=nz2(u*vec2(.42,.8)-t*.015);
  float sl=(s1*.30*near+s2*(.24-.02*near)+s3*(.26+.10*near)+s4*(.10+.10*near));
  vec3 c=mix(${C('#383d46')},${C('#505357')},smoothstep(1.2,6.,hz)*smoothstep(9.,-9.,sx)*bk);c=mix(c,${C('#444951')},smoothstep(.6,3.,hz)*smoothstep(2.,10.,sx)*smoothstep(47.,28.,sx)*.8);c=mix(c,${C('#3f403e')},smoothstep(6.5,13.,hz)*(1.-.8*smoothstep(-6.,-12.,sx)*bk));
  c=mix(c,c*vec3(1.10,1.02,.88),smoothstep(.45,.75,mid)*near*.8);c*=.80+.42*big;c*=.84+.32*mid;c*=max(1.+sl*mix(.7,2.3,smoothstep(0.,2.2,hz)),.25);c+=${C('#5b5f66')}*.55*smoothstep(.10,.30,sl);
  // flat facets that catch the paler sky, red below the sun
  float col=exp(-sq((sx+8.55+.25*sin(hz*2.+t*.3))/(.55+.10*hz)));vec3 k=facets(vec2(sx+.495+.12*sin(t*.35+hz*3.),hz)+wp*.12,vec2(1.55,.155+.012*hz),21.,.60*smoothstep(.3,1.4,hz)*smoothstep(8.6,4.5,hz)*smoothstep(-1.,-6.,sx)*bk);
  c=mix(c,${C('#5f5f68')}*(.85+.3*k.y),k.x*.42);c=mix(c,${C('#7c4b54')}*(.75+.5*k.z),k.x*sat(col*1.25)*.62);c+=${C('#6a2c38')}*col*.20*smoothstep(3.2,.0,hz);
  // castle and cloud shadow
  c*=mix(vec3(.26,.31,.41),vec3(1.),p.sh);
  // short white crests
  vec3 f=facets(vec2(q.x*.9+q.y*.03,hz+.05*sin(q.x*4.)),vec2(.95,.40),57.,.07);float fl=nz(vec2(q.x*6.,hz*20.));vec3 fc=${C('#d9d7d2')}*mix(vec3(.34,.38,.46),vec3(1.),p.sh);c=mix(c,fc,smoothstep(.55,.95,f.x*(.6+.8*fl))*smoothstep(.86,.95,1.-abs(fract(hz/.40)-.5+.10*(nz(vec2(q.x*3.,hz*2.))-.5))*2.)*smoothstep(.36,.5,fl)*smoothstep(.3,5.,hz)*(.45+.55*sin(t*.5+f.y*30.)*sin(t*.5+f.y*30.)));
  // surf: broken collar, then threads of foam drifting out
  float n1=nz(w*.8+t*.03),n2=nz2(w*2.3-t*.05),n3=nz(w*6.5+t*.04),n4=grain(w*9.),e=.05+(n1-.46)*1.0+(n2-.5)*.6+.05*sin(t*.8+n1*9.);
  float cl=smoothstep(e+.30,e-.25,sh.x),la=smoothstep(.46,.62,nz(w*vec2(9.,11.)+t*.05)*.45+n4*.25+n3*.25+cl*.14);vec2 v=w+vec2(n2-.5,n1-.5)*.7+vec2(n3-.5,n4-.5)*.12;float th=1.-abs(nz(v*.8+vec2(t*.02,0.))*2.-1.);
  float ne=smoothstep(2.6,.3,sh.y+(n1-.5)*2.4),lc=smoothstep(.945,.985,th)*smoothstep(.56,.66,nz2(w*.62+9.))*ne;lc*=smoothstep(.34,.60,n3*.6+n4*.4);
  c=mix(c,fc*.45,cl*.36);c=mix(c,fc*(.92+.30*n4),sat(cl*la*1.15+lc*.75));return c;}
 vec3 N=s.n,V=p.V,H=normalize(uSun+V);float nl=max(dot(N,uSun),0.),up=N.y;
 if(p.m==M_GLASS){vec3 r=reflect(-V,N);float fr=.05+.6*pow(1.-sat(dot(N,V)),4.);return s.alb*(.30+1.3*nl*p.sh)+envMap(r,2.).rgb*fr*.22;}
 vec3 amb=vec3(.108,.124,.146)*mix(.80,1.,sat(up*.5+.5));if(p.m==M_GROUND)amb*=.62;amb*=1.+.30*dot(N.xz,vec2(-.8,.25));amb*=mix(.72,1.,smoothstep(-.8,3.8,p.w.y));if(p.m==M_WALL)amb*=mix(1.,.16,smoothstep(.02,.34,p.aux));if(p.m==M_D)amb*=.4;
 vec3 c=s.alb*(vec3(1.,.985,.968)*2.40*nl*p.sh+amb);if(p.w.y>-1.&&(p.m==M_WALL&&p.aux<.05||p.m==M_TRIM))c+=s.alb*${C('#c0343e')}*.06*sat(dot(N,normalize(vec3(.30,.12,-.95))));
 c+=vec3(1.,.95,.9)*.03*pow(sat(dot(N,H)),18.)*p.sh;if(p.m==M_METAL)c+=.12*pow(sat(dot(N,H)),20.)*p.sh;return c;}`,
    finish: `vec3 finish(vec2 uv){vec3 c=sample_(uv);vec2 px=uv*uRes/uS;int id=idAt(uv);vec3 ln=lines(uv,.4);float g=grain(px*.13),g2=grain(px*.31+.4);
 if(id<31&&id!=12&&id!=5&&id!=18&&id!=19&&id!=6){float l=luma(c);c+=.20*l*l*ln.y*(.3+g)*vec3(1.,.97,.93);}
 c*=.955+.05*g+.04*g2;return contrast(c,1.02,.35);}`,
  },
});
/** Cheap angular stone: five flanks and a tilted top. */
function pebble(g, k, r) { const n = 5, A = [], B = [], top = k * r.range(.7, 1.15); for (let i = 0; i < n; i++) { const a = (i + r.range(-.25, .25)) / n * TAU, q = k * r.range(.85, 1.3), e = r.range(.55, .8); A.push([Math.cos(a) * q, 0, -Math.sin(a) * q]); B.push([Math.cos(a) * q * e, top * r.range(.8, 1.15), -Math.sin(a) * q * e]); } const c = [0, top * 1.12, 0], face = (...V) => { const u = V[1].map((x, i) => x - V[0][i]), w = V[2].map((x, i) => x - V[0][i]), N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...N) || 1, I = V.map(p => g.v(p, N.map(x => x / l), p)); I.length > 3 ? g.quad(...I) : g.tri(...I); }; for (let i = 0; i < n; i++) { const j = (i + 1) % n; face(A[i], A[j], B[j], B[i]); face(c, B[i], B[j]); } }
function fin(g, u, h, t) { g.set(M.TRIM, .7); box(g, .07, .24, t + .03, [u, h - .05, .015], { r: .008 }); }
/** Smooth fascia of the terrace with a softly broken upper edge. */
function rim(g, loop) { const B = (P, m, t) => { g.set(m, t); g.band(loop, P.length - 1, (s, j) => P[j]); }; B([[-.12, .008], [.0, .008], [.02, -.008]], M.ROCK, .60); B([[.02, -.008], [.04, -.35], [.10, -.75]], M.ROCK, .55); }
/** Cast panels leaning against the bank, each with its own thickness, tilt and height. */
function panels(g, loop, o) {
  const R = rng(o.seed), n = loop.length, tot = loop.len, step = tot / n; let s = 0, i = 0;
  while (s < tot - .3) {
    let w = Math.min(R.range(.55, 1.35), tot - s); if (tot - s - w < .4) w = tot - s; const p = loop[Math.floor((s + w / 2) / step) % n], top = o.y0 + R.range(.18, .37) - (R() < .24 ? R.range(.2, .7) : 0), H = top - o.y1, a = o.lean * R.range(.72, 1.35), hw = w * .5 * R.range(.94, 1.06), dz = o.out + R.range(.03, .24), yaw = R.range(-.24, .24); s += w; g.set(M.ROCK, R());
    const pl = [[0, Math.sin(a), Math.cos(a), dz], [0, -1, 0, H], [0, 0, -1, .5], [1, -.03 - R() * .12, R.range(-.16, .12), hw], [-1, -.03 - R() * .12, R.range(-.16, .12), hw], [R.range(-.12, .12), 1, R.range(.02, .26), -.06]]; if (R() < .4) pl.push([R() < .5 ? .9 : -.9, .28, 1, (hw * .74 + dz * .8) / 1.37]); if (R() < .3) pl.push([R.range(-.5, .5), 1, .7, .02 + R() * .05]);
    g.with(K.shoreFrame(p, 0, top), q => q.with({ r: [0, yaw, 0] }, z => z.gem(pl, { bevel: .02, round: .35, jit: 0, loc: [s, top, 0], size: 8 }))); i++;
  }
}
/** Retaining wall at the bridge head: big cast blocks under separate cap stones. */
function blockQuay(g, r) {
  const n = r.length, R = rng(31), P = s => { const k = clamp(s / r.len * (n - 1), 0, n - 1.001), i = Math.floor(k), t = k - i, a = r[i], b = r[Math.min(i + 1, n - 1)]; return { x: mix(a.x, b.x, t), z: mix(a.z, b.z, t), nx: mix(a.nx, b.nx, t), nz: mix(a.nz, b.nz, t) }; }, bh = .27;
  g.set(M.D, .5); for (let s = 0; s < r.len - .1; s += .3) g.with(K.shoreFrame(P(Math.min(s + .15, r.len - .16)), .06, -.55), q => q.box(.36, 1.1, .56, { r: .01, div: [0, 0, 0] }));
  for (let j = 0; j < 4; j++) for (let s = j % 2 ? -.3 : 0; s < r.len - .12;) { const w = Math.min(R.range(.65, 1.35), r.len - s), a = Math.max(s, 0), l = s + w - a; if (l > .15 && !(j === 3 && R() < .35)) { g.set(M.TRIM, R()); g.with(K.shoreFrame(P(a + l / 2), .12 + R.range(0, .10), -.12 - j * bh), q => q.box(l - .035, bh - .028, .62, { r: .02, loc: [s, j, 0] })); } s += w; }
  for (let s = .02; s < r.len - .25;) { const w = Math.min(R.range(.55, 1.15), r.len - s); g.set(M.TRIM, R()); g.with(K.shoreFrame(P(s + w / 2), .22, .13 + R.range(-.03, .05)), q => q.box(w - .16, .27, .44, { r: .024, loc: [s, 9, 0], jit: .006 })); s += w; }
}
