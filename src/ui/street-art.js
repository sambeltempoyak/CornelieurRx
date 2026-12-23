import { LETTERS } from './street-letters.js';
// The shopping street at night (screens/shops.js), drawn in code: 760 x 860, of which a phone shows the middle 400 and
// slides to the rest.
// A true one-point perspective: every wall, window and stripe on the road is
// placed in metres and projected, so the two rows of stone fronts run together
// down the street. Palette as in the rest of the game: indigo to rose to
// apricot in the sky, warm light out of the windows, umber and violet shadows.
//   shop places, as Ejak marked them on his photograph of Oxford Street:
//   the first and largest on the left, then the second; the third and largest
//   on the right, then the fourth further in. Shops still to come: one nearer to us on each side, and two far down.
// Every shop wears a sign of its own, built in the same metres as its wall. The shops stand a little in the dark; the one that is tapped lights up (litArt).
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
export const PLACES = [[-1, 12.6, 23.7], [-1, 23.7, 62], [1, 12.6, 23.7], [1, 23.7, 62]];
const EMPTY = [[-1, 62.5, 130], [1, 62.5, 130]], NEAR = [[-1, 6.7, 12.6], [1, 6.7, 12.6]];
export const WIDE = { x: -180, w: 760, h: 860 };   // the part of the picture that is drawn, in its own units; its middle is VX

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
  ${lin('stBrass', [[0, '#F0D08A'], [1, '#8E6A24']])}${lin('stBell', [[0, '#7E5E2A'], [.35, '#D9B062'], [.6, '#C2954A'], [1, '#6E4E1C']], 1, 0)}${lin('stBellOn', [[0, '#D79B3E'], [.35, '#FFF0B8'], [.6, '#FFD778'], [1, '#C98A34']], 1, 0)}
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
  return g;
}
// light that falls out of the shop onto the pavement and the wet road
const spill = (shop, [s, z0, z1]) => poly([[s * HALF, 0, z0], [s * HALF, 0, z1], [s * (HALF - 2.6), 0, z1 * .92], [s * (HALF - 3.6), 0, z0 * .74]], `url(#stR${shop.id})`, ' filter="url(#stB9)"');

function empty([s, z0, z1]) {
  const L = z1 - z0;
  return wall(s, z0, z1, 0, FRONT, '#54416A') + [[.08, .44], [.54, .92]].map(([a, b]) => wall(s, z0 + L * a, z0 + L * b, .6, 3.7, 'url(#stDark)', ' stroke="#C9A06A" stroke-opacity=".6" stroke-width=".5"')).join('');
}

// a shop that has not opened: whitewash on the glass, and a few words written into it with a finger
function soon([s, z0, z1]) {
  const L = z1 - z0, at = u => z0 + L * u, st = s < 0 ? [.12, .86] : [.86, .12];
  let g = wall(s, z0, z1, 0, FRONT, '#5B476F') + wall(s, z0, z1, 4, FRONT - .2, '#463660') + wall(s, z0, z1, 0, .5, '#463660');
  g += wall(s, at(.06), at(.94), .6, 3.8, '#C7B3BE') + wall(s, at(.06), at(.94), .6, 3.8, '#8D769A', ' opacity=".45"');
  const w = rnd(9 + s); for (let i = 0; i < 9; i++) { const u = .1 + w() * .74, y = .9 + w() * 2.5; g += poly([[s * HALF, y, at(u)], [s * HALF, y + .32, at(u + .02)], [s * HALF, y + .2, at(u + .1)], [s * HALF, y - .1, at(u + .09)]], '#E9DAD9', ' opacity=".3"'); }
  g += word('Opening', wallText(s, at(st[0]), at(st[1]), 2.45, 'Opening', .62), '#4B3A63') + word('one day', wallText(s, at(st[0]), at(st[1]), 1.45, 'one day', .62), '#4B3A63');
  return g + wall(s, at(.06), at(.94), .6, 3.8, 'none', ' stroke="#C9A06A" stroke-width="2.4"') + `<path d="M${P(s * HALF, .6, at(.5))}L${P(s * HALF, 1.15, at(.5))}M${P(s * HALF, 3.3, at(.5))}L${P(s * HALF, 3.8, at(.5))}" stroke="#C9A06A" stroke-width="2"/>`;
}

/* ---------- lettering and signs, in the street's own perspective ---------- */
// Draws the outlines of a word. to(u, v) places a point: u along the word and v up, both in capital heights.
const widthOf = w => LETTERS[w].reduce((a, g) => a + g[0], 0) / 100;
const word = (w, to, fill, more) => outline(LETTERS[w], to, fill, more), one = (g, to, fill, more) => outline([g], to, fill, more);
function outline(glyphs, to, fill, more = '') {
  let d = '', at = 0;
  for (const [adv, path] of glyphs) {
    let x = 0, y = 0; const put = (a, b) => { const [X, Y] = to((at + a) / 100, b / 100); return f1(X) + ' ' + f1(Y); };
    for (const [, c, nums] of path.matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)) {
      const n = (nums.match(/-?\d+/g) || []).map(Number);
      if (c === 'Z') { d += 'Z'; continue; }
      if (c === 'H' || c === 'V') { for (const v of n) { if (c === 'H') x = v; else y = v; d += 'L' + put(x, y); } continue; }
      const pts = []; for (let i = 0; i + 1 < n.length; i += 2) { x = n[i]; y = n[i + 1]; pts.push(put(x, y)); }
      d += c + pts.join(' ');
    }
    at += adv;
  }
  return `<path d="${d}" fill="${fill}"${more}/>`;
}
// along a wall from z a to z b (its left end first), standing on height y, cap metres high; out = how far it stands off the wall
const wallText = (s, a, b, y, w, cap, out = 0) => { const n = widthOf(w); return (u, v) => pt(s * (HALF - out), y + v * cap, a + (b - a) * u / n); };
// facing us at distance z, its middle at x
const faceText = (x, y, z, w, cap, wide = 1) => { const n = widthOf(w) * cap * wide; return (u, v) => pt(x - n / 2 + u * cap * wide, y + v * cap, z); };
const quad = (x0, y0, x1, y1, z, fill, more = '') => poly([[x0, y0, z], [x0, y1, z], [x1, y1, z], [x1, y0, z]], fill, more);
const bulb = (x, y, r, on) => (on ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r * 3)}" fill="url(#stStar)"/>` : '') + `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${on ? '#FFF8E0' : '#C9A98C'}"/>`;
// A sign glows by being drawn a second time, soft, underneath.
const glow = (g, on) => (on ? `<g filter="url(#stB6)" opacity=".95">${g}</g>` : '');

const SIGN = {
  // Dorothy's: big rounded letters that stand off a long board on the first floor, running down the street with the wall
  dorothy([s, z0], on) {
    const a = z0 + .5, b = z0 + 7.9, y = 6.75, cap = 1.42, w = "Dorothy's", t = o => wallText(s, a, b, y, w, cap, o);
    const board = (g, o, f, more) => wall(s, a - .35 - g, b + .5 + g * 2, 5.95 - g, 8.8 + g, f, more, o);
    const face = word(w, t(.55), on ? '#FFF6DC' : '#F2CDBB', ` stroke="${on ? '#8FC1FF' : '#5B7FB8'}" stroke-width="${on ? 1.8 : 1.5}" stroke-linejoin="round" paint-order="stroke"`);
    return (on ? board(.1, .1, '#7FB6FF', ' filter="url(#stB9)" opacity=".7"') : '') + board(.1, .06, 'url(#stBrass)') + board(0, .1, on ? '#2C3F86' : '#2B2A5C') + (on ? `<g filter="url(#stB9)" opacity=".9">${word(w, t(.5), '#7FB6FF', ' stroke="#7FB6FF" stroke-width="8"')}</g>` : '') + word(w, t(.2), '#2A2148', ' stroke="#2A2148" stroke-width="2.4" stroke-linejoin="round"') + word(w, t(.38), '#40599A', ' stroke="#40599A" stroke-width="1.8" stroke-linejoin="round"') + face;
  },
  // Mauveine: a tall blade that stands out from the second floor, one letter above the other, stepped at the top like a picture palace
  mauveine([s, z0], on) {
    const z = z0 + .6, x1 = s * (HALF - .12), x0 = s * (HALF - 1.42), m = (x0 + x1) / 2, y0 = 5.75, y1 = 11.1, w = 'MAUVEINE', k = F / z;
    let g = [6.6, 10.2].map(y => quad(x1, y, s * (HALF + .3), y + .14, z, '#2A2148')).join('');
    g += poly([[x0, y0, z], [x0, y1, z], [x0, y1, z + .8], [x0, y0, z + .8]], '#2B1C46');
    const plate = (o, f, more = '') => poly([[x0 - o, y0 - o, z], [x0 - o, y1 + o, z], [x0 + .22 - o, y1 + o, z], [x0 + .22 - o, y1 + .3 + o, z], [x0 + .44 - o, y1 + .3 + o, z], [x0 + .44 - o, y1 + .62 + o, z], [x1 - .44 + o, y1 + .62 + o, z], [x1 - .44 + o, y1 + .3 + o, z], [x1 - .22 + o, y1 + .3 + o, z], [x1 - .22 + o, y1 + o, z], [x1 + o, y1 + o, z], [x1 + o, y0 - o, z], [m, y0 - .42 - o, z]], f, more);
    g += (on ? `<g filter="url(#stB14)" opacity=".95">${plate(.2, '#C79BFF')}</g>` : '') + plate(.07, 'url(#stBrass)') + plate(0, on ? '#7A3FA8' : '#4C2F70') + plate(-.12, 'none', ` stroke="${on ? '#FFE3A0' : '#B58F52'}" stroke-width="1"`);
    const step = (y1 - y0 - .1) / w.length, cap = step * .74;
    let t = ''; [...w].forEach((c, i) => { const gl = LETTERS[w][i], n = gl[0] / 100 * cap; t += one(gl, (u, v) => pt(m - n / 2 + u * cap, y1 - .02 - step * (i + 1) + .2 + v * cap, z), on ? '#FFF6DC' : '#F0D08A'); });
    g += glow(t, on) + t;
    for (let i = 0; i <= 12; i++) for (const x of [x0 + .03, x1 - .03]) { const [a, b] = pt(x, y0 + (y1 - y0) * i / 12, z); g += bulb(a, b, k * .038, on); }
    const [cx, cy] = pt(m, y1 + .34, z); return g + star(cx, cy, k * .17);
  },
  // Jacob Bell: a brass bell hung over the pavement from an iron arm, his name cast in it
  bell([s, z0], on) {
    const z = z0 + .3, k = F / z, x = 3.55 * s, [cx, ty] = pt(x, 8.6, z), [wx] = pt(s * HALF, 0, z), w = 1.42 * k, h = 2.9 * k, y = ty + .35 * k, b = y + h;
    const bell = `M${f1(cx)} ${f1(y)}C${f1(cx + w * .62)} ${f1(y)} ${f1(cx + w * .66)} ${f1(y + h * .3)} ${f1(cx + w * .72)} ${f1(y + h * .62)}Q${f1(cx + w * .78)} ${f1(y + h * .82)} ${f1(cx + w)} ${f1(y + h * .92)}Q${f1(cx)} ${f1(b + h * .08)} ${f1(cx - w)} ${f1(y + h * .92)}Q${f1(cx - w * .78)} ${f1(y + h * .82)} ${f1(cx - w * .72)} ${f1(y + h * .62)}C${f1(cx - w * .66)} ${f1(y + h * .3)} ${f1(cx - w * .62)} ${f1(y)} ${f1(cx)} ${f1(y)}Z`;
    const t = word('Jacob', faceText(x, 8.6 - .35 - 1.42, z, 'Jacob', .56, .94), '#33203F') + word('Bell', faceText(x, 8.6 - .35 - 2.2, z, 'Bell', .62, 1), '#33203F');
    return `<path d="M${f1(wx)} ${f1(ty)}H${f1(cx - 1)}M${f1(wx)} ${f1(ty + k * 1.5)}Q${f1(wx - k * .2)} ${f1(ty + 2)} ${f1(cx + w * .4)} ${f1(ty)}" stroke="#1F1A38" stroke-width="2.2" fill="none"/><path d="M${f1(cx)} ${f1(ty)}V${f1(y + 1)}" stroke="#1F1A38" stroke-width="2"/>
      ${on ? `<circle cx="${f1(cx)}" cy="${f1(y + h * .6)}" r="${f1(w * 2.3)}" fill="url(#stStar)"/><path d="${bell}" fill="#FFD98A" filter="url(#stB6)"/>` : ''}<circle cx="${f1(cx)}" cy="${f1(b + 1)}" r="${f1(k * .24)}" fill="${on ? '#FFF1C0' : '#6E4E1C'}"/><path d="${bell}" fill="url(#${on ? 'stBellOn' : 'stBell'})" stroke="#5E4316" stroke-width=".8"/><path d="M${f1(cx - w * .8)} ${f1(y + h * .83)}Q${f1(cx)} ${f1(b - h * .03)} ${f1(cx + w * .8)} ${f1(y + h * .83)}" stroke="#5E4316" stroke-width=".9" fill="none" opacity=".7"/>${t}`;
  },
  // Barber & Surgeon: a striped pole as tall as a floor on the wall, and a chalk board out on the pavement that points the way
  barber([s, z0], on) {
    const z = z0 + .4, k = F / z, [px, py] = pt(s * (HALF - .75), 10.4, z), h = 5 * k, w = .46 * k;
    const stripes = Array.from({ length: 9 }, (_, i) => { const y = h * (-.02 + i * .12); return `<path d="M${f1(-w)} ${f1(y + h * .08)}L${f1(w)} ${f1(y)}v${f1(h * .05)}L${f1(-w)} ${f1(y + h * .13)}z" fill="${i % 2 ? '#5B7FB8' : '#C8475A'}"/>`; }).join('');
    let g = `<path d="M${P(s * HALF, 9.9, z)}H${f1(px)}M${P(s * HALF, 5.9, z)}H${f1(px)}" stroke="#1F1A38" stroke-width="2"/><g transform="translate(${f1(px)} ${f1(py)})">${on ? `<rect x="${f1(-w * 2)}" y="${f1(-w)}" width="${f1(4 * w)}" height="${f1(h + 2 * w)}" rx="${f1(2 * w)}" fill="#FFD9C0" filter="url(#stB6)"/>` : ''}
      <clipPath id="stPole${+on}"><rect x="${f1(-w)}" width="${f1(2 * w)}" height="${f1(h)}"/></clipPath><rect x="${f1(-w)}" width="${f1(2 * w)}" height="${f1(h)}" fill="${on ? '#FFFDF4' : '#D9C6CC'}"/><g clip-path="url(#stPole${+on})">${stripes}</g><rect x="${f1(w * .35)}" width="${f1(w * .65)}" height="${f1(h)}" fill="#1C1740" opacity="${on ? .1 : .3}"/>
      ${[-1, 1].map(q => { const y = q < 0 ? 0 : h; return `<rect x="${f1(-w * 1.25)}" y="${f1(y - w * .35)}" width="${f1(2.5 * w)}" height="${f1(w * .7)}" rx="2" fill="url(#stBrass)"/><circle cy="${f1(y + q * w * .85)}" r="${f1(w * .72)}" fill="${on ? '#FFF6DC' : '#C9A06A'}"/>`; }).join('')}</g>`;
    // the board: two leaves, chalk on slate
    const q = (u, v, d = 0) => pt(-3.55 + 1.32 * u + d * .12, 1.62 * v, 11.3 - .5 * u + d * .75), qp = l => l.map((p, i) => (i ? 'L' : 'M') + q(...p).map(f1).join(' ')).join('') + 'Z', on_ = (y, wd, cap) => { const n = widthOf(wd) * cap; return (u, v) => q(.5 - n / 2 + u * cap, y + v * cap * .82); };
    const [gx, gy] = q(.5, 0); g += `<ellipse cx="${f1(gx)}" cy="${f1(gy)}" rx="36" ry="6" fill="#1C1740" opacity=".55"/>` + `<path d="${qp([[0, 0, 1], [.04, 1], [.96, 1], [1, 0, 1]])}" fill="#4A2F2A"/>`;
    if (on) g += `<path d="${qp([[-.08, -.05], [-.04, 1.06], [1.04, 1.06], [1.08, -.05]])}" fill="#FFD9A0" filter="url(#stB6)" opacity=".9"/>`;
    g += `<path d="${qp([[0, 0], [.04, 1], [.96, 1], [1, 0]])}" fill="${on ? '#B9814C' : '#8A5C44'}"/><path d="${qp([[.08, .13], [.1, .94], [.9, .94], [.92, .13]])}" fill="${on ? '#3B3354' : '#2C2542'}"/>`;
    const c = on ? '#FFF8E6' : '#F1DFD4', pinkish = on ? '#FFC2CC' : '#E9A9B0';
    g += word('Barber', on_(.71, 'Barber', .165), c) + word('&', on_(.53, '&', .15), pinkish) + word('Surgeon', on_(.34, 'Surgeon', .142), c);
    const [ax, ay] = q(.3, .225), [bx, by] = q(.7, .225); return g + `<path d="M${f1(ax)} ${f1(ay)}Q${f1((ax + bx) / 2)} ${f1(ay + 3)} ${f1(bx)} ${f1(by)}m-5 -3.4l5 3.4l-5 3.8" stroke="${pinkish}" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
  },
};
const sign = (shop, p, on) => `<g>${SIGN[shop.id](p, on)}</g>`;
const dusk = ([s, z0, z1]) => wall(s, z0, z1, 0, FRONT, '#1F1845', ' opacity=".36"');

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
const things = () => bus(2.05, 26) + walker(-3.6, 40, '#5B4C86', '#E9A98C') + walker(-3.2, 33, '#8E5468') + walker(3.7, 36, '#4D5C8C') + walker(3.4, 27, '#7A4F78', '#F0D08A') + walker(-4.1, 27, '#3F5C6E', '#F2A2B4') + lamp(-1, 23.5) + lamp(1, 23.5);
// shops: the four, in the order of PLACES. cols(shop): colours of its pieces.
export function streetArt(shops, cols) {
  const far = Array.from({ length: 9 }, (_, i) => `<rect x="${165 + i * 8}" y="${412 + (i * 53) % 17}" width="9" height="60" fill="${i % 2 ? '#A9718F' : '#8F6188'}"/>`).join('');
  const stars = Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 97) % 400}" cy="${(i * 61) % 300}" r="${i % 5 ? .8 : 1.4}" fill="#FFF1D2" opacity="${.35 + (i % 4) * .15}"/>`).join('');
  const road = [[-.12, .12]].map(([a, b]) => Array.from({ length: 9 }, (_, i) => { const z = 9 + i * i * 1.3 + i * 4; return poly([[a, 0, z], [b, 0, z], [b, 0, z + 2.2], [a, 0, z + 2.2]], '#FFE2C4', ' opacity=".5"'); }).join('')).join('');
  // the zebra she stands on, and the lights that lie on the wet road
  const zebra = Array.from({ length: 9 }, (_, i) => { const x = -4.4 + i * 1.04; return poly([[x, 0, 2.15], [x + .52, 0, 2.15], [x + .52, 0, 3.7], [x, 0, 3.7]], '#FFEEDC', ' opacity=".34"'); }).join('');
  const kerb = s => poly([[s * HALF, 0, 2], [s * HALF, 0, 160], [s * (HALF - 2.3), 0, 160], [s * (HALF - 2.3), 0, 2]], '#9C7C92', ' opacity=".75"') + poly([[s * (HALF - 2.3), 0, 2], [s * (HALF - 2.3), 0, 160], [s * (HALF - 2.45), 0, 160], [s * (HALF - 2.45), 0, 2]], '#FFE2C4', ' opacity=".55"');
  const row = s => EMPTY.filter(p => p[0] === s).map(p => floors(s, p[1], p[2], 4, 77 + s, 17) + empty(p)).join('')
    + PLACES.map((p, i) => [p, i]).filter(([p]) => p[0] === s).reverse().map(([p, i]) => floors(s, p[1], p[2], i % 2 ? 5 : 3, 11 + i * 7, i % 2 ? 18 : 20) + `${front(shops[i], p, cols(shops[i]))}${dusk(p)}`).join('')
    + NEAR.filter(p => p[0] === s).map(p => floors(s, p[1], p[2], 2, 41 + s, 21) + soon(p)).join('');
  return `<svg viewBox="${WIDE.x} 0 ${WIDE.w} ${WIDE.h}" aria-hidden="true">${defs(shops)}
  <rect x="-180" width="760" height="480" fill="url(#stSky)"/>${stars}<circle cx="248" cy="196" r="70" fill="url(#stStar)" opacity=".5"/><circle cx="248" cy="196" r="17" fill="#FFF1D2"/><circle cx="242" cy="192" r="15" fill="#5A4286" opacity=".32"/>
  <ellipse cx="200" cy="452" rx="120" ry="60" fill="url(#stGlow)"/>${far}
  <rect x="-180" y="466" width="760" height="394" fill="url(#stRoad)"/><ellipse cx="200" cy="482" rx="90" ry="24" fill="url(#stGlow)" opacity=".8"/>
  ${kerb(-1)}${kerb(1)}${row(-1)}${row(1)}
  <g opacity=".55">${PLACES.map((p, i) => spill(shops[i], p)).join('')}</g>${road}${zebra}
  ${lights(64, 11.5, 2, 5)}${lights(40, 11.8, 2, 9)}${lamp(-1, 60)}${lamp(1, 60)}
  ${things()}${lights(23.4, 11.4, 2.2, 3)}${lights(12.4, 10.6, 1.1, 8)}
  ${[3, 1, 2, 0].map(i => sign(shops[i], PLACES[i], false)).join('')}
  ${[[60, 640, '#F6A96E'], [342, 652, '#F2A2B4'], [150, 600, '#FFD9A0'], [262, 604, '#F6A96E'], [110, 760, '#B79AE0'], [306, 772, '#F6A96E']].map(([x, y, c]) => `<ellipse cx="${x}" cy="${y}" rx="13" ry="58" fill="${c}" opacity=".2" filter="url(#stB14)"/>`).join('')}
  </svg>`;
}
// One shop with everything on, laid over the same place when it is tapped.
export function litArt(shops, i, cols) {
  const p = PLACES[i], [s, z0, z1] = p, shop = shops[i], [mx, my] = pt(s * HALF, 2.4, z0 * 1.25);
  return `<svg viewBox="${WIDE.x} 0 ${WIDE.w} ${WIDE.h}" aria-hidden="true">${spill(shop, p)}${front(shop, p, cols(shop))}
    ${wall(s, z0, z1, .55, 3.55, '#FFF3D0', ' opacity=".14"')}${poly([[s * HALF, 0, z0], [s * HALF, 0, z1], [s * (HALF - 2.2), 0, z1 * .94], [s * (HALF - 2.9), 0, z0 * .8]], '#FFE2A8', ' opacity=".5" filter="url(#stB6)"')}
    <circle cx="${f1(mx)}" cy="${f1(my)}" r="${f1(F * 4.6 / z0)}" fill="url(#stGlow)" opacity=".42"/>${things()}${i ? '' : sign(shops[1], PLACES[1], false)}${sign(shop, p, true)}</svg>`;
}
// where a shop is tapped: boxes in percent of the picture, its front and, where that stands apart, its sign
const box = (x0, y0, x1, y1) => `left:${f1((Math.min(x0, x1) - WIDE.x) / WIDE.w * 100)}%;top:${f1(y0 / WIDE.h * 100)}%;width:${f1(Math.abs(x1 - x0) / WIDE.w * 100)}%;height:${f1((y1 - y0) / WIDE.h * 100)}%`;
const span = ([s, z0, z1], top) => box(pt(s * HALF, 0, Math.max(z0, 7))[0], pt(0, top, z0)[1], pt(s * HALF, 0, z1)[0], pt(0, 0, z0)[1]);
export const doorBox = i => span(PLACES[i], i % 2 ? 9.4 : 10.6);
export const signBox = i => (i === 1 ? box(...pt(-3.65, 1.65, 11), ...pt(-2.1, 0, 11)) : i === 2 ? box(...pt(3.4, 11.6, 13.2), ...pt(5.1, 5.6, 13.2)) : i === 3 ? box(...pt(2, 9, 24), ...pt(5.1, 4.6, 24)) : '');
export const nearBox = k => span(NEAR[k], 8);
export const doorAt = i => { const [s, z0, z1] = PLACES[i], [x, y] = pt(s * HALF, 1.6, 2 / (1 / z0 + 1 / z1)); return `${f1((x - WIDE.x) / WIDE.w * 100)}% ${f1(y / WIDE.h * 100)}%`; };
