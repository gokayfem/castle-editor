// The check sheet: one scene in every style, side by side. Run it after adding a part, to see which styles need their own version.
// node tools/sheet.mjs [--scene=harbour | --state=file.json] [--ids=1,20] [--view='{"vh":32}'] [--size=700] [--out=.build/sheet] [--cols=8] [--cell=300]
import { execFileSync, spawn } from 'node:child_process'; import { readdirSync, mkdirSync } from 'node:fs';
const A = Object.fromEntries(process.argv.slice(2).map(a => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.join('=') || true]; })), all = readdirSync('src/styles').filter(f => /^\d\d_/.test(f)).map(f => +f.slice(0, 2)), ids = A.ids ? A.ids.split(',').map(Number) : all, out = A.out || '.build/sheet', bd = '.build/sheetb' + process.pid, N = 4; mkdirSync(out, { recursive: true });
execFileSync('node', ['build.mjs', '--dev', '--out=' + bd, '--only=' + ids.join(',')]);
await Promise.all(Array.from({ length: N }, (_, i) => ids.filter((_, j) => j % N === i)).filter(l => l.length).map(l => new Promise(r => spawn('node', ['tools/shot.mjs', l.join(','), '--nobuild', '--build=' + bd, '--nocmp', '--out=' + out, '--size=' + (A.size || 700), A.state ? '--state=' + A.state : '--scene=' + (A.scene || 'harbour'), ...(A.view !== 'home' ? ['--view=' + (A.view || '{"vh":31,"f":[0,1.8,-1]}')] : [])], { stdio: 'inherit' }).on('exit', r))));
execFileSync('python3', ['-c', `
import sys,os
from PIL import Image,ImageDraw
ids=[int(x) for x in sys.argv[2].split(',')];c=int(sys.argv[3]);s=int(sys.argv[4]);n=len(ids);W=Image.new('RGB',(c*(s+4),-(-n//c)*(s+4)),'#222');d=ImageDraw.Draw(W)
for i,k in enumerate(ids):
  f=f'{sys.argv[1]}/s{k:02d}.jpg';x,y=i%c*(s+4),i//c*(s+4)
  if os.path.exists(f): W.paste(Image.open(f).convert('RGB').resize((s,s),Image.LANCZOS),(x,y))
  d.rectangle((x,y,x+20,y+12),fill='#222');d.text((x+3,y),str(k),fill='white')
W.save(sys.argv[1]+'/sheet.jpg',quality=88)
`, out, ids.join(), String(A.cols || 8), String(A.cell || 300)]); execFileSync('rm', ['-rf', bd]); console.log(out + '/sheet.jpg');
