// The town, painted once. The Quarter is a very large drawing (tens of thousands of
// shapes); kept live, a phone redraws it on every slide and every small change. Here it
// is cut into tiles along the street and each tile is painted into a picture, once:
// the ground (streets, grass, river) in one layer and everything that stands on it
// (buildings, trees, bridges) in another, so the people and cars can pass between the
// two. After that, sliding the town only moves pictures.
//
// Only the part of the town on the screen and next to it is there: a tile is fetched when she comes within a screen
// of it and let go when she is well past. What lies further off costs nothing, however much she has built. Under the
// tiles lies the whole town in one small, soft picture, so a fast slide never meets an empty place.
//
// Finished tiles are kept on the phone, each under the fingerprint of its own drawing: the next time she comes by they
// are taken from there, and only what she has built since is painted. A tile that must be painted waits until the
// street stands still, and when it does, the next tiles along are painted ahead and put away.
//
//   const bake = townBake({ ground, objects, soft, W, H })   empty elements (soft: a canvas), city size in its own units
//   bake.size(k)            picture pixels per city unit (page scale x screen density)
//   bake.ground(svg)        the base drawing; a new string repaints the ground
//   bake.objects(list)      [{ x?, r?, y, svg }] far to near is sorted here; no x = on every tile
//   bake.touch(x, r)        the objects near x changed: repaint those tiles; resolves when shown
//   bake.look(x, half)      where the player is looking, and half the width of the screen: which tiles are there follows from it
//   bake.shot(x, y, w, h, px)  a sharp picture of one spot, drawn anew at px pixels per unit; gives a canvas (or null)
//   bake.done()             true when nothing near waits
//   bake.check()            look for tiles that lost their picture (or never got one) and paint them again

const XMLNS = 'xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"';
const PAD = 230; // how far outside its tile an object may still show in it (its art is wider than its footprint)

// A short fingerprint of a drawing.
function mark(s, h = 7) { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
// Has the phone taken this canvas back? What is painted on it now goes nowhere.
const gone = cx => !!(cx.isContextLost && cx.isContextLost());
// Finished tiles, kept on the phone. Everything here may fail quietly: then the tile is simply painted again.
const keep = (() => {
  const box = () => caches.open('crx-town'), stem = name => name.slice(0, name.indexOf('-') + 1);
  return {
    ok: typeof caches !== 'undefined',
    async get(name) { try { const r = await (await box()).match(name); return r ? await r.blob() : null; } catch (e) { return null; } },
    // the picture of a place takes the place of the last one of it
    async put(name, blob) { try { const c = await box(); for (const q of await c.keys()) { const p = new URL(q.url).pathname; if (p !== name && stem(p) === stem(name)) await c.delete(q); } await c.put(name, new Response(blob)); } catch (e) { /* no room, or not allowed here */ } },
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
  let base = '', defs = '', objs = [], k = 2, focus = W / 2, half = 150, busy = false, cv = null, baseMark = 0, flying = 0, softTried = false, softName = '', later = 0;
  let lookAt = 0, speed = 0;                     // when she last looked elsewhere, and how fast the street slides (units a millisecond)
  const ready = new Set();                       // tiles painted ahead: on the phone, not in the page
  const blobs = {};                              // what the shown tiles are made of, for the soft picture
  const turn = {};                               // which painting of a tile is the newest: an older one that arrives late is dropped

  const all = set => { for (let i = 0; i < n; i++) set.add(i); };
  const span = (x, r) => { const a = Math.max(0, Math.floor((x - r - PAD) / tile)), b = Math.min(n - 1, Math.floor((x + r + PAD) / tile)); const out = []; for (let i = a; i <= b; i++) out.push(i); return out; };

  // How far a tile is from the edge of the screen, in screens: under 1 it is brought in, over 2 it is let go.
  const away = i => Math.max(0, i * tile - focus - half, focus - half - (i + 1) * tile) / (2 * half);
  const near = i => away(i) < 1;
  const sliding = () => speed > 0.3 && performance.now() - lookAt < 130;
  function letGo(i) {
    for (const layer of ['g', 'o']) {
      const el = img[layer][i], key = layer + i; want[layer].add(i);
      if (!el.dataset.u) continue;
      turn[key] = (turn[key] || 0) + 1; el.onload = el.onerror = null; el.style.opacity = 0; el.removeAttribute('src');
      URL.revokeObjectURL(el.dataset.u); delete el.dataset.u; delete blobs[key];
    }
  }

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
  }
  const Q = 0.34, allMark = () => `/town/soft-${mark(objs.map(o => o.svg).join(''), parseInt(baseMark, 36) | 0)}`;
  const softly = fn => { try { if (!soft.width) { soft.width = Math.round(W * Q); soft.height = Math.round(H * Q); } fn(soft.getContext('2d')); } catch (e) { /* the tiles will do */ } };
  const softKeep = () => { clearTimeout(later); later = setTimeout(() => { const name = allMark(); if (soft && soft.width && name !== softName && !gone(soft.getContext('2d'))) soft.toBlob(b => { if (b) { softName = name; keep.put(name, b); } }, 'image/webp', 0.8); }, 1500); };
  // A tile was painted anew: the soft picture under it follows.
  async function softTile(i) {
    const g = blobs['g' + i], o = blobs['o' + i]; if (!soft || !g || !o) return;
    try {
      const x = Math.round(i * tile * Q), w = Math.round(Math.min(W, (i + 1) * tile) * Q) - x, h = Math.round(H * Q), small = { resizeWidth: w, resizeHeight: h, resizeQuality: 'medium' };
      const two = await Promise.all([createImageBitmap(g, small), createImageBitmap(o, small)]);
      softly(cx => { cx.clearRect(x, 0, w, h); for (const b of two) cx.drawImage(b, x, 0); }); two.forEach(b => b.close()); softKeep();
    } catch (e) { /* it stays as it was */ }
  }
  // The whole town, small: one drawing, a third of a second, and there is something to look at everywhere.
  async function sketch() {
    const name = allMark(), old = await keep.get(name);
    if (old) try { const b = await createImageBitmap(old); softly(cx => cx.drawImage(b, 0, 0)); b.close(); softName = name; return; } catch (e) { /* then anew */ }
    return new Promise(done => {
      const w = Math.round(W * Q), h = Math.round(H * Q), pic = new Image();
      const url = URL.createObjectURL(new Blob([`<svg ${XMLNS} width="${w}" height="${h}" viewBox="0 0 ${W} ${H}"><style>.moving{display:none}</style>${base}${objs.map(o => o.svg).join('')}</svg>`], { type: 'image/svg+xml' }));
      const end = () => { URL.revokeObjectURL(url); done(); };
      pic.onerror = end;
      pic.onload = () => { softly(cx => cx.drawImage(pic, 0, 0, w, h)); softKeep(); end(); };
      pic.src = url;
    });
  }
  // drawn() is called when the next tile may begin; the promise ends when this one is on the screen.
  // ahead: it is only put away on the phone, not shown.
  async function paint(layer, i, drawn, ahead) {
    const key = layer + i, mine = ahead ? 0 : turn[key] = (turn[key] || 0) + 1, { tw, svg } = source(layer, i);
    const name = `/town/${key}-${layer === 'g' ? `${baseMark}-${Math.round(k * 100)}` : mark(svg)}`;
    const put = (src, blob) => ahead ? (URL.revokeObjectURL(src), ready.add(key)) : new Promise(done => {
      const el = img[layer][i], old = el.dataset.u;
      if (mine !== turn[key]) { URL.revokeObjectURL(src); return done(); }
      const end = () => { if (old && old !== src) URL.revokeObjectURL(old); };
      el.onload = () => { end(); fails[key] = 0; reveal(i); done(); };
      el.onerror = () => { end(); lost(); done(); };
      el.dataset.u = src; el.src = src; if (blob) blobs[key] = blob;
    });
    const lost = () => { if (ahead) ready.add(key); else if ((fails[key] = (fails[key] || 0) + 1) <= 3) want[layer].add(i); else reveal(i, true); };
    if (soft && !softTried) { softTried = true; await sketch(); }
    const kept = await keep.get(name);
    if (kept) { drawn(); return put(URL.createObjectURL(kept), kept); }
    // painting takes a moment of the phone's time: not while the street is sliding
    while (sliding()) await new Promise(r => setTimeout(r, 90));
    if (!ahead && !near(i)) { want[layer].add(i); return drawn(); }
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })), pic = new Image();
    if (!await new Promise(ok => { pic.onload = () => ok(true); pic.onerror = () => ok(false); pic.src = url; })) { URL.revokeObjectURL(url); lost(); drawn(); return; }
    let blob = null;
    try {
      cv = cv || document.createElement('canvas');
      const w = Math.round(tw * k), h = Math.round(H * k);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const cx = cv.getContext('2d'); cx.clearRect(0, 0, w, h); cx.drawImage(pic, 0, 0, w, h);
      if (gone(cx)) { cv = null; URL.revokeObjectURL(url); lost(); drawn(); return; }   // never keep an empty tile
      // packing takes longer than drawing and is done beside it, so the next tile begins now
      const packed = new Promise(ok => cv.toBlob(ok, 'image/webp', layer === 'g' ? 0.86 : 0.9));
      drawn(); blob = await packed;
    } catch (e) { drawn(); }   // a browser that will not let the canvas be read: show the drawing itself
    if (!blob) return put(url, null);
    URL.revokeObjectURL(url); keep.put(name, blob);
    await put(URL.createObjectURL(blob), blob); if (!ahead) softTile(i);
  }
  function next() {
    let best = null, bd = Infinity;
    for (const layer of ['g', 'o']) for (const i of want[layer]) {
      if (!near(i)) continue;
      const d = Math.abs((i + 0.5) * tile - focus) + (layer === 'o' ? 1 : 0);
      if (d < bd) { bd = d; best = [layer, i]; }
    }
    return best;
  }
  // With nothing to do and the street at rest: the nearest tile beyond the edge that is not on the phone yet.
  function further() {
    if (!keep.ok || performance.now() - lookAt < 600 || document.hidden || document.body.dataset.flow) return null;
    let best = null, bd = 3;
    for (let i = 0; i < n; i++) for (const layer of ['g', 'o']) { const d = away(i); if (d >= 1 && d < bd && !ready.has(layer + i)) { bd = d; best = [layer, i]; } }
    return best;
  }
  let nap = 0;
  function pump() {
    if (busy || flying > 2 || !base) return;
    let job = next(), ahead = false;
    if (!job) { if (flying) return; job = further(); ahead = true; }
    if (!job) { clearTimeout(nap); if (keep.ok && performance.now() - lookAt < 600) nap = setTimeout(pump, 650); return; }
    busy = true; flying++; if (!ahead) want[job[0]].delete(job[1]);
    let begun = false;
    const go = () => { if (begun) return; begun = true; busy = false; setTimeout(pump, ahead ? 250 : 0); };   // what is not in sight leaves the phone a breath in between
    paint(job[0], job[1], go, ahead).catch(() => {}).then(() => {
      flying--; go();
      const key = job[0] + job[1];
      if (!ahead) for (let w = waiters.length - 1; w >= 0; w--) { waiters[w].tiles.delete(key); if (!waiters[w].tiles.size) { waiters[w].go(); waiters.splice(w, 1); } }
      if (!busy) setTimeout(pump, ahead ? 250 : 0);
    });
  }

  return {
    size(px) { px = Math.round(px * 100) / 100; if (px !== k) { k = px; all(want.g); all(want.o); ready.clear(); } },
    ground(svg) {
      if (svg === base) return;
      base = svg; baseMark = mark(svg, 7); ready.clear(); softTried = false;
      const d = (svg.match(/<defs[\s\S]*?<\/defs>/g) || []).join('');
      all(want.g); if (d !== defs) { defs = d; all(want.o); }
      pump();
    },
    objects(list) { objs = list.slice().sort((a, b) => a.y - b.y); all(want.o); ready.clear(); softTried = false; pump(); },
    set(list) { objs = list.slice().sort((a, b) => a.y - b.y); },   // new list, nothing repainted until touch()
    touch(x, r = 0) {
      const all = span(x, r), tiles = all.filter(near); all.forEach(i => { want.o.add(i); ready.delete('o' + i); });
      if (!tiles.length) return Promise.resolve();   // nobody sees it: it is painted when she comes by
      const p = new Promise(go => waiters.push({ tiles: new Set(tiles.map(i => 'o' + i)), go }));
      pump(); return p;
    },
    look(x, h = half) {
      const t = performance.now(); if (Math.abs(x - focus) > 0.5) { speed = Math.abs(x - focus) / Math.max(8, t - lookAt); lookAt = t; }
      focus = x; half = h; for (let i = 0; i < n; i++) if (away(i) > 2) letGo(i);
      pump();
    },
    async shot(x, y, w, h, px) {
      const list = objs.filter(o => o.x === undefined || (o.x + (o.r || 0) + PAD >= x && o.x - (o.r || 0) - PAD <= x + w));
      const url = URL.createObjectURL(new Blob([`<svg ${XMLNS} width="${Math.round(w * px)}" height="${Math.round(h * px)}" viewBox="${x} ${y} ${w} ${h}"><style>.moving{display:none}</style>${base}${list.map(o => o.svg).join('')}</svg>`], { type: 'image/svg+xml' })), pic = new Image();
      const ok = await new Promise(go => { pic.onload = () => go(true); pic.onerror = () => go(false); pic.src = url; });
      let out = null;
      if (ok) try { const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px); c.getContext('2d').drawImage(pic, 0, 0); out = c; } catch (e) { /* the town itself will do */ }
      URL.revokeObjectURL(url); return out;
    },
    check() {
      for (const layer of ['g', 'o']) img[layer].forEach((el, i) => { if (near(i) && !want[layer].has(i) && (!el.dataset.u || (el.complete && !el.naturalWidth))) { fails[layer + i] = 0; want[layer].add(i); } });
      if (base) pump();
    },
    // the phone took the small picture back (ui/wake.js)
    wake() { cv = null; if (base && soft && soft.width) sketch(); },
    done: () => !flying && !next(),
    tiles: n,
  };
}
