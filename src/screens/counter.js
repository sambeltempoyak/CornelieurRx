// Counter: the match-3 shift. Rules live in sim/match3.js; this file is the
// patients, the drawing and the touch input.
import { S, on, gain, patch } from '../core/store.js';
import { MED, CONDITIONS, HAZARDS, NAMES, MODES } from '../content/medicines.js';
import { shiftParams, rankOf } from '../sim/town.js';
import { createBoard, step, swap, canSwap, findMove, findRuns, reshuffle, CRATE } from '../sim/match3.js';
import { $, fmt, esc, toast, sheet, closeSheet, reducedMotion } from '../ui/dom.js';
import { ICON, medIcon } from '../ui/icons.js';
import { avatar } from '../ui/avatar.js';

const ROWS = 7, COLS = 7, KINDS = 5, DOSES = 8;
const rng = Math.random;
const pick = arr => arr[Math.floor(rng() * arr.length)];
const shuffled = arr => arr.map(v => [rng(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const sleep = ms => new Promise(r => setTimeout(r, ms));

let cv, cx, CELL = 46, grid = null, shift = null, busy = false, sel = null, ghosts = [], hint = null, hintTimer = 0, mood = 'idle', nav = null;

/* ---------- shift and patients ---------- */
function newShift() {
  const params = shiftParams(S.levels);
  const mode = Math.min(S.mode, MODES.filter(m => rankOf(S.health).ix >= m.rank).length - 1);
  let kinds = mode === 2 ? ['para', 'nsaid'] : [];
  kinds = kinds.concat(shuffled(params.meds.filter(m => !kinds.includes(m)))).slice(0, KINDS);
  const conds = CONDITIONS.filter(c => kinds.includes(c.med));
  const queue = [];
  for (let i = 0; i < params.queue; i++) {
    const hazard = mode === 2 && i % 2 === 1 ? pick(HAZARDS) : null;
    const cond = hazard ? CONDITIONS.find(c => c.id === hazard.cond) : pick(conds);
    const need = hazard ? hazard.use : cond.med;
    const others = shuffled(kinds.filter(k => k !== need && (!hazard || k !== hazard.avoid)));
    const choices = shuffled([need, ...(hazard ? [hazard.avoid] : []), ...others].slice(0, 3));
    queue.push({ name: pick(NAMES), cond, need, hazard, got: 0, known: mode === 0, firstTry: true, choices, wrong: [], histShown: params.flagHistory, done: false });
  }
  shift = { params, mode, kinds, queue, slots: [null, null], served: 0, movesLeft: params.moves, coins: 0, health: 0, tidy: 0, over: false };
  fillSlots();
  grid = createBoard(ROWS, COLS, KINDS, rng, params.crates);
  busy = false; sel = null; ghosts = []; mood = 'idle';
  renderAll(); size(); armHint();
}
function fillSlots() {
  shift.slots = shift.slots.map(p => (p && !p.done ? p : shift.queue.shift() || null));
}
const active = () => shift.slots.filter(p => p && !p.done);

function giveDoses(counts) {
  for (const [k, n] of Object.entries(counts)) {
    let left = n;
    const med = shift.kinds[k];
    for (const p of active()) {
      if (!p.known || p.need !== med || left <= 0) continue;
      const take = Math.min(left, DOSES - p.got);
      p.got += take; left -= take;
    }
    shift.tidy += left;
  }
}
function settle(p) {
  const bonus = 1 + 0.25 * shift.mode;
  p.done = true; shift.served++;
  shift.coins += Math.round(shift.params.coinsPerPatient * bonus);
  shift.health += shift.params.healthPerPatient * bonus * (shift.mode > 0 && p.firstTry ? 1.25 : 1);
  S.seenMeds[p.need] = 1;
  mood = 'happy';
}
function choose(slot, med) {
  const p = shift.slots[slot];
  if (!p || p.known) return;
  if (med === p.need) {
    p.known = true;
    if (p.hazard) { S.lessons[p.hazard.id] = p.hazard.lesson; toast(`Good call. ${p.hazard.lesson}`, 4200); }
    else toast(MED[med].why, 3200);
  } else {
    p.firstTry = false; p.wrong.push(med);
    if (p.hazard && med === p.hazard.avoid) { S.lessons[p.hazard.id] = p.hazard.lesson; toast(p.hazard.lesson, 4600); }
    else toast(`${MED[med].name} would not help here. ${MED[med].why}`, 4200);
  }
  renderDesk();
}

function endShift() {
  shift.over = true;
  const waiting = active().length + shift.queue.length;
  const spare = shift.movesLeft * 2 + Math.floor(shift.tidy / 3);
  const coins = shift.coins + spare;
  const p = shift.params;
  const committee = S.levels.committee >= 1;
  S.shifts++;
  if (committee) S.caseReady = true;
  gain({ coins, health: shift.health });
  const lesson = waiting > 0
    ? `${waiting} ${waiting === 1 ? 'neighbour was' : 'neighbours were'} still waiting at closing time. The <b>Apotek</b> gives you more moves in each shift.`
    : `Only ${p.queue} covered neighbours came today, and you had ${shift.movesLeft} moves to spare. The <b>Insurance hall</b> brings more people to your counter.`;
  const el = sheet(`
    <span class="eyebrow">Shift ${S.shifts} closed</span>
    <h2>${shift.served} ${shift.served === 1 ? 'neighbour' : 'neighbours'} helped</h2>
    <div class="perday">
      <div><b class="num">+${shift.health.toFixed(1)}</b>healthy years</div>
      <div><b class="num">+${fmt(coins)}</b>coins${spare ? `, ${spare} from a tidy shelf` : ''}</div>
    </div>
    <div class="boardfx">${lesson}</div>
    ${committee ? '<p class="muted">The committee has a question for you.</p>' : ''}
    <div class="row" style="flex-wrap:wrap">
      <button class="btn" id="again" style="flex:1">Next shift</button>
      <button class="btn ghost" id="toTown" style="flex:1">${committee ? 'Committee' : 'Invest in town'}</button>
    </div>`, { closable: false });
  el.querySelector('#again').onclick = () => { closeSheet(); newShift(); };
  el.querySelector('#toTown').onclick = () => { closeSheet(); newShift(); nav(committee ? 'committee' : 'town'); };
}

/* ---------- desk (patients) ---------- */
function slipHtml(p, slot) {
  if (!p) return `<div class="slip empty">${shift.queue.length ? 'Next, please' : 'No one waiting'}</div>`;
  const m = MED[p.need];
  const line = shift.mode === 0 ? `“${m.name}, please.”` : `“${p.cond.say}${p.hazard ? ` Can I have ${MED[p.hazard.avoid].name.toLowerCase()}?` : ''}”`;
  let hist = '';
  if (shift.mode === 2) {
    hist = p.histShown ? `<div class="hist">${ICON.flag}${esc(p.hazard ? p.hazard.hist : 'No history of note.')}</div>`
      : `<button class="hist" data-ask="${slot}">${ICON.flag}Ask about history</button>`;
  }
  const body = p.known
    ? `<div class="need">${medIcon(m)}<span>${esc(m.name)}</span></div><div class="pips">${Array.from({ length: DOSES }, (_, i) => `<i class="${i < p.got ? 'on' : ''}"></i>`).join('')}</div>`
    : `<div class="choices">${p.choices.map(id => `<button data-slot="${slot}" data-med="${id}" ${p.wrong.includes(id) ? 'disabled' : ''}>${medIcon(MED[id])}${esc(MED[id].name)}</button>`).join('')}</div>`;
  return `<div class="slip ${p.done ? 'done' : ''}"><div class="nm"><span>${esc(p.name)}</span><span class="rx">Rx</span></div><div class="say">${esc(line)}</div>${hist}${body}</div>`;
}
function renderDesk() {
  $('slips').innerHTML = shift.slots.map(slipHtml).join('');
  $('deskWho').innerHTML = avatar(S.wear, 108, mood, true);
  $('waiting').textContent = shift.queue.length ? `${shift.queue.length} more waiting outside` : 'Last patients of the day';
}
function renderBar() {
  $('movesLeft').textContent = shift.movesLeft;
  $('shiftTitle').textContent = `Shift ${S.shifts + 1}`;
}
function renderModes() {
  const rank = rankOf(S.health).ix;
  $('modes').innerHTML = MODES.map(m => {
    const locked = rank < m.rank;
    return `<button data-mode="${m.id}" class="${shift.mode === m.id ? 'on' : ''}" ${locked ? 'disabled' : ''} title="${esc(m.hint)}">${locked ? ICON.lock : ''}${m.name}</button>`;
  }).join('');
}
function renderAll() { renderBar(); renderModes(); renderDesk(); }

/* ---------- drawing ---------- */
function size() {
  if (!cv || !cv.parentElement.clientWidth) return;
  const w = Math.min(430, cv.parentElement.clientWidth);
  CELL = Math.floor(w / COLS);
  const dpr = window.devicePixelRatio || 1;
  cv.width = CELL * COLS * dpr; cv.height = CELL * ROWS * dpr;
  cv.style.width = CELL * COLS + 'px'; cv.style.height = CELL * ROWS + 'px';
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw();
}
function rr(x, y, w, h, r) { cx.beginPath(); if (cx.roundRect) cx.roundRect(x, y, w, h, r); else cx.rect(x, y, w, h); }
function shapePath(shape, x, y, h) {
  cx.beginPath();
  switch (shape) {
    case 'circle': cx.arc(x, y, h * .8, 0, Math.PI * 2); break;
    case 'capsule': { const w = h * .95, q = h * .56; cx.moveTo(x - w + q, y - q); cx.lineTo(x + w - q, y - q); cx.arc(x + w - q, y, q, -Math.PI / 2, Math.PI / 2); cx.lineTo(x - w + q, y + q); cx.arc(x - w + q, y, q, Math.PI / 2, Math.PI * 1.5); break; }
    case 'hex': for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; const px = x + Math.cos(a) * h * .86, py = y + Math.sin(a) * h * .86; i ? cx.lineTo(px, py) : cx.moveTo(px, py); } cx.closePath(); break;
    case 'diamond': cx.moveTo(x, y - h * .9); cx.lineTo(x + h * .78, y); cx.lineTo(x, y + h * .9); cx.lineTo(x - h * .78, y); cx.closePath(); break;
    case 'drop': cx.moveTo(x, y - h * .9); cx.bezierCurveTo(x + h * .95, y - h * .05, x + h * .62, y + h * .82, x, y + h * .82); cx.bezierCurveTo(x - h * .62, y + h * .82, x - h * .95, y - h * .05, x, y - h * .9); break;
    case 'shield': cx.moveTo(x, y - h * .88); cx.lineTo(x + h * .78, y - h * .6); cx.lineTo(x + h * .78, y); cx.quadraticCurveTo(x + h * .7, y + h * .62, x, y + h * .9); cx.quadraticCurveTo(x - h * .7, y + h * .62, x - h * .78, y); cx.lineTo(x - h * .78, y - h * .6); cx.closePath(); break;
    case 'tri': cx.moveTo(x, y - h * .85); cx.lineTo(x + h * .9, y + h * .72); cx.lineTo(x - h * .9, y + h * .72); cx.closePath(); break;
    default: { const q = h * .7; if (cx.roundRect) cx.roundRect(x - q, y - q, q * 2, q * 2, h * .22); else cx.rect(x - q, y - q, q * 2, q * 2); }
  }
}
function drawTile(t, x, y, sc = 1, alpha = 1) {
  const h = CELL * .43 * sc;
  cx.globalAlpha = alpha;
  if (t.k === CRATE) {
    const q = h * .84;
    cx.fillStyle = '#8a7a66'; rr(x - q, y - q, q * 2, q * 2, 5); cx.fill();
    cx.strokeStyle = '#6b5d4c'; cx.lineWidth = 2;
    cx.beginPath(); cx.moveTo(x - q + 4, y - q + 4); cx.lineTo(x + q - 4, y + q - 4); cx.moveTo(x + q - 4, y - q + 4); cx.lineTo(x - q + 4, y + q - 4); cx.stroke();
    rr(x - q, y - q, q * 2, q * 2, 5); cx.stroke();
    cx.globalAlpha = 1; return;
  }
  const m = MED[shift.kinds[t.k]];
  if (t.s) { cx.shadowColor = '#fff'; cx.shadowBlur = 10; }
  shapePath(m.shape, x, y, h); cx.fillStyle = m.col; cx.fill();
  cx.shadowBlur = 0;
  cx.strokeStyle = t.s ? '#fff' : 'rgba(255,255,255,.5)'; cx.lineWidth = t.s ? 2.5 : 1.5; cx.stroke();
  cx.save(); shapePath(m.shape, x, y, h); cx.clip();
  cx.fillStyle = 'rgba(255,255,255,.16)'; cx.beginPath(); cx.ellipse(x - h * .2, y - h * .55, h * .9, h * .5, -.3, 0, Math.PI * 2); cx.fill();
  cx.restore();
  cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  const dy = m.shape === 'tri' || m.shape === 'drop' ? h * .2 : 0;
  if (!t.s) { cx.font = `700 ${Math.round(h * .72)}px system-ui,sans-serif`; cx.fillText(m.letter, x, y + 1 + dy); }
  else if (t.s === 'jar') { cx.font = `700 ${Math.round(h * .9)}px system-ui,sans-serif`; cx.fillText('✦', x, y + 1 + dy); }
  else {
    const a = h * .34, d = h * .3;
    cx.beginPath();
    if (t.s === 'h') { cx.moveTo(x - d - a, y); cx.lineTo(x - d, y - a); cx.lineTo(x - d, y + a); cx.moveTo(x + d + a, y); cx.lineTo(x + d, y - a); cx.lineTo(x + d, y + a); }
    else { cx.moveTo(x, y - d - a); cx.lineTo(x - a, y - d); cx.lineTo(x + a, y - d); cx.moveTo(x, y + d + a); cx.lineTo(x - a, y + d); cx.lineTo(x + a, y + d); }
    cx.fill();
  }
  cx.globalAlpha = 1;
}
function draw() {
  if (!cx || !grid) return;
  cx.clearRect(0, 0, CELL * COLS, CELL * ROWS);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    cx.fillStyle = (r + c) % 2 ? '#3c4345' : '#383f41';
    rr(c * CELL + 2, r * CELL + 2, CELL - 4, CELL - 4, 9); cx.fill();
  }
  const ring = (cell, col, grow = 0) => { cx.strokeStyle = col; cx.lineWidth = 2.5; rr(cell.c * CELL + 3 - grow, cell.r * CELL + 3 - grow, CELL - 6 + grow * 2, CELL - 6 + grow * 2, 9); cx.stroke(); };
  if (sel) ring(sel, '#CCD6E6');
  if (hint) { const g = Math.sin(performance.now() / 260) * 1.5; hint.forEach(h => ring(h, 'rgba(238,222,209,.9)', g)); }
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const t = grid[r][c]; if (!t) continue;
    drawTile(t, (c + (t.ox || 0)) * CELL + CELL / 2, (r + (t.oy || 0)) * CELL + CELL / 2);
  }
  ghosts.forEach(g => drawTile(g, g.c * CELL + CELL / 2, g.r * CELL + CELL / 2, g.sc, g.a));
}
function tween(ms, fn) {
  if (reducedMotion()) { fn(1); draw(); return Promise.resolve(); }
  return new Promise(res => {
    const t0 = performance.now();
    const f = now => { const k = Math.min(1, (now - t0) / ms); fn(k); draw(); if (k < 1) requestAnimationFrame(f); else res(); };
    requestAnimationFrame(f);
  });
}
const ease = k => k * k * (3 - 2 * k);

/* ---------- playing a move ---------- */
function armHint() {
  clearTimeout(hintTimer); hint = null;
  hintTimer = setTimeout(() => {
    if (busy || !shift || shift.over) return;
    hint = findMove(grid);
    const loop = () => { if (!hint) return; draw(); requestAnimationFrame(loop); };
    if (hint && !reducedMotion()) loop(); else draw();
  }, 7000);
}
async function slide(a, b) {
  const ta = grid[a.r][a.c], tb = grid[b.r][b.c];
  await tween(130, k => { const e = 1 - ease(k); ta.ox = (b.c - a.c) * e; ta.oy = (b.r - a.r) * e; tb.ox = (a.c - b.c) * e; tb.oy = (a.r - b.r) * e; });
  ta.ox = ta.oy = tb.ox = tb.oy = 0;
}
async function tryMove(a, b) {
  if (busy || !shift || shift.over || !canSwap(grid, a, b)) { sel = null; draw(); return; }
  busy = true; sel = null; hint = null; clearTimeout(hintTimer);
  swap(grid, a, b); await slide(a, b);
  if (!findRuns(grid).length) { swap(grid, a, b); await slide(a, b); busy = false; draw(); armHint(); return; }
  shift.movesLeft--; renderBar();
  let moved = [a, b], res;
  while ((res = step(grid, KINDS, rng, moved))) {
    moved = [];
    ghosts = res.cleared.map(g => ({ ...g, a: 1, sc: 1 }));
    grid.flat().forEach(t => { t.oy = -t.fall; });
    giveDoses(res.counts); renderDesk();
    await tween(170, k => ghosts.forEach(g => { g.a = 1 - k; g.sc = 1 - .5 * k; }));
    ghosts = [];
    await tween(230, k => grid.flat().forEach(t => { t.oy = -t.fall * (1 - ease(k)); }));
    grid.flat().forEach(t => { t.oy = 0; t.fall = 0; });
  }
  const finished = active().filter(p => p.got >= DOSES);
  if (finished.length) {
    finished.forEach(settle); renderDesk();
    await sleep(reducedMotion() ? 200 : 800);
    fillSlots(); mood = 'idle'; renderDesk();
  }
  if (!active().length || shift.movesLeft <= 0) { busy = false; draw(); endShift(); return; }
  if (!findMove(grid)) { toast('No moves left on the shelf. Restocking.'); reshuffle(grid, KINDS, rng); }
  busy = false; draw(); armHint();
}

/* ---------- input ---------- */
let down = null;
function cellAt(e) {
  const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  return { c: Math.floor(x / CELL), r: Math.floor(y / CELL), x, y };
}
const inside = p => p.r >= 0 && p.r < ROWS && p.c >= 0 && p.c < COLS;
function wireBoard() {
  cv.addEventListener('pointerdown', e => {
    if (busy) return;
    const p = cellAt(e); if (!inside(p)) return;
    down = p; try { cv.setPointerCapture(e.pointerId); } catch (err) { /* fine */ }
  });
  cv.addEventListener('pointermove', e => {
    if (!down || busy) return;
    const p = cellAt(e), dx = p.x - down.x, dy = p.y - down.y;
    if (Math.hypot(dx, dy) < CELL * .38) return;
    const b = Math.abs(dx) > Math.abs(dy) ? { r: down.r, c: down.c + Math.sign(dx) } : { r: down.r + Math.sign(dy), c: down.c };
    const a = { r: down.r, c: down.c }; down = null;
    if (inside(b)) tryMove(a, b);
  });
  cv.addEventListener('pointerup', () => {
    if (!down || busy) { down = null; return; }
    const here = { r: down.r, c: down.c }; down = null;
    if (sel && Math.abs(sel.r - here.r) + Math.abs(sel.c - here.c) === 1) tryMove(sel, here);
    else { sel = grid[here.r][here.c].k === CRATE ? null : here; draw(); armHint(); }
  });
  cv.addEventListener('pointercancel', () => { down = null; });
}

// For automated play-throughs: a move that makes a match on the live board.
export const debugMove = () => (busy || !grid ? null : findMove(grid));

export function initCounter(navigate) {
  nav = navigate;
  $('scr-counter').innerHTML = `
    <div class="shiftbar"><h2 id="shiftTitle">Shift</h2><div class="moves" aria-label="Moves left"><span style="width:18px;height:18px;display:block">${ICON.moves}</span><b class="num" id="movesLeft">0</b><span class="muted">moves</span></div></div>
    <div class="modes" id="modes" aria-label="Practice level"></div>
    <div class="desk"><div class="who" id="deskWho"></div><div class="slips" id="slips"></div></div>
    <div class="boardwrap"><canvas id="board" aria-label="Medicine shelf. Swipe a medicine into its neighbour to line up three."></canvas></div>
    <div class="under"><span id="waiting"></span><span>4 in a row makes a strip. 5 makes a jar.</span></div>`;
  cv = $('board'); cx = cv.getContext('2d');
  wireBoard();
  $('slips').addEventListener('click', e => {
    const ch = e.target.closest('[data-med]');
    if (ch) { choose(+ch.dataset.slot, ch.dataset.med); return; }
    const ask = e.target.closest('[data-ask]');
    if (ask) { const p = shift.slots[+ask.dataset.ask]; if (p) { p.histShown = true; renderDesk(); } }
  });
  $('modes').addEventListener('click', e => {
    const b = e.target.closest('[data-mode]'); if (!b || busy) return;
    patch({ mode: +b.dataset.mode }); newShift(); toast(MODES[S.mode].hint);
  });
  window.addEventListener('resize', size);
  on(what => {
    if (what === 'reset') newShift();
    else if (what === 'wardrobe') renderDesk();
    else if (what === 'rank') renderModes();
    else if (what === 'upgrade' && shift && shift.movesLeft === shift.params.moves && !busy) newShift();
  });
  newShift();
  return { show: () => { size(); armHint(); } };
}
