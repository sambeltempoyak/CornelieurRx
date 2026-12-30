// "Picture quality": which set of her files this device plays with. On every device; nothing heavy travels before it is chosen here (docs/laptop.md).
import { sheet, toast } from './dom.js';
import { quality, setQuality, onLaptop } from './device.js';
import { finerState as F, ochaPace } from './ocha.js';
import { every } from './rest.js';
import { kitHolds, clearKit } from '../core/kit.js';

const GEM = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4.500h10l4 5L12 20 3 9.500z"/><path d="M3 9.500h18M9 9.500L12 20l3-10.500M9 9.500l3-5 3 5"/></svg>';
// size: what it weighed on 30 December 2026, for when the server cannot be asked. chip: graphics memory of one outfit's picture, 4 bytes a point and a third more for its small copies.
export const SETS = [
  { id: 'light', name: 'Phone set', tris: '17,000 triangles an outfit, 50,000 a gown. 1K pictures', size: 23e6, chip: 6, runs: 'Light. Made for every phone.' },
  { id: 'hd', name: 'Laptop set', tris: '50,000 triangles. 4K pictures', size: 48e6, chip: 90, runs: 'Heavier. Made for a laptop.' },
  { id: 'max', name: 'Better quality', tris: '100,000 triangles. 4K pictures', size: 91e6, chip: 90, runs: 'The heaviest.' },
];
export const mb = n => `${n > 0 && n < 1e6 ? 1 : Math.round(n / 1e6)} MB`;
// What stands under the choice. picked: the card she looks at; on: the set in use; h: { of, here } of the picked one, or null.
export function words(picked, on, h, f) {
  if (picked !== on) {
    const s = SETS.find(x => x.id === picked), left = Math.max(0, ((h && h.of) || s.size) - ((h && h.here) || 0));
    return picked === 'light' || left < 1e6 ? 'It is on this device already.' : `This fetches ${mb(left)}, once. Wi-Fi is best. You can play on meanwhile.`;
  }
  if (on === 'light') return 'You are playing with this set.';
  if (f.none) return 'These files are not here yet. They come by themselves another day, when you open the game.';
  return !f.of || f.here < f.of ? `On their way${f.of ? `: ${f.here} of ${f.of}` : ''}. You can play on.` : 'You are playing with this set. All of it is here.';
}
// Is there room for so many bytes? Where the browser does not say, yes.
async function room(bytes) { try { const e = await navigator.storage.estimate(); return !e.quota || e.quota - e.usage > bytes * 1.1; } catch (e) { return true; } }

let btn = null;
// One small round button beside the sound and the full screen.
export function qualityButton() {
  if (btn) return btn;
  btn = document.createElement('button'); btn.className = 'sndbtn qualbtn'; btn.type = 'button'; btn.innerHTML = GEM; btn.setAttribute('aria-label', 'Picture quality');
  const paint = () => btn.classList.toggle('on', quality() === 'max');
  btn.addEventListener('click', e => { e.stopPropagation(); openQuality(); }); window.addEventListener('crx-quality', paint); paint();
  return btn;
}
export function openQuality() {
  const holds = {}, $ = s => el.querySelector(s); let picked = quality(), clock = null, open = true;
  const card = s => `<button class="qset" type="button" role="radio" data-set="${s.id}"><i></i><b>${s.name}</b><em></em><span>${s.tris}</span><small>${s.runs} About ${s.chip} MB of graphics memory for each outfit.</small></button>`;
  const paint = () => {
    const on = quality(), use = $('#qUse'), h = holds[picked], coming = picked === on && on !== 'light' && !F.none && (!F.of || F.here < F.of);
    for (const s of SETS) { const c = $(`[data-set=${s.id}]`), k = holds[s.id]; c.setAttribute('aria-checked', s.id === picked); c.querySelector('em').textContent = s.id === on ? `${mb((k && k.of) || s.size)} · in use` : mb((k && k.of) || s.size); }
    $('#qWords').textContent = words(picked, on, h, F); $('#qBar').hidden = !coming; $('#qBar i').style.width = `${F.of ? Math.round(F.here / F.of * 100) : 0}%`;
    use.hidden = picked === on; use.textContent = `Use the ${SETS.find(s => s.id === picked).name.toLowerCase()}`; if (picked === 'max') use.textContent = 'Use better quality';
    // what lies here and is not in use may go
    $('#qClear').innerHTML = SETS.filter(s => s.id !== 'light' && s.id !== on && holds[s.id] && holds[s.id].here > 1e5).map(s => `<button class="btn ghost small" type="button" data-clear="${s.id}">Delete the ${s.name.toLowerCase()} files from this device, ${mb(holds[s.id].here)}</button>`).join('');
    const p = ochaPace(); $('#qPace').textContent = p ? `Here and now: ${p.fps} pictures a second. ${p.fps >= 27 ? 'That is full speed.' : p.fps >= 20 ? 'Full speed is 30, so this is a little heavy for this device.' : 'Full speed is 30. A lighter set would run better here.'}` : '';
  };
  const weigh = async () => { await Promise.all(SETS.map(async s => { const h = await kitHolds(s.id === 'light' ? 'kit' : s.id).catch(() => null); if (h) holds[s.id] = h; else delete holds[s.id]; })); if (open) paint(); };
  const news = () => { paint(); if (F.of && F.here >= F.of) weigh(); }, turned = () => { paint(); weigh(); };
  const done = () => { open = false; clock(); window.removeEventListener('crx-finer', news); window.removeEventListener('crx-quality', turned); };
  const el = sheet(`<span class="eyebrow">This device</span><h2>Picture quality</h2><div class="qsets" role="radiogroup" aria-label="Picture quality">${SETS.map(card).join('')}</div>
    <p id="qWords" aria-live="polite"></p><div class="qbar" id="qBar" hidden><i></i></div><button class="btn" id="qUse" type="button" hidden></button><div id="qClear"></div>
    <p class="muted" id="qPace"></p>${onLaptop() ? '<p class="muted">Better quality also brings richer light: soft shadows and reflections.</p>' : '<p class="muted">The heavier sets are not tried on every phone or tablet. If the game closes by itself, it opens again with the phone set.</p>'}`, { closed: done });
  window.addEventListener('crx-finer', news); window.addEventListener('crx-quality', turned); clock = every(1500, paint); paint(); weigh();
  el.addEventListener('click', async e => {
    const c = e.target.closest('[data-set]'), x = e.target.closest('[data-clear]');
    if (c) { picked = c.dataset.set; paint(); }
    else if (x) { x.disabled = true; try { await clearKit(x.dataset.clear); toast('Deleted. Your game and her clothes are untouched.'); } catch (err) { toast('That did not work. Please try again.'); } weigh(); }
    else if (e.target.closest('#qUse')) {
      const s = SETS.find(q => q.id === picked), h = holds[picked] || { of: s.size, here: 0 };
      if (picked !== 'light' && !await room(h.of - h.here)) { toast(`There is no room for it here: it needs ${mb(h.of - h.here)}.`); return; }
      if (!setQuality(picked)) toast('This browser does not let the game remember that.');
    }
  });
}
