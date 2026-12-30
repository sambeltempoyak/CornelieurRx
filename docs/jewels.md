# Glasses and jewellery

Twenty-one pieces for five places on her, all sold at Sapphire Prescription on Oxford Street and kept in the "Jewels" drawer of her wardrobe.
One of each kind is worn at a time. Each was drawn after something true from the history of medicine, told on the page with its source
(`src/content/jewels.js`), and each name has lettering of its own (`tools/titles.py`).

| Place | Pieces, cheapest first, as the shop shows them |
|---|---|
| Glasses | Benzene rings £160, Amber bottle £240, Dispensing specs £365, Mauve measles £540 |
| Earrings | Little capsules £45, Lunar silver £150, Sugared pills £220, Foxglove bells £1,900 |
| Necklaces | One more coffee £95, A scruple or two £320, Pearl cordial £3,400, The pomander £5,200 |
| Bracelets | Only a bangle £18, Read by touch £110, Pulse watch £680, Perfectly sober £4,600 |
| Rings | Insulin crystal £130, Cramp rings £390, Take this £1,500, Crystal violet £6,800, Repeat prescription £9,400 |

Prices follow what such things cost in London in December 2026, read on the sellers' own pages: acetate round glasses £325 to £410 (Cutler and Gross), a gold-plated
silver necklace £148 (Astley Clarke), charm drops £190 (Dinny Hall), a twisted copper cuff £12.50 (Folksy), a gold line of amethysts £595 (Robert Gatward), a gold signet
£1,595 to £5,750 (Cassandra Goad, Garrard), a chain with eighteen pearls £1,600 (Mikimoto). The sapphire's price is an estimate: the jewellers' pages read for it show none.

## Where each part is
- `src/ui/jewel-things.js` draws a piece from its id, in metres, and shades it: gold, silver, pearl, enamel, glass, all in one small shader with no picture. A piece is 900 to 18,000
  triangles in one or two draws.
- `src/ui/ocha-jewels.js` puts it on her, takes it off, turns the bracelet with the skin of her wrist, lets the earrings swing and sets the watch to the phone's clock.
- `src/ui/ocha3d.js`: `adorn({ eyes, ears, neck, wrist, finger }, perch)`, `under(slot, outfit)` and `regard(slot, long)`, the camera that comes close. For her hand she holds it out
  in a still of one of her own moves; no clip and no bone was changed for the jewels.
- `src/screens/shops.js` (the jeweller: `places`, `wearGem`) and `src/screens/wardrobe.js` (`jewelPlate`, `gemNext`, `near`).

## The places on her
Glasses and earrings belong to her head, which is the same with every outfit and haircut: the lobes are numbers in `ocha-jewels.js`, the glasses in `SEAT` of `jewel-things.js`.

- **Glasses rest low, as in her concept pictures.** Two of those wear a pair: C017 has the middle of the lenses a sixth of the distance between her pupils below them, the upper edge just under her
  brows; C010 has them so low on her nose that she looks over them. So a pair rests with its upper edge just under her brows, never over them, and lies on her nose: the lower it sits, the further
  ahead it comes. That was measured on her face at rest and with her widest smile: `node tools/jewels/seat.cjs http://localhost:8080/ FOLDER-URL D201` prints the numbers for a new pair.
  The arms are drawn from wherever the front is to the top of her ears.
- **She moves them herself.** With the glasses in view in the "Jewels" drawer, a finger drawn up or down over her face takes them along, and so does the small rail beside her
  (`src/ui/perch.js`; arrow keys too). -1 is over her brows, 0 where they rest, 1 low on her nose; each pair remembers its own (`perch` in the save). She wears them so everywhere.

Neck, wrist and finger differ with every outfit, so they are measured once and kept in `jewels.json` beside her other files (`game.jewels` in `kit.json`): how a chain lies on her
skin or on the cloth, point by point with the bones each point follows; how far out her wrist or cuff is in 32 directions; how thick her finger is. After a change to an outfit's shape, or for a new outfit:

    node tools/jewels/fit.cjs http://localhost:8080/ FOLDER-URL jewels.json C001,C002

That file comes from her private figure, so it stays out of this repository like the rest of the kit. A kit without it shows glasses and earrings only.

- **A place can be covered.** Seven outfits have a scarf, a bow or pearls of their own where a necklace would lie, one has sleeves down to the hand. `under` in `jewels.json` says so, the page says it in words
  (`COVERED`), and in the shop she slips into something of hers that shows the piece.
- **Painted necklaces.** Fifteen outfits came with a fine necklace in the painting itself. Only while she wears one of her own, a small patch (`C012_bare.webp`, a private file too) is laid over it in a
  copy of the picture, and over the tailor's mask where that needs it (`…_bare_dye.webp`). Take the necklace off and the outfit is as it was made.

## Weight
A piece is drawn when it is put on, which takes less than a quarter of the time of putting on an outfit. With one of every kind on her, no change of page takes longer than before; while she jogs the
phone's processor has about a tenth more to do. The measured file is 110 KB, the patches 5 KB each.

## A new piece
1. A row in `src/content/jewels.js`: a new id (D2 glasses, D1 earrings, D3 necklaces, D4 bracelets, D45 rings), its shop, price, words and source. Something true, from a page you have read.
2. Its shape in `src/ui/jewel-things.js`; for glasses also its row in `SEAT`.
3. Its lettering: a row in `tools/titles.py`, run it, keep only the new files.
4. `node tools/save_shape.mjs`, `npm run build`, `npm test`. The ids are in players' saves from then on ([autosave.md](autosave.md)).
5. Look at it on her: with all four haircuts for the head; for the neck on a bare neck, a collar and a roll neck; for the hand while she moves.
