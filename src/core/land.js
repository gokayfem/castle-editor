// The ground is derived from the castle: every connected group of towers and walls gets its own island, every bridge
// that ends in open water gets a landing rock. One signed distance field drives the turf, the cliffs and the shoreline.
import { TAU, clamp, mix, smin, smax, fbm2 } from './rng.js';

export const segD = (x, z, a, b) => { const ex = b[0] - a[0], ez = b[1] - a[1], t = clamp(((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1)); return Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t); };
function hull(P) {
  if (P.length < 3) return P; P = [...P].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = Q => { const h = []; for (const p of Q) { while (h.length > 1 && c(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  return [...half(P), ...half([...P].reverse())];
}
const hullD = (H, x, z) => {
  if (H.length === 1) return Math.hypot(x - H[0][0], z - H[0][1]); if (H.length === 2) return segD(x, z, H[0], H[1]);
  let d = 1e9, inside = true; for (let i = 0; i < H.length; i++) { const a = H[i], b = H[(i + 1) % H.length]; d = Math.min(d, segD(x, z, a, b)); if ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]) < 0) inside = false; }
  return inside ? -d : d;
};
/** Groups of towers connected by walls. */
export function components(state) {
  const id = new Map(state.towers.map(t => [t.id, t.id])), find = x => id.get(x) === x ? x : find(id.get(x));
  for (const w of state.walls) if (id.has(w.a) && id.has(w.b)) id.set(find(w.a), find(w.b));
  const g = new Map(); for (const t of state.towers) { const r = find(t.id); (g.get(r) || g.set(r, []).get(r)).push(t); } return [...g.values()];
}

/**
 * cfg: {tm: turf beyond a tower, wm: turf beyond a wall centreline, wob, wf, water, islet:[along,across], rough}
 * ext: {halls, hallD, lifts:[{e, d(x,z)}]} buildings to carry, and footprints that stand above the turf
 */
export function makeLand(state, cfg = {}, tr, ext = {}) {
  const tm = cfg.tm ?? 1.95, wm = cfg.wm ?? 2.35, wob = cfg.wob ?? .45, wf = cfg.wf ?? .34, water = cfg.water ?? -2.3, rough = cfg.rough ?? .09, halls = ext.halls || [], pieces = ext.pieces || [], cuts = pieces.filter(p => p.kind === 'cove'), more = pieces.filter(p => p.kind !== 'cove'), hallD = ext.hallD, lifts = [...(ext.lifts || [])];
  const C = components(state).map(c => {
    const mx = c.reduce((a, t) => a + t.x, 0) / c.length, mz = c.reduce((a, t) => a + t.z, 0) / c.length;
    const k = c.length > 1 ? (cfg.reach ?? .8) : 0;
    return { h: hull(c.map(t => [t.x, t.z])), t: c.map(t => {
      const l = Math.hypot(t.x - mx, t.z - mz) || 1;
      return [t.x + (t.x - mx) / l * k, t.z + (t.z - mz) / l * k - (cfg.back ?? .45), tr(t)];
    }) };
  }), islets = [], hm = cfg.hm ?? 1.55;
  // Outside the enclosing disc plus the blending radius, a footprint cannot
  // change the running smooth minimum. Preserve the original evaluation order.
  const buildings = halls.map(h => ({ h, radius: Math.hypot(h.W, h.D) / 2 + 1e-6 }));
  function buildingsD(x, z, d, margin, blend) {
    for (const { h, radius } of buildings) {
      const reach = d + margin + blend + radius;
      if (Math.abs(x - h.x) > reach || Math.abs(z - h.z) > reach) continue;
      const q = hallD(h, x, z) - margin;
      d = blend ? smin(d, q, blend) : Math.min(d, q);
    }
    return d;
  }
  // The oval distance is (k - 1) times a length between its two
  // semi-axes. Outside the ellipse this gives a safe lower bound.
  const additions = more.map(p => ({
    p, radius: Math.max(p.a, p.b) + (p.e > 0 ? 1.1 : 0) + 1.7 + 1e-6,
    slope: Math.min(p.a, p.b) / Math.max(p.a, p.b)
  }));
  const main = (x, z) => {
    let d = 1e9;
    for (const c of C) {
      let q = hullD(c.h, x, z) - wm;
      for (const t of c.t) {
        const dx = x - t[0], dz = z - t[1], reach = q + t[2] + tm + 1.6 + 1e-6;
        if (Math.abs(dx) <= reach && Math.abs(dz) <= reach) q = smin(q, Math.hypot(dx, dz) - t[2] - tm, 1.6);
      }
      d = smin(d, q, 1);
    }
    d = buildingsD(x, z, d, hm, 1.7);
    for (const { p, radius, slope } of additions) {
      if (Math.max(Math.abs(x - p.x), Math.abs(z - p.z)) * slope > d + radius) continue;
      d = smin(d, p.d(x, z) - (p.e > 0 ? 1.1 : 0), 1.7);
    }
    if (cuts.length && d < 2) {
      let q = d;
      for (const p of cuts) q = smax(q, -p.d(x, z), 1);
      if (q > d) d = Math.max(d, Math.min(q, stone(x, z)));
    }
    return d;
  };
  // a cove never undermines masonry: it stops at a ledge around every tower, wall and building
  const T0 = new Map(state.towers.map(t => [t.id, t])), lines = state.walls.map(w => [T0.get(w.a), T0.get(w.b)]).filter(w => w[0] && w[1]), stone = (x, z) => { let d = 1e9; for (const t of state.towers) d = smin(d, Math.hypot(x - t.x, z - t.z) - tr(t) - .75, .5); for (const [a, b] of lines) d = smin(d, segD(x, z, [a.x, a.z], [b.x, b.z]) - 1.5, .5); return buildingsD(x, z, d, .75, .5); };
  const wobble = (x, z) => fbm2(x * wf + 7, z * wf + 3, 3) * 2 * wob;
  const isl = (x, z) => { let d = 1e9; for (const s of islets) d = Math.min(d, isl1(s, x, z)); return d; }, isl1 = (s, x, z) => { const dx = x - s.x, dz = z - s.z, a = dx * s.dx + dz * s.dz, b = dx * s.dz - dz * s.dx, qx = Math.abs(a) - s.a + s.r, qz = Math.abs(b) - s.b + s.r; return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - s.r; };
  let ter = null, lastX, lastZ, lastD;
  // Terrain normals and all height bands ask about the same point in succession.
  function distance(x, z) {
    if (x === lastX && z === lastZ) return lastD;
    const w = wobble(x, z);
    lastX = x; lastZ = z;
    return lastD = Math.min(main(x, z) + w, islets.length ? isl(x, z) + w * .55 : 1e9);
  }
  const L = surface({
    cfg, water, islets, comps: C, e: 0,
    /** Distance to masonry (towers, buildings and wall lines), for keeping plants off the stonework. */
    foot(x, z) {
      let d = 1e9;
      for (const t of state.towers) d = Math.min(d, Math.hypot(x - t.x, z - t.z) - tr(t) * 1.15);
      d = buildingsD(x, z, d, .06, 0);
      for (const [a, b] of lines) d = Math.min(d, segD(x, z, [a.x, a.z], [b.x, b.z]) - .75);
      for (const t of L.terraces()) d = Math.min(d, Math.abs(t.d(x, z)) - .3);
      return d;
    },
    dMain: (x, z) => main(x, z) + wobble(x, z),
    /** Signed distance to the turf edge, negative on land. */
    d: distance,
    isIslet: (x, z) => islets.length > 0 && isl(x, z) < main(x, z),
    /** Raised ground, highest first. Each one is a small land of its own: turf on top, cliff around it. */
    terraces() {
      if (ter) return ter;
      const levels = [...new Set(lifts.map(l => l.e))].sort((a, b) => b - a);
      // All terrace grids use the island origin. Reuse the coast and noise at
      // identical grid points, keeping doubles until the final Float32 write.
      const grids = new Map();
      function sharedGrid(k, x0, z0, nx, nz, st) {
        if (grids.has(k)) return grids.get(k);
        const coast = new Float64Array(nx * nz), noise = new Float64Array(nx * nz);
        for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
          const x = x0 + i * st, z = z0 + j * st, index = j * nx + i;
          coast[index] = L.d(x, z) + .34;
          noise[index] = wobble(x * 1.7, z * 1.7) * .28;
        }
        if (grids.size >= 2) grids.delete(grids.keys().next().value);
        const grid = { coast, noise };
        grids.set(k, grid);
        return grid;
      }
      ter = levels.map(e => {
        const on = lifts.filter(l => l.e >= e - .01).map(l => {
          const inset = .34 * levels.filter(level => level >= e - .01 && level < l.e - .01).length;
          return { d: l.d, inset, x: l.x ?? 0, z: l.z ?? 0, slope: l.slope ?? 1,
            reach: (l.radius ?? Infinity) + .72 + inset + .9 + 1e-6 };
        });
        function band(x, z) {
          let q = 1e9;
          for (const l of on) {
            if (Math.max(Math.abs(x - l.x), Math.abs(z - l.z)) * l.slope > q + l.reach) continue;
            q = smin(q, l.d(x, z) - .72 - l.inset, .9);
          }
          return q;
        }
        const T = surface({
          cfg, e, water: -e, islets: [], paths: [], comps: [], foot: L.foot, isIslet: L.isIslet,
          d: (x, z) => Math.max(band(x, z) + wobble(x * 1.7, z * 1.7) * .28, L.d(x, z) + .34),
          bounds: p => L.bounds(p),
          sampleGrid(k, x0, z0, nx, nz, st) {
            const { coast, noise } = sharedGrid(k, x0, z0, nx, nz, st);
            return (x, z, index) => Math.max(band(x, z) + noise[index], coast[index]);
          }
        });
        T.dMain = T.d;
        T.top = (x, z, d = T.d(x, z)) => {
          const k = clamp(-d / .9);
          return -.07 * (1 - k) ** 2 + .02 * k + fbm2(x * .8, z * .8, 2) * rough * 1.2 * k;
        };
        T.lift = () => 0;
        T.terraces = () => [];
        T.height = (x, z) => T.top(x, z);
        return T;
      });
      return ter;
    },
    /** Elevation of the ground here: 0 on the main turf, higher on a terrace. */
    lift(x, z) { for (const t of L.terraces()) if (t.d(x, z) < 0) return t.e; return 0; },
    /** Height of the turf without terraces (for the main sheet of ground). */
    low: (x, z, d = L.d(x, z)) => { const e = clamp(-d / 1.3); const h = -.1 * (1 - e) ** 2 + (cfg.dome ?? .05) * e + fbm2(x * .8, z * .8, 2) * rough * 2 * e; let q = 9; for (const p of L.paths) q = Math.min(q, segD(x, z, p[0], p[1]) - p[2]); return q > .7 ? h : mix(-.05, h, clamp(q / .7)); }, paths: [],
    top: (x, z, d) => { for (const t of L.terraces()) { const q = t.d(x, z); if (q < 0) return t.e + t.top(x, z, q); } return L.low(x, z, d); },
    height(x, z) { const d = L.d(x, z); return d < 0 ? L.top(x, z, d) : water - 1; },
    addIslet(x, z, dx, dz, w, e = 0) { lastX = undefined; L._f = null; ter = null; const s = cfg.islet || [2.3, 2.15], q = { x: x + dx * s[0] * .72, z: z + dz * s[0] * .72, dx, dz, a: s[0], b: Math.max(s[1], w * .75), r: Math.min(...s) * .72 }; islets.push(q); if (e > 0) lifts.push({ e, d: (X, Z) => isl1(q, X, Z) + 1.1 }); },
    /** Everything that stands on the ground, as circles [x, z, radius]. */
    discs() { return [...state.towers.map(t => [t.x, t.z, tr(t) + tm + 1.2]), ...halls.map(h => [h.x, h.z, Math.hypot(h.W, h.D) / 2 + hm + 1]), ...more.map(s => [s.x, s.z, Math.max(s.a, s.b) + (s.e > 0 ? 2.2 : 1)]), ...islets.map(s => [s.x, s.z, Math.max(s.a, s.b) + .8])]; },
    bounds(p = 0) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z, q] of L.discs()) { const r = q + p; a = Math.min(a, x - r); b = Math.min(b, z - r); c = Math.max(c, x + r); d = Math.max(d, z + r); } return a > c ? [-1, -1, 1, 1] : [a, b, c, d]; },
  });
  return L;
}
/** Adds meshing helpers to anything with d(x,z) and bounds(pad). */
function surface(L) {
  return Object.assign(L, {
    _f: null,
    field(p, st) {
      const k = p + '/' + st;
      if (L._f?.k === k) return L._f;
      const [x0, z0, x1, z1] = L.bounds(p), nx = Math.ceil((x1 - x0) / st) + 1, nz = Math.ceil((z1 - z0) / st) + 1;
      const F = new Float32Array(nx * nz), sample = L.sampleGrid?.(k, x0, z0, nx, nz, st) || L.d;
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
        const index = j * nx + i;
        F[index] = sample(x0 + i * st, z0 + j * st, index);
      }
      return L._f = { k, x0, z0, nx, nz, st, F };
    },
    /** Marching-squares fill of {d < off}: points, triangles (facing up) and closed boundary loops (land on the left). */
    region(off = 0, st = .34, pad = 0, rimOnly = false) {
      const { x0, z0, nx, nz, F } = L.field(Math.max(pad, off + .4), st), V = new Map(), P = [], T = [], next = new Map();
      const node = i => { let q = V.get(i); if (q === undefined) { V.set(i, q = P.length); P.push([x0 + (i % nx) * st, z0 + Math.floor(i / nx) * st, F[i] - off]); } return q; };
      const edge = (a, b) => { if (a > b) [a, b] = [b, a]; const k = a + ':' + b; let q = V.get(k); if (q === undefined) { const t = clamp((off - F[a]) / (F[b] - F[a]), .02, .98), ax = a % nx, az = Math.floor(a / nx), bx = b % nx, bz = Math.floor(b / nx); V.set(k, q = P.length); P.push([x0 + mix(ax, bx, t) * st, z0 + mix(az, bz, t) * st, 0]); } return q; };
      for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const v = j * nx + i;
        if (F[v] >= off && F[v + 1] >= off && F[v + nx] >= off && F[v + nx + 1] >= off) continue;
        if (rimOnly && F[v] < off && F[v + 1] < off && F[v + nx] < off && F[v + nx + 1] < off) continue;
        const c = [j * nx + i, (j + 1) * nx + i, (j + 1) * nx + i + 1, j * nx + i + 1], s = c.map(q => F[q] < off); if (!s.some(Boolean)) continue; // ccw seen from above (+y): x right, z toward viewer
        const poly = []; const cut = []; for (let k = 0; k < 4; k++) { const a = c[k], b = c[(k + 1) % 4]; if (!rimOnly && s[k]) poly.push(node(a)); if (s[k] !== s[(k + 1) % 4]) { const e = edge(a, b); if (!rimOnly) poly.push(e); cut.push([e, s[k]]); } }
        for (let k = 1; k < poly.length - 1; k++) T.push(poly[0], poly[k], poly[k + 1]);
        if (cut.length === 2) { const ex = cut.find(q => q[1])[0], en = cut.find(q => !q[1])[0]; next.set(ex, en); } else if (cut.length === 4) { for (let k = 0; k < 4; k++) if (cut[k][1]) next.set(cut[k][0], cut[(k + 1) % 4][0]); }
      }
      const loops = [], seen = new Set(); for (const s of next.keys()) { if (seen.has(s)) continue; const l = []; let q = s; while (q !== undefined && !seen.has(q)) { seen.add(q); l.push(P[q]); q = next.get(q); } if (l.length > 8) loops.push(l); }
      return { P, T, loops };
    },
    /** Evenly spaced loop points {x,z,nx,nz,s,L}, normals pointing out to sea. */
    rim(off = 0, step = .3, st = .34) {
      return L.region(off, st, 0, true).loops.map(l => {
        const n = l.length, D = [0]; for (let i = 0; i < n; i++) { const a = l[i], b = l[(i + 1) % n]; D.push(D[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
        const tot = D[n], m = Math.max(12, Math.round(tot / step)), O = []; let k = 0;
        for (let i = 0; i < m; i++) { const s = i / m * tot; while (D[k + 1] < s) k++; const t = (s - D[k]) / (D[k + 1] - D[k] || 1), a = l[k], b = l[(k + 1) % n]; O.push({ x: mix(a[0], b[0], t), z: mix(a[1], b[1], t), s }); }
        for (let q = 0; q < 2; q++) { const c = O.map(o => [o.x, o.z]); O.forEach((o, i) => { const a = c[(i + m - 1) % m], b = c[(i + 1) % m]; o.x = c[i][0] * .5 + (a[0] + b[0]) * .25; o.z = c[i][1] * .5 + (a[1] + b[1]) * .25; }); }
        O.forEach((o, i) => { const a = O[(i + m - 1) % m], b = O[(i + 1) % m], tx = b.x - a.x, tz = b.z - a.z, q = Math.hypot(tx, tz) || 1; o.nx = -tz / q; o.nz = tx / q; });
        const o = O[0], e = .15; if (L.d(o.x + o.nx * e, o.z + o.nz * e) < L.d(o.x - o.nx * e, o.z - o.nz * e)) O.forEach(p => { p.nx *= -1; p.nz *= -1; }); O.len = tot; return O;
      });
    },
  });
}
