// Her healing plants: the forty of content/herbs.js on her shelf below the statues (screens/mansion.js), a dark shape until she has
// found one on a jog, and the card of each: the plant, a real photograph of it, the part that heals, its story, and the papers it was read in.
import { S } from '../core/store.js';
import { HERBS, HERB, herbNext, forWhat, EVERY } from '../content/herbs.js';
import { stagesBuilt } from '../sim/campus.js';
import { esc, sheet } from '../ui/dom.js';

// The drawings and the cards are fetched when they are first wanted, and kept
let art = null, words = null, parts = null, seen = null;
const drawings = () => art ||= import('../ui/herb-art.js').catch(() => { art = null; return null; });
const cards = () => words ||= Promise.all([import('../content/herb-notes.js'), import('../ui/herb-parts.js'), import('../content/herb-photos.js')]).then(([n, p, f]) => { parts = p; seen = f; return n; }).catch(() => { words = null; return null; });

export function herbShelf(all) {
  const have = S.herbs || [], built = stagesBuilt(S.levels), next = all ? null : herbNext(have), waits = HERBS.filter(h => h.at <= built && !have.includes(h.id)).length;
  const piece = h => { const got = all || have.includes(h.id);
    return `<button class="find ${got ? 'got' : ''}" data-herb="${h.id}" aria-label="${got ? esc(h.name) : 'Not found yet'}"><img data-plant="${h.id}" alt="" draggable="false"><em>${got ? esc(h.name) : '?'}</em></button>`; };
  const rows = []; for (let i = 0; i < HERBS.length; i += 5) rows.push(HERBS.slice(i, i + 5));
  const line = !next ? 'She has found them all.' : waits > 1 ? `There are ${waits} waiting along the river, and they come by one at a time.` : waits ? 'One is waiting along the river, on her next jog.' : `One more for every ${EVERY} buildings in her town, the greatest last. The next one grows when there are ${next.at}.`;
  return `<div class="shelfhead finds"><span class="eyebrow">${all ? HERBS.length : have.length} of ${HERBS.length} found on her jogs</span><h2>Healing plants</h2>
      <p class="muted">Medicine still leans on every one of these. ${line}</p></div>
    <div class="shelf herbs">${rows.map(r => `<div class="board five">${r.map(piece).join('')}</div>`).join('')}</div>`;
}
// The plants are drawn board by board, as each comes near the screen
let eye = null;
export function drawHerbs(root) {
  if (eye) eye.disconnect(); eye = null;
  const boards = root.querySelectorAll('.shelf.herbs .board'); if (!boards.length) return;
  eye = new IntersectionObserver(seen => seen.filter(e => e.isIntersecting).forEach(e => { eye.unobserve(e.target); drawings().then(m => m && e.target.querySelectorAll('[data-plant]').forEach(i => { i.src = m.herbUrl(i.dataset.plant); })); }), { root, rootMargin: '700px 0px' });
  boards.forEach(b => eye.observe(b));
}

const cap = s => s[0].toUpperCase() + s.slice(1);
// the photograph, and under it whose it is and on which terms; without a connection the first time the card does without it
const photo = h => { const f = seen && seen.PHOTO[h.id]; if (!f) return ''; const [what, by, licence, page] = f;
  return `<figure class="herbphoto"><img src="assets/herbs/${h.id}.webp" width="800" height="600" alt="${esc(h.name)}: ${esc(what)}" decoding="async">
      <figcaption><b>${esc(what)}</b><span><a href="${esc(page)}" target="_blank" rel="noopener">${esc(by)}</a>, <a href="${esc(seen.licenceUrl(licence))}" target="_blank" rel="noopener">${esc(seen.LICENCE[licence])}</a>${/^by/.test(licence) ? ', cropped' : ''}</span></figcaption></figure>`; };
export async function openHerb(id, all) {
  const h = HERB[id]; if (!h) return; const got = all || (S.herbs || []).includes(id), built = stagesBuilt(S.levels);
  const [m, n] = await Promise.all([drawings(), got ? cards() : null]), pic = m ? `<img class="${got ? '' : 'sil'}" src="${m.herbUrl(id)}" alt="">` : '';
  if (!got) { sheet(`<div class="honour statue herb">${pic}<div><span class="eyebrow">Not found yet</span><h2>Somewhere along the river</h2></div></div>
    <p class="muted">${h.at <= built ? 'It is out there already: look for it on her next jog.' : `It grows when her town has ${h.at} buildings. So far: ${built}.`}</p>`); return; }
  const [kind, story, who, care, papers] = n ? n.NOTES[id] : ['', '', '', '', []];
  const el = sheet(`<div class="honour statue herb">${pic}<div><span class="eyebrow">Healing plant ${HERBS.indexOf(h) + 1} of ${HERBS.length}</span><h2 tabindex="-1">${esc(h.name)}</h2><i class="latin">${esc(h.latin)}</i><b class="for">${esc(cap(forWhat(h)))}</b></div></div>
    ${photo(h)}
    <div class="herbpart">${parts ? `<img src="${parts.partUrl(id)}" alt="">` : ''}<div><span class="eyebrow">The part that heals</span><b>${esc(cap(h.part))}</b>${n ? `<span>${esc(n.KIND[kind])}.</span>` : ''}</div></div>
    ${n ? `<div class="real"><span class="eyebrow">Its story</span><span>${esc(story)}</span></div>
    ${who ? `<p class="herbwho">On the World Health Organization’s <a href="${n.WHO_LIST[1]}" target="_blank" rel="noopener">list of essential medicines</a>: ${esc(who)}.</p>` : ''}
    <p class="herbcare">${care ? esc(care) + ' ' : ''}This is a story, not advice. Ask a pharmacist before you take any plant.</p>
    <div class="herbread"><span class="eyebrow">Read in</span>${papers.map(k => `<a href="${esc(n.PAPERS[k][1])}" target="_blank" rel="noopener">${esc(n.PAPERS[k][0])}</a>`).join('')}</div>` : '<p class="muted">Its story needs a connection the first time.</p>'}`);
  const real = el.querySelector('.herbphoto img'); if (real) real.onerror = () => real.closest('figure').remove();
  el.querySelector('h2').focus({ preventScroll: true });   // read from the top, not from the first link
}
