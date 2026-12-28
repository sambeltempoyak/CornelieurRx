// node tools/tools/pictures.cjs [address of the served repo] [mortar,balance: only these]: files the pictures of the tools (needs playwright).
// LOOK=/tmp/x.png takes only a picture of the page, and files nothing.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const at = process.argv[2] || 'http://localhost:8080', only = process.argv[3], root = path.join(__dirname, '../..'), look = process.env.LOOK;
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +(process.env.W || 1440), height: 900 } });
  p.on('pageerror', e => console.log(e.stack)); p.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 300)));
  await p.goto(at + '/tools/tools/pictures.html?' + (only ? 'only=' + only : '') + (process.env.Q || '')); await p.waitForFunction('window.pictures', null, { timeout: 100000 });
  if (look) { await p.screenshot({ path: look, fullPage: true }); console.log(JSON.stringify(await p.evaluate('window.sizes'))); }
  else { const s = await p.evaluate('window.pictures'); fs.mkdirSync(`${root}/assets/tools`, { recursive: true }); for (const k in s) { const f = Buffer.from(s[k].split(',')[1], 'base64'); fs.writeFileSync(`${root}/assets/tools/${k}.webp`, f); console.log(k, (f.length / 1024).toFixed(0), 'KB'); } }
  await b.close();
})();
