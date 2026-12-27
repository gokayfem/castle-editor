// Shared by the bubble, space and disco styles (31, 34, 36): mirror tiles, chrome mouldings, film colours.
import * as K from '../kit/lib.js';
const { M, TAU, PI, clamp, mix, rng, hash } = K;
/** Separate flat tiles laid on a surface. at(u,v) -> [x,y,z], u and v 0..1; outward = +(du x dv). loc = (-1..1, -1..1, seed), tint random. */
export function tilesOn(g, at, nu, nv, o = {}) {
  const gp = o.gap ?? .06, J = o.jit ?? 0, lift = o.lift ?? .012, R = rng(o.seed ?? 3); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    if (o.skip?.(i, j)) continue; const u0 = (i + gp) / nu, u1 = (i + 1 - gp) / nu, v0 = (j + gp) / nv, v1 = (j + 1 - gp) / nv, P = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)], a = P[2].map((x, k) => x - P[0][k]), b = P[3].map((x, k) => x - P[1][k]);
    let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const l = Math.hypot(...n) || 1; if (l < 1e-7) continue; const fl = o.up ? n[1] < 0 : !!o.flip; n = n.map(x => x / l * (fl ? -1 : 1)); g.tint = o.tint ? o.tint(i, j, R()) : R(); const q = n.map(x => x + (R() - .5) * J), t = Math.hypot(...q), N = q.map(x => x / t), s = g.count, L = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    P.forEach((p, k) => g.v(p.map((x, z) => x + n[z] * lift), N, [L[k][0], L[k][1], j], 0)); fl ? g.quad(s + 3, s + 2, s + 1, s) : g.quad(s, s + 1, s + 2, s + 3);
  }
}
/** Round moulding around Y. */
export const torus = (g, r, y, w, o = {}) => g.lathe(Array.from({ length: (o.n ?? 10) + 1 }, (_, i) => { const a = -PI / 2 + i / (o.n ?? 10) * TAU; return [r + Math.cos(a) * w, y + Math.sin(a) * w * (o.fy ?? 1)]; }), { seg: o.seg ?? 56, crease: 80 });
/** Tube along a closed shore loop, offset inwards by off. */
export function loopTube(g, loop, r, y, o = {}) { const n = loop.length; if (n < 8) return; g.tube(loop.map(p => [p.x + p.nx * (o.out ?? 0), typeof y === 'function' ? y(p) : y, p.z + p.nz * (o.out ?? 0)]), r, { closed: true, seg: o.seg ?? 8, sub: 1, up: [0, 1, 0], fx: o.fx, fy: o.fy }); }
/** Straight tube between two points with rounded ends. */
export const rod = (g, a, b, r, o = {}) => g.tube([a, b], r, { seg: o.seg ?? 8, sub: 1, capH: o.cap ?? .5 });
/** One camera-facing sprite. */
export function sprite(g, p, s, tint = .5, aux = 0, mat = M.FX) { g.set(mat, tint, aux, 0); const b = g.count; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.v(p, [0, 0, 1], [x, y, s]); g.quad(b, b + 1, b + 2, b + 3); }
/** Spindle along +Y, thickest near a third of its length. */
export const spindle = (g, r, L, o = {}) => g.lathe(K.sample(t => [Math.max(r * Math.sin(PI * clamp(t ** .7 * .97 + .02)) ** 1.05, .003), L * t], o.n ?? 8), { seg: o.seg ?? 6, crease: o.crease ?? 40 });
/** GLSL shared by the three styles. */
export const GC = /* glsl */`
/// x runs screen right, y towards the viewer, for any turn of the camera
float wrp(float x,float P){return x-P*floor(x/P+.5);}
/// screen units, x right, y up from the horizon, not turning with the view
vec2 scrQ(vec2 uv){return (uv-vec2(.5,uView.y))*uView.z*vec2(uView.w,1.);}
vec2 grainUV(vec3 l){vec3 d=abs(dFdx(l))+abs(dFdy(l));return d.z<=d.x&&d.z<=d.y?l.xy:d.x<=d.y?l.zy:l.xz;}
/// soft rainbow as seen in diffraction foil: magenta, orange, yellow, green, cyan, violet
vec3 foil(float t){t=fract(t);return sat(vec3(.62,.50,.62)+vec3(.55,.50,.50)*cos(TAU*(t+vec3(0.,.34,.70))));}
/// two-beam interference in a film d nanometres thick: pastel at d>400, saturated below. adapted from thin-film notes in glsl-studies
vec3 film(float d,float ci){float o=2.*1.33*d*sqrt(1.-(1.-ci*ci)/1.77);vec3 ph=TAU*o/vec3(640.,540.,455.);return .5-.5*cos(ph);}
`;
