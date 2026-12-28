// Thirty tools that made pharmacy, from a stone bowl to a microscope that sees molecules. One is hers for every ten puzzle boards she
// clears, whatever the game: tatami, sudoku, fillomino, and any that comes later. They come in the order in which people came to have them.
//
// Nothing of this is in a save: which ones she has follows from the boards she has cleared (S.cleared), so every board from before the
// tools came counts too. So a tool may be added, but only at the end of its time, and never one taken out: hers would change.
// Where she does not have one yet, nothing is shown at all, not even how many there are (screens/tools.js). docs/tools.md.
// The stories and what they were read in: tool-notes.js. The things themselves, in 3D: ui/tool-things.js.
// [id, name, when, what it is for]
const LIST = [
  ['mortar', 'Mortar and pestle', 'Antiquity', 'Crushing, grinding and mixing by hand'],
  ['balance', 'Balance', 'Egypt, more than 3,300 years ago', 'Weighing a dose'],
  ['waterbath', 'Water bath', 'Alexandria, antiquity', 'Warming gently, never on the fire'],
  ['alembic', 'Alembic', 'The eighth century', 'Catching a scent, drop by drop'],
  ['drugjar', 'Drug jar', 'The sixteenth century', 'Keeping medicines, and finding them again'],
  ['microscope', 'Microscope', 'The 1660s', 'Seeing what was too small to see'],
  ['pilltile', 'Pill tile', 'About 1700', 'Mixing ointments, rolling and cutting pills'],
  ['weights', 'Apothecaries’ weights', 'The eighteenth century', 'Giving a dose its size'],
  ['pillmachine', 'Pill machine', 'About 1750', 'Pills that are all alike'],
  ['percolator', 'Percolator', '1833', 'Drawing the strength out of a plant'],
  ['tabletpress', 'Tablet press', 'The 1840s', 'The same dose in every one'],
  ['capsules', 'Capsule plate', '1846', 'Filling capsules by the row'],
  ['syringe', 'Hypodermic syringe', '1853', 'A medicine under the skin'],
  ['thermometer', 'Clinical thermometer', 'The 1860s', 'Reading a fever'],
  ['autoclave', 'Autoclave', '1879', 'Making sure that nothing lives on it'],
  ['poisonbottle', 'Poison bottle', 'The nineteenth century', 'A warning for the fingers'],
  ['ampoules', 'Ampoule', '1886', 'One dose, closed in the flame'],
  ['petridish', 'Petri dish', 'The 1880s', 'Watching the very small grow'],
  ['massspec', 'Mass spectrometer', '1912', 'Weighing a molecule'],
  ['electron', 'Electron microscope', '1931', 'Seeing further than light can'],
  ['phmeter', 'pH meter', '1935', 'Telling exactly how sour it is'],
  ['freezedryer', 'Freeze dryer', '1940', 'Taking the water out without heat'],
  ['fermenter', 'Fermenter', '1944', 'Growing a medicine in a tank'],
  ['xray', 'X-ray camera for crystals', '1945', 'Finding the shape of a molecule'],
  ['inhaler', 'Inhaler', '1956', 'One measured breath'],
  ['chromatograph', 'Liquid chromatograph', 'The 1960s', 'Taking a mixture apart'],
  ['dissolution', 'Dissolution tester', '1970', 'Seeing whether a tablet lets go'],
  ['robot', 'Screening robot', '1986', 'Trying thousands of molecules a week'],
  ['thermocycler', 'PCR machine', '1986', 'Copying a trace until it can be read'],
  ['cryoem', 'Cryo-electron microscope', 'Nobel Prize, 2017', 'Seeing a medicine sit in its place'],
];
export const EVERY = 10;      // puzzle boards for a tool
export const TOOLS = LIST.map(([id, name, when, use]) => ({ id, name, when, use }));
export const TOOL = Object.fromEntries(TOOLS.map(t => [t.id, t]));
export const toolUrl = id => `assets/tools/${id}.webp`;

// every board of every game, also of one this file has never heard of
export const boardsOf = cleared => Object.values(cleared || {}).reduce((a, n) => a + (n > 0 ? n : 0), 0);
export const toolsFrom = cleared => TOOLS.slice(0, Math.floor(boardsOf(cleared) / EVERY));
// Those to be celebrated when a board is finished: the one this very board brought, and any this phone has not told of yet (`shown`: how
// many it has), the newest last. On a phone that is new to her, or where the boards were cleared before the tools came, that is one moment for all.
export function newTools(before, after, shown) {
  const have = toolsFrom(after), was = toolsFrom(before).length;
  return have.slice(Math.max(0, Math.min(shown, have.length > was ? was : have.length)));
}
// as one says it: 'an alembic', 'a pH meter'
export function aTool({ name }) {
  const n = /^(Petri|pH|PCR|X-ray)/.test(name) ? name : name[0].toLowerCase() + name.slice(1);
  return /s’ weights$/.test(n) ? `a set of ${n}` : `${/^([aeio]|X-ray)/.test(n) ? 'an' : 'a'} ${n}`;
}
