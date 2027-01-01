// Bundles the text of the 120 buildings into the game:  node tools/import_investments.mjs <the text, a JSON file>
// A row there is { key: 'bld:rnd:1', building, cards: [[title, text], ...], sources: ['reference, address', ...] }; a blank line in
// a text starts a new paragraph. Any other field of a row is a note for the writers and stays out of the game.
// A row may carry `blurb`, the few lines the ledger shows under the building: they go to src/content/investment-notes.js.
// Writes src/content/investment-cards.js. The prices, the steps and the older, shorter words stay in src/content/pillars.js.
import { readFileSync, writeFileSync } from 'node:fs';
import { PILLAR } from '../src/content/pillars.js';

const file = process.argv[2];
if (!file) { console.error('usage: node tools/import_investments.mjs <file.json>'); process.exit(1); }

// 'reference, address' -> [reference, address]; a DOI or a PubMed number is an address too. Without any of them: [reference].
const WHERE = /[\s,;(]*(?:(https?:\/\/[^\s;]+)|doi:? *(10\.[^\s;]+)|PMID:? *(\d+))\s*(\([^)]*\))?\s*;?\s*/;
function split(line) {
  const out = []; let left = line.trim(), was = '';
  for (let m; left && (m = WHERE.exec(left));) {
    const [all, web, doi, pmid, note] = m, own = left.slice(0, m.index).trim(), name = own === 'and' ? was : own; was = name; left = left.slice(m.index + all.length);
    if (name.length < 8) throw new Error('an address without a reference: ' + line);
    out.push([name + (note && !/^\(abstracts?\)$/.test(note) ? ' ' + note : ''), web || (doi ? 'https://doi.org/' + doi : `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`)]);
  }
  if (left) { if (out.length) throw new Error('words after the address: ' + line); out.push([left]); }
  return out;
}

const cards = {}, notes = {};
for (const r of JSON.parse(readFileSync(file, 'utf8'))) {
  const [, id, n] = /^bld:(\w+):(\d+)$/.exec(r.key) || [], l = PILLAR[id] && PILLAR[id].levels[n - 1];
  if (!l || l.building !== r.building || cards[`${id}:${n}`]) throw new Error('not one of her buildings, or twice: ' + r.key);
  if (r.blurb) notes[`${id}:${n}`] = r.blurb.trim();
  cards[`${id}:${n}`] = [r.sources.flatMap(split), ...r.cards.map(([title, text]) => [title, text.trim()])];
}
writeFileSync(new URL('../src/content/investment-cards.js', import.meta.url), `// Written by tools/import_investments.mjs. Do not edit by hand.
// The cards of each building, one page each, and what they were written from. A blank line starts a new paragraph; a paragraph of
// several lines is a list under its own small heading. Fetched only when a building's story is opened.
// building -> [[[reference, address when there is one], ...], [title, text], [title, text], ...]
export const CARDS = ${JSON.stringify(cards).replace(/\],"/g, '],\n"')};
`);
writeFileSync(new URL('../src/content/investment-notes.js', import.meta.url), `// Written by tools/import_investments.mjs. Do not edit by hand.
// A few lines about each building for the ledger: what it is, and why it follows the building before it. Its story tells the rest.
export const NOTES = ${JSON.stringify(notes).replace(/","/g, '",\n"')};
`);
console.log(`buildings ${Object.keys(cards).length}, sources ${Object.values(cards).reduce((n, c) => n + c[0].length, 0)}`);
