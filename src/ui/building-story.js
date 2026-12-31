// The story of a building, on five small pages that are swiped, like that of a medicine in the study: what is bought, a real
// story, the discourse, the building, and something to take along. Opened from the card in the town (spot.js) and from the
// ledger; the arrows go through the buildings of that part of her work she has. The words are a file of their own, fetched the
// first time one is read; until they come, or when they cannot, the shorter words of pillars.js stand in.
import { S } from '../core/store.js';
import { PILLAR, MAX_LEVEL } from '../content/pillars.js';
import { esc, sheet, closeSheet } from './dom.js';
import { layPages, paras } from './leaves.js';
import { SYMBOL, picOf, after, story, lesson } from './building-words.js';

let told = null;
const words = () => told || (told = import('../content/investment-cards.js').then(m => m.CARDS).catch(() => { told = null; return {}; }));

const source = ([cite, url]) => (url ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(cite)}</a>` : `<em>${esc(cite)}</em>`);
function pagesOf(id, n, t) {
  if (!t) return [{ title: 'Its story', html: `<p>${story(id, n)}</p>` }, { title: 'Worth knowing', html: `<p>${lesson(id, n)}</p>` }];
  const [from, ...cards] = t, src = `<details class="lf-src"><summary>Where this was read</summary>${from.map(source).join('')}</details>`;
  return cards.map(([title, text], i) => ({ title, html: paras(text) + (i === cards.length - 1 ? src : '') }));
}

// entry: 'rnd:3'. closed: called when it is put away.
export function openStory(entry, closed) {
  const [id, first] = entry.split(':'), p = PILLAR[id], built = Math.max(+first, S.levels[id] || 0); let n = +first, keys = null;
  const el = sheet(`<div class="dr read"><div class="dr-head"><i><svg viewBox="0 0 24 24" fill="none" stroke="#FFEBD2" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SYMBOL[id]}</svg></i><h2>${esc(p.full)}</h2></div>
    <div class="dr-leaf"></div></div>`, { closed });
  el.classList.add('drawersheet', 'reading', 'deed');
  const leaf = el.querySelector('.dr-leaf');
  const lay = async () => {
    const l = p.levels[n - 1], me = n;
    leaf.innerHTML = `<div class="lf-top"><img alt="" src="${picOf(id, n)}"><div><h3 tabindex="-1">${esc(l.building)}</h3><small>${after(l)} · <span class="nw">${n} of ${MAX_LEVEL}</span></small></div></div>
      <div class="lf-text" aria-live="polite"></div>
      <div class="lf-foot">${built > 1 ? '<button data-turn="-1" aria-label="The building before"></button>' : ''}<button data-turn="0">Put it away</button>${built > 1 ? '<button data-turn="1" aria-label="The next building"></button>' : ''}</div>`;
    keys = null; leaf.querySelector('h3').focus({ preventScroll: true });
    const t = (await words())[`${id}:${n}`]; if (me !== n || !el.isConnected) return;
    keys = layPages(leaf.querySelector('.lf-text'), pagesOf(id, n, t));
  };
  leaf.addEventListener('keydown', e => { if (keys) keys(e); });
  leaf.addEventListener('click', e => {
    const b = e.target.closest('[data-turn]'); if (!b) return;
    if (+b.dataset.turn) { n = (n - 1 + +b.dataset.turn + built) % built + 1; lay(); } else closeSheet();
  });
  lay();
}
