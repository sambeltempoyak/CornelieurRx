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
import { macaron, giftBox, cellArt, letterStyle, seal, SKINS, flower, leaf, butterfly, bow, asUrl, SHELL } from '../ui/sugar.js';
import { eventFor } from '../content/events.js';
import { hallUrl } from '../ui/hall-art.js';

const ROWS = 7, COLS = 7, KINDS = 5;
const rng = Math.random;
const pick = arr => arr[Math.floor(rng() * arr.length)];
const shuffled = arr => arr.map(v => [rng(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const sleep = ms => new Promise(r => setTimeout(r, ms));

let cv, cx, CELL = 46, grid = null, shift = null, busy = false, sel = null, ghosts = [], hint = null, hintTimer = 0, mood = 'idle', nav = null;

// A class as a small macaron, for slips and the contract.
let skin = 'macaron';
const look = () => SKINS[skin].look;
const chip = c => macaron(c.id, c.shape, null, true, look());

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
  $('scr-counter').classList.remove('closed');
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
  $('scr-counter').classList.add('closed'); // the box steps aside: the hall and its tree are seen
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
    body = `<div class="need">${chip(c)}<span>${esc(shift.mode === 2 ? med.name : c.name)}</span></div><div class="pips" style="--pc:${SHELL[c.id].shell};--pd:${SHELL[c.id].dark}">${Array.from({ length: p.need }, (_, i) => `<i class="${i < p.got ? 'on' : ''}"></i>`).join('')}</div>`;
  } else if (shift.mode === 1) {
    body = `<div class="choices">${p.choices.map(id => `<button data-slot="${slot}" data-val="${id}" ${p.wrong.includes(id) ? 'disabled' : ''}>${chip(CLASS[id])}${esc(CLASS[id].name)}</button>`).join('')}</div>`;
  } else {
    body = `<div class="choices">${p.choices.map(id => `<button data-slot="${slot}" data-val="${id}" ${p.wrong.includes(id) ? 'disabled' : ''}>${esc(MED[id].name)}</button>`).join('')}</div>`;
  }
  return `<div class="slip ${p.done ? 'done' : ''} t${p.tier}"><div class="nm"><span title="${esc(p.name)}">${esc(slipName(p.name))}</span>${seal(p.tier) || '<span class="rx">Rx</span>'}</div>${lot}<div class="say">${esc(line)}</div>${body}</div>`;
}
function renderOrder() {
  const o = S.order, el = $('order');
  if (!o) { el.hidden = true; return; }
  const c = CLASS[o.cls];
  el.hidden = false;
  el.innerHTML = `<span class="ic">${chip(c)}</span><span class="txt"><b>Plant contract</b> ${o.need} pallets of ${esc(c.name)}<span class="bar"><i style="width:${Math.min(100, 100 * o.got / o.need)}%;background:${SHELL[c.id].shell}"></i></span></span><span class="num pay">${o.got}/${o.need}<br><small>${gbp(o.pay)}</small></span>`;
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
// The classes on today's shelf, as a row of pills. One lights up while a
// patient or the contract is waiting for it. A tap names it.
function renderLegend() {
  const want = new Set(active().filter(p => p.known && p.got < p.need).map(p => p.cls));
  if (S.order && S.order.got < S.order.need) want.add(S.order.cls);
  $('legend').innerHTML = shift.kinds.map(k => `<button data-cls="${k}" class="${want.has(k) ? 'want' : ''}" aria-label="${esc(CLASS[k].name)}${want.has(k) ? ', asked for now' : ''}">${chip(CLASS[k])}</button>`).join('');
}
function renderEvent() {
  const ev = eventFor(S.shifts);
  $('eventStamp').innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true">${ev.art}</svg>`;
  $('eventStamp').setAttribute('aria-label', `${ev.name}. Tap for the story.`);
}
function renderDesk() {
  $('slips').style.gridTemplateColumns = `repeat(${shift.slots.length}, minmax(0, 1fr))`;
  $('slips').parentElement.classList.toggle('three', shift.slots.length > 2);
  $('slips').innerHTML = shift.slots.map(slipHtml).join('');
  renderWho();
  $('waiting').textContent = shift.queue.length ? `${shift.queue.length} more waiting` : 'Last patients today';
  requestAnimationFrame(size); // the desk may have changed height
  renderOrder(); renderLegend();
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
function rattle() {
  if (!reducedMotion()) document.querySelector('.mbox').animate([0, -5, 5, -3, 3, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: 340 });
}
// Matched macarons hop out of the box to the slip (or the contract) that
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
  const b = cv.getBoundingClientRect(), app = $('app').getBoundingClientRect(), sent = {}, k = b.width / (CELL * COLS) || 1;
  cleared.forEach(g => {
    if (!to[g.k] || (sent[g.k] = (sent[g.k] || 0) + 1) > 5) return;
    const end = to[g.k](), pic = tileSprite({ k: g.k }); if (!end || !pic) return;
    const e = end.getBoundingClientRect(), m = document.createElement('canvas');
    m.width = pic.width; m.height = pic.height; m.getContext('2d').drawImage(pic, 0, 0);
    m.className = 'hopper'; m.style.width = m.style.height = CELL + 'px';
    const x0 = (b.left - app.left) / k + g.c * CELL, y0 = (b.top - app.top) / k + g.r * CELL;
    const x1 = (e.left - app.left + e.width / 2) / k - CELL / 2, y1 = (e.top - app.top + e.height / 2) / k - CELL / 2;
    $('app').append(m);
    m.animate([
      { transform: `translate(${x0}px,${y0}px) scale(1)` },
      { transform: `translate(${x0 * .55 + x1 * .45}px,${Math.min(y0, y1) - 26}px) scale(1.12)`, offset: .45 },
      { transform: `translate(${x1}px,${y1}px) scale(.5)`, opacity: .9 },
    ], { duration: 520, delay: (sent[g.k] - 1) * 55, easing: 'ease-in-out', fill: 'backwards' }).finished.catch(() => {}).then(() => m.remove());
  });
}
function renderAll() { renderBar(); renderDesk(); renderFocus(); renderEvent(); }

/* ---------- drawing ---------- */
function size() {
  const wrap = cv && $('boardWrap');
  if (!wrap || !wrap.clientWidth) return;
  // The counter fills the screen without scrolling: the shelf takes whatever
  // room the slips leave, as a square, never wider than the column.
  const h = wrap.clientHeight > 120 ? wrap.clientHeight : Infinity;
  const side = Math.min(440, wrap.clientWidth, h);
  CELL = Math.max(22, Math.floor((side - RIM) / Math.max(COLS, ROWS)));
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  cv.width = CELL * COLS * dpr; cv.height = CELL * ROWS * dpr;
  cv.style.width = CELL * COLS + 'px'; cv.style.height = CELL * ROWS + 'px';
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (bakedAt !== CELL * dpr) { bakedAt = CELL * dpr; sprites.clear(); }
  draw();
}
// Each picture is baked once at screen size into its own small canvas: an SVG
// drawn straight to the board would be re-rendered on every frame.
const RIM = 26; // the box's walls around the shelf, both sides together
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
  const lk = look();
  if (t.k === CRATE) return sprite('crate', () => giftBox(lk));
  const m = CLASS[shift.kinds[t.k]];
  return sprite(m.id + (t.s || ''), () => macaron(m.id, m.shape, t.s || null, false, lk), g => {
    if (t.s === 'jar') return;
    const L = letterStyle(m.id, m.shape, t.s || null, lk);
    g.font = `650 ${L.size}px Fraunces, Georgia, serif`; g.textAlign = 'center'; g.lineJoin = 'round';
    if (L.halo) { g.strokeStyle = L.halo; g.lineWidth = L.haloW; g.strokeText(m.id, L.x, L.y); }
    g.fillStyle = L.fill; g.fillText(m.id, L.x, L.y);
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
    const cup = sprite('cup', () => cellArt(look())); if (cup) cx.drawImage(cup, c * CELL, r * CELL, CELL, CELL);
  }
  const ring = (cell, col, grow = 0) => { cx.strokeStyle = col; cx.lineWidth = 3.5; cx.beginPath(); cx.arc((cell.c + .5) * CELL, (cell.r + .5) * CELL, CELL * .46 + grow, 0, Math.PI * 2); cx.stroke(); };
  if (sel) ring(sel, SKINS[skin].sel);
  if (hint) { const g = Math.sin(performance.now() / 260) * 1.5; hint.forEach(h => ring(h, SKINS[skin].hint, g)); }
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
  if (!active().length || shift.movesLeft <= 0) { busy = false; draw(); endShift(); return; }
  if (!findMove(grid)) { toast('No moves left on the shelf. Restocking.'); reshuffle(grid, shift.kinds.length, rng); }
  busy = false; draw(); armHint();
}

/* ---------- input ---------- */
let down = null;
function cellAt(e) {
  // k: how much the page is scaled on screen (1 in the game itself)
  const r = cv.getBoundingClientRect(), k = r.width / (CELL * COLS) || 1, x = (e.clientX - r.left) / k, y = (e.clientY - r.top) / k;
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

// The board's skin: 'macaron', 'drawer' or 'blister' (SKINS in ui/sugar.js).
export function setSkin(id) {
  if (!SKINS[id]) return;
  skin = id; $('scr-counter').dataset.skin = id; S.skin = id;
  sprites.clear(); renderDesk(); draw();
}
// One way out: back to the campus. A shift already begun is given up.
function leave() {
  if (busy) return;
  if (!shift || shift.over || shift.movesLeft === shift.moves) { nav('town'); return; }
  const el = sheet(`<span class="eyebrow">Leave the counter</span><h2>Close this shift early?</h2>
    <p class="muted">What this shift has earned so far is not kept. A fresh shift waits when you come back.</p>
    <div class="row"><button class="btn ghost" id="stay" style="flex:1">Stay</button><button class="btn" id="leaveNow" style="flex:1">Leave</button></div>`);
  el.querySelector('#stay').onclick = closeSheet;
  el.querySelector('#leaveNow').onclick = () => { closeSheet(); newShift(); nav('town'); };
}

export function initCounter(navigate) {
  nav = navigate;
  $('scr-counter').innerHTML = `
    <div class="hall" aria-hidden="true"><img id="hall" alt="">${[[12, 8], [88, 6], [28, 15], [71, 12], [6, 27], [94, 24], [50, 3], [40, 21], [62, 25], [10, 60], [92, 57]].map(([x, y], i) => `<i style="left:${x}%;top:${y}%;animation-delay:${-i * .73}s"></i>`).join('')}</div>
    <button class="leave" id="leave" aria-label="Leave the shift"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.500 5.500L8 12l6.500 6.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
    <div class="lid"><svg class="sugar l" viewBox="0 0 70 50" aria-hidden="true">${leaf(26, 30, 1.2, -20)}${leaf(18, 20, 1, -80)}${leaf(12, 36, 1, 60)}${flower(16, 27, 11, '#F7B9C2')}${flower(34, 36, 7, '#FFF6EE')}${flower(30, 17, 6, '#C9B6EA')}</svg>
      <h1>Cornelieur <i>Rx</i></h1><small id="lidRank"></small>
      <svg class="sugar r" viewBox="0 0 70 50" aria-hidden="true">${leaf(46, 34, 1.1, 190)}${flower(56, 34, 9, '#FBD9A6')}${butterfly(42, 20, .95, 16, '#F7BCCB', '#FFF0CE')}</svg></div>
    <div class="tray">
      <div class="plate st"><button class="stamp" id="eventStamp"></button><div><h2 id="shiftTitle">Shift</h2><small id="waiting"></small></div></div>
      <div class="plate purse"><span title="Healthy years gained">${ICON.health}<b class="num" id="purseHealth">0</b></span><span title="Money">${ICON.coin}<b class="num" id="purseCoins">0</b></span></div>
      <div class="watch" aria-label="Moves left"><b class="num" id="movesLeft">0</b><small>moves</small></div>
    </div>
    <div class="formulary" id="legend" role="group" aria-label="On the shelf today"></div>
    <div class="order" id="order" hidden></div>
    <div class="boardwrap" id="boardWrap"><div class="mbox"><canvas id="board" aria-label="Medicine shelf, coloured by formulary class. Swipe a tile into its neighbour to line up three."></canvas><svg class="charm bow" viewBox="-30 -16 60 50" aria-hidden="true">${bow(0, 0, 1, '#F4BFC0')}</svg><svg class="charm pull" viewBox="0 0 96 30" aria-hidden="true"><rect x="8" y="3" width="80" height="12" rx="3" fill="#E9CE96" stroke="#B48F4E" stroke-width="1"/><path d="M18 9C18 30 78 30 78 9" fill="none" stroke="#A8823F" stroke-width="6" stroke-linecap="round"/><path d="M18 8C18 28 78 28 78 8" fill="none" stroke="#E6C785" stroke-width="4.500" stroke-linecap="round"/><circle cx="18" cy="9" r="2.200" fill="#A8823F"/><circle cx="78" cy="9" r="2.200" fill="#A8823F"/></svg></div></div>
    <div class="desk"><div class="booth"><div class="who" id="deskWho"></div><div class="top-slab"></div><div class="front"><span>Pharmacist</span></div></div><div class="slips" id="slips"></div></div>
    <div class="focusrow" id="focusRow"></div>`;
  setHall('day'); // always the pale morning hall: the board is where the colour is
  skin = SKINS[S.skin] ? S.skin : 'macaron'; $('scr-counter').dataset.skin = skin;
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
  $('leave').onclick = leave;
  $('legend').addEventListener('click', e => {
    const b = e.target.closest('[data-cls]'); if (!b) return;
    const c = CLASS[b.dataset.cls], n = MEDS.filter(m => m.cls === c.id && shift.fx.meds.includes(m.id)).slice(0, 3).map(m => m.name);
    toast(`${c.id} · ${c.name}${n.length ? `: ${n.join(', ')}` : ''}`, 3200);
  });
  $('eventStamp').onclick = () => {
    const ev = eventFor(S.shifts);
    const el = sheet(`<span class="eyebrow">Outside today</span><h2>${esc(ev.name)}</h2>
      <div class="eventart"><svg viewBox="0 0 40 40" aria-hidden="true">${ev.art}</svg></div>
      <p>${esc(ev.line)}</p><button class="btn" id="evOk">Back to the counter</button>`);
    el.querySelector('#evOk').onclick = closeSheet;
  };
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
