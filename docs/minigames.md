# The puzzle room (since v1.0.1)

Three quiet games beside the counter: **tatami**, **sudoku** and, since 27 December 2026, **fillomino**. Her menu in the town has one
button, Games, which opens into the three. They live on one page (`src/screens/games.js`, `styles/games.css`, drawn by
`src/ui/games-art.js`); the rules are pure functions in `src/sim/tatami.js`, `sudoku.js` and `fillomino.js`, with the same names in
all of them, so the page hardly cares which game it shows.

## The games

| | Tatami | Sudoku | Fillomino |
| --- | --- | --- | --- |
| Board | 8 by 8, sixteen mats of four squares, long or square | 9 by 9, nine boxes | 8 by 8, a garden laid out in beds |
| Rules | every mat holds 1 to 4; every row and column holds each number twice; the same number never touches itself | every row, column and box holds 1 to 9 | a number says how many squares its bed has; two beds of the same size never touch along a side |
| Easy | 30 printed, one mat at a time is enough | about 40 printed, one box at a time | 30 printed, beds of up to five, a bed with one way to grow |
| Medium | 20 printed, the same looks | about 32, also along rows and columns | 24, up to six, the square a bed cannot do without |
| Hard | 14 printed, counting along a line | about 27, also what two squares say about the rest | 22, up to eight, one bed that closes a square to another |

- **Boards without end.** A board is made from its level and its number (`makeBoard(level, no)`), the same on every phone.
  Board 1 is the first she has not cleared; Restart, under the board, clears her numbers or takes the next board instead.
- **No two alike.** Long and square mats cover the floor in 47,512 ways, each with its number (`floorAt`); a level walks through them
  in long steps, and its first 150 floors all differ, even turned or mirrored. A sudoku's printed numbers lie in one of five kinds of
  pattern. A garden is laid out by lot, bed by bed. Until 26 December 2026 the mats were all long, which gave only 48 floors: `way` 1 still makes those, for a board begun before.
- **A full board that is not right says so.** She tells what is wrong and where ("row 2 has three 4s"), its keys say "check", and the
  hint lifts a wrong number (`faults`, `stuck`). Before this a full wrong board looked like the end of the game.
- **One answer, never a guess.** A number is only taken away while the steps of the level still finish the board
  (`opens`). `tests/games.test.mjs` counts the answers with a second solver that shares nothing with the makers.
- **Hints are free and say why first** (`nextStep`): the first press lights the squares and gives the reason, the second
  puts the number down. Notes can be pencilled by hand or all at once.
- **No score, no way to lose.** A wrong number is shown as a clash and can stay. No clock runs on the page either: how long a
  board took is told when it is finished (see The times).

**The garden** differs from the other two in a few things. Its beds are not printed: `paintBeds` draws them as she finds them, a tint while
one is growing, with a gold edge and leaves when it has its size. Some beds have no printed number at all. What counts as a full bed is read
from what she has put down (`groups`), never from the answer. A number can be **drawn**: press on one, or choose its key, and move over
the neighbours; the stroke ends when the bed has its size, and one Undo takes it back. Keys no bed of the level can have are laid by.

## What a board brings

`clearedBoard(game, level)` in `src/core/store.js`, once for each board. The measure is the thinking a board asks for, the same for all
three games (`src/sim/puzzle-pay.js`): **a sixth of an ordinary day to the Foundation for every minute, and ten focus for six minutes.**

| | Easy | Medium | Hard |
| --- | --- | --- | --- |
| Tatami | 4.5 min: 0.75 day, +8 | 6 min: 1 day, +10 | 9 min: 1.5 days, +15 |
| Sudoku | 7.5 min: 1.25 days, +13 | 10 min: 1.67 days, +17 | 13 min: 2.17 days, +22 |
| Fillomino | 3.5 min: 0.58 day, +6 | 6.5 min: 1.08 days, +11 | 8 min: 1.33 days, +13 |

The minutes are **an estimate, not a measurement**: `node tools/puzzle-work.mjs` solves boards with the steps of the hints and gives every
kind of step the seconds a calm player is taken to need. Until 26 December 2026 every game gave 0.6, 1 and 1.5 days; no board gives less now.
When there are enough real times (the journal keeps them), set `WORK` by those.

Friends of the Foundation give for every board she clears, as for a sponsored walk. A good shift brings about 1.3 ordinary
days in three minutes, so the counter stays the quicker way to build and a board is a change of air that still counts.
With two medium boards after every three shifts, the games by turns, the whole Quarter takes about 130 shifts instead of 209
(`node tools/journey.mjs careful 0.667`). It is counted in her journal (Record).

Since v1.6.0 a board pays her own purse too: a fee for her time, the same share of her ordinary shift as the gift is of the
Foundation's day (`boardFee` in `src/sim/economy.js`). Before, boards built the town and left her dresses where they were.

Every tenth board, all games together, also brings a tool of her trade: [tools.md](tools.md).

## The times

Every board is timed, and since 29 December 2026 every shift at the counter and every jog too, all by the same watch (`src/ui/watch.js`).
Only the time it could really be seen counts: not while it is being made, not under a sheet, not with the phone away or asleep, not on
another page, and not later than three minutes after the last touch. Leaving in the middle keeps the time with the board or the shift.

- A finished board shows its time and where it stands; a tap on it, the small watch beside the levels, or "The ten best times" in
  her journal opens the sheet (`src/ui/puzzle-times.js`): for each game and level how many boards, the best, the average, the ten best.
- **A board without a hint stands before every board that had one**, whatever the times (`src/sim/times.js`). Otherwise asking for every
  number would fill the list. The hints stand beside the time.
- Boards cleared before 26 December 2026 have no time, and a board begun before then gets none. Nothing is made up; the sheet says how many.
- They are her own times only. Nobody else's list is shown and hers is shown to nobody.
- **A shift** tells its time when it closes, never while she plays: nothing there is a race. A rush hour has small orders and a bulk day huge
  ones, so shifts are compared by the time **one pill** took (`pace()`), and the ten quickest are listed that way.
- **A jog** has a running watch beside the metres, as a runner has. It is no race either: the ten **longest** are listed. It goes by the real
  time (`run.ms`), not by the time in the run (`run.t`, which a slow phone stretches and which her speed and her focus follow).
- Shifts and jogs from before have no time, and a shift that was under way when the watch came gets none.

### All the time she played

`watch()` in `src/main.js` adds up how long the game is played, page by page, by the same rule; sheets, the menu and her letters count here.
Her journal (Record, "Time played") shows it all together and by where it was. It is counted since 29 December 2026. A game from before begins with the
time of its finished boards, which was known, and the page says since when the rest is counted. Nothing else is made up.

## How the boards look

The small board at the top right opens a row of looks; a tap puts one on, and the row stays while she tries them. Each game keeps
its own. The table is `src/ui/board-skins.js`; the room, the squares and the notes for each look stand in `styles/games.css`
(`[data-look]`); the painters are in `src/ui/games-art.js`.

| Id | Sudoku | Tatami | Fillomino |
| --- | --- | --- | --- |
| `plum` (first, as it always was) | Plum lacquer | Fresh rush | Physic garden |
| `delft` | Delft tiles | Blue cloth | Tiled court |
| `walnut` | Walnut drawer | Old straw | Good soil |
| `ink` | Ink | Ink | Ink |

**Ink** has no colour but one: the number she is looking at (the square or the key she chose, or the one a hint speaks of), on the
board, on its key and in the notes. A clash is still amber and a hint still gold and lilac, because her words name those colours.
When the board is finished the colour comes back to every pill.

A new look: an entry in the table (never rename an id), its lines in `games.css`, and a look at all three games on a small phone.

## Where she stands

Ocha stands under the board and never over it, in any outfit, hair or pose: `games` in `SCENES`, `src/ui/ocha3d.js`. Her box begins
where the rim ends. After a change to that camera, or with a taller outfit, look at the lower left corner of the boards.

## What is kept

- In the save: `cleared`, how many boards of each game and level (`'tatami:easy': 4`). Older saves have none and read as
  empty; `covers()` in `src/core/autosave.js` knows it. The level and game ids are promises: add, never rename.
- In the save: `times`, by the same names: `{ n, ms, best: [{ ms, hints, no, on }] }`, how many boards were timed, what they took
  together, and the ten best with their board and day. Older saves have none. `covers()` compares `n`. The shifts are under
  `'counter:shift'` (`best: [{ ms, pills, orders, on }]`) and the jogs under `'jog:run'` (`best: [{ ms, m, on }]`).
- In the save: `played`, page of the game -> ms, and `playedFrom`, since when (0 = her first day). See [autosave.md](autosave.md).
- In the save: `looks`, the look of each game's board (`{ sudoku: 'ink' }`). None = the first.
- On the phone only (`crx-games`): the board she is in the middle of, how it was made (`way`), her notes, its time so far and the hints used, one for each game and level.

## The page change

Ocha bends, takes the board and lifts it over her head; the page rises with her hand (`lifted()` in `src/ui/flow.js`, her
move `games` in `src/ui/ocha3d.js`). Without her 3D figure, or with reduced motion, the page rises by itself.

## The pills

The numbers are the counter's own pills, baked once into `assets/games/pills.webp`, and in grey into `pills-ink.webp`, by `tools/games/pills.cjs` (open
`tools/games/pills.html` in a browser to see them). Run it again after a change to the pill bakery.
