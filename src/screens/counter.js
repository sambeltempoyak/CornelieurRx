// Counter: the match-3 shift. Rules live in sim/match3.js; this file is the
// patients, the orders, the drawing and the touch input.
//
// Tiles are formulary classes (ATC main groups), each with a colour and a
// shape. Patients ask for real medicines; the player matches the class the
// medicine belongs to.
import { S, on, gain, patch, tire } from '../core/store.js';
import { focusBand, bandText } from '../sim/focus.js';
import { CLASS, MED, MEDS, NAMES, MODES, medHealth } from '../content/formulary.js';
import { effects, rankOf, stagesBuilt } from '../sim/campus.js';
import { createBoard, step, swap, canSwap, findMove, findRuns, reshuffle, CRATE } from '../sim/match3.js';
import { REACH, packs, reachOf, slipTier, slipDoses, slipPay, scaleOf, SPARE_MOVE, gbp } from '../sim/economy.js';
import { $, fmt, esc, toast, sheet, closeSheet, reducedMotion } from '../ui/dom.js';
import { ICON, classIcon } from '../ui/icons.js';
import { avatar } from '../ui/avatar.js';

const ROWS = 7, COLS = 7, KINDS = 5;
const rng = Math.random;
const pick = arr => arr[Math.floor(rng() * arr.length)];
const shuffled = arr => arr.map(v => [rng(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const sleep = ms => new Promise(r => setTimeout(r, ms));

let cv, cx, CELL = 46, grid = null, shift = null, busy = false, sel = null, ghosts = [], hint = null, hintTimer = 0, mood = 'idle', nav = null;

/* ---------- orders ---------- */
function ensureOrder(fx) {
  if (!fx.order) return null;
  if (S.order && S.order.got === 0 && S.order.buyer !== fx.order.buyer) S.order = null; // a bigger plant takes bigger orders
  if (!S.order) {
    const cls = pick(fx.classes);
    S.order = { cls, need: fx.order.need, got: 0, pay: fx.order.pay, buyer: fx.order.buyer };
  }
  return S.order;
}

/* ---------- shift and patients ---------- */
function currentMode() {
  const rank = rankOf(stagesBuilt(S.levels)).ix;
  return Math.min(S.mode, MODES.filter(m => rank >= m.rank).length - 1);
}
function newShift() {
  const fx = effects(S.levels);
  const mode = currentMode();
  const order = ensureOrder(fx);
  let kinds = order ? [order.cls] : [];
  kinds = kinds.concat(shuffled(fx.classes.filter(c => !kinds.includes(c)))).slice(0, KINDS);
  const pool = MEDS.filter(m => fx.meds.includes(m.id) && kinds.includes(m.cls));
  const reach = reachOf(rankOf(stagesBuilt(S.levels)).ix);
  const queue = [];
  for (let i = 0; i < fx.patients; i++) {
    // Newer medicines turn up a little more often, so the formulary feels alive.
    const med = rng() < 0.4 ? pick(pool.filter(m => m.tier === Math.max(...pool.map(x => x.tier)))) : pick(pool);
    let choices = [];
    if (mode === 1) choices = shuffled([med.cls, ...shuffled(kinds.filter(k => k !== med.cls)).slice(0, 2)]);
    if (mode === 2) {
      const others = shuffled(pool.filter(m => m.cls !== med.cls && m.use !== med.use)).slice(0, 2).map(m => m.id);
      choices = shuffled([med.id, ...others]);
    }
    const tier = slipTier(reach);
    const name = tier ? pick(REACH[tier].buyers) : pick(NAMES);
    queue.push({ name, tier, need: slipDoses(fx.doses, tier), pay: slipPay(med, tier), med: med.id, cls: med.cls, got: 0, known: mode === 0, firstTry: true, choices, wrong: [], done: false });
  }
  const band = focusBand(S.focus);
  const moves = Math.max(8, fx.moves + band.moves);
  shift = { fx, band, reach, moves, refreshes: band.refreshes, mode, kinds, queue, slots: Array(fx.slots).fill(null), served: 0, movesLeft: moves, coins: 0, health: 0, tidy: 0, toOrder: 0, over: false };
  fillSlots();
  grid = createBoard(ROWS, COLS, kinds.length, rng, fx.crates + band.crates);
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
    const cls = shift.kinds[k];
    for (const p of active()) {
      if (!p.known || p.cls !== cls || left <= 0) continue;
      const take = Math.min(left, p.need - p.got);
      p.got += take; left -= take;
    }
    if (left > 0 && S.order && S.order.cls === cls && S.order.got < S.order.need) {
      const take = Math.min(left, S.order.need - S.order.got);
      S.order.got += take; shift.toOrder += take; left -= take;
    }
    shift.tidy += left;
  }
}
function settle(p) {
  const med = MED[p.med], fx = shift.fx, bonus = 1 + 0.25 * shift.mode;
  p.done = true; shift.served++;
  shift.coins += Math.round(p.pay * fx.coinMult * fx.evidenceMult * bonus);
  shift.health += medHealth(med) * (1 + 2 * p.tier) * fx.healthMult * bonus * (shift.mode > 0 && p.firstTry ? 1.25 : 1);
  S.seenMeds[p.med] = 1;
  mood = 'happy';
}
function choose(slot, val) {
  const p = shift.slots[slot];
  if (!p || p.known) return;
  const med = MED[p.med];
  const right = shift.mode === 1 ? val === p.cls : val === p.med;
  if (right) {
    p.known = true;
    toast(shift.mode === 1 ? `${med.name} sits in ${CLASS[p.cls].name}. ${med.why}` : `${med.name}, for ${med.use}. ${med.why}`, 3600);
  } else {
    p.firstTry = false; p.wrong.push(val);
    if (shift.mode === 1) toast(`Not ${CLASS[val].name}. Think about what ${med.name} is for.`, 3200);
    else toast(`${MED[val].name} is for ${MED[val].use}.`, 3200);
  }
  renderDesk();
}

function endShift() {
  shift.over = true;
  const waiting = active().length + shift.queue.length;
  const spare = Math.round((shift.movesLeft + shift.tidy / 6) * SPARE_MOVE * scaleOf(shift.reach));
  let coins = shift.coins + spare, orderLine = '';
  if (S.order && S.order.got >= S.order.need) {
    coins += S.order.pay;
    orderLine = `<div class="boardfx"><b>Order shipped.</b> ${S.order.need} pallets of ${esc(CLASS[S.order.cls].name)} for ${esc(S.order.buyer)}: +${gbp(S.order.pay)}.</div>`;
    S.order = null;
  } else if (S.order && shift.toOrder) {
    orderLine = `<div class="boardfx">${shift.toOrder} spare tiles went to the order for ${esc(S.order.buyer)} (${S.order.got} of ${S.order.need}).</div>`;
  }
  S.shifts++;
  tire();
  if (shift.fx.committee) S.caseReady = true;
  gain({ coins, health: shift.health });
  const lesson = waiting > 0
    ? `${waiting} ${waiting === 1 ? 'patient was' : 'patients were'} still waiting at closing time. The <b>logistics hub</b> brings more moves, and the <b>school</b> lets you serve more at once.`
    : `Everyone was served, with ${shift.movesLeft} moves to spare. The <b>teaching pharmacy</b> brings more patients to your counter.`;
  const el = sheet(`
    <span class="eyebrow">Shift ${S.shifts} closed</span>
    <h2>${shift.served} ${shift.served === 1 ? 'patient' : 'patients'} served</h2>
    <div class="perday">
      <div><b class="num">+${shift.health.toFixed(1)}</b>healthy years</div>
      <div><b class="num">+${gbp(coins)}</b>earned${spare ? `, ${gbp(spare)} of it from a tidy shelf` : ''}</div>
    </div>
    ${orderLine}
    <div class="boardfx">${lesson}</div>
    ${shift.fx.committee ? '<p class="muted">The committee has a question for you.</p>' : ''}
    <div class="row" style="flex-wrap:wrap">
      <button class="btn" id="again" style="flex:1">Next shift</button>
      <button class="btn ghost" id="toTown" style="flex:1">${shift.fx.committee ? 'Committee' : 'Build on campus'}</button>
    </div>`, { closable: false });
  el.querySelector('#again').onclick = () => { closeSheet(); newShift(); };
  el.querySelector('#toTown').onclick = () => { closeSheet(); newShift(); nav(shift.fx.committee ? 'committee' : 'town'); };
}

/* ---------- desk (patients) ---------- */
// A buyer's name on a narrow slip: drop the leading article, start with a capital.
const slipName = n => { const t = n.replace(/^(the|a|an) /, ''); return t[0].toUpperCase() + t.slice(1); };
function slipHtml(p, slot) {
  if (!p) return `<div class="slip empty">${shift.queue.length ? 'Next, please' : 'No one waiting'}</div>`;
  const med = MED[p.med], c = CLASS[p.cls];
  const line = p.tier
    ? (shift.mode === 2 ? `${packs(REACH[p.tier].packs)} packs of a medicine for ${med.use}.` : `${packs(REACH[p.tier].packs)} packs of ${med.name}.`)
    : (shift.mode === 2 ? `“It’s for ${med.use}.”` : `“${med.name}, please.”`);
  const r = REACH[p.tier], lot = `<div class="lot"><span class="buyer t${p.tier}">${esc(r.badge)}</span><span class="num">${gbp(p.pay * shift.fx.coinMult * shift.fx.evidenceMult * (1 + 0.25 * shift.mode))}</span></div>`;
  let body;
  if (p.known) {
    body = `<div class="need">${classIcon(c)}<span>${esc(shift.mode === 2 ? med.name : c.name)}</span></div><div class="pips" style="--pc:${c.col}">${Array.from({ length: p.need }, (_, i) => `<i class="${i < p.got ? 'on' : ''}"></i>`).join('')}</div>`;
  } else if (shift.mode === 1) {
    body = `<div class="choices">${p.choices.map(id => `<button data-slot="${slot}" data-val="${id}" ${p.wrong.includes(id) ? 'disabled' : ''}>${classIcon(CLASS[id])}${esc(CLASS[id].name)}</button>`).join('')}</div>`;
  } else {
    body = `<div class="choices">${p.choices.map(id => `<button data-slot="${slot}" data-val="${id}" ${p.wrong.includes(id) ? 'disabled' : ''}>${esc(MED[id].name)}</button>`).join('')}</div>`;
  }
  return `<div class="slip ${p.done ? 'done' : ''} t${p.tier}"><div class="nm"><span title="${esc(p.name)}">${esc(slipName(p.name))}</span><span class="rx">Rx</span></div>${lot}<div class="say">${esc(line)}</div>${body}</div>`;
}
function renderOrder() {
  const o = S.order, el = $('order');
  if (!o) { el.hidden = true; return; }
  const c = CLASS[o.cls];
  el.hidden = false;
  el.innerHTML = `<span class="ic">${classIcon(c)}</span><span class="txt"><b>Plant contract</b> for ${esc(o.buyer)}: ${o.need} pallets of ${esc(c.name)}<span class="bar"><i style="width:${Math.min(100, 100 * o.got / o.need)}%;background:${c.col}"></i></span></span><span class="num pay">${o.got}/${o.need}<br><small>${gbp(o.pay)}</small></span>`;
}
function renderDesk() {
  $('slips').style.gridTemplateColumns = `repeat(${shift.slots.length}, minmax(0, 1fr))`;
  $('slips').parentElement.classList.toggle('three', shift.slots.length > 2);
  $('slips').innerHTML = shift.slots.map(slipHtml).join('');
  $('deskWho').innerHTML = avatar(S.wear, 108, mood, true);
  $('waiting').textContent = shift.queue.length ? `${shift.queue.length} more waiting outside` : 'Last patients of the day';
  requestAnimationFrame(size); // the desk may have changed height
  renderOrder();
}
function renderBar() {
  $('movesLeft').textContent = shift.movesLeft;
  $('shiftTitle').textContent = `Shift ${S.shifts + 1}`;
  $('legend').innerHTML = shift.kinds.map(k => `<span>${classIcon(CLASS[k])}${esc(CLASS[k].name)}</span>`).join('');
}
function renderModes() {
  const rank = rankOf(stagesBuilt(S.levels)).ix;
  $('modes').innerHTML = MODES.map(m => {
    const locked = rank < m.rank;
    return `<button data-mode="${m.id}" class="${shift.mode === m.id ? 'on' : ''}" ${locked ? 'disabled' : ''} title="${esc(m.hint)}">${locked ? ICON.lock : ''}${m.name}</button>`;
  }).join('');
}
function renderFocus() {
  if (!shift) return;
  const now = focusBand(S.focus), b = shift.band;
  $('focusRow').innerHTML = `<span class="fchip ${b.id}"><b>Focus ${Math.round(S.focus)}</b> · ${esc(b.name)}: ${esc(bandText(b))}</span>
    <button class="btn small ghost" id="refresh" ${shift.refreshes > 0 && !shift.over ? '' : 'disabled'}>Refresh shelf${shift.refreshes ? ` (${shift.refreshes})` : ''}</button>
    ${now.id !== b.id ? '<span class="muted">Her new focus counts from the next shift.</span>' : ''}
    ${b.id === 'tired' || b.id === 'drained' ? '<button class="btn small" id="goJog">Go for a jog</button>' : ''}
    <button class="btn small ghost tipbtn" id="tips" aria-label="How the shelf works">?</button>`;
}
function refreshShelf() {
  if (busy || !shift || shift.over || shift.refreshes <= 0) return;
  shift.refreshes--;
  reshuffle(grid, shift.kinds.length, rng);
  toast('Fresh shelf. Her focus found a better layout.');
  draw(); armHint(); renderFocus();
}
function renderAll() { renderBar(); renderModes(); renderDesk(); renderFocus(); }

/* ---------- drawing ---------- */
function size() {
  const wrap = cv && cv.parentElement;
  if (!wrap || !wrap.clientWidth) return;
  // The counter fills the screen without scrolling: the shelf takes whatever
  // room the slips leave, as a square, never wider than the column.
  const h = wrap.clientHeight > 120 ? wrap.clientHeight : Infinity;
  const side = Math.min(430, wrap.clientWidth, h);
  CELL = Math.max(22, Math.floor(side / Math.max(COLS, ROWS)));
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
    case 'heart': cx.moveTo(x, y + h * .85); cx.bezierCurveTo(x - h * 1.25, y, x - h * .7, y - h * 1.05, x, y - h * .4); cx.bezierCurveTo(x + h * .7, y - h * 1.05, x + h * 1.25, y, x, y + h * .85); break;
    case 'star': for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? h * .45 : h * .92; const px = x + Math.cos(a) * rr2, py = y + Math.sin(a) * rr2 + h * .06; i ? cx.lineTo(px, py) : cx.moveTo(px, py); } cx.closePath(); break;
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
  const m = CLASS[shift.kinds[t.k]];
  if (t.s) { cx.shadowColor = '#fff'; cx.shadowBlur = 10; }
  shapePath(m.shape, x, y, h); cx.fillStyle = m.col; cx.fill();
  cx.shadowBlur = 0;
  cx.strokeStyle = t.s ? '#fff' : 'rgba(255,255,255,.5)'; cx.lineWidth = t.s ? 2.5 : 1.5; cx.stroke();
  cx.save(); shapePath(m.shape, x, y, h); cx.clip();
  cx.fillStyle = 'rgba(255,255,255,.16)'; cx.beginPath(); cx.ellipse(x - h * .2, y - h * .55, h * .9, h * .5, -.3, 0, Math.PI * 2); cx.fill();
  cx.restore();
  cx.fillStyle = '#fff'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  const dy = m.shape === 'tri' || m.shape === 'drop' ? h * .2 : m.shape === 'heart' ? -h * .05 : 0;
  if (!t.s) { cx.font = `700 ${Math.round(h * .72)}px system-ui,sans-serif`; cx.fillText(m.id, x, y + 1 + dy); }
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
    cx.fillStyle = (r + c) % 2 ? '#3E5558' : '#384D50';
    rr(c * CELL + 2, r * CELL + 2, CELL - 4, CELL - 4, 9); cx.fill();
  }
  const ring = (cell, col, grow = 0) => { cx.strokeStyle = col; cx.lineWidth = 2.5; rr(cell.c * CELL + 3 - grow, cell.r * CELL + 3 - grow, CELL - 6 + grow * 2, CELL - 6 + grow * 2, 9); cx.stroke(); };
  if (sel) ring(sel, '#F7CBC3');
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
  if (!shift || !shift.band.hintDelay) return; // too tired for hints
  hintTimer = setTimeout(() => {
    if (busy || !shift || shift.over) return;
    hint = findMove(grid);
    const loop = () => { if (!hint) return; draw(); requestAnimationFrame(loop); };
    if (hint && !reducedMotion()) loop(); else draw();
  }, shift.band.hintDelay);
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
  while ((res = step(grid, shift.kinds.length, rng, moved))) {
    moved = [];
    ghosts = res.cleared.map(g => ({ ...g, a: 1, sc: 1 }));
    grid.flat().forEach(t => { t.oy = -t.fall; });
    giveDoses(res.counts); renderDesk();
    await tween(170, k => ghosts.forEach(g => { g.a = 1 - k; g.sc = 1 - .5 * k; }));
    ghosts = [];
    await tween(230, k => grid.flat().forEach(t => { t.oy = -t.fall * (1 - ease(k)); }));
    grid.flat().forEach(t => { t.oy = 0; t.fall = 0; });
  }
  const finished = active().filter(p => p.got >= shift.fx.doses);
  if (finished.length) {
    finished.forEach(settle); renderDesk();
    await sleep(reducedMotion() ? 200 : 800);
    fillSlots(); mood = 'idle'; renderDesk();
  }
  if (!active().length || shift.movesLeft <= 0) { busy = false; draw(); endShift(); return; }
  if (!findMove(grid)) { toast('No moves left on the shelf. Restocking.'); reshuffle(grid, shift.kinds.length, rng); }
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
    <div class="shiftbar"><div class="st"><h2 id="shiftTitle">Shift</h2><small id="waiting"></small></div><div class="moves" aria-label="Moves left"><span style="width:18px;height:18px;display:block">${ICON.moves}</span><b class="num" id="movesLeft">0</b><span class="muted">moves</span></div></div>
    <div class="modes seg" id="modes" aria-label="Practice level"></div>
    <div class="order" id="order" hidden></div>
    <div class="desk"><div class="who" id="deskWho"></div><div class="slips" id="slips"></div></div>
    <div class="boardwrap" id="boardWrap"><canvas id="board" aria-label="Medicine shelf, coloured by formulary class. Swipe a tile into its neighbour to line up three."></canvas></div>
    <div class="legend shelf" id="legend"></div>
    <div class="focusrow" id="focusRow"></div>`;
  cv = $('board'); cx = cv.getContext('2d');
  wireBoard();
  $('focusRow').addEventListener('click', e => {
    if (e.target.closest('#refresh')) refreshShelf();
    if (e.target.closest('#goJog')) nav('jog');
    if (e.target.closest('#tips')) {
      const el = sheet(`<span class="eyebrow">The shelf</span><h2>Line up three of a class</h2>
        <div class="steps">
          <div><i>3</i><span>Three in a row fill doses for every patient waiting on that class.</span></div>
          <div><i>4</i><span>Four in a row leave a <b>strip</b> that clears its whole line.</span></div>
          <div><i>5</i><span>Five leave a <b>jar</b> that clears every tile of one class.</span></div>
          <div><i>+</i><span>Spare tiles of a class go to the plant contract, if there is one. Crates clear when a match lands beside them.</span></div>
        </div>
        <div class="legend shelf" style="flex-wrap:wrap">${shift.kinds.map(k => `<span>${classIcon(CLASS[k])}${esc(CLASS[k].name)}</span>`).join('')}</div>
        <button class="btn" id="tipsOk">Back to the counter</button>`);
      el.querySelector('#tipsOk').onclick = closeSheet;
    }
  });
  $('slips').addEventListener('click', e => {
    const ch = e.target.closest('[data-val]');
    if (ch) choose(+ch.dataset.slot, ch.dataset.val);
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
    else if ((what === 'upgrade' || what === 'rank') && shift && shift.movesLeft === shift.moves && !busy) newShift();
    else if (what === 'focus' || what === 'gain') renderFocus();
  });
  newShift();
  return { show: () => { size(); armHint(); } };
}
