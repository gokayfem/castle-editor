// Looks for straight cuts in the surroundings: turns every style right round in small steps and measures, for each pixel column and row,
// how much the picture jumps there compared with its neighbours. Patterns that fail to join up after a full turn show as a tall vertical edge.
// node tools/seams.mjs [ids] [--step=15] [--el=35.5] [--size=300] [--wide=2] [--build=dir] [--nobuild]
import { execFileSync, spawn } from 'node:child_process'; import { readdirSync } from 'node:fs'; import { pathToFileURL } from 'node:url'; import { resolve } from 'node:path';
const A = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const [k, ...v] = a.slice(2).split('='); return [k, v.join('=') || true]; })), all = readdirSync('src/styles').filter(f => /^\d\d_/.test(f)).map(f => +f.slice(0, 2)), pos = process.argv.slice(2).find(a => !a.startsWith('--')), ids = pos ? pos.split(',').map(Number) : all;
const bd = A.build || '.build/turnb', N = +(A.size || 300), W = Math.round(N * +(A.wide || 2)), step = +(A.step || 15);
if (!A.shard) {
  if (!A.nobuild) execFileSync('node', ['build.mjs', '--dev', '--out=' + bd, '--only=' + ids.join(',')]);
  await Promise.all([0, 1, 2, 3].map(i => ids.filter((_, j) => j % 4 === i)).filter(l => l.length).map(l => new Promise(r => spawn('node', ['tools/seams.mjs', l.join(','), '--shard=1', ...process.argv.slice(2).filter(a => a.startsWith('--')), '--build=' + bd], { stdio: 'inherit' }).on('exit', r)))); process.exit();
}
const { chromium } = await import('playwright-core'), b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: N } });
await p.goto(pathToFileURL(resolve(bd, 'index.html')).href + '?bare=1'); await p.waitForFunction('window.ready');
for (const id of ids) {
  const r = await p.evaluate(([id, step, el, W, N]) => {
    const c = document.createElement('canvas'), src = document.getElementById('c'); c.width = W; c.height = N; const g = c.getContext('2d', { willReadFrequently: true }), out = [];
    for (let a = 0; a < 360; a += step) {
      shot(id, { t: 3, view: { az: a, ...(el ? { el } : {}) } }); g.drawImage(src, 0, 0, W, N); const d = g.getImageData(0, 0, W, N).data, L = new Float32Array(W * N * 3); for (let i = 0; i < W * N; i++) for (let k = 0; k < 3; k++) L[i * 3 + k] = d[i * 4 + k];
      // a cut at column x: in most rows of a tall run the four pixels left differ from the four right in the same direction, while each side is calm
      for (let x = 5; x < W - 5; x++) { let run = 0, best = 0, y1 = 0, sg = null; for (let y = 0; y < N; y++) { let s = 0, sd = [0, 0, 0], v = 0; for (let k = 0; k < 3; k++) { const q = o => L[(y * W + x + o) * 3 + k], l = (q(-2) + q(-3) + q(-4)) / 3, r = (q(1) + q(2) + q(3)) / 3; sd[k] = r - l; v += Math.abs(q(-2) - q(-4)) + Math.abs(q(1) - q(3)); s += Math.abs(r - l); }
          const same = sg && sd[0] * sg[0] + sd[1] * sg[1] + sd[2] * sg[2] > 0; if (s > 7 && s > v * 1.2) { run = same || !run ? run + 1 : 1; sg = sd; } else run = Math.max(0, run - 1.5); if (run > best) { best = run; y1 = y; } } if (best > 22) out.push([a, x, y1, best]); }
    }
    // real cuts stay at one place of the painted backdrop, or at one place of the screen, from angle to angle; edges of the castle do not
    const vh = app.view.vh, by = {}; for (const [az, x, y, h] of out) { const u = (x / W - .5) * vh * W / N, q = ((u - (az + 45) * Math.PI / 180 * 15.278875) % 96 + 192) % 96; for (const k of ['sky ' + Math.round(q * 2) / 2, 'screen ' + Math.round(x / 3) * 3]) { const m = by[k] ||= { n: new Set(), h: 0, at: '' }; m.n.add(az); if (h > m.h) { m.h = h; m.at = `az${az} x${x} y${y}`; } } }
    return Object.entries(by).filter(([k, m]) => m.n.size >= 3 && m.h > 30).sort((a, b) => b[1].n.size * b[1].h - a[1].n.size * a[1].h).slice(0, 5).map(([k, m]) => `${k} (${m.n.size} angles, tallest ${Math.round(m.h)} px at ${m.at})`);
  }, [id, step, +A.el || 0, W, N]);
  console.log(String(id).padStart(2), r.join(' | ') || '-');
}
await Promise.race([b.close(), new Promise(r => setTimeout(r, 4000))]); process.exit();
