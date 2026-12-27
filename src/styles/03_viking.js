import { C, S } from '../render/common.glsl.js';
import { defineStyle, DEFAULT } from '../kit/parts.js';
import * as K from '../kit/lib.js';
import { SKYLIB } from './_b_sky.js';
import { outward, FIXN, wave, oneGrid } from './_b_common.js';
import { wd, beam, gable, skirtRoof, storey, silverFir, silverTuft, surfRing } from './_b_wood.js';
const { M, TAU, PI, clamp, mix, rng, polar } = K;
// M_WOOD beams (tint tone, aux grain axis), M_WALL pale boards, M_H / M_G painted tower bodies, M_C painted patches (tint picks the motif), M_A blue carved sea, M_B silver crests, M_METAL cast silver
const peg = (g, p, r = .075) => { wd(g, .82); g.with({ p }, q => q.ball(r, { seg: 9, s: [1, 1, .7] })); };
const patch = (g, kind, w, h, p, face = 1) => { if (kind < 4) { w *= 1.3; h *= 1.3; } g.set(M.C, (kind + .5) / 8); g.with({ p, r: [0, face < 0 ? PI : 0, 0] }, q => q.surf((u, v) => [(u - .5) * w, (v - .5) * h, 0], 1, 1, { loc: (u, v) => [(u - .5) * w, (v - .5) * h, 0] })); };
const clear = (c, u, v, r) => !c.ops.some(o => { const z = o.kind === 'gate' ? c.m.gate : c.m.win; return Math.abs(u - o.u) < z.w / 2 + .26 + r && v + r > o.v - .2 && v - r < o.v + z.h + .3; });

export default defineStyle({
  id: 'viking', n: 3, name: 'Carved Viking wood', blurb: 'Hand-carved toy wood with painted knotwork, dragon gables and a silver-tipped sea.', accent: '#ffd24a', chrome: { bg: '#e9dcc6', ink: '#43291b', hi: '#a2402f' },
  sun: { az: -92, el: 46, color: '#fff4e8', int: 1.48, soft: .003 }, amb: { sky: '#cfd8dc', gnd: '#b89a80', k: .5 }, exposure: 1, tone: 'none', horizon: 35,
  post: { ao: { r: .7, k: 1.35, tint: '#3a2015' }, dof: { near: 30, far: 40, max: .004, nearBand: 8, farBand: 8 }, bloom: .06, bloomTh: .9 },
  land: { rough: .03, dome: .04, wob: .42, tm: 1.6, islet: [1.95, 1.75] },
  metrics: { towerR: 1.62, towerH: 5.15, roofH: 3.7, towerTop: .8, wallH: 3.75, gateH: 4.75, bridgeW: 2.05, bridgeL: 9.8, win: { w: 1.0, h: 1.5, shape: 'round' }, gate: { w: 1.4, h: 2.3 }, slit: { w: .26, h: .6 } },
  kit: {
    prof: t => 1.0 - .05 * K.smooth(.1, 1, t), towerVariant: i => i % 2, bodyStep: .4,
    towerBody(g, c) { DEFAULT.towerBody(g, { ...c, k: { ...c.k, wallMat: c.idx % 2 ? M.G : M.H } }); },
    towerCarve: (u, v, w, d) => d - .02 * (K.noise3(u * .9, v * .6, 4) - .5),
    slitFill(g, c) { wd(g, 1); K.pane(g, { shape: c.m.slit.shape, w: c.m.slit.w * 1.5, h: c.m.slit.h * 1.1, z: .1 }); }, slit: null,
    towerFoot(g, c) { // hooped staves held by five wedges, one dark hatch
      const { R } = c, r = R * 1.09; for (let j = 0; j < 4; j++) { const y = -.12 + j * .29; wd(g, .06 + (j % 2) * .1, 'x'); g.lathe(K.fillet([[r - .1, y], [r + (j === 3 ? .05 : 0), y], [r + (j === 3 ? .05 : 0), y + .275], [r - .1, y + .275]], .03, 2), { seg: 44, crease: 40 }); }
      K.ring(g, 5, r + .1, 0, (q, i) => { beam(q, .36, 1.42, .34, [0, .62, .02], .1 + .1 * K.hash(i, 2), 'y', { r: .04, warp: s => { const t = s[1] / 1.42 + .5; if (s[2] > 0) s[2] += .16 * (1 - t); s[0] *= 1 + .16 * (1 - t); s[2] -= .06 * t; } }); peg(q, [0, .84, .24], .06); }, -.785 + .12);
      const a = -.785 + .12 + TAU / 10; for (const k of [-1, 0, 1]) g.with({ p: polar(a + k * .17, r + .03, .38), r: [0, a + k * .17, 0] }, q => beam(q, .27, .82, .1, [0, 0, 0], .88, 'y', { seed: k }));
    },
    corbels(g, c) { const { R, H, k } = c, r = R * k.prof(1), ro = R * 1.13; wd(g, .72, 'x'); g.lathe(K.fillet([[r - .05, H - .2], [ro, H - .16], [ro + .06, H - .04], [ro + .06, H + .08], [r - .05, H + .1]], .035, 2), { seg: 48, crease: 40 }); K.ring(g, 14, r, H - .3, (q, i) => { beam(q, .17, .3, .22, [0, 0, .08], .6, 'y', { seed: i, warp: s => { s[2] *= .4 + .6 * clamp(s[1] / .3 + .7); } }); }); },
    parapet: null,
    drumH: 1.12, drumN: 18,
    drum(g, c) { // barrel of upright boards with dark gaps under the eave
      const { R, H, k } = c, r = R * 1.1, h = k.drumH, n = k.drumN; wd(g, .97, 'x'); g.lathe([[r - .16, H], [r - .16, H + h]], { seg: 28 }); K.ring(g, n, r - .02, H + .04, (q, i) => { const low = i % 3 === 1, hh = low ? h * .74 : h * .98; beam(q, TAU * r / n * .95, hh, .16, [0, hh / 2, 0], .22 + .24 * K.hash(i, 5), 'y', { seed: i, r: .03 }); }); wd(g, .55, 'x'); g.lathe(K.fillet([[r - .2, H + h - .02], [r + .06, H + h - .02], [r + .06, H + h + .07], [.1, H + h + .07]], .02, 2), { seg: 44, crease: 40 });
    },
    roof(g, c) {
      const { H, k, kk, R } = c, y = H + k.drumH + .06, q = R / 1.62; g.with({ p: [0, y, 0], s: [q, kk ?? 1, q] }, z => {
        if (c.idx % 2) { beam(z, 3.0, .16, 3.0, [0, .06, 0], .6, 'x'); z.with({ p: [0, .16, 0] }, s => gable(s, 1.72, 1.42, 1.72, { cross: true, rows: 8, ds: 1.04 })); }
        else { z.with({ p: [0, .14, 0] }, s => skirtRoof(s, 1.68, 1.12, .86, { rows: 5 })); z.with({ p: [0, .92, 0] }, s => storey(s, 1.06, .52)); z.with({ p: [0, 1.42, 0] }, s => skirtRoof(s, 1.3, .84, .68, { rows: 4 })); z.with({ p: [0, 2.04, 0] }, s => storey(s, .8, .5)); z.with({ p: [0, 2.46, 0] }, s => gable(s, .98, 1.12, 1.16, { rows: 7, over: .12, ds: .94 })); }
      });
    },
    finial: null, flag: null, topDeco: null,
    battlement(g, c, a, b, s) { const { h, t } = c, L = b - a, z = s * (t / 2 - .13); beam(g, L, .5, .34, [(a + b) / 2, h - .2, z], .1, 'x', { div: [Math.ceil(L), 0, 0] }); const n = Math.max(1, Math.round(L / .74)), w = L / n; for (let i = 0; i < n; i++) { const e = K.hash(i, 5, s + 3); beam(g, w * .58, .36, .34, [a + (i + .5) * w, h + .2, z], s < 0 ? .5 + e * .15 : .06 + e * .3, 'y', { seed: i, r: .03 }); } if (s > 0) { const m = Math.round(L / .9); for (let i = 0; i < m; i++) if (clear(c, a + (i + .5) * L / m, h - .5, .02)) peg(g, [a + (i + .5) * L / m, h - .5, t / 2 + .02], .1); const pn = Math.round(L / .3); for (let i = 0; i < pn; i++) beam(g, L / pn * .96, .08, t - .56, [a + (i + .5) * L / pn, h - .22, 0], .45 + .2 * K.hash(i, 8), 'z', { seed: i }); } },
    merlon(g, w, h, d, c, i) { beam(g, w * 1.05, h, d * 1.15, [0, h / 2 - .02, 0], .06 + .26 * K.hash(i, 3), 'y', { seed: i, r: .03 }); },
    pilasters: false, stringcourse: false, niche: null, gateMerlons: 4, wallMerlonH: .4,
    gateDeco(g, c, o) { const { m } = c, w = m.gateW, T = m.gateT, H = m.gateH; for (const s of [1, -1]) { for (const x of [-1, 1]) { beam(g, .26, H - .4, .26, [o.u + x * (w / 2 - .06), (H - .4) / 2, s * (T / 2 - .02)], .74, 'y', { seed: x + s }); beam(g, .42, .34, .34, [o.u + x * (w / 2 - .06), .1, s * (T / 2 + .02)], .2, 'x'); peg(g, [o.u + x * (w / 2 - .06), H - .75, s * (T / 2 + .12)], .06); } patch(g, 4, 1.7, 1.15, [o.u, H - 1.14, s * (T / 2 + .014)], s); }
      for (const x of [-1, 1]) beam(g, .22, .3, T + .1, [o.u + x * (w / 2 + .02), H - .5, 0], .74, 'z'); const n = 7; for (let i = 0; i < n; i++) beam(g, (w - .5) / n * .96, .1, T - .5, [o.u - (w - .5) / 2 + (i + .5) * (w - .5) / n, H - .18, 0], .3 + .25 * K.hash(i, 6), 'z', { seed: i }); },
    gateTrim(g, c) { K.arch(g, { ...c.m.gate, tw: .3, td: .2, len: .34, r: .03, gap: .014, jit: .04, seed: 4, tint: (i, R) => { g.mat = M.WOOD; g.aux = 0; return .04 + R() * .14; } }); },
    gateFill(g, c) { const z = c.m.gate; for (const s of [1, -1]) g.with({ p: [s * z.w * .5, 0, -.2], r: [0, s * 1.25, 0] }, q => { for (let i = 0; i < 3; i++) beam(q, .22, z.h * (.96 - i * .05), .07, [-s * (.12 + i * .23), z.h * (.96 - i * .05) / 2, 0], .62 + i * .1, 'y', { seed: i }); }); },
    winTrim(g, c) { const z = c.m.win; g.with({ p: [0, 0, .02] }, q => K.arch(q, { shape: z.shape, w: z.w, h: z.h, tw: .19, td: .17, len: .42, r: .025, gap: .006, jit: 0, seed: 6, tint: (i, R) => { q.mat = M.WOOD; q.aux = 0; return .68 + R() * .14; } })); beam(g, z.w + .38, .19, .24, [0, -.08, .06], .72, 'x'); },
    wallDeco(g, c) { const { t, h } = c; for (const s of [1, -1]) for (const [a, b] of c.runs) { const L = b - a, n = Math.round(L / .52); let last = -9; for (let i = 0; i <= n; i++) { const u = a + .42 + i * (L - .84) / n, k = K.hash(i, s + 4, Math.round(a * 3)); if (u - last < 1.0 || !clear(c, u, 2.45, .42)) continue; patch(g, [1, 2, 3][(Math.round(u * 3) + (s > 0 ? 0 : 1)) % 3], .74, .9, [u, 2.42 + (k - .5) * .2, s * (t / 2 + .012)], s); last = u; } } },
    // bridge
    spanMat: M.TRIM, pierW: .7, archTop: -.42, deckT: .2,
    spans(g, c) { DEFAULT.spans(g, { ...c, k: { ...c.k, voussoirs: false } }); c.piers = c.piers.slice(0, Math.max(0, c.na - 1)); c.eachArch((zc, r, sy, hh) => { for (const s of [1, -1]) g.with({ p: [s * c.w * .43, sy, zc], r: [0, s * PI / 2, 0] }, q => K.arch(q, { shape: 'round', w: 1, h: .5, tw: .2, td: .1, n: 11, r: .02, seed: s + 5, ell: [r * 2, hh * 2], tint: (i, R) => { q.mat = M.WOOD; q.aux = 0; return .1 + R() * .16; } })); }); },
    pier(g, c, z) { const { w, y1 } = c; for (const s of [1, -1]) { beam(g, .22, .05 - y1, .5, [s * (w * .43 + .06), (y1 + .05) / 2, z], .72, 'y', { r: .04 }); peg(g, [s * (w * .43 + .18), -.32, z], .07); } },
    deck(g, c) { const { L, w } = c, z0 = -1.35, z1 = L + .3, n = Math.round((z1 - z0) / .36); for (let i = 0; i < n; i++) { const e = K.hash(i, 17); beam(g, w * .9, .12, (z1 - z0) / n * .95, [0, .0, z0 + (i + .5) * (z1 - z0) / n], e < .34 ? .16 + e * .3 : .5 + e * .3, 'x', { seed: i, r: .02 }); } },
    railH: .3,
    rails(g, c) { const { L, w } = c, z0 = -.1, z1 = L - .05, zs = [z0 + .12, ...c.piers, z1 - .15]; for (const s of [1, -1]) { const x = s * (w / 2 - .05); beam(g, .2, .26, z1 - z0, [x, .19, (z0 + z1) / 2], .6, 'z', { div: [0, 0, 6] }); beam(g, .12, .3, z1 - z0, [x + s * .06, -.1, (z0 + z1) / 2], .74, 'z', { div: [0, 0, 6] }); for (const z of zs) { beam(g, .3, .66, .32, [x + s * .02, .17, z], .64, 'y', { r: .05 }); beam(g, .24, .1, .26, [x + s * .02, .52, z], .56, 'y', { r: .04 }); } } },
    landing(g, c) { const { L, w } = c; for (let i = 0; i < 4; i++) beam(g, w * .82, .07, .3, [0, .0, L + .48 + i * .32], i === 2 ? .55 : .08 + .1 * K.hash(i, 3), 'x', { seed: i, r: .02 }); },
    terrace(g, c, y1) { const { k, land } = c; oneGrid(c, .5, .44, () => { K.turf(g, land, k.turfOpt); K.skirt(g, land, y1); for (const loop of land.rim(0, .3)) { g.set(M.ROCK, .5); k.cliff(g, c, loop, y1); } }); }, // a coarser grid: small steps need no more
    boulderOpt: { density: .38 },
    island(g, c) {
      const { land } = c, w = land.water, y1 = w - .3; oneGrid(c, 2.1, .34, () => { K.turf(g, land, { droop: .16, out: .0, drip: 0 }); K.skirt(g, land, y1);
      for (const loop of land.rim(0, .3)) { g.set(M.ROCK, .5); K.columns(g, loop, { y1, w: [1.3, 2.9], flare: .16, out: .12, jz: .24, bevel: .03, round: .35, jit: .02, drop: .05, y0: -.05, fit: 1.04, brow: .5, split: .3, depth: .5, seed: 12 }); }
      const off = 1.66, reg = land.region(off); g.set(M.A, .5); g.cap(reg, () => w + .13); for (const lp of land.rim(off, .2)) g.band(lp, 4, (s, j) => { const q = .06 * wave(s, lp.len, 2.3) + .05 * wave(s, lp.len, .9, 1); return [[-.2, w + .13], [q, w + .125], [q + .05, w + .07], [q + .04, w - .02], [q, w - .06]][j]; }, { auxFn: (s, j) => [0, .35, .5, .15, 0][j] });
      surfRing(g, land, .74, w, { h: 1.25, len: 4.2, seed: 6 }); });
    },
    dress(g, c) {
      const { land, plan } = c, ok = (x, z, a, b) => land.d(x, z) < a && land.foot(x, z) > b && !c.onPath(x, z, .1), put = (x, z, h, s) => ok(x, z, -.32, .28) && silverFir(g, [x, land.top(x, z) - .02, z], h, s);
      plan.s.towers.forEach((t, i) => { const o = outward(c, t), a = Math.atan2(o[0], o[1]), R = rng(i * 3 + 2), r = plan.tr(t); put(t.x + Math.sin(a + .1) * (r + 1.05), t.z + Math.cos(a + .1) * (r + 1.05), 2.85, i + 1); if (i % 2) put(t.x + Math.sin(a + 1.5) * (r + .95), t.z + Math.cos(a + 1.5) * (r + .95), 2.5, i + 7); for (const b of [-.785 + .95, -.785 - .75, a - .7]) { const q = r + .85, x = t.x + Math.sin(b) * q, z = t.z + Math.cos(b) * q; if (ok(x, z, -.25, .2)) silverTuft(g, [x, land.top(x, z), z], R.range(.42, .54), R); } });
      for (const f of plan.W.values()) { const q = f.at(f.L * .78, 0, f.t / 2 + 1.0); put(q[0], q[2], 1.6, 21); }
      for (const s of land.islets) { put(s.x + s.dx * .55 + s.dz * .85, s.z + s.dz * .55 - s.dx * .85, 2.7, 31); const x = s.x - s.dz * 1.0 - s.dx * .1, z = s.z + s.dx * 1.0 - s.dz * .1; if (ok(x, z, -.25, .2)) silverTuft(g, [x, land.top(x, z), z], .48, rng(4)); }
    },
    water(g, c) { // the table, and one small carved wavelet lying loose on it
      const { land } = c, w = land.water, R = [.7071, .7071], A = [.7071, -.7071], b = land.bounds(0), o = land.islets.at(-1) || { x: b[2], z: b[3] }; let far = 2; while (far < 40 && land.d(o.x - A[0] * far, o.z - A[1] * far) < 3.1) far += .25; const cx = o.x - A[0] * far, cz = o.z - A[1] * far; K.sea(g, w, 90, { rows: 10 });
      // a leaning S: low tip, crest, long trailing tail. Silver rolls over the back, blue is carved away in front
      const w1 = u => Math.max(.02, Math.sin(PI * clamp(u) ** .8)) ** .8, top = u => .05 * w1(u) + .40 * Math.exp(-(((u - .43) / .20) ** 2)) * w1(u) + .05 * Math.exp(-(((u - .9) / .09) ** 2)), at = (u, b, y) => { const a = (u - .5) * 2.75, k = b + .85 * (u - .4) - .22 * Math.sin(u * TAU); return [cx + R[0] * a + A[0] * k, w + y, cz + R[1] * a + A[1] * k]; };
      g.set(M.B, .5); g.surf((u, v) => { const k = w1(u), h = top(u), t = v * 1.0; return t < .5 ? at(u, k * (-.10 + .20 * t), .008 + h - .10 * k * (1 - 2 * t) ** 2) : at(u, k * (.50 * (t - .5) ** 1.3), .008 + h * (1 - (2 * t - 1) ** 2)); }, 44, 10, { flip: true, loc: (u, v) => [u * 2.75, v * .4, 0] });
      g.set(M.A, .5, .35); g.surf((u, v) => { const k = w1(u), h = top(u) - .10 * k; return at(u, k * (-.10 - .24 * (1 - v) ** 2), .008 + h * v); }, 44, 5, { loc: (u, v) => [u * 2.75, 0, 1.2 + v * .4] }); },
  },
  glsl: {
    lib: `
float seg_(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*sat(dot(q,d)/dot(d,d)));}
/// pointed leaf from a to b
float leaf_(vec2 p,vec2 a,vec2 b,float w){vec2 d=b-a;float l=length(d);d/=l;vec2 q=p-a;float t=dot(q,d)/l;float s=abs(q.x*d.y-q.y*d.x);return max(s-w*sin(PI*pow(sat(t),.8)),max(-t,t-1.)*l);}
float ink_(float d){float e=max(fwidth(d),.004);return smoothstep(e,-e,d);}
/// Celtic interlace on an n.x by n.y lattice. Crossings are plain weave; some are broken into paired arcs, always mirrored.
vec2 knot(vec2 p,vec2 n,float seed,float wrap){vec2 r=.5*vec2(p.x+p.y,p.x-p.y),id=floor(r+.5),f=r-id,c=vec2(id.x+id.y,id.x-id.y);if(p.y<0.||p.y>n.y||(wrap<.5&&(p.x<0.||p.x>n.x)))return vec2(0);
 int t=0;if(wrap<.5&&(c.x<.01||c.x>n.x-.01))t=1;else if(c.y<.01||c.y>n.y-.01)t=2;else{vec2 k=wrap>.5?vec2(mod(c.x,8.),abs(c.y-n.y*.5)):abs(c-n*.5);float h=hash12(k*3.+seed);t=h<.1?1:h<.24?2:0;}
 const float hw=.17,gp=.075;float m;
 if(t>0){vec2 q=t==1?vec2(.5,.5):vec2(.5,-.5);float d=min(abs(length(f-q)-.5),abs(length(f+q)-.5));m=ink_(d-hw);}
 else{bool ov=mod(id.x+id.y,2.)<.5;float o=ov?abs(f.y):abs(f.x),u=ov?abs(f.x):abs(f.y);m=max(ink_(o-hw),ink_(u-hw)*(1.-ink_(o-hw-gp)));}
 return vec2(m,1.);}`,
    sky: SKYLIB + `
const vec3 MIST=${C('#a3bfc7')};
/// flat chisel facets: cells n per turn, each cut to its own angle. x light on the facet, y random, z distance to the next cut, w height of the facet's middle
vec4 chisel_(vec2 q,float n,float s,float side){vec2 p=vec2(q.x+q.y*.22*side,q.y*.72)*n/96.,i0=floor(p),bg=vec2(0),bc=vec2(0);float m=9.,m2=9.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=i0+vec2(i,j),r=hash22(vec2(mod(g.x,n)+s*53.,g.y+90.)),c=g+.1+.8*r;float d=dot(c-p,c-p);if(d<m){m2=m;m=d;bg=r;bc=c;}else m2=min(m2,d);}
 vec3 nn=normalize(vec3((bg-.5)*vec2(1.7,1.2)+vec2(side*.75,.10),.9));return vec4(sat(.5+.62*dot(nn,normalize(vec3(-.62,.62,.35)))),fract(bg.x*7.+bg.y*3.),sqrt(m2)-sqrt(m),bc.y*96./n/.72);}
/// blocky whittled peaks: straight ridges, broken shoulders, flat-cut tops
float crag_(float x,float n,float s,float lo,float hi,float sl,out vec4 o){float h=peaks_(x,n,s,lo,hi,sl,o);h=min(h,o.y*.90+.35*(j1(x,n*7.,s)-.5));return h+(.95*(j1(x,n*4.,s+2.)-.5)+.40*(j1(x,n*11.,s+4.)-.5))*smoothstep(.1,1.6,h);}
vec3 rock_(vec2 q,float h,vec4 o,vec3 lt,vec3 dk,vec3 top,float n,float s){float dn=h-q.y;vec4 f=chisel_(q,n,s,o.x<0.?-1.:1.);vec3 c=mix(dk,lt,f.x);float hi=o.y-f.w;c=mix(c,top*(.62+.45*f.x),smoothstep(.10,-.10,hi-(.24*o.y+.9*(f.y-.5))));c*=.94+.12*f.y;c*=mix(1.10,1.,smoothstep(.0,.10,f.z));
 float st=abs(fract(q.y*1.7+q.x*.15625+f.y*3.)-.5)*2.;c*=1.-.09*smoothstep(.70,1.,st);c*=mix(1.08,1.,smoothstep(0.,.12,dn));return c*(.94+.12*sg_(q,24.,170.));}
float hM(float x){return .9+2.6*roll_(x,9.,11.)+.35*j1(x,60.,2.);}
float hN(float x){return .35+2.2*roll_(x,8.,6.)+.18*j1(x,54.,3.);}
float hF(float x){return -.25+2.0*roll_(x,7.,14.);}
float fir_(vec2 q,float h){float v=q.y/h,t=fract(v*4.);return min(h*.26*(1.04-v)*(.6+.45*(1.-t))-abs(q.x),min(q.y+.2,h-q.y));}
/// a whittled tree on a hill, cone or ball by its random number
void tree_(inout vec3 c,vec2 p,float h,float r){if(r<.6){float d=fir_(p,h);c=mix(c,mix(${C('#5f8084')},${C('#3a565c')},smoothstep(-.12,.10,p.x))*(1.+.25*(fract(p.y/h*4.)-.5)),over_(d));}
 else{float st=min(.05*h-abs(p.x),min(p.y+.2,h*.55-p.y));c=mix(c,${C('#7d6a58')},over_(st));vec2 e=p-vec2(0,h*.68);float R=h*.34,a=floor(atan(e.y,e.x)*1.6)/1.6;float d=R*(1.+.08*sin(a*5.+r*40.))-length(e);float l=dot(e/R,vec2(-.55,.75));c=mix(c,mix(${C('#46686f')},${C('#86a5a3')},sat(.45+.5*floor(l*3.+.5)/3.+.25*(sg_(p*3.,60.,60.)-.5))),over_(d));}}
vec3 hill_(vec2 q,float h,float g,vec3 lt,vec3 dk,float n){float d=h-q.y;vec4 f=chisel_(vec2(q.x,d*1.6),n,7.,0.);vec3 c=mix(lt,dk,sat(.28+smoothstep(0.,2.,d)*.45+g*1.3+.36*(f.y-.5)));return c*(.93+.14*sg_(q,40.,110.))*mix(1.07,1.,smoothstep(0.,.10,d));}
vec3 backdrop(vec2 q){float t=s2(q,14.,1.);vec3 c=mix(${C('#c3d6dc')},${C('#9dbccb')},smoothstep(1.,12.,q.y+t));c=mix(c,${C('#d6e2e4')},.5*smoothstep(7.,0.,length((q-vec2(floor(q.x/32.+.5)*32.+3.,5.))*vec2(.55,1.))));
 vec4 o;float h=crag_(q.x,14.,2.,2.6,4.2,.55,o);if(h>q.y-.1)c=mix(c,rock_(q,h,o,${C('#b9cbd0')},${C('#8fabb5')},${C('#dbe4e6')},52.,1.),over_(h-q.y));c=mix(c,MIST,.45*smoothstep(3.4,0.,q.y));
 h=crag_(q.x,6.,9.,4.6,6.9,.92,o);if(h>q.y-.1)c=mix(c,rock_(q,h,o,mix(${C('#cbbda8')},${C('#9db3aa')},step(.5,fract(o.z*.5+.1))),mix(${C('#6f7d7c')},${C('#4f7077')},step(.5,fract(o.z*.5+.1))),${C('#d3d8d7')},60.,2.),over_(h-q.y));c=mix(c,MIST,.28*smoothstep(3.,0.,q.y));
 h=hM(q.x);c=mix(c,hill_(q,h,hM(q.x+.3)-h,${C('#a5b9ad')},${C('#7c999a')},56.),over_(h-q.y));{vec4 z=slot_(q.x+.6,76.,5.);float cx=q.x-z.x;if(s1(cx,16.,3.)>.42)tree_(c,vec2(z.x,q.y-hM(cx)+.12),mix(.6,1.05,z.z),z.y);}
 h=hN(q.x);c=mix(c,hill_(q,h,hN(q.x+.3)-h,${C('#93a88f')},${C('#5f7f7c')},44.),over_(h-q.y));{vec4 z=slot_(q.x,58.,3.);float cx=q.x-z.x;if(s1(cx,18.,8.)>.40)tree_(c,vec2(z.x,q.y-hN(cx)+.12),mix(.9,1.6,z.z),z.y);}
 h=hF(q.x);c=mix(c,hill_(q,h,hF(q.x+.3)-h,${C('#a9a68a')},${C('#77897a')},36.),over_(h-q.y));{vec4 z=slot_(q.x+1.,40.,9.);float cx=q.x-z.x;if(s1(cx,14.,6.)>.5)tree_(c,vec2(z.x,q.y-hF(cx)+.12),mix(1.1,1.8,z.z),fract(z.y+.35));}
 c=mix(c,MIST,smoothstep(.75,.05,q.y+.35*(s2(q+vec2(uTime*.05,0),16.,5.)-.5)));return c;}
vec3 sky(vec3 rd,vec2 uv){if(uv.x>-.5)return backdrop(skyQ(uv));float y=rd.y,a=atan(rd.x,rd.z);vec3 c=mix(${C('#5c7177')},${C('#c9d6da')},smoothstep(-.2,.6,y));c+=vec3(1.,.96,.9)*1.6*smoothstep(.45,.75,sin(a+1.75)*.5+.5)*smoothstep(.15,.5,y)*smoothstep(.98,.7,y);c*=mix(.35,1.,smoothstep(-.1,.25,y+.2*sin(a*3.)));return c;}`,
    surface: `
const vec3 RED=${C('#a83a2a')},BLU=${C('#2b4c63')};
/// growth rings cut lengthwise: contour lines of a stretched noise, streaks and pores. x figure, y streak, z pores
vec3 figure(float a,float l,float s){float ph=nz(vec2(a*.75+s*7.,l*.14+s*3.))*8.+a*1.4;float b=abs(fract(ph)-.5)*2.;return vec3(b*b,nz2(vec2(a*9.,l*.5+s*5.)),smoothstep(.60,.75,grain(vec2(a*46.,l*2.6)+s*9.)));}
vec2 faceUV(vec3 w,vec3 n){vec2 d=abs(vec2(n.x+n.z,n.x-n.z));float s1=(w.x-w.z)*.7071,s2=(w.x+w.z)*.7071;return vec2(d.x>d.y?s1:s2,w.y);}
/// pale stock with the odd knot
vec3 pale(vec3 w,vec3 n,vec3 lt,vec3 dk,float knots,out float h){float up=smoothstep(.72,.8,abs(n.y));vec2 q=up>.5?vec2(w.z,w.x)*vec2(1.,.8):faceUV(w,n);
 vec3 f=figure(q.x,q.y,0.);float k=0.,rk=0.;vec2 cs=vec2(2.7,1.9),id=floor(q/cs),c=(id+.5+.5*(hash22(id+5.)-.5))*cs;float r=length((q-c)*vec2(1.15,.85));float on=step(1.-knots,hash12(id+3.));k=on*smoothstep(.55,.28,r);rk=r;
 float g=f.x*.55+f.y*.35;g=mix(g,.5+.5*sin(rk*46.+nz(q*2.)*4.),k*.85);vec3 c3=mix(lt,dk,g*.62);c3=mix(c3,dk*.62,on*smoothstep(.11,.05,r)*.8);c3*=1.-f.z*.07;h=-(g*.010+f.z*.006);return c3;}
/// coloured beams: tone 0 pale to 1 dark
vec3 tone_(float t){return t<.5?mix(${C('#d9ab7e')},${C('#9f6642')},t*2.):mix(${C('#9f6642')},${C('#552c1b')},t*2.-1.);}
float tree_(vec2 q){float x=abs(q.x),d=max(x-.05-.07*exp(-q.y*5.),max(-q.y,q.y-2.2));d=min(d,abs(length(vec2(x-.36,q.y-.34))-.30)-.035+step(.34,q.y)*step(.1,x)*9.);
 for(int i=0;i<5;i++){float y0=.62+.34*float(i),l=.66-.09*float(i);float t=x/l;vec2 e=vec2(l,y0+.42*l+.12);float y=y0+(e.y-y0)*(1.8*t-.8*t*t);d=min(d,max((abs(q.y-y)-.05*(1.-.4*t))*.75,x-l));d=min(d,leaf_(vec2(x,q.y),e-vec2(.06,.02),e+vec2(.10,.26),.075));d=min(d,leaf_(vec2(x,q.y),vec2(l*.55,y0+(e.y-y0)*.75),vec2(l*.62,y0+.5),.06));}
 return min(d,leaf_(vec2(x,q.y),vec2(0,2.1),vec2(0,2.62),.10));}
float swirl_(vec2 q,float r){float a=atan(q.y,q.x),l=length(q);float s=r*(.35+.65*(a+PI)/TAU);return min(abs(l-s)-.032,l-.05);}
float sprig_(vec2 q){float x=abs(q.x);float d=max(x-.018,abs(q.y)-.36);for(int i=0;i<3;i++){float y=-.22+.2*float(i);d=min(d,leaf_(vec2(x,q.y),vec2(.01,y),vec2(.27-.05*float(i),y+.2),.055));}return min(d,leaf_(vec2(x,q.y),vec2(0,.2),vec2(0,.44),.06));}
void paint(inout vec3 c,vec3 col,float m,vec3 w){float wear=.80+.2*smoothstep(.35,.6,nz(w.xy*3.+w.zx*3.));c=mix(c,col*(.86+.28*nz2(w.xz*5.+w.y*5.)),m*wear);}
void surface(P p,inout S s){float fx=1.;if((p.m==M_WALL||p.m==M_C)&&p.l.z<0.&&p.aux>.5){if(p.m==M_WALL)fx=1./(1.-.55*p.aux);p.aux=sat(1.-abs(p.l.z)/.6);fx*=1.-.5*p.aux;} // carve() counts a wall's back face as deep interior
 vec3 w=p.w;float h=0.;s.rough=.6;s.spec=vec3(.035);s.sss=.08;float mot=nz3(w*.8,p.gn)-.5;
 const vec3 LT=${C('#d8ac84')},DK=${C('#a26c44')};
 if(p.m==M_WALL||p.m==M_C||p.m==M_H||p.m==M_G){vec3 c=pale(w,p.gn,LT,DK,p.m==M_WALL?.12:0.,h);
  if(p.m==M_WALL&&abs(p.gn.y)<.3&&abs(p.l.z)<.68){vec2 q=vec2(p.l.x,p.l.y-.74)/1.2;float per=2.3;float k=floor(q.x/per+.25);float ph=q.x*TAU/per;float d=(abs(q.y-.25*sin(ph))-.058)*.8;vec2 z=vec2(mod(q.x,per*.5)-per*.25,q.y+(mod(floor(q.x/per*2.),2.)<.5?.16:-.16));d=min(d,swirl_(z,.22));d=min(d,leaf_(z,vec2(.22,.1),vec2(.5,.3),.07));float m=ink_(d)*step(abs(p.l.y-.74),.74);paint(c,mod(floor(q.x/3.4),2.)<.5?BLU:RED,m*smoothstep(.02,.0,p.aux),w);}
  float a=atan(p.gn.x,p.gn.z);
  if(p.m==M_H&&abs(p.gn.y)<.5){float t=a/TAU*6.+1.117+6.;float i=floor(t+.5);vec2 q=vec2((t-i)*1.70,w.y-1.28);
   if(mod(i,2.)<.5){vec2 b=vec2(abs(q.x),abs(q.y-1.55));float e=max(b.x-.90,b.y-1.6);float fr=ink_(e)*(1.-ink_(e+.095));vec2 z=(vec2(q.x,q.y-1.55)/vec2(.745,1.44)*.5+.5);vec2 kn=knot(z*vec2(4.,8.),vec2(4.,8.),2.,0.);float mid=smoothstep(.36,.34,length((z-.5)*vec2(1.05,1.)));paint(c,RED,fr,w);paint(c,mix(RED,BLU,mid),kn.x,w);}
   else{float d=tree_(q-vec2(0,.1));paint(c,BLU,ink_(d),w);vec2 z=vec2(abs(q.x)-.58,q.y-.42);paint(c,RED,ink_(min(swirl_(z,.19),swirl_(vec2(z.x+.02,z.y-1.02),.13))),w);}}
  if(p.m==M_G&&abs(p.gn.y)<.5){vec2 q=vec2(a/TAU*18.,(w.y-1.35)/.36);vec2 kn=knot(q,vec2(18.,4.),5.,1.);float e=max(ink_(abs(q.y+.35)-.10),ink_(abs(q.y-4.35)-.10));paint(c,RED,max(kn.x,e),w);float t=a/TAU*9.+.5;vec2 z=vec2((fract(t)-.5)*1.13,w.y-3.45);paint(c,BLU,ink_(sprig_(z*.86)),w);z=vec2((fract(t+.5)-.5)*1.13,w.y-3.08);paint(c,BLU,ink_(min(leaf_(z,vec2(-.05,0),vec2(-.34,.26),.07),leaf_(z,vec2(.05,0),vec2(.34,.26),.07))),w);}
  if(p.m==M_C){int k=int(p.tint*8.);vec2 q=p.l.xy;if(k<4)q/=1.3;
   if(k==1){float an=atan(q.y,q.x),l=length(q);float r=abs(fract(an/TAU*8.)-.5)*TAU/8.;vec2 z=vec2(cos(r),sin(r))*l;paint(c,BLU,ink_(leaf_(z,vec2(.11,0),vec2(.34,0),.062)),w);float r2=abs(fract(an/TAU*8.+.5)-.5)*TAU/8.;z=vec2(cos(r2),sin(r2))*l;paint(c,RED,ink_(min(l-.085,leaf_(z,vec2(.12,0),vec2(.25,0),.03))),w);}
   else if(k==2)paint(c,BLU,ink_(sprig_(q)),w);
   else if(k==3){vec2 z=vec2(abs(q.x)-.16,q.y);float d=min(swirl_(z-vec2(0,.08),.15),leaf_(vec2(abs(q.x),q.y),vec2(.02,-.36),vec2(.2,-.02),.06));d=min(d,leaf_(vec2(abs(q.x),q.y),vec2(0,.1),vec2(.0,.40),.05));paint(c,RED,ink_(d),w);}
   else if(k==4){q*=.8;vec2 z=vec2(abs(q.x),q.y);float e=dot(z-vec2(0,-.52),normalize(vec2(1.,-.66)));float tr=max(e,q.y-.40);float d=min(abs(tr+.05)-.045,max(abs(tr+.20)-.028,-9.));paint(c,BLU,ink_(d),w);float x2=max(min(abs(q.x+q.y-.12),abs(q.x-q.y+.12))*.707-.035,tr+.2);paint(c,BLU,ink_(x2),w);}}
  s.alb=c*(1.+mot*.14);s.h=h;s.ao*=fx;}
 else if(p.m==M_WOOD||p.m==M_TRIM){float t=p.m==M_TRIM?.74:p.tint;vec3 l=p.m==M_TRIM?w:p.l;int ax=p.m==M_TRIM?1:int(p.aux*2.+.5);vec3 q=ax==0?l.xzy:ax==1?l.yzx:l.xyz;vec3 f=figure(q.x+q.y*.8,q.z,floor(p.tint*37.)*.13);vec3 c=tone_(sat(t));c*=mix(1.12,.70,f.x*.5+f.y*.4);c*=1.-f.z*.16;s.alb=c*(1.+mot*.16);s.h=-(f.x*.007+f.z*.006);s.rough=.55;}
 else if(p.m==M_ROOF){vec3 f=figure(p.l.x*1.3+p.tint*9.,p.l.y*1.5,p.tint);vec3 c=mix(${C('#83523a')},${C('#ac7655')},p.tint);s.alb=c*mix(1.12,.72,f.x*.4+f.y*.5)*(1.-f.z*.15)*(1.-.75*p.aux);s.h=-(f.y*.010);s.rough=.62;}
 else if(p.m==M_ROCK){vec3 c=pale(w+vec3(0,p.tint*3.,0),p.gn,${C('#dcb08a')},${C('#a8704a')},.6,h);float ck=nz2(faceUV(w,p.gn)*vec2(3.2,.35)+p.tint*9.);float cr=smoothstep(.026,.0,abs(ck-.5))*smoothstep(.55,.75,nz(faceUV(w,p.gn)*vec2(1.3,.4)+4.));c=mix(c,${C('#5a3018')},cr*.75);s.alb=c*(1.+mot*.2);s.h=h*1.5-cr*.03;}
 else if(p.m==M_GROUND){vec3 c=pale(w,vec3(0,1,0),${C('#d8ac84')},${C('#aa7650')},.2,h);float f=vnoise(w.xz*.26+3.)+.22*vnoise(w.xz*.8+9.);float d=f*11.;float ds=max(fwidth(d),1e-4),ln=abs(fract(d)-.5)/ds*p.px*1.25;float zone=smoothstep(.42,.5,vnoise(w.xz*.27+21.));float gr=smoothstep(.12,.06,ln)*zone;
  float ms=smoothstep(.50,.62,nz(w.xz*.85+8.)*.75+.25*nz2(w.xz*4.))*step(.6,p.gn.y);c=mix(c,mix(${C('#7f7f50')},${C('#a39f6c')},grain(w.xz*22.)),ms*.72);c=mix(c,${C('#8b5b34')},smoothstep(.15,.08,ln)*zone*.6);
  float sv=smoothstep(.06,.03,ln)*zone;c=mix(c,${C('#c3c6c6')},sv*.75);s.alb=c*(1.+mot*.14);s.h=h+ms*grain(w.xz*22.)*.02-gr*.035+sv*.02;}
 else if(p.m==M_A){float off=p.l.z,al=p.l.x;float wv=vnoise(w.xz*.55+4.)*1.6+vnoise(w.xz*1.3)*.35;float d=off*1.9+wv*2.;float g=abs(fract(d)-.5)*2.;float rd=smoothstep(.0,.55,g);vec3 c=mix(${C('#1d3d4f')},${C('#4a778c')},rd*.62+.3*(nz(w.xz*1.2)-.2));c=mix(c,${C('#8fb4c4')},smoothstep(.86,.97,g)*.55*smoothstep(.4,.6,vnoise(w.xz*.7+31.)));
  float br=smoothstep(.35,.75,p.aux+.55*(nz(vec2(al*1.6,off*7.))-.5));c=mix(c,${C('#cfd6d8')},br*.85);float st=nz2(vec2(al*2.+w.x,off*14.));c*=.9+.2*st;s.alb=c;s.h=rd*.05+st*.008;s.rough=mix(.55,.35,br);s.spec=vec3(mix(.04,.25,br));}
 else if(p.m==M_B||p.m==M_METAL){float n=nz3(w*7.,p.gn),b=nz3(w*2.,p.gn);s.alb=mix(${C('#8f9499')},${C('#dfe1e1')},sat(n*.9+b*.5-.2));s.metal=.55;s.rough=.38+.2*n;s.h=n*.02+gr3(w*12.,p.gn)*.006;s.spec=vec3(.2);if(p.m==M_METAL&&p.tint>.8){s.alb=${C('#efe6d2')};s.metal=0.;}}
 else if(p.m==M_WATER){float n=nz(w.xz*.6);s.alb=${C('#8caab0')}*(.985+.03*n);s.h=grain(w.xz*14.)*.002;s.rough=.9;s.spec=vec3(.02);return;}
 else s.alb=tone_(.4);}`,
    shade: FIXN + `vec3 shade(P p,inout S s){fixN(p,s);
 if(p.m==M_WATER){float r=0.,a=hash12(gl_FragCoord.xy)*TAU;vec4 q=uShadowVP*vec4(p.w+vec3(0,.05,0),1.);q.xyz=q.xyz*.5+.5;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){for(int i=0;i<26;i++){float k=(float(i)+.5)/26.,t=a+float(i)*2.39996;r+=texture(tShadow,vec3(q.xy+vec2(cos(t),sin(t))*sqrt(k)*.02,q.z-.0008));}r/=26.;}else r=1.;
  float ao=smoothstep(-.3,1.6,shore(p.w.xz).y);vec3 c=s.alb*mix(${C('#93a9bd')},vec3(1.),mix(.0,1.,r));return safe(c*mix(.80,1.,ao),s.alb);}
 return safe(shadeBase(p,s),s.alb*.7);}`,
    haze: `vec3 haze(vec3 c,P p){if(p.m==M_WATER)c=mix(c,MIST,smoothstep(mix(5.,.8,smoothstep(.3,.55,p.V.y)),.0,toHz()));return c;}`,
    finish: `vec3 finish(vec2 uv){vec3 c=sample_(uv);vec2 v=uv-vec2(.4,.6);c*=1.02-.13*dot(v,v);return contrast(satu(c,1.04),1.10,.5);}`,
  },
});
