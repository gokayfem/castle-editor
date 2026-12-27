import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Stage } from '../src/stage.js';
import { Geo } from '../src/core/geo.js';
import { makeLand } from '../src/core/land.js';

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
