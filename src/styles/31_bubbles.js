import { C, S } from '../render/common.glsl.js';
import { defineStyle, DEFAULT } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { carve } from '../core/mesher.js';
import { LIB } from './_glsl.js';
import { torus, loopTube, rod, sprite, GC } from './_gc_lib.js';
const { M, TAU, PI, clamp, mix, rng, polar } = K;
// GLASS soap film (aux 2: bubble, below that: flat pane), TRIM clear rods and frames, B glass pebbles, J light thrown on the floor, FX glints; GROUND, ROCK, METAL chrome; C frosted coral
const Q2 = Math.SQRT1_2, at = (r, t) => [(r - t) * Q2, (r + t) * Q2];

/** One soap bubble; s squashes it. cut: neighbours whose film bulges into this one, so that what lies inside them is left out (loc.x > 0). */
function bub(g, p, r, s, seg, cut, crown = 0) {
  const S = s || [1, 1, 1], n = seg ?? clamp(Math.round(14 + r * 15), 12, 38); g.set(M.GLASS, K.hash(p[0] * 7, p[1] * 5, p[2] * 3), 2); g.with({ p }, q => q.surf((u, v) => { const a = -u * TAU, b = (v - .5) * PI, c = Math.cos(b); return [Math.cos(a) * c * r * S[0], Math.sin(b) * r * S[1], Math.sin(a) * c * r * S[2]]; }, n, Math.ceil(n * .55), { loc: (u, v, l) => { let m = -1; if (cut) for (const o of cut) { const dx = l[0] + p[0] - o.p[0], dy = (l[1] + p[1] - o.p[1]) / o.sy, dz = l[2] + p[2] - o.p[2]; m = Math.max(m, 1 - (dx * dx + dy * dy + dz * dz) / (o.r * o.r)); } return [m, r, crown]; } }));
}
/** Bright ring where two bubbles meet. */
function seam(g, a, b, w = .013) {
  const d = [0, 1, 2].map(i => b.p[i] - a.p[i]), L = Math.hypot(...d); if (L > a.r + b.r - .02 || L < Math.abs(a.r - b.r) + .02) return; const h = (L * L + a.r * a.r - b.r * b.r) / (2 * L), R = Math.sqrt(Math.max(a.r * a.r - h * h, 0)), n = d.map(x => x / L), u0 = Math.abs(n[1]) > .8 ? [1, 0, 0] : [0, 1, 0];
  let u = [n[1] * u0[2] - n[2] * u0[1], n[2] * u0[0] - n[0] * u0[2], n[0] * u0[1] - n[1] * u0[0]]; const l = Math.hypot(...u); u = u.map(x => x / l); const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], c = a.p.map((x, i) => x + n[i] * h), N = clamp(Math.round(R * 26), 12, 44);
  if (R < .06) return; g.set(M.TRIM, .8, 0); g.tube(Array.from({ length: N }, (_, i) => { const t = i / N * TAU, e = R * 1.004; return [0, 1, 2].map(k => c[k] + (u[k] * Math.cos(t) + v[k] * Math.sin(t)) * e); }), w, { closed: true, seg: 6, sub: 1 });
}
/** A cluster: list of [right, towards the viewer, height, radius, squash]. Draws films and seams, returns the balls. */
function cluster(g, list, k = 1, o = {}) {
  const B = list.map(([r, t, y, q, sy = 1]) => { const [x, z] = at(r * k, t * k); return { p: [x, y, z], r: q * k, sy }; }); const vol = b => b.r * Math.cbrt(b.sy); B.forEach((b, i) => bub(g, b.p, b.r, [1, b.sy, 1], undefined, B.filter((o, j) => o.r > .2 && (vol(o) < vol(b) || vol(o) === vol(b) && j < i)))); if (o.seams !== false) for (let i = 0; i < B.length; i++) for (let j = 0; j < i; j++) if (Math.min(B[i].r, B[j].r) > .2) seam(g, B[i], B[j], (.010 + .004 * k)); return B;
}
/** Ring where a bubble stands on the floor. */
const foot = (g, b) => { const e = b.r * b.r - (b.p[1] / b.sy) ** 2; if (e > .01) { g.set(M.TRIM, .3, 0); g.with({ p: [b.p[0], .015, b.p[2]] }, q => torus(q, Math.sqrt(e), 0, .026, { seg: 40, n: 6 })); } };
/** Little bubbles: whole, or half ones that stick to the floor. */
function drops(g, pts) { for (const [x, y, z, r, half] of pts) { if (half) { g.set(M.GLASS, K.hash(x * 9, z * 9), 2); g.with({ p: [x, y, z] }, q => q.surf((u, v) => { const e = -u * TAU, b = v * PI / 2; return [Math.cos(e) * Math.cos(b) * r, Math.sin(b) * r, Math.sin(e) * Math.cos(b) * r]; }, 22, 9, { loc: () => [-1, r, 0] })); g.set(M.TRIM, .7, 0); g.with({ p: [x, y + .012, z] }, q => torus(q, r, 0, .02, { seg: 26, n: 6 })); } else bub(g, [x, y + r * .96, z], r, null, 18); sheen(g, [x, y, z], r * 1.1, r * 2.2, .35); } }
/** Light on the polished floor under something clear: runs from p towards the viewer. */
function sheen(g, p, w, L, k = 1) { g.set(M.J, K.hash(p[0] * 3, p[2] * 5), k); const b = g.count; for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) g.v([p[0], p[1] + .012, p[2]], [0, 1, 0], [x * w, y * L, w]); g.quad(b, b + 1, b + 2, b + 3); }
const ballPost = (g, x, z, y0, y1, r = .06, b = .13) => { g.set(M.TRIM, .5, 0); rod(g, [x, y0, z], [x, y1, z], r); bub(g, [x, y1 + b * .7, z], b, null, 14); };
/** Flute of the skirt: how far out it stands at arc length s, t 0 top .. 1 bottom. */
const flute = (s, len, t, seed = 0) => { const n = Math.max(3, Math.round(len / 2.0)), f = s / len * n, i = Math.floor(f), u = f - i, h = K.hash(i % n, 4 + seed), v = K.hash((i + 1) % n, 4 + seed), ridge = Math.pow(Math.abs(2 * u - 1), 3); return -.02 + (.62 + .16 * mix(h, v, u)) * t ** 1.25 + (.17 * ridge - .07) * Math.min(1, t * 1.6); };

export default defineStyle({
  id: 'bubbles', n: 31, name: 'Soap bubbles', blurb: 'Towers of soap bubbles on a polished chrome island in a calm lilac sea.', accent: '#ff3d9a', chrome: { bg: '#cfc6d6', hi: '#8f7fd0', ink: '#3c3a4c' },
  glass: ['GLASS', 'TRIM', 'B', 'J', 'FX'], horizon: 15.8,
  sun: { az: -118, el: 24, color: '#ffe9da', int: 1.5, soft: .003 }, amb: { sky: '#c9ccdc', gnd: '#77788a', k: .7 }, exposure: 1.0, tone: 'none',
  post: { mirror: true, ao: { r: .9, k: .55, tint: '#4a4858' }, bloom: .30, bloomTh: .92, bloomSpread: .9 },
  land: { rough: 0, dome: 0, wob: .14 },
  metrics: { gate: { w: 1.5, h: 2.35 }, win: { w: 1.0, h: 1.6 }, slit: { w: .42, h: .42, shape: 'circle' }, roofH: 3.4, gateH: 3.62, gateW: 2.6, gateT: 1.2, bridgeW: 2.0 },
  kit: {
    wallMat: M.GLASS, hallMat: M.GLASS, braceMat: M.GLASS, drumH: .1, eave: 1.0, ringOut: 1.1, stringcourse: false, quoins: false, pilasters: false, plinth: false, roofSink: .02,
    prof: () => 1, corbels: null, parapet: null, drum: null, finial: null, flag: null, merlon: null, battlement: null,
    balls(c) { // the stack that makes a tower: a wide foot, then levels up to the height asked for
      const { R, H } = c, k = R / 1.35, bell = c.idx % 2 === 1, y0 = 2.6 * k, n = Math.max(1, Math.round((H - y0) / 2.4)), h = (H - y0) / n, L = [];
      if (!bell) L.push([0, .72, 1.18 * k, 1.58, 1], [-1.12, -.45, 1.5 * k, 1.38, 1], [1.08, -.62, 1.12 * k, 1.16, 1]); else L.push([-.55, .55, 2.35 * k, .86, .95]);
      for (let i = 0; i < n; i++) { const y = y0 + h * i, s = clamp(h / 2.7, .7, 1.25), odd = (i + (bell ? 1 : 0)) % 2; if (!odd) L.push([-.05, .38, y + h * .33, 1.04 * s, .92], [.62, -.15, y + h * .36, .90 * s, 1], [-1.12, .0, y + h * .30, .60 * s, 1]); else L.push([.42, -.2, y + h * .22, .97 * s, 1.55], [-1.3, .2, y + h * .72, .26, 1], [-.82, .35, y + h * .46, .44, 1], [-1.22, .45, y + h * .30, .22, 1]); }
      return L;
    },
    towerBody(g, c) {
      const { R, H, k } = c, q = R / 1.35, B = cluster(g, k.balls(c), q);
      if (c.idx % 2 === 1) { g.set(M.GLASS, .3, 2); g.surf((u, v) => { const A = -u * TAU, e = v * PI / 2, f = Math.pow(Math.max(Math.cos(e), 0), .72) * 1.36 * q; return [Math.cos(A) * f, Math.sin(e) * 2.54 * q, Math.sin(A) * f]; }, 44, 20, { loc: () => [-1, 1.3 * q, .35] }); g.set(M.TRIM, .8, 0); torus(g, 1.36 * q, .03, .03); g.set(M.GLASS, .3, .4); g.lathe([[1.36 * q, .05], [1.62 * q, .06], [1.7 * q, .02]], { seg: 44 }); g.set(M.TRIM, .7, 0); torus(g, 1.7 * q, .03, .04); sheen(g, [0, 0, 0], 1.5 * q, 3.0 * q, 1); }
      else { const b = B[0]; g.with({ p: [b.p[0], 0, b.p[2]] }, z => { z.set(M.GLASS, .3, .4); z.lathe([[1.0 * q, .07], [1.66 * q, .07], [1.76 * q, .02]], { seg: 48 }); z.set(M.TRIM, .7, 0); torus(z, 1.76 * q, .03, .035); }); for (const z of B.slice(0, 2)) { foot(g, z); sheen(g, [z.p[0], 0, z.p[2]], z.r * .95, 3.0 * q, 1); } }
      { const Q = rng(c.seed * 17 + 3), big = B.filter(b => b.r > .35 * q); for (let i = 0, n = Math.round(9 * H / 6); i < n; i++) { const b = big[Math.floor(Q() * big.length)], a = Q() * TAU, y = b.p[1] + b.r * b.sy * Q.range(-.75, .55), e = Math.sqrt(Math.max(0, b.r * b.r - ((y - b.p[1]) / b.sy) ** 2)), r = Q.range(.12, .27) * q, p = [b.p[0] + Math.sin(a) * (e + r * .55), y, b.p[2] + Math.cos(a) * (e + r * .55)]; if (y < r || big.some(o => o !== b && Math.hypot(p[0] - o.p[0], (p[1] - o.p[1]) / o.sy, p[2] - o.p[2]) < o.r)) continue; bub(g, p, r, null, 14); } }
      c.B = B; k.towerFoot(g, c);
      // a porthole sits on whichever bubble is outermost there
      const far = (a, y) => { let m = R * .7; const dx = Math.sin(a), dz = Math.cos(a); for (const b of B) { const e = b.r * b.r - ((y - b.p[1]) / b.sy) ** 2; if (e <= 0) continue; const p = b.p[0] * dx + b.p[2] * dz, D = p * p - (b.p[0] ** 2 + b.p[2] ** 2) + e; if (D > 0) m = Math.max(m, p + Math.sqrt(D)); } if (c.idx % 2 && y < 2.4 * q) m = Math.max(m, mix(1.36, .9, clamp(y / (2.2 * q)) ** 1.6) * q); return m; };
      for (const o of c.ops) { const a = o.s * TAU, z = c.plan.size(o), r = far(a, o.v + z.h / 2), cc = c.slitCtx(o); g.with({ p: polar(a, r - .02, o.v), r: [0, a, 0] }, w => { k.slit(w, cc); k.slitFill(w, cc); }); }
    },
    towerFoot(g, c) { const R = rng(c.seed * 13 + 5), q = c.R / 1.35, P = []; for (let i = 0; i < 9; i++) { const a = PI * .02 + i / 9 * TAU + R.range(-.2, .2), d = (1.95 + R() * .55) * q; if (R() < .3) continue; const [x, z] = [Math.sin(a) * d - (c.idx % 2 ? 0 : .5 * q), Math.cos(a) * d + (c.idx % 2 ? 0 : .5 * q)]; P.push([x, 0, z, R.range(.17, .3), 0]); if (R() < .3) P.push([x + .2, .0, z + .26, .15, 0]); } drops(g, P.filter(([x, , z]) => c.plan.land.d(x + (c.plan.s.towers[c.idx]?.x ?? 0), z + (c.plan.s.towers[c.idx]?.z ?? 0)) < -.35)); },
    slit(g, c) { const z = c.m.slit; g.set(M.TRIM, .6, 0); K.mould(g, { ...z, tw: .075, td: .1, r: .03, z: .05 }); K.mould(g, { ...z, w: z.w * .92, h: z.h * .92, tw: .03, td: .04, r: .014, z: -.16 }); },
    slitFill(g, c) { const z = c.m.slit; g.set(M.GLASS, .4, .7); g.with({ p: [0, z.h * .04, -.16] }, q => K.pane(q, { shape: z.shape, w: z.w * .92, h: z.h * .92 })); },
    roof(g, c) {
      const { R, H, k } = c, mini = !!c.mini, q = R / 1.35 * (mini ? 1 : 1), s = Math.min(1.25, .55 + .45 * c.kk) * (mini ? 1 : 1), y = H + (mini ? k.drumH : 0); if (mini) { const r = R * k.eave, B = [[0, 0, 0, 0]].slice(1); B.push([0, 0, y + r * .8, r / (1), 1], [.25 * r, .55 * r, y + r * 1.9, r * .55, 1], [-.1 * r, .1 * r, y + r * 2.35, r * .62, 1]); cluster(g, B, 1); return; }
      const f = c.m.roofH * c.kk / 3.4; cluster(g, [[.05, -.12, y + .42 * q, 1.6 * Math.min(s, 1.15), 1], [-.04, 1.02, y + .34 * q, .93 * s, 1.13], [0, .05, y + (.42 + 2.02 * f) * q, 1.03 * s, 1], ...(f > 1.5 ? [[.3, .3, y + (.4 + 3.3 * f) * q, .5, 1]] : [])], q);
    },

    wall(g, c) { DEFAULT.wall(g, c); },
    battlement(g, c, a, b, s) {
      const { h, t } = c, z = s * t / 2, y = h - .29; g.set(M.TRIM, s > 0 ? .2 : .5, 0); const beam = (q, A, B, w) => q.tube(K.sample(t => A.map((x, i) => mix(x, B[i], t)), 14), t => w * (.35 + .65 * Math.min(1, Math.min(t, 1 - t) * 9)), { seg: 8, sub: 1 }); beam(g, [a, y, z], [b, y, z], s > 0 ? .066 : .03); g.set(M.TRIM, .5, 0); rod(g, [a, .04, z + s * .02], [b, .04, z + s * .02], .05); const n = Math.max(1, Math.round((b - a) / 2.3)), w = (b - a) / n; for (let i = 0; i <= n; i++) { const x = a + i * w; if (i && i < n) { rod(g, [x, 0, z + s * .03], [x, y, z + s * .03], .034); if (s > 0) bub(g, [x, y - .03, z + .05], .17, null, 18); } }
      // tall ribs in every bay, with a film that bulges out where nothing is cut
      for (let i = 0; i < n; i++) { const x = a + (i + .5) * w, free = c.ops.every(o => Math.abs(o.u - x) > w * .42 + c.plan.size(o).w / 2); if (!free) continue; g.with({ p: [x, 0, z + s * .03], r: [0, s < 0 ? PI : 0, 0] }, q => { q.set(M.TRIM, .5, 0); const P = K.sample(v => { const e = -PI * v; return [-Math.cos(e) * w * .44, .06 + Math.abs(Math.sin(e)) ** .62 * (y - .34), 0]; }, 26); q.tube(P, .03, { seg: 7, sub: 1 }); if (s > 0) { q.set(M.GLASS, K.hash(i, 5), 2); q.with({ p: [0, y * .47, -.06] }, z2 => z2.ball(1, { seg: 32, s: [w * .37, y * .42, .42] })); } }); }
    },
    wallDeco(g, c) { // big bubbles resting behind the wall, small ones along its foot
      const { L, h, t } = c, R = rng(c.seed * 7 + 3), P = []; if (L > 5) for (const [f, r, y] of L > 9 ? [[.645, 1.42, .72], [.335, 1.24, .78]] : [[.5, 1.2, .74]]) { const u = f * L, b = { p: [u, h * y, -t / 2 - r * .72], r }; bub(g, b.p, r, null, undefined, null, 1); }
      if (L > 4) { let u = c.x0 + .6; while (u < c.x1 - .5) { const r = R.range(.15, .40), top = c.h - .3; if (R() < .5) { bub(g, [u, top + r * R.range(.35, .8), -t / 2 - r * R.range(-.1, .5)], r); if (R() < .5) bub(g, [u + r * 1.15, top + r * .3, -t / 2 - r * .2], r * .55, null, 14); } u += R.range(.5, 1.3); } }
      for (const s of [1, -1]) { let u = c.x0 + 1.5; while (u < c.x1 - 1.2) { const gate = c.ops.some(o => o.kind === 'gate' && Math.abs(o.u - u) < 1.55); const r = R.range(.17, .4), hf = r > .29; if (!gate && R() < .72) P.push([u, 0, s * (t / 2 + r + .12 + R() * (hf ? .75 : .35)), r, hf]); u += R.range(.35, .95); } } drops(g, P);
    },
    gatehouse(g, c, o) {
      const { m, k } = c, w = m.gateW, T = m.gateT, H = m.gateH; g.set(M.GLASS, .5); carve(g, { aux: () => .3, u0: o.u - w / 2, u1: o.u + w / 2, v0: -.4, v1: H - .3, w0: -T / 2, w1: T / 2, step: .6, vstep: .5, fine: .085, round: .05, openings: [{ u: o.u, v: -.6, w: m.gate.w, h: m.gate.h + .6, shape: m.gate.shape, round: .04 }], map: (u, v, z) => [u, v, z], loc: (u, v, z) => [u, v, z] });
      g.with({ p: [o.u, 0, 0] }, q => { for (const a of [-1, 1]) { for (const s of [-1, 1]) ballPost(q, a * w / 2, s * T / 2, 0, H - .34, .06, .24); q.set(M.TRIM, .5, 0); for (const s of [-1, 1]) rod(q, [a * (w / 2 - .34), 0, s * T / 2], [a * (w / 2 - .34), H - .32, s * T / 2], .03); rod(q, [a * w / 2, H - .32, -T / 2], [a * w / 2, H - .32, T / 2], .022); } q.set(M.TRIM, .5, 0); for (const s of [-1, 1]) { q.set(M.TRIM, s > 0 ? .2 : .5, 0); q.tube(K.sample(t => [(t - .5) * w, H - .32, s * T / 2], 14), t => (s > 0 ? .06 : .03) * (.35 + .65 * Math.min(1, Math.min(t, 1 - t) * 6)), { seg: 8, sub: 1 }); } });
      for (const s of [1, -1]) g.with({ p: [o.u, 0, s * T / 2], r: [0, s < 0 ? PI : 0, 0] }, q => k.gateTrim(q, c, s));
    },
    gateTrim(g, c) { const z = c.m.gate; g.set(M.TRIM, .5, 0); K.mould(g, { ...z, w: z.w + .06, h: z.h + .03, tw: .13, td: .16, r: .055, z: .03 }); K.mould(g, { ...z, w: z.w + .36, h: z.h + .18, tw: .05, td: .06, r: .022, z: .03 }); }, gateDeco: null, gateFill: null,
    winTrim(g, c) { const z = c.m.win; g.set(M.TRIM, .5, 0); K.mould(g, { ...z, tw: .09, td: .1, r: .04, z: .02 }); K.mould(g, { ...z, w: z.w + .2, h: z.h + .1, tw: .035, td: .04, r: .015, z: .02 }); }, winFill: null,
    hallWinFill(g, c) { const z = c.m.win; g.set(M.GLASS, .4, .6); K.pane(g, { shape: z.shape, w: z.w, h: z.h }); }, door(g, c) { const z = c.m.gate; g.set(M.TRIM, .5, 0); K.mould(g, { ...z, tw: .12, td: .14, r: .05, z: .03 }); g.set(M.GLASS, .4, .6); K.pane(g, { shape: z.shape, w: z.w, h: z.h, z: -.2 }); g.set(M.TRIM, .5, 0); rod(g, [0, 0, -.19], [0, z.h * .98, -.19], .025); for (const s of [-1, 1]) bub(g, [s * .12, z.h * .45, -.15], .06, null, 10); },

    // ---- halls: film vaults over clear walls
    gable(g, c, o) {
      const v = .16, L = o.L + v * 2, W = o.D / 2 + .16, n = Math.max(2, Math.round(L / 1.15)), sec = t => [Math.cos(PI * t) * W, Math.sin(PI * t) ** .8 * (o.rise + .12)]; g.set(M.GLASS, .4, o.small ? .5 : 1.6); g.surf((u, w) => { const [z, y] = sec(w); return [(u - .5) * L, o.y - .06 + y, z]; }, n * 6, 28, { loc: (u, w, p) => [p[0], p[1], p[2]] });
      g.set(M.TRIM, .5, 0); for (let i = 0; i <= n; i++) { const x = (i / n - .5) * L; g.tube(K.sample(t => { const [z, y] = sec(t); return [x, o.y - .06 + y * 1.008, z * 1.006]; }, 20), i % n ? .03 : .05, { seg: 7, sub: 1 }); } for (const s of [-1, 1]) rod(g, [-L / 2, o.y - .05, s * W], [L / 2, o.y - .05, s * W], .05); rod(g, [-L / 2, o.y + o.rise + .06, 0], [L / 2, o.y + o.rise + .06, 0], .035);
      if (o.small) return; const R = rng(c.seed + 9); let x = -L / 2 + .3; while (x < L / 2 - .2) { const r = R.range(.16, .42), z = R.range(-.35, .35) * W; bub(g, [x + r, o.y + Math.sqrt(Math.max(0, 1 - (z / W) ** 2)) ** .8 * (o.rise + .12) + r * .55, z], r); x += r * 2 + R.range(.1, .9); }
    },
    roofDeco: null, dormer: null,
    leanRoof(g, c) { const { W, D, H, rise } = c, L = W + .3, sec = t => { const a = t * PI / 2; return [D / 2 + .14 - (1 - Math.cos(a)) * (D + .1), H - .04 + Math.sin(a) * (rise + .06)]; }, n = Math.max(2, Math.round(L / 1.1)); g.set(M.GLASS, .4, 1.6); g.surf((u, v) => { const [z, y] = sec(v); return [(u - .5) * L, y, z]; }, n * 5, 16, { loc: (u, v, p) => p }); g.set(M.TRIM, .5, 0); for (let i = 0; i <= n; i++) { const x = (i / n - .5) * L; g.tube(K.sample(t => { const [z, y] = sec(t); return [x, y + .01, z + .008]; }, 14), i % n ? .028 : .045, { seg: 7, sub: 1 }); } rod(g, [-L / 2, H - .04, D / 2 + .14], [L / 2, H - .04, D / 2 + .14], .045); rod(g, [-L / 2, H + rise, -D / 2 + .05], [L / 2, H + rise, -D / 2 + .05], .045); },
    ridge: null, chimney(g, c, p, h) { g.set(M.TRIM, .5, 0); g.with({ p }, q => { q.lathe([[.1, -.2], [.1, h * .8], [.15, h * .86], [.1, h * .9]], { seg: 14 }); }); for (const [y, r, x] of [[.98, .14, .02], [1.12, .2, .06], [1.36, .15, -.04], [1.56, .24, .05]]) bub(g, [p[0] + x, p[1] + h * .9 + (y - .9) * 1.2, p[2]], r, null, 16); },
    hallTrim(g, c) { const { W, D, H, lean } = c, f = [[-W / 2, D / 2], [W / 2, D / 2], [W / 2, -D / 2], [-W / 2, -D / 2]]; f.forEach(([x, z], i) => { const [a, b] = f[(i + 1) % 4]; g.set(M.TRIM, .5, 0); if (!(lean && z < 0)) rod(g, [x * .99, 0, z * .99], [x * .99, H, z * .99], .055); rod(g, [x, .04, z], [a, .04, b], .05); rod(g, [x, H - .05, z], [a, H - .05, b], .042); }); },
    keepTop(g, c) { const { W, D, H } = c, r = Math.min(W, D) * .40; const f = [[-W / 2, D / 2], [W / 2, D / 2], [W / 2, -D / 2], [-W / 2, -D / 2]]; g.set(M.TRIM, .5, 0); f.forEach(([x, z], i) => { const [a, b] = f[(i + 1) % 4]; rod(g, [x, H, z], [a, H, b], .06); }); g.set(M.GLASS, .4, .4); g.with({ p: [0, H - .02, 0] }, q => q.box(W, .06, D, { r: .02 })); cluster(g, [[0, 0, H + r * .72, r, 1], [r * .55, r * .5, H + r * 1.7, r * .55, 1], [-r * .3, -.1, H + r * 2.05, r * .66, 1]], 1); f.forEach(([x, z]) => bub(g, [x * .86, H + .32, z * .86], .36)); },
    fleche(g, c) { const { W, H, rise } = c, x = c.skipL ? W * .12 : -W * .22, y = H + rise; g.with({ p: [x, 0, 0] }, q => cluster(q, [[0, 0, y + .5, .66, 1], [.1, .3, y + 1.35, .42, 1.1], [0, .0, y + 1.75, .44, 1], [0, .02, y + 2.35, .28, 1], [0, 0, y + 2.75, .16, 1]], 1)); },
    turret(g, c, x, z, y, r = .56) { g.with({ p: [x, 0, z] }, q => cluster(q, [[0, 0, y, r, 1.2], [.1, .2, y + r * 1.6, r * .7, 1], [0, 0, y + r * 2.5, r * .5, 1]], 1)); },
    pinnacle(g, c, p, s) { g.with({ p }, q => { q.set(M.TRIM, .6, 0); torus(q, s * .5, .02, .03, { seg: 20 }); cluster(q, [[0, 0, s * .5, s * .62, 1], [.05, .05, s * 1.35, s * .46, 1.05], [0, 0, s * 2.05, s * .32, 1], [0, 0, s * 2.55, s * .2, 1]], 1); }); }, crocket: null,

    flyer(g, c, o) {
      const { L, w } = c, e = o.span ? L : L - .1, top = t => [0, mix(o.a, o.b, t) + (o.span ? .35 : .12) * Math.sin(PI * t), e * t], low = t => { const a = top(t); return [0, a[1] - (o.span ? mix(1.5, .34, Math.sin(PI * t) ** .7) : mix(Math.min(1.6, o.a * .42), .3, t ** .6)), a[2]]; };
      for (const s of [-1, 1]) { g.set(M.TRIM, .5, 0); g.tube(K.sample(t => { const p = top(t); return [s * w * .36, p[1], p[2]]; }, 12), .05, { seg: 7, sub: 2 }); g.tube(K.sample(t => { const p = low(t); return [s * w * .36, p[1], p[2]]; }, 12), .036, { seg: 7, sub: 2 }); }
      let t = .03; const R = rng(c.seed + Math.round(o.a * 10)); while (t < .97) { const a = top(t), b = low(t), r = Math.min((a[1] - b[1]) * .5, .52); if (a[2] + r > e + .1) break; const tt = Math.min(.98, t + r / e), p = top(tt), q = low(tt), rr = Math.min((p[1] - q[1]) * .49, .5); bub(g, [R.range(-.05, .05), (p[1] + q[1]) / 2, p[2]], rr, [1, clamp((p[1] - q[1]) / 2 / rr, 1, 1.5), 1]); t = tt + rr / e * .92; }
    }, flyerEnds: null,
    bracePier(g, c, top) { const { L, w, base } = c, b = w * .72, y0 = base - .3; g.with({ p: [0, 0, L] }, q => { q.set(M.TRIM, .5, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) rod(q, [x * b * 1.15, y0, z * b * 1.15], [x * b * .8, top, z * b * .8], .045); torus(q, b * 1.12, top, .05, { seg: 28 }); torus(q, b * 1.6, base + .04, .05, { seg: 30 }); let y = base; const n = Math.max(2, Math.round((top - base) / (w * 1.5))), h = (top - base) / n; for (let i = 0; i < n; i++) bub(q, [0, y + h * (i + .5), 0], Math.min(b * mix(1.25, .95, i / n), h * .8), [1, clamp(h * .56 / Math.min(b * mix(1.25, .95, i / n), h * .8), .8, 1.5), 1]); }); c.k.pinnacle(g, c, [0, top + .03, L], w * 1.2); },
    stepped(g, c) { const { w, yT, L } = c, n = 4; for (let i = 0; i < n; i++) { const f = i / n, r = mix(.62, .3, f) * Math.max(.8, w); bub(g, [0, yT * .92 * (f + .5 / n), mix(L * .9, r * .55, f)], r, [1, clamp(yT * .92 / n * .6 / r, 1, 1.7), 1]); } g.set(M.TRIM, .5, 0); for (const s of [-1, 1]) g.tube(K.sample(t => [s * w * .4, yT * .95 * t, mix(L * 1.5, .1, t ** .7)], 10), .045, { seg: 7, sub: 1 }); },

    // ---- bridge
    arches: 3, pierW: .85, archTop: -.42, deckT: .1, spring: -1.2, voussoirs: false, landing: null, posts: false,
    spans(g, c) {
      const { L, w, k, y1 } = c, hw = w * .47; const set = g.set; g.set = (m, t, a, ...q) => set.call(g, m, t, .1, ...q); DEFAULT.spans(g, { ...c, k: Object.assign(Object.create(k), { spanMat: M.GLASS, voussoirs: false, pier: null }) }); delete g.set;
      const P = c.piers.length ? c.piers : []; g.set(M.TRIM, .9, 0); c.eachArch((zc, r, sy, hh) => { for (const s of [1, -1]) g.tube(K.sample(t => { const a = PI * t; return [s * hw, sy + Math.sin(a) * hh, zc + Math.cos(a) * r]; }, 22), .035, { seg: 7, sub: 1 }); });
      const pw = k.pierW; c.eachArch((zc, r, sy, hh, i) => { if (!i) return; const z = zc - r - pw / 2; for (const s of [1, -1]) for (const q of [-1, 1]) rod(g, [s * (hw + .02), -.05, z + q * pw * .40], [s * (hw + .1), y1 + .5, z + q * pw * .56], .042); for (const s of [1, -1]) rod(g, [s * (hw + .1), y1 + .62, z - pw * .56], [s * (hw + .1), y1 + .62, z + pw * .56], .04); for (const q of [-1, 1]) rod(g, [-hw - .1, y1 + .62, z + q * pw * .56], [hw + .1, y1 + .62, z + q * pw * .56], .04); g.with({ p: [0, (y1 - .1) / 2, z] }, q => { q.set(M.GLASS, .5, .1); q.box(w * .96, -y1 - .1, pw * .94, { r: .03, warp: v => { const f = 1 + .14 * clamp(-v[1] / (-y1) + .5); v[0] *= f; v[2] *= f; } }); }); });
    },
    deck(g, c) { const { L, w } = c; g.set(M.GLASS, .7, .12); g.with({ p: [0, .02, L / 2 - .1] }, q => q.box(w * .94, .1, L + 1.1, { r: .02, div: [0, 0, 20] })); g.set(M.TRIM, .9, 0); const n = Math.round(L / 1.7); for (let i = 0; i <= n; i++) { const z = -.6 + (L + 1.0) * i / n; rod(g, [-w * .46, .08, z], [w * .46, .08, z], .018); } g.set(M.GLASS, .6, .12); g.with({ p: [.1, .03, L + 1.0], r: [0, .06, 0] }, q => q.box(1.55, .05, 1.1, { r: .015 })); },
    rails(g, c) {
      const { L, w } = c, z0 = -.55, z1 = L + .42, pz = [z0, ...(c.piers || []).filter(z => z > z0 + .8 && z < z1 - .8), z1], n = pz.length - 1, h = .52; for (const s of [-1, 1]) { const x = s * w * .47; g.set(M.TRIM, .9, 0); rod(g, [x, h, z0], [x, h, z1], .046); rod(g, [x, .07, z0], [x, .07, z1], .058); rod(g, [x, -.12, z0], [x, -.12, z1], .03); for (let i = 0; i <= n; i++) { const z = pz[i]; g.set(M.TRIM, .9, 0); rod(g, [x, -.14, z], [x, h + .14, z], .118, { seg: 12, cap: .9 }); if (i < n) { const e = pz[i + 1], m = 3; g.set(M.TRIM, .9, 0); for (let j = 0; j < m; j++) { const a = mix(z, e, j / m), b = mix(z, e, (j + 1) / m), f = j % 2; rod(g, [x, f ? h : .07, a], [x, f ? .07 : h, b], .011, { seg: 5 }); } } } }
    },

    // ---- island: a chrome disc on a fluted skirt, glass pebbles at the waterline
    turfOpt: { lip: false },
    skirt(g, c, loop, y1) {
      if (loop.len < 3) return;
      const { land } = c, wl = Math.max(land.water ?? -9, y1), nv = 6, top = loop.map(p => land.top(p.x, p.z, 0)), H = -y1, ts = y => clamp(-y / Math.max(-wl, .4)); g.set(M.ROCK, .5, 0); g.band(loop, nv, (s, j, p, i) => { const y = mix(-.05, y1, j / nv); return [flute(s, loop.len, Math.min(ts(y), 1.25)), y + (j ? 0 : top[i] || 0)]; }, { vy: true, su: Math.max(3, Math.round(loop.len / 2.0)) / loop.len });
      const out = (p, y) => flute(p.s, loop.len, Math.min(ts(y), 1.25)); g.set(M.METAL, .5); loopTube(g, loop, .07, p => land.top(p.x, p.z, 0) - .01, { out: .03, seg: 8 });
      const yw = Math.max(wl + .05, y1 + .1), n = loop.length, len = loop.len, R = rng(51 + Math.round(len)), G = [], low = Math.max(0, -yw);
      const on = a => { a = ((a % len) + len) % len; let i = 0; while (i < n - 1 && loop[i + 1].s <= a) i++; const p = loop[i], q = loop[(i + 1) % n], e = i < n - 1 ? q.s : len, f = clamp((a - p.s) / Math.max(1e-4, e - p.s)), nx = mix(p.nx, q.nx, f), nz = mix(p.nz, q.nz, f), l = Math.hypot(nx, nz) || 1; return { x: mix(p.x, q.x, f), z: mix(p.z, q.z, f), nx: nx / l, nz: nz / l, s: a }; };
      if (low > .5) for (let a = R() * .8; a < len - 1.1;) { const m = 1 + Math.floor(R() * 3); for (let k = 0; k < m && a < len - 1.1; k++) { const w = R.range(.85, 1.55); G.push({ a: a + w / 2, w: w / 2, h: Math.min(R.range(.72, 1.12), low * .62), d: R.range(.26, .38), t: R(), x: R(), sk: R.range(-.22, .22), e: R.range(2.3, 3.6) }); a += w * .97; } a += R.range(.35, 1.5); }
      const bulge = a => { let m = 0; for (const o of G) { let d = Math.abs(a - o.a); d = Math.min(d, len - d) / o.w; if (d < 1) m = Math.max(m, o.d * Math.sqrt(1 - d ** 3)); } return m; };
      const N = Math.max(24, Math.round(len / .11)); let off = Array.from({ length: N }, (_, i) => { const a = i / N * len; return out({ s: a }, yw) + .04 + bulge(a) * .98; }); for (let k = 0; k < 4; k++) off = off.map((x, i) => Math.max(x * .5 + (off[(i + 1) % N] + off[(i + N - 1) % N]) * .25, x - .03)); const ring = off.map((o, i) => { const p = on(i / N * len); return [p.x + p.nx * o, yw, p.z + p.nz * o]; }); g.set(M.TRIM, .7, 0); g.tube(ring, .048, { closed: true, seg: 7, sub: 1, up: [0, 1, 0] });
      for (const o of G) { g.set(M.B, o.t, o.x); g.surf((u, v) => { const an = -u * TAU, ca = Math.cos(an), sa = Math.sin(an), rr = 1 / (Math.abs(ca) ** o.e + Math.abs(sa) ** o.e) ** (1 / o.e), q = 1 - v, X = ca * rr * q, Y = sa * rr * q, qe = Y < 0 ? mix(q, Math.min(1, Math.abs(X)), clamp(-Y * 1.8)) : q, th = Math.max(0, 1 - qe ** 3.4) ** .55, y = yw + .02 + o.h * (.5 + .5 * Y) * (1 + o.sk * X), p = on(o.a + X * o.w * (1 - .10 * Y)), e = out(p, y) - .03 + o.d * th * (1 - .25 * Y); return [p.x + p.nx * e, y, p.z + p.nz * e]; }, 32, 9, { loc: (u, v) => { const an = -u * TAU, ca = Math.cos(an), sa = Math.sin(an), rr = 1 / (Math.abs(ca) ** o.e + Math.abs(sa) ** o.e) ** (1 / o.e); return [ca * rr * (1 - v), sa * rr * (1 - v), 1 - v]; } }); }
      for (let i = 0; i < len * .16; i++) { const a = R() * len; if (bulge(a) > .02) continue; const p = on(a), r = R.range(.11, .2), o = out(p, yw) + r * .7; bub(g, [p.x + p.nx * o, yw + r * .6, p.z + p.nz * o], r, null, 14); }
    },
    troughs(g, c, loop) { // clear channels hung on the rim either side of a bridge
      for (const r of K.quayRuns(c, loop, { reach: 4.4, end: .5, min: 1.2, pad: -.05 })) { const n = r.length, e = i => Math.min(1, Math.min(i, n - 1 - i) / 2.2) ** .5, S = [[.06, .12], [.34, .10], [.42, -.02], [.40, -.36], [.30, -.58], [.10, -.66]]; g.set(M.GLASS, .5, .8); g.surf((u, v) => { const f = clamp(u, 0, 1) * (n - 1), i = Math.min(n - 2, Math.floor(f)), k = f - i, a = r[i], b = r[i + 1], w = clamp(v, 0, 1) * (S.length - 1), j = Math.min(S.length - 2, Math.floor(w)), q = w - j, o = mix(S[j][0], S[j + 1][0], q) * (.5 + .5 * e(f)), y = mix(S[j][1], S[j + 1][1], q) * (.4 + .6 * e(f)); return [mix(a.x, b.x, k) + mix(a.nx, b.nx, k) * o, y, mix(a.z, b.z, k) + mix(a.nz, b.nz, k) * o]; }, n * 2, 14, { loc: (u, v) => [u * r.len, v, 0] });
        g.set(M.TRIM, .6, 0); for (const [o, y, w] of [[.06, .13, .035], [.36, .11, .04], [.12, -.66, .03]]) g.tube(r.map((p, i) => [p.x + p.nx * o * (.5 + .5 * e(i)), y * (.4 + .6 * e(i)), p.z + p.nz * o * (.5 + .5 * e(i))]), w, { seg: 7, sub: 1 }); for (const i of [0, n - 1]) { const p = r[i]; bub(g, [p.x + p.nx * .2, .1, p.z + p.nz * .2], .16, null, 14); } }
    },
    island(g, c) { const { k, land } = c, y1 = land.water - .7; K.turf(g, land, { lip: false }); for (const loop of land.rim(0, .2)) k.skirt(g, c, loop, y1); for (const loop of land.rim(0, .3)) k.troughs(g, c, loop); },
    terrace(g, c, y1) { const { k, land } = c; K.turf(g, land, { lip: false, step: .3 }); for (const loop of land.rim(0, .2)) k.skirt(g, c, loop, y1); },
    rimTufts: null,
    coral(g, p, s, R) { for (let i = 0; i < 22; i++) { const a = R() * TAU, e = R.range(.25, 1.45), L = s * R.range(.45, 1), d = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], q = [p[0] + Math.cos(a) * s * .25 * R(), p[1], p[2] + Math.sin(a) * s * .25 * R()]; g.set(M.C, R(), 0); const P = K.sample(t => q.map((x, j) => x + d[j] * L * t + (R() - .5) * .07 * s * t), 4); g.tube(P, t => s * .055 * (1 - .5 * t), { seg: 5, sub: 1 }); for (let j = 0; j < 5; j++) { const t = R.range(.3, 1), b = P[Math.min(4, Math.round(t * 4))]; g.tint = R(); g.with({ p: b.map(x => x + (R() - .5) * .2 * s) }, z => z.ball(s * R.range(.045, .11), { seg: 7 })); } } },
    dress(g, c) {
      const { land, plan, k } = c, R = rng(17); for (const f of plan.W.values()) for (let i = 0; i < f.L * .8; i++) { const u = R() * f.L, y = R() < .55 ? R.range(.05, .5) : f.h - .3, q = (R() < .7 ? 1 : -1) * f.t / 2, e = f.e ? f.e(u) : 0; sprite(g, [f.ox + f.ux * u + f.nx * (q + .06), y + e, f.oz + f.uz * u + f.nz * (q + .06)], R.range(.12, .34), R()); } plan.s.towers.forEach((t, i) => { if (i % 2 === 0) return; for (const [r, w, s] of [[2.2, -.5, .85], [3.0, -.2, .6], [2.75, .55, 0]]) { const [x, z] = at(r, w), X = t.x + x, Z = t.z + z; if (land.d(X, Z) > -.4) continue; const y = land.top(X, Z); if (s) k.coral(g, [X, y, Z], s, R); else { g.with({ p: [X, y, Z] }, q => { cluster(q, [[0, 0, .16, .42, 1], [.05, .05, .62, .2, 1], [.3, .1, .4, .14, 1], [-.3, .2, .2, .16, 1], [.2, .35, .12, .14, 1]], 1); }); sheen(g, [X, y, Z], .45, 1, .5); } } });
      for (const s of land.islets) { const y = land.top(s.x, s.z), b = [...plan.B.values()].reduce((a, q) => { const d = Math.hypot(q.p1[0] - s.x, q.p1[2] - s.z); return !a || d < a[0] ? [d, q] : a; }, null), dx = b ? b[1].dx : 0, dz = b ? b[1].dz : 1; const P = (u, v) => [s.x + dx * u + dz * v, y, s.z + dz * u - dx * v]; drops(g, [[...P(-.15, -.85), .26, 0], [...P(-.35, -.35), .13, 1], [...P(-.05, -.42), .11, 1]].map(([x, yy, z, r, h]) => [x, yy, z, r, h])); const q = P(.95, .1); if (land.d(q[0], q[2]) < -.4) { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; g.set(M.C, .7, .5); g.with({ p: [q[0] + Math.sin(a) * .15, y + .1, q[2] + Math.cos(a) * .15], r: [.9, a, 0] }, z => z.lathe([[.002, 0], [.05, .1], [.035, .2], [.002, .25]], { seg: 7 })); } g.set(M.C, .9, .5); g.with({ p: [q[0], y + .16, q[2]] }, z => z.ball(.1, { seg: 10 })); } }
    },
  },
  glsl: {
    vertDecl: 'uniform vec3 uCam,uSun;',
    vert: `if(vM==M_J){vec3 r=vec3(viewMatrix[0][0],0.,viewMatrix[2][0]),f=normalize(vec3(viewMatrix[0][2],0.,viewMatrix[2][2]));w.xyz+=r*aLoc.x+f*aLoc.y;}`,
    lib: LIB + GC + `
/// what polished metal sees here: pale sky, a rosy horizon, dark sea with bright bands
vec3 studio(vec3 d){float y=d.y;vec2 h=normalize(d.xz+vec2(1e-4));float s=dot(h,normalize(vec2(-.95,.30))),n=nz(h*2.1+vec2(y*.6,3.)),n2=nz2(h*4.7+vec2(9.,y*.8));
 vec3 up=mix(mix(${C('#d8b9b6')},${C('#fbe6d2')},s*.5+.5),mix(${C('#aebfd6')},${C('#e6e4e8')},s*.5+.5),smoothstep(.05,.55,y));up*=mix(.55,1.15,smoothstep(.36,.62,n));up+=vec3(.55,.48,.42)*smoothstep(.60,.72,n2);
 vec3 dn=mix(${C('#2f2a30')},${C('#6f7a92')},smoothstep(-.08,-.75,y));dn=mix(dn,${C('#c9c4cc')},smoothstep(.56,.66,n)*.8);dn=mix(dn,${C('#5d4334')},smoothstep(.55,.66,n2)*.55);return mix(dn,up,smoothstep(-.16,.10,y+(n-.5)*.3));}
/// soap film colours, always pale: rose 0, lilac, sky blue .35, sea green .6, gold .8
vec3 soap(float t){vec3 c=vec3(.69,.705,.77)+vec3(.21,.16,.17)*cos(TAU*(t+vec3(0.,-.55,-.28)));return c*c*(.6+.4*c);}
`,
    sky: `
vec3 sky(vec3 rd,vec2 uv){if(uPassKind==1)return vec3(.35);vec2 q=uv.x<-.5?vec2((PI-atan(rd.x,rd.z))*SKYR,max(rd.y,0.)*17.):skyQ(uv);float y=q.y,w=.5+.5*cos((q.x+7.)*TAU/96.);
 vec2 wq=q+(nz22(q*vec2(.1667,.3333)+vec2(uTime*.004,2.))-.5)*vec2(5.,1.3);float yy=wq.y;
 vec3 lo=mix(${C('#a49fba')},${C('#d6bcc6')},smoothstep(.35,.98,w)),ro=mix(${C('#c5adba')},${C('#fbcabd')},smoothstep(.45,1.,w)),pe=mix(${C('#d2c0c2')},${C('#fde6cc')},smoothstep(.45,1.,w)),up=mix(${C('#bfc9d7')},${C('#efe8e4')},smoothstep(.45,1.,w)),tp=mix(${C('#a9c0da')},${C('#e2e3e8')},smoothstep(.42,.95,w));
 vec3 c=mix(lo,ro,smoothstep(.15,1.9,y));c=mix(c,pe,smoothstep(1.5,3.5,yy));c=mix(c,up,smoothstep(3.3,5.9,yy));c=mix(c,tp,smoothstep(5.6,8.4,yy));
 if(uv.x<-.5)return c+vec3(.9,.62,.42)*exp(-sq(wrp(q.x+6.,96.)*.14))*exp(-y*.35)*.8;
 // thin veils: long, soft, lit warm from the left
 vec2 v=vec2(q.x*.1667+q.y*.20,q.y*.55-q.x*.02)+vec2(uTime*.006,0.);vec2 wa=nz22(v*1.5+4.)-.5;float a=nz(v*vec2(1.,1.)+wa*.9)*.6+nz2(v*vec2(2.,2.6)+wa*1.6+7.)*.27+nz(v*vec2(5.,6.)+wa*3.)*.13;
 float m=smoothstep(.47,.66,a)*smoothstep(2.4,5.4,y);c=mix(c,mix(${C('#dcd3db')},${C('#f3dfdc')},smoothstep(.35,.9,w)),m*.42);float m2=smoothstep(.55,.72,nz(v*vec2(1.5,2.4)+wa*1.8+17.))*smoothstep(4.5,8.,y);c=mix(c,${C('#e7d6dd')},m2*.38);
 float b=nz(vec2(q.x*.1667,y*1.7)+wa*.5+9.);c=mix(c,mix(${C('#c7a6b4')},${C('#e9b7b2')},w),smoothstep(.56,.72,b)*smoothstep(.6,1.8,y)*smoothstep(4.6,2.6,y)*.16);
 c*=.985+.03*grain(gl_FragCoord.xy*.5);return c;}`,
    surface: `
void surface(P p,inout S s){
 if(p.m==M_WATER){s.alb=vec3(.4);return;}
 if(uPassKind==1&&p.m!=M_GLASS&&p.m!=M_TRIM&&p.m!=M_B&&p.m!=M_J&&p.m!=M_FX)s.ink=.5;
}`,
    shade: `
vec3 chromeS(P p,vec3 n){vec3 R=reflect(-p.V,n);return studio(R);}
vec3 shade(P p,inout S s){vec3 n=p.gn,c;float nv=abs(dot(n,p.V));vec3 vn=mat3(uVM)*(p.front?n:-n);
 if(p.m==M_GLASS){float T=uTime*.05;
  if(p.aux>1.2){ // a bubble: clear in the middle, colour gathered towards the edge
   float cut=smoothstep(.0,-fwidth(p.l.x)*1.5-.004,p.l.x);if(cut<.004){s.alpha=0.;return vec3(0.);}
   float r=sqrt(max(1.-nv*nv,0.));if(!p.front&&uPassKind!=1){float hl=smoothstep(.66,1.,r);s.alpha=(.045+hl*hl*.15)*cut;return mix(vec3(.45,.43,.48),vec3(.70,.65,.65),hl)*s.alpha*mix(.86,1.,p.sh);}float an=atan(vn.y,vn.x),px=fwidth(r)*1.1+.0035,h=fract(p.tint*13.7),big=smoothstep(.35,1.2,p.l.y),mr=uPassKind==1?1.:0.;vec2 sw=nz22(vn.xy*1.1+p.tint*17.+vec2(T*.6,T))-.5;
   // colours run from rose at the rim through violet and blue to green further in
   float ds=mix(.06,-.03,p.l.z)+(.975-r)*mix(2.3,3.,h)+sw.x*.30+(h>.7?-h*.35*(1.-p.l.z):0.);vec3 f=soap(ds);f=mix(f,max((f-.42)*2.1+.44,0.),mr);
   float up=smoothstep(-.15,.85,cos(an-1.62-(h-.5)*.7)),sd=smoothstep(.25,.95,.55*cos(an-.25-p.tint*1.7)+.5*cos(2.*an+.6+p.tint*4.)+sw.y),band=smoothstep(mix(.70,.58,p.l.z),.90,r)*smoothstep(.992,mix(.925,.955,p.l.z),r),pt=smoothstep(-.12,.14,sw.y),mo=max(up*mix(.16+.30*pt,1.,p.l.z),sd*mix(.30,1.,pt)*.85)+.03;
   // two tall windows, one each side, their lower edge broken like a skyline; a warm pool of light low down
   float ed=vn.y-.02-.065-.035*sin(vn.x*9.+p.tint*40.)-.02*sin(vn.x*23.+p.tint*90.),wl=smoothstep(.21,.02,abs(vn.x+.74-.20*sq(vn.y)))*smoothstep(-.05,.14,ed+.06)*smoothstep(.60,.10,vn.y),wr=smoothstep(.15,.02,abs(vn.x-.80+.25*sq(vn.y)))*smoothstep(-.06,.10,ed+.12)*smoothstep(.52,.05,vn.y);
   float dk=smoothstep(.03,-.03,ed)*smoothstep(-.62,-.02,vn.y)*smoothstep(.25,.80,r)*smoothstep(.985,.90,r),pool=smoothstep(-.05,-.75,vn.y)*smoothstep(.98,.72,r);
   float rw=band*mo*mix(.72,.82,p.l.z);float line=mix(1.,.25,mr)*smoothstep(1.-px*1.9-.008,1.-px*.9-.003,r)*smoothstep(1.,1.-px*.45,r),halo=smoothstep(.60,1.,r);
   float A=.085+halo*halo*.30+pool*.10+dk*.24+line*.42;c=mix(vec3(.43,.42,.47),vec3(.66,.60,.60),smoothstep(.30,-.65,vn.y)*.7+halo*.55);c=c*(.085+halo*halo*.32+pool*.12)+vec3(.15,.145,.18)*dk*.24+vec3(.97,.93,.935)*line*.50;
   c=c*(1.-rw)+f*rw*mix(1.,1.25,mr);c+=mix(vec3(.80,.88,1.),vec3(1.,.90,.84),h)*(wl*.27+wr*.24)*(p.front?1.:.25);c+=vec3(1.,.93,.88)*pool*.02;
   vec2 gq=vn.xy*p.l.y*13.+p.tint*50.,gi=floor(gq),gf=fract(gq)-.5;vec3 gh=hash32(gi);float dust=step(.90,gh.x)*smoothstep(.04+.13*gh.y,.0,length(gf-(gh.yz-.5)*.6))*smoothstep(.97,.9,r);c+=vec3(1.,.95,.90)*dust*.42*(p.front?1.:.5);
   float k=(p.front?1.:.50)*cut;s.alpha=(1.-(1.-A)*(1.-rw*.96))*k;c=max(c,0.)*k*mix(.86,1.,p.sh);return c;}
  vec3 w=p.w;vec2 q=abs(n.y)>.6?w.xz:vec2(dot(w.xz,normalize(vec2(-n.z,n.x)+1e-4)),w.y);float a=nz(q*vec2(.55,.30)+vec2(q.y*.12+T*.3,2.)),b=a;
  float st=smoothstep(.52,.66,a),st2=0.;float ed=smoothstep(.02,.25,length(fwidth(n)));float k=p.front?1.:.6,thin=p.aux>.05&&p.aux<.15?1.:0.,ml=thin>.5?.0:p.aux>.35&&p.aux<1.?p.aux:.25;
  float A=mix(.115+.36*ml,mix(.22,.25,abs(n.y)),thin)+ed*.20,dr=nz(vec2(q.x*2.6+sin(q.y*1.1+q.x*.7)*.55,q.y*.22+4.)),dl=smoothstep(.60,.74,dr);c=mix(vec3(.665,.61,.615),mix(vec3(.40,.41,.39),vec3(.40,.385,.44),abs(n.y)),thin)*A;c+=(soap(a*2.6+q.x*.16+q.y*.10)-.42)*(st*.075+dl*.045)*mix(1.,1.2,thin)+vec3(1.,.93,.88)*(dl*st*.05+dl*.075*(1.-thin));c+=vec3(.95,.92,.93)*ed*.14;s.alpha=A;c=max(c,0.)*k*mix(.85,1.05,p.sh);s.alpha*=k;return c;}
 if(p.m==M_TRIM){vec3 R=reflect(-p.V,n);float e=1.-nv,gn=nz(vec2(p.w.x+p.w.z,p.w.y+p.w.x-p.w.z)*1.4),dkr=step(p.tint,.4),hi=smoothstep(.80,.97,dot(vn,normalize(vec3(-.45,.62,.64))));float sdv=dot(vn.xy,normalize(vec2(.86,-.5))),eg=smoothstep(.42,.80,e)*smoothstep(1.02,.90,e);eg=max(eg*.8,max(exp(-sq((sdv+.42)*8.)),.7*exp(-sq((sdv-.62)*9.))));
  vec3 co=mix(vec3(.36,.34,.38),vec3(.10,.095,.13),dkr);c=mix(co,vec3(.74,.70,.70),eg*mix(.75,.40,dkr));c=mix(c,envMap(R,1.),.16);c=mix(c,vec3(.24,.23,.28),smoothstep(.90,1.,e)*.6);float soft=step(.85,p.tint),A=(mix(.36,.56,eg)+dkr*.32)*(1.-.06*soft);hi*=1.-.15*soft;c=c*A+(foil(dot(p.w,vec3(.21,.33,.25)))-.4)*.022+vec3(1.,.95,.91)*hi*mix(.04,.42,smoothstep(.45,.66,gn));s.alpha=A;c=max(c,0.)*mix(.75,1.,p.sh);if(!p.front){c*=.2;s.alpha*=.2;}if(uPassKind==1){c*=.45;s.alpha*=.45;}return c;}
 if(p.m==M_B){ // clear pillow: the metal seen bent through it, one hard fold of light, a pale lip
  if(!p.front){s.alpha=0.;return vec3(0.);}vec2 q=p.l.xy;float rr=p.l.z,t=p.tint*TAU,px=fwidth(rr);vec2 dir=vec2(cos(.7+(p.tint-.5)*1.6),sin(.7+(p.tint-.5)*1.6))*(p.aux>.5?vec2(1.):vec2(-1.,1.));float d=dot(q,dir)+(p.aux-.5)*.5+.05*sin(q.y*5.+t),lt=dot(normalize(n.xz+1e-4),normalize(vec2(-.95,-.05)))*.5+.5;
  vec3 deep=mix(${C('#1d2031')},${C('#6c80a8')},smoothstep(-.7,.8,q.y+(nz(q*1.3+t)-.5)*1.1)),pale=mix(${C('#8797b6')},${C('#f3f1f1')},smoothstep(-.4,.7,q.y));c=mix(deep,pale,smoothstep(-.02,.03,d)*mix(.55,.85,lt));c=mix(c,${C('#e9e2df')},smoothstep(.55,.95,lt)*.40);
  float ln=exp(-sq(d*16.)),rb=smoothstep(-.42,-.02,d)*smoothstep(.02,-.02,d);c+=vec3(1.,.96,.93)*ln*.55+(foil(.95+d*2.1)-.30)*rb*mix(.18,.55,smoothstep(.45,.75,p.aux));
  float lip=smoothstep(.905,.955,rr)*smoothstep(1.,.975,rr),in_=smoothstep(.74,.90,rr)*smoothstep(.95,.90,rr);c=mix(c,vec3(.09,.09,.13),in_*.42);c=mix(c,vec3(.66,.63,.65),lip*.62);c+=vec3(1.,.96,.94)*smoothstep(.955,.985,dot(vn,normalize(vec3(-.40,.70,.60))))*.55+envMap(reflect(-p.V,n),1.)*.10;
  float A=mix(.60,.76,lip);s.alpha=A;c*=A*mix(.76,1.,p.sh)*mix(.72,1.,smoothstep(uWater-.02,uWater+.2,p.w.y));return c;}
 if(p.m==M_J){s.alpha=0.;if(uPassKind==1)return vec3(0.);float W=p.l.z,x=p.l.x/W,y=p.l.y/W,t=fract(p.tint*7.);float X=x+(nz(vec2(p.l.x*1.3+p.tint*31.,p.l.y*.4+t*9.))-.5)*.45,win=smoothstep(1.,.30,abs(x))*smoothstep(-.05,.65,y)*smoothstep(2.,.5,y);
  float s1=exp(-sq((X-.30+t*.5)*6.8)),s2=exp(-sq((X+.45-t*.3)*5.));vec3 f=foil(X*.9+y*.25+t);c=(vec3(1.,.92,.87)*.10*(.6+.8*nz(vec2(p.l.x*4.,p.l.y*.5+t*7.)))+(f-.12)*(s1*.46+s2*.24))*win*p.aux;return max(c,0.)*mix(.5,1.,p.sh);}
 if(p.m==M_FX){s.alpha=0.;if(uPassKind==1)return vec3(0.);vec2 q=p.l.xy;float r=length(q);vec2 a=abs(rot(.12)*q);float st=exp(-a.x*30.)*exp(-a.y*4.5)+exp(-a.y*30.)*exp(-a.x*4.5);return vec3(1.,.93,.82)*(st*.9+exp(-r*r*30.)*.9+exp(-r*3.6)*.16)*smoothstep(1.,.45,r)*(.72+.28*sin(uTime*1.3+p.tint*40.));}
 if(p.m==M_WATER){vec2 w=p.w.xz,q=camQ(w),sh=shore(w);float hz=toHz(),T=uTime,far=smoothstep(7.,.5,hz);vec2 sc=(gl_FragCoord.xy/uRes-vec2(.5,uView.y))*uView.z*vec2(uView.w,1.);float X=sc.x-uView.x*SKYR,wl=.5+.5*cos((X+7.)*TAU/96.),lf=smoothstep(.35,1.,wl)*.75+.25*smoothstep(10.,-13.,sc.x);
  #define WL(p,l) (textureLod(tNoise,(p)*.0625,l).rg-.5)
  vec2 a=WL(q*vec2(.20,.62)+vec2(T*.02,T*.025),2.),b=WL(q*vec2(.62,2.1)-vec2(T*.04,-T*.04),1.4),d=WL(q*vec2(2.2,7.5)+vec2(T*.08,T*.07),1.);float h=a.y*1.1+b.y*.7+d.y*mix(.16,.30,far);
  vec3 top=mix(${C('#9b9dae')},${C('#ddd0cd')},lf),md=mix(${C('#7886a2')},${C('#b9b9c5')},lf),bt=mix(${C('#5f6e8b')},${C('#8a96aa')},lf);c=mix(top,md,smoothstep(.4,6.5,hz));c=mix(c,bt,smoothstep(5.5,17.5,hz));
  c*=1.+h*mix(.20,.11,far);c=mix(c,c*vec3(1.10,1.04,1.0)+.02,smoothstep(.05,.5,h)*.7);c=mix(c,c*vec3(.86,.88,.93),smoothstep(-.05,-.5,h)*.7);
  vec2 off=vec2(a.x*.012+b.x*.007+d.x*.0015,a.y*.018+b.y*.014+d.y*.003+.003)*mix(1.,.5,far),o2=vec2(.002,.006);vec3 m=(mirror(off)*1.4+mirror(off+o2)+mirror(off-o2))/3.4;vec4 ma=texture(tMirror,gl_FragCoord.xy/uRes+off);float obj=sat((1.-ma.a)*2.2);
  c=mix(c,(m+sq(sat(m.g))*vec3(.55,.48,.42))*vec3(.70,.68,.76)*.48+c*.07,obj*.92);vec3 dm=m-.35;dm=mix(vec3(luma(dm))*vec3(1.22,1.,.84),dm,.85);c+=dm*(1.-obj)*.80;
  // light on the crests: warm flakes on the bright side, a few cold sparks elsewhere
  float fl=nz(vec2(q.x*1.1,q.y*5.6)+vec2(T*.07,T*.10))*.62+nz2(vec2(q.x*2.6,q.y*12.)-vec2(T*.09,0.))*.38,gz=smoothstep(.0,1.,lf)*smoothstep(13.,5.,hz)*exp(-sq((X-3.2)*.17));float th=mix(.64,.545,gz);c=mix(c,mix(c*1.12+.05,${C('#f7e3d3')}*1.02,.72),smoothstep(th+.012,th+.055,fl)*smoothstep(.05,.45,gz)*.72);
  float sp=smoothstep(.770,.785,nz(q*vec2(1.0,5.6)+vec2(T*.05,T*.03)))*smoothstep(.56,.64,nz2(q*vec2(.3,.45)+4.));c+=vec3(1.,.97,.95)*sp*.5;
  // rings that spread from the chrome
  float rg=sin(sh.y*8.-T*1.1+a.x*6.)*exp(-sh.y*1.1)*smoothstep(.03,.3,sh.x);c+=vec3(.5,.48,.5)*smoothstep(.35,1.,rg)*.30*smoothstep(-.2,.3,b.x+a.y);c*=mix(.80,1.,smoothstep(.0,.9,sh.x));c*=mix(.90,1.,p.sh);return c;}
 vec3 w=p.w;vec2 scx=(gl_FragCoord.xy/uRes-vec2(.5,uView.y))*uView.z;
 if(p.m==M_GROUND){vec2 q=camQ(w.xz);vec3 N=normalize(n+vec3(nz(w.xz*.5)-.5,0.,nz2(w.xz*.5)-.5)*.05);float s1=nz(vec2(q.x*.55,q.y*.10)+3.),s2=nz2(vec2(q.x*1.6,q.y*.16)+9.);c=mix(${C('#7b859f')},${C('#c6bfc6')},smoothstep(.22,.80,s1*.70+s2*.12+.09-dot(w.xz,vec2(.014,.022))));c=mix(c,${C('#d3b9ad')},smoothstep(.50,.80,s2)*.30);c=mix(c,envMap(reflect(-p.V,N),3.),.12);
  c*=.97+.06*grain(vec2(q.x*9.,q.y*1.4));c*=mix(.72,1.,p.sh);return c;}
 if(p.m==M_ROCK){vec2 tn=normalize(vec2(-n.z,n.x)+1e-4);vec3 R=reflect(-p.V,n);float az=atan(n.x,n.z),y=sat((w.y-uWater)/2.2);
  float id=floor(p.l.x),u=fract(p.l.x);vec3 h=hash32(vec2(id+3.,7.)),h2=hash32(vec2(id+3.,19.));float us=u+(y-.5)*(h.x-.5)*.35;
  // every panel is one sweep of brushed light: a soft bright streak on grey, darker towards one side
  float g=mix(h.x,h.y,smoothstep(.0,1.,us)),w1=exp(-sq((us-mix(.15,.85,h2.x))/mix(.07,.18,h2.y))),w2=exp(-sq((us-mix(.1,.9,h2.z))/.05)),lt=dot(normalize(n.xz+1e-4),normalize(vec2(-.95,-.05)));g=(g-.5)*1.7-.03+lt*.40+(nz(vec2(p.l.x*3.1,y*.5))-.5)*.42+.20*exp(-sq((y-.13)*7.))-.06*smoothstep(.45,1.,y)-.22*exp(-sq((y-.42)*3.4))*h2.z;
  c=mix(${C('#2b2a32')},${C('#585a65')},smoothstep(-.35,.25,g));c=mix(c,${C('#93929d')},smoothstep(.2,.55,g));c=mix(c,${C('#d6d1d3')},smoothstep(.50,.95,g));c=mix(c,${C('#84604c')},smoothstep(.60,.95,h.z)*smoothstep(.75,.2,g)*.42*smoothstep(.0,.4,us));c=mix(c,mix(${C('#eef2fa')},${C('#ffeedd')},lt*.5+.5),w1*mix(.6,1.,h.y)*mix(.75,1.,lt*.5+.5)*smoothstep(1.15,.35,y+h2.x*.4));c=mix(c,${C('#fff3ea')},w2*.75*h.x);c*=mix(.55,1.,smoothstep(.0,.055,y));
  float fn=u-(.015+.19*h.z*y),fw=fwidth(us)+.006;c=mix(c,mix(${C('#efe6df')},${C('#3a3236')},step(.62,h2.y))*mix(.55,1.05,lt*.5+.5),smoothstep(fw,-fw,fn)*.72);float jn=min(u,1.-u);c=mix(c,${C('#2b282d')},smoothstep(.055,.012,abs(jn-.03))*.55);c=mix(c,${C('#f3eeee')},smoothstep(.016,.003,jn)*.8);
c=mix(c,envMap(R,2.),.22);c*=mix(vec3(.80,.84,.94),vec3(1.18,1.10,1.03),lt*.5+.5);
  c=mix(vec3(luma(c)),c,.80);c=max((c-.44)*1.16+.52,.10)*vec3(1.03,1.,.965);
  float br=grain(vec2(dot(w.xz,tn)*16.,w.y*1.0));c*=.93+.14*br;c*=vec3(.90,.91,.96)*mix(.60,1.,smoothstep(.0,.35,y))*mix(.74,1.,p.sh);c*=mix(1.,.62,smoothstep(.93,1.,y)*.6);return c;}
 if(p.m==M_C){float r=1.-nv;c=mix(${C('#8f857d')},${C('#f3ece4')},sat(dot(n,uSun)*.45+.45+(p.tint-.5)*.5))*mix(.78,1.05,p.sh);c+=vec3(1.)*pow(sat(dot(reflect(-p.V,n),uSun)),30.)*.8+envMap(reflect(-p.V,n),1.)*pow(r,3.)*.5;return c;}
 // chrome mouldings
 {vec3 dx=dFdx(n)*.35,dy=dFdy(n)*.35;c=(chromeS(p,n)*1.2+chromeS(p,normalize(n+dx))+chromeS(p,normalize(n-dx))+chromeS(p,normalize(n+dy))+chromeS(p,normalize(n-dy)))/5.2;c*=.92;c+=vec3(1.,.96,.92)*pow(sat(dot(reflect(-p.V,n),uSun)),40.)*p.sh;c*=mix(.75,1.,p.sh);return c;}
}`,
    finish: `vec3 finish(vec2 uv){vec3 c=sample_(uv);c=contrast(c,1.03,.6);return c;}`,
  },
});
