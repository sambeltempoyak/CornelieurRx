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
import { order, M, flat, bush, tree, pine, box, noShadows } from './kit.js';
import { rnd, clinical, cmc, regulatory } from './pillars-a.js';
import { commercial, supply, lnd, medaffairs } from './pillars-b.js';
import { MANSION, backdrop, river } from './town.js';

export const PILLAR_ART = { rnd, clinical, cmc, regulatory, commercial, supply, lnd, medaffairs };
export const PLOT_BOX = { w: 200, h: 220, viewBox: '0 0 200 220', diamond: [[0, 170], [100, 120], [200, 170], [100, 220]] };

const cache = new Map();
// Small early buildings are enlarged about the middle of the plot so that a
// stall or a hut still reads at 110 pixels; `cap` is the most they may grow.
function draw(key, fn, cap = 1, fit = 5.3, green = false) {
  if (cache.has(key)) return cache.get(key);
  noShadows();
  const parts = fn().flat(3).filter(Boolean);
  // Everything, ground and yards included, must stay on the plot's grass pad
  // (0.6 .. 11.4 of the 12 units), so a drawing that reaches further is made smaller.
  let half = 3;
  for (const p of parts) { const b = p.b || p.e; if (b) half = Math.max(half, 6 - b[0], 6 - b[1], b[2] - 6, b[3] - 6); }
  const k = Math.round(Math.min(cap, fit / half) * 100) / 100;
  const tf = k !== 1 ? ` transform="translate(100 170) scale(${k}) translate(-100 -170)"` : '';
  const art = order(parts);
  let back = '', front = '';
  if (green) {
    // Every investment stands in a garden: a hedge and trees behind, a low hedge with a gate and flowers in front.
    // A side where the drawing has water or a road at the plot's edge is left open.
    let a = 0; for (const c of key) a = (a * 31 + c.charCodeAt(0)) >>> 0; const r = () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296);
    const wet = parts.filter(p => p.e && p.k === -4), openX = wet.some(p => 6 + (p.e[2] - 6) * k > 10.4), openY = wet.some(p => 6 + (p.e[3] - 6) * k > 10.4);
    const H = '#5E8C54', greens = [M.leaf, M.leafD, '#7FA86A'], blooms = ['#DF8E8E', '#E6D38A', '#B7A3D6', '#F3ECE0'];
    noShadows();
    const bp = [box(0.45, 0.45, 0, 11.1, 0.5, 0.7, H, { noSh: true }), box(0.45, 0.95, 0, 0.5, 10.6, 0.7, H, { noSh: true }), tree(1.5, 1.5, 1.25 + r() * 0.3, greens[Math.floor(r() * 3)])];
    for (let i = 0; i < 2; i++) bp.push(tree(1.4, 3.6 + i * 3 + r() * 1.6, 0.95 + r() * 0.3, greens[Math.floor(r() * 3)]), r() < 0.4 ? pine(3.6 + i * 3 + r() * 1.6, 1.4, 1.05) : tree(3.6 + i * 3 + r() * 1.6, 1.4, 0.95 + r() * 0.3, greens[Math.floor(r() * 3)]));
    back = order(bp);
    noShadows();
    const gate = 4 + r() * 3, fp = [];
    if (!openY) fp.push(box(0.95, 11.05, 0, gate - 1.6, 0.5, 0.42, H, { noSh: true }), box(gate + 0.4, 11.05, 0, 11.15 - gate, 0.5, 0.42, H, { noSh: true }), bush(gate - 0.9, 11.2, 0.26, blooms[Math.floor(r() * 4)]), bush(gate + 0.7, 11.2, 0.26, blooms[Math.floor(r() * 4)]), tree(1.3, 10.6, 0.8, greens[Math.floor(r() * 3)]));
    if (!openX) fp.push(box(11.05, 0.95, 0, 0.5, 10.1, 0.42, H, { noSh: true }), tree(10.7, 1.3, 0.8, greens[Math.floor(r() * 3)]), bush(11.2, 3 + r() * 5, 0.26, blooms[Math.floor(r() * 4)]));
    if (!openX && !openY) fp.push(bush(11, 11, 0.34, blooms[Math.floor(r() * 4)]));
    front = fp.length ? order(fp) : '';
  }
  cache.set(key, green ? `<g class="bld-art">${back}<g${tf}>${art}</g>${front}</g>` : `<g class="bld-art"${tf}>${art}</g>`);
  return cache.get(key);
}
export function building(pillarId, level) {
  const set = PILLAR_ART[pillarId];
  if (!set) return '<g></g>';
  const lv = Math.max(1, Math.min(set.length, Math.round(level) || 1));
  return draw(pillarId + lv, set[lv - 1], lv <= 6 ? 1.3 : 1.02, 4.75, true);
}
export function mansion(stage = 0) {
  const s = Math.max(0, Math.min(MANSION.length - 1, Math.round(stage) || 0));
  return draw('mansion' + s, MANSION[s], 1.3);
}
// A vacant lot, drawn in the plot box: a small wood. `seed` (the plot's index, say) changes how the trees stand.
export function lot(seed = 0) {
  const v = ((Math.round(seed) || 0) % 16 + 16) % 16;
  return draw('lot' + v, () => {
    let a = (v + 1) * 2654435761 >>> 0; const r = () => ((a = (a * 1664525 + 1013904223) >>> 0) / 4294967296);
    const greens = [M.leaf, M.leafD, '#7FA86A', '#5E8C54'], out = [flat(1, 1, 10, 10, '#9DBB84')], n = 5 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) { const x = 2 + r() * 8, y = 2 + r() * 8, s = 1 + r() * 0.7; out.push(r() < 0.3 ? pine(x, y, s + 0.1) : tree(x, y, s, greens[Math.floor(r() * 4)])); }
    out.push(bush(2 + r() * 8, 2.4 + r() * 7.4, 0.45, M.leafD), bush(2 + r() * 8, 2.4 + r() * 7.4, 0.3, r() < 0.5 ? '#E6D38A' : '#DF8E8E'));
    return out;
  });
}
export { backdrop, river };
export { CITY, cityBase, cityFar, cityItems } from './city.js';
