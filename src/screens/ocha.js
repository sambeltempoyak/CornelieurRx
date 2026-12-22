// Her room: the wardrobe, her notebook, the reading list.
import { S, on, buyOutfit, wear, reset } from '../core/store.js';
import { OUTFITS, HEROINE } from '../content/outfits.js';
import { MEDS, CLASSES } from '../content/formulary.js';
import { SOURCES } from '../content/sources.js';
import { rankOf, stagesBuilt } from '../sim/campus.js';
import { gbp } from '../sim/economy.js';
import { $, fmt, esc, toast, sheet, closeSheet } from '../ui/dom.js';
import { ICON, classIcon } from '../ui/icons.js';
import { avatar } from '../ui/avatar.js';
import { serverCard, openServer } from './server.js';
import { accountCard, openAccount } from './account.js';
import { onAccount } from '../core/account.js';

function render() {
  const rank = rankOf(stagesBuilt(S.levels));
  const meds = MEDS.filter(m => S.seenMeds[m.id]);
    $('scr-ocha').innerHTML = `
  <div class="stage"><div>${avatar(S.wear, 170, 'happy')}</div>
    <div class="say"><span class="eyebrow">${HEROINE} · ${esc(rank.name)}</span>
    <h2>${meds.length} of ${MEDS.length} medicines dispensed, after ${S.shifts} ${S.shifts === 1 ? 'shift' : 'shifts'}.</h2>
    <p class="muted">One purse pays for her campus and for her wardrobe. What she wears here, she wears at the counter.</p></div></div>
  ${accountCard()}
  <h2 class="sec">Wardrobe</h2>
  <div class="fits">${OUTFITS.map(o => {
    const own = S.owned.includes(o.id), wearing = S.wear === o.id;
    return `<div class="fit"><div class="sw">${avatar(o.id, 88)}</div><div class="nm">${esc(o.name)}</div>
      <div class="pr">${own ? (wearing ? 'Wearing' : 'Owned') : gbp(o.price)}</div>
      ${own ? `<button class="btn small ${wearing ? 'ghost' : ''}" data-wear="${o.id}" ${wearing ? 'disabled' : ''}>${wearing ? 'On her' : 'Wear'}</button>`
        : `<button class="btn small" data-buy="${o.id}" ${S.coins < o.price ? 'disabled' : ''}>Buy</button>`}</div>`;
  }).join('')}</div>
  <h2 class="sec">Formulary notebook</h2>
  <p class="muted">Sorted by ATC class, the code most formularies use. Every medicine she dispenses is written in.</p>
  <div class="notes">${CLASSES.map(c => {
    const got = MEDS.filter(m => m.cls === c.id && S.seenMeds[m.id]);
    const all = MEDS.filter(m => m.cls === c.id).length;
    return `<div class="row"><span style="width:26px;height:26px;flex:none">${classIcon(c)}</span><span><b>${c.id} · ${esc(c.full)}</b> · ${got.length} of ${all}${got.map(m => `<br><b>${esc(m.name)}</b>${m.atc ? ` (${esc(m.atc)})` : ''}: ${esc(m.why)}`).join('')}</span></div>`;
  }).join('')}
  </div>
  <h2 class="sec">Reading list</h2>
  <p class="muted">Everything the game says about the real world comes from here. “Read” means the figure was checked on the page itself.</p>
  <div class="notes">${Object.values(SOURCES).map(s => `<div class="src"><i class="${s.checked ? 'ok' : ''}">${s.checked ? 'Read' : 'To check'}</i><span>${esc(s.cite)} <a href="${s.url}" target="_blank" rel="noopener">Open</a></span></div>`).join('')}</div>
  <h2 class="sec">Settings</h2>
  ${serverCard()}
  <div><button class="btn ghost small" id="resetBtn">Start the campus again</button></div>`;
}

export function initOcha() {
  const scr = $('scr-ocha');
  scr.addEventListener('click', e => {
    const w = e.target.closest('[data-wear]'), b = e.target.closest('[data-buy]');
    if (w) wear(w.dataset.wear);
    if (b) { const o = OUTFITS.find(x => x.id === b.dataset.buy); if (buyOutfit(o)) toast(`${o.name} is hers now.`); }
    if (e.target.closest('#serverBtn')) openServer();
    if (e.target.closest('#accBtn')) openAccount();
    if (e.target.id === 'resetBtn') {
      const el = sheet(`<h2>Start the campus again?</h2><p>This clears the purse, the buildings, the wardrobe and the notebook on this device.</p>
        <div class="row"><button class="btn ghost" id="no" style="flex:1">Keep my town</button><button class="btn" id="yes" style="flex:1;background:var(--rose)">Start again</button></div>`);
      el.querySelector('#no').onclick = closeSheet;
      el.querySelector('#yes').onclick = () => { closeSheet(); reset(); };
    }
  });
  on(what => { if (what !== 'tick' && scr.classList.contains('on')) render(); });
  onAccount(() => { if (scr.classList.contains('on')) render(); });
  return { show: render };
}
