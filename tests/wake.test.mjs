// A canvas that is painted once comes back empty when the phone has taken its memory away in the background (docs/wake.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../src/', import.meta.url), read = f => readFileSync(new URL(f, root), 'utf8');
const files = ['ui/', 'screens/', 'core/', 'sim/', ''].flatMap(d => readdirSync(new URL(d, root)).filter(f => f.endsWith('.js')).map(f => d + f));

// Every file that paints on a canvas, and who paints it anew. A new one belongs here once it is safe.
const SAFE = {
  'ui/jar.js': 'counter.js draws the jars again', 'ui/tray.js': 'counter.js bakes the tray again', 'ui/games-art.js': 'games.js', 'screens/games.js': 'paints both boards and the small ones again (the copy that fades from a new look is gone in half a second)', 'ui/pill-bake.js': 'wakePills()', 'ui/town-bake.js': 'wake()',
  'ui/fx.js': 'fxWake(), and drawn every frame', 'ui/critters.js': 'forgetShades()', 'ui/ocha3d.js': 'three.js, and drawn every frame', 'ui/street3d.js': 'three.js, and drawn every frame', 'ui/plush-scene.js': 'its own webglcontextrestored',
  'screens/counter.js': 'onWake', 'screens/jog.js': 'onWake', 'screens/greeting.js': 'snow, drawn every frame',
  'ui/award-art.js': 'gold in the air, drawn every frame', 'ui/award-things.js': 'repaint(), called by ocha3d.js on waking', 'ui/ocha-jewels.js': 'onWake lays the patch over her clothes again',
};
test('whoever paints a canvas can paint it again', () => {
  const paints = files.filter(f => /\.getContext\(|new T\.WebGLRenderer|createElement\('canvas'\)/.test(read(f)));
  assert.deepEqual(paints.filter(f => !SAFE[f]), [], 'see docs/wake.md, then add the file to SAFE with who repaints it');
});
test('the screens that keep painted canvases listen for the wake', () => {
  for (const f of ['screens/counter.js', 'screens/jog.js', 'screens/games.js', 'screens/home.js']) assert.match(read(f), /onWake\(\(\) =>/, f);
  assert.match(read('main.js'), /wireWake\(\)/);
});
test('many canvases given back at once are painted once, and once more when the last has come', async () => {
  const on = {}, wins = {}; let hidden = false;
  globalThis.document = { get hidden() { return hidden; }, addEventListener: (n, f) => { on[n] = f; } }; globalThis.window = { addEventListener: (n, f) => { wins[n] = f; }, dispatchEvent() {} }; globalThis.innerWidth = 400; globalThis.innerHeight = 800;
  const { onWake, wireWake } = await import('../src/ui/wake.js'); let n = 0; onWake(() => { n++; }); onWake(() => { throw new Error('one screen in trouble does not stop the others'); }); wireWake();
  const warn = console.warn; console.warn = () => {};
  for (let i = 0; i < 8; i++) on.contextrestored(); await new Promise(r => setTimeout(r, 200)); assert.equal(n, 1); await new Promise(r => setTimeout(r, 1300)); assert.equal(n, 2);
  // lost while asleep: nothing is painted in the dark, but on waking
  hidden = true; on.visibilitychange(); on.contextrestored(); await new Promise(r => setTimeout(r, 200)); assert.equal(n, 2);
  hidden = false; on.visibilitychange(); await new Promise(r => setTimeout(r, 200)); assert.equal(n, 3);
  // a short look at another app with nothing lost costs nothing
  await new Promise(r => setTimeout(r, 1300)); const m = n; hidden = true; on.visibilitychange(); hidden = false; on.visibilitychange(); await new Promise(r => setTimeout(r, 200)); assert.equal(n, m);
  console.warn = warn; delete globalThis.document; delete globalThis.window;
});
