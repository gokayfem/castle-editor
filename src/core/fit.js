// Fit solver. It never edits the live castle: it returns a full candidate state plus a sentence explaining the fit.
// The renderer diffs candidate against current, so the preview *is* the result. The rule for each part is in src/parts.
import { TAU } from './rng.js';
import { Plan, EXTRAS, remove, strand } from './castle.js';
import { PART } from '../parts/index.js';
import { seedIds, no, yes } from './fitkit.js';

/**
 * tool: id of a part definition, or erase.
 * opt: {k, w, h, d, y: size of the new part, kind, n: buttresses in a row, land, eye}
 */
export function fit(tool, plan, hit, opt = {}) {
  const S = plan.s, m = plan.m, G = hit.ground || hit.p; seedIds(S); if (hit.type === 'none' && !G) return no('Point at the castle or the ground');
  const F = { plan, S, m, G, hit, opt, redo: n => new Plan(n, m, opt.land || {}) }; const r = tool === 'erase' ? erase(F) : PART[tool].fit(F); if (!r.ok || !r.state.extras.length && !r.state.grounds.length) return r;
  const q = strand(r.state, F.redo(r.state)); if (!q.lost.length) return r; if (q.lost.some(e => e.id === r.id)) return no('There is no water this way', G); return { ...r, state: q.S, note: `${r.note} and the ${q.lost[0].kind}${q.lost.length > 1 ? 's make' : ' makes'} way` };
}
function erase({ plan, S, G, hit }) {
  let id = null, kind = '';
  if (hit.type === 'bridge') { id = hit.id; kind = 'bridge'; } if (hit.type === 'brace') { id = hit.id; kind = 'buttress'; } if (hit.type === 'extra') { id = hit.id; kind = EXTRAS[plan.E.get(id).kind].name.toLowerCase(); } if (hit.type === 'ground' && hit.under) { id = hit.under; kind = plan.G.get(id).kind; }
  if (['wall', 'tower', 'hall'].includes(hit.type)) { const o = openingUnder(plan, hit); if (o?.by) { id = o.by; kind = plan.E.get(id).kind; } else if (o) { id = o.id; kind = o.kind; } else { id = hit.id; kind = hit.type === 'hall' ? plan.H.get(hit.id).k.name.toLowerCase() : hit.type; } }
  if (!id) return no('Point at the part to remove', G); const n = remove(S, id), dn = k => S[k].length - n[k].length, lost = [], hole = ['gate', 'window', 'door'].includes(kind);
  if (kind === 'tower' && dn('walls')) lost.push(dn('walls') === 1 ? 'its wall' : `its ${dn('walls')} walls`); const op = dn('openings') - (hole ? 1 : 0); if (op && hit.type !== 'hall' && hit.type !== 'extra' && !plan.E.has(id)) lost.push(op === 1 ? '1 opening' : `${op} openings`); if (kind !== 'buttress' && dn('braces')) lost.push(dn('braces') === 1 ? 'its buttress' : 'its buttresses'); if (kind !== 'bridge' && dn('bridges')) lost.push('the bridge'); const ex = dn('extras') - (S.extras.some(e => e.id === id) ? 1 : 0); if (ex) lost.push(ex === 1 ? 'what is fixed to it' : `${ex} extensions`); if (hit.type !== 'ground' && dn('grounds')) lost.push(dn('grounds') === 1 ? 'its path' : 'its paths');
  return yes(n, (hole ? `Fill the ${kind} back in` : `Remove the ${kind}`) + (lost.length ? ` with ${lost.join(', ').replace(/, ([^,]*)$/, ' and $1')}` : ''), { at: hit.p, id, erase: true });
}
/** The opening under the pointer on a wall, tower or building. */
export function openingUnder(plan, hit) {
  const w = plan.W.get(hit.id), t = plan.T.get(hit.id), h = plan.H.get(hit.id), sd = h && h.side(hit.side).L, u = w ? hit.u : t ? hit.s * TAU * plan.tr(t) : hit.s * sd; let r = null;
  for (const o of plan.openingsOn(hit.id)) { if (h && Math.floor(o.s) !== hit.side) continue; const z = plan.size(o), c = w ? w.u(o.s) : t ? o.s * TAU * plan.tr(t) : o.s * sd; if (Math.abs(u - c) < z.w / 2 + .15 && hit.v > o.v - .15 && hit.v < o.v + z.h + .15) r = o; } return r;
}
