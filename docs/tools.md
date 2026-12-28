# The tools of the trade (28 Dec 2026)

Thirty tools that made pharmacy, from the mortar to the cryo-electron microscope. She is given one for every ten puzzle boards she clears,
all games together, and it stands on her shelf below the healing plants. Only what is hers is shown: no dark shape, no empty place, and
nothing that says how many there are. With none yet, her shelf has no such part.

## Where things are
| What | Where |
| --- | --- |
| The list in its order, which ones are hers, which are news | `src/content/tools.js` |
| The stories and what they were read in | `src/content/tool-notes.js` |
| The things themselves, in 3D | `src/ui/tool-things.js`, with the parts of `ui/award-things.js` (`kitOf`) |
| Their pictures, taken of those things | `assets/tools/<id>.webp`, by `node tools/tools/pictures.cjs http://localhost:8000 [ids]` |
| Shelf and card | `src/screens/tools.js` |
| The moment she is given one | `handOver` in `src/screens/games.js`, `give` and `letGo` in `src/ui/ocha3d.js`, `src/ui/ocha-award.js` |

## The rules
- **Nothing is saved.** Which tools she has follows from `S.cleared`, the boards she has finished. Boards from before the tools came count, and a
  game that comes later counts by itself. So the first thirty may never be reordered or taken out: hers would change. A new one goes at the end.
- **The order is the order of time**, by the year or century on the card. The last one comes with board 300.
- **Not given away elsewhere:** the reading list names only the tools she has (`shelves(tools)`), and the page of rules says only that every
  tenth board brings something.

## The moment
The board is done, the camera steps back a little (`gift` of the scene `games`), the tool comes down into her hands, she holds it to her, lifts
it, and it turns once over her hair, larger than in her hands because she is drawn small there (`grow`). It is the same move as for a title
(`docs/awards.md`), so no bone moves in a new way. In place of her bubble come its picture and name; a tap opens the card. She keeps it until
the next board, or until she leaves; then it goes up and away. A new tool takes the place of her dance.

What a phone has told is kept on it (`crx-tools-told`, a number). Several at once, from boards of before or from another phone, are one moment for
the newest, with the number of the others. Without her figure, with an older kit, or with less movement asked for: the picture and the words alone.

## The words
Every card says when it came, what it is for, a short story, and what the story was read in. Papers were read in their open text or
abstract. Pages of museums and societies were read through a page reader, so the cards tell and do not quote them. Shops of today are not named.
