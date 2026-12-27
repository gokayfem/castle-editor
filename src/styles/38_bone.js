import { C, S } from '../render/common.glsl.js';
import { carve } from '../core/mesher.js';
import { defineStyle, DEFAULT, room } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { LIB } from './_glsl.js';
import { SKYKIT, wallFeet } from './_e_lib.js';
import { bar, cloudBank, iso, put, once, sm, sx, sBall, sEll, sCap } from './_gg_lib.js';
const { M, TAU, PI, clamp, mix, rng, polar, ring } = K;
// WALL ragged plaster, TRIM dressed stone, ROOF bone scales, WOOD bone slats, A bone, B sinew, C cartilage, D brick, E dark masonry, PATH flags

// ---- anatomy: every bone is a distance field, meshed once and then copied ------------------------------------------
/** Skull of a long-beaked whale, laid out in the plane it is drawn in: +X along the ground, +Y up the page, +Z towards the reader, near eye socket at the origin.
 *  The beak runs down to the right; `al` measures along it, `pe` across it. */
const U = 179.5, X = p => (p - 345) / U, Y = p => (185 - p) / U, AL = (x, y) => .726 * (x - X(430)) - .688 * (y - Y(230)), PE = (x, y) => .688 * (x - X(430)) + .726 * (y - Y(230));
const track = T => { const A = T.map(t => [t[0] / U, t[1] / U, t[2] / U, t[3], t[4]]); return a => { let i = 0; while (i < A.length - 2 && a > A[i + 1][0]) i++; const p = A[i], q = A[i + 1], t = clamp((a - p[0]) / (q[0] - p[0])); return [mix(p[1], q[1], t), mix(p[2], q[2], t), mix(p[3], q[3], t), mix(p[4], q[4], t)]; }; };
/** Blade that follows the beak: stations of [along, across, half height, depth, half thickness]. */
const blade = T => { const k = track(T), a0 = T[0][0] / U, a1 = T[T.length - 1][0] / U; return (a, p, z) => { const [c, h, zc, w] = k(a), u = (p - c) / h, v = (z - zc) / w, k0 = Math.hypot(u, v), k1 = Math.hypot(u / h, v / w), d = k1 < 1e-5 ? -Math.min(h, w) : k0 * (k0 - 1) / k1, o = Math.max(0, a - a1, a0 - a); return o > 0 ? Math.hypot(Math.max(d, 0), o) + Math.min(d, 0) * .3 : d; }; };
const NEAR = [[-60, -5, 78, .12, .26], [110, 5, 70, .22, .25], [218, 18, 60, .27, .22], [382, 36, 46, .36, .17], [513, 24, 27, .44, .12], [628, 4, 10, .50, .07]], FAR = [[-20, 120, 26, -.42, .17], [114, 150, 29, -.36, .19], [343, 126, 23, -.08, .15], [560, 73, 15, .20, .10], [676, 30, 9, .33, .06]], nearT = track(NEAR), farT = track(FAR);
const skull = once(() => {
  const near = blade(NEAR), far = blade(FAR), pal = blade([[60, -70, 34, -.12, .16], [130, -82, 42, -.06, .14], [330, -60, 42, .10, .11], [443, -45, 32, .22, .09], [557, -28, 21, .32, .07], [648, -10, 8, .42, .05]]), floor = blade([[-10, 90, 60, -.38, .20], [180, 95, 50, -.30, .16], [360, 90, 40, -.08, .12], [560, 50, 30, .14, .08], [630, 22, 10, .28, .05]]);
  const B = (x, y, z, a, b, c, r) => sBall(x, y, z, X(a), Y(b), c, r / U), L = (x, y, z, a, b, c, d, e, h, r, q) => sCap(x, y, z, X(a), Y(b), c, X(d), Y(e), h, r / U, q / U), E = (x, y, z, a, b, c, p, q, r) => sEll(x, y, z, X(a), Y(b), c, p / U, q / U, r / U);
  const f = (x, y, z) => {
    const a = AL(x, y), p = PE(x, y); let d = near(a, p, z); d = Math.min(d, sm(pal(a, p, z), floor(a, p, z), .1)); d = sm(d, far(a, p, z), .05);
    let h = E(x, y, z, 372, 172, -.30, 118, 104, 92); h = sm(h, L(x, y, z, 385, 72, -.10, 432, 66, -.30, 26, 30), .22); h = sm(h, L(x, y, z, 432, 66, -.30, 520, 112, -.44, 28, 24), .14); h = sm(h, L(x, y, z, 520, 116, -.44, 598, 150, -.40, 24, 34), .12); h = sm(h, B(x, y, z, 612, 176, -.34, 27), .1); // crown and the far brow
    h = sm(h, L(x, y, z, 455, 200, .16, 520, 330, .24, 62, 40), .2); // cheek, running into the beak
    h = sm(h, L(x, y, z, 255, 250, .02, 188, 222, -.02, 46, 30), .2); h = sm(h, L(x, y, z, 240, 285, .06, 184, 338, .02, 40, 26), .16); h = sm(h, B(x, y, z, 182, 262, -.05, 26), .12); h = sm(h, B(x, y, z, 214, 352, .02, 20), .08); // back of the head
    h = sm(h, L(x, y, z, 352, 330, .18, 350, 366, .20, 40, 27), .14); h = sm(h, L(x, y, z, 380, 352, .18, 440, 330, .22, 22, 34), .12); // pillar behind the mouth
    d = sm(d, h, .12);
    const ring = (cx, cy, cz, rx, ry, r) => { const u = (x - X(cx)) / (rx / U), v = (y - Y(cy)) / (ry / U); return Math.hypot((Math.hypot(u, v) - 1) * Math.min(rx, ry) / U, z - cz) - r / U; };
    d = sm(d, ring(345, 184, .26, 109, 97, 13), .13); d = sm(d, ring(347, 287, .30, 56, 43, 12), .1); // rims
    d = sx(d, -E(x, y, z, 344, 185, .40, 102, 91, 122), .05); d = sm(d, B(x, y, z, 347, 290, -.30, 62), .05); d = sx(d, -E(x, y, z, 347, 287, .42, 45, 33, 74), .04); // sockets
    d = sx(d, -E(x, y, z, 276, 346, .20, 36, 24, 60), .06); d = sx(d, -E(x, y, z, 385, 178, -.86, 84, 76, 62), .05); d = sx(d, -E(x, y, z, 392, 268, -.72, 34, 26, 46), .04); d = sx(d, -L(x, y, z, 455, 120, -.10, 600, 235, -.06, 9, 13), .08);
    for (const [q, r, c, e] of [[570, 296, .56, 4.5], [606, 330, .57, 3.5], [668, 372, .57, 4], [520, 268, .50, 3]]) d = sx(d, -B(x, y, z, q, r, c, e * 1.6), .015);
    const jaw = (sh, zz) => { const u = x - sh; let j = L(u, y, z, 250, 412, .30 + zz, 330, 412, .32 + zz, 30, 40); j = sm(j, L(u, y, z, 330, 414, .32 + zz, 450, 468, .36 + zz, 41, 44), .08); j = sm(j, L(u, y, z, 450, 468, .36 + zz, 640, 592, .44 + zz, 43, 31), .06); j = sm(j, L(u, y, z, 640, 592, .44 + zz, 868, 716, .50 + zz, 31, 17), .06); j = sm(j, B(u, y, z, 884, 722, .52 + zz, 20), .06); j = sm(j, L(u, y, z, 372, 398, .32 + zz, 396, 388, .33 + zz, 20, 13), .08); j = sm(j, B(u, y, z, 262, 440, .30 + zz, 24), .08); j = Math.max(j, Math.abs(z - .38 - zz) - .16); return sx(j, -B(u, y, z, 888, 720, .66 + zz, 9), .03); };
    return Math.min(d, jaw(0, 0), jaw(.30, -.95) + .02);
  };
  return iso(f, [-1.25, -3.25, -1.0], [3.6, 1.05, .85], .058, (x, y, z) => {
    const a = AL(x, y), p = PE(x, y), n = nearT(a), F = farT(a), e = Math.hypot(x / .585, y / .52), h = Math.hypot((x - X(347)) / .26, (y - Y(287)) / .19), cv = (q, lo, hi) => clamp((q - lo) / (hi - lo)); let c = 0;
    if (e < 1.02 && z < .30) c = Math.max(c, .30 + .42 * cv(.30 - z, 0, .5) * clamp(.75 - x * .5 + y * .45) + .25 * cv(-y - .22, 0, .25) * cv(.30 - Math.abs(x + .1), 0, .3)); if (z < -.5 && Math.hypot((x - X(385)) / .47, (y - Y(178)) / .43) < 1) c = Math.max(c, .55); if (z < -.42 && Math.hypot((x - X(392)) / .20, (y - Y(268)) / .15) < 1) c = 1; if (h < 1.0 && z < .52 || h < 1.12 && z < .38) c = Math.max(c, 1.0);
    if (a > -.4 && p > n[0] + n[1] * .72 && p < F[0] - F[1] * .55 && z < n[2] + .02) c = Math.max(c, (a > 2.05 ? .98 - .4 * cv(p - n[0] - n[1], .06, .26) : .50) * cv(n[2] + .04 - z, 0, .12)); if (p < n[0] - n[1] * .80 && z < n[2] - .02 && a > .1 && y > Y(700)) c = Math.max(c, .78);
    if (Math.hypot(x - X(276), y - Y(346)) < .2 && z < .2) c = 1; return c;
  });
});
/** Neck vertebra: waisted drum, winged processes behind (-X) and stubs in front. */
const vertebra = once(() => iso((x, y, z) => {
  const Z = Math.abs(z), q = Math.abs(y) / .27, r = .455 + .085 * q ** 3; let d = sx(Math.hypot(x, z) - r, Math.abs(y) - .27, .06);
  let w = sCap(x, y, Z, -.30, .02, .24, -.62, .04, .34, .14, .10); w = sm(w, sCap(x, y, Z, -.62, .04, .34, -1.10, -.03, .43, .10, .13), .06); w = sm(w, sEll(x, y, Z, -1.17, -.04, .44, .15, .175, .15), .07); w = sm(w, sBall(x, y, Z, -.55, .25, .30, .12), .1); w = sm(w, sBall(x, y, Z, -.55, -.24, .30, .11), .1);
  let v = sCap(x, y, z, .30, .02, -.14, .66, .0, -.24, .13, .10); v = sm(v, sEll(x, y, z, .84, -.02, -.28, .13, .17, .13), .10); v = sm(v, sBall(x, y, z, .55, .22, -.20, .11), .1); v = sm(v, sBall(x, y, z, .54, -.20, -.18, .10), .1); d = sm(d, w, .09); return sm(d, v, .09);
}, [-1.55, -.42, -.9], [1.0, .45, .9], .060));
/** Root of the neck: a fused block with splayed toes. */
const root = once(() => iso((x, y, z) => { let d = sx(Math.hypot(x, z) - (.44 + .10 * clamp((y - .62) / .4) ** 2 + .10 * clamp(1 - y / .5) ** 2), Math.abs(y - .5) - .52, .06); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .26, s = Math.sin(a), c = Math.cos(a), L = 1.02 + .14 * (i % 2); d = sm(d, sCap(x, y, z, c * .30, .56, s * .30, c * .62, .20, s * .62, .19, .13), .14); d = sm(d, sCap(x, y, z, c * .62, .20, s * .62, c * L, .11, s * L, .13, .10), .1); d = sm(d, sEll(x, y, z, c * (L + .07) - s * .09, .11, s * (L + .07) + c * .09, .16, .15, .16), .07); d = sm(d, sBall(x, y, z, c * (L + .03) + s * .13, .10, s * (L + .03) - c * .13, .125), .06); } return d; }, [-1.5, -.12, -1.5], [1.5, 1.12, 1.5], .07));
/** Thigh bone, two units tall. */
const femur = once(() => iso((x, y, z) => { let d = sCap(x, y, z, .02, .30, 0, .0, 1.62, 0, .165, .145); d = sm(d, sEll(x, y, z, 0, 1.70, 0, .27, .26, .19), .2); d = sm(d, sBall(x, y, z, .20, 1.86, .02, .15), .1); d = sm(d, sBall(x, y, z, -.18, 1.80, .03, .15), .1); d = sx(d, -sBall(x, y, z, .02, 2.04, .04, .13), .08); d = sm(d, sEll(x, y, z, 0, .30, 0, .30, .34, .20), .22); d = sm(d, sBall(x, y, z, .25, .11, .04, .20), .09); d = sm(d, sBall(x, y, z, -.22, .10, .04, .19), .09); return sx(d, -sCap(x, y, z, .01, .02, .26, 0, .62, .25, .11, .03), .09); }, [-.56, -.18, -.38], [.6, 2.15, .38], .058));
/** Small spool with a spur, for tails, ridges and posts. */
const spool = once(() => iso((x, y, z) => { const q = Math.abs(y) / .5; let d = sx(Math.hypot(x, z) - (.36 + .10 * q * q), Math.abs(y) - .44, .08); d = sm(d, sCap(x, y, z, -.3, .1, 0, -.78, .36, 0, .15, .07), .12); for (const s of [-1, 1]) d = sm(d, sCap(x, y, z, .05, .05, s * .3, .12, .2, s * .66, .12, .07), .1); return sm(d, sBall(x, y, z, .42, .28, 0, .12), .1); }, [-1, -.6, -.85], [.7, .65, .85], .110));

const spline = (P, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = i / n * (P.length - 1), k = Math.min(P.length - 2, Math.floor(t)), f = t - k, a = P[Math.max(0, k - 1)], b = P[k], c = P[k + 1], d = P[Math.min(P.length - 1, k + 2)]; o.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * f + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * f * f + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * f * f * f))); } return o; };
/** Curved rib, thick in the middle and pointed at the tip. */
const rib = (g, P, r) => { g.mat = M.K; g.tube(P, t => r * (.72 + .5 * Math.sin(Math.min(1, t * 1.6) * PI * .5)) * (1 - .78 * Math.max(0, (t - .45) / .55) ** 1.6), { seg: 7, sub: 5, flat: 1 }); };
/** Bundle of sinews from one knot to a spread of pegs. */
function fan(g, a, b, spread, n, R, o = {}) {
  const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, N = Math.round(n * 1.6), r = (o.r ?? .03) * .80;
  for (let i = 0; i < N; i++) { const u = (i + .5) / N * 2 - 1 + R.range(-.16, .16), x = i % 4 === 3 ? -.45 : 1, w = R.range(-.12, .12), e = [b[0] + nx * u * spread + dx / l * w, b[1], b[2] + nz * u * spread + dz / l * w], k = u * x * .32 * spread, m = [mix(a[0], e[0], .52) + nx * (k - u * spread * .5) * .5, mix(a[1], e[1], .52) - (o.sag ?? .05) * R.range(.4, 2), mix(a[2], e[2], .52) + nz * (k - u * spread * .5) * .5]; g.set(M.B, .25 + .75 * R()); g.tube([[a[0] + nx * u * x * .06, a[1] + R.range(-.04, .04), a[2] + nz * u * x * .06], m, e], t => r * R.range(.92, 1.08) * mix(.66, 1.12, t), { seg: 5, sub: 3 });
    if (i % 2) g.tube([[mix(m[0], e[0], .55), mix(m[1], e[1], .55), mix(m[2], e[2], .55)], [e[0] + nx * R.range(-.16, .16), e[1], e[2] + nz * R.range(-.16, .16)]], q => r * mix(.75, .45, q), { seg: 4, sub: 1 }); }
}
/** Turns of cord around a post with half sizes a, b. */
function lash(g, a, b, y, n, R) { for (let i = 0; i < n; i++) { const tl = R.range(-.05, .05), ph = R() * 6, yy = y + (i - n / 2) * .05; g.set(M.B, R()); g.tube(Array.from({ length: 12 }, (_, k) => { const t = k / 12 * TAU, c = Math.cos(t), s = Math.sin(t), q = .75; return [Math.sign(c) * Math.abs(c) ** q * a, yy + tl * Math.sin(t + ph), Math.sign(s) * Math.abs(s) ** q * b]; }), .026, { seg: 5, sub: 2, closed: true }); } }
/** Post turned from a long bone: flared at both ends. */
function post(g, h, r, o = {}) { const k = o.k ?? 1.5; g.set(M.A, o.tint ?? .5, .12); g.lathe([[r * k * 1.05, -.05], [r * k * 1.08, h * .03], [r * (k * .5 + .5), h * .12], [r, h * .34], [r * .94, h * .62], [r * (k * .45 + .5), h * .86], [r * k * .98, h * .95], [r * k * .9, h], [r * .5, h + r * .12], [.01, h + r * .1]], { seg: 14, vy: true, crease: 70, wob: (t, y) => (o.sq ? 1 / (Math.abs(Math.cos(t)) ** 5 + Math.abs(Math.sin(t)) ** 5) ** .2 * .96 : 1) + .06 * Math.sin(t * 2 + 1) * (.4 + Math.abs(y / h - .5) * 1.6) + .05 * Math.sin(t * 3) }); }

/** The whole beast above a neck of height H. s scales it, dir turns the beak: 1 to the right, -1 to the left. */
function beast(g, c, H, s, R, dir = 1) {
  g.with({ p: [0, H, 0], s: [s * dir, s, s] }, q => {
    q.set(M.A, .55); q.with({ p: [0, .99, .1], r: [-.6196, 0, 0] }, w => put(w, skull()));
    // spine that carries on behind the head and curls over it
    const T = spline([[-.25, -.8, -.25], [-.72, -.35, -.40], [-.90, .35, -.45], [-.84, .92, -.45], [-.70, 1.50, -.45], [-.57, 2.02, -.45], [-.42, 2.52, -.45], [-.16, 3.05, -.45], [.24, 3.48, -.45], [.70, 3.74, -.45], [1.04, 3.82, -.45]], 72), at = []; const len = T.reduce((a, p, i) => i ? a + Math.hypot(p[0] - T[i - 1][0], p[1] - T[i - 1][1]) : 0, 0); let acc = 0, next = 0;
    for (let i = 1; i < T.length; i++) { const l = Math.hypot(T[i][0] - T[i - 1][0], T[i][1] - T[i - 1][1]); while (acc + l >= next && at.length < 40) { const f = (next - acc) / l, t = next / len, w = mix(.86, .30, Math.min(1, t * 1.05)); at.push({ x: mix(T[i - 1][0], T[i][0], f), y: mix(T[i - 1][1], T[i][1], f), z: mix(T[i - 1][2], T[i][2], f), a: Math.atan2(T[i][1] - T[i - 1][1], T[i][0] - T[i - 1][0]), t, w }); next += .56 * w + .04; } acc += l; }
    for (const v of at) { q.set(M.A, .5 + .3 * R()); q.with({ p: [v.x, v.y, v.z], r: [0, 0, v.a - PI / 2], s: [v.w * .92, v.w * .60, v.w * .92] }, z => put(z, spool(), { aux: .55 })); } q.set(M.C, .3); q.tube(T.filter((_, i) => i % 6 === 0), t => mix(.26, .08, t), { seg: 7, sub: 1 });
    q.set(M.K, .7); q.tube([[.96, 3.80, -.45], [1.38, 3.74, -.45], [1.76, 3.50, -.45], [2.06, 3.16, -.45]], t => .118 * (1 - t * .86), { seg: 9, sub: 6 });
    // long spines on the outside of the curl, and the ribs that hang below them. [root, two bends, tip] on the page
    const W = (px, py, z) => [(px - 207) / 95.5, ((382 - py) / 95.5 + .58 * z) / .814, z], up = dir > 0 ? [[158, 192, 128, 176, 122, 140, 138, 108], [150, 222, 108, 214, 98, 172, 112, 134], [142, 250, 92, 246, 80, 208, 92, 170], [136, 276, 78, 276, 64, 238, 75, 204], [132, 296, 70, 306, 52, 268, 60, 234]] : [[176, 150, 140, 140, 124, 90, 146, 44], [170, 180, 112, 170, 92, 110, 108, 58], [162, 212, 92, 206, 62, 150, 72, 92], [154, 240, 74, 240, 36, 190, 42, 136], [146, 268, 64, 280, 18, 236, 20, 184], [138, 296, 60, 318, 8, 286, 2, 232]], down = dir > 0 ? [[118, 300, 52, 322, 36, 420, 102, 532], [122, 318, 66, 340, 52, 426, 100, 500], [126, 338, 82, 356, 76, 420, 126, 476]] : [[116, 300, 26, 300, 6, 400, 62, 520], [120, 318, 44, 322, 26, 420, 84, 548], [124, 338, 66, 346, 50, 430, 104, 566], [128, 360, 90, 372, 82, 440, 124, 556]];
    for (const [L, r0] of [[up, .066], [down, .072]]) L.forEach((e, i) => { q.set(M.K, .45 + .4 * R()); const z = -.42 + .05 * i; rib(q, [W(e[0], e[1], z), W(e[2], e[3], z + .03), W(e[4], e[5], z + .06), W(e[6], e[7], z + .04)], r0 * (1 - .05 * i)); });
    if (dir > 0) for (const [a, b, d, e] of [[128, 306, 86, 372], [126, 326, 100, 392]]) { q.set(M.K, .4); rib(q, [W(a, b, -.8), W(d - 8, (b + e) / 2 - 8, -.85), W(d, e, -.85), W(d + 22, e + 70, -.8)], .055); }
    for (const [x, y, e] of [[210, 70, .16], [240, 52, .15], [268, 42, .13], [186, 92, .18]]) { q.set(M.K, .6); const p = W(x + 12, y + 14, -.45); q.tube([p, [p[0] - .04, p[1] + e * .6, p[2]], [p[0] - .02, p[1] + e * 1.3, p[2] + .02]], t => .045 * (1 - .7 * t), { seg: 5, sub: 2 }); }
    // sinews inside the mouth
    for (const [a, b, d, e] of [[430, 372, 470, 500], [450, 372, 480, 510], [420, 380, 440, 470], [470, 380, 476, 470]]) { q.set(M.B, .2 + .4 * R()); q.with({ p: [0, .99, .1], r: [-.6196, 0, 0] }, w => w.tube([[X(a), Y(b), .0], [X((a + d) / 2 - 6), Y((b + e) / 2), .02], [X(d), Y(e), .1]], .028, { seg: 5, sub: 2 })); }
  });
}
const YAW = () => -PI / 4;

export default defineStyle({
  id: 'bone', n: 38, name: 'Whale bone', blurb: 'A ruin guarded by two great skeletons, in ink and wash over a black sea.', accent: '#e0483a', chrome: { bg: '#d9d0c2', ink: '#2e2925', hi: '#8a4a3c' },
  horizon: 15.8,
  sun: { az: -133, el: 37, color: '#fff3e0', int: 1, soft: .0009 }, amb: { sky: '#ffffff', gnd: '#ffffff', k: 1 }, exposure: 1, tone: 'none',
  post: { ao: { r: .7, k: 1.1, tint: '#2a211c' }, mirror: false, bloom: 0 },
  land: { rough: .12, dome: .1 },
  metrics: { towerH: 6.3, roofH: 4.4, parapet: .3, gate: { w: 1.34, h: 2.35, shape: 'round' }, win: { w: .3, h: .46, shape: 'round' }, slit: { w: .22, h: .4, shape: 'round' }, bridgeW: 1.95 },
  kit: {
    towerVariant: i => i % 2, prof: () => .42,
    // ---- towers: a neck of vertebrae on a splayed root, held up by thigh bones and sinew
    towerBody(g, c) {
      const { R: r0, H } = c, s = r0 / 1.35, R = rng(c.seed * 7 + 1), y0 = 1.04 * s, n = Math.max(2, Math.round((H - y0) / (.645 * s))), p = (H - y0) / n, yaw = YAW(c.idx);
      g.with({ r: [0, yaw, 0], s: [c.idx % 2 ? -1 : 1, 1, 1] }, q => {
        q.set(M.A, .5); q.with({ s }, z => put(z, root())); q.set(M.C, .4); q.lathe([[.3 * s, y0 - .10 * s], [.53 * s, y0 - .09 * s], [.53 * s, y0 + .03 * s], [.3 * s, y0 + .04 * s]], { seg: 20 }); q.set(M.C, .5); q.lathe([[.34 * s, y0 - .1], [.34 * s, H]], { seg: 14 });
        for (let i = 0; i < n; i++) { const y = y0 + (i + .5) * p + .04, w = s * mix(.99, .86, i / n); q.set(M.A, .35 + .4 * R()); q.with({ p: [0, y, 0], r: [0, R.range(-.06, .06), R.range(-.015, .015)], s: [w, p / .67, w] }, z => put(z, vertebra(), { aux: .45 })); q.set(M.C, .7); q.lathe(K.fillet([[.4 * s, y + p * .40], [.495 * w, y + p * .41], [.495 * w, y + p * .55], [.4 * s, y + p * .56]], .02, 1), { seg: 18 }); }
        // thigh bones leaning in, feet on the turf
        for (const [x0, z0, x1, z1, h, tw] of [[-1.02, 1.02, -.60, .56, 1.02, .25], [1.44, .55, .86, .30, 1.04, 0], [1.05, -1.25, .60, -.72, .98, .3], [-1.0, -1.25, -.62, -.75, .96, -.3]]) { const L = 1.92 * h; q.with({ p: [x0 * s, .02, z0 * s], r: [Math.asin(clamp((z1 - z0) / L, -1, 1)), tw, -Math.asin(clamp((x1 - x0) / L, -1, 1))], s: s * h }, z => { z.set(M.A, .45 + .35 * R()); put(z, femur()); }); }
        // sinews from the wings down to pegs
        const y3 = y0 + p * Math.min(n - 1, 2) + p * .5; for (const z of [-1, 1]) { fan(q, [-1.20 * s, y3 + p * (z < 0 ? 1 : 0), z * .46 * s], [-2.20 * s, .02, z * (z < 0 ? 1.15 : .55) * s], .52 * s, 5, R, { r: .045 }); fan(q, [-1.12 * s, 1.62 * s, z * .42 * s], [-1.62 * s, .02, z * (z < 0 ? 1.0 : 1.25) * s], .34 * s, 5, R, { r: .045 }); q.with({ p: [-1.18 * s, y3 + p * (z < 0 ? 1 : 0), z * .45 * s], r: [0, 0, PI / 2] }, w => lash(w, .17 * s, .17 * s, .04, 4, R)); } fan(q, [.80 * s, y3 + p, -.40 * s], [1.95 * s, .02, -1.0 * s], .55 * s, 5, R, { r: .045 }); fan(q, [.52 * s, 1.35 * s, .34 * s], [.98 * s, .02, .78 * s], .24 * s, 4, R, { r: .045 });
        for (let i = 1; i < n - 1; i++) { const y = y0 + (i + .5) * p; for (const [x, z, k] of [[-1.20, .46, .10], [-1.20, -.46, .10], [.84, -.30, .10], [-.60, .46, .16]]) { if (R() < .25) continue; for (let j = 0; j < 2; j++) { const d = R.range(-.07, .07); q.set(M.B, .2 + .8 * R()); q.tube([[(x + d) * s, y + .06 * s, (z + d) * s], [(x + Math.sign(x) * k * R.range(-.6, 1)) * s, y + p * .5, (z + d * 1.5) * s], [(x - d) * s, y + p - .06 * s, (z - d) * s]], .027 * s, { seg: 5, sub: 2 }); } } }
        // cord wound loosely round the column
        for (const [f, a0, a1, dy] of [[.34, -1.0, 2.6, .34], [.36, -.6, 2.9, -.10], [.40, .2, 3.6, -.42], [.62, -2.2, 1.2, .30]]) for (let j = 0; j < 2; j++) { q.set(M.B, .3 + .7 * R()); const o = R.range(-.05, .05); q.tube(K.sample(t => { const a = mix(a0, a1, t) + o, r = (.565 + .05 * Math.sin(t * 9 + j)) * s; return [Math.cos(a) * r, H * f + dy * (t - .5) + j * .075 - .10 * Math.sin(t * PI), Math.sin(a) * r]; }, 9), .024 * s, { seg: 5, sub: 2 }); }
        // knuckles and splinters in the grass
        for (let i = 0; i < 5; i++) { const a = R.range(.4, 2.4), d = R.range(1.15, 1.5) * s; q.set(M.A, .4 + .4 * R()); q.with({ p: [Math.cos(a) * d, .08, Math.sin(a) * d], r: [PI / 2, R() * 6, 0], s: .16 + .14 * R() }, z => put(z, spool())); }
      });
      for (const o of c.ops) { const z = c.plan.size(o), a = o.s * TAU; g.with({ p: polar(a, .43 * s, o.v), r: [0, a, 0] }, q => { q.set(M.A, .3, .30); const w = z.w * .5, h = z.h * .5; q.tube(Array.from({ length: 12 }, (_, i) => [Math.cos(i / 12 * TAU) * (w + .02), h + Math.sin(i / 12 * TAU) * (h + .01), .055]), .042, { seg: 6, sub: 2, closed: true }); q.set(M.C, .1, 1); q.with({ p: [0, h, .035] }, e => e.ball(1, { s: [w, h, .035], seg: 12 })); }); }
    },
    towerTop(g, c) { const s = c.R / 1.35, R = rng(5 + c.idx % 2); g.with({ r: [0, YAW(c.idx), 0] }, q => { let y = c.H; if (c.idx % 2) { q.with({ s: [-1, 1, 1] }, m => { m.set(M.C, .5); m.lathe([[.34 * s, y - .1], [.34 * s, y + .9 * s]], { seg: 14 }); m.set(M.A, .6); m.with({ p: [0, y + .40 * s, 0], s: s * .86 }, z => put(z, vertebra(), { aux: .45 })); }); y += .80 * s; } beast(q, c, y, s * mix(1, c.kk || 1, .5), R, c.idx % 2 ? -1 : 1); }); },
    /** Turrets and spires carry a short neck and a small head. */
    roundWall: room({ wallMat: M.WALL }),
    spireRoof(g, c, y, r, kk) { const s = r * .62, R = rng(9); g.with({ r: [0, YAW(c.idx || 0), 0] }, q => { for (let i = 0; i < 2; i++) { q.set(M.A, .5); q.with({ p: [0, y + (.3 + i * .66) * s, 0], s }, z => put(z, spool())); } beast(q, c, y + 1.3 * s, s * .62, R, c.idx % 2 ? -1 : 1); }); },
    turret(g, c, x, z, y, r = .56) { g.with({ p: [x, 0, z] }, q => { const R = rng(3); q.set(M.WALL, .5); q.lathe(K.fillet([[.03, y - 1.3], [r * .6, y - .9], [r * .95, y - .4], [r * .9, y + .45], [.02, y + .45]], .05, 2), { seg: 20, vy: true, crease: 50 }); q.with({ p: [0, y - .1, 0] }, w => lash(w, r * .96, r * .96, 0, 4, R)); c.k.spireRoof(q, c, y + .45, r, .4); }); },
    // ---- wall: plaster torn along the top and hanging in tatters at the foot
    battlement(g, c, a, b, s) {
      const { h, t } = c, L = b - a, z = s * (t / 2 - .11), sd = (c.seed || 1) * 3.7 + (s > 0 ? 0 : 50) + a, top = u => { const x = u + sd, n = K.noise2(x * 1.35, 3.1), m = K.noise2(x * 4.6, 9.3), st = K.noise2(Math.floor(x / .52) * 7.7, 1.7); let y = h + .04 + (n - .5) * .46 + (m - .5) * .26; if (s < 0 || c.kind) y += st > .55 ? .24 : -.08; if (K.noise2(x * 1.1 + 31, 5) > .62) y -= .42 * clamp((K.noise2(x * 1.1 + 31, 5) - .60) * 14); return y; };
      g.set(M.WALL, .5); g.with({ p: [0, 0, z] }, q => carve(q, { aux: () => 0, u0: a - .02, u1: b + .02, v0: h - .95, v1: h + .5, w0: -.13, w1: .13, step: .10, vstep: .11, fine: .09, round: .035, extra: (u, v, w, d) => Math.max(d, (v - top(u) - .05 * Math.sin(w * 20 + u * 9)) * .8, (h - .72 + .22 * K.noise2(u * 2.3 + sd, 7) - v) * .8), map: (u, v, w) => [u, v, w + .025 * s], loc: (u, v, w) => [u, v, 2] }));
    },
    wallCarve: null, winTrim: null,
    winFill(g, c) { const z = c.m.win; g.set(M.C, .1, 1); K.pane(g, { shape: z.shape, w: z.w * 1.3, h: z.h * 1.1, z: 0 }); },
    wall(g, c) { const e0 = Math.max(0, c.r0 * .16), e1 = Math.max(0, c.r1 * .16); DEFAULT.wall(g, { ...c, x0: c.x0 - e0, x1: c.x1 + e1 }); },
    wallDeco(g, c) {
      const { h, t, m } = c, R = c.rng, hit = u => c.ops.some(o => Math.abs(o.u - u) < (o.kind === 'gate' ? m.gateW / 2 + .5 : .45));
      for (const [a, b] of c.runs) { const n = Math.max(1, Math.round((b - a) / .62)); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { g.set(M.PATH, .55 + .45 * R()); K.slab(g, (b - a) / n - .025, .07, t / 2 - .17, [a + (i + .5 + (j ? .3 : 0) * .4) * (b - a) / n, h - .27, (j - .5) * (t / 2 - .12)], { r: .02, seed: i }); } }
      for (const s of [1, -1]) g.with({ r: [0, s < 0 ? PI : 0, 0] }, q => { const X = u => s < 0 ? -u : u; for (const [a, b] of c.runs) { if (b - a < 1.4) continue;
        // bundles of ribs lashed against the plaster
        for (const f of [.24, .78]) { const u = mix(a, b, f) + R.range(-.1, .1); if (hit(u)) continue; const y = R.range(.95, 1.25), z = t / 2 + .05; fan(q, [X(u), y, z], [X(u + R.range(-.05, .3)), -.06, z + .55], .40, 5, R, { r: .06, sag: -.03 }); q.with({ p: [X(u), y - .06, z + .02] }, w => lash(w, .1, .08, 0, 3, R)); }
        // cords from the torn edge to a knot and out to the foot
        for (const f of [.56]) { const u = mix(a, b, f), z = t / 2 + .06; if (hit(u)) continue; const kn = [X(u), h * .50, z + .10]; for (const [d, k] of [[-.13, 0], [-.07, 1], [.09, 0], [.16, 1], [.02, 0]]) { q.set(M.B, .5 + .5 * R()); q.tube([[X(u + d * 1.5), h + .05, z - .22], [X(u + d * 1.35), h - .12, z], [X(u + d * (.9 - k * .3)), h * .74, z], kn], .026, { seg: 5, sub: 3 }); } fan(q, kn, [X(u + .22), -.04, z + .58], .50, 6, R, { r: .055, sag: -.04 }); q.with({ p: kn }, w => lash(w, .12, .09, 0, 5, R)); const e = b > c.x1 - .1 ? 1 : a < c.x0 + .1 ? -1 : 0; if (e) for (let i = 0; i < 4; i++) { q.set(M.B, R()); q.tube([kn, [X(mix(u, e > 0 ? b : a, .5)), h * .53 + i * .03, z + .04], [X((e > 0 ? b : a) + e * .5), h * .58 + i * .09, t * .1]], .022, { seg: 4, sub: 3 }); } }
      } });
      for (const [e, x, r] of [[-1, c.x0, c.r0], [1, c.x1, c.r1]]) if (r > .5) for (const [y0, y1] of [[.92, 1.12], [.80, 1.02], [.62, .86], [.50, .50], [.42, .60], [.30, .34], [.55, .30]]) for (let i = 0; i < 2; i++) { g.set(M.B, R()); const z0 = R.range(-.2, .5) * t; g.tube([[x - e * R.range(.05, .4), h * y0 + i * .06, t / 2 + .04], [x + e * r * .35, h * (y0 + y1) / 2 - .05, z0 * .7 + .2], [x + e * r * .78, h * y1 + i * .1, z0 * .4]], .026, { seg: 5, sub: 3 }); }
      for (const [e, x, r] of [[-1, c.x0, c.r0], [1, c.x1, c.r1]]) if (r > .5 && c.x1 - c.x0 > 1.6) { const ax = x + e * (r - .62); for (const [y, z, u, v, sp, n] of [[h * 1.34, t * .22, .75, t / 2 - .06, .42, 5], [h * 1.20, t * .30, .30, t / 2 + .02, .30, 4], [h * 1.30, -t * .20, .55, -t / 2 + .1, .40, 4]]) for (let i = 0; i < n; i++) { const w = (i + .5) / n * 2 - 1; g.set(M.B, .3 + .7 * R()); const E = u + w * sp + R.range(-.06, .06), vv = v + R.range(-.10, .06) * Math.sign(v), P = [[ax, y + R.range(-.04, .04), z + w * .03], [mix(ax, x - e * E, .5), mix(y, h + .08, .5) - R.range(.0, .10), mix(z, vv, .55)], [x - e * E, h + .05, vv]]; if (i % 3 === 1) P.push([x - e * (E + .05), h - R.range(.35, .7), v + Math.sign(v) * .10]); g.tube(P, t => .030 * mix(.62, 1.05, t), { seg: 5, sub: 3 }); } }
      // cord thrown over the walkway
      for (const [a, b] of c.runs) { const u = b - .9; if (b - a > 1.5) for (let i = 0; i < 4; i++) { g.set(M.B, R()); g.tube([[u - .5 + i * .06, h + .12, -t / 2 + .05], [u + .1 + i * .05, h + .02, 0], [u + .5 + i * .07, h + .06, t / 2 - .02], [u + .62 + i * .09, h - .5, t / 2 + .06]], .024, { seg: 5, sub: 3 }); } }
    },
    pilasters: false, niche: null, gateMerlons: 0,
    gatehouse(g, c, o) {
      const { m, k } = c, w = m.gateW, T = m.gateT, H = m.gateH, z = m.gate, fl = z.h + .42, R = rng(c.seed + 4); g.with({ p: [o.u, 0, 0] }, q => {
        q.set(M.WALL, .8); carve(q, { aux: (a, b, e, d) => 1 - Math.abs(2 * d - 1), u0: -w / 2, u1: w / 2, v0: -.5, v1: fl, w0: -T / 2, w1: T / 2, step: .5, vstep: .45, fine: .085, round: .05, openings: [{ u: 0, v: -.6, w: z.w, h: z.h + .6, shape: z.shape, round: .04 }], map: (a, b, e) => [a, b, e], loc: (a, b, e) => [a, b, e] });
        q.set(M.PATH, .5); K.slab(q, w - .4, .08, T - .4, [0, fl + .01, 0], { r: .01 });
        // four standing walls round a room open to the sky, with small arched lights at the back
        for (const [L, r, off, kind] of [[w, 0, T / 2 - .15, 0], [w, PI, T / 2 - .15, 1], [T, PI / 2, w / 2 - .15, 2], [T, -PI / 2, w / 2 - .15, 3]]) { const sd = r * 5 + 11 + c.seed, top = u => { const x = u + sd, st = K.noise2(Math.floor(x / .46) * 3.3, 4.7), e = Math.abs(u) / (L / 2), m0 = st > .45 ? .17 : -.13; return H - .20 + (K.noise2(x * 1.1, 2) - .5) * .22 + (K.noise2(x * 5, 6) - .5) * .07 + (e > .80 ? .20 : m0); };
          q.with({ r: [0, r, 0] }, b => b.with({ p: [0, 0, off] }, v => { v.set(M.WALL, .55); carve(v, { aux: () => 0, u0: -L / 2, u1: L / 2, v0: fl - .3, v1: H + .4, w0: -.13, w1: .13, step: .10, vstep: .10, fine: .07, round: .025, openings: kind === 1 ? [-.5, .3].map(u => ({ u, v: fl + .5, w: .24, h: .5, shape: 'round', round: .02 })) : kind === 0 ? [{ u: .05, v: fl + .55, w: .13, h: .26, shape: 'round', round: .02 }] : [], extra: (u, y, e, d) => Math.max(d, (y - top(u)) * .75), map: (u, y, e) => [u, y, e], loc: (u, y, e) => [u, y, 2] }); })); }
        // bone pillars at the corners, bound with cord
        for (const s of [1, -1]) { for (const x of [-1, 1]) { const h = H * (x * s > 0 ? .95 : .90), px = x * (w / 2 - .04), pz = s * (T / 2 + .06); q.with({ p: [px, 0, pz], r: [0, .3, 0] }, b => { post(b, h, .225, { k: 1.42, tint: .75, sq: 1 }); b.set(M.A, .7); K.slab(b, .56, .15, .5, [0, h + .02, 0], { r: .04, jit: .03, seed: x + s }); }); for (const [y, n] of [[h * .86, 6], [h * .5, 5], [h * .30, 6]]) q.with({ p: [px, y, pz] }, b => lash(b, .28, .28, 0, n, R)); for (const [y0, y1] of [[.84, .70], [.52, .66], [.50, .34], [.30, .44], [.30, .16]]) { q.set(M.B, R()); q.tube([[px + x * .2, h * y0, pz + s * .12], [px + x * .5, h * (y0 + y1) / 2, pz - s * .22], [px + x * .85, h * y1, pz - s * .30]], .024, { seg: 5, sub: 3 }); } fan(q, [px + x * .22, h * .5, pz + s * .02], [px + x * .62, .0, pz + s * .42], .22, 6, R, { r: .036 }); }
          const zf = s * (T / 2 + .14); for (const y of [H * .70, H * .60]) for (let i = 0; i < 3; i++) { q.set(M.B, R()); q.tube([[-w / 2 + .1, y + i * .05, zf + s * .12], [0, y - .16 + i * .04, zf], [w / 2 - .1, y + .1 + i * .05, zf + s * .12]], .024, { seg: 5, sub: 4 }); } for (let i = 0; i < 3; i++) for (const x of [-1, 1]) { q.set(M.B, R()); q.tube([[x * (w / 2 - .1), H * .70 + i * .05, zf + s * .12], [x * w * .28, H * .60 + i * .03, zf + s * .03], [x * z.w * .42 + i * .04, z.h * .93, zf + s * .02], [x * (w / 2 - .12), H * .48 - i * .05, zf + s * .13]], .023, { seg: 5, sub: 4 }); } }
        for (const s of [1, -1]) q.with({ p: [0, 0, s * T / 2], r: [0, s < 0 ? PI : 0, 0] }, b => k.gateTrim(b, c, s));
      });
    },
    gateTrim(g, c) { const z = c.m.gate; g.set(M.TRIM, .5, .1); K.arch(g, { ...z, tw: .19, td: .15, len: 9, n: 24, gap: 0, jit: 0, jz: 0, r: .03 }); for (const x of [-1, 1]) { g.set(M.TRIM, .4); K.slab(g, .34, .62, .34, [x * (z.w / 2 + .13), .24, .1], { r: .04, jit: .02 }); } },
    door(g, c) { const z = c.m.gate; DEFAULT.door(g, c); const R = rng(4); for (const x of [-1, 1]) g.with({ p: [x * (z.w / 2 + .3), 0, .16] }, q => { post(q, z.h * .92, .11, { k: 1.6 }); q.with({ p: [0, z.h * .5, 0] }, b => lash(b, .13, .13, 0, 4, R)); }); },
    // ---- bridge: bone poles, rib slats, thin arches
    arches: 3,
    spans(g, c) {
      const { L, w, y1, na } = c, R = rng(8), zs = [.35, ...c.piers, L - .1], sy = -2.15; for (let i = 0; i < na; i++) { const a = zs[i] + .12, b = zs[i + 1] - .12, m = (a + b) / 2, r = (b - a) / 2, hh = 1.45, A = t => [sy + Math.sin(t) * hh, m - Math.cos(t) * r];
        for (const s of [-1, 1]) { const x = s * (w / 2 - .02); g.set(M.A, .6, .1); g.tube(K.sample(t => { const [y, z] = A(PI * t); return [x, y, z]; }, 16), t => .075 + .02 * Math.abs(t - .5), { seg: 7, sub: 1 }); const n = 9; for (let k = 0; k <= n; k++) { const z = mix(a + .1, b - .1, k / n), u = (z - m) / r, y = sy + hh * Math.sqrt(Math.max(0, 1 - u * u)); if (-.3 - y > .14) { g.set(M.K, .3 + .5 * R(), .2); bar(g, [x, -.25, z + (u < 0 ? .16 : -.16)], [x, y, z], .036, 5); } } }
        g.set(M.WOOD, .3, .3); for (let k = 1; k < 5; k++) { const z = mix(a, b, k / 5); bar(g, [-w / 2, -.30, z], [w / 2, -.30, z], .05, 5); } }
      for (const z of c.piers) { for (const s of [-1, 1]) { g.with({ p: [s * (w / 2 + .02), y1 + .55, z] }, q => post(q, -y1 - .45, .155, { k: 1.55, tint: .5 })); g.set(M.TRIM, .5); K.slab(g, .52, .85, .56, [s * (w / 2 + .02), y1 + .55, z], { r: .05, jit: .02 }); } g.set(M.E, .5); K.slab(g, w - .3, -y1 - 1.15, .26, [0, (y1 - 1.15) / 2, z], { r: .04, loc: [z, 0, 0] }); }
      g.set(M.E, .5); K.slab(g, w * .9, 1.6, .5, [0, -.98, -.05], { r: .05 }); if (!c.docks) K.slab(g, w * .9, 1.0, .5, [0, -.7, L + .2], { r: .05 });
    },
    pier: null,
    deck(g, c) {
      const { L, w } = c, R = rng(12), z1 = Math.min(2.0, L * .3); g.set(M.PATH, .3); for (let j = 0, z = -1.75; z < z1 - .1; j++, z += .42) for (let i = 0; i < 4; i++) { g.set(M.PATH, R(), .8); K.slab(g, (w - .14) / 4 - .02, .12, .40, [((i + .5) / 4 - .5) * (w - .14), -.02, z + .21 + (i % 2) * .03], { r: .02, jit: .008, seed: i + j * 5 }); }
      g.set(M.E, .3); K.slab(g, w - .2, .12, z1 + 1.6, [0, -.12, (z1 - 1.7) / 2], { r: .02 });
      const z2 = L + .35, n = Math.round((z2 - z1) / .275); for (let i = 0; i < n; i++) { const t = i / (n - 1), z = mix(z1 + .1, z2, t), mid = Math.sin(clamp((t - .12) / .66) * PI), h = .05 + .03 * (1 - mid); g.set(M.WOOD, R(), 0); const sk = R.range(-.05, .05), sh = R.range(-.06, .06); if (mid > .35) g.tube([[-w / 2 + .04 + sh * .3, .0, z + sk], [-w * .25, .10 * mid, z - .06 * mid], [w * .2, .11 * mid, z - .06 * mid], [w / 2 - .04, .0, z - sk]], u => .056 + .014 * Math.sin(u * PI), { seg: 7, sub: 3 }); else g.with({ p: [sh, .02, z], r: [0, sk * .7, 0] }, q => q.box(w - .08 + R.range(0, .14), .07, .19, { r: .022, jit: .012, seed: i, div: [3, 0, 0], loc: [i * .7, 0, 0] })); }
      for (const x of [-.32, .32]) { g.set(M.E, .5); g.with({ p: [x * w, -.10, (z1 + z2) / 2] }, q => q.box(.09, .1, z2 - z1, { r: .02 })); }
    },
    rails(g, c) {
      const { L, w } = c, R = rng(21), zs = [.0, ...c.piers, L - .05]; for (const s of [-1, 1]) { const x = s * (w / 2 + .02), hr = s > 0 ? .50 : .22; const pole = (y, r, a, b) => { g.set(M.A, .55 + .2 * R(), .05); g.tube(K.sample(t => [x + .015 * Math.sin(t * 9 + s), y + .018 * Math.sin(t * 7 + y * 9), mix(a, b, t)], Math.round(L / 1.2)), r, { seg: 9, sub: 1 }); }; pole(hr, .085, -1.3, L + .1); pole(.0, .075, -1.3, L + .2); pole(-.2, .05, -.2, L);
        for (const z of zs) { g.with({ p: [x, -.18, z] }, q => post(q, hr + .42, .10, { k: 1.55, tint: .75 })); g.with({ p: [x, hr + .0, z] }, q => lash(q, .14, .14, -.06, 3, R)); }
        for (let i = 0; i < zs.length - 1; i++) { const a = zs[i] + .25, b = zs[i + 1] - .25, n = Math.max(3, Math.round((b - a) / .42)); for (let k = 0; k <= n; k++) { const z = mix(a, b, k / n); g.set(M.K, .3 + .5 * R(), .15); if (s > 0) bar(g, [x, .02, z - .10], [x, hr, z + (k % 3 === 2 ? -.12 : .10)], .032, 5); if (k % 2 === 1) { const yy = s > 0 ? hr : .11, rr = s > 0 ? .10 : .13; for (let j = 0; j < 3; j++) { g.set(M.B, R()); g.tube(Array.from({ length: 10 }, (_, e) => { const t = e / 10 * TAU; return [x + Math.cos(t) * .115, yy + Math.sin(t) * (s > 0 ? rr : .21), z + (j - 1) * .045 + .02 * Math.sin(t + j)]; }), .021, { seg: 4, sub: 1, closed: true }); } } } } }
    },
    landing(g, c) { const { L, w } = c, R = rng(c.seed + 5); for (let i = 0; i < 6; i++) { g.set(M.TRIM, .7 + .3 * R()); g.with({ p: [R.range(-.7, .75), .0, L + .72 + R.range(0, .75)], r: [0, R() * 3, 0] }, q => q.stone(R.range(.2, .34), .05, R.range(.16, .26), { planes: 7, seed: i, round: .1 })); } },
    // ---- buildings: plaster, bone corner posts, roofs shingled with shoulder blades, a spine along the ridge
    quoins: false, stringcourse: false, bargeMat: M.A, roofMat: M.ROOF, tileW: .36, tileH: .34, tileOpt: { shape: 'round', lift: .05, jit: .2, thick: .035 }, roofSag: .16,
    hallTrim(g, c) { const { W, D, H, lean } = c, R = rng(c.seed + 3); DEFAULT.hallTrim(g, { ...c, k: Object.assign(Object.create(c.k), { quoins: false, stringcourse: false }) }); for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { if (lean && b < 0) continue; g.with({ p: [a * (W / 2 + .02), -.05, b * (D / 2 + .02)] }, q => { post(q, H + .02, .13, { k: 1.5 }); for (const f of [.28, .78]) q.with({ p: [0, H * f, 0] }, z => lash(z, .16, .16, 0, 4, R)); }); } },
    ridge(g, c, o) { const n = Math.max(2, Math.round(o.L / (o.small ? .2 : .34))), s = o.L / n / .8; for (let i = 0; i < n; i++) { const x = (i + .5) / n * o.L - o.L / 2; g.set(M.A, .4 + .4 * K.hash(i, 5)); g.with({ p: [x, o.y + o.sag(x, 1) + .08 * s, 0], r: [0, 0, -PI / 2], s: s * .8 }, q => put(q, spool())); } if (o.small) return; for (const e of [-1, 1]) for (let i = 0; i < 2; i++) { g.set(M.A, .6); rib(g, [[e * (o.L / 2 - .1 - i * .3), o.y, 0], [e * (o.L / 2 + .08 - i * .3), o.y + .35, 0], [e * (o.L / 2 + .05 - i * .3), o.y + .75 - i * .15, 0], [e * (o.L / 2 - .25 - i * .3), o.y + 1.0 - i * .2, 0]], .06); } },
    chimney(g, c, p, h) { g.with({ p }, q => { post(q, h + .1, .2, { k: 1.35 }); q.with({ p: [0, h * .7, 0] }, z => lash(z, .22, .22, 0, 4, rng(2))); }); },
    flyer(g, c, o) { const { L, w } = c, R = rng(6), a = o.a, b = o.b, sp = o.span, top = t => mix(a, b, t) + (sp ? .3 : .16) * Math.sin(t * PI), low = t => sp ? mix(a, b, t) - .9 + .85 * Math.sin(t * PI) : mix(a - .55, b - .35, t) - (1 - t) * .5 + .45 * Math.sin(t * PI); for (const s of [-1, 1]) { const x = s * w * .42; g.set(M.A, .6); g.tube(K.sample(t => [x, top(t), mix(-.12, L, t)], 8), t => .12 - .03 * Math.sin(t * PI), { seg: 8, sub: 2 }); g.set(M.A, .45, .15); g.tube(K.sample(t => [x, low(t), mix(-.1, L, t)], 8), t => .085, { seg: 7, sub: 2 }); const n = Math.max(3, Math.round(L / .45)); for (let i = 0; i <= n; i++) { const t = i / n; g.set(M.K, .3 + .5 * R(), .2); if (top(t) - low(t) > .12) bar(g, [x, low(t), mix(0, L, t)], [x, top(t), mix(0, L, Math.min(1, t + .06))], .04, 5); if (s > 0) rib(g, [[-w * .5, top(t) + .04, L * t], [0, top(t) + .16, L * t + .03], [w * .55, top(t) + .02, L * t]], .055); } } for (const t of [.06, .94]) g.with({ p: [0, (top(t) + low(t)) / 2, L * t], r: [PI / 2, 0, 0] }, q => lash(q, w * .5, .3, 0, 4, R)); },
    pinnacle(g, c, p, s) { g.with({ p }, q => { q.set(M.A, .6); q.with({ p: [0, .1, 0], s: s * 1.05 }, z => put(z, spool())); q.with({ p: [0, s * .55, 0], s: s * .95 }, z => put(z, femur())); }); }, crocket: null,
    // ---- ground
    turfOpt: { droop: .16, out: .16, drip: .7 }, cliffOpt: { w: [.55, 1.15], flare: .32, bevel: .035, drop: .5, split: .6, jit: .07, jz: .45, out: .16, fit: 1.2, y0: -.12, round: .15 }, boulderOpt: { density: .62, s: [.42, .85], out: .5, bevel: .05, round: .15, planes: 10 },
    cliff(g, c, loop, y1) {
      DEFAULT.cliff(g, c, loop, y1); const bh = .30; for (const r of K.quayRuns(c, loop, { end: .55 })) { const R = rng(Math.round(r.len * 9) + 3), P = s => r[clamp(Math.round(s / r.len * (r.length - 1)), 0, r.length - 1)];
        for (let j = 0; j < 4; j++) { let s = j * .16; while (s < r.len - .15 - j * .28) { const w = Math.min(R.range(.38, .85), r.len - s), p = P(s + w / 2); g.set(M.D, R()); g.with(K.shoreFrame(p, .24, .04 - j * bh), q => q.box(w * .97, bh * .95, .46, { r: .025, jit: .012, seed: s + j, loc: [s, j, 0] })); s += w; } }
        let s = .05; while (s < r.len - .2) { const w = Math.min(R.range(.45, .72), r.len - s), p = P(s + w / 2); if (R() > .06) { g.set(M.TRIM, .3 + R() * .5); g.with(K.shoreFrame(p, .22, .29), q => q.box(w * .93, .20, .44, { r: .035, jit: .015, seed: s, loc: [s, 0, 0] })); } s += w; } } },
    rimTufts(g, c) { const R = rng(31); for (const loop of c.land.rim(0, .3)) for (const p of loop) if (R() < .4) K.tuft(g, [p.x - p.nx * R.range(.0, .3), c.land.top(p.x, p.z, 0) - .02, p.z - p.nz * R.range(.0, .3)], R.range(.1, .2), 5, R, { w: .035, mat: M.FLOWER }); },
    dress(g, c) {
      const { land, plan } = c; c.k.rimTufts(g, c); const shrub = (x, z, s, r) => { for (let i = 0; i < 6; i++) { const a = i * 1.2566 + r.range(-.4, .4), d = i ? s * r.range(.50, .95) : 0, q = s * (i ? r.range(.36, .60) : .66), X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; if (i && land.d(X, Z) > -.12) continue; K.bush(g, [X, land.top(X, Z) + q * r.range(.30, .62), Z], q, { R: r, s: [1, r.range(.70, 1.0), 1], leaf: .155, lw: .50, soft: .55, n: Math.round(46 * (q / .3) ** 1.3) }); } };
      K.scatter(land, .55, 1, (x, z, d, f, r) => { if (d > -.12 || f < .3 || c.onPath(x, z)) return; if (r() < .30) K.tuft(g, [x, land.top(x, z), z], r.range(.12, .26), 5, r, { w: .03, mat: M.FLOWER }); });
      K.scatter(land, 1.5, 7, (x, z, d, f, r, isl) => { if (d > -.42 || f < .7 || c.onPath(x, z, .3) || r() < (isl ? .35 : .25)) return; shrub(x, z, r.range(.34, .52), r); });
      for (const t of plan.s.towers) { const r = rng(+t.id.slice(1) * 5 + 2), n = 9; for (let i = 0; i < n; i++) { const a = i / n * TAU + r.range(-.2, .2), q = plan.tr(t) * 1.0 + r.range(.75, 1.25), x = t.x + Math.sin(a) * q, z = t.z + Math.cos(a) * q; if (land.d(x, z) > -.35 || land.foot(x, z) < .45 || c.onPath(x, z, .3) || r() < .45) continue; shrub(x, z, r.range(.32, .50), r); } }
      wallFeet(c, .75, 3, (u, f, r) => { const p = f.at(u, 0, f.t / 2 + r.range(.75, 1.15)); if (r() < .2 || c.onPath(p[0], p[2], .35) || land.d(p[0], p[2]) > -.3) return; shrub(p[0], p[2], r.range(.34, .54), r); });
      for (const f of plan.W.values()) { const r = rng(+f.id.slice(1) + 9); for (const k of [.2, .4, .62, .82]) { const p = f.at(f.L * k, 0, -f.t / 2 - .8); if (land.d(p[0], p[2]) > -.2) continue; const y = land.top(p[0], p[2]); for (let i = 0; i < 4; i++) K.bush(g, [p[0] + r.range(-.5, .5) * f.ux, y + f.h * (.25 + .22 * i) * .92, p[2] + r.range(-.5, .5) * f.uz], r.range(.6, .8), { R: r, leaf: .18, lw: .70, soft: .7, n: 82 }); } }
      { const R = rng(12); K.scatter(land, 1.6, 21, (x, z, d, f, r) => { if (d > -.3 || f < .3 || c.onPath(x, z, .2) || r() < .45) return; g.set(M.TRIM, r()); g.with({ p: [x, land.top(x, z) + .02, z], r: [0, r() * 6, 0] }, q => q.stone(.13, .05, .09, { seed: r() * 99, planes: 8 })); }); }
    },
    env: null,
  },
  glsl: {
    lib: LIB + SKYKIT + cloudBank({ seed: 23 }) + `
/// pen strokes: q.x across them, q.y along. s spacing, k how dark the passage is. Too fine to draw, they turn into a flat tone
float pen(vec2 q,float s,float k,float px){float r=q.x/s+(nz(vec2(q.x*.6,q.y*.7))-.5)*2.6+(nz2(vec2(q.x*2.1,q.y*1.3))-.5)*.9,id=floor(r),a=abs(fract(r)-.5)*s,w=s*(.07+.16*k)*(.6+.8*nz2(vec2(id*2.3,q.y*2.1)));float on=smoothstep(.70-.55*k,.80-.55*k,.35+nz(vec2(id*5.3+7.,q.y*.9))*.75);return mix((1.-smoothstep(w,w+px*1.1,a))*on,k*.32,smoothstep(.30,.60,px/s));}
float rule(float x,float w,float px){float f=abs(fract(x)-.5);return 1.-smoothstep(w,w+px,f);}
/// three washes: dark, middle, light
vec3 wash3(vec3 alb,float v){vec3 d=alb*vec3(.265,.215,.185),m=alb*vec3(.60,.52,.455),l=alb;vec3 c=mix(d,m,smoothstep(.02,.34,v));return mix(c,l,smoothstep(.36,.66,v));}
vec3 tri3(vec3 g){return g;}`,
    sky: `// engraved storm sky: grey-green below, bruised grey above, cream and mauve cloud laid in hard-edged washes with contour lines
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5)return ${C('#8d8b82')};vec2 q=skyQ(uv),v=q+vec2(uTime*.014,0.);float y=q.y,px=uView.z/uRes.y;float w=.5+.5*cos((q.x-25.)*.1308997);
 vec3 L=mix(${C('#979a90')},${C('#7b7f78')},smoothstep(0.,1.4,y));L=mix(L,${C('#83877f')},smoothstep(2.5,8.,y));L=mix(L,${C('#aca49c')},smoothstep(8.5,13.,y));vec3 D=mix(${C('#9a9a91')},${C('#7a7b7b')},smoothstep(0.,2.4,y));D=mix(D,${C('#5c585b')},smoothstep(3.,7.5,y));D=mix(D,${C('#4b4649')},smoothstep(7.,14.,y));vec3 c=mix(L,D,smoothstep(.12,.85,w+.25*(nz(v*vec2(.1667,.25))-.5)));
 float n1=nz(v*vec2(.5,.7)+3.),n2=nz2(v*vec2(1.3333,1.7)+7.),n3=nz(v*vec2(4.,5.)+1.);c*=.95+.13*(n1-.5)+.10*(n2-.5)+.06*(n3-.5);
 vec2 wv=v+(vec2(nz(v*.5),nz2(v*.5+3.))-.5)*1.35+(vec2(nz2(v*1.3333),nz(v*1.3333+9.))-.5)*.20;
 // ruled tone low down
 float r=y*7.5+(nz(vec2(v.x*.5,y))-.5)*1.1,fr=fwidth(r);c=mix(c,c*.80,mix(1.-smoothstep(.06,.06+fr*1.2,abs(fract(r)-.5)),.14,smoothstep(.35,.7,fr))*.5*smoothstep(.45,.6,nz(vec2(v.x*.3333,y*2.)+3.)));
 float r3=(y+.35*v.x*.0)*5.5+(nz(vec2(v.x*.3333,y*.6)+17.)-.5)*5.,f3=fwidth(r3);c=mix(c,c*.74,mix(1.-smoothstep(.05,.05+f3*1.2,abs(fract(r3)-.5)),.12,smoothstep(.35,.7,f3))*.5*smoothstep(9.,13.,y)*(1.-w));
 // scudding streaks
 float ci=nz(vec2(v.x*.3333+y*.22,y*.85-v.x*.0)+5.)*.6+nz2(vec2(v.x*.8333+y*.6,y*2.2)+7.)*.4;c=mix(c,${C('#9d8b8a')},smoothstep(.565,.60,ci)*.42*smoothstep(3.,5.,y)*(.3+.7*w));
 vec3 o=cloudB(wv);float o0=o.x;
 if(o.x>-1.6){float k=clamp(o.z*.5,.4,1.),low=smoothstep(2.7,1.7,y);float b1=1.-bil(wv*vec2(.5,.62)+2.),b2=nz(wv*1.6667);float F=o.x+(b1-.55)*.62*k+(b2-.5)*.16+.12;
  vec3 o1=cloudB(wv+vec2(-.30,.55)*k);float aa=nz(v*vec2(.3333,.42)+11.)*9.;vec2 sv=wv+vec2(cos(aa),sin(aa))*.55;float bd=nz(sv*vec2(.5,.62)+5.),b3=nz2(sv*1.5+3.);
  float t=(1.-smoothstep(-.45,1.15,max(o1.x,-.9)/k))*.42+smoothstep(.12,.88,o.y+(bd-.5)*1.05)*.66;t=t*1.02+(b3-.5)*.20-.03;
  vec3 K0=mix(${C('#77676a')},${C('#857d72')},low),K1=mix(${C('#8f7b7c')},${C('#96907f')},low),K2=mix(${C('#b7a49e')},${C('#aaa490')},low),K3=mix(${C('#d3c3b8')},${C('#b8b09b')},low);
  vec3 cl=mix(K0,K1,smoothstep(.10,.34,t));cl=mix(cl,K2,smoothstep(.32,.56,t));cl=mix(cl,K3,smoothstep(.54,.80,t));float st3=smoothstep(.42,.45,t)*.5+smoothstep(.62,.66,t)*.5;cl*=.955+.09*st3;cl*=.95+.14*(n2-.5)+.08*(n3-.5);float edge=smoothstep(-.03,.10,F);
  // contour engraving inside the shaded parts, following the form
  float iso=F*3.4+bd*7.+t*2.,fw=max(fwidth(iso),1e-4);float cn=1.-smoothstep(.05,.05+fw*1.1,abs(fract(iso)-.5));cn=mix(cn,.12,smoothstep(.35,.7,fw));cl=mix(cl,cl*vec3(.55,.50,.52),cn*smoothstep(.85,.30,t)*.50*smoothstep(.36,.5,nz(v*vec2(1.1667,1.)+13.)));
  c=mix(c,cl,edge*mix(.97,.62,low));c=mix(c,c*.62,(1.-smoothstep(px*.6,px*1.8,abs(F)))*smoothstep(.44,.60,nz(v*.8333+21.))*.35*(1.-low));
  // and flowing round the outside
  float is2=o0*3.6+(n1-.5)*1.4+y*.5,f2=max(fwidth(is2),1e-4);float cm=1.-smoothstep(.04,.04+f2*1.1,abs(fract(is2)-.5));cm=mix(cm,.1,smoothstep(.35,.7,f2));c=mix(c,c*.60,cm*(1.-edge)*smoothstep(-1.5,-.2,o0)*.55*smoothstep(.40,.55,nz(v*vec2(.6667,.8)+31.)+.12*(1.-w)));}
 return c;}`,
    surface: `
void surface(P p,inout S s){if(p.m==M_WATER){s.alb=${C('#4a4b4c')};s.rough=.9;return;}vec3 w=p.w;float n=nz3(w*1.2,p.gn),m=nz3(w*4.3+5.,p.gn),f=gr3(w*7.,p.gn);s.rough=.9;
 if(p.m==M_WALL){float u=p.l.x+p.l.z*.0;float v=p.w.y;float st=nz(vec2(dot(w.xz,vec2(1.))*4.5,v*.30))*.5+nz2(vec2(dot(w.xz,vec2(1.))*15.,v*.6+3.))*.5;s.alb=mix(${C('#c3b5a7')},${C('#e0d3c4')},smoothstep(.3,.7,n*.4+st*.6));s.alb*=.66+.62*st;s.alb*=mix(.84,1.06,smoothstep(.2,3.4,v));s.alb=mix(s.alb,${C('#8f7a69')},smoothstep(.60,.72,nz(w.xy*vec2(.9,.5)+w.z+17.))*.35);float tat=smoothstep(1.25,.0,v)*smoothstep(.42,.56,st+.22*smoothstep(1.,.0,v));s.alb*=1.-.58*tat;s.alb*=1.+.22*smoothstep(1.0,.2,v)*(1.-tat);float ho=smoothstep(.075,.06,length((fract(vec2(p.l.x*.62,v*.8)+hash22(floor(vec2(p.l.x*.62,v*.8)))*.0)-.35-.3*hash22(floor(vec2(p.l.x*.62,v*.8))+3.))*vec2(1.6,1.0))+(m-.5)*.06)*step(abs(p.gn.y),.4);s.alb*=1.-.72*ho;if(p.l.z>1.5)s.alb*=mix(1.,1.22,smoothstep(.1,.7,p.gn.y));}
 else if(p.m==M_TRIM){s.alb=mix(${C('#aa9a88')},${C('#e2d4c2')},sat(p.tint*.8+(n-.5)*.4));s.alb*=.86+.22*m;}
 else if(p.m==M_ROOF){s.alb=mix(${C('#bfae98')},${C('#e2d4be')},sat(p.tint*.8+(n-.5)*.5));s.alb*=.84+.24*m;s.alb*=mix(.62,1.,smoothstep(.0,.13,p.l.y));}
 else if(p.m==M_A||p.m==M_K||p.m==M_WOOD){s.alb=mix(${C('#d3c4ac')},${C('#efe5d4')},sat(p.tint*.5+n*.6-.05));s.alb=mix(s.alb,${C('#b79f7f')},smoothstep(.55,.75,m*.6+n*.4)*.40);float h=sat(p.aux*1.25);s.alb=mix(s.alb,s.alb*vec3(.52,.43,.34),h*h*.95);s.alb=mix(s.alb,${C('#8f765a')},smoothstep(.62,.72,nz3(w*2.6+31.,p.gn))*.22);if(p.m==M_WOOD)s.alb*=.90;s.alb=mix(s.alb,${C('#2b211b')},smoothstep(.80,.97,p.aux)*.92);s.ao=1.-.45*h;}
 else if(p.m==M_B){s.alb=mix(${C('#c2b39a')},${C('#efe5d3')},p.tint);}
 else if(p.m==M_C){s.alb=mix(${C('#2c2b2e')},${C('#5a5a60')},sat(p.tint*.8+(n-.5)*.4));}
 else if(p.m==M_D){s.alb=mix(${C('#94867a')},${C('#c9bcab')},sat(p.tint*.9+(n-.5)*.4));s.alb*=.82+.3*m;s.alb*=mix(.5,1.,smoothstep(-.1,1.,w.y-uWater));}
 else if(p.m==M_E){vec4 b=bricks(vec2(w.x+w.z,w.y),vec2(.5,.26),.9);s.alb=mix(${C('#5d4f44')},${C('#8a7766')},b.y*.6+n*.4);s.alb*=mix(.5,1.,smoothstep(.0,.03,b.x));}
 else if(p.m==M_PATH){s.alb=mix(${C('#a39182')},${C('#d6c7b4')},sat(p.tint*.8+(n-.5)*.4));s.alb*=.84+.26*m;if(p.aux>.6)s.alb*=vec3(.62,.60,.60);}
 else if(p.m==M_ROCK){vec2 q=tri2(w,p.gn);float a=nz(q*vec2(1.4,.55)),b=nz2(q*vec2(3.7,1.1)+3.);s.alb=mix(${C('#aa9a89')},${C('#e2d0b9')},smoothstep(.22,.72,a*.6+p.tint*.4));s.alb=mix(s.alb,${C('#94745c')},smoothstep(.55,.62,nz(q*vec2(1.1,.7)+31.))*.45);s.alb=mix(s.alb,${C('#7d7a72')},smoothstep(.56,.64,b)*.35);float gm=smoothstep(.62,.80,p.gn.y*.62+a*.40);s.alb=mix(s.alb,mix(${C('#746e54')},${C('#9f936f')},b),gm*.85);s.alb*=mix(.50,1.,smoothstep(.02,.55,w.y-uWater+(b-.5)*.3));}
 else if(p.m==M_GROUND){float a=nz(w.xz*.75),b=nz2(w.xz*2.3+3.),g=nz(w.xz*vec2(5.,7.));s.alb=mix(${C('#b8a78e')},${C('#968c72')},smoothstep(.44,.56,a*.6+b*.4));s.alb=mix(s.alb,${C('#7b745f')},smoothstep(.54,.66,b*.5+nz(w.xz*1.3+21.)*.5)*.75);s.alb=mix(s.alb,${C('#d3c2a6')},smoothstep(.60,.72,nz2(w.xz*1.7+13.))*.6);s.alb*=.88+.24*g;s.alb=mix(s.alb,${C('#84705a')},smoothstep(-.03,-.16,w.y)*.75);}
 else if(p.m==M_LEAF){float t=sat(p.tint*.16+nz3(w*3.6+9.,p.gn)*.62+.26*p.gn.y-p.aux*.40-.02);s.alb=mix(${C('#57523f')},${C('#b8ad8e')},smoothstep(.18,.70,t));}
 else if(p.m==M_FLOWER){s.alb=mix(${C('#5b5140')},${C('#9d9170')},p.tint);}
 else if(p.m==M_GLASS)s.alb=${C('#3a3430')};
 else if(p.m==M_METAL)s.alb=${C('#6a6058')};
 else if(p.m==M_GLOW)s.alb=${C('#f0e0bc')};
 else s.alb=p.m==M_WATER?${C('#4a4b4c')}:${C('#c0ae98')};
}`,
    shade: `
/// breaking seas: rows of swell running down towards the viewer. x distance in front of the crest, y how much it breaks, z along the crest, w row
vec4 breaker(vec2 q){vec2 e=vec2(.744,-.668),n=vec2(.668,.744);float u=dot(q,e),v=dot(q,n)-uTime*.10;float V=(v-6.35)/8.5+.02*sin(u*.9+v*.2)+(nz(vec2(u*.20,v*.05+2.))-.5)*.20,id=floor(V+.12);float sh_=1.8+id*8.03,j=floor((u+sh_)/13.),h=hash12(vec2(id+50.,j+70.)),c=(j+.5)*13.-sh_+(id==0.?0.:(h-.5)*4.);float L=id==0.?3.9:2.4+2.2*fract(h*7.3),x=(u-c)/L;float on=(id==0.&&j==-1.)||h>.52?1.:0.;float d=(V-id)*8.5-.42*x*x*L*.35;return vec4(d,on*smoothstep(1.,.45,abs(x)),u,id);}
vec3 waterC(P p){vec2 w=p.w.xz,q=camQ(w),sh=shore(w);float hz=toHz(),t=uTime,far=smoothstep(6.,.5,hz),px=p.px;
 float a=nz(q*vec2(.13,.30)+vec2(1.3,t*.008)),b=nz2(q*vec2(.45,1.0)+vec2(-t*.012,4.)),h=nz(q*vec2(.30,.62)+vec2(t*.03,t*.02));float d3=nz2(q*vec2(1.7,4.2)+t*.03);
 vec3 c=mix(${C('#4a4b4c')},${C('#787877')},smoothstep(7.5,.3,hz));c=mix(c,${C('#303234')},smoothstep(.53,.40,a)*smoothstep(1.,6.,hz)*.70);c=mix(c,${C('#6c7170')},smoothstep(.52,.62,b)*.45*smoothstep(1.,5.,hz));c*=.90+.24*(d3-.3);
 // long swells running down to the left: inky face, pale back, engraving that sweeps up to the crest
 vec2 e1=vec2(.80,-.60),n1_=vec2(.60,.80);float U_=dot(q,e1),W_=dot(q,n1_);float ws=(nz(vec2(U_*.13,W_*.05)+3.)-.5)*4.2+(nz2(vec2(U_*.42,W_*.12)+t*.01)-.5)*.55,sv=(W_+ws-t*.10)/3.4,f=fract(sv),fi=floor(sv);float am=smoothstep(.34,.62,nz(vec2(U_*.13+fi*3.1,fi*1.7)))*smoothstep(1.2,5.,hz)*smoothstep(.2,1.6,sh.x);
 float face=smoothstep(.0,.05,f)*smoothstep(.62,.08,f),back=smoothstep(.55,.98,f);c=mix(c,${C('#26282b')},face*am*.80);c=mix(c,${C('#6b6e6d')},back*am*.40);
 {float ds=f*3.4,fq=px*.8;float pn=pen(vec2(ds*.95-U_*.30+.05*ds*ds,U_*.55),.095,.55,fq);c=mix(c,${C('#101114')},pn*face*am*.62);float pw=pen(vec2(ds*.95-U_*.30+4.,U_*.5),.14,.20,fq);c=mix(c,${C('#84878a')},pw*face*am*.30);float cr=(1.-smoothstep(.0,.012+.010*nz(vec2(U_*2.,fi)),min(f,1.-f)))*smoothstep(.60,.72,nz(vec2(U_*.8+fi*7.,t*.05)));c=mix(c,${C('#a9a9a4')},cr*am*.65);}
 // engraving: level lines that ride over the swell, black, with a few in white
 float lf=(q.y+(h-.5)*1.9+(f*.9-.45)*smoothstep(1.,4.,hz)*am)*mix(5.4,3.2,far),fw=max(fwidth(lf),1e-4);float wdt=.09+.10*smoothstep(.45,.7,d3);float ln=mix(1.-smoothstep(wdt,wdt+fw*1.2,abs(fract(lf)-.5)),.20,smoothstep(.38,.75,fw));float br=smoothstep(.36,.56,nz(vec2(q.x*.55+floor(lf)*3.7,floor(lf)*.71)))*(1.-face*am);c=mix(c,c*.52,ln*br*mix(.62,.72,far));
 float lw=1.-smoothstep(.05,.05+fw*1.2,abs(fract(lf+.5)-.5));c=mix(c,${C('#8b8d8b')},lw*smoothstep(.60,.70,nz(vec2(q.x*.42+floor(lf+.5)*5.1,floor(lf+.5)*.9)))*.30*smoothstep(.75,.3,fw));
 // breakers
 vec4 k=breaker(q);float K=k.y*smoothstep(4.5,8.,hz)*smoothstep(1.2,2.8,sh.x);if(K>.01){float d=k.x,rg=(nz(vec2(k.z*1.4,t*.12+k.w))-.5)*.34+(nz2(vec2(k.z*4.2,d*2.+t*.15))-.5)*.20;float H=2.6*K+.2,fc=smoothstep(H,.15,d)*smoothstep(-.05,.10,d);c=mix(c,${C('#25272a')},fc*.86);
  vec2 lc=vec2(d*.95-k.z*.40+.09*d*d,k.z*.55+d*.2);float pn=pen(lc,.082,.60,px*.7);c=mix(c,${C('#121316')},pn*fc*.60);float pw=pen(lc+vec2(.07,3.),.13,.18,px*.7);c=mix(c,${C('#7d807e')},pw*fc*.34);
  float bk=smoothstep(-1.6,-.1,d)*step(d,.05);c=mix(c,mix(c,${C('#5f6463')},.35),bk*K);c=mix(c,c*.55,bk*K*pen(vec2(d*1.0+k.z*.25,k.z*.5),.17,.55,px));
  float th=(.018+.20*K*sq(smoothstep(.35,.85,nz(vec2(k.z*1.5+3.,k.w)))))*smoothstep(0.,.35,K);float fo=1.-smoothstep(th,th+.035,abs(d-.02+rg*.75));fo=max(fo,smoothstep(.66,.74,nz2(vec2(k.z*4.4,d*4.1))+.22*smoothstep(.75,.0,abs(d)))*smoothstep(.95*K,.1,abs(d))*K*smoothstep(.40,.60,nz(vec2(k.z*1.5+3.,k.w))));c=mix(c,${C('#dcd6cc')},fo*smoothstep(.02,.2,K));}
 // shadow of the castle
 float sd=1.-smoothstep(.3,.7,p.sh+(b-.5)*.8);c=mix(c,c*vec3(.60,.61,.64),sd*.85);
 // glitter: level lozenges on the left
 float path=exp(-sq((q.x+9.6)/(2.5+hz*.10)))*smoothstep(.5,1.6,hz)*smoothstep(9.,4.,hz);float lz=nz(q*vec2(.95,3.9)+vec2(t*.05,t*.02))*.72+nz2(q*vec2(1.9,7.2)-vec2(t*.05,0.))*.28;c=mix(c,${C('#a29a8c')},smoothstep(.575,.59,lz)*path*.70);
 // foam: a broken white hem, then wandering threads
 float n1=nz(w*1.2+vec2(t*.05,-t*.04)),n2=nz2(w*4.2-t*.06),n4=nz2(w*.8+vec2(5.,t*.03));float e=sh.x+(n1-.5)*.75;float hem=smoothstep(.30,.24,e+(n2-.5)*.55)*smoothstep(-.4,.1,e+.3);vec3 fm=${C('#d2ccc2')};c=mix(c,fm*mix(.62,1.,smoothstep(.2,.7,p.sh)),hem*.92);c=mix(c,${C('#8d9090')},smoothstep(1.3,.25,e+(n2-.5)*.6)*(1.-hem)*.26);
 for(int i=0;i<3;i++){float o=.62+.62*float(i);float g=sh.x+(nz(w*(.75+.15*float(i))+float(i)*7.+vec2(t*.03,0.))-.5)*(1.5+.4*float(i))+(n2-.5)*.16;float on=smoothstep(.50,.60,nz2(w*.62+float(i)*11.));float wd=.018+.05*smoothstep(.55,.75,n2)*on;c=mix(c,fm,(1.-smoothstep(wd,wd+px*1.2,abs(g-o)))*on*(.95-.18*float(i))*mix(.7,1.,smoothstep(.2,.7,p.sh)));}
 // paper-white flecks
 vec2 ic=q*vec2(.50,1.6)+vec2(t*.02,0.);vec2 id=floor(ic),fr=fract(ic)-.5;vec3 rn=hash32(id+40.);vec2 dd=fr-(rn.xy-.5)*.5;float hw=mix(.08,.30,rn.z*rn.z),len=abs(dd.x)/hw;float sp=(1.-len*len)*.075*(.6+.7*rn.x)+(nz(ic*3.+9.)-.5)*.05;float fl=smoothstep(0.,.02+px,sp-abs(dd.y))*step(.89,fract(rn.x*17.+rn.y*5.))*smoothstep(.8,2.,sh.x)*step(len,1.);c=mix(c,${C('#c9c5bd')},fl*.9);
 c=mix(c,${C('#6b6d6c')},exp(-hz*2.4)*.35);return c;}
vec3 shade(P p,inout S s){
 if(p.m==M_WATER)return waterC(p);
 vec3 w=p.w;float nl=dot(s.n,uSun);bool veg=p.m==M_GROUND||p.m==M_LEAF||p.m==M_FLOWER;if(p.m==M_LEAF||p.m==M_FLOWER)nl=nl*.75+.2*s.n.y;float n=nz3(w*2.1+3.,p.gn),px=p.px;
 bool bone=p.m==M_A||p.m==M_K||p.m==M_WOOD||p.m==M_B||p.m==M_ROOF;float lit=sat(nl*1.15+.06)*p.sh;if(bone){vec3 V=normalize(uCam-w),rt=normalize(cross(vec3(0.,1.,0.),V)),upv=cross(V,rt);nl=dot(s.n,normalize(V*1.0+upv*.40-rt*.48));lit=sat(nl*1.30-.06)*mix(p.aux>.3?.95:.62,1.,p.sh);}float fill=.20+.12*s.n.y+.07*dot(s.n,normalize(vec3(-.5,.2,.7)));float v=lit*.78+fill*s.ao+(n-.5)*.16;if(bone)v=lit*.86*s.ao+.06+(n-.5)*.14;if(p.m==M_B)v=v*.6+.36;if(p.m==M_GROUND)v=lit*.98+.17+(n-.5)*.12;if(p.m==M_ROCK)v=.035+lit*.78+fill*s.ao*.8+(p.tint-.5)*.24+(n-.5)*.16;
 vec3 alb=s.alb;if(p.m==M_WALL&&p.tint>.7&&abs(p.l.z)<.70&&abs(p.gn.x)>.45&&p.w.y<2.6&&p.aux>.05){vec4 b=bricks(vec2(p.l.z,p.w.y),vec2(.44,.24),.8);alb=${C('#f0dec2')}*(.86+.2*b.y);alb*=mix(.62,1.,smoothstep(.0,.025,b.x)*.8+.2);v=max(v,.62);}
 if(p.m==M_WALL&&p.tint<.7&&p.aux>.12&&abs(p.l.z)<.5){alb*=.35;v*=.6;}// lit passage
 vec3 c=wash3(alb,v);if(p.m==M_GROUND){c*=mix(vec3(.80,.86,.94),vec3(1.),smoothstep(.2,.8,p.sh));c*=mix(.72,1.,smoothstep(.35,.65,nz(w.xz*.19+vec2(4.,7.))+.25*p.sh-.05));}
 if(p.m==M_B||p.m==M_K||p.m==M_WOOD||p.m==M_A){float nv=abs(dot(s.n,normalize(uCam-w)))+(n-.5)*.24;c*=mix(p.m==M_A?vec3(.50,.41,.33):vec3(.60,.52,.44),vec3(1.),p.m==M_A?smoothstep(.16,.62,nv):smoothstep(.20,.60,nv));if(p.m==M_K||p.m==M_WOOD)c*=1.12;}
 // pen work in the shade, along the form
 float dk=smoothstep(.52,.10,v);
 if(p.m==M_ROCK){vec2 q=tri2(w,p.gn);float sl=(fract(p.gn.x*3.7+p.gn.z*5.1)-.5)*.5;float hk=pen(vec2(q.x+q.y*sl,q.y),.075,.10+.55*dk,px);c=mix(c,c*.50,hk*(.18+.50*dk));float h2=pen(vec2(q.y*.8+q.x*.5,q.x),.10,.5*dk,px);c=mix(c,c*.66,h2*smoothstep(.5,.9,dk)*.4);}
 else if(p.m==M_WALL){float x=dot(w.xz,vec2(abs(p.gn.z)>.5?1.:.0,abs(p.gn.x)>.5?1.:.0));vec2 q=abs(p.gn.y)>.6?w.xz:vec2(x+w.x*.02,w.y);float hk=pen(q,.085,.22+.45*dk,px);c=mix(c,c*.55,hk*(.20+.34*dk));}
 else if(p.m==M_A||p.m==M_K||p.m==M_WOOD||p.m==M_ROOF){vec2 q=vec2(dot(w.xz,vec2(.9,.6)),w.y);float sd=dk*.8+.55*sat(p.aux*1.5);float hk=pen(q+vec2(0.,p.tint*9.),.060,.10+.75*sat(sd),px);c=mix(c,c*vec3(.46,.38,.31),hk*smoothstep(.22,.85,sd)*.75);if(p.m==M_A){float fk=pen(vec2(q.x*.8+q.y*.75,q.y*1.4-q.x*1.6)+p.tint*5.,.085,.16,px)*smoothstep(.50,.62,nz3(w*2.3+17.,p.gn));c=mix(c,c*vec3(.70,.60,.50),fk*.45);}if(p.m==M_A){float rr=length(p.l.xz);if(rr>.40&&rr<.60&&abs(p.l.y)<.31){float k=pen(vec2(atan(p.l.x,p.l.z)*.5,p.l.y*1.5+p.tint*7.),.05,.62,px)*smoothstep(.03,.24,abs(p.l.y));c=mix(c,c*vec3(.58,.48,.38),k*.75);c=mix(c,c*vec3(.86,.76,.62),smoothstep(.12,.27,abs(p.l.y))*.55);}}}
 else if(p.m==M_D||p.m==M_E||p.m==M_TRIM||p.m==M_PATH){vec2 q=tri2(w,p.gn);float hk=pen(vec2(q.y*.9+q.x*.25,q.x),.07,.3+.5*dk,px);c=mix(c,c*.5,hk*(.12+.5*dk));}
 else if(p.m==M_GROUND){float g=pen(vec2(w.x*.8+w.z*.6,w.z),.09,.45,px)*smoothstep(.52,.62,nz2(w.xz*1.9+41.));c=mix(c,c*.62,g*.6);c=mix(c,c*.55,(1.-p.sh)*.25*pen(vec2(w.x+w.z*.5,w.z),.08,.8,px));}
 return c*mix(vec3(1.),vec3(1.0,.975,.94),.5)+s.emi;}`,
    haze: `vec3 haze(vec3 c,P p){return c;}`,
    finish: `/// pen line on the far side of every silhouette. x how much ink, y material of the shape it belongs to
vec2 ink(vec2 u,float w){vec2 t=w*uS/uRes;float z=isSky(u)?900.:textureLod(tNor,u,0.).w,best=0.,id=0.,s=0.;for(int k=0;k<8;k++){float a=float(k)*.3926991;vec2 d=vec2(cos(a),sin(a))*t;float za=isSky(u+d)?900.:textureLod(tNor,u+d,0.).w,zb=isSky(u-d)?900.:textureLod(tNor,u-d,0.).w,q=smoothstep(.10,.34,2.*z-za-zb);s+=q;if(q>best){best=q;id=float(idAt(za<zb?u+d:u-d));}}return vec2(sat(s*.27),id);}
vec3 finish(vec2 uv){vec2 px=uv*uRes/uS;vec4 i=idv(uv);bool wat=i.a>.9,sk=isSky(uv);vec3 c=sample_(uv);
 vec2 wb=(vec2(nz(px*.03),nz2(px*.03))-.5)*1.1/uRes*uS;vec2 k=ink(uv+wb,1.25);vec3 l=lines(uv+wb,.55);int id=idAt(uv),o=int(k.y+.5);if(abs(uv.y-uView.y)<.006&&(wat||sk||id>18)){l*=0.;k.x*=o==12?0.:1.;}
 bool fol=id==8||id==10||id==6,thin=id==18||id==3||id==28||id==17,fo=o==8||o==10;float pr=smoothstep(.2,.5,nz(px*.035+7.));if(o==12)k.x=0.;
 float ln=max(k.x*(fo?.42:o==18?(id==18?.12:.60):.94),max(l.y*.62,l.z*.62)*(wat||sk?0.:thin?.10:fol?.16:1.)*(.55+.45*pr));c=mix(c,${S('#2a201a')},ln*.90);
 // washes pool in the tooth of the paper
 float h=paperH(px*.95),lu=luma(c),dn=1.-lu;c*=1.+(nz(px*.013+3.)-.5)*.16+(nz2(px*.045)-.5)*.09;c-=(.5-h)*.34*dn*(1.-dn)*1.7;c+=(paperH(px*.95+300.)-h)*.03;c+=(fibers(px*1.3)-.5)*.018;
 vec2 v=uv-.5;c*=1.-.09*smoothstep(.42,.80,length(v));return contrast(satu(c,1.06),1.04,.42);}`,
  },
});
