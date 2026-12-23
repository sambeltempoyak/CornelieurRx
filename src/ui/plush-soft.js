// How the soft toys tumble. Each toy is a handful of round cushions (the balls in ui/plush-bodies.js) that remember
// how they belong together: they may be pushed out of place, and the toy pulls them back, softly at the ears and firmly
// in the middle (shape matching, in small steps). So a toy squashes when it lands or is leant on, and never comes apart.
// Flat on purpose, like a fruit game: everything moves left, right, up, down and round. No page here; the tests run it.
const G = -11, STEPS = 6, FLOOR = -.035;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

export class Pile {
  constructor(width = 3) { this.toys = []; this.half = width / 2; this.still = 0; this.asleep = false; this.hits = []; this.ceil = 20; }
  // balls: [x, y, radius, firmness] around the toy's middle
  add(id, balls, x, y, angle = 0) {
    const c = Math.cos(angle), s = Math.sin(angle), w = balls.map(b => b[2] * b[2] * (.25 + b[3]) * (b[1] < -.1 ? 1.5 : 1)), M = w.reduce((a, b) => a + b, 0), mx = balls.reduce((a, b, i) => a + b[0] * w[i], 0) / M, my = balls.reduce((a, b, i) => a + b[1] * w[i], 0) / M;
    const t = { id, x, y, a: angle, mx, my, M, grab: null, p: balls.map((b, i) => { const X = x + b[0] * c - b[1] * s, Y = y + b[0] * s + b[1] * c; return { qx: b[0] - mx, qy: b[1] - my, r: b[2], k: b[3], m: w[i], x: X, y: Y, ox: X, oy: Y, vx: 0, vy: 0, gx: X, gy: Y }; }) };
    this.middle(t); t.R = Math.max(...t.p.map(b => Math.hypot(b.qx, b.qy) + b.r * 1.55)); this.toys.push(t); this.wake(); return t;
  }
  // put a toy somewhere else, whole and turned by a; v: how fast it is falling, spin: how fast it turns
  place(t, x, y, { v = 0, a = 0, spin = 0 } = {}) { const c = Math.cos(a), s = Math.sin(a); for (const b of t.p) { const dx = b.qx * c - b.qy * s, dy = b.qx * s + b.qy * c; b.x = b.ox = x + dx; b.y = b.oy = y + dy; b.vx = -dy * spin; b.vy = dx * spin - v; } t.a = a; this.middle(t); this.wake(); }
  wake() { this.still = 0; this.age = 0; this.asleep = false; }
  width(w) { this.half = w / 2; this.wake(); }
  // which toy is under this point, the nearest one winning
  at(x, y, slack = .06) { let best = null, d = slack; for (const t of this.toys) for (const b of t.p) { const e = Math.hypot(x - b.x, y - b.y) - b.r; if (e < d) { d = e; best = t; } } return best; }
  hold(t, x, y) { const c = Math.cos(t.a), s = Math.sin(t.a), dx = x - t.cx, dy = y - t.cy; t.grab = { lx: dx * c + dy * s, ly: -dx * s + dy * c, x, y, w: t.p.map(b => .45 + .55 * Math.exp(-((b.x - x) ** 2 + (b.y - y) ** 2) / .06)) }; this.wake(); }
  move(t, x, y) { if (t.grab) { t.grab.x = x; t.grab.y = y; this.wake(); } }
  drop(t) { t.grab = null; this.wake(); }
  hop(t, v = 2.6) { for (const b of t.p) { b.vy += v * (1 + b.qy * .4); b.vx += (Math.random() - .5) * .8; } this.wake(); }
  middle(t) { let x = 0, y = 0; for (const b of t.p) { x += b.x * b.m; y += b.y * b.m; } t.cx = x / t.M; t.cy = y / t.M; }

  step(dt = 1 / 60) {
    if (this.asleep || this.wait) return false;   // wait: not yet, more toys are on their way
    this.age += dt; const tired = this.age > 6 ? Math.max(.80, 1 - (this.age - 6) * .02) : 1;   // a heap that will not lie still gets sleepy
    const h = Math.min(dt, 1 / 30) / STEPS, T = this.toys; this.hits.length = 0; const was = T.map(t => [t.cx ?? t.x, t.cy ?? t.y, t.a]);
    for (let s = 0; s < STEPS; s++) {
      for (const t of T) { for (const b of t.p) { b.vy += G * h; const v = Math.hypot(b.vx, b.vy); if (v > 14) { b.vx *= 14 / v; b.vy *= 14 / v; } b.ox = b.x; b.oy = b.y; b.x += b.vx * h; b.y += b.vy * h; } }
      for (const t of T) if (t.grab) {   // the finger pulls where it took hold; the rest of the toy follows
        this.middle(t); const g = t.grab, c = Math.cos(t.a), q = Math.sin(t.a), dx = g.x - (t.cx + g.lx * c - g.ly * q), dy = g.y - (t.cy + g.lx * q + g.ly * c), d = Math.hypot(dx, dy) || 1, k = Math.min(.16, .055 / d); t.p.forEach((b, i) => { b.x += dx * k * g.w[i]; b.y += dy * k * g.w[i] - G * h * h * .9; });
      }
      for (const t of T) this.middle(t);
      for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
        const A = T[i], B = T[j]; if ((A.cx - B.cx) ** 2 + (A.cy - B.cy) ** 2 > (A.R + B.R) ** 2) continue;
        const wa = A.grab ? .3 : 1, wb = B.grab ? .3 : 1;
        for (const a of A.p) for (const b of B.p) {
          const dx = b.x - a.x, dy = b.y - a.y, R = (a.r + b.r) * .97, d2 = dx * dx + dy * dy; if (d2 >= R * R || d2 < 1e-9) continue;
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, pen = R - d, ia = wa / a.m, ib = wb / b.m, w = ia + ib, push = pen * .42 * Math.min(1, a.k + b.k + .15), pa = push * ia / w, pb = push * ib / w;
          const rx = b.x - b.ox - (a.x - a.ox), ry = b.y - b.oy - (a.y - a.oy), rn = rx * nx + ry * ny; if (rn < -.0065 && a.r > .1 && b.r > .1) this.hits.push(-rn / h);
          a.x -= nx * pa; a.y -= ny * pa; b.x += nx * pb; b.y += ny * pb;
          const tx = rx - rn * nx, ty = ry - rn * ny, tl = Math.hypot(tx, ty); if (tl > 1e-7) { const f = Math.min(1, .5 * pen / tl) * .5, fx = tx * f, fy = ty * f; a.x += fx * ia / w; a.y += fy * ia / w; b.x -= fx * ib / w; b.y -= fy * ib / w; }
        }
      }
      for (const t of T) for (const b of t.p) {
        const lo = FLOOR + b.r - b.y; if (lo > 0) { if (b.vy < -1.8 && b.r > .1) this.hits.push(-b.vy); b.y += lo * .6; const vx = b.x - b.ox; b.x -= vx * Math.min(1, .7 * lo / (Math.abs(vx) + 1e-9)) * .8; }
        const l = -this.half + b.r - b.x, r = b.x + b.r - this.half; if (l > 0) b.x += l * .7; if (r > 0) b.x -= r * .7; const up = b.y + b.r - this.ceil; if (up > 0) b.y -= up * .7;
      }
      for (const t of T) {
        this.middle(t); let A = 0, B = 0; for (const b of t.p) { const x = b.x - t.cx, y = b.y - t.cy; A += b.m * (x * b.qx + y * b.qy); B += b.m * (y * b.qx - x * b.qy); }
        t.a = Math.atan2(B, A); const up = t.grab ? .004 : .0011, a = t.a - wrap(t.a) * up, c = Math.cos(a), q = Math.sin(a);
        for (const b of t.p) { const x = t.cx + b.qx * c - b.qy * q, y = t.cy + b.qx * q + b.qy * c, k = b.k * .5; b.x += (x - b.x) * k; b.y += (y - b.y) * k; let ex = b.x - x, ey = b.y - y; const e = Math.hypot(ex, ey), m = b.r * .55; if (e > m) { b.x = x + ex * m / e; b.y = y + ey * m / e; } b.gx = x; b.gy = y; }
      }
      for (const t of T) for (const b of t.p) { b.vx = (b.x - b.ox) / h; b.vy = (b.y - b.oy) / h; }
      for (const t of T) { let vx = 0, vy = 0; for (const b of t.p) { vx += b.vx * b.m; vy += b.vy * b.m; } vx /= t.M; vy /= t.M; const calm = (Math.hypot(vx, vy) < .12 ? .975 : .9985) * tired; for (const b of t.p) { b.vx = (vx + (b.vx - vx) * .975) * calm; b.vy = (vy + (b.vy - vy) * .975) * calm; } }
    }
    let far = 0; T.forEach((t, i) => { this.middle(t); t.x = t.cx; t.y = t.cy; far = Math.max(far, Math.hypot(t.cx - was[i][0], t.cy - was[i][1]), Math.abs(wrap(t.a - was[i][2])) * .4); });
    this.still = far < .0011 && !T.some(t => t.grab) ? this.still + 1 : 0; if (this.still > 26) this.asleep = true;
    return true;
  }
  // for the picture: where the toy's own middle is, how it is turned, and how far each cushion is out of place
  view(t, out) { const c = Math.cos(t.a), s = Math.sin(t.a); out.x = t.cx - t.mx * c + t.my * s; out.y = t.cy - t.mx * s - t.my * c; out.c = c; out.s = s; t.p.forEach((b, i) => { const x = t.cx + b.qx * c - b.qy * s, y = t.cy + b.qx * s + b.qy * c; out.d[i * 2] = b.x - x; out.d[i * 2 + 1] = b.y - y; }); return out; }
}
