import { C, S } from '../render/common.glsl.js';
import { defineStyle, DEFAULT } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { LIB } from './_glsl.js';
import { terrace, wallFeet, SKYKIT } from './_e_lib.js';
const { M, TAU, PI } = K;

/** Rose or daisy bush: dark leaves with white heads on the outside. */
function roses(g, p, r, R, o = {}) {
  K.bush(g, p, r, { R, leaf: .17, id: 5, s: o.s, n: Math.round(42 * (r / .3) ** 1.4) }); const n = o.n ?? Math.round(15 * (r / .3) ** 1.3), s = o.s || [1, .85, 1];
  for (let i = 0; i < n; i++) { const a = o.face !== undefined ? o.face + R.range(-1.2, 1.2) : R() * TAU, y = R.range(-.25, .9), k = Math.sqrt(1 - y * y) * r * 1.06; K.flower(g, [p[0] + Math.sin(a) * k * s[0], p[1] + y * r * s[1] * 1.05, p[2] + Math.cos(a) * k * s[2]], 0, R.range(.075, .11), { R, tint: .1, face: a, tilt: 1.15 - y * .7, petals: 5 }); }
}
/** Gabled roof window. Origin on the roof skin, +Z outwards. */
function dormer(g, w, h, d, i) {
  g.set(M.TRIM, .75); g.with({ p: [0, h / 2 - .06, -d / 2 + .04] }, q => q.box(w, h + .12, d, { r: .02 })); g.with({ p: [0, h, -.03], r: [0, PI / 4, 0] }, () => 0); for (const s of [-1, 1]) K.slab(g, .05, h, .06, [s * (w / 2 - .02), h / 2, .05], { r: .012 });
  g.set(M.TRIM, .75); g.with({ p: [0, h, -d / 2 + .03] }, q => q.box(w * .62, w * .62, d - .02, { r: .01, warp: s => { const t = K.clamp(s[1] / (w * .62) + .5); s[0] *= 1 - t * .94; } }));
  g.set(M.GLASS, .1); g.with({ p: [0, .05, .06] }, q => K.pane(q, { shape: 'round', w: w * .42, h: h * .72 })); g.set(M.ROOF, .35 + i * .1); for (const s of [-1, 1]) g.with({ p: [s * w * .3, h + w * .29, -d / 2 + .08], r: [0, 0, -s * .92] }, q => q.box(w * .92, .045, d + .1, { r: .015 })); K.finial(g, [0, h + w * .58, .06], .2, .028, { mat: M.ROOF });
}
/** Small round turret that rides on the edge of the big roof. */
function turret(g, r, h) { g.set(M.TRIM, .6); g.lathe([[.02, -h * .5], [r * .8, -h * .1], [r * .8, h * .34]], { seg: 12 }); g.set(M.ROOF, .4); g.lathe([[r * 1.25, h * .3], [r * .55, h * .72], [.02, h * 1.35]], { seg: 14 }); K.finial(g, [0, h * 1.28, 0], h * .5, .028, { mat: M.METAL }); }

export default defineStyle({
  id: 'storybook', n: 20, name: 'Storybook gouache', blurb: 'Warm gouache light, blue slate cones, white roses and big soft clouds over a painted sea.', accent: '#ffb347', chrome: { bg: '#f4e6cf', ink: '#33424e', hi: '#2f6e9c' },
  horizon: 15.6,
  sun: { az: -133, el: 35, color: '#ffe3b8', int: 1, soft: .0014 }, amb: { sky: '#ffffff', gnd: '#ffffff', k: 1 }, exposure: 1.0, tone: 'none',
  post: { ao: { r: 1.0, k: .95, tint: '#43304a' }, mirror: true, paint: { r: 1.6, stretch: 1.4, sharp: 260 }, bloom: .12, bloomTh: .85, rays: null },
  land: { rough: .16, dome: .12 },
  metrics: { roofH: 2.95, gate: { w: 1.5, h: 2.4 }, win: { w: 1.1, h: 1.8 }, slit: { w: .22, h: .56 }, bridgeW: 2.0 },
  kit: {
    prof: t => 1 + .17 * (1 - K.clamp(t / .5)) ** 1.8 - .04 * t, ringOut: 1.2, ringH: .52, merlonH: .36, merlonN: 11, wallMerlonH: .36, merlonGap: .7, stringcourse: false, drumR: .84, drumN: 11, drumH: 1.14, eave: 1.1,
    roofFlare: .34, roofRows: 15, tileW: .25, tileOpt: { shape: 'square', lift: .03, jit: .22, thick: .025 }, pilasters: false,
    corbels(g, c) { const { R, H, k } = c, r = R * k.prof(1, 0, c), ro = R * k.ringOut, d = ro - r, n = 20; g.set(M.WALL, .5); g.lathe([[r - .02, H - .5], [r + .03, H - .24], [ro - .05, H - .02]], { seg: 40, vy: true }); K.ring(g, n, r, H - .27, (q, i) => { q.set(M.TRIM, K.hash(i, 3)); q.with({ p: [0, 0, d * .5] }, z => z.box(TAU * r / n * .5, .52, d + .07, { r: .05, div: [0, 3, 0], seed: i, warp: s => { const t = K.clamp((s[1] + .26) / .42) ** .8; s[2] = (s[2] + d * .5) * (.2 + .8 * t) - d * .5; } })); }); },
    merlon(g, w, h, d, c, i) { g.with({ p: [0, h / 2 - .02, 0] }, q => q.box(w * 1.12, h, d, { r: .045, jit: .02, seed: i * 2.1 })); },
    boulderOpt: { density: .85, s: [.5, 1.02], out: .42, bevel: .2, round: .9 }, cliffOpt: { w: [.6, 1.25], flare: .38, bevel: .1, drop: .6, split: .7, jit: .07, jz: .45, out: .2, fit: 1.25, y0: -.12, round: .9 },
    turfOpt: { droop: .34, out: .16, drip: 1.3 },
    cliff(g, c, loop, y1) { DEFAULT.cliff(g, c, loop, y1); terrace(g, c, loop, { rows: 4, bh: .32, out: .2, y: .16 }); },
    finial(g, c) { const y = c.H + c.k.drumH + c.m.roofH * c.kk; K.finial(g, [0, y - .15, 0], .62, .1); },
    flag(g, c) { const y = c.H + c.k.drumH + c.m.roofH * c.kk + .25, n = 16; g.set(M.METAL, .5); g.tube([[0, y, 0], [0, y + .78, 0]], .028, { seg: 6, sub: 1 }); g.set(M.CLOTH, .5); g.with({ p: [0, y + .74, 0], r: [0, -.82, 0] }, q => q.surf((u, v) => { const x = u * 1.55, k = K.clamp(u); return [x, -.02 - .24 * u - Math.sin(k * 7.) * .10 * k ** .5 - v * (.27 * (1 - k * .86)), Math.sin(k * 6 + .6) * .12 * k]; }, n, 2, { loc: (u, v) => [u, v, 0], double: true })); },
    topDeco(g, c) { // gabled dormers and edge turrets that break the outline of the cone
      const y = c.H + c.k.drumH + .02, h = c.m.roofH * c.kk, pr = K.conical(c.R * c.k.eave, h, c.k.roofFlare), at = t => pr(t); for (const [i, a] of [[0, -1.45], [1, -.1], [2, 1.7], [3, 3.05]]) { const [r, yy] = at(.17); g.with({ p: [Math.sin(a) * (r + .07), y + yy, Math.cos(a) * (r + .07)], r: [0, a, 0] }, q => dormer(q, .36, .38, .74, i)); }
      for (const a of [.8, 2.36, -2.36]) { const [r, yy] = at(.33); g.with({ p: [Math.sin(a) * (r + .03), y + yy, Math.cos(a) * (r + .03)] }, q => turret(q, .15, .58)); }
    },
    wallDeco(g, c) { // timber oriel on the right-hand stretch
      const r = c.runs[c.runs.length - 1]; if (!r || r[1] - r[0] < 3.2) return; const u = r[1] - .78, y = c.h - .78; g.with({ p: [u, y, c.t / 2 + .34], s: 1.12 }, q => {
        q.set(M.WOOD, .4); K.slab(q, 1.05, .1, .72, [0, -.38, 0]); for (let i = 0; i < 6; i++) { q.set(M.WOOD, i / 6); K.slab(q, .165, .42, .05, [-.43 + i * .172, -.12, .33], { seed: i }); } for (const x of [-.48, .48]) { K.slab(q, .07, .98, .07, [x, .08, .33]); K.slab(q, .05, .42, .62, [x, -.12, 0]); K.slab(q, .06, .06, .66, [x, .54, 0]); } for (const x of [-.16, .16]) K.slab(q, .05, .5, .05, [x, .3, .33]); K.slab(q, 1.02, .08, .08, [0, .1, .33]); K.slab(q, 1.02, .08, .08, [0, .54, .33]); q.set(M.GLASS, .1, .9); K.slab(q, .94, .5, .04, [0, .32, .2]); for (const x of [-.3, .3]) { q.set(M.WOOD, .3); q.tube([[x, -.42, .3], [x, -.72, -.25]], .05, { seg: 5, sub: 1 }); }
        q.with({ p: [0, .76, .02], r: [.52, 0, 0] }, z => { z.set(M.ROOF, .4); K.slab(z, 1.24, .04, .95, [0, -.02, .06], {}); for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { z.set(M.ROOF, K.hash(i, j)); K.slab(z, .205, .035, .27, [-.52 + i * .208 + (j % 2) * .02, .02, .4 - j * .21], { r: .012, rot: [.1, 0, 0], seed: i * j }); } });
      });
      const R = c.rng; for (const s of [1, -1]) for (let k = 0; k < 3; k++) { const u = R.range(c.x0 + 1, c.x1 - 1), n = 26; K.ivy(g, n, () => { const v = R() ** 1.4; return { p: [u + R.range(-.22, .22) * (1 - v * .6), c.h - .3 - v * 1.0, s * (c.t / 2 + .04)], r: [0, s < 0 ? PI : 0, 0] }; }, { R, leaf: .12, id: 6 }); }
    },
    gateDeco(g, c, o) { // stepped buttresses and moss on the gatehouse
      const m = c.m, R = c.rng, w = m.gateW / 2; for (const s of [1, -1]) for (const x of [-1, 1]) { const H = m.gateH - .75, z = s * (m.gateT / 2 + .1), u = o.u + x * (w - .12); g.set(M.WALL, .5); K.slab(g, .46, H + .3, .42, [u, H / 2 - .15, z], { div: [1, 9, 0], r: .06, loc: [u, H / 2, z] }); g.set(M.TRIM, .7); K.slab(g, .56, .15, .52, [u, H + .02, z], {}); K.slab(g, .4, .12, .34, [u, H + .13, z - s * .04], {}); K.slab(g, .54, .2, .5, [u, .1, z], {}); if (s > 0) K.ivy(g, 34, () => ({ p: [u + R.range(-.26, .26), H + .2 - R() ** 2 * .8, z + .24 + R() * .04], r: [0, 0, 0] }), { R, leaf: .12, id: 6 }); }
    },
    rails(g, c) { DEFAULT.rails(g, { ...c, k: { ...c.k, railH: .36 } }); },
    dress(g, c) {
      const { land, plan } = c, R = c.rng; c.k.rimTufts(g, c, { s: 1.1 });
      K.scatter(land, .42, 1, (x, z, d, f, r, isl) => { if (d > -.15 || c.onPath(x, z)) return; const y = land.top(x, z), q = r(); if (f > .1 && q < .55) K.tuft(g, [x, y, z], r.range(.12, .28), 6, r, { w: .045 }); else if (f > .15 && f < 1.4 && q < .72 || isl && q < .86) for (let k = 0; k < 2; k++) K.flower(g, [x + r.range(-.14, .14), y, z + r.range(-.14, .14)], r.range(.1, .22), r.range(.07, .11), { R: r, tint: isl ? r() : r() * .4 }); });
      K.scatter(land, 1.3, 2, (x, z, d, f, r, isl) => { if (d > -.4 || f < .4 || c.onPath(x, z, .4) || r() < (isl ? .6 : .3)) return; const s = r.range(.3, .55) * (isl ? .7 : 1), y = land.top(x, z); K.bush(g, [x, y + s * .5, z], s, { R: r, leaf: .2, n: Math.round(70 * (s / .4) ** 1.5), id: 7 }); });
      const T = plan.s.towers, cx = T.reduce((a, t) => a + t.x, 0) / T.length, cz = T.reduce((a, t) => a + t.z, 0) / T.length, near = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
      for (const t of T) { const a0 = Math.atan2(t.x - cx, t.z - cz), left = near(a0, -2.36) < near(a0, .79), sg = left ? -1 : 1; for (const da of [.3, .1, .55, -.15, .8]) { const a = (left ? -2.36 : .79) + sg * da, q = plan.tr(t) * 1.2 + .7, x = t.x + Math.sin(a) * q, z = t.z + Math.cos(a) * q; if (land.d(x, z) > -.25 || land.foot(x, z) < .3 || c.onPath(x, z, .4)) continue; K.cypress(g, [x, land.top(x, z) - .05, z], 2.3, .32, { R }); for (const k of [-.42, .48]) { const b = a + k, x2 = t.x + Math.sin(b) * (q + .1), z2 = t.z + Math.cos(b) * (q + .1); if (land.d(x2, z2) < -.25 && !c.onPath(x2, z2, .4)) K.bush(g, [x2, land.top(x2, z2) + .3, z2], .5, { R, leaf: .2, n: 90, id: 7 }); } break; }
        const n = 11; for (let i = 0; i < n; i++) { const a = -.9 + i / n * 3.1 + R.range(-.1, .1), q = plan.tr(t) * 1.17 + R.range(.1, .24), x = t.x + Math.sin(a) * q, z = t.z + Math.cos(a) * q, s = R.range(.16, .3); if (land.d(x, z) > -.25 || c.onPath(x, z, .1) || R() < .3) continue; roses(g, [x, land.top(x, z) + s * .7, z], s, R, { face: a }); } }
      wallFeet(c, .62, 3, (u, f, r) => { const s = r.range(.2, .34), p = f.at(u, 0, f.t / 2 + .2 + r() * .2); if (c.onPath(p[0], p[2], .1) || r() < .15) return; const y = land.top(p[0], p[2]); r() < .35 ? roses(g, [p[0], y + s * .6, p[2]], s, r, { face: f.rot }) : K.bush(g, [p[0], y + s * .6, p[2]], s, { R: r, leaf: .15, id: 5 }); });
      // rose bushes climb beside every gate and window
      for (const f of plan.W.values()) { const r = K.rng(+f.id.slice(1) + 40); for (const o of plan.openingsOn(f.id)) { const gate = o.kind === 'gate', hw = gate ? plan.m.gateW / 2 + .3 : plan.size(o).w / 2 + .42, u0 = f.u(o.s); for (const k of [-1, 1]) { const u = u0 + k * hw; if (u < f.r0 + .2 || u > f.L - f.r1 - .2 || (!gate && k < 0)) continue; for (let i = 0; i < 4; i++) { const q = f.at(u + k * r.range(0, .22) * (3 - i) * .6, 0, f.t / 2 + .13 + (3 - i) * .05), y = land.top(q[0], q[2]); if (c.onPath(q[0], q[2], 0)) continue; roses(g, [q[0], y + .16 + i * .36, q[2]], (.36 - i * .055) * r.range(.9, 1.1), r, { face: f.rot, n: 7 - i }); } } } }
      // sunlit trees behind the walls
      for (const f of plan.W.values()) for (const k of [.3, .62]) { const p = f.at(f.L * k, 0, -f.t / 2 - .75), s = .72; if (land.d(p[0], p[2]) > -.1 || c.onPath(p[0], p[2], .4)) continue; const y = land.top(p[0], p[2]), h = f.h * .98; g.set(M.TRUNK, .5); g.tube([[p[0], y - .1, p[2]], [p[0] + .1, y + h * .6, p[2]], [p[0], y + h, p[2]]], .09, { seg: 6, sub: 3 }); for (const [dx, dy, dz, q] of [[0, .28, 0, 1], [.6, -.1, .1, .82], [-.55, -.05, -.1, .8], [.1, -.35, .3, .7]]) K.bush(g, [p[0] + dx * f.ux, y + h + dy, p[2] + dx * f.uz + dz], s * q, { R, leaf: .25, n: 80, id: 7 }); }
    },
  },
  glsl: {
    lib: LIB + SKYKIT + `
/// round billows with creases between them
float puff(vec2 p){vec2 i=floor(p),f=fract(p);float m=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 o=g+.15+.7*hash32(i+g).xy-f;m=min(m,dot(o,o));}return 1.-min(sqrt(m),1.1);}
/// height of the cloud bank: soft ellipses broken up by three sizes of billow
vec2 bank(vec2 q){const vec4 K[10]=vec4[10](vec4(-3.6,7.6,5.2,2.9),vec4(-2.5,3.9,3.1,2.1),vec4(1.4,2.7,2.6,1.35),vec4(-11.3,3.9,3.6,2.1),vec4(-7.0,2.7,3.0,1.3),vec4(10.4,3.9,3.5,1.9),vec4(-9.6,.95,2.0,.65),vec4(9.9,1.05,3.2,.75),vec4(5.6,2.2,2.4,.60),vec4(19.,3.4,4.2,2.4));
 vec2 w=q+(vec2(nz(q*.55),nz2(q*.55+5.))-.5)*1.1;float e=-1.,g=0.;for(int i=0;i<10;i++){vec2 d=(w-K[i].xy)/K[i].zw;d.y*=d.y<0.?1.55:1.;float k=1.-length(d);if(k>e){e=k;g=dot(d,vec2(-.42,.80));}}
 vec2 v=q+(vec2(nz(q*.8+7.),nz2(q*.8))-.5)*1.1+(vec2(nz2(q*2.3),nz(q*2.3+4.))-.5)*.35;float b=.62*puff(v*vec2(.42,.50))+.30*puff(v*1.05+5.)+.08*nz(v*2.6+9.);return vec2(e+(b-.50)*1.35,g);}`,
    sky: `// late sun from the upper left: cream billows over soft blue, blue ranges, rolling green hills with a pale castle
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5)return ${C('#b4cbd8')};vec2 q=skyQ(uv),w=q+(vec2(nz(q*.6667),nz2(q*.6667))-.5)*.75+(vec2(nz2(q*2.1667),nz(q*2.1667))-.5)*.26;float y=q.y;
 vec3 c=mix(${C('#cbdbe4')},${C('#93b8d5')},smoothstep(0.,4.5,y));c=mix(c,${C('#74a0c8')},smoothstep(3.5,11.,y+(nz(q*vec2(.3333,.9))-.5)*2.));
 float sx=(uv.x-.5)*uView.z*uView.w,warm=smoothstep(4.,-12.,sx-(y-6.)*.5);c=mix(c,${C('#f2dfc6')},warm*.2);c=mix(c,${C('#f5dfbd')},warm*.74);
 float ws=smoothstep(.58,.80,nz(vec2(q.x*.16667+q.y*.15,q.y*.8)+4.)*.72+nz2(q*vec2(.8333,2.2))*.28)*smoothstep(1.,3.,y);c=mix(c,${C('#f5dcc0')},ws*.50);
 // hi: seen from above the horizon sits high, the land drops away and the clouds draw together into tall banks over open sea
 float hi=smoothstep(.58,.66,uView.y);vec4 uf=cumuli(w+vec2(uTime*.035+5.4*hi,0.),24.,6.,mix(vec4(3.6,3.0,16.,10.),vec4(2.2,1.,7.8,8.6),hi));vec3 sf=cuS;
 for(int k=uf.z>.7&&uf.w>.35?1:0;k<2;k++){vec4 u=uf;if(k==0)u=cumuli(w+vec2(uTime*.02,0.),12.,1.,mix(vec4(2.2,1.6,8.4,3.6),vec4(2.3,1.6,4.8,3.6),hi));else cuS=sf;if(u.z<-.05)continue;
  vec2 nm=mix(u.xy,cuS.xy/max(cuS.z,1e-3),.55)+(nz22(q*.8333+9.)-.5)*.7;float L=dot(vec3(nm,sqrt(max(0.,1.-dot(nm,nm)))),normalize(vec3(-.62,.66,.42)))*.66+u.w*.40+(nz(q*vec2(1.1667,1.8)+5.)-.5)*.45;
  vec3 cl=mix(${C('#cbb4b0')},${C('#e6bd9e')},smoothstep(-.05,.22,L));cl=mix(cl,${C('#f5d5b0')},smoothstep(.22,.48,L));cl=mix(cl,${C('#fff0d6')},smoothstep(.48,.78,L));cl=mix(cl,${C('#e9d8c8')},k==0?.40:.0);
  c=mix(c,cl,smoothstep(-.05,.10+.45*nz(q*.8333+1.)*smoothstep(.35,.0,u.w)+.12,u.z)*mix(.62,.97,smoothstep(.0,.35,u.w)));}
 c=mix(c,${C('#e6e6df')},smoothstep(3.2,.6,y)*.45);
 if(hi>0.){float lx=q.x+uTime*.015,lp=sqrt(sat((nz(vec2(lx*.3333,9.))-.42)*5.)),x1=lx*.6667,x2=lx*1.1667+.3,d1=sqrt(1.-sq(2.*fract(x1)-1.))*(.35+.65*hash11(mod(x1,64.)+7.)),d2=sqrt(1.-sq(2.*fract(x2)-1.))*(.3+.7*hash11(mod(x2,112.)+90.)),tp=.74+lp*(.10+max(.62*d1,.46*d2));float in_=smoothstep(0.,.20,tp-y)*smoothstep(.55,.85,y+(nz(q*vec2(1.,3.))-.5)*.25);c=mix(c,mix(${C('#efd2ba')},${C('#fdeed6')},smoothstep(.65,1.15,y+(nz(q*vec2(2.,3.))-.5)*.5)),in_*hi*.70);}
 if(hi<1.)for(int k=0;k<4;k++){float f=float(k),h=(k==0?2.5:k==1?1.7:k==2?1.05:.50)+(k==0?1.0:k==1?1.0:k==2?.70:.30)*ridge(q.x+f*11.,.9+f*1.7)+.06*nz(q*vec2(2.,1.));float d=h-y,g=nz(vec2(q.x*.6667+d*1.4,d*1.5+f*5.))*.7+nz2(q*vec2(1.5,3.))*.3;
  vec3 a=k==0?${C('#b3c4cf')}:k==1?${C('#a3b4b2')}:k==2?${C('#a3ad86')}:${C('#8f9b62')},b=k==0?${C('#c6d1d4')}:k==1?${C('#c3cbb4')}:k==2?${C('#d2cd94')}:${C('#cfc67c')};vec3 m=mix(a,b,smoothstep(.40,.60,g+.12*sat(1.-d)));m=mix(m,${C('#eee3c8')},warm*(.42-.08*f));m=mix(m,${C('#dfe3da')},smoothstep(.9,0.,y)*(k<3?.35:.10));c=mix(c,m,smoothstep(-.02,.05,d)*(1.-hi));
  if(k==1&&hi<.5){vec2 fk=farKeep((vec2(wrp(q.x-21.,48.),y)-vec2(0.,1.45))/.62);if(fk.x>0.)c=fk.x>1.5?mix(${C('#8fa9b8')},${C('#6f93ab')},smoothstep(-.1,.5,fk.y)):mix(${C('#eadcc3')},${C('#b9b2ab')},smoothstep(-.3,.6,fk.y));}
  if(k>1){vec4 tr=trees(vec2(q.x,y)-vec2(0.,k==2?.62:.10),k==2?1.0:1.6,k==2?.26:.46,f*4.);float L=dot(tr.yz,vec2(-.6,.75))+(nz(q*3.)-.5)*.5;vec3 tc=mix(${C('#6f7f58')},${C('#b9b872')},smoothstep(-.2,.6,L));tc=mix(tc,${C('#dfe0cc')},k==2?.35:.08+.2*warm);c=mix(c,tc,smoothstep(-.02,.05,tr.x)*.92*(1.-hi));}}
 // warm haze lying on the horizon (the sea fades to the same tone) with a loose pale strand
 c=mix(c,${C('#ebe3d0')},exp(-q.y*2.4)*.72);float sw=.05+.12*nz(vec2(q.x*1.5,3.));c=mix(c,${C('#f6efdd')},(1.-smoothstep(sw*.4,sw+.05,q.y))*smoothstep(.36,.56,nz(vec2(q.x*.6667+uTime*.02,8.)))*.7*(1.-hi));return c;}`,
    surface: `
vec3 stone(P p,inout S s,vec2 sz){vec2 l=vec2(p.l.x+p.l.z,p.l.y);l+=(vec2(nz(l*2.),nz2(l*2.))-.5)*.06;vec4 b=bricks(l,sz,.8);float n=nz(l*.8+w3(p)),m=nz2(l*3.1+5.);
 vec3 c=mix(${C('#dfc8a6')},${C('#f8e8c9')},smoothstep(.28,.68,n*.7+m*.3));float show=smoothstep(.57,.66,nz(l*.62+9.)+.20*smoothstep(1.3,.0,p.w.y));float j=smoothstep(.035,.008,b.x)*show;
 c=mix(c,c*mix(vec3(.80,.70,.62),vec3(1.05,1.0,.94),b.y),show*.55);c=mix(c,${C('#8f7a66')},j*.50);c=mix(c,${C('#c9956a')},smoothstep(.66,.74,m)*.32);
 float ms=nz(l*1.3+4.)+.34*smoothstep(1.0,.0,p.w.y)+.25*smoothstep(.5,1.,p.gn.y);c=mix(c,${C('#98995a')},smoothstep(.76,.84,ms)*.6);s.h=b.x*show*.08;return c;}
void surface(P p,inout S s){vec3 w=p.w;float n=nz3(w*1.3,p.gn),m=nz3(w*4.3+7.,p.gn);
 if(p.m==M_WALL){s.alb=stone(p,s,vec2(.58,.30));}
 else if(p.m==M_TRIM){s.alb=mix(${C('#d5b88f')},${C('#f6e3c1')},sat(p.tint*.6+n*.5));s.alb*=.90+.16*m;s.alb=mix(s.alb,${C('#98995a')},smoothstep(.62,.72,n+.12*p.gn.y)*.6);}
 else if(p.m==M_ROOF){s.alb=mix(${C('#38617d')},${C('#6590a6')},sat(p.tint*.7+n*.5-.12));s.alb=mix(s.alb,${C('#7f8f82')},smoothstep(.66,.8,m)*.45);s.alb*=mix(.55,1.,smoothstep(.02,.20,p.l.y));}
 else if(p.m==M_WOOD){float g=grain(vec2(p.l.x*3.,p.l.y*14.));s.alb=mix(${C('#7d4530')},${C('#b9764c')},sat(g*.6+p.tint*.4));}
 else if(p.m==M_METAL){s.alb=${C('#a98350')};}
 else if(p.m==M_CLOTH){s.alb=mix(${C('#c2262a')},${C('#f05546')},.5+.5*sin(p.l.x*7.-uTime*3.));}
 else if(p.m==M_PATH){vec4 b=bricks(p.l.zx+vec2(0.,.1),vec2(.66,.46),.8);float st=p.gn.y>.6&&abs(p.l.x)<1.2&&p.l.z!=0.?1.:0.;s.alb=mix(${C('#dbb58a')},${C('#f3d8ad')},sat(b.y*.7+n*.5-.1));s.alb=mix(s.alb,${C('#9d7a64')},smoothstep(.035,.008,b.x)*.75*st);}
 else if(p.m==M_ROCK){vec2 q=tri2(w,p.gn);float f=nz(q*vec2(1.1,.7))*.6+nz2(q*2.7)*.4;s.alb=mix(${C('#a8927b')},${C('#dfc49b')},smoothstep(.36,.60,f*.6+p.tint*.4));s.alb=mix(s.alb,${C('#a39a52')},smoothstep(.72,.95,p.gn.y*.75+n*.5)*.85);s.alb=mix(s.alb,s.alb*vec3(.50,.56,.60),smoothstep(.5,.05,w.y-uWater)*.75);}
 else if(p.m==M_GROUND){float f=fb(w.xz*1.4);s.alb=mix(${C('#838b46')},${C('#c4b85f')},smoothstep(.34,.60,f));s.alb=mix(s.alb,${C('#87873f')},smoothstep(.52,.68,nz2(w.xz*2.3))*.45);s.alb=mix(s.alb,${C('#7d7a3c')},smoothstep(-.08,-.28,w.y)*.6);}
 else if(p.m==M_LEAF){float t=sat(p.tint*.55+n*.35+.25*sat(p.gn.y)-p.aux*.45);float id=p.l.z;s.alb=id>4.5&&id<5.5?mix(${C('#4e5f3a')},${C('#86935a')},t):id>5.5&&id<6.5?mix(${C('#6d7a42')},${C('#9ba25c')},t):id>6.5?mix(${C('#8c8c42')},${C('#d6c266')},t):mix(${C('#878a3f')},${C('#d0c160')},t);}
 else if(p.m==M_FLOWER){s.alb=p.tint<.45?${C('#fffdf4')}*1.12:p.tint<.62?${C('#f4bb55')}:p.tint<.84?${C('#ea938f')}:${C('#b797cf')};}
 else if(p.m==M_GLOW){s.alb=${C('#e8b548')};}
 else if(p.m==M_TRUNK){s.alb=${C('#8a6448')};}
 else if(p.m==M_GLASS){s.alb=${C('#5a4038')};}
 else if(p.m==M_WATER){vec2 q=camQ(w.xz),qa=across(w.xz),sh=shore(w.xz);float hz=toHz();float br=nz(q*vec2(.34,.95)+vec2(uTime*.02,0.))*.6+nz2(q*vec2(.95,2.7)-uTime*.02)*.4;
  vec3 c=mix(${C('#b9cdd3')},${C('#8fb3c4')},smoothstep(0.,1.8,hz));c=mix(c,${C('#6c9fb0')},smoothstep(1.4,4.8,hz));c=mix(c,${C('#4a8494')},smoothstep(3.6,7.5,hz));c=mix(c,${C('#3a687c')},smoothstep(8.,14.,hz));
  c=mix(c,c*vec3(.86,.97,1.10),smoothstep(-2.,10.,q.x)*smoothstep(9.,1.,hz)*.8);
  float tq=smoothstep(.42,.60,nz(qa*vec2(.13,.24)+vec2(4.3,1.7))*.62+.30*smoothstep(6.5,.5,sh.y)+.09)*smoothstep(2.5,6.5,hz);c=mix(c,mix(${C('#50898c')},${C('#6cab9f')},smoothstep(.42,.62,br)),tq*.84);
  c*=mix(.86,1.12,smoothstep(.30,.70,br));c=mix(c,${C('#38697a')},smoothstep(.56,.68,nz(q*vec2(.22,.6)+23.))*smoothstep(5.,12.,hz)*.55);c=mix(c,${C('#ebe3d0')},exp(-hz*2.8)*.72);s.alb=c;}
 else s.alb=${C('#d5b88f')};
}`.replace('+w3(p)', '+3.'),
    shade: `vec3 shade(P p,inout S s){
 if(p.m==M_WATER){vec2 w=p.w.xz,q=camQ(w),sh=shore(w);float hz=toHz();vec3 c=s.alb;
  vec2 off=(vec2(nz(q*vec2(1.3,3.4)+uTime*vec2(.10,.06)),nz2(q*vec2(1.3,3.4)-uTime*.08))-.5)*vec2(.045,.02);vec3 m=mirror(off);float isC=smoothstep(.02,.16,length(m-${C('#b4cbd8')}));
  float sd=smoothstep(.65,.30,p.sh+(nz(w*1.7)-.5)*.3);c=mix(c,mix(${C('#35557c')},${C('#54789a')},smoothstep(.35,.68,nz(q*vec2(.7,1.9)))),sd*.84);
  float k=isC*smoothstep(9.,.5,sh.x)*smoothstep(.28,.56,nz(q*vec2(.5,2.6)+uTime*.05)+.24);c=mix(c,m*vec3(.80,.74,.62)+vec3(.0,.03,.04),k*.66*mix(1.,.45,sd));
  c=mix(c,mix(${C('#1f4a58')},${C('#2f6a70')},smoothstep(.4,.6,nz(q*vec2(.9,2.)))),smoothstep(2.4,.2,sh.x+(nz(w*1.3)-.5)*1.4)*.58);
  // sun path, a few crest strokes, broken foam
  float path=exp(-sq((q.x+8.6)/(1.5+hz*.16)))*smoothstep(.1,.9,hz)*smoothstep(8.,2.5,hz);c=mix(c,${C('#fbe3ba')},smoothstep(.55,.70,nz(q*vec2(.7,3.2)+uTime*vec2(.10,.04))*.7+nz2(q*vec2(1.9,6.))*.3)*path*.70);
  float ds=smoothstep(.765,.785,nz(q*vec2(.70,3.6)+uTime*vec2(.07,.02)))*smoothstep(.54,.60,nz2(q*.17+vec2(1.3,2.1))+.10*smoothstep(8.,2.,sh.y));
  float w1=nz(w*1.4+uTime*.08);float fo=surf(w,sh.x,.36)*smoothstep(.36,.56,nz2(w*.75+uTime*.03));float sp=smoothstep(.60,.70,w1*.6+nz2(w*5.)*.4+.10*smoothstep(1.,.0,sh.x))*smoothstep(1.2,.1,sh.x);
  float r1=band(sh.x+(w1-.5)*.6,.62,.055)*smoothstep(.46,.58,nz2(w*.9+3.));float r2=band(sh.y+(w1-.5)*.8,1.25,.05)*smoothstep(.50,.62,nz2(w*.8+13.));
  c=mix(c,${C('#f3f1e6')}*mix(.66,1.,p.sh),max(max(fo*.95,sp*.7),max(max(r1*.8,r2*.55),ds*.8)));return c;}
 if(p.m==M_GLASS)return s.alb*mix(.38,1.,p.sh);
 if(p.m==M_WALL&&abs(p.l.z)<.52&&p.gn.y<.5&&dot(p.gn,uSun)>.1)p.sh=max(p.sh,.95*smoothstep(.52,.34,abs(p.l.z)));// sunlit reveals
 float nl=dot(s.n,uSun);bool veg=p.m==M_LEAF||p.m==M_FLOWER;if(veg)nl=nl*.65+.30*s.n.y+.05;float wn=nz3(p.w*2.1+3.,p.gn);float d=nl*p.sh+(wn-.5)*.12*step(.02,nl);
 float lv=smoothstep(.0,.16,d)*.6+smoothstep(.22,.62,d)*.4;vec3 shT=veg||p.m==M_GROUND?vec3(.20,.225,.27):p.m==M_ROOF?vec3(.37,.42,.53):p.m==M_CLOTH?vec3(.55,.45,.5):vec3(.325,.300,.375);if(p.m==M_FLOWER)shT=vec3(.46,.46,.52);
 float up=s.n.y*.5+.5;vec3 shd=s.alb*shT*mix(.82,1.28,up)*mix(.90,1.14,smoothstep(.4,.6,wn));shd+=s.alb*vec3(.17,.09,.02)*(1.-up)*smoothstep(4.,-1.,p.w.y)*.6;
 vec3 lit=s.alb*mix(vec3(.80,.70,.64),vec3(1.16,1.10,1.02),smoothstep(.5,1.,lv));vec3 c=mix(shd,lit,smoothstep(0.,.7,lv));c+=s.alb*vec3(.16,.055,.0)*smoothstep(0.,.3,lv)*smoothstep(.8,.35,lv);
 c*=1.-.4*sat(p.aux)*(p.m==M_WALL?1.:0.);if(p.m==M_ROOF||p.m==M_METAL)c+=${C('#cfe0ea')}*.22*pow(sat(dot(s.n,normalize(uSun+p.V))),14.)*p.sh;return c+s.emi;}`,
    haze: `vec3 haze(vec3 c,P p){return c;}`,
    finish: `vec3 finish(vec2 uv){vec3 c=mix(sample_(uv),textureLod(tRaw,uv,0.).rgb,.56);vec2 px=uv*uRes/uS;vec3 ln=lines(uv,1.);int id=idAt(uv);bool off=idv(uv).a>.9||abs(uv.y-uView.y)<.006&&id>18;float fk=id==8||id==10||id==6?.18:1.;c=mix(c,c*${S('#6b4a48')},(off?0.:fk)*max(ln.x*.34,max(ln.y,ln.z)*.30));float br=bristle(uv,2.2,.10);
 // light shafts from the upper left, painted over everything beyond the castle
 vec2 a=vec2(uv.x*uRes.x/uRes.y+.10,1.12-uv.y);float th=atan(a.x,a.y),r=length(a);float sh=smoothstep(.48,.72,nz(vec2(th*6.5+uTime*.02,2.))*.75+.25*nz(vec2(th*17.,5.)))*smoothstep(1.02,.25,r)*smoothstep(.02,.4,th)*smoothstep(1.35,.9,th);float glow=smoothstep(.75,.05,r);
 float back=zAt(uv)-uFocus>6.?1.:.22;c=mix(c,${S('#fdeccd')},(sh*.40+glow*.30)*back);
 c*=.955+.09*br;c+=(paperH(px*1.1)-.35)*.028;return contrast(satu(c,1.08),1.09,.52);}`,
  },
});
