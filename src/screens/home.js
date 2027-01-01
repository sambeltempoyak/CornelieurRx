// Home: the Cornelieur Quarter. A wide city that scrolls left to right, with a
// fixed plan of streets and 120 plots around her house. Every level of every
// pillar is its own building: she taps an empty plot and chooses what to build
// there, and a long press moves a building to another plot. The eight measures
// stay on top, and Ocha and the two ways to play stay at the bottom.
import { wide } from '../ui/device.js';
import { PAPERS, HISTORY } from '../content/paper-links.js';
import { S, on, upgrade, swapLots, newTitles, toldTitles, MANSION, LOTS } from '../core/store.js';
import { PILLARS, PILLAR, MAX_LEVEL, TOTAL_LEVELS } from '../content/pillars.js';
import { LINES } from '../content/lines.js';
import { levelCost, stagesBuilt, titleOf, nextTitle, backdropStage, mansionStage } from '../sim/campus.js';
import { gbp, folk } from '../sim/economy.js';
import { buildingSvg, mansionSvg } from '../ui/buildings/index.js';
import { CITY, cityBase, cityItems, lot as lotSvg } from '../ui/buildings/art.js';
import { showOcha, ochaSay, ochaTalk, ochaTap, ochaLift, ochaLand, ochaCanGive } from '../ui/ocha.js';
import { flowing } from '../ui/flow.js';
import { HONOURS } from '../content/honours.js';
import { $, esc, sheet, closeSheet, reducedMotion } from '../ui/dom.js';
import { ICON } from '../ui/icons.js';
import { streetLife } from '../ui/street-life.js';
import { postDue, openPost } from './keepsakes.js';
import { warmRoom } from './wardrobe.js';
import { plushHers, fetchPlushies } from './plushies.js';
import { SYMBOL, TAG, buildingCard, sources } from '../ui/building-words.js';
import { openSpot, closeSpot, spotted } from '../ui/spot.js';
import { openStory } from '../ui/building-story.js';
import { reading, reread, openBooks, tellPurses } from '../ui/books.js';
import { townBake } from '../ui/town-bake.js';
import { sfx, soundButton } from '../ui/sound.js';
import { fullButton } from '../ui/fullscreen.js';
import { qualityButton } from '../ui/quality.js';
import { onBack } from '../ui/back.js';
import { toast } from '../ui/dom.js';
import { CASE, WHO, caseDue, drawCase, answerCase } from './committee.js';
import { GAME_MARK } from '../ui/games-art.js';
import { warmGames } from './games.js';
import { onWake } from '../ui/wake.js';
import { later, whenShown } from '../ui/rest.js';

// The two ways to play. Three looks are kept so one can be chosen by eye:
// capsule (one medicine capsule, two halves), signs (enamel street plates),
// macaron (two shells and a filling). ?look=signs tries one.
const LOOK = (() => { try { const q = new URLSearchParams(location.search).get('look'); if (q) localStorage.setItem('crx-look', q); return localStorage.getItem('crx-look') || 'capsule'; } catch (e) { return 'capsule'; } })();
const PILLS = '<svg viewBox="0 0 32 32"><g transform="rotate(-38 16 16)"><rect x="4" y="10.500" width="24" height="11" rx="5.500" fill="#fff" opacity=".95"/><path d="M16 10.500h6.500a5.500 5.500 0 0 1 0 11H16z" fill="currentColor" opacity=".55"/><rect x="7" y="12.500" width="8" height="2.200" rx="1.100" fill="#fff"/></g></svg>';
const HOLD_MS = 380;       // long press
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
const plotObj = ix => { const q = CITY.plots[ix]; return { x: q.x, r: 70, y: q.y, is: ix, svg: `<g transform="${place(q)}">${art(ix)}</g>` }; };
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
  const sv = $('homeScene'); if (!sv) return; sv.querySelectorAll('.asker').forEach(e => e.remove()); $('homeTown').querySelectorAll('.askmark').forEach(e => e.remove());
  const c = plantCase(), pill = $('homeAsk'); if (pill) pill.hidden = !c; $('homePost').hidden = !postDue();
  if (!c) return;
  over('asker', S.caseAt, `<ellipse cx="150" cy="204" rx="15" ry="5" fill="rgba(60,30,90,.35)"/><path d="M142 204l2-26h12l2 26z" fill="#7654BE"/><path d="M140 180q10-12 20 0l-2 14h-16z" fill="#C24A78"/><circle cx="150" cy="166" r="8.500" fill="#F3C9A8"/><path d="M141.500 164q8-12 17 0q-8-5-17 0z" fill="#4A3A5C"/>`);
  // her question mark bobs on a layer of its own: inside the town's drawing every hop had the whole drawing made anew (docs/speed.md)
  const q = CITY.plots[S.caseAt], b = document.createElement('div'), px = n => `${(n * scale).toFixed(1)}px`; b.className = 'askmark'; b.setAttribute('aria-hidden', 'true');
  Object.assign(b.style, { left: px(q.x - CITY.tile / 2 + 108 * K), top: px(q.y - 170 * K + 82 * K), width: px(84 * K), height: px(66 * K) });
  b.innerHTML = `<svg viewBox="108 82 84 66"><path d="M150 146l-7-10h-9a7 7 0 0 1-7-7v-22a7 7 0 0 1 7-7h32a7 7 0 0 1 7 7v22a7 7 0 0 1-7 7h-9z" fill="#FFF6EE" stroke="#C24A78" stroke-width="3"/><text x="150" y="128" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="28" fill="#C24A78">?</text></svg>`; $('homeTown').appendChild(b);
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
const look = () => `${backdropStage(S.levels)}.${mansionStage(S.levels, S.known)}.${opened()}.${hasShip() ? 1 : 0}`;
function scene() {
  const box = cityEl(), town = $('homeTown'); if (!box) return;
  const keep = box.scrollLeft / (scale || 1);
  scale = (box.clientHeight || 844) / CITY.h;
  town.style.width = `${Math.round(CITY.w * scale)}px`; town.style.height = `${Math.round(CITY.h * scale)}px`;
  for (const id of ['homeScene', 'homeLife']) $(id).setAttribute('viewBox', `0 0 ${CITY.w} ${CITY.h}`);
  const stage = backdropStage(S.levels), m = CITY.mansion, n = stagesBuilt(S.levels);
  objs = [
    ...CITY.plots.map((q, ix) => plotObj(ix)),
    { x: m.x, r: 130, y: m.y, is: 'house', svg: `<g transform="${place(m, m.scale || 1)}">${mansionSvg(mansionStage(S.levels, S.known))}</g>` },
    ...cityItems(stage, n, { ship: (S.levels.clinical || 0) >= 1 }).map(it => ({ x: it.x, r: it.r || 0, y: it.y, is: it.is, svg: it.svg })),
  ];
  if (!bake) bake = townBake({ ground: $('townGround'), objects: $('townObjects'), soft: $('townSoft'), W: CITY.w, H: CITY.h });
  box.scrollLeft = seen ? keep * scale : m.x * scale - box.clientWidth / 2;
  seen = true;
  cull();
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
function cull() { const box = cityEl(); if (box && bake) bake.look((box.scrollLeft + box.clientWidth / 2) / scale, box.clientWidth / 2 / scale); }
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
const hidden = (q, box) => !wide() && q.y * scale > box.clientHeight * 0.5;
function centreOn(ix) {
  const box = cityEl(), q = ix < 0 ? CITY.mansion : CITY.plots[ix], aim = hidden(q, box) ? 0.82 : 0.5;
  const to = Math.max(0, Math.min(box.scrollWidth - box.clientWidth, q.x * scale - box.clientWidth * aim));
  const sx = q.x * scale - box.scrollLeft, clear = sx > box.clientWidth * (hidden(q, box) ? 0.7 : wide() ? 0.26 : 0.12) && sx < box.clientWidth * 0.92;
  if (clear) return;
  cancelAnimationFrame(glide);
  const from = box.scrollLeft, t0 = performance.now();
  const step = t => { const u = Math.min(1, (t - t0) / 450), e = 1 - (1 - u) ** 3; box.scrollLeft = from + (to - from) * e; moving(); cull(); if (u < 1) glide = requestAnimationFrame(step); };
  glide = requestAnimationFrame(step);
}

/* ---------- the top: her title, the two purses and her popularity, eight measures ---------- */
function top() {
  const built = stagesBuilt(S.levels), t = titleOf(S.levels, S.known);
  const C = 2 * Math.PI * 17;
  $('homeTop').innerHTML = `<div class="homebar"><button class="hometitle" id="homeTitle" aria-label="Her titles"><small>The Cornelieur Quarter · ${built}/${TOTAL_LEVELS}</small><b>${esc(t ? t.name : 'Pharmacist with plans')}</b></button>
    <span class="homeright" id="homeRight"></span></div>
  <div class="homebooks" id="homeBooks">${reading()}</div>
  <div class="rings">${PILLARS.map((p, i) => {
    const lv = S.levels[p.id] || 0, f = lv ? Math.max(0.06, lv / MAX_LEVEL) : 0;
    return `<button class="ring" data-pillar="${p.id}" aria-label="${esc(p.measure.name)}: level ${lv} of ${MAX_LEVEL}"><svg viewBox="0 0 44 44" aria-hidden="true"><defs><linearGradient id="rg${i}" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#8E72D2"/><stop offset=".55" stop-color="#EE7FA0"/><stop offset="1" stop-color="#F6A27A"/></linearGradient></defs>
      <circle cx="22" cy="22" r="17" fill="rgba(255,252,250,.92)" stroke="rgba(120,90,160,.2)" stroke-width="4"/>${f ? `<circle cx="22" cy="22" r="17" fill="none" stroke="url(#rg${i})" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(C * f).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 22 22)"/>` : ''}
      <g transform="translate(12.400 12.400) scale(.8)" fill="none" stroke="#5A4470" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${SYMBOL[p.id] || ''}</g>
      <circle cx="35" cy="35" r="8" fill="url(#rg${i})" stroke="#fff" stroke-width="1.500"/><text x="35" y="38.400" text-anchor="middle" font-size="${lv > 9 ? 8.5 : 9.5}" font-weight="700" fill="#fff">${lv}</text></svg><span>${esc(TAG[p.id] || p.short)}</span></button>`;
  }).join('')}</div>`;
  const right = $('homeRight'); right.appendChild(qualityButton()); right.appendChild(sndBtn || (sndBtn = soundButton())); right.appendChild(fullButton());
}
const purse = () => reread($('homeBooks'));

/* ---------- a building from close by, and an empty plot ---------- */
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
// A building, a landmark or the ship from close by: the town moves in on it and she tells about it (ui/spot.js).
function spot(at, card) {
  if (spotted()) return;
  where(false); hush(false); clearTimeout(lineTimer); cancelAnimationFrame(glide); sfx('tap');
  openSpot(at, card, { scale, look: x => bake.look(x), shot: bake.shot, step: (on, still) => { herBox(c => c.toggle('spot', on), still, 520); if (on) ochaSay('smile'); }, story: entry => openStory(entry, () => { const b = document.querySelector('.sp-read'); if (b) b.focus({ preventScroll: true }); }), ledger: entry => nav('ledger', entry) });
}
// Her building number n of a part of her work: on its plot, or the one that lies in the river.
function openBuilding(id, n, afloat) {
  const ix = S.lots.indexOf(`${id}:${n}`), sh = CITY.ship, q = ix >= 0 && !afloat ? CITY.plots[ix] : sh.pillar === id && sh.level === n && hasShip() ? sh : null;
  if (q) spot(q === sh ? { x: q.x, y: q.y + 6, r: 62, h: 84 } : { x: q.x, y: q.y + 26, r: 76, h: 124 }, buildingCard(id, n));
}
// London's own blocks: a landmark, a royal park or a Victorian street that opens as she builds. Its card has three
// pages (content/city-stories.js): the story of the place, one story that ties it to medicines, and whether it is worth a visit.
const KIND = { landmark: 'London landmark', park: 'Royal park', street: 'Victorian street' };
let told = null;
const cityStories = () => told ||= import('../content/city-stories.js').then(m => m.CITY_STORIES).catch(() => { told = null; return {}; });
async function openFixed(f) {
  const pages = (await cityStories())[f.id] || [['', f.note || '']];
  if (!$('scr-home').classList.contains('on')) return;
  spot({ x: f.x, y: f.y + (f.bridge ? 0 : 40), r: 136, h: f.kind === 'park' ? 130 : 170, deep: f.bridge && 0.4 }, { over: KIND[f.kind] || 'London', name: f.name,
    pages: pages.map(([title, text, ...from], i) => [title, `<p>${esc(text)}</p>${from.length ? `<p class="sp-src">${sources(from)}</p>` : ''}${i ? '' : `<p class="sp-when">It joined the Quarter when ${f.at} of her buildings stood.</p>`}`]) });
}
// From the ledger to the town: the street stands at the building already, and she walks up to it once the page is there.
function comeTo(id, n) {
  const ix = S.lots.indexOf(`${id}:${n}`), q = ix >= 0 ? CITY.plots[ix] : CITY.ship, box = cityEl();
  box.scrollLeft = q.x * scale - box.clientWidth / 2; cull();
  const then = () => setTimeout(() => { if ($('scr-home').classList.contains('on')) openBuilding(id, n); }, 180);
  if (document.body.dataset.flow) window.addEventListener('crx-flow', then, { once: true }); else then();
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
  return `<p class="whereask">${ASKS[Math.floor(Math.random() * ASKS.length)]}${canAny() ? '' : '<small>The Foundation cannot pay for one yet. Every shift brings it closer.</small>'}</p>${sym}`;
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
  lineTimer = setTimeout(() => { if (document.hidden) return whenShown(() => hush(false)); if ($('scr-home').classList.contains('on')) say(pickLine()); }, idleGap());      // she does not talk to an empty room: her pause starts anew when the game is back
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
// A tap opens what the finger is on, and only what stands there: her building, her house, one of London's own, the
// ship. An empty plot asks what to build. A landmark still to come, a small park or a road opens nothing.
function open(is, cx, cy) {
  if (is === 'house') return where(true);   // her house: she says which of her rooms
  if (is === 'ship') return openBuilding(CITY.ship.pillar, CITY.ship.level, true);
  if (typeof is === 'number') { const b = built(is); return b ? openBuilding(b.id, b.n) : openLot(is); }
  const f = is && CITY.fixed.find(x => x.id === is);
  if (f) openFixed(f); else ripple(cx, cy);
}
// The touch was felt, there is just nothing here yet.
function ripple(cx, cy) {
  if (reducedMotion()) return;
  const town = $('homeTown'), r = town.getBoundingClientRect(), el = document.createElement('i');
  el.className = 'townripple'; el.style.left = cx - r.left + 'px'; el.style.top = cy - r.top + 'px'; town.appendChild(el);
  el.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: .9 }, { transform: 'translate(-50%,-50%) scale(1)', opacity: 0 }], { duration: 420, easing: 'ease-out' }).onfinish = () => el.remove();
}
// What is under a point of the screen. The town on screen is a set of pictures, so the drawings that reach this point
// are put back for a moment, unseen, and the browser says which of them is on top there, to the pixel.
// Shadows do not count. Beside a drawing its own plot still answers, then whatever is within a finger's width.
const REACH = [9, 17];
function thingAt(cx, cy) {
  const box = cityEl(), r = box.getBoundingClientRect(), x = (cx - r.left + box.scrollLeft) / scale, y = (cy - r.top) / scale, pad = REACH[1] / scale;
  const near = objs.map((o, i) => [o, i]).filter(([o]) => Math.abs(o.x - x) < o.r + 40 + pad && (o.y >= 90000 ? y > CITY.h * 0.78 : o.y > y - 90 - pad && o.y < y + 270)).sort((a, b) => a[0].y - b[0].y);
  const sv = document.createElementNS(NS, 'svg');
  sv.setAttribute('viewBox', `0 0 ${CITY.w} ${CITY.h}`); sv.setAttribute('preserveAspectRatio', 'none');
  sv.style.cssText = 'opacity:0;pointer-events:visiblePainted';
  sv.innerHTML = near.map(([o, i]) => `<g data-ob="${i}">${o.svg}</g>`).join('');
  $('homeTown').appendChild(sv);
  const faint = el => { let o = 1; for (let e = el; e && e !== sv; e = e.parentNode) o *= +(e.getAttribute('opacity') ?? 1); return o < 0.5; };
  const painted = (px, py) => { for (const el of document.elementsFromPoint(px, py)) if (el !== sv && sv.contains(el) && !faint(el)) return objs[+el.closest('[data-ob]').dataset.ob]; return null; };
  const ground = () => {
    for (let i = 0; i < CITY.plots.length; i++) { const q = CITY.plots[i]; if (Math.abs(x - q.x) / (CITY.tile / 2) + Math.abs(y - q.y) / (CITY.tile / 4) <= 1) return i; }
    const m = CITY.mansion, on = (q, f) => Math.abs(x - q.x) / (CITY.tile * f) + Math.abs(y - q.y) / (CITY.tile / 2 * f) <= 1;
    if (on(m, 1)) return 'house';
    const f = CITY.fixed.find(q => !q.bridge && q.at <= stagesBuilt(S.levels) && on(q, 1)); return f ? f.id : undefined;
  };
  try {
    const hit = painted(cx, cy); if (hit && hit.is !== undefined) return hit.is;
    const g = ground(); if (g !== undefined) return g;
    for (const d of REACH) for (let k = 0; k < 8; k++) { const o = painted(cx + d * Math.cos(k * Math.PI / 4), cy + d * Math.sin(k * Math.PI / 4)); if (o && o.is !== undefined) return o.is; }
    return undefined;
  } finally { sv.remove(); }
}
function nearest(x, y, not) {
  let best = -1, bd = (CITY.tile * 0.62) ** 2;
  CITY.plots.forEach((q, i) => { if (i === not) return; const d = (q.x - x) ** 2 + ((q.y - y) * 2) ** 2; if (d < bd) { bd = d; best = i; } });
  return best;
}
function hold() {
  const d = ptr; if (!d || d.mode) return;
  const is = thingAt(d.cx, d.cy); if (typeof is !== 'number' || !built(is)) return;
  d.ix = is; d.mode = 'drag';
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
function down(e) {
  // a touch whose end never arrived must not leave the town deaf to the next one
  if (ptr) { if (ptr.mode === 'drag' || e.timeStamp - ptr.t0 < 60) return; clearTimeout(ptr.timer); ptr = null; }
  cancelAnimationFrame(glide);
  const box = cityEl();
  ptr = { t0: e.timeStamp, far: 0, id: e.pointerId, el: null, ix: -1, x0: e.clientX, y0: e.clientY, cx: e.clientX, cy: e.clientY, sx: box.scrollLeft, mode: '', over: -1, vx: 0, t: e.timeStamp };
  ptr.timer = setTimeout(hold, HOLD_MS);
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
    const coast = t => { if (ptr || Math.abs(v) < 0.4) return cull(); box.scrollLeft -= v; v *= 0.94; moving(); if (t - last > 60) { last = t; cull(); } glide = requestAnimationFrame(coast); };
    glide = requestAnimationFrame(coast);
    return;
  }
  if (e.type === 'pointercancel') return;
  // where the finger came down is where it aimed
  const box = cityEl(), r = box.getBoundingClientRect(), x = (d.x0 - r.left + box.scrollLeft) / scale, y = (d.y0 - r.top) / scale;
  // the one who waits with a question stands in front of the building, and a tap on them or their bubble is for them
  if (S.caseNow && S.caseAt >= 0 && CASE[S.caseNow]) { const q = CITY.plots[S.caseAt], ax = q.x + 50 * K, ay = q.y - 20 * K; if (Math.abs(x - ax) < 32 * K && Math.abs(y - ay) < 62 * K) return where(true, -1, CASE[S.caseNow]); }
  open(thingAt(d.x0, d.y0), d.x0, d.y0);
}

/* ---------- tap her: she steps forward and offers what to do next ---------- */
const WMARK = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
// Where she can go: a symbol and one word each, in a ring round her head.
const WHERE = [
  ['counter', 'Pharmacy', WMARK('<rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-38 12 12)"/><path d="M9.300 8.400l5.400 7.200"/>')],
  ['jog', 'Jogging', ICON.jog],
  ['games', 'Games', GAME_MARK.games],
  ['shops', 'Shopping', WMARK('<path d="M5 8.500h14l-1 11.500H6z"/><path d="M9 8.500V7a3 3 0 0 1 6 0v1.500"/>')],
  ['wardrobe', 'Wardrobe', WMARK('<path d="M12 8.500V7a2 2 0 1 0-2-2"/><path d="M12 8.500L3.500 15a1 1 0 0 0 .600 1.800h15.800a1 1 0 0 0 .600-1.800z"/>')],
  ['mansion', 'Journal', WMARK('<path d="M6.500 3.500h11a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1h-11a1.500 1.500 0 0 1-1.500-1.500V5a1.500 1.500 0 0 1 1.500-1.500z"/><path d="M8.500 3.500v17"/><path d="M13.500 8l1 2.100 2.200.300-1.600 1.600.400 2.200-2-1.100-2 1.100.400-2.200-1.600-1.600 2.200-.300z"/>')],
];
// Games opens into its three: the ring makes room for them, and the phone's back button brings the ring again.
const PLAY = [['games', 'Tatami', GAME_MARK.tatami, 'tatami'], ['games', 'Sudoku', GAME_MARK.sudoku, 'sudoku'], ['games', 'Fillomino', GAME_MARK.fillomino, 'fillomino']];
// her window seat: offered only once there is a soft toy on it
const SEAT = ['plushies', 'Plushies', WMARK('<circle cx="6.800" cy="6.800" r="2.700"/><circle cx="17.200" cy="6.800" r="2.700"/><path d="M12 5.200a7.300 7.300 0 1 0 0 14.600 7.300 7.300 0 0 0 0-14.600z"/><path d="M9.500 11.300v.1M14.500 11.300v.1M10.300 14.800q1.700 1.500 3.400 0"/>')];
const places = () => (plushHers().length ? [...WHERE, SEAT] : WHERE);
const COUNT = ['six', 'seven'];   // how the ring is spread, by how many stand in it (styles/polish.css, styles/games.css)
const ring = (list, egg) => list.map(([go, name, art, arg], i) => { const fun = egg && go === 'counter'; return `<button role="menuitem" data-go="${go}" ${arg ? `data-arg="${arg}"` : ''} ${fun ? 'data-egg="1"' : ''} style="--i:${i}"><span class="bob"><i>${art}</i><b>${fun ? 'Drugs' : name}</b></span></button>`; }).join('');
let offWhere = null, offPair = null, opens = 0, whereAt = 0; // whereAt: when the menu opened; the touch that opened it must not also press what appears under it
const justOpened = () => performance.now() - whereAt < 400;
// Her box on the page changes at once, and she glides from the one to the other.
let herLayer = null;
function herBox(change, still, ms) {
  const scr = $('scr-home');
  if (still || reducedMotion()) return change(scr.classList);
  const layer = herLayer ||= Object.assign(document.createElement('div'), { className: 'herlayer' });
  if (!layer.isConnected) scr.insertBefore(layer, $('homeSay'));
  const up = ochaLift(layer, true); change(scr.classList);
  if (up) ochaLand(ms);
}
const step = (show, still, pie) => herBox(c => { c.toggle('where', show); c.toggle('mid', !!pie); }, still, show ? 460 : 380);
function where(show = !$('scr-home').classList.contains('where'), lotIx = -1, ask = null, still = false) {
  const scr = $('scr-home'), el = $('homeWhere');
  if (show === scr.classList.contains('where')) return;
  const pie = show && lotIx < 0 && !ask; step(show, still, pie); el.hidden = !show;
  if (!show) { for (const off of [offPair, offWhere]) if (off) off(); offPair = offWhere = null; el.innerHTML = ''; el.classList.remove('invest', 'ask', 'pie', ...COUNT, 'pair'); return; }
  const invest = lotIx >= 0; el.classList.toggle('invest', invest); el.classList.toggle('ask', !!ask); if (pie) { el.classList.add('pie', COUNT[places().length - 6]); warmRoom(); if (plushHers().length) fetchPlushies(); } whereAt = performance.now();
  // once in a while the pharmacy sounds worse than it is
  const egg = !invest && !ask && ++opens > 1 && Math.random() < 0.16;
  el.innerHTML = ask ? caseMenu(ask) : invest ? investMenu(lotIx) : ring(places(), egg);
  hush(false); clearTimeout(lineTimer);
  if (!ochaTap()) ochaSay(invest || ask ? 'think' : egg ? 'wink' : 'smile');
  sfx('tap');
  offWhere = onBack(() => { offWhere = null; where(false); });
}
// The three games take the ring's place, or give it back.
function pair(show) {
  const el = $('homeWhere'); if (show === el.classList.contains('pair')) return;
  if (offPair) { offPair(); offPair = null; }
  el.classList.remove(...COUNT); el.classList.toggle('pair', show); if (!show) el.classList.add(COUNT[places().length - 6]);
  el.innerHTML = ring(show ? PLAY : places()); whereAt = performance.now(); sfx('tap');
  if (show) { offPair = onBack(() => { offPair = null; pair(false); }); warmGames(); }
}
function choose(go, egg, arg) {
  if (go === 'games' && !arg) return pair(true);
  if (egg) toast('Dispensing them, she means. Strictly on prescription.', 2600);
  for (const off of [offPair, offWhere]) if (off) off(); offPair = offWhere = null;
  $('homeWhere').hidden = true; // she stays forward while the page changes; hide() puts her back
  nav(go, arg);
}

function render() { top(); scene(); }

export function initHome(navigate) {
  nav = navigate;
  $('scr-home').innerHTML = `
    <div class="city" id="homeCity"><div class="town" id="homeTown" role="img" aria-label="The Cornelieur Quarter"><canvas class="townsoft" id="townSoft" width="0" height="0"></canvas><div class="townlayer" id="townGround"></div><svg id="homeLife" class="lifesvg" preserveAspectRatio="none"></svg><div class="townlayer" id="townObjects"></div><svg id="homeScene" class="scene" preserveAspectRatio="none"></svg></div></div>
    <div class="citygrade" aria-hidden="true"></div>
    <div class="hometop" id="homeTop"></div>
    <div class="homeveil" id="homeVeil" aria-hidden="true"></div>
    <div class="homeocha" id="homeOcha" role="button" aria-label="Ocha. Tap to choose where she goes."></div>
    <div class="homesay" id="homeSay" aria-live="polite" role="button" aria-label="Tap for another word"></div>
    <div class="homespot" id="homeSpot" hidden></div>
    <div class="wheremenu" id="homeWhere" role="menu" aria-label="Where to?" hidden></div>
    <button class="askpill" id="homeAsk" hidden><i aria-hidden="true">?</i><span>A question waits</span></button>
    <button class="askpill post" id="homePost" hidden><i aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M6 10h20v13H6z" fill="#FFF8EE"/><path d="M6 10l10 8 10-8" fill="none" stroke="#B8567A" stroke-width="2" stroke-linejoin="round"/></svg></i><span>The morning post</span></button>
    <button class="wherehint" id="homeHint" aria-label="Where to? Choose what she does next"><i aria-hidden="true">${PILLS}</i><span>Where to?</span></button>`;
  const box = $('homeCity');
  box.addEventListener('pointerdown', down); box.addEventListener('pointermove', move);
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  box.addEventListener('contextmenu', e => e.preventDefault());
  box.addEventListener('wheel', e => { box.scrollLeft += e.deltaY + e.deltaX; cullSoon(); e.preventDefault(); }, { passive: false });
  $('homeTop').addEventListener('click', e => {
    const c = e.target.closest('[data-pillar]');
    if (c) nav('ledger', c.dataset.pillar);
    else if (e.target.closest('#homeTitle')) nav('mansion', 'titles');
    else if (e.target.closest('[data-books]')) openBooks(e.target.closest('[data-books]').dataset.books, { titles: () => nav('mansion', 'titles') });
  });
  $('homeOcha').onclick = () => where();
  $('homeHint').onclick = () => where();
  $('homeAsk').onclick = goToAsker;
  $('homePost').onclick = () => { openPost(); $('homePost').hidden = true; };
  $('homeVeil').onclick = () => { if (!justOpened()) where(false); };
  $('homeWhere').addEventListener('click', e => {
    if (justOpened()) return;
    const b = e.target.closest('[data-go]'); if (b) return choose(b.dataset.go, b.dataset.egg, b.dataset.arg);
    const an = e.target.closest('[data-answer]'); if (an) { const c = CASE[S.caseNow], at = (S.lots[S.caseAt] || '').split(':')[0]; where(false); if (c) { answerCase(c, +an.dataset.answer, at); askers(); top(); } return; }
    const inv = e.target.closest('[data-build]'); if (!inv) return;
    const id = inv.dataset.build, lv = S.levels[id] || 0, cost = levelCost(id, lv);
    if (S.coins < cost) return toast(`${PILLAR[id].short} level ${lv + 1} is ${gbp(cost)}. ${gbp(cost - S.coins)} more to go.`, 2600);
    where(false); buy(id, +inv.dataset.lot);
  });
  $('homeSay').onclick = e => { if (e.target.closest('#homeSayX')) return hush(true); quiet = 0; say(pickLine()); };
  window.addEventListener('resize', () => { closeSpot(true); if ($('scr-home').classList.contains('on')) scene(); else drawn = null; });
  on(what => {
    if (what === 'tick') return;
    if (!$('scr-home').classList.contains('on')) return;
    if (what === 'gain' || what === 'patch' || what === 'focus') { purse(); return; }
    top(); sync();
  });
  // Back from the background, or from another page: no part of the town may be missing.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && bake && $('scr-home').classList.contains('on')) bake.check(); });
  onWake(() => { if (bake) { bake.wake(); bake.check(); } });
  let lastSeen = 0;
  return {
    show(why) {
      const to = why && why.building; if (to) why = undefined;
      top(); if (drawn && scale === (cityEl().clientHeight || 844) / CITY.h) sync(); else scene();
      cull(); bake.check();
      showOcha($('homeOcha'), { scene: 'home' });
      if (to) comeTo(...to);
      const back = Date.now() - lastSeen > 30 * 60e3; lastSeen = Date.now();
      // she waits until the page stands, and for a sheet to close, before she speaks
      const hello = () => { if (!$('scr-home').classList.contains('on')) return; if (flowing()) return void setTimeout(hello, 160); if ($('scrim').classList.contains('on')) return void later(hello, 700); say(pickLine(why || (back ? 'back' : undefined))); };
      if (why === 'ask') setTimeout(goToAsker, 900); else if (!to) hello();
      if (!tellPurses() && !to) announce();
    },
    hide() { clearTimeout(lineTimer); clearTimeout(hideTimer); closeSpot(true); where(false, -1, null, true); },
    announce: () => announce(),
  };
}

// A title she has not been told about yet: the page of her awards (screens/award.js). When two or three came at once each has its own moment; of a
// whole row only the highest speaks. It waits for whatever is still on its way: another card, a page turning, and the first seconds, when her new moves are still arriving.
let calling = 0;
function announce(tries = 0) {
  clearTimeout(calling);
  const all = newTitles(), t = all.length > 3 ? all.at(-1) : all[0], here = () => $('scr-home').classList.contains('on') || $('scr-ledger').classList.contains('on');
  if (!t || !here() || awarding) return;
  if (flowing() || document.querySelector('.award') || $('scrim').classList.contains('on') || (tries < 16 && ochaCanGive(HONOURS[t.at].kind) === 'soon')) { calling = later(() => announce(tries + 1), 600); return; }
  awarding = true;
  import('./award.js').then(m => {
    awarding = false; if (!here()) return;
    toldTitles(all.length > 3 ? all : [t]); closeSpot(true);
    m.award(t, { shelf: () => nav('mansion', 'titles'), done: () => { calling = setTimeout(announce, 450); } });
  }, () => { awarding = false; });      // no signal, and never fetched before: next time she comes home
}
let awarding = false;
