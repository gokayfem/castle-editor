import { C, S } from '../render/common.glsl.js';
import { defineStyle, DEFAULT } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { LIB } from './_glsl.js';
import { ALIB, ASKY, ASHADE, INK, glv, glarr, lightPane, bandRing, bandFlat, facing, spray, shell } from './_a_lib.js';
const { M, TAU, PI, clamp, mix, rng } = K;

// cusped inner edge of a multifoil arch: a row of small lobes along the head
const cusps = (g, o, n, r, z) => { const P = K.resample(K.headPath(o.shape, o.w, o.h, 24), .04), y0 = o.h * .42; const Q = P.filter(p => p[1] > y0); for (let i = 0; i < n; i++) { const p = Q[Math.min(Q.length - 1, Math.floor((i + .5) / n * Q.length))]; g.with({ p: [p[0] * .985, p[1] - .01, z] }, q => q.ball(r, { seg: 8, s: [1, 1, .55] })); } };

// ---- the painted backdrop: washes of blue over cream, scrolling clouds, rose mountains and ochre dunes. World units over the horizon.
const CLOUDS = [[.8, 6.3, 3.0, 1.75], [12.1, 5.2, 1.9, 1.15], [22.9, 5.5, 2.9, 1.7], [6.5, 9.0, 3.4, 1.7], [18.2, 8.8, 2.5, 1.2], [31, 6.2, 3.0, 1.6], [41, 7.8, 3.4, 1.8], [-12, 5.8, 2.8, 1.5], [-21.5, 7.9, 3.3, 1.8], [-30, 5.6, 2.5, 1.3], [-39, 6.9, 3.2, 1.7]];
const FORTS = [[9.6, .95, 1.5], [19.6, 1.2, 1.1], [-8, 1.0, 1.4], [-27, 1.1, 1.6], [-42, 1.0, 1.2], [36, 1.1, 1.5]], CYPS = [[1.7, 1.9], [2.6, 1.5], [21.6, 1.7], [23.4, 2.1], [-15.5, 1.8], [-16.4, 1.4], [-34, 2.0], [30.4, 1.7], [44.5, 1.9]];
const SKY = `
${glarr('vec4', 'CL', CLOUDS.map(glv))}
${glarr('vec3', 'FT', FORTS.map(glv))}
${glarr('vec2', 'CY', CYPS.map(glv))}
float ridge(float x,int i){if(i==0)return 1.3+4.4*pow(smoothstep(.28,.80,pnz(vec2(x,1.7),.17,1.)),1.15)+.9*(pnz(vec2(x,4.),.67,1.)-.5)+.28*(pnz2(vec2(x,1.),2.,1.)-.5);if(i==1)return 1.0+3.4*smoothstep(.34,.80,pnz(vec2(x,7.3),.17,1.))+.6*(pnz(vec2(x,3.),.5,1.)-.5)+.12*(pnz2(vec2(x,6.),2.,1.)-.5);if(i==2)return 1.35+1.9*(pnz(vec2(x,11.),.17,1.)-.42)+.25*(pnz(vec2(x,2.),.5,1.)-.5);return .62+1.1*(pnz(vec2(x,5.6),.34,1.)-.45);}
vec3 sandCol(vec2 q){float m=mottle(q*vec2(1.,2.2));return mix(${C('#dcb07a')},${C('#f2ddb4')},smoothstep(.34,.64,m));}
vec3 scene(vec2 q){
 float m=mottle(q),m2=pnz(q+vec2(0.,9.),.17,.22),g=grain(q*2.4);
 vec3 c=mix(${C('#f6e6c6')},${C('#a9c2bd')},smoothstep(1.5,6.5,q.y+(m-.5)*3.2+(m2-.5)*4.));c=mix(c,${C('#6fa3b0')},smoothstep(6.5,13.5,q.y+(m-.5)*4.5+(m2-.5)*6.));c=mix(c,${C('#f3dfc0')},smoothstep(.52,.74,m2)*.6*smoothstep(12.,5.,q.y));c*=.95+.10*m+.05*(g-.5);
 for(int i=0;i<${CLOUDS.length};i++){vec4 k=CL[i];float fi=float(i);vec2 p=vec2(wrap96(q.x-k.x-.6*sin(uTime*.035+fi)),q.y-k.y);if(abs(p.x)>k.z*2.1||p.y<-.9||p.y>k.w*1.35)continue;
  // two trailing scarves, then the curled body
  float st=max(streak(p+vec2(-k.z*.35,.10),k.z*1.55,.24,fi),streak(p+vec2(k.z*.75,.42),k.z*1.0,.15,fi+5.));vec3 cw=mix(${C('#e9cf9e')},${C('#fbf1da')},smoothstep(-.15,.15,p.y+.2*(m-.5)));c=mix(c,cw,smoothstep(-.005,.02,st));c=mix(c,${C('#a9803f')},smoothstep(.028,.0,abs(st-.012))*.8);
  vec4 l=cumulus(p,k.z,k.w,fi);if(l.x>0.){vec3 f=mix(${C('#dcb77c')},${C('#fcf3de')},smoothstep(-.8,.35,l.y+.7*(nz(p*1.6)-.5)));f=mix(f,${C('#e9d2a6')},step(.66,l.z)*.5);float cu=smoothstep(.13,.05,abs(fract(l.w)-.5))*smoothstep(.10,.18,l.x)*step(.42,l.z);f=mix(f,mix(${C('#b98a45')},${C('#d8ad5c')},g),max(cu*.75,smoothstep(.045,.018,abs(l.x-.025))));c=f;}}
 for(int i=0;i<4;i++){float y=ridge(q.x,i),dy=y-q.y;if(dy<0.)continue;float fi=float(i);vec2 a=vec2(q.x*.67+dy*.85,dy*.9+fi*4.),b=vec2(q.x*.67-dy*.7,dy*.8+fi*7.);float fa=pnz(a*1.5,.34,.6),fb1=pnz2(b*1.5,.34,.6),fc=smoothstep(.47,.53,fa)*.55+smoothstep(.45,.55,fb1)*.45;
  vec3 hi=i==0?${C('#c9a0a6')}:i==1?${C('#e0a287')}:i==2?${C('#efc894')}:${C('#e8c98f')},lo=i==0?${C('#8f6c84')}:i==1?${C('#b4685c')}:i==2?${C('#cf8f66')}:${C('#c49a5e')};vec3 h=mix(lo,hi,sat(fc*.8+.35*(m-.3)));if(i>1)h=mix(h,lo,smoothstep(.10,.03,abs(fract(dy*1.1+.5*pnz(q,.5,.3))-.5))*.35);
  c=mix(h,${C('#f3dcb6')},smoothstep(.2,i==0?4.2:i==1?2.8:1.8,dy)*(i<2?.72:.45));c*=.95+.1*m;c=mix(c,${C('#7a4a40')},smoothstep(.045,.012,dy)*(i==0?.45:.6));
  if(i==1)for(int j=0;j<${FORTS.length};j++){vec2 p=vec2(wrap96(q.x-FT[j].x),q.y);float H=FT[j].y,W=FT[j].z;if(abs(p.x)>W*1.3||p.y>H*2.6)continue;float x=abs(p.x),cr=.07*step(.5,fract(p.x*4.)),e=min(W-x,H+cr-p.y);float t1=p.x+W*.8,t2=p.x-W*.45;e=max(e,min(.26-abs(t1),H*1.55+cr-p.y));e=max(e,min(.2-abs(t2),H*1.4+cr-p.y));e=max(e,.24-length(vec2(t2,p.y-H*1.4)*vec2(1.,.8)));if(e>0.){c=mix(${C('#b98084')},${C('#dfb59b')},smoothstep(H*1.5,0.,p.y+.3*p.x));if(length(vec2(t2,p.y-H*1.45))<.26&&p.y>H*1.43)c=${C('#5f9d98')};c=mix(c,${C('#7a4a40')},smoothstep(.03,.008,e)*.6);}}}
 // oasis: palms' cousins, orchard crowns and cypresses along the plain
 vec3 w1=crowns(q-vec2(0.,.16-1.3*smoothstep(.50,.40,pnz(vec2(q.x,0.),.17,1.))),.8,.72,4.);if(w1.x>0.){c=mix(${C('#6f7a55')},${C('#b9b27a')},smoothstep(-.4,.8,w1.y+.6*(nz2(q*6.)-.5)));c=mix(c,${C('#4f5136')},smoothstep(.05,.015,w1.x)*.6);}
 for(int i=0;i<${CYPS.length};i++){vec2 p=vec2(wrap96(q.x-CY[i].x),q.y-.05);float H=CY[i].y,t=p.y/H;if(t<0.||t>1.||abs(p.x)>.5)continue;float e=.24*pow(sat(sin(3.14*sat(t*.88+.08))),.8)*(1.-.3*t)+.05*(nz2(p*9.)-.5)-abs(p.x);if(e>0.){c=mix(${C('#33432f')},${C('#74804f')},smoothstep(.3,.7,nz2(p*vec2(9.,4.))-.6*p.x));c=mix(c,${C('#2a3324')},smoothstep(.035,.01,e)*.6);}}
 {float e=q.y-.17+.5*(pnz(vec2(q.x,1.),.5,1.)-.5)+.10*(pnz(vec2(q.x,2.),3.,1.)-.5);c=mix(c,sandCol(q),smoothstep(.03,-.03,e));c=mix(c,${C('#9a6a48')},smoothstep(.035,.0,abs(e))*.45*smoothstep(.4,.6,pnz(q,1.,1.)));}
 return c*(.97+.05*g);}
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5){float y=max(rd.y,0.);return mix(${C('#efe2c9')},${C('#a7c0c4')},sqrt(y));}return scene(skyQ(uv));}
`;

// ---- glazed vaults over the halls: a flared eave, a pointed arc, and a mosaic spandrel closing the end over the straight gable
/** Half profile, eave to crown: [distance from the ridge, height]. */
const vault = (hw, rise, lip = .2, n = 13) => { const ex = hw + .1, c = ex * .42, R = ex + c, f = Math.acos(c / R), y0 = lip * 1.15; return [[ex + lip, 0], [ex + lip * .92, lip * .28], [ex + lip * .3, lip * .8], ...K.sample(t => [R * Math.cos(f * t) - c, y0 + (rise + .3 - y0 * .4) * Math.sin(f * t) / Math.sin(f) + .07 * t ** 9], n)]; };
const spire = (g, p, s) => K.finial(g, p, s, s * .15, { prof: [[1.4, 0], [1.1, .06], [.5, .12], [.95, .24], [1, .34], [.45, .46], [.25, .54], [.5, .64], [.3, .74], [.1, .84], [.01, 1]] });
function vaultRoof(g, { L, D, y, rise, small }) {
  const hw = D / 2, k = small ? .45 : 1, V = vault(hw, rise, .22 * k, small ? 7 : 14).map(([z, h]) => [z, y + h]), P = [...V, ...V.slice(0, -1).reverse().map(([z, h]) => [-z, h])], X = L / 2 + .1 * k; shell(g, P, -X, X, M.H);
  g.set(M.TRIM, .7); for (const s of [1, -1]) K.slab(g, L + .22 * k, .09 * k, .2 * k, [0, y - .05, s * (hw + .16 * k)], { r: .02 }); if (!small) for (const s of [1, -1]) { g.set(M.B, .5); bandFlat(g, -L / 2, L / 2, y - .38, y - .1, s * (hw + .03), s); g.set(M.TRIM, .6); K.slab(g, L + .1, .06, .08, [0, y - .4, s * (hw + .03)]); }
  for (const s of [1, -1]) g.with({ p: [s * (X - .1 * k), 0, 0], r: [0, s * PI / 2, 0] }, q => {
    const A = P.slice(2, -2), O = A.map(([z, h]) => [z * .985, h - .02]); q.set(M.G, .5); q.extrude([...O, [-hw + .02, y - .12], [0, y + rise - .14], [hw - .02, y - .12]], .16 * k, { bevel: .01, bs: 1 });
    q.set(M.TRIM, .85); q.tube(A.map(([z, h]) => [z * .99, h - .05 * k, .1 * k]), .085 * k, { seg: 6, raw: true }); q.set(M.METAL, .5); q.tube(A.map(([z, h]) => [z * 1.005, h + .02 * k, .06 * k]), .04 * k, { seg: 5, raw: true });
    if (!small) { q.set(M.TRIM, .6); for (const e of [1, -1]) beamTo(q, [e * hw, y - .1], [0, y + rise - .12], .09, .1); }
  });
  const cy = V[V.length - 1][1]; g.set(M.METAL, .5); g.tube([[-X, cy, 0], [0, cy + .01, 0], [X, cy, 0]], .05 * k, { seg: 6 }); if (small) { spire(g, [X - .05, cy, 0], .3); return; } const n = Math.max(2, Math.round(L / 1.9)); for (let i = 0; i <= n; i++) spire(g, [mix(-X + .08, X - .08, i / n), cy - .02, 0], i === 0 || i === n ? .62 : .36);
  for (let i = 1; i < n * 2; i++) { const x = mix(-X, X, i / n / 2); g.set(M.TRIM, .9); g.tube(P.slice(3, -3).map(([z, h]) => [x, h, z]), .028, { seg: 5, raw: true, cap: false }); }
}
const beamTo = (g, a, b, w, d) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); g.with({ p: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, .02], r: [0, 0, Math.atan2(dy, dx)] }, q => q.box(l, w, d, { r: .015 })); };
/** Little glazed dome on a gilt ring, for posts and belfries. */
const cupola = (g, y, r) => { g.set(M.ROOF, .2); g.lathe([[r * .9, y - .02], [r * 1.24, y - .05 * r], [r * 1.26, y + .03 * r], [r * 1.02, y + .2 * r], [r * .98, y + .3 * r]], { seg: 24, vy: true, crease: 40 }); g.set(M.METAL, .5); for (const [q, h] of [[1.25, 0], [.99, .32]]) g.lathe([[r * q - .01, y + h * r - .025], [r * q + .025, y + h * r], [r * q - .01, y + h * r + .025]], { seg: 24 }); g.set(M.ROOF, .7); g.lathe(K.sample(t => { const a = t * PI / 2; return [Math.max(r * (.96 + .08 * Math.sin(t * PI)) * Math.cos(a) ** .9, .012), y + r * (.32 + 1.25 * Math.sin(a) + .16 * t ** 6)]; }, 11), { seg: 24, vy: true }); spire(g, [0, y + r * 1.7, 0], r * 1.5); };

export default defineStyle({
  id: 'persian', n: 13, name: 'Persian miniature', blurb: 'Sandstone and turquoise domes inked on a sheet of cream paper.', accent: '#1fb6c9', chrome: { bg: '#f1e6d3', ink: '#4a3324', hi: '#1f7f8c' },
  sun: { az: 42, el: 54, color: '#fff0d4', int: 2, soft: .0011 }, amb: { sky: '#dccfb8', gnd: '#b3906a', k: .8 }, exposure: 1, tone: 'none', horizon: 34,
  post: { ao: { r: .8, k: .85, tint: '#5e3a2a' }, mirror: true },
  land: { rough: .16, wob: .55, dome: .1, tm: 1.9 },
  metrics: { slit: { shape: 'ogee', w: .28, h: .66 }, win: { shape: 'ogee', w: 1.0, h: 1.5 }, gate: { shape: 'ogee', w: 1.42, h: 2.75 }, gateH: 4.7, roofH: 2.0 },
  kit: {
    prof: t => 1 + .14 * (1 - t) ** 1.5, merlonN: 13, merlonH: .3, wallMerlonH: .32, drumR: .74, drumH: 1.62, drumN: 11, drumShape: 'ogee', drumIn: M.E, corbelN: 24, niche: null, pilasters: false, ringH: .62, stringcourse: false,
    merlon(g, w, h, d, c, i) { g.with({ p: [0, h / 2 - .02, 0] }, q => { q.set(M.TRIM, .12 + .2 * K.hash(i, 7), 0, 0); q.box(w * 1.06, h, d, { r: .018, jit: .012, seed: i * 2.1 }); }); },
    corbels(g, c) { const { R, H, k } = c, r = R * k.prof(1, 0, c), ro = R * k.ringOut, d = ro - r; g.set(M.WALL, .5); g.lathe([[r - .02, H - .62], [r + .06, H - .3], [ro - .07, H - .02]], { seg: 40, vy: true }); K.ring(g, k.corbelN, r, H - .3, (q, i) => { g.set(M.TRIM, K.hash(i, 3)); q.with({ p: [0, 0, d * .5] }, z => z.box(TAU * r / k.corbelN * .44, .56, d + .06, { r: .045, div: [0, 2, 0], seed: i, warp: s => { const t = clamp((s[1] + .28) / .46); s[2] = (s[2] + d * .5) * (.1 + .9 * t) - d * .5; } })); }); },
    parapet(g, c) { DEFAULT.parapet(g, c); const { R, H, k } = c, ro = R * k.ringOut; g.set(M.A, .5); const b = g.count, n = 48; for (const [v, y] of [[0, H + .1], [1, H + k.ringH - .12]]) for (let i = 0; i <= n; i++) { const a = i / n * TAU; g.v([Math.sin(a) * (ro + .015), y, Math.cos(a) * (ro + .015)], [Math.sin(a), 0, Math.cos(a)], [a * ro, v, 0], 0); } for (let i = 0; i < n; i++) g.quad(b + i, b + i + 1, b + n + 2 + i, b + n + 1 + i); g.set(M.TRIM, .8); for (const y of [H + .06, H + k.ringH - .08]) g.lathe([[ro, y - .04], [ro + .05, y], [ro, y + .04]], { seg: 44 }); },
    roof(g, c) {
      const { R, H, k, kk } = c, y = H + k.drumH, rb = R * 1.04, rd = R * .77, h = c.m.roofH * kk * .64; g.with({ p: [0, y, 0] }, q => {
        q.set(M.ROOF, .2); q.lathe([[rd * .8, .02], [rb - .03, -.10], [rb, -.07], [rb - .02, -.03], [rd + .16, .14], [rd + .06, .24]], { seg: 44, vy: true, crease: 40 }); q.set(M.METAL, .5); q.lathe([[rb - .02, -.12], [rb + .025, -.085], [rb - .01, -.04]], { seg: 44 });
        q.set(M.B, .5); const b = q.count, n = 44; for (const [v, yy, r] of [[0, .22, rd + .05], [1, .5, rd + .03]]) for (let i = 0; i <= n; i++) { const a = i / n * TAU; q.v([Math.sin(a) * r, yy, Math.cos(a) * r], [Math.sin(a), 0, Math.cos(a)], [a * rd, v, 0], 0); } for (let i = 0; i < n; i++) q.quad(b + i, b + i + 1, b + n + 2 + i, b + n + 1 + i); q.set(M.METAL, .5); for (const yy of [.22, .5]) q.lathe([[rd + .02, yy - .035], [rd + .075, yy], [rd + .02, yy + .035]], { seg: 44 });
        q.set(M.ROOF, .7); q.lathe(K.sample(t => { const a = t * PI / 2; return [Math.max(rd * (1.0 + .05 * Math.sin(t * PI)) * Math.cos(a) ** .92, .02), .5 + h * Math.sin(a) + .1 * t ** 6]; }, 18), { seg: 44, vy: true });
      });
    },
    finial(g, c) { const y = c.H + c.k.drumH + .5 + c.m.roofH * c.kk * .64; K.finial(g, [0, y + .02, 0], .95, .13, { prof: [[1.4, 0], [1.1, .06], [.5, .12], [.95, .24], [1, .34], [.45, .46], [.25, .54], [.5, .64], [.3, .74], [.1, .84], [.01, 1]] }); }, flag: null,
    towerDeco(g, c) { const { H } = c, y = H * .37; g.set(M.A, .5); bandRing(g, c, y, y + .5, .015); g.set(M.TRIM, .7); for (const q of [y, y + .5]) { const r = c.R * c.k.prof(q / H, 0, c); g.lathe([[r, q - .04], [r + .045, q], [r, q + .04]], { seg: 44 }); } },
    slit(g, c) { const z = c.m.slit; g.set(M.TRIM, .75); K.mould(g, { ...z, tw: .09, td: .08 }); K.slab(g, z.w + .22, .07, .1, [0, -.04, .02]); },
    gateTrim(g, c, s) {
      const z = c.m.gate, W = c.m.gateW, H = c.m.gateH; g.set(M.C, .5); facing(g, W - .56, -.2, H - .62, .1, .03, { ...z, w: z.w + .16, h: z.h + .1 }); g.set(M.TRIM, .8); for (const x of [-1, 1]) { K.slab(g, .27, H - .5, .2, [x * (W / 2 - .15), (H - .5) / 2, .03], { div: [0, 6, 0], loc: [x, 0, 0] }); K.slab(g, .09, H - .62, .14, [x * (W / 2 - .33), (H - .62) / 2, .06]); }
      K.slab(g, W - .1, .16, .22, [0, H - .5, .03]); K.slab(g, W - .56, .07, .14, [0, H - .64, .06]); g.set(M.TRIM, .9); K.mould(g, { ...z, w: z.w + .1, h: z.h + .06, tw: .12, td: .14, r: .04 }); cusps(g, z, 13, .085, -.02);
    },
    gateFill(g, c) { g.set(M.E, .1); lightPane(g, { ...c.m.gate, w: c.m.gate.w + .1, z: c.m.gateT * .5 - .5, flag: 0 }); },
    winTrim(g, c) { const z = c.m.win; g.set(M.D, .5); facing(g, z.w + .42, -.16, z.h + .34, .07, .02, { ...z, w: z.w + .06, h: z.h + .04 }); g.set(M.TRIM, .85); for (const x of [-1, 1]) K.slab(g, .07, z.h + .5, .13, [x * (z.w / 2 + .2), z.h / 2 + .1, .04]); K.slab(g, z.w + .5, .08, .14, [0, z.h + .37, .04]); K.slab(g, z.w + .5, .12, .24, [0, -.09, .12]); K.mould(g, { ...z, tw: .08, td: .1 }); cusps(g, z, 9, .06, .0); },
    winFill(g, c) { const z = c.m.win; g.set(M.E, .1); lightPane(g, { ...z, z: c.m.wallT * .5 - .42, flag: 0 }); g.with({ r: [0, PI, 0] }, q => lightPane(q, { ...z, z: c.m.wallT * .5 - .42, flag: 0 })); },
    wallDeco(g, c) { const { h, t, runs } = c; for (const [a, b] of runs) for (const s of [1, -1]) { g.set(M.A, .5); bandFlat(g, a, b, h - .86, h - .4, s * (t / 2 + .012), s); g.set(M.TRIM, .75); for (const y of [h - .88, h - .38]) K.slab(g, b - a, .06, .06, [(a + b) / 2, y, s * (t / 2 + .01)]); } },
    // buildings: brick halls with mosaic bands under turquoise vaults
    gable(g, c, o) { vaultRoof(g, o); }, ridge: null, dormer(g, c, x) { DEFAULT.dormer(g, { ...c, D: c.D * 1.34, H: c.H + .3 }, x); }, crocket: null,
    door(g, c) {
      const z = c.m.gate, top = Math.min(z.h + .72, (c.H ?? 9) - .32), W = z.w + .66; g.set(M.G, .5); facing(g, W, 0, top, .07, .02, { ...z, w: z.w + .1, h: z.h + .06 }); g.set(M.TRIM, .8); for (const x of [-1, 1]) K.slab(g, .13, top + .06, .16, [x * (W / 2 + .03), top / 2, .03]); K.slab(g, W + .22, .12, .19, [0, top + .03, .04]); K.mould(g, { ...z, w: z.w + .04, h: z.h + .03, tw: .09, td: .12, r: .03 }); cusps(g, z, 9, .06, -.01);
      DEFAULT.door(g, { ...c, k: Object.assign(Object.create(c.k), { gateTrim: null }) });
    },
    leanRoof(g, c) {
      const { W, D, H, rise } = c, X = W / 2 + .12, V = vault(D, rise - .1, .2, 12).map(([z, h]) => [z - D / 2, H + h]); shell(g, V, -X, X, M.H); g.set(M.TRIM, .7); K.slab(g, W + .24, .09, .2, [0, H - .05, D / 2 + .16], { r: .02 }); g.set(M.B, .5); bandFlat(g, -W / 2, W / 2, H - .36, H - .1, D / 2 + .03, 1); K.slab(g.set(M.TRIM, .6) || g, W + .1, .06, .08, [0, H - .38, D / 2 + .03]);
      for (const s of [1, -1]) { const A = V.slice(2); g.set(M.G, .5); g.with({ p: [s * (X - .1), 0, 0], r: [0, s * PI / 2, 0] }, q => { const O = A.map(([z, h]) => [-s * z, h - .02]), w = [[s * D / 2, H + rise - .12], [-s * (D / 2 - .02), H - .12]]; q.extrude([...O, ...w], .16, { bevel: .01, bs: 1 }); }); g.set(M.TRIM, .85); g.tube(A.map(([z, h]) => [s * X, h - .05, z]), .08, { seg: 6, raw: true }); g.set(M.METAL, .5); g.tube(A.map(([z, h]) => [s * (X - .04), h + .02, z]), .038, { seg: 5, raw: true }); }
      g.set(M.TRIM, .7); K.slab(g, W + .24, .14, .16, [0, V[V.length - 1][1], -D / 2 + .08]); c.k.chimney(g, c, [W * .28, H + rise * .4, -D * .12], rise * .7 + .75);
    },
    chimney(g, c, p, h) { const w = .46; g.with({ p }, q => { q.set(M.WALL, .6); q.with({ p: [0, h / 2, 0] }, b => b.box(w, h, w, { r: .025, div: [0, 3, 0], loc: [2, 4 + h / 2, 0] })); q.set(M.TRIM, .8); for (const y of [h - .62, h]) K.slab(q, w + .12, .08, w + .12, [0, y, 0], { r: .02 }); for (let i = 0; i < 4; i++) q.with({ r: [0, i * PI / 2, 0] }, b => { b.set(M.E, .3); for (const x of [-.13, 0, .13]) K.slab(b, .075, .42, .02, [x, h - .3, w / 2], { r: .005 }); }); cupola(q, h + .05, w * .42); }); }, // a wind-catcher
    pinnacle(g, c, p, s) { const h = s * 1.5; g.with({ p }, q => { q.set(M.WALL, .6); q.with({ p: [0, h / 2, 0] }, b => b.box(s, h, s, { r: .03, loc: [1, 4, 0] })); q.set(M.TRIM, .8); K.slab(q, s + .12, .09, s + .12, [0, h, 0], { r: .02 }); K.slab(q, s + .08, .07, s + .08, [0, .04, 0], { r: .02 }); for (let i = 0; i < 4; i++) q.with({ r: [0, i * PI / 2, 0] }, b => { b.set(M.G, .5); b.with({ p: [0, h * .16, s / 2 + .006] }, w => K.pane(w, { shape: 'ogee', w: s * .56, h: h * .66 })); }); cupola(q, h + .06, s * .5); }); },
    spanMat: M.F,
    deck(g, c) { const { L, w } = c; g.set(M.PATH, .5); g.with({ p: [0, -.02, L / 2 - .9] }, q => q.box(w * .96, .14, L + 2.6, { r: .04, div: [0, 0, Math.ceil(L / .6)], loc: [0, 0, L / 2 - .9] })); g.set(M.TRIM, .7); for (const s of [1, -1]) K.slab(g, .1, .08, L + .4, [s * w * .455, -.17, L / 2], { div: [0, 0, 8] }); },
    railH: .36,
    landing(g, c) { const { L, w } = c; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { g.set(M.TRIM, K.hash(i, j, 4)); K.slab(g, .6, .1, .5, [(i - 1) * .62, .0, L + .55 + j * .52], { seed: i * 3 + j, r: .02 }); } },
    cliffOpt: { w: [.8, 2.0], flare: .22, bevel: .08, drop: .66, split: 0, jit: .06, out: .02 }, boulderOpt: { density: .42, s: [.45, 1.05], out: .28, bevel: .26, round: .95, planes: 12 }, turfOpt: { droop: .26, out: .14, drip: .8 },
    cliff(g, c, loop, y1) { DEFAULT.cliff(g, c, loop, y1); const R = rng(5), n = Math.round(loop.len * .3); for (let i = 0; i < n; i++) { const p = loop[Math.floor((i + R()) / n * loop.length) % loop.length], s = R.range(.35, .75); g.set(M.ROCK, R()); g.with({ ...K.shoreFrame(p, R.range(-.1, .3), -.75 - R() * .5) }, q => q.with({ r: [R.range(-.2, .2), R() * TAU, 0] }, z => z.stone(s * 1.2, s * .8, s, { seed: i + 90, bevel: s * .26, round: .95 }))); } },
    dress(g, c) {
      const { land, plan } = c; c.k.rimTufts(g, c, { s: .8, skip: .55 });
      K.scatter(land, .7, 1, (x, z, d, f, r) => { if (d > -.2 || f < .1 || c.onPath(x, z)) return; if (r() < .4) K.tuft(g, [x, land.top(x, z), z], r.range(.14, .3), 8, r); });
      K.scatter(land, 1.1, 2, (x, z, d, f, r, isl) => { if (isl || d > -.45 || f < .22 || f > 1.3 || c.onPath(x, z, .35)) return; const y = land.top(x, z), s = r.range(.22, .4); if (r() < .42) K.bush(g, [x, y + s * .4, z], s, { R: r, leaf: .13 }); });
      plan.s.towers.forEach((t, i) => { // cypresses behind the outer towers, one pomegranate in front
        const r = rng(i + 3), q = plan.tr(t), put = (a, k, fn) => { const x = t.x + Math.sin(a) * q * k, z = t.z + Math.cos(a) * q * k; if (land.d(x, z) < -.3 && land.foot(x, z) > .1 && !c.onPath(x, z, .3)) fn(x, land.top(x, z), z); };
        const near = (a, k, fn) => { for (let j = 0, ok = 0; j < 14 && !ok; j++) put(a, k - j * .12, (x, y, z) => { ok = 1; fn(x, y, z); }); };
        if (i % 3 === 0) { near(-2.95, 2.75, (x, y, z) => K.cypress(g, [x, y, z], 2.5, .27, { R: r, n: 170 })); near(2.95, 2.6, (x, y, z) => K.cypress(g, [x, y, z], 2.8, .28, { R: r, n: 170 })); }
        if (i === 0) near(-1.2, 2.4, (x, y, z) => K.tree(g, [x, y, z], 2.75, { R: r, arms: 7, cloud: (qg, e, rr) => { spray(qg, e, rr * .6, 14, .3, r, { w: .5 }); spray(qg, e, rr * 1.1, 34, .3, r, { w: .42 }); const a = -PI / 4 + r.range(-1.2, 1.2), p = [e[0] + Math.sin(a) * rr * .8, e[1] - rr * r.range(-.1, .5), e[2] + Math.cos(a) * rr * .8]; qg.set(M.FLOWER, r(), 0, 0); qg.with({ p }, w => { w.ball(.145, { seg: 10 }); w.with({ p: [0, -.15, 0] }, v => v.lathe([[.03, .04], [.05, -.02], [.0, -.01]], { seg: 6 })); }); } }));
      });
    },
  },
  glsl: {
    lib: LIB + ALIB + ASKY + SKY + `
// strapwork band: cobalt ground, cream lattice, gold lozenges
vec3 tileBand(vec2 p,float h){vec2 q=vec2(p.x/h,p.y);float e=min(q.y,1.-q.y);vec2 f=vec2(fract(q.x)-.5,q.y-.5);float a=abs(abs(f.x)+abs(f.y)-.5)*.7,b=abs(abs(abs(f.x)-.5)-abs(f.y))*.7;float lat=min(a,b);float loz=abs(f.x)+abs(f.y);vec3 c=mix(${C('#3f597c')},${C('#5a7d98')},hash12(floor(vec2(q.x*2.,q.y*3.))));c=mix(c,${C('#d9a441')},smoothstep(.26,.23,loz));c=mix(c,${C('#2c8f93')},smoothstep(.13,.10,loz));float sd=abs(abs(f.x)-.5)+abs(f.y);c=mix(c,${C('#4aa39c')},smoothstep(.24,.21,sd));c=mix(c,${C('#efe0bd')},smoothstep(.055,.035,lat));c=mix(c,${C('#e8d3a4')},smoothstep(.085,.065,e));return c;}
/// eight-point star field, a girih in its simplest form
vec3 stars(vec2 p,vec3 ground,vec3 star,vec3 fill){vec2 f=fract(p)-.5;vec2 a=abs(f),r=abs(rot(.7854)*f);float s=min(max(a.x,a.y),max(r.x,r.y)),s2=max(max(a.x,a.y),max(r.x,r.y));float st=max(min(max(a.x,a.y),9.),0.);float star8=min(max(a.x,a.y)*1.,max(r.x,r.y));vec3 c=ground;float k=length(max(abs(abs(f)-.5)-.0,0.));c=mix(c,fill,smoothstep(.27,.24,abs(a.x-.5)+abs(a.y-.5)));c=mix(c,${C('#efe0bd')},smoothstep(.335,.315,star8));c=mix(c,star,smoothstep(.285,.265,star8));c=mix(c,ground,smoothstep(.15,.13,s2));c=mix(c,${C('#efe0bd')},smoothstep(.07,.05,length(f)));return c;}
/// lozenge carpet for the deck
vec3 carpet(vec2 p){vec2 f=fract(p)-.5;float id=mod(floor(p.y),2.),l=abs(f.x)+abs(f.y),n=nz(p*7.);vec3 cr=${C('#ead9b4')},A=mix(${C('#c39a4a')},${C('#e2bd6c')},n),B=mix(id<.5?${C('#6c8896')}:${C('#5b7597')},${C('#8fa6a2')},n);vec3 c=mix(B,A,smoothstep(.80,.83,l));vec2 g=abs(fract(vec2(f.x+f.y,f.y-f.x)*3.)-.5);c=mix(c,cr,smoothstep(.10,.04,min(g.x,g.y))*.75);c=mix(c,cr,smoothstep(.028,.014,abs(l-.5)));c=mix(c,cr,smoothstep(.022,.01,abs(l-.80)));c=mix(c,A,smoothstep(.215,.20,l));c=mix(c,cr,smoothstep(.02,.008,abs(l-.215)));return c;}`,
    sky: '',
    surface: `
vec3 sand(P p,inout S s){float n=fb(p.l.xy*.8+p.w.xz*.2),n2=nz2(p.l.xy*.45+3.);vec4 b=bricks(p.l.xy,vec2(.56,.27),.6);float y=max(p.l.y,p.w.y-1.9)+(n-.5)*.35;
 vec3 c=mix(${C('#c07a48')},${C('#e2a76d')},sat(n*.9+b.y*.35-.1));c=mix(c,${C('#b8623c')},smoothstep(.45,.72,n2)*.55);
 vec3 red=mix(${C('#a8472f')},${C('#c9694a')},b.y);vec3 cr=mix(${C('#dcbf95')},${C('#f3e2c2')},b.y);
 float rb=smoothstep(1.55,1.25,y)*smoothstep(.62,.72,y);c=mix(c,red,smoothstep(2.0,1.35,y)*.45);c=mix(c,red,rb*.85);c=mix(c,cr,smoothstep(.72,.62,y));
 float show=mix(.35,.9,smoothstep(2.3,1.2,y))*smoothstep(.25,.5,nz(p.l.xy*.9+5.));c=mix(c,c*.55,smoothstep(.022,.0,b.x)*show);c=mix(c,c*mix(.86,1.12,b.y),.6);s.h=b.x*.03;return c;}
void surface(P p,inout S s){vec3 w=p.w;float n=nz3(w*1.4,p.gn);
 if(p.m==M_WALL)s.alb=sand(p,s);
 else if(p.m==M_TRIM)s.alb=mix(${C('#c98f5c')},${C('#f0d3a4')},sat(p.tint*.7+n*.3+.25*step(.7,p.gn.y)));
 else if(p.m==M_ROOF){float a=atan(p.w.x,p.w.z);vec3 t=mix(${C('#2f7f7b')},${C('#62ad9f')},smoothstep(.15,.85,nz3(w*1.3,p.gn)));vec2 g=vec2(fract(atan(p.gn.x,p.gn.z)*22./TAU)-.5,fract(p.l.y*4.6)-.5);float ln=smoothstep(.09,.02,min(.5-abs(g.x),.5-abs(g.y)));t*=mix(.88,1.1,hash12(floor(vec2(atan(p.gn.x,p.gn.z)*22./TAU,p.l.y*4.6))));t=mix(t,t*.62,ln*.6);t=mix(t,${C('#a8dccb')},smoothstep(.93,.99,dot(p.gn,normalize(vec3(-.25,.85,.55))))*.7);s.alb=t;}
 else if(p.m==M_H){vec2 q=p.l.xy*4.6;vec3 t=mix(${C('#2f7f7b')},${C('#62ad9f')},smoothstep(.15,.85,nz3(w*1.3,p.gn)));vec2 f=abs(fract(q)-.5),id=floor(q);t*=mix(.86,1.12,hash12(id));t=mix(t,t*.62,smoothstep(.09,.02,.5-max(f.x,f.y))*.6);t=mix(t,${C('#a8dccb')},smoothstep(.90,.99,dot(p.gn,normalize(vec3(-.1,.9,.45))))*.45);s.alb=t;}
 else if(p.m==M_G)s.alb=stars(p.l.xy*3.6+vec2(.5,.1),${C('#4a658c')},${C('#dcae55')},${C('#4a9a97')});
 else if(p.m==M_WOOD){float g=nz(vec2(p.l.x*9.,p.l.y*1.3));s.alb=mix(${C('#5b3522')},${C('#94603a')},g);vec2 f=abs(fract(p.l.xy*vec2(5.,3.2))-.5);s.alb=mix(s.alb,${C('#c99a55')},smoothstep(.055,.02,abs(f.x+f.y-.4))*.7);}
 else if(p.m==M_METAL){s.alb=${C('#c1913f')};}
 else if(p.m==M_A)s.alb=tileBand(p.l.xy,.52);
 else if(p.m==M_B){vec2 q=vec2(p.l.x*3.4,p.l.y);vec2 f=vec2(fract(q.x)-.5,q.y-.5);vec3 c=${C('#d9b06a')};c=mix(c,${C('#2f6f7c')},smoothstep(.30,.26,length(f*vec2(1.,.9))));c=mix(c,${C('#e9cf95')},smoothstep(.14,.1,length(f)));s.alb=c;}
 else if(p.m==M_C){ // pishtaq: tile frame, inscription line, spandrel field
  vec2 q=p.l.xy;float W=1.07,H=4.08;float e=min(W-abs(q.x),H-q.y);vec3 c;
  if(e<.36){vec2 u=e==W-abs(q.x)?vec2(q.y,e/.36):vec2(q.x,e/.36);c=stars(vec2(u.x/.36,u.y),${C('#4a658c')},${C('#cda55c')},${C('#3e98a0')});c=mix(c,${C('#efe0bd')},smoothstep(.10,.06,min(u.y,1.-u.y)));}
  else{vec2 u=q*2.5;c=mix(${C('#435d88')},${C('#5a7898')},nz(u*2.));vec2 f=fract(u+vec2(.0,.25)*floor(u.x))-.5;float fl=length(f)+.08*sin(atan(f.x,f.y)*6.);c=mix(c,${C('#cfa65a')},smoothstep(.26,.22,fl));c=mix(c,${C('#efe0bd')},smoothstep(.12,.08,fl));float vn=abs(length(f-vec2(.5,0.))-.36);c=mix(c,${C('#69a9a8')},smoothstep(.05,.025,vn));}
  if(q.y<.62&&abs(q.x)>.70)c=mix(${C('#3f8f90')},${C('#e9d9ae')},smoothstep(.06,.03,abs(abs(fract(q.x*4.)-.5)+abs(fract(q.y*3.2)-.5)-.4)));
  s.alb=c;}
 else if(p.m==M_D){vec2 q=p.l.xy;s.alb=q.y<.98?mix(${C('#d9ab73')},${C('#ecd0a0')},n):stars(q*3.6+vec2(.5,.1),${C('#5f7f98')},${C('#dcae55')},${C('#4a9a97')});}
 else if(p.m==M_F){vec3 st=mix(${C('#c58551')},${C('#e6b57f')},n);bool side=abs(p.gn.y)<.3&&abs(p.l.z)>.5;s.alb=side&&p.l.y>-1.75?stars(vec2(p.l.x,p.l.y)*3.6,${C('#2f7f8a')},${C('#d9ab55')},${C('#e6d3a2')}):st;vec4 b=bricks(side?p.l.xy:vec2(p.l.z,p.l.y),vec2(.5,.26),.5);if(!(side&&p.l.y>-1.75))s.alb*=mix(.6,1.,smoothstep(.0,.025,b.x));}
 else if(p.m==M_E)s.alb=${C('#4a2f22')};
 else if(p.m==M_PATH){if(p.gn.y>.6&&p.l.z!=0.&&abs(p.l.x)<.64&&abs(p.l.y)<.09){float z=p.l.z;float pn=fract((z+.1)/2.1);vec3 c=carpet(vec2(p.l.x/1.28+.5,(z+.1)/1.05));float ed=min(.64-abs(p.l.x),min(pn,1.-pn)*2.1);c=mix(${C('#c8955f')},c,smoothstep(.05,.075,ed));c=mix(c,${C('#efdcb3')},smoothstep(.12,.09,ed)*step(.05,ed));s.alb=c;}else{vec4 b=bricks(p.w.xz,vec2(.6,.42),.7);s.alb=mix(${C('#d3a673')},${C('#efd2a2')},b.y);s.alb=mix(s.alb,${C('#9a6a45')},smoothstep(.022,.0,b.x)*.6);}}
 else if(p.m==M_ROCK){float f=fb(tri2(w,p.gn)*1.0);vec3 a=p.tint<.42?mix(${C('#a07246')},${C('#dcb173')},smoothstep(.25,.7,f)):p.tint<.68?mix(${C('#b59f82')},${C('#e6d4b2')},smoothstep(.25,.7,f)):mix(${C('#a06d48')},${C('#d6ab7c')},smoothstep(.25,.7,f));a=mix(a,${C('#8c7a5e')},smoothstep(.62,.75,nz3(w*.8+5.,p.gn))*.6);s.alb=mix(a,a*.6,smoothstep(.35,.0,w.y-uWater)*.7);s.h=f*.1;}
 else if(p.m==M_GROUND){float f=fb(w.xz*1.1);s.alb=mix(${C('#a58d55')},${C('#d6be88')},smoothstep(.25,.75,f));s.alb=mix(s.alb,${C('#8c8a52')},smoothstep(.45,.75,nz2(w.xz*.9))*.5);s.alb*=.92+.16*grain(w.xz*4.);s.ink=mix(.15,1.,smoothstep(-.4,-.1,p.l.z))*step(.5,p.gn.y)+step(p.gn.y,.5);}
 else if(p.m==M_LEAF){s.alb=mix(${C('#5f6f45')},${C('#a3a368')},sat(p.tint*.8+p.l.y*.2*step(.5,p.l.z)));if(p.l.z<1.5&&p.l.z>.5)s.alb=mix(${C('#7d7a3c')},${C('#c2aa62')},p.tint);s.alb*=1.-.35*p.aux;s.ink=p.l.z<1.5?.1:.22;}
 else if(p.m==M_FLOWER){s.alb=mix(${C('#b52a1c')},${C('#e25a35')},sat(n*1.4-.2));}
 else if(p.m==M_TRUNK)s.alb=mix(${C('#5a3a2a')},${C('#93684a')},n);
 else if(p.m==M_GLASS)s.alb=${C('#4a2f22')};
 else if(p.m==M_WATER){s.alb=vec3(1);s.ink=smoothstep(.15,.5,toHz());}
}`,
    shade: ASHADE + `vec3 shade(P p,inout S s){
 if(p.m==M_WATER){vec2 w=p.w.xz;vec2 sh=shore(w);float n1=nz(w*.5),n2=nz2(w*1.1+3.);
  vec3 pap=${C('#f6ead8')}*vec3(.985,.945,.93)*(.95+.05*nz(w*.25)+.03*nz2(w*.9));pap=mix(pap,${C('#d9c4a2')},smoothstep(.70,.9,nz(w*.22+9.))*.25);
  float fold=refp(w).x;pap*=1.-.02*smoothstep(.004,.0,abs(fold-.41));
  // where the horizon comes into the picture the bare sheet turns into the painted plain
  float fk=farK(),hz=toHz();vec2 sq=skyQ(gl_FragCoord.xy/uRes);float pg=fk*smoothstep(5.6,.4,hz+2.6*(nz(vec2(sq.x*.33,hz*.7))-.5)+.9*(nz2(vec2(sq.x*1.3,hz*2.6))-.5));
  if(pg>.001){vec3 ld=sandCol(sq);float dn=nz(w*.11+4.)*7.+hz*.35;ld=mix(ld,${C('#c98f5e')},smoothstep(.30,.0,fract(dn))*.30);ld=mix(ld,${C('#a86f48')},smoothstep(.06,.02,abs(fract(dn)-.03))*.35*smoothstep(.45,.6,nz(w*.35)));float gs=smoothstep(.57,.66,nz(vec2(sq.x*.67,hz*1.6)+7.));ld=mix(ld,${C('#a9a468')},gs*.5);pap=mix(pap,ld*(.96+.08*nz(w)),pg*.92);
   for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 cs=vec2(2.7),id=floor(w/cs)+vec2(i,j),h=hash22(id+51.);vec2 o=(id+.5+(h-.5)*.7)*cs;if(hash12(id+9.)>.42||shore(o).y<3.2)continue;vec2 d=scr(w-o);float r=.15+.20*h.x;if(hz+d.y<r*1.9+.12)continue;d.y-=r*.55;float e=r-length(d*vec2(.74,1.12))+.13*(nz2(d*7.+h*9.)-.5);if(e<0.&&abs(d.y+r*.86)<.035&&abs(d.x+r*.5)<r*1.3)pap*=mix(1.,.80,pg);if(e>0.){vec3 lf=mix(${C('#66704a')},${C('#b3ad72')},smoothstep(-.5,.7,d.y/r-d.x/r*.6+(nz2(d*12.)-.5)));lf=mix(lf,${C('#4c4a30')},smoothstep(.05,.015,e)*.6);pap=mix(pap,lf,smoothstep(.15,.5,pg));}}}
  float lim=1.6+(nz(w*.14+2.)-.5)*.7,d=lim-sh.y;float m=smoothstep(-.012,.02,d);
  vec3 c=mix(${C('#93b0ae')},${C('#54808f')},smoothstep(.28,.42,d+(n1-.5)*.12));c=mix(c,${C('#376475')},smoothstep(.55,1.25,d+(n2-.5)*.7));c=mix(c,${C('#223f4e')},smoothstep(.55,.0,sh.x)*.7);c*=.9+.22*nz(w*1.7);
  c*=mix(vec3(1),vec3(.52,.58,.68),(1.-smoothstep(.3,.7,p.sh))*.85);
  vec2 q=vec2(w.x+w.y,w.y-w.x)*.7071;vec3 mr=mirror(vec2((nz(vec2(q.y*4.,uTime*.25))-.5)*.010,0.));c=mix(c,c*.62+mr*vec3(.16,.17,.15),smoothstep(2.2,.2,sh.x)*.75);
  float rp=brushRings(w,sh.y,.34,.018,.44,4.);float gl=smoothstep(.60,.66,nz(vec2(q.x*2.6,q.y*9.)+uTime*.03))*smoothstep(.58,.70,nz(q*vec2(.5,.22)+7.));
  c=mix(c,${C('#b9d3d3')},rp*.65);c=mix(c,${C('#d9ae55')},gl*.6*smoothstep(.3,.6,d));
  float edge=smoothstep(.035,.012,abs(d-.02));c=mix(c,${C('#5b6a66')},edge*.75);
  float ps=(1.-smoothstep(.3,.7,p.sh))*smoothstep(4.6,3.0,sh.y);pap*=mix(vec3(1),vec3(.80,.76,.74),ps*.75);
  return mix(pap,c,m);}
 if(p.m==M_METAL)return giltShade(p,s);bool rk=p.m==M_ROCK;
 return washShade(p,s,vec3(1.04,1.0,.93),rk?vec3(.55,.46,.42):vec3(.60,.49,.44),rk?.25:.5);}`,
    finish: `${INK}
vec3 finish(vec2 uv){vec3 c=sample_(uv);c=inkSoft(c,uv,${S('#54301f')},.5,.8,.32,.32);c=deckle(c,uv,.07);vec2 px=uv*uRes/uS;c=mix(c,c*.86,step(.985,hash12(floor(px*.8)))*step(.72,nz(px*.02))*.6);return contrast(satu(c,1.04),1.03,.55);}`,
  },
});
