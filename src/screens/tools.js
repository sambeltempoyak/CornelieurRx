// The tools of pharmacy she was given in the puzzle room, one for every ten boards (content/tools.js): their place on her shelf, below the
// healing plants (screens/mansion.js), and the card of each. Only what is hers is shown. Nothing stands dark or empty for the others and
// nothing says how many there are, so none is given away: with none yet the page has no such place at all.
import { S } from '../core/store.js';
import { TOOLS, TOOL, EVERY, toolsFrom, boardsOf, toolUrl } from '../content/tools.js';
import { esc, sheet } from '../ui/dom.js';

let words = null;      // the stories, fetched when the first card opens
const cards = () => words ||= import('../content/tool-notes.js').catch(() => { words = null; return null; });

const count = n => ['', 'one more board', 'two more boards', 'three more boards', 'four more boards', 'five more boards', 'six more boards', 'seven more boards', 'eight more boards', 'nine more boards', 'ten more boards'][n];
export function toolShelf(all) {
  const have = all ? TOOLS : toolsFrom(S.cleared); if (!have.length) return '';
  const rows = []; for (let i = 0; i < have.length; i += 3) rows.push(have.slice(i, i + 3));
  const next = have.length < TOOLS.length ? ` The next comes after ${count(EVERY - boardsOf(S.cleared) % EVERY)}.` : '';
  return `<div class="shelfhead finds"><span class="eyebrow">From the puzzle room</span><h2>Tools of the trade</h2>
      <p class="muted">One for every ten boards she clears, whatever the game, in the order in which people came to have them.${next}</p></div>
    <div class="shelf toolshelf">${rows.map(r => `<div class="board toolrow">${r.map(t => `<button class="find got" data-tool="${t.id}" aria-label="${esc(t.name)}"><img src="${toolUrl(t.id)}" alt="" loading="lazy" decoding="async" draggable="false"><em>${esc(t.name)}</em></button>`).join('')}</div>`).join('')}</div>`;
}

export async function openTool(id, all) {
  const t = TOOL[id]; if (!t || !(all || toolsFrom(S.cleared).includes(t))) return;
  const n = await cards(), [story, from] = n ? n.TOOL_NOTES[id] : ['', []];
  const el = sheet(`<div class="toolcard"><div class="toolstand"><img src="${toolUrl(id)}" width="480" height="480" alt=""></div>
      <span class="eyebrow">${esc(t.when)}</span><h2 tabindex="-1">${esc(t.name)}</h2><p class="for">${esc(t.use)}</p></div>
    ${n ? `<div class="real"><span class="eyebrow">Its story</span><span>${esc(story)}</span></div>
    <div class="herbread"><span class="eyebrow">Read in</span>${from.map(k => `<a href="${esc(n.SOURCES[k][1])}" target="_blank" rel="noopener">${esc(n.SOURCES[k][0])}</a>`).join('')}</div>` : '<p class="muted">Its story needs a connection the first time.</p>'}`);
  el.querySelector('h2').focus({ preventScroll: true });   // read from the top, not from the first link
}
