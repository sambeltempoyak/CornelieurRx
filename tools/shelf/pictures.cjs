// node tools/shelf/pictures.cjs : files a small finished picture of every statue and every healing plant for her shelf (and of each plant
// without its pot, for the planter boxes of the jog), and one of the hall
// behind the pharmacy's counter (needs playwright).
// The drawings themselves are in src/ui/statue-art.js and src/ui/herb-art.js. Drawing seventy of them while the shelf slides made a phone
// stand still for half a second (docs/speed.md), so the shelf shows pictures. Each is named by its own drawing: a drawing that
// changes gets a new name, and no phone goes on showing the old one. src/content/shelf-pics.js knows the names; tests/shelf.test.mjs
// fails when a drawing was changed and this was not run. The hall (src/ui/hall-art.js) is two thousand shapes, painted anew at every way in.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const root = path.join(__dirname, '../..'), at = f => import('file://' + path.join(root, f)), W = 228, H = 285;      // a place on the shelf is at most 76 wide, on a screen of three to one
  const { statueSvg, STATUE_IDS } = await at('src/ui/statue-art.js'), { herbSvg } = await at('src/ui/herb-art.js'), { HERBS } = await at('src/content/herbs.js'), { hallSvg } = await at('src/ui/hall-art.js'), { mark } = await at('src/content/shelf-pics.js');
  const all = [...STATUE_IDS.map(id => ['statue', id, statueSvg(id)]), ...HERBS.map(h => ['herb', h.id, herbSvg(h.id)]), ...HERBS.map(h => ['bed', h.id, herbSvg(h.id, true)])], dir = path.join(root, 'assets/shelf'), names = { statue: {}, herb: {}, bed: {} }, called = (kind, id) => `${kind === 'bed' ? 'bed-' : ''}${id}-${names[kind][id]}`;
  fs.mkdirSync(dir, { recursive: true }); const b = await chromium.launch(), p = await b.newPage(); let size = 0, made = 0;
  for (const [kind, id, svg] of all) {
    names[kind][id] = mark(svg); const name = called(kind, id), w = kind === 'bed' ? 272 : W, h = kind === 'bed' ? 340 : H, file = path.join(dir, name + '.webp');
    if (!fs.existsSync(file)) {
      const url = await p.evaluate(async ([svg, W, H]) => {
        const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace(/^<svg [^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 150" width="${W}" height="${H}">`)); await im.decode();
        const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(im, 0, 0, W, H); return c.toDataURL('image/webp', 0.82);
      }, [svg, w, h]);
      fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); made++;
    }
    size += fs.statSync(file).size;
  }
  const keep = new Set(all.map(([kind, id]) => called(kind, id) + '.webp')); for (const f of fs.readdirSync(dir)) if (!keep.has(f)) fs.unlinkSync(path.join(dir, f));
  const hall = hallSvg('night'), hallAt = `hall-night-${mark(hall)}.webp`; names.hall = { night: mark(hall) };
  if (!fs.existsSync(path.join(root, 'assets', hallAt))) {
    const url = await p.evaluate(async svg => { const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(svg.replace('<svg ', '<svg width="1240" height="2684" ')); await im.decode(); const c = document.createElement('canvas'); c.width = 1240; c.height = 2684; c.getContext('2d').drawImage(im, 0, 0); return c.toDataURL('image/webp', 0.88); }, hall);      // as wide as a page gets, on a screen of three to one
    for (const f of fs.readdirSync(path.join(root, 'assets'))) if (/^hall-night-/.test(f)) fs.unlinkSync(path.join(root, 'assets', f)); fs.writeFileSync(path.join(root, 'assets', hallAt), Buffer.from(url.split(',')[1], 'base64')); console.log('the hall,', Math.round(url.length * .75 / 1024), 'KB');
  }
  await b.close();
  const src = path.join(root, 'src/content/shelf-pics.js'), list = o => '{ ' + Object.entries(o).map(([k, v]) => `${k}: '${v}'`).join(', ') + ' }';
  fs.writeFileSync(src, fs.readFileSync(src, 'utf8').replace(/const NAMES = [\s\S]*?\n};\n/, `const NAMES = {\n  statue: ${list(names.statue)},\n  herb: ${list(names.herb)},\n  bed: ${list(names.bed)},\n  hall: ${list(names.hall)},\n};\n`));
  console.log(all.length, 'pictures,', made, 'new,', Math.round(size / 1024), 'KB');
})();
