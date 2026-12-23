// What the owner's sheet is told besides the save itself: names and places a
// person can read. The save (core/store.js) holds only ids; the server writes
// one line per player from both (apps-script/Code.gs, THE LEDGER).
import { PILLARS, PILLAR } from '../content/pillars.js';
import { OUTFITS, HAIR } from '../content/outfits.js';
import { STATUE } from '../content/statues.js';
import { PLUSH } from '../content/plushies.js';
import { CITY } from '../ui/buildings/city.js';
import { titlesEarned } from '../sim/campus.js';

const byId = list => Object.fromEntries(list.map(o => [o.id, o]));
const CLOTHES = byId(OUTFITS), HAIRS = byId(HAIR);
// id -> name, only for what this player has
const names = (ids, table) => Object.fromEntries((ids || []).map(id => [id, (table[id] || {}).name || id]));

export function ledgerView(S, version = '') {
  const built = {};
  S.lots.forEach((key, i) => {
    if (!key) return;
    const [id, n] = key.split(':'), at = CITY.plots[i] || {}, level = (PILLAR[id] || { levels: [] }).levels[n - 1] || {};
    built[key] = { x: Math.round(at.x), y: Math.round(at.y), name: level.building || key };
  });
  return {
    version, built,
    pillars: Object.fromEntries(PILLARS.map(p => [p.id, p.short])),
    titles: titlesEarned(S.levels, S.known).map(t => t.name),
    honours: Object.fromEntries(titlesEarned(S.levels, S.known).map(t => [t.at, t.name])),
    statues: names(S.statues, STATUE), plushies: names(S.plushies, PLUSH),
    outfits: names(S.owned, CLOTHES), hairs: names(S.hairs, HAIRS),
  };
}
