// The jog runs east along the Thames, from Westminster to Canary Wharf, and
// loops back. Landmarks come in their real order along the river; the spacing
// is squeezed so a good run passes most of them. Each line was checked against
// the landmark's own site or a standard reference; keep notes short and dated.
export const LANDMARKS = [
  { id: 'parliament', name: 'Big Ben', place: 'Westminster', note: 'The great bell in the Elizabeth Tower, 1859', w: 176 },
  { id: 'stthomas', name: 'St Thomas’ Hospital', place: 'Lambeth', note: 'Home of Nightingale’s nursing school, founded 1860', w: 96 },
  { id: 'eye', name: 'London Eye', place: 'South Bank', note: 'A 135 m wheel, turning since 2000', w: 136 },
  { id: 'nt', name: 'National Theatre', place: 'South Bank', note: 'Denys Lasdun’s concrete terraces, 1976', w: 124 },
  { id: 'kcl', name: 'King’s College London', place: 'Strand', note: 'Founded 1829, beside Somerset House', w: 144 },
  { id: 'stpauls', name: 'St Paul’s Cathedral', place: 'City of London', note: 'Wren’s cathedral, declared complete in 1711', w: 104 },
  { id: 'tate', name: 'Tate Modern', place: 'Bankside', note: 'A power station turned gallery, 2000', w: 116 },
  { id: 'millennium', name: 'Millennium Bridge', place: 'Bankside', note: 'The bridge that wobbled when it opened, 2000', w: 156 },
  { id: 'globe', name: 'Shakespeare’s Globe', place: 'Bankside', note: 'Rebuilt in 1997 near the 1599 original', w: 56 },
  { id: 'gherkin', name: 'The Gherkin', place: '30 St Mary Axe', note: 'Norman Foster’s tower, 2004', w: 50 },
  { id: 'shard', name: 'The Shard', place: 'London Bridge', note: '310 m of glass, Renzo Piano, 2012', w: 60 },
  { id: 'tower', name: 'Tower of London', place: 'Tower Hill', note: 'The White Tower, begun about 1078', w: 96 },
  { id: 'towerbridge', name: 'Tower Bridge', place: 'Tower Hill', note: 'Opened 1894; the road still lifts for ships', w: 214 },
  { id: 'canary', name: 'Canary Wharf', place: 'Isle of Dogs', note: 'One Canada Square, 1991', w: 156 },
];

export const START_NAME = 'Westminster';
export const END_NAME = 'Canary Wharf';

// Room between landmarks, in skyline units. The ordinary city fills it.
export const GAP = 230;
// Where the first landmark starts, so Big Ben is in sight on the first run.
export const LEAD = 20;

// Positions along the route: x of each landmark's left edge, and the length of one lap.
export function route() {
  let x = LEAD;
  const at = LANDMARKS.map(l => { const p = { ...l, x }; x += l.w + GAP; return p; });
  return { at, length: x };
}

// Which landmark she has most recently passed (its middle behind her), for a
// given distance along the lap. -1 before the first one.
export function passedAt(offset, lead = 0) {
  const { at, length } = route();
  const o = ((offset % length) + length) % length;
  let last = -1;
  at.forEach((l, i) => { if (l.x + l.w / 2 <= o + lead) last = i; });
  return last;
}
