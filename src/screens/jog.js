// Jog: an endless runner, in the spirit of the browser's offline dinosaur.
// Ocha jogs along the Thames, full screen. London's landmarks go by on the far
// bank in a shuffled order that never repeats one before all have been seen,
// and the day turns slowly from dawn to sunset as she runs. Behind her is the
// river wall; when she jumps the view lifts and the river opens up. Tap anywhere, press the Jump button
// or Space to jump over what is on the path and pick up coins. The longer she
// runs, the more focus she gains. Bumping into something ends the run, and
// everything collected is kept.
import { ochaFail } from '../ui/ocha.js';
import { S, on, jogged } from '../core/store.js';
import { OUTFITS } from '../content/outfits.js';
import { GAP, LEAD, landmark, drawFromBag } from '../content/thames.js';
import { STATUE, STATUES, statueDue, statueNext } from '../content/statues.js';
import { warmFore } from '../ui/jog-fore.js';
import { PLUSH, plushDue } from '../content/plushies.js';
import { toyForJog, friendFile, plushPic } from '../ui/plush-jog.js';
import { statuePic, statueUrl } from '../ui/statue-art.js';
import { focusBand, bandText, jogFocus } from '../sim/focus.js';
import { rankOf, stagesBuilt } from '../sim/campus.js';
import { gbp, jogCoinValue } from '../sim/economy.js';
import { drawLandmark, makeFiller, drawFiller, drawFillerLights, drawBoat } from '../ui/thames-art.js';
import { $, fmt, esc } from '../ui/dom.js';
import { showOcha, hideOcha, ochaIs3d, ochaPlay } from '../ui/ocha.js';
import { sfx } from '../ui/sound.js';

let front = null;   // the promenade in three dimensions (ui/jog-fore.js), once it is ready
const PPM = 44, RISE = 175, DEPTH = 9;   // its measures: units in a metre on the path, how far its horizon lies above its edge, how far away the edge is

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
let run = null; // { state, t, speed, dist, y, vy, obs, coins, got, nextObs, nextCoin, step, scroll, marks, nextX, bag, lastId, seen }
let clouds = [], leaving = null;

const OBSTACLES = [
  { id: 'cone', w: 14, h: 24, from: 0 },
  { id: 'cat', w: 16, h: 17, from: 4 },
  { id: 'bench', w: 38, h: 20, from: 6 },
  { id: 'pigeon', w: 18, h: 14, from: 12 },
  { id: 'board', w: 22, h: 26, from: 20 },
  { id: 'bike', w: 34, h: 28, from: 30 },
];

// One coin is worth more as her campus grows, so a jog always helps a little.
const coinValue = () => jogCoinValue(stagesBuilt(S.levels));

function fresh() {
  return { state: 'ready', t: 0, speed: 160, dist: 0, y: 0, vy: 0, obs: [], coins: [], fore: [], nextFore: 2.4, lastStatue: '', lastPet: -20, viola: false, toys: [], toyAt: rnd(9, 19), told: [], found: [], lastFind: -9, got: 0, nextObs: 1.4, nextCoin: 0.8, step: 0, scroll: 0,
    marks: [], nextX: LEAD, bag: Array.isArray(S.jogBag) ? S.jogBag.slice() : [], lastId: S.jogLast || null, seen: [] };
}
// How far the far bank has slid by, in skyline units.
const along = () => run.scroll * PAR_SKY;

// Landmarks are placed as they come into sight, each taken from the bag, so
// the bag only counts the ones she has actually seen.
let fillSeed = 0;
function placeMarks() {
  const k = landK(L().FAR), o = along();
  while ((run.nextX - o) * k < W + 4) {
    const d = drawFromBag(run.bag, run.lastId), l = landmark(d.id);
    run.bag = d.bag; run.lastId = d.id;
    run.marks.push({ ...l, x: run.nextX, fill: makeFiller(fillSeed++ % 97, GAP - 10) });
    run.nextX += l.w + GAP;
  }
  run.marks = run.marks.filter(m => (m.x + m.w + GAP - o) * k > -20);
  for (const m of run.marks) if (!run.seen.includes(m.name) && (m.x + m.w / 2 - o) * k < OX) run.seen.push(m.name);
}

function makeClouds() {
  clouds = Array.from({ length: 6 }, (_, i) => ({ x: i * 90 + Math.random() * 40, y: 0.1 + Math.random() * 0.45, r: 10 + Math.random() * 10, warm: i % 2 }));
}

// Her real figure runs in a small window of its own, laid over the canvas and
// moved with her jump. The window shows 2.29 m of height; her feet stand
// 12.8% above its lower edge.
const FIG_H = 101, FIG_W = 82; // headroom above her hair for the jump
function placeOcha(cam) {
  const el = $('jogOcha'); if (!el) return;
  const h = FIG_H * scale, w = FIG_W * scale, feet = (GROUND - run.y + cam) * scale;
  if (el.dataset.h !== String(Math.round(h))) { el.style.width = `${w}px`; el.style.height = `${h}px`; el.dataset.h = String(Math.round(h)); }
  el.style.transform = `translate(${(OX * scale - w / 2).toFixed(1)}px, ${(feet - h * (1 - 0.128)).toFixed(1)}px)`;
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

// What the thing she ran into does about it. o.hit = seconds since.
const ease = u => 1 - (1 - u) ** 3;
function drawObstacle(o) {
  const x = o.x, b = GROUND, hit = o.hit;
  cx.save();
  if (hit != null) {
    if (o.id === 'cone' || o.id === 'board' || o.id === 'bike') {
      // it topples forward, the way she was going, with one small bounce
      const h = Math.max(0, hit - 0.15); // her foot catches it first
      const u = Math.min(1, h / 0.42), back = h > 0.42 ? Math.max(0, 0.1 * Math.cos((h - 0.42) * 16) * Math.exp(-(h - 0.42) * 7)) : 0;
      cx.translate(x + o.w, b); cx.rotate((u * u - back) * Math.PI / 2 * 0.96); cx.translate(-(x + o.w), -b);
    } else if (o.id === 'bench') cx.translate(Math.sin(hit * 46) * 2.2 * Math.exp(-hit * 6), 0);
    else if (o.id === 'pigeon') cx.translate(hit * 70, -(hit * 46 + hit * hit * 90));
  }
  switch (o.id) {
    case 'cat': {
      if (front) break;   // a real one sits there, in front of her (foreList)
      cat(x + 8, b, '#E3A56B', false, hit != null ? run.t + hit * 4 : run.t);
      if (hit != null) for (let i = 0; i < 3; i++) { // content, and saying so
        const a = hit - 0.35 - i * 0.45; if (a < 0 || a > 1.3) continue;
        const hx = x + 4 + i * 7 + Math.sin(a * 5 + i) * 2, hy = b - 22 - a * 22, r = 2.6;
        cx.globalAlpha = Math.min(1, (1.3 - a) * 2); cx.fillStyle = '#EE7FA0';
        cx.beginPath(); cx.moveTo(hx, hy + r); cx.bezierCurveTo(hx - r * 2, hy - r * 0.6, hx - r * 0.5, hy - r * 1.6, hx, hy - r * 0.4); cx.bezierCurveTo(hx + r * 0.5, hy - r * 1.6, hx + r * 2, hy - r * 0.6, hx, hy + r); cx.fill(); cx.globalAlpha = 1;
      }
      break;
    }
    case 'cone':
      cx.fillStyle = '#E08A3C'; cx.beginPath(); cx.moveTo(x, b); cx.lineTo(x + o.w / 2, b - o.h); cx.lineTo(x + o.w, b); cx.closePath(); cx.fill();
      cx.fillStyle = '#F8F4F1'; cx.fillRect(x + 4, b - 12, o.w - 8, 3); break;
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
      if (hit == null) { cx.strokeStyle = '#D69B6B'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(x + 8, b - 1 - bob); cx.lineTo(x + 8, b); cx.moveTo(x + 11, b - 1 - bob); cx.lineTo(x + 11, b); cx.stroke(); }
      else { // off it goes, wings beating
        const flap = Math.sin(hit * 34) * 9;
        cx.fillStyle = '#A7B0B6'; cx.beginPath(); cx.moveTo(x + 5, b - 8); cx.quadraticCurveTo(x + 10, b - 12 - flap, x + 17, b - 9 - flap * 1.2); cx.lineTo(x + 13, b - 6); cx.closePath(); cx.fill();
        cx.restore(); cx.save(); // feathers stay behind and drift down
        for (let i = 0; i < 4; i++) { const fy = b - 14 + hit * (16 + i * 5), fx = x + 4 + i * 5 + Math.sin(hit * 4 + i * 2) * 4; if (fy > b - 1) continue; cx.globalAlpha = Math.max(0, 1 - hit / 1.6); cx.fillStyle = '#C9D0D4'; cx.beginPath(); cx.ellipse(fx, fy, 2.4, 0.9, Math.sin(hit * 5 + i), 0, Math.PI * 2); cx.fill(); }
        cx.globalAlpha = 1;
      }
      break;
    }
    case 'board': { // a café's sandwich board: wooden frame, slate, a chalk cup with steam
      const m = x + o.w / 2;
      cx.strokeStyle = '#8A6A4E'; cx.lineWidth = 2; cx.lineCap = 'round';
      cx.beginPath(); cx.moveTo(x + 1, b); cx.lineTo(x + 5, b - o.h + 1); cx.moveTo(x + o.w - 1, b); cx.lineTo(x + o.w - 5, b - o.h + 1); cx.stroke();
      cx.fillStyle = '#B98A62'; cx.beginPath(); cx.roundRect(x + 3, b - o.h, o.w - 6, o.h - 5, 2); cx.fill();
      cx.fillStyle = '#3B4A4C'; cx.beginPath(); cx.roundRect(x + 5, b - o.h + 2, o.w - 10, o.h - 9, 1.2); cx.fill();
      cx.strokeStyle = '#F6F4EF'; cx.lineWidth = 1; cx.lineJoin = 'round';
      cx.beginPath(); cx.moveTo(m - 3.5, b - 15); cx.lineTo(m - 2.6, b - 9.5); cx.lineTo(m + 2.2, b - 9.5); cx.lineTo(m + 3.1, b - 15); cx.closePath(); cx.stroke();
      cx.beginPath(); cx.arc(m + 3.6, b - 12.6, 1.6, -1.2, 1.4); cx.stroke();
      cx.lineWidth = 0.7; cx.beginPath(); cx.moveTo(m - 1.4, b - 17); cx.quadraticCurveTo(m - 2.6, b - 19, m - 1.4, b - 21); cx.moveTo(m + 1.2, b - 17); cx.quadraticCurveTo(m, b - 19, m + 1.2, b - 21); cx.stroke();
      cx.fillStyle = '#F2A2A2'; cx.fillRect(m - 4, b - 7.6, 8, 1);
      break;
    }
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
  if (hit != null && o.id === 'bench' && hit < 1.1) { // that was her shin
    cx.save(); cx.globalAlpha = Math.max(0, 1 - hit / 1.1); cx.fillStyle = '#F3D58A';
    for (let i = 0; i < 3; i++) { const a = hit * 3 + i * 2.1, sx = x + 4 + Math.cos(a) * 11, sy = b - o.h - 10 - hit * 8 + Math.sin(a) * 3; cx.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 1.2 : 3, t = k * Math.PI / 5 + a; cx.lineTo(sx + Math.cos(t) * r, sy + Math.sin(t) * r); } cx.fill(); }
    cx.restore();
  }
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

/* ---------- the day: a full turn, dawn to night and round again ---------- */
// Every run starts at dawn. The light turns slowly through morning, noon,
// golden hour and sunset (about two and a half minutes), then dusk and night
// with stars and a moon, and back to dawn: one turn takes four minutes. The
// sky, sun, moon, river, clouds, lamps, windows and a wash over everything
// follow the hour.
const CYCLE = 240, SUNSET = 0.625;
const DAY = [
  // at: share of the turn; top/mid/low: sky; r1/r2: river near the far bank and near us;
  // tint: wash over the far bank (white = none); cloud; sun: glow colour; lamps: how lit; night: stars and windows
  { at: 0.000, top: '#4A5578', mid: '#B79AB4', low: '#F5C2A2', r1: '#A79AB0', r2: '#56627F', tint: '#D9C3CE', cloud: '#E9B9B6', sun: '#FFD3A8', lamps: 1, night: 0.15 },
  { at: 0.140, top: '#BFD7E4', mid: '#EEEDEA', low: '#FBE0D2', r1: '#B8CCD6', r2: '#7A9BAE', tint: '#FFF6F0', cloud: '#FFFFFF', sun: '#FFECCE', lamps: 0.15, night: 0 },
  { at: 0.310, top: '#97C3DE', mid: '#D6E8F1', low: '#EEF3F0', r1: '#A9CBDC', r2: '#6895AE', tint: '#FFFFFF', cloud: '#FFFFFF', sun: '#FFF7E6', lamps: 0, night: 0 },
  { at: 0.480, top: '#A6BCD5', mid: '#F2D7B6', low: '#F7B487', r1: '#D2B79B', r2: '#7C8AA0', tint: '#F6D9B8', cloud: '#F9D5BA', sun: '#FFC982', lamps: 0.3, night: 0 },
  { at: SUNSET, top: '#4F557E', mid: '#DE8E83', low: '#F59A62', r1: '#C88A7C', r2: '#46506F', tint: '#E3A592', cloud: '#E69A8E', sun: '#FF9C5E', lamps: 1, night: 0.1 },
  { at: 0.700, top: '#2B3358', mid: '#6B5F86', low: '#C9837E', r1: '#6E6788', r2: '#2F3858', tint: '#9C93AE', cloud: '#8E7F9C', sun: '#FF9C5E', lamps: 1, night: 0.55 },
  { at: 0.800, top: '#121A33', mid: '#1F2B4A', low: '#3B4466', r1: '#2E3A5A', r2: '#141C33', tint: '#5F6A90', cloud: '#3E4766', sun: '#E8ECFF', lamps: 1, night: 1 },
  { at: 0.930, top: '#1C2442', mid: '#3E4168', low: '#7A6A8A', r1: '#4A4F72', r2: '#20283F', tint: '#7C7C9E', cloud: '#5E5A7A', sun: '#E8ECFF', lamps: 1, night: 0.8 },
];
DAY.push({ ...DAY[0], at: 1 });
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, u) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * u)).join(',')})`; };
const NUM = new Set(['lamps', 'night']);
function dayAt(t) {
  const p = (t % CYCLE) / CYCLE;
  let i = 0; while (i < DAY.length - 2 && p > DAY[i + 1].at) i++;
  const a = DAY[i], b = DAY[i + 1], f = Math.max(0, Math.min(1, (p - a.at) / (b.at - a.at)));
  const out = { p, sunU: p <= SUNSET + 0.02 ? Math.min(1, p / SUNSET) : null, moonU: p >= 0.66 && p <= 0.98 ? (p - 0.66) / 0.32 : null };
  for (const key of Object.keys(a)) if (key !== 'at') out[key] = NUM.has(key) ? a[key] + (b[key] - a[key]) * f : mix(a[key], b[key], f);
  return out;
}
const rgba = (rgb, al) => rgb.replace('rgb(', 'rgba(').replace(')', `,${al})`);
let day = dayAt(0);
// How strongly the hour's colour washes over things: none for white light,
// more as the light gets deeper (sunset, night).
function washAlpha(rgb) { const [r, g, b] = rgb.match(/\d+/g).map(Number); return Math.max(0, Math.min(0.72, (1 - (r + g + b) / 765) * 1.6)); }

/* ---------- speed: things that do not change are drawn once ---------- */
// A layer is an offscreen canvas at screen resolution, drawn with the same
// functions as the live scene. Layers are made again only when the screen
// size changes.
let cache = {};
function layer(wu, hu, fn, reuse) {
  const r = scale * dpr, pw = Math.max(1, Math.ceil(wu * r)), ph = Math.max(1, Math.ceil(hu * r));
  // repaint an old layer of the same size rather than make a new canvas
  const c = reuse && reuse.c.width === pw && reuse.c.height === ph ? reuse.c : document.createElement('canvas');
  if (c !== (reuse && reuse.c)) { c.width = pw; c.height = ph; }
  const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, pw, ph); g.setTransform(r, 0, 0, r, 0, 0);
  const keep = cx; cx = g;
  try { fn(); } finally { cx = keep; }
  return { c, wu, hu };
}
const blit = (l, x, y) => cx.drawImage(l.c, x, y, l.wu, l.hu);
const STARS = Array.from({ length: 70 }, (_, i) => ({ x: (i * 0.6180339) % 1, y: ((i * 0.37 + (i % 7) * 0.113) % 1), r: 0.5 + (i % 3) * 0.35, ph: i * 1.7 }));
// Where the light sits across the sky: the sun by day, the moon by night.
const skyX = u => W * (0.1 + 0.8 * u);
const lightX = () => day.sunU != null ? skyX(day.sunU) : day.moonU != null ? skyX(day.moonU) : -999;

// The sky (gradient, stars, sun, moon) changes slowly, so it is painted into a
// layer four times a second; the clouds drift over it live.
function paintSky() {
  const { FAR } = L(), cam = 0, arc = u => FAR - 6 - Math.sin(u * Math.PI) * Math.max(60, FAR - 150);
  const g = cx.createLinearGradient(0, 0, 0, FAR);
  g.addColorStop(0, day.top); g.addColorStop(0.55, day.mid); g.addColorStop(1, day.low);
  cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  // stars come out as it gets dark, and twinkle
  if (day.night > 0.05) for (const st of STARS) {
    const y = st.y * (FAR - 60);
    cx.fillStyle = `rgba(255,250,235,${(day.night * (0.45 + 0.55 * Math.abs(Math.sin(run.t * 1.3 + st.ph)))).toFixed(2)})`;
    cx.beginPath(); cx.arc(st.x * W, y, st.r, 0, Math.PI * 2); cx.fill();
  }
  // the sun climbs from low in the east, crosses, and sets in the west
  if (day.sunU != null) {
    const sx = skyX(day.sunU), sy = arc(day.sunU);
    const sg = cx.createRadialGradient(sx, sy, 2, sx, sy, 80);
    sg.addColorStop(0, rgba(day.sun, 0.95)); sg.addColorStop(0.12, rgba(day.sun, 0.75)); sg.addColorStop(0.3, rgba(day.sun, 0.25)); sg.addColorStop(1, rgba(day.sun, 0));
    cx.fillStyle = sg; cx.fillRect(sx - 80, sy - 80, 160, 160);
  }
  // then the moon, a crescent with a soft halo
  if (day.moonU != null) {
    const mx = skyX(day.moonU), my = arc(day.moonU) - 10, fade = Math.min(1, day.moonU * 6, (1 - day.moonU) * 6);
    const mg = cx.createRadialGradient(mx, my, 3, mx, my, 40);
    mg.addColorStop(0, `rgba(232,236,255,${(0.35 * fade).toFixed(2)})`); mg.addColorStop(1, 'rgba(232,236,255,0)');
    cx.fillStyle = mg; cx.fillRect(mx - 40, my - 40, 80, 80);
    // a crescent: the moon's disc less a slightly offset one, kept inside the disc
    cx.save(); cx.beginPath(); cx.arc(mx, my, 8, 0, Math.PI * 2); cx.clip();
    cx.fillStyle = `rgba(246,244,232,${(0.95 * fade).toFixed(2)})`;
    cx.beginPath(); cx.arc(mx, my, 8, 0, Math.PI * 2); cx.arc(mx + 4, my - 2.5, 7, 0, Math.PI * 2); cx.fill('evenodd');
    cx.restore();
  }
}
function drawSky(cam) {
  const { FAR } = L();
  if (!cache.sky || run.t - cache.skyT > 0.25 || run.t < cache.skyT) { cache.sky = layer(W, H, paintSky, cache.sky); cache.skyT = run.t; }
  blit(cache.sky, 0, 0);
  for (const c of clouds) {
    const x = ((c.x - run.scroll * 0.05) % (W + 80) + W + 80) % (W + 80) - 40, y = c.y * (FAR - 110) + 30 + cam * 0.05;
    cx.fillStyle = rgba(day.cloud, c.warm ? 0.5 : 0.75);
    cx.beginPath(); cx.ellipse(x, y, c.r * 1.8, c.r * 0.7, 0, 0, Math.PI * 2); cx.ellipse(x + c.r * 0.8, y - c.r * 0.35, c.r, c.r * 0.6, 0, 0, Math.PI * 2); cx.fill();
  }
}

function drawFarBank(cam) {
  const { FAR } = L(), base = FAR + cam * PAR_SKY, k = landK(FAR);
  // far haze: the rest of London, pale, barely moving
  cx.fillStyle = 'rgba(196,190,206,.45)';
  const hz = (run.scroll * 0.1) % 120;
  for (let x = -hz - 120; x < W + 120; x += 30) { const h = 18 + ((x + hz + 1200) * 7 % 23); cx.fillRect(x, base - h * k - 6, 24, h * k + 6); }
  // landmarks and the ordinary city between them, each drawn once into its
  // own layer (the Eye turns, so it is drawn live)
  const o = along(), top = 200 * k + 2, key = `${scale}|${dpr}|${k}`;
  const lights = day.night > 0.2 ? Math.min(1, (day.night - 0.2) * 1.6) : 0;
  for (const m of run.marks) {
    const x = (m.x - o) * k;
    if (x + (m.w + GAP) * k < -10 || x > W + 10) continue;
    if (m.key !== key) {
      m.key = key; m.lit = null;
      m.img = layer((m.w + GAP) * k + 2, top + 2, () => {
        drawFiller(cx, m.fill, m.w * k, top, k);
        if (m.id !== 'eye') drawLandmark(cx, m.id, 0, top, k, 0);
        // light from the right and above, a violet shade towards the water: nothing stays one flat colour
        cx.globalCompositeOperation = 'source-atop';
        const sh = cx.createLinearGradient((m.w + GAP) * k, 0, (m.w + GAP) * k - 60, top);
        sh.addColorStop(0, 'rgba(255,233,201,.22)'); sh.addColorStop(0.55, 'rgba(255,233,201,0)'); sh.addColorStop(1, 'rgba(96,74,128,.26)');
        cx.fillStyle = sh; cx.fillRect(0, 0, (m.w + GAP) * k + 2, top + 2);
        cx.globalCompositeOperation = 'source-over';
      });
    }
    blit(m.img, x, base - top);
    if (m.id === 'eye') drawLandmark(cx, m.id, x, base, k, run.t);
  }
  // the far embankment wall
  cx.fillStyle = '#B9B1A4'; cx.fillRect(0, base, W, 3);
  // the light of the hour on the buildings
  const wa = washAlpha(day.tint);
  if (wa > 0.01) {
    const tg = cx.createLinearGradient(0, base - 190 * k, 0, base);
    tg.addColorStop(0, rgba(day.tint, 0)); tg.addColorStop(0.35, rgba(day.tint, wa)); tg.addColorStop(1, rgba(day.tint, wa));
    cx.fillStyle = tg; cx.fillRect(0, base - 190 * k, W, 190 * k + 3);
  }
  // after dark, windows light up across the river
  if (lights) {
    cx.globalAlpha = lights;
    for (const m of run.marks) {
      const x = (m.x - o) * k;
      if (x + (m.w + GAP) * k < -10 || x > W + 10) continue;
      if (!m.lit) m.lit = layer((m.w + GAP) * k + 2, top + 2, () => drawFillerLights(cx, m.fill, m.w * k, top, k, 1));
      blit(m.lit, x, base - top);
    }
    cx.globalAlpha = 1;
  }
}

function drawRiver(cam) {
  const { FAR, WALLTOP } = L(), top = FAR + cam * PAR_SKY + 3, bottom = WALLTOP + cam + 30;
  const g = cx.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, day.r1); g.addColorStop(1, day.r2);
  cx.fillStyle = g; cx.fillRect(0, top, W, bottom - top);
  // glints, the sun's path on the water nearest the sun
  const depth = bottom - top;
  for (let i = 0; i < 26; i++) {
    const row = (i * 37) % 11 / 11, y = top + 3 + row * (depth - 6);
    const x = ((i * 53 - run.scroll * PAR_RIVER * (0.6 + row * 0.6) - run.t * 6) % (W + 40) + W + 40) % (W + 40) - 20;
    const tw = 0.4 + 0.6 * Math.abs(Math.sin(run.t * 2 + i));
    const near = Math.abs(x - lightX()) < W * 0.3 ? 1 : 0.5;
    cx.fillStyle = rgba(day.sun, (0.2 + 0.55 * tw * near).toFixed(2));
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
  if (!cache.wall) cache.wall = layer(W + 18, PATH - WALLTOP, () => {
    const T = 0, PH = PATH - WALLTOP, w = W + 18;
    const wg = cx.createLinearGradient(0, T, 0, PH); wg.addColorStop(0, '#E6DDD0'); wg.addColorStop(0.6, '#D0C5B6'); wg.addColorStop(1, '#B9A9A6');
    cx.fillStyle = wg; cx.fillRect(0, T + 17, w, PH - 17);
    cx.fillStyle = '#C3B9AA'; cx.fillRect(0, T + 17, w, 1.5);
    cx.fillStyle = '#DDD5C9';
    for (let x = 0; x < w; x += 9) { cx.beginPath(); cx.moveTo(x + 2, T + 17); cx.quadraticCurveTo(x, T + 11, x + 3, T + 5); cx.lineTo(x + 6, T + 5); cx.quadraticCurveTo(x + 9, T + 11, x + 7, T + 17); cx.fill(); }
    cx.fillStyle = '#E3DBCF'; cx.fillRect(0, T, w, 5); cx.fillStyle = '#C9BFB0'; cx.fillRect(0, T + 4, w, 1);
  });
  blit(cache.wall, -(s % 9), WALLTOP);
  // lamps every 120 units, lights strung between them: one layer, painted
  // again only when the lamps brighten or dim
  const gap = 120, lq = Math.round(day.lamps * 10) / 10;
  if (!cache.lamps || cache.lampsQ !== lq) {
    cache.lampsQ = lq;
    cache.lamps = layer(W + 2 * gap + 80, 66, () => paintLamps(W + 2 * gap + 80, gap, lq), cache.lamps);
  }
  blit(cache.lamps, -(s % gap) - 80, WALLTOP - 64);
}
// Life along the wall, one layer repeated: plane trees on the path side,
// flower boxes on the coping. The cats are drawn live so a tail can move.
const DECO = 480, DB = 96;
function tree(x, base, h, r) {
  cx.fillStyle = '#7A6652'; cx.beginPath(); cx.moveTo(x - 2.2, base); cx.lineTo(x - 1.4, base - h); cx.lineTo(x + 1.4, base - h); cx.lineTo(x + 2.2, base); cx.fill();
  cx.strokeStyle = '#7A6652'; cx.lineWidth = 1.2; cx.beginPath(); cx.moveTo(x, base - h + 6); cx.lineTo(x - 7, base - h - 5); cx.moveTo(x, base - h + 3); cx.lineTo(x + 6, base - h - 7); cx.stroke();
  for (const [dx, dy, rr, c, d] of [[-9, -2, 0.8, '#7FA98A', '#55806F'], [8, -4, 0.85, '#8DB592', '#5F8A74'], [0, -12, 1, '#A3C79F', '#6C9A80'], [-5, -9, 0.7, '#A6C8A8', '#7AA68A'], [6, -13, 0.6, '#C4DDB6', '#8DB592']]) {
    const cxm = x + dx, cym = base - h - 6 + dy, g = cx.createRadialGradient(cxm + r * rr * 0.4, cym - r * rr * 0.45, 1, cxm, cym, r * rr);
    g.addColorStop(0, c); g.addColorStop(1, d); cx.fillStyle = g; cx.beginPath(); cx.arc(cxm, cym, r * rr, 0, Math.PI * 2); cx.fill();
  }
}
function flowerBox(x, base, w, seed) {
  cx.fillStyle = '#6F8F7A'; for (let i = 0; i < w; i += 3) { cx.beginPath(); cx.ellipse(x + i + 1.5, base - 5.5 - ((i + seed) % 4) * 0.5, 2.6, 3, 0, 0, Math.PI * 2); cx.fill(); }
  const cols = ['#F2A2A2', '#F7CBC3', '#F3D58A', '#FFFFFF', '#C9A6D8'];
  for (let i = 0; i < w - 1; i += 2.4) { cx.fillStyle = cols[(Math.floor(i * 3) + seed) % cols.length]; cx.beginPath(); cx.arc(x + i + 1.2, base - 6.5 - ((i * 7 + seed) % 5) * 0.8, 1.25, 0, Math.PI * 2); cx.fill(); }
  cx.fillStyle = '#9C6F55'; cx.beginPath(); cx.roundRect(x - 1, base - 4.5, w + 2, 4.5, 1); cx.fill(); cx.fillStyle = '#B98568'; cx.fillRect(x - 1, base - 4.5, w + 2, 1.2);
}
function cat(x, base, col, lying, t) {
  cx.fillStyle = col; cx.strokeStyle = col; cx.lineCap = 'round'; cx.lineWidth = 1.5;
  const sway = Math.sin(t * 1.6 + x) * 2.2;
  if (lying) {
    cx.beginPath(); cx.ellipse(x, base - 3, 8, 3.2, 0, 0, Math.PI * 2); cx.fill();
    cx.beginPath(); cx.arc(x - 8, base - 4.4, 3.1, 0, Math.PI * 2); cx.fill();
    cx.beginPath(); cx.moveTo(x - 10.6, base - 6); cx.lineTo(x - 10, base - 9.2); cx.lineTo(x - 8.4, base - 7); cx.moveTo(x - 7.4, base - 7); cx.lineTo(x - 6, base - 9.2); cx.lineTo(x - 5.4, base - 6); cx.fill();
    cx.beginPath(); cx.moveTo(x + 7, base - 2.5); cx.quadraticCurveTo(x + 13, base - 2 + sway * 0.3, x + 12, base - 6 - sway * 0.6); cx.stroke();
  } else {
    cx.beginPath(); cx.ellipse(x, base - 5.5, 4.2, 5.5, 0, 0, Math.PI * 2); cx.fill();
    cx.beginPath(); cx.arc(x - 0.6, base - 12.6, 3.2, 0, Math.PI * 2); cx.fill();
    cx.beginPath(); cx.moveTo(x - 3.4, base - 14); cx.lineTo(x - 2.8, base - 17.6); cx.lineTo(x - 1, base - 15.2); cx.moveTo(x + 0.2, base - 15.2); cx.lineTo(x + 1.8, base - 17.6); cx.lineTo(x + 2.4, base - 14); cx.fill();
    cx.beginPath(); cx.moveTo(x + 3.6, base - 1.2); cx.quadraticCurveTo(x + 9, base - 1 + sway * 0.2, x + 8.5 + sway * 0.5, base - 6); cx.stroke();
  }
}
function drawDeco() {
  const { WALLTOP, PATH } = L(), s = run.scroll;
  if (!cache.deco) cache.deco = layer(W + 2 * DECO, DB + (PATH - WALLTOP) + 2, () => {
    for (let x0 = 0; x0 < W + 2 * DECO; x0 += DECO) {
      for (const tx of [60, 300]) { const by = DB + (PATH - WALLTOP); cx.fillStyle = shadow(x0 + tx, by, 26); cx.beginPath(); cx.ellipse(x0 + tx - 10, by - 0.5, 16, 2, 0, 0, Math.PI * 2); cx.fill(); }
      tree(x0 + 60, DB + (PATH - WALLTOP), 78, 13); tree(x0 + 300, DB + (PATH - WALLTOP), 70, 11.500);
      flowerBox(x0 + 150, DB, 26, 1); flowerBox(x0 + 392, DB, 20, 3); flowerBox(x0 + 16, DB, 16, 2);
    }
  });
  blit(cache.deco, -(s % DECO) - DECO, WALLTOP - DB);
  for (let x = -(s % DECO) - DECO; x < W + 20; x += DECO) {
    if (x + 236 > -20 && x + 236 < W + 20) cat(x + 236, WALLTOP, '#E3A56B', false, run.t);
    if (x + 452 > -20 && x + 452 < W + 20) cat(x + 452, WALLTOP, '#5E5A5C', true, run.t);
  }
}

function paintLamps(w, gap, lamps) {
  const B = 64;   // the wall top, in the layer
  cx.strokeStyle = 'rgba(80,90,92,.5)'; cx.lineWidth = 0.5;
  for (let x = 40; x < w; x += gap) {
    cx.beginPath(); cx.moveTo(x, B - 44); cx.quadraticCurveTo(x + gap / 2, B - 26, x + gap, B - 44); cx.stroke();
    for (let b = 1; b < 12; b++) {
      const u = b / 12, bx = x + gap * u, by = (1 - u) * (1 - u) * (B - 44) + 2 * (1 - u) * u * (B - 26) + u * u * (B - 44);
      cx.fillStyle = `rgba(255,226,160,${(0.45 + 0.5 * lamps).toFixed(2)})`; cx.beginPath(); cx.arc(bx, by + 1.2, 1, 0, Math.PI * 2); cx.fill();
    }
  }
  for (let x = 40; x < w; x += gap) {
    cx.fillStyle = '#3F4A48';
    cx.fillRect(x - 3, B - 6, 6, 6);              // plinth with the dolphins
    cx.beginPath(); cx.ellipse(x, B - 8, 4, 3, 0, 0, Math.PI * 2); cx.fill();
    cx.fillRect(x - 1, B - 42, 2, 34);             // post
    cx.fillRect(x - 3, B - 42, 6, 1.5);
    const gl = cx.createRadialGradient(x, B - 47, 0.5, x, B - 47, 6 + 10 * lamps);
    gl.addColorStop(0, `rgba(255,232,170,${(0.25 + 0.7 * lamps).toFixed(2)})`); gl.addColorStop(1, 'rgba(255,232,170,0)');
    cx.fillStyle = gl; cx.fillRect(x - 16, B - 63, 32, 32);
    cx.fillStyle = '#FBEBC4'; cx.beginPath(); cx.arc(x, B - 47, 3.6, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = '#3F4A48'; cx.beginPath(); cx.moveTo(x - 2.4, B - 50); cx.lineTo(x, B - 54); cx.lineTo(x + 2.4, B - 50); cx.fill();
  }
}

// A cast shadow: violet and strong at the foot of the thing, warming and fading as it falls to the left.
function shadow(x, y, len) {
  const g = cx.createLinearGradient(x, y, x - len, y);
  g.addColorStop(0, 'rgba(84,62,120,.34)'); g.addColorStop(0.6, 'rgba(150,96,110,.14)'); g.addColorStop(1, 'rgba(226,150,110,0)');
  return g;
}
function drawPaving() {
  const { PATH } = L(), s = run.scroll;
  const top = GROUND + 9, bot = H + 80;
  // the riverside path, the kerb, and the wide promenade nearer to us in big
  // slabs drawn in perspective; one layer, slid along by one slab at most
  if (!cache.paving) cache.paving = layer(W + 34, bot - PATH, () => {
    const w = W + 34, oy = PATH, t = top - oy, b = bot - oy;
    const pg = cx.createLinearGradient(0, 0, 0, GROUND + 6 - oy); pg.addColorStop(0, '#C9B8B4'); pg.addColorStop(0.35, '#E6DBCD'); pg.addColorStop(1, '#F3EADC');
    cx.fillStyle = pg; cx.fillRect(0, 0, w, GROUND + 6 - oy);
    cx.fillStyle = '#DCD1C4'; for (let x = 0; x < w; x += 34) cx.fillRect(x, GROUND - 3 - oy, 16, 1.4);
    cx.fillStyle = '#CFC4B6'; cx.fillRect(0, GROUND + 6 - oy, w, 3);
    const g = cx.createLinearGradient(0, t, 0, H - oy);
    g.addColorStop(0, '#EADFCF'); g.addColorStop(0.5, '#D9CAB8'); g.addColorStop(1, '#BFA9A6');
    cx.fillStyle = g; cx.fillRect(0, t, w, b - t);
    const vx = W * 0.5, vy = t - 160, f = (b - vy) / (t - vy);
    cx.strokeStyle = 'rgba(160,148,132,.35)'; cx.lineWidth = 0.8;
    for (let x = -340; x < w + 340; x += 34) { cx.beginPath(); cx.moveTo(x, t); cx.lineTo(vx + (x - vx) * f, b); cx.stroke(); }
    for (let r = 1; r < 6; r++) { const y = t + (r * r) * 6.5; if (y < b) { cx.beginPath(); cx.moveTo(0, y); cx.lineTo(w, y); cx.stroke(); } }
  });
  blit(cache.paving, -(s % 34), PATH);
  if (front) return;   // everything nearer than the edge is drawn by ui/jog-fore.js
  // plane trees stand just out of sight in front: their shade drifts by a bit
  // faster than the path, and a round iron grate now and then (one layer)
  const fs = s * 1.3, per = 260;
  if (!cache.shade) cache.shade = layer(W + 2 * per + 100, 130, () => {
    for (let j = 0; j * per < W + 2 * per; j++) {
      const x = j * per + 60, y = 26;
      cx.fillStyle = 'rgba(120,128,110,.08)';
      for (let d = 0; d < 7; d++) { const a = (j * 7 + d) * 1.7; cx.beginPath(); cx.ellipse(x + Math.cos(a) * 34, y + Math.sin(a) * 12, 22 + (d % 3) * 6, 8 + (d % 2) * 3, 0, 0, Math.PI * 2); cx.fill(); }
      cx.strokeStyle = 'rgba(70,80,78,.45)'; cx.lineWidth = 1;
      cx.beginPath(); cx.ellipse(x + 10, y + 60, 26, 8, 0, 0, Math.PI * 2); cx.stroke();
      cx.beginPath(); cx.ellipse(x + 10, y + 60, 17, 5, 0, 0, Math.PI * 2); cx.stroke();
      for (let r = 0; r < 12; r++) { const a = r * Math.PI / 6; cx.beginPath(); cx.moveTo(x + 10 + Math.cos(a) * 17, y + 60 + Math.sin(a) * 5); cx.lineTo(x + 10 + Math.cos(a) * 26, y + 60 + Math.sin(a) * 8); cx.stroke(); }
    }
  });
  blit(cache.shade, -(fs % per) - per, top + 20);
  drawFore(top);
}

/* ---------- the promenade nearer to us: things that go by in front ---------- */
// Each thing is painted once into its own small layer (base at the middle of its bottom edge) and slid past
// a little faster than the path. Statues are rare and never the same twice running; each wears a small plate.
const BRONZE = '#5E6B5F', BRONZE_L = '#84927F', STONE = '#CFC4B4', STONE_D = '#A99C8C';
const bronze = () => { const g = cx.createLinearGradient(-20, 0, 20, 0); g.addColorStop(0, '#3F4A42'); g.addColorStop(0.6, BRONZE); g.addColorStop(1, BRONZE_L); return g; };
const FORE = {
  tub() { cx.fillStyle = shadow(0, 1, 30); cx.beginPath(); cx.ellipse(-8, 1, 28, 5.5, 0, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = '#B9A994'; cx.beginPath(); cx.moveTo(-16, -16); cx.lineTo(16, -16); cx.lineTo(12, 0); cx.lineTo(-12, 0); cx.closePath(); cx.fill(); cx.fillStyle = '#CDBFAB'; cx.fillRect(-17, -18, 34, 3.5);
    cx.fillStyle = '#6F8F7A'; for (let i = -14; i <= 14; i += 4) { cx.beginPath(); cx.ellipse(i, -22 - Math.abs(i % 3), 5, 6, 0, 0, Math.PI * 2); cx.fill(); }
    const fc = ['#F2A2A2', '#FFFFFF', '#F3D58A', '#F7CBC3', '#C9A6D8']; for (let i = 0; i < 14; i++) { cx.fillStyle = fc[i % 5]; cx.beginPath(); cx.arc(-14 + i * 2.1 + (i % 2), -23 - ((i * 5) % 7), 2, 0, Math.PI * 2); cx.fill(); } },
  trough() { // a long cast-iron trough of lavender and tulips
    cx.fillStyle = shadow(0, 1, 44); cx.beginPath(); cx.ellipse(-10, 1, 40, 5, 0, 0, Math.PI * 2); cx.fill();
    const g = cx.createLinearGradient(-30, 0, 30, 0); g.addColorStop(0, '#34443E'); g.addColorStop(1, '#55685E'); cx.fillStyle = g; cx.beginPath(); cx.roundRect(-30, -13, 60, 13, 2); cx.fill(); cx.fillStyle = '#6E8278'; cx.fillRect(-31, -15, 62, 2.5);
    for (let i = 0; i < 16; i++) { const x = -27 + i * 3.6; cx.strokeStyle = '#5E8A68'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(x, -15); cx.lineTo(x + (i % 3 - 1), -24 - (i % 4) * 2); cx.stroke(); cx.fillStyle = i % 3 ? '#9C86DE' : i % 2 ? '#F6A27A' : '#EE7FA0'; cx.beginPath(); cx.ellipse(x + (i % 3 - 1), -26 - (i % 4) * 2, 1.7, 3, 0, 0, Math.PI * 2); cx.fill(); } },
  scarfbench() { cx.fillStyle = shadow(24, 2, 40); cx.beginPath(); cx.ellipse(-6, 2, 38, 5.5, 0, 0, Math.PI * 2); cx.fill();
    cx.fillStyle = '#3F5A4E'; cx.fillRect(-22, -12, 3, 12); cx.fillRect(19, -12, 3, 12); cx.fillRect(-23, -26, 2.5, 14); cx.fillRect(20.5, -26, 2.5, 14);
    cx.fillStyle = '#B7794B'; cx.fillRect(-24, -14, 48, 3.5); cx.fillRect(-24, -21, 48, 3); cx.fillRect(-24, -27, 48, 3);
    cx.fillStyle = '#F2A2A2'; cx.beginPath(); cx.moveTo(6, -28); cx.lineTo(13, -28); cx.lineTo(12, -13); cx.lineTo(7, -15); cx.closePath(); cx.fill(); },
  books() { // a second-hand book table, as under Waterloo Bridge: trestles, rows of spines, a crate
    cx.fillStyle = shadow(30, 2, 60); cx.beginPath(); cx.ellipse(-6, 2, 50, 6, 0, 0, Math.PI * 2); cx.fill();
    cx.strokeStyle = '#6E5642'; cx.lineWidth = 2; cx.beginPath(); for (const x of [-30, 30]) { cx.moveTo(x - 6, 0); cx.lineTo(x, -17); cx.lineTo(x + 6, 0); } cx.stroke();
    const g = cx.createLinearGradient(0, -22, 0, -16); g.addColorStop(0, '#C9A57E'); g.addColorStop(1, '#9A7A5A'); cx.fillStyle = g; cx.fillRect(-42, -21, 84, 5);
    const cols = ['#B24E57', '#F3D58A', '#5B7FB8', '#F6F1E6', '#6F8F7A', '#C9A6D8', '#E58F6C', '#3F5363'];
    for (let r = 0; r < 2; r++) for (let i = 0; i < 26; i++) { cx.fillStyle = cols[(i * 3 + r * 5 + (i >> 2)) % cols.length]; cx.fillRect(-40 + i * 3.1 + r * 0.8, -21 - 4.5 - r * 1.2, 2.5, 4.5 + (i % 3) * 0.6); }
    cx.fillStyle = '#A9825E'; cx.fillRect(-54, -10, 14, 10); cx.fillStyle = '#8A6A4E'; cx.fillRect(-54, -6, 14, 1); for (let i = 0; i < 5; i++) { cx.fillStyle = cols[(i * 2 + 1) % cols.length]; cx.save(); cx.translate(-52 + i * 2.5, -10); cx.rotate(-0.12); cx.fillRect(0, -5, 2, 6); cx.restore(); } },
  beers() { // a pub's picnic bench with two pints left in the sun
    cx.fillStyle = shadow(26, 2, 50); cx.beginPath(); cx.ellipse(-6, 2, 42, 6, 0, 0, Math.PI * 2); cx.fill();
    cx.strokeStyle = '#8A6A4E'; cx.lineWidth = 2.6; cx.beginPath(); cx.moveTo(-22, 0); cx.lineTo(-10, -22); cx.moveTo(22, 0); cx.lineTo(10, -22); cx.stroke();
    cx.fillStyle = '#B98A62'; cx.fillRect(-32, -11, 64, 3.2); cx.fillStyle = '#C9A57E'; cx.fillRect(-24, -25, 48, 4);
    for (const x of [-9, 6]) { cx.fillStyle = '#E9A93C'; cx.fillRect(x, -34, 6, 9); cx.fillStyle = '#FFF6E2'; cx.fillRect(x - 0.4, -36, 6.8, 2.6); cx.strokeStyle = 'rgba(255,255,255,.7)'; cx.lineWidth = 0.8; cx.strokeRect(x, -36, 6, 11); } },
  circle() { // stone seats in a ring round a low bronze, as in the library's forecourt
    cx.fillStyle = shadow(30, 3, 60); cx.beginPath(); cx.ellipse(-8, 3, 46, 7, 0, 0, Math.PI * 2); cx.fill();
    for (const [x, y, w] of [[-34, -2, 16], [-12, 3, 20], [16, 2, 18], [36, -3, 12]]) { const g = cx.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, STONE_D); g.addColorStop(1, STONE); cx.fillStyle = g; cx.beginPath(); cx.roundRect(x - w / 2, y - 9, w, 9, 2); cx.fill(); cx.fillStyle = '#E2D8C8'; cx.fillRect(x - w / 2, y - 10, w, 2); }
    cx.fillStyle = bronze(); cx.beginPath(); cx.moveTo(-6, -8); cx.bezierCurveTo(-14, -22, -2, -34, 4, -24); cx.bezierCurveTo(12, -30, 14, -14, 6, -8); cx.closePath(); cx.fill(); cx.fillStyle = '#F3EADC'; cx.beginPath(); cx.arc(1, -19, 3, 0, Math.PI * 2); cx.fill(); },
};
const FW = 150, FH = 140; // a thing's layer: base at (FW / 2, FH - 12)
function foreLayer(kind) {
  return (cache.fore ||= {})[kind] ||= layer(FW, FH, () => { cx.save(); cx.translate(FW / 2, FH - 12); FORE[kind](); cx.restore(); });
}
// A statue: its drawing (made once into a picture) over a small name plate. A new find wears a ribbon.
const SW = 170, SH = 160;
function statueLayer(id, fresh) {
  const im = statuePic(id); if (!im.complete || !im.naturalWidth) return null;
  const key = id + (fresh ? '+' : '');
  return (cache.statue ||= {})[key] ||= layer(SW, SH, () => {
    const st = STATUE[id];
    cx.drawImage(im, SW / 2 - 50, SH - 24 - 116.7, 100, 125);
    cx.textAlign = 'center'; cx.font = '650 6px Inter, system-ui, sans-serif'; const sub = `${st.by.split(',')[0]} · ${st.year}`;
    const w = Math.min(SW - 4, Math.max(cx.measureText(st.name).width, cx.measureText(sub).width * 0.8) + 12);
    cx.fillStyle = 'rgba(255,250,246,.95)'; cx.beginPath(); cx.roundRect(SW / 2 - w / 2, SH - 21, w, 15, 3); cx.fill();
    cx.fillStyle = '#4A3A5C'; cx.fillText(st.name, SW / 2, SH - 14.4, w - 6); cx.font = '500 4.8px Inter, system-ui, sans-serif'; cx.fillStyle = '#6A5C80'; cx.fillText(sub, SW / 2, SH - 8.6, w - 6);
    if (fresh) { const g = cx.createLinearGradient(SW / 2 - 34, 0, SW / 2 + 34, 0); g.addColorStop(0, '#C4552F'); g.addColorStop(0.5, '#C24A78'); g.addColorStop(1, '#7654BE');
      cx.fillStyle = g; cx.beginPath(); cx.roundRect(SW / 2 - 36, SH - 35, 72, 11, 5.5); cx.fill();
      cx.fillStyle = '#fff'; cx.font = '700 5.6px Inter, system-ui, sans-serif'; cx.fillText('NEW · FOR HER SHELF', SW / 2, SH - 27.4); }
  });
}
// What stands on the promenade. x in metres from the middle of the screen, z metres away; dy: how far below the edge its foot is seen.
// Only one or two are in sight at a time, large and low, so she, the coins and what she must jump over stay clear.
const KINDS = {
  books: { dy: 128, yaw: [.12, .3], old: 'books' }, bench: { dy: 122, yaw: [-1.05, -.7], alt: [.6, .95], old: 'scarfbench' },
  pub: { dy: 132, yaw: [-1.15, -.85], alt: [.8, 1.1], old: 'beers' }, foxglove: { dy: 150, yaw: [-.35, .35], old: 'trough' },
};
const PETS = ['corgi', 'spaniel', 'cat', 'corgi', 'spaniel'];
const zOf = (dy, h = 0) => DEPTH * Math.min(RISE / (RISE + dy * Math.min(1, (H - GROUND - 9) / 194)), h ? 1 - h * PPM / RISE : 1);   // on a shorter screen a little farther off; no higher than the edge
const xOnScreen = f => W / 2 + f.x * PPM * DEPTH / f.z;
const edgeX = z => (W / 2) * z / (PPM * DEPTH);   // half the width of the picture there, in metres
// Statues are finds. One she has run far enough for (kilometres in all, this jog counted) comes by once and is hers
// when it reaches the middle of the screen; now and then one she already has goes by again.
function stepFore(dx) {
  run.fore.forEach(f => { f.x -= dx; if (f.fresh && !f.got && f.x < 0) { f.got = true; run.found.push(f.statue); sfx('title'); } if (f.toy && !f.got && f.x < edgeX(f.z) * .12) { f.got = true; f.up = 0; run.toys.push(f.toy); sfx('title'); } });
  run.nextFore -= dx;
  if (run.nextFore > 0) return;
  if (sendToy()) return;
  const have = [...(S.statues || []), ...run.found], coming = run.fore.some(f => f.fresh);
  const due = !coming && run.t > 5 && run.t - run.lastFind > 14 ? statueDue(have, (S.jogTotal || 0) + run.dist) : null;
  let statue = null, isNew = false;
  if (due && statuePic(due.id).complete) { statue = due.id; isNew = true; run.lastFind = run.t; }
  else if (run.t > 12 && have.length > 1 && Math.random() < 0.09) { const pool = have.filter(k => k !== run.lastStatue); statue = run.lastStatue = pool[Math.floor(Math.random() * pool.length)]; statuePic(statue); }
  run.nextFore = rnd(5.5, 9);
  if (statue) { const z = zOf(128); run.fore.push({ statue, fresh: isNew, z, x: edgeX(z) + 1.2 }); return; }
  let kind; const names = Object.keys(KINDS); do { kind = names[Math.floor(Math.random() * names.length)]; } while (kind === run.lastFore); run.lastFore = kind;
  const k = KINDS[kind], z = zOf(k.dy + rnd(-8, 8), front ? front.HEIGHT[kind] : 0), yaw = rnd(...(k.alt && Math.random() < .5 ? k.alt : k.yaw)), it = { kind, z, yaw, x: edgeX(z) + 1.7, seed: Math.random() };
  run.fore.push(it);
  if (front && kind === 'bench' && Math.random() < .5) run.fore.push({ kind: 'sitcat', z, y: .466, yaw: yaw > 0 ? -.5 : -1.1, x: it.x - .1, seed: Math.random(), mind: 1 });   // the bench is taken
  if (front && run.t - run.lastPet > 5) sendPet(kind);
}
// Soft toys are finds too, and a secret: one more can turn up for every ten buildings in her town (content/plushies.js). It sits on
// the promenade by itself and is hers when it reaches the middle of the screen. Its body is sewn while she runs.
let sewing = null;
const toyNext = () => plushDue([...S.plushies, ...run.toys], stagesBuilt(S.levels));
function sewToy() { const d = toyNext(); if (!d || (sewing && sewing.id === d.id)) return; const w = sewing = { id: d.id, body: null, pic: null }; toyForJog(d.id).then(b => { w.body = b; }).catch(() => { /* the picture will do */ }); const im = new Image(); im.src = plushPic(d.id); w.pic = im; }
function sendToy() {
  const d = run.t > run.toyAt && toyNext(); if (!d || run.fore.some(f => f.fresh || f.toy || (f.pet && f.x > -edgeX(f.z)))) return false; sewToy(); const w = sewing, kind = 'toy:' + d.id;
  if (front ? !w.body : !w.pic.complete) return false; if (front) front.joinToy(kind, w.body);
  const z = zOf(142, front ? front.HEIGHT[kind] : 0); run.fore.push({ toy: d.id, kind, z, yaw: -.12, x: edgeX(z) + 1, seed: Math.random() }); run.nextFore = rnd(5.5, 7); run.toyAt = run.t + 45; return true;
}
// The animals of the toys she owns come by often: she knows them now.
const friends = () => S.plushies.map(id => PLUSH[id]).filter(p => p && front && front.pets.includes(p.kind));
function bringFriends() { for (const id of S.plushies) { const p = PLUSH[id]; if (p) friendFile(p.kind).then(b => { if (b && front && !front.pets.includes(p.kind)) front.join(b); }); } }
// The first thing is there before she sets off, with company
function setOut() {
  const kind = Math.random() < .5 ? 'books' : 'bench', z = zOf(KINDS[kind].dy, .9); run.lastFore = kind;
  run.fore.push({ kind, z, yaw: kind === 'books' ? .2 : -.9, x: .15, seed: .4 }, kind === 'books' ? { kind: 'corgi', pet: 1, z: zOf(172, .62), yaw: Math.PI + .5, x: .95, v: 0, seed: .6, mind: 1 } : { kind: 'sitcat', z, y: .466, yaw: -1.1, x: .05, seed: .4, mind: 1 });
}
// Dogs and cats have somewhere to be: they go the same way as she does, a little slower, so she passes them slowly.
// Viola, a white husky, is rare: once in a jog at most, and not in every jog.
function sendPet(beside) {
  if (run.fore.some(f => f.pet || f.toy) || (run.t > run.toyAt - 6 && toyNext())) return;   // a toy sits by itself, so the path is kept clear for it
  const mine = friends(), pal = mine.length && Math.random() < Math.min(.72, .42 + mine.length * .04) ? mine[Math.floor(Math.random() * mine.length)] : null;
  const viola = !pal && !run.viola && run.t > 25 && Math.random() < .07; let kind = viola ? 'husky' : pal && !(mine.length > 1 && pal.kind === run.lastKind) ? pal.kind : PETS[Math.floor(Math.random() * PETS.length)]; if (kind === run.lastKind && !(pal && pal.kind === kind)) kind = kind === 'corgi' ? 'spaniel' : 'corgi';
  run.lastPet = run.t; run.lastKind = kind; if (viola || kind === 'husky') run.viola = true;
  const h = front.HEIGHT[kind], z = zOf({ husky: 172, cat: 176, tabby: 176, lilac: 176, raven: 178 }[kind] || 170, h), pace = run.speed / PPM;
  if (kind !== 'husky' && kind !== 'horse' && kind !== 'pelican' && beside === 'pub' && Math.random() < .5) { run.fore.push({ kind, pet: 1, z, yaw: Math.PI + .5, x: edgeX(z) + 1.1, v: 0, seed: Math.random(), mind: 1 }); return; }   // waits by the table
  const cat = kind === 'cat' || kind === 'tabby' || kind === 'lilac', bird = kind === 'raven' || kind === 'pelican', v = cat ? .75 : bird ? (kind === 'raven' ? 1.1 : .5) : pace - rnd(.95, 1.25);
  run.fore.push({ kind, pet: 1, z, yaw: cat && Math.random() < .6 ? Math.PI + .22 : -.24, x: edgeX(z) + .8, v, seed: Math.random(), mind: Math.random() < .7, friend: pal && pal.kind === kind ? pal.id : null });
}
// The animals live by the clock, not by her steps: they go on when she has stopped.
function livePets(dt) {
  for (const f of run.fore) {
    if (f.up != null) { f.up += dt; const a = Math.min(1, f.up / .62); f.y = Math.sin(a * Math.PI) * .42; f.yaw = -.12 + ease(a) * Math.PI * 2; f.hearts = f.up; }   // found: it jumps for joy
    if (f.v) f.x += f.v * dt * Math.cos(f.yaw) / Math.abs(Math.cos(f.yaw));
    if (f.mind) { const near = Math.abs(f.x) < edgeX(f.z) * .75, to = near ? (Math.cos(f.yaw) < 0 ? 1 : -1) * .75 : 0; f.look = (f.look || 0) + (to - (f.look || 0)) * Math.min(1, dt * 3.2); }   // it looks up at us as it goes by
  }
  run.fore = run.fore.filter(f => f.x > -edgeX(f.z) - 2.4 && f.x < edgeX(f.z) + 9);
}
function foreList() {
  const list = [];
  for (const f of run.fore) {
    if (!f.statue) { list.push(f); continue; }
    const l = statueLayer(f.statue, f.fresh); if (l) list.push({ statue: l.c, key: f.statue + (f.fresh ? '+' : ''), x: f.x, z: f.z, w: SW, h: SH, sink: 24, zoom: 1.16 });
  }
  for (const o of run.obs) if (o.id === 'cat') { const z = DEPTH * RISE / (RISE - 9); list.push({ kind: 'sitcat', z, x: (o.x + 8 - W / 2) / PPM * z / DEPTH, yaw: o.hit != null ? Math.PI + .5 : Math.PI + .7, seed: .3, look: o.hit != null ? .3 : .5, happy: o.hit != null ? Math.min(1, o.hit * 2) : 0, hearts: o.hit }); }
  return list;
}
function drawFront(cam, clock) {
  if (!front || front.lost) { if (front) { front.el.remove(); front = null; } return; }
  const na = washAlpha(day.tint) * 0.6;
  front.draw(foreList(), { t: clock, scroll: run.scroll / PPM, cam, tint: day.tint.match(/\d+/g).map(Number), na: na > .01 ? na : 0, sun: Math.max(.15, 1 - day.night - day.lamps * .35) });
}
// without it: the drawn things of before, at the same places
function drawFore(top) {
  for (const f of run.fore) {
    const x = xOnScreen(f), dy = RISE * DEPTH / f.z - RISE;
    if (f.statue) { const l = statueLayer(f.statue, f.fresh); if (l) blit(l, x - SW / 2, top + Math.min(dy, 104) - (SH - 24)); continue; }
    if (f.toy) { const im = sewing && sewing.id === f.toy ? sewing.pic : null, s = 108; if (im && im.complete && im.naturalWidth) shadow(x - 10, top + dy - 3, 84); if (im && im.complete && im.naturalWidth) cx.drawImage(im, x - s / 2, top + dy - s * .94 - (f.got ? Math.sin(Math.min(1, f.up / .62) * Math.PI) * 26 : 0), s, s); continue; }
    const k = KINDS[f.kind]; if (k) { const l = foreLayer(k.old), m = 1.5; cx.drawImage(l.c, x - FW * m / 2, top + dy - (FH - 12) * m, FW * m, FH * m); }
  }
}

let clock = 0;   // seconds the promenade has been alive; it does not stop when she does
function draw() {
  if (!cx) return;
  // The view rises as she jumps (the near layers more than the far), which is
  // what opens the river up behind the wall.
  const cam = run.y * LIFT;
  day = dayAt(run.t);
  placeMarks();
  drawSky(cam);
  drawFarBank(cam);
  drawRiver(cam);
  cx.save(); cx.translate(0, cam);
  drawWall();
  drawDeco();
  drawPaving();
  run.coins.forEach(drawCoin);
  run.obs.forEach(drawObstacle);
  if (ochaIs3d()) placeOcha(cam); else drawOcha(OX, GROUND - run.y, run.y > 0.5, run.step);
  cx.restore();
  // the same light, softer, on the wall, the path and Ocha
  const na = washAlpha(day.tint) * 0.6;
  if (na > 0.01) {
    const wt = L().WALLTOP + cam, ng = cx.createLinearGradient(0, wt - 70, 0, wt);
    ng.addColorStop(0, rgba(day.tint, 0)); ng.addColorStop(1, rgba(day.tint, na));
    cx.fillStyle = ng; cx.fillRect(0, wt - 70, W, H);
  }
  drawFront(cam, clock);
  drawHud();
  if (run.state === 'ready') banner('Tap anywhere to jump');
  if (run.state === 'paused') banner('Paused · tap to go on');
}

// Name the landmark nearest the middle of the screen, fading in and out.
function caption() {
  const toy = run.fore.find(f => f.toy); if (toy && toy.got) { const a = Math.min(1, toy.up * 4) * Math.min(1, (toy.x + edgeX(toy.z) + 1.2) * 2.5); if (a > 0) { const p = PLUSH[toy.toy]; return { l: { id: 'toy-' + p.id, name: p.name, place: 'A soft toy', note: 'for her window seat' }, a }; } }
  const pal = run.fore.find(f => f.friend && f.kind !== 'husky' && (!run.told.includes(f.friend) || f.telling)); if (pal) { const a = Math.min(1, (edgeX(pal.z) + .1 - Math.abs(pal.x)) * 2.5); if (a > 0) { if (!pal.telling) { pal.telling = true; run.told.push(pal.friend); } const p = PLUSH[pal.friend]; return { l: { id: 'pal-' + p.id, name: p.name, place: p.what, note: 'out for some air' }, a }; } }
  const v = run.fore.find(f => f.kind === 'husky'); if (v) { const a = Math.min(1, (edgeX(v.z) + .1 - Math.abs(v.x)) * 2.5); if (a > 0) return { l: { id: 'viola', name: 'Viola', place: 'Husky', note: 'London knows her' }, a }; }
  const { FAR } = L(), k = landK(FAR), o = along();
  let best = null, bd = Infinity;
  for (const l of run.marks) {
    const d = Math.abs((l.x + l.w / 2 - o) - (W * 0.55) / k);
    if (d < bd) { bd = d; best = l; }
  }
  if (!best) return null;
  const a = Math.max(0, Math.min(1, (190 - bd) / 80));
  return a > 0 ? { l: best, a } : null;
}

let hudMoney = { got: -1, text: '' };
// the game's paper: blush at the top left running to lilac, as on every sheet
const papers = new Map();
function paperGrad(x, y, w, h, a) {
  const k = [x | 0, y | 0, w | 0, h | 0, a].join();
  if (!papers.has(k)) { if (papers.size > 40) papers.clear(); const g = cx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, `rgba(255,248,244,${a})`); g.addColorStop(.5, `rgba(252,232,238,${a})`); g.addColorStop(1, `rgba(236,222,246,${a})`); papers.set(k, g); }
  return papers.get(k);
}
const wrapped = new Map();   // caption lines per landmark and screen width
function drawHud() {
  // a soft card behind the numbers, so they read at dawn and sunset too
  cx.fillStyle = paperGrad(W - 92, 6, 84, 63, .84);
  cx.beginPath(); cx.roundRect ? cx.roundRect(W - 92, 6, 84, 63, 12) : cx.rect(W - 92, 6, 84, 63); cx.fill();
  cx.textAlign = 'right';
  cx.fillStyle = '#3F3350'; cx.font = '650 15px Inter, system-ui, sans-serif';
  cx.fillText(`${Math.floor(run.dist)} m`, W - 12, 24);
  if (hudMoney.got !== run.got) hudMoney = { got: run.got, text: gbp(run.got * coinValue()) };   // formatting money is slow; only when it changes
  cx.fillStyle = '#8A5A14'; cx.fillText(hudMoney.text, W - 12, 44);
  cx.fillStyle = '#6A4AA8'; cx.font = '600 13px Inter, system-ui, sans-serif'; cx.fillText(`+${jogFocus(run.t)} focus`, W - 12, 62);
  // the landmark going by
  const c = caption();
  if (c && run.state !== 'over') {
    const y0 = 92;
    cx.globalAlpha = c.a;
    const sub = `${c.l.place} · ${c.l.note}`;
    cx.font = '500 9.5px Inter, system-ui, sans-serif';
    // wrap the note onto a second line when the screen is narrow (worked out once)
    const wk = `${c.l.id}|${W}`;
    if (!wrapped.has(wk)) {
      const maxW = W - 40, words = sub.split(' '), ls = [''];
      for (const w of words) { const t = ls[ls.length - 1] ? ls[ls.length - 1] + ' ' + w : w; if (cx.measureText(t).width > maxW && ls[ls.length - 1]) ls.push(w); else ls[ls.length - 1] = t; }
      const w2 = Math.max(...ls.map(t => cx.measureText(t).width));
      cx.font = '650 13px Fraunces, Georgia, serif';
      wrapped.set(wk, { ls, w: Math.max(cx.measureText(c.l.name).width, w2) });
    }
    const { ls: lines, w: tw } = wrapped.get(wk);
    const bw = Math.min(W - 24, tw + 24), bx = (W - bw) / 2, bh = 24 + lines.length * 12;
    cx.fillStyle = paperGrad(bx, y0 - 15, bw, bh, .92);
    cx.beginPath(); cx.roundRect ? cx.roundRect(bx, y0 - 15, bw, bh, 12) : cx.rect(bx, y0 - 15, bw, bh); cx.fill();
    cx.textAlign = 'center';
    cx.fillStyle = '#8A3A62'; cx.font = '650 13px Fraunces, Georgia, serif'; cx.fillText(c.l.name, W / 2, y0 + 1);
    cx.fillStyle = '#5A4E70'; cx.font = '500 9.5px Inter, system-ui, sans-serif';
    lines.forEach((t, i) => cx.fillText(t, W / 2, y0 + 14 + i * 12));
    cx.globalAlpha = 1;
  }
}
// The hint hangs over the wall, clear of her and of what stands on the promenade.
function banner(text) {
  const bw = 180, bx = (W - bw) / 2, y = Math.max(GROUND - 122, 142);
  cx.fillStyle = paperGrad(bx, y - 17, bw, 28, .9);
  cx.beginPath(); cx.roundRect ? cx.roundRect(bx, y - 17, bw, 28, 14) : cx.rect(bx, y - 17, bw, 28); cx.fill();
  cx.fillStyle = '#4A3A5C'; cx.font = '600 12px Inter, system-ui, sans-serif'; cx.textAlign = 'center'; cx.fillText(text, W / 2, y + 1.5);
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
  if (run.state === 'running' && run.y <= 0.5) { run.vy = 560; ochaPlay('E042'); sfx('jump'); }
}
function hit(o) {
  const ox = OX - 7, oy = GROUND - run.y - 44, ow = 16, oh = 42;
  const top = GROUND - o.h;
  return ox < o.x + o.w - 3 && ox + ow > o.x + 3 && oy + oh > top + 2;
}
function update(dt) {
  run.t += dt;
  // An easy jog: starts gently and only creeps faster.
  run.speed = Math.min(300, 160 + run.t * 1.5);
  const dx = run.speed * dt;
  run.scroll += dx; run.dist += dx / 40; run.step += dt * run.speed / 40;
  const air = run.y > 0;
  run.vy -= 1700 * dt; run.y = Math.max(0, run.y + run.vy * dt);
  if (air && run.y === 0) sfx('land');
  if (run.y === 0) run.vy = Math.max(0, run.vy);
  if (run.t >= run.nextObs) spawnObstacle();
  if (run.t >= run.nextCoin) spawnCoins();
  run.obs.forEach(o => { o.x -= dx * (o.id === 'pigeon' ? 1.06 : 1); });
  stepFore(dx / PPM);
  run.coins.forEach(c => { c.x -= dx; });
  run.obs = run.obs.filter(o => o.x + o.w > -10);
  const py = GROUND - run.y - 24;
  run.coins = run.coins.filter(c => {
    if (Math.abs(c.x - OX) < 13 && Math.abs(c.y - py) < 26) { run.got++; sfx('coin'); return false; }
    return c.x > -10;
  });
  const struck = run.obs.find(hit); if (struck) fail(struck);
}
function loop() {
  cancelAnimationFrame(raf);
  const f = now => {
    if (!run || run.state !== 'running') return;
    if (!open || document.hidden) { run.state = 'paused'; draw(); return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt); alive(dt); draw(); keepUp(dt);
    if (run.state === 'running') raf = requestAnimationFrame(f);
  };
  raf = requestAnimationFrame(f);
}

const alive = dt => { clock += dt; if (front) livePets(dt); else { for (const f of run.fore) if (f.up != null) f.up += dt; run.fore = run.fore.filter(f => f.x > -edgeX(f.z) - 2.4); } };
// A phone that falls behind gives something up, a step at a time (ui/jog-fore.js).
let slow = 0;
function keepUp(dt) {
  slow = slow * .97 + (dt > .027 ? .03 : 0); if (!front || run.t < 3 || slow < .55) return;
  slow = 0; if (!front.ease()) { front.el.remove(); front = null; run.fore = run.fore.filter(f => f.statue || f.toy || KINDS[f.kind]); }
}
function bringFront() {
  if (front || !open) return;
  warmFore().then(f => { if (!f || f.lost || front || !open) return; front = f; $('jogOcha').after(f.el); slow = 0; bringFriends(); size(); });
}

// She ran into something. The world stops, the thing reacts and so does she; only then the card comes.
function fail(o) {
  run.state = 'fail'; o.hit = 0; sfx('trip');
  const ms = ochaFail(o.id); if (!ms) ochaPlay('E045', { loop: true });
  const hold = Math.max(1500, Math.min(2800, ms || 0)) / 1000;
  cancelAnimationFrame(raf);
  let prev = performance.now();
  const f = now => {
    if (!run || run.state !== 'fail') return;
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    o.hit += dt; alive(dt);
    if (run.y > 0) { run.vy -= 3400 * dt; run.y = Math.max(0, run.y + Math.min(run.vy, 0) * dt); }
    draw();
    if (o.hit < hold) raf = requestAnimationFrame(f); else finish(true);
  };
  raf = requestAnimationFrame(f);
}
function finish(fell) {
  run.state = 'over';
  if (!fell) ochaPlay('E045', { loop: true });
  draw();
  const money = run.got * coinValue(), seconds = run.t, metres = run.dist;
  const best = metres > S.jogBest;
  const gained = jogged({ coins: money, seconds, metres, bag: run.bag, last: run.lastId, found: run.found, toys: run.toys });
  const finds = run.found.map(id => STATUE[id].name), nextFind = statueNext(S.statues), km = S.jogTotal / 1000;
  const seen = run.seen, list = seen.length > 1 ? `${seen.slice(0, -1).join(', ')} and ${seen.at(-1)}` : seen[0];
  const list2 = run.viola ? ' Viola trotted along for a while.' : '';
  const where = seen.length ? `She ran past ${list}.` : 'Not past a landmark yet.';
  const band = focusBand(S.focus);
  const el = $('jogOver');
  el.innerHTML = `<div class="jogcard">
    <span class="eyebrow">Jog over · ${Math.floor(metres)} m${best ? ' · a new best' : ''}</span>
    <h2>${seconds < 8 ? 'A short one.' : seconds < 40 ? 'A good jog.' : 'What a run.'}</h2>
    <p class="muted">${esc(where)}${list2}</p>
    ${finds.length ? `<div class="jogfind"><span class="eyebrow">New for her shelf</span>${run.found.map(id => `<span><img src="${statueUrl(id)}" alt=""><b>${esc(STATUE[id].name)}</b></span>`).join('')}</div>` : ''}
    ${run.toys.length ? `<div class="jogfind"><span class="eyebrow">New on her window seat</span>${run.toys.map(id => `<span><img src="${plushPic(id)}" alt=""><b>${esc(PLUSH[id].name)}</b></span>`).join('')}</div>` : ''}
    <p class="muted jogkm">${km < 10 ? km.toFixed(2) : km.toFixed(1)} km jogged in all · ${S.statues.length} of ${STATUES.length} statues found${nextFind ? ` · the next waits at about ${nextFind.km} km` : ''}</p>
    <div class="perday">
      <div><b class="num">+${Math.round(gained)}</b>focus, now ${Math.round(S.focus)}</div>
      <div><b class="num">+${gbp(money)}</b>picked up</div>
    </div>
    <div class="boardfx"><b>${esc(band.name)} at the counter:</b> ${esc(bandText(band))}.</div>
    <div class="row" style="flex-wrap:wrap">
      <button class="btn" id="jogAgain" style="flex:1">Jog again</button>
      <button class="btn ghost" id="jogHome" style="flex:1">Home</button>
    </div></div>`;
  el.hidden = false;
  el.querySelector('#jogAgain').onclick = () => { el.hidden = true; reset(); };
  el.querySelector('#jogHome').onclick = close;
}

function reset() { ochaPlay('E040', { loop: true }); run = fresh(); setOut(); sewToy(); if (front) bringFriends(); STATUES.filter(x => !(S.statues || []).includes(x.id)).slice(0, 3).forEach(x => statuePic(x.id)); makeClouds(); draw(); renderPanel(); }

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
  // 1.5x is sharp enough for drawings; a 3x phone would paint four times the pixels.
  dpr = Math.min(1.5, window.devicePixelRatio || 1);
  cache = {};
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  cx.setTransform(scale * dpr, 0, 0, scale * dpr, 0, 0);
  if (run && run.state === 'ready') { run.fore = []; setOut(); }
  if (front) { front.forget(); front.size(W, H, GROUND + 9, scale, dpr); }
  if (run && run.state !== 'running') run.obs = run.obs.filter(o => o.x < W + 20);
  draw();
}

/* ---------- full screen ---------- */
function openRun() {
  if (open) return;
  open = true;
  $('jogFull').hidden = false;
  document.body.classList.add('jogging');
  if (run.state === 'over') { $('jogOver').hidden = true; reset(); }
  showOcha($('jogOcha'), { scene: 'jog' });
  sewToy(); bringFront(); size(); requestAnimationFrame(size);
}
// Leaving mid-run banks the run first and shows what she gained.
function bank() {
  if (!open || !run || !['running', 'paused', 'fail'].includes(run.state) || run.t <= 1) return false;
  cancelAnimationFrame(raf); finish(); return true;
}
function close() {
  if (!open || bank()) return;
  const to = leaving || 'home'; leaving = null; nav(to);   // the page is put away (shut) once it has left the screen
}
function shut() {
  if (!open) return;
  open = false; cancelAnimationFrame(raf);
  hideOcha($('jogOcha'));
  if (front) { front.el.remove(); front = null; }
  $('jogFull').hidden = true; $('jogOver').hidden = true;
  document.body.classList.remove('jogging');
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
      <p class="muted">London goes by across the river: Big Ben, the London Eye, the National Theatre, King’s College, St Paul’s, Tower Bridge and more, never the same one twice until she has seen them all. The day turns from dawn to sunset as she runs. Jump over cones, benches and the pigeons, and the river opens up behind the wall.</p>
      <button class="btn big" id="jogStart">Start jogging</button>
    </section>
    <div id="jogPanel"></div>`;
  const full = document.createElement('div');
  full.id = 'jogFull'; full.className = 'jogfull'; full.hidden = true;
  full.innerHTML = `
    <canvas id="jogCv" aria-label="Jogging along the Thames. Tap anywhere to jump over things on the path and collect coins."></canvas>
    <div class="jogocha" id="jogOcha"></div>
    <button class="jogx" id="jogExit" aria-label="End the jog">✕</button>
    <div class="jogover" id="jogOver" hidden></div>`;
  document.body.appendChild(full);
  cv = $('jogCv');
  // Opaque: the browser need not blend the canvas with the page. (Not
  // 'desynchronized': on Android that skips the screen's own refresh and tears.)
  cx = cv.getContext('2d', { alpha: false }) || cv.getContext('2d');
  cv.addEventListener('pointerdown', e => { e.preventDefault(); jump(); });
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
  setTimeout(() => warmFore().then(f => { if (f && !open) f.warm(); }), 9000);   // made ready while she is still in the town
  // Opening the tab goes straight into the full-screen run; the close button
  // comes back to this page with her focus.
  return { show: () => { renderPanel(); openRun(); }, hide: shut, stay: bank };
}
