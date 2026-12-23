// The town, painted once. The Quarter is a very large drawing (tens of thousands of
// shapes); kept live, a phone redraws it on every slide and every small change. Here it
// is cut into tiles along the street and each tile is painted into a picture, once:
// the ground (streets, grass, river) in one layer and everything that stands on it
// (buildings, trees, bridges) in another, so the people and cars can pass between the
// two. After that, sliding the town only moves pictures.
//
// A first opening is quick for three reasons. The whole town is first painted small, in one go, and
// lies soft under the tiles until they are sharp. The tiles in view come first, and a new one is begun
// while the last is still being packed. And finished tiles are kept on the phone, each under the
// fingerprint of its own drawing: the next opening takes them from there, and only what she has
// built since is painted.
//
//   const bake = townBake({ ground, objects, soft, W, H })   empty elements (soft: a canvas), city size in its own units
//   bake.size(k)            picture pixels per city unit (page scale x screen density)
//   bake.ground(svg)        the base drawing; a new string repaints the ground
//   bake.objects(list)      [{ x?, r?, y, svg }] far to near is sorted here; no x = on every tile
//   bake.touch(x, r)        the objects near x changed: repaint those tiles; resolves when shown
//   bake.look(x)            where the player is looking: those tiles are painted first
//   bake.done()             true when nothing waits
//   bake.check()            look for tiles that lost their picture (or never got one) and paint them again

const XMLNS = 'xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"';
const PAD = 230; // how far outside its tile an object may still show in it (its art is wider than its footprint)

// A short fingerprint of a drawing.
function mark(s, h = 7) { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
// Finished tiles, kept on the phone. Everything here may fail quietly: then the tile is simply painted again.
const keep = (() => {
  const box = () => caches.open('crx-town'), used = new Set();
  return {
    async get(name) { used.add(name); try { const r = await (await box()).match(name); return r ? await r.blob() : null; } catch (e) { return null; } },
    async put(name, blob) { try { await (await box()).put(name, new Response(blob)); } catch (e) { /* no room, or not allowed here */ } },
    async tidy() { try { const c = await box(); for (const q of await c.keys()) if (!used.has(new URL(q.url).pathname)) await c.delete(q); } catch (e) { /* fine */ } },
  };
})();

export function townBake({ ground, objects, soft = null, W, H, tile = 480 }) {
  const n = Math.ceil(W / tile);
  const strip = host => {
    host.textContent = '';
    return Array.from({ length: n }, (_, i) => {
      const im = new Image(); im.alt = ''; im.draggable = false; im.decoding = 'async';
      im.style.cssText = `opacity:0;transition:opacity .45s ease-out;position:absolute;top:0;height:100%;left:${(100 * i * tile / W).toFixed(4)}%;width:${(100 * Math.min(tile, W - i * tile) / W).toFixed(4)}%`;
      host.appendChild(im); return im;
    });
  };
  const img = { g: strip(ground), o: strip(objects) };
  const want = { g: new Set(), o: new Set() };   // tiles waiting for paint
  const waiters = [];                            // { tiles: Set of 'o3', go }
  const fails = {};                              // how often a tile could not be painted; after three times it waits for the next check()
  let base = '', defs = '', objs = [], k = 2, focus = W / 2, busy = false, cv = null, baseMark = 0, flying = 0, softOn = false, softTried = false;
  const turn = {};                               // which painting of a tile is the newest: an older one that arrives late is dropped

  const all = set => { for (let i = 0; i < n; i++) set.add(i); };
  const span = (x, r) => { const a = Math.max(0, Math.floor((x - r - PAD) / tile)), b = Math.min(n - 1, Math.floor((x + r + PAD) / tile)); const out = []; for (let i = a; i <= b; i++) out.push(i); return out; };

  function source(layer, i) {
    const x0 = i * tile, tw = Math.min(tile, W - x0), x1 = x0 + tw;
    let inner;
    if (layer === 'g') inner = base;
    else inner = defs + objs.filter(o => o.x === undefined || (o.x + (o.r || 0) + PAD >= x0 && o.x - (o.r || 0) - PAD <= x1)).map(o => o.svg).join('');
    return { tw, svg: `<svg ${XMLNS} width="${Math.round(tw * k)}" height="${Math.round(H * k)}" viewBox="${x0} 0 ${tw} ${H}"><style>.moving{display:none}</style>${inner}</svg>` };
  }
  // A tile and what stands on it show together, so no building blinks out while its neighbour is painted.
  function reveal(i, anyway) {
    const g = img.g[i], o = img.o[i]; if (!anyway && !(g.dataset.u && o.dataset.u)) return;
    g.style.opacity = o.style.opacity = 1;
    if (softOn && img.g.every(e => e.style.opacity === '1')) { softOn = false; setTimeout(() => { if (soft) { soft.width = soft.height = 0; } }, 700); }
  }
  // The whole town, small: one drawing, a third of a second, and there is something to look at everywhere.
  function sketch() {
    return new Promise(done => {
      const q = 0.34, w = Math.round(W * q), h = Math.round(H * q), pic = new Image();
      const url = URL.createObjectURL(new Blob([`<svg ${XMLNS} width="${w}" height="${h}" viewBox="0 0 ${W} ${H}"><style>.moving{display:none}</style>${base}${objs.map(o => o.svg).join('')}</svg>`], { type: 'image/svg+xml' }));
      const end = () => { URL.revokeObjectURL(url); done(); };
      pic.onerror = end;
      pic.onload = () => { try { soft.width = w; soft.height = h; soft.getContext('2d').drawImage(pic, 0, 0, w, h); softOn = true; } catch (e) { /* the tiles will do */ } end(); };
      pic.src = url;
    });
  }
  // drawn() is called when the next tile may begin; the promise ends when this one is on the screen.
  async function paint(layer, i, drawn) {
    const key = layer + i, mine = turn[key] = (turn[key] || 0) + 1, { tw, svg } = source(layer, i);
    const name = `/town/${key}-${layer === 'g' ? `${baseMark}-${Math.round(k * 100)}` : mark(svg)}`;
    const put = (src, blob) => new Promise(done => {
      const el = img[layer][i], old = el.dataset.u;
      if (mine !== turn[key]) { if (blob) URL.revokeObjectURL(src); return done(); }
      const end = () => { if (old && old !== src) URL.revokeObjectURL(old); };
      el.onload = () => { end(); fails[key] = 0; reveal(i); done(); };
      el.onerror = () => { end(); lost(); done(); };
      el.dataset.u = src; el.src = src;
    });
    const lost = () => { if ((fails[key] = (fails[key] || 0) + 1) <= 3) want[layer].add(i); else reveal(i, true); };
    const kept = await keep.get(name);
    if (kept) { drawn(); return put(URL.createObjectURL(kept), true); }
    if (soft && !softOn && !softTried) { softTried = true; await sketch(); }
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), pic = new Image();
    if (!await new Promise(ok => { pic.onload = () => ok(true); pic.onerror = () => ok(false); pic.src = url; })) { URL.revokeObjectURL(url); lost(); drawn(); return; }
    let blob = null;
    try {
      cv = cv || document.createElement('canvas');
      const w = Math.round(tw * k), h = Math.round(H * k);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const cx = cv.getContext('2d'); cx.clearRect(0, 0, w, h); cx.drawImage(pic, 0, 0, w, h);
      // packing takes longer than drawing and is done beside it, so the next tile begins now
      const packed = new Promise(ok => cv.toBlob(ok, 'image/webp', layer === 'g' ? 0.86 : 0.9));
      drawn(); blob = await packed;
    } catch (e) { drawn(); }   // a browser that will not let the canvas be read: show the drawing itself
    if (!blob) return put(url, true);
    URL.revokeObjectURL(url); keep.put(name, blob);
    return put(URL.createObjectURL(blob), true);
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
    if (busy || flying > 2) return;
    const job = next();
    if (!job) return;
    busy = true; flying++; want[job[0]].delete(job[1]);
    let begun = false;
    const go = () => { if (begun) return; begun = true; busy = false; setTimeout(pump, bd(job) < tile * 2 ? 0 : 60); };   // near tiles at once; far ones leave the phone a breath between them
    paint(job[0], job[1], go).catch(() => {}).then(() => {
      flying--; go();
      const key = job[0] + job[1];
      for (let w = waiters.length - 1; w >= 0; w--) { waiters[w].tiles.delete(key); if (!waiters[w].tiles.size) { waiters[w].go(); waiters.splice(w, 1); } }
      if (!flying && !want.g.size && !want.o.size) keep.tidy(); else pump();
    });
  }
  const bd = job => Math.abs((job[1] + 0.5) * tile - focus);

  return {
    size(px) { px = Math.round(px * 100) / 100; if (px !== k) { k = px; all(want.g); all(want.o); } },
    ground(svg) {
      if (svg === base) return;
      base = svg; baseMark = mark(svg, 7);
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
    done: () => !flying && !want.g.size && !want.o.size,
    tiles: n,
  };
}
