// Jog: an endless runner, in the spirit of the browser's offline dinosaur.
// Ocha jogs past her own campus. Tap (or Space) to jump over what is on the
// path and pick up coins. The longer she runs, the more focus she gains.
// Bumping into something ends the run, and everything collected is kept.
import { S, on, jogged } from '../core/store.js';
import { PILLARS } from '../content/pillars.js';
import { OUTFITS } from '../content/outfits.js';
import { focusBand, bandText, jogFocus } from '../sim/focus.js';
import { $, fmt, esc, sheet, closeSheet, reducedMotion } from '../ui/dom.js';
import { ICON } from '../ui/icons.js';

const W = 360, H = 210, GROUND = 176, OX = 64;
const COIN_VALUE = 3;
let cv, cx, dpr = 1, nav = null, raf = 0, last = 0;
let run = null; // { state, t, speed, dist, y, vy, obs, coins, got, nextObs, nextCoin, step }

const OBSTACLES = [
  { id: 'cone', w: 14, h: 24, from: 0 },
  { id: 'puddle', w: 34, h: 7, from: 0 },
  { id: 'bench', w: 38, h: 20, from: 6 },
  { id: 'cat', w: 22, h: 16, from: 12 },
  { id: 'crate', w: 24, h: 26, from: 20 },
  { id: 'scooter', w: 30, h: 30, from: 30 },
];

function fresh() {
  return { state: 'ready', t: 0, speed: 210, dist: 0, y: 0, vy: 0, obs: [], coins: [], got: 0, nextObs: 1.4, nextCoin: 0.8, step: 0, scroll: 0 };
}

/* ---------- drawing ---------- */
function skyline() {
  // Her campus in the background: one block per building, taller as it grows.
  return PILLARS.map((p, i) => ({ col: p.color, h: 16 + (S.levels[p.id] || 0) * 9, w: 26 + (i % 3) * 6, gap: 18 + (i * 7) % 15 }));
}
let SKY = [];

function drawOcha(x, groundY, airborne, step) {
  const f = OUTFITS.find(o => o.id === S.wear) || OUTFITS[0];
  const y = groundY - 46;
  const sw = airborne ? 0.6 : Math.sin(step * 2) * 0.7;
  cx.save(); cx.translate(x, y);
  cx.lineCap = 'round';
  // legs
  cx.strokeStyle = '#E3C3AA'; cx.lineWidth = 4;
  cx.beginPath(); cx.moveTo(0, 30); cx.lineTo(Math.sin(sw) * 11, 46 - Math.abs(Math.cos(sw)) * 2); cx.stroke();
  cx.beginPath(); cx.moveTo(0, 30); cx.lineTo(-Math.sin(sw) * 11, 46 - Math.abs(Math.cos(sw)) * 2); cx.stroke();
  // hair at the back
  cx.fillStyle = '#2E2A2A'; cx.beginPath(); cx.ellipse(-3, 6, 8, 10, 0.2, 0, Math.PI * 2); cx.fill();
  // body
  cx.fillStyle = f.col; cx.strokeStyle = f.trim; cx.lineWidth = 1.5;
  cx.beginPath(); cx.moveTo(-7, 14); cx.lineTo(7, 14); cx.lineTo(9, 32); cx.lineTo(-9, 32); cx.closePath(); cx.fill(); cx.stroke();
  // arms
  cx.strokeStyle = f.col; cx.lineWidth = 4;
  cx.beginPath(); cx.moveTo(0, 17); cx.lineTo(-Math.sin(sw) * 9, 27); cx.stroke();
  cx.beginPath(); cx.moveTo(0, 17); cx.lineTo(Math.sin(sw) * 9 + 2, 27); cx.stroke();
  // head
  cx.fillStyle = '#EBD0BA'; cx.beginPath(); cx.arc(2, 6, 7, 0, Math.PI * 2); cx.fill();
  cx.fillStyle = '#2E2A2A'; cx.beginPath(); cx.arc(1, 2, 7, Math.PI * 1.05, Math.PI * 1.95); cx.fill();
  cx.beginPath(); cx.arc(5, 6, 1, 0, Math.PI * 2); cx.fill();
  cx.restore();
}

function drawObstacle(o) {
  const x = o.x, b = GROUND;
  cx.save();
  switch (o.id) {
    case 'cone':
      cx.fillStyle = '#E08A3C'; cx.beginPath(); cx.moveTo(x, b); cx.lineTo(x + o.w / 2, b - o.h); cx.lineTo(x + o.w, b); cx.closePath(); cx.fill();
      cx.fillStyle = '#F6F4EF'; cx.fillRect(x + 4, b - 12, o.w - 8, 3); break;
    case 'puddle':
      cx.fillStyle = '#9FC3CF'; cx.beginPath(); cx.ellipse(x + o.w / 2, b - 2, o.w / 2, 4, 0, 0, Math.PI * 2); cx.fill(); break;
    case 'bench':
      cx.fillStyle = '#B7794B'; cx.fillRect(x, b - o.h, o.w, 4); cx.fillRect(x, b - o.h + 8, o.w, 3);
      cx.fillStyle = '#5E6668'; cx.fillRect(x + 3, b - o.h, 3, o.h); cx.fillRect(x + o.w - 6, b - o.h, 3, o.h); break;
    case 'cat': {
      const bob = Math.sin(run.t * 10) * 1.2;
      cx.fillStyle = '#6b5d4c'; cx.beginPath(); cx.ellipse(x + 11, b - 7 + bob, 10, 6, 0, 0, Math.PI * 2); cx.fill();
      cx.beginPath(); cx.arc(x + 3, b - 12 + bob, 5, 0, Math.PI * 2); cx.fill();
      cx.beginPath(); cx.moveTo(x, b - 16 + bob); cx.lineTo(x + 1, b - 21 + bob); cx.lineTo(x + 4, b - 16 + bob); cx.fill();
      cx.strokeStyle = '#6b5d4c'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x + 20, b - 8); cx.quadraticCurveTo(x + 26, b - 16, x + 23, b - 20); cx.stroke(); break;
    }
    case 'crate':
      cx.fillStyle = '#8a7a66'; cx.fillRect(x, b - o.h, o.w, o.h);
      cx.strokeStyle = '#6b5d4c'; cx.lineWidth = 2; cx.strokeRect(x + 1, b - o.h + 1, o.w - 2, o.h - 2);
      cx.beginPath(); cx.moveTo(x + 3, b - o.h + 3); cx.lineTo(x + o.w - 3, b - 3); cx.stroke(); break;
    default: // scooter
      cx.strokeStyle = '#49546D'; cx.lineWidth = 3;
      cx.beginPath(); cx.moveTo(x + 4, b - 5); cx.lineTo(x + o.w - 4, b - 5); cx.moveTo(x + o.w - 6, b - 5); cx.lineTo(x + o.w - 10, b - o.h); cx.lineTo(x + o.w - 4, b - o.h); cx.stroke();
      cx.fillStyle = '#33393B'; cx.beginPath(); cx.arc(x + 5, b - 4, 4, 0, Math.PI * 2); cx.arc(x + o.w - 5, b - 4, 4, 0, Math.PI * 2); cx.fill();
  }
  cx.restore();
}

function drawCoin(c) {
  const s = Math.abs(Math.cos(run.t * 4 + c.x * 0.05));
  cx.fillStyle = '#C9983B'; cx.beginPath(); cx.ellipse(c.x, c.y, 6 * Math.max(0.25, s), 6, 0, 0, Math.PI * 2); cx.fill();
  cx.strokeStyle = '#F6F4EF'; cx.lineWidth = 1; cx.globalAlpha = 0.7; cx.beginPath(); cx.ellipse(c.x, c.y, 3.5 * Math.max(0.25, s), 3.5, 0, 0, Math.PI * 2); cx.stroke(); cx.globalAlpha = 1;
}

function draw() {
  if (!cx) return;
  const g = cx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#CCD6E6'); g.addColorStop(1, '#F6F4EF');
  cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  // far hills
  cx.fillStyle = '#DCE1DC';
  const hs = (run.scroll * 0.15) % 240;
  for (let i = -1; i < 3; i++) { cx.beginPath(); cx.ellipse(i * 240 - hs + 120, GROUND + 10, 150, 60, 0, Math.PI, 0); cx.fill(); }
  // her campus, slow parallax
  let total = SKY.reduce((n, b) => n + b.w + b.gap, 0);
  let x0 = -((run.scroll * 0.35) % total);
  for (let k = 0; k < 3; k++) for (const b of SKY) {
    if (x0 > W) break;
    cx.fillStyle = b.col; cx.globalAlpha = 0.28; cx.fillRect(x0, GROUND - b.h - 6, b.w, b.h + 6); cx.globalAlpha = 1;
    x0 += b.w + b.gap;
  }
  // ground
  cx.fillStyle = '#E9E4DA'; cx.fillRect(0, GROUND, W, H - GROUND);
  cx.fillStyle = '#B2ABB4'; cx.fillRect(0, GROUND, W, 1.5);
  cx.fillStyle = '#D4CEC2';
  for (let x = -((run.scroll) % 40); x < W; x += 40) cx.fillRect(x, GROUND + 14, 16, 2);
  run.coins.forEach(drawCoin);
  run.obs.forEach(drawObstacle);
  drawOcha(OX, GROUND - run.y, run.y > 0.5, run.step);
  // HUD
  cx.fillStyle = '#33393B'; cx.font = '700 13px system-ui, sans-serif'; cx.textAlign = 'right';
  cx.fillText(`${Math.floor(run.dist)} m`, W - 10, 20);
  cx.textAlign = 'left'; cx.fillText(`● ${run.got * COIN_VALUE}`, 10, 20);
  cx.fillStyle = '#5F8F71'; cx.fillText(`+${jogFocus(run.t)} focus`, 10, 38);
  if (run.state === 'ready') banner('Tap to start jogging');
  if (run.state === 'paused') banner('Paused · tap to go on');
}
function banner(text) {
  cx.fillStyle = 'rgba(51,57,59,.78)'; cx.fillRect(W / 2 - 96, 66, 192, 34);
  cx.fillStyle = '#F6F4EF'; cx.font = '700 14px system-ui, sans-serif'; cx.textAlign = 'center'; cx.fillText(text, W / 2, 88);
}

/* ---------- the run ---------- */
const rnd = (a, b) => a + Math.random() * (b - a);
function spawnObstacle() {
  const pool = OBSTACLES.filter(o => run.t >= o.from);
  const o = pool[Math.floor(Math.random() * pool.length)];
  run.obs.push({ ...o, x: W + 10 });
  // Gaps shrink a little with speed, but always leave room to land.
  run.nextObs = run.t + rnd(0.85, 1.7) * (260 / run.speed) + 0.35;
}
function spawnCoins() {
  const n = 3 + Math.floor(Math.random() * 3), high = Math.random() < 0.5;
  for (let i = 0; i < n; i++) {
    const arc = high ? Math.sin((i / (n - 1)) * Math.PI) * 46 + 22 : 14;
    run.coins.push({ x: W + 20 + i * 18, y: GROUND - arc - 10 });
  }
  run.nextCoin = run.t + rnd(1.2, 2.6);
}
function jump() {
  if (!run) return;
  if (run.state === 'ready' || run.state === 'paused') { run.state = 'running'; last = performance.now(); loop(); return; }
  if (run.state === 'running' && run.y <= 0.5) run.vy = 560;
}
function hit(o) {
  const ox = OX - 7, oy = GROUND - run.y - 44, ow = 16, oh = 42;
  const top = GROUND - o.h;
  return ox < o.x + o.w - 3 && ox + ow > o.x + 3 && oy + oh > top + 2;
}
function update(dt) {
  run.t += dt;
  run.speed = Math.min(520, 210 + run.t * 6);
  const dx = run.speed * dt;
  run.scroll += dx; run.dist += dx / 40; run.step += dt * run.speed / 40;
  run.vy -= 1700 * dt; run.y = Math.max(0, run.y + run.vy * dt);
  if (run.y === 0) run.vy = Math.max(0, run.vy);
  if (run.t >= run.nextObs) spawnObstacle();
  if (run.t >= run.nextCoin) spawnCoins();
  run.obs.forEach(o => { o.x -= dx * (o.id === 'cat' ? 1.08 : 1); });
  run.coins.forEach(c => { c.x -= dx; });
  run.obs = run.obs.filter(o => o.x + o.w > -10);
  const py = GROUND - run.y - 24;
  run.coins = run.coins.filter(c => {
    if (Math.abs(c.x - OX) < 13 && Math.abs(c.y - py) < 26) { run.got++; return false; }
    return c.x > -10;
  });
  if (run.obs.some(hit)) finish();
}
function loop() {
  cancelAnimationFrame(raf);
  const f = now => {
    if (!run || run.state !== 'running') return;
    if (!$('scr-jog').classList.contains('on') || document.hidden) { run.state = 'paused'; draw(); return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt); draw();
    if (run.state === 'running') raf = requestAnimationFrame(f);
  };
  raf = requestAnimationFrame(f);
}

function finish() {
  run.state = 'over';
  draw();
  const coins = run.got * COIN_VALUE, seconds = run.t, metres = run.dist;
  const best = metres > S.jogBest;
  const gained = jogged({ coins, seconds, metres });
  const band = focusBand(S.focus);
  const el = sheet(`
    <span class="eyebrow">Jog over · ${Math.floor(metres)} m${best ? ' · a new best' : ''}</span>
    <h2>${seconds < 8 ? 'A short one.' : seconds < 40 ? 'A good jog.' : 'What a run.'}</h2>
    <div class="perday">
      <div><b class="num">+${gained}</b>focus, now ${Math.round(S.focus)}</div>
      <div><b class="num">+${fmt(coins)}</b>coins picked up</div>
    </div>
    <div class="boardfx"><b>${esc(band.name)} at the counter:</b> ${esc(bandText(band))}.</div>
    <div class="row" style="flex-wrap:wrap">
      <button class="btn" id="jogAgain" style="flex:1">Jog again</button>
      <button class="btn ghost" id="jogCounter" style="flex:1">To the counter</button>
    </div>`, { closable: true, closed: () => reset() });
  el.querySelector('#jogAgain').onclick = () => { closeSheet(); };
  el.querySelector('#jogCounter').onclick = () => { closeSheet(); nav('counter'); };
}

function reset() { run = fresh(); SKY = skyline(); draw(); renderPanel(); }

function size() {
  if (!cv || !cv.parentElement.clientWidth) return;
  const w = Math.min(560, cv.parentElement.clientWidth);
  dpr = window.devicePixelRatio || 1;
  cv.style.width = w + 'px'; cv.style.height = (w * H / W) + 'px';
  cv.width = Math.round(w * dpr); cv.height = Math.round(w * H / W * dpr);
  cx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
  draw();
}

function renderPanel() {
  const band = focusBand(S.focus), f = Math.round(S.focus);
  $('jogPanel').innerHTML = `
    <div class="focusbar ${band.id}"><div class="row spread"><b>Focus ${f}</b><span class="tag">${esc(band.name)}</span></div>
      <div class="bar"><i style="width:${f}%"></i></div>
      <span class="muted">At the counter: ${esc(bandText(band))}.</span></div>
    <p class="muted">Each shift at the counter costs her some focus, and it fades slowly with time. A jog brings it back: the longer she runs, the more she gains. Best run: ${fmt(S.jogBest)} m.</p>`;
}

export function initJog(navigate) {
  nav = navigate;
  $('scr-jog').innerHTML = `
    <div class="shiftbar"><h2>Morning jog</h2><span class="muted">Tap or Space to jump</span></div>
    <div class="jogwrap"><canvas id="jogCv" aria-label="Jogging game. Tap to jump over things on the path and collect coins."></canvas></div>
    <div id="jogPanel"></div>`;
  cv = $('jogCv'); cx = cv.getContext('2d');
  cv.addEventListener('pointerdown', e => { e.preventDefault(); jump(); });
  window.addEventListener('keydown', e => {
    if (!$('scr-jog').classList.contains('on') || $('scrim').classList.contains('on')) return;
    if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); jump(); }
  });
  window.addEventListener('resize', size);
  on(what => { if (what === 'focus' || what === 'gain' || what === 'reset') renderPanel(); if (what === 'upgrade' || what === 'rank') SKY = skyline(); });
  reset();
  void reducedMotion; void ICON;
  return { show: () => { size(); renderPanel(); if (run.state === 'over') reset(); } };
}
