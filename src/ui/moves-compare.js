// ?moves=compare: the two ways her shelf and her window seat can come in, side by side on the phone that opens it, with the time between
// pictures. Not linked from the game.
import { waysIn, setWaysIn, flowing } from './flow.js';

const NAMES = { wardrobe: 'Wardrobe', plushies: 'Plushies', mansion: 'Journal' }, wait = ms => new Promise(r => setTimeout(r, ms));
export function compare(travel, current) {
  const el = document.createElement('div'); el.className = 'mvc'; document.body.appendChild(el); const seen = []; let busy = false;
  const draw = (note = '') => { el.innerHTML = `<div class="mvc-how">${[['live', 'A. Live'], ['still', 'B. Still picture first']].map(([k, n]) => `<button data-how="${k}" class="${waysIn() === k ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div class="mvc-go">${Object.entries(NAMES).map(([k, n]) => `<button data-to="${k}">${n}</button>`).join('')}</div><p>${note || 'Pick a way, then a page. It plays from the town.'}</p>${seen.length ? '<button class="mvc-copy" data-copy="1">Copy the numbers</button>' : ''}`; };
  // the time between two pictures, from the tap until a second after the page stands
  async function run(to) {
    if (busy) return; busy = true; draw('Going to the town first');
    if (current() !== 'home') { travel('home'); await wait(1600); } while (flowing()) await wait(50); await wait(900);
    el.classList.add('quiet'); const gaps = []; let last = 0, on = true; const f = t => { if (last) gaps.push(t - last); last = t; if (on) requestAnimationFrame(f); }; requestAnimationFrame(f);
    travel(to); await wait(100); while (flowing()) await wait(30); await wait(1000); on = false;
    const sum = gaps.reduce((a, b) => a + b, 0), s = gaps.slice().sort((a, b) => a - b), line = `${NAMES[to]}${to === 'wardrobe' ? '' : waysIn() === 'live' ? ' A' : ' B'}: ${Math.round(gaps.length / sum * 1000)} pictures a second, slow ones ${Math.round(s[Math.floor(s.length * .95)])} ms, slowest ${Math.round(s[s.length - 1])} ms`;
    seen.push(line); busy = false; el.classList.remove('quiet'); draw(line);
  }
  el.onclick = async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.how) { setWaysIn(b.dataset.how); draw(); } else if (b.dataset.to) run(b.dataset.to);
    else if (b.dataset.copy) { try { await navigator.clipboard.writeText(`Page changes on ${innerWidth}x${innerHeight} at ${devicePixelRatio}x. ${seen.join(' | ')}`); b.textContent = 'Copied'; } catch (x) { b.textContent = 'Could not copy: a screenshot will do'; } } };
  draw();
}
