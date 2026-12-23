// node tools/jog/walk.cjs [address of the served repo]: opens tools/jog/walk.html and tools/plush/pictures.html in a browser and files what they make (needs playwright)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const at = process.argv[2] || 'http://localhost:8080', root = path.join(__dirname, '../..');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  p.on('pageerror', e => console.log(e.stack)); p.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 300)));
  await p.goto(at + '/tools/jog/walk.html'); await p.waitForFunction('window.done', null, { timeout: 100000 }); const s = await p.evaluate('window.sheets'), out = {};
  for (const k in s) { const f = Buffer.from(s[k].url.split(',')[1], 'base64'); fs.writeFileSync(`${root}/assets/walk/${k}.webp`, f); out[k] = s[k].meta; console.log(k, (f.length / 1024).toFixed(0) + ' KB', s[k].size.join('x'), (s[k].size[0] * s[k].size[1] * 4 / 1e6).toFixed(2) + ' MB open'); }
  fs.writeFileSync(`${root}/src/ui/critter-sheets.js`, '// Made by tools/jog/walk.cjs. For each view and move: [left, top, width, height, frames, middle x, feet y, pixels a metre, seconds a round]\nexport const SHEETS = {\n' + Object.entries(out).map(([k, v]) => `  ${k}: ${JSON.stringify(v).replace(/"/g, '')},`).join('\n') + '\n};\n');
  await p.setViewportSize({ width: 2300, height: 1000 }); await p.screenshot({ path: '/tmp/walk.png', fullPage: true }); await b.close();
})();
