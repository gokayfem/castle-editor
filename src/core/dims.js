// Height, width, elevation and the rest: what can be set on each part, the handles that set it in the view, and moving
// a finished part somewhere else. All of it returns new states, like the fit solver.
import { clamp, mix, PI, TAU } from './rng.js';
import { HALLS, BRACES, Plan, clone, find, hallD, tidy } from './castle.js';
import { fit } from './fit.js';

const r3 = x => Math.round(x * 1000) / 1000, row = (k, label, base, lo, hi, o = {}) => ({ k, label, base, min: lo * base, max: hi * base, step: .05, unit: 'm', ...o }), RISE = o => row('y', 'Elevation', 1, 0, 6, { step: .25, ...o });

/** Settings for a part that is about to be placed. */
export function rowsNew(tool, m, o) {
  switch (tool) {
    case 'tower': return [row('w', 'Width', 2 * m.towerR, .6, 2), row('h', 'Height', m.towerH, .5, 2.2), RISE()];
    case 'wall': return [row('h', 'Height', m.wallH, .55, 1.9), row('w', 'Thickness', m.wallT, .7, 2)];
    case 'gate': return [row('w', 'Width', m.gate.w, .75, 1.6), row('h', 'Height', m.gate.h, .75, 1.6)];
    case 'window': return [row('w', 'Width', m.win.w, .45, 1.9), row('h', 'Height', m.win.h, .4, 1.8)];
    case 'bridge': return [row('w', 'Width', m.bridgeW, .65, 1.9)];
    case 'hall': { const K = HALLS[o.kind] || HALLS.hall; return [row('w', 'Length', K.w, .6, 2), row('d', 'Width', K.d, .7, 1.8), row('h', 'Height', K.h, .6, 2), RISE()]; }
    case 'brace': { const K = BRACES[o.kind] || BRACES.flying; return [row('n', 'How many', 1, 1, 7, { step: 1, unit: '' }), row('h', 'Height', 1, .4, 1.15, { unit: '%', step: .01 }), ...(K.fly ? [row('d', 'Reach', K.reach, .6, 2.4)] : []), row('w', 'Thickness', .52, .6, 2.2)]; }
  } return [];
}
const NAME = { towers: 'Tower', walls: 'Wall', bridges: 'Bridge', gate: 'Gate', window: 'Window', door: 'Door' };
export const nameOf = (S, id) => { const f = find(S, id); return !f ? '' : f.list === 'openings' ? NAME[f.o.kind] : f.list === 'halls' ? HALLS[f.o.kind].name : f.list === 'braces' ? BRACES[f.o.kind].name + ' buttress' : NAME[f.list]; };
/** Settings of a part that stands. Each row carries its current value in metres. */
export function rowsOf(plan, id) {
  const S = plan.s, m = plan.m, f = find(S, id); if (!f) return []; const o = f.o, v = (r, x) => ({ ...r, value: x });
  switch (f.list) {
    case 'towers': { const b = 2 * m.towerR * (.55 + .45 * o.k), h = m.towerH * o.k; return [v(row('w', 'Width', b, .6, 2), b * (o.w || 1)), v(row('h', 'Height', h, .5, 2.2), h * (o.h || 1)), v(RISE(), o.y || 0)]; }
    case 'walls': { const w = plan.W.get(id), b = w.h / (o.h || 1); return [v(row('h', 'Height', b, .55, 1.9), w.h), v(row('w', 'Thickness', m.wallT, .7, 2), w.t), v(RISE(), Math.min(w.e0, w.e1))]; }
    case 'bridges': { const B = plan.B.get(id); return B ? [v(row('w', 'Width', m.bridgeW, .65, 1.9), B.w), ...(B.docks ? [] : [v(row('len', 'Length', 1, 4.4, 15, { step: .25 }), B.L)]), v(row('ang', 'Turn', 1, -40, 40, { unit: '°', step: 1 }), Math.round((o.ang || 0) * 180 / PI))] : []; }
    case 'halls': { const K = HALLS[o.kind], H = plan.H.get(id); return [v(row('w', 'Length', K.w, .45, 2.2), H.W), v(row('d', 'Width', K.d, .6, 2), H.D), v(row('h', 'Height', K.h, .5, 2.2), H.H), v(RISE(), H.y), ...(o.fix === undefined ? [v(row('r', 'Turn', 1, -180, 180, { unit: '°', step: 5 }), Math.round((o.r || 0) * 180 / PI))] : [])]; }
    case 'braces': { const K = BRACES[o.kind], X = plan.X.get(id); return X ? [v(row('h', 'Height', X.yT / (o.h || 1), .35, 1.15), X.yT), ...(K.fly && !X.link ? [v(row('len', 'Reach', 1, 1.5, 8), X.L)] : []), v(row('w', 'Thickness', .52, .6, 2.2), X.w)] : []; }
    case 'openings': { const z = plan.size(o), bw = z.w / (o.kw || 1), bh = z.h / (o.kh || 1), g = o.kind === 'gate' || o.kind === 'door', top = Math.max(.4, plan.headroom(o)); return [v(row('kw', 'Width', bw, g ? .7 : .4, g ? 1.7 : 1.9), z.w), ...(o.sh === 'circle' ? [] : [v({ ...row('kh', 'Height', bh, g ? .7 : .35, g ? 1.7 : 2), max: Math.min(bh * 2, g ? 9 : top - .2) }, z.h)]), ...(g ? [] : [v({ ...row('v', 'Elevation', 1, 0, 1), min: .2, max: Math.max(.25, top - z.h) }, plan.O.get(id).v)])]; }
  } return [];
}
/** Set one value (in metres or degrees). Returns a state, or null when it cannot go there. */
export function setDim(plan, id, k, val, ctx) {
  const S = clone(plan.s), f = find(S, id), R = rowsOf(plan, id).find(r => r.k === k); if (!f || !R) return null; const o = f.o; val = clamp(Math.round(val / R.step) * R.step, R.min, R.max); const q = r3(val / R.base), was = f.list === 'halls' ? plan.H.get(id) : null, set = (key, x, d) => { if (Math.abs(x - d) < .004) delete o[key]; else o[key] = x; };
  if (f.list === 'walls' && k === 'y') { const w = plan.W.get(id), dy = val - Math.min(w.e0, w.e1); for (const t of S.towers) if (t.id === w.A.id || t.id === w.B.id) t.y = Math.max(0, Math.round(((t.y || 0) + dy) * 4) / 4); }
  else if (k === 'y') { set('y', r3(val), 0); if (o.y === undefined) delete o.y; } else if (k === 'ang' || k === 'r') o[k] = r3(val * PI / 180); else if (k === 'len') o.len = r3(val); else if (k === 'v') o.v = r3(val); else set(k, q, 1);
  if (was && (k === 'w' || k === 'd') && o.fix !== undefined) { // keep the side that joins the castle where it is
    const dw = (HALLS[o.kind].w * (o.w || 1) - was.W) / 2, dd = (HALLS[o.kind].d * (o.d || 1) - was.D) / 2; if (o.fix === 3 && k === 'w') { o.x = r3(o.x + was.c * dw); o.z = r3(o.z - was.s * dw); } if (o.fix === 2 && k === 'd') { o.x = r3(o.x + was.s * dd); o.z = r3(o.z + was.c * dd); } }
  let P = new Plan(S, plan.m, ctx?.land); if (f.list === 'towers' && k === 'w') { if (!relax(P, id)) return null; P = new Plan(S, plan.m, ctx?.land); } return clash(P, id, plan) ? null : S;
}
/** Slide the openings of a tower's walls apart after the walls changed length. False when they no longer fit. Edits the state behind P. */
function relax(P, tid) {
  for (const w of P.W.values()) {
    if (w.A.id !== tid && w.B.id !== tid) continue; const Q = P.openingsOn(w.id).map(o => { const z = P.size(o), g = o.kind === 'gate', v = o.v || 0; return { o, g, u: w.u(o.s), h: z.w / 2, e: z.w / 2 + (g ? P.m.gatePad ?? .55 : .05), v, t: v + z.h }; }).sort((a, b) => a.u - b.u); if (!Q.length) continue;
    const lo = q => w.r0 + q.e, hi = q => w.L - w.r1 - q.e, u0 = Q.map(q => q.u), meet = (a, b) => a.v < b.t + .1 && b.v < a.t + .1, over = (a, b) => a.h + b.h + .12 - (b.u - a.u); if (Q.some(q => hi(q) < lo(q))) return false;
    for (let k = 0; k < 40; k++) { let hit = false; for (const q of Q) q.u = clamp(q.u, lo(q), hi(q)); for (let i = 0; i < Q.length; i++) for (let j = i + 1; j < Q.length; j++) { const a = Q[i], b = Q[j], d = over(a, b); if (d < .004 || !meet(a, b)) continue; hit = true; const f = a.g === b.g ? .5 : a.g ? .15 : .85; a.u -= d * f; b.u += d * (1 - f); } if (!hit) break; }
    for (let i = 0; i < Q.length; i++) { const q = Q[i]; if (q.u < lo(q) - .03 || q.u > hi(q) + .03) return false; for (let j = i + 1; j < Q.length; j++) if (meet(q, Q[j]) && over(q, Q[j]) > .1) return false; }
    Q.forEach((q, i) => { if (Math.abs(q.u - u0[i]) > .003) q.o.s = r3(w.sOf(clamp(q.u, lo(q), hi(q)))); });
  } return true;
}
/** Things that must not run into each other after a resize or a move. Trouble that was there before is not held against it. */
function clash(P, id, before) {
  const hits = (P, id, pad = 1) => {
    const n = [], t = P.T.get(id), h = P.H.get(id), S = P.s;
    if (t) { for (const q of S.towers) if (q !== t && Math.hypot(q.x - t.x, q.z - t.z) < P.tr(q) + P.tr(t) + .35) n.push(q.id); for (const w of P.W.values()) if ((w.A === t || w.B === t) && w.L - w.r0 - w.r1 < 1.6) n.push(w.id); }
    if (h) { for (const q of P.H.values()) if (q !== h && hallD(h, q.x, q.z) < -.2) n.push(q.id); for (const q of S.towers) if (hallD(h, q.x, q.z) < -P.tr(q) * .5) n.push(q.id); }
    const f = find(S, id), all = t || h || P.W.has(id) ? P.openingsOn(id) : f?.list === 'openings' ? [f.o] : []; for (const o of all) { const id = o.id, w = P.W.get(o.host), z = P.size(o), H = P.H.get(o.host); for (const q of P.openingsOn(o.host)) { if (q.id === id) continue; const y = P.size(q); if (H && Math.floor(q.s) !== Math.floor(o.s)) continue; const L = w ? w.L : H ? H.side(Math.floor(o.s)).L : TAU * P.tr(P.T.get(o.host)); let d = Math.abs(q.s - o.s); if (!w && !H) d = Math.min(d, 1 - d); if (d * L < (z.w + y.w) / 2 + .08 * pad && o.v < q.v + y.h + .1 * pad && o.v + z.h > q.v - .1 * pad) n.push(id + q.id); } if (w) { const u = w.u(o.s), pad = o.kind === 'gate' ? P.m.gatePad ?? .55 : 0; if (u - z.w / 2 - pad < w.r0 - .02 || u + z.w / 2 + pad > w.L - w.r1 + .02) n.push('end'); if (o.kind === 'gate' && z.h > w.h + .4) n.push('top'); } if (H) { const L = H.side(Math.floor(o.s)).L, u = (o.s % 1) * L; if (u - z.w / 2 < .2 || u + z.w / 2 > L - .2) n.push('end'); } }
    return n;
  }; return [1, 0].some(pad => { const was = new Set(hits(before, id, pad)); return hits(P, id, pad).some(k => !was.has(k)); });
}

/**
 * Handles for direct manipulation. cam: {r: screen right, t: toward the viewer (level)}.
 * Each: {k, p: world point, a: unit axis, f: value change per world unit along it}
 */
export function gripsOf(plan, id, cam) {
  const f = find(plan.s, id), m = plan.m; if (!f) return []; const o = f.o, Y = [0, 1, 0], has = new Set(rowsOf(plan, id).map(r => r.k)), G = [], add = (k, p, a, x) => { if (has.has(k)) G.push({ k, p, a, f: x }); };
  if (f.list === 'towers') { const R = plan.tr(o), H = plan.th(o), y = o.y || 0; add('h', [o.x, y + H + m.roofH * plan.tk(o) + 1.7, o.z], Y, 1); add('w', [o.x + cam.r[0] * (R + .75), y + H * .5, o.z + cam.r[2] * (R + .75)], cam.r, 2); add('y', [o.x + cam.t[0] * (R + .5), y + .1, o.z + cam.t[2] * (R + .5)], Y, 1); }
  if (f.list === 'walls') { const w = plan.W.get(id), c = (w.r0 + w.L - w.r1) / 2, sd = w.nx * cam.t[0] + w.nz * cam.t[2] < 0 ? -1 : 1, u = mix(c, w.r0, .62); add('h', w.at(c, w.h + .9, 0), Y, 1); add('w', w.at(u, w.h * .62, sd * (w.t / 2 + .35)), [w.nx * sd, 0, w.nz * sd], 2); add('y', w.at(u, .05, sd * (w.t / 2 + .5)), Y, 1); }
  if (f.list === 'bridges') { const B = plan.B.get(id); if (!B) return G; const x = [B.dz, 0, -B.dx], sd = x[0] * cam.r[0] + x[2] * cam.r[2] < 0 ? -1 : 1, at = (k, s) => [B.p0[0] + B.dx * k + x[0] * s, mix(B.e0, B.e1, k / B.L) + .5, B.p0[2] + B.dz * k + x[2] * s]; add('w', at(B.L * .5, sd * (B.w / 2 + .5)), x.map(q => q * sd), 2); add('len', at(B.L + 2.2, 0), [B.dx, 0, B.dz], 1); }
  if (f.list === 'halls') { const h = plan.H.get(id), sd = i => { const q = h.side(i); return q.nx * cam.t[0] + q.nz * cam.t[2]; }, a = o.fix === 3 ? 1 : sd(1) >= sd(3) ? 1 : 3, b = o.fix === 2 ? 0 : sd(0) >= sd(2) ? 0 : 2, qa = h.side(a), qb = h.side(b), y = h.y; add('h', [h.x, y + h.H + h.rise + 1.3, h.z], Y, 1); add('w', [qa.o[0] + qa.nx * .55, y + h.H * .55, qa.o[1] + qa.nz * .55], [qa.nx, 0, qa.nz], o.fix === 3 ? 1 : 2); add('d', [qb.o[0] + qb.nx * .55, y + h.H * .55, qb.o[1] + qb.nz * .55], [qb.nx, 0, qb.nz], o.fix === 2 ? 1 : 2); add('y', [h.x + (qa.o[0] - h.x + qb.o[0] - h.x) * 1.08, y + .1, h.z + (qa.o[1] - h.z + qb.o[1] - h.z) * 1.08], Y, 1); }
  if (f.list === 'braces') { const X = plan.X.get(id); if (!X) return G; const n = [X.nx, 0, X.nz], x = [X.nz, 0, -X.nx], sd = x[0] * cam.r[0] + x[2] * cam.r[2] < 0 ? -1 : 1, at = (d, y, s = 0) => [X.p0[0] + n[0] * d + x[0] * s, X.y0 + y, X.p0[2] + n[2] * d + x[2] * s]; add('h', at(.3, X.yT + .8), Y, 1); add('len', at(X.L + 1.1, X.base + (X.yT - X.base) * .3), n, 1); add('w', at(X.L * .96, X.base + (X.yT - X.base) * .55, sd * (X.w + .4)), x.map(q => q * sd), 2); }
  if (f.list === 'openings') { const a = plan.openingAt(plan.O.get(id)), z = plan.size(o); if (!a) return G; const back = a.wall && a.nx * cam.t[0] + a.nz * cam.t[2] < 0 ? -1 : 1, off = back < 0 ? -a.wall.t - .12 : .12, u = [a.nz, 0, -a.nx], sd = u[0] * cam.r[0] + u[2] * cam.r[2] < 0 ? -1 : 1, at = (s, y) => [a.p[0] + a.nx * off + u[0] * s, a.p[1] + y, a.p[2] + a.nz * off + u[2] * s]; add('kh', at(0, z.h + .45), Y, 1); add('kw', at(sd * (z.w / 2 + .45), z.h * .45), u.map(q => q * sd), 2); add('v', at(0, -.45), Y, 1); }
  return G;
}
/** Where to hang the highlight for a selected opening. */
export function spotOf(plan, id) { const f = find(plan.s, id); if (f?.list !== 'openings') return null; const a = plan.openingAt(f.o), z = plan.size(f.o); return a && { host: f.o.host, at: [a.p[0], a.p[1] + z.h / 2, a.p[2]], sz: Math.max(z.w, z.h) }; }

/** The castle without the part being dragged, for picking. */
export function lifted(plan, id, land) { const S = clone(plan.s), f = find(S, id); if (!f) return null; S[f.list] = S[f.list].filter(x => x.id !== id); if (f.list === 'towers') S.walls = S.walls.filter(w => w.a !== id && w.b !== id); return new Plan(S, plan.m, land); }
/** Drop a part somewhere else. base comes from lifted(). Keeps its size, windows, buttresses and bridge. */
export function moveTo(plan, base, id, hit, ctx) {
  const f = find(plan.s, id), o = f.o, keep = (list, extra) => { const r = fit({ openings: o.kind, halls: 'hall', braces: 'brace' }[list], base, hit, { ...ctx, ...extra }); if (!r.ok) return r; const n = r.state, q = n[list].pop(), k = { ...o, ...q, id }; if (list === 'halls') { n.openings = n.openings.filter(x => x.host !== q.id); for (const p of ['y', 'on', 'fix', 'w', 'd', 'h']) if (q[p] === undefined) delete k[p]; } n[list].splice(plan.s[list].findIndex(x => x.id === id), 0, k); return { ...r, state: n, id }; };
  if (f.list === 'openings') { if (o.kind === 'door') return { ok: false, note: 'Doors stay where the building needs them' }; return keep('openings', { w: o.kw, h: o.kh }); }
  if (f.list === 'halls') return keep('halls', { kind: o.kind, w: o.w, d: o.d, h: o.h, y: 0 });
  if (f.list === 'braces') return keep('braces', { kind: o.kind, w: o.w, h: o.h, n: 1 });
  if (f.list === 'towers') {
    const r = fit('tower', base, hit.type === 'ground' ? hit : { type: 'ground', p: hit.ground || hit.p, ground: hit.ground || hit.p }, { ...ctx, k: o.k, w: o.w, h: o.h, y: 0 }); if (!r.ok) return r; const q = r.state.towers.at(-1), S = clone(plan.s), t = S.towers.find(x => x.id === id); t.x = q.x; t.z = q.z; const P = new Plan(S, plan.m, ctx.land);
    const far = [...P.W.values()].find(w => (w.A.id === id || w.B.id === id) && (w.L > 22 || w.L - w.r0 - w.r1 < 1.6)); if (far) return { ok: false, note: far.L > 22 ? 'Its wall cannot reach that far' : 'Too close, the wall has no room', at: [t.x, 0, t.z] }; if (!relax(P, id)) return { ok: false, note: 'Too close, the wall needs that length for its openings', at: [t.x, 0, t.z] }; return { ok: true, state: S, note: P.W.size && [...P.W.values()].some(w => w.A.id === id || w.B.id === id) ? 'Tower moves and its walls follow' : 'Tower moves here', at: [t.x, 0, t.z], id, guides: r.guides };
  }
  return { ok: false, note: 'This part follows what it is built on' };
}
