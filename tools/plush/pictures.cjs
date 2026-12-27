// node tools/plush/pictures.cjs [address of the served repo] [viola,togo: only these]: files what tools/plush/pictures.html makes (needs playwright)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const at = process.argv[2] || 'http://localhost:8080', only = process.argv[3], root = path.join(__dirname, '../..');
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1360, height: 900 } });
  p.on('pageerror', e => console.log(e.stack)); p.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 300)));
  await p.goto(at + '/tools/plush/pictures.html' + (only ? '?only=' + only : '')); await p.waitForFunction('window.bodies', null, { timeout: 100000 }); const [s, bodies] = await p.evaluate('[window.pictures, window.bodies]');
  for (const k in s) { const f = Buffer.from(s[k].split(',')[1], 'base64'); fs.writeFileSync(`${root}/assets/plush/${k}.webp`, f); console.log(k, (f.length / 1024).toFixed(0), 'KB', bodies[k].size.map(v => Math.round(v * 300)).join('x')); }
  const [skins, meshes] = await p.evaluate('[window.skins, window.meshes]'); for (const k in skins) { const f = Buffer.from(skins[k].split(',')[1], 'base64'), m = Buffer.from(meshes[k].data); fs.writeFileSync(`${root}/assets/plush/body/${k}.webp`, f); fs.writeFileSync(`${root}/assets/plush/body/${k}.bin`, m); console.log(k, 'body', (f.length / 1024).toFixed(0), '+', (m.length / 1024).toFixed(0), 'KB', meshes[k].corners, 'corners', meshes[k].triangles, 'triangles'); }
  // the pictures go by the toy's name (art), the weights by its id, as a save holds it; with `only`, the others stay as they were
  const was = only ? (await import(`${root}/src/ui/plush-bodies.js`)).BODIES : {}, { PLUSHIES } = await import(`${root}/src/content/plushies.js`), all = Object.fromEntries([...PLUSHIES, { id: 'seat', art: 'seat' }].map(p => [p.id, bodies[p.art] || was[p.id]]));
  fs.writeFileSync(`${root}/src/ui/plush-bodies.js`, '// Made by tools/plush/pictures.cjs. at: the toy\'s own middle in its picture, size: the whole picture, both in units (a toy is about 1.3 tall);\n// balls: [x, y, radius, firmness], what it feels like to the others (ui/plush-soft.js)\nexport const BODIES = {\n' + Object.entries(all).map(([k, v]) => `  ${k}: ${JSON.stringify(v).replace(/"/g, '')},`).join('\n') + '\n};\n');
  await p.screenshot({ path: '/tmp/plush.png', fullPage: true }); await b.close();
})();
