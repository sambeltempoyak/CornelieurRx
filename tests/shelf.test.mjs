// Her shelf shows finished pictures (docs/speed.md). Each is named by its own drawing: change a drawing and its picture must be made anew.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { statueSvg, STATUE_IDS } from '../src/ui/statue-art.js';
import { herbSvg } from '../src/ui/herb-art.js';
import { hallSvg } from '../src/ui/hall-art.js';
import { HERBS } from '../src/content/herbs.js';
import { STATUES } from '../src/content/statues.js';
import { mark, PICS, shelfPic, hallPic, allPics } from '../src/content/shelf-pics.js';
import { whole } from '../src/ui/quiet.js';

const root = new URL('../', import.meta.url), read = f => readFileSync(new URL(f, root), 'utf8'), size = f => statSync(new URL(f, root)).size;
const AGAIN = 'a drawing was changed: run node tools/shelf/pictures.cjs, then npm run build';

test('every statue, every plant and the hall has the picture of its drawing as it is now', () => {
  for (const id of STATUE_IDS) assert.equal(PICS.statue[id], mark(statueSvg(id)), `${id}: ${AGAIN}`);
  for (const h of HERBS) assert.equal(PICS.herb[h.id], mark(herbSvg(h.id)), `${h.id}: ${AGAIN}`);
  for (const h of HERBS) assert.equal(PICS.bed[h.id], mark(herbSvg(h.id, true)), `${h.id} in a planter: ${AGAIN}`);
  assert.equal(PICS.hall.night, mark(hallSvg('night')), `the hall: ${AGAIN}`);
  assert.deepEqual(STATUES.map(s => s.id).filter(id => !PICS.statue[id]), []);
});
test('the pictures are there, they are small, and none is left over', () => {
  const all = [...allPics(), ...HERBS.map(h => shelfPic('bed', h.id))]; assert.equal(allPics().length, STATUE_IDS.length + HERBS.length); assert.equal(new Set(all).size, all.length);
  for (const f of all) { const n = size(f); assert.ok(n > 1000 && n < 40000, `${f}: ${n}`); }
  assert.deepEqual(readdirSync(new URL('assets/shelf/', root)).sort(), all.map(f => f.split('/').pop()).sort());
  assert.ok(size(hallPic()) < 250000); assert.deepEqual(readdirSync(new URL('assets/', root)).filter(f => /^hall-/.test(f)), [hallPic().split('/').pop()]);
  assert.equal(shelfPic('statue', 'eros'), `assets/shelf/eros-${PICS.statue.eros}.webp`);
});
test('the shelf hangs no drawings', () => {
  assert.doesNotMatch(read('src/screens/herbs.js').match(/export function herbShelf[\s\S]*?\n}/)[0], /herbSvg|data:image/);
  assert.doesNotMatch(read('src/screens/mansion.js').match(/function finds\(\)[\s\S]*?\n}/)[0], /statueSvg|statueUrl/);
});
test('nothing in the drawing of the town moves without end', () => {
  // one bobbing mark inside it has the whole drawing made anew for every picture; the two pulses are for a moment only, while she chooses a plot
  const css = ['home', 'polish', 'app'].map(f => read(`styles/${f}.css`)).join('\n'), lines = css.split('\n').filter(l => /\.scene /.test(l) && /infinite/.test(l)).map(l => l.trim().split(' {')[0]);
  assert.deepEqual(lines.filter(l => !/^\.scene (\.lbl\.can|\.glint|\.plot \.plus\.can|\.invite)|\.found/.test(l)), []);
  assert.match(read('src/screens/home.js'), /className = 'askmark'/);
});
test('work in steps gives what the same work gives at once', () => {
  const work = function* (n) { let s = 0; for (let i = 0; i < n; i++) { s += i; yield; } return s; };
  assert.equal(whole(work(5)), 10); const g = work(3); g.next(); assert.equal(whole(g), 3);      // begun in the pauses, finished at once
});
