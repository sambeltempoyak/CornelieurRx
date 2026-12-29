# The four houses of Oxford Street

Each shop has a mark, a typeface and a kind of sign of its own, chosen from what it sells (`src/content/outfits.js`) and from the pharmacy story
its name already carries (`SHOPS` in `src/ui/shop-art.js`). The test: cover the names and the four can still be told apart.

| House | Sells | It would commission | Typeface (all SIL OFL) | Mark |
|---|---|---|---|---|
| **Dorothy's** | tank tops, gym sets, hoodies, a football shirt, linen: £95 to £390 | A milk-bar sign of 1951: a long navy enamel pan with round ends, the name in one glass tube, rising as on a sports shirt, a coral stroke under it. Three rods with a ball each, as the Festival of Britain ended everything. Cold neon light. High on the near left front. | Grand Hotel: one even line, the way a tube is bent | Six dots round a ring: her insulin crystal as the Festival Pattern Group printed it. The same figure is on the shop's wall. |
| **Barber & Surgeon** | four haircuts | The pole is the arm: red for surgery, white for barbering, turning, a brass ball at its end. Under it on two chains a plaque of oxblood enamel lettered as a sign-writer does a window: one word on an arch, one on a line, the & between. Bulbs round it that run when the shop is lit. | The Fell types (IM Fell Double Pica on the sign, IM Fell English SC inside): the letters London printed with while the two trades were one company, 1540 to 1745 | The italic & that joined the two trades |
| **Mauveine** | couture and evening wear, £2,400 to £70,000 | No board at all. One length of silk in Perkin's colour from a gilded pole, the name worked down it in gold, a gold fringe. It stirs. A house at these prices shows cloth, not a sign. Near right, at the edge of the picture. | Bodoni Moda, capitals set wide: the fashion letter, and the "modern" face of 1856 | The drop of dye he found at the bottom of his flask, hung from the pole as a jewel, an M in it |
| **Jacob Bell** | blouses, skirts, a black suit, tennis whites: £520 to £920 | A chemist's label made large: a painted green board with its corners cut in, gilded letters with a painted shade, hung from wrought iron with a scroll, two brass swan-neck lamps over it. Far right, under the silk. | Libre Caslon Text bold: Caslon was the English letter of 1798, when his father opened on this street | A gilded bell in the board's crest: his name |

## The signs she can hang
Every house has more than one sign. A finger held on a sign, or on the shop under it, for half a second swings the old one shut against the wall and
the next one out; the page says its name. The choice is kept in her game (`S.signs`, shop -> sign; empty = the first of the list). The four
that hang first were picked by the first player herself, 25 Dec 2026.

| House | Hangs first | The others |
|---|---|---|
| Dorothy's | `crystal`: her insulin figure of 1951 as a lamp of coloured dots, the name thrown across it on a coral flash (Yellowtail, Apache Licence 2.0) | `tube`: the milk bar sign described above. `atoms`: her name as a molecule, eight enamel discs bonded in a zigzag (Paytone One) |
| Barber & Surgeon | `plaque`: the pole and plaque described above | `shears`: hung open from two chains, a word cut into each blade. `tower`: the pole at its full height, two plates clasped round it |
| Mauveine | `blade`: tall, stepped, with bulbs round it (Limelight) | `silk`: the length of silk described above |
| Jacob Bell | `bell`: a green enamel bell with his name round it, a lamp for a clapper | `board`: the label described above. `carboy`: the great glass flask of a chemist's window, his name on its label |

A new sign: a function in `src/ui/street-signs.js` and a line in `SIGNS`. Its `id` is in players' games from then on, so it is never renamed or
removed. A sign this game does not know shows as the first and stays written down. `tests/signs.test.mjs` checks each one; look at it beside every sign of
its neighbour on the same side of the road.

## Where it is made
- **Street**: the signs are in `src/ui/street-signs.js`, each a function and a line in `SIGNS` that places it (how far down the street, how far
  from the wall, foot and head); `src/ui/street3d.js` hangs them on a hinge (`hinged`, `ready`, `hang`) and turns them. `fascia` writes the name small
  on the band over each shop's own windows. The shader moves the silk (kind 3) and paints the turning pole (kind 4). A finger on a sign opens its shop,
  a finger held on it changes it (`look` in `src/screens/shops.js`): `pick` reads the same numbers.
- **Letters**: `tools/titles.py` cuts the four faces for the page (`assets/titles/<id>.woff2`, `.t-<id>` in `styles/titles.css`) and writes the
  sign outlines (`src/ui/street-letters.js`) as straight runs, thinned to half a hundredth of a capital's height. Run it with a folder of unpacked
  `@fontsource` packages; it rewrites every title font, so keep only the files that should change.
- **Inside**: `shopMark(id)` in `src/ui/shop-art.js` draws the mark beside the name; `[data-house]` in `styles/shops.css` gives the name and the
  price ticket the house's colour and light. A piece keeps the lettering of its own name; its price is in the house's face.
- **Still picture** for slow phones, `assets/street.webp`: the page at 400 x 860, twice the pixels, looking straight down the street, without her
  and without the page's title; WebP at quality 78. It shows the signs that hang first, and there a held finger only says that the picture stays.

- **The glass case**: glasses and jewellery in the three clothes shops, with a camera that comes close: [jewels.md](jewels.md).
- **A tap while she is still changing is kept, never lost**: the glass case opens at once, the tailor comes when she is done (`call` in `src/screens/shops.js`), and the first garment of a rail is only
  put on when nothing has been chosen yet.

## Rules the signs keep
They face down the street, in true perspective, each fixed to its own front. At rest none covers another, the bus, a lamp, the people or the
page's title and purse, down to a page of 360 x 640; the smallest capital is about 10 px there. Before changing a size, look at 412 x 892 and
360 x 640. Weight: about 133,000 triangles, 34 draws and 23 textures for the whole street (each sign is two draws of its own, so that it can swing); a sign stays under 9,000 triangles.

## Sources
Fonts from the `@fontsource` packages on npm; licences in `assets/titles/LICENCES.txt`. The Fell types are digitally reproduced by Igino Marini.
Stories and their links are in `SHOPS`. No picture was copied; everything is drawn in code.
