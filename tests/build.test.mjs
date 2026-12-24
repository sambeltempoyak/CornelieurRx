// The site serves the packed game (index.html, dist/, sw.js), not the source. These tests fail when the
// source changed and `npm run build` was not run, or when the packed game points at a file that is not there:
// either would leave players on an old or a broken game without anyone noticing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { fingerprint, sha } from '../tools/build-inputs.mjs';
const root = fileURLToPath(new URL('..', import.meta.url));
const read = f => readFileSync(join(root, f));

test('the packed game was made from the source as it is now', () => {
  const made = JSON.parse(read('dist/built-from.json'));
  assert.equal(made.source, fingerprint(root), 'the source changed after the last build: run `npm run build` and commit dist/, index.html and sw.js');
});

test('the page starts the packed game, and every file it names is there', () => {
  const page = read('index.html').toString();
  const named = [...page.matchAll(/(?:href|src)="(dist\/[^"]+)"/g)].map(m => m[1]);
  assert.ok(named.some(f => /^dist\/c\/main-.*\.js$/.test(f)), 'index.html does not start dist/c/main-….js');
  assert.ok(!/src="src\//.test(page) && !/href="styles\//.test(page), 'index.html still points at source files');
  for (const f of named) assert.ok(existsSync(join(root, f)), `index.html names ${f}, which is not there`);
});

test('the offline worker keeps every packed file, each under the fingerprint of what is on disk', () => {
  const sw = read('sw.js').toString(), files = JSON.parse(sw.slice(sw.indexOf('const FILES = ') + 14, sw.indexOf('};') + 1));
  assert.ok(files['index.html'], 'index.html is not kept');
  for (const [f, h] of Object.entries(files)) {
    assert.ok(existsSync(join(root, f)), `sw.js keeps ${f}, which is not there`);
    assert.equal(sha(read(f)).slice(0, 10), h, `${f} changed after the last build`);
  }
  const page = read('index.html').toString();
  for (const [, f] of page.matchAll(/(?:href|src)="(dist\/[^"]+)"/g)) assert.ok(files[f], `${f} is not kept for offline play`);
});

test('the offline worker only ever deletes its own stores', () => {
  const sw = read('tools/sw.src.js').toString();
  const deletes = [...sw.matchAll(/caches\.delete\(([^)]*)\)|c\.delete\(([^)]*)\)/g)].length;
  assert.equal(deletes, 2, 'tools/sw.src.js deletes somewhere new: read its first comment before changing what it removes');
  assert.match(sw, /if \(k\.startsWith\('crx-v'\)\) await caches\.delete\(k\)/, 'whole stores may only be deleted when they are named crx-v…');
});
