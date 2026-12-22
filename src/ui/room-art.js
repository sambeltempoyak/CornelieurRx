// The two rooms of her clothes, drawn in code: her own dressing room in the
// mansion, and the boutique in town. Both are 600 x 520 with everything that
// matters between x 130 and 470; the sides are spare wall for wide screens.
// She stands at the middle, feet near y 482.
const BRASS = '#C9983B', BRASS_D = '#A87C2C';

const sconce = (x, y) => `<g transform="translate(${x} ${y})"><circle r="34" fill="url(#rmGlow)"/><path d="M-1.500 0h3v22h-3z" fill="${BRASS}"/><path d="M-9-12h18l-4 14h-10z" fill="#FFF6E6" stroke="${BRASS}" stroke-width="1.200"/></g>`;
// a cabinet bay with a rail of her clothes, hat boxes above, shoes below
function bay(x, cols, flip) {
  const w = 108, hang = cols.map((c, i) => {
    const gx = 14 + i * ((w - 28) / Math.max(1, cols.length - 1 || 1)), len = 96 + ((i * 37) % 3) * 22;
    return `<path d="M${gx} 0v8" stroke="${BRASS_D}" stroke-width="1.200"/><path d="M${gx - 9} 14q9-9 18 0l2 ${len}q-11 5-22 0z" fill="${c}" stroke="rgba(52,71,74,.18)" stroke-width=".8"/>`;
  }).join('');
  const boxes = flip ? `<rect x="14" y="-58" width="38" height="24" rx="3" fill="#C5E3DE"/><rect x="12" y="-62" width="42" height="7" rx="2" fill="#A9D2CB"/><rect x="60" y="-52" width="34" height="18" rx="3" fill="#F7CBC3"/><rect x="58" y="-56" width="38" height="7" rx="2" fill="#F2A2A2"/>`
    : `<ellipse cx="34" cy="-36" rx="22" ry="5" fill="#E9D9C6"/><path d="M20-36q2-18 14-18t14 18z" fill="#F3E7D6"/><path d="M20-38h28" stroke="#8FA876" stroke-width="3"/><rect x="62" y="-56" width="32" height="22" rx="3" fill="#93B5C8"/><rect x="60" y="-60" width="36" height="7" rx="2" fill="#7FA3B8"/>`;
  const shoes = [0, 1, 2].map(i => `<path d="M${14 + i * 30} 262q10-12 16-2l8 3v4h-24z" fill="${['#F2A2A2', '#34474A', '#C9983B'][(i + (flip ? 1 : 0)) % 3]}"/>`).join('');
  return `<g transform="translate(${x} 112)">
    <rect x="-6" y="-76" width="${w + 12}" height="368" rx="6" fill="#FBF7F3" stroke="#E2D5CA" stroke-width="1.500"/>
    <rect x="2" y="-28" width="${w - 4}" height="246" fill="#EADFD6"/><rect x="2" y="-28" width="${w - 4}" height="14" fill="#DDCFC4" opacity=".7"/>
    <rect x="2" y="226" width="${w - 4}" height="46" fill="#EFE5DC"/>
    ${boxes}<path d="M4 0h${w - 8}" stroke="${BRASS}" stroke-width="3" stroke-linecap="round"/>${hang}${shoes}
    <path d="M-6-30h${w + 12}M-6 220h${w + 12}" stroke="#E2D5CA" stroke-width="2"/></g>`;
}

const DEFS = `<defs>
  <radialGradient id="rmGlow"><stop offset="0" stop-color="#FFF3D6" stop-opacity=".9"/><stop offset="1" stop-color="#FFF3D6" stop-opacity="0"/></radialGradient>
  <linearGradient id="rmWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F8EEE8"/><stop offset="1" stop-color="#F4DFDA"/></linearGradient>
  <linearGradient id="rmGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4FBFA"/><stop offset=".5" stop-color="#DCEEEB"/><stop offset="1" stop-color="#C9E0E6"/></linearGradient>
  <linearGradient id="rmFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4CDBA"/><stop offset="1" stop-color="#EEDCCB"/></linearGradient>
  <linearGradient id="btWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3C5552"/><stop offset="1" stop-color="#4A6862"/></linearGradient>
  <linearGradient id="btRoom" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF4EA"/><stop offset="1" stop-color="#F7CBC3"/></linearGradient>
  <radialGradient id="btSpot" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#FFF6DF" stop-opacity=".95"/><stop offset=".7" stop-color="#FFF6DF" stop-opacity="0"/></radialGradient>
</defs>`;
const boards = (y0, n, col) => Array.from({ length: n }, (_, i) => { const y = y0 + i * i * 3.2 + i * 9; return `<path d="M0 ${y}H600" stroke="${col}" stroke-width="1"/>`; }).join('');

// Her dressing room. `cols` are the colours of the clothes she owns: they hang in the cabinets.
export function dressingRoom(cols = []) {
  const half = Math.ceil(cols.length / 2), left = cols.slice(0, half).slice(0, 6), right = cols.slice(half).slice(0, 6);
  return `<svg viewBox="0 0 600 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${DEFS}
  <rect width="600" height="520" fill="url(#rmWall)"/>
  <path d="M0 58H600" stroke="#EBD3CC" stroke-width="3"/>
  ${[20, 500].map(x => `<rect x="${x}" y="84" width="80" height="300" rx="4" fill="none" stroke="#EDD6CF" stroke-width="2"/>`).join('')}
  <rect y="414" width="600" height="106" fill="url(#rmFloor)"/>${boards(424, 6, '#D9BFAA')}
  <rect y="404" width="600" height="11" fill="#FBF7F3"/><path d="M0 415H600" stroke="#D9C3B4" stroke-width="1.500"/>
  ${bay(118, left.length ? left : ['#F1ECE3'], false)}${bay(374, right.length ? right : ['#DCEEEB'], true)}
  <g><path d="M244 404V172a56 56 0 0 1 112 0V404z" fill="url(#rmGlass)" stroke="${BRASS}" stroke-width="5"/>
    <path d="M262 380V180a38 38 0 0 1 30-37M318 400l26-240" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6" fill="none"/>
    <circle cx="300" cy="108" r="7" fill="${BRASS}"/><path d="M286 116q14-10 28 0" stroke="${BRASS}" stroke-width="3" fill="none"/></g>
  ${sconce(236, 150)}${sconce(364, 150)}
  <ellipse cx="300" cy="474" rx="132" ry="27" fill="#F7CBC3"/><ellipse cx="300" cy="474" rx="116" ry="22" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="3 6" opacity=".8"/>
  <ellipse cx="300" cy="476" rx="66" ry="11" fill="#F2A2A2" opacity=".35"/>
  </svg>`;
}

// The boutique: dark green walls, a fitting room lit from inside (its curtain is laid over it by the screen).
export function boutiqueRoom() {
  const tile = Array.from({ length: 5 }, (_, r) => Array.from({ length: 16 }, (_, c) => {
    const y = 424 + r * 20, h = 20, x = -20 + c * 42 + (r % 2 ? 21 : 0);
    return (c + r) % 2 ? '' : `<path d="M${x} ${y + h / 2}l21-${h / 2} 21 ${h / 2}-21 ${h / 2}z" fill="#E9D5C5"/>`;
  }).join('')).join('');
  const shelf = x => `<g transform="translate(${x} 150)"><rect x="0" y="0" width="92" height="230" rx="4" fill="#34474A" opacity=".55"/>
    ${[40, 104, 168].map(y => `<path d="M-4 ${y}h100" stroke="${BRASS}" stroke-width="3" stroke-linecap="round"/>`).join('')}
    <rect x="8" y="18" width="34" height="20" rx="3" fill="#F7CBC3"/><rect x="8" y="8" width="34" height="10" rx="3" fill="#C5E3DE"/><path d="M54 38q0-22 14-22t14 22z" fill="#EBE6E2"/><path d="M50 38h36" stroke="#EBE6E2" stroke-width="4" stroke-linecap="round"/>
    <path d="M12 102V76q0-8 12-8t12 8v26z" fill="#C9983B"/><path d="M17 70q7-16 14 0" fill="none" stroke="#A87C2C" stroke-width="2.500"/><rect x="50" y="80" width="34" height="22" rx="3" fill="#93B5C8"/><rect x="50" y="72" width="34" height="8" rx="3" fill="#F8F4F1"/>
    <path d="M10 166q10-14 18-3l10 3v0H10zM50 166q10-14 18-3l10 3H50z" fill="#F2A2A2"/></g>`;
  return `<svg viewBox="0 0 600 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${DEFS}
  <rect width="600" height="520" fill="url(#btWall)"/>
  <path d="M0 44H600" stroke="${BRASS}" stroke-width="2" opacity=".7"/><path d="M0 52H600" stroke="${BRASS}" stroke-width="1" opacity=".4"/>
  ${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${-18 + i * 96}" y="70" width="80" height="320" rx="4" fill="none" stroke="#587770" stroke-width="1.500"/>`).join('')}
  <rect y="414" width="600" height="106" fill="#F6EADD"/>${tile}
  <rect y="404" width="600" height="11" fill="#2F4441"/>
  ${shelf(84)}${shelf(424)}
  <path d="M196 414V150a104 104 0 0 1 208 0V414z" fill="url(#btRoom)" stroke="${BRASS}" stroke-width="6"/>
  <path d="M196 414V150a104 104 0 0 1 208 0V414z" fill="url(#btSpot)"/>
  <path d="M214 414V230M386 414V230" stroke="#fff" stroke-width="2" opacity=".35"/>
  <ellipse cx="300" cy="470" rx="112" ry="24" fill="#FBF7F3"/><ellipse cx="300" cy="466" rx="112" ry="24" fill="#fff"/><ellipse cx="300" cy="466" rx="96" ry="19" fill="none" stroke="${BRASS}" stroke-width="1.500" opacity=".7"/>
  ${[150, 450].map(x => `<g transform="translate(${x} 0)"><path d="M0 0v84" stroke="${BRASS}" stroke-width="2"/><circle cy="118" r="46" fill="url(#rmGlow)"/><path d="M-16 104q0-22 16-22t16 22z" fill="#FFF6E6" stroke="${BRASS}" stroke-width="1.500"/></g>`).join('')}
  </svg>`;
}
