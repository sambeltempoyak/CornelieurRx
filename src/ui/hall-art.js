// The Christmas market hall behind the counter, drawn in one-point
// perspective after a photograph of a glass-vaulted arcade by the Thames.
// Units are metres; P() turns a point in the hall into a point on the screen,
// so bays, ribs and columns line up by themselves. Returns one SVG string.
// The counter covers the right and the lower half, so the tree stands forward
// on the left, in the column the counter leaves open.
import { flower, butterfly, bow, asUrl } from './sugar.js';

const W = 390, H = 844, VX = 195, VY = 236, F = 152, EYE = 2.6;
const P = (x, y, z) => [VX + F * x / z, VY - F * (y - EYE) / z];
const n1 = v => Math.round(v * 10) / 10;
const path = (pts, close = true) => 'M' + pts.map(p => n1(p[0]) + ' ' + n1(p[1])).join('L') + (close ? 'z' : '');

const PAL = {
  day: {
    sky: ['#BBD5EA', '#DCEAF3', '#FFF3EA'], pane: '#FFFFFF', paneO: .5, rib: '#8FAFCB', ribHi: '#D9E8F3', bar: '#A9C3DA',
    wall: ['#F2C6BF', '#FBE6D8'], trim: '#FFF7EE', trimSh: '#DDAFA9', glass: '#B9D0E4', glassLit: '#FFE9C2', arch: '#E9B4AF', shop: '#FFE7C4',
    col: ['#8DA9C6', '#C9DBEA', '#7F9BBA'], floor: ['#FBE3DA', '#F3CFD0'], line: '#E0AFB4', end: '#F4F8FB', haze: '#FFF4EA', glow: .55, stars: 0,
    tree: ['#8DB28A', '#A9C99A', '#C6DDB0'],
  },
  night: {
    sky: ['#4C5C8C', '#7C7FB0', '#D9A9BE'], pane: '#C9D2F0', paneO: .16, rib: '#3F4F7C', ribHi: '#8D9ACB', bar: '#6474A6',
    wall: ['#A98AAE', '#DDB0B4'], trim: '#F6D9CB', trimSh: '#83698F', glass: '#5B6A9A', glassLit: '#FFDDA0', arch: '#8A6A92', shop: '#FFD796',
    col: ['#445583', '#8693C2', '#3A4874'], floor: ['#C79FB4', '#7F78A6'], line: '#77659A', end: '#8E93C4', haze: '#F3BFB8', glow: 1, stars: 40,
    tree: ['#5E8A7C', '#7BA68C', '#A3C49C'],
  },
};
// A repeatable "random", so the hall looks the same every time.
function seeded(s) { return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646; }

export function hallSvg(mode = 'day') {
  const c = PAL[mode], rnd = seeded(77), night = mode === 'night';
  const SPR = 9, RISE = 4.7, HALF = 4.7, NEAR = 1.6, FAR = 46;
  const vault = (z, k = 1) => Array.from({ length: 25 }, (_, i) => { const a = Math.PI * i / 24; return P(-Math.cos(a) * HALF * k, SPR + Math.sin(a) * RISE * k, z); });
  let o = '';

  /* sky seen through the glass, then panes, bars and ribs */
  o += `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
  for (let i = 0; i < c.stars; i++) o += `<circle cx="${n1(rnd() * W)}" cy="${n1(rnd() * 210)}" r="${n1(.5 + rnd())}" fill="#fff" opacity="${n1(.4 + rnd() * .6)}"/>`;
  const zs = []; for (let z = NEAR; z < FAR; z += z < 14 ? 1.5 : 4) zs.push(z);
  let panes = '', bars = '';
  for (let j = 0; j < zs.length - 1; j++) {
    const a = vault(zs[j]), b = vault(zs[j + 1]);
    for (let i = 0; i < 24; i += 2) if ((i / 2 + j) % 3) panes += path([a[i], a[i + 2], b[i + 2], b[i]]);
    if (zs[j] < 14) for (const f of [.33, .66]) bars += path(vault(zs[j] + 1.5 * f), false);
  }
  o += `<path d="${panes}" fill="${c.pane}" opacity="${c.paneO * .55}"/><path d="${bars}" stroke="${c.pane}" stroke-width=".8" fill="none" opacity="${c.paneO + .1}"/>`;
  for (let i = 0; i <= 24; i += 2) { const a = Math.PI * i / 24, x = -Math.cos(a) * HALF, y = SPR + Math.sin(a) * RISE; o += `<path d="${path([P(x, y, NEAR), P(x, y, FAR)], false)}" stroke="${c.bar}" stroke-width="1.200"/>`; }
  for (const z of zs.slice().reverse()) {
    const w = Math.max(.7, 34 / z / 1.5);
    const d = path(vault(z), false);
    o += `<path d="${d}" stroke="${c.rib}" stroke-width="${n1(w)}" fill="none"/><path d="${d}" stroke="${c.ribHi}" stroke-width="${n1(w * .28)}" fill="none" transform="translate(0 ${n1(w * .22)})"/>`;
    if (z < 12) o += `<path d="${d}" stroke="#fff" stroke-width="${n1(w * .32)}" fill="none" stroke-dasharray=".1 ${n1(w * 1.5)}" stroke-linecap="round" opacity=".75"/>`;
  }
  /* side aisles: struts from the brick fronts to the beams that carry the vault */
  for (const s of [-1, 1]) {
    o += `<path d="${path([P(s * HALF, SPR, NEAR), P(s * 6.1, SPR + .4, NEAR), P(s * 6.1, SPR + .4, FAR), P(s * HALF, SPR, FAR)])}" fill="${c.pane}" opacity="${c.paneO}"/>`;
    for (const z of zs) o += `<path d="${path([P(s * HALF, SPR, z), P(s * 6.1, SPR + .4, z)], false)}" stroke="${c.rib}" stroke-width="${n1(Math.max(.6, 14 / z))}"/>`;
    o += `<path d="${path([P(s * HALF, SPR - .28, NEAR), P(s * HALF, SPR + .2, NEAR), P(s * HALF, SPR + .2, FAR), P(s * HALF, SPR - .28, FAR)])}" fill="${c.rib}"/><path d="${path([P(s * HALF, SPR - .05, NEAR), P(s * HALF, SPR + .08, NEAR), P(s * HALF, SPR + .08, FAR), P(s * HALF, SPR - .05, FAR)])}" fill="${c.ribHi}"/>`;
  }
  /* the open far end */
  { const v = vault(FAR); o += `<path d="${path([...v, P(HALF, 0, FAR), P(-HALF, 0, FAR)])}" fill="${c.end}"/>`; }

  /* floor */
  o += `<path d="${path([P(-60, 0, FAR), P(60, 0, FAR), [900, H], [-500, H]])}" fill="url(#floor)"/>`;
  let fl = '';
  for (let x = -14; x <= 14; x += 1.1) fl += path([P(x, 0, FAR), P(x, 0, .6)], false);
  for (let z = .7; z < 24; z *= 1.17) fl += path([[0, P(0, 0, z)[1]], [W, P(0, 0, z)[1]]], false);
  o += `<path d="${fl}" stroke="${c.line}" stroke-width=".9" opacity=".42" fill="none"/>`;
  o += `<ellipse cx="195" cy="470" rx="130" ry="210" fill="url(#pool)" opacity="${night ? .5 : 1}"/>`;

  /* the two brick fronts */
  const BAY = 3.4, X = 6.1;
  const side = s => {
    let g = '', lit = '';
    g += `<path d="${path([P(s * X, 0, NEAR), P(s * X, SPR + .4, NEAR), P(s * X, SPR + .4, FAR), P(s * X, 0, FAR)])}" fill="url(#wall${s < 0 ? 'L' : 'R'})"/>`;
    const Q = (z, y, d = 0) => P(s * (X - d), y, z);
    const arch = (z0, z1, y0, y1) => { // straight sides, round head
      const r = (z1 - z0) / 2, m = (z0 + z1) / 2, pts = [Q(z0, y0)];
      for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; pts.push(Q(m - Math.cos(a) * r, y1 - r * .8 + Math.sin(a) * r * .8)); }
      return [...pts, Q(z1, y0)];
    };
    const box = (z0, z1, y0, y1) => [Q(z0, y0), Q(z0, y1), Q(z1, y1), Q(z1, y0)];
    for (let b = 9; b >= 0; b--) {
      const z = NEAR + b * BAY, sw = n1(Math.max(.5, 7 / (z + 1.7)));
      // shop arch, with a warm window
      g += `<path d="${path(arch(z + .45, z + 2.95, 0, 3.1))}" fill="${c.arch}" stroke="${c.trim}" stroke-width="${sw}"/>`;
      g += `<path d="${path(arch(z + .75, z + 2.65, .55, 2.8))}" fill="${c.shop}"/>`;
      g += `<path d="${path([Q(z + 1.7, .55), Q(z + 1.7, 2.8)], false)}${path([Q(z + .75, 1.75), Q(z + 2.65, 1.75)], false)}" stroke="${c.arch}" stroke-width="${n1(sw * .7)}" fill="none"/>`;
      // tall round-headed recess holding three rows of windows
      g += `<path d="${path(arch(z + .35, z + 3.05, 3.9, 8.5))}" fill="${b % 2 ? c.trimSh : c.wall[1]}" fill-opacity="${b % 2 ? .28 : .6}" stroke="${c.trim}" stroke-width="${n1(sw * 1.3)}"/>`;
      const win = (z0, z1, y0, y1, head) => {
        const on = rnd() < (night ? .62 : .3), pts = head ? arch(z0, z1, y0, y1) : box(z0, z1, y0, y1), m = (z0 + z1) / 2, k = (y0 + y1) / 2;
        g += `<path d="${path(pts)}" fill="${on ? c.glassLit : c.glass}" stroke="${c.trim}" stroke-width="${n1(sw * .75)}"/><path d="${path([Q(m, y0), Q(m, y1)], false)}${path([Q(z0, k), Q(z1, k)], false)}" stroke="${c.trim}" stroke-width="${n1(sw * .45)}" fill="none"/>`;
        if (y0 > 4) { const p = Q(z0, y0 - .05), q = Q(z1, y0 - .05); g += `<path d="${path([p, q], false)}" stroke="${c.trim}" stroke-width="${n1(sw * 1.3)}" stroke-linecap="round"/>`; }
      };
      if (b % 2) { win(z + .75, z + 2.65, 4.2, 5.5); win(z + .75, z + 2.65, 5.8, 6.9); win(z + .75, z + 2.65, 7.1, 8.2, 1); }
      else for (const u of [.65, 1.85]) { win(z + u, z + u + .9, 4.2, 5.4); win(z + u, z + u + .9, 5.9, 6.9); win(z + u, z + u + .9, 7.15, 7.9, 1); }
      // globe lamp and a hanging basket on the pier
      const L = P(s * (X - .55), 3.15, z + .05), r = 26 / (z + .05) / 1.6;
      if (z > 2) {
        lit += `<circle cx="${n1(L[0])}" cy="${n1(L[1])}" r="${n1(r * 3.4)}" fill="url(#lamp)" opacity="${c.glow}"/><circle cx="${n1(L[0])}" cy="${n1(L[1])}" r="${n1(r)}" fill="#FFFDF4" stroke="${c.glassLit}" stroke-width=".6"/>`;
        const B = P(s * (X - .6), 2.1, z + .05), q = r * 1.25;
        lit += `<path d="M${n1(B[0] - q)} ${n1(B[1])}a${n1(q)} ${n1(q * .9)} 0 0 0 ${n1(2 * q)} 0z" fill="${c.trimSh}"/>` + [[-.7, 0, '#F6A9B4'], [.65, 0, '#FBD59A'], [0, -.45, '#FFF1F1'], [-.25, .1, '#C9B2E6']].map(f => flower(n1(B[0] + f[0] * q), n1(B[1] + f[1] * q - q * .2), n1(q * .75), f[2])).join('');
      }
    }
    // string courses
    for (const [y, h] of [[3.55, .3], [8.75, .45]]) g += `<path d="${path([Q(NEAR, y), Q(NEAR, y + h), Q(FAR, y + h), Q(FAR, y)])}" fill="${c.trim}"/><path d="${path([Q(NEAR, y), Q(FAR, y)], false)}" stroke="${c.trimSh}" stroke-width="1" opacity=".7"/>`;
    return g + lit;
  };
  o += side(-1) + side(1);

  /* iron columns, wound with lights */
  for (let k = 7; k >= 0; k--) {
    const z = 3.1 + k * 3.4;
    for (const s of [-1, 1]) {
      const r = .2, a = P(s * 4.7 - r, 0, z), b = P(s * 4.7 + r, SPR, z), w = b[0] - a[0];
      o += `<rect x="${n1(a[0])}" y="${n1(b[1])}" width="${n1(w)}" height="${n1(a[1] - b[1])}" fill="url(#col)"/>`;
      o += `<rect x="${n1(a[0] - w * .3)}" y="${n1(b[1])}" width="${n1(w * 1.6)}" height="${n1(w * .7)}" rx="${n1(w * .2)}" fill="${c.ribHi}"/><rect x="${n1(a[0] - w * .35)}" y="${n1(a[1] - w)}" width="${n1(w * 1.7)}" height="${n1(w)}" rx="${n1(w * .2)}" fill="${c.col[2]}"/>`;
      if (k < 4) { // a ribbon of lights spiralling down
        let d = ''; const nT = 9;
        for (let i = 0; i <= nT * 8; i++) { const t = i / (nT * 8); d += (i ? 'L' : 'M') + n1(a[0] + w / 2 + Math.sin(t * nT * Math.PI * 2) * w * .62) + ' ' + n1(b[1] + w + (a[1] - b[1] - 2 * w) * t); }
        o += `<path d="${d}" stroke="#FFF3CF" stroke-width="${n1(Math.max(1, w * .17))}" stroke-dasharray=".1 ${n1(w * .42)}" stroke-linecap="round" fill="none"/>`;
      }
    }
  }
  /* sugar-flower garlands slung between the columns */
  const tones = ['#F7B4BE', '#FFF4EC', '#FBD79B', '#C7B4E8', '#A9CBE8'];
  for (const z of [9.9, 6.5]) {
    const a = P(-4.7, 8.7, z), b = P(4.7, 8.7, z), sag = 150 / z, N = 15, at = t => [a[0] + (b[0] - a[0]) * t, a[1] + 4 * sag * t * (1 - t)];
    o += `<path d="${path(Array.from({ length: 21 }, (_, i) => at(i / 20)), false)}" stroke="#A5C294" stroke-width="${n1(18 / z)}" fill="none" stroke-linecap="round"/>`;
    for (let i = 0; i <= N; i++) { const p = at(i / N); o += flower(n1(p[0]), n1(p[1]), n1((i % 2 ? 30 : 42) / z), tones[i % 5]); }
  }

  /* market stalls: macaron boxes with striped awnings */
  const stall = (x, z, col) => {
    const [l, t] = P(x - 1, 2.6, z), [r, bt] = P(x + 1, 0, z), w = r - l, h = bt - t;
    let g = `<rect x="${n1(l)}" y="${n1(t)}" width="${n1(w)}" height="${n1(h)}" rx="2" fill="#FFF6EC"/><rect x="${n1(l + w * .1)}" y="${n1(t + h * .3)}" width="${n1(w * .8)}" height="${n1(h * .3)}" fill="${c.shop}"/><rect x="${n1(l)}" y="${n1(t + h * .62)}" width="${n1(w)}" height="${n1(h * .38)}" fill="${col}"/><path d="M${n1(l)} ${n1(t + h * .7)}h${n1(w)}" stroke="#E2BC72" stroke-width=".8"/>`;
    ['#F7B4BE', '#A9CB8E', '#C7B4E8', '#F8DC7C'].forEach((m, i) => { g += `<rect x="${n1(l + w * (.14 + i * .19))}" y="${n1(t + h * .5)}" width="${n1(w * .15)}" height="${n1(h * .1)}" rx="1.500" fill="${m}"/>`; });
    for (let i = 0; i < 6; i++) { const u = w * 1.16 / 6, q = l - w * .08 + i * u; g += `<path d="M${n1(q + u * .1)} ${n1(t - h * .1)}h${n1(u)}l${n1(-u * .1)} ${n1(h * .34)}a${n1(u / 2)} ${n1(u / 2)} 0 0 1 ${n1(-u)} 0z" fill="${i % 2 ? '#FFFDF8' : col}"/>`; }
    return g;
  };
  o += stall(-2.9, 11, '#A9C9E6') + stall(2.9, 11, '#F5B5B8') + stall(-3, 7.2, '#F5B5B8') + stall(3, 7.2, '#B7D3A2');

  /* the tree, hung with macarons, standing in a ribboned box */
  const TX = 195, TY = 408, TT = 206;
  o += '<g transform="translate(-187 -214) scale(1.25)">';
  o += `<ellipse cx="${TX}" cy="${TY - 85}" rx="105" ry="140" fill="url(#lamp)" opacity="${.5 * c.glow + .2}"/>`;
  const tiers = 6;
  for (let i = tiers - 1; i >= 0; i--) {
    const y0 = TT + 6 + i * 29, hw = 15 + i * 9.4, y1 = y0 + 46, n = 4 + i, st = 2 * hw / n;
    let d = `M${TX} ${y0}L${n1(TX + hw)} ${y1}`;
    for (let k = 0; k < n; k++) d += `q${n1(-st / 2)} ${n1(9)} ${n1(-st)} 0`;
    o += `<path d="${d}z" fill="${c.tree[0]}" transform="translate(0 3)" opacity=".7"/><path d="${d}z" fill="url(#tree)"/>`;
  }
  const baubles = ['#F4A7B0', '#A9C9EC', '#FFF0DE', '#C9B2E8', '#F9D98A'];
  for (let i = 0; i < 6; i++) {
    const y = TT + 38 + i * 28, hw = 9 + i * 9.6, n = 2 + i;
    for (let k = 0; k < n; k++) {
      const x = TX - hw + (n > 1 ? 2 * hw * k / (n - 1) : hw), q = 3.4 + i * .38, m = baubles[(k * 2 + i) % 5];
      o += `<g transform="translate(${n1(x)} ${n1(y + (k % 2) * 5)})"><rect x="${n1(-q)}" y="${n1(-q * .1)}" width="${n1(2 * q)}" height="${n1(q)}" rx="${n1(q * .5)}" fill="${m}"/><rect x="${n1(-q * .9)}" y="${n1(-q * .25)}" width="${n1(1.8 * q)}" height="${n1(q * .5)}" fill="#FFFBF2"/><path d="M${n1(-q)} ${n1(-q * .1)}a${n1(q)} ${n1(q * .85)} 0 0 1 ${n1(2 * q)} 0z" fill="${m}"/><path d="M${n1(-q * .5)} ${n1(-q * .55)}q${n1(q * .3)} ${n1(-q * .3)} ${n1(q * .7)} ${n1(-q * .2)}" stroke="#fff" stroke-width=".8" fill="none" opacity=".8" stroke-linecap="round"/></g>`;
    }
  }
  for (let i = 0; i < 70; i++) { const t = Math.sqrt(rnd()), x = TX + (rnd() * 2 - 1) * (6 + t * 55), y = TT + 16 + t * 176; o += `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(.7 + rnd() * .9)}" fill="#FFF7D6"/>`; }
  const star = (x, y, r) => { let d = ''; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, q = i % 2 ? r * .34 : i % 4 ? r * .66 : r; d += (i ? 'L' : 'M') + n1(x + Math.sin(a) * q) + ' ' + n1(y - Math.cos(a) * q); } return `<circle cx="${x}" cy="${y}" r="${r * 2.6}" fill="url(#lamp)"/><path d="${d}z" fill="#FFFBEA" stroke="#EBC67B" stroke-width=".8"/>`; };
  o += star(TX, TT, 15) + bow(TX, TY - 40, .5, '#F4B3B6');
  const gift = (x, y, w, h, col, rib) => `<ellipse cx="${x}" cy="${y}" rx="${w * .6}" ry="${h * .12}" fill="#7a5563" opacity=".2"/><rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" rx="3" fill="${col}"/><rect x="${x - w / 2 - 2}" y="${y - h - 2}" width="${w + 4}" height="${h * .28}" rx="3" fill="${col}"/><rect x="${x - w / 2 - 2}" y="${y - h - 2}" width="${w + 4}" height="${h * .28}" rx="3" fill="#fff" opacity=".35"/><rect x="${x - w * .07}" y="${y - h - 2}" width="${w * .14}" height="${h + 2}" fill="${rib}"/>${bow(x, y - h - 3, w / 74, rib)}`;
  o += gift(TX, TY + 30, 62, 36, '#B5CBE6', '#F6C3C2') + gift(TX - 46, TY + 36, 34, 24, '#F9C7C6', '#FFF4E4') + gift(TX + 47, TY + 37, 36, 22, '#CFE0BE', '#F4AEB4') + gift(TX + 24, TY + 46, 26, 16, '#FBE7CF', '#C3AEE4') + gift(TX - 20, TY + 47, 24, 18, '#D9CBEF', '#FFF4E4');
  o += '</g>';

  /* petals on the floor, butterflies in the air */
  for (let i = 0; i < 26; i++) { const y = 380 + rnd() * 450, k = (y - 320) / 70; o += flower(n1(rnd() * W), n1(y), n1(1.6 + k * .9), tones[i % 5]); }
  o += butterfly(122, 96, .5, -18) + butterfly(322, 262, .5, 20, '#C9B6EE', '#FBD3B0') + butterfly(258, 176, .42, 30, '#A9CBEE', '#F9C9D0') + butterfly(20, 60, .45, -30, '#FBD79B', '#F9C9D0');
  o += `<rect width="${W}" height="${H}" fill="url(#haze)"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMin slice"><defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${c.sky[0]}"/><stop offset=".25" stop-color="${c.sky[1]}"/><stop offset=".45" stop-color="${c.sky[2]}"/></linearGradient>
    <linearGradient id="wallL"><stop stop-color="${c.wall[0]}"/><stop offset=".5" stop-color="${c.wall[1]}"/></linearGradient><linearGradient id="wallR" x1="1" x2="0"><stop stop-color="${c.wall[0]}"/><stop offset=".5" stop-color="${c.wall[1]}"/></linearGradient>
    <linearGradient id="floor" x2="0" y2="1"><stop stop-color="${c.floor[0]}"/><stop offset="1" stop-color="${c.floor[1]}"/></linearGradient>
    <linearGradient id="col"><stop stop-color="${c.col[0]}"/><stop offset=".38" stop-color="${c.col[1]}"/><stop offset="1" stop-color="${c.col[2]}"/></linearGradient>
    <linearGradient id="tree" x2="0" y2="1"><stop stop-color="${c.tree[2]}"/><stop offset="1" stop-color="${c.tree[1]}"/></linearGradient>
    <radialGradient id="lamp"><stop stop-color="#FFF1C9" stop-opacity=".95"/><stop offset=".4" stop-color="#FFE7B4" stop-opacity=".4"/><stop offset="1" stop-color="#FFE7B4" stop-opacity="0"/></radialGradient>
    <radialGradient id="pool"><stop stop-color="#FFF6DD" stop-opacity=".85"/><stop offset="1" stop-color="#FFF6DD" stop-opacity="0"/></radialGradient>
    <radialGradient id="haze" gradientUnits="userSpaceOnUse" cx="195" cy="330" r="230"><stop stop-color="${c.haze}" stop-opacity=".22"/><stop offset="1" stop-color="${c.haze}" stop-opacity="0"/></radialGradient></defs>${o}</svg>`;
}
export const hallUrl = mode => asUrl(hallSvg(mode));
