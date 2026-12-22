// The drawing kit: every building in the game is put together from these
// parts, so 120 buildings cost a few kilobytes each and no image files.
//
// World: one plot is PLOT x PLOT units, x runs to the lower right, y to the
// lower left, z up. A part is { k, s }: k is its depth (bigger = nearer the
// viewer), s its SVG markup. A building is a list of parts, sorted by k.
// The shared plot box is 200 x 220: the ground diamond has its corners at
// (0,170) (100,120) (200,170) (100,220), and a building may rise to y 0.
export const PLOT = 12;
export const A = 100 / PLOT;   // pixels per unit across
export const B = 50 / PLOT;    // pixels per unit down the screen
export const Z = 7.5;          // pixels per unit of height
export const U = 7.5;          // size of things drawn straight on the screen (trees, people)
const OX = 100, OY = 120;

// Buildings face right: x runs to the lower left and y to the lower right, so
// the lit front (the y + d face, where the doors are) looks to the lower right.
export const P = (x, y, z = 0) => [OX + (y - x) * A, OY + (x + y) * B - z * Z];
const q = n => Math.round(n * 10) / 10;
const pstr = a => a.map(([x, y, z]) => { const p = P(x, y, z); return q(p[0]) + ',' + q(p[1]); }).join(' ');
export const poly = (a, fill, ex = '') => `<polygon points="${pstr(a)}" fill="${fill}"${ex}/>`;
export const line = (a, col, w = 1, ex = '') => `<polyline points="${pstr(a)}" fill="none" stroke="${col}" stroke-width="${q(w * 1.5)}" stroke-linecap="round" stroke-linejoin="round"${ex}/>`;

// Light comes from the right of the screen, warm; shade is a lifted warm
// umber, never grey or black (the rule shared with her rooms).
export const UMBER = '#3A2A22', LIGHT = '#FFE9C9';
// A cast shadow is deep violet against the wall and thins to a warm orange at its edge, like the evening sky.
export const DUSK = ['#43325F', '#7A557A', '#D08A5C'];
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export function mix(a, b, t) { const A2 = rgb(a), B2 = rgb(b); return '#' + A2.map((c, i) => Math.max(0, Math.min(255, Math.round(c + (B2[i] - c) * t))).toString(16).padStart(2, '0')).join(''); }
export function shade(hex, k) {
  return k < 1 ? mix(hex, UMBER, Math.min(0.85, (1 - k) * 1.85)) : mix(hex, LIGHT, Math.min(0.8, (k - 1) * 2.6));
}

// Cast shadows: every solid that stands on the ground leaves one, falling to
// the left. They are gathered here and laid down by order(), over the ground
// and under everything that stands.
let SH = [], GR = new Map();
export const noShadows = () => { SH = []; GR = new Map(); };
// Big plain faces are never one flat colour. A lit wall is brighter at the
// top and deeper where it meets the ground ('v'), a shaded wall the same but
// quieter ('r'), and ground is brighter toward the light, on the right ('h').
// A roof or a rooftop runs from dark at its bottom left to light at its top
// right, toward the sun ('d'), and roof() applies it to any plain colour.
// The gradients are shared: one per colour, written once by order().
function grad(col, kind) {
  const id = 'q' + kind + col.slice(1);
  if (!GR.has(id)) {
    const [a, b] = kind === 'd' ? [shade(col, 0.84), shade(col, 1.13)] : kind === 'h' ? [shade(col, 0.9), shade(col, 1.1)] : kind === 'v' ? [shade(col, 1.08), shade(col, 0.9)] : [shade(col, 1.04), shade(col, 0.88)];
    GR.set(id, `<linearGradient id="${id}" x1="0" y1="${kind === 'd' ? 1 : 0}" x2="${kind === 'h' || kind === 'd' ? 1 : 0}" y2="${kind === 'h' || kind === 'd' ? 0 : 1}"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`);
  }
  return `url(#${id})`;
}
export const roof = col => /^#[0-9a-fA-F]{6}$/.test(col) ? grad(col, 'd') : col;
function cast(x, y, w, d, h) {
  const s = Math.min(h, 8) * 0.36;
  SH.push((h < 1.6 ? [1] : [1, 0.6, 0.28]).map(t => pstr([[x, y + d, 0.03], [x, y, 0.03], [x + s * t, y - s * t, 0.03], [x + w + s * t, y - s * t, 0.03], [x + w + s * t, y + d - s * t, 0.03], [x + w, y + d, 0.03]])));
}

const mk = (k, s, b) => ({ k, s, b });
// Ground has no depth box, but it records how far it reaches (e), so a drawing can be fitted to its plot.
const gnd = (x, y, w, d, p) => { p.e = [x, y, x + w, y + d]; return p; };
const pt = (x, y, z, s, r = 0) => mk(x + y + z, s, [x - r, y - r, x + r, y + r]);
const rcb = (x, y, w, d, z, s) => mk(x + y + (w + d) / 2 + z, s, [x, y, x + w, y + d]);
// Several parts drawn together, in the order given, at the depth of the first.
export const G = (...ps) => mk(ps[0].k, ps.map(p => (typeof p === 'string' ? p : p.s)).join(''), ps[0].b);
// The same part at another depth.
export const K = (p, k) => mk(k, p.s, p.b);

/* ---------- materials (the macaron palette, a little dusty) ---------- */
export const M = {
  white: '#ECE3D5', cream: '#E4D0B2', stone: '#CDB9A6', sand: '#D0AE7E', conc: '#B9B2A8', grey: '#9EA5A8',
  brick: '#BC7A64', brickD: '#9C5F4E', ochre: '#C99C5E', pink: '#E2A79E', blush: '#DF8E8E',
  wood: '#9C7250', woodD: '#6E4F3C', thatch: '#BF9E66',
  tile: '#B26352', slate: '#687783', copper: '#6FA796', navy: '#3D5068', gold: '#C9983B', bronze: '#75654F',
  glass: '#9CC3CC', glassD: '#6F97AD', steel: '#A9B4BA', dark: '#2B3A3D',
  grass: '#A3BF8A', leaf: '#6E9E62', leafD: '#4C7C5A', water: '#7FB0C6', path: '#D8CBB6', soil: '#8A6A4E',
  sage: '#7D9763', sky: '#7DA3BA', mint: '#A9D2CA', teal: '#3F8F91', amber: '#C8973E', violet: '#8670A6', rose: '#C87474', blue: '#5679AE',
};
export const WIN = '#3F5363';   // a window in daylight: dark glass, a little sky in it

/* ---------- drawing on a face ---------- */
// Inside these groups one unit is one world unit, u runs along the face and v
// runs up, so a window is just a small rectangle and a circle is a clock.
const mat = (a, b, c, d, e, f, inner) => `<g transform="matrix(${q(a)} ${q(b)} ${q(c)} ${q(d)} ${q(e)} ${q(f)})">${inner}</g>`;
export const onL = (x, yf, z, inner) => { const [e, f] = P(x, yf, z); return mat(-A, B, 0, -Z, e, f, inner); };  // the lit front
export const onR = (xf, y, z, inner) => { const [e, f] = P(xf, y, z); return mat(A, B, 0, -Z, e, f, inner); };  // the shaded side
export const onT = (x, y, z, inner) => { const [e, f] = P(x, y, z); return mat(-A, B, A, B, e, f, inner); }; // lying flat
const r2 = n => Math.round(n * 100) / 100;
export const rect = (u, v, w, h, fill, ex = '') => `<rect x="${r2(u)}" y="${r2(v)}" width="${r2(w)}" height="${r2(h)}" fill="${fill}"${ex}/>`;

// One path holding every window of a face.
// ws: 'rect' | 'arch' | 'rib' (ribbon) | 'tall' | 'big'
function winPath(w, h, fl, per, ws = 'rect') {
  let d = '';
  const fh = h / fl;
  if (ws === 'rib') {
    for (let f = 0; f < fl; f++) d += `M${r2(0.4)} ${r2(f * fh + fh * 0.35)}h${r2(w - 0.8)}v${r2(fh * 0.4)}h${r2(-(w - 0.8))}z`;
    return d;
  }
  const cell = w / per;
  const ww = ws === 'big' ? cell * 0.78 : Math.min(ws === 'tall' ? 0.8 : 1.1, cell * 0.55);
  const lo = ws === 'tall' || ws === 'big' ? 0.2 : 0.32, hi = ws === 'tall' || ws === 'big' ? 0.62 : 0.42;
  for (let f = 0; f < fl; f++) for (let i = 0; i < per; i++) {
    const u = (i + 0.5) * cell - ww / 2, v = f * fh + fh * lo, wh = fh * hi;
    d += ws === 'arch'
      ? `M${r2(u)} ${r2(v)}h${r2(ww)}v${r2(wh)}a${r2(ww / 2)} ${r2(ww / 2)} 0 0 1 ${r2(-ww)} 0z`
      : `M${r2(u)} ${r2(v)}h${r2(ww)}v${r2(wh)}h${r2(-ww)}z`;
  }
  return d;
}
export const winsL = (x, y, z, w, d, h, fl, per, ws, col = WIN, op = 0.82) => onL(x, y + d, z, `<path d="${winPath(w, h, fl, per, ws)}" fill="${col}" opacity="${op}"/>`);
export const winsR = (x, y, z, w, d, h, fl, per, ws, col = WIN, op = 0.7) => onR(x + w, y, z, `<path d="${winPath(d, h, fl, per, ws)}" fill="${col}" opacity="${op}"/>`);
// A row of open arches (an arcade, a market, a loggia).
export function archesL(x, yf, z, w, n, h, col = '#5B5560', op = 0.75) {
  let d = ''; const cell = w / n, ww = cell * 0.7;
  for (let i = 0; i < n; i++) { const u = (i + 0.5) * cell - ww / 2; d += `M${r2(u)} 0h${r2(ww)}v${r2(h - ww / 2)}a${r2(ww / 2)} ${r2(ww / 2)} 0 0 1 ${r2(-ww)} 0z`; }
  return onL(x, yf, z, `<path d="${d}" fill="${col}" opacity="${op}"/>`);
}
export function archesR(xf, y, z, w, n, h, col = '#5B5560', op = 0.6) {
  let d = ''; const cell = w / n, ww = cell * 0.7;
  for (let i = 0; i < n; i++) { const u = (i + 0.5) * cell - ww / 2; d += `M${r2(u)} 0h${r2(ww)}v${r2(h - ww / 2)}a${r2(ww / 2)} ${r2(ww / 2)} 0 0 1 ${r2(-ww)} 0z`; }
  return onR(xf, y, z, `<path d="${d}" fill="${col}" opacity="${op}"/>`);
}
// Horizontal stripes over both fronts (a band, a cornice, striped stone).
export function band(x, y, z, w, d, col, t = 0.6) {
  return poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + t], [x, y + d, z + t]], col)
    + poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + t], [x + w, y, z + t]], shade(col, 0.84));
}

/* ---------- solids ---------- */
export function box(x, y, z, w, d, h, col, o = {}) {
  const top = o.top || shade(col, 1.07), L = col, R = shade(col, 0.86);
  let s = poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], d * h >= 9 && h >= 1.5 ? grad(R, 'r') : R)
    + poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], w * h >= 9 && h >= 1.5 ? grad(L, 'v') : L);
  if (!o.noTop) s += poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], o.flatTop || w * d < 0.8 ? top : roof(top));
  if (z < 0.06 && h >= 0.7 && !o.noSh) cast(x, y, w, d, h);
  return rcb(x, y, w, d, z, s);
}
export function roofX(x, y, z, w, d, r, col, wall, ov = 0.3) {   // ridge along x, gable to the lower right
  const a = y - ov, b = y + d + ov, m = y + d / 2;
  return poly([[x, a, z], [x + w, a, z], [x + w, m, z + r], [x, m, z + r]], roof(shade(col, 0.82)))
    + poly([[x + w, y, z], [x + w, y + d, z], [x + w, m, z + r]], shade(wall, 0.86))
    + poly([[x - ov, b, z - ov * 0.4], [x + w + ov, b, z - ov * 0.4], [x + w + ov, m, z + r], [x - ov, m, z + r]], roof(col));
}
export function roofY(x, y, z, w, d, r, col, wall, ov = 0.3) {   // ridge along y, gable to the lower left
  const a = x - ov, b = x + w + ov, m = x + w / 2;
  return poly([[a, y, z], [a, y + d, z], [m, y + d, z + r], [m, y, z + r]], roof(shade(col, 1.08)))
    + poly([[x, y + d, z], [x + w, y + d, z], [m, y + d, z + r]], wall)
    + poly([[b, y - ov, z - ov * 0.4], [b, y + d + ov, z - ov * 0.4], [m, y + d + ov, z + r], [m, y - ov, z + r]], roof(shade(col, 0.82)));
}
export function hip(x, y, z, w, d, r, col, ov = 0.3) {
  const cx = x + w / 2, cy = y + d / 2, k = Math.min(w, d) * 0.3;
  const rx0 = w > d ? cx - (w - d) / 2 : cx, rx1 = w > d ? cx + (w - d) / 2 : cx;
  const ry0 = d > w ? cy - (d - w) / 2 : cy, ry1 = d > w ? cy + (d - w) / 2 : cy;
  void k;
  return poly([[x - ov, y + d + ov, z], [x + w + ov, y + d + ov, z], [rx1, ry1, z + r], [rx0, ry1, z + r]], roof(col))
    + poly([[x + w + ov, y - ov, z], [x + w + ov, y + d + ov, z], [rx1, ry1, z + r], [rx1, ry0, z + r]], roof(shade(col, 0.82)));
}
export function saw(x, y, z, w, d, n, r, col, wall) {
  let s = ''; const t = w / n;
  for (let i = 0; i < n; i++) {
    const a = x + i * t;
    s += poly([[a, y + d, z], [a + t, y + d, z], [a, y + d, z + r]], wall)
      + poly([[a, y, z + r], [a, y + d, z + r], [a + t, y + d, z], [a + t, y, z]], roof(i % 2 ? col : shade(col, 1.06)));
  }
  return s + poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + 0.01]], roof(col));
}
// Two-tier Javanese or Sundanese roof: a wide low skirt and a steep crown.
export function tier(x, y, z, w, d, r, col, horns = false) {
  let s = hip(x, y, z, w, d, r * 0.45, col, 0.7);
  const ix = w * 0.24, iy = d * 0.24;
  s += box(x + ix, y + iy, z + r * 0.35, w - 2 * ix, d - 2 * iy, r * 0.2, shade(col, 0.7), { noTop: true }).s;
  s += hip(x + ix, y + iy, z + r * 0.55, w - 2 * ix, d - 2 * iy, r * 0.6, shade(col, 0.94), 0.35);
  if (horns) {
    const cy = y + d / 2, a = x + ix + (w - 2 * ix - (d - 2 * iy)) / 2, b = x + w - ix - (w - 2 * ix - (d - 2 * iy)) / 2, zz = z + r * 1.15;
    s += line([[a - 0.9, cy, zz + 0.7], [a, cy, zz], [b, cy, zz], [b + 0.9, cy, zz + 0.7]], shade(col, 0.7), 1.3);
  }
  return s;
}

// A whole building in one call.
// o: z, fl (floors), per, perR, ws (window style), wc (window colour), roof
// ('flat' 'x' 'y' 'hip' 'saw' 'tier' 'sunda'), r, rc, band, door (0..1 along
// the left front, or false), glassy (curtain wall), n (saw teeth)
export function bl(x, y, w, d, h, col, o = {}) {
  const z = o.z || 0, roof = o.roof || 'flat', rc = o.rc || M.slate;
  let s = box(x, y, z, w, d, h, col, { noTop: roof !== 'flat', top: o.top }).s;
  if (o.glassy) {
    const g = (len) => { let p = ''; for (let i = 1; i < len / 1.2; i++) p += `M${r2(i * 1.2)} 0V${r2(h)}`; for (let f = 1; f < h / 1.4; f++) p += `M0 ${r2(f * 1.4)}H${r2(len)}`; return `<path d="${p}" stroke="#fff" stroke-width=".5" vector-effect="non-scaling-stroke" fill="none" opacity=".75"/>`; };
    s += onL(x, y + d, z, g(w)) + onR(x + w, y, z, g(d));
    s += onL(x, y + d, z, `<path d="M${r2(w * 0.1)} 0L${r2(w * 0.45)} ${r2(h)}h${r2(w * 0.18)}L${r2(w * 0.28)} 0z" fill="#fff" opacity=".16"/>`);
  }
  if (o.fl) {
    s += winsL(x, y, z, w, d, h, o.fl, o.per || Math.max(2, Math.round(w / 1.5)), o.ws, o.wc);
    if (!o.noR) s += winsR(x, y, z, w, d, h, o.fl, o.perR || Math.max(2, Math.round(d / 1.5)), o.ws, o.wc);
  }
  if (o.band) s += band(x, y, z + h - 0.9, w, d, o.band);
  if (o.base) s += band(x, y, z, w, d, o.base, 0.5);
  if (o.door !== false && o.door !== undefined) s += onL(x, y + d, z, rect(w * o.door - 0.45, 0, 0.9, 1.5, o.dc || M.dark, ' opacity=".85" rx=".1"'));
  const r = o.r || 2;
  if (roof === 'x') s += roofX(x, y, z + h, w, d, r, rc, col);
  if (roof === 'y') s += roofY(x, y, z + h, w, d, r, rc, col);
  if (roof === 'hip') s += hip(x, y, z + h, w, d, r, rc);
  if (roof === 'saw') s += saw(x, y, z + h, w, d, o.n || 3, r, rc, col);
  if (roof === 'tier') s += tier(x, y, z + h, w, d, r, rc);
  if (roof === 'sunda') s += tier(x, y, z + h, w, d, r, rc, true);
  return rcb(x, y, w, d, z, s);
}

function _cyl(x, y, z, r, h, col, o = {}) {
  const [cx, cy] = P(x, y, z), ty = cy - h * Z, rx = r * A * 1.4142, ry = r * B * 1.4142;
  let s = `<path d="M${q(cx - rx)} ${q(ty)}V${q(cy)}A${q(rx)} ${q(ry)} 0 0 0 ${q(cx + rx)} ${q(cy)}V${q(ty)}z" fill="${col}"/>`
    + `<path d="M${q(cx - rx)} ${q(ty)}V${q(cy)}A${q(rx)} ${q(ry)} 0 0 0 ${q(cx)} ${q(cy + ry)}V${q(ty + ry)}z" fill="${shade(col, 0.86)}"/>`;
  if (z < 0.06 && h >= 0.7 && r >= 0.3) cast(x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6, h);
  if (o.ring) for (let i = 1; i <= o.ring; i++) { const yy = cy - (h * Z * i) / (o.ring + 1); s += `<path d="M${q(cx - rx)} ${q(yy)}A${q(rx)} ${q(ry)} 0 0 0 ${q(cx + rx)} ${q(yy)}" fill="none" stroke="${o.rc || '#fff'}" stroke-width="${o.rw || 1.4}" opacity=".7"/>`; }
  if (!o.noTop) s += `<ellipse cx="${q(cx)}" cy="${q(ty)}" rx="${q(rx)}" ry="${q(ry)}" fill="${r >= 0.6 ? roof(o.top || shade(col, 1.08)) : o.top || shade(col, 1.08)}"/>`;
  return pt(x, y, z, s);
}
function _cone(x, y, z, r, h, col) {
  const [cx, cy] = P(x, y, z), rx = r * A * 1.4142, ry = r * B * 1.4142;
  return pt(x, y, z, `<path d="M${q(cx - rx)} ${q(cy)}A${q(rx)} ${q(ry)} 0 0 0 ${q(cx + rx)} ${q(cy)}L${q(cx)} ${q(cy - h * Z)}z" fill="${r >= 0.5 ? roof(col) : col}"/><path d="M${q(cx - rx)} ${q(cy)}A${q(rx)} ${q(ry)} 0 0 0 ${q(cx)} ${q(cy + ry)}L${q(cx)} ${q(cy - h * Z)}z" fill="${shade(col, 0.84)}"/>`);
}
function _dome(x, y, z, r, col, hh = 1) {
  const [cx, cy] = P(x, y, z), rx = r * A * 1.4142, ry = r * B * 1.4142;
  return pt(x, y, z, `<path d="M${q(cx - rx)} ${q(cy)}A${q(rx)} ${q(r * Z * 1.25 * hh)} 0 0 1 ${q(cx + rx)} ${q(cy)}A${q(rx)} ${q(ry)} 0 0 1 ${q(cx - rx)} ${q(cy)}z" fill="${r >= 0.5 ? roof(col) : col}"/>`
    + `<path d="M${q(cx)} ${q(cy - r * Z * 1.25 * hh)}A${q(rx)} ${q(r * Z * 1.25 * hh)} 0 0 0 ${q(cx - rx)} ${q(cy)}A${q(rx)} ${q(ry)} 0 0 0 ${q(cx)} ${q(cy + ry)}z" fill="${shade(col, 0.86)}"/>`
    + `<path d="M${q(cx + rx * 0.55)} ${q(cy - r * Z * 0.5 * hh)}q${q(-rx * 0.12)} ${q(-r * Z * 0.4 * hh)} ${q(-rx * 0.4)} ${q(-r * Z * 0.5 * hh)}" stroke="#fff" stroke-width="1" fill="none" opacity=".5" stroke-linecap="round"/>`);
}
function _ball(x, y, z, r, col) {
  const [cx, cy] = P(x, y, z);
  return pt(x, y, z, `<circle cx="${q(cx)}" cy="${q(cy)}" r="${q(r * U)}" fill="${col}"/><circle cx="${q(cx + r * U * 0.3)}" cy="${q(cy - r * U * 0.3)}" r="${q(r * U * 0.35)}" fill="#fff" opacity=".35"/>`);
}

/* ---------- ground ---------- */
export const flat = (x, y, w, d, col, z = 0.02, k = -5) => gnd(x, y, w, d, mk(k, poly([[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]], w * d >= 16 ? grad(col, 'h') : col)));
export function water(x, y, w, d, k = -4) {
  let s = poly([[x, y, 0.02], [x + w, y, 0.02], [x + w, y + d, 0.02], [x, y + d, 0.02]], w * d >= 16 ? grad(M.water, 'h') : M.water);
  for (let i = 0; i < 3; i++) { const a = x + w * (0.15 + i * 0.3), b = y + d * (0.3 + (i % 2) * 0.35); s += line(w > d ? [[a, b, 0.03], [a + w * 0.14, b, 0.03]] : [[b - y + x, a - x + y, 0.03], [b - y + x, a - x + y + d * 0.14, 0.03]], '#fff', 1, ' opacity=".7"'); }
  return gnd(x, y, w, d, mk(k, s));
}
export function road(x, y, w, d, k = -4) {
  const along = w > d; let s = poly([[x, y, 0.02], [x + w, y, 0.02], [x + w, y + d, 0.02], [x, y + d, 0.02]], '#B5B4B6');
  s += along ? line([[x + 0.3, y + d / 2, 0.03], [x + w - 0.3, y + d / 2, 0.03]], '#fff', 0.8, ' stroke-dasharray="3 3"') : line([[x + w / 2, y + 0.3, 0.03], [x + w / 2, y + d - 0.3, 0.03]], '#fff', 0.8, ' stroke-dasharray="3 3"');
  return gnd(x, y, w, d, mk(k, s));
}
export function beds(x, y, w, d, rows, col = M.leaf) {
  let s = box(x, y, 0, w, d, 0.3, M.soil).s;
  const n = Math.max(2, Math.round(w / 1.2));
  for (let i = 0; i < rows; i++) for (let j = 0; j < n; j++) {
    const [px, py] = P(x + (j + 0.5) * w / n, y + (i + 0.5) * d / rows, 0.55);
    s += `<circle cx="${q(px)}" cy="${q(py)}" r="${q(U * 0.4)}" fill="${(i + j) % 2 ? col : shade(col, 1.12)}"/>`;
  }
  return rcb(x, y, w, d, 0, s);
}
// A wall or fence round a yard: the two far sides and the two near sides are
// separate parts, so what stands inside is drawn between them.
export function yard(x, y, w, d, h, col, o = {}) {
  const t = o.t || 0.35, g = o.gate; // gate: 0..1 along the left front
  const back = box(x, y, 0, w, t, h, col).s + box(x, y, 0, t, d, h, col).s;
  let front = box(x + w - t, y, 0, t, d, h, col).s;
  if (g === undefined) front += box(x, y + d - t, 0, w, t, h, col).s;
  else { const a = w * g - 0.8, b = w * g + 0.8; front += box(x, y + d - t, 0, a, t, h, col).s + box(x + b, y + d - t, 0, w - b, t, h, col).s; }
  return [gnd(x, y, w, d, mk(-3, back)), mk(99, front)];
}
export function fence(x, y, w, d, col = '#8A9598') {
  const rail = z => [[x, y + d, z], [x + w, y + d, z], [x + w, y, z]];
  const backR = z => [[x, y + d, z], [x, y, z], [x + w, y, z]];
  return [gnd(x, y, w, d, mk(-3, line(backR(0.8), col, 0.7) + line(backR(0.4), col, 0.5))), mk(99, line(rail(0.8), col, 0.8) + line(rail(0.4), col, 0.5))];
}
export function hill(x, y, r, h, col = M.grass) {
  const [cx, cy] = P(x, y, 0), rx = r * A * 1.4142, ry = r * B * 1.4142;
  return mk(x + y - r * 0.6, `<path d="M${q(cx - rx)} ${q(cy)}C${q(cx - rx * 0.7)} ${q(cy - h * Z * 1.2)} ${q(cx + rx * 0.7)} ${q(cy - h * Z * 1.2)} ${q(cx + rx)} ${q(cy)}A${q(rx)} ${q(ry)} 0 0 1 ${q(cx - rx)} ${q(cy)}z" fill="${col}"/><path d="M${q(cx)} ${q(cy - h * Z * 0.9)}C${q(cx + rx * 0.5)} ${q(cy - h * Z * 0.9)} ${q(cx + rx * 0.9)} ${q(cy - h * Z * 0.3)} ${q(cx + rx)} ${q(cy)}A${q(rx)} ${q(ry)} 0 0 1 ${q(cx)} ${q(cy + ry)}z" fill="${shade(col, 0.9)}"/>`, [x - r * 0.7, y - r * 0.7, x + r * 0.7, y + r * 0.7]);
}

/* ---------- plants ---------- */
const gsh = (bx, by, r) => `<ellipse cx="${q(bx - r * 0.9)}" cy="${q(by)}" rx="${q(r * 1.25)}" ry="${q(r * 0.44)}" fill="${DUSK[2]}" opacity=".12"/><ellipse cx="${q(bx - r * 0.5)}" cy="${q(by)}" rx="${q(r * 0.75)}" ry="${q(r * 0.32)}" fill="${DUSK[0]}" opacity=".2"/>`;
export function tree(x, y, s = 1.2, col = M.leaf, z = 0) {
  const [bx, by] = P(x, y, z), ty = by - s * 2 * U, r = s * U * 0.95;
  return pt(x, y, z, (z ? '' : gsh(bx, by, r * 0.9)) + `<line x1="${q(bx)}" y1="${q(by)}" x2="${q(bx)}" y2="${q(ty)}" stroke="#6E4F3C" stroke-width="2.2"/>`
    + `<circle cx="${q(bx)}" cy="${q(ty - s * U * 0.3)}" r="${q(r)}" fill="${shade(col, 0.84)}"/>`
    + `<circle cx="${q(bx + r * 0.14)}" cy="${q(ty - s * U * 0.3 - r * 0.14)}" r="${q(r * 0.84)}" fill="${col}"/>`
    + `<circle cx="${q(bx + s * U * 0.34)}" cy="${q(ty - s * U * 0.66)}" r="${q(s * U * 0.4)}" fill="${shade(col, 1.14)}"/>`);
}
export function pine(x, y, s = 1.2, col = M.leafD, z = 0) {
  const [bx, by] = P(x, y, z), w = s * U * 0.8;
  let o = `<line x1="${q(bx)}" y1="${q(by)}" x2="${q(bx)}" y2="${q(by - s * U)}" stroke="#8E6A4C" stroke-width="2"/>`;
  for (let i = 0; i < 3; i++) { const yy = by - s * U * (0.6 + i * 0.75), ww = w * (1 - i * 0.25); o += `<path d="M${q(bx - ww)} ${q(yy)}L${q(bx)} ${q(yy - s * U * 1.2)}L${q(bx + ww)} ${q(yy)}z" fill="${shade(col, 1 + i * 0.07)}"/>`; }
  return pt(x, y, z, (z ? '' : gsh(bx, by, w)) + o);
}
export function palm(x, y, s = 1.2, col = M.leafD, z = 0) {
  const [bx, by] = P(x, y, z), ty = by - s * 3.2 * U;
  let o = `<path d="M${q(bx)} ${q(by)}Q${q(bx + 2)} ${q((by + ty) / 2)} ${q(bx + 1)} ${q(ty)}" stroke="#A98A6B" stroke-width="2.2" fill="none"/>`;
  for (const [dx, dy] of [[-10, 2], [-7, -6], [0, -9], [7, -6], [10, 2]]) o += `<path d="M${q(bx + 1)} ${q(ty)}q${q(dx * s * 0.5)} ${q(dy * s - 2)} ${q(dx * s)} ${q(dy * s * 0.4 + 2)}" stroke="${col}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
  return pt(x, y, z, o);
}
// Italian umbrella pine.
export function brolly(x, y, s = 1.3, col = M.leafD, z = 0) {
  const [bx, by] = P(x, y, z), ty = by - s * 3 * U;
  return pt(x, y, z, `<line x1="${q(bx)}" y1="${q(by)}" x2="${q(bx)}" y2="${q(ty)}" stroke="#8E6A4C" stroke-width="2"/><ellipse cx="${q(bx)}" cy="${q(ty)}" rx="${q(s * U * 1.4)}" ry="${q(s * U * 0.6)}" fill="${col}"/><ellipse cx="${q(bx - s * 3)}" cy="${q(ty - s * 2)}" rx="${q(s * U * 0.8)}" ry="${q(s * U * 0.3)}" fill="${shade(col, 1.14)}"/>`);
}
export function bush(x, y, s = 0.6, col = M.leaf, z = 0) {
  const [bx, by] = P(x, y, z + s * 0.6);
  return pt(x, y, z, `<circle cx="${q(bx)}" cy="${q(by)}" r="${q(s * U)}" fill="${shade(col, 0.86)}"/><circle cx="${q(bx + s)}" cy="${q(by - s)}" r="${q(s * U * 0.82)}" fill="${col}"/><circle cx="${q(bx + s * 2.2)}" cy="${q(by - s * 2.2)}" r="${q(s * U * 0.4)}" fill="${shade(col, 1.14)}"/>`);
}

/* ---------- small things ---------- */
export function glasshouse(x, y, z, w, d, h, r = 1.2) {
  const g = M.glass;
  let s = box(x, y, z, w, d, h, g, { noTop: true }).s;
  let p = ''; for (let i = 1; i < w; i += 1.1) p += `M${r2(i)} 0V${r2(h)}`;
  s += onL(x, y + d, z, `<path d="${p}M0 ${r2(h * 0.5)}H${r2(w)}" stroke="#fff" stroke-width=".6" vector-effect="non-scaling-stroke" fill="none"/>`);
  s += roofX(x, y, z + h, w, d, r, '#D9ECEE', g, 0.1);
  return rcb(x, y, w, d, z, s);
}
export function chimney(x, y, z, h, col = M.brick, smoke = true, r = 0.42) {
  let s = cyl(x, y, z, r, h, col).s + cyl(x, y, z + h - 0.5, r * 1.15, 0.4, shade(col, 0.8)).s;
  if (smoke) { const [cx, cy] = P(x, y, z + h); s += `<g class="smoke" opacity=".8"><circle cx="${q(cx + 3)}" cy="${q(cy - 6)}" r="4" fill="#fff"/><circle cx="${q(cx + 8)}" cy="${q(cy - 13)}" r="5.2" fill="#fff"/><circle cx="${q(cx + 15)}" cy="${q(cy - 18)}" r="3.6" fill="#fff"/></g>`; }
  return pt(x, y, z, s);
}
export const stack = (x, y, z, w, h, col = M.brick) => pt(x, y, z, box(x - w / 2, y - w / 2, z, w, w, h, col).s + box(x - w / 2 - 0.1, y - w / 2 - 0.1, z + h, w + 0.2, w + 0.2, 0.25, shade(col, 0.8)).s);
export function tank(x, y, z, r, h, col = M.steel, o = {}) {
  return pt(x, y, z, cyl(x, y, z, r, h, col, { ring: o.ring === undefined ? 2 : o.ring, rc: shade(col, 0.8), rw: 0.6 }).s + dome(x, y, z + h, r, shade(col, 1.05), o.cap || 0.45).s);
}
export function flag(x, y, z, col, h = 4, col2 = null) {
  const [bx, by] = P(x, y, z), ty = by - h * Z;
  let s = `<line x1="${q(bx)}" y1="${q(by)}" x2="${q(bx)}" y2="${q(ty)}" stroke="#7B8588" stroke-width="1.3"/><path class="flag" d="M${q(bx)} ${q(ty)}h12v8h-12z" fill="${col}"/>`;
  if (col2) s += `<path d="M${q(bx)} ${q(ty + 4)}h12v4h-12z" fill="${col2}"/>`;
  return pt(x, y, z, s);
}
export function cross(x, yf, z, col = M.leafD, s = 0.8) {   // a pharmacy or hospital cross on a left front
  return onL(x, yf, z, rect(-s / 3, -s, s * 2 / 3, s * 2, col) + rect(-s, -s / 3, s * 2, s * 2 / 3, col));
}
export function sign(x, y, z, col, text, w = 18) {          // a small board that always faces the viewer
  const [cx, cy] = P(x, y, z);
  return pt(x, y, 0.3, `<rect x="${q(cx - w / 2)}" y="${q(cy - 11)}" width="${w}" height="12" rx="3" fill="${col}"/><text x="${q(cx)}" y="${q(cy - 1.6)}" font-size="9" font-weight="700" font-family="Inter,system-ui,sans-serif" text-anchor="middle" fill="#fff">${text}</text>`);
}
// A standing board on two legs, facing lower left. kind: map | list | chart | grid | tick
export function board(x, y, z, w, h, kind = 'map', col = '#FBF7F0', ink = M.dark) {
  let inner = rect(0, 0, w, h, col, ' rx=".15"') + `<rect x="0" y="0" width="${r2(w)}" height="${r2(h)}" rx=".15" fill="none" stroke="${M.woodD}" stroke-width=".18"/>`;
  if (kind === 'map') {
    const pts = [[0.2, 0.55], [0.35, 0.3], [0.5, 0.65], [0.65, 0.4], [0.82, 0.6], [0.28, 0.78], [0.72, 0.8]];
    inner += `<path d="M${r2(w * 0.1)} ${r2(h * 0.5)}q${r2(w * 0.1)} ${r2(-h * 0.35)} ${r2(w * 0.3)} ${r2(-h * 0.25)}t${r2(w * 0.35)} ${r2(h * 0.05)}q${r2(w * 0.2)} ${r2(h * 0.3)} ${r2(-w * 0.05)} ${r2(h * 0.45)}t${r2(-w * 0.45)} ${r2(h * 0.02)}z" fill="${M.mint}"/>`;
    inner += `<path d="${pts.map((p, i) => (i ? 'L' : 'M') + r2(p[0] * w) + ' ' + r2(p[1] * h)).join('')}" stroke="${ink}" stroke-width=".08" fill="none" opacity=".5"/>`;
    inner += pts.map(p => `<circle cx="${r2(p[0] * w)}" cy="${r2(p[1] * h)}" r=".2" fill="${M.rose}"/>`).join('');
  } else if (kind === 'list' || kind === 'tick') {
    const n = Math.max(3, Math.floor(h / 0.55));
    for (let i = 0; i < n; i++) { const v = h - (i + 0.8) * (h / (n + 0.6)); inner += rect(w * 0.28, v, w * (0.6 - (i % 3) * 0.1), 0.14, ink, ' opacity=".6"') + (kind === 'tick' ? `<circle cx="${r2(w * 0.15)}" cy="${r2(v + 0.07)}" r=".17" fill="${M.leafD}"/>` : rect(w * 0.1, v, 0.14, 0.14, ink, ' opacity=".6"')); }
  } else if (kind === 'chart') {
    for (let i = 0; i < 5; i++) inner += rect(w * (0.12 + i * 0.17), h * 0.12, w * 0.11, h * (0.2 + ((i * 37) % 50) / 100), [M.teal, M.amber, M.rose, M.sky, M.sage][i]);
  } else if (kind === 'grid') {
    let p = ''; for (let i = 1; i < 5; i++) p += `M${r2(w * i / 5)} ${r2(h * 0.1)}V${r2(h * 0.9)}`; for (let i = 1; i < 4; i++) p += `M${r2(w * 0.06)} ${r2(h * i / 4)}H${r2(w * 0.94)}`;
    inner += `<path d="${p}" stroke="${ink}" stroke-width=".07" fill="none" opacity=".55"/>` + rect(w * 0.06, h * 0.75, w * 0.88, h * 0.15, M.sky, ' opacity=".6"');
  }
  const legs = line([[x + 0.3, y, 0], [x + 0.3, y, z]], M.woodD, 1.2) + line([[x + w - 0.3, y, 0], [x + w - 0.3, y, z]], M.woodD, 1.2);
  return rcb(x, y, w, 0.1, 0, (z > 0 ? legs : '') + onL(x, y, z, inner));
}
export function awning(x, yf, z, w, col, out = 1.1) {
  let s = ''; const n = Math.max(3, Math.round(w / 0.9));
  for (let i = 0; i < n; i++) { const a = x + i * w / n, b = a + w / n; s += poly([[a, yf, z], [b, yf, z], [b, yf + out, z - 0.7], [a, yf + out, z - 0.7]], i % 2 ? '#FBF7F0' : col); }
  return s;
}
export function cols(x, y, z, w, h, n, col = '#FBF7F0', t = 0.45) {
  let s = '';
  for (let i = 0; i < n; i++) s += box(x + i * (w - t) / (n - 1), y, z, t, t, h, col).s;
  return rcb(x, y, w, 0.45, 0, s);
}
// A temple front: columns and a pediment, standing in front of a left face.
export function portico(x, y, z, w, h, n, col = '#FBF7F0', dp = 1.2) {
  return rcb(x, y, w, dp, 0, cols(x, y + dp - 0.45, z, w, h, n, col).s + box(x - 0.15, y, z + h, w + 0.3, dp, 0.45, col).s + roofY(x - 0.15, y, z + h + 0.45, w + 0.3, dp, Math.min(1.6, w * 0.22), shade(col, 0.9), col, 0));
}
export function steps(x, y, w, n = 3, col = M.stone) {
  let s = '';
  for (let i = 0; i < n; i++) s += box(x, y + i * 0.35, 0, w, 0.35, (n - i) * 0.25, col).s;
  return rcb(x, y, w, n * 0.35, 0, s);
}
export function van(x, y, col = '#FBF7F0', len = 2.2) {
  return rcb(x, y, len + 0.7, 1.1, 0, box(x, y, 0.25, len, 1.1, 1.1, col).s + box(x + len, y, 0.25, 0.7, 1.1, 0.8, shade(col, 0.92)).s
    + onL(x, y + 1.1, 0, `<circle cx=".5" cy=".28" r=".28" fill="${M.dark}"/><circle cx="${r2(len + 0.2)}" cy=".28" r=".28" fill="${M.dark}"/>`));
}
export const truck = (x, y, col = '#FBF7F0', cab = M.sky) => rcb(x, y, 4.4, 1.2, 0, box(x, y, 0.3, 3.4, 1.2, 1.5, col).s + box(x + 3.5, y, 0.3, 0.9, 1.2, 1.1, cab).s
  + onL(x, y + 1.2, 0, `<circle cx=".6" cy=".3" r=".3" fill="${M.dark}"/><circle cx="2.6" cy=".3" r=".3" fill="${M.dark}"/><circle cx="4" cy=".3" r=".3" fill="${M.dark}"/>`));
export function crate(x, y, z, s = 0.9, col = M.wood) {
  return rcb(x, y, s, s, z, box(x, y, z, s, s, s * 0.8, col).s + onL(x, y + s, z, rect(0, s * 0.3, s, 0.1, shade(col, 0.7))));
}
export function container(x, y, z, col, len = 3, along = 'x') {
  const w = along === 'x' ? len : 1.2, d = along === 'x' ? 1.2 : len;
  let s = box(x, y, z, w, d, 1.2, col).s; let p = '';
  for (let i = 0.3; i < (along === 'x' ? w : d); i += 0.4) p += `M${r2(i)} .1V1.1`;
  s += (along === 'x' ? onL(x, y + d, z, `<path d="${p}" stroke="${shade(col, 0.8)}" stroke-width=".06" fill="none"/>`) : onR(x + w, y, z, `<path d="${p}" stroke="${shade(col, 0.7)}" stroke-width=".06" fill="none"/>`));
  return rcb(x, y, w, d, z, s);
}
export function person(x, y, col = '#FBF7F0', s = 1.5, z = 0) {
  const [bx, by] = P(x, y, z);
  return pt(x, y, z, `<path d="M${q(bx - 1.6 * s)} ${q(by)}l${q(0.5 * s)} ${q(-5.5 * s)}h${q(2.2 * s)}l${q(0.5 * s)} ${q(5.5 * s)}z" fill="${col}"/><circle cx="${q(bx)}" cy="${q(by - 7.2 * s)}" r="${q(1.7 * s)}" fill="#E9C3A4"/><path d="M${q(bx - 1.7 * s)} ${q(by - 7.6 * s)}a${q(1.7 * s)} ${q(1.7 * s)} 0 0 1 ${q(3.4 * s)} 0z" fill="#5B4A44"/>`);
}
export function robot(x, y, z = 0, col = M.amber, s = 1.5) {
  const [bx, by] = P(x, y, z);
  return pt(x, y, z, `<ellipse cx="${q(bx)}" cy="${q(by)}" rx="${q(3.2 * s)}" ry="${q(1.7 * s)}" fill="${M.dark}"/><path d="M${q(bx)} ${q(by)}l${q(-1.5 * s)} ${q(-7 * s)}l${q(6 * s)} ${q(-3 * s)}l${q(2.5 * s)} ${q(4 * s)}" stroke="${col}" stroke-width="${q(2.2 * s)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${q(bx - 1.5 * s)}" cy="${q(by - 7 * s)}" r="${q(1.3 * s)}" fill="${M.dark}"/><circle cx="${q(bx + 4.5 * s)}" cy="${q(by - 10 * s)}" r="${q(1.1 * s)}" fill="${M.dark}"/>`);
}
export function plane(x, y, z, col = '#FBF7F0', s = 1.5) {
  const [bx, by] = P(x, y, z);
  return pt(x, y, z, `<g class="fly"><path d="M${q(bx - 5 * s)} ${q(by + 1 * s)}L${q(bx + 5 * s)} ${q(by - 1.5 * s)}M${q(bx - 1 * s)} ${q(by - 4.5 * s)}L${q(bx + 1.5 * s)} ${q(by + 4 * s)}" stroke="${M.dark}" stroke-width="${q(3 * s)}" stroke-linecap="round" opacity=".55"/><path d="M${q(bx - 5 * s)} ${q(by + 1 * s)}L${q(bx + 5 * s)} ${q(by - 1.5 * s)}" stroke="${col}" stroke-width="${q(1.8 * s)}" stroke-linecap="round"/><path d="M${q(bx - 1 * s)} ${q(by - 4.5 * s)}L${q(bx + 1.5 * s)} ${q(by + 4 * s)}" stroke="${M.rose}" stroke-width="${q(1.5 * s)}" stroke-linecap="round"/><path d="M${q(bx - 5 * s)} ${q(by - 1 * s)}l${q(0.8 * s)} ${q(3.4 * s)}" stroke="${M.rose}" stroke-width="${q(1.1 * s)}" stroke-linecap="round"/></g>`);
}
// A ship lying along x. kind: 'sail' | 'cargo' | 'boat'
export function ship(x, y, len, kind = 'sail', col = M.wood) {
  const w = kind === 'boat' ? 0.9 : len * 0.22, h = kind === 'boat' ? 0.45 : len * 0.12;
  const hull = poly([[x, y + w / 2, h], [x + len * 0.15, y, h], [x + len * 0.85, y, h], [x + len, y + w / 2, h], [x + len * 0.85, y + w, h], [x + len * 0.15, y + w, h]], shade(col, 1.12))
    + poly([[x, y + w / 2, h], [x + len * 0.15, y + w, h], [x + len * 0.85, y + w, h], [x + len, y + w / 2, h], [x + len * 0.85, y + w * 0.75, 0], [x + len * 0.18, y + w * 0.75, 0]], col);
  let s = hull;
  if (kind === 'sail') {
    for (const [f, mh] of [[0.28, 0.75], [0.52, 0.95], [0.76, 0.7]]) {
      const mx = x + len * f, my = y + w / 2, H = len * mh;
      s += line([[mx, my, h], [mx, my, h + H]], M.woodD, 1.1)
        + poly([[mx, my - w * 0.9, h + H * 0.2], [mx, my + w * 0.9, h + H * 0.2], [mx, my + w * 0.75, h + H * 0.55], [mx, my - w * 0.75, h + H * 0.55]], '#FBF7F0')
        + poly([[mx, my - w * 0.7, h + H * 0.6], [mx, my + w * 0.7, h + H * 0.6], [mx, my + w * 0.55, h + H * 0.9], [mx, my - w * 0.55, h + H * 0.9]], '#F3ECE0');
    }
    s += line([[x + len, y + w / 2, h], [x + len + len * 0.14, y + w / 2, h + len * 0.1]], M.woodD, 1);
  } else if (kind === 'cargo') {
    const cs = [M.rose, M.sky, M.amber, M.sage, M.violet];
    for (let i = 0; i < 4; i++) s += box(x + len * (0.2 + i * 0.13), y + w * 0.15, h, len * 0.12, w * 0.7, 0.8 + (i % 2) * 0.6, cs[i % 5]).s;
    s += box(x + len * 0.76, y + w * 0.2, h, len * 0.1, w * 0.6, 1.8, '#FBF7F0').s;
  } else {
    s += line([[x + len * 0.5, y + w / 2, h], [x + len * 0.5, y + w / 2, h + 2.2]], M.woodD, 0.9) + poly([[x + len * 0.5, y + w / 2, h + 2.2], [x + len * 0.5, y + w / 2, h + 0.5], [x + len * 0.95, y + w / 2, h + 0.5]], '#FBF7F0');
  }
  return rcb(x, y, len, w, 0, s);
}
// A cloth, a curtain or a scroll hung on a left front.
export const hung = (x, yf, z, w, h, col) => onL(x, yf, z, `<path d="M0 ${r2(h)}h${r2(w)}v${r2(-h * 0.85)}q${r2(-w * 0.25)} ${r2(-h * 0.2)} ${r2(-w * 0.5)} 0t${r2(-w * 0.5)} 0z" fill="${col}"/>`);
export function clock(x, yf, z, r = 0.6) {
  return onL(x, yf, z, `<circle r="${r}" fill="#FBF7F0"/><circle r="${r}" fill="none" stroke="${M.dark}" stroke-width=".1"/><path d="M0 0V${r2(r * 0.7)}M0 0H${r2(r * 0.5)}" stroke="${M.dark}" stroke-width=".1"/>`);
}
// Timber framing drawn over a left front and a right front.
export function timber(x, y, z, w, d, h, col = M.woodD) {
  const f = len => { let p = `M0 0H${r2(len)}M0 ${r2(h)}H${r2(len)}M0 ${r2(h / 2)}H${r2(len)}`; const n = Math.max(2, Math.round(len / 1.3)); for (let i = 0; i <= n; i++) p += `M${r2(i * len / n)} 0V${r2(h)}`; for (let i = 0; i < n; i += 2) p += `M${r2(i * len / n)} 0L${r2((i + 1) * len / n)} ${r2(h / 2)}`; return `<path d="${p}" stroke="${col}" stroke-width=".16" fill="none"/>`; };
  return onL(x, y + d, z, f(w)) + onR(x + w, y, z, f(d));
}
// Lit, coloured strip on a left front (a glowing floor, a shop fascia).
export const strip = (x, yf, z, w, h, col, op = 1) => onL(x, yf, z, rect(0, 0, w, h, col, ` opacity="${op}"`));
export const stripR = (xf, y, z, w, h, col, op = 1) => onR(xf, y, z, rect(0, 0, w, h, col, ` opacity="${op}"`));
export const txtL = (x, yf, z, text, size = 0.9, col = '#fff') => onL(x, yf, z, `<text transform="scale(1 -1)" font-size="${size}" font-weight="700" font-family="Inter,system-ui,sans-serif" fill="${col}">${text}</text>`);

const wide = (p, r) => mk(p.k, p.s, [p.b[0] - r, p.b[1] - r, p.b[2] + r, p.b[3] + r]);
export const cyl = (x, y, z, r, ...a) => wide(_cyl(x, y, z, r, ...a), r);
export const cone = (x, y, z, r, ...a) => wide(_cone(x, y, z, r, ...a), r);
export const dome = (x, y, z, r, ...a) => wide(_dome(x, y, z, r, ...a), r);
export const ball = (x, y, z, r, ...a) => wide(_ball(x, y, z, r, ...a), r);

// Put a building's parts in drawing order: ground first, then far before near.
export function order(parts) {
  parts = parts.flat(3).filter(Boolean);
  const g = parts.filter(p => !p.b).sort((a, b) => a.k - b.k);
  const rest = parts.filter(p => p.b).sort((a, b) => a.k - b.k);
  const e = 0.01, beh = (a, b) => a.b[2] <= b.b[0] + e || a.b[3] <= b.b[1] + e;
  const out = [];
  while (rest.length) {
    let i = rest.findIndex(a => !rest.some(b => b !== a && beh(b, a) && !beh(a, b)));
    if (i < 0) i = 0;
    out.push(rest[i]); rest.splice(i, 1);
  }
  const sh = SH.length ? [0, 1, 2].map(i => `<g fill="${DUSK[2 - i]}" opacity="${[0.13, 0.15, 0.2][i]}">${SH.map(p => (p[i] ? `<polygon points="${p[i]}"/>` : '')).join('')}</g>`).join('') : '';
  const defs = GR.size ? `<defs>${[...GR.values()].join('')}</defs>` : '';
  SH = []; GR = new Map();
  return defs + g.filter(p => p.k < 50).map(p => p.s).join('') + sh + [...out, ...g.filter(p => p.k >= 50)].map(p => p.s).join('');
}
