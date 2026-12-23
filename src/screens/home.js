// Home: the Cornelieur Quarter. A wide city that scrolls left to right, with a
// fixed plan of streets and 120 plots around her house. Every level of every
// pillar is its own building: she taps an empty plot and chooses what to build
// there, and a long press moves a building to another plot. The eight measures
// stay on top, and Ocha and the two ways to play stay at the bottom.
import { PAPERS, HISTORY } from '../content/paper-links.js';
import { S, on, upgrade, swapLots, patch, MANSION, LOTS } from '../core/store.js';
import { PILLARS, PILLAR, MAX_LEVEL, TOTAL_LEVELS } from '../content/pillars.js';
import { LINES } from '../content/lines.js';
import { levelCost, stagesBuilt, titleOf, nextTitle, backdropStage, mansionStage, titlesEarned } from '../sim/campus.js';
import { gbp } from '../sim/economy.js';
import { buildingSvg, mansionSvg } from '../ui/buildings/index.js';
import { CITY, cityBase, cityItems, lot as lotSvg } from '../ui/buildings/art.js';
import { showOcha, ochaSay, ochaTalk, ochaTap, ochaLift, ochaLand } from '../ui/ocha.js';
import { $, esc, sheet, closeSheet, reducedMotion } from '../ui/dom.js';
import { ICON } from '../ui/icons.js';
import { streetLife } from '../ui/street-life.js';
import { townBake } from '../ui/town-bake.js';
import { sfx, soundButton } from '../ui/sound.js';
import { fullButton } from '../ui/fullscreen.js';
import { onBack } from '../ui/back.js';
import { toast } from '../ui/dom.js';
import { CASE, WHO, caseDue, drawCase, answerCase } from './committee.js';

// The two ways to play. Three looks are kept so one can be chosen by eye:
// capsule (one medicine capsule, two halves), signs (enamel street plates),
// macaron (two shells and a filling). ?look=signs tries one.
const LOOK = (() => { try { const q = new URLSearchParams(location.search).get('look'); if (q) localStorage.setItem('crx-look', q); return localStorage.getItem('crx-look') || 'capsule'; } catch (e) { return 'capsule'; } })();
const PILLS = '<svg viewBox="0 0 32 32"><g transform="rotate(-38 16 16)"><rect x="4" y="10.500" width="24" height="11" rx="5.500" fill="#fff" opacity=".95"/><path d="M16 10.500h6.500a5.500 5.500 0 0 1 0 11H16z" fill="currentColor" opacity=".55"/><rect x="7" y="12.500" width="8" height="2.200" rx="1.100" fill="#fff"/></g></svg>';
const HOLD_MS = 380;       // long press
const TAG = { medaffairs: 'Medical', regulatory: 'Quality' };
// One plain symbol per investment ladder, on a 24 grid: flask, trial sheet, factory, shield, price tag, parcel, mortarboard, pharmacy cross.
const SYMBOL = {
  rnd: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.800 3h10.400a2 2 0 0 0 1.800-3l-5-9V3"/><path d="M7.500 15h9"/>',
  clinical: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.500h6V4"/><path d="M8.500 13l2.500 2.500 4.500-5"/>',
  cmc: '<path d="M3 21V10l5 3.500V10l5 3.500V5h4l1 16z"/><path d="M7 17h2M12 17h2"/>',
  regulatory: '<path d="M12 3l8 3v6c0 4.500-3.200 7.800-8 9-4.800-1.200-8-4.500-8-9V6z"/><path d="M8.500 12l2.500 2.500 4.500-5"/>',
  commercial: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.500" cy="8.500" r="1.400"/>',
  supply: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  lnd: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.500V16c0 1.500 3 3 6 3s6-1.500 6-3v-4.500M22 9v6"/>',
  medaffairs: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
};
const K = CITY.tile / 200; // plot art is drawn in a 200 x 220 box
let life = null;
let nav = null, ptr = null, lineTimer = 0, popIx = -1, scale = 1, drawn = null, drawnStage = -1, seen = false, glide = 0, cullRaf = 0;
let sndBtn = null;
let bake = null, objs = [];  // the town painted into pictures, and what stands in it (the 120 plots first)

const cityEl = () => $('homeCity');
const built = ix => { const v = S.lots[ix]; if (!v) return null; const [id, n] = v.split(':'); return { id, n: +n }; };
const canAny = () => PILLARS.some(p => (S.levels[p.id] || 0) < MAX_LEVEL && S.coins >= levelCost(p.id, S.levels[p.id] || 0));

/* ---------- the city ---------- */
function art(ix) {
  const b = built(ix);
  if (b) return buildingSvg(b.id, b.n);
  return lotSvg(ix);
}
const place = (q, f = 1) => `translate(${(q.x - CITY.tile / 2 * f).toFixed(1)} ${(q.y - 170 * K * f).toFixed(1)}) scale(${K * f})`;
const plotObj = ix => { const q = CITY.plots[ix]; return { x: q.x, r: 70, y: q.y, svg: `<g transform="${place(q)}">${art(ix)}</g>` }; };
const NS = 'http://www.w3.org/2000/svg';
// The few live things drawn over the painted town: the glow on plots she can build on, a plot in her hand, a new building arriving.
function over(cls, ix, inner, f = 1) {
  const g = document.createElementNS(NS, 'g'), q = ix < 0 ? CITY.mansion : CITY.plots[ix];
  g.setAttribute('class', cls); g.setAttribute('transform', place(q, f)); g.innerHTML = inner;
  $('homeScene').appendChild(g); return g;
}
function invites() {
  const sv = $('homeScene'); sv.querySelectorAll('.inv').forEach(e => e.remove());
  if (!canAny()) return;
  let free = 0; for (let i = 0; i < S.lots.length && free < 2; i++) if (!S.lots[i]) { free++; over('inv', i, '<polygon class="invite" points="14,170 100,127 186,170 100,213"/>'); }
}
// A dilemma waits in the town: after every second level someone stands at one of her buildings with a question.
function plantCase() {
  if (S.caseNow && !CASE[S.caseNow]) S.caseNow = null;
  if (!S.caseNow && caseDue()) { const c = drawCase(); if (c) S.caseNow = c.id; }
  if (!S.caseNow) return null;
  if (!(S.caseAt >= 0 && S.lots[S.caseAt])) { // choose a building: one of that ladder if it stands, else any
    const c = CASE[S.caseNow], all = S.lots.map((v, i) => (v ? i : -1)).filter(i => i >= 0), own = all.filter(i => S.lots[i].split(':')[0] === c.pillar), pool = own.length ? own : all;
    if (!pool.length) return null;
    S.caseAt = pool[Math.floor(Math.random() * pool.length)];
  }
  return CASE[S.caseNow];
}
function askers() {
  const sv = $('homeScene'); if (!sv) return; sv.querySelectorAll('.asker').forEach(e => e.remove());
  const c = plantCase(), pill = $('homeAsk'); if (pill) pill.hidden = !c;
  if (!c) return;
  over('asker', S.caseAt, `<ellipse cx="150" cy="204" rx="15" ry="5" fill="rgba(60,30,90,.35)"/><path d="M142 204l2-26h12l2 26z" fill="#7654BE"/><path d="M140 180q10-12 20 0l-2 14h-16z" fill="#C24A78"/><circle cx="150" cy="166" r="8.500" fill="#F3C9A8"/><path d="M141.500 164q8-12 17 0q-8-5-17 0z" fill="#4A3A5C"/>
    <g class="q"><path d="M150 146l-7-10h-9a7 7 0 0 1-7-7v-22a7 7 0 0 1 7-7h32a7 7 0 0 1 7 7v22a7 7 0 0 1-7 7h-9z" fill="#FFF6EE" stroke="#C24A78" stroke-width="3"/><text x="150" y="128" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="28" fill="#C24A78">?</text></g>`);
}
function goToAsker() { const c = plantCase(); if (!c) return; centreOn(S.caseAt); hush(false); const g = over('plot found', S.caseAt, '<polygon class="halo" points="0,170 100,120 200,170 100,220"/><polygon class="halo h2" points="0,170 100,120 200,170 100,220"/>'); setTimeout(() => g.remove(), 3600); }
function caseMenu(c) {
  const who = WHO[c.pillar] || WHO[(S.lots[S.caseAt] || '').split(':')[0]] || 'A neighbour';
  return `<p class="whereask case"><span class="eyebrow">${esc(who)} asks · ${esc(c.method)}</span><b>${esc(c.title)}</b>${esc(c.ask)}</p>` +
    c.options.map((o, i) => `<button role="menuitem" data-answer="${i}" style="--i:${i}"><i>${'ABC'[i]}</i><span><b>${esc(o.label)}</b><em>${esc(o.detail)}</em></span></button>`).join('');
}
// What the fixed city looks like now: the far skyline, her house, and how many
// of London's own blocks have opened. When this changes the whole city is redrawn.
const opened = () => { const n = stagesBuilt(S.levels); return (CITY.fixed || []).filter(f => f.at <= n).length; };
const hasShip = () => (S.levels.clinical || 0) >= 1;
const look = () => `${backdropStage(S.levels)}.${mansionStage(S.levels)}.${opened()}.${hasShip() ? 1 : 0}`;
function scene() {
  const box = cityEl(), town = $('homeTown'); if (!box) return;
  const keep = box.scrollLeft / (scale || 1);
  scale = (box.clientHeight || 844) / CITY.h;
  town.style.width = `${Math.round(CITY.w * scale)}px`; town.style.height = `${Math.round(CITY.h * scale)}px`;
  for (const id of ['homeScene', 'homeLife']) $(id).setAttribute('viewBox', `0 0 ${CITY.w} ${CITY.h}`);
  const stage = backdropStage(S.levels), m = CITY.mansion, n = stagesBuilt(S.levels);
  objs = [
    ...CITY.plots.map((q, ix) => plotObj(ix)),
    { x: m.x, r: 130, y: m.y, svg: `<g transform="${place(m, m.scale || 1)}">${mansionSvg(mansionStage(S.levels))}</g>` },
    ...cityItems(stage, n, { ship: (S.levels.clinical || 0) >= 1 }).map(it => ({ x: it.x, r: it.r || 0, y: it.y, svg: it.svg })),
  ];
  if (!bake) bake = townBake({ ground: $('townGround'), objects: $('townObjects'), W: CITY.w, H: CITY.h });
  box.scrollLeft = seen ? keep * scale : m.x * scale - box.clientWidth / 2;
  seen = true;
  bake.look((box.scrollLeft + box.clientWidth / 2) / scale);
  bake.size(scale * Math.min(window.devicePixelRatio || 1, 2));
  bake.ground(cityBase(stage, { built: n }));
  bake.objects(objs);
  drawn = S.lots.slice(); drawnStage = look(); popIx = -1;
  $('homeScene').textContent = ''; invites(); askers();
  if (life) life.stop();
  $('homeLife').innerHTML = '<g id="life"></g>';
  life = streetLife({ box, layer: $('homeLife').firstChild, scale, lively: n / LOTS });
}
// The pictures nearest to where she looks are painted first.
function cull() { const box = cityEl(); if (box && bake) bake.look((box.scrollLeft + box.clientWidth / 2) / scale); }
const moving = () => {};
const cullSoon = () => { if (!cullRaf) cullRaf = requestAnimationFrame(() => { cullRaf = 0; cull(); }); };
// After a purchase or a move: redraw only the plots that changed.
function sync() {
  if (!drawn || look() !== drawnStage) return scene();
  CITY.plots.forEach((q, ix) => {
    if (drawn[ix] === S.lots[ix]) return;
    objs[ix] = plotObj(ix);
    // the new one arrives live, on top, and steps aside once the picture under it has been repainted
    const g = over('plot arrive' + (popIx === ix ? ' pop' : ''), ix, `<g class="in">${S.lots[ix] ? '' : '<polygon points="0,170 100,120 200,170 100,220" fill="#B9D3A4"/>'}<g class="art">${art(ix)}</g></g>`);
    bake.set(objs);
    bake.touch(q.x, 70).then(() => setTimeout(() => g.remove(), 80));
  });
  drawn = S.lots.slice(); popIx = -1; invites(); askers();
  if (life) life.set({ lively: stagesBuilt(S.levels) / LOTS });
}
// Where a plot should sit on the screen so she never stands in front of it: the lower rows go to her right.
const hidden = (q, box) => q.y * scale > box.clientHeight * 0.5;
function centreOn(ix) {
  const box = cityEl(), q = ix < 0 ? CITY.mansion : CITY.plots[ix], aim = hidden(q, box) ? 0.82 : 0.5;
  const to = Math.max(0, Math.min(box.scrollWidth - box.clientWidth, q.x * scale - box.clientWidth * aim));
  const sx = q.x * scale - box.scrollLeft, clear = sx > box.clientWidth * (hidden(q, box) ? 0.7 : 0.12) && sx < box.clientWidth * 0.92;
  if (clear) return;
  cancelAnimationFrame(glide);
  const from = box.scrollLeft, t0 = performance.now();
  const step = t => { const u = Math.min(1, (t - t0) / 450), e = 1 - (1 - u) ** 3; box.scrollLeft = from + (to - from) * e; moving(); cull(); if (u < 1) glide = requestAnimationFrame(step); };
  glide = requestAnimationFrame(step);
}

/* ---------- the top: eight measures, her title, the purse ---------- */
function top() {
  const built = stagesBuilt(S.levels), t = titleOf(S.levels);
  const C = 2 * Math.PI * 17;
  $('homeTop').innerHTML = `<div class="homebar"><button class="hometitle" id="homeTitle" aria-label="Her titles"><small>The Cornelieur Quarter · ${built}/${TOTAL_LEVELS}</small><b>${esc(t ? t.name : 'Pharmacist with plans')}</b></button>
    <span class="homeright"><div class="purse" id="homePurse">${ICON.coin}<b class="num">${gbp(S.coins)}</b></div></span></div>
  <div class="rings">${PILLARS.map((p, i) => {
    const lv = S.levels[p.id] || 0, f = lv ? Math.max(0.06, lv / MAX_LEVEL) : 0;
    return `<button class="ring" data-pillar="${p.id}" aria-label="${esc(p.measure.name)}: level ${lv} of ${MAX_LEVEL}"><svg viewBox="0 0 44 44" aria-hidden="true"><defs><linearGradient id="rg${i}" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#8E72D2"/><stop offset=".55" stop-color="#EE7FA0"/><stop offset="1" stop-color="#F6A27A"/></linearGradient></defs>
      <circle cx="22" cy="22" r="17" fill="rgba(255,252,250,.92)" stroke="rgba(120,90,160,.2)" stroke-width="4"/>${f ? `<circle cx="22" cy="22" r="17" fill="none" stroke="url(#rg${i})" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(C * f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 22 22)"/>` : ''}
      <g transform="translate(12.400 12.400) scale(.8)" fill="none" stroke="#5A4470" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${SYMBOL[p.id] || ''}</g>
      <circle cx="35" cy="35" r="8" fill="url(#rg${i})" stroke="#fff" stroke-width="1.500"/><text x="35" y="38.400" text-anchor="middle" font-size="${lv > 9 ? 8.5 : 9.5}" font-weight="700" fill="#fff">${lv}</text></svg><span>${esc(TAG[p.id] || p.short)}</span></button>`;
  }).join('')}</div>`;
  const right = $('homePurse').parentNode; right.appendChild(sndBtn || (sndBtn = soundButton())); right.appendChild(fullButton());
}
function purse() { const el = $('homePurse'); if (el) el.querySelector('b').textContent = gbp(S.coins); }

/* ---------- a building's sheet, and an empty plot's ---------- */
const pic = (id, n) => `<svg class="bpic" viewBox="0 0 200 220" aria-hidden="true"><polygon points="0,170 100,120 200,170 100,220" fill="#DDEBCF"/>${buildingSvg(id, n)}</svg>`;
// Bought from the top, with no plot chosen: the free plot she can see best, never one behind her.
function bestLot() {
  const box = cityEl(), W = box.clientWidth, x0 = box.scrollLeft; let best = -1, bd = Infinity;
  CITY.plots.forEach((q, ix) => {
    if (S.lots[ix]) return;
    const sx = q.x * scale - x0, low = hidden(q, box);
    const d = Math.abs(sx - W * (low ? 0.82 : 0.55)) + (low ? W * 4 : 0) + (sx < W * 0.1 || sx > W * 0.92 ? W * 0.5 : 0);
    if (d < bd) { bd = d; best = ix; }
  });
  return best;
}
function buy(id, lotIx) {
  if (!(lotIx >= 0)) lotIx = bestLot();
  if (!upgrade(id, lotIx)) return;
  const at = S.fresh, p = PILLAR[id], l = p.levels[S.levels[id] - 1];
  const was = drawnStage;
  closeSheet(); popIx = at; sync(); centreOn(at);
  const n = stagesBuilt(S.levels), neu = was !== drawnStage && (CITY.fixed || []).filter(f => f.at === n && f.name)[0];
  say({ text: `${l.building}. ${p.measure.name}: ${l.stage.charAt(0).toLowerCase() + l.stage.slice(1)}.${neu ? ` And look: ${neu.name} has joined the Quarter.` : ''}`, mood: 'proud' }, 7000);
}
// Opened from a measure on top (her newest level) or from a building (that level).
function openPillar(id, { lot } = {}) {
  const p = PILLAR[id], lv = S.levels[id] || 0, maxed = lv >= MAX_LEVEL, cost = levelCost(id, lv), nx = maxed ? null : p.levels[lv];
  const have = p.levels.slice(0, lv).map((l, i) => `<button class="lotrow" data-level="${i + 1}">${pic(id, i + 1)}<span class="col"><span class="eyebrow">Level ${i + 1}</span><b>${esc(l.building)}</b><span class="muted">${esc(l.stage)}</span></span><i class="chev" aria-hidden="true">›</i></button>`).reverse().join('');
  const el = sheet(`
    <span class="eyebrow" style="color:${p.color};filter:brightness(.62)">${esc(p.short)} · ${esc(p.measure.name)}</span>
    <h2>${esc(p.full)}</h2>
    <p class="muted">${esc(p.summary)}</p>
    ${nx ? `<div class="lvnext"><div class="row" style="align-items:flex-start">${pic(id, lv + 1)}<div class="col"><span class="eyebrow">${lv ? 'Next' : 'First'} · level ${lv + 1}</span><b>${esc(nx.building)}</b><span class="muted">Modelled on: ${esc(nx.example)}</span><span class="reach">${esc(p.measure.name)}: ${esc(nx.stage)}</span></div></div>
      <button class="btn" id="lvBuy" ${S.coins < cost ? 'disabled' : ''}>${gbp(cost)} · ${lv ? 'Build it' : 'Break ground'}</button>
      ${S.boon && S.boon.id === id ? '<span class="muted center">10% less, thanks to a good answer in the town.</span>' : ''}
      ${S.coins < cost ? `<span class="muted center">${gbp(cost - S.coins)} more to go. A shift at the counter or a jog will help.</span>` : ''}
      <details><summary>Why it costs that</summary><p class="muted">${esc(nx.basis)}</p></details></div>` : '<p class="learn">All fifteen levels stand.</p>'}
    <h3 class="sec">${lv ? `Already built · ${lv} of ${MAX_LEVEL}` : 'Nothing built here yet'}</h3>
    ${lv ? `<div class="lotlist">${have}</div>` : '<p class="muted">What she builds on this ladder will be listed here, each with its story.</p>'}
    ${lv + 1 < MAX_LEVEL ? `<details class="ladderbox"><summary>Still to come</summary><ol class="lvlist" start="${lv + 2}">${p.levels.slice(lv + 1).map(l => `<li><b>${esc(l.building)}</b><span>${gbp(l.price)}</span></li>`).join('')}</ol></details>` : ''}`);
  const b = el.querySelector('#lvBuy');
  if (b) b.onclick = () => buy(id, lot);
  el.querySelectorAll('[data-level]').forEach(r => { r.onclick = () => { closeSheet(); setTimeout(() => openBuilding(id, +r.dataset.level, true), 260); }; });
}
// London's own blocks: a landmark, a royal park or a Victorian street that opens as she builds.
const KIND = { landmark: 'London landmark', park: 'Royal park', street: 'Victorian street' };
function openFixed(f) {
  const n = stagesBuilt(S.levels), open_ = f.at <= n;
  sheet(`<span class="eyebrow">${esc(KIND[f.kind] || 'London')}</span><h2>${open_ ? esc(f.name) : 'A green lot, for now'}</h2>
    ${open_ ? (f.note ? `<p class="learn">${esc(f.note)}</p>` : '') + `<p class="muted">It joined the Quarter once ${f.at} of her buildings stood. It belongs to the city, so it stays where it is.</p>`
      : `<p class="learn">${esc(f.name)} will stand here.</p><div class="waitbar"><i style="width:${Math.round(100 * n / f.at)}%"></i></div><p class="muted">It opens when ${f.at} of her buildings stand. She has ${n}.</p>`}`);
}
// The source of a story, as small as it can be read: name, year, journal, and a way to open it.
function cite(id, n) {
  const c = PAPERS[id + ':' + n]; if (!c) return '';
  return `<a class="cite" href="${esc(c[1])}" target="_blank" rel="noopener noreferrer" title="${esc(PILLAR[id].levels[n - 1].paper)}">${esc(c[0])}</a>`;
}
// Where the paper backs only the lesson, the history line carries a source of its own.
function story(id, n) {
  const c = HISTORY[id + ':' + n];
  return c ? `<a class="cite" href="${esc(c[1])}" target="_blank" rel="noopener noreferrer">${esc(c[0])}</a>` : '';
}
// A building she has: what it is, its story, what it taught. The next investment lives in the row on top.
function openBuilding(id, n, fromLadder) {
  const p = PILLAR[id], l = p.levels[n - 1];
  const el = sheet(`<div class="honour">${pic(id, n)}<div><span class="eyebrow" style="color:${p.color};filter:brightness(.62)">${esc(TAG[id] || p.short)} · level ${n} of ${MAX_LEVEL}</span><h2>${esc(l.building)}</h2><span class="muted">Modelled on: ${esc(l.example)}</span></div></div>
    <div class="real"><span class="eyebrow">Its story</span><span>${esc(l.history)}</span>${story(id, n)}</div>
    <div class="real"><span class="eyebrow">Worth knowing</span><span>${esc(l.learn)}</span>${cite(id, n)}</div>
    <div class="reachline"><span class="eyebrow">${esc(p.measure.name)}</span><span>${esc(l.stage)}</span></div>
    ${fromLadder ? `<div class="row"><button class="btn ghost" id="bBack" style="flex:1">Back to ${esc(TAG[id] || p.short)}</button><button class="btn" id="bFind" style="flex:1.3">Find it in the city</button></div>` : ''}`);
  const f = el.querySelector('#bFind'); if (f) f.onclick = () => { closeSheet(); findInCity(id, n); };
  const k = el.querySelector('#bBack'); if (k) k.onclick = () => { closeSheet(); setTimeout(() => openPillar(id), 260); };
}
// Slide to a building and make it plain which one it is: a ring pulses on its ground and it hops twice.
function findInCity(id, n) {
  const ix = S.lots.indexOf(`${id}:${n}`), sh = CITY.ship;
  hush(false);
  if (ix < 0) { // the one building that is not on a plot lies in the river
    if (sh && sh.pillar === id && sh.level === n && hasShip()) { const box = cityEl(); box.scrollTo({ left: Math.max(0, sh.x * scale - box.clientWidth / 2), behavior: 'smooth' }); toast('She lies at anchor in the river.', 2600); cullSoon(); }
    return;
  }
  const box = cityEl(), q = CITY.plots[ix], far = Math.abs(q.x * scale - box.scrollLeft - box.clientWidth / 2) / box.clientWidth;
  centreOn(ix);
  setTimeout(() => {
    cull(); sfx('title');
    const g = over('plot found', ix, `<polygon class="halo" points="0,170 100,120 200,170 100,220"/><polygon class="halo h2" points="0,170 100,120 200,170 100,220"/><g class="in"><g class="art">${art(ix)}</g></g><path class="pin" d="M100 6c-11 0-20 9-20 20 0 15 20 34 20 34s20-19 20-34c0-11-9-20-20-20z"/><circle class="pin dot" cx="100" cy="26" r="7"/>`);
    setTimeout(() => g.remove(), 3600);
  }, 250 + Math.min(1100, far * 700));
}
// An empty plot: she steps forward and asks, and the eight ladders stand beside her, each with the price of
// its next level. One tap builds it right there.
const ASKS = ['What shall we invest in?', 'What shall we build here?', 'Where do we grow next?', 'What does the work need most?', 'An empty plot. What goes here?'];
function openLot(ix) {
  if (!PILLARS.some(p => (S.levels[p.id] || 0) < MAX_LEVEL)) return toast('Everything is built. The Quarter is whole.', 2600);
  where(true, ix);
}
function investMenu(ix) {
  const sym = PILLARS.map((p, i) => {
    const lv = S.levels[p.id] || 0, maxed = lv >= MAX_LEVEL, cost = maxed ? 0 : levelCost(p.id, lv), far = !maxed && S.coins < cost;
    return `<button role="menuitem" data-build="${p.id}" data-lot="${ix}" class="${maxed ? 'full' : far ? 'far' : 'lit'}" style="--i:${i}" ${maxed ? 'disabled' : ''} aria-label="${esc(p.full)}, ${maxed ? 'all levels built' : 'level ' + (lv + 1) + ', ' + gbp(cost) + (far ? ', not enough yet' : '')}"><i><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SYMBOL[p.id] || ''}</svg></i></button>`;
  }).join('');
  return `<p class="whereask">${ASKS[Math.floor(Math.random() * ASKS.length)]}${canAny() ? '' : '<small>Nothing within reach yet. A shift at the counter or a jog will help.</small>'}</p>${sym}`;
}

/* ---------- her words ---------- */
function pickLine(when) {
  const built = stagesBuilt(S.levels);
  const h = new Date().getHours(), part = h < 11 ? 'morning' : h >= 18 ? 'evening' : '';
  const ok = LINES.filter(l => (l.status || 'live') !== 'draft' && !(l.kind === 'fact' && l.checked === false) && (l.when !== 'morning' && l.when !== 'evening' || l.when === part) && (l.minLevel || 0) <= built && (!l.pillar || (S.levels[l.pillar] || 0) > 0) && (!l.when || l.when === 'any' || l.when === when || l.when === part));
  const pool = when && ok.some(l => l.when === when) ? ok.filter(l => l.when === when) : ok.filter(l => !l.when || l.when === 'any' || l.when === part);
  if (!pool.length) return null;
  const ix = Math.floor(Math.random() * pool.length);
  return pool[ix];
}
// She speaks, then the bubble goes away by itself. The small cross closes it at once, and each time it is
// closed she waits longer before her next idle word (things that just happened are still said).
let quiet = 0, hideTimer = 0;
const idleGap = () => (quiet ? Math.min(360, 90 * 2 ** (quiet - 1)) : 40) * 1000;
function hush(closed) {
  const el = $('homeSay'); if (el) el.classList.remove('in');
  ochaTalk(false);
  clearTimeout(hideTimer); clearTimeout(lineTimer);
  if (closed) quiet++;
  lineTimer = setTimeout(() => { if ($('scr-home').classList.contains('on')) say(pickLine()); }, idleGap());
}
function say(line, ms) {
  const el = $('homeSay'); if (!el || !line) return;
  el.innerHTML = `${line.kind === 'fact' ? '<span class="eyebrow">Did you know</span>' : ''}<span>${esc(line.text)}</span>${line.src && /\s/.test(line.src) ? `<em>${esc(line.src)}</em>` : ''}<button class="sayx" id="homeSayX" aria-label="Close">×</button>`;
  el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
  ochaSay(line.mood || (line.kind === 'fact' ? 'think' : 'smile')); ochaTalk(true);
  clearTimeout(lineTimer); clearTimeout(hideTimer);
  hideTimer = setTimeout(() => hush(false), ms || Math.max(6000, 3500 + String(line.text).length * 70));
}

/* ---------- drag the street, tap a plot, long press to move a building ---------- */
function open(ix) {
  const b = ix >= 0 && built(ix);
  if (ix < 0) nav('mansion'); else if (b && S.caseNow && ix === S.caseAt && CASE[S.caseNow]) where(true, -1, CASE[S.caseNow]); else if (b) openBuilding(b.id, b.n); else openLot(ix);
}
// Which plot is under a point of the city (its own units): the diamond on the ground, or the body of what stands on it.
// -1 is her house, -2 nothing. The nearest to the front wins.
function plotAt(x, y) {
  let best = -2, by = -1;
  const hit = (q, f, tall) => { const dx = Math.abs(x - q.x) / (CITY.tile / 2 * f), dy = (y - q.y) / (CITY.tile / 4 * f); return dx + Math.abs(dy) <= 1 || (tall && dx < 0.72 && dy < 0 && dy > -tall); };
  CITY.plots.forEach((q, i) => { if (q.y > by && hit(q, 1, S.lots[i] ? 2.6 : 0)) { best = i; by = q.y; } });
  const m = CITY.mansion; if (m.y > by && hit(m, m.scale || 1, 1.6)) best = -1;
  return best;
}
function nearest(x, y, not) {
  let best = -1, bd = (CITY.tile * 0.62) ** 2;
  CITY.plots.forEach((q, i) => { if (i === not) return; const d = (q.x - x) ** 2 + ((q.y - y) * 2) ** 2; if (d < bd) { bd = d; best = i; } });
  return best;
}
function hold() {
  const d = ptr; if (!d || d.mode) return;
  d.mode = 'drag';
  d.ghost = over('plot ghost', d.ix, '<polygon points="0,170 100,120 200,170 100,220"/>');
  d.el = over('plot held', d.ix, `<g class="in"><g class="art">${art(d.ix)}</g></g>`);
  sfx('pick');
  try { navigator.vibrate && navigator.vibrate(12); } catch (x) { /* no buzz here */ }
  const edge = () => {
    if (ptr !== d) return;
    const box = cityEl(), r = box.getBoundingClientRect(), x = d.cx - r.left, push = x < 44 ? -9 : x > r.width - 44 ? 9 : 0;
    if (push) { box.scrollLeft += push; cull(); carry(); }
    requestAnimationFrame(edge);
  };
  requestAnimationFrame(edge);
}
function carry() {
  const d = ptr, box = cityEl(), q = CITY.plots[d.ix];
  const dx = (d.cx - d.x0 + box.scrollLeft - d.sx) / scale, dy = (d.cy - d.y0) / scale;
  d.el.setAttribute('transform', `translate(${q.x - CITY.tile / 2 + dx} ${q.y - 170 * K + dy - 12}) scale(${K * 1.06})`);
  const to = nearest(q.x + dx, q.y + dy, d.ix);
  if (to !== d.over) {
    d.over = to;
    if (d.mark) d.mark.remove();
    d.mark = to >= 0 ? over('plot target', to, '<polygon class="hit" points="0,170 100,120 200,170 100,220"/>') : null;
    if (d.mark) $('homeScene').insertBefore(d.mark, d.el);
  }
}
const cityPoint = e => { const box = cityEl(), r = box.getBoundingClientRect(); return [(e.clientX - r.left + box.scrollLeft) / scale, (e.clientY - r.top) / scale]; };
function down(e) {
  // a touch whose end never arrived must not leave the town deaf to the next one
  if (ptr) { if (ptr.mode === 'drag' || e.timeStamp - ptr.t0 < 60) return; clearTimeout(ptr.timer); ptr = null; }
  cancelAnimationFrame(glide);
  const box = cityEl(), [x, y] = cityPoint(e);
  ptr = { t0: e.timeStamp, far: 0, id: e.pointerId, el: null, ix: plotAt(x, y), x0: e.clientX, y0: e.clientY, cx: e.clientX, cy: e.clientY, sx: box.scrollLeft, mode: '', over: -1, vx: 0, t: e.timeStamp };
  if (ptr.ix >= 0 && built(ptr.ix)) ptr.timer = setTimeout(hold, HOLD_MS);
  try { box.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
}
function move(e) {
  const d = ptr; if (!d || e.pointerId !== d.id) return;
  const box = cityEl(), dt = Math.max(1, e.timeStamp - d.t);
  d.vx = 0.7 * d.vx + 0.3 * (e.clientX - d.cx) / dt; d.t = e.timeStamp; d.cx = e.clientX; d.cy = e.clientY;
  d.far = Math.max(d.far, (d.cx - d.x0) ** 2 + (d.cy - d.y0) ** 2);
  if (!d.mode && d.far > 196) { clearTimeout(d.timer); d.mode = 'pan'; }
  if (d.mode === 'pan') { box.scrollLeft = d.sx - (d.cx - d.x0); moving(); cullSoon(); }
  else if (d.mode === 'drag') { e.preventDefault(); carry(); }
}
function up(e) {
  const d = ptr; if (!d || e.pointerId !== d.id) return;
  clearTimeout(d.timer); ptr = null;
  if (d.mode === 'drag') {
    for (const g of [d.el, d.ghost, d.mark]) if (g) g.remove();
    if (d.over >= 0) { popIx = d.over; swapLots(d.ix, d.over); }
    return;
  }
  // a quick touch that slipped a little is still a tap
  const slip = d.mode === 'pan' && d.far < 900 && e.timeStamp - d.t0 < 260 && e.type !== 'pointercancel';
  if (slip) cityEl().scrollLeft = d.sx;
  if (d.mode === 'pan' && !slip) {
    // let the street coast a little
    const box = cityEl(); let v = e.timeStamp - d.t > 80 ? 0 : d.vx * 16, last = 0;
    const coast = t => { if (ptr || Math.abs(v) < 0.4) return; box.scrollLeft -= v; v *= 0.94; moving(); if (t - last > 60) { last = t; cull(); } glide = requestAnimationFrame(coast); };
    glide = requestAnimationFrame(coast);
    return;
  }
  if (e.type === 'pointercancel') return;
  const box = cityEl(), r = box.getBoundingClientRect(), x = (e.clientX - r.left + box.scrollLeft) / scale, y = (e.clientY - r.top) / scale;
  // the one who waits with a question stands in front of the building, and a tap on them or their bubble is for them
  if (S.caseNow && S.caseAt >= 0 && CASE[S.caseNow]) { const q = CITY.plots[S.caseAt], ax = q.x + 50 * K, ay = q.y - 20 * K; if (Math.abs(x - ax) < 42 * K && Math.abs(y - ay) < 60 * K) return where(true, -1, CASE[S.caseNow]); }
  if (d.ix > -2) return open(d.ix);
  // not a plot: perhaps one of London's own blocks
  const sh = CITY.ship; if (sh && hasShip() && Math.abs(x - sh.x) < CITY.tile * 0.9 && Math.abs(y - sh.y) < CITY.tile * 0.5) return openBuilding(sh.pillar, sh.level);
  let best = null, bd = 1;
  for (const f of CITY.fixed || []) { const q = Math.abs(x - f.x) / (CITY.tile * 1.08) + Math.abs(y - (f.y - 22)) / (CITY.tile * 0.7); if (q < bd) { bd = q; best = f; } }
  if (best) return openFixed(best);
  // a touch that lands on a road or a garden beside something still opens the nearest thing
  let near = -2, nd = 1.7;
  CITY.plots.forEach((q, i) => { const k = Math.abs(x - q.x) / (CITY.tile / 2) + Math.abs(y - (q.y - (S.lots[i] ? 14 : 0))) / (CITY.tile / 4); if (k < nd) { nd = k; near = i; } });
  for (const f of CITY.fixed || []) { const q = 1.2 * (Math.abs(x - f.x) / (CITY.tile * 1.08) + Math.abs(y - (f.y - 22)) / (CITY.tile * 0.7)); if (q < nd) { nd = q; best = f; near = -2; } }
  if (near >= 0) open(near); else if (best) openFixed(best);
}

/* ---------- tap her: she steps forward and offers what to do next ---------- */
const WMARK = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const WHERE = [
  ['jog', 'Go jogging', 'along the river', ICON.jog],
  ['counter', 'Do pharmacy', 'a shift at the counter', WMARK('<rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-38 12 12)"/><path d="M9.300 8.400l5.400 7.200"/>')],
  ['wardrobe', 'Check wardrobe', 'what she owns', WMARK('<path d="M12 8.500V7a2 2 0 1 0-2-2"/><path d="M12 8.500L3.500 15a1 1 0 0 0 .600 1.800h15.800a1 1 0 0 0 .600-1.800z"/>')],
  ['shops', 'Go shopping', 'four shops on Oxford Street', WMARK('<path d="M5 8.500h14l-1 11.500H6z"/><path d="M9 8.500V7a3 3 0 0 1 6 0v1.500"/>')],
];
let offWhere = null, opens = 0, whereAt = 0; // whereAt: when the menu opened; the touch that opened it must not also press what appears under it
const justOpened = () => performance.now() - whereAt < 400;
// She steps forward, or back: her box changes at once, and she glides from the one to the other.
let herLayer = null;
function step(show, still) {
  const scr = $('scr-home');
  if (still || reducedMotion()) { scr.classList.toggle('where', show); return; }
  const layer = herLayer ||= Object.assign(document.createElement('div'), { className: 'herlayer' });
  if (!layer.isConnected) scr.insertBefore(layer, $('homeSay'));
  const up = ochaLift(layer, true); scr.classList.toggle('where', show);
  if (up) ochaLand(show ? 460 : 380);
}
function where(show = !$('scr-home').classList.contains('where'), lotIx = -1, ask = null, still = false) {
  const scr = $('scr-home'), el = $('homeWhere');
  if (show === scr.classList.contains('where')) return;
  step(show, still); el.hidden = !show;
  if (!show) { if (offWhere) { offWhere(); offWhere = null; } el.innerHTML = ''; el.classList.remove('invest', 'ask'); return; }
  const invest = lotIx >= 0; el.classList.toggle('invest', invest); el.classList.toggle('ask', !!ask); whereAt = performance.now();
  // once in a while the pharmacy sounds worse than it is
  const egg = !invest && !ask && ++opens > 1 && Math.random() < 0.16;
  el.innerHTML = ask ? caseMenu(ask) : invest ? investMenu(lotIx) : WHERE.map(([go, name, sub, art], i) => `<button role="menuitem" data-go="${go}" ${egg && go === 'counter' ? 'data-egg="1"' : ''} style="--i:${i}"><i>${art}</i><span><b>${egg && go === 'counter' ? 'Do drugs' : name}</b><em>${egg && go === 'counter' ? 'the legal kind, behind a counter' : sub}</em></span></button>`).join('');
  hush(false); clearTimeout(lineTimer);
  if (!ochaTap()) ochaSay(invest || ask ? 'think' : egg ? 'wink' : 'smile');
  sfx('tap');
  offWhere = onBack(() => { offWhere = null; where(false); });
}
function choose(go, egg) {
  if (egg) toast('Dispensing them, she means. Strictly on prescription.', 2600);
  if (offWhere) { offWhere(); offWhere = null; }
  $('homeWhere').hidden = true; // she stays forward while the page changes; hide() puts her back
  if (go === 'wardrobe') nav('mansion', 'wardrobe'); else nav(go);
}

function render() { top(); scene(); }

export function initHome(navigate) {
  nav = navigate;
  $('scr-home').innerHTML = `
    <div class="city" id="homeCity"><div class="town" id="homeTown" role="img" aria-label="The Cornelieur Quarter"><div class="townlayer" id="townGround"></div><svg id="homeLife" class="lifesvg" preserveAspectRatio="none"></svg><div class="townlayer" id="townObjects"></div><svg id="homeScene" class="scene" preserveAspectRatio="none"></svg></div></div>
    <div class="citygrade" aria-hidden="true"></div>
    <div class="hometop" id="homeTop"></div>
    <div class="homeveil" id="homeVeil" aria-hidden="true"></div>
    <div class="homeocha" id="homeOcha" role="button" aria-label="Ocha. Tap to choose where she goes."></div>
    <div class="homesay" id="homeSay" aria-live="polite" role="button" aria-label="Tap for another word"></div>
    <div class="wheremenu" id="homeWhere" role="menu" aria-label="Where to?" hidden></div>
    <button class="askpill" id="homeAsk" hidden><i aria-hidden="true">?</i><span>A question waits</span></button>
    <button class="wherehint" id="homeHint" aria-label="Where to? Choose what she does next"><i aria-hidden="true">${PILLS}</i><span>Where to?</span></button>`;
  const box = $('homeCity');
  box.addEventListener('pointerdown', down); box.addEventListener('pointermove', move);
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  box.addEventListener('contextmenu', e => e.preventDefault());
  box.addEventListener('wheel', e => { box.scrollLeft += e.deltaY + e.deltaX; cullSoon(); e.preventDefault(); }, { passive: false });
  $('homeTop').addEventListener('click', e => {
    const c = e.target.closest('[data-pillar]');
    if (c) openPillar(c.dataset.pillar);
    else if (e.target.closest('#homeTitle')) nav('mansion', 'titles');
  });
  $('homeOcha').onclick = () => where();
  $('homeHint').onclick = () => where();
  $('homeAsk').onclick = goToAsker;
  $('homeVeil').onclick = () => { if (!justOpened()) where(false); };
  $('homeWhere').addEventListener('click', e => {
    if (justOpened()) return;
    const b = e.target.closest('[data-go]'); if (b) return choose(b.dataset.go, b.dataset.egg);
    const an = e.target.closest('[data-answer]'); if (an) { const c = CASE[S.caseNow], at = (S.lots[S.caseAt] || '').split(':')[0]; where(false); if (c) { answerCase(c, +an.dataset.answer, at); askers(); top(); } return; }
    const inv = e.target.closest('[data-build]'); if (!inv) return;
    const id = inv.dataset.build, lv = S.levels[id] || 0, cost = levelCost(id, lv);
    if (S.coins < cost) return toast(`${PILLAR[id].short} level ${lv + 1} is ${gbp(cost)}. ${gbp(cost - S.coins)} more to go.`, 2600);
    where(false); buy(id, +inv.dataset.lot);
  });
  $('homeSay').onclick = e => { if (e.target.closest('#homeSayX')) return hush(true); quiet = 0; say(pickLine()); };
  window.addEventListener('resize', () => { if ($('scr-home').classList.contains('on')) scene(); else drawn = null; });
  on(what => {
    if (what === 'tick') return;
    if (!$('scr-home').classList.contains('on')) return;
    if (what === 'gain' || what === 'patch' || what === 'focus') { purse(); return; }
    top(); sync();
  });
  // Back from the background, or from another page: no part of the town may be missing.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && bake && $('scr-home').classList.contains('on')) bake.check(); });
  let lastSeen = 0;
  return {
    show(why) {
      top(); if (drawn && scale === (cityEl().clientHeight || 844) / CITY.h) sync(); else scene();
      cull(); bake.check();
      showOcha($('homeOcha'), { scene: 'home' });
      const back = Date.now() - lastSeen > 30 * 60e3; lastSeen = Date.now();
      // she waits for a sheet to close before she speaks
      const hello = () => { if (!$('scr-home').classList.contains('on')) return; if ($('scrim').classList.contains('on')) return void setTimeout(hello, 700); say(pickLine(why || (back ? 'back' : undefined))); };
      hello();
      // a title she has not been told about yet
      const got = titlesEarned(S.levels);
      if (got.length > (S.titles || 0)) announce(got[got.length - 1], got.length);
    },
    hide() { clearTimeout(lineTimer); clearTimeout(hideTimer); where(false, -1, null, true); },
    announce: () => { const got = titlesEarned(S.levels); if (got.length > (S.titles || 0)) announce(got[got.length - 1], got.length); },
  };
}

function announce(t, n) {
  patch({ titles: n });
  const nx = nextTitle(S.levels);
  const el = sheet(`<div class="titlecard">${ICON.star}<span class="eyebrow">A new title</span><h2>${esc(t.name)}</h2><p>${esc(t.meaning)}</p></div>
    ${nx ? `<p class="muted center">Next: ${esc(nx.name)}, at ${nx.at} levels.</p>` : ''}
    <div class="row"><button class="btn ghost" id="tSee" style="flex:1">See her titles</button><button class="btn" id="tOk" style="flex:1">Lovely</button></div>`);
  el.querySelector('#tOk').onclick = closeSheet;
  el.querySelector('#tSee').onclick = () => { closeSheet(); nav('mansion', 'titles'); };
  ochaSay('cheer');
}
