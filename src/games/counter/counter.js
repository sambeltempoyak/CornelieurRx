/* GAME 1 · THE COUNTER (match-3). The shelf is the supply chain made
   visible: tile frequency follows each medicine's stock, unlisted
   medicines never appear, and each course dispensed is paid from the town
   health fund at today's price (brand, negotiated or generic). */
import { $, esc, fmt, toast, modal, closeModal, sourceLink } from '../../ui/ui.js';
import { MEDICINES, CONDITIONS, HAZARDS, NAMES } from '../../data/content.js';
import { COLS, ROWS, makeBoard, findMatches, hasMove, swap, adjacent, collapse, countKinds, longestRun } from './board.js';
import { avatarSVG } from '../../avatar/avatar.js';
import * as sim from '../../econ/sim.js';
import { levers, coursePrice } from '../../econ/effects.js';

const TIERS = ['Calm', 'Names', 'Symptoms', 'History'];
const TIER_HINT = [
  'Colours and names. Nothing to lose.',
  'The condition shows instead of the medicine.',
  'Symptoms only: choose the medicine first, then dispense.',
  'One patient has a history. Choose with care.',
];

let G, cv, cx, CELL = 46, grid = null, sel = null, busy = false, down = null;
let kinds = [];   // med ids active on the shelf this shift
let shift = null;

const medOf = id => MEDICINES.find(m => m.id === id);
const weights = () => sim.spawnWeights(G.S, kinds);

export function initCounter(game) {
  G = game;
  cv = $('board'); cx = cv.getContext('2d');
  cv.addEventListener('pointerdown', onDown);
  cv.addEventListener('pointerup', onUp);
  renderTiers();
  newShift();
}

export function showCounter() { sizeBoard(); renderPatient(); $('dollCounter').innerHTML = avatarSVG(G.S.wear, { height: 112 }); }

/* ---------- shifts & patients ---------- */
function makePatient(i) {
  const S = G.S, tier = S.tier;
  let cond = CONDITIONS[G.rng.weighted(sim.conditionWeights(S))], hazard = null;
  if (tier >= 3 && i === 1) { hazard = G.rng.pick(HAZARDS); cond = CONDITIONS.find(c => c.id === hazard.ask); }
  const need = hazard ? hazard.use : cond.med;
  return { name: G.rng.pick(NAMES), cond, hazard, need, got: 0, n: tier === 0 ? 6 : 8, hit: false, chosen: tier < 2 };
}

function newShift() {
  kinds = MEDICINES.filter(m => G.S.meds[m.id].listed).map(m => m.id);
  shift = { patients: [0, 1, 2, 3].map(makePatient), i: 0, moves: 0, pay: 0, cost: 0, health: 0 };
  grid = makeBoard(G.rng, weights());
  renderPatient(); draw();
}
const cur = () => shift && shift.patients[shift.i];

function choose(medId) {
  const p = cur();
  if (medId === p.need) { p.chosen = true; renderPatient(); return; }
  const m = medOf(medId);
  if (p.hazard && medId === p.hazard.avoid) { p.hit = true; toast('Careful: ' + p.hazard.lesson, 4200); }
  else toast(`Not quite. ${m.why}`, 3600);
  p.tried = (p.tried || []).concat(medId);
  renderPatient();
}

function applyDoses(counts, run) {
  const p = cur(); if (!p || !p.chosen) return;
  const k = kinds.indexOf(p.need);
  if (counts[k]) {
    const bonus = run >= 4 ? 2 : 0;
    if (bonus) toast('Blister pack: +2 doses');
    p.got = Math.min(p.n, p.got + counts[k] + bonus);
  }
  renderPatient();
}

function checkPatient() {
  const p = cur(); if (!p || p.got < p.n) return;
  const S = G.S, m = medOf(p.need);
  const r = sim.treatPatient(S, p.need, { hazard: !!p.hazard, hit: p.hit, tier: S.tier });
  shift.pay += r.pay; shift.cost += r.cost; shift.health += r.health;
  G.commit();
  const L = levers(S);
  let extra = '';
  if (p.hazard) extra = p.hit ? `<div class="why"><b>Hazard noticed late.</b> ${esc(p.hazard.lesson)}</div>` : `<div class="why"><b>Hazard avoided, bonus.</b> ${esc(p.hazard.lesson)}</div>`;
  modal(`<div class="muted">${esc(p.name)} is on the mend${L.reach > 1 ? ` · stands for ×${fmt(L.reach)} people` : ''}</div>
    <h2>${esc(m.name)} <span class="tag">${esc(m.group)}</span></h2>
    <div class="why">“${esc(m.why)}”</div>${extra}
    <div class="ledger"><span>Her pay <b>+${fmt(r.pay)}</b></span><span>Health fund <b>−${r.cost.toFixed(1)}</b></span><span>Town health <b>+${fmt(r.health)}</b></span></div>
    <div class="row end"><button class="btn" id="nextP">Next patient</button></div>`);
  $('nextP').onclick = () => { closeModal(); shift.i++; if (shift.i >= shift.patients.length) endShift(); else { renderPatient(); draw(); } };
}

function endShift() {
  const S = G.S; S.shifts++;
  const events = sim.advanceDay(S, G.rng);
  G.commit();
  const evHtml = events.length
    ? events.map(e => `<div class="why ev-${e.type}">${esc(e.text)} ${sourceLink(e.source)}</div>`).join('')
    : '<p class="muted">A quiet day in town.</p>';
  modal(`<h2>Shift done · day ${S.day}</h2>
    <p>Four patients helped in ${shift.moves} moves.</p>
    <div class="ledger"><span>Her pay <b>+${fmt(shift.pay)}</b></span><span>Medicines from the fund <b>−${fmt(shift.cost)}</b></span><span>Capitation <b>+${sim.SHIFT_GRANT}</b></span></div>
    <h3>Overnight in town</h3>${evHtml}
    <div class="row end"><button class="btn ghost" id="toCampus">Campus</button><button class="btn" id="again">Next shift</button></div>`);
  $('again').onclick = () => { closeModal(); newShift(); };
  $('toCampus').onclick = () => { closeModal(); newShift(); G.go('campus'); };
}

/* ---------- rendering ---------- */
function renderTiers() {
  $('tiers').innerHTML = TIERS.map((n, i) => `<button class="${G.S.tier === i ? 'on' : ''}" data-t="${i}">${i} · ${n}</button>`).join('');
  $('tiers').querySelectorAll('button').forEach(b => b.onclick = () => { G.S.tier = +b.dataset.t; G.commit(); renderTiers(); newShift(); toast(TIER_HINT[G.S.tier]); });
}

function medIcon(m, size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 18 18"><circle cx="9" cy="9" r="7" fill="${m.col}"/><text x="9" y="12.5" font-size="9" text-anchor="middle" fill="#fff" font-family="system-ui" font-weight="600">${m.letter}</text></svg>`;
}

function renderPatient() {
  const p = cur(); if (!p) return;
  const S = G.S, m = medOf(p.need), t = S.tier, st = S.meds[p.need];
  let ask;
  if (t === 0) ask = `I need some <b>${esc(m.name)}</b>, please.`;
  else if (t === 1) ask = `It’s my <b>${esc(p.cond.name.toLowerCase())}</b>.`;
  else ask = `“${esc(p.cond.say)}”`;

  let body;
  if (!p.chosen) {
    if (!p.options) {
      const opts = new Set([p.need]);
      if (p.hazard) opts.add(p.hazard.avoid);
      const others = kinds.filter(k => !opts.has(k));
      while (opts.size < 3 && others.length) opts.add(others.splice(G.rng.int(others.length), 1)[0]);
      p.options = [...opts].sort();
    }
    body = `<div class="choose">${p.options.map(id => { const mm = medOf(id); const tried = (p.tried || []).includes(id);
      return `<button class="btn small ghost" data-c="${id}" ${tried ? 'disabled' : ''}>${medIcon(mm, 14)} ${esc(mm.name)}</button>`; }).join('')}</div>`;
  } else {
    body = `<div class="need">${medIcon(m)}<span>${esc(m.name)}</span><span class="muted">${coursePrice(S, p.need).toFixed(1)} from the fund</span><span style="margin-left:auto">${p.got}/${p.n}</span></div>
      <div class="bar"><div style="width:${100 * p.got / p.n}%"></div></div>`;
  }
  const short = st.stock < 0.5 ? `<div class="hist short">${esc(m.name)} is short today: fewer on the shelf.</div>` : '';
  $('patient').innerHTML = `<div class="who"><span>${esc(p.name)}${levers(S).reach > 1 ? ' · ×' + fmt(levers(S).reach) + ' people' : ''}</span><span>${TIERS[t]}</span></div>
    <div class="say">${ask}</div>${p.hazard && t >= 3 ? `<div class="hist">${esc(p.hazard.hist)}</div>` : ''}${p.chosen ? short : ''}
    ${body}
    <div class="queue">${shift.patients.map((_, i) => `<span class="${i < shift.i ? 'done' : i === shift.i ? 'cur' : ''}"></span>`).join('')}</div>`;
  $('patient').querySelectorAll('[data-c]').forEach(b => b.onclick = () => choose(b.dataset.c));
  $('shiftLbl').textContent = `Day ${S.day + 1} · ${shift.moves} moves`;
}

function sizeBoard() {
  const w = Math.min(400, cv.parentElement.clientWidth - 4);
  CELL = Math.floor(w / COLS); const dpr = window.devicePixelRatio || 1;
  cv.width = CELL * COLS * dpr; cv.height = CELL * ROWS * dpr; cv.style.width = CELL * COLS + 'px'; cv.style.height = CELL * ROWS + 'px';
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
}

function drawShape(x, y, s, k) {
  const m = medOf(kinds[k]); if (!m) return;
  cx.fillStyle = m.col; cx.strokeStyle = 'rgba(255,255,255,.55)'; cx.lineWidth = 2;
  const h = s / 2; cx.beginPath();
  switch (m.shape) {
    case 'circle': cx.arc(x, y, h * .78, 0, Math.PI * 2); break;
    case 'capsule': { const w = h * .95, hh = h * .55; cx.moveTo(x - w + hh, y - hh); cx.lineTo(x + w - hh, y - hh); cx.arc(x + w - hh, y, hh, -Math.PI / 2, Math.PI / 2); cx.lineTo(x - w + hh, y + hh); cx.arc(x - w + hh, y, hh, Math.PI / 2, Math.PI * 1.5); break; }
    case 'hex': for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; const px = x + Math.cos(a) * h * .82, py = y + Math.sin(a) * h * .82; i ? cx.lineTo(px, py) : cx.moveTo(px, py); } cx.closePath(); break;
    case 'diamond': cx.moveTo(x, y - h * .85); cx.lineTo(x + h * .75, y); cx.lineTo(x, y + h * .85); cx.lineTo(x - h * .75, y); cx.closePath(); break;
    case 'drop': cx.moveTo(x, y - h * .88); cx.bezierCurveTo(x + h * .9, y - h * .05, x + h * .6, y + h * .8, x, y + h * .8); cx.bezierCurveTo(x - h * .6, y + h * .8, x - h * .9, y - h * .05, x, y - h * .88); break;
    case 'square': { const q = h * .68; cx.roundRect ? cx.roundRect(x - q, y - q, q * 2, q * 2, 6) : cx.rect(x - q, y - q, q * 2, q * 2); break; }
    case 'tri': cx.moveTo(x, y - h * .85); cx.lineTo(x + h * .85, y + h * .65); cx.lineTo(x - h * .85, y + h * .65); cx.closePath(); break;
    case 'star': for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? h * .38 : h * .85; const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; i ? cx.lineTo(px, py) : cx.moveTo(px, py); } cx.closePath(); break;
  }
  cx.fill(); cx.stroke();
  cx.fillStyle = 'rgba(255,255,255,.92)'; cx.font = `600 ${Math.round(s * .28)}px system-ui,sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(m.letter, x, y + 1);
}

function draw() {
  if (!grid) return;
  cx.clearRect(0, 0, CELL * COLS, CELL * ROWS);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { cx.fillStyle = (r + c) % 2 ? '#3b4244' : '#363d3f'; cx.fillRect(c * CELL, r * CELL, CELL, CELL); }
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const t = grid[r][c]; if (!t) continue;
    cx.globalAlpha = t.a;
    if (sel && sel.r === r && sel.c === c) { cx.fillStyle = 'rgba(204,214,230,.35)'; cx.fillRect(c * CELL + 2, r * CELL + 2, CELL - 4, CELL - 4); }
    drawShape(c * CELL + CELL / 2, (r + t.oy) * CELL + CELL / 2, CELL * .86, t.k);
    cx.globalAlpha = 1;
  }
}

function tween(dur, step) {
  return new Promise(res => { const t0 = performance.now(); const f = now => { const k = Math.min(1, (now - t0) / dur); step(k); draw(); k < 1 ? requestAnimationFrame(f) : res(); }; requestAnimationFrame(f); });
}

async function tryMove(a, b) {
  if (busy) return; busy = true; sel = null;
  const pulse = async () => { const ta = grid[a.r][a.c], tb = grid[b.r][b.c]; await tween(90, k => { ta.a = tb.a = 1 - 0.35 * k; }); ta.a = tb.a = 1; };
  swap(grid, a, b); await pulse();
  let m = findMatches(grid);
  if (!m.size) { swap(grid, a, b); await pulse(); busy = false; draw(); return; }
  shift.moves++;
  while (m.size) {
    applyDoses(countKinds(grid, m), longestRun(grid, m));
    await tween(160, k => m.forEach(i => { grid[Math.floor(i / COLS)][i % COLS].a = 1 - k; }));
    collapse(grid, m, G.rng, weights());
    const starts = grid.flat().map(t => t.oy);
    await tween(220, k => grid.flat().forEach((t, i) => { t.oy = starts[i] * (1 - k * k * (3 - 2 * k)); }));
    grid.flat().forEach(t => { t.oy = 0; });
    m = findMatches(grid);
  }
  if (!hasMove(grid)) { toast('No moves left: restocking the shelf'); grid = makeBoard(G.rng, weights()); }
  busy = false; draw(); renderPatient(); checkPatient();
}

function cellAt(e) { const r = cv.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top; return { c: Math.floor(x / CELL), r: Math.floor(y / CELL), x, y }; }
function onDown(e) { if (busy) return; const p = cellAt(e); if (p.r < 0 || p.r >= ROWS || p.c < 0 || p.c >= COLS) return; down = p; cv.setPointerCapture(e.pointerId); }
function onUp(e) {
  if (!down || busy) { down = null; return; }
  const p = cellAt(e); const dx = p.x - down.x, dy = p.y - down.y;
  if (Math.hypot(dx, dy) > CELL * .35) {
    const b = Math.abs(dx) > Math.abs(dy) ? { r: down.r, c: down.c + Math.sign(dx) } : { r: down.r + Math.sign(dy), c: down.c };
    if (b.r >= 0 && b.r < ROWS && b.c >= 0 && b.c < COLS) tryMove({ r: down.r, c: down.c }, b);
  } else if (sel && adjacent(sel, down)) tryMove(sel, { r: down.r, c: down.c });
  else { sel = { r: down.r, c: down.c }; draw(); }
  down = null;
}

export function resizeCounter() { sizeBoard(); }
