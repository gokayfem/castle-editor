// Helpers for the drawn-and-gilded styles (1, 11, 13, 17): composition space, washes, ink, gold leaf, applied ornament.
import * as K from '../kit/lib.js';
const { M, TAU, PI, clamp, mix, rng } = K;

export const ALIB = /* glsl */`
/// water point -> position in the reference frame (0..1, y down) at the home view, so a painting's composition is world anchored
vec2 refq(vec2 a){return vec2(.4804+a.x*.03953,.6332+a.y*.02295);}
vec2 refp(vec2 xz){return refq(vec2(xz.x+xz.y,xz.y-xz.x)*.7071);}
/// watercolour glaze: pigment multiplies the sheet, pools at the drying edge (after glsl-studies print/07)
vec3 glaze(vec3 c,vec3 pig,float v,float th,float soft,float edge){float m=smoothstep(th,th+soft,v);float e=m*smoothstep(th+soft+.05,th+soft*.6,v);return c*mix(vec3(1),pig,m*(1.-edge*.35)+e*edge*.35);}
/// calligraphic contour lines at spacing k of a distance d: width swells and breaks along the stroke
float brushRings(vec2 w,float d,float k,float wd,float keep,float seed){float q=(d+(nz(w*.22+seed)-.5)*k*1.1)/k;float id=floor(q),f=abs(fract(q)-.5)*k;float n=nz(w*.17+id*5.7+seed);float wdt=wd*smoothstep(keep,keep+.22,n)*(.55+.9*nz2(w*.3+id));float aa=max(.010,fwidth(d)*.75);return smoothstep(wdt+aa,max(wdt-aa*.6,0.),f)*sat(wdt/aa*1.6)*step(.004,wdt);}
/// hammered gold leaf, linear colour
vec3 goldLeaf(vec2 p){float n=fb(p*2.3),g=grain(p*19.),c=smoothstep(.012,.0,voro(p*1.1+nz(p*3.)*.6).y);vec3 a=mix(vec3(.46,.28,.085),vec3(.80,.56,.22),smoothstep(.3,.6,n*.5+g*.5));a=mix(a,vec3(.98,.84,.52),smoothstep(.52,.8,n*.45+g*.55));return a*(1.-.25*c);}
`;
// needs the fragment structs, so it goes in front of a style's shade()
export const ASHADE = /* glsl */`
/// ground offset -> the same offset on screen, in world units (x right, y up), so small things drawn on the plane stand upright from any side
vec2 scr(vec2 d){return vec2(uVM[0][0]*d.x+uVM[2][0]*d.y,uVM[0][1]*d.x+uVM[2][1]*d.y);}
/// two-step wash shading for line art: pigment stays clean in light, shifts to the shadow tint out of it
vec3 washShade(P p,S s,vec3 lit,vec3 dark,float soft){float d=dot(s.n,uSun);float l=smoothstep(.02,.02+soft,d)*mix(.0,1.,smoothstep(.25,.75,p.sh));float top=.5+.5*s.n.y;vec3 amb=dark*(.86+.22*top);return s.alb*mix(amb,lit,l)*mix(.62,1.,s.ao)+s.emi;}
/// gouache highlight for painted metal
vec3 giltShade(P p,S s){vec3 r=reflect(p.rd,s.n);float d=sat(dot(s.n,uSun)*.5+.5);float h=smoothstep(.55,.95,dot(r,normalize(uSun+vec3(0,.35,0))));vec3 a=mix(vec3(.23,.115,.028),vec3(.66,.41,.11),smoothstep(.25,.75,d*mix(.75,1.,p.sh)));return a+vec3(1.,.82,.42)*h*.8*mix(.4,1.,p.sh);}
`;
export const f3 = x => (+x).toFixed(3), glv = a => `vec${a.length}(${a.map(f3).join(',')})`, glarr = (t, n, rows) => `const ${t} ${n}[${rows.length}]=${t}[${rows.length}](${rows.join(',')});`;
// painted skies. A full turn of the camera is 96 units of q.x, so every pattern here joins up after 96.
export const ASKY = /* glsl */`
float wrap96(float x){return x-96.*floor(x/96.+.5);}
/// tiled noise with its x frequency rounded to sixths, which makes the 16-unit tile close after a full turn
float pnz(vec2 q,float k,float ky){return nz(vec2(q.x*max(floor(k*6.+.5),1.)/6.,q.y*ky));}
float pnz2(vec2 q,float k,float ky){return nz2(vec2(q.x*max(floor(k*6.+.5),1.)/6.,q.y*ky));}
/// watercolour mottling, 0..1 around .5
float mottle(vec2 q){return pnz(q,.34,.34)*.5+pnz2(q,1.,.9)*.3+pnz(q,3.,2.6)*.2;}
/// 0 while the horizon is above the frame, 1 once it is inside: what lies beyond the sheet is only painted when it can be seen
float farK(){return smoothstep(1.004,.955,uView.y);}
/// voronoi whose cells repeat after per columns
vec4 voroP(vec2 x,float per){vec2 n=floor(x),f=x-n,mg=vec2(0);float md=8.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(i,j),c=n+g;c.x=mod(c.x,per);vec2 r=g+hash22(c)-f;float d=dot(r,r);if(d<md){md=d;mg=c;}}return vec4(sqrt(md),0.,mg);}
/// cumulus built from overlapping lobes, back row first. p: from the middle of its flat base, hw half width, h height.
/// x depth inside the front lobe (<0 outside), y -1 foot .. 1 crown of that lobe, z lobe random, w polar phase for a curl drawn in the lobe
vec4 cumulus(vec2 p,float hw,float h,float sd){vec4 R=vec4(-1,0,0,0);
 for(int j=0;j<3;j++)for(int i=-3;i<=3;i++){vec2 g=hash22(vec2(float(i)+9.+sd*13.,float(j)+sd*5.));float u=(float(i)+(g.x-.5)*.7+(j==1?.4:0.))/3.4;if(abs(u)>1.)continue;
  float top=h*(1.-.27*float(j))*pow(1.-u*u,.62)*(.80+.34*g.y),r=min(max(h*(.17+.16*g.y),hw*(.13+.12*g.y)),top*.62+.05);vec2 c=vec2(u*hw*(1.-.06*float(j)),max(top-r,r*.35)),d=(p-c)*vec2(.92,1.);float e=r-length(d);
  if(e>0.&&p.y>-.02*h)R=vec4(e,d.y/r,g.x,length(d)/r*1.6-atan(d.y,d.x*(g.y<.5?-1.:1.))/TAU);}
 if(R.x<0.&&p.y>0.&&p.y<h*.42*(1.-p.x*p.x/(hw*hw)))R=vec4(.5*h,-.6,.5,.5);
 return R;}
/// row of round tree crowns standing on y=0. x inside amount, y light from the upper left, z crown random
vec3 crowns(vec2 q,float w,float amp,float sd){vec3 R=vec3(-1,0,0);float N=floor(96./w+.5);for(int j=0;j<2;j++)for(int i=-1;i<=1;i++){float id=floor(q.x/w+float(j)*.5)+float(i);vec2 g=hash22(vec2(mod(id,N)+sd*61.,float(j)+3.));float r=w*(.42+.40*g.x);vec2 c=vec2((id+.5-float(j)*.5+(g.y-.5)*.5)*w,amp*(1.-.5*float(j))*(.15+1.5*smoothstep(.34,.72,pnz(vec2(id*w,sd),.33,1.))*(.6+.6*g.y))-r*.4),d=q-c;float e=r-length(d)-.12*r*(nz2(q*5.)-.5);if(e>0.||q.y<c.y&&abs(d.x)<r*.8&&R.x<0.)R=vec3(max(e,.02),dot(d/r,vec2(-.55,.83)),g.y);}return R;}
/// thin drawn line on the level set d=0
float penAt(float d,float w){float a=fwidth(d)*.8+1e-4;return smoothstep(w+a,max(w-a,0.),abs(d));}
/// flat brush streak: a lens with ragged ends. p from its middle
float streak(vec2 p,float hw,float h,float sd){float u=p.x/hw+(nz(vec2(p.y*5.+sd*3.,sd))-.5)*.9;return h*(1.-u*u)*(.55+.9*nz(vec2(p.x*.55+sd*7.,sd*3.)))-abs(p.y+.3*h*sin(p.x*.8+sd));}
`;
// ink finishing shared by the drawn styles. thin: silhouette px, col: display-space colour
export const INK = /* glsl */`
/// ink coverage from opposite sample pairs on a circle: the share of pairs that straddle an edge falls off smoothly, so lines
/// stay antialiased at any weight. x silhouette, y crease, z material border
vec3 penLines(vec2 u,float w){vec2 t=w*uS/uRes;vec4 c=textureLod(tNor,u,0.);float i=idv(u).r;vec3 r=vec3(0);float e0=.26+5.*w*uS*uView.z/uRes.y;float a0=.26+.35*(hash12(gl_FragCoord.xy)-.5);
 for(int k=0;k<6;k++){float a=a0+float(k)*PI/6.;vec2 d=vec2(cos(a),sin(a))*t;vec4 p=textureLod(tNor,u+d,0.),q=textureLod(tNor,u-d,0.);float dd=abs(p.w+q.w-2.*c.w);r.x+=max(smoothstep(.12,.42,dd),smoothstep(e0,e0*1.7,abs(p.w-q.w)));r.y+=step(dd,.5)*smoothstep(.3,.8,1.-dot(p.xyz,q.xyz));r.z+=step(.02,max(abs(idv(u+d).r-i),abs(idv(u-d).r-i)));}
 return smoothstep(vec3(.06),vec3(.62),r/6.);}
vec3 ink(vec3 c,vec2 uv,vec3 col,float w,float ks,float kc,float km){vec2 px=uv*uRes/uS;float wob=.7+.6*nz(px*.045);vec3 l=penLines(uv,w*wob);float a=textureLod(tCol,uv,0.).a;float k=max(l.x*ks,max(l.y*kc,l.z*km))*a;return mix(c,col,sat(k));}
/// as ink(), but a surface that asks for less ink also quiets the line drawn on its neighbour
vec3 inkSoft(vec3 c,vec2 uv,vec3 col,float w,float ks,float kc,float km){vec2 px=uv*uRes/uS,t=uS/uRes*1.3;float wob=.7+.6*nz(px*.045);vec3 l=penLines(uv,w*wob);float a=textureLod(tCol,uv,0.).a;for(int i=0;i<4;i++)a=min(a,textureLod(tCol,uv+t*vec2(i<2?1.:-1.,i==0||i==2?1.:-1.),0.).a);return mix(c,col,sat(max(l.x*ks,max(l.y*kc,l.z*km))*a));}
vec3 deckle(vec3 c,vec2 uv,float k){vec2 px=uv*uRes/uS;return c*(1.+(paperH(px*1.15)-.35)*k*.55+(hash12(floor(px*1.4))-.5)*k*.28+(nz(px*.016)-.5)*k*.8);}
`;

/** Points (angle, height) laid on the tower drum. */
export const onTower = (c, pts, off = .02) => pts.map(([a, y]) => { const r = c.R * c.k.prof(clamp(y / c.H), a, c) + off; return [Math.sin(a) * r, y, Math.cos(a) * r]; });
export const spiral = (cx, cy, r, turns, a0, dir = 1, n = 16, sx = 1) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = a0 + dir * t * turns * TAU, q = r * (1 - t) ** .8 + r * .05; return [cx + Math.cos(a) * q * sx, cy + Math.sin(a) * q]; });
/** Gilded line: a thin tube whose weight swells in the middle, like a whiplash stroke. */
export const stroke = (g, P, r = .028, o = {}) => g.tube(P, t => r * (.35 + 1.1 * Math.sin(PI * clamp(t * .94 + .03)) ** .7), { seg: 5, sub: 3, cap: false, ...o });
/** Ribs up a dome. prof(t) -> [r, y] */
export function ribs(g, prof, n, r, o = {}) { for (let i = 0; i < n; i++) { const a = (o.a0 ?? 0) + i / n * TAU, P = []; for (let j = 0; j <= 9; j++) { const q = prof(clamp((o.t0 ?? 0) + j / 9 * ((o.t1 ?? .98) - (o.t0 ?? 0)))); P.push([Math.sin(a) * (q[0] + (o.off ?? .01)), q[1], Math.cos(a) * (q[0] + (o.off ?? .01))]); } g.tube(P, t => r * (1 - .55 * t), { seg: 5, sub: 2, cap: false }); } }
/** Flat ring moulding. */
export const collar = (g, r, y, h, d, seg = 40) => g.lathe(K.fillet([[r - .04, y], [r + d, y + h * .2], [r + d, y + h * .8], [r - .04, y + h]], .02, 2), { seg, vy: true, crease: 60 });
/** Pane with a flag in loc.z so the shader can tell windows (1), gate lights (2) and slits (0) apart. */
export function lightPane(g, o) { const P = K.resample(K.headPath(o.shape, o.w, o.h, 24), .1, true), b = g.count, f = o.flag ?? 1, z = o.z ?? 0; g.v([0, o.h * .42, z], [0, 0, 1], [0, o.h * .42, f], 0); for (const p of P) g.v([p[0], p[1], z], [0, 0, 1], [p[0], p[1], f], 0); for (let i = 0; i < P.length; i++) g.tri(b, b + 1 + i, b + 1 + (i + 1) % P.length); }
/** Iris: sword leaves, falls and standards. col goes to the shader through tint. */
export function iris(g, p, h, R, o = {}) {
  const n = o.leaves ?? 7; for (let i = 0; i < n; i++) { const a = R() * TAU, l = h * R.range(.55, .95); g.set(M.LEAF, .15 + R() * .5, 0, 0); g.with({ p: [p[0] + Math.sin(a) * .05, p[1] - .03, p[2] + Math.cos(a) * .05], r: [R.range(.05, .32), a, 0] }, q => q.leaf(h * .085, l, { bend: R.range(.2, .9), cup: .35, nv: 5, nu: 2, shape: v => (1 - v) ** .5 * (.7 + .5 * v), id: 1 })); }
  const heads = o.heads ?? 2; for (let k = 0; k < heads; k++) { const lx = R.range(-.16, .16) * h, lz = R.range(-.16, .16) * h, y = h * (k ? R.range(.7, .88) : 1), t = [p[0] + lx, p[1] + y, p[2] + lz], tint = o.tint ?? R(), s = (o.size ?? .2) * R.range(.85, 1.1); g.set(M.LEAF, .3, 0, 0); g.tube([[p[0], p[1], p[2]], [p[0] + lx * .3, p[1] + y * .55, p[2] + lz * .3], t], .014, { seg: 4, sub: 2, cap: false });
    g.with({ p: t, r: [.15, R() * TAU, 0] }, q => { for (let i = 0; i < 3; i++) { q.set(M.FLOWER, tint, 0, 0); q.with({ r: [1.25, i / 3 * TAU, 0], p: [0, 0, 0] }, z => z.leaf(s * .85, s * 1.35, { bend: 1.5, cup: -.25, nv: 4, nu: 3, shape: v => Math.sin(PI * clamp(v * .86 + .1)) ** .7, id: 6 })); q.set(M.FLOWER, tint, .4, 0); q.with({ r: [.35, (i + .5) / 3 * TAU, 0] }, z => z.leaf(s * .7, s * 1.2, { bend: -1.1, cup: .3, nv: 4, nu: 3, shape: v => Math.sin(PI * clamp(v * .86 + .1)) ** .7, id: 7 })); } }); }
}
/** Applied band on a tower: a thin shell with loc = (arc length, 0..1 up the band). */
export function bandRing(g, c, y0, y1, off = .03, seg = 48) { const b = g.count, H = c.H; for (const [k, y] of [[0, y0], [1, y1]]) { const r = c.R * c.k.prof(clamp(y / H), 0, c) + off; for (let i = 0; i <= seg; i++) { const a = i / seg * TAU; g.v([Math.sin(a) * r, y, Math.cos(a) * r], [Math.sin(a), 0, Math.cos(a)], [a * c.R, k, 0], 0); } } for (let i = 0; i < seg; i++) g.quad(b + i, b + i + 1, b + seg + 2 + i, b + seg + 1 + i); }
/** Flat band on a wall face. loc = (x, 0..1). */
export function bandFlat(g, x0, x1, y0, y1, z, s = 1) { const b = g.count; for (const [x, y, v] of [[x0, y0, 0], [x1, y0, 0], [x1, y1, 1], [x0, y1, 1]]) g.v([x, y, z], [0, 0, s], [x, v, 0], 0); s > 0 ? g.quad(b, b + 1, b + 2, b + 3) : g.quad(b, b + 3, b + 2, b + 1); }
/** Rectangular facing from y0 to h with an arched hole at the origin. loc = xy. */
export function facing(g, w, y0, h, d, z, hole) { const P = [[-w / 2, y0], [w / 2, y0], [w / 2, h], [-w / 2, h]], H = K.resample(K.headPath(hole.shape, hole.w, hole.h, 24), .1).map(([x, y]) => [x, Math.max(y, y0 + .06)]); g.with({ p: [0, 0, z] }, q => q.extrude(P, d, { holes: [H], bevel: .012, bs: 1, crease: 30 })); }
/** Open leafy spray around a point: separate leaves, no solid core. */
export function spray(g, c, r, n, l, R, o = {}) { for (let i = 0; i < n; i++) { const y = 1 - 1.8 * (i + .5) / n, a = i * 2.39996 + R(), k = Math.sqrt(Math.max(0, 1 - y * y)), q = r * R.range(.45, 1); g.set(o.mat ?? M.LEAF, R(), clamp(.35 - y * .4), 0); g.with({ p: [c[0] + Math.sin(a) * k * q, c[1] + y * q * .8, c[2] + Math.cos(a) * k * q], r: [R.range(.2, 1.3), a + R.range(-.7, .7), R.range(-.6, .6)] }, z => z.leaf(l * (o.w ?? .36), l * R.range(.8, 1.25), { bend: .5, cup: .2, nv: 3, nu: 2, shape: v => Math.sin(PI * clamp(v * .9 + .05)) ** .85, sway: .015, id: 2 })); } }
/** Splits a shoreline loop into contiguous runs where test(p) is true or false; each run keeps a .len for K.columns and an arc origin. */
export function shoreRuns(loop, test) { const n = loop.length, st = loop.len / n, on = loop.map(test); let s0 = on.findIndex((v, i) => v !== on[(i + n - 1) % n]); if (s0 < 0) s0 = 0; const out = []; for (let i = 0; i < n;) { const f = on[(s0 + i) % n], run = []; while (i < n && on[(s0 + i) % n] === f) run.push(loop[(s0 + i++) % n]); run.len = run.length * st; run.step = st; run.on = f; out.push(run); } return out; }
/** True on shore points that lie alongside a wall rather than around a tower. */
export const besideWall = (land, plan, pad = 2.6, reach = 4) => { const T = new Map(plan.s.towers.map(t => [t.id, t])); return p => !land.isIslet(p.x, p.z) && plan.s.walls.some(w => { const a = T.get(w.a), b = T.get(w.b), ex = b.x - a.x, ez = b.z - a.z, l = Math.hypot(ex, ez), u = ((p.x - a.x) * ex + (p.z - a.z) * ez) / l, v = Math.abs((p.x - a.x) * ez - (p.z - a.z) * ex) / l; return u > pad && u < l - pad && v < reach; }); };
/** Smooth battered face along a run. V: [[out, y], ...] top to bottom. loc = (arc, y, 0). */
export function quay(g, run, V) { const b = g.count, n = run.length; V.forEach(([o, y], j) => { const a = V[Math.max(j - 1, 0)], c = V[Math.min(j + 1, V.length - 1)], l = Math.hypot(c[1] - a[1], c[0] - a[0]) || 1, nh = (a[1] - c[1]) / l, nv = (c[0] - a[0]) / l; run.forEach((p, q) => g.v([p.x + p.nx * o, y, p.z + p.nz * o], [p.nx * nh, nv, p.nz * nh], [q * run.step, y, 0], 0)); }); for (let j = 0; j < V.length - 1; j++) for (let q = 0; q < n - 1; q++) { const a = b + j * n + q; g.quad(a, a + n, a + n + 1, a + 1); } }
/** Border-of-the-page foliage: arching stems with paired leaves and flower heads, spread in the plane facing angle a. */
export function sprig(g, p, h, a, R, o = {}) {
  const n = o.stems ?? 4; for (let i = 0; i < n; i++) { const f = n > 1 ? i / (n - 1) * 2 - 1 : 0, L = h * (1 - .35 * Math.abs(f)) * R.range(.85, 1.1), s = f * .75 + R.range(-.1, .1), P = t => { const x = (s * t * .75 + Math.sin(s) * .35 * t * t + .05 * Math.sin(t * 7 + i)) * L, y = L * t * (1 - .12 * Math.abs(s) * t), z = .06 + .1 * t; return [p[0] + Math.cos(a) * x + Math.sin(a) * z, p[1] + y, p[2] - Math.sin(a) * x + Math.cos(a) * z]; };
    g.set(M.LEAF, .2, 0, 0); g.tube([P(0), P(.33), P(.66), P(1)], t => .034 * (1 - .6 * t), { seg: 5, sub: 3, cap: false }); const m = Math.round(L / (o.gap ?? .17));
    for (let k = 1; k < m; k++) { const t = k / m, c = P(t), d = P(Math.min(t + .03, 1)), lean = Math.atan2((d[0] - c[0]) * Math.cos(a) - (d[2] - c[2]) * Math.sin(a), d[1] - c[1]), l = (o.leaf ?? .27) * (1 - .5 * t) * R.range(.85, 1.15); for (const e of [-1, 1]) { g.set(M.LEAF, .15 + .5 * t + .2 * R(), 0, 0); g.with({ p: c, r: [0, a, 0] }, q => q.with({ r: [.15, 0, -lean - e * R.range(.75, 1.05)] }, z => z.leaf(l * (o.lw ?? .5), l, { bend: .35, cup: .2, nv: 4, nu: 2, id: 2, sway: .01, shape: v => Math.sin(PI * clamp(v * .86 + .1)) ** .75 }))); } }
    if (o.heads !== 0) { const e = P(1), kind = R(); g.with({ p: e, r: [0, a, 0] }, q => { const s2 = (o.size ?? .15) * R.range(.8, 1.2); for (let k = 0; k < 5; k++) { g.set(M.FLOWER, kind, 0, 0); q.with({ r: [.35, 0, k / 5 * TAU] }, z => z.leaf(s2 * .95, s2, { bend: .4, cup: .25, nv: 3, nu: 2, id: 3, shape: v => Math.sin(PI * clamp(v * .8 + .12)) ** .6 })); } g.set(M.METAL, .5); q.ball(s2 * .24, { seg: 6 }); }); }
  }
}
/** Smooth roof skin: a profile of [distance from the ridge, height] points pushed along x. loc = [x, length down the profile, 1]. */
export const shell = (g, P, x0, x1, mat, tint = .5) => { const len = [0]; P.forEach((p, i) => { if (i) len.push(len[i - 1] + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1])); }); const at = v => { const t = clamp(v, 0, .99999) * (P.length - 1), i = Math.floor(t), f = t - i; return [mix(P[i][0], P[i + 1][0], f), mix(P[i][1], P[i + 1][1], f), mix(len[i], len[i + 1], f)]; }; g.set(mat, tint, 0); g.surf((u, v) => { const p = at(v); return [mix(x0, x1, u), p[1], p[0]]; }, 6, (P.length - 1) * 2, { loc: (u, v) => [mix(x0, x1, u), at(v)[2], 1] }); };
