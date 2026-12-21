// Jog: an endless runner, in the spirit of the browser's offline dinosaur.
// Ocha jogs east along the Thames, full screen, from Westminster towards
// Canary Wharf, and each run carries on where the last one stopped. Behind her
// is the river wall; when she jumps the view lifts and the river opens up,
// with the far bank's landmarks going by. Tap anywhere, press the Jump button
// or Space to jump over what is on the path and pick up coins. The longer she
// runs, the more focus she gains. Bumping into something ends the run, and
// everything collected is kept.
import { S, on, jogged } from '../core/store.js';
import { OUTFITS } from '../content/outfits.js';
import { route, passedAt, START_NAME, END_NAME } from '../content/thames.js';
import { focusBand, bandText, jogFocus } from '../sim/focus.js';
import { rankOf, stagesBuilt } from '../sim/campus.js';
import { gbp, reachOf, scaleOf, JOG_COIN } from '../sim/economy.js';
import { drawLandmark, makeFiller, drawFiller, drawBoat } from '../ui/thames-art.js';
import { $, fmt, esc } from '../ui/dom.js';

// The world is measured in logical units; the canvas scales it to the screen.
// W and H follow the screen's shape, so a phone held upright gets a tall sky.
let W = 360, H = 240, GROUND = 200;
const OX = 64;
// How far each layer moves for one unit of path: the far bank slowly, the river
// a little faster, the river wall and the path with her.
const PAR_SKY = 0.25, PAR_RIVER = 0.5;
// How much the view rises with her jump: this is what lets the river show.
const LIFT = 0.62;
let cv, cx, dpr = 1, scale = 1, nav = null, raf = 0, last = 0, open = false;
let run = null; // { state, t, speed, dist, y, vy, obs, coins, got, nextObs, nextCoin, step, scroll, base }
let clouds = [];
const ROUTE = route();
const FILL = ROUTE.at.map((l, i) => makeFiller(i, 230 - 10));

const OBSTACLES = [
  { id: 'cone', w: 14, h: 24, from: 0 },
  { id: 'puddle', w: 34, h: 7, from: 0 },
  { id: 'bench', w: 38, h: 20, from: 6 },
  { id: 'pigeon', w: 18, h: 14, from: 12 },
  { id: 'board', w: 22, h: 26, from: 20 },
  { id: 'bike', w: 34, h: 28, from: 30 },
];

// One coin is worth more as her campus grows, so a jog always helps a little.
const coinValue = () => JOG_COIN * scaleOf(reachOf(rankOf(stagesBuilt(S.levels)).ix));

function fresh() {
  const base = Number.isFinite(S.thames) ? S.thames : 0;
  return { state: 'ready', t: 0, speed: 210, dist: 0, y: 0, vy: 0, obs: [], coins: [], got: 0, nextObs: 1.4, nextCoin: 0.8, step: 0, scroll: 0, base };
}
const along = () => run.base + run.scroll * PAR_SKY;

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
      cx.fillStyle = '#9FC3CF'; cx.beginPath(); cx.ellipse(x + o.w / 2, b - 2, o.w / 2, 4, 0, 0, Math.PI * 2); cx.fill();
      cx.fillStyle = 'rgba(255,255,255,.6)'; cx.fillRect(x + 8, b - 3, 8, 1); break;
    case 'bench': // an Embankment bench, cast-iron ends painted dark green
      cx.fillStyle = '#B7794B'; cx.fillRect(x, b - o.h + 6, o.w, 3); cx.fillRect(x, b - o.h, o.w, 3); cx.fillRect(x + 2, b - 9, o.w - 4, 3);
      cx.fillStyle = '#3F5A4E';
      for (const ex of [x + 1, x + o.w - 6]) { cx.beginPath(); cx.moveTo(ex, b); cx.lineTo(ex + 1, b - o.h - 2); cx.quadraticCurveTo(ex + 6, b - o.h - 4, ex + 5, b - 10); cx.lineTo(ex + 5, b); cx.closePath(); cx.fill(); }
      break;
    case 'pigeon': {
      const bob = Math.abs(Math.sin(run.t * 9)) * 2;
      cx.fillStyle = '#8B949B'; cx.beginPath(); cx.ellipse(x + 9, b - 6 - bob, 8, 5.5, -0.15, 0, Math.PI * 2); cx.fill();
      cx.fillStyle = '#6E7A82'; cx.beginPath(); cx.arc(x + 3, b - 11 - bob, 3.6, 0, Math.PI * 2); cx.fill();
      cx.fillStyle = '#7FA08F'; cx.fillRect(x + 3, b - 9 - bob, 4, 2);
      cx.fillStyle = '#D69B6B'; cx.beginPath(); cx.moveTo(x - 0.5, b - 11 - bob); cx.lineTo(x - 3, b - 10 - bob); cx.lineTo(x - 0.5, b - 9.5 - bob); cx.fill();
      cx.fillStyle = '#6E7A82'; cx.beginPath(); cx.moveTo(x + 15, b - 7 - bob); cx.lineTo(x + 20, b - 5 - bob); cx.lineTo(x + 15, b - 3 - bob); cx.fill();
      cx.strokeStyle = '#D69B6B'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(x + 8, b - 1 - bob); cx.lineTo(x + 8, b); cx.moveTo(x + 11, b - 1 - bob); cx.lineTo(x + 11, b); cx.stroke();
      break;
    }
    case 'board': // a café's A-board on the path
      cx.fillStyle = '#34474A'; cx.beginPath(); cx.moveTo(x + 2, b); cx.lineTo(x + 6, b - o.h); cx.lineTo(x + o.w - 6, b - o.h); cx.lineTo(x + o.w - 2, b); cx.closePath(); cx.fill();
      cx.fillStyle = '#F6F4EF'; cx.font = '700 5px Inter, system-ui, sans-serif'; cx.textAlign = 'center';
      cx.fillText('COFFEE', x + o.w / 2, b - o.h + 9); cx.fillText('FLAT', x + o.w / 2, b - o.h + 16); cx.fillText('WHITE', x + o.w / 2, b - o.h + 21); break;
    default: { // a hire bike left on the path
      cx.strokeStyle = '#34474A'; cx.lineWidth = 1.6;
      cx.beginPath(); cx.arc(x + 6, b - 6, 6, 0, Math.PI * 2); cx.arc(x + o.w - 6, b - 6, 6, 0, Math.PI * 2); cx.stroke();
      cx.strokeStyle = '#4D7B90'; cx.lineWidth = 2.6;
      cx.beginPath(); cx.moveTo(x + 6, b - 6); cx.lineTo(x + 13, b - 18); cx.lineTo(x + 24, b - 18); cx.lineTo(x + o.w - 6, b - 6); cx.moveTo(x + 13, b - 18); cx.lineTo(x + 17, b - 6); cx.lineTo(x + 24, b - 18); cx.stroke();
      cx.lineWidth = 2; cx.strokeStyle = '#34474A';
      cx.beginPath(); cx.moveTo(x + 24, b - 18); cx.lineTo(x + 26, b - o.h); cx.lineTo(x + 31, b - o.h); cx.moveTo(x + 12, b - 20); cx.lineTo(x + 17, b - 20); cx.stroke();
      cx.fillStyle = '#E9D9A6'; cx.fillRect(x + 24, b - 16, 5, 3);
    }
  }
  cx.restore();
}

function drawCoin(c) {
  const s = Math.abs(Math.cos(run.t * 4 + c.x * 0.05));
  cx.fillStyle = '#C9983B'; cx.beginPath(); cx.ellipse(c.x, c.y, 6 * Math.max(0.25, s), 6, 0, 0, Math.PI * 2); cx.fill();
  cx.strokeStyle = '#F8F4F1'; cx.lineWidth = 1; cx.globalAlpha = 0.7; cx.beginPath(); cx.ellipse(c.x, c.y, 3.5 * Math.max(0.25, s), 3.5, 0, 0, Math.PI * 2); cx.stroke(); cx.globalAlpha = 1;
}


/* ---------- the Thames ---------- */
// Layout, in logical units, for the current screen. The path is where her feet
// are; the river wall stands just behind it; the far bank sits a little above
// the wall top, so at rest only a sliver of water shows between them.
const L = () => {
  const WALLTOP = GROUND - 36;           // top of the parapet
  return { WALLTOP, PATH: GROUND - 10, FAR: WALLTOP - 9 };
};
// Landmarks shrink on a short, wide screen so the Shard still fits under the HUD.
const landK = far => Math.max(0.5, Math.min(1.25, (far - 100) / 170));

function drawSky(cam) {
  const g = cx.createLinearGradient(0, 0, 0, L().FAR + cam);
  g.addColorStop(0, '#D3E4EA'); g.addColorStop(0.55, '#F3F0EC'); g.addColorStop(1, '#FBE1D8');
  cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  // a low winter sun downriver, to the east
  const sx = W * 0.82, sy = L().FAR - 40 + cam * 0.1;
  const sg = cx.createRadialGradient(sx, sy, 2, sx, sy, 70);
  sg.addColorStop(0, 'rgba(255,236,206,.95)'); sg.addColorStop(0.18, 'rgba(255,224,196,.6)'); sg.addColorStop(1, 'rgba(255,224,196,0)');
  cx.fillStyle = sg; cx.fillRect(sx - 70, sy - 70, 140, 140);
  for (const c of clouds) {
    const x = ((c.x - run.scroll * 0.05) % (W + 80) + W + 80) % (W + 80) - 40, y = c.y * (L().FAR - 110) + 30 + cam * 0.05;
    cx.fillStyle = c.warm ? 'rgba(247,203,195,.5)' : 'rgba(255,255,255,.75)';
    cx.beginPath(); cx.ellipse(x, y, c.r * 1.8, c.r * 0.7, 0, 0, Math.PI * 2); cx.ellipse(x + c.r * 0.8, y - c.r * 0.35, c.r, c.r * 0.6, 0, 0, Math.PI * 2); cx.fill();
  }
}

function drawFarBank(cam) {
  const { FAR } = L(), base = FAR + cam * PAR_SKY, k = landK(FAR);
  // far haze: the rest of London, pale, barely moving
  cx.fillStyle = 'rgba(196,190,206,.45)';
  const hz = (run.scroll * 0.1) % 120;
  for (let x = -hz - 120; x < W + 120; x += 30) { const h = 18 + ((x + hz + 1200) * 7 % 23); cx.fillRect(x, base - h * k - 6, 24, h * k + 6); }
  // landmarks and the city between them, one lap after another
  const o = along(), len = ROUTE.length;
  const first = Math.floor((o - W / k - 400) / len), lastLap = Math.floor((o + W / k + 400) / len);
  for (let lap = first; lap <= lastLap; lap++) ROUTE.at.forEach((l, i) => {
    const x = (lap * len + l.x - o) * k;
    if (x + (l.w + 230) * k < -10 || x > W + 10) return;
    drawFiller(cx, FILL[i], x + l.w * k, base, k);
    drawLandmark(cx, l.id, x, base, k, run.t);
  });
  // the far embankment wall and its trees' shadow line
  cx.fillStyle = '#B9B1A4'; cx.fillRect(0, base, W, 3);
}

function drawRiver(cam) {
  const { FAR, WALLTOP } = L(), top = FAR + cam * PAR_SKY + 3, bottom = WALLTOP + cam + 30;
  const g = cx.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, '#B8CCD6'); g.addColorStop(0.5, '#8FAFC0'); g.addColorStop(1, '#7A9BAE');
  cx.fillStyle = g; cx.fillRect(0, top, W, bottom - top);
  // glints, the sun's path on the water nearest the sun
  const depth = bottom - top;
  for (let i = 0; i < 26; i++) {
    const row = (i * 37) % 11 / 11, y = top + 3 + row * (depth - 6);
    const x = ((i * 53 - run.scroll * PAR_RIVER * (0.6 + row * 0.6) - run.t * 6) % (W + 40) + W + 40) % (W + 40) - 20;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(run.t * 2 + i));
    cx.fillStyle = `rgba(255,244,228,${(0.25 + 0.5 * tw * (x > W * 0.55 ? 1 : 0.55)).toFixed(2)})`;
    cx.fillRect(x, y, 6 + row * 8, 1);
  }
  // two boats going about their day
  for (const bt of BOATS) {
    const x = ((bt.x - run.scroll * PAR_RIVER + run.t * bt.v) % (W + 160) + W + 160) % (W + 160) - 80;
    drawBoat(cx, bt.kind, x, FAR + bt.d + cam * PAR_RIVER, Math.sign(bt.v) || 1);
  }
}
const BOATS = [{ kind: 'clipper', x: 140, v: 26, d: 22 }, { kind: 'tour', x: 20, v: -12, d: 30 }];

function drawWall() {
  // The river wall: a granite coping, balusters with the river between them,
  // a plinth. Dolphin lamps on the wall with strings of lights between them.
  const { WALLTOP, PATH } = L(), s = run.scroll;
  cx.fillStyle = '#D4CBBE'; cx.fillRect(0, WALLTOP + 17, W, PATH - WALLTOP - 17);
  cx.fillStyle = '#C3B9AA'; cx.fillRect(0, WALLTOP + 17, W, 1.5);
  for (let x = -(s % 9); x < W; x += 9) {
    cx.fillStyle = '#DDD5C9';
    cx.beginPath(); cx.moveTo(x + 2, WALLTOP + 17); cx.quadraticCurveTo(x, WALLTOP + 11, x + 3, WALLTOP + 5); cx.lineTo(x + 6, WALLTOP + 5); cx.quadraticCurveTo(x + 9, WALLTOP + 11, x + 7, WALLTOP + 17); cx.fill();
  }
  cx.fillStyle = '#E3DBCF'; cx.fillRect(0, WALLTOP, W, 5); cx.fillStyle = '#C9BFB0'; cx.fillRect(0, WALLTOP + 4, W, 1);
  // lamps every 120 units, lights strung between them
  const gap = 120, off = -(s % gap) - 40;
  cx.strokeStyle = 'rgba(80,90,92,.5)'; cx.lineWidth = 0.5;
  for (let x = off; x < W + gap; x += gap) {
    cx.beginPath(); cx.moveTo(x, WALLTOP - 44); cx.quadraticCurveTo(x + gap / 2, WALLTOP - 26, x + gap, WALLTOP - 44); cx.stroke();
    for (let b = 1; b < 12; b++) {
      const u = b / 12, bx = x + gap * u, by = (1 - u) * (1 - u) * (WALLTOP - 44) + 2 * (1 - u) * u * (WALLTOP - 26) + u * u * (WALLTOP - 44);
      cx.fillStyle = 'rgba(255,226,160,.95)'; cx.beginPath(); cx.arc(bx, by + 1.2, 1, 0, Math.PI * 2); cx.fill();
    }
  }
  for (let x = off; x < W + gap; x += gap) {
    cx.fillStyle = '#3F4A48';
    cx.fillRect(x - 3, WALLTOP - 6, 6, 6);              // plinth with the dolphins
    cx.beginPath(); cx.ellipse(x, WALLTOP - 8, 4, 3, 0, 0, Math.PI * 2); cx.fill();
    cx.fillRect(x - 1, WALLTOP - 42, 2, 34);             // post
    cx.fillRect(x - 3, WALLTOP - 42, 6, 1.5);
    const gl = cx.createRadialGradient(x, WALLTOP - 47, 0.5, x, WALLTOP - 47, 10);
    gl.addColorStop(0, 'rgba(255,232,170,.9)'); gl.addColorStop(1, 'rgba(255,232,170,0)');
    cx.fillStyle = gl; cx.fillRect(x - 10, WALLTOP - 57, 20, 20);
    cx.fillStyle = '#FBEBC4'; cx.beginPath(); cx.arc(x, WALLTOP - 47, 3.6, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = '#3F4A48'; cx.beginPath(); cx.moveTo(x - 2.4, WALLTOP - 50); cx.lineTo(x, WALLTOP - 54); cx.lineTo(x + 2.4, WALLTOP - 50); cx.fill();
  }
}

function drawPaving() {
  const { PATH } = L(), s = run.scroll;
  // the riverside path she runs on
  cx.fillStyle = '#EDE5DA'; cx.fillRect(0, PATH, W, GROUND + 6 - PATH);
  cx.fillStyle = '#DCD1C4'; for (let x = -(s % 40); x < W; x += 40) cx.fillRect(x, GROUND - 3, 18, 1.4);
  cx.fillStyle = '#CFC4B6'; cx.fillRect(0, GROUND + 6, W, 3);
  // the wide promenade nearer to us: big slabs, drawn in perspective so it reads as depth
  const top = GROUND + 9, bot = H + 80;
  const g = cx.createLinearGradient(0, top, 0, H);
  g.addColorStop(0, '#E2D8CB'); g.addColorStop(1, '#D3C8BA');
  cx.fillStyle = g; cx.fillRect(0, top, W, bot - top);
  const vx = W * 0.5, vy = top - 160, f = (bot - vy) / (top - vy);
  cx.strokeStyle = 'rgba(160,148,132,.35)'; cx.lineWidth = 0.8;
  for (let x = -(s % 34) - 340; x < W + 340; x += 34) { cx.beginPath(); cx.moveTo(x, top); cx.lineTo(vx + (x - vx) * f, bot); cx.stroke(); }
  for (let r = 1; r < 6; r++) { const y = top + (r * r) * 6.5; if (y < bot) { cx.beginPath(); cx.moveTo(0, y); cx.lineTo(W, y); cx.stroke(); } }
  // plane trees stand just out of sight in front: their shade drifts by a bit
  // faster than the path, and a round iron grate now and then
  const fs = s * 1.3, per = 260;
  for (let k = Math.floor(fs / per) - 1; k <= Math.floor((fs + W) / per) + 1; k++) {
    const x = k * per - fs + 60, y = top + 46;
    cx.fillStyle = 'rgba(120,128,110,.08)';
    for (let d = 0; d < 7; d++) { const a = (k * 7 + d) * 1.7; cx.beginPath(); cx.ellipse(x + Math.cos(a) * 34, y + Math.sin(a) * 12, 22 + (d % 3) * 6, 8 + (d % 2) * 3, 0, 0, Math.PI * 2); cx.fill(); }
    cx.strokeStyle = 'rgba(70,80,78,.45)'; cx.lineWidth = 1;
    cx.beginPath(); cx.ellipse(x + 10, y + 60, 26, 8, 0, 0, Math.PI * 2); cx.stroke();
    cx.beginPath(); cx.ellipse(x + 10, y + 60, 17, 5, 0, 0, Math.PI * 2); cx.stroke();
    for (let r = 0; r < 12; r++) { const a = r * Math.PI / 6; cx.beginPath(); cx.moveTo(x + 10 + Math.cos(a) * 17, y + 60 + Math.sin(a) * 5); cx.lineTo(x + 10 + Math.cos(a) * 26, y + 60 + Math.sin(a) * 8); cx.stroke(); }
  }
}

function draw() {
  if (!cx) return;
  // The view rises as she jumps (the near layers more than the far), which is
  // what opens the river up behind the wall.
  const cam = run.y * LIFT;
  drawSky(cam);
  drawFarBank(cam);
  drawRiver(cam);
  cx.save(); cx.translate(0, cam);
  drawWall();
  drawPaving();
  run.coins.forEach(drawCoin);
  run.obs.forEach(drawObstacle);
  drawOcha(OX, GROUND - run.y, run.y > 0.5, run.step);
  cx.restore();
  drawHud();
  if (run.state === 'ready') banner('Tap anywhere to jump');
  if (run.state === 'paused') banner('Paused · tap to go on');
}

// Name the landmark nearest the middle of the screen, fading in and out.
function caption() {
  const { FAR } = L(), k = landK(FAR), o = along(), len = ROUTE.length;
  let best = null, bd = Infinity;
  for (const l of ROUTE.at) {
    let d = (l.x + l.w / 2 - o) - (W * 0.55) / k;
    d = ((d % len) + len * 1.5) % len - len / 2;
    if (Math.abs(d) < bd) { bd = Math.abs(d); best = l; }
  }
  const a = Math.max(0, Math.min(1, (190 - bd) / 80));
  return a > 0 ? { l: best, a } : null;
}

function drawHud() {
  cx.textAlign = 'right';
  cx.fillStyle = '#34474A'; cx.font = '650 15px Inter, system-ui, sans-serif';
  cx.fillText(`${Math.floor(run.dist)} m`, W - 12, 24);
  cx.fillStyle = '#9A7424'; cx.fillText(`${gbp(run.got * coinValue())}`, W - 12, 44);
  cx.fillStyle = '#4C7F55'; cx.font = '600 13px Inter, system-ui, sans-serif'; cx.fillText(`+${jogFocus(run.t)} focus`, W - 12, 62);
  // the route, Westminster to Canary Wharf, with her dot on it
  const x0 = 12, x1 = Math.min(W * 0.5, 190), y = 60;
  const u = (((along() % ROUTE.length) + ROUTE.length) % ROUTE.length) / ROUTE.length;
  cx.strokeStyle = 'rgba(77,123,144,.45)'; cx.lineWidth = 2; cx.lineCap = 'round';
  cx.beginPath(); cx.moveTo(x0, y); for (let i = 0; i <= 20; i++) cx.lineTo(x0 + (x1 - x0) * i / 20, y + Math.sin(i / 20 * Math.PI * 2.2) * 2.5); cx.stroke();
  ROUTE.at.forEach(l => { const p = (l.x + l.w / 2) / ROUTE.length; cx.fillStyle = 'rgba(77,123,144,.6)'; cx.beginPath(); cx.arc(x0 + (x1 - x0) * p, y + Math.sin(p * Math.PI * 2.2) * 2.5, 1.1, 0, Math.PI * 2); cx.fill(); });
  cx.fillStyle = '#E58F7E'; cx.beginPath(); cx.arc(x0 + (x1 - x0) * u, y + Math.sin(u * Math.PI * 2.2) * 2.5, 3.4, 0, Math.PI * 2); cx.fill();
  cx.fillStyle = '#5E6E72'; cx.font = '600 8px Inter, system-ui, sans-serif';
  cx.textAlign = 'left'; cx.fillText(START_NAME, x0, y + 12);
  cx.textAlign = 'right'; cx.fillText(END_NAME, x1, y + 12);
  // the landmark going by
  const c = caption();
  if (c && run.state !== 'over') {
    const y0 = 92;
    cx.globalAlpha = c.a;
    const sub = `${c.l.place} · ${c.l.note}`;
    cx.font = '500 9.5px Inter, system-ui, sans-serif';
    // wrap the note onto a second line when the screen is narrow
    const maxW = W - 40, words = sub.split(' '), lines = [''];
    for (const w of words) { const t = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + w : w; if (cx.measureText(t).width > maxW && lines[lines.length - 1]) lines.push(w); else lines[lines.length - 1] = t; }
    const w2 = Math.max(...lines.map(t => cx.measureText(t).width));
    cx.font = '650 13px Fraunces, Georgia, serif'; const w1 = cx.measureText(c.l.name).width;
    const bw = Math.min(W - 24, Math.max(w1, w2) + 24), bx = (W - bw) / 2, bh = 24 + lines.length * 12;
    cx.fillStyle = 'rgba(246,244,239,.88)';
    cx.beginPath(); cx.roundRect ? cx.roundRect(bx, y0 - 15, bw, bh, 12) : cx.rect(bx, y0 - 15, bw, bh); cx.fill();
    cx.textAlign = 'center';
    cx.fillStyle = '#34474A'; cx.fillText(c.l.name, W / 2, y0 + 1);
    cx.fillStyle = '#5E6E72'; cx.font = '500 9.5px Inter, system-ui, sans-serif';
    lines.forEach((t, i) => cx.fillText(t, W / 2, y0 + 14 + i * 12));
    cx.globalAlpha = 1;
  }
}
// The hint sits on the promenade, left of the Jump button, near the thumb.
function banner(text) {
  const bw = Math.min(200, W - 24 - 104 / scale), bx = 12, y = GROUND + Math.min(56, (H - GROUND) * 0.42);
  cx.fillStyle = 'rgba(52,71,74,.82)';
  cx.beginPath(); cx.roundRect ? cx.roundRect(bx, y - 20, bw, 34, 17) : cx.rect(bx, y - 20, bw, 34); cx.fill();
  cx.fillStyle = '#F8F4F1'; cx.font = '600 12.5px Inter, system-ui, sans-serif'; cx.textAlign = 'center'; cx.fillText(text, bx + bw / 2, y + 1.5);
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
  run.obs.forEach(o => { o.x -= dx * (o.id === 'pigeon' ? 1.06 : 1); });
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
  const at = along(), len = ROUTE.length;
  // The landmark she last passed (its middle behind her, at her spot on screen).
  const lead = OX / landK(L().FAR);
  const now = passedAt(at, lead), laps = Math.floor((at + lead) / len) - Math.floor((run.base + lead) / len);
  const reached = now >= 0 ? ROUTE.at[now].name : null;
  const gained = jogged({ coins: money, seconds, metres, thames: ((at % len) + len) % len });
  const where = reached ? `She got as far as ${reached}${laps > 0 ? ', on another lap of the river' : ''}.` : 'Still on the Westminster stretch.';
  const band = focusBand(S.focus);
  const el = $('jogOver');
  el.innerHTML = `<div class="jogcard">
    <span class="eyebrow">Jog over · ${Math.floor(metres)} m${best ? ' · a new best' : ''}</span>
    <h2>${seconds < 8 ? 'A short one.' : seconds < 40 ? 'A good jog.' : 'What a run.'}</h2>
    <p class="muted">${esc(where)} The next jog starts there.</p>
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

function reset() { run = fresh(); makeClouds(); draw(); renderPanel(); }

function size() {
  if (!cv || !open) return;
  const cw = cv.clientWidth, ch = cv.clientHeight;
  if (!cw || !ch) return;
  // Ocha stays a readable size: at least 260 units wide, at least 240 tall,
  // and never blown up past 2.4x on a big screen (more London shows instead).
  scale = Math.min(cw / 260, ch / 240, 2.4);
  W = cw / scale; H = ch / scale;
  // Upright phones put the path at about two thirds down, leaving the river
  // and the landmarks a tall sky and the thumb a wide promenade to tap on.
  GROUND = H / W > 1.25 ? Math.round(H * 0.64) : Math.round(H - Math.max(48, H * 0.22));
  placeJump(ch);
  dpr = window.devicePixelRatio || 1;
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  cx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  if (run && run.state !== 'running') run.obs = run.obs.filter(o => o.x < W + 20);
  draw();
}

// The Jump button sits on the promenade just under the path, on the right,
// where a thumb rests, rather than at the very bottom edge.
function placeJump(ch) {
  const btn = $('jogJump'); if (!btn) return;
  const pathPx = (GROUND + 9) * scale, size = btn.offsetHeight || 96;
  const want = pathPx + Math.max(24, (ch - pathPx - size) * 0.3);
  btn.style.top = `${Math.round(Math.min(want, ch - size - 24))}px`;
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
      <h1>A run along the Thames</h1>
      <p class="muted">From Westminster towards Canary Wharf, past Big Ben, the London Eye, the National Theatre, King’s College, St Paul’s and Tower Bridge. Jump over cones, puddles, benches and the pigeons, and the river opens up behind the wall. Each jog starts where the last one stopped.</p>
      <button class="btn big" id="jogStart">Start jogging</button>
    </section>
    <div id="jogPanel"></div>`;
  const full = document.createElement('div');
  full.id = 'jogFull'; full.className = 'jogfull'; full.hidden = true;
  full.innerHTML = `
    <canvas id="jogCv" aria-label="Jogging along the Thames. Tap anywhere or press Jump to jump over things on the path and collect coins."></canvas>
    <button class="jogx" id="jogExit" aria-label="End the jog">✕</button>
    <button class="jumpbtn" id="jogJump" aria-label="Jump"><span>▲</span>Jump</button>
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
  on(what => { if (what === 'focus' || what === 'gain' || what === 'reset' || what === 'upgrade' || what === 'rank') renderPanel(); });
  reset();
  // Opening the tab goes straight into the full-screen run; the close button
  // comes back to this page with her focus.
  return { show: () => { renderPanel(); openRun(); }, hide: close };
}
