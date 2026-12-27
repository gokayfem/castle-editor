import { C, S } from '../render/common.glsl.js';
import { carve } from '../core/mesher.js';
import { defineStyle, DEFAULT } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { ENGRAVE, gallery, lantern, spiral, windowBox } from './_ga_lib.js';
const { M, TAU, PI, clamp, mix } = K;
const INK = C('#141211'), PAPER = C('#f3eadf'), RED = C('#e8150c');

// Cloud shapes and torn strokes traced from the picture: [x, top, bottom] and [x0, y0, x1, y1, width], in thirds of a page pixel, left and right half of the page
const LT = (x, y) => [x / 3, y / 3], RT = (x, y) => [450 + x / 3, y / 3], QX = x => (x - 500) * .0253, QY = y => (322 - y) * .0253, F = v => { const s = String(+v.toFixed(3)); return s.includes('.') ? s : s + '.'; };
const CLOUDS = [
  [LT, [-160, 360, 400], [0, 290, 455], [110, 300, 425], [190, 272, 405], [265, 240, 365], [345, 295, 345], [430, 283, 338], [487, 350, 362]],
  [LT, [830, 438, 448], [900, 372, 488], [950, 335, 500], [1000, 335, 495], [1060, 322, 482], [1085, 308, 478], [1100, 309, 475], [1112, 312, 474]],
  [LT, [1138, 325, 440], [1160, 318, 500], [1230, 305, 468], [1310, 318, 460], [1370, 342, 470], [1400, 365, 520], [1440, 400, 640], [1475, 560, 690]],
  [LT, [385, 652, 660], [450, 548, 655], [520, 540, 652], [610, 530, 655], [700, 532, 675], [790, 522, 675], [835, 548, 660], [856, 575, 600]],
  [RT, [112, 610, 640], [200, 560, 690], [240, 462, 690], [275, 530, 700], [350, 515, 715], [430, 548, 745], [500, 513, 780], [780, 520, 800]],
  [RT, [1030, 540, 600], [1070, 262, 590], [1115, 215, 592], [1165, 285, 585], [1235, 345, 520], [1330, 310, 490], [1450, 290, 470], [1720, 330, 385]],
  [RT, [1050, 872, 890], [1095, 790, 884], [1165, 745, 862], [1250, 745, 875], [1350, 768, 882], [1430, 755, 850], [1480, 768, 815], [1500, 785, 800]],
  [LT, [84, 835, 850], [140, 785, 880], [225, 765, 888], [320, 815, 880], [400, 790, 885], [495, 797, 870], [540, 830, 880], [600, 880, 887]],
  [RT, [745, 690, 720], [850, 640, 700], [900, 625, 690], [960, 618, 676], [1000, 622, 668], [1035, 636, 662], [1048, 646, 656], [1056, 650, 653]],
  [RT, [836, 394, 402], [850, 386, 425], [875, 376, 434], [900, 374, 420], [915, 390, 430], [935, 393, 414], [945, 400, 410], [950, 404, 407]],
];
const CUTS = [[RT, 368, 303, 725, 458, 15], [RT, 978, 98, 1147, 160, 15], [RT, 698, 80, 782, 116, 12], [RT, 600, 198, 958, 262, 15], [RT, 1250, 246, 1470, 312, 10], [RT, 98, 440, 215, 488, 8], [RT, 48, 205, 278, 352, 26], [RT, 1040, -8, 1255, 40, 24], [RT, 520, 165, 640, 196, 14],
  [LT, 955, 250, 1395, 128, 30], [LT, 1380, 205, 1520, 120, 26], [LT, 588, 26, 500, 178, 46], [LT, 1100, -20, 1070, 138, 46], [LT, 925, 92, 1012, 58, 16], [LT, 742, 92, 698, 158, 20], [LT, 1400, 205, 1512, 278, 24], [LT, 902, 298, 916, 188, 9], [LT, 455, 152, 720, 215, 9]];
const RIDGE = [[LT, -160, 640], [LT, 0, 668], [LT, 60, 636], [LT, 130, 612], [LT, 180, 618], [LT, 240, 660], [LT, 300, 694], [LT, 400, 714], [LT, 600, 735], [LT, 800, 728], [LT, 950, 725], [LT, 1050, 700], [LT, 1125, 655], [LT, 1160, 642], [LT, 1205, 690], [LT, 1300, 718], [LT, 1400, 712], [LT, 1470, 735], [RT, 170, 738], [RT, 222, 800], [RT, 285, 744], [RT, 420, 748], [RT, 620, 720], [RT, 790, 690], [RT, 900, 660], [RT, 1045, 634], [RT, 1110, 640], [RT, 1200, 655], [RT, 1400, 690], [RT, 1510, 700], [RT, 1560, 676], [RT, 1720, 690]].map(([f, x, y]) => f(x, y));
const cloudData = `const vec3 CL[80]=vec3[80](${CLOUDS.map(([f, ...p]) => p.map(q => { const a = f(q[0], q[1]), b = f(q[0], q[2]); return `vec3(${F(QX(a[0]))},${F(QY(a[1]))},${F(QY(b[1]))})`; }).join()).join()});
const vec4 CU[18]=vec4[18](${CUTS.map(([f, a, b, c, d]) => { const p = f(a, b), q = f(c, d); return `vec4(${[QX(p[0]), QY(p[1]), QX(q[0]), QY(q[1])].map(F)})`; }).join()});
const float CW[18]=float[18](${CUTS.map(c => F(c[5] / 3 * .0253 * .5)).join()});
const vec2 RG[32]=vec2[32](${RIDGE.map(p => `vec2(${F(QX(p[0]))},${F(QY(p[1]))})`).join()});
`;

/** Turf remembers how far it lies from the rim and which way that rim faces, so the light can fall on the sunny lip only. */
const tagTurf = (g, land, n0) => { const P = g.P.a, L = g.L.a, D = g.D.a, e = .3; for (let i = n0; i < g.count; i++) { if (D[i * 4] !== M.GROUND) continue; const x = P[i * 3], z = P[i * 3 + 2], a = land.d(x + e, z) - land.d(x - e, z), b = land.d(x, z + e) - land.d(x, z - e), l = Math.hypot(a, b) || 1; L[i * 3] = Math.min(land.d(x, z), 0); L[i * 3 + 1] = a / l; L[i * 3 + 2] = b / l; } };
const SH = .77, RAMP = t => 1.24 - .27 * t ** .8, A0 = -2.36; // shaft radius and ramp radius in tower radii, where the first ramp leaves the ground
const slabs = (g, pts, d, o) => g.extrude(pts, d, { bevel: .03, ...o });
/** Square post with a wider cap. */
const post = (g, w, h, p, o = {}) => { g.set(o.mat ?? M.B, o.tint ?? .5); g.with({ p: [p[0], p[1] + h / 2, p[2]] }, q => q.box(w, h, o.d ?? w, { r: .02, loc: [p[0], p[1], p[2]] })); g.set(o.cap ?? M.C, .5); g.with({ p: [p[0], p[1] + h + .045, p[2]] }, q => q.box(w + .1, .1, (o.d ?? w) + .1, { r: .02 })); };

export default defineStyle({
  id: 'linocut', n: 21, name: 'Lighthouse linocut', blurb: 'A storm cut in lino: black ink, bare paper and one red lamp.', accent: '#ff3b1f', chrome: { bg: '#efe6da', ink: '#1a1816', hi: '#c8180e' },
  horizon: 15.8, glass: ['I'],
  sun: { az: -108, el: 33, color: '#ffffff', int: 1, soft: .0008 }, amb: { sky: '#ffffff', gnd: '#ffffff', k: 1 }, exposure: 1, tone: 'none',
  post: { ao: { k: .001 }, mirror: false, bloom: .12, bloomTh: 1.02, bloomSpread: .8, fxaa: false },
  land: { rough: .12, dome: .10 },
  metrics: { towerH: 6.62, roofH: 1, wallH: 3.7, gateT: 1.5, gateW: 2.5, gateH: 4.2, gate: { w: 1.5, h: 2.45, shape: 'rect' }, win: { w: .27, h: .56, shape: 'rect' }, slit: { w: .22, h: .56, shape: 'round' }, door: { w: .92, h: 1.6, shape: 'round' }, towerTop: 1.2, parapet: .5 },
  kit: {
    towerVariant: i => i % 2, stringcourse: false, quoins: false, corbels: null, flag: null, drumH: 0, eave: 1, tileW: .3, hallRows: 9, wallMat: M.WALL, bargeMat: M.C, roofSag: 0,
    prof: (t, a, c) => SH - .05 * clamp(t),
    towerBody(g, c) {
      const { R, H, k } = c; DEFAULT.towerBody(g, { ...c, k: Object.assign(Object.create(k), { slit: null, slitFill: null, towerFoot: null, towerDeco: null, wallMat: M.D, bodyStep: .3 }) });
      spiral(g, { H: H - .1, r: R * SH, rad: t => R * RAMP(t), R0: R * 1.2, pitch: 4.4, h: .86, y0: .5, a0: A0, th: .1 });
      g.set(M.GROUND, .3, .3); // stone apron
      g.set(M.C, .5); g.lathe(K.fillet([[R * 1.42, -.2], [R * 1.42, .07], [R * 1.36, .07], [R * 1.2, .06]], .02, 1), { seg: 56, vy: true });
      const a = -.1, r = R * RAMP(0) - .02; g.with({ p: [Math.sin(a) * r, 0, Math.cos(a) * r], r: [0, a, 0] }, q => { q.set(M.TRIM, .4); K.mould(q, { shape: 'round', w: .5, h: 1.0, z: .07, tw: .09, td: .1, r: .02 }); q.set(M.GLASS, .1, 1); K.pane(q, { shape: 'round', w: .5, h: 1.0, z: .05, aux: 1 }); });
      for (const o of c.ops) { const z = c.plan.size(o), b = o.s * TAU, r = R * (SH - .05 * clamp(o.v / H)), out = R * RAMP(clamp(o.v / H)) - r + .07; g.with({ p: [Math.sin(b) * r, o.v, Math.cos(b) * r], r: [0, b, 0] }, q => windowBox(q, z, out - .05, { mat: M.D, e: .06 })); }
    },
    towerTop(g, c) {
      const { R, H, idx } = c, q = R / 1.35, red = idx % 2; gallery(g, { y: H, R: R * 1.03, r: R * (SH - .05), mat: M.D, floorMat: M.E, th: .15, cove: .62, railH: .44, posts: Math.round(20 * q), rails: [[1, .026]], postR: .012, edgeR: .024, edges: [H - .02] });
      g.with({ s: [q, 1, q] }, z => { lantern(z, { y: H, base: [.74, .62], glass: [.71, 1.0], roof: [.86, .46], n: 8, hipR: .013, eaveR: .024, spikeMat: M.TRIM, a0: -PI / 4 + PI / 8, tint: red ? .9 : .1, bars: [.33], ball: .17, spike: .5, mats: { body: M.D, frame: M.METAL, pane: M.GLASS, roof: M.K, ball: M.K, edge: M.TRIM } });
        // the beam: a cone of light. loc = along 0..1, angle round the cone, which lamp
        const y = H + .62 + .44, d = red ? [.998, .0, -.06] : [-.43, .0, -.90], L = red ? 5.2 : 5.8, r1 = red ? .56 : .46, side = [d[2], 0, -d[0]]; z.set(M.I, red ? .8 : .2, 0, 0);
        z.surf((u, v) => { const a = u * TAU, r = mix(.13, r1, v) * (1 - .0 * v), l = mix(.5, L, v); return [d[0] * l + side[0] * Math.cos(a) * r, y + d[1] * l + Math.sin(a) * r, d[2] * l + side[2] * Math.cos(a) * r]; }, 24, 8, { loc: (u, v) => [v, u, red], sv: 1 }); });
    },
    spireRoof(g, c, y, r, kk) { const R = r * 1.0, h = 2.3 * kk; lantern(g, { y: y - .02, base: [R * .84, .08], glass: [R * .78, r * .9], roof: [R * 1.05, h * .7], n: 8, tint: .1, ball: r * .17, spike: .35, frame: .035 }); },
    battlement(g, c, a, b, s) {
      const { h, t } = c, L = b - a, z = s * (t / 2 - .07), y = h - .16; if (L < .1) return; g.set(M.B, .5); g.with({ p: [(a + b) / 2, y, z] }, q => q.box(L, .4, .16, { r: .02, loc: [(a + b) / 2, y, z] })); g.set(M.TRIM, .5); K.slab(g, L, .05, .06, [(a + b) / 2, h + .055, z + s * .065], { r: .015, loc: [a, 0, 0] }); if (s > 0) { g.set(M.TRIM, .5); K.slab(g, L, .022, .05, [(a + b) / 2, h - .36, s * t / 2 + .012], { r: .008, loc: [a, 0, 0] }); }
    },
    gatehouse: null, merlonGap: 9,
    gateTrim(g, c) { // stepped lintel between two square piers that stand above the walk
      const { w, h } = c.m.gate, H = c.h ? c.h + .22 : h + .7; g.set(M.B, .5); if (c.t < .5) { K.mould(g, { shape: c.m.gate.shape, w, h, tw: .12, td: .1, r: .02 }); g.set(M.TRIM, .5); K.mould(g, { shape: c.m.gate.shape, w, h, tw: .03, td: .13, r: .01 }); return; }
      for (const s of [-1, 1]) post(g, .42, H + .4, [s * (w / 2 + .3), -.3, .1], { mat: M.B, d: .46 }); for (const [i, y] of [[0, h + .16], [1, h + .5]]) { g.set(M.B, .5); K.slab(g, w + .2, .3, .12 + i * .07, [0, y, .03 + i * .035], { r: .02, loc: [0, y, 0] }); g.set(M.TRIM, .5); K.slab(g, w + .2, .022, .03, [0, y + .15, .1 + i * .07], { r: .008 }); } g.set(M.TRIM, .5); K.mould(g, { shape: 'rect', w, h, z: .03, tw: .035, td: .05, r: .01, in: 0 });
    },
    winTrim(g, c) { const z = c.m.win; g.set(M.GLOW, .5); K.pane(g, { ...z, z: -.045 }); g.set(M.TRIM, .5); K.mould(g, { ...z, tw: .035, td: .04, r: .01, in: -.005 }); if (z.w > .6) { g.set(M.B, .5); K.slab(g, z.w + .24, .09, .14, [0, -.06, .03], { r: .02 }); } },
    winFill: null, hallMat: M.J, braceMat: M.J, // buildings: dark masonry, combed with cuts where the light falls
    // bridge: plank deck between panelled parapets on slender piers
    archTop: -.55, pierW: .4, spring: -1.6, voussoirs: false, spanMat: M.F,
    spans(g, c) { DEFAULT.spans(g, c); c.eachArch((zc, r, sy, hh) => { for (const s of [1, -1]) g.with({ p: [s * c.w * .43, sy, zc], r: [0, s * PI / 2, 0] }, q => { for (const [d, w] of [[0, .035], [.17, .025]]) { q.set(M.TRIM, .5); q.sweep(K.sample(t => [Math.cos(t * PI) * (r + d), Math.sin(t * PI) * (hh + d)], 20), K.rrect(w, .04, .01, 1, w / 2, .02)); } }); }); },
    pier(g, c, z) { const { w, k, y1 } = c, top = .5; for (const s of [1, -1]) { g.set(M.F, .8, 0); K.slab(g, .3, top - y1, k.pierW, [s * (w * .43 + .03), (top + y1) / 2, z], { r: .02, loc: [z, 0, s], warp: q => { const f = 1 + .35 * K.smooth(-.2, -1, q[1] / (top - y1) * 2); q[0] *= f; q[2] *= f; } }); g.set(M.C, .5); K.slab(g, .42, .11, k.pierW + .12, [s * (w * .43 + .03), top + .05, z], { r: .02 }); } },
    rails(g, c) {
      const { L, w } = c, z0 = -.1, z1 = L - .05, zs = [z0, ...c.piers, z1]; for (const s of [1, -1]) { const x = s * (w / 2 - .09);
        g.set(M.B, .6); g.with({ p: [x, .12, (z0 + z1) / 2] }, q => q.box(.12, .46, z1 - z0, { r: .015, loc: [x, 0, L / 2] })); for (const [y, d, h] of [[.38, .19, .055], [-.1, .17, .03]]) { g.set(M.TRIM, .5); K.slab(g, d, h, z1 - z0, [x, y, (z0 + z1) / 2], { r: .012, loc: [0, 0, y] }); }
        for (const z of [z0, z1]) post(g, .28, .56, [x, 0, z], { mat: M.F, tint: .8 }); for (let i = 0; i < zs.length - 1; i++) { const n = Math.max(2, Math.round((zs[i + 1] - zs[i]) / .5)); for (let j = 1; j < n; j++) { g.set(M.TRIM, .3); K.slab(g, .03, .4, .035, [x + s * .065, .12, mix(zs[i], zs[i + 1], j / n)], { r: .008 }); } } }
    },
    landing(g, c) { const R = K.rng(c.seed + 5); for (let i = 0; i < 6; i++) { g.set(M.C, R()); const x = R.range(-.6, .6) * c.w * .7, z = c.L + .3 + R() * .8; g.with({ p: [x, .02, z], r: [0, R() * 3, 0] }, q => q.stone(R.range(.2, .32), .08, R.range(.16, .26), { planes: 9, seed: i })); } },
    turfOpt: { droop: .14, out: .1, drip: .3 }, cliffOpt: { w: [.7, 1.5], flare: .42, bevel: .02, round: .35, jit: 0, drop: .40, split: .75, jz: .4, out: .1, fit: 1.2 }, boulderOpt: { density: .8, s: [.45, .95], out: .5, make: (g, a) => { g.set(M.ROCK, g.tint, 1); g.stone(a * 1.15, a * .85, a, { planes: 9, seed: Math.floor(g.tint * 97), bevel: .03, round: .3 }); g.aux = 0; } },
    cliff(g, c, loop, y1) { DEFAULT.cliff(g, c, loop, y1); if (!c.raised) K.quay(g, c, loop, { rows: 4, bh: .3, th: .36, out: .14, y: .2, cap: true, mat: M.H, capMat: M.C, len: [.7, 1.5], capLen: [.5, 1.1], r: .02, max: 9 }); },
    island(g, c) { const n = g.count; DEFAULT.island(g, c); tagTurf(g, c.land, n); },
    terrace(g, c, y1) { const n = g.count; DEFAULT.terrace(g, c, y1); tagTurf(g, c.land, n); },
    rimTufts: null,
    dress(g, c) {
      const { land } = c; K.scatter(land, 1.5, 4, (x, z, d, f, r, isl) => { if (d > -.5 || f < .3 || c.onPath(x, z, .3) || r() < (isl ? .55 : .62)) return; const s = r.range(.16, .34), y = land.top(x, z); g.set(M.ROCK, r(), 1); g.with({ p: [x, y + s * .18, z], r: [0, r() * 6, 0] }, q => q.stone(s * 1.2, s * .5, s, { planes: 9, seed: Math.floor(r() * 99), bevel: .02, round: .3 })); });
      K.scatter(land, .55, 1, (x, z, d, f, r) => { if (d > -.2 || f < .12 || c.onPath(x, z) || r() < .5) return; K.tuft(g, [x, land.top(x, z), z], r.range(.14, .26), 3, r, { w: .05 }); });
    },
    chimney(g, c, p, h) { post(g, .42, h, p, { mat: M.B }); },
    pinnacleMat: M.ROOF,
  },
  glsl: {
    defines: '#define INK ' + INK + '\n#define PAPER ' + PAPER,
    // the beams sweep a few degrees to and fro about their own tower
    vert: `if(vM==M_I){vec3 pv=modelMatrix[3].xyz;float a=sin(uTime*.35+aLoc.z*2.)*.045;vec3 d=w.xyz-pv;w.x=pv.x+d.x*cos(a)-d.z*sin(a);w.z=pv.z+d.x*sin(a)+d.z*cos(a);}`,
    lib: ENGRAVE + `
float gK,gY,gLo,gHi,gD;vec2 gR;
float wrp(float x,float w){return x-w*floor(x/w+.5);}
vec2 vn2(vec2 p){return vec2(vnt(p),vnt(p+vec2(37.,71.)));}
/// long tapering cuts: lanes of width 1 in k, y along them in cut lengths, t the share of paper
float cutl(float k,float y,float t,float aa){k+=(vnt(vec2(y*.6,k*.06))-.5)*1.2;float id=floor(k),f=abs(k-id-.5);vec2 h=hash22(vec2(id,17.));float n=vnt(vec2(y*(.7+.5*h.x)+h.y*31.,id*3.7))*.62+vnt(vec2(y*2.9+h.x*53.,id*5.3))*.38;
 float w=mix(-.40,.66,t)+(n-.5)*1.1;float a=smoothstep(-aa,aa,w-f)*smoothstep(-.02,aa*.35,w);return 1.-(1.-a)*smoothstep(-.02,aa*.8,.5-w);}
/// lines kept between d0 and 2 d0 pixels apart, with thin hairlines between them that print grey
float cuts(float k,float y,float t,float dk,float d0,bool fine){float L=log2(max(dk*d0,1e-4));if(!fine)L=max(L,0.);float a=floor(L),b=smoothstep(.3,.7,L-a),s=exp2(-a);float g=b<1.?cutl(k*s,y,t,dk*s*.6):0.;if(b>0.)g=mix(g,cutl(k*s*.5+7.,y,t,dk*s*.3),b);
 g*=mix(.42,1.,smoothstep(.14,.46,t));float e=dk*s*1.5,ht=min(.24+.45*t,.62),h=b<1.?cutl(k*s*1.5+40.,y*1.5+9.,ht,e*.6):0.;if(b>0.)h=mix(h,cutl(k*s*.75+47.,y*1.5+9.,ht,e*.3),b);return max(g,h*mix(.16,.42,smoothstep(.05,.5,t))*smoothstep(.02,.12,t));}
/// loose needles strewn over the ground, each pointing roughly along d
float needles(vec2 p,vec2 d,float c,float on,float wd,float seed){vec2 q=p/c,b=floor(q);float a=0.,e=.62*uView.z/uRes.y/c;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=b+vec2(i,j),h=hash22(g+seed),h2=hash22(g+seed+51.);if(h.x>on)continue;float t=(h.y-.5)*1.1;vec2 r=vec2(d.x*cos(t)-d.y*sin(t),d.x*sin(t)+d.y*cos(t)),v=q-g-.25-.5*h2;float w=wd*(1.-abs(dot(v,r))/(.55+.45*fract(h.x*9.7)));if(w<=0.)continue;a=max(a,smoothstep(e,-e,abs(dot(v,vec2(-r.y,r.x)))-w)*min(1.,.35+w/e));}return a;}
vec2 twist(vec2 q,vec2 c,float r,float a){vec2 d=q-c;float k=dot(d,d)/(r*r);if(k>4.)return q;return q+(rot(a*exp(-k*1.6))-mat2(1.))*d;}
` + cloudData,
    sky: `// engraved storm: a black field with fine scratches, flat torn clouds with a few slivers of ink, a finely ruled band over the sea
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5)return INK;vec2 q=skyQ(uv);q.x-=12.;q.x+=.25*sin(uTime*.021);float t=uTime,sc=uRes.y/900.;
 // the page is mirrored at +-12 so it joins after a full turn; the warps drift apart behind the viewer, so the copies differ
 float qx=wrp(q.x,48.),far=smoothstep(11.,16.,abs(qx));vec2 m=vec2(abs(wrp(q.x+12.,48.))-12.,q.y),z=m+far*vec2(7.*sin(q.x*TAU/96.),5.*cos(q.x*TAU/96.));vec2 n1=vn2(z*vec2(.3125,.42)+3.+t*.011)-.5,n2=vn2(z*vec2(.9375,1.2)+11.-t*.017)-.5,n3=vn2(z*vec2(3.4375,3.6)+5.)-.5,n4=vn2(z*vec2(9.375,9.2)+5.)-.5;
 vec2 w=m+n1*(.22+2.4*far)+n2*(.16+.5*far)+n3*.10+n4*.05;float y=q.y;
 // black field: scratches that lean down to the right, turn up again on the right, and curl under the clouds
 vec2 f=vec2(qx,q.y)+n1*(1.1+1.6*far)+n2*(.35+.4*far);f=twist(f,vec2(-10.4,3.6),1.6,1.9);f=twist(f,vec2(-1.7,3.3),1.6,-2.1);f=twist(f,vec2(10.4,3.3),1.7,1.8);f=twist(f,vec2(-5.6,4.4),1.8,1.2);f=twist(f,vec2(-3.,7.2),1.7,1.6);
 float lean=(.26*f.x-.052*sq(max(f.x-2.,0.))+.05*sq(max(-f.x-4.,0.)))*(1.-far);float psi=f.y+lean*smoothstep(1.5,4.,f.y);
 float T=.03+.34*smoothstep(.44,.80,vnt(mat2(.80,.60,-.60,.80)*(m+n1*2.2+n2*.6)*vec2(.52,.74)+21.))+.10*smoothstep(4.6,2.6,y);float k=psi/.05,yy=(m.x+n1.x*1.1)*.50,d0=2.3;
 // torn strokes high up
 if(y>2.6)for(int i=0;i<18;i++){vec4 c=CU[i];vec2 u=c.zw-c.xy,p=m+n2*.10-c.xy;float L=length(u);u/=L;float a=dot(p,u)/L;if(a<-.04||a>1.04)continue;float b=dot(p,vec2(-u.y,u.x));float W=CW[i]*(2.6*pow(sat(a*1.03),.45)*pow(sat(1.-a),.8))+(vnt(vec2(b*18.+float(i)*7.,a*L*1.1))-.5)*.10*smoothstep(.02,.2,CW[i]*2.);float e=W-abs(b);if(e>0.){k=b/.075+float(i)*9.;yy=a*L*.9;T=.60+.34*smoothstep(0.,.05,e);d0=3.2;}}
 // ruled band over the horizon
 float R=0.;for(int i=0;i<31;i++){if(m.x>=RG[i].x&&m.x<RG[i+1].x){float h=(m.x-RG[i].x)/(RG[i+1].x-RG[i].x);R=mix(RG[i].y,RG[i+1].y,mix(h,smoothstep(0.,1.,h),.6));}}R+=(n1.y*1.2+n2.y*.5)*far;
 float bd=R-(y+n3.y*.07+n4.y*.05);float fine=1.;if(bd>0.){float Rr=max(R,1.55),hh=y+(1.55-Rr)*sq(min(y/Rr,1.))+n1.y*.12;k=hh/.105;yy=(m.x+n1.x)*.30;d0=2.6;T=mix(.95,.70,smoothstep(.0,1.3,y))-.10*smoothstep(.45,.7,vnt(m*vec2(.35,.9)+7.));float kf=hh/.047,to=mix(1.1,.66,smoothstep(.2,1.4,y+n1.x*.8+.5*smoothstep(3.,-6.,m.x)));fine=mix(.45,1.,cutl(kf,yy*1.7+3.,to,min(dens(kf),.6)*.6));fine=mix(fine,1.,smoothstep(.06,.02,bd)*.8);}
 // flat paper clouds
 for(int i=0;i<10;i++){if(w.x<CL[i*8].x||w.x>CL[i*8+7].x)continue;for(int j=0;j<7;j++){vec3 a=CL[i*8+j],b=CL[i*8+j+1];if(w.x<a.x||w.x>=b.x)continue;float h=(w.x-a.x)/(b.x-a.x);vec2 e=mix(a.yz,b.yz,mix(h,smoothstep(0.,1.,h),.55));float up=e.x-w.y,dn=w.y-e.y;if(min(up,dn)>0.){float v=dn/(up+dn),v2=v-(n3.y*.10+n4.y*.05)/(up+dn);k=v2*8.+n1.x*3.+n2.y*1.5+float(i)*20.;yy=(m.x+n1.y*1.4)*.42;d0=2.8;fine=1.;
   T=.90-.46*smoothstep(.50,.0,v)*smoothstep(.40,.62,vnt(m*vec2(.8,1.3)+float(i)*3.))-.16*smoothstep(.52,.75,vnt(m*vec2(1.6,2.4)+float(i)*5.))+.10*smoothstep(.10,.0,up);}break;}}
 T=mix(T,1.,exp(-y*y*16.)*.8);
 float a=cuts(k,yy,sat(T),dens(k),d0*sc,true)*fine;
 return mix(INK,PAPER,a);}`,
    surface: `
/// line direction on a facet: along the slope, tilted a little stone by stone
void facet(P p,float tilt,float per){vec3 n=normalize(cross(dFdx(p.w),dFdy(p.w)));if(dot(n,p.V)<0.)n=-n;vec3 h=normalize(vec3(-n.z,1e-4,n.x)+1e-5),t=cross(n,h);if(abs(n.y)>.93){h=vec3(.8,0.,.6);t=vec3(-.6,0.,.8);}float c=cos(tilt),s=sin(tilt);gK=dot(p.w,h*c+t*s)/per;gY=dot(p.w,t*c-h*s);}
void surface(P p,inout S s){vec3 w=p.w,l=p.l;gK=0.;gY=0.;gLo=.1;gHi=.85;gD=3.;gR=vec2(0.,.62);s.alb=vec3(.5);
 if(p.m==M_WALL){if(p.gn.y>.6){gK=(l.x+.3*l.z)/.075;gY=l.z*1.1;gLo=.10;gHi=.72;}else if(abs(l.z)<.55&&p.gn.y<.5){gK=(l.x+l.z)/.07;gY=l.y*.4;gLo=.05;gHi=.62;gD=2.3;}else{gK=(l.x+l.z*.5)/.045;gY=l.y*.45;gLo=.09;gHi=.20;gD=2.1;}}
 else if(p.m==M_J){gK=p.gn.y>.6?(l.x+l.z)/.06:(l.x+l.z*.9)/.05;gY=l.y*.5;gLo=.07;gHi=.56;gR=vec2(.10,1.02);gD=2.2;gHi+=.18*(vnt(vec2(l.x*.9,l.y*1.3)+4.)-.5);}
 else if(p.m==M_D){gK=l.x/.055;gY=l.y*.32;gLo=.05;gHi=.95;gR=vec2(.42,1.02);gD=2.3;}
 else if(p.m==M_A){gD=2.1;if(l.z>2.5){gK=l.y/.07;gY=l.x*.6;gLo=.05;gHi=.95;}else{gK=l.y/.048+.35*sin(l.x*1.3);gY=l.x*.28;gLo=l.z>.5?.02:.12;gHi=l.z>.5?.22:.92;gR=vec2(.20,1.);}}
 else if(p.m==M_B){vec2 q=tri2(l,p.gn);bool top=p.gn.y>.6;gK=top?q.x/.06:(l.x+l.z+l.y*.45)/.05;gY=top?q.y:l.y;gLo=.10;gHi=.30;gD=2.1;}
 else if(p.m==M_C){vec2 q=tri2(w,p.gn);gK=q.x/.055;gY=q.y*.8;gLo=.26;gHi=.74;gD=2.3;}
 else if(p.m==M_F){vec2 q=tri2(w,p.gn);gK=(p.tint>.7?(abs(p.gn.x)>abs(p.gn.z)?w.z:w.x):(w.x+w.z)*.7+w.y*.7)/.048;gY=w.y*.5;gLo=p.tint>.7?.22:.10;gHi=.80;gD=2.2;}
 else if(p.m==M_H){gK=(l.y+l.z*.6)/.05;gY=l.x*.6;gLo=.16;gHi=.44;gD=2.2;}
 else if(p.m==M_E){gK=length(l.xz)/.06;gY=atan(l.x,l.z)*1.2;gLo=.0;gHi=.25;}
 else if(p.m==M_ROOF){gK=(p.gn.x*p.gn.x>p.gn.z*p.gn.z?w.z:w.x)/.07;gY=w.y*.55;gLo=.10;gHi=.70;gR=vec2(.0,.8);gD=2.3;}
 else if(p.m==M_K){gK=(l.x*3.+l.z*.13)/.15;gY=l.y*.7+l.z*.37;gLo=.03;gHi=.42;gR=vec2(.45,.95);gD=2.2;if(p.aux>.5)gHi=gLo=0.;}
 else if(p.m==M_WOOD){gK=(l.x+l.z)/.055;gY=l.y*.7;gLo=.10;gHi=.6;}
 else if(p.m==M_PATH){gK=l.z/.06;gY=l.x*.30;gLo=.10;gHi=.38;gD=2.3;float pl=hash11(floor(l.z/.17)+90.);gLo+=(pl-.5)*.16;gHi+=(pl-.5)*.22;}
 else if(p.m==M_ROCK){facet(p,(p.tint-.5)*.5,.058);gY*=.36;gD=2.2;vec3 fn=normalize(cross(dFdx(w),dFdy(w)));float h=fract(p.tint*7.31),h2=hash12(floor(fn.xz*2.6+20.)+p.tint*91.);gLo=.04+.10*step(.55,h);gHi=mix(.19,.71,step(.56,h2));gR=vec2(.12,.72);if(p.aux>.5){gLo=.10;gHi=mix(.22,.74,step(.44,h2));gR=vec2(.05,.55);}gLo=max(gLo-.2*smoothstep(.7,.0,w.y-uWater),.0);}
 else if(p.m==M_GROUND){gK=w.y/.05;gY=(w.x-w.z)*.5;gLo=.05;gHi=.30;}
 else if(p.m==M_LEAF){gK=l.x*4.;gY=l.y;gLo=.10;gHi=.10;}
}`,
    shade: `
float tone(P p,vec3 n){float nl=dot(n,uSun);return smoothstep(gR.x,gR.y,nl)*smoothstep(.2,.75,p.sh);}
/// flat lens cuts in rows: x across, y down the page, 'on' the share of places that carry one
float lozenge(vec2 p,float on){float r=floor(p.y),a=0.;for(int i=0;i<2;i++){float o=float(i)*.5;float x=p.x+hash11(r*2.+float(i)+11.)*9.,c=floor(x);vec2 h=hash22(vec2(c,r*2.+float(i)));if(h.y>on)continue;vec2 d=vec2(x-c-.5-(h.x-.5)*.3,fract(p.y)-.5-(fract(h.x*17.)-.5)*.3);float L=.13+.28*fract(h.x*7.3),s=.80+.20*sin(uTime*(.4+h.x*.6)+h.y*40.);float e=(1.-abs(d.x)/(L*s))*(.11+.20*fract(h.x*29.))-abs(d.y+(vnt(vec2(x*6.,r+h.y*9.))-.5)*.16);a=max(a,smoothstep(0.,.05,e));}return a;}
/// a row of waves: x height of the crest over its base line, y distance to the nearest peak, z size of that peak
vec4 crest(float x,float r){float u=x*.150+hash11(r+3.)*9.-uTime*.006*(1.+hash11(r)),b=floor(u);vec4 o=vec4(0.,9.,0.,0.);for(int i=-1;i<=1;i++){float c=b+float(i);vec2 h=hash22(vec2(c,r*3.+1.));float d=(u-c-.5-.5*(h.x-.5))/.150,a=.22+.80*h.y;float e=a*exp((.2-sqrt(d*d+.04))*(d<0.?.62:1.2));if(e>o.x)o=vec4(e,d,a,e-o.x);else o.w=min(o.w,o.x-e);}return o;}
/// turf: a lit lip on the sunny side with dark blades cut into it, the rest black with fine scratches
vec3 turf(P p){vec2 w=p.w.xz,g=normalize(p.l.yz+1e-5);float d=-p.l.x,n1=vnt(w*.55+3.),n2=vnt(w*2.1+9.),n3=vnt(w*6.+1.);float s=dot(g,normalize(vec2(-.80,.60)));float wl=1.5*smoothstep(-.05,.85,s+(n1-.5)*.5);
 float e=wl-d+(n2-.5)*2.+(n3-.5)*.4,sh=smoothstep(.25,.55,p.sh);vec2 q=normalize(g+vec2(-g.y,g.x)*(n1-.5)*2.);
 // blades: dark ones in the light, light ones in the dark, long ones where the two meet
 float a=max(needles(w,q,.21,.50,.075,3.),needles(w+7.,q,.15,.42,.065,19.)*.7),L=max(needles(w+2.,q,.40,.80,.13,61.),needles(w+5.,q,.31,.70,.12,67.));
 float dk=a*(.16+.40*smoothstep(.45,.80,n2)),mid=smoothstep(-1.,.1,e)*sh;dk=max(dk,L*.85*smoothstep(.3,.9,mid));
 float hl=1.-max(max(needles(w+3.,q,.34,.90*smoothstep(1.7,.4,e+n3*.4),.105,31.),needles(w,q,.22,.85*smoothstep(1.9,.6,e),.095,47.)),max(needles(w+1.,q.yx,.44,.34,.06,77.),needles(w+4.,q,.24,.40,.09,83.)));
 return mix(INK,PAPER,mix(dk,hl,smoothstep(-.05,.10,e)*sh));}
vec3 shade(P p,inout S s){
 if(p.m==M_WATER){
  vec2 w=p.w.xz,q=camQ(w),sh=shore(w);float hz=toHz(),se=max(p.V.y,.12),t=uTime,sc=uRes.y/900.;float Y=q.y*se,x=q.x;
  // still water far out: short level cuts and a lane of light at the left
  float lane=exp(-sq((x+8.2)/(3.0+hz*.08)))*smoothstep(.2,1.2,hz);vec2 lp=vec2(x*.62+t*.006,hz*5./(1.+hz*.015));float a=lozenge(lp,.05+.72*lane)*(.72+.28*vnt(vec2(x*2.,hz*9.)));
  float kl=hz/.09,al=gouge(kl+(vnt(vec2(x*.3,hz))-.5),x*.55+t*.02,.06+.20*vnt(vec2(x*.25,hz*.8)),max(dens(kl),.08));a=max(a,al*.8);
  float edge=5.6-2.4*smoothstep(-9.,-3.,x)+1.2*(vnt(vec2(x*.3,2.))-.5),off=hz-Y;
  // rolling sea: rows of crests, nearest first. cuts hang from each crest and sweep out level in the trough
  float Yr=Y+1.5*(vnt(vec2(x*.13+t*.008,Y*.22+5.))-.5)+.95*(vnt(vec2(x*.31-t*.01,Y*.5+9.))-.5)+.30*(vnt(vec2(x*.8-t*.02,Y*.9+3.))-.5);float J=ceil((Yr+1.35)/1.70);float k=0.,yy=0.,T=0.,foam=0.,k2=0.,y2=0.,T2=0.,mx=0.,gs=0.;bool sea=false;
  for(int i=0;i<4;i++){float j=J-float(i),yj=j*1.70+(hash11(j+9.)-.5)*.5;float gt=smoothstep(edge-.2,edge+1.2,yj+off);if(gt<=0.)break;vec4 c=crest(x,j);c.x*=gt;c.z*=gt;float n=(vnt(vec2(x*2.1,j*5.))-.5)*.16+(vnt(vec2(x*6.3-t*.1,j*3.))-.5)*.10;float u0=Yr-(yj-c.x*1.25),u=u0-n*(.4+c.x);if(u<0.)continue;sea=true;u0=max(u0,0.);
   float pk=smoothstep(.30,.62,c.z),mid=smoothstep(-1.7,-.3,c.y)*smoothstep(2.8,1.1,c.y)*smoothstep(.03,.22,c.w)*pk*smoothstep(1.9,.9,u0);float ph=c.y-.42*pow(u0,2.3);float kk=(Yr+1.25*c.x*exp(-u0*.9))*1.05;
   float fr=(vnt(vec2(ph*4.5,j*7.+u*1.2))-.5)*.75+(vnt(vec2(ph*12.,j))-.5)*.40;gs=gt;mx=mid;float b=.50*max(c.z-.22,0.)*exp(-abs(c.y+.25)*.62)*(1.+1.7*fr)-.06;foam=smoothstep(.02,-.02,u-b)*(1.-.9*smoothstep(.70,.75,vnt(vec2(x*5.,u*11.+j*9.))));
   k=kk/.10;yy=x*.46-t*.03;k2=ph/.11+j*31.;y2=u*.62+c.y*.10-t*.03+j*3.;T2=.40+.30*exp(-u*2.)-.12*smoothstep(1.2,2.4,c.y);T=.32+.60*(vnt(vec2(x*.23-t*.01,Yr*.55+4.))-.5)+.11*smoothstep(3.4,1.2,sh.y)+.012*clamp(x,-9.,10.)-.10*pk*smoothstep(2.6,1.,abs(c.y))*smoothstep(0.,.4,u);break;}
  // the great wave in the foreground: a long back rising from the left, a curling lip, long cuts down its hollow face
  {vec2 hc=vec2(-.2+.10*sin(t*.25),9.42*se+.05*sin(t*.4));float d=x-hc.x,y=Y-hc.y;if(d>-12.5&&d<9.&&y>-1.2&&y<5.6&&shore(uncamQ(vec2(hc.x,hc.y/se))).y>1.6){
   float ph=d-.36*pow(max(y-1.7,0.),3.2),n=(vnt(vec2(d*2.3-t*.12,3.))-.5)*.30+(vnt(vec2(d*6.-t*.2,9.))-.5)*.18,e_=d+(vnt(vec2(y*2.6-t*.1,31.))-.5)*.5*smoothstep(.2,1.4,d)+(vnt(vec2(y*7.-t*.2,37.))-.5)*.25*smoothstep(.2,1.4,d);
   float tp=(e_<0.?3.9*e_*e_/(e_*e_+14.):1.5*(1.-sqrt(max(1.-sq(e_/1.8),0.))))+n*smoothstep(-6.,-.5,d);bool lip=d>.1&&length((vec2(d,y)-vec2(.62,.70))/vec2(1.20,.68))<1.+n*1.1,body=lip||(y>tp&&(d<.35&&y<1.6||ph<.30&&y>.9));if(!body)T+=.24*exp(-sq((d-4.4)/3.2)-sq((y-2.7)/1.3));
   float mid=smoothstep(-3.5,-1.6,d+.7*(y-1.8)),fr=(vnt(vec2(ph*3.4,3.+y*.7))-.5)*.9+(vnt(vec2(ph*9.,y*1.3))-.5)*.6;
   float fade=smoothstep(5.5,4.5,y)*smoothstep(-12.4,-9.,d)*smoothstep(9.,5.,d);
   if(body&&fade>.5){float th=d<0.?1.12*exp(d*.22):1.12-min(tp,1.)*.8,fb=tp+th*(1.+.55*fr*smoothstep(-6.,-1.,d));foam=lip?1.:smoothstep(.03,-.03,y-fb);{vec2 fl=normalize(vec2(d<-1.?.8:.35+.5*max(d,0.),d<-1.?-.35:.8)),fp=vec2(d,y)-vec2(0.,t*.03);foam*=1.-max(needles(fp,fl,.24,.80,.13,7.),needles(fp+5.,fl,.15,.6,.11,11.))*smoothstep(tp+.02,tp+.45,y);}
    sea=true;gs=1.;mx=mid;k=((y-tp)*.9-d*.06)/.12+90.;yy=d*.30-t*.05;k2=ph/.135+60.;y2=y*.40+d*.08-t*.05;T=.30+.34*exp(-max(y-fb,0.)*1.6);T2=.23+.42*smoothstep(-.75,-.1,ph)*smoothstep(1.6,2.2,y)+.4*(vnt(vec2(ph*1.7,4.))-.5)+.16*exp(-max(y-fb,0.)*3.);}
   // spray
   vec2 g=(vec2(d,y)-vec2(t*.0,0.))*7.5,gc=floor(g),h=hash22(gc+5.);float dn=smoothstep(1.,.25,length((vec2(d,y)-vec2(.75,.35))/vec2(1.45,1.15)));if(!body)foam=max(foam,smoothstep(0.,.14,(.12+.30*h.x)*(.85+.15*sin(t*2.+h.y*40.))-length(g-gc-.3-.4*h))*step(1.-.75*dn,h.y+.15)*step(.02,dn));}}
  // torn foam round the rocks
  float n1=vnt(w*1.1+t*.05),n2=vnt(w*3.1-t*.06),n4=vnt(w*7.+t*.08);float nr=smoothstep(1.7,.2,sh.y+(n1-.5)*1.4);T+=.11*smoothstep(4.5,8.,abs(x))*smoothstep(4.5,2.5,Y)-.09*smoothstep(7.,4.,abs(x))*smoothstep(.8,2.4,Y)-.07*smoothstep(4.,6.,Y);T2-=.07*smoothstep(1.,3.,Y);T=min(T+.12*nr,.74);
  if(sea){float g_=smoothstep(.05,.45,gs),gt_=smoothstep(.0,.65,g_);float e=mx<.99?engr(k,yy,T*(1.-smoothstep(.35,.9,mx))*gt_,dens(k),3.9*sc,true)*mix(.6,1.,smoothstep(.1,.35,T)):0.;if(mx>.01)e=max(e,engr(k2,y2,T2*smoothstep(.1,.6,mx)*gt_,dens(k2),3.9*sc,true));a=max(a*step(g_,.5),max(e*smoothstep(.0,.12,g_),foam));}else{a=max(a,foam);float kr=(sh.y+n1*.5)/.12;a=max(a,engr(kr,(x-Y)*.7,.55*nr,dens(kr),3.6*sc,true)*step(.02,nr));}
  float col=sh.x+(n1-.5)*.75+(n2-.5)*.80+(n4-.5)*.45;float fo=smoothstep(.46,.40,col);fo*=1.-smoothstep(.62,.66,vnt(w*5.2+vec2(t*.09,0.))*.65+n4*.35)*smoothstep(-.15,.2,col);a=max(a,fo);
  vec2 g=vec2(x,Y)*6.,gc=floor(g),gh=hash22(gc+3.);a=max(a,smoothstep(0.,.14,.16+.22*gh.x-length(g-gc-.25-.5*gh))*step(.80,gh.y)*smoothstep(1.3,.6,col));
  return mix(INK,PAPER,a);}
 if(p.m==M_TRIM){float nk=nz(vec2((p.w.x+p.w.z)*2.6,p.w.y*2.6));return mix(PAPER,INK,.12+.38*smoothstep(.35,.7,nz(vec2((p.w.x-p.w.z)*.9,p.w.y*1.3)+3.))+.5*smoothstep(.66,.74,nk));}
 if(p.m==M_METAL){float hl=smoothstep(.965,.985,dot(p.gn,normalize(vec3(-.55,.75,.3))));return mix(INK,PAPER,hl);}
 if(p.m==M_GLOW){float g=gouge((p.l.x+p.l.y*.1)/.07,p.l.y,.95,.2);return PAPER*mix(.0,1.05,g);}
 if(p.m==M_GLASS){if(p.aux>.5)return INK;
  vec2 vh=normalize(p.V.xz);float lat=dot(p.l.xz,vec2(vh.y,-vh.x)),y=p.l.y-p.V.y*dot(p.l.xz,vh)/max(length(p.V.xz),.2);y+=.40;bool red=p.tint>.5;
  float r=length(vec2(lat,y));float hatch=min(cutl(lat/.045+y*(lat>0.?-6.:5.),y*1.2,.86,.4),cutl(lat/.09-y*3.,y*1.1+3.,.92,.25));float fade=smoothstep(.26,.44,abs(lat));
  if(!red){float hot=smoothstep(.40,.10,r);return mix(mix(INK,PAPER,mix(hatch,1.,smoothstep(.55,.30,r))),PAPER*1.9,hot);}
  // one teardrop flame, its glow on the panes in front, hatched glass to the sides
  float fl=1.-length(vec2(lat/(.115-.085*smoothstep(-.05,.30,y)),(y-.03)/.27));vec3 c=mix(${C('#8a0a08')},${C('#ff150b')},smoothstep(.62,.12,r+sin(uTime*3.1)*.015+(hatch-.5)*.10));c=mix(c,${C('#ff4a20')}*1.3,smoothstep(-.10,.10,fl));c=mix(c,${C('#ffb45a')}*1.4,smoothstep(.22,.42,fl));c=mix(c,vec3(1.5,1.35,1.05),smoothstep(.50,.66,fl));
  float gl=smoothstep(.27,.33,abs(lat)+(nz(vec2(y*4.,lat*3.))-.5)*.08);vec3 side=mix(INK,PAPER,cutl(lat/.045+y*2.,y*1.2,.80,.4));side=mix(side,side*vec3(1.,.55,.45),smoothstep(.55,.33,abs(lat)));return mix(c,side,gl);}
 if(p.m==M_I){ // light: rays that thin out with distance
  if(!p.front){s.alpha=0.;return vec3(0.);}float v=p.l.x,rd=p.l.y*34.;float id=floor(rd),f=abs(rd-id-.5);float h=hash12(vec2(id,p.l.z+3.)),n=nz(vec2(v*4.,id*3.1));float reach=.66+.55*h;float w1=mix(.95,-.10,smoothstep(.16+.30*p.l.z,reach,v))+(n-.5)*.30*smoothstep(.2,.6,v);float dk=clamp(dens(rd),.02,.5);float a=smoothstep(-dk,dk,w1-f);a*=smoothstep(1.,.93,v);s.alpha=a;return PAPER*a*(1.+.6*smoothstep(.12,.0,v));}
 if(p.m==M_GROUND&&p.gn.y>.5&&p.w.y>-.12)return turf(p);
 float lt=tone(p,p.gn);if(p.m==M_ROCK)lt=smoothstep(gR.x,gR.y,dot(p.gn,normalize(vec3(-.80,.42,.36))))*smoothstep(.1,.6,p.sh);float T=mix(gLo,gHi,lt);if(p.m==M_WALL&&abs(p.l.z)<.56&&abs(p.gn.y)<.5&&dot(p.gn,uSun)>.25)T=.98;if(p.m==M_PATH&&abs(p.l.x)<.80*(1.-p.l.z/2.5)&&p.gn.y>.5)T=.93;
 // thin scratches in the shade print weaker than the open cuts in the light
 float a=cuts(gK,gY,sat(T),dens(gK),gD*uRes.y/900.,false);return mix(INK,PAPER,a);
}`,
    finish: `/// id of the nearest surface within a pixel and a half: antialiased edge pixels hold a mix of two ids, which is neither
float nZ; // its depth
int nid(vec2 uv){vec2 h=1.1/uRes;int b=idAt(uv);vec4 n0=textureLod(tNor,uv,0.);float z=n0.w;int own=b;for(int k=0;k<4;k++){vec2 u=uv+vec2(k==0?h.x:k==1?-h.x:0.,k==2?h.y:k==3?-h.y:0.);vec4 n=textureLod(tNor,u,0.);if(n.w<z-.12){int j=idAt(u);if(j!=own||dot(n.xyz,n0.xyz)<.99){z=n.w;b=j;}}}nZ=z;return b;}
/// x: outline on the nearer side of an edge, y: creases
vec2 edg(vec2 u,float w){vec2 t=w*uS/uRes;vec4 c=textureLod(tNor,u,0.);float z=min(c.w,nZ);vec2 r=vec2(0.);const vec2 D[4]=vec2[4](vec2(1,0),vec2(0,1),vec2(.7,.7),vec2(-.7,.7));for(int k=0;k<4;k++){vec4 a=textureLod(tNor,u+D[k]*t,0.),b=textureLod(tNor,u-D[k]*t,0.);float dd=(a.w+b.w)*5.;r.x=max(r.x,smoothstep(.5,1.4,dd-z*10.));r.y=max(r.y,step(abs(dd-c.w*10.),2.)*smoothstep(.25,.75,1.-dot(a.xyz,b.xyz)));}return r;}
/// white rim lines at uv, a: extra width in pixels
float rim(vec2 uv,float a,int id){vec2 px=uv*uRes/uS,o=uS/uRes;vec4 i=idv(uv);vec2 wb=(vec2(nz(px*.03),nz2(px*.03))-.5)*1.2*o;vec3 l=vec3(edg(uv+wb,(id==5?.9:.62)+a/uS),0.);if(abs(uv.y-uView.y)<.004&&(i.a>.9||id>30))l*=0.;
 bool veg=id==8||id==11||id==16;float tr=0.,df=0.;for(int k=0;k<8;k++){float t=float(k)*.7854;int j=idAt(uv+vec2(cos(t),sin(t))*(k%2==0?1.4:2.4)*o);if(j==1||j==4)tr+=1.;else if(id==6&&(j==7||j==8)||id==7&&(j==6||j==8))tr+=1.2;if(j!=id)df+=1.;}l.z=smoothstep(1.,4.,df);l*=1.-smoothstep(0.,1.6,tr);if(id==${M.K})l.y=0.;if(id==12)return 0.;return max(l.x,max(l.y*(id==6?.0:id==${M.H}||id==${M.C}?.5:.9),l.z*(id==6||id==12?.0:.5)))*(veg?0.:1.);}
vec3 finish(vec2 uv){vec2 px=uv*uRes/uS,o=uS/uRes,h=1./uRes;vec3 c=vec3(0.);int id=nid(uv);const vec2 J[4]=vec2[4](vec2(.125,.375),vec2(-.375,.125),vec2(.375,-.125),vec2(-.125,-.375));
 for(int k=0;k<4;k++)c+=textureLod(tRaw,uv+J[k]*h,0.).rgb*.25;float m=rim(uv,1.,id);if(m>0.){m=0.;for(int k=0;k<4;k++)m+=rim(uv+J[k]*h*2.4,0.,id)*.25;}if(id!=${M.K})m*=smoothstep(.28,.50,nz(px*.045+5.));
 float av=0.;for(int k=0;k<8;k++){float a=float(k)*.7854;av+=luma(textureLod(tRaw,uv+vec2(cos(a),sin(a))*(k%2==0?5.:9.)*o,0.).rgb);}av/=8.;
 float lu=luma(c);vec3 ink=${S('#161413')},pap=${S('#eee4d9')};float sat_=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
 c=max(c,pap*m*smoothstep(.62,.40,av)*(sat_>.4||id==8?0.:.94));
 // dry ink: fine wood grain and pinholes in the black, a little ink on the paper
 lu=luma(c);float g1=texture(tGrain,px/1024.*1.4).r,g2=nz(px*.03),pp=paperH(px*1.2);c+=(1.-lu)*(smoothstep(.62,.95,g1)*.10*smoothstep(.35,.65,g2)+(pp-.35)*.05);c-=lu*((1.-pp)*.035+smoothstep(.80,.95,g1)*.05);
 return c;}`,
  },
});
