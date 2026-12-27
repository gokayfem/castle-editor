// Buildings and flying buttresses. Everything is assembled from hooks a style already has (window and door trims, tile
// shape, tower roof, cliffs), so a style gets matching buildings for free and overrides only what should differ.
// building frame: origin at the centre of the footprint, +Z the front, X along the ridge. sides: 0 front 1 right 2 back 3 left.
// buttress frame: origin where the arch leaves the masonry, +Z out to the pier.
import { carve } from '../core/mesher.js';
import * as K from './lib.js';
const { M, TAU, PI, clamp, mix, smooth, rng } = K;
import { smax } from '../core/rng.js';

const T = .34, RC = .13;
/** Rounded rectangle walked counter-clockwise from the front left corner. */
export function outline(W, D) {
  const S = [W, D, W, D].map(x => x - 2 * RC), A = RC * PI / 2, st = []; let u = 0; for (const s of S) { st.push(u); u += s + A; }
  const at = q => { q = (q % u + u) % u; let i = 3; while (i > 0 && st[i] > q) i--; const a = q - st[i], o = i % 2 ? D / 2 : W / 2, L = S[i], x = a <= L ? a - L / 2 : L / 2, f = clamp((a - L) / A, 0, 1) * PI / 2, z = i % 2 ? W / 2 : D / 2; return { i, x: x + Math.sin(f) * RC, z: z - RC + Math.cos(f) * RC, nx: Math.sin(f), nz: Math.cos(f), f: clamp((x + RC * Math.sin(f)) / (2 * o) + .5) }; };
  return { len: u, st, S, at, map(q, w) { const p = at(q), x = p.x + p.nx * w, z = p.z + p.nz * w, c = [1, 0, -1, 0][p.i], s = [0, 1, 0, -1][p.i]; return [x * c + z * s, -x * s + z * c]; } };
}
export const sideFrame = (c, i, x = 0, y = 0, out = 0) => ({ p: [[x, y, c.D / 2 + out], [c.W / 2 + out, y, -x], [-x, y, -c.D / 2 - out], [-c.W / 2 - out, y, x]][i], r: [0, i * PI / 2, 0] });

export const ANNEX = {
  // ---- buildings
  hall(g, c) { const { k } = c; k.hallBody(g, c); k.hallTrim?.(g, c); k.hallDeco?.(g, c); },
  hallBody(g, c) {
    const { W, D, H, rise, f, k, m } = c, o = outline(W, D), sz = q => c.plan.size(q); g.set(k.hallMat ?? k.wallMat ?? M.WALL, .5);
    const ops = c.ops.map(q => { const z = sz(q), i = Math.floor(q.s), door = q.kind === 'door'; return { u: o.st[i] + (q.s - i) * f.side(i).L - RC, v: door ? -.6 : q.v, w: z.w, h: z.h + (door ? .6 : 0), shape: z.shape, splay: door ? 0 : .16, round: .04 }; });
    const N = 480, tab = Float32Array.from({ length: N + 1 }, (_, i) => { const p = o.at(Math.min(i / N * o.len, o.len - 1e-4)); return f.top(p.i, p.f) - (k.roofSink ?? .05); }), top = u => { const q = ((u / o.len) % 1 + 1) % 1 * N, i = Math.floor(q); return tab[i] + (tab[i + 1] - tab[i]) * (q - i); };
    carve(g, { u0: 0, u1: o.len, v0: -.5, v1: H + rise, w0: -T, w1: 0, wrap: true, step: .42, vstep: .45, fine: .095, round: .05, openings: ops, extra: rise ? (u, v, w, d) => Math.max(d, (v - top(u)) * .8) : null, map: (u, v, w) => { const [x, z] = o.map(u, w); return [x, v, z]; }, loc: (u, v, w) => [u, v, w] });
    for (const q of c.ops) {
      const z = sz(q), i = Math.floor(q.s), x = (q.s - i - .5) * f.side(i).L, cc = { ...c, m: { ...m, win: z, slit: z, gate: z }, t: T };
      if (q.kind === 'door') { g.with(sideFrame(c, i, x), w => k.door(w, cc, q)); continue; }
      g.with(sideFrame(c, i, x, q.v), w => (k.hallWinTrim || k.winTrim)?.(w, cc, 1, q)); g.with(sideFrame(c, i, x, q.v, -.23), w => k.hallWinFill ? k.hallWinFill(w, cc, q) : k.winFill ? k.winFill(w, cc, q) : k.slitFill?.(w, cc));
    }
  },
  quoins: true,
  hallTrim(g, c) {
    const { W, D, H, rise, k, lean } = c, R = rng(c.seed + 3); if (k.plinth !== false) for (let i = 0; i < 4; i++) { if (lean && i === 2) continue; const L = i % 2 ? D : W, cut = c.ops.filter(q => q.kind === 'door' && Math.floor(q.s) === i).map(q => { const x = (q.s - i - .5) * L, w = c.plan.size(q).w / 2 + .16; return [x - w, x + w]; }); let run = [[-L / 2 - .06, L / 2 + .06]]; for (const [a, b] of cut) run = run.flatMap(([p, q]) => [[p, a], [b, q]]); g.set(M.TRIM, .45); for (const [a, b] of run) if (b - a > .1) g.with(sideFrame(c, i, 0, 0, .02), q => K.slab(q, b - a, .42, .14, [(a + b) / 2, .04, 0], { loc: [a + i * 9, 0, 0] })); }
    if (k.quoins) for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { if (lean && b < 0) continue; const n = Math.max(2, Math.round((H - .3) / .36)), h = (H - .28) / n; for (let j = 0; j < n; j++) { const s = j % 2, w = s ? .46 : .3, d = s ? .3 : .46; g.set(M.TRIM, R()); g.with({ p: [a * (W / 2 - w / 2 + .045), .26 + (j + .5) * h, b * (D / 2 - d / 2 + .045)] }, q => q.box(w, h * .95, d, { r: .045, jit: .012, seed: j + a * 3 + b * 7 })); } }
    if (k.stringcourse !== false && !rise) for (let i = 0; i < 4; i++) { const L = i % 2 ? D : W; g.set(M.TRIM, .5); g.with(sideFrame(c, i, 0, H - .34, .03), q => K.slab(q, L + .1, .12, .12, [0, 0, 0], { loc: [i * 5, 0, 0] })); g.with(sideFrame(c, i, 0, H * .47, .02), q => K.slab(q, L + .06, .1, .09, [0, 0, 0], { loc: [i * 5, 0, 0] })); }
  },
  door(g, c) { const z = c.m.gate, k = c.k; k.gateTrim?.(g, { ...c, t: .3 }, 1); g.set(M.WOOD, .5); const hy = K.headY(z.shape, z.w * .98, z.h); g.with({ p: [0, 0, -.2] }, q => K.planks(q, { w: z.w * .98, h: z.h, n: Math.max(3, Math.round(z.w / .2)), top: x => Math.max(.2, hy(x)), d: .08, seed: c.seed })); g.set(M.METAL, .5); g.with({ p: [z.w * .27, z.h * .42, -.12] }, q => q.ball(.045, { seg: 7 })); g.set(M.PATH, .5); K.slab(g, z.w + .5, .14, .5, [0, .02, .24], { jit: .02 }); },

  // ---- roofs
  hallRoof(g, c) {
    const { k, rise, lean, W, D, H, kind } = c; if (c.top) return k[c.top](g, c); if (!rise) return k.keepTop(g, c); if (lean) return k.leanRoof(g, c);
    k.gable(g, c, { L: W, D, y: H, rise }); k.roofDeco?.(g, c); if (kind === 'chapel') k.fleche?.(g, c); if (kind === 'house' || kind === 'hall') k.chimney?.(g, c, [W * .27, H + rise * .45, -D * .2], rise * .85 + .35); if (kind === 'manor') { if (c.cell === 0) { k.chimney?.(g, c, [-W * .3, H + rise * .45, -D * .2], rise * .85 + .35); k.dormer?.(g, c, -W * .27); } } if (kind === 'hall') for (const x of W > 4.4 ? [-W * .27, W * .02] : [0]) k.dormer?.(g, c, x);
  },
  eaveOut: .3, vergeOut: .26, roofSag: .09, hallRows: null,
  /** Two tiled slopes with a slightly sagging ridge, bargeboards and ridge tiles. o: {L, D, y, rise} */
  gable(g, c, o) {
    const { k } = c, eo = o.eave ?? k.eaveOut, L = o.L + 2 * (o.verge ?? k.vergeOut), hw = o.D / 2, sl = o.rise / hw, y0 = o.y - eo * sl * .72, len = Math.hypot(hw + eo, o.rise), fl = Math.min(.12, eo * .4), P = t => [(hw + eo) * (1 - t), mix(y0, o.y + o.rise, t) - fl * Math.sin(t * PI) * .9 + fl * .55 * (1 - t) ** 5], sag = (x, t) => -(o.sag ?? k.roofSag) * (1 - (2 * x / L) ** 2) * t;
    const N = 9, A = K.sample(P, N), loop = [...A.map(([z, y]) => [z, y]), ...A.slice(0, -1).reverse().map(([z, y]) => [-z, y])], inn = loop.map(([z, y]) => [z * .985, y - .13]).reverse(), Q = [...loop, ...inn, loop[0]]; g.set(k.roofMat ?? M.ROOF, .5, .7);
    g.surf((u, v) => { const x = (u - .5) * (L - .02), i = v * (Q.length - 1), a = Math.floor(Math.min(i, Q.length - 2)), f = i - a, z = mix(Q[a][0], Q[a + 1][0], f), y = mix(Q[a][1], Q[a + 1][1], f); return [x, y + sag(x, 1 - Math.abs(z) / (hw + eo)), -z]; }, 6, Q.length - 1, {});
    if (k.barge !== false) for (const s of [-1, 1]) { g.set(k.bargeMat ?? M.WOOD, .5); const pr = A.map(([z, y]) => [z, y]), up = [...pr, ...pr.slice(0, -1).reverse().map(([z, y]) => [-z, y])]; g.with({ p: [s * (L / 2 - .03), 0, 0], r: [0, PI / 2, 0] }, q => q.sweep(up.map(([z, y]) => [z, y - .06]), K.rrect(.2, .09, .02, 2, 0, 0))); }
    const rows = o.rows ?? k.hallRows ?? Math.max(3, Math.round(len / (k.tileH ?? .27))); for (const r of [0, PI]) { g.set(k.roofMat ?? M.ROOF, .5, 0); g.with({ r: [0, r, 0] }, q => K.slopes(q, { L, prof: P, sag, rows, w: k.tileW, shape: 'round', thick: .028, lift: .045, ...k.tileOpt, ...k.slopeOpt, seed: r + c.seed })); }
    k.ridge?.(g, c, { ...o, L, y: o.y + o.rise, sag });
  },
  ridge(g, c, o) { const n = Math.max(2, Math.round(o.L / .34)), R = rng(c.seed); for (let i = 0; i < n; i++) { const x = (i + .5) / n * o.L - o.L / 2; g.set(c.k.ridgeMat ?? M.ROOF, R(), 0); g.with({ p: [x, o.y + o.sag(x, 1) + .01, 0], r: [0, 0, R.range(-.03, .03)] }, q => q.box(o.L / n * 1.04, .15, .22, { r: .06, jit: .01, seed: i, div: [0, 0, 2], warp: s => { s[1] -= Math.abs(s[2]) * .7; } })); } if (o.small) return; for (const s of [-1, 1]) K.finial(g, [s * (o.L / 2 - .08), o.y + .03, 0], c.kind === 'chapel' ? .75 : .42, c.kind === 'chapel' ? .1 : .07); },
  /** One slope that leans on the castle wall behind it. */
  leanRoof(g, c) {
    const { k, W, D, H, rise } = c, eo = k.eaveOut, L = W + 2 * k.vergeOut * .7, sl = rise / D, P = t => [mix(D / 2 + eo, -D / 2 + .02, t), mix(H - eo * sl, H + rise, t) - .07 * Math.sin(t * PI)], sag = (x, t) => -.05 * (1 - (2 * x / L) ** 2) * t, A = K.sample(P, 6), Q = [...A, ...A.map(([z, y]) => [z, y - .13]).reverse(), A[0]]; g.set(k.roofMat ?? M.ROOF, .5, .7);
    g.surf((u, v) => { const x = (u - .5) * (L - .02), i = v * (Q.length - 1), a = Math.floor(Math.min(i, Q.length - 2)), f = i - a, z = mix(Q[a][0], Q[a + 1][0], f); return [-x, mix(Q[a][1], Q[a + 1][1], f) + sag(x, .5), z]; }, 5, Q.length - 1, {});
    if (k.barge !== false) for (const s of [-1, 1]) { g.set(k.bargeMat ?? M.WOOD, .5); g.with({ p: [s * (L / 2 - .03), 0, 0], r: [0, PI / 2, 0] }, q => q.sweep([...A].map(([z, y]) => [-z, y - .06]).reverse(), K.rrect(.18, .08, .02, 2, 0, 0))); }
    g.set(k.roofMat ?? M.ROOF, .5, 0); K.slopes(g, { L, prof: P, sag, rows: Math.max(3, Math.round(Math.hypot(D + eo, rise) / (k.tileH ?? .27))), w: k.tileW, shape: 'round', thick: .028, lift: .045, ...k.tileOpt, ...k.slopeOpt, seed: c.seed }); g.set(M.TRIM, .5); K.slab(g, L, .12, .16, [0, H + rise + .02, -D / 2 + .1], {});
    k.chimney?.(g, c, [W * .3, H + rise * .4, -D * .1], rise * .7 + .9);
  },
  chimney(g, c, p, h) { g.set(c.k.wallMat ?? M.WALL, .6); g.with({ p: [p[0], p[1] + h / 2, p[2]] }, q => q.box(.42, h, .42, { r: .05, div: [0, 3, 0], jit: .02, seed: 4 })); g.set(M.TRIM, .4); K.slab(g, .54, .13, .54, [p[0], p[1] + h + .02, p[2]], {}); for (const s of [-1, 1]) { g.set(M.ROOF, .4, .4); g.with({ p: [p[0] + s * .1, p[1] + h + .06, p[2]] }, q => q.lathe([[.085, 0], [.065, .22], [.085, .25], [.05, .25]], { seg: 9 })); } },
  dormer(g, c, x) { const { D, H, rise, k } = c, y = H + rise * .22, z = D / 2 * .8, w = .78, h = .62; g.with({ p: [x, y, z - .3] }, q => { q.set(k.wallMat ?? M.WALL, .5); q.with({ p: [0, h / 2 - .1, 0] }, b => b.box(w, h, .7, { r: .04 })); q.with({ p: [0, .06, .35] }, b => { const cc = { ...c, m: { ...c.m, win: { ...c.m.win, w: .36, h: .4 }, slit: { ...c.m.win, w: .36, h: .4 } } }; b.set(M.GLASS, .3); K.pane(b, { ...cc.m.win, z: .012 }); b.set(M.TRIM, .5); K.arch(b, { ...cc.m.win, tw: .08, td: .07, len: .16, seed: 2 }); }); q.with({ p: [0, 0, -.12], r: [0, PI / 2, 0] }, b => k.gable(b, c, { L: .72, D: w, y: h - .1, rise: .42, eave: .12, verge: .1, rows: 3, sag: 0, small: true })); }); },
  /** Small tower roof reused on turrets and spires: hands the style's own roof a tiny tower. */
  spireRoof(g, c, y, r, kk) { const { k } = c, s = { ...c, R: r / k.eave, H: y - k.drumH - .02, kk, k: Object.assign({ ...k }, { roofRows: Math.max(4, Math.round((k.roofRows ?? 12) * Math.min(1, kk * 1.15))), tileW: Math.min(k.tileW ?? .24, .19) }), idx: 0, mini: true, ops: [] }; k.roof(g, s); k.finial?.(g, s); },
  turret(g, c, x, z, y, r = .56) { const { k } = c; g.with({ p: [x, 0, z] }, q => { q.set(k.wallMat ?? M.WALL, .5); q.lathe(K.fillet([[.03, y - 1.35], [r * .5, y - 1.0], [r * .95, y - .55], [r, y - .3], [r, y + 1.05], [r - .16, y + 1.05], [r - .16, y + .2], [.02, y + .2]], .04, 2), { seg: 22, vy: true, crease: 45 }); q.set(M.TRIM, .5); for (const [h, w] of [[y - .34, .05], [y + 1.0, .06]]) q.lathe(K.fillet([[r - .02, h - .06], [r + w, h - .05], [r + w, h + .06], [r - .02, h + .07]], .02, 2), { seg: 22, vy: true }); q.set(M.GLASS, .2); for (const a of [0, 1, 2, 3]) q.with({ p: K.polar(a * PI / 2 + PI / 4, r + .005, y + .25), r: [0, a * PI / 2 + PI / 4, 0] }, w => K.pane(w, { shape: c.m.slit.shape, w: .15, h: .42 })); k.spireRoof(q, c, y + 1.05, r * 1.18, .42); }); },
  keepTop(g, c) {
    const { k, W, D, H, h } = c; for (let i = 0; i < 4; i++) { const L = i % 2 ? D : W, t = i % 2 ? W : D; g.with({ r: [0, i * PI / 2, 0] }, q => k.battlement(q, { ...c, h: H + .3, t: t + .16, L }, -L / 2 - .05, L / 2 + .05, 1)); }
    g.set(M.PATH, .5); g.with({ p: [0, H - .02, 0] }, q => q.box(W - .5, .16, D - .5, { r: .03, div: [6, 0, 6] })); const a = W / 2 - .02, b = D / 2 - .02; for (const [x, z] of [[-a, b], [a, b], [a, -b], [-a, -b]]) k.turret(g, c, x, z, H, Math.min(.6, W * .15)); k.flag?.(g, { ...c, H: H + .1 - k.drumH - c.m.roofH * .001 - .3, kk: .001, k });
  },
  fleche(g, c) { const { k, W, H, rise } = c, y = H + rise, x = c.skipL ? W * .12 : -W * .22, r = .5; g.with({ p: [x, 0, 0] }, q => { q.set(k.wallMat ?? M.WALL, .5); q.with({ p: [0, y + .1, 0] }, b => b.box(r * 2, 1.35, r * 2, { r: .06, div: [2, 2, 2], jit: .015, seed: 3 })); q.set(M.TRIM, .5); K.slab(q, r * 2 + .16, .12, r * 2 + .16, [0, y + .76, 0], {}); q.set(M.GLASS, .4); for (let i = 0; i < 4; i++) q.with({ r: [0, i * PI / 2, 0] }, s => s.with({ p: [0, y - .02 + (i % 2 ? 0 : .06), r + .008] }, w => { w.set(M.GLASS, .4); K.pane(w, { shape: c.m.win.shape, w: .3, h: .58 }); w.set(M.TRIM, .5); K.arch(w, { shape: c.m.win.shape, w: .3, h: .58, tw: .08, td: .07, len: .16, seed: i }); })); k.spireRoof(q, c, y + .82, r * 1.28, .72); }); },

  // ---- flying buttresses
  brace(g, c) {
    const { k, K: B, L, yT, yE, w, link } = c; if (!B.fly) return k.stepped(g, c); const th = Math.min(.5, yT * .16);
    if (link) { k.flyer(g, c, { a: yT, b: yE, th, span: true }); k.flyerEnds?.(g, c); return; }
    const pt = k.pierTop?.(c) ?? Math.max(c.base + 1.2, yT * (B.fly > 1 ? .8 : .7)); k.bracePier(g, c, pt); if (B.fly > 1) { k.flyer(g, c, { a: yT, b: pt - .15, th: th * .85, rise: .62 }); k.flyer(g, c, { a: yT * .62, b: pt * .5, th: th * .85, rise: .62 }); } else k.flyer(g, c, { a: yT, b: pt - .1, th: B.web ? th * 1.5 : th, web: B.web });
  },
  /** One arch. a, b: height of its back at the masonry and at the pier. span: a full arch between two structures. */
  flyer(g, c, o) {
    const { k, L, w } = c, e = o.span ? L : L - .3, top = z => mix(o.a, o.b, z / L) - .1 * Math.sin(z / L * PI) * (o.span ? -1 : 1), lo = Math.min(o.a, o.b), by = o.span ? Math.min(lo - o.th - .3, Math.max(.1, lo - o.th - L * .42)) : Math.max(c.base * .5, o.b - (o.a - o.b) * (o.rise ?? 1) - o.th * (o.web ? 2.4 : 1.5) - .25), cz = o.span ? L / 2 : 0, A = o.span ? L / 2 - .02 : e, B = (o.span ? top(L / 2) : o.a) - o.th - by, arc = t => [cz + Math.cos(t) * A, by + Math.sin(t) * B];
    const holes = []; if (o.web) for (const f of [.5, .72, .88]) { const z = e * f, y0 = by + B * Math.sqrt(Math.max(0, 1 - ((z - cz) / A) ** 2)), y1 = top(z) - .06, r = (y1 - y0) * .29; if (r > .07) holes.push([z, (y0 + y1) / 2, Math.min(r, .34)]); }
    g.set(k.braceMat ?? k.wallMat ?? M.WALL, .5); carve(g, { aux: () => 0, u0: -.14, u1: L + (o.span ? .14 : .05), v0: by - .12, v1: Math.max(o.a, o.b) + .15, w0: -w / 2, w1: w / 2, step: .24, vstep: .2, fine: .09, round: .06, spansU: holes.map(h => [h[0] - h[2] - .1, h[0] + h[2] + .1, .075]), spansV: holes.map(h => [h[1] - h[2] - .1, h[1] + h[2] + .1, .075]), map: (u, v, q) => [-q, v, u], loc: (u, v, q) => [u, v, q],
      extra: (u, v, q, d) => { const x = (u - cz) / A, y = Math.max(0, v - by) / B, r = Math.hypot(x, y); let s = smax(d, (v - top(clamp(u, 0, L))) * .9, .1); s = smax(s, (1 - r) * Math.min(A, B), .1); for (const h of holes) { const zx = u - h[0], zy = v - h[1], a = Math.atan2(zy, zx); s = smax(s, h[2] * (1 + .13 * Math.cos(a * 4)) - Math.hypot(zx, zy), .07); } return s; } });
    const P = K.sample(t => arc(mix(o.span ? .02 : .04, o.span ? PI - .02 : PI / 2, t)), 26), C = K.sample(t => { const z = mix(L, -.05, t); return [z, top(clamp(z, 0, L)) + .02]; }, 14);
    g.with({ r: [0, -PI / 2, 0] }, q => { q.set(M.TRIM, .45); q.sweep(P, K.rrect(.15, w + .08, .03, 2, .02, 0)); q.set(M.TRIM, .55); q.sweep(C, K.rrect(.13, w + .16, .04, 2, .02, 0)); }); if (k.crocket && !o.span) for (let i = 1; i < L / .55; i++) { const z = i * .55; k.crocket(g, c, [0, top(z) + .1, z], i); }
  },
  crocket(g, c, p, i) { g.set(M.TRIM, K.hash(i, 8)); g.with({ p, r: [.35, 0, 0] }, q => q.box(.13, .15, .13, { r: .05, seed: i })); },
  bracePier(g, c, top) {
    const { k, L, w, base } = c, b = w * 1.5, d = .84, H = top - base, y1 = base + H * .46, mat = k.braceMat ?? k.wallMat ?? M.WALL, lump = (y0, y, sx, sz, z, s) => { g.set(mat, .5); g.with({ p: [0, (y0 + y) / 2, z] }, q => q.box(sx, y - y0, sz, { r: .05, div: [1, Math.ceil((y - y0) / .4), 2], jit: .015, seed: s + c.seed, loc: [s * 5, (y0 + y) / 2, 0] })); }, cap = (y, sx, sz, z, h) => { g.set(M.TRIM, .5); g.with({ p: [0, y + h / 2, z] }, q => q.box(sx, h, sz, { r: .03, taper: .3, seed: y })); };
    lump(base - .4, y1, b * 1.28, d * 1.42, L + .1, 1); cap(y1 - .02, b * 1.36, d * 1.5, L + .1, .2); lump(y1, top, b, d, L, 2); g.set(M.TRIM, .4); K.slab(g, b * 1.45, .3, d * 1.6, [0, Math.max(base + .1, c.wet ? 0 - c.y0 - .5 : base + .1), L + .1], {}); K.slab(g, b * 1.2, .13, d * 1.2, [0, top, L], {}); k.pinnacle(g, c, [0, top + .06, L], w * 1.25);
  },
  pinnacle(g, c, p, s) { const h = s * 1.1, sh = s * 2.6; g.with({ p }, q => { q.set(c.k.wallMat ?? M.WALL, .6); q.with({ p: [0, h / 2, 0] }, b => b.box(s, h, s, { r: .04, seed: 5 })); q.set(M.TRIM, .5); for (let i = 0; i < 4; i++) q.with({ r: [0, i * PI / 2, 0] }, b => b.with({ p: [0, h, s / 2 - .02] }, t => t.extrude([[-s * .56, -.05], [s * .56, -.05], [0, s * .62]], .1, { bevel: .025 }))); q.set(c.k.pinnacleMat ?? M.ROOF, .5, .7); q.with({ p: [0, h + .02, 0] }, b => b.lathe([[s * .5, 0], [s * .36, sh * .25], [s * .2, sh * .6], [.03, sh]], { seg: 8, crease: 30 })); K.finial(q, [0, h + sh - .04, 0], s * .75, s * .16); }); },
  stepped(g, c) { const { k, w, yT, L } = c, b = w * 1.5, n = 3, mat = k.braceMat ?? k.wallMat ?? M.WALL; for (let i = 0; i < n; i++) { const y0 = i ? yT * .92 * i / n : Math.min(-.45, c.base - .4), y = yT * .92 * (i + 1) / n, d = L * mix(1.9, .75, i / (n - 1)), z = d / 2 - .1; g.set(mat, .5); g.with({ p: [0, (y0 + y) / 2, z] }, q => q.box(b * (1 - i * .08), y - y0, d, { r: .05, div: [1, Math.ceil((y - y0) / .4), 1], jit: .015, seed: i, loc: [i * 4, (y0 + y) / 2, 0] })); const e = i < n - 1 ? L * mix(1.9, .75, (i + 1) / (n - 1)) : .02; g.set(M.TRIM, .5); g.with({ r: [0, -PI / 2, 0] }, q => q.extrude([[-.05, y - .04], [d - .04, y - .04], [d + .02, y + .04], [e - .06, y + .1 + (d - e) * .75], [-.05, y + .1 + (d - e) * .75]], b * 1.12, { bevel: .03, crease: 40 })); } g.set(M.TRIM, .4); K.slab(g, b * 1.25, .4, L * 2.15, [0, .05, L * .95], {}); },
  /** Raised ground: turf on top and the style's own cliff around it. */
  terrace(g, c, y1) { const { k, land } = c; K.turf(g, land, { ...k.turfOpt, step: .3 }); K.skirt(g, land, y1); for (const loop of land.rim(0, .28)) { g.set(M.ROCK, .5); k.cliff(g, c, loop, y1); } },
};
