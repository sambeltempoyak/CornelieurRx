// The healing plants: forty of them, one for every three buildings, each with its drawing, the part that heals, a story and its papers;
// and the few that stand in the planter boxes change from jog to jog.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HERBS, HERB, EVERY, BEDS, herbDue, herbNext, bedsFor, forWhat } from '../src/content/herbs.js';
import { NOTES, PAPERS, KIND, WHO_LIST } from '../src/content/herb-notes.js';
import { herbSvg } from '../src/ui/herb-art.js';
import { partSvg } from '../src/ui/herb-parts.js';
import { PHOTO, LICENCE, licenceUrl } from '../src/content/herb-photos.js';
import { readdirSync, statSync } from 'node:fs';
import { TOTAL_LEVELS } from '../src/content/pillars.js';
import { migrate, S, replaceState, jogged } from '../src/core/store.js';
import { covers } from '../src/core/autosave.js';

test('forty plants, one for every three buildings, the last at a hundred and twenty', () => {
  assert.equal(HERBS.length, 40); assert.equal(new Set(HERBS.map(h => h.id)).size, 40); assert.equal(EVERY, 3);
  assert.deepEqual(HERBS.map(h => h.at), Array.from({ length: 40 }, (_, i) => 3 * (i + 1)));
  assert.equal(HERBS.at(-1).at, TOTAL_LEVELS); assert.equal(HERBS.at(-1).id, 'poppy');
});
test('every plant says which part heals and what for, and has a story that rests on a paper', () => {
  assert.deepEqual(Object.keys(NOTES).sort(), HERBS.map(h => h.id).sort());
  const used = new Set();
  for (const h of HERBS) {
    const [kind, story, , , papers] = NOTES[h.id];
    assert.ok(h.name && h.latin && h.part && h.heals && /^for [a-zA-Z]/.test(forWhat(h)), h.id);
    assert.ok(KIND[kind], h.id); assert.ok(story.length > 120 && story.length < 460, `${h.id}: ${story.length}`);
    assert.ok(papers.length, `${h.id} has no paper`);
    for (const k of papers) { const [cite, url] = PAPERS[k]; used.add(k); assert.match(cite, /\((1[89]|20)\d\d\)\. .+ \S*\d/, k); assert.match(url, /^https:\/\/(pmc\.ncbi\.nlm\.nih\.gov|doi\.org|pubmed\.ncbi\.nlm\.nih\.gov)\//, k); }
  }
  assert.deepEqual(Object.keys(PAPERS).filter(k => !used.has(k)), []); assert.match(WHO_LIST[1], /who\.int/);
});
test('every plant is drawn, in its pot and bare, and so is its part', () => {
  const seen = new Set();
  for (const h of HERBS) for (const svg of [herbSvg(h.id), herbSvg(h.id, true), partSvg(h.id)]) {
    assert.match(svg, /^<svg [^>]+viewBox="0 0 \d+ \d+"/, h.id); assert.doesNotMatch(svg, /NaN|undefined|null|Infinity/, h.id);
    assert.equal((svg.match(/<g[ >]/g) || []).length, (svg.match(/<\/g>/g) || []).length, h.id); assert.ok(!seen.has(svg), h.id); seen.add(svg);
  }
});
test('every card has its photograph, with who made it, on which terms, and where that is written', () => {
  const at = new URL('../assets/herbs/', import.meta.url), ids = HERBS.map(h => h.id).sort();
  assert.deepEqual(Object.keys(PHOTO).sort(), ids); assert.deepEqual(readdirSync(at).sort(), ids.map(id => id + '.webp'));
  for (const id of ids) {
    const [what, by, licence, page] = PHOTO[id]; assert.ok(what.length > 6 && by, id); assert.ok(LICENCE[licence], id); assert.match(licenceUrl(licence), /^https:\/\/creativecommons\.org\/[a-z-]+\/[a-z-]+\/([\d.]+\/)?$/, id);
    assert.match(page, /^https:\/\/(commons\.wikimedia\.org\/wiki\/File:|www\.inaturalist\.org\/)/, id); assert.ok(statSync(new URL(id + '.webp', at)).size < 160000, id);
  }
});
test('they come in their order, when the town is large enough', () => {
  assert.equal(herbDue([], 2), null); assert.equal(herbDue([], 3).id, 'ginger'); assert.equal(herbDue(['ginger'], 5), null); assert.equal(herbDue(['ginger'], 6).id, 'cranberry');
  const have = []; for (let h; (h = herbDue(have, 120));) have.push(h.id); assert.deepEqual(have, HERBS.map(h => h.id)); assert.equal(herbNext(have), null);
  assert.equal(herbNext(['ginger']).id, 'cranberry');
});
test('three or four of hers stand in the boxes, and others the next time', () => {
  assert.deepEqual(bedsFor([]), []); assert.deepEqual(bedsFor(['ginger']), ['ginger']);
  const have = HERBS.slice(0, 11).map(h => h.id), seen = new Set(); let last = [];
  for (let i = 0; i < 3; i++) { const beds = bedsFor(have, last); assert.equal(beds.length, BEDS); assert.equal(new Set(beds).size, BEDS); assert.ok(beds.every(id => have.includes(id) && !last.includes(id))); beds.forEach(id => seen.add(id)); last = beds; }
  assert.ok(seen.size > BEDS);
  assert.deepEqual(bedsFor(['ginger', 'not-known', 'clove', 'tea']).sort(), ['clove', 'ginger', 'tea']);   // an id of a later version waits
});
test('a find is kept once, an older game opens with none, and the further game is the one that has more', () => {
  assert.deepEqual(migrate({ v: 5, coins: 1 }).herbs, []); assert.deepEqual(migrate({ v: 5, herbs: ['ginger'] }).herbs, ['ginger']);
  replaceState(migrate(null)); jogged({ purse: 0, seconds: 30, metres: 100, herbs: ['ginger', 'cranberry'] }); jogged({ purse: 0, seconds: 30, metres: 100, herbs: ['ginger'] });
  assert.deepEqual(S.herbs, ['ginger', 'cranberry']);
  const a = { shifts: 1, herbs: ['ginger'] }; assert.ok(covers(a, { shifts: 1 })); assert.ok(!covers({ shifts: 1 }, a));
  for (const id of S.herbs) assert.ok(HERB[id]);
});
