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
const FILES = /*FILES*/{};      // path -> fingerprint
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
