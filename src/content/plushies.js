// Twelve soft toys of London's animals, an easter egg of the jog. One more can turn up each time her town
// passes another ten buildings, and which one is chance; she finds it on the promenade and it moves to her window seat.
// Nobody is told how many there are: no screen may show a count, an outline or an empty place.
// `kind` is the animal in the jog that comes by more often once she owns the toy (ui/critters.js).
// `src`: where the true ones were read, 23 Dec 2026. The three without one are invented toys, not anybody's pet.
const row = (id, name, what, kind, say, src) => ({ id, name, what, kind, say, src: src || null });
export const PLUSHIES = [
  row('larry', 'Larry', 'The Downing Street cat', 'tabby', 'Fifteen years at Number 10 in February 2026. Prime ministers come and go; he keeps the windowsill.', ['Malay Mail', 'https://malaymail.com/news/life/2026/02/15/paw-patrol-larry-the-cat-celebrates-15-years-at-no-10-downing-street-as-uks-top-political-mouser/209302']),
  row('pudding', 'Pudding', 'A pug', 'pug', 'Left on a bench with a biscuit. The biscuit was gone.'),
  row('raven', 'The Tower raven', 'Tower of London', 'raven', 'If the ravens ever leave the Tower, legend says, it will crumble into dust. This one has no plans.', ['Audubon', 'https://www.audubon.org/magazine/tower-london-ravenmaster-digital-age']),
  row('crumpet', 'Crumpet', 'A corgi', 'corgi', 'Best served warm. Will not move from the sunny end of the seat.'),
  row('pelican', 'The park pelican', 'St James’s Park', 'pelican', 'The first ones came in 1664, a present from the Russian ambassador to Charles II.', ['Visit London', 'https://www.visitlondon.com/blog/pelicans-st-james-park']),
  row('romeo', 'Romeo', 'The fox on the Shard', 'fox', 'In 2011 he was found 72 floors up the unfinished Shard, living on the builders’ scraps. He went home safe.', ['Londonist', 'https://londonist.com/2011/02/fox-found-at-top-of-shard']),
  row('sheep', 'The bridge sheep', 'Southwark Bridge', 'sheep', 'Once a year the Freemen of the City drive sheep over the bridge, an old right to cross without a toll.', ['Euronews', 'https://www.euronews.com/2026/09/28/londons-southwark-bridge-turns-into-woolly-parade-at-annual-sheep-drive-charity-event']),
  row('willow', 'Willow', 'Hackney City Farm', 'donkey', 'Born in Ireland. She came to the farm in 2022 with a fluffy foal called Bear.', ['Hackney City Farm', 'https://hackneycityfarm.co.uk/animals']),
  row('foxglove', 'Foxglove', 'An apothecary’s cat', 'lilac', 'Sleeps on the warm side of the still. Never once touched the digitalis.'),
  row('vida', 'Vida', 'Household Cavalry', 'horse', 'He bolted through London with black Quaker beside him in April 2024, was mended, and went back on duty.', ['ABC News', 'https://abcnews.go.com/International/wireStory/military-horse-drenched-blood-ran-london-returns-duty-115912434']),
  row('billy', 'King Billy', 'Spitalfields City Farm', 'goat', 'Oxford races Cambridge here too, on eight hooves. The winner is crowned King Billy and eats the trophy.', ['Time Out', 'https://www.timeout.com/london/things-to-do/everything-you-need-to-know-about-the-oxford-v-cambridge-goat-race']),
  row('viola', 'Viola', 'A white husky', 'husky', 'London knows her. Now she knows the window seat.'),
];
export const plushPic = id => new URL(`../../assets/plush/${id}.webp`, import.meta.url).href;
export const PLUSH = Object.fromEntries(PLUSHIES.map(p => [p.id, p]));
// The next toy that may turn up, or nothing: one for every ten buildings in her town, any of those she does not have.
// `first`: the one that comes before the others in this game, when somebody chose it for her (screens/greeting.js, firstToy).
export function plushDue(have, built, dice = Math.random, first = '') {
  const left = PLUSHIES.filter(p => !have.includes(p.id)); if (PLUSHIES.length - left.length >= Math.floor(built / 10)) return null;
  return left.find(p => p.id === first) || left[Math.floor(dice() * left.length)] || null;
}
