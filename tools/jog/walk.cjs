// node tools/jog/walk.cjs [address of the served repo] [husky,owl: only these]: opens tools/jog/walk.html and tools/plush/pictures.html in a browser and files what they make (needs playwright)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const at = process.argv[2] || 'http://localhost:8080', only = process.argv[3], root = path.join(__dirname, '../..');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  p.on('pageerror', e => console.log(e.stack)); p.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 300)));
  await p.goto(at + '/tools/jog/walk.html' + (only ? '?only=' + only : '')); await p.waitForFunction('window.done', null, { timeout: 100000 }); const s = await p.evaluate('window.sheets'), out = {}, was = only ? (await import(`${root}/src/ui/critter-sheets.js`)).SHEETS : {};
  for (const k in s) { const f = Buffer.from(s[k].url.split(',')[1], 'base64'); fs.writeFileSync(`${root}/assets/walk/${k}.webp`, f); out[k] = s[k].meta; console.log(k, (f.length / 1024).toFixed(0) + ' KB', s[k].size.join('x'), (s[k].size[0] * s[k].size[1] * 4 / 1e6).toFixed(2) + ' MB open'); }
  for (const k of await p.evaluate('window.kinds')) { const v = out[k] || was[k]; delete out[k]; out[k] = v; }   // in the page's order, and without those that have gone
  fs.writeFileSync(`${root}/src/ui/critter-sheets.js`, '// Made by tools/jog/walk.cjs. For each view and move: [left, top, width, height, frames, middle x, feet y, pixels a metre, seconds a round]\nexport const SHEETS = {\n' + Object.entries(out).map(([k, v]) => `  ${k}: ${JSON.stringify(v).replace(/"/g, '')},`).join('\n') + '\n};\n');
  await p.setViewportSize({ width: 2300, height: 1000 }); await p.screenshot({ path: '/tmp/walk.png', fullPage: true }); await b.close();
})();
