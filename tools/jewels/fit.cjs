// Fits her jewellery to every outfit (docs/jewels.md) and writes jewels.json beside her other files.
//   node tools/jewels/fit.cjs http://localhost:8080/game/ FOLDER-URL OUT.json [C001,C002]
// The first address serves this repository, the second her files (kit.json, the outfits): they are private, and so is what comes out. With a list, only those are done again.
const fs = require('fs'), { chromium } = require('playwright');
(async () => {
  const [game, kit, out, only] = process.argv.slice(2); if (!out) { console.log('node tools/jewels/fit.cjs GAME-URL KIT-URL OUT.json [C001,…]'); process.exit(2); }
  const old = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out)) : null, b = await chromium.launch(), open = async () => { const p = await b.newPage(); p.on('pageerror', e => console.log('error:', e.message)); await p.goto(game + 'tools/jewels/fit.html?kit=' + encodeURIComponent(kit)); await p.waitForFunction('window.ready'); return p; };
  const first = await open(), ids = only ? only.split(',') : await first.evaluate(() => sheet.outfits.map(o => o.id)), table = { schema: 1, off: await first.evaluate(() => OFF), bones: old ? old.bones : [], outfits: old ? old.outfits : {} }, todo = [...ids];
  // four at a time; each names bones by its own list, brought into one here
  await Promise.all([first, ...(await Promise.all([1, 2, 3].map(open)))].map(async p => { for (let id; (id = todo.shift());) {
    const [f, names] = await p.evaluate(async i => { window.names = []; return [await fit(i), window.names]; }, id);
    for (const c of (f.neck.chains || [])) { const d = Buffer.from(c.pts, 'base64'); for (let i = 0; i < c.n; i++) for (let k = 0; k < 4; k++) { const at = i * 20 + 12 + k; if (!d[at + 4]) continue; const n = names[d[at]]; let j = table.bones.indexOf(n); if (j < 0) j = table.bones.push(n) - 1; d[at] = j; } c.pts = d.toString('base64'); }
    table.outfits[id] = f; console.log(id, f.neck.under || f.neck.chains.map(c => `drop ${c.drop} of ${c.long}`).join(', '), '| wrist', f.wrist.under || (f.wrist.r.reduce((a, x) => a + x) / f.wrist.r.length * 1000).toFixed(1) + ' mm', '| finger', (f.finger.R * 1000).toFixed(2), `(${(f.finger.min * 1000).toFixed(1)} to ${(f.finger.max * 1000).toFixed(1)}) mm`); } }));
  table.outfits = Object.fromEntries(Object.entries(table.outfits).sort()); fs.writeFileSync(out, JSON.stringify(table)); console.log(out, fs.statSync(out).size, 'bytes'); await b.close();
})();
