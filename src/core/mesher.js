// Carve mesher. Masonry is a signed distance field in (u along, v up, w depth) space, meshed with surface nets on a
// non-uniform grid that is refined around openings, then bent onto the wall line or the tower drum.
// Carving is therefore a real subtraction with a rounded lip, on flat and curved hosts alike, and is fast enough
// (a few ms) to re-run on every pointer move.
import { smax } from './rng.js';
import { sdPoly, outline } from './shapes.js';

/** Grid lines on [a,b]: coarse step, finer inside the given spans. */
function lines(a, b, step, spans) {
  const cuts = [a, b]; for (const [s, e] of spans) { if (s > a && s < b) cuts.push(s); if (e > a && e < b) cuts.push(e); }
  cuts.sort((x, y) => x - y); const out = [a];
  for (let i = 1; i < cuts.length; i++) {
    const s = cuts[i - 1], e = cuts[i]; if (e - s < 1e-4) continue; const m = (s + e) / 2; let st = step;
    for (const [p, q, f] of spans) if (m > p && m < q) st = Math.min(st, f);
    const n = Math.max(1, Math.ceil((e - s) / st)); for (let k = 1; k <= n; k++) out.push(s + (e - s) * k / n);
  }
  return out;
}

/**
 * spec: { u0,u1, v0,v1, w0,w1, wrap, step, vstep, fine, round, openings:[{u,v,w,h,shape}], extra(u,v,w,d)->d, spansU, spansV,
 *         map(u,v,w)->[x,y,z], loc?(u,v,w) }
 */
export function carve(g, spec) {
  const { u0, u1, v0, v1, w0, w1, wrap, map } = spec, r = spec.round ?? .06, fine = spec.fine ?? .07, step = spec.step ?? .4, vstep = spec.vstep ?? step;
  const pad = r + .12;
  const ops = (spec.openings || []).map(o => ({ ...o, poly: outline(o.shape, o.w, o.h, 16), r: o.round ?? r, x0: o.u - o.w / 2 - pad, x1: o.u + o.w / 2 + pad, y0: o.v - pad, y1: o.v + o.h + pad }));
  for (const o of ops) {
    o.left = Math.min(...o.poly.map(p => p[0]));
    o.right = Math.max(...o.poly.map(p => p[0]));
    o.bottom = Math.min(...o.poly.map(p => p[1]));
    o.top = Math.max(...o.poly.map(p => p[1]));
  }
  const spU = [...(spec.spansU || [])], spV = [...(spec.spansV || [])], L = u1 - u0;
  for (const o of ops) { spU.push([o.x0, o.x1, fine]); spV.push([o.y0, o.y1, fine]); if (wrap) { spU.push([o.x0 - L, o.x1 - L, fine]); spU.push([o.x0 + L, o.x1 + L, fine]); } }
  const e = r + .05; spV.push([v1 - r * 2, v1 + e, fine]);
  if (!wrap) { spU.push([u0 - e, u0 + r * 2, fine], [u1 - r * 2, u1 + e, fine]); }
  const U = wrap ? lines(u0, u1, step, spU) : lines(u0 - e, u1 + e, step, spU), Vv = lines(v0, v1 + e, vstep, spV);
  const th = w1 - w0, W = [w0 - e, w0 - e * .3, w0 + r * .7, w0 + Math.min(r * 2, th * .4), (w0 + w1) / 2, w1 - Math.min(r * 2, th * .4), w1 - r * .7, w1 + e * .3, w1 + e];
  const nu = wrap ? U.length - 1 : U.length, nv = Vv.length, nw = W.length, uc = (u0 + u1) / 2, hu = L / 2, wc = (w0 + w1) / 2, hw = th / 2;

  const body = (u, v, w) => { // rounded slab, open at the foot
    const qx = wrap ? -1e3 : Math.abs(u - uc) - hu + r, qy = v - v1 + r, qz = Math.abs(w - wc) - hw + r;
    const ax = Math.max(qx, 0), ay = Math.max(qy, 0), az = Math.max(qz, 0);
    let d = Math.sqrt(ax * ax + ay * ay + az * az) + Math.min(Math.max(qx, qy, qz), 0) - r;
    if (spec.extra) d = spec.extra(u, v, w, d);
    return d;
  };
  // Projected vertices move off the grid. Index openings in wall coordinates
  // and keep the exact inclusion test below, including the wrapped seam.
  const cols = Math.ceil(L), rows = Math.ceil(v1 - v0);
  const bins = ops.length >= 3 && cols * rows <= 8192 && cols > 0 && rows > 0
    ? Array.from({ length: cols * rows }, () => []) : null;
  if (bins) for (const o of ops) {
    const low = Math.max(0, Math.floor(o.y0 - .300001 - v0));
    const high = Math.min(rows - 1, Math.floor(o.y1 + .300001 - v0));
    for (let i = 0; i < cols; i++) {
      let dx = u0 + i + .5 - o.u;
      if (wrap) dx -= Math.round(dx / L) * L;
      if (Math.abs(dx) > o.w / 2 + pad + .800001) continue;
      for (let j = low; j <= high; j++) bins[j * cols + i].push(o);
    }
  }
  const F = (u, v, w) => {
    let d = body(u, v, w);
    let nearby = ops;
    if (bins) {
      const i = Math.floor(u - u0), j = Math.floor(v - v0);
      if (i >= 0 && i < cols && j >= 0 && j < rows) nearby = bins[j * cols + i];
    }
    for (const o of nearby) {
      let x = u - o.u; if (wrap) { x -= Math.round(x / L) * L; }
      if (Math.abs(x) > o.w / 2 + pad + .3 || v < o.v - pad - .3 || v > o.v + o.h + pad + .3) continue;
      const splay = o.splay ? 1 + o.splay * (w - w0) / th : 1;
      const px = x / splay, py = v - o.v;
      // Outside the outline's bounding box we can bound the contribution
      // to the smooth maximum without walking every polygon edge.
      const gap = Math.max(o.left - px, px - o.right, o.bottom - py, py - o.top);
      if (gap > 0 && gap + d > o.r * 2 + 1e-6) continue;
      let c = -sdPoly(o.poly, px, py);
      if (o.depth) c = Math.min(c, w - (w1 - o.depth)); // blind niche
      d = smax(d, c, o.r * 2);
    }
    return d;
  };
  const N = nu * nv * nw, f = new Float32Array(N), at = (i, j, k) => (k * nv + j) * nu + i;
  for (let k = 0; k < nw; k++) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) f[at(i, j, k)] = F(U[i], Vv[j], W[k]);
  const cu = wrap ? nu : nu - 1, idx = new Int32Array(cu * (nv - 1) * (nw - 1)).fill(-1), ci = (i, j, k) => (k * (nv - 1) + j) * cu + i;
  const C = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], c8 = new Float32Array(8), H = 2e-3, last = new Map();
  for (let k = 0; k < nw - 1; k++) for (let j = 0; j < nv - 1; j++) for (let i = 0; i < cu; i++) {
    let m = 0; const i1 = wrap ? (i + 1) % nu : i + 1;
    for (let q = 0; q < 8; q++) { const x = f[at(q & 1 ? i1 : i, j + (q >> 1 & 1), k + (q >> 2))]; c8[q] = x; if (x < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (const [a, b] of C) { const p = m >> a & 1, q = m >> b & 1; if (p === q) continue; const t = c8[a] / (c8[a] - c8[b]); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
    const ua = U[i], ub = U[i + 1]; let u = ua + (ub - ua) * sx / n, v = Vv[j] + (Vv[j + 1] - Vv[j]) * sy / n, w = W[k] + (W[k + 1] - W[k]) * sz / n, gx, gy, gz;
    for (let it = 0; it < 3; it++) { // project to the exact surface, keep the gradient as the normal
      const d = it < 2 ? F(u, v, w) : 0; gx = (F(u + H, v, w) - F(u - H, v, w)) / (2 * H); gy = (F(u, v + H, w) - F(u, v - H, w)) / (2 * H); gz = (F(u, v, w + H) - F(u, v, w - H)) / (2 * H);
      const l2 = gx * gx + gy * gy + gz * gz || 1; if (it === 2) break; const s = Math.max(-.1, Math.min(.1, d / l2)); u -= gx * s; v -= gy * s; w -= gz * s; if (v < v0) v = v0;
    }
    // bend into place: push two tangents through the map
    const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
    const ax = Math.abs(gx) < .7 ? 1 : 0, t1 = norm3(cr(ax ? [1, 0, 0] : [0, 1, 0], [gx, gy, gz])), t2 = cr([gx, gy, gz], t1), E = 2e-3;
    const p = map(u, v, w), a = map(u + t1[0] * E, v + t1[1] * E, w + t1[2] * E), b = map(u + t2[0] * E, v + t2[1] * E, w + t2[2] * E);
    const nn = norm3(cr([a[0] - p[0], a[1] - p[1], a[2] - p[2]], [b[0] - p[0], b[1] - p[1], b[2] - p[2]]));
    // aux: how far into the thickness we are, darkens reveals and interiors
    const depth = Math.min(1, Math.max(0, (w1 - w) / th));
    const id = idx[ci(i, j, k)] = g.v(p, nn, spec.loc ? spec.loc(u, v, w) : [u, v, w], spec.aux ? spec.aux(u, v, w, depth) : depth); if (wrap && i === cu - 1) last.set(id, [u - L, v, w]);
  }
  // on a closed ring the last column meets the first: those quads get their own texture coordinates, so no seam shows
  const twins = new Map(), tw = (i, id) => { if (!wrap || i !== 0 || id < 0) return id; let t = twins.get(id); if (t === undefined) { const q = last.get(id); twins.set(id, t = g.twin(id, spec.loc ? spec.loc(q[0], q[1], q[2]) : q)); } return t; };
  const emit = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? g.quad(a, b, c, d) : g.quad(a, d, c, b); };
  const P = i => wrap ? (i + cu) % cu : i;
  for (let k = 0; k < nw; k++) for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const s = f[at(i, j, k)] < 0;
    if ((wrap || i < nu - 1) && j > 0 && k > 0 && j < nv - 1 && k < nw - 1) { const t = f[at(wrap ? (i + 1) % nu : i + 1, j, k)] < 0; if (s !== t) emit(idx[ci(i, j - 1, k - 1)], idx[ci(i, j, k - 1)], idx[ci(i, j, k)], idx[ci(i, j - 1, k)], s); }
    if (j < nv - 1 && k > 0 && k < nw - 1 && (wrap || (i > 0 && i < nu - 1))) { const t = f[at(i, j + 1, k)] < 0; if (s !== t) emit(tw(i, idx[ci(P(i - 1), j, k - 1)]), tw(i, idx[ci(P(i - 1), j, k)]), idx[ci(P(i), j, k)], idx[ci(P(i), j, k - 1)], s); }
    if (k < nw - 1 && j > 0 && j < nv - 1 && (wrap || (i > 0 && i < nu - 1))) { const t = f[at(i, j, k + 1)] < 0; if (s !== t) emit(tw(i, idx[ci(P(i - 1), j - 1, k)]), idx[ci(P(i), j - 1, k)], idx[ci(P(i), j, k)], tw(i, idx[ci(P(i - 1), j, k)]), s); }
  }
  return g;
}
const cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm3 = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
