// The window seat with flat pictures instead of round toys: only for comparing speed (compare.html). Same tumbling as the game.
//   Speed: one picture and one soft shadow for each toy, on an ordinary canvas. Nothing runs while nothing moves, nothing is loaded
//   but the pictures of the toys she owns, and close() lets go of all of it. The toys were sculpted and photographed in tools/plush/.
import { Pile } from '../../src/ui/plush-soft.js';
import { BODIES } from '../../src/ui/plush-bodies.js';
import { plushPic } from '../../src/content/plushies.js';

// how wide the seat is for this many toys: a few sit close to us, twelve have room. Nothing in the picture says how many could come.
const roomFor = n => [2.1, 2.1, 2.3, 2.5, 2.65, 2.75][n] ?? Math.min(3.05, 2.75 + (n - 5) * .045), tallFor = n => Math.min(4.9, 2.6 + n * .22), FOOT = .62;
const picture = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode() : Promise.resolve()).then(() => ok(i), () => ok(i)); i.onerror = () => no(new Error('no picture')); i.src = src; });
// a small blurred cut-out of a toy: the shade it throws on whatever lies behind it
function dim(im) {
  const Q = 6, P = 6, c = document.createElement('canvas'), w = Math.ceil(im.width / Q), h = Math.ceil(im.height / Q); c.width = w + P * 2; c.height = h + P * 2; const g = c.getContext('2d');
  for (let r = 0; r < 24; r++) { const a = r * 2.4, d = Math.sqrt(r / 24) * 4.5; g.globalAlpha = r ? 1 / (r + 1) : 1; g.drawImage(im, P + Math.cos(a) * d, P + Math.sin(a) * d, w, h); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-in'; g.fillStyle = '#2A1236'; g.fillRect(0, 0, c.width, c.height); c.pad = P / w; c.padY = P / h; return c;
}

export async function openSeat(cv, { onHit, onTap, onHold } = {}) {
  const cx = cv.getContext('2d'), pile = new Pile(3), toys = new Map(), order = [], seen = { x: 0, y: 0, c: 1, s: 0, d: new Float32Array(16) };
  let W = 0, H = 0, count = 1, raf = 0, last = 0, dead = false, unit = 100, dpr = 1, sun = null; const seat = await picture(plushPic('seat')), mat = BODIES.seat;

  function size() {
    W = cv.clientWidth; H = cv.clientHeight; if (!W || !H || dead) return; dpr = Math.min(2, window.devicePixelRatio || 1); const w = Math.round(W * dpr), h = Math.round(H * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    unit = Math.min(W / roomFor(count), H / tallFor(count)); pile.width(Math.min(W / unit - .14, mat.size[0])); pile.ceil = H / unit + 1.6;
    // the lamp on the right and the blue evening on the left: one light over all of it, however the toys lie
    const y = H * .35, g = sun = cx.createLinearGradient(W, y, W * .1, H); g.addColorStop(0, 'rgba(255,196,132,.20)'); g.addColorStop(.38, 'rgba(255,170,130,.03)'); g.addColorStop(.62, 'rgba(70,40,110,.10)'); g.addColorStop(1, 'rgba(48,24,84,.34)'); wake();
  }
  const X = x => W / 2 + x * unit, Y = y => H - (FOOT + y) * unit, point = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left - W / 2) / unit, (b.top + H - e.clientY) / unit - FOOT]; };
  // A toy that is squeezed: the best even stretch for the way its cushions have been pushed about
  function lay(t) {
    pile.view(t.body, seen); const b = t.body; let xx = .02, xy = 0, yy = .02, a = .02, c = 0, d = 0, e = .02;
    b.p.forEach((p, i) => { const gx = p.x - seen.d[i * 2] - b.cx, gy = p.y - seen.d[i * 2 + 1] - b.cy, px = p.x - b.cx, py = p.y - b.cy, m = p.m; xx += m * gx * gx; xy += m * gx * gy; yy += m * gy * gy; a += m * px * gx; c += m * px * gy; d += m * py * gx; e += m * py * gy; });
    const D = xx * yy - xy * xy || 1, k = v => Math.max(-.22, Math.min(.22, v * 1.5)); t.m = [1 + k((a * yy - c * xy) / D - 1), k((c * xx - a * xy) / D), k((d * yy - e * xy) / D), 1 + k((e * xx - d * xy) / D - 1)];
    t.x = seen.x; t.y = seen.y; t.c = seen.c; t.s = seen.s;
  }
  // unit space to canvas: first the toy's turn, then the squeeze about its middle
  function put(t, im, dx, dy, big, pad = 0, padY = 0) {
    const [a, b, c, d] = t.m, q = t.c, s = t.s, B = t.body, ox = t.x - B.cx, oy = t.y - B.cy, u = unit * dpr * big;
    const A11 = a * q + b * s, A12 = -a * s + b * q, A21 = c * q + d * s, A22 = -c * s + d * q, mx = B.cx + a * ox + b * oy, my = B.cy + c * ox + d * oy;
    cx.setTransform(A11 * u, -A21 * u, -A12 * u, A22 * u, (X(mx) + dx) * dpr, (Y(my) + dy) * dpr); const [w, h] = t.of.size; cx.drawImage(im, -t.of.at[0] - w * pad, -t.of.at[1] - h * padY, w * (1 + 2 * pad), h * (1 + 2 * padY));
  }
  function paint(dt = 0) {
    if (!W || dead) return false; let moving = false; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1; cx.clearRect(0, 0, W, H);
    const sw = mat.size[0] * unit, top = Y(mat.above), bot = top + mat.size[1] * unit; cx.drawImage(seat, W / 2 - sw / 2, top, sw, mat.size[1] * unit); if (bot < H) { cx.fillStyle = '#4A1F40'; cx.fillRect(0, bot - 1, W, H - bot + 1); }
    for (const t of order) { lay(t); t.up += (t.to - t.up) * Math.min(1, dt * 14); if (Math.abs(t.to - t.up) > .01) moving = true; }
    // under each one, where it touches the seat
    cx.globalCompositeOperation = 'source-atop'; cx.fillStyle = '#2A1236'; for (const t of order) for (const p of t.body.p) { const gap = p.y - p.r + .035; if (gap > .3 || p.r < .1) continue; cx.globalAlpha = .30 * (1 - gap / .3) ** 2; cx.beginPath(); cx.ellipse(X(p.x) - unit * .03, Y(-.05), p.r * unit * 1.05, p.r * unit * .26, 0, 0, 7); cx.fill(); }
    // shade only falls on what is already there: the toys behind and the seat, never the evening outside
    for (const t of order) { cx.globalCompositeOperation = 'source-atop'; cx.globalAlpha = .55; put(t, t.dim, -unit * (.035 + t.up * .05), unit * (.05 + t.up * .10), 1 + t.up * .05, t.dim.pad, t.dim.padY); cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1; put(t, t.im, 0, 0, 1 + t.up * .06); }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.globalCompositeOperation = 'source-atop'; cx.fillStyle = sun; cx.fillRect(0, 0, W, H); cx.globalCompositeOperation = 'source-over'; return moving;
  }
  function frame(now) {
    raf = 0; if (dead) return; const dt = Math.min(.034, Math.max(0, now - last) / 1000 || .016); last = now;
    pile.step(dt); if (pile.hits.length && onHit) onHit(Math.max(...pile.hits)); const moving = paint(dt);
    if (!pile.asleep || moving) raf = requestAnimationFrame(frame);
  }
  function wake() { pile.wake(); if (!raf && !dead) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  // fingers: each may hold a toy of its own
  const held = new Map();
  const down = e => { const [x, y] = point(e), b = pile.at(x, y, .1); if (!b || [...held.values()].some(h => h.body === b)) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x2) { /* fine */ } const t = toys.get(b.id); held.set(e.pointerId, { body: b, t, x: e.clientX, y: e.clientY, far: 0, at: performance.now() }); t.to = 1; order.splice(order.indexOf(t), 1); order.push(t); pile.hold(b, x, y); cv.classList.add('holding'); if (onHold) onHold(b.id); wake(); };
  const move = e => { const h = held.get(e.pointerId); if (!h) { if (e.pointerType === 'mouse') cv.style.cursor = pile.at(...point(e), .02) ? 'grab' : ''; return; } h.far = Math.max(h.far, Math.hypot(e.clientX - h.x, e.clientY - h.y)); pile.move(h.body, ...point(e)); wake(); };
  const up = e => { const h = held.get(e.pointerId); if (!h) return; held.delete(e.pointerId); h.t.to = 0; pile.drop(h.body); if (!held.size) cv.classList.remove('holding'); if (h.far < 8 && performance.now() - h.at < 450 && e.type === 'pointerup') { pile.hop(h.body); if (onTap) onTap(h.body.id); } wake(); };
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const eye = new ResizeObserver(() => size()); eye.observe(cv);

  return {
    pile, toys, wake, paint, size,
    async bring(id, spot) { const im = await picture(plushPic(id)); if (dead || toys.has(id)) return toys.get(id); const t = { id, im, dim: dim(im), of: BODIES[id], body: pile.add(id, BODIES[id].balls, spot.x, spot.y, spot.a), up: 0, to: 0 }; toys.set(id, t); order.push(t); wake(); return t; },
    room(n) { count = Math.max(1, n); size(); return { half: pile.half, top: H / unit - FOOT }; },
    settle(frames = 900) { for (let i = 0; i < frames && pile.step(); i++); paint(); },   // for those who asked for no motion
    poke(id) { const t = toys.get(id); if (t) { pile.hop(t.body); wake(); } },
    where() { return Object.fromEntries([...toys].map(([id, t]) => [id, [+(t.body.x / pile.half).toFixed(3), +t.body.y.toFixed(3), +t.body.a.toFixed(3)]])); },
    close() { dead = true; cancelAnimationFrame(raf); eye.disconnect(); toys.clear(); order.length = 0; cv.width = cv.height = 1; },
  };
}
