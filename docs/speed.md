# Speed: what holds a phone up, and how it is kept light

A phone draws a picture sixty times a second. Whatever keeps its one main thread longer than that is seen as a stop, and a stop just as a page changes is what makes the
game feel heavy. On 28 December 2026 every page and every way between two pages was measured (Chromium, processor four times slower, the graphics chip's own work left out,
a grown town of 64 buildings). The longest stop, in thousandths of a second:

| | before | after |
|---|---|---|
| Sliding along the shelf | 678 | 20 |
| Town to journal | 207 | 39 |
| Journal to town | 318 | 90 |
| Town to Oxford Street | 360 | 90 |
| Oxford Street to town | 161 | 75 |
| Town to pharmacy | 345 | 162 |
| Pharmacy to town | 120 | 85 |
| Town to wardrobe | 82 | 87 |
| Wardrobe to town | 106 | 82 |
| Town to soft toys | 119 | 83 |
| Soft toys to town | 237 | 79 |
| Town to sudoku | 161 | 148 |
| Sudoku to town | 152 | 67 |
| Town to jog | 225 | 165 |
| Jog to town | 127 | 65 |

Means of two walks each. The processor's share while the town rests went from 81 to 60 in a hundred, in the street from 90 to 83.

These are for comparing one version with the next, not the times of a real phone. A difference under 40 is noise. What is left on the way into the pharmacy, a puzzle and the jog is the browser
laying out and handing over a full new page.

## The rules that came out of it
1. **What hangs in rows is a finished picture.** Forty plants and thirty statues drawn as SVG made the shelf stand still for half a second. `tools/shelf/pictures.cjs` draws each
   once into `assets/shelf/` (the plants a second time without their pots, for the planter boxes of the jog), and the hall behind the pharmacy's counter into `assets/hall-night-….webp`. A picture carries the mark of its drawing in its name, so a changed
   drawing gets a new address and no phone keeps the old one. After changing a statue, a plant or the hall: `node tools/shelf/pictures.cjs`, then `npm run build`.
   `tests/shelf.test.mjs` fails when this was forgotten. One large drawing on a card is fine.
2. **A page holds what is looked at.** The shelf has four rooms and only one is there; `hide()` empties the journal. Splitting alone does not help: the room of the plants still
   opened with more than a second when they were drawings.
3. **What will be needed soon is prepared in the pauses** (`src/ui/quiet.js`): her moves (`rehearse()` in `src/ui/ocha3d.js`), the building of Oxford Street (`warmStreet()` in
   `src/ui/street3d.js`), its shader programs and the still she arrives before (`warm()` in `ocha3d.js`). Such work is a generator; every `yield` is a place where it may be laid
   down, and it rests while a page is in motion, a finger is on the screen, she jogs, or she is given an award. Whoever needs a thing before it is ready finishes it at once, as
   it always was, so nothing depends on the pauses. The step-by-step way and the way at once are the same code (`whole()`), so they give the same numbers.
4. **Nothing that moves lives inside the town's drawing.** One question mark bobbing in the SVG had the whole town's drawing made anew sixty times a second. It has its own layer
   now (`.askmark`). A new pin or marker that moves: the same.
5. **What a page did stops when she leaves it.** The pharmacy's hint went on drawing the board from the town.
6. **At the moment of the change, only the page.** Her first words wait until the page stands (`hello` in `src/screens/home.js`); the pharmacy's papers and jars and the shelf's boards come
   one picture after the other.
7. **Two programs for each thing in the street.** It is drawn twice, once for the mirror in the wet road. `turn()` in `street3d.js` remembers both programs; it leans on the inside of three.js
   r160, so look there again if `vendor/three` is ever replaced.

What the game costs while nobody touches it or looks at it: [battery.md](battery.md).

## Measuring again
Compare two versions side by side, one browser at a time: two at once disturb each other. Leave the town alone for ten seconds first, or the preparing is measured too. A browser without
a graphics chip never reports a pause to `requestIdleCallback`, and a busy phone does the same; that is why `quiet.js` goes on after a twentieth of a second.
