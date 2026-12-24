// What the puzzle page is drawn with: the room of paper screens with its round window, and the two boards. A tatami floor is woven
// mats bound in cloth; a sudoku tray is plum lacquer with nine compartments. Both are painted once into a canvas, lit like the rest
// of the game: warm from the top right, violet in the shade at the lower left. The number pills on top are one picture
// (assets/games/pills.webp, made by tools/games/pills.cjs from the counter's own pill bakery).
import { dice } from '../sim/tatami.js';

const mark = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
// For her menu on the town page: a symbol each.
export const GAME_MARK = {
  games: mark('<rect x="3.500" y="3.500" width="7" height="7" rx="1.800"/><rect x="13.500" y="3.500" width="7" height="7" rx="1.800"/><rect x="3.500" y="13.500" width="7" height="7" rx="1.800"/><circle cx="17" cy="17" r="3.500"/><path d="M7 5.800v2.400"/>'),
  tatami: mark('<rect x="3.500" y="3.500" width="17" height="17" rx="2"/><path d="M3.500 9.200h10.800M14.300 3.500v11.300M14.300 14.800h6.200M8.800 9.200v11.300"/>'),
  sudoku: mark('<rect x="3.500" y="3.500" width="17" height="17" rx="2"/><path d="M9.200 3.500v17M14.800 3.500v17M3.500 9.200h17M3.500 14.800h17"/><circle cx="12" cy="12" r="1.100" fill="currentColor" stroke="none"/>'),
};
export const TOOL = {
  note: mark('<path d="M5 19l1-4L16 5l3 3L9 18zM14 7l3 3"/>'),
  undo: mark('<path d="M9 5L4.500 9.500 9 14M5 9.500h9a5 5 0 0 1 0 10h-2"/>'),
  hint: mark('<path d="M2.500 12Q12 3 21.500 12 12 21 2.500 12z"/><circle cx="12" cy="12" r="3"/>'),
  lift: mark('<path d="M8.500 19.500h11M5.300 15.300l8.500-8.500a1.800 1.800 0 0 1 2.500 0l2.400 2.400a1.800 1.800 0 0 1 0 2.500l-8.200 8.200H7.200l-1.900-1.900a1.900 1.900 0 0 1 0-2.700zM10.800 9.800l4.900 4.900"/>'),
};

/* ---------- the room ---------- */
export function roomSvg() {
  const shoji = Array.from({ length: 12 }, (_, i) => { const x = -480 + i * 122; return `<rect x="${x}" y="19" width="118" height="566" fill="url(#gmPaper)"/><path d="M${x + 39} 19v566M${x + 79} 19v566M${x} 110h118M${x} 205h118M${x} 300h118M${x} 395h118M${x} 490h118" stroke="#9B7596" stroke-opacity=".5" stroke-width="2"/><rect x="${x}" y="19" width="118" height="566" fill="none" stroke="url(#gmWood)" stroke-width="5"/>`; }).join('');
  const planks = Array.from({ length: 31 }, (_, i) => `M${195 + (i - 15) * 46} 594L${195 + (i - 15) * 104} 860`).join('');
  return `<svg class="groom" viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="gmWall" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE6D2"/><stop offset=".45" stop-color="#F3CFD6"/><stop offset="1" stop-color="#B7A0D2"/></linearGradient>
    <linearGradient id="gmPaper" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6E6"/><stop offset=".6" stop-color="#FBE4E1"/><stop offset="1" stop-color="#DCCBEA"/></linearGradient>
    <linearGradient id="gmWood" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#A9788A"/><stop offset="1" stop-color="#6E548A"/></linearGradient>
    <linearGradient id="gmDeck" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0CBC4"/><stop offset="1" stop-color="#9C86C2"/></linearGradient>
    <linearGradient id="gmBeam" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF3D8" stop-opacity=".85"/><stop offset="1" stop-color="#FFF3D8" stop-opacity="0"/></linearGradient>
  </defs>
  <rect x="-900" width="2200" height="844" fill="url(#gmWall)"/>${shoji}
  <rect x="-900" y="0" width="2200" height="16" fill="url(#gmWood)"/><rect x="-900" y="16" width="2200" height="3" fill="#4B3862" opacity=".3"/>
  <rect x="-900" y="592" width="2200" height="260" fill="url(#gmDeck)"/>
  <path d="${planks}" stroke="#6E548A" stroke-opacity=".25" stroke-width="1.500" fill="none"/>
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
// One woven mat: rush laid across its width, cloth bound along its two long sides.
export function paintMat(g, x, y, len, wide, across, k) {
  g.save(); g.translate(x, y); if (!across) { g.rotate(Math.PI / 2); g.translate(0, -wide); }
  const r = dice(k * 97 + 5), sheen = g.createLinearGradient(0, 0, len, wide);
  (across ? ['#E9E5BD', '#D9D8A9', '#CFCF9F'] : ['#D3D6A6', '#C6CC99', '#BBC290']).forEach((c, i) => sheen.addColorStop(i / 2, c));
  g.fillStyle = sheen; g.fillRect(0, 0, len, wide);
  for (let i = 0; i < len; i += 1.5) { g.fillStyle = r() < .5 ? `rgba(255,253,225,${r() * .3})` : `rgba(106,112,60,${r() * .2})`; g.fillRect(i, 0, .8, wide); }
  g.fillStyle = 'rgba(92,96,56,.16)'; for (let s = 1; s < 4; s++) for (let q = 7; q < wide - 6; q += 5) g.fillRect(len * s / 4 - .6, q, 1.3, 2.6);
  const e = Math.max(3.4, wide * .095), cloth = k % 3 === 0 ? '#7A4B86' : k % 3 === 1 ? '#54508F' : '#8C4F78';
  for (const top of [0, wide - e]) {
    g.fillStyle = 'rgba(60,50,40,.22)'; g.fillRect(0, top ? top - 1 : e, len, 1);
    g.fillStyle = cloth; g.fillRect(0, top, len, e);
    g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, top, len, .8);
    g.fillStyle = '#EBCB8B'; for (let q = e * 1.3; q < len - 2; q += e * 2.3) { g.beginPath(); g.arc(q, top + e / 2, e * .2, 0, 7); g.fill(); }
  }
  g.strokeStyle = 'rgba(48,34,70,.55)'; g.lineWidth = 1; g.strokeRect(.5, .5, len - 1, wide - 1); g.restore();
}
// The little porcelain dish under a printed number: it came with the board and stays.
function paintDish(g, x, y, c) {
  const p = c * .055, s = c - 2 * p, d = ratio(); g.save(); g.shadowColor = 'rgba(40,24,70,.5)'; g.shadowBlur = 4 * d; g.shadowOffsetY = 1.5 * d;
  const q = g.createLinearGradient(x + c, y, x, y + c); q.addColorStop(0, '#FFFFFF'); q.addColorStop(1, '#E3D2EC'); g.fillStyle = q; g.beginPath(); g.roundRect(x + p, y + p, s, s, c * .24); g.fill(); g.restore();
  g.strokeStyle = '#D0A04F'; g.lineWidth = 1.1; g.beginPath(); g.roundRect(x + p + 1.7, y + p + 1.7, s - 3.4, s - 3.4, c * .2); g.stroke();
}
export const RIM = 30;   // how far the canvas reaches beyond the squares, for the rim and its shadow
// The porcelain rim with its gilt line, and the dark bed the board lies in.
function frame(cv, S) {
  const g = sheetOf(cv, S, S, RIM), d = ratio(); Object.assign(cv.style, { left: -RIM + 'px', top: -RIM + 'px' });
  const rim = (e, r) => { g.beginPath(); g.roundRect(-e, -e, S + 2 * e, S + 2 * e, r); };
  g.save(); g.shadowColor = 'rgba(56,32,100,.5)'; g.shadowBlur = 18 * d; g.shadowOffsetY = 8 * d; g.shadowOffsetX = -2 * d; g.fillStyle = '#C9B2DE'; rim(11, 18); g.fill(); g.restore();
  g.save(); g.translate(0, 3); g.fillStyle = '#8E72B4'; rim(11, 18); g.fill(); g.restore();
  const q = g.createLinearGradient(S, 0, 0, S); [['#FFFDFB', 0], ['#FBE0E2', .5], ['#DCC7EC', 1]].forEach(([c, a]) => q.addColorStop(a, c)); g.fillStyle = q; rim(11, 18); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 1.5; rim(10, 17); g.stroke();
  const gilt = g.createLinearGradient(S, 0, 0, S); ['#F6DFA6', '#C99444', '#F1D08A'].forEach((c, i) => gilt.addColorStop(i / 2, c)); g.strokeStyle = gilt; g.lineWidth = 1.7; rim(5.5, 12); g.stroke();
  g.fillStyle = '#4B3862'; rim(1.5, 5); g.fill();
  return g;
}
function light(g, S) {
  const shade = g.createLinearGradient(S, 0, 0, S); shade.addColorStop(0, 'rgba(255,214,150,.16)'); shade.addColorStop(.5, 'rgba(255,200,200,0)'); shade.addColorStop(1, 'rgba(96,60,160,.2)'); g.fillStyle = shade; g.fillRect(0, 0, S, S);
}
// A floor of sixteen mats, C pixels to the square.
export function paintFloor(cv, C, board) {
  const S = C * 8, g = frame(cv, S);
  board.mats.forEach((m, k) => paintMat(g, (m[0] & 7) * C, (m[0] >> 3) * C, C * 4, C, m[1] - m[0] === 1, k));
  board.printed.forEach((n, i) => n && paintDish(g, (i & 7) * C, (i >> 3) * C, C));
  light(g, S);
}
// The lacquer of one compartment, and a shallow well for each of its nine squares.
function paintBox(g, x, y, C, pale) {
  const w = 3 * C, q = g.createLinearGradient(x + w, y, x, y + w);
  (pale ? ['#77508A', '#5E3F78', '#4E356C'] : ['#5F4078', '#4A3168', '#3D2A5C']).forEach((c, i) => q.addColorStop(i / 2, c));
  g.fillStyle = q; g.fillRect(x, y, w, w);
  for (let k = 0; k < 9; k++) {
    const cx = x + (k % 3) * C, cy = y + Math.floor(k / 3) * C, p = Math.max(2, C * .07), r = C * .2;
    const well = g.createLinearGradient(cx + C, cy, cx, cy + C); well.addColorStop(0, 'rgba(24,10,44,.42)'); well.addColorStop(1, 'rgba(24,10,44,.16)');
    g.fillStyle = well; g.beginPath(); g.roundRect(cx + p, cy + p, C - 2 * p, C - 2 * p, r); g.fill();
    g.strokeStyle = 'rgba(255,226,236,.16)'; g.lineWidth = 1; g.beginPath(); g.roundRect(cx + p + .5, cy + p + .5, C - 2 * p - 1, C - 2 * p - 1, r); g.stroke();
  }
}
// A tray of nine compartments, C pixels to the square.
export function paintTray(cv, C, board) {
  const S = C * 9, g = frame(cv, S);
  for (let b = 0; b < 9; b++) paintBox(g, (b % 3) * 3 * C, Math.floor(b / 3) * 3 * C, C, b % 2 === 0);
  const gilt = g.createLinearGradient(S, 0, 0, S); ['#F6DFA6', '#C99444', '#F1D08A'].forEach((c, i) => gilt.addColorStop(i / 2, c));
  g.fillStyle = 'rgba(30,14,52,.55)'; for (const k of [3, 6]) { g.fillRect(k * C - 2.2, 0, 4.4, S); g.fillRect(0, k * C - 2.2, S, 4.4); }
  g.fillStyle = gilt; for (const k of [3, 6]) { g.fillRect(k * C - 1.1, 0, 2.2, S); g.fillRect(0, k * C - 1.1, S, 2.2); }
  board.printed.forEach((n, i) => n && paintDish(g, (i % 9) * C, Math.floor(i / 9) * C, C));
  light(g, S);
}
// The empty bed, while a board is being made: n squares a side.
export function paintBed(cv, C, n) { light(frame(cv, C * n), C * n); }
// A small piece of either board for the page of rules: w by h squares of c pixels. Tatami: mats as [x, y] lying across. Sudoku: one compartment.
export function paintPiece(cv, kind, c, w, h, mats = []) {
  const g = sheetOf(cv, c * w, c * h);
  if (kind === 'tatami') mats.forEach(([x, y], k) => paintMat(g, x * c, y * c, c * 4, c, true, k + 1));
  else for (let x = 0; x < w; x += 3) for (let y = 0; y < h; y += 3) paintBox(g, x * c, y * c, c, (x + y) % 2 === 0);
}
