// Two pages any screen may open: the morning post and the client book.
// The rules are in sim/loop.js.
import { S, gain, patch } from '../core/store.js';
import { esc, sheet, closeSheet } from '../ui/dom.js';
import { seal } from '../ui/sugar.js';
import { sfx } from '../ui/sound.js';
import { CLIENTS } from '../content/text.js';
import { STORY_FACTS } from '../content/story-facts.js';
import { gbp, usualDay } from '../sim/economy.js';
import { TOOLS, POST, REGULARS, addTool, toolsOf, dayKey, postDue as due, postStory, servedOf, regularLevel, regularNext } from '../sim/loop.js';

const FACTS = Object.values(STORY_FACTS).flatMap(s => s.facts);
const shortName = n => { const t = n.replace(/^(the|a|an) /, ''); return t[0].toUpperCase() + t.slice(1); };

export const TOOL_ART = {
  tweezers: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4c-3 8-8 17-9.500 29" fill="none" stroke="#8A5A24" stroke-width="5.500" stroke-linecap="round"/><path d="M20 4c3 8 8 17 9.500 29" fill="none" stroke="#8A5A24" stroke-width="5.500" stroke-linecap="round"/><path d="M20 4c-3 8-8 17-9.500 29" fill="none" stroke="#F0CF8A" stroke-width="3.400" stroke-linecap="round"/><path d="M20 4c3 8 8 17 9.500 29" fill="none" stroke="#FBE6B4" stroke-width="3.400" stroke-linecap="round"/><ellipse cx="20" cy="33.500" rx="6" ry="4.200" fill="#E77F9C"/><ellipse cx="20" cy="32.300" rx="6" ry="3.800" fill="#FFB2C2"/></svg>',
  shaker: '<svg viewBox="0 0 40 40" aria-hidden="true"><g transform="rotate(16 20 21)"><rect x="12" y="12" width="16" height="23" rx="5" fill="#E9E1FA" stroke="#8463BE" stroke-width="1.600"/><rect x="14" y="5.500" width="12" height="7.500" rx="2.500" fill="#F0CF8A" stroke="#8A5A24" stroke-width="1.400"/><circle cx="17" cy="30" r="3" fill="#F58FA6"/><circle cx="23.500" cy="29" r="3" fill="#8CC4E8"/><circle cx="20" cy="24" r="3" fill="#F7BE72"/><path d="M15.500 16v9" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g><path d="M5 14q-3 6 0 12M35 12q3 6 0 12" fill="none" stroke="#8463BE" stroke-width="2" stroke-linecap="round"/></svg>',
};

// A neighbour has no seal of office: a small face in its place.
export const badge = tier => seal(tier) || '<svg class="seal" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14" fill="#FBE3DC" stroke="#D9A860" stroke-width="1.500"/><circle cx="16" cy="12.500" r="4.600" fill="#C97B94"/><path d="M7.500 25q1-7 8.500-7t8.500 7q-8.500 5.500-17 0z" fill="#C97B94"/></svg>';
export const postDue = () => due(S);
// The first visit of a day: a true story, what came in for the Foundation while she was away, and a tool for the drawer.
export function openPost(after = null) {
  if (!postDue()) return false;
  const n = Math.max(0, Math.floor(+(S.post || {}).n || 0)), f = FACTS[postStory(n, FACTS.length)];
  const have = toolsOf(S), id = have.shaker < have.tweezers ? 'shaker' : 'tweezers', tools = addTool(S, id);
  const pay = Math.round(POST.pay * usualDay(S.levels) * (tools ? 1 : 1.5));
  patch({ post: { day: dayKey(), n: n + 1 }, ...(tools ? { tools } : {}) }, 'post');
  gain({ coins: pay });
  sfx('page');
  const el = sheet(`<div class="postcard"><svg class="stampmark" viewBox="0 0 90 60" aria-hidden="true"><circle cx="58" cy="30" r="20" fill="none" stroke="#A65CC0" stroke-width="1.600"/><circle cx="58" cy="30" r="14.500" fill="none" stroke="#A65CC0" stroke-width="1"/><path d="M4 20q8-5 16 0t16 0M4 30q8-5 16 0t16 0M4 40q8-5 16 0t16 0" fill="none" stroke="#A65CC0" stroke-width="1.600"/><text x="58" y="33" text-anchor="middle" font-size="8" font-weight="700" fill="#A65CC0">${new Date().getDate()} ${new Date().toLocaleString('en-GB', { month: 'short' }).toUpperCase()}</text></svg>
    <span class="eyebrow">The morning post</span><h2>${esc(f[1])}</h2><small>${esc(f[0])}</small><p>${esc(f[2])}</p></div>
    <div class="enclosed"><span>${tools ? TOOL_ART[id] : ''}</span><p><b>${gbp(pay)}</b> came in for the Foundation while she was away${tools ? `, and ${id === 'tweezers' ? 'a pair of tweezers' : 'a shaker'} for the drawer` : ''}.</p></div>
    <button class="btn" id="postOk">Thank you</button>`, { closed: after });
  el.querySelector('#postOk').onclick = closeSheet;
  return true;
}

// Everybody she has served, those she knows best first.
export function openBook(focus = null) {
  const met = CLIENTS.filter(c => servedOf(S, c.id) > 0).sort((a, b) => (b.id === focus) - (a.id === focus) || servedOf(S, b.id) - servedOf(S, a.id));
  const row = c => {
    const n = servedOf(S, c.id), lv = regularLevel(n), next = regularNext(n), who = c.scale === 1 ? 'person' : 'place';
    return `<li class="${c.id === focus ? 'here' : ''}">${badge(c.scale - 1)}<span><b>${esc(shortName(c.name))}</b>${esc(lv ? REGULARS[lv - 1][who] : 'New')} · ${n} ${n === 1 ? 'order' : 'orders'}</span><i aria-label="${lv} of 4">${REGULARS.map((r, i) => `<u class="${i < lv ? 'on' : ''}"></u>`).join('')}</i>${next ? `<small>${next.at - n} more</small>` : '<small>✓</small>'}</li>`;
  };
  const el = sheet(`<span class="eyebrow">The client book</span><h2>${met.length ? `${met.length} of ${CLIENTS.length} clients met` : 'Nobody yet'}</h2>
    <p class="muted">Clients come back. Serve one often and a gift for the Foundation comes with the order. Bigger ones arrive as the Quarter grows.</p>
    <ul class="book">${met.map(row).join('')}</ul><button class="btn" id="bookOk">Close the book</button>`);
  el.querySelector('#bookOk').onclick = closeSheet;
}
