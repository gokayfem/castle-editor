// Shared by every part definition in src/parts: ids, answers, sliding things into free stretches, small geometry.
import { clamp, mix, TAU } from './rng.js';
import { segD } from './land.js';
export { segD };

export const clone = s => JSON.parse(JSON.stringify(s));
// ids continue from the state being edited, so the same pointer position always proposes the same parts
let NEXT = 100; export const uid = p => p + (NEXT++), q20 = x => Math.round(x * 20) / 20, q4 = x => Math.round(x * 4) / 4, r3 = x => Math.round(x * 1000) / 1000;
export const seedIds = S => { NEXT = 1 + Math.max(9, ...Object.values(S).flatMap(l => Array.isArray(l) ? l.map(o => +o.id.slice(1) || 0) : [])); };
export const segDist = (p, a, b) => segD(p[0], p[2], [a.x, a.z], [b.x, b.z]);
export const cross2 = (a, b, c, d) => { const o = (p, q, r) => (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
export const no = (note, at) => ({ ok: false, note, at }), yes = (state, note, x = {}) => ({ ok: true, state, note, ...x });
export const m1 = x => x.toFixed(1) + ' m', REACH = 22;
/** Carry only the size settings that differ from the default. */
export const dims = (o, opt, keys) => { for (const k of keys) { const v = opt[k]; if (v !== undefined && v !== null && Math.abs(v - (k === 'y' ? 0 : 1)) > .004) o[k] = v; } return o; };
/** Points along a line, for clearance checks. */
export const along = (a, b, st = .6) => { const L = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L / st) || 1; return Array.from({ length: n + 1 }, (_, i) => [mix(a.x, b.x, i / n), mix(a.z, b.z, i / n)]); };
/** Slide an interval [c-w/2, c+w/2] into [lo,hi] around blockers [[a,b],...]. Returns centre or null. */
export function slide(c, w, lo, hi, blocks) {
  let gaps = [[lo, hi]];
  for (const [a, b] of blocks) gaps = gaps.flatMap(([x, y]) => b <= x || a >= y ? [[x, y]] : [[x, Math.min(a, y)], [Math.max(b, x), y]]);
  let best = null; for (const [x, y] of gaps) { if (y - x < w) continue; const q = clamp(q20(c), x + w / 2, y - w / 2); if (best === null || Math.abs(q - c) < Math.abs(best - c)) best = q; } return best;
}
/** +1 when the front of a wall a->b is on its left-hand side: away from the castle's middle, else toward the viewer. */
export function frontOf(A, B, c, eye) {
  const L = Math.hypot(B.x - A.x, B.z - A.z) || 1, nx = -(B.z - A.z) / L, nz = (B.x - A.x) / L, o = nx * ((A.x + B.x) / 2 - c[0]) + nz * ((A.z + B.z) / 2 - c[1]); if (Math.abs(o) > .9) return o < 0 ? -1 : 1;
  const e = eye ? nx * eye[0] + nz * eye[1] : Math.abs(nz) > .01 ? nz : nx; return e < 0 ? -1 : 1;
}
/** The wall under or nearest the pointer. */
export function wallFor({ plan, hit, G }, max = 5) {
  if (hit.type === 'wall') return { w: plan.W.get(hit.id), u: hit.u }; let b = null;
  for (const w of plan.W.values()) { const d = segDist(G, w.A, w.B); if (!b || d < b.d) b = { d, w, u: (G[0] - w.ox) * w.ux + (G[2] - w.oz) * w.uz }; } return b && b.d < max ? b : null;
}
/** The face of masonry under the pointer, or the nearest one within reach: {A: plan.face(), x: along it, v: height}. */
export function faceFor({ plan, hit, G }, max = 3.5) {
  if (hit.type === 'wall') { const A = plan.face(hit.id, hit.side), w = plan.W.get(hit.id); return { A, x: hit.side < 0 ? w.L - hit.u : hit.u, v: hit.v }; }
  if (hit.type === 'tower') { const A = plan.face(hit.id); return { A, x: hit.s * A.len, v: hit.v }; } if (hit.type === 'hall') { const A = plan.face(hit.id, hit.side); return { A, x: A.X(hit.s), v: hit.v }; }
  let b = null; const cand = (d, A, x) => { if (d > -.2 && d < max && (!b || d < b.d)) b = { d, A: A(), x, v: null }; };
  for (const w of plan.W.values()) { const dn = (G[0] - w.ox) * w.nx + (G[2] - w.oz) * w.nz, u = (G[0] - w.ox) * w.ux + (G[2] - w.oz) * w.uz, sd = dn < 0 ? -1 : 1; if (u > w.r0 && u < w.L - w.r1) cand(Math.abs(dn) - w.t / 2, () => plan.face(w.id, sd), sd < 0 ? w.L - u : u); }
  for (const t of plan.s.towers) { const r = plan.tr(t); cand(Math.hypot(G[0] - t.x, G[2] - t.z) - r, () => plan.face(t.id), Math.atan2(G[0] - t.x, G[2] - t.z) * r); }
  for (const h of plan.H.values()) for (let i = 0; i < h.n; i++) { const q = h.side(i), dn = (G[0] - q.o[0]) * q.nx + (G[2] - q.o[1]) * q.nz, al = (G[0] - q.o[0]) * q.ux + (G[2] - q.o[1]) * q.uz; if (Math.abs(al) > q.L / 2) continue; if (h.R) { const a = Math.atan2(G[0] - h.x, G[2] - h.z) - h.r; cand(Math.hypot(G[0] - h.x, G[2] - h.z) - h.R, () => plan.face(h.id, 0), (a / TAU + .125) * TAU * h.R); break; } cand(dn, () => plan.face(h.id, i), al + q.L / 2); }
  return b;
}
export const row = (k, label, base, lo, hi, o = {}) => ({ k, label, base, min: lo * base, max: hi * base, step: .05, unit: 'm', ...o }), RISE = o => row('y', 'Elevation', 1, 0, 6, { step: .25, ...o });
/** A setting kept in metres instead of as a multiple of the default. */
export const abs = (k, label, lo, hi, o) => row(k, label, 1, lo, hi, { abs: true, ...o });
