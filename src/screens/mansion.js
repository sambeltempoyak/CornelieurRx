// Her mansion: the wardrobe, her titles, the card room where real dilemmas
// are decided, and her study (notebook, reading list, settings).
import { S, on, reset } from '../core/store.js';
import { MEDS, CLASSES } from '../content/formulary.js';
import { SOURCES } from '../content/sources.js';
import { TITLES } from '../content/titles.js';
import { PILLAR, TOTAL_LEVELS } from '../content/pillars.js';
import { titlesEarned, stagesBuilt, titleMet, titleGaps, titleOf, mansionStage } from '../sim/campus.js';
import { gbp } from '../sim/economy.js';
import { $, esc, toast, sheet, closeSheet } from '../ui/dom.js';
import { ICON, classIcon } from '../ui/icons.js';
import { dressOcha } from '../ui/ocha.js';
import { mountWardrobe, refreshWardrobe, leaveWardrobe } from './wardrobe.js';
import { mansionSvg } from '../ui/buildings/index.js';
import { renderCards } from './committee.js';
import { serverCard, openServer } from './server.js';
import { accountCard, openAccount } from './account.js';
import { onAccount } from '../core/account.js';
import { soundToggles } from '../ui/sound.js';
import { HONOURS } from '../content/honours.js';
import { honourSvg } from '../ui/shelf-art.js';
import { STATUES, STATUE, statueNext } from '../content/statues.js';
import { statueUrl } from '../ui/statue-art.js';

const SHOW_ALL = (() => { try { return new URLSearchParams(location.search).get('shelf') === 'all'; } catch (e) { return false; } })(); // ?shelf=all shows the full shelf, to judge the design
const TABS = [['wardrobe', 'Wardrobe'], ['titles', 'Shelf'], ['cards', 'Cards'], ['study', 'Study']];
let tab = 'wardrobe', nav = null, toggles = null;

// Her achievements: a shelf of twenty-four things, one for each title. What she
// has not earned is an empty place; each piece opens its story.
function titles() {
  const built = stagesBuilt(S.levels), now = titleOf(S.levels), all = SHOW_ALL;
  const next = TITLES.find(t => !titleMet(S.levels, t));
  const piece = t => { const got = all || titleMet(S.levels, t);
    return `<button class="piece ${got ? 'got' : ''} ${t === next && !all ? 'next' : ''}" data-honour="${t.at}" aria-label="${got ? esc(t.name) : 'Not earned yet: at ' + t.at + ' levels'}"><svg viewBox="0 0 60 72" aria-hidden="true">${got ? '<ellipse cx="24" cy="70" rx="22" ry="3" fill="url(#shShade)"/>' : ''}${honourSvg(HONOURS[t.at], got)}</svg><em>${got ? esc(t.name) : t.at}</em></button>`; };
  const rows = []; for (let i = 0; i < TITLES.length; i += 4) rows.push(TITLES.slice(i, i + 4));
  return `<div class="shelfhead"><span class="eyebrow">${all ? TITLES.length : titlesEarned(S.levels).length} of ${TITLES.length} on the shelf · ${built} of ${TOTAL_LEVELS} levels</span><h2>${esc(now ? now.name : 'An empty shelf, for now')}</h2>
      <p class="muted">${next && !all ? `Next: at ${next.at} levels.` : 'Every place is filled.'}</p></div>
    <svg width="0" height="0" style="position:absolute"><defs><linearGradient id="shShade" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#3A2A4A" stop-opacity=".45"/><stop offset="1" stop-color="#C8705C" stop-opacity="0"/></linearGradient></defs></svg>
    <div class="shelf">${rows.map(r => `<div class="board">${r.map(piece).join('')}</div>`).join('')}</div>${finds()}`;
}
// What she has come upon while jogging: thirty statues of London. Only an outline until she finds one.
function finds() {
  const have = S.statues || [], all = SHOW_ALL, n = all ? STATUES.length : have.length, next = statueNext(have), km = (S.jogTotal || 0) / 1000;
  const piece = s => { const got = all || have.includes(s.id);
    return `<button class="find ${got ? 'got' : ''}" data-statue="${s.id}" aria-label="${got ? esc(s.name) : 'Not found yet'}"><img src="${statueUrl(s.id)}" alt="" loading="lazy" draggable="false"><em>${got ? esc(s.name) : '?'}</em></button>`; };
  const rows = []; for (let i = 0; i < STATUES.length; i += 5) rows.push(STATUES.slice(i, i + 5));
  return `<div class="shelfhead finds"><span class="eyebrow">${n} of ${STATUES.length} found on her jogs · ${km < 10 ? km.toFixed(2) : km.toFixed(1)} km in all</span><h2>Statues of London</h2>
      <p class="muted">${next && !all ? `They wait along the river, further and further apart. The next one at about ${next.km} km.` : 'She has found them all.'}</p></div>
    <div class="shelf">${rows.map(r => `<div class="board five">${r.map(piece).join('')}</div>`).join('')}</div>`;
}
function openStatue(id) {
  const s = STATUE[id]; if (!s) return; const got = SHOW_ALL || (S.statues || []).includes(id);
  sheet(`<div class="honour statue"><img class="${got ? '' : 'sil'}" src="${statueUrl(id)}" alt=""><div><span class="eyebrow">${got ? (s.med ? 'Medicine and pharmacy' : 'Found on a jog') : 'Not found yet'}</span><h2>${got ? esc(s.name) : 'Somewhere along the river'}</h2>${got ? `<span class="muted">${esc(s.by)} · ${esc(s.place)} · ${esc(s.year)}</span>` : ''}</div></div>
    ${got ? `<div class="real"><span class="eyebrow">Its story</span><span>${esc(s.story)}</span></div>` : `<p class="muted">It comes by once she has jogged about ${s.km} km in all. So far: ${((S.jogTotal || 0) / 1000).toFixed(2)} km.</p>`}`);
}
function openHonour(at) {
  const t = TITLES.find(x => x.at === at), h = HONOURS[at]; if (!t) return;
  const got = SHOW_ALL || titleMet(S.levels, t), g = titleGaps(S.levels, t), built = stagesBuilt(S.levels);
  const needs = g.pillars.length === 8 ? [`<i class="${g.pillars.every(x => x.have >= x.need) ? 'ok' : ''}">every pillar at level ${g.pillars[0].need}</i>`]
    : g.pillars.map(x => `<i class="${x.have >= x.need ? 'ok' : ''}">${esc(PILLAR[x.id].short)} ${x.need}</i>`);
  const why = g.pillars.length === 8 ? 'every part of her work' : g.pillars.map(x => PILLAR[x.id].full).join(g.pillars.length > 2 ? ', ' : ' and ');
  sheet(`<div class="honour"><svg viewBox="0 0 60 72" aria-hidden="true">${honourSvg(h, got)}</svg><div><span class="eyebrow">${got ? 'On her shelf' : 'An empty place'} · ${t.at} levels</span><h2>${got ? esc(t.name) : 'Not hers yet'}</h2>${got ? `<p class="learn">${esc(t.meaning)}</p>` : ''}</div></div>
    ${got ? `<div class="real"><span class="eyebrow">Its story</span><span>${esc(h.story)}</span></div><div class="real"><span class="eyebrow">Why it is hers</span><span>It came at ${t.at} levels, carried by ${esc(why)}.</span></div>`
      : `<p class="muted">Something will stand here when she has built ${t.at} levels and these are in place:</p><span class="needs"><i class="${built >= t.at ? 'ok' : ''}">${t.at} levels</i>${needs.join('')}</span>`}`);
}

function study() {
  return `${accountCard()}
  <h2 class="sec">Formulary notebook</h2>
  <p class="muted">Sorted by ATC class, the code most formularies use. Every medicine she dispenses is written in.</p>
  <div class="notes">${CLASSES.map(c => {
    const got = MEDS.filter(m => m.cls === c.id && S.seenMeds[m.id]);
    const all = MEDS.filter(m => m.cls === c.id).length;
    return `<div class="row"><span style="width:26px;height:26px;flex:none">${classIcon(c)}</span><span><b>${c.id} · ${esc(c.full || c.name)}</b> · ${got.length} of ${all}${got.map(m => `<br><b>${esc(m.name)}</b>${m.atc ? ` (${esc(m.atc)})` : ''}: ${esc(m.why)}`).join('')}</span></div>`;
  }).join('')}</div>
  <h2 class="sec">Reading list</h2>
  <div class="notes">${Object.values(SOURCES).map(s => `<div class="src"><i class="${s.checked ? 'ok' : ''}">${s.checked ? 'Read' : 'To check'}</i><span>${esc(s.cite)} <a href="${s.url}" target="_blank" rel="noopener">Open</a></span></div>`).join('')}</div>
  <h2 class="sec">Settings</h2>
  <div id="sndSlot" style="margin-bottom:10px"></div>
  ${serverCard()}
  <div class="row spread"><button class="btn ghost small" id="resetBtn">Start again</button><span class="muted ver">${esc(document.documentElement.dataset.ver || '')}</span></div>`;
}

function render() {
  $('mansionTabs').innerHTML = TABS.map(([id, name]) => `<button data-mtab="${id}" class="${tab === id ? 'on' : ''}" aria-current="${tab === id ? 'page' : 'false'}">${name}${id === 'cards' && S.caseReady ? '<i class="dot"></i>' : ''}</button>`).join('');
  const body = $('mansionBody');
  if (tab === 'cards') { body.innerHTML = '<div id="cardsRoom" class="cards"></div>'; renderCards(); }
  else if (tab === 'wardrobe') mountWardrobe(body, () => { leaveWardrobe(); nav('shops'); });   // her dressing room keeps itself up to date
  else body.innerHTML = tab === 'titles' ? titles() : study();
  body.classList.toggle('room', tab === 'wardrobe');
  if ($('sndSlot')) $('sndSlot').appendChild(toggles || (toggles = soundToggles()));
  body.scrollTop = 0;
}

export function initMansion(navigate) {
  nav = navigate;
  const scr = $('scr-mansion');
  scr.innerHTML = `<header class="mhead"><button class="back" id="mansionBack" aria-label="Back to the town">${ICON.back || '‹'}</button><h1>Her mansion</h1></header>
    <nav class="mtabs" id="mansionTabs" aria-label="Rooms"></nav><div class="mbody" id="mansionBody"></div>`;
  $('mansionBack').onclick = () => { leaveWardrobe(); nav('home'); };
  scr.addEventListener('click', e => {
    const hb = e.target.closest('[data-honour]'); if (hb) { openHonour(+hb.dataset.honour); return; }
    const sb = e.target.closest('[data-statue]'); if (sb) { openStatue(sb.dataset.statue); return; }
    const t = e.target.closest('[data-mtab]'); if (t) { if (tab === 'wardrobe' && t.dataset.mtab !== tab) { leaveWardrobe(); $('mansionBody').innerHTML = ''; } tab = t.dataset.mtab; render(); return; }
    const d = e.target.closest('button'); if (!d) return;
    const ds = d.dataset;
    if (d.id === 'serverBtn') openServer();
    if (d.id === 'accBtn') openAccount();
    if (d.id === 'resetBtn') {
      const el = sheet(`<h2>Start again?</h2><p>This clears the purse, the buildings, the wardrobe and the notebook on this device.</p>
        <div class="row"><button class="btn ghost" id="no" style="flex:1">Keep my town</button><button class="btn" id="yes" style="flex:1;background:var(--rose)">Start again</button></div>`);
      el.querySelector('#no').onclick = closeSheet;
      el.querySelector('#yes').onclick = () => { closeSheet(); reset(); };
    }
  });
  on(what => {
    if (what === 'tick' || !scr.classList.contains('on')) return;
    if (what === 'wardrobe') { dressOcha(); if (tab === 'wardrobe') refreshWardrobe(); return; }
    if (tab !== 'cards') render();
  });
  onAccount(() => { if (scr.classList.contains('on') && tab === 'study') render(); });
  return { show(room) { if (TABS.some(t => t[0] === room)) tab = room; render(); } };
}
