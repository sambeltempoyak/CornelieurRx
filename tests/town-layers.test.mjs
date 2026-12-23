// The town is two layers of pictures as wide as the whole Quarter. A second
// style rule for their class anywhere else once squeezed them to the width of
// a panel, and the town was gone (v0.9.0 to v0.9.2).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

test('the town layers have a class of their own', () => {
  const layers = [...read('src/screens/home.js').matchAll(/<div class="([^"]+)" id="town(?:Ground|Objects)"/g)].map(m => m[1]);
  assert.deepEqual(layers, ['townlayer', 'townlayer']);
  const css = readdirSync(new URL('../styles', import.meta.url)).filter(f => f.endsWith('.css'));
  const rules = css.flatMap(f => read('styles/' + f).split('\n').filter(l => /\.townlayer\b/.test(l)).map(l => [f, l]));
  assert.ok(rules.length > 0);
  for (const [f, l] of rules) assert.match(l, /^\.town \.townlayer/, `${f}: ${l.slice(0, 80)}`);
});

// Two animations of one name: the later file wins everywhere. That is how every card once slid in from the left,
// half off the screen (v0.11.0 to v0.13.2).
test('no two animations share a name', () => {
  const css = readdirSync(new URL('../styles', import.meta.url)).filter(f => f.endsWith('.css'));
  const names = css.flatMap(f => [...read('styles/' + f).matchAll(/@keyframes\s+([\w-]+)/g)].map(m => m[1]));
  assert.deepEqual(names.filter((n, i) => names.indexOf(n) !== i), []);
});
