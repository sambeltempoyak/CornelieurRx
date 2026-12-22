// Bundles the text sheets into the game, for the time before (or without) the
// content server:  node tools/import_text.mjs <folder with medicines.json,
// storylines.json, conditions.json, clients.json>
// The files hold the rows of the "CRX content" sheet, keys = column names.
// Writes src/content/sheet-data.js. Only the columns the game reads are kept.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = process.argv[2];
if (!dir) { console.error('usage: node tools/import_text.mjs <folder>'); process.exit(1); }
const rows = name => JSON.parse(readFileSync(join(dir, name + '.json'), 'utf8'));
const keep = (list, cols) => list.filter(r => r && r.id && !/^(cut|drop)/i.test(r.status || '')).map(r => Object.fromEntries(cols.filter(c => r[c] !== undefined && r[c] !== '').map(c => [c, r[c]])));
const data = {
  medicines: keep(rows('medicines'), ['id', 'cls', 'name', 'tier', 'use', 'why', 'atc', 'reviewed']),
  storylines: keep(rows('storylines'), ['id', 'name', 'classes', 'why', 'meds', 'stamp', 'tier_from']),
  conditions: keep(rows('conditions'), ['id', 'name', 'cls', 'meds', 'tier']),
  clients: keep(rows('clients'), ['id', 'scale', 'kind', 'name', 'place', 'classes', 'real', 'tier_from']),
};
const out = `// Written by tools/import_text.mjs from the "CRX content" sheet rows. Do not edit by hand:
// change the sheet (or its JSON copy) and run the tool again.
export const SHEET = ${JSON.stringify(data, null, 0).replace(/\},\{/g, '},\n{')};
`;
writeFileSync(new URL('../src/content/sheet-data.js', import.meta.url), out);
console.log(Object.entries(data).map(([k, v]) => `${k} ${v.length}`).join(', '));
