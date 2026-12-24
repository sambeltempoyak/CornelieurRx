# The puzzle room (since v1.0.1)

Two quiet games beside the counter: **tatami** and **sudoku**. Her menu in the town has one button, Games, which opens
into the two. Both live on one page (`src/screens/games.js`, `styles/games.css`, drawn by `src/ui/games-art.js`); the rules
are pure functions in `src/sim/tatami.js` and `src/sim/sudoku.js`, with the same names in both, so the page does not care
which game it shows.

## The games

| | Tatami | Sudoku |
| --- | --- | --- |
| Board | 8 by 8, sixteen mats of four squares | 9 by 9, nine boxes |
| Rules | every mat holds 1 to 4; every row and column holds each number twice; the same number never touches itself | every row, column and box holds 1 to 9 |
| Easy | 30 printed, one mat at a time is enough | about 40 printed, one box at a time |
| Medium | 20 printed, the same looks | about 32, also along rows and columns |
| Hard | 14 printed, counting along a line | about 27, also what two squares say about the rest |

- **Boards without end.** A board is made from its level and its number (`makeBoard(level, no)`), the same on every phone.
  Board 1 is the first she has not cleared; "Another board" in the rules sheet skips one.
- **One answer, never a guess.** A number is only taken away while the steps of the level still finish the board
  (`opens`). `tests/games.test.mjs` counts the answers with a second solver that shares nothing with the makers.
- **Hints are free and say why first** (`nextStep`): the first press lights the squares and gives the reason, the second
  puts the number down. Notes can be pencilled by hand or all at once.
- **No clock, no score, no way to lose.** A wrong number is shown as a clash and can stay.

## What a board brings

`clearedBoard(game, level)` in `src/core/store.js`, once for each board:

| | Easy | Medium | Hard | Where |
| --- | --- | --- | --- | --- |
| To the Foundation, as a share of an ordinary day | 0.6 | 1 | 1.5 | `BOARD`, `boardGift` in `src/sim/economy.js` |
| Focus | +6 | +10 | +15 | `GAME_FOCUS` in `src/sim/focus.js` |

Friends of the Foundation give for every board she clears, as for a sponsored walk. A good shift brings about 1.3 ordinary
days in three minutes, so the counter stays the quicker way to build and a board is a change of air that still counts.
With a sudoku and a tatami after every three shifts the whole Quarter takes about 140 shifts instead of 209
(`node tools/journey.mjs careful 0.667`). It is counted in her journal (Record).

## What is kept

- In the save: `cleared`, how many boards of each game and level (`'tatami:easy': 4`). Older saves have none and read as
  empty; `covers()` in `src/core/autosave.js` knows it. The level and game ids are promises: add, never rename.
- On the phone only (`crx-games`): the board she is in the middle of, with her notes, one for each game and level.

## The page change

Ocha bends, takes the board and lifts it over her head; the page rises with her hand (`lifted()` in `src/ui/flow.js`, her
move `games` in `src/ui/ocha3d.js`). Without her 3D figure, or with reduced motion, the page rises by itself.

## The pills

The numbers are the counter's own pills, baked once into `assets/games/pills.webp` by `tools/games/pills.cjs` (open
`tools/games/pills.html` in a browser to see them). Run it again after a change to the pill bakery.
