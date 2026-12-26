# The town from close by, and the ledger (v0.19.0)

**What made the town heavy.** Never the investment pages: they are not in the page until they are opened. It was the town
itself: all 120 plots and everything between them were painted when the game opened, and 36 pictures as tall as the
screen, about 300 MB once unpacked, stayed in the page.

**Now (`src/ui/town-bake.js`).** A tile is there from one screen away and is let go after two: about 50 MB at rest, the
same with 17 buildings as with 120. Finished tiles wait on the phone (Cache Storage `crx-town`), one per place. Painting waits
until the street stands still; then the neighbours are painted ahead. Under the tiles lies the whole town, small and soft.

**A building from close by (`src/ui/spot.js`).** The frame of the town is scaled, nothing is painted on the way; at rest that
one spot is drawn once more, sharp. The card has pages and never needs a long scroll. `box.dataset.held` stills the people.

**London's own forty (`src/content/city-stories.js`, 26 Dec 2026).** Fifteen landmarks, five bridges, ten parks and ten streets,
three pages each: the place, what it has to do with medicines, the money in it, and under every page where it was read. Four
streets are not real addresses and say so. Primrose Hill has no link to medicines but its name, and says that too. The file is
fetched when the first of these cards is opened. The card is a little taller than a building's (`.spotcard.long`), and most
pages fit a phone of 390 by 780 without scrolling: keep a page under 380 letters (`tests/city-stories.test.mjs`). The town may
rise further for a bridge (`deep` in `openSpot`), or the card would lie over it. Every source also stands on the reading list, shelf London.

**The ledger (`src/screens/ledger-book.js`).** One page for the eight ladders; `nav('ledger', 'rnd')` opens a part,
`nav('ledger', 'rnd:3')` a line in it, `nav('home', { building: ['rnd', 3] })` shows it in the town. A closed line is words only; picture and
story are made when it unfolds and one is open at a time. Dates come from `S.bought` (read only); no entry means the date is unknown.
