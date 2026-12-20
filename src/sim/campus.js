// The campus model. Pure functions, no DOM, no clock: easy to test and tune.
//
// There is no single best path. Each building changes one thing at the
// counter, and the player decides which change she wants next.
import { PILLARS, PILLAR, RANKS, MAX_STAGE } from '../content/pillars.js';
import { CLASSES, MEDS } from '../content/formulary.js';
import { gbp } from './economy.js';

export const DAY_SECONDS = 60;      // one campus day of real time
export const OFFLINE_CAP_DAYS = 240;

// Five stage prices in pounds, about what each real step would cost: a hut by
// the herb beds is a few thousand, a university research centre a few
// hundred million. Scaled by building: a factory costs more than a shop.
const STAGE_PRICE = [3000, 90000, 1.5e6, 20e6, 180e6];
const FACTOR = { garden: 1.0, clinic: 1.3, qc: 0.8, plant: 1.5, depot: 0.9, value: 0.7, school: 1.1, apotek: 0.6 };
const sig2 = n => { const p = 10 ** (Math.floor(Math.log10(n)) - 1); return Math.round(n / p) * p; };
export function stageCost(id, lv) {
  if (lv >= MAX_STAGE) return Infinity;
  return sig2(STAGE_PRICE[lv] * (FACTOR[id] || 1));
}

// The plant's standing contract, by plant level: pallets of one class, paid in pounds.
const ORDERS = [
  null,
  { need: 24, pay: 30000, buyer: 'the district health office' },
  { need: 36, pay: 300000, buyer: 'a provincial tender' },
  { need: 50, pay: 3.5e6, buyer: 'a national health programme' },
  { need: 66, pay: 35e6, buyer: 'a regional pooled purchase' },
  { need: 84, pay: 150e6, buyer: 'a worldwide public order' },
];
export const orderSpec = lv => ORDERS[Math.min(lv, MAX_STAGE)];

// What the teaching pharmacy earns in a campus day, by its stage.
const IDLE = [0, 30, 250, 2500, 20000, 150000];

// Everything the campus does to the counter.
export function effects(levels) {
  const lv = id => levels[id] || 0;
  const g = lv('garden');
  return {
    classes: CLASSES.filter(c => c.unlock <= g).map(c => c.id),
    meds: MEDS.filter(m => m.tier <= g && CLASSES.find(c => c.id === m.cls).unlock <= g).map(m => m.id),
    healthMult: 1 + 0.5 * lv('clinic'),
    evidenceMult: 1 + 0.08 * lv('clinic'),
    crates: Math.max(0, 5 - lv('qc')),
    order: orderSpec(lv('plant')),
    moves: 15 + 3 * lv('depot'),
    coinMult: 1 + 0.3 * lv('value'),
    committee: lv('value') >= 1,
    slots: lv('school') >= 2 ? 3 : 2,
    doses: [8, 7, 7, 6, 5, 4][lv('school')],
    patients: 3 + lv('apotek'),
    idlePerDay: IDLE[lv('apotek')] * (1 + 0.3 * lv('value')),
  };
}

// The counter change one stage brings, in words, worked out from effects().
export function counterChange(levels, id) {
  const lv = levels[id] || 0;
  if (lv >= MAX_STAGE) return 'Complete.';
  const a = effects(levels), b = effects({ ...levels, [id]: lv + 1 });
  switch (id) {
    case 'garden': {
      const cls = b.classes.filter(c => !a.classes.includes(c));
      const meds = b.meds.length - a.meds.length;
      const clsName = cls.map(c => CLASSES.find(x => x.id === c).name).join(', ');
      return `${meds} new medicines on the formulary${cls.length ? `, and a new class: ${clsName}` : ''}.`;
    }
    case 'clinic': return `Healthy years per patient ×${b.healthMult.toFixed(1)} (now ×${a.healthMult.toFixed(1)}), and proven medicines earn ${Math.round((b.evidenceMult - 1) * 100)}% more.`;
    case 'qc': return `${b.crates} quarantined ${b.crates === 1 ? 'batch' : 'batches'} on the shelf (now ${a.crates}).`;
    case 'plant': return `Big-batch orders from ${b.order.buyer}: ${b.order.need} pallets of one class for ${gbp(b.order.pay)}.`;
    case 'depot': return `${b.moves} moves in each shift (now ${a.moves}).`;
    case 'value': return `Prescriptions pay ×${b.coinMult.toFixed(1)} (now ×${a.coinMult.toFixed(1)})${a.committee ? '' : ', and the committee room opens'}.`;
    case 'school': return b.slots > a.slots ? `A third patient at the counter at once.${b.doses < a.doses ? ` Prescriptions need ${b.doses} doses.` : ''}` : `Prescriptions need ${b.doses} doses (now ${a.doses}).`;
    case 'apotek': return `${b.patients} patients each shift (now ${a.patients}), and ${gbp(b.idlePerDay)} a day while you are away.`;
    default: return '';
  }
}

export const stagesBuilt = levels => PILLARS.reduce((n, p) => n + (levels[p.id] || 0), 0);

export function rankOf(built) {
  let ix = 0;
  RANKS.forEach((r, i) => { if (built >= r.at) ix = i; });
  const next = RANKS[ix + 1] || null;
  return { ix, name: RANKS[ix].name, next, progress: next ? (built - RANKS[ix].at) / (next.at - RANKS[ix].at) : 1 };
}

// The pharmacy earns while the app is open or closed.
export function advance(levels, days) {
  return { coins: effects(levels).idlePerDay * days };
}
