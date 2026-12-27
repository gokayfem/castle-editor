// Chinese gate-tower parts for the red lacquer style: ribbed tile roofs with gold ridges and dragons, columned pavilions, carved
// balustrades, deep floral relief, and black lacquer plants and foam.
import * as K from '../kit/lib.js';
import { carve } from '../core/mesher.js';
import { CRESTS } from './_gf_lacquer.js';
const { M, TAU, PI, clamp, mix, rng } = K, Q2 = Math.SQRT1_2;
export const box = (g, w, h, d, p, o = {}) => g.with({ p, r: o.rot || [0, 0, 0] }, q => q.box(w, h, d, { r: o.r ?? .012, div: [0, 0, 0], loc: p, ...o }));

// ---- square plans with cut corners ----------------------------------------------------------------------------------
/**
 * The eight sides of a ring [half x, half z, s, t]: s length of the cut at the corners -x+z and +x-z, t at the other two (sharp when 0; same as
 * s when left out). Each side is {a: facing, d: distance, m: lateral middle, h: half length}; side k ends at corner k on its right.
 */
export const sides8 = ([x, z, s, t = s]) => Array.from({ length: 8 }, (_, i) => { const a = i * PI / 4, c = i % 4 === 3 ? s : t, e = i % 4 === 0; if (i % 2) return { a, d: (x + z) * Q2 - c / 2, m: (i % 4 === 1 ? 1 : -1) * (x - z) * Q2, h: c / 2 }; return { a, d: e ? z : x, m: (e ? s - t : t - s) * Q2 / 2, h: (e ? x : z) - (s + t) * Q2 / 2 }; });
/** Is corner k (between sides k and k + 1) a sharp one? */
const sharp = (B, k) => B[k % 2 ? k : (k + 1) % 8].h < .02;
/** Corner numbers without the twins of sharp corners. */
const ends = B => B.map((_, k) => k).filter(k => !(k % 2 && B[k].h < .02));
export const corners8 = r => sides8(r).map(q => [Math.sin(q.a) * q.d + Math.cos(q.a) * (q.m + q.h), Math.cos(q.a) * q.d - Math.sin(q.a) * (q.m + q.h)]);
const lerp3 = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
/** Upright prism over a ring, with worn edges. */
export function chamPrism(g, r, y0, y1, o = {}) { const h = (y1 - y0) / 2, pl = [[0, 1, 0, h], [0, -1, 0, h], ...sides8(r).filter(q => q.h > .01).map(q => [Math.sin(q.a), 0, Math.cos(q.a), q.d])]; g.with({ p: [0, (y0 + y1) / 2, 0] }, q => q.gem(pl, { size: Math.max(r[0], r[1], h) * 3, bevel: .01, round: .6, loc: [0, (y0 + y1) / 2, 0], ...o })); }
export { ends };
export const eachSide = (g, r, fn) => sides8(r).forEach((q, i) => g.with({ r: [0, q.a, 0] }, w => w.with({ p: [q.m, 0, q.d] }, z => fn(z, q.h * 2, i, q))));
/** Hollow run of bars around a ring. */
export const hoop = (g, r, y0, y1, d, o = {}) => eachSide(g, r, (q, L) => box(q, L + d * .8, y1 - y0, d, [0, (y0 + y1) / 2, -d / 2], { r: .008, ...o }));

// ---- ribbed tiles ---------------------------------------------------------------------------------------------------
const RIB = [0, .78, 1, .78, 0], RN = [-.95, -.62, 0, .62, .95], NR = 5;
/** One slope, facing +z: ribs run straight down it and are cut where lo(v) and hi(v) say. */
export function ribSlope(g, o) {
  const n = Math.max(2, Math.round((o.x1 - o.x0) / o.tile)), nu = n * NR, nv = o.nv ?? 6, h = o.tile * .42, L0 = o.l0 ?? o.lift ?? 0, L1 = o.l1 ?? o.lift ?? 0;
  const at = (x, v) => { const a = o.lo(v), b = o.hi(v), X = clamp(x, a, b), m = (a + b) / 2, e = Math.abs(X - m) / Math.max((b - a) / 2, .05), lift = X < m ? L0 : L1; return [X, o.y(v) + lift * e ** 3 * v * v, o.z(v) + lift * .25 * e ** 4 * v * v]; };
  const f = (u, v) => { const x = mix(o.x0, o.x1, u), i = Math.round(u * nu), p = at(x, v); p[1] += RIB[((i % NR) + NR) % NR] * h; return p; }, b = g.count; g.set(o.mat ?? M.ROOF, .5);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const v = j / nv, u = i / nu, k = i % NR, p = f(u, v), q0 = at(mix(o.x0, o.x1, u), Math.max(v - .02, 0)), q1 = at(mix(o.x0, o.x1, u), Math.min(v + .02, 1)), dy = q1[1] - q0[1], dz = q1[2] - q0[2], l = Math.hypot(dy, dz) || 1, up = [0, dz / l, -dy / l], s = RN[k], w = Math.sqrt(1 - s * s); g.v(p, [s, up[1] * w, up[2] * w], [i / NR, v * (o.len ?? 1), o.id ?? 0], 0); }
  const w = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = b + j * w + i; g.quad(a, a + w, a + w + 1, a + 1); }
  // rib ends and the board under them
  for (let i = 0; i < n; i++) { const x = mix(o.x0, o.x1, (i + .4) / n), p = at(x, 1); if (x < o.lo(1) + .01 || x > o.hi(1) - .01) continue; g.with({ p: [p[0], p[1] + h * .32, p[2] - .005] }, q => q.ball(h * .80, { seg: 6, s: [1, 1, .7] })); }
  const E = K.sample(t => at(mix(o.lo(1), o.hi(1), t), 1), Math.max(4, Math.round((o.hi(1) - o.lo(1)) / .2))), m = E.length - 1, sf = (fn, mat, t, a) => { g.set(mat, t, a); g.surf((u, v) => fn(E[Math.round(clamp(u) * m)], v, u), m, 1, { flip: true, loc: (u, v) => [mix(o.lo(1), o.hi(1), u), v, 9] }); };
  if (o.under !== false) { const er = o.er ?? .55; g.set(M.TRIM, .3, 0); g.surf((u, v) => { const p = E[Math.round(clamp(u) * m)]; return [p[0], p[1] - .075 + v * .08, p[2] - .004]; }, m, 1, { flip: true, loc: (u, v) => [mix(o.lo(1), o.hi(1), u), v, 9] }); sf((p, v) => [p[0] * mix(1, .93, v), p[1] - .08 - v * .02, p[2] - .012 - v * er], M.D, .6, .6); }
}
const fallY = (y, h, a = .6, e = 2.2) => v => y + h * ((1 - v) * a + (1 - a) * (1 - v) ** e);
/** Gold ridge with a curled tip along points P. */
export function hipBar(g, P, r, o = {}) {
  const e = P[P.length - 1], d = P[P.length - 2], l = Math.hypot(e[0] - d[0], e[2] - d[2]) || 1, x = (e[0] - d[0]) / l, z = (e[2] - d[2]) / l, k = o.tip ?? .1, T = [...P, [e[0] + x * k * .7, e[1] + k * .35, e[2] + z * k * .7], [e[0] + x * k * 1.15, e[1] + k * 1.15, e[2] + z * k * 1.15]];
  g.set(M.METAL, .6); g.tube(T, t => r * (t > .9 ? 1.12 : 1), { seg: 7, sub: 3, fy: 1.15 }); g.set(M.METAL, .3); g.tube(P.map(p => [p[0], p[1] - r * .9, p[2]]), r * 1.35, { seg: 6, sub: 2, fy: .5 });
  if (o.beasts) for (let i = 0; i < o.beasts; i++) { const t = mix(.94, .52, i / o.beasts), q = t * (P.length - 1), j = Math.min(Math.floor(q), P.length - 2), f = q - j, p = lerp3(P[j], P[j + 1], f), s = r * (1 - .1 * i); g.set(M.METAL, .8); g.with({ p: [p[0], p[1] + r * 1.2, p[2]], r: [0, Math.atan2(x, z), 0] }, w => { w.ball(s * .75, { seg: 6, s: [.8, 1.1, 1.1] }); w.with({ p: [0, s * 1.0, s * .35] }, v => v.ball(s * .5, { seg: 5 })); w.with({ p: [0, s * .9, -s * .5], r: [-.4, 0, 0] }, v => v.ball(s * .32, { seg: 4, s: [.7, 2.0, .7] })); }); }
}
/** Pent roof between two rings (or to a point): i inner ring, e eave ring. */
export function pentRoof(g, { i, e, y, h, lift = .1, tile = .15, r = .042, beasts = 3, nv = 5, tip = .13, gold = true, er }) {
  const Y = fallY(y, h, .7, 2), A = sides8(i), B = sides8(e), lf = k => sharp(B, (k + 8) % 8) ? lift : lift * .25;
  B.forEach((b, k) => { const a = A[k]; if (b.h < .02) return; g.with({ r: [0, b.a, 0] }, q => ribSlope(q, { x0: Math.min(b.m - b.h, a.m - a.h), x1: Math.max(b.m + b.h, a.m + a.h), tile, nv, l0: lf(k - 1), l1: lf(k), y: Y, z: v => mix(a.d, b.d, v), lo: v => mix(a.m - a.h, b.m - b.h, v), hi: v => mix(a.m + a.h, b.m + b.h, v), er: er ?? (b.d - a.d) })); });
  if (gold) { const n = 5, C = K.sample(v => corners8(lerp3(i, e, v)), n); for (const k of ends(B)) { const s = sharp(B, k); hipBar(g, C.map((c, j) => [c[k][0], Y(j / n) + lf(k) * (j / n) ** 2 + r * 1.1, c[k][1]]), r, { tip: s ? tip : tip * .25, beasts: s ? beasts : 0 }); } }
}
/** Hip-and-gable roof, ridge along z. e: eave ring; gz: half length of the ridge; tg: where the hips begin. */
export function xieshan(g, { e, y, h, gz, tg = .5, lift = .1, tile = .14, r = .05, k = 1, orn = 'dragon', beasts = 3, tip = .15 }) {
  const [ex, ez] = e, Y = fallY(y, h), B = sides8(e), t1 = v => clamp((v - tg) / (1 - tg)), gi = gz - .13, lf = k => sharp(B, (k + 8) % 8) ? lift : lift * .25;
  for (const j of [2, 6]) g.with({ r: [0, B[j].a, 0] }, q => { const b = B[j], lo = v => mix(-gz, b.m - b.h, t1(v)), hi = v => mix(gz, b.m + b.h, t1(v)); ribSlope(q, { x0: Math.min(-gz, lo(1)), x1: Math.max(gz, hi(1)), tile, nv: 10, l0: lf(j - 1), l1: lf(j), y: Y, z: v => ex * v, lo, hi, er: ex * .4 }); });
  const S = t => Y(mix(tg, 1, t));
  for (const j of [0, 4]) g.with({ r: [0, B[j].a, 0] }, q => { const b = B[j], w = ex * tg, lo = t => mix(-w, b.m - b.h, t), hi = t => mix(w, b.m + b.h, t); ribSlope(q, { x0: Math.min(-w, lo(1)), x1: Math.max(w, hi(1)), tile, nv: 5, l0: lf(j - 1), l1: lf(j), y: S, z: t => mix(gi, ez, t), lo, hi, er: ez * .4 }); });
  for (const j of [1, 3, 5, 7]) { const b = B[j]; if (b.h < .02) continue; const sg = j % 4 === 1 ? 1 : -1, m = t => mix((ex * tg - gz) * Q2 * sg, b.m, t), H = t => mix(.01, b.h, t); g.with({ r: [0, b.a, 0] }, q => ribSlope(q, { x0: Math.min(m(0), b.m - b.h), x1: Math.max(m(0), b.m + b.h), tile, nv: 5, lift: lift * .25, y: S, z: t => mix((ex * tg + gz) * Q2, b.d, t), lo: t => m(t) - H(t), hi: t => m(t) + H(t), er: b.d * .4 })); }
  // gable ends: recessed red board, gold frame, verge ridges running out into the hips
  for (const o of [1, -1]) g.with({ r: [0, o > 0 ? 0 : PI, 0] }, q => {
    const W = ex * tg, top = K.sample(v => [W * v, Y(v * tg) - .03], 6), yb = Y(tg) + .02; q.set(M.TRIM, .2, .3); q.with({ p: [0, 0, gi - .02] }, z => z.extrude([[-W, yb - .05], [W, yb - .05], ...[...top].reverse(), ...top.slice(1).map(([a, b]) => [-a, b])], .05, { bevel: .004, bs: 1, crease: 20 }));
    q.set(M.METAL, .5); const zf = gi + .02, a = W * .78, ya = yb + .045; for (const sx of [1, -1]) q.tube([[sx * a, ya, zf], [sx * a * .5, mix(ya, Y(0) - .14, .42), zf], [0, Y(0) - .14, zf]], .014 * k, { seg: 5, sub: 2 }); q.tube([[-a, ya, zf], [a, ya, zf]], .016 * k, { seg: 5, sub: 1 });
    for (const sx of [1, -1]) { const P = K.sample(v => [sx * W * v, Y(v * tg) + r * .9, gz - .035], 5); q.set(M.METAL, .6); q.tube(P, r * 1.35, { seg: 7, sub: 3, fy: 1.3 }); q.set(M.METAL, .3); q.tube(P.map(p => [p[0], p[1] - r * .9, p[2] + .02]), r * .9, { seg: 6, sub: 2 }); q.set(M.METAL, .8); const p = P[5]; q.with({ p: [p[0], p[1] + r * .5, p[2]] }, w => w.ball(r * 1.6, { seg: 7 })); }
  });
  const c = corners8(e); for (const j of ends(B)) { const [x, z] = c[j], sp = sharp(B, j), P0 = [Math.sign(x) * ex * tg, Math.sign(z) * (gz - .03)]; hipBar(g, K.sample(t => [mix(P0[0], x, t), S(t) + lf(j) * t * t + r * .9, mix(P0[1], z, t)], 5), r * .86, { tip: sp ? tip : tip * .25, beasts: sp || j % 4 === 2 ? beasts : 0 }); }
  // main ridge
  const y0 = Y(0), rh = .17 * k; g.set(M.METAL, .55); const up = q => { q[1] += .05 * k * (Math.abs(q[2]) / gz) ** 3; }; g.with({ p: [0, y0 + rh * .5, 0] }, q => q.box(.12 * k, rh, gz * 2, { r: .01, div: [0, 0, 6], warp: up, loc: [0, y0, 0] })); g.set(M.METAL, .9); g.with({ p: [0, y0 + rh + .02 * k, 0] }, q => q.box(.20 * k, .075 * k, gz * 2 + .03, { r: .026 * k, div: [0, 0, 6], warp: up, loc: [0, y0, 1] })); g.set(M.METAL, .4); g.with({ p: [0, y0 + .02, 0] }, q => q.box(.19 * k, .05 * k, gz * 2, { r: .012, div: [0, 0, 6], loc: [0, y0, 2] }));
  for (const o of [1, -1]) g.with({ p: [0, y0 + rh * .75, o * (gz - .05)], r: [0, o > 0 ? PI / 2 : -PI / 2, 0] }, q => orn === 'dragon' ? dragon(q, k * 1.16) : cloudKnob(q, k * 1.45));
}
/** Two concave slopes over a gabled wall, ridge along x. */
export function gabled(g, { L, D, y, rise, eo = .36, tile = .15, k = 1, small }) {
  const hw = D / 2, ex = hw + eo, h0 = rise + .16 + rise * .05, cv = v => (1 - v) * .8 + .2 * (1 - v) ** 2.3, kk = cv(hw / ex), h = (h0 - .1) / (1 - kk), Y = v => y + h0 - h + h * cv(v), w = L / 2 + (small ? .1 : .24), r = .045 * k;
  for (const s of [0, PI]) g.with({ r: [0, s, 0] }, q => ribSlope(q, { x0: -w, x1: w, tile, nv: small ? 4 : 8, lift: small ? 0 : .08, y: Y, z: v => ex * v, lo: () => -w, hi: () => w, er: eo }));
  for (const sx of [1, -1]) for (const sz of [1, -1]) { const P = K.sample(v => [sx * (w - .03), Y(v) + (small ? 0 : .08 * v * v) + r * .7, sz * ex * v], 7); hipBar(g, P, r, { tip: small ? .04 : .13, beasts: small ? 0 : 3 }); if (!small) { g.set(M.TRIM, .3); g.tube(P.map(p => [p[0] - sx * .02, p[1] - .13, p[2]]), .04, { seg: 5, sub: 2, fy: 1.8 }); } }
  const y0 = Y(0), rh = .13 * k; g.set(M.METAL, .55); box(g, w * 2 - .06, rh, .09 * k, [0, y0 + rh / 2, 0], { r: .01, div: [6, 0, 0] }); g.set(M.METAL, .9); box(g, w * 2 - .02, .055 * k, .15 * k, [0, y0 + rh + .02 * k, 0], { r: .02 * k, div: [6, 0, 0] });
  if (!small) for (const s of [1, -1]) g.with({ p: [s * (w - .1), y0 + rh * .75, 0], r: [0, s > 0 ? PI : 0, 0] }, q => dragon(q, k * .9));
  return Y;
}
/** Ridge dragon looking along +x: coiled body, open jaw, antlers and a flaming mane. */
export function dragon(g, k = 1) {
  const s = k * .92; g.set(M.METAL, .8); const T = (P, a, b, o = {}) => g.tube(P.map(p => [-p[0] * s, p[1] * s, (p[2] || 0) * s]), t => mix(a, b, t) * s, { seg: o.seg ?? 6, sub: 3 });
  T([[.02, -.04], [-.10, .06], [-.10, .17], [.02, .23], [.08, .17], [.02, .12]], .072, .045); T([[.1, .0], [.12, .1], [.07, .2], [.0, .28], [-.05, .36]], .06, .05);
  g.with({ p: [.06 * s, .37 * s, 0] }, q => { q.ball(.068 * s, { seg: 8, s: [1.25, .9, .85] }); q.with({ p: [.075 * s, .005 * s, 0] }, w => w.ball(.045 * s, { seg: 6, s: [1.3, .6, .8] })); q.with({ p: [.06 * s, -.05 * s, 0] }, w => w.ball(.034 * s, { seg: 5, s: [1.5, .5, .7] })); });
  for (const z of [-1, 1]) { T([[-.02, .40, .03 * z], [.05, .48, .06 * z], [.06, .57, .08 * z]], .020, .008, { seg: 5 }); T([[.03, .47, .05 * z], [-.03, .53, .08 * z]], .014, .006, { seg: 4 }); T([[-.12, .38, .03 * z], [-.19, .42, .06 * z], [-.20, .50, .07 * z]], .013, .005, { seg: 4 }); }
  for (const [x, y, dx, dy, z] of [[.05, .36, .13, .10, .0], [.09, .30, .15, .04, .03], [.09, .30, .13, .12, -.04], [.12, .22, .14, .03, .02], [.12, .14, .12, .07, -.03], [.02, .42, .08, .14, .02], [-.13, .12, -.08, .07, .03], [-.12, .2, -.07, .09, -.03]]) T([[x, y, z], [x + dx * .55, y + dy * .4, z * 1.4], [x + dx, y + dy, z * 1.8]], .032, .006, { seg: 5 });
}
export function cloudKnob(g, k = 1) { const s = k * .95; g.set(M.METAL, .8); for (const [x, y, r] of [[0, .02, .10], [.03, .15, .12], [-.07, .20, .085], [.09, .24, .07], [-.02, .29, .06]]) g.with({ p: [x * s, y * s, 0] }, q => q.ball(r * s, { seg: 9, s: [1, .95, .62] })); for (const z of [-1, 1]) g.tube(K.sample(t => { const a = .4 + t * 7.5, r = mix(.095, .02, t); return [(.02 + Math.cos(a) * r) * s, (.17 + Math.sin(a) * r) * s, z * .068 * s]; }, 14), .014 * s, { seg: 5, sub: 1 }); }
/** Stacked gourd finial. */
export const gourd = (g, y, s) => { g.set(M.METAL, .7); g.with({ p: [0, y, 0] }, q => q.lathe([[.15, 0], [.2, .06], [.1, .14], [.08, .18], [.19, .32], [.16, .44], [.06, .52], [.05, .56], [.11, .65], [.09, .74], [.02, .86], [.008, 1]].map(([a, b]) => [a * s, b * s]), { seg: 14 })); };

// ---- pavilions ------------------------------------------------------------------------------------------------------
export const column = (g, x, z, y0, y1, r) => { g.set(M.WOOD, .6); g.with({ p: [x, 0, z] }, q => { q.lathe([[r, y0 + .06], [r * .96, y1]], { seg: 12, vy: true }); q.set(M.TRIM, .4); q.lathe([[r * 1.35, y0], [r * 1.4, y0 + .04], [r * 1.05, y0 + .08]], { seg: 12 }); }); };
/** A carved door or lattice panel, w wide, on a +z face at z = 0. */
export function lattice(g, w, y0, y1, o = {}) {
  const h = y1 - y0, t = o.t ?? .045; g.set(M.B, o.seed ?? .5, o.dark ?? 0); g.with({ p: [0, (y0 + y1) / 2, .006] }, q => { const b = q.count; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) q.v([x * w / 2, y * h / 2, 0], [0, 0, 1], [x * w / 2, y * h / 2, 0]); q.quad(b, b + 1, b + 2, b + 3); });
  g.set(M.TRIM, .7); for (const s of [-1, 1]) { box(g, t, h, t, [s * (w - t) / 2, (y0 + y1) / 2, .02], { r: .008 }); box(g, w, t, t, [0, s > 0 ? y1 - t / 2 : y0 + t / 2, .02], { r: .008 }); }
}
/** Columned pavilion storey on a cut-corner plan: panels between round columns under a painted frieze. */
export function storey(g, r, y0, y1, o = {}) {
  const cr = o.cr ?? .09, fr = o.fr ?? .24, yf = y1 - fr, inn = r.map((x, i) => i < 2 ? x - .1 : Math.max(0, x - .08)), B = sides8(r), C = corners8(r); g.set(M.WOOD, .35); chamPrism(g, inn, y0, y1); if (o.cols !== false) for (const j of ends(B)) column(g, C[j][0], C[j][1], y0, yf + .04, cr);
  eachSide(g, inn, (q, L, i) => {
    if (L < .2) return; const w = L - cr * 1.6, n = Math.max(1, Math.round(w / (o.pw ?? .62))), pw = w / n; for (let j = 0; j < n; j++) { const x = (j + .5) * pw - w / 2; q.with({ p: [x, 0, .01] }, z => { const mid = o.window && i % 4 === o.window[0] && j === Math.min(o.window[1], n - 1); if (mid) { z.set(M.D, .3); box(z, pw * .72, (yf - y0) * .5, .05, [0, mix(y0, yf, .66), .0], {}); z.set(M.TRIM, .6); for (const s of [-1, 1]) { box(z, .05, (yf - y0) * .54, .07, [s * pw * .37, mix(y0, yf, .66), .01], { r: .008 }); box(z, pw * .8, .05, .07, [0, mix(y0, yf, .66) + s * (yf - y0) * .26, .01], { r: .008 }); } } else { const sill = y0 + (yf - y0) * .16; if (o.plain) { z.set(M.WALL, .4); box(z, pw * .9, yf - sill - .04, .03, [0, (sill + yf) / 2 - .02, .0], { r: .008 }); z.set(M.TRIM, .5); for (const e of [-1, 1]) box(z, .045, yf - sill, .05, [e * pw * .44, (sill + yf) / 2, .01], { r: .008 }); } else lattice(z, pw * .84, sill, yf - .04, { seed: K.hash(i, j) }); z.set(M.TRIM, .4); box(z, pw * .84, sill - y0 - .04, .05, [0, (y0 + sill) / 2, .01], { r: .012 }); } }); }
  });
  g.set(M.A, .5); eachSide(g, r.map((x, i) => x + (i < 2 ? .02 : .0)), (q, L, i) => { if (L < .05) return; q.set(M.A, i / 8); box(q, L + .02, fr - .05, .1, [0, yf + fr / 2, -.05], { r: .006, loc: [0, 0, i] }); q.set(M.TRIM, .7); box(q, L + .06, .045, .15, [0, yf, -.045], { r: .008 }); box(q, L + .08, .04, .19, [0, y1 - .02, -.03], { r: .008 }); });
}
/** Slotted balustrade around a ring. */
export function parapet(g, r, y0, y1, o = {}) {
  const h = y1 - y0, t = o.t ?? .13; eachSide(g, r, (q, L, i) => { if (L < .05) return;
    const n = Math.max(1, Math.round(L / .72)), p = L / n, holes = [], hy = y0 + h * .70, hh = h * .095; for (let j = 0; j < n; j++) { const x = (j + .5) * p - L / 2, w = p * .36; holes.push([[-w, -hh], [w, -hh], [w, hh], [w * .45, hh], [w * .45, hh * 1.0], [-w, hh]].map(([a, b]) => [x + a, hy + b])); }
    q.set(M.WALL, .62); q.with({ p: [0, 0, -t / 2] }, z => z.extrude([[-L / 2, y0], [L / 2, y0], [L / 2, y1], [-L / 2, y1]], t, { bevel: .008, bs: 1, crease: 25, holes }));
    q.set(M.TRIM, .8); box(q, L + .02, .05, t + .05, [0, y1 + .005, -t / 2], { r: .012 }); box(q, L + .015, .03, .03, [0, y0 + h * .12, .005], { r: .008 });
    for (let j = 0; j < n; j++) { const x = (j + .5) * p - L / 2; q.set(M.TRIM, .7); for (const s of [-1, 1]) box(q, .03, hh * 2, .05, [x + s * p * .1, hy, -.02], { r: .006 }); q.set(M.C, .5, .1); for (const [a, b, e] of [[0, 0, .045], [-.05, .012, .03], [.05, .012, .03], [0, .045, .025]]) q.with({ p: [x + a, y0 + h * .36 + b, .0] }, z => z.ball(e, { seg: 6, s: [1, .8, .5] })); }
  });
}
/** Merlons with a cap line and a stud. */
export function merlons(g, L, o = {}) {
  const n = Math.max(1, Math.round(L / (o.p ?? .68))), p = L / n, w = p * .70, h = o.h ?? .36, t = o.t ?? .19; for (let i = 0; i < n; i++) { const x = (i + .5) * p - L / 2; g.set(M.WALL, .5 + .3 * K.hash(i, 3)); box(g, w, h, t, [x, h / 2, 0], { r: .010 }); g.set(M.TRIM, .8); box(g, w + .022, .045, t + .022, [x, h - .02, 0], { r: .010 }); if (o.dot !== false) { g.set(M.TRIM, .2, .2); g.with({ p: [x, h * .48, t / 2] }, q => q.ball(.028, { seg: 6, s: [1, 1, .5] })); } }
}

// ---- carved relief --------------------------------------------------------------------------------------------------
const fields = new Map();
/** Height field of peonies on scrolling stems with curling leaves, 0..1 on a grid over W x H. Each piece is laid over the last with a cut line round it. */
function relief(W, H, seed, st, dens = 1) {
  const key = [W.toFixed(2), H.toFixed(2), seed, st, dens].join(); if (fields.has(key)) return fields.get(key); if (fields.size > 60) fields.clear();
  const nx = Math.max(4, Math.round(W / st)), ny = Math.max(4, Math.round(H / st)), F = new Float32Array((nx + 1) * (ny + 1)), R = rng(seed * 7 + 3), sx = W / nx, sy = H / ny, MO = .036;
  // fn gives [height, distance outside the outline]
  const paint = (x0, x1, y0, y1, fn) => { for (let j = Math.max(0, Math.ceil((y0 - MO) / sy)); j <= Math.min(ny, (y1 + MO) / sy); j++) for (let i = Math.max(0, Math.ceil((x0 - MO) / sx)); i <= Math.min(nx, (x1 + MO) / sx); i++) { const [h, d] = fn(i * sx, j * sy), k = j * (nx + 1) + i; if (d <= 0) F[k] = h; else if (d < MO) F[k] *= .30 + .70 * d / MO; } };
  const stroke = (P, w, lev, leaf) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of P) { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); } const n = P.length - 1; paint(a - w, c + w, b - w, d + w, (x, y) => { let m = 1e9, T = 0, S = 1; for (let i = 0; i < n; i++) { const p = P[i], q = P[i + 1], ex = q[0] - p[0], ey = q[1] - p[1], t = clamp(((x - p[0]) * ex + (y - p[1]) * ey) / (ex * ex + ey * ey)), dx = x - p[0] - ex * t, dy = y - p[1] - ey * t, e = dx * dx + dy * dy; if (e < m) { m = e; T = (i + t) / n; S = ex * dy - ey * dx > 0 ? 1 : -1; } }
    m = Math.sqrt(m); const wt = leaf ? w * Math.sin(PI * clamp(T, .05, .985) ** .80) ** .70 : w, q = m / wt; if (q > 1) return [0, m - wt]; if (!leaf) return [lev * (.6 + .4 * Math.sqrt(1 - q * q)), 0]; return [lev * (.55 + .45 * Math.sqrt(1 - (q * .97) ** 2)) * (1 + S * .10 * q) + .10 * T - .10 * Math.exp(-((m / .014) ** 2)) * clamp((1 - T) * 3), 0]; }); };
  const curve = (x, y, a, L, k, n = 9, dk = 0) => { const P = [[x, y, a]]; for (let i = 0; i < n; i++) { a += (k + dk * i / n) / n; x += Math.cos(a) * L / n; y += Math.sin(a) * L / n; P.push([x, y, a]); } return P; };
  const flower = (x, y, r, kind) => { const rot = R() * TAU, n = kind ? 14 : 8; paint(x - r, x + r, y - r, y + r, (X, Y) => { const q = Math.hypot(X - x, Y - y) / r, a = Math.atan2(Y - y, X - x) + rot; let h = 0, out = 9; const ring = (R1, m, lv, ph) => { const c = Math.abs(Math.cos((a + ph) * m / 2)), e = R1 * (.80 + .20 * c ** .6); out = Math.min(out, (q - e) * r); if (q < e) h = Math.max(h, lv - .16 * (1 - c ** .45) + .13 * (q / e) ** 2 - .10 * Math.max(0, q / e - .82) * 5); }; if (kind) { ring(1, n, .74, 0); ring(.62, 10, .92, .3); if (q < .26) h = Math.max(h, 1.02 - q * .6 + .05 * Math.sin(X * 260) * Math.sin(Y * 260)); } else { ring(1, 7, .66, 0); ring(.76, 6, .80, .5); ring(.50, 5, .94, .2); if (q < .24) h = Math.max(h, 1.05 - q * q * 5); } return [h, Math.max(out, h > 0 ? 0 : 1e-6)]; }); };
  // scrolls: strips leave a centre along its spiral, fan out and hook over at the tip
  const z = clamp(H * .8, .35, 1), gx = Math.max(1, Math.round(W / (.98 * z))), gy = Math.max(1, Math.round(H / (.92 * z))), C = [], Q = [];
  for (let j = -1; j <= gy; j++) for (let i = -1; i <= gx; i++) C.push([(i + .5 + R.range(-.18, .18) + (j & 1 ? .25 : -.25)) * W / gx, (j + .5 + R.range(-.16, .16)) * H / gy, (i + j) & 1 ? 1 : -1, R.range(.9, 1.12) * z]);
  C.forEach(([x, y, sg, k], c) => { const a0 = R() * TAU, m = 9; for (let j = 0; j < m; j++) { if (R() > dens * .97) continue; const a = a0 + j / m * TAU + R.range(-.12, .12), o = j % 3 === 0, r0 = (o ? .10 : R.range(.16, .30)) * k, X = x + Math.cos(a) * r0, Y = y + Math.sin(a) * r0, L = (o ? R.range(.62, .82) : R.range(.36, .56)) * k, h = a + sg * (o ? .55 : .95), P = curve(X, Y, h, L, sg * (o ? .5 : -.3), 12, sg * (o ? 3.4 : -3.0)); Q.push([o ? 1 : R(), P, (o ? R.range(.058, .072) : R.range(.044, .062)) * k, R.range(.55, .95), c]); if (o) for (const [u, sd] of [[4, 1], [6, -1], [8, 1]]) { const q = P[u]; Q.push([.5 + R() * .4, curve(q[0], q[1], q[2] + sd * .5, .27 * k, sd * .6, 8, sd * 3.2), .042 * k, R.range(.65, .95), c]); } } });
  Q.sort((a, b) => a[0] - b[0]); for (const [, P, w, l] of Q) stroke(P, w, l, true);
  C.forEach(([x, y, , k], c) => { if (c % 3 !== 1) return; flower(x, y, .135 * k, c % 2 === 0); });
  const w1 = nx + 1, B = Float32Array.from(F); for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) { const k = j * w1 + i; F[k] = B[k] * .36 + (B[k - 1] + B[k + 1] + B[k - w1] + B[k + w1]) * .12 + (B[k - w1 - 1] + B[k - w1 + 1] + B[k + w1 - 1] + B[k + w1 + 1]) * .04; }
  const o = { nx, ny, F, sx, sy }; fields.set(key, o); return o;
}
/** Relief sheet centred on x, y from 0 to H, facing +z. cut(x, y) drops parts; mask(x, y) lowers them. */
export function carved(g, W, H, D, o = {}) {
  const st = o.st ?? .034, { nx, ny, F, sx, sy } = relief(W, H, o.seed ?? 1, st, o.dens), b = g.count, w = nx + 1, G = new Float32Array(F.length); g.set(o.mat ?? M.C, .5);
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = i * sx - W / 2, y = j * sy, e = Math.min(x + W / 2, W / 2 - x, y, H - y); G[j * w + i] = F[j * w + i] * clamp(e / .05) * (o.mask ? o.mask(x, y) : 1); }
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const k = j * w + i, h = G[k], dx = (G[k + (i < nx ? 1 : 0)] - G[k - (i ? 1 : 0)]) * D / (2 * sx), dy = (G[k + (j < ny ? w : 0)] - G[k - (j ? w : 0)]) * D / (2 * sy), l = Math.hypot(dx, dy, 1); g.v([i * sx - W / 2, j * sy, h * D], [-dx / l, -dy / l, 1 / l], [i * sx, j * sy, h], clamp(1 - h)); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { if (o.cut && o.cut((i + .5) * sx - W / 2, (j + .5) * sy)) continue; const k = b + j * w + i; g.quad(k, k + 1, k + w + 1, k + w); }
}
/** Relief in a stepped frame, wall face at z = 0. holes: [x, y0, w, h] left free for windows. */
export function panel(g, W, H, D, o = {}) { const hs = o.holes || []; carved(g, W, H, D, { ...o, cut: (x, y) => hs.some(q => Math.abs(x - q[0]) < q[2] / 2 && y > q[1] && y < q[1] + q[3]) || o.cut?.(x, y) }); g.set(M.TRIM, .5); const t = .035; for (const s of [-1, 1]) { box(g, t, H + t, D * 1.05, [s * W / 2, H / 2, D * .5], { r: .008 }); box(g, W + t, t, D * 1.05, [0, s > 0 ? H : 0, D * .5], { r: .008 }); } }

// ---- black lacquer plants and foam -----------------------------------------------------------------------------------
const petal = v => Math.sin(PI * clamp(.10 + .80 * v ** 1.15)) ** .55, blade = v => Math.sin(PI * clamp(v, .06, .95) ** .8) ** .6;
/** Carved rosette of radius r: 0 broad cupped petals, 1 narrow petals, 2 a heap of small ones. */
export function shrub(g, p, r, R, kind = 0) {
  const ring = (n, tilt, l, w, y, a0, cup, sh = petal) => { for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU + R.range(-.10, .10); g.tint = R(); g.with({ p: [p[0], p[1] + y * r, p[2]], r: [0, a, 0] }, q => q.with({ r: [tilt + R.range(-.10, .10), 0, 0] }, z => z.leaf(w * r, l * r * R.range(.92, 1.08), { bend: -.55, cup, nv: 3, nu: 2, shape: sh, auxFn: (u, v) => 1 - Math.min(v, 1.6 - 3.2 * Math.abs(u - .5)) }))); } };
  g.set(M.LEAF, .5, .2); if (kind === 2) { for (let k = 0; k < 7; k++) { const a = k * 2.4 + R(), d = r * (k ? R.range(.45, .85) : 0), x = p[0] + Math.sin(a) * d, z = p[2] + Math.cos(a) * d; shrub(g, [x, p[1] + r * (k ? R.range(.0, .22) : .38), z], r * R.range(.40, .56), R, k % 3 === 1 ? 1 : 0); } return; }
  g.with({ p: [p[0], p[1] + r * .1, p[2]] }, q => q.ball(r * .42, { seg: 8, s: [1, .8, 1] })); if (kind === 1) { ring(11, 1.30, 1.0, .32, .10, 0, -.25, blade); ring(10, .98, .88, .32, .22, .3, -.25, blade); ring(8, .66, .74, .28, .32, .1, -.25, blade); ring(5, .32, .56, .24, .38, .4, -.25, blade); }
  else { ring(8, 1.44, 1.02, .60, .10, 0, -.26); ring(8, 1.16, .84, .58, .24, .4, -.30); ring(6, .84, .64, .54, .36, .1, -.34); ring(4, .42, .44, .46, .42, .6, -.4); }
}
/** Low tuft of sharp blades. */
export function tuft(g, p, h, R, n = 6) { const a0 = R() * TAU; for (let i = 0; i < n; i++) { const t = (i + .5) / n * 2 - 1; g.set(M.LEAF, R(), .1); g.with({ p, r: [0, a0, 0] }, q => q.with({ r: [.75 + .25 * R(), 0, -t * 1.05] }, z => z.leaf(h * .20, h * (1.05 - .35 * Math.abs(t)) * R.range(.8, 1.1), { bend: -.8, cup: -.3, nv: 3, nu: 1, shape: v => (1 - v * .94) * Math.min(1, .5 + v * 3) }))); } }
/** Foam round the rocks: a lumpy rope, part black, part gold, with curling crests standing on it. */
export function foam(g, loop, y, o = {}) {
  const R = rng(o.seed ?? 5), n = loop.length, step = loop.len / n, W = s => (o.out ?? 1.05) + .20 * Math.sin(s * 2.1 + 1) + .12 * Math.sin(s * 5.3), P0 = [CRESTS[7], CRESTS[8], CRESTS[0], CRESTS[4]].map(C => { const xs = [], ys = []; for (let i = 0; i < C.length; i += 2) { xs.push(C[i]); ys.push(-C[i + 1]); } const a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys), k = 1 / (b - a); return xs.map((x, i) => [(x - (a + b) / 2) * k, (ys[i] - c) * k]); });
  let i = 0; while (i < n) {
    const m = Math.max(3, Math.round(R.range(1.1, 2.6) / step)), gold = R() < (o.gold ?? .5), P = [], q = Math.max(1, Math.round(.16 / step)); for (let j = 0; j <= m && i + j <= n; j += q) { const p = loop[(i + j) % n], w = W(p.s) + R.range(-.05, .05); P.push([p.x + p.nx * w, y + .03 + R.range(-.03, .05), p.z + p.nz * w]); }
    if (P.length > 2) { const ph = R() * 9, L = P.length; g.set(gold ? M.METAL : M.E, gold ? .7 : .4); g.tube(P, t => (gold ? .085 : .12) * (1 + .45 * Math.sin(t * L * 2.3 + ph) * Math.sin(t * L * 1.1)) * Math.min(1, .3 + 4 * Math.min(t, 1 - t)), { seg: 7, sub: 2, fy: .75 }); }
    for (let c = 0; c < 2; c++) { const p = loop[(i + Math.floor(m * (c + R.range(.2, .8)) / 2)) % n], w = W(p.s) + .06, s = R.range(.62, 1.0), sx = R() < .5 ? -1 : 1, G = R() < (gold ? .85 : .25), C = P0[Math.floor(R() * 3.99)].map(([a, b]) => [a * s * sx, b * s]); if (sx < 0) C.reverse(); g.set(G ? M.METAL : M.E, G ? .7 : .5); g.with({ p: [p.x + p.nx * w, y - .10, p.z + p.nz * w], r: [0, Math.atan2(p.nx, p.nz) + R.range(-.4, .4), 0] }, z => z.with({ r: [-.42, 0, 0] }, u => u.extrude(C, .07, { bevel: .035, bs: 2, crease: 70 }))); }
    i += m;
  }
}

/** Tower shell over a ring scaled by k(v), with the castle's openings carved through its flat faces. */
export function shell(g, c, ring, k, o) {
  const { R } = c, B = sides8(ring).filter(q => q.h > .02), face = a => { let b = null, m = -1; for (const q of B) { const z = Math.cos(a - q.a) / q.d; if (z > m) { m = z; b = q; } } return [b, 1 / m]; }, ang = s => ((s % 1 + 1) % 1) * TAU, C = corners8(ring);
  const ops = c.ops.map(q => { const z = c.plan.size(q), a = ang(q.s), [f] = face(a), n = f.d * k(q.v + z.h / 2) / (R * Math.cos(a - f.a) ** 2); return { u: a * R, v: q.v, w: z.w / n, h: z.h, shape: z.shape, splay: 0, round: .012 }; });
  g.set(M.WALL, .5); carve(g, { u0: 0, u1: TAU * R, v0: -.5, v1: o.top, w0: R - (o.th ?? .5), w1: R, wrap: true, step: .8, vstep: .9, fine: .05, round: .02, openings: ops, spansU: C.map(p => { const u = ang(Math.atan2(p[0], p[1]) / TAU) * R; return [u - .05, u + .05, .03]; }), map: (u, v, w) => { const a = u / R, r = face(a)[1] * k(v) * w / R; return [Math.sin(a) * r, v, Math.cos(a) * r]; }, loc: (u, v, w) => { const a = u / R, [f] = face(a); return [f.d * k(v) * Math.tan(a - f.a) + f.a * 9, v, w - R]; } });
  /** Frame of an opening on its face; origin at the sill, out along the face. */
  return (q, out = 0) => { const z = c.plan.size(q), a = ang(q.s), [f] = face(a), r = f.d * k(q.v) + out, x = f.d * k(q.v + z.h / 2) * Math.tan(a - f.a); return { p: [Math.sin(f.a) * r + Math.cos(f.a) * x, q.v, Math.cos(f.a) * r - Math.sin(f.a) * x], r: [0, f.a, 0] }; };
}
