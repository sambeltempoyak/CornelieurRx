// The colours an outfit has: as it was made, and each one the tailor made for her since. In her wardrobe they are small
// buttons under its name; at the tailor's (ui/tailor.js) the same colours stand as reels of thread.
import { esc } from './dom.js';

// A colour is told by the thing from a pharmacy shelf it comes nearest to. Mauveine, the first synthetic dye, came out of an attempt to make quinine.
const SHELF = [['Mauveine', '#8D4E9F'], ['Calamine', '#EBA3AE'], ['Methylene blue', '#2A5CA8'], ['Gentian violet', '#4A2B86'], ['Iodine', '#7A3414'], ['Peppermint', '#8CCDB2'], ['Bone', '#EFE6D8'], ['Charcoal', '#232329'],
  ['Malachite green', '#1F7A5C'], ['Lavender', '#B9A6DC'], ['Saffron', '#E9A32B'], ['Sulphur', '#EFDF6B'], ['Cochineal', '#B3203C'], ['Rose hip', '#DB4A3A'], ['Copper sulphate', '#3FA0D8'], ['Eucalyptus', '#7E9A86'],
  ['Liquorice', '#3A2320'], ['Cinnamon', '#A9683C'], ['Senna', '#7D8145'], ['Beetroot', '#7C1F4C'], ['Zinc', '#A3A7AD'], ['Slate', '#5C6270'], ['Foxglove', '#C85FA8'], ['Borage', '#7F9BE0'], ['Orange peel', '#EE7A2E'], ['Aloe', '#8DBF57'], ['Bilberry', '#262C5E'], ['Pine', '#23402F'], ['Almond oil', '#E8CFA6'], ['Magnesia', '#FAFAF8']];
const lab = hex => {   // how far two colours look apart
  const [r, g, b] = [1, 3, 5].map(i => { const c = parseInt(hex.slice(i, i + 2), 16) / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
  const f = t => (t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116), x = f((.4124 * r + .3576 * g + .1805 * b) / .9505), y = f(.2126 * r + .7152 * g + .0722 * b), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.089);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
const LABS = SHELF.map(([n, c]) => [n, lab(c)]);
export function hueName(hex) { const a = lab(hex); return LABS.map(([n, b]) => [Math.hypot(...a.map((v, i) => v - b[i])), n]).sort((p, q) => p[0] - q[0])[0][1]; }

const icon = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const NEEDLE = icon('<path d="M20.500 3.500L9 15"/><path d="M20.500 3.500c-2.300 0-3.700 1.300-4 3.300 2 .2 3.700-1 4-3.300z"/><path d="M17 7c-5-3.500-11-1.500-10 2s7 3 6 7-6.500 4.500-9.500 2"/>');
export const BIN = icon('<path d="M5 7h14M10 7V4.500h4V7M7 7l.8 12.500h8.400L17 7M10.300 10.500v5.500M13.700 10.500v5.500"/>');

// made: the cloth's own colour. now: the one it is worn in (null = as made). extra: what stands at the end of the row.
export function hues({ made, list, now, extra = '' }) {
  const one = (c, name, on) => `<button class="hue ${on ? 'on' : ''}" data-hue="${c || 'made'}" style="--c:${c || made}" aria-pressed="${on}" aria-label="${esc(name)}"><i></i></button>`;
  return `<div class="hues"><div class="hue-row" role="group" aria-label="Her colours">${one('', 'As it was made', !now)}${list.map(c => one(c, hueName(c), now === c)).join('')}</div>${extra}</div>`;
}
// Before one is given away. It was paid for, so she is asked.
export const farewell = (hex, words = 'The fee does not come back.') => `<div class="hue-bye" role="alertdialog" aria-label="Give this colour away?"><i style="--c:${hex}"></i><p><b>Give ${esc(hueName(hex).toLowerCase())} away?</b><small>${esc(words)}</small></p><button data-keep="1">Keep it</button><button data-bye="${hex}">Give away</button></div>`;
export const showNow = el => { const r = el.querySelector('.hue-row'), b = r && r.querySelector('.on'); if (b) r.scrollLeft = b.offsetLeft - r.clientWidth / 2 + b.offsetWidth / 2; };
