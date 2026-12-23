// The two rooms of her clothes, drawn in code: her own dressing room in the
// mansion, and the boutique in town. Both are 600 x 520 with everything that
// matters between x 130 and 470; the sides are spare wall for wide screens.
// She stands at the middle, feet near y 465.
//
// Her figure is ray traced: soft graded light from the right of the screen,
// lifted warm shadows, dark hair to white cloth. So the rooms follow the same
// light. Rules kept here: light from the right (warm, #FFE9C9), shadows fall
// left in warm umber and never black, walls and floors sit in the middle
// values so she is the brightest thing in the picture, and every surface has
// a gradient, a seam shadow where it meets another, and a soft cast shadow.
const BRASS = '#C9983B', BRASS_H = '#F0D08A', BRASS_D = '#8E6A24', UMBER = '#3A2A22';

const DEFS = `<defs>
  <filter id="rmB3" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="rmB8" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="8"/></filter>
  <filter id="rmB20" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="20"/></filter>
  <radialGradient id="rmGlow"><stop offset="0" stop-color="#FFE2B0" stop-opacity=".85"/><stop offset=".45" stop-color="#FFE2B0" stop-opacity=".25"/><stop offset="1" stop-color="#FFE2B0" stop-opacity="0"/></radialGradient>
  <linearGradient id="rmBrass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${BRASS_H}"/><stop offset=".5" stop-color="${BRASS}"/><stop offset="1" stop-color="${BRASS_D}"/></linearGradient>
  <linearGradient id="rmBrassV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${BRASS_H}"/><stop offset="1" stop-color="${BRASS_D}"/></linearGradient>
  <linearGradient id="rmSide" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${UMBER}" stop-opacity=".42"/><stop offset=".55" stop-color="${UMBER}" stop-opacity=".1"/><stop offset="1" stop-color="#FFE9C9" stop-opacity=".12"/></linearGradient>
  <linearGradient id="rmTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${UMBER}" stop-opacity=".4"/><stop offset=".3" stop-color="${UMBER}" stop-opacity="0"/><stop offset=".8" stop-color="${UMBER}" stop-opacity="0"/><stop offset="1" stop-color="${UMBER}" stop-opacity=".28"/></linearGradient>
  <radialGradient id="rmVig" cx=".56" cy=".5" r=".72"><stop offset=".55" stop-color="${UMBER}" stop-opacity="0"/><stop offset="1" stop-color="${UMBER}" stop-opacity=".5"/></radialGradient>
  <linearGradient id="rmCloth" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${UMBER}" stop-opacity=".45"/><stop offset=".6" stop-color="${UMBER}" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".22"/></linearGradient>
  <linearGradient id="rmHang" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE2B0" stop-opacity=".25"/><stop offset=".25" stop-color="${UMBER}" stop-opacity="0"/><stop offset="1" stop-color="${UMBER}" stop-opacity=".4"/></linearGradient>

  <linearGradient id="drWall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#A48B7E"/><stop offset=".55" stop-color="#C6B0A3"/><stop offset="1" stop-color="#D8C5B8"/></linearGradient>
  <linearGradient id="drFloor" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7C5B44"/><stop offset=".6" stop-color="#A27C5E"/><stop offset="1" stop-color="#B89272"/></linearGradient>
  <linearGradient id="drWood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5A3F30"/><stop offset=".5" stop-color="#7A5843"/><stop offset="1" stop-color="#93705A"/></linearGradient>
  <linearGradient id="drIn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6B4E3C"/><stop offset=".12" stop-color="#4A3429"/><stop offset="1" stop-color="#2F211B"/></linearGradient>
  <linearGradient id="drGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9FB0B0"/><stop offset=".45" stop-color="#C9D6D4"/><stop offset=".55" stop-color="#E9EFEC"/><stop offset="1" stop-color="#8FA09F"/></linearGradient>
  <radialGradient id="drRug" cx=".6" cy=".4" r=".7"><stop offset="0" stop-color="#D3A09B"/><stop offset=".7" stop-color="#B57C7B"/><stop offset="1" stop-color="#93605F"/></radialGradient>

  <linearGradient id="btWall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1F3330"/><stop offset=".6" stop-color="#2D4742"/><stop offset="1" stop-color="#38554F"/></linearGradient>
  <linearGradient id="btRoom" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6E7D3"/><stop offset=".55" stop-color="#E8CFB9"/><stop offset="1" stop-color="#CFAE98"/></linearGradient>
  <linearGradient id="btFloor" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#A58E79"/><stop offset=".6" stop-color="#C9B49D"/><stop offset="1" stop-color="#DCC9B3"/></linearGradient>
  <radialGradient id="btSpot" cx=".56" cy="0" r="1"><stop offset="0" stop-color="#FFF1D2" stop-opacity=".9"/><stop offset=".65" stop-color="#FFF1D2" stop-opacity="0"/></radialGradient>
  <linearGradient id="btPod" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#B49E8A"/><stop offset=".6" stop-color="#EADBC8"/><stop offset="1" stop-color="#F6EBDB"/></linearGradient>
</defs>`;

// what her own figure throws on the ground: a wide soft shadow to the left and a tight one under her feet
const herShadow = (y, a = 1) => `<ellipse cx="268" cy="${y + 3}" rx="92" ry="13" fill="${UMBER}" opacity="${0.3 * a}" filter="url(#rmB8)"/><ellipse cx="296" cy="${y}" rx="46" ry="7" fill="${UMBER}" opacity="${0.38 * a}" filter="url(#rmB3)"/>`;
const sconce = (x, y) => `<g transform="translate(${x} ${y})"><circle r="46" fill="url(#rmGlow)"/><path d="M-1.500 2h3v22h-3z" fill="url(#rmBrassV)"/><path d="M-10-12h20l-4 15h-12z" fill="#FFF1D6"/><path d="M-10-12h20l-4 15h-12z" fill="url(#rmSide)" opacity=".5"/></g>`;
const bevel = (x, y, w, h, hi, lo) => `<path d="M${x} ${y + h}V${y}H${x + w}" fill="none" stroke="${lo}" stroke-width="1.500"/><path d="M${x + w} ${y}V${y + h}H${x}" fill="none" stroke="${hi}" stroke-width="1.500"/>`;
const boards = (y0, n, col) => Array.from({ length: n }, (_, i) => `<path d="M0 ${y0 + i * i * 3.2 + i * 9}H600" stroke="${col}" stroke-width="1"/>`).join('');

// a walnut cabinet bay with a rail of her clothes under a warm strip light, boxes above, shoes below
const W = 108;
function hang(cols) {
  const w = W, n = cols.length;
  return cols.map((c, i) => {
    const gx = n === 1 ? w / 2 : 16 + i * ((w - 32) / (n - 1)), len = 100 + ((i * 37) % 3) * 24;
    const d = `M${gx - 9} 14q9-9 18 0l2 ${len}q-11 5-22 0z`;
    return `<path d="M${gx} 0v8" stroke="${BRASS_D}" stroke-width="1.200"/><path d="${d}" fill="${c}"/><path d="${d}" fill="url(#rmCloth)"/><path d="${d}" fill="url(#rmHang)"/>`;
  }).join('');
}
function bay(x, flip) {
  const w = W;
  const box = (bx, by, bw, bh, col, lid) => `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="2.500" fill="${col}"/><rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="2.500" fill="url(#rmSide)"/><rect x="${bx - 2}" y="${by - 5}" width="${bw + 4}" height="7" rx="2" fill="${lid}"/>`;
  const boxes = flip ? box(14, -56, 38, 22, '#8FB3AB', '#A7C7C0') + box(60, -50, 34, 16, '#C98F8C', '#DDA9A4')
    : `<ellipse cx="34" cy="-36" rx="22" ry="5" fill="#C9B39A"/><path d="M20-36q2-18 14-18t14 18z" fill="#E2D2BC"/><path d="M20-36q2-18 14-18t14 18z" fill="url(#rmSide)"/><path d="M20-38h28" stroke="#6F8A5E" stroke-width="3"/>` + box(62, -54, 32, 20, '#7E9DB0', '#98B4C4');
  const shoes = [0, 1, 2].map(i => `<path d="M${14 + i * 30} 262q10-12 16-2l8 3v4h-24z" fill="${['#C98F8C', '#2B2422', BRASS][(i + (flip ? 1 : 0)) % 3]}"/><path d="M${12 + i * 30} 267h28" stroke="${UMBER}" stroke-width="2" opacity=".5" filter="url(#rmB3)"/>`).join('');
  return `<g transform="translate(${x} 112)">
    <rect x="-16" y="-70" width="${w + 26}" height="366" rx="6" fill="${UMBER}" opacity=".4" filter="url(#rmB8)"/>
    <rect x="-6" y="-76" width="${w + 12}" height="368" rx="5" fill="url(#drWood)"/>
    <rect x="2" y="-68" width="${w - 4}" height="38" fill="url(#drIn)"/>${boxes}
    <rect x="2" y="-22" width="${w - 4}" height="240" fill="url(#drIn)"/>
    <rect x="2" y="-22" width="${w - 4}" height="90" fill="#FFE2B0" opacity=".2"/><rect x="6" y="-22" width="${w - 12}" height="3" fill="#FFF1D6"/><rect x="2" y="-26" width="${w - 4}" height="26" fill="#FFE2B0" opacity=".5" filter="url(#rmB8)"/>
    <path d="M4 0h${w - 8}" stroke="url(#rmBrassV)" stroke-width="3.500" stroke-linecap="round"/>
    <rect x="2" y="-22" width="16" height="240" fill="${UMBER}" opacity=".35" filter="url(#rmB3)"/>
    <rect x="2" y="226" width="${w - 4}" height="46" fill="url(#drIn)"/><rect x="2" y="226" width="${w - 4}" height="12" fill="#FFE2B0" opacity=".22" filter="url(#rmB3)"/>${shoes}
    <path d="M-6-28h${w + 12}M-6 220h${w + 12}" stroke="#93705A" stroke-width="5"/><path d="M-6-25h${w + 12}M-6 223h${w + 12}" stroke="${UMBER}" stroke-width="1.500" opacity=".5"/>
    <rect x="-6" y="-76" width="${w + 12}" height="368" rx="5" fill="none" stroke="#A9856C" stroke-width="1" opacity=".6"/></g>`;
}

// Her dressing room, its cabinets still empty. The page shows a picture of it (assets/room/dressing.webp, made from this by
// tools/room/room.cjs: its soft shadows are dear to paint while a page is moving); after a change here, make the picture again.
export function dressingRoom() {
  return `<svg viewBox="0 0 600 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${DEFS}
  <rect width="600" height="520" fill="url(#drWall)"/><rect width="600" height="410" fill="url(#rmTop)"/>
  <path d="M470 60l150-30v330l-150 44z" fill="#FFE9C9" opacity=".22" filter="url(#rmB20)"/>
  <path d="M0 58H600" stroke="#E3D2C6" stroke-width="2.500" opacity=".7"/><path d="M0 61H600" stroke="${UMBER}" stroke-width="1" opacity=".25"/>
  ${[20, 500].map(x => bevel(x, 84, 80, 300, '#E3D2C6', '#8D7669')).join('')}
  <rect y="414" width="600" height="106" fill="url(#drFloor)"/>${boards(424, 6, '#6B4D3A')}
  <path d="M330 520L470 414H600V520z" fill="#FFE9C9" opacity=".16" filter="url(#rmB8)"/>
  <rect y="402" width="600" height="12" fill="#D9C8BB"/><rect y="402" width="600" height="12" fill="url(#rmSide)" opacity=".6"/>
  <rect y="412" width="600" height="16" fill="${UMBER}" opacity=".4" filter="url(#rmB3)"/>
  ${bay(118, false)}${bay(374, true)}
  <path d="M236 408V172a56 56 0 0 1 112 0V408z" fill="${UMBER}" opacity=".35" filter="url(#rmB8)"/>
  <path d="M244 404V172a56 56 0 0 1 112 0V404z" fill="url(#drGlass)" stroke="url(#rmBrass)" stroke-width="6"/>
  <path d="M262 380V180a38 38 0 0 1 30-37M320 400l24-240" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".35" fill="none"/>
  <circle cx="300" cy="108" r="7" fill="url(#rmBrass)"/><path d="M286 116q14-10 28 0" stroke="url(#rmBrassV)" stroke-width="3" fill="none"/>
  ${sconce(232, 150)}${sconce(368, 150)}
  <ellipse cx="292" cy="479" rx="140" ry="27" fill="${UMBER}" opacity=".3" filter="url(#rmB8)"/>
  <ellipse cx="300" cy="474" rx="132" ry="27" fill="url(#drRug)"/><ellipse cx="300" cy="474" rx="116" ry="22" fill="none" stroke="#F3DCD2" stroke-width="1.500" stroke-dasharray="3 6" opacity=".7"/>
  ${herShadow(468)}
  <rect width="600" height="520" fill="url(#rmVig)"/></svg>`;
}

// What hangs in the cabinets, laid over that picture: `cols` are the colours of the clothes she owns.
export function hangings(cols = []) {
  const half = Math.ceil(cols.length / 2), left = cols.slice(0, half).slice(0, 6), right = cols.slice(half).slice(0, 6);
  const rail = (x, l) => `<g transform="translate(${x} 112)">${hang(l)}<path d="M4 0h${W - 8}" stroke="#C9983B" stroke-width="3.500" stroke-linecap="round"/><rect x="2" y="-22" width="22" height="240" fill="url(#hgDark)"/></g>`;
  return `<svg viewBox="0 0 600 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>
  <linearGradient id="rmCloth" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${UMBER}" stop-opacity=".45"/><stop offset=".6" stop-color="${UMBER}" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity=".22"/></linearGradient>
  <linearGradient id="rmHang" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE2B0" stop-opacity=".25"/><stop offset=".25" stop-color="${UMBER}" stop-opacity="0"/><stop offset="1" stop-color="${UMBER}" stop-opacity=".4"/></linearGradient>
  <linearGradient id="hgDark"><stop offset=".3" stop-color="${UMBER}" stop-opacity=".35"/><stop offset="1" stop-color="${UMBER}" stop-opacity="0"/></linearGradient></defs>
  ${rail(118, left.length ? left : ['#F1ECE3'])}${rail(374, right.length ? right : ['#DCEEEB'])}</svg>`;
}

// The boutique: deep green walls, brass, a fitting room lit from inside (its curtain is laid over it by the screen).
export function boutiqueRoom() {
  const tile = Array.from({ length: 5 }, (_, r) => Array.from({ length: 16 }, (_, c) => {
    const y = 424 + r * 20, h = 20, x = -20 + c * 42 + (r % 2 ? 21 : 0);
    return (c + r) % 2 ? '' : `<path d="M${x} ${y + h / 2}l21-${h / 2} 21 ${h / 2}-21 ${h / 2}z" fill="#8E7662" opacity="${0.3 + r * 0.06}"/>`;
  }).join('')).join('');
  const thing = (d, col) => `<path d="${d}" fill="${col}"/><path d="${d}" fill="url(#rmSide)"/>`;
  const shelf = x => `<g transform="translate(${x} 150)"><rect x="0" y="0" width="92" height="230" rx="4" fill="#16272480"/><rect x="0" y="0" width="92" height="230" rx="4" fill="url(#rmTop)"/>
    ${[40, 104, 168].map(y => `<rect x="0" y="${y - 40}" width="92" height="22" fill="#FFE2B0" opacity=".16" filter="url(#rmB3)"/><path d="M-4 ${y}h100" stroke="url(#rmBrassV)" stroke-width="3.500" stroke-linecap="round"/><path d="M-2 ${y + 4}h96" stroke="#0E1A18" stroke-width="3" opacity=".5" filter="url(#rmB3)"/>`).join('')}
    ${thing('M8 20h34v18H8z', '#C98F8C')}${thing('M8 9h34v11H8z', '#8FB3AB')}${thing('M54 38q0-22 14-22t14 22z', '#E2D2BC')}<path d="M50 38h36" stroke="#C9B39A" stroke-width="4" stroke-linecap="round"/>
    ${thing('M12 102V76q0-8 12-8t12 8v26z', BRASS)}<path d="M17 70q7-16 14 0" fill="none" stroke="${BRASS_D}" stroke-width="2.500"/>${thing('M50 82h34v20H50z', '#7E9DB0')}${thing('M50 73h34v9H50z', '#E9E1D6')}
    ${thing('M10 166q10-14 18-3l10 3H10z', '#B9797A')}${thing('M50 166q10-14 18-3l10 3H50z', '#B9797A')}</g>`;
  const arch = 'M196 414V150a104 104 0 0 1 208 0V414z';
  return `<svg viewBox="0 0 600 520" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${DEFS}
  <rect width="600" height="520" fill="url(#btWall)"/><rect width="600" height="410" fill="url(#rmTop)"/>
  <path d="M0 44H600" stroke="url(#rmBrassV)" stroke-width="2" opacity=".8"/><path d="M0 52H600" stroke="${BRASS}" stroke-width="1" opacity=".35"/>
  ${[0, 1, 2, 3, 4, 5, 6].map(i => bevel(-18 + i * 96, 70, 80, 320, '#4E6D66', '#17292650')).join('')}
  <rect y="414" width="600" height="106" fill="url(#btFloor)"/>${tile}
  <path d="M320 520L450 414H600V520z" fill="#FFE9C9" opacity=".18" filter="url(#rmB8)"/>
  <rect y="402" width="600" height="12" fill="#1B2E2B"/><rect y="412" width="600" height="18" fill="${UMBER}" opacity=".45" filter="url(#rmB3)"/>
  ${shelf(84)}${shelf(424)}
  <path d="M186 418V150a114 114 0 0 1 228 0V418z" fill="#FFE2B0" opacity=".22" filter="url(#rmB20)"/>
  <path d="${arch}" fill="url(#btRoom)"/><path d="${arch}" fill="url(#btSpot)"/>
  <path d="M196 414V150a104 104 0 0 1 60-94V414z" fill="${UMBER}" opacity=".3" filter="url(#rmB8)"/>
  <path d="M196 414h208v-40H196z" fill="${UMBER}" opacity=".18" filter="url(#rmB8)"/>
  <path d="${arch}" fill="none" stroke="url(#rmBrass)" stroke-width="7"/><path d="M200 414V150a100 100 0 0 1 200 0V414" fill="none" stroke="${UMBER}" stroke-width="2" opacity=".35"/>
  <ellipse cx="288" cy="480" rx="126" ry="24" fill="${UMBER}" opacity=".38" filter="url(#rmB8)"/>
  <path d="M188 462v8a112 24 0 0 0 224 0v-8z" fill="url(#btPod)"/><ellipse cx="300" cy="462" rx="112" ry="24" fill="#F3E7D6"/><ellipse cx="300" cy="462" rx="112" ry="24" fill="url(#rmSide)" opacity=".5"/><ellipse cx="300" cy="462" rx="96" ry="19" fill="none" stroke="url(#rmBrass)" stroke-width="1.800"/>
  ${herShadow(461, 0.9)}
  ${[150, 450].map(x => `<g transform="translate(${x} 0)"><path d="M0 0v84" stroke="url(#rmBrassV)" stroke-width="2"/><circle cy="120" r="64" fill="url(#rmGlow)"/><path d="M-16 104q0-22 16-22t16 22z" fill="#FFF1D6"/><path d="M-16 104q0-22 16-22t16 22z" fill="url(#rmSide)" opacity=".45"/></g>`).join('')}
  <rect width="600" height="520" fill="url(#rmVig)"/></svg>`;
}
