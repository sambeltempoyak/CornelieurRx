// The tools of the trade: thirty, one for every ten puzzle boards of any game, never told before they are hers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { TOOLS, TOOL, EVERY, boardsOf, toolsFrom, newTools, aTool, toolUrl } from '../src/content/tools.js';
import { TOOL_NOTES, SOURCES } from '../src/content/tool-notes.js';
import { shelves } from '../src/content/reading.js';

const root = new URL('../', import.meta.url), read = p => readFileSync(new URL(p, root), 'utf8');
const ids = TOOLS.map(t => t.id);

test('thirty tools, each with a name, a time and a use', () => {
  assert.equal(TOOLS.length, 30); assert.equal(new Set(ids).size, 30);
  for (const t of TOOLS) { assert.ok(t.name && t.when && t.use, t.id); assert.equal(TOOL[t.id], t); }
  // what she already has must not change: a new one goes behind these, and none is ever taken out
  assert.deepEqual(ids.slice(0, 30), ['mortar', 'balance', 'waterbath', 'alembic', 'drugjar', 'microscope', 'pilltile', 'weights', 'pillmachine', 'percolator', 'tabletpress', 'capsules', 'syringe', 'thermometer', 'autoclave',
    'poisonbottle', 'ampoules', 'petridish', 'massspec', 'electron', 'phmeter', 'freezedryer', 'fermenter', 'xray', 'inhaler', 'chromatograph', 'dissolution', 'robot', 'thermocycler', 'cryoem']);
});

test('one for every ten boards, all games together, also one that does not exist yet', () => {
  assert.equal(EVERY, 10);
  assert.equal(toolsFrom(undefined).length, 0); assert.equal(toolsFrom({}).length, 0); assert.equal(toolsFrom({ 'tatami:easy': 9 }).length, 0);
  assert.deepEqual(toolsFrom({ 'tatami:easy': 4, 'sudoku:hard': 3, 'fillomino:medium': 3 }).map(t => t.id), ['mortar']);
  assert.deepEqual(toolsFrom({ 'tatami:easy': 9, 'kakuro:easy': 12 }).map(t => t.id), ['mortar', 'balance']);
  assert.equal(toolsFrom({ 'sudoku:easy': 299 }).length, 29); assert.equal(toolsFrom({ 'sudoku:easy': 300 }).length, 30); assert.equal(toolsFrom({ 'sudoku:easy': 5000 }).length, 30);
  assert.equal(boardsOf({ a: 3, b: -2, c: NaN, d: 4 }), 7);
});

test('a finished board celebrates what it brought, and once what this phone never told', () => {
  const at = n => ({ 'tatami:easy': n }), names = (a, b, shown) => newTools(at(a), at(b), shown).map(t => t.id);
  assert.deepEqual(names(8, 9, 0), []);
  assert.deepEqual(names(9, 10, 0), ['mortar']);
  assert.deepEqual(names(10, 11, 1), []);
  assert.deepEqual(names(19, 20, 1), ['balance']);
  assert.deepEqual(names(34, 35, 0), ['mortar', 'balance', 'waterbath']);      // boards from before the tools came: one moment for all
  assert.deepEqual(names(35, 36, 3), []);
  assert.deepEqual(names(9, 10, 5), ['mortar']);      // another player on this phone had more
  assert.deepEqual(names(12, 13, 5), []);
  assert.deepEqual(names(300, 310, 30), []);
});

test('as one says it', () => {
  const said = id => aTool(TOOL[id]);
  assert.equal(said('mortar'), 'a mortar and pestle'); assert.equal(said('alembic'), 'an alembic'); assert.equal(said('weights'), 'a set of apothecaries’ weights');
  assert.equal(said('xray'), 'an X-ray camera for crystals'); assert.equal(said('phmeter'), 'a pH meter'); assert.equal(said('petridish'), 'a Petri dish'); assert.equal(said('thermocycler'), 'a PCR machine'); assert.equal(said('electron'), 'an electron microscope');
});

test('every tool has its thing in 3D, its picture and nothing beside them', () => {
  const made = read('src/ui/tool-things.js');
  for (const id of ids) { assert.match(made, new RegExp(`^  ${id}\\(\\) \\{`, 'm'), `${id} in ui/tool-things.js`); const n = statSync(new URL(toolUrl(id), root)).size; assert.ok(n > 3000 && n < 60000, `${id}: ${n} bytes`); }
  assert.deepEqual(readdirSync(new URL('assets/tools/', root)).sort(), ids.map(id => `${id}.webp`).sort());
});

test('every story names what it was read in, and every source is used', () => {
  assert.deepEqual(Object.keys(TOOL_NOTES).sort(), [...ids].sort()); const used = new Set();
  for (const id of ids) { const [story, from] = TOOL_NOTES[id]; assert.ok(story.length > 110 && story.length < 330, `${id}: ${story.length}`); assert.ok(from.length, id); for (const k of from) { assert.ok(SOURCES[k], k); used.add(k); } }
  for (const [k, [cite, url]] of Object.entries(SOURCES)) { assert.ok(used.has(k), `${k} is not used`); assert.ok(cite.length > 20, k); assert.match(url, /^https:\/\//, k); }
});

test('nothing gives away a tool she does not have', () => {
  const book = tools => shelves(tools).find(s => s.id === 'tools');
  assert.equal(book([]), undefined);
  assert.deepEqual([...new Set(book(toolsFrom({ 'tatami:easy': 20 })).groups[0].items.map(i => i.label))], ['Mortar and pestle', 'Balance']);
  assert.match(read('src/screens/study.js'), /shelves\(toolsFrom\(S\.cleared\)\)/);
  const page = read('src/screens/tools.js'); assert.match(page, /if \(!have\.length\) return ''/); assert.doesNotMatch(page, /TOOLS\.length\}/);      // no count of what is missing
});
