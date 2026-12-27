// What the puzzle page is drawn with: the room of paper screens with its round window, and the three boards. A tatami floor is woven
// mats bound in cloth; a sudoku tray has nine compartments, of lacquer, tiles, walnut or paper; a fillomino is a physic garden, whose beds
// are painted as she finds them. Each is painted once into a canvas, lit
// like the rest of the game: warm from the top right, violet in the shade at the lower left. Every paint is a look's own
// (ui/board-skins.js); the colours of the room are in styles/games.css. The number pills on top are one picture
// (assets/games/pills.webp, made by tools/games/pills.cjs from the counter's own pill bakery).
import { dice } from '../sim/tatami.js';
import { LOOKS } from './board-skins.js';

const mark = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
// For her menu on the town page: a symbol each.
export const GAME_MARK = {
  games: mark('<rect x="3.500" y="3.500" width="7" height="7" rx="1.800"/><rect x="13.500" y="3.500" width="7" height="7" rx="1.800"/><rect x="3.500" y="13.500" width="7" height="7" rx="1.800"/><circle cx="17" cy="17" r="3.500"/><path d="M7 5.800v2.400"/>'),
  tatami: mark('<rect x="3.500" y="3.500" width="17" height="17" rx="2"/><path d="M3.500 9.200h10.800M14.300 3.500v11.300M14.300 14.800h6.200M8.800 9.200v11.300"/>'),
  sudoku: mark('<rect x="3.500" y="3.500" width="17" height="17" rx="2"/><path d="M9.200 3.500v17M14.800 3.500v17M3.500 9.200h17M3.500 14.800h17"/><circle cx="12" cy="12" r="1.100" fill="currentColor" stroke="none"/>'),
  fillomino: mark('<path d="M5.500 20.500h13a2 2 0 0 0 2-2v-2.300a2 2 0 0 0-2-2h-7v-2.700a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2z"/><path d="M16 14.200V7.600M16 9.800c-2.700 0-4-1.500-4-4 2.700 0 4 1.500 4 4zM16 7.600c0-2.500 1.300-4 4-4 0 2.500-1.300 4-4 4z"/>'),
};
export const TOOL = {
  note: mark('<path d="M5 19l1-4L16 5l3 3L9 18zM14 7l3 3"/>'),
  undo: mark('<path d="M9 5L4.500 9.500 9 14M5 9.500h9a5 5 0 0 1 0 10h-2"/>'),
  hint: mark('<path d="M2.500 12Q12 3 21.500 12 12 21 2.500 12z"/><circle cx="12" cy="12" r="3"/>'),
  watch: mark('<circle cx="12" cy="14" r="7.300"/><path d="M12 6.700V3.200M9.700 3.200h4.600M12 9.800V14l2.700 1.700"/>'),
  again: mark('<path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.800 3.200v4.200h-4.200"/>'),
  lift: mark('<path d="M8.500 19.500h11M5.300 15.300l8.500-8.500a1.800 1.800 0 0 1 2.500 0l2.400 2.400a1.800 1.800 0 0 1 0 2.500l-8.200 8.200H7.200l-1.900-1.900a1.900 1.900 0 0 1 0-2.700zM10.800 9.800l4.900 4.900"/>'),
};

/* ---------- the room ---------- */
export function roomSvg() {
  const shoji = Array.from({ length: 12 }, (_, i) => { const x = -480 + i * 122; return `<rect x="${x}" y="19" width="118" height="566" fill="url(#gmPaper)"/><path d="M${x + 39} 19v566M${x + 79} 19v566M${x} 110h118M${x} 205h118M${x} 300h118M${x} 395h118M${x} 490h118" style="stroke:var(--rs)" stroke-opacity=".5" stroke-width="2"/><rect x="${x}" y="19" width="118" height="566" fill="none" stroke="url(#gmWood)" stroke-width="5"/>`; }).join('');
  const planks = Array.from({ length: 31 }, (_, i) => `M${195 + (i - 15) * 46} 594L${195 + (i - 15) * 104} 860`).join('');
  return `<svg class="groom" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="gmWall" x1="1" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--rw1)"/><stop offset=".45" style="stop-color:var(--rw2)"/><stop offset="1" style="stop-color:var(--rw3)"/></linearGradient>
    <linearGradient id="gmPaper" x1="1" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--rp1)"/><stop offset=".6" style="stop-color:var(--rp2)"/><stop offset="1" style="stop-color:var(--rp3)"/></linearGradient>
    <linearGradient id="gmWood" x1="1" y1="0" x2="0" y2="0"><stop offset="0" style="stop-color:var(--ro1)"/><stop offset="1" style="stop-color:var(--ro2)"/></linearGradient>
    <linearGradient id="gmDeck" x1="1" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--rd1)"/><stop offset="1" style="stop-color:var(--rd2)"/></linearGradient>
    <linearGradient id="gmBeam" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF3D8" stop-opacity=".85"/><stop offset="1" stop-color="#FFF3D8" stop-opacity="0"/></linearGradient>
  </defs>
  <rect x="-900" width="2200" height="844" fill="url(#gmWall)"/>${shoji}
  <rect x="-900" y="0" width="2200" height="16" fill="url(#gmWood)"/><rect x="-900" y="16" width="2200" height="3" fill="#4B3862" opacity=".3"/>
  <rect x="-900" y="592" width="2200" height="260" fill="url(#gmDeck)"/>
  <path d="${planks}" style="stroke:var(--ro2)" stroke-opacity=".25" stroke-width="1.500" fill="none"/>
  <rect x="-900" y="584" width="2200" height="10" fill="url(#gmWood)"/><rect x="-900" y="594" width="2200" height="12" fill="#4B3862" opacity=".16"/>
  <path d="M390 20L120 844H560V20z" fill="url(#gmBeam)" opacity=".5"/>
</svg>`;
}
// The round window over the board: London at dusk, the Eye, the clock tower and a dome.
export const MOON = `<svg viewBox="0 0 260 130" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
  <defs><linearGradient id="gmDusk" x2="0" y2="1"><stop offset="0" stop-color="#6D76BC"/><stop offset=".5" stop-color="#D79CC0"/><stop offset="1" stop-color="#FFD9A8"/></linearGradient><clipPath id="gmRound"><circle cx="130" cy="124" r="108"/></clipPath></defs>
  <circle cx="130" cy="124" r="118" fill="#5A4478"/><circle cx="130" cy="124" r="114" fill="#B98795"/><circle cx="130" cy="124" r="109.500" fill="#E9C688"/>
  <g clip-path="url(#gmRound)">
    <rect width="260" height="130" fill="url(#gmDusk)"/>
    <circle cx="176" cy="62" r="15" fill="#FFF4DC"/><circle cx="176" cy="62" r="25" fill="#FFF4DC" opacity=".22"/>
    <g fill="#FFF"><circle cx="92" cy="38" r="1.200"/><circle cx="118" cy="28" r="1"/><circle cx="74" cy="60" r="1"/><circle cx="146" cy="36" r="1.200"/><circle cx="106" cy="56" r=".8"/></g>
    <path d="M20 84q24-9 46-2t50-2 44 2 40-3 50 3v50H20z" fill="#C78BB6" opacity=".55"/>
    <g fill="none" stroke="#6A559A"><circle cx="66" cy="98" r="24" stroke-width="2.200"/><path d="M66 74v48M42 98h48M49 81l34 34M83 81l-34 34" stroke-width=".8"/><path d="M66 98l-11 32M66 98l11 32" stroke-width="2"/></g>
    <g fill="#5B478C"><path d="M118 130V64h3l5-15 5 15h3v66z"/><path d="M125.300 50l.7-10 .7 10z"/><path d="M134 130v-28h7v-6l2-4 2 4v6h9v-6l2-4 2 4v6h7v28z"/></g>
    <circle cx="126" cy="72" r="4.600" fill="#FFE7B4"/><path d="M126 69v3l2 1.500" stroke="#5B478C" fill="none"/>
    <g fill="#75609F"><path d="M176 130v-22h7a13 13 0 0 1 26 0h9v22z"/><path d="M194 96v-9h4v9z"/><path d="M195.500 88v-7h1v7z"/></g>
    <g fill="#FFDF9E"><path d="M139 108h2v4h-2zM148 108h2v4h-2zM157 108h2v4h-2zM184 114h2v4h-2zM195 114h2v4h-2zM206 114h2v4h-2zM122 92h1.500v5H122zM128 92h1.500v5H128z"/></g>
  </g>
  <path d="M96 10V130M164 10V130M22 88H238" stroke="#7E5F8C" stroke-width="2.400" opacity=".55" clip-path="url(#gmRound)"/>
</svg>`;

/* ---------- the boards ---------- */
const ratio = () => Math.min(3, window.devicePixelRatio || 1);
// A canvas of w by h CSS pixels with `pad` around it, drawn in CSS pixels from the inner corner.
export function sheetOf(cv, w, h, pad = 0) {
  const d = ratio(); cv.width = Math.round((w + 2 * pad) * d); cv.height = Math.round((h + 2 * pad) * d);
  Object.assign(cv.style, { width: w + 2 * pad + 'px', height: h + 2 * pad + 'px' });
  const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, pad * d, pad * d); return g;
}
const blend = (g, x0, y0, x1, y1, cs) => { const q = g.createLinearGradient(x0, y0, x1, y1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q; };
// One woven mat: rush laid across its width, cloth bound along its two long sides, and round all four of a square one. m: the paints of the look.
export function paintMat(g, x, y, len, wide, across, k, m = LOOKS[0].mat) {
  g.save(); g.translate(x, y); if (!across) { g.rotate(Math.PI / 2); g.translate(0, -wide); }
  const r = dice(k * 97 + 5), square = len === wide, c = square ? wide / 2 : wide;      // c: one square of the board
  g.fillStyle = blend(g, 0, 0, len, wide, across ? m.across : m.down); g.fillRect(0, 0, len, wide);
  for (let i = 0; i < len; i += 1.5) { g.fillStyle = r() < .5 ? `rgba(${m.hi},${r() * .3})` : `rgba(${m.lo},${r() * .2})`; g.fillRect(i, 0, .8, wide); }
  g.fillStyle = m.seam; for (let s = c; s < len - 1; s += c) for (let q = 7; q < wide - 6; q += 5) g.fillRect(s - .6, q, 1.3, 2.6);
  if (square) for (let q = 7; q < len - 6; q += 5) g.fillRect(q, c - .6, 2.6, 1.3);
  const e = Math.max(Math.min(3.4, c * .13), c * .095), cloth = m.cloth[k % 3];
  if (square) for (const at of [0, len - e]) { g.fillStyle = 'rgba(60,50,40,.22)'; g.fillRect(at ? at - 1 : e, 0, 1, wide); g.fillStyle = cloth; g.fillRect(at, 0, e, wide); g.fillStyle = m.stud; for (let q = e * 1.3; q < wide - 2; q += e * 2.3) { g.beginPath(); g.arc(at + e / 2, q, e * .2, 0, 7); g.fill(); } }
  for (const top of [0, wide - e]) {
    g.fillStyle = 'rgba(60,50,40,.22)'; g.fillRect(0, top ? top - 1 : e, len, 1);
    g.fillStyle = cloth; g.fillRect(0, top, len, e);
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, top, len, .8);
    g.fillStyle = m.stud; for (let q = e * 1.3; q < len - 2; q += e * 2.3) { g.beginPath(); g.arc(q, top + e / 2, e * .2, 0, 7); g.fill(); }
  }
  g.strokeStyle = m.edge; g.lineWidth = 1; g.strokeRect(.5, .5, len - 1, wide - 1); g.restore();
}
// The little porcelain dish under a printed number: it came with the board and stays.
function paintDish(g, x, y, c, dish) {
  const p = c * .055, s = c - 2 * p, d = ratio(); g.save(); g.shadowColor = 'rgba(40,24,70,.5)'; g.shadowBlur = 4 * d; g.shadowOffsetY = 1.5 * d;
  g.fillStyle = blend(g, x + c, y, x, y + c, [dish.from, dish.to]); g.beginPath(); g.roundRect(x + p, y + p, s, s, c * .24); g.fill(); g.restore();
  g.strokeStyle = dish.line; g.lineWidth = 1.1; g.beginPath(); g.roundRect(x + p + 1.7, y + p + 1.7, s - 3.4, s - 3.4, c * .2); g.stroke();
}
export const RIM = 30;   // how far the canvas reaches beyond the squares, for the rim and its shadow
// The rim with its fine line, and the dark bed the board lies in.
function frame(cv, S, f) {
  const g = sheetOf(cv, S, S, RIM), d = ratio(); Object.assign(cv.style, { left: -RIM + 'px', top: -RIM + 'px' });
  const rim = (e, r) => { g.beginPath(); g.roundRect(-e, -e, S + 2 * e, S + 2 * e, r); };
  g.save(); g.shadowColor = f.shadow; g.shadowBlur = 18 * d; g.shadowOffsetY = 8 * d; g.shadowOffsetX = -2 * d; g.fillStyle = f.glow; rim(11, 18); g.fill(); g.restore();
  g.save(); g.translate(0, 3); g.fillStyle = f.under; rim(11, 18); g.fill(); g.restore();
  g.fillStyle = blend(g, S, 0, 0, S, f.rim); rim(11, 18); g.fill();
  g.strokeStyle = f.gloss || 'rgba(255,255,255,.95)'; g.lineWidth = 1.5; rim(10, 17); g.stroke();
  g.strokeStyle = blend(g, S, 0, 0, S, f.line); g.lineWidth = 1.7; rim(5.5, 12); g.stroke();
  g.fillStyle = f.bed; rim(1.5, 5); g.fill();
  return g;
}
function light(g, S, [warm, shade]) {
  g.fillStyle = blend(g, S, 0, 0, S, [warm, 'rgba(255,200,200,0)', shade]); g.fillRect(0, 0, S, S);
}
// A floor of sixteen mats, C pixels to the square.
export function paintFloor(cv, C, board, look = LOOKS[0]) {
  const S = C * 8, g = frame(cv, S, look.frame);
  board.mats.forEach((m, k) => { const way = m[3] - m[0], x = (m[0] & 7) * C, y = (m[0] >> 3) * C; if (way === 9) paintMat(g, x, y, C * 2, C * 2, (m[0] ^ m[0] >> 3) & 1, k, look.mat); else paintMat(g, x, y, C * 4, C, way === 3, k, look.mat); });
  board.printed.forEach((n, i) => n && paintDish(g, (i & 7) * C, (i >> 3) * C, C, look.dish));
  light(g, S, look.light);
}

/* One compartment of the tray, three by three squares: each kind draws its ground and its nine places. `pale`: every second one is a tone
   lighter, so that the nine are told apart without counting lines. b: which compartment, so that no two have the same grain. */
const each = (x, y, C, fn) => { for (let k = 0; k < 9; k++) fn(x + (k % 3) * C, y + Math.floor(k / 3) * C, k); };
const well = (g, cx, cy, C, from, to, line) => {
  const p = Math.max(2, C * .07), r = C * .2, s = C - 2 * p;
  g.fillStyle = blend(g, cx + C, cy, cx, cy + C, [from, to]); g.beginPath(); g.roundRect(cx + p, cy + p, s, s, r); g.fill();
  g.strokeStyle = line; g.lineWidth = 1; g.beginPath(); g.roundRect(cx + p + .5, cy + p + .5, s - 1, s - 1, r); g.stroke();
};
const BOX = {
  lacquer(g, x, y, C, pale) {
    const w = 3 * C; g.fillStyle = blend(g, x + w, y, x, y + w, pale ? ['#77508A', '#5E3F78', '#4E356C'] : ['#5F4078', '#4A3168', '#3D2A5C']); g.fillRect(x, y, w, w);
    each(x, y, C, (cx, cy) => well(g, cx, cy, C, 'rgba(24,10,44,.42)', 'rgba(24,10,44,.16)', 'rgba(255,226,236,.16)'));
  },
  // nine glazed tiles, no two quite the same white, each with a small cobalt flourish in its corners
  tiles(g, x, y, C, pale, b) {
    const w = 3 * C, r = dice(b * 131 + 17); g.fillStyle = pale ? '#A9B9D8' : '#B4C1DA'; g.fillRect(x, y, w, w);
    each(x, y, C, (cx, cy) => {
      const p = Math.max(.7, C * .018), s = C - 2 * p, tone = r();
      g.save(); g.beginPath(); g.roundRect(cx + p, cy + p, s, s, C * .06); g.clip();
      g.fillStyle = blend(g, cx + C, cy, cx, cy + C, pale ? ['#F4F7FD', '#E8EEF8', '#D7E1F2'] : ['#FFFEFA', '#F6F6F4', '#E4E9F2']); g.fillRect(cx, cy, C, C);
      g.fillStyle = tone < .5 ? `rgba(255,240,214,${tone * .28})` : `rgba(120,150,210,${(tone - .5) * .22})`; g.fillRect(cx, cy, C, C);
      g.strokeStyle = 'rgba(52,86,160,.5)'; g.fillStyle = 'rgba(52,86,160,.5)'; g.lineWidth = Math.max(.7, C * .024); g.lineCap = 'round';
      for (let q = 0; q < 4; q++) {
        g.save(); g.translate(cx + C / 2, cy + C / 2); g.rotate(q * Math.PI / 2); g.translate(-C / 2, -C / 2);
        const a = C * .065, z = C * .2; g.beginPath(); g.moveTo(a, z); g.quadraticCurveTo(a * 1.1, a * 1.1, z, a); g.moveTo(a, z); g.quadraticCurveTo(a * 2.3, z * 1.05, a * 2, z * .62); g.moveTo(z, a); g.quadraticCurveTo(z * 1.05, a * 2.3, z * .62, a * 2); g.stroke();
        g.beginPath(); g.arc(a * 1.15, a * 1.15, C * .022, 0, 7); g.fill(); g.restore();
      }
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx + p + 1, cy + p + .8); g.lineTo(cx + C - p - .8, cy + p + .8); g.lineTo(cx + C - p - .8, cy + C - p - 1); g.stroke();
      g.restore();
    });
  },
  // the grain runs across one compartment and down the next, with a hollow turned for every pill
  wood(g, x, y, C, pale, b) {
    const w = 3 * C, r = dice(b * 71 + 29); g.save(); g.beginPath(); g.rect(x, y, w, w); g.clip();
    g.fillStyle = blend(g, x + w, y, x, y + w, pale ? ['#A3703F', '#87572F', '#6E4425'] : ['#7F5230', '#684024', '#53311B']); g.fillRect(x, y, w, w);
    g.translate(x + w / 2, y + w / 2); if (!pale) g.rotate(Math.PI / 2); g.translate(-w / 2, -w / 2);
    const bend = (r() - .5) * w * .5, knot = w * (.25 + r() * .5);
    for (let q = -w * .2; q < w * 1.2; q += 1.6 + r() * 2.6) {
      g.strokeStyle = r() < .6 ? `rgba(46,22,8,${.1 + r() * .22})` : `rgba(255,206,140,${.05 + r() * .13})`; g.lineWidth = .6 + r() * 1.1;
      const away = Math.exp(-(((q - knot) / (w * .16)) ** 2)) * w * .07 * (q < knot ? -1 : 1); g.beginPath(); g.moveTo(-2, q); g.bezierCurveTo(w * .3, q + bend * .2, w * .4, q + away + bend * .12, w * .56, q + away); g.bezierCurveTo(w * .7, q + away * .6, w * .8, q - bend * .16, w + 2, q); g.stroke();
    }
    g.restore();
    each(x, y, C, (cx, cy) => { well(g, cx, cy, C, 'rgba(30,12,2,.52)', 'rgba(30,12,2,.26)', 'rgba(255,214,150,.2)'); });
  },
  // rice paper: a few long fibres, a hairline round every place
  paper(g, x, y, C, pale, b) {
    const w = 3 * C, r = dice(b * 53 + 11); g.save(); g.beginPath(); g.rect(x, y, w, w); g.clip();
    g.fillStyle = blend(g, x + w, y, x, y + w, pale ? ['#E9E7E8', '#DFDDDF', '#D2D0D5'] : ['#FCFBF9', '#F5F3F2', '#E8E6E8']); g.fillRect(x, y, w, w);
    for (let k = 0; k < 14; k++) { const a = x + r() * w, c = y + r() * w, t = r() * 7, l = C * (.2 + r() * .5); g.strokeStyle = r() < .5 ? 'rgba(255,255,255,.4)' : 'rgba(60,56,68,.08)'; g.lineWidth = .7; g.beginPath(); g.moveTo(a, c); g.quadraticCurveTo(a + Math.cos(t) * l * .5 + 3, c + Math.sin(t) * l * .5, a + Math.cos(t) * l, c + Math.sin(t) * l); g.stroke(); }
    g.restore();
    each(x, y, C, (cx, cy) => well(g, cx, cy, C, 'rgba(50,46,60,.075)', 'rgba(50,46,60,.03)', 'rgba(43,39,51,.2)'));
  },
};
// A tray of nine compartments, C pixels to the square.
export function paintTray(cv, C, board, look = LOOKS[0]) {
  const S = C * 9, g = frame(cv, S, look.frame);
  for (let b = 0; b < 9; b++) BOX[look.tray](g, (b % 3) * 3 * C, Math.floor(b / 3) * 3 * C, C, b % 2 === 0, b);
  g.fillStyle = look.lines.under; for (const k of [3, 6]) { g.fillRect(k * C - 2.2, 0, 4.4, S); g.fillRect(0, k * C - 2.2, S, 4.4); }
  g.fillStyle = blend(g, S, 0, 0, S, look.lines.over); for (const k of [3, 6]) { g.fillRect(k * C - 1.1, 0, 2.2, S); g.fillRect(0, k * C - 1.1, S, 2.2); }
  board.printed.forEach((n, i) => n && paintDish(g, (i % 9) * C, Math.floor(i / 9) * C, C, look.dish));
  light(g, S, look.light);
}

/* ---------- the garden of Fillomino ---------- */
// The ground before anything is planted, n by m squares: each place a plot of its own, so they can be counted.
const plots = (g, C, w, h, fn) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) fn(x * C, y * C, (x + y) & 1, y * w + x); };
const plot = (g, x, y, C, line, w = 1) => { const p = Math.max(1, C * .035); g.strokeStyle = line; g.lineWidth = w; g.beginPath(); g.roundRect(x + p, y + p, C - 2 * p, C - 2 * p, C * .2); g.stroke(); };
const GROUND = {
  // a lawn, mown one way and the other
  lawn(g, C, w, h) {
    const r = dice(71); g.fillStyle = blend(g, w * C, 0, 0, h * C, ['#DCE9BF', '#C6DBA8', '#ABC892']); g.fillRect(0, 0, w * C, h * C);
    plots(g, C, w, h, (x, y, odd) => {
      if (odd) { g.fillStyle = 'rgba(92,134,82,.13)'; g.fillRect(x, y, C, C); }
      for (let k = 0; k < 26; k++) { const a = x + r() * C, b = y + r() * C, l = C * (.05 + r() * .08); g.strokeStyle = r() < .5 ? `rgba(255,255,225,${.16 + r() * .3})` : `rgba(74,116,66,${.1 + r() * .2})`; g.lineWidth = .8; g.beginPath(); g.moveTo(a, b); g.lineTo(a + (odd ? l * .35 : -l * .35), b - l); g.stroke(); }
      plot(g, x, y, C, 'rgba(255,255,240,.62)'); });
  },
  // the same tiles as the sudoku's, nine at a time
  tiles(g, C, w, h) { for (let y = 0, b = 0; y < h; y += 3) for (let x = 0; x < w; x += 3) BOX.tiles(g, x * C, y * C, C, false, b++); },
  // dug and raked soil
  soil(g, C, w, h) {
    const r = dice(37); g.fillStyle = blend(g, w * C, 0, 0, h * C, ['#7A5238', '#5F3D29', '#47291B']); g.fillRect(0, 0, w * C, h * C);
    plots(g, C, w, h, (x, y, odd) => {
      if (odd) { g.fillStyle = 'rgba(30,12,4,.14)'; g.fillRect(x, y, C, C); }
      for (let k = 0; k < 5; k++) { g.strokeStyle = 'rgba(30,12,4,.22)'; g.lineWidth = Math.max(1, C * .035); g.beginPath(); g.moveTo(x, y + C * (.1 + k * .2)); g.quadraticCurveTo(x + C / 2, y + C * (.13 + k * .2), x + C, y + C * (.1 + k * .2)); g.stroke(); }
      for (let k = 0; k < 20; k++) { g.fillStyle = r() < .4 ? `rgba(236,190,140,${.12 + r() * .22})` : `rgba(28,12,4,${.15 + r() * .25})`; g.beginPath(); g.arc(x + r() * C, y + r() * C, C * (.012 + r() * .024), 0, 7); g.fill(); }
      plot(g, x, y, C, 'rgba(255,220,170,.2)'); });
  },
  paper(g, C, w, h) { for (let y = 0, b = 0; y < h; y += 3) for (let x = 0; x < w; x += 3) BOX.paper(g, x * C, y * C, C, false, b++); },
};
export function paintGarden(cv, C, board, look = LOOKS[0]) {
  const S = C * 8, g = frame(cv, S, look.frame); g.save(); g.beginPath(); g.rect(0, 0, S, S); g.clip(); GROUND[look.garden.ground](g, C, 8, 8); g.restore(); light(g, S, look.light);
}
// What a bed of 1, 2, 3 ... is planted with: the colour of its pill, light, full and in the edge.
const BLOOM = [null, ['#FDE3E3', '#F6B4B9', '#B8475A'], ['#E2E8FC', '#B3C1F0', '#4660B4'], ['#EFE4FB', '#CFB6EE', '#7A4EB4'], ['#FEEAD5', '#F9C598', '#B8652A'], ['#D9F5F0', '#96DCD0', '#23857A'], ['#E8F3D2', '#BCD893', '#5A8330'], ['#FDF5CC', '#F4DB7E', '#A27A14'], ['#FADDE5', '#EA9CB1', '#A32D50'], ['#F2E4D8', '#D6B79E', '#7F5638']];
const GREY = ['#FFFFFF', '#D9D7DB', '#5A5663'];
// The beds as they stand, over the ground and under the pills: val, w by h squares of C pixels. A bed that has all its squares gets its edging and
// a few leaves; one still growing is only a tint. lit: the number whose beds keep their colour on the ink board (all: every one does).
export function paintBeds(cv, C, w, h, val, printed, look = LOOKS[0], { lit = 0, all = false } = {}) {
  const g = sheetOf(cv, C * w, C * h), id = new Array(w * h).fill(-1), G = look.garden;
  const near = i => [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i < w * (h - 1) ? i + w : -1].filter(v => v >= 0);
  for (let i = 0, k = 0; i < w * h; i++) {
    const n = val[i]; if (!n || id[i] >= 0) continue; const bed = [i]; id[i] = k;
    for (const a of bed) for (const b of near(a)) if (val[b] === n && id[b] < 0) { id[b] = k; bed.push(b); }
    k++; const full = bed.length === n, c = look.ink && !all && n !== lit ? GREY : BLOOM[n], at = j => [(j % w) * C, Math.floor(j / w) * C];
    const shape = (p, r) => {      // the bed as one outline, p in from the edge of its squares
      g.beginPath();
      for (const j of bed) { const [x, y] = at(j), s = C - 2 * p, right = j % w < w - 1 && id[j + 1] === id[j], down = j < w * (h - 1) && id[j + w] === id[j];
        g.roundRect(x + p, y + p, s, s, r); if (right) g.rect(x + C / 2, y + p, C, s); if (down) g.rect(x + p, y + C / 2, s, C); if (right && down && id[j + w + 1] === id[j]) g.rect(x + C / 2, y + C / 2, C, C); }
    };
    const e = C * .04, q = Math.max(1.6, C * .055), r = C * .24;
    if (full) {
      g.save(); g.shadowColor = G.shade; g.shadowBlur = 5 * ratio(); g.shadowOffsetY = 2 * ratio(); g.fillStyle = blend(g, C * w, 0, 0, C * h, G.edge); shape(e, r); g.fill(); g.restore();
      g.fillStyle = blend(g, C * w, 0, 0, C * h, [c[0], c[1]]); shape(e + q, r * .8); g.fill();
      for (const j of bed) { const [x, y] = at(j); sprig(g, x, y, C, c[2], j); }
    } else { g.globalAlpha = .9; g.fillStyle = c[2]; shape(e, r); g.fill(); g.globalAlpha = 1; g.fillStyle = blend(g, C * w, 0, 0, C * h, [c[0], c[0], c[1]]); shape(e + Math.max(1, C * .03), r * .9); g.fill(); }
  }
  // a printed number stands on a small white label, as the plants of such a garden do
  printed.forEach((n, i) => {
    if (!n) return; const x = (i % w) * C, y = Math.floor(i / w) * C, p = C * .13, s = C - 2 * p;
    g.save(); g.shadowColor = 'rgba(40,24,70,.4)'; g.shadowBlur = 3 * ratio(); g.shadowOffsetY = ratio(); g.fillStyle = blend(g, x + C, y, x, y + C, [look.dish.from, look.dish.to]); g.beginPath(); g.roundRect(x + p, y + p, s, s, C * .2); g.fill(); g.restore();
  });
}
// Two leaves in one corner of a square, where the pill leaves room for them.
function sprig(g, x, y, C, colour, j) {
  g.save(); g.translate(x + C / 2, y + C / 2); g.rotate((j * 7 % 4) * Math.PI / 2); g.translate(-C / 2, -C / 2); g.fillStyle = colour; g.globalAlpha = .55; const l = C * .17;
  for (const t of [.12, 1.45]) { g.save(); g.translate(C * .13, C * .13); g.rotate(t); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .5, -l * .42, l, 0); g.quadraticCurveTo(l * .5, l * .42, 0, 0); g.fill(); g.restore(); }
  g.restore();
}
// The empty bed, while a board is being made: n squares a side.
export function paintBed(cv, C, n, look = LOOKS[0]) { light(frame(cv, C * n, look.frame), C * n, look.light); }
// A small piece of either board for the page of rules: w by h squares of c pixels. Tatami: mats as [x, y] lying across. Sudoku: one compartment.
// Fillomino: the beds of its numbers, on a second canvas (over).
export function paintPiece(cv, kind, c, w, h, mats = [], look = LOOKS[0], over = null, val = []) {
  const g = sheetOf(cv, c * w, c * h);
  if (kind === 'tatami') mats.forEach(([x, y, square], k) => paintMat(g, x * c, y * c, c * (square ? 2 : 4), c * (square ? 2 : 1), true, k + 1, look.mat));
  else if (kind === 'fillomino') { GROUND[look.garden.ground](g, c, w, h); if (over) paintBeds(over, c, w, h, val, [], look, { all: !look.ink }); }
  else for (let x = 0; x < w; x += 3) for (let y = 0; y < h; y += 3) BOX[look.tray](g, x * c, y * c, c, (x + y) % 2 === 0, x + y);
}
// A whole look the size of a stamp, w pixels a side, for the button and the row she chooses from: the corner of a board in its rim.
export function paintStamp(cv, kind, look, w) {
  const g = sheetOf(cv, w, w), f = look.frame, e = w * .085, r = w * .2, S = w - 2 * e;
  g.fillStyle = blend(g, w, 0, 0, w, f.rim); g.beginPath(); g.roundRect(0, 0, w, w, r); g.fill();
  g.strokeStyle = blend(g, w, 0, 0, w, f.line); g.lineWidth = Math.max(1, w * .022); g.beginPath(); g.roundRect(e * .55, e * .55, w - e * 1.1, w - e * 1.1, r * .8); g.stroke();
  g.save(); g.beginPath(); g.roundRect(e, e, S, S, r * .55); g.clip(); g.translate(e, e);
  if (kind === 'tatami') { const c = S / 3; paintMat(g, 0, 0, c * 4, c, true, 1, look.mat); for (const k of [0, 1, 2]) paintMat(g, k * c, c, c * 4, c, false, k + 3, look.mat); }
  else if (kind === 'fillomino') { GROUND[look.garden.ground](g, S / 3, 3, 3); const o = document.createElement('canvas'); paintBeds(o, S / 3, 3, 3, [3, 3, 0, 3, 0, 2, 0, 0, 2], [], look, { lit: 3 }); g.drawImage(o, 0, 0, S, S); }
  else BOX[look.tray](g, 0, 0, S / 3, true, 4);
  g.restore(); return { e, c: S / 3 };
}
