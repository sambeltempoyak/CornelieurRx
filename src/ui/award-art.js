// What is drawn round her when she is given a title (screens/award.js): the engraved rosette behind her, the flourish on her card, and gold leaf in the air.
import { gap, nextPicture, noPicture } from './rest.js';

// The rosette of a banknote or a diploma: one wave run round a circle, and the same line laid over itself a little turned. Every title has its own
// (`at`, its place on the shelf, decides how many petals and how deep). With `of`, a ring of that many small stars runs round it, `lit` of them gold.
const wave = (r0, r1, k, twist = 0) => {
  let d = ''; const N = 30 * k;
  for (let i = 0; i <= N; i++) { const u = i / N * 2 * Math.PI, r = r0 + (r1 - r0) * (0.5 + 0.5 * Math.sin(k * u)), a = u + twist * Math.cos(k * u) / k; d += `${i ? 'L' : 'M'}${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`; }
  return d + 'Z';
};
const turned = (d, n, k) => Array.from({ length: n }, (_, i) => `<path d="${d}" transform="rotate(${(360 / k * i / n).toFixed(2)})"/>`).join('');
const STAR = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * 2 * Math.PI - Math.PI / 2, r = i % 2 ? 2.9 : 7; return `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`; }).join('L');
export function rosette(at, { lit = 0, of = 0 } = {}) {
  const i = at / 5, outer = 9 + (i * 5) % 8, inner = 5 + (i * 3) % 6;
  const stars = Array.from({ length: of }, (_, j) => { const a = (j / of - 0.25) * 360; return `<path class="${j < lit ? 'lit' : ''}${j === lit - 1 ? ' now' : ''}" d="M${STAR}Z" transform="rotate(${a.toFixed(1)}) translate(470 0) rotate(${(-a).toFixed(1)})"/>`; }).join('');
  // two pictures: the lines turn as one finished picture, which costs a phone nothing; drawn anew at every step they would
  return `<svg class="ro-turn" viewBox="-500 -500 1000 1000"><g class="ro-out">${turned(wave(262, 440, outer, 0.55), 9, outer)}</g><g class="ro-in">${turned(wave(96, 268, inner, -0.7), 8, inner)}</g></svg>${stars ? `<svg class="ro-stars" viewBox="-500 -500 1000 1000">${stars}</svg>` : ''}`;
}
// between what she did and the true story
export const flourish = () => '<svg class="aw-flour" viewBox="0 0 220 22" aria-hidden="true"><path d="M4 11h64c10 0 13-7 21-7 7 0 9 6 5 9-4 2-8-1-6-4M216 11h-64c-10 0-13-7-21-7-7 0-9 6-5 9 4 2 8-1 6-4"/><path class="drop" d="M110 5l5 6-5 6-5-6z"/></svg>';

// the foil seal on the corner of her card, with its two ribbon ends: the apothecary's mortar in it
const EDGE = Array.from({ length: 72 }, (_, i) => { const a = i / 72 * 2 * Math.PI, r = i % 2 ? 33.5 : 37; return `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`; }).join('L');
export const seal = () => `<svg class="aw-seal" viewBox="-40 -40 80 98" aria-hidden="true"><defs><linearGradient id="awFoil" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF6DA"/><stop offset=".34" stop-color="#EBC275"/><stop offset=".56" stop-color="#C98F4A"/><stop offset=".78" stop-color="#EDC98A"/><stop offset="1" stop-color="#A86E3A"/></linearGradient></defs>
  <path class="tail" d="M-20 16l-6 36 12-7 9 10 7-38z"/><path class="tail" d="M20 16l6 36-12-7-9 10-7-38z"/><path class="shade" d="M-20 18l-3 20c12 6 34 6 46 0l-3-20z"/>
  <path d="M${EDGE}Z" fill="url(#awFoil)"/><circle r="27.5" fill="none" stroke="#FFF3D2" stroke-width="1.4"/><circle r="25" fill="none" stroke="#9A6232" stroke-width=".7" opacity=".6"/>
  <g class="stamp"><path d="M-14-2h28c0 9-4 14-9 15l3 4h-16l3-4c-5-1-9-6-9-15z"/><path d="M1-4L9-19c1.500-2.500 5-1 4 2L6-4z"/></g></svg>`;

// Gold in the air: motes that drift upward in the light, and leaf that flies up and flutters down when something is given to her. Drawn anew every picture.
const LEAF = ['#FFE3A6', '#F3C46C', '#FFF4DC', '#E9A15E'];
export function goldDust(cv, tint, still = false) {
  const c = cv.getContext('2d'), col = [...LEAF, tint]; let W = 0, H = 0, raf = 0, last = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const motes = Array.from({ length: 44 }, () => ({ x: Math.random(), y: Math.random(), r: rnd(0.6, 2.1), v: rnd(0.012, 0.035), w: rnd(0, 6.28) })), leaf = [];
  const fit = () => { const k = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * k; cv.height = H * k; c.setTransform(k, 0, 0, k, 0, 0); };
  const draw = dt => {
    c.clearRect(0, 0, W, H); c.fillStyle = '#FFE9BD';
    for (const m of motes) { m.w += dt * 0.9; m.y -= m.v * dt; if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); } c.globalAlpha = 0.28 + 0.34 * Math.sin(m.w) ** 2; c.beginPath(); c.arc((m.x + 0.012 * Math.sin(m.w * 0.7)) * W, m.y * H, m.r, 0, 6.284); c.fill(); }
    for (let i = leaf.length - 1; i >= 0; i--) {
      const p = leaf[i]; p.t += dt; if (p.t > p.life || p.y > H + 20) { leaf.splice(i, 1); continue; }
      const drag = Math.exp(-2.1 * dt); p.vx *= drag; p.vy = p.vy * drag + 150 * dt; p.a += p.va * dt; p.f += p.vf * dt; p.x += (p.vx + 26 * Math.sin(p.f * 0.6)) * dt; p.y += p.vy * dt;
      const turn = Math.cos(p.f); c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.scale(1, turn); c.globalAlpha = Math.min(1, (p.life - p.t) / 0.9) * (0.72 + 0.28 * Math.abs(turn)); c.fillStyle = turn > 0 ? p.c : '#C98F4A'; c.beginPath(); c.moveTo(-p.s, -p.s * 0.5); c.lineTo(p.s * 0.8, -p.s * 0.62); c.lineTo(p.s, p.s * 0.45); c.lineTo(-p.s * 0.7, p.s * 0.6); c.fill(); c.restore();
    }
    c.globalAlpha = 1;
  };
  const frame = t => { raf = nextPicture(frame, gap(16, 80)); draw(Math.min(0.09, (t - last) / 1000 || 0)); last = t; };
  fit(); window.addEventListener('resize', fit);
  if (still) draw(0); else raf = nextPicture(frame);
  return {
    burst(n = 30, x = null, y = null) {
      if (still) return; const x0 = x ?? W / 2, y0 = y ?? H * 0.42;
      for (let i = 0; i < n; i++) { const a = rnd(-Math.PI * 0.95, -Math.PI * 0.05), v = rnd(120, 560); leaf.push({ x: x0 + rnd(-14, 14), y: y0 + rnd(-8, 8), vx: Math.cos(a) * v, vy: Math.sin(a) * v, a: rnd(0, 6.28), va: rnd(-2.4, 2.4), f: rnd(0, 6.28), vf: rnd(4, 10), s: rnd(2.6, 5.6), t: 0, life: rnd(2.6, 5), c: col[Math.floor(Math.random() * col.length)] }); }
    },
    stop() { noPicture(raf); window.removeEventListener('resize', fit); },
  };
}
