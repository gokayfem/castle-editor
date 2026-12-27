// node tools/shot.mjs 20,8 [--out=dir] [--view='{"dist":50}'] [--crop=x,y,w,h] [--nocmp] [--scene=court|two|abbey] [--state=file.json] [--size=1000] [--build=dir]
// Renders styles at the gallery framing with real Chrome + Metal and puts each next to its reference.
import { chromium } from 'playwright-core'; import { mkdirSync, existsSync, readFileSync, writeFileSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { pathToFileURL } from 'node:url'; import { resolve } from 'node:path';
const A = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const [k, ...v] = a.slice(2).split('='); return [k, v.join('=') || true]; })), ids = (process.argv.slice(2).find(a => !a.startsWith('--')) || '20').split(',');
const out = A.out || '.build/shots', bd = A.build || 'dist', N = +(A.size || 1000); mkdirSync(out, { recursive: true });
if (!A.nobuild) console.log(execFileSync('node', ['build.mjs', '--dev', '--out=' + bd, ...(A.src ? ['--src=' + A.src] : []), ...(A.only || A.build ? ['--only=' + (A.only || ids.join(','))] : [])]).toString().trim());
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: A.w ? +A.w : N, height: N } }); const errs = []; p.on('console', m => { const t = m.text(); if (m.type() === 'error' || /ERROR|WARNING/.test(t)) errs.push(t.slice(0, 1800)); }); p.on('pageerror', e => errs.push(String(e.stack).slice(0, 1200)));
await p.goto(pathToFileURL(resolve(bd, 'index.html')).href + '?bare=1'); await p.waitForFunction('window.ready', { timeout: 15000 }).catch(() => {});
for (const id of ids) {
  const t = Date.now(); let r; try { r = await p.evaluate(([id, o]) => window.shot(id, o), [id, { view: A.view ? JSON.parse(A.view) : undefined, scene: A.scene, state: A.state ? JSON.parse(readFileSync(A.state, 'utf8')) : undefined, t: A.t ? +A.t : undefined }]); } catch (e) { console.log(id, 'FAILED', String(e).slice(0, 600)); console.log(errs.slice(0, 3).join('\n')); errs.length = 0; continue; }
  const n = String(id).padStart(2, '0'), f = `${out}/s${n}.png`; await p.screenshot({ path: f }); console.log(id, JSON.stringify(r), Date.now() - t + 'ms');
  const ref = `refs/g${n}.jpg`; execFileSync('python3', ['-c', `
from PIL import Image,ImageStat
import sys
a=Image.open(sys.argv[1]).convert('RGB');a.save(sys.argv[1].replace('.png','.jpg'),quality=92)
import os
if os.path.exists(sys.argv[2]) and sys.argv[4]!='1':
  b=Image.open(sys.argv[2]).convert('RGB').resize(a.size if a.size[0]==a.size[1] else (a.size[1],a.size[1]))
  if sys.argv[3]:
    x,y,w,h=[int(v) for v in sys.argv[3].split(',')];a=a.crop((x,y,x+w,y+h)).resize((900,900*h//w),1);b=b.crop((x,y,x+w,y+h)).resize((900,900*h//w),1)
  W=Image.new('RGB',(a.size[0]+b.size[0],a.size[1]));W.paste(b,(0,0));W.paste(a,(b.size[0],0));W.save(sys.argv[1].replace('.png','_cmp.jpg'),quality=90)
`, f, ref, A.crop || '', A.nocmp ? '1' : '0']);
}
if (errs.length) console.log([...new Set(errs)].slice(0, 6).join('\n')); await Promise.race([b.close(), new Promise(r => setTimeout(r, 4000))]); process.exit();
