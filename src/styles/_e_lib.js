// Timber bridges and planting shared by the pixel, Mediterranean, ink and storybook styles.
import * as K from '../kit/lib.js';
const { M, clamp, mix, rng, hash, smooth, TAU, PI } = K;

/** Planks laid across two stringers. */
export function plankDeck(g, c, o = {}) {
  const { L, w } = c, z0 = o.z0 ?? .05, z1 = L + (o.past ?? .25), n = Math.round((z1 - z0) / (o.pitch ?? .33)), p = (z1 - z0) / n, W = o.w ?? w, R = rng(c.seed + 17), y = o.y ?? .06;
  for (let i = 0; i < n; i++) { g.set(M.WOOD, R(), 0, 0); g.with({ p: [R.range(-.02, .02), y + R.range(-.012, .012), z0 + (i + .5) * p], r: [0, R.range(-.012, .012), R.range(-.006, .006)] }, q => q.box(W * R.range(.985, 1.03), .09, p * .9, { r: .02, div: [2, 0, 0], jit: .012, seed: i * 1.9, loc: [i * 2.3, 0, 0] })); }
  g.set(M.WOOD, .25, 0, 0); for (const s of [-1, 1]) K.slab(g, .15, o.beam ?? .24, z1 - z0 - .1, [s * (W / 2 - .1), y - .15, (z0 + z1) / 2], { div: [0, 0, Math.ceil(L / .8)], r: .03, loc: [4 + s, 0, 0] });
}
/** Squared posts with caps, then ropes or timber rails between them. zs: post positions. */
export function postRail(g, c, o = {}) {
  const { w } = c, W = o.w ?? w, h = o.h ?? .78, t = o.t ?? .2, zs = o.zs || railPosts(c, o.step ?? 2.1);
  for (const s of [-1, 1]) { const x = s * (W / 2 + (o.out ?? .02)); zs.forEach((z, i) => {
    const hh = h * (i === 0 || i === zs.length - 1 ? o.end ?? 1.08 : 1); g.set(M.WOOD, .35 + hash(i, s + 3) * .3, 0, 0); K.slab(g, t, hh + (o.down ?? .5), t, [x, (hh - (o.down ?? .5)) / 2, z], { div: [0, 2, 0], r: .03, seed: i + s, loc: [i * 1.3, 0, 0] });
    if (o.cap !== false) { g.set(M.WOOD, .7, 0, 0); K.slab(g, t * 1.35, .09, t * 1.35, [x, hh + .02, z], { r: .03, seed: i }); }
    if (i === zs.length - 1) return; const a = z, b = zs[i + 1];
    if (o.rope) for (const [y0, sag] of o.rope) { g.set(o.ropeMat ?? M.FIBER, .5, 0, 0); const P = []; for (let k = 0; k <= 6; k++) { const u = k / 6; P.push([x, y0 * h - sag * 4 * u * (1 - u), mix(a, b, u)]); } g.tube(P, o.ropeR ?? .035, { seg: 6, sub: 2, cap: false }); if (o.hang) for (let k = 1; k <= o.hang; k++) { const u = k / (o.hang + 1), y = y0 * h - sag * 4 * u * (1 - u); g.set(o.hangMat ?? M.WOOD, .4, 0, 0); g.tube([[x, .05, mix(a, b, u)], [x, y, mix(a, b, u)]], .03, { seg: 5, sub: 1, cap: false }); } }
    if (o.bars) for (const y of o.bars) { g.set(M.WOOD, hash(i, s + 9, Math.round(y * 9)), 0, 0); K.slab(g, o.barW ?? .07, o.barH ?? .1, b - a - t * .6, [x, y * h, (a + b) / 2], { div: [0, 0, 2], r: .02, seed: i * 3 + y, loc: [i, 0, 0] }); }
    if (o.stiles) for (let k = 1; k <= o.stiles; k++) { g.set(M.WOOD, hash(i, k), 0, 0); K.slab(g, .055, h * .86, .06, [x, h * .43, mix(a, b, k / (o.stiles + 1))], { r: .015, seed: k }); }
    if (o.cross) { g.set(M.WOOD, .4, 0, 0); for (const f of [0, 1]) g.tube([[x, f ? .1 : h * .8, a + t * .4], [x, f ? h * .8 : .1, b - t * .4]], .03, { seg: 4, sub: 1, cap: false }); }
  }); }
}
/** Posts over the piers and evenly between them. */
export function railPosts(c, step) { const zs = [.12, ...c.piers, c.L - .02].sort((a, b) => a - b), out = []; for (let i = 0; i < zs.length - 1; i++) { const n = Math.max(1, Math.round((zs[i + 1] - zs[i]) / step)); for (let k = 0; k < n; k++) out.push(mix(zs[i], zs[i + 1], k / n)); } out.push(zs[zs.length - 1]); return out; }
/** Struts fanning from each pier up to the stringers. */
export function struts(g, c, o = {}) { const { w } = c, W = o.w ?? w, y0 = o.y0 ?? -1.3, y1 = o.y1 ?? -.18, reach = o.reach ?? 1.15; for (const z of c.piers) for (const s of [-1, 1]) for (const d of [-1, 1]) { g.set(M.WOOD, .2 + hash(Math.round(z * 9), s + 2, d + 2) * .4, 0, 0); g.tube([[s * (W / 2 - .12), y0, z + d * .12], [s * (W / 2 - .12), y1, z + d * reach]], o.r ?? .075, { seg: 6, sub: 1 }); } }

/** A spot on the turf beside a tower, away from the castle, for one specimen tree. Returns [x,y,z] or null. */
export function specimenSpot(c, comp = 0, o = {}) {
  const { land, plan } = c, C = land.comps[comp]; if (!C) return null; let best = null;
  for (const t of plan.s.towers) for (let k = 0; k < 24; k++) for (const r of [1.5, 2, 2.5]) { const a = k / 24 * TAU, x = t.x + Math.sin(a) * (plan.tr(t) + r), z = t.z + Math.cos(a) * (plan.tr(t) + r), d = land.d(x, z); if (d > -(o.edge ?? .55) || land.isIslet(x, z) || land.foot(x, z) < (o.clear ?? .9) || c.onPath(x, z, .3)) continue; const q = -(x * (o.dx ?? 1) + z * (o.dz ?? 1.25)) + Math.min(-d, 1.4) * .8; if (!best || q > best.q) best = { q, p: [x, land.top(x, z), z] }; }
  return best && best.p;
}
/** Points along wall feet clear of gates: fn(u, f, x, z). */
export function wallFeet(c, step, seed, fn) { const { plan } = c; for (const f of plan.W.values()) { const R = rng(seed + (+f.id.slice(1) || 1)), gates = plan.openingsOn(f.id).filter(o => o.kind === 'gate').map(o => f.u(o.s)); for (let u = f.r0 + .3; u < f.L - f.r1 - .2; u += step * R.range(.7, 1.3)) { if (gates.some(q => Math.abs(q - u) < plan.m.gateW / 2 + .15)) continue; fn(u, f, R); } } }

/** Timber trestle: stone footings at the waterline, posts and curved or straight braces up to the deck. */
export function trestle(g, c, o = {}) {
  const { w, y1, L } = c, ft = o.foot ?? -1.45, W = o.w ?? w, by = o.beamY ?? -.2, zs = [-.05, ...c.piers, L + .1];
  for (const z of c.piers) { g.set(o.footMat ?? M.TRIM, .5, 0, 0); const n = Math.max(2, Math.round((ft - y1) / .42)), h = (ft - y1) / n; for (let i = 0; i < n; i++) for (const s of [-.25, .25]) { g.tint = hash(i, Math.round(z * 7), s > 0 ? 1 : 0); K.slab(g, W * .52, h * .97, .74 - i * .03, [s * W * 1.04 * (i % 2 ? .97 : 1), y1 + (i + .5) * h, z], { r: .05, jit: .03, seed: i * 3 + s, loc: [i * 2, 0, 0] }); }
    for (const s of [-1, 1]) { g.set(M.WOOD, .3 + hash(Math.round(z * 5), s + 2) * .4, 0, 0); K.slab(g, .2, by - ft + .1, .2, [s * (W / 2 - .12), (ft + by) / 2, z], { div: [0, 3, 0], r: .03, loc: [z, 0, 0] }); } g.set(M.WOOD, .4, 0, 0); K.slab(g, W, .15, .15, [0, ft + .25, z], { r: .03 }); K.slab(g, W + .1, .16, .2, [0, by, z], { r: .03 }); }
  for (let i = 0; i < zs.length - 1; i++) for (const s of [-1, 1]) { const a = zs[i], b = zs[i + 1], x = s * (W / 2 - .12); g.set(M.WOOD, .35 + .3 * hash(i, s + 4), 0, 0);
    if (o.curved) { const P = []; for (let k = 0; k <= 10; k++) { const t = k / 10, q = Math.sin(PI * t) ** .62; P.push([x, mix(ft + .15, by - .06, q), mix(a + .06, b - .06, t)]); } g.tube(P, o.r ?? .1, { seg: 6, sub: 1, fx: .8 }); }
    else { const R = Math.min(1.35, (b - a) * .42); if (i > 0) g.tube([[x, ft + .3, a + .08], [x, by, a + R]], o.r ?? .075, { seg: 5, sub: 1 }); if (i < zs.length - 2) g.tube([[x, ft + .3, b - .08], [x, by, b - R]], o.r ?? .075, { seg: 5, sub: 1 }); }
  }
}
/** Low masonry terrace wall along the shore in front of curtain walls. */
export function terrace(g, c, loop, o = {}) {
  const { plan, land } = c, R = rng(o.seed ?? 77), n = loop.length, step = loop.len / n, rows = o.rows ?? 4, bh = o.bh ?? .3; let run = null; const runs = [];
  loop.forEach((p, i) => { let ok = false; if (!land.isIslet(p.x, p.z) && !c.onPath(p.x, p.z, -.1)) for (const f of plan.W.values()) { const dx = p.x - f.ox, dz = p.z - f.oz, u = dx * f.ux + dz * f.uz, q = dx * f.nx + dz * f.nz; if (q > 0 && q < 4 && u > f.r0 + (o.end ?? .5) && u < f.L - f.r1 - (o.end ?? .5)) ok = true; } if (ok) (run ||= (runs.push([]), runs[runs.length - 1])).push(i); else run = null; });
  for (const r of runs) { if (r.length * step < 1) continue; const len = r.length * step; for (let j = 0; j < rows; j++) { let s = j % 2 ? 0 : -.2; while (s < len - .15) { const w = Math.min(R.range(.42, .72), len - s); const p = loop[r[Math.min(r.length - 1, Math.max(0, Math.round((s + w / 2) / step)))]]; g.set(o.mat ?? M.TRIM, R(), 0, 0); g.with(K.shoreFrame(p, (o.out ?? .22) + R.range(0, .035), (o.y ?? .14) - j * bh), q => q.box(w * .97, bh * (j ? .96 : .75), .42, { r: .045, jit: .015, seed: j * 31 + s, loc: [s, j * bh, 0] })); s += w; } } }
}
/** Barrel-tile cone: ribs run from eave to apex, rows step down. loc = (column, row). */
export function pantileCone(g, r, h, o = {}) { const n = o.n ?? 34, rows = o.rows ?? 9, rib = o.rib ?? .05, st = o.step ?? .045; g.surf((u, v) => { const a = -u * TAU, t = clamp(v), k = t * rows, f = k - Math.floor(k - 1e-6), rr = r * (1 - t) + .03, b = Math.min(rib, rr * .12) * (Math.abs(Math.cos(n * a / 2)) ** .8) + st * (1 - f) * Math.min(1, rr * 2.5), sl = h / Math.hypot(r, h); return [Math.sin(a) * (rr + b * sl), h * t + b * .5 - (o.sag ?? 0) * Math.sin(t * PI), Math.cos(a) * (rr + b * sl)]; }, n * 5, rows * 3, { flip: o.flip, loc: (u, v) => [u * n, v * rows, 0] }); }
/** Barrel-tile panel over a quad A,B (eave) D,C (ridge). */
export function pantilePanel(g, A, B, C, D, o = {}) { const n = o.n ?? 12, rows = o.rows ?? 5, L = (p, q, t) => [0, 1, 2].map(k => mix(p[k], q[k], t)); g.surf((u, v) => { const p = L(L(A, B, u), L(D, C, u), clamp(v)), k = clamp(v) * rows, f = k - Math.floor(k - 1e-6); p[1] += .05 * Math.abs(Math.cos(n * u * PI)) ** .8; return p; }, n * 5, rows * 3, { loc: (u, v) => [u * n, v * rows, 0] }); }
/** Two-leaf shutters beside an opening. Frame as for openings. */
export function shutters(g, w, h, o = {}) { for (const s of [-1, 1]) { g.set(o.mat ?? M.A, hash(s + 2, 1), 0, 0); g.with({ p: [s * (w / 2 + .02), h / 2, .05], r: [0, -s * (o.open ?? .35), 0] }, q => { q.with({ p: [s * w * .27, 0, 0] }, z => { z.box(w * .52, h * 1.04, .05, { r: .012 }); for (let i = 0; i < 5; i++) { z.set(o.mat ?? M.A, .9, 0, 0); K.slab(z, w * .4, .03, .03, [0, -h * .4 + i * h * .2, .035], { r: .008, div: [1, 0, 0] }); } }); }); } }
/** Hanging or heaped blossom: colour leaves with some green. pts: list of [x,y,z] centres, r radius. */
export function blossom(g, p, r, R, o = {}) { const n = o.n ?? Math.round(46 * (r / .3) ** 1.4); g.soft = [...g.world([p[0], p[1] - r * .4, p[2]]), .82]; g.set(M.FLOWER, .1, 0, 0); g.with({ p }, z => z.ball(r * .72, { s: o.s || [1, 1, 1], noise: .3, freq: 3, seg: 9 })); for (let i = 0; i < n; i++) { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996 + R() * .6, k = Math.sqrt(1 - y * y), q = r * R.range(.6, 1.08), gr = R() < (o.green ?? .22), l = (o.leaf ?? .165) * R.range(.8, 1.3); g.set(gr ? M.LEAF : M.FLOWER, R(), gr ? .1 : 0, 0); g.with({ p: [p[0] + Math.sin(a) * k * q * (o.s?.[0] ?? 1), p[1] + y * q * (o.s?.[1] ?? 1), p[2] + Math.cos(a) * k * q * (o.s?.[2] ?? 1)], r: [-Math.asin(y) + R.range(-.3, .5), a + R.range(-.4, .4), R.range(-PI, PI)] }, z => z.leaf(l, l, { bend: .5, cup: .25, nv: 2, nu: 2, shape: v => Math.sin(PI * clamp(v * .92 + .06)) ** .7, id: 2 })); } g.soft = null; }

/** GLSL for painted backdrops. x is skyQ().x (96 units to a full turn), so every pattern here joins up after 96 units. */
export const SKYKIT = /* glsl */`
/// across() for any camera angle: x runs screen right, y towards the viewer. Strokes on the water stay level while the view turns
vec2 camQ(vec2 w){float c=cos(uView.x),s=sin(uView.x);return vec2(w.x*c-w.y*s,w.x*s+w.y*c);}
/// 0 while the horizon only grazes the top of the frame (open sea there), 1 once there is room for a backdrop
float skyIn(){return smoothstep(.965,.915,uView.y);}
float wrp(float x,float P){return x-P*floor(x/P+.5);}
/// long rolling skyline, about -1..1
float ridge(float x,float s){float a=x*.06544985;return sin(a*3.+s)*.40+sin(a*7.+s*2.3)*.28+sin(a*13.+s*3.7)*.17+sin(a*29.+s*5.1)*.09+sin(a*53.+s*1.9)*.05;}
/// cumulus made of overlapping scalloped lobes on a flat base, one per cell of w units. g = base y, base jitter, half width, height.
/// returns xy = lobe normal, z = distance inside the outline (negative outside), w = height within the cloud 0..1
vec3 cuS; // blended lobe normal of the last cumuli() call, for soft painted clouds
// Skips fast: a height band for the whole bank, then an envelope for each cloud, then each lobe's own reach.
vec4 cumuli(vec2 q,float w,float sd,vec4 g){cuS=vec3(0);vec4 o=vec4(0.,0.,-9.,0.);if(q.y<g.x-g.y*.5-.5||q.y>g.x+g.y*.5+g.w*1.3)return o;
 float N=96./w,x=q.x/w,c0=floor(x),z=-9.,bs=(nz(vec2(q.x*1.1667,sd))-.42)*.085*g.w+.10*abs(sin(q.x*2.0944)),ks=2.5/max(g.w*.25,.2);
 for(int j=0;j<2;j++){float c=c0+(j==0?0.:fract(x)>.5?1.:-1.),id=(c-N*floor(c/N))*61.+sd*7.;vec3 h=vec3(hash11(id),hash11(id+2.),hash11(id+3.));
  float W=g.z*(.42+.58*h.y),H=g.w*(.42+.58*sqrt(h.y*h.z)),pk=(h.x-.5)*.7;vec2 p=q-vec2((c+.5+(hash11(id+1.)-.5)*.36)*w,g.x+(h.z-.5)*g.y);if(p.y>H*1.25||p.y<-.4||abs(p.x)>W*1.15)continue;
  float um=p.x/(W*.9),t=um<pk?min(um+.45,pk):max(um-.45,pk),m=clamp(t<pk?(t+1.)/(pk+1.):(1.-t)/(1.-pk),0.,1.);m*=1.6-.6*m;if(p.y>H*m+.45*max(.43*H*m,.19*W)+.15)continue;
  for(int i=0;i<12;i++){float f=float(i),a=hash11(id+f*3.+11.);bool fr=i>6;float u=fr?((f-7.+.5)/5.*2.-1.)*.86:(f+.5)/7.*2.-1.;u+=(a-.5)*.2;
   float e=u<pk?(u+1.)/(pk+1.):(1.-u)/(1.-pk);e=clamp(e,0.,1.);e=mix(e*(1.6-.6*e),e*e*(1.4-.4*e),h.x*.8);float dx=p.x-u*W*.9,b=hash11(id+f*3.+12.),r=H*(fr?.14+.17*e*(.5+b):.15+.23*e*(.55+.75*b));r=max(r,W*(fr?.13+.07*b:.19)*smoothstep(0.,.3,e));
   vec2 d=vec2(dx,p.y-(fr?H*e*(.06+.46*a)+r*.30:max(H*e*(.62+.38*a)-r*.55,r*.3)));if(!fr&&d.y<0.){float sk=-d.y;d.x=sign(d.x)*max(0.,abs(d.x)-sk*(.75+.20*sin(sk*5./r+b*9.)));d.y*=.12;}
   if(dot(d,d)>sq(r+.15))continue;r*=.86+.14*abs(sin(atan(d.y,d.x)*2.5+b*9.));float l=length(d);o.z=max(o.z,min(r-l,p.y-bs));if(l<r){float zz=sqrt(r*r-l*l)+(fr?H*.22:0.),wt=exp(zz*ks);cuS+=vec3(d/r,1.)*wt;if(zz>z){z=zz;o.xy=d/r;o.w=sat(p.y/H);}}}}
 return o;}
/// a row of round trees standing on y=0. returns x = distance inside, yz = normal, w = random
vec4 trees(vec2 p,float w,float r,float sd){float x=p.x/w,c0=floor(x),N=96./w;vec4 o=vec4(-9.,0.,0.,0.);for(int j=-1;j<=1;j++){float c=c0+float(j),id=(c-N*floor(c/N))*3.+sd;float a=hash11(id),b=hash11(id+1.),h=hash11(id+2.);float R=r*(.45+.75*b)*step(.22,h);
  vec2 d=p-vec2((c+.5+(a-.5)*.7)*w,R*.75);R*=.88+.12*abs(sin(atan(d.y,d.x)*3.5+a*9.));float s=R-length(d);if(s>o.x)o=vec4(s,d/max(R,.01),h);}return o;}
/// silhouette of a far castle standing on y=0: x = 1 wall, 2 roof, 0 none; y = -1..1 across the tower it belongs to
vec2 farKeep(vec2 p){vec2 r=vec2(0);if(abs(p.x)<1.7&&p.y>-.6&&p.y<.80+.16*step(.5,fract(p.x*2.2)))r=vec2(1.,.35);const vec3 T[4]=vec3[4](vec3(-1.45,.36,1.25),vec3(.95,.30,1.35),vec3(1.75,.38,1.0),vec3(-.25,.52,2.15));
 for(int i=0;i<4;i++){float dx=(p.x-T[i].x)/T[i].y,h=T[i].z,t=(p.y-h)/(T[i].y*2.5);if(abs(dx)<1.&&p.y<=h&&p.y>-.6)r=vec2(1.,dx);if(t>0.&&t<1.&&abs(dx)<1.3*(1.-t))r=vec2(2.,dx);}return r;}
`;
