// Writes assets/games/pills.webp and pills-ink.webp from tools/games/pills.html. Needs Playwright (any Chromium with WebGL2):
//   node tools/games/pills.cjs
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../..'), TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', woff2: 'font/woff2' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root)) { r.writeHead(403); return r.end(); } fs.readFile(f, (e, b) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[f.split('.').pop()] || 'application/octet-stream' }); r.end(b); }); });
  await new Promise(ok => srv.listen(0, ok));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
  p.on('pageerror', e => { console.error(String(e)); process.exitCode = 1; }); p.on('console', m => { if (m.type() !== 'log') console.error(m.type(), m.text().slice(0, 600)); });
  await p.goto(`http://localhost:${srv.address().port}/tools/games/pills.html`);
  const sheets = await p.waitForFunction(() => window.sheetReady, null, { timeout: 90000 }).then(h => h.jsonValue());
  for (const [name, url] of Object.entries(sheets)) { const out = path.join(root, 'assets/games', name); fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); console.log(out, fs.statSync(out).size, 'bytes'); }
  await b.close(); srv.close();
})();
