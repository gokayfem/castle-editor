// Building blocks shared by every style: tiles, voussoirs, mouldings, planks, plants, cliffs. Everything draws into a Geo.
import { TAU, PI, clamp, mix, smooth, hash, rng, noise2, noise3, fbm2 } from '../core/rng.js';
import { rrect, fillet, norm, cross, sub } from '../core/geo.js';
import { headPath, isClosed, resample, grow } from '../core/shapes.js';
import { MAT as M } from '../render/common.glsl.js';
export { TAU, PI, clamp, mix, smooth, hash, rng, noise2, noise3, fbm2, rrect, fillet, headPath, isClosed, resample, grow, M };

/** n copies around Y. In each frame +Z points outward, +X runs around the ring, origin on the ring. */
export function ring(g, n, r, y, fn, a0 = 0) { for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU; g.with({ p: [Math.sin(a) * r, y, Math.cos(a) * r], r: [0, a, 0] }, q => fn(q, i, a)); } }
export const polar = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];

/**
 * Rows of overlapping tiles on a surface of revolution, each one modelled.
 * o.prof(t) -> [r, y], t 0 at the eave. shape: 'round' | 'point' | 'square' | 'petal'. seg tiles per eave row (or o.w tile width).
 */
export function tiles(g, o) {
  const rows = o.rows ?? 12, W = o.w ?? .3, th = o.thick ?? .03, lift = o.lift ?? .05, over = o.over ?? 1.45, nu = o.nu ?? 4, sh = o.shape ?? 'round', J = o.jit ?? .08, R = rng(o.seed ?? 5), a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, full = a1 - a0 > TAU - .01, t1 = o.t1 ?? 1, rib = o.belly ?? 0;
  const P = t => o.prof(clamp(t, 0, 1)), E = .004, nr = t => { const a = P(t - E), b = P(t + E), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  const tip = u => { const x = Math.abs(u); return sh === 'round' ? 1 - Math.sqrt(Math.max(0, 1 - x * x)) : sh === 'point' ? x : sh === 'petal' ? x ** 2.6 : x > .8 ? (x - .8) * .5 : 0; };
  const cut = o.cut ?? (sh === 'square' ? .12 : sh === 'point' ? .5 : .42);
  for (let j = 0; j < rows; j++) {
    const t0 = j / rows * t1, dt = t1 / rows, r0 = P(t0)[0], n = Math.max(full ? 5 : 2, Math.round((a1 - a0) * r0 / W)), da = (a1 - a0) / n;
    for (let i = 0; i < n; i++) {
      const tint = o.tint ? o.tint(j, i, R, t0) : R(), ac = a0 + (i + .5 + (full && j % 2 ? .5 : 0)) * da + R.range(-J, J) * da * .4, s0 = t0 - dt * (o.drop ?? .12) + R.range(-J, J) * dt, lf = lift * (1 + R.range(-J, J) * 3), base = g.count, hw = da * .5 * (o.fit ?? 1.02); g.tint = tint;
      const row = (v, off, under) => { for (let k = 0; k <= nu; k++) {
        const u = k / nu * 2 - 1, t = s0 + dt * over * v + dt * cut * tip(u) * (1 - v), p = P(t), q = nr(clamp(t, .002, .998)), a = ac + u * hw * (o.narrow ? 1 - o.narrow * (1 - v) * u * u : 1), l = off * (1 - v * .92) + (under ? 0 : th) + rib * (1 - u * u) * (under ? 0 : 1), r = Math.max(p[0] + q[0] * l, .002), y = p[1] + q[1] * l;
        const nn = under ? [0, -1, 0] : null, s = Math.sin(a), c = Math.cos(a), rx = rib * u * 1.6 / Math.max(hw * p[0], .05);
        const N = nn || norm([s * q[0] + c * rx * .6, q[1] + (off > 0 ? .1 * (1 - v) : 0), c * q[0] - s * rx * .6]); g.v([s * r, y, c * r], N, [u, v, j], 0); } };
      row(0, lf - th * .2, true); // underside lip
      const b1 = g.count; row(0, lf); row(.5, lf * .75); row(1, 0); const w = nu + 1;
      for (let k = 0; k < nu; k++) { g.quad(base + k, base + k + 1, b1 + k + 1, b1 + k); for (let q = 0; q < 2; q++) g.quad(b1 + q * w + k, b1 + q * w + k + 1, b1 + (q + 1) * w + k + 1, b1 + (q + 1) * w + k); }
    }
  }
}
/**
 * The same overlapping tiles on a straight pitch. o.L length along the ridge, o.prof(t) -> [out, y] from eave to ridge,
 * o.sag(x,t) -> dy bends the ridge. x runs along the eave, tiles face +Z.
 */
export function slopes(g, o) {
  const rows = o.rows ?? 10, W = o.w ?? .3, th = o.thick ?? .03, lift = o.lift ?? .05, over = o.over ?? 1.45, nu = o.nu ?? 4, sh = o.shape ?? 'round', J = o.jit ?? .08, R = rng(o.seed ?? 5), L = o.L, rib = o.belly ?? 0, sag = o.sag || (() => 0);
  const P = t => o.prof(clamp(t, 0, 1)), E = .004, nr = t => { const a = P(t - E), b = P(t + E), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }, cut = o.cut ?? (sh === 'square' ? .12 : sh === 'point' ? .5 : .42);
  const tip = u => { const x = Math.abs(u); return sh === 'round' ? 1 - Math.sqrt(Math.max(0, 1 - x * x)) : sh === 'point' ? x : sh === 'petal' ? x ** 2.6 : x > .8 ? (x - .8) * .5 : 0; }, n = Math.max(2, Math.round(L / W)), da = L / n;
  for (let j = 0; j < rows; j++) for (let i = -1; i < n; i++) {
    const dt = 1 / rows, t0 = j / rows, odd = j % 2 ? 1 : .5; if (i < 0 && !(j % 2)) continue; const tint = o.tint ? o.tint(j, i, R, t0) : R(), xc = -L / 2 + (i + odd) * da + R.range(-J, J) * da * .4, s0 = t0 - dt * (o.drop ?? .12) + R.range(-J, J) * dt, lf = lift * (1 + R.range(-J, J) * 3), base = g.count, hw = da * .5 * (o.fit ?? 1.02); g.tint = tint;
    const row = (v, off, under) => { for (let k = 0; k <= nu; k++) { const u = k / nu * 2 - 1, t = s0 + dt * over * v + dt * cut * tip(u) * (1 - v), p = P(t), q = nr(clamp(t, .002, .998)), x = clamp(xc + u * hw * (o.narrow ? 1 - o.narrow * (1 - v) * u * u : 1), -L / 2 - .01, L / 2 + .01), l = off * (1 - v * .92) + (under ? 0 : th) + rib * (1 - u * u) * (under ? 0 : 1), rx = rib * u * 1.6 / Math.max(hw, .05); g.v([x, p[1] + q[1] * l + sag(x, clamp(t)), p[0] + q[0] * l], under ? [0, -1, 0] : norm([rx * .6, q[1] + (off > 0 ? .1 * (1 - v) : 0), q[0]]), [u, v, j], 0); } };
    row(0, lf - th * .2, true); const b1 = g.count; row(0, lf); row(.5, lf * .75); row(1, 0); const w = nu + 1; for (let k = 0; k < nu; k++) { g.quad(base + k, base + k + 1, b1 + k + 1, b1 + k); for (let q = 0; q < 2; q++) g.quad(b1 + q * w + k, b1 + q * w + k + 1, b1 + (q + 1) * w + k + 1, b1 + (q + 1) * w + k); }
  }
}
/** Concave witch-hat profile. r eave radius, h height, f flare 0..1 */
export const conical = (r, h, f = .3, lip = .02) => t => [Math.max(r * (1 - t) * (1 - f * Math.sin(t * PI) * .55) + lip * (1 - t), .015), h * t];
/** Onion / bulb: b belly beyond the neck, tip sharpness. */
export const onion = (r, h, b = .22, p = 1.35) => t => { const e = t < .32 ? 1 + b * Math.sin(t / .32 * PI * .5) : (1 + b) * Math.cos((t - .32) / .68 * PI * .5) ** p; return [Math.max(r * e, .012), h * (t < .32 ? t * .95 : .304 + (t - .32) / .68 * .696)]; };
export const sample = (f, n) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

/** Voussoirs: individually bent stones following an opening. Frame: x along, y up, z out; origin at sill centre. */
export function arch(g, o) {
  const tw = o.tw ?? .24, td = o.td ?? .14, P = o.ell ? [[o.ell[0] / 2, -.01], ...Array.from({ length: 25 }, (_, i) => [Math.cos(i / 24 * PI) * o.ell[0] / 2, Math.sin(i / 24 * PI) * o.ell[1] / 2]), [-o.ell[0] / 2, -.01]] : headPath(o.shape, o.w, o.h, 24), cl = isClosed(o.shape), Q = resample(cl ? [...P, P[0]] : P, .02), N = Q.length - 1, len = N * .02, n = o.n ?? Math.max(5, Math.round(len / (o.len ?? .32))) | 1, R = rng(o.seed ?? 3), z = o.z ?? 0;
  const at = s => { const f = clamp(s, 0, .99999) * N, i = Math.floor(f), t = f - i, a = Q[i], b = Q[i + 1], c = Q[Math.max(0, i - 6)], d = Q[Math.min(N, i + 7)], l = Math.hypot(d[0] - c[0], d[1] - c[1]) || 1; return [mix(a[0], b[0], t), mix(a[1], b[1], t), (d[1] - c[1]) / l, -(d[0] - c[0]) / l]; };
  for (let i = 0; i < n; i++) {
    const key = o.key && i === (n - 1) / 2, s0 = i / n, ds = 1 / n, w = tw * (key ? 1.35 : 1) * (1 + R.range(-1, 1) * (o.jit ?? .05)), d = td * (key ? 1.35 : 1) + R.range(0, 1) * (o.jz ?? .02), gp = (o.gap ?? .012) / len; g.tint = o.tint ? o.tint(i, R, key) : R();
    g.with({ p: [0, 0, z] }, q => q.box(1, w, d, { r: o.r ?? .035, div: [o.div ?? 2, 0, 0], seed: i, loc: [i * 3.1, 0, 0], warp: (s, nn) => { const u = s0 + ds * (.5 - s[0]), k = at(clamp(u, s0 + gp, s0 + ds - gp)), a = s[1] + w / 2 - (o.in ?? .02), x = k[0] + k[2] * a, y = k[1] + k[3] * a, nx = nn[1] * k[2] + nn[0] * k[3], ny = nn[1] * k[3] - nn[0] * k[2]; s[0] = x; s[1] = y; nn[0] = nx; nn[1] = ny; s[2] += d / 2 - (o.sink ?? .05); } }));
  }
}
/** Continuous moulding around an opening. */
export function mould(g, o) { const P = headPath(o.shape, o.w, o.h, 24), Q = isClosed(o.shape) ? [...P, P[0]] : P; g.with({ p: [0, 0, o.z ?? 0] }, q => q.sweep(resample(Q, o.step ?? .09), o.prof || rrect(o.tw ?? .12, o.td ?? .1, o.r ?? .035, 2, (o.tw ?? .12) / 2 - (o.in ?? .01), (o.td ?? .1) / 2 - .03))); }
/** Flat pane cut to an opening. loc = x, y in opening space. */
export function pane(g, o) { const P = resample(headPath(o.shape, o.w, o.h, 24), .12, true), c = [0, o.h * .45, o.z ?? 0], b = g.count; g.v(c, [0, 0, 1], c, o.aux ?? 0); for (const p of P) g.v([p[0], p[1], c[2]], [0, 0, 1], [p[0], p[1], 0], o.aux ?? 0); for (let i = 0; i < P.length; i++) g.tri(b, b + 1 + i, b + 1 + (i + 1) % P.length); }
/** Sill or lintel: one long rounded block. */
export function slab(g, w, h, d, p, o = {}) { g.with({ p, r: o.rot || [0, 0, 0] }, q => q.box(w, h, d, { r: Math.min(.045, h * .35), div: [Math.max(1, Math.round(w / .4)), 0, 0], jit: .012, ...o })); }
/** Vertical planks filling an opening (door leaves). */
export function planks(g, o) { const n = o.n ?? 5, R = rng(o.seed ?? 2), w = o.w / n; for (let i = 0; i < n; i++) { const x = -o.w / 2 + w * (i + .5), hh = o.top ? o.top(x) : o.h; g.tint = R(); slab(g, w * .95, hh, o.d ?? .08, [x, hh / 2, o.z ?? 0], { r: .02, div: [0, 2, 0], jit: .01, seed: i * 3.3, loc: [i * 1.7, 0, 0] }); } }
/** Portcullis or lattice. */
export function bars(g, o) { const nx = o.nx ?? 5, ny = o.ny ?? 6, r = o.r ?? .025, z = o.z ?? 0, top = o.top || (() => o.h); for (let i = 1; i < nx; i++) { const x = -o.w / 2 + o.w * i / nx; g.tube([[x, o.y0 ?? 0, z], [x, top(x), z]], r, { seg: 5, sub: 1 }); } for (let j = 1; j < ny; j++) { const y = (o.y0 ?? 0) + (o.h - (o.y0 ?? 0)) * j / ny; let x = o.w / 2; while (x > .1 && top(x) < y) x -= .04; g.tube([[-x, y, z + r], [x, y, z + r]], r * .9, { seg: 5, sub: 1 }); } }
/** Height of an opening's head above x (for clipping bars and doors). */
export const headY = (shape, w, h) => { const P = headPath(shape, w, h, 24); return x => { let y = 0; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; if ((a[0] - x) * (b[0] - x) <= 0) { const t = Math.abs(b[0] - a[0]) < 1e-6 ? 1 : (x - a[0]) / (b[0] - a[0]); y = Math.max(y, mix(a[1], b[1], t), Math.abs(b[0] - a[0]) < 1e-6 ? Math.max(a[1], b[1]) : 0); } } return y; }; };

// ---- plants ------------------------------------------------------------------------------------------------
const blade = v => (1 - v) ** .6 * (.55 + .9 * v * (1 - v) * 2), petal = v => Math.sin(PI * clamp(v * .92 + .06)) ** .8;
/** Grass tuft: curved tapering blades. */
export function tuft(g, p, h = .3, n = 7, R = rng(1), o = {}) { g.set(o.mat ?? M.LEAF, R(), 0, 0); for (let i = 0; i < n; i++) { g.tint = R(); const a = R() * TAU, q = R.range(.7, 1.25) * h; g.with({ p: [p[0] + Math.sin(a) * h * .14, p[1] - .02, p[2] + Math.cos(a) * h * .14], r: [R.range(.05, .5), a, 0] }, t => t.leaf(o.w ?? .05, q, { bend: R.range(.3, 1.1), cup: .15, nv: 3, nu: 1, shape: blade, sway: .05, id: 1 })); } }
/** Leafy mass: dark core plus outward leaves. */
export function bush(g, p, r = .4, o = {}) { const R = o.R || rng(3), n = o.n ?? Math.round(110 * (r / .4) ** 1.6), s = o.s || [1, .85, 1]; g.soft = [...g.world([p[0], p[1] - r * .35, p[2]]), o.soft ?? .72]; g.set(o.core ?? o.mat ?? M.LEAF, .1, .8, 0); g.with({ p }, q => q.ball(r * .8, { s, noise: .2, freq: 2.2, seed: R() * 9, seg: 10 })); for (let i = 0; i < n; i++) { const y = 1 - 1.75 * (i + .5) / n, a = i * 2.39996 + R() * .5, k = Math.sqrt(Math.max(0, 1 - y * y)), l = (o.leaf ?? .16) * R.range(.7, 1.3), rr = r * R.range(.78, 1.06); g.set(o.mat ?? M.LEAF, R(), clamp(.45 - y * .4), 0); g.with({ p: [p[0] + Math.sin(a) * k * rr * s[0], p[1] + y * rr * s[1], p[2] + Math.cos(a) * k * rr * s[2]], r: [-Math.asin(clamp(y, -1, 1)) + R.range(-.1, .55), a + R.range(-.45, .45), R.range(-PI, PI)] }, q => q.leaf(l * (o.lw ?? .7), l, { bend: .5, cup: .25, nv: 2, nu: 2, shape: o.shape || petal, sway: .02, id: o.id ?? 2 })); } g.soft = null; }
/** Flower heads on short stems. col is stored in aux for the shader; kind picks petal count. */
export function flower(g, p, h = .3, r = .08, o = {}) { const R = o.R || rng(2), n = o.petals ?? 6, la = R.range(-.25, .25), lb = R.range(-.25, .25), tint = o.tint ?? R(); g.set(M.TRUNK, .3, 0, .0); if (h > .1) { g.set(o.stem ?? M.LEAF, .3, .2, 0); g.tube([[p[0], p[1] - .02, p[2]], [p[0] + lb * h * .5, p[1] + h * .5, p[2] + la * h * .5], [p[0] + lb * h, p[1] + h, p[2] + la * h]], .012, { seg: 4, sub: 2, cap: false }); } g.with({ p: [p[0] + lb * h, p[1] + h, p[2] + la * h], r: [la + (o.tilt ?? .5), o.face ?? R() * TAU, 0] }, q => { for (let i = 0; i < n; i++) { q.set(o.mat ?? M.FLOWER, tint, 0, 0); q.with({ r: [PI / 2 - (o.open ?? .35), i / n * TAU, 0] }, t => t.leaf(r * (o.pw ?? .8), r * 1.15, { bend: -.5, cup: .2, nv: 2, nu: 2, shape: petal, id: 3 })); } if (o.eye !== false) { q.set(o.eyeMat ?? M.GLOW, tint, 0, 0); q.ball(r * .3, { seg: 6, s: [1, .6, 1] }); } }); }
/** Fern: arching fronds with paired leaflets. */
export function fern(g, p, h = .6, n = 7, R = rng(4), o = {}) { for (let i = 0; i < n; i++) { const a = i / n * TAU + R.range(-.3, .3), L = h * R.range(.8, 1.25), dr = R.range(.8, 1.4), P = t => [p[0] + Math.sin(a) * L * t * .95, p[1] + L * (t * .95 - t * t * dr * .62), p[2] + Math.cos(a) * L * t * .95], m = o.pairs ?? 9; g.set(o.mat ?? M.LEAF, R(), .1, 0); g.tube([P(0), P(.33), P(.66), P(1)], t => .014 * (1 - t * .8), { seg: 3, sub: 2, cap: false }); for (let k = 1; k <= m; k++) { const t = k / (m + .6), q = P(t), w = L * .34 * Math.sin(PI * (t * .82 + .14)) ** .8; for (const s of [-1, 1]) { g.tint = clamp(.25 + .5 * t + R.range(-.1, .1)); g.with({ p: q, r: [PI / 2 - .5 + t * .9, a + s * 1.15, 0] }, z => z.leaf(w * .42, w, { bend: .4, cup: .1, nv: 2, nu: 1, shape: petal, id: 4 })); } } } }
/** Narrow conifer: stacked leaf whorls around a spindle. */
export function cypress(g, p, h = 1.7, r = .24, o = {}) { const R = o.R || rng(6); g.set(M.TRUNK, .5); g.tube([[p[0], p[1] - .05, p[2]], [p[0], p[1] + h * .16, p[2]]], .045, { seg: 5, sub: 1 }); const pr = t => r * Math.sin(PI * clamp(t * .86 + .12)) ** .75 * (1 - .25 * t); g.set(o.mat ?? M.LEAF, .15, .7, 0); g.with({ p: [p[0], p[1] + h * .08, p[2]] }, q => { q.lathe(sample(t => [Math.max(pr(t) * .82, .005), h * t], 9), { seg: 9 }); const n = o.n ?? 170; for (let i = 0; i < n; i++) { const t = (i + .5) / n, a = i * 2.39996, l = (o.leaf ?? .21); q.soft = [...q.world([0, h * t - .12, 0]), .75]; const L = l * R.range(.8, 1.2) * (1 - .4 * t); q.set(o.mat ?? M.LEAF, R(), .1, 0); q.with({ p: polar(a, pr(t) * .84, h * t), r: [.2 + R.range(-.12, .12), a, 0] }, z => z.leaf(L * .6, L, { bend: -.3, cup: .3, nv: 2, nu: 2, shape: petal, sway: .012, id: 2 })); } q.soft = null; }); }
/** Trunk with forks and leaf clouds. o.cloud(g,p,r) can replace the foliage. */
export function tree(g, p, h = 1.6, o = {}) { const R = o.R || rng(8), n = o.arms ?? 5, tips = [], b = [p[0] + R.range(-.1, .1) * h, p[1] + h * .42, p[2] + R.range(-.1, .1) * h]; g.set(o.bark ?? M.TRUNK, .5, 0, 0); g.tube([[p[0], p[1] - .1, p[2]], [p[0] + R.range(-.06, .06), p[1] + h * .2, p[2]], b], t => h * mix(.075, .05, t) * (1 + .7 * (1 - t) ** 6), { seg: 7, sub: 3, jit: .15 }); for (let i = 0; i < n; i++) { const a = i / n * TAU + R.range(-.4, .4), l = h * R.range(.32, .5), e = [b[0] + Math.sin(a) * l * .85, b[1] + l * R.range(.5, .95), b[2] + Math.cos(a) * l * .85]; g.set(o.bark ?? M.TRUNK, .5, 0, 0); g.tube([b, [mix(b[0], e[0], .5), mix(b[1], e[1], .35), mix(b[2], e[2], .5)], e], t => h * mix(.042, .016, t), { seg: 5, sub: 2 }); tips.push(e); } tips.push([b[0], b[1] + h * .42, b[2]]); for (const e of tips) (o.cloud || ((q, c, r) => bush(q, c, r, { R, mat: o.leaf, leaf: r * .4, n: o.n ?? 70 })))(g, e, h * R.range(.2, .28)); }
/** Leaves laid on a surface. at(u,v) -> {p, r} frame with +Z off the wall. */
export function ivy(g, n, pick, o = {}) { const R = o.R || rng(9); for (let i = 0; i < n; i++) { const f = pick(R, i); if (!f) continue; const l = (o.leaf ?? .13) * R.range(.7, 1.3); g.set(o.mat ?? M.LEAF, R(), R() * .3, 0); g.with(f, q => q.with({ r: [-.35 + R.range(-.25, .25), 0, R.range(-1, 1) + (o.hang ?? 0)] }, z => z.leaf(l * .95, l, { bend: .5, cup: .2, nv: 2, nu: 2, shape: o.shape || petal, sway: .008, id: o.id ?? 2 }))); } }
/** Deterministic jittered grid in world space, so planting does not reshuffle when the castle changes. */
export function scatter(land, cell, seed, fn, pad = 0) { const [x0, z0, x1, z1] = land.bounds(pad); for (let j = Math.floor(z0 / cell); j <= z1 / cell; j++) for (let i = Math.floor(x0 / cell); i <= x1 / cell; i++) { const R = rng(hash(i + 500, j + 500, seed) * 9973 + 1), x = (i + R()) * cell, z = (j + R()) * cell, d = land.d(x, z); if (d > pad) continue; fn(x, z, d, land.foot(x, z), R, land.isIslet(x, z)); } }

// ---- cliffs -------------------------------------------------------------------------------------------------
/** Frame on a shoreline point: +Z out to sea, +X along the shore. */
export const shoreFrame = (p, out = 0, y = 0) => ({ p: [p.x + p.nx * out, y, p.z + p.nz * out], r: [0, Math.atan2(p.nx, p.nz), 0] });
/** Chiselled columns standing shoulder to shoulder around the shore. */
export function columns(g, loop, o = {}) {
  const R = rng(o.seed ?? 11), w0 = o.w?.[0] ?? .65, w1 = o.w?.[1] ?? 1.35, y1 = o.y1, tot = loop.len; let s = 0, i = 0; const step = loop.len / loop.length;
  while (s < tot - w0 * .4) {
    let w = Math.min(R.range(w0, w1), tot - s); if (tot - s - w < w0 * .5) w = tot - s; const p = loop[Math.floor((s + w / 2) / step) % loop.length], hw = w * .5 * (o.fit ?? 1.12), top = (o.y0 ?? -.1) - R() * (o.drop ?? .18), fl = (o.flare ?? .2) * R.range(.7, 1.3), dz = (o.out ?? .16) + R.range(-.5, 1) * (o.jz ?? .16), a = R.range(-.3, .3), H = top - y1; s += w; g.tint = R();
    const pl = [[a, fl, 1, 0], [.9 + R() * .5, fl * .8, .8, 0], [-.9 - R() * .5, fl * .8, .8, 0], [1, .02, R.range(-.1, .1), hw], [-1, .02, R.range(-.1, .1), hw], [R.range(-.2, .2), 1, R.range(.02, .3), 0], [0, -1, 0, H], [0, 0, -1, o.depth ?? .9], [R.range(-.4, .4), .75, .8, 0]];
    const L = q => Math.hypot(q[0], q[1], q[2]); pl[0][3] = dz / L(pl[0]); pl[1][3] = (dz + hw * R.range(.5, .8)) / L(pl[1]) * .86; pl[2][3] = (dz + hw * R.range(.5, .8)) / L(pl[2]) * .86; pl[8][3] = (dz * .8 - (o.brow ?? .1) * R()) / L(pl[8]);
    if (o.split && R() < o.split) { const h = -H * R.range(.35, .7); pl.push([R.range(-.3, .3), .55, 1, 0]); pl[9][3] = (dz * .6 + h * .55 + fl * -h) / L(pl[9]); }
    g.with(shoreFrame(p, 0, top), q => q.gem(pl, { bevel: o.bevel ?? .06, round: o.round ?? .8, jit: o.jit ?? .03, seed: i * 7.3, loc: [s, top, 0], size: 8 })); i++;
  }
}
/** Loose boulders along the waterline. */
export function boulders(g, loop, o = {}) { const R = rng(o.seed ?? 21), n = Math.round(loop.len * (o.density ?? .7)); for (let i = 0; i < n; i++) { const p = loop[Math.floor((i + R()) / n * loop.length) % loop.length], s = R.range(o.s?.[0] ?? .28, o.s?.[1] ?? .62); g.tint = R(); g.with({ ...shoreFrame(p, (o.out ?? .55) + R.range(-.2, .3), o.y + R.range(-.1, .35) * s) }, q => q.with({ r: [R.range(-.3, .3), R() * TAU, R.range(-.3, .3)] }, z => (o.make || ((t, a) => t.stone(a * 1.15, a * .85, a, { planes: o.planes ?? 13, seed: i * 3 + (o.seed ?? 0), bevel: a * (o.bevel ?? .22), round: o.round ?? .8 })))(z, s, i, R))); } }
/** Turf: height-mapped top plus a drooping lip. */
export function turf(g, land, o = {}) {
  const st = o.step ?? .34, reg = land.region(0, st), y = o.y || ((x, z, d) => land.top(x, z, d)); g.set(o.mat ?? M.GROUND, .5, 0); g.cap(reg, (x, z, d) => y(x, z, d ?? land.d(x, z)));
  if (o.lip === false) return; const droop = o.droop ?? .2, out = o.out ?? .16;
  for (const loop of land.rim(0, o.rim ?? .22, st)) { g.set(o.lipMat ?? o.mat ?? M.GROUND, .5, 0); const n = [0, .45, .8, 1]; g.band(loop, 5, (s, j, p) => { const k = droop * (.55 + .9 * noise2(p.x * 1.9 + 40, p.z * 1.9 + 9) + (o.drip ?? .5) * Math.max(0, noise2(p.x * 4.1, p.z * 4.1 + 70) - .5)), q = [[-.12, 0], [out * .55, -.02], [out, -.07 - k * .12], [out * 1.05, -k * .55], [out * .75, -k], [-.12, -k * 1.05]][j]; return [q[0], y(p.x, p.z, 0) + q[1] + (j ? 0 : .01)]; }); }
}
/** Solid skirt behind the rocks so no gap shows through. */
export function skirt(g, land, y1, o = {}) { for (const loop of land.rim(0, .4)) { g.set(o.mat ?? M.ROCK, o.tint ?? .3, o.aux ?? .6); g.band(loop, 3, (s, j) => [[-.1, .05 * j / 3, .12, o.flare ?? .3][j], mix(-.12, y1, j / 3)]); } }
/** Water: a disc with rings that get wider outward. */
export function sea(g, y, R = 120, o = {}) { g.set(o.mat ?? M.WATER, .5); const n = o.seg ?? 48, rows = o.rows ?? 14, b = g.count, cx = o.c?.[0] ?? 0, cz = o.c?.[1] ?? 0; for (let j = 0; j <= rows; j++) { const r = R * (j / rows) ** (o.pow ?? 2); for (let i = 0; i <= n; i++) { const a = i / n * TAU, x = cx + Math.cos(a) * r, z = cz - Math.sin(a) * r; g.v([x, y, z], [0, 1, 0], [x, z, 0]); } } const w = n + 1; for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = b + j * w + i; g.quad(a, a + w, a + w + 1, a + 1); } }
/** Pennant on a pole. x of loc runs 0..1 from hoist to fly. */
export function flag(g, p, o = {}) { const h = o.pole ?? .7, w = o.w ?? .75, fh = o.h ?? .26, dir = o.dir ?? .6; g.set(o.poleMat ?? M.METAL, .5); g.tube([p, [p[0], p[1] + h, p[2]]], o.r ?? .022, { seg: 5, sub: 1 }); g.set(o.poleMat ?? M.METAL, .5); g.with({ p: [p[0], p[1] + h, p[2]] }, q => q.ball(.045, { seg: 7 })); g.set(M.CLOTH, o.tint ?? .5, 0, 0); g.with({ p: [p[0], p[1] + h - fh * .62, p[2]], r: [0, dir, 0] }, q => q.surf((u, v) => { const k = o.swallow ? 1 - .25 * u : 1 - .82 * u, c = o.swallow ? -Math.abs(v - .5) * 2 * u * .28 * w + .28 * w * u : 0; return [w * u * (o.swallow ? .8 : 1) - c * 0 + (o.swallow ? w * .28 * u * Math.abs(v * 2 - 1) : 0), (v - .5) * fh * k, .05 * Math.sin(u * 6.5) * u]; }, 14, 4, { loc: (u, v) => [u, v, 0], swayFn: u => .07 * u })); }
/** Turned finial from a radius profile. */
export function finial(g, p, h = .6, r = .09, o = {}) { g.set(o.mat ?? M.METAL, .5); g.with({ p }, q => q.lathe((o.prof || [[1, 0], [.45, .1], [.3, .2], [.95, .32], [1, .42], [.55, .54], [.25, .62], [.45, .7], [.2, .78], [.02, 1]]).map(([a, b]) => [Math.max(a * r, .003), b * h]), { seg: 12, crease: 80 })); }

// ---- helpers for the second set of styles -------------------------------------------------------------------
/** Stretches of a shore loop that lie in front of a curtain wall, on both sides of a bridge head. Each run is a list of
 *  loop points with .s, the distance along the run. o.reach how far out from the wall, o.max longest run, o.end gap to the towers. */
export function quayRuns(c, loop, o = {}) {
  const { plan, land } = c, n = loop.length, step = loop.len / n, end = o.end ?? .5, ok = loop.map(p => { if (land.isIslet?.(p.x, p.z) || c.onPath(p.x, p.z, o.pad ?? -.1)) return false; for (const f of plan.W.values()) { const dx = p.x - f.ox, dz = p.z - f.oz, u = dx * f.ux + dz * f.uz, q = dx * f.nx + dz * f.nz; if (q > 0 && q < (o.reach ?? 4) && u > f.r0 + end && u < f.L - f.r1 - end) return true; } return false; });
  const i0 = ok.indexOf(false), runs = []; let run = null; if (i0 < 0) return runs; for (let k = 1; k <= n; k++) { const i = (i0 + k) % n; if (ok[i]) { if (!run) runs.push(run = []); run.push({ ...loop[i], s: run.length * step }); } else run = null; }
  return runs.filter(r => r.length * step >= (o.min ?? 1)).map(r => { r.len = r.length * step; return r; });
}
/** Low retaining wall of separate blocks on the shore either side of a bridge head. o.cap adds a course of wider cap blocks. */
export function quay(g, c, loop, o = {}) {
  const R = rng(o.seed ?? 77), rows = o.rows ?? 4, bh = o.bh ?? .3, th = o.th ?? .42; for (const r of quayRuns(c, loop, o)) for (let j = o.cap ? -1 : 0; j < rows; j++) { let s = j % 2 ? 0 : -.2; while (s < r.len - .15) { const w = Math.min(R.range(...(j < 0 ? o.capLen ?? [.5, .85] : o.len ?? [.42, .72])), r.len - s), p = r[clamp(Math.round((s + w / 2) / r.len * r.length), 0, r.length - 1)], cap = j < 0; g.set(cap ? o.capMat ?? o.mat ?? M.TRIM : o.mat ?? M.TRIM, R(), 0, 0); if (cap || R() >= (o.gaps ?? 0) * (j ? 0 : 1)) g.with(shoreFrame(p, (o.out ?? .22) + R.range(0, .035), (o.y ?? .14) - j * bh), q => q.box(w * .97, cap ? bh * .62 : bh * .96, cap ? th + .12 : th, { r: o.r ?? .045, jit: .015, seed: j * 31 + s, loc: [s, j * bh, 0] })); s += w; } }
}
/** Sprites that always face the viewer: snow, sparks, fireflies, mist. fn(i, R) -> {p, s, tint, aux, sway} or null. Needs 'FX' in st.glass
 *  (or a cutout in the shader); in surface() p.l.xy is the corner -1..1. */
export function motes(g, n, fn, o = {}) { const R = rng(o.seed ?? 31); for (let i = 0; i < n; i++) { const q = fn(i, R); if (!q) continue; g.set(o.mat ?? M.FX, q.tint ?? R(), q.aux ?? 0, q.sway ?? 0); const b = g.count; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.v(q.p, [0, 0, 1], [x, y, q.s ?? .05]); g.quad(b, b + 1, b + 2, b + 3); } }
