// Her own house (five stages), the far town behind the plots (thirteen
// stages, from forest to city) and the river.
import {
  M, G, bl, box, cyl, cone, dome, flat, beds, tree, bush, stack, flag, steps, portico, cols, fence, strip, band, winsL, onL, onT, rect, roofY, shade,
} from './kit.js';

/* ------------------------------ mansion ------------------------------ */
const BLUSH = '#F7CBC3', ROSE = '#E7A3A0', MINT = '#BFE0D6', CREAM = '#FBF3E6';
const door = (x, yf, w = 1, h = 1.8, col = '#7FB3A6') => onL(x, yf, 0, rect(0, 0, w, h, col, ' rx=".1"') + `<path d="M0 ${h}a${w / 2} ${w / 2} 0 0 1 ${w} 0z" fill="#fff"/><circle cx="${w * 0.78}" cy="${h * 0.5}" r=".1" fill="${M.gold}"/>`);
const fountain = (x, y) => G(cyl(x, y, 0, 1.3, 0.4, M.stone, { top: M.water }), cyl(x, y, 0.4, 0.2, 1, M.stone), cyl(x, y, 1.4, 0.6, 0.15, M.stone, { top: M.water }));
const topiary = (x, y, s = 0.6) => G(cyl(x, y, 0, 0.35, 0.5, ROSE), bush(x, y, s, M.leafD, 0.5));
export const MANSION = [
  // 0 a small cottage with a garden
  () => [flat(1, 1, 10, 10, M.grass), G(bl(3.4, 3, 5, 4, 2.8, CREAM, { fl: 1, per: 3, roof: 'x', r: 2.2, rc: ROSE }), stack(4.4, 4.6, 4.4, 0.5, 1.4, CREAM), door(5.5, 7, 0.9, 1.6)), beds(1.6, 8.4, 3, 1.6, 1, ROSE), beds(7.6, 8.4, 3, 1.6, 1, M.leaf), tree(1.8, 4, 1.1), flat(5.4, 7, 1.2, 4, M.path)],
  // 1 a town house with a bay window
  () => [flat(1, 1, 10, 10, M.grass), G(bl(3, 2.6, 6, 4.6, 5, BLUSH, { fl: 2, per: 4, ws: 'tall', roof: 'x', r: 2.2, rc: M.slate, base: CREAM }), stack(4, 4.6, 6.2, 0.5, 1.6, BLUSH), stack(8, 4.6, 6.2, 0.5, 1.6, BLUSH), door(5.5, 7.2, 1, 1.8)),
    G(cyl(4, 7.4, 0, 0.9, 2.4, CREAM, { ring: 1, rc: M.glassD, rw: 2.6, top: MINT })), steps(5.3, 7.2, 1.4, 2), tree(1.6, 4.4, 1.2), topiary(2.4, 9.4), topiary(9.6, 9.4), fence(1, 8.4, 10, 2.6, '#FFFFFF'), flat(5.4, 7.8, 1.2, 3.2, M.path)],
  // 2 a villa with a porch and two wings
  () => [flat(0.6, 0.6, 10.8, 10.8, M.grass), bl(1, 3, 2.6, 4, 3.6, CREAM, { fl: 2, per: 2, ws: 'tall', roof: 'hip', r: 1.4, rc: ROSE }), G(bl(3.6, 2.4, 4.8, 5, 5.6, BLUSH, { fl: 2, per: 3, ws: 'tall', roof: 'hip', r: 2.2, rc: ROSE, base: CREAM }), door(5.5, 7.4, 1, 2)), bl(8.4, 3, 2.6, 4, 3.6, CREAM, { fl: 2, per: 2, ws: 'tall', roof: 'hip', r: 1.4, rc: ROSE }),
    portico(4.4, 7.4, 0.3, 3.2, 3, 3, '#FFFFFF'), steps(4.4, 8.6, 3.2, 2), topiary(2, 9), topiary(10, 9), tree(1.4, 10.6, 0.9), tree(10.8, 10.6, 0.9), flat(5.4, 9.2, 1.2, 2.2, M.path)],
  // 3 a manor with a tower and a fountain
  () => [flat(0.6, 0.6, 10.8, 10.8, M.grass), bl(1, 2.6, 3, 4.4, 4.6, CREAM, { fl: 2, per: 2, ws: 'tall', roof: 'hip', r: 1.6, rc: M.slate }), G(bl(4, 2, 4, 5, 6.4, BLUSH, { fl: 3, per: 3, ws: 'tall', roof: 'hip', r: 2.2, rc: M.slate, base: CREAM }), door(5.5, 7, 1, 2)), bl(8, 2.6, 3, 4.4, 4.6, CREAM, { fl: 2, per: 2, ws: 'tall', roof: 'hip', r: 1.6, rc: M.slate }),
    G(cyl(1.6, 7, 0, 0.8, 6.4, BLUSH, { ring: 2, rc: '#fff', rw: 1 }), cone(1.6, 7, 6.4, 0.95, 2, M.slate)), G(cyl(10.4, 7, 0, 0.8, 6.4, BLUSH, { ring: 2, rc: '#fff', rw: 1 }), cone(10.4, 7, 6.4, 0.95, 2, M.slate), flag(10.4, 7, 8.4, ROSE, 1.8)),
    portico(4.6, 7, 0.3, 2.8, 3.4, 3, '#FFFFFF'), steps(4.6, 8.2, 2.8, 2), fountain(6, 10), topiary(3, 9.6), topiary(9, 9.6)],
  // 4 the grand house: dome, wings, fountain, clipped garden
  () => [flat(0.4, 0.4, 11.2, 11.2, M.grass), bl(0.8, 2.6, 3.2, 3.6, 5.4, CREAM, { fl: 3, per: 2, ws: 'tall', roof: 'hip', r: 1.6, rc: M.navy }), G(bl(4, 1.6, 4, 5, 7.4, BLUSH, { fl: 3, per: 3, ws: 'tall', base: CREAM }), box(3.8, 1.4, 7.4, 4.4, 5.4, 0.4, CREAM), cyl(6, 4.1, 7.8, 1.5, 1.2, CREAM, { ring: 1, rc: M.glassD, rw: 1.6 }), dome(6, 4.1, 9, 1.6, MINT, 1.2), cyl(6, 4.1, 11.3, 0.25, 0.6, M.gold), flag(6, 4.1, 11.9, ROSE, 2), door(5.5, 6.6, 1, 2.2)),
    bl(8, 2.6, 3.2, 3.6, 5.4, CREAM, { fl: 3, per: 2, ws: 'tall', roof: 'hip', r: 1.6, rc: M.navy }), bl(0.8, 6.2, 2.2, 2.6, 3.4, BLUSH, { fl: 2, per: 1, ws: 'arch', roof: 'hip', r: 1.2, rc: M.navy }), bl(9, 6.2, 2.2, 2.6, 3.4, BLUSH, { fl: 2, per: 1, ws: 'arch', roof: 'hip', r: 1.2, rc: M.navy }),
    portico(4.2, 6.6, 0.3, 3.6, 4.4, 4, '#FFFFFF'), steps(4.2, 7.8, 3.6, 3), fountain(6, 10.2), topiary(3.6, 9.2), topiary(8.4, 9.2), topiary(3.6, 10.8, 0.5), topiary(8.4, 10.8, 0.5), beds(0.8, 9.4, 2, 1.8, 2, ROSE), beds(9.2, 9.4, 2, 1.8, 2, ROSE)],
];
void beds; void cols; void strip; void band; void winsL; void onT; void roofY; void shade; void fence;

/* ------------------------------ backdrop ------------------------------ */
// A 390 x 300 box, horizon near y 200. Everything has a fixed place and a
// stage at which it appears (and trees a stage at which they give way), so
// the town grows without jumping about.
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const f1 = n => Math.round(n * 10) / 10;
const HZ = 200;
const SKY = [['#DCEEEB', '#F8F4F1'], ['#DCEEEB', '#F8F4F1'], ['#DDEDEE', '#F9F1EC'], ['#DDEBF0', '#FAEFE9'], ['#D9E8F1', '#FBECE6'], ['#D5E4F2', '#FCE9E3']];

export function tree2(x, y, s, far, pine) {
  const c = far ? '#B7D0B4' : '#8FB58A', c2 = far ? '#C6DBC2' : '#A6C79F';
  if (pine) return `<path d="M${f1(x - 5 * s)} ${f1(y)}L${f1(x)} ${f1(y - 20 * s)}L${f1(x + 5 * s)} ${f1(y)}z" fill="${far ? '#A9C6AE' : '#6E9C7E'}"/><path d="M${f1(x - 3.6 * s)} ${f1(y - 8 * s)}L${f1(x)} ${f1(y - 24 * s)}L${f1(x + 3.6 * s)} ${f1(y - 8 * s)}z" fill="${far ? '#B5CFB8' : '#7FAA8B'}"/>`;
  return `<rect x="${f1(x - 0.8 * s)}" y="${f1(y - 8 * s)}" width="${f1(1.6 * s)}" height="${f1(8 * s)}" fill="#8E6A4C"/><circle cx="${f1(x)}" cy="${f1(y - 12 * s)}" r="${f1(6.5 * s)}" fill="${c}"/><circle cx="${f1(x - 2 * s)}" cy="${f1(y - 14 * s)}" r="${f1(3 * s)}" fill="${c2}"/>`;
}
export function house2(x, y, w, h, wall, roof) {
  return `<rect x="${f1(x)}" y="${f1(y - h)}" width="${f1(w)}" height="${f1(h)}" fill="${wall}"/><path d="M${f1(x - 1.5)} ${f1(y - h)}L${f1(x + w / 2)} ${f1(y - h - w * 0.42)}L${f1(x + w + 1.5)} ${f1(y - h)}z" fill="${roof}"/><rect x="${f1(x + w * 0.2)}" y="${f1(y - h * 0.7)}" width="${f1(w * 0.2)}" height="${f1(h * 0.3)}" fill="#fff" opacity=".8"/><rect x="${f1(x + w * 0.6)}" y="${f1(y - h * 0.7)}" width="${f1(w * 0.2)}" height="${f1(h * 0.3)}" fill="#fff" opacity=".8"/>`;
}
export function block2(x, y, w, h, col, glass) {
  let s = `<rect x="${f1(x)}" y="${f1(y - h)}" width="${f1(w)}" height="${f1(h)}" fill="${col}"/><rect x="${f1(x + w * 0.72)}" y="${f1(y - h)}" width="${f1(w * 0.28)}" height="${f1(h)}" fill="#000" opacity=".06"/>`;
  let d = '';
  const rows = Math.floor(h / 7), cs = Math.max(2, Math.floor(w / 6));
  if (glass) { for (let r = 1; r <= rows; r++) d += `M${f1(x)} ${f1(y - r * 7)}h${f1(w)}`; for (let c = 1; c < cs; c++) d += `M${f1(x + c * w / cs)} ${f1(y - h)}v${f1(h)}`; return s + `<path d="${d}" stroke="#fff" stroke-width=".6" opacity=".6" fill="none"/>`; }
  for (let r = 0; r < rows; r++) for (let c = 0; c < cs; c++) d += `M${f1(x + (c + 0.25) * w / cs)} ${f1(y - h + 3 + r * 7)}h${f1(w / cs * 0.5)}v3.4h${f1(-w / cs * 0.5)}z`;
  return s + `<path d="${d}" fill="#fff" opacity=".7"/>`;
}
let TOWN = null;
function town() {
  if (TOWN) return TOWN;
  const r = rng(20261222), it = [];
  // trees: thick at first, thinning as the town comes (but a park always stays)
  for (let i = 0; i < 70; i++) { const x = r() * 390, row = Math.floor(r() * 3); it.push({ t: 'tree', x, y: HZ - 6 + row * 5 + r() * 3, s: 0.7 + row * 0.18 + r() * 0.25, far: row === 0, pine: r() < 0.4, from: 0, until: i < 16 ? 99 : 1 + Math.floor(r() * 9), z: row }); }
  // near trees down the two sides, below the horizon
  for (let i = 0; i < 16; i++) { const left = i % 2 === 0, x = left ? r() * 60 : 330 + r() * 60, y = 215 + r() * 70; it.push({ t: 'tree', x, y, s: 1 + r() * 0.5, pine: r() < 0.3, from: 0, until: i < 8 ? 99 : 4 + Math.floor(r() * 8), z: 10 + y / 100 }); }
  const walls = ['#F6F1EA', '#F1E6D4', '#F7CBC3', '#E3DACB', '#D29A84'], roofs = ['#C9776A', '#77848C', '#B9806E', '#4D6278'];
  for (let i = 0; i < 16; i++) { const x = 8 + ((i * 53) % 370) + r() * 8; it.push({ t: 'house', x, y: HZ + 2 + r() * 4, w: 13 + r() * 6, h: 9 + r() * 5, wall: walls[i % 5], roof: roofs[i % 4], from: 2 + Math.floor(i / 2.4), until: i % 3 === 0 ? 99 : 9 + (i % 4), z: 4 }); }
  const cols2 = ['#E3DACB', '#D8D4CC', '#E6EDEE', '#D29A84', '#CFE5DA', '#F1E6D4'];
  for (let i = 0; i < 14; i++) { const x = 4 + ((i * 97) % 372); it.push({ t: 'block', x, y: HZ + 1, w: 16 + r() * 10, h: 22 + r() * 22, col: cols2[i % 6], from: 5 + Math.floor(i / 2), z: 3 }); }
  const glass = ['#BFDDE2', '#A9CFE0', '#C9D5DA', '#B7CDE0', '#D5E4F2'];
  for (let i = 0; i < 12; i++) { const x = 10 + ((i * 131 + 40) % 360); it.push({ t: 'tower', x, y: HZ, w: 14 + r() * 9, h: 55 + r() * 40 + i * 6, col: glass[i % 5], from: 8 + Math.floor(i / 2.6), z: 2 }); }
  it.push({ t: 'spire', x: 118, from: 3, z: 3.5 }, { t: 'chimney', x: 286, from: 5, until: 10, z: 2.5 }, { t: 'crane', x: 232, from: 8, z: 2.6 }, { t: 'wheel', x: 60, from: 9, z: 2.4 }, { t: 'shard', x: 320, from: 12, z: 1.9 }, { t: 'hut', x: 300, from: 1, until: 3, z: 4 }, { t: 'bench', x: 96, from: 1, until: 6, z: 6 });
  TOWN = it.sort((a, b) => a.z - b.z);
  return TOWN;
}
export function backdrop(stage = 0) {
  const st = Math.max(0, Math.min(12, Math.round(stage) || 0));
  const sky = SKY[Math.min(5, Math.floor(st / 2.4))], id = 'bdsky' + st;
  let s = `<g class="backdrop" data-stage="${st}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs><rect width="390" height="${HZ + 4}" fill="url(#${id})"/>`;
  s += `<circle cx="318" cy="52" r="20" fill="#FFF3D6" opacity=".9"/>`;
  s += `<g fill="#fff" opacity=".85"><ellipse cx="80" cy="50" rx="30" ry="9"/><ellipse cx="100" cy="43" rx="18" ry="9"/><ellipse cx="238" cy="88" rx="24" ry="7"/><ellipse cx="252" cy="82" rx="14" ry="7"/></g>`;
  // far hills fade as the skyline rises
  const hillOp = Math.max(0.35, 1 - st * 0.05);
  s += `<path d="M0 ${HZ}V158Q50 120 104 150T212 140T318 128T390 150V${HZ}z" fill="#CFE0D3" opacity="${hillOp}"/><path d="M0 ${HZ}V176Q70 150 140 172T280 160T390 172V${HZ}z" fill="#C3D9BF" opacity="${hillOp}"/>`;
  // the ground the plots stand on
  const g = st < 3 ? '#CFE0C3' : st < 7 ? '#D3E1C9' : st < 10 ? '#D9E2D0' : '#DDE3D6';
  s += `<rect y="${HZ}" width="390" height="${300 - HZ}" fill="${g}"/>`;
  if (st >= 4) s += `<path d="M0 ${HZ + 10}H390" stroke="#EDE6DA" stroke-width="${st >= 8 ? 7 : 4}"/>` + (st >= 8 ? `<path d="M0 ${HZ + 10}H390" stroke="#fff" stroke-width=".8" stroke-dasharray="6 6"/>` : '');
  for (const o of town()) {
    if (st < o.from || (o.until !== undefined && st >= o.until)) continue;
    if (o.t === 'tree') s += tree2(o.x, o.y, o.s, o.far, o.pine);
    else if (o.t === 'house') s += house2(o.x, o.y, o.w, o.h, o.wall, o.roof);
    else if (o.t === 'block') s += block2(o.x, o.y, o.w, o.h, o.col, false);
    else if (o.t === 'tower') s += block2(o.x, o.y, o.w, Math.min(o.h, 40 + (st - o.from + 1) * 28), o.col, true);
    else if (o.t === 'spire') s += `<rect x="${o.x}" y="${HZ - 26}" width="9" height="28" fill="#E3DACB"/><path d="M${o.x - 1} ${HZ - 26}l5.5 -20l5.5 20z" fill="#77848C"/><circle cx="${o.x + 4.5}" cy="${HZ - 18}" r="2.2" fill="#fff"/>`;
    else if (o.t === 'chimney') s += `<path d="M${o.x} ${HZ}l1.5 -44h5l1.5 44z" fill="#B9806E"/><g fill="#fff" opacity=".8"><circle cx="${o.x + 8}" cy="${HZ - 50}" r="4"/><circle cx="${o.x + 15}" cy="${HZ - 57}" r="5.5"/><circle cx="${o.x + 24}" cy="${HZ - 62}" r="4"/></g>`;
    else if (o.t === 'crane') s += `<path d="M${o.x} ${HZ}v-96M${o.x - 14} ${HZ - 90}h52M${o.x} ${HZ - 96}l18 6M${o.x + 30} ${HZ - 90}v16" stroke="#D6A84E" stroke-width="2" fill="none"/><rect x="${o.x + 27}" y="${HZ - 74}" width="6" height="5" fill="#8E6A4C"/>`;
    else if (o.t === 'wheel') s += `<g stroke="#D98A8A" fill="none"><circle cx="${o.x}" cy="${HZ - 34}" r="26" stroke-width="2"/><path d="M${o.x - 26} ${HZ - 34}h52M${o.x} ${HZ - 60}v52M${o.x - 18} ${HZ - 52}l36 36M${o.x + 18} ${HZ - 52}l-36 36" stroke-width=".8"/><path d="M${o.x} ${HZ - 34}l-9 34M${o.x} ${HZ - 34}l9 34" stroke-width="2"/></g>`;
    else if (o.t === 'shard') s += `<path d="M${o.x} ${HZ}l9 -150l5 -8l4 8l10 150z" fill="#C9DCE8"/><path d="M${o.x + 14} ${HZ - 158}l4 8l10 150h-10z" fill="#000" opacity=".07"/>`;
    else if (o.t === 'hut') s += house2(o.x, HZ + 4, 14, 8, '#B98A62', '#8E6A4C');
    else if (o.t === 'bench') s += `<path d="M${o.x} ${HZ + 14}h12M${o.x + 1} ${HZ + 14}v4M${o.x + 11} ${HZ + 14}v4M${o.x} ${HZ + 10}h12" stroke="#8E6A4C" stroke-width="1.6"/>`;
  }
  // soft haze where the ground meets the plots
  return s + `</g>`;
}

/* ------------------------------- river ------------------------------- */
// A 390 x 200 box. The river crosses it on the same slant as the plots'
// lower left edge, the way the sketch has it. Waves drift slowly; add
// class "still" on a parent and CSS can stop them.
export function river(o = {}) {
  const boat = o.boat !== false;
  let s = `<g class="river">`;
  s += `<path d="M-10 36L400 176V246H-10z" fill="#DCCFB6" opacity=".7"/>`;                     // far bank shadow
  s += `<path d="M-10 30L400 170V250L-10 110z" fill="#A9CFE0"/>`;
  s += `<path d="M-10 30L400 170V178L-10 38z" fill="#93BFD3" opacity=".7"/>`;
  s += `<path d="M-10 104L400 244V250L-10 110z" fill="#BFDDE9"/>`;
  const waves = [[30, 70], [120, 92], [96, 122], [210, 132], [190, 166], [290, 170], [300, 204], [356, 196], [20, 96], [250, 150]];
  s += `<g stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".75">` + waves.map(([x, y], i) => `<path d="M${x} ${y}l${14 + (i % 3) * 6} ${f1((14 + (i % 3) * 6) * 0.34)}"><animateTransform attributeName="transform" type="translate" values="0 0;${10 + (i % 3) * 4} ${f1((10 + (i % 3) * 4) * 0.34)};0 0" dur="${5 + (i % 4)}s" repeatCount="indefinite"/></path>`).join('') + `</g>`;
  if (boat) s += `<g><path d="M140 118l34 11.6l-6 7l-24 -8.2z" fill="#B98A62"/><path d="M157 124v-26" stroke="#8E6A4C" stroke-width="1.4"/><path d="M158 99l15 22l-15 -1z" fill="#FBF7F0"/><animateTransform attributeName="transform" type="translate" values="0 0;40 13.6;0 0" dur="38s" repeatCount="indefinite"/></g>`;
  s += `<path d="M-10 110L400 250V262L-10 122z" fill="#C3D3B8"/>`;                             // near bank edge
  return s + `</g>`;
}
