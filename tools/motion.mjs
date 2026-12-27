// node tools/motion.mjs [ids] [--el=20] [--build=dir]: renders pairs of frames 1/30 s apart at many times and reports how much moved,
// so a cloud that pops, a wave that restarts or water that flickers shows up as an outlier
import { chromium } from 'playwright-core'; import { pathToFileURL } from 'node:url'; import { resolve } from 'node:path';
const A = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const [k, ...v] = a.slice(2).split('='); return [k, v.join('=') || true]; })), ids = (process.argv.slice(2).find(a => !a.startsWith('--')) || [...Array(40)].map((_, i) => i + 1).join()).split(',');
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 480, height: 480 } }); await p.goto(pathToFileURL(resolve(A.build || 'dist', 'index.html')).href + '?bare=1'); await p.waitForFunction('window.ready');
for (const id of ids) {
  const r = await p.evaluate(async ([id, el, n]) => {
    const c = document.createElement('canvas'); c.width = c.height = 240; const g = c.getContext('2d', { willReadFrequently: true }), src = document.getElementById('c'), o = [];
    const at = t => { shot(id, { t, view: { el } }); g.drawImage(src, 0, 0, 240, 240); return g.getImageData(0, 0, 240, 240).data; };
    for (let i = 0; i < n; i++) { const t = i * 1.37 + .21, a = at(t), d = at(t + 1 / 30); let s = 0, big = 0; for (let k = 0; k < a.length; k += 4) { const e = (Math.abs(a[k] - d[k]) + Math.abs(a[k + 1] - d[k + 1]) + Math.abs(a[k + 2] - d[k + 2])) / 3; s += e; if (e > 24) big++; } o.push([+t.toFixed(2), s / 57600, big / 576]); }
    return o;
  }, [id, +(A.el || 20), +(A.n || 24)]);
  const m = r.map(x => x[1]).sort((a, b) => a - b), top = r.toSorted((a, b) => b[1] - a[1])[0], bg = r.toSorted((a, b) => b[2] - a[2])[0]; console.log(String(id).padStart(2), 'median', m[m.length >> 1].toFixed(2), 'max', top[1].toFixed(2), '@t=' + top[0], ' pixels changed a lot: max', bg[2].toFixed(2) + '%', '@t=' + bg[0]);
}
await Promise.race([b.close(), new Promise(r => setTimeout(r, 4000))]); process.exit();
