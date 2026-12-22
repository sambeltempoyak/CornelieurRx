// The game's buildings, all drawn in code from one small kit (kit.js).
// No imports from the rest of the game.
//
//   building(pillarId, level)  level 1..15  -> '<g>…</g>'
//   mansion(stage)             stage 0..4   -> '<g>…</g>'
//   backdrop(stage)            stage 0..12  -> '<g>…</g>' in a 390 x 300 box
//   river()                                 -> '<g>…</g>' in a 390 x 200 box
//
// building() and mansion() share one plot box, viewBox 0 0 200 220: the ground
// diamond has corners (0,170) (100,120) (200,170) (100,220). The ground itself
// is not drawn here.
import { order, M, flat, fence, bush, crate } from './kit.js';
import { rnd, clinical, cmc, regulatory } from './pillars-a.js';
import { commercial, supply, lnd, medaffairs } from './pillars-b.js';
import { MANSION, backdrop, river } from './town.js';

export const PILLAR_ART = { rnd, clinical, cmc, regulatory, commercial, supply, lnd, medaffairs };
export const PLOT_BOX = { w: 200, h: 220, viewBox: '0 0 200 220', diamond: [[0, 170], [100, 120], [200, 170], [100, 220]] };

const cache = new Map();
// Small early buildings are enlarged about the middle of the plot so that a
// stall or a hut still reads at 110 pixels; `cap` is the most they may grow.
function draw(key, fn, cap = 1) {
  if (cache.has(key)) return cache.get(key);
  const parts = fn().flat(3).filter(Boolean);
  let half = 3;
  for (const p of parts) if (p.b) half = Math.max(half, 6 - p.b[0], 6 - p.b[1], p.b[2] - 6, p.b[3] - 6);
  const k = Math.round(Math.max(1, Math.min(cap, 5.5 / half)) * 100) / 100;
  const tf = k > 1 ? ` transform="translate(100 170) scale(${k}) translate(-100 -170)"` : '';
  cache.set(key, `<g class="bld-art"${tf}>${order(parts)}</g>`);
  return cache.get(key);
}
export function building(pillarId, level) {
  const set = PILLAR_ART[pillarId];
  if (!set) return '<g></g>';
  const lv = Math.max(1, Math.min(set.length, Math.round(level) || 1));
  return draw(pillarId + lv, set[lv - 1], lv <= 6 ? 1.4 : 1.1);
}
export function mansion(stage = 0) {
  const s = Math.max(0, Math.min(MANSION.length - 1, Math.round(stage) || 0));
  return draw('mansion' + s, MANSION[s], 1.3);
}
// A vacant lot, drawn in the plot box: fenced earth and a board that invites a tap.
export function lot() {
  return draw('lot', () => [flat(1, 1, 10, 10, '#E9E2D2'), fence(1, 1, 10, 10, M.wood), bush(2.6, 2.8, 0.6), bush(9.4, 3.4, 0.5, M.leafD), crate(8, 8, 0, 0.9),
    { k: 12, b: [5.6, 5.6, 6.4, 6.4], s: '<path d="M100 170v-30" stroke="#8E6A4C" stroke-width="3"/><rect x="82" y="118" width="36" height="26" rx="6" fill="#4FA3A5"/><path d="M100 124v14M93 131h14" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>' }]);
}
export { backdrop, river };
export { CITY, cityBase, cityFar, cityItems } from './city.js';
