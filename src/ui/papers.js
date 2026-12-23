// The paper an order is written on, by who sends it:
//   0  a neighbour        a till receipt, torn off along its teeth
//   1  a clinic or shop   an invoice, ruled, with an ink stamp
//   2  a hospital         a formal letter on cream paper, with a wax seal
//   3  a national body    a ministry letter with its country's flag as a postage stamp
//   4  a world body       an airmail letter with a stamp of its own work and a postmark
// Drawn to the size the paper has on screen, so nothing is stretched. The small
// signs are invented here: no real emblem is copied, and the red cross, which is
// protected by law, is never used.
const INK = { 1: '#4D6FB3', 2: '#8C2F4E', 3: '#8A5A24', 4: '#B4476E' };

// Signs in a 20 x 20 box, drawn in one colour (currentColor) and a paper colour (var(--p)).
const SIGN = {
  cross: '<path d="M7.500 2.500h5v5h5v5h-5v5h-5v-5h-5v-5h5z"/>',
  tooth: '<path d="M5 3c-3 1-3 5-2 8 1 2 1 6 3 6 2 0 1.500-5 4-5s2 5 4 5c2 0 2-4 3-6 1-3 1-7-2-8-2-.6-3 .6-5 .6S7 2.400 5 3z"/>',
  book: '<path d="M10 5C8 3 5 3 2 3.500V16c3-.5 6-.5 8 1.500 2-2 5-2 8-1.500V3.500C15 3 12 3 10 5z"/><path d="M10 5v12" stroke="var(--p)" stroke-width="1.200"/>',
  ring: '<circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="4.400"/><path d="M10 1.800v4.400M10 13.800v4.400M1.800 10h4.400M13.800 10h4.400" stroke="var(--p)" stroke-width="2"/>',
  house: '<path d="M10 2.500L2 9.500h2.500V17h11V9.500H18z"/><path d="M8.500 17v-4.500h3V17" fill="var(--p)"/>',
  moon: '<path d="M13 2.500A8 8 0 1 0 17.500 14 6.500 6.500 0 0 1 13 2.500z"/>',
  heart: '<path d="M10 17C2 11.500 1.500 7.500 3 5c1.800-2.800 5.600-2 7 .8C11.400 3 15.200 2.200 17 5c1.500 2.500 1 6.500-7 12z"/>',
  eye: '<path d="M1.500 10C5 4.500 15 4.500 18.500 10 15 15.500 5 15.500 1.500 10z"/><circle cx="10" cy="10" r="3" fill="var(--p)"/><circle cx="10" cy="10" r="1.300"/>',
  star: '<path d="M10 2l2.300 5.200 5.700.6-4.300 3.800 1.200 5.600L10 14.300l-4.900 2.900 1.200-5.600L2 7.800l5.700-.6z"/>',
  siren: '<path d="M5 14V9.500a5 5 0 0 1 10 0V14zM3 15.200h14v2.300H3z"/><path d="M10 .8v2M3 4l1.500 1.300M17 4l-1.500 1.300" stroke="currentColor" stroke-width="1.500" stroke-linecap="round"/>',
  baby: '<circle cx="10" cy="6" r="3.700"/><path d="M4 16.500c0-4 2.500-6 6-6s6 2 6 6z"/>',
  bone: '<path d="M4 4.500a2.200 2.200 0 0 1 4-.8 2.200 2.200 0 0 1 0 2.800l5.500 5.500a2.200 2.200 0 1 1 2.300 3.800A2.200 2.200 0 1 1 12 13.500L6.500 8A2.200 2.200 0 1 1 4 4.500z"/>',
  leaf: '<path d="M3 17C2 8 8 2.500 17.500 2.500 17.500 12 12 18 5 15.500"/><path d="M3.500 17L12 8" stroke="var(--p)" stroke-width="1.200"/>',
  globe: '<circle cx="10" cy="10" r="7.500"/><path d="M2.500 10h15M10 2.500c-5 4.500-5 10.500 0 15M10 2.500c5 4.500 5 10.500 0 15M4 5.800h12M4 14.200h12" fill="none" stroke="var(--p)" stroke-width="1"/>',
  kite: '<path d="M11 1.500l5.500 6L9 14 5.500 6z"/><path d="M9 14q-4 0-3 2.200t-3 2.300" fill="none" stroke="currentColor" stroke-width="1.300"/><path d="M11 1.500L9 14M5.500 6l11 1.500" stroke="var(--p)" stroke-width=".9"/>',
  vial: '<path d="M7 2h6v3h-1v2l2 2.500V18H6V9.500L8 7V5H7z"/><path d="M6 11.500h8v3.500H6z" fill="var(--p)"/>',
  crate: '<path d="M10 2l7.500 3.800v8.400L10 18l-7.500-3.800V5.800z"/><path d="M2.500 5.800L10 9.600l7.500-3.800M10 9.600V18" fill="none" stroke="var(--p)" stroke-width="1.200"/>',
  coin: '<circle cx="10" cy="10" r="7.800"/><path d="M10 14.500c-4-2.800-4.300-4.800-3.500-6 .9-1.400 2.800-1 3.500.4.700-1.400 2.600-1.800 3.500-.4.800 1.200.5 3.200-3.500 6z" fill="var(--p)"/>',
  tent: '<path d="M10 3L1.500 17h17z"/><path d="M10 8l-3.500 9h7z" fill="var(--p)"/>',
  pill: '<rect x="1.500" y="6" width="17" height="8" rx="4" transform="rotate(-35 10 10)"/><path d="M7.600 6.600l4.800 6.800" stroke="var(--p)" stroke-width="1.200"/>',
  dove: '<path d="M2 8c4 0 5 1.500 6.500 1.500C8 6 10 3 14 2c-1 3 0 4 .5 5.500 1-.8 2-.8 3.500.5l-2 1c0 5-4 7.500-9 6.500L4 17.500l1-3.500C3 12.500 2 10.500 2 8z"/>',
  drop: '<path d="M10 1.800c4 5 6 7.500 6 10.200a6 6 0 0 1-12 0c0-2.700 2-5.200 6-10.200z"/>',
};
// Which sign a client has, from its row in the Clients sheet. The first line that fits wins.
const BY = [[/refugee/i, 'tent'], [/unicef/i, 'kite'], [/vaccine/i, 'vial'], [/life for a child/i, 'drop'], [/drug facility|generic|pharmaceutical/i, 'pill'],
  [/\bfund\b/i, 'coin'], [/supply|relief|stores|supplies/i, 'crate'], [/humanitarian/i, 'dove'], [/medical charity|initiative|programme/i, 'heart'],
  [/children/i, 'star'], [/eye/i, 'eye'], [/ambulance/i, 'siren'], [/maternity|fertility/i, 'baby'], [/heart/i, 'heart'], [/tropical|malaria/i, 'leaf'], [/orthopaedic/i, 'bone'],
  [/dentist|dental/i, 'tooth'], [/school/i, 'book'], [/lifeboat/i, 'ring'], [/care home|hospice/i, 'house'], [/shelter/i, 'moon'], [/un agency|world/i, 'globe']];
export const signOf = c => { const t = `${(c && c.kind) || ''} ${(c && c.name) || ''}`; const hit = BY.find(([re]) => re.test(t)); return hit ? hit[1] : 'cross'; };
const sign = (id, x, y, s, col, paper) => `<g transform="translate(${x} ${y}) scale(${s / 20})" fill="${col}" style="color:${col};--p:${paper}">${SIGN[id] || SIGN.cross}</g>`;

// Flags in a 24 x 16 box, kept simple enough to read at stamp size.
const bands = (...c) => c.map((f, i) => `<rect y="${16 * i / c.length}" width="24" height="${16 / c.length + .1}" fill="${f}"/>`).join('');
const spark = (x, y, r, f) => `<path transform="translate(${x} ${y}) scale(${r})" d="M0-1L.22-.31.95-.31.36.12.59.81 0 .38-.59.81-.36.12-.95-.31-.22-.31z" fill="${f}"/>`;
const JACK = '<rect width="24" height="16" fill="#2B4A8E"/><path d="M0 0l24 16M24 0L0 16" stroke="#fff" stroke-width="3.200"/><path d="M0 0l24 16M24 0L0 16" stroke="#CC3340" stroke-width="1.100"/><path d="M12 0v16M0 8h24" stroke="#fff" stroke-width="5"/><path d="M12 0v16M0 8h24" stroke="#CC3340" stroke-width="3"/>';
const FLAG = {
  England: '<rect width="24" height="16" fill="#fff"/><path d="M12 0v16M0 8h24" stroke="#CC3340" stroke-width="3.200"/>',
  Indonesia: bands('#D93A42', '#FFFFFF') + '<path d="M0 15.7h24M.2 8v8M23.8 8v8" stroke="#CFC3D4" stroke-width=".6"/>',
  Kenya: `${bands('#2B2B2B', '#B8323A', '#2F7A4A')}<path d="M0 5h24M0 11h24" stroke="#fff" stroke-width="1"/><ellipse cx="12" cy="8" rx="2.400" ry="4.600" fill="#B8323A" stroke="#fff" stroke-width=".9"/>`,
  Tanzania: '<path d="M0 0h24L0 16z" fill="#36A356"/><path d="M24 0v16H0z" fill="#2E9BD6"/><path d="M-1 16.700L25-.7" stroke="#F4CF45" stroke-width="6"/><path d="M-1 16.700L25-.7" stroke="#2B2B2B" stroke-width="4"/>',
  Rwanda: '<rect width="24" height="16" fill="#3FA7DB"/><rect y="8" width="24" height="4" fill="#F4D04A"/><rect y="12" width="24" height="4" fill="#3A8A50"/><circle cx="19" cy="4" r="2" fill="#F4D04A"/>',
  Ghana: bands('#CC3340', '#F4D04A', '#2F7F52') + spark(12, 8, 2.7, '#2B2B2B'),
  India: `${bands('#F2A04A', '#FFFFFF', '#3C8F4E')}<circle cx="12" cy="8" r="2" fill="none" stroke="#2B4A8E" stroke-width=".8"/><circle cx="12" cy="8" r=".6" fill="#2B4A8E"/>`,
  'United Kingdom': JACK,
  'South Africa': '<rect width="24" height="8" fill="#D9443C"/><rect y="8" width="24" height="8" fill="#2B4A8E"/><path d="M0 0l10 8L0 16M9 8h15" fill="none" stroke="#fff" stroke-width="5"/><path d="M0 0l10 8L0 16M9 8h15" fill="none" stroke="#2F8055" stroke-width="3.200"/><path d="M0 3l6 5-6 5z" fill="#2B2B2B" stroke="#F0BE4A" stroke-width="1"/>',
  Brazil: '<rect width="24" height="16" fill="#2F9A54"/><path d="M12 2l9.500 6L12 14 2.500 8z" fill="#F7D84A"/><circle cx="12" cy="8" r="3.300" fill="#2B4A8E"/><path d="M9 7.300q3-.6 6 1.400" fill="none" stroke="#fff" stroke-width=".8"/>',
  Thailand: '<rect width="24" height="16" fill="#C93545"/><rect y="2.700" width="24" height="10.600" fill="#fff"/><rect y="5.300" width="24" height="5.400" fill="#33407A"/>',
  Australia: `<rect width="24" height="16" fill="#2B4A8E"/><g transform="scale(.5)">${JACK}</g>${spark(6, 12.300, 2, '#fff')}${spark(18, 3, 1.200, '#fff')}${spark(21, 7, 1.200, '#fff')}${spark(15.500, 8, 1.200, '#fff')}${spark(18.300, 12.700, 1.300, '#fff')}`,
};

const f1 = n => Math.round(n * 10) / 10;
// A postage stamp: a perforated edge around a picture (w x h inside).
function postage(x, y, w, h, inner) {
  const r = 1.300, holes = []; const nx = Math.round((w + 5) / 4), ny = Math.round((h + 5) / 4);
  for (let i = 0; i <= nx; i++) { const u = x - 2.500 + i * (w + 5) / nx; holes.push([u, y - 2.500], [u, y + h + 2.500]); }
  for (let i = 1; i < ny; i++) { const v = y - 2.500 + i * (h + 5) / ny; holes.push([x - 2.500, v], [x + w + 2.500, v]); }
  return { edge: `<path d="M${x - 2.500} ${y - 2.500}h${w + 5}v${h + 5}h${-w - 5}z" fill="#FFFDF8"/>`, holes: holes.map(([u, v]) => `<circle cx="${f1(u)}" cy="${f1(v)}" r="${r}"/>`).join(''), art: `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 24 16" preserveAspectRatio="xMidYMid slice">${inner}</svg>` };
}
const waves = (x, y, w, col) => [0, 1, 2].map(i => `<path d="M${x} ${y + i * 4}q${w / 8}-2.600 ${w / 4} 0t${w / 4} 0t${w / 4} 0t${w / 4} 0" fill="none" stroke="${col}" stroke-width="1" opacity=".55"/>`).join('');
const wax = (x, y, r, id) => { let d = ''; for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7, q = r * (1 + .1 * Math.sin(i * 2.400)); d += `${i ? 'L' : 'M'}${f1(x + Math.cos(a) * q)} ${f1(y + Math.sin(a) * q)}`; }
  return `<path d="${d}z" fill="#A8385A" stroke="#A8385A" stroke-width="3" stroke-linejoin="round"/><circle cx="${x}" cy="${y}" r="${r * .74}" fill="#8F2B4B"/><path d="M${x - r * .7} ${y - r * .5}a${r} ${r} 0 0 1 ${r * 1.100} ${-r * .4}" fill="none" stroke="#E58AA2" stroke-width="1.600" stroke-linecap="round" opacity=".8"/>${sign(id, x - r * .5, y - r * .5, r, '#F3B9C8', '#8F2B4B')}`; };

// The picture of one sheet of paper, w by h. `id` keeps the names inside it apart from the other papers' on the page.
export function paperSvg(tier, client, w, h, id) {
  const s = signOf(client), g = `pg${id}`; let o = '', defs = '';
  const sheen = (a, b) => { defs += `<linearGradient id="${g}" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`; return `url(#${g})`; };
  if (tier === 0) {
    const n = Math.max(6, Math.round(w / 9)), t = w / n; let d = `M0 3L0 ${h - 5}`;
    for (let i = 0; i < n; i++) d += `L${f1((i + .5) * t)} ${h}L${f1((i + 1) * t)} ${h - 5}`;
    d += `L${w} 3`; for (let i = n; i > 0; i--) d += `L${f1((i - .5) * t)} 0L${f1((i - 1) * t)} 3`;
    o += `<path d="${d}z" fill="${sheen('#FFFFFF', '#F1ECF3')}"/><path d="M7 23H${w - 7}" stroke="#A99BB5" stroke-width="1" stroke-dasharray="3 2.500"/>`;
    let x = 9; for (const b of [2, 1, 1, 3, 1, 2, 1, 1, 2, 3, 1, 1, 2]) { if (x > w * .42) break; o += `<rect x="${x}" y="${h - 27}" width="${b * .9}" height="15" fill="#6E6179"/>`; x += b * .9 + 1.500; }
  } else if (tier === 1) {
    const col = INK[1], school = s === 'book';
    o += `<rect width="${w}" height="${h}" rx="3" fill="${sheen('#FFFFFF', '#EAF0FA')}"/><path d="M0 3a3 3 0 0 1 3-3h${w - 6}a3 3 0 0 1 3 3v16H0z" fill="${s === 'ring' ? '#E58A3C' : col}"/>`;
    if (school) for (let y = 34; y < h - 34; y += 13) o += `<path d="M0 ${y}H${w}" stroke="#DCE6F6" stroke-width=".8"/>`;
    if (school) o += `<path d="M5 19V${h}" stroke="#E79AAB" stroke-width="1"/>`;
    o += `<path d="M6 ${h - 33}H${w - 6}" stroke="${col}" stroke-width="1"/><path d="M6 ${h - 31}H${w - 6}" stroke="${col}" stroke-width=".6"/>`;
    o += `<g transform="rotate(-14 23 ${h - 19})" opacity=".82"><circle cx="23" cy="${h - 19}" r="14.500" fill="none" stroke="#B4476E" stroke-width="2"/><circle cx="23" cy="${h - 19}" r="11" fill="none" stroke="#B4476E" stroke-width=".9" stroke-dasharray="2 1.500"/>${sign(s, 16, h - 26, 14, '#B4476E', '#F7F4FA')}</g>`;
  } else if (tier === 2) {
    const col = INK[2];
    o += `<rect width="${w}" height="${h}" rx="2" fill="${sheen('#FFFDF5', '#F6EAD6')}"/><rect x="3.500" y="3.500" width="${w - 7}" height="${h - 7}" rx="1" fill="none" stroke="#D9B978" stroke-width=".9"/>`;
    o += sign(s, w - 24, 6.500, 14, col, '#FBF3E4') + `<path d="M8 23.500H${w - 8}" stroke="${col}" stroke-width="1.200"/><path d="M8 25.800H${w - 8}" stroke="#D9B978" stroke-width=".8"/>`;
    o += wax(22, h - 20, 11.500, s);
  } else if (tier === 3) {
    const st = postage(w - 33, 7, 26, 17.500, FLAG[client && client.place] || `<rect width="24" height="16" fill="#E9DCC2"/>${sign(s, 6, 2, 12, INK[3], '#fff')}`);
    defs += `<mask id="${g}m"><rect width="${w}" height="${h}" fill="#fff"/><g fill="#000">${st.holes}</g></mask>`;
    o += `<rect width="${w}" height="${h}" rx="2" fill="${sheen('#FFFEFA', '#EFE8F4')}"/><path d="M0 2a2 2 0 0 1 2-2h${w - 4}a2 2 0 0 1 2 2v1.500H0z" fill="#C99A3E"/><path d="M8 24.500H${w - 44}" stroke="#C99A3E" stroke-width="1.200"/>`;
    o += `<g style="filter:drop-shadow(0 .6px .6px rgba(60,40,80,.45))"><g mask="url(#${g}m)">${st.edge}</g></g>${st.art}`;
    // a ribbon and a gold seal
    o += `<path d="M16 ${h - 17}l-4 14 6.500-2.500 4 4 1-14zM29 ${h - 17}l4 14-6.500-2.500-4 4-1-14z" fill="#9A5FB8"/>`;
    let d = ''; for (let i = 0; i < 32; i++) { const a = i * Math.PI / 16, r = i % 2 ? 11 : 13; d += `${i ? 'L' : 'M'}${f1(22.500 + Math.cos(a) * r)} ${f1(h - 22 + Math.sin(a) * r)}`; }
    o += `<path d="${d}z" fill="#E3B84E"/><circle cx="22.500" cy="${h - 22}" r="8.500" fill="#F6D98A"/>${sign(s, 17, h - 27.500, 11, '#8A5A24', '#F6D98A')}`;
  } else {
    // the airmail edge, in the game's own rose and blue
    defs += `<pattern id="${g}s" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="skewX(-35)"><rect width="24" height="24" fill="#FFFDFB"/><rect width="8" height="24" fill="#D8607F"/><rect x="12" width="8" height="24" fill="#5B7FC4"/></pattern>`;
    const bg = { vial: '#CFE6DC', kite: '#CDE5F6', tent: '#CFE0F6', heart: '#FBDCE0', coin: '#FBE8BE', crate: '#F6E0C8', pill: '#E6DBF6', dove: '#DCEBF7', drop: '#D3EAF6' }[s] || '#D6E4F8';
    const st = postage(w - 34, 11, 22, 24, `<rect x="-4" y="-6" width="32" height="28" fill="${bg}"/>${sign(s, 4.500, .5, 15, '#4A4C93', bg)}`);
    defs += `<mask id="${g}m"><rect width="${w}" height="${h}" fill="#fff"/><g fill="#000">${st.holes}</g></mask>`;
    o += `<rect width="${w}" height="${h}" rx="3" fill="url(#${g}s)"/><rect x="5" y="5" width="${w - 10}" height="${h - 10}" rx="1.500" fill="${sheen('#FFFFFF', '#F1F2FB')}"/>`;
    o += `<g style="filter:drop-shadow(0 .6px .6px rgba(60,40,80,.45))"><g mask="url(#${g}m)">${st.edge}</g></g>${st.art}`;
    o += `<g fill="none" stroke="#5A4A86" opacity=".6"><circle cx="24" cy="${h - 24}" r="11.500" stroke-width="1.400"/><circle cx="24" cy="${h - 24}" r="8.300" stroke-width=".8"/></g>${sign('globe', 18.500, h - 29.500, 11, '#7A6CA6', '#F4F3FB')}${waves(37, h - 28, 13, '#5A4A86')}`;
  }
  return `<svg class="sheetart" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><defs>${defs}</defs>${o}</svg>`;
}
// What is printed at the head of the paper: where it comes from, or what it is.
export const headOf = (tier, client) => { const at = client && client.place ? client.place.replace(/^the /i, '') : ''; return tier === 1 ? 'Invoice' : at ? at[0].toUpperCase() + at.slice(1) : ['Receipt', 'Invoice', 'Letter', 'Ministry', 'By airmail'][tier]; };

// Long chemical and class words may break at their joints (a soft hyphen, seen only when the line needs it).
const JOINT = /(anti|immuno|medroxy|levo|ethinyl|hydro|chlor|cardio|musculo|dermato|genito|benzyl|xylo|pheno|methyl|carba|spirono|beclo|flu|cipro|clari|azi|trimetho|sulfa|tetra|doxy|levothy|pheni)(?=[a-z]{5,})/gi;
export const soft = t => String(t).replace(/[A-Za-z]{11,}/g, w => w.replace(JOINT, '$1\u00AD'));

// The words on a paper are made smaller until they fit it. First any line with a
// word wider than the paper, by itself (--w); then all together, for the height
// (--k). Never cut, never spilling. Returns the shared factor, 1 is full size.
export function fitWords(box, least = .56) {
  const lines = [...box.children], tall = () => box.scrollHeight <= box.clientHeight + .5;
  const narrow = () => lines.forEach(e => { e.style.setProperty('--w', 1); for (let i = 0; i < 3 && e.scrollWidth > e.clientWidth + .5; i++) e.style.setProperty('--w', (e.style.getPropertyValue('--w') * e.clientWidth / e.scrollWidth * .99).toFixed(3)); });
  const fits = k => { box.style.setProperty('--k', k); narrow(); return tall(); };
  if (!box.clientWidth || fits(1)) return 1;
  let lo = least, hi = 1; for (let i = 0; i < 6; i++) { const mid = (lo + hi) / 2; if (fits(mid)) lo = mid; else hi = mid; }
  fits(lo); return lo;
}
// One line that must stay on one line: smaller until it fits `room` pixels.
export function fitLine(el, room) { el.style.fontSize = ''; const w = el.scrollWidth; if (w > room) el.style.fontSize = parseFloat(getComputedStyle(el).fontSize) * room / w * .99 + 'px'; }
