// Helpers for the cut-solid styles (Art Deco, lacquer, concrete): polygonal towers that stay carvable, prisms with worn
// edges, ribbons on the ground, and painted skies built from traced outlines.
import * as K from '../kit/lib.js';
import { carve } from '../core/mesher.js';
const { M, TAU, PI, clamp, mix } = K;

/** Radius multiplier of a regular n-gon with a face towards every k/n turn: 1 on the face centre. */
export const ngon = (a, n) => { const w = TAU / n, d = a - Math.round(a / w) * w; return 1 / Math.cos(d); };
/** Face index and offset angle for a direction. */
export const faceAt = (a, n) => { const w = TAU / n, k = Math.round(a / w); return [k, a - k * w, k * w]; };
/** Square with cut corners: s half side, d distance to the corner cut. Returns the radius in direction a. */
export const chamR = (a, s, d) => { const q = Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))), e = (Math.abs(Math.sin(a)) + Math.abs(Math.cos(a))) * Math.SQRT1_2; return Math.min(s / q, d / e); };

/**
 * Tower body with flat faces. o.n faces; o.rad(a, v) outer radius; o.ap(v) distance of the face from the axis; o.bands heights that
 * need a fine grid; o.extra(u, v, w, d, a) further carving. Openings keep their true width on the flat face.
 */
export function facetBody(g, c, o) {
  const { R, H } = c, n = o.n, C = TAU * R, fa = TAU / n, z = q => c.plan.size(q), ops = c.ops.map(q => { const s = z(q), a = ((q.s % 1 + 1) % 1) * TAU, [, d] = faceAt(a, n), k = o.ap(q.v + s.h / 2) / (R * Math.cos(d) ** 2); return { u: a * R, v: q.v, w: s.w / k, h: s.h, shape: s.shape, splay: q.splay ?? o.splay ?? 0, round: o.opRound ?? .012 }; });
  const spansU = []; for (let i = 0; i <= n; i++) for (const m of o.corners || [.5]) spansU.push([(i + m) * fa * R - .05, (i + m) * fa * R + .05, o.fine ?? .022]); const top = o.top ?? H, th = o.th ?? .5;
  g.set(o.mat ?? M.WALL, .5); carve(g, { u0: 0, u1: C, v0: o.v0 ?? -.5, v1: top, w0: R - th, w1: R, wrap: true, step: o.step ?? .4, vstep: o.vstep ?? .45, fine: .06, round: o.round ?? .02, openings: ops, spansU: [...spansU, ...(o.spansU || [])], spansV: (o.bands || []).map(b => [b - .06, b + .06, .025]), extra: o.extra ? (u, v, w, d) => o.extra(u, v, w, d, u / R) : null,
    map: (u, v, w) => { const a = u / R, r = o.rad(a, v) * (w / R); return [Math.sin(a) * r, v, Math.cos(a) * r]; }, loc: (u, v, w) => { const [k, d] = faceAt(u / R, n); return [o.ap(v) * Math.tan(d) + k * 7, v, w - R]; } });
}
/** Frame of a tower opening on its flat face; origin at the sill centre. */
export function faceFrame(c, q, o, out = 0) { const s = c.plan.size(q), a = q.s * TAU, [, d, f] = faceAt(a, o.n), r = o.ap(q.v) + out, x = o.ap(q.v + s.h / 2) * Math.tan(d); return { p: [Math.sin(f) * r + Math.cos(f) * x, q.v, Math.cos(f) * r - Math.sin(f) * x], r: [0, f, 0] }; }

/** Upright prism with worn edges. s half side; d distance to cut corners (omit for a square); tp how much narrower the top is (absolute). */
export function prism(g, s, y0, y1, o = {}) {
  const sx = Array.isArray(s) ? s[0] : s, sz = Array.isArray(s) ? s[1] : s, h = y1 - y0, t = (o.tp ?? 0) / h, pl = [[0, 1, 0, h / 2], [0, -1, 0, h / 2]], side = (x, z, d) => { const l = Math.hypot(1, t); pl.push([x, t, z, (d - (o.tp ?? 0) / 2) / l]); }; side(1, 0, sx); side(-1, 0, sx); side(0, 1, sz); side(0, -1, sz);
  if (o.d) { const q = Math.SQRT1_2; for (const a of [-q, q]) for (const b of [-q, q]) side(a, b, o.d); }
  g.with({ p: [o.x ?? 0, (y0 + y1) / 2, o.z ?? 0], r: [0, o.r ?? 0, 0] }, q => q.gem(pl, { size: Math.max(sx, sz, h) * 3, bevel: o.bevel ?? .018, round: o.round ?? .6, jit: o.jit ?? 0, seed: o.seed ?? 1, loc: o.loc || [0, (y0 + y1) / 2, 0] }));
}
/** Octagonal prism, apothem s. */
export const octa = (g, s, y0, y1, o = {}) => prism(g, s, y0, y1, { ...o, d: s });

/** Flat ribbon along points [x, z] at height y(x, z). loc = (distance along, across -1..1, half width). */
export function ribbon(g, P, w, y, o = {}) {
  const n = P.length, cl = o.closed, b = g.count, Y = typeof y === 'function' ? y : () => y; let s = 0;
  for (let i = 0; i < n + (cl ? 1 : 0); i++) { const p = P[i % n], a = cl ? P[(i + n - 1) % n] : P[Math.max(i - 1, 0)], q = cl ? P[(i + 1) % n] : P[Math.min(i + 1, n - 1)], l = Math.hypot(q[0] - a[0], q[1] - a[1]) || 1, nx = -(q[1] - a[1]) / l, nz = (q[0] - a[0]) / l; if (i) { const e = P[(i - 1) % n]; s += Math.hypot(p[0] - e[0], p[1] - e[1]); } for (const k of [-1, 1]) g.v([p[0] + nx * w * k, Y(p[0], p[1]), p[1] + nz * w * k], [0, 1, 0], [s, k, w]); }
  for (let i = 0; i < n - 1 + (cl ? 1 : 0); i++) { const q = b + i * 2; g.quad(q, q + 1, q + 3, q + 2); }
}

// ---- traced skies --------------------------------------------------------------------------------------------
const f3 = x => (Math.round(x * 1000) / 1000).toString().replace(/^(-?\d+)$/, '$1.');
/** Reference pixels (2000 px wide, horizon at hy) to painted-sky units. */
export const pxSky = (hy = 643) => ([x, y]) => [(x / 2000 - .5) * 25.3 + 12, (hy - y) / 2000 * 25.3];
/**
 * Outlines to GLSL. list: [{p: [[x, y]...] in sky units, code: d => glsl using d (signed distance, negative inside), p, pad}]. Each outline
 * repeats every `per` units. Emits the vertex table, the distance function and one guarded block per outline.
 */
export function traced(name, list, per = 48) {
  const V = [], B = []; for (const s of list) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y] of s.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, pad = s.pad ?? .05, a = V.length, w = (x1 - x0) / 2 + pad, h = (y1 - y0) / 2 + pad; for (const [x, y] of s.p) V.push([x - cx, y - cy]);
    B.push({ x0: cx - w, x1: cx + w, y0: cy - h, y1: cy + h, src: `p=vec2(wrp${name}(q.x-(${f3(cx)})),q.y-(${f3(cy)}));if(abs(p.x)<${f3(w)}&&abs(p.y)<${f3(h)}){${s.code(`${a},${V.length}`)}}` });
  }
  // neighbours in paint order share one outer box, so most of a pixel's work is a handful of box tests
  const G = []; for (const b of B) { const g = G[G.length - 1], u = g && { x0: Math.min(g.x0, b.x0), x1: Math.max(g.x1, b.x1), y0: Math.min(g.y0, b.y0), y1: Math.max(g.y1, b.y1) }; if (g && g.src.length < 9 && u.x1 - u.x0 < 13) Object.assign(g, u).src.push(b.src); else G.push({ ...b, src: [b.src] }); }
  const body = G.map(g => g.src.length < 3 ? g.src.join('\n ') : `if(abs(wrp${name}(q.x-(${f3((g.x0 + g.x1) / 2)})))<${f3((g.x1 - g.x0) / 2)}&&abs(q.y-(${f3((g.y0 + g.y1) / 2)}))<${f3((g.y1 - g.y0) / 2)}){${g.src.join('\n ')}}`).join('\n ');
  return { decl: `const vec2 ${name}V[${V.length}]=vec2[${V.length}](${V.map(v => `vec2(${f3(v[0])},${f3(v[1])})`).join(',')});
float wrp${name}(float x){return mod(x+${f3(per / 2)},${f3(per)})-${f3(per / 2)};}
float pg${name}(vec2 p,int a,int b){vec2 e0=p-${name}V[a];float d=dot(e0,e0),s=1.;vec2 vj=${name}V[b-1];for(int i=a;i<b;i++){vec2 vi=${name}V[i],e=vj-vi,w=p-vi,r=w-e*clamp(dot(w,e)/dot(e,e),0.,1.);d=min(d,dot(r,r));bvec3 c=bvec3(p.y>=vi.y,p.y<vj.y,e.x*w.y>e.y*w.x);if(all(c)||all(not(c)))s=-s;vj=vi;}return s*sqrt(d);}
`, body, n: V.length };
}
