// What flies, bursts and glows over the counter: sugar crumbs, sparks, rings,
// splashes and pills on their way to a jar. One canvas over the whole screen,
// awake only while something is in the air.
let cv, g, host, W = 0, H = 0, D = 1, raf = 0, last = 0;
let bits = [];
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
const glows = new Map();
function glow(col) {
  if (glows.has(col)) return glows.get(col);
  const c = document.createElement('canvas'); c.width = c.height = 64; const q = c.getContext('2d'), r = q.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, '#fff'); r.addColorStop(.22, col); r.addColorStop(1, col + '00'); q.fillStyle = r; q.fillRect(0, 0, 64, 64); glows.set(col, c); return c;
}
export function fxMount(canvas, over) { cv = canvas; host = over; g = cv.getContext('2d'); fxSize(); }
export function fxSize() {
  if (!cv || !host.clientWidth) return;
  D = Math.min(2, window.devicePixelRatio || 1); W = host.clientWidth; H = host.clientHeight; cv.width = W * D; cv.height = H * D;
}
export function fxWake() { glows.clear(); fxSize(); }
export function fxClear() { bits = []; if (g) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); } }
export const fxBusy = () => bits.length > 0;
const add = b => { if (bits.length < 420) { bits.push({ t: 0, wait: 0, ...b }); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } } };

// Crumbs of a broken pill: small rough pieces of its own shell and cream.
export function crumbs(x, y, cols, n = 7, force = 1, wait = 0) {
  for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(30, 150) * force; add({ kind: 'crumb', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 70 * force, r: rnd(1.2, 3.6), col: cols[i % cols.length], a: rnd(0, TAU), va: rnd(-9, 9), life: rnd(.38, .75), wait }); }
}
export function sparks(x, y, col = '#FFE3A0', n = 8, force = 1, wait = 0) {
  for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(40, 190) * force; add({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: rnd(3, 8), col, life: rnd(.3, .65), wait }); }
}
export const flash = (x, y, r, col = '#FFE9C0', life = .3, wait = 0) => add({ kind: 'flash', x, y, r, col, life, wait });
export const ring = (x, y, r, col = '#FFF1D0', life = .5, wait = 0) => add({ kind: 'ring', x, y, r, col, life, wait });
// A splash that runs from the broken flask to a pill of its class.
export const splash = (x, y, x1, y1, col, wait = 0) => add({ kind: 'splash', x0: x, y0: y, x1, y1, col, life: .3, wait, bend: rnd(-28, 28) });
export const drop = (x, y, x1, y1, life = .34) => add({ kind: 'drop', x0: x, y0: y, x1, y1, life });
// The snake, out of the pill both ways along its line, eating as it goes.
export const snake = (x, y, dir, reach, size, life = .42, wait = 0) => add({ kind: 'snake', x, y, dir, reach, size, life, wait });
// A pill on its way into a jar; `land` is called as it arrives.
export function fly(pic, x0, y0, x1, y1, size, small, wait, land, col) { add({ kind: 'pill', pic, x0, y0, x1, y1, size, small, wait, land, col, life: rnd(.5, .6), lift: rnd(30, 74), spin: rnd(-2.6, 2.6), side: rnd(-22, 22) }); }

const arc = (b, k) => { const e = k * k * (3 - 2 * k), m = 1 - e; return [m * b.x0 + e * b.x1 + Math.sin(k * Math.PI) * (b.side || 0), m * b.y0 + e * b.y1 - Math.sin(k * Math.PI) * (b.lift || 0)]; };
const paint = {
  crumb(b, k, dt) { b.vy += 520 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; g.globalAlpha = 1 - k * k * k; g.translate(b.x, b.y); g.rotate(b.a); g.fillStyle = b.col; g.beginPath(); g.moveTo(-b.r, -b.r * .5); g.lineTo(b.r * .3, -b.r); g.lineTo(b.r, b.r * .4); g.lineTo(-b.r * .3, b.r * .9); g.fill(); },
  spark(b, k, dt) { b.vx *= 1 - 3 * dt; b.vy *= 1 - 3 * dt; b.x += b.vx * dt; b.y += b.vy * dt; const r = b.r * (1 - k); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - k; g.translate(b.x, b.y); g.drawImage(glow(b.col), -r * 1.6, -r * 1.6, r * 3.2, r * 3.2); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -r); g.quadraticCurveTo(0, 0, r, 0); g.quadraticCurveTo(0, 0, 0, r); g.quadraticCurveTo(0, 0, -r, 0); g.quadraticCurveTo(0, 0, 0, -r); g.fill(); },
  flash(b, k) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - k) ** 2 * .85; const r = b.r * (.6 + .5 * k); g.drawImage(glow(b.col), b.x - r, b.y - r, 2 * r, 2 * r); },
  ring(b, k) { const e = 1 - (1 - k) ** 3; g.globalAlpha = (1 - k) * .9; g.strokeStyle = b.col; g.lineWidth = 9 * (1 - k) + 1; g.beginPath(); g.arc(b.x, b.y, b.r * e, 0, TAU); g.stroke(); g.globalAlpha *= .5; g.lineWidth = 2; g.beginPath(); g.arc(b.x, b.y, b.r * e * .72, 0, TAU); g.stroke(); },
  splash(b, k) { const mx = (b.x0 + b.x1) / 2 + b.bend, my = (b.y0 + b.y1) / 2 - 24, at = t => [(1 - t) ** 2 * b.x0 + 2 * t * (1 - t) * mx + t * t * b.x1, (1 - t) ** 2 * b.y0 + 2 * t * (1 - t) * my + t * t * b.y1];
    g.fillStyle = b.col; for (let i = 0; i < 7; i++) { const t = Math.max(0, k * 1.15 - i * .05); if (t > 1) continue; const [x, y] = at(t); g.globalAlpha = 1 - i * .12; g.beginPath(); g.arc(x, y, 6.5 - i * .75, 0, TAU); g.fill(); } g.fillStyle = 'rgba(255,255,255,.8)'; const [x, y] = at(Math.min(1, k * 1.15)); g.beginPath(); g.arc(x - 2, y - 2, 1.8, 0, TAU); g.fill(); },
  drop(b, k) { b.lift = 46; for (let i = 5; i >= 0; i--) { const t = Math.max(0, k - i * .035), [x, y] = arc(b, t); g.globalAlpha = i ? .4 - i * .06 : 1; g.fillStyle = i ? '#FFE8B4' : '#FFF9EC'; g.beginPath(); g.arc(x, y, i ? 5 - i * .6 : 7.5, 0, TAU); g.fill(); if (!i) { g.lineWidth = 2; g.strokeStyle = '#E2B765'; g.stroke(); } } },
  snake(b, k) {
    const e = Math.min(1, k * 1.25), fade = k > .75 ? 1 - (k - .75) * 4 : 1, S = b.size; g.globalAlpha = fade; g.translate(b.x, b.y); g.rotate(b.dir); const head = b.reach * e, tail = Math.max(0, head - S * 3.2), wave = d => Math.sin(d / S * 4.2) * S * .17 * Math.min(1, d / S);
    if (head < 4) return;
    for (const [w, c] of [[.40, '#C9953F'], [.29, '#FFF6E2']]) { g.strokeStyle = c; g.lineWidth = S * w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (let d = tail; d <= head; d += 4) g.lineTo(d, wave(d)); g.lineTo(head, wave(head)); g.stroke(); }
    g.fillStyle = '#E2B765'; for (let d = Math.ceil(tail / (S * .36)) * S * .36; d < head - S * .3; d += S * .36) { g.beginPath(); g.arc(d, wave(d), S * .055, 0, TAU); g.fill(); }
    g.translate(head, wave(head)); const jaw = .16 + .3 * Math.abs(Math.sin(k * 26)); // the mouth opens and shuts on each pill
    for (const s of [-1, 1]) { g.save(); g.rotate(s * jaw); g.fillStyle = '#FFF6E2'; g.strokeStyle = '#C9953F'; g.lineWidth = S * .05; g.beginPath(); g.ellipse(S * .16, s * S * .06, S * .3, S * .15, 0, 0, TAU); g.fill(); g.stroke(); g.restore(); }
    g.fillStyle = '#2E2740'; g.beginPath(); g.arc(S * .05, -S * .16, S * .055, 0, TAU); g.fill(); },
  pill(b, k) { const [x, y] = arc(b, k), z = b.size + (b.small - b.size) * k * k; for (let i = 1; i < 5; i++) { const t = k - i * .045; if (t < 0) break; const [u, v] = arc(b, t); g.globalAlpha = .22 - i * .04; const r = z * .5; g.drawImage(glow(b.col), u - r, v - r, 2 * r, 2 * r); } g.globalAlpha = 1; g.translate(x, y); g.rotate(b.spin * k); g.drawImage(b.pic, -z / 2, -z / 2, z, z); },
};
function tick(now) {
  raf = -1; const dt = Math.min(.04, (now - last) / 1000); last = now;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
  const live = [];
  for (const b of bits) {
    if (b.wait > 0) { b.wait -= dt; live.push(b); continue; }
    b.t += dt; const k = Math.min(1, b.t / b.life);
    g.save(); g.setTransform(D, 0, 0, D, 0, 0); paint[b.kind](b, k, dt); g.restore();
    if (k < 1) live.push(b); else if (b.land) b.land();
  }
  bits = live; raf = bits.length ? requestAnimationFrame(tick) : 0;
}
