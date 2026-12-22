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
import { order, M, flat, bush, noShadows } from './kit.js';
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
  noShadows();
  const parts = fn().flat(3).filter(Boolean);
  // Everything, ground and yards included, must stay on the plot's grass pad
  // (0.6 .. 11.4 of the 12 units), so a drawing that reaches further is made smaller.
  let half = 3;
  for (const p of parts) { const b = p.b || p.e; if (b) half = Math.max(half, 6 - b[0], 6 - b[1], b[2] - 6, b[3] - 6); }
  const k = Math.round(Math.min(cap, 5.3 / half) * 100) / 100;
  const tf = k !== 1 ? ` transform="translate(100 170) scale(${k}) translate(-100 -170)"` : '';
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
// A vacant lot, drawn in the plot box: a green lot with wild flowers and a board that invites a tap.
export function lot() {
  return draw('lot', () => [flat(1, 1, 10, 10, '#AFC894'), bush(2.8, 3, 0.6), bush(9.2, 3.6, 0.5, M.leafD), bush(3.4, 9, 0.35, '#E6D38A'), bush(8.8, 8.6, 0.3, '#DF8E8E'), bush(4.6, 4.4, 0.25, '#F6EEDF'),
    { k: 12, b: [5.6, 5.6, 6.4, 6.4], s: '<ellipse cx="92" cy="171" rx="13" ry="4.5" fill="#3A2A22" opacity=".2"/><path d="M100 170v-30" stroke="#6E4F3C" stroke-width="3"/><rect x="82" y="118" width="36" height="26" rx="6" fill="#3F8F91"/><path d="M82 138v0a6 6 0 0 0 6 6h24a6 6 0 0 0 6 -6z" fill="#2F7476"/><path d="M100 124v14M93 131h14" stroke="#FFF6E8" stroke-width="3.4" stroke-linecap="round"/>' }]);
}
export { backdrop, river };
export { CITY, cityBase, cityFar, cityItems } from './city.js';
