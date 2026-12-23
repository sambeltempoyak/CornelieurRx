// Her investments. Pure functions, no DOM, no clock: easy to test and tune.
//
// Eight pillars, fifteen levels each, bought in any order. They do not change
// the match-3. Every building pays the Foundation and makes her better known at
// the close of each shift (takings and heardAll in economy.js), each pillar has a
// measure, and a title comes when enough people know her and the right pillars carry it.
import { PILLARS, PILLAR, RANKS, MAX_LEVEL, TOTAL_LEVELS } from '../content/pillars.js';
import { TITLES } from '../content/titles.js';
import { investPrice } from './economy.js';

export const DAY_SECONDS = 60;
export const OFFLINE_CAP_DAYS = 240;

// The price of the next level of a pillar (lv = levels already built).
export function levelCost(id, lv) {
  const p = PILLAR[id];
  if (!p || lv >= MAX_LEVEL) return Infinity;
  const full = investPrice(id, lv), b = boonOf();   // one price list, the one the counter's pay is built on
  return b && b.id === id ? Math.round(full * (1 - b.pct / 100)) : full;
}
// A good answer to a dilemma takes a tenth off the next level of one ladder. The store says which.
let boonOf = () => null;
export const useBoon = f => { boonOf = f; };
export const stageCost = levelCost; // older name

export const stagesBuilt = levels => PILLARS.reduce((n, p) => n + (levels[p.id] || 0), 0);
export const totalLevels = stagesBuilt;

// What she has reached in one pillar's measure.
export function measureOf(levels, id) {
  const p = PILLAR[id], lv = levels[id] || 0;
  return { name: p.measure.name, level: lv, stage: lv ? p.levels[lv - 1].stage : 'Not started', building: lv ? p.levels[lv - 1].building : 'Empty plot' };
}

// Titles: one is earned when enough people have heard of her (`known`, S.known) and every pillar
// it needs is high enough. Neither ever goes down, so a title once earned stays.
export function titleMet(levels, t, known) {
  return known >= t.known && Object.entries(t.needs).every(([id, lv]) => (levels[id] || 0) >= lv);
}
export const titlesEarned = (levels, known) => TITLES.filter(t => titleMet(levels, t, known));
export function titleOf(levels, known) { const got = titlesEarned(levels, known); return got.length ? got[got.length - 1] : null; }
export function nextTitle(levels, known) { return TITLES.find(t => !titleMet(levels, t, known)) || null; }
// What is still missing for a title, in order: [{ id, have, need }], and the people.
export function titleGaps(levels, t, known) {
  return {
    known: { have: known, need: t.known },
    pillars: Object.entries(t.needs).map(([id, need]) => ({ id, have: levels[id] || 0, need })),
  };
}
// The rule before version 5 of the save: levels alone, no name yet. A game that earned a title by it keeps the title.
export const knownForTitles = levels => Math.max(0, ...TITLES.filter(t => stagesBuilt(levels) >= t.at && titleMet(levels, t, Infinity)).map(t => t.known));

// The far town grows a step every ten levels; her house grows with her titles.
export const backdropStage = levels => Math.min(12, Math.floor(stagesBuilt(levels) / 10));
export const mansionStage = (levels, known) => Math.min(4, Math.floor(titlesEarned(levels, known).length / 5));

// How far her medicines travel. The counter reads this to pick its buyers.
export function rankOf(built) {
  let ix = 0;
  RANKS.forEach((r, i) => { if (built >= r.at) ix = i; });
  const next = RANKS[ix + 1] || null;
  return { ix, name: RANKS[ix].name, next, progress: next ? (built - RANKS[ix].at) / (next.at - RANKS[ix].at) : 1 };
}

// Nothing is earned by waiting: the buildings settle up when a shift closes, and once a day with the
// morning post (screens/keepsakes.js). The store still asks here, should that ever change.
export function advance() { return { coins: 0 }; }
export { TOTAL_LEVELS };
