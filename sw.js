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
 "index.html": "6ca8d90993",
 "dist/app-F03D0BF9.css": "f03d0bf9b9",
 "dist/c/award-EJPF4A67.js": "adc88633f7",
 "dist/c/chunk-2VMD3LQW.js": "5c7fe87421",
 "dist/c/chunk-3XU6QLIM.js": "9d899b56a4",
 "dist/c/chunk-6GWRJEWB.js": "1b07373076",
 "dist/c/chunk-A3F7DB54.js": "ed9439275a",
 "dist/c/chunk-AQSA55KP.js": "50fb4fcee1",
 "dist/c/chunk-AZN3FZTN.js": "1b9c500b33",
 "dist/c/chunk-I7PJDRQ2.js": "63c256d162",
 "dist/c/chunk-IIB45VFK.js": "d39da0ee85",
 "dist/c/chunk-L4CCL6PG.js": "d0a9e3e558",
 "dist/c/chunk-OAA2X2UU.js": "a6ef3b8a6a",
 "dist/c/chunk-OQOZYUAP.js": "3ec81595bd",
 "dist/c/chunk-PQ422TMR.js": "2317731e9d",
 "dist/c/chunk-Q4MYWRLX.js": "0629781381",
 "dist/c/chunk-QHI7BBUD.js": "c89b523782",
 "dist/c/chunk-UPZXHGMH.js": "3d5bcf9501",
 "dist/c/chunk-V2FKDJ4Z.js": "df6d27004a",
 "dist/c/chunk-VCLQ4GZD.js": "877a3258da",
 "dist/c/chunk-VYQVEXBS.js": "5dfcd384cf",
 "dist/c/chunk-WOT6VMZA.js": "ff9e0dca43",
 "dist/c/chunk-XFVR6R2E.js": "559d8f350f",
 "dist/c/chunk-XJ2JEMDG.js": "948e90ef39",
 "dist/c/chunk-XOILP7CJ.js": "a36a25dd76",
 "dist/c/chunk-YWODCWOK.js": "de8cde7f71",
 "dist/c/city-stories-H3B3P73T.js": "a84601c628",
 "dist/c/dense-QEKIAII5.js": "9c1dbccc63",
 "dist/c/herb-art-OYDNA3T5.js": "1af83747fe",
 "dist/c/herb-notes-ZFAX4DV3.js": "de121122f1",
 "dist/c/herb-parts-6ULRGH2E.js": "6d165c0817",
 "dist/c/herb-photos-QSGSMQLI.js": "f755e17a3f",
 "dist/c/investment-cards-OZ6I4J6B.js": "ce44f24ba0",
 "dist/c/main-LZU32TCT.js": "f85d8586b6",
 "dist/c/medicine-stories-NYHBDZ63.js": "c9c8ad9ece",
 "dist/c/moves-compare-CZY3RMVC.js": "84302465db",
 "dist/c/ocha-rays-OTSGKNP4.js": "87c827f310",
 "dist/c/ocha3d-AMQQ2VZP.js": "7f96173003",
 "dist/c/plush-scene-CNCZBJ6A.js": "1c2d1f5b93",
 "dist/c/plush-toy-2KDQDA2W.js": "5f7af6bd37",
 "dist/c/plushie-notes-Q2OJSCZF.js": "de4fa35063",
 "dist/c/reading-R3MDWVKY.js": "00178ea897",
 "dist/c/tool-notes-BIJG4BUV.js": "1d816dea94",
 "dist/c/tool-things-OKQSSUBX.js": "fed3281f6e",
 "manifest.webmanifest": "2f7db0f2a1",
 "assets/icon.svg": "6b97fd42a5",
 "assets/pill3-192.png": "23cbdd3e20",
 "assets/fonts/fraunces.woff2": "a13be4a478",
 "assets/fonts/inter.woff2": "b7d69bafd0",
 "assets/street.webp": "f7933d30a5",
 "assets/street-l.webp": "d17b3a86dd",
 "assets/street-r.webp": "8f6c952d9e",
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
 "assets/titles/C001.woff2": "822e3b2b1e",
 "assets/titles/C002.woff2": "50794ac02d",
 "assets/titles/C003.woff2": "398702b105",
 "assets/titles/C004.woff2": "b925038192",
 "assets/titles/C005.woff2": "29e17826af",
 "assets/titles/C006.woff2": "b14a547457",
 "assets/titles/C007.woff2": "1699acf1e2",
 "assets/titles/C008.woff2": "e168d12dcf",
 "assets/titles/C009.woff2": "688e17c4b4",
 "assets/titles/C010.woff2": "918e9b3f3c",
 "assets/titles/C011.woff2": "6223c11909",
 "assets/titles/C012.woff2": "61da28ed1c",
 "assets/titles/C013.woff2": "96c5ecbf3a",
 "assets/titles/C014.woff2": "8f1e22c396",
 "assets/titles/C015.woff2": "793cb7ec24",
 "assets/titles/C016.woff2": "95005da86e",
 "assets/titles/C017.woff2": "23e8b2d689",
 "assets/titles/C018.woff2": "b9164ec958",
 "assets/titles/C019.woff2": "2d051fc860",
 "assets/titles/C020.woff2": "3dfc707c25",
 "assets/titles/C021.woff2": "a3c26af6ad",
 "assets/titles/C022.woff2": "ae9958becb",
 "assets/titles/C023.woff2": "a8de439814",
 "assets/titles/C024.woff2": "99aa5f5e24",
 "assets/titles/C025.woff2": "40df52e144",
 "assets/titles/C026.woff2": "f06a3301ce",
 "assets/titles/C027.woff2": "2a1fad67c5",
 "assets/titles/C028.woff2": "b366791b4c",
 "assets/titles/C029.woff2": "10e70dc7d7",
 "assets/titles/C030.woff2": "e2c627a9e3",
 "assets/titles/C031.woff2": "35f098ab8e",
 "assets/titles/C032.woff2": "d663ba808f",
 "assets/titles/C033.woff2": "58fdfeb53d",
 "assets/titles/C034.woff2": "869aebbc49",
 "assets/titles/C035.woff2": "f2ecc3e893",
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
 "assets/titles/dorothy.woff2": "3f58fa5e70",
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
