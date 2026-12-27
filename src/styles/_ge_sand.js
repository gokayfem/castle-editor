// Wet beach sand: displaced skins, crumbs and clods, shells, starfish, driftwood flags, the dug beach, and the sand / foam / surf GLSL.
import * as K from '../kit/lib.js';
import { clamp, mix, smooth, noise3, noise2, fbm2 } from '../core/rng.js';
const { M, TAU, PI, rng, hash } = K;
/** Lumpy displacement of packed sand, about -.5..+.5 */
export const lump = (x, y, z) => (noise3(x * 2.3, y * 2.3, z * 2.3) - .5) * .5 + (noise3(x * 6.1 + 9, y * 6.1, z * 6.1) - .5) * .42 + (noise3(x * 14, y * 14 + 5, z * 14) - .5) * .28;
/** Grid skin over fn(u, v) -> [x, y, z, k]; k scales the crumble there. Normals come from the displaced grid. flip turns it inside out. */
export function skin(g, us, vs, fn, o = {}) {
  const nu = us.length, nv = vs.length, P = [], N = [], wrap = o.wrap, amp = o.amp ?? .03, s0 = o.seed ?? 0, at = (i, j) => P[clamp(j, 0, nv - 1) * nu + (wrap ? (i + nu - 1) % (nu - 1) : clamp(i, 0, nu - 1))];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, sg = o.flip ? -1 : 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) P.push(fn(us[i], vs[j]));
  const calc = () => { N.length = 0; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const n = nm(cr(sub(at(i + 1, j), at(i - 1, j)), sub(at(i, j + 1), at(i, j - 1)))); N.push([n[0] * sg, n[1] * sg, n[2] * sg]); } for (const [j, e] of [[0, 1], [nv - 1, nv - 2]]) { const a = P[j * nu], b = P[j * nu + (nu >> 1)]; if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 1e-5) continue; const m = [0, 0, 0]; for (let i = 0; i < nu; i++) for (let k = 0; k < 3; k++) m[k] += N[e * nu + i][k]; const q = nm(m); for (let i = 0; i < nu; i++) N[j * nu + i] = q; } };
  calc(); if (amp) { const Q = P.map((p, i) => { const n = N[i], d = lump(p[0] + s0, p[1], p[2] - s0) * amp * (p[3] ?? 1); return [p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d]; }); for (let i = 0; i < P.length; i++) P[i] = Q[i]; calc(); }
  const b = g.count; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * nu + i, w = wrap && i === nu - 1 ? j * nu : k; g.v(P[w], N[w], o.loc ? o.loc(us[i], vs[j], P[w]) : [P[w][0] + s0, P[w][1], P[w][2] - s0], o.aux ? o.aux(us[i], vs[j]) : 0, 0); }
  for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) { const a = b + j * nu + i; o.flip ? g.quad(a, a + nu, a + nu + 1, a + 1) : g.quad(a, a + 1, a + nu + 1, a + nu); }
}
export const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
/** One crumb of sand: a small lumpy ball. */
export function crumb(g, x, y, z, r, R, seg = 4) { seg = 4; const t = g.tint; g.tint = .92; g.with({ p: [x, y, z], r: [R() * 3, R() * 6, 0] }, q => q.ball(r, { s: [1, R.range(.72, .95), R.range(.8, 1)], seg, noise: .45, freq: 2.2, seed: R() * 90 })); g.tint = t; }
const h3 = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) | 0; h = Math.imul(h ^ h >>> 13, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
/** Packed granules: 1 on top of a grain, 0 in the gaps between them. */
const cells = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let m = 9; for (let k = -1; k < 2; k++) for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = X + i, b = Y + j, c = Z + k, u = h3(a, b, c), dx = a + u - x, dy = b + (u * 57.3) % 1 - y, dz = c + (u * 911.7) % 1 - z, d = dx * dx + dy * dy + dz * dz; if (d < m) m = d; } return Math.max(0, 1 - m * 1.6); };
/** A heap of wet sand squeezed out by hand: a lumpy dome with a skin of grape-like granules. */
export function heap(g, x, y, z, s, R, o = {}) {
  const sd = R() * 90, h = o.h ?? .9, n = Math.max(8, Math.round(s * 46)), m = Math.max(3, Math.round(s * 17)), ax = o.ax ?? R.range(.95, 1.35), rot = o.rot ?? R() * 6, G = 3.7, t = g.tint; g.tint = .85;
  const fn = (u, v) => { const b = v * PI / 2, c = Math.cos(b) ** .8, d = [Math.sin(u) * c, Math.sin(b), Math.cos(u) * c], big = .70 + .56 * noise3(d[0] * 1.5 + sd, d[1] * 1.5, d[2] * 1.5), P = [d[0] * s * big * ax, d[1] * s * big * h, d[2] * s * big], e = .13 * (noise3(P[0] * 7 + sd, P[1] * 7, P[2] * 7) - .5) + .09 * cells(P[0] * G + sd, P[1] * G + 40, P[2] * G) + .045 * cells(P[0] * G * 2.3 + sd, P[1] * G * 2.3 + 40, P[2] * G * 2.3) - .03; return [P[0] + d[0] * e, P[1] + d[1] * e, P[2] + d[2] * e, 0]; };
  g.with({ p: [x, y, z], r: [0, rot, 0] }, q => { skin(q, range(0, TAU, n), range(-.15, 1, m), fn, { wrap: true, amp: 0, seed: sd }); const c = o.crumbs ?? Math.round(2 + s * 10); for (let i = 0; i < c; i++) { const P = fn(R() * TAU, R() ** 1.3 * .95); crumb(q, P[0], P[1], P[2], R.range(.030, .075), R, 5); } });
  g.tint = t;
}
/** A knobbly clod: a displaced dome with crumbs stuck to it. */
export function clod(g, x, y, z, s, R, o = {}) {
  const sd = R() * 90, h = o.h ?? .8, n = Math.max(12, Math.round(s * 40)), m = Math.max(6, Math.round(s * 20)), ax = R.range(.8, 1.25), rot = R() * 6; g.with({ p: [x, y, z], r: [0, rot, 0] }, q => skin(q, range(0, TAU, n), range(-.25, 1, m), (u, v) => { const b = v * PI / 2, c = Math.cos(b), d = [Math.sin(u) * c, Math.sin(b), Math.cos(u) * c], k = s * (.62 + .62 * noise3(d[0] * 1.7 + sd, d[1] * 1.7, d[2] * 1.7) + .52 * (noise3(d[0] * 4.3 * s * 2 + sd, d[1] * 4.3 * s * 2 + 7, d[2] * 4.3 * s * 2) - .5) + .30 * (noise3(d[0] * 10 * s * 2, d[1] * 10 * s * 2 + sd, d[2] * 10 * s * 2) - .5)); return [d[0] * k * ax, d[1] * k * h, d[2] * k, 0]; }, { wrap: true, amp: 0, seed: sd }));
  const c = o.crumbs ?? Math.round(4 + s * 14); for (let i = 0; i < c; i++) { const a = R() * TAU, e = s * R.range(.75, 1.5), r = R.range(.022, .07) * (s > .4 ? 1.25 : 1); crumb(g, x + Math.sin(a) * e, (o.fl ? o.fl(x + Math.sin(a) * e, z + Math.cos(a) * e) : y) + r * .5, z + Math.cos(a) * e, r, R, 5); }
}
/** Scallop: ribbed fan, hinge at the origin, opening along +Y, bulging along +Z. */
export function scallop(g, s, tint = .5) {
  g.set(M.A, tint, .1); const nu = 36, nv = 6; skin(g, range(-1, 1, nu), range(0, 1, nv), (u, v) => { const a = u * 1.22, rib = Math.cos(u * PI * 9), r = v * (1 - .13 * Math.abs(u) ** 3) * (1 + .02 * rib * v), dome = Math.sin(Math.min(1, v * 1.02) * PI * .52 + .0) * (1 - u * u * .55) * .34 * (1.55 - v * .95), x = Math.sin(a) * r * .56, y = Math.cos(a) * r * .92 + .02; return [x * s, y * s, (dome + rib * .016 * v) * s, 0]; }, { amp: 0, flip: true, loc: (u, v) => [u, v, 1] });
  g.set(M.A, tint, .1); for (const k of [-1, 1]) { const b = g.count; for (const [x, y, z] of [[0, 0, .07], [k * .17, .02, .02], [k * .15, .16, .03], [0, .18, .13]]) g.v([x * s, y * s, z * s], [0, 0, 1], [k * .4, .1, 1]); k > 0 ? g.quad(b, b + 1, b + 2, b + 3) : g.quad(b, b + 3, b + 2, b + 1); }
}
/** Smooth clam valve lying in the XZ plane, dome up. hollow turns it cup up. */
export function clam(g, s, tint = .5, hollow = false) {
  g.set(M.A, tint, .6); const f = hollow ? -1 : 1; skin(g, range(0, TAU, 18), range(0, 1, 5), (u, v) => { const ex = Math.cos(u), ez = Math.sin(u), r = v, off = (1 - v) * .30, x = ex * r * .5 + 0, z = ez * r * (.36 + .03 * ex) + off * .8 - .0; return [x * s, f * (.27 * Math.sqrt(Math.max(0, 1 - r * r)) * (1 + off * .5)) * s + (hollow ? .32 * s : 0), z * s, 0]; }, { wrap: true, amp: 0, flip: !hollow, loc: (u, v) => [Math.cos(u) * v, v, hollow ? 3 : 2] });
}
/** Smooth dark beach pebble. */
export function pebble(g, s, R) { g.set(M.A, R(), .6); const sd = R() * 50, ax = R.range(.7, 1); skin(g, range(0, TAU, 14), range(-.3, 1, 7), (u, v) => { const b = v * PI / 2, c = Math.cos(b), r = s * (.42 + .12 * noise3(Math.sin(u) * 1.2 + sd, v * 1.4, Math.cos(u) * 1.2)); return [Math.sin(u) * c * r, Math.sin(b) * r * .62, Math.cos(u) * c * r * ax, 0]; }, { wrap: true, amp: 0, loc: () => [0, 0, 5] }); }
/** Little whelk: a spiral cone. */
export function whelk(g, s, tint = .5) { g.set(M.A, tint, .4); skin(g, range(0, TAU, 12), range(0, 1, 20), (u, v) => { const t = v * TAU * 3.2, k = Math.exp(-v * 2.3), cy = v * .9, r = .34 * k * (1 + .12 * Math.cos(v * 40)); return [Math.cos(u) * r * s, (cy + Math.sin(t) * .01) * s, Math.sin(u) * r * s, 0]; }, { wrap: true, amp: 0, flip: true, loc: (u, v) => [Math.cos(u), v, 4] }); }
/** Five-armed starfish in the XY plane, facing +Z. */
export function starfish(g, s) {
  g.set(M.B, .5, 0); const w = [0, .12, -.10, .06, -.14]; skin(g, range(0, TAU, 60), range(0, 1, 9), (u, v) => { const k = u / TAU * 5, i = Math.round(k) % 5, f = (k - Math.round(k)) * 2, tip = Math.exp(-((Math.abs(f) * 1.0) ** 1.25) * 2.25), r = .19 + .83 * tip * (1 - .06 * Math.abs(w[i])), rr = v * r, a = u + w[i] * v * v * tip, h = .17 * (1 - v ** 2.2) ** .6 * (.35 + .65 * Math.max(0, 1 - rr * .75)) * (1 - .3 * Math.abs(f) * v); return [Math.sin(a) * rr * s, Math.cos(a) * rr * s, h * s, 0]; }, { wrap: true, amp: 0, flip: true, loc: (u, v) => { const k = u / TAU * 5, f = (k - Math.round(k)) * 2; return [f, v, 0]; } });
}
/** Driftwood stick with a tied rag. dir: heading of the rag. */
export function rag(g, x, y, z, h, o = {}) {
  const sd = o.seed ?? 1, wob = t => [x + Math.sin(t * 5 + sd) * .03 + t * .05, y - .2 + t * (h + .2), z + Math.cos(t * 4 + sd) * .025];
  g.set(M.TRUNK, .5); skin(g, range(0, TAU, 12), range(0, 1, 24), (a, t) => { const p = wob(t), kn = [[.40, 1.2], [.62, 3.7], [.76, 5.4], [.30, 4.4]].reduce((m, [q, e]) => m + Math.exp(-(((t - q) * h / .10) ** 2) - ((Math.cos(a - e) - 1) / .30) ** 2), 0), r = .152 - .036 * t + .014 * Math.sin(a * 2 + t * 5 + sd) + .011 * Math.sin(a * 5 + t * 3) + .060 * kn; return [p[0] + Math.sin(a) * r, p[1], p[2] + Math.cos(a) * r, .55]; }, { wrap: true, amp: .05, seed: sd });
  const T = wob(1); g.set(M.TRUNK, .9); g.with({ p: [T[0], T[1], T[2]] }, q => q.lathe([[.122, -.03], [.112, .012], [.0, .022]], { seg: 14 }));
  const y0 = y + h - .72; g.set(M.CLOTH, .5, 0); g.with({ p: [T[0] - .012, y0, T[2]] }, q => skin(q, range(0, TAU, 14), range(0, 1, 12), (u, v) => { const r = .150 + .008 * Math.sin(v * 31 + u * 1.3) + .007 * Math.sin(v * 13 - u); return [Math.sin(u) * r, v * .56 + .02 * Math.sin(u + 1), Math.cos(u) * r, 0]; }, { wrap: true, amp: 0, loc: (u, v) => [-.1, v, 1] }));
  // the rag: dips along its top edge, splits into two tails that curl apart and trail a few threads
  const at = (u, v) => { const tail = smooth(.52, 1, u), s = v > .46 ? 1 : -1; return [.12 + u * (1.18 + (v < .46 ? .16 : 0)), v * .54 * (1 - .10 * u) - .15 * Math.sin(u * 2.6) * (.25 + .75 * v) + .24 * tail * tail * (s > 0 ? 1 : .15) - .05 * u, .10 * Math.sin(u * 5.2 + v * 2.4) * u + (s > 0 ? -.10 : .20) * tail * tail + .05 * Math.sin(u * 11 - v * 3) * u]; };
  g.with({ p: [T[0], y0 + .01, T[2]], r: [0, o.dir ?? -.785, 0] }, q => { g.set(M.CLOTH, .5, 0); for (const f of [false, true]) skin(q, range(0, 1, 26), range(0, 1, 12), (u, v) => { const p = at(u, v); p[2] += f ? -.004 : .004; return [...p, 0]; }, { amp: 0, flip: f, loc: (u, v) => [u, v, 0] });
    const Q = rng(sd * 7 + 3); g.set(M.CLOTH, .5, 0); for (let i = 0; i < 9; i++) { const v = i < 5 ? .02 + i * .045 : .93 + (i - 5) * .02, u0 = .90 + Q() * .06, a = at(u0, v), l = Q.range(.12, .30), dy = Q.range(-.12, .14); q.tube([a, [a[0] + l * .5, a[1] + dy * .3, a[2] + Q.range(-.04, .04)], [a[0] + l, a[1] + dy, a[2] + Q.range(-.08, .08)]], .0085, { seg: 4, sub: 2, loc: [2, 0, 1] }); } });
}
/** The cut side of the sand island: one displaced band with chiselled facets, from the trampled top down under the water. */
export function cutBank(g, land, loop, y, y1, o = {}) {
  const Q = rng(o.seed ?? 5), L = loop.len, S = []; let s = 0; while (s < L - .3) { let w = Q.range(.45, 1.9); if (L - s - w < .5) w = L - s; S.push({ a: s, b: s + w, d: Q.range(-.04, .26), t: Q.range(-.42, .42), v: Q() < .45 ? Q.range(.04, .34) : -.2, c: Q() < .6 ? Q.range(.08, .22) : 0, w: Q.range(.12, .34), r: Q() < .7 ? Q.range(.3, 1) : Q.range(-1, -.3) }); s += w; }
  const fac = (q, v) => { q = ((q + .34 * (v - .5) * Math.sin(q * .9)) % L + L) % L; let r = 0, tot = 0; for (const e of S) { const f = smooth(e.a - .035, e.a + .035, q) * smooth(e.b + .035, e.b - .035, q); if (f <= 0) continue; const u = q - (e.a + e.b) / 2; r += f * (e.d + e.t * u) * smooth(e.v - .06, e.v + .07, v); tot += f; } let cut = 0; for (const e of S) if (e.c) { const o = Math.abs(((q - e.a) % L + L * 1.5) % L - L / 2), wd = e.w * (1 + e.r * (v * 2 - 1)) + .02; cut = Math.max(cut, e.c * Math.min(1, wd / .16) * Math.max(0, 1 - o / wd)); } return (tot > 0 ? r / tot : 0) - cut; };
  const rows = [[-.30, 0], [-.16, .01], [-.05, -.005], [.02, -.035], [.055, -.09]], n0 = rows.length, nv = o.nv ?? 12, C = new Map(); g.set(o.mat ?? M.ROCK, .5);
  g.band(loop, n0 + nv - 1, (q, j, p) => { const yt = y(p.x, p.z), big = lump(p.x * .5, j * .1, p.z * .5); if (j < n0) return [rows[j][0] + (j > 1 ? big * .16 : 0), yt + rows[j][1] + (j > 1 ? lump(p.x * 1.6, 1, p.z * 1.6) * .07 : 0)]; const v = (j - n0 + 1) / nv, yy = mix(yt - .09, y1, v), H = yt - y1, wx = p.x + p.nx * .5, wz = p.z + p.nz * .5; return [.06 + v * H * (o.flare ?? .26) + fac(q, v) * smooth(-.03, .07, v) + big * .10 + lump(wx, yy, wz) * .05, yy]; }, {});
}
/** Height of the beach round the castle: a dug moat, a heaped bank, a channel that drains towards the viewer. */
export function beachHeight(c, o = {}) {
  const { land, plan } = c, wy = land.water, [cx, cz] = plan.c, isl = land.isIslet, A = -PI / 4, near = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const bank = (x, z) => { const d = land.d(x, z), a = Math.atan2(x - cx, z - cz), il = isl(x, z) ? 1 : 0, w = mix(2.0 + 1.5 * smooth(1.2, .2, near(a, -1.75)) + 2.0 * smooth(1.3, .3, near(a, .75)), .7, il * smooth(.2, 2.2, (x - cx) * Math.sin(.4) + (z - cz) * Math.cos(.4) - 9)) + fbm2(x * .23 + 3, z * .23, 1) * 1.5 - .75; const al = (x - cx) * Math.sin(A) + (z - cz) * Math.cos(A), ac = (x - cx) * Math.cos(A) - (z - cz) * Math.sin(A), ch = al > 1 ? Math.max(ac + .4 - 5.0 * smooth(16, 9.5, al), -10 - ac) + .6 * Math.sin(al * .45) - fbm2(x * .3, z * .3 + 9, 1) * 1.4 + .5 : 9, al2 = (x - cx) * .966 + (z - cz) * .259, ac2 = (x - cx) * .259 - (z - cz) * .966, ch2 = al2 > 5 ? Math.abs(ac2 - 1.5) - 1.3 - fbm2(x * .3 + 5, z * .3, 1) * 1.3 + .6 : 9; return Math.min(d - w, ch, ch2); };
  return { bank, H: (x, z, b = bank(x, z)) => { const big = fbm2(x * .42 + 7, z * .42, 2), md = fbm2(x * 1.15, z * 1.15 + 5, 2), fi = noise2(x * 2.6, z * 2.6) - .5, scarp = smooth(-.05, .10, fbm2(x * .35 + 31, z * .35, 2)), dig = smooth(-.05, 1.1 - .75 * scarp, b), e = Math.exp(-(((b - .9) / .7) ** 2)) * scarp; let dent = 0; if (b > .7) { const X = Math.floor(x / 1.9), Z = Math.floor(z / 1.9); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = X + i, e = Z + j, q = h3(a, 7, e); if (q < .36) continue; const an = q * 40, dx = x - (a + .2 + .6 * h3(a, 1, e)) * 1.9, dz = z - (e + .2 + .6 * h3(a, 2, e)) * 1.9, l = Math.hypot((dx * Math.cos(an) + dz * Math.sin(an)) / .78, (dz * Math.cos(an) - dx * Math.sin(an)) / .46); dent += -.24 * Math.exp(-(l ** 4) * 1.2) + .15 * Math.exp(-(((l - 1.35) / .30) ** 2)); } dent *= smooth(.7, 1.5, b); }
    return dent + Math.max(wy + .12 * smooth(.1, .5, b) - 9 * smooth(.12, .0, b), wy - .50 + .50 * smooth(-.9, .0, b) + dig * (.30 + .16 * smooth(.8, 4, b) + .26 * e + big * .52 * smooth(.2, 1.4, b) + smooth(.25, .9, b) * (md * .50 + fi * .12))); } };
}
const lin = h => { const n = parseInt(h.slice(1), 16), q = x => { x /= 255; return (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4).toFixed(4); }; return `vec3(${q(n >> 16)},${q(n >> 8 & 255)},${q(n & 255)})`; };
export const SAND = /* glsl */`
vec3 gB;float gPx;bool gLite=false;
vec3 tw3(vec3 n){vec3 w=abs(n);w*=w;w*=w;return w/(w.x+w.y+w.z+1e-4);}
/// random tilt vectors lying in the surface, blended over three projections
vec3 nv3(vec3 p,vec3 w){vec2 a=nz22(p.zy)-.5,b=nz22(p.xz+17.)-.5,c=nz22(p.xy+31.)-.5;return vec3(0.,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c.x,c.y,0.)*w.z;}
/// one cheap integer hash per lattice point (three primes and one multiply-shift round)
float h1(vec3 p){uvec3 q=uvec3(ivec3(p))*uvec3(1597334673u,3812015801u,2798796415u);uint h=q.x^q.y^q.z;h=(h^(h>>15u))*2246822519u;h^=h>>13u;return float(h>>8u)*(1./16777216.);}
/// value noise in space with its slope, so grains look the same on every face. x value, yzw slope
vec4 gn(vec3 p){p=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*p;vec3 i=floor(p),f=p-i,u=f*f*(3.-2.*f),d=6.*f*(1.-f);float a=h1(i),b=h1(i+vec3(1,0,0)),c=h1(i+vec3(0,1,0)),e=h1(i+vec3(1,1,0)),g=h1(i+vec3(0,0,1)),h=h1(i+vec3(1,0,1)),j=h1(i+vec3(0,1,1)),k=h1(i+1.);
 float k0=a,k1=b-a,k2=c-a,k3=g-a,k4=a-b-c+e,k5=a-c-g+j,k6=a-b-g+h,k7=-a+b+c-e+g-h-j+k;return vec4(k0+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z,d*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y)*mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6));}
/// packed granules: xyz from the nearest grain's centre, w distance
vec4 cel3(vec3 p){vec3 n=floor(p-.5),f=p-n;float m=9.;vec3 r=vec3(0.);for(int k=0;k<=1;k++)for(int j=0;j<=1;j++)for(int i=0;i<=1;i++){vec3 o=vec3(i,j,k);float h=h1(n+o);vec3 d=f-o-.15-.7*vec3(h,fract(h*57.3),fract(h*911.7));float q=dot(d,d);if(q<m){m=q;r=d;}}return vec4(r,sqrt(m));}
/// packed sand at w. wet 0..1, k: how crumbly (0 smooth moulded .. 1 heaped granules). leaves the lit normal in gB
vec3 sand(vec3 w,vec3 N,float wet,float k){
 vec3 q=tw3(N);float a=gLite?nz(w.xz*.55+3.):nz3(w*.55+3.,N),b=gLite?nz(w.xz*2.7):nz3(w*2.7,N),nr=smoothstep(.040,.012,gPx),md=smoothstep(.075,.02,gPx);
 vec3 v1=gLite?(nz22(w.xz*1.7+17.)-.5).xxy*vec3(1.,0.,1.):nv3(w*1.7,q);vec3 al=mix(${lin('#bfa285')},${lin('#dac2ab')},smoothstep(.15,.85,a*.55+b*.45));al=mix(al,${lin('#c3a07a')},smoothstep(.45,.85,b+.5*(a-.5))*.22);
 if(uPassKind==1){gB=N;return mix(al*.94,al*vec3(.62,.52,.42),wet);}vec4 g=vec4(.5,0.,0.,0.);float hs=0.;if(nr>.01){g=gn(w*46.);hs=h1(floor(mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*w*58.))-.5;}float gv=(g.x-.5)*.75+hs*.42;vec4 h=vec4(.5,0.,0.,0.);if(!gLite)h=gn(w*17.+7.);float hv=h.x-.5;
 al*=1.+gv*.84*nr+hv*.24*md;al*=mix(vec3(1.),vec3(1.03,.93,.80),sat(-gv*2.2)*nr);al*=1.-.50*smoothstep(.80,.92,h.x)*md;al+=vec3(.17,.145,.11)*smoothstep(.30,.46,gv)*nr;
 vec3 t=v1*.22-g.yzw*.215*nr-h.yzw*.20*md;
 if(k>.01){vec4 c=cel3(w*13.+gv*.35+v1*.9);float ir=.35+.65*smoothstep(.3,.7,b);t+=(c.xyz*1.25)*k*md*ir;al*=mix(1.,mix(1.06,.70,smoothstep(.45,.95,c.w)),k*md*ir);}
 t-=N*dot(t,N);al=mix(al,al*vec3(.66,.56,.45),wet);gB=normalize(N+t);return al;}
/// distance to the nearest of a jittered set of points, and its hash
vec2 f1(vec2 x){vec2 n=floor(x),f=x-n;float d=9.,h=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(i,j),r=hash22(n+o);float e=dot(o+r-f,o+r-f);if(e<d){d=e;h=fract(r.x*7.31+r.y*3.17);}}return vec2(sqrt(d),h);}
/// froth: white film with round bubbles in it, thinning out into a lace. k: how much foam. returns cover 0..1
float froth(vec2 p,float k){if(k<.02)return 0.;vec2 a=f1(p*3.3),b=f1(p*8.3+3.7);float r1=(.08+.70*a.y*a.y)*(1.30-k),r2=(.14+.55*b.y)*(1.30-k);float c=smoothstep(r1-.05,r1+.07,a.x)*(.35+.65*smoothstep(r2-.10,r2+.12,b.x));return c*smoothstep(.02,.45,k)*(.62+.38*k);}
`;
