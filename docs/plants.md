# The healing plants (28 Dec 2026)

Forty plants that medicine still leans on. She finds one on her jog for every three buildings in her town, always in the same order, and it
stands on her shelf, in a room of its own. Those she has also grow in the lead planter boxes along the river.

## Where things are
| What | Where |
| --- | --- |
| The list and its order, when one is due, which stand in the boxes | `src/content/herbs.js` |
| The words on the cards, the papers, the WHO list | `src/content/herb-notes.js` |
| The plants, in a pot or bare; the part that heals | `src/ui/herb-art.js`, `src/ui/herb-parts.js` (SVG, drawn in code, lit from the right) |
| The photographs on the cards, whose they are | `assets/herbs/<id>.webp`, `src/content/herb-photos.js` |
| Shelf and card | `src/screens/herbs.js` |
| The find and the planter boxes | `src/screens/jog.js` (`callHerbs`, `stepFore`, `drawBed`), empty box `assets/jog/planter.webp` from `tools/jog/pieces.cjs` |
| In the save | `herbs`, a list of ids. Never rename or remove one. |

## What may stand in the list
1. The plant, or a medicine that comes from it or was built after it, is in use in medicine today. Folk use alone is not enough.
2. There is a paper in a journal for it: a review of trials, a trial, or a history of the medicine. Each card names it.
3. The card says how it heals: the plant itself as a tested extract (`self`), a medicine taken out of it (`from`), or one that chemists
   built after it (`after`). Weak evidence is called weak (ginger, clove, the snowdrop).

Left out on purpose: plants whose use has ended, however famous.

## The order is a judgement
From a gentle helper at building 3 to the plant pharmacy owes most at building 120, by three questions:
- **What did it open?** A new kind of medicine, or a new science, counts most.
- **Is a medicine from it on the World Health Organization's list of essential medicines** (24th list, 2025)? Twenty-five are.
- **How many people does it reach**, and how badly do they need it?

The last five: foxglove (the first medicine to be dosed by careful notes), willow (aspirin), sweet wormwood (artemisinin), cinchona (quinine, the
first remedy for one disease alone), and the opium poppy: morphine was the first alkaloid ever taken pure out of a plant, and with it a dose
could be weighed.

## In the jog
- A plant that is due comes by in its pot with a ribbon, one at a time, ten seconds or more after the last find. When a statue waits too they
  take turns. A town that had grown before this existed is owed several; they come one after the other.
- Each jog picks four of her plants (`bedsFor`); the four of the jog before wait. A box comes at least every third thing on the promenade,
  each plant in its turn, and the first time its name and what it is for are written above. Until she has one, the box with foxgloves goes by.

## The photographs
One real photograph a card (Ejak, 28 Dec 2026), 800 by 600, 21 to 145 KB, fetched when a card is first opened and kept on the phone after that.
- All but one come from Wikimedia Commons, the leaf of the curare vine from iNaturalist. Author and licence were read on each file's own page. Both stand under
  the picture with a link; "cropped" is said too, since the licences ask for it. A cropped picture keeps the licence it came with.
- The Calabar bean shows a plate of 1887 (Köhler): no photograph of it with clear, free terms was found. The one on Commons is put together from
  other people's pages.
- **If the game is ever sold**, the picture of the curare vine must go: its licence is for non-commercial use.
- A new picture needs a new file name (phones keep the old one by its address): let `screens/herbs.js` take the name from the list then.

## Changing a card
Every sentence rests on a passage read in the paper or its abstract on 28 Dec 2026. A new sentence needs a passage too.
