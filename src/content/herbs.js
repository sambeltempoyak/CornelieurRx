// Forty plants that medicine still leans on, found on the jog: one more for every three buildings in her town, always in this order.
// The order is the point: from a gentle helper at building 3 to the plant pharmacy owes most at building 120. It is a judgement, by
// three questions: what did it open for pharmacy (a new kind of medicine, a new science), is a medicine from it on the World Health
// Organization's list of essential medicines (24th list, 2025), and how many people does it reach. docs/plants.md has the measure.
// What each one did, and the papers it was read in: herb-notes.js. A save holds the ids: never rename or remove one.
// [id, name, Latin name, the part that heals, what for]
const LIST = [
  ['ginger', 'Ginger', 'Zingiber officinale', 'the rhizome, its stem under the ground', 'Nausea in pregnancy'],
  ['cranberry', 'Cranberry', 'Vaccinium macrocarpon', 'the berry', 'Keeping bladder infections from coming back'],
  ['chestnut', 'Horse chestnut', 'Aesculus hippocastanum', 'the seed', 'Heavy, aching legs when the veins are tired'],
  ['clove', 'Clove', 'Syzygium aromaticum', 'the flower bud, before it opens', 'Numbing the gum before a needle'],
  ['peppermint', 'Peppermint', 'Mentha × piperita', 'the leaf, for its oil', 'The cramps of irritable bowel syndrome'],
  ['stjohn', 'St John’s wort', 'Hypericum perforatum', 'the flowering tops', 'Depression'],
  ['birch', 'Silver birch', 'Betula pendula', 'the outer bark', 'Wounds of butterfly skin'],
  ['pineapple', 'Pineapple', 'Ananas comosus', 'the stem', 'Cleaning deep burns'],
  ['dragon', 'Dragon’s blood tree', 'Croton lechleri', 'the red latex of its bark', 'Diarrhoea in people living with HIV'],
  ['tea', 'Tea', 'Camellia sinensis', 'the leaf', 'Genital warts'],
  ['ispaghula', 'Ispaghula', 'Plantago ovata', 'the husk of the seed', 'Constipation, and a little cholesterol'],
  ['goldenrain', 'Golden rain', 'Laburnum anagyroides', 'the seed', 'Stopping smoking'],
  ['snowdrop', 'Snowdrop', 'Galanthus', 'the bulb', 'Alzheimer’s disease'],
  ['chilli', 'Chilli pepper', 'Capsicum annuum', 'the fruit', 'Nerve pain that stays after shingles'],
  ['staranise', 'Star anise', 'Illicium verum', 'the star-shaped fruit and its seeds', 'Influenza'],
  ['coffee', 'Coffee', 'Coffea arabica', 'the seed, which we call a bean', 'Newborns who forget to breathe'],
  ['corkwood', 'Corkwood', 'Duboisia myoporoides', 'the leaf', 'Travel sickness'],
  ['calabar', 'Calabar bean', 'Physostigma venenosum', 'the seed', 'Myasthenia gravis, when the muscles give out'],
  ['jaborandi', 'Jaborandi', 'Pilocarpus', 'the leaf', 'Glaucoma'],
  ['senna', 'Senna', 'Senna alexandrina', 'the leaf and the pod', 'Constipation'],
  ['khella', 'Toothpick weed', 'Ammi visnaga', 'the seed', 'Asthma, allergy and a heart out of rhythm'],
  ['rauvolfia', 'Rauvolfia', 'Rauvolfia serpentina', 'the root', 'High blood pressure'],
  ['crocus', 'Autumn crocus', 'Colchicum autumnale', 'the bulb and the seed', 'Gout'],
  ['ephedra', 'Ma huang', 'Ephedra sinica', 'the green stem', 'Blood pressure that falls during an operation'],
  ['mayapple', 'Mayapple', 'Podophyllum peltatum', 'the rhizome', 'Cancer of the lung and the testicle, and warts'],
  ['happytree', 'Happy tree', 'Camptotheca acuminata', 'the bark', 'Cancer of the bowel, the ovary and the lung'],
  ['clover', 'Sweet clover', 'Melilotus officinalis', 'the hay, once it has spoiled', 'Blood that clots when it should not'],
  ['coca', 'Coca', 'Erythroxylum coca', 'the leaf', 'Pain during an operation'],
  ['curare', 'Curare vine', 'Chondrodendron tomentosum', 'the bark and the stem', 'Muscles that must lie still under the knife'],
  ['belladonna', 'Deadly nightshade', 'Atropa belladonna', 'the leaf and the root', 'Poisoning by pesticides and nerve gas'],
  ['lemon', 'Lemon', 'Citrus × limon', 'the juice of the fruit', 'Scurvy'],
  ['goatsrue', 'Goat’s rue', 'Galega officinalis', 'the flowering herb', 'Type 2 diabetes'],
  ['yam', 'Mexican yam', 'Dioscorea', 'the tuber', 'Contraception'],
  ['periwinkle', 'Madagascar periwinkle', 'Catharanthus roseus', 'the leaf', 'Leukaemia and Hodgkin’s disease'],
  ['yew', 'Pacific yew', 'Taxus brevifolia', 'the bark, and the needles of other yews', 'Cancer of the ovary, the breast and the lung'],
  ['foxglove', 'Foxglove', 'Digitalis purpurea', 'the leaf', 'A heart that is failing'],
  ['willow', 'White willow', 'Salix alba', 'the bark', 'Pain, fever, and holding off the next heart attack'],
  ['wormwood', 'Sweet wormwood', 'Artemisia annua', 'the leaf', 'Malaria'],
  ['cinchona', 'Cinchona, the fever tree', 'Cinchona', 'the bark', 'Malaria'],
  ['poppy', 'Opium poppy', 'Papaver somniferum', 'the milk of the unripe seed head', 'Severe pain'],
];
export const EVERY = 3;
export const HERBS = LIST.map(([id, name, latin, part, heals], i) => ({ id, name, latin, part, heals, at: (i + 1) * EVERY }));   // at: buildings in the town
export const forWhat = h => 'for ' + (/^Alz/.test(h.heals) ? h.heals : h.heals[0].toLowerCase() + h.heals.slice(1));
export const HERB = Object.fromEntries(HERBS.map(h => [h.id, h]));
// The next one she has not found, if her town is large enough for it. A town that has grown far already is owed several: they come one by one.
export const herbDue = (have, built) => HERBS.find(h => !have.includes(h.id) && h.at <= built) || null;
export const herbNext = have => HERBS.find(h => !have.includes(h.id)) || null;
// What grows in the planter boxes of a jog: a few of the plants she has, another few every time. `last`: the ones of the jog before,
// which wait until the others have had their turn.
export const BEDS = 4;
export function bedsFor(have, last = [], dice = Math.random) {
  const mine = have.filter(id => HERB[id]), mix = l => l.map(id => [dice(), id]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  return [...mix(mine.filter(id => !last.includes(id))), ...mix(mine.filter(id => last.includes(id)))].slice(0, BEDS);
}
