// Height, width, elevation and the rest: setting them on a part that stands, and moving a finished part somewhere else. What
// can be set, and the handles that set it, come from the part's definition. All of it returns new states, like the solver.
import { clamp, PI, TAU } from './rng.js';
import { r3, clone } from './fitkit.js';
import { hallD } from './foot.js';
import { BRACES, Plan, find, strand } from './castle.js';
import { PART, defOf } from '../parts/index.js';
import { fit } from './fit.js';

/** Settings for a part that is about to be placed. */
export const rowsNew = (tool, m, o) => PART[tool]?.rowsNew(m, o) || [];
export const nameOf = (S, id) => { const f = find(S, id); return f ? defOf(f.list).name(f.o) : ''; };
/** Settings of a part that stands. Each row carries its current value in metres. */
export function rowsOf(plan, id) { const f = find(plan.s, id); return f ? defOf(f.list).rows(plan, f.o) : []; }
/** Set one value (in metres or degrees). Returns a state, or null when it cannot go there. */
export function setDim(plan, id, k, val, ctx) {
  const S = clone(plan.s), f = find(S, id), R = rowsOf(plan, id).find(r => r.k === k); if (!f || !R) return null; const o = f.o; val = clamp(Math.round(val / R.step) * R.step, R.min, R.max); const q = r3(val / R.base), was = f.list === 'halls' ? plan.H.get(id) : null, set = (key, x, d) => { if (Math.abs(x - d) < .004) delete o[key]; else o[key] = x; };
  if (f.list === 'walls' && k === 'y') { const w = plan.W.get(id), dy = val - Math.min(w.e0, w.e1); for (const t of S.towers) if (t.id === w.A.id || t.id === w.B.id) t.y = Math.max(0, Math.round(((t.y || 0) + dy) * 4) / 4); }
  else if (k === 'y') { set('y', r3(val), 0); if (o.y === undefined) delete o.y; } else if (k === 'ang' || k === 'r') o[k] = r3(val * PI / 180); else if (k === 'len' || k === 'v' || R.abs) o[k] = r3(val); else set(k, q, 1);
  if (f.list === 'grounds' && o.kind === 'hill' && k === 'y') { const e = plan.G.get(id).e; o.y = r3(val); for (const l of ['towers', 'halls']) for (const t of S[l]) if (Math.abs((t.y || 0) - e) < .02 && plan.G.get(id).d(t.x, t.z) < .2) t.y = o.y; } // what stands on the hill rides along
  if (was && (k === 'w' || k === 'd') && o.fix !== undefined) { // keep the side that joins the castle where it is
    const is = plan.hallFrame(o), dw = (is.W - was.W) / 2, dd = (is.D - was.D) / 2; if (o.fix === 3 && dw) { o.x = r3(o.x + was.c * dw); o.z = r3(o.z - was.s * dw); } if (o.fix === 2 && dd) { o.x = r3(o.x + was.s * dd); o.z = r3(o.z + was.c * dd); } }
  let P = new Plan(S, plan.m, ctx?.land); if (f.list === 'towers' && k === 'w') { if (!relax(P, id)) return null; P = new Plan(S, plan.m, ctx?.land); } if (clash(P, id, plan)) return null; const left = strand(S, P); return left.lost.some(e => e.id === id) ? null : left.S;
}
/** Slide the openings of a tower's walls apart after the walls changed length. False when they no longer fit. Edits the state behind P. */
function relax(P, tid) {
  for (const w of P.W.values()) {
    if (w.A.id !== tid && w.B.id !== tid) continue; const Q = P.openingsOn(w.id).map(o => { const z = P.size(o), g = o.kind === 'gate', v = o.v || 0; return { o, g, u: w.u(o.s), h: z.w / 2, e: z.w / 2 + (g ? P.m.gatePad ?? .55 : .05), v, t: v + z.h, fx: o.by ? w.u(o.s) : null }; }).sort((a, b) => a.u - b.u); if (!Q.length) continue; // doorways of stairs and balconies stay with them
    const lo = q => q.fx ?? w.r0 + q.e, hi = q => q.fx ?? w.L - w.r1 - q.e, u0 = Q.map(q => q.u), meet = (a, b) => a.v < b.t + .1 && b.v < a.t + .1, over = (a, b) => a.h + b.h + .12 - (b.u - a.u); if (Q.some(q => hi(q) < lo(q))) return false;
    for (let k = 0; k < 40; k++) { let hit = false; for (const q of Q) q.u = clamp(q.u, lo(q), hi(q)); for (let i = 0; i < Q.length; i++) for (let j = i + 1; j < Q.length; j++) { const a = Q[i], b = Q[j], d = over(a, b); if (d < .004 || !meet(a, b)) continue; hit = true; const f = a.fx !== null ? 0 : b.fx !== null ? 1 : a.g === b.g ? .5 : a.g ? .15 : .85; a.u -= d * f; b.u += d * (1 - f); } if (!hit) break; }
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
    const f = find(S, id), all = t || h || P.W.has(id) ? P.openingsOn(id) : f?.list === 'openings' ? [f.o] : f?.list === 'extras' && f.o.host ? P.openingsOn(f.o.host).filter(o => o.by === id) : []; for (const o of all) { const id = o.id, w = P.W.get(o.host), z = P.size(o), H = P.H.get(o.host); for (const q of P.openingsOn(o.host)) { if (q.id === id || q.by && q.by === o.by) continue; const y = P.size(q); if (H && Math.floor(q.s) !== Math.floor(o.s)) continue; const L = w ? w.L : H ? H.side(Math.floor(o.s)).L : TAU * P.tr(P.T.get(o.host)); let d = Math.abs(q.s - o.s); if (!w && !H) d = Math.min(d, 1 - d); if (d * L < (z.w + y.w) / 2 + .08 * pad && o.v < q.v + y.h + .1 * pad && o.v + z.h > q.v - .1 * pad) n.push(id + q.id); } if (w) { const u = w.u(o.s), pad = o.kind === 'gate' ? P.m.gatePad ?? .55 : 0; if (u - z.w / 2 - pad < w.r0 - .02 || u + z.w / 2 + pad > w.L - w.r1 + .02) n.push('end'); if (o.kind === 'gate' && z.h > w.h + .4) n.push('top'); } if (H) { const L = H.side(Math.floor(o.s)).L, u = (o.s % 1) * L; if (u - z.w / 2 < .2 || u + z.w / 2 > L - .2) n.push('end'); } }
    return n;
  }; return [1, 0].some(pad => { const was = new Set(hits(before, id, pad)); return hits(P, id, pad).some(k => !was.has(k)); });
}

/**
 * Handles for direct manipulation. cam: {r: screen right, t: toward the viewer (level)}.
 * Each: {k, p: world point, a: unit axis, f: value change per world unit along it}
 */
export function gripsOf(plan, id, cam) {
  const f = find(plan.s, id); if (!f) return []; const has = new Set(rowsOf(plan, id).map(r => r.k)), G = []; defOf(f.list).grips(plan, f.o, cam, (k, p, a, x) => { if (has.has(k)) G.push({ k, p, a, f: x }); }); return G;
}
/** Where to hang the highlight for a selected opening. */
export function spotOf(plan, id) { const f = find(plan.s, id); if (f?.list !== 'openings') return null; const a = plan.openingAt(f.o), z = plan.size(f.o); return a && { host: f.o.host, at: [a.p[0], a.p[1] + z.h / 2, a.p[2]], sz: Math.max(z.w, z.h) }; }

/** The castle without the part being dragged, for picking. */
export function lifted(plan, id, land) { const S = clone(plan.s), f = find(S, id); if (!f) return null; S[f.list] = S[f.list].filter(x => x.id !== id); S.openings = S.openings.filter(o => o.by !== id); if (f.list === 'towers') S.walls = S.walls.filter(w => w.a !== id && w.b !== id); return new Plan(S, plan.m, land); }
/** Drop a part somewhere else. base comes from lifted(). Keeps its size, windows, buttresses and bridge. */
export function moveTo(plan, base, id, hit, ctx) { const r = shift(plan, base, id, hit, ctx); if (!r.ok || !r.state.extras.length && !r.state.grounds.length) return r; const q = strand(r.state, new Plan(r.state, plan.m, ctx?.land)); return q.lost.some(e => e.id === id) ? { ok: false, note: 'There is no water this way', at: r.at } : { ...r, state: q.S }; }
function shift(plan, base, id, hit, ctx) {
  const f = find(plan.s, id), o = f.o, keep = (list, extra) => { const r = fit(list === 'openings' ? o.kind : defOf(list).id, base, hit, { ...ctx, ...extra }); if (!r.ok) return r; const n = r.state, q = n[list].pop(), k = { ...o, ...q, id }; for (const p of n.openings) if (p.by === q.id) p.by = id; if (list === 'extras') for (const p of ['side', 'hh', 't', 'dir', 'w', 'd', 'boat', 'len']) if (q[p] === undefined) delete k[p]; if (list === 'halls') { n.openings = n.openings.filter(x => x.host !== q.id); for (const p of ['y', 'on', 'fix', 'w', 'd', 'h']) if (q[p] === undefined) delete k[p]; } n[list].splice(plan.s[list].findIndex(x => x.id === id), 0, k); return { ...r, state: n, id }; };
  if (f.list === 'openings') { if (o.kind === 'door') return { ok: false, note: 'Doors stay where the building needs them' }; return keep('openings', { w: o.kw, h: o.kh }); }
  if (f.list === 'halls') return keep('halls', { kind: o.kind, w: o.w, d: o.d, h: o.h, y: 0 });
  if (f.list === 'extras') return keep('extras', { kind: o.kind, w: o.w, d: o.d, hh: o.hh });
  if (f.list === 'grounds') { if (o.kind === 'path') return keep('grounds', { kind: 'path', w: o.w }); const was = plan.G.get(id), r = keep('grounds', { kind: o.kind, w: o.w, d: o.d, y: o.y }); if (r.ok && was.e > 0) for (const l of ['towers', 'halls']) for (const t of r.state[l]) if (Math.abs((t.y || 0) - was.e) < .02 && was.d(t.x, t.z) < .2 && Math.hypot(r.at[0] - t.x, r.at[2] - t.z) > Math.max(was.a, was.b)) delete t.y; return r; }
  if (f.list === 'braces') return keep('braces', { kind: o.kind, w: o.w, h: o.h, n: 1 });
  if (f.list === 'towers') {
    const r = fit('tower', base, hit.type === 'ground' ? hit : { type: 'ground', p: hit.ground || hit.p, ground: hit.ground || hit.p }, { ...ctx, k: o.k, w: o.w, h: o.h, y: 0 }); if (!r.ok) return r; const q = r.state.towers.at(-1), S = clone(plan.s), t = S.towers.find(x => x.id === id); t.x = q.x; t.z = q.z; const P = new Plan(S, plan.m, ctx.land);
    const far = [...P.W.values()].find(w => (w.A.id === id || w.B.id === id) && (w.L > 22 || w.L - w.r0 - w.r1 < 1.6)); if (far) return { ok: false, note: far.L > 22 ? 'Its wall cannot reach that far' : 'Too close, the wall has no room', at: [t.x, 0, t.z] }; if (!relax(P, id)) return { ok: false, note: 'Too close, the wall needs that length for its openings', at: [t.x, 0, t.z] }; return { ok: true, state: S, note: P.W.size && [...P.W.values()].some(w => w.A.id === id || w.B.id === id) ? 'Tower moves and its walls follow' : 'Tower moves here', at: [t.x, 0, t.z], id, guides: r.guides };
  }
  return { ok: false, note: 'This part follows what it is built on' };
}
