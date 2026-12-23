// The shopping street at night (screens/shops.js), drawn in code, 400 x 860.
// A true one-point perspective: every wall, window and stripe on the road is
// placed in metres and projected, so the two rows of stone fronts run together
// down the street. Palette as in the rest of the game: indigo to rose to
// apricot in the sky, warm light out of the windows, umber and violet shadows.
//   shop places, as Ejak marked them on his photograph of Oxford Street:
//   the first and largest on the left, then the second; the third and largest
//   on the right, then the fourth further in; two empty shops far down.
const VX = 200, VY = 462, F = 520, HALF = 5.1, EYE = 1.6;   // vanishing point, focal length, half the street, eye height (hers: every head on the pavement, and her own, meets the horizon)
const f1 = n => n.toFixed(1);
// metres to the picture: x across (right is plus), y up from the pavement, z away from us
const pt = (x, y, z) => [VX + F * x / z, VY - F * (y - EYE) / z];
const P = (x, y, z) => pt(x, y, z).map(f1).join(' ');
const poly = (pts, fill, more = '') => `<path d="M${pts.map(p => P(...p)).join('L')}Z" fill="${fill}"${more}/>`;
// a piece of a street wall: s = -1 left row, 1 right row; from z0 to z1, y0 to y1; out = metres it stands out into the street
const wall = (s, z0, z1, y0, y1, fill, more = '', out = 0) => poly([[s * (HALF - out), y0, z0], [s * (HALF - out), y1, z0], [s * (HALF - out), y1, z1], [s * (HALF - out), y0, z1]], fill, more);
const rnd = seed => { let a = seed; return () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; };
const FRONT = 5.6;      // height of a shopfront
// where the shops stand: [side, from, to]
export const PLACES = [[-1, 12.6, 23.4], [-1, 23.7, 62], [1, 12.6, 23.4], [1, 23.7, 62]];
const EMPTY = [[-1, 62.5, 130], [1, 62.5, 130]];

const lin = (id, stops, x2 = 0, y2 = 1, more = '') => `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"${more}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`;
const rad = (id, c, a = .9) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset=".4" stop-color="${c}" stop-opacity="${a * .35}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`;

function defs(shops) {
  return `<defs>
  ${lin('stSky', [[0, '#1C1740'], [.3, '#3B2C6E'], [.62, '#8A5A9C'], [.82, '#E08F9E'], [1, '#FFC79A']])}
  ${lin('stRoad', [[0, '#8E6A86'], [.16, '#5B4468'], [.55, '#372B4E'], [1, '#231B38']])}
  ${lin('stStoneL', [[0, '#4B3D63'], [.55, '#7C6480'], [1, '#C08F8C']], 1, 0)}${lin('stStoneR', [[0, '#C9958C'], [.45, '#8F7086'], [1, '#5E4C72']], 1, 0)}
  ${lin('stDown', [[0, '#1C1740', .55], [.5, '#1C1740', .12], [1, '#FFB98A', .16]])}
  ${lin('stRoofL', [[0, '#221B40'], [1, '#6D5380']], 1, 0)}${lin('stRoofR', [[0, '#7A5B82'], [1, '#2C2349']], 1, 0)}
  ${lin('stWin', [[0, '#FFE9B8'], [1, '#F6A96E']])}${lin('stDark', [[0, '#3B315C'], [1, '#574672']])}
  ${lin('stBrass', [[0, '#F0D08A'], [1, '#8E6A24']])}
  ${rad('stGlow', '#FFD9A0')}${rad('stStar', '#FFF1D2')}${rad('stRose', '#F2A2B4', .7)}
  <filter id="stB2" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2"/></filter>
  <filter id="stB6" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="stB9" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="7"/></filter>
  <filter id="stB14" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="14"/></filter>
  ${shops.map(s => lin('stN' + s.id, [[0, '#FFF3D6'], [.45, s.niche[0]], [1, s.niche[1]]]) + lin('stW' + s.id, [[0, s.wall[1]], [1, s.wall[0]]]) + lin('stR' + s.id, [[0, s.niche[0], .5], [1, s.accent, 0]])).join('')}
  </defs>`;
}

/* ---------- the upper floors ---------- */
function floors(s, z0, z1, bays, seed, top = 19) {
  const r = rnd(seed), st = s < 0 ? 'stStoneL' : 'stStoneR';
  let g = wall(s, z0, z1, FRONT, top - 2.6, `url(#${st})`) + wall(s, z0, z1, FRONT, top - 2.6, 'url(#stDown)');
  // the mansard roof leans back, with its row of little windows
  const lean = 1.5, roof = `url(#${s < 0 ? 'stRoofL' : 'stRoofR'})`;
  g += poly([[s * HALF, top - 2.6, z0], [s * (HALF + lean), top, z0], [s * (HALF + lean), top, z1], [s * HALF, top - 2.6, z1]], roof);
  const w = (z1 - z0) / bays, rows = [[6.7, 9], [9.9, 12.1], [12.9, 14.8]];
  for (let i = 0; i < bays; i++) {
    const a = z0 + w * (i + .24), b = z0 + w * (i + .76);
    rows.forEach(([y0, y1], k) => {
      const lit = r() < .56;
      g += wall(s, a - w * .05, b + w * .05, y0 - .18, y1 + .22, '#FFE2C4', ' opacity=".2"');
      if (lit) g += wall(s, a, b, y0, y1, 'url(#stWin)', k ? ' opacity=".9"' : '') + wall(s, a, b, y0, y0 + (y1 - y0) * .5, '#C9764E', ' opacity=".18"');
      else g += wall(s, a, b, y0, y1, 'url(#stDark)');
      const m = (a + b) / 2, y = (y0 + y1) / 2;
      g += `<path d="M${P(s * HALF, y0, m)}L${P(s * HALF, y1, m)}M${P(s * HALF, y, a)}L${P(s * HALF, y, b)}" stroke="#3A2A44" stroke-width="${f1(26 / a)}" opacity=".55" fill="none"/>`;
    });
    // pilasters stand out of the wall and take the light on one side
    const c = z0 + w * i; g += wall(s, c, c + w * .1, FRONT, 15.2, '#FFE2C4', ' opacity=".22"') + wall(s, c + w * .1, c + w * .16, FRONT, 15.2, '#241C42', ' opacity=".3"');
    // dormers
    const d0 = z0 + w * (i + .34), d1 = z0 + w * (i + .66), on = r() < .5;
    const up = t => [s * (HALF + lean * t), top - 2.6 + 2.6 * t];
    g += poly([[...up(.2), d0], [...up(.72), d0], [...up(.72), d1], [...up(.2), d1]], on ? 'url(#stWin)' : 'url(#stDark)');
  }
  // cornices: a lit edge above, a shadow below
  for (const [y, h] of [[FRONT + .1, .5], [9.3, .28], [15.2, .75]]) g += wall(s, z0, z1, y - .5, y, '#1C1740', ' opacity=".28"', .1) + wall(s, z0, z1, y, y + h, '#E9BFA6', ' opacity=".62"', .3);
  return g;
}

/* ---------- a shop at street level ---------- */
// cols: the colours of what it sells, for the figures in the window
function front(shop, [s, z0, z1], cols) {
  const L = z1 - z0, at = u => z0 + L * u, near = z0 < 20, n = near ? 3 : 2;
  let g = wall(s, z0, z1, 0, FRONT, `url(#stW${shop.id})`) + wall(s, z0, z1, 0, FRONT, '#1C1740', ' opacity=".18"');
  const door = near ? [.4, .56] : [.42, .6], bays = [[.05, door[0] - .04], [door[1] + .04, .95]];
  bays.forEach(([a, b], k) => {
    g += wall(s, at(a), at(b), .55, 3.55, `url(#stN${shop.id})`) + wall(s, at(a), at(b), .55, 1.1, shop.accent, ' opacity=".25"');
    for (let i = 0; i < (k ? n - 1 : n - 1); i++) {   // a figure in a dress of one of the shop's colours
      const z = at(a + (b - a) * (i + 1) / n), c = cols[(k * 2 + i) % cols.length], w = L * .03, h = shop.kind === 'hair';
      g += h ? `<ellipse cx="${f1(pt(s * HALF, 2.1, z)[0])}" cy="${f1(pt(s * HALF, 2.1, z)[1])}" rx="${f1(F * w * HALF / (z * z) * 1.1)}" ry="${f1(F * .55 / z)}" fill="${c}"/>`
        : poly([[s * HALF, .55, z - w * .12], [s * HALF, 1.2, z - w * .12], [s * HALF, 1.2, z + w * .12], [s * HALF, .55, z + w * .12]], '#8E6A24') + poly([[s * HALF, 1.1, z - w * 1.7], [s * HALF, 2.02, z - w * .68], [s * HALF, 2.62, z - w * 1.05], [s * HALF, 2.72, z - w * .3], [s * HALF, 2.72, z + w * .3], [s * HALF, 2.62, z + w * 1.05], [s * HALF, 2.02, z + w * .68], [s * HALF, 1.1, z + w * 1.7]], c, ' stroke="#3A2A44" stroke-opacity=".4" stroke-width=".6" stroke-linejoin="round"')
          + `<circle cx="${f1(pt(s * HALF, 2.85, z)[0])}" cy="${f1(pt(s * HALF, 2.85, z)[1])}" r="${f1(F * .1 / z)}" fill="#E6CDB4" stroke="#8E6A24" stroke-width=".5"/>`;
    }
    g += wall(s, at(a), at(b), .55, 3.55, 'none', ` stroke="#F0D08A" stroke-width="${f1(28 / at(a))}"`);
  });
  g += wall(s, at(door[0]), at(door[1]), 0, 3.4, '#FFE9C0') + wall(s, at(door[0]), at(door[1]), 0, 3.4, shop.accent, ' opacity=".28"') + wall(s, at(door[0]), at(door[1]), 0, 3.4, 'none', ` stroke="#F0D08A" stroke-width="${f1(24 / z0)}"`);
  // the awning leans out over the pavement, striped
  const o = 1.25, k = near ? 12 : 12;
  for (let i = 0; i < k; i++) g += poly([[s * HALF, 4.35, at(i / k)], [s * (HALF - o), 3.5, at(i / k)], [s * (HALF - o), 3.5, at((i + 1) / k)], [s * HALF, 4.35, at((i + 1) / k)]], i % 2 ? '#FFF1E2' : shop.accent);
  g += poly([[s * HALF, 4.35, z0], [s * (HALF - o), 3.5, z0], [s * (HALF - o), 3.5, z1], [s * HALF, 4.35, z1]], '#1C1740', ' opacity=".22"');
  g += poly([[s * (HALF - o), 3.5, z0], [s * (HALF - o), 3.22, z0], [s * (HALF - o), 3.22, z1], [s * (HALF - o), 3.5, z1]], shop.accent);
  // the barber's pole
  if (shop.kind === 'hair') { const z = z0 + L * .03, [x, y] = pt(s * (HALF - .7), 3.1, z), h = F * 1.5 / z, w = F * .2 / z; g += `<g transform="translate(${f1(x)} ${f1(y)})"><rect x="${f1(-w)}" width="${f1(2 * w)}" height="${f1(h)}" rx="${f1(w)}" fill="#FFF8F0"/>${[0, 1, 2, 3].map(i => `<path d="M${f1(-w)} ${f1(h * (.14 + i * .22))}L${f1(w)} ${f1(h * (.02 + i * .22))}v${f1(h * .1)}L${f1(-w)} ${f1(h * (.24 + i * .22))}z" fill="#C25560"/>`).join('')}</g>`; }
  return g;
}
// light that falls out of the shop onto the pavement and the wet road
const spill = (shop, [s, z0, z1]) => poly([[s * HALF, 0, z0], [s * HALF, 0, z1], [s * (HALF - 2.6), 0, z1 * .92], [s * (HALF - 3.6), 0, z0 * .74]], `url(#stR${shop.id})`, ' filter="url(#stB9)"');

function empty([s, z0, z1]) {
  const L = z1 - z0;
  return wall(s, z0, z1, 0, FRONT, '#54416A') + [[.08, .44], [.54, .92]].map(([a, b]) => wall(s, z0 + L * a, z0 + L * b, .6, 3.7, 'url(#stDark)', ' stroke="#C9A06A" stroke-opacity=".6" stroke-width=".5"')).join('');
}

/* ---------- things in the street ---------- */
// a string of lights from roof to roof
function lights(z, y, sag, seed) {
  const n = 13, r = rnd(seed), k = Math.min(1, 26 / z); let d = '', g = '';
  for (let i = 0; i <= n; i++) {
    const u = i / n, [x, yy] = pt(-HALF + 2 * HALF * u, y - sag * 4 * u * (1 - u), z); d += (i ? 'L' : 'M') + f1(x) + ' ' + f1(yy);
    if (i && i < n) g += `<circle cx="${f1(x)}" cy="${f1(yy)}" r="${f1(11 * k)}" fill="url(#stStar)"/>` + (i % 3 ? `<circle cx="${f1(x)}" cy="${f1(yy + 1)}" r="${f1(2 * k)}" fill="${r() < .5 ? '#FFF1D2' : '#FFD0C4'}"/>` : star(x, yy + 7 * k, 7.5 * k));
  }
  return `<path d="${d}" fill="none" stroke="#F0D08A" stroke-width="${f1(1.1 * k)}" opacity=".6"/>${g}`;
}
const star = (x, y, r) => `<path transform="translate(${f1(x)} ${f1(y)})" d="${[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i * Math.PI / 4, q = i % 2 ? r * .34 : r; return (i ? 'L' : 'M') + f1(q * Math.sin(a)) + ' ' + f1(-q * Math.cos(a)); }).join('')}Z" fill="#FFF1D2"/>`;
function lamp(s, z) {
  const x = s * (HALF - 1.75), [a, b] = pt(x, 0, z), [, t] = pt(x, 4.6, z), k = F / z / 20;
  return `<circle cx="${f1(a)}" cy="${f1(t)}" r="${f1(46 * k)}" fill="url(#stGlow)"/><path d="M${f1(a)} ${f1(b)}V${f1(t + 6 * k)}" stroke="#2A2140" stroke-width="${f1(2.6 * k)}"/><path d="M${f1(a - 5 * k)} ${f1(t + 7 * k)}l${f1(-2 * k)} ${f1(-12 * k)}h${f1(14 * k)}l${f1(-2 * k)} ${f1(12 * k)}z" fill="#FFE9B8" stroke="#2A2140" stroke-width="${f1(1.3 * k)}"/><path d="M${f1(a - 8 * k)} ${f1(t - 5 * k)}q${f1(8 * k)} ${f1(-10 * k)} ${f1(16 * k)} 0z" fill="#2A2140"/>`;
}
// a red double-decker coming toward us, x = its middle
function bus(x, z) {
  const k = F / z, [cx, by] = pt(x, 0, z), w = 2.5 * k, h = 4.4 * k, X = cx - w / 2, Y = by - h, r = (a, b, c, d, fill, m = '') => `<rect x="${f1(X + a * w)}" y="${f1(Y + b * h)}" width="${f1(c * w)}" height="${f1(d * h)}" ${m} fill="${fill}"/>`;
  return `<ellipse cx="${f1(cx)}" cy="${f1(by)}" rx="${f1(w * .62)}" ry="${f1(w * .1)}" fill="#1C1740" opacity=".6"/>${poly([[x + 1.25 * Math.sign(-x), .4, z], [x + 1.25 * Math.sign(-x), 4.2, z], [x + 1.25 * Math.sign(-x), 4.2, z + 9], [x + 1.25 * Math.sign(-x), .4, z + 9]], '#8E2136')}
    ${r(0, 0, 1, .96, '#C63A48', `rx="${f1(w * .09)}"`)}${r(.07, .07, .86, .25, 'url(#stWin)', `rx="${f1(w * .04)}"`)}${r(.07, .36, .86, .1, '#2A2140')}${r(.2, .38, .6, .06, '#FFC46B')}${r(.07, .5, .86, .24, 'url(#stWin)', `rx="${f1(w * .04)}" opacity=".85"`)}${r(0, .82, 1, .04, '#F2A2A2')}
    ${[.14, .86].map(q => `<circle cx="${f1(X + q * w)}" cy="${f1(Y + .87 * h)}" r="${f1(w * .26)}" fill="url(#stStar)"/><circle cx="${f1(X + q * w)}" cy="${f1(Y + .87 * h)}" r="${f1(w * .05)}" fill="#FFF8E6"/>`).join('')}`;
}
// people as soft shapes with a warm edge from the windows
function walker(x, z, col, bag) {
  const k = F / z, [cx, by] = pt(x, 0, z), h = 1.68 * k, w = .5 * k, e = x > 0 ? 1 : -1;
  return `<ellipse cx="${f1(cx)}" cy="${f1(by)}" rx="${f1(w * .7)}" ry="${f1(w * .16)}" fill="#1C1740" opacity=".5"/><path d="M${f1(cx - w * .2)} ${f1(by)}L${f1(cx - w * .1)} ${f1(by - h * .5)}h${f1(w * .22)}L${f1(cx + w * .26)} ${f1(by)}" stroke="#2A2140" stroke-width="${f1(w * .2)}" fill="none"/>
    <path d="M${f1(cx - w * .5)} ${f1(by - h * .32)}Q${f1(cx - w * .52)} ${f1(by - h * .82)} ${f1(cx)} ${f1(by - h * .84)}T${f1(cx + w * .5)} ${f1(by - h * .32)}z" fill="${col}"/><path d="M${f1(cx + e * w * .5)} ${f1(by - h * .32)}Q${f1(cx + e * w * .52)} ${f1(by - h * .82)} ${f1(cx)} ${f1(by - h * .84)}" stroke="#FFD9A0" stroke-width="${f1(k * .05)}" fill="none" opacity=".8"/>
    <circle cx="${f1(cx)}" cy="${f1(by - h * .92)}" r="${f1(h * .085)}" fill="#3A2A44"/>${bag ? `<rect x="${f1(cx + w * .42)}" y="${f1(by - h * .38)}" width="${f1(w * .4)}" height="${f1(h * .17)}" fill="${bag}"/>` : ''}`;
}

/* ---------- the whole picture ---------- */
// shops: the four, in the order of PLACES. cols(shop): colours of its pieces.
export function streetArt(shops, cols) {
  const far = Array.from({ length: 9 }, (_, i) => `<rect x="${165 + i * 8}" y="${412 + (i * 53) % 17}" width="9" height="60" fill="${i % 2 ? '#A9718F' : '#8F6188'}"/>`).join('');
  const stars = Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 97) % 400}" cy="${(i * 61) % 300}" r="${i % 5 ? .8 : 1.4}" fill="#FFF1D2" opacity="${.35 + (i % 4) * .15}"/>`).join('');
  const road = [[-.12, .12]].map(([a, b]) => Array.from({ length: 9 }, (_, i) => { const z = 9 + i * i * 1.3 + i * 4; return poly([[a, 0, z], [b, 0, z], [b, 0, z + 2.2], [a, 0, z + 2.2]], '#FFE2C4', ' opacity=".5"'); }).join('')).join('');
  // the zebra she stands on, and the lights that lie on the wet road
  const zebra = Array.from({ length: 9 }, (_, i) => { const x = -4.4 + i * 1.04; return poly([[x, 0, 2.15], [x + .52, 0, 2.15], [x + .52, 0, 3.7], [x, 0, 3.7]], '#FFEEDC', ' opacity=".34"'); }).join('');
  const kerb = s => poly([[s * HALF, 0, 5.5], [s * HALF, 0, 160], [s * (HALF - 2.3), 0, 160], [s * (HALF - 2.3), 0, 5.5]], '#9C7C92', ' opacity=".75"') + poly([[s * (HALF - 2.3), 0, 5.5], [s * (HALF - 2.3), 0, 160], [s * (HALF - 2.45), 0, 160], [s * (HALF - 2.45), 0, 5.5]], '#FFE2C4', ' opacity=".55"');
  const row = s => EMPTY.filter(p => p[0] === s).map(p => floors(s, p[1], p[2], 4, 77 + s, 17) + empty(p)).join('')
    + PLACES.map((p, i) => [p, i]).filter(([p]) => p[0] === s).reverse().map(([p, i]) => floors(s, p[1] - (i % 2 ? 0 : 4.5), p[2], i % 2 ? 5 : 4, 11 + i * 7, i % 2 ? 18 : 20) + `<g class="stshop" data-place="${i}">${front(shops[i], p, cols(shops[i]))}</g>`).join('');
  return `<svg viewBox="0 0 400 860" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${defs(shops)}
  <rect width="400" height="480" fill="url(#stSky)"/>${stars}<circle cx="248" cy="196" r="70" fill="url(#stStar)" opacity=".5"/><circle cx="248" cy="196" r="17" fill="#FFF1D2"/><circle cx="242" cy="192" r="15" fill="#5A4286" opacity=".32"/>
  <ellipse cx="200" cy="452" rx="120" ry="60" fill="url(#stGlow)"/>${far}
  <rect y="466" width="400" height="394" fill="url(#stRoad)"/><ellipse cx="200" cy="482" rx="90" ry="24" fill="url(#stGlow)" opacity=".8"/>
  ${kerb(-1)}${kerb(1)}${row(-1)}${row(1)}
  ${PLACES.map((p, i) => spill(shops[i], p)).join('')}${road}${zebra}
  ${lights(64, 11.5, 2, 5)}${lights(40, 11.8, 2, 9)}${lamp(-1, 60)}${lamp(1, 60)}
  ${bus(2.05, 26)}${walker(-3.6, 40, '#5B4C86', '#E9A98C')}${walker(-3.2, 33, '#8E5468')}${walker(3.7, 36, '#4D5C8C')}${walker(3.4, 27, '#7A4F78', '#F0D08A')}${walker(-3.9, 19, '#3F5C6E', '#F2A2B4')}
  ${lamp(-1, 23.5)}${lamp(1, 23.5)}${lights(23.4, 11.4, 2.2, 3)}
  ${[[60, 640, '#F6A96E'], [342, 652, '#F2A2B4'], [150, 600, '#FFD9A0'], [262, 604, '#F6A96E'], [110, 760, '#B79AE0'], [306, 772, '#F6A96E']].map(([x, y, c]) => `<ellipse cx="${x}" cy="${y}" rx="13" ry="58" fill="${c}" opacity=".2" filter="url(#stB14)"/>`).join('')}
  </svg>`;
}
// where a shop's sign hangs, in parts of the picture: [x, y] of its middle
export const signAt = i => { const [s, z0, z1] = PLACES[i], z = 2 / (1 / Math.max(z0, F * HALF / 200) + 1 / z1), [x] = pt(s * HALF, 0, z); return [x / 400, pt(0, FRONT + (i % 2 ? 1.5 : .9), i % 2 ? z0 * 1.12 : 19)[1] / 860]; };
export const futureAt = s => [pt(s * HALF, 0, 100)[0] / 400, pt(0, 2, 100)[1] / 860];
