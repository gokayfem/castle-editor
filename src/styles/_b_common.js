// Helpers for the tabletop styles (3, 8, 12, 19): ribbons that follow the shoreline, quilled curls, cut-out shapes.
import * as K from '../kit/lib.js';
const { TAU, PI, clamp, mix, rng } = K;

/** Flat slab following the island outline at an offset. lobe(s,p) pushes the edge in and out. */
export function plate(g, land, off, y0, y1, o = {}) {
  const reg = land.region(off, o.st ?? .4); g.cap(reg, () => y1); const r = Math.min(o.r ?? .03, (y1 - y0) / 2), lobe = o.lobe || (() => 0);
  for (const loop of land.rim(off, o.step ?? .25, o.st ?? .4)) { const n = loop.length, L = loop.len, W = lobe; g.band(loop, 5, (s, j, p, i) => { const q = W(s, p, L); return [[-.15, y1 + .002], [q - r, y1 + .002], [q, y1 - r], [q, y0 + r], [q - r * .5, y0], [-.1, y0]][j]; }, { vy: true }); }
}
/** Standing strip of sheet material with real thickness. top(s,p,L) -> y, wob(s,p,L) -> extra offset, lean pushes the top out. */
export function ribbon(g, land, off, o = {}) {
  const th = o.th ?? .06, wob = o.wob || (() => 0), lean = o.lean ?? 0, base = typeof o.y0 === 'function' ? o.y0 : () => o.y0;
  for (const loop of land.rim(off, o.step ?? .14, o.st ?? .4)) {
    const n = loop.length, L = loop.len, A = loop.map(p => wob(p.s, p, L)), T = loop.map(p => o.top(p.s, p, L)), B = loop.map(p => base(p.s, p, L)), rows = [[0, 0, 0], [0, .5, 0], [0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 2], [1, 0, 2]], b0 = g.count, w = n + 1;
    for (const [inn, h, face] of rows) for (let i = 0; i <= n; i++) {
      const k = i % n, p = loop[k], a = A[k] - inn * th + lean * h, y = B[k] + (T[k] - B[k]) * h, da = (A[(k + 1) % n] - A[(k + n - 1) % n]) / (2 * L / n), dt = (T[(k + 1) % n] - T[(k + n - 1) % n]) / (2 * L / n), tx = p.nz, tz = -p.nx, nl = Math.hypot(1, da), sg = face === 2 ? -1 : 1;
      // loop runs along (-nz, nx) or its reverse; find which so slopes tilt the right way
      const q = loop[(k + 1) % n], dir = (q.x - p.x) * tx + (q.z - p.z) * tz > 0 ? 1 : -1, N = face === 1 ? [-tx * dir * dt, 1, -tz * dir * dt] : [sg * (p.nx - tx * dir * da) / nl, face === 0 ? .06 : 0, sg * (p.nz - tz * dir * da) / nl], l = Math.hypot(...N);
      g.v([p.x + p.nx * a, y, p.z + p.nz * a], N.map(v => v / l), [i === n ? L : p.s, y, inn], o.auxFn ? o.auxFn(h, inn) : undefined);
    }
    const P = g.P.a, chk = (a, b, c, r) => { const v = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], A0 = v(a), B0 = v(b), C0 = v(c), e = [0, 1, 2].map(k => B0[k] - A0[k]), f = [0, 1, 2].map(k => C0[k] - A0[k]); return (e[1] * f[2] - e[2] * f[1]) * g.N.a[a * 3] + (e[2] * f[0] - e[0] * f[2]) * g.N.a[a * 3 + 1] + (e[0] * f[1] - e[1] * f[0]) * g.N.a[a * 3 + 2]; };
    for (const r of [0, 1, 3, 5]) { const a0 = b0 + r * w, fl = chk(a0, a0 + 1, a0 + w + 1) < 0 !== g.flip; for (let i = 0; i < n; i++) { const a = a0 + i; fl ? g.quad(a, a + w, a + w + 1, a + 1) : g.quad(a, a + 1, a + w + 1, a + w); } }
  }
}
/** Periodic wave along a closed loop: n whole cycles nearest to the wanted wavelength. */
export const wave = (s, L, w, ph = 0) => { const n = Math.max(1, Math.round(L / w)); return Math.sin(s / L * TAU * n + ph); };
/** Spiral path in XY: rises from the origin along +x and curls over. */
export function curlPath(r, turns = 1.35, o = {}) {
  const P = [], n = o.n ?? 26, run = o.run ?? r * 2.6; for (let i = 0; i <= 7; i++) { const t = i / 8; P.push([-run * (1 - t), (o.h ?? r) * (t * t * (3 - 2 * t)) * .55 + (o.y0 ?? 0)]); }
  const y = (o.h ?? r) * .55 + (o.y0 ?? 0), cy = y + r; for (let i = 0; i <= n; i++) { const t = i / n, a = -PI / 2 + t * turns * TAU, q = r * (1 - t * (o.shrink ?? .78)); P.push([Math.cos(a) * q, cy + Math.sin(a) * q]); } return P;
}
/** Fir tree silhouette, half outline mirrored. */
export function firOutline(h, w, tiers = 4, trunk = .16) { const R = [[w * .09, 0], [w * .09, h * trunk]]; for (let i = 0; i < tiers; i++) { const y0 = mix(h * trunk, h, i / tiers * .88), y1 = mix(h * trunk, h, (i + 1) / tiers * .88), a = w * .5 * (1 - i / tiers * .72), b = a * .5; R.push([a, y0 - h * .012], [i === tiers - 1 ? 0 : b, i === tiers - 1 ? h : y1]); } const L = R.slice(0, -1).reverse().map(p => [-p[0], p[1]]); return [...R, ...L]; }
/** Card folded around the shore: flat panels between creases. */
export function folded(g, land, off, y0, y1, o = {}) {
  const R = rng(o.seed ?? 4); for (const loop of land.rim(off, .2)) { const V = []; let s = 0; while (s < loop.len - (o.min ?? 1) * .6) { const p = loop[Math.floor(s / loop.len * loop.length) % loop.length], f = (o.flare ?? .45) * R.range(.6, 1.3), sh = R.range(-.25, .25); V.push([[p.x, y0, p.z], [p.x + p.nx * f - p.nz * sh, y1, p.z + p.nz * f + p.nx * sh]]); s += R.range(o.min ?? 1, o.max ?? 2); }
    const n = V.length; for (let i = 0; i < n; i++) { const [a, d] = V[i], [b, c] = V[(i + 1) % n], N = (p, q, r) => { const u = [0, 1, 2].map(k => q[k] - p[k]), v = [0, 1, 2].map(k => r[k] - p[k]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) || 1; return m.map(x => x / l); }; const pr = loop[0], ref = [a[0] + b[0] - V[0][0][0] * 0, 0, 0]; g.tint = o.tint ? o.tint(R) : g.tint;
      const put = (p, q, r) => { let m = N(p, q, r); const cx = (p[0] + q[0] + r[0]) / 3, cz = (p[2] + q[2] + r[2]) / 3, e = .1; if (land.d(cx + m[0] * e, cz + m[2] * e) < land.d(cx - m[0] * e, cz - m[2] * e)) { m = m.map(x => -x); [q, r] = [r, q]; } const k = g.count; for (const z of [p, q, r]) g.v(z, m, z); g.tri(k, k + 1, k + 2); };
      if (i % 2) { put(a, b, c); put(a, c, d); } else { put(a, b, d); put(b, c, d); } } }
}
/** Direction from the middle of a tower's own island to the tower. */
export function outward(c, t) { const g = c.land.comps.find(q => q.t.some(p => Math.hypot(p[0] - t.x, p[1] - t.z) < 1.6)); const T = c.plan.s.towers, near = T.filter(q => g && g.t.some(p => Math.hypot(p[0] - q.x, p[1] - q.z) < 1.6)), mx = near.reduce((a, q) => a + q.x, 0) / (near.length || 1), mz = near.reduce((a, q) => a + q.z, 0) / (near.length || 1), l = Math.hypot(t.x - mx, t.z - mz); return l < .1 ? [-.7, -.7] : [(t.x - mx) / l, (t.z - mz) / l]; }
/** Works around shadeBase's pow() of a slightly negative base when a surface faces the camera exactly. */
export const FIXN = `void fixN(P p,inout S s){if(dot(s.n,p.V)>.9985)s.n=normalize(s.n+.07*vec3(p.V.z,0.,-p.V.x));if(dot(p.gn,p.V)>.9985)s.ao*=1.;}
vec3 safe(vec3 c,vec3 f){return any(isnan(c))||any(isinf(c))?f:c;}
`;
/**
 * Runs fn with the island's distance field sampled once: every outline, fill and slope inside reads the same grid.
 * pad: how far out to sea the grid must reach, st: cell size. A terrace only samples the box it stands in.
 */
export function oneGrid(c, pad, st, fn) {
  const { land } = c, L = c.raised === undefined ? c.plan.land : land, d0 = L.d, { d, region, rim } = land, field = L.field; let [x0, z0, x1, z1] = L.bounds(pad);
  if (c.raised !== undefined) { const s = st * 4, m = pad + s, b = [1e9, 1e9, -1e9, -1e9]; for (let z = z0; z < z1 + s; z += s) for (let x = x0; x < x1 + s; x += s) if (d0(x, z) < m) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], z); } if (b[0] > b[2]) return; x0 = b[0] - s; z0 = b[1] - s; x1 = b[2] + s; z1 = b[3] + s; }
  const nx = Math.ceil((x1 - x0) / st) + 1, nz = Math.ceil((z1 - z0) / st) + 1, F = new Float32Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) F[j * nx + i] = d0(x0 + i * st, z0 + j * st);
  const grid = { k: '', x0, z0, nx, nz, st, F }, near = (x, z) => { const u = (x - x0) / st, v = (z - z0) / st, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i > nx - 2 || j > nz - 2) return d0(x, z); const a = u - i, q = j * nx + i; return mix(mix(F[q], F[q + 1], a), mix(F[q + nx], F[q + nx + 1], a), v - j); };
  L.field = () => grid; land.d = near; land.region = off => region(off, st); land.rim = (off, step) => rim(off, step, st);
  try { fn(); } finally { Object.assign(land, { d, region, rim }); L.field = field; }
}
