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
    ...CASES.flatMap(c => c.options.map((o, i) => [c.id, i, o.label, o.detail, o.cost ?? '', o.hy ?? '', o.note]))],
  Pillars: [['id', 'short', 'full', 'measure', 'measure_what', 'color', 'summary'],
    ...PILLARS.map(p => [p.id, p.short, p.full, p.measure.name, p.measure.what, p.color, p.summary])],
  Levels: [['pillar', 'level', 'building', 'price_gbp', 'stage', 'example', 'look', 'history', 'learn', 'price_basis', 'paper', 'paper_url', 'art_id'],
    ...PILLARS.flatMap((p, pi) => p.levels.map(l => [p.id, l.n, l.building, l.price, l.stage, l.example, l.look, l.history, l.learn, l.basis, l.paper, l.url, `F${pi + 1}${String(l.n).padStart(2, '0')}`]))],
  Stories: [['id', 'chapter', 'title', 'text', 'unlocks_at', 'status']],
  Issues: [['id', 'topic', 'issue', 'game_hook', 'src', 'status']],
  Sources: [['id', 'cite', 'url', 'checked'], ...Object.entries(SOURCES).map(([id, s]) => [id, s.cite, s.url, s.checked ? 'TRUE' : 'FALSE'])],
  Strings: [['key', 'en', 'id_ID']],
  Assets: [['id', 'kind', 'name', 'file', 'status', 'kb', 'notes'],
    ...OUTFITS.filter(o => /^C\d/.test(o.id)).map(o => [o.id, 'outfit', o.name, '', 'source', '', '']),
    ...PILLARS.flatMap((p, pi) => p.levels.map(l => [`F${pi + 1}${String(l.n).padStart(2, '0')}`, 'building', `${p.short} ${l.n}: ${l.building}`, '', 'brief', '', '']))],
};

const out = { schema: 'crx-seed/1', made: new Date().toISOString().slice(0, 10), tabs };
writeFileSync(new URL('../data/seed.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
console.log('data/seed.json:', Object.entries(tabs).map(([k, v]) => `${k} ${v.length - 1}`).join(', '));
