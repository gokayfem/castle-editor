// Shared by the woodland, iron and gothic styles (2, 10, 15, 16).
import { C } from '../render/common.glsl.js';
import { DEFAULT } from '../kit/parts.js';
import { makeLand } from '../core/land.js';
import * as K from '../kit/lib.js';
const { M, TAU, PI, clamp, mix, smooth, rng, noise2, noise3 } = K;
export { DEFAULT };
/** Run a default hook with some kit fields swapped, e.g. another wall material for towers. */
export const withKit = (hook, over) => (g, c, ...a) => DEFAULT[hook](g, { ...c, k: { ...c.k, ...over } }, ...a);
/** Free-standing patch of ground with the same tools as the castle island (rim, region, top...). */
export const patch = (x, z, r, water, o = {}) => makeLand({ towers: [{ id: 'p', x, z, k: 1 }], walls: [] }, { tm: 0, back: 0, wob: o.wob ?? r * .14, wf: o.wf ?? .2, water, rough: o.rough ?? .25, dome: o.dome ?? .25 }, () => r);
/** Views share one frame: a = to the right on the gallery camera, b = away from it. */
export const ab = (a, b) => [(a + b) * .7071, (a - b) * .7071];
/** Push a scenery patch outward until it clears the castle's own ground. */
export function clearOf(land, x, z, r, gap) { const [x0, z0, x1, z1] = land.bounds(), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, l = Math.hypot(x - cx, z - cz) || 1, dx = (x - cx) / l, dz = (z - cz) / l; for (let i = 0; i < 60; i++) { let d = 1e9; for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; d = Math.min(d, land.d(x + Math.sin(a) * r, z + Math.cos(a) * r)); } if (d > gap) break; x += dx * .8; z += dz * .8; } return [x, z]; }
/** Crooked stick: a tube with noise in its path and girth. */
export function stick(g, a, b, r, R, o = {}) { const n = o.n ?? 4, L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), w = (o.wob ?? .06) * L, P = []; for (let i = 0; i <= n; i++) { const t = i / n, e = i && i < n ? w : 0; P.push([0, 1, 2].map(k => mix(a[k], b[k], t) + R.range(-e, e) + (k === 1 ? -(o.sag ?? 0) * 4 * t * (1 - t) : 0))); } g.tube(P, o.taper ? t => r * (1 - o.taper * t) : r, { seg: o.seg ?? 6, sub: 2, jit: o.jit ?? .18, seed: R() * 40, capH: .3 }); return P; }
/** Broad cupped leaf with a midrib fold, for foreground plants. */
export const broad = v => Math.sin(PI * clamp(v * .96 + .02) ** .8) ** .9;
export function herb(g, p, h, n, R, o = {}) { for (let i = 0; i < n; i++) { const a = i / n * TAU + R.range(-.4, .4), l = h * R.range(.75, 1.25); g.set(o.mat ?? M.LEAF, R(), 0, 0); g.with({ p, r: [R.range(.25, .7), a, 0] }, q => q.leaf(l * (o.lw ?? .42), l, { bend: R.range(.5, 1.2), cup: .22, nv: o.nv ?? 4, nu: 2, shape: broad, sway: .02, id: 5 })); } }
/** Upright arching fern: fewer, larger fronds than K.fern. */
export function frond(g, p, h, n, R, o = {}) { const m = o.pairs ?? 10, mat = o.mat ?? M.LEAF, a0 = R() * TAU; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU + R.range(-.35, .35), L = h * R.range(.8, 1.2), dr = R.range(.55, .95), rch = R.range(.7, 1.0), P = t => [p[0] + Math.sin(a) * L * t * rch, p[1] + L * (t * 1.15 - t * t * dr), p[2] + Math.cos(a) * L * t * rch], tn = R(); g.set(mat, .35, .1, 0); g.tube([P(0), P(.35), P(.7), P(1)], t => .016 * (1 - t * .8) * (h > 1 ? 1.4 : 1), { seg: 3, sub: 2, cap: false }); for (let k = 1; k <= m; k++) { const t = k / (m + .5), q = P(t), sl = Math.atan2(1.15 - 2 * t * dr, rch), w = L * .3 * Math.sin(PI * (t * .84 + .12)) ** .75; for (const s of [-1, 1]) { g.tint = clamp(tn * .4 + .5 * t + R.range(-.1, .15)); g.with({ p: q, r: [PI / 2 - sl * .75, a + s * (1.2 - .35 * t), 0] }, z => z.leaf(w * .4, w, { bend: .35, cup: .1, nv: 2, nu: 1, shape: v => Math.sin(PI * clamp(v * .9 + .08)) ** .7, id: 4 })); } } } }
export const GL = /* glsl */`
/// cobbles: x border distance, y random, z dome height
vec3 cobble(vec2 q){vec4 v=voro(q);float h=smoothstep(.0,.30,v.y);return vec3(v.y,hash12(v.zw+7.),sqrt(h));}
/// soft moss cushion, after glsl-studies fungi_marine/04: billowed clumps with a fine star grain. x height, y tone
vec2 mossH(vec2 q){float a=bil(q*1.3),b=grain(q*9.),c=nz(q*3.7);return vec2((1.-a)*.55+c*.25+b*.2,b*.6+c*.4);}
/// Shared shadeBase takes pow(1-nv) with nv slightly above 1 when a normal faces the lens; keep a hair off axis.
vec3 offAxis(vec3 n,vec3 V){vec3 k=normalize(cross(V,vec3(0,1,0)));return dot(n,V)>.9985?normalize(n+k*(dot(n,k)<0.?-.062:.062)):n;}
/// 2D pattern coordinates on whichever face of a block this is, chosen from the coordinate that stays constant
vec2 faceUV(vec3 l){vec3 d=abs(dFdx(l))+abs(dFdy(l));return d.z<=d.x&&d.z<=d.y?l.xy:d.x<=d.y?l.zy:l.xz;}
float upMoss(vec3 w,vec3 n,float amt){return smoothstep(.55,.8,n.y*.55+nz3(w*1.1,n)*.75+amt);}
`;
export { K, M, C };
/** Painted backdrops. Everything repeats after 96 units of skyQ.x (one full turn): noise x scales are multiples of 1/6, cells divide 96. */
export const SKYL = /* glsl */`
float pf(vec2 p){return nz(p)*.58+nz2(p*2.+.3)*.28+nz(p*4.+.7)*.14;}
float wrX(float x){return mod(x+48.,96.)-48.;}
/// which side the light comes from, -1..1, eased where the turn closes
float sideL(float x){x=wrX(x);return clamp(x*.5,-1.,1.)*smoothstep(48.,41.,abs(x));}
/// wrapped cell: x local coordinate (centre 0), y id
vec2 wcell(float x,float W,float i){float c=floor(x/W)+i;return vec2(x-(c+.5)*W,mod(c,floor(96./W+.5)));}
/// leaf sprays: soft clumps broken up by a fine leaf grain
float leaves(vec2 q,float sd){return pf(vec2(q.x/3.,q.y*.36+sd))*.8+(1.-bil(vec2(q.x*.5,q.y*.55+sd*3.)))*.14+nz2(vec2(q.x*1.5,q.y*1.7+sd))*.13+grain(vec2(q.x*1.5,q.y*1.5+sd))*.09;}
/// tower with a pointed roof: half width w, wall height h, roof height s
float sdSpire(vec2 p,float w,float h,float s){float a=abs(p.x),t=(p.y-h)/s;return min(max(a-w,p.y-h),max(a-w*1.35*pow(sat(1.-t),1.25),max(h-p.y,p.y-h-s)));}
/// broken wall with a stepped top and tall arched holes
float sdRuin(vec2 p,float L,float h,float sd){float k=floor(p.x*2.6);float top=h*(.45+.75*hash11(k+sd*17.)*nz(vec2(p.x*.6,sd*3.1)))*smoothstep(L,L*.55,abs(p.x));vec2 a=vec2(mod(p.x,.72)-.36,p.y-h*.12);float hole=max(abs(a.x)-.2,a.y-h*.42+abs(a.x)*1.1);hole=max(hole,-a.y);return max(max(abs(p.x)-L,p.y-top),-hole);}
`;
/** Hanging chain: alternating closed links along a catenary. */
export function chain(g, a, b, sag, o = {}) { const r = o.r ?? .075, L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + sag * .9, n = Math.max(3, Math.round(L / (r * 1.75))), P = t => [mix(a[0], b[0], t), mix(a[1], b[1], t) - sag * 4 * t * (1 - t), mix(a[2], b[2], t)]; const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]); for (let i = 0; i < n; i++) { const t = (i + .5) / n, p = P(t), q = P(Math.min(1, t + .02)), s = P(Math.max(0, t - .02)), pt = Math.atan2(q[1] - s[1], Math.hypot(q[0] - s[0], q[2] - s[2])); g.with({ p, r: [-pt, yaw, i % 2 ? PI / 2 : 0] }, z => z.tube([[r * .55, 0, -r], [r * .55, 0, r], [-r * .55, 0, r], [-r * .55, 0, -r]], o.w ?? .02, { closed: true, seg: 4, sub: 2 })); } }
/** Wrought-iron fleur: stacked knops, a lance head and curling leaves. Total height h. */
export function fleur(g, p, h, o = {}) { const w = o.w ?? h * .16; g.with({ p }, q => { q.lathe([[w * .34, 0], [w * .2, h * .1], [w * .16, h * .3], [w * .42, h * .34], [w * .42, h * .37], [w * .14, h * .41], [w * .12, h * .6], [w * .34, h * .64], [w * .1, h * .69], [w * .26, h * .8], [.004, h]].map(([a, b]) => [Math.max(a, .004), b]), { seg: 7, crease: 50 }); const lv = o.levels ?? [[.2, 1], [.48, .72]]; for (const [y, s] of lv) for (let i = 0; i < (o.n ?? 4); i++) q.with({ p: [0, h * y, 0], r: [0, i / (o.n ?? 4) * TAU + (o.a ?? .4), 0] }, z => z.tube([[0, 0, 0], [0, h * .03 * s, w * .55 * s], [0, h * .13 * s, w * .95 * s], [0, h * .17 * s, w * .7 * s], [0, h * .13 * s, w * .55 * s]], t => w * .13 * s * (1 - t * .55), { seg: 4, sub: 2 })); }); }
/** Lancet tracery inside an opening: mullions, sub-arches and a rose. Tubes at depth z. */
export function tracery(g, o) { const { w, h } = o, z = o.z ?? 0, r = o.r ?? .03, n = o.n ?? 2, T = pts => g.tube(pts.map(p => [p[0], p[1], z]), r, { seg: 5, sub: 2, cap: false }), P = K.headPath(o.shape ?? 'pointed', w, h, 20); T(K.resample(P, .16)); const yS = h * .52, bw = w / n; for (let i = 1; i < n; i++) T([[-w / 2 + bw * i, 0], [-w / 2 + bw * i, yS]]); for (let i = 0; i < n; i++) { const cx = -w / 2 + bw * (i + .5), A = K.headPath('pointed', bw, bw * 1.25, 10).filter(q => q[1] > .02).map(q => [cx + q[0], yS - bw * .12 + q[1] * .8]); T(A); } const cy = h * .78, R = w * .19; g.tube(Array.from({ length: 10 }, (_, i) => [Math.cos(i / 10 * TAU) * R, cy + Math.sin(i / 10 * TAU) * R, z]), r, { closed: true, seg: 4, sub: 1 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3; g.tube([[0, cy, z], [Math.cos(a) * R, cy + Math.sin(a) * R, z]], r * .6, { seg: 4, sub: 1, cap: false }); } if (o.bar !== false) for (const y of [.2, .38]) T([[-w / 2, h * y], [w / 2, h * y]]); }
/** finish helper: signed screen-space curvature from the normal buffer. x > 0 on convex edges, y > 0 in creases. */
export const CAV = `
vec2 cavity(vec2 u,float w){vec3 fw=worldAt(vec2(.5)),rt=normalize(cross(fw,vec3(0,1,0))),up=cross(rt,fw);vec2 t=w*uS/uRes;float z=zAt(u);vec2 r=vec2(0);
 for(int i=0;i<4;i++){float a=float(i)*.7854;vec2 d=vec2(cos(a),sin(a));vec4 p=textureLod(tNor,u+d*t,0.),m=textureLod(tNor,u-d*t,0.);float ok=step(abs(p.w-m.w),.55+w*.05);float k=dot(p.xyz-m.xyz,rt*d.x+up*d.y)*ok;r+=vec2(max(k,0.),max(-k,0.));}
 return min(r*.25,1.);}`;
/** finish helper: world point to screen uv, w = world units per screen height at that point. */
export const PROJ = `
vec3 projUV(vec3 P){vec3 fw=worldAt(vec2(.5)),rt=normalize(cross(fw,vec3(0,1,0))),up=cross(rt,fw),e=worldAt(vec2(1.,.5)),t=worldAt(vec2(.5,1.));vec3 d=P-uCam;float z=dot(d,fw),kx=dot(e,rt)/dot(e,fw),ky=dot(t,up)/dot(t,fw);return vec3(.5+.5*dot(d,rt)/(z*kx),.5+.5*dot(d,up)/(z*ky),2.*z*ky);}`;
/** Leaf laid on a surface: at(across -1..1, along 0..1) gives the point, w(along) its half width. */
export const leafOn = (g, at, id, o = {}) => g.surf((u, v) => at((u * 2 - 1) * (o.w || ovate)(v), v, u * 2 - 1), o.nu ?? 6, o.nv ?? 9, { loc: (u, v) => [u - .5, v, id], flip: o.flip });
export const ovate = v => Math.max(.012, Math.sin(PI * clamp(v * .93 + .05) ** .72) ** .85 * (1 - .15 * v));
/** Plank deck across a bridge. */
export function planks(g, c, o = {}) { const { L, w } = c, R = rng(c.seed + 2), st = o.step ?? .33, n = Math.round((L + 1.5) / st), z0 = -1.5; for (let i = 0; i < n; i++) { const z = z0 + (i + .5) * (L + 1.7) / n; g.set(M.WOOD, R(), o.aux ? o.aux(z) : 0); g.with({ p: [R.range(-.02, .02), .02 + R.range(-.01, .01), z], r: [R.range(-.015, .015), R.range(-.015, .015), 0] }, q => q.box(w * R.range(.96, 1.0), .11, (L + 1.7) / n * .965, { r: .02, div: [3, 0, 0], jit: .012, seed: i * 1.7, loc: [i * 2.3, 0, 0] })); } }
/** Spur gear in the xy plane, facing +z. */
export function gear(g, r, o = {}) { const n = o.teeth ?? Math.round(r * 34), d = o.d ?? r * .22, ro = r, ri = r * .87, P = []; for (let i = 0; i < n; i++) for (const [e, q] of [[-.32, ri], [-.2, ro], [.2, ro], [.32, ri]]) { const a = (i + e) / n * TAU; P.push([Math.cos(a) * q, Math.sin(a) * q]); } const hole = Array.from({ length: 24 }, (_, i) => [Math.cos(-i / 24 * TAU) * r * .68, Math.sin(-i / 24 * TAU) * r * .68]); g.extrude(P, d, { holes: [hole], bevel: d * .12, bs: 1 }); const m = o.spokes ?? 6; for (let i = 0; i < m; i++) g.with({ r: [0, 0, i / m * TAU] }, q => q.with({ p: [0, r * .42, 0] }, z => z.box(r * .15, r * .62, d * .6, { r: d * .1, taper: 0 }))); g.with({ r: [PI / 2, 0, 0] }, q => q.lathe([[r * .02, d * .95], [r * .1, d * .95], [r * .13, d * .7], [r * .22, d * .6], [r * .22, -d * .6], [.01, -d * .6]], { seg: 14, crease: 35 })); }
/** Pipe with bolted flanges at path fractions fl. */
export function pipe(g, pts, r, o = {}) { const cr = K.sample(t => t, 1), n = pts.length; g.tube(pts, r, { seg: o.seg ?? 10, sub: o.sub ?? 4, jit: 0 }); for (const i of o.fl ?? [0, n - 1]) { const a = pts[Math.max(0, Math.min(n - 2, i))], b = pts[Math.max(1, Math.min(n - 1, i + 1))], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, D = [0, 1, 2].map(k => (b[k] - a[k]) / l), p = pts[i]; for (const [w, s] of [[1.55, .32], [1.3, .7]]) g.tube([p.map((v, k) => v - D[k] * r * s), p.map((v, k) => v + D[k] * r * s)], r * w, { seg: 12, sub: 1, capH: .02 }); } }
/** Riveted pressure vessel with a domed lid. */
export function boiler(g, p, r, h, o = {}) { g.with({ p }, q => { q.set(M.D, o.tint ?? .8); q.lathe([[r, h * .12], [r, h * .74]], { seg: 24, vy: true }); q.lathe(K.sample(t => [r * Math.cos(t * PI * .47), h * .74 + r * .8 * Math.sin(t * PI * .5)], 7), { seg: 24, vy: true }); q.set(M.C, .5); for (const [y, w, e] of [[.0, 1.14, .1], [.13, 1.08, .06], [.40, 1.03, .035], [.74, 1.07, .05]]) q.lathe([[r * w - .03, h * y - e], [r * w, h * y - e * .7], [r * w, h * y + e * .7], [r * w - .03, h * y + e]], { seg: 24, crease: 40 }); q.lathe([[r * 1.05, 0], [r * 1.05, h * .12], [r * .9, h * .13]], { seg: 24, crease: 40 }); const ty = h * .74 + r * .8; q.lathe([[r * .34, ty - .06], [r * .34, ty + .03], [r * .22, ty + .05], [r * .22, ty + .14], [r * .28, ty + .15], [r * .26, ty + .2], [r * .1, ty + .24], [.005, ty + .27]], { seg: 12, crease: 40 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + .3; q.tube(K.sample(t => polarY(a, r * Math.cos(t * PI * .42) + .012, h * .74 + r * .8 * Math.sin(t * PI * .5)), 6), .018, { seg: 4, sub: 1, cap: false }); } }); }
const polarY = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
/** Wisp of steam: overlapping balls whose tint is their opacity. */
export function steam(g, p, h, r0, r1, dr, seed) { const R = rng(seed * 7 + 1), n = 11; for (let i = 0; i < n; i++) { const t = (i + .3) / n, w = .22 * h * t; g.set(M.H, clamp(Math.sin(PI * clamp(t * .92 + .1)) ** .7 * (1 - t * .45)), i % 3 / 4, 0); g.with({ p: [p[0] + dr[0] * t ** 1.3 + R.range(-w, w) * .5, p[1] + h * t, p[2] + dr[1] * t ** 1.3 + R.range(-w, w) * .5] }, q => q.ball(mix(r0, r1, t ** .8) * R.range(1.0, 1.45), { seg: 12, s: [1, 1.15, 1], seed: seed + i * .7 })); } }
/** Raised ground on one coarser field, so the distance field is sampled once for turf, skirt and rim. */
export const terraceOf = st => function terrace(g, c, y1) { const { k, land } = c; K.turf(g, land, { ...k.turfOpt, step: st }); for (const loop of land.rim(0, .4, st)) { g.set(M.ROCK, .3, .6); g.band(loop, 3, (s, j) => [[-.1, .017, .12, .3][j], K.mix(-.12, y1, j / 3)]); g.set(M.ROCK, .5); k.cliff(g, c, loop, y1); } };
