# Autosave: how a game is kept (v0.17.1, save version 5 since v0.18.0)

Nobody presses save. Each account has one game; it follows the account to any phone.

## Three copies, three jobs

| Copy | Where | Job |
| --- | --- | --- |
| **Phone** | `localStorage` | Written at every change. The game always plays from this one, also offline. |
| **Save file** | Drive, `60 PLAYERS/saves/save-<id>.json` | The whole game, exactly. This is what comes back on another phone. |
| **Ledger** | Drive, the sheet *CRX players*, tabs below | The same game in words, for the owner to read. Written by the server with each save. |

The ledger is a mirror: changing a cell there changes nothing in anybody's game.

| Tab | One line per | Holds |
| --- | --- | --- |
| Saves | player | time, money (the Foundation's), healthy years, focus, buildings in all and per pillar, reach, title, shifts, jogs, km, statues, plushies, outfits, hair, dilemmas; at the right end her own purse and how many people know her |
| Buildings | building | plot number, x and y on the town plan, pillar, level, first seen, last moved |
| Additions | new thing | building, move, statue, plushie, outfit, hair, title, reach, dilemma; the time and the money left after it in both purses |

x and y are city units, the same as `CITY.plots` (`src/ui/buildings/city.js`); the plot number is the place in `S.lots` plus one.
First seen is when the server first heard of a building, so buildings older than the ledger all carry the ledger's first day.
Columns added after a tab was first made (`LEDGER_LATER` in `Code.gs`) are found by their name and stand at its right end.

## When it goes up (`src/core/autosave.js`)

| What happened | To the cloud |
| --- | --- |
| Building, find, purchase, title, finished shift or jog, dilemma answered | 5 seconds later, so a burst travels as one |
| Plot moved, dress changed, setting | within 60 seconds |
| Game put away, phone locked | at once |
| Nothing changed | nothing is sent |
| Upload failed | again after 30 s, 1, 2, 5, then every 10 minutes, and as soon as the signal is back |

Two uploads are never closer than 20 seconds (except when the game is put away). A later change never postpones an
earlier appointment. The most a player can lose is what happened since the last upload *and* only if the phone itself is
lost: everything is already on the phone.

## Why not live

The server is a free Apps Script. Google allows it 30 requests at the same moment for the account that owns it, and a
request that writes a sheet takes seconds, not milliseconds. One upload per change would spend that on a single match-3
evening; one parcel per burst does not. If one save takes 3 seconds and an active player causes one every 2 minutes, a
player uses 1/40 of a slot, so the 30 slots are far away for a circle of friends. Those two numbers are assumptions: read
the real time per save under Apps Script > Executions. When it matters (hundreds playing at the same time), the place to
change is `apiPutSave`: the phone's side can stay as it is.

## Two phones, two accounts

- **Same account, two phones.** Each upload names the save it builds on. If another phone saved since, the server
  refuses and the game compares: whichever holds everything the other has wins by itself. An older save is first opened as
  the present game would open it, so a field it could not have does not count against it. The player is asked only when
  each has something the other lacks. A phone coming back after two minutes looks for a newer game first.
- **Two accounts, one phone.** The first player's game is put aside on the phone, with its unsent changes, and comes
  back when they sign in again. The second player starts from their own cloud save or a new game.

## Before a rebuild

A player's game outlives every version of this code. Any change to the architecture, the content or the server keeps
these rules:

1. **Every earlier save opens, with nothing missing.** `tests/saves/` holds games written by earlier versions;
   `tests/saves.test.mjs` opens each one. Never edit or delete them, never weaken that test to get a change through.
2. **Add, do not rename or remove.** Ids (pillars, outfits, hair, glasses and jewels, statues, plushies, healing plants, the puzzle games and their levels in `cleared`), fields of the save, the order of the
   plots and the storage key `crx-save-05` are promises. If one must change, translate the old one in `migrate()`
   (`src/core/store.js`), raise `VERSION`, and first add a save made by the version before to `tests/saves/`.
3. **New fields and ids** go into the list with `node tools/save_shape.mjs`. The tests fail until they are in it, and the
   tool refuses to drop anything.
4. **The server first understands both shapes, then the game changes.** Players open old copies for days. A game older
   than the save it meets neither reads nor overwrites it, and says to open the game again.
5. **Moving to another server or store:** copy `60 PLAYERS/saves` first, bring every file across, open them all with the
   new code, and compare with the ledger (money, buildings, finds) before the old one is switched off.

What catches a mistake anyway:

- What a version does not know (an outfit taken out, a pillar renamed) waits in the save under `kept` and comes back.
- Version 5 split one purse into two (`twoPurses` in `store.js`, [economy.md](economy.md)): the old balance is untouched, the new
  fields are looked for in the save itself, so it happens once, and two phones opening the same old save come out the same.
- Since 29 December 2026 `jewels` lists the glasses and jewels she bought and `adorn` what she has on (place, id). An older copy of the game carries both along untouched.
- Since v0.21.0 an outfit can have several colours: `colours` holds all of them, `dyes` still the one it is worn in, so an older
  copy of the game reads the save as before. A colour found only in `dyes` joins the others when the save is opened. `dropped`
  remembers those she gave away. Paid colours count when two games are compared (`covers`).
- Since 30 December 2026 a couture dress has three colours. The two new ones are keys of their own in the same three fields, `C021.second` and `C021.shoes` beside
  `C021` ([couture.md](couture.md)). An older copy of the game leaves off the ones it does not know and keeps what was paid for.
- `signs` holds the shop signs she has changed on Oxford Street ([shops.md](shops.md)). Nothing depends on it, so two games are not compared by it.
- `times` holds how long the puzzle boards took, with the ten best of each game and level ([minigames.md](minigames.md)). Two games are compared by how many were timed. Since 29 December 2026 her shifts
  (`counter:shift`) and jogs (`jog:run`) are in it too; an older copy of the game keeps those lines as they are.
- `played` holds all the time she played, page by page, and `playedFrom` since when. Both are looked for in the save itself (`theTime` in `store.js`): one from before
  begins with the time of its finished boards and the moment it was last kept. It is no progress, so two games are never compared by it and it alone sends nothing up;
  but whichever game goes on keeps the longer count of the two for every page (`longest`, in `settle()` of `account.js`).
- `herbs` holds the healing plants she has found on the jog ([plants.md](plants.md)); an older save opens with none and is owed all its town has grown
  far enough for. Compared like the statues. The server keeps it with the save as it is; the owner's sheet does not list them.
- `looks` holds how each puzzle board looks ([minigames.md](minigames.md)). Nothing depends on it either.
- `perch` holds how low she wears each pair of glasses ([jewels.md](jewels.md)), a number from -1 to 1. Without it they rest where they were made to. Nothing depends on it.
- A damaged field falls back alone. A damaged save on a phone is set aside and the cloud's is fetched.
- The server keeps spare copies in `60 PLAYERS/backups` before it replaces a save: one per weekday, the last one before a
  change of shape, and one whenever the new game has fewer buildings. How to put one back: above `spare_` in `Code.gs`.

## Safety

The save file is written before the ledger, and a ledger that fails never fails a save; the next save writes the line
again. Text from phones is stored as text, so it cannot run as a formula in the owner's sheet. The new tabs hold
the player's id and name, no email.
Tests: `tests/autosave.test.mjs` runs the game's own code against `Code.gs`.
