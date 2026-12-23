// The town, painted once. The Quarter is a very large drawing (tens of thousands of
// shapes); kept live, a phone redraws it on every slide and every small change. Here it
// is cut into tiles along the street and each tile is painted into a picture, once:
// the ground (streets, grass, river) in one layer and everything that stands on it
// (buildings, trees, bridges) in another, so the people and cars can pass between the
// two. After that, sliding the town only moves pictures.
//
//   const bake = townBake({ ground, objects, W, H })   two empty elements, city size in its own units
//   bake.size(k)            picture pixels per city unit (page scale x screen density)
//   bake.ground(svg)        the base drawing; a new string repaints the ground
//   bake.objects(list)      [{ x?, r?, y, svg }] far to near is sorted here; no x = on every tile
//   bake.touch(x, r)        the objects near x changed: repaint those tiles; resolves when shown
//   bake.look(x)            where the player is looking: those tiles are painted first
//   bake.done()             true when nothing waits
//   bake.check()            look for tiles that lost their picture (or never got one) and paint them again

const XMLNS = 'xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"';
const PAD = 230; // how far outside its tile an object may still show in it (its art is wider than its footprint)

export function townBake({ ground, objects, W, H, tile = 480 }) {
  const n = Math.ceil(W / tile);
  const strip = host => {
    host.textContent = '';
    return Array.from({ length: n }, (_, i) => {
      const im = new Image(); im.alt = ''; im.draggable = false; im.decoding = 'async';
      im.style.cssText = `position:absolute;top:0;height:100%;left:${(100 * i * tile / W).toFixed(4)}%;width:${(100 * Math.min(tile, W - i * tile) / W).toFixed(4)}%`;
      host.appendChild(im); return im;
    });
  };
  const img = { g: strip(ground), o: strip(objects) };
  const want = { g: new Set(), o: new Set() };   // tiles waiting for paint
  const waiters = [];                            // { tiles: Set of 'o3', go }
  const fails = {};                              // how often a tile could not be painted; after three times it waits for the next check()
  let base = '', defs = '', objs = [], k = 2, focus = W / 2, busy = false, gen = 0, cv = null;

  const all = set => { for (let i = 0; i < n; i++) set.add(i); };
  const span = (x, r) => { const a = Math.max(0, Math.floor((x - r - PAD) / tile)), b = Math.min(n - 1, Math.floor((x + r + PAD) / tile)); const out = []; for (let i = a; i <= b; i++) out.push(i); return out; };

  function source(layer, i) {
    const x0 = i * tile, tw = Math.min(tile, W - x0), x1 = x0 + tw;
    let inner;
    if (layer === 'g') inner = base;
    else inner = defs + objs.filter(o => o.x === undefined || (o.x + (o.r || 0) + PAD >= x0 && o.x - (o.r || 0) - PAD <= x1)).map(o => o.svg).join('');
    return { tw, svg: `<svg ${XMLNS} width="${Math.round(tw * k)}" height="${Math.round(H * k)}" viewBox="${x0} 0 ${tw} ${H}"><style>.moving{display:none}</style>${inner}</svg>` };
  }
  function paint(layer, i) {
    const mine = gen, { tw, svg } = source(layer, i);
    return new Promise(done => {
      const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), pic = new Image();
      const lost = () => { const key = layer + i; if ((fails[key] = (fails[key] || 0) + 1) <= 3) want[layer].add(i); done(); };
      const put = src => { const el = img[layer][i], old = el.dataset.u, end = () => { if (old && old !== src) URL.revokeObjectURL(old); }; el.onload = () => { end(); fails[layer + i] = 0; done(); }; el.onerror = () => { end(); lost(); }; el.dataset.u = src.startsWith('blob:') ? src : ''; el.src = src; };
      pic.onerror = () => { URL.revokeObjectURL(url); lost(); };
      pic.onload = () => {
        if (mine !== gen && layer === 'g') { URL.revokeObjectURL(url); return done(); }
        try {
          cv = cv || document.createElement('canvas');
          const w = Math.round(tw * k), h = Math.round(H * k);
          if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
          const cx = cv.getContext('2d'); cx.clearRect(0, 0, w, h); cx.drawImage(pic, 0, 0, w, h);
          // the ground has no holes, so it can be a small JPEG-like picture; what stands on it needs its see-through parts
          cv.toBlob(b => { if (b) { URL.revokeObjectURL(url); put(URL.createObjectURL(b)); } else put(url); }, 'image/webp', layer === 'g' ? 0.86 : 0.9);
        } catch (e) { put(url); }   // a browser that will not let the canvas be read: show the drawing itself
      };
      pic.src = url;
    });
  }
  function next() {
    let best = null, bd = Infinity;
    for (const layer of ['g', 'o']) for (const i of want[layer]) {
      const d = Math.abs((i + 0.5) * tile - focus) + (layer === 'o' ? 1 : 0);
      if (d < bd) { bd = d; best = [layer, i]; }
    }
    return best;
  }
  function pump() {
    if (busy) return;
    const job = next();
    if (!job) return;
    busy = true; want[job[0]].delete(job[1]);
    paint(job[0], job[1]).then(() => {
      busy = false;
      const key = job[0] + job[1];
      for (let w = waiters.length - 1; w >= 0; w--) { waiters[w].tiles.delete(key); if (!waiters[w].tiles.size) { waiters[w].go(); waiters.splice(w, 1); } }
      // near tiles at once; far ones leave the phone a breath between them
      setTimeout(pump, bd(job) < tile * 2 ? 0 : 60);
    });
  }
  const bd = job => Math.abs((job[1] + 0.5) * tile - focus);

  return {
    size(px) { px = Math.round(px * 100) / 100; if (px !== k) { k = px; gen++; all(want.g); all(want.o); } },
    ground(svg) {
      if (svg === base) return;
      base = svg; gen++;
      const d = (svg.match(/<defs[\s\S]*?<\/defs>/g) || []).join('');
      all(want.g); if (d !== defs) { defs = d; all(want.o); }
      pump();
    },
    objects(list) { objs = list.slice().sort((a, b) => a.y - b.y); all(want.o); pump(); },
    set(list) { objs = list.slice().sort((a, b) => a.y - b.y); },   // new list, nothing repainted until touch()
    touch(x, r = 0) {
      const tiles = span(x, r); tiles.forEach(i => want.o.add(i));
      const p = new Promise(go => waiters.push({ tiles: new Set(tiles.map(i => 'o' + i)), go }));
      pump(); return p;
    },
    look(x) { focus = x; pump(); },
    check() {
      for (const layer of ['g', 'o']) img[layer].forEach((el, i) => { if (!want[layer].has(i) && (!el.dataset.u || (el.complete && !el.naturalWidth))) { fails[layer + i] = 0; want[layer].add(i); } });
      if (base) pump();
    },
    done: () => !busy && !want.g.size && !want.o.size,
    tiles: n,
  };
}
