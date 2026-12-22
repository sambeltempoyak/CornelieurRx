// Sugar work: the macarons, flowers, butterflies and bows the counter is made
// of. Every function returns an SVG string, so the same art serves the shelf
// (drawn once into a canvas), the patients' slips and the market hall.

// Each formulary class keeps its letter and its shape and becomes a macaron.
// shell: the biscuit, dark: letter and shade, fill: the cream in the middle.
export const SHELL = {
  A: { shell: '#A9CB8E', dark: '#35562B', fill: '#FBF3DC', trim: 'sprig' },
  C: { shell: '#F0929A', dark: '#7A1F33', fill: '#FFF1EC', trim: 'rose' },
  J: { shell: '#8FB4E0', dark: '#1F3F70', fill: '#FDF6EA', trim: 'daisy' },
  N: { shell: '#BFA4E2', dark: '#4A2A78', fill: '#FBF1F6', trim: 'wing' },
  R: { shell: '#84D3C9', dark: '#0F5550', fill: '#FFF8EE', trim: 'wingB' },
  M: { shell: '#F7B27E', dark: '#7A3A0C', fill: '#FFF6E6', trim: 'blossom' },
  D: { shell: '#F6DCC8', dark: '#77452F', fill: '#F7C1B8', trim: 'rose' },
  P: { shell: '#D3DB84', dark: '#4D550F', fill: '#FFFBE8', trim: 'sprig' },
  B: { shell: '#CB6A80', dark: '#4F0E22', fill: '#FBDDE0', trim: 'daisy' },
  H: { shell: '#F8DC7C', dark: '#6B4A00', fill: '#FFF9E6', trim: 'wing' },
};

const shade = (hex, k) => { // k<0 darker, k>0 lighter
  const n = parseInt(hex.slice(1), 16), t = k < 0 ? 0 : 255, a = Math.abs(k);
  return '#' + [16, 8, 0].map(s => Math.round(((n >> s) & 255) * (1 - a) + t * a).toString(16).padStart(2, '0')).join('');
};

/* ---------- little pieces ---------- */
export function flower(x, y, r, col, mid = '#F8D47A') {
  let p = '';
  for (let i = 0; i < 5; i++) p += `<ellipse cx="0" cy="${-r * .56}" rx="${r * .4}" ry="${r * .5}" transform="rotate(${i * 72})"/>`;
  return `<g transform="translate(${x} ${y})"><g fill="${shade(col, -.22)}" transform="translate(0 ${r * .13})" opacity=".55">${p}</g><g fill="${col}" stroke="${shade(col, .5)}" stroke-width="${r * .07}">${p}</g><circle r="${r * .24}" fill="${mid}"/></g>`;
}
export function leaf(x, y, s, rot, col = '#9DBF86') {
  return `<path transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M0 0C3-5 9-6 14-3 11 3 5 4 0 0z" fill="${col}" stroke="${shade(col, .4)}" stroke-width=".6"/>`;
}
export function butterfly(x, y, s, rot = 0, a = '#F6B3C4', b = '#B9C9EC') {
  const wing = `<path d="M0 0C2-10 12-15 16-9 18-4 10 1 0 1z" fill="${a}" stroke="#fff" stroke-width=".8"/><path d="M0 1C8 0 13 4 11 9 8 13 2 8 0 2z" fill="${b}" stroke="#fff" stroke-width=".8"/><path d="M2-2Q8-9 13-8M2 2Q7 3 9 7" stroke="#fff" stroke-width=".7" fill="none" opacity=".8"/>`;
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><g opacity=".18" transform="translate(1 3)"><path d="M0 0C2-10 12-15 16-9 18-4 10 1 0 1zM0 0C-2-10-12-15-16-9-18-4-10 1 0 1z" fill="#4b3a55"/></g>${wing}<g transform="scale(-1 1)">${wing}</g><path d="M0-4V7" stroke="#C99A86" stroke-width="1.8" stroke-linecap="round"/></g>`;
}
export function bow(x, y, s, col = '#F3C2BE') {
  const d = shade(col, -.16), l = shade(col, .42);
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-3 3L-17 27-10 25-7 31 1 5zM3 3L17 27 10 25 7 31-1 5z" fill="${d}"/>
    <path d="M0 0C-8-13-27-14-27-3-27 9-9 10 0 2z" fill="${col}"/><path d="M0 0C8-13 27-14 27-3 27 9 9 10 0 2z" fill="${col}"/>
    <path d="M-4 0C-11-7-21-8-22-3-19 1-11 2-4 1zM4 0C11-7 21-8 22-3 19 1 11 2 4 1z" fill="${d}" opacity=".75"/>
    <path d="M-7-7Q-16-12-24-7M7-7Q16-12 24-7" stroke="${l}" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <rect x="-5" y="-5" width="10" height="11" rx="4" fill="${shade(col, .12)}"/><path d="M-2-4V5M2-4V5" stroke="${d}" stroke-width=".9"/></g>`;
}

/* ---------- macarons ---------- */
// Outlines in a 100 box, drawn with a thick round stroke so every corner is soft.
const R16 = 'stroke-width="16" stroke-linejoin="round"';
const FORM = {
  circle: ['<circle cx="50" cy="43" r="30" KK/>', 0],
  hex: ['<path d="M50 11L78 27V59L50 75 22 59V27z" KK/>', 0],
  capsule: ['<rect x="16" y="22" width="68" height="42" rx="21" KK/>', 0],
  diamond: ['<path d="M50 9L82 43 50 77 18 43z" KK/>', 0],
  shield: ['<path d="M50 12L77 20V42Q76 62 50 76 24 62 23 42V20z" KK/>', -2],
  heart: ['<path d="M50 75C32 61 19 50 19 34 19 15 42 13 50 28 58 13 81 15 81 34 81 50 68 61 50 75z" KK/>', -3],
  square: ['<rect x="22" y="15" width="56" height="56" rx="6" KK/>', 0],
  tri: ['<path d="M50 14L81 69H19z" KK/>', 9],
  drop: ['<path d="M50 9C66 28 76 39 76 52A26 25 0 0 1 24 52C24 39 34 28 50 9z" KK/>', 7],
  star: ['<path d="M50 10L60 31 83 34 66 50 70 73 50 62 30 73 34 50 17 34 40 31z" KK/>', 3],
};
const form = (shape, attrs) => FORM[shape][0].replace('KK', attrs);

function trim(kind, x, y) {
  switch (kind) {
    case 'sprig': return leaf(x, y + 5, .95, -62) + leaf(x, y + 5, .8, -8, '#7FA96B') + flower(x - 1, y + 4, 7, '#FFF4F0');
    case 'rose': return leaf(x + 2, y + 4, .8, 10) + flower(x, y, 9, '#FFE3E3', '#F0A15E');
    case 'daisy': return flower(x, y, 9.5, '#FFFFFF') + flower(x - 9, y + 7, 5, '#FBD3DA');
    case 'wing': return butterfly(x, y, .72, 18, '#FBD0DC', '#FFF0C9');
    case 'wingB': return butterfly(x, y, .72, 18, '#FFFFFF', '#FAD0D6');
    default: return leaf(x + 1, y + 4, .8, 0) + flower(x, y, 9.5, '#FFD9D2', '#D9705C');
  }
}
// special: null | 'h' | 'v' (clears a line) | 'jar' (clears a class)
let uid = 0;
// text: false leaves the letter out, for the canvas, which writes it itself in
// the game's own font (an SVG loaded as an image cannot use web fonts).
export const letterDy = shape => FORM[shape][1];
export function macaron(cls, shape, special = null, text = true) {
  const c = SHELL[cls], id = 'm' + (uid++), dy = FORM[shape][1];
  const flat = col => `fill="${col}" stroke="${col}" ${R16}`;
  const up = `fill="url(#${id}g)" stroke="url(#${id}g)" ${R16}`;
  let top = '';
  if (special === 'jar') top = butterfly(50, 44, 1.9, 0, '#FFFFFF', '#FFE6A8');
  else if (special) { // two icing arrows show which line it clears
    const arrow = '<path d="M21 34l-9 9 9 9M31 36l-7 7 7 7M79 34l9 9-9 9M69 36l7 7-7 7" stroke-linejoin="round" stroke-linecap="round" fill="none"';
    top = `<g${special === 'v' ? ' transform="rotate(90 50 43)"' : ''}>${arrow} stroke="${c.dark}" stroke-width="8" opacity=".35"/>${arrow} stroke="#fff" stroke-width="5"/></g>`;
  } else top = trim(c.trim, 73, 22);
  const txt = text && special !== 'jar' ? `<text x="${special ? 50 : 47}" y="${58 + dy}" font-family="Fraunces,Georgia,serif" font-size="${special ? 34 : 43}" font-weight="700" text-anchor="middle" fill="${c.dark}" stroke="#fff" stroke-opacity=".7" stroke-width="4.500" paint-order="stroke" stroke-linejoin="round">${cls}</text>` : '';
  const layer = (y, k, body) => `<g transform="translate(${50 - 50 * k} ${43 - 43 * k + y}) scale(${k})">${body}</g>`;
  const edge = (col, w, dash = '', op = 1) => form(shape, `fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${dash && ` stroke-dasharray="${dash}"`} opacity="${op}"`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true"><defs>
    <radialGradient id="${id}g" gradientUnits="userSpaceOnUse" cx="42" cy="24" r="62"><stop offset="0" stop-color="${shade(c.shell, .38)}"/><stop offset=".55" stop-color="${shade(c.shell, .06)}"/><stop offset="1" stop-color="${shade(c.shell, -.1)}"/></radialGradient></defs>
    <ellipse cx="50" cy="90" rx="34" ry="7" fill="#6b4a55" opacity=".22"/>
    ${layer(18, .93, form(shape, flat(shade(c.shell, -.17))))}
    ${layer(15.5, .94, edge(shade(c.shell, .3), 18.5) + edge(shade(c.shell, -.14), 18.5, '1.600 2.600', .55).replace('linecap="round"', 'linecap="butt"'))}
    ${layer(11.5, .95, form(shape, flat(c.fill)))}
    ${layer(5, .97, edge(shade(c.shell, .3), 18.5) + edge(shade(c.shell, -.14), 18.5, '1.600 2.600', .55).replace('linecap="round"', 'linecap="butt"'))}
    ${layer(0, .95, form(shape, up))}
    ${special === 'jar' ? layer(0, .84, form(shape, 'fill="none" stroke="#E2B765" stroke-width="3"')) : ''}
    ${txt}${top}</svg>`;
}
// The quarantined batch: a gift box, still tied. A match beside it opens it.
export function giftBox() {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true">
    <ellipse cx="50" cy="90" rx="38" ry="7" fill="#6b4a55" opacity=".22"/>
    <rect x="14" y="36" width="72" height="54" rx="7" fill="#E9D6C8"/><rect x="14" y="36" width="72" height="12" fill="#CDB3A6" opacity=".5"/>
    <rect x="9" y="24" width="82" height="20" rx="6" fill="#FBEFE4"/><rect x="9" y="24" width="82" height="20" rx="6" fill="none" stroke="#DDBE8A" stroke-width="1.500"/>
    <rect x="43" y="24" width="14" height="66" fill="#EFA9AE"/><rect x="43" y="24" width="4" height="66" fill="#F8CDCB"/>
    ${bow(50, 21, 1.02, '#EFA9AE')}</svg>`;
}
// One compartment of the drawer, with the pleated paper cup a macaron sits in.
export function paperCup() {
  let p = '';
  for (let i = 0; i < 40; i++) {
    const a = i * Math.PI / 20, c = Math.cos(a), s = Math.sin(a);
    p += `M${(50 + c * 34).toFixed(1)} ${(50 + s * 34).toFixed(1)}L${(50 + c * 47).toFixed(1)} ${(50 + s * 47).toFixed(1)}`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="c"><stop offset=".55" stop-color="#D9C6C4"/><stop offset=".78" stop-color="#F1E4DF"/><stop offset="1" stop-color="#FFFAF6"/></radialGradient>
    <linearGradient id="w" x2="0" y2="1"><stop stop-color="#A97F93"/><stop offset=".22" stop-color="#CFA6B1"/><stop offset="1" stop-color="#E2C0C4"/></linearGradient></defs>
    <rect width="100" height="100" fill="#C3D5EA"/><path d="M0 0H100V3H0zM0 0V100H3V0z" fill="#E6EFF8"/><path d="M97 0H100V100H97zM0 97H100V100H0z" fill="#93AECE"/>
    <rect x="4" y="4" width="92" height="92" rx="9" fill="url(#w)"/><circle cx="50" cy="53" r="45" fill="#7d4f68" opacity=".28"/><g transform="translate(3.500 3.500) scale(.93)"><circle cx="50" cy="50" r="47" fill="url(#c)"/><path d="${p}" stroke="#CDB6B2" stroke-width="1.300" opacity=".75"/><circle cx="50" cy="50" r="46.500" fill="none" stroke="#fff" stroke-width="1.500" stroke-dasharray="4 3.300"/></g></svg>`;
}
export const asUrl = svg => 'data:image/svg+xml,' + encodeURIComponent(svg);
