// Joinery for the carved wood style: shingled planes, gables with dragon heads, hip beams, silver firs, wave ribbons.
import * as K from '../kit/lib.js';
const { M, TAU, PI, clamp, mix, rng } = K;
/** Beam wood. tone 0 pale .. 1 dark; ax is the grain axis of the local loc frame. */
export const wd = (g, tone, ax = 'y') => g.set(M.WOOD, tone, ax === 'y' ? 0 : ax === 'x' ? .5 : 1);
export const beam = (g, w, h, d, p, tone, ax, o = {}) => { wd(g, tone, ax); g.with({ p, r: o.rot || [0, 0, 0] }, q => q.box(w, h, d, { r: Math.min(w, h, d) * .16, jit: .008, ...o, loc: [p[0] * 1.7 + (o.seed ?? 0) * 3.1, p[1], p[2] * 1.7] })); };
/** Rows of small round-cornered shingles on a flat plane: origin O at the middle of the eave, X along it, Y up the slope, Z out. */
export function shingles(g, O, X, Y, Z, o) {
  const { rows, w = .24 } = o, S = o.S, e = S / rows, len = e * 1.5, th = .045, lift = .075, R = rng(o.seed ?? 3), at = (x, y, z) => [0, 1, 2].map(i => O[i] + X[i] * x + Y[i] * y + Z[i] * z), dir = (a, b, c) => { const v = [0, 1, 2].map(i => X[i] * a + Y[i] * b + Z[i] * c), l = Math.hypot(...v); return v.map(q => q / l); };
  for (let j = 0; j < rows; j++) { const y0 = j * e - .05, hw = y => o.hw(clamp(y / S)), W = hw(y0 + e * .5), n = Math.max(2, Math.round(W * 2 / w) + 1), ww = W * 2 / (n - 1), sh = j % 2 ? .5 : 0;
    for (let i = 0; i < n - (j % 2 ? 1 : 0) + (j % 2 ? 0 : 0); i++) { const cx = -W + (i + sh) * ww, a = Math.max(cx - ww * .49, -W), b = Math.min(cx + ww * .49, W); if (b - a < ww * .2) continue; const dy = R.range(-.02, .02), z1 = lift + th + R.range(0, .014), c = Math.min(.45 * (b - a), e * .4), yb = y0 + dy;
      const low = [[a, yb + c, 0], [a + c * .3, yb + c * .28, 0], [mix(a, b, .5), yb, 0], [b - c * .3, yb + c * .28, 0], [b, yb + c, 0]], Zt = y => mix(z1, th * .4, clamp((y - yb) / len)), top = [[b, yb + len], [a, yb + len]]; g.tint = R(); g.aux = 0;
      const P = [...low.map(q => [q[0], q[1]]), ...top], b0 = g.count, N = dir(0, .14, 1); for (const q of P) g.v(at(q[0], q[1], Zt(q[1])), N, [q[0], q[1], j]); for (let k = 1; k < P.length - 1; k++) g.tri(b0, b0 + k, b0 + k + 1);
      const b1 = g.count; for (const q of low) { const nx = (q[0] - (a + b) / 2) / (b - a) * 1.6, nn = dir(nx, -1, .2); g.v(at(q[0], q[1], Zt(q[1])), nn, [q[0], q[1], j], .5); g.v(at(q[0], q[1], -.02), nn, [q[0], q[1], j], .9); } for (let k = 0; k < 4; k++) g.quad(b1 + k * 2 + 1, b1 + k * 2 + 3, b1 + k * 2 + 2, b1 + k * 2);
    } }
}
const DR = [[-.32, -.1], [.14, -.1], [.17, .2], [.24, .42], [.36, .52], [.50, .48], [.70, .44], [.86, .48], [.84, .58], [.66, .60], [.55, .655], [.66, .70], [.82, .68], [.98, .64], [1.07, .76], [1.0, .90], [.86, .94], [.72, .90], [.60, 1.0], [.48, 1.05], [.40, 1.0], [.36, 1.13], [.24, 1.24], [.20, 1.1], [.14, .98], [.02, 1.0], [-.02, .88], [-.12, .82], [-.10, .68], [-.22, .60], [-.18, .44], [-.30, .34], [-.26, .18], [-.34, .08]];
/** Dragon head carved from a board, looking along +X. */
export function dragon(g, s = 1, tone = .55) {
  g.with({ s }, z => { wd(z, tone, 'y'); z.extrude(DR, .38, { bevel: .055, bs: 2, crease: 40 }); for (const k of [1, -1]) { wd(z, tone + .06, 'y'); z.with({ p: [.52, .90, k * .17] }, q => q.box(.26, .07, .09, { r: .03 })); wd(z, 1.0); z.with({ p: [.58, .83, k * .19] }, q => q.ball(.042, { seg: 7 })); z.with({ p: [.93, .82, k * .185] }, q => q.ball(.022, { seg: 5 }));
    wd(z, tone + .25); for (let i = 0; i < 4; i++) z.with({ p: [mix(-.08, .06, i / 3), .1 + i * .16, k * .188], r: [0, 0, .6 - i * .14] }, q => q.box(.26, .03, .02, { r: .008 }));
    z.set(M.METAL, .9); for (const [x, y, d] of [[.68, .70, -1], [.80, .685, -1], [.92, .665, -1], [.76, .53, 1], [.66, .55, 1]]) z.with({ p: [x, y + d * .03, k * .11], r: [d < 0 ? PI : 0, 0, 0] }, q => q.lathe([[.032, 0], [.004, .11]], { seg: 5 })); } });
}
/** Curl for beam ends: path in XY that runs from (0,0) to (x,y) and rolls up. */
export const rollEnd = (x0, y0, x1, y1, r) => { const l = Math.hypot(x1 - x0, y1 - y0), d = [(x1 - x0) / l, (y1 - y0) / l], a0 = Math.atan2(d[1], d[0]), P = []; for (let i = 0; i <= 8; i++) P.push([mix(x0, x1, i / 8), mix(y0, y1, i / 8)]); const cx = x1 - d[1] * r, cy = y1 + d[0] * r; for (let i = 1; i <= 16; i++) { const t = i / 16, a = a0 - PI / 2 + t * 3.9, q = r * (1 - t * .5); P.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); } return P; };
/** Gable roof, ridge along Z, eaves at y=0. */
export function gable(g, a, l, h, o = {}) {
  const S = Math.hypot(a, h), tone = o.tone ?? .62; wd(g, .8, 'z'); g.extrude([[-a, -.02], [a, -.02], [0, h - .02]], l * 2 - .1, { bevel: .01, bs: 1, crease: 20 });
  for (const s of [1, -1]) { const Y = [-s * a / S, h / S, 0], Z = [s * h / S, a / S, 0], X = [0, 0, -s]; g.set(M.ROOF, .5); shingles(g, [s * (a + .04), -.04, 0], X, Y, Z, { S, rows: o.rows ?? 9, w: .25, hw: () => l - .02, seed: 3 + s }); }
  const prof = [[.09, .1], [-.09, .1], [-.09, -.1], [.09, -.1]], pathB = rollEnd(-.02, h + .1, a + (o.over ?? .22), -.12, .13); for (const z of [l, -l]) for (const s of [1, -1]) g.with({ p: [0, 0, z], s: [s, 1, 1] }, q => { wd(q, tone, 'y'); q.sweep(pathB, prof); });
  for (const s of [1, -1]) { // boarded gable end with a small cross
    beam(g, a * 1.5, .1, .08, [0, h * .22, s * (l - .02)], .5, 'x'); beam(g, .1, h * .8, .06, [0, h * .4, s * (l - .02)], .6, 'y'); if (o.cross) { beam(g, .09, .42, .06, [0, h * .46, s * (l + .03)], .3, 'y'); beam(g, .3, .09, .06, [0, h * .5, s * (l + .03)], .3, 'x'); } else for (const x of [1, -1]) beam(g, .07, h * .5, .05, [x * a * .26, h * .34, s * (l - .01)], .5, 'y', { rot: [0, 0, x * .7] }); }
  beam(g, .2, .16, l * 2 + .1, [0, h + .1, 0], tone, 'z'); const n = Math.round(l * 2 / .3); for (let i = 1; i < n; i++) beam(g, .13, .16, .19, [0, h + .22, -l + i * 2 * l / n], tone, 'y', { r: .055, seed: i });
  for (const s of [1, -1]) g.with({ p: [0, h + .05, s * (l - .02)], r: [0, -s * PI / 2, 0] }, q => dragon(q, o.ds ?? 1, tone - .04));
}
/** Square skirt roof with curled hip beams. a outer half width, b inner, h rise. */
export function skirtRoof(g, a, b, h, o = {}) {
  const S = Math.hypot(a - b, h); wd(g, .8, 'x'); g.with({ p: [0, h / 2 - .02, 0] }, q => q.box(2, h, 2, { r: .01, warp: s => { const f = mix(a, b, clamp(s[1] / h + .5)); s[0] *= f; s[2] *= f; } }));
  for (let k = 0; k < 4; k++) { const an = k * PI / 2, c = Math.cos(an), s = Math.sin(an), D = [s, 0, c], X = [c, 0, -s], u = (a - b) / S, v = h / S; g.set(M.ROOF, .5); shingles(g, D.map(q => q * (a + .03)).map((q, i) => i === 1 ? -.04 : q), X, [-D[0] * u, v, -D[2] * u], [D[0] * v, u, D[2] * v], { S, rows: o.rows ?? 5, w: .25, hw: t => mix(a, b, t), seed: k + 9 }); }
  const r2 = Math.SQRT2, P = rollEnd(b * r2 - .1, h + .1, a * r2 + .2, -.02, .13); for (let k = 0; k < 4; k++) g.with({ r: [0, PI / 4 + k * PI / 2, 0] }, q => { wd(q, .56, 'y'); q.sweep(P, [[.1, .12], [-.1, .12], [-.1, -.12], [.1, -.12]]); });
}
/** Square storey of upright boards. */
export function storey(g, a, h, tone = .6) { for (let k = 0; k < 4; k++) g.with({ r: [0, k * PI / 2, 0] }, q => { const n = Math.round(a * 2 / .3); for (let i = 0; i < n; i++) beam(q, a * 2 / n * .95, h, .14, [-a + (i + .5) * 2 * a / n, h / 2, a - .05], tone + ((i * 7 + k * 3) % 5) * .05, 'y', { seed: i + k * 9 }); beam(q, a * 2 + .08, .1, .1, [0, .04, a + .04], .5, 'x'); }); }
/** Cast silver fir on a rooted trunk. */
export function silverFir(g, p, h, seed = 1) {
  const R = rng(seed), tr = h * .42; g.set(M.METAL, .5); g.with({ p, r: [0, R() * 6, 0] }, q => {
    q.tube([[0, -.02, 0], [.02, tr * .6, 0], [0, tr * 1.3, 0]], t => h * mix(.062, .04, t), { seg: 8, sub: 3 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + R() * .5, l = h * R.range(.12, .19); q.tube([[0, tr * .42, 0], [Math.sin(a) * l * .5, tr * .13, Math.cos(a) * l * .5], [Math.sin(a) * l, .0, Math.cos(a) * l]], t => h * .034 * (1 - t * .75), { seg: 6, sub: 3 }); }
    const T = 4; for (let k = 0; k < T; k++) { const y0 = mix(tr, h * .86, k / T), rr = h * .23 * (1 - k / T * .72), hh = h * .21 * (1 - k * .03), n = 9 - k, ph = k * 1.3; q.surf((u, v) => { const a = u * TAU, lob = Math.abs(Math.cos(a * n / 2 + ph)), r = rr * (1 - v) ** .8 * (1 - (.42 * (1 - lob)) * (1 - v)) + .004, y = y0 + hh * v - (1 - v) ** 2 * h * .06 * lob; return [Math.sin(a) * r, y, Math.cos(a) * r]; }, n * 6, 4, { loc: (u, v, s) => [u * 8, v, k] }); q.surf((u, v) => { const a = -u * TAU, r = rr * .85 * v + .002; return [Math.sin(a) * r, y0 + .02, Math.cos(a) * r]; }, 12, 1); }
  });
}
/** Cast silver rosette. */
export function silverTuft(g, p, r, R) { g.set(M.METAL, .5); g.with({ p, r: [0, R() * 6, 0] }, q => { for (const [n, el, k] of [[9, 1.15, 1], [7, .72, .9], [4, .25, .75]]) for (let i = 0; i < n; i++) q.with({ r: [el, (i + k) / n * TAU, 0] }, z => z.with({ p: [0, r * k * .5, 0] }, s => s.ball(.5, { s: [r * .3, r * k, r * .17], seg: 7 }))); }); }
/** Carved surf: a wall that climbs, rolls over into a curl and drops, again and again along the shore. */
export function surfRing(g, land, off, w, o = {}) {
  const R = rng(o.seed ?? 5), H = o.h ?? 1.2, len = o.len ?? 4.1, st = .12; for (const loop of land.rim(off, st)) {
    const L = loop.len, n = Math.max(2, Math.round(L / len)), wl = L / n, N = loop.length, amp = Array.from({ length: n }, () => R.range(.7, 1.12)), at = s => { const f = ((s / L) % 1 + 1) % 1 * N, i = Math.floor(f), t = f - i, a = loop[i % N], b = loop[(i + 1) % N]; return { x: mix(a.x, b.x, t), z: mix(a.z, b.z, t), nx: mix(a.nx, b.nx, t), nz: mix(a.nz, b.nz, t) }; };
    const hs = s => { const f = ((s / wl) % n + n) % n, k = Math.floor(f), t = f - k, A = amp[k] * H, B = amp[(k + 1) % n] * H, up = K.smooth(.04, .78, t) ** 1.4, dn = 1 - K.smooth(.73, .90, t); return .16 + A * up * dn + .04 * Math.sin(t * PI) + 0 * B; };
    const X = [[-.12, 0], [-.05, 1], [.03, 1], [.16, .72], [.42, .36], [.78, .13], [1.15, .02]]; g.set(o.mat ?? M.A, .5); g.band(loop, X.length - 1, (s, j) => { const y = hs(s), r = 1 + .12 * Math.sin(s / wl * TAU + j); return [X[j][0] * r, w + .1 + (y - .1) * X[j][1]]; }, { vy: true, auxFn: (s, j) => [0, 1, .8, .3, 0, 0, 0][j] });
    for (let k = 0; k < n; k++) { const s0 = (k + .06) * wl, sp = (k + .74) * wl, r = (.24 + .16 * amp[k]) * (o.curl ?? 1.1), P = []; for (let i = 0; i <= 16; i++) { const s = mix(s0, sp, i / 16); P.push([s, w + hs(s) + .02]); } const yp = P[16][1], dy = yp - P[15][1], ds = P[16][0] - P[15][0], a0 = Math.atan2(dy, ds) * .75, cx = sp + Math.sin(a0) * r, cy = yp - Math.cos(a0) * r;
      for (let i = 1; i <= 26; i++) { const t = i / 26, a = a0 + PI / 2 - t * 7.6, q = r * (1 - t * .72); P.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]); }
      const V = P.map(([s, y], i) => { const p = at(s), u = clamp((i - 15) / 26), q = .03 + .22 * Math.min(1, u * 3); return [p.x + p.nx * q, y, p.z + p.nz * q]; }); g.set(M.B, .5); g.tube(V, t => t < .06 ? .02 + t * .9 : t < .5 ? mix(.074, .135, t * 2) : mix(.135, .07, (t - .5) * 2), { raw: true, seg: 8, fx: 1.25 });
      // shallow blue web behind the curl
      const m = at(cx), t0 = Math.atan2(m.nx, m.nz); g.set(o.mat ?? M.A, .3, .0); g.with({ p: [m.x + m.nx * .06, cy, m.z + m.nz * .06], r: [0, t0, 0] }, q => q.ball(r * .86, { s: [1, 1, .16], seg: 12 })); }
  }
}
