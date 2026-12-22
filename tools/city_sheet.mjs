// Writes the whole Quarter with buildings on its plots, to judge it by eye:
//   node tools/city_sheet.mjs out.html [levels unlocked 0..120, default all]
import { writeFileSync } from 'node:fs';
import { building, mansion, lot, CITY, cityBase, cityItems, PILLAR_ART } from '../src/ui/buildings/art.js';
const [out = 'city.html', built = '120'] = process.argv.slice(2), stage = Math.floor(+built / 10);
const ids = Object.keys(PILLAR_ART), all = [];
for (let lv = 1; lv <= 15; lv++) for (const id of ids) all.push([id, lv]);
let a = 12345; const rnd = () => (a = (a * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const mixed = all.slice(0, +built).sort(() => rnd() - 0.5);
const k = CITY.tile / 200, items = cityItems(stage, +built, { ship: +built > 0 });
CITY.plots.forEach((p, i) => { const b = mixed[i]; items.push({ y: p.y, svg: `<g transform="translate(${p.x - 100 * k} ${p.y - 170 * k}) scale(${k})">${b ? building(b[0], b[1]) : lot(i)}</g>` }); });
const m = CITY.mansion, mk = k * m.scale;
items.push({ y: m.y, svg: `<g transform="translate(${m.x - 100 * mk} ${m.y - 170 * mk}) scale(${mk})">${mansion(Math.min(4, Math.floor(stage / 2.5)))}</g>` });
items.sort((x, y) => x.y - y.y);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CITY.w} ${CITY.h}" width="${CITY.w}" height="${CITY.h}">${cityBase(stage, { built: +built })}${items.map(i => i.svg).join('')}</svg>`;
writeFileSync(out, `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#F8F4F1">${svg}`);
console.log(CITY.w, 'x', CITY.h, CITY.plots.length, 'plots', (svg.length / 1024).toFixed(0), 'KB');
