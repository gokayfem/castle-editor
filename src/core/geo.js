// Geometry accumulator. Everything the editor draws goes through this: soft primitives with
// per-vertex style data, so no part ever has a raw hard-edged box.
//
// Vertex layout
//   position, normal   world (or part-local) space
//   aLoc  vec3         pattern space, in world units (u along, v up/length, w depth) or 0..1 for cards
//   aDat  vec4         material id, per-element random tint, aux (0 lit .. 1 deep interior), sway weight
import * as THREE from 'three';
import { TAU, PI, clamp, mix, hash, noise3, rng } from './rng.js';

class Buf {
  constructor(n = 4096) { this.a = new Float32Array(n); this.n = 0; }
  need(k) { if (this.n + k > this.a.length) { const b = new Float32Array(Math.max(this.a.length * 2, this.n + k)); b.set(this.a); this.a = b; } }
  done() { return this.a.slice(0, this.n); }
}
const V = (x, y, z) => [x, y, z];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = a => Math.hypot(a[0], a[1], a[2]);
export const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

const _m = new THREE.Matrix4(), _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

export class Geo {
  constructor() {
    this.P = new Buf(); this.N = new Buf(); this.L = new Buf(); this.D = new Buf();
    this.I = []; this.count = 0;
    this.m = new THREE.Matrix4(); this.stack = [];
    this.mat = 0; this.tint = .5; this.aux = 0; this.sway = 0; this.seq = 1;
    this._nm();
  }
  _nm() {
    const e = this.m.elements;
    // normal matrix (cofactor), good for non-uniform scale and mirroring
    const a = e[0], b = e[4], c = e[8], d = e[1], f = e[5], g = e[9], h = e[2], i = e[6], j = e[10];
    this.nm = [f * j - g * i, g * h - d * j, d * i - f * h, c * i - b * j, a * j - c * h, b * h - a * i, b * g - c * f, c * d - a * g, a * f - b * d];
    this.flip = a * this.nm[0] + b * this.nm[1] + c * this.nm[2] < 0;
  }
  /** Point in the root frame, for g.soft centres. */
  world(p) { const e = this.m.elements; return [e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13], e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14]]; }
  /** Set material and optional per-element data. */
  set(mat, tint = .5, aux = 0, sway = 0) { this.mat = mat; this.tint = tint; this.aux = aux; this.sway = sway; return this; }
  /** Run fn inside a transform. t: Matrix4 or {p:[x,y,z], r:[rx,ry,rz], s:number|[x,y,z]} */
  with(t, fn) {
    this.stack.push(this.m.clone());
    if (t.isMatrix4) this.m.multiply(t);
    else {
      const p = t.p || [0, 0, 0], r = t.r || [0, 0, 0], s = t.s ?? 1;
      _e.set(r[0], r[1], r[2], t.o || 'YXZ'); _q.setFromEuler(_e);
      _p.set(p[0], p[1], p[2]); Array.isArray(s) ? _s.set(s[0], s[1], s[2]) : _s.set(s, s, s);
      this.m.multiply(_m.compose(_p, _q, _s));
    }
    this._nm(); fn(this); this.m = this.stack.pop(); this._nm(); return this;
  }
  v(p, n, l, aux, sway) {
    const { P, N, L, D } = this, e = this.m.elements, k = this.nm;
    P.need(3); N.need(3); L.need(3); D.need(4);
    P.a[P.n++] = e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12];
    P.a[P.n++] = e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13];
    P.a[P.n++] = e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14];
    let x = k[0] * n[0] + k[1] * n[1] + k[2] * n[2], y = k[3] * n[0] + k[4] * n[1] + k[5] * n[2], z = k[6] * n[0] + k[7] * n[1] + k[8] * n[2];
    let q = (this.flip ? -1 : 1) / (Math.hypot(x, y, z) || 1);
    if (this.soft) { // foliage: bend normals toward a centre so a mass of leaves shades as one volume
      const c = this.soft, k = c[3] ?? .7, a = P.a[P.n - 3] - c[0], b = P.a[P.n - 2] - c[1], d = P.a[P.n - 1] - c[2], l = Math.hypot(a, b, d) || 1; x = x * q * (1 - k) + a / l * k; y = y * q * (1 - k) + b / l * k; z = z * q * (1 - k) + d / l * k; q = 1 / (Math.hypot(x, y, z) || 1);
    }
    N.a[N.n++] = x * q; N.a[N.n++] = y * q; N.a[N.n++] = z * q;
    L.a[L.n++] = l[0]; L.a[L.n++] = l[1]; L.a[L.n++] = l[2] || 0;
    D.a[D.n++] = this.mat; D.a[D.n++] = this.tint; D.a[D.n++] = aux ?? this.aux; D.a[D.n++] = sway ?? this.sway;
    return this.count++;
  }
  /** Copy of a finished vertex with another texture coordinate. */
  twin(i, l) { const { P, N, L, D } = this, a = i * 3, d = i * 4; P.need(3); N.need(3); L.need(3); D.need(4); for (let k = 0; k < 3; k++) { P.a[P.n++] = P.a[a + k]; N.a[N.n++] = N.a[a + k]; L.a[L.n++] = l[k] || 0; } for (let k = 0; k < 4; k++) D.a[D.n++] = D.a[d + k]; return this.count++; }
  tri(a, b, c) { this.flip ? this.I.push(a, c, b) : this.I.push(a, b, c); }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }

  /** Parametric surface. fn(u,v) -> [x,y,z]; normals by finite differences. */
  surf(fn, nu, nv, o = {}) {
    const base = this.count, e = 1e-3, su = o.su ?? 1, sv = o.sv ?? 1;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = fn(u, v);
      let v0 = v, n, l = 0;
      for (let t = 0; t < 3 && l < 1e-12; t++) {
        const a = sub(fn(u + e, v0), fn(u - e, v0)), b = sub(fn(u, Math.min(v0 + e, 1)), fn(u, Math.max(v0 - e, 0)));
        n = cross(a, b); l = len(n); v0 = v < .5 ? v0 + .02 : v0 - .02;
      }
      if (o.flip) n = [-n[0], -n[1], -n[2]];
      const lc = o.loc ? o.loc(u, v, p) : [u * su, v * sv, 0];
      this.v(p, norm(n), lc, o.auxFn ? o.auxFn(u, v, p) : undefined, o.swayFn ? o.swayFn(u, v, p) : undefined);
    }
    const w = nu + 1;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const a = base + j * w + i, b = a + 1, c = b + w, d = a + w;
      o.flip ? this.quad(a, d, c, b) : this.quad(a, b, c, d);
    }
    return this;
  }

  /** Surface of revolution around Y. pts: [[r,y],...] bottom to top on the outside. */
  lathe(pts, o = {}) {
    const seg = o.seg ?? 32, crease = Math.cos((o.crease ?? 50) * PI / 180), a0 = o.a0 ?? 0, a1 = o.a1 ?? TAU, wob = o.wob, ref = o.ref;
    const sn = [];
    for (let i = 0; i < pts.length - 1; i++) { const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], l = Math.hypot(dx, dy) || 1; sn.push([dy / l, -dx / l]); }
    const rings = []; let s = 0;
    for (let i = 0; i < pts.length; i++) {
      if (i) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      const A = sn[i - 1], B = sn[i];
      if (A && B && A[0] * B[0] + A[1] * B[1] < crease) { rings.push([pts[i], A, s, 0]); rings.push([pts[i], B, s, 1]); }
      else { const n = A && B ? [A[0] + B[0], A[1] + B[1]] : A || B, l = Math.hypot(n[0], n[1]) || 1; rings.push([pts[i], [n[0] / l, n[1] / l], s, i ? 0 : 1]); }
    }
    let prev = -1;
    for (let k = 0; k < rings.length; k++) {
      const [p, n, d, start] = rings[k], base = this.count;
      for (let i = 0; i <= seg; i++) {
        const t = mix(a0, a1, i / seg), c = Math.cos(t), z = Math.sin(t), r = p[0] * (wob ? wob(t, p[1]) : 1);
        this.v([c * r, p[1], z * r], [c * n[0], n[1], z * n[0]], [t * (ref ?? Math.max(p[0], .02)), o.vy ? p[1] : d, p[0]]);
      }
      if (k && !(start && rings[k - 1][2] === d && k)) for (let i = 0; i < seg; i++) this.quad(prev + i, base + i, base + i + 1, prev + i + 1);
      prev = base;
    }
    return this;
  }

  /** Tube along points (Catmull-Rom resampled). r: number | fn(t). flat: vertical squash of the section. */
  tube(pts, r = .1, o = {}) {
    const P = o.raw ? pts : spline(pts, o.sub ?? 4, o.closed), seg = o.seg ?? 8, n = P.length, rf = typeof r === 'function' ? r : () => r;
    const T = P.map((_, i) => norm(sub(P[o.closed ? (i + 1) % n : Math.min(i + 1, n - 1)], P[o.closed ? (i + n - 1) % n : Math.max(i - 1, 0)])));
    let up = o.up || (Math.abs(T[0][1]) > .9 ? [1, 0, 0] : [0, 1, 0]);
    let S = norm(cross(T[0], up)), d = 0; const base = this.count, seed = o.seed ?? 0;
    const M = o.closed ? n + 1 : n;
    for (let k = 0; k < M; k++) {
      const i = k % n, t = k / (M - 1);
      if (k) d += len(sub(P[i], P[(k - 1) % n]));
      if (o.up) S = norm(cross(T[i], up)); else { S = sub(S, T[i].map(q => q * dot(S, T[i]))); S = norm(S); }
      const U = cross(S, T[i]), rr = rf(t), fx = o.fx ?? 1, fy = o.fy ?? 1, tw = (o.twist ?? 0) * t;
      for (let j = 0; j <= seg; j++) {
        const a = j / seg * TAU + tw, bump = o.lobes ? 1 + o.lobeAmp * Math.cos(o.lobes * (j / seg * TAU)) : 1;
        const c = Math.cos(a) * bump, s = Math.sin(a) * bump, jt = o.jit ? 1 + o.jit * (noise3(P[i][0] * 3 + c * 1.5 + seed, P[i][1] * 3 + s * 1.5, P[i][2] * 3) - .5) * 2 : 1;
        const q = [0, 1, 2].map(z => P[i][z] + (S[z] * c * fx + U[z] * s * fy) * rr * jt);
        const nn = [0, 1, 2].map(z => S[z] * c / fx + U[z] * s / fy);
        this.v(q, norm(nn), [a * Math.max(rr, .01), d + seed, rr], o.auxFn?.(t), o.swayFn?.(t));
      }
    }
    for (let k = 0; k < M - 1; k++) for (let j = 0; j < seg; j++) { const a = base + k * (seg + 1) + j; this.quad(a, a + seg + 1, a + seg + 2, a + 1); }
    if (!o.closed && o.cap !== false) for (const e of [0, 1]) {
      const k = e ? n - 1 : 0, c = this.v(add(P[k], T[k], (e ? 1 : -1) * rf(e) * (o.capH ?? .4)), T[k].map(q => e ? q : -q), [0, e ? d + seed : seed, 0], o.auxFn?.(e), o.swayFn?.(e));
      const b = base + (e ? (M - 1) * (seg + 1) : 0);
      for (let j = 0; j < seg; j++) e ? this.tri(c, b + j + 1, b + j) : this.tri(c, b + j, b + j + 1);
    }
    return this;
  }

  /** Box with rounded edges, centred on the origin. jit bends it so no two are alike. */
  box(w, h, d, o = {}) {
    const H = [w / 2, h / 2, d / 2], r = Math.min(o.r ?? .05, H[0] * .98, H[1] * .98, H[2] * .98), sd = o.seed ?? (this.seq++) * 1.37, J = o.jit ?? 0, tp = o.taper ?? 0;
    const L = o.loc || [0, 0, 0];
    // Opposite faces share the same subdivisions. Keep the scratch point
    // local to the box and pass fresh arrays to user-provided warp callbacks.
    const grids = H.map((h, k) => {
      const g = [-h, -h + r], extra = o.div?.[k] ?? 0;
      for (let i = 1; i <= extra; i++) g.push(mix(-h + r, h - r, i / (extra + 1)));
      g.push(h - r, h);
      return g;
    });
    const p = [0, 0, 0];
    for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
      const a = (ax + 1) % 3, b = (ax + 2) % 3, base = this.count;
      const ga = grids[a], gb = grids[b];
      p[ax] = sg * H[ax];
      for (const y of gb) for (const x of ga) {
        p[a] = x; p[b] = y;
        const qx = clamp(p[0], -H[0] + r, H[0] - r), qy = clamp(p[1], -H[1] + r, H[1] - r), qz = clamp(p[2], -H[2] + r, H[2] - r);
        const n = norm([p[0] - qx, p[1] - qy, p[2] - qz]);
        const s = [qx + n[0] * r, qy + n[1] * r, qz + n[2] * r];
        if (tp) { const k = 1 - tp * (s[1] / H[1] * .5 + .5); s[0] *= k; s[2] *= k; }
        if (o.arc) { s[1] += o.arc * (1 - (s[0] / H[0]) ** 2); }
        if (o.warp) o.warp(s, n);
        if (J) { const f = o.jf ?? 1.4; for (let k = 0; k < 3; k++) s[k] += (noise3(p[0] * f + sd + k * 17, p[1] * f + sd, p[2] * f - sd) - .5) * 2 * J; }
        this.v(s, n, [p[0] + L[0], p[1] + L[1], p[2] + L[2]]);
      }
      const W = ga.length, Hh = gb.length;
      for (let j = 0; j < Hh - 1; j++) for (let i = 0; i < W - 1; i++) { const k = base + j * W + i; sg > 0 ? this.quad(k, k + 1, k + W + 1, k + W) : this.quad(k, k + W, k + W + 1, k + 1); }
    }
    return this;
  }

  /** Convex stone: a sphere clipped by random planes with a smooth-min. k small = chiselled, k large = pebble. */
  rock(sx, sy, sz, o = {}) {
    const R = rng(o.seed ?? this.seq++), np = o.planes ?? 11, k = o.k ?? .12, seg = o.seg ?? 12, pl = [];
    for (let i = 0; i < np; i++) { const y = 1 - 2 * (i + .5) / np + R.range(-.1, .1), a = i * 2.39996 + R() * .7, q = Math.sqrt(Math.max(0, 1 - y * y)); pl.push([Math.cos(a) * q, y, Math.sin(a) * q, R.range(.68, .98)]); }
    const nz = o.noise ?? 0, sd = R() * 50;
    const f = (u, v) => {
      const a = -u * TAU, b = (v - .5) * PI, c = Math.cos(b), d = [Math.cos(a) * c, Math.sin(b), Math.sin(a) * c]; let m = 0;
      for (const p of pl) { const q = d[0] * p[0] + d[1] * p[1] + d[2] * p[2]; if (q > .05) m += Math.exp(-(p[3] / q - .6) / k); }
      let r = m > 0 ? .6 - k * Math.log(m) : 1; r = Math.min(r, 1.15);
      if (nz) r += nz * (noise3(d[0] * 3 + sd, d[1] * 3, d[2] * 3) - .5);
      return [d[0] * r * sx, d[1] * r * sy, d[2] * r * sz];
    };
    return this.surf(f, seg, Math.ceil(seg * .6), { loc: (u, v, p) => [p[0] + sd, p[1], p[2]], ...o.surf });
  }

  /** Ellipsoid, optionally lumpy. */
  ball(r, o = {}) {
    const s = o.s || [1, 1, 1], nz = o.noise ?? 0, f = o.freq ?? 2, sd = o.seed ?? 0, seg = o.seg ?? 16;
    return this.surf((u, v) => {
      const a = -u * TAU, b = mix(o.b0 ?? -PI / 2, o.b1 ?? PI / 2, v), c = Math.cos(b), d = [Math.cos(a) * c, Math.sin(b), Math.sin(a) * c];
      const q = r * (1 + (nz ? nz * (noise3(d[0] * f + sd, d[1] * f + sd, d[2] * f) - .5) * 2 : 0));
      return [d[0] * q * s[0], d[1] * q * s[1], d[2] * q * s[2]];
    }, seg, Math.ceil(seg * .55), { loc: (u, v, p) => [p[0] + sd, p[1], p[2]] });
  }

  /** Curved leaf / petal / feather card. loc.xy = (-.5...5, 0..1) for shape tests in the shader. */
  leaf(w, l, o = {}) {
    const bend = o.bend ?? .3, cup = o.cup ?? .1, nv = o.nv ?? 4, nu = o.nu ?? 2, tw = o.twist ?? 0, sh = o.shape, base = this.count;
    const f = (u, v) => {
      const x = (u - .5) * w * (sh ? sh(v) : 1), a = bend * v, y = bend ? Math.sin(a) / bend * l : v * l, z = (bend ? (1 - Math.cos(a)) / bend * l : 0) + cup * (4 * (u - .5) ** 2) * w;
      const t = tw * v; return [x * Math.cos(t) - z * Math.sin(t) * .3, y, z + x * Math.sin(t)];
    };
    return this.surf(f, nu, nv, { loc: (u, v) => [u - .5, v, o.id ?? 0], swayFn: o.sway ? (u, v) => o.sway * v * v : undefined, auxFn: o.auxFn });
  }

  /** Flat 2D outline extruded in z with a rounded bevel. pts: [[x,y],...], holes likewise. */
  extrude(pts, depth, o = {}) {
    const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    for (const h of o.holes || []) sh.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1]))));
    const b = o.bevel ?? .03, g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(depth - 2 * b, .001), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: o.bs ?? 2, curveSegments: 8 });
    g.translate(0, 0, -depth / 2 + b);
    return this.ingest(g, o);
  }
  ingest(g, o = {}) {
    if (g.index) g = g.toNonIndexed();
    const p = g.attributes.position, n = g.attributes.normal, m = new Map(), id = [];
    for (let i = 0; i < p.count; i++) { // weld + soften normals below the crease angle
      const k = [p.getX(i), p.getY(i), p.getZ(i)].map(x => Math.round(x * 2000)).join(); let e = m.get(k); if (!e) m.set(k, e = []); e.push(i); id.push(e);
    }
    const cr = Math.cos((o.crease ?? 60) * PI / 180), base = this.count, warp = o.warp;
    for (let i = 0; i < p.count; i++) {
      const a = [n.getX(i), n.getY(i), n.getZ(i)], s = [0, 0, 0];
      for (const j of id[i]) { const b = [n.getX(j), n.getY(j), n.getZ(j)]; if (dot(a, b) > cr) for (let k = 0; k < 3; k++) s[k] += b[k]; }
      let q = [p.getX(i), p.getY(i), p.getZ(i)]; const l = [...q]; if (warp) q = warp(q);
      this.v(q, norm(s), l);
    }
    for (let i = 0; i < p.count; i += 3) this.tri(base + i, base + i + 1, base + i + 2);
    return this;
  }
  /** Sweep a 2D profile [[a,b],...] (closed) along a planar path in XY; a = outward from the path, b = +Z. */
  sweep(path, prof, o = {}) {
    const n = path.length, m = prof.length, base = this.count; let d = 0;
    const T = path.map((_, i) => { const a = path[Math.max(i - 1, 0)], b = path[Math.min(i + 1, n - 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
    let per = [0]; for (let j = 1; j <= m; j++) per[j] = per[j - 1] + Math.hypot(prof[j % m][0] - prof[j - 1][0], prof[j % m][1] - prof[j - 1][1]);
    for (let i = 0; i < n; i++) {
      if (i) d += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
      const N = [T[i][1], -T[i][0]], sc = o.scale ? o.scale(i / (n - 1)) : 1;
      for (let j = 0; j <= m; j++) {
        const q = prof[j % m], a = prof[(j + m - 1) % m], b = prof[(j + 1) % m], tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1;
        const nn = [ty / l, -tx / l];
        this.v([path[i][0] + N[0] * q[0] * sc, path[i][1] + N[1] * q[0] * sc, q[1] * sc], [N[0] * nn[0], N[1] * nn[0], nn[1]], [per[j], d, 0]);
      }
    }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m; j++) { const a = base + i * (m + 1) + j; this.quad(a, a + m + 1, a + m + 2, a + 1); }
    return this;
  }

  /**
   * Convex stone from half-spaces [nx,ny,nz,d]. Faces are exact, edges are worn: each face is inset by `bevel` and the
   * rim carries blended normals, so it catches light like a chipped edge instead of a raw polygon.
   */
  gem(planes, o = {}) {
    const B = o.size ?? 6, bev = o.bevel ?? .06, rd = o.round ?? .75, Pl = planes.map(p => { const l = Math.hypot(p[0], p[1], p[2]) || 1; return [p[0] / l, p[1] / l, p[2] / l, p[3]]; });
    const F = [], VN = new Map(), key = v => Math.round(v[0] * 500) + ',' + Math.round(v[1] * 500) + ',' + Math.round(v[2] * 500);
    for (let i = 0; i < Pl.length; i++) {
      const n = Pl[i], t = norm(cross(Math.abs(n[1]) < .9 ? [0, 1, 0] : [1, 0, 0], n)), b = cross(n, t), c = [n[0] * n[3], n[1] * n[3], n[2] * n[3]];
      let Q = [[-B, -B], [B, -B], [B, B], [-B, B]].map(([x, y]) => [0, 1, 2].map(k => c[k] + t[k] * x + b[k] * y));
      // Clip each edge once, carrying the signed distance to its endpoint
      // into the next edge. Reuse the two polygon lists for all planes.
      let out = [];
      for (let j = 0; j < Pl.length && Q.length; j++) {
        if (j === i) continue;
        const m = Pl[j], first = dot(Q[0], m) - m[3];
        let d = first;
        out.length = 0;
        for (let k = 0; k < Q.length; k++) {
          const a = Q[k], b = Q[k + 1] || Q[0];
          const next = k + 1 < Q.length ? dot(b, m) - m[3] : first;
          if (d <= 0) out.push(a);
          if ((d < 0 && next > 0) || (d > 0 && next < 0)) {
            const t = d / (d - next);
            out.push([mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]);
          }
          d = next;
        }
        const old = Q; Q = out; out = old;
      }
      const U = []; for (const q of Q) if (!U.length || len(sub(q, U[U.length - 1])) > .004) U.push(q); if (U.length > 2 && len(sub(U[0], U[U.length - 1])) < .004) U.pop(); if (U.length < 3) continue;
      F.push([U, n]); for (const q of U) { const k = key(q), a = VN.get(k) || [0, 0, 0]; for (let z = 0; z < 3; z++) a[z] += n[z]; VN.set(k, a); }
    }
    const J = o.jit ?? 0, sd = o.seed ?? 0, L0 = o.loc || [0, 0, 0], W = q => { if (o.warp) q = o.warp(q); return J ? [0, 1, 2].map(k => q[k] + (noise3(q[0] * 1.7 + sd + k * 9, q[1] * 1.7, q[2] * 1.7 - sd) - .5) * 2 * J) : q; }, lc = q => [q[0] + L0[0], q[1] + L0[1], q[2] + L0[2]];
    for (const [U, n] of F) {
      const c = [0, 0, 0]; for (const q of U) for (let z = 0; z < 3; z++) c[z] += q[z] / U.length; const m = U.length, base = this.count; this.v(W(c), n, lc(c));
      for (const q of U) { const l = len(sub(q, c)), k = 1 - Math.min(.6, bev / (l || 1)), s = [0, 1, 2].map(z => mix(c[z], q[z], k)); this.v(W(s), n, lc(s)); }
      for (const q of U) { const a = norm(VN.get(key(q))), nn = norm([0, 1, 2].map(z => mix(n[z], a[z], rd))); this.v(W(q), nn, lc(q)); }
      for (let k = 0; k < m; k++) { const e = (k + 1) % m; this.tri(base, base + 1 + k, base + 1 + e); this.quad(base + 1 + k, base + 1 + m + k, base + 1 + m + e, base + 1 + e); }
    }
    return this;
  }
  /** Boulder: a gem from planes scattered on a sphere, squashed to size. */
  stone(sx, sy, sz, o = {}) {
    const R = rng(o.seed ?? this.seq++), np = o.planes ?? 13, pl = []; for (let i = 0; i < np; i++) { const y = 1 - 2 * (i + .5) / np + R.range(-.12, .12), a = i * 2.39996 + R() * .8, q = Math.sqrt(Math.max(0, 1 - y * y)); pl.push([Math.cos(a) * q / sx, y / sy, Math.sin(a) * q / sz, 0]); const p = pl[i], l = Math.hypot(...p); p[3] = R.range(.78, 1) / l; }
    return this.gem(pl, { bevel: Math.min(sx, sy, sz) * .22, jit: Math.min(sx, sy, sz) * .05, seed: R() * 40, size: Math.max(sx, sy, sz) * 4, ...o });
  }
  /**
   * Band that follows a shoreline loop from land.rim(). fn(s, j, p, i) -> [out, y] for row j of nv.
   * aLoc = (arc length, down distance, out).
   */
  band(loop, nv, fn, o = {}) {
    const n = loop.length, Q = [], base = this.count, su = o.su ?? 1;
    for (let j = 0; j <= nv; j++) { const r = []; for (let i = 0; i < n; i++) { const p = loop[i], [a, y] = fn(p.s, j, p, i); r.push([p.x + p.nx * a, y, p.z + p.nz * a, a]); } Q.push(r); }
    for (let j = 0; j <= nv; j++) { for (let i = 0; i <= n; i++) {
      const k = i % n, a = Q[j][(k + 1) % n], b = Q[j][(k + n - 1) % n], c = Q[Math.min(j + 1, nv)][k], d = Q[Math.max(j - 1, 0)][k], q = Q[j][k];
      let N = norm(cross(sub(a, b), sub(c, d))); const p = loop[k]; if (j > 0 || nv > 1) { if (N[0] * p.nx + N[2] * p.nz + N[1] * .3 < 0 && !o.inward) N = N.map(x => -x); }
      const D = o.down ? 0 : Math.abs(q[1] - Q[0][k][1]) + Math.abs(q[3] - Q[0][k][3]) * .6;
      this.v(q, N, [(i === n ? loop.len : p.s) * su, o.vy ? q[1] : D, q[3]], o.auxFn?.(p.s, j, p), o.swayFn?.(p.s, j, p));
    } }
    // orient by the first quad that is not degenerate
    let fl = false; { const j = Math.floor(nv / 2), i = 0, a = Q[Math.min(j, nv - 1)][i], b = Q[Math.min(j, nv - 1)][1], c = Q[Math.min(j, nv - 1) + 1][1], f = cross(sub(b, a), sub(c, a)), p = loop[0]; fl = f[0] * p.nx + f[2] * p.nz + f[1] * .3 < 0; }
    const w = n + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < n; i++) { const a = base + j * w + i; fl ? this.quad(a, a + w, a + w + 1, a + 1) : this.quad(a, a + 1, a + w + 1, a + w); }
    return this;
  }
  /** Flat or height-mapped fill from land.region(). */
  cap(reg, y, o = {}) {
    const H = typeof y === 'function' ? y : () => y, base = this.count, e = .08;
    for (const p of reg.P) { const h = H(p[0], p[1], p[2]), n = typeof y === 'function' ? norm([(H(p[0] - e, p[1]) - H(p[0] + e, p[1])) / (2 * e), 1, (H(p[0], p[1] - e) - H(p[0], p[1] + e)) / (2 * e)]) : [0, 1, 0]; this.v([p[0], h, p[1]], n, [p[0], p[1], p[2]], o.aux?.(p)); }
    for (let i = 0; i < reg.T.length; i += 3) this.tri(base + reg.T[i], base + reg.T[i + 1], base + reg.T[i + 2]); return this;
  }
  /** Append another accumulator's triangles through the current transform. */
  merge(g) { const b = this.count; for (let i = 0; i < g.count; i++) { const p = i * 3, d = i * 4; this.mat = g.D.a[d]; this.tint = g.D.a[d + 1]; this.v([g.P.a[p], g.P.a[p + 1], g.P.a[p + 2]], [g.N.a[p], g.N.a[p + 1], g.N.a[p + 2]], [g.L.a[p], g.L.a[p + 1], g.L.a[p + 2]], g.D.a[d + 2], g.D.a[d + 3]); } for (let i = 0; i < g.I.length; i += 3) this.tri(b + g.I[i], b + g.I[i + 1], b + g.I[i + 2]); return this; }
  // WebGL reserves 0xffff for primitive restart. Vertex IDs start at zero.
  arrays() { return { position: this.P.done(), normal: this.N.done(), aLoc: this.L.done(), aDat: this.D.done(), index: this.count <= 65535 ? new Uint16Array(this.I) : new Uint32Array(this.I) }; }
}

export function spline(pts, sub = 4, closed = false) {
  if (pts.length < 3 && !closed) { const o = []; const k = Math.max(1, sub); for (let i = 0; i <= k; i++) o.push([0, 1, 2].map(z => mix(pts[0][z], pts[pts.length - 1][z], i / k))); return o; }
  const n = pts.length, out = [], at = i => closed ? pts[(i + n) % n] : pts[clamp(i, 0, n - 1)];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < sub; k++) {
    const t = k / sub, a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    out.push([0, 1, 2].map(z => .5 * (2 * b[z] + (c[z] - a[z]) * t + (2 * a[z] - 5 * b[z] + 4 * c[z] - d[z]) * t * t + (3 * b[z] - a[z] - 3 * c[z] + d[z]) * t * t * t)));
  }
  if (!closed) out.push([...pts[n - 1]]);
  return out;
}
/** Fillet the corners of an open 2D polyline (used to soften lathe profiles). */
export function fillet(pts, r = .05, n = 3) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), q = Math.min(r, la * .45, lc * .45);
    const p = [b[0] + (a[0] - b[0]) / la * q, b[1] + (a[1] - b[1]) / la * q], s = [b[0] + (c[0] - b[0]) / lc * q, b[1] + (c[1] - b[1]) / lc * q];
    for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t; out.push([u * u * p[0] + 2 * u * t * b[0] + t * t * s[0], u * u * p[1] + 2 * u * t * b[1] + t * t * s[1]]); }
  }
  out.push(pts[pts.length - 1]); return out;
}
/** Rounded-rectangle profile for sweeps: width a, depth b. */
export function rrect(a, b, r = .04, n = 2, cx = 0, cy = 0) {
  const o = [], q = Math.min(r, a / 2, b / 2);
  for (const [x, y, s] of [[a / 2 - q, b / 2 - q, 0], [-a / 2 + q, b / 2 - q, 1], [-a / 2 + q, -b / 2 + q, 2], [a / 2 - q, -b / 2 + q, 3]])
    for (let i = 0; i <= n; i++) { const t = (s + i / n) * PI / 2; o.push([cx + x + Math.cos(t) * q, cy + y + Math.sin(t) * q]); }
  return o;
}
