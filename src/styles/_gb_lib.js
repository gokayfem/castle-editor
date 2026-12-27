// Shared by the desert and jungle styles (24, 30, 39): the cloud bank all three references share, brush relief, river banks, dry-country plants.
import * as K from '../kit/lib.js';
const { M, TAU, PI, clamp, mix, rng, smooth } = K;

// ---- clouds ------------------------------------------------------------------------------------------------------
// Laid out in reference space: 14 x 14 to the picture, y down. Each cloud is a list of lobes [x, y, rx, ry].
const BANK = [
  [[2.62, .62, .42, .42], [3.4, .6, .72, .6], [4.5, .62, .95, .62], [5.6, .4, 1.05, .6], [6.9, .3, 1.1, .5], [7.8, .1, .62, .36], [4.6, -.35, 2.2, .7], [4.05, 1.15, .42, .42], [4.0, 1.62, .24, .2]],
  [[-.5, 1.75, .9, .6], [.6, 1.62, .9, .56], [1.5, 1.36, .85, .42], [1.95, 1.8, .52, .5], [1.1, 2.3, 1.2, .62], [2.15, 2.36, .42, .36], [.3, 2.72, .8, .34], [1.7, 1.02, .24, .3]],
  [[2.3, 2.7, .42, .34], [3.1, 2.62, .72, .3], [3.85, 2.78, .5, .3], [2.9, 3.05, 1.5, .24], [4.35, 1.95, .44, .45], [4.92, 1.78, .42, .42], [5.62, 1.75, .5, .42], [6.28, 1.82, .44, .46], [6.62, 2.16, .16, .38], [5.6, 2.42, 1.05, .5], [4.75, 2.5, .55, .42], [5.2, 2.88, 1.4, .28]],
  [[7.42, 2.34, .17, .26], [7.3, 2.72, .5, .32], [7.95, 2.68, .52, .26], [8.5, 2.62, .44, .22], [7.6, 3.05, .92, .2], [6.85, 2.98, .26, .2]],
  [[11.48, 1.35, .22, .32], [11.6, 1.75, .3, .34], [12.0, 1.92, .55, .42], [12.75, 1.78, .62, .36], [13.55, 1.68, .66, .42], [11.8, 2.5, .68, .36], [13.0, 2.52, 1.05, .5], [14.1, 2.35, .7, .62]],
  [[10.42, 1.9, .16, .13], [10.85, 2.1, .3, .15], [11.0, 1.95, .2, .11]],
  [[11.75, 3.7, .5, .26], [12.4, 3.62, .62, .24], [12.95, 3.74, .5, .24], [12.3, 4.02, 1.05, .14]],
  [[1.0, 3.78, .46, .22], [.72, 3.92, .3, .2], [1.6, 3.94, .62, .15], [2.25, 3.96, .5, .12]],
  [[10.35, 3.06, .38, .2], [10.85, 3.0, .36, .15], [10.0, 3.14, .24, .13]],
];
const f3 = x => (+x).toFixed(3), v4 = a => `vec4(${a.map(f3).join(',')})`;
/** extra: more clouds in the same space. */
export const cloudBank = (extra = []) => {
  const B = [...BANK, ...extra], L = B.flat(), rg = []; let i = 0; for (const c of B) { rg.push([i, i + c.length]); i += c.length; }
  const bb = B.map(c => [Math.min(...c.map(l => l[0] - l[2])) - .3, Math.min(...c.map(l => l[1] - l[3])) - .3, Math.max(...c.map(l => l[0] + l[2])) + .3, Math.max(...c.map(l => l[1] + l[3])) + .3]);
  return /* glsl */`
const vec4 CB_L[${L.length}]=vec4[${L.length}](${L.map(v4).join(',')});const vec4 CB_B[${B.length}]=vec4[${B.length}](${bb.map(v4).join(',')});const ivec2 CB_R[${B.length}]=ivec2[${B.length}](${rg.map(r => `ivec2(${r})`).join(',')});
vec2 cbN;float cbU;// lobe normal (y down) and height within the cloud (0 base, 1 top) of the last bank() call
/// signed depth inside the cloud bank (picture units, positive inside). P: picture space, 14 units wide, y down; three pictures to a full turn.
float bank(vec2 P){float c=floor((P.x+1.85)/17.6863),row=0.;P.x-=c*17.6863;c=c-3.*floor(c/3.);if(P.y<-1.15){P.y+=6.3;row=1.;c+=4.;}if(row>0.||c==1.)P.x=13.5-P.x;
 float f=-9.;cbN=vec2(0.,-1.);cbU=0.;for(int k=0;k<${B.length};k++){vec4 b=CB_B[k];vec2 q=P;if(c>0.){vec2 h=hash22(vec2(c*7.+3.,float(k)));q-=(h-.5)*vec2(1.5,.55);}if(q.x<b.x||q.x>b.z||q.y<b.y||q.y>b.w)continue;
  float S=0.;vec2 n=vec2(0);for(int i=CB_R[k].x;i<CB_R[k].y;i++){vec4 l=CB_L[i];vec2 d=(q-l.xy)/l.zw;float r=length(d),e=(1.-r)*min(l.z,l.w)*1.15;float w=exp(e*11.);S+=w;n+=d*w;}
  float g=log(S+1e-6)/11.;if(g>f){f=g;cbN=n/S;cbU=sat((b.w-.3-q.y)/(b.w-b.y-.6));}}
 return f;}
/// picture space of a sky point. hy: the horizon's height in the picture
vec2 toPic(vec2 q,float hy){return vec2(7.+(q.x-12.)*.553,hy-q.y*.553);}
`; };
/** Things every painted backdrop here needs. */
export const PANO = /* glsl */`
/// sine of the camera's elevation: how much a far plane is foreshortened
float elev(){return clamp((uCam.y-2.)/uFocus,.05,1.);}
float hump(float x,float a,float b,float s){return smoothstep(a-s,a+s,x)*smoothstep(b+s,b-s,x);}
/// nearest whole turn: x relative to c, on a 96 unit circle
float rel(float x,float c){float d=x-c;return d-96.*floor(d/96.+.5);}
`;
/** Paint laid in separate strokes: colour is looked up once per stroke, at its middle. */
export const DABS = /* glsl */`
/// cells of a jittered grid. xy middle of the nearest one, z its random number, w distance to its edge. per: columns to a full turn
vec4 dabs(vec2 x,float per){vec2 n=floor(x),f=x-n,c=vec2(0),v=c;float a=8.,b=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),k=n+g,w=vec2(k.x-per*floor(k.x/per),k.y),o=hash22(w+7.)*.9+.05,r=g+o-f;float d=dot(r,r);if(d<a){b=a;a=d;c=k+o;v=w;}else b=min(b,d);}return vec4(c,hash12(v+3.),sqrt(b)-sqrt(a));}
`;
/** Finish helpers: brush ridges that catch the light. */
export const IMPASTO = /* glsl */`
/// relief of combed paint, about -1..1, lit from the upper left
float ridges(vec2 uv,float len,float sc,float off){vec2 t=vec2(off,-off)*uS/uRes;return bristle(uv,len,sc)-bristle(uv+t,len,sc);}
/// canvas weave
float weave(vec2 px){vec2 q=px*1.15;float a=sin(q.x*2.2)*.5+.5,b=sin(q.y*2.2)*.5+.5;float k=step(.5,fract((floor(q.x*.35)+floor(q.y*.35))*.5));return mix(a,b,k)-.5;}
`;

// ---- plants ------------------------------------------------------------------------------------------------------
const spear = v => (v < .25 ? .72 + v * 1.12 : 1 - ((v - .25) / .75) ** 1.7) * 1;
/** Agave: a rosette of stiff pointed leaves. */
export function agave(g, p, r = .45, R = rng(1), o = {}) {
  const n = o.n ?? 19; for (let i = 0; i < n; i++) { const t = i / n, a = i * 2.39996 + R.range(-.15, .15), l = r * mix(1.05, .85, t) * R.range(.88, 1.12); g.set(o.mat ?? M.LEAF, R() + (o.far ? 2 : 0), clamp(.35 - t * .5), 0); g.with({ p: [p[0], p[1] - .02, p[2]], r: [mix(1.18, .12, t ** .8) + R.range(-.08, .08), a, 0] }, q => q.leaf(l * .24, l, { bend: -.3 * (1 - t) + .05, cup: .55, nv: 3, nu: 2, shape: spear, id: o.id ?? 8 })); }
}
/** Dry-country bush: fans of stiff twigs with small leaves, shaded as one mass. */
export function sage(g, p, r = .4, R = rng(2), o = {}) {
  const n = o.n ?? Math.round(46 * (r / .4) ** 1.2), id = o.id ?? 9; g.soft = [...g.world([p[0], p[1] - r * .1, p[2]]), o.soft ?? .68]; const far = o.far ? 2 : 0; g.set(M.LEAF, .1 + far, .75, 0); g.with({ p: [p[0], p[1] + r * .34, p[2]] }, q => q.ball(r * (o.core ?? .34), { s: [1, .72, 1], noise: .25, freq: 2.2, seed: R() * 9, seg: 8 }));
  for (let i = 0; i < n; i++) { const t = Math.sqrt((i + .5) / n), a = i * 2.39996 + R.range(-.3, .3), tilt = t * 1.32 + R.range(-.1, .1), l = r * R.range(.75, 1.15) * mix(1.1, .92, t), b = r * .3 * t; g.set(M.LEAF, R() + far, clamp(.3 * t), 0); g.with({ p: [p[0] + Math.sin(a) * b, p[1] + r * .08, p[2] + Math.cos(a) * b], r: [tilt, a, 0] }, q => { q.leaf(l * (o.w ?? .13), l, { bend: -.25, cup: .15, nv: 3, nu: 1, shape: v => .35 + 1.1 * v * (1.12 - v) * 1.7 * (v > .93 ? .5 : 1), id, sway: .02 }); if (o.fork !== false) for (const s of [-1, 1]) q.with({ p: [0, l * .5, 0], r: [0, 0, s * R.range(.35, .6)] }, z => z.leaf(l * (o.w ?? .13) * .9, l * .5, { bend: -.2, cup: .15, nv: 2, nu: 1, shape: v => .5 + 1.4 * v * (1.05 - v), id, sway: .02 })); }); }
  g.soft = null;
}

// ---- rock --------------------------------------------------------------------------------------------------------
/** Angular slab: a flat block with n broken sides. R: radius or a function of the angle, h: thickness, centred. */
export function slab(g, R, h, seed = 1, o = {}) {
  const Q = rng(seed * 31 + 7), n = o.n ?? 9, P = []; for (let i = 0; i < n; i++) { const a = (i + Q.range(-.32, .32)) / n * TAU, t = Q.range(-.22, .30) + (o.lean ?? 0), l = Math.hypot(1, t); P.push([Math.sin(a) / l, t / l, Math.cos(a) / l, (typeof R === 'function' ? R(a) : R) * Q.range(.86, 1.04) / l]); }
  const tilt = o.tilt ?? .05; for (const s of [-1, 1]) { const x = Q.range(-tilt, tilt), z = Q.range(-tilt, tilt), l = Math.hypot(x, 1, z); P.push([x / l, s / l, z / l, h / 2 / l]); }
  g.gem(P, { bevel: o.bevel ?? .03, jit: o.jit ?? .015, seed: seed % 40, round: o.round ?? .3, size: 40 });
}

// ---- timber ------------------------------------------------------------------------------------------------------
/** Rough beam between two points, slightly bent. */
export function beam(g, a, b, w, d = w, o = {}) {
  const v = [0, 1, 2].map(k => b[k] - a[k]), L = Math.hypot(...v), ry = Math.atan2(v[0], v[2]), rx = -Math.asin(clamp(v[1] / L, -1, 1));
  g.with({ p: [0, 1, 2].map(k => (a[k] + b[k]) / 2), r: [rx, ry, 0] }, q => q.box(w, d, L, { r: o.r ?? Math.min(w, d) * .16, div: [0, 0, o.div ?? Math.max(1, Math.round(L / .5))], jit: o.jit ?? Math.min(w, d) * .1, jf: 1.8, seed: o.seed, loc: [o.loc ?? 0, 0, 0] }));
}
/** Leaning ladder: from foot to head point. */
export function ladder(g, a, b, w = .3, o = {}) {
  const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...v), h = Math.hypot(v[0], v[2]) || 1, s = o.side || [v[2] / h, 0, -v[0] / h], n = Math.max(3, Math.round(L / .2));
  for (const k of [-1, 1]) { g.set(M.WOOD, .4 + k * .15); g.tube([[a[0] + s[0] * w / 2 * k, a[1], a[2] + s[2] * w / 2 * k], [b[0] + s[0] * w / 2 * k, b[1], b[2] + s[2] * w / 2 * k]], .026, { seg: 5, sub: 1 }); }
  for (let i = 1; i < n; i++) { const t = i / n, p = [0, 1, 2].map(k => a[k] + v[k] * t), e = w / 2 + .03; g.set(M.WOOD, K.hash(i, 4)); g.tube([[p[0] - s[0] * e, p[1], p[2] - s[2] * e], [p[0] + s[0] * e, p[1], p[2] + s[2] * e]], .018, { seg: 4, sub: 1 }); }
}

// ---- land around a river ------------------------------------------------------------------------------------------
/** Grid of ground wherever B(x,z) > -edge. H gives heights, B the distance inland from the bank. */
export function ground(g, H, B, c, R, step, o = {}) {
  const n = Math.ceil(2 * R / step), id = new Int32Array((n + 1) * (n + 1)).fill(-1), X = i => Math.round(c[0] / step) * step - R + i * step, Z = j => Math.round(c[1] / step) * step - R + j * step, F = new Float32Array((n + 1) * (n + 1)), e = .12;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) F[j * (n + 1) + i] = B(X(i), Z(j)); const at = (i, j) => { const k = j * (n + 1) + i; if (id[k] < 0) { const x = X(i), z = Z(j), h = H(x, z, F[k]), a = H(x + e, z), b = H(x, z + e), nx = (h - a) / e, nz = (h - b) / e, l = Math.hypot(nx, 1, nz); id[k] = g.v([x, h, z], [nx / l, 1 / l, nz / l], [x, F[k], o.tag ? o.tag(x, z) : z], 0, 0); } return id[k]; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = X(i) - c[0], z = Z(j) - c[1]; if (x * x + z * z > R * R) continue; const m = n + 1, a = F[j * m + i], b = F[j * m + i + 1], d = F[(j + 1) * m + i], f = F[(j + 1) * m + i + 1]; if (Math.max(a, b, d, f) < -(o.edge ?? .5)) continue; g.quad(at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)); }
}
