// Small deterministic helpers. Hashes are integer PCG, following shader-skills/glsl/hash.glsl.
export const TAU = Math.PI * 2, PI = Math.PI;
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
const pcg = v => { v = Math.imul(v, 747796405) + 2891336453 | 0; const w = Math.imul(((v >>> ((v >>> 28) + 4)) ^ v), 277803737); return ((w >>> 22) ^ w) >>> 0; };
export const hash = (a, b = 0, c = 0) => (pcg(a + pcg(b + pcg(c | 0) | 0) | 0) >>> 8) / 16777216;
export function rng(seed = 1) {
  let s = pcg(Math.floor(seed * 7919) | 0);
  const f = () => { s = pcg(s + 0x9e3779b9 | 0); return (s >>> 8) / 16777216; };
  f.range = (a, b) => a + (b - a) * f();
  f.int = (a, b) => Math.floor(a + (b - a + 1) * f());
  f.pick = a => a[Math.floor(f() * a.length)];
  f.sign = () => f() < .5 ? -1 : 1;
  return f;
}
const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
/** Value noise, output 0..1. */
export function noise3(x, y = 0, z = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = fade(x - xi), v = fade(y - yi), w = fade(z - zi);
  const h = (i, j, k) => hash(xi + i, yi + j, zi + k);
  return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), u), mix(h(0, 1, 0), h(1, 1, 0), u), v),
    mix(mix(h(0, 0, 1), h(1, 0, 1), u), mix(h(0, 1, 1), h(1, 1, 1), u), v), w);
}
export const noise2 = (x, y) => {
  const xi = Math.floor(x), yi = Math.floor(y), u = fade(x - xi), v = fade(y - yi);
  return mix(mix(hash(xi, yi), hash(xi + 1, yi), u), mix(hash(xi, yi + 1), hash(xi + 1, yi + 1), u), v);
};
/** fBm, roughly -0.5..0.5 around zero. */
export function fbm2(x, y, oct = 4) {
  let a = .5, s = 0;
  for (let i = 0; i < oct; i++) { s += a * (noise2(x, y) - .5); const t = x * 1.6 - y * 1.2 + 11.3; y = x * 1.2 + y * 1.6 + 5.7; x = t; a *= .5; }
  return s;
}
export function fbm3(x, y, z, oct = 3) {
  let a = .5, s = 0;
  for (let i = 0; i < oct; i++) { s += a * (noise3(x, y, z) - .5); x = x * 2.03 + 7.1; y = y * 2.01 + 3.7; z = z * 2.02 + 1.3; a *= .5; }
  return s;
}
