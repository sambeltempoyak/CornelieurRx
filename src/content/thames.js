// Landmarks on the far bank of the Thames jog. They come in a shuffled order,
// not the real one: a bag is drawn from until every landmark has been seen,
// then refilled, so none comes back before all the others have (across runs,
// since the bag is saved). Keep notes short and dated.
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

// Room between landmarks, in skyline units. The ordinary city fills it.
export const GAP = 230;
// Where the first landmark starts, so one is in sight as the run begins.
export const LEAD = 20;

const IDS = LANDMARKS.map(l => l.id);
export const landmark = id => LANDMARKS.find(l => l.id === id);

// Take the next landmark from the bag. A missing or stale bag is refilled with
// a fresh shuffle; a refill never starts with the landmark just shown.
export function drawFromBag(bag, lastId = null, rnd = Math.random) {
  let left = Array.isArray(bag) ? bag.filter(id => IDS.includes(id)) : [];
  if (!left.length) {
    left = IDS.slice();
    for (let i = left.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [left[i], left[j]] = [left[j], left[i]]; }
    if (left[0] === lastId && left.length > 1) [left[0], left[1]] = [left[1], left[0]];
  }
  return { id: left[0], bag: left.slice(1) };
}
