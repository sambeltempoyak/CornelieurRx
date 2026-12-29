// Writes down what a save looks like today, in tests/saves/shape.json: every field with its kind, and every
// id a player can own or build. tests/saves.test.mjs compares the game with it. It only ever adds; a field or
// an id that has gone is a broken save for somebody, so this refuses and says so. Rules: docs/autosave.md.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { migrate, VERSION } from '../src/core/store.js';
import { PILLARS, MAX_LEVEL } from '../src/content/pillars.js';
import { OUTFITS, HAIR } from '../src/content/outfits.js';
import { STATUES } from '../src/content/statues.js';
import { PLUSHIES } from '../src/content/plushies.js';
import { HERBS } from '../src/content/herbs.js';
import { JEWELS } from '../src/content/jewels.js';

export const FILE = new URL('../tests/saves/shape.json', import.meta.url);
const kind = v => (v === null ? 'empty' : Array.isArray(v) ? 'list' : typeof v);
const ids = l => l.map(x => x.id);
export function shapeNow() {
  const s = migrate(null);
  return { version: VERSION, fields: Object.fromEntries(Object.keys(s).map(k => [k, kind(s[k])])), plots: s.lots.length, levels: MAX_LEVEL,
    ids: { pillars: ids(PILLARS), outfits: ids(OUTFITS), hair: ids(HAIR), statues: ids(STATUES), plushies: ids(PLUSHIES), herbs: ids(HERBS), jewels: ids(JEWELS) } };
}
// What the game has lost since it was written down, and what is new and not written down yet.
export function compare(was, now) {
  const lost = [], added = [];
  for (const [k, t] of Object.entries(was.fields)) if (now.fields[k] !== t) lost.push(`field ${k} (${t} -> ${now.fields[k] || 'gone'})`);
  for (const k of Object.keys(now.fields)) if (!(k in was.fields)) added.push(`field ${k}`);
  for (const [k, l] of Object.entries(was.ids)) for (const id of l) if (!(now.ids[k] || []).includes(id)) lost.push(`${k} ${id}`);
  for (const [k, l] of Object.entries(now.ids)) for (const id of l) if (!(was.ids[k] || []).includes(id)) added.push(`${k} ${id}`);
  for (const k of ['plots', 'levels', 'version']) if (now[k] < was[k]) lost.push(`fewer ${k}`); else if (now[k] > was[k]) added.push(k);
  return { lost, added };
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  const now = shapeNow(), was = existsSync(FILE) ? JSON.parse(readFileSync(FILE)) : null, d = was ? compare(was, now) : { lost: [], added: ['everything'] };
  if (d.lost.length) { console.error('Not written. Saves out there still hold: ' + d.lost.join(', ') + '.\nKeep them, or translate them in migrate() and take them out of shape.json by hand.'); process.exit(1); }
  writeFileSync(FILE, JSON.stringify(now, null, 1) + '\n'); console.log('Added: ' + (d.added.join(', ') || 'nothing'));
}
