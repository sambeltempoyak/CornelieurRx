// node tools/room/room.cjs [address of the served repo]: photographs her dressing room (dressingRoom() in src/ui/room-art.js, without the
// clothes) into assets/room/dressing.webp. Needs playwright.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const at = process.argv[2] || 'http://localhost:8080', to = path.join(__dirname, '../../assets/room/dressing.webp');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); await p.goto(at + '/tests/none.html').catch(() => {});
  const url = await p.evaluate(async () => {
    const { dressingRoom } = await import('/src/ui/room-art.js'), W = 1560, H = 1352, i = new Image();
    i.src = URL.createObjectURL(new Blob([dressingRoom().replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" `)], { type: 'image/svg+xml' })); await i.decode();
    const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(i, 0, 0, W, H); return c.toDataURL('image/webp', .84);
  });
  fs.writeFileSync(to, Buffer.from(url.split(',')[1], 'base64')); console.log(Math.round(fs.statSync(to).size / 1024) + ' KB'); await b.close();
})();
