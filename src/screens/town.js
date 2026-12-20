// Town: the cascade of 100 neighbours, the road map, and where to invest.
import { S, on, upgrade } from '../core/store.js';
import { PILLARS, PILLAR } from '../content/pillars.js';
import { SOURCES } from '../content/sources.js';
import { cascade, preview, bestBuy, bottleneck, rankOf, MAX_LEVEL } from '../sim/town.js';
import { $, fmt, fmt1, esc, sheet, closeSheet, toast, reducedMotion } from '../ui/dom.js';
import { ICON, emblem } from '../ui/icons.js';

const ROAD = 'M306 66 C 230 40, 110 44, 70 96 S 110 176, 200 178 S 318 200, 292 262 S 150 286, 84 300 S 60 372, 150 388 S 250 392, 286 420';
const TREATED = '#49546D';

// Round the cascade to whole neighbours that still add up to 100.
function wholeNeighbours(c) {
  const parts = [{ id: 'ok', n: c.treated }, ...c.stages.filter(s => s.kind === 'gate').map(s => ({ id: s.id, n: s.lost }))];
  let left = 100 - parts.reduce((a, p) => a + Math.floor(p.n), 0);
  parts.map(p => ({ p, f: p.n - Math.floor(p.n) })).sort((a, b) => b.f - a.f).forEach(x => { x.p.w = Math.floor(x.p.n) + (left-- > 0 ? 1 : 0); });
  return parts;
}

function tierOf(lv) { return lv >= 8 ? 3 : lv >= 4 ? 2 : lv >= 1 ? 1 : 0; }

// One building, drawn around (0,0) = the middle of its base on the road.
function building(p, lv, marks) {
  const t = tierOf(lv), w = 30 + t * 4, hgt = 16 + t * 8, x = -w / 2, y = -hgt;
  const body = `<rect x="${x}" y="${y}" width="${w}" height="${hgt}" rx="2.500" fill="${p.color}"/>`;
  let roof = '';
  switch (p.id) {
    case 'lab': roof = `<path d="M${x + 4} ${y}a${w / 2 - 4} ${8 + t * 2} 0 0 1 ${w - 8} 0z" fill="${p.color}"/><circle cx="0" cy="${y - 10 - t * 2}" r="2" fill="#F6F4EF"/>`; break;
    case 'trial': roof = `<rect x="${x - 2}" y="${y - 3}" width="${w + 4}" height="4" rx="1.500" fill="${p.color}"/><path d="M${x + w - 5} ${y - 3}v-12h8l-2 3 2 3h-8" fill="#F6F4EF" stroke="${p.color}" stroke-width="1"/>`; break;
    case 'gate': roof = `<path d="M${x} ${y}v-5h5v3h${(w - 15) / 2}v-3h5v3h${(w - 15) / 2}v-3h5v5z" fill="${p.color}"/>`; break;
    case 'committee': roof = `<path d="M${x - 3} ${y}L0 ${y - 11 - t}L${-x + 3} ${y}z" fill="${p.color}"/>`; break;
    case 'insure': roof = `<path d="M${x - 4} ${y}a${w / 2 + 4} ${11 + t} 0 0 1 ${w + 8} 0z" fill="${p.color}"/>`; break;
    case 'factory': roof = `<path d="M${x} ${y}l${w / 3} -6v6l${w / 3} -6v6l${w / 3} -6v6z" fill="${p.color}"/><rect x="${-x - 7}" y="${y - 16 - t * 2}" width="5" height="${14 + t * 2}" fill="${p.color}"/>`; break;
    case 'depot': roof = `<path d="M${x - 2} ${y}q${w / 2 + 2} -${10 + t} ${w + 4} 0z" fill="${p.color}"/>`; break;
    default: roof = `<path d="M${x - 3} ${y}h${w + 6}l-3 6h-${w}z" fill="#F6F4EF" stroke="${p.color}" stroke-width="1.500"/><path d="M${x - 3} ${y - 4}h${w + 6}v4h-${w + 6}z" fill="${p.color}"/>`;
  }
  const wins = t === 0 ? '' : Array.from({ length: t }, (_, i) => `<rect x="${x + 4}" y="${y + 9 + i * 8}" width="${w - 8}" height="3" rx="1" fill="#F6F4EF" opacity=".55"/>`).join('');
  const plot = lv === 0 ? ' opacity=".62"' : '';
  const ring = marks.lost ? `<circle cx="0" cy="${-hgt / 2}" r="${w * 0.75}" fill="none" stroke="#B4554F" stroke-width="2" class="pulse"/>` : '';
  const star = marks.best ? `<g transform="translate(${w / 2 + 1} ${y - 4})"><circle r="7.500" fill="#F6F4EF"/><path d="M0-5l1.500 3.200 3.500.400-2.600 2.400.700 3.500L0 2.800l-3.100 1.700.700-3.500-2.600-2.400 3.500-.400z" fill="#49546D"/></g>` : '';
  const label = `<rect x="-27" y="4" width="54" height="13" rx="6.500" fill="#F6F4EF" opacity=".92"/><text y="13.500">${esc(p.short)}</text>`;
  const badge = `<g transform="translate(${-w / 2 - 1} ${y - 3})"><circle r="7" fill="#33393B"/><text class="lv" y="3.200">${lv}</text></g>`;
  return `<g class="bld" data-id="${p.id}" tabindex="0" role="button" aria-label="${esc(p.name)}, level ${lv}">${ring}<g${plot}>${roof}${body}${wins}</g>${label}${badge}${star}</g>`;
}

function mapSvg(c, best, worst) {
  const n = PILLARS.length;
  const flow = wholeNeighbours(c);
  // 14 travelling capsules: each stops where its neighbour is lost.
  const dots = [];
  const total = 14;
  let cum = 0;
  const stops = flow.map(f => { cum += f.w; return { id: f.id, upto: cum / 100 }; });
  for (let i = 0; i < total; i++) {
    const q = (i * 5 % total + 0.5) / total;
    const stop = stops.find(s => q <= s.upto) || stops[0];
    const ix = stop.id === 'ok' ? -1 : PILLARS.findIndex(p => p.id === stop.id);
    const frac = ix < 0 ? 1 : (ix + 0.5) / n;
    const col = ix < 0 ? TREATED : PILLARS[ix].color;
    const dur = (16 * frac).toFixed(1), begin = (-(i * 16 / total)).toFixed(1);
    dots.push(reducedMotion() ? '' : `<circle r="${ix < 0 ? 4 : 3.200}" fill="${col}" stroke="#F6F4EF" stroke-width="1.200">
      <animateMotion dur="${dur}s" begin="${begin}s" repeatCount="indefinite" path="${ROAD}" keyPoints="0;${frac.toFixed(3)}" keyTimes="0;1" calcMode="linear"/>
      ${ix < 0 ? '' : `<animate attributeName="opacity" dur="${dur}s" begin="${begin}s" repeatCount="indefinite" values="1;1;0" keyTimes="0;0.86;1"/>`}</circle>`);
  }
  return `<svg viewBox="0 0 360 450" role="img" aria-label="Map of the town road, from the lab on the hill to the apotek on the square">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CCD6E6"/><stop offset=".55" stop-color="#E7E6E3"/><stop offset="1" stop-color="#F6F4EF"/></linearGradient></defs>
  <rect width="360" height="450" fill="url(#sky)"/>
  <circle cx="64" cy="52" r="20" fill="#F6F4EF" opacity=".8"/>
  <path d="M0 120Q90 40 190 96T360 60V450H0z" fill="#D6DBD9"/>
  <path d="M0 210Q120 150 230 200T360 180V450H0z" fill="#DFE1DB"/>
  <path d="M0 330Q130 280 240 320T360 300V450H0z" fill="#E8E6DE"/>
  <path d="${ROAD}" fill="none" stroke="#F6F4EF" stroke-width="20" stroke-linecap="round"/>
  <path id="roadpath" d="${ROAD}" fill="none" stroke="#EEDED1" stroke-width="15" stroke-linecap="round"/>
  <path d="${ROAD}" fill="none" stroke="#B2ABB4" stroke-width="1.200" stroke-dasharray="5 7" opacity=".8"/>
  <g id="homes" transform="translate(300 428)"><path d="M-14 6v-9l7-6 7 6v9zM2 6v-12l8-7 8 7v12z" fill="#49546D"/><text x="2" y="19" font-size="9.500" font-weight="700" text-anchor="middle" fill="#33393B" font-family="inherit">Homes</text></g>
  <g id="blds"></g>
  <g id="flow">${dots.join('')}</g>
</svg>`;
}

function placeBuildings(c, best, worst) {
  const svg = $('map').querySelector('svg'), path = svg.querySelector('#roadpath');
  let len = 0;
  try { len = path.getTotalLength(); } catch (e) { return; } // hidden screens cannot be measured
  const n = PILLARS.length;
  svg.querySelector('#blds').innerHTML = PILLARS.map((p, i) => {
    const pt = path.getPointAtLength(len * (i + 0.5) / n);
    return `<g transform="translate(${pt.x.toFixed(1)} ${(pt.y + 4).toFixed(1)})">${building(p, S.levels[p.id], { best: p.id === best, lost: p.id === worst })}</g>`;
  }).join('');
}

function effectLine(p, pv, stage) {
  if (pv.maxed) return 'As good as it gets.';
  if (p.kind === 'gate') return `<b>${Math.round(stage.value * 100)} of 100</b> get through. Next level, ${pv.dTreated >= 0.95 ? Math.round(pv.dTreated) : pv.dTreated.toFixed(1)} more are treated.`;
  if (p.kind === 'effect') return `Each treatment adds <b>${stage.value.toFixed(2)}</b> healthy years.`;
  return `Packs cost <b>${Math.round(stage.value * 100)}% less</b>. Next level pays back in ${Math.ceil(pv.paybackDays)} days.`;
}
function valueLine(pv) {
  if (pv.maxed) return '';
  if (pv.costPerHealthyYear === Infinity) return `+${pv.dCoins.toFixed(1)} coins a day`;
  return `${fmt1(pv.costPerHealthyYear)} coins for each healthy year`;
}

function render() {
  const c = cascade(S.levels), best = bestBuy(S.levels), worst = bottleneck(S.levels), rank = rankOf(S.health);
  const flow = wholeNeighbours(c), ok = flow[0].w;
  const dots = [];
  flow.forEach(f => { for (let i = 0; i < f.w; i++) dots.push(`<i style="background:${f.id === 'ok' ? TREATED : PILLAR[f.id].color + '66'}"></i>`); });
  const legend = flow.filter(f => f.id !== 'ok' && f.w > 0).sort((a, b) => b.w - a.w).slice(0, 4)
    .map(f => `<span><i style="background:${PILLAR[f.id].color}66"></i>${f.w} ${PILLAR[f.id].lost}</span>`).join('');

  $('scr-town').innerHTML = `
  <section class="hero">
    <div class="row spread"><span class="eyebrow">${rank.name}${rank.next ? ` · next: ${rank.next.name}` : ''}</span><span class="muted num" id="rankNum"></span></div>
    <div class="rankbar"><div id="rankFill" style="width:${rank.progress * 100}%"></div></div>
    <h1>Of 100 neighbours who need a medicine today, <b class="num">${ok}</b> get well.</h1>
    <div class="waffle" role="img" aria-label="${ok} of 100 neighbours treated">${dots.join('')}</div>
    <div class="legend"><span><i style="background:${TREATED}"></i>${ok} treated</span>${legend}</div>
    <div class="perday">
      <div><b class="num">+${c.healthPerDay.toFixed(1)}</b>healthy years a day</div>
      <div><b class="num">+${c.coinsPerDay.toFixed(1)}</b>coins a day</div>
    </div>
  </section>
  <div class="mapwrap" id="map">${mapSvg(c, best, worst)}</div>
  <section class="invest">
    <h2>Where does the next coin do most good?</h2>
    <p class="muted">The road runs from the lab down to the apotek. A neighbour lost at any stop is lost for good, so mend the weakest stop first.</p>
    ${PILLARS.map((p, i) => {
      const pv = preview(S.levels, p.id), st = c.stages[i];
      return `<div class="pill" data-id="${p.id}" role="button" tabindex="0">
        <span class="em" style="background:${p.color}">${emblem(p.id)}</span>
        <span class="info">
          <span class="nm">${esc(p.name)} <span class="lv">Lv ${S.levels[p.id]}</span>${p.id === best ? `<span class="tag best">${ICON.star}Best buy</span>` : ''}${p.id === worst ? '<span class="tag lostmost">Most lost here</span>' : ''}</span>
          <span class="ef">${effectLine(p, pv, st)}</span>
          <span class="ef">${valueLine(pv)}</span>
        </span>
        ${pv.maxed ? '<span class="tag">Max</span>' : `<button class="btn small up" data-up="${p.id}" data-cost="${pv.cost}"><span class="coin">${ICON.coin}</span>${fmt(pv.cost)}</button>`}
      </div>`;
    }).join('')}
  </section>`;
  placeBuildings(c, best, worst);
  live();
}

// Cheap updates on every tick: no rebuild, so the map animation keeps running.
function live() {
  const scr = $('scr-town');
  if (!scr.firstElementChild) return;
  scr.querySelectorAll('[data-up]').forEach(b => { b.disabled = S.coins < +b.dataset.cost; });
  const rank = rankOf(S.health);
  const fill = $('rankFill'); if (fill) fill.style.width = rank.progress * 100 + '%';
  const num = $('rankNum'); if (num) num.textContent = rank.next ? `${fmt(S.health)} / ${fmt(rank.next.at)} healthy years` : `${fmt(S.health)} healthy years`;
}

function buy(id) {
  if (!upgrade(id)) { toast('Not enough coins yet. A shift at the counter fills the purse.'); return false; }
  const p = PILLAR[id];
  toast(`${p.name} is now level ${S.levels[id]}.`);
  return true;
}

export function openPillar(id) {
  const p = PILLAR[id], lv = S.levels[id], pv = preview(S.levels, id);
  const c = cascade(S.levels), st = c.stages.find(s => s.id === id);
  const src = SOURCES[p.real.src];
  const pct = v => (p.kind === 'price' ? v / 0.6 : v) * 100;
  const nextV = pv.maxed ? st.value : cascade({ ...S.levels, [id]: lv + 1 }).stages.find(s => s.id === id).value;
  const unit = p.kind === 'gate' ? `${Math.round(st.value * 100)} of 100` : p.kind === 'effect' ? `${st.value.toFixed(2)} healthy years each` : `${Math.round(st.value * 100)}% saved`;
  const el = sheet(`
    <div class="row"><span class="em" style="background:${p.color};width:48px;height:48px;border-radius:14px;display:grid;place-items:center;color:#fff"><span style="width:28px;height:28px;display:block">${emblem(id)}</span></span>
      <div><span class="eyebrow">${esc(p.dim)} · level ${lv}</span><h2>${esc(p.name)}</h2></div></div>
    <p class="q">${esc(p.question)}</p>
    <div class="gauge"><div class="bar"><i class="next" style="width:${pct(nextV)}%;background:${p.color}"></i><i style="width:${pct(st.value)}%;background:${p.color}"></i></div><b class="num">${unit}</b></div>
    <p>${esc(p.concept)}</p>
    <div class="boardfx"><b>At the counter.</b> ${esc(p.board(lv))}</div>
    <div class="real"><span class="eyebrow">In the real world</span><b>${esc(p.real.title)}</b><span>${esc(p.real.text)}</span><a href="${src.url}" target="_blank" rel="noopener">Source</a></div>
    ${pv.maxed ? '<p class="muted">This pillar is at its highest level.</p>' : `
    <div class="row spread"><span class="muted">${valueLine(pv)}${pv.dHealth > 0 ? `<br>+${pv.dHealth.toFixed(2)} healthy years a day` : ''}</span>
      <button class="btn" id="sheetUp" ${S.coins < pv.cost ? 'disabled' : ''}><span class="coin">${ICON.coin}</span>${fmt(pv.cost)} · ${lv ? 'Upgrade' : 'Build'}</button></div>`}
    <button class="btn ghost" id="sheetClose">Close</button>`);
  el.querySelector('#sheetClose').onclick = closeSheet;
  const up = el.querySelector('#sheetUp');
  if (up) up.onclick = () => { if (buy(id)) openPillar(id); };
}

export function initTown() {
  const scr = $('scr-town');
  scr.addEventListener('click', e => {
    const up = e.target.closest('[data-up]');
    if (up) { buy(up.dataset.up); return; }
    const hit = e.target.closest('[data-id]');
    if (hit) openPillar(hit.dataset.id);
  });
  scr.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const hit = e.target.closest('[data-id]');
    if (hit && e.target === hit) { e.preventDefault(); openPillar(hit.dataset.id); }
  });
  on(what => {
    if (what === 'tick' || what === 'gain') live();
    else if (what !== 'wardrobe') render();
  });
  return { show: render };
}
