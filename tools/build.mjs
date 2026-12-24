// Packs the game for players: `npm run build`.
//
// The source stays as it is (dev.html, src/, styles/): that is what is worked on and what the tests read.
// This writes the three things the site serves instead:
//   dist/         the code in a few files and the styles in one, each named by its own contents
//   index.html    dev.html pointing at those
//   sw.js         tools/sw.src.js with the list of files a phone keeps, and a fingerprint for each
// Run it after any change to the source and commit the result with it. tests/build.test.mjs fails when
// it was forgotten. Nothing here touches a save.
import { build, transform } from 'esbuild';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ASSETS, fingerprint, sha, titleFonts } from './build-inputs.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = f => readFileSync(join(root, f));
const write = (f, s) => writeFileSync(join(root, f), s);

rmSync(join(root, 'dist'), { recursive: true, force: true });
mkdirSync(join(root, 'dist/c'), { recursive: true });

// The code. Files land in dist/c/, as deep as src/ui/ and src/screens/, so `new URL('../../assets/…', import.meta.url)` still finds its file.
const out = await build({
  absWorkingDir: root, entryPoints: ['src/main.js'], bundle: true, format: 'esm', splitting: true, minify: true, target: 'es2022',
  outdir: 'dist/c', entryNames: '[name]-[hash]', chunkNames: '[name]-[hash]', metafile: true, legalComments: 'none', logLevel: 'warning',
});
const outs = out.metafile.outputs, entry = Object.keys(outs).find(f => outs[f].entryPoint === 'src/main.js');
// what the first page needs besides the entry: asked for at once, not one after another
const first = new Set(); (function need(f) { for (const i of outs[f].imports) if (i.kind === 'import-statement' && !first.has(i.path)) { first.add(i.path); need(i.path); } })(entry);

// The page and its styles, in the order dev.html names them. They stay one level deep, like styles/, for their `url(../assets/…)`.
const dev = read('dev.html').toString();
const sheets = [...dev.matchAll(/<link rel="stylesheet" href="(styles\/[^"]+)">\n/g)].map(m => m[1]);
const css = (await transform(sheets.map(f => read(f).toString()).join('\n'), { loader: 'css', minify: true })).code;
const cssFile = `dist/app-${sha(css).slice(0, 8).toUpperCase()}.css`;
write(cssFile, css);

let page = dev.replace(/<!-- The game as its source files[^>]*-->\n/, '<!-- Made by `npm run build` from dev.html: change that one. -->\n');
if (page === dev) throw new Error('dev.html has lost its first comment line');
sheets.forEach((f, i) => { page = page.replace(`<link rel="stylesheet" href="${f}">\n`, i ? '' : `<link rel="stylesheet" href="${cssFile}">\n${[...first].sort().map(f => `<link rel="modulepreload" href="${f}">\n`).join('')}`); });
const script = '<script type="module" src="src/main.js"></script>';
if (!page.includes(script)) throw new Error('dev.html does not start src/main.js');
write('index.html', page.replace(script, `<script type="module" src="${entry}"></script>`));

// What a phone keeps, each with its fingerprint.
const packed = readdirSync(join(root, 'dist'), { recursive: true }).map(f => posix.join('dist', f.replaceAll('\\', '/'))).filter(f => /\.(js|css)$/.test(f)).sort();
const files = {}; for (const f of ['index.html', ...packed, ...ASSETS, ...titleFonts(root)]) files[f] = sha(read(f)).slice(0, 10);
const sw = read('tools/sw.src.js').toString();
if (!sw.includes('/*FILES*/{}')) throw new Error('tools/sw.src.js has lost its /*FILES*/{} mark');
write('sw.js', sw.replace('/*FILES*/{}', JSON.stringify(files, null, 1)));

write('dist/built-from.json', JSON.stringify({ source: fingerprint(root), files: Object.keys(files).length }) + '\n');
const size = packed.reduce((a, f) => a + read(f).length, 0);
console.log(`packed ${packed.length} files, ${(size / 1024).toFixed(0)} KB; a phone keeps ${Object.keys(files).length} files`);
