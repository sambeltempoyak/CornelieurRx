// Measures where a pair of glasses lies on her nose (docs/jewels.md) and prints the last list of its row in SEAT, src/ui/jewel-things.js.
//   node tools/jewels/seat.cjs http://localhost:8080/ FOLDER-URL D201,D202
// The first address serves this repository, the second her files: they are private.
const { chromium } = require('playwright');
(async () => {
  const [game, kit, ids] = process.argv.slice(2); if (!ids) { console.log('node tools/jewels/seat.cjs GAME-URL KIT-URL D201,…'); process.exit(2); }
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => console.log('error:', e.message)); await p.route(/^https:/, r => r.abort());
  await p.goto(game + 'tools/jewels/seat.html?kit=' + encodeURIComponent(kit)); await p.waitForFunction('window.ready', null, { timeout: 90000 }); for (const id of ids.split(',')) console.log(id, JSON.stringify(await p.evaluate(i => seat(i), id)).replace(/,/g, ', ')); await b.close();
})();
