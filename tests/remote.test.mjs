import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { normaliseContent } from '../src/core/remote.js';
import { validApi } from '../src/core/config.js';
import { MEDS, NAMES } from '../src/content/formulary.js';
import { CASES } from '../src/content/cases.js';

const seed = JSON.parse(readFileSync(new URL('../data/seed.json', import.meta.url)));
const rows = name => { const [h, ...r] = seed.tabs[name]; return r.map(v => Object.fromEntries(h.map((k, i) => [k, v[i]]))); };

test('a bundle built the way the script builds it reads back as the bundled content', () => {
  const opts = rows('CaseOptions');
  const bundle = {
    version: '2026-12-21.000000',
    medicines: rows('Medicines'), patients: rows('Patients').map(p => p.name),
    cases: rows('Cases').map(c => ({ ...c, options: opts.filter(o => o.case_id === c.id) })),
  };
  const c = normaliseContent(bundle);
  assert.equal(c.medicines.length, MEDS.length);
  assert.deepEqual(c.medicines.map(m => m.id), MEDS.map(m => m.id));
  assert.deepEqual(c.patients, NAMES);
  // the sheet holds the first twenty-six dilemmas; the later ones live in the code only
  assert.equal(c.cases.length, 26);
  assert.deepEqual(c.cases.map(x => x.best), CASES.slice(0, 26).map(x => x.best));
});

test('broken parts are dropped and the bundled ones kept', () => {
  const c = normaliseContent({ version: 'x', medicines: [{ id: 'a', cls: 'Z', name: 'Nope', use: 'x' }], patients: ['One'], cases: [{ id: 'c', title: 't', ask: 'a', options: [{ label: 'only one' }] }] });
  assert.equal(c.medicines, null);
  assert.equal(c.patients, null);
  assert.equal(c.cases, null);
  assert.equal(normaliseContent('nonsense'), null);
});

test('only Apps Script web app addresses are accepted as the server', () => {
  assert.ok(validApi('https://script.google.com/macros/s/AKfycbx-abc_123/exec'));
  assert.ok(!validApi('https://example.com/exec'));
  assert.ok(!validApi('javascript:alert(1)'));
});

test('her lines and the text tabs come through, drafts and unreadable rows do not', () => {
  const lines = Array.from({ length: 12 }, (_, i) => ({ id: 'l' + i, kind: i % 2 ? 'fact' : 'cheer', text: 'A line ' + i, checked: i !== 3, status: i === 5 ? 'draft' : 'live', min_level: i === 7 ? 20 : '' }));
  const c = normaliseContent({ version: 'x', lines, storylines: [{ id: 's1' }], cases: [{ id: 'd', status: 'draft', title: 't', ask: 'a', options: [{ label: 'a' }, { label: 'b' }] }] });
  assert.equal(c.lines.length, 11);
  assert.equal(c.lines.find(l => l.id === 'l3').checked, false);
  assert.equal(c.lines.find(l => l.id === 'l7').minLevel, 20);
  assert.deepEqual(Object.keys(c.text), ['storylines']);
  assert.equal(c.cases, null);
  assert.equal(normaliseContent({ version: 'x', lines: [{ id: 'a', text: 'only one' }] }).lines, null);
});
