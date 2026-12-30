# The six houses of Oxford Street

Each shop has a mark, a typeface and a kind of sign of its own, chosen from what it sells (`src/content/outfits.js`) and from the pharmacy story
its name already carries (`SHOPS` in `src/ui/shop-art.js`). The test: cover the names and the six can still be told apart.

| House | Sells | It would commission | Typeface (all SIL OFL) | Mark |
|---|---|---|---|---|
| **Dorothy Hodgkin** | what she wears to the office: blouses, black tailoring, a trench coat, wool and tweed: £520 to £8,800 | A milk-bar sign of 1951: a long navy enamel pan with round ends, the name on two lines in glass tube, rising as on a sports shirt, a coral stroke under it. Three rods with a ball each, as the Festival of Britain ended everything. Cold neon light. High on the near left front. | Grand Hotel: one even line, the way a tube is bent | Six dots round a ring: her insulin crystal as the Festival Pattern Group printed it. The same figure is on the shop's wall. |
| **Barber & Surgeon** | four haircuts | The pole is the arm: red for surgery, white for barbering, turning, a brass ball at its end. Under it on two chains a plaque of oxblood enamel lettered as a sign-writer does a window: one word on an arch, one on a line, the & between. Bulbs round it that run when the shop is lit. | The Fell types (IM Fell Double Pica on the sign, IM Fell English SC inside): the letters London printed with while the two trades were one company, 1540 to 1745 | The italic & that joined the two trades |
| **Mauveine** | dates, dinners, galas, a silk wrap dress and the Christmas party, £4,800 to £36,000 | No board at all. One length of silk in Perkin's colour from a gilded pole, the name worked down it in gold, a gold fringe. It stirs. A house at these prices shows cloth, not a sign. Near right, at the edge of the picture. | Bodoni Moda, capitals set wide: the fashion letter, and the "modern" face of 1856 | The drop of dye he found at the bottom of his flask, hung from the pole as a jewel, an M in it |
| **Jacob Bell** | casual and sporty: tank top, gym sets, hoodies, a football shirt, autumn layers, linen, tennis whites: £95 to £920 | A chemist's label made large: a painted green board with its corners cut in, gilded letters with a painted shade, hung from wrought iron with a scroll, two brass swan-neck lamps over it. Far right, under the silk. | Libre Caslon Text bold: Caslon was the English letter of 1798, when his father opened on this street | A gilded bell in the board's crest: his name |
| **Hygieia** | couture, the last pieces she reaches: the kebaya and the six finale gowns, £48,000 to £130,000, each with three colours at the tailor ([couture.md](couture.md)) | The goddess herself, as large as the front allows: a gown of pleated light, her bowl in one hand and the snake over her shoulders. The front is her small temple, ivory and gold, with one great window for three gowns. Beside her at the crossing, left. | Marcellus SC: Roman letters as they were cut in stone | The bowl and snake, the sign of pharmacy |
| **Sapphire Prescription** | all jewellery and glasses, £18 to £9,400 | One cut sapphire hung like an earring from the wall, its name on a gold belt in two lines, as on a bottle. The front is lacquer the blue of the stone, small pointed windows and a net of pierced gold. Beside her at the crossing, right. | Aref Ruqaa bold: Latin letters with the swell of a reed pen, for stones that came to London from the East | The stone, cut, with the R and its stroke that opens a prescription |

The names Hygieia and Sapphire Prescription are the maker's own choice. These two stand nearest and are out of sight when she looks straight down the street: on the first visit the look round goes far enough
to show both (`open(true)`, `tellNew` in `src/screens/shops.js`). Their ground floors are in `src/ui/street-houses.js`, drawn whole instead of by `front`.

## What a shop sells
By what she wears it for, as the maker set it on 29 December 2026: Jacob Bell casual and sporty, Dorothy Hodgkin for the office, Mauveine for dates, dinners and events, Hygieia the couture she reaches
last, Sapphire Prescription every jewel and all glasses. `RAILS` in `src/content/outfits.js` lists the outfits of each shop (`SOLD_AT` reads it by outfit), so **a new piece is one id in that list**. A shop of kind `gem`
sells the jewels that name it in `src/content/jewels.js`. Moving a piece never touches a save: what she has is kept by its own id.

## The signs she can hang
Every house has more than one sign. A finger held on a sign, or on the shop under it, for half a second swings the old one shut against the wall and
the next one out; the page says its name. The choice is kept in her game (`S.signs`, shop -> sign; empty = the first of the list). The first
four that hang first were picked by the first player herself, 25 Dec 2026.

| House | Hangs first | The others |
|---|---|---|
| Dorothy Hodgkin | `crystal`: her insulin figure of 1951 as a lamp of coloured dots, the name thrown across it on a coral flash (Yellowtail, Apache Licence 2.0) | `tube`: the milk bar sign described above. `atoms`: her name as a molecule, DOROTHY and the H of Hodgkin, eight enamel discs bonded in a zigzag (Paytone One) |
| Barber & Surgeon | `plaque`: the pole and plaque described above | `shears`: hung open from two chains, a word cut into each blade. `tower`: the pole at its full height, two plates clasped round it |
| Mauveine | `blade`: tall, stepped, with bulbs round it (Limelight) | `silk`: the length of silk described above |
| Jacob Bell | `bell`: a green enamel bell with his name round it, a lamp for a clapper | `board`: the label described above. `carboy`: the great glass flask of a chemist's window, his name on its label |
| Hygieia | `goddess`: described above | `bowl`: her bowl with the snake round it, light standing in it |
| Sapphire Prescription | `drop`: the sapphire described above | `ring`: a gold ring as large as a cartwheel, the name across it as on a station |

A new sign: a function in `src/ui/street-signs.js` and a line in `SIGNS`. Its `id` is in players' games from then on, so it is never renamed or
removed. A sign this game does not know shows as the first and stays written down. `tests/signs.test.mjs` checks each one; look at it beside every sign of
its neighbour on the same side of the road.

## Where it is made
- **Street**: the signs are in `src/ui/street-signs.js`, each a function and a line in `SIGNS` that places it (how far down the street, how far
  from the wall, foot and head); `src/ui/street3d.js` hangs them on a hinge (`hinged`, `ready`, `hang`) and turns them. `fascia` writes the name small
  on the band over each shop's own windows. The shader moves the silk (kind 3) and paints the turning pole (kind 4). A finger on a sign opens its shop,
  a finger held on it changes it (`look` in `src/screens/shops.js`): `pick` reads the same numbers.
- **Letters**: `tools/titles.py` cuts the faces for the page (`assets/titles/<id>.woff2`, `.t-<id>` in `styles/titles.css`) and writes the
  sign outlines (`src/ui/street-letters.js`) as straight runs, thinned to half a hundredth of a capital's height. Run it with a folder of unpacked
  `@fontsource` packages; it rewrites every title font, so keep only the files that should change.
- **Inside**: `shopMark(id)` in `src/ui/shop-art.js` draws the mark beside the name; `[data-house]` in `styles/shops.css` gives the name and the
  price ticket the house's colour and light. A piece keeps the lettering of its own name; its price is in the house's face.
- **Still pictures** for slow phones, `assets/street.webp`, `street-l.webp`, `street-r.webp`: the page at 400 x 860, twice the pixels, looking straight down the street and `BESIDE` to the left and the right (a swipe goes from one to the next), without her
  and without the page's title; WebP at quality 76. They show the signs that hang first, and there a held finger only says that the picture stays.

- **Sapphire Prescription**: a camera that comes close, and five words above for the five places on her: [jewels.md](jewels.md).
- **A tap while she is still changing is kept, never lost**: the tailor comes when she is done (`call` in `src/screens/shops.js`), and the first garment of a rail is only
  put on when nothing has been chosen yet.

## Rules the signs keep
They face down the street, in true perspective, each fixed to its own front. At rest none covers another, the bus, a lamp, the people or the
page's title and purse, down to a page of 360 x 640; the smallest capital is about 10 px there. Before changing a size, look at 412 x 892 and
360 x 640. Weight: about 142,000 triangles, 38 draws and 23 textures for the whole street (each sign is two draws of its own, so that it can swing); a sign stays under 9,000 triangles.

## Nothing in the same place twice
Two pieces whose faces lie in exactly the same place blink: the graphics chip cannot tell which is in front and decides anew at every breath of the camera. Ejak saw it on 30 December 2026, worst on the
arches of Sapphire Prescription; the street had some 7,000 such places (pairs of triangles). Now `box` makes every box larger by a hair (2 to 8 mm), a different one for each of the eleven that follow each other. By hand: what lies on a box stands
at least 12 mm off it, what lies on a sign's plate at least 5 mm. The camera sees from 20 cm on (`near`), no closer: the nearer that is, the coarser the depth of everything far away.
`tests/street.test.mjs` finds every such pair, on the street, the cars and all signs. The street is one piece of code for phone, laptop and every picture quality, so one repair serves them all.

## Silk, pearl and leather
Some cloth shines: soft bands that slide over the folds as she turns (`src/ui/ocha-silk.js`). It is worked out from the way the cloth faces the player and
bent by the folds in the green of the tailor's mask, so an outfit needs that mask first. No extra picture, no extra draw; outfits not named are untouched.

The kit sheet names them in `game.shine`, one entry per outfit: `"C009": { "kind": "leather", "much": 1, "on": "b" }`.
- `kind`: `satin` (coloured silk), `evening` (the same in a deep colour, with less white), `pearl` (white satin: the cloth goes deeper between the bands, because white has no room to get lighter), `leather`
  (narrow, whiter lights). Each is one row of numbers in `SHINE`; a new cloth is a new row.
- `on`: where. `r` (the default) = the cloth the tailor can dye. `b` = the mask's blue, a mark of its own, for an outfit where another piece shines:
  the skirt under a knitted jumper, the jacket but not the jeans. Where blue marks, the green has to hold that piece's folds as well.
- `much`: strength, 1 = as tuned.

`game.silk` (`{"C029": 1}`) is the older spelling of satin on `r` and still works.

## Sources
Fonts from the `@fontsource` packages on npm; licences in `assets/titles/LICENCES.txt`. The Fell types are digitally reproduced by Igino Marini.
Stories and their links are in `SHOPS`. No picture was copied; everything is drawn in code.
