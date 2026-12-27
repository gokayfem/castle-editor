// Extensions, paths and the tops of the special buildings. Like annex.js, everything is put together from hooks a style
// already has (bridge parapets, corbels, door and window trims, tower bodies and roofs), and every step can be overridden.
// Frame for stairs and balconies: the face is flat, +X along it to the right, +Z out, y = 0 at the foot (stairs) or on the
// floor (balcony). Round hosts and left-hand flights are bent and mirrored afterwards by settle().
import { carve } from '../core/mesher.js';
import { Geo } from '../core/geo.js';
import * as K from './lib.js';
import { outline } from './annex.js';
const { M, TAU, PI, clamp, mix, rng } = K;

/** Copy the triangles of q whose centre passes `keep` into g. */
function graft(g, q, keep) {
  const P = q.P.a, N = q.N.a, L = q.L.a, D = q.D.a, at = new Map(), was = [g.mat, g.tint, g.aux, g.sway], get = i => { let n = at.get(i); if (n === undefined) { const p = i * 3, d = i * 4; g.mat = D[d]; g.tint = D[d + 1]; at.set(i, n = g.v([P[p], P[p + 1], P[p + 2]], [N[p], N[p + 1], N[p + 2]], [L[p], L[p + 1], L[p + 2]], D[d + 2], D[d + 3])); } return n; };
  for (let i = 0; i < q.I.length; i += 3) { const a = q.I[i], b = q.I[i + 1], c = q.I[i + 2]; if (keep && !keep((P[a * 3] + P[b * 3] + P[c * 3]) / 3)) continue; g.tri(get(a), get(b), get(c)); } g.set(...was);
}
/**
 * The style's own bridge parapet as a single run. along 'x': from o.p towards +X, facing out to +Z. along 'z': towards +Z,
 * facing +X (face 1) or -X (face -1). slope: climb per metre. A style whose bridge has no plain parapet sets railShort.
 */
export function railRun(g, c, len, o = {}) {
  const { k } = c, rails = k.railShort || k.rails; if (!rails || len < .35) return; const q = new Geo(), w = c.m.bridgeW, sl = o.slope || 0; q.set(M.TRIM, .5); rails.call(k, q, { ...c, L: len, w, b: {}, na: 0, piers: len > 3.4 ? [len / 2] : [], y1: -1.6, docks: true, eachArch() {} });
  if (sl) for (let i = 0; i < q.count; i++) { const j = i * 3, z = q.P.a[j + 2], n = q.N.a; q.P.a[j + 1] += z * sl; n[j + 2] -= sl * n[j + 1]; const l = Math.hypot(n[j], n[j + 1], n[j + 2]) || 1; n[j] /= l; n[j + 1] /= l; n[j + 2] /= l; }
  const [x, y, z] = o.p, f = o.face || 1; if (o.along === 'z') g.with({ p: [x - f * w / 2, y, z] }, t => graft(t, q, a => a * f > .02)); else g.with({ p: [x, y, z - w / 2], r: [0, PI / 2, 0] }, t => graft(t, q, a => a < -.02));
}
/** Mirror a left-hand flight, then wrap it around a round host. */
export function settle(g, e) {
  const P = g.P.a, N = g.N.a, n = g.count; if (e.dir < 0) { for (let i = 0; i < n; i++) { P[i * 3] *= -1; N[i * 3] *= -1; } for (let i = 0; i < g.I.length; i += 3) { const a = g.I[i + 1]; g.I[i + 1] = g.I[i + 2]; g.I[i + 2] = a; } }
  if (e.R) for (let i = 0; i < n; i++) { const j = i * 3, a = P[j] / e.R, r = e.R + P[j + 2], s = Math.sin(a), c = Math.cos(a), x = N[j], z = N[j + 2]; P[j] = s * r; P[j + 2] = c * r - e.R; N[j] = x * c + z * s; N[j + 2] = -x * s + z * c; }
}

export const EXTRA_KIT = {
  // ---- stairs. c: {L run of the steps, T run with the landing, H climb, n, tread, w, R, foot: starts in the water}
  stairs(g, c) { const { k } = c; k.stairMass(g, c); k.treads(g, c); k.stairRails(g, c); k.stairDeco?.(g, c); },
  /** Solid masonry under the flight with an arch below the landing. */
  stairMass(g, c) {
    const { L, T, H, n, tread, w, k } = c, y1 = c.foot ? -1.4 : -.5, up = H / n, z0 = -.14, b = T - .34, a = Math.max(L * .4, b - 2.1), r = (b - a) / 2, ya = a / tread * up, sp = Math.max(.12, Math.min(ya - .4 - r * .45, H - .5 - r)), hh = Math.min(r, H - .52 - sp), open = r > .42 && hh > .3 && ya > .9; c.arch = open ? { x: (a + b) / 2, r, sp, hh } : null; g.set(k.stairMat ?? k.wallMat ?? M.WALL, .5);
    const lo = x => !open || x < a || x > b ? y1 : sp + hh * Math.sqrt(Math.max(0, 1 - ((x - (a + b) / 2) / r) ** 2)), hi = x => Math.min(H, (Math.floor(x / tread + 1e-6) + 1) * up) - .05, S = new Set([0, T]); for (let i = 0; i <= n; i++) { S.add(i * tread); S.add((i + .5) * tread); } for (let i = 1; i < 5; i++) S.add(mix(L, T, i / 5)); if (open) for (let i = 0; i <= 16; i++) S.add(a + (b - a) * (.5 - .5 * Math.cos(i / 16 * PI))); const X = [...S].filter(x => x <= T).sort((p, q) => p - q).filter((x, i, A) => !i || x - A[i - 1] > .004);
    const quad = (p, nn) => { const b = p.map(q => g.v(q, nn, q)); g.quad(...b); }, cols = (x0, x1, l0, l1, t, z, sg) => { const m = Math.max(1, Math.ceil((t - Math.min(l0, l1)) / .45)); for (let j = 0; j < m; j++) { const f = j / m, e = (j + 1) / m, p = [[x0, mix(l0, t, f), z], [x1, mix(l1, t, f), z], [x1, mix(l1, t, e), z], [x0, mix(l0, t, e), z]]; quad(sg > 0 ? p : p.reverse(), [0, 0, sg]); } };
    for (let i = 0; i < X.length - 1; i++) { const p = X[i], q = X[i + 1], mid = (p + q) / 2, in0 = open && mid > a && mid < b; cols(p, q, in0 ? lo(p + 1e-4) : y1, in0 ? lo(q - 1e-4) : y1, hi(mid), w, 1); if (in0) { const s = 1e-4, A = [p, lo(p + s)], B = [q, lo(q - s)], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; quad([[A[0], A[1], z0], [B[0], B[1], z0], [B[0], B[1], w], [A[0], A[1], w]].reverse(), [(B[1] - A[1]) / l, -(B[0] - A[0]) / l, 0]); } }
    for (let i = 0; i < n; i++) quad([[i * tread, i ? i * up - .05 : y1, z0], [i * tread, i ? i * up - .05 : y1, w], [i * tread, (i + 1) * up - .05, w], [i * tread, (i + 1) * up - .05, z0]], [-1, 0, 0]); const m = Math.ceil((H - y1) / .5); for (let j = 0; j < m; j++) { const f = mix(y1, H - .05, j / m), e = mix(y1, H - .05, (j + 1) / m); quad([[T, f, w], [T, f, z0], [T, e, z0], [T, e, w]], [1, 0, 0]); } if (open) for (const [x, s] of [[a, 1], [b, -1]]) { const p = [[x, y1, z0], [x, y1, w], [x, sp, w], [x, sp, z0]]; quad(s > 0 ? p.reverse() : p, [s, 0, 0]); }
    if (open) { g.set(M.TRIM, .5); g.with({ p: [c.arch.x, sp, w - .02] }, q => K.arch(q, { shape: 'round', w: 1, h: .5, tw: .15, td: .1, n: 9, seed: c.seed, ell: [r * 2, hh * 2] })); }
    g.set(M.TRIM, .4); K.slab(g, .34, H + .3, .3, [T - .15, (H + .3) / 2 - .35, w - .11], { r: .05, div: [0, 4, 0], loc: [T, 0, 0] });
  },
  treads(g, c) { const { L, T, H, n, tread, w, k } = c, up = H / n, R = rng(c.seed + 2), m = k.treadMat ?? M.PATH; for (let i = 0; i < n - 1; i++) { g.set(m, R()); K.slab(g, tread + .07, .1, w + .16, [(i + .5) * tread - .03, (i + 1) * up - .045, w / 2 - .02], { r: .03, div: [0, 0, 0], seed: i }); } g.set(m, .5); K.slab(g, T - L + tread + .06, .12, w + .16, [(T + L - tread) / 2 - .02, H - .055, w / 2 - .02], { r: .035, div: [4, 0, 1] }); },
  stairRails(g, c) { const { L, T, H, n, tread, w } = c, s = H / L; railRun(g, c, L - tread * .3, { p: [tread * .3, s * tread * .3 + .06, w + .04], slope: s * (1 - .1 / L) }); railRun(g, c, T - L, { p: [L, H, w + .04] }); railRun(g, c, w - .02, { along: 'z', p: [T, H, .02] }); },

  // ---- balcony. c: {w, d}
  balcony(g, c) { const { k, w, d } = c; k.balconyFloor(g, c); k.brackets(g, c); railRun(g, c, w, { p: [-w / 2, 0, d] }); for (const s of [1, -1]) railRun(g, c, d - .12, { along: 'z', face: s, p: [s * w / 2, 0, .04] }); k.balconyDeco?.(g, c); },
  balconyFloor(g, c) { const { w, d, k } = c, n = Math.ceil(w / .24); g.set(k.floorMat ?? M.TRIM, .5); K.slab(g, w + .1, .13, d + .2, [0, -.065, d / 2 - .06], { div: [n, 0, 1], r: .04 }); K.slab(g, w - .06, .13, d + .08, [0, -.18, d / 2 - .1], { div: [n, 0, 0], r: .04, loc: [3, 0, 0] }); },
  brackets(g, c) { const { w, d, k } = c, n = Math.max(2, Math.round(w / .72)), h = Math.min(.62, d * .62); for (let i = 0; i < n; i++) { g.set(k.corbelMat ?? M.TRIM, K.hash(i, 4)); g.with({ p: [mix(-w / 2 + .2, w / 2 - .2, n > 1 ? i / (n - 1) : .5), -.22 - h / 2, d * .4] }, q => q.box(.19, h, d * .86, { r: .045, div: [0, 4, 0], seed: i, warp: s => { const t = clamp((s[1] + h / 2) / h) ** 1.2; s[2] = (s[2] + d * .43) * (.2 + .8 * t) - d * .43; } })); } },

  // ---- dock. origin on the shore, +Z out to sea. c: {w, len, n, st: run of the steps, drop: down to the deck, side: 1, -1 boat, 9 none}
  dock(g, c) {
    const { k, w, len, n, st, drop } = c, y1 = c.land.water - .7 - c.y0, R = rng(c.seed); for (let i = 0; i < n; i++) { const y = -(i + 1) * drop / n, h = y - .06 - y1; g.set(k.stairMat ?? k.wallMat ?? M.WALL, R()); if (i < n - 1) g.with({ p: [0, y1 + h / 2, (i + .5) * st / n] }, q => q.box(w * .94, h, st / n + .03, { r: .04, div: [1, Math.ceil(h / .5), 0], jit: .012, seed: i, loc: [0, y1 + h / 2, i * .3] })); if (i < n - 1) { g.set(k.treadMat ?? M.PATH, R()); K.slab(g, w + .06, .1, st / n + .07, [0, y - .05, (i + .5) * st / n + .03], { r: .03, seed: i }); } }
    g.set(k.treadMat ?? M.PATH, .5); K.slab(g, w + .2, .14, .7, [0, -.04, -.26], { r: .04 });
    g.with({ p: [0, -drop, st - .1] }, q => { k.dockDeck(q, { ...c, L: len + .1, b: {}, piers: [], na: 0, y1: y1 + drop, docks: true, eachArch() {} }); const m = Math.max(2, Math.round(len / 1.5)); for (let i = 0; i < m; i++) for (const s of [-1, 1]) k.dockPost(q, c, [s * (w / 2 + .02), 0, mix(.45, len - .12, i / (m - 1))], y1 + drop, i); });
    if (c.side !== 9) g.with({ p: [c.side * (w / 2 + .72), c.land.water - c.y0, st + len * .62], r: [0, c.side * .06, 0] }, q => k.boat?.(q, c));
  },
  dockDeck(g, c) { const { w, L } = c, n = Math.round(L / .27), R = rng(c.seed + 4); g.set(M.WOOD, .3); for (const x of [-1, 1]) K.slab(g, .13, .15, L, [x * w * .34, -.16, L / 2], { div: [0, 0, 3] }); for (let i = 0; i < n; i++) { g.set(M.WOOD, R()); K.slab(g, w + R.range(-.06, .08), .08, L / n - .025, [R.range(-.02, .02), -.04, (i + .5) * L / n], { r: .02, seed: i, rot: [0, R.range(-.015, .015), 0] }); } },
  dockPost(g, c, p, y1, i) { g.set(M.WOOD, K.hash(i, 3)); g.tube([[p[0], y1, p[2]], [p[0], .42, p[2]]], .1, { seg: 9, sub: 3 }); g.with({ p: [p[0], .42, p[2]] }, q => q.lathe([[.1, -.02], [.1, .02], [.02, .05]], { seg: 9 })); g.set(M.CLOTH, .5); g.with({ p: [p[0], .2, p[2]] }, q => q.lathe(K.fillet([[.1, 0], [.125, .02], [.125, .1], [.1, .12]], .02, 2), { seg: 9 })); },
  /** A small rowing boat, water at y = 0. */
  boat(g, c) {
    const L = 1.25, wd = u => .43 * (1 - Math.abs(u) ** 2.6) + .015, rim = u => .3 + .16 * u * u, keel = u => -.16 + .3 * Math.abs(u) ** 3, hull = (k, dy, lo = -9) => (a, b) => { const u = a * 2 - 1, t = (b - .5) * PI, s = Math.sin(t), q = Math.cos(t) ** .7; return [Math.sign(s) * Math.abs(s) ** .8 * wd(u) * k, mix(rim(u), Math.max(lo, keel(u) + dy), q), u * L * (k < 1 ? .97 : 1)]; };
    g.set(M.WOOD, .4); g.surf((a, b) => hull(1, 0)(a, 1 - b), 16, 10, {}); g.set(M.WOOD, .75); g.surf(hull(.9, .07, .07), 16, 10, {}); g.set(M.TRIM, .5); for (const s of [-1, 1]) g.tube(Array.from({ length: 11 }, (_, i) => { const u = i / 5 - 1; return [s * wd(u) * .96, rim(u) + .01, u * L]; }), .035, { seg: 6, sub: 2 }); g.set(M.WOOD, .2); for (const z of [-.45, .3]) K.slab(g, wd(z / L) * 1.7, .05, .2, [0, .17, z], {}); g.with({ p: [.1, .3, 0], r: [.05, .25, .1] }, q => { q.set(M.WOOD, .9); q.tube([[0, 0, -.8], [0, .04, .8]], .025, { seg: 6 }); q.with({ p: [0, .045, .85] }, b => b.box(.13, .03, .36, { r: .012 })); });
  },

  // ---- paths. c: {pts, w, y}: world frame
  paving(g, c) {
    const { pts, w, y, land } = c, R = rng(c.seed), n = Math.max(2, Math.round(w / .42)); let d = 0, next = .1; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; while (next < d + L) { const t = (next - d) / L, x = mix(a[0], b[0], t), z = mix(a[1], b[1], t), odd = R() < .5 ? .25 : -.25; for (let j = 0; j < n; j++) { const s = ((j + .5 + odd * .6) / n - .5) * w + R.range(-.05, .05), px = x - uz * s + ux * R.range(-.07, .07), pz = z + ux * s + uz * R.range(-.07, .07); if (land.d(px, pz) > -.1) continue; g.set(M.PATH, R()); g.with({ p: [px, Math.max(y - .1, land.top(px, pz)) + .01, pz], r: [0, Math.atan2(ux, uz) + R.range(-.35, .35), 0] }, q => q.stone(w / n * R.range(.46, .58), .055, R.range(.19, .25), { planes: 11, seed: i * 9 + j })); } next += .43; } d += L; }
  },

  // ---- round buildings: the style's own tower body, a porch for the door. A style whose towers are not rooms (stems, ribs,
  // stilts) sets roundWall, usually to room() from parts.js.
  roundBody(g, c) { const { k } = c; (k.roundWall || k.towerBody).call(k, g, c); if (c.plain) for (const o of c.ops) { const a = o.s * TAU, z = c.plan.size(o), r = c.R * k.prof(clamp((o.v + z.h * .4) / c.H), a, c); g.with({ p: K.polar(a, r, o.v), r: [0, a, 0] }, q => (k.hallWinTrim || k.winTrim)?.(q, { ...c, m: { ...c.m, win: z } }, 1, o)); } g.set(M.TRIM, .5); k.cornice(g, c, c.H, c.R); for (const o of c.doors) g.with({ r: [0, o.s * TAU, 0] }, q => k.porch(q, { ...c, m: { ...c.m, gate: c.plan.size(o) } })); },
  cornice(g, c, y, r) { g.lathe(K.fillet([[r - .06, y - .22], [r + .05, y - .2], [r + .1, y - .06], [r + .17, y - .02], [r + .17, y + .1], [r - .06, y + .12]], .025, 2), { seg: 48, vy: true, crease: 45 }); },
  porch(g, c) {
    const { k, R } = c, z = c.m.gate, pw = z.w + .62, ph = z.h + .34, dp = .95, z1 = R + .42; g.set(k.wallMat ?? M.WALL, .5); carve(g, { u0: -pw / 2, u1: pw / 2, v0: -.5, v1: ph, w0: 0, w1: dp, step: .4, vstep: .4, fine: .08, round: .05, openings: [{ u: 0, v: -.6, w: z.w, h: z.h + .6, shape: z.shape, round: .04, depth: .42 }], map: (u, v, w) => [u, v, z1 - dp + w], loc: (u, v, w) => [u, v, w] });
    g.with({ p: [0, 0, z1] }, q => k.door(q, { ...c, t: .34 })); g.with({ p: [0, 0, z1 - dp / 2 + .02], r: [0, PI / 2, 0] }, q => k.gable(q, c, { L: dp, D: pw, y: ph - .04, rise: pw * .42, eave: .13, verge: .1, rows: 4, sag: 0, small: true }));
  },

  // ---- tops
  /** Windmill cap. The sails are a part of their own, so they can turn. */
  millTop(g, c) { const { k, R, H } = c; if (k.roundWall) k.ceiling(g, c); k.spireRoof(g, c, H + .1, R * 1.03, .58 * R / 1.55); g.set(M.WOOD, .4); g.with({ p: [0, H - .28, R * .9] }, q => { q.box(.62, .5, .7, { r: .05 }); }); g.set(M.METAL, .5); g.tube([[0, H - .28, R * .6], [0, H - .28, R + .62]], .1, { seg: 10 }); },
  /** Four sails in the plane z = 0, turning about the origin. c: {l: length} */
  sails(g, c) {
    const { l } = c, w = l * .27; g.set(M.METAL, .5); g.ball(.17, { seg: 12 }); for (let i = 0; i < 4; i++) g.with({ r: [0, 0, i * PI / 2 + .35] }, q => {
      q.set(M.WOOD, .3); K.slab(q, .1, l, .1, [0, l / 2, 0], { r: .025, div: [0, 4, 0] }); q.with({ r: [0, -.2, 0] }, s => { const a = l * .2, n = Math.round((l - a) / .3); s.set(M.WOOD, .6); K.slab(s, .045, l - a, .045, [w, (l + a) / 2, 0], { r: .012 }); K.slab(s, .04, l - a, .04, [w * .5, (l + a) / 2, -.02], { r: .012 }); for (let j = 0; j <= n; j++) K.slab(s, w + .05, .04, .04, [w / 2, mix(a, l - .02, j / n), 0], { r: .012 }); s.set(c.k.sailMat ?? M.CLOTH, .5, .5); s.with({ p: [w * .52, mix(a, l, .53), -.045] }, b => b.box(w * .92, (l - a) * .88, .022, { r: .008, div: [3, 7, 0], warp: p => { p[2] -= .07 * Math.cos(p[0] / w * PI) * (1 - (2 * p[1] / l) ** 2); } })); });
    });
  },
  /** Open stage with a bell, under the style's own spire. */
  belfry(g, c) {
    const { k, W, D, H } = c, y = H, h = 2.05, A = W * .92, B = D * .92, sh = K.isClosed(c.m.win.shape) ? 'round' : c.m.win.shape, o = outline(A, B), side = i => i % 2 ? B : A, w = i => side(i) * .56, hh = 1.46; g.set(M.TRIM, .5); K.slab(g, W + .34, .16, D + .34, [0, y + .02, 0], { div: [6, 0, 6] }); K.slab(g, W + .16, .14, D + .16, [0, y - .14, 0], { div: [6, 0, 6], loc: [4, 0, 0] });
    g.set(k.hallMat ?? k.wallMat ?? M.WALL, .5); carve(g, { u0: 0, u1: o.len, v0: y + .04, v1: y + h, w0: -.3, w1: 0, wrap: true, step: .4, vstep: .4, fine: .08, round: .05, openings: [0, 1, 2, 3].map(i => ({ u: o.st[i] + side(i) / 2 - .13, v: y + .3, w: w(i), h: hh, shape: sh, round: .04 })), map: (u, v, q) => { const [x, z] = o.map(u, q); return [x, v, z]; }, loc: (u, v, q) => [u, v, q] });
    for (let i = 0; i < 4; i++) g.with({ r: [0, i * PI / 2, 0] }, q => { const z = (i % 2 ? A : B) / 2; g.set(M.TRIM, .5); q.with({ p: [0, y + .3, z] }, t => { K.arch(t, { shape: sh, w: w(i), h: hh, tw: .13, td: .1, len: .24, seed: i }); K.slab(t, w(i) + .34, .11, .2, [0, -.05, .04], {}); }); });
    g.set(M.PATH, .5); K.slab(g, A - .3, .12, B - .3, [0, y + .16, 0], {}); g.set(M.WOOD, .4); K.slab(g, A - .5, .16, .16, [0, y + 1.68, 0], {}); g.set(M.METAL, .5); g.with({ p: [0, y + .74, 0] }, q => q.lathe(K.fillet([[.02, .14], [.44, .1], [.52, 0], [.6, 0], [.52, .12], [.38, .4], [.32, .72], [.2, .88], [.02, .88]], .03, 2), { seg: 24, crease: 50 })); g.with({ p: [0, y + .7, 0] }, q => q.ball(.12, { seg: 9 }));
    g.set(M.TRIM, .5); K.slab(g, A + .32, .15, B + .32, [0, y + h + .02, 0], { div: [6, 0, 6], loc: [7, 0, 0] }); k.spireRoof(g, c, y + h + .1, Math.min(A, B) * .5 * 1.3, .78 * Math.min(A, B) / 2.5);
  },
  /** Closes the room under roofs that do not cover it. */
  ceiling(g, c) { const { k, R, H } = c; g.set(k.floorMat ?? M.PATH, .5); g.lathe([[R * .99, H + .08], [R * .6, H + .2], [.02, H + .26]], { seg: 48, vy: false }); },
  rotundaTop(g, c) { const { k, R, H } = c; if (k.roundWall) k.ceiling(g, c); k.spireRoof(g, c, H + .12, R * 1.03, .7 * Math.sqrt(R / 2.7)); },
};
