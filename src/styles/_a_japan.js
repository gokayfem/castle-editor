// Timber-and-tile parts for the woodblock keep: concave hip-and-gable roofs, square battered towers, half-timbering.
import * as K from '../kit/lib.js';
import { sideFrame } from '../kit/annex.js';
const { M, TAU, PI, clamp, mix } = K;
const Q = PI / 2;

/** Half-round pan-and-cover tile section across the slope: s in tile units. */
const bump = (s, h) => { const f = s - Math.floor(s); return f < .5 ? Math.sin(f * TAU) * h : 0; };
/** One concave slope. z(v), y(v), half(v): the slope runs from v0 (top) to 1 (eave); tiles run straight down it and are cut at half(v). */
function slope(g, o) {
  const n = Math.max(6, Math.round(o.w * 2 / o.tile)), nu = n * 5, nv = o.nv ?? 7, h = o.tile * .27, w = o.w;
  const f = (u, q) => { const v = mix(o.v0, 1, q), H = o.half(v), x = clamp((u * 2 - 1) * w, -H, H), e = clamp((v - o.flat) / (1 - o.flat)), s = Math.abs(x) / w; return [x, o.y(v) + o.lift * s ** 3.6 * e * e + bump(u * n, h), o.z(v) + .05 * e * s ** 5]; };
  g.set(M.ROOF, o.tint ?? .5, 0); g.surf(f, nu, nv, { flip: true, loc: (u, q) => [u * n, q * o.len, 0] });
  // eave: tile ends, then the pale board and rafter tips under them
  const E = K.sample(t => f(t, 1).map((c, i) => i === 1 ? c - bump(t * n, h) : c), 24); g.set(M.D, .5); g.tube(E.map(p => [p[0], p[1] - .015, p[2]]), .042, { seg: 5, sub: 1, cap: false });
  for (let i = 0; i < n; i++) { const p = f((i + .25) / n, 1); g.with({ p: [p[0], p[1] - h * .35, p[2] + .015] }, q => q.ball(h * .95, { seg: 6 })); }
  g.set(M.B, .5); g.surf((u, q) => { const p = E[Math.round(u * 24)]; return [p[0] * .985, p[1] - .045 - q * .15, p[2] - .045 - q * .05]; }, 24, 1, { flip: true, loc: (u, q) => [u * w * 2, q, 3] });
  g.set(M.WOOD, .1, .8); g.surf((u, q) => { const p = E[Math.round(u * 24)]; return [mix(p[0], p[0] * .75, q), p[1] - .19 - q * .02, mix(p[2] - .12, p[2] * .72, q)]; }, 24, 1);
}
const hip = (g, P, r) => { g.set(M.D, .35); g.tube(P, t => r * (1 - .12 * t), { seg: 7, sub: 3 }); const e = P[P.length - 1], d = P[P.length - 2], l = Math.hypot(e[0] - d[0], e[2] - d[2]) || 1; g.set(M.METAL, .5); g.with({ p: [e[0] + (e[0] - d[0]) / l * .03, e[1] + .02, e[2] + (e[2] - d[2]) / l * .03] }, q => q.ball(r * 1.12, { seg: 8 })); };

/** Pent roof between two storeys: four slopes from the inner rectangle out to upturned eaves. */
export function pentRoof(g, { ex, ez = ex, ix, iz = ix, y, h, lift = .3, tile = .21 }) {
  const Y = v => y + h * ((1 - v) * .55 + .45 * (1 - v) ** 2.2);
  for (let k = 0; k < 4; k++) { const odd = k & 1, eo = odd ? ex : ez, io = odd ? ix : iz, w = odd ? ez : ex, wi = odd ? iz : ix; g.with({ r: [0, k * Q, 0] }, q => slope(q, { w, tile, v0: 0, flat: 0, lift, nv: 5, len: 1, y: Y, z: v => mix(io, eo, v), half: v => mix(wi, w, v) })); }
  for (const sx of [1, -1]) for (const sz of [1, -1]) hip(g, K.sample(v => [sx * mix(ix, ex, v), Y(v) + lift * v * v + .05, sz * mix(iz, ez, v)], 5), .085);
}
/** Hip-and-gable roof, ridge along z. gz: half length of the gabled part, tg: where the hips begin down the slope. */
export function gableRoof(g, { ex, ez, y, h, gz, tg = .56, lift = .32, tile = .21, fish = 1 }) {
  const Y = v => y + h * ((1 - v) * .6 + .4 * (1 - v) ** 2.3), Zh = v => v < tg ? gz : mix(gz, ez, (v - tg) / (1 - tg)), gi = gz - .2;
  for (const k of [1, 3]) g.with({ r: [0, k * Q, 0] }, q => slope(q, { w: ez, tile, v0: 0, flat: tg, lift, nv: 9, len: 2, y: Y, z: v => ex * v, half: Zh }));
  for (const k of [0, 2]) g.with({ r: [0, k * Q, 0] }, q => {
    slope(q, { w: ex, tile, v0: tg, flat: tg, lift, nv: 5, len: 1, y: Y, z: v => mix(gi, ez, (v - tg) / (1 - tg)), half: v => ex * v });
    const W = ex * tg, top = K.sample(v => [ex * v * tg, Y(v * tg) - .1], 6); q.set(M.B, .5); q.with({ p: [0, 0, gi - .05] }, z => z.extrude([[-W, Y(tg) - .06], [W, Y(tg) - .06], ...[...top].reverse(), ...top.slice(1).map(([a, b]) => [-a, b])], .08, { bevel: .005, bs: 1, crease: 20 }));
    for (const s of [1, -1]) { // barge boards under the verge tiles
      const P = K.sample(v => [s * ex * v * tg, Y(v * tg), 0], 6); q.set(M.WOOD, .95); q.tube(P.map(p => [p[0], p[1] - .13, gz - .06]), .05, { seg: 5, sub: 2, fy: 1.7 }); q.set(M.METAL, .5); q.tube(P.map(p => [p[0] * .97, p[1] - .055, gz + .0]), .034, { seg: 5, sub: 2 }); q.set(M.D, .35); q.tube(P.map(p => [p[0], p[1] + .045, gz - .03]), .075, { seg: 6, sub: 2 });
      q.set(M.METAL, .5); q.with({ p: [s * ex * tg, Y(tg) + .06, gz + .0] }, z => z.ball(.085, { seg: 8 }));
    }
    q.set(M.METAL, .5); q.with({ p: [0, Y(0) - .34, gi + .07] }, z => { z.ball(.1, { s: [1.1, 1, .5], seg: 8 }); z.with({ p: [0, -.13, 0] }, w => w.ball(.055, { s: [1, 1.4, .5], seg: 6 })); for (const s of [1, -1]) z.with({ p: [s * .13, -.05, 0] }, w => w.ball(.06, { s: [1.3, .8, .5], seg: 6 })); });
  });
  for (const sx of [1, -1]) for (const sz of [1, -1]) hip(g, K.sample(q => { const v = mix(tg, 1, q); return [sx * ex * v, Y(v) + lift * q * q + .05, sz * Zh(v)]; }, 5), .088);
  ridgeCap(g, Y(0), gz, fish);
}
/** Ridge along z at height y: boxed tiles, a gold line and a shachi at each end. */
function ridgeCap(g, y0, gz, fish) {
  g.set(M.D, .5); g.with({ p: [0, y0 + .08, 0] }, q => q.box(.17, .26, gz * 2 + .04, { r: .03, div: [0, 0, 6] })); g.set(M.D, .2); g.with({ p: [0, y0 + .22, 0] }, q => q.box(.25, .07, gz * 2 + .1, { r: .03, div: [0, 0, 6] })); g.set(M.METAL, .5); for (const s of [1, -1]) g.with({ p: [s * .092, y0 + .13, 0] }, q => q.box(.02, .04, gz * 2, { r: .008 }));
  if (fish) for (const s of [1, -1]) { // shachi: head down on the ridge, tail flicked up
    const b = [0, y0 + .24, s * (gz - .05)], P = [[0, -.02, .05], [0, .1, .09], [0, .24, .03], [0, .36, -.04], [0, .5, .0]].map(p => [b[0], b[1] + p[1] * fish, b[2] + p[2] * s * fish]); g.set(M.METAL, .5); g.tube(P, t => mix(.105, .022, t ** .8) * fish, { seg: 7, sub: 3 }); g.with({ p: P[4], r: [s * .2, 0, 0] }, q => { for (const a of [-.6, .2, .9]) q.with({ r: [a * s, 0, 0] }, z => z.leaf(.07, .17 * fish, { bend: .4, nv: 3, nu: 2 })); }); g.with({ p: [b[0], b[1] + .02, b[2] + s * .1] }, q => q.ball(.09 * fish, { seg: 7 }));
  }
}
/** Verge of a gable end facing +z: bargeboard, gold line, tile roll and the pendant under the peak. P: points down one side. */
function verge(q, P, z, k = 1) {
  for (const s of [1, -1]) { const A = P.map(([x, y]) => [s * x, y]), e = A[A.length - 1]; q.set(M.WOOD, .3); q.tube(A.map(p => [p[0], p[1] - .15 * k, z - .06]), .055 * k, { seg: 5, sub: 2, fy: 2.1 }); q.set(M.METAL, .5); q.tube(A.map(p => [p[0] * .985, p[1] - .055, z]), .032 * k, { seg: 5, sub: 2 }); q.set(M.D, .35); q.tube(A.map(p => [p[0], p[1] + .05, z - .03]), .078 * k, { seg: 6, sub: 2 }); q.set(M.METAL, .5); q.with({ p: [e[0], e[1] + .05, z] }, w => w.ball(.088 * k, { seg: 8 })); }
  q.set(M.METAL, .5); q.with({ p: [0, P[0][1] - .36 * k, z - .03] }, w => { w.ball(.12 * k, { s: [1.1, 1, .5], seg: 8 }); w.with({ p: [0, -.16 * k, 0] }, v => v.ball(.065 * k, { s: [1, 1.5, .5], seg: 6 })); for (const s of [1, -1]) w.with({ p: [s * .15 * k, -.05 * k, 0] }, v => v.ball(.07 * k, { s: [1.3, .8, .5], seg: 6 })); });
}
/** Height of a kirizuma slope: v 0 at the ridge, 1 at the eave; passes just over the wall head and the straight gable under it. */
const fall = (hw, eo, y, rise) => { const ex = hw + eo, h0 = rise + .12 + rise * .06, c = v => (1 - v) * .74 + .26 * (1 - v) ** 2.3, k = c(hw / ex), h = (h0 - .1) / (1 - k); return { ex, Y: v => y + h0 - h + h * c(v) }; };
/** Plain gabled roof of a hall, ridge along x. o: {L, D, y, rise} */
export function kirizuma(g, { L, D, y, rise, eave = .5, over = .42, tile = .2, lift = .16, fish = .7, small }) {
  const { ex, Y } = fall(D / 2, eave, y, rise), w = L / 2 + over, k = small ? .6 : 1;
  g.with({ r: [0, Q, 0] }, z => {
    for (const s of [1, 3]) z.with({ r: [0, s * Q, 0] }, q => slope(q, { w, tile, v0: 0, flat: 0, lift, nv: small ? 4 : 9, len: 2, y: Y, z: v => ex * v, half: () => w }));
    for (const s of [0, 2]) z.with({ r: [0, s * Q, 0] }, q => { const P = K.sample(v => [ex * v, Y(v) + lift * v * v], small ? 4 : 8); verge(q, P, w + .02, k);
      q.set(M.WOOD, .1, .8); for (const e of [1, -1]) q.surf((u, v) => { const t = clamp(u, 0, .999) * (P.length - 1), i = Math.floor(t), f = t - i; return [e * mix(P[i][0], P[i + 1][0], f), mix(P[i][1], P[i + 1][1], f) - .1, mix(w, w - over - .06, v)]; }, 8, 1, { flip: e < 0 }); });
    if (!small) ridgeCap(z, Y(0), w - .02, fish); else { z.set(M.D, .3); z.with({ p: [0, Y(0) + .05, 0] }, q => q.box(.13, .14, w * 2, { r: .03 })); }
  });
}
/** One tiled slope leaning on a wall behind it. */
export function hisashi(g, { L, D, y, rise, eave = .42, over = .3, tile = .2, lift = .12 }) {
  const z = v => mix(-D / 2 + .02, D / 2 + eave, v), sl = rise / D, Y = v => { const t = (z(v) + D / 2) / D; return y + .12 + rise * (1 - t) - rise * .1 * Math.sin(PI * clamp(t)) - (t > 1 ? 0 : 0) + (t > 1 ? (t - 1) * D * sl * .45 : 0); }, w = L / 2 + over;
  slope(g, { w, tile, v0: 0, flat: 0, lift, nv: 7, len: 1.4, y: Y, z, half: () => w });
  for (const s of [1, -1]) { const P = K.sample(v => [s * (w - .02), Y(v) + lift * v * v, z(v)], 7); g.set(M.WOOD, .3); g.tube(P.map(p => [p[0] - s * .05, p[1] - .15, p[2]]), .055, { seg: 5, sub: 2, fy: 2.1 }); g.set(M.D, .35); g.tube(P.map(p => [p[0], p[1] + .05, p[2]]), .078, { seg: 6, sub: 2 }); g.set(M.METAL, .5); g.tube(P.map(p => [p[0] + s * .02, p[1] - .055, p[2]]), .032, { seg: 5, sub: 2 }); const e = P[P.length - 1]; g.with({ p: [e[0], e[1] + .05, e[2] + .02] }, q => q.ball(.088, { seg: 8 })); }
  g.set(M.D, .4); g.with({ p: [0, y + rise + .2, -D / 2 + .1] }, q => q.box(w * 2, .2, .2, { r: .03 }));
}
/** Square cap roof with a gilt finial, for posts, turrets and belfries. */
export function capRoof(g, y, r, h, o = {}) {
  pentRoof(g, { ex: r, ix: .035, y, h, lift: o.lift ?? r * .22, tile: o.tile ?? .16 }); const t = y + h, s = o.s ?? r; g.set(M.METAL, .5); g.with({ p: [0, t - .03, 0] }, q => q.lathe([[.11 * s, 0], [.17 * s, .06 * s], [.17 * s, .12 * s], [.07 * s, .18 * s], [.05 * s, .3 * s], [.14 * s, .42 * s], [.1 * s, .54 * s], [.02 * s, .74 * s]], { seg: 9 }));
}
/** Timber frame over plaster on a building: stone footing, posts, rails and a framed gable, all broken around the openings. */
export function timbering(g, c) {
  const { W, D, H, rise, lean } = c;
  for (let i = 0; i < 4; i++) {
    if (lean && i === 2) continue; const L = i % 2 ? D : W, ops = c.ops.filter(q => Math.floor(q.s) === i).map(q => { const x = (q.s - i - .5) * L, z = c.plan.size(q), p = q.kind === 'door' ? .2 : .16; return [x - z.w / 2 - p, x + z.w / 2 + p, q.kind === 'door' ? -1 : q.v - .14, (q.kind === 'door' ? 0 : q.v) + z.h + p]; });
    const free = (y0, y1, a, b) => { let R = [[a, b]]; for (const o of ops) if (o[3] > y0 && o[2] < y1) R = R.flatMap(([p, q]) => [[p, Math.min(q, o[0])], [Math.max(p, o[1]), q]]).filter(([p, q]) => q - p > .12); return R; }, up = (x, y0, y1, w, t = .4) => { const hit = ops.filter(o => o[0] < x + w / 2 && o[1] > x - w / 2); let R = [[y0, y1]]; for (const o of hit) R = R.flatMap(([p, q]) => [[p, Math.min(q, o[2])], [Math.max(p, o[3]), q]]).filter(([p, q]) => q - p > .12); g.set(M.WOOD, t); for (const [p, q] of R) beam(g, [x, p], [x, q], w, .1, .015); };
    g.with(sideFrame(c, i, 0, 0, 0), () => {
      g.set(M.A, .8); for (const [a, b] of free(0, .5, -L / 2 - .06, L / 2 + .06)) K.slab(g, b - a, .62, .16, [(a + b) / 2, .16, .02], { r: .03 });
      g.set(M.WOOD, .45); for (const y of [.54, H - .1]) for (const [a, b] of free(y - .08, y + .08, -L / 2 - .05, L / 2 + .05)) beam(g, [a, y], [b, y], .15, .12, .02);
      for (const s of [-1, 1]) up(s * (L / 2 - .07), .5, H, .16, .3); const n = Math.max(2, Math.round(L / 1.15)); for (let j = 1; j < n; j++) up(mix(-L / 2, L / 2, j / n), .5, H - .1, .11);
      if (rise && i % 2 && !lean) { const T = y => (1 - (y - H) / rise) * L / 2 - .12; for (const f of [.36, .68]) { const y = H + rise * f; g.set(M.WOOD, .45); for (const [a, b] of free(y - .07, y + .07, -T(y), T(y))) beam(g, [a, y], [b, y], .12, .1, .015); } up(0, H, H + rise - .35, .13); for (const s of [-1, 1]) up(s * L * .22, H, H + rise * .5, .1); }
    });
  }
}

/** Square plan as a polar radius, unit half-width. */
export const sq = a => 1 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)));
/** Angle -> [face 0..3, offset -1..1 across it]. */
export const faceOf = a => { const k = Math.round(a / Q); return [((k % 4) + 4) % 4, Math.tan(a - k * Q), k]; };
export const beam = (g, a, b, w, d, z, o = {}) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); g.with({ p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z], r: [0, 0, Math.atan2(dy, dx)] }, q => q.box(l, w, d, { r: .012, ...o })); };
/** Dark lattice or shutter set in a frame. */
export function shutter(g, x, y, w, h, z, o = {}) { g.set(M.WOOD, .05, .5); g.with({ p: [x, y, z] }, q => q.box(w, h, .05, { r: .01 })); const n = Math.max(2, Math.round(w / (o.gap ?? .12))); g.set(M.WOOD, o.tint ?? .35); for (let i = 0; i < n; i++) g.with({ p: [x - w / 2 + (i + .5) * w / n, y, z + .035] }, q => q.box(w / n * .5, h, .04, { r: .008 })); if (o.frame !== 0) { g.set(M.WOOD, .7); for (const s of [1, -1]) { beam(g, [x - w / 2 - .04, y + s * h / 2], [x + w / 2 + .04, y + s * h / 2], .06, .1, z + .02); beam(g, [x + s * w / 2, y - h / 2], [x + s * w / 2, y + h / 2], .06, .1, z + .02); } } }

/** Flowering cherry: leaning trunk, wide crooked limbs, flat clouds of blossom held out at the tips. cloud(g, centre, radius, R) */
export function cherry(g, p, h, R, cloud) {
  const lean = R() * TAU, lx = Math.sin(lean) * h * .1, lz = Math.cos(lean) * h * .1, fork = [p[0] + lx, p[1] + h * .36, p[2] + lz]; g.set(M.TRUNK, .5);
  g.tube([[p[0], p[1] - .12, p[2]], [p[0] - lx * .5, p[1] + h * .16, p[2] - lz * .5], fork], t => h * mix(.075, .055, t) * (1 + .9 * (1 - t) ** 5), { seg: 8, sub: 4, jit: .2 });
  const tips = [], n = 6; for (let i = 0; i < n; i++) {
    const a = lean + (i + R.range(-.25, .25)) / n * TAU, L = h * R.range(.42, .62), up = h * R.range(.16, .4), P = t => [fork[0] + Math.sin(a + .35 * Math.sin(t * 3 + i)) * L * t, fork[1] + up * (t * 1.5 - t * t * .5), fork[2] + Math.cos(a + .35 * Math.sin(t * 3 + i)) * L * t]; g.set(M.TRUNK, .5); g.tube([P(0), P(.33), P(.66), P(1)], t => h * mix(.042, .012, t), { seg: 6, sub: 3, jit: .15 }); tips.push([P(1), .17]);
    for (const s of [-1, 1]) { const b = P(.6), e = [b[0] + Math.sin(a + s * .9) * L * .42, b[1] + h * R.range(.05, .16), b[2] + Math.cos(a + s * .9) * L * .42]; g.set(M.TRUNK, .5); g.tube([b, [mix(b[0], e[0], .5), mix(b[1], e[1], .3), mix(b[2], e[2], .5)], e], h * .011, { seg: 5, sub: 2 }); if (s > 0 || i % 2) tips.push([e, .135]); }
  }
  tips.push([[fork[0], fork[1] + h *   .5, fork[2]], .17], [[fork[0] + h * .16, fork[1] + h * .44, fork[2] - h * .1], .14]); g.set(M.TRUNK, .5); g.tube([fork, [fork[0] + .04, fork[1] + h * .25, fork[2]], [fork[0], fork[1] + h * .46, fork[2]]], t => h * mix(.04, .012, t), { seg: 6, sub: 2 });
  for (const [e, r] of tips) cloud(g, e, h * r, R);
}
