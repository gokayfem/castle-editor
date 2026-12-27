import { C, S } from '../render/common.glsl.js';
import { defineStyle, DEFAULT } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { LIB } from './_glsl.js';
import { ALIB, ASKY, ASHADE, INK, f3 as f1, glv as V, glarr as arr, onTower, spiral, stroke, ribs, collar, lightPane, iris, shell } from './_a_lib.js';
const { M, TAU, PI, clamp, mix, rng } = K;

// ogee lantern dome: short belly, long hollow sweep into the finial
const dome = (r, h) => t => { const e = t < .16 ? 1 + .06 * Math.sin(t / .16 * PI * .5) : 1.06 * (.5 + .5 * Math.cos(PI * ((t - .16) / .84) ** .74)) ** 1.1; return [Math.max(r * e, .05), h * t]; };
const feather = (g, w, l, o = {}) => { g.set(M.A, o.tint ?? .5, 0, 0); g.leaf(w, l, { bend: o.bend ?? .35, cup: 0, nv: 12, nu: 4, id: 5, shape: () => 1 }); };

// ---- the painted backdrop: gold sunburst, whiplash cumulus, pale crags and a far shore. World units over the horizon.
const SUN = [11.4, 3.1];
const CLOUDS = [[-.6, 1.3, 6.6, 7.6], [23.6, 1.1, 6.4, 7.0], [38, 1.2, 7, 5.4], [-14, 1.2, 6, 5.0], [-27, 1.1, 7.4, 7.2], [-41, 1.3, 6, 5.6]], WISPS = [[4.6, 1.6, 3.0, 1.9], [18.6, 1.5, 2.6, 1.7], [31, 5.2, 3.4, 1.6], [-7, 6.6, 3.2, 1.7], [-20.5, 1.4, 3.6, 2.0], [-34.5, 6.0, 3.8, 1.8]];
const CRAGS = [[2.7, 4.6, 1.05], [21.2, 5.2, 1.0], [23.7, 3.2, .85], [-11.5, 4.8, 1.1], [-31, 5.4, 1.15], [-28.6, 3.1, .8], [40, 4.4, 1.0]], SPIRES = [[18.7, 2.7], [5.2, 1.9], [-23.5, 2.6], [-39, 2.2], [33, 2.5]];
const SKY = `
${arr('vec4', 'CL', CLOUDS.map(V))}
${arr('vec4', 'WP', WISPS.map(V))}
${arr('vec3', 'CR', CRAGS.map(V))}
${arr('vec2', 'SP', SPIRES.map(V))}
/// hand-drawn waterline of the far shore, a little below the horizon
float farShore(float x){return -.10-.55*pnz(vec2(x,.3),.17,1.)-.18*pnz(vec2(x,2.),1.,1.);}
vec3 bankCol(vec2 q){vec3 c=mix(${C('#a9b39a')},${C('#dcd3b0')},smoothstep(.35,.62,mottle(q*vec2(1.,3.))));return mix(c,${C('#6d8f86')},smoothstep(.12,.02,q.y-farShore(q.x))*.7);}
vec4 cloudInk(vec3 c,vec4 k,vec2 p,float h){vec3 f=mix(${C('#dcb87c')},${C('#fbf3df')},smoothstep(-.75,.45,k.y+.9*(nz(p*.8)-.5)));f=mix(f,${C('#f6ead0')},.35*k.z);f=mix(f,${C('#cfd9cb')},smoothstep(-.1,-.9,k.y)*.35*step(.5,k.z));
 float ln=smoothstep(.075,.035,abs(k.x-.035))+.8*smoothstep(.05,.02,abs(k.x-.20))*smoothstep(-.2,.3,k.y);f=mix(f,mix(${C('#a9843f')},${C('#dcb767')},nz2(p*6.)),sat(ln)*.9);return vec4(f,1.);}
vec3 scene(vec2 q){
 float m=mottle(q),g=grain(q*2.2);vec3 c=mix(${C('#f3e6c6')},${C('#8dbdb0')},smoothstep(.5,8.,q.y+(m-.5)*3.6));c=mix(c,${C('#6fa9a0')},smoothstep(8.,17.,q.y+(m-.5)*4.)*.7);c*=.93+.16*(m-.1)*.8+.05*(g-.5);
 // sunburst: gold beams of uneven length out of a banded halo
 vec2 d=vec2(wrap96(q.x-${f1(SUN[0])}),q.y-${f1(SUN[1])});float r=length(d),a=atan(d.x,d.y);
 if(r<15.){vec3 gd=goldLeaf(d*.42+3.)*1.02;float u=a/TAU*52.,id=floor(u),f=abs(fract(u)-.5),h=hash11(id+40.),ev=mod(id,2.);float w=ev<.5?.30+.16*h:.055+.05*h,len=ev<.5?6.2+4.6*h*h:8.+5.*h,aa=.02+.03/max(r,.5);
  float ray=smoothstep(w+aa,w-aa,f)*smoothstep(len+.12,len-.12,r)*step(3.9,r);c=mix(c,gd,ray*(.95-.35*smoothstep(6.,13.,r)));float el=smoothstep(.02,.0,abs(f-w)*r*.12-.004)*step(3.9,r)*step(r,len);c=mix(c,${C('#9a7434')},el*.45);
  c=mix(c,${C('#f7ecd0')},smoothstep(4.02,3.94,r));c=mix(c,gd*mix(1.,.9,step(.5,fract(a/TAU*9.+.2))),smoothstep(3.80,3.74,r));c=mix(c,${C('#9a7434')},smoothstep(.05,.015,min(abs(r-3.77),abs(r-3.98)))*.7);
  c=mix(c,mix(${C('#fbf1d6')},${C('#f0d79c')},smoothstep(.4,2.3,r)*.8+.2*(m-.5)),smoothstep(2.40,2.34,r));c=mix(c,${C('#b88d42')},smoothstep(.05,.015,abs(r-2.37))*.8);}
 // cloud banks
 for(int i=0;i<${CLOUDS.length};i++){vec4 k=CL[i];vec2 p=vec2(wrap96(q.x-k.x-.25*sin(uTime*.05+k.z)),q.y-k.y);if(abs(p.x)>k.z+.4*k.w||p.y<0.||p.y>k.w*1.25)continue;vec4 l=cumulus(p,k.z,k.w,float(i));if(l.x>0.)c=mix(c,cloudInk(c,l,p,k.w).rgb,.94);}
 for(int i=0;i<${WISPS.length};i++){vec4 k=WP[i];vec2 p=vec2(wrap96(q.x-k.x-.5*sin(uTime*.04+k.z)),q.y-k.y);if(abs(p.x)>k.z*1.9||p.y<-1.||p.y>k.w*1.25)continue;vec4 l=cumulus(p,k.z,k.w,float(i)+20.);if(l.x>0.)c=cloudInk(c,l,p,k.w).rgb;float st=streak(p+vec2(0.,.05),k.z*1.7,.22,float(i));c=mix(c,${C('#f4e8cb')},smoothstep(-.01,.03,st));c=mix(c,${C('#b8924c')},smoothstep(.03,.0,abs(st-.01))*.6);}
 // loose gold leaves on the wind
 {vec4 v=voroP(vec2(q.x*.5+uTime*.0,q.y*.5),48.);vec2 h=hash22(v.zw+7.);vec2 o=q-(v.zw+hash22(vec2(mod(v.z,48.),v.w)))*2.;o.x=wrap96(o.x);o=rot(h.x*6.+.4*sin(uTime*.6+h.y*9.))*o;float lf=.13*sat(1.-pow(abs(o.x)/.24,1.6))-abs(o.y-.05*sin(o.x*12.));if(h.y>.72&&q.y>5.)c=mix(c,mix(${C('#a9782f')},${C('#e9c877')},step(0.,o.y)),smoothstep(-.005,.015,lf));}
 // level bands of light low in the sky
 float lv=q.y*2.1+.8*pnz(q,.17,.6);float bl=smoothstep(.72,.80,pnz(vec2(q.x,floor(lv)*3.1),.17,1.)*1.55)*smoothstep(.0,.1,abs(fract(lv)-.5))*step(q.y,4.);c=mix(c,${C('#f9efd6')},bl*.45*smoothstep(4.,2.6,q.y));
 // three ridges fading into mist
 for(int i=0;i<3;i++){float fi=float(i);float y=2.15-.62*fi+(pnz(vec2(q.x,fi*5.),.17+.17*fi,1.)-.5)*(3.4-.7*fi)+.10*(pnz(vec2(q.x,fi*3.),2.,1.)-.5);float dy=y-q.y;if(dy>0.){vec3 h=i==0?${C('#a9bfc4')}:i==1?${C('#8fb0b0')}:${C('#86a597')};c=mix(h*(.90+.2*pnz(q+fi*4.,1.,2.)),${C('#e9e2c9')},smoothstep(.1,1.5+.4*fi,dy)*.72);c=mix(c,${C('#6f8f92')},smoothstep(.045,.012,dy)*.55);}}
 // spires of other castles
 for(int i=0;i<${SPIRES.length};i++){vec2 p=vec2(wrap96(q.x-SP[i].x),q.y);if(abs(p.x)>1.4)continue;float H=SP[i].y,e=-1.;for(int j=0;j<3;j++){float o=float(j)-1.,hh=H*(1.-.36*abs(o)-.12*o),x=abs(p.x-o*.52),w=.17-.03*abs(o);e=max(e,min(w-x,hh*.7-p.y));e=max(e,min((w*1.35)*(1.-(p.y-hh*.7)/(hh*.42))-x,p.y-hh*.7));}e=max(e,min(.8-abs(p.x),H*.26-p.y));c=mix(c,mix(${C('#8fadb0')},${C('#d9dcc8')},smoothstep(H*.9,0.,q.y)*.75),smoothstep(-.02,.03,e));}
 // pale crags: chiselled pillars lit from the left
 for(int i=0;i<${CRAGS.length};i++){vec3 k=CR[i];vec2 p=vec2(wrap96(q.x-k.x),q.y);if(abs(p.x)>k.z*2.2||p.y>k.y+.3)continue;float t=p.y/k.y,sd=float(i)*7.;float hw=k.z*(1.55-.95*pow(sat(t),.7))+.34*(nz(vec2(p.y*1.1,sd))-.5)+.10*step(.5,fract(p.y*.9+sd*.3));float cx=.22*sin(t*3.+sd),x=(p.x-cx)/hw;float top=k.y-.55*abs(x)-.45*(nz(vec2(p.x*2.2,sd))-.5)-p.y;float e=min((1.-abs(x))*hw,top);if(e<0.)continue;
  float st=nz(vec2(p.x*2.6+sd,p.y*.55))*.6+nz2(vec2(p.x*6.,p.y*1.2+sd))*.4;vec3 r3=mix(${C('#f3e8cf')},${C('#8fb7aa')},smoothstep(-.25,.45,x+(st-.5)*1.5));r3=mix(r3,${C('#5f9088')},smoothstep(.62,.72,st+.25*x)*.7);r3=mix(r3,${C('#cfcfae')},smoothstep(.35,.0,t)*.6);r3=mix(r3,${C('#6e7f6c')},smoothstep(.055,.015,min(e,abs(st-.52)*2.+.02*step(.0,x)))*.6);c=r3;}
 // woods along the water
 vec3 w1=crowns(q-vec2(0.,.42),1.2,1.25,1.);if(w1.x>0.)c=mix(${C('#6f9890')},${C('#a9c0a6')},smoothstep(-.4,.8,w1.y+.5*(nz2(q*4.)-.5)))*mix(1.,.82,smoothstep(.06,.02,w1.x));
 vec3 w2=crowns(q-vec2(0.,.12),.8,.8,2.);if(w2.x>0.){c=mix(${C('#3f6a62')},${C('#8ba786')},smoothstep(-.5,.8,w2.y+.6*(nz2(q*6.)-.5)));if(w2.z>.86)c=mix(${C('#a88a4a')},${C('#e0c98a')},smoothstep(-.4,.7,w2.y));c=mix(c,${C('#2f4f4a')},smoothstep(.05,.015,w2.x)*.6);}
 c=mix(c,bankCol(q),smoothstep(.20,.12,q.y+.12*(pnz(q,2.,1.)-.5)));
 return c*(.97+.05*g);}
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5){float y=max(rd.y,0.);return mix(${C('#e9dfca')},${C('#8fb5b2')},sqrt(y));}return scene(skyQ(uv));}
`;

// ---- halls under seamed copper: a bell-cast skin with gilt seams, whiplash verges and a filigree crest
/** Half profile, eave to ridge, bulging over the straight gable below it. */
const bell = (hw, eo, rise, n = 16) => { const ex = hw + eo, y0 = -eo * rise / hw * .42, h = rise + .2 - y0; return K.sample(t => [ex * (1 - t) + .03 * t, y0 + h * (t + .105 * Math.sin(PI * t ** .8) * (1 - t * .35)) + .06 * (1 - t) ** 10], n); };
const crest = (g, x0, x1, y, h, z = 0) => { const n = Math.max(2, Math.round((x1 - x0) / (h * 1.1))), b = g.count; g.set(M.B, .5); for (const q of [0, 1]) for (const v of [0, 1]) g.v([mix(x0, x1, q), y + v * h, z], [0, 0, 1], [q * n, v, 0], 0); g.quad(b, b + 2, b + 3, b + 1); g.set(M.METAL, .5); g.tube([[x0, y, z], [x1, y, z]], .045, { seg: 6, sub: 1 }); g.tube([[x0, y + h, z], [x1, y + h, z]], .022, { seg: 5, sub: 1 }); for (let i = 0; i <= n; i++) g.with({ p: [mix(x0, x1, i / n), y + h + .02, z] }, q => q.ball(.035, { s: [1, 1.7, 1], seg: 6 })); };
const SPIRE = [[.6, 0], [.75, .05], [.4, .1], [.95, .17], [1, .22], [.5, .29], [.3, .34], [.72, .41], [.75, .45], [.3, .52], [.2, .58], [.42, .64], [.3, .7], [.12, .78], [.01, 1]];
/** Gilt verge with a scroll at the eave, over a cream board. A: profile in the plane of the gable, z its offset. */
const verge = (q, A, z, k = 1) => { const e = A[0], d = Math.sign(e[0]) || 1; q.set(M.TRIM, .85); q.tube(A.map(([x, y]) => [x * .985, y - .1 * k, z - .05]), .1 * k, { seg: 6, raw: true }); q.set(M.METAL, .5); q.tube(A.map(([x, y]) => [x, y + .015, z]), .042 * k, { seg: 6, raw: true }); stroke(q, [[e[0] - d * .5 * k, e[1] + .12 * k, z + .03], [e[0] - d * .12 * k, e[1] - .12 * k, z + .04], [e[0] + d * .14 * k, e[1] - .04 * k, z + .04], [e[0] + d * .16 * k, e[1] + .17 * k, z + .04], [e[0] + d * .0 * k, e[1] + .2 * k, z + .04], [e[0] + d * .01 * k, e[1] + .08 * k, z + .04]], .028 * k); };
function bellRoof(g, { L, D, y, rise, small }) {
  const hw = D / 2, k = small ? .5 : 1, V = bell(hw, small ? .14 : .34, rise, small ? 8 : 16).map(([z, h]) => [z, y + h]), P = [...V, ...V.slice(0, -1).reverse().map(([z, h]) => [-z, h])], X = L / 2 + .2 * k; shell(g, P, -X, X, M.C); const cy = V[V.length - 1][1];
  g.set(M.TRIM, .7); for (const s of [1, -1]) { g.with({ p: [0, V[0][1] - .06 * k, s * (V[0][0] - .06)] }, q => q.box(X * 2 - .04, .09 * k, .16 * k, { r: .02 })); g.set(M.METAL, .5); g.tube([[-X, V[0][1] - .01, s * V[0][0]], [X, V[0][1] - .01, s * V[0][0]]], .045 * k, { seg: 6, sub: 1 }); g.set(M.TRIM, .7); }
  for (const s of [1, -1]) g.with({ p: [s * L / 2, 0, 0], r: [0, s * PI / 2, 0] }, q => { const O = P.slice(2, -2).map(([z, h]) => [z * .98, h - .03]); q.set(M.TRIM, .75); q.with({ p: [0, 0, .0] }, w => w.extrude([...O, [-hw + .03, y - .1], [0, y + rise - .2], [hw - .03, y - .1]], .1, { bevel: .01, bs: 1 })); for (const e of [0, 1]) verge(q, e ? V.map(([z, h]) => [-z, h]) : V, .2 * k + .02, k); if (!small) { q.set(M.METAL, .5); stroke(q, [[-hw + .1, y - .06, .07], [-hw * .5, y + rise * .5 - .1, .07], [0, y + rise - .14, .07], [hw * .5, y + rise * .5 - .1, .07], [hw - .1, y - .06, .07]], .022); } });
  const n = Math.max(3, Math.round(X * 2 / .82)); g.set(M.METAL, .5); for (let i = 1; i < n; i++) g.tube(P.map(([z, h]) => [mix(-X, X, i / n), h + .008, z]), .02 * k, { seg: 4, raw: true, cap: false });
  if (small) { g.tube([[-X, cy, 0], [X, cy, 0]], .035, { seg: 6, sub: 1 }); K.finial(g, [X - .04, cy, 0], .42, .05, { prof: SPIRE }); return; } crest(g, -X + .1, X - .1, cy + .02, .3); for (const s of [1, -1]) K.finial(g, [s * (X - .06), cy - .06, 0], 1.15, .1, { prof: SPIRE });
}

export default defineStyle({
  id: 'nouveau', n: 11, name: 'Art Nouveau', blurb: 'Cream stone, whiplash gold and peacock glass over washed teal water.', accent: '#e0563f', chrome: { bg: '#efe6d3', ink: '#3b4a45', hi: '#a77c2e' },
  sun: { az: -128, el: 40, color: '#fff3dc', int: 2.0, soft: .0009 }, amb: { sky: '#c9d2cf', gnd: '#b9a88c', k: .8 }, exposure: 1, tone: 'none', horizon: 34,
  post: { ao: { r: .8, k: .75, tint: '#6d5a4a' }, mirror: true },
  land: { rough: .1, wob: .5 },
  metrics: { slit: { shape: 'pointed', w: .22, h: .62 }, win: { shape: 'pointed', w: 1.06, h: 2.0 }, gate: { shape: 'round', w: 1.24, h: 2.15 }, roofH: 2.75 },
  kit: {
    prof: t => 1 + .13 * (1 - clamp(t / .4)) ** 2 - .05 * t, corbelN: 22, merlonN: 11, drumR: .74, drumH: 1.42, drumN: 8, drumShape: 'pointed', drumIn: M.E, wallMerlonH: .3,
    corbels(g, c) { const { R, H, k } = c, r = R * k.prof(1, 0, c), ro = R * k.ringOut, d = ro - r; g.set(M.WALL, .5); g.lathe([[r - .02, H - .5], [r + .06, H - .2], [ro - .07, H - .02]], { seg: 40, vy: true }); K.ring(g, k.corbelN, r, H - .24, (q, i) => { g.set(M.TRIM, K.hash(i, 3)); q.with({ p: [0, 0, d * .5] }, z => z.box(TAU * r / k.corbelN * .46, .46, d + .05, { r: .04, div: [0, 2, 0], seed: i, warp: s => { const t = clamp((s[1] + .23) / .4); s[2] = (s[2] + d * .5) * (.1 + .9 * t) - d * .5; } })); }); },
    merlon(g, w, h, d, c, i) { g.with({ p: [0, h / 2 - .02, 0] }, q => q.box(w * 1.08, h, d, { r: .025, jit: .008, seed: i * 2.1 })); },
    roof(g, c) {
      const { R, H, k, kk } = c, y = H + k.drumH, r = R * .81, pr = dome(r, c.m.roofH * kk);
      g.with({ p: [0, y, 0] }, q => {
        q.set(M.METAL, .5); collar(q, r - .02, -.16, .2, .07); collar(q, r + .01, .1, .09, .04);
        q.set(M.ROOF, .5); q.lathe(K.sample(pr, 22), { seg: 40, vy: true }); q.set(M.METAL, .5); ribs(q, pr, 8, .024, { t1: .97 });
        K.ring(q, 5, 0, 0, (z, i) => { const p = pr(.1); z.with({ p: [0, p[1] - .12, p[0] + .0] }, d => { d.set(M.TRIM, .7); K.arch(d, { shape: 'pointed', w: .24, h: .54, tw: .08, td: .3, n: 5, z: -.08 }); d.set(M.GLASS, .1); lightPane(d, { shape: 'pointed', w: .26, h: .56, z: .06, flag: 0 }); d.set(M.METAL, .5); stroke(d, [[.2, .02, .1], [.16, .3, .08], [.02, .52, .02], [0, .66, -.08]], .024); stroke(d, [[-.2, .02, .1], [-.16, .3, .08], [-.02, .52, .02], [0, .66, -.08]], .024); }); }, -PI / 4 + .3);
        K.ring(q, 5, r + .05, .1, z => { z.set(M.METAL, .5); K.finial(z, [0, 0, 0], .5, .05); }, -PI / 4 + .3 + PI / 5);
      });
    },
    finial(g, c) { const y = c.H + c.k.drumH + c.m.roofH * c.kk; K.finial(g, [0, y - .12, 0], 1.95, .15, { prof: [[.6, 0], [.75, .05], [.4, .1], [.95, .17], [1, .22], [.5, .29], [.3, .34], [.72, .41], [.75, .45], [.3, .52], [.2, .58], [.42, .64], [.3, .7], [.12, .78], [.01, 1]] }); },
    flag: null, niche: { shape: 'pointed', w: 1.98, h: 3.72, v: 0, depth: .2, round: .02 }, pilasters: true,
    towerDeco(g, c) {
      const { R, H } = c, T = (P, r) => { g.set(M.METAL, .5); stroke(g, onTower(c, P, .015), r); };
      for (const y of [.12, .3]) { g.set(M.METAL, .5); g.lathe([[R * c.k.prof(y / H) - .02, y - .03], [R * c.k.prof(y / H) + .03, y], [R * c.k.prof(y / H) - .02, y + .035]], { seg: 40 }); }
      g.set(M.METAL, .5); g.lathe([[R * .94, H - .58], [R * .98, H - .55], [R * .94, H - .52]], { seg: 40 });
      const n = 4, d = TAU / n; for (let i = 0; i < n; i++) { const a = -PI / 4 + i * d; for (const s of [-1, 1]) { const f = (x, y) => [a + s * x * d, y];
        T([f(.34, .3), f(.17, .62), f(-.06, 1.05), f(-.3, 1.75), f(-.45, 2.7), f(-.47, 3.5), f(-.38, 4.15), f(-.16, H - .72), f(0, H - .6)], .021);
        T([f(-.06, 1.05), f(-.2, 1.75), f(-.27, 2.5), f(-.24, 3.0), f(-.13, 3.05), f(-.13, 2.82), f(-.18, 2.8)], .015);
        T([f(.34, .3), f(.44, .55), f(.42, .8), f(.34, .78), f(.36, .64)], .013); T([f(.5, 3.75), f(.38, 4.3), f(.22, H - .62)], .013); }
        for (const [x, y, w, h] of [[.5, 4.35, .2, .62], [.5, .48, .11, .3]]) { const P = [], q = a + x * d; g.set(M.GLASS, .4); const b = g.count, V = (u, v) => { const [p] = onTower(c, [[q + u / R, y + v]], .012); return p; }; g.v(V(0, 0), [Math.sin(q), 0, Math.cos(q)], [0, 0, 3], 0); for (let j = 0; j < 12; j++) { const t = j / 12 * TAU, u = Math.sin(t) * w * (.55 + .45 * Math.abs(Math.sin(t))), v = Math.cos(t) * h * .5; g.v(V(u, v), [Math.sin(q), 0, Math.cos(q)], [u / w, v / h, 3], 0); P.push([q + u / R, y + v]); } for (let j = 0; j < 12; j++) g.tri(b, b + 1 + (j + 1) % 12, b + 1 + j); g.set(M.METAL, .5); g.tube(onTower(c, P, .012), .016, { seg: 4, sub: 2, closed: true }); }
      }
    },
    gateFill(g, c) { g.set(M.GLASS, .1); lightPane(g, { ...c.m.gate, w: c.m.gate.w + .1, z: -.25, flag: 0 }); },
    gateTrim(g, c, s) {
      const z = c.m.gate; g.set(M.TRIM, .5); K.arch(g, { ...z, tw: .15, td: .14, len: .3, z: -.17, seed: 4 }); g.set(M.METAL, .5); K.mould(g, { shape: 'pointed', w: 1.98, h: 3.72, tw: .07, td: .07, z: .01 }); K.mould(g, { ...z, w: z.w + .3, h: z.h + .15, tw: .045, td: .06, z: -.12 }); g.set(M.TRIM, .8); K.mould(g, { shape: 'pointed', w: 2.14, h: 3.86, tw: .12, td: .1 });
      g.set(M.GLASS, .5); lightPane(g, { shape: 'pointed', w: 1.96, h: 3.7, z: -.14, flag: 2 });
      g.set(M.METAL, .5); for (const x of [-1, 1]) { stroke(g, [[x * 1.12, 2.6, .03], [x * 1.18, 3.0, .04], [x * .9, 3.45, .04], [x * .98, 3.72, .04], [x * 1.1, 3.6, .04]], .024); K.slab(g, .34, .1, .2, [x * 1.19, 2.3, .06]); K.slab(g, .34, .1, .2, [x * 1.19, 3.95, .06]); }
    },
    winTrim(g, c) {
      const z = c.m.win; g.set(M.TRIM, .8); K.mould(g, { ...z, w: z.w + .04, h: z.h + .02, tw: .14, td: .12, r: .04 }); g.set(M.METAL, .5); K.mould(g, { ...z, tw: .04, td: .06, z: .0 }); K.mould(g, { ...z, w: z.w + .38, h: z.h + .22, tw: .04, td: .05 });
      g.set(M.TRIM, .7); K.slab(g, z.w + .5, .13, .22, [0, -.07, .06]); g.set(M.METAL, .5); K.slab(g, z.w + .4, .045, .06, [0, -.17, .05]);
      const hw = z.w / 2 - .475, hy = Math.min(1, z.h / 1.5); if (z.h > .85 && z.shape !== 'circle') for (const s of [-1, 1]) stroke(g, [[.72, .05], [.78, .7], [.7, 1.25], [.86, 1.65], [.98, 1.5], [.9, 1.42]].map(([x, y]) => [s * (x + hw), y * hy, .03]), .022);
      stroke(g, [[-.26, z.h + .32, .03], [0, z.h + .16, .04], [.26, z.h + .32, .03]], .024);
    },
    winFill(g, c) { const z = c.m.win; g.set(M.GLASS, .5); lightPane(g, { ...z, z: c.t / 2 - .07, flag: 1 }); g.with({ r: [0, PI, 0] }, q => lightPane(q, { ...z, z: c.t / 2 - .07, flag: 1 })); },
    wallDeco(g, c) {
      const { h, t, runs, ops } = c; for (const s of [1, -1]) for (const [a, b] of runs) {
        const x0 = a + .75, x1 = b - .35, F = (P, r) => { g.set(M.METAL, .5); stroke(g, P.map(([x, y]) => [x, y, s * (t / 2 + .015)]), r); }; if (x1 - x0 < 1) continue;
        F([[x0, .35], [x0 + .02, 1.6], [x0, h - .75], [x0 + .1, h - .55], [(x0 + x1) / 2, h - .52], [x1 - .1, h - .55], [x1, h - .75], [x1 - .02, 1.6], [x1, .35]], .022);
        const W = ops.filter(o => o.kind === 'window' && o.u > a && o.u < b).map(o => o.u);
        if (s > 0) for (const x of [x0 + .28, x1 - .3]) if (!W.some(u => Math.abs(u - x) < .85)) { const d = x < (x0 + x1) / 2 ? 1 : -1; g.with({ p: [x - d * .12, .5, t / 2 + .05], r: [-.0, 0, -d * .1] }, q => feather(q, 1.05, 2.5, { bend: .02, tint: .4 })); }
      }
    },
    spans(g, c) { const { L, w } = c; DEFAULT.spans(g, c); for (const s of [1, -1]) { g.set(M.D, .5); g.with({ p: [s * (w * .43 + .03), -.2, L / 2], r: [0, s * PI / 2, 0] }, q => q.box(L - .3, .3, .05, { r: .015, loc: [0, 0, 0] })); } g.set(M.METAL, .5); c.eachArch((zc, r, sy, hh) => { for (const s of [1, -1]) g.with({ p: [s * (w * .43 + .07), sy, zc], r: [0, s * PI / 2, 0] }, q => stroke(q, Array.from({ length: 13 }, (_, i) => { const a = i / 12 * PI; return [Math.cos(a) * (r + .16), Math.sin(a) * (hh + .12), 0]; }), .03)); }); },
    rails(g, c) {
      const { L, w } = c, z0 = -.05, z1 = L - .05, zs = [z0 + .12, ...c.piers, z1 - .12], h = .44; for (const s of [1, -1]) { const x = s * (w / 2 - .09);
        for (const z of zs) { g.set(M.TRIM, .8); K.slab(g, .24, h + .2, .24, [x, (h + .2) / 2 - .02, z], { r: .04, seed: z }); g.set(M.TRIM, .9); K.slab(g, .31, .07, .31, [x, h + .2, z]); g.set(M.METAL, .5); g.with({ p: [x, h + .33, z] }, q => q.ball(.09, { seg: 9 })); }
        for (let i = 0; i < zs.length - 1; i++) { const a = zs[i] + .12, b = zs[i + 1] - .12, l = b - a; g.set(M.METAL, .5); g.tube([[x, h + .03, a], [x, h + .03, b]], .034, { seg: 6, sub: 1 }); g.tube([[x, .09, a], [x, .09, b]], .026, { seg: 5, sub: 1 }); g.set(M.B, .5); const n = Math.max(1, Math.round(l / .52)); const v0 = g.count; for (const q of [0, 1]) for (const y of [.09, h + .03]) g.v([x, y, mix(a, b, q)], [s, 0, 0], [q * n, y === .09 ? 0 : 1, 0]); s > 0 ? g.quad(v0, v0 + 1, v0 + 3, v0 + 2) : g.quad(v0, v0 + 2, v0 + 3, v0 + 1); } }
    },
    // buildings: cream halls under gilt-seamed copper
    gable(g, c, o) { bellRoof(g, o); }, ridge: null, dormer(g, c, x) { DEFAULT.dormer(g, { ...c, D: c.D * 1.2, H: c.H + .12 }, x); }, crocket(g, c, p, i) { if (i % 2) return; g.set(M.METAL, .5); const [x, y, z] = p; stroke(g, [[x, y - .08, z + .16], [x, y + .1, z + .06], [x, y + .14, z - .08], [x, y + .04, z - .1]], .03); },
    door(g, c) {
      const z = c.m.gate, a = z.w / 2, top = Math.min(z.h + .42, (c.H ?? 9) - .3); g.set(M.TRIM, .85); K.mould(g, { ...z, w: z.w + .04, h: z.h + .02, tw: .15, td: .14, r: .04 }); g.set(M.METAL, .5); K.mould(g, { ...z, tw: .045, td: .07 }); K.mould(g, { ...z, w: z.w + .34, h: z.h + .17, tw: .04, td: .06 });
      for (const s of [-1, 1]) stroke(g, [[a + .32, .08], [a + .36, z.h * .45], [a + .27, z.h * .72], [a + .4, z.h * .98], [a + .54, z.h * .9], [a + .46, z.h * .82]].map(([x, y]) => [s * x, y, .04]), .026); stroke(g, [[-.34, top, .04], [-.14, top - .15, .05], [0, top - .02, .05], [.14, top - .15, .05], [.34, top, .04]], .024);
      DEFAULT.door(g, { ...c, k: Object.assign(Object.create(c.k), { gateTrim: null }) });
    },
    leanRoof(g, c) {
      const { W, D, H, rise } = c, X = W / 2 + .18, V = bell(D, .3, rise - .12, 12).map(([z, h]) => [z - D / 2, H + h]), e = V[0]; shell(g, V, -X, X, M.C); g.set(M.TRIM, .7); g.with({ p: [0, e[1] - .06, e[0] - .06] }, q => q.box(X * 2 - .04, .09, .16, { r: .02 })); g.set(M.METAL, .5); g.tube([[-X, e[1] - .01, e[0]], [X, e[1] - .01, e[0]]], .045, { seg: 6, sub: 1 });
      for (const s of [1, -1]) { g.with({ p: [s * (W / 2), 0, 0], r: [0, s * PI / 2, 0] }, q => { const A = V.map(([z, h]) => [-s * z, h]); q.set(M.TRIM, .75); q.extrude([...A.slice(2).map(([z, h]) => [z, h - .03]), [s * D / 2, H + rise - .16], [-s * (D / 2 - .03), H - .1]], .1, { bevel: .01, bs: 1 }); verge(q, A, .2); }); }
      const n = Math.max(3, Math.round(X * 2 / .82)); g.set(M.METAL, .5); for (let i = 1; i < n; i++) g.tube(V.map(([z, h]) => [mix(-X, X, i / n), h + .008, z]), .02, { seg: 4, raw: true, cap: false }); crest(g, -X + .05, X - .05, V[V.length - 1][1] + .02, .24, -D / 2 + .06); c.k.chimney(g, c, [W * .28, H + rise * .4, -D * .1], rise * .7 + .8);
    },
    chimney(g, c, p, h) { g.with({ p }, q => { q.set(M.TRIM, .6); q.lathe(K.fillet([[.27, 0], [.2, h * .7], [.24, h - .06], [.24, h]], .03, 2), { seg: 18, vy: true }); q.set(M.METAL, .5); collar(q, .21, h * .7, .06, .03); collar(q, .25, h - .02, .06, .03); q.set(M.ROOF, .5); q.lathe(K.sample(dome(.23, .62), 9).map(([r, y]) => [r, y + h]), { seg: 18, vy: true }); K.finial(q.set(M.METAL, .5) || q, [0, h + .56, 0], .5, .05, { prof: SPIRE }); }); },
    pinnacle(g, c, p, s) { const h = s * 1.5, pr = dome(s * .56, s * 1.7); g.with({ p }, q => { q.set(M.TRIM, .7); q.lathe(K.fillet([[s * .62, 0], [s * .5, h * .25], [s * .46, h * .8], [s * .6, h]], .04, 2), { seg: 20, vy: true }); q.set(M.METAL, .5); collar(q, s * .52, h * .2, .06, .03); collar(q, s * .6, h - .02, .1, .04); q.set(M.ROOF, .5); q.lathe(K.sample(pr, 12).map(([r, y]) => [r, y + h]), { seg: 20, vy: true }); q.set(M.METAL, .5); q.with({ p: [0, h, 0] }, w => ribs(w, pr, 6, .016, { t1: .97 })); K.finial(q, [0, h + s * 1.62, 0], s * 1.6, s * .15, { prof: SPIRE }); for (let i = 0; i < 4; i++) q.with({ r: [0, i * PI / 2 + PI / 4, 0] }, w => { w.set(M.GLASS, .4); w.with({ p: [0, h * .32, s * .47] }, v => lightPane(v, { shape: 'pointed', w: s * .42, h: h * .5, z: .03, flag: 1 })); }); }); },
    cliffOpt: { w: [1.3, 3.0], flare: .3, bevel: .05, drop: .12, jit: .05, out: .16, jz: .16, split: .45, round: .5 }, boulderOpt: null, turfOpt: { droop: .16, out: .1, drip: .8 },
    dress(g, c) {
      const { land, plan } = c; c.k.rimTufts(g, c, { s: .8, skip: .3 });
      K.scatter(land, .5, 1, (x, z, d, f, r) => { if (d > -.2 || f < .12 || c.onPath(x, z)) return; if (r() < .42) K.tuft(g, [x, land.top(x, z), z], r.range(.12, .26), 6, r); });
      K.scatter(land, 1.15, 2, (x, z, d, f, r, isl) => { if (isl || d > -.45 || f < .3 || f > 1.9 || c.onPath(x, z, .35)) return; const y = land.top(x, z), q = r(); if (q < .34) iris(g, [x, y, z], r.range(.75, 1.15), r, { size: .2, tint: .5 + r() * .4 }); else if (q < .56) K.bush(g, [x, y + .18, z], r.range(.24, .4), { R: r, leaf: .15 }); });
      plan.s.towers.forEach((t, i) => { const r = rng(i + 3), a = t.x <= plan.c[0] ? -1.25 : 2.1, q = plan.tr(t) * 1.2 + .42, x = t.x + Math.sin(a) * q, z = t.z + Math.cos(a) * q; if (land.d(x, z) < -.2 && !c.onPath(x, z, .3)) iris(g, [x, land.top(x, z), z], t.x <= plan.c[0] ? 1.75 : 1.25, r, { size: t.x <= plan.c[0] ? .42 : .28, tint: t.x <= plan.c[0] ? .1 : .7, leaves: 10 }); });
      // peacock feathers laid on the cliff
      for (const loop of land.rim(0, .3)) { const n = Math.round(loop.len / 4.6); for (let i = 0; i < n; i++) { const p = loop[Math.floor((i + .35) / n * loop.length)], r = rng(i * 7 + 2), s = r.sign(); if (c.onPath(p.x, p.z, .5)) continue; g.with({ p: [p.x + p.nx * .78, land.water + .25, p.z + p.nz * .78], r: [0, Math.atan2(p.nx, p.nz), 0] }, q => q.with({ r: [-.28, 0, s * r.range(.5, .9)] }, z => feather(z, 1.3, 2.7, { bend: -.12, tint: r() }))); } }
    },
  },
  glsl: {
    lib: LIB + ALIB + ASKY + SKY,
    cut: `float cutout(int m,vec3 l,float t){
 if(m==M_A){float x=abs(l.x)*2.,y=l.y;float e=length(vec2(l.x*2.*.62,(y-.80)*1.55*1.0));float w=max(.86*smoothstep(.02,.45,y)*smoothstep(1.0,.72,y)*.72,smoothstep(.36,.30,e)*1.);float br=abs(fract((y-x*.22)*19.)-.5)*2.;if(e<.29)return 1.;if(x<.035)return 1.;return w*(.5+.5*br)-x-(br>.4?0.:.45*smoothstep(.1,.5,x));}
 if(m==M_B){vec2 q=vec2(fract(l.x)-.5,(l.y-.5)*.92);float a=abs(length(q)-.3),b=abs(length(q-vec2(0.,.0))-.12),d=abs(abs(q.x)-abs(q.y)*.9);float r=min(a,min(b,d*.75));float c=min(length(vec2(abs(q.x)-.5,q.y))-.1,1.);return max(.052-r,-c);}
 if(m==M_GLASS&&l.z>1.5&&l.z<2.5){float hw=.76,sp=2.15-.62;float d=l.y>sp?length(vec2(l.x,l.y-sp)):abs(l.x);return d-hw;}
 return 1.;}`,
    sky: '',
    surface: `
vec3 cream(P p,inout S s,float joints){float n=fb(p.l.xy*.9+p.w.xz*.3);vec3 c=mix(${C('#e6d6bb')},${C('#f8f0e0')},smoothstep(.25,.7,n));vec4 b=bricks(p.l.xy,vec2(.7,.34),.6);float show=smoothstep(.44,.6,nz(p.l.xy*.7+3.))*joints;c=mix(c,${C('#b99a6c')},smoothstep(.022,.0,b.x)*show*.75);c=mix(c,${C('#e2c48c')},smoothstep(.66,.78,nz2(p.l.xy*.8+7.))*.3);s.h=b.x*show*.05;return c;}
void surface(P p,inout S s){vec3 w=p.w;float n=nz3(w*1.4,p.gn);s.rough=.8;
 if(p.m==M_WALL)s.alb=cream(p,s,1.);
 else if(p.m==M_TRIM){s.alb=mix(${C('#e9d9bd')},${C('#fcf5e6')},sat(p.tint*.5+n*.6));}
 else if(p.m==M_ROOF){float a=atan(p.gn.x,p.gn.z);float st=nz(vec2(a*3.,w.y*.7))*.6+nz2(vec2(a*9.,w.y*1.3))*.4;s.alb=mix(${C('#3b726f')},${C('#94bcaf')},smoothstep(.28,.7,st));s.alb=mix(s.alb,${C('#2c6266')},smoothstep(.62,.8,nz(vec2(a*5.+7.,w.y*1.1)))*.6);}
 else if(p.m==M_C){vec2 q=p.l.xy;float st=nz(vec2(q.x*2.1,q.y*.55))*.6+nz2(vec2(q.x*6.5,q.y*.9))*.4;s.alb=mix(${C('#3b726f')},${C('#94bcaf')},smoothstep(.28,.7,st));s.alb=mix(s.alb,${C('#2c6266')},smoothstep(.6,.8,nz(vec2(q.x*3.4+7.,q.y*.8)))*.6);s.alb=mix(s.alb,${C('#a9cbb9')},smoothstep(.55,.0,q.y)*.35);}
 else if(p.m==M_WOOD){float g=nz(vec2((w.x+w.z)*7.,w.y*.9));s.alb=mix(${C('#6d4a2f')},${C('#a47a50')},g);s.alb=mix(s.alb,${C('#4f6f62')},.25);s.ink=.6;}
 else if(p.m==M_E)s.alb=${C('#3a3228')};
 else if(p.m==M_METAL){s.alb=${C('#c1913f')};s.ink=.35;}
 else if(p.m==M_B||p.m==M_D){s.alb=${C('#c1913f')};s.ink=0.;if(p.m==M_D){vec2 q=vec2(fract(p.l.x*2.6)-.5,p.l.y*3.2);float r=min(abs(length(q)-.3),abs(length(q-vec2(sign(q.x)*.5,.0))-.2));float k=smoothstep(.09,.05,r)+smoothstep(.40,.44,abs(q.y));s.metal=sat(k);s.alb=${C('#f1e4c9')};}}
 else if(p.m==M_PATH){vec4 b=bricks(p.l.zx+vec2(0.,.1),vec2(.72,.46),.8);float st=p.gn.y>.6&&p.l.z!=0.?1.:0.;s.alb=mix(${C('#e4d3b7')},${C('#f9f0dd')},sat(b.y*.7+n*.4));s.alb=mix(s.alb,${C('#b79a71')},smoothstep(.028,.0,b.x)*.75*st);}
 else if(p.m==M_ROCK){vec2 q=p.l.xy+(nz22(p.l.xy*1.1)-.5)*.26;vec4 b=bricks(q,vec2(.62,.40),.95);float f=fb(tri2(w,p.gn)*1.1);s.alb=mix(${C('#d8c8a9')},${C('#fbf3e3')},sat(b.y*.7+f*.7-.1));s.alb=mix(s.alb,${C('#b0926a')},smoothstep(.026,.006,b.x)*.5*smoothstep(.3,.5,nz(q*1.7)));vec4 v=vec4(0,b.x*2.,0,0);s.alb=mix(s.alb,${C('#b9b487')},smoothstep(.55,.75,f+.25*smoothstep(-.8,.0,w.y))*.55);s.alb=mix(s.alb,${C('#7f8f80')},smoothstep(.35,.0,w.y-uWater)*.6);s.h=smoothstep(.0,.12,v.y)*.05;}
 else if(p.m==M_GROUND){float f=fb(w.xz*1.3);float cob=smoothstep(.56,.60,nz(w.xz*.62+4.)+.03*smoothstep(1.4,.4,-p.l.z));vec4 v=voro(w.xz*2.3);vec3 gr=mix(${C('#959f6c')},${C('#c9c69c')},smoothstep(.25,.75,f));gr=mix(gr,${C('#6f8463')},smoothstep(.6,.75,nz2(w.xz*2.1))*.6);vec3 st=mix(${C('#ddcdae')},${C('#f5ecd8')},hash12(v.zw));float pad=smoothstep(.05,.09,v.y);st=mix(st,${C('#8d8a5c')},smoothstep(.12,.07,v.y)*.6);s.alb=mix(gr,st,cob*pad*step(.5,p.gn.y));s.h=grain(w.xz*5.)*.02;s.ink=mix(.12,1.,smoothstep(-.4,-.1,p.l.z))*step(.5,p.gn.y)+step(p.gn.y,.5);}
 else if(p.m==M_LEAF){s.alb=mix(${C('#3f6a5c')},${C('#a4b27a')},sat(p.tint*.8+p.l.y*.2*step(.5,p.l.z)));if(p.l.z<1.5&&p.l.z>.5&&p.tint<.66)s.alb=mix(${C('#2f6258')},${C('#7fa184')},p.l.y);s.alb*=1.-.35*p.aux;s.n=normalize(mix(s.n,vec3(-.3,1.,.1),.6));s.ink=p.l.z<1.5?.15:.5;}
 else if(p.m==M_FLOWER){vec3 pu=mix(${C('#5d3f86')},${C('#9f86bf')},p.l.y);vec3 cr=mix(${C('#cbb3c9')},${C('#fbf4e8')},smoothstep(.1,.5,p.l.y));s.alb=p.tint<.4?(p.l.z>6.5?cr:mix(${C('#e9c670')},${C('#f3e6e6')},smoothstep(.1,.4,p.l.y))):pu;s.alb=mix(s.alb,${C('#7a5fa3')},p.tint<.4?smoothstep(.55,.95,p.l.y)*.6*step(p.l.z,6.5):0.);if(p.l.z<6.5)s.alb=mix(s.alb,${C('#f0c35a')},smoothstep(.3,.05,p.l.y)*smoothstep(.12,.05,abs(p.l.x)));s.n=normalize(mix(s.n,vec3(-.5,1.,-.2),.7));s.ink=.45;}
 else if(p.m==M_A){float x=abs(p.l.x)*2.,y=p.l.y;float e=length(vec2(p.l.x*2.*.62,(y-.80)*1.55));float br=abs(fract((y-x*.22)*19.)-.5)*2.;vec3 c=mix(${C('#3f5d50')},${C('#8a9a72')},br*.65+.2*y);c=mix(c,${C('#6f8464')},smoothstep(.33,.29,e));c=mix(c,${C('#4a6b57')},smoothstep(.26,.29,e)*smoothstep(.36,.31,e)*.6);c=mix(c,${C('#c89a45')},smoothstep(.25,.22,e));c=mix(c,${C('#8a5a2c')},smoothstep(.19,.16,e));float e2=length(vec2(p.l.x*2.*.7,(y-.785)*1.6));c=mix(c,${C('#2f9c98')},smoothstep(.15,.13,e2));c=mix(c,${C('#173a78')},smoothstep(.095,.075,e2));c=mix(c,${C('#e2cf9c')},smoothstep(.045,.02,x)*step(y,.62));s.alb=c;s.ink=.25;s.ao=1.;}
 else if(p.m==M_GLASS){vec2 q=p.l.xy;float z=p.l.z;
  if(z<.5){s.alb=${C('#3a3228')};}
  else if(z>2.5){s.alb=mix(${C('#3e8f88')},${C('#b9ddc6')},smoothstep(-.5,.5,q.y+(nz(w.xy*4.)-.5)));}
  else{ // peacock-tail glazing: petals fanning from the sill
   vec2 o=z>1.5?q-vec2(0.,1.45):q-vec2(0.,.12);float r=length(o),a=atan(o.x,o.y);float k=z>1.5?.62:.52;float ri=floor(r/k),na=4.+ri*3.;float u=a/PI*na+.5*mod(ri,2.);float id=floor(u);vec2 f=vec2(fract(u)-.5,fract(r/k)-.5);
   float pet=length(vec2(f.x*1.25,max(f.y,-.12)*1.05));float lead=min(min(abs(pet-.44)*k,(.5-abs(f.x))*r*PI/na),.5);lead=min(lead,abs(f.x)*r*PI/na+(f.y>.3?9.:0.)*.0+step(.0,f.y)*.05);
   float h=hash12(vec2(id,ri)+z*9.);vec3 c=h<.32?${C('#8ccbb8')}:h<.58?${C('#c3e2cb')}:h<.74?${C('#e6ecca')}:h<.88?${C('#eec06a')}:${C('#3f9b98')};if(pet>.44)c=mix(${C('#5fb0a4')},${C('#a7d3bf')},step(.5,fract(h*7.)));
   c*=.85+.4*nz(q*5.);float tr=1e3;if(z<1.5){tr=min(abs(q.x),max(abs(q.y-1.0),0.)+.0);}s.alb=c;s.emi=c*(z>1.5?.10:.18);float ld=smoothstep(.028,.012,min(lead,tr));s.alb=mix(s.alb,${C('#a87b30')},ld);s.emi*=1.-ld;}
  s.ink=.7;}
 else if(p.m==M_TRUNK)s.alb=${C('#7c6547')};
 else if(p.m==M_WATER){s.alb=vec3(1);s.ink=smoothstep(.9,1.4,toHz());}
}`,
    shade: ASHADE + `
float bell2(vec2 r,vec2 c,vec2 k){vec2 d=(r-c)*k;return exp(-dot(d,d));}
/// one smooth ring stroke on the level sets of q. dk: world width of one step. x line, y stroke body 0..1, z ring id
vec3 ringArc(vec2 w,float q,float dk,float f,float keep,float soft,float wd,float sd){float id=floor(q),e=abs(fract(q)-.5)*dk;float n=nz(w*f+vec2(5.7,3.1)*id+sd)*.72+nz(w*f*.6+floor(id*.5)*7.3+sd*3.)*.28;float T=smoothstep(keep,keep+soft,n),h=wd*T,aa=max(.012,fwidth(q)*dk*.75);return vec3(smoothstep(h+aa,max(h-aa,0.),e)*sat(h/aa*1.4),T,id);}
vec3 shade(P p,inout S s){
 if(p.m==M_WATER){vec2 w=p.w.xz,pg=pageQ(w),r=refq(pg);vec2 sh=shore(w);float fk=farK(),d=sh.y;
  vec2 sq=skyQ(gl_FragCoord.xy/uRes);float fs=farShore(sq.x)+(1.-fk)*1.2,fd=fs-sq.y;if(fd<0.)return bankCol(sq);
  vec2 u=camQ(w);vec3 pap=${C('#f1e7d5')}*(.97+.05*nz(w*2.));float gr=grain(w*3.6);
  // rings: distance to the rock, opening out as they travel. The ridge between two rocks is left clean
  float wd=d+(nz(w*.10+3.)-.5)*1.5*smoothstep(.8,5.,d);float q=2.9*log(1.+max(wd,0.)/1.3)-uTime*.03,dk=(1.3+max(wd,0.))/2.9;
  vec2 gx=vec2(shore(w+vec2(.3,0.)).y-shore(w-vec2(.3,0.)).y,shore(w+vec2(0.,.3)).y-shore(w-vec2(0.,.3)).y)/.6;float clean=smoothstep(.62,.88,length(gx));
  // sheet: bare paper top left and bottom right, the wash lapping over it in long smooth tongues
  float tng=(nz(vec2(pg.x*.085+.25*sin(pg.y*.4),pg.y*.21+3.))-.5)*1.1;float bare=max(smoothstep(.34,.0,r.x*.62+r.y*1.25-.02),smoothstep(.0,.30,r.x*.9+r.y*1.1-1.72));float v=1.-bare*1.25*(1.-fk)+tng*.55*(1.-fk);
  float vm=smoothstep(.300,.318,v)+(1.-smoothstep(.0,.012,abs(v-.215)-.030-.03*nz(u*vec2(.2,.5))))*.75*step(v,.300);
  // washes laid wet: big soft pools of tone, a few drying edges
  float n1=nz(w*.13+vec2(uTime*.004,2.))*.7+nz2(w*.31+6.)*.3,n2=nz(w*.21+11.)*.65+nz2(w*.55)*.35;
  float deep=.30+.16*smoothstep(.12,.5,r.y)+.42*bell2(r,vec2(.10,.94),vec2(2.9,4.2))+.20*bell2(r,vec2(.10,.50),vec2(4.6,7.))+.16*bell2(r,vec2(.92,.40),vec2(4.,7.))-.24*bell2(r,vec2(.90,.665),vec2(4.6,9.))-.26*bell2(r,vec2(.62,.95),vec2(4.6,6.))+.16*smoothstep(1.3,.0,d)+(n1-.5)*.62+(n2-.5)*.24;
  float qb=q*.5+.25,ib=floor(qb);deep+=(mix(hash11(ib-1.+40.),hash11(ib+40.),smoothstep(.0,.05,fract(qb)))-.5)*.13*smoothstep(.6,1.6,d)*smoothstep(17.,8.,d);deep-=.18*fk*smoothstep(6.,.3,fd);
  float lv=deep*5.5,lf=fract(lv);float dt=mix(deep,(floor(lv)+smoothstep(.0,.16,lf))/5.5+.08,.42);
  vec3 c=mix(${C('#c9d6c9')},${C('#abc3b9')},smoothstep(.04,.26,dt));c=mix(c,${C('#86a9a6')},smoothstep(.26,.46,dt));c=mix(c,${C('#638a90')},smoothstep(.46,.64,dt));c=mix(c,${C('#446a77')},smoothstep(.64,.82,dt));c=mix(c,${C('#2a4d5e')},smoothstep(.82,1.02,dt));
  c*=1.-.10*smoothstep(.12,.0,lf)*smoothstep(.42,.6,n2);c*=.94+.07*nz(w*2.6)+.11*(gr-.5)+.06*(nz2(w*7.)-.5);
  // cast shadow: a navy glaze with a wet edge
  float shd=smoothstep(.32,.62,1.-p.sh);c=mix(c,mix(${C('#3f6076')},${C('#2a475e')},smoothstep(.35,.65,n2)),shd*.86);
  c=mix(pap,c*(1.-.14*smoothstep(.350,.305,v)),sat(vm));
  // the castle stands on its own likeness, broken into soft level slices
  float yy=gl_FragCoord.y/uRes.y*uView.z,xx=gl_FragCoord.x/uRes.y*uView.z;vec2 off=vec2((nz(vec2(yy*1.15,uTime*.10))-.5)*.013+.0016*sin(yy*8.5+uTime*.7),0.);vec3 m=mirror(off),bg=mix(${C('#e9dfca')},${C('#8fb5b2')},sqrt(max(-p.rd.y,0.)));
  float hasr=smoothstep(.03,.10,length(m-bg))*smoothstep(13.,2.,d);float cut=smoothstep(.36,.56,nz(vec2(xx*.22+3.,yy*2.3+uTime*.035))*.75+.25*nz2(vec2(xx*.6,yy*5.)));
  vec3 rf=mix(c*vec3(.34,.46,.50)+${C('#1f4656')}*.45,m*vec3(.80,.74,.62),.14+.42*cut);c=mix(c,rf,hasr*mix(.90,.62,smoothstep(1.,8.,d)));
  c=mix(c,c*vec3(.40,.54,.60),smoothstep(.55,.0,sh.x)*.7);
  // light of the sunburst broken over the far water
  float sx=wrap96(sq.x-${f1(SUN[0])});float gl=nz(vec2(sq.x*1.5,sq.y*7.+uTime*.05))*.6+nz2(vec2(sq.x*3.3,sq.y*13.))*.4;float col=exp(-sx*sx/(5.+2.2*fd))*smoothstep(7.,.2,fd)*fk;c=mix(c,${C('#f3e3b4')},col*.55);
  // cream lines: a close family at the rock, long thin arcs further out
  float far=smoothstep(.2,3.,fd+(1.-fk)*4.);vec3 l0=ringArc(w,d/.30,.30,.16,.43,.24,.044,2.);vec3 l1=ringArc(w,q*1.5,dk/1.5,.085,.45,.24,.072,11.),l2=ringArc(w,q*1.5+.37,dk/1.5,.10,.49,.20,.030,23.),l3=ringArc(w,q*.75+.2,dk/.75,.075,.50,.18,.24,31.);
  float ring=l0.x*smoothstep(1.9,.9,d)*.9;ring=max(ring,max(l1.x,l2.x*.8)*smoothstep(.9,1.7,d)*smoothstep(19.,11.,d)*clean*far);
  c=mix(c,mix(c,${C('#d5e3da')},.36),l3.x*smoothstep(1.2,2.4,d)*smoothstep(17.,9.,d)*clean*far*(1.-.5*shd)*sat(vm));
  float wl=smoothstep(.055,.02,abs(sh.x-.09-.05*nz(w*.8+uTime*.04)))*smoothstep(.36,.52,nz(w*.55+4.));
  c=mix(c,mix(${C('#e6ece0')},${C('#a9c4c4')},shd*.6+.35*hasr),sat(max(ring,wl))*.90*sat(vm+.3));
  // gold leaf: one torn sheet upper left, elsewhere slivers riding on the rings
  float an=max(max(bell2(r,vec2(.96,.17),vec2(6.,15.)),bell2(r,vec2(.94,.32),vec2(6.,15.))),max(bell2(r,vec2(.93,.585),vec2(6.,18.)),bell2(r,vec2(.05,.17),vec2(7.,22.))));an=max(an,max(bell2(r,vec2(.27,.93),vec2(7.,10.)),bell2(r,vec2(.43,.85),vec2(10.,20.))));
  vec3 g1=ringArc(w,q*1.2+.6,dk/1.2,.30,.735-.27*an,.10,.10+.22*an,47.),g2=ringArc(w,q*2.6+.1,dk/2.6,.62,.70-.16*an,.10,.045+.03*an,59.);
  float gm=max(g1.x,g2.x*step(.0,v-.3))*smoothstep(.7,1.4,d)*smoothstep(26.,14.,d);
  vec2 gp=vec2(u.x*.15+u.y*.16,u.y*.74);float pt=nz(gp+3.)*.52+nz(vec2(u.x*.27+u.y*.3,u.y*1.7)+vec2(1.,8.))*.33+nz2(vec2(u.x*.5,u.y*3.2))*.15,at=max(bell2(r,vec2(.255,.195),vec2(5.6,11.5)),.80*bell2(r,vec2(.36,.17),vec2(5.,24.)));gm=max(gm,smoothstep(.0,.018,pt+at*.36-.74));
  gm=max(gm,smoothstep(.62,.66,gl+.24*col-.10)*col*1.2);c=mix(c,goldLeaf(w)*1.06,sat(gm)*smoothstep(.08,.24,grain(w*3.)+gm*.3)*(1.-.35*shd));
  // the far bank stands in its own wash
  c=mix(c,${C('#5f8f8c')},fk*smoothstep(.55,.0,fd+.3*(nz(vec2(sq.x*2.,sq.y*5.))-.5))*.55);c=mix(c,${C('#e9efe0')},fk*smoothstep(.05,.02,abs(fd-.07))*.7);return c;}
 if(p.m==M_METAL||p.m==M_B||(p.m==M_D&&s.metal>.5))return giltShade(p,s);
 bool rk=p.m==M_ROCK;return washShade(p,s,vec3(1.03,1.01,.965),rk?vec3(.62,.57,.52):vec3(.74,.665,.58),rk?.2:.42);}`,
    finish: `${INK}
vec3 finish(vec2 uv){vec3 c=sample_(uv);c=inkSoft(c,uv,${S('#654422')},1.0,.95,.36,.4);c=deckle(c,uv,.10);return contrast(satu(c,1.02),1.03,.55);}`,
  },
});
