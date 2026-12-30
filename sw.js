// The offline worker. THIS FILE IS MADE BY `npm run build` FROM tools/sw.src.js: change that one.
//
// The phone answers first. Every file of the game is kept on the phone under its own fingerprint, so
// the game opens at once, with or without a signal. When a newer version is on the site, the browser
// notices that this file has changed and fetches only the files whose fingerprint is new. The newer game
// then waits: it opens when the game is next started, or sooner, when the open game says that nothing is
// going on ('take over', src/ui/newer.js). It never changes a game under the player's hands by itself.
//
// What this worker may delete: its own two stores, and the stores of the worker before it (crx-v…).
// Never her private files (her-kit-…, core/kit.js), the painted town (crx-town) or anything else:
// a player's game is not in any of these, it is in the phone's storage and on the server.
const FILES = {
 "index.html": "b7786f9bcb",
 "dist/app-346B8EAA.css": "346b8eaabe",
 "dist/c/award-F7B5OODP.js": "6cd310ca39",
 "dist/c/chunk-2VMD3LQW.js": "5c7fe87421",
 "dist/c/chunk-3XU6QLIM.js": "9d899b56a4",
 "dist/c/chunk-AZN3FZTN.js": "1b9c500b33",
 "dist/c/chunk-DF734S27.js": "c08153faef",
 "dist/c/chunk-JQVBK3GC.js": "be38140320",
 "dist/c/chunk-LJBARVLB.js": "a0778bae71",
 "dist/c/chunk-OQOZYUAP.js": "3ec81595bd",
 "dist/c/chunk-PCO7YE4I.js": "bb5c036722",
 "dist/c/chunk-PQ422TMR.js": "2317731e9d",
 "dist/c/chunk-QHI7BBUD.js": "c89b523782",
 "dist/c/chunk-RDU4LBQA.js": "f4b6c6ee8b",
 "dist/c/chunk-RI6EPAFW.js": "49057fe6b5",
 "dist/c/chunk-T4BHQCGP.js": "dfe82c4a27",
 "dist/c/chunk-VX35NIWM.js": "1bd776dd8a",
 "dist/c/chunk-VYQVEXBS.js": "5dfcd384cf",
 "dist/c/chunk-WOT6VMZA.js": "ff9e0dca43",
 "dist/c/chunk-XFVR6R2E.js": "559d8f350f",
 "dist/c/chunk-Y4GR6UNN.js": "6165b4bf81",
 "dist/c/chunk-YWODCWOK.js": "de8cde7f71",
 "dist/c/chunk-ZRWMEJC2.js": "e12a3f0633",
 "dist/c/city-stories-H3B3P73T.js": "a84601c628",
 "dist/c/herb-art-OYDNA3T5.js": "1af83747fe",
 "dist/c/herb-notes-ZFAX4DV3.js": "de121122f1",
 "dist/c/herb-parts-6ULRGH2E.js": "6d165c0817",
 "dist/c/herb-photos-QSGSMQLI.js": "f755e17a3f",
 "dist/c/main-3NKD6RJW.js": "960f1ca608",
 "dist/c/medicine-stories-CPRXA2IA.js": "36a96afcc6",
 "dist/c/moves-compare-DE3XAKIM.js": "69643b9f25",
 "dist/c/ocha3d-DS42NYUY.js": "1e8d997c6b",
 "dist/c/plush-scene-VBK55BLA.js": "cb490286de",
 "dist/c/plush-toy-2IR3KN7B.js": "e656c72f4a",
 "dist/c/plushie-notes-BCWEBYYH.js": "b687e606e0",
 "dist/c/reading-5BTCTEUI.js": "5ee1b976da",
 "dist/c/tool-notes-BIJG4BUV.js": "1d816dea94",
 "dist/c/tool-things-E4T7F5XO.js": "5e331e7dfc",
 "manifest.webmanifest": "2f7db0f2a1",
 "assets/icon.svg": "6b97fd42a5",
 "assets/pill3-192.png": "23cbdd3e20",
 "assets/fonts/fraunces.woff2": "a13be4a478",
 "assets/fonts/inter.woff2": "b7d69bafd0",
 "assets/street.webp": "00b3217447",
 "assets/street-l.webp": "21f4dc50a3",
 "assets/street-r.webp": "4bec0bf559",
 "assets/room/dressing.webp": "76cd73cd73",
 "assets/games/pills.webp": "99c1e489c4",
 "assets/games/pills-ink.webp": "9d57197119",
 "assets/hall-night-1a0v0y9.webp": "e8d11a988c",
 "assets/walk/corgi.webp": "10c3833d0a",
 "assets/walk/spaniel.webp": "ba0b98a6ff",
 "assets/walk/cat.webp": "33e4012e06",
 "assets/walk/ginger.webp": "10ba4d68fd",
 "assets/walk/pigeon.webp": "274448ea5c",
 "assets/walk/husky.webp": "333a61e728",
 "assets/jog/books.webp": "8dd789cbbd",
 "assets/jog/bench.webp": "a7b8eeac32",
 "assets/jog/pub.webp": "ba9331bc61",
 "assets/jog/foxglove.webp": "8217bf4969",
 "assets/jog/planter.webp": "e81f23ad44",
 "assets/titles/B001.woff2": "aed943b98b",
 "assets/titles/B003.woff2": "194c674f5d",
 "assets/titles/B004.woff2": "d8a8677869",
 "assets/titles/B005.woff2": "1ca6e7b108",
 "assets/titles/C001.woff2": "bec449cba6",
 "assets/titles/C002.woff2": "7a11e5fdfe",
 "assets/titles/C003.woff2": "02cdf12e60",
 "assets/titles/C004.woff2": "32a8694a09",
 "assets/titles/C005.woff2": "e15013946b",
 "assets/titles/C006.woff2": "a7272e0cb6",
 "assets/titles/C007.woff2": "d069193cc5",
 "assets/titles/C008.woff2": "ce78d54544",
 "assets/titles/C009.woff2": "f7d0d19ef5",
 "assets/titles/C010.woff2": "362c9dbac3",
 "assets/titles/C011.woff2": "0e85ea6b17",
 "assets/titles/C012.woff2": "3a26c6a617",
 "assets/titles/C013.woff2": "5c5039e9e9",
 "assets/titles/C014.woff2": "4104cdb2d2",
 "assets/titles/C015.woff2": "e5b7b332b4",
 "assets/titles/C016.woff2": "e645176f80",
 "assets/titles/C017.woff2": "965a4d1858",
 "assets/titles/C018.woff2": "cce8070df8",
 "assets/titles/C019.woff2": "462918f7a2",
 "assets/titles/C020.woff2": "15143cbe20",
 "assets/titles/C021.woff2": "a69a47592d",
 "assets/titles/C022.woff2": "232ce56b74",
 "assets/titles/C023.woff2": "b70c47c194",
 "assets/titles/C024.woff2": "14bf3529a0",
 "assets/titles/C025.woff2": "dc0cdaaf2f",
 "assets/titles/C026.woff2": "6ec5360fbe",
 "assets/titles/C027.woff2": "949dcc66e8",
 "assets/titles/C028.woff2": "2a5a5f1544",
 "assets/titles/C029.woff2": "d568ff3b16",
 "assets/titles/C030.woff2": "dd6fa84732",
 "assets/titles/C031.woff2": "bdbc241fa3",
 "assets/titles/C032.woff2": "4597b2c979",
 "assets/titles/C033.woff2": "3bb495505a",
 "assets/titles/C034.woff2": "fb38fbfce3",
 "assets/titles/C035.woff2": "58c015b08a",
 "assets/titles/D101.woff2": "627f87e760",
 "assets/titles/D102.woff2": "1618a49b57",
 "assets/titles/D103.woff2": "d3f8e27cba",
 "assets/titles/D104.woff2": "78cfba4df0",
 "assets/titles/D201.woff2": "b8e955a965",
 "assets/titles/D202.woff2": "0b4f78b274",
 "assets/titles/D203.woff2": "9c12937fac",
 "assets/titles/D204.woff2": "406e94f627",
 "assets/titles/D301.woff2": "c132b97344",
 "assets/titles/D302.woff2": "f6593b3b4f",
 "assets/titles/D303.woff2": "e16694e5ec",
 "assets/titles/D304.woff2": "1dc20391b7",
 "assets/titles/D401.woff2": "b4da25d95e",
 "assets/titles/D402.woff2": "b9f31628e3",
 "assets/titles/D403.woff2": "78bf1da964",
 "assets/titles/D404.woff2": "6816930463",
 "assets/titles/D451.woff2": "b61b943fdc",
 "assets/titles/D452.woff2": "b0c5ac518b",
 "assets/titles/D453.woff2": "e04ee3e88d",
 "assets/titles/D454.woff2": "67fec44b25",
 "assets/titles/D455.woff2": "e5e081e57e",
 "assets/titles/barber.woff2": "005a271647",
 "assets/titles/bell.woff2": "46d017f992",
 "assets/titles/dorothy.woff2": "38bb6bbc7f",
 "assets/titles/hygieia.woff2": "3eccd5fe07",
 "assets/titles/mauveine.woff2": "474b3d0a54",
 "assets/titles/sapphire.woff2": "7470c3c13d"
};      // path -> fingerprint
const SHELL = 'crx-shell';      // the files above
const LATER = 'crx-later';      // music, soft toys and other files kept the first time they are used
const ROOT = new URL('./', self.location).pathname;
const keyOf = p => new URL(p + '?h=' + FILES[p], self.location).href;
const fresh = p => fetch(new URL(p, self.location), { cache: 'no-cache' });   // asks the site, past the browser's own ten-minute copy

self.addEventListener('install', e => {
  // All or nothing: a version with a file missing is never started.
  e.waitUntil(caches.open(SHELL).then(c => Promise.all(Object.keys(FILES).map(async p => {
    if (await c.match(keyOf(p))) return;
    const r = await fresh(p);
    if (!r.ok || r.status !== 200) throw new Error(p + ' ' + r.status);
    await c.put(keyOf(p), r);
  }))));
});

self.addEventListener('message', e => { if (e.data === 'take over') self.skipWaiting(); });

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('crx-v')) await caches.delete(k);
    const c = await caches.open(SHELL), mine = new Set(Object.keys(FILES).map(keyOf));
    for (const r of await c.keys()) if (!mine.has(r.url)) await c.delete(r);
    await self.clients.claim();   // the very first visit: offline play from now on, without a second opening
  })());
});

const kept = async p => (await (await caches.open(SHELL)).match(keyOf(p))) || fresh(p);
async function keptLater(req) {
  const c = await caches.open(LATER), hit = await c.match(req.url); if (hit && /\/assets\/shelf\//.test(req.url)) return hit;      // named by its own drawing: it never changes (tools/shelf/pictures.cjs)
  const net = fetch(req).then(r => { if (r.ok && r.status === 200) c.put(req.url, r.clone()); return r; });
  if (hit) { net.catch(() => {}); return hit; }
  return net;
}
// The server's address may change: the site is asked first, for a moment, and the phone's copy answers if it is slow or away.
async function siteFirst(req) {
  const c = await caches.open(LATER), ask = fetch(req, { cache: 'no-cache' }).then(r => { if (r.ok && r.status === 200) c.put(req.url, r.clone()); return r; });
  const hit = await c.match(req.url);
  if (!hit) return ask;
  ask.catch(() => {});
  return Promise.race([ask.catch(() => hit), new Promise(ok => setTimeout(() => ok(hit), 2500))]);
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const u = new URL(req.url); if (u.origin !== self.location.origin || !u.pathname.startsWith(ROOT)) return;
  const p = u.pathname.slice(ROOT.length) || 'index.html';
  if (p in FILES) e.respondWith(kept(p));
  else if (p === 'config.json') e.respondWith(siteFirst(req));
  else if (/^(assets|data)\//.test(p)) e.respondWith(keptLater(req));
  // anything else (the owner's page, this file): the browser asks the site as it always would
});
