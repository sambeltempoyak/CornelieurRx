# The puzzle room (since v1.0.1)

Two quiet games beside the counter: **tatami** and **sudoku**. Her menu in the town has one button, Games, which opens
into the two. Both live on one page (`src/screens/games.js`, `styles/games.css`, drawn by `src/ui/games-art.js`); the rules
are pure functions in `src/sim/tatami.js` and `src/sim/sudoku.js`, with the same names in both, so the page does not care
which game it shows.

## The games

| | Tatami | Sudoku |
| --- | --- | --- |
| Board | 8 by 8, sixteen mats of four squares, long or square | 9 by 9, nine boxes |
| Rules | every mat holds 1 to 4; every row and column holds each number twice; the same number never touches itself | every row, column and box holds 1 to 9 |
| Easy | 30 printed, one mat at a time is enough | about 40 printed, one box at a time |
| Medium | 20 printed, the same looks | about 32, also along rows and columns |
| Hard | 14 printed, counting along a line | about 27, also what two squares say about the rest |

- **Boards without end.** A board is made from its level and its number (`makeBoard(level, no)`), the same on every phone.
  Board 1 is the first she has not cleared; Restart, under the board, clears her numbers or takes the next board instead.
- **No two alike.** Long and square mats cover the floor in 47,512 ways, each with its number (`floorAt`); a level walks through them
  in long steps, and its first 150 floors all differ, even turned or mirrored. A sudoku's printed numbers lie in one of five kinds of
  pattern. Until 26 December 2026 the mats were all long, which gave only 48 floors: `way` 1 still makes those, for a board begun before.
- **A full board that is not right says so.** She tells what is wrong and where ("row 2 has three 4s"), its keys say "check", and the
  hint lifts a wrong number (`faults`, `stuck`). Before this a full wrong board looked like the end of the game.
- **One answer, never a guess.** A number is only taken away while the steps of the level still finish the board
  (`opens`). `tests/games.test.mjs` counts the answers with a second solver that shares nothing with the makers.
- **Hints are free and say why first** (`nextStep`): the first press lights the squares and gives the reason, the second
  puts the number down. Notes can be pencilled by hand or all at once.
- **No score, no way to lose.** A wrong number is shown as a clash and can stay. No clock runs on the page either: how long a
  board took is told when it is finished (see The times).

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

## The times

Every board is timed (`tick()` in `src/screens/games.js`). Only the time the board could really be seen counts: not while it is being
made, not under a sheet, not with the phone away or asleep, not on another page. Leaving in the middle keeps the time with the board.

- A finished board shows its time and where it stands; a tap on it, the small watch beside the levels, or "The ten best times" in
  her journal opens the sheet (`src/ui/puzzle-times.js`): for each game and level how many boards, the best, the average, the ten best.
- **A board without a hint stands before every board that had one**, whatever the times (`src/sim/times.js`). Otherwise asking for every
  number would fill the list. The hints stand beside the time.
- Boards cleared before 26 December 2026 have no time, and a board begun before then gets none. Nothing is made up; the sheet says how many.
- They are her own times only. Nobody else's list is shown and hers is shown to nobody.

## How the boards look

The small board at the top right opens a row of looks; a tap puts one on, and the row stays while she tries them. Each game keeps
its own. The table is `src/ui/board-skins.js`; the room, the squares and the notes for each look stand in `styles/games.css`
(`[data-look]`); the painters are in `src/ui/games-art.js`.

| Id | Sudoku | Tatami |
| --- | --- | --- |
| `plum` (first, as it always was) | Plum lacquer | Fresh rush |
| `delft` | Delft tiles | Blue cloth |
| `walnut` | Walnut drawer | Old straw |
| `ink` | Ink | Ink |

**Ink** has no colour but one: the number she is looking at (the square or the key she chose, or the one a hint speaks of), on the
board, on its key and in the notes. A clash is still amber and a hint still gold and lilac, because her words name those colours.
When the board is finished the colour comes back to every pill.

A new look: an entry in the table (never rename an id), its lines in `games.css`, and a look at both games on a small phone.

## Where she stands

Ocha stands under the board and never over it, in any outfit, hair or pose: `games` in `SCENES`, `src/ui/ocha3d.js`. Her box begins
where the rim ends. After a change to that camera, or with a taller outfit, look at the lower left corner of both boards.

## What is kept

- In the save: `cleared`, how many boards of each game and level (`'tatami:easy': 4`). Older saves have none and read as
  empty; `covers()` in `src/core/autosave.js` knows it. The level and game ids are promises: add, never rename.
- In the save: `times`, by the same names: `{ n, ms, best: [{ ms, hints, no, on }] }`, how many boards were timed, what they took
  together, and the ten best with their board and day. Older saves have none. `covers()` compares `n`.
- In the save: `looks`, the look of each game's board (`{ sudoku: 'ink' }`). None = the first.
- On the phone only (`crx-games`): the board she is in the middle of, how it was made (`way`), her notes, its time so far and the hints used, one for each game and level.

## The page change

Ocha bends, takes the board and lifts it over her head; the page rises with her hand (`lifted()` in `src/ui/flow.js`, her
move `games` in `src/ui/ocha3d.js`). Without her 3D figure, or with reduced motion, the page rises by itself.

## The pills

The numbers are the counter's own pills, baked once into `assets/games/pills.webp`, and in grey into `pills-ink.webp`, by `tools/games/pills.cjs` (open
`tools/games/pills.html` in a browser to see them). Run it again after a change to the pill bakery.
