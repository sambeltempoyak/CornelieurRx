# The couture dresses

Hygieia sells three: the burgundy kebaya (C021, £48,000), the champagne satin gown (C031, £60,000) and the crimson sequin gown (C030, £75,000).
The two gowns are the finale: at her own pay they come after the last building of the town ([economy.md](economy.md)). What sets the three apart is a
skirt that moves as one sheet of cloth, and three colours at the tailor.

## The skirt is a net of small bones
`src/ui/ocha-net.js`, loaded by `ocha3d.js` for an outfit whose entry in the kit sheet has a `net`.

- A gown has 20 strands of 9 joints. The kebaya has two nets: the batik skirt (17 by 8, closed all round) and the shawl over it (5 by 8), sewn to it.
  The joints are bones like her own in the outfit's one skin, so the whole dress stays one draw and one picture.
- The strands of `ocha-cloth.js` swing each for itself, which suits a hem or a scarf. Here every joint also holds on to its neighbours: a knee that
  lifts one fold takes the next ones along, a turn winds the skirt up, the train lies on the floor and is drawn after her.
- It is position based dynamics (Müller and others, 2006), two rounds a step (the kebaya four), then the joints are kept out of her legs (cones round
  thigh, knee and shin) and above the floor. How it was sewn is kept in the way each joint hangs from the one above, so the drawing comes back when she stands still.
- What it costs: about 3 ms a step on a processor slowed four times (her fur coat 1.5, a plain dress 0.8). It was 15 to 25 at first; most of that was asking
  every place about every part of her legs, so `meeting()` now sorts out once a step which of them can touch at all. Measure again after a change in the loops.
- The three carry a 2048 picture, the other outfits 1024: sequins, satin and batik need it, and only one dress is loaded at a time (360 to 790 KB).
- Nothing is loaded for it but the dress. It rests with the rest of her (`rest.js`).
- `feel` in the sheet says how a cloth behaves (heavy sequins, light satin, stiff batik); the defaults are `FEEL` in the file.
- C021 keeps its older `cloth` beside its `net`: a copy of the game from before nets still finds everything it asks for.

The champagne satin also has the live shine of [shops.md](shops.md), Silk, at 0.6. The crimson gown has not: tried at a half and at full, it takes the depth out of the red.

## Three colours
- In the save a colour belongs to a key, and a couture dress has three keys: `C021` (the main cloth, as it always was), `C021.second`, `C021.shoes`.
  They live in the same fields as every dye, `dyes`, `colours` and `dropped` ([autosave.md](autosave.md)), so no field was added and nothing renamed. A kebaya
  dyed before this keeps its colour. An older copy of the game does not know the two new keys: it leaves off the one that is worn and keeps the paid ones.
- What the second cloth is: the batik of the kebaya, the sequins of the crimson gown, the lining of the champagne one.
- The tailor asks a fifth of the price for the main cloth, half of that for the second and a quarter of it for the shoes (`PART`, `tailorFee`). What is changed in one visit is one order.
- The kit sheet: `game.dye.<ID>` has `map`, `name` and `col` as every outfit has, and `more`, a second picture (red the second cloth, green the shoes, blue the light of both),
  with `second` and `shoes`, each a `name` and a `col`. `lining` in it means the inside of the main cloth, `glint` keeps the sparkle of sequins white.
- `cloth(id)` of the kit answers as before and adds `parts`, one line for each colour. What is given to `dye` may hold the longer keys too.
