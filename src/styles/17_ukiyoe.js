import { C, S } from '../render/common.glsl.js';
import { carve } from '../core/mesher.js';
import { defineStyle, DEFAULT } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { LIB } from './_glsl.js';
import { ALIB, ASKY, ASHADE, INK, glv, glarr, lightPane } from './_a_lib.js';
import { pentRoof, gableRoof, kirizuma, hisashi, capRoof, timbering, sq, faceOf, beam, shutter, cherry } from './_a_japan.js';
const { M, TAU, PI, clamp, mix, rng } = K, Q = PI / 2;

const BODY = 1.12, half = t => BODY + .26 * (1 - clamp(t / .43)) ** 1.5, STONE = .43; // half-width of the square keep, in tower radii
const blossom = (g, e, r, R) => { const n = Math.round(46 * (r / .4) ** 1.2); g.set(M.FLOWER, .2, .6, 0); g.with({ p: e }, q => q.ball(r * .72, { s: [1.25, .5, 1.25], noise: .5, freq: 3, seed: R() * 9, seg: 9 })); for (let i = 0; i < n; i++) { const y = 1 - 1.7 * (i + .5) / n, a = i * 2.39996 + R(), k = Math.sqrt(1 - y * y), q = r * R.range(.75, 1.15), l = R.range(.11, .19); g.set(M.FLOWER, R(), clamp(.3 - y * .3), 0); g.with({ p: [e[0] + Math.sin(a) * k * q * 1.3, e[1] + y * q * .62, e[2] + Math.cos(a) * k * q * 1.3], r: [R.range(-.4, .9), a, R() * 6] }, z => z.leaf(l * 1.15, l, { bend: .5, cup: .15, nv: 3, nu: 2, id: 3, shape: v => Math.sin(PI * clamp(v * .84 + .08)) ** .5 })); } };

const onDeck = (plan, x, z) => [...plan.B.values()].some(b => { const rx = x - b.p0[0], rz = z - b.p0[2], u = rx * b.dx + rz * b.dz; return u > -1.4 && u < b.L + .75 && Math.abs(rx * b.dz - rz * b.dx) < b.w * .5 + .3; });
// ---- the painted backdrop: navy bokashi, a red sun behind brushed clouds, a snow cone and misted blue ridges. World units over the horizon.
const SUN = [10.8, 6.5], FUJI = [2.0, 6.0, 8.6];
const STREAKS = [[3.2, 7.3, 4.6, .42], [9.2, 5.5, 3.0, .34], [13.6, 4.7, 3.6, .30], [21.8, 8.2, 5.0, .75], [19.2, 7.0, 4.2, .50], [24.5, 6.3, 3.4, .42], [33, 7.4, 5.5, .6], [38.5, 6.2, 4.0, .45], [45.5, 8.1, 4.4, .5], [-9, 7.6, 5.2, .62], [-14.5, 6.4, 3.8, .42], [-22, 8.0, 5.6, .7], [-26.5, 6.7, 4.4, .46], [-33.5, 7.7, 4.6, .55], [-40, 6.3, 3.8, .4]];
const SKY = `
${glarr('vec4', 'ST', STREAKS.map(glv))}
/// flecks where the block did not print
float missed(vec2 q){return smoothstep(.66,.76,grain(q*9.))*smoothstep(.42,.66,pnz(q,.5,.5));}
float ridge(float x,int i){float b=.09*abs(sin(x*7.8539816))*pnz(vec2(x,4.),2.,1.)+.10*pnz2(vec2(x,2.),4.,1.),gap=1.-.75*exp(-pow(wrap96(x-2.)/3.4,2.));if(i==0)return .9+2.6*smoothstep(.30,.80,pnz(vec2(x,2.6),.17,1.))*gap+.5*(pnz(vec2(x,9.),.5,1.)-.5)+b*.4;if(i==1)return .5+2.7*smoothstep(.36,.80,pnz(vec2(x,12.2),.17,1.))*gap+.35*(pnz(vec2(x,3.),.5,1.)-.5)+4.6*exp(-pow(wrap96(x-25.5)/5.2,2.))+b;return .3+1.7*smoothstep(.36,.80,pnz(vec2(x,8.4),.17,1.))+1.3*exp(-pow(wrap96(x+1.5)/3.2,2.))+.35*(pnz(vec2(x,1.),.67,1.)-.5)+b*1.3;}
/// hand-drawn waterline of the far shore, just under the horizon
float farShore(float x){return -.06-.42*smoothstep(.40,.72,pnz(vec2(x,.3),.34,1.))-.10*pnz(vec2(x,2.),2.,1.);}
vec3 bankCol(vec2 q){float e=q.y-farShore(q.x);vec3 c=mix(${C('#cfc4a6')},${C('#eadfc2')},smoothstep(.4,.6,mottle(q*vec2(1.,3.))));return mix(c,${C('#22374d')},smoothstep(.045,.015,e)*.85);}
vec3 scene(vec2 q){
 float tp=clamp((1.-uView.y)*uView.z,5.,16.),t=q.y/tp,m=mottle(q),g=grain(q*3.),ms=missed(q);vec3 pap=${C('#f3e6cd')};
 vec3 c=mix(pap,${C('#a9bcc2')},smoothstep(.36,.62,t+(m-.5)*.12));c=mix(c,${C('#5f83a0')},smoothstep(.56,.82,t+(m-.5)*.10));c=mix(c,${C('#22405f')},smoothstep(.76,1.04,t+(m-.5)*.12));
 vec2 d=vec2(wrap96(q.x-${SUN[0].toFixed(2)}),q.y-${SUN[1].toFixed(2)});float r=length(d);c=mix(c,mix(${C('#f1a98c')},${C('#e2604c')},smoothstep(-1.9,1.2,d.y+(m-.5)*1.2)),smoothstep(2.13,2.10,r));
 for(int i=0;i<${STREAKS.length};i++){vec4 k=ST[i];vec2 p=vec2(wrap96(q.x-k.x-.8*sin(uTime*.03+k.y*3.)),q.y-k.y);if(abs(p.x)>k.z*1.6||abs(p.y)>k.w*3.)continue;float fi=float(i),e=max(streak(p,k.z,k.w,fi),max(streak(p+vec2(k.z*.35,k.w*1.05),k.z*.8,k.w*.45,fi+30.),streak(p+vec2(-k.z*.4,-k.w*1.0),k.z*.7,k.w*.40,fi+60.)));c=mix(c,mix(pap,${C('#fbf3e0')},.5),smoothstep(.0,.03,e));}
 c=mix(c,pap*1.02,ms*.45);
 // the cone
 {vec2 p=vec2(wrap96(q.x-${FUJI[0].toFixed(2)}),q.y);float H=${FUJI[1].toFixed(2)},W=${FUJI[2].toFixed(2)},ax=abs(p.x);if(ax<W&&p.y<H+.1){float top=min(H*pow(1.-ax/W,1.85)*1.16,H+.06*sin(p.x*9.)+.05*(nz(vec2(p.x*5.,1.))-.5)),dy=top-p.y;if(dy>0.){float a=p.x/(H+1.1-p.y),fan=nz(vec2(a*7.,3.+p.y*.12))*.6+nz2(vec2(a*19.,p.y*.3))*.4;vec3 b=mix(${C('#54758f')},${C('#7797aa')},smoothstep(.35,.65,fan+.25*sign(p.x)*smoothstep(0.,.6,ax)));b=mix(b,${C('#2c4761')},smoothstep(.60,.66,fan)*.7*smoothstep(.0,1.6,p.y));
   float sn=H-p.y-(.55+3.4*smoothstep(.38,.70,fan)*smoothstep(1.6,.0,abs(a)));b=mix(b,${C('#f8efde')},smoothstep(.10,.0,sn));b=mix(b,mix(${C('#dfe0d4')},pap,.4),smoothstep(2.2,.5,p.y)*.75);b=mix(b,${C('#1f3650')},smoothstep(.055,.02,dy));c=b;}}}
 // blue ridges, each standing in its own mist
 for(int i=0;i<3;i++){float y=ridge(q.x,i),dy=y-q.y;if(dy<0.)continue;float fi=float(i);vec3 h=i==0?${C('#8ea7b2')}:i==1?${C('#64859b')}:${C('#3b5871')};float dab=pnz2(q+vec2(0.,fi*3.),4.,6.5)*.55+pnz(q+vec2(0.,fi*5.),1.,1.6)*.45;h=mix(h,h*.62,smoothstep(.52,.58,dab)*(i==0?.35:.85));h=mix(h,${C('#b9c6c6')},smoothstep(.42,.36,dab)*(i==2?.55:.3));
  c=mix(h,mix(pap,${C('#c9d3d0')},.55),smoothstep(.3,i==1?4.6:i==0?2.8:2.1,dy)*.9);c=mix(c,${C('#182c43')},smoothstep(.05,.02,dy)*(i==0?.45:.8));c=mix(c,pap,ms*.35);}
 // pines on the far shore, a strip of sand
 vec3 w1=crowns(q-vec2(0.,-.55*smoothstep(.55,.42,pnz(vec2(q.x,0.),.34,1.))),.4,.55,6.);if(w1.x>0.)c=mix(${C('#1d3247')},${C('#5a7683')},smoothstep(.1,.9,w1.y+.7*(nz2(q*9.)-.5)));
 c=mix(c,bankCol(q),smoothstep(.02,-.02,q.y-.05-.10*(pnz(vec2(q.x,3.),2.,1.)-.4)));
 return c*(.965+.07*g);}
vec3 sky(vec3 rd,vec2 uv){if(uv.x<-.5){float y=max(rd.y,0.);return mix(${C('#efe6d7')},${C('#9fb0bb')},sqrt(y));}return scene(skyQ(uv));}
`;

export default defineStyle({
  id: 'ukiyoe', n: 17, name: 'Ukiyo-e woodblock', blurb: 'A tiled keep cut in indigo, ink and one block of red.', accent: '#e0503f', chrome: { bg: '#f0e8d9', ink: '#1d2a3b', hi: '#c23f35' },
  sun: { az: 36, el: 50, color: '#fff4e0', int: 2, soft: .0009 }, amb: { sky: '#d8d4c8', gnd: '#8d8a86', k: .8 }, exposure: 1, tone: 'none', horizon: 34,
  post: { ao: { r: .75, k: .9, tint: '#26313f' }, mirror: false },
  land: { rough: .08, wob: .5, dome: .06, tm: 1.75 },
  metrics: { slit: { shape: 'rect', w: .5, h: .52 }, win: { shape: 'round', w: .95, h: 1.55 }, gate: { shape: 'round', w: 1.5, h: 2.5 }, gateH: 4.55, gateW: 2.6, roofH: 1.5 },
  kit: {
    prof: (t, a = 0) => half(t) * sq(a), merlonMat: M.B, stringcourse: false, wallMerlonH: .36, merlonGap: .74, winSplay: 0,
    towerBody(g, c) {
      const { R, H } = c, S0 = R * 2.2, C0 = S0 * 4, k = c.k, z = c.m.slit; const at = c.ops.map(o => { const [f, x, kk] = faceOf(o.s * TAU); return { f, x, o, u: (kk + x * .5) * S0 }; });
      g.set(M.WALL, H * STONE / 10); const cr = []; for (let i = 1; i < 6; i++) cr.push([(i + .5) * S0 - .12, (i + .5) * S0 + .12, .06]);
      carve(g, { u0: S0 * 1.5, u1: S0 * 5.5, v0: -.5, v1: H + .1, w0: R - .45, w1: R, wrap: true, step: .55, vstep: .4, fine: .075, round: .03, spansU: cr, spansV: [[H * STONE - .25, H * STONE + .12, .06]], openings: at.map(q => ({ u: S0 * 1.5 + (((q.u - S0 * 1.5) % C0) + C0) % C0, v: q.o.v, w: z.w, h: z.h, shape: z.shape, splay: 0, round: .02 })),
        map: (u, v, w) => { const q = u / S0, f = Math.round(q), x = (q - f) * 2, h = R * half(clamp(v / H)) + (w - R), a = f * Q, s = Math.sin(a), e = Math.cos(a); return [s * h + e * x * h, v, e * h - s * x * h]; }, loc: (u, v, w) => [u, v, w] });
      const y0 = H * STONE, y1 = y0 + 1.32, U = R * BODY, d = U + .02;
      for (let f = 0; f < 4; f++) g.with({ r: [0, f * Q, 0] }, q => {
        const mine = at.filter(p => p.f === f).map(p => ({ x: p.x * U, y: p.o.v })), hit = (a, b, e, h) => mine.some(p => p.x + z.w / 2 + .05 > a && p.x - z.w / 2 - .05 < b && p.y + z.h + .05 > e && p.y - .05 < h);
        q.set(M.WOOD, .45); for (const y of [y0 + .02, y1]) if (!hit(-U, U, y - .06, y + .06)) beam(q, [-U - .03, y], [U + .03, y], .15, .1, d); q.set(M.WOOD, .3); for (const s of [1, -1]) beam(q, [s * (U - .035), y0], [s * (U - .035), H], .14, .12, d);
        const n = 3, w = U * 2 / n; for (let i = 0; i < n; i++) { const a = -U + i * w, b = a + w; if (i) if (!hit(a - .06, a + .06, y0, y1)) { q.set(M.WOOD, .4); beam(q, [a, y0], [a, y1], .12, .1, d - .005); } if (hit(a, b, y0, y1)) continue; if ((f & 1) && i === 1) { shutter(q, (a + b) / 2, (y0 + y1) / 2, w - .1, y1 - y0 - .16, d - .02, { frame: 0, gap: .16 }); continue; } q.set(M.WOOD, .6); beam(q, [a + .04, y0 + .08], [b - .04, y1 - .08], .1, .07, d - .015); beam(q, [a + .04, y1 - .08], [b - .04, y0 + .08], .1, .06, d - .02); }
        q.set(M.E, .1); for (const x of [-.62, .62]) if (!hit(x * U - .15, x * U + .15, H - 1.25, H - .8)) for (const e of [-.1, .1]) q.with({ p: [x * U + e, H - 1.02, U + .004] }, v => v.box(.13, .3, .02, { r: .005 }));
        for (const p of mine) q.with({ p: [p.x, p.y, U] }, v => { const s = z; v.set(M.WOOD, .65); for (const e of [1, -1]) beam(v, [e * (s.w / 2 + .04), -.08], [e * (s.w / 2 + .04), s.h + .08], .09, .12, .02); beam(v, [-s.w / 2 - .1, s.h + .05], [s.w / 2 + .1, s.h + .05], .1, .14, .02); beam(v, [-s.w / 2 - .1, -.05], [s.w / 2 + .1, -.05], .1, .16, .02); v.set(M.WOOD, .2); for (const e of [-.16, 0, .16]) beam(v, [e, 0], [e, s.h], .045, .05, -.08); v.set(M.E, .05); v.with({ p: [0, s.h / 2, -.3] }, t => t.box(s.w + .1, s.h + .1, .03, { r: .005 })); });
      });
    },
    towerTop(g, c) {
      const { R, H, kk } = c, u = R * .9, y = H + .42; pentRoof(g, { ex: R * 1.5, ix: u - .02, y: H - .12, h: .82, lift: .34 });
      g.set(M.B, .5); g.with({ p: [0, H + 1.15, 0] }, q => q.box(u * 2, 1.9, u * 2, { r: .01, div: [2, 2, 2] }));
      for (let f = 0; f < 4; f++) g.with({ r: [0, f * Q, 0] }, q => { // veranda rail, posts and windows of the upper room
        const o = u + .13; q.set(M.WOOD, .3); beam(q, [-o - .06, y + .12], [o + .06, y + .12], .12, .13, o); q.set(M.WOOD, .5); beam(q, [-o - .06, y + .47], [o + .06, y + .47], .1, .12, o); q.set(M.WOOD, .15, .4); q.with({ p: [0, y + .29, o - .03] }, z => z.box(o * 2, .3, .05, { r: .01 })); q.set(M.WOOD, .6); for (let i = 0; i <= 6; i++) q.with({ p: [mix(-o, o, i / 6), y + .29, o] }, z => z.box(.05, .3, .07, { r: .01 }));
        q.set(M.WOOD, .3); for (const s of [1, -1]) beam(q, [s * (u - .03), y], [s * (u - .03), H + 2.05], .1, .1, u + .01); shutter(q, 0, y + .92, u * .95, .5, u + .01, { gap: .13 });
      });
      gableRoof(g, { ex: R * 1.33, ez: R * 1.33, y: H + 1.78, h: c.m.roofH * kk, gz: R * .82, tg: .54, lift: .34 });
    },
    // buildings: framed in timber like the keeps, under the same pantiles
    roofSink: .1, hallTrim: timbering, chimney: null, crocket: null, ridge: null,
    gable(g, c, o) { kirizuma(g, { L: o.L, D: o.D, y: o.y, rise: o.rise, ...(o.small ? { small: true, eave: .16, over: .14, tile: .14, lift: .05 } : { fish: c.kind === 'chapel' ? .95 : .7 }) }); },
    leanRoof(g, c) { hisashi(g, { L: c.W, D: c.D, y: c.H, rise: c.rise }); },
    spireRoof(g, c, y, r) { capRoof(g, y, r * 1.35, r * 1.5, { s: r * 1.3 }); },
    pinnacle(g, c, p, s) { const h = s * 1.25; g.with({ p }, q => { q.set(M.B, .5); q.with({ p: [0, h / 2, 0] }, b => b.box(s, h, s, { r: .015 })); for (let i = 0; i < 4; i++) q.with({ r: [0, i * Q, 0] }, b => { b.set(M.WOOD, .35); for (const e of [1, -1]) beam(b, [e * (s / 2 - .03), 0], [e * (s / 2 - .03), h], .08, .07, s / 2); beam(b, [-s / 2, h * .5], [s / 2, h * .5], .06, .06, s / 2); }); capRoof(q, h - .06, s * 1.05, s * 1.0, { tile: .13, s: s * 1.2 }); }); },
    fleche(g, c) { DEFAULT.fleche(g, { ...c, k: Object.assign(Object.create(c.k), { wallMat: M.B }) }); },
    flyer(g, c, o) { DEFAULT.flyer(g, c, o.span ? o : { ...o, a: o.a - .6, b: Math.min(o.b, o.a - .7) }); }, // tucks under the deep eaves
    keepTop(g, c) {
      const { W, D, H } = c, a = W / 2, b = D / 2, e = .42, U = a * .82, V = b * .82; pentRoof(g, { ex: a + e, ez: b + e, ix: U - .02, iz: V - .02, y: H - .1, h: .8, lift: .3 }); g.set(M.B, .5); g.with({ p: [0, H + 1.1, 0] }, q => q.box(U * 2, 1.8, V * 2, { r: .01, div: [2, 2, 2] }));
      for (let f = 0; f < 4; f++) g.with({ r: [0, f * Q, 0] }, q => { const u = f & 1 ? V : U, z = f & 1 ? U : V, y = H + .5; q.set(M.WOOD, .3); beam(q, [-u - .15, y + .1], [u + .15, y + .1], .12, .13, z + .12); q.set(M.WOOD, .5); beam(q, [-u - .15, y + .44], [u + .15, y + .44], .09, .11, z + .12); q.set(M.WOOD, .15, .4); q.with({ p: [0, y + .27, z + .09] }, w => w.box(u * 2 + .24, .3, .05, { r: .01 })); q.set(M.WOOD, .3); for (const s of [1, -1]) beam(q, [s * (u - .04), y], [s * (u - .04), H + 1.95], .11, .1, z + .01); for (const x of u > 1.4 ? [-.5, .5] : [0]) shutter(q, x * u, y + .9, Math.min(1.1, u * .8), .5, z + .01, { gap: .13 }); });
      gableRoof(g, { ex: U + .62, ez: V + .62, y: H + 1.74, h: 1.5, gz: V - .05, tg: .54, lift: .32, fish: .9 });
    },
    merlon(g, w, h, d, c, i) { g.set(M.B, .3 + .4 * K.hash(i, 4)); g.with({ p: [0, h / 2 - .02, 0] }, q => q.box(w * 1.05, h, d * 1.05, { r: .015, seed: i })); },
    battlement(g, c, a, b, s) { DEFAULT.battlement(g, c, a, b, s); g.set(M.WOOD, .35); K.slab(g, b - a, .15, .1, [(a + b) / 2, c.h - .78, s * (c.t / 2 + .02)], { r: .01 }); g.set(M.E, .1); const n = Math.round((b - a) / .8); for (let i = 0; i < n; i++) g.with({ p: [mix(a, b, (i + .5) / n), c.h - .5, s * (c.t / 2 + .002)] }, q => q.box(.09, .11, .02, { r: .004 })); },
    winTrim(g, c) { const z = c.m.win; g.set(M.TRIM, .8); K.mould(g, { ...z, tw: .2, td: .1, r: .015, step: .08 }); K.slab(g, z.w + .42, .13, .16, [0, -.06, .02], { r: .015 }); },
    winFill(g, c) { const z = c.m.win; g.set(M.E, .2); for (const s of [0, PI]) g.with({ r: [0, s, 0] }, q => lightPane(q, { ...z, w: z.w + .06, h: z.h + .04, z: c.m.wallT * .5 - .62, flag: 0 })); },
    gateFill(g, c) { const z = c.m.gate; g.set(M.E, .15); for (const s of [0, PI]) g.with({ r: [0, s, 0] }, q => lightPane(q, { ...z, w: z.w + .1, h: z.h + .06, z: c.m.gateT * .5 - .95, flag: 0 })); },
    gatehouse(g, c, o) {
      const { m, h } = c, w = m.gateW, T = m.gateT, H = m.gateH, z = m.gate; g.set(M.WALL, .1);
      carve(g, { u0: o.u - w / 2, u1: o.u + w / 2, v0: -.5, v1: H, w0: -T / 2, w1: T / 2, step: .6, vstep: .5, fine: .08, round: .03, openings: [{ u: o.u, v: -.6, w: z.w, h: z.h + .6, shape: z.shape, round: .03 }], map: (u, v, q) => [u, v, q], loc: (u, v, q) => [u, v, q] });
      const y = z.h + .42; for (const s of [1, -1]) g.with({ p: [o.u, 0, s * T / 2], r: [0, s < 0 ? PI : 0, 0] }, q => {
        q.set(M.WOOD, .4); for (const x of [-1, 1]) { K.slab(q, .5, y - .55, .16, [x * (w / 2 - .25), .55 + (y - .55) / 2, .03], { r: .02, div: [1, 4, 0] }); q.set(M.WOOD, .55); K.slab(q, .2, y - .5, .26, [x * (z.w / 2 + .17), .5 + (y - .5) / 2, .05], { r: .02, div: [0, 4, 0] }); q.set(M.A, .8); K.slab(q, .56, .6, .26, [x * (w / 2 - .27), .28, .03], { r: .02 }); q.set(M.WOOD, .4); }
        q.set(M.WOOD, .5); K.arch(q, { ...z, tw: .2, td: .14, n: 7, r: .01, seed: 3, gap: .002 }); K.slab(q, w + .1, .2, .3, [0, y, .08], { r: .02 }); q.set(M.WOOD, .3); K.slab(q, w + .14, .26, .16, [0, y + .24, .16], { r: .015 }); q.set(M.WOOD, .6); K.slab(q, w + .2, .08, .22, [0, y + .4, .16], { r: .015 }); for (let i = 0; i <= 8; i++) K.slab(q, .06, .26, .04, [mix(-w / 2, w / 2, i / 8), y + .24, .25], { r: .01 });
        shutter(q, 0, y + .74, w * .4, .5, .02, { gap: .13 }); q.set(M.WOOD, .3); for (const x of [-1, 1]) beam(q, [x * (w / 2 - .05), y + .4], [x * (w / 2 - .05), H + .1], .13, .1, .02);
      });
      for (const s of [1, -1]) g.with({ p: [o.u + s * w / 2, 0, 0], r: [0, s * Q, 0] }, q => { q.set(M.WOOD, .25); for (let i = 0; i < 7; i++) K.slab(q, T / 7 - .015, y - .6, .06, [mix(-T / 2, T / 2, (i + .5) / 7), .6 + (y - .6) / 2, .02], { r: .01, div: [0, 2, 0] }); q.set(M.WOOD, .5); K.slab(q, T + .1, .2, .14, [0, y, .03], { r: .02 }); beam(q, [-T / 2, y + .4], [T / 2, y + .4], .1, .1, .02); });
      g.with({ p: [o.u, 0, 0], r: [0, Q, 0] }, q => gableRoof(q, { ex: T / 2 + .5, ez: w / 2 + .32, y: H + .02, h: 1.15, gz: w / 2 - .3, tg: .55, lift: .3, fish: .55 }));
    },
    // stone arches carry a lacquered deck
    spanMat: M.A, pierMat: M.A, voussoirs: false, deckT: .1,
    bridgeDeco(g, c) { const { w } = c; c.eachArch((zc, r, sy, hh) => { for (const s of [1, -1]) g.with({ p: [s * w * .43, sy, zc], r: [0, s * Q, 0] }, q => { g.set(M.A, .8); K.arch(q, { shape: 'round', w: 1, h: .5, tw: .2, td: .07, n: 13, r: .015, seed: s + 5, ell: [r * 2, hh * 2], tint: (i, R) => .55 + .4 * R() }); }); }); },
deck(g, c) { const { L, w } = c; g.set(M.PATH, .5); g.with({ p: [0, 0, L / 2 - .15] }, q => q.box(w * .94, .1, L + 1.1, { r: .012, div: [0, 0, 10] })); g.set(M.C, .2); for (const s of [1, -1]) g.with({ p: [s * w * .46, -.06, L / 2 - .1] }, q => q.box(.14, .2, L + .5, { r: .02, div: [0, 0, 6] })); },
    rails(g, c) {
      const { L, w } = c, z0 = -.05, z1 = L - .05, P = [z0, ...c.piers, z1].sort((a, b) => a - b);
      for (const s of [1, -1]) { const x = s * w * .46; g.set(M.C, .5); for (const [y, h, d] of [[.17, .07, .1], [.4, .07, .09], [.62, .09, .13]]) g.with({ p: [x, y, (z0 + z1) / 2] }, q => q.box(d, h, z1 - z0, { r: .018, div: [0, 0, 8] })); const n = Math.round((z1 - z0) / .62); for (let i = 1; i < n; i++) g.with({ p: [x, .32, mix(z0, z1, i / n)] }, q => q.box(.07, .58, .07, { r: .01 }));
        P.forEach((z, i) => { const e = i === 0 || i === P.length - 1, h = e ? .82 : .72, r = e ? .115 : .085; g.set(M.C, .4); g.with({ p: [x, 0, z] }, q => { q.lathe([[r, -.1], [r, h]], { seg: 10, vy: true }); q.set(M.D, .1); q.lathe([[r + .012, h - .1], [r + .02, h - .02], [r * .8, h + .03], [r * 1.05, h + .1], [r * .8, h + .18], [.01, h + .25]], { seg: 10 }); }); }); }
    },
    landing(g, c) { const { L, w } = c; for (const z of [L + .28]) { g.set(M.F, .8); K.slab(g, w * 1.05, .14, .42, [0, -.01, z], { r: .02 }); } },
    // the shore between towers is a dressed quay, everything else is raw rock
    turfOpt: { droop: .1, out: .05, drip: .5 }, boulderOpt: { density: .16, s: [.5, .95], out: .35, planes: 10, bevel: .06, round: .35 }, cliffOpt: { w: [.68, 1.65], flare: .24, bevel: .03, round: .12, out: .2, jz: .7, drop: .35, split: .35, jit: .02 },
    cliff(g, c, loop, y1) {
      const { land, plan, k } = c, n = loop.length, st = loop.len / n, T = new Map(plan.s.towers.map(t => [t.id, t])), dressed = loop.map(p => !land.isIslet(p.x, p.z) && plan.s.walls.some(w => { const a = T.get(w.a), b = T.get(w.b), ex = b.x - a.x, ez = b.z - a.z, l = Math.hypot(ex, ez), u = ((p.x - a.x) * ex + (p.z - a.z) * ez) / l, v = Math.abs((p.x - a.x) * ez - (p.z - a.z) * ex) / l; return u > 2.6 && u < l - 2.4 && v < 4; })); let s0 = dressed.findIndex((v, i) => v !== dressed[(i + n - 1) % n]); if (s0 < 0) s0 = 0;
      for (let i = 0; i < n;) { const f = dressed[(s0 + i) % n], run = []; while (i < n && dressed[(s0 + i) % n] === f) run.push(loop[(s0 + i++) % n]); run.len = run.length * st;
        if (!f) { g.set(M.ROCK, .5); K.columns(g, run, { y1, ...k.cliffOpt }); g.set(M.ROCK, .5); K.boulders(g, run, { y: land.water + .02, ...k.boulderOpt }); continue; }
        const b = g.count, V = [[.06, .1], [.16, -.12], [.5, y1]]; g.set(M.A, .7); V.forEach(([o, y], j) => run.forEach((p, q) => { const l = Math.hypot(1, .14); g.v([p.x + p.nx * o, y, p.z + p.nz * o], [p.nx / l, .14 / l, p.nz / l], [q * st, y, 0], 0); })); for (let j = 0; j < 2; j++) for (let q = 0; q < run.length - 1; q++) { const a = b + j * run.length + q; g.quad(a, a + 1, a + 1 + run.length, a + run.length); g.quad(a, a + run.length, a + 1 + run.length, a + 1); }
        for (let q = 0; q < run.length - 1; q += 2) { const p = run[Math.min(q + 1, run.length - 1)]; if (onDeck(plan, p.x, p.z)) continue; g.set(M.F, .35 + .5 * K.hash(q, 3)); g.with(K.shoreFrame(p, -.06, .06), z => z.box(st * 2 - .02, .22, .46, { r: .025, jit: .012, seed: q })); }
      }
    },
    dress(g, c) {
      const { land, plan } = c, tw = plan.s.towers, near = (x, z) => Math.min(...tw.map(t => Math.max(Math.abs(x - t.x), Math.abs(z - t.z)) - plan.tr(t) * 1.4)); const [x0, z0, x1, z1] = land.bounds(0);
      // flagstones, laid square to the walls, with grass left along the edges
      const a = .62, b = .46; for (let j = Math.floor(z0 / b); j <= z1 / b; j++) for (let i = Math.floor(x0 / a); i <= x1 / a; i++) { const x = (i + .5 + (j & 1) * .5) * a, z = (j + .5) * b, d = land.d(x, z), e = K.hash(i + 90, j + 90); if (d > -.42 || onDeck(plan, x, z)) continue; const il = land.isIslet(x, z), f = land.foot(x, z); if (il ? K.noise2(x * .8 + 3, z * .8) > .68 : f < -.1 || f > 3 || near(x, z) < .35 || K.noise2(x * .55 + 9, z * .55) > .7) continue; g.set(M.F, e); g.with({ p: [x, land.top(x, z) + .015, z] }, q => q.box(a - .025, .09, b - .025, { r: .018, jit: .012, seed: i * 3 + j })); }
      c.k.rimTufts(g, c, { s: .7, skip: .6 });
      K.scatter(land, .6, 1, (x, z, d, f, r) => { if (d > -.15 || f < .05 || c.onPath(x, z)) return; if (r() < .5) K.tuft(g, [x, land.top(x, z), z], r.range(.12, .24), 7, r); });
      K.scatter(land, 1.15, 4, (x, z, d, f, r, isl) => { if (isl || d > -.4 || f < .3 || c.onPath(x, z, .3) || near(x, z) > 1.1) return; const s = r.range(.26, .42); if (r() < .5) K.bush(g, [x, land.top(x, z) + s * .45, z], s, { R: r, leaf: .13 }); });
      const petals = (x, z, n, r, s) => { for (let i = 0; i < n; i++) { const q = r() ** .7 * s, w = r() * TAU, X = x + Math.sin(w) * q, Z = z + Math.cos(w) * q; if (land.d(X, Z) > -.2 || land.foot(X, Z) < .05) continue; g.set(M.FLOWER, r(), 0, 0); g.with({ p: [X, land.top(X, Z) + .075, Z], r: [0, r() * 6, 0] }, v => v.box(r.range(.07, .14), .015, r.range(.05, .1), { r: .005, loc: [0, 0, 3] })); } };
      const plant = (x, z, h, r) => { cherry(g, [x, land.top(x, z), z], h, r, blossom); petals(x, z, 26, r, 1.9); };
      for (const s of land.islets) { const r = rng(12), px = s.dz, pz = -s.dx; for (let q = s.b * .72, ok = 0; q > .3 && !ok; q -= .15) { const x = s.x + px * q - s.dx * .15, z = s.z + pz * q - s.dz * .15; if (land.d(x, z) < -.45) { ok = 1; plant(x, z, 2.7, r); } } }
      tw.forEach((t, i) => { const r = rng(i + 20), q = plan.tr(t), put = (A, k0, fn) => { for (let j = 0; j < 16; j++) { const k = k0 - j * .1, x = t.x + Math.sin(A) * q * k, z = t.z + Math.cos(A) * q * k; if (land.d(x, z) < -.35 && near(x, z) > .15 && !c.onPath(x, z, .4)) return fn(x, z); } };
        if (i % 3 === 0) { // a low parapet round the outer corner of the keep's terrace
          const o = q * 1.4 + .62, st = .52, ok = (x, z) => land.d(x, z) < -.16 && land.foot(x, z) > .1 && !c.onPath(x, z, .35), lay = (x, z, a, j) => { if (!ok(x, z)) return; const y = land.top(x, z); for (let k = 0; k < 2; k++) { g.set(M.F, .15 + .5 * K.hash(j, k, i)); g.with({ p: [x, y + .1 + k * .2, z], r: [0, a, 0] }, v => v.box(st * (k ? 1.02 : 1.0) - .015, .2, .3, { r: .03, jit: .012, seed: j * 2 + k })); } g.set(M.F, .8 + .15 * K.hash(j, 5)); g.with({ p: [x, y + .44, z], r: [0, a, 0] }, v => v.box(st - .01, .1, .4, { r: .025, jit: .008, seed: j })); };
          const n = Math.ceil(o * 1.55 / st); for (let j = 0; j < n; j++) { lay(t.x - o, t.z + o - j * st, Q, j); if (j) lay(t.x - o + j * st, t.z + o, 0, j + 40); }
        }
        if (i % 3 === 1) put(.95, 3.2, (x, z) => plant(x, z, 2.4, r)); if (i % 3 === 0) for (const A of [-2.5, -2.2, -2.85]) put(A, 2.9, (x, z) => K.bush(g, [x, land.top(x, z) + .38, z], .5 - .08 * r(), { R: r, leaf: .22, s: [1.1, 1, 1.1], id: 4 })); petals(t.x + 2.4, t.z + 2, 16, r, 1.4); });
    },
  },
  glsl: {
    lib: LIB + ALIB + ASKY + SKY + `
/// block-cut hatching: tapered upright strokes, denser where k is high
float hatch(vec2 p,float k){float u=p.x*10.5+nz(p*vec2(.7,.5))*1.2;float id=floor(u),f=abs(fract(u)-.5);float a=hash11(id+3.),v=p.y*(.8+a)+a*9.;float on=nz(vec2(v*1.3,id*3.7));float w=.30*smoothstep(.86-k,1.10-k,on)*step(.03,k);return smoothstep(w+.09,w*.7,f)*step(.02,w);}
/// coursed stone with worn joints. x joint, y random, z chip
vec3 ashlar(vec2 p,vec2 sz){vec2 q=p+(vec2(nz(p*1.1),nz(p*1.1+7.))-.5)*.10;vec4 b=bricks(q,sz,.7);return vec3(smoothstep(.022,.008,b.x),b.y,b.x);}`,
    sky: '',
    surface: `
vec3 stone(vec2 q,vec2 sz,inout S s){vec3 b=ashlar(q,sz);float r=fract(b.y*7.3);vec3 c=mix(${C('#8a8782')},${C('#b9b2a7')},b.y);c=mix(c,${C('#a38d6d')},step(.90,r)*.75);c=mix(c,${C('#6f747a')},step(r,.16)*.7);c*=.93+.14*grain(q*5.);c=mix(c,${C('#28333f')},b.x*.85);s.h=b.z*.05;return c;}
vec3 lime(vec2 q,float y,inout S s){vec3 c=mix(${C('#e9ddcb')},${C('#f6ecdc')},smoothstep(.3,.6,nz(q*1.4)));float ch=smoothstep(.735,.75,nz2(q*vec2(2.6,2.)+4.));c=mix(c,${C('#c9b99d')},ch*.7);return c;}
void surface(P p,inout S s){vec3 w=p.w;float n=nz3(w*1.4,p.gn);
 if(p.m==M_WALL){float y0=abs(p.tint-.5)<.004?1.:p.tint*10.;bool cut=p.aux>.12;if(p.l.y<y0)s.alb=stone(p.l.xy,vec2(.5,.27),s);else s.alb=lime(p.l.xy,p.l.y,s);if(cut)s.alb=p.gn.y>.6?${C('#d9ccb8')}:mix(s.alb,${C('#aeb0ae')},.6);if(p.gn.y>.7&&!cut)s.alb=${C('#a9a69f')};}
 else if(p.m==M_A){vec2 q=abs(p.gn.x)>.7?vec2(w.z,p.l.z==0.?p.l.y:w.y):vec2(p.l.x,p.l.y);if(p.l.z==0.&&abs(p.l.y)>0.)q=p.l.xy;else q=vec2(abs(p.gn.x)>.6?w.z:w.x,w.y);s.alb=p.tint>.54&&p.tint<.56?s.alb:stone(q,vec2(.62,.36),s);if(p.tint<.51)s.alb*=.72;}
 else if(p.m==M_B){if(p.l.z==3.){s.alb=mix(${C('#efe4d2')},${C('#3a2c22')},smoothstep(.12,.06,abs(fract(p.l.x*4.2)-.5)-.18));s.ink=.35;}else{s.alb=lime(w.xy+w.zz,w.y,s);if(p.gn.y>.6)s.alb=mix(${C('#8d9196')},${C('#b3b1ab')},n);}}
 else if(p.m==M_TRIM)s.alb=mix(${C('#e6dac7')},${C('#f4eada')},n);
 else if(p.m==M_WOOD){vec3 q=w*vec3(9.,1.2,9.);float g=nz(vec2(q.x+q.z,q.y))*.6+nz2(vec2(w.y*11.,(w.x+w.z)*1.3))*.4;s.alb=mix(${C('#3f3029')},${C('#80644f')},sat(p.tint*.9+(g-.5)*.8));s.alb=mix(s.alb,${C('#d8b06a')},step(.9,p.tint)*.75);s.alb*=1.-.6*p.aux;s.ink=.7;}
 else if(p.m==M_ROOF){float f=fract(p.l.x),r=fract(p.l.y*7.+hash11(floor(p.l.x))*.35);vec3 a=mix(${C('#2a3b4c')},${C('#4a5e70')},smoothstep(.35,.65,nz(p.l.xy*vec2(.35,1.6))));float hi=smoothstep(.16,.05,abs(f-.22));a=mix(a,${C('#8597a2')},hi*.55*step(.28,nz(p.l.xy*vec2(.8,3.))));a=mix(a,${C('#121c29')},smoothstep(.10,.0,abs(f-.78)-.14)*.85);a=mix(a,${C('#121c29')},smoothstep(.10,.03,abs(r-.5))*step(f,.55)*.6);s.alb=a;s.ink=.22;}
 else if(p.m==M_METAL)s.alb=mix(${C('#a5752f')},${C('#d9a850')},n),s.ink=.35;
 else if(p.m==M_C)s.alb=mix(${C('#b83a30')},${C('#d4493c')},n),s.ink=.6;
 else if(p.m==M_PATH){float g=nz(vec2(w.x*1.2,w.z*14.));float pk=w.z*3.3;float id=floor(abs(dFdx(p.l.z))+abs(dFdy(p.l.z))>0.?p.l.z*3.3:pk),fr=fract(p.l.z*3.3);s.alb=mix(${C('#c84a3e')},${C('#e0665a')},sat(hash11(id+9.)*.5+g*.6));s.alb=mix(s.alb,${C('#4a1a1c')},smoothstep(.075,.03,abs(fr-.5)));s.ink=.8;}
 else if(p.m==M_D)s.alb=mix(${C('#22344a')},${C('#6b8294')},sat(p.tint*2.)*smoothstep(.1,.8,p.gn.y));if(p.m==M_D)s.ink=.45;
 else if(p.m==M_E)s.alb=mix(${C('#1d2836')},${C('#47505a')},smoothstep(.2,1.6,p.l.y)*p.tint*3.);
 else if(p.m==M_F){s.alb=mix(${C('#c4bbae')},${C('#ece1d2')},p.tint);s.alb*=.95+.1*grain(w.xz*6.);if(p.gn.y<.5)s.alb*=.8;}
 else if(p.m==M_ROCK){float f=fb(tri2(w,p.gn)*.9);s.alb=mix(${C('#6f7075')},${C('#aba195')},smoothstep(.3,.65,f*.5+p.tint*.5));s.alb=mix(s.alb,${C('#a8906c')},smoothstep(.62,.7,nz3(w*.7+3.,p.gn))*.45);s.alb=mix(s.alb,${C('#1f2a38')},smoothstep(.45,.0,w.y-uWater)*.55);vec2 cq=tri2(w,p.gn)*vec2(1.1,.55);float ck=voro(cq+nz2(cq*3.)*.35+p.tint*9.).y;s.alb=mix(s.alb,${C('#1f2a38')},smoothstep(.035,.012,ck)*.8*step(.35,nz(cq*1.7+2.)));s.h=f*.08;}
 else if(p.m==M_GROUND){float f=fb(w.xz*1.3);s.alb=mix(${C('#7f7845')},${C('#aa9a63')},smoothstep(.3,.65,f));s.alb=mix(s.alb,${C('#5f6440')},smoothstep(.56,.62,nz2(w.xz*1.3))*.7);}
 else if(p.m==M_LEAF){if(p.l.z<1.5&&p.l.z>.5)s.alb=mix(${C('#5c6238')},${C('#a0955a')},p.tint);else if(p.l.z>3.5||p.aux>.75)s.alb=mix(${C('#16222f')},${C('#33454c')},p.tint);else s.alb=mix(${C('#3a4a44')},${C('#8a9168')},p.tint*smoothstep(-.2,.7,p.gn.y));s.ink=p.l.z<1.5?.1:.25;}
 else if(p.m==M_FLOWER){float k=sat(p.tint*.6+.5*smoothstep(-.3,.8,p.gn.y));s.alb=mix(${C('#df918d')},${C('#f3bab6')},smoothstep(.35,.6,k));s.ink=.05;}
 else if(p.m==M_TRUNK)s.alb=mix(${C('#1c222b')},${C('#54483f')},smoothstep(.4,.7,n));
 else if(p.m==M_WATER){s.alb=vec3(1);s.ink=smoothstep(.6,1.,toHz());}
}`,
    shade: ASHADE + `
/// one-armed spiral that opens outward, drawn with a loaded brush
float eddy(vec2 d,float R,float sd){float r=length(d),a=atan(d.y,d.x);float k=r/(R*.30)-a/TAU-uTime*.06+sd;float f=abs(fract(k)-.5);float w=mix(.13,.24,smoothstep(R,.1*R,r))*smoothstep(.25,.5,nz(vec2(a*1.3,r*3.+sd*5.))+.12);return smoothstep(w+.09,w,f)*smoothstep(R,R*.93,r);}
/// point on the back of a breaking wave, t<0 behind the tip
vec2 crestAt(float t){float y=.86*exp(-pow(-t/1.15,1.5)),u=.86-y;return vec2(t-.50*u+.25*u*u+.1,y-.16);}
/// a breaking wave cut in the block: long lines run up its back, the hollow front opens in a fan from the tip, foam claws hang over it. p: x along the wave, y up. rgba
vec4 breaker(vec2 p,float sd){if(p.x<-2.5||p.x>2.3||p.y>1.05||p.y<-.2)return vec4(0);vec2 t=p-vec2(.1,-.16);float u=max(.86-t.y,0.),xs=t.x+.50*u-.25*u*u,n=nz(p*3.+sd*9.),n2=nz(vec2(p.x*1.3+sd*5.,p.y*4.));vec4 R=vec4(0);
 if(t.y>0.&&t.y<.86){float v,e,lw;vec3 b;bool fr=xs>0.;
  if(fr){float L=max(log(.86/t.y),1e-3),q=xs/L;v=q*8.2+.25*(n-.5);e=(.86-q)*min(L,1.1);lw=smoothstep(.05,.55,u)*smoothstep(2.2,1.1,p.x);b=mix(${C('#16283d')},${C('#33536e')},smoothstep(.35,.85,q+.4*(n-.5)));}
  else{float yc=.86*exp(-pow(-xs/1.15,1.5)),k=t.y/yc;v=k*5.2+.3*(n-.5)+.25*sin(p.x*3.+sd*4.)*(1.-k);e=yc-t.y;lw=smoothstep(.05,.4,yc)*smoothstep(-2.4,-1.5,p.x);b=mix(${C('#6d8ea5')},${C('#2b4760')},smoothstep(.45,.85,k+.4*(n-.5)));}
  if(e>0.){float f=abs(fract(v)-.5),wd=mix(.07,.20,lw)*smoothstep(.25,.45,nz(vec2(p.x*1.5+p.y+sd*5.,floor(v)*3.7+(fr?9.:0.)))+.08);b=mix(b,${C('#f3ead9')},smoothstep(wd+.07,wd-.04,f)*step(.05,wd));b=mix(b,${C('#14253a')},smoothstep(.045,.02,e));R=vec4(b,smoothstep(.0,.05,t.y-.16*smoothstep(.3,.7,n2)-.05*step(wd,f))*smoothstep(0.,.02,e)*smoothstep(2.3,1.6,p.x)*smoothstep(-2.5,-1.7,p.x));}}
 // foam: rounded scallops along the back, claws in three fingers over the front
 float fo=-1.,cv=0.;for(int i=0;i<19;i++){float fi=float(i),h=hash11(fi+sd*77.);vec2 c;float rr;if(i<9){float g=fi/8.;c=crestAt(mix(-1.05,-.02,g))+vec2(0.,.02*g);rr=.03+.08*g+.035*h;}else{float j=mod(fi-9.,3.),q=floor((fi-9.)/3.);c=vec2(.22+.15*q+.030*j+.05*h,.69-.05*q-.05*q*q-.092*j);rr=.100-.024*j-.010*q+.012*h;if(i==18){c=vec2(.10,.60);rr=.12;}}
  float e=rr-length(p-c);if(e>fo){fo=e;cv=smoothstep(.016,.006,abs(length(p-c-vec2(-.22,.22)*rr)-rr*.50))*step(.06,rr)*step(p.x-c.x,rr*.1);}}
 if(fo>-.018){vec3 f=mix(${C('#fbf4e4')},${C('#5f7f96')},cv*.8);f=mix(f,${C('#14253a')},smoothstep(.004,-.006,fo));R=vec4(f,max(R.a,smoothstep(-.018,-.010,fo)));}
 vec4 v2=voro(p*6.5+sd*30.);float sp=smoothstep(.27,.20,v2.x*(.8+.5*hash12(v2.zw)))*step(hash12(v2.zw+3.),.5)*step(length((p-vec2(.62,.62))*vec2(.75,1.)),.36);R=mix(R,vec4(${C('#fbf4e4')},1.),sp*step(fo,-.018));return R;}
vec3 shade(P p,inout S s){
 vec2 px=vec2((p.w.x+p.w.z)*.7071,p.w.y*.814-(p.w.z-p.w.x)*.4106)*39.5;float gr=grain(px*.35),spk=smoothstep(.70,.78,gr)*smoothstep(.45,.65,nz(px*.012));
 if(p.m==M_WATER){vec2 w=p.w.xz;vec2 sh=shore(w);vec2 q=camQ(w),qw=vec2(w.x+w.y,w.y-w.x)*.7071;
  vec3 pap=${C('#f6ecdc')}*(.955+.05*nz(w*.3)+.03*nz2(w*1.3));
  float fk=farK(),hz=toHz();vec2 sq=skyQ(gl_FragCoord.xy/uRes);
  if(sq.y>farShore(sq.x)+(1.-fk)*1.2)return bankCol(sq);
  float big=nz(vec2(q.x*.16+3.,q.y*.34)),str=nz2(vec2(q.x*.5,q.y*1.4));
  // swell: a sheared height the current lines follow, also what frays the edge of the print into tongues
  float ph=q.y+.5*sin(q.x*.75+nz(w*.16)*5.)+.6*nz(w*.33);float d=1.9+big*2.2+1.5*smoothstep(-5.,5.,w.y*.95+w.x*.3)-sh.y+fk*30.,edge=smoothstep(1.9,.0,d);float tg=abs(fract(ph/.78+.3*nz(w*.5))-.5)*2.;float m=smoothstep(-.015,.02,d-edge*(tg*1.9*smoothstep(.2,.7,nz(vec2(q.x*.33,floor(ph/.78)*3.7)))));
  float n1=nz(w*.42+3.),n2=nz2(w*1.3);float deep=smoothstep(.06,.02,sh.y-(.55+1.5*(n1-.35))-(str-.5)*.9);deep=max(deep,(1.-smoothstep(.45,.55,p.sh+(str-.5)*.35)));
  vec3 blue=mix(${C('#527791')},${C('#6d8fa5')},smoothstep(.4,.6,n2*.5+big*.5)),navy=mix(${C('#1c2e43')},${C('#2a425a')},smoothstep(.4,.6,n2));vec3 c=mix(blue,navy,deep);c=mix(c,${C('#b9c3c6')},spk*.5);
  // hatch at the navy edge, contour strokes round the rocks, long current lines outside them
  float ln=brushRings(w,sh.y,.30,.05,.34,4.)*smoothstep(1.75,1.35,sh.y);float cur=brushRings(w,ph+20.,.52,.06,.46,9.)*smoothstep(1.6,2.1,sh.y);
  float e=0.;vec2 cell=vec2(4.4);for(int i=0;i<2;i++)for(int j=0;j<2;j++){vec2 id=floor(w/cell-.5)+vec2(i,j);vec2 h=hash22(id+31.);vec2 o=(id+.5+(h-.5)*.5)*cell;float so=shore(o).y;float R=.95+.25*h.x;float ok=step(1.15,so)*step(so,3.2);vec2 dd=w-o;float r=length(dd);if(r<R*1.15&&ok>.5){cur*=smoothstep(R*.95,R*1.15,r);ln*=smoothstep(R*.95,R*1.15,r);e=max(e,eddy(dd,R,h.y));}}
  float fm=.06+.62*smoothstep(.42,.72,nz(w*.38+uTime*.03))*nz(w*3.1+uTime*.12)+.12*nz2(w*7.);float lob=voro(w*2.3+vec2(0.,uTime*.05)).x,fe=sh.x-fm*1.25+.34*(lob-.30)*smoothstep(.10,.35,fm),foam=smoothstep(.03,.0,fe);foam*=1.-.45*smoothstep(.05,.02,abs(lob-.27))*smoothstep(.0,-.12,fe);
  vec4 dv=voro(w*1.1);float dots=smoothstep(.17,.13,dv.x*(.8+.6*hash12(dv.zw+8.)))*step(.72,hash12(dv.zw+2.))*step(.45,nz(dv.zw*.4+5.))*smoothstep(.5,.9,sh.x);
  // far water: flat blue, drawn with level strokes, thinning into mist
  float fr=fk*smoothstep(6.5,1.,hz);c=mix(c,mix(${C('#7f9db0')},${C('#c3cfcf')},smoothstep(2.2,.2,hz)),fr*.85);float lv=smoothstep(.60,.64,nz(vec2(sq.x*.5+floor(hz*5.)*2.7,floor(hz*5.)*1.3)))*smoothstep(.26,.16,abs(fract(hz*5.)-.5)*(.7+.6*nz2(vec2(sq.x*2.,hz))));cur=mix(cur,lv*smoothstep(.1,.5,hz),fk*smoothstep(4.5,2.5,hz));dots*=1.-fr;
  float wh=max(max(ln,cur*.95),max(e,max(foam,dots)));wh*=1.-spk*.5;
  c=mix(c,${C('#f3ead9')},wh);float fo=smoothstep(.0,.03,fe)*smoothstep(.10,.06,fe);c=mix(c,${C('#1d3148')},fo*.7);
  // breakers, nearer ones over farther ones. They face the reader from every side
  float sg=scr(vec2(-.7071,.7071)).y<0.?1.:-1.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 cs=vec2(6.6,4.4),id=floor(qw/cs)+vec2(i,float(j)*sg),h=hash22(id+61.);if(h.y>.56)continue;vec2 o=(id+.5+(vec2(h.x,hash12(id+5.))-.5)*vec2(.55,.5))*cs,ow=vec2(o.x-o.y,o.x+o.y)*.7071;float so=shore(ow).y;vec2 e2=scr(w-ow);float ho=hz+e2.y,far2=smoothstep(.4,7.,ho),sz=(1.1+1.25*hash12(id+15.))*mix(1.,mix(.28,1.,far2),fk);if(so<1.0+sz*.7||so>mix(4.1,60.,fk)||ho<.25+sz*.7)continue;
   e2.y+=.05*sin(uTime*.9+h.x*20.);vec4 b=breaker(e2/sz*vec2(h.x<.35?-1.:1.,1.),h.y+h.x);c=mix(c,b.rgb,b.a);m=max(m,b.a);}
  c=mix(c,mix(${C('#dfe0d3')},${C('#f3e6cd')},.4),fk*smoothstep(.9,.0,hz)*.75);
  // stray strokes left on the bare paper
  float far=1.-m;float st=brushRings(w,ph+3.,.52,.045,.56,2.)*smoothstep(-1.5,-.2,d);pap=mix(pap,${C('#7f9bb0')},st);
  return mix(pap,c,m);}
 bool white=(p.m==M_WALL&&p.l.y>(abs(p.tint-.5)<.004?1.:p.tint*10.)&&p.aux<=.12)||p.m==M_B||p.m==M_TRIM;
 float df=dot(s.n,uSun);float l=smoothstep(.10,.20,df)*smoothstep(.40,.60,p.sh);vec3 t=abs(p.gn);vec2 hp=t.y>.7?p.w.xz:(t.x>t.z?p.w.zy:p.w.xy);
 vec3 dk=p.m==M_ROOF||p.m==M_D?vec3(.60,.66,.76):white?vec3(.80,.81,.84):p.m==M_C||p.m==M_PATH?vec3(.55,.42,.46):p.m==M_FLOWER?vec3(.86,.74,.78):p.m==M_WOOD?vec3(.55,.53,.58):p.m==M_LEAF||p.m==M_GROUND?vec3(.5,.56,.6):vec3(.34,.42,.55);
 vec3 lt=p.m==M_ROCK||p.m==M_A?vec3(1.):vec3(1.04,1.03,1.0);vec3 c=s.alb*mix(dk,lt,l);float ao=smoothstep(.35,.85,s.ao);
 float k=(1.-l)*(white?.36:.42)+(1.-ao)*.75;if(p.m==M_ROOF||p.m==M_FLOWER||p.m==M_LEAF||p.m==M_METAL||p.m==M_C)k=0.;if(p.m==M_ROCK)k=max(k,.45*smoothstep(.42,.6,nz(hp*vec2(.9,.25)+3.)));if(p.m==M_F||p.m==M_GROUND)k*=.7;
 float h=hatch(hp,sat(k));c=mix(c,${C('#1d2938')},h*(white?.55:.8));c*=mix(.72,1.,ao);
 c=mix(c,c*1.35+.03,spk*(white?0.:.55));return c+s.emi;}`,
    finish: `${INK}
vec3 finish(vec2 uv){vec3 c=sample_(uv);c=inkSoft(c,uv,${S('#111926')},1.0,1.,.65,.6);c=deckle(c,uv,.09);vec2 px=uv*uRes/uS;c=mix(c,c*.8,step(.988,hash12(floor(px*.7)))*step(.70,nz(px*.02))*.5);return c;}`,
  },
});
