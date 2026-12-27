import { C, S } from '../render/common.glsl.js';
import { defineStyle, DEFAULT } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { carve } from '../core/mesher.js';
import { LIB } from './_glsl.js';
import { tilesOn, torus, loopTube, rod, sprite, spindle, GC } from './_gc_lib.js';
const { M, TAU, PI, clamp, mix, rng, polar } = K;
// WALL mirror tiles drawn in the shader; A, ROOF separate tiles; TRIM, METAL chrome; ROCK foil facets; B acrylic; C acrylic edges; FX star glints
const TS = .17;

/** Chrome band of revolution from a profile. */
const band = (g, pts, seg = 56) => g.lathe(K.fillet(pts, .03, 2), { seg, crease: 45 });
/** Mirror ball from angle b0 up, with chrome ribs and a knob. */
function ball(g, r, y, o = {}) {
  const b0 = o.b0 ?? -.35, nu = o.nu ?? 40, nv = o.nv ?? 15, at = (u, v) => { const a = u * TAU, b = mix(b0, PI / 2 * .985, v), k = Math.cos(b) * r; return [Math.sin(a) * k, y + Math.sin(b) * r, Math.cos(a) * k]; };
  g.set(M.D, .5); g.with({ p: [0, y, 0] }, q => q.lathe(K.sample(t => { const b = mix(b0, PI / 2, t); return [Math.max(Math.cos(b) * r * .992, .004), Math.sin(b) * r * .992]; }, 14), { seg: nu, crease: 80 }));
  g.set(M.A, .5); tilesOn(g, at, nu, nv, { gap: .035, jit: .065, lift: .012, seed: o.seed ?? 5 });
  const n = o.ribs ?? 10; g.set(M.METAL, .5); for (let i = 0; i < n; i++) g.tube(K.sample(t => { const p = at(i / n, .1 + t * .9), k = 1.012; return [p[0] * k, y + (p[1] - y) * k, p[2] * k]; }, 9), .026 * (o.rs ?? 1), { seg: 5, sub: 1, cap: false });
  if (o.knob !== false) K.finial(g, [0, y + r * .985, 0], r * .17, r * .055, { prof: [[1.6, 0], [1.5, .12], [.7, .2], [.55, .32], [1, .48], [1, .6], [.4, .76], [.25, .9], [.02, 1]] });
}
/** Pointed vault outline, convex sides. half width w, from y0 to y0+h. */
const vault = (w, h, n = 9) => { const L = K.sample(t => [-w * (1 - t) ** 1.0 * (1 + .55 * t), h * t ** .86], n); return [...L, ...L.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; };
/** The gate's crown: a tiled vault with chrome edges, along Z. */
function crown(g, w, h, T, y) {
  const P = K.resample(vault(w, h), .05), n = P.length - 1, at = z => (u, v) => { const f = u * n, i = clamp(Math.floor(f), 0, n - 1), k = f - i; return [mix(P[i][0], P[i + 1][0], k), y + mix(P[i][1], P[i + 1][1], k), z(v)]; }, len = K.resample(vault(w, h), .05).reduce((a, p, i, A) => i ? a + Math.hypot(p[0] - A[i - 1][0], p[1] - A[i - 1][1]) : 0, 0);
  g.set(M.D, .5); g.surf((u, v) => at(q => (.5 - q) * T)(u, v), n, 1, {}); const nu = 2 * Math.round(len / .42), nv = Math.max(2, Math.round(T / .205)); g.set(M.A, .5); tilesOn(g, at(q => (.5 - q) * T), nu, nv, { gap: .04, jit: .05, lift: .02, seed: 11, up: true });
  for (const s of [1, -1]) { g.set(M.WALL, .5); const b = g.count, ym = y + h * .3; g.v([0, ym, s * T / 2], [0, 0, s], [0, ym, 0], 0); P.forEach(p => g.v([p[0], y + p[1], s * T / 2], [0, 0, s], [p[0], y + p[1], 0], 0)); for (let i = 0; i < n; i++) s > 0 ? g.tri(b, b + i + 2, b + i + 1) : g.tri(b, b + i + 1, b + i + 2); g.tri(...(s > 0 ? [b, b + 1, b + n + 1] : [b, b + n + 1, b + 1]));
    g.set(M.METAL, .5); g.tube(P.filter((_, i) => i % 3 === 0 || i === n).map(p => [p[0] * 1.01, y + p[1] + .01, s * T / 2]), .06, { seg: 8, sub: 1 }); rod(g, [-w, y, s * T / 2], [w, y, s * T / 2], .055); }
  rod(g, [0, y + h, -T / 2], [0, y + h, T / 2], .05); for (const s of [-1, 1]) rod(g, [s * w, y, -T / 2], [s * w, y, T / 2], .055);
}
/** Streamlined steps on the shore either side of a bridge head. */
function decoSteps(g, c, loop) {
  for (const r of K.quayRuns(c, loop, { reach: 4.4, end: .3, min: 1.2, pad: -.05 })) {
    const n = r.length, ease = i => { const t = i / (n - 1); return Math.min(1, Math.min(t, 1 - t) * 5) ** .5; };
    for (let j = 0; j < 4; j++) { const P = r.map((p, i) => { const o = .16 + j * .12 * ease(i), y = .1 - j * .2; return [p.x + p.nx * o, y, p.z + p.nz * o]; }); g.set(M.METAL, .5); g.tube(P, .055, { seg: 7, sub: 1 });
      if (j < 3) { const at = (u, v) => { const f = u * (n - 1), i = clamp(Math.floor(f), 0, n - 2), k = f - i, q = o => { const a = r[i], b = r[i + 1], e = mix(ease(i), ease(i + 1), k), d = .16 + (j + o) * .12 * e; return [mix(a.x + a.nx * d, b.x + b.nx * d, k), .1 - (j + o) * .2, mix(a.z + a.nz * d, b.z + b.nz * d, k)]; }; return q(1 - v); }; g.set(M.TRIM, .3 + j * .2); g.surf(at, n * 2, 1, { flip: true }); if (j === 0) { g.set(M.A, .5); tilesOn(g, at, Math.round(r.len / .24), 1, { flip: true, jit: .1, gap: .05, lift: .03, seed: 21 }); } } }
  }
}

export default defineStyle({
  id: 'disco', n: 36, name: 'Disco mirror', blurb: 'Mirror balls, chrome and rainbow acrylic over a violet sea at sundown.', accent: '#2bffc4', chrome: { bg: '#3a2747', hi: '#ff9a5c', ink: '#f6e6f2' },
  glass: ['B', 'FX'], horizon: 15.8,
  sun: { az: -140, el: 30, color: '#ffd9b0', int: 1.6, soft: .0016 }, amb: { sky: '#b9a4c8', gnd: '#4b3453', k: .6 }, exposure: 1.0, tone: 'none',
  post: { mirror: true, ao: { r: .8, k: .8, tint: '#1c1022' }, bloom: .34, bloomTh: .95, bloomSpread: .8 },
  land: { rough: 0, dome: 0, wob: .16 },
  metrics: { gate: { w: 1.6, h: 2.45 }, win: { w: .92, h: 1.34 }, slit: { w: .22, h: .62 }, roofH: 2.35, gateH: 4.5, gateW: 2.75, bridgeW: 2.0 },
  kit: {
    prof: t => 1 + .52 * (1 - clamp(t / .44)) ** 2.1, stringcourse: false, quoins: false, pilasters: false, drumH: .22, eave: 1.12, ringOut: 1.29, tileW: .27, tileH: .25, barge: true, bargeMat: M.METAL, ridgeMat: M.METAL, roofSag: 0, pinnacleMat: M.METAL, drumN: 9,
    tileOpt: { shape: 'square', lift: .012, thick: .02, jit: .02, over: 1.02, drop: 0, nu: 1, fit: .95, cut: 0 }, braceMat: M.WALL,
    towerBody(g, c) {
      const { R, H, k } = c, L = TAU * R, n = Math.round(L / (TS * .95)), ku = n * TS / L; g.set(M.WALL, .5);
      const ops = c.ops.map(o => { const z = c.plan.size(o); return { u: ((o.s % 1 + 1) % 1) * L, v: o.v, w: z.w, h: z.h, shape: z.shape, splay: .3, round: .03 }; });
      carve(g, { aux: () => TAU / n, u0: 0, u1: L, v0: -.4, v1: H - .3, w0: R - .45, w1: R, wrap: true, step: .3, vstep: .2, fine: .07, round: .03, openings: ops, map: (u, v, w) => { const a = u / R, r = w * k.prof(clamp(v / H), a, c); return [Math.sin(a) * r, v, Math.cos(a) * r]; }, loc: (u, v, w) => [u * ku, v, w] });
      k.towerFoot(g, c); k.towerDeco(g, c);
      for (const o of c.ops) { const a = o.s * TAU, r = R * k.prof(clamp(o.v / H), a, c), cc = c.slitCtx(o); g.with({ p: polar(a, r, o.v), r: [0, a, 0] }, q => k.slit(q, cc)); g.with({ p: polar(a, r - .26, o.v), r: [0, a, 0] }, q => k.slitFill(q, cc)); }
    },
    towerFoot(g, c) {
      const r0 = c.R * c.k.prof(0); g.set(M.METAL, .5); band(g, [[r0 - .12, .1], [r0 + .02, .2], [r0 + .2, .2], [r0 + .24, .0], [r0 + .26, -.2]]); torus(g, r0 + .06, .2, .07); torus(g, r0 + .24, .16, .055);
      g.set(M.TRIM, .7); band(g, [[r0 + .2, .02], [r0 + .62, .02], [r0 + .66, -.2]]); sprite(g, [0, r0 * .42 - .35, 0], .62, .9, r0 * 1.02);
    },
    towerDeco(g, c) { // twin chrome pipes that run down the shaft and sweep out over the foot
      const { R, H, k } = c; g.set(M.METAL, .5); const f = y => R * k.prof(clamp(y / H)) + .05; for (const a of [.22, .22 + TAU / 3, .22 + TAU * 2 / 3]) for (const [d, y1, w] of [[0, H - .78, .062], [.085, H - .9, .034]]) g.tube([[a - .2 + d, y1 + .16], [a - .07 + d, y1 + .13], [a + d, y1 - .06], ...[.74, .6, .46, .34, .24, .15, .07, .03].map(t => [a + d, H * t])].map(([q, y]) => polar(q, f(y) + (y > H - .72 ? .0 : .0), y)), w, { seg: 7, sub: 3 });
    },
    slit(g, c) { const z = c.m.slit; g.set(M.METAL, .5); K.mould(g, { ...z, tw: .07, td: .1, z: .02 }); }, slitFill(g, c) { const z = c.m.slit; g.set(M.GLASS, .3); K.pane(g, { shape: z.shape, w: z.w * 1.3, h: z.h * 1.1 }); },
    corbels(g, c) {
      const { R, H, k } = c, ro = R * k.ringOut, r = R * k.prof(1), pr = v => [mix(r, ro - .03, v ** .75 * (1.25 - .25 * v)), H - .62 + .7 * v ** 1.15], n = Math.round(TAU * R / (TS * 1.05)); g.set(M.D, .5); g.lathe(K.sample(pr, 7), { seg: 48, crease: 80 });
      g.set(M.A, .5); tilesOn(g, (u, v) => { const [q, y] = pr(v); return polar(u * TAU, q, y); }, n, 4, { gap: .05, jit: .1, lift: .02, seed: 9 }); g.set(M.METAL, .5); torus(g, r + .02, H - .64, .05);
    },
    parapet(g, c) { const { R, H, k } = c, ro = R * k.ringOut; g.set(M.METAL, .5); band(g, [[ro - .06, H + .04], [ro + .02, H + .06], [ro + .05, H + .16], [ro + .03, H + .34], [ro - .12, H + .34], [ro - .16, H + .1], [.05, H + .1]]); torus(g, ro + .015, H + .36, .10); torus(g, ro + .01, H + .05, .055); }, drum: null,
    roof(g, c) { const { R, H, k, kk } = c, h = c.m.roofH * kk, mini = !!c.mini, r = Math.min(R * k.eave, h * .66), y = H + (mini ? k.drumH + Math.max(h - r - .06, r * .2) : .3 + Math.max(h - R * 1.62, .06)); if (mini) { g.set(M.METAL, .5); torus(g, R * k.eave, H + k.drumH + .02, .05); }
      const q = R * k.eave / r; g.with({ s: [q, 1, q] }, z => ball(z, r, y, { nu: mini ? 22 : Math.max(24, Math.round(TAU * r / .25)), nv: mini ? 9 : 14, ribs: mini ? 6 : 10, b0: mini ? -.7 : -.5, rs: mini ? .8 : 1 })); if (!mini) sprite(g, [0, y, 0], .8, .5, r * 1.02); },
    finial: null, flag: null,

    battlement(g, c, a, b, s) { const { h, t } = c, z = s * (t / 2 - .02); g.set(M.METAL, .5); rod(g, [a, h - .02, z], [b, h - .02, z], .075); rod(g, [a, h - .3, z + s * .02], [b, h - .3, z + s * .02], .03); if (s > 0) { g.set(M.TRIM, .5); g.with({ p: [(a + b) / 2, h - .14, 0] }, q => q.box(b - a, .24, t - .02, { r: .03 })); g.set(M.A, .5); tilesOn(g, (u, v) => [mix(a, b, u), h - .02, (.5 - v) * (t - .2)], Math.round((b - a) / .26), 4, { gap: .04, jit: .07, lift: .01, seed: 31, up: true }); } },
    wallDeco(g, c) {
      const { L, h, t } = c; g.set(M.METAL, .5); for (const [a, b] of c.runs) for (const s of [1, -1]) { rod(g, [a, .1, s * (t / 2 + .05)], [b, .1, s * (t / 2 + .05)], .06); rod(g, [a, .02, s * (t / 2 + .3)], [b, .02, s * (t / 2 + .3)], .04); }
      if (L < 6.5 || c.f.h < 2.4) return; const free = u => c.ops.every(o => Math.abs(o.u - u) > (o.kind === 'gate' ? 1.8 : 1.15)), u = [.36, .345, .4, .3, .6, .655, .5, .2, .8].map(f => f * L).find(u => free(u) && u > c.x0 + 1.7 && u < c.x1 - 1.7); if (u === undefined) return; const y = h - .55, r = .84;
      g.with({ p: [u, 0, -t / 2 - .42] }, q => { q.set(M.WALL, .5, TAU / 28); q.lathe([[r, -.3], [r, y]], { seg: 28, vy: true, ref: 28 * TS / TAU }); q.set(M.METAL, .5); torus(q, r + .03, y, .06, { seg: 36 }); torus(q, r + .05, .06, .07, { seg: 36 }); ball(q, r * .97, y, { nu: 26, nv: 9, b0: .05, ribs: 0, seed: 8 }); });
    },
    gatehouse(g, c, o) {
      const { m } = c, w = m.gateW, T = m.gateT, H = m.gateH, z = m.gate, hw = z.w / 2; g.set(M.WALL, .5);
      carve(g, { aux: () => 0, u0: o.u - w / 2, u1: o.u + w / 2, v0: -.4, v1: H - .04, w0: -T / 2, w1: T / 2, step: .5, vstep: .45, fine: .085, round: .03, openings: [{ u: o.u, v: -.6, w: z.w, h: z.h + .6, shape: z.shape, round: .03 }], map: (u, v, q) => [u, v, q], loc: (u, v, q) => [u, v, q] });
      g.with({ p: [o.u, 0, 0] }, q => { crown(q, w / 2 - .02, 1.95 * (w / 2.75) ** .5, T - .1, H); q.set(M.METAL, .5); for (const a of [-1, 1]) for (const s of [-1, 1]) rod(q, [a * w / 2, -.1, s * T / 2], [a * w / 2, H, s * T / 2], .055); });
      for (const s of [1, -1]) g.with({ p: [o.u, 0, s * T / 2], r: [0, s < 0 ? PI : 0, 0] }, q => {
        const cy = Math.max(z.h - hw, .4), Ro = hw + 1.42, F = -.62, n = 40, arc = (r, f) => K.sample(t => { const a = mix(F, PI - F, t); return [Math.cos(a) * r, Math.max(.02, cy + Math.sin(a) * r)]; }, f), A = arc(Ro, n), head = K.headPath(z.shape, z.w + .1, z.h + .05, 24);
        // fan plate: panels between the spikes, in violet mirror
        q.set(M.E, .5); const I = K.resample(head, .05), O = i => { const p = I[i], a = Math.atan2(p[1] - cy, p[0]); let e = p[1] < cy ? Math.atan2(p[1] - cy, p[0]) : a; const k = clamp((e < -PI / 2 ? e + TAU : e), F, PI - F); return [Math.cos(k) * Ro, Math.max(.02, cy + Math.sin(k) * Ro)]; }, b = q.count; I.forEach((p, i) => { const e = O(i); q.v([p[0], p[1], .1], [0, 0, 1], [p[0], p[1], 0], 0); q.v([e[0], e[1], .1], [0, 0, 1], [e[0], e[1], 1], 0); }); for (let i = 0; i < I.length - 1; i++) { const a = b + i * 2; q.quad(a, a + 1, a + 3, a + 2); }
        q.set(M.METAL, .5); q.tube(A.map(p => [p[0], p[1], .08]), .07, { seg: 8, sub: 1 }); K.mould(q, { ...z, w: z.w + .06, h: z.h + .03, tw: .17, td: .24, r: .07, z: .1 }); K.mould(q, { ...z, w: z.w + .34, h: z.h + .17, tw: .07, td: .18, r: .03, z: .1 });
        const N = 15; for (let i = 0; i < N; i++) { const a = mix(F + .12, PI - F - .12, i / (N - 1)), L = [1.12, 1.62, 1.24, 1.72][(i + 1) % 4], x = Math.cos(a), y = Math.sin(a), r0 = hw + .12, p = [x * r0, cy + y * r0]; if (p[1] + y * L < .05) { if (p[1] < .1) continue; } const l = y < 0 ? Math.min(L, Math.max(.4, (p[1] - .06) / -y)) : L; q.set(M.METAL, .3 + .5 * K.hash(i, 5)); q.with({ p: [p[0], p[1], .17], r: [0, 0, a - PI / 2] }, v => v.with({ r: [-.05, 0, 0] }, t => spindle(t, .15, l * 1.25, { seg: 4, crease: 25, n: 10 }))); }
      });
      sprite(g, [o.u, z.h * .52, 0], .95, .2, 0);
    },
    gateTrim(g, c) { const z = c.m.gate; g.set(M.METAL, .5); K.mould(g, { ...z, tw: .16, td: .2, r: .06, z: .04 }); }, gateDeco: null,
    gateFill(g, c) { const z = c.m.gate; g.set(M.GLOW, .5); const d = c.m.gateT / 2 - .34; for (const r of [0, PI]) g.with({ r: [0, r, 0] }, q => K.pane(q, { shape: z.shape, w: z.w * 1.02, h: z.h * 1.01, z: d })); },
    winTrim(g, c) { const z = c.m.win; g.set(M.METAL, .5); K.mould(g, { ...z, tw: .11, td: .14, r: .045, z: .03 }); K.mould(g, { ...z, w: z.w + .2, h: z.h + .1, tw: .045, td: .09, r: .02, z: .02 }); if (z.shape !== 'circle') { K.slab(g, z.w + .34, .08, .18, [0, -.05, .06], { r: .035 }); } },
    winFill(g, c, o) { const z = c.m.win; for (const s of [0, PI]) g.with({ r: [0, s, 0] }, q => { q.set(M.GLASS, .5); K.pane(q, { shape: z.shape, w: z.w * 1.02, h: z.h * 1.01, z: .06 }); q.set(M.METAL, .5); if (z.w > .3) rod(q, [0, 0, .08], [0, z.h * .98, .08], .022); }); },
    door(g, c) { const z = c.m.gate; g.set(M.METAL, .5); K.mould(g, { ...z, tw: .14, td: .18, r: .05, z: .04 }); g.set(M.GLOW, .4); K.pane(g, { shape: z.shape, w: z.w, h: z.h, z: -.2 }); g.set(M.METAL, .5); rod(g, [0, 0, -.17], [0, z.h * .98, -.17], .03); K.slab(g, z.w + .5, .12, .5, [0, .02, .24], { r: .04 }); },

    arches: 0,
    bridge(g, c) {
      const { L, w } = c, z0 = -.75, z1 = L + .55, hw = w / 2, h = .62, T = .075, n = Math.max(2, Math.round(L / 2.6)); c.piers = [];
      // see-through sheets: both faces of the deck, both faces of each side
      const sheet = (P, nx, ny, id) => { g.set(M.B, id); g.surf((u, v) => [0, 1, 2].map(k => mix(mix(P[0][k], P[1][k], u), mix(P[3][k], P[2][k], u), v)), nx, ny, { loc: (u, v, p) => [p[0], p[1], p[2]] }); };
      sheet([[-hw, .15, z1], [hw, .15, z1], [hw, .15, z0], [-hw, .15, z0]], 2, 24, .1); sheet([[hw, 0, z1], [-hw, 0, z1], [-hw, 0, z0], [hw, 0, z0]], 2, 24, .3);
      for (const s of [-1, 1]) { const x = s * hw, a = s > 0 ? z1 : z0, b = s > 0 ? z0 : z1; sheet([[x, 0, a], [x, 0, b], [x, h, b], [x, h, a]], 24, 2, .6); const xi = x - s * T; sheet([[xi, .15, b], [xi, .15, a], [xi, h, a], [xi, h, b]], 24, 2, .8); }
      g.set(M.C, .5); for (const s of [-1, 1]) { const x = s * (hw - T / 2); g.with({ p: [x, h, (z0 + z1) / 2] }, q => q.box(T * .9, .022, z1 - z0, { r: .008, div: [0, 0, 20] })); for (const z of [z0, z1]) g.with({ p: [x, h / 2, z] }, q => q.box(T, h, .025, { r: .008 })); g.with({ p: [s * hw, 0, (z0 + z1) / 2] }, q => q.box(.02, .02, z1 - z0, { r: .008, div: [0, 0, 20] })); g.with({ p: [s * (hw - T), .155, (z0 + z1) / 2] }, q => q.box(.014, .014, z1 - z0, { r: .005, div: [0, 0, 20] })); }
      g.set(M.C, .15); for (let i = 1; i < n; i++) { const z = mix(z0, z1, i / n); g.with({ p: [0, .156, z] }, q => q.box(w - .1, .012, .022, { r: .005 })); for (const s of [-1, 1]) g.with({ p: [s * hw, h / 2, z] }, q => q.box(.012, h, .022, { r: .005 })); } for (const z of [z0, z1]) g.with({ p: [0, .075, z] }, q => q.box(w, .15, .02, { r: .006 }));
      // two loose plates lead onto the rock
      for (const [z, a, s, y] of [[L + 1.15, .06, 1.5, .11], [L + 1.95, .10, 1.15, .07]]) g.with({ p: [.12, y, z], r: [0, a, 0] }, q => { q.set(M.B, .95); q.surf((u, v) => [(u - .5) * s, .03, (.5 - v) * s], 2, 2, { loc: (u, v, p) => [p[0], p[1], p[2] + z] }); q.set(M.TRIM, .2); for (let i = 0; i < 4; i++) q.with({ r: [0, i * PI / 2, 0] }, t => t.with({ p: [0, .02, s / 2] }, x => x.box(s, .02, .012, { r: .004 }))); });
    },

    turfOpt: { lip: false }, cliffOpt: { w: [.75, 1.5], flare: .36, bevel: .045, round: .5, drop: .03, split: .28, jit: 0, jz: .22, out: .02, y0: -.2, fit: 1.06 }, boulderOpt: { density: .75, s: [.5, .92], out: .62, planes: 9, bevel: .06, round: .5 },
    island(g, c) {
      const { k, land } = c, y1 = land.water - .7; K.turf(g, land, { lip: false, mat: M.GROUND }); K.skirt(g, land, y1);
      for (const loop of land.rim(0, .24)) {
        const isl = land.isIslet(loop[0].x, loop[0].z), n = loop.length, top = (x, z) => land.top(x, z); k.cliff(g, c, loop, y1); g.set(M.METAL, .5); loopTube(g, loop, .085, p => top(p.x, p.z) + .05, { out: .03 });
        if (isl) { const q = land.islets.reduce((a, s) => Math.hypot(s.x - loop[0].x, s.z - loop[0].z) < Math.hypot(a.x - loop[0].x, a.z - loop[0].z) ? s : a); fan(g, land, loop, q.x, q.z); }
        else tilesRim(g, land, loop, 4, .235);
      }
      for (const off of [1.13]) for (const loop of land.rim(-off, .3)) if (!land.isIslet(loop[0].x, loop[0].z)) { g.set(M.METAL, .5); loopTube(g, loop, off < 1.3 ? .075 : .06, p => land.top(p.x, p.z) + (off < 1.3 ? .07 : .03)); }
    },
    terrace(g, c, y1) { const { k, land } = c; K.turf(g, land, { lip: false, mat: M.GROUND, step: .3 }); K.skirt(g, land, y1); for (const loop of land.rim(0, .28)) { if (loop.length < 8) continue; if (land.isIslet?.(loop[0].x, loop[0].z)) fan(g, land, loop, loop.reduce((a, p) => a + p.x, 0) / loop.length, loop.reduce((a, p) => a + p.z, 0) / loop.length); else tilesRim(g, land, loop, 4, .235); k.cliff(g, c, loop, y1); g.set(M.METAL, .5); loopTube(g, loop, .075, p => land.top(p.x, p.z, 0) + .04, { out: .03 }); } },
    cliff(g, c, loop, y1) { const e = c.raised, b = c.k.boulderOpt; g.set(M.ROCK, .5); DEFAULT.cliff(g, e ? { ...c, k: { ...c.k, boulderOpt: { ...b, s: [Math.min(.5, e * .35), Math.min(.92, e * .6)], out: .35 } } } : c, loop, y1); if (!c.raised) decoSteps(g, c, loop); },
    rimTufts: null, dress(g, c) { const { land } = c; for (const loop of land.rim(0, .3)) { const R = rng(5); for (let i = 0; i < loop.length; i++) if (R() < .035) { const p = loop[i]; sprite(g, [p.x + p.nx * .05, land.top(p.x, p.z, 0) + .1, p.z + p.nz * .05], R.range(.2, .42), .7, 0); } } },
    landing: null,

    chimney(g, c, p, h) { g.set(M.METAL, .5); g.with({ p }, q => { for (const [x, z, k] of [[0, 0, 1], [.17, .06, .8], [-.05, .18, .65]]) { q.with({ p: [x, 0, z] }, t => { t.lathe([[.085, -.3], [.085, h * k], [.11, h * k + .02], [.11, h * k + .08], [.07, h * k + .09]], { seg: 14, crease: 40 }); }); } }); },
    ridge(g, c, o) { g.set(M.METAL, .5); rod(g, [-o.L / 2, o.y + .03, 0], [o.L / 2, o.y + .03, 0], .07); if (!o.small) for (const s of [-1, 1]) g.with({ p: [s * (o.L / 2 - .05), o.y + .2, 0] }, q => ball(q, .17, 0, { nu: 14, nv: 9, b0: -1.4, ribs: 0, knob: false })); },
    hallTrim(g, c) { const { W, D, H, rise, lean } = c, f = [[-W / 2, D / 2], [W / 2, D / 2], [W / 2, -D / 2], [-W / 2, -D / 2]]; g.set(M.METAL, .5); f.forEach(([x, z], i) => { if (lean && z < 0) return; rod(g, [x * .985, -.1, z * .985], [x * .985, H, z * .985], .07); const [a, b] = f[(i + 1) % 4]; rod(g, [x, H - .06, z], [a, H - .06, b], .05); }); },
    keepTop(g, c) { const { W, D, H } = c; g.set(M.METAL, .5); const f = [[-W / 2, D / 2], [W / 2, D / 2], [W / 2, -D / 2], [-W / 2, -D / 2]]; f.forEach(([x, z], i) => { const [a, b] = f[(i + 1) % 4]; rod(g, [x, H, z], [a, H, b], .09); g.with({ p: [x * .9, 0, z * .9] }, q => ball(q, .42, H + .3, { nu: 18, nv: 10, b0: -.9, ribs: 0, seed: i })); }); g.set(M.D, .5); g.with({ p: [0, H - .08, 0] }, q => q.box(W, .12, D, { r: .02 })); g.set(M.A, .5); tilesOn(g, (u, v) => [(u - .5) * W * .96, H, (.5 - v) * D * .96], Math.round(W / .28), Math.round(D / .28), { gap: .04, jit: .07, lift: .01, seed: 14, up: true }); g.set(M.METAL, .5); const r = Math.min(W, D) * .3; band(g, [[r + .1, H - .05], [r + .1, H + .3], [r - .02, H + .3]], 40); torus(g, r + .1, H + .3, .06, { seg: 40 }); ball(g, r, H + .45, { nu: 32, nv: 13, b0: -.3 }); },
    crocket: null,
  },
  glsl: {
    vertDecl: 'uniform vec3 uCam,uSun;',
    vert: `if(vM==M_FX&&aDat.z>.3&&aDat.y<.6){vec3 H=normalize(normalize(uCam-w.xyz)+uSun);w.xyz+=H*aDat.z;}`,
    lib: LIB + GC + `
/// what the chrome sees: pale sky high up, a bright rim at the horizon, black just under it, then violet sea and lit floor
vec2 gCam=vec2(-.7071,.7071);
vec3 studio(vec3 d){float y=d.y;vec2 h=normalize(d.xz+vec2(1e-4)),sa=normalize(vec2(.36,-.93));float s=dot(h,sa),n=nz(h*2.3+vec2(y*3.,7.)),n2=nz2(h*5.1+vec2(3.,y*2.));
 vec3 up=mix(vec3(.92,.80,.76),vec3(.36,.38,.48),smoothstep(.04,.34,y));up=mix(up,vec3(.23,.26,.35),smoothstep(.42,1.,y));up*=mix(.50,1.25,smoothstep(.40,.60,n));up+=vec3(1.3,.56,.20)*pow(sat(s*.5+.5),6.)*exp(-max(y,0.)*4.5);
 float bk=dot(h,gCam)+(n2-.5)*.5;vec3 dn=mix(mix(vec3(.25,.19,.24),vec3(.010,.007,.012),smoothstep(.45,.80,bk)),vec3(.225,.165,.255),smoothstep(-.14,-.52,y));float b=smoothstep(.50,.62,n)*.8+smoothstep(.60,.70,n2)*.5;dn=mix(dn,vec3(.74,.67,.68),b*smoothstep(-.20,-.50,y)*.85);dn=mix(dn,vec3(.34,.30,.35),smoothstep(-.72,-.95,y)*.7);dn+=vec3(.85,.52,.34)*pow(sat(s*.5+.5),4.)*smoothstep(0.,-.4,y)*.5;
 return mix(dn,up,smoothstep(-.03,.02,y));}
/// the same surroundings seen in brushed foil: no sharp edges
vec3 studioSoft(vec3 d,vec3 w){float y=d.y;vec2 h=normalize(d.xz+vec2(1e-4)),sa=normalize(vec2(.36,-.93));float s=dot(h,sa),n=nz(h*1.4+vec2(y*2.,7.));vec3 c=mix(vec3(.045,.032,.042),vec3(.40,.345,.365),smoothstep(-.95,.15,y+(n-.5)*1.7));c=mix(c,vec3(.36,.36,.45),smoothstep(.25,.8,y));return c+vec3(.62,.38,.24)*pow(sat(s*.5+.5),3.)*.55;}
/// rainbow light thrown on a surface: soft patches, tall streaks
vec4 thrown(vec3 w,vec3 n){vec2 q=abs(n.y)>.6?w.xz:vec2(dot(w.xz,normalize(vec2(-n.z,n.x)+1e-4)),w.y);float a=nz(q*vec2(.62,.40)+vec2(w.z*.13,3.)),b=nz2(q*vec2(1.5,.9)+11.);float m=smoothstep(.53,.70,a*.75+b*.25);vec3 f=foil(q.x*.22+q.y*.07+a*1.1+.35);return vec4(mix(f,vec3(luma(f)),.12),m);}
`,
    sky: `
const vec4 HC[14]=vec4[14](vec4(1.0,4.05,3.4,2.05),vec4(-2.7,3.5,3.0,1.6),vec4(4.9,2.75,3.3,1.0),vec4(9.2,3.85,3.0,2.0),vec4(8.6,7.7,5.2,1.7),vec4(12.6,6.9,2.5,.85),vec4(14.1,2.75,2.8,1.25),vec4(16.6,2.75,2.4,.95),vec4(20.4,2.35,4.6,.75),vec4(22.4,4.1,3.7,2.0),vec4(25.2,4.3,2.9,2.1),vec4(31.5,4.5,3.4,1.8),vec4(37.2,2.8,3.4,1.0),vec4(39.,6.8,3.4,1.2));
/// round heads side by side with creases between them, repeats after 48*s cells
float puff(vec2 v,float s){vec2 p=v*s,i=floor(p),f=p-i;float m=0.,N=48.*s;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=i+g;vec3 h=hash32(vec2(mod(c.x,N),c.y)+s*17.);vec2 d=g+.12+h.xy*.76-f;float r=.72+.42*h.z;m=max(m,1.-dot(d,d)/(r*r));}return m;}
/// outline value of the cloud bank: ellipses, flat underneath, eaten into by billows. bkLo keeps the smooth part
float bkLo;
float bankD(vec2 q){bkLo=-1.;float e=-1.;vec2 v=q+vec2(uTime*.02,0.),a=(nz22(v*.3333)-.5);vec2 u=q+a*1.1;for(int i=0;i<14;i++){vec4 k=HC[i];vec2 d=vec2(wrp(u.x-k.x,48.),u.y-k.y)/k.zw;d.y*=d.y<0.?1.6:1.;e=max(e,1.-length(d));}
 if(e<-.75)return -1.;vec2 z=v+a*.35+(nz22(v*2.)-.5)*.10;bkLo=e*1.75+.06+(puff(z,1.)-.62)*.55;return bkLo+(puff(z,2.25)-.62)*.28+(puff(z,5.)-.62)*.13+(nz(v*5.)-.5)*.10;}
vec3 sun36(vec2 q){float X=wrp(q.x-3.3,96.);return vec3(X,q.y-.66,length(vec2(X,(q.y-.66))));}
vec3 base36(vec2 q){vec3 s=sun36(q);float X=15.3*sin(s.x*.06545);float y=q.y,g=exp(-abs(s.x)*.105);
 vec3 c=mix(${C('#b77a80')},${C('#c99488')},smoothstep(.2,1.6,y));c=mix(c,${C('#b895ac')},smoothstep(1.5,3.9,y));c=mix(c,${C('#9886b2')},smoothstep(3.6,6.6,y+X*.05));c=mix(c,${C('#746a98')},smoothstep(6.,11.,y+X*.13));
 vec3 h=mix(${C('#f8824f')},${C('#fcae74')},smoothstep(.5,2.1,y));h=mix(h,${C('#f3c3a0')},smoothstep(2.0,3.8,y));c=mix(c,h,sat(g*1.25)*smoothstep(6.6,1.4,y)*.95);c=mix(c,${C('#a56a7a')},smoothstep(1.0,.0,y)*smoothstep(5.,14.,X)*.75);c=mix(c,${C('#bf8272')},smoothstep(3.4,1.2,y)*smoothstep(5.,14.,X)*.55);
 c+=vec3(.95,.45,.12)*exp(-s.z*.80)*.62+vec3(.8,.5,.2)*exp(-s.z*.24)*.09;return c;}
vec3 sky(vec3 rd,vec2 uv){if(uPassKind==1)return vec3(.40,.34,.46);vec2 q=uv.x<-.5?vec2((PI-atan(rd.x,rd.z))*SKYR,rd.y*21.):skyQ(uv);vec3 s=sun36(q),c=base36(q);
 if(uv.x<-.5){float d=bankD(q);c=mix(c,mix(vec3(.10,.05,.08),vec3(.8,.36,.2),smoothstep(6.,0.,s.z)),smoothstep(.0,.25,d));return c+vec3(12.,7.,3.)*smoothstep(.9,.6,s.z);}
 // thin streaks high up
 float w=nz(vec2(q.x*.3333+q.y*.55,q.y*1.1-q.x*.0)+vec2(uTime*.01,3.))*.65+nz2(vec2(q.x*1.1667+q.y*1.6,q.y*3.2))*.35;c=mix(c,${C('#ecc3b6')},smoothstep(.56,.76,w)*smoothstep(3.4,5.4,q.y)*.50);
 float d=bankD(q);
 if(d>-.06){float lo=bkLo,e=.14;float fx=bankD(q+vec2(e,0.)),lx=bkLo,fy=bankD(q+vec2(0.,e)),ly=bkLo;vec2 g=(vec2(lx-lo,ly-lo)*.55+vec2(fx-d,fy-d)*.45)/e;g=-g/(1.+length(g)*.55);float near=exp(-s.z*.175);vec2 L=normalize(vec2(-12.2*sin(s.x*.06545)-3.,2.4));float rel=dot(g,L),un=dot(g,normalize(vec2(-15.3*sin(s.x*.06545),-s.y-1.)));
  vec3 dark=mix(${C('#573b57')},${C('#843a45')},sat(near*1.25-.12)),mid=mix(${C('#7d5672')},${C('#b85a4e')},sat(near*1.3)),hi=mix(${C('#e8b6a4')},${C('#ffb769')},sat(near*1.3));
  float t=smoothstep(-.5,1.1,rel),thick=smoothstep(-.05,.75,lo);vec3 k=mix(mid,dark,thick*.85);k=mix(k,mid*1.08,t*.40);k=mix(k,hi,smoothstep(.55,1.4,rel)*.20*(1.-thick*.8));float ed=exp(-max(d,0.)*3.6);k=mix(k,hi,ed*smoothstep(-.15,.60,rel)*.90);k=mix(k,mix(${C('#e87a40')},hi,.35),ed*smoothstep(.0,.6,un)*near*1.3);k+=vec3(1.,.42,.10)*exp(-s.z*.55)*.30;k=mix(k,${C('#c9806c')},smoothstep(3.2,1.6,q.y)*.20);
  c=mix(c,k,smoothstep(-.06,mix(.46,.22,smoothstep(-.4,.5,rel)),d));}
 // low strip clouds over the horizon
 float lx=nz(vec2(q.x*.5+uTime*.004,2.))*.6+nz2(vec2(q.x*1.6667,5.))*.4,lb=.95+.22*sin(q.x*.1309);float up=max(q.y-lb,0.);float ld=(lx-.49)*1.7+(bil(vec2(q.x*1.3333,q.y*1.6+3.))-.42)*.55*smoothstep(.0,.2,up+.1)-up*up*7.-max(lb-q.y,0.)*7.;c=mix(c,mix(${C('#c0566a')},${C('#e07a4e')},exp(-abs(s.x)*.12)),smoothstep(.0,.34,ld)*.55);
 float disc=smoothstep(.64,.60,s.z)*smoothstep(.50,.62,q.y+.05*(nz(vec2(q.x*1.5,1.))-.5));c=mix(c,vec3(2.2,1.95,1.6),disc);return c;}`,
    surface: `
void surface(P p,inout S s){
 if(p.m==M_WATER){s.alb=vec3(.2);return;}
 if(uPassKind==1)s.ink=.5;
 if(p.m==M_FX||p.m==M_B)s.alpha=.0;
}`,
    shade: `
/// mirror tiles on a carved wall: every tile leans a little and shows its own bit of the surroundings
vec3 tiled(P p,vec2 l,float turn){float T=${TS.toFixed(3)};vec2 q=l/T,id=floor(q),f=q-id-.5;vec3 h=hash32(id+vec2(37.,91.));vec3 n=p.gn;float a=-f.x*turn,c=cos(a),s=sin(a);n.xz=vec2(n.x*c+n.z*s,-n.x*s+n.z*c);
 vec3 t=normalize(cross(vec3(0,1,0),n)+vec3(1e-4)),b=cross(n,t);float od=step(turn>.001?.95:.80,h.z);n=normalize(n+t*((h.x-.5)*mix(.045,.34,od)+f.x*.05)+b*((h.y-.5)*mix(.045,.34,od)+f.y*.05));vec3 R=reflect(-p.V,n);float od2=fract(h.z*7.7);vec3 wc=p.w-(t*f.x+b*f.y)*T;vec3 col=studio(R)*mix(.84,1.12,fract(h.z*3.1))*(od2>.955?1.6:od2<.055?.42:1.);vec2 wq=vec2(dot(wc.xz,normalize(vec2(-p.gn.z,p.gn.x)+1e-4)),wc.y);if(turn>.001)col*=mix(vec3(.72,.56,.76),vec3(1.),smoothstep(.35,1.1,luma(col)));if(turn<.001){float lg=nz(wq*vec2(.55,.42)+vec2(wc.z*.2,5.));col=mix(col,mix(vec3(.125,.092,.116),vec3(.54,.42,.44),smoothstep(.34,.68,lg))*mix(.78,1.32,h.y)+vec3(.30,.26,.27)*step(.86,h.y)*h.x,.68);col+=vec3(.62,.40,.22)*exp(-max(wc.y,0.)*.9)*smoothstep(.46,.70,nz2(wq*vec2(.7,.5)+2.))*mix(.4,1.,h.y);}
 vec4 th=thrown(wc,p.gn);th.a*=(turn>.001?mix(-.9,1.1,h.y):mix(.6,1.1,h.y))*(1.-sat(p.gn.y));col=mix(col,th.rgb*1.05+.08,sat(th.a)*.80);
 col+=vec3(3.,2.4,1.8)*smoothstep(.965,.992,dot(R,uSun))*p.sh;if(turn>.001)col+=vec3(.62,.44,.30)*sq(sat(dot(p.gn,vec3(-.63,.12,-.76))+.10))*mix(.4,1.5,h.y);col+=vec3(.9,.8,.75)*step(.975,h.x)*.5;
 float e=(.5-max(abs(f.x),abs(f.y)))*T,px=max(p.px,.002);float g=1.-smoothstep(.004,.004+px*.95,e);col=mix(col,vec3(.030,.022,.028),g*mix(.88,.55,smoothstep(.02,.05,px)));float hl=smoothstep(.012+px*1.6,.006+px*.8,.5*T-max(f.x*T,f.y*T))*(1.-g);col+=vec3(.42,.38,.40)*hl*.45;return col;}
vec3 chromeC(P p,vec3 n,float k){vec3 R=reflect(-p.V,n),dx=dFdx(n)*.36,dy=dFdy(n)*.36,c=studio(R)*.52;c+=.12*(studio(reflect(-p.V,normalize(n+dx)))+studio(reflect(-p.V,normalize(n-dx)))+studio(reflect(-p.V,normalize(n+dy)))+studio(reflect(-p.V,normalize(n-dy))));c=c*(.30+1.25*luma(c))*1.30*vec3(1.,.95,.95);vec2 nr=nz22(p.w.xz*1.3+p.w.y*vec2(.9,.6)+R.xz*1.2);c*=mix(.42,1.45,smoothstep(.36,.64,nr.x));c+=vec3(.95,.60,.34)*smoothstep(.60,.76,nr.y)*(.25+.55*p.sh)*smoothstep(-.6,.5,n.y+.4);float cv=length(dx)+length(dy);k*=.35/(.35+cv);c=mix(c,vec3(.24,.195,.21)*mix(.6,1.3,nr.x),smoothstep(.25,1.0,cv)*.7);float fr=pow(1.-sat(dot(n,p.V)),3.);c=mix(c,vec3(.80,.70,.68),fr*.16);c+=vec3(3.4,2.8,2.1)*pow(sat(dot(R,uSun)),k)*p.sh;return c;}
vec3 shade(P p,inout S s){vec3 n=p.gn,c;float ao=1.;gCam=normalize(p.V.xz+vec2(1e-4));
 if(p.m==M_WATER){vec2 w=p.w.xz,q=camQ(w),sh=shore(w);float hz=toHz(),far=smoothstep(8.,1.,hz),T=uTime;vec2 sc=(gl_FragCoord.xy/uRes-vec2(.5,uView.y))*uView.z*vec2(uView.w,1.);
  #define WL(p,l) (textureLod(tNoise,(p)*.0625,l).rg-.5)
  vec2 a=WL(q*vec2(.34,.95)+vec2(T*.03,T*.03),1.4),b=WL(q*vec2(.8,2.1)-vec2(T*.06,-T*.05),.7),d=WL(q*vec2(3.0,8.6)+vec2(T*.10,T*.10),.5);
  vec2 sl=a*mix(1.,.5,far)+b*mix(.85,.8,far)+d*mix(.20,.7,far);float h=sl.y+sl.x*.35;float sx=wrp(sc.x-uView.x*SKYR-3.3,96.);
  float wl=smoothstep(9.,-12.,sc.x);vec3 deep=mix(${C('#564160')},mix(${C('#6d5479')},${C('#906c84')},wl),far),mid=mix(mix(${C('#735d8b')},${C('#93749b')},wl),mix(${C('#7b6490')},${C('#b0899e')},wl),far),hi=mix(${C('#8d7ba6')},mix(${C('#957fa6')},${C('#cba6b2')},wl),far);
  c=mix(mid,deep,smoothstep(.10,-.42,h)*mix(.72,.85,far));c=mix(c,hi,smoothstep(.0,.42,h)*mix(.66,.80,far));float cr=smoothstep(.16,.0,bil(q*vec2(.42,1.05)+a*1.3+vec2(T*.03,0.)));c=mix(c,hi*1.12,cr*smoothstep(-.25,.25,h)*.55*(1.-far*.6));float tr=smoothstep(.30,.62,bil(q*vec2(.42,1.05)+a*1.3+vec2(T*.03,0.)));c=mix(c,deep,tr*.28*(1.-far));
  c=mix(c,mix(${C('#b87a86')},${C('#e07f55')},exp(-abs(sx)*.22)),smoothstep(1.7,.0,hz)*exp(-abs(sx)*.085)*.62);
  // what stands in the water, seen in it
  vec2 off=vec2(a.x*.030+b.x*.026+d.x*.004,b.y*.055+d.y*.020+.004)*mix(1.,.6,far);vec2 o2=vec2(.0035,.009)*mix(1.,.4,far);vec3 m=(mirror(off)*1.4+mirror(off+o2)+mirror(off-o2)+mirror(off+o2*vec2(-1.8,1.6)))/4.4;vec4 ma=texture(tMirror,gl_FragCoord.xy/uRes+off);float obj=sat((1.-ma.a)*2.2);float lm=luma(m);m=mix(vec3(lm)*vec3(.92,.80,.95),m,.45);
  float near=smoothstep(3.2,.2,sh.x+a.x*1.4);c=mix(c,c*vec3(.50,.43,.52),near*.80);c*=1.-.30*smoothstep(11.5,16.,hz)*wl;c=mix(c,m*vec3(.62,.50,.62)*.60+c*.42,obj*.62);c+=vec3(.95,.86,.90)*smoothstep(.75,1.4,lm)*obj*smoothstep(.0,.3,h)*.55;
  // rainbow light spilled round the rocks
  vec4 fo=vec4(foil(q.x*.35+q.y*.5+a.x*2.),smoothstep(.62,.72,nz(q*vec2(.5,.9)+4.)*.6+nz2(q*vec2(1.6,5.)+T*.03)*.4));c+=fo.rgb*fo.a*smoothstep(5.,.6,sh.y)*.10;
  c*=mix(.82,1.,smoothstep(.2,.8,p.sh+(a.y)*.6));
  // sun on the water: solid under the sun, breaking into flakes lower down
  float pw=.55+hz*.17,pt=exp(-sq(sx/pw));float fl=nz(vec2(q.x*.9,q.y*4.2)+vec2(T*.10,T*.16))*.6+nz2(vec2(q.x*2.3,q.y*9.)-vec2(T*.13,0.))*.4;float th=mix(.47,.60,smoothstep(.2,8.,hz))+.13*(1.-pt);float sp=smoothstep(th,th+.07,fl)*smoothstep(.02,.35,pt)*smoothstep(15.,5.,hz);
  c=mix(c,mix(${C('#ffa964')}*1.15,vec3(1.45,1.10,.78),smoothstep(.35,1.,pt)*smoothstep(8.,1.,hz)),sp*.92);
  float wide=smoothstep(.62,.68,fl)*smoothstep(10.,2.,abs(sx))*smoothstep(-.1,.2,h);c=mix(c,${C('#f0a489')},wide*.55*smoothstep(16.,4.,hz));
  // loose glints
  float gl=smoothstep(.77,.80,nz(q*vec2(1.0,5.5)+vec2(T*.06,3.+T*.03)))*smoothstep(.58,.70,nz2(q*vec2(.35,.5)+9.));c+=mix(vec3(1.,.95,1.),foil(q.x*.8+3.),.30)*gl*.80;
  // churned rim at the rocks
  float v1=bil(w*1.3+vec2(T*.07,-T*.05)),v2=bil(rot(.8)*w*2.6-T*.06);float ln=smoothstep(.13,.0,v1)*.8+smoothstep(.11,.0,v2)*.6;c+=vec3(.62,.50,.55)*ln*smoothstep(1.9,.15,sh.x+a.x*.8)*.55;return c;}
 if(p.m==M_FX){vec2 q=p.l.xy;float r=length(q),st=0.;vec2 a=abs(rot(.18)*q),b=abs(rot(.18+.785)*q);st=exp(-a.x*26.)*exp(-a.y*4.2)+exp(-a.y*26.)*exp(-a.x*4.2)+.4*(exp(-b.x*34.)*exp(-b.y*8.)+exp(-b.y*34.)*exp(-b.x*8.));st*=smoothstep(1.,.5,r);float tw=.8+.2*sin(uTime*1.7+p.w.x*3.+p.w.z);if(uPassKind==1)tw=0.;
  float vis=1.;s.alpha=0.;return vec3(1.,.90,.74)*(st*1.5+exp(-r*r*22.)*1.0+exp(-r*4.)*.10*smoothstep(1.,.4,r))*tw*vis;}
 if(p.m==M_B){vec3 l=p.l;bool deck=abs(p.gn.y)>.5;vec2 q=deck?l.xz:vec2(l.y*1.6+l.x,l.z);float a=nz(q*vec2(.55,.30)+vec2(2.,uTime*.012)),b=nz2(q*vec2(1.1,.62)+5.);float nv=abs(dot(n,p.V));
  float ph=l.z*.95+q.x*.75+a*3.2;vec3 f=foil(l.z*.25+q.x*.12+a*.8+nv*.3+p.tint*.2+.02);f=mix(f*f,f,.35)*vec3(.90,.90,1.);float k=smoothstep(-.1,1.05,sin(ph)+.35*sin(ph*1.9+2.));vec3 R=reflect(-p.V,n);
  if(p.tint<.25){s.alpha=.40;c=mix(f,vec3(luma(f)),.26)*mix(.06,.33,k)+vec3(.030,.026,.036);c+=vec3(.95,.68,.50)*pow(sat(1.-abs(l.z-.2)*.20),2.)*.24;}
  else if(p.tint<.5){s.alpha=.10;c=f*.12;}
  else if(p.tint>.9){s.alpha=.45;return mix(vec3(.17,.155,.19),f,.16)*mix(.7,1.2,a)+studio(R)*.16;}
  else{s.alpha=.12;c=mix(f,vec3(.9,.85,.9),.12)*mix(.03,.46,k*smoothstep(.40,.60,a))+vec3(.02);}
  c+=studio(R)*(.04+.5*pow(1.-nv,4.));c+=vec3(2.,1.7,1.4)*pow(sat(dot(R,uSun)),220.);return c;}
 if(p.m==M_C){vec3 f=foil(p.w.x*.31+p.w.z*.27+nz(p.w.xz*.8)*1.2);return mix(vec3(.92,.86,.88),f,.36)*mix(.45,.95,nz2(p.w.xz*.9+p.w.y))*mix(.80,1.05,p.sh);}
 if(p.m==M_WALL){c=tiled(p,grainUV(p.l),p.aux);if(p.aux<.001&&abs(p.l.z)<.0)c*=.9;}
 else if(p.m==M_A||p.m==M_ROOF){vec2 q=p.m==M_ROOF?vec2(p.l.x,p.l.y*2.-1.):p.l.xy;vec3 t=normalize(cross(vec3(.02,1.,.01),n)),b=cross(n,t);vec3 h=vec3(p.tint,fract(p.tint*7.31),fract(p.tint*3.77)),N=normalize(n+t*(h.y-.5)*(p.m==M_ROOF?.025:.06)+(t*q.x+b*q.y)*.03),R=reflect(-p.V,N);c=studio(R)*(p.m==M_ROOF?mix(.92,1.07,h.y)*(h.z>.97?1.3:h.z<.03?.55:1.):mix(.80,1.14,h.y)*(h.z>.93?1.5:h.z<.10?.40:1.));
  vec4 th=thrown(floor(p.w*3.)/3.,n);if(n.y>.9)th.a*=.30;if(p.aux>.4){th=vec4(foil(p.l.z*.13+p.tint*.8),smoothstep(.70,.95,p.tint)*.9);c=studio(R)*mix(.22,2.1,p.tint*p.tint);h.y=.8;}c=mix(c,th.rgb,sat(th.a*mix(-.2,1.1,h.y))*.55*smoothstep(1.2,.0,p.w.y));vec3 Rg=reflect(-p.V,normalize(n+t*(h.y-.5)*.30+b*(h.x-.5)*.30));c+=vec3(1.3,1.05,.85)*smoothstep(.962,.992,dot(Rg,uSun))*p.sh*mix(.3,1.1,h.z);c+=vec3(.8,.72,.70)*step(.93,h.y)*.5;
  float e=1.-max(abs(q.x),abs(q.y));c=mix(c,c*.7+.12,smoothstep(.14,.02,e)*.5);}
 else if(p.m==M_E){vec2 q=p.l.xy;vec3 N=normalize(n+vec3(nz(q*1.1)-.5,nz2(q*1.3)-.5,0.)*.30),R=reflect(-p.V,N);c=studio(R)*vec3(.62,.50,.70);c=mix(c,vec3(.20,.145,.24),.45);vec4 th=thrown(p.w*1.7+4.,n);c=mix(c,th.rgb,th.a*.45);float a=atan(q.y-1.6,q.x);c*=.86+.22*smoothstep(.0,.08,abs(fract(a*2.5)-.5));}
 else if(p.m==M_ROCK){vec3 w=p.w,h=fract(p.tint*vec3(3.31,7.77,13.13)+vec3(.13,.57,.29)),R=reflect(-p.V,n);float y=sat((w.y-uWater)/2.2);vec2 tn=normalize(vec2(-n.z,n.x)+1e-4);float al=dot(w.xz,tn),up=max(n.y,0.);
  // each flat face shows one smooth sweep of the surroundings: dark, warm silver, pale, dark again
  vec2 fq=vec2(al,w.y+up*dot(w.xz,vec2(tn.y,-tn.x))*.9);float g=dot(fq,normalize(vec2(mix(-.8,.8,h.x),1.)))*mix(.42,.74,h.z)*(1.+up*.5)+h.x*5.+dot(n,vec3(1.7,.6,2.3));float k=abs(fract(g)-.5)*2.;
  vec3 a=mix(vec3(.026,.018,.024),vec3(.105,.080,.094),smoothstep(.0,.42,k));a=mix(a,vec3(.345,.290,.345),smoothstep(.40,.70,k));a=mix(a,vec3(1.08,.86,.80),smoothstep(.76,.97,k));a*=mix(.62,1.2,h.y)*vec3(.97,.94,1.03);c=mix(a,studio(R)*vec3(.95,.92,1.),.30);c=mix(c,vec3(.30,.315,.40)*(.16+1.6*k*k),smoothstep(.35,.8,up)*.75);c*=.95+.10*grain(vec2(al*9.,w.y*1.2));
  float ph=dot(fq,normalize(vec2(mix(-.7,.7,h.z),1.)))*mix(.55,.85,h.x)+h.x*3.;float b=fract(ph*.74),m=smoothstep(.14,.34,b)*smoothstep(.74,.52,b)*step(.46,h.y);vec3 fo=foil(.17-(b-.14)*1.35);fo=mix(vec3(luma(fo)),fo,.62)*vec3(1.10,.80,1.04);fo=fo*fo*1.55+.03;c=mix(c,fo*mix(.55,1.05,k)+a*.30,m*.76);
  float ed=smoothstep(.02,.40,length(fwidth(n)));c=mix(c,vec3(.80,.68,.66)*mix(.45,1.,p.sh),ed*.34);c+=vec3(1.6,1.25,.95)*pow(sat(dot(R,uSun)),90.)*p.sh*.7;c*=mix(.34,1.,smoothstep(uWater-.05,uWater+.7,w.y));c*=mix(.80,1.05,p.sh);}
 else if(p.m==M_GROUND){vec2 w=p.w.xz;vec3 N=normalize(n+vec3(nz(w*.8)-.5,0.,nz2(w*.8)-.5)*.10);c=mix(chromeC(p,N,120.)*vec3(.74,.72,.76),studio(reflect(-p.V,N))*vec3(.92,.86,.92),.62);vec4 th=thrown(p.w,n);c=mix(c,th.rgb*.8,th.a*.16);c*=.94+.10*grain(vec2(w.x*2.,w.y*14.));vec2 f=abs(fract(w/.62)-.5)*.62;float px=max(p.px,.002);c=mix(c,vec3(.05,.04,.05),(1.-smoothstep(.006,.006+px,.31-max(f.x,f.y)))*.55*min(1.,.012/px+.3));c*=mix(.86,1.12,hash12(floor(w/.62)+9.));}
 else if(p.m==M_GLOW){vec2 q=p.l.xy;vec2 f=abs(fract(q/.17)-.5);float g=smoothstep(.40,.47,max(f.x,f.y));vec2 id=floor(q/.17);float h=hash12(id+50.);vec3 k=mix(${C('#b08672')},${C('#f7dcc0')},sat(q.y*.38+.02+h*.5));c=k*mix(1.0,.66,g)*(.80+.4*h)+vec3(1.4,1.0,.6)*exp(-dot(q-vec2(0.,1.35),q-vec2(0.,1.35))*5.)*.6;return c;}
 else if(p.m==M_GLASS){vec2 q=p.l.xy;vec3 R=reflect(-p.V,n);c=mix(${C('#6b4a86')},${C('#ffc793')},smoothstep(1.4,.1,q.y))*.85;c=mix(c,foil(q.y*.5+q.x*.4+p.w.x*.2),.30);c+=studio(R)*.25;return c;}
 else if(p.m==M_D){c=vec3(.035,.028,.034);}
 else if(p.m==M_TRIM){c=chromeC(p,n,90.)*vec3(.80,.78,.82);c=mix(c,vec3(.30,.24,.34),.25);}
 else if(p.m==M_PATH)c=chromeC(p,n,80.)*.8;
 else c=chromeC(p,n,p.m==M_METAL?70.:50.);
 c*=mix(.62,1.,p.sh);
 return c;}`,
    finish: `vec3 finish(vec2 uv){vec3 c=sample_(uv);vec3 b=vec3(0);c=satu(c,1.06);c=contrast(c,1.12,.44);return c;}`,
  },
});
/** Tiles fanned out from the middle of a small rock. */
function fan(g, land, loop, cx, cz) {
  const n = loop.length, nr = 8, N = Math.round(n / 1.15), y = land.top(cx, cz), pt = u => { const f = ((u % 1) + 1) % 1 * n, i = Math.floor(f), t = f - i, a = loop[i % n], b = loop[(i + 1) % n]; return [mix(a.x, b.x, t), mix(a.z, b.z, t)]; };
  g.set(M.A, .5, .5); tilesOn(g, (u, v) => { const [x, z] = pt(u), t = .985 - .82 * v; return [mix(cx, x, t), .035 + y, mix(cz, z, t)]; }, N, nr, { gap: .04, jit: .05, seed: 41, up: true, tint: (i, j, q) => clamp(.5 + .62 * Math.sin(i / N * TAU * 5 + Math.sin(i / N * TAU * 2) * 2.2) + (q - .5) * .22, .02, .98) });
  g.set(M.TRIM, .5); g.with({ p: [cx, .03 + y, cz] }, q => q.lathe([[.62, 0], [.01, .012]], { seg: 20 })); g.set(M.METAL, .5); g.with({ p: [cx, .05 + y, cz] }, q => torus(q, .42, 0, .03, { seg: 24 }));
}
/** Rows of tiles that follow the shore. */
function tilesRim(g, land, loop, rows, w) {
  const n = loop.length, pt = (u, off) => { const f = ((u % 1) + 1) % 1 * n, i = Math.floor(f), t = f - i, a = loop[i % n], b = loop[(i + 1) % n], nx = mix(a.nx, b.nx, t), nz = mix(a.nz, b.nz, t); return [mix(a.x, b.x, t) - nx * off, mix(a.z, b.z, t) - nz * off]; }, N = Math.round(loop.len / .27);
  g.set(M.A, .5); tilesOn(g, (u, v) => { const [x, z] = pt(u, .1 + v * rows * w); return [x, land.top(x, z) + .03, z]; }, N, rows, { gap: .04, jit: .05, lift: .01, seed: 43, up: true, skip: (i, j) => { const [x, z] = pt((i + .5) / N, .1 + (j + .5) * w); return land.d(x, z) > -(.1 + (j + .5) * w) * .72; } });
}
