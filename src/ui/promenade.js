// The promenade nearer to us than the running path, in pictures: big flat pieces that go by in front (books, bench, a pub's
// table, foxgloves), and paving that runs away to one point. Nothing here is three-dimensional while the game runs: every
// piece was painted once, in perspective and with its shadow (tools/jog/pieces.cjs), and is laid down with a single drawImage.
export const PPM = 44, RISE = 175, DEPTH = 9;   // units in a metre on the path; how far the horizon lies above the promenade's far edge; how many metres away that edge is

// w, h: pixels of the picture, 200 to a metre; ax, ay: where its foot stands in it; tall: metres
const PX = 200;
export const PIECES = {
  books: { tall: .86, dy: 128, looks: [['books', 622, 392, 357, 243]] },
  bench: { tall: .9, dy: 122, looks: [['bench', 412, 430, 238, 262], ['bench1', 485, 417, 337, 259]] },
  pub: { tall: .9, dy: 132, looks: [['pub', 529, 490, 293, 250], ['pub1', 540, 489, 321, 249]] },
  foxglove: { tall: 1.35, dy: 150, looks: [['foxglove', 379, 403, 282, 310]] },
};
const pics = {};
// Unpacked away from the main thread and kept, so nothing is decoded in the middle of a run.
export function loadPieces() {
  const all = [];
  for (const p of Object.values(PIECES)) for (const [name] of p.looks) {
    if (pics[name]) { all.push(pics[name].wait); continue; }
    const at = new URL(`../../assets/jog/${name}.webp`, import.meta.url).href, hold = pics[name] = { im: null };
    all.push(hold.wait = fetch(at).then(r => { if (!r.ok) throw new Error(name); return r.blob(); }).then(b => createImageBitmap(b)).then(im => { hold.im = im; })
      .catch(() => new Promise(done => { const im = new Image(); im.onload = () => { hold.im = im; done(); }; im.onerror = () => { delete pics[name]; done(); }; im.src = at; })));
  }
  return all;
}
export const pieceReady = kind => PIECES[kind].looks.every(l => pics[l[0]] && pics[l[0]].im);
// (x, y): where its foot stands; m: units in a metre there
export function drawPiece(cx, kind, look, x, y, m) {
  const [name, w, h, ax, ay] = PIECES[kind].looks[look || 0], p = pics[name]; if (!p || !p.im) return;
  const k = m / PX; cx.drawImage(p.im, x - ax * k, y - ay * k, w * k, h * k);
}

// Joints of the slabs, 0.77 m each, set like bricks; they all run to the same point on the horizon, so they turn as she goes by.
const SLAB = 34, ROW = .77;
const down = z => RISE * (DEPTH / z - 1);
export function drawJoints(cx, scroll, W, top, bottom) {
  const mid = W / 2; cx.beginPath();
  const warm = [];
  for (let r = 0; r < 8; r++) {
    const za = DEPTH - r * ROW, zb = za - ROW, ya = top + down(za); if (ya > bottom) break;
    const a = DEPTH / za, b = DEPTH / zb, yb = top + down(zb), shift = scroll / SLAB + (r & 1) * .5, first = Math.floor(shift - mid / a / SLAB), lastOne = Math.ceil(shift + mid / a / SLAB);
    for (let k = first; k <= lastOne; k++) {
      const x = (k - shift) * SLAB; cx.moveTo(mid + x * a, ya); cx.lineTo(mid + x * b, yb);
      if (((k * 73 + r * 151) % 11 + 11) % 11 === 0) warm.push(x, a, b, ya, yb);
    }
  }
  cx.strokeStyle = 'rgba(150,132,128,.34)'; cx.lineWidth = .9; cx.stroke();
  if (!warm.length) return;
  cx.beginPath();   // here and there a slab of a warmer stone
  for (let i = 0; i < warm.length; i += 5) { const x = warm[i], a = warm[i + 1], b = warm[i + 2], ya = warm[i + 3], yb = warm[i + 4]; cx.moveTo(mid + x * a, ya); cx.lineTo(mid + (x + SLAB) * a, ya); cx.lineTo(mid + (x + SLAB) * b, yb); cx.lineTo(mid + x * b, yb); cx.closePath(); }
  cx.fillStyle = 'rgba(214,160,140,.16)'; cx.fill();
}
// The ground itself and the joints across it: they do not move, so they are painted once.
export function paintGround(cx, W, h) {
  const g = cx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#EADFCF'); g.addColorStop(.45, '#DCCBBB'); g.addColorStop(1, '#BFA6A8');
  cx.fillStyle = g; cx.fillRect(0, 0, W, h);
  cx.strokeStyle = 'rgba(150,132,128,.34)';
  for (let r = 1; r < 8; r++) { const y = down(DEPTH - r * ROW); if (y > h) break; cx.lineWidth = .7 + r * .1; cx.beginPath(); cx.moveTo(0, y); cx.lineTo(W, y); cx.stroke(); }
}
// Plane trees stand just out of sight in front: patches of their shade lie on the stone, near ones large and quick, far ones small.
const LANES = [[7.2, 0], [5.2, 4.2]], EVERY = 7.4;
export const SHADE = [150, 46];
export function paintShade(cx) {
  cx.translate(SHADE[0] / 2, SHADE[1] / 2);
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26); cx.fillStyle = i % 3 ? 'rgba(122,98,132,.075)' : 'rgba(110,112,120,.07)'; cx.beginPath(); cx.ellipse(Math.cos(a) * r * 56, Math.sin(a) * r * 15, 12 + (i % 4) * 3, 4.2 + (i % 3), .2, 0, Math.PI * 2); cx.fill(); }
}
export function drawShades(cx, pic, scroll, W, top) {
  const run = scroll / PPM;
  for (const [z, at] of LANES) {
    const m = PPM * DEPTH / z, half = W / 2 / m + 2.2, y = top + down(z), w = SHADE[0] * DEPTH / z, h = SHADE[1] * DEPTH / z;
    for (let x = ((at - run) % EVERY + EVERY) % EVERY - EVERY * Math.ceil((half + EVERY) / EVERY); x < half; x += EVERY) if (x > -half) cx.drawImage(pic, W / 2 + x * m - w / 2, y - h / 2, w, h);
  }
}
// What an animal says when it is content
export function drawHearts(cx, x, y, t, size = 2.6) {
  for (let i = 0; i < 3; i++) {
    const a = t - .35 - i * .45; if (a < 0 || a > 1.3) continue;
    const r = size, hx = x + (i - 1) * r * 2.7 + Math.sin(a * 5 + i) * r * .8, hy = y - a * r * 8.5;
    cx.globalAlpha = Math.min(1, (1.3 - a) * 2); cx.fillStyle = '#EE7FA0';
    cx.beginPath(); cx.moveTo(hx, hy + r); cx.bezierCurveTo(hx - r * 2, hy - r * .6, hx - r * .5, hy - r * 1.6, hx, hy - r * .4); cx.bezierCurveTo(hx + r * .5, hy - r * 1.6, hx + r * 2, hy - r * .6, hx, hy + r); cx.fill(); cx.globalAlpha = 1;
  }
}
