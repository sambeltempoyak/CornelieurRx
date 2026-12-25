// The shops in town, drawn in code: one room per shop, from
// a small table of colours and a centrepiece (the street outside: ui/street3d.js). Rooms are 600 x 520 like her
// dressing room (ui/room-art.js): she stands at the middle, feet near y 465,
// light from the right of the screen, warm umber shadows falling left, walls
// in the middle values so she stays the brightest thing in the picture.
import { LETTERS } from './street-letters.js';

const UMBER = '#3A2A22', BRASS = '#C9983B', BRASS_H = '#F0D08A', BRASS_D = '#8E6A24';

// kind: what it sells ('fit': outfits of these tiers, or 'hair'). deco: the centrepiece behind her. label: the kind of shop, as
// the street says it. Every name comes from the history of pharmacy; story and link say how, and are shown when the name is tapped.
export const SHOPS = [
  { id: 'dorothy', name: "Dorothy's", kind: 'fit', tiers: [1, 2], label: 'Casual', line: 'For Saturdays and running shoes', wall: ['#7C5244', '#B5826B'], floor: ['#6A5445', '#A58B74'], niche: ['#F6D9B8', '#E9A98C'], accent: '#5B7FB8', deco: 'window', pattern: 'crystal',
    story: 'Dorothy Hodgkin found the shape of medicines with X-rays. The pattern of her insulin crystals was printed for the 1951 Festival of Britain, so a molecule became decoration.', by: 'Science Museum Group', link: 'https://collection.sciencemuseumgroup.org.uk/objects/co8064471/insulin-8-25-festival-pattern-group-rexine' },
  { id: 'barber', name: 'Barber & Surgeon', kind: 'hair', tiers: [2], label: 'Hair', line: 'Hair only, these days', wall: ['#A96F7E', '#DDA9AE'], floor: ['#CDB9AD', '#F1E6DC'], niche: ['#FCF3EC', '#E4CBC2'], accent: '#C9983B', deco: 'bulbs', pattern: 'stripes',
    story: 'From 1540 to 1745 London\u2019s barbers and surgeons were one company. On the striped pole, red stood for surgery and white for barbering.', by: 'Worshipful Company of Barbers, Wikipedia', link: 'https://en.wikipedia.org/wiki/Worshipful_Company_of_Barbers' },
  { id: 'mauveine', name: 'Mauveine', kind: 'fit', tiers: [4, 5], label: 'Couture', line: 'Tailoring, evenings, good wool', wall: ['#4A3566', '#80629F'], floor: ['#5C3B4C', '#A0707A'], niche: ['#F9DFC6', '#CDB6D8'], accent: '#F0D08A', deco: 'gilt', pattern: 'stripes',
    story: 'William Perkin was set the task of making quinine, the malaria medicine. He found a purple dye instead, mauve, and once Queen Victoria was seen in it everyone wanted it.', by: 'Science Museum, Mauve mania', link: 'https://blog.sciencemuseum.org.uk/mauve-mania/' },
  { id: 'bell', name: 'Jacob Bell', kind: 'fit', tiers: [3], label: 'Professional', line: 'For the counter and the committee', wall: ['#1F3330', '#3A5750'], floor: ['#A58E79', '#DCC9B3'], niche: ['#F6E7D3', '#CFAE98'], accent: '#C9983B', deco: 'arch', pattern: 'panels',
    story: 'John Bell opened his pharmacy on Oxford Street in 1798. His son Jacob founded the Pharmaceutical Society in 1841.', by: 'John Bell & Croyden', link: 'https://johnbellcroyden.co.uk/blogs/about-us/our-history-through-the-ages' },
];
export const shopById = id => SHOPS.find(s => s.id === id) || SHOPS[0];

// Each house's mark, as it hangs in the street (ui/street3d.js; why these: docs/shops.md): her crystal on a disc, the & of the two trades on
// the plaque, the drop of dye, the bell in its crest. A letter in a mark is the same outline the street sign is cut from.
const cut = (w, h, x, y) => `<path d="${LETTERS[w][0][1]}" transform="translate(${x} ${y}) scale(${h / 100} ${-h / 100})"/>`;
const BELL = [[.1, 1], [.19, .9], [.23, .62], [.33, .32], [.5, .1], [.56, 0], [-.56, 0], [-.5, .1], [-.33, .32], [-.23, .62], [-.19, .9], [-.1, 1]];
const MARKS = {
  dorothy: () => `<circle cx="20" cy="20" r="18.4" fill="#14306E" stroke="#E8EEF8" stroke-width="1.5"/><circle cx="20" cy="20" r="15.3" fill="none" stroke="#FFD66B" stroke-width="1"/>
    ${[0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 6 + i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a); return `<path d="M${(20 + c * 5.2).toFixed(1)} ${(20 + s * 5.2).toFixed(1)}L${(20 + c * 10).toFixed(1)} ${(20 + s * 10).toFixed(1)}" stroke="#2F8CFF" stroke-width="1"/><circle cx="${(20 + c * 10.2).toFixed(1)}" cy="${(20 + s * 10.2).toFixed(1)}" r="2.2" fill="${i % 2 ? '#FFD66B' : '#F2FAFF'}"/>`; }).join('')}
    <circle cx="20" cy="20" r="4.9" fill="none" stroke="#F2FAFF" stroke-width="1.1"/><circle cx="20" cy="20" r="1.7" fill="#FF7C68"/>`,
  barber: () => `<path d="M5.500 34.500L3.500 32.500V14Q20 5 36.500 14V32.500L34.500 34.500Z" fill="#8C1F36" stroke="#FFF1DE" stroke-width="1.6" stroke-linejoin="round"/><path d="M7.500 31.500V16Q20 9.500 32.500 16V31.500Z" fill="none" stroke="#E3B65C" stroke-width=".6"/>
    <g fill="#4E1020">${cut('&', 18, 9.800, 30.700)}</g><g fill="#FFD778">${cut('&', 18, 9.100, 30)}</g>`,
  mauveine: () => `<path d="M20 2.500C20 2.500 31.500 17 31.500 25.500A11.500 11.500 0 0 1 8.500 25.500C8.500 17 20 2.500 20 2.500Z" fill="#A45FD6" stroke="#F3CF7A" stroke-width="1.5" stroke-linejoin="round"/><path d="M11.300 24.500q.3-3.500 2.700-7.500" fill="none" stroke="#E7C4FA" stroke-width="1.300" stroke-linecap="round"/>
    <g fill="#FFF1CC">${cut('M', 10.500, 13.700, 31)}</g>`,
  bell: () => `<path d="M4.500 36.500V17.500A15.500 15.500 0 0 1 35.500 17.500V36.500Z" fill="#0A5A46" stroke="#E3B65C" stroke-width="1.6" stroke-linejoin="round"/><path d="M7.500 33.500V17.500A12.500 12.500 0 0 1 32.500 17.500V33.500Z" fill="none" stroke="#FFE2A0" stroke-width=".6"/>
    <circle cx="20" cy="8.600" r="1.300" fill="#F0C668"/><circle cx="20" cy="29.800" r="2" fill="#E3B65C"/><path d="M${BELL.map(([a, b]) => `${(20 + a * 20).toFixed(1)} ${(29 - b * 19.500).toFixed(1)}`).join('L')}Z" fill="#F0C668"/><path d="M13.500 27.500q1.500-3 2.500-6.500t1.800-8.500" fill="none" stroke="#FFF6D8" stroke-width="1.500" stroke-linecap="round"/>`,
};
export const shopMark = id => `<svg viewBox="0 0 40 40" aria-hidden="true">${MARKS[id]()}</svg>`;

const lin = (id, a, b, x2 = 1, y2 = 0) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
function defs(k, s) {
  return `<defs>
  <filter id="${k}b3" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="${k}b8" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
  <filter id="${k}b20" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="20"/></filter>
  ${lin(k + 'wall', s.wall[0], s.wall[1])}${lin(k + 'floor', s.floor[0], s.floor[1], 1, 1)}${lin(k + 'niche', s.niche[0], s.niche[1], 0, 1)}
  ${lin(k + 'brass', BRASS_H, BRASS_D, 1, 1)}${lin(k + 'brassv', BRASS_H, BRASS_D, 0, 1)}
  <linearGradient id="${k}top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${UMBER}" stop-opacity=".42"/><stop offset=".3" stop-color="${UMBER}" stop-opacity="0"/><stop offset=".82" stop-color="${UMBER}" stop-opacity="0"/><stop offset="1" stop-color="${UMBER}" stop-opacity=".3"/></linearGradient>
  <linearGradient id="${k}side" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${UMBER}" stop-opacity=".45"/><stop offset=".6" stop-color="${UMBER}" stop-opacity=".06"/><stop offset="1" stop-color="#FFE9C9" stop-opacity=".2"/></linearGradient>
  <radialGradient id="${k}spot" cx=".58" cy="0" r="1"><stop offset="0" stop-color="#FFF1D2" stop-opacity=".9"/><stop offset=".65" stop-color="#FFF1D2" stop-opacity="0"/></radialGradient>
  <radialGradient id="${k}glow"><stop offset="0" stop-color="#FFE2B0" stop-opacity=".85"/><stop offset=".45" stop-color="#FFE2B0" stop-opacity=".25"/><stop offset="1" stop-color="#FFE2B0" stop-opacity="0"/></radialGradient>
  <radialGradient id="${k}vig" cx=".56" cy=".5" r=".72"><stop offset=".55" stop-color="${UMBER}" stop-opacity="0"/><stop offset="1" stop-color="${UMBER}" stop-opacity=".5"/></radialGradient>
  <linearGradient id="${k}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9C86DE"/><stop offset=".55" stop-color="#F2A2B4"/><stop offset="1" stop-color="#FFD9A8"/></linearGradient>
  <linearGradient id="${k}glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${s.niche[1]}"/><stop offset=".45" stop-color="${s.niche[0]}"/><stop offset=".56" stop-color="#fff"/><stop offset="1" stop-color="${s.niche[1]}"/></linearGradient>
</defs>`;
}
const shade = (k, d) => `<path d="${d}" fill="url(#${k}side)"/>`;

function wallPattern(k, s) {
  if (s.pattern === 'brick') return Array.from({ length: 17 }, (_, r) => `<path d="M0 ${60 + r * 20}H600" stroke="${UMBER}" stroke-width="1.5" opacity=".18"/>` +
    Array.from({ length: 11 }, (_, c) => `<path d="M${c * 60 + (r % 2 ? 30 : 0)} ${60 + r * 20}v20" stroke="${UMBER}" stroke-width="1.5" opacity=".14"/>`).join('')).join('');
  if (s.pattern === 'crystal') {   // rings of dots round a hexagon, the way a crystal scatters X-rays
    const cell = (x, y) => [0, 1, 2, 3, 4, 5].map(i => { const a = i * Math.PI / 3; return `<circle cx="${(x + 21 * Math.cos(a)).toFixed(1)}" cy="${(y + 21 * Math.sin(a)).toFixed(1)}" r="3.4"/>`; }).join('') + `<circle cx="${x}" cy="${y}" r="11" fill="none" stroke="#FFE2B0" stroke-width="2"/><circle cx="${x}" cy="${y}" r="3"/>`;
    return `<g fill="#FFE2B0" opacity=".2">${Array.from({ length: 6 }, (_, r) => Array.from({ length: 11 }, (_, c) => cell(c * 62 + (r % 2 ? 31 : 0), 84 + r * 56)).join('')).join('')}</g>`;
  }
  if (s.pattern === 'stripes') return Array.from({ length: 13 }, (_, i) => `<rect x="${i * 48}" y="56" width="24" height="346" fill="#fff" opacity=".055"/>`).join('');
  if (s.pattern === 'slats') return Array.from({ length: 30 }, (_, i) => `<path d="M${i * 20 + 10} 56V402" stroke="${UMBER}" stroke-width="2" opacity=".12"/>`).join('');
  return [0, 1, 2, 3, 4, 5, 6].map(i => { const x = -18 + i * 96; return `<rect x="${x}" y="70" width="80" height="320" rx="3" fill="#fff" opacity=".05"/><path d="M${x} 390V70h80" fill="none" stroke="${UMBER}" stroke-width="2" opacity=".3"/><path d="M${x} 390h80V70" fill="none" stroke="#FFE9C9" stroke-width="1.5" opacity=".2"/>`; }).join('');
}

// What stands behind her.
function centre(k, s) {
  const frame = `stroke="url(#${k}brass)"`;
  if (s.deco === 'arch') {
    const a = 'M196 414V150a104 104 0 0 1 208 0V414z';
    return `<path d="M186 418V150a114 114 0 0 1 228 0V418z" fill="#FFE2B0" opacity=".22" filter="url(#${k}b20)"/><path d="${a}" fill="url(#${k}niche)"/><path d="${a}" fill="url(#${k}spot)"/>
      <path d="M196 414V150a104 104 0 0 1 60-94V414z" fill="${UMBER}" opacity=".28" filter="url(#${k}b8)"/><path d="${a}" fill="none" ${frame} stroke-width="7"/>`;
  }
  if (s.deco === 'mirror') {
    return `<rect x="176" y="66" width="248" height="350" rx="16" fill="#FFE2B0" opacity=".2" filter="url(#${k}b20)"/><rect x="186" y="76" width="228" height="338" rx="12" fill="url(#${k}glass)"/>
      <path d="M186 300L330 76h44L186 368z" fill="#fff" opacity=".22"/><rect x="186" y="76" width="70" height="338" fill="${UMBER}" opacity=".16" filter="url(#${k}b8)"/>
      <rect x="186" y="76" width="228" height="338" rx="12" fill="none" stroke="${s.accent}" stroke-width="6"/><rect x="186" y="76" width="228" height="338" rx="12" fill="none" stroke="#fff" stroke-width="1.5" opacity=".5"/>
      ${[110, 490].map(x => `<g transform="translate(${x} 330)"><rect x="-34" y="0" width="68" height="74" rx="8" fill="${s.accent}"/><rect x="-34" y="0" width="68" height="74" rx="8" fill="url(#${k}side)"/><ellipse cx="0" cy="2" rx="30" ry="7" fill="#fff" opacity=".25"/></g>`).join('')}`;
  }
  if (s.deco === 'window') {
    return `<rect x="150" y="70" width="300" height="320" rx="6" fill="#FFE2B0" opacity=".22" filter="url(#${k}b20)"/><rect x="160" y="80" width="280" height="300" rx="4" fill="url(#${k}sky)"/>
      <path d="M160 330q40-46 80-18t70-30 60 22 70-16v92H160z" fill="#7E6AA8" opacity=".55"/><path d="M160 356q60-30 120-8t160-14v46H160z" fill="#5E4E86" opacity=".6"/>
      <circle cx="372" cy="170" r="26" fill="#FFF1D2" opacity=".9"/><circle cx="372" cy="170" r="60" fill="url(#${k}glow)"/>
      <rect x="160" y="80" width="90" height="300" fill="${UMBER}" opacity=".16" filter="url(#${k}b8)"/>
      <path d="M160 80h280v300H160zM253 80v300M347 80v300M160 190h280" fill="none" stroke="#3B2A24" stroke-width="7"/><path d="M160 80h280v300H160z" fill="none" stroke="#FFE9C9" stroke-width="1.5" opacity=".35"/>
      <rect x="148" y="378" width="304" height="14" rx="3" fill="#4A352C"/><rect x="148" y="378" width="304" height="14" rx="3" fill="url(#${k}side)"/>`;
  }
  if (s.deco === 'ring') {
    return `<circle cx="300" cy="236" r="170" fill="#FFE2B0" opacity=".2" filter="url(#${k}b20)"/><circle cx="300" cy="236" r="150" fill="url(#${k}niche)"/><circle cx="300" cy="236" r="150" fill="url(#${k}spot)"/>
      <path d="M300 86a150 150 0 0 0 0 300a190 150 0 0 1 0-300z" fill="${UMBER}" opacity=".22" filter="url(#${k}b8)"/>
      <circle cx="300" cy="236" r="150" fill="none" ${frame} stroke-width="8"/><circle cx="300" cy="236" r="164" fill="none" stroke="#FFE9C9" stroke-width="1.5" opacity=".35"/>
      <path d="M236 414V300h128v114z" fill="url(#${k}niche)" opacity=".5"/>`;
  }
  if (s.deco === 'gilt') {
    const pane = (x, w, y) => `<rect x="${x - 5}" y="${y - 5}" width="${w + 10}" height="${414 - y + 5}" rx="${w / 2 + 5}" fill="#FFE2B0" opacity=".16" filter="url(#${k}b8)"/><path d="M${x} 414V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V414z" fill="url(#${k}niche)"/><path d="M${x} 414V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V414z" fill="url(#${k}spot)"/><path d="M${x} 414V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w * 0.32}-${w * 0.46}V414z" fill="${UMBER}" opacity=".24"/><path d="M${x} 414V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V414z" fill="none" ${frame} stroke-width="5"/>`;
    return `${pane(92, 96, 130)}${pane(412, 96, 130)}${pane(214, 172, 60)}
      <g transform="translate(300 0)"><path d="M0 0v38" stroke="url(#${k}brassv)" stroke-width="2"/>${[-44, -22, 0, 22, 44].map((x, i) => `<circle cx="${x}" cy="${52 - Math.abs(i - 2) * 6}" r="5" fill="#FFF1D2"/><circle cx="${x}" cy="${52 - Math.abs(i - 2) * 6}" r="20" fill="url(#${k}glow)"/>`).join('')}<path d="M-46 40q46 22 92 0" fill="none" stroke="url(#${k}brass)" stroke-width="3"/></g>`;
  }
  // bulbs: a round mirror ringed with lights, and a shelf of bottles
  const bulbs = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2, x = 300 + Math.cos(a) * 146, y = 226 + Math.sin(a) * 146; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="20" fill="url(#${k}glow)"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6.5" fill="#FFF6E2"/>`; }).join('');
  const bottle = (x, h, c) => `<rect x="${x}" y="${330 - h}" width="14" height="${h}" rx="4" fill="${c}"/><rect x="${x}" y="${330 - h}" width="14" height="${h}" rx="4" fill="url(#${k}side)"/><rect x="${x + 4}" y="${322 - h}" width="6" height="9" rx="2" fill="${BRASS}"/>`;
  return `<circle cx="300" cy="226" r="150" fill="#FFE2B0" opacity=".25" filter="url(#${k}b20)"/><circle cx="300" cy="226" r="128" fill="url(#${k}glass)"/><path d="M300 98a128 128 0 0 0 0 256a160 128 0 0 1 0-256z" fill="${UMBER}" opacity=".14"/>
    <circle cx="300" cy="226" r="128" fill="none" ${frame} stroke-width="7"/>${bulbs}
    ${[[60, 0], [452, 1]].map(([x, f]) => `<g transform="translate(${x} 0)"><rect x="0" y="330" width="88" height="8" rx="3" fill="url(#${k}brassv)"/><rect x="2" y="338" width="84" height="10" fill="${UMBER}" opacity=".3" filter="url(#${k}b3)"/>${bottle(8, 44, f ? '#B79AE0' : '#F2A2B4')}${bottle(30, 30, '#F6E7D3')}${bottle(52, 52, f ? '#F2A2B4' : '#9CC3B4')}${bottle(70, 26, '#E9B04A')}</g>`).join('')}`;
}

// A rail of what the shop sells, in the colours of its own pieces.
function rail(k, x, cols, flip) {
  const n = Math.max(3, Math.min(5, cols.length || 3)), w = 112, step = (w - 26) / (n - 1);
  const piece = (i, c) => { const px = 13 + i * step, len = 96 + ((i * 37) % 3) * 16; return `<g transform="translate(${px} 0)"><path d="M0 -2q-5-9 0-11" fill="none" stroke="url(#${k}brassv)" stroke-width="2"/><path d="M-15 6q15-12 30 0l5 ${len}h-40z" fill="${c}"/><path d="M-15 6q15-12 30 0l5 ${len}h-40z" fill="url(#${k}side)"/></g>`; };
  return `<g transform="translate(${x} 190)${flip ? '' : ''}"><path d="M-6 0h${w + 12}" stroke="url(#${k}brassv)" stroke-width="5" stroke-linecap="round"/><path d="M0 0v212M${w} 0v212" stroke="url(#${k}brass)" stroke-width="4"/>
    <rect x="-8" y="150" width="${w + 16}" height="14" fill="${UMBER}" opacity=".22" filter="url(#${k}b8)"/>${Array.from({ length: n }, (_, i) => piece(i, cols[i % Math.max(1, cols.length)] || '#E8D9C6')).join('')}</g>`;
}

// The room. cols: colours of the pieces on its rails.
export function shopRoom(s, cols = []) {
  const k = 'sh' + s.id;
  const lines = Array.from({ length: 13 }, (_, i) => { const x = -300 + i * 100; return `<path d="M${300 + (x - 300) * 0.42} 414L${x} 520" stroke="${UMBER}" stroke-width="1.5" opacity=".16"/>`; }).join('') +
    [436, 462, 494].map(y => `<path d="M0 ${y}H600" stroke="${UMBER}" stroke-width="1.2" opacity=".12"/>`).join('');
  const sides = s.deco === 'bulbs' || s.deco === 'gilt' ? '' : rail(k, 30, cols, false) + rail(k, 458, cols.slice().reverse(), true);
  return `<svg viewBox="0 0 600 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${defs(k, s)}
  <rect width="600" height="520" fill="url(#${k}wall)"/>${wallPattern(k, s)}<rect width="600" height="410" fill="url(#${k}top)"/>
  <path d="M0 44H600" stroke="url(#${k}brassv)" stroke-width="2" opacity=".8"/><path d="M0 52H600" stroke="${BRASS}" stroke-width="1" opacity=".35"/>
  <rect y="414" width="600" height="106" fill="url(#${k}floor)"/>${lines}
  <path d="M320 520L450 414H600V520z" fill="#FFE9C9" opacity=".2" filter="url(#${k}b8)"/>
  <rect y="402" width="600" height="12" fill="${s.wall[0]}"/><rect y="402" width="600" height="12" fill="${UMBER}" opacity=".35"/><rect y="412" width="600" height="18" fill="${UMBER}" opacity=".4" filter="url(#${k}b3)"/>
  ${centre(k, s)}${sides}
  <ellipse cx="288" cy="480" rx="126" ry="24" fill="${UMBER}" opacity=".36" filter="url(#${k}b8)"/>
  <path d="M188 462v8a112 24 0 0 0 224 0v-8z" fill="${s.floor[0]}"/><path d="M188 462v8a112 24 0 0 0 224 0v-8z" fill="url(#${k}side)"/><ellipse cx="300" cy="462" rx="112" ry="24" fill="${s.niche[0]}"/><ellipse cx="300" cy="462" rx="112" ry="24" fill="url(#${k}side)" opacity=".6"/>
  <ellipse cx="270" cy="463" rx="62" ry="11" fill="${UMBER}" opacity=".4" filter="url(#${k}b3)"/>
  ${s.deco === 'gilt' ? '' : [150, 450].map(x => `<g transform="translate(${x} 0)"><path d="M0 0v84" stroke="url(#${k}brassv)" stroke-width="2"/><circle cy="120" r="64" fill="url(#${k}glow)"/><path d="M-16 104q0-22 16-22t16 22z" fill="${s.accent}"/><path d="M-16 104q0-22 16-22t16 22z" fill="url(#${k}side)"/><ellipse cy="105" rx="14" ry="3.5" fill="#FFF1D2"/></g>`).join('')}
  <rect width="600" height="520" fill="url(#${k}vig)"/></svg>`;
}
