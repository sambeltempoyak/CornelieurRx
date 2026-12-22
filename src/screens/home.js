// Home: her town. From the top: the eight measures of her standing, the far
// town that grows with her, nine plots (eight pillars and her mansion) that she
// can rearrange with a long press, the river, and Ocha herself beside the two
// ways to play.
import { S, on, upgrade, swapPlots, patch, MANSION } from '../core/store.js';
import { PILLARS, PILLAR, MAX_LEVEL, TOTAL_LEVELS } from '../content/pillars.js';
import { LINES } from '../content/lines.js';
import { levelCost, stagesBuilt, measureOf, titleOf, nextTitle, backdropStage, mansionStage, titlesEarned } from '../sim/campus.js';
import { gbp } from '../sim/economy.js';
import { buildingSvg, mansionSvg, backdropSvg } from '../ui/buildings/index.js';
import { showOcha, ochaSay } from '../ui/ocha.js';
import { $, esc, toast, sheet, closeSheet } from '../ui/dom.js';
import { ICON } from '../ui/icons.js';
import { sfx, soundButton } from '../ui/sound.js';

const VW = 390;            // the scene is drawn 390 units wide; its height follows the screen
const TILE = 126;          // one plot, corner to corner
const HOLD_MS = 380;       // long press
const TAG = { medaffairs: 'Medical' }; // short enough for a plot label
let sndBtn = null;
let nav = null, VH = 844, G0 = 330, HORIZON = 250, drag = null, lineTimer = 0, popId = null;

// Plot ix 0..8 sits at column c, row r of the 3 x 3 diamond; ix 0 is the far corner.
const cell = ix => ({ c: ix % 3, r: Math.floor(ix / 3) });
const centre = ix => { const { c, r } = cell(ix); return { x: VW / 2 + (c - r) * TILE / 2, y: G0 + (c + r) * TILE / 4 }; };
const DRAW_ORDER = [0, 1, 3, 2, 4, 6, 5, 7, 8]; // far to near

function layout() {
  const el = $('homeScene'); if (!el) return;
  const r = el.getBoundingClientRect();
  VH = r.width ? Math.max(560, VW * r.height / r.width) : 844;
  HORIZON = Math.round(Math.max(228, VH * 0.29));
  G0 = HORIZON + 86;
}

/* ---------- the scene ---------- */
function ground() {
  const n = 3, P = (c, r) => `${VW / 2 + (c - r) * TILE / 2},${G0 - TILE / 4 + (c + r) * TILE / 4}`;
  let s = `<polygon points="${P(0, 0)} ${P(n, 0)} ${P(n, n)} ${P(0, n)}" fill="#DDEBCF" stroke="#C6DAB4" stroke-width="2"/>`;
  for (let i = 1; i < n; i++) s += `<path d="M${P(i, 0).replace(',', ' ')}L${P(i, n).replace(',', ' ')}M${P(0, i).replace(',', ' ')}L${P(n, i).replace(',', ' ')}" stroke="#F8F4F1" stroke-width="5" stroke-linecap="round"/>`;
  return s;
}
function river() {
  // from the left edge under the plots, down to the right: wide, slow, a little light on it
  const yl = G0 + 172, yr = Math.max(yl + 130, VH - 170), w = 96;
  const d = `M-10 ${yl} Q${VW * 0.45} ${yl + 30} ${VW + 10} ${yr} V${yr + w} Q${VW * 0.4} ${yl + w + 44} -10 ${yl + w + 10}z`;
  let s = `<path d="${d}" fill="url(#hRiver)"/>`;
  for (let i = 0; i < 5; i++) { const t = 0.12 + i * 0.19, x = VW * t, y = yl + (yr - yl) * t * t + 30 + (i % 2) * 22; s += `<path class="glint" style="animation-delay:${-i * 1.3}s" d="M${x} ${y}q10 -4 20 0" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".55"/>`; }
  // the near bank: a pale promenade where she stands
  s += `<path d="M-10 ${yl + w + 8} Q${VW * 0.4} ${yl + w + 42} ${VW + 10} ${yr + w - 2} V${VH + 10} H-10z" fill="#EFE7DC"/><path d="M-10 ${yl + w + 8} Q${VW * 0.4} ${yl + w + 42} ${VW + 10} ${yr + w - 2}" stroke="#D9CCBB" stroke-width="5" fill="none"/>`;
  return s;
}
function plotSvg(ix) {
  const id = S.plots[ix], { x, y } = centre(ix), w = TILE, h = TILE * 1.1;
  let art, tag, sub = '', can = false;
  if (id === MANSION) { art = mansionSvg(mansionStage(S.levels)); tag = 'Mansion'; }
  else {
    const p = PILLAR[id], lv = S.levels[id] || 0, cost = levelCost(id, lv);
    can = lv < MAX_LEVEL && S.coins >= cost;
    art = lv ? buildingSvg(id, lv) : `<polygon points="34,170 100,137 166,170 100,203" fill="#E9F2DE" stroke="#B9C9A6" stroke-width="2.500" stroke-dasharray="7 6"/><circle cx="100" cy="166" r="9" fill="${p.color}" opacity=".8"/>`;
    tag = TAG[id] || p.short; sub = lv ? String(lv) : '+';
  }
  const k = TILE / 200, nw = tag.length * 9.6 + 18, tw = nw + (sub ? 28 : 0);
  const plot = `<g class="plot${popId === id ? ' pop' : ''}" data-ix="${ix}" data-id="${id}" data-x="${x - TILE / 2}" data-y="${y - 170 * k}" transform="translate(${x - TILE / 2} ${y - 170 * k}) scale(${k})" role="button" tabindex="0" aria-label="${esc(tag)}${sub === '+' ? ', empty plot' : sub ? ', level ' + sub : ''}">
    <polygon class="hit" points="0,170 100,120 200,170 100,220" fill="transparent"/>
    <g class="in"><g class="art">${art}</g></g>
  </g>`;
  const lbl = `<g class="lbl${can ? ' can' : ''}" data-for="${ix}" transform="translate(${x - tw * k / 2} ${y + 20 * k}) scale(${k})"><rect width="${tw}" height="26" rx="13" fill="#fff" opacity=".94"/><text x="${nw / 2 + (sub ? 3 : 0)}" y="18.500" text-anchor="middle" class="t1">${esc(tag)}</text>${sub ? `<g class="lv"><circle cx="${tw - 13}" cy="13" r="11"/><text x="${tw - 13}" y="18.500" text-anchor="middle" class="t2">${esc(sub)}</text></g>` : ''}</g>`;
  return { plot, lbl };
}
function scene() {
  layout();
  const sv = $('homeScene'), parts = DRAW_ORDER.map(plotSvg);
  sv.setAttribute('viewBox', `0 0 ${VW} ${VH.toFixed(0)}`);
  sv.innerHTML = `<defs>
    <linearGradient id="hSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CFE3EE"/><stop offset=".7" stop-color="#EAF4F1"/><stop offset="1" stop-color="#FDEBE8"/></linearGradient>
    <linearGradient id="hLand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B7D6B4"/><stop offset="1" stop-color="#CFE2BE"/></linearGradient>
    <linearGradient id="hRiver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#B9D6E6"/><stop offset="1" stop-color="#93B5C8"/></linearGradient></defs>
    <rect width="${VW}" height="${HORIZON + 12}" fill="url(#hSky)"/>
    <g transform="translate(0 ${HORIZON - 200})">${backdropSvg(backdropStage(S.levels))}</g>
    <rect y="${HORIZON + 6}" width="${VW}" height="${VH}" fill="url(#hLand)"/>
    ${river()}${ground()}
    <g id="plots">${parts.map(p => p.plot).join('')}</g><g id="labels">${parts.map(p => p.lbl).join('')}</g>`;
  popId = null;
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

/* ---------- a pillar's sheet ---------- */
function openPillar(id) {
  const p = PILLAR[id], lv = S.levels[id] || 0, maxed = lv >= MAX_LEVEL, cost = levelCost(id, lv);
  const now = lv ? p.levels[lv - 1] : null, nx = maxed ? null : p.levels[lv];
  const pic = (l, n) => `<svg class="bpic" viewBox="0 0 200 220" aria-hidden="true"><polygon points="0,170 100,120 200,170 100,220" fill="#DDEBCF"/>${buildingSvg(id, n)}</svg>`;
  const el = sheet(`
    <span class="eyebrow" style="color:${p.color};filter:brightness(.62)">${esc(p.short)} · ${esc(p.measure.name)}</span>
    <h2>${esc(p.full)}</h2>
    <p class="muted">${esc(p.summary)}</p>
    ${now ? `<div class="lvnow">${pic(now, lv)}<div><span class="eyebrow">Level ${lv} of ${MAX_LEVEL}</span><b>${esc(now.building)}</b><span class="muted">${esc(p.measure.name)}: ${esc(now.stage)}</span></div></div>` : ''}
    ${nx ? `<div class="lvnext"><div class="row" style="align-items:flex-start">${pic(nx, lv + 1)}<div class="col"><span class="eyebrow">${lv ? 'Next' : 'First'} · level ${lv + 1}</span><b>${esc(nx.building)}</b><span class="muted">Modelled on: ${esc(nx.example)}</span><span class="reach">${esc(p.measure.name)}: ${esc(nx.stage)}</span></div></div>
      <button class="btn" id="lvBuy" ${S.coins < cost ? 'disabled' : ''}>${gbp(cost)} · ${lv ? 'Invest' : 'Break ground'}</button>
      ${S.coins < cost ? `<span class="muted center">${gbp(cost - S.coins)} more to go. A shift at the counter or a jog will help.</span>` : ''}
      <details><summary>Why it costs that</summary><p class="muted">${esc(nx.basis)}</p></details></div>` : '<p class="learn">All fifteen levels stand.</p>'}
    ${now ? `<div class="real"><span class="eyebrow">Its story</span><span>${esc(now.history)}</span></div><div class="real"><span class="eyebrow">Worth knowing</span><span>${esc(now.learn)}</span><span class="muted">${esc(now.paper)}</span></div>` : ''}
    <details class="ladderbox"><summary>All fifteen levels</summary><ol class="lvlist">${p.levels.map((l, i) => `<li class="${i < lv ? 'done' : i === lv ? 'next' : ''}"><b>${esc(l.building)}</b><span>${i < lv ? esc(l.stage) : gbp(l.price)}</span></li>`).join('')}</ol></details>`);
  const b = el.querySelector('#lvBuy');
  if (b) b.onclick = () => {
    if (!upgrade(id)) return;
    closeSheet(); popId = id; scene();
    const l = p.levels[S.levels[id] - 1];
    say({ text: `${l.building}. ${p.measure.name}: ${l.stage.charAt(0).toLowerCase() + l.stage.slice(1)}.`, mood: 'proud' }, 7000);
  };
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
function say(line, ms = 9000) {
  const el = $('homeSay'); if (!el || !line) return;
  el.innerHTML = `${line.kind === 'fact' ? '<span class="eyebrow">Did you know</span>' : ''}<span>${esc(line.text)}</span>${line.src && /\s/.test(line.src) ? `<em>${esc(line.src)}</em>` : ''}`;
  el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
  ochaSay(line.mood || (line.kind === 'fact' ? 'think' : 'smile'));
  clearTimeout(lineTimer);
  lineTimer = setTimeout(() => { if ($('scr-home').classList.contains('on')) say(pickLine()); }, ms + 9000);
}

/* ---------- long press to move a plot, tap to open it ---------- */
function unit(e) { const r = $('homeScene').getBoundingClientRect(); return { x: (e.clientX - r.left) * VW / r.width, y: (e.clientY - r.top) * VH / r.height }; }
function nearest(pt) { let best = 0, bd = Infinity; for (let i = 0; i < 9; i++) { const c = centre(i), d = (c.x - pt.x) ** 2 + ((c.y - pt.y) * 2) ** 2; if (d < bd) { bd = d; best = i; } } return bd < (TILE * 0.8) ** 2 ? best : -1; }
function down(e) {
  const el = e.target.closest('.plot'); if (!el || drag) return;
  const ix = +el.dataset.ix, p = unit(e);
  drag = { ix, el, x0: p.x, y0: p.y, held: false, over: -1, id: e.pointerId, timer: setTimeout(() => {
    drag.held = true; el.classList.add('held'); el.parentNode.appendChild(el);
    const lb = document.querySelector(`#labels [data-for="${ix}"]`); if (lb) lb.style.display = 'none';
    $('scr-home').classList.add('moving'); sfx('pick');
    try { navigator.vibrate && navigator.vibrate(12); } catch (x) { /* no buzz here */ }
  }, HOLD_MS) };
  try { $('homeScene').setPointerCapture(e.pointerId); } catch (x) { /* fine */ }
}
function move(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const p = unit(e), dx = p.x - drag.x0, dy = p.y - drag.y0;
  if (!drag.held) { if (dx * dx + dy * dy > 144) { clearTimeout(drag.timer); drag.moved = true; } return; }
  e.preventDefault();
  drag.el.setAttribute('transform', `translate(${+drag.el.dataset.x + dx} ${+drag.el.dataset.y + dy - 14}) scale(${TILE / 200 * 1.08})`);
  const c = centre(drag.ix), over = nearest({ x: c.x + dx, y: c.y + dy });
  if (over !== drag.over) {
    drag.over = over;
    document.querySelectorAll('#plots .plot').forEach(q => q.classList.toggle('target', +q.dataset.ix === over && over !== drag.ix));
  }
}
function up(e) {
  if (!drag || e.pointerId !== drag.id) return;
  clearTimeout(drag.timer);
  const d = drag; drag = null;
  $('scr-home').classList.remove('moving');
  if (d.held) {
    if (d.over >= 0 && d.over !== d.ix) { swapPlots(d.ix, d.over); }
    else scene();
    return;
  }
  if (d.moved || e.type === 'pointercancel') return;
  const id = d.el.dataset.id;
  if (id === MANSION) nav('mansion'); else openPillar(id);
}

function render() { top(); scene(); }

export function initHome(navigate) {
  nav = navigate;
  $('scr-home').innerHTML = `
    <svg id="homeScene" class="scene" preserveAspectRatio="xMidYMin slice" aria-label="Her town"></svg>
    <div class="hometop" id="homeTop"></div>
    <div class="homeocha" id="homeOcha" role="button" aria-label="Ocha. Tap for another word."></div>
    <div class="homesay" id="homeSay" aria-live="polite"></div>
    <div class="homeplay">
      <button class="playbtn" id="homePlay"><span>Play</span><em>match 3</em></button>
      <button class="playbtn jog" id="homeJog">${ICON.jog}<span>Jog</span></button>
    </div>`;
  const sv = $('homeScene');
  sv.addEventListener('pointerdown', down); sv.addEventListener('pointermove', move);
  sv.addEventListener('pointerup', up); sv.addEventListener('pointercancel', up);
  sv.addEventListener('contextmenu', e => e.preventDefault());
  sv.addEventListener('keydown', e => { const el = e.target.closest('.plot'); if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); el.dataset.id === MANSION ? nav('mansion') : openPillar(el.dataset.id); } });
  $('homeTop').addEventListener('click', e => {
    const c = e.target.closest('[data-pillar]');
    if (c) openPillar(c.dataset.pillar);
    else if (e.target.closest('#homeTitle')) nav('mansion', 'titles');
  });
  $('homePlay').onclick = () => nav('counter');
  $('homeJog').onclick = () => nav('jog');
  $('homeOcha').onclick = () => say(pickLine());
  window.addEventListener('resize', () => { if ($('scr-home').classList.contains('on')) scene(); });
  on(what => {
    if (what === 'tick') return;
    if (!$('scr-home').classList.contains('on')) return;
    if (what === 'gain' || what === 'patch' || what === 'focus') { purse(); return; }
    render();
  });
  let lastSeen = 0;
  return {
    show(why) {
      render();
      showOcha($('homeOcha'), { scene: 'home' });
      const back = Date.now() - lastSeen > 30 * 60e3; lastSeen = Date.now();
      say(pickLine(why || (back ? 'back' : undefined)));
      // a title she has not been told about yet
      const got = titlesEarned(S.levels);
      if (got.length > (S.titles || 0)) announce(got[got.length - 1], got.length);
    },
    hide() { clearTimeout(lineTimer); },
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
