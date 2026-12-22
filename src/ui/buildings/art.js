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
import { order } from './kit.js';
import { rnd, clinical, cmc, regulatory } from './pillars-a.js';
import { commercial, supply, lnd, medaffairs } from './pillars-b.js';
import { MANSION, backdrop, river } from './town.js';

export const PILLAR_ART = { rnd, clinical, cmc, regulatory, commercial, supply, lnd, medaffairs };
export const PLOT_BOX = { w: 200, h: 220, viewBox: '0 0 200 220', diamond: [[0, 170], [100, 120], [200, 170], [100, 220]] };

const cache = new Map();
function draw(key, fn) {
  if (!cache.has(key)) cache.set(key, `<g class="bld-art">${order(fn())}</g>`);
  return cache.get(key);
}
export function building(pillarId, level) {
  const set = PILLAR_ART[pillarId];
  if (!set) return '<g></g>';
  const lv = Math.max(1, Math.min(set.length, Math.round(level) || 1));
  return draw(pillarId + lv, set[lv - 1]);
}
export function mansion(stage = 0) {
  const s = Math.max(0, Math.min(MANSION.length - 1, Math.round(stage) || 0));
  return draw('mansion' + s, MANSION[s]);
}
export { backdrop, river };
