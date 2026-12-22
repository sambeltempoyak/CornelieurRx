// Writes data/seed.json: the content bundled in src/content, laid out as the
// tabs of the Drive content sheet. The Apps Script's importSeed() reads this
// file from the game's site and fills an empty sheet with it, so the sheet
// starts from what the game already has.
//   node tools/export_seed.mjs
import { writeFileSync } from 'node:fs';
import { CLASSES, MEDS, NAMES } from '../src/content/formulary.js';
import { CASES } from '../src/content/cases.js';
import { PILLARS } from '../src/content/pillars.js';
import { SOURCES } from '../src/content/sources.js';
import { REACH } from '../src/sim/economy.js';
import { OUTFITS } from '../src/content/outfits.js';

// Tab name -> [header, ...rows]. Extra columns (form, strength...) are for the
// design team; the game reads only the columns it knows.
const tabs = {
  Classes: [['id', 'name', 'col', 'shape', 'unlock'], ...CLASSES.map(c => [c.id, c.name, c.col, c.shape, c.unlock])],
  Medicines: [['id', 'cls', 'name', 'tier', 'use', 'why', 'reviewed', 'atc', 'form', 'strength', 'essential', 'notes'],
    ...MEDS.map(m => [m.id, m.cls, m.name, m.tier, m.use, m.why, m.reviewed ? 'TRUE' : 'FALSE', m.atc || '', '', '', '', ''])],
  Patients: [['name', 'origin', 'notes'], ...NAMES.map(n => [n, '', ''])],
  Buyers: [['tier', 'reach', 'name'], ...REACH.flatMap((r, i) => r.buyers.map(b => [i, r.id, b]))],
  Cases: [['id', 'title', 'method', 'ask', 'best', 'learn', 'real', 'src'],
    ...CASES.map(c => [c.id, c.title, c.method, c.ask, c.best === null ? '' : c.best, c.learn, c.real, c.src || ''])],
  CaseOptions: [['case_id', 'ix', 'label', 'detail', 'cost', 'hy', 'note'],
    ...CASES.flatMap(c => c.options.map((o, i) => [c.id, i, o.label, o.detail, o.cost, o.hy, o.note]))],
  Buildings: [['id', 'name', 'short', 'dim', 'color', 'concept', 'counter'],
    ...PILLARS.map(p => [p.id, p.name, p.short, p.dim, p.color, p.concept, p.counter])],
  Stages: [['building', 'stage', 'name', 'look', 'real_title', 'real_text', 'src', 'art_id'],
    ...PILLARS.flatMap((p, pi) => p.stages.map((s, si) => [p.id, si + 1, s.name, s.look, s.real.title, s.real.text, s.real.src, `F${pi + 1}${String(si + 1).padStart(2, '0')}`]))],
  Stories: [['id', 'chapter', 'title', 'text', 'unlocks_at', 'status']],
  Issues: [['id', 'topic', 'issue', 'game_hook', 'src', 'status']],
  Sources: [['id', 'cite', 'url', 'checked'], ...Object.entries(SOURCES).map(([id, s]) => [id, s.cite, s.url, s.checked ? 'TRUE' : 'FALSE'])],
  Strings: [['key', 'en', 'id_ID']],
  Assets: [['id', 'kind', 'name', 'file', 'status', 'kb', 'notes'],
    ...OUTFITS.filter(o => /^C\d/.test(o.id)).map(o => [o.id, 'outfit', o.name, '', 'source', '', '']),
    ...PILLARS.flatMap((p, pi) => p.stages.map((s, si) => [`F${pi + 1}${String(si + 1).padStart(2, '0')}`, 'building', `${p.short}: ${s.name}`, '', 'brief', '', '']))],
};

const out = { schema: 'crx-seed/1', made: new Date().toISOString().slice(0, 10), tabs };
writeFileSync(new URL('../data/seed.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log('data/seed.json:', Object.entries(tabs).map(([k, v]) => `${k} ${v.length - 1}`).join(', '));
