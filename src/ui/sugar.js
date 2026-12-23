// Sugar work: the macarons, flowers, butterflies and bows the counter is made
// of. Every function returns an SVG string, so the same art serves the shelf
// (drawn once into a canvas), the patients' slips and the market hall.

// Each formulary class keeps its letter and its shape and becomes a macaron.
// shell: the biscuit, dark: letter and shade, fill: the cream in the middle.
export const SHELL = {
  A: { shell: '#A9CB8E', dark: '#35562B', fill: '#FBF3DC', trim: 'sprig' },
  C: { shell: '#F0929A', dark: '#7A1F33', fill: '#FFF1EC', trim: 'rose' },
  J: { shell: '#6F86CC', dark: '#1B2A66', fill: '#FDF6EA', trim: 'daisy' },
  N: { shell: '#BFA4E2', dark: '#4A2A78', fill: '#FBF1F6', trim: 'wing' },
  R: { shell: '#84D3C9', dark: '#0F5550', fill: '#FFF8EE', trim: 'wingB' },
  M: { shell: '#F7B27E', dark: '#7A3A0C', fill: '#FFF6E6', trim: 'blossom' },
  D: { shell: '#F6DCC8', dark: '#77452F', fill: '#F7C1B8', trim: 'rose' },
  P: { shell: '#D3DB84', dark: '#4D550F', fill: '#FFFBE8', trim: 'sprig' },
  B: { shell: '#CB6A80', dark: '#4F0E22', fill: '#FBDDE0', trim: 'daisy' },
  H: { shell: '#F8DC7C', dark: '#6B4A00', fill: '#FFF9E6', trim: 'wing' },
  G: { shell: '#E9A0D6', dark: '#6E1F5C', fill: '#FFF1F8', trim: 'rose' },
  S: { shell: '#8FE6EC', dark: '#0E5560', fill: '#FFF8EE', trim: 'daisy' },
  V: { shell: '#CFC8BF', dark: '#4A443D', fill: '#FFF8EE', trim: 'sprig' },
  L: { shell: '#C4A48E', dark: '#523624', fill: '#FFF6EA', trim: 'wing' },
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
  oval: ['<ellipse cx="50" cy="43" rx="24" ry="32" KK/>', 0],
  eye: ['<path d="M13 43Q50 7 87 43Q50 79 13 43z" KK/>', 0],
  cross: ['<path d="M37 12H63V30H81V56H63V74H37V56H19V30H37z" KK/>', 0],
  pent: ['<path d="M50 10L83 35 70 73H30L17 35z" KK/>', 3],
};
const form = (shape, attrs) => FORM[shape][0].replace('KK', attrs);
// The outline of a class for the renderer (pill-bake.js); without attributes, how far its letter sits from the middle.
export const formArt = (shape, attrs) => (attrs === undefined ? FORM[shape][1] : form(shape, attrs));

/* ---------- board skins ----------
   One rule for the eye: the board's ground and its pills sit at opposite ends
   of the value scale, so the pills read by lightness first and hue second.
   Nothing on a pill is pure white, and only the letter is fully dark (or
   fully light), so 49 of them do not glare. */
export const SKINS = {
  macaron: { name: 'Macaron box', look: 'macaron', sel: '#FFFFFF', hint: '#FFD779' },
  drawer: { name: 'Apothecary drawer', look: 'glaze', sel: '#FFFFFF', hint: '#FFD779' },
  blister: { name: 'Blister pack', look: 'gel', sel: '#B03A66', hint: '#C4861A' },
};
// The deeper pill colours of the gel look, which sits on a pale foil ground.
export const DEEP = { A: '#5E9A6E', C: '#CC5F66', J: '#3B55A6', N: '#8767B5', R: '#3C9C9A', M: '#D07F3F', D: '#C98572', P: '#8C9A36', B: '#A2405A', H: '#C99A2E', G: '#B8559A', S: '#2FA9B8', V: '#8A847C', L: '#8C6A55' };

// Where and how the class letter is written on a pill (in the 100 box).
export function letterStyle(cls, shape, special, look) {
  const dy = FORM[shape][1], c = SHELL[cls];
  const base = { x: 50, y: (special ? 55 : 58) + dy, size: special ? 32 : 42 };
  if (look === 'glaze') return { ...base, size: special ? 28 : 34, y: base.y - 2, fill: shade(c.shell, -.26), lite: shade(c.shell, .55) };
  if (look === 'gel') return { ...base, size: special ? 28 : 34, y: base.y - 2, fill: shade(DEEP[cls], -.2), lite: shade(DEEP[cls], .34) };
  // The letter is pressed into the pill like the imprint on a real tablet: the pill's
  // own colour a step deeper, with a line of light caught on its lower edge.
  return { ...base, size: special ? 28 : 34, y: base.y - 2, fill: shade(c.shell, -.2), lite: shade(c.shell, .6) };
}

// The four special pieces, as things from a pharmacy, drawn in icing over the
// pill (centre 50 43). Each is drawn twice: a soft shadow, then cream and gold.
//   h / v  the snake of the bowl of Hygieia: lies along the line it will eat
//   fly    a dropper: one drop goes to a pill somebody is waiting for
//   bomb   a mortar and pestle: grinds what is around it
//   jar    a potion flask: breaks, and takes every pill of one class
const INK = '#2E2740', CREAM = '#FFF9EC', GOLD = '#E2B765';
const ART = {
  snake: (f, l) => { const body = 'M17 52C21 33 31 33 36 44S50 59 56 45 63 31 73 35'; return `<path d="${body}" fill="none" stroke="${l}" stroke-width="13.5" stroke-linecap="round"/><path d="${body}" fill="none" stroke="${f}" stroke-width="9" stroke-linecap="round"/><path d="M84 38l7 1.500m-7-1.500l6 5" stroke="#E0607C" stroke-width="2.600" stroke-linecap="round" fill="none"/><ellipse cx="76" cy="36" rx="10" ry="8" transform="rotate(12 76 36)" fill="${f}" stroke="${l}" stroke-width="2.400"/><circle cx="78" cy="33.500" r="2.100" fill="${INK}"/><path d="M22 41l5 3M39 49l-4 4M53 50l5 3" stroke="${l}" stroke-width="2.400" stroke-linecap="round"/>`; },
  bomb: (f, l) => `<path d="M58 40L75 17" stroke="${l}" stroke-width="12" stroke-linecap="round"/><path d="M58 40L75 17" stroke="${f}" stroke-width="8" stroke-linecap="round"/><path d="M24 39h52q0 15-13 21l3 6H34l3-6Q24 54 24 39z" fill="${f}" stroke="${l}" stroke-width="2.600" stroke-linejoin="round"/><path d="M22 39h56" stroke="${l}" stroke-width="5" stroke-linecap="round"/><path d="M33 47q3 8 10 11" fill="none" stroke="${l}" stroke-width="2.200" stroke-linecap="round" opacity=".8"/>`,
  jar: (f, l) => `<path d="M43 20h14M45 20v14a19 19 0 1 0 10 0V20" fill="${f}" stroke="${l}" stroke-width="2.800" stroke-linejoin="round" stroke-linecap="round"/><path d="M33.500 50a16.500 16.500 0 0 0 33 0q-8-5-16.500 0t-16.500 0z" fill="${l}"/><rect x="44" y="12" width="12" height="8" rx="2.500" fill="#C98F5A" stroke="${l}" stroke-width="1.500"/><circle cx="45" cy="57" r="2.400" fill="${f}"/><circle cx="54" cy="60" r="1.700" fill="${f}"/><circle cx="56" cy="43" r="2" fill="${l}"/>`,
  fly: (f, l) => `<g transform="rotate(32 50 43)"><rect x="42" y="12" width="16" height="17" rx="7" fill="#F4A9B8" stroke="${l}" stroke-width="2.400"/><rect x="39" y="27" width="22" height="6" rx="2" fill="${f}" stroke="${l}" stroke-width="2.200"/><path d="M44.500 33h11v20l-5.500 9-5.500-9z" fill="${f}" stroke="${l}" stroke-width="2.400" stroke-linejoin="round"/><path d="M46.500 44h7v8.500l-3.500 5.500-3.500-5.500z" fill="${l}"/></g><path d="M31 62q5 8 0 12.500q-5-4.500 0-12.500z" fill="${f}" stroke="${l}" stroke-width="2" transform="rotate(0)"/>`,
};
export function specialArt(special, shade = true) {
  const key = special === 'h' || special === 'v' ? 'snake' : special, make = ART[key];
  if (!make) return '';
  const turn = special === 'v' ? ' transform="rotate(-90 50 43)"' : '';
  return `<g${turn}>${shade ? `<g transform="translate(0 2.500)" opacity=".32">${make(INK, INK)}</g>` : ''}${make(CREAM, GOLD)}</g>`;
}
// One drop, for the dropper's flight.
export const dropArt = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M50 14q26 34 0 62q-26-28 0-62z" fill="${CREAM}" stroke="${GOLD}" stroke-width="5" stroke-linejoin="round"/><path d="M41 52q1 9 8 12" fill="none" stroke="${GOLD}" stroke-width="4" stroke-linecap="round"/></svg>`;

// special: null | 'h' | 'v' (snake: eats a line) | 'fly' (dropper) | 'bomb' (mortar) | 'jar' (flask: takes a class)
// text: false leaves the letter out, for the canvas, which writes it itself in
// the game's own font (an SVG loaded as an image cannot use web fonts).
let uid = 0;
export function macaron(cls, shape, special = null, text = true, look = 'macaron') {
  const c = SHELL[cls], id = 'm' + (uid++), L = letterStyle(cls, shape, special, look), dy = FORM[shape][1];
  const flat = col => `fill="${col}" stroke="${col}" ${R16}`;
  const up = `fill="url(#${id}g)" stroke="url(#${id}g)" ${R16}`;
  const layer = (y, k, body) => `<g transform="translate(${50 - 50 * k} ${43 - 43 * k + y}) scale(${k})">${body}</g>`;
  const edge = (col, w, dash = '', op = 1, cap = 'round') => form(shape, `fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="${cap}" stroke-linejoin="round"${dash && ` stroke-dasharray="${dash}"`} opacity="${op}"`);
  const top = special ? specialArt(special) : '';
  const txt = text && special !== 'jar' ? `${L.lite ? `<text x="${L.x}" y="${L.y + 1.8}" font-family="Fraunces,Georgia,serif" font-size="${L.size}" font-weight="700" text-anchor="middle" fill="${L.lite}">${cls}</text>` : ''}<text x="${L.x}" y="${L.y}" font-family="Fraunces,Georgia,serif" font-size="${L.size}" font-weight="700" text-anchor="middle" fill="${L.fill}"${L.halo ? ` stroke="${L.halo}" stroke-width="${L.haloW}" paint-order="stroke" stroke-linejoin="round"` : ''}>${cls}</text>` : '';
  const ring = special === 'jar' ? layer(0, .84, form(shape, 'fill="none" stroke="#E2B765" stroke-width="3"')) : '';
  let defs, body;
  if (look === 'gel') { // a glossy pressed pill
    const d = DEEP[cls];
    defs = `<linearGradient id="${id}g" x2="0" y2="1"><stop offset="0" stop-color="${shade(d, .2)}"/><stop offset=".5" stop-color="${d}"/><stop offset="1" stop-color="${shade(d, -.16)}"/></linearGradient>`;
    body = `<ellipse cx="50" cy="86" rx="30" ry="6" fill="#3d4466" opacity=".3"/>
    ${layer(6, .97, form(shape, flat(shade(d, -.32))))}${layer(0, .97, form(shape, up))}
    ${layer(-2, .8, edge('#FFFFFF', 3, '26 400', .5))}`;
  } else if (look === 'glaze') { // a glazed lid
    defs = `<linearGradient id="${id}g" x2="0" y2="1"><stop offset="0" stop-color="${shade(c.shell, .16)}"/><stop offset="1" stop-color="${shade(c.shell, -.1)}"/></linearGradient>`;
    body = `<ellipse cx="50" cy="89" rx="33" ry="6" fill="#1f2b26" opacity=".35"/>
    ${layer(10, .97, form(shape, flat(shade(c.shell, -.34))))}${layer(0, .97, form(shape, up))}
    ${layer(0, .86, edge(shade(c.shell, .4), 1.6, '', .7))}`;
  } else { // a macaron: two biscuits with ruffled feet and cream between
    defs = `<radialGradient id="${id}g" gradientUnits="userSpaceOnUse" cx="42" cy="26" r="64"><stop offset="0" stop-color="${shade(c.shell, .2)}"/><stop offset=".6" stop-color="${c.shell}"/><stop offset="1" stop-color="${shade(c.shell, -.12)}"/></radialGradient>`;
    const foot = edge(shade(c.shell, .16), 18.5) + edge(shade(c.shell, -.2), 18.5, '1.600 2.600', .5, 'butt');
    body = `<ellipse cx="50" cy="90" rx="34" ry="6" fill="#1d2140" opacity=".38"/>
    ${layer(18, .93, form(shape, flat(shade(c.shell, -.26))))}${layer(15.5, .94, foot)}
    ${layer(11.5, .95, form(shape, flat(shade(c.fill, -.08))))}${layer(5, .97, foot)}${layer(0, .95, form(shape, up))}`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true"><defs>${defs}</defs>${body}${ring}${txt}${top}</svg>`;
}
// The quarantined batch: a sealed parcel. A match beside it opens it.
export function giftBox(look = 'macaron') {
  const k = look === 'glaze' ? { box: '#D6B48E', lid: '#E7CBA9', line: '#B08A63', tie: '#8E6F92' }
    : look === 'gel' ? { box: '#C9CEDF', lid: '#E3E6F0', line: '#9AA1BC', tie: '#5FB39B' }
    : { box: '#E3CFC2', lid: '#F3E4D8', line: '#D2B182', tie: '#E79BA3' };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true">
    <ellipse cx="50" cy="90" rx="38" ry="6" fill="#1d2140" opacity=".32"/>
    <rect x="14" y="36" width="72" height="54" rx="7" fill="${k.box}"/><rect x="14" y="36" width="72" height="12" fill="${shade(k.box, -.16)}"/>
    <rect x="9" y="24" width="82" height="20" rx="6" fill="${k.lid}" stroke="${k.line}" stroke-width="1.500"/>
    <rect x="43" y="24" width="14" height="66" fill="${k.tie}"/><rect x="43" y="24" width="4" height="66" fill="${shade(k.tie, .3)}"/>
    ${bow(50, 21, 1.02, k.tie)}</svg>`;
}
// What a pill sits in: a dimple in velvet, a felt-lined compartment, a clear bubble on foil.
export function cellArt(look = 'macaron') {
  const svg = b => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${b}</svg>`;
  if (look === 'glaze') return svg(`<rect width="100" height="100" fill="#D9B892"/><path d="M0 0H100V4H0zM0 0V100H4V0z" fill="#EFD8BC"/><path d="M96 0H100V100H96zM0 96H100V100H0z" fill="#B48F6A"/>
    <rect x="5" y="5" width="90" height="90" rx="5" fill="#4E6A5E"/><rect x="5" y="5" width="90" height="16" rx="5" fill="#2F463C" opacity=".55"/><rect x="5" y="80" width="90" height="15" rx="5" fill="#6C8A7C" opacity=".35"/>`);
  if (look === 'gel') return svg(`<circle cx="50" cy="52" r="44" fill="#8D93AE" opacity=".35"/><circle cx="50" cy="50" r="43.500" fill="#F4F5FA" stroke="#FFFFFF" stroke-width="2"/><path d="M14 44A37 37 0 0 1 44 13" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="50" r="43.500" fill="none" stroke="#A9AEC6" stroke-width="1" opacity=".7"/>`);
  return svg(`<circle cx="50" cy="50" r="45" fill="#5D7CA8" opacity=".3"/><path d="M8 62A44 44 0 0 0 92 62" fill="none" stroke="#FFFFFF" stroke-width="2" opacity=".4" stroke-linecap="round"/>`);
}
// Who sent the order, as one mark in the slip's corner: a wax seal for a
// clinic, an inked stamp for a city, a rosette for a nation, a globe for a country.
export function seal(tier) {
  const scallop = (r, n, col) => { let d = ''; for (let i = 0; i < n; i++) { const a = i * 2 * Math.PI / n; d += `<circle cx="${(16 + Math.cos(a) * r).toFixed(1)}" cy="${(16 + Math.sin(a) * r).toFixed(1)}" r="3.600" fill="${col}"/>`; } return d; };
  const art = [
    '',
    `${scallop(10.5, 10, '#C55F76')}<circle cx="16" cy="16" r="11" fill="#C55F76"/><circle cx="16" cy="16" r="8" fill="none" stroke="#F3B6BF" stroke-width="1"/><path d="M16 10.500v11M10.500 16h11" stroke="#FFF3F1" stroke-width="3" stroke-linecap="round"/>`,
    `<g transform="rotate(-10 16 16)"><circle cx="16" cy="16" r="13" fill="#EEF3FA" stroke="#3F6FA8" stroke-width="2"/><circle cx="16" cy="16" r="9.500" fill="none" stroke="#3F6FA8" stroke-width="1" stroke-dasharray="1.500 1.500"/><path d="M10 21.500V14l6-4 6 4v7.500zM14.500 21.500v-4h3v4" fill="none" stroke="#3F6FA8" stroke-width="1.700" stroke-linejoin="round"/></g>`,
    `<path d="M11 22l-3 9 5-2 3 3 3-3 5 2-3-9z" fill="#C99A2E"/>${scallop(10.5, 12, '#E3B84E')}<circle cx="16" cy="15" r="10.500" fill="#E3B84E"/><path d="M16 8.500l2 4.300 4.700.5-3.500 3.200 1 4.600-4.200-2.400-4.200 2.400 1-4.600-3.500-3.200 4.700-.5z" fill="#FFF8E1"/>`,
    `<circle cx="16" cy="16" r="13" fill="#5A5FA8"/><circle cx="16" cy="16" r="9" fill="none" stroke="#E9E6FB" stroke-width="1.400"/><ellipse cx="16" cy="16" rx="4" ry="9" fill="none" stroke="#E9E6FB" stroke-width="1.400"/><path d="M7 16h18M8.500 11.500h15M8.500 20.500h15" stroke="#E9E6FB" stroke-width="1.200"/>`,
  ][tier] || '';
  return art && `<svg class="seal" viewBox="0 0 32 32" aria-hidden="true">${art}</svg>`;
}
export const asUrl = svg => 'data:image/svg+xml,' + encodeURIComponent(svg);
