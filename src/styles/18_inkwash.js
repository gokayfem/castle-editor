import { C, S } from '../render/common.glsl.js';
import { defineStyle, DEFAULT } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { LIB } from './_glsl.js';
import { plankDeck, postRail, trestle, wallFeet, SKYKIT } from './_e_lib.js';
const { M, TAU, PI } = K;

/** Thistle: jagged basal leaves and a few stems that end in a green bulb with a purple brush. */
function thistle(g, p, h, R) {
  K.tuft(g, p, h * .5, 9, R, { w: .1 });
  const n = 3 + Math.floor(R() * 2); for (let i = 0; i < n; i++) {
    const a = i / n * TAU + R.range(-.4, .4), k = h * R.range(.12, .34), hh = h * R.range(.7, 1.08), e = [p[0] + Math.sin(a) * k, p[1] + hh, p[2] + Math.cos(a) * k], m = [p[0] + Math.sin(a) * k * .3, p[1] + hh * .5, p[2] + Math.cos(a) * k * .3]; g.set(M.LEAF, .2, .2, 0); g.tube([p, m, e], .022, { seg: 4, sub: 3 });
    for (let j = 0; j < 4; j++) { const t = .2 + j * .17, b = R() * TAU; g.set(M.LEAF, R(), .1, 0); g.with({ p: [K.mix(p[0], e[0], t), p[1] + hh * t, K.mix(p[2], e[2], t)], r: [1.0, b, 0] }, q => q.leaf(.07, h * .2, { bend: .6, cup: .2, nv: 3, nu: 2, id: 2 })); }
    const r = .075 + h * .035; g.set(M.LEAF, .15, .3, 0); g.with({ p: e }, q => q.ball(r, { seg: 8, noise: .3, freq: 6, s: [1, 1.05, 1] })); g.set(M.FLOWER, R()); g.with({ p: [e[0], e[1] + r * .7, e[2]] }, q => q.lathe([[r * .55, 0], [r * 1.0, r * .8], [r * 1.15, r * 1.35], [r * .4, r * 1.25], [.01, r * 1.1]], { seg: 9 })); K.tuft(g, [e[0], e[1] + r * .7, e[2]], r * 1.9, 7, R, { mat: M.FLOWER, w: .03 });
  }
}
/** Ivy that climbs a cylinder: a few wandering strands with paired leaves. */
function climb(g, a0, r, y0, h, R, n = 4) {
  for (let s = 0; s < n; s++) { let a = a0 + R.range(-.42, .42); const H = h * R.range(.5, 1), w = R.range(-.12, .12), P = []; for (let y = 0; y <= H; y += .1) { a += R.range(-.05, .05) + w * .06; const q = r(y0 + y) + .02; P.push([Math.sin(a) * q, y0 + y, Math.cos(a) * q]); K.ivy(g, y < H * .5 ? 4 : 2, () => ({ p: [Math.sin(a + R.range(-.09, .09) * (1.3 - y / H)) * (q + .03), y0 + y + R.range(-.06, .06), Math.cos(a + R.range(-.09, .09) * (1.3 - y / H)) * (q + .03)], r: [0, a, 0] }), { R, leaf: .125, id: 4 }); } if (P.length > 3) { g.set(M.TRUNK, .4); g.tube(P.filter((_, i) => i % 3 === 0), .016, { seg: 4, sub: 2 }); } }
}

export default defineStyle({
  id: 'inkwash', n: 18, name: 'Ink and watercolour', blurb: 'Loose washes that dry with dark edges on cold-pressed paper, held by a fine black pen line.', accent: '#e07a3c', chrome: { bg: '#f5f0e5', ink: '#3a3431', hi: '#b8552f' },
  sun: { az: -120, el: 44, color: '#fff6e6', int: 1, soft: .0008 }, amb: { sky: '#ffffff', gnd: '#ffffff', k: 1 }, exposure: 1, tone: 'none',
  post: { ao: { r: .55, k: .8, tint: '#3a3634' }, mirror: true, bloom: 0, paint: { r: 1.0, stretch: 1.1, sharp: 300 } },
  land: { rough: .12, dome: .1 },
  metrics: { roofH: 3.0, gate: { w: 1.5, h: 2.5 }, win: { w: 1.06, h: 1.8 }, slit: { w: .17, h: .72, shape: 'round' }, bridgeW: 1.85 },
  kit: {
    prof: t => 1 + .2 * (1 - K.clamp(t / .42)) ** 2 - .05 * K.smooth(.2, 1, t), drumH: 1.22, drumN: 8, drumShape: 'rect', drumR: .84, roofFlare: .4, roofRows: 13, tileW: .3, eave: 1.1, tileOpt: { shape: 'square', lift: .04, jit: .22, thick: .03 }, merlonH: .34, merlonN: 12, ringH: .5, ringOut: 1.2, wallMerlonH: .32, merlonGap: .78,
    cliffOpt: { w: [.42, 1.05], flare: .42, bevel: .03, drop: .55, split: .75, jit: .17, round: .2, out: .2, jz: .6, fit: 1.3, y0: -.17 }, boulderOpt: { density: .12, s: [.4, .75], out: .42, bevel: .05, round: .25, planes: 11 },
    turfOpt: { droop: .3, out: .18, drip: 1.6 }, niche: null, stringcourse: false, corbelN: 24, pilasters: false,
    corbels(g, c) { const { R, H, k } = c, r = R * k.prof(1, 0, c), ro = R * k.ringOut, d = ro - r, n = k.corbelN; g.set(M.WALL, .3); g.lathe([[r - .02, H - .36], [r + .02, H - .1], [ro - .04, H - .02]], { seg: 40, vy: true }); K.ring(g, n, r, H - .2, (q, i) => { q.set(M.TRIM, K.hash(i, 3)); q.with({ p: [0, 0, d * .5] }, z => z.box(TAU * r / n * .46, .36, d + .05, { r: .03, seed: i, warp: s => { const t = K.clamp((s[1] + .18) / .28); s[2] = (s[2] + d * .5) * (.3 + .7 * t) - d * .5; } })); }); },
    merlon(g, w, h, d, c, i) { g.with({ p: [0, h / 2 - .02, 0] }, q => q.box(w * 1.12, h, d, { r: .025, jit: .014, seed: i * 2.1 })); },
    brackets(g, L, y, z, n) { for (let i = 0; i < n; i++) { g.set(M.TRIM, K.hash(i, 13)); K.slab(g, .15, .24, .15, [-L / 2 + (i + .5) * L / n, y, z + .05], { r: .02, seed: i }); } },
    wallDeco(g, c) {
      for (const [a, b] of c.runs) for (const s of [1, -1]) g.with({ p: [(a + b) / 2, 0, 0], r: [0, s < 0 ? PI : 0, 0] }, q => c.k.brackets(q, b - a, c.h - .46, c.t / 2, Math.round((b - a) / .42)));
      const R = c.rng; if (c.seed % 2) for (const s of [1, -1]) K.ivy(g, 230, () => { const u = c.x1 - .1 - R() ** 1.7 * 2.1, top = 1.9 * (1 - (c.x1 - u) / 2.4) + .3; return { p: [u, R() * top, s * (c.t / 2 + .04 + R() * .08)], r: [0, s < 0 ? PI : 0, 0] }; }, { R, leaf: .15, id: 4 });
    },
    gateDeco(g, c, o) { const m = c.m; for (const s of [1, -1]) { g.set(M.TRIM, .5); K.slab(g, m.gateW * .98, .12, .12, [o.u, m.gateH - .4, s * (m.gateT / 2 + .03)], {}); } },
    towerDeco(g, c) { const R = c.rng, r = y => c.R * c.k.prof(K.clamp(y / c.H), 0, c); climb(g, c.idx % 2 ? .1 : -.35, r, -.05, 2.3, R, 6); climb(g, c.idx % 2 ? 2.6 : 2.2, r, -.05, 1.8, R, 4); },
    finial(g, c) { const y = c.H + c.k.drumH + c.m.roofH * c.kk; g.set(M.METAL, .4); g.lathe([[.21, y - .5], [.05, y + .02], [.03, y + .1]].map(([a, b]) => [a, b]), { seg: 14 }); K.finial(g, [0, y + .06, 0], .26, .075, { prof: [[.5, 0], [1, .3], [.9, .55], [.3, .75], [.02, 1]] }); }, flag: null,
    landing(g, c) { const R = K.rng(c.seed + 5); for (let i = 0; i < 12; i++) { g.set(M.PATH, R()); g.with({ p: [((i % 3) - 1) * .54 + R.range(-.1, .1), .02, c.L + .4 + Math.floor(i / 3) * .46 + R.range(-.08, .08)], r: [0, R() * 3, 0] }, q => q.stone(R.range(.26, .34), .07, R.range(.22, .3), { planes: 11, seed: i, round: .3 })); } },
    spans(g, c) { trestle(g, c, { curved: true, foot: -1.3 }); }, deck(g, c) { g.set(M.PATH, .5); g.with({ p: [0, -.02, -.95] }, q => q.box(c.w * .9, .13, 2.1, { r: .03, loc: [0, 0, -1] })); plankDeck(g, c, { pitch: .31 }); }, rails(g, c) { postRail(g, c, { h: .62, t: .2, step: 2.3, bars: [.88], down: .4 }); },
    rimTufts(g, c) { const R = K.rng(31); for (const loop of c.land.rim(0, .3)) for (const p of loop) if (R() < .75) K.tuft(g, [p.x - p.nx * R.range(-.05, .2), c.land.top(p.x, p.z, 0) - .02, p.z - p.nz * R.range(-.05, .2)], R.range(.12, .26), 5, R, { w: .045 }); },
    dress(g, c) {
      const { land, plan } = c; c.k.rimTufts(g, c);
      K.scatter(land, .8, 4, (x, z, d, f, r) => { if (d > -.25 || f < .15 || c.onPath(x, z, .05)) return; if (r() < .42) K.tuft(g, [x, land.top(x, z), z], r.range(.16, .34), 6, r, { w: .045 }); });
      wallFeet(c, .55, 3, (u, f, R) => { const p = f.at(u, 0, f.t / 2 + R.range(.12, .34)), s = R.range(.16, .3); if (R() < .8 && !c.onPath(p[0], p[2], .1)) K.bush(g, [p[0], land.top(p[0], p[2]) + s * .4, p[2]], s, { R, leaf: .16, soft: .5, id: 4 }); });
      for (const t of plan.s.towers) { const R = K.rng(+t.id.slice(1) + 4), n = 13; for (let i = 0; i < n; i++) { const a = i / n * TAU + R.range(-.2, .2), r = plan.tr(t) * 1.2 + R.range(.08, .3), x = t.x + Math.sin(a) * r, z = t.z + Math.cos(a) * r, s = R.range(.14, .26); if (land.foot(x, z) < .05 || land.d(x, z) > -.3 || c.onPath(x, z, .1)) continue; if (R() < .45) K.bush(g, [x, land.top(x, z) + s * .4, z], s, { R, leaf: .15, soft: .5, id: 4 }); else K.tuft(g, [x, land.top(x, z), z], R.range(.24, .5), 8, R, { w: .06 }); }
        const a = -1.75, r = plan.tr(t) * 1.2 + .5, x = t.x + Math.sin(a) * r, z = t.z + Math.cos(a) * r; if (land.d(x, z) < -.25 && land.foot(x, z) > .1) thistle(g, [x, land.top(x, z), z], 1.25, R); }
      K.scatter(land, 1.7, 12, (x, z, d, f, r, isl) => { if (d > -.35 || f < .5 || c.onPath(x, z, .3) || r() < (isl ? .45 : .8)) return; thistle(g, [x, land.top(x, z), z], r.range(.55, 1.15), r); });
    },
  },
  glsl: {
    // Drying-edge pigment, backrun and cold-pressed grain follow print/07, print/08 and print/10 of gokayfem/glsl-studies.
    lib: LIB + SKYKIT + `
const vec3 PAPER=${C('#fdf7eb')};
/// pigment multiplies the light that comes back through the paper. k: density
vec3 glaze(vec3 c,vec3 ink,float k){return c*mix(vec3(1),ink/PAPER,k);}
/// one wash: d is signed distance inside. x coverage, y dark rim left by drying
vec2 wash(float d,float soft){float k=smoothstep(0.,soft,d);return vec2(k,smoothstep(0.,soft,d)*exp(-max(d,0.)*9.));}
float ink(float d,float w,float px){return 1.-smoothstep(w,w+px*1.1,d);}
/// pen hatching along x, spacing s, broken and tapered by noise
float hatch(vec2 p,float s,float px){float r=p.x/s;float id=floor(r);float x=abs(fract(r)-.5+(nz(vec2(p.y*1.3,id*3.7))-.5)*.35)*s;return ink(x,.004,px)*smoothstep(.36,.52,nz(vec2(id*5.3,p.y*.9)));}`,
    sky: `// bare warm paper, broken pen clouds with pale blue blots, violet hills laid in wet, an olive shore
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5)return PAPER;vec2 q=skyQ(uv),w=q+(vec2(nz(q*.8333),nz2(q*.8333))-.5)*.45;float y=q.y,px=uView.z/uRes.y;vec3 c=PAPER;float n1=nz(q*vec2(.5,.8)+3.),n2=nz2(q*vec2(2.,2.6)+7.),n3=nz(q*5.);
 for(int k=0;k<2;k++){vec4 u=k==0?cumuli(w+vec2(uTime*.012,0.),12.,4.,vec4(3.4,1.6,6.4,2.2)):cumuli(w+vec2(uTime*.02,0.),19.2,6.,vec4(6.0,3.4,11.,5.4));if(u.z<-.14)continue;
  float in_=smoothstep(-.06,.05,u.z),lo=dot(u.xy,vec2(.45,-.8));vec2 k1=wash(u.z-.12+(n1-.5)*2.2+lo*.7-.25*u.w,.30);c=glaze(c,mix(${C('#cfd9e2')},${C('#e2e2e4')},smoothstep(.35,.6,n2)),k1.x*in_*(k==0?.75:.85));c=glaze(c,${C('#d3dbe2')},k1.y*in_*.6);
  float lift=smoothstep(.42,.56,nz(q*vec2(.6667,.9)+float(k)*5.));c=glaze(c,${C('#6d6964')},ink(abs(u.z),.004,px*.8)*lift*step(.35,u.w+.4*n1)*.75);}
 // hills: each layer a separate wash that pools dark along its lower and outer edge
 for(int k=0;k<4;k++){float f=float(k),h=(k==0?2.65:k==1?1.75:k==2?1.05:.42)+(k==0?1.1:k==1?1.75:k==2?1.0:.34)*ridge(q.x+f*13.,.6+f*1.9)+(n2-.5)*.10;float d=h-y;vec2 v=wash(d,k==0?.10:.05);
  vec3 t=k==0?mix(${C('#d3d3dc')},${C('#bdbfd0')},n1):k==1?mix(${C('#b7a9c4')},${C('#cfc3cf')},smoothstep(.35,.62,n1)):k==2?mix(${C('#a88aa8')},${C('#c9b3bd')},smoothstep(.38,.6,nz(q*vec2(.8333,1.6)+11.))):mix(${C('#c3b98f')},${C('#a9a57c')},smoothstep(.4,.6,n2));
  t=mix(t,PAPER,smoothstep(.62,.0,y)*(k<3?.55:0.));t*=1.+.10*(n3-.5);float bl=smoothstep(.50,.515,n1+.3*(n3-.5))*exp(-max(n1-.5,0.)*20.);c=mix(c,t,v.x*.96);c=glaze(c,t,v.y*(k==0?.35:.6)+bl*v.x*.28);
  float lift=smoothstep(.40,.55,nz(vec2(q.x*.8333,f*7.+2.)));c=mix(c,${C('#4b4248')},ink(abs(d+(n3-.5)*.03),.004+.004*n2,px*.8)*lift*(k==0?.22:k==3?.75:.50));}
 vec4 tr=trees(q-vec2((n1-.5)*.8,.18+.12*n1),1.0,.40,6.);if(tr.x>-.1){float on=smoothstep(-.02,.05,tr.x+(n3-.5)*.16);float L=dot(tr.yz,vec2(-.5,.8))+(n2-.5)*.9;c=mix(c,L>.1?mix(${C('#b9b48a')},${C('#cfc8a2')},n1):mix(${C('#77785a')},${C('#8f8f6c')},n2),on*.92);c=mix(c,${C('#4a4640')},ink(abs(tr.x+(n3-.5)*.14),.004,px*.8)*smoothstep(.4,.5,n2)*.7);}
 float st=.05+.05*nz(vec2(q.x*1.5,3.));c=mix(c,mix(${C('#8f8a80')},${C('#6f7276')},n1),(1.-smoothstep(st,st+px*1.5,y))*smoothstep(.40,.56,nz(vec2(q.x*.8333,5.)))*.55);return mix(PAPER,c,skyIn());}`,
    surface: `
vec3 stone(P p,inout S s,vec2 sz){vec2 l=vec2(p.l.x+p.l.z,p.l.y);l+=(vec2(nz(l*2.3),nz2(l*2.3))-.5)*.10;float big=step(p.w.y,.95)*step(-.1,p.w.y);if(big>.5)sz=vec2(.62,.38);vec4 b=bricks(l,sz,.95);float n=nz(p.l.xy*1.7+3.),m=nz2(p.l.xy*4.3);
 float h1=fract(b.y*7.31),h2=fract(b.y*23.7);vec3 c=mix(${C('#d3c5b1')},${C('#eadfce')},h1);c=mix(c,${C('#cfa678')},step(.89,h2)*.62);c=mix(c,${C('#bdb6b2')},step(h2,.20)*.65);c=mix(c,PAPER,step(.9,h1)*.6);
 c*=.93+.13*m;c=mix(c,c*vec3(.74,.71,.70),smoothstep(.56,.60,n)*.35);c=mix(c,c*vec3(.80,.77,.74),smoothstep(.05,.02,b.x)*.5);
 float pen=ink(b.x,.004+.005*nz2(l*3.),p.px*.8)*smoothstep(.42,.58,nz(l*1.5+9.)+.28*big);return mix(c,c*${C('#5a4c44')},pen*.80);}
void surface(P p,inout S s){vec3 w=p.w;float n=nz3(w*1.3,p.gn),m=nz3(w*4.1+5.,p.gn);
 if(p.m==M_WALL){s.alb=stone(p,s,vec2(.50,.29));}
 else if(p.m==M_TRIM){s.alb=mix(${C('#bcb2a6')},${C('#d9cebf')},sat(p.tint*.6+n*.5-.1));s.alb*=.88+.2*m;}
 else if(p.m==M_ROOF){s.alb=mix(${C('#c66f44')},${C('#dc9466')},sat(p.tint*.7+n*.5-.15));s.alb=mix(s.alb,${C('#b4552f')},smoothstep(.62,.8,m)*.55);s.alb=mix(s.alb,${C('#efc7a6')},step(.90,p.tint)*.4);float tl=max(1.-smoothstep(.07,.13,p.l.y),smoothstep(.86,.95,abs(p.l.x))*step(p.l.y,.72));s.alb*=mix(vec3(1),vec3(.34,.22,.20),tl*smoothstep(.25,.45,nz(w.xz*2.+w.y*3.)+.12));}
 else if(p.m==M_WOOD){float g=grain(vec2(p.l.x*2.+p.tint*7.,p.l.y*9.+p.l.z*2.));s.alb=mix(${C('#b08a6a')},${C('#dcc2a6')},sat(p.tint*.7+n*.4-.05));s.alb*=mix(.72,1.05,smoothstep(.25,.6,g));}
 else if(p.m==M_METAL){s.alb=${C('#8b8a8c')};}
 else if(p.m==M_PATH){s.alb=mix(${C('#c3b5a0')},${C('#e2d7c4')},sat(p.tint*.6+n*.5-.05));}
 else if(p.m==M_ROCK){vec2 q=tri2(w,p.gn);float f=nz(q*vec2(1.7,.7));s.alb=mix(${C('#b9a894')},${C('#dfd3c2')},smoothstep(.25,.7,f+p.tint*.2-.1));s.alb=mix(s.alb,${C('#b98f63')},smoothstep(.60,.72,nz2(q*vec2(1.1,.8)+4.))*.55);s.alb=mix(s.alb,${C('#a39a98')},smoothstep(.55,.7,nz(q*1.3+31.))*.5);
  s.alb=mix(s.alb,${C('#a9a263')},smoothstep(.9,1.05,p.gn.y*.8+n*.55)*.8);s.alb=mix(s.alb,s.alb*vec3(.55,.58,.62),smoothstep(.55,.1,w.y-uWater)*.7);}
 else if(p.m==M_GROUND){float f=fb(w.xz*1.1);s.alb=mix(${C('#a89c62')},${C('#d6c792')},smoothstep(.36,.56,f));s.alb=mix(s.alb,${C('#8f8d4f')},smoothstep(.55,.75,nz2(w.xz*2.7))*.5);s.alb=mix(s.alb,${C('#85854a')},smoothstep(-.06,-.26,w.y)*.5);}
 else if(p.m==M_LEAF){float t=sat(p.tint*.7+n*.4-p.aux*.5);bool iv=p.l.z>3.5&&p.l.z<4.5;s.alb=iv?mix(${C('#5c6b45')},${C('#94995f')},t):mix(${C('#8d8a4c')},${C('#c6ba7c')},t);}
 else if(p.m==M_FLOWER){s.alb=mix(${C('#7d3f7c')},${C('#b173ab')},p.tint);}
 else if(p.m==M_TRUNK){s.alb=${C('#8a705c')};}
 else if(p.m==M_GLASS){s.alb=${C('#4b4340')};}
 else if(p.m==M_GLOW){s.alb=${C('#f0c878')};}
 else if(p.m==M_CLOTH){s.alb=${C('#c96a42')};}
 else s.alb=p.m==M_WATER?PAPER:${C('#cbbfb0')};
}`,
    shade: `vec3 shade(P p,inout S s){
 if(p.m==M_WATER){vec2 w=p.w.xz,q=camQ(w),sh=shore(w);float hz=toHz(),a=sh.y,b=shore(w-vec2(.85,2.83)).y;
  float n1=nz(q*vec2(.21,.40)+3.),n2=nz2(q*vec2(.9,2.6)+7.),n3=nz(q*vec2(3.1,5.3));float sd=1.-smoothstep(.35,.65,p.sh);
  float bd=max(max(.75-a,2.5-b),2.6-shore(w-vec2(-1.2,3.4)).y),nd=(n1-.5)*3.6+(n2-.5)*.50+(n3-.5)*.10-.25;float en=max(shore(w+vec2(2.3)).y,shore(w-vec2(2.3)).y);float d=bd+nd;d=max(d,max((1.6-a)*.8+nd*.45,(4.7-en+(n1-.5)*.8)*.6));d=max(d,(.45-sh.x)*2.+(n3-.5)*.3);d=max(d,(sd-.45)*1.5+(n2-.5)*.5);
  vec3 c=PAPER;vec2 k=wash(d,.05);vec3 tone=mix(${C('#c6d1d8')},${C('#dfddd3')},smoothstep(.35,.65,nz2(q*vec2(.4,.8))));tone=mix(tone,${C('#b9c5cd')},smoothstep(.50,.66,nz(q*vec2(.4,.6)+11.)));
  c=glaze(c,tone,k.x);c=glaze(c,${C('#b4bcc0')},k.y*.8);
  // open water: a few broad level washes, violet where the hills stand in it
  float sx=(gl_FragCoord.x/uRes.x-.5)*uView.z*uView.w-uView.x*SKYR,on=smoothstep(.97,.90,uView.y);vec2 fq=vec2(sx,hz);float f1=nz(fq*vec2(.16667,.17)+vec2(2.,uTime*.006))*.60+.12+.16*ridge(sx+hz*2.5,2.)+(nz2(fq*vec2(.3333,.9))-.5)*.22+(n3-.5)*.03;vec2 kf=wash((13.+2.4*ridge(sx+hz*.5,2.)+(n2-.5)*.7+(n3-.5)*.15-hz)*.30,.10)*on*(1.-k.x);
  c=glaze(c,mix(${C('#dcd4de')},${C('#d6dee2')},smoothstep(.2,1.8,hz+(n2-.5))),kf.x*.95);c=glaze(c,${C('#c6cdd2')},kf.y*.55);float f2=nz(fq*vec2(.1667,.50)+vec2(9.,4.))+(n3-.5)*.04;vec2 kg=wash((f2-.50)*1.5,.06)*kf.x;c=glaze(c,${C('#d0d8dd')},kg.x*.50+kg.y*.25);
  float d2=d-1.5+(nz(q*vec2(.45,.95)+21.)-.5)*3.6;vec2 k2=wash(d2,.10)*k.x;c=glaze(c,${C('#c3ccd3')},k2.x*.7);c=glaze(c,${C('#a9b3ba')},k2.y*.7);
  float br=nz(q*.9+41.)+.4*(n3-.5);c=glaze(c,${C('#c3ccd0')},smoothstep(.50,.515,br)*exp(-max(br-.5,0.)*18.)*.55*k.x);
  // reflections and the deep wash that hugs the rocks
  vec2 off=(vec2(nz(q*vec2(1.6,3.6)+uTime*vec2(.06,.04)),nz2(q*vec2(1.6,3.6)))-.5)*vec2(.03,.012);vec3 m=mirror(off);float isC=smoothstep(.02,.20,length(m-PAPER));
  float dp=isC*smoothstep(5.5,.5,sh.x+(n1-.5)*2.);c=mix(c,mix(${C('#4b5b69')},${C('#96a0a2')},smoothstep(.08,.5,luma(m)))*mix(.85,1.25,n2),dp*.80*k.x);
  float d3=1.05-sh.x+(n1-.5)*1.4+(n2-.5)*.8;vec2 k3=wash(d3,.35)*k.x;c=mix(c,mix(${C('#4a5864')},${C('#66747d')},n1),k3.x*.55);
  c=glaze(c,mix(${C('#98a4ba')},${C('#b9c2ce')},smoothstep(.40,.6,n1)),sd*k.x*.95);
  // dry brush sparkle, paper-white wave strokes and pen arcs
  float ds=smoothstep(.72,.74,nz(q*vec2(.8,5.)+uTime*vec2(.05,.0)))*smoothstep(.50,.56,nz2(q*.4+2.));float ar=band(sh.x+(nz(w*1.2+uTime*.05)-.5)*.35,.34,.035)*smoothstep(.46,.56,nz2(w*.9+3.))+band(sh.x,.03,.05);
  c=mix(c,PAPER*.98,sat(ds*.55*smoothstep(6.,2.,sh.x)+ar*.8)*k.x);float pa=band(sh.x+(nz(w*.8+5.)-.5)*.3,.62,.016+p.px*.4)*smoothstep(.55,.60,nz2(w*.7+13.));c=glaze(c,${C('#4a4a50')},pa*.7*k.x);float lc=luma(c);c=mix(c,lc*vec3(.89,1.01,1.12),.6*k.x*smoothstep(.75,.3,lc));return c;}
 if(p.m==M_GLASS)return s.alb*mix(.35,1.,p.sh);
 if(p.m==M_WALL&&abs(p.l.z)<.52&&p.gn.y<.5&&dot(p.gn,uSun)>.1)p.sh=max(p.sh,.95*smoothstep(.52,.34,abs(p.l.z)));// sunlit reveals
 float nl=dot(s.n,uSun);if(p.m==M_LEAF||p.m==M_FLOWER)nl=nl*.6+.3*s.n.y;float wn=nz3(p.w*2.3+3.,p.gn);float d=nl*p.sh+(wn-.5)*(p.m==M_ROCK?.05:.12)*step(.02,nl);
 float lv=smoothstep(.02,.07,d)*.55+smoothstep(.30,.52,d)*.45;bool veg=p.m==M_GROUND||p.m==M_LEAF;
 vec3 shT=p.m==M_ROOF?vec3(.24,.26,.42):veg?vec3(.205,.215,.24):vec3(.255,.255,.285);vec3 shd=s.alb*shT*mix(.88,1.28,smoothstep(.46,.54,wn))*mix(.85,1.2,smoothstep(-.6,.8,s.n.y));
 vec3 c=mix(shd,s.alb*mix(vec3(.80,.77,.75),vec3(1.06),smoothstep(.55,1.,lv)),smoothstep(0.,.55,lv));
 if(p.m==M_ROCK||p.m==M_WALL){vec2 h=p.m==M_ROCK?vec2(tri2(p.w,p.gn).x+p.w.y*.12,p.w.y):vec2(p.l.x+p.l.y*.8,p.l.y);float hk=hatch(h,p.m==M_ROCK?.11:.10,p.px)*(1.-smoothstep(.2,.7,lv))*smoothstep(.50,.62,nz3(p.w*.9+9.,p.gn));c=mix(c,c*.35,hk*(p.m==M_ROCK?.7:0.));}
 c*=1.-.45*sat(p.aux)*(p.m==M_WALL?1.:0.);return c+s.emi;}`,
    finish: `vec3 finish(vec2 uv){vec2 px=uv*uRes/uS;vec4 i=idv(uv);bool wat=i.a>.9;vec3 raw=textureLod(tRaw,uv,0.).rgb;vec3 c=mix(sample_(uv),raw,.80);
 // pen line: hand wobble, pressure and lifts
 vec2 wb=(vec2(nz(px*.022),nz2(px*.022))-.5)*2.2/uRes*uS;vec3 l=lines(uv+wb,.8);int id=idAt(uv);if(abs(uv.y-uView.y)<.008&&(wat||id>18))l*=0.;bool fol=id==8||id==10||id==6;float pr=smoothstep(.22,.5,nz(px*.035+7.));
 float ln=max(l.x*(wat?.75:fol?.5:.95),max(l.y*.55,l.z*.62)*(wat?0.:fol?.35:1.)*(.45+.55*pr));c=mix(c,${S('#2b2320')},ln*.86);
 // pigment settles into the tooth of the paper, light stays on the peaks
 float h=paperH(px*.95),dn=1.-luma(c);c-=(.5-h)*.30*dn*(1.-dn)*1.6;c*=1.+(nz(px*.012+3.)-.5)*.12*dn;c+=(paperH(px*.95+300.)-h)*.028;
 // two pale accidents near the top of the sheet
 float bl=smoothstep(.75,.0,length((uv-vec2(.40,.955))*vec2(5.2,6.))+(nz(px*.02)-.5)*.9);float ro=smoothstep(.9,.0,length((uv-vec2(.02,.58))*vec2(9.,9.))+(nz(px*.017+9.)-.5)*.8);float pw=smoothstep(.80,.92,luma(raw))*float(wat||i.a<.01);
 c*=mix(vec3(1),vec3(.90,.925,.96),bl*pw);c*=mix(vec3(1),vec3(.955,.93,.90),ro*pw);return c;}`,
  },
});
