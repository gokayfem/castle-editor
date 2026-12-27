// What a castle is made of, as content-addressed parts. Runs on the main thread and in the build workers.
import * as THREE from 'three';
import * as B from './kit/parts.js';
import { Geo } from './core/geo.js';
import { Plan } from './core/castle.js';

const f2 = x => Math.round(x * 100) / 100, M4 = () => new THREE.Matrix4(), at = (x, y, z, r = 0) => M4().makeRotationY(r).setPosition(x, y, z);
export const planFor = (st, state) => new Plan(state, st.metrics, st.land);

export function partsOf(st, plan) {
  const k = st.kit, P = [], op = o => [o.kind[0], f2(o.s * 40), f2(o.v), o.k || '', f2(o.kw || 1), f2(o.kh || 1), o.sh || ''].join(), { land } = plan;
  plan.s.towers.forEach((t, i) => {
    const seed = +t.id.slice(1) || 1, v = k.towerVariant ? k.towerVariant(i, t) : 0, y = t.y || 0, m = at(t.x, y, t.z), c = [t.x, y, t.z], z = `${t.k}/${f2(t.w || 1)}/${f2(t.h || 1)}`;
    P.push({ key: `tb/${z}/${seed}/${v}/${plan.openingsOn(t.id).map(op).join(';')}`, m, id: t.id, c, build: g => B.towerBody(g, st, plan, t) }, { key: `tt/${z}/${v}`, m, id: t.id, c, build: g => B.towerTop(g, st, plan, t, i) });
  });
  for (const f of plan.W.values()) { const flat = f.e0 === f.e1, y = flat ? f.e0 : 0; P.push({ key: `w/${f2(f.L)}/${f2(f.r0)}/${f2(f.r1)}/${f2(f.h)}/${f2(f.t)}/${flat ? '' : f2(f.e0) + '~' + f2(f.e1)}/${f.id}/${plan.openingsOn(f.id).map(o => f2(f.u(o.s)) + op(o)).sort().join(';')}`, m: at(f.A.x, y, f.A.z, f.rot), id: f.id, c: [(f.A.x + f.B.x) / 2, y, (f.A.z + f.B.z) / 2], build: g => B.wall(g, st, plan, f) }); }
  for (const f of plan.H.values()) { const m = at(f.x, f.y, f.z, f.r), c = [f.x, f.y, f.z], z = `${f.kind}/${f2(f.W)}/${f2(f.D)}/${f2(f.H)}/${f.lean ? 1 : 0}/${f.id}`; P.push({ key: `hb/${z}/${plan.openingsOn(f.id).map(op).join(';')}`, m, id: f.id, c, build: g => B.hall(g, st, plan, f) }, { key: `hr/${z}`, m, id: f.id, c, build: g => B.hallRoof(g, st, plan, f) }); }
  for (const b of plan.X.values()) P.push({ key: `x/${b.kind}/${[b.L, b.w, b.yT, b.yE, b.base].map(f2).join()}/${b.link ? 1 : 0}${b.wet ? 1 : 0}/${b.id}`, m: at(b.p0[0], b.y0, b.p0[2], b.rot), id: b.id, c: [b.p0[0], b.y0, b.p0[2]], shore: b.wet, build: g => B.brace(g, st, plan, b) });
  for (const b of plan.B.values()) P.push({ key: `b/${f2(b.L)}/${f2(b.w)}/${f2(b.e0)}/${f2(b.e1)}/${b.id}/${b.docks ? 1 : 0}`, m: at(b.p0[0], b.e0, b.p0[2], b.rot), id: b.id, c: b.p0, shore: true, build: g => B.bridge(g, st, plan, b) });
  const isl = plan.s.towers.map(t => [t.x, t.z, t.k, t.w || 1, t.y || 0].map(f2)).join() + '|' + plan.s.walls.map(w => w.a + w.b).join() + '|' + [...plan.W.values()].filter(f => f.e0 !== f.e1 || f.e0).map(f => [f.t, ...f.flat.flat()].map(f2)).join() + '|' + [...plan.H.values()].map(h => [h.x, h.z, h.r, h.W, h.D, h.y].map(f2)).join() + '|' + land.islets.map(s => f2(s.x) + ',' + f2(s.z) + ',' + f2(s.dx) + ',' + f2(s.b)).join() + '|' + [...plan.B.values()].map(b => [b.docks ? 1 : 0, b.p1[0], b.p1[2], b.e0].map(f2)).join(), O = [0, 0, 0], some = plan.s.towers.length + plan.H.size > 0;
  if (some) P.push({ key: 'isl/' + isl, m: M4(), slow: true, shore: true, c: O, build: g => B.island(g, st, plan) });
  if (some && k.dress) P.push({ key: 'dress/' + isl + '|' + [...plan.X.values()].map(b => f2(b.p1[0]) + f2(b.p1[2])).join(), m: M4(), slow: true, c: O, build: g => B.dress(g, st, plan) });
  if (k.env) P.push({ key: 'env/' + (k.envLocal ? isl : ''), m: M4(), slow: true, env: true, c: O, shore: !!k.envShore, build: g => B.env(g, st, plan) });
  if (k.water) P.push({ key: 'water/' + (k.waterLocal ? isl : ''), m: M4(), slow: true, water: true, env: true, c: O, build: g => B.water(g, st, plan) });
  for (const p of P) { const e = p.m.elements; p.slot = p.key.slice(0, p.key.indexOf('/')); p.tag = p.key + '@' + [e[0], e[2], e[12], e[13], e[14]].map(f2).join(); } return P;
}
export function buildArrays(p) { const g = new Geo(); p.build(g); return g.arrays(); }

/** Worker side: build the requested keys for one state and hand the buffers over. */
export function serve(STYLES) {
  self.onmessage = e => {
    const { job, style, state, keys } = e.data, st = STYLES.find(s => s.id === style), want = new Set(keys), out = [], xfer = [];
    let error; const fail = err => { error = String(err && err.stack || err); }, put = (k, a) => { out.push([k, a]); xfer.push(a.position.buffer, a.normal.buffer, a.aLoc.buffer, a.aDat.buffer, a.index.buffer); };
    try { for (const p of partsOf(st, planFor(st, state))) if (want.has(p.key)) { want.delete(p.key); let a; try { a = buildArrays(p); } catch (err) { fail(err); a = new Geo().arrays(); } put(p.key, a); } } catch (err) { fail(err); }
    for (const k of want) put(k, new Geo().arrays()); // never leave a part unanswered: the stage would ask for it again and again
    self.postMessage({ job, style, out, error }, xfer);
  };
}
