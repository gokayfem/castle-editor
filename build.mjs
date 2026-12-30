// Bundles src/ into one self-contained dist/index.html (no network requests at runtime).
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
const dev = process.argv.includes('--dev');
const out = process.argv.find(a => a.startsWith('--out='))?.slice(6) || 'dist';
const src = process.argv.find(a => a.startsWith('--src='))?.slice(6) || 'src';
const thumbs = {};
if (existsSync('thumbs')) for (const f of readdirSync('thumbs')) if (f.endsWith('.jpg'))
  thumbs[f.replace('.jpg', '')] = 'data:image/jpeg;base64,' + readFileSync('thumbs/' + f).toString('base64');
// src/styles/NN_name.js files are discovered here. --only=1,20 limits the bundle to some styles.
const only = process.argv.find(a => a.startsWith('--only='))?.slice(7).split(',').map(Number), files = readdirSync(src + '/styles').filter(f => /^\d\d_.*\.js$/.test(f) && (!only || only.includes(+f.slice(0, 2)))).sort();
const styles = { name: 'styles', setup(b) { b.onResolve({ filter: /^styles$/ }, () => ({ path: 'styles', namespace: 'gen' })); b.onLoad({ filter: /.*/, namespace: 'gen' }, () => ({ resolveDir: process.cwd() + '/' + src + '/styles', contents: files.map((f, i) => `import s${i} from './${f}';`).join('\n') + `\nexport const STYLES=[${files.map((_, i) => 's' + i)}];` })); } };
const r = await build({
  plugins: [styles],
  entryPoints: [src + '/main.js'], preserveSymlinks: src !== 'src', bundle: true, write: false, format: 'iife', target: 'es2022',
  minify: !dev, legalComments: 'none', loader: { '.css': 'text', '.glsl': 'text', '.woff2': 'dataurl' }, logLevel: 'error',
  define: { __THUMBS__: JSON.stringify(thumbs) },
});
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
mkdirSync(out, { recursive: true });
const html = readFileSync(src + '/index.html', 'utf8').replace('<!--BUNDLE-->', () => `<script>${js}</script>`);
writeFileSync(`${out}/index.html`, html);
console.log(`${out}/index.html ${(html.length / 1024).toFixed(0)} KB`);

const notices = ['three', '@fontsource/alegreya-sans', '@fontsource-variable/grenze-gotisch']
  .map(pkg => pkg + '\n\n' + readFileSync('node_modules/' + pkg + '/LICENSE', 'utf8'));
notices.unshift(`Castle editor — original code and documentation\n\nThe editor's MIT license does not cover the supplied castle designs (including Crown Harbour), gallery thumbnails or screenshots. Check for separate reuse terms or ask the rights holder before redistributing or selling these assets. Using the editor does not place your own original designs under MIT.\n\n` + readFileSync('LICENSE', 'utf8'));
writeFileSync(out + '/licenses.txt', notices.join('\n\n'));
