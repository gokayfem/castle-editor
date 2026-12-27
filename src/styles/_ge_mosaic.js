// Roman mosaic: tesserae rings and hipped pantile roofs as geometry, dressed stone blocks, and the tesserae shader for sky and sea.
import * as K from '../kit/lib.js';
const { M, TAU, PI, clamp, mix, rng } = K, Q = PI / 2;
/** Glass and stone colours by slot; tint carries (slot + .5) / 16. */
export const PAL = ['#e9dccd', '#86a497', '#b4c7bb', '#557b79', '#476e5f', '#345459', '#28344c', '#1c2339', '#52708c', '#676b75', '#8a9ba8', '#cb9636', '#3a4962', '#33524b', '#cbb59b', '#6f8f88'];
export const T = { white: 0, mint: 1, pale: 2, teal: 3, green: 4, deep: 5, navy: 6, ink: 7, blue: 8, slate: 9, air: 10, gold: 11, dusk: 12, pine: 13, sand: 14, sage: 15 };
/** One tessera: four corners (counter-clockwise from above), height and a random tilt. */
export function tessera(g, P, h, R) {
  const c = [0, 1].map(k => (P[0][k] + P[1][k] + P[2][k] + P[3][k]) / 4), y = P[0][2], tx = R.range(-.05, .05), tz = R.range(-.05, .05), top = [], n = [-tx, 1, -tz], b = g.count, id = R();
  for (const p of P) { const x = mix(c[0], p[0], .86), z = mix(c[1], p[1], .86); top.push([x, y + h + (x - c[0]) * tx + (z - c[1]) * tz, z]); }
  for (let i = 0; i < 4; i++) g.v(top[i], n, [top[i][0], top[i][2], id]); g.quad(b + 3, b + 2, b + 1, b);
  for (let i = 0; i < 4; i++) { const e = (i + 1) % 4, a = P[i], d = P[e], nx = d[1] - a[1], nz = a[0] - d[0], l = Math.hypot(nx, nz) || 1, sg = (nx * (a[0] - c[0]) + nz * (a[1] - c[1])) < 0 ? -1 : 1, nn = [sg * nx / l * .8, .6, sg * nz / l * .8], k = g.count; g.v([a[0], y, a[1]], nn, [a[0], a[1], id]); g.v([d[0], y, d[1]], nn, [d[0], d[1], id]); g.v(top[e], nn, [top[e][0], top[e][2], id]); g.v(top[i], nn, [top[i][0], top[i][2], id]); g.quad(k + 3, k + 2, k + 1, k); }
}
/** Rows of tesserae that follow a shore loop. rows: [offset, [slots]] */
export function tileRows(g, land, rows, y, o = {}) {
  const R = rng(o.seed ?? 3), w = o.w ?? .33;
  rows.forEach(([off, cols, gap = 0], j) => { for (const lp of land.rim(off, .1)) { const n = lp.length, m = Math.max(6, Math.round(lp.len / (o.len ?? .40))); let s = 0; for (let i = 0; i < m; i++) { const l = lp.len / m * R.range(.8, 1.2), e = i === m - 1 ? lp.len : Math.min(lp.len, s + l), at = (q, d) => { const f = q / lp.len * n, a = lp[Math.floor(f) % n], b = lp[(Math.floor(f) + 1) % n], t = f - Math.floor(f); return [mix(a.x, b.x, t) + mix(a.nx, b.nx, t) * d, mix(a.z, b.z, t) + mix(a.nz, b.nz, t) * d, y]; }, g0 = .018; if (e - s > .08 && R() >= gap) { g.set(M.A, (cols[Math.floor(R() * cols.length)] + .5) / 16, R()); const d0 = -w / 2 + R.range(-.015, .015), d1 = w / 2 + R.range(-.015, .015); tessera(g, [at(s + g0, d0), at(e - g0, d0), at(e - g0, d1), at(s + g0, d1)], R.range(.012, .030), R); } s = e; if (s >= lp.len - .01) break; } } });
}
/** Half-round cover tile from p (lower end) to q, width w. up: outward normal of the slope. */
function barrel(g, p, q, w, up, o = {}) {
  const d = [0, 1, 2].map(k => q[k] - p[k]), l = Math.hypot(...d) || 1, t = d.map(v => v / l), s = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]], n = o.n ?? 6, b = g.count, r0 = w / 2, r1 = w / 2 * (o.tp ?? .84), lift = o.lift ?? .035, hh = o.h ?? .75;
  for (let j = 0; j < 3; j++) { const e = j ? j - 1 : 0, rr = (j ? mix(r0, r1, e) : r0 * .82), lf = lift * (1 - e); for (let i = 0; i <= n; i++) { const a = PI * i / n, x = -Math.cos(a) * rr, y = Math.sin(a) * rr * hh + lf - (j ? 0 : .012), c = [0, 1, 2].map(k => p[k] + d[k] * e + s[k] * x + up[k] * y - (j ? 0 : t[k] * -.004)); const nx = -Math.cos(a), ny = Math.sin(a); g.v(c, j ? [0, 1, 2].map(k => s[k] * nx + up[k] * ny) : [0, 1, 2].map(k => -t[k]), [i / n * 2 - 1, e, j ? 0 : 1]); } }
  const m = n + 1; for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const a = b + j * m + i; g.quad(a, a + 1, a + m + 1, a + m); }
}
/** Triangular or trapezoid tiled slope. A,B: eave corners (left, right seen from outside), C,D: upper corners (right, left). */
export function tiled(g, A, B, C, D, o = {}) {
  const R = rng(o.seed ?? 4), sub = (a, b) => a.map((v, k) => v - b[k]), len = a => Math.hypot(...a), nm = a => { const l = len(a) || 1; return a.map(v => v / l); }, X = nm(sub(B, A)), mid = [0, 1, 2].map(k => (C[k] + D[k]) / 2 - (A[k] + B[k]) / 2), dt = mid[0] * X[0] + mid[1] * X[1] + mid[2] * X[2], Ys = mid.map((v, k) => v - X[k] * dt), H = len(Ys), Y = nm(Ys), N = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]].map((v, _, a) => a[1] * (X[2] * Y[0] - X[0] * Y[2]) >= 0 ? v : v), up = N[1] < 0 ? N.map(v => -v) : N;
  const W = len(sub(B, A)), xl = sub(D, A), xr = sub(C, A), dl = xl[0] * X[0] + xl[1] * X[1] + xl[2] * X[2], dr = xr[0] * X[0] + xr[1] * X[1] + xr[2] * X[2], at = (x, y, z = 0) => [0, 1, 2].map(k => A[k] + X[k] * x + Y[k] * y + up[k] * z);
  g.set(M.ROOF, .2, .75); const b = g.count; for (const [x, y] of [[0, 0], [W, 0], [dr, H], [dl, H]]) g.v(at(x, y, .0), up, [x, y, 2]); g.quad(b, b + 1, b + 2, b + 3);
  const w = o.w ?? .25, n = Math.max(2, Math.round(W / w)), tl = o.tl ?? .33, top = x => { let h = H; if (x < dl) h = Math.min(h, H * x / (dl || 1)); if (x > dr) h = Math.min(h, H * (W - x) / ((W - dr) || 1)); return h; };
  for (let i = 0; i < n; i++) { const x = (i + .5) * W / n, h = top(x); let y = -.06; while (y < h - .04) { const e = Math.min(y + tl, h + .02); g.set(M.ROOF, R(), 0); barrel(g, at(x + R.range(-.012, .012), y, 0), at(x, e + .05, 0), W / n * .92, up, { lift: .030 + R() * .012, h: .5 }); y = e; } }
  return up;
}
/** Any flat polygon laid with pantiles. pts counter-clockwise from outside, X: direction along the eave, eave: rows start here. */
export function tiledPoly(g, pts, X, o = {}) {
  const R = rng(o.seed ?? 4), sub = (a, b) => a.map((v, k) => v - b[k]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], nm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let N = nm(cr(sub(pts[1], pts[0]), sub(pts[2], pts[0]))); if (N[1] < 0) N = N.map(v => -v); X = nm(X.map((v, k) => v - N[k] * dot(N, X))); let Y = cr(N, X); if (Y[1] < 0) Y = Y.map(v => -v); const O = pts[0], P = pts.map(q => [dot(sub(q, O), X), dot(sub(q, O), Y)]), at = (x, y, z = 0) => [0, 1, 2].map(k => O[k] + X[k] * x + Y[k] * y + N[k] * z);
  g.set(M.ROOF, .2, .75); const b = g.count; P.forEach(([x, y]) => g.v(at(x, y), N, [x, y, 2])); const c = cr(sub(pts[1], pts[0]), sub(pts[2], pts[0])), fl = dot(c, N) < 0; for (let i = 1; i < P.length - 1; i++) fl ? g.quad(b, b + i + 1, b + i, b + i) : g.quad(b, b + i, b + i + 1, b + i + 1);
  const xs = P.map(q => q[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), w = o.w ?? .25, n = Math.max(1, Math.round((x1 - x0) / w)), W = (x1 - x0) / n, tl = o.tl ?? .33;
  for (let i = 0; i < n; i++) { const x = x0 + (i + .5) * W, ys = []; P.forEach((p, k) => { const q = P[(k + 1) % P.length]; if ((p[0] - x) * (q[0] - x) < 0) ys.push(mix(p[1], q[1], (x - p[0]) / (q[0] - p[0]))); }); if (ys.length < 2) continue; const a = Math.min(...ys), e = Math.max(...ys); let y = o.eave ? a - .05 : Math.floor(a / tl) * tl - .05; for (; y < e - .05; y += tl) { const s = Math.max(y, a - .05), t = Math.min(y + tl, e); if (t - s < .05) continue; g.set(M.ROOF, R(), 0); barrel(g, at(x + R.range(-.01, .01), s, 0), at(x, t + .05, 0), W * .92, N, { lift: .030 + R() * .012, h: o.h ?? .5 }); } }
}
/** Row of half-round caps from p to q. */
export function caps(g, p, q, w, o = {}) { const R = rng(o.seed ?? 9), L = Math.hypot(...p.map((v, k) => q[k] - v)), n = Math.max(1, Math.round(L / (o.tl ?? .36))), d = p.map((v, k) => (q[k] - v) / L), h = [d[2], 0, -d[0]], hl = Math.hypot(...h) || 1, s = h.map(v => v / hl), up = [s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]].map((v, _, a) => a[1] < 0 ? -v : v); for (let i = 0; i < n; i++) { const a = i / n, b = Math.min(1, (i + 1.16) / n), at = t => p.map((v, k) => mix(v, q[k], t) + up[k] * (o.up ?? .03)); g.set(M.ROOF, .35 + R() * .5, .02); barrel(g, at(a), at(b), w, up, { lift: .035, h: .66, tp: .90 }); } }
/** Hipped pantile roof over a rectangle, hx/hz half sizes at the eave. rx: half length of the ridge (0 = pyramid). */
export function hip(g, hx, hz, y, h, o = {}) {
  const rx = o.rx ?? 0, c = [[-hx, y, hz], [hx, y, hz], [hx, y, -hz], [-hx, y, -hz]], a = [-rx, y + h, 0], b = [rx, y + h, 0], sd = o.seed ?? 1;
  tiled(g, c[0], c[1], b, a, { ...o, seed: sd }); tiled(g, c[1], c[2], b, b, { ...o, seed: sd + 1 }); tiled(g, c[2], c[3], a, b, { ...o, seed: sd + 2 }); tiled(g, c[3], c[0], a, a, { ...o, seed: sd + 3 });
  const cw = o.cap ?? .24; for (const [p, q] of [[c[0], a], [c[1], b], [c[2], b], [c[3], a]]) caps(g, p, q, cw, { seed: sd + p[0] }); if (rx > .05) caps(g, a, b, cw, { seed: sd + 5 }); else { g.set(M.ROOF, .5); g.with({ p: [0, y + h + .04, 0] }, q => q.ball(cw * .55, { s: [1, .7, 1], seg: 8 })); }
}
/** Straight course of dressed blocks along X, centred. */
export function course(g, L, h, d, p, o = {}) { const R = rng(o.seed ?? 5), n = Math.max(1, Math.round(L / (o.len ?? .62))), W = Array.from({ length: n }, () => R.range(.75, 1.25)), S = W.reduce((a, b) => a + b, 0); let x = -L / 2; for (let i = 0; i < n; i++) { const w = W[i] / S * L; g.set(o.mat ?? M.TRIM, R(), 0); g.with({ p: [p[0] + x + w / 2, p[1], p[2]] }, q => q.box(w - .012, h, d, { r: o.r ?? .03, jit: o.jit ?? .01, seed: i * 3.1 + (o.seed ?? 0), loc: [x, p[1], 0] })); x += w; } }

const lin = h => { const n = parseInt(h.slice(1), 16), q = x => { x /= 255; return (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4).toFixed(4); }; return `vec3(${q(n >> 16)},${q(n >> 8 & 255)},${q(n & 255)})`; };
// height of the white tile line over the horizon, one knot every 3 units, closed after 48
const KN = [1.42, 1.32, .52, -.30, .42, -.42, -.30, -.05, -.45, .25, .95, .30, -.30, .55, .15, .85];
export const TESS = /* glsl */`
vec3 gB;
const vec3 GL[16]=vec3[16](${PAL.map(lin).join()});
const float KN[16]=float[16](${KN.map(v => v.toFixed(3)).join()});
#define TH .355
float n3(vec3 p){float z=floor(p.z),f=p.z-z;f=f*f*(3.-2.*f);return mix(nz(p.xy+z*vec2(3.71,1.83)),nz(p.xy+(z+1.)*vec2(3.71,1.83)),f);}
/// coursed blocks with crisp corners: x distance to the joint, y id, zw local
vec4 blk(vec2 p,vec2 s,float irr,float k){float r=floor(p.y/s.y),w=s.x*(1.+irr*(hash11(r*3.+5.)-.5)),x=p.x/w+hash11(r+71.)*.7+.5*mod(r,2.),c=floor(x),a=irr*.45,j0=a*(hash12(vec2(c,r))-.5),j1=1.+a*(hash12(vec2(c+1.,r))-.5),f=x-c;
 if(f<j0){c-=1.;f+=1.;j1=j0+1.;j0=a*(hash12(vec2(c,r))-.5);}else if(f>j1){c+=1.;f-=1.;j0=j1-1.;j1=1.+a*(hash12(vec2(c+1.,r))-.5);}
 float y=fract(p.y/s.y),dx=min(f-j0,j1-f)*w,dy=min(y,1.-y)*s.y;return vec4(min(k-length(max(vec2(k-dx,k-dy),0.)),min(dx,dy)),hash12(vec2(c+11.,r+3.)),vec2((f-j0)/(j1-j0),y)*2.-1.);}
struct Ts{float e,id;vec2 f,b;float row;};
/// tesserae in rows. p=(along,across) world units. e: distance inside the tile, f local -1..1, b bevel direction
Ts tsr(vec2 p,vec2 sz,float sd){Ts t;float r=floor(p.y/sz.y),h=hash11(r*3.1+sd),lw=sz.x*(.86+.3*hash11(r*1.7+sd+9.)),x=p.x/lw+h*9.,c=floor(x),f=x-c,j0=.36*(hash12(vec2(c,r+sd))-.5),j1=1.+.36*(hash12(vec2(c+1.,r+sd))-.5);
 if(f<j0){c-=1.;f+=1.;j1=j0+1.;j0=.36*(hash12(vec2(c,r+sd))-.5);}else if(f>j1){c+=1.;f-=1.;j0=j1-1.;j1=1.+.36*(hash12(vec2(c+1.,r+sd))-.5);}
 t.id=hash12(vec2(c+37.,r+sd*3.));float fy=fract(p.y/sz.y),sk=(hash12(vec2(c+3.,r+sd))-.5)*.24*(fy-.5);float dx=min(f-j0+sk,j1-f-sk)*lw,dy=min(fy,1.-fy)*sz.y,k=.06;t.f=vec2((f-j0)/(j1-j0),fy)*2.-1.;
 t.b=dx<dy?vec2(sign(t.f.x),0.):vec2(0.,sign(t.f.y));t.e=min(k-length(max(vec2(k-dx,k-dy),0.)),min(dx,dy))-.012-.034*(nz(p*3.6+t.id*50.)-.32);t.row=r;return t;}
/// colour and tilt of a tile. ax: direction of the row on screen. returns colour; n in screen axes
vec3 tile(vec3 c,Ts t,vec2 p,vec2 ax,float px,out vec3 n,out float inT){float w=max(px*.8,.004);inT=smoothstep(-w,w,t.e);vec2 h=hash22(vec2(t.id*977.,t.id*3571.))-.5;float bv=smoothstep(.030,.004,t.e);
 vec2 u=p+t.id*37.;float m=nz(u*vec2(2.1,2.9)),v=nz2(u*vec2(5.,3.4)),gr=grain(p*8.),l=dot(c,vec3(.3,.5,.2));
 vec2 g=h*.30+t.b*bv*.55+(nz22(u*2.6)-.5)*.26;n=normalize(vec3(ax*g.x+vec2(-ax.y,ax.x)*g.y,1.));
 bool au=c.r>c.b*3.;if(au){float f=nz2(u*9.)+.6*grain(p*16.);c*=.30+.95*f;c+=vec3(.55,.38,.10)*smoothstep(.80,1.2,f);}c*=.62+.72*m;c=mix(c,vec3(l)*vec3(.95,1.,1.04),.10+.22*v);c+=vec3(.20,.21,.20)*smoothstep(.55,.95,v)*(.35+l)*.55;float vn=abs(nz2(u*4.3+gr*.35)-.5);c*=mix(mix(.80,.97,smoothstep(.4,.7,l)),1.,smoothstep(.0,.06,vn));c+=(vec3(.10)+c)*smoothstep(.60,.80,nz2(p*vec2(15.,17.)))*smoothstep(.40,.7,nz(p*1.7+3.))*.55;c*=mix(.66+.68*gr,1.,smoothstep(.4,.8,l)*.7);return c*mix(1.,.90,bv);}
vec3 groutC(vec2 p){float n=nz(p*4.),g=grain(p*11.);return mix(${lin('#75695a')},${lin('#ad9d86')},n*.6+g*.5-.05);}
/// height of the white line, m.x in screen units from the middle of the default view
float crv(float x){float u=mod(x+12.,48.)/3.;int i=int(u);float f=u-float(i),a=KN[(i+15)&15],b=KN[i],c=KN[(i+1)&15],d=KN[(i+2)&15];return b+.5*f*(c-a+f*(2.*a-5.*b+4.*c-d+f*(3.*(b-c)+d-a)))+.035*sin(x*.9+uTime*.35);}
`;
