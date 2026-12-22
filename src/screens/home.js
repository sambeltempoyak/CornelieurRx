// Home: the Cornelieur Quarter. A wide city that scrolls left to right, with a
// fixed plan of streets and 120 plots around her house. Every level of every
// pillar is its own building: she taps an empty plot and chooses what to build
// there, and a long press moves a building to another plot. The eight measures
// stay on top, and Ocha and the two ways to play stay at the bottom.
import { S, on, upgrade, swapLots, patch, MANSION, LOTS } from '../core/store.js';
import { PILLARS, PILLAR, MAX_LEVEL, TOTAL_LEVELS } from '../content/pillars.js';
import { LINES } from '../content/lines.js';
import { levelCost, stagesBuilt, titleOf, nextTitle, backdropStage, mansionStage, titlesEarned } from '../sim/campus.js';
import { gbp } from '../sim/economy.js';
import { buildingSvg, mansionSvg } from '../ui/buildings/index.js';
import { CITY, cityBase, cityItems, lot as lotSvg } from '../ui/buildings/art.js';
import { showOcha, ochaSay, ochaTalk } from '../ui/ocha.js';
import { $, esc, sheet, closeSheet } from '../ui/dom.js';
import { ICON } from '../ui/icons.js';
import { streetLife } from '../ui/street-life.js';
import { sfx, soundButton } from '../ui/sound.js';

// The two ways to play. Three looks are kept so one can be chosen by eye:
// capsule (one medicine capsule, two halves), signs (enamel street plates),
// macaron (two shells and a filling). ?look=signs tries one.
const LOOK = (() => { try { const q = new URLSearchParams(location.search).get('look'); if (q) localStorage.setItem('crx-look', q); return localStorage.getItem('crx-look') || 'capsule'; } catch (e) { return 'capsule'; } })();
const PILLS = '<svg viewBox="0 0 32 32"><g transform="rotate(-38 16 16)"><rect x="4" y="10.500" width="24" height="11" rx="5.500" fill="#fff" opacity=".95"/><path d="M16 10.500h6.500a5.500 5.500 0 0 1 0 11H16z" fill="currentColor" opacity=".55"/><rect x="7" y="12.500" width="8" height="2.200" rx="1.100" fill="#fff"/></g></svg>';
const HOLD_MS = 380;       // long press
const TAG = { medaffairs: 'Medical' };
const K = CITY.tile / 200; // plot art is drawn in a 200 x 220 box
let life = null;
let nav = null, ptr = null, lineTimer = 0, popIx = -1, scale = 1, drawn = null, drawnStage = -1, seen = false, glide = 0, cullRaf = 0;
let sndBtn = null;
let things = [];           // every element with a place along the street, for culling

const cityEl = () => $('homeCity');
const built = ix => { const v = S.lots[ix]; if (!v) return null; const [id, n] = v.split(':'); return { id, n: +n }; };
const canAny = () => PILLARS.some(p => (S.levels[p.id] || 0) < MAX_LEVEL && S.coins >= levelCost(p.id, S.levels[p.id] || 0));

/* ---------- the city ---------- */
function art(ix) {
  const b = built(ix);
  if (b) return buildingSvg(b.id, b.n);
  // the two free plots nearest her house glow softly when she can afford to build
  let free = 0, near = false; for (let i = 0; i < S.lots.length && free < 2; i++) if (!S.lots[i]) { free++; if (i === ix) near = true; }
  return lotSvg(ix) + (near && canAny() ? '<polygon class="invite" points="14,170 100,127 186,170 100,213"/>' : '');
}
const place = (q, f = 1) => `translate(${(q.x - CITY.tile / 2 * f).toFixed(1)} ${(q.y - 170 * K * f).toFixed(1)}) scale(${K * f})`;
function plotSvg(ix) {
  const q = CITY.plots[ix], b = built(ix);
  return { y: q.y, svg: `<g class="plot${b ? '' : ' empty'}${popIx === ix ? ' pop' : ''}" data-ix="${ix}" data-cx="${q.x}" data-y="${q.y}" transform="${place(q)}" role="button" tabindex="0" aria-label="${b ? esc(PILLAR[b.id].levels[b.n - 1].building) : 'Empty plot'}"><polygon class="hit" points="0,170 100,120 200,170 100,220" fill="transparent"/><g class="in"><g class="art">${art(ix)}</g></g></g>` };
}
// What the fixed city looks like now: the far skyline, her house, and how many
// of London's own blocks have opened. When this changes the whole city is redrawn.
const opened = () => { const n = stagesBuilt(S.levels); return (CITY.fixed || []).filter(f => f.at <= n).length; };
const hasShip = () => (S.levels.clinical || 0) >= 1;
const look = () => `${backdropStage(S.levels)}.${mansionStage(S.levels)}.${opened()}.${hasShip() ? 1 : 0}`;
function scene() {
  const box = cityEl(), sv = $('homeScene'); if (!box) return;
  const keep = box.scrollLeft / (scale || 1);
  scale = (box.clientHeight || 844) / CITY.h;
  sv.setAttribute('viewBox', `0 0 ${CITY.w} ${CITY.h}`);
  sv.style.width = `${Math.round(CITY.w * scale)}px`; sv.style.height = `${Math.round(CITY.h * scale)}px`;
  const stage = backdropStage(S.levels), m = CITY.mansion, n = stagesBuilt(S.levels);
  const all = [
    ...CITY.plots.map((q, ix) => plotSvg(ix)),
    { y: m.y, svg: `<g class="plot house" data-ix="-1" data-cx="${m.x}" data-y="${m.y}" transform="${place(m, m.scale || 1)}" role="button" tabindex="0" aria-label="Her house"><polygon class="hit" points="0,170 100,120 200,170 100,220" fill="transparent"/><g class="in"><g class="art">${mansionSvg(mansionStage(S.levels))}</g></g></g>` },
    ...cityItems(stage, n, { ship: (S.levels.clinical || 0) >= 1 }).map(it => ({ y: it.y, svg: it.x === undefined ? `<g data-y="${it.y}">${it.svg}</g>` : `<g data-y="${it.y}" data-cx="${it.x}" data-r="${it.r || 0}">${it.svg}</g>` })),
  ].sort((a, b) => a.y - b.y);
  sv.innerHTML = `${cityBase(stage, { built: n })}<g id="plots">${all.map(t => t.svg).join('')}</g>`;
  drawn = S.lots.slice(); drawnStage = look(); popIx = -1;
  things = [...sv.querySelectorAll('[data-cx]')].map(el => ({ el, x: +el.dataset.cx, r: +el.dataset.r || 0, on: true }));
  box.scrollLeft = seen ? keep * scale : m.x * scale - box.clientWidth / 2;
  seen = true; cull();
  if (life) life.stop();
  life = streetLife({ box, layer: sv.querySelector('#plots'), scale, lively: n / LOTS });
}
// Only what is near the screen is drawn; the rest of the street waits.
function cull() {
  const box = cityEl(); if (!box) return;
  const a = (box.scrollLeft - 220) / scale, b = (box.scrollLeft + box.clientWidth + 220) / scale;
  for (const t of things) { const on_ = t.x + t.r >= a && t.x - t.r <= b || t.el === (ptr && ptr.el); if (on_ !== t.on) { t.on = on_; t.el.style.display = on_ ? '' : 'none'; } }
}
// While the street slides under a finger its small animations hold still, so the slide stays smooth.
let stillT = 0;
const moving = () => { const box = cityEl(); if (!box) return; box.classList.add('moving'); clearTimeout(stillT); stillT = setTimeout(() => box.classList.remove('moving'), 240); };
const cullSoon = () => { if (!cullRaf) cullRaf = requestAnimationFrame(() => { cullRaf = 0; cull(); }); };
// After a purchase or a move: redraw only the plots that changed.
function sync() {
  if (!drawn || look() !== drawnStage) return scene();
  const sv = $('homeScene');
  CITY.plots.forEach((q, ix) => {
    if (drawn[ix] === S.lots[ix] && S.lots[ix]) return;
    const el = sv.querySelector(`.plot[data-ix="${ix}"]`); if (!el) return;
    el.querySelector('.art').innerHTML = art(ix);
    el.classList.toggle('empty', !S.lots[ix]);
    if (popIx === ix) { el.classList.remove('pop'); void el.getBoundingClientRect(); el.classList.add('pop'); }
  });
  drawn = S.lots.slice(); popIx = -1;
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
  $('homeTop').innerHTML = `<div class="chips">${PILLARS.map(p => {
    const lv = S.levels[p.id] || 0;
    return `<button class="chip" data-pillar="${p.id}" style="--c:${p.color}" aria-label="${esc(p.measure.name)}: level ${lv} of ${MAX_LEVEL}"><b>${esc(p.measure.name)}</b><span><i style="width:${100 * lv / MAX_LEVEL}%"></i></span><em>${esc(TAG[p.id] || p.short)}<u>${lv}</u></em></button>`;
  }).join('')}</div>
  <div class="homebar"><button class="titlepill" id="homeTitle">${ICON.star}<span>${esc(t ? t.name : 'Pharmacist with plans')}</span><em>${built}/${TOTAL_LEVELS}</em></button><span class="homeright" style="display:flex;align-items:center;gap:6px;flex:none"><div class="purse" id="homePurse">${ICON.coin}<b class="num">${gbp(S.coins)}</b></div></span></div>`;
  $('homePurse').parentNode.appendChild(sndBtn || (sndBtn = soundButton()));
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
function openPillar(id, { level, lot } = {}) {
  const p = PILLAR[id], lv = S.levels[id] || 0, maxed = lv >= MAX_LEVEL, cost = levelCost(id, lv);
  const at = Math.min(level || lv, lv), now = at ? p.levels[at - 1] : null, nx = maxed ? null : p.levels[lv];
  const el = sheet(`
    <span class="eyebrow" style="color:${p.color};filter:brightness(.62)">${esc(p.short)} · ${esc(p.measure.name)}</span>
    <h2>${esc(p.full)}</h2>
    <p class="muted">${esc(p.summary)}</p>
    ${now ? `<div class="lvnow">${pic(id, at)}<div><span class="eyebrow">Level ${at} of ${MAX_LEVEL}</span><b>${esc(now.building)}</b><span class="muted">${esc(p.measure.name)}: ${esc(now.stage)}</span></div></div>` : ''}
    ${nx ? `<div class="lvnext"><div class="row" style="align-items:flex-start">${pic(id, lv + 1)}<div class="col"><span class="eyebrow">${lv ? 'Next' : 'First'} · level ${lv + 1}</span><b>${esc(nx.building)}</b><span class="muted">Modelled on: ${esc(nx.example)}</span><span class="reach">${esc(p.measure.name)}: ${esc(nx.stage)}</span></div></div>
      <button class="btn" id="lvBuy" ${S.coins < cost ? 'disabled' : ''}>${gbp(cost)} · ${lv ? 'Build it' : 'Break ground'}</button>
      ${S.coins < cost ? `<span class="muted center">${gbp(cost - S.coins)} more to go. A shift at the counter or a jog will help.</span>` : ''}
      <details><summary>Why it costs that</summary><p class="muted">${esc(nx.basis)}</p></details></div>` : '<p class="learn">All fifteen levels stand.</p>'}
    ${now ? `<div class="real"><span class="eyebrow">Its story</span><span>${esc(now.history)}</span></div><div class="real"><span class="eyebrow">Worth knowing</span><span>${esc(now.learn)}</span><span class="muted">${esc(now.paper)}</span></div>` : ''}
    <details class="ladderbox"><summary>All fifteen levels</summary><ol class="lvlist">${p.levels.map((l, i) => `<li class="${i < lv ? 'done' : i === lv ? 'next' : ''}"><b>${esc(l.building)}</b><span>${i < lv ? esc(l.stage) : gbp(l.price)}</span></li>`).join('')}</ol></details>`);
  const b = el.querySelector('#lvBuy');
  if (b) b.onclick = () => buy(id, lot);
}
// London's own blocks: a landmark, a royal park or a Victorian street that opens as she builds.
const KIND = { landmark: 'London landmark', park: 'Royal park', street: 'Victorian street' };
function openFixed(f) {
  const n = stagesBuilt(S.levels), open_ = f.at <= n;
  sheet(`<span class="eyebrow">${esc(KIND[f.kind] || 'London')}</span><h2>${open_ ? esc(f.name) : 'A green lot, for now'}</h2>
    ${open_ ? (f.note ? `<p class="learn">${esc(f.note)}</p>` : '') + `<p class="muted">It joined the Quarter once ${f.at} of her buildings stood. It belongs to the city, so it stays where it is.</p>`
      : `<p class="learn">${esc(f.name)} will stand here.</p><div class="waitbar"><i style="width:${Math.round(100 * n / f.at)}%"></i></div><p class="muted">It opens when ${f.at} of her buildings stand. She has ${n}.</p>`}`);
}
// A building she has: what it is, its story, what it taught. The next investment lives in the row on top.
function openBuilding(id, n) {
  const p = PILLAR[id], l = p.levels[n - 1], lv = S.levels[id] || 0;
  const el = sheet(`<div class="honour">${pic(id, n)}<div><span class="eyebrow" style="color:${p.color};filter:brightness(.62)">${esc(p.full)} · level ${n} of ${MAX_LEVEL}</span><h2>${esc(l.building)}</h2><span class="muted">Modelled on: ${esc(l.example)}</span></div></div>
    <div class="reachline"><span class="eyebrow">${esc(p.measure.name)}</span><span>${esc(l.stage)}</span></div>
    <div class="real"><span class="eyebrow">Its story</span><span>${esc(l.history)}</span></div>
    <div class="real"><span class="eyebrow">Worth knowing</span><span>${esc(l.learn)}</span><span class="muted">${esc(l.paper)}</span></div>
    ${lv < MAX_LEVEL ? `<button class="btn ghost" id="bNext">What comes next in ${esc(TAG[id] || p.short)}</button>` : ''}`);
  const b = el.querySelector('#bNext'); if (b) b.onclick = () => { closeSheet(); openPillar(id); };
}
const ASKS = ['Which one shall we invest in today?', 'What shall we build here?', 'Where do we grow next?', 'Which part of the work needs us most?', 'What would you like to develop today?', 'An empty plot. What do you see here?'];
function openLot(ix) {
  const rows = PILLARS.map(p => {
    const lv = S.levels[p.id] || 0; if (lv >= MAX_LEVEL) return '';
    const cost = levelCost(p.id, lv), l = p.levels[lv];
    return `<button class="lotrow" data-build="${p.id}" ${S.coins < cost ? 'disabled' : ''}>${pic(p.id, lv + 1)}<span class="col"><span class="eyebrow" style="color:${p.color};filter:brightness(.62)">${esc(TAG[p.id] || p.short)} · level ${lv + 1}</span><b>${esc(l.building)}</b></span><em>${gbp(cost)}</em></button>`;
  }).join('');
  const el = sheet(`<div class="asks"><span class="eyebrow">Ocha asks</span><h2>${ASKS[Math.floor(Math.random() * ASKS.length)]}</h2></div>
    <div class="lotlist">${rows || '<p class="learn">Everything is built. The Quarter is whole.</p>'}</div>
    ${rows && !canAny() ? '<p class="muted center">Nothing within reach yet. A shift at the counter or a jog will help.</p>' : ''}`);
  el.querySelectorAll('[data-build]').forEach(b => { b.onclick = () => buy(b.dataset.build, ix); });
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
function open(el) {
  const ix = +el.dataset.ix, b = ix >= 0 && built(ix);
  if (ix < 0) nav('mansion'); else if (b) openBuilding(b.id, b.n); else openLot(ix);
}
function nearest(x, y, not) {
  let best = -1, bd = (CITY.tile * 0.62) ** 2;
  CITY.plots.forEach((q, i) => { if (i === not) return; const d = (q.x - x) ** 2 + ((q.y - y) * 2) ** 2; if (d < bd) { bd = d; best = i; } });
  return best;
}
function hold() {
  const d = ptr; if (!d || d.mode) return;
  d.mode = 'drag'; d.next = d.el.nextSibling; d.el.classList.add('held'); d.el.parentNode.appendChild(d.el);
  $('scr-home').classList.add('moving'); sfx('pick');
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
  const over = nearest(q.x + dx, q.y + dy, d.ix);
  if (over !== d.over) {
    d.over = over;
    $('homeScene').querySelectorAll('.plot.target').forEach(t => t.classList.remove('target'));
    if (over >= 0) $('homeScene').querySelector(`.plot[data-ix="${over}"]`)?.classList.add('target');
  }
}
function down(e) {
  if (ptr) return;
  cancelAnimationFrame(glide);
  const box = cityEl(), el = e.target.closest('.plot');
  ptr = { id: e.pointerId, el, ix: el ? +el.dataset.ix : -2, x0: e.clientX, y0: e.clientY, cx: e.clientX, cy: e.clientY, sx: box.scrollLeft, mode: '', over: -1, vx: 0, t: e.timeStamp };
  if (el && ptr.ix >= 0 && built(ptr.ix)) ptr.timer = setTimeout(hold, HOLD_MS);
  try { box.setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
}
function move(e) {
  const d = ptr; if (!d || e.pointerId !== d.id) return;
  const box = cityEl(), dt = Math.max(1, e.timeStamp - d.t);
  d.vx = 0.7 * d.vx + 0.3 * (e.clientX - d.cx) / dt; d.t = e.timeStamp; d.cx = e.clientX; d.cy = e.clientY;
  if (!d.mode && (d.cx - d.x0) ** 2 + (d.cy - d.y0) ** 2 > 100) { clearTimeout(d.timer); d.mode = 'pan'; }
  if (d.mode === 'pan') { box.scrollLeft = d.sx - (d.cx - d.x0); moving(); cullSoon(); }
  else if (d.mode === 'drag') { e.preventDefault(); carry(); }
}
function up(e) {
  const d = ptr; if (!d || e.pointerId !== d.id) return;
  clearTimeout(d.timer); ptr = null;
  if (d.mode === 'drag') {
    $('scr-home').classList.remove('moving');
    d.el.classList.remove('held'); d.el.setAttribute('transform', place(CITY.plots[d.ix]));
    d.el.parentNode.insertBefore(d.el, d.next);
    $('homeScene').querySelectorAll('.plot.target').forEach(t => t.classList.remove('target'));
    if (d.over >= 0) { popIx = d.over; swapLots(d.ix, d.over); }
    cull();
    return;
  }
  if (d.mode === 'pan') {
    // let the street coast a little
    const box = cityEl(); let v = e.timeStamp - d.t > 80 ? 0 : d.vx * 16, last = 0;
    const coast = t => { if (ptr || Math.abs(v) < 0.4) return; box.scrollLeft -= v; v *= 0.94; moving(); if (t - last > 60) { last = t; cull(); } glide = requestAnimationFrame(coast); };
    glide = requestAnimationFrame(coast);
    return;
  }
  if (e.type === 'pointercancel') return;
  if (d.el) return open(d.el);
  // not a plot: perhaps one of London's own blocks
  const box = cityEl(), r = box.getBoundingClientRect(), x = (e.clientX - r.left + box.scrollLeft) / scale, y = (e.clientY - r.top) / scale;
  const sh = CITY.ship; if (sh && hasShip() && Math.abs(x - sh.x) < CITY.tile * 0.9 && Math.abs(y - sh.y) < CITY.tile * 0.5) return openBuilding(sh.pillar, sh.level);
  let best = null, bd = 1;
  for (const f of CITY.fixed || []) { const q = Math.abs(x - f.x) / (CITY.tile * 1.08) + Math.abs(y - (f.y - 22)) / (CITY.tile * 0.7); if (q < bd) { bd = q; best = f; } }
  if (best) openFixed(best);
}

function render() { top(); scene(); }

export function initHome(navigate) {
  nav = navigate;
  $('scr-home').innerHTML = `
    <div class="city" id="homeCity"><svg id="homeScene" class="scene" aria-label="The Cornelieur Quarter"></svg></div>
    <div class="citygrade" aria-hidden="true"></div>
    <div class="hometop" id="homeTop"></div>
    <div class="homeocha" id="homeOcha" role="button" aria-label="Ocha. Tap to open her wardrobe."></div>
    <div class="homesay" id="homeSay" aria-live="polite" role="button" aria-label="Tap for another word"></div>
    <div class="homeplay" data-look="${LOOK}">
      <button class="pb play" id="homePlay" aria-label="Play: a shift at the counter"><i class="art" aria-hidden="true">${PILLS}</i><span>Play</span><em>the counter</em></button>
      <button class="pb jog" id="homeJog" aria-label="Jog along the river"><i class="art" aria-hidden="true">${ICON.jog}</i><span>Jog</span><em>the river</em></button>
    </div>`;
  const box = $('homeCity');
  box.addEventListener('pointerdown', down); box.addEventListener('pointermove', move);
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  box.addEventListener('contextmenu', e => e.preventDefault());
  box.addEventListener('wheel', e => { box.scrollLeft += e.deltaY + e.deltaX; cullSoon(); e.preventDefault(); }, { passive: false });
  box.addEventListener('keydown', e => { const el = e.target.closest('.plot'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(el); } });
  box.addEventListener('focusin', e => { const el = e.target.closest('.plot'); if (el && !ptr) centreOn(+el.dataset.ix); });
  $('homeTop').addEventListener('click', e => {
    const c = e.target.closest('[data-pillar]');
    if (c) openPillar(c.dataset.pillar);
    else if (e.target.closest('#homeTitle')) nav('mansion', 'titles');
  });
  $('homePlay').onclick = () => nav('counter');
  $('homeJog').onclick = () => nav('jog');
  $('homeOcha').onclick = () => nav('mansion', 'wardrobe');
  $('homeSay').onclick = e => { if (e.target.closest('#homeSayX')) return hush(true); quiet = 0; say(pickLine()); };
  window.addEventListener('resize', () => { if ($('scr-home').classList.contains('on')) scene(); else drawn = null; });
  on(what => {
    if (what === 'tick') return;
    if (!$('scr-home').classList.contains('on')) return;
    if (what === 'gain' || what === 'patch' || what === 'focus') { purse(); return; }
    top(); sync();
  });
  let lastSeen = 0;
  return {
    show(why) {
      top(); if (drawn && scale === (cityEl().clientHeight || 844) / CITY.h) sync(); else scene();
      cull();
      showOcha($('homeOcha'), { scene: 'home' });
      const back = Date.now() - lastSeen > 30 * 60e3; lastSeen = Date.now();
      // she waits for a sheet to close before she speaks
      const hello = () => { if (!$('scr-home').classList.contains('on')) return; if ($('scrim').classList.contains('on')) return void setTimeout(hello, 700); say(pickLine(why || (back ? 'back' : undefined))); };
      hello();
      // a title she has not been told about yet
      const got = titlesEarned(S.levels);
      if (got.length > (S.titles || 0)) announce(got[got.length - 1], got.length);
    },
    hide() { clearTimeout(lineTimer); clearTimeout(hideTimer); },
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
