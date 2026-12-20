// Jog: an endless runner, in the spirit of the browser's offline dinosaur.
// Ocha jogs past her own campus, full screen. Tap anywhere, press the Jump
// button, or Space, to jump over what is on the path and pick up coins. The
// longer she runs, the more focus she gains. Bumping into something ends the
// run, and everything collected is kept.
import { S, on, jogged } from '../core/store.js';
import { PILLARS } from '../content/pillars.js';
import { OUTFITS } from '../content/outfits.js';
import { focusBand, bandText, jogFocus } from '../sim/focus.js';
import { rankOf, stagesBuilt } from '../sim/campus.js';
import { gbp, reachOf, scaleOf, JOG_COIN } from '../sim/economy.js';
import { $, fmt, esc } from '../ui/dom.js';

// The world is measured in logical units; the canvas scales it to the screen.
// W and H follow the screen's shape, so a phone held upright gets a tall sky.
let W = 360, H = 240, GROUND = 200;
const OX = 64;
let cv, cx, dpr = 1, scale = 1, nav = null, raf = 0, last = 0, open = false;
let run = null; // { state, t, speed, dist, y, vy, obs, coins, got, nextObs, nextCoin, step, scroll }
let clouds = [];

const OBSTACLES = [
  { id: 'cone', w: 14, h: 24, from: 0 },
  { id: 'puddle', w: 34, h: 7, from: 0 },
  { id: 'bench', w: 38, h: 20, from: 6 },
  { id: 'cat', w: 22, h: 16, from: 12 },
  { id: 'crate', w: 24, h: 26, from: 20 },
  { id: 'scooter', w: 30, h: 30, from: 30 },
];

// One coin is worth more as her campus grows, so a jog always helps a little.
const coinValue = () => JOG_COIN * scaleOf(reachOf(rankOf(stagesBuilt(S.levels)).ix));

function fresh() {
  return { state: 'ready', t: 0, speed: 210, dist: 0, y: 0, vy: 0, obs: [], coins: [], got: 0, nextObs: 1.4, nextCoin: 0.8, step: 0, scroll: 0 };
}

/* ---------- drawing ---------- */
function skyline() {
  // Her campus in the background: one block per building, taller as it grows.
  return PILLARS.map((p, i) => ({ col: p.color, h: 16 + (S.levels[p.id] || 0) * 9, w: 26 + (i % 3) * 6, gap: 18 + (i * 7) % 15 }));
}
let SKY = [];
function makeClouds() {
  clouds = Array.from({ length: 6 }, (_, i) => ({ x: i * 90 + Math.random() * 40, y: 0.1 + Math.random() * 0.45, r: 10 + Math.random() * 10, warm: i % 2 }));
}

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
      cx.fillStyle = '#F8F4F1'; cx.fillRect(x + 4, b - 12, o.w - 8, 3); break;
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
      cx.strokeStyle = '#4D7B90'; cx.lineWidth = 3;
      cx.beginPath(); cx.moveTo(x + 4, b - 5); cx.lineTo(x + o.w - 4, b - 5); cx.moveTo(x + o.w - 6, b - 5); cx.lineTo(x + o.w - 10, b - o.h); cx.lineTo(x + o.w - 4, b - o.h); cx.stroke();
      cx.fillStyle = '#34474A'; cx.beginPath(); cx.arc(x + 5, b - 4, 4, 0, Math.PI * 2); cx.arc(x + o.w - 5, b - 4, 4, 0, Math.PI * 2); cx.fill();
  }
  cx.restore();
}

function drawCoin(c) {
  const s = Math.abs(Math.cos(run.t * 4 + c.x * 0.05));
  cx.fillStyle = '#C9983B'; cx.beginPath(); cx.ellipse(c.x, c.y, 6 * Math.max(0.25, s), 6, 0, 0, Math.PI * 2); cx.fill();
  cx.strokeStyle = '#F8F4F1'; cx.lineWidth = 1; cx.globalAlpha = 0.7; cx.beginPath(); cx.ellipse(c.x, c.y, 3.5 * Math.max(0.25, s), 3.5, 0, 0, Math.PI * 2); cx.stroke(); cx.globalAlpha = 1;
}


function draw() {
  if (!cx) return;
  const g = cx.createLinearGradient(0, 0, 0, GROUND);
  g.addColorStop(0, '#D3EAE6'); g.addColorStop(0.6, '#F3F1EE'); g.addColorStop(1, '#FCE3DF');
  cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  // clouds, drifting slowly
  for (const c of clouds) {
    const x = ((c.x - run.scroll * 0.05) % (W + 80) + W + 80) % (W + 80) - 40, y = c.y * (GROUND - 80) + 20;
    cx.fillStyle = c.warm ? 'rgba(247,203,195,.55)' : 'rgba(255,255,255,.75)';
    cx.beginPath(); cx.ellipse(x, y, c.r * 1.8, c.r * 0.7, 0, 0, Math.PI * 2); cx.ellipse(x + c.r * 0.8, y - c.r * 0.35, c.r, c.r * 0.6, 0, 0, Math.PI * 2); cx.fill();
  }
  // far hills
  cx.fillStyle = '#D4E3CF';
  const hs = (run.scroll * 0.15) % 240;
  for (let i = -1; i < Math.ceil(W / 240) + 2; i++) { cx.beginPath(); cx.ellipse(i * 240 - hs + 120, GROUND + 10, 150, 60, 0, Math.PI, 0); cx.fill(); }
  // her campus, slow parallax
  const total = SKY.reduce((n, b) => n + b.w + b.gap, 0);
  let x0 = -((run.scroll * 0.35) % total);
  for (let k = 0; k < 6; k++) for (const b of SKY) {
    if (x0 > W) break;
    cx.fillStyle = b.col; cx.globalAlpha = 0.3; cx.fillRect(x0, GROUND - b.h - 6, b.w, b.h + 6); cx.globalAlpha = 1;
    x0 += b.w + b.gap;
  }
  // ground: the path, then grass below it
  cx.fillStyle = '#EFE6DD'; cx.fillRect(0, GROUND, W, 22);
  cx.fillStyle = '#C9D3D0'; cx.fillRect(0, GROUND, W, 1.5);
  cx.fillStyle = '#DCCFC3';
  for (let x = -((run.scroll) % 40); x < W; x += 40) cx.fillRect(x, GROUND + 11, 16, 2);
  const gg = cx.createLinearGradient(0, GROUND + 22, 0, H);
  gg.addColorStop(0, '#B9CFA8'); gg.addColorStop(1, '#8FA876');
  cx.fillStyle = gg; cx.fillRect(0, GROUND + 22, W, H - GROUND - 22);
  run.coins.forEach(drawCoin);
  run.obs.forEach(drawObstacle);
  drawOcha(OX, GROUND - run.y, run.y > 0.5, run.step);
  // HUD, top right (the close button sits top left)
  cx.textAlign = 'right';
  cx.fillStyle = '#34474A'; cx.font = '650 15px Inter, system-ui, sans-serif';
  cx.fillText(`${Math.floor(run.dist)} m`, W - 12, 24);
  cx.fillStyle = '#9A7424'; cx.fillText(`${gbp(run.got * coinValue())}`, W - 12, 44);
  cx.fillStyle = '#4C7F55'; cx.font = '600 13px Inter, system-ui, sans-serif'; cx.fillText(`+${jogFocus(run.t)} focus`, W - 12, 62);
  if (run.state === 'ready') banner('Tap or press Jump to start');
  if (run.state === 'paused') banner('Paused · tap to go on');
}
function banner(text) {
  const y = Math.max(80, GROUND * 0.42);
  cx.fillStyle = 'rgba(52,71,74,.8)';
  cx.beginPath(); cx.roundRect ? cx.roundRect(W / 2 - 110, y - 22, 220, 38, 19) : cx.rect(W / 2 - 110, y - 22, 220, 38); cx.fill();
  cx.fillStyle = '#F8F4F1'; cx.font = '600 14px Inter, system-ui, sans-serif'; cx.textAlign = 'center'; cx.fillText(text, W / 2, y + 2);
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
  if (!run || !open) return;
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
    if (!open || document.hidden) { run.state = 'paused'; draw(); return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt); draw();
    if (run.state === 'running') raf = requestAnimationFrame(f);
  };
  raf = requestAnimationFrame(f);
}

function finish() {
  run.state = 'over';
  draw();
  const money = run.got * coinValue(), seconds = run.t, metres = run.dist;
  const best = metres > S.jogBest;
  const gained = jogged({ coins: money, seconds, metres });
  const band = focusBand(S.focus);
  const el = $('jogOver');
  el.innerHTML = `<div class="jogcard">
    <span class="eyebrow">Jog over · ${Math.floor(metres)} m${best ? ' · a new best' : ''}</span>
    <h2>${seconds < 8 ? 'A short one.' : seconds < 40 ? 'A good jog.' : 'What a run.'}</h2>
    <div class="perday">
      <div><b class="num">+${gained}</b>focus, now ${Math.round(S.focus)}</div>
      <div><b class="num">+${gbp(money)}</b>picked up</div>
    </div>
    <div class="boardfx"><b>${esc(band.name)} at the counter:</b> ${esc(bandText(band))}.</div>
    <div class="row" style="flex-wrap:wrap">
      <button class="btn" id="jogAgain" style="flex:1">Jog again</button>
      <button class="btn ghost" id="jogCounter" style="flex:1">To the counter</button>
    </div></div>`;
  el.hidden = false;
  el.querySelector('#jogAgain').onclick = () => { el.hidden = true; reset(); };
  el.querySelector('#jogCounter').onclick = () => { close(); nav('counter'); };
}

function reset() { run = fresh(); SKY = skyline(); makeClouds(); draw(); renderPanel(); }

function size() {
  if (!cv || !open) return;
  const cw = cv.clientWidth, ch = cv.clientHeight;
  if (!cw || !ch) return;
  // Ocha stays a readable size: at least 260 units wide, at least 240 tall.
  scale = Math.min(cw / 260, ch / 240);
  W = cw / scale; H = ch / scale;
  GROUND = H - Math.max(40, H * 0.2);
  dpr = window.devicePixelRatio || 1;
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  cx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  if (run && run.state !== 'running') run.obs = run.obs.filter(o => o.x < W + 20);
  draw();
}

/* ---------- full screen ---------- */
function openRun() {
  if (open) return;
  open = true;
  $('jogFull').hidden = false;
  document.body.classList.add('jogging');
  const full = $('jogFull');
  try { if (full.requestFullscreen && !document.fullscreenElement) full.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } catch (e) { /* not offered here */ }
  if (run.state === 'over') { $('jogOver').hidden = true; reset(); }
  requestAnimationFrame(size);
}
function close() {
  if (!open) return;
  // Leaving mid-run banks the run first and shows what she gained.
  if (run && (run.state === 'running' || run.state === 'paused') && run.t > 1) { finish(); return; }
  open = false;
  $('jogFull').hidden = true; $('jogOver').hidden = true;
  document.body.classList.remove('jogging');
  try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) { /* ignore */ }
  if (run.state === 'over') reset();
  renderPanel();
}

function renderPanel() {
  const band = focusBand(S.focus), f = Math.round(S.focus);
  $('jogPanel').innerHTML = `
    <div class="focusbar ${band.id}"><div class="row spread"><b>Focus ${f}</b><span class="tag">${esc(band.name)}</span></div>
      <div class="bar"><i style="width:${f}%"></i></div>
      <span class="muted">At the counter: ${esc(bandText(band))}.</span></div>
    <p class="muted">Each shift at the counter costs her some focus, and it fades slowly with time. A jog brings it back: the longer she runs, the more she gains. Each coin on the path is worth ${gbp(coinValue())} now, more as her campus grows. Best run: ${fmt(S.jogBest)} m.</p>`;
}

export function initJog(navigate) {
  nav = navigate;
  $('scr-jog').innerHTML = `
    <section class="joglobby">
      <span class="eyebrow">Morning jog</span>
      <h1>A run round her campus</h1>
      <p class="muted">Jump over cones, puddles, benches and the campus cat. Pick up coins on the way.</p>
      <button class="btn big" id="jogStart">Start jogging</button>
    </section>
    <div id="jogPanel"></div>`;
  const full = document.createElement('div');
  full.id = 'jogFull'; full.className = 'jogfull'; full.hidden = true;
  full.innerHTML = `
    <canvas id="jogCv" aria-label="Jogging game. Tap or press Jump to jump over things on the path and collect coins."></canvas>
    <button class="jogx" id="jogExit" aria-label="End the jog">✕</button>
    <div class="jogpad"><button class="jumpbtn" id="jogJump" aria-label="Jump"><span>▲</span>Jump</button></div>
    <div class="jogover" id="jogOver" hidden></div>`;
  document.body.appendChild(full);
  cv = $('jogCv'); cx = cv.getContext('2d');
  cv.addEventListener('pointerdown', e => { e.preventDefault(); jump(); });
  $('jogJump').addEventListener('pointerdown', e => { e.preventDefault(); jump(); });
  $('jogExit').onclick = close;
  $('jogStart').onclick = openRun;
  window.addEventListener('keydown', e => {
    if (!open || !$('jogOver').hidden) return;
    if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); jump(); }
    if (e.code === 'Escape') close();
  });
  window.addEventListener('resize', () => requestAnimationFrame(size));
  on(what => { if (what === 'focus' || what === 'gain' || what === 'reset' || what === 'upgrade' || what === 'rank') renderPanel(); if (what === 'upgrade' || what === 'rank') SKY = skyline(); });
  reset();
  // Opening the tab goes straight into the full-screen run; the close button
  // comes back to this page with her focus.
  return { show: () => { renderPanel(); openRun(); }, hide: close };
}
