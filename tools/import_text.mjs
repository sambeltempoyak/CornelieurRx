// Bundles the text sheets into the game, for the time before (or without) the
// content server:  node tools/import_text.mjs <folder with medicines.json,
// storylines.json, conditions.json, clients.json>
// The files hold the rows of the "CRX content" sheet, keys = column names.
// Writes src/content/sheet-data.js. Only the columns the game reads are kept.
// With stories.json in the folder it also writes src/content/medicine-stories.js: the longer text of each
// medicine and the papers it stands on. A row there is { id, src: [papers], cards: [[title, text], ...] }; a row from before
// the cards has info: [paragraph, ...] instead, and still works. That file is fetched only when a drawer of the study is opened.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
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
// The day moves only when the words did: a new one would make the server's copy count as the older of the two.
const words = JSON.stringify(data, null, 0).replace(/\},\{/g, '},\n{'), home = new URL('../src/content/sheet-data.js', import.meta.url);
const was = existsSync(home) ? readFileSync(home, 'utf8') : '', same = was.includes(`export const SHEET = ${words};`) && /AS_OF = '([^']+)'/.exec(was);
const out = `// Written by tools/import_text.mjs from the "CRX content" sheet rows. Do not edit by hand:
// change the sheet (or its JSON copy) and run the tool again.
// The day these words were taken over. The server's own copy counts only when it was published later (core/remote.js).
export const AS_OF = '${same ? same[1] : new Date().toISOString()}';
export const SHEET = ${words};
`;
writeFileSync(home, out);
console.log(Object.entries(data).map(([k, v]) => `${k} ${v.length}`).join(', '));

if (existsSync(join(dir, 'stories.json'))) {
  const list = rows('stories'), have = new Set(data.medicines.map(m => m.id)), papers = {}, stories = {};
  for (const m of list) {
    const text = m.cards && m.cards.length ? m.cards : m.info || [];
    if (!have.has(m.id) || !text.length || !m.src.length) throw new Error('a story without a medicine, a text or a source: ' + m.id);
    for (const s of m.src) papers[s.id] = [s.cite.replace(/\s*doi:\S+$/, ''), ...(/^(PMC)?\d+$/.test(s.id) ? [] : [s.url])];
    stories[m.id] = [m.src.map(s => s.id), ...text];
  }
  for (const id of have) if (!stories[id]) console.warn('no story yet:', id);
  const js = o => JSON.stringify(o, null, 0).replace(/\],"/g, '],\n"');
  writeFileSync(new URL('../src/content/medicine-stories.js', import.meta.url), `// Written by tools/import_text.mjs from stories.json. Do not edit by hand.
// The cards of each medicine, one page each (a blank line starts a new paragraph), and the papers that stand with it. Every
// paper was opened and read in its open text or abstract on 25 Dec 2026; the passages kept from each are in the project's own record, not here.
// paper: its number at PubMed Central (PMC…) or PubMed -> [reference, address when it is neither]
export const PAPERS = ${js(papers)};
// medicine -> [its papers, [title, text], [title, text], ...]; a text without cards is [its papers, paragraph, paragraph]
export const STORIES = ${js(stories)};
export const paperUrl = id => PAPERS[id][1] || (id.startsWith('PMC') ? 'https://pmc.ncbi.nlm.nih.gov/articles/' + id + '/' : 'https://pubmed.ncbi.nlm.nih.gov/' + id + '/');
`);
  console.log(`stories ${Object.keys(stories).length}, papers ${Object.keys(papers).length}`);
}
