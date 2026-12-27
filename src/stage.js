// Shows a castle state, and previews candidate states. The preview is whatever the candidate needs that the live castle
// does not have; replaced parts are hidden. Heavy building happens in two workers, one for masonry, one for land.
import * as THREE from 'three';
import { partsOf, planFor, buildArrays } from './parts-list.js';

const f2 = x => Math.round(x * 100) / 100;
class Builder { // latest-wins queue around one worker
  constructor(url, stage) {
    this.stage = stage;
    this.w = new Worker(url);
    this.w.onmessage = e => {
      const job = this.busy, queued = this.next;
      this.busy = this.next = null;
      stage.arrived(e.data, job);
      // The callback may already have requested a newer preview.
      if (queued && !this.busy) this.send(queued);
    };
    this.w.onerror = e => {
      e.preventDefault?.();
      this.dead = true;
      const job = this.busy, queued = this.next;
      this.busy = this.next = null;
      job?.then?.();
      queued?.then?.();
    };
  }
  send(j) {
    if (this.busy) { this.next = j; return; }
    // The other worker can request the same mesh while this worker is busy.
    const cache = this.stage.caches.get(j.style);
    const keys = [...new Set(j.keys)].filter(k => !cache?.has(k));
    if (!keys.length) { j.then?.(); return; }
    this.busy = j;
    this.w.postMessage({ job: j.job, style: j.style, state: j.state, keys });
  }
}
export class Stage {
  constructor(eng, workerUrl) {
    this.e = eng; this.caches = new Map(); this.live = new Map(); this.ghost = new Map(); this.chips = []; this.jobs = 0; this.waits = [];
    if (workerUrl) try { this.fast = new Builder(workerUrl, this); this.slow = new Builder(workerUrl, this); } catch { this.fast = this.slow = null; }
  }
  get async() { return this.fast && !this.fast.dead && !this.slow.dead; }
  cacheOf(id) { let c = this.caches.get(id); if (!c) { this.caches.set(id, c = new Map()); if (this.caches.size > 3) for (const [k, v] of this.caches) { if (k === id || k === this.st?.id) continue; for (const g of v.values()) g.dispose(); this.caches.delete(k); break; } } return c; }
  setStyle(st) { for (const m of [...this.live.values(), ...this.ghost.values(), ...this.chips.map(c => c.m)]) m.parent?.remove(m); this.live.clear(); this.ghost.clear(); this.chips = []; this.st = st; this.geo = this.cacheOf(st.id); this.stone?.dispose(); this.stone = null; this.e.water = null; this.e.setStyle(st); }
  plan(state) { return planFor(this.st, state); }
  store(cache, key, a) {
    if (cache.has(key)) return cache.get(key);
    const g = new THREE.BufferGeometry();
    let bytes = a.index.byteLength;
    for (const [k, n] of [['position', 3], ['normal', 3], ['aLoc', 3], ['aDat', 4]]) {
      g.setAttribute(k, new THREE.BufferAttribute(a[k], n));
      bytes += a[k].byteLength;
    }
    g.userData.bytes = bytes;
    g.setIndex(new THREE.BufferAttribute(a.index, 1));
    if (a.solid !== undefined) {
      const n = a.index.length;
      g.addGroup(0, a.solid, 0);
      g.addGroup(a.solid, n - a.solid, 1);
      g.addGroup(a.solid, n - a.solid, 2);
    }
    if (a.bounds) g.boundingSphere = new THREE.Sphere(new THREE.Vector3().fromArray(a.bounds), a.bounds[3]);
    else g.computeBoundingSphere();
    cache.set(key, g);
    return g;
  }
  /** Geometry now, building on this thread if it has to. */
  now(p) { return this.geo.get(p.key) || this.store(this.geo, p.key, buildArrays(p, this.st)); }
  prune() {
    // An island can outweigh hundreds of small meshes. Bound unused buffers
    // independently of mesh count and never evict live or pending previews.
    const used = new Set();
    for (const m of this.live.values()) used.add(m.geometry);
    for (const m of this.ghost.values()) used.add(m.geometry);
    if (this.want) for (const p of this.want.P) used.add(this.geo.get(p.key));
    const limit = 48 * 1024 * 1024;
    let spare = 0;
    for (const g of this.geo.values()) if (!used.has(g)) spare += g.userData.bytes;
    const trim = this.geo.size >= 120;
    for (const [k, g] of this.geo) {
      if (spare <= limit && (!trim || this.geo.size < 80)) break;
      if (used.has(g)) continue;
      spare -= g.userData.bytes;
      g.dispose();
      this.geo.delete(k);
    }
  }
  arrived(m, j) { if (m.error) console.warn(m.error); const c = this.cacheOf(m.style); for (const [k, a] of m.out) this.store(c, k, a); j.then?.(m); }
  /** Build every part of `state` for another style in the background. */
  prepare(st, state, wanted = () => true) {
    if (!this.async) return Promise.resolve();
    const cache = this.cacheOf(st.id);
    const parts = partsOf(st, planFor(st, state)).filter(p => !cache.has(p.key));
    const run = (worker, keys) => keys.length && new Promise(resolve => {
      const go = () => {
        if (!wanted() || !this.async) return resolve();
        if (worker.busy) return setTimeout(go, 15);
        worker.send({ job: ++this.jobs, style: st.id, state, keys, then: resolve });
      };
      go();
    });
    return Promise.all([run(this.fast, parts.filter(p => !p.slow).map(p => p.key)),
      run(this.slow, parts.filter(p => p.slow).map(p => p.key))]);
  }

  make(p, o) { const m = this.e.mesh(this.now(p), { shadow: !p.water && !p.spin, shore: p.shore, noCull: p.env, ...o }); m.matrixAutoUpdate = false; m.matrix.copy(p.m); m.matrixWorldNeedsUpdate = true; m.userData.part = p; (p.env ? this.e.env : this.e.castle).add(m); return m; }
  drop(map, k) { const m = map.get(k); m.parent.remove(m); map.delete(k); return m.userData.part.shore; }
  /** Make `state` the live castle. Land may follow a few frames later; the old island stays until it does. */
  set(state, anim = false) {
    const plan = this.cur = this.plan(state), P = partsOf(this.st, plan), want = new Map(P.map(p => [p.tag, p])); this.state = state; this.want = null; let shore = false, late = []; const had = new Set([...this.live.values()].map(m => m.userData.part.id));
    for (const [k, p] of want) if (!this.live.has(k)) {
      if (p.slow && !this.geo.has(p.key) && this.async) { late.push(p); continue; }
      const g = this.ghost.get(k); if (g) { this.ghost.delete(k); g.userData.ghost = 0; g.visible = true; this.live.set(k, g); shore ||= p.shore; continue; }
      const m = this.make(p); if (anim && !p.slow && !had.has(p.id)) { m.userData.pop = 0; m.userData.popC.set(...p.c); } this.live.set(k, m); shore ||= p.shore;
    }
    for (const k of [...this.ghost.keys()]) if (this.drop(this.ghost, k)) shore = true;
    const lateSlots = new Set(late.map(p => p.slot)); for (const [k, m] of [...this.live]) { const d = m.userData; if (want.has(k)) { m.visible = true; d.ghost = 0; } else if (lateSlots.has(d.part.slot)) m.visible = true; else if (this.drop(this.live, k)) shore = true; }
    if (late.length) this.slow.send({ job: ++this.jobs, style: this.st.id, state, keys: late.map(p => p.key), then: () => { if (this.state === state) { const w = this.want; this.set(state); if (w) this.preview(w.f); } } });
    this.water(); if (shore || !this.settled) this.settle(plan); this.e.shadowDirty = true; this.prune(); if (this.lit?.length) this.mark(this.lit); return plan;
  }
  water() { for (const m of [...this.live.values(), ...this.ghost.values()]) if (m.userData.part.water && m.visible) this.e.water = m; }
  settle(plan) { this.settled = true; const [a, b, c, d] = plan.land.bounds(1.5), key = [a, b, c, d].map(f2).join(); if (key !== this.bk) { this.bk = key; this.e.setBounds((a + c) / 2, (b + d) / 2, Math.hypot(c - a, d - b) / 2 + 1, plan.land.discs()); } this.e.shadowDirty = true; this.e.shoreDirty = plan.land.water; }

  /** Show a fit result. Resolves in place as geometry arrives: masonry first, then the land it needs. */
  preview(f) {
    if (!f?.ok) return this.clear(); if (this.want?.f === f) return; const plan = this.plan(f.state), P = partsOf(this.st, plan), sig = P.map(p => p.tag).join(); if (this.want?.sig === sig) { this.want.f = f; return; }
    this.want = { f, plan, P, sig }; this.ask();
  }
  ask() {
    const w = this.want, miss = w.P.filter(p => !this.live.has(p.tag) && !this.geo.has(p.key)), a = miss.filter(p => !p.slow), b = miss.filter(p => p.slow), again = () => { if (this.want) this.ask(); };
    if (this.async) { if (a.length) this.fast.send({ job: ++this.jobs, style: this.st.id, state: w.f.state, keys: a.map(p => p.key), then: again }); if (b.length) this.slow.send({ job: ++this.jobs, style: this.st.id, state: w.f.state, keys: b.map(p => p.key), then: again }); }
    if (!a.length || !this.async) this.show(w);
  }
  show({ f, P, plan }) {
    const want = new Map(P.map(p => [p.tag, p])), ready = p => this.live.has(p.tag) || this.geo.has(p.key) || !this.async, held = new Set(P.filter(p => p.slow && !ready(p)).map(p => p.slot)); let shore = false;
    for (const [k, m] of [...this.ghost]) if (!want.has(k) && !(held.has(m.userData.part.slot))) if (this.drop(this.ghost, k)) shore = true;
    for (const [k, p] of want) { if (this.live.has(k) || !ready(p)) continue; let m = this.ghost.get(k); if (!m) { m = this.make(p); this.ghost.set(k, m); if (p.shore) shore = true; } this.tint(m, p, f); }
    const slots = new Set([...this.ghost.values()].map(m => m.userData.part.slot)), kept = new Set(P.filter(p => !p.slow).map(p => p.id));
    for (const [k, m] of this.live) { const d = m.userData, p = d.part, keep = want.has(k) || (held.has(p.slot) && !slots.has(p.slot)); if (keep) { if (!m.visible && p.shore) shore = true; m.visible = true; d.ghost = 0; } else if (f.erase && !p.slow && !kept.has(p.id)) { m.visible = true; d.ghost = -1; } else { if (m.visible && p.shore) shore = true; m.visible = false; } }
    this.water(); if (shore) this.settle(plan); this.e.shadowDirty = true; this.prune(); if (this.lit?.length) this.mark(this.lit);
  }
  /** Highlight standing parts. L: [{id, k, spot:{host, at, sz}}]; a spot lights only part of its host. */
  mark(L = []) { this.lit = L; for (const m of [...this.live.values(), ...this.ghost.values()]) { const d = m.userData, q = L.filter(x => (x.spot ? x.spot.host : x.id) === d.part.id && d.part.id), x = q[q.length - 1]; d.sel = x ? x.k : 0; d.sr = 0; if (x?.spot) { d.sc = x.spot.at; d.sr = x.spot.sz * .95; } } }
  tint(m, p, f) { const d = m.userData; if (p.slow || f.plain) { d.ghost = 0; return; } d.ghost = f.erase ? .75 : 1; d.gr = 0; if ((f.carve || f.erase) && f.at) { d.gc.set(...f.at); d.gr = (f.sz || 1.5) * 1.25; } }
  clear() { if (!this.want && !this.ghost.size) return; this.want = null; let shore = false; for (const k of [...this.ghost.keys()]) if (this.drop(this.ghost, k)) shore = true; for (const m of this.live.values()) { if (!m.visible && m.userData.part.shore) shore = true; m.visible = true; m.userData.ghost = 0; } this.water(); if (shore) this.settle(this.cur); this.e.shadowDirty = true; }

  /** Rubble when an opening is cut. */
  burst(f) {
    if (!f.at) return; if (!this.stone) { const a = buildArrays({ build: g => { g.set(0, .5); g.stone(.13, .1, .12, { seed: 4 }); } }); this.stone = this.store(new Map(), 's', a); } const n = f.nrm || [0, 1, 0];
    for (let i = 0; i < 22; i++) { const m = this.e.mesh(this.stone, { shadow: true }), r = () => Math.random() - .5, s = .45 + Math.random() * 1.1, q = f.sz ? f.sz * .5 : .8; m.scale.setScalar(s); m.position.set(f.at[0] + r() * q * 1.3 + n[0] * .25, f.at[1] + r() * q * 1.6, f.at[2] + r() * q * 1.3 + n[2] * .25); const v = 1.6 + Math.random() * 2.4; this.e.castle.add(m); this.chips.push({ m, t: 0, v: [n[0] * v + r() * 2, 1.4 + Math.random() * 2.2, n[2] * v + r() * 2], w: [r() * 14, r() * 14], s }); }
  }
  /** Windmill sails. Their shadow would have to be redrawn every frame, so they cast none. */
  turn(dt) { if (this.still) return; this.angle = ((this.angle || 0) + dt * .45) % (Math.PI * 2); const r = new THREE.Matrix4().makeRotationZ(-this.angle); for (const M of [this.live, this.ghost]) for (const m of M.values()) { const p = m.userData.part; if (p.spin && m.visible) { m.matrix.multiplyMatrices(p.m, r); m.matrixWorldNeedsUpdate = true; } } }
  tick(dt) {
    this.turn(dt);
    for (const m of this.live.values()) { const d = m.userData; if (d.pop < 1) { d.pop = Math.min(1, d.pop + dt / .5); this.e.shadowDirty = true; } }
    if (this.chips.length) { this.e.shadowDirty = true; this.chips = this.chips.filter(c => { c.t += dt; c.v[1] -= 13 * dt; const p = c.m.position; p.x += c.v[0] * dt; p.y += c.v[1] * dt; p.z += c.v[2] * dt; c.m.rotation.x += c.w[0] * dt; c.m.rotation.z += c.w[1] * dt; c.m.scale.setScalar(c.s * Math.min(1, (1.1 - c.t) * 3)); if (c.t > 1.05) { c.m.parent?.remove(c.m); return false; } return true; }); }
  }
  get moving() { if (this.chips.length) return true; for (const m of this.live.values()) if (m.userData.pop < 1) return true; return false; }
}
