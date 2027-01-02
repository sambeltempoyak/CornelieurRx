# The town from close by, and the ledger (v0.19.0)

**What made the town heavy.** Never the investment pages: they are not in the page until they are opened. It was the town
itself: all 120 plots and everything between them were painted when the game opened, and 36 pictures as tall as the
screen, about 300 MB once unpacked, stayed in the page.

**Now (`src/ui/town-bake.js`).** A tile is there from one screen away and is let go after two: about 50 MB at rest, the
same with 17 buildings as with 120. Finished tiles wait on the phone (Cache Storage `crx-town`), one per place. Painting waits
until the street stands still; then the neighbours are painted ahead. Under the tiles lies the whole town, small and soft.

**A building from close by (`src/ui/spot.js`).** The frame of the town is scaled, nothing is painted on the way; at rest that
one spot is drawn once more, sharp. The card has pages and never needs a long scroll. `box.dataset.held` stills the people.

**London's own forty (`src/content/city-stories.js`).** Fifteen landmarks, five bridges, ten parks and ten streets,
three cards each: the story of the landmark, one fun fact that ties it to medicines, and whether it is worth a visit. What the
three were read from stands under the last. All forty are real places: four streets the game once made up now carry the names of real ones that look like their drawings (ids `street3`, `street4`, `street6`, `street9` unchanged). The file is written by
`node tools/import_places.mjs <the text>`: never by hand. It is fetched when the first of these cards is opened. The card is
taller than a building's (`.spotcard.long`); a card has 50 to 90 words and may scroll a little (`tests/city-stories.test.mjs`). The town may
rise further for a bridge (`deep` in `openSpot`), or the card would lie over it. Every source also stands on the reading list, shelf London.

**The ledger (`src/screens/ledger-book.js`).** One page for the eight ladders; `nav('ledger', 'rnd')` opens a part,
`nav('ledger', 'rnd:3')` a line in it, `nav('home', { building: ['rnd', 3] })` shows it in the town. A closed line is words only; picture and
story are made when it unfolds and one is open at a time. Dates come from `S.bought` (read only); no entry means the date is unknown.
