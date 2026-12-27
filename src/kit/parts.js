// Default castle, proportioned from the gallery view. Every step is a hook a style can replace: style.kit.<hook>.
// Local frames. tower: origin at the foot, +Z is angle 0. wall: x along, y up, z out of the front face, x=0 at tower A.
// bridge: starts at the origin and runs along +Z. Builders receive (g, c); c carries metrics, sizes and the seed.
import * as THREE from 'three';
import { carve } from '../core/mesher.js';
import * as K from './lib.js';
import { ANNEX } from './annex.js';
import { EXTRA_KIT, settle } from './extras.js';
const { M, TAU, PI, clamp, mix, rng, smooth, ring, polar } = K;

/** A plain round room wall for styles whose towers are something else: use it as roundWall. */
export const room = over => (g, c) => DEFAULT.towerBody(g, { ...c, k: { ...c.k, prof: t => 1 + .07 * (1 - clamp(t / .22)) ** 2, towerCarve: null, towerFoot: null, towerDeco: null, slit: null, slitFill: DEFAULT.slitFill, bodyStep: .42, bodyV: .4, ...over } });

export const METRICS = { towerR: 1.35, towerH: 5.35, roofH: 3.3, wallH: 3.7, wallT: 1.2, gateT: 1.66, gateW: 2.7, gateH: 4.6, bridgeW: 1.9, bridgeL: 10, parapet: .25, towerTop: .95, gatePad: .62,
  gate: { w: 1.42, h: 2.15, shape: 'round' }, win: { w: 1.12, h: 1.8, shape: 'round' }, slit: { w: .24, h: .66, shape: 'round' } };

export const DEFAULT = {
  // ---- tower body
  prof: t => 1 + .2 * (1 - clamp(t / .3)) ** 2.2 - .06 * smooth(.2, 1, t),
  towerBody(g, c) {
    const { R, H, k } = c, C = TAU * R; if (k.mark) k.mark.plain = true; g.set(k.wallMat ?? M.WALL, .5);
    const ops = c.ops.map(o => { const z = c.plan.size(o); return { u: ((o.s % 1 + 1) % 1) * C, v: o.v, w: z.w, h: z.h, shape: z.shape, splay: .5, round: .03 }; });
    carve(g, { u0: 0, u1: C, v0: -.5, v1: H, w0: R - .5, w1: R, wrap: true, step: k.bodyStep ?? .42, vstep: k.bodyV ?? .4, fine: .07, round: .04, openings: ops, extra: k.towerCarve ? (u, v, w, d) => k.towerCarve(u, v, w, d, c) : null, map: (u, v, w) => { const a = u / R, r = w * k.prof(clamp(v / H), a, c); return [Math.sin(a) * r, v, Math.cos(a) * r]; }, loc: (u, v, w) => [u, v, w] });
    k.towerFoot?.(g, c); k.towerDeco?.(g, c);
    for (const o of c.ops) { const a = o.s * TAU, r = R * k.prof(clamp(o.v / H), a, c), cc = c.slitCtx(o); g.with({ p: polar(a, r, o.v), r: [0, a, 0] }, q => { k.slit?.(q, cc); }); if (k.slitFill) g.with({ p: polar(a, r - .3, o.v), r: [0, a, 0] }, q => k.slitFill(q, cc)); }
  },
  slitFill(g, c) { g.set(M.GLASS, .2); K.pane(g, { shape: c.m.slit.shape, w: c.m.slit.w * 1.5, h: c.m.slit.h * 1.1 }); },
  // ---- tower top: corbels, ring, merlons, drum, roof. Built once per size and shared by every tower.
  towerTop(g, c) { const { k } = c; k.corbels?.(g, c); k.parapet?.(g, c); k.drum?.(g, c); k.roof?.(g, c); k.finial?.(g, c); k.flag?.(g, c); k.topDeco?.(g, c); },
  corbelN: 20, ringOut: 1.24, ringH: .58, merlonN: 11, merlonH: .42,
  corbels(g, c) { const { R, H, k } = c, r = R * k.prof(1, 0, c), ro = R * k.ringOut, d = ro - r; g.set(k.wallMat ?? M.WALL, .5); g.lathe([[r - .02, H - .9], [r + .02, H - .5], [r + d * .35, H - .16], [ro - .08, H - .02]], { seg: 40, vy: true, crease: 60 }); ring(g, k.corbelN, r, H - .47, (q, i) => { g.set(k.corbelMat ?? M.TRIM, K.hash(i, 3)); q.with({ p: [0, 0, d * .5] }, z => z.box(TAU * r / k.corbelN * .5, .92, d + .05, { r: .05, div: [0, 4, 0], seed: i, warp: s => { const t = clamp((s[1] + .46) / .8) ** 1.15; s[2] = (s[2] + d * .5) * (.12 + .88 * t) - d * .5; } })); }); },
  parapet(g, c) {
    const { R, H, k } = c, ro = R * k.ringOut, ri = ro - .24, h = k.ringH; g.set(k.wallMat ?? M.WALL, .5);
    g.lathe(K.fillet([[ro, H - .02], [ro, H + h], [ri, H + h], [ri, H + .06], [.02, H + .06]], .04, 2), { seg: 44, vy: true, crease: 40 });
    if (k.stringcourse !== false) { g.set(M.TRIM, .5); g.lathe(K.fillet([[ro - .02, H - .05], [ro + .05, H - .04], [ro + .05, H + .06], [ro - .02, H + .07]], .02, 2), { seg: 44, vy: true }); }
    const n = k.merlonN, w = TAU * (ro - .12) / n; ring(g, n, ro - .12, H + h, (q, i) => { g.set(k.merlonMat ?? M.TRIM, K.hash(i, 9)); k.merlon(q, w * .6, k.merlonH, .27, c, i); }, .14);
  },
  merlon(g, w, h, d, c, i) { g.with({ p: [0, h / 2 - .02, 0] }, q => q.box(w, h, d, { r: .05, jit: .02, seed: i * 2.1 })); },
  drumR: .8, drumH: 1.3, drumN: 9, drumShape: 'round',
  drum(g, c) {
    const { R, H, k } = c, r = R * k.drumR, C = TAU * r, n = k.drumN; g.set(k.drumMat ?? k.wallMat ?? M.WALL, .5); const y = H + .04, h = k.drumH, ops = [];
    for (let i = 0; i < n; i++) ops.push({ u: (i + .5) / n * C, v: y + h * .3, w: C / n * .56, h: h * .52, shape: k.drumShape, round: .025 });
    carve(g, { u0: 0, u1: C, v0: y, v1: y + h, w0: r - .2, w1: r, wrap: true, step: .24, fine: .055, round: .03, openings: ops, map: (u, v, w) => [Math.sin(u / r) * w, v, Math.cos(u / r) * w] });
    g.set(k.drumIn ?? M.GLASS, .1, 1); g.lathe([[r - .22, y], [r - .22, y + h]], { seg: 18 });
  },
  roofMat: null, eave: 1.05, roofFlare: .26, roofRows: 15, tileW: .24,
  roof(g, c) {
    const { R, H, k, kk } = c, y = H + k.drumH + .02, r = R * k.eave, h = c.m.roofH * kk, pr = K.conical(r, h, k.roofFlare); g.set(M.ROOF, .5, .7); g.with({ p: [0, y, 0] }, q => {
      q.lathe([[.02, .06], [r * .96, -.03], ...K.sample(t => { const p = pr(t); return [p[0] * .97, p[1] + .02]; }, 10)], { seg: 28, crease: 50 }); q.set(M.ROOF, .5, 0); K.tiles(q, { prof: pr, rows: k.roofRows, w: k.tileW, shape: 'round', thick: .028, lift: .045, ...k.tileOpt });
    });
  },
  finial(g, c) { K.finial(g, [0, c.H + c.k.drumH + c.m.roofH * c.kk - .12, 0], .52, .1); },
  flag(g, c) { K.flag(g, [0, c.H + c.k.drumH + c.m.roofH * c.kk + .3, 0], { pole: .72, w: 1.05, h: .3, dir: -.62 }); },

  // ---- wall
  wall(g, c) {
    const { L, h, t, k, m, ops, x0, x1, f } = c, gates = ops.filter(o => o.kind === 'gate'), fl = h - .3; g.set(k.wallMat ?? M.WALL, .5);
    // every opening may have its own size: hooks get a context whose metrics describe that opening
    const sz = o => c.plan.size(o), cc = o => { const z = sz(o); if (o.kind !== 'gate') return z === m.win ? c : { ...c, m: { ...m, win: z } }; return { ...c, m: { ...m, gate: z, gateW: m.gateW + z.w - m.gate.w, gateT: c.plan.gateT(f), gateH: Math.max(m.gateH + h - m.wallH, z.h + (m.gateH - m.gate.h) * .62) } }; }, gw = o => cc(o).m.gateW / 2, op = ops.map(o => { const z = sz(o); return { u: o.u, v: o.kind === 'gate' ? -.6 : o.v, w: z.w + (o.kind === 'gate' ? .1 : 0), h: z.h + (o.kind === 'gate' ? .65 : 0), shape: z.shape, splay: o.kind === 'gate' ? 0 : k.winSplay ?? .12, round: .05 }; });
    carve(g, { aux: (u, v, w, d) => 1 - Math.abs(2 * d - 1), u0: x0, u1: x1, v0: -.5, v1: fl, w0: -t / 2, w1: t / 2, step: .5, vstep: .45, fine: .085, round: .05, openings: op, extra: k.wallCarve ? (u, v, w, d) => k.wallCarve(u, v, w, d, c) : null, map: (u, v, w) => [u, v, w], loc: (u, v, w) => [u, v, w] });
    // parapets run between gatehouses
    let runs = [[x0, x1]]; if (k.gatehouse) for (const o of gates) { const q = gw(o); runs = runs.flatMap(([a, b]) => o.u + q < a || o.u - q > b ? [[a, b]] : [[a, o.u - q + .1], [o.u + q - .1, b]].filter(r => r[1] - r[0] > .2)); } c.runs = runs;
    for (const [a, b] of runs) for (const s of [1, -1]) for (const [p, q] of clear([[a, b]], c.gaps.filter(z => z[0] === s))) k.battlement(g, c, p, q, s);
    for (const o of ops) { const q0 = cc(o); if (o.kind === 'gate') { if (k.gatehouse) k.gatehouse(g, q0, o); else for (const s of [1, -1]) g.with({ p: [o.u, 0, s * t / 2], r: [0, s < 0 ? PI : 0, 0] }, q => { k.gateTrim?.(q, q0, s); }); k.gateFill && g.with({ p: [o.u, 0, 0] }, q => k.gateFill(q, q0)); }
      else { for (const s of [1, -1]) g.with({ p: [o.u, o.v, s * t / 2], r: [0, s < 0 ? PI : 0, 0] }, q => k.winTrim?.(q, q0, s, o)); k.winFill && g.with({ p: [o.u, o.v, 0] }, q => k.winFill(q, q0, o)); } }
    k.wallDeco?.(g, c);
  },
  battlement(g, c, a, b, s) {
    const { h, t, k } = c, L = b - a, z = s * (t / 2 - .13); g.set(k.wallMat ?? M.WALL, .5); g.with({ p: [(a + b) / 2, h - .17, z] }, q => q.box(L, .4, .3, { r: .045, div: [Math.ceil(L / .5), 0, 0], loc: [(a + b) / 2, h - .17, z] }));
    if (k.stringcourse !== false && s > 0) { g.set(M.TRIM, .5); K.slab(g, L, .1, .1, [(a + b) / 2, h - .36, s * t / 2 + .02], { loc: [a, 0, 0] }); }
    const n = Math.max(1, Math.round(L / (k.merlonGap ?? .58))), w = L / n; for (let i = 0; i < n; i++) { g.set(k.merlonMat ?? M.TRIM, K.hash(i, 5, s + 3)); g.with({ p: [a + (i + .5) * w, h + .03, z] }, q => k.merlon(q, Math.min(w * .6, .4), k.wallMerlonH ?? .36, .28, c, i + (s > 0 ? 0 : 50))); }
  },
  gatehouse(g, c, o) {
    const { k, m } = c, w = m.gateW, T = m.gateT, H = m.gateH; g.set(k.wallMat ?? M.WALL, .5);
    const ops = [{ u: o.u, v: -.6, w: m.gate.w, h: m.gate.h + .6, shape: m.gate.shape, round: .05 }]; if (k.niche) ops.push({ u: o.u, v: m.gate.h + .52, round: .03, depth: .16, ...k.niche });
    carve(g, { aux: (u, v, w, d) => 1 - Math.abs(2 * d - 1), u0: o.u - w / 2, u1: o.u + w / 2, v0: -.5, v1: H - .3, w0: -T / 2, w1: T / 2, step: .5, vstep: .45, fine: .085, round: .06, openings: ops, extra: k.gateCarve ? (u, v, z, d) => k.gateCarve(u - o.u, v, z, d, c) : null, map: (u, v, z) => [u, v, z], loc: (u, v, z) => [u, v, z] });
    const n = k.gateMerlons ?? 4, d = T / 2 - .13;
    for (const [L, r, off] of [[w, 0, d], [w, PI, d], [T - .5, PI / 2, w / 2 - .13], [T - .5, -PI / 2, w / 2 - .13]]) g.with({ p: [o.u, 0, 0], r: [0, r, 0] }, q => { q.set(k.wallMat ?? M.WALL, .5); q.with({ p: [0, H - .16, off] }, z => z.box(L, .42, .3, { r: .045, div: [4, 0, 0], loc: [o.u + r, H - .16, off] })); const nn = L === w ? n : 2, sw = L / nn; for (let i = 0; i < nn; i++) { q.set(k.merlonMat ?? M.TRIM, K.hash(i, 7, Math.round(r * 3))); q.with({ p: [-L / 2 + (i + .5) * sw, H + .05, off] }, z => k.merlon(z, Math.min(sw * .6, .42), k.wallMerlonH ?? .36, .28, c, i + 90)); } });
    if (k.pilasters !== false) { g.set(M.TRIM, .4); for (const s of [1, -1]) for (const x of [-1, 1]) K.slab(g, .3, H - .35, .16, [o.u + x * (w / 2 - .16), (H - .35) / 2 - .05, s * (T / 2 + .03)], { div: [0, 8, 0], r: .05, loc: [x * 3 + o.u, 0, s] }); }
    if (k.stringcourse !== false) for (const s of [1, -1]) { g.set(M.TRIM, .5); K.slab(g, w + .06, .12, .12, [o.u, H - .42, s * (T / 2 + .04)], {}); }
    for (const s of [1, -1]) g.with({ p: [o.u, 0, s * T / 2], r: [0, s < 0 ? PI : 0, 0] }, q => k.gateTrim?.(q, c, s)); k.gateDeco?.(g, c, o);
  },
  gateTrim(g, c) { g.set(M.TRIM, .5); K.arch(g, { ...c.m.gate, tw: .26, td: .16, len: .34, seed: 4 }); },
  winTrim(g, c, s) { const z = c.m.win; g.set(M.TRIM, .5); K.arch(g, { ...z, tw: .17, td: .1, len: .26, seed: 6 }); K.slab(g, z.w + .42, .13, .2, [0, -.07, .05], { loc: [2, 0, 0] }); },
  gateFill: null, winFill: null, niche: { w: .95, h: .72, shape: 'round' },

  // ---- bridge
  arches: 3, pierW: .62, archTop: -.42, deckT: .14, spring: -1.35,
  bridge(g, c) { const { k } = c; k.spans?.(g, c); k.deck?.(g, c); k.rails?.(g, c); k.landing?.(g, c); k.bridgeDeco?.(g, c); },
  spans(g, c) {
    const { L, w, k, y1 } = c, n = c.na, pw = k.pierW, z0 = -.55, z1 = L + .5, top = -k.deckT, s0 = .55, s1 = L - .35, sp = (s1 - s0 - pw * (n - 1)) / n, P = [[z0, top], [z0, y1]]; c.piers = [];
    for (let i = 0; i < n; i++) { const a = s0 + i * (sp + pw), b = a + sp, r = sp / 2, ap = k.archTop, sy = Math.min(k.spring, ap - .25), hh = ap - sy; P.push([a, y1], [a, sy]); for (let q = 1; q < 14; q++) { const t = PI - q / 14 * PI; P.push([(a + b) / 2 + Math.cos(t) * r, sy + Math.sin(t) * hh]); } P.push([b, sy], [b, y1]); if (i < n - 1) c.piers.push(b + pw / 2); }
    P.push([z1, y1], [z1, top]); P.reverse(); g.set(k.spanMat ?? k.wallMat ?? M.WALL, .5); g.with({ r: [0, -PI / 2, 0] }, q => q.extrude(P.map(([z, y]) => [z, y]), w * .86, { bevel: .04, crease: 40 }));
    k.voussoirs !== false && c.eachArch((zc, r, sy, hh) => { for (const s of [1, -1]) g.with({ p: [s * w * .43, sy, zc], r: [0, s * PI / 2, 0] }, q => { g.set(M.TRIM, .5); K.arch(q, { shape: 'round', w: 1, h: .5, tw: .17, td: .08, n: 11, seed: s + 5, ell: [r * 2, hh * 2] }); }); });
    for (const z of c.piers) k.pier?.(g, c, z);
  },
  pier(g, c, z) { const { w, k, y1 } = c, top = -.05; g.set(k.pierMat ?? M.TRIM, .5); for (const s of [1, -1]) { K.slab(g, .26, top - y1, k.pierW * .92, [s * (w * .43 + .06), (top + y1) / 2, z], { div: [0, 5, 0], r: .06, loc: [z, 0, s], warp: q => { const f = 1 + .22 * smooth(.3, -1, q[1] / (top - y1) * 2); q[0] *= f; q[2] *= f; } }); } },
  deck(g, c) { const { L, w, k } = c; g.set(M.PATH, .5); g.with({ p: [0, -.02, L / 2 - .9] }, q => q.box(w * .96, .14, L + 2.6, { r: .04, div: [0, 0, Math.ceil(L / .6)], loc: [0, 0, L / 2] })); },
  railH: .42, posts: true,
  rails(g, c) {
    const { L, w, k } = c, z0 = -.1, z1 = L - .1, zs = [z0 + .15, ...c.piers.map(z => z), z1 - .15];
    for (const s of [1, -1]) { const x = s * (w / 2 - .11); g.set(k.railMat ?? k.wallMat ?? M.WALL, .5); g.with({ p: [x, k.railH / 2, (z0 + z1) / 2] }, q => q.box(.18, k.railH, z1 - z0, { r: .04, div: [0, 0, Math.ceil(L / .5)], loc: [x, 0, L / 2] })); const n = Math.round((z1 - z0) / .62); for (let i = 0; i < n; i++) { g.set(M.TRIM, K.hash(i, 2, s)); K.slab(g, .25, .1, (z1 - z0) / n - .02, [x, k.railH + .03, z0 + (i + .5) * (z1 - z0) / n], { div: [0, 0, 1], seed: i }); }
      if (k.posts) for (const z of zs) { g.set(M.TRIM, .5); K.slab(g, .32, k.railH + .24, .34, [x, (k.railH + .24) / 2 - .02, z], { r: .05, seed: z }); } }
  },
  landing(g, c) { const { L, w } = c, R = rng(c.seed + 5); for (let i = 0; i < 7; i++) { g.set(M.PATH, R()); const x = R.range(-.62, .62) * w * .75, z = L + .35 + R() * 1.0; g.with({ p: [x, .0, z], r: [0, R() * 3, 0] }, q => q.stone(R.range(.2, .34), .06, R.range(.2, .3), { planes: 11, seed: i })); } },

  ...ANNEX,
  ...EXTRA_KIT,

  // ---- ground
  turfOpt: {}, cliffOpt: {}, boulderOpt: {},
  island(g, c) { const { k, land } = c, y1 = land.water - .7; K.turf(g, land, k.turfOpt); K.skirt(g, land, y1); for (const loop of land.rim(0, .3)) { g.set(M.ROCK, .5); k.cliff(g, c, loop, y1); } },
  cliff(g, c, loop, y1) { const { k, land } = c; K.columns(g, loop, { y1, ...k.cliffOpt }); g.set(M.ROCK, .5); if (k.boulderOpt) K.boulders(g, loop, { y: land.water + .02, ...k.boulderOpt }); },
  rimTufts(g, c, o = {}) { const { land } = c, R = rng(31); for (const loop of land.rim(0, .3)) for (const p of loop) { if (R() < (o.skip ?? .35)) continue; const q = R.range(-.25, .08); K.tuft(g, [p.x + p.nx * q, land.top(p.x, p.z, 0) - .02, p.z + p.nz * q], R.range(.14, .3) * (o.s ?? 1), 5, R, o); } },
  dress(g, c) { const { land } = c; c.k.rimTufts(g, c); K.scatter(land, .5, 1, (x, z, d, f, R) => { if (d > -.18 || f < .12) return; if (c.onPath(x, z)) return; if (R() < .55) K.tuft(g, [x, land.top(x, z), z], R.range(.16, .32), 6, R); }); },
  water(g, c) { K.sea(g, c.land.water); }, env: null,
};

// ---- entry points: build a part's geometry in its local frame ---------------------------------------------------
const base = (st, plan, x) => ({ st, m: plan.m, k: st.kit, plan, land: plan.land, ...x });
/** Tower context. Counts that go around the tower follow its girth, so stones keep their size when it is widened. */
function towerCtx(st, plan, t, x) {
  const R = plan.tr(t), q = R / (plan.m.towerR * (.55 + .45 * t.k)), c = base(st, plan, { R, H: plan.th(t), kk: plan.tk(t), ...x }); if (Math.abs(q - 1) > .01) { const k = c.k = { ...st.kit }; for (const n of ['corbelN', 'merlonN', 'drumN']) if (typeof st.kit[n] === 'number') k[n] = Math.max(3, Math.round(st.kit[n] * q)); if (typeof st.kit.roofRows === 'number') k.roofRows = Math.max(4, Math.round(st.kit.roofRows * (c.kk / t.k))); }
  c.slitCtx = o => { const z = plan.size(o); return z === plan.m.slit ? c : { ...c, m: { ...plan.m, slit: z } }; }; return c;
}
export function towerBody(g, st, plan, t) { const c = towerCtx(st, plan, t, { seed: +t.id.slice(1) || 1, idx: plan.s.towers.indexOf(t), ops: plan.openingsOn(t.id) }); c.rng = rng(c.seed); c.k.towerBody(g, c); }
export function towerTop(g, st, plan, t, idx) { const c = towerCtx(st, plan, t, { seed: 1, idx, ops: [] }); c.rng = rng(7); c.k.towerTop(g, c); }
/** Where stairs reach the wall walk: [side, from, to]. The parapet on that side opens there. */
export const wallGaps = (plan, f) => { const G = []; for (const e of plan.E.values()) if (e.gap && e.host === f.id) G.push(e.A.i > 0 ? [1, ...e.gap] : [-1, f.L - e.gap[1], f.L - e.gap[0]]); return G; };
const clear = (runs, gaps) => { for (const [, p, q] of gaps) runs = runs.flatMap(([a, b]) => q < a || p > b ? [[a, b]] : [[a, p], [q, b]].filter(r => r[1] - r[0] > .2)); return runs; };
export function wall(g, st, plan, f) {
  const c = base(st, plan, { L: f.L, h: f.h, t: f.t, f, x0: f.r0 * .72, x1: f.L - f.r1 * .72, r0: f.r0, r1: f.r1, seed: +f.id.slice(1) || 1, gaps: wallGaps(plan, f), ops: plan.openingsOn(f.id).map(o => ({ ...o, u: f.u(o.s) })).sort((a, b) => a.u - b.u) }); c.rng = rng(c.seed); st.kit.wall(g, c);
  if (f.e0 !== f.e1) shear(g, f.e, (x, y) => smooth(-.12, .42, y));
}
/** Climb along x: the foot stays on the ground, everything above follows e(x). Courses follow the slope. */
function shear(g, e, k, ax = 0) {
  const P = g.P.a, N = g.N.a, L = g.L.a, n = g.count, h = .05; for (let i = 0; i < n; i++) { const j = i * 3, x = P[j + ax], y = P[j + 1], q = k(x, y), d = e(x) * q, s = (e(x + h) - e(x - h)) / (2 * h) * q, own = Math.abs(L[j + 1] - y) < .002; P[j + 1] = y + d; if (own) L[j + 1] = y + d - e(x); N[j + ax] -= s * N[j + 1]; const l = Math.hypot(N[j], N[j + 1], N[j + 2]) || 1; N[j] /= l; N[j + 1] /= l; N[j + 2] /= l; }
}
const hallCtx = (st, plan, F, f = F, j = 0) => { const c = base(st, plan, { f, kind: f.kind, W: f.W, D: f.D, H: f.H, h: f.H, rise: f.rise, lean: f.lean, R: plan.m.towerR, kk: 1, idx: 0, t: .34, seed: (+f.id.slice(1) || 1) + j * 17, cell: j, top: F.k.top, ops: F.opsOf(j, plan.openingsOn(f.id)) }); c.rng = rng(c.seed); return c; };
/** A round building borrows the tower hooks: same context, its own girth, windows as slits, doors kept apart. */
function roundCtx(st, plan, f) { const c = hallCtx(st, plan, f), all = c.ops.map(o => ({ ...o, s: (o.s - .5) / 4 })), q = f.R / plan.m.towerR, k = c.k = { ...st.kit, mark: c }; c.R = f.R; for (const n of ['corbelN', 'merlonN', 'drumN']) if (typeof st.kit[n] === 'number') k[n] = Math.max(3, Math.round(st.kit[n] * q)); c.ops = all.filter(o => o.kind !== 'door'); c.doors = all.filter(o => o.kind === 'door'); c.slitCtx = o => ({ ...c, m: { ...plan.m, slit: plan.size(o) } }); return c; }
/** Run fn once per wing of a building, in that wing's own frame. */
const wings = (g, f, fn) => f.cells.length < 2 ? fn(g, f, 0) : f.cells.forEach((q, j) => { const x = q.x - f.x, z = q.z - f.z; g.with({ p: [x * f.c - z * f.s, 0, x * f.s + z * f.c], r: [0, q.r - f.r, 0] }, w => fn(w, q, j)); });
export function hall(g, st, plan, f) { if (f.R) st.kit.roundBody(g, roundCtx(st, plan, f)); else wings(g, f, (w, q, j) => st.kit.hall(w, hallCtx(st, plan, f, q, j))); }
export function hallRoof(g, st, plan, f) { if (f.R) { const c = roundCtx(st, plan, f); c.ops = c.doors = []; st.kit.hallRoof(g, c); } else wings(g, f, (w, q, j) => { const c = hallCtx(st, plan, f, q, j); c.ops = []; st.kit.hallRoof(w, c); }); }
/** Hub height, distance out and length of a windmill's sails. */
export const sailFrame = (st, plan, f) => ({ y: f.H - .28, z: f.R + .66, l: Math.min(f.R * 1.95, f.H - 1.5), ...(st.kit.sailAt?.(f) || {}) });
export function sails(g, st, plan, f, s) { const c = hallCtx(st, plan, f); c.ops = []; st.kit.sails(g, { ...c, l: s.l }); }
/** Stairs, balconies and docks. */
export function extra(g, st, plan, e) { const c = base(st, plan, { ...e, y0: e.y, ops: [], seed: +e.id.slice(1) || 1 }); c.rng = rng(c.seed); st.kit[e.kind](g, c); if (e.kind !== 'dock') settle(g, e); }
export function paving(g, st, plan, q, y) { const c = base(st, plan, { ...q, y, seed: +q.id.slice(1) || 1 }); c.rng = rng(c.seed); st.kit.paving?.(g, c); }
export function brace(g, st, plan, f) { const c = base(st, plan, { ...f, f, seed: f.seed, ops: [] }); c.rng = rng(c.seed); st.kit.brace(g, c); }
export function bridge(g, st, plan, b) {
  const k = st.kit, na = k.arches === 0 ? 0 : Math.max(1, Math.round(k.arches * b.L / 10)), c = base(st, plan, { L: b.L, w: b.w, b, seed: b.seed, y1: plan.land.water - .7 - b.e0, na, piers: [], docks: b.docks }); c.rng = rng(c.seed);
  c.eachArch = fn => { const pw = k.pierW, s0 = .55, sp = (b.L - .35 - s0 - pw * (na - 1)) / na, sy = Math.min(k.spring, k.archTop - .25); for (let i = 0; i < na; i++) fn(s0 + i * (sp + pw) + sp / 2, sp / 2, sy, k.archTop - sy, i); };
  for (let i = 1; i < na; i++) { const pw = k.pierW, s0 = .55, sp = (b.L - .35 - s0 - pw * (na - 1)) / na; c.piers.push(s0 + i * (sp + pw) - pw / 2); } st.kit.bridge(g, c); if (Math.abs(b.e1 - b.e0) > .01) shear(g, z => (b.e1 - b.e0) * smooth(0, b.L, z), (z, y) => smooth(c.y1 + .2, c.y1 + 1.2, y), 2);
}
export function island(g, st, plan) {
  const c = base(st, plan, { seed: 1, land: { ...plan.land, top: plan.land.low } }); c.onPath = onPath(plan); c.rng = rng(1); st.kit.island(g, c);
  for (const T of plan.land.terraces()) g.with({ p: [0, T.e, 0] }, q => st.kit.terrace(q, { ...c, land: T, raised: T.e }, -T.e - .3));
}
export function dress(g, st, plan) { const c = base(st, plan, { seed: 1 }); c.onPath = onPath(plan); c.rng = rng(1); st.kit.dress?.(g, c); for (const T of plan.land.terraces()) g.with({ p: [0, T.e, 0] }, q => st.kit.rimTufts?.(q, { ...c, land: T, raised: T.e })); }
export function env(g, st, plan) { const c = base(st, plan, { seed: 1 }); c.rng = rng(1); st.kit.env?.(g, c); }
export function water(g, st, plan) { const c = base(st, plan, { seed: 1 }); st.kit.water?.(g, c); }
/** Keeps plants off bridge heads. */
const onPath = plan => (x, z, r = 0) => { for (const b of plan.B.values()) { const rx = x - b.p0[0], rz = z - b.p0[2], a = rx * b.dx + rz * b.dz, q = Math.abs(rx * b.dz - rz * b.dx); if (a > -1.2 && a < b.L + 1.5 && q < b.w * .62 + r) return true; } for (const q of plan.G.values()) if (q.kind === 'path' && q.d(x, z) < r + .08) return true; for (const e of plan.E.values()) if (e.low && e.host ? e.boxes.some(b => { const u = x - b.x, v = z - b.z; return Math.abs(u * b.c - v * b.s) < b.hx + .2 && Math.abs(u * b.s + v * b.c) < b.hz + .2; }) : e.kind === 'dock' && Math.hypot(x - e.x, z - e.z) < e.w * .8 + r) return true; return false; };
/** Style authoring entry: fills in every kit hook and metric that a style leaves out. */
export function defineStyle(st) { st.kit = { ...DEFAULT, ...(st.kit || {}) }; for (const k of ['turfOpt', 'cliffOpt', 'boulderOpt', 'tileOpt']) if (st.kit[k] !== null) st.kit[k] = { ...(DEFAULT[k] || {}), ...(st.kit[k] || {}) }; const m = st.metrics || {}; st.metrics = { ...METRICS, ...m, gate: { ...METRICS.gate, ...m.gate }, win: { ...METRICS.win, ...m.win }, slit: { ...METRICS.slit, ...m.slit } }; st.land = st.land || {}; return st; }
