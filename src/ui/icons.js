// Placeholder icon set, drawn as inline SVG so the draft ships no image files.
// Every icon here is a slot in docs/asset-map.md and can be swapped for final art.
const svg = (body, vb = '0 0 24 24') => `<svg viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const ICON = {
  // navigation
  town: svg('<path d="M2.5 20.5h19M4 20.5V9.5L12 4l8 5.5v11"/><path d="M9 20.5v-5h6v5M7.5 11h9"/>'),
  counter: svg('<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-35 12 12)"/><path d="M9.2 6.6l5.6 8"/>'),
  committee: svg('<path d="M12 4v16M7 20h10M5 8h14"/><path d="M5 8l-2.5 6a2.7 2.7 0 0 0 5 0L5 8zM19 8l-2.5 6a2.7 2.7 0 0 0 5 0L19 8z"/>'),
  ocha: svg('<path d="M12 8a2 2 0 1 0-2-2"/><path d="M12 8v2l8.2 5.5a1.4 1.4 0 0 1-.8 2.5H4.6a1.4 1.4 0 0 1-.8-2.5L12 10"/>'),
  jog: svg('<circle cx="14.5" cy="4.5" r="2"/><path d="M8 21l3-6 3 2v4M6 12l3-3h5l2 4 3 1M11 15l2-6"/>'),
  // currencies and marks
  focus: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12z" fill="#8FC3A0"/></svg>`,
  coin: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#C9983B"/><circle cx="12" cy="12" r="6" fill="none" stroke="#F8F4F1" stroke-width="1.5" opacity=".8"/><path d="M12 8.5v7M10 10.3h3a1.2 1.2 0 0 1 0 2.4h-2a1.2 1.2 0 0 0 0 2.4h3" stroke="#F8F4F1" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>`,
  // the two purses, and her name (sim/economy.js): a portico with a heart in it, a clasp purse, people
  foundation: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M12 2l10 5.600v2.200H2V7.600zM12 8.700c2-1.300 2.700-2.200 2.700-3.100 0-1.500-1.900-1.800-2.700-.6-.8-1.200-2.700-.9-2.700.6 0 .9.7 1.800 2.700 3.100z"/><path fill="currentColor" d="M4.300 11.200h2.900v6.500H4.300zM10.550 11.200h2.900v6.500h-2.900zM16.800 11.200h2.900v6.500h-2.900zM2.700 19h18.600v2.700H2.700z"/></svg>`,
  purse: `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3.700 10.200C4.900 6.700 8.100 4.900 12 4.900s7.100 1.800 8.300 5.300zM3.400 11.700h17.200c1 1.500 1.600 3.200 1.600 4.700 0 3-2.300 4.900-5.500 4.900H7.300c-3.200 0-5.500-1.900-5.500-4.900 0-1.500.6-3.200 1.600-4.700z"/><circle cx="10.600" cy="3.300" r="1.700" fill="currentColor"/><circle cx="13.400" cy="3.300" r="1.700" fill="currentColor"/></svg>`,
  people: `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><circle cx="9" cy="7.600" r="3.900"/><path d="M1.800 20c0-4.300 3-7 7.200-7s7.200 2.700 7.200 7z"/><circle cx="16.900" cy="8.600" r="2.900"/><path d="M15.900 13.200c3.700-.5 6.500 1.900 6.500 5.700h-4.700c-.1-2.200-.7-4.200-1.800-5.700z"/></g></svg>`,
  health: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C6 16.5 3 13 3 9.3A4.8 4.8 0 0 1 12 7a4.8 4.8 0 0 1 9 2.3c0 3.7-3 7.2-9 11.2z" fill="#5F8F71"/><path d="M12 9.5v5M9.5 12h5" stroke="#F8F4F1" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  back: svg('<path d="M14.5 5.5L8 12l6.5 6.5"/>'),
  lock: svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  flag: svg('<path d="M5 21V4M5 5h11l-2 3.5 2 3.5H5"/>'),
  star: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.3l6.1-.7z" fill="currentColor"/></svg>`,
  drop: svg('<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>'),
  moves: svg('<path d="M4 12h13M13 7l5 5-5 5"/>'),
  // pillar emblems
  lab: svg('<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M7.5 15h9"/>'),
  trial: svg('<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.5h6V4M8.5 12.5l2.5 2.5 4.5-5"/>'),
  gate: svg('<path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6l8-3z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>'),
  insure: svg('<path d="M3 12a9 9 0 0 1 18 0H3z"/><path d="M12 12v6.5a2 2 0 0 0 4 0M12 3V2"/>'),
  factory: svg('<path d="M3 21V10l5 3.5V10l5 3.5V6h3l1 15H3z"/><path d="M7 17h2M12 17h2"/>'),
  depot: svg('<path d="M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17"/><path d="M9.5 3.5L12 6l2.5-2.5M9.5 20.5L12 18l2.5 2.5"/>'),
  apotek: svg('<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3z"/>'),
};
ICON.committeeEmblem = ICON.committee;
export const emblem = id => (id === 'committee' ? ICON.committee : ICON[id]);

// A formulary class as a small SVG chip, matching its tile on the board.
export function classIcon(c) {
  let shape;
  switch (c.shape) {
    case 'circle': shape = '<circle cx="12" cy="12" r="9.5"/>'; break;
    case 'capsule': shape = '<rect x="1.5" y="6" width="21" height="12" rx="6"/>'; break;
    case 'hex': shape = '<path d="M12 2l8.7 5v10L12 22l-8.7-5V7z"/>'; break;
    case 'diamond': shape = '<path d="M12 1.5l9 10.5-9 10.5L3 12z"/>'; break;
    case 'drop': shape = '<path d="M12 2c5 6 7.5 9.5 7.5 13a7.5 7.5 0 0 1-15 0C4.5 11.5 7 8 12 2z"/>'; break;
    case 'shield': shape = '<path d="M12 2l8.5 3v7c0 5-3.5 8.3-8.5 10-5-1.7-8.5-5-8.5-10V5z"/>'; break;
    case 'tri': shape = '<path d="M12 2.5l10.5 18.5H1.5z" stroke-linejoin="round"/>'; break;
    case 'heart': shape = '<path d="M12 21.5C5 16.5 1.5 12.5 1.5 8.5A5.2 5.2 0 0 1 12 6a5.2 5.2 0 0 1 10.5 2.5c0 4-3.5 8-10.5 13z"/>'; break;
    case 'star': shape = '<path d="M12 1.5l3.1 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.3l-6.4 3.6 1.5-7.1-5.4-4.9 7.2-.8z"/>'; break;
    case 'oval': shape = '<ellipse cx="12" cy="12" rx="7.5" ry="10"/>'; break;
    case 'eye': shape = '<path d="M1 12Q12 1.500 23 12 12 22.500 1 12z"/>'; break;
    case 'cross': shape = '<path d="M8 2h8v6h6v8h-6v6H8v-6H2V8h6z"/>'; break;
    case 'pent': shape = '<path d="M12 1.500l10.500 7.700-4 12.300h-13l-4-12.300z"/>'; break;
    default: shape = '<rect x="3" y="3" width="18" height="18" rx="4"/>';
  }
  const ty = c.shape === 'tri' || c.shape === 'drop' ? 17.5 : c.shape === 'heart' ? 14.5 : 15.5;
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="${c.col}">${shape}</g><text x="12" y="${ty}" font-size="9.5" font-weight="700" text-anchor="middle" fill="#fff" font-family="system-ui,sans-serif">${c.id}</text></svg>`;
}
