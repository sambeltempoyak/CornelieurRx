// The Quarter's fixed plan: where the 120 plots and her house sit, the streets
// between them, and what moves along those streets. Pure data and SVG strings.
//
// STAND-IN. A plain plan so the page can be built and played; the drawn city
// replaces this file whole and keeps the same exports:
//   CITY            { w, h, tile, mansion: {x, y}, plots: [{x, y} x 120] }
//   cityBase(stage) one SVG string under everything (ground, river, streets)
//   cityItems(stage) [{ x, y, svg }] sorted in depth with the buildings by y
//   lot()           an empty plot, drawn in the 200 x 220 plot box
// Units: h is 640; a plot's ground diamond is tile wide and tile / 2 high and
// x, y is its centre. Plot 0 is nearest her house; the list spirals outward.
const H = 640, TILE = 120, GAP = 0.62, V0 = 6.4, VBAND = 12.6, TOP = 170;
import { backdrop } from './art.js';
const N = 120;

// Blocks of 2 x 2 plots with a street between blocks (Cerdà's grid, seen from
// the corner). c, r are grid cells; the street gap widens every second cell.
const wide = n => n + Math.floor(n / 2) * GAP;
const at = (c, r) => ({ x: (wide(c) - wide(r)) * TILE / 2, y: TOP + (wide(c) + wide(r) - V0) * TILE / 4 });

function plan() {
  const cells = [];
  for (let bc = -2; bc < 40; bc++) for (let br = -40; br < 12; br++) {
    const c = bc * 2, r = br * 2;
    const vs = [wide(c) + wide(r), wide(c + 1) + wide(r + 1)];
    if (vs[0] < V0 || vs[1] > V0 + VBAND) continue;
    const u = wide(c) - wide(r);
    for (const [dc, dr] of [[0, 0], [1, 0], [0, 1], [1, 1]]) cells.push({ c: c + dc, r: r + dr, u, ...at(c + dc, r + dr) });
  }
  // take the leftmost 121 cells, whole blocks first
  cells.sort((a, b) => a.u - b.u || a.x - b.x);
  const first = cells.find(q => q.u >= 0), start = cells.indexOf(first);
  let take = cells.slice(start, start + N + 4);
  take = take.slice(0, Math.floor(take.length / 4) * 4);
  const x0 = Math.min(...take.map(q => q.x)) - TILE * 0.9;
  take.forEach(q => { q.x = Math.round(q.x - x0); q.y = Math.round(q.y); });
  const w = Math.max(...take.map(q => q.x)) + TILE * 0.9;
  // her house: the cell nearest the middle
  const mid = { x: w / 2, y: TOP + VBAND * TILE / 8 };
  const d = (a, b) => (a.x - b.x) ** 2 + ((a.y - b.y) * 2) ** 2;
  take.sort((a, b) => d(a, mid) - d(b, mid));
  const m = take.shift();
  take.sort((a, b) => d(a, m) - d(b, m));
  return { w: Math.round(w), h: H, tile: TILE, mansion: { x: m.x, y: m.y }, plots: take.slice(0, N).map(q => ({ x: q.x, y: q.y })), x0, cells: [m, ...take] };
}
const P = plan();
export const CITY = { w: P.w, h: P.h, tile: P.tile, mansion: P.mansion, plots: P.plots };

export function cityBase(stage = 0) {
  const k = TILE / 200, pad = q => `<polygon points="${q.x - TILE / 2 + 4},${q.y} ${q.x},${q.y - TILE / 4 + 2} ${q.x + TILE / 2 - 4},${q.y} ${q.x},${q.y + TILE / 4 - 2}" fill="#DDEBCF" stroke="#C9DDB8" stroke-width="1.500"/>`;
  const bankY = H - 92;
  let s = `<defs><linearGradient id="cSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CFE3EE"/><stop offset="1" stop-color="#F4EFEA"/></linearGradient>
    <linearGradient id="cRiver" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B9D6E6"/><stop offset="1" stop-color="#93B5C8"/></linearGradient></defs>
    <rect width="${P.w}" height="${TOP - 60}" fill="url(#cSky)"/>
    <rect y="${TOP - 62}" width="${P.w}" height="${bankY - TOP + 70}" fill="#F3EEE6"/>`;
  let far = ''; try { far = backdrop(stage) || ''; } catch (e) { /* plain sky */ }
  for (let x = 0; far && x < P.w; x += 390) s += `<g transform="translate(${x} ${TOP - 262})">${far}</g>`;
  s += P.cells.map(pad).join('');
  s += `<rect y="${bankY}" width="${P.w}" height="12" fill="#E3D8C8"/><rect y="${bankY + 10}" width="${P.w}" height="${H - bankY}" fill="url(#cRiver)"/>`;
  for (let i = 0; i < P.w / 150; i++) s += `<path class="glint" style="animation-delay:${-(i % 5) * 1.3}s" d="M${i * 150 + 40} ${bankY + 40 + (i % 3) * 22}q10 -4 20 0" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".55"/>`;
  return s + `<!-- ${k} -->`;
}

export function cityItems() {
  // a tree at each block's street corner, and one bus on the embankment
  const out = [];
  P.cells.forEach((q, i) => { if (i % 4 === 0) out.push({ x: q.x + TILE / 2 + 14, y: q.y, svg: `<g transform="translate(${q.x + TILE / 2 + 14} ${q.y})"><rect x="-1.500" y="-12" width="3" height="12" fill="#8A6F58"/><circle cy="-18" r="10" fill="#9CC3A0"/><circle cx="-3" cy="-21" r="5" fill="#B4D4B2"/></g>` }); });
  out.push({ x: 0, y: H - 96, svg: `<g class="moving"><g><animateTransform attributeName="transform" type="translate" from="-80 ${H - 94}" to="${P.w + 80} ${H - 94}" dur="70s" repeatCount="indefinite"/><rect x="-26" y="-22" width="52" height="20" rx="4" fill="#C8605C"/><rect x="-22" y="-19" width="44" height="7" rx="2" fill="#F6EDE6"/><circle cx="-15" cy="-1" r="4" fill="#4B4A4D"/><circle cx="15" cy="-1" r="4" fill="#4B4A4D"/></g></g>` });
  return out;
}

export const lot = () => `<polygon points="34,170 100,137 166,170 100,203" fill="#E9F2DE" stroke="#B9C9A6" stroke-width="2.500" stroke-dasharray="7 6"/>`;
