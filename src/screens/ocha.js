// Her room: the wardrobe, her notebook, the reading list.
import { S, on, buyOutfit, wear, reset } from '../core/store.js';
import { OUTFITS, HEROINE } from '../content/outfits.js';
import { MEDS, HAZARDS } from '../content/medicines.js';
import { SOURCES } from '../content/sources.js';
import { cascade, rankOf } from '../sim/town.js';
import { $, fmt, esc, toast, sheet, closeSheet } from '../ui/dom.js';
import { ICON, medIcon } from '../ui/icons.js';
import { avatar } from '../ui/avatar.js';

function render() {
  const treated = Math.round(cascade(S.levels).treated), rank = rankOf(S.health);
  const meds = MEDS.filter(m => S.seenMeds[m.id]);
  const lessons = HAZARDS.filter(h => S.lessons[h.id]);
  $('scr-ocha').innerHTML = `
  <div class="stage"><div>${avatar(S.wear, 170, 'happy')}</div>
    <div class="say"><span class="eyebrow">${HEROINE} · pharmacist of the ${rank.name.toLowerCase()}</span>
    <h2>${treated} of 100 neighbours get well, after ${S.shifts} ${S.shifts === 1 ? 'shift' : 'shifts'}.</h2>
    <p class="muted">One purse pays for the town and for her wardrobe. What she wears here, she wears at the counter.</p></div></div>
  <h2 class="sec">Wardrobe</h2>
  <div class="fits">${OUTFITS.map(o => {
    const own = S.owned.includes(o.id), wearing = S.wear === o.id;
    return `<div class="fit"><div class="sw">${avatar(o.id, 88)}</div><div class="nm">${esc(o.name)}</div>
      <div class="pr">${own ? (wearing ? 'Wearing' : 'Owned') : `${fmt(o.price)} coins`}</div>
      ${own ? `<button class="btn small ${wearing ? 'ghost' : ''}" data-wear="${o.id}" ${wearing ? 'disabled' : ''}>${wearing ? 'On her' : 'Wear'}</button>`
        : `<button class="btn small" data-buy="${o.id}" ${S.coins < o.price ? 'disabled' : ''}>Buy</button>`}</div>`;
  }).join('')}</div>
  <h2 class="sec">Notebook</h2>
  <div class="notes">${meds.length + lessons.length === 0 ? '<div class="muted">Empty so far. Every medicine she dispenses is written down here.</div>' : ''}
    ${meds.map(m => `<div class="row"><span style="width:26px;height:26px;flex:none">${medIcon(m)}</span><span><b>${esc(m.name)}</b> · ${esc(m.group)}<br>${esc(m.why)}</span></div>`).join('')}
    ${lessons.map(h => `<div class="row"><span style="width:22px;height:22px;flex:none;color:var(--rose)">${ICON.flag}</span><span><b>${esc(h.hist)}</b><br>${esc(h.lesson)}</span></div>`).join('')}
  </div>
  <h2 class="sec">Reading list</h2>
  <p class="muted">Everything the town says about the real world comes from here. “Read” means the figure was checked on the page itself.</p>
  <div class="notes">${Object.values(SOURCES).map(s => `<div class="src"><i class="${s.checked ? 'ok' : ''}">${s.checked ? 'Read' : 'To check'}</i><span>${esc(s.cite)} <a href="${s.url}" target="_blank" rel="noopener">Open</a></span></div>`).join('')}</div>
  <div><button class="btn ghost small" id="resetBtn">Start the town again</button></div>`;
}

export function initOcha() {
  const scr = $('scr-ocha');
  scr.addEventListener('click', e => {
    const w = e.target.closest('[data-wear]'), b = e.target.closest('[data-buy]');
    if (w) wear(w.dataset.wear);
    if (b) { const o = OUTFITS.find(x => x.id === b.dataset.buy); if (buyOutfit(o)) toast(`${o.name} is hers now.`); }
    if (e.target.id === 'resetBtn') {
      const el = sheet(`<h2>Start the town again?</h2><p>This clears the purse, the buildings, the wardrobe and the notebook on this device.</p>
        <div class="row"><button class="btn ghost" id="no" style="flex:1">Keep my town</button><button class="btn" id="yes" style="flex:1;background:var(--rose)">Start again</button></div>`);
      el.querySelector('#no').onclick = closeSheet;
      el.querySelector('#yes').onclick = () => { closeSheet(); reset(); };
    }
  });
  on(what => { if (what !== 'tick' && scr.classList.contains('on')) render(); });
  return { show: render };
}
