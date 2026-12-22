// Writes a contact sheet of every building to check the drawings by eye:
//   node tools/buildings_sheet.mjs out.html [pillar]
import { writeFileSync } from 'node:fs';
import { building, mansion, backdrop, river, PILLAR_ART } from '../src/ui/buildings/art.js';
const [out = 'buildings.html', only] = process.argv.slice(2);
const tile = '<polygon points="0,170 100,120 200,170 100,220" fill="#DCE8D2"/><polygon points="0,170 100,220 200,170 200,176 100,226 0,176" fill="#C3D3B8"/>';
const cell = (g, label) => `<figure><svg viewBox="0 -4 200 232">${tile}${g}</svg><figcaption>${label}</figcaption></figure>`;
let h = '<!doctype html><meta charset="utf-8"><style>body{margin:12px;background:#F8F4F1;font:11px Inter,system-ui,sans-serif;color:#34474A}section{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-bottom:18px}figure{margin:0;background:#EAF4F1;border-radius:10px;padding:4px}svg{display:block;width:100%}figcaption{text-align:center}h2{font-size:15px;margin:6px 0}.wide{grid-template-columns:repeat(4,1fr)}</style>';
let bytes = 0, n = 0;
for (const id of Object.keys(PILLAR_ART)) {
  if (only && only !== id) continue;
  h += `<h2>${id}</h2><section>`;
  for (let lv = 1; lv <= PILLAR_ART[id].length; lv++) { const g = building(id, lv); bytes += g.length; n++; h += cell(g, `${id} ${lv} · ${(g.length / 1024).toFixed(1)} KB`); }
  h += '</section>';
}
if (!only || only === 'town') {
  h += '<h2>mansion</h2><section>'; for (let s = 0; s < 5; s++) h += cell(mansion(s), 'mansion ' + s); h += '</section>';
  h += '<h2>backdrop + river</h2><section class="wide">'; for (let s = 0; s <= 12; s++) h += `<figure><svg viewBox="0 0 390 420"><rect width="390" height="420" fill="#DCE8D2"/>${backdrop(s)}<g transform="translate(0 220)">${river()}</g></svg><figcaption>backdrop ${s}</figcaption></figure>`; h += '</section>';
}
writeFileSync(out, h);
console.log(n, 'buildings', (bytes / 1024).toFixed(0), 'KB of markup in all, mean', (bytes / 1024 / Math.max(1, n)).toFixed(1), 'KB');
