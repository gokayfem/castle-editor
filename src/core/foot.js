// Footprints. A building stands on one or more rectangles (cells) or on a circle. Everything that asks how far a wall is,
// which wall it is, or where on the wall a door sits goes through here, so a new outline works in every tool and style.
// A point on the outside is s = i + f: wall i, fraction f along it, counter-clockwise from the front seen from above.
import { PI, clamp, mix } from './rng.js';

/** Signed distance from a point to a building's footprint. */
export const hallD = (f, x, z) => { if (f.d) return f.d(x, z); const dx = x - f.x, dz = z - f.z, a = Math.abs(dx * f.c - dz * f.s) - f.W / 2, b = Math.abs(dx * f.s + dz * f.c) - f.D / 2; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0); };

/** One rectangle with a gabled, leaning or flat top. walls: 0 front, 1 right, 2 back, 3 left. */
function cell(h, k, { x, z, r, W, D, H, y, lean, rise }) {
  const c = Math.cos(r), s = Math.sin(r), sides = [[0, D / 2, 0, 1, 1, 0, W], [W / 2, 0, 1, 0, 0, -1, D], [0, -D / 2, 0, -1, -1, 0, W], [-W / 2, 0, -1, 0, 0, 1, D]], wp = (a, b) => [x + a * c + b * s, z - a * s + b * c];
  return { id: h.id, kind: h.kind, x, z, r, c, s, y, W, D, H, lean, rise, k, h, n: 4,
    side(i) { const q = sides[i & 3], o = wp(q[0], q[1]); return { o, nx: q[2] * c + q[3] * s, nz: -q[2] * s + q[3] * c, ux: q[4] * c + q[5] * s, uz: -q[4] * s + q[5] * c, L: q[6], rot: r + (i & 3) * PI / 2 }; },
    /** Height of the masonry at fraction f of wall i. */
    top(i, f) { i &= 3; if (!k.rise) return H; if (lean) return i === 0 ? H : i === 2 ? H + rise : H + rise * (i === 1 ? f : 1 - f); return i % 2 ? H + rise * (1 - Math.abs(f * 2 - 1)) : H; } };
}
/** Stretches of a cell's wall that no other cell covers, as fractions. */
function exposed(q, i, others) {
  const S = q.side(i); let run = [[0, 1]]; const a = [S.o[0] - S.ux * S.L / 2, S.o[1] - S.uz * S.L / 2];
  for (const o of others) { // clip the wall line against the other rectangle
    const L = (x, z) => { const dx = x - o.x, dz = z - o.z; return [dx * o.c - dz * o.s, dx * o.s + dz * o.c]; }, p = L(...a), e = L(a[0] + S.ux * S.L, a[1] + S.uz * S.L), h = [o.W / 2, o.D / 2]; let t0 = 0, t1 = 1, out = false;
    for (const k of [0, 1]) { const d = e[k] - p[k]; if (Math.abs(d) < 1e-6) { if (Math.abs(p[k]) > h[k] - .005) out = true; continue; } const u = (-h[k] - p[k]) / d, v = (h[k] - p[k]) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); }
    if (!out && t1 > t0) run = run.flatMap(([u, v]) => [[u, Math.min(v, t0)], [Math.max(u, t1), v]].filter(w => w[1] - w[0] > .02));
  } return run;
}
/** Turn a building's settings into its outline. o: {x, z, r, W, D, H, y, lean, rise, crown} */
export function footprint(h, k, o) {
  const F = cell(h, k, o), { x, z, r, W, D, H, rise } = o, wp = (a, b) => [x + a * F.c + b * F.s, z - a * F.s + b * F.c]; F.crown = o.crown || 0; F.box = F.side; F.cells = [F]; F.back = 2; F.left = 3; F.off = 0;
  F.corners = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => wp(a * W / 2, b * D / 2));
  if (k.foot === 'round') {
    const R = F.R = W / 2; F.cells = []; F.d = (a, b) => Math.hypot(a - x, b - z) - R; F.top = () => H; F.corners = Array.from({ length: 16 }, (_, i) => [x + Math.sin(i * PI / 8) * R, z + Math.cos(i * PI / 8) * R]);
    F.side = i => { const a = r + (i & 3) * PI / 2, nx = Math.sin(a), nz = Math.cos(a); return { o: [x + nx * R, z + nz * R], nx, nz, ux: nz, uz: -nx, L: R * PI / 2, rot: a, R }; };
  } else if (k.foot === 'L') { // a long wing at the back and a second one reaching forward on the right
    const a = Math.min(k.wing * (1 + ((h.w || 1) + (h.d || 1) - 2) * .25), D * .62, W * .6), p = wp(0, -D / 2 + a / 2), q = wp(W / 2 - a / 2 - .07, a / 4), up = o.rise;
    F.cells = [cell(h, k, { ...o, x: p[0], z: p[1], D: a }), cell(h, k, { ...o, x: q[0], z: q[1], r: r + PI / 2, W: D - a / 2, D: a, rise: up })]; F.off = -D / 2 + a / 2;
    const C = F.cells, seg = F.segs = C.flatMap((q, j) => [0, 1, 2, 3].flatMap(k => exposed(q, k, C.filter(w => w !== q)).map(([a, b]) => ({ j, k, a, b })))); F.n = seg.length;
    F.side = i => { const g = seg[i % seg.length], s = C[g.j].side(g.k), m = ((g.a + g.b) / 2 - .5) * s.L; return { ...s, o: [s.o[0] + s.ux * m, s.o[1] + s.uz * m], L: s.L * (g.b - g.a) }; };
    F.top = (i, f) => { const g = seg[i % seg.length]; return C[g.j].top(g.k, mix(g.a, g.b, f)); }; F.d = (a, b) => { let d = 1e9; for (const q of C) d = Math.min(d, hallD(q, a, b)); return d; };
    F.corners = C.flatMap(q => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => { const u = a * q.W / 2, v = b * q.D / 2; return [q.x + u * q.c + v * q.s, q.z - u * q.s + v * q.c]; })).filter(p => C.every(q => hallD(q, p[0], p[1]) > -.12));
  }
  /** Where s sits: position on the face pushed out by `out`, outward normal, turn, distance along the wall. */
  F.at = (s, out = 0) => { const i = Math.floor(s), f = s - i, q = F.side(i); if (F.R) { const a = r + (s - .5) * PI / 2, nx = Math.sin(a), nz = Math.cos(a); return { x: x + nx * (F.R + out), z: z + nz * (F.R + out), nx, nz, rot: a, u: f * q.L, L: q.L, i }; } const a = (f - .5) * q.L; return { x: q.o[0] + q.ux * a + q.nx * out, z: q.o[1] + q.uz * a + q.nz * out, nx: q.nx, nz: q.nz, rot: q.rot, u: f * q.L, L: q.L, i }; };
  /** Wall and fraction for a wall of cell j. */
  F.wallOf = (j, i, f) => { if (!F.segs) return i + f; let b = null; F.segs.forEach((g, n) => { if (g.j !== j || g.k !== i) return; const e = Math.max(g.a - f, f - g.b, 0); if (!b || e < b.e) b = { e, s: n + clamp((f - g.a) / (g.b - g.a), .001, .999) }; }); return b ? b.s : 0; };
  /** Openings of cell j, in that cell's own numbering. */
  F.opsOf = (j, ops) => !F.segs ? ops : ops.flatMap(o => { const i = Math.floor(o.s), g = F.segs[i]; return g?.j === j ? [{ ...o, s: g.k + mix(g.a, g.b, o.s - i) }] : []; });
  return F;
}
/** Share of footprint a that lies inside footprint b, 0..1. */
export function overlap(a, b) {
  let n = 0, m = 0; for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) { const x = (i / 6 - .5) * a.W * .96, z = (j / 6 - .5) * a.D * .96, p = a.x + x * a.c + z * a.s, q = a.z - x * a.s + z * a.c; if (a.d && a.d(p, q) > 0) continue; m++; if (hallD(b, p, q) < 0) n++; } return n / (m || 1);
}
