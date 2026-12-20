// The campus model. Pure functions, no DOM, no clock: easy to test and tune.
//
// There is no single best path. Each building changes one thing at the
// counter, and the player decides which change she wants next.
import { PILLARS, PILLAR, RANKS, MAX_STAGE } from '../content/pillars.js';
import { CLASSES, MEDS } from '../content/formulary.js';

export const DAY_SECONDS = 60;      // one campus day of real time
export const OFFLINE_CAP_DAYS = 240;

// Five stage prices, scaled a little by building.
const STAGE_PRICE = [60, 180, 480, 1200, 3000];
export function stageCost(id, lv) {
  if (lv >= MAX_STAGE) return Infinity;
  return Math.round(STAGE_PRICE[lv] * PILLAR[id].base / 5) * 5;
}

// Worldwide-scale orders from the production plant, by plant level.
const ORDERS = [
  null,
  { need: 24, pay: 140, buyer: 'the district health office' },
  { need: 36, pay: 320, buyer: 'a provincial tender' },
  { need: 50, pay: 650, buyer: 'a national health programme' },
  { need: 66, pay: 1250, buyer: 'a regional pooled purchase' },
  { need: 84, pay: 2400, buyer: 'a worldwide public order' },
];
export const orderSpec = lv => ORDERS[Math.min(lv, MAX_STAGE)];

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
    idlePerDay: 6 * lv('apotek') * (1 + 0.3 * lv('value')),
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
    case 'plant': return `Big-batch orders from ${b.order.buyer}: ${b.order.need} tiles of one class for ${b.order.pay} coins.`;
    case 'depot': return `${b.moves} moves in each shift (now ${a.moves}).`;
    case 'value': return `Prescriptions pay ×${b.coinMult.toFixed(1)} (now ×${a.coinMult.toFixed(1)})${a.committee ? '' : ', and the committee room opens'}.`;
    case 'school': return b.slots > a.slots ? `A third patient at the counter at once.${b.doses < a.doses ? ` Prescriptions need ${b.doses} doses.` : ''}` : `Prescriptions need ${b.doses} doses (now ${a.doses}).`;
    case 'apotek': return `${b.patients} patients each shift (now ${a.patients}), and ${Math.round(b.idlePerDay)} coins a day while you are away.`;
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
