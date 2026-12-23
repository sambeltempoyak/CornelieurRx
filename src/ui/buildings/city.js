// The Quarter: one wide city, read left to right, that holds all 120 plots.
//
// Its bones are Barcelona's: equal blocks of 2 x 2 plots with cut corners, so
// any building fits any plot. Everything else is London: fifteen landmarks,
// ten royal parks and ten Victorian streets on fixed blocks (london.js), the
// Thames along the bottom with five bridges, cabs, red buses, a tram. Her own
// blocks hold one to four plots; the rest of each is a small park. Every block starts as a
// green lot. A fixed block is built when her total of unlocked levels reaches
// its `at`; her own plots are built by her.
//
//   CITY                  { w, h: 640, tile: 120, mansion: {x, y, scale}, plots: [{x, y, id} x 120], focusX,
//                           fixed: [{ id, kind: 'landmark' | 'park' | 'street', name, note, at, x, y, bridge? } x 40],
//                           ship: { pillar, level, name, x, y } }   the one building that lies in the river
//                         x, y = the centre of a plot's ground diamond (of the block, for fixed); plots run outward from her house
//   cityBase(stage, o)    everything drawn under the buildings; o.built = levels unlocked (0..120), o.far === false leaves the sky out
//   cityFar(stage)        sky, hills and far skyline alone, for parallax
//   cityItems(stage, n, o) [{ y, svg, x?, r?, is? }] to sort in depth with the buildings; n = levels unlocked (0..120);
//                         o.ship = true once she owns CITY.ship's level, and the ship is moored in the river.
//                         is = the id of the landmark, park, street or bridge that stands there ('ship' for the ship), only once it stands;
//                         x is the middle of the item and r how far it reaches to each side (for hiding what is off screen);
//                         y -1 = street life, drawn under every building; y 99999 = the embankment's buses and trams;
//                         y 100000 = the bridges, which stand in front of them
//   stage is 0..12 (levels / 10) and only moves the far skyline; when n is left out it is taken as stage x 10.
//
// Moving things are g.moving with CSS animations; the keyframes live in a
// style element inside cityBase and stop under prefers-reduced-motion.
import { DUSK, M, G, order, noShadows, bl, box, cyl, cone, dome, flat, beds, tree, pine, bush, fence, shade, poly, strip, stripR, P, UMBER, stack, onL, rect } from './kit.js';
import { rng, tree2, house2, block2 } from './town.js';
import { LANDMARKS, PARKS, VICTORIAN, BRIDGES, riverShip, meadow, vicPiece } from './london.js';

const S = 0.6;                       // city units per drawing pixel (a plot box is 200 px, a tile 120 units)
const XO = 520, YO = 375;            // top corner of block row 0, column 0 (drawing pixels)
const COLS = 26, HI = 1067, EMB = 852, RIV = 912, HZ = 246;
const WI = XO + (2 * COLS - 1) * 250 + 200 + 520;
const f1 = n => Math.round(n * 10) / 10;

/* ------------------------------ layout ------------------------------ */
// P her plots, L landmark, K royal park, V Victorian street, M her house.
const MAP = ['KPLPVPLPKPLPVPPLKPLPVPLPPK', 'VPKPPLPVPPPKMPPPVPLPPKPVPP', 'LPVPLPKPLPPLKPVPLPPKPLPVPL'];
const NAMES = {
  L: [['albert', 'buckingham', 'museum', 'stpauls', 'gherkin', 'shard'], ['trafalgar', 'stpancras'], ['battersea', 'parliament', 'eye', 'waterloo', 'tate', 'globe', 'tower']],
  K: [['kensington', 'green', 'primrose', 'greenwich'], ['hyde', 'regents', 'richmond'], ['victoriatower', 'stjames', 'bushy']],
};
const BLOCKS = [], FIX = [];
let nv = 0;
for (const r of [-1, 0, 1, 2]) {
  const seen = { L: 0, K: 0 };
  for (let k = 0; k < COLS; k++) {
    const c = 2 * k + (r & 1 ? 1 : 0), ch = r < 0 ? '' : MAP[r][k];
    const b = { r, k, type: r < 0 ? 'back' : ch === 'P' ? 'plots' : ch === 'M' ? 'mansion' : 'fixed', x: XO + c * 250, y: YO + r * 125 };
    if (ch === 'L' || ch === 'K') { const id = NAMES[ch][r][seen[ch]++], [name, fn, note] = (ch === 'L' ? LANDMARKS : PARKS)[id]; b.fix = { id, kind: ch === 'L' ? 'landmark' : 'park', name, fn, note }; }
    if (ch === 'V') { const [name, fn, note] = VICTORIAN[nv]; b.fix = { id: 'street' + (nv + 1), kind: 'street', name, fn, note }; nv++; }
    if (b.fix) { b.fix.b = b; FIX.push(b.fix); }
    BLOCKS.push(b);
  }
}
const tilesOf = b => [[0, 0], [1, 0], [0, 1], [1, 1]].map(([i, j], n) => ({ n, x: b.x + (i - j) * 100, y: b.y + (i + j) * 50 })); // top corner of each diamond
const MB = BLOCKS.find(b => b.type === 'mansion');
const far = b => Math.hypot(b.x - MB.x, (b.y - MB.y) * 1.6);
// Not every block is full: 12 hold four plots, 14 three, 14 two and 2 one (120 in all); the rest of each block is a small park.
const PLOTS = [];
{
  const pb = BLOCKS.filter(b => b.type === 'plots'), counts = [...Array(12).fill(4), ...Array(14).fill(3), ...Array(14).fill(2), 1, 1], r = rng(1894);
  for (let i = counts.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [counts[i], counts[j]] = [counts[j], counts[i]]; }
  const PICK = { 4: [[0, 1, 2, 3]], 3: [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]], 2: [[0, 3], [1, 2], [0, 1], [2, 3], [0, 2], [1, 3]], 1: [[3], [0], [1], [2]] };
  pb.forEach((b, i) => { const c = counts[i % counts.length], set = PICK[c][Math.floor(r() * PICK[c].length)]; b.lots = new Set(set); });
  for (const b of pb) for (const t of tilesOf(b)) if (b.lots.has(t.n)) PLOTS.push({ x: t.x, y: t.y + 50 });
}
PLOTS.sort((a, b) => Math.hypot(a.x - MB.x, (a.y - MB.y - 100) * 1.6) - Math.hypot(b.x - MB.x, (b.y - MB.y - 100) * 1.6));
// When each fixed block is built: the town grows outward from her house. A
// street comes first (after 2), Waterloo station is the first landmark (10),
// the Shard the last.
const BLAND = 2 * (EMB + 64);        // a bridge leaves the embankment where its street meets the river wall
const ATS = [2, 4, 6, 8, 10, 13, 16, 19, 22, 25, 28, 31, 34, 37, 40, 43, 46, 49, 52, 56, 60, 64, 68, 72, 76, 80, 84, 88, 92, 96, 100, 104, 108, 111, 114];
{
  const near = FIX.slice().sort((a, b) => far(a.b) - far(b.b)), take = f => near.splice(near.findIndex(f), 1)[0];
  const seq = [take(f => f.kind === 'street'), take(f => f.kind === 'park'), take(f => f.kind === 'street'), take(f => f.kind === 'park'), take(f => f.id === 'waterloo')];
  const last = take(f => f.id === 'shard');
  [...seq, ...near, last].forEach((f, i) => { f.at = ATS[i]; });
}
// The bridges carry five of the streets on across the river, each built with the landmark beside it.
const SPANS = BRIDGES.map(([id, name, fn, note, nearId, zt]) => {
  const nb = FIX.find(f => f.id === nearId), lines = [...new Set(BLOCKS.map(b => b.x + 2 * b.y - 50))];
  const want = nb.b.x + (id === 'towerbridge' ? -250 : 250) + BLAND, v = lines.reduce((a, c) => Math.abs(c - want) < Math.abs(a - want) ? c : a);
  return { id, kind: 'landmark', bridge: true, name, fn, note, zt, at: nb.at, v, b: { x: v - BLAND - 150, y: RIV - 20 } };
});
const SHIP = { x: MB.x + 560, y: RIV + 58 };

export const CITY = {
  w: Math.round(WI * S), h: Math.round(HI * S), tile: 200 * S,
  mansion: { x: f1(MB.x * S), y: f1((MB.y + 100) * S), scale: 1.7 },
  plots: PLOTS.map((p, i) => ({ id: 'p' + String(i + 1).padStart(3, '0'), x: f1(p.x * S), y: f1(p.y * S) })),
  focusX: f1(MB.x * S),
  fixed: [...FIX, ...SPANS].sort((a, b) => a.at - b.at).map(f => ({ id: f.id, kind: f.kind, name: f.name, note: f.note, at: f.at, x: f1(f.b.x * S), y: f1((f.b.y + 100) * S), ...(f.bridge ? { bridge: true } : {}) })),
  // The street grid in city units, for anything that moves on it: block centres (and the street corners between them) stand at
  // x0 + u * dx, y0 + v * dy; then the y of the riverside road, of its promenade, and the band of river that boats use.
  grid: { x0: f1(XO * S), y0: f1((YO + 100) * S), dx: 250 * S, dy: 125 * S, uMin: 0, uMax: 2 * COLS - 1, vMin: -1, vMax: 3, road: f1((EMB + 41) * S), prom: f1((EMB + 18) * S), river: [f1((RIV + 31) * S), f1((HI - 30) * S)] },
  // The sailing ship of Clinical level 1 lies in the river, not on a plot: pass { ship: true } to cityItems once she owns it.
  ship: { pillar: 'clinical', level: 1, name: 'HMS Salisbury', x: f1(SHIP.x * S), y: f1((SHIP.y + 20) * S) },
};
const clampN = (stage, n) => Math.max(0, Math.min(120, Math.round(n === undefined || n === null ? (stage || 0) * 10 : n) || 0));

/* ------------------------- the back row's homes ------------------------- */
const WALLS = ['#BFA070', M.brick, '#E9DFCC', '#D9C7A6', M.pink, '#B4604A', '#C9BCA6'], ROOFS = [M.slate, M.slate, M.tile, '#55636B'];
const lamp = (x, y) => G(cyl(x, y, 0, 0.1, 2.4, M.dark), cyl(x, y, 2.4, 0.28, 0.45, '#F0D08A'));
const bench = (x, y) => G(box(x, y, 0.3, 1.4, 0.5, 0.12, M.woodD), box(x, y, 0.42, 1.4, 0.12, 0.5, M.woodD));
const DOORS = ['#3D5068', '#B4453C', '#3F7F6A', '#2B3034', '#C8973E', '#6E5A8A'];
const doors = (x, yf, len, n) => Array.from({ length: n }, (_, i) => onL(x, yf, 0, rect(i * len / n + 0.12, 0, 0.5, 1.25, DOORS[i % 6], ' rx=".08"'))).join('');
function res(d, v) {
  const w = WALLS[v % WALLS.length], rc = ROOFS[v % ROOFS.length], w2 = WALLS[(v + 3) % WALLS.length];
  if (d <= 0) return [tree(3 + (v % 3) * 2, 4, 1.3), bush(8, 8, 0.7), v % 2 ? pine(9, 3, 1.2) : tree(4, 9, 1.1, M.leafD), bush(6, 6.4, 0.5, '#E6D38A')];
  if (d === 1) return [bl(1.4, 1.6, 4.2, 3.4, 2.4, w, { fl: 1, per: 2, roof: 'x', r: 1.7, rc, door: 0.5 }), bl(6.6, 6.4, 4.2, 3.4, 2.4, w2, { fl: 1, per: 2, roof: 'x', r: 1.7, rc: ROOFS[(v + 1) % 4], door: 0.5 }), tree(8.6, 2.6, 1.1), tree(3, 8.4, 1), beds(1.4, 6, 3, 1.4, 1, M.leaf), flat(5.6, 0, 0.9, 12, M.path)];
  const pots = (x, y, len, z, c) => [0.18, 0.5, 0.82].map(t => stack(x + len * t, y, z, 0.5, 1.4, shade(c, 0.92)));
  if (d === 2) return [G(bl(1, 1.2, 10, 3.6, 4.4, w, { fl: 2, per: 5, ws: 'tall', roof: 'x', r: 1.5, rc, base: shade(w, 1.1), door: false }), ...pots(1, 3, 10, 5.1, w), doors(1, 4.8, 10, 5)),
    G(bl(1, 7, 10, 3.4, 4.2, w2, { fl: 2, per: 5, ws: 'tall', roof: 'x', r: 1.5, rc: ROOFS[(v + 1) % 4], door: false }), ...pots(1, 8.7, 10, 4.9, w2), doors(1, 10.4, 10, 5)), tree(3, 5.6, 0.8), tree(8.6, 5.8, 0.8, M.leafD)];
  if (d === 3) return [G(bl(1, 1, 10, 6, 7.2, w, { fl: 4, per: 6, ws: 'tall', base: '#E9DFCC', band: '#E9DFCC', roof: 'hip', r: 1.6, rc, door: 0.5 }), stack(3, 4, 8, 0.6, 1.5, shade(w, 0.92)), stack(9, 4, 8, 0.6, 1.5, shade(w, 0.92))), ...fence(1, 7.4, 10, 3.6, '#2B3034'), tree(2.6, 9.4, 1.1), tree(9.4, 9.4, 1.1, M.leafD), bush(6, 9.6, 0.5, M.rose), lamp(4.4, 10.6)];
  return [flat(0.4, 0.4, 11.2, 11.2, '#D2C4B2'), G(bl(1.6, 1.6, 8.8, 7, 12 + (v % 3) * 2.5, v % 2 ? M.glass : M.glassD, { glassy: true, band: M.steel }), box(3, 3, 12.01 + (v % 3) * 2.5, 3, 2.4, 0.8, M.steel)), tree(2.4, 10.2, 0.9), tree(9.6, 10.2, 0.9)];
}
const garden = v => [tree(3, 3, 1.3), tree(8.6, 3.6, 1.1, M.leafD), tree(3.6, 8.6, 1.1), bush(7, 7, 0.7, v % 2 ? M.rose : M.leaf), bench(5.4, 5.6)];
void cone;
// The part of her blocks she cannot build on: small parks, six kinds.
const pocket = v => [
  () => [cyl(6, 6, 0, 2.6, 0.08, M.water, { top: M.water }), cyl(6, 6, 0.08, 0.5, 0.7, M.stone), tree(2.2, 2.4, 1.3), tree(9.8, 2.6, 1.2, M.leafD), tree(2.4, 9.8, 1.2, M.leafD), bush(9.6, 9.6, 0.6, M.rose), bench(8.4, 5.4)],
  () => [beds(1.6, 1.6, 4, 3.4, 3, M.rose), beds(6.6, 1.6, 4, 3.4, 3, '#E6D38A'), beds(1.6, 7, 4, 3.4, 3, '#B7A3D6'), tree(8.6, 8.6, 1.5), bush(6, 6, 0.5), lamp(6, 10.4)],
  () => [tree(2.4, 2.4, 1.5), tree(6, 2, 1.3, M.leafD), tree(9.8, 3, 1.4), tree(2.2, 6.4, 1.3, M.leafD), tree(9.6, 9.4, 1.5, M.leafD), tree(3.4, 10, 1.3), pine(6.4, 6.4, 1.4), bush(8.6, 6.4, 0.5, '#E6D38A')],
  () => [G(cyl(6, 6, 0, 2.2, 0.5, '#E9DFCC'), ...[0, 1, 2, 3, 4, 5].map(i => cyl(6 + 1.9 * Math.cos(i * 1.047), 6 + 1.9 * Math.sin(i * 1.047), 0.5, 0.12, 2, '#FBF7F0')), dome(6, 6, 2.5, 2.3, '#6FA3A0')), tree(2, 2.4, 1.3), tree(10, 2.4, 1.2, M.leafD), tree(2.2, 10, 1.2), bush(10, 10, 0.6, M.rose), bench(8.8, 8.6)],
  () => [flat(1, 5.2, 10, 1.4, M.path), tree(2.2, 2.6, 1.4, M.leafD), tree(5.6, 2.4, 1.2), tree(9.4, 2.8, 1.4), tree(2.6, 9.4, 1.3), tree(6.2, 9.8, 1.2, M.leafD), tree(9.8, 9.2, 1.3), bench(4.4, 4.2), lamp(8, 4.6), bush(7.8, 7.6, 0.45, '#DF8E8E')],
  () => [cyl(4.4, 7, 0, 2, 0.08, M.water, { top: M.water }), cyl(7.4, 5.2, 0, 1.6, 0.08, M.water, { top: M.water }), tree(2.4, 2.6, 1.4), tree(9.6, 9.6, 1.4, M.leafD), pine(10, 2.6, 1.3), bush(2.6, 10.2, 0.6, '#E6D38A'), bush(8.8, 7.6, 0.5), bench(6.4, 9.4)],
][v % 6]();

const tcache = new Map();
// Art drawn about a tile's (or a block's) top corner, set down at x, y; k enlarges it about the middle of a block.
function tileSvg(key, fn, x, y, k = 1) {
  if (!tcache.has(key)) { noShadows(); tcache.set(key, order(fn())); }
  const grow = k === 1 ? '' : ` translate(100 220) scale(${k}) translate(-100 -220)`;
  return `<g transform="translate(${f1((x - 100) * S)} ${f1((y - 120) * S)}) scale(${S})${grow}">${tcache.get(key)}</g>`;
}
const hash = (a, b, c) => { let h = (a * 73856093) ^ (b * 19349663) ^ (c * 83492791); h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0); };

/* ------------------------------ far town ------------------------------ */
let SKY = null;
function skyline() {
  if (SKY) return SKY;
  const r = rng(7741), it = [], n = Math.ceil(WI / 1.6), k = WI / 7940;
  for (let i = 0; i < 520 * k; i++) it.push({ t: 'tree', x: r() * n, y: -2 + r() * 8, s: 0.8 + r() * 0.5, pine: r() < 0.4, far: r() < 0.5, until: i < 130 * k ? 99 : 1 + Math.floor(r() * 10), z: 5 });
  for (let i = 0; i < 110 * k; i++) it.push({ t: 'house', x: r() * n, y: 4, w: 13 + r() * 6, h: 9 + r() * 5, wall: ['#D9C7A6', '#C9A58E', '#E3D6C2', '#C7B299', '#D3B9A6'][i % 5], roof: ['#8C96A0', '#8C96A0', '#B98474', '#7F8A94'][i % 4], from: 1 + Math.floor(r() * 7), z: 4 });
  for (let i = 0; i < 90 * k; i++) it.push({ t: 'block', x: r() * n, y: 2, w: 16 + r() * 10, h: 20 + r() * 22, col: ['#D3C6B4', '#C9C3BA', '#CFD9DB', '#C39A88', '#BFD2C8', '#DDCFB9'][i % 6], from: 4 + Math.floor(r() * 6), z: 3 });
  for (let i = 0; i < 70 * k; i++) it.push({ t: 'tower', x: r() * n, y: 0, w: 14 + r() * 9, h: 45 + r() * 70, col: ['#A9CBD3', '#97BCCF', '#B5C3CA', '#A3BBD0', '#BFD2E2'][i % 5], from: 7 + Math.floor(r() * 6), z: 2 });
  SKY = it.sort((a, b) => a.z - b.z);
  return SKY;
}
export function cityFar(stage = 0) {
  const st = Math.max(0, Math.min(12, Math.round(stage) || 0));
  let s = `<g class="city-far" transform="scale(${S})"><defs><linearGradient id="cqsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B9D3E0"/><stop offset=".7" stop-color="#E4E2D8"/><stop offset="1" stop-color="#F6E2C8"/></linearGradient></defs><rect width="${WI}" height="${HZ + 6}" fill="url(#cqsky)"/>`;
  let hills = `M0 ${HZ}`, hills2 = `M0 ${HZ}`;
  for (let x = 0; x < WI; x += 520) { hills += `V${HZ - 40}q130 -70 260 -10t260 10`; hills2 += `V${HZ - 22}q160 -36 300 -4t220 4`; }
  s += `<path d="${hills}V${HZ}z" fill="#B4CBB0" opacity="${f1(Math.max(0.45, 1 - st * 0.05))}"/><path d="${hills2}V${HZ}z" fill="#A3BF9A" opacity="${f1(Math.max(0.45, 1 - st * 0.05))}"/>`;
  for (let x = 300; x < WI; x += 1150) s += `<g fill="#FFF6E8" opacity=".8"><ellipse cx="${x}" cy="70" rx="56" ry="15"/><ellipse cx="${x + 36}" cy="58" rx="32" ry="15"/><ellipse cx="${x + 560}" cy="120" rx="44" ry="12"/></g>`;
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
const STYLE = `<style>@keyframes cq-go{from{transform:translate(var(--x0),var(--y0))}to{transform:translate(var(--x1),var(--y1))}}.moving{animation:cq-go var(--d,30s) linear var(--w,0s) infinite}.moving.back{animation-direction:alternate;animation-timing-function:ease-in-out}@keyframes cq-spin{to{transform:rotate(360deg)}}.cq-spin{animation:cq-spin 120s linear infinite}@keyframes cq-flow{to{transform:translateX(var(--p))}}.cq-flow{animation:cq-flow var(--d) linear infinite}@keyframes cq-bob{0%,100%{transform:translateY(0) rotate(-1.5deg)}50%{transform:translateY(2.4px) rotate(1.5deg)}}.cq-bob{animation:cq-bob 3.6s ease-in-out infinite}@keyframes cq-glint{0%,100%{opacity:.25}50%{opacity:.6}}.cq-glint{animation:cq-glint 5s ease-in-out infinite}@media (prefers-reduced-motion:reduce){.moving{animation:none;transform:translate(var(--x0),var(--y0))}.cq-spin,.cq-flow,.cq-bob,.cq-glint{animation:none}}</style>`;
const ROAD = '#A39C96', KERB = '#B5A898', PAVE = 'url(#cqgP)', GRASS = 'url(#cqgG)', WILD = 'url(#cqgW)';
function octagon(b, f, t, dx = 0, dy = 0) {
  const cx = b.x + dx, cy = b.y + 100 + dy, c = [[0, -100], [200, 0], [0, 100], [-200, 0]].map(([x, y]) => [cx + x * f, cy + y * f]);
  let d = '';
  for (let i = 0; i < 4; i++) { const p = c[i], a = c[(i + 3) % 4], n = c[(i + 1) % 4]; d += `${i ? 'L' : 'M'}${f1(p[0] + (a[0] - p[0]) * t)} ${f1(p[1] + (a[1] - p[1]) * t)}L${f1(p[0] + (n[0] - p[0]) * t)} ${f1(p[1] + (n[1] - p[1]) * t)}`; }
  return d + 'z';
}
const groundOf = (b, n) => b.type === 'plots' ? GRASS : b.type === 'mansion' ? GRASS : b.type === 'back' ? WILD : n < b.fix.at ? WILD : b.fix.kind === 'landmark' ? PAVE : GRASS;
export function cityBase(stage = 0, o = {}) {
  const st = Math.max(0, Math.min(12, Math.round(stage) || 0)), n = clampN(stage, o.built);
  let s = `<g class="city-base">${STYLE}` + (o.far === false ? '' : cityFar(st)) + `<g transform="scale(${S})">`;
  s += `<defs><linearGradient id="cqgG" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#86AB72"/><stop offset="1" stop-color="#BAD39C"/></linearGradient><linearGradient id="cqgW" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#7FA56C"/><stop offset="1" stop-color="#AECB92"/></linearGradient><linearGradient id="cqgP" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#BFAF9B"/><stop offset="1" stop-color="#E2D6C3"/></linearGradient><linearGradient id="cqgR" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#B3ABA3"/><stop offset="1" stop-color="#8E8782"/></linearGradient><linearGradient id="cqgT" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#3F7896"/><stop offset="1" stop-color="#A6D0DC"/></linearGradient><linearGradient id="cqgF" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#6F9A62"/><stop offset="1" stop-color="#9DBD84"/></linearGradient><linearGradient id="cqgE" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#E6DAC6"/><stop offset="1" stop-color="#CBBBA4"/></linearGradient>${WOODS.map((t, i) => `<g id="cqw${i}">${t}</g>`).join('')}</defs><rect y="${HZ}" width="${WI}" height="${HI - HZ}" fill="url(#cqgR)"/>`;
  // streets: a soft shadow to the left of every block, kerb, pavement with cut corners, lane marks
  let sh = '', kb = '';
  for (const b of BLOCKS) { sh += octagon(b, 1.13, 0.13, -9, 5); kb += octagon(b, 1.13, 0.13); }
  s += `<path d="${sh}" fill="${DUSK[1]}" opacity=".16"/><path d="${kb}" fill="${KERB}"/>`;
  s += `<clipPath id="cqclip"><rect x="${XO - 330}" y="${HZ}" width="${WI - 300 - XO + 330}" height="${EMB - HZ}"/></clipPath><g clip-path="url(#cqclip)" stroke="#F3EBDD" stroke-width="2" stroke-dasharray="10 14" opacity=".55">`;
  const la = new Set(), lb = new Set();
  for (const b of BLOCKS) { la.add(b.x - 25 + 2 * (b.y - 12.5)); lb.add(b.x + 25 - 2 * (b.y - 12.5)); la.add(b.x + 200 + 25 + 2 * (b.y + 100 + 12.5)); lb.add(b.x - 200 - 25 - 2 * (b.y + 100 + 12.5)); }
  for (const v of la) s += `<path d="M${v - 2 * HZ} ${HZ}L${v - 2 * EMB} ${EMB}"/>`;
  for (const v of lb) s += `<path d="M${v + 2 * HZ} ${HZ}L${v + 2 * EMB} ${EMB}"/>`;
  s += `</g>`;
  // the woods along the top: every gap behind the first row of blocks is forest floor
  let wood = '';
  for (const gx of GAPS) wood += `M${gx - 262} ${HZ}H${gx + 262}V244L${gx + 34} 336Q${gx} 352 ${gx - 34} 336L${gx - 262} 244z`;
  for (const e of ENDS) s += `<path d="M${e.map(p => p.join(' ')).join('L')}z" fill="url(#cqgF)"/>`;   // their own paths: overlapping the gaps in one path would cut holes
  s += `<path d="${wood}" fill="url(#cqgF)"/><rect y="${HZ}" width="${WI}" height="10" fill="#7FA36E"/>`;
  let pads = '';
  for (const b of BLOCKS) {
    s += `<path d="${octagon(b, 1.09, 0.13)}" fill="${PAVE}"/><path d="${octagon(b, 1.0, 0.1)}" fill="${groundOf(b, n)}"/>`;
    if (b.type === 'plots') { pads += `<path d="M${b.x - 100} ${b.y + 50}l200 100M${b.x + 100} ${b.y + 50}l-200 100" stroke="${M.path}" stroke-width="9" fill="none"/>`; for (const t of tilesOf(b)) if (b.lots.has(t.n)) pads += `<path d="M${t.x} ${t.y + 6}l88 44l-88 44l-88 -44z" fill="#A9C590"/>`; }
    if (b.type === 'mansion') s += `<path d="${octagon(b, 0.96, 0.1)}" fill="none" stroke="#6E9E62" stroke-width="7" stroke-linejoin="round"/><path d="M${b.x} ${b.y + 150}v70" stroke="${M.path}" stroke-width="26"/>`;
  }
  s += pads;
  // riverside gardens in the gaps of the last row
  for (let k = 0; k < COLS; k++) { const x = XO + (2 * k + 1) * 250, y = YO + 375; s += `<path d="M${x} ${y - 14}l228 114h-456z" fill="${PAVE}"/><path d="M${x} ${y - 4}l208 104h-416z" fill="${GRASS}"/>`; }
  // the embankment: promenade, road with rails, river wall
  s += `<rect y="${EMB - 8}" width="${WI}" height="30" fill="url(#cqgE)"/><rect y="${EMB + 22}" width="${WI}" height="34" fill="#948D88"/><path d="M0 ${EMB + 39}H${WI}" stroke="#F3EBDD" stroke-width="1.6" stroke-dasharray="14 14" opacity=".6"/>`;
  if (n >= 30) s += `<path d="M0 ${EMB + 44}H${WI}M0 ${EMB + 51}H${WI}" stroke="#6F767B" stroke-width="1.4"/>`;
  s += `<rect y="${EMB + 56}" width="${WI}" height="9" fill="#C9B9A2"/><rect y="${EMB + 65}" width="${WI}" height="14" fill="#8F8272"/>`;
  for (let x = 90; x < WI; x += 115) s += `<ellipse cx="${x - 12}" cy="${EMB + 11}" rx="17" ry="6" fill="${UMBER}" opacity=".16"/>` + tree2(x, EMB + 10, x % 230 === 90 ? 2.1 : 1.6, false, false) + (x % 230 === 90 && n >= 12 ? `<path d="M${x + 115} ${EMB + 12}v-34" stroke="#2B3A3D" stroke-width="2.4"/><circle cx="${x + 115}" cy="${EMB - 25}" r="5" fill="#F0D08A"/>` : '');
  // the river
  s += `<rect y="${RIV + 16}" width="${WI}" height="${HI - RIV - 16}" fill="url(#cqgT)"/><rect y="${RIV + 16}" width="${WI}" height="9" fill="${DUSK[0]}" opacity=".3"/><rect y="${RIV + 25}" width="${WI}" height="9" fill="${DUSK[1]}" opacity=".14"/>`;
  // moving water: two layers of small waves drift downstream at different speeds, and a band of light breathes
  const r = rng(99), waves = (per, cnt, top, bot, amp) => { let d = ''; const pts = Array.from({ length: cnt }, () => [r() * per, top + r() * (bot - top), 12 + r() * 16]); for (let x0 = -per; x0 < WI + per; x0 += per) for (const [x, y, l] of pts) d += `M${f1(x0 + x)} ${f1(y)}q${f1(l / 4)} ${-amp} ${f1(l / 2)} 0t${f1(l / 2)} 0`; return d; };
  s += `<rect class="cq-glint" y="${RIV + 34}" width="${WI}" height="26" fill="#BFE0EA"/>`;
  s += `<path class="cq-flow" style="--p:640px;--d:46s" d="${waves(640, 12, RIV + 40, HI - 8, 3)}" stroke="#E8F4F4" stroke-width="2" stroke-linecap="round" fill="none" opacity=".55"/>`;
  s += `<path class="cq-flow" style="--p:520px;--d:22s" d="${waves(520, 9, RIV + 60, HI - 4, 4)}" stroke="#F6FBFA" stroke-width="2.6" stroke-linecap="round" fill="none" opacity=".7"/>`;
  s += `<path class="cq-flow" style="--p:400px;--d:70s" d="${waves(400, 6, RIV + 36, HI - 30, 2.4)}" stroke="#4F86A2" stroke-width="2.2" stroke-linecap="round" fill="none" opacity=".4"/>`;
  const nb = 3 + Math.floor(n / 20);
  for (let i = 0; i < nb; i++) {
    const y = RIV + 58 + (i % 3) * 30, d = 220 + i * 23, back = i % 2;
    const boat = i % 3 === 2
      ? `<path d="M-150 9h90M-130 15h70" stroke="#E8F4F4" stroke-width="2" stroke-linecap="round" opacity=".6"/><path d="M-60 0h120l-12 16h-96z" fill="#3D5068"/><rect x="-40" y="-14" width="22" height="14" fill="#C87474"/><rect x="-16" y="-14" width="22" height="14" fill="#7DA3BA"/><rect x="8" y="-14" width="22" height="14" fill="#C8973E"/>`
      : `<path d="M-70 8h44M-58 13h30" stroke="#E8F4F4" stroke-width="2" stroke-linecap="round" opacity=".6"/><path d="M-26 0h52l-8 12h-36z" fill="#9C7250"/><path d="M0 0v-40" stroke="#6E4F3C" stroke-width="2"/><path d="M2 -38l22 34h-22z" fill="#F6EEDF"/>`;
    s += `<g class="moving" style="--x0:${back ? WI + 100 : -100}px;--y0:${y}px;--x1:${back ? -100 : WI + 100}px;--y1:${y}px;--d:${d}s;--w:-${f1(d * ((i * 0.37) % 1))}s"><g${back ? ' transform="scale(-1 1)"' : ''}><g class="cq-bob">${boat}</g></g></g>`;
  }
  return s + `</g></g>`;
}

/* ------------------------------ the woods ------------------------------ */
// Trees for the forest along the top, drawn once and placed with <use>.
const wtree = (c, rr) => `<ellipse cx="${-rr * 0.6}" cy="0" rx="${rr * 0.9}" ry="${rr * 0.36}" fill="${UMBER}" opacity=".2"/><path d="M0 0v${-rr * 1.3}" stroke="#6E4F3C" stroke-width="3"/><circle cy="${-rr * 1.9}" r="${rr}" fill="${shade(c, 0.84)}"/><circle cx="${rr * 0.14}" cy="${-rr * 2.04}" r="${rr * 0.84}" fill="${c}"/><circle cx="${rr * 0.36}" cy="${-rr * 2.3}" r="${rr * 0.4}" fill="${shade(c, 1.14)}"/>`;
const wpine = (c, rr) => `<ellipse cx="${-rr * 0.5}" cy="0" rx="${rr * 0.8}" ry="${rr * 0.3}" fill="${UMBER}" opacity=".2"/><path d="M0 0v${-rr}" stroke="#6E4F3C" stroke-width="3"/>` + [0, 1, 2].map(i => `<path d="M${-rr * (1 - i * 0.24)} ${-rr * (0.5 + i * 0.8)}L0 ${-rr * (1.9 + i * 0.8)}L${rr * (1 - i * 0.24)} ${-rr * (0.5 + i * 0.8)}z" fill="${shade(c, 1 + i * 0.06)}"/><path d="M${-rr * (1 - i * 0.24)} ${-rr * (0.5 + i * 0.8)}L0 ${-rr * (1.9 + i * 0.8)}V${-rr * (0.5 + i * 0.8)}z" fill="${UMBER}" opacity=".14"/>`).join('');
const WOODS = [wtree('#6E9E62', 15), wtree('#5E8C54', 18), wtree('#7FA86A', 13), wpine('#4C7C5A', 13), wpine('#3F6B50', 16)];
// Both ends of the town close in woodland: the ground beyond the last blocks, a street's width away from them.
const LX0 = XO - 272, LX1 = XO + 250 - 272, RX0 = XO + (2 * COLS - 2) * 250 + 272, RX1 = XO + (2 * COLS - 1) * 250 + 272, EB = EMB - 8;
const ENDS = [
  [[0, HZ], [LX1 + 2 * (350 - HZ) + 170, HZ], [LX1 + 2 * (350 - 290) + 170, 290], [LX1, 350], [LX0, 475], [LX1, 600], [LX0, 725], [LX0 + 2 * (EB - 725), EB], [0, EB]],
  [[WI, HZ], [RX1 - 2 * (350 - HZ) - 170, HZ], [RX1 - 2 * (350 - 290) - 170, 290], [RX1, 350], [RX0, 475], [RX1, 600], [RX0, 725], [RX0 - 2 * (EB - 725), EB], [WI, EB]],
];
const inside = (pts, x, y) => { let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const GAPS = Array.from({ length: COLS + 1 }, (_, k) => XO + 2 * k * 250);

/* ----------------------------- street life ----------------------------- */
const CARC = ['#E9E0D2', '#C87474', '#7DA3BA', '#C8973E', '#7D9763', '#8670A6', '#3D5068', '#A9D2CA'];
const vcache = new Map();
// A car, a black cab or a red bus, lying along a street ('x' runs down to the left, 'y' down to the right).
function vehicle(kind, along, col) {
  const key = kind + along + col;
  if (vcache.has(key)) return vcache.get(key);
  const len = kind === 'bus' ? 3.5 : 2.2, wd = 1.2, h = kind === 'bus' ? 2.3 : 0.75, X = along === 'x';
  const bx = (a, b, z, l, w, hh, c) => (X ? box(a, b, z, l, w, hh, c, { noSh: true }) : box(b, a, z, w, l, hh, c, { noSh: true })).s;
  const g = (a, b, l, w) => X ? [[a, b + w, 0], [a, b, 0], [a + l, b, 0], [a + l, b + w, 0]] : [[b, a + l, 0], [b, a, 0], [b + w, a, 0], [b + w, a + l, 0]];
  let s = poly(g(0.35, -0.45, len, wd), UMBER, ' opacity=".22"') + bx(0, 0, 0.25, len, wd, h, col);
  if (kind === 'bus') s += X ? strip(0.2, wd, 1.6, len - 0.4, 0.5, '#F6E7D0', 0.85) + strip(0.2, wd, 0.8, len - 1.1, 0.5, '#F6E7D0', 0.85) : stripR(wd, 0.2, 1.6, len - 0.4, 0.5, '#F6E7D0', 0.7) + stripR(wd, 0.2, 0.8, len - 1.1, 0.5, '#F6E7D0', 0.7);
  else s += bx(0.45, 0.1, 0.25 + h, len * 0.52, wd - 0.2, 0.52, kind === 'cab' ? '#454C52' : '#CFE0E4') + (kind === 'cab' ? bx(0.9, 0.42, 0.25 + h + 0.52, 0.36, 0.36, 0.14, '#F0D08A') : '');
  const [cx, cy] = X ? P(len / 2, wd / 2, 0) : P(wd / 2, len / 2, 0);
  vcache.set(key, `<g transform="scale(1.25) translate(${f1(-cx)} ${f1(-cy)})">${s}</g>`);
  return vcache.get(key);
}
const walker = (c, h) => `<g transform="scale(1.15)"><ellipse cx="-4" cy="0" rx="5" ry="2" fill="${UMBER}" opacity=".2"/><path d="M-3.5 0l1.2 -13h4.6l1.2 13z" fill="${c}"/><circle cy="-17" r="4" fill="#E2B796"/><path d="M-4 -18a4 4 0 0 1 8 0z" fill="${h}"/></g>`;
const rider = c => `<ellipse cx="-4" cy="1" rx="9" ry="2.4" fill="${UMBER}" opacity=".2"/><circle cx="-6" cy="-4" r="4.4" fill="none" stroke="#2B3A3D" stroke-width="1.3"/><circle cx="6" cy="-4" r="4.4" fill="none" stroke="#2B3A3D" stroke-width="1.3"/><path d="M-6 -4l5 -7h6l1 7M-1 -11l-1 -3" stroke="#2B3A3D" stroke-width="1.2" fill="none"/><path d="M-3 -12l3 -9h4l1 9z" fill="${c}"/><circle cx="2" cy="-24" r="3.4" fill="#E2B796"/>`;
const COATS = ['#3D5068', '#C87474', '#7D9763', '#C8973E', '#8670A6', '#3F8F91', '#E9E0D2', '#2B3A3D'];
const go = (x0, y0, x1, y1, d, w, art, cls = '') => ({ x: f1((x0 + x1) / 2 * S), r: f1(Math.abs(x1 - x0) / 2 * S + 30), y: -1,
  svg: `<g transform="scale(${S})"><g class="moving${cls}" style="--x0:${f1(x0)}px;--y0:${f1(y0)}px;--x1:${f1(x1)}px;--y1:${f1(y1)}px;--d:${f1(d)}s;--w:-${f1(w)}s">${art}</g></g>` });

// Where a bridge leaves the riverside street: a T-junction. The river wall and its kerb are cut open and
// curve round both corners into the bridge's parapets, the street's asphalt runs on into the deck, and a
// give-way line crosses the mouth. x = where the deck's back corner stands (its far kerb meets the road at x - 4,
// its near kerb at x + 69); a footbridge gets paving and a crossing instead.
function mouth(x, foot) {
  const e = EMB + 56, xl = x - 4, xr = x + 69.3, fill = foot ? '#DDD3C2' : '#948D88';
  const curve = dy => `M${f1(xl - 34)} ${e + dy}Q${f1(xl - 2)} ${e + dy} ${f1(xl - 18)} ${e + 9 + dy}L${f1(xl - 62)} ${e + 31 + dy}`, curveR = dy => `M${f1(xr + 26)} ${e + dy}Q${f1(xr + 2)} ${e + dy} ${f1(xr - 16)} ${e + 8 + dy}L${f1(xr - 62)} ${e + 31 + dy}`;
  const body = dy => `M${f1(xl - 34)} ${e + dy}Q${f1(xl - 2)} ${e + dy} ${f1(xl - 18)} ${e + 9 + dy}L${f1(xl - 62)} ${e + 31 + dy}L${f1(xr - 62)} ${e + 31 + dy}L${f1(xr - 16)} ${e + 8 + dy}Q${f1(xr + 2)} ${e + dy} ${f1(xr + 26)} ${e + dy}z`;
  let s = `<path d="${body(14)}" fill="#8F8272"/><path d="${body(0)}V${e - 4}H${f1(xl - 34)}z" fill="${fill}"/>`;
  s += `<path d="${curve(0)}${curveR(0)}" fill="none" stroke="#C9B9A2" stroke-width="5" stroke-linecap="round"/>`;
  s += foot ? `<path d="M${f1(xl + 6)} ${e - 30}V${e - 4}M${f1(xl + 18)} ${e - 30}V${e - 4}M${f1(xl + 30)} ${e - 30}V${e - 4}M${f1(xl + 42)} ${e - 30}V${e - 4}M${f1(xl + 54)} ${e - 30}V${e - 4}" stroke="#F3EBDD" stroke-width="6" opacity=".8"/>`
    : `<path d="M${f1(xl - 6)} ${e + 3}H${f1(xr - 4)}" stroke="#F3EBDD" stroke-width="2.4" stroke-dasharray="7 5" opacity=".75"/>`;
  return `<g transform="scale(${S})">${s}</g>`;
}

/* ------------------------------- items ------------------------------- */
export function cityItems(stage = 0, built, o = {}) {
  const n = clampN(stage, built), st = n / 10, out = [];
  for (const b of BLOCKS) {
    if (b.type === 'fixed') {
      const f = b.fix, on = n >= f.at, v = hash(b.r + 5, b.k, 3) % 6;
      out.push({ x: f1(b.x * S), r: 150, y: f1((b.y + 100) * S), ...(on ? { is: f.id } : {}), svg: on ? tileSvg(f.id, f.fn, b.x, b.y, f.kind === 'landmark' ? 1.14 : 1) : tileSvg('md' + v, () => meadow(v), b.x, b.y) });
    } else if (b.type === 'plots') {
      for (const t of tilesOf(b)) if (!b.lots.has(t.n)) { const v = hash(b.r + 9, b.k, t.n) % 6; out.push({ x: f1(t.x * S), r: 75, y: f1((t.y + 50) * S), svg: tileSvg('pk' + v, () => pocket(v), t.x, t.y) }); }
    } else if (b.type === 'back') {
      for (const t of tilesOf(b)) {
        const h = hash(b.r + 5, b.k, t.n), v = h % 7, off = (h >>> 3) % 7;
        let d = st < off ? 0 : Math.min(h % 3 === 0 ? 3 : 2, 1 + Math.floor((st - off) / 2.5));
        if (b.k % 5 === 3) d = 0;
        if (st >= 9 && h % 11 === 0 && d) d = 4;
        // two homes in three are one of the Victorian pieces, so the back of the town is as mixed as its streets
        const pc = (h >>> 8) % 9, mixed = (d === 2 || d === 3) && (h >>> 6) % 3 !== 0;
        out.push({ x: f1(t.x * S), r: 75, y: f1((t.y + 50) * S), svg: mixed ? tileSvg('vp' + pc + '-' + v, () => vicPiece(pc, v), t.x, t.y) : tileSvg('rs' + d + v, () => res(d, v), t.x, t.y) });
      }
    }
  }
  // the riverside: every gap of the last row is a small wood
  for (let k = 0; k < COLS; k++) {
    const x = XO + (2 * k + 1) * 250, y = YO + 375, rw = rng(500 + k), ts = [];
    for (let i = 0; i < 15; i++) { const ty = y + 16 + rw() * 78, hw = (ty - y) * 2 - 14; ts.push([x + (rw() * 2 - 1) * Math.max(4, hw), ty, Math.floor(rw() * 5), 0.75 + rw() * 0.4]); }
    ts.sort((a, b) => a[1] - b[1]);
    out.push({ x: f1(x * S), r: 135, y: f1((y + 96) * S), svg: `<g transform="scale(${S})">${ts.map(([tx, ty, q, z]) => `<use href="#cqw${q}" transform="translate(${f1(tx)} ${f1(ty)}) scale(${f1(z)})"/>`).join('')}</g>` });
  }
  // the bridges, once their landmark stands (the road of each deck starts on the embankment road's river edge, on its street's line), and her ship when she owns it
  for (const sp of SPANS) if (n >= sp.at) { const y = EMB + 54 + sp.zt * 7.5, x = sp.v - 2 * (EMB + 54) - 18; out.push({ x: f1(x * S), r: 80, y: 90000, svg: mouth(x, sp.id === 'millennium') }, { x: f1((x - 170) * S), r: 150, y: 100000, is: sp.id, svg: tileSvg(sp.id, sp.fn, x, y) }); }   // the junction lies under the buses and trams, the bridge stands in front of them
  if (o.ship) out.push({ x: f1(SHIP.x * S), r: 90, y: 90001, is: 'ship', svg: `<g class="cq-bob" style="transform-origin:${f1(SHIP.x * S)}px ${f1(SHIP.y * S)}px">${tileSvg('ship', riverShip, SHIP.x, SHIP.y, 1)}</g>` });

  // the woods along the top, over the cars that come out of them
  for (const gx of GAPS) {
    const rw = rng(gx), ts = [];
    for (let i = 0; i < 26; i++) { const y = HZ + 4 + rw() * 84 * (i < 9 ? 0.2 : 1), hw = y < 244 ? 262 : 34 + (336 - y) * 2.45; ts.push([gx + (rw() * 2 - 1) * (hw - 14), y, Math.floor(rw() * 5), 0.8 + rw() * 0.4]); }
    ts.sort((a, b) => a[1] - b[1]);
    out.push({ x: f1(gx * S), r: 165, y: 0, svg: `<g transform="scale(${S})">${ts.map(([x, y, k, z]) => `<use href="#cqw${k}" transform="translate(${f1(x)} ${f1(y)}) scale(${f1(z)})"/>`).join('')}</g>` });
  }

  ENDS.forEach((e, i) => {
    const rw = rng(77 + i), x0 = i ? RX0 - 240 : 0, x1 = i ? WI : LX1 + 210, ts = [];
    for (let k = 0; k < 400 && ts.length < 95; k++) { const x = x0 + rw() * (x1 - x0), y = HZ + 6 + rw() * (EB - HZ - 22); if (inside(e, x, y) && inside(e, x + (i ? -26 : 26), y) && inside(e, x, y + 12)) ts.push([x, y, Math.floor(rw() * 5), 0.85 + rw() * 0.5]); }
    ts.sort((a, b) => a[1] - b[1]);
    out.push({ x: f1((x0 + x1) / 2 * S), r: f1((x1 - x0) / 2 * S + 20), y: 0, svg: `<g transform="scale(${S})">${ts.map(([x, y, k, z]) => `<use href="#cqw${k}" transform="translate(${f1(x)} ${f1(y)}) scale(${f1(z)})"/>`).join('')}</g>` });
  });

  // street life, under every building: cars, cabs, buses and bicycles on the streets, people on the pavements
  const r = rng(20261222), y0 = HZ + 14, y1 = EMB - 12;
  const la = [...new Set(BLOCKS.map(b => b.x - 25 + 2 * (b.y - 12.5)))].sort((a, b) => a - b), lb = [...new Set(BLOCKS.map(b => b.x + 25 - 2 * (b.y - 12.5)))].sort((a, b) => a - b);
  const nveh = Math.round(16 + n * 0.45), nbike = Math.round(4 + n / 10);
  for (let i = 0; i < nveh + nbike; i++) {
    const X = r() < 0.5, lines = X ? la : lb, v = lines[Math.floor(r() * lines.length)], up = r() < 0.5, side = (up ? -1 : 1) * 15, bike = i >= nveh;
    const kind = bike ? 'bike' : i % 9 === 4 ? 'bus' : i % 3 === 1 ? 'cab' : 'car', d = (bike ? 95 : kind === 'bus' ? 62 : 40) + r() * 14;
    const art = bike ? rider(COATS[i % 8]) : vehicle(kind, X ? 'x' : 'y', kind === 'bus' ? '#C4453C' : kind === 'cab' ? '#2B3034' : CARC[i % CARC.length]);
    const xa = X ? v + side - 2 * y0 : v + side + 2 * y0, xb = X ? v + side - 2 * y1 : v + side + 2 * y1, w = r() * d;
    out.push(up ? go(xb, y1, xa, y0, d, w, art) : go(xa, y0, xb, y1, d, w, art));
  }
  const alive = BLOCKS.filter(b => b.type === 'plots' || b.type === 'mansion' || (b.fix && n >= b.fix.at));
  const nwalk = Math.round(24 + n * 0.9);
  for (let i = 0; i < nwalk; i++) {
    const b = alive[Math.floor(r() * alive.length)], e = Math.floor(r() * 4), cx = b.x, cy = b.y + 100;
    const c = [[cx, cy - 106], [cx + 212, cy], [cx, cy + 106], [cx - 212, cy]], p = c[e], q = c[(e + 1) % 4], t0 = 0.16 + r() * 0.3, t1 = t0 + 0.25 + r() * 0.28, d = 16 + r() * 16;
    out.push(go(p[0] + (q[0] - p[0]) * t0, p[1] + (q[1] - p[1]) * t0, p[0] + (q[0] - p[0]) * t1, p[1] + (q[1] - p[1]) * t1, d, r() * d, walker(COATS[i % 8], i % 3 ? '#4A3B36' : '#8E6A4C'), ' back'));
  }

  // the embankment: bus, tram, people
  let e = '';
  const bus = `<ellipse cx="-8" cy="1" rx="50" ry="5" fill="${UMBER}" opacity=".2"/><rect x="-46" y="-50" width="92" height="46" rx="6" fill="#C4453C"/><rect x="-46" y="-50" width="30" height="46" rx="6" fill="#A8362F"/><rect x="-40" y="-44" width="80" height="12" rx="2" fill="#F6E7D0" opacity=".9"/><rect x="-40" y="-26" width="64" height="12" rx="2" fill="#F6E7D0" opacity=".9"/><rect x="28" y="-26" width="12" height="20" fill="#8F2E28"/><circle cx="-26" cy="-3" r="6" fill="#2B3A3D"/><circle cx="26" cy="-3" r="6" fill="#2B3A3D"/>`;
  const tram = `<ellipse cx="-8" cy="1" rx="90" ry="5" fill="${UMBER}" opacity=".2"/><path d="M-10 -46l10 -12l10 12" stroke="#2B3A3D" stroke-width="1.6" fill="none"/><rect x="-84" y="-44" width="168" height="38" rx="9" fill="#E4D0B2"/><rect x="-84" y="-20" width="168" height="14" rx="6" fill="#3F8F91"/><path d="M-74 -38h30v14h-30zM-38 -38h30v14h-30zM8 -38h30v14h-30zM44 -38h30v14h-30z" fill="#9CC3CC"/><rect x="-4" y="-40" width="8" height="32" fill="#CDB9A6"/><circle cx="-50" cy="-4" r="5" fill="#2B3A3D"/><circle cx="50" cy="-4" r="5" fill="#2B3A3D"/>`;
  const run = (art, y, d, w, back) => `<g class="moving" style="--x0:${back ? WI + 200 : -200}px;--y0:${y}px;--x1:${back ? -200 : WI + 200}px;--y1:${y}px;--d:${d}s;--w:-${w}s"><g transform="scale(1.35)">${art}</g></g>`;
  const nbus = n >= 60 ? 4 : n >= 20 ? 3 : 2, ntram = n >= 90 ? 4 : n >= 30 ? 2 : 0;
  const r2 = rng(4242), np = Math.round(14 + n * 0.4);
  for (let i = 0; i < np; i++) {
    const x = r2() * WI, y = EMB + 2 + r2() * 14, d = 14 + r2() * 16, span = 60 + r2() * 120, it = go(x, y, x + span, y, d, r2() * d, walker(COATS[i % 8], i % 3 ? '#4A3B36' : '#8E6A4C'), ' back');
    it.y = 99998; out.push(it);
  }
  for (let i = 0; i < nbus; i++) e += run(bus, EMB + 40, 210, f1(210 * (i + 0.2) / nbus), true);
  for (let i = 0; i < ntram; i++) e += run(tram, EMB + 56, 260, f1(260 * (i + 0.5) / ntram), false);
  out.push({ y: 99999, svg: `<g class="city-embankment" transform="scale(${S})">${e}</g>` });
  return out;
}
