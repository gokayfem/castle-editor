// What a castle is made of, as content-addressed parts. Runs on the main thread and in the build workers.
import * as THREE from 'three';
import * as B from './kit/parts.js';
import { Geo } from './core/geo.js';
import { Plan } from './core/castle.js';
import { MAT } from './render/common.glsl.js';

const f2 = x => Math.round(x * 100) / 100, M4 = () => new THREE.Matrix4(), at = (x, y, z, r = 0) => M4().makeRotationY(r).setPosition(x, y, z);
export const planFor = (st, state) => new Plan(state, st.metrics, st.land);

export function partsOf(st, plan) {
  const k = st.kit, P = [], op = o => [o.kind[0], f2(o.s * 40), f2(o.v), o.k || '', f2(o.kw || 1), f2(o.kh || 1), o.sh || '', o.aw ? f2(o.aw) + '/' + f2(o.ah) : ''].join(), { land } = plan;
  plan.s.towers.forEach((t, i) => {
    const seed = +t.id.slice(1) || 1, v = k.towerVariant ? k.towerVariant(i, t) : 0, y = t.y || 0, m = at(t.x, y, t.z), c = [t.x, y, t.z], z = `${t.k}/${f2(t.w || 1)}/${f2(t.h || 1)}`;
    P.push({ key: `tb/${z}/${seed}/${v}/${plan.openingsOn(t.id).map(op).join(';')}`, m, id: t.id, c, build: g => B.towerBody(g, st, plan, t) }, { key: `tt/${z}/${v}`, m, id: t.id, c, build: g => B.towerTop(g, st, plan, t, i) });
  });
  for (const f of plan.W.values()) { const flat = f.e0 === f.e1, y = flat ? f.e0 : 0; P.push({ key: `w/${f2(f.L)}/${f2(f.r0)}/${f2(f.r1)}/${f2(f.h)}/${f2(f.t)}/${flat ? '' : f2(f.e0) + '~' + f2(f.e1)}/${f.id}/${B.wallGaps(plan, f).map(g => g.map(f2).join()).join('~')}${plan.openingsOn(f.id).map(o => f2(f.u(o.s)) + op(o)).sort().join(';')}`, m: at(f.A.x, y, f.A.z, f.rot), id: f.id, c: [(f.A.x + f.B.x) / 2, y, (f.A.z + f.B.z) / 2], build: g => B.wall(g, st, plan, f) }); }
  for (const f of plan.H.values()) { const m = at(f.x, f.y, f.z, f.r), c = [f.x, f.y, f.z], z = `${f.kind}/${f2(f.W)}/${f2(f.D)}/${f2(f.H)}/${f.lean ? 1 : 0}/${f.id}`; P.push({ key: `hb/${z}/${plan.openingsOn(f.id).map(op).join(';')}`, m, id: f.id, c, build: g => B.hall(g, st, plan, f) }, { key: `hr/${z}`, m, id: f.id, c, build: g => B.hallRoof(g, st, plan, f) }); if (f.kind === 'mill' && k.sails) { const s = B.sailFrame(st, plan, f); P.push({ key: `hs/${z}`, m: at(f.x + s.z * Math.sin(f.r), f.y + s.y, f.z + s.z * Math.cos(f.r), f.r), id: f.id, c, spin: true, build: g => B.sails(g, st, plan, f, s) }); } }
  for (const b of plan.X.values()) P.push({ key: `x/${b.kind}/${[b.L, b.w, b.yT, b.yE, b.base].map(f2).join()}/${b.link ? 1 : 0}${b.wet ? 1 : 0}/${b.id}`, m: at(b.p0[0], b.y0, b.p0[2], b.rot), id: b.id, c: [b.p0[0], b.y0, b.p0[2]], shore: b.wet, build: g => B.brace(g, st, plan, b) });
  for (const b of plan.B.values()) P.push({ key: `b/${f2(b.L)}/${f2(b.w)}/${f2(b.e0)}/${f2(b.e1)}/${b.id}/${b.docks ? 1 : 0}`, m: at(b.p0[0], b.e0, b.p0[2], b.rot), id: b.id, c: b.p0, shore: true, build: g => B.bridge(g, st, plan, b) });
  for (const e of plan.E.values()) { const c = [e.x, e.y, e.z], z = `${e.kind}/${[e.w, e.d || 0, e.L || e.len || 0, e.H || e.drop || 0, e.R || 0].map(f2).join()}/${e.dir || e.side || 0}${e.up ? 'u' : ''}/${e.id}`; P.push({ key: 'e/' + z, m: at(e.x, e.y, e.z, e.rot), id: e.id, c, shore: e.kind === 'dock' || e.foot, build: g => B.extra(g, st, plan, e) }); }
  for (const q of plan.G.values()) if (q.kind === 'path') { const [x, z] = q.pts[0], y = land.lift(q.end[0], q.end[1]); P.push({ key: `pv/${q.pts.filter((_, i) => i % 3 === 0 || i === q.pts.length - 1).map(p => f2(p[0]) + ',' + f2(p[1])).join()}/${f2(q.w)}/${f2(y)}/${q.id}`, m: M4(), id: q.id, c: [x, y, z], build: g => B.paving(g, st, plan, q, y) }); }
  const own = plan.s.grounds.map(o => [o.kind[0], ...(o.kind === 'path' ? [f2(plan.G.get(o.id)?.w || 0), ...(plan.G.get(o.id)?.end || []).map(f2), o.from] : [o.x, o.z, o.w || 1, o.d || 1, o.y ?? '', o.r || 0])].join()).join(';') + '|' + [...plan.E.values()].filter(e => e.kind === 'dock').map(e => [e.x, e.z, e.rot, e.w].map(f2)).join(';');
  const isl = plan.s.towers.map(t => [t.x, t.z, t.k, t.w || 1, t.y || 0].map(f2)).join() + '|' + plan.s.walls.map(w => w.a + w.b).join() + '|' + [...plan.W.values()].filter(f => f.e0 !== f.e1 || f.e0).map(f => [f.t, ...f.flat.flat()].map(f2)).join() + '|' + [...plan.H.values()].map(h => [h.x, h.z, h.r, h.W, h.D, h.y].map(f2)).join() + '|' + land.islets.map(s => f2(s.x) + ',' + f2(s.z) + ',' + f2(s.dx) + ',' + f2(s.b)).join() + '|' + [...plan.B.values()].map(b => [b.docks ? 1 : 0, b.p1[0], b.p1[2], b.e0].map(f2)).join() + (own === '|' ? '' : '|' + own), O = [0, 0, 0], some = plan.s.towers.length + plan.H.size + plan.G.size > 0;
  if (some) P.push({ key: 'isl/' + isl, m: M4(), slow: true, shore: true, c: O, build: g => B.island(g, st, plan) });
  if (some && k.dress) P.push({ key: 'dress/' + isl + '|' + [...plan.X.values()].map(b => f2(b.p1[0]) + f2(b.p1[2])).join(), m: M4(), slow: true, c: O, build: g => B.dress(g, st, plan) });
  if (k.env) P.push({ key: 'env/' + (k.envLocal ? isl : ''), m: M4(), slow: true, env: true, c: O, shore: !!k.envShore, build: g => B.env(g, st, plan) });
  if (k.water) P.push({ key: 'water/' + (k.waterLocal ? isl : ''), m: M4(), slow: true, water: true, env: true, c: O, build: g => B.water(g, st, plan) });
  for (const p of P) { const e = p.m.elements; p.slot = p.key.slice(0, p.key.indexOf('/')); p.tag = p.key + '@' + [e[0], e[2], e[12], e[13], e[14]].map(f2).join(); } return P;
}
export function buildArrays(p, st) { const g = new Geo(); p.build(g); return st?.glass?.length ? seeThrough(g.arrays(), st.glass) : g.arrays(); }
/** Move see-through triangles to the end of the index, so they can be drawn after everything else. */
function seeThrough(a, names) {
  const ids = new Set(names.map(k => MAT[k])), I = a.index, D = a.aDat, see = [], out = new I.constructor(I.length); let n = 0;
  for (let i = 0; i < I.length; i += 3) if (ids.has(Math.round(D[I[i] * 4]))) see.push(i); else { out[n] = I[i]; out[n + 1] = I[i + 1]; out[n + 2] = I[i + 2]; n += 3; }
  if (!see.length) return a; a.solid = n; for (const i of see) { out[n] = I[i]; out[n + 1] = I[i + 1]; out[n + 2] = I[i + 2]; n += 3; } a.index = out; return a;
}

/** Worker side: build the requested keys for one state and hand the buffers over. */
export function serve(STYLES) {
  // Compute culling bounds before transfer. This scans every vertex twice,
  // so doing it when workers finish on the UI thread stalls large edits.
  const scratch = new THREE.BufferGeometry();
  self.onmessage = e => {
    const { job, style, state, keys } = e.data, st = STYLES.find(s => s.id === style), want = new Set(keys), out = [], xfer = [];
    let error; const fail = err => { error = String(err && err.stack || err); }, put = (k, a) => {
      scratch.setAttribute('position', new THREE.BufferAttribute(a.position, 3));
      scratch.computeBoundingSphere();
      const { center, radius } = scratch.boundingSphere;
      a.bounds = [center.x, center.y, center.z, radius];
      scratch.deleteAttribute('position');
      out.push([k, a]);
      xfer.push(a.position.buffer, a.normal.buffer, a.aLoc.buffer, a.aDat.buffer, a.index.buffer);
    };
    try { for (const p of partsOf(st, planFor(st, state))) if (want.has(p.key)) { want.delete(p.key); let a; try { a = buildArrays(p, st); } catch (err) { fail(err); a = new Geo().arrays(); } put(p.key, a); } } catch (err) { fail(err); }
    for (const k of want) put(k, new Geo().arrays()); // never leave a part unanswered: the stage would ask for it again and again
    self.postMessage({ job, style, out, error }, xfer);
  };
}
