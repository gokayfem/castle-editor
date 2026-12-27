import { C, S } from '../render/common.glsl.js';
import { defineStyle, DEFAULT } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { LIB } from './_glsl.js';
import { plankDeck, postRail, trestle, terrace, pantileCone, pantilePanel, shutters, blossom, wallFeet, SKYKIT } from './_e_lib.js';
const { M, TAU, PI, polar, ring } = K;

/** Small balcony, frame on the wall face, top of slab at y=0. */
function balcony(g, w, d) { g.set(M.WOOD, .4); K.slab(g, w, .09, d, [0, -.05, d / 2 - .05]); for (const x of [-w * .32, w * .32]) g.tube([[x, -.06, d * .75], [x, -.42, .02]], .04, { seg: 5, sub: 1 }); const P = [[-w / 2 + .04, d - .1], [w / 2 - .04, d - .1]]; for (const y of [.18, .42]) { K.slab(g, w, .05, .05, [0, y, d - .1], { r: .015 }); for (const s of [-1, 1]) K.slab(g, .05, .05, d - .1, [s * (w / 2 - .03), y, d / 2 - .05], { r: .015 }); } const n = Math.round(w / .13); for (let i = 0; i <= n; i++) K.slab(g, .035, .42, .035, [-w / 2 + .03 + i * (w - .06) / n, .2, d - .1], { r: .01 }); for (const s of [-1, 1]) for (let i = 1; i < 4; i++) K.slab(g, .035, .42, .035, [s * (w / 2 - .03), .2, i * (d - .1) / 4], { r: .01 }); }
/** White side house with a hipped barrel-tile roof. */
function house(g, w, d, h) {
  g.set(M.WALL, .5); g.with({ p: [0, h / 2 - .3, 0] }, q => q.box(w, h + .6, d, { r: .05, div: [4, 6, 4], loc: [20, h / 2, 0] }));
  g.set(M.TRIM, .8); K.slab(g, w + .14, .1, d + .14, [0, h, 0], {}); const e = .22, y = h + .05, t = h + 1.05, a = w / 2 + e, b = d / 2 + e, q = Math.min(a, b) * .75, A = [-a, y, b], B = [a, y, b], CC = [a, y, -b], D = [-a, y, -b], E = [-a + q, t, 0], F = [a - q, t, 0];
  g.set(M.ROOF, .5); pantilePanel(g, A, B, F, E, { n: 13 }); pantilePanel(g, CC, D, E, F, { n: 13 }); pantilePanel(g, D, A, E, E, { n: 11 }); pantilePanel(g, B, CC, F, F, { n: 11 });
  g.set(M.TRIM, .9); K.slab(g, .22, .5, .22, [w * .12, t + .05, -.12]); K.slab(g, .3, .07, .3, [w * .12, t + .3, -.12]);
  for (const [x, yy] of [[-w * .24, h - .75], [w * .2, h - .75], [-w * .24, h - 2.1]]) for (const s of [-1, 1]) g.with({ p: [s * x, yy, s * (d / 2 + .012)], r: [0, s < 0 ? PI : 0, 0] }, z => { z.set(M.GLASS, .1); K.pane(z, { shape: 'rect', w: .26, h: .42 }); }); for (const s of [-1, 1]) g.with({ p: [s * (w / 2 + .012), h - .8, .1], r: [0, s * PI / 2, 0] }, z => { z.set(M.GLASS, .1); K.pane(z, { shape: 'rect', w: .26, h: .42 }); });
}
/** Gliding gull, wingspan about 1. */
function gull(g, p, yaw, s, R) { g.with({ p, r: [0, yaw, R.range(-.25, .25)], s }, q => { q.set(M.B, .5); q.with({ r: [PI / 2, 0, 0] }, z => z.ball(.07, { s: [1, 3, .9], seg: 8 })); for (const k of [-1, 1]) { const lift = R.range(.3, .42); q.surf((u, v) => { const x = k * (.05 + u * .85), y = Math.sin(Math.min(u * 1.9, 1.5)) * lift - Math.max(0, u - .55) * .32, c = .17 * Math.max(0, 1 - u) ** .5 + .02; return [x, y, (v - .5) * c - u * u * .16 + u * .06]; }, 8, 2, { loc: u => [u, 0, 0], flip: k > 0 }); } }); }

export default defineStyle({
  id: 'mediterranean', n: 9, name: 'Mediterranean anime', blurb: 'Sunlit white stucco, orange barrel tiles and bougainvillea over a turquoise sea.', accent: '#ffe14a', chrome: { bg: '#fbf3e6', ink: '#37415f', hi: '#e2733a' },
  sun: { az: -121, el: 46, color: '#fff3dc', int: 1, soft: .0006 }, amb: { sky: '#ffffff', gnd: '#ffffff', k: 1 }, exposure: 1, tone: 'none',
  post: { ao: { r: .8, k: .95, tint: '#3d3558' }, mirror: true, bloom: .07, bloomTh: .85, paint: { r: 1.2, stretch: 1.2, sharp: 300 } },
  land: { rough: .14, dome: .1 },
  metrics: { roofH: 2.0, towerR: 1.33, wallH: 3.6, slit: { w: .42, h: .72, shape: 'rect' }, gate: { w: 1.5, h: 2.45 }, win: { w: 1.1, h: 1.75 }, bridgeW: 1.95 },
  kit: {
    towerVariant: i => i % 2, towerTop(g, c) { if (c.idx % 2) { const y = c.H, r = c.R * c.k.prof(1, 0, c); g.set(M.WALL, .5); g.lathe([[r, y - .1], [r, y + .5]], { seg: 40, vy: true }); c = { ...c, H: y + .4 }; } DEFAULT.towerTop(g, c); }, prof: t => 1 + .16 * (1 - K.clamp(t / .5)) ** 1.6 - .05 * t, bodyStep: .4,
    ringOut: 1.2, ringH: .5, merlonH: .34, merlonN: 13, corbelN: 18, wallMerlonH: .34, merlonGap: .66, stringcourse: false, pilasters: false, niche: null, posts: false,
    corbels(g, c) { const { R, H, k } = c, r = R * k.prof(1, 0, c), ro = R * k.ringOut, d = ro - r, n = 17; g.set(M.WALL, .5); g.lathe([[r - .02, H - .34], [r + .03, H - .2], [ro - .07, H - .02]], { seg: 40, vy: true }); ring(g, n, r, H - .2, (q, i) => { q.set(M.WALL, .5); q.with({ p: [0, 0, d * .5] }, z => z.box(TAU * r / n * .42, .42, d + .06, { r: .06, seed: i, warp: s => { const t = K.clamp((s[1] + .21) / .3) ** .6; s[2] = (s[2] + d * .5) * (.25 + .75 * t) - d * .5; } })); }); }, merlonMat: M.WALL,
    merlon(g, w, h, d, c, i) { g.with({ p: [0, h / 2 - .02, 0] }, q => q.box(w * 1.16, h, d, { r: .05, jit: .012, seed: i * 2.1 })); },
    drum(g, c) { const { R, H, idx } = c, tall = idx % 2, r = R * .9, h = tall ? 1.95 : 1.62; g.set(M.WALL, .5); g.lathe(K.fillet([[r, H], [r * .985, H + h]], .02), { seg: 40, vy: true });
      const n = 5; ring(g, n, r * .99, H + (tall ? .82 : .62), (q, i) => { q.set(M.GLASS, .1); q.with({ p: [0, 0, .015] }, z => K.pane(z, { shape: 'rect', w: .34, h: .62 })); q.set(M.C, .5); for (const s of [-1, 1]) K.slab(q, .045, .66, .05, [s * .17, .31, .03], { r: .01 }); K.slab(q, .04, .6, .04, [0, .31, .03], { r: .01 }); K.slab(q, .4, .05, .06, [0, .64, .03], { r: .01 }); if (tall || i % 2 === 0) shutters(q, .36, .66, { open: .22 }); if (tall && i % 2 === 0) q.with({ p: [0, -.02, -.02] }, z => balcony(z, .95, .42)); q.set(M.TRIM, .6); K.slab(q, .5, .06, .12, [0, -.04, .04], { r: .02 }); }, tall ? -.95 : -.55);
    },
    roof(g, c) { const tall = c.idx % 2, y = c.H + (tall ? 1.92 : 1.59), r = c.R * 1.2, h = c.m.roofH * c.kk; g.with({ p: [0, y, 0] }, q => { q.set(M.WOOD, .5, .3); q.lathe([[.02, .03], [r * .97, -.02], [r * .97, .06]], { seg: 32 }); q.set(M.ROOF, .5); pantileCone(q, r, h, { n: 36, rows: 9, step: 0, rib: .06 }); if (tall) { q.set(M.TRIM, .9); const a = .95, s = r * .62; K.slab(q, .2, .62, .2, [Math.sin(a) * s, h * .52, Math.cos(a) * s]); K.slab(q, .28, .07, .28, [Math.sin(a) * s, h * .52 + .32, Math.cos(a) * s]); } }); },
    finial(g, c) { const y = c.H + (c.idx % 2 ? 1.92 : 1.59) + c.m.roofH * c.kk; K.finial(g, [0, y - .12, 0], .78, .16, { mat: M.A, prof: [[1.3, 0], [1.1, .08], [.5, .18], [.95, .28], [.9, .36], [.35, .46], [.22, .6], [.3, .64], [.12, .7], [.02, 1]] }); }, flag: null,
    slit(g, c) { const z = c.m.slit; shutters(g, z.w, z.h, { open: .3 }); g.set(M.TRIM, .7); K.slab(g, z.w + .5, .07, .16, [0, -.05, .05], { r: .02 }); if (c.idx % 2) g.with({ p: [0, -.08, 0] }, q => balcony(q, 1.0, .44)); else { g.set(M.WOOD, .3); K.slab(g, z.w + .35, .14, .2, [0, -.15, .16], { r: .03 }); blossom(g, [0, .0, .2], .24, K.rng(c.seed), { s: [1.7, .8, .8] }); } },
    towerDeco(g, c) { const R = c.rng, a = -1.9 + R.range(-.2, .2), H = c.H, r = c.R * 1.2; for (let i = 0; i < 4; i++) blossom(g, polar(a + R.range(-.18, .18), r + .02, H + .35 - i * .24), .24 - i * .03, R, { n: 26 }); if (c.idx % 2) for (let i = 0; i < 4; i++) blossom(g, polar(.9 + R.range(-.1, .1), c.R * 1.02, H + 1.1 - i * .25), .22, R, { n: 24 }); },
    gateTrim(g, c) { g.set(M.TRIM, .5); K.arch(g, { ...c.m.gate, tw: .27, td: .13, len: .36, seed: 4 }); }, winTrim(g, c) { const z = c.m.win; g.set(M.TRIM, .5); K.arch(g, { ...z, tw: .19, td: .09, len: .3, seed: 6 }); K.slab(g, z.w + .4, .13, .18, [0, -.07, .04], {}); },
    wallDeco(g, c) {
      const R = c.rng, hang = (u, n = 5) => { for (let i = 0; i < n; i++) blossom(g, [u + R.range(-.16, .16), c.h + .12 - i * .25, c.t / 2 + .12], .25 - i * .025, R, { n: 26, s: [1, 1, .6] }); };
      for (const [a, b] of c.runs) { if (b - a > 2.2) hang(b - .85 - R() * .3, 5); if (b - a > 3.6 && a > c.x0 + .5) hang(a + .22, 5); }
      if (c.seed % 2 && c.L > 9.5) g.with({ p: [c.L - c.r1 - .7, 0, -c.t / 2 - .92] }, q => house(q, 2.5, 1.9, 5.3));
    },
    spans(g, c) { trestle(g, c, { curved: true, foot: -1.55 }); }, deck(g, c) { g.set(M.PATH, .5); g.with({ p: [0, -.02, -.95] }, q => q.box(c.w * .9, .13, 2.1, { r: .03, loc: [0, 0, -1] })); plankDeck(g, c, { pitch: .34 }); }, rails(g, c) { postRail(g, c, { h: .62, t: .2, step: 2.4, bars: [.9, .45], down: .35 }); },
    landing(g, c) { const R = K.rng(c.seed + 5); for (let j = 0; j < 5; j++) { const o = R.range(-.12, .12); for (let i = -1; i < 2; i++) { if (j > 2 && R() < .35) continue; g.set(M.PATH, R()); g.with({ p: [i * .6 + o, .0, c.L + .36 + j * .46], r: [0, R.range(-.05, .05), 0] }, q => q.box(.56 * R.range(.86, 1), .09, .42 * R.range(.88, 1), { r: .03 })); } } },
    cliffOpt: { w: [.8, 1.9], flare: .3, bevel: .09, drop: .6, split: .45, jit: .06, out: .2, jz: .5, fit: 1.2, y0: .06 }, boulderOpt: { density: .42, s: [.45, .95], out: .6, bevel: .24, round: .9 },
    turfOpt: { droop: .32, out: .18, drip: 1 },
    cliff(g, c, loop, y1) { DEFAULT.cliff(g, c, loop, y1); terrace(g, c, loop, { rows: 4 }); },
    rimTufts(g, c) { const R = K.rng(31); for (const loop of c.land.rim(0, .3)) for (const p of loop) { if (R() < .72) continue; const s = R.range(.16, .3); K.bush(g, [p.x - p.nx * .06, c.land.top(p.x, p.z, 0) + s * .15, p.z - p.nz * .06], s, { R, leaf: .13, n: 34, id: 3 }); } },
    dress(g, c) {
      const { land, plan } = c; c.k.rimTufts(g, c);
      K.scatter(land, .6, 4, (x, z, d, f, r) => { if (d > -.2 || f < .15 || c.onPath(x, z)) return; if (r() < .4) K.tuft(g, [x, land.top(x, z), z], r.range(.12, .22), 5, r, { w: .05 }); });
      wallFeet(c, .85, 3, (u, f, R) => { const q = R.range(.2, .42), p = f.at(u, 0, f.t / 2 + q), s = R.range(.22, .42), y = land.top(p[0], p[2]); if (c.onPath(p[0], p[2], .15) || R() < .15) return; R() < .4 ? blossom(g, [p[0], y + s * .6, p[2]], s * 1.05, R) : K.bush(g, [p[0], y + s * .5, p[2]], s * 1.1, { R, leaf: .2, soft: .85, id: 6 }); });
      for (const t of plan.s.towers) { const R = K.rng(+t.id.slice(1) + 4); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + R.range(-.2, .2), r = plan.tr(t) * 1.18 + R.range(.25, .6), x = t.x + Math.sin(a) * r, z = t.z + Math.cos(a) * r, s = R.range(.26, .46), y = land.top(x, z); if (land.foot(x, z) < .1 || land.d(x, z) > -.3 || c.onPath(x, z, .2) || R() < .25) continue; const west = Math.cos(a + 1.35) > .55; west ? blossom(g, [x, y + s * .7, z], s * 1.25, R) : K.bush(g, [x, y + s * .5, z], s * 1.15, { R, leaf: .2, soft: .85, id: R() < .4 ? 6 : 2 }); } }
      K.scatter(land, 1.5, 9, (x, z, d, f, r, isl) => { if (d > -.45 || f < .7 || c.onPath(x, z, .35) || r() < .5) return; const s = r.range(.25, .42), y = land.top(x, z); isl && r() < .6 ? blossom(g, [x, y + s * .5, z], s * .85, r) : K.bush(g, [x, y + s * .5, z], s * 1.15, { R: r, leaf: .2, soft: .85, id: 2 }); });
    },
    env(g, c) { const R = K.rng(5); for (const [x, y, z, a] of [[-3.4, 3.5, -8.5, -.5], [6.7, 3, -7.2, -1.1], [3.7, 3, -7.2, -.6], [10.7, 4, 1.9, -.7], [5.7, 0, 8.4, -.9], [-9.5, 0, 9.5, -.6]]) gull(g, [x, y, z], a, x < -3 && z < 0 ? 1.25 : R.range(.75, .95), R); },
  },
  glsl: {
    lib: LIB + SKYKIT + `
float brush(vec2 p){return nz(p*vec2(1.,2.2))*.6+nz2(p*vec2(3.1,6.))*.4;}
/// boulders seen through the water: soft-topped discs scattered in cells. x coverage, y light
vec2 sunk(vec2 w,float s){vec2 q=w/s;q+=(vec2(nz(w*1.7),nz2(w*1.7))-.5)*.30;vec2 id=floor(q);vec2 r=vec2(0);for(int j=0;j<=1;j++)for(int i=0;i<=1;i++){vec2 c=id+vec2(i,j)-step(fract(q),vec2(.5));vec3 h=hash32(c+17.);if(h.z<.62)continue;vec2 d=(q-c-.5-(h.xy-.5)*.5)/vec2(.30+.22*h.z,.24+.16*h.x);float l=length(d);float k=smoothstep(1.,.82,l);if(k>r.x)r=vec2(k,sat(.55+dot(d,vec2(-.45,-.45))));}return r;}`,
    sky: `// vivid azure, tall white cumulus with lavender undersides and a thin blue outline, headlands across the bay, a white town on a cliff
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5)return ${C('#8fb9dc')};vec2 q=skyQ(uv),w=q+(vec2(nz(q*1.5),nz2(q*1.5))-.5)*.22;float y=q.y,px=uView.z/uRes.y;
 vec3 c=mix(${C('#7cc0ea')},${C('#4b9fe2')},smoothstep(0.,5.,y));c=mix(c,${C('#2f7fd6')},smoothstep(3.5,13.,y+(nz(q*vec2(.16667,.6))-.5)*2.));c=mix(c,${C('#9fd2ee')},smoothstep(1.6,0.,y)*.5);
 float ws=smoothstep(.60,.80,nz(vec2(q.x*.16667+q.y*.12,q.y*.8)+4.)*.75+nz2(q*vec2(.6667,2.5))*.25)*smoothstep(1.5,4.,y);c=mix(c,${C('#cfe4f5')},ws*.42);
 vec4 uf=cumuli(w+vec2(uTime*.035,0.),16.,2.,vec4(3.7,3.2,9.4,7.6));for(int k=uf.z>px*3.?1:0;k<2;k++){vec4 u=k==0?cumuli(w+vec2(uTime*.02,0.),9.6,8.,vec4(1.9,1.0,6.0,2.7)):uf;if(u.z<-px*2.)continue;
  float L=dot(vec3(u.xy,sqrt(max(0.,1.-dot(u.xy,u.xy)))),normalize(vec3(-.52,.72,.46)))*.8+u.w*.38+(nz(q*1.1667+5.)-.5)*.35;
  vec3 k1=mix(${C('#a9b4e4')},${C('#c9cdf0')},smoothstep(.02,.10,L));k1=mix(k1,${C('#e6e6f6')},smoothstep(.34,.42,L));k1=mix(k1,${C('#fdfbf8')},smoothstep(.58,.66,L));if(k==0)k1=mix(k1,${C('#a9d3ef')},.30);
  c=mix(c,k1,smoothstep(-px*.5,px*1.5,u.z));c=mix(c,${C('#7d97d8')},(1.-smoothstep(px*.5,px*2.,abs(u.z-px)))*smoothstep(.35,.5,nz(q*.8333+9.))*(k==0?.35:.65));}
 // mountains, two tones each, inked along the crest
 for(int k=0;k<3;k++){float f=float(k),h=(k==0?2.35:k==1?1.55:.80)+(k==0?1.0:k==1?.70:.42)*ridge(q.x+f*9.,1.4+f*2.1)+.10*nz(vec2(q.x*2.,f*5.));float g=nz(vec2(q.x*1.1667-(h-y)*.9,(h-y)*.5+f*7.));
  vec3 a=k==0?${C('#7db0de')}:k==1?${C('#5b93cb')}:${C('#4d7fb4')},b=k==0?${C('#6aa2d6')}:k==1?${C('#4a80bb')}:${C('#5f8f9a')};vec3 m=mix(a,b,smoothstep(.47,.53,g));m=mix(m,${C('#9ccbe8')},smoothstep(.9,0.,y)*(k==2?.15:.45));float in_=smoothstep(-px,px,h-y);c=mix(c,m,in_);c=mix(c,${C('#33568f')},(1.-smoothstep(px*.6,px*1.8,abs(h-y)))*(.25+.2*f));}
 // near headland and town
 vec2 p=vec2(wrp(q.x-2.3,48.),y);float hd=1.55*smoothstep(4.6,1.2,abs(p.x+.9))*(1.+.18*nz(vec2(q.x*2.,3.)))+.08*nz(vec2(q.x*5.,1.))-.09;
 float cl=floor(p.x/.62),fx=fract(p.x/.62)-.5,r1=hash11(cl+50.),bh=hd-.12+.35+.55*r1,on=step(abs(p.x+1.2),2.2);float tw=step(abs(p.x+.6),.24);if(tw>.5){bh=hd+1.55;fx=(p.x+.6)/.5;}
 float rf=bh+.26*(1.-abs(fx)*1.7);if(on>.5&&y<rf&&y>hd-.4){vec3 b=fx<.08?${C('#f4e9dc')}:${C('#a9aecb')};if(y>bh)b=fx<.05?${C('#e08c4e')}:${C('#b8653f')};else if(abs(fx)<.09&&abs(fract((y-hd)*2.4)-.5)<.2)b=${C('#6f7598')};float e=min(rf-y,.31-abs(fx)*.62);c=mix(b,${C('#5a4a6a')},(1.-smoothstep(px*.6,px*2.,abs(y-bh)))*.55);}
 if(y<hd){float g=nz(q*vec2(2.1667,.6))+.25*nz2(q*vec2(5.,2.));vec3 b=mix(${C('#8f97bd')},${C('#ecd9c0')},smoothstep(.56,.64,g+.10*p.x*-.3));b=mix(b,${C('#a9b25a')},smoothstep(.36,.26,hd-y+.25*nz(q*3.)));c=mix(b,${C('#4d5a80')},(1.-smoothstep(px,px*2.5,hd-y))*.6);}
 // low islet on the other side
 float ix=wrp(q.x-22.5,32.),ih=.72*sqrt(sat(1.-sq(ix/2.6)))*(.8+.5*nz(vec2(q.x*2.,9.)));if(y<ih){float g=nz(q*vec2(2.5,.9)+7.);vec3 b=mix(${C('#8d94b4')},${C('#e6cfae')},smoothstep(.44,.52,g));b=mix(b,${C('#a3b058')},smoothstep(.26,.18,ih-y));c=mix(b,${C('#4d5a80')},(1.-smoothstep(px,px*2.5,ih-y))*.6);}
 // haze lying on the horizon (the sea fades to the same tone) and a loose line of surf under the cliffs
 c=mix(c,${C('#a6d3ec')},exp(-y*2.6)*.62);float sw=.07+.11*nz(vec2(q.x*1.5+uTime*.05,3.));float ld=max(smoothstep(.10,.45,hd),smoothstep(.05,.30,ih));c=mix(c,${C('#eef7f8')},(1.-smoothstep(sw*.55,sw+px,y))*mix(.35,.85,ld)*smoothstep(.30,.48,nz(vec2(q.x*.8333+uTime*.03,7.))+.25*ld));return mix(${C('#669fcb')},c,skyIn());}`,
    surface: `
void surface(P p,inout S s){vec3 w=p.w;float n=nz3(w*1.4,p.gn),b2=nz3(w*4.3+7.,p.gn);
 if(p.m==M_WALL){vec4 b=bricks(p.l.xy,vec2(.52,.27),.7);float show=smoothstep(.60,.66,nz(p.l.xy*.75+21.)+.24*smoothstep(1.5,.0,w.y)*step(-.3,w.y)-.10*smoothstep(1.5,2.5,w.y));
  s.alb=mix(${C('#cfc6bd')},${C('#d6cec6')},n);s.alb=mix(s.alb,${C('#b9a48f')},smoothstep(.62,.8,b2)*.22);vec3 br=mix(${C('#c2a184')},${C('#d6bda0')},b.y);br=mix(br,${C('#96765f')},smoothstep(.035,.012,b.x)*.75);s.alb=mix(s.alb,br,show*.85);s.h=show*b.x*.08;s.alb*=mix(vec3(1),vec3(.86,.83,.84),smoothstep(.55,.9,nz2(p.l.xy*vec2(2.4,.5)+3.))*.5);}
 else if(p.m==M_TRIM){s.alb=mix(${C('#b9a48c')},${C('#cdbba4')},sat(p.tint*.7+n*.4-.05));s.alb*=.94+.1*b2;}
 else if(p.m==M_ROOF){float col=floor(p.l.x+.5),fx=abs(fract(p.l.x+.5)-.5)*2.,yy=p.l.y+.30*fx*fx+hash11(col)*.18,rw=floor(yy),fy=fract(yy);float h=hash12(vec2(col,rw));s.alb=mix(${C('#b65a30')},${C('#cd753b')},sat(h*.5+n*.5-.05));s.alb=mix(s.alb,${C('#dd9450')},step(.86,h)*.6);s.alb*=mix(1.06,.74,smoothstep(.55,1.,fx));s.alb*=mix(1.,mix(.58,1.10,smoothstep(.06,.24,fy)),smoothstep(.17,.05,p.px*3.));}
 else if(p.m==M_WOOD){float g=grain(vec2(p.l.x*2.+p.tint*7.,p.l.y*9.+p.l.z*2.));s.alb=mix(${C('#6f4735')},${C('#9a6a4c')},sat(g*.55+p.tint*.5-.05));}
 else if(p.m==M_A){s.alb=mix(${C('#28578c')},${C('#4178ae')},p.tint*.6+n*.3);}
 else if(p.m==M_C){s.alb=${C('#b5672f')};}
 else if(p.m==M_B){s.alb=mix(${C('#ffffff')},${C('#3f4454')},smoothstep(.80,.86,p.l.x));}
 else if(p.m==M_PATH){vec4 b=bricks(p.l.zx+vec2(.1),vec2(.55,.45),.7);float st=step(p.tint,.501)*step(.499,p.tint);s.alb=mix(${C('#b7a690')},${C('#d3c4ab')},sat(b.y*.5*st+p.tint*.4+n*.3));s.alb=mix(s.alb,${C('#7f6c62')},smoothstep(.03,.01,b.x)*.6*st);}
 else if(p.m==M_ROCK){vec2 q=tri2(w,p.gn);float f=brush(q*1.3);s.alb=mix(${C('#b39f87')},${C('#d2c3ab')},sat(f*1.2-.1+p.tint*.2));s.alb=mix(s.alb,${C('#a98a70')},smoothstep(.56,.62,nz(vec2(q.x*2.2,q.y*.6)+9.))*.42);s.alb=mix(s.alb,${C('#c98f5e')},smoothstep(.62,.66,nz2(q*vec2(1.3,.8)+3.))*.45);s.alb=mix(s.alb,${C('#9aa253')},step(.98,p.gn.y*.8+n*.55)*.85);s.alb=mix(s.alb,${C('#5f7a78')},smoothstep(.4,.05,w.y-uWater)*.65);s.h=f*.04;}
 else if(p.m==M_GROUND){float f=fb(w.xz*1.6);s.alb=mix(${C('#878a42')},${C('#aea55b')},smoothstep(.36,.62,f));s.alb=mix(s.alb,${C('#77803a')},smoothstep(-.1,-.28,w.y)*.6);s.alb=mix(s.alb,${C('#c6b483')},smoothstep(.64,.7,nz(w.xz*.9+31.))*.5);}
 else if(p.m==M_LEAF){bool dk=p.l.z>5.5&&p.l.z<6.5;float t=sat(p.tint*.35+n*.35+.28*sat(p.gn.y)-p.aux*.35);s.alb=dk?mix(${C('#3d5b3a')},${C('#6f8a4a')},t):mix(${C('#707f38')},${C('#b3b159')},t);s.sss=.4;}
 else if(p.m==M_FLOWER){s.alb=mix(${C('#b52a80')},${C('#e05aa8')},sat(p.tint*.8+n*.3));s.alb=mix(s.alb,${C('#eb8ab8')},step(.9,p.tint)*.7);s.sss=.5;}
 else if(p.m==M_GLOW){s.alb=${C('#f2d06a')};}
 else if(p.m==M_TRUNK){s.alb=${C('#6b4a38')};}
 else if(p.m==M_GLASS){s.alb=mix(${C('#4a2f2c')},${C('#7a4a33')},step(.5,fract(p.l.y*3.))*.4);}
 else if(p.m==M_METAL){s.alb=${C('#4a5a78')};}
 else if(p.m==M_CLOTH){s.alb=${C('#3f6fae')};}
 else if(p.m==M_WATER){vec2 q=camQ(w.xz),qa=across(w.xz),sh=shore(w.xz);float hz=toHz(),lowv=1.-smoothstep(.80,.96,uView.y),br=brush(q*vec2(.24,.26)+vec2(uTime*.02,0.));
  float up=-q.y;vec3 c=mix(${C('#3372ac')},${C('#3f7fb6')},br);c=mix(c,${C('#2a619a')},smoothstep(.46,.62,nz(q*vec2(.09,.2)+5.))*.60);
  c=mix(c,${C('#28648f')},smoothstep(-6.,-15.,up-q.x*.35)*.65*(1.-lowv));c=mix(c,${C('#6fa9cf')},smoothstep(9.,30.,up-q.x*.6)*.8*(1.-lowv));c=mix(c,mix(${C('#2266b0')},${C('#2f7cc4')},br),smoothstep(7.,2.,hz)*lowv);c=mix(c,${C('#a6d3ec')},exp(-hz*2.2)*lowv*.62);c=mix(c,${C('#5d9fc6')},smoothstep(.56,.60,nz(vec2(q.x*.16+q.y*.05,q.y*.75)+vec2(1.5,3.)))*smoothstep(2.,9.,up)*.45);
  float tq=smoothstep(.40,.60,nz(qa*vec2(.12,.2)+vec2(7.,2.2))*.5+.36*smoothstep(8.,1.,sh.y)+.12*smoothstep(-3.,9.,qa.y))*mix(.92,.40,smoothstep(3.5,9.,sh.y));vec3 tc=mix(${C('#2b7c90')},${C('#4ba3a4')},smoothstep(.36,.62,br));tc=mix(tc,${C('#28709a')},smoothstep(.52,.66,nz2(q*vec2(.16,.3)+vec2(2.7,8.)))*.60);tc=mix(tc,${C('#8cc9ae')},smoothstep(.60,.68,nz(w.xz*.55+3.))*smoothstep(5.,1.5,sh.y)*.30);c=mix(c,tc,tq);
  vec2 k=sunk(w.xz+3.7,2.7),k0=sunk(w.xz+3.7+vec2(-.16,.30),2.7);c=mix(c,mix(${C('#1f4d66')},${C('#2a6474')},br),smoothstep(2.6,.5,sh.x+(nz(w.xz*1.1)-.5)*1.3)*.78);float kz=smoothstep(.30,.42,nz(w.xz*.22+13.)+.2*smoothstep(6.,1.5,sh.y))*smoothstep(7.5,3.5,sh.y);c=mix(c,${C('#1c4f68')},k0.x*(1.-k.x)*kz*.55);c=mix(c,mix(${C('#22566a')},${C('#62ab96')},smoothstep(.36,.80,k.y+(b2-.5)*.5)*.9),k.x*kz*.66);
  s.alb=c;}
}`,
    shade: `vec3 shade(P p,inout S s){
 if(p.m==M_WATER){vec2 sh=shore(p.w.xz),q=camQ(p.w.xz);vec3 c=s.alb;
  vec2 off=(vec2(nz(q*vec2(1.6,3.6)+uTime*vec2(.1,.06)),nz2(q*vec2(1.6,3.6)-uTime*.08))-.5)*vec2(.035,.02);vec3 m=mirror(off);float isC=smoothstep(.015,.12,length(m-${C('#8fb9dc')}));
  float mk=isC*smoothstep(.34,.50,nz(q*vec2(.7,2.4)+uTime*.05)+.30*smoothstep(3.,0.,sh.x));c=mix(c,m*m*vec3(.75,.95,.95)+${C('#1f4e63')}*.75,mk*mix(.55,.26,smoothstep(2.8,.8,sh.x)));
  c=mix(c,mix(${C('#1d3f66')},${C('#25507f')},smoothstep(.4,.6,nz(q*vec2(.8,1.8))))*mix(.8,1.,smoothstep(0.,2.,sh.x)),smoothstep(.62,.30,p.sh+(nz(p.w.xz*2.7)-.5)*.3)*.90);
  float cr=smoothstep(.64,.68,nz(q*vec2(.6,2.4)+uTime*vec2(.05,.03)))*smoothstep(.56,.62,nz2(q*.11+4.));c=mix(c,${C('#8fd0dc')},cr*.35);
  float fo=surf(p.w.xz,sh.x,.17);float w1=nz(p.w.xz*1.5+uTime*.08);float r1=band(sh.x+(w1-.5)*.5,.52,.05)*smoothstep(.5,.6,nz2(p.w.xz*1.0+3.));float r2=band(sh.y+(w1-.5)*.7,1.05,.045)*smoothstep(.52,.64,nz2(p.w.xz*.9+13.));
  float ds=smoothstep(.765,.785,nz(q*vec2(.8,3.6)+uTime*vec2(.08,.02)))*smoothstep(.65,.69,nz2(q*.17+vec2(6.3,2.1))+.12*smoothstep(8.,3.,sh.y)-.07);
  c=mix(c,${C('#f4f9f6')},max(max(fo,r1)*.95,max(r2*.6,ds*.9))*mix(.72,1.,p.sh));return c;}
 if(p.m==M_GLASS)return s.alb*mix(.55,1.1,p.sh);if(p.m==M_B)return s.alb*mix(vec3(.72,.80,.95),vec3(1.05),smoothstep(-.4,.1,s.n.y));
 if(p.m==M_WALL&&abs(p.l.z)<.52&&p.gn.y<.5&&dot(p.gn,uSun)>.1)p.sh=max(p.sh,.95*smoothstep(.52,.34,abs(p.l.z)));// sunlit reveals
 float nl=dot(s.n,uSun);if(p.m==M_LEAF||p.m==M_FLOWER)nl=nl*.75+.28*s.n.y;float d=nl*p.sh;d+=(nz3(p.w*3.1,p.gn)-.5)*.10*step(.02,d);
 float lv=smoothstep(.02,.10,d)*.62+smoothstep(.30,.46,d)*.38;bool wh=p.m==M_WALL||p.m==M_TRIM||p.m==M_B||p.m==M_PATH;
 vec3 shT=wh?vec3(.335,.365,.60):vec3(.25,.26,.45);vec3 shd=s.alb*shT*mix(.80,1.22,smoothstep(-.7,.8,s.n.y));shd+=s.alb*vec3(.30,.16,.06)*smoothstep(-.1,-.7,s.n.y)*.4;if(p.m==M_FLOWER)shd=s.alb*vec3(.55,.45,.72);
 vec3 lit=s.alb*vec3(1.78,1.60,1.40);vec3 mid=s.alb*vec3(1.30,1.10,1.02);vec3 c=mix(shd,mix(mid,lit,smoothstep(.62,1.,lv)),smoothstep(0.,.62,lv));
 c*=1.-.35*sat(p.aux)*(p.m==M_WALL?1.:0.);if(p.m==M_A)c+=.05*pow(sat(dot(s.n,normalize(uSun+p.V))),30.);return c+s.emi;}`,
    finish: `vec3 finish(vec2 uv){vec3 c=mix(sample_(uv),textureLod(tRaw,uv,0.).rgb,.5);vec2 px=uv*uRes/uS;vec4 i=idv(uv);vec2 o3=2.2/uRes*uS;bool gul=i.a>.9&&(idAt(uv+vec2(o3.x,0.))==18||idAt(uv-vec2(o3.x,0.))==18||idAt(uv+vec2(0.,o3.y))==18||idAt(uv-vec2(0.,o3.y))==18);
 vec3 l=lines(uv+(vec2(nz(px*.03),nz2(px*.03))-.5)*1.6/uRes*uS,.95);int id=idAt(uv);bool fol=id==8||id==10||id==6;bool hzl=abs(uv.y-uView.y)<.007&&(i.a>.9||id>18);float sil=l.x*(hzl||gul?0.:i.a>.9?.45:id==18?0.:fol?.35:.75);float ln=max(sil*.8,max(l.y*.36,l.z*.5)*(i.a>.9||hzl?0.:fol?.25:1.));
 c=mix(c,c*vec3(.42,.32,.36)+${S('#2c1d2a')}*.16,ln);c*=.965+.07*bristle(uv,1.6,.10);c+=(paperH(px*.9)-.36)*.035;return satu(c,1.04);}`,
  },
});
