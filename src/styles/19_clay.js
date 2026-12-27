import { C } from '../render/common.glsl.js';
import { defineStyle, DEFAULT } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { SKYLIB } from './_b_sky.js';
import { outward, FIXN, oneGrid } from './_b_common.js';
import { LIB } from './_glsl.js';
const { M, TAU, PI, clamp, mix, rng, polar } = K;
// Clay lumps. M_A plant greens (tint picks the hue), M_B petals (tint picks the hue), M_C terracotta, M_D teal, M_E lilac, M_F rose brick, M_G moss
const pod = (g, l, w, th, o = {}) => g.with({ p: [0, l / 2, 0] }, q => q.ball(.5, { s: [w, l, th], seg: o.seg ?? 7, noise: l > .36 ? .1 : 0, freq: 1.5, seed: g.seq++ }));
/** Fat-leaved rosette pressed into the turf. */
function rosette(g, p, r, tint, R) { g.with({ p, r: [0, R() * 6, 0] }, q => { for (const [n, el, k] of [[6, 1.12, 1], [5, .66, .82], [3, .25, .6]]) for (let i = 0; i < n; i++) { q.set(M.A, tint + R.range(-.03, .03), (1 - k) * .3); q.with({ r: [el, (i + (k < 1 ? .5 : 0)) / n * TAU, 0] }, z => pod(z, r * k * 1.1, r * .52, r * .3)); } }); }
/** Upright sprig of paddle leaves. */
function sprig(g, p, h, tint, R) { for (let i = 0; i < 7; i++) { const a = i * 2.4 + R(), e = .2 + i * .1; g.set(M.A, tint + R.range(-.04, .04), 0); g.with({ p, r: [e, a, 0] }, q => pod(q, h * R.range(.7, 1.1) * (1 - i * .05), h * .22, h * .13)); } }
function posy(g, p, h, r, hue, R, n = 5) { g.set(M.A, .3); g.tube([p, [p[0], p[1] + h, p[2]]], r * .22, { seg: 5, sub: 1 }); g.with({ p: [p[0], p[1] + h, p[2]], r: [.75 + R.range(-.2, .2), -.785 + R.range(-.5, .5), 0] }, q => { for (let i = 0; i < n; i++) { q.set(M.B, hue, 0); q.with({ r: [PI / 2 - .25, i / n * TAU, 0] }, z => pod(z, r * 1.15, r * .85, r * .35, { seg: 6 })); } q.set(M.B, .72, 0); q.with({ p: [0, r * .16, 0] }, z => z.ball(r * .32, { seg: 6 })); }); }
/** Lupin: a stem studded with little balls. */
function lupin(g, p, h, r, hue, R) { g.set(M.A, .28); g.tube([p, [p[0] + .03, p[1] + h, p[2]]], .035, { seg: 5, sub: 1 }); for (let i = 0; i < 16; i++) { const t = i / 16, a = i * 2.4, q = r * (1 - t * .55); g.set(M.B, hue + R.range(-.03, .03), 0); g.with({ p: [p[0] + Math.sin(a) * q, p[1] + h * mix(.62, 1.08, t), p[2] + Math.cos(a) * q] }, z => z.ball(r * .62 * (1 - t * .3), { seg: 5 })); } }
const moss = (g, p, r, R) => { g.set(M.G, R(), 0); g.with({ p }, q => q.ball(r, { s: [1.1, .55, 1], noise: .5, freq: 6, seg: 14, seed: R() * 9 })); };
const lump = (g, w, h, d, o) => g.box(w, h, d, { r: Math.min(w, h, d) * .34, jit: .022, ...o });

export default defineStyle({
  id: 'clay', n: 19, name: 'Marbled clay', blurb: 'Hand-rolled polymer clay with fingerprints, set in glossy teal resin water.', accent: '#ffe27a', chrome: { bg: '#f6ddd2', ink: '#5b3f57', hi: '#8f6fa8' },
  sun: { az: -138, el: 42, color: '#ffeed8', int: 2.02, soft: .0026 }, amb: { sky: '#cfd9e6', gnd: '#d9a99c', k: .5 }, exposure: 1, tone: 'none', horizon: 35,
  post: { ao: { r: .8, k: 1.25, tint: '#4a2a35' }, dof: { near: 15, far: 14, max: .009, nearBand: 7, farBand: 7 }, mirror: true, bloom: .1, bloomTh: .85 },
  land: { rough: .12, dome: .14, wob: .5, islet: [2.05, 1.95] },
  metrics: { towerR: 1.47, towerH: 7.3, roofH: 1.45, towerTop: .7, bridgeL: 9.6, slit: { w: .36, h: .72 }, win: { w: .8, h: 1.35 }, gate: { w: 1.36, h: 2.2 }, wallH: 3.6, gateH: 4.7 },
  kit: {
    prof: t => 1.0 + .07 * (1 - t) - .05 * t, bodyStep: .4, stringcourse: false, pilasters: false, niche: null, wallMerlonH: .34, merlonGap: .62, gateMerlons: 4,
    towerVariant: i => i % 2,
    towerBody(g, c) { DEFAULT.towerBody(g, { ...c, k: { ...c.k, wallMat: M.H } }); },
    towerCarve: (u, v, w, d) => d - .05 * (K.noise3(u * 1.1, v * 1.1, 4) - .5) - .018 * (K.noise3(u * 3.4, v * 3.4, 9) - .5),
    wallCarve: (u, v, w, d) => d - .04 * (K.noise3(u * 1.1, v * 1.1, w + 7) - .5) - .016 * (K.noise3(u * 3.4, v * 3.4, w) - .5),
    slitFill(g, c) { g.set(M.C, .15, .5); K.planks(g, { w: c.m.slit.w * 1.3, h: c.m.slit.h * 1.05, n: 2, d: .06 }); },
    slit(g, c) { const z = c.m.slit; g.set(M.D, .5); K.mould(g, { ...z, prof: K.rrect(.13, .17, .065, 3, .055, .03), step: .07 }); lump(g, 0, 0, 0, {}); g.with({ p: [0, -.05, .05] }, q => lump(q, z.w + .3, .13, .2)); },
    towerFoot(g, c) { const { R } = c, n = 11, r = R * 1.09; K.ring(g, n, r - .02, .36, (q, i) => { q.set(M.F, .3 + .45 * K.hash(i, c.seed), 0); const w = TAU * r / n * .97; q.with({ r: [0, 0, 0] }, z => z.box(w, .86, .3, { r: .08, div: [2, 0, 0], jit: .02, seed: i, warp: s => { s[2] -= s[0] * s[0] / (2 * r); } })); }); },
    towerDeco(g, c) { // pegs pushed into the drum, a few terracotta bricks
      const { R, H, k } = c, Q = c.rng; for (let i = 0; i < 9; i++) { const a = i * 2.39996 + Q() * .5, y = mix(H * .42, H * .93, ((i * .618) % 1)), r = R * k.prof(y / H); if (c.ops.some(o => Math.abs(o.v + .3 - y) < .7 && Math.abs(Math.sin((o.s * TAU - a) / 2)) < .25)) continue; g.set(M.E, Q(), 0); g.with({ p: polar(a, r, y), r: [-.12, a, 0] }, q => q.with({ p: [0, 0, .16] }, z => z.box(.42, .42, .62, { r: .13, jit: .02, seed: i, warp: s => { const f = 1.15 - (s[2] + .22) * .9; s[0] *= f; s[1] *= f; s[1] += s[2] * .12; } }))); }
      for (let i = 0; i < 4; i++) { const a = Q() * TAU, y = Q.range(.9, H * .8), r = R * k.prof(y / H); if (c.ops.some(o => Math.abs(o.v + .3 - y) < .8 && Math.abs(Math.sin((o.s * TAU - a) / 2)) < .3)) continue; g.set(M.C, .7 + Q() * .3, 0); g.with({ p: polar(a, r - .02, y), r: [0, a, Q.range(-.1, .1)] }, q => lump(q, .3, .17, .1, { seed: i })); } },
    corbels: null, parapet: null, drum: null, flag: null, finial: null, drumH: 0,
    roof(g, c) { // truncated cone of thick tiles with an open ring on top
      const { R, H, k, kk } = c, h = c.m.roofH * kk, r0 = R * 1.29, r1 = R * .68, pr = t => [r1 + (r0 - r1) * (1 - t ** 1.3), h * t]; g.with({ p: [0, H - .05, 0] }, q => {
        q.set(M.WALL, .5); q.lathe(K.fillet([[R * .8, -.2], [R * 1.08, -.22], [R * 1.26, -.05], [R * 1.26, .1], [.1, .12]], .1, 4), { seg: 36 }); K.ring(q, 10, R * 1.02, -.3, (z, i) => { z.set(M.E, K.hash(i, 3), 0); z.with({ p: [0, 0, .03] }, s => lump(s, .22, .26, .24, { seed: i })); });
        q.set(M.E, .3, .4); q.lathe([[.1, .05], [r0 * .95, -.02], [r0 * .93, .08], [r1 * .9, h - .04], [.02, h - .1]], { seg: 32, crease: 40 });
        K.tiles(q, { prof: pr, rows: 5, w: .5, shape: 'square', thick: .1, lift: .03, over: 1.14, jit: .12, belly: .03, cut: .1, nu: 6, fit: .9, seed: 3 + c.idx % 2, tint: (j, i, S) => { q.mat = M.E; return S(); } });
        const n = 13; K.ring(q, n, r1 * .88, h + .06, (z, i) => { z.set(M.E, K.hash(i, 8), 0); z.box(TAU * r1 * .88 / n * .98, .28, .3, { r: .1, jit: .03, seed: i * 3 }); }); q.set(M.E, .45, .15); q.lathe(K.fillet([[r1 * .8, h - .06], [r1 * .5, h - .02], [.01, h + .02]], .05), { seg: 20 });
      }); },
    roofMat: M.E, ridgeMat: M.E, pinnacleMat: M.E, bargeMat: M.E, tileH: .36, tileW: .46, tileOpt: { shape: 'square', thick: .085, lift: .03, over: 1.14, jit: .12, belly: .03, cut: .1, nu: 5, fit: .92 },
    merlon(g, w, h, d, c, i) { g.set(M.WALL, .5); if (K.hash(i, 21, c.seed) > .9) g.set(M.C, .8); g.with({ p: [0, h / 2 - .03, 0] }, q => lump(q, w * 1.08, h, d, { seed: i * 1.7 })); },
    wallDeco(g, c) { const R = c.rng; for (const s of [1, -1]) for (const [a, b] of c.runs) { const n = Math.round((b - a) * 1.1); for (let i = 0; i < n; i++) { const u = R.range(a + .5, b - .3), v = R.range(.3, c.h - .75); if (c.ops.some(o => { const z = o.kind === 'gate' ? c.m.gate : c.m.win; return Math.abs(u - o.u) < z.w / 2 + .45 && v > o.v - .35 && v < o.v + z.h + .35; })) continue; g.set(R() < .6 ? M.C : M.F, R(), 0); g.with({ p: [u, v, s * (c.t / 2 + .01)] }, q => lump(q, R.range(.26, .42), .2, .1, { seed: i })); } } },
    gateDeco(g, c, o) { const { m } = c, R = c.rng; for (const s of [1, -1]) for (const x of [-1, 1]) for (let i = 0; i < 2; i++) { g.set(M.C, R(), 0); g.with({ p: [o.u + x * (m.gateW / 2 - .2), R.range(2.4, 3.8), s * (m.gateT / 2 + .01)] }, q => lump(q, .26, .16, .1, { seed: i })); } },
    gateTrim(g, c) { g.set(M.C, .5); K.arch(g, { ...c.m.gate, tw: .36, td: .26, len: .38, r: .06, gap: .02, jit: .12, jz: .05, seed: 4, sink: .06 }); },
    winTrim(g, c) { const z = c.m.win; g.set(M.D, .5); K.mould(g, { ...z, prof: K.rrect(.19, .24, .09, 4, .07, .05), step: .08 }); g.with({ p: [0, -.06, .06] }, q => q.box(z.w + .4, .17, .26, { r: .08, div: [3, 0, 0], jit: .015 })); },
    pierW: .62, archTop: -.4, railH: .24, pierMat: M.WALL,
    voussoirs: true,
    pier(g, c, z) { const { w, y1 } = c; for (const s of [1, -1]) { g.set(M.F, .85, 0); g.with({ p: [s * (w * .43 + .06), (y1 - .05) / 2, z] }, q => q.box(.26, -.05 - y1, .5, { r: .09, div: [0, 6, 0], jit: .02 })); } },
    deck(g, c) { const { L, w } = c, R = rng(5), z0 = -2.1, z1 = L + .35, n = Math.round((z1 - z0) / .42), d = (z1 - z0) / n; for (let i = 0; i < n; i++) { const k = i % 2 ? 2 : 3; let x = -w / 2 + .1; for (let j = 0; j < k; j++) { const ww = (w - .2) / k; g.set(M.PATH, R(), 0); g.with({ p: [x + ww / 2, -.01, z0 + (i + .5) * d] }, q => q.box(ww * .97, .13, d * .95, { r: .035, jit: .012, seed: i * 5 + j })); x += ww; } } },
    rails(g, c) { const { L, w } = c, z0 = -.05, z1 = L - .05, zs = [z0 + .2, ...c.piers, z1 - .15]; for (const s of [1, -1]) { const x = s * (w / 2 - .04), n = Math.round((z1 - z0) / .85); for (let i = 0; i < n; i++) { g.set(M.F, .55 + .45 * K.hash(i, s + 2), 0); g.with({ p: [x, .12, z0 + (i + .5) * (z1 - z0) / n] }, q => q.box(.25, .34, (z1 - z0) / n * .985, { r: .07, div: [0, 0, 1], jit: .015, seed: i })); } for (const z of zs) { g.set(M.F, .8, 0); g.with({ p: [x, .2, z] }, q => q.box(.34, .54, .36, { r: .1, jit: .015 })); g.set(M.F, .12, 0); g.with({ p: [x, .57, z] }, q => q.ball(.2, { seg: 14, noise: .04 })); } } },
    landing(g, c) { const R = rng(c.seed); for (let i = 0; i < 0; i++) { g.set(M.PATH, R(), 0); g.with({ p: [R.range(-.5, .5), .02, c.L + .5 + i * .28], r: [0, R.range(-.3, .3), 0] }, q => lump(q, .5, .1, .26, { seed: i })); } },
    turfOpt: { lip: false },
    terrace(g, c, y1) { const { k, land } = c; oneGrid(c, .5, .44, () => { K.turf(g, land, k.turfOpt); K.skirt(g, land, y1); for (const loop of land.rim(0, .3)) { g.set(M.ROCK, .5); k.cliff(g, c, loop, y1); } }); }, // a coarser grid: small steps need no more
    cliff(g, c, loop, y1) { // turf rolled over the edge like a thick blanket, pinched into lobes
      const { land } = c; g.set(M.GROUND, .5, 0); for (const lp of c.raised ? [loop] : land.rim(0, .16)) { const m = Math.max(3, Math.round(lp.len / 1.15)); g.band(lp, 8, (s, j, p) => { const f = s / lp.len * m + .35 * Math.sin(s / lp.len * TAU * 3) , w = Math.abs(Math.sin(f * PI)) ** .55, n = K.noise2(p.x * .5 + 3, p.z * .5 + 9), k = (.34 + .5 * n) * (.62 + .5 * w), o = .30 * (.72 + .36 * w), t = j / 8 * PI * 1.08; return [-.14 + (o + .14) * Math.sin(Math.min(t, PI * .5)) ** .8 * (t > PI * .5 ? mix(1, .55, (t / PI - .5) * 2) : 1), land.top(p.x, p.z, 0) + .015 - k * (1 - Math.cos(Math.min(t, PI))) * .5]; }); }
      g.set(M.ROCK, .5); K.columns(g, loop, { y1, w: [1.0, 2.5], flare: .24, out: .1, jz: .3, bevel: .3, round: 1, jit: .09, drop: .35, y0: -.24, fit: 1.1, brow: .7, split: .75, depth: 1.1, seed: 9 }); g.set(M.ROCK, .5); K.boulders(g, loop, { y: c.land.water + .08, out: .30, density: .2, s: [.42, .7], planes: 11, bevel: .4, round: 1, seed: 4 }); },
    dress(g, c) {
      const { land, plan } = c, near = (x, z, d) => land.top(x, z, d);
      K.scatter(land, .55, 4, (x, z, d, f, R, isl) => {
        if (d > -.35 || c.onPath(x, z, .12)) return; const q = R(), y = near(x, z); if (f < .1) return;
        if (f < .75 && !isl) { if (q < .24) rosette(g, [x, y + .02, z], R.range(.42, .6), .62, R); else if (q < .38) sprig(g, [x, y, z], R.range(.55, .8), .1, R); else if (q < .52) sprig(g, [x, y, z], R.range(.6, .9), .42, R); else if (q < .7) for (let k = 0; k < 2; k++) posy(g, [x + R.range(-.18, .18), y, z + R.range(-.18, .18)], R.range(.2, .45), R.range(.13, .18), [.05, .3, .5, .05, .3][Math.floor(R() * 5)], R); else if (q < .8) moss(g, [x, y, z], R.range(.2, .34), R); return; }
        if (q < .1) moss(g, [x, y, z], R.range(.2, .36), R); else if (q < (isl ? .26 : .13)) posy(g, [x, y, z], R.range(.2, .34), R.range(.17, .24), [.05, .5, .3][Math.floor(R() * 3)], R, 5); else if (q < (isl ? .36 : .17)) rosette(g, [x, y, z], R.range(.36, .5), .62, R);
      });
      plan.s.towers.forEach((t, i) => { const o = outward(c, t), a = Math.atan2(o[0], o[1] - .35), R = rng(i + 5); for (let k = 0; k < 5; k++) { const b = a + (k - 2) * .16, rr = 1.75 + (k % 2) * .32, x = t.x + Math.sin(b) * rr, z = t.z + Math.cos(b) * rr; if (land.d(x, z) < -.25 && !c.onPath(x, z)) { lupin(g, [x, land.top(x, z), z], R.range(.8, 1.35), .17, .3 + R.range(-.05, .05), R); sprig(g, [x, land.top(x, z), z], .5, .4, R); } } });
    },
    water(g, c) { K.sea(g, c.land.water, 90, { rows: 12 }); },
  },
  glsl: {
    lib: LIB + `
vec2 vn2(vec2 p){return vec2(vnt(p),vnt(p+vec2(37.2,11.7)));}
// nerikomi: colour bands folded by repeated domain warps (after glsl-studies ceramics/11)
vec3 marble(vec3 w){float a=w.x*.62+w.z*.18,b=w.z*.62-w.x*.18;vec2 f=vec2(vnt(vec2(a*1.1,w.y*.62))+vnt(vec2(b*1.1+9.,w.y*.62+5.)),vnt(vec2(a*1.1+31.,w.y*.7+3.))+vnt(vec2(b*1.1+17.,w.y*.7)))-1.;float g=vnt(vec2(a*2.6,w.y*1.5)+f*1.3)+vnt(vec2(b*2.6+4.,w.y*1.5+8.)+f*1.3)-1.;
 float t=w.y*.52+f.x*1.15+g*.34,k=fract(t),h=fract(t*2.1+f.y*.8);vec3 c=mix(${C('#efb6b4')},${C('#f7e6d6')},smoothstep(.12,.5,k)*smoothstep(1.,.62,k));c=mix(c,${C('#dc8fae')},smoothstep(.30,.40,h)*smoothstep(.62,.50,h)*.85);c=mix(c,${C('#bf97cb')},smoothstep(.56,.62,h)*smoothstep(.80,.70,h)*.9);return mix(c,${C('#fbf3e8')},smoothstep(.80,.85,h)*smoothstep(.99,.92,h));}
vec2 scr_(vec2 w){return vec2(w.x+w.y,w.y-w.x)*.7071;}
/// long rounded folds that sweep round the island. x height, y light gathered beside them
vec2 folds_(vec2 w,float e){vec2 q=scr_(w);float a=e+3.4*(vnt(q*.15+vec2(0.,uTime*.016))-.5)+.30*sin(q.x*.55+q.y*.35+uTime*.12);vec2 o=vec2(0);for(int k=0;k<5;k++){float f=float(k),r=a-(2.7+f*3.1+f*f*.45),on=smoothstep(.36,.62,vnt(q*.11+f*7.3+4.));o.x+=on*(.25*exp(-sq(r/.52))+.10*exp(-sq((r-1.05)/.22))+.055*exp(-sq((r-1.62)/.16))+.03*exp(-sq((r+.95)/.15)));o.y+=on*(exp(-sq((r+.66)/.36))+.5*exp(-sq((r-.62)/.18)));}return o;}
/// light focused by the ripples on the resin's floor: fine bright net, thick at the knots
float net_(vec2 w){vec2 q=w*.40+(vn2(w*.35+uTime*.03)-.5)*1.5+(vn2(w*1.1-uTime*.05)-.5)*.42;vec4 v=voro(q+uTime*.012);float e=v.y+.05*(vnt(w*2.3)-.5);return exp(-e*42.)*.8+exp(-e*8.)*.45;}`,
    sky: SKYLIB + `
const vec3 FARC=${C('#a9c6d2')};
/// hand-pressed surface: soft lumps, returns a small tilt for the normal
vec2 press_(vec2 q){const float e=.12;float a=s2(q,150.,1.)*.6+s2(q,330.,2.)*.4;return vec2(s2(q+vec2(e,0),150.,1.)*.6+s2(q+vec2(e,0),330.,2.)*.4-a,s2(q+vec2(0,e),150.,1.)*.6+s2(q+vec2(0,e),330.,2.)*.4-a)/e;}
/// cloud rolled from balls of white clay with rosy ones pushed in. p from its centre, w half width
void puff_(inout vec3 c,vec2 p,float w,float s,vec2 pr){float z=-9.,d=-9.,pk=0.;vec3 n=vec3(0,0,1);
 for(int i=0;i<9;i++){float f=float(i),u=(f-4.)/4.;vec2 r=hash22(vec2(f+s*13.,s+5.));float ra=w*mix(.24,.40,r.x)*(1.-.62*u*u);vec2 e=p-vec2(u*w*.92,ra*.45+(1.-u*u)*.42*w*r.y*(mod(f,2.)));float l=length(e);d=max(d,ra-l);if(l<ra){float k=sqrt(ra*ra-l*l),zz=k+(r.y-.5)*w*.12;if(zz>z){z=zz;n=vec3(e,k)/ra;pk=step(.70,fract(r.x*7.7))+.4*smoothstep(.3,1.,abs(u));vec2 dn=n.xy-vec2(.12,.18);float t=length(dn);if(fract(r.y*5.)>.45&&t<.2)n.xy+=dn/.2*sin(t/.2*PI)*-1.1;}}}
 d=min(d,p.y+w*.16+.05*sin(p.x*2.+s));n.xy-=pr*.16;n.y-=.8*smoothstep(.45,.0,p.y+w*.16);n=normalize(n);float l=dot(n,normalize(vec3(-.45,.72,.55)));vec3 k=mix(${C('#c3b2dc')},${C('#fffaf4')},smoothstep(-.35,.62,l));k=mix(k,k*${C('#f8d2dc')},sat(pk)*.8);k*=mix(.90,1.,smoothstep(.0,.35,d));c=mix(c,k,over_(d));}
vec3 clay_(vec3 col,float d,float sl,vec2 pr){float t=1.-smoothstep(0.,2.4,d);return col*(.86+.24*t-.55*sl-.10*pr.x+.12*pr.y)*mix(1.10,1.,smoothstep(0.,.14,d));}
float gA(float x){return .8+2.4*roll_(x,8.,3.);}
float gB(float x){return .25+1.9*roll_(x,6.,7.);}
void tree_(inout vec3 c,vec2 p,float r,vec3 col,vec2 pr){float st=min(.10*r+.02-abs(p.x),min(p.y+.25,r*.9-p.y));c=mix(c,${C('#9a6a4c')},over_(st));p.y-=r*1.35;float d=-9.,z=-9.;vec3 n=vec3(0,0,1);for(int i=0;i<3;i++){float f=float(i)-1.;vec2 e=p-vec2(f*r*.55,-.12*r*abs(f)+.12*r);float ra=r*(.8-.16*abs(f)),l=length(e);d=max(d,ra-l);if(l<ra){float k=sqrt(ra*ra-l*l);if(k>z){z=k;n=vec3(e,k)/ra;}}}n=normalize(n-vec3(pr*.2,0));c=mix(c,col*(.58+.62*sat(.35+.65*dot(n,normalize(vec3(-.5,.75,.5))))),over_(d));}
vec3 backdrop(vec2 q){vec2 pr=press_(q);float t=s2(q,12.,1.)*1.6;vec3 c=mix(${C('#e8d9ea')},${C('#a9cdec')},smoothstep(1.2,5.2,q.y+t*.8));c=mix(c,${C('#a5a9e2')},smoothstep(5.5,12.5,q.y+t));c=mix(c,${C('#d3bfe6')},.5*smoothstep(.55,.85,s2(q*vec2(1.,2.),14.,6.)));c*=1.+.03*(pr.x-pr.y);
 {vec4 z=slot_(q.x+uTime*.03+3.,9.,6.);puff_(c,vec2(z.x,q.y-mix(5.4,6.8,z.y)),mix(1.1,1.7,z.z),z.w+20.,pr);}
 {vec4 z=slot_(q.x+uTime*.06,6.,2.);puff_(c,vec2(z.x,q.y-mix(6.9,8.8,z.y)),mix(3.3,4.8,z.z),z.w,pr);}
 vec4 o;float h,g;h=domes_(q.x,11.,3.,2.8,5.0,6.2,1.9,o);if(h>q.y-.2)c=mix(c,clay_(mix(${C('#a9b4d2')},${C('#b7c6dc')},o.z*.3),h-q.y,o.x/o.w*.45,pr),over_(h-q.y));
 h=domes_(q.x,7.,7.,4.0,6.9,6.4,1.35,o)+.12*s1(q.x,60.,2.);if(h>q.y-.2){float cr=smoothstep(.10,.0,abs(o.x+.5*sin((o.y-q.y)*1.4+o.z)-.7))*smoothstep(.3,1.2,h-q.y);c=mix(c,clay_(mix(${C('#a583b9')},${C('#8f76ad')},smoothstep(0.,4.,h-q.y))*(1.-.18*cr),h-q.y,o.x/o.w*.5,pr),over_(h-q.y));}
 h=gA(q.x);g=gA(q.x+.3)-h;c*=1.-.15*smoothstep(-.4,.05,h-q.y);c=mix(c,clay_(mix(${C('#c9b2cc')},${C('#a7bb84')},smoothstep(.25,.6,s1(q.x,9.,4.))),h-q.y,g*.9,pr),over_(h-q.y));
 {vec4 z=slot_(q.x,56.,3.);float cx=q.x-z.x;if(z.y>.45)tree_(c,vec2(z.x,q.y-gA(cx)),mix(.3,.5,z.z),mix(${C('#8fae62')},${C('#5f9a7c')},step(.75,z.z)),pr);}
 h=gB(q.x);g=gB(q.x+.3)-h;c*=1.-.15*smoothstep(-.4,.05,h-q.y);c=mix(c,clay_(mix(${C('#a9b56c')},${C('#8b9c5c')},smoothstep(0.,1.6,h-q.y)),h-q.y,g*.9,pr),over_(h-q.y));
 {vec4 z=slot_(q.x+.9,40.,8.);float cx=q.x-z.x;if(z.y>.5)tree_(c,vec2(z.x,q.y-gB(cx)),mix(.42,.8,z.z),mix(${C('#a6b65e')},${C('#548468')},step(.6,z.z)),pr);}
 // rolled mauve rocks along the far shore
 h=.55+.35*s1(q.x,60.,3.)-1.1*pow(abs(fract(q.x*36./96.)-.5)*1.4,2.);c=mix(c,clay_(mix(${C('#b48fa6')},${C('#93788f')},smoothstep(0.,.5,h-q.y)),h-q.y+.4,(fract(q.x*36./96.)-.5)*.7,pr),over_(h-q.y)*step(.35,s1(q.x,14.,8.)));
 return mix(c,FARC,smoothstep(.42,.0,q.y));}
vec3 sky(vec3 rd,vec2 uv){if(uv.x>-.5)return backdrop(skyQ(uv));float y=sat(rd.y);vec3 c=mix(${C('#dbe6ea')},${C('#6f98a8')},smoothstep(0.,.8,y));float a=atan(rd.x,rd.z);c+=vec3(.8,.77,.7)*smoothstep(.55,.8,sin(a*2.+1.2)*.5+.5)*smoothstep(.2,.4,y)*smoothstep(.8,.55,y);return c;}`,
    surface: `
/// poured resin: nearly still, a few long folds, nested ripples where it climbs the clay
float wh(vec2 w){vec2 sh=shore(w),q=scr_(w);float e=sh.x,h=(vnt(q*vec2(.2,.36)+uTime*.03)-.5)*.13+(vnt(q*vec2(.7,1.2)-uTime*.05)-.5)*.018+folds_(w,e).x;
 float wb=.09*sin(q.x*1.3+q.y*1.7)+.12*(vnt(w*1.1)-.5);h+=exp(-sq((e-.02)/.09))*.075+exp(-sq((e-.34-wb)/.07))*.030+exp(-sq((e-.62-wb*1.6)/.07))*.018+exp(-sq((e-1.05-wb*2.4)/.08))*.010;return h;}
void surface(P p,inout S s){float fx=1.;if((p.m==M_WALL||p.m==M_C)&&p.l.z<0.&&p.aux>.5){if(p.m==M_WALL)fx=1./(1.-.55*p.aux);p.aux=sat(1.-abs(p.l.z)/.6);fx*=1.-.5*p.aux;} // carve() counts a wall's back face as deep interior
 if(p.m==M_WATER){vec3 w=p.w;const float e=.045;float h0=wh(w.xz);vec2 gd=vec2(wh(w.xz+vec2(e,0))-h0,wh(w.xz+vec2(0,e))-h0)/e;s.n=normalize(vec3(-gd.x,1.,-gd.y));s.h=0.;s.rough=.08;s.spec=vec3(.04);
  s.alb=vec3(1.+.10*(vnt(w.xz*.15+2.)-.5)+.06*(vnt(w.xz*.5)-.5)+.05*(grain(w.xz*2.)-.5));return;}
 vec3 w=p.w;float lum=nz3(w*2.2,p.gn),fine=gr3(w*4.,p.gn),big=nz3(w*.7,p.gn);
 // thumb dents, then fingerprint ridges where a pad pressed
 float pr=smoothstep(.6,.72,nz3(w*1.1+7.,p.gn));vec2 fq=tri2(w,p.gn);float rid=sin((length(fract(fq*.7)-.5)*2.+nz(fq*2.)*.35)*75.)*pr;
 s.h=lum*.07+fine*.006+rid*.0018;s.rough=.62;s.spec=vec3(.035);s.sss=.3;s.sheen=.05;
 float blot=(big-.5)*.18+(fine-.5)*.06;
 if(p.m==M_WALL||p.m==M_H){vec2 q=p.l.xy;float low=smoothstep(4.6,1.,p.w.y);float pv=vnt(q*vec2(.7,.9)+5.);vec3 plain=mix(${C('#e8ada3')},${C('#f4dcc6')},smoothstep(.35,.65,pv+.1*(lum-.5)));float mk=smoothstep(.4,.55,low+.7*(vnt(q*vec2(.55,.5)+20.)-.5));vec3 c=mix(plain,marble(w),p.m==M_H?mk:mk*.45);s.alb=mix(c,${C('#e091a6')},smoothstep(1.1,.1,p.w.y)*.4);s.alb=mix(s.alb,${C('#dd8a68')},smoothstep(.12,.3,p.aux)*step(abs(p.gn.y),.9)*.7);}
 
 else if(p.m==M_TRIM){s.alb=mix(${C('#df8f90')},${C('#f0c3ab')},p.tint);}
 else if(p.m==M_F){s.alb=mix(${C('#c96483')},${C('#eba99e')},smoothstep(.1,.9,p.tint));}
 else if(p.m==M_C){s.alb=mix(${C('#c96847')},${C('#e59a72')},p.tint);}
 else if(p.m==M_D){s.alb=${C('#3f8f93')};}
 else if(p.m==M_E||p.m==M_ROOF){s.alb=mix(${C('#8a739e')},${C('#b29cc0')},sat(p.tint*.8+(lum-.5)*.8+.1));s.alb*=1.-.45*p.aux;}
 else if(p.m==M_PATH){s.alb=mix(${C('#e8b69b')},${C('#f6dcbd')},p.tint);}
 else if(p.m==M_ROCK){float f=nz3(w*.9+3.,p.gn);s.alb=mix(${C('#7f6353')},${C('#b3917c')},sat(f*1.2+p.tint*.5-.4));s.alb=mix(s.alb,${C('#93858a')},smoothstep(.72,.9,p.tint)*.7);s.h=nz3(w*1.6,p.gn)*.06+fine*.01+smoothstep(.5,.53,nz3(w*vec3(2.4,.8,2.4),p.gn))*.012;s.alb*=mix(.62,1.,smoothstep(.0,.5,w.y-uWater));s.rough=mix(.25,.7,smoothstep(.0,.35,w.y-uWater));s.sss=.12;}
 else if(p.m==M_GROUND){float f=nz3(w*1.1,p.gn),g2=nz3(w*7.,p.gn);s.alb=mix(${C('#6d7c3e')},${C('#8f9956')},smoothstep(.3,.7,f));float ms=smoothstep(.54,.62,nz2(w.xz*.8+3.))*smoothstep(.75,.95,p.gn.y);s.alb=mix(s.alb,${C('#7c7430')},ms*.55);s.h=mix(lum*.12+f*.07+smoothstep(.45,.6,nz3(w*2.1+9.,p.gn))*.05,g2*.09+fine*.06,ms);s.alb*=mix(1.,.82+.36*g2,ms);}
 else if(p.m==M_G){s.alb=mix(${C('#7b7d2c')},${C('#a9a548')},p.tint);s.h=nz3(w*9.,p.gn)*.05+fine*.05;}
 else if(p.m==M_A||p.m==M_LEAF){s.alb=p.tint<.25?mix(${C('#b9b83c')},${C('#d5c94e')},p.tint*4.):p.tint<.52?mix(${C('#4b7a45')},${C('#7ba050')},(p.tint-.25)*4.):${C('#4a9088')};s.sss=.5;}
 else if(p.m==M_B||p.m==M_FLOWER){s.alb=p.tint<.15?${C('#e8607a')}:p.tint<.4?mix(${C('#7e5aa6')},${C('#a584c8')},(p.tint-.2)*5.):p.tint<.6?${C('#f6ead2')}:${C('#edc04a')};s.sss=.5;}
 else if(p.m==M_GLASS){s.alb=${C('#5a3a34')};}
 s.alb*=1.+blot;s.ao*=fx;}`,
    shade: FIXN + `vec3 shade(P p,inout S s){fixN(p,s);
 if(p.m==M_WATER){vec2 sh=shore(p.w.xz);vec3 N=s.n;float nv=sat(dot(N,p.V)),fr=.06+.94*pow(1.-nv,4.5);
  // clear resin over a pale tray: lighter with distance, deep under the clay
  vec2 q=scr_(p.w.xz);float far=smoothstep(15.,0.,toHz()),swell=vnt(q*vec2(.10,.24)+vec2(5.,uTime*.02));vec3 c=mix(${C('#508488')},${C('#8dbab9')},far)*s.alb*(.80+.42*swell);c=mix(c,${C('#0f3236')},.90*exp(-max(sh.x,0.)*.72));c*=mix(${C('#8fa6b4')},vec3(1.),p.sh);
  vec2 fo=folds_(p.w.xz-N.xz*.6,shore(p.w.xz-N.xz*.6).x);float some=smoothstep(.56,.78,vnt(q*.22+11.));c+=${C('#8fe0cf')}*net_(p.w.xz-N.xz*1.6)*(.025+.24*some)*mix(.12,1.,p.sh)*smoothstep(.3,1.8,sh.x);c+=${C('#4fc9b8')}*fo.y*.17*mix(.3,1.,p.sh);
  // the model mirrored, dark and clear; the open sky only tints
  vec2 off=N.xz*vec2(.055,.045);vec3 m=mirror(vec2(off.x,-abs(off.y))),ms=sky(reflect(-p.V,vec3(0,1,0)),vec2(-1.));float ob=smoothstep(.04,.14,length(m-ms))*smoothstep(10.,3.,sh.x);c=mix(c,m*vec3(.27,.38,.38)+${C('#0f3a3d')}*.38,ob*(.62+.3*fr));
  c=mix(c,${C('#a9bfe0')},(1.-ob)*(fr*.30+.13*smoothstep(.45,.8,vnt(q*vec2(.16,.3)+31.))));
  // soft light rolling over the folds, a small hard glint on the crest, shade behind
  float sl=dot(N.xz,normalize(vec2(-.80,.10)));float br=smoothstep(.35,.7,vnt(q*1.3+3.));c=mix(c,${C('#b4cbdc')},smoothstep(.06,.40,sl)*.42*mix(.4,1.,p.sh));c+=vec3(1.,.99,.95)*smoothstep(.27,.34,sl)*smoothstep(.46,.38,sl)*.42*br*mix(.3,1.,p.sh);c=mix(c,c*vec3(.42,.70,.72),smoothstep(.05,.36,-sl)*.75);
  vec2 gp=p.w.xz*5.;float gl=hash12(floor(gp));c+=vec3(1.)*step(.994,gl)*smoothstep(.22,.05,length(fract(gp)-.5))*.30*p.sh;
  return safe(c,s.alb*.5);}
 return safe(shadeBase(p,s),s.alb*.6);}`,
    haze: `vec3 haze(vec3 c,P p){if(p.m==M_WATER)c=mix(c,FARC,smoothstep(mix(4.5,.8,smoothstep(.3,.55,p.V.y)),.0,toHz()));return c;}`,
    finish: `vec3 finish(vec2 uv){vec3 c=sample_(uv);c=contrast(satu(c,1.06),1.04,.5);vec2 v=uv-.5;c*=1.03-.16*dot(v,v);return c;}`,
  },
});
