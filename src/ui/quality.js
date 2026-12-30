// "Better quality", on a laptop only: the finest set of her clothes, and the richer light of ui/ocha3d.js. A click brings it, a click takes it back.
import { sheet, toast } from './dom.js';
import { dense, best, setBest } from './device.js';
import { finerState as F } from './ocha.js';

const GEM = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4.500h10l4 5L12 20 3 9.500z"/><path d="M3 9.500h18M9 9.500L12 20l3-10.500M9 9.500l3-5 3 5"/></svg>';
let btn = null;
// One small round button beside the sound and the full screen. null on a phone.
export function qualityButton() {
  if (btn || !dense()) return btn;
  btn = document.createElement('button'); btn.className = 'sndbtn qualbtn'; btn.type = 'button'; btn.innerHTML = GEM;
  const paint = () => { btn.setAttribute('aria-label', best() ? 'Better quality is on' : 'Better quality'); btn.classList.toggle('on', best()); };
  btn.addEventListener('click', e => { e.stopPropagation(); openQuality(); }); window.addEventListener('crx-quality', paint); paint();
  return btn;
}
export const words = (on, f) => (!on ? 'Her clothes are in 4K, as on every laptop. Better quality brings a finer set, about 100 MB, once, and richer light: soft shadows and reflections.'
  : f.none ? 'The finer clothes are not here yet. They come by themselves another day, when you open the game.'
    : !f.of || f.here < f.of ? `The finer clothes are coming${f.of ? `: ${f.here} of ${f.of}` : ''}. You can play on.` : 'Every outfit is in its finest set.');
function openQuality() {
  const paint = () => {
    const on = best(), part = on && F.of && !F.none ? F.here / F.of : 0; el.querySelector('#qWords').textContent = words(on, F);
    el.querySelector('#qBar').hidden = !on || F.none || (F.of && F.here >= F.of); el.querySelector('#qBar i').style.width = `${Math.round(part * 100)}%`;
    const b = el.querySelector('#qTurn'); b.textContent = on ? 'Back to normal quality' : 'Better quality'; b.classList.toggle('ghost', on);
  };
  const done = () => { window.removeEventListener('crx-finer', paint); window.removeEventListener('crx-quality', paint); };
  const el = sheet(`<span class="eyebrow">This laptop</span><h2>Picture quality</h2><p id="qWords" aria-live="polite"></p><div class="qbar" id="qBar" hidden><i></i></div>
    <div class="row"><button class="btn" id="qTurn" style="flex:1"></button></div><p class="muted">If she moves less smoothly, go back to normal. What was fetched stays on this laptop until you sign out.</p>`, { closed: done });
  window.addEventListener('crx-finer', paint); window.addEventListener('crx-quality', paint); paint();
  el.querySelector('#qTurn').onclick = () => { if (!setBest(!best())) toast('This browser does not let the game remember that.'); };
}
