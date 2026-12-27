// Embroidery workshop: thread colours, wrapped shapes, plied cords, turf stitches, French knots, and the stitch shader.
import * as K from '../kit/lib.js';
const { M, TAU, PI, clamp, mix, rng } = K;
/** Thread colours by slot; tint carries (slot + .5) / 32. */
export const COL = ['#ead9c5', '#dbc4a8', '#bd9a70', '#cf9c3a', '#2b3f69', '#cb6d80', '#b64560', '#f0eae2', '#b9bbc4', '#8b8846', '#646236', '#3c4630', '#b3ac66', '#4d4742', '#826f5d', '#bfa488', '#5d5148', '#d3bd9c', '#768da2', '#3c5a7c', '#a9b7c1', '#a87a40', '#7a5c40', '#3b2219', '#d0908c', '#7c7a3c', '#c2b78e', '#8fa5b6', '#8d8296', '#efddc2', '#ad8c74', '#4a5539'];
export const W = { cream: 0, bone: 1, tan: 2, gold: 3, navy: 4, pink: 5, cerise: 6, white: 7, silver: 8, olive: 9, moss: 10, pine: 11, lime: 12, char: 13, taupe: 14, sand: 15, umber: 16, straw: 17, blue: 18, deep: 19, pale: 20, amber: 21, brown: 22, dark: 23, blush: 24, leaf: 25, hay: 26, sage: 27, mauve: 28, butter: 29, clay: 30, fir: 31 };
/** vertical: threads run up; flat: threads run around (stones, planks); cord: twisted tube. */
export const vert = (g, c, aux = 0) => g.set(M.A, (c + .5) / 32, aux);
export const horz = (g, c, aux = 0) => g.set(M.C, (c + .5) / 32, aux);
export const cord = (g, c, aux = 0) => g.set(M.B, (c + .5) / 32, aux);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Resample a 3D polyline to an even step. */
export function even(P, st, closed) { const Q = closed ? [...P, P[0]] : P, D = [0]; for (let i = 1; i < Q.length; i++) D.push(D[i - 1] + dist(Q[i], Q[i - 1])); const L = D[D.length - 1], n = Math.max(2, Math.round(L / st)), O = []; let k = 0; for (let i = 0; i < n + (closed ? 0 : 1); i++) { const s = i / n * L; while (k < Q.length - 2 && D[k + 1] < s) k++; const t = (s - D[k]) / (D[k + 1] - D[k] || 1); O.push([0, 1, 2].map(z => mix(Q[k][z], Q[k + 1][z], t))); } return O; }
/** Cord of separate strands, one colour each, wound round each other. cols: slots, o.turn units per turn. */
export function ply(g, P, r, cols, o = {}) {
  const n = P.length, cl = o.closed, m = cols.length, L = P.reduce((a, p, i) => i ? a + dist(p, P[i - 1]) : 0, cl ? dist(P[0], P[n - 1]) : 0), turns = cl ? Math.max(1, Math.round(L / (o.turn ?? r * 6))) : L / (o.turn ?? r * 6);
  const nm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const T = P.map((_, i) => nm([0, 1, 2].map(k => P[cl ? (i + 1) % n : Math.min(i + 1, n - 1)][k] - P[cl ? (i + n - 1) % n : Math.max(i - 1, 0)][k]))), up = o.up || (Math.abs(T[0][1]) > .9 ? [1, 0, 0] : [0, 1, 0]);
  cols.forEach((c, j) => { cord(g, c, o.aux ?? 0); const Q = P.map((p, i) => { const S = nm(cr(T[i], up)), U = cr(S, T[i]), a = (i / (cl ? n : n - 1) * turns + j / m) * TAU, q = r * (m > 2 ? .56 : .48) * (o.end && !cl ? Math.min(1, Math.min(i, n - 1 - i) / 2 + .2) : 1); return [0, 1, 2].map(k => p[k] + (S[k] * Math.cos(a) + U[k] * Math.sin(a) * (o.flat ?? 1)) * q); }); g.tube(Q, r * (m > 2 ? .54 : .6), { raw: true, closed: cl, seg: o.seg ?? 5, seed: j * 3 }); });
}
/** Padded block wrapped in thread: every edge well rounded. */
export const wrap = (g, w, h, d, p, o = {}) => g.with({ p, r: o.rot || [0, 0, 0] }, q => q.box(w, h, d, { r: Math.min(w, h, d) * (o.k ?? .3), jit: o.jit ?? .012, div: o.div || [Math.max(1, Math.round(w / .5)), Math.max(1, Math.round(h / .5)), Math.max(1, Math.round(d / .5))], seed: o.seed ?? p[0] * 3 + p[2] * 5 + p[1], loc: o.loc || [p[0] * 1.3 + p[2] * .7, p[1], 0], warp: o.warp, taper: o.taper }));
/** One long turf stitch lying on the ground: an arched ribbon with a raised spine. */
export function blade(g, p, a, l, w, lift, tint, y1) { g.tint = tint; const s = Math.sin(a), c = Math.cos(a), b = g.count, N = 3; for (let j = 0; j <= N; j++) { const t = j / N, u = (t - .5) * l, k = Math.sin(PI * clamp(t * .92 + .04)), hw = w * .5 * (.35 + .65 * k), y = mix(p[1], y1, t) + lift * k - .012; for (const e of [-1, 0, 1]) { const x = p[0] + s * u + c * hw * e, z = p[2] + c * u - s * hw * e; g.v([x, y + (e ? 0 : w * .32 * k), z], [c * e * .75 - s * (t - .5) * .8, .8, -s * e * .75 - c * (t - .5) * .8], [e, t * l, tint * 40]); } } for (let j = 0; j < N; j++) for (let i = 0; i < 2; i++) { const q = b + j * 3 + i; g.quad(q, q + 3, q + 4, q + 1); } }
/** French knot: a small coil. */
export function knot(g, p, r, c, R) { cord(g, c); const P = [], a0 = R() * TAU; for (let i = 0; i <= 9; i++) { const t = i / 9, a = a0 + t * TAU * 1.35, q = r * (.62 - .34 * t); P.push([p[0] + Math.cos(a) * q, p[1] + r * (.25 + .62 * t), p[2] + Math.sin(a) * q]); } g.tube(P, r * .42, { raw: true, seg: 5 }); }
export const bead = (g, p, r, c) => { cord(g, c); g.with({ p }, q => q.ball(r, { seg: 9 })); };
/** Rosette bush of bullion loops: a ring of dark knots outside, bright loops in the heart. */
export function rosette(g, p, r, R, o = {}) {
  const cols = o.cols || [W.pine, W.moss, W.olive, W.lime]; cord(g, cols[0], .35); g.with({ p }, q => q.ball(r * .74, { s: [1, .8, 1], seg: 8 })); const rows = o.rows ?? [[.10, 3, 3], [.52, 6, 2], [.98, 9, 1], [1.40, 11, 0]], big = o.l ?? .56;
  for (const [e, n0, ci] of rows) { const n = Math.max(3, Math.round(n0 * (o.n ?? 1))); for (let i = 0; i < n; i++) { const a = (i + R() * .4) / n * TAU + e, el = e + R.range(-.1, .1), d = [Math.sin(el) * Math.sin(a), Math.cos(el), Math.sin(el) * Math.cos(a)], l = r * R.range(big * .85, big * 1.15), rr = r * R.range(.80, .96), c = [p[0] + d[0] * rr, p[1] + d[1] * rr * .85, p[2] + d[2] * rr]; cord(g, cols[Math.min(cols.length - 1, Math.max(0, ci + (R() < .25 ? (R() < .5 ? 1 : -1) : 0)))], e * .10); const tx = Math.cos(a), tz = -Math.sin(a), ux = Math.cos(el) * Math.sin(a), uy = -Math.sin(el), uz = Math.cos(el) * Math.cos(a), P = [], w = R.range(-.5, .5); for (let k = 0; k <= 4; k++) { const b = k / 4 * PI * 1.25 - .4 + w, x = Math.cos(b) * l * .5, y = Math.sin(b) * l * .55, h = Math.sin(k / 4 * PI) * l * .34; P.push([c[0] + tx * x + ux * y + d[0] * h, c[1] + uy * y + d[1] * h, c[2] + tz * x + uz * y + d[2] * h]); } g.tube(P, l * .17, { raw: true, seg: 4 }); } }
}
/** Sprig: a stem of small paired leaf stitches. */
export function chain(g, P, r, c, R) { for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], d = dist(a, b) || 1, t = [0, 1, 2].map(k => (b[k] - a[k]) / d), s = [-t[2] || .7, 0, t[0] || .7], sl = Math.hypot(...s) || 1; cord(g, c); for (const e of [-1, 1]) { const l = R.range(.2, .3), u = R.range(.3, .8), Q = []; for (let k = 0; k <= 4; k++) { const q = k / 4; Q.push([0, 1, 2].map(z => a[z] + t[z] * l * u * q + s[z] / sl * e * l * q * (1.2 - .3 * q) + (z === 1 ? Math.sin(q * PI) * .03 : 0))); } g.tube(Q, q => r * (.45 + .75 * Math.sin(PI * clamp(q * .85 + .1))), { raw: true, seg: 5 }); } } }
/** Loose hairs along a surface. pick(R) -> [point, normal]. */
export function fuzz(g, n, c, pick, o = {}) { const R = rng(o.seed ?? 7); g.set(M.FIBER, (c + .5) / 32); for (let i = 0; i < n; i++) { const f = pick(R, i); if (!f) continue; const [p, nn] = f, l = (o.l ?? .16) * R.range(.5, 1.4), a = [R() - .5, R() - .5, R() - .5], d = a[0] * nn[0] + a[1] * nn[1] + a[2] * nn[2], u = a.map((v, k) => v - d * nn[k]), ul = Math.hypot(...u) || 1, T = u.map(v => v / ul), B = [nn[1] * T[2] - nn[2] * T[1], nn[2] * T[0] - nn[0] * T[2], nn[0] * T[1] - nn[1] * T[0]], b = g.count, w = o.w ?? .006, lf = R.range(.2, .8); for (let j = 0; j <= 2; j++) { const v = j / 2, q = p.map((x, k) => x + T[k] * l * v + nn[k] * l * lf * v * (1.2 - .7 * v)); for (const s of [-1, 1]) g.v(q.map((x, k) => x + B[k] * w * (1 - v * .6) * s), nn, [v, i, 0]); } g.quad(b, b + 1, b + 3, b + 2); g.quad(b + 2, b + 3, b + 5, b + 4); } }

export const THREAD = /* glsl */`
const vec3 SKEIN[32]=vec3[32](COLS);
vec3 gT=vec3(1.,0.,0.),gB=vec3(0.,1.,0.);float gSheen=0.,gPx=.013;
struct Th{float h,id,e,row,ply;vec2 g;};
/// rows of laid yarn. p=(along,across) world units, sz=(length,row height). h height 0..1, g outward tilt, id random per stitch, ply 0..1 light on the twisted strands
Th laid(vec2 p,vec2 sz,float jit,float sd,float tw){Th o;p.y+=(nz(vec2(p.x*.8+sd*1.7,p.y*1.4))-.5)*sz.y*1.3;float v=p.y/sz.y,r=floor(v),y=(v-r)*2.-1.;float x=p.x/sz.x+hash11(r*3.+sd)*2.7+.5*mod(r,2.),c=floor(x),f=x-c;
 float j0=jit*(hash12(vec2(c,r+sd))-.5),j1=1.+jit*(hash12(vec2(c+1.,r+sd))-.5);if(f<j0){c-=1.;f+=1.;j1=j0+1.;j0=jit*(hash12(vec2(c,r+sd))-.5);}else if(f>j1){c+=1.;f-=1.;j0=j1-1.;j1=1.+jit*(hash12(vec2(c+1.,r+sd))-.5);}
 float a=(f-j0)*sz.x,b=(j1-f)*sz.x,e=min(a,b);o.e=smoothstep(0.,sz.y*.55,e);float y2=y*y,va=smoothstep(-.25*gPx,max(sz.y*.17,gPx*1.5),(1.-abs(y))*.5*sz.y);o.h=va*(1.-.30*y2)*mix(.6,1.,o.e);o.id=hash12(vec2(c+17.,r*1.+sd+5.));o.row=r;
 float ph=p.x/(sz.y*tw)+y*.30+o.id*3.,s=sin(ph*6.2832),q=1.-.7*y2;o.ply=.5+.5*cos(ph*6.2832)*q;o.g=vec2((a<b?-1.:1.)*(1.-o.e)*.9+s*.42*q,(y*y2*.8+y*.35)*(.45+.55*va)+s*.20*q);return o;}
/// fine filaments inside a thread: -1..1
float fila(vec2 p,float k){return texture(tGrain,vec2(p.x*.16,p.y+p.x*.16)*k).a*1.3+texture(tGrain,vec2(p.x*.11+.4,p.y+p.x*.10)*k*.45).a*.9-1.1;}
/// plain weave linen. h height, x also darkness of the holes in g.x
vec3 linen(vec2 p,float w){vec2 a=p/w,i=floor(a),f=(a-i)*2.-1.;float par=mod(i.x+i.y,2.);float n1=hash11(i.y+3.),n2=hash11(i.x*1.+91.);
 f*=1.13;float hx=sqrt(max(1.-f.y*f.y,0.))*(par>.5?1.:min(.45+.45*f.x*f.x,1.)),hy=sqrt(max(1.-f.x*f.x,0.))*(par>.5?min(.45+.45*f.y*f.y,1.):1.);float h=max(hx,hy);return vec3(h,(hx>hy?n1:n2),smoothstep(.62,.30,h));}
/// one lens of several strands. x along -1..1, l across; hl half length, w fullness. returns height; g tilt, sh strand light, si strand id
struct Bn{float h,id,sh,si,row;vec2 g,at;};
void lens(float fx,float ly,float id,float w,float row,float rh,vec2 at,inout Bn b){float ax=abs(fx);if(ax>=1.)return;float th=pow(1.-pow(ax,2.6),.62)*w,l=(ly+((id-.5)*.40-.30)*fx)/th;if(abs(l)>=1.)return;float h=sqrt(1.-l*l)*th*(.84+.32*fract(id*5.7));if(h<=b.h)return;
 float ns=4.+floor(fract(id*9.1)*3.),sl=l*ns*.5+fx*(.9+1.1*fract(id*3.3)),sf=fract(sl)*2.-1.;if(ax>.80+.24*fract(id*17.+floor(sl)*.618))return;b.h=h;b.id=id;float wp=rh*w/(ns*gPx),as=abs(sf);b.sh=mix(.80,1.-smoothstep(1.-max(.42,3./wp),1.1,as)*.95,smoothstep(1.6,3.6,wp));b.si=fract(id*7.+floor(sl)*.381);b.g=vec2(fx*ax*ax*.8,l*.8+sf*.55);b.row=row;b.at=at;}
/// closed field of such stitches in rows: p in units of (stitch length, row height)
Bn bundles(vec2 p,float rh,float sd){Bn b;b.h=0.;b.id=0.;b.sh=1.;b.si=0.;b.g=vec2(0);b.row=0.;b.at=vec2(0);float r0=floor(p.y),fy=p.y-r0;
 for(int k=0;k<2;k++){float r=r0+(k==0?0.:fy>.5?1.:-1.),x=p.x+hash11(r*1.7+sd)*5.,c0=floor(x),f=x-c0;for(int j=0;j<2;j++){float c=c0+(j==0?0.:f>.5?1.:-1.),id=hash12(vec2(c+sd,r)),cx=c+.5+(id-.5)*.3;lens((x-cx)/.62,(p.y-r-.5-(fract(id*13.7)-.5)*.34)*2.,id,1.12+.36*fract(id*23.1),r,rh,vec2(cx,r),b);}}return b;}
`.replace('COLS', COL.map(h => { const n = parseInt(h.slice(1), 16), q = x => { x /= 255; return (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4).toFixed(4); }; return `vec3(${q(n >> 16)},${q(n >> 8 & 255)},${q(n & 255)})`; }).join());
