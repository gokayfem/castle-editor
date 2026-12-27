// Opening outlines. Each shape gives a closed polygon (counter-clockwise, y up, base on y=0) that is used
// three ways: to carve the masonry, to sweep the surround, and to cut glass / doors to fit.
import { PI, clamp, mix } from './rng.js';

const arc = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });

/** Open path from bottom-right up over the head to bottom-left. */
export function headPath(shape, w, h, n = 20) {
  const R = w / 2;
  switch (shape) {
    case 'rect': return [[R, 0], [R, h * .5], [R, h], [0, h], [-R, h], [-R, h * .5], [-R, 0]];
    case 'segment': { const s = Math.min(w * .22, h * .4), r = (R * R + s * s) / (2 * s), a = Math.asin(R / r); return [[R, 0], ...arc(0, h - r, r, PI / 2 - a, PI / 2 + a, n), [-R, 0]]; }
    case 'pointed': { const r = w * 1.02, k = Math.sqrt(r * r - (r - R) ** 2), y = Math.max(h - k, .02), a = Math.acos((r - R) / r); const A = arc(-(r - R), y, r, 0, a, n / 2); return [[R, 0], ...A, ...A.slice(0, -1).reverse().map(p => [-p[0], p[1]]), [-R, 0]]; }
    case 'ogee': { // moorish/persian keel arch
      const hh = Math.min(w * .95, h * .7), y = h - hh, A = [];
      for (let i = 0; i <= n / 2; i++) { const t = i / (n / 2); const x = R * Math.pow(Math.cos(t * PI / 2), .72) * (1 - .16 * Math.sin(t * PI)); A.push([t === 1 ? 0 : x, y + hh * (.72 * Math.sin(t * PI / 2) + .28 * Math.pow(t, 3.2))]); }
      return [[R, 0], ...A, ...A.slice(0, -1).reverse().map(p => [-p[0], p[1]]), [-R, 0]];
    }
    case 'drop': { // teardrop, floats above its sill
      const A = []; for (let i = 0; i <= n; i++) { const t = i / n, a = -PI / 2 + t * PI; const y = (Math.sin(a) * .5 + .5); const x = R * Math.cos(a) * Math.pow(1 - y, .28) * 1.18; A.push([Math.max(x, 0), h * Math.pow(y, .82)]); }
      return [...A, ...A.slice(1, -1).reverse().map(p => [-p[0], p[1]])];
    }
    case 'octagon': return [[R * .42, 0], [R, h * .29], [R, h * .71], [R * .42, h], [-R * .42, h], [-R, h * .71], [-R, h * .29], [-R * .42, 0]];
    case 'circle': return arc(0, h / 2, 1, -PI / 2, PI * 1.5, n * 1.5).slice(0, -1).map(p => [p[0] * R, h / 2 + (p[1] - h / 2) * h / 2]);
    default: { const r = Math.min(R, h); return [[R, 0], ...arc(0, h - r, r, 0, PI, n).map(p => [p[0] * R / r, p[1]]), [-R, 0]]; } // round
  }
}
/** Closed outline. closedShapes have no flat sill. */
export const isClosed = s => s === 'drop' || s === 'octagon' || s === 'circle';
export function outline(shape, w, h, n) { return headPath(shape, w, h, n); }

/** Signed distance to a polygon (negative inside). After sdPolygon in shader-skills/glsl/sdf2d.glsl. */
export function sdPoly(P, x, y) {
  let d = 1e9, s = 1;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[i], b = P[j], ex = b[0] - a[0], ey = b[1] - a[1], wx = x - a[0], wy = y - a[1];
    const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1)), bx = wx - ex * t, by = wy - ey * t;
    d = Math.min(d, bx * bx + by * by);
    const c0 = y >= a[1], c1 = y < b[1], c2 = ex * wy > ey * wx;
    if ((c0 && c1 && c2) || (!c0 && !c1 && !c2)) s = -s;
  }
  return s * Math.sqrt(d);
}
export const grow = (P, k) => { // offset polygon outward
  const n = P.length; let A = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; A += a[0] * b[1] - a[1] * b[0]; } const s = A > 0 ? 1 : -1;
  return P.map((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n]; let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; return [p[0] + ty / l * k * s, p[1] - tx / l * k * s]; });
};
/** Resample a polyline to an even spacing. */
export function resample(P, step, closed = false) {
  const Q = closed ? [...P, P[0]] : P, out = [Q[0]]; let acc = 0;
  let total = 0; for (let i = 1; i < Q.length; i++) total += Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]);
  const n = Math.max(2, Math.round(total / step)), s = total / n; let next = s;
  for (let i = 1; i < Q.length; i++) { const a = Q[i - 1], b = Q[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); while (next <= acc + l + 1e-9 && out.length < n + 1) { const t = l ? (next - acc) / l : 0; out.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]); next += s; } acc += l; }
  if (out.length < n + 1) out.push(Q[Q.length - 1]);
  if (closed) out.pop(); return out;
}
