import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Stage } from '../src/stage.js';
import { Geo } from '../src/core/geo.js';
import { makeLand } from '../src/core/land.js';
import { carve } from '../src/core/mesher.js';
import { groundFrame } from '../src/parts/ground.js';

test('GPU indices leave the primitive restart value unused', () => {
  const g = new Geo();
  g.count = 65535;
  g.tri(0, 1, 65534);
  assert.deepEqual(g.arrays().index, new Uint16Array([0, 1, 65534]));
  g.count++;
  g.tri(0, 1, 65535);
  assert.deepEqual(g.arrays().index, new Uint32Array([0, 1, 65534, 0, 1, 65535]));
});

test('cached terrace fields respect custom shorelines and new islets', () => {
  const state = { towers: [{ id: 'a', x: 0, z: 0 }], walls: [] };
  const lifts = [1, 2].map(e => ({ e, d: (x, z) => Math.hypot(x, z) - 8 }));
  const land = makeLand(state, {}, () => 1, { lifts });
  const original = land.d;
  land.d = (x, z) => original(x, z) - 1;
  const check = () => {
    for (const t of land.terraces()) {
      const { F, nx, x0, z0, st } = t.field(1, .3);
      for (let i = 0; i < F.length; i++) {
        assert.equal(F[i], Math.fround(t.d(x0 + (i % nx) * st, z0 + Math.floor(i / nx) * st)));
      }
      assert.deepEqual(t.region(0, .3, 0, true).loops, t.region(0, .3).loops);
    }
  };
  check();
  const before = land.d(8, 0);
  land.addIslet(7, 0, 1, 0, 2, 3);
  assert.ok(land.d(8, 0) < before);
  check();
});

test('queued builds skip geometry supplied by the previous worker response', t => {
  const messages = [];
  globalThis.Worker = class { postMessage(m) { messages.push(m); } };
  t.after(() => { delete globalThis.Worker; });
  const stage = new Stage({}, 'worker');
  const j = { style: 'test', keys: ['land'] };
  stage.slow.send(j);
  stage.slow.send({ ...j, keys: ['land', 'bridge', 'bridge'] });
  stage.slow.w.onmessage({ data: { style: 'test', out: [['land', new Geo().arrays()]] } });
  assert.deepEqual(messages.map(m => m.keys), [['land'], ['bridge']]);
});

test('opening bins preserve the carve across a wrapped tower seam', () => {
  const opening = { u: .12, v: .5, w: 1, h: 1.5, shape: 'pointed', splay: .3 };
  const mesh = openings => carve(new Geo(), {
    u0: 0, u1: 7.4, v0: 0, v1: 4, w0: 1, w1: 1.5, wrap: true, openings,
    map: (u, v, w) => [Math.sin(u * Math.PI / 3.7) * w, v, Math.cos(u * Math.PI / 3.7) * w]
  }).arrays();
  // Off-wall duplicates trigger binning while leaving the sampling grid unchanged.
  const remote = { ...opening, v: 20 };
  assert.deepEqual(mesh([opening, remote, remote]), mesh([opening]));
});

test('cache pruning protects displayed and requested meshes under memory pressure', () => {
  const stage = new Stage({});
  stage.geo = new Map();
  const add = id => {
    const g = stage.store(stage.geo, id, new Geo().arrays());
    g.userData.bytes = 50 * 1024 * 1024;
    return g;
  };
  stage.live.set('castle', { geometry: add('castle') });
  stage.ghost.set('wall', { geometry: add('wall') });
  add('queued');
  stage.want = { P: [{ key: 'queued' }] };
  let disposed = false;
  add('stale').addEventListener('dispose', () => { disposed = true; });
  stage.prune();
  assert.ok(disposed);
  assert.deepEqual([...stage.geo.keys()], ['castle', 'wall', 'queued']);
});

test('rotated elongated hills match full distance evaluation across height bands', () => {
  const state = { towers: [{ id: 't', x: 0, z: 0 }], walls: [] };
  const pieces = [0, 1, 2, 3].map(i => groundFrame({
    kind: 'hill', x: i * 4 - 6, z: i - 1, r: i * .63, w: .4, d: 2, y: i + 1
  }));
  const lifts = pieces.map(p => ({
    x: p.x, z: p.z, e: p.e, radius: p.b, slope: p.a / p.b, d: (x, z) => p.d(x, z) + .72
  }));
  const fast = makeLand(state, {}, () => 1, { pieces, lifts });
  const full = makeLand(state, {}, () => 1, {
    pieces: pieces.map(p => ({ ...p, a: Infinity })),
    lifts: lifts.map(({ e, d }) => ({ e, d }))
  });
  for (let x = -15; x <= 15; x += .37) for (let z = -10; z <= 10; z += .61) {
    assert.equal(fast.d(x, z), full.d(x, z));
    for (let i = 0; i < lifts.length; i++) {
      assert.equal(fast.terraces()[i].d(x, z), full.terraces()[i].d(x, z));
    }
  }
});
