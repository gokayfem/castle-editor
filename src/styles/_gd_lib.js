// Shared by the pumpkin castle (26) and the winter chalet (22): thorns, vines, roots, mushrooms, pumpkins and lanterns.
import * as K from '../kit/lib.js';
import { carve } from '../core/mesher.js';
import { spline } from '../core/geo.js';
import { sdPoly } from '../core/shapes.js';
import { smax } from '../core/rng.js';
const { M, TAU, PI, clamp, mix, smooth, hash, rng, noise2 } = K;
export { spline, sdPoly, smax, carve };
const nrm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** A thorn: a four-sided spike with round shading. */
export function spike(g, p, d, len, r) {
  d = nrm(d); const s = nrm(crs(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), u = crs(s, d), n = 4, b = g.count, tip = [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len];
  for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) { const a = i / n * TAU, c = Math.cos(a), q = Math.sin(a), o = [0, 1, 2].map(z => s[z] * c + u[z] * q); g.v(k ? tip : [0, 1, 2].map(z => p[z] + o[z] * r), nrm([0, 1, 2].map(z => o[z] + d[z] * .25)), [i, k * len, 9]); }
  for (let i = 0; i < n; i++) g.tri(b + i, b + (i + 1) % n, b + n + i);
}
/** Thorny branch along points. r0 at the root, tapering to r0*tip. */
export function vine(g, pts, r0, o = {}) {
  const R = o.R || rng(5), P = spline(pts, o.sub ?? 4), n = P.length, rad = t => r0 * mix(1, o.tip ?? .45, t) * (1 + .12 * Math.sin(t * 40 + r0 * 99)), lit = o.lit || (() => 0), lp = i => lit(P[Math.min(n - 1, i)]); g.set(o.mat ?? M.B, R(), 0, 0);
  g.tube(P, rad, { raw: true, seg: o.seg ?? (r0 < .1 ? 5 : 6), jit: o.jit ?? .14, seed: R() * 40, auxFn: o.lit ? t => lp(Math.round(t * (n - 1))) : null }); if (o.thorns === 0) return P;
  let acc = R() * .3, gap = o.gap ?? .24; for (let i = 1; i < n; i++) { const a = P[i - 1], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); acc += l; if (acc < gap) continue; acc = R.range(-.08, .05); const T = nrm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); let d = nrm([R.range(-1, 1), R.range(-.6, 1), R.range(-1, 1)]); if (o.out) { const c = o.out(b); d = nrm([d[0] * .6 + c[0], d[1] * .6 + c[1], d[2] * .6 + c[2]]); } const k = d[0] * T[0] + d[1] * T[1] + d[2] * T[2]; d = nrm([d[0] - T[0] * k + T[0] * .3, d[1] - T[1] * k + T[1] * .3, d[2] - T[2] * k + T[2] * .3]); const r = rad(i / n), L = (o.len ?? .17) * R.range(.6, 1.25); g.aux = lp(i); spike(g, [b[0] + d[0] * r * .5, b[1] + d[1] * r * .5, b[2] + d[2] * r * .5], d, L, r * .78 + .01); }
  return P;
}
/** Knotted root without thorns. */
export const root = (g, pts, r, o = {}) => vine(g, pts, r, { mat: M.TRUNK, thorns: 0, tip: .35, jit: .2, seg: r < .07 ? 5 : 6, ...o });

/** Mushroom: cream stalk, brown cap with a lip and gills underneath. */
export function mushroom(g, p, h, r, o = {}) {
  const R = o.R || rng(3), a = R() * TAU, l = (o.lean ?? .1) * h, top = [p[0] + Math.sin(a) * l, p[1] + h, p[2] + Math.cos(a) * l], sr = o.stalk ?? r * .3; g.set(M.D, R(), 0, 0);
  g.tube([[p[0], p[1] - .04, p[2]], [p[0] + (top[0] - p[0]) * .2, p[1] + h * .5, p[2] + (top[2] - p[2]) * .2], top], t => sr * (1.35 - .55 * t + .25 * (t > .9 ? 1 : 0)), { seg: 7, sub: 2 }); g.set(M.FLOWER, o.tint ?? R(), 0, 0); const d = o.dome ?? .50;
  g.with({ p: [top[0], top[1] - r * .12, top[2]], r: [Math.cos(a) * .12, 0, -Math.sin(a) * .12] }, q => { q.lathe([[sr * .7, r * .1], [r * .8, -r * .04], [r * .97, -r * .06], [r, r * .06], [r * .9, r * d * .5], [r * .62, r * d * .85], [r * .3, r * d], [.004, r * d * 1.04]], { seg: 13, crease: 70 }); });
}
/** Little cup fungus. */
export function cup(g, p, r, R) { g.set(M.FLOWER, .1 + R() * .3, .25, 0); g.with({ p, r: [R.range(-.5, .5), R() * 6, R.range(-.5, .5)] }, q => q.lathe([[r * .3, -r * .8], [r * .55, -r * .2], [r, r * .4], [r * .9, r * .42], [r * .5, 0], [.004, -r * .1]], { seg: 8, crease: 60 })); }

/** Pumpkin skin as a function of angle and latitude parameter t 0..1. a radius, b half height, n ribs. */
export const pumpkinMap = o => { const { a, b, n, seed = 0 } = o, warp = x => x + .10 * Math.sin(x * 2 + seed) + .05 * Math.sin(x * 5 + seed * 2.3), crease = x => Math.abs(Math.sin(n * warp(x) / 2)); return { crease, at(ang, t, k = 1) { const f = mix(-1.5, 1.5, t), c = Math.max(Math.cos(f), .002), s = Math.sin(f), L = crease(ang), q = 1 - .115 * (1 - L) ** 2.4 * (.25 + .75 * c ** .5) - .03 * (1 - L), r = a * c ** .78 * q * k, dn = Math.exp(-((c / .42) ** 2)); return [Math.sin(ang) * r, b * k * (s - (s > 0 ? .30 : .14) * dn - .05 * (1 - L) ** 2 * c * s), Math.cos(ang) * r]; } }; };
/** Carved pumpkin around the origin. holes: [{a: angle, t: latitude, poly: [[x, y]..] in units of the radius}] are cut right through the shell. */
export function pumpkin(g, o) {
  const { a, b, n = 12, seed = 0 } = o, mp = pumpkinMap({ a, b, n, seed }), C = TAU * a, V = Math.PI * b, th = o.th ?? .2 * a / 1.8, H = (o.holes || []).map(h => { const P = h.poly.map(p => [p[0] * a, p[1] * a]), xs = P.map(p => p[0]), ys = P.map(p => p[1]); return { u: ((h.a / TAU) % 1 + 1) % 1 * C, v: h.t * V, P, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; }), f = o.fine ?? .05 * a / 1.8, S = [], T = [];
  for (const h of H) { for (const k of [-1, 0, 1]) S.push([h.u + h.x0 - .08 + k * C, h.u + h.x1 + .08 + k * C, f]); T.push([h.v + h.y0 - .08, h.v + h.y1 + .08, f]); }
  g.set(o.mat ?? M.ROOF, o.tint ?? .5, 0, 0);
  if (!H.length) { const nu = n * (o.res ?? 9), nv = o.rows ?? 20; g.surf((u, v) => mp.at(-u * TAU, v), nu, nv, { loc: (u, v) => [(1 - u) * C, v * V, mp.crease(-u * TAU)] }); return mp; }
  carve(g, { u0: 0, u1: C, v0: 0, v1: V, w0: 1 - th / a, w1: 1, wrap: true, step: C / n / (o.res ?? 9), vstep: V / (o.rows ?? 20), fine: f, round: .02, spansU: S, spansV: T, map: (u, v, w) => mp.at(u / a, v / V, w), loc: (u, v) => [u, v, mp.crease(u / a)],
    extra: (u, v, w, d) => { d = Math.max((w - 1) * a, (1 - th / a - w) * a, v - V); for (const h of H) { let x = u - h.u; x -= Math.round(x / C) * C; const y = v - h.v; if (x < h.x0 - .25 || x > h.x1 + .25 || y < h.y0 - .25 || y > h.y1 + .25) continue; d = smax(d, -sdPoly(h.P, x, y), .035); } return d; } });
  return mp;
}
/** Ribbed, twisted stem that ends in a curl. dir: which way it leans. Origin where it leaves the pumpkin. */
export function stem(g, s, dir, o = {}) {
  const dx = Math.sin(dir), dz = Math.cos(dir), P = (o.pts || [[0, -.12], [-.02, .3], [.05, .85], [.2, 1.45], [.45, 2.05], [.8, 2.45], [1.16, 2.42], [1.34, 2.14], [1.2, 1.92], [1.02, 2.0], [1.06, 2.14]]).map(([x, y]) => [x * s * dx, y * s, x * s * dz]), th = o.thick ?? 1;
  g.set(M.C, .5, 0, 0); g.tube(P, t => s * th * (.195 * (1 - t) ** .8 + .035 + (o.foot ?? .40) * Math.max(0, 1 - t * 4.6) ** 2.4 + .05 * Math.max(0, 1 - t * 2.5)), { seg: o.seg ?? 20, sub: o.sub ?? 3, lobes: 6, lobeAmp: .22, twist: 1.0, jit: .05, auxFn: t => t }); return P;
}
/** Hanging lantern of four posts, a hat and a lit core. Origin at the ring. */
export function lantern(g, p, s = 1, o = {}) {
  g.with({ p, s }, q => { q.set(o.mat ?? M.METAL, .5); q.tube([[0, .12, 0], [0, 0, 0]], .012, { seg: 5, sub: 1 }); q.lathe([[.02, 0], [.05, -.03], [.12, -.09], [.125, -.11], [.02, -.11]], { seg: 6, crease: 30 }); q.lathe([[.02, -.36], [.115, -.36], [.12, -.33], [.1, -.32], [.02, -.32]], { seg: 6, crease: 30 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; q.tube([[Math.cos(a) * .095, -.1, Math.sin(a) * .095], [Math.cos(a) * .095, -.33, Math.sin(a) * .095]], .009, { seg: 4, sub: 1, cap: false }); } q.set(o.lit ?? M.GLOW, .5); q.lathe([[.01, -.32], [.078, -.31], [.078, -.12], [.01, -.11]], { seg: 10 }); });
}
