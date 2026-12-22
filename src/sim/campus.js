// Her investments. Pure functions, no DOM, no clock: easy to test and tune.
//
// Eight pillars, fifteen levels each, bought in any order. They do not change
// the match-3. They raise her standing: each pillar has a measure, and every
// five levels in all can bring a title, if the right pillars carry it.
import { PILLARS, PILLAR, RANKS, MAX_LEVEL, TOTAL_LEVELS } from '../content/pillars.js';
import { TITLES } from '../content/titles.js';
import { CLASSES, MEDS } from '../content/formulary.js';

export const DAY_SECONDS = 60;
export const OFFLINE_CAP_DAYS = 240;

// The price of the next level of a pillar (lv = levels already built).
export function levelCost(id, lv) {
  const p = PILLAR[id];
  if (!p || lv >= MAX_LEVEL) return Infinity;
  return p.levels[lv].price;
}
export const stageCost = levelCost; // older name

export const stagesBuilt = levels => PILLARS.reduce((n, p) => n + (levels[p.id] || 0), 0);
export const totalLevels = stagesBuilt;

// What she has reached in one pillar's measure.
export function measureOf(levels, id) {
  const p = PILLAR[id], lv = levels[id] || 0;
  return { name: p.measure.name, level: lv, stage: lv ? p.levels[lv - 1].stage : 'Not started', building: lv ? p.levels[lv - 1].building : 'Empty plot' };
}

// Titles: one is earned when the total is reached and every pillar it needs is high enough.
export function titleMet(levels, t) {
  return stagesBuilt(levels) >= t.at && Object.entries(t.needs).every(([id, lv]) => (levels[id] || 0) >= lv);
}
export const titlesEarned = levels => TITLES.filter(t => titleMet(levels, t));
export function titleOf(levels) { const got = titlesEarned(levels); return got.length ? got[got.length - 1] : null; }
export function nextTitle(levels) { return TITLES.find(t => !titleMet(levels, t)) || null; }
// What is still missing for a title, in order: [{ id, have, need }], and the total.
export function titleGaps(levels, t) {
  return {
    total: { have: stagesBuilt(levels), need: t.at },
    pillars: Object.entries(t.needs).map(([id, need]) => ({ id, have: levels[id] || 0, need })),
  };
}

// The far town grows a step every ten levels; her house grows with her titles.
export const backdropStage = levels => Math.min(12, Math.floor(stagesBuilt(levels) / 10));
export const mansionStage = levels => Math.min(4, Math.floor(titlesEarned(levels).length / 5));

// How far her medicines travel. The counter reads this to pick its buyers.
export function rankOf(built) {
  let ix = 0;
  RANKS.forEach((r, i) => { if (built >= r.at) ix = i; });
  const next = RANKS[ix + 1] || null;
  return { ix, name: RANKS[ix].name, next, progress: next ? (built - RANKS[ix].at) / (next.at - RANKS[ix].at) : 1 };
}

// Counter settings. The pillars no longer feed the counter, so these are plain
// defaults that open more of the formulary as she goes; the match-3 work
// replaces this with its own progression.
export function effects(levels) {
  const g = Math.min(5, Math.floor(stagesBuilt(levels) / 8));
  return {
    classes: CLASSES.filter(c => c.unlock <= g).map(c => c.id),
    meds: MEDS.filter(m => m.tier <= g && CLASSES.find(c => c.id === m.cls).unlock <= g).map(m => m.id),
    healthMult: 1, evidenceMult: 1, crates: 2, order: null, moves: 21, coinMult: 1,
    committee: true, slots: 2, doses: 7, patients: 4, idlePerDay: 0,
  };
}

// Nothing is earned while the game is closed, for now.
export function advance() { return { coins: 0 }; }
export { TOTAL_LEVELS };
