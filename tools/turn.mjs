// The turntable sheet: every style seen from all round, to check that ground, water and backdrop meet well at every angle.
// --lay shows the water as it looks mid-turn: laid out for an angle that many degrees away, optionally mixed with a second layout.
// node tools/turn.mjs [ids] [--az=-45,0,45,...] [--el=35.5] [--vh=] [--scene=starter|harbour] [--size=420] [--wide=1.6] [--lay=deg[,deg,mix]] [--out=.build/turn] [--build=dir]
import { execFileSync, spawn } from 'node:child_process'; import { readdirSync, mkdirSync, writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url'; import { resolve } from 'node:path';
const A = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const [k, ...v] = a.slice(2).split('='); return [k, v.join('=') || true]; })), all = readdirSync('src/styles').filter(f => /^\d\d_/.test(f)).map(f => +f.slice(0, 2)), pos = process.argv.slice(2).find(a => !a.startsWith('--')), ids = pos ? pos.split(',').map(Number) : all;
const out = A.out || '.build/turn', bd = A.build || '.build/turnb', az = (A.az || '-45,0,45,90,135,180,225,270').split(',').map(Number), N = +(A.size || 420), W = Math.round(N * +(A.wide || 1)), lay = A.lay ? (([a, b = 0, m = 0]) => [a * Math.PI / 180, b * Math.PI / 180, m])(String(A.lay).split(',').map(Number)) : undefined; mkdirSync(out, { recursive: true });
if (!A.shard) {
  if (!A.nobuild) execFileSync('node', ['build.mjs', '--dev', '--out=' + bd, '--only=' + ids.join(',')]);
  await Promise.all([0, 1, 2, 3].map(i => ids.filter((_, j) => j % 4 === i)).filter(l => l.length).map(l => new Promise(r => spawn('node', ['tools/turn.mjs', l.join(','), '--shard=1', ...process.argv.slice(2).filter(a => a.startsWith('--')), '--build=' + bd], { stdio: 'inherit' }).on('exit', r)))); process.exit();
}
const { chromium } = await import('playwright-core'), b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: W, height: N } }), errs = [];
p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text().slice(0, 900)); }); p.on('pageerror', e => errs.push(String(e.stack).slice(0, 600))); await p.goto(pathToFileURL(resolve(bd, 'index.html')).href + '?bare=1'); await p.waitForFunction('window.ready');
for (const id of ids) {
  const url = await p.evaluate(([id, az, el, vh, scene, N, lay, W]) => {
    const c = document.createElement('canvas'), src = document.getElementById('c'); c.width = W * az.length; c.height = N; const g = c.getContext('2d');
    az.forEach((a, i) => { shot(id, { scene, t: 3, lay, view: { ...(a !== -45 || el ? { az: a } : {}), ...(el ? { el } : {}), ...(vh ? { vh } : {}) } }); g.drawImage(src, W * i, 0, W, N); }); return c.toDataURL('image/jpeg', .9);
  }, [id, az, +A.el || 0, +A.vh || 0, A.scene, N, lay, W]);
  writeFileSync(`${out}/t${String(id).padStart(2, '0')}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
}
if (errs.length) console.log(ids.join(), [...new Set(errs)].slice(0, 4).join('\n')); await Promise.race([b.close(), new Promise(r => setTimeout(r, 4000))]); process.exit();
