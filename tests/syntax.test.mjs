// Every file of the game must at least be readable: one that is not stops the
// whole game from opening, and no other test loads the screens.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
const root = fileURLToPath(new URL('..', import.meta.url));
const files = readdirSync(join(root, 'src'), { recursive: true }).filter(f => f.endsWith('.js')).map(f => join(root, 'src', f));

test('every module can be parsed', () => {
  for (const f of files) {
    const r = spawnSync(process.execPath, ['--input-type=module', '--check', '-'], { input: readFileSync(f), encoding: 'utf8' });
    assert.equal(r.status, 0, `${f}\n${r.stderr}`);
  }
});

// The offline list is made by `npm run build` from what main.js reaches (tests/build.test.mjs checks it).
test('every import leads to a file', () => {
  for (const f of files) {
    const text = readFileSync(f, 'utf8');
    for (const [, to] of text.matchAll(/^import\s[^'"]*['"](\.[^'"]+)['"]/gm)) assert.ok(existsSync(resolve(dirname(f), to)), `${f} asks for ${to}`);
  }
});
