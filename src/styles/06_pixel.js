import { C, S } from '../render/common.glsl.js';
import { defineStyle } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { LIB } from './_glsl.js';
import { plankDeck, postRail, specimenSpot, wallFeet, SKYKIT } from './_e_lib.js';
const { M } = K;

/** Cherry in bloom: forked trunk under a flattened dome of blossom puffs. */
function cherry(g, p, R) {
  const h = 1.92, top = [p[0] + .06, p[1] + h * .55, p[2]]; g.set(M.TRUNK, .5); g.tube([[p[0], p[1] - .15, p[2]], [p[0] - .05, p[1] + h * .25, p[2]], top], t => .15 - .05 * t + .1 * (1 - t) ** 5, { seg: 7, sub: 3 });
  const n = 7, C = []; for (let i = 0; i < n; i++) { const a = i / n * K.TAU + R.range(-.2, .2), k = R.range(.72, 1.08), e = [p[0] + Math.sin(a) * k, p[1] + h + R.range(-.22, .22), p[2] + Math.cos(a) * k]; if (i % 2 === 0) { g.set(M.TRUNK, .5); g.tube([top, [(top[0] + e[0]) / 2, top[1] + .12, (top[2] + e[2]) / 2], e], t => .07 - .03 * t, { seg: 5, sub: 2 }); } C.push([e, R.range(.36, .50)]); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * K.TAU + .4, k = R.range(.38, .62); C.push([[p[0] + Math.sin(a) * k, p[1] + h + R.range(.34, .62), p[2] + Math.cos(a) * k], R.range(.38, .52)]); } C.push([[p[0] + .1, p[1] + h + .78, p[2] - .1], .50]);
  for (const [e, r] of C) { g.soft = [e[0], e[1] - r * .2, e[2], .35]; g.set(M.FLOWER, R(), 0, 0); g.with({ p: e }, q => q.ball(r, { noise: .55, freq: 4, seed: R() * 40, seg: 13, s: [1, .85, 1] })); for (let k = 0; k < 14; k++) { const a = R() * K.TAU, y = R.range(-.6, .9), q = Math.sqrt(1 - y * y); g.set(M.FLOWER, R(), 0, 0); g.with({ p: [e[0] + Math.sin(a) * q * r, e[1] + y * r * .85, e[2] + Math.cos(a) * q * r] }, z => z.ball(.1, { seg: 5 })); } } g.soft = null;
}

export default defineStyle({
  id: 'pixel', n: 6, name: 'Pixel art', blurb: 'Chunky pixels, grey stone, mossy teal roofs and a cherry tree in bloom.', accent: '#ffd75a', chrome: { bg: '#2f4a56', ink: '#eaf2e6', hi: '#e8743a' },
  sun: { az: -112, el: 46, color: '#fff3dc', int: 1.0, soft: .0004 }, amb: { sky: '#ffffff', gnd: '#ffffff', k: 1 }, exposure: 1, tone: 'none',
  post: { ao: { r: .55, k: .9, tint: '#2a2c44' }, mirror: true, pixel: 500, bloom: 0 },
  land: { rough: .1, dome: .1 },
  metrics: { roofH: 2.95, gate: { w: 1.45, h: 2.45 }, win: { w: 1.0, h: 1.75 }, bridgeW: 1.8 },
  kit: {
    drumH: 1.34, drumN: 8, drumShape: 'rect', roofFlare: .36, roofRows: 10, tileW: .36, eave: 1.07, tileOpt: { shape: 'square', lift: .035, jit: .12, thick: .03 }, merlonH: .4, wallMerlonH: .34,
    cliffOpt: { w: [.75, 1.75], flare: .3, bevel: .05, drop: .35, split: .55, jit: .06, round: .3, out: .2, jz: .55, fit: 1.25 }, boulderOpt: { density: .2, s: [.5, .95], out: .5, bevel: .08, round: .35, planes: 11 },
    turfOpt: { droop: .3, out: .16, drip: 1.1 }, niche: null, stringcourse: false, merlonGap: .82, corbelN: 22,
    merlon(g, w, h, d, c, i) { g.with({ p: [0, h / 2 - .02, 0] }, q => q.box(w * 1.22, h, d, { r: .03, jit: .008, seed: i * 2.1 })); },
    brackets(g, L, y, z, n) { for (let i = 0; i < n; i++) { g.set(M.TRIM, K.hash(i, 13)); K.slab(g, .17, .26, .16, [-L / 2 + (i + .5) * L / n, y, z + .05], { r: .03, seed: i }); } },
    wallDeco(g, c) { for (const [a, b] of c.runs) for (const s of [1, -1]) g.with({ p: [(a + b) / 2, 0, 0], r: [0, s < 0 ? Math.PI : 0, 0] }, q => c.k.brackets(q, b - a, c.h - .46, c.t / 2, Math.round((b - a) / .42))); },
    gateDeco(g, c, o) { const m = c.m; for (const s of [1, -1]) g.with({ p: [o.u, 0, 0], r: [0, s < 0 ? Math.PI : 0, 0] }, q => c.k.brackets(q, m.gateW * .8, m.gateH - .52, m.gateT / 2 + .02, 6)); },
    archTop: -.62, spring: -1.5, pierW: .7,
    finial(g, c) { K.finial(g, [0, c.H + c.k.drumH + c.m.roofH * c.kk - .12, 0], .34, .1, { prof: [[1, 0], [.8, .3], [.5, .6], [.9, .75], [.8, .92], [.02, 1]] }); },
    flag(g, c) { const y = c.H + c.k.drumH + c.m.roofH * c.kk + .1; g.set(M.METAL, .5); g.tube([[0, y, 0], [0, y + 1.0, 0]], .045, { seg: 6, sub: 1 }); g.with({ p: [0, y + 1.06, 0] }, q => q.ball(.085, { seg: 8 })); K.flag(g, [0, y + .3, 0], { pole: .68, w: 1.25, h: .5, dir: -.7, swallow: true, r: .03 }); },
    slitFill(g, c) { g.set(M.GLASS, .1); K.pane(g, { shape: 'rect', w: c.m.slit.w * 1.6, h: c.m.slit.h * 1.1 }); },
    winFill(g, c) { const z = c.m.win; g.set(M.GLASS, .1); for (const s of [1, -1]) g.with({ p: [0, 0, s * .3], r: [0, s < 0 ? Math.PI : 0, 0] }, q => K.pane(q, { shape: z.shape, w: z.w * 1.05, h: z.h * 1.02 })); g.set(M.METAL, .3); for (const s of [1, -1]) K.bars(g, { w: z.w * .9, h: z.h, nx: 3, ny: 3, r: .025, z: s * .34, top: K.headY(z.shape, z.w * .9, z.h) }); },
    gateFill(g, c) { const z = c.m.gate; g.set(M.GLASS, .3); g.with({ p: [0, 0, .32] }, q => { K.pane(q, { shape: z.shape, w: z.w * 1.02, h: z.h * 1.01 }); }); g.with({ p: [0, 0, -.32], r: [0, Math.PI, 0] }, q => K.pane(q, { shape: z.shape, w: z.w * 1.02, h: z.h * 1.01 })); g.set(M.WOOD, .1); K.bars(g, { w: z.w, h: z.h, y0: z.h * .52, nx: 5, ny: 4, r: .045, z: .55, top: K.headY(z.shape, z.w, z.h) }); },
    deck(g, c) { g.set(M.PATH, .5); g.with({ p: [0, -.02, -.95] }, q => q.box(c.w * .9, .13, 2.1, { r: .03, loc: [0, 0, -1] })); plankDeck(g, c, { pitch: .36 }); },
    rails(g, c) { postRail(g, c, { h: .82, t: .22, step: 2.2, rope: [[.86, .1], [.42, .08]], ropeR: .04, hang: 2 }); },
    spans(g, c) { const w = c.w; c.w = w * .9; K_spans(g, c); c.w = w; },
    rimTufts(g, c) { const R = K.rng(31); for (const loop of c.land.rim(0, .3)) for (const p of loop) if (R() < .28) K.tuft(g, [p.x - p.nx * .1, c.land.top(p.x, p.z, 0) - .02, p.z - p.nz * .1], R.range(.18, .3), 4, R, { w: .08 }); },
    dress(g, c) {
      const { land } = c; c.k.rimTufts(g, c);
      K.scatter(land, 1.05, 4, (x, z, d, f, r) => { if (d > -.25 || f < .2 || c.onPath(x, z, .1)) return; if (r() < .4) K.tuft(g, [x, land.top(x, z), z], r.range(.3, .5), 7, r, { w: .08 }); });
      wallFeet(c, 1.0, 3, (u, f, R) => { const p = f.at(u, 0, f.t / 2 + R.range(.25, .45)), s = R.range(.26, .44); if (R() < .7 && !c.onPath(p[0], p[2], .15)) K.bush(g, [p[0], land.top(p[0], p[2]) + s * .5, p[2]], s, { R, leaf: .2, n: 60, id: R() < .4 ? 7 : 2 }); });
      for (const t of c.plan.s.towers) { const R = K.rng(+t.id.slice(1) + 4); for (let i = 0; i < 9; i++) { const a = i / 9 * K.TAU + R.range(-.2, .2), r = c.plan.tr(t) * 1.2 + R.range(.25, .5), x = t.x + Math.sin(a) * r, z = t.z + Math.cos(a) * r, s = R.range(.24, .42); if (R() < .5 || land.foot(x, z) < .1 || land.d(x, z) > -.3 || c.onPath(x, z, .2)) continue; K.bush(g, [x, land.top(x, z) + s * .5, z], s, { R, leaf: .2, n: 60 }); } }
      const p = specimenSpot(c); if (p) cherry(g, p, K.rng(12)); // specimen tree on the seaward end
    },
  },
  glsl: {
    lib: LIB + SKYKIT + `
float dith(){vec2 f=mod(floor(gl_FragCoord.xy),4.);int i=int(f.x)+int(f.y)*4;int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);return (float(m[i])+.5)/16.-.5;}
/// loose rafts of short horizontal pixel dashes. w in camera-aligned units
float raft(vec2 q,float th){vec2 s=vec2(.42,.17);float r=floor(q.y/s.y);float x=q.x/s.x+hash11(r+40.)*3.+uTime*.12;float c=floor(x);float on=step(.45,hash12(vec2(c,r)));float len=.45+.5*hash12(vec2(c+9.,r));vec2 f=vec2(fract(x),fract(q.y/s.y));return on*step(f.x,len)*step(f.y,.46)*step(th,nz(q*vec2(.5,.9)+3.));}`,
    sky: `// slate-blue bands with dithered joints, chunky cumulus, layered hills with a far castle, tree masses and a stony shore
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5)return ${C('#8fc4d0')};vec2 q=skyQ(uv);float y=q.y,dt=dith();if(skyIn()<.5+dt*.9)return ${C('#67a9b9')};
 float t=y/12.5+(nz(vec2(q.x*.16667,3.))-.5)*.10;float b=clamp(floor(t*7.+dt*.42+.4)/7.,0.,1.);vec3 c=b<.45?mix(${C('#bccdd2')},${C('#8fabbd')},b/.45):mix(${C('#8fabbd')},${C('#6f92a9')},(b-.45)/.55);
 vec4 kf=cumuli(q+vec2(uTime*.05,0.),16.,3.,vec4(5.2,3.2,7.4,5.4));for(int k=kf.z>0.?1:0;k<2;k++){vec4 k1=k==0?cumuli(q+vec2(uTime*.03,0.),8.,5.,vec4(3.0,1.0,4.6,1.7)):kf;if(k1.z>0.){float L=dot(vec3(k1.xy,sqrt(max(0.,1.-dot(k1.xy,k1.xy)))),normalize(vec3(-.5,.72,.42)));L=L*.75+k1.w*.45+(nz(q*1.3333)-.5)*.25+dt*.16;
  c=L>.78?${C('#fdeed3')}:L>.50?${C('#f8dcc2')}:L>.24?${C('#e6c9b8')}:L>-.02?${C('#cbc5c8')}:${C('#b3bfca')};if(k==0)c=mix(c,${C('#bccdd2')},.25);}}
 // far blue ranges with a castle silhouette, then green hills
 float h1=2.5+1.0*ridge(q.x,1.)+.10*nz(vec2(q.x*2.,1.));if(y<h1)c=y>h1-.12-.2*nz(q*vec2(1.,2.))?${C('#a9c1cc')}:mix(${C('#9cb8c7')},${C('#b4c9cc')},step(.5,1.-y/h1+dt*.4));
 vec2 fk=farKeep((vec2(wrp(q.x-20.5,48.),y)-vec2(0.,1.75))/.78);if(fk.x>0.)c=fk.x>1.5?${C('#6f9aa6')}:fk.y<-.1?${C('#a3b7c1')}:${C('#8aa4b2')};
 float h2=1.75+.75*ridge(q.x,2.7)+.16*abs(sin(q.x*1.9635))*nz(vec2(q.x,4.));if(y<h2){float g=(h2-y)+nz(q*vec2(1.5,3.))*.7+dt*.22;c=g<.42?${C('#a5bda9')}:g<.8?${C('#8fae9f')}:${C('#a3bcab')};}
 float h3=1.05+.42*ridge(q.x+7.,4.1);if(y<h3){float g=nz(q*vec2(1.1667,3.))+(y-h3)*.35+dt*.12;c=g>.52?${C('#a9b56f')}:g>.38?${C('#8fa166')}:${C('#75905f')};}
 // near headland with a small keep
 vec2 kp=vec2(wrp(q.x-2.6,48.),y);float hd=1.55*sq(sat(1.-abs(kp.x)/5.2))+.10*nz(vec2(q.x*2.,7.));vec2 nk=farKeep((kp-vec2(.3,1.45))/.92);if(nk.x>0.){float l=nk.y*.6+.1+dt*.12;c=nk.x>1.5?(l<.0?${C('#5a938d')}:${C('#467a7b')}):l<-.05?${C('#b7ab9d')}:${C('#8f8a89')};if(abs(kp.x-.08)<.10&&abs(y-2.6)<.13)c=${C('#4a4a58')};}
 if(y<hd){float g=(hd-y);c=g<.22+dt*.1?${C('#9aa95a')}:nz(q*vec2(2.6667,.7))+dt*.15>.5?${C('#8d8a80')}:${C('#736f6d')};float wf=wrp(q.x-5.0,48.);}
 float fx=wrp(q.x-5.6,48.);if(abs(fx)<.26+.05*sin(y*9.)&&y<h3*.86){c=step(.45,hash12(floor(vec2(q.x*9.,q.y*4.+uTime*5.))))>.5?${C('#eef8f4')}:${C('#b9dfe4')};}
 // bushes and trees on the waterline, stones at its foot
 for(int k=0;k<2;k++){vec4 tr=trees(q-vec2(0.,k==0?.35:.05),k==0?1.5:1.0,k==0?.62:.40,k==0?3.:9.);if(tr.x>0.){float L=dot(tr.yz,vec2(-.55,.8))+dt*.5+(nz(q*4.)-.5)*.5;bool pk=tr.w>.955;c=pk?(L>.35?${C('#f3bcc6')}:L>-.15?${C('#dd93a6')}:${C('#b06f8c')}):L>.45?${C('#a5b45e')}:L>.05?${C('#7f9a55')}:L>-.4?${C('#5f8053')}:${C('#4a6a55')};if(k==0&&!pk)c=mix(c,${C('#9fb9ae')},.28);}}
 float st=.20+.26*nz2(vec2(q.x*1.5,2.));if(y<st){float g=nz(q*vec2(3.,2.))+dt*.2;c=g>.52?${C('#a49b8e')}:g>.4?${C('#857d77')}:${C('#645f64')};}
 if(y<.10&&nz(vec2(q.x*1.5+uTime*.1,8.))>.52)c=${C('#c4e6e8')};return c;}`,
    surface: `
vec3 ramp4(vec3 a,vec3 b,vec3 c,vec3 d,float t){return t<.25?a:t<.5?b:t<.78?c:d;}
vec3 ashlar(P p,inout S s,vec2 sz){if(p.w.y<.82&&p.w.y>-.05&&abs(p.gn.y)<.6)sz=vec2(.66,.41);vec4 b=bricks(p.l.xy,sz,.55);float n=nz(p.l.xy*2.6+3.);float t=b.y*.72+n*.3+dith()*.03;vec3 c=ramp4(${C('#8d867d')},${C('#9f978c')},${C('#ada498')},${C('#b9b0a2')},t);
 c=mix(c,${C('#6a6467')},smoothstep(.05,.02,b.x)*.7);c=mix(c,${C('#cdc5b5')},step(.55,b.w)*step(.035,b.x)*step(b.x,.09)*.55);
 float moss=nz2(p.l.xy*1.1+8.)+.45*smoothstep(1.6,.0,p.w.y)*step(-.2,p.w.y);c=mix(c,${C('#7f8c4c')},step(.86+dith()*.12,moss)*.85);return c;}
void surface(P p,inout S s){vec3 w=p.w;float dt=dith()*.35;float n=nz3(w*2.1,p.gn);
 if(p.m==M_WALL){s.alb=ashlar(p,s,vec2(.52,.34));}
 else if(p.m==M_TRIM){float t=p.tint*.6+n*.45+dt*.1;s.alb=ramp4(${C('#9a938a')},${C('#aaa297')},${C('#b8afa2')},${C('#c6bdae')},t);s.alb=mix(s.alb,${C('#808c50')},step(.72+dt*.1,nz2(w.xz*1.2+w.y+5.)));}
 else if(p.m==M_ROOF){float t=p.tint*.5+n*.35+p.l.y*.2+dt*.12;s.alb=ramp4(${C('#43756a')},${C('#4d8172')},${C('#588c7a')},${C('#659884')},t);s.alb=mix(s.alb,${C('#305a5c')},max(step(p.l.y,.12),step(.88,abs(p.l.x))*step(p.l.y,.68)*.8)*.8);s.alb=mix(s.alb,${C('#8f9a45')},step(.70+dt*.08,nz2(vec2(atan(w.x*.7+n,w.z)*0.+w.x*1.2,w.y*1.4+w.z)+2.)));}
 else if(p.m==M_WOOD){float g=grain(vec2(p.l.x*2.+p.tint*9.,p.l.y*3.+p.l.z*3.));float t=p.tint*.55+g*.4+dt*.12;s.alb=ramp4(${C('#6e4131')},${C('#7f4d38')},${C('#8d583f')},${C('#9c6748')},t);}
 else if(p.m==M_FIBER){s.alb=mix(${C('#9b6238')},${C('#c98f55')},step(.5,fract(p.l.y*7.)));}
 else if(p.m==M_METAL){s.alb=${C('#7d808c')};}
 else if(p.m==M_CLOTH){s.alb=mix(${C('#d5481f')},${C('#f5823a')},step(-.1,sin(p.l.x*7.-uTime*4.2)));}
 else if(p.m==M_PATH){vec4 b=bricks(p.l.zx+vec2(.1),vec2(.5,.45),.6);s.alb=ramp4(${C('#8d877f')},${C('#a29a8d')},${C('#b5ab9a')},${C('#c9bea8')},b.y*.6+n*.4+p.tint*.2);}
 else if(p.m==M_ROCK){float f=nz(tri2(w,p.gn)*vec2(1.6,.8));float t=f*.75+p.tint*.38+dt*.12-.05;s.alb=ramp4(${C('#7f7671')},${C('#8e847d')},${C('#9b9087')},${C('#a89c91')},t);s.alb=mix(s.alb,${C('#8a9a48')},step(.95+dt*.1,p.gn.y*.75+n*.5)*.9);s.alb=mix(s.alb,${C('#565f66')},step(w.y-uWater,.16+.1*n)*.75);}
 else if(p.m==M_GROUND){float f=nz(w.xz*1.3)*.6+nz2(w.xz*3.7)*.4+dt*.09;s.alb=f<.4?${C('#82873b')}:f<.52?${C('#918f43')}:f<.66?${C('#9f994a')}:${C('#aca353')};
  s.alb=mix(s.alb,${C('#6d7a32')},step(p.w.y,-.17+.08*n));vec2 q=floor(w.xz*7.);float h=hash12(q);float k=step(.986,h)*step(.4,nz(w.xz*.7+5.))*step(.8,p.gn.y);s.alb=mix(s.alb,h>.993?${C('#f3e9e4')}:${C('#eb9ab0')},k);}
 else if(p.m==M_LEAF){float t=p.tint*.7+n*.3-p.aux*.5+dt*.1;bool dk=p.l.z>6.5&&p.l.z<7.5;s.alb=dk?ramp4(${C('#3a5a46')},${C('#46694e')},${C('#567a54')},${C('#6b8c5c')},t):ramp4(${C('#4f642f')},${C('#657938')},${C('#7d8a42')},${C('#989c4e')},t);}
 else if(p.m==M_FLOWER){float t=p.tint*.65+n*.4-p.aux*.45+dt*.12;s.alb=ramp4(${C('#bd7389')},${C('#d0899a')},${C('#db9ba7')},${C('#e6adb4')},t);}
 else if(p.m==M_GLOW){s.alb=${C('#f7d46b')};}
 else if(p.m==M_TRUNK){s.alb=mix(${C('#5a322e')},${C('#7f4a3a')},step(.5,n+dt*.1));}
 else if(p.m==M_GLASS){s.alb=mix(${C('#20222f')},${C('#3b3b48')},step(.2,p.tint)*step(p.l.y,.55+.2*n));s.ink=0.;}
 else if(p.m==M_WATER){float n1=nz(w.xz*.09+4.);s.alb=mix(${C('#58a3b3')},${C('#67a9b9')},smoothstep(.3,.7,n1+dt*.04));vec2 sh=shore(w.xz);s.alb=mix(s.alb,${C('#4a95a5')},.55*smoothstep(3.2,.3,sh.y+dt*.4));}
}`,
    shade: `vec3 shade(P p,inout S s){
 if(p.m==M_WATER){vec2 sh=shore(p.w.xz),q=camQ(p.w.xz);float hz=toHz();vec3 c=s.alb;
  // the far shore mirrored in level strokes, then pale open water
  float lw=step(uView.y+dith()*.03,.93);c=mix(c,${C('#67a9b9')},step(hz+dith()*1.5,1.3)*(1.-lw));c=mix(c,${C('#79b6bf')},step(hz+dith()*1.2,4.)*.5*lw);float fs=.9+.7*ridge(q.x*.0+uView.x*-SKYR+(gl_FragCoord.x/uRes.x-.5)*uView.z*uView.w,4.);c=mix(c,${C('#5f9795')},step(hz,fs+(nz(vec2(q.x*.5,hz*9.))-.5)*1.6)*step(.36,nz(vec2(q.x*.35,hz*7.+3.)))*.62*lw);c=mix(c,${C('#b5dfe2')},step(.64,nz(vec2(q.x*.45+uTime*.06,hz*9.)))*step(hz,2.2)*.7*lw);

  float jx=(nz(vec2(q.y*3.2,uTime*.25))-.5)*.02;vec3 m=mirror(vec2(jx,0.));float lm=luma(m);vec3 sk=${C('#9fd0d8')};float isC=smoothstep(.02,.07,length(m-${C('#8fc4d0')}));
  float hatch=step(.28,fract(q.y*2.6+nz(q*vec2(.7,2.))*.6));c=mix(c,m*vec3(.42,.70,.80)+vec3(.0,.03,.045),isC*.62*(.72+.28*hatch)*smoothstep(11.,1.,sh.x));
  c=mix(c,${C('#33698d')}*mix(.8,1.,smoothstep(0.,2.5,sh.x)),step(p.sh+dith()*.15,.5)*.88);
  float wob=(nz(p.w.xz*1.7+uTime*.15)-.5)*.16;float d=sh.x+wob;
  float fo=step(d,.10);float r1=step(abs(d-.33-.03*sin(uTime*.9)),.04)*step(.47,nz(p.w.xz*1.1+7.));float r2=step(abs(sh.y+wob-.75),.04)*step(.56,nz(p.w.xz*.9+17.));
  c=mix(c,${C('#e9f7f2')},max(fo,r1));c=mix(c,${C('#a5dbe0')},r2);
  float ra=raft(q,.60+.05*smoothstep(4.,9.,sh.y))*step(.62,nz2(q*.13+vec2(2.,.7)));c=mix(c,${C('#9ddde2')},ra*.9);
  return c;}
 if(p.m==M_GLASS)return s.alb;if(p.m==M_CLOTH)return s.alb;
 float nl=dot(s.n,uSun);if(p.m==M_FLOWER||p.m==M_LEAF)nl=nl*.6+.35*s.n.y+.05;float d=nl*p.sh;float dt=dith();float lv=d<.03+dt*.012?0.:d<.24+dt*.016?.42:d<.5+dt*.016?.72:1.;
 vec3 shT=p.m==M_FLOWER?vec3(.62,.42,.60):vec3(.25,.31,.46);vec3 shd=s.alb*shT*mix(.78,1.18,smoothstep(-.4,.9,s.n.y));vec3 lit=s.alb*vec3(1.92,1.68,1.40);if(p.m==M_FLOWER)lit=s.alb*vec3(1.5,1.32,1.34)*mix(.86,1.12,smoothstep(-.2,.8,s.n.y));
 vec3 c=mix(shd,lit,lv);c*=1.-.45*sat(p.aux)*(p.m==M_WALL?1.:0.);return c+s.emi;}`,
    finish: `
// one-pixel ink: a pixel is outlined when a neighbour lies well behind it, lightened when it sits on a lit edge
vec3 finish(vec2 uv){ivec2 p=ivec2(gl_FragCoord.xy);vec4 n0=texelFetch(tNor,p,0);vec4 i0=texelFetch(tId,p,0);vec3 c=texelFetch(tCol,p,0).rgb;bool water=i0.a>.9;
 float sil=0.,cr=0.,hi=0.;ivec2 D[4]=ivec2[4](ivec2(1,0),ivec2(-1,0),ivec2(0,1),ivec2(0,-1));
 for(int k=0;k<4;k++){vec4 a=texelFetch(tNor,p+D[k],0);vec4 ia=texelFetch(tId,p+D[k],0);float dz=a.w-n0.w;if(dz>.55&&!water)sil=max(sil,ia.a>.9||dz>3.?1.:.5);float dd=dot(a.xyz,n0.xyz);if(abs(dz)<.3&&dd<.55&&!water){if(n0.y>a.y+.2&&(k==3||k<2))hi=max(hi,.5);}if(!water&&abs(ia.r-i0.r)>.02&&dz>.06)cr=max(cr,.35);}
 c=mix(c,c*.34+${S('#2a2536')}*.42,max(sil,cr));c=mix(c,min(c*1.16+.03,1.),hi*(1.-sil));
 // ordered dither into a coarse colour ladder
 vec2 f=mod(vec2(p),4.);int i=int(f.x)+int(f.y)*4;int m[16]=int[16](0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5);float d=(float(m[i])+.5)/16.-.5;
 float L=30.;c=floor(c*L+.5+d*.3)/L;return c;}`,
  },
});
import { DEFAULT } from '../kit/parts.js';
const K_spans = (g, c) => DEFAULT.spans(g, c);
