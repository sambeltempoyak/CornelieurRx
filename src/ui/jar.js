// An order is a glass jar on the counter. Every pill she sends lands in it and
// stays, so how full it is needs no bar and no number to be understood. When the
// order is complete the lid comes down.
import { bakeJar } from './pill-bake.js';

// Where each of n pills comes to rest: rows from the bottom up, each row offset
// like oranges in a crate, the pill as large as the jar allows.
export function packing(n, w, h) {
  for (let s = Math.min(w, h) * .62; s > 5; s -= .5) {
    const dx = s * .92, dy = s * .74, out = [];
    for (let r = 0; out.length < n; r++) {
      const y = h - s * .46 - r * dy; if (y - s * .4 < 0) break;
      const odd = r % 2, room = w - s - (odd ? dx * .5 : 0) * 1, k = Math.floor(room / dx + 1e-6) + 1, left = (w - (k - 1) * dx) / 2 + (odd ? dx * .22 : -dx * .22) * (k * dx + dx * .4 < w ? 1 : 0);
      for (let i = 0; i < k && out.length < n; i++) { const j = r * 7 + i * 13; out.push({ x: left + i * dx + ((j % 5) - 2) * s * .02, y: y + ((j % 3) - 1) * s * .03, a: ((j * 37) % 100 - 50) / 110, s }); }
    }
    if (out.length >= n) return out;
  }
  return Array.from({ length: n }, (_, i) => ({ x: w / 2, y: h - 4 - i, a: 0, s: 6 }));
}

export class Jar {
  constructor(canvas, order, sprite) { this.cv = canvas; this.o = order; this.sprite = sprite; this.balls = []; this.lid = order.done ? 1 : 0; this.raf = 0; this.size(); for (let i = 0; i < order.landed; i++) this.balls.push({ i, k: 1 }); this.draw(); }
  size() {
    const w = Math.max(40, this.cv.clientWidth), h = Math.max(40, this.cv.clientHeight), d = Math.min(3, window.devicePixelRatio || 1);
    this.w = w; this.h = h; this.d = d; this.cv.width = Math.round(w * d); this.cv.height = Math.round(h * d);
    const jw = Math.min(w - 6, h * 1.12); this.jw = jw; this.x0 = (w - jw) / 2;
    this.in = { x: this.x0 + jw * .075, y: h * .235, w: jw * .85, h: h * .70 };
    this.places = packing(this.o.need, this.in.w, this.in.h);
  }
  // one more pill, dropped through the neck
  land() { const i = this.balls.length; if (i < this.places.length) { this.balls.push({ i, k: 0, t: performance.now() }); this.wake(); } }
  close() { this.shut = performance.now(); this.wake(); }
  wake() { if (!this.raf) this.raf = requestAnimationFrame(t => this.tick(t)); }
  tick(now) {
    this.raf = 0; let busy = false;
    for (const b of this.balls) if (b.k < 1) { b.k = Math.min(1, (now - b.t) / 330); busy = true; }
    if (this.shut && this.lid < 1) { this.lid = Math.min(1, (now - this.shut) / 420); busy = true; }
    this.draw(); if (busy && this.cv.isConnected) this.wake();
  }
  draw() {
    const g = this.cv.getContext('2d'), { w, h, d, jw, x0 } = this; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    const art = bakeJar(Math.round(jw * d), Math.round(h * d)), put = (c, dy = 0) => c && g.drawImage(c, x0, dy, jw, h);
    // it stands on the counter
    const s = g.createRadialGradient(w / 2 - 4, h - 3, 2, w / 2 - 4, h - 3, jw * .55); s.addColorStop(0, 'rgba(60,34,90,.42)'); s.addColorStop(1, 'rgba(60,34,90,0)');
    g.save(); g.translate(0, h * .93); g.scale(1, .1); g.translate(0, -h * .93); g.fillStyle = s; g.fillRect(0, -h * 4, w, h * 12); g.restore();
    if (art) put(art.back); else { g.fillStyle = 'rgba(255,255,255,.35)'; g.strokeStyle = 'rgba(120,96,160,.7)'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x0 + jw * .05, h * .16, jw * .9, h * .8, 12); g.fill(); g.stroke(); }
    const pic = this.sprite();
    if (pic) for (const b of this.balls) {
      const p = this.places[b.i], k = b.k, fall = k < .62 ? (k / .62) ** 2 : 1 - Math.sin((k - .62) / .38 * Math.PI) * .07, y0 = -this.in.y * .6, z = p.s * 1.22;
      g.save(); g.translate(this.in.x + p.x, this.in.y + y0 + (p.y - y0) * fall); g.rotate(p.a + (1 - k) * 1.6); g.drawImage(pic, -z / 2, -z / 2, z, z); g.restore();
    }
    if (art) put(art.front);
    if (this.lid) { const k = this.lid, y = k < .6 ? -h * .5 * (1 - (k / .6) ** 2) : -Math.sin((k - .6) / .4 * Math.PI) * h * .035; g.globalAlpha = Math.min(1, k * 4); if (art) put(art.lid, y); g.globalAlpha = 1; }
  }
}
