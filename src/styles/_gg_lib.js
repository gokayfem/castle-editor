// Shared by the arctic, bone and protea styles (37, 38, 29).
import * as K from '../kit/lib.js';
import { resample } from '../core/shapes.js';
const { M, TAU, PI, clamp, mix, smooth, rng } = K;
const f3 = x => (Math.round(x * 1000) / 1000).toFixed(3);

/** Closed rounded rectangle standing on y=0, counter-clockwise from the bottom right. foot: keep the bottom corners square. */
export function rpath(w, h, r, foot = true, n = 4) {
  const a = w / 2, P = [], arc = (x, y, s) => { for (let i = 0; i <= n; i++) { const t = (s + i / n) * PI / 2; P.push([x + Math.cos(t) * r, y + Math.sin(t) * r]); } };
  if (foot) P.push([a, 0]); else arc(a - r, r, 3); arc(a - r, h - r, 0); arc(-a + r, h - r, 1); if (foot) P.push([-a, 0]); else arc(-a + r, r, 2); return P;
}
/** Flat frame around a rounded rectangle. */
export function frame(g, w, h, t, d, o = {}) {
  const r = o.r ?? .12, foot = o.foot ?? false, I = rpath(w, h, r, foot), O = foot ? rpath(w + 2 * t, h + t, r + t * .8, true) : rpath(w + 2 * t, h + 2 * t, r + t * .8, false).map(([x, y]) => [x, y - t]);
  if (foot) { g.extrude([...O, ...[...I].reverse()], d, { bevel: o.bevel ?? .02, crease: 40 }); return; }
  g.extrude(O, d, { holes: [[...I].reverse()], bevel: o.bevel ?? .02, crease: 40 });
}
/** Straight bar between two points. */
export const bar = (g, a, b, r, seg = 5) => g.tube([a, b], r, { seg, sub: 1, capH: .1 });
/** Posts and rails along points. rails: heights as fractions. */
export function railing(g, P, h, o = {}) {
  const r = o.r ?? .022, closed = o.closed, pts = P.map(p => [p[0], p[1], p[2]]); for (const k of o.rails ?? [1, .52]) g.tube(pts.map(p => [p[0], p[1] + h * k, p[2]]), k === 1 ? r * 1.15 : r * .8, { seg: 5, sub: o.sub ?? 1, closed, cap: !closed });
  const n = P.length, e = o.every ?? 1; for (let i = 0; i < n; i += e) bar(g, [P[i][0], P[i][1] - .03, P[i][2]], [P[i][0], P[i][1] + h, P[i][2]], r * 1.1, 4);
}
/** Ladder in the xy plane, foot on the origin, +Z away from the wall. truss: a lattice back like a mast. */
export function ladder(g, h, w = .3, o = {}) {
  const r = o.r ?? .025, z = o.z ?? .12; for (const s of [-1, 1]) { g.with({ p: [s * w / 2, h / 2, z] }, q => q.box(r * 2, h, r * 3.2, { r: r * .6 })); for (let y = .5; y < h; y += 1.35) bar(g, [s * w / 2, y, z], [s * w / 2, y, -.06], r * .8, 4); }
  for (let y = .18; y < h; y += o.step ?? .19) bar(g, [-w / 2, y, z], [w / 2, y, z], r * .62, 4);
}
/** Panel box: body, lid lip and a front plate. Stands on y=0. */
export function crate(g, w, h, d, o = {}) {
  const m = o.mat ?? M.A; g.set(m, o.tint ?? .5); K.slab(g, w, h, d, [0, h / 2, 0], { r: .035, jit: 0 }); g.set(m, (o.tint ?? .5) * .6); K.slab(g, w + .03, .05, d + .03, [0, h - .02, 0], { r: .015, jit: 0 }); K.slab(g, w * .78, h * .62, .03, [0, h * .48, d / 2 + .008], { r: .012, jit: 0 });
  if (o.fan) { g.set(M.METAL, .3); g.with({ p: [0, h * .5, d / 2 + .02], r: [PI / 2, 0, 0] }, q => { q.lathe([[h * .27, 0], [h * .27, .03], [h * .22, .03], [h * .22, .005], [.01, .005]], { seg: 14, crease: 30 }); }); }
}

// ---- painted cumulus panoramas ------------------------------------------------------------------------------------
/** Clouds given as lobes on the 1400 px gallery frame: horizon at 450, home view centred on x = 12 of the 96-unit panorama. */
const HOME = [
  { l: [[270, 55, 45], [330, 35, 62], [420, 18, 84], [520, 8, 88], [620, 8, 82], [700, 18, 62], [765, 28, 42], [246, 74, 32], [460, 80, 45], [580, 72, 52], [680, 58, 50]] },
  { l: [[40, 180, 78], [112, 162, 72], [180, 172, 58], [218, 165, 30], [10, 232, 62], [82, 236, 58], [150, 232, 48], [128, 118, 26], [-60, 210, 70]] },
  { l: [[436, 188, 40], [498, 184, 50], [560, 184, 52], [622, 190, 46], [655, 205, 24], [420, 226, 38], [482, 252, 58], [560, 252, 62], [622, 255, 42], [250, 290, 38], [304, 284, 42], [360, 286, 40], [412, 292, 38], [200, 303, 26], [470, 304, 28]] },
  { l: [[738, 244, 28], [772, 270, 46], [822, 266, 42], [868, 268, 38], [702, 300, 34], [760, 306, 36], [832, 308, 30], [668, 312, 20]] },
  { l: [[1030, 316, 24], [1072, 310, 28], [1112, 313, 26], [1152, 320, 16]] },
  { l: [[1150, 128, 24], [1162, 182, 46], [1222, 178, 52], [1292, 184, 56], [1362, 188, 60], [1420, 200, 62], [1182, 244, 56], [1260, 252, 58], [1342, 258, 54], [1412, 256, 50], [1126, 262, 24], [1086, 210, 20], [1045, 188, 15], [1480, 230, 50]] },
  { l: [[1160, 392, 30], [1210, 380, 38], [1270, 377, 38], [1322, 385, 31], [1364, 388, 18], [1402, 380, 24], [1440, 384, 26]] },
  { l: [[90, 384, 28], [140, 390, 28], [200, 390, 28], [244, 396, 16]] },
];
/** GLSL: cloud(q) is the inside distance of a cumulus bank (about -1..1), lobes from the list above plus a seeded rest of the turn. */
export function cloudBank(o = {}) {
  const S = 25.3 / 1400, cl = HOME.map(c => c.l.map(([x, y, r]) => [(x - 700) * S + 12, (450 - y) * S, r * S])), R = rng(o.seed ?? 5);
  // the rest of the panorama, and a high tier for low cameras
  for (const [x0, y0, n, k] of [[33, 5.6, 9, 1.35], [40, 2.6, 6, .8], [46, 7.0, 8, 1.2], [53, 3.8, 8, 1.1], [61, 6.4, 9, 1.3], [66, 1.7, 5, .6], [70, 4.0, 8, 1.1], [78, 7.2, 9, 1.4], [82, 2.5, 6, .8], [88, 5.2, 8, 1.2], [92, 1.4, 5, .55], [3, 12.2, 9, 1.4], [16, 13.4, 8, 1.3], [29, 11.6, 9, 1.4], [43, 12.6, 8, 1.3], [57, 12, 9, 1.4], [72, 13, 8, 1.3], [86, 11.8, 9, 1.4], [10, 17.5, 8, 1.5], [34, 17, 9, 1.5], [60, 18, 8, 1.5], [82, 17.2, 9, 1.5]]) {
    const L = [], pk = R.range(.3, .7); for (let i = 0; i < n; i++) { const u = (i + .5) / n, e = u < pk ? u / pk : (1 - u) / (1 - pk), r = k * (.42 + .55 * Math.sqrt(e)) * R.range(.8, 1.15); L.push([x0 + (u - .5) * n * k * .82, y0 + e * k * R.range(.5, 1.3), r]); if (e > .35) L.push([x0 + (u - .5) * n * k * .8 + R.range(-.3, .3), y0 - k * .1, r * .9]); } cl.push(L);
  }
  // one texture-free lookup: each cloud keeps a bounding box, lobes sit in one flat table
  const flat = cl.flat(), off = []; let k = 0; for (const c of cl) { off.push(k); k += c.length; } off.push(k);
  const box = cl.map(c => { const a = Math.min(...c.map(l => l[0] - l[2])), b = Math.max(...c.map(l => l[0] + l[2])), y0 = Math.min(...c.map(l => l[1] - l[2])), y1 = Math.max(...c.map(l => l[1] + l[2])); return [(a + b) / 2, (y0 + y1) / 2, (b - a) / 2, (y1 - y0) / 2]; });
  return `
const vec3 GL_[${flat.length}]=vec3[${flat.length}](${flat.map(l => `vec3(${l.map(f3)})`)});
const vec4 GB_[${cl.length}]=vec4[${cl.length}](${box.map(b => `vec4(${b.map(f3)})`)});
const int GO_[${off.length}]=int[${off.length}](${off});
/// x: inside distance of the bank in units, y: height within the nearest cloud 0..1, z: size of that cloud
vec3 cloudB(vec2 q){vec3 o=vec3(-9.,0.,1.);for(int i=0;i<${cl.length};i++){vec4 b=GB_[i];float dx=q.x-b.x;dx-=96.*floor(dx/96.+.5);if(abs(dx)>b.z+1.6||abs(q.y-b.y)>b.w+1.6)continue;float X=b.x+dx,m=-9.;
 for(int k=GO_[i];k<GO_[i+1];k++){vec3 l=GL_[k];vec2 d=vec2(X,q.y)-l.xy;if(d.y<0.)d.y*=1.5;m=max(m,l.z-length(d));}
 if(m>o.x)o=vec3(m,sat((q.y-b.y)/b.w*.5+.5),b.w);}return o;}`;
}

/** K.turf with a flag for the shader: aux is 1 on landing rocks and 0 on the castle island. */
export function turfAux(g, land, o = {}) {
  const st = o.step ?? .34, y = o.y || ((x, z, d) => land.top(x, z, d)), A = p => land.isIslet?.(p.x ?? p[0], p.z ?? p[1]) ? 1 : 0; g.set(M.GROUND, .5, 0); g.cap(land.region(0, st), (x, z, d) => y(x, z, d ?? land.d(x, z)), { aux: A });
  const dr = o.droop ?? .2, out = o.out ?? .16, dp = o.drip ?? .5; for (const loop of land.rim(0, o.rim ?? .18, st)) { g.set(o.lipMat ?? M.GROUND, .5, 0); g.band(loop, 6, (s, j, p) => { const n = K.noise2(p.x * 1.9 + 40, p.z * 1.9 + 9), m = K.noise2(p.x * 4.1, p.z * 4.1 + 70), k = dr * (.45 + 1.0 * n + dp * Math.max(0, m - .42) * 2), w = out * (.55 + .9 * K.noise2(p.x * 2.7 + 5, p.z * 2.7 + 31)), q = [[-.12, 0], [w * .45, -.015], [w * .9, -.06 - k * .10], [w * 1.08, -.05 - k * .45], [w * .95, -.05 - k * .85], [w * .5, -.05 - k], [-.12, -k]][j]; return [q[0], y(p.x, p.z, 0) + q[1] + (j ? 0 : .01)]; }, { auxFn: (s, j, p) => A(p) }); }
}

// ---- solid shapes from distance fields: bones, buds, anything a lathe cannot turn -----------------------------------
export const sm = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }, sx = (a, b, k) => -sm(-a, -b, k);
export const sBall = (x, y, z, a, b, c, r) => Math.hypot(x - a, y - b, z - c) - r;
export const sEll = (x, y, z, a, b, c, p, q, r) => { x -= a; y -= b; z -= c; const k0 = Math.hypot(x / p, y / q, z / r), k1 = Math.hypot(x / p / p, y / q / q, z / r / r); return k1 < 1e-6 ? -Math.min(p, q, r) : k0 * (k0 - 1) / k1; };
/** Rounded cone from a to b. */
export const sCap = (x, y, z, a0, a1, a2, b0, b1, b2, r0, r1) => { const p = x - a0, q = y - a1, r = z - a2, u = b0 - a0, v = b1 - a1, w = b2 - a2, t = clamp((p * u + q * v + r * w) / (u * u + v * v + w * w)); return Math.hypot(p - u * t, q - v * t, r - w * t) - (r0 + (r1 - r0) * t); };
/** Surface nets over a regular grid. Returns plain arrays: P, N, A (0 open .. 1 deep in a hollow), I. */
export function iso(f, lo, hi, h, deep = null) {
  const nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, F = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), at = (i, j, k) => (k * ny + j) * nx + i, P = [], N = [], A = [], I = [];
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[at(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const c = new Float32Array(8), E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], e = h * .5;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { c[q] = F[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c[q] < 0) m++; } if (!m || m === 8) continue;
    let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
    x = lo[0] + (i + x / n) * h; y = lo[1] + (j + y / n) * h; z = lo[2] + (k + z / n) * h; let g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], l = Math.hypot(...g) || 1; g = g.map(v => v / l);
    id[at(i, j, k)] = P.length; P.push([x, y, z]); N.push(g); const oc = d => clamp(1 - f(x + g[0] * d, y + g[1] * d, z + g[2] * d) / d); A.push(clamp(oc(h * 2.2) * .5 + oc(h * 6) * .6 + (deep ? deep(x, y, z) : 0)));
  }
  const q4 = (s, a, b, c2, d) => { if (a < 0 || b < 0 || c2 < 0 || d < 0) return; s ? I.push(a, b, c2, a, c2, d) : I.push(a, c2, b, a, d, c2); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = F[at(i, j, k)] < 0;
    if (s !== F[at(i + 1, j, k)] < 0) q4(s, id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)]);
    if (s !== F[at(i, j + 1, k)] < 0) q4(s, id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)]);
    if (s !== F[at(i, j, k + 1)] < 0) q4(s, id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)]);
  }
  return { P, N, A, I };
}
/** Copy a mesh from iso() into the builder. */
export function put(g, m, o = {}) { const b = g.count, k = o.aux ?? 1; for (let i = 0; i < m.P.length; i++) g.v(m.P[i], m.N[i], m.P[i], m.A[i] * k); for (let i = 0; i < m.I.length; i += 3) g.tri(b + m.I[i], b + m.I[i + 1], b + m.I[i + 2]); }
/** Build once, on first use. */
export const once = fn => { let v; return () => v ??= fn(); };
