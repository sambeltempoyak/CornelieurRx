/* Curves taken from (or shaped by) real data. See data/sources.js. */

/* FDA 2019 (fda2019): median generic price ÷ brand price by number of
   generic makers. 3 and 5 are interpolated; 6 is the table median; 7+ is
   "more than 95% lower". */
const GENERIC_RATIO = [1, 0.614, 0.465, 0.34, 0.212, 0.13, 0.061, 0.05];
export function genericPriceRatio(makers) {
  return GENERIC_RATIO[Math.max(0, Math.min(GENERIC_RATIO.length - 1, makers | 0))];
}

/* BIO/Informa/QLS 2021 (bio2021): phase transition success, 2011–2020.
   Product = 7.9% likelihood of approval from Phase I. */
export const PHASES = ['Phase I', 'Phase II', 'Phase III', 'Regulatory review'];
export const PHASE_P = [0.520, 0.289, 0.578, 0.906];
export const likelihoodOfApproval = (lift = 1) => PHASE_P.reduce((p, x) => p * Math.min(0.95, x * lift), 1);

/* Incremental cost-effectiveness ratio. */
export const icer = (dCost, dQaly) => (dQaly > 0 ? dCost / dQaly : Infinity);

/* Building cost growth (idle-game convention). */
export const pillarCost = (base, level) => Math.ceil(base * Math.pow(1.15, level));

/* Saturating curve: 0 at level 0, approaches 1. */
export const sat = (level, k) => 1 - Math.exp(-level / k);
