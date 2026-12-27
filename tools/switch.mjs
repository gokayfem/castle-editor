// Switches through every style in the real app, edits in each, and reports errors and timings. node tools/switch.mjs [--url=] [--out=dir]
import { chromium } from 'playwright-core'; import { mkdirSync } from 'node:fs';
const A = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => { const [k, ...v] = a.slice(2).split('='); return [k, v.join('=') || true]; })), out = A.out || '.build/switch'; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1280, height: 800 } }), errs = [];
p.on('console', m => { if (/error|warning/.test(m.type()) && !/favicon|404/.test(m.text())) errs.push(m.text().slice(0, 400)); }); p.on('pageerror', e => errs.push(String(e.stack).slice(0, 500)));
await p.goto((A.url || 'http://localhost:8123/') + '?debug=1'); await p.waitForFunction('window.app&&app.stage.live.size>4', { timeout: 40000 });
const calm = async () => { await p.waitForTimeout(80); await p.waitForFunction('!app.busy', { timeout: 30000 }); await p.waitForTimeout(80); };
await calm(); const all = await p.evaluate(() => app.STYLES.map(s => s.id)), [sh, of] = (A.shard || '0/1').split('/').map(Number), ids = all.filter((_, i) => i % of === sh);
for (const id of ids) {
  errs.length = 0; const t0 = Date.now(); await p.evaluate(id => document.querySelector(`#styles [data-s="${id}"]`).click(), id);
  await p.waitForFunction(id => app.stage.st && app.stage.st.id === id, id, { timeout: 30000 }).catch(() => errs.push('never switched')); const t1 = Date.now() - t0; await calm();
  await p.keyboard.press('4'); await p.click('#t-window'); const [x, y] = await p.evaluate(() => app.project([-5, 1.9, .6])); await p.mouse.move(x - 30, y); await p.mouse.move(x, y, { steps: 3 }); await calm(); await p.waitForTimeout(900);
  const note = await p.evaluate(() => document.getElementById('note').textContent), n0 = await p.evaluate(() => JSON.stringify(app.S).length); await p.screenshot({ path: `${out}/${id}.jpg`, quality: 82, type: 'jpeg' });
  await p.mouse.click(x, y); await calm(); const n1 = await p.evaluate(() => JSON.stringify(app.S).length); await p.keyboard.press('z'); await calm();
  console.log(id.padEnd(14), `switch ${String(t1).padStart(5)}ms`, '|', note, '|', n1 !== n0 ? 'edited+undone' : 'NO EDIT', errs.length ? '| ERR ' + [...new Set(errs)].slice(0, 2).join(' // ') : '');
}
await Promise.race([b.close(), new Promise(r => setTimeout(r, 4000))]); process.exit();
