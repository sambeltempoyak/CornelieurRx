// What the packed game is made from, and one fingerprint of all of it. tools/build.mjs writes the
// fingerprint into dist/built-from.json; tests/build.test.mjs works it out again, so a change to the
// source that was not followed by `npm run build` fails the tests instead of quietly not reaching players.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { hallPic } from '../src/content/shelf-pics.js';

// Kept on the phone from the first visit, besides the packed code. Anything else under assets/ (music, soft
// toys, the rarer animals) is kept the first time it is used.
export const ASSETS = [
  'manifest.webmanifest',
  'assets/icon.svg', 'assets/pill3-192.png',
  'assets/fonts/fraunces.woff2', 'assets/fonts/inter.woff2',
  'assets/street.webp', 'assets/street-l.webp', 'assets/street-r.webp', 'assets/room/dressing.webp', 'assets/games/pills.webp', 'assets/games/pills-ink.webp',
  hallPic(),
  ...['corgi', 'spaniel', 'cat', 'ginger', 'pigeon', 'husky'].map(n => `assets/walk/${n}.webp`),
  ...['books', 'bench', 'pub', 'foxglove', 'planter'].map(n => `assets/jog/${n}.webp`),
];
export const titleFonts = root => readdirSync(join(root, 'assets/titles')).filter(f => f.endsWith('.woff2')).sort().map(f => 'assets/titles/' + f);

const walk = (root, dir) => readdirSync(join(root, dir), { recursive: true }).map(f => join(dir, f).replaceAll('\\', '/')).filter(f => statSync(join(root, f)).isFile()).sort();
export const sha = buf => createHash('sha256').update(buf).digest('hex');

export function inputs(root) {
  return ['dev.html', 'package.json', 'tools/build.mjs', 'tools/build-inputs.mjs', 'tools/sw.src.js',
    ...walk(root, 'src'), ...walk(root, 'styles'), ...walk(root, 'vendor'), ...ASSETS, ...titleFonts(root)];
}
export function fingerprint(root) {
  const h = createHash('sha256');
  for (const f of inputs(root)) { h.update(f + '\0'); h.update(sha(readFileSync(join(root, f)))); }
  return h.digest('hex');
}
