// node tools/bench.mjs [state.json] [style number] [iterations]
import { build } from 'esbuild';
import { readFileSync, readdirSync, unlinkSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [file = 'tools/states/copper-works.json', style = '10', count = '3'] = process.argv.slice(2);
const dir = process.env.CASTLE_SRC || 'src';
const name = readdirSync(dir + '/styles').find(f => f.startsWith(style.padStart(2, '0') + '_'));
if (!name || !Number.isInteger(+count) || +count < 1) throw Error('Expected style number and positive iteration count');
const outfile = resolve('.build', 'bench-' + process.pid + '.mjs');
const contents = 'export {partsOf,planFor,buildArrays} from ' + JSON.stringify(resolve(dir, 'parts-list.js')) +
  '; export {default as st} from ' + JSON.stringify(resolve(dir, 'styles', name));
await build({ stdin: { contents, resolveDir: process.cwd() }, format: 'esm', bundle: true, outfile });
const { partsOf, planFor, buildArrays, st } = await import(pathToFileURL(outfile));
unlinkSync(outfile);

const scene = JSON.parse(readFileSync(file));
for (let i = 0; i < Number(count); i++) {
  const parts = partsOf(st, planFor(st, scene)), seen = new Set(), hash = createHash('sha256');
  let triangles = 0, buildMs = 0, terrainMs = 0, indexBytes = 0;
  for (const p of parts) {
    if (seen.has(p.key)) continue;
    seen.add(p.key);
    const start = performance.now(), arrays = buildArrays(p, st), ms = performance.now() - start;
    buildMs += ms;
    if (p.slow) terrainMs += ms;
    triangles += arrays.index.length / 3;
    indexBytes += arrays.index.byteLength;
    // Compare the same triangle order regardless of the GPU index width.
    for (const k of ['position', 'normal', 'aLoc', 'aDat']) hash.update(arrays[k]);
    hash.update(arrays.index instanceof Uint32Array ? arrays.index : Uint32Array.from(arrays.index));
  }
  console.log(JSON.stringify({ style: st.id, triangles, indexBytes, geometry: hash.digest('hex'),
    buildMs: Math.round(buildMs), terrainMs: Math.round(terrainMs) }));
}
