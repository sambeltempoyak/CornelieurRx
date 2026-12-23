// node tools/plush/room.cjs [address of the served repo]: photographs the window drawn in room.js for the game: assets/plush/room.webp (the middle, for a phone), room-wide.webp,
// and both again with the string of lights, -lit;
// and the empty seat as a phone and as a wide screen see it, seat-tall.webp and seat-wide.webp (needs playwright)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const { plushRoom } = await import(path.join(__dirname, 'room.js')), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  for (const lit of [false, true]) for (const [name, w, k] of [['room', 640, 1.8], ['room-wide', 1200, 1.5]]) {
    const svg = plushRoom(lit).replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${1200 * k}" height="${900 * k}" `);
    const url = await p.evaluate(async ([svg, w, h, off]) => { const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await im.decode(); const c = Object.assign(document.createElement('canvas'), { width: w, height: h }); c.getContext('2d').drawImage(im, -off, 0); return c.toDataURL('image/webp', .86); }, [svg, Math.round(w * k), Math.round(900 * k), Math.round((1200 - w) / 2 * k)]);
    const f = Buffer.from(url.split(',')[1], 'base64'), file = `${name}${lit ? '-lit' : ''}.webp`; fs.writeFileSync(path.join(__dirname, '../../assets/plush', file), f); console.log(file, (f.length / 1024).toFixed(0), 'KB');
  }
  await p.goto((process.argv[2] || 'http://localhost:8080') + '/tools/plush/compare.html');
  for (const [name, W, H] of [['seat-tall', 915, 1950], ['seat-wide', 2400, 1500]]) { const s = await p.evaluate(async ([W, H]) => {
    const cv = document.createElement('canvas'); Object.assign(cv.style, { position: 'fixed', left: 0, top: 0, width: `${W}px`, height: `${H}px` }); document.body.append(cv);
    const { openSeat } = await import('../../src/ui/plush-scene.js'), s = await openSeat(cv, { steady: true }); const u = Math.min(W / 3.05, H / 4.9); s.room(12); s.pile.wait = true; s.paint(); const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); c.width = cv.width; c.height = cv.height; g.drawImage(cv, 0, 0);
    const d = g.getImageData(c.width >> 1, 0, 1, c.height).data; let top = 0; while (d[top * 4 + 3] < 20) top++; const o = document.createElement('canvas'); o.width = c.width; o.height = c.height - top; o.getContext('2d').drawImage(c, 0, -top); return [o.toDataURL('image/webp', .86), o.width / u, o.height / u];
  }, [W, H]);
  const f = Buffer.from(s[0].split(',')[1], 'base64'); fs.writeFileSync(path.join(__dirname, '../../assets/plush', `${name}.webp`), f); console.log(name, (f.length / 1024).toFixed(0), 'KB, size in units', s[1], s[2]); }
  await b.close();
})();
