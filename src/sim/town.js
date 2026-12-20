// The town model. Pure functions, no DOM, no clock: easy to test and to tune.
//
// The idea is a treatment cascade (after Tanahashi 1978): of 100 neighbours
// who need a medicine today, a share is lost at each gate on the road. What
// is left, times how much good each treatment does, is the town's health.
// Every pillar has diminishing returns, so the best buy is usually the
// weakest gate. That is the lesson the whole game is built around.
import { PILLARS, PILLAR, RANKS } from '../content/pillars.js';
import { MEDS } from '../content/medicines.js';

export const NEED = 100;        // neighbours needing a medicine each town day
export const MAX_LEVEL = 12;
export const DAY_SECONDS = 60;  // one town day of real time
export const OFFLINE_CAP_DAYS = 240;
export const HORIZON_DAYS = 30; // an upgrade is valued over a month

const curve = lv => 1 - Math.pow(0.8, lv);

export function pillarValue(id, lv) {
  const p = PILLAR[id];
  return p.g0 + (p.g1 - p.g0) * curve(lv);
}

export function upgradeCost(id, lv) {
  return Math.round(PILLAR[id].base * Math.pow(1.5, lv));
}

// Walk the road. Returns each stage with how many of the 100 remain after it.
export function cascade(levels) {
  let remaining = NEED;
  const stages = PILLARS.map(p => {
    const value = pillarValue(p.id, levels[p.id] || 0);
    const before = remaining;
    if (p.kind === 'gate') remaining *= value;
    return { id: p.id, kind: p.kind, value, before, after: remaining, lost: before - remaining };
  });
  const treated = remaining;
  const effect = pillarValue('trial', levels.trial || 0);    // healthy years per treatment
  const saving = pillarValue('factory', levels.factory || 0); // share saved on each pack
  return {
    stages, treated, effect, saving,
    healthPerDay: treated * effect,
    coinsPerDay: 5 + treated * 0.25 * (1 + saving * 3.5),
  };
}

// What one more level of a pillar would buy.
export function preview(levels, id) {
  const lv = levels[id] || 0;
  if (lv >= MAX_LEVEL) return { maxed: true, level: lv };
  const now = cascade(levels);
  const next = cascade({ ...levels, [id]: lv + 1 });
  const cost = upgradeCost(id, lv);
  const dHealth = next.healthPerDay - now.healthPerDay;
  const dCoins = next.coinsPerDay - now.coinsPerDay;
  return {
    maxed: false, level: lv, cost, dHealth, dCoins,
    dTreated: next.treated - now.treated,
    // Coins for each extra healthy year, over the month ahead. Extra coins the
    // upgrade earns in that month are taken off the bill first.
    costPerHealthyYear: dHealth > 1e-9 ? Math.max(0, cost - dCoins * HORIZON_DAYS) / (dHealth * HORIZON_DAYS) : Infinity,
    paybackDays: dCoins > 1e-9 ? cost / dCoins : Infinity,
  };
}

// The pillar that buys a healthy year most cheaply right now.
export function bestBuy(levels) {
  let best = null, bestV = Infinity;
  for (const p of PILLARS) {
    const pv = preview(levels, p.id);
    if (pv.maxed) continue;
    if (pv.costPerHealthyYear < bestV) { bestV = pv.costPerHealthyYear; best = p.id; }
  }
  return best;
}

// The gate where most neighbours are lost.
export function bottleneck(levels) {
  const gates = cascade(levels).stages.filter(s => s.kind === 'gate');
  return gates.reduce((a, b) => (b.lost > a.lost ? b : a)).id;
}

export function rankOf(healthTotal) {
  let ix = 0;
  RANKS.forEach((r, i) => { if (healthTotal >= r.at) ix = i; });
  const next = RANKS[ix + 1] || null;
  return { ix, name: RANKS[ix].name, next, progress: next ? (healthTotal - RANKS[ix].at) / (next.at - RANKS[ix].at) : 1 };
}

// Advance the town by a number of days. Returns what was gained.
export function advance(levels, days) {
  const c = cascade(levels);
  return { health: c.healthPerDay * days, coins: c.coinsPerDay * days };
}

// What the pillars do to a shift at the counter.
export function shiftParams(levels) {
  const lv = id => levels[id] || 0;
  const c = cascade(levels);
  return {
    queue: 3 + Math.floor(lv('insure') / 2),
    moves: 16 + lv('apotek'),
    crates: Math.max(0, 6 - lv('depot')),
    flagHistory: lv('gate') >= 1,
    meds: MEDS.filter(m => lv('lab') >= m.lab).map(m => m.id),
    coinsPerPatient: Math.round(10 * (1 + c.saving * 3)),
    healthPerPatient: 4 * c.effect,
  };
}
