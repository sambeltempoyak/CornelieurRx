// The tray the pills lie in: a porcelain rim with a gilt line, following the
// outline of the shelf whatever its shape, and a lined bed pressed with one
// dimple for each pill. Drawn once per shift onto its own canvas behind the
// board, so nothing here is redrawn while she plays.
const LOOKS = {
  macaron: { rim: ['#FFFDFB', '#FBE6E6', '#E3D0EC'], edge: 'rgba(116,84,150,.55)', bed: ['#B3C7E6', '#8DA5D0'], deep: '40,56,104', lip: '226,238,255', gilt: ['#F6DFA6', '#C99444', '#F1D08A'] },
  drawer: { rim: ['#E9C9A2', '#C4946A', '#96684A'], edge: 'rgba(70,40,20,.6)', bed: ['#5F8071', '#41594E'], deep: '14,30,24', lip: '176,208,190', gilt: ['#F3DDA0', '#B98C3C', '#E8CB84'] },
  blister: { rim: ['#FFFFFF', '#DDE1EC', '#B4BACD'], edge: 'rgba(84,92,124,.55)', bed: ['#DADFEB', '#B9C0D5'], deep: '74,82,120', lip: '255,255,255', gilt: ['#FBE7F0', '#D58CA6', '#F6D3E0'] },
};
export const RIM = 13; // how far the rim stands out round the places, in pixels

// The outline of the open places as closed loops of corners, running clockwise.
export function loops(open, rows, cols) {
  const next = new Map(), add = (x0, y0, x1, y1) => { const k = x0 + ',' + y0; (next.get(k) || next.set(k, []).get(k)).push([x1, y1]); };
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (open(r, c)) {
    if (!open(r - 1, c)) add(c, r, c + 1, r);
    if (!open(r, c + 1)) add(c + 1, r, c + 1, r + 1);
    if (!open(r + 1, c)) add(c + 1, r + 1, c, r + 1);
    if (!open(r, c - 1)) add(c, r + 1, c, r);
  }
  const out = [];
  while (next.size) {
    let [k] = next.keys(), at = k.split(',').map(Number), dir = null; const from = k, pts = [];
    do {
      const ways = next.get(k); let i = 0;
      if (ways.length > 1 && dir) i = Math.max(0, ways.findIndex(w => (w[0] - at[0]) * -dir[1] + (w[1] - at[1]) * dir[0] > 0));
      const to = ways.splice(i, 1)[0]; if (!ways.length) next.delete(k);
      const d = [to[0] - at[0], to[1] - at[1]];
      if (!dir || d[0] !== dir[0] || d[1] !== dir[1]) pts.push([at[0], at[1], dir, d]);
      dir = d; at = to; k = at.join(',');
    } while (k !== from && next.has(k));
    pts[0][2] = dir;
    if (dir[0] === pts[0][3][0] && dir[1] === pts[0][3][1]) pts.shift();
    out.push(pts);
  }
  return out;
}
// A loop pushed out by e pixels with its corners rounded, as path text.
function pathOf(pts, cell, e, radius) {
  const P = pts.map(([x, y, a, b]) => [x * cell + (a[1] + b[1]) * e, y * cell - (a[0] + b[0]) * e, a, b]); // outward is to the left of the way we walk
  let d = '';
  P.forEach(([x, y, a, b], i) => {
    const turn = a[0] * b[1] - a[1] * b[0], r = Math.max(2, turn > 0 ? radius + e : radius - e);
    d += `${i ? 'L' : 'M'}${x - a[0] * r} ${y - a[1] * r}Q${x} ${y} ${x + b[0] * r} ${y + b[1] * r}`;
  });
  return d + 'Z';
}
// Paints the tray and returns the path its light runs along, in the tray's own pixels.
export function paintTray(cv, open, rows, cols, cell, dpr, skin) {
  const T = LOOKS[skin] || LOOKS.macaron, pad = RIM + 22, W = cols * cell + pad * 2, H = rows * cell + pad * 2;
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, pad * dpr, pad * dpr);
  const L = loops(open, rows, cols), path = e => new Path2D(L.map(l => pathOf(l, cell, e, 13)).join('')), w = cols * cell, h = rows * cell;
  const grad = (cs, x0, y0, x1, y1) => { const q = g.createLinearGradient(x0, y0, x1, y1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q; };
  const rim = path(RIM), bed = path(1);
  // it stands on air above the hall: one close shadow, one wide
  g.save(); g.shadowColor = 'rgba(66,40,110,.42)'; g.shadowBlur = 20 * dpr; g.shadowOffsetY = 11 * dpr; g.shadowOffsetX = -3 * dpr; g.fillStyle = T.rim[2]; g.fill(rim, 'evenodd'); g.restore();
  // the thickness of the rim, then its face
  g.save(); g.translate(0, 3.5); g.fillStyle = T.edge; g.fill(rim, 'evenodd'); g.restore();
  g.fillStyle = grad(T.rim, w, -RIM, 0, h + RIM); g.fill(rim, 'evenodd');
  g.save(); g.clip(rim, 'evenodd');
  g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.95)'; g.save(); g.translate(-.8, 1.2); g.stroke(path(RIM - .5)); g.restore();
  g.lineWidth = 5; g.strokeStyle = T.edge; g.globalAlpha = .28; g.save(); g.translate(1, -2.5); g.stroke(path(RIM)); g.restore(); g.globalAlpha = 1;
  g.restore();
  // the groove the light runs in
  g.lineJoin = 'round';
  g.lineWidth = 3.4; g.strokeStyle = 'rgba(110,80,120,.26)'; g.stroke(path(7.2));
  g.lineWidth = 1.5; g.strokeStyle = grad(T.gilt, w, 0, 0, h); g.stroke(path(7));
  // the bed
  g.save(); g.clip(bed, 'evenodd');
  g.fillStyle = grad(T.bed, w, 0, 0, h); g.fillRect(-2, -2, w + 4, h + 4);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (!open(r, c)) continue;
    const x = (c + .5) * cell, y = (r + .5) * cell, R = cell * .47;
    if ((r + c) % 2) { g.fillStyle = `rgba(${T.lip},.10)`; g.fillRect(c * cell, r * cell, cell, cell); }
    const q = g.createRadialGradient(x - R * .1, y + R * .28, R * .2, x, y, R);
    q.addColorStop(0, `rgba(${T.deep},.05)`); q.addColorStop(.72, `rgba(${T.deep},.14)`); q.addColorStop(1, `rgba(${T.deep},.30)`);
    g.fillStyle = q; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
    g.lineWidth = 1.6; g.strokeStyle = `rgba(${T.lip},.75)`; g.beginPath(); g.arc(x, y, R - .4, Math.PI * .12, Math.PI * .9); g.stroke();
    g.lineWidth = 1.4; g.strokeStyle = `rgba(${T.deep},.28)`; g.beginPath(); g.arc(x, y, R - .4, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
  }
  // the rim's shadow falls into the bed from the top right
  g.shadowColor = `rgba(${T.deep},.75)`; g.shadowBlur = 9 * dpr; g.shadowOffsetX = -2 * dpr; g.shadowOffsetY = 4 * dpr;
  const outside = new Path2D(); outside.rect(-60, -60, w + 120, h + 120); outside.addPath(path(2)); g.fillStyle = '#fff'; g.fill(outside, 'evenodd');
  g.restore();
  g.lineWidth = 1.4; g.strokeStyle = `rgba(${T.deep},.34)`; g.stroke(path(1.4));
  const outer = L.reduce((a, b) => { const s = l => Math.max(...l.map(p => p[0])) - Math.min(...l.map(p => p[0])); return s(b) > s(a) ? b : a; });
  // where the bow is tied: the lowest edge, a little in from its left end
  const low = Math.max(...outer.map(p => p[1])), xs = outer.filter(p => p[1] === low).map(p => p[0]);
  return { d: pathOf(outer, cell, 7, 13), pad, W, H, bowX: (Math.min(...xs) + .9) * cell, bowY: low * cell + RIM };
}
