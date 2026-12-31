// The two purses and her popularity: the line of three readings under her title (home.js), the page behind each one that
// says where it comes from and what it is for, and the note that tells an older game about them once.
// The rules and the sums are in sim/economy.js, their real examples in docs/economy.md.
import { S, patch } from '../core/store.js';
import { PILLARS, PILLAR } from '../content/pillars.js';
import { gbp, change, folk, likeOf, herPart, usualDay, takings, takingOf, heardAll, heardUsually, newToHer, FAMOUS, REST_OF_DAY, PAY, salary } from '../sim/economy.js';
import { titlesEarned, nextTitle, titleGaps, rankOf, stagesBuilt } from '../sim/campus.js';
import { esc, sheet, closeSheet } from './dom.js';
import { popularityRows } from './popularity-words.js';
import { ICON } from './icons.js';

const PAGES = [
  ['theirs', ICON.foundation, 'Foundation', () => gbp(S.coins)],
  ['hers', ICON.purse, 'Her purse', () => change(S.purse)],
  ['known', ICON.people, 'Popularity', () => folk(S.known, true)],
];
// The three readings, each a button to its page.
export const reading = () => PAGES.map(([id, mark, name, now]) => `<button data-books="${id}" aria-label="${name}: ${now()}">${mark}<span>${name}<b class="num">${now()}</b></span></button>`).join('');
export function reread(el) { if (el) PAGES.forEach(([id, , , now]) => { const b = el.querySelector(`[data-books="${id}"] b`), t = now(); if (b && b.textContent !== t) b.textContent = t; }); }

const lines = list => `<dl>${list.filter(Boolean).map(([what, n, cls = '']) => `<div class="${cls}"><dt>${what}</dt><dd class="num">${n}</dd></div>`).join('')}</dl>`;
const src = list => `<p class="bk-real">${list}</p>`;
const a = (text, url) => `<a href="${url}" target="_blank" rel="noopener noreferrer">${text}</a>`;
const levels = id => S.levels[id] || 0;
const about = n => { const p = 10 ** Math.max(0, Math.floor(Math.log10(Math.max(1, n))) - 1); return gbp(Math.round(n / p) * p); };   // two figures: this is an average
const of = id => { let n = 0; for (let i = 1; i <= levels(id); i++) n += takingOf(id, i); return n; };

const WRITE = {
  theirs() {
    const day = usualDay(S.levels), take = takings(S.levels), own = PILLARS.filter(p => levels(p.id)).sort((x, y) => of(y.id) - of(x.id));
    return `<p class="bk-lead"><b>The Cornelieur Foundation</b> builds the Quarter. It has no owners: what comes in goes back into medicines. An ordinary shift leaves it about ${about(day)}.</p>
      ${lines([['Orders, after her part', `about ${about(day - take - REST_OF_DAY)}`], ['The day’s other prescriptions', gbp(REST_OF_DAY)], ['Her buildings, at closing time', take ? gbp(take) : 'none yet'], ...own.map(p => [esc(p.full), gbp(of(p.id)), 'sub'])])}
      ${src(`It is a real way to own things. The ${a('Wellcome Trust', 'https://wellcome.org/about-us/history-wellcome')} was left a whole medicine company, and the ${a('Novo Nordisk Foundation', 'https://novonordiskfonden.dk/en/who-we-are/ownership/')} still controls one. The profit goes to science and health.`)}`;
  },
  hers() {
    const n = titlesEarned(S.levels, S.known).length;
    return `<p class="bk-lead"><b>Her own purse</b> is what she is paid for her work. It buys her clothes, her hair and the tailor, and never a building.</p>
      ${lines([['Of a £15 prescription', change(herPart(15))], ['Of a £500 order', change(herPart(500))], ['Of a £2,000 order, or any larger one', change(herPart(2000))],
        ['For advice at the counter', `${gbp(PAY.advice[1])} or ${gbp(PAY.advice[2])}`], ['For judging a dilemma in the town', gbp(PAY.committee[rankOf(stagesBuilt(S.levels)).ix])],
        [`Salary each shift: ${gbp(PAY.salary)} for a building, ${gbp(PAY.honour)} for a title`, gbp(salary(stagesBuilt(S.levels), n))], ['For a coin on her jog', '50p']])}
      ${src(`The fees are real ones. The NHS pays a pharmacist ${a('£14 for a talk about a new medicine', 'https://cpe.org.uk/our-work/negotiations/cpcf-settlement-2024-25-and-2025-26/')} and ${a('£17 for treating a common illness', 'https://www.gov.uk/government/publications/community-pharmacy-contractual-framework-financial-year-2026-to-2027/community-pharmacy-contractual-framework-financial-year-2026-to-2027')}. A day on a research panel pays ${a('£165', 'https://arc-eoe.nihr.ac.uk/sites/default/files/documents/ARC%20EoE%20Public%20Contributor%20Reimbursement%20Guide%20June%202026.%20Version%206.pdf')}, a meeting of the medicines commission ${a('£325', 'https://apply-for-public-appointment.service.gov.uk/roles/8984')}.`)}`;
  },
  known() {
    const nx = nextTitle(S.levels, S.known), g = nx && titleGaps(S.levels, nx, S.known), more = newToHer(S.known, heardAll(S.levels)), like = likeOf(S.known), made = popularityRows(S.known, S.levels);
    return `<p class="bk-lead"><b>Her popularity is ${folk(S.known)}</b>: so many people have heard of her${like ? `, more than ${like}` : ''}. Her buildings, her orders and her answers spread her name. Nobody forgets it.${S.known >= FAMOUS ? ' Most of the world knows her by now, so each shift finds fewer people who have not heard of her.' : ''}</p>
      ${lines([['It grows through her buildings, every shift', more ? folk(more) : 'not yet'], ['And through an ordinary order', folk(newToHer(S.known, heardUsually(stagesBuilt(S.levels))))]])}
      ${made.length ? `<p class="bk-next">What it looks like</p>${lines(made)}` : ''}
      ${nx ? `<p class="bk-next">Her next title asks for</p>${lines([[`A popularity of ${folk(nx.known)}`, S.known >= nx.known ? '✓' : `${Math.floor(100 * S.known / nx.known)}%`],
        ...(g.pillars.length === 8 && g.pillars.every(x => x.need === g.pillars[0].need) ? [[`every part of her work at level ${g.pillars[0].need}`, g.pillars.every(x => x.have >= x.need) ? '✓' : `${g.pillars.filter(x => x.have >= x.need).length} of 8`]]
          : g.pillars.map(x => [`${esc(PILLAR[x.id].full)} at level ${x.need}`, x.have >= x.need ? '✓' : `now ${x.have}`]))])}` : '<p class="bk-next">Every title is hers.</p>'}`;
  },
};

export function openBooks(first = 'theirs', { titles } = {}) {
  const el = sheet(`<nav class="bk-tabs" aria-label="The books">${reading()}</nav><div class="bk-page" aria-live="polite"></div>`);
  const turn = id => { el.querySelectorAll('[data-books]').forEach(b => { b.classList.toggle('on', b.dataset.books === id); b.setAttribute('aria-current', b.dataset.books === id ? 'page' : 'false'); });
    el.querySelector('.bk-page').innerHTML = WRITE[id]() + (id === 'known' && titles ? '<button class="btn ghost" data-titles="1">See her titles</button>' : ''); };
  turn(first); el.querySelector('.bk-tabs .on').focus({ preventScroll: true });
  el.addEventListener('click', e => { const b = e.target.closest('[data-books]'); if (b) turn(b.dataset.books); else if (e.target.closest('[data-titles]')) { closeSheet(); titles(); } });
  return el;
}

// Once, for a game from before there were two purses (store.js, S.note).
export function tellPurses() {
  if (S.note !== 'purses') return false;
  const n = titlesEarned(S.levels, S.known).length;
  const el = sheet(`<span class="eyebrow">New in the Quarter</span><h2>Her money is her own now</h2>
    <div class="steps bk-steps">
      <div><i>${ICON.foundation}</i><span><b>The Cornelieur Foundation</b> keeps everything you had saved: ${gbp(S.coins)}. It builds the Quarter, and from now on every building pays something back when a shift closes.</span></div>
      <div><i>${ICON.purse}</i><span><b>Her own purse</b> starts with ${change(S.purse)} of back pay. Her part of the orders, her fees, her salary and what she finds on a jog go in, and her clothes come out of it. They cost what clothes cost now.</span></div>
      <div><i>${ICON.people}</i><span><b>Popularity ${folk(S.known)}.</b> That is how many people have heard of her. Titles ask for it as well as for buildings. ${n ? `${n === 1 ? 'The title' : `The ${n} titles`} she had ${n === 1 ? 'is' : 'are'} still hers.` : ''}</span></div>
    </div>
    <button class="btn" id="bkOk">Lovely</button>`, { closed: () => patch({ note: '' }) });
  el.querySelector('#bkOk').onclick = closeSheet;
  return true;
}
