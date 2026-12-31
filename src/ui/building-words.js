// What there is to tell about one building: its picture, when it was bought, what it gives back, its story with the
// sources. Read by the card beside a building in the town (spot.js) and by the ledger (screens/ledger-book.js).
import { S } from '../core/store.js';
import { PILLAR, MAX_LEVEL } from '../content/pillars.js';
import { PAPERS, HISTORY } from '../content/paper-links.js';
import { gbp, folk, brings, newToHer } from '../sim/economy.js';
import { ICON } from './icons.js';
import { buildingSvg } from './buildings/index.js';
import { esc } from './dom.js';

// One plain symbol per investment, on a 24 grid: flask, trial sheet, factory, shield, price tag, parcel, mortarboard, pharmacy cross.
export const SYMBOL = {
  rnd: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.800 3h10.400a2 2 0 0 0 1.800-3l-5-9V3"/><path d="M7.500 15h9"/>',
  clinical: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.500h6V4"/><path d="M8.500 13l2.500 2.500 4.500-5"/>',
  cmc: '<path d="M3 21V10l5 3.500V10l5 3.500V5h4l1 16z"/><path d="M7 17h2M12 17h2"/>',
  regulatory: '<path d="M12 3l8 3v6c0 4.500-3.200 7.800-8 9-4.800-1.200-8-4.500-8-9V6z"/><path d="M8.500 12l2.500 2.500 4.500-5"/>',
  commercial: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.500" cy="8.500" r="1.400"/>',
  supply: '<path d="M3 8l9-5 9 5v8l-9 5-9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  lnd: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.500V16c0 1.500 3 3 6 3s6-1.500 6-3v-4.500M22 9v6"/>',
  medaffairs: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
};

// The short name of a part of her work, where there is little room.
export const TAG = { medaffairs: 'Medical', regulatory: 'Quality' };

// The building alone, as a picture file made on the phone the first time it is asked for.
const made = {};
export const picOf = (id, n) => made[id + n] ||= URL.createObjectURL(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="600" height="660" viewBox="0 0 200 220">${buildingSvg(id, n)}</svg>`], { type: 'image/svg+xml' }));

// When it was bought: { day, year, time }, or null. Buildings from before the game wrote it down have none, and so has one
// bought in an old copy of the game: null means nobody knows, never a guess.
export function boughtAt(id, n) {
  const t = S.bought && S.bought[id + ':' + n]; if (typeof t !== 'number' || !Number.isFinite(t) || t <= 0) return null;
  const d = new Date(t), f = o => d.toLocaleString('en-GB', o);
  return { day: f({ day: 'numeric', month: 'short' }), year: f({ year: 'numeric' }), time: f({ hour: '2-digit', minute: '2-digit' }) };
}
export const boughtLine = (id, n) => { const b = boughtAt(id, n); return b ? `Bought on ${b.day} ${b.year} at ${b.time}` : 'Bought before anyone wrote down the date'; };

export const cite = c => (c ? `<a class="srcline" href="${esc(c[1])}" target="_blank" rel="noopener noreferrer">${esc(c[0])}</a>` : '');
// Several sources under one text, given as [reference, address, reference, address ...].
export const sources = list => list.reduce((h, x, i) => (i % 2 ? h + cite([list[i - 1], x]) : h), '');
export const after = l => `after ${esc(l.example.replace(/^(A|An|The) /, x => x.toLowerCase()))}`;
export const gives = (id, n) => { const g = brings(id, n); return `<span>${ICON.foundation}<b class="num">${gbp(g.coins)}</b> every shift</span><span>${ICON.purse}<b class="num">${gbp(g.purse)}</b> more salary</span><span>${ICON.people}<b class="num">+${folk(newToHer(S.known, g.people))}</b> popularity</span>`; };
export const story = (id, n) => `${esc(PILLAR[id].levels[n - 1].history)}${cite(HISTORY[id + ':' + n])}`;
export const lesson = (id, n) => `${esc(PILLAR[id].levels[n - 1].learn)}${cite(PAPERS[id + ':' + n])}`;

// The pages of the card beside a building that stands in the town.
export function buildingCard(id, n) {
  const p = PILLAR[id], l = p.levels[n - 1];
  return {
    over: `${p.measure.name} · ${n} of ${MAX_LEVEL}`, name: l.building,
    pages: [
      ['', `<p class="sp-stage">${esc(l.stage)}</p><p class="sp-gives">${gives(id, n)}</p><p class="sp-when">${boughtLine(id, n)}</p>`],
      ['Its story', `<p class="sp-after">${after(l)}</p><p>${story(id, n)}</p>`],
      ['Worth knowing', `<p>${lesson(id, n)}</p>`],
    ],
    book: `${id}:${n}`,
  };
}
