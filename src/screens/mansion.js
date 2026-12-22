// Her mansion: the wardrobe, her titles, the card room where real dilemmas
// are decided, and her study (notebook, reading list, settings).
import { S, on, reset } from '../core/store.js';
import { MEDS, CLASSES } from '../content/formulary.js';
import { SOURCES } from '../content/sources.js';
import { TITLES } from '../content/titles.js';
import { PILLAR, TOTAL_LEVELS } from '../content/pillars.js';
import { stagesBuilt, titleMet, titleGaps, titleOf, mansionStage } from '../sim/campus.js';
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

const TABS = [['wardrobe', 'Wardrobe'], ['titles', 'Titles'], ['cards', 'Cards'], ['study', 'Study']];
let tab = 'wardrobe', nav = null, toggles = null;

function titles() {
  const built = stagesBuilt(S.levels), now = titleOf(S.levels);
  const next = TITLES.find(t => !titleMet(S.levels, t));
  const row = t => {
    const got = titleMet(S.levels, t), g = titleGaps(S.levels, t), isNext = t === next;
    const needs = g.pillars.length === 8 ? [`<i class="${g.pillars.every(x => x.have >= x.need) ? 'ok' : ''}">every pillar at level ${g.pillars[0].need}</i>`]
      : g.pillars.map(x => `<i class="${x.have >= x.need ? 'ok' : ''}">${esc(PILLAR[x.id].short)} ${x.need}</i>`);
    return `<li class="${got ? 'got' : isNext ? 'next' : ''}"><span class="medal">${got ? ICON.star : t.at}</span><div><b>${esc(t.name)}</b>
      <span>${esc(t.meaning)}</span>${got ? '' : `<span class="needs"><i class="${built >= t.at ? 'ok' : ''}">${t.at} levels</i>${needs.join('')}</span>`}
      ${isNext ? `<div class="rankbar"><i style="width:${Math.min(100, 100 * built / t.at)}%"></i></div>` : ''}</div></li>`;
  };
  return `<div class="thead"><svg viewBox="0 0 200 220" aria-hidden="true"><polygon points="0,170 100,120 200,170 100,220" fill="#DDEBCF"/>${mansionSvg(mansionStage(S.levels))}</svg>
      <div><span class="eyebrow">${built} of ${TOTAL_LEVELS} levels</span><h2>${esc(now ? now.name : 'No title yet')}</h2>
      <p class="muted">${now ? esc(now.meaning) : 'A title comes every five levels, when the right pillars carry it.'}</p></div></div>
    <ol class="titles">${TITLES.map(row).join('')}</ol>`;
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
  else if (tab === 'wardrobe') mountWardrobe(body);   // her dressing room keeps itself up to date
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
