// Offline shell. Bump CACHE whenever a file in SHELL changes.
// Only caches named crx-v* are the shell's: her private files have their own (core/kit.js) and outlive an update.
const CACHE = 'crx-v0.22.1';
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'styles/app.css', 'styles/counter.css', 'styles/home.css', 'styles/wardrobe.css', 'styles/polish.css', 'styles/flow.css', 'styles/shops.css', 'styles/titles.css', 'styles/door.css',
  'assets/icon.svg', 'assets/icon-192.png', 'assets/icon-512.png',
  'assets/titles/B001.woff2', 'assets/titles/B003.woff2', 'assets/titles/B004.woff2', 'assets/titles/B005.woff2', 'assets/titles/C001.woff2', 'assets/titles/C002.woff2', 'assets/titles/C003.woff2', 'assets/titles/C004.woff2', 'assets/titles/C005.woff2', 'assets/titles/C006.woff2', 'assets/titles/C007.woff2', 'assets/titles/C008.woff2', 'assets/titles/C009.woff2', 'assets/titles/C010.woff2', 'assets/titles/C011.woff2', 'assets/titles/C013.woff2', 'assets/titles/C014.woff2', 'assets/titles/C015.woff2', 'assets/titles/C019.woff2', 'assets/titles/C020.woff2', 'assets/titles/C025.woff2', 'assets/titles/C027.woff2', 'assets/titles/barber.woff2', 'assets/titles/bell.woff2', 'assets/titles/dorothy.woff2', 'assets/titles/mauveine.woff2',
  'src/content/cases-more.js',
  'src/content/cases.js',
  'src/content/events.js',
  'src/content/formulary.js',
  'src/content/cases-sixty.js',
  'src/content/honours.js',
  'src/content/statues.js',
  'src/content/paper-links.js',
  'src/content/story-facts.js',
  'src/content/lines.js',
  'src/content/outfits.js',
  'src/content/pillars.js',
  'src/content/earns.js',
  'src/content/sheet-data.js',
  'src/content/sources.js',
  'src/content/text.js',
  'src/content/thames.js',
  'src/content/titles.js',
  'src/core/account.js',
  'src/core/autosave.js',
  'src/core/config.js',
  'src/core/google.js',
  'src/core/kit.js',
  'src/core/ledger.js',
  'src/core/remote.js',
  'src/core/store.js',
  'src/main.js',
  'src/screens/account.js',
  'src/screens/door.js',
  'src/screens/committee.js',
  'src/screens/counter.js',
  'src/screens/home.js',
  'src/screens/jog.js',
  'src/screens/mansion.js',
  'src/screens/server.js',
  'src/screens/wardrobe.js',
  'src/sim/balance.js',
  'src/sim/campus.js',
  'src/sim/economy.js',
  'src/sim/focus.js',
  'src/sim/match3.js',
  'src/ui/buildings/art.js',
  'src/ui/buildings/city.js',
  'src/ui/buildings/index.js',
  'src/ui/buildings/kit.js',
  'src/ui/buildings/london.js',
  'src/ui/buildings/pillars-a.js',
  'src/ui/buildings/pillars-b.js',
  'src/ui/buildings/placeholder.js',
  'src/ui/buildings/town.js',
  'src/ui/dom.js',
  'src/ui/garment.js',
  'src/ui/hall-art.js',
  'src/ui/icons.js',
  'src/ui/ocha.js',
  'src/ui/ocha3d.js',
  'src/ui/ocha-hair.js',
  'src/ui/ocha-knee.js',
  'src/ui/ocha-legs.js',
  'src/ui/moves-pack.js',
  'src/ui/turntable.js',
  'src/ui/hues.js',
  'src/ui/ocha-light.js',
  'src/ui/spot.js',
  'src/ui/building-words.js',
  'src/ui/ledger-art.js',
  'src/screens/ledger-book.js', 'src/ui/books.js', 'styles/spot.css', 'styles/ledger.css', 'src/screens/study.js', 'styles/rooms.css',
  'src/ui/papers.js',
  'src/ui/pill-bake.js', 'src/ui/tray.js', 'src/ui/jar.js', 'src/ui/fx.js', 'src/sim/loop.js', 'src/screens/keepsakes.js', 'src/content/thanks.js',
  'src/ui/ocha-dye.js',
  'src/ui/tailor.js',
  'src/ui/street3d.js',
  'src/ui/promenade.js', 'src/ui/critters.js', 'src/ui/critter-sheets.js',
  'src/content/plushies.js', 'src/screens/plushies.js', 'src/screens/rooms.js', 'src/ui/moves-compare.js', 'assets/room/dressing.webp', 'src/ui/plush-files.js', 'src/ui/plush-toy.js', 'src/ui/plush-scene.js', 'src/ui/plush-bodies.js', 'src/ui/plush-soft.js', 'styles/plush.css',
  'assets/street.webp',
  'assets/walk/corgi.webp', 'assets/walk/spaniel.webp', 'assets/walk/cat.webp', 'assets/walk/ginger.webp', 'assets/walk/pigeon.webp', 'assets/walk/husky.webp',
  'assets/jog/books.webp', 'assets/jog/bench.webp', 'assets/jog/pub.webp', 'assets/jog/foxglove.webp',
  'src/ui/street-letters.js',
  'src/ui/street-life.js', 'src/ui/town-bake.js', 'src/ui/back.js', 'src/ui/flow.js', 'src/ui/fullscreen.js', 'src/ui/install.js', 'src/ui/shop-art.js', 'src/screens/shops.js',
  'src/ui/light-switch.js',
  'src/ui/shelf-art.js', 'src/ui/shelf-things.js',
  'src/ui/statue-art.js',
  'src/ui/room-art.js',
  'src/ui/sound-wire.js',
  'src/ui/sound.js',
  'src/ui/sugar.js',
  'src/ui/thames-art.js',
  'vendor/three/three.module.min.js',
  'vendor/three/GLTFLoader.js',
  'vendor/three/BufferGeometryUtils.js',
  'vendor/three/meshopt_decoder.module.js',
];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('crx-v') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Network first, so a new version shows at once; the cache answers when offline.
// Our own files are asked for with no-cache: the browser checks with the
// server every time (a quick "not modified" when nothing changed) instead of
// using its own copy, which GitHub Pages lets it keep for ten minutes.
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const own = new URL(e.request.url).origin === location.origin;
  e.respondWith(
    fetch(own ? new Request(e.request, { cache: 'no-cache' }) : e.request).then(res => {
      if (res.ok && new URL(e.request.url).origin === location.origin) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request).then(hit => hit || caches.match('index.html')))
  );
});
