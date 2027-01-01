// Bundles the cards of London's own forty blocks into the game:  node tools/import_places.mjs <the text, a JSON file>
// A row there is { key: 'city:eye', name, cards: [[title, text] x 3], sources: ['reference, https://address', ...] }.
// Any other field of a row is a note for the writers and stays out of the game. Writes src/content/city-stories.js.
import { readFileSync, writeFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) { console.error('usage: node tools/import_places.mjs <file.json>'); process.exit(1); }
const TITLES = ['Story of the landmark', 'Fun fact', 'Worth a visit?'];
const curl = t => t.trim().replace(/'/g, '’');

const out = {};
for (const r of JSON.parse(readFileSync(file, 'utf8'))) {
  const id = (/^city:(\w+)$/.exec(r.key) || [])[1];
  if (!id || out[id] || r.cards.length !== 3 || r.cards.some(([t], i) => t !== TITLES[i])) throw new Error('not a place with its three cards, or twice: ' + r.key);
  const from = r.sources.flatMap(s => { const m = /^(.+?),? (https:\/\/\S+)$/.exec(s.trim()); if (!m) throw new Error('a source without its address: ' + s); return [curl(m[1]), m[2]]; });
  // what the three cards were read from stands under the last of them
  out[id] = r.cards.map(([title, text], i) => [title, curl(text), ...(i === 2 ? from : [])]);
}
writeFileSync(new URL('../src/content/city-stories.js', import.meta.url), `// Written by tools/import_places.mjs. Do not edit by hand.
// The stories of London's own forty blocks (the landmarks, bridges, parks and streets that join the Quarter as she builds):
// three cards each. The story of the place, one true story that ties it to medicines, and whether it is worth a visit.
// A card is [title, text, reference, address, reference, address ...]; what all three were read from stands under the last.
// Words between ‘ and ’ are the source's own. Four of the ten streets are not real addresses, and their first card says so.
// Loaded when the first card is opened, so the town itself does not wait for it.
export const CITY_STORIES = {
${Object.entries(out).map(([id, pages]) => `${id}: ${JSON.stringify(pages)},`).join('\n')}
};
`);
console.log(`places ${Object.keys(out).length}`);
