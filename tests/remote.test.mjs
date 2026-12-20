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
  assert.equal(c.cases.length, CASES.length);
  assert.deepEqual(c.cases.map(x => x.best), CASES.map(x => x.best));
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
