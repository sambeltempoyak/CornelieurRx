/* GAME 3 · THE MORNING RUN (portrait, three lanes). Gates pair a true
   public-health claim with myths; the campus lines the path as it grows. */
import { $, esc, fmt, modal, closeModal } from '../../ui/ui.js';
import { CLAIMS } from '../../data/content.js';
import { PILLARS } from '../../data/pillars.js';
import { lv, look, levers } from '../../econ/effects.js';
import { drawRunner } from '../../avatar/avatar.js';

let G, rc, rx, RW = 360, RH = 520, run = null, rDown = null;
const laneX = i => RW * (0.5 + (i - 1) * 0.3);
const capsuleVal = () => Math.round(2 * levers(G.S).purseMult);
const trueVal = () => Math.round(10 * levers(G.S).runTrueMult);

export function initRun(game) {
  G = game; rc = $('runCv'); rx = rc.getContext('2d');
  $('runBtn').onclick = start;
  rc.addEventListener('pointerdown', e => { rDown = { x: e.clientX, y: e.clientY }; });
  rc.addEventListener('pointerup', e => {
    if (!run || !rDown) return; const dx = e.clientX - rDown.x;
    if (Math.abs(dx) > 24) run.lane = Math.max(0, Math.min(2, run.lane + Math.sign(dx))); else if (run.hop <= 0) run.hop = 0.6;
    rDown = null;
  });
  window.addEventListener('keydown', e => {
    if (!run) return;
    if (e.key === 'ArrowLeft') run.lane = Math.max(0, run.lane - 1);
    if (e.key === 'ArrowRight') run.lane = Math.min(2, run.lane + 1);
    if (e.key === ' ' || e.key === 'ArrowUp') { if (run.hop <= 0) run.hop = 0.6; e.preventDefault(); }
  });
}

export function showRun() {
  RW = Math.min(400, rc.parentElement.clientWidth - 4); RH = Math.round(RW * 1.42);
  const dpr = window.devicePixelRatio || 1;
  rc.width = RW * dpr; rc.height = RH * dpr; rc.style.width = RW + 'px'; rc.style.height = RH + 'px';
  rx.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
}

/* Stop the loop if she leaves the tab mid-run (pay what was collected). */
export function leaveRun() { if (run) end(); }

function start() {
  run = { t: 0, dur: 40, lane: 1, x: laneX(1), hop: 0, objs: [], coins: 0, spawn: 0, gate: 6, speed: RH * 0.42, scroll: 0, slow: 0, log: [], last: performance.now() };
  $('runBtn').disabled = true; requestAnimationFrame(step);
}

function step(now) {
  if (!run) return;
  const dt = Math.min(0.05, (now - run.last) / 1000); run.last = now; run.t += dt;
  const sp = run.speed * (run.slow > 0 ? 0.55 : 1) * (1 + run.t / 80); run.slow -= dt; run.scroll += sp * dt;
  run.x += (laneX(run.lane) - run.x) * Math.min(1, dt * 14); if (run.hop > 0) run.hop -= dt;
  run.spawn -= dt;
  if (run.spawn <= 0) { run.spawn = 0.55 + G.rng() * 0.4; const l = G.rng.int(3); run.objs.push(G.rng() < 0.25 ? { type: 'puddle', lane: l, y: -30 } : { type: 'cap', lane: l, y: -20 }); }
  run.gate -= dt;
  if (run.gate <= 0) {
    run.gate = 6.5; const c = G.rng.pick(CLAIMS); const tl = G.rng.int(3);
    const others = CLAIMS.filter(x => x !== c); const other = G.rng.pick(others);
    const myths = {}; [0, 1, 2].filter(i => i !== tl).forEach((l, j) => { myths[l] = j ? other : c; });
    run.objs = run.objs.filter(o => o.y > 40 || o.y < -120); run.objs.push({ type: 'gate', y: -60, claim: c, trueLane: tl, myths });
  }
  const py = RH * 0.8;
  run.objs.forEach(o => {
    o.y += sp * dt; if (o.done) return;
    if (o.type === 'cap' && o.lane === run.lane && Math.abs(o.y - py) < 22) { o.done = true; run.coins += capsuleVal(); }
    if (o.type === 'puddle' && o.lane === run.lane && Math.abs(o.y - py) < 18 && run.hop <= 0) { o.done = true; run.slow = 0.8; }
    if (o.type === 'gate' && o.y > py - 10) {
      o.done = true;
      if (run.lane === o.trueLane) { run.coins += trueVal(); G.S.facts[o.claim.t] = o.claim.fact; run.log.push('✓ ' + o.claim.fact); }
      else { const mc = o.myths[run.lane]; run.slow = 1.2; run.log.push('✗ Myth: “' + mc.m + '”. ' + mc.fact); G.S.facts[mc.t] = mc.fact; }
    }
  });
  run.objs = run.objs.filter(o => o.y < RH + 80);
  draw();
  if (run.t >= run.dur) { end(); return; }
  requestAnimationFrame(step);
}

function wrap(text, x, y, maxW, lh) {
  const words = text.split(' '); let line = ''; const lines = [];
  words.forEach(w => { const t = line ? line + ' ' + w : w; if (rx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
  lines.push(line); lines.forEach((l, i) => rx.fillText(l, x, y + (i - (lines.length - 1) / 2) * lh));
}
const rr = (x, y, w, h, r) => { rx.beginPath(); rx.roundRect ? rx.roundRect(x, y, w, h, r) : rx.rect(x, y, w, h); };

function draw() {
  const S = G.S;
  rx.clearRect(0, 0, RW, RH);
  rx.fillStyle = '#D7DDD0'; rx.fillRect(0, 0, RW, RH);
  rx.fillStyle = '#EEDED1'; rx.fillRect(RW * 0.18, 0, RW * 0.64, RH);
  const sc = run ? run.scroll : 0;
  rx.strokeStyle = 'rgba(178,171,180,.7)'; rx.lineWidth = 2; rx.setLineDash([14, 16]); rx.lineDashOffset = -sc;
  [RW * 0.35, RW * 0.65].forEach(x => { rx.beginPath(); rx.moveTo(x, 0); rx.lineTo(x, RH); rx.stroke(); }); rx.setLineDash([]);
  PILLARS.forEach((p, i) => {
    const L = lv(S, p.id); const h = L ? 24 + look(S, p.id) * 14 : 10; const side = i % 2; const yy = ((i * 95 + sc * 0.9) % (RH + 120)) - 80;
    rx.fillStyle = L ? p.col : '#C9C6C0'; rx.globalAlpha = .75; rx.fillRect(side ? RW * 0.85 : RW * 0.02, yy, RW * 0.13, h); rx.globalAlpha = 1;
  });
  if (!run) {
    rx.fillStyle = '#33393B'; rx.font = '600 15px system-ui'; rx.textAlign = 'center'; rx.fillText('Campus morning run', RW / 2, RH * 0.42);
    rx.font = '12px system-ui'; rx.fillStyle = '#6b7072'; rx.fillText('Her buildings line the path as they grow.', RW / 2, RH * 0.42 + 20);
    drawRunner(rx, S.wear, RW / 2, RH * 0.8, 0); return;
  }
  run.objs.forEach(o => {
    if (o.type === 'cap' && !o.done) { rx.save(); rx.translate(laneX(o.lane), o.y); rx.rotate(0.5); rx.fillStyle = '#5B7DB1'; rr(-10, -5, 20, 10, 5); rx.fill(); rx.fillStyle = '#F6F4EF'; rx.fillRect(0, -5, 10, 10); rx.restore(); }
    if (o.type === 'puddle') { rx.fillStyle = 'rgba(73,84,109,.45)'; rx.beginPath(); rx.ellipse(laneX(o.lane), o.y, 26, 9, 0, 0, Math.PI * 2); rx.fill(); }
    if (o.type === 'gate') {
      const w = RW * 0.27;
      [0, 1, 2].forEach(l => {
        const isT = l === o.trueLane; const txt = isT ? o.claim.t : o.myths[l].m; const x = laneX(l);
        rx.fillStyle = o.done ? (isT ? '#6E9C7E' : '#C9C6C0') : '#FFFFFF'; rx.strokeStyle = '#49546D'; rx.lineWidth = 1.5;
        rr(x - w / 2, o.y - 26, w, 52, 8); rx.fill(); rx.stroke();
        rx.fillStyle = '#33393B'; rx.font = '600 10px system-ui'; rx.textAlign = 'center'; rx.textBaseline = 'middle'; wrap(txt, x, o.y, w - 10, 12);
      });
    }
  });
  drawRunner(rx, S.wear, run.x, RH * 0.8, run.hop > 0 ? Math.sin((0.6 - run.hop) / 0.6 * Math.PI) * 22 : 0);
  rx.fillStyle = 'rgba(51,57,59,.85)'; rr(10, 10, RW - 20, 30, 10); rx.fill();
  rx.fillStyle = '#F6F4EF'; rx.font = '600 13px system-ui'; rx.textAlign = 'left'; rx.textBaseline = 'middle'; rx.fillText('◷ ' + Math.max(0, Math.ceil(run.dur - run.t)) + 's', 22, 25);
  rx.textAlign = 'right'; rx.fillText('+' + run.coins, RW - 22, 25);
  if (run.slow > 0) { rx.textAlign = 'center'; rx.fillStyle = '#33393B'; rx.font = '12px system-ui'; rx.fillText('slowed a little', RW / 2, 56); }
}

function end() {
  const got = run.coins, log = run.log; run = null;
  G.S.purse += got; G.commit(); $('runBtn').disabled = false; draw();
  modal(`<h2>Run done</h2><p><b>+${fmt(got)}</b> for her purse.</p>${log.length ? log.map(l => `<div class="why">${esc(l)}</div>`).join('') : '<p class="muted">No gates this time.</p>'}
    <div class="row end"><button class="btn" id="okR">Nice</button></div>`);
  $('okR').onclick = closeModal;
}
