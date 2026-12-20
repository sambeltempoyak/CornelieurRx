// The heroine, as a placeholder doll. This is the one component to replace
// when the rendered character arrives: same call, returns an <img> or a
// <canvas> instead. mood: 'idle' | 'happy' | 'think'.
import { OUTFITS } from '../content/outfits.js';

export function avatar(outfitId, height = 120, mood = 'idle', bust = false) {
  const f = OUTFITS.find(o => o.id === outfitId) || OUTFITS[0];
  const mouth = mood === 'happy' ? '<path d="M26 22.500q4 4 8 0" stroke="#8a4b44" stroke-width="1.500" fill="none" stroke-linecap="round"/>'
    : mood === 'think' ? '<path d="M27.500 24h5" stroke="#8a4b44" stroke-width="1.500" stroke-linecap="round"/>'
    : '<path d="M27 23.500q3 2 6 0" stroke="#8a4b44" stroke-width="1.500" fill="none" stroke-linecap="round"/>';
  const vb = bust ? '0 0 60 66' : '0 0 60 112';
  return `<svg viewBox="${vb}" height="${height}" role="img" aria-label="${f.name}">
  <path d="M17 20Q16 3 30 3q14 0 13 17l2 24-8-5H23l-8 5z" fill="#2E2A2A"/>
  <rect x="26.500" y="26" width="7" height="9" fill="#E3C3AA"/>
  <ellipse cx="30" cy="18" rx="10" ry="11.500" fill="#EBD0BA"/>
  <path d="M19.500 17Q21 6 30 6.500 39 6 40.500 17 36 10 30 10.500 24 10 19.500 17z" fill="#2E2A2A"/>
  <circle cx="26" cy="18.500" r="1.200" fill="#2E2A2A"/><circle cx="34" cy="18.500" r="1.200" fill="#2E2A2A"/>
  ${mouth}
  <path d="M18 36q12-5 24 0l6 62q-18 6-36 0z" fill="${f.col}" stroke="${f.trim}" stroke-width="2" stroke-linejoin="round"/>
  <path d="M30 34v64" stroke="${f.trim}" stroke-width="1.200" opacity=".6"/>
  <path d="M18.500 38L11 66M41.500 38L49 66" stroke="${f.col}" stroke-width="7" stroke-linecap="round"/>
  <path d="M18.500 38L11 66M41.500 38L49 66" stroke="${f.trim}" stroke-width="1" stroke-linecap="round" opacity=".35"/>
  <rect x="23.500" y="99" width="4.500" height="12" rx="2" fill="#E3C3AA"/><rect x="32" y="99" width="4.500" height="12" rx="2" fill="#E3C3AA"/>
</svg>`;
}
