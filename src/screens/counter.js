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
import { ICON } from '../ui/icons.js';
import { avatar } from '../ui/avatar.js';
import { macaron, giftBox, paperCup, letterDy, flower, leaf, butterfly, bow, asUrl, SHELL } from '../ui/sugar.js';
import { hallUrl } from '../ui/hall-art.js';

const ROWS = 7, COLS = 7, KINDS = 5;
const rng = Math.random;
const pick = arr => arr[Math.floor(rng() * arr.length)];
const shuffled = arr => arr.map(v => [rng(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const sleep = ms => new Promise(r => setTimeout(r, ms));

let cv, cx, CELL = 46, grid = null, shift = null, busy = false, sel = null, ghosts = [], hint = null, hintTimer = 0, mood = 'idle', nav = null;

// A class as a small macaron, for slips and the contract.
const chip = c => macaron(c.id, c.shape);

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
  renderAll(); size(); openDrawer(true); armHint();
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
  const r = REACH[p.tier], price = `<span class="num">${gbp(p.pay * shift.fx.coinMult * shift.fx.evidenceMult * (1 + 0.25 * shift.mode))}</span>`;
  let body;
  if (p.known) {
    body = `<div class="need">${chip(c)}<span>${esc(shift.mode === 2 ? med.name : c.name)}</span></div><div class="pips" style="--pc:${SHELL[c.id].shell};--pd:${SHELL[c.id].dark}">${Array.from({ length: p.need }, (_, i) => `<i class="${i < p.got ? 'on' : ''}"></i>`).join('')}</div>`;
  } else if (shift.mode === 1) {
    body = `<div class="choices">${p.choices.map(id => `<button data-slot="${slot}" data-val="${id}" ${p.wrong.includes(id) ? 'disabled' : ''}>${chip(CLASS[id])}${esc(CLASS[id].name)}</button>`).join('')}</div>`;
  } else {
    body = `<div class="choices">${p.choices.map(id => `<button data-slot="${slot}" data-val="${id}" ${p.wrong.includes(id) ? 'disabled' : ''}>${esc(MED[id].name)}</button>`).join('')}</div>`;
  }
  return `<div class="slip ${p.done ? 'done' : ''} t${p.tier}"><div class="nm"><span title="${esc(p.name)}">${p.tier ? '' : '<i class="rx">Rx</i> '}${esc(slipName(p.name))}</span>${price}</div><div class="say">${esc(line)}</div>${body}</div>`;
}
function renderOrder() {
  const o = S.order, el = $('order');
  if (!o) { el.hidden = true; return; }
  const c = CLASS[o.cls];
  el.hidden = false;
  el.innerHTML = `<span class="ic">${chip(c)}</span><span class="txt"><b>Contract: ${o.need} pallets</b> ${esc(c.name)}<span class="bar"><i style="width:${Math.min(100, 100 * o.got / o.need)}%;background:${SHELL[c.id].shell}"></i></span></span><span class="num pay">${o.got}/${o.need}<br><small>${gbp(o.pay)}</small></span>`;
}
// Her picture at the counter comes from outside the public repo (CRX_ART);
// without it the drawn placeholder stands in.
function renderWho() {
  const art = globalThis.CRX_ART && globalThis.CRX_ART.counter, el = $('deskWho');
  if (!art) el.innerHTML = avatar(S.wear, 118, mood, true);
  else if (!el.querySelector('img')) el.innerHTML = `<img src="${art}" alt="Ocha at the counter">`;
  el.classList.toggle('happy', mood === 'happy');
}
function renderPurse() {
  const h = fmt(S.health), c = gbp(S.coins);
  if ($('purseHealth').textContent !== h) $('purseHealth').textContent = h;
  if ($('purseCoins').textContent !== c) $('purseCoins').textContent = c;
}
function renderDesk() {
  $('slips').style.gridTemplateColumns = `repeat(${shift.slots.length}, minmax(0, 1fr))`;
  $('stageTop').classList.toggle('three', shift.slots.length > 2);
  $('slips').innerHTML = shift.slots.map(slipHtml).join('');
  renderWho();
  $('waiting').textContent = shift.queue.length ? `${shift.queue.length} more waiting` : 'Last patients';
  requestAnimationFrame(size); // the desk may have changed height
  renderOrder();
}
function renderBar() {
  $('movesLeft').textContent = shift.movesLeft;
  $('shiftTitle').textContent = `Shift ${S.shifts + 1}`;
  $('lidRank').textContent = `${document.querySelector('.ver')?.textContent || ''} · ${rankOf(stagesBuilt(S.levels)).name}`;
  renderPurse();
}
// Practice levels live in the help sheet, so the counter stays clear.
function modesHtml() {
  const rank = rankOf(stagesBuilt(S.levels)).ix;
  return MODES.map(m => {
    const locked = rank < m.rank;
    return `<button data-mode="${m.id}" class="${shift.mode === m.id ? 'on' : ''}" ${locked ? 'disabled' : ''} title="${esc(m.hint)}">${locked ? ICON.lock : ''}${m.name}</button>`;
  }).join('');
}
function renderFocus() {
  if (!shift) return;
  const now = focusBand(S.focus), b = shift.band;
  const low = b.id === 'tired' || b.id === 'drained', deg = -120 + 240 * Math.min(1, S.focus / 100);
  $('focusRow').innerHTML = `<span class="fchip ${b.id}"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#FFFAF3" stroke="#DDBB79" stroke-width="2.500"/><path d="M9.600 26a12 12 0 1 1 20.800 0" fill="none" stroke="#E9DCE6" stroke-width="3.500" stroke-linecap="round"/><path d="M9.600 26a12 12 0 1 1 20.800 0" fill="none" stroke="#8FBF9A" stroke-width="3.500" stroke-linecap="round" pathLength="100" stroke-dasharray="${Math.round(S.focus)} 200"/><path d="M20 21V11" stroke="#4A4660" stroke-width="2.200" stroke-linecap="round" transform="rotate(${deg} 20 21)"/><circle cx="20" cy="21" r="2.600" fill="#4A4660"/></svg><span><b>Focus ${Math.round(S.focus)}</b><small>${esc(b.name)}, ${now.id !== b.id ? 'changes next shift' : esc(bandText(b).split(',')[0])}</small></span></span>
    ${low ? '<button class="sugarbtn" id="goJog">Go for a jog</button>'
    : `<button class="sugarbtn" id="refresh" ${shift.refreshes > 0 && !shift.over ? '' : 'disabled'}><svg viewBox="-20 -18 40 34" aria-hidden="true">${butterfly(0, 0, 1, 12, '#FFFFFF', '#FBD0D6')}</svg>Refresh${shift.refreshes ? ` (${shift.refreshes})` : ''}</button>`}
    <button class="round" id="tips" aria-label="How the shelf works, and practice levels">?</button>`;
}
function refreshShelf() {
  if (busy || !shift || shift.over || shift.refreshes <= 0) return;
  shift.refreshes--;
  reshuffle(grid, shift.kinds.length, rng);
  toast('Fresh shelf. Her focus found a better layout.');
  rattle(); draw(); armHint(); renderFocus();
}
// The drawer slides out from under the counter for a shift, and back at closing.
const openDrawer = open => $('drawer').classList.toggle('shut', !open);
function rattle() {
  if (!reducedMotion()) $('drawer').animate([0, -5, 5, -3, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 340 });
}
// Matched macarons hop out of the drawer to the slip (or the contract) that
// asked for them. Called before the doses are counted, so the first patient
// still waiting on the class is the one who gets them.
function hopTargets(counts) {
  const to = {};
  for (const k of Object.keys(counts)) {
    const cls = shift.kinds[k], i = shift.slots.findIndex(p => p && !p.done && p.known && p.cls === cls && p.got < p.need);
    if (i >= 0) to[k] = () => $('slips').children[i]?.querySelector('.need svg');
    else if (S.order && S.order.cls === cls && S.order.got < S.order.need) to[k] = () => $('order').querySelector('.ic');
  }
  return to;
}
function hop(cleared, to) {
  if (reducedMotion()) return;
  const b = cv.getBoundingClientRect(), app = $('app').getBoundingClientRect(), sent = {};
  cleared.forEach(g => {
    if (!to[g.k] || (sent[g.k] = (sent[g.k] || 0) + 1) > 5) return;
    const end = to[g.k](), pic = tileSprite({ k: g.k }); if (!end || !pic) return;
    const e = end.getBoundingClientRect(), m = document.createElement('canvas');
    m.width = pic.width; m.height = pic.height; m.getContext('2d').drawImage(pic, 0, 0);
    m.className = 'hopper'; m.style.width = m.style.height = CELL + 'px';
    const x0 = b.left - app.left + g.c * CELL, y0 = b.top - app.top + g.r * CELL;
    const x1 = e.left - app.left + e.width / 2 - CELL / 2, y1 = e.top - app.top + e.height / 2 - CELL / 2;
    $('app').append(m);
    m.animate([
      { transform: `translate(${x0}px,${y0}px) scale(1)` },
      { transform: `translate(${x0 * .55 + x1 * .45}px,${Math.min(y0, y1) + (y0 - y1) * .35 - 26}px) scale(1.12)`, offset: .45 },
      { transform: `translate(${x1}px,${y1}px) scale(.5)`, opacity: .9 },
    ], { duration: 520, delay: (sent[g.k] - 1) * 55, easing: 'ease-in-out', fill: 'backwards' }).finished.catch(() => {}).then(() => m.remove());
  });
}
function renderAll() { renderBar(); renderDesk(); renderFocus(); }

/* ---------- drawing ---------- */
function size() {
  const wrap = cv && $('boardWrap');
  if (!wrap || !wrap.clientWidth) return;
  // The counter fills the screen without scrolling: the shelf takes whatever
  // room the slips leave, as a square, never wider than the column.
  const h = wrap.clientHeight > 120 ? wrap.clientHeight - WALLS.y : Infinity;
  const side = Math.min(420, wrap.clientWidth - WALLS.x, h);
  CELL = Math.max(22, Math.floor(side / Math.max(COLS, ROWS)));
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  cv.width = CELL * COLS * dpr; cv.height = CELL * ROWS * dpr;
  $('drawer').style.setProperty('--deep', CELL * ROWS + 16 + 'px');
  cv.style.width = CELL * COLS + 'px'; cv.style.height = CELL * ROWS + 'px';
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (bakedAt !== CELL * dpr) { bakedAt = CELL * dpr; sprites.clear(); }
  draw();
}
// Each picture is baked once at screen size into its own small canvas: an SVG
// drawn straight to the board would be re-rendered on every frame.
// What the drawer's walls and front take from the space around the shelf.
const WALLS = { x: 22, y: 82 };
const sprites = new Map();
let bakedAt = 0;
function sprite(key, make, after) {
  const hit = sprites.get(key);
  if (hit) return hit.ready ? hit.c : null;
  const px = Math.max(8, Math.round(bakedAt)), c = document.createElement('canvas'), rec = { c, ready: false };
  c.width = c.height = px; sprites.set(key, rec);
  const img = new Image();
  img.onload = () => {
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, px, px);
    if (after) { g.scale(px / 100, px / 100); after(g); }
    rec.ready = true; if (sprites.get(key) === rec) draw();
  };
  img.src = asUrl(make().replace('<svg ', `<svg width="${px}" height="${px}" `));
  return null;
}
function tileSprite(t) {
  if (t.k === CRATE) return sprite('crate', giftBox);
  const m = CLASS[shift.kinds[t.k]];
  return sprite(m.id + (t.s || ''), () => macaron(m.id, m.shape, t.s || null, false), g => {
    if (t.s === 'jar') return;
    g.font = `650 ${t.s ? 34 : 45}px Fraunces, Georgia, serif`; g.textAlign = 'center'; g.lineJoin = 'round';
    const x = t.s ? 50 : 47, y = (t.s ? 55 : 58) + letterDy(m.shape);
    g.strokeStyle = 'rgba(255,255,255,.72)'; g.lineWidth = 5; g.strokeText(m.id, x, y);
    g.fillStyle = SHELL[m.id].dark; g.fillText(m.id, x, y);
  });
}
function drawTile(t, x, y, sc = 1, alpha = 1) {
  const c = tileSprite(t); if (!c) return;
  const w = CELL * .94 * sc;
  cx.globalAlpha = alpha; cx.drawImage(c, x - w / 2, y - w / 2, w, w); cx.globalAlpha = 1;
}
function draw() {
  if (!cx || !grid) return;
  cx.clearRect(0, 0, CELL * COLS, CELL * ROWS);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const cup = sprite('cup', paperCup); if (cup) cx.drawImage(cup, c * CELL, r * CELL, CELL, CELL);
  }
  const ring = (cell, col, grow = 0) => { cx.strokeStyle = col; cx.lineWidth = 3.5; cx.beginPath(); cx.arc((cell.c + .5) * CELL, (cell.r + .5) * CELL, CELL * .46 + grow, 0, Math.PI * 2); cx.stroke(); };
  if (sel) ring(sel, '#D9577A');
  if (hint) { const g = Math.sin(performance.now() / 260) * 1.5; hint.forEach(h => ring(h, '#E0A93C', g)); }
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
    const to = hopTargets(res.counts);
    giveDoses(res.counts); renderDesk(); hop(res.cleared, to);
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
  if (!active().length || shift.movesLeft <= 0) { draw(); openDrawer(false); await sleep(reducedMotion() ? 0 : 750); busy = false; endShift(); return; }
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

// 'day' or 'night' (drawn), or the address of a picture.
export function setHall(what) {
  const drawn = what === 'day' || what === 'night';
  $('hall').src = drawn ? hallUrl(what) : what;
  $('scr-counter').dataset.hall = drawn ? what : 'photo';
}

export function initCounter(navigate) {
  nav = navigate;
  $('scr-counter').innerHTML = `
    <div class="hall" aria-hidden="true"><img id="hall" alt="">${[[12, 8], [88, 6], [28, 15], [71, 12], [6, 27], [94, 24], [50, 3], [40, 21], [62, 25], [10, 60], [92, 57]].map(([x, y], i) => `<i style="left:${x}%;top:${y}%;animation-delay:${-i * .73}s"></i>`).join('')}</div>
    <div class="stage-top" id="stageTop">
      <div class="who" id="deskWho"></div>
      <div class="panel">
        <div class="lid"><h1>Cornelieur <i>Rx</i></h1><small id="lidRank"></small>
          <svg class="sugar r" viewBox="0 0 70 50" aria-hidden="true">${leaf(46, 34, 1.1, 190)}${flower(56, 34, 9, '#FBD9A6')}${butterfly(42, 20, .95, 16, '#F7BCCB', '#FFF0CE')}</svg></div>
        <div class="tray">
          <div class="plate st"><h2 id="shiftTitle">Shift</h2><small id="waiting"></small></div>
          <div class="plate purse"><span title="Healthy years gained">${ICON.health}<b class="num" id="purseHealth">0</b></span><span title="Money">${ICON.coin}<b class="num" id="purseCoins">0</b></span></div>
          <div class="watch" aria-label="Moves left"><b class="num" id="movesLeft">0</b><small>moves</small></div>
        </div>
        <div class="order" id="order" hidden></div>
        <div class="slips" id="slips"></div>
      </div>
    </div>
    <div class="slab"><span>Pharmacist</span></div>
    <div class="boardwrap" id="boardWrap"><div class="drawer" id="drawer">
      <div class="well"><canvas id="board" aria-label="Medicine drawer, coloured by formulary class. Swipe a tile into its neighbour to line up three."></canvas></div>
      <div class="dfront"><div class="focusrow" id="focusRow"></div><svg class="cornerart" viewBox="0 0 44 34" aria-hidden="true">${leaf(20, 20, .9, -10)}${leaf(14, 14, .8, -80)}${flower(13, 20, 8.5, '#F7B9C2')}${flower(26, 24, 5.5, '#FFF6EE')}</svg>
        <svg class="pull" viewBox="0 0 96 26" aria-hidden="true"><rect x="6" y="2" width="84" height="9" rx="4.500" fill="#F3DBA4" stroke="#C99F55" stroke-width="1"/><path d="M14 7C14 27 82 27 82 7" fill="none" stroke="#B98B45" stroke-width="6" stroke-linecap="round"/><path d="M14 6C14 25 82 25 82 6" fill="none" stroke="#EBCB8A" stroke-width="4.500" stroke-linecap="round"/><path d="M22 14Q48 24 74 14" fill="none" stroke="#FFF6DD" stroke-width="1.500" stroke-linecap="round"/><circle cx="14" cy="6.500" r="2" fill="#B98B45"/><circle cx="82" cy="6.500" r="2" fill="#B98B45"/></svg>
        <svg class="cornerart rt" viewBox="0 0 44 34" aria-hidden="true">${leaf(24, 20, .9, 190)}${leaf(30, 14, .8, 260)}${flower(31, 20, 8.5, '#C9B6EA')}${flower(18, 24, 5.500, '#FBD9A6')}</svg></div>
    </div></div>
`;
  setHall(new Date().getHours() >= 7 && new Date().getHours() < 17 ? 'day' : 'night');
  // The letters are written in Fraunces; bake them again once it has arrived.
  if (document.fonts) document.fonts.load('650 40px Fraunces').then(() => { sprites.clear(); draw(); }).catch(() => { /* Georgia will do */ });
  cv = $('board'); cx = cv.getContext('2d');
  wireBoard();
  $('focusRow').addEventListener('click', e => {
    if (e.target.closest('#refresh')) refreshShelf();
    if (e.target.closest('#goJog')) nav('jog');
    if (e.target.closest('#tips')) {
      const el = sheet(`<span class="eyebrow">The shelf</span><h2>Line up three of a class</h2>
        <div class="steps">
          <div><i>3</i><span>Three in a row fill doses for every patient waiting on that class.</span></div>
          <div><i>4</i><span>Four in a row leave a macaron with <b>icing arrows</b> that clears its whole line.</span></div>
          <div><i>5</i><span>Five leave a <b>butterfly macaron</b> that clears every tile of one class.</span></div>
          <div><i>+</i><span>Spare tiles of a class go to the plant contract, if there is one. Tied gift boxes open when a match lands beside them.</span></div>
        </div>
        <span class="eyebrow">Practice level</span><div class="modes seg" id="modes">${modesHtml()}</div>
        <span class="eyebrow">On today’s shelf</span><div class="legend shelf">${shift.kinds.map(k => `<span>${chip(CLASS[k])}${esc(CLASS[k].name)}</span>`).join('')}</div>
        <button class="btn" id="tipsOk">Back to the counter</button>`);
      el.querySelector('#tipsOk').onclick = closeSheet;
      el.querySelector('#modes').onclick = ev => {
        const b = ev.target.closest('[data-mode]'); if (!b || busy) return;
        patch({ mode: +b.dataset.mode }); closeSheet(); newShift(); toast(MODES[S.mode].hint);
      };
    }
  });
  $('slips').addEventListener('click', e => {
    const ch = e.target.closest('[data-val]');
    if (ch) choose(+ch.dataset.slot, ch.dataset.val);
  });
  window.addEventListener('resize', size);
  on(what => {
    if (what === 'reset') newShift();
    else if (what === 'wardrobe') renderDesk();
    else if ((what === 'upgrade' || what === 'rank') && shift && shift.movesLeft === shift.moves && !busy) newShift();
    else if (what === 'focus' || what === 'gain') { renderFocus(); renderPurse(); }
    else if (what === 'tick') renderPurse();
  });
  newShift();
  return { show: () => { size(); armHint(); } };
}
