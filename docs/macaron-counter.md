# The macaron counter (design, not yet released)

- **Box, not cabinet.** The shelf is a sky-blue macaron gift box, its lid is the sign, each cell a pleated paper cup. `styles/counter.css`.
- **Tiles.** Each formulary class keeps its letter and shape and becomes a macaron with its own sugar trim (`SHELL` and `macaron()` in `src/ui/sugar.js`). Four in a row: icing arrows. Five: a butterfly. Quarantined batches are tied gift boxes. Each picture is baked once into a small canvas at screen size.
- **Hall.** `src/ui/hall-art.js` draws a glass-vaulted market arcade in one-point perspective, as one SVG string, `day` or `night` by the phone's clock. `setHall()` also takes the address of a picture.
- **Moved.** Practice levels and the class names are in the "?" sheet. The game header is hidden at the counter; the sign and the plates carry it.
- **Her picture** is not in this repository. `globalThis.CRX_ART.counter` gives its address; without it the drawn placeholder stands in.
- **Preview.** `globalThis.CRX_PREVIEW = { screen, S }` opens one screen with a given game, with no sign-in and no server.
- **Small motions.** Matched macarons hop to the slip (or contract) that asked for them; the box rattles on a refresh; at closing the box and signs fade so the hall and its tree show above the summary.
- **Tried and dropped:** the shelf as a drawer at the bottom with the slips above it. The board belongs in the middle of the screen.
- **Skins.** `SKINS` in `src/ui/sugar.js`: macaron box (velvet ground, macarons), apothecary drawer (felt compartments, glazed lids with paper labels), blister pack (foil ground, deep glossy pills). A skin sets the pill look, the cell, the parcel and the frame (`[data-skin]` in `styles/counter.css`); `setSkin(id)` switches it and `S.skin` keeps it. Rule for the eye: ground and pills sit at opposite ends of the value scale.
- **Top of the screen.** A row of today's classes as pills (one lights up while someone waits for it; a tap names it), and an event stamp beside the shift number (`src/content/events.js`; scene only, no rules yet). Slips carry one mark for the buyer (`seal()`).
- **Full screen.** No tabs or header at the counter; one round button leaves, giving up a shift already begun. Size rules are container queries on `main.full`, so the screen can be shown inside a scaled phone frame.
- **Fewer words.** The top holds only the day's story (picture and name) and the formulary pills. Moves are a line of light on the lid of the box (`#light`); money and healthy years show at closing time only. No focus or refresh row; help and practice levels sit behind the round `?`. Slips show the buyer's full name, the request, one class pill and the price. Pill letters are the WHO ATC group letters, drawn in a deeper tone of the pill's own colour.

## The real match-3 (22 Dec)

- **Rules** (`src/sim/match3.js`): three in a line or four in a square clear. Four in a line leave a rocket (`h`/`v`), a square a butterfly (`fly`, flies to a pill somebody waits for), an L or T a bomb (`bomb`), five in a line a star (`jar`, clears a class). Specials go off when cleared or when swapped with a neighbour.
- **Fairness** (`TUNE` in the same file): `luck` leans new pills toward what is waited for, `mercy` adds luck after each move that filled nothing, `cap` limits it.
- **Difficulty** (`DIAL` in `src/sim/balance.js`): `shiftPlan(n)` gives moves, clients, pills per client, parcels, classes on the shelf, medicine tier and the mix of slip kinds for shift n. Investments do not change the shelf.
- **Slips**: kind 0 shows medicine and class, kind 1 asks the class, kind 2 gives only the illness. A right answer pays `PAY.askBonus` more.
- **Money** (`PAY` in `src/sim/economy.js`): a well-played shift earns `typicalPrice(levelsOwned) / PAY.shiftsPerLevel`. `clientOrder()` splits that among the clients and reads the buyer (patient, clinic, city, nation, country) from the order's size. One number, `shiftsPerLevel`, makes the whole game faster or slower.
- **Tuning with numbers**: `node tools/balance.mjs 300` plays shifts with a simple bot and prints how often everyone is served at several points of the game, and what a shift earns against the next investment price.
- **Stories**: an event in `src/content/events.js` names the classes on the shelf that day (`classes`).

## Text sheets, real prices (22 Dec, later)

- **Words from the sheet**: `src/content/text.js` reads Storylines, Conditions and Clients in the columns of the "CRX content" sheet (`useText(bundle)`); `tools/import_text.mjs <folder>` bundles a JSON copy of the rows (and Medicines) into `src/content/sheet-data.js`. A storyline names the 5 or 6 classes on the shelf and the medicines asked for first; a client is picked by scale (1 person to 5 world organisation) and by the classes it orders.
- **Three slips**: 0 medicine and class shown; 1 medicine shown, she taps the class; 2 only the condition shown, she taps the class and the slip then names the medicine. A first right answer pays `PAY.askBonus` more (twice that for a condition).
- **Money on the real ladder**: `LADDER` in `src/sim/economy.js` holds the 8 x 15 researched prices; `PATH` is all 120 sorted; `shiftIncome(L) = PATH[L] / PAY.shiftsPerLevel`. `investPrice(ladder, owned)` is what the home screen charges. `journey()` (printed by `tools/balance.mjs`) shows the whole road: 360 good shifts at 3 per level.
- **Who orders**: `usualTier(L)` by levels owned (`TIER_FROM`), with some slips one size smaller or bigger (`PAY.smallerShare`, `biggerShare`, `sizeStep`).
- **Two specials together**: `igniteFor()` returns one `combo` when both swapped tiles are special (cross, three-line cross, wide blast, three flights, a butterfly carrying a rocket or bomb, a star spreading a special over a class, two stars clearing the shelf). `step()` reports every special that went off in `burst`, which the screen draws.
- **Story pictures**: `STORY_ART` in `src/content/events.js`, one per storyline id; `stampArt(stamp, id)`.
- **Outfits**: `outfitPrice(i, n, L)` prices outfit i of n in shifts of work (`PAY.outfitShifts`, `outfitStep`, `outfitSpread`), never below a few shifts at her current level.

## Pharmacy pieces, the guide and free moves (23 Dec)

- The four special pieces are now things from a pharmacy (`specialArt` in `src/ui/sugar.js`); the rules in `sim/match3.js` are unchanged.
  Snake (`h` / `v`, four in a line) eats its row or column. Dropper (`fly`, a square) sends one drop to a pill somebody waits for.
  Mortar (`bomb`, an L or a T) grinds what is around it. Flask (`jar`, five in a line) breaks and takes one class.
- Every piece and every change of rule (a new story and its shelf, parcels, bonus questions, condition slips) is named once on a small
  card over the box (`tell()` in `screens/counter.js`; remembered on the device under `crx-m3-seen`). The "?" sheet shows all of them
  with pictures, and what changes from shift to shift.
- A shift no longer ends when the moves run out. The line of light is a quick-hands bonus (`PAY.spareMove` per move of light left);
  the shift lasts until everyone is served. `DIAL.moves` now sets how long the light lasts.

## Every shift different (23 Dec)

All dials are at the end of `src/sim/balance.js`.
- **Shelves** (`SHELVES`, `pickShelf`): since the second round the shape is drawn at random for every shift (plain box for the first two), gaps show the hall, and the shelf draws its own ground and border (`bakeGround`). Shapes: the plain 7 by 7 box, a tall 7 by 9,
  two cabinets, a long 8 by 8 counter, a window shelf, steps, a cross, an hourglass. A shape is rows of text, `#` for a gap. In the engine a
  gap is a `HOLE` tile: nothing stands there, nothing clears it, pills fall past it. Orders grow with the number of places on the shelf.
- **Days** (`DAYS`, `dayFor`): from the third shift most shifts are a kind of day: delivery day (many parcels, each one opened pays),
  rush hour (three slips, small orders), bulk order (two very large orders), compounding day (each special piece made pays).
- **The mixture** (`MIX`, `mixBatch`): numbers on three of the pills in the sign. Any pill of the class counts. A finished batch pays
  `MIX.pay` of a shift's income times the batch number, then a bigger batch begins.
- Extras are paid on top of the slips, so a shift can now earn roughly 10 to 40 percent more than `shiftIncome`; turn `MIX.pay` and
  the days' `per` down if the journey feels too quick.

## The story page (23 Dec)

Tapping the story sign opens its page: picture on the left, a short paragraph on what the story is about, one true story from the real
world, and the classes on the shelf. Text is in `src/content/story-facts.js` (20 storylines, 115 true stories, five or six each). A different
one shows each time the page opens; "Another true story" turns to the next. Each was written from general knowledge; 16 of the less
familiar ones were looked up by search to confirm the event or study exists, none was read in full at its source.

## Rendered pills, a tray and jars (23 Dec, later)

No cards and no paper. Each look is made once in code and kept as a picture; nothing is downloaded.
- `src/ui/pill-bake.js`: a small WebGL2 ray marcher renders each pill, parcel and the jar once, at screen size, lit warm from the right with a lilac
  bounce from the left. Without WebGL2 the drawn pills and a plain jar stand in. Special pieces carry their picture and a gold rim, not the letter.
- `src/ui/tray.js`: the porcelain shelf around any outline; the line of light runs along its rim.
- `src/ui/jar.js`: an order is a glass jar that fills with its own pills and gets its lid when it is complete.
- `src/ui/fx.js`: one canvas for what flies (crumbs, the snake, the drop, the splash). It only runs while something is in the air.
- The desk has a fixed height, so the shelf never jumps when an order changes.

## What ties the shifts together (23 Dec, later)

Rules in `src/sim/loop.js`, tests in `tests/sim.test.mjs`, pages in `src/screens/keepsakes.js`. Every rule only gives: nothing expires, no streaks, no timers.
Each can be taken out alone:

| Mechanic | Where to turn it off |
| --- | --- |
| A finished mixture leaves a tool (tweezers, shaker), up to three of each | `TOOL_CAP = 0` |
| Two kinds of day to choose from at closing time | return one day from `dayChoices` |
| Regulars: a thank-you after 2, 5, 10 and 20 orders; the client book | empty `REGULARS` |
| The morning post: a true story, half a shift's money and a tool, on the first visit of a day | `postDue` returns false |
| A jog leaves one or two special pieces on the next shelf; being tired no longer makes anything harder | `starters` in `sim/focus.js` |
| A shift waits as she left it, also after the game is closed (`crx-m3-shift` on the phone) | `keepShift` in `screens/counter.js` |
| No swaps left: the pills are shaken and special pieces kept, where the shelf used to be dealt again | `shake` in `sim/match3.js` |

New saved keys: `tools`, `clients`, `post`. Older saves have none of them and are read as empty. `node tools/balance.mjs` now also plays the whole loop:
about 20 moves a shift, 18 after a jog; mixtures, days and flair add about a fifth to the slips, thank-yous about an eighth more.

## The papers (23 Dec, midday)
The striped counter is gone. Each order is a paper with its jar standing in front of it on the floor of the hall, and the paper carries everything: sender, name, packs, medicine, class and pay.

| Sender (scale in the Clients sheet) | Paper |
|---|---|
| 1 neighbours | till receipt with torn edges and a barcode |
| 2 clinics, pharmacies, schools | invoice with an ink stamp; a school writes on lined paper |
| 3 hospitals | formal cream letter with a crest and a wax seal |
| 4 national bodies | ministry letter with the country's flag as a postage stamp and a gold seal |
| 5 world bodies | airmail letter with a stamp of its own work and a postmark |

- `src/ui/papers.js` draws the paper as SVG at its real size on screen (`paperSvg`), so nothing is stretched. The sign in a stamp follows the client's kind (`BY`). The signs are invented: no real emblem, never the red cross.
- `fitWords` makes the words smaller until they fit: a line with a word wider than the paper by itself, then all lines together for the height. Long words may break at their joints (`soft`). Nothing is cut. Checked with all 78 clients, the longest medicines and class names, two and three orders, on five screen sizes.
- A delivered order gets a "Sent" stamp. Tapping a paper opens the client book.
- The tools wait under the two round buttons at the top.
- Ocha is a big half body that runs off the bottom of the screen. While she dances the camera steps back to `wide` (`SCENES.counter` in `ui/ocha3d.js`), all of her shows, and it comes close again when the last dance ends.
