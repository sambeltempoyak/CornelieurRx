// The puzzle room: three quiet number games, Tatami, Sudoku and Fillomino, on one page. The rules of each are in sim/tatami.js,
// sim/sudoku.js and sim/fillomino.js; this page draws the board, takes the taps, and lets Ocha explain. A finished
// board is counted for her journal (S.cleared) and clears her head a little (focus). It is timed as well: no clock runs on the
// page, the time is told when the board is done, and the ten best are kept (S.times, sim/times.js, ui/puzzle-times.js).
//
// Each game has three levels, and each level its own row of boards: the same board for the same number on every phone. The
// board she is on is kept on this phone (KEY), so she can leave in the middle of one; what she has finished is in the save.
//
// Each game wears one of the looks in ui/board-skins.js, changed with the little board at the top right.
import { wide } from '../ui/device.js';
import { S, on, patch, clearedBoard, boardsCleared } from '../core/store.js';
import * as tatami from '../sim/tatami.js';
import * as sudoku from '../sim/sudoku.js';
import * as fillomino from '../sim/fillomino.js';
import { gbp, boardGift, boardFee } from '../sim/economy.js';
import { stagesBuilt, titlesEarned } from '../sim/campus.js';
import { $, sheet, closeSheet, reducedMotion } from '../ui/dom.js';
import { ICON } from '../ui/icons.js';
import { sfx } from '../ui/sound.js';
import { showOcha, ochaSay, ochaDance, ochaReact, ochaIs3d, ochaCanGive, ochaGive, ochaLetGo } from '../ui/ocha.js';
import { flowing } from '../ui/flow.js';
import { roomSvg, MOON, TOOL, paintFloor, paintTray, paintGarden, paintBeds, paintBed, paintPiece, paintStamp } from '../ui/games-art.js';
import { LOOKS, lookOf } from '../ui/board-skins.js';
import { openTimes, placeWords } from '../ui/puzzle-times.js';
import { clock, spoken } from '../sim/times.js';
import { onBack } from '../ui/back.js';
import { onWake } from '../ui/wake.js';
import { watch } from '../ui/watch.js';
import { goldDust } from '../ui/award-art.js';
import { newTools, aTool, toolsFrom, toolUrl } from '../content/tools.js';
import { openTool } from './tools.js';

const cap = s => s[0].toUpperCase() + s.slice(1);
const count = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen'][n] || String(n);
const and = l => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`);
const squares = n => `${count(n)} square${n === 1 ? '' : 's'}`;
const LINE = { box: 'box', row: 'row', col: 'column' };
const pill = n => `<b class="gp" data-n="${n}"></b>`;
// A full board that is not right: what is wrong and where, two things at most, in words one can point at. f: from R.faults.
const wrong = f => (f.why === 'row' ? `row ${f.at} has ${count(f.many)} ${f.n}s` : f.why === 'col' ? `column ${f.at} has ${count(f.many)} ${f.n}s` : f.why === 'mat' ? `one mat has ${count(f.many)} ${f.n}s` : f.why === 'box' ? `one box has ${count(f.many)} ${f.n}s` : f.why === 'big' ? `${count(f.many)} ${f.n}s hang together` : f.why === 'small' ? (f.many === 1 ? `a ${f.n} stands alone` : `a bed of ${f.n} has only ${count(f.many)}`) : `two ${f.n}s are touching`);

/* ---------- the three games: their rules, their board, their words ---------- */
// group: what lights up when it is complete, and how that is said. place: the board in one word. drag: a number can be drawn over its neighbours.
const GAMES = {
  tatami: {
    rules: tatami, name: 'Tatami', paint: paintFloor, group: 'mat', done: 'laid', place: 'floor',
    hello: 'Pick a square, then a number. Every mat needs 1, 2, 3 and 4.',
    back: 'Welcome back. The floor is just as you left it.',
    making: 'One moment. I am laying a fresh floor.',
    clean: 'A clean floor. Undo brings your numbers back.', full: 'The floor is full, but not right yet',
    won: 'The whole floor is laid. Lovely thinking.',
    label: 'The floor, eight rows of eight squares',
    nope: (b, n) => ({ mat: `This mat already has a ${n}. It only wants one of each.`, touch: `Two ${n}s are touching here. They like a little space.`, row: `This row already has its two ${n}s.`, col: `This column already has its two ${n}s.` }[b.why]),
    why(s) {
      const n = s.n, others = and(tatami.NUMS.filter(v => v !== n)), line = LINE[s.line];
      if (s.kind === 'last') return `This mat already has ${others}. Only ${n} is missing.`;
      if (s.kind === 'only') return `Go through the numbers for the gold square. The lilac ones rule out ${others}, so it is ${n}.`;
      if (s.kind === 'line') return s.need === 1 ? `This ${line} has one ${n} and needs two. Only the gold square can still take the other.` : `This ${line} needs two ${n}s, and only two of its squares can still take one. The gold square is one of them.`;
      if (s.kind === 'pairs') return `This ${line} still needs two ${n}s. They may not touch or share a mat, and every way to seat them uses the gold square.`;
      const tally = w => s.because.filter(b => b.why === w).length, t = tally('touch'), r = tally('row'), c = tally('col'), bits = [];
      if (t) bits.push(t > 1 ? `${count(t)} squares touch a ${n}` : `one square touches a ${n}`);
      if (r) bits.push(r > 1 ? `${count(r)} are in rows with both ${n}s` : `one is in a row with both ${n}s`);
      if (c) bits.push(c > 1 ? `${count(c)} are in columns with both ${n}s` : `one is in a column with both ${n}s`);
      return `Where can ${n} go in this mat? ${cap(bits.join(', '))}. So it stands on the gold square.`;
    },
    title: 'How the floor is laid',
    three: [
      { text: 'Every mat, long or square, holds 1, 2, 3 and 4, once each.', w: 6, h: 2, mats: [[0, 0], [0, 1], [4, 0, true]], pills: [3, 1, 4, 2, 1, 3, 1, 4, 2, 3, 4, 2] },
      { text: 'Every row and every column holds each number exactly twice.', w: 8, h: 1, mats: [[0, 0], [4, 0]], pills: [1, 3, 2, 4, 1, 4, 3, 2] },
      { text: 'The same number never touches itself, across or down, even on two different mats.', w: 4, h: 2, mats: [[0, 0], [0, 1]], pills: [0, 2, 0, 0, 0, 2, 0, 0], odd: [1, 0, 1, 2] },
    ],
    levels: { easy: 'Thirty numbers are printed. Looking at one mat at a time is enough.', medium: 'Twenty are printed. The same three looks, more of them.', hard: 'Fourteen are printed. Count along a row or a column as well.' },
  },
  sudoku: {
    rules: sudoku, name: 'Sudoku', paint: paintTray, group: 'box', done: 'full', place: 'tray',
    hello: 'Pick a square, then a number. Every row, column and box needs 1 to 9.',
    back: 'Welcome back. The tray is just as you left it.',
    making: 'One moment. I am setting out a fresh tray.',
    clean: 'A clean tray. Undo brings your numbers back.', full: 'The tray is full, but not right yet',
    won: 'Every pill is in its place. Lovely thinking.',
    label: 'The tray, nine rows of nine squares',
    nope: (b, n) => `This ${LINE[b.why]} already has a ${n}.`,
    why(s) {
      const n = s.n, where = LINE[s.line], f = s.via && s.via[0];
      if (s.kind === 'last') return `This ${where} has one gap left, and only ${n} is missing.`;
      let first = '';
      if (f) {
        const ns = and(f.ns);
        first = f.kind === 'point' ? `Look at the dotted squares first. In their box, ${ns} can only stand on one of them, so the rest of their ${LINE[f.line]} cannot have it.`
          : f.kind === 'claim' ? `Look at the dotted squares first. In their ${LINE[f.line]}, ${ns} can only stand on one of them, so the rest of their box cannot have it.`
            : `Look at the two dotted squares first. They can only hold ${ns}, so no other square in their ${LINE[f.line]} can have those.`;
        first += s.via.length > 1 ? ' The other dotted squares close one more door in the same way. ' : ' ';
      }
      if (s.line === 'cell') return f ? `${first}Now only ${n} is left for the gold square.` : `Go through the numbers for the gold square. Its row, its column and its box already hold every one but ${n}.`;
      return `${first}${f ? 'Now where' : 'Where'} can ${n} go in this ${where}? ${s.because.length ? `The lilac ${n}s close the other gaps` : 'Every other gap is closed'}, so it stands on the gold square.`;
    },
    title: 'How the tray is filled',
    three: [
      { text: 'Every box holds 1 to 9, once each.', w: 3, h: 3, pills: [5, 3, 8, 9, 1, 6, 2, 7, 4] },
      { text: 'Every row holds 1 to 9, once each, and so does every column.', w: 9, h: 1, pills: [4, 9, 2, 7, 5, 1, 8, 3, 6] },
    ],
    levels: { easy: 'About forty numbers are printed. Looking through one box at a time is enough.', medium: 'About thirty-two. Look along the rows and columns as well.', hard: 'About twenty-seven. Now and then two squares tell you something about the rest.' },
  },
  fillomino: {
    rules: fillomino, name: 'Fillomino', paint: paintGarden, group: 'bed', done: 'full', place: 'garden', drag: true,
    hello: 'A bed of 4 is four 4s together. Tap a square and a number, or draw a number over its neighbours.',
    back: 'Welcome back. The garden is just as you left it.',
    making: 'One moment. I am marking out a fresh garden.',
    clean: 'A clean garden. Undo brings your numbers back.', full: 'Full, but not right yet',
    won: 'Every bed has its size. Lovely thinking.', fine: ['Good. What does that rule out next to it?', 'That fits.', 'Yes. Which bed has only one way to grow?', 'Good. One certain square at a time.'],
    label: 'The garden, eight rows of eight squares',
    nope: (b, n) => (b.why === 'big' ? (n === 1 ? 'A bed of 1 stands alone. Two 1s never touch.' : `That is ${count(b.many)} ${n}s together. A bed of ${n} has only ${count(n)}.`) : b.own ? `This bed of ${n} is closed in, and it has only ${squares(b.many)}.` : `Now the bed of ${b.n} beside it is closed in, with only ${squares(b.many)}.`),
    why(s) {
      const n = s.n, bed = `This bed of ${n}`;
      if (s.kind === 'grow') return s.rest === 1 ? `${bed} needs one more square, and only the gold one is open to it.` : `${bed} needs ${count(s.rest)} more squares, and the gold one is its only way on.`;
      if (s.kind === 'must') return `However this bed of ${n} grows, it needs the gold square. Without it there is room for only ${count(s.room)}.`;
      if (s.kind === 'bar') return `A ${n} on ${s.via.length > 1 ? 'a' : 'the'} dotted square would leave ${s.via.every(v => v.why === 'bed') ? `another bed of ${n} without room` : s.via.every(v => v.why === 'square') ? 'a square beside it where nothing fits' : 'something beside it with nowhere to go'}. So this bed of ${n} needs the gold square.`;
      if (s.kind === 'if') return `Try ${s.tried.length > 1 ? 'the other numbers' : `a ${s.tried[0]}`} on the gold square: ${s.tried.length > 2 ? 'each time' : s.tried.length > 1 ? `with ${and(s.tried)}` : 'then'} a bed or a square beside it has nowhere to go. So it is ${n}.`;
      if (s.kind === 'alone') return s.join ? `Every neighbour of the gold square is taken. It can only join the bed of ${n}: any other number would make a bed too large or too small.` : 'Every neighbour of the gold square is taken, and none of their beds has room for it. So it is a bed of 1.';
      return `On the gold square every other number makes a bed too large, or one without room to grow. Only ${n} fits.`;
    },
    title: 'How the garden is laid out',
    three: [
      { text: 'A number says how many squares its bed has. A bed of 4 is four 4s that hang together, across or down.', w: 5, h: 3, pills: [3, 3, 4, 4, 4, 3, 2, 2, 1, 4, 5, 5, 5, 5, 5] },
      { text: 'Two beds of the same size never touch, across or down. Over a corner they may.', w: 4, h: 1, pills: [2, 2, 2, 2], odd: [1, 0, 2, 1] },
      { text: 'Some beds have no number at all yet. Here two squares are left over, so they are a bed of 2.', w: 3, h: 2, pills: [3, 3, 1, 3, 0, 0] },
    ],
    levels: { easy: 'Thirty numbers are printed, and no bed is larger than five. Look for a bed with one way to grow.', medium: 'Twenty-four, and beds of up to six. Ask which square a bed cannot do without.', hard: 'Twenty-two, and beds of up to eight. Now and then one bed closes a square to another.' },
  },
};
const FINE = ['Good. What does that rule out next to it?', 'That fits.', 'Yes. Which one is nearly full now?', 'Good. One certain square at a time.'];

/* ---------- what is remembered on this phone ---------- */
// { at: the game last played, level: { game: level }, boards: { 'game:level': { no, way, val, notes, mark, ms, hints } | { no, done } } }
// way: how the board was made (WAY in sim/tatami.js); one without it was begun before 26 Dec 2026 and is made the first way, so that she finds it as she left it.
// ms and hints: how long she has been at it and how often she was shown a number; a board begun before the watch came has neither. A printed square is never stored: the board's number brings it back. mark tells a board apart from another of the same number.
const KEY = 'crx-games';
let kept = { at: 'tatami', level: {}, boards: {} };
try { const k = JSON.parse(localStorage.getItem(KEY)); if (k && typeof k === 'object') kept = { at: k.at in GAMES ? k.at : 'tatami', level: { ...k.level }, boards: { ...k.boards } }; } catch (e) { /* no storage here */ }
const levelOf = k => (kept.level[k] in GAMES[k].rules.LEVELS ? kept.level[k] : 'easy');
const fits = (a, len, max) => Array.isArray(a) && a.length === len && a.every(v => Number.isInteger(v) && v >= 0 && v <= max);
// Which board of a level comes next, and what she had done on it.
function due(k, l) {
  const R = GAMES[k].rules, old = kept.boards[`${k}:${l}`], next = boardsCleared(k, l) + 1;
  if (!old || !Number.isInteger(old.no)) return { no: next };
  if (old.done) return { no: Math.max(next, old.no + 1) };
  return old.no >= next && fits(old.val, R.ALL, R.N) ? { no: old.no, old, way: old.way || 1 } : { no: next };
}

// A board takes a moment to make on a phone. It is made a few steps each picture, and the ones she is likely to open are begun
// while her menu is still up (warmGames, from the town page).
const made = new Map();
function make(k, l, { no, way = GAMES[k].rules.WAY }) {
  const id = `${k}:${l}:${no}:${way}`; if (made.has(id)) return made.get(id);
  const it = GAMES[k].rules.making(l, no, way);
  const p = new Promise(done => {
    const turn = () => { const t = performance.now(); for (;;) { const r = it.next(); if (r.done) { made.set(id, r.value); return done(r.value); } if (performance.now() - t > 5) break; } setTimeout(turn, 0); };
    setTimeout(turn, 0);
  });
  if (made.size > 12) made.delete(made.keys().next().value);
  made.set(id, p); return p;
}
export async function warmGames() { for (const k of Object.keys(GAMES)) { const l = levelOf(k); try { await make(k, l, due(k, l)); } catch (e) { /* it is made when she opens it */ } } }

/* ---------- the page ---------- */
let nav = null, kind = 'tatami', G = GAMES.tatami, R = tatami, level = 'easy';
let look = LOOKS[0], board = null, val = [], notes = [], past = [], sel = -1, arm = 0, writing = false, hint = null, laid = new Map(), won = false, C = 40, turnNo = 0, fine = 0, shown = [], backTimer = 0;
let wayOf = 1, spent = null, helped = 0;   // the time on this board in ms (null = begun before it was kept), hints used
const LIFT = -1;   // arm: a number she is placing, or LIFT while she clears squares
const cells = () => $('gCells');
const bit = n => 1 << (n - 1);

function keep() {
  kept.at = kind; kept.level[kind] = level;
  if (board) kept.boards[`${kind}:${level}`] = won ? { no: board.no, done: true } : { no: board.no, way: wayOf, val, notes, mark: board.printed.join(''), ...(spent === null ? {} : { ms: Math.round(spent), hints: helped }) };
  try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch (e) { /* still plays */ }
}
// The watch (ui/watch.js). Time counts only while the board can really be seen: not under a sheet, not with the phone away or asleep, not when it is finished.
let clockOn = null;
const startWatch = () => { stopWatch(); clockOn = watch(() => board && !won && !$('scrim').classList.contains('on'), ms => { if (spent !== null) spent += ms; }); };
const stopWatch = () => { if (clockOn) clockOn.stop(); clockOn = null; };
// Every square taken and still not finished. He once took such a board for the last one of the game: so she says it, and the keys say it too.
const stuck = () => board && !won && val.every(Boolean) && R.clashes(board, val).size > 0;
const amiss = () => { const f = R.faults(board, val), two = f.slice(0, 2).map(wrong); return `${G.full}: ${two.join(', and ')}. Change an amber square, or ask me for a hint.`; };
// The groups that are complete as the board stands: which squares -> the squares.
const whole = () => { const bad = R.clashes(board, val); return new Map(R.groups(board, val).filter(g => g.every(i => val[i] && !bad.has(i))).map(g => [g.join(), g])); };

// Ocha: her words in the bubble, and a face for the moment. '' keeps the words that are there.
function say(words, mood) {
  if (words) { const el = $('gSay'); el.textContent = words; el.classList.remove('in', 'long'); el.classList.toggle('long', el.offsetHeight > el.parentNode.offsetHeight + 14); void el.offsetWidth; el.classList.add('in'); }
  if (!mood) return;
  if (!flowing()) return void ochaSay(mood);
  // she is still bringing this page up: the face for her first words waits until she stands on it
  const turn = turnNo, f = e => { if (e.detail.what !== 'end') return; window.removeEventListener('crx-flow', f); if (turn === turnNo && board) ochaSay(mood); };
  window.addEventListener('crx-flow', f);
}

// How large a square can be, and what is left for the round window. The board never moves once it stands: her words have their own room under it.
function measure() {
  const st = $('gStage'), w = st.clientWidth, h = st.clientHeight; if (!w || !h) return;
  const n = R.N, lv = $('gRow'), head = lv.offsetTop + lv.offsetHeight, foot = parseFloat(getComputedStyle(st.querySelector('.gdesk')).paddingBottom) || 12;
  const desk = (R.NUMS.length > 4 ? 101 : 60) + 44 + 16 + foot + 52, room = h - head - 29;      // the pills, the tools and two lines of her words
  if (wide()) C = Math.max(30, Math.min(92, Math.floor(Math.min(w - 640, room - 26) / n)));      // the pills and tools stand beside the board
  else C = Math.max(22, Math.min(54, Math.floor(Math.min(w - 34, room - desk) / n)));
  const left = wide() ? 0 : room - C * n - desk - 40;
  st.style.setProperty('--c', C + 'px'); st.style.setProperty('--n', n); st.style.setProperty('--moon', (left >= 64 ? Math.min(128, left) : 0) + 'px');
  lay();
}
function lay() {
  if (board) G.paint($('gFloor'), C, board, look); else paintBed($('gFloor'), C, R.N, look);
  $('gBeds').hidden = kind !== 'fillomino'; beds();
}
// Lays a mark over a group of squares: a box round them, cut to their shape when they do not fill it.
const span = (el, list) => {
  const xs = list.map(R.colOf), ys = list.map(R.rowOf), x = Math.min(...xs), y = Math.min(...ys), w = Math.max(...xs) - x + 1, h = Math.max(...ys) - y + 1;
  Object.assign(el.style, { left: x * C + 'px', top: y * C + 'px', width: w * C + 'px', height: h * C + 'px' });
  if (w * h > list.length) el.style.clipPath = `path("${list.map((_, k) => `M${(xs[k] - x) * C} ${(ys[k] - y) * C}h${C}v${C}h${-C}z`).join('')}")`;
};

// The squares and the number keys of the game that is up.
function build() {
  const st = $('gStage'); st.dataset.kind = kind; st.dataset.keys = R.NUMS.length > 4 ? 'nine' : 'four';
  $('gName').textContent = G.name;
  cells().setAttribute('aria-label', G.label);
  cells().innerHTML = Array.from({ length: R.ALL }, (_, i) => `<button data-i="${i}" tabindex="${i ? -1 : 0}" style="--d:${R.rowOf(i) + R.colOf(i)}"></button>`).join('');
  shown = new Array(R.ALL).fill('');
  $('gNums').innerHTML = R.NUMS.map(n => `<button data-n="${n}">${pill(n)}<span></span></button>`).join('') + `<button data-n="0" class="glift" aria-label="Lift a number or its notes">${TOOL.lift}<span>Lift</span></button>`;
  $('gLevels').innerHTML = Object.entries(R.LEVELS).map(([id, l]) => `<button data-level="${id}">${l.name}</button>`).join('');
  $('gShine').innerHTML = '';
}

// Open the board that is due on this level: the one she left, or the next new one.
async function enter(fresh) {
  const turn = ++turnNo, st = $('gStage');
  board = null; hint = null; sel = -1; arm = 0; won = false; past = []; clearTimeout(backTimer); putAway();
  st.classList.remove('done'); st.classList.add('making'); $('gShine').innerHTML = ''; $('gTold').textContent = ''; $('gTime').hidden = true;
  for (const b of $('gLevels').children) { const is = b.dataset.level === level; b.classList.toggle('on', is); b.setAttribute('aria-pressed', is); }
  for (const b of cells().children) { b.className = ''; b.innerHTML = ''; } shown.fill('');
  const d = fresh ? { no: fresh } : due(kind, level);
  $('gWhich').textContent = `${R.LEVELS[level].name} · board ${d.no}`;
  measure();
  let b = make(kind, level, d);
  if (b instanceof Promise) { say(G.making, 'think'); b = await b; if (turn !== turnNo) return; }
  board = b; wayOf = d.way || R.WAY; st.classList.remove('making');
  const old = d.old && d.old.mark === b.printed.join('') ? d.old : null;
  val = old ? old.val.map((v, i) => b.printed[i] || v) : b.printed.slice();
  notes = old && fits(old.notes, R.ALL, (1 << Math.max(R.N, R.NUMS.length)) - 1) ? old.notes.slice() : new Array(R.ALL).fill(0);
  // a board from before the watch came has no time, unless nothing was done on it yet
  spent = !old ? 0 : old.ms >= 0 ? old.ms : old.val.every((v, i) => !v || b.printed[i]) ? 0 : null; helped = old && old.hints > 0 ? old.hints : 0; if (clockOn) clockOn.start();
  laid = whole(); lay(); draw(); keep();
  if (R.finished(board, val)) return win(false);
  if (stuck()) return say(amiss(), 'think');
  say(news() || (val.every((v, i) => v === b.printed[i]) ? G.hello : G.back), 'smile');
}

// The beds of a garden, as she has them now.
function beds() { if (kind === 'fillomino') paintBeds($('gBeds'), C, R.N, R.N, board ? val : [], board ? board.printed : [], look, { lit: +cells().dataset.lit, all: won }); }
function draw(fresh = -1) {
  if (!board) return;
  const bad = R.clashes(board, val), same = arm > 0 ? arm : sel >= 0 ? val[sel] : 0;
  const lit = hint ? hint.n || 0 : same;   // the number she is looking at: on the ink board the only one in colour
  const why = new Set(hint ? hint.because.flatMap(b => b.cells) : []), via = new Set(hint && hint.via ? hint.via.flatMap(f => f.cells) : []);
  const bed = G.drag && sel >= 0 && val[sel] && !hint ? new Set(R.bedOf(val, sel)) : null;      // in the garden the chosen square shows its own bed, not every bed of that size
  const peer = i => kind === 'sudoku' && sel >= 0 && !hint && (R.rowOf(i) === R.rowOf(sel) || R.colOf(i) === R.colOf(sel) || R.boxOf(i) === R.boxOf(sel));
  for (let i = 0; i < R.ALL; i++) {
    const b = cells().children[i], n = val[i], key = n ? 'p' + n : 'n' + notes[i];
    if (shown[i] !== key || i === fresh) { shown[i] = key; b.innerHTML = n ? pill(n) : notes[i] ? R.NUMS.map(v => `<i>${notes[i] & bit(v) ? v : ''}</i>`).join('') : ''; }
    const role = hint ? (i === hint.i ? 'here' : why.has(i) ? 'why' : via.has(i) ? 'via' : bad.has(i) ? 'odd' : '') : bad.has(i) ? 'odd' : i === sel ? 'sel' : (bed ? bed.has(i) : same && n === same) ? 'same' : peer(i) ? 'peer' : '';
    b.className = role + (i === fresh ? ' in' : '') + (board.printed[i] ? ' set' : '') + (n && (n === lit || role === 'why') ? ' lit' : '');
    b.setAttribute('aria-label', `Row ${R.rowOf(i) + 1}, column ${R.colOf(i) + 1}: ${n ? n + (board.printed[i] ? ', printed' : '') : notes[i] ? 'notes ' + R.NUMS.filter(v => notes[i] & bit(v)).join(' ') : 'empty'}`);
  }
  cells().dataset.lit = lit || '';
  beds();
  $('gShine').querySelector('.frame')?.remove();
  if (hint && hint.mat && hint.mat.length > 1) { const f = document.createElement('b'); f.className = 'frame'; span(f, hint.mat); $('gShine').append(f); }
  const full = val.every(Boolean);
  for (const b of $('gNums').children) {
    const n = +b.dataset.n; if (!n) { b.classList.toggle('on', arm === LIFT); b.setAttribute('aria-pressed', arm === LIFT); continue; }
    // how many of a number are still to come is known where every board has as many of each (EACH); a garden has as many as its beds ask for
    // a number no bed of this level can have is laid by
    b.disabled = !!R.most && n > R.most(level);
    const some = !R.EACH, left = some ? 1 : R.EACH - val.filter(v => v === n).length, odd = (some ? full : left < 1) && [...bad].some(i => val[i] === n), text = odd ? 'check' : some ? '' : left > 0 ? `${left} left` : left ? 'over' : 'all in';
    b.className = (arm === n ? 'on' : '') + (odd ? ' amiss' : left < 1 ? ' none' : '') + (n === lit ? ' lit' : ''); b.lastChild.textContent = text;
    b.setAttribute('aria-label', `${n}${b.disabled ? ', no bed is that large on this level' : some && !odd ? '' : `, ${odd ? 'all placed, but not all in the right place' : left > 0 ? text : left ? 'too many' : 'all placed'}`}`); b.setAttribute('aria-pressed', arm === n);
  }
  $('gUndo').disabled = !past.length; $('gHint').classList.toggle('call', !hint && stuck()); $('gNote').setAttribute('aria-pressed', writing);
  $('gHint').lastChild.textContent = hint ? (hint.kind === 'lift' ? 'Lift it' : 'Place it') : 'Hint'; $('gHint').classList.toggle('ask', !!hint);
}

/* ---------- how the board looks ---------- */
// The page takes the look of the game that is up: the squares and the room from styles/games.css, the board from its painter.
function wear() {
  const scr = $('scr-games'); look = lookOf(kind, S.looks);
  scr.dataset.look = look.id; scr.dataset.ground = (kind === 'sudoku' && look.dark) || (kind === 'fillomino' && look.garden.dark) ? 'dark' : 'light';
  paintStamp($('gLook').firstElementChild, kind, look, 30);
  for (const b of $('gLooks').children) { const is = b.dataset.look === look.id; b.classList.toggle('on', is); b.setAttribute('aria-pressed', is); }
}
// Told once, and not on her very first board: that one is for the rules.
const TOLD = 'crx-looks-told';
function news() {
  if (Object.keys(S.looks).length || !Object.keys(S.cleared).length) return '';
  try { if (localStorage.getItem(TOLD)) return ''; localStorage.setItem(TOLD, '1'); } catch (e) { return ''; }
  return 'Tap the small board at the top right and this one changes. There are four to try.';
}
let offLooks = null;
const looksOpen = () => !$('gLooks').hidden;
function closeLooks() { if (!looksOpen()) return; $('gLooks').hidden = true; $('gLook').setAttribute('aria-expanded', 'false'); if (offLooks) { offLooks(); offLooks = null; } }
// A row of small boards comes down over the levels, and stays while she tries them on the board behind it.
const STAMP = 56, SHOWN = { tatami: [3, 0, 0, 0, 2, 0, 0, 0, 1], sudoku: [5, 0, 0, 0, 7, 0, 0, 0, 1], fillomino: [3, 3, 0, 3, 0, 2, 0, 0, 2] };
function openLooks() {
  const row = $('gLooks'), at = STAMP * .085, c = (STAMP - 2 * at) / 3;
  row.innerHTML = LOOKS.map(l => `<button data-look="${l.id}"><i class="gstamp"><canvas></canvas>${SHOWN[kind].map((n, i) => (n ? `<b class="gp${i === 4 ? ' lit' : ''}" data-n="${n}" style="left:${at + (i % 3) * c}px;top:${at + Math.floor(i / 3) * c}px;width:${c}px;height:${c}px"></b>` : '')).join('')}</i><span>${l.name[kind]}</span></button>`).join('');
  row.hidden = false; stamps(); wear(); $('gLook').setAttribute('aria-expanded', 'true'); offLooks = onBack(() => { offLooks = null; closeLooks(); });
}
const stamps = () => { for (const [i, b] of [...$('gLooks').children].entries()) paintStamp(b.querySelector('canvas'), kind, LOOKS[i], STAMP); };
function choose(id) {
  if (id === look.id) return;
  const cv = $('gFloor'), old = document.createElement('canvas'); old.width = cv.width; old.height = cv.height; old.style.cssText = cv.style.cssText; old.className = 'gwas';
  if (cv.width && !reducedMotion()) { old.getContext('2d').drawImage(cv, 0, 0); cv.after(old); setTimeout(() => old.remove(), 420); }   // the old board fades from the new one
  patch({ looks: { ...S.looks, [kind]: id } }); wear(); lay(); draw(); sfx('page'); say(look.say[kind], 'smile');
}

/* ---------- a move ---------- */
const remember = () => { past.push({ val: val.slice(), notes: notes.slice() }); if (past.length > 200) past.shift(); };
function lift(i) {
  if (won || !board || board.printed[i] || (!val[i] && !notes[i])) return false;
  hint = null; remember(); val[i] = 0; notes[i] = 0; sfx('lift'); laid = whole(); draw(); keep(); return true;
}
// stroke: one of several squares drawn in one go; what was there before the first one is remembered already.
function put(i, n, stroke = false) {
  if (won || !board || board.printed[i]) return;
  if (n === 0) { lift(i); return; }
  hint = null; if (!stroke) remember();
  if (writing && !val[i] && !stroke) { notes[i] ^= bit(n); sfx('note'); draw(); keep(); return; }
  if (val[i] === n) { val[i] = 0; sfx('lift'); laid = whole(); draw(); keep(); return; }
  val[i] = n; notes[i] = 0;
  const b = R.blocked(board, val, i, n);
  if (b) { sfx('nope'); say(G.nope(b, n), 'think'); }
  else {
    for (let j = 0; j < R.ALL; j++) if (!val[j] && notes[j] & bit(n) && R.blocked(board, val, j, n)) notes[j] &= ~bit(n);   // notes this number has just ruled out
    sfx('pill', { n });
  }
  draw(i); keep(); if (R.finished(board, val)) { win(true); return; }
  const now = whole(), neu = [...now].filter(([k]) => !laid.has(k)).map(([, g]) => g); laid = now;
  if (stuck()) { say(amiss(), 'think'); return; }
  if (neu.length && !b) {
    for (const g of neu) { const s = document.createElement('b'); s.className = 'sweep'; span(s, g); $('gShine').append(s); setTimeout(() => s.remove(), 900); }
    sfx('laid'); const left = kind === 'fillomino' ? 0 : R.groups(board).length - now.size;      // how many beds a garden has is hers to find out
    say(kind === 'fillomino' ? `That bed of ${neu[0].length} is full.` : left ? `That ${G.group} is ${G.done}. ${cap(count(left))} to go.` : `Every ${G.group} is ${G.done}.`, 'smile'); if (!reducedMotion()) ochaReact('yes');
  } else if (!b && !stroke) { const f = G.fine || FINE; say(f[fine++ % f.length]); }
}
// A number drawn over its neighbours (G.drag): press on a square that has one, or on any square with a number key chosen, and move on. Only empty squares
// take it, and one Undo takes the whole stroke back.
let justDrawn = false;
function drawOver(el) {
  let pen = null;      // n: the number, last: the square the finger is on, at: the last one that took it, on: it has drawn something
  const at = e => { const r = el.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / C), y = Math.floor((e.clientY - r.top) / C); return x < 0 || y < 0 || x >= R.N || y >= R.N ? -1 : y * R.N + x; };
  el.addEventListener('pointerdown', e => { justDrawn = false; pen = null; if (!G.drag || won || !board || !e.isPrimary) return; const i = at(e), n = arm > 0 ? arm : val[i] || 0; if (i >= 0 && n) pen = { n, last: i, at: i, on: false }; });
  el.addEventListener('pointermove', e => {
    if (!pen || won || !board) return; const j = at(e); if (j < 0 || j === pen.last) return; pen.last = j;
    if (val[j] || (val[pen.at] === pen.n && R.bedOf(val, pen.at).length >= pen.n)) return;      // a finger that goes on too long does not spoil a bed that has its size
    if (!pen.on) { pen.on = true; dropHint(); sel = -1; remember(); if (!val[pen.at]) { put(pen.at, pen.n, true); if (pen.n === 1) return; } }
    if (!won) { put(j, pen.n, true); pen.at = j; }
  });
  for (const ev of ['pointerup', 'pointercancel']) el.addEventListener(ev, () => { justDrawn = !!(pen && pen.on); pen = null; if (justDrawn) setTimeout(() => { justDrawn = false; }, 60); });
}
// counted: she finished it just now (not a finished board met again)
function win(counted) {
  if (clockOn) clockOn.look(); won = true; sel = -1; arm = 0; hint = null; draw(); const before = S.cleared;
  const got = counted ? clearedBoard(kind, level, spent === null ? null : { ms: spent, hints: helped, no: board.no }) : null; keep();
  $('gStage').classList.add('done'); sfx('solved');
  say(G.won, 'cheer');
  $('gTold').textContent = got ? `Friends give the Foundation ${gbp(got.coins)}, and her ${gbp(got.purse)}${got.focus >= 1 ? `. Focus +${Math.round(got.focus)}` : ''}.${spent === null ? ' No time for this board: it was begun before the watch came.' : ''}` : '';
  const t = $('gTime'); t.hidden = !got || spent === null;
  if (!t.hidden) { t.innerHTML = `<b class="num">${clock(spent)}</b><span>${placeWords(kind, level, got.place, helped)}</span>`; t.setAttribute('aria-label', `Finished in ${spoken(spent)}. ${placeWords(kind, level, got.place, helped)}. Open the times.`); }
  const tools = counted ? newTools(before, S.cleared, toolsTold()) : [];
  if (tools.length) handOver(tools);
  if (reducedMotion()) return;
  if (!tools.length) ochaDance();
  $('gShine').insertAdjacentHTML('beforeend', Array.from({ length: 26 }, () => `<u style="left:${Math.random() * 100}%;animation-delay:${(Math.random() * 1.6).toFixed(2)}s;--x:${Math.round(Math.random() * 120 - 80)}px"></u>`).join(''));
  backTimer = setTimeout(() => $('gShine').querySelectorAll('u').forEach(u => u.remove()), 5400);
}

/* ---------- every tenth board: a tool of the trade (content/tools.js) ---------- */
// It is given to her where she stands, at the lower left, with the move of her awards (screens/award.js): it comes down into her hands, she
// holds it, lifts it over her head, and keeps it until the next board. What this phone has told of already is kept on it (TOOLS_TOLD), so tools from
// boards of before, or from another phone, are told once here too, all in one moment. Without her figure or its move only the words and the picture come.
const TOOLS_TOLD = 'crx-tools-told';
const toolsTold = () => { try { return Math.max(0, +localStorage.getItem(TOOLS_TOLD) || 0); } catch (e) { return 0; } };
let gold = null, giftTimer = 0;
function handOver(news) {
  const t = news.at(-1), turn = turnNo, still = reducedMotion(), here = () => turn === turnNo && won; let told = false;
  const tell = () => {
    if (told || !here()) return; told = true;
    try { localStorage.setItem(TOOLS_TOLD, toolsFrom(S.cleared).length); } catch (e) { /* no storage here */ }
    const b = $('gTool'), more = news.length - 1, first = more ? 'All those boards brought' : 'Ten more boards brought', then = more ? `and ${count(more)} more on my shelf` : '';
    b.innerHTML = `<img src="${toolUrl(t.id)}" alt=""><span>${first}<b>${cap(aTool(t))}</b>${then}</span>`; b.dataset.tool = t.id; b.hidden = false; $('gStage').classList.add('gave'); sfx('title');
    say(`${first} ${aTool(t)}${then ? ', ' + then : ''}.`, 'cheer');      // heard, not seen: the picture with its name stands in place of her bubble
  };
  const plain = () => { if (!here()) return; tell(); if (!still) ochaDance(); };
  new Image().src = toolUrl(t.id);      // on its way before her bubble shows it
  if (still || !ochaIs3d() || ochaCanGive('mortar') !== 'yes') { giftTimer = setTimeout(plain, still ? 0 : 900); return; }
  const things = import('../ui/tool-things.js').catch(() => null);
  giftTimer = setTimeout(async () => {
    const m = await things; if (!here()) return;
    const cv = $('gDust'), her = $('gHer'), spark = (n, up) => { if (gold && here()) gold.burst(n, her.offsetLeft + her.offsetWidth / 2, cv.clientHeight - her.offsetHeight * up); };
    const ms = m && ochaGive(m.inHand(t.id), t.name, { tell: mark => { if (mark === 'give') { tell(); spark(12, .45); } else if (mark === 'high') spark(26, .85); else if (mark === 'end') hushGold(); } });
    if (!ms) return plain();
    $('gStage').classList.add('ggold'); gold = goldDust(cv, '#F0B9C8');
    giftTimer = setTimeout(tell, ms + 4000);      // a phone that draws very slowly still tells
  }, 700);
}
function hushGold() { $('gStage').classList.remove('ggold'); const g = gold; gold = null; if (g) setTimeout(g.stop, 900); }
function putAway() { clearTimeout(giftTimer); hushGold(); $('gTool').hidden = true; $('gStage').classList.remove('gave'); ochaLetGo(); }

/* ---------- a hint: first why, then the number ---------- */
function askHint() {
  if (won || !board) return;
  if (hint) { helped++; const h = hint, w = writing; hint = null; writing = false; sel = h.i; arm = 0; if (h.kind === 'lift') lift(h.i); else put(h.i, h.n); writing = w; draw(); return; }
  const bad = R.clashes(board, val), off = val.map((v, i) => (v && v !== board.answer[i] ? i : -1)).filter(i => i >= 0), odd = off.find(i => bad.has(i)) ?? off[0] ?? -1;   // the wrong ones; first one that shows as amber
  hint = odd >= 0 ? { kind: 'lift', i: odd, because: [] } : R.nextStep(board, val, 2);
  // every board opens to these steps, so this is for a day one does not: she says the square, and owns up to having no short reason
  if (!hint) { const i = val.indexOf(0); if (i < 0) return; hint = { kind: 'told', i, n: board.answer[i], because: [] }; }
  sel = -1; arm = 0; sfx('hint'); draw();
  say(hint.kind === 'lift' ? (bad.has(odd) ? `It is this ${val[odd]}. It belongs somewhere else, so I would lift it${off.length > 1 ? `, and then look at ${off.length > 2 ? `the other ${count(off.length - 1)}` : 'one more'}` : ''}.` : `Let me look back first. This ${val[odd]} closes a door further on. I would lift it.`) : hint.kind === 'told' ? `I have no short reason for this one. It is a ${hint.n}, and it will show why in a moment.` : G.why(hint), 'think');
  if (!reducedMotion()) ochaReact('point');
}
const dropHint = () => { hint = null; };

/* ---------- the page of rules, and the three things kept beside it ---------- */
const pieces = (el, w) => G.three.forEach((r, k) => { const [c, over] = el.querySelectorAll('.gthree li')[k]?.querySelectorAll('canvas') || []; if (c) paintPiece(c, kind, Math.min(w / r.w, 36), r.w, r.h, r.mats, look, over, r.pills); });
function openRules() {
  sfx('tap');
  const w = 148, el = sheet(`<h2>${G.title}</h2>
    <ol class="gthree">${G.three.map(r => { const c = Math.min(w / r.w, 36); return `<li><div class="gpic" style="width:${c * r.w}px;height:${c * r.h}px;--c:${c}px"><canvas></canvas>${kind === 'fillomino' ? '<canvas></canvas>' : ''}${r.pills.map((n, i) => (n ? `<b class="gp" data-n="${n}" style="left:${(i % r.w) * c}px;top:${Math.floor(i / r.w) * c}px"></b>` : '')).join('')}${r.odd ? `<i class="godd" style="left:${r.odd[0] * c}px;top:${r.odd[1] * c}px;width:${r.odd[2] * c}px;height:${r.odd[3] * c}px"></i>` : ''}</div><span>${r.text}</span></li>`; }).join('')}</ol>
    <p class="gtip">You never have to guess. Ask what cannot stand on a square, and when one number is left, it belongs there. A hint always says why before it places anything.</p>
    <dl class="glv">${Object.entries(R.LEVELS).map(([id, l]) => `<div><dt>${l.name}</dt><dd>${G.levels[id]} <small>${gbp(boardGift(S.levels, kind, id))} for the Foundation, ${gbp(boardFee(stagesBuilt(S.levels), titlesEarned(S.levels, S.known).length, kind, id))} for her.</small></dd></div>`).join('')}</dl>
    <p class="gtip">No clock runs while you think. How long it took is told when the board is finished, and the small watch beside the levels keeps the ten best. Every board is a sponsored one: when it is cleared, friends of the Foundation give towards the next building. It is written in her journal, and it clears her head, so a little of her focus comes back. Every tenth board, whatever the game, brings something old or new of her trade for her shelf.</p>
    <button class="btn" id="gPlay">Back to the ${G.place}</button>
    <div class="gends"><button id="gPencil"${won || !board ? ' disabled' : ''}>Fill in notes</button></div>`);
  pieces(el, w);
  el.querySelector('#gPlay').onclick = closeSheet;
  el.querySelector('#gPencil').onclick = () => { closeSheet(); if (won || !board) return; remember(); hint = null; for (let i = 0; i < R.ALL; i++) notes[i] = R.pencil(board, val, i); sfx('note'); draw(); keep(); say('Every number that can still stand on a square is pencilled in. Rub out what you rule out.', 'smile'); };
}
// Start again: her numbers off this board, or another board in its place. Asked first, because it takes her work away.
function openAgain() {
  if (won || !board) return; sfx('tap');
  const own = val.filter((v, i) => v && !board.printed[i]).length, pencilled = notes.some(Boolean), next = board.no + 1;
  const el = sheet(`<h2>Start again?</h2><p class="gtip">This is ${R.LEVELS[level].name}, board ${board.no}. The boards never run out, and every one is different.</p>
    <button class="btn" id="gAgain"${own || pencilled ? '' : ' disabled'}>${own ? `Clear my ${own === 1 ? 'number' : `${own} numbers`}` : pencilled ? 'Clear my notes' : 'Nothing to clear yet'}</button>
    <button class="btn ghost" id="gOther">Take board ${next} instead</button>
    <div class="gends"><button id="gStay">Keep playing</button></div>`);
  el.querySelector('#gStay').onclick = closeSheet;
  el.querySelector('#gAgain').onclick = () => { closeSheet(); if (won || !board) return; remember(); val = board.printed.slice(); notes = new Array(R.ALL).fill(0); hint = null; sel = -1; arm = 0; writing = false; laid = whole(); sfx('lift'); draw(); keep(); say(G.clean, 'smile'); };
  el.querySelector('#gOther').onclick = () => { closeSheet(); if (board) { delete kept.boards[`${kind}:${level}`]; sfx('page'); enter(next); } };
}

export function initGames(navigate) {
  nav = navigate;
  const scr = $('scr-games');
  scr.innerHTML = `${roomSvg()}
    <div class="gstage" id="gStage">
      <header class="ghead"><button class="back" id="gBack" aria-label="Back to the town">${ICON.back}</button>
        <div class="gname"><h1 id="gName">Tatami</h1><p id="gWhich"></p></div>
        <button class="back ghelp" id="gHelp" aria-label="How to play">?</button></header>
      <div class="grow" id="gRow"><button class="glook gwatch" id="gWatch" aria-label="The times of these boards">${TOOL.watch}</button><div class="glevels" id="gLevels" role="group" aria-label="How hard"></div>
        <button class="glook" id="gLook" aria-label="Change how the board looks" aria-expanded="false" aria-controls="gLooks"><canvas></canvas></button>
        <div class="glooks" id="gLooks" role="group" aria-label="How the board looks" hidden></div></div>
      <div class="gmoon" aria-hidden="true">${MOON}</div>
      <div class="gbox"><canvas id="gFloor"></canvas><canvas id="gBeds"></canvas><div class="gcells" id="gCells" role="group"></div><div class="gshine" id="gShine" aria-hidden="true"></div></div>
      <section class="gdesk">
        <div class="gher" id="gHer" aria-hidden="true"></div><canvas class="gdust" id="gDust" aria-hidden="true"></canvas>
        <div class="gside">
          <div class="gsaybox"><p class="gsay" id="gSay" role="status"></p></div>
          <div class="gnums" id="gNums" role="group" aria-label="Numbers"></div>
          <div class="gtools">
            <button id="gNote" aria-pressed="false">${TOOL.note}<span>Notes</span></button>
            <button id="gUndo">${TOOL.undo}<span>Undo</span></button>
            <button id="gRestart">${TOOL.again}<span>Restart</span></button>
            <button id="gHint">${TOOL.hint}<span>Hint</span></button>
          </div>
          <button class="gtool" id="gTool" hidden></button>
          <button class="gtime" id="gTime" hidden></button>
          <p class="gtold" id="gTold"></p>
          <button class="gnext" id="gNext">Next board</button>
        </div>
      </section>
    </div>`;
  $('gBack').onclick = () => nav('home');
  $('gHelp').onclick = () => { closeLooks(); openRules(); };
  $('gWatch').onclick = $('gTime').onclick = () => { closeLooks(); openTimes(kind, level); };
  $('gLook').onclick = () => { sfx('tap'); if (looksOpen()) closeLooks(); else openLooks(); };
  $('gLooks').onclick = e => { const b = e.target.closest('[data-look]'); if (b) choose(b.dataset.look); };
  scr.addEventListener('pointerdown', e => { if (looksOpen() && !e.target.closest('#gLooks, #gLook')) closeLooks(); });
  $('gLevels').onclick = e => { const b = e.target.closest('[data-level]'); if (!b || b.dataset.level === level) return; keep(); level = b.dataset.level; kept.level[kind] = level; sfx('page'); enter(); };
  drawOver(cells());
  cells().addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || won || !board || justDrawn) { justDrawn = false; return; } const i = +b.dataset.i;
    if (hint && hint.i === i) { askHint(); return; }
    dropHint();
    if (arm === LIFT) { if (!lift(i)) { sfx('tap'); draw(); } return; }
    if (arm && !board.printed[i]) { put(i, arm); return; }
    arm = 0; sel = sel === i ? -1 : i; sfx('tap'); draw();
  });
  $('gNums').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || won || !board) return; const n = +b.dataset.n;
    if (hint) { const h = hint; dropHint(); if (h.kind !== 'lift') sel = h.i; }
    if (sel >= 0 && !board.printed[sel] && (n || val[sel] || notes[sel])) { put(sel, n); return; }
    sel = -1; arm = arm === (n || LIFT) ? 0 : n || LIFT; sfx('tap'); draw();
    if (arm) say(n ? `Now tap every square where a ${n} belongs.` : 'Now tap what you would like to lift.');
  });
  $('gNote').onclick = () => { if (won || !board) return; writing = !writing; dropHint(); sfx('tap'); draw(); say(writing ? 'Small numbers now, for squares you are not sure of.' : 'Back to placing.'); };
  $('gUndo').onclick = () => { const p = !won && board && past.pop(); if (!p) return; hint = null; ({ val, notes } = p); laid = whole(); sfx('lift'); say('One step back.'); draw(); keep(); };
  $('gHint').onclick = askHint; $('gRestart').onclick = () => { closeLooks(); openAgain(); };
  $('gTool').onclick = e => { sfx('tap'); openTool(e.currentTarget.dataset.tool); };
  $('gNext').onclick = () => { if (!board) return; sfx('page'); enter(); };
  document.addEventListener('keydown', e => {
    if (!scr.classList.contains('on') || $('scrim').classList.contains('on') || won || !board || e.ctrlKey || e.metaKey || e.altKey) return;
    const step = { ArrowUp: -R.N, ArrowDown: R.N, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (step) {
      e.preventDefault(); dropHint(); arm = 0; const i = sel < 0 ? 0 : sel, j = i + step;
      sel = sel < 0 ? 0 : j < 0 || j >= R.ALL || (Math.abs(step) === 1 && R.rowOf(j) !== R.rowOf(i)) ? i : j;
      for (const c of cells().children) c.tabIndex = -1; cells().children[sel].tabIndex = 0; cells().children[sel].focus(); draw();
    } else if (R.NUMS.includes(+e.key) && sel >= 0) put(sel, +e.key);
    else if ((e.key === 'Backspace' || e.key === 'Delete') && sel >= 0) lift(sel);
    else if (e.key === 'z' || e.key === 'u') $('gUndo').click(); else if (e.key === 'n') $('gNote').click(); else if (e.key === 'h') askHint();
  });
  window.addEventListener('resize', () => { if (scr.classList.contains('on')) measure(); });
  onWake(() => { if (!scr.classList.contains('on')) return; measure(); wear(); if (looksOpen()) stamps(); const s = document.querySelector('#scrim.on .sheet'); if (s && s.querySelector('.gthree')) pieces(s, 148); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && board && !won) { if (clockOn) clockOn.look(); keep(); } });
  // another game took this one's place (a new game, or the newer one from another phone): the board that is due may be another
  on(what => { if (what === 'reset' && scr.classList.contains('on')) { closeLooks(); wear(); enter(); } });
  return {
    // which: 'tatami', 'sudoku' or 'fillomino'; nothing = the one she played last
    show(which) {
      kind = which in GAMES ? which : kept.at; G = GAMES[kind]; R = G.rules; level = levelOf(kind); writing = false;
      build(); wear(); showOcha($('gHer'), { scene: 'games' }); startWatch(); enter();
    },
    hide() { closeLooks(); turnNo++; putAway(); clearTimeout(backTimer); stopWatch(); keep(); board = null; $('gShine').innerHTML = ''; },
  };
}
