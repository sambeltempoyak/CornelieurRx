// The window behind her window seat, drawn in code: London at blue hour, plum curtains, a lamp out of sight on the right. room.cjs photographs it for the game.
// 1200 x 900, the seat's back edge along the bottom; a phone sees the middle 480 or so, a wide screen the walls as well.
// `all`: a string of small lights hangs over the window. It is there once she has every toy, and nothing says why.
const dice = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const L = 372, R = 828, SILL = 800, TOP = 250;   // the opening: an arch from L to R
const arch = (d = 0) => `M${L - d} ${SILL + d}V${TOP}A${(R - L) / 2 + d} ${(R - L) / 2 - 20 + d} 0 0 1 ${R + d} ${TOP}V${SILL + d}Z`;

function town() {
  const r = dice(77); let far = '', mid = '', lit = '';
  for (let x = L - 10; x < R; ) { const w = 14 + r() * 24, h = 40 + r() * 62; far += `M${x} 760V${640 - h}h${w + .5}V760Z`; x += w; }
  // near roofs, brick and slate, chimney pots
  for (let x = L - 14; x < R; ) { const w = 48 + r() * 34, h = 62 + r() * 46, y = 800 - h - 34, g = r() < .5;
    mid += g ? `M${x} 800V${y + 16}l${w / 2 + 1} -24l${w / 2 + 1} 24V800Z` : `M${x} 800V${y + 4}h${w + 2}V800Z`; const c = x + w * (.14 + r() * .6); mid += `M${c} ${y + 12}v-28h15v28Z`; for (const k of [1, 6, 11]) mid += `M${c + k} ${y - 14}v-8h3.200v8Z`;
    for (let j = 0; j < 3; j++) for (let i = 0; i < Math.floor(w / 15); i++) if (r() < .5) { const wx = x + 6 + i * 15, wy = y + 30 + j * 25; lit += `<rect x="${wx.toFixed(1)}" y="${wy.toFixed(1)}" width="7.500" height="11.500" rx=".8" fill="${r() < .3 ? '#FFE9B8' : r() < .5 ? '#FFC27A' : '#F2A25C'}" opacity="${(.62 + r() * .38).toFixed(2)}"${r() < .16 ? ' class="wk"' : ''}/>`; } x += w; }
  const dome = `M470 640v-44h10v-26h8v-8h8c0-34 14-52 32-55v-9h-4v-6h4v-8h-3v-3h3v-6h3v6h3v3h-3v8h4v6h-4v9c18 3 32 21 32 55h8v8h8v26h10v164H470Z`, ben = `M690 760V506h-3v-8h3v-26l11 -34l11 34v26h3v8h-3v254Z`, shard = `M772 760V640L793 418l3 -10l2 9L818 640V760Z`, gher = `M618 760v-120c-6 -44 -4 -92 17 -116c21 24 23 72 17 116v120Z`;
  let wd = ''; for (let i = 0; i < 46; i++) { const k = r(), y = 450 + k * 180, h = (y - 418) / 222 * 20; wd += `<rect x="${(794 - h + r() * 2 * h).toFixed(1)}" y="${y.toFixed(1)}" width="2.200" height="1.600" fill="#FFD9A0" opacity=".75"/>`; }
  return `<path d="${far}" fill="#8C6E9E" opacity=".75"/><g fill="url(#prFar)"><path d="${dome}"/><path d="${ben}"/><path d="${shard}"/><path d="${gher}"/></g><circle cx="701" cy="485" r="7.500" fill="#FFE8B4"/><circle cx="701" cy="485" r="15" fill="#FFD58A" opacity=".25"/><path d="M701 485v-5M701 485l3.500 2" stroke="#6A4A6E" stroke-width="1.200"/><g fill="#FFD9A0" opacity=".8">${[...Array(7)].map((_, i) => `<rect x="${496 + i * 9.500}" y="600" width="2.500" height="8"/>`).join('')}</g>${wd}
    <rect x="${L}" y="560" width="${R - L}" height="200" fill="url(#prMist)"/><path d="${mid}" fill="url(#prNear)"/>${lit}`;
}
// a curtain gathered to one side; s: -1 left, 1 right
function curtain(s) {
  const X = x => 600 + s * x; let g = ''; const n = 9;
  for (let i = 0; i < n; i++) { const a = 196 + i * 22, b = a + 22, k = 214 + i * 12.500, m = k + 12.500; g += `<path d="M${X(a)} 20C${X(a + 2)} 300 ${X(k + 26)} 430 ${X(k + 6)} 560C${X(k + 10)} 680 ${X(a + 18)} 780 ${X(a + 14)} 905L${X(b + 14)} 905C${X(b + 18)} 780 ${X(m + 10)} 680 ${X(m + 6)} 560C${X(m + 26)} 430 ${X(b + 2)} 300 ${X(b)} 20Z" fill="url(#prCl${i % 3})"/>`; }
  return `<g>${g}<path d="M${X(204)} 548q${s * 62} 34 ${s * 134} 4l${s * 1} 17q${s * -72} 30 ${s * -136} -4Z" fill="url(#prBrass)"/><path d="M${X(272)} 580l${s * 5} 50" stroke="#D9A85C" stroke-width="3"/><path d="M${X(270)} 628h${s * 14}l${s * 4} 40h${s * -22}Z" fill="url(#prBrass)"/></g>`;
}
function lights() {
  let p = '', b = ''; const N = 15, rx = (R - L) / 2 - 4, ry = rx - 20, cx = 600; const at = i => { const a = Math.PI * (1 - i / (N - 1)); return [cx + Math.cos(a) * rx * 1.02, TOP + 22 - Math.sin(a) * ry * .98]; };
  for (let i = 0; i < N; i++) { const [x, y] = at(i); if (i) { const [u, v] = at(i - 1); p += `M${u.toFixed(1)} ${v.toFixed(1)}Q${((x + u) / 2).toFixed(1)} ${((y + v) / 2 + 20).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`; } b += `<g class="fl" style="animation-delay:${(i * .37 % 2.6).toFixed(2)}s"><circle cx="${x.toFixed(1)}" cy="${(y + 8).toFixed(1)}" r="21" fill="url(#prBulb)"/><circle cx="${x.toFixed(1)}" cy="${(y + 7).toFixed(1)}" r="5" fill="#FFF3CF"/></g>`; }
  return `<path d="${p}" fill="none" stroke="#5A3D4E" stroke-width="1.800"/>${b}`;
}
export function plushRoom(all) {
  const r = dice(5); let stars = ''; for (let i = 0; i < 34; i++) stars += `<circle cx="${(L + r() * (R - L)).toFixed(1)}" cy="${(40 + r() * 330).toFixed(1)}" r="${(.8 + r() * 1.3).toFixed(1)}" fill="#FFF4E4" opacity="${(.35 + r() * .6).toFixed(2)}"${i % 5 ? '' : ' class="wk"'}/>`;
  const fold = (i, a, b, c) => `<linearGradient id="prCl${i}"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
  return `<svg class="prroom" viewBox="0 0 1200 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs>
    <linearGradient id="prSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3C3F78"/><stop offset=".34" stop-color="#7467A8"/><stop offset=".58" stop-color="#C98AAE"/><stop offset=".74" stop-color="#F6B193"/><stop offset="1" stop-color="#FFD9A6"/></linearGradient>
    <linearGradient id="prFar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6C5590"/><stop offset="1" stop-color="#9A7098"/></linearGradient><linearGradient id="prNear" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5A3F6C"/><stop offset="1" stop-color="#3B2A4E"/></linearGradient>
    <linearGradient id="prMist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6B193" stop-opacity="0"/><stop offset="1" stop-color="#E9A3A0" stop-opacity=".6"/></linearGradient>
    <linearGradient id="prWall" x1="0" x2="1"><stop offset="0" stop-color="#4A2F52"/><stop offset=".6" stop-color="#6A4563"/><stop offset="1" stop-color="#8E5F70"/></linearGradient><linearGradient id="prWood" x1="0" x2="1"><stop offset="0" stop-color="#BFA3B4"/><stop offset=".6" stop-color="#EBD5CF"/><stop offset="1" stop-color="#FFEBD8"/></linearGradient>
    ${fold(0, '#4E2645', '#83405F', '#5E2D4C')}${fold(1, '#5A2B4C', '#9A5068', '#683252')}${fold(2, '#472240', '#77395A', '#572947')}
    <linearGradient id="prBrass" x1="0" x2="1"><stop offset="0" stop-color="#A97A3C"/><stop offset=".6" stop-color="#E9C077"/><stop offset="1" stop-color="#C4934C"/></linearGradient><radialGradient id="prBulb"><stop offset="0" stop-color="#FFE3A0" stop-opacity=".85"/><stop offset="1" stop-color="#FFC878" stop-opacity="0"/></radialGradient>
    <radialGradient id="prLamp" cx=".86" cy=".46" r=".62"><stop offset="0" stop-color="#FFC98A" stop-opacity=".5"/><stop offset="1" stop-color="#FFB070" stop-opacity="0"/></radialGradient><linearGradient id="prGlass" x1="0" y1="0" x2="1" y2="1"><stop offset=".3" stop-color="#fff" stop-opacity=".13"/><stop offset=".31" stop-color="#fff" stop-opacity="0"/><stop offset=".52" stop-color="#fff" stop-opacity="0"/><stop offset=".53" stop-color="#fff" stop-opacity=".08"/><stop offset=".62" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <clipPath id="prOpen"><path d="${arch()}"/></clipPath></defs>
    <rect width="1200" height="900" fill="url(#prWall)"/>${[...Array(26)].map((_, i) => `<rect x="${i * 48}" width="1.500" height="900" fill="#fff" opacity=".045"/>`).join('')}
    <path d="${arch(26)}" fill="#3A2240" opacity=".4" transform="translate(-9 8)"/><path d="${arch(20)}" fill="url(#prWood)"/><path d="${arch(6)}" fill="#8F7088"/>
    <g clip-path="url(#prOpen)"><rect x="${L}" width="${R - L}" height="820" fill="url(#prSky)"/>${stars}<g><circle cx="478" cy="196" r="46" fill="#FFF1D0" opacity=".13"/><path d="M490 172a26 26 0 1 0 8 40a22 22 0 0 1 -8 -40Z" fill="#FFF3D6"/></g>
      <g fill="#F7C0B4" opacity=".5"><path d="M372 452q40 -12 92 -4t118 -4q-54 18 -110 14t-100 -6Z"/><path d="M640 400q60 -12 188 2v8q-90 -10 -188 -10Z"/><path d="M560 512q80 -10 268 0v7q-140 -8 -268 -7Z"/></g>${town()}<rect x="${L}" width="${R - L}" height="820" fill="url(#prGlass)"/></g>
    <g fill="url(#prWood)"><rect x="594" y="40" width="12" height="762"/><rect x="${L}" y="${TOP - 6}" width="${R - L}" height="13"/><rect x="${L}" y="522" width="${R - L}" height="9"/><rect x="${L + 110}" y="${TOP}" width="6" height="552"/><rect x="${R - 116}" y="${TOP}" width="6" height="552"/></g><g fill="#5A3D5E" opacity=".3"><rect x="${L}" y="${TOP + 7}" width="${R - L}" height="4"/><rect x="590" y="60" width="4" height="742"/></g>
    ${all ? lights() : ''}<rect x="${L - 48}" y="794" width="${R - L + 96}" height="22" rx="4" fill="url(#prWood)"/><rect x="${L - 40}" y="816" width="${R - L + 80}" height="90" fill="#4C2F4C"/><rect x="${L - 40}" y="816" width="${R - L + 80}" height="14" fill="#2E1B34" opacity=".45"/>
    <rect x="300" y="34" width="600" height="13" rx="6.500" fill="url(#prBrass)"/>${curtain(-1)}${curtain(1)}<rect width="1200" height="900" fill="url(#prLamp)"/></svg>`;
}
