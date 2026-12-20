/* WARDROBE + CODEX. Paid from her purse only. */
import { $, esc, fmt, toast } from '../../ui/ui.js';
import { FITS } from '../../data/fits.js';
import { MEDICINES } from '../../data/content.js';
import { avatarSVG } from '../../avatar/avatar.js';

let G;
export function initWardrobe(game) { G = game; }

export function renderWardrobe() {
  const S = G.S;
  $('fits').innerHTML = FITS.map(f => {
    const own = S.owned.includes(f.id), on = S.wear === f.id;
    return `<div class="fit"><div class="sw">${avatarSVG(f.id, { height: 84, legs: false })}</div><div class="nm">${esc(f.name)}</div>
      <div class="pr">${own ? (on ? 'Wearing' : 'Owned') : fmt(f.price)}</div>
      ${own ? `<button class="btn small ${on ? 'ghost' : ''}" data-w="${f.id}" ${on ? 'disabled' : ''}>${on ? 'On her' : 'Wear'}</button>`
            : `<button class="btn small" data-b="${f.id}" ${S.purse < f.price ? 'disabled' : ''}>Buy</button>`}</div>`;
  }).join('');
  $('fits').querySelectorAll('[data-w]').forEach(b => b.onclick = () => { S.wear = b.dataset.w; G.commit(); renderWardrobe(); });
  $('fits').querySelectorAll('[data-b]').forEach(b => b.onclick = () => {
    const f = FITS.find(x => x.id === b.dataset.b); if (S.purse < f.price) return;
    S.purse -= f.price; S.owned.push(f.id); S.wear = f.id; G.commit(); renderWardrobe(); toast(f.name + ' is hers now');
  });
  const meds = MEDICINES.filter(m => S.seen[m.id]).map(m => `<div><b style="color:${m.col}">${esc(m.name)}</b> · ${esc(m.group)}<br>${esc(m.why)}</div>`);
  const facts = Object.values(S.facts).map(f => `<div>☼ ${esc(f)}</div>`);
  $('codex').innerHTML = meds.concat(facts).join('') || '<div class="muted">Empty so far. Help a patient or go for a run.</div>';
}
