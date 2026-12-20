// The campus, drawn as an isometric SVG from simple blocks.
//
// Every building has five stages. Each stage is a list of parts in the
// building's own 14 x 14 plot. These are placeholder drawings: each stage is
// also an art brief (see `look` in content/pillars.js and docs/design-0.3.md),
// and a final sprite can replace any stage one for one.
import { PILLARS } from '../content/pillars.js';

const U = 5;                 // pixels per campus unit
const C30 = 0.866;
const PLOT = 14, GAP = 2, GRID = 3, SIZE = GRID * PLOT + (GRID + 1) * GAP; // 50
const TOP = 15;              // tallest thing, in units, for the viewBox

// Where each building sits on the 3 x 3 grid. The middle is the quad.
export const LAYOUT = {
  garden: [0, 0], clinic: [1, 0], school: [2, 0],
  qc: [0, 1], value: [2, 1],
  plant: [0, 2], depot: [1, 2], apotek: [2, 2],
};

const P = (x, y, z = 0) => [(x - y) * C30 * U, (x + y) * 0.5 * U - z * U];
const pts = arr => arr.map(([x, y, z]) => P(x, y, z).map(v => v.toFixed(1)).join(',')).join(' ');
const poly = (arr, fill, extra = '') => `<polygon points="${pts(arr)}" fill="${fill}"${extra}/>`;

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = c => Math.max(0, Math.min(255, Math.round(c * k)));
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(f).map(v => v.toString(16).padStart(2, '0')).join('');
}

/* ---------- primitives (each returns an SVG string) ---------- */
function box(x, y, z, w, d, h, col, o = {}) {
  const top = o.top || shade(col, 1.12), L = shade(col, 0.96), R = shade(col, 0.8);
  const st = o.stroke ? ` stroke="${o.stroke}" stroke-width=".6"` : '';
  let s = poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], R, st)
    + poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], L, st);
  if (!o.noTop) s += poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], top, st);
  return s;
}
// Windows on the front-left face (y + d) and the front-right face (x + w).
function winL(x, y, z, w, d, h, floors, per, col = '#F8F4F1', op = 0.85) {
  let s = '';
  const fh = h / floors, ww = Math.min(1.4, (w / per) * 0.55);
  for (let f = 0; f < floors; f++) for (let i = 0; i < per; i++) {
    const u = x + (i + 0.5) * w / per, v0 = z + f * fh + fh * 0.3, v1 = v0 + fh * 0.45;
    s += poly([[u - ww / 2, y + d, v0], [u + ww / 2, y + d, v0], [u + ww / 2, y + d, v1], [u - ww / 2, y + d, v1]], col, ` opacity="${op}"`);
  }
  return s;
}
function winR(x, y, z, w, d, h, floors, per, col = '#F8F4F1', op = 0.7) {
  let s = '';
  const fh = h / floors, ww = Math.min(1.4, (d / per) * 0.55);
  for (let f = 0; f < floors; f++) for (let i = 0; i < per; i++) {
    const u = y + (i + 0.5) * d / per, v0 = z + f * fh + fh * 0.3, v1 = v0 + fh * 0.45;
    s += poly([[x + w, u - ww / 2, v0], [x + w, u + ww / 2, v0], [x + w, u + ww / 2, v1], [x + w, u - ww / 2, v1]], col, ` opacity="${op}"`);
  }
  return s;
}
function door(x, y, z, w, d, at = 0.5, col = '#34474A') {
  const u = x + w * at;
  return poly([[u - 0.7, y + d, z], [u + 0.7, y + d, z], [u + 0.7, y + d, z + 1.8], [u - 0.7, y + d, z + 1.8]], col, ' opacity=".8"');
}
// Gable roof with its ridge along x (gable end shows on the right).
function roofX(x, y, z, w, d, r, col, wall) {
  return poly([[x, y, z], [x + w, y, z], [x + w, y + d / 2, z + r], [x, y + d / 2, z + r]], shade(col, 0.85))
    + poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d / 2, z + r], [x, y + d / 2, z + r]], col)
    + poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d / 2, z + r]], shade(wall, 0.8));
}
// Gable roof with its ridge along y (a pediment shows on the front-left).
function roofY(x, y, z, w, d, r, col, wall) {
  return poly([[x + w, y, z], [x + w, y + d, z], [x + w / 2, y + d, z + r], [x + w / 2, y, z + r]], shade(col, 0.8))
    + poly([[x, y + d, z], [x + w, y + d, z], [x + w / 2, y + d, z + r]], shade(wall, 1.0));
}
function pyramid(x, y, z, w, d, r, col) {
  const cx = x + w / 2, cy = y + d / 2;
  return poly([[x, y + d, z], [x + w, y + d, z], [cx, cy, z + r]], col)
    + poly([[x + w, y, z], [x + w, y + d, z], [cx, cy, z + r]], shade(col, 0.8));
}
function saw(x, y, z, w, d, n, r, col, wall) {
  let s = '';
  const t = w / n;
  for (let i = 0; i < n; i++) s += roofY(x + i * t, y, z, t, d, r, col, wall);
  return s;
}
function cyl(x, y, z, r, h, col) {
  const [cx, cy] = P(x, y, z), ty = cy - h * U, rx = r * U * 1.2247, ry = r * U * 0.7071;
  return `<path d="M${(cx - rx).toFixed(1)} ${ty.toFixed(1)}V${cy.toFixed(1)}A${rx.toFixed(1)} ${ry.toFixed(1)} 0 0 0 ${(cx + rx).toFixed(1)} ${cy.toFixed(1)}V${ty.toFixed(1)}z" fill="${shade(col, 0.88)}"/>`
    + `<ellipse cx="${cx.toFixed(1)}" cy="${ty.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${shade(col, 1.1)}"/>`;
}
function dome(x, y, z, r, col) {
  const [cx, cy] = P(x, y, z), rx = r * U * 1.2247;
  return `<path d="M${(cx - rx).toFixed(1)} ${cy.toFixed(1)}A${rx.toFixed(1)} ${(r * U * 1.1).toFixed(1)} 0 0 1 ${(cx + rx).toFixed(1)} ${cy.toFixed(1)}z" fill="${col}"/>`
    + `<path d="M${(cx - rx * 0.35).toFixed(1)} ${(cy - r * U * 0.8).toFixed(1)}a${(rx * 0.5).toFixed(1)} ${(r * U * 0.7).toFixed(1)} 0 0 1 ${(rx * 0.5).toFixed(1)} -1" stroke="#fff" stroke-width="1" fill="none" opacity=".45"/>`;
}
function tree(x, y, s = 1.4, col = '#7FA77F') {
  const [bx, by] = P(x, y, 0), [tx, ty] = P(x, y, s * 2);
  return `<line x1="${bx.toFixed(1)}" y1="${by.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="#7D6447" stroke-width="1.6"/>`
    + `<circle cx="${tx.toFixed(1)}" cy="${(ty - s * U * 0.3).toFixed(1)}" r="${(s * U * 0.95).toFixed(1)}" fill="${col}"/>`
    + `<circle cx="${(tx - s * U * 0.3).toFixed(1)}" cy="${(ty - s * U * 0.6).toFixed(1)}" r="${(s * U * 0.45).toFixed(1)}" fill="${shade(col, 1.18)}"/>`;
}
function beds(x, y, w, d, rows, col = '#8FB58A') {
  let s = box(x, y, 0, w, d, 0.35, '#9A7B5B');
  for (let i = 0; i < rows; i++) {
    const yy = y + (i + 0.5) * d / rows;
    for (let j = 0; j < Math.max(2, Math.round(w / 1.3)); j++) {
      const [px, py] = P(x + (j + 0.5) * w / Math.max(2, Math.round(w / 1.3)), yy, 0.6);
      s += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(U * 0.42).toFixed(1)}" fill="${j % 2 ? col : shade(col, 1.12)}"/>`;
    }
  }
  return s;
}
function glass(x, y, z, w, d, h, ridge = true) {
  const g = '#CFE4E6';
  let s = box(x, y, z, w, d, h, g, { stroke: '#F8F4F1' });
  for (let i = 1; i < w; i += 1.5) s += `<polyline points="${pts([[x + i, y + d, z], [x + i, y + d, z + h]])}" stroke="#fff" stroke-width=".7" fill="none"/>`;
  for (let i = 1; i < d; i += 1.5) s += `<polyline points="${pts([[x + w, y + i, z], [x + w, y + i, z + h]])}" stroke="#fff" stroke-width=".7" fill="none"/>`;
  if (ridge) s += roofX(x, y, z + h, w, d, Math.min(2.4, d * 0.4), '#DDEDEE', g);
  return s;
}
function cross(x, y, z, w, d, at, col = '#C0605A') {
  const u = x + w * at, s = 0.9;
  return poly([[u - s / 3, y + d, z - s], [u + s / 3, y + d, z - s], [u + s / 3, y + d, z + s], [u - s / 3, y + d, z + s]], col)
    + poly([[u - s, y + d, z - s / 3], [u + s, y + d, z - s / 3], [u + s, y + d, z + s / 3], [u - s, y + d, z + s / 3]], col);
}
function flag(x, y, z, col) {
  const [bx, by] = P(x, y, z), ty = by - 5 * U;
  return `<line x1="${bx.toFixed(1)}" y1="${by.toFixed(1)}" x2="${bx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="#6b7072" stroke-width="1"/><path d="M${bx.toFixed(1)} ${ty.toFixed(1)}l${(2.2 * U).toFixed(1)} ${(0.7 * U).toFixed(1)}l-${(2.2 * U).toFixed(1)} ${(0.7 * U).toFixed(1)}z" fill="${col}"/>`;
}
function van(x, y, col = '#F8F4F1') { return box(x, y, 0, 2.6, 1.3, 1.2, col) + box(x + 2.6, y, 0, 0.9, 1.3, 0.9, '#B2ABB4'); }
function pad(x, y, z, r) {
  const [cx, cy] = P(x, y, z);
  return `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${(r * U * 1.22).toFixed(1)}" ry="${(r * U * 0.7).toFixed(1)}" fill="#7B7F80"/><ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${(r * U * 0.9).toFixed(1)}" ry="${(r * U * 0.52).toFixed(1)}" fill="none" stroke="#F8F4F1" stroke-width="1"/><text x="${cx.toFixed(1)}" y="${(cy + 2.5).toFixed(1)}" font-size="7" font-weight="700" text-anchor="middle" fill="#F8F4F1">H</text>`;
}
function drone(x, y, z) {
  const [cx, cy] = P(x, y, z);
  return `<g class="drone"><path d="M${cx - 4} ${cy - 2}l8 4M${cx + 4} ${cy - 2}l-8 4" stroke="#34474A" stroke-width="1.2"/><circle cx="${cx}" cy="${cy}" r="1.6" fill="#D6A84E"/></g>`;
}
function dish(x, y, z) {
  const [cx, cy] = P(x, y, z);
  return `<line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - 6}" stroke="#6b7072" stroke-width="1.2"/><ellipse cx="${cx - 2}" cy="${cy - 9}" rx="5" ry="3.2" transform="rotate(-30 ${cx - 2} ${cy - 9})" fill="#F8F4F1" stroke="#B2ABB4"/>`;
}
function awning(x, y, z, w, col) {
  let s = '';
  const n = Math.max(3, Math.round(w / 1));
  for (let i = 0; i < n; i++) {
    const a = x + i * w / n, b = a + w / n;
    s += poly([[a, y, z], [b, y, z], [b, y + 1.3, z - 0.8], [a, y + 1.3, z - 0.8]], i % 2 ? '#F8F4F1' : col);
  }
  return s;
}
function columns(x, y, z, w, h, n) {
  let s = '';
  for (let i = 0; i < n; i++) s += box(x + 0.3 + i * (w - 0.9) / (n - 1), y, z, 0.6, 0.6, h, '#F8F4F1');
  return s;
}
function band(x, y, z, w, d, col) {
  return poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + 0.7], [x, y + d, z + 0.7]], col)
    + poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + 0.7], [x + w, y, z + 0.7]], shade(col, 0.8));
}
function sign(x, y, z, col, text) {
  const [cx, cy] = P(x, y, z);
  return `<rect x="${(cx - 6).toFixed(1)}" y="${(cy - 6).toFixed(1)}" width="12" height="8" rx="2" fill="${col}"/><text x="${cx.toFixed(1)}" y="${(cy + 0.4).toFixed(1)}" font-size="6" font-weight="700" text-anchor="middle" fill="#fff">${text}</text>`;
}
// A building: block, windows, door and roof in one go.
function bldg(x, y, w, d, h, col, o = {}) {
  let s = box(x, y, 0, w, d, h, col, { noTop: !!o.roof && o.roof !== 'flat' });
  if (o.floors) { s += winL(x, y, 0, w, d, h, o.floors, o.per || Math.max(2, Math.round(w / 1.8))); s += winR(x, y, 0, w, d, h, o.floors, o.perR || Math.max(2, Math.round(d / 1.8))); }
  if (o.band) s += band(x, y, h - 1.1, w, d, o.band);
  if (o.door !== false) s += door(x, y, 0, w, d, o.doorAt || 0.5);
  const rc = o.roofCol || '#7D6E6A';
  if (o.roof === 'x') s += roofX(x, y, h, w, d, o.r || 2, rc, col);
  if (o.roof === 'y') s += roofY(x, y, h, w, d, o.r || 2, rc, col);
  if (o.roof === 'hip') s += pyramid(x, y, h, w, d, o.r || 2, rc);
  if (o.roof === 'saw') s += saw(x, y, h, w, d, o.n || 3, o.r || 1.6, rc, col);
  return s;
}

/* ---------- the eight buildings, five stages each ---------- */
const WALL = '#EEE9E1', WOOD = '#B7794B', ROOF = '#7D6E6A', SLATE = '#5E6668';
const D = (k, s) => ({ k, s }); // k: depth key (x + y of the part's middle)

const ART = {
  garden: [
    () => [D(6, beds(1, 6, 7, 6, 3)), D(4, bldg(8, 1.5, 3.5, 3, 2.4, WOOD, { roof: 'x', r: 1.6, roofCol: ROOF })), D(14, tree(11.5, 10.5, 1.3))],
    () => [D(3, bldg(1, 1, 5, 4, 3, WALL, { floors: 1, roof: 'flat', band: '#6E9C7E' })), D(4, bldg(8, 1.5, 3.5, 3, 2.4, WOOD, { roof: 'x', r: 1.6, roofCol: ROOF })), D(3.5, cyl(2.5, 2.5, 3, 0.5, 1.2, '#B2ABB4')), D(13, beds(1, 7, 10, 5.5, 3)), D(21, tree(12, 11, 1.3))],
    () => [D(4, bldg(1, 1, 7, 5, 6, WALL, { floors: 2, roof: 'flat', band: '#6E9C7E' })), D(8, glass(9.5, 1.5, 0, 3.2, 3.5, 2.2)), D(17, beds(1, 8, 11, 5, 3)), D(23, tree(12.5, 11.5, 1.4))],
    () => [D(4, bldg(1, 1, 8, 5, 8.5, WALL, { floors: 3, roof: 'flat', band: '#6E9C7E' })), D(10, glass(9.8, 1, 0, 3.4, 7, 2.6)), D(18, beds(1, 8, 8, 5, 3)), D(20, tree(11, 10.5, 1.4)), D(24, tree(12.6, 12.4, 1.2))],
    () => [D(3, bldg(0.8, 0.8, 9, 5.5, 12, WALL, { floors: 4, roof: 'flat', band: '#6E9C7E' })), D(3.4, box(2, 1.5, 12, 3, 2.5, 1.5, '#DFDDD7')), D(12, glass(9.6, 0.8, 0, 3.8, 9, 3.6)), D(15, beds(0.8, 8, 7.5, 5.2, 3)), D(21, tree(9.8, 11.8, 1.5)), D(24, tree(12.6, 12.6, 1.3)), D(11, tree(0.8, 12.8, 1.2))],
  ],
  clinic: [
    () => [D(8, bldg(4, 3, 4, 4, 2.8, WALL, { roof: 'x', r: 1.8, roofCol: '#A55A52' }) + cross(4, 3, 2.1, 4, 4, 0.5)), D(18, tree(10, 9, 1.2))],
    () => [D(8, bldg(1, 3, 10, 4, 3.2, WALL, { floors: 1, per: 5, roof: 'x', r: 1.6, roofCol: '#A55A52', doorAt: 0.2 }) + cross(1, 3, 2.4, 10, 4, 0.75)), D(20, tree(11.5, 10, 1.2))],
    () => [D(7, bldg(1.5, 1.5, 9, 6, 6, WALL, { floors: 2, roof: 'flat', band: '#C0605A' }) + cross(1.5, 1.5, 4.6, 9, 6, 0.85)), D(9, box(4.5, 7.5, 2.2, 3, 1.4, 0.4, '#C0605A')), D(22, tree(12, 11, 1.3))],
    () => [D(7, bldg(1, 1, 8, 7, 9, WALL, { floors: 3, roof: 'flat', band: '#C0605A' }) + cross(1, 1, 7.6, 8, 7, 0.8)), D(12, bldg(9.5, 3, 3.5, 6, 5, '#E6DED6', { floors: 2, roof: 'flat', door: false })), D(23, tree(11.5, 11.5, 1.3))],
    () => [D(8, box(0.5, 0.5, 0, 12.5, 10, 4, '#E6DED6') + winL(0.5, 0.5, 0, 12.5, 10, 4, 1, 7) + winR(0.5, 0.5, 0, 12.5, 10, 4, 1, 5)), D(8.5, bldg(2.5, 1.5, 7, 6, 15, WALL, { floors: 5, roof: 'flat', band: '#C0605A', door: false }) + cross(2.5, 1.5, 13.4, 7, 6, 0.75) + pad(6, 4.5, 15, 2.2)), D(25, tree(12.5, 12.5, 1.3))],
  ],
  qc: [
    () => [D(8, bldg(4, 4, 4, 3, 2.4, '#DCDAD5', { roof: 'x', r: 1.2, roofCol: SLATE })), D(12, box(8.6, 6.3, 0, 1.8, 0.8, 1, WOOD))],
    () => [D(7, bldg(2, 2, 7, 5, 3.6, '#E4E3DF', { floors: 1, roof: 'flat', band: '#7B7F80' })), D(6, cyl(3.5, 3.5, 3.6, 0.45, 2, '#B2ABB4') + cyl(6, 3.5, 3.6, 0.45, 2.4, '#B2ABB4'))],
    () => [D(7, bldg(1.5, 1.5, 8, 6, 5, '#E4E3DF', { floors: 2, roof: 'flat', band: '#7B7F80' })), D(6, cyl(3, 3, 5, 0.45, 2, '#B2ABB4') + dish(7, 4, 5)), D(21, tree(11, 10, 1.2))],
    () => [D(7, bldg(1, 1, 10, 7, 7.5, '#DCDAD5', { floors: 3, roof: 'flat', band: '#7B7F80' })), D(6, cyl(2.5, 2.5, 7.5, 0.45, 2.2, '#B2ABB4') + cyl(4.5, 2.5, 7.5, 0.45, 2.6, '#B2ABB4') + dish(8.5, 4.5, 7.5)), D(24, tree(12, 12, 1.2))],
    () => [D(7, bldg(0.8, 0.8, 11, 8, 9.5, '#DCDAD5', { floors: 4, roof: 'flat', band: '#7B7F80', door: false })), D(13, glass(3.5, 8.8, 0, 5, 2.4, 4, false)), D(6, cyl(2.4, 2.4, 9.5, 0.45, 2.4, '#B2ABB4') + dish(9, 5, 9.5) + flag(5, 3, 9.5, '#5B92E5')), D(25, tree(12.6, 12.6, 1.2))],
  ],
  plant: [
    () => [D(9, bldg(4, 4, 4, 4, 2.6, WALL, { roof: 'hip', r: 1.5, roofCol: '#5B7DB1' }) + sign(6, 8, 4.6, '#5B7DB1', '℞'))],
    () => [D(8, bldg(1.5, 3, 8, 5, 3.6, '#E2DCD2', { floors: 1, roof: 'saw', n: 3, r: 1.5, roofCol: '#5B7DB1' })), D(20, tree(11.5, 9.5, 1.2))],
    () => [D(8, bldg(1, 2, 9, 6, 4.5, '#E2DCD2', { floors: 1, per: 5, roof: 'saw', n: 4, r: 1.6, roofCol: '#5B7DB1' })), D(4, cyl(1.8, 1.4, 0, 0.6, 9, '#9A8F86')), D(19, cyl(11.5, 7.5, 0, 1.3, 3.5, '#DFDDD7'))],
    () => [D(8, bldg(0.8, 1.5, 10, 7, 5.5, '#E2DCD2', { floors: 1, per: 6, roof: 'saw', n: 4, r: 1.8, roofCol: '#5B7DB1' })), D(4, cyl(1.6, 1, 0, 0.6, 11, '#9A8F86')), D(18, cyl(12, 5, 0, 1.2, 4, '#DFDDD7')), D(22, cyl(12, 9, 0, 1.2, 4, '#DFDDD7')), D(20, box(3, 8.5, 0, 4, 1.5, 0.8, '#B2ABB4'))],
    () => [D(8, bldg(0.5, 0.8, 11, 8, 7, '#E2DCD2', { floors: 2, per: 7, roof: 'saw', n: 5, r: 2, roofCol: '#5B7DB1', band: '#5B7DB1' })), D(3, cyl(1.4, 0.8, 0, 0.7, 14, '#9A8F86')), D(15, cyl(12.6, 2.6, 0, 1.1, 5, '#DFDDD7')), D(19, cyl(12.6, 6.4, 0, 1.1, 5, '#DFDDD7')), D(23, cyl(12.6, 10.2, 0, 1.1, 5, '#DFDDD7')), D(21, box(1, 9.5, 0, 9, 0.8, 1.6, '#B2ABB4')), D(24, van(6, 11.6, '#5B7DB1'))],
  ],
  depot: [
    () => [D(9, bldg(4, 4, 4, 3, 2.4, '#E7DFCF', { roof: 'x', r: 1, roofCol: SLATE })), D(12, box(8.4, 6, 0, 1, 1, 1, '#C9A877') + box(8.4, 6, 1, 1, 1, 0.8, '#D6B98A'))],
    () => [D(8, bldg(2, 2, 8, 5, 3.4, '#E7DFCF', { roof: 'x', r: 1.6, roofCol: '#D6A84E', doorAt: 0.3 })), D(13, box(10.4, 5, 0, 1.2, 1.2, 1, '#C9A877'))],
    () => [D(8, bldg(1, 1.5, 8, 5.5, 3.6, '#E7DFCF', { roof: 'x', r: 1.6, roofCol: '#D6A84E', doorAt: 0.3 })), D(13, bldg(9.4, 2, 3.4, 4, 3, '#F8F4F1', { roof: 'flat', door: false }) + sign(11.1, 6, 2.2, '#5B92E5', '❄')), D(19, van(6, 9.5))],
    () => [D(8, bldg(0.8, 1, 10, 6.5, 4.6, '#E7DFCF', { floors: 1, per: 5, roof: 'x', r: 1.8, roofCol: '#D6A84E' })), D(20, pad(12, 9, 0, 1.6)), D(17, van(2, 9.6)), D(19, van(5.5, 10.4, '#D6A84E'))],
    () => [D(8, bldg(0.5, 0.5, 11.5, 8, 6.5, '#E7DFCF', { floors: 2, per: 7, roof: 'flat', band: '#D6A84E' })), D(5, pad(4, 3, 6.5, 1.5) + pad(8.5, 4.5, 6.5, 1.5)), D(30, drone(6, 6, 13) + drone(11, 3, 15)), D(22, van(1, 10.6)), D(24, van(4.6, 11.4, '#D6A84E')), D(27, van(8.4, 12.2))],
  ],
  value: [
    () => [D(9, bldg(5, 4.5, 3, 3, 2.4, WALL, { roof: 'hip', r: 1.4, roofCol: '#49546D' })), D(19, tree(10, 9, 1.1))],
    () => [D(8, bldg(2.5, 3, 6, 4.5, 4, WALL, { floors: 1, roof: 'y', r: 1.8, roofCol: '#49546D' })), D(20, tree(11, 9.5, 1.2))],
    () => [D(8, bldg(2, 2, 7, 5.5, 5, WALL, { floors: 2, roof: 'y', r: 2.2, roofCol: '#49546D' })), D(9, columns(2, 8, 0, 7, 4.2, 5)), D(22, tree(11.5, 11, 1.3))],
    () => [D(8, bldg(1, 2, 8, 6, 6.5, WALL, { floors: 2, roof: 'y', r: 2.4, roofCol: '#49546D' })), D(10, columns(1, 8.4, 0, 8, 5.6, 6)), D(11, bldg(9.5, 2.5, 3.5, 5, 4.5, '#E6E0D6', { floors: 2, roof: 'flat', door: false })), D(24, tree(12, 12, 1.3))],
    () => [D(8, bldg(1, 1, 10, 7, 8, WALL, { floors: 3, roof: 'flat', band: '#49546D' })), D(9, dome(6, 4.5, 8, 3, '#49546D')), D(10, columns(1, 8.4, 0, 10, 7, 7)), D(7, flag(9.5, 2, 8, '#D6A84E')), D(24, tree(12.4, 12.4, 1.3)), D(13, tree(0.8, 12.6, 1.1))],
  ],
  school: [
    () => [D(9, bldg(4.5, 4, 4, 3, 2.8, WALL, { roof: 'x', r: 1.6, roofCol: '#8D72A8' })), D(18, tree(10, 8.5, 1.2))],
    () => [D(8, bldg(2, 2.5, 7.5, 5, 4.6, WALL, { floors: 1, per: 4, roof: 'x', r: 2.2, roofCol: '#8D72A8' })), D(21, tree(11.5, 10, 1.3))],
    () => [D(8, bldg(1.5, 2, 9, 5.5, 6.5, WALL, { floors: 2, roof: 'x', r: 2.2, roofCol: '#8D72A8' })), D(10, bldg(10.5, 4, 2.5, 2.5, 8, '#E6E0D6', { roof: 'hip', r: 2, roofCol: '#8D72A8', door: false })), D(23, tree(12, 11, 1.3))],
    () => [D(7, bldg(1, 1.5, 9, 5.5, 7, WALL, { floors: 2, roof: 'x', r: 2.4, roofCol: '#8D72A8' })), D(10, bldg(10.4, 3.5, 2.6, 2.6, 9.5, '#E6E0D6', { roof: 'hip', r: 2.2, roofCol: '#8D72A8', door: false })), D(15, bldg(2, 8, 5, 4, 4.4, '#E6E0D6', { floors: 1, roof: 'flat', door: false }) + dome(4.5, 10, 4.4, 1.6, '#8D72A8')), D(24, tree(12, 12, 1.3))],
    () => [D(7, bldg(0.6, 0.6, 10, 6, 10, WALL, { floors: 3, roof: 'x', r: 2.6, roofCol: '#8D72A8', band: '#8D72A8' })), D(10, bldg(10.8, 2, 2.6, 2.6, 15, '#E6E0D6', { roof: 'hip', r: 3, roofCol: '#8D72A8', door: false })), D(15, bldg(1.5, 8, 6, 4.5, 5, '#E6E0D6', { floors: 1, roof: 'flat', door: false }) + dome(4.5, 10.2, 5, 1.8, '#8D72A8')), D(21, tree(10.5, 10.5, 1.4)), D(25, tree(12.6, 12.6, 1.2))],
  ],
  apotek: [
    () => [D(14, box(6, 7, 0, 2, 1.4, 1.2, WOOD) + awning(5.6, 6.6, 3, 2.8, '#4FA3A5') + cyl(6.6, 7.6, 1.2, 0.25, 0.8, '#C9983B') + cyl(7.4, 7.6, 1.2, 0.25, 0.8, '#6E9C7E')), D(18, tree(10, 8.5, 1.1))],
    () => [D(9, bldg(3, 3.5, 6, 4.5, 3.6, WALL, { floors: 1, roof: 'flat', doorAt: 0.3 }) + awning(3, 8, 2.8, 6, '#4FA3A5') + sign(8, 8, 4.4, '#4FA3A5', 'Rx')), D(21, tree(11, 10, 1.2))],
    () => [D(8, bldg(2, 2.5, 7, 5, 4, WALL, { floors: 1, roof: 'flat', doorAt: 0.3 }) + awning(2, 7.5, 3.2, 7, '#4FA3A5') + sign(7, 7.5, 4.8, '#4FA3A5', 'Rx')), D(11, bldg(9.5, 3.5, 3, 3.5, 3, '#E6E0D6', { roof: 'x', r: 1.2, roofCol: '#4FA3A5', door: false })), D(18, box(4, 10, 0, 3, 0.8, 0.6, WOOD)), D(23, tree(11.5, 11.5, 1.2))],
    () => [D(8, bldg(1.5, 2, 8, 6, 7, WALL, { floors: 2, roof: 'flat', band: '#4FA3A5', doorAt: 0.3 }) + awning(1.5, 8, 3.2, 8, '#4FA3A5') + cross(1.5, 2, 5.4, 8, 6, 0.78, '#3F9F6A')), D(21, van(9.5, 10.5, '#4FA3A5')), D(24, tree(12.5, 12, 1.2))],
    () => [D(8, bldg(0.8, 1, 10, 7, 8.5, WALL, { floors: 3, roof: 'flat', band: '#4FA3A5', door: false }) + cross(0.8, 1, 7, 10, 7, 0.85, '#3F9F6A')), D(12, glass(2, 8, 0, 6.5, 1.8, 3, false) + awning(2, 9.8, 3.4, 6.5, '#4FA3A5')), D(19, box(10, 9.5, 0, 2, 2, 2.2, '#4FA3A5') + sign(11, 11.5, 2.8, '#34474A', 'Rx')), D(23, tree(12.6, 12.6, 1.2)), D(15, tree(1, 12.5, 1.2))],
  ],
};

function emptyPlot(p) {
  const [cx, cy] = P(7, 7, 0);
  return poly([[2, 2, 0.05], [12, 2, 0.05], [12, 12, 0.05], [2, 12, 0.05]], 'none', ` stroke="${p.color}" stroke-width="1.4" stroke-dasharray="4 4" opacity=".8"`)
    + `<line x1="${cx.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${cx.toFixed(1)}" y2="${(cy - 16).toFixed(1)}" stroke="#7D6447" stroke-width="1.6"/>`
    + `<rect x="${(cx - 9).toFixed(1)}" y="${(cy - 26).toFixed(1)}" width="18" height="12" rx="3" fill="${p.color}"/><path d="M${cx.toFixed(1)} ${(cy - 23.5).toFixed(1)}v7M${(cx - 3.5).toFixed(1)} ${(cy - 20).toFixed(1)}h7" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`;
}

function quad() {
  let s = box(0, 0, 0, PLOT, PLOT, 0.3, '#D3DDCB');
  s += poly([[6, 0, 0.31], [8, 0, 0.31], [8, 14, 0.31], [6, 14, 0.31]], '#E9E4DA') + poly([[0, 6, 0.31], [14, 6, 0.31], [14, 8, 0.31], [0, 8, 0.31]], '#E9E4DA');
  s += cyl(7, 7, 0.3, 2.2, 0.6, '#B2ABB4') + cyl(7, 7, 0.9, 1.7, 0.05, '#9FC3CF') + cyl(7, 7, 0.9, 0.35, 1.6, '#DFDDD7');
  s += tree(2.5, 2.5, 1.3) + tree(11.5, 2.5, 1.2) + tree(2.5, 11.5, 1.2) + tree(11.5, 11.5, 1.3);
  return s;
}

const shift = (gx, gy) => [GAP + gx * (PLOT + GAP), GAP + gy * (PLOT + GAP)];
const at = (gx, gy, inner) => { const [ox, oy] = shift(gx, gy); const [tx, ty] = P(ox, oy, 0); return `<g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)})">${inner}</g>`; };

// The whole campus. `fresh` names a building to animate as it rises.
export function campusSvg(levels, fresh = null) {
  const [minX] = P(0, SIZE), [maxX] = P(SIZE, 0), [, maxY] = P(SIZE, SIZE);
  const vb = [minX - 8, -TOP * U, maxX - minX + 16, maxY + TOP * U + 10].map(v => v.toFixed(0)).join(' ');
  let s = `<svg viewBox="${vb}" role="img" aria-label="Her campus: eight buildings around a quad">`;
  s += `<defs><linearGradient id="csky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCEEEB"/><stop offset="1" stop-color="#F8F4F1"/></linearGradient></defs>`;
  s += `<rect x="${minX - 8}" y="${-TOP * U}" width="${maxX - minX + 16}" height="${maxY + TOP * U + 10}" fill="url(#csky)"/>`;
  s += box(0, 0, -1.2, SIZE, SIZE, 1.2, '#E9E4DA', { top: '#ECE7DE' });
  const order = Object.entries(LAYOUT).concat([['quad', [1, 1]]]).sort((a, b) => (a[1][0] + a[1][1]) - (b[1][0] + b[1][1]) || a[1][0] - b[1][0]);
  for (const [id, [gx, gy]] of order) {
    if (id === 'quad') { s += at(gx, gy, quad()); continue; }
    const p = PILLARS.find(x => x.id === id), lv = levels[id] || 0;
    let inner = box(0, 0, 0, PLOT, PLOT, 0.3, lv ? '#DCE3D3' : '#E2DED2');
    if (!lv) inner += emptyPlot(p);
    else inner += ART[id][lv - 1]().sort((a, b) => a.k - b.k).map(x => x.s).join('');
    const [ox, oy] = shift(gx, gy), [bx, by] = P(ox + PLOT, oy + PLOT, 0);
    const hit = `<polygon class="hit" points="${pts([[0, 0, 0], [PLOT, 0, 0], [PLOT, PLOT, 0], [0, PLOT, 0]])}" fill="transparent"/>`;
    s += `<g class="plot${fresh === id ? ' rise' : ''}" data-id="${id}" tabindex="0" role="button" aria-label="${p.name}, stage ${lv} of 5">${at(gx, gy, inner + hit)}</g>`;
    void bx; void by;
  }
  // Labels go on top so a tall building never hides them.
  for (const [id, [gx, gy]] of Object.entries(LAYOUT)) {
    const p = PILLARS.find(x => x.id === id), lv = levels[id] || 0;
    const [ox, oy] = shift(gx, gy), [lx, ly] = P(ox + PLOT, oy + PLOT, 0);
    const pips = Array.from({ length: 5 }, (_, i) => `<circle cx="${(lx - 8 + i * 4).toFixed(1)}" cy="${(ly + 12.5).toFixed(1)}" r="1.4" fill="${i < lv ? p.color : '#B2ABB4'}"/>`).join('');
    s += `<g class="lbl" data-id="${id}"><rect x="${(lx - 17).toFixed(1)}" y="${(ly + 1).toFixed(1)}" width="34" height="15.5" rx="5" fill="#F8F4F1" opacity=".88"/><text x="${lx.toFixed(1)}" y="${(ly + 8.6).toFixed(1)}" text-anchor="middle">${p.short}</text>${pips}</g>`;
  }
  return s + '</svg>';
}

// One building alone, for the detail sheet and the cards.
export function buildingSvg(id, lv, size = 120) {
  const p = PILLARS.find(x => x.id === id);
  let inner = box(0, 0, 0, PLOT, PLOT, 0.3, lv ? '#DCE3D3' : '#E2DED2');
  inner += lv ? ART[id][lv - 1]().sort((a, b) => a.k - b.k).map(x => x.s).join('') : emptyPlot(p);
  const [minX] = P(0, PLOT), [maxX] = P(PLOT, 0), [, maxY] = P(PLOT, PLOT);
  const vb = [minX - 4, -17 * U, maxX - minX + 8, maxY + 17 * U + 4].map(v => v.toFixed(0)).join(' ');
  return `<svg viewBox="${vb}" width="${size}" aria-hidden="true">${inner}</svg>`;
}
