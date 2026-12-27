// node tools/thumbs.mjs <shots dir>: turns gallery-framed shots (sNN.jpg) into the style picker thumbnails
import { execFileSync } from 'node:child_process'; import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
mkdirSync('thumbs', { recursive: true }); const dir = process.argv[2], ids = Object.fromEntries(readdirSync('src/styles').filter(f => /^\d\d_/.test(f)).map(f => [f.slice(0, 2), readFileSync('src/styles/' + f, 'utf8').match(/\bid:\s*'([^']+)'/)[1]]));
execFileSync('python3', ['-c', `
from PIL import Image
import sys,json,os
d=sys.argv[1]
for n,i in json.loads(sys.argv[2]).items():
  f=f'{d}/s{n}.jpg'
  if os.path.exists(f): Image.open(f).convert('RGB').crop((40,60,960,980)).resize((132,132),Image.LANCZOS).save(f'thumbs/{i}.jpg',quality=82)
`, dir, JSON.stringify(ids)]); console.log(readdirSync('thumbs').length, 'thumbs');
