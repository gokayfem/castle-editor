import { C } from '../render/common.glsl.js';
import { carve } from '../core/mesher.js';
import { defineStyle, DEFAULT } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { BANKGLSL } from './_ge_sky.js';
import { SAND, skin, range, lump, crumb, clod, heap, scallop, clam, whelk, starfish, pebble, rag, cutBank, beachHeight } from './_ge_sand.js';
const { M, TAU, PI, clamp, mix, smooth, rng, hash } = K;
// all masonry is one packed sand. M_G bridge with scored joints, M_H scored roofs, M_HILL the beach, M_A shells, M_B starfish
const FL = 29, foot = t => t < .05 ? 1.40 : t < .355 ? 1.315 - .15 * (t - .05) / .305 : 0; // bucket: base ring, fluted third, plain drum
const prof = (t, a) => { t = clamp(t); if (t < .064) return 1.335 + .125 * Math.sin(Math.min(1, (t + .02) / .084) * PI) ** .6; if (t < .080) return 1.315; if (t < .345) { const b = 1.32 - .150 * (t - .066) / .28, f = Math.abs(((a / TAU * FL) % 1 + 1) % 1 * 2 - 1), e = smooth(.080, .10, t) * smooth(.345, .332, t); return b - .105 * e * f ** 1.9; } if (t < .356) return 1.10; return 1.135 - .135 * (t - .356) / .644; };
const cube = (g, w, h, d, i, o = {}) => g.box(w, h, d, { r: Math.min(.075, w * .2), div: [2, 2, 2], jit: .030, jf: 4.2, seed: i * 2.3, loc: [i * 1.7, 0, i], ...o });
const beach = c => (c.plan._beach ||= beachHeight(c));

export default defineStyle({
  id: 'sandcastle', n: 33, name: 'Sandcastle', blurb: 'Damp sand, shells and driftwood flags, with the tide on its way in.', accent: '#ff5a3c', chrome: { bg: '#efe0ca', ink: '#23506b', hi: '#e2683c' },
  horizon: 16.038, sun: { az: -156, el: 42, color: '#fff2dd', int: 1, soft: .0016 }, amb: { sky: '#ffffff', gnd: '#ffffff', k: 1 }, exposure: 1, tone: 'none',
  post: { ao: { k: .62, r: .7, tint: '#1c0d04' }, mirror: true, bloom: .10, bloomTh: 1.0, dof: { near: 7.5, far: 10, max: .0105, nearBand: 4.6, farBand: 3.4 } },
  land: { rough: .22, dome: .10 },
  metrics: { towerR: 1.52, towerH: 5.55, roofH: 1, wallH: 3.75, wallT: 1.25, gateH: 4.85, gateW: 2.75, gateT: 1.8, bridgeW: 2.0, gate: { w: 1.3, h: 2.35 }, win: { w: .62, h: .86, shape: 'round' }, slit: { w: .34, h: .74, shape: 'rect' } },
  kit: {
    prof, stringcourse: false, quoins: false, plinth: false, pilasters: false, barge: false, winSplay: 0, splitN: 0,
    towerBody(g, c) {
      const { R, H } = c, C0 = TAU * R; g.set(M.WALL, .5); const ops = c.ops.map(o => { const z = c.plan.size(o); return { u: ((o.s % 1 + 1) % 1) * C0, v: o.v, w: z.w, h: z.h, shape: z.shape, splay: 0, round: .035 }; }), ex = []; for (const q of [.012, .40, .752]) if (!c.ops.some(o => Math.abs((((o.s - q) % 1) + 1.5) % 1 - .5) < .12)) ex.push({ s: q + (hash(q * 100 | 0, c.idx) - .5) * .02, v: H * .53, w: .34, h: .74 }); for (const e of ex) ops.push({ u: ((e.s % 1 + 1) % 1) * C0, v: e.v, w: e.w, h: e.h, shape: 'rect', splay: 0, round: .035 });
      carve(g, { u0: 0, u1: C0, v0: -.5, v1: H, w0: R - .55, w1: R, wrap: true, step: C0 / FL / 5, vstep: .42, fine: .10, round: .03, openings: ops, spansV: [[-.02, .11 * H, .045], [.328 * H, .368 * H, .03]], extra: (u, v, w, d) => w > R - .12 && Math.abs(d) < .12 ? d - lump(u, v, w) * .03 : d, map: (u, v, w) => { const a = u / R, r = w * prof(v / H, a); return [Math.sin(a) * r, v, Math.cos(a) * r]; }, loc: (u, v, w) => [u, v, w] });
      for (const o of [...c.ops, ...ex]) { const z = o.kind ? c.plan.size(o) : { ...o, shape: 'rect' }, a = o.s * TAU, r = R * prof(o.v / H + .06, .046); g.set(M.GLASS, .5, .5); g.with({ p: [Math.sin(a) * (r - .30), o.v, Math.cos(a) * (r - .30)], r: [0, a, 0] }, q => K.pane(q, { shape: z.shape, w: z.w * 1.4, h: z.h * 1.12, aux: .5 })); }
      const Q = rng(c.seed * 7 + 2); g.set(M.WALL, .5); for (let i = 0; i < 34; i++) { const a = Q() * TAU, r = R * 1.41 + Q() * .26; crumb(g, Math.sin(a) * r, .01 + Q() * .03, Math.cos(a) * r, Q.range(.022, .062), Q, 5); }
    },
    merlonN: 13,
    towerTop(g, c) {
      const { R, H, k } = c, N = k.merlonN, rn = R * prof(1, 0), ro = R * 1.20, ri = ro - .36, NS = Math.round(N * 1.62), per = (n, fr) => Array.from({ length: n }, (_, i) => fr.map(f => (i + f) / n * TAU)).flat().concat(TAU), G = (a, n, k0, s) => smooth(k0 + s, k0 - s, Math.abs(((a / TAU * n) % 1 + 1) % 1 * 2 - 1));
      const h0 = H - 1.05, ys = H - .12, yc = H + .74, mh = .37; g.set(M.WALL, .7);
      // ribs that carry the bowl
      skin(g, per(NS, [0, .21, .235, .265, .5, .735, .765, .79]), [0, .05, .11, .2, .35, .5, .65, .76, .84, .87, .92, 1], (a, t) => { const env = mix(rn + .05, ro - .03, smooth(-.35, 1., t) ** 1.25), sl = (1 - G(a, NS, .52, .07)) * smooth(.885, .855, t) * smooth(.03, .09, t), r = mix(env, rn + .01 + .05 * t, sl); return [Math.sin(a) * r, mix(h0, ys, t), Math.cos(a) * r, .5]; }, { wrap: true, amp: .04, aux: (a, t) => (1 - G(a, NS, .52, .10)) * smooth(.06, .5, t) * .9 });
      // the bowl: up over the crown, down inside, across the heaped fill
      g.set(M.WALL, .5); const rows = [['w', 0], ['w', .05], ['w', .2], ['w', .4], ['w', .6], ['w', .76], ['w', .88], ['w', .97], ['t', .1], ['t', .36], ['t', .64], ['t', .92], ['i', .94], ['i', .72], ['i', .45], ['i', .15], ['f', .97], ['f', .85], ['f', .68], ['f', .48], ['f', .28], ['f', .1], ['f', 0]], yf = H + .50;
      const top = a => yc + mh * G(a, N, .74, .10) * (.80 + .36 * hash(Math.floor(a / TAU * N) % N, c.idx, 5));
      skin(g, per(N, [0, .07, .11, .135, .16, .22, .32, .44, .56, .68, .78, .84, .865, .89, .93]), range(0, rows.length - 1, rows.length - 1), (a, j) => {
        const [q, t] = rows[j], s = Math.sin(a), e = Math.cos(a), P = (r, y, k = 1) => [s * r, y, e * r, k], yt = top(a);
        if (q === 'w') return P(ro + .045 * Math.sin(Math.min(1, t * 1.3) * PI * .75) - .05 * smooth(.12, 0, t), mix(ys - .02, yt - .05, t), .9 + 1.2 * t); if (q === 't') return P(mix(ro + .01, ri - .01, t), yt - .05 + .055 * Math.sin(t * PI) ** .6, 2.0); if (q === 'i') return P(ri - .03 * (1 - t), mix(yf, yt - .05, t), 1.7); return P(ri * t, yf + .17 * (1 - t * t) + .05 * Math.sin(a * 2 + 1) * t, 1.7);
      }, { wrap: true, amp: .10 });
      rag(g, 0, H + .56, 0, 4.0 * Math.min(1.2, c.kk ?? 1), { seed: 3 + c.idx, dir: -.72 });
      const Q = rng(31 + c.idx * 7); g.set(M.WALL, .5); for (let i = 0; i < 26; i++) { const a = Q() * TAU, r = ri * Math.sqrt(Q()) * .95; crumb(g, Math.sin(a) * r, H + .52 + .15 * (1 - (r / ri) ** 2), Math.cos(a) * r, Q.range(.02, .055), Q, 5); }
      for (let i = 0; i < 14; i++) { const a = Q() * TAU, r = Q() * .22; crumb(g, Math.sin(a) * r, H + .67, Math.cos(a) * r, Q.range(.03, .07), Q, 5); }
      // shells pressed into the gaps
      const gaps = [-.785, -.50, .02, 2.35]; gaps.forEach((a0, i) => { const f = Math.round(a0 / TAU * N), a = f / N * TAU; g.with({ p: [Math.sin(a) * (ro - .13), yc + .07, Math.cos(a) * (ro - .13)], r: [0, a, 0] }, q => { if (i === 3) q.with({ r: [-.5, 0, 1.2] }, z => whelk(z, .85, .8)); else q.with({ r: [.75 + .2 * i, .4 * i, .2] }, z => clam(z, .42 + .05 * ((i * 2) % 3), .2 + .3 * i)); }); });
    },
    merlon(g, w, h, d, c, i) { g.with({ p: [0, h / 2 - .06, 0] }, q => q.box(w * 1.30, h * 1.14, d * 1.3, { r: .075, div: [1, 1, 1], jit: .045, jf: 3.4, seed: i * 2.3, loc: [i * 1.7, 0, i] })); },
    merlonMat: M.WALL, merlonGap: .84, wallMerlonH: .38, gateMerlons: 5, slit: null, slitFill: null,
    winTrim: null,
    winFill(g, c, o) { const z = c.m.win, t = (c.t ?? c.m.wallT) / 2; for (const r of [0, PI]) g.with({ r: [0, r, 0] }, q => { q.set(M.GLASS, .5, .35); K.pane(q, { shape: z.shape, w: z.w * 1.1, h: z.h * 1.06, aux: .35, z: t - .24 }); q.with({ p: [0, z.h * .04, t - .13], r: [-.10, 0, .10] }, b => scallop(b, z.h * .98, hash(Math.round((o?.u ?? 1) * 7), 3))); }); },
    hallWinFill(g, c) { const z = c.m.win; g.set(M.GLASS, .5, .6); K.pane(g, { shape: z.shape, w: z.w * 1.1, h: z.h * 1.06, aux: .6 }); },
    gateTrim(g, c) { const z = c.m.gate; g.set(M.WALL, .5); K.mould(g, { ...z, tw: .23, td: .17, r: .07, in: .0, step: .12 }); },
    gateFill: null, niche: { w: .95, h: .42, shape: 'rect', depth: .07 },
    gateDeco(g, c, o) { const m = c.m, w = m.gateW / 2, T2 = m.gateT / 2, Hc = m.gateH - .95; for (const s of [1, -1]) for (const x of [-1, 1]) { g.set(M.WALL, .5); g.with({ p: [o.u + x * (w - .16), 0, s * (T2 + .07)] }, q => skin(q, range(0, TAU, 14), [...range(-.2, Hc - .3, 11), Hc - .24, Hc - .2, Hc - .14, Hc - .06, Hc - .02, Hc + .02], (a, y) => { const u = y / Hc, r = y < .16 ? .30 : y < Hc - .27 ? .225 - .02 * u : y < Hc - .22 ? .24 : y < Hc - .16 ? .30 : y < Hc - .04 ? .315 : y < Hc ? .27 : .02; return [Math.sin(a) * r, y, Math.cos(a) * r, .8]; }, { wrap: true, amp: .035, seed: x * 3 + s + o.u })); } },
    wallDeco(g, c) { const { L, h, t, x0, x1 } = c, Q = rng(c.f ? +String(c.f.id).slice(1) + 5 : 5); g.set(M.WALL, .5); for (let i = 0; i < (x1 - x0) * 9; i++) { const x = Q.range(x0, x1); crumb(g, x, h - .28, Q.range(-t * .3, t * .3), Q.range(.02, .06), Q, 5); } },

    spans(g, c) {
      const { L, w, y1 } = c, n = Math.max(1, Math.round((L - 2.5) / 7.5)), z0 = -.55, z1 = L + .6, top = -.10, P = [[.1, top], [z0, top - .6], [z0, y1]], cell = (L - .8) / n; c.piers = []; const arcs = []; for (let i = 0; i < n; i++) { const zc = .75 + (i + .54) * cell, r = Math.min(1.78, cell * .36), ap = -.62, sy = Math.min(ap - 1.05, -1.5), hh = ap - sy; arcs.push([zc, r]); P.push([zc - r, y1], [zc - r, sy]); for (let q = 1; q < 20; q++) { const a = PI - q / 20 * PI; P.push([zc + Math.cos(a) * r, sy + Math.sin(a) * hh]); } P.push([zc + r, sy], [zc + r, y1]); }
      P.push([z1, y1], [z1, top - .8], [L - .25, top]); P.reverse(); g.set(M.G, .5); g.with({ r: [0, -PI / 2, 0] }, q => q.extrude(P, w * .92, { bevel: .055, bs: 3, crease: 40 }));
      const Q = rng(c.seed + 11), y = c.land.water - (c.b?.e0 || 0); for (const [zc, r] of arcs) for (const s of [-1, 1]) for (const k of [-1, 1]) { for (let i = 0; i < 2; i++) { g.set(M.WALL, .5); heap(g, k * w * .5 + Q.range(-.1, .15) * k, y - .06, zc + s * (r + .25 + i * .5), Q.range(.16, .28), Q, { crumbs: 3 }); } }
    },
    pier: null, voussoirs: false,
    deck(g, c) { const { L, w } = c, hw = w * .485, dip = z => -.75 * Math.max(smooth(L - .15, L + .75, z), smooth(.05, -.8, z)); g.set(M.PATH, .5); skin(g, range(-hw, hw, 7), range(-.9, L + .85, Math.ceil(L / .3)), (x, z) => [x, .035 + dip(z) + .02 * Math.cos(x / hw * 1.5), z, 1], { amp: .06, flip: true, seed: c.seed }); },
    rails(g, c) { const { L, w } = c, z0 = -.05, z1 = L - .05, n = Math.ceil((z1 - z0) / .13), pr = [[-.13, -.02], [-.135, .10], [-.125, .20], [-.085, .255], [0, .27], [.085, .255], [.125, .20], [.135, .10], [.13, -.16]], Q = rng(c.seed + 3); for (const s of [-1, 1]) { const x = s * (w / 2 - .10); g.set(M.G, .8); skin(g, range(0, pr.length - 1, pr.length - 1), range(z0, z1, n), (i, z) => [x + pr[i][0], pr[i][1] + (i > 0 && i < 8 ? .035 * (Math.sin(z * 2.1 + s) + Math.sin(z * 5.3)) * .5 : 0), z, 1.3], { amp: .05, flip: true, seed: s * 3 }); const m = Math.max(2, Math.round(L / 3.4)); for (let i = 0; i <= m; i++) { g.set(M.WALL, .5); g.with({ p: [x, .16, z0 + .14 + (z1 - z0 - .28) * i / m], r: [0, Q.range(-.1, .1), 0] }, q => cube(q, .33, .42 + (i === m ? .08 : 0), .34, i + s * 9)); } for (let i = 0; i < L * 5; i++) { g.set(M.WALL, .5); crumb(g, x - s * Q.range(.14, .3), .05, Q.range(z0, z1), Q.range(.02, .05), Q, 5); } } },
    landing: null,

    turfOpt: { droop: .07, out: .05, drip: .3, rim: .16, step: .30 },
    island(g, c) { const { k, land } = c, y1 = land.water - .6, y = topY(land); K.turf(g, land, { ...k.turfOpt, y, lip: false }); K.skirt(g, land, y1, { mat: M.ROCK, aux: .3 }); for (const loop of land.rim(0, .09)) k.cliff(g, c, loop, y1); },
    terrace(g, c, y1) { const { k, land } = c, y = topY(land); K.turf(g, land, { ...k.turfOpt, y, lip: false }); for (const loop of land.rim(0, .09)) k.cliff(g, c, loop, y1); },
    cliff(g, c, loop, y1) {
      const { land } = c; cutBank(g, land, loop, topY(land), y1, { seed: 7 + (c.raised || 0) * 10 });
      if (c.raised !== undefined && c.raised > 0 && y1 > -1.2) return; const Q = rng(77), wy = land.water, n = loop.length, step = loop.len / n; g.set(M.WALL, .5);
      const fl = (x, z) => { const d = Math.max(0, land.d(x, z)); return Math.max(wy - .03, wy + .05 - d * .12); };
      for (let s = 0; s < loop.len; s += Q.range(.34, .62)) { const p = loop[Math.floor(s / step) % n], cl = K.noise2(p.x * .26 + 9, p.z * .26 + 2), side = smooth(-.2, .8, -p.nx * .8 + p.nz * .15); if (cl + side * .14 + (land.isIslet(p.x, p.z) ? .10 : 0) < .57) { if (Q() < .16) heap(g, p.x + p.nx * .72, wy - .06, p.z + p.nz * .72, Q.range(.14, .24), Q); continue; } const o = .60 + Q() * .16, sz = Q.range(.30, .58); heap(g, p.x + p.nx * o, wy - .12, p.z + p.nz * o, sz, Q, { h: Q.range(1.15, 1.8), ax: Q.range(1.2, 1.7), rot: Math.atan2(p.nx, p.nz) + Q.range(-.3, .3) }); for (let i = 0; i < 5; i++) { const e = sz * Q.range(.9, 1.4), a = Q() * TAU, x = p.x + p.nx * (o + .1) + Math.sin(a) * e, z = p.z + p.nz * (o + .1) + Math.cos(a) * e; if (land.d(x, z) > .45) crumb(g, x, wy + .03, z, Q.range(.04, .09), Q, 5); } }
      // crumbs along the cut edge
      for (let s = 0; s < loop.len; s += Q.range(.14, .50)) { const p = loop[Math.floor(s / step) % n], o = Q.range(-.24, .05); if (c.onPath?.(p.x, p.z)) continue; heap(g, p.x + p.nx * o, land.top(p.x, p.z) + (o > 0 ? -.08 : -.02), p.z + p.nz * o, Q.range(.04, .12), Q, { h: .75, crumbs: 0 }); }
    },
    rimTufts: null,
    dress(g, c) {
      const { land, plan } = c, ok = (x, z, a = -.4, b = .1) => land.d(x, z) < a && land.foot(x, z) > b && !c.onPath(x, z, .25), top = (x, z) => land.top(x, z);
      const put = (x, z, R) => { const q = R(), s = R.range(.56, .84); g.with({ p: [x, top(x, z) + .02, z], r: [R.range(-.2, .2), R() * 6, R.range(-.2, .2)] }, w => { if (q < .30) w.with({ r: [-1.25, 0, 0], p: [0, .03, 0] }, b => scallop(b, s * 1.2, R())); else if (q < .62) clam(w, s, R(), R() < .35); else if (q < .74) w.with({ r: [1.4, 0, .3], p: [0, .06, 0] }, b => whelk(b, s * 1.1, R())); else clam(w, s * .6, R()); }); };
      // loose sand and shells along the walls and round the towers
      for (const f of plan.W.values()) { const R = rng(3 + +f.id.slice(1)), gates = plan.openingsOn(f.id).filter(o => o.kind === 'gate').map(o => f.u(o.s)); for (const sd of [1, -1]) for (let u = f.r0 + .5; u < f.L - f.r1 - .3; u += R.range(.28, .55)) { const near = Math.min(9, ...gates.map(q => Math.abs(q - u))) - plan.m.gateW / 2; if (near < .1) continue; const p = f.at(u, 0, sd * (f.t / 2 + .12 + R() * .2)); g.set(M.WALL, .5); if (R() < (near < 1.3 ? .9 : .34)) heap(g, p[0], top(p[0], p[2]) - .06, p[2], R.range(.09, .2) * (near < 1.3 ? 1.9 : 1), R, { crumbs: 4 }); else if (R() < .62) { const v = f.at(u, 0, sd * (f.t / 2 + .38 + R() * .3)); if (ok(v[0], v[2], -.3, .02)) put(v[0], v[2], R); } } }
      for (const t of plan.s.towers) { const R = rng(+t.id.slice(1) * 13 + 5), r0 = plan.tr(t) * 1.42; for (let i = 0; i < 15; i++) { const a = i / 15 * TAU + R() * .4, r = r0 + .22 + R() * .75, x = t.x + Math.sin(a) * r, z = t.z + Math.cos(a) * r; if (!ok(x, z, -.35, -.2)) continue; if (R() < .78) put(x, z, R); else { g.set(M.WALL, .5); heap(g, x, top(x, z) - .05, z, R.range(.1, .2), R, { crumbs: 4 }); } } }
      K.scatter(land, .55, 4, (x, z, d, f, R, il) => { if (d > -.12 || f < .05) return; g.set(M.WALL, .5); const k = K.noise2(x * .8, z * .8); if (R() < .10 + k * .3) heap(g, x, top(x, z) - .02, z, R.range(.05, .13), R, { h: .7, crumbs: 1 }); if (k > .62 && R() < .4) for (let i = 0; i < 3; i++) { const xx = x + R.range(-.25, .25), zz = z + R.range(-.25, .25); crumb(g, xx, top(xx, zz) + .03, zz, R.range(.03, .07), R, 5); } if (il && d < -.6 && R() < .10 && !c.onPath(x, z, .2)) put(x, z, R); });
      // starfish leaning on the islet, on the viewer's right
      { let b = null, bs = -1e9; for (const lp of land.rim(.62, .2)) for (const p of lp) { if (!land.isIslet(p.x, p.z)) continue; const s = -p.nx * .30 + p.nz * .95; if (s > bs) { bs = s; b = p; } } if (b) g.with({ p: [b.x + b.nx * .22, land.water + .66, b.z + b.nz * .22], r: [0, Math.atan2(b.nx, b.nz) - .12, 0] }, q => q.with({ r: [-.40, 0, .12] }, w => starfish(w, .86))); }
    },

    envLocal: true,
    env(g, c) { // the dug beach: a height field that sinks to the waterline at its outer edge
      const { land, plan } = c, B = beach(c), [cx, cz] = plan.c, R0 = 24, st = .41, n = Math.ceil(2 * R0 / st), X = i => cx - R0 + i * st, id = new Int32Array((n + 1) * (n + 1)).fill(-1), F = new Float32Array((n + 1) * (n + 1)), V = new Float32Array((n + 1) * (n + 1)); g.set(M.HILL, .5);
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const k = j * (n + 1) + i, x = X(i), z = cz - R0 + j * st; F[k] = B.bank(x, z); const e = smooth(R0 - .3, R0 - 4, Math.max(Math.abs(x - cx), Math.abs(z - cz))); V[k] = mix(land.water + .012, B.H(x, z, F[k]), e); }
      const at = (i, j) => { const k = j * (n + 1) + i; if (id[k] < 0) { const a = V[j * (n + 1) + Math.max(0, i - 1)], b = V[j * (n + 1) + Math.min(n, i + 1)], d = V[Math.max(0, j - 1) * (n + 1) + i], f = V[Math.min(n, j + 1) * (n + 1) + i], nx = (a - b) / (2 * st), nz = (d - f) / (2 * st), l = Math.hypot(nx, 1, nz); id[k] = g.v([X(i), V[k], cz - R0 + j * st], [nx / l, 1 / l, nz / l], [X(i), F[k], cz - R0 + j * st], 0, 0); } return id[k]; };
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const m = n + 1, k = j * m + i; if (Math.max(V[k], V[k + 1], V[k + m], V[k + m + 1]) < land.water - .10) continue; g.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)); }
      // clods, crumbs and a few shells thrown up on the bank
      const Q = rng(19), H = (x, z) => B.H(x, z); for (let z = cz - 15; z < cz + 15; z += .52) for (let x = cx - 15; x < cx + 15; x += .52) { const X = x + Q.range(-.2, .2), Z = z + Q.range(-.2, .2), b = B.bank(X, Z); if (b < .25 || b > .85 || fbmRim(X, Z) < -.01) continue; g.set(M.HILL, .85); heap(g, X, H(X, Z) - .12, Z, Q.range(.20, .36), Q, { h: .85, crumbs: 1 }); }
      for (let i = 0; i < 900; i++) { const x = cx + Q.range(-17, 17), z = cz + Q.range(-17, 17), b = B.bank(x, z); if (b < .15 || b > 3.2) continue; const q = Q(), rim = Math.exp(-(((b - 1.0) / .7) ** 2)); if (q > .10 + rim * .55) continue; const y = H(x, z); g.set(M.HILL, .85); if (q < .06 * rim) heap(g, x, y - .06, z, Q.range(.12, .24), Q, { h: .8, crumbs: 3 }); else crumb(g, x, y + .01, z, Q.range(.04, .11), Q, 5); }
      for (let i = 0; i < 95; i++) { const x = cx + Q.range(-17, 17), z = cz + Q.range(-17, 17), b = B.bank(x, z), k = Q(), sz = Q.range(.32, .62); if (b < .3) continue; g.with({ p: [x, H(x, z) + .02, z], r: [Q.range(-.2, .2), Q() * 6, 0] }, w => { if (k < .22) pebble(w, Q.range(.35, .75), Q); else if (k < .50) w.with({ r: [-1.3, 0, 0] }, v => scallop(v, sz * 1.25, Q())); else clam(w, sz, Q(), k > .88); }); }
    },
    // buildings pressed from the same buckets
    hallMat: M.WALL, roofMat: M.H, braceMat: M.WALL, eaveOut: .10, vergeOut: .06, roofSag: .03, tileOpt: { rows: 0 }, slopeOpt: null,
    /** Round roofs: a fluted cone turned out of a paper-cup mould. */
    spireRoof(g, c, y, r, kk) {
      const n = Math.max(10, Math.round(r * 9)), h = r * (r > 2 ? .6 : .95), Q = rng(Math.round(r * 90)); g.set(M.WALL, .5); g.lathe(K.fillet([[r * .9, y - .14], [r * 1.05, y - .1], [r * 1.07, y + .05], [r * .97, y + .1]], .05, 3), { seg: 64, vy: true, crease: 60 });
      g.surf((u, v) => { const a = u * TAU, t = 1 - v, f = Math.abs(Math.cos(a * n / 2)) ** .7, q = r * (1 - t) ** .86 * (1 - .05 * (1 - f) * Math.min(1, (1 - t) * 4)) + .015, b = .02 * (K.noise2(Math.cos(a) * 3 + 7, Math.sin(a) * 3 + t * 5) - .5); return [Math.sin(a) * (q + b), y + .06 + h * t ** .96, Math.cos(a) * (q + b)]; }, n * 6, 14, {});
      for (let i = 0; i < 22; i++) { const a = Q() * TAU, d = r * Q.range(.98, 1.05); crumb(g, Math.sin(a) * d, y + .08, Math.cos(a) * d, Q.range(.02, .055), Q, 5); } g.set(M.A, .4); g.with({ p: [0, y + h + .08, 0] }, q => q.ball(Math.min(.2, r * .1), { seg: 10 }));
    },
    gable(g, c, o) { const k = Object.assign(Object.create(c.k), { ridge: null }); DEFAULT.gable(g, { ...c, k }, o); const L = o.L + .10, n = Math.max(2, Math.round(L / .46)), Q = rng(c.seed + 9); for (let i = 0; i < n; i++) { g.set(M.WALL, .5); g.with({ p: [(i + .5) / n * L - L / 2, o.y + o.rise + .05, 0] }, q => cube(q, L / n * .66, o.small ? .20 : .32, o.small ? .18 : .28, i + Q() * 5)); } },
    chimney(g, c, p, h) { g.set(M.WALL, .5); g.with({ p: [p[0], p[1] + h / 2, p[2]] }, q => cube(q, .5, h, .5, 4)); g.with({ p: [p[0], p[1] + h + .04, p[2]] }, q => cube(q, .64, .20, .64, 5)); },
    pinnacle(g, c, p, s) { g.set(M.WALL, .5); g.with({ p }, q => { const Q = rng(Math.round(p[0] * 31 + p[2] * 17) + 7); let y = 0, r = s * .62; for (let i = 0; i < 9; i++) { q.with({ p: [Q.range(-.03, .03), y, Q.range(-.03, .03)] }, b => b.ball(r, { s: [1, .72, 1], seg: 12, noise: .22, freq: 3, seed: i + p[0] })); y += r * .62; r *= .82; } }); },
    ridge: null, finial: null, flag: null,
    water(g, c) { K.sea(g, c.land.water, 110, { rows: 12 }); },
  },
  glsl: {
    vertDecl: 'uniform vec4 uView;\nfloat seaV(vec2 w){float c=cos(uView.x),s=sin(uView.x);vec2 q=vec2(w.x*c-w.y*s,w.x*s+w.y*c);return -(q.y+7.35)-.185*q.x+.16*sin(q.x*.5+1.)+.07*sin(q.x*1.3);}',
    vert: 'if(vM==M_HILL){float k=smoothstep(-2.6,-.2,seaV(w.xz));w.y=mix(w.y,uWater-.02,k)-.6*smoothstep(-.3,.6,seaV(w.xz));n=normalize(mix(n,vec3(0.,1.,0.),k));}',
    lib: BANKGLSL + SAND + `
/// distance out to sea from the tide line, which always lies behind the castle
float seaD(vec2 w){vec2 q=camQ(w);return -(q.y+7.35)-.185*q.x+.16*sin(q.x*.5+1.)+.07*sin(q.x*1.3);}
const vec4 CL[24]=vec4[24](vec4(8.5,7.7,5.2,1.75),vec4(1.2,4.85,2.75,1.35),vec4(9.,4.4,2.6,1.45),vec4(5.3,3.0,2.8,.95),vec4(13.8,3.1,2.3,1.0),vec4(18.2,2.45,1.4,.45),vec4(22.3,4.3,3.0,1.7),vec4(22.,1.4,2.4,.55),vec4(2.4,1.25,2.6,.55),vec4(12.2,1.0,2.,.3),
 vec4(31.,6.6,4.6,1.7),vec4(35.5,3.0,3.2,1.1),vec4(29.,1.6,2.8,.6),vec4(42.,5.2,3.4,1.6),vec4(48.,2.6,3.0,.9),vec4(51.5,7.4,4.8,1.7),vec4(57.,4.1,3.2,1.5),vec4(62.5,1.7,3.,.6),vec4(66.,6.2,4.,1.6),vec4(71.5,3.1,2.8,1.),vec4(77.5,5.,3.6,1.6),vec4(83.,2.0,2.7,.7),vec4(86.,7.2,4.4,1.6),vec4(90.5,3.4,2.4,1.));
/// heaped fair-weather clouds: bright knobbly crowns that thin out into a soft grey base
vec3 skyC(vec2 q){float y=max(q.y,0.);vec3 c=mix(${C('#c3d8e8')},${C('#9fc5e6')},smoothstep(0.,3.4,y));c=mix(c,${C('#7fb0df')},smoothstep(2.4,6.,y));c=mix(c,${C('#679fd4')},smoothstep(5.5,11.,y));c=mix(c,${C('#4f8ccb')},smoothstep(10.,22.,y));
 vec2 w=q+vec2(uTime*.035,0.);vec2 e=(nz22(w*.5)-.5)*1.2+(nz22(w*1.5+5.)-.5)*.5;float m=-2.,hy=0.,sm=0.;for(int i=0;i<24;i++){vec4 k=CL[i];vec2 d=w+e-k.xy;d.x-=96.*round(d.x/96.);d/=k.zw*vec2(1.22,1.30);if(abs(d.x)>1.7||abs(d.y)>2.)continue;float dy=d.y;d.y*=d.y<0.?1.25:1.;float f=1.-length(d);if(f<-1.)continue;float g=exp(f*5.);hy+=dy*g;sm+=g;m=max(m,f);}hy=sm>0.?hy/sm:0.;
 float b1=bil(w*.5),b2=bil(w*1.16667+3.),b3=nz(w*3.16667),up=bil((w+vec2(-.35,.5))*.5)*.65+bil((w+vec2(-.16,.22))*1.16667+3.)*.35;
 float f=m+(b1-.38)*.58+(b2-.42)*.26+(b3-.5)*.20;float soft=mix(1.0,.42,smoothstep(-.55,.35,hy));float a=smoothstep(-.02,soft,f)*smoothstep(-1.35,-.45,hy+f*.4);
 float lit=sat(.50+.62*hy+(b1*.65+b2*.35-up)*1.15+(b3-.5)*.18-.10*smoothstep(.3,1.,m));vec3 cl=mix(${C('#c2cedf')},${C('#f7f7fa')},smoothstep(.12,.80,lit));cl=mix(cl,c,.30*smoothstep(.1,-.8,hy));
 c=mix(c,cl,a*(.97-.42*smoothstep(1.9,.6,y)));float wi=smoothstep(.50,.90,nz(vec2(w.x*.16667,w.y*.5)+13.)*.65+nz2(vec2(w.x*.5,w.y*1.3))*.35)*smoothstep(.4,2.,y);return mix(c,${C('#e6ecf5')},wi*.30);}`,
    sky: `vec3 sky(vec3 rd,vec2 uv){vec2 q=uv.x<-.5?vec2(atan(rd.x,-rd.z)*15.2789,rd.y*12.):skyQ(uv);return skyC(q);}`,
    surface: `
void surface(P p,inout S s){vec3 w=p.w,N=p.gn;int m=p.m;float h=0.;gPx=p.px;gB=N;s.rough=1.;s.env=0.;s.coat=0.;
 if(m==M_WATER){s.alb=vec3(0.);return;}
 if((m==M_A||m==M_HILL)&&w.y<uWater+1.2&&seaD(w.xz)>-.35)s.alpha=0.;
 if(m==M_A){vec2 l=p.l.xy;float id=p.tint,k=p.l.z;vec3 cr=mix(${C('#f3ebe0')},${C('#e9d5c2')},id),ti=mix(${C('#b06f4e')},${C('#8d4f3c')},fract(id*7.));float b;
  if(k<1.5){float r=cos(l.x*PI*9.);b=smoothstep(.35,.85,nz(vec2(l.y*6.+id*9.,id*30.)))*.42+.30*smoothstep(.6,1.,l.y)*step(.4,id);cr*=.92+.10*r;cr=mix(cr,mix(${C('#d9a88e')},${C('#a9705a')},id)*.95,smoothstep(.1,-1.,r)*(.25+.40*smoothstep(.2,1.,l.y)));}
  else if(k<3.5){float g=nz(vec2(l.y*5.+id*20.,l.x*.8));b=smoothstep(.42,.75,g)*step(.3,id)*.55*smoothstep(.0,.3,l.y);cr*=.96+.04*sin(l.y*34.);if(k>2.5)b*=.6;}
  else if(k>4.5){s.alb=mix(${C('#2f2b2a')},${C('#6b6460')},nz3(w*7.,N)*id);s.coat=.7;return;}
  else b=smoothstep(.45,.75,nz(vec2(l.y*14.,l.x)))*.6;
  s.alb=mix(cr,ti,b);s.coat=.7;gB=N;return;}
 if(m==M_B){vec2 l=p.l.xy;float r=l.y,f=abs(l.x);vec4 v=voro(w.xy*13.+w.z*7.);float b=smoothstep(.36,.12,v.x);vec3 c=mix(${C('#c9552c')},${C('#e88650')},smoothstep(.2,.9,nz3(w*5.,N)));c=mix(c,${C('#f3b98c')},b*.55);c=mix(c,${C('#f6c49a')},smoothstep(.10,.02,f)*.45);c=mix(c,${C('#f2d3bb')},smoothstep(.86,.97,r)*smoothstep(.3,.1,f)*.8);s.alb=c;gB=normalize(N+nv3(w*9.,tw3(N))*.5);s.coat=.15;return;}
 if(m==M_TRUNK){vec3 u=vec3(w.x*13.,w.y*1.5,w.z*13.);float a=nz3(u,N),b=nz3(u*vec3(2.3,2.,2.3)+5.,N);vec3 c=mix(${C('#38221a')},${C('#8d6b57')},smoothstep(.22,.72,a*.6+b*.5));c=mix(c,${C('#c9a68c')},smoothstep(.56,.80,b)*.55);if(p.tint>.8)c=mix(${C('#8a5c44')},${C('#d3b49a')},.5+.5*sin(length(p.l.xz)*150.));s.alb=c;gB=normalize(N+nv3(w*vec3(13.,1.5,13.),tw3(N))*1.3);return;}
 if(m==M_CLOTH){vec2 l=p.l.xy;float we=sin(l.x*230.)*sin(l.y*105.);vec3 c=${C('#efe6d8')}*(.93+.035*we*smoothstep(.02,.008,gPx)+.10*nz(l*vec2(5.,4.)));if(p.l.z>.5){c=${C('#f4ede2')};if(l.x<0.)c*=.84+.16*smoothstep(-.6,.6,sin(l.y*44.+nz(w.xy*3.)*5.));}else{float e=min(l.y,1.-l.y);c=mix(c,${C('#fffaf0')},smoothstep(.07,.02,e)*.8);}s.alb=c;s.sss=.5;return;}
 if(m==M_GLASS){s.alb=${C('#2a1709')};s.ao*=1.-p.aux;return;}
 float wl=w.y-uWater,wet=0.;vec3 q=w;
 float n0=m==M_HILL?nz(w.xz*1.6):wl<1.1?nz(vec2(w.x+w.z,w.y*1.3+w.x-w.z)*1.3):.5;
 if(m==M_HILL){float sd=seaD(w.xz);wet=max(smoothstep(.17,.03,wl+.10*(n0-.5))*.9,smoothstep(-1.3,-.3,sd+.5*(nz(w.xz*.8)-.5))*.16);}else wet=smoothstep(.75,.05,wl+.5*(n0-.5))*.55+.10;if(m==M_HILL)s.alb*=.96;if(m==M_WALL&&p.tint>.65&&p.tint<.75){s.ao*=1.-.8*p.aux;s.alb*=1.-.3*p.aux;}
 float cb=p.tint>.8&&p.tint<.88&&(m==M_WALL||m==M_HILL)?1.:m==M_HILL?smoothstep(.15,.4,p.l.y)*smoothstep(1.7,.9,p.l.y)*smoothstep(.46,.64,nz(w.xz*.6+4.))*.6:0.;
 gLite=m==M_HILL;float sheen=0.;if(m==M_HILL){sheen=smoothstep(1.25,.15,p.l.y+2.0*(nz(w.xz*.42+9.)-.5))*smoothstep(.62,.30,wl)*(1.-cb);wet=max(wet,sheen*.42);}
 s.alb=sand(w,N,wet,cb);if(m==M_HILL){float dp=smoothstep(.42,.72,nz2(w.xz*.5+20.));s.alb*=mix(vec3(1.),vec3(.80,.755,.69),dp*(1.-sat(wet)));}if(p.tint>.8&&(m==M_WALL||m==M_HILL))s.alb*=vec3(1.05,1.0,.945);
 if(m==M_HILL){float sd=seaD(w.xz);if(sd>-.02)s.alpha=0.;}
 if(m==M_G){float j;if(p.tint>.7){float z=p.l.z/1.32+.13;j=.6*smoothstep(.016,.004,abs(fract(z)-.5)*1.32)*step(.35,hash11(floor(z)+3.));}else{vec2 u=p.l.xy+(nz22(p.l.xy*1.6)-.5)*.10;float ln=smoothstep(.026,.006,abs(u.y+.30))*smoothstep(.34,.46,nz(vec2(u.x*.8,3.)));float z=u.x/.97,i=floor(z),r=hash11(i+7.);float vt=smoothstep(.024,.005,abs(fract(z)-.5+(r-.5)*.5)*.97)*step(-.32-r*1.3,u.y)*step(.30,r)*step(u.y,-.28);j=max(ln,vt);}s.alb*=1.-.55*j;}
 if(m==M_PATH)s.alb*=.90;
 if(m==M_H){vec2 u=vec2(p.l.x,p.l.y*3.);vec4 b=bricks(vec2(w.x+w.z,w.y*1.4)+(nz22(w.xz*1.7)-.5)*.04,vec2(.40,.36),.1);float j=smoothstep(.045,.008,b.x);s.alb*=1.-.40*j;}
 if(m==M_ROCK||m==M_WALL)s.alb*=mix(.80,1.,smoothstep(-.1,.9,wl));
 s.h=0.;s.n=normalize(mix(N,gB,.16));s.sheen=m==M_HILL?max(wet,sheen):wet;}`,
    shade: `
float uCrumb=0.;
vec3 sunSand(vec3 alb,vec3 n,vec3 g,float sh,float ao,vec3 w){float nl=dot(n,uSun)+uCrumb*.50,ng=mix(1.,.0,0.)*smoothstep(-.04,.16,dot(g,uSun)+uCrumb*.4);nl=max(nl,0.);float d=nl/(nl+.34)*1.16;
 float up=n.y*.5+.5;vec3 amb=mix(vec3(.153,.100,.060),vec3(.160,.122,.090),up);amb*=.52+1.05*sat(dot(n,normalize(vec3(-.75,.30,.45))))+.24*sat(n.y);return alb*(vec3(1.86,1.77,1.68)*d*sh*ng+amb*ao);}
/// the shallow moat over sand, lit by the sky and the castle
vec3 moat(P p){vec2 x=p.w.xz;vec2 sh=shore(x);float t=uTime,d=sh.x;vec2 r=(nz22(x*1.1+vec2(t*.10,-t*.07))-.5)*.65+(nz22(x*3.1-vec2(t*.13,t*.09))-.5)*.30+(nz22(x*8.+vec2(-t*.2,t*.16))-.5)*.10;float calm=.35+.65*nz(x*.35+3.);
 vec3 n=normalize(vec3(r.x*.16*calm,1.,r.y*.16*calm));float rs=.5+calm;vec3 rf=mirror(vec2(r.x*.010,r.y*.030)*rs)*.5+mirror(vec2(r.y*.008,r.x*.026+.007)*rs)*.5;{float sk=smoothstep(-.02,.10,rf.b-rf.r)*smoothstep(.15,.45,rf.b);rf*=mix(vec3(1.),vec3(.52,.58,.60),sk*(1.-.55*p.sh));}vec3 bed=mix(${C('#a08360')},${C('#b59879')},nz(x*1.1+4.)*.6+.4*nz2(x*3.7));bed*=.90+.22*grain(x*1.1);float dep=smoothstep(.0,1.4,d);{float pt=smoothstep(.35,.70,nz2(x*.8+r*.2+11.));bed*=mix(.84,1.10,pt);vec2 q=x*2.7,i=floor(q);float k=hash12(i+31.);bed*=1.-.62*smoothstep(.13,.06,length(q-i-.5-(hash22(i+5.)-.5)*.6))*step(.90,k);}
 bed*=mix(vec3(1.10,1.04,.96),vec3(.80,.70,.56),dep*.8)*(.85+.3*nz(x*.7));float ca=1.-abs(nz(x*1.3+r*2.+t*.07)-nz(x*1.3+5.-t*.06))*2.;bed*=.95+.10*pow(sat(ca),4.);
 vec3 c=bed*(vec3(1.50,1.45,1.40)*.86*p.sh+vec3(.078,.062,.050));float fr=mix(.13,.10,p.sh)+.75*pow(1.-sat(dot(n,p.V)),4.2);c=mix(c,rf,sat(fr));{float fl=smoothstep(.40,.66,nz2(x*.6+r*.2+40.))*smoothstep(-.1,.25,rf.b-rf.r*.7);c=mix(c,mix(${C('#46556f')},${C('#cfc0bb')},p.sh),fl*mix(.42,.46,p.sh));}
 vec3 H=normalize(uSun+p.V);float sp=pow(sat(dot(normalize(vec3(r.x*1.1,1.,r.y*1.1)),H)),420.);c+=vec3(1.,.95,.86)*min(sp,.7)*(.12+.88*smoothstep(.62,.80,nz(x*5.+t*.2)))*.8*p.sh;
 // foam: a lace hugging the sand, thin trails and loose islands of bubbles
 float br=.5+.5*sin(t*.35+nz(x*.4)*6.),wd=mix(.10,.46,smoothstep(.35,.75,nz(x*.55+7.)))*(.85+.25*br);float k=smoothstep(wd,wd*.25,d+.18*(nz(x*3.)-.5));float tr=smoothstep(.055,.0,abs(d-wd*1.35-.25*(nz(x*1.1+2.)-.5)))*smoothstep(.52,.72,nz(x*.9+4.))*.55;
 float is=smoothstep(.77,.86,nz(x*.85+vec2(t*.02,0.)+21.)+.08*(nz(x*4.)-.5))*.9;float f=froth(x+r*.05,max(max(k,tr),is));vec3 fc=${C('#fbf4ec')}*(vec3(1.08,1.04,1.)*p.sh+vec3(.24,.22,.21));return mix(c,fc,f*.88);}
/// the sea behind: out of focus, so everything is already soft. v 0 at the tide line .. 1 at the horizon
vec3 seaC(vec2 w,float sd,float sh){float y=max(toHz(),0.);vec2 q=camQ(w);float ys=y+sd*.5807,v=sat(sd*.5807/max(ys,.05)),t=uTime,X=q.x,z=1./(.22+y*.55);
 vec2 u=vec2(X*(.30+.14*z),z*5.2);float a=nz2(vec2(X*.22,v*7.)+vec2(t*.03,-t*.05)),b=nz(u*vec2(1.,1.7)+vec2(t*.10,t*.16)),b2=nz2(u*vec2(2.3,3.9)+vec2(-t*.13,t*.2)),e=nz(vec2(X*.13+3.,v*4.6-t*.05));
 vec3 c=mix(${C('#c9bcb0')},${C('#b9bab5')},smoothstep(.03,.24,v));c=mix(c,${C('#aebdc0')},smoothstep(.18,.42,v));c=mix(c,${C('#9dbbc6')},smoothstep(.38,.66,v));c=mix(c,${C('#79a5b4')},smoothstep(.62,.93,v));c=mix(c,${C('#7d9fb4')},smoothstep(.95,1.,v)*.7);
 c=mix(c,mix(${C('#a3ab93')},${C('#6da2a6')},smoothstep(.35,.75,v)),smoothstep(.48,.72,e)*.62*smoothstep(.08,.25,v)*(1.-smoothstep(.85,1.,v)));
 float ch=(b-.5)*.75+(b2-.5)*.5;c=mix(c,${C('#c3cedb')},smoothstep(.05,.45,ch+.35*(a-.5))*.55);c*=1.+ch*.34;
 // breakers: broken bands of white water that roll in and die on the sand
 for(int i=0;i<3;i++){float k=float(i),ph=fract(t*.028+k/3.),pos=mix(.74,.04,ph),am=smoothstep(0.,.25,ph)*smoothstep(1.,.84,ph);float ln=v-pos-.020*sin(X*.31+k*2.)-.022*(nz(vec2(X*.8+k*9.,2.+t*.04))-.5);float ok=smoothstep(.46,.66,nz(vec2(X*.10+k*5.3,k*3.+ph*.5))+.10*smoothstep(-2.,11.,X));float w0=mix(.018,.050,1.-pos)*(.6+.9*ok);float tx=nz(vec2(X*2.1+k*7.,ln*38.-t*.2));float f=smoothstep(w0,w0*.15,abs(ln-w0*.4)+(tx-.5)*w0*1.3);c=mix(c,${C('#f3f3f3')},f*am*ok*.92);c=mix(c,${C('#8fa79c')},smoothstep(.09,.03,abs(ln-.055))*am*ok*.35);}
 // the wash: thin sheets of lace sliding over the sand
 float sw=.12*sin(t*.45+X*.25)+.07*sin(t*.31+X*.6),ed=sd+sw;float ls=smoothstep(.50,.70,nz(vec2(X*.9,sd*2.6-t*.10))*.65+nz2(vec2(X*2.6,sd*5.))*.35);c=mix(c,${C('#ecebea')},ls*smoothstep(3.6,1.2,sd)*.62);
 c=mix(c,mix(${C('#d6c1aa')},c,.25),smoothstep(.75,.10,ed));float fo=smoothstep(.30,.05,abs(ed-.30-.12*(nz(vec2(X*1.3,1.))-.5)))*(.62+.6*nz(vec2(X*2.6,sd*3.)));c=mix(c,${C('#f7f4f1')},sat(fo)*.95);
 // discs of sun on the water, thrown out of focus
 {vec2 g=vec2(X*1.1,y*2.0),i=floor(g),f=fract(g)-.5;float k=hash12(i+3.),tw=.5+.5*sin(t*(.8+k*1.4)+k*40.);vec2 o=(hash22(i+9.)-.5)*.5;float r=length((f-o)/vec2(1.1,2.0));c+=vec3(1.,.98,.95)*smoothstep(.15,.11,r)*step(.82,k)*(.3+.7*tw)*.34*smoothstep(6.,-9.,X)*smoothstep(.3,.8,y);}
 return c;}
vec3 shade(P p,inout S s){vec3 V=p.V;
 if(p.m==M_WATER){float sd=seaD(p.w.xz);vec2 o=abs(p.w.xz-uShoreC.xy);if(max(o.x,o.y)>23.4&&sd<0.){vec3 a=sand(p.w,vec3(0.,1.,0.),.05,0.);return sunSand(a,vec3(0.,1.,0.),vec3(0.,1.,0.),p.sh,1.,p.w);}if(sd>-.55){vec3 a=seaC(p.w.xz,max(sd,0.),p.sh);return a;}return moat(p);}
 vec3 L=uSun,n=gB;float sh=p.sh;
 if(p.m==M_A){float nl=sat(dot(n,L)*.8+.2),up=n.y*.5+.5;vec3 c=s.alb*(vec3(1.30,1.24,1.16)*nl*mix(sh,1.,.05)*smoothstep(-.1,.1,dot(p.gn,L)+.1)+mix(vec3(.32,.23,.16),vec3(.36,.31,.28),up));vec3 H=normalize(L+V);c+=vec3(1.,.97,.92)*pow(sat(dot(n,H)),45.)*.45*sh;c+=vec3(.6,.72,.9)*pow(1.-sat(dot(n,V)),4.)*.22;return c;}
 if(p.m==M_B||p.m==M_TRUNK){float nl=sat(dot(n,L)*.88+.12);vec3 c=s.alb*(vec3(1.45,1.36,1.25)*nl*sh+(p.m==M_B?vec3(.80,.66,.56)*(.55+.6*sat(dot(n,normalize(vec3(-.75,.5,.45))))):vec3(.26,.20,.16))*s.ao);vec3 H=normalize(L+V);return c+vec3(1.)*pow(sat(dot(n,H)),30.)*.06*sh;}
 if(p.m==M_CLOTH){float nl=abs(dot(n,L));float bk=step(0.,dot(n,L)*dot(n,V));return s.alb*(vec3(1.45,1.32,1.15)*mix(nl*.72+.10,nl+.12,bk)*mix(sh,1.,.12)+vec3(.24,.225,.215));}
 if(p.m==M_GLASS)return s.alb*vec3(.30,.24,.20);
 uCrumb=p.m==M_WALL?smoothstep(.75,.85,p.tint):p.m==M_HILL?smoothstep(.75,.85,p.tint)*.62:0.;if(uCrumb>.5)sh=max(sh,shadow(p.w+uSun*.16+vec3(0.,.05,0.),n));vec3 c=sunSand(s.alb,n,p.gn,sh,s.ao,p.w);uCrumb=0.;float wet=s.sheen;
 if(p.m==M_HILL||p.w.y-uWater<.5){vec3 H=normalize(L+V);float g=pow(sat(dot(n,H)),36.)*wet;c+=vec3(1.,.96,.88)*g*.55*sh;float fr=(.03+.25*pow(1.-sat(dot(p.gn,V)),4.))*wet*(.25+.75*sh);c=mix(c,${C('#a9c3dd')},fr*.8);
  if(p.m==M_HILL&&p.tint<.6){float z=smoothstep(.15,.85,wet)*(.55+.9*(nz(p.w.xz*2.1+5.)-.2));c=mix(c,mix(${C('#5f6f8c')},${C('#c3bcc4')},sh),sat(z)*.34);vec2 q=p.w.xz*3.1,i=floor(q);float k=hash12(i+7.);vec2 o=(hash22(i+3.)-.5)*.6;float dd=length(q-i-.5-o),tw=.55+.45*sin(uTime*(.7+k)+k*50.);c+=vec3(1.,.97,.92)*smoothstep(.16,.05,dd)*step(.86,k)*smoothstep(.35,.9,wet)*tw*sh*.9;}
  if(p.m==M_HILL){float wl=p.w.y-uWater,sd=seaD(p.w.xz);c=mix(c,seaC(p.w.xz,0.,1.),smoothstep(-.62,-.42,sd));}}
 // single grains that catch the sun
 float sp=step(.9955,hash12(floor(p.w.xz*34.+p.w.y*vec2(29.,41.))));c+=vec3(1.,.95,.85)*sp*.35*sh*smoothstep(.05,.015,gPx)*sat(dot(n,L));
 return c;}`,
    haze: `vec3 haze(vec3 c,P p){return c;}`,
    finish: `vec3 finish(vec2 uv){vec3 c=sample_(uv);vec2 q=uv-.5;c*=1.-.10*dot(q,q)*2.;return contrast(satu(c,1.03),1.05,.45);}`,
    cut: `float cutout(int m,vec3 l,float t){if(m!=M_CLOTH||l.z>.5||l.x<0.)return 1.;float k=abs(l.y-.46)/(l.y>.46?.54:.46);float e=.66+.34*pow(k,.8)-.05*vnoise(vec2(l.y*26.,3.))-.03*vnoise(vec2(l.y*70.,9.))+.012;return l.x>e?-1.:1.;}`,
  },
});
const topY = land => (x, z) => land.top(x, z) + lump(x * .5, 2, z * .5) * .12 + noiseTop(x, z) * .5;
const fbmRim = (x, z) => K.fbm2(x * .35 + 31, z * .35, 2);
function noiseTop(x, z) { return K.fbm2(x * 1.1, z * 1.1, 3) * .14; }
