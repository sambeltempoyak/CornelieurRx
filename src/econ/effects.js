/* Pillar levels → the levers other systems read. Pure functions of state.
   Every lever is named after the real mechanism in data/pillars.js. */
import { sat, genericPriceRatio } from './curves.js';
import { MEDICINES } from '../data/content.js';

export const lv = (S, id) => (S.levels && S.levels[id]) || 0;
export const milestone = (S, id) => Math.floor(lv(S, id) / 10);
export const look = (S, id) => Math.min(4, Math.floor(lv(S, id) / 5)); // 5 looks per building

export function levers(S) {
  const L = id => lv(S, id);
  return {
    // Lab: slots for candidates; better-targeted trials lift each phase a little (max ×1.4)
    labSlots: 1 + Math.floor(L('lab') / 5),
    labLift: 1 + 0.4 * sat(L('lab'), 8),
    // Regulator: daily chance that a contaminated batch forces a recall
    recallChance: 0.03 * (1 - 0.9 * sat(L('reg'), 5)) * (S.flags?.batchTesting ? 0.5 : 1),
    // HTA: case every N shifts, health multiplier for good judgement
    caseEvery: L('hta') ? Math.max(1, 3 - Math.floor(L('hta') / 5)) : Infinity,
    htaMult: 1 + 0.1 * L('hta'),
    // Payer: negotiated discount on brand (on-patent) prices, up to 30%
    payerDiscount: 0.3 * sat(L('payer'), 6),
    payerDeals: L('payer'),
    // Factory & cold chain: resilience cuts import-driven shortages; restock speed
    resilience: 0.85 * sat(L('factory'), 6),
    restock: Math.min(0.6, 0.15 + 0.05 * L('factory')),
    // Generics works: yearly chance a new generic maker enters each off-patent medicine
    genericEntry: Math.min(0.9, 0.25 + 0.08 * L('generics')),
    // Apotek row: her pay at the counter, and how many townspeople each patient stands for
    purseMult: (1 + 0.1 * L('apotek')) * Math.pow(2, milestone(S, 'apotek')),
    reach: Math.pow(10, milestone(S, 'apotek')),
    // Public health square: prevention lowers preventable illness and adds daily health
    prevention: 0.5 * sat(L('square'), 8) + (S.flags?.amcVaccine ? 0.15 : 0),
    preventionHealth: 0.4 * L('square') + (S.flags?.amcVaccine ? 2 : 0),
    runTrueMult: 1 + 0.1 * L('square'),
  };
}

/* What one course of a medicine costs the health fund today. */
export function coursePrice(S, medId) {
  const m = MEDICINES.find(x => x.id === medId);
  const st = S.meds[medId];
  const onPatent = S.year < m.patentEnd;
  if (onPatent || st.generics === 0) return m.brand * (1 - levers(S).payerDiscount);
  return m.brand * genericPriceRatio(st.generics);
}

export const listedMeds = S => MEDICINES.filter(m => S.meds[m.id]?.listed);
