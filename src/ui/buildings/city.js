// The Quarter: one wide city, read left to right, that holds all 120 plots.
//
// Its bones are Barcelona's: equal blocks of 2 x 2 plots with cut corners, so
// any building fits any plot. Its mood is London's: an embankment with a tram
// and a bus, plane trees, the river along the bottom. Streets, parks, homes
// and squares are fixed; they start sparse and fill in with `stage` (0..12,
// her total levels / 10).
//
//   CITY                 { w, h: 640, tile: 120, mansion: {x, y, scale}, plots: [{x, y, id} x 120], focusX }
//                        x, y = the centre of a plot's ground diamond; plots run outward from her house
//   cityBase(stage, o)   everything drawn under the buildings (o.far === false leaves the sky out)
//   cityFar(stage)       sky, hills and far skyline alone, for parallax
//   cityItems(stage)     [{ y, svg }] to sort in depth with the buildings
//
// Moving things are g.moving with CSS animations; the keyframes live in a
// style element inside cityBase and stop under prefers-reduced-motion.
import { M, G, order, bl, box, cyl, cone, dome, flat, beds, tree, pine, bush, fence, van, cols, onT, rect, shade } from './kit.js';
import { rng, tree2, house2, block2 } from './town.js';

const S = 0.6;                       // city units per drawing pixel (a plot box is 200 px, a tile 120 units)
const XO = 520, YO = 375;            // top corner of block row 0, column 0 (drawing pixels)
const COLS = 14, HI = 1067, EMB = 852, RIV = 912, HZ = 246;
const WI = XO + 27 * 250 + 200 + 520;
const f1 = n => Math.round(n * 10) / 10;

/* ------------------------------ layout ------------------------------ */
const FIXED = { '0,2': 'res', '0,5': 'park', '0,9': 'res', '0,12': 'park', '1,0': 'park', '1,3': 'square', '1,6': 'mansion', '1,10': 'res', '1,13': 'res', '2,1': 'res', '2,6': 'square', '2,11': 'park' };
const BLOCKS = [];
for (const r of [-1, 0, 1, 2]) for (let k = 0; k < COLS; k++) {
  const c = 2 * k + (r & 1 ? 1 : 0);
  const type = r === -1 ? (k % 5 === 3 ? 'park' : 'back') : FIXED[r + ',' + k] || 'plots';
  BLOCKS.push({ r, k, type, x: XO + c * 250, y: YO + r * 125 });
}
const tilesOf = b => [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j], n) => ({ n, x: b.x + (i - j) * 100, y: b.y + (i + j) * 50 })); // top corner of each diamond
const MB = BLOCKS.find(b => b.type === 'mansion');
const PLOTS = [];
for (const b of BLOCKS) if (b.type === 'plots') for (const t of tilesOf(b)) PLOTS.push({ x: t.x, y: t.y + 50 });
PLOTS.sort((a, b) => Math.hypot(a.x - MB.x, (a.y - MB.y - 100) * 1.6) - Math.hypot(b.x - MB.x, (b.y - MB.y - 100) * 1.6));

export const CITY = {
  w: Math.round(WI * S), h: Math.round(HI * S), tile: 200 * S,
  mansion: { x: f1(MB.x * S), y: f1((MB.y + 100) * S), scale: 1.7 },
  plots: PLOTS.map((p, i) => ({ id: 'p' + String(i + 1).padStart(3, '0'), x: f1(p.x * S), y: f1(p.y * S) })),
  focusX: f1(MB.x * S),
};

/* --------------------------- fixed tile art --------------------------- */
const WALLS = [M.cream, M.white, M.pink, M.stone, M.brick, '#E8D9B8', '#D9E4DC'], ROOFS = [M.tile, M.slate, M.brickD, M.navy];
const lamp = (x, y) => G(cyl(x, y, 0, 0.1, 2.4, M.dark), cyl(x, y, 2.4, 0.28, 0.45, M.gold));
const bench = (x, y) => G(box(x, y, 0.3, 1.4, 0.5, 0.12, M.wood), box(x, y, 0.42, 1.4, 0.12, 0.5, M.wood));
const fountain = (x, y, r = 1.6) => G(cyl(x, y, 0, r, 0.4, M.stone, { top: M.water }), cyl(x, y, 0.4, 0.22, 1.1, M.stone), cyl(x, y, 1.5, r * 0.45, 0.15, M.stone, { top: M.water }));
const stall = (x, y, col) => G(box(x, y, 0, 2.4, 1.4, 1, M.wood), [0, 1, 2, 3].map(i => box(x + i * 0.6, y - 0.2, 2.2 - (i % 2) * 0.02, 0.6, 1.9, 0.14, i % 2 ? '#FBF7F0' : col).s).join(''), box(x, y, 1, 0.14, 0.14, 1.2, M.woodD), box(x + 2.26, y + 1.26, 1, 0.14, 0.14, 1.2, M.woodD), cyl(x + 0.6, y + 0.7, 1, 0.25, 0.3, M.amber), cyl(x + 1.4, y + 0.7, 1, 0.25, 0.3, M.rose));
const parasol = (x, y, col) => G(cyl(x, y, 0, 0.08, 1.9, M.woodD), cone(x, y, 1.6, 1, 0.7, col), cyl(x - 0.5, y + 0.6, 0, 0.3, 0.6, '#FBF7F0'), cyl(x + 0.6, y + 0.5, 0, 0.3, 0.6, '#FBF7F0'));
const g0 = col => flat(0, 0, 12, 12, col);

function park(v, full) {
  const base = [g0(M.grass), tree(2, 2.4, 1.3), tree(9.6, 2, 1.1, M.leafD), tree(2.4, 9.6, 1.1, M.leafD), tree(10, 9.4, 1.3)];
  if (!full) return [...base, pine(6, 5, 1.2), bush(5, 9, 0.7), bush(8, 6, 0.6, M.leafD)];
  if (v === 0) return [...base, cyl(6, 6, 0, 2.6, 0.08, M.water, { top: M.water }), bush(3.4, 6, 0.6), bench(8, 9.6), lamp(4, 10)];
  if (v === 1) return [...base, flat(4.6, 0, 2.8, 12, M.path), G(cyl(6, 6, 0, 2, 0.5, M.stone), ...[0, 1, 2, 3, 4, 5].map(i => cyl(6 + 1.7 * Math.cos(i * 1.047), 6 + 1.7 * Math.sin(i * 1.047), 0.5, 0.12, 2, '#FBF7F0')), cone(6, 6, 2.5, 2.3, 1.3, M.copper)), lamp(4, 9.6), lamp(8, 2.4)];
  if (v === 2) return [...base, flat(0, 5, 12, 2, M.path), beds(4, 1.4, 4, 2.6, 2, M.rose), beds(4, 8, 4, 2.6, 2, M.blush), bench(5.2, 4.3), lamp(8.6, 7.4)];
  return [...base, flat(0, 5, 12, 2, M.path), flat(5, 0, 2, 12, M.path), fountain(6, 6, 1.5), bush(4, 3.6, 0.6, M.rose), bush(8.4, 8.6, 0.6, M.rose)];
}
function res(d, v) {
  const w = WALLS[v % WALLS.length], rc = ROOFS[v % ROOFS.length], w2 = WALLS[(v + 3) % WALLS.length];
  if (d <= 0) return [g0(M.grass), tree(3 + (v % 3) * 2, 4, 1.2), bush(8, 8, 0.7), v % 2 ? pine(9, 3, 1.1) : tree(4, 9, 1, M.leafD), fence(1, 1, 10, 10, M.wood)];
  if (d === 1) return [g0(M.grass), bl(1.4, 1.6, 4.2, 3.4, 2.4, w, { fl: 1, per: 2, roof: 'x', r: 1.7, rc, door: 0.5 }), bl(6.6, 6.4, 4.2, 3.4, 2.4, w2, { fl: 1, per: 2, roof: 'x', r: 1.7, rc: ROOFS[(v + 1) % 4], door: 0.5 }), tree(8.6, 2.6, 1.1), tree(3, 8.4, 1), beds(1.4, 6, 3, 1.4, 1, M.leaf), flat(5.6, 0, 0.9, 12, M.path)];
  if (d === 2) return [g0('#E9E4D8'), bl(1, 1.2, 10, 3.6, 4.4, w, { fl: 2, per: 6, ws: 'tall', roof: 'x', r: 1.5, rc, base: shade(w, 0.9) }), bl(1, 7, 10, 3.4, 4.2, w2, { fl: 2, per: 6, ws: 'tall', roof: 'x', r: 1.5, rc: ROOFS[(v + 1) % 4], door: 0.25 }), tree(3, 5.6, 0.8), tree(8.6, 5.8, 0.8, M.leafD)];
  if (d === 3) return [g0('#E9E4D8'), G(bl(1, 1, 10, 6.4, 7.6, w, { fl: 4, per: 6, ws: 'tall', base: shade(w, 0.86) }), box(0.8, 0.8, 7.6, 10.4, 6.8, 0.35, shade(w, 0.94)), box(2, 2, 7.95, 2, 1.6, 0.8, M.grey)), tree(2.4, 9.6, 1), tree(6, 10, 0.9, M.leafD), tree(9.6, 9.6, 1), lamp(4.2, 8.6)];
  return [g0('#E4E6E4'), G(bl(1.6, 1.6, 8.8, 7, 12 + (v % 3) * 2.5, v % 2 ? M.glass : M.glassD, { glassy: true, band: M.steel }), box(3, 3, 12.01 + (v % 3) * 2.5, 3, 2.4, 0.8, M.steel)), tree(2.4, 10.2, 0.9), tree(9.6, 10.2, 0.9)];
}
function square(v, full) {
  const pave = g0('#EFE6D6');
  if (!full) return [pave, tree(3, 3, 1.1), tree(9, 9, 1.1), lamp(6, 6)];
  if (v === 0) return [pave, fountain(6, 6, 2.2), lamp(2, 2), lamp(10, 10), lamp(2, 10), lamp(10, 2), bench(5.2, 10)];
  if (v === 1) return [pave, stall(1.6, 2, M.rose), stall(6.6, 3.4, M.teal), stall(2.6, 7.6, M.amber), stall(7.6, 8.6, M.sage), lamp(6, 6.6)];
  if (v === 2) return [pave, G(box(5, 5, 0, 2, 2, 1.6, M.stone), cyl(6, 6, 1.6, 0.5, 1.8, M.copper), dome(6, 6, 3.4, 0.5, M.copper, 1)), tree(2.4, 2.4, 1.1), tree(9.6, 2.4, 1.1), tree(2.4, 9.6, 1.1), tree(9.6, 9.6, 1.1), bench(5.2, 9.4), bench(5.2, 2.2)];
  return [pave, bl(1.4, 1.4, 5, 3.6, 2.8, M.pink, { fl: 1, ws: 'big', per: 3, wc: M.glass, roof: 'hip', r: 1.2, rc: M.slate, door: 0.85 }), parasol(3, 7.6, M.rose), parasol(6.4, 8.6, M.mint), parasol(9.2, 6, M.amber), parasol(9.4, 9.8, M.blush), tree(10, 2.4, 1.1)];
}
const garden = v => [g0(M.grass), tree(3, 3, 1.2), tree(8.6, 3.6, 1, M.leafD), tree(3.6, 8.6, 1), bush(7, 7, 0.7, v % 2 ? M.rose : M.leaf), bench(5.4, 5.6)];
void cols; void van; void onT; void rect;

const tcache = new Map();
function tileSvg(key, fn, x, y) {
  if (!tcache.has(key)) tcache.set(key, order(fn()));
  return `<g transform="translate(${f1((x - 100) * S)} ${f1((y - 120) * S)}) scale(${S})">${tcache.get(key)}</g>`;
}
const hash = (a, b, c) => { let h = (a * 73856093) ^ (b * 19349663) ^ (c * 83492791); h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0); };

/* ------------------------------ far town ------------------------------ */
let SKY = null;
function skyline() {
  if (SKY) return SKY;
  const r = rng(7741), it = [], n = Math.ceil(WI / 1.6);
  for (let i = 0; i < 520; i++) it.push({ t: 'tree', x: r() * n, y: -2 + r() * 8, s: 0.8 + r() * 0.5, pine: r() < 0.4, far: r() < 0.5, until: i < 130 ? 99 : 1 + Math.floor(r() * 10), z: 5 });
  for (let i = 0; i < 110; i++) it.push({ t: 'house', x: r() * n, y: 4, w: 13 + r() * 6, h: 9 + r() * 5, wall: WALLS[i % 5], roof: ROOFS[i % 4], from: 1 + Math.floor(r() * 7), z: 4 });
  for (let i = 0; i < 90; i++) it.push({ t: 'block', x: r() * n, y: 2, w: 16 + r() * 10, h: 20 + r() * 22, col: ['#E3DACB', '#D8D4CC', '#E6EDEE', '#D29A84', '#CFE5DA', '#F1E6D4'][i % 6], from: 4 + Math.floor(r() * 6), z: 3 });
  for (let i = 0; i < 70; i++) it.push({ t: 'tower', x: r() * n, y: 0, w: 14 + r() * 9, h: 45 + r() * 70, col: ['#BFDDE2', '#A9CFE0', '#C9D5DA', '#B7CDE0', '#D5E4F2'][i % 5], from: 7 + Math.floor(r() * 6), z: 2 });
  SKY = it.sort((a, b) => a.z - b.z);
  return SKY;
}
export function cityFar(stage = 0) {
  const st = Math.max(0, Math.min(12, Math.round(stage) || 0));
  let s = `<g class="city-far" transform="scale(${S})"><defs><linearGradient id="cqsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${st < 6 ? '#DCEEEB' : '#D7E6F1'}"/><stop offset="1" stop-color="${st < 6 ? '#F8F4F1' : '#FBECE6'}"/></linearGradient></defs><rect width="${WI}" height="${HZ + 6}" fill="url(#cqsky)"/>`;
  let hills = `M0 ${HZ}`, hills2 = `M0 ${HZ}`;
  for (let x = 0; x < WI; x += 520) { hills += `V${HZ - 40}q130 -70 260 -10t260 10`; hills2 += `V${HZ - 22}q160 -36 300 -4t220 4`; }
  s += `<path d="${hills}V${HZ}z" fill="#CFE0D3" opacity="${f1(Math.max(0.4, 1 - st * 0.05))}"/><path d="${hills2}V${HZ}z" fill="#C3D9BF" opacity="${f1(Math.max(0.4, 1 - st * 0.05))}"/>`;
  for (let x = 300; x < WI; x += 1150) s += `<g fill="#fff" opacity=".85"><ellipse cx="${x}" cy="70" rx="56" ry="15"/><ellipse cx="${x + 36}" cy="58" rx="32" ry="15"/><ellipse cx="${x + 560}" cy="120" rx="44" ry="12"/></g>`;
  s += `<g transform="translate(0 ${HZ}) scale(1.6)">`;
  for (const o of skyline()) {
    if ((o.from || 0) > st || (o.until !== undefined && st >= o.until)) continue;
    if (o.t === 'tree') s += tree2(o.x, o.y, o.s, o.far, o.pine);
    else if (o.t === 'house') s += house2(o.x, o.y, o.w, o.h, o.wall, o.roof);
    else if (o.t === 'block') s += block2(o.x, o.y, o.w, o.h, o.col, false);
    else s += block2(o.x, o.y, o.w, Math.min(o.h, 30 + (st - o.from + 1) * 22), o.col, true);
  }
  return s + `</g></g>`;
}

/* ------------------------------- base ------------------------------- */
const STYLE = `<style>@keyframes cq-go{from{transform:translate(var(--x0),var(--y0))}to{transform:translate(var(--x1),var(--y1))}}.moving{animation:cq-go var(--d,30s) linear var(--w,0s) infinite;will-change:transform}.moving.back{animation-direction:alternate;animation-timing-function:ease-in-out}@media (prefers-reduced-motion:reduce){.moving{animation:none;transform:translate(var(--x0),var(--y0))}}</style>`;
function octagon(b, f, t) {
  const cx = b.x, cy = b.y + 100, c = [[0, -100], [200, 0], [0, 100], [-200, 0]].map(([x, y]) => [cx + x * f, cy + y * f]);
  let d = '';
  for (let i = 0; i < 4; i++) { const p = c[i], a = c[(i + 3) % 4], n = c[(i + 1) % 4]; d += `${i ? 'L' : 'M'}${f1(p[0] + (a[0] - p[0]) * t)} ${f1(p[1] + (a[1] - p[1]) * t)}L${f1(p[0] + (n[0] - p[0]) * t)} ${f1(p[1] + (n[1] - p[1]) * t)}`; }
  return d + 'z';
}
const BCOL = { plots: '#F4EFE6', back: '#EDE7DB', res: '#EDE7DB', park: '#CFE0C3', square: '#EFE6D6', mansion: '#D3E5C8' };
export function cityBase(stage = 0, o = {}) {
  const st = Math.max(0, Math.min(12, Math.round(stage) || 0));
  let s = `<g class="city-base">${STYLE}` + (o.far === false ? '' : cityFar(st)) + `<g transform="scale(${S})">`;
  s += `<rect y="${HZ}" width="${WI}" height="${HI - HZ}" fill="#E6E0D4"/>`;
  // the green ends of the town
  for (const [x0, x1] of [[0, XO - 330], [WI - 300, WI]]) {
    s += `<rect x="${x0}" y="${HZ}" width="${x1 - x0}" height="${EMB - HZ}" fill="#CFE0C3"/>`;
    const r = rng(x0 + 5);
    const ts = Array.from({ length: 16 }, () => [x0 + 20 + r() * (x1 - x0 - 40), HZ + 40 + r() * (EMB - HZ - 70), 1.6 + r() * 0.8, r() < 0.35]).sort((a, b) => a[1] - b[1]);
    for (const [x, y, k, p] of ts) s += tree2(x, y, k, false, p);
  }
  // streets: kerbs, pavements with cut corners, lane marks
  for (const b of BLOCKS) s += `<path d="${octagon(b, 1.13, 0.13)}" fill="#D9D2C5"/>`;
  s += `<clipPath id="cqclip"><rect x="${XO - 330}" y="${HZ}" width="${WI - 300 - XO + 330}" height="${EMB - HZ}"/></clipPath><g clip-path="url(#cqclip)" stroke="#fff" stroke-width="2" stroke-dasharray="10 12" opacity=".8">`;
  const la = new Set(), lb = new Set();
  for (const b of BLOCKS) { la.add(b.x - 25 + 2 * (b.y - 12.5)); lb.add(b.x + 25 - 2 * (b.y - 12.5)); la.add(b.x + 200 + 25 + 2 * (b.y + 100 + 12.5)); lb.add(b.x - 200 - 25 - 2 * (b.y + 100 + 12.5)); }
  for (const v of la) s += `<path d="M${v - 2 * HZ} ${HZ}L${v - 2 * EMB} ${EMB}"/>`;
  for (const v of lb) s += `<path d="M${v + 2 * HZ} ${HZ}L${v + 2 * EMB} ${EMB}"/>`;
  s += `</g>`;
  for (const b of BLOCKS) {
    s += `<path d="${octagon(b, 1.09, 0.13)}" fill="${BCOL[b.type]}"/>`;
    if (b.type === 'plots') for (const t of tilesOf(b)) s += `<path d="M${t.x} ${t.y + 6}l88 44l-88 44l-88 -44z" fill="#E4ECD9"/>`;
    if (b.type === 'mansion') s += `<path d="${octagon(b, 1.0, 0.1)}" fill="none" stroke="#8FB58A" stroke-width="7" stroke-linejoin="round"/><path d="M${b.x} ${b.y + 150}v70" stroke="${M.path}" stroke-width="26"/>`;
  }
  // riverside gardens in the gaps of the last row
  for (let k = 0; k < COLS; k++) { const x = XO + (2 * k + 1) * 250, y = YO + 375; s += `<path d="M${x} ${y - 14}l228 114h-456z" fill="#D9D2C5"/><path d="M${x} ${y - 4}l208 104h-416z" fill="#CFE0C3"/>`; }
  // the embankment: promenade, road with rails, river wall
  s += `<rect y="${EMB - 8}" width="${WI}" height="30" fill="#EFE8DA"/><rect y="${EMB + 22}" width="${WI}" height="34" fill="#C9C6C4"/><path d="M0 ${EMB + 39}H${WI}" stroke="#fff" stroke-width="1.6" stroke-dasharray="14 14" opacity=".8"/>`;
  if (st >= 3) s += `<path d="M0 ${EMB + 44}H${WI}M0 ${EMB + 51}H${WI}" stroke="#8E9498" stroke-width="1.4"/>`;
  s += `<rect y="${EMB + 56}" width="${WI}" height="8" fill="#B9AE9C"/>`;
  for (let x = 90; x < WI; x += 230) s += tree2(x, EMB + 10, 2.1, false, false) + (st >= 2 ? `<path d="M${x + 115} ${EMB + 12}v-34" stroke="#34474A" stroke-width="2.4"/><circle cx="${x + 115}" cy="${EMB - 25}" r="5" fill="#DDB85C"/>` : '');
  // the river
  s += `<rect y="${RIV + 4}" width="${WI}" height="${HI - RIV}" fill="#A9CFE0"/><rect y="${RIV + 4}" width="${WI}" height="12" fill="#93BFD3" opacity=".7"/>`;
  const r = rng(99);
  let wv = '';
  for (let i = 0; i < 150; i++) { const x = r() * WI, y = RIV + 26 + r() * (HI - RIV - 40), l = 18 + r() * 26; wv += `M${f1(x)} ${f1(y)}h${f1(l)}`; }
  s += `<path d="${wv}" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`;
  const nb = 2 + Math.floor(st / 3);
  for (let i = 0; i < nb; i++) {
    const y = RIV + 46 + (i % 3) * 34, d = 160 + i * 23, back = i % 2;
    const boat = i % 3 === 2
      ? `<path d="M-60 0h120l-12 16h-96z" fill="#4D6278"/><rect x="-40" y="-14" width="22" height="14" fill="#D98A8A"/><rect x="-16" y="-14" width="22" height="14" fill="#93B5C8"/><rect x="8" y="-14" width="22" height="14" fill="#D6A84E"/>`
      : `<path d="M-26 0h52l-8 12h-36z" fill="#B98A62"/><path d="M0 0v-40" stroke="#8E6A4C" stroke-width="2"/><path d="M2 -38l22 34h-22z" fill="#FBF7F0"/>`;
    s += `<g class="moving" style="--x0:${back ? WI + 100 : -100}px;--y0:${y}px;--x1:${back ? -100 : WI + 100}px;--y1:${y}px;--d:${d}s;--w:-${f1(d * ((i * 0.37) % 1))}s">${boat}</g>`;
  }
  return s + `</g></g>`;
}

/* ------------------------------- items ------------------------------- */
const CARC = ['#FBF7F0', M.blush, M.mint, M.amber, M.sky, M.rose, M.sage];
let carArt = null;
const walker = (c, h) => `<path d="M-3.5 0l1.2 -13h4.6l1.2 13z" fill="${c}"/><circle cy="-17" r="4" fill="#E9C3A4"/><path d="M-4 -18a4 4 0 0 1 8 0z" fill="${h}"/>`;
export function cityItems(stage = 0) {
  const st = Math.max(0, Math.min(12, Math.round(stage) || 0)), out = [];
  for (const b of BLOCKS) {
    if (b.type === 'plots' || b.type === 'mansion') continue;
    for (const t of tilesOf(b)) {
      const h = hash(b.r + 5, b.k, t.n), v = h % 7;
      let key, fn;
      if (b.type === 'park') { const full = st >= 1 + (h % 3); key = 'pk' + (h % 4) + full; fn = () => park(h % 4, full); }
      else if (b.type === 'square') { const full = st >= 2; key = 'sq' + t.n + full; fn = () => square(t.n, full); }
      else {
        const off = b.type === 'back' ? h % 6 : h % 8;
        let d = st < off ? 0 : Math.min(3, 1 + Math.floor((st - off) / 3));
        if (b.type === 'back' && st >= 9 && h % 5 === 0) d = 4;
        key = 'rs' + d + v; fn = () => res(d, v);
      }
      out.push({ x: f1(t.x * S), y: f1((t.y + 50) * S), svg: tileSvg(key, fn, t.x, t.y) });
    }
  }
  for (let k = 0; k < COLS; k++) { const x = XO + (2 * k + 1) * 250, y = YO + 375; out.push({ x: f1(x * S), y: f1((y + 50) * S), svg: tileSvg('gd' + (k % 2), () => garden(k), x, y) }); }
  // cars run down the streets, under every building
  if (!carArt) carArt = CARC.map(c => `<g transform="translate(-100 -170)">${order([van(5, 5.4, c)])}</g>`);
  const lines = [...new Set(BLOCKS.map(b => b.x - 25 + 2 * (b.y - 12.5)))].sort((a, b) => a - b);
  const nc = Math.min(lines.length, 2 + Math.round(st * 1.3));
  for (let i = 0; i < nc; i++) {
    const v = lines[Math.floor((i + 0.5) * lines.length / nc)], d = 34 + (i % 5) * 4;
    out.push({ y: -1, svg: `<g transform="scale(${S})"><g class="moving" style="--x0:${v - 2 * (HZ + 20)}px;--y0:${HZ + 20}px;--x1:${v - 2 * (EMB - 6)}px;--y1:${EMB - 6}px;--d:${d}s;--w:-${f1(d * ((i * 0.61) % 1))}s">${carArt[i % carArt.length]}</g></g>` });
  }
  // the embankment: bus, tram, people
  let e = '';
  const bus = `<rect x="-46" y="-50" width="92" height="46" rx="6" fill="#D98A8A"/><rect x="-40" y="-44" width="80" height="12" rx="2" fill="#FBF7F0" opacity=".9"/><rect x="-40" y="-26" width="64" height="12" rx="2" fill="#FBF7F0" opacity=".9"/><rect x="28" y="-26" width="12" height="20" fill="#B9666A"/><circle cx="-26" cy="-3" r="6" fill="#34474A"/><circle cx="26" cy="-3" r="6" fill="#34474A"/>`;
  const tram = `<path d="M-10 -46l10 -12l10 12" stroke="#34474A" stroke-width="1.6" fill="none"/><rect x="-84" y="-44" width="168" height="38" rx="9" fill="#F1E6D4"/><rect x="-84" y="-20" width="168" height="14" rx="6" fill="#4FA3A5"/><path d="M-74 -38h30v14h-30zM-38 -38h30v14h-30zM8 -38h30v14h-30zM44 -38h30v14h-30z" fill="#BFDDE2"/><rect x="-4" y="-40" width="8" height="32" fill="#D9CDB6"/><circle cx="-50" cy="-4" r="5" fill="#34474A"/><circle cx="50" cy="-4" r="5" fill="#34474A"/>`;
  const run = (art, y, d, w, back) => `<g class="moving" style="--x0:${back ? WI + 200 : -200}px;--y0:${y}px;--x1:${back ? -200 : WI + 200}px;--y1:${y}px;--d:${d}s;--w:-${w}s"><g transform="scale(1.35)">${art}</g></g>`;
  const nbus = st >= 6 ? 3 : st >= 2 ? 2 : 1, ntram = st >= 9 ? 3 : st >= 3 ? 2 : 0;
  const r = rng(4242), np = 8 + st * 3, cs = ['#4D6278', '#D98A8A', '#8FA876', '#D6A84E', '#9B86B8', '#4FA3A5', '#FBF7F0'];
  for (let i = 0; i < np; i++) {
    const x = r() * WI, y = EMB + 2 + r() * 14, d = 14 + r() * 16, span = 60 + r() * 120;
    e += `<g class="moving back" style="--x0:${f1(x)}px;--y0:${f1(y)}px;--x1:${f1(x + span)}px;--y1:${f1(y)}px;--d:${f1(d)}s;--w:-${f1(r() * d)}s">${walker(cs[i % 7], i % 3 ? '#5B4A44' : '#8E6A4C')}</g>`;
  }
  for (let i = 0; i < nbus; i++) e += run(bus, EMB + 40, 150, f1(150 * (i + 0.2) / nbus), true);
  for (let i = 0; i < ntram; i++) e += run(tram, EMB + 56, 190, f1(190 * (i + 0.5) / ntram), false);
  out.push({ y: 99999, svg: `<g class="city-embankment" transform="scale(${S})">${e}</g>` });
  return out;
}
