// Group A helpers: lighthouse parts (gallery, lantern, spiral ramp) and engraved line work.
import * as K from '../kit/lib.js';
import { carve } from '../core/mesher.js';
const { M, TAU, PI, clamp, mix, ring, polar } = K;

/** Gallery: floor disc on a flared cove, rim, posts and rails. y = floor height, R outer radius, r shaft radius. */
export function gallery(g, o) {
  const { y, R, r } = o, ed = o.edge ?? M.TRIM, body = o.mat ?? M.WALL, seg = o.seg ?? 56, th = o.th ?? .13, cove = o.cove ?? .62; g.set(body, .5);
  g.lathe(K.fillet([[r - .02, y - th - cove], [r + .02, y - th - cove * .8], [mix(r, R, .45), y - th - cove * .32], [R - .07, y - th]], .1, 4), { seg, vy: true, crease: 60 });
  g.set(o.rimMat ?? body, .5); g.lathe(K.fillet([[R - .07, y - th], [R, y - th], [R, y], [R - .05, y]], .02, 1), { seg, vy: true, crease: 40 }); g.set(o.floorMat ?? body, .4); g.lathe([[R - .05, y], [.02, y + .001]], { seg, crease: 40 });
  for (const h of o.edges ?? [y - th + .012, y - .015]) { g.set(ed, .5); hoop(g, R + .008, h, o.edgeR ?? .018, seg); }
  const rr = R - (o.inset ?? .05), h = o.railH ?? .36, n = o.posts ?? 20; for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU, s = Math.sin(a) * rr, c = Math.cos(a) * rr; g.set(o.postMat ?? ed, K.hash(i, 3)); g.tube([[s, y - .01, c], [s, y + h, c]], o.postR ?? .014, { seg: 5, sub: 1, cap: false }); }
  for (const [q, w] of o.rails ?? [[1, .026]]) { g.set(o.railMat ?? ed, .5); hoop(g, rr, y + h * q, w, seg); }
}
/** Thin ring. */
export function hoop(g, r, y, w, seg = 48, o = {}) { g.lathe([0, 1, 2, 3, 4, 5, 6].map(i => { const a = -PI / 2 + i / 6 * TAU * (o.half ? .5 : 1); return [r + Math.cos(a) * w, y + Math.sin(a) * w * (o.fy ?? 1)]; }), { seg, crease: 80 }); }

/** Glazed lantern room with n flat sides. Panes carry loc = position relative to the lamp, so a shader can place the flame.
 *  o: {y, base:[r,h], glass:[r,h], roof:[r,h], n, ball, spike, mats:{body,frame,pane,roof,ball,edge}} */
export function lantern(g, o) {
  const { y } = o, n = o.n ?? 8, X = { body: M.WALL, frame: M.METAL, pane: M.GLASS, roof: M.ROOF, ball: M.METAL, edge: M.TRIM, ...o.mats }, [br, bh] = o.base, [gr, gh] = o.glass, [rr, rh] = o.roof, a0 = o.a0 ?? 0, seg = 40, fr = o.frame ?? .045;
  g.set(X.body, .5); g.lathe(K.fillet([[br, y - .04], [br, y + bh - .06], [br + .05, y + bh - .05], [br + .05, y + bh], [.02, y + bh]], .015, 1), { seg, vy: true, crease: 40 }); g.set(X.edge, .5); hoop(g, br + .052, y + bh - .012, o.edgeR ?? .016, seg);
  const y0 = y + bh, y1 = y0 + gh, ca = Math.cos(PI / n), w = 2 * gr * Math.sin(PI / n);
  for (let i = 0; i < n; i++) { const a = a0 + (i + .5) / n * TAU, b = a0 + i / n * TAU, P = (q, h, rad) => polar(q, rad, h);
    if (X.pane !== null) { g.set(X.pane, o.tint ?? .5, 0); const c = g.count, nn = [Math.sin(a), 0, Math.cos(a)], r1 = gr - .02; for (const [q, h] of [[b, y0], [b + TAU / n, y0], [b + TAU / n, y1], [b, y1]]) { const p = P(q, h, r1); g.v(p, nn, [p[0], h - (y0 + gh * .46), p[2]]); } g.quad(c, c + 1, c + 2, c + 3); }
    g.set(X.frame, .4); g.with({ p: P(b, y0 + gh / 2, gr), r: [0, b, 0] }, q => q.box(fr * 1.5, gh, fr * 1.3, { r: .012 })); for (const h of o.bars ?? [.34]) g.with({ p: [Math.sin(a) * gr * ca, y0 + gh * h, Math.cos(a) * gr * ca], r: [0, a, 0] }, q => q.box(w, fr * .6, fr * .6, { r: .008 }));
    for (const x of o.mull ?? []) g.with({ p: [Math.sin(a) * gr * ca, y0 + gh / 2, Math.cos(a) * gr * ca], r: [0, a, 0] }, q => q.with({ p: [x * w, 0, 0] }, z => z.box(fr * .5, gh, fr * .5, { r: .008 })));
  }
  g.set(X.frame, .5); for (const h of [y0 + .02, y1 - .03]) for (let i = 0; i < n; i++) { const a = a0 + (i + .5) / n * TAU; g.with({ p: [Math.sin(a) * gr * ca, h, Math.cos(a) * gr * ca], r: [0, a, 0] }, q => q.box(w + fr, .07, fr * 1.6, { r: .015 })); }
  // roof: flat facets with raised hips
  const pr = o.prof || (t => [mix(rr, .06, t), rh * t - .05 * Math.sin(t * PI)]), nv = o.nv ?? 4; g.set(X.roof, .5); const ye = y1 + (o.lift ?? .02);
  if (o.round) { g.lathe([[.05, ye - .02], [rr - .02, ye - .02], ...K.sample(t => { const q = pr(t); return [q[0], ye + q[1]]; }, 10)], { seg, crease: 40 }); }
  else for (let i = 0; i < n; i++) { const b0 = a0 + i / n * TAU, b1 = b0 + TAU / n; g.set(X.roof, K.hash(i, 21)); g.surf((u, v) => { const [r, h] = pr(v), a = polar(b0, r, ye + h), b = polar(b1, r, ye + h); return [mix(a[0], b[0], u), a[1], mix(a[2], b[2], u)]; }, 2, nv, { loc: (u, v) => [(u - .5) * w * (rr / gr) * (1 - v), v * Math.hypot(rr, rh), i] }); const c = g.count, A = polar(b0, rr, ye), B = polar(b1, rr, ye); g.set(X.roof, .1, 1); g.v([0, ye - .02, 0], [0, -1, 0], [0, 0, 9]); g.v(A, [0, -1, 0], [0, 0, 9]); g.v(B, [0, -1, 0], [0, 0, 9]); g.tri(c, c + 2, c + 1); }
  const hips = o.hips ?? n; for (let i = 0; i < hips; i++) { const b = a0 + i / hips * TAU; g.set(X.edge, K.hash(i, 5)); g.tube(K.sample(t => { const q = pr(t); return polar(b, q[0] + .008, ye + q[1] + .008); }, 4), o.hipR ?? .014, { seg: 5, sub: 1 }); }
  g.set(X.edge, .5); if (o.round) hoop(g, rr, ye, .03, seg); else g.tube(Array.from({ length: n }, (_, i) => polar(a0 + i / n * TAU, rr + .006, ye - .005)), o.eaveR ?? .022, { seg: 5, sub: 1, closed: true, raw: true });
  const yt = ye + rh, bl = o.ball ?? .15; g.set(X.ball, .5); g.lathe([[.1, yt - .04], [.06, yt + .05], [.05, yt + .1]], { seg: 14 }); g.with({ p: [0, yt + .06 + bl, 0] }, q => q.ball(bl, { seg: 20 })); g.set(o.spikeMat ?? X.edge, .5); g.tube([[0, yt + 2 * bl, 0], [0, yt + 2 * bl + (o.spike ?? .5), 0]], t => .02 * (1 - t * .8), { seg: 5, sub: 1 }); return { y0, y1, top: yt + .06 + 2 * bl };
}

/** Double spiral ramp round a shaft: two parapet bands that climb together, the lowest half turn of each standing on the ground.
 *  o: {H top, r shaft, rad(y) outer radius, pitch per turn, h parapet height, y0 start height, a0 start angle, th} */
export function spiral(g, o) {
  const { H, r, rad, pitch, h, a0 } = o, th = o.th ?? .12, n = o.strands ?? 2, body = o.mat ?? M.A, edge = o.edge ?? M.TRIM;
  for (let k = 0; k < n; k++) {
    const s0 = a0 + k * TAU / n, half = TAU / n, yt = a => o.y0 + (a - s0) / TAU * pitch, a1 = s0 + (H - .06 + h * .5 - o.y0) / pitch * TAU, top = a => Math.min(yt(a), H - .05), bot = a => yt(a) - h, R = y => rad(clamp(y / H)), at = (a, q, y) => [Math.sin(a) * q, y, Math.cos(a) * q], N = Math.ceil((a1 - s0) / .13), N1 = Math.ceil(half / .13), L = a => (a - s0) * o.R0;
    g.set(body, .3 + k * .2); g.surf((u, v) => { const a = mix(s0, s0 + half, u), y = mix(-.5, top(a), v); return at(a, R(y), y); }, N1, 10, { loc: (u, v, p) => [L(mix(s0, s0 + half, u)), p[1] - top(mix(s0, s0 + half, u)), 0] });
    const S = s0 + half, E = a1; g.surf((u, v) => { const a = mix(S, E, u), y = mix(Math.min(bot(a), top(a)), top(a), v); return at(a, R(y), y); }, N - N1, 3, { loc: (u, v, p) => [L(mix(S, E, u)), p[1] - top(mix(S, E, u)), 0] });
    g.set(body, .3 + k * .2, .25); g.surf((u, v) => { const a = mix(s0, E, u), y = mix(Math.min(bot(a) + .02, top(a)), top(a), v); return at(a, R(y) - th, y); }, N, 2, { flip: true, loc: (u, v, p) => [L(mix(s0, E, u)), p[1] - top(mix(s0, E, u)), 1] });
    g.set(edge, .5); g.surf((u, v) => { const a = mix(s0, E, u), y = top(a), q = R(y); return [Math.sin(a) * (q - th * v + .012 * (1 - 2 * v)), y + .012 * Math.sin(v * PI), Math.cos(a) * (q - th * v + .012 * (1 - 2 * v))]; }, N, 2, { loc: (u, v) => [L(mix(s0, E, u)), v, 2] });
    // the walkway and its underside
    g.set(o.floor ?? body, .6, .5); for (const [dy, fl] of [[.1, false], [0, true]]) g.surf((u, v) => { const a = mix(s0 + (fl ? half : 0), E, u), y = Math.min(bot(a) + dy, H - .1); return at(a, mix(R(y) - .01, r - .05, v), y); }, N, 2, { flip: fl, loc: (u, v) => [L(mix(s0, E, u)), v * (R(0) - r), fl ? 4 : 3] });
    // closed end where the ground-standing part stops, and the foot of each strand
    g.set(body, .4); for (const [a, lo, hi, fl] of [[S, -.5, bot(S) + .02, false], [s0, -.5, o.y0, true]]) g.surf((u, v) => { const y = mix(lo, hi, v); return at(a, mix(r - .05, R(y), fl ? u : 1 - u), y); }, 2, 6, { loc: (u, v, p) => [u * .6, p[1] - hi, 0] });
  }
}

/** Window box that carries an opening of a tower out through whatever is wrapped round the shaft. Frame: origin on the shaft face at sill height, +Z out. */
export function windowBox(g, z, out, o = {}) {
  const w = z.w, h = z.h, e = o.e ?? .13; g.set(o.mat ?? M.WALL, .5); carve(g, { u0: -w / 2 - e, u1: w / 2 + e, v0: -e, v1: h + e * 1.3, w0: -.2, w1: out, step: .3, vstep: .3, fine: .06, round: .025, openings: [{ u: 0, v: 0, w, h, shape: z.shape, round: .02 }], map: (u, v, q) => [u, v, q], loc: (u, v, q) => [u, v, q] });
  g.set(o.edge ?? M.TRIM, .5); K.mould(g, { shape: z.shape, w, h, z: out + .005, tw: .035, td: .035, r: .01, in: -.012 }); K.slab(g, w + 2 * e + .06, .05, .12, [0, -e - .01, out - .03], {}); g.set(o.fill ?? M.GLASS, .2, 1); g.with({ p: [0, 0, out * .25] }, q => K.pane(q, { shape: z.shape, w: w * 1.1, h: h * 1.05, aux: 1 }));
}

/** Engraved line work. k counts lines across a family, y runs along it in stroke lengths, t is the tone (0 ink .. 1 paper). */
export const ENGRAVE = /* glsl */`
float gouge(float k,float y,float t,float aa){k+=(vnt(vec2(y*.8,k*.09))-.5)*1.1;float id=floor(k),f=abs(k-id-.5);vec2 h=hash22(vec2(id,17.));
 // each lane is a chain of single cuts: every cut swells in the middle and runs out to a point
 float yy=y*(.75+.5*h.x)+h.y*31.,c=floor(yy),q=2.*(yy-c)-1.;vec2 g=hash22(vec2(c,id*3.+1.));float n=(1.-q*q*abs(q))*(.62+.42*g.x)*.78+.22*vnt(vec2(y*4.1+h.y*53.,id*3.));
 float w=mix(-.50,.66,t)+(n-.5)*1.02;float a=smoothstep(-aa,aa,w-f)*smoothstep(-.02,aa*.35,w);return 1.-(1.-a)*smoothstep(-.02,aa*.8,.5-w);}
/// keeps the lines between d0 and 2 d0 apart on the page: families halve or double instead of turning grey. dk: lines per pixel
float engr(float k,float y,float t,float dk,float d0,bool fine){float L=log2(max(dk*d0,1e-4));if(!fine)L=max(L,0.);float a=floor(L),b=smoothstep(.3,.7,L-a),s=exp2(-a);float g=b<1.?gouge(k*s,y,t,dk*s*.75):0.;if(b>0.)g=mix(g,gouge(k*s*.5+7.,y,t,dk*s*.375),b);return g;}
float dens(float k){return length(vec2(dFdx(k),dFdy(k)));}
`;

/** Square beam between two points. w across, d deep, up = rough direction of the deep side. loc = (length along, across -1..1, face). */
export function beam(g, a, b, w, d = w, o = {}) {
  const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], nm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
  const T = sub(b, a), L = Math.hypot(...T), t = nm(T); let up = o.up || [0, 1, 0]; if (Math.abs(t[0] * up[0] + t[1] * up[1] + t[2] * up[2]) > .98) up = [1, 0, 0]; const s = nm(cr(t, up)), n = cr(s, t), w1 = o.w1 ?? w, d1 = o.d1 ?? d;
  const P = (e, i, j) => { const q = e ? b : a, ww = (e ? w1 : w) / 2 * i, dd = (e ? d1 : d) / 2 * j; return [q[0] + s[0] * ww + n[0] * dd, q[1] + s[1] * ww + n[1] * dd, q[2] + s[2] * ww + n[2] * dd]; };
  [[n, [-1, 1], [1, 1]], [s, [1, 1], [1, -1]], [n.map(x => -x), [1, -1], [-1, -1]], [s.map(x => -x), [-1, -1], [-1, 1]]].forEach(([N, p, q], f) => { const c = g.count; g.v(P(0, ...p), N, [0, -1, f]); g.v(P(0, ...q), N, [0, 1, f]); g.v(P(1, ...q), N, [L, 1, f]); g.v(P(1, ...p), N, [L, -1, f]); g.quad(c, c + 1, c + 2, c + 3); });
  if (o.caps !== false) for (const [e, N] of [[0, t.map(x => -x)], [1, t]]) { const c = g.count, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (const [i, j] of C) g.v(P(e, i, j), N, [e * L, i, 4]); e ? g.quad(c + 3, c + 2, c + 1, c) : g.quad(c, c + 1, c + 2, c + 3); }
}
/** Round shrub built of overlapping balls, so its outline is scalloped. */
export function shrub(g, p, r, R, o = {}) {
  const n = o.n ?? 26, q = o.puff ?? .30; g.set(o.mat ?? M.LEAF, R(), .2); g.with({ p: [p[0], p[1] + r * .55, p[2]], s: [1, .86, 1] }, z => { z.ball(r * .80, { seg: 14 }); for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 1.62, a = i * 2.39996 + R() * .5, k = Math.sqrt(Math.max(1 - y * y, 0)), rr = r * (.76 + R() * .10); z.set(o.mat ?? M.LEAF, R(), 0); z.with({ p: [Math.sin(a) * k * rr, y * rr, Math.cos(a) * k * rr] }, b => b.ball(r * q * R.range(.8, 1.15), { seg: o.seg ?? 7 })); } });
}
/** Low kerb of blocks along a rim. Skips stretches where skip(x, z) holds. loc = (run length, across, 0 top / 1 sides). */
export function kerb(g, loop, o = {}) {
  const w = o.w ?? .2, h = o.h ?? .16, n = loop.length, sk = o.skip || (() => false), off = o.off ?? 0, on = loop.map(p => !sk(p.x + p.nx * off, p.z + p.nz * off)); let i0 = on.indexOf(false); const closed = i0 < 0; if (closed) i0 = 0;
  const runs = []; let cur = null; for (let i = 0; i <= n; i++) { const j = (i0 + i) % n; if (on[j]) { (cur ||= []).push(loop[j]); } else if (cur) { runs.push(cur); cur = null; } } if (cur) runs.push(cur);
  for (const r of runs) { if (r.length < 2) continue; let s = 0; const S = r.map((p, i) => i ? (s += Math.hypot(p.x - r[i - 1].x, p.z - r[i - 1].z)) : 0), prof = [[-w / 2, -h], [-w / 2, h * .45], [-w / 2 + .03, h * .5], [w / 2 - .03, h * .5], [w / 2, h * .45], [w / 2, -h * 1.6]], fn = [[-1, 0], [0, 1], [0, 1], [1, 0]];
    [[0, 1, [-1, 0], 1], [2, 3, [0, 1], 0], [4, 5, [1, 0], 1]].forEach(([a, b, N, side]) => { const c = g.count; r.forEach((p, i) => { for (const [k, q] of [a, b].entries()) { const e = off + prof[q][0], y = o.y?.(p) ?? 0; g.v([p.x + p.nx * e, y + prof[q][1], p.z + p.nz * e], [p.nx * N[0], N[1], p.nz * N[0]], [S[i], prof[q][side], side]); } }); for (let i = 0; i < r.length - 1; i++) { const q = c + i * 2; g.quad(q, q + 1, q + 3, q + 2); } });
    if (!closed) for (const [p, d] of [[r[0], -1], [r.at(-1), 1]]) { const c = g.count, tx = -p.nz * d, tz = p.nx * d; for (const q of [0, 2, 3, 5]) g.v([p.x + p.nx * (off + prof[q][0]), (o.y?.(p) ?? 0) + prof[q][1], p.z + p.nz * (off + prof[q][0])], [tx, 0, tz], [0, 0, 2]); g.quad(c, c + 1, c + 2, c + 3); g.quad(c + 3, c + 2, c + 1, c); }
  }
}
