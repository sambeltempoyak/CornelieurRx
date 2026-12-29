# Battery: what the game does when nobody looks, and when nobody touches it

Asked on 29 December 2026: why does the phone run empty when the game is left open? Measured in a real browser window (Chromium on a computer, not a phone) with another
tab put in front of it: the drawing and the music did stop in the background, but the town clock, a save every five seconds and a few timers went on, and now and then the
sound engine was left awake. Far more went into the time on the screen: untouched, the game was drawn at full pace for as long as the screen was lit.

## The rules (`src/ui/rest.js`)
1. **Away, nothing runs.** A clock that repeats is made with `every(ms, fn)`, never with `setInterval`: it stops when the game is left and goes on when it is back. A single errand that
   may fall due meanwhile: `later(fn, ms)` or `whenShown(fn)`. `tests/rest.test.mjs` fails when a file makes a clock of its own.
   Leaving saves once more; the time away costs her no focus as long as the phone keeps the game open. If the phone closes it meanwhile, opening it counts the time as it always did (`load()` in `src/core/store.js`).
2. **The sound engine runs only while the game is seen and there is something to hear** (`heard()` and `mind()` in `src/ui/sound.js`). It is looked at again each time its state changes, because an
   order to stop that comes while it is still starting gets lost. Sound switched off stops it too.
3. **Untouched, it calms down.** From twenty seconds after the last touch to a minute after it, the pace falls from thirty pictures a second to twelve. The first touch, a page that
   changes, coming back to the game and an award bring it back at once (`stir()`); a run on the jog keeps it up all the time.
   - What draws again and again asks for its next picture with `nextPicture(f, gap(full, atRest))` and stops with `noPicture(n)`. The screen is then woken only for a picture that is really drawn.
   - In the town the cars and bicycles drive off and no new ones come; three steps a second are enough for those who walk. Every step there has the whole town drawn again.
   - What pulses for ever in the style sheets finishes its round and waits. `onRest(fn)` tells whoever else wants to know.
   - Whoever judges by the time between two pictures whether a phone is too slow must leave the calm pace out (`!calm()`, as `ui/street3d.js` does), or the street loses its depth for nothing.
4. **Another app keeps the full pace.** All of point 3 waits for `wireRest()`, which only `src/main.js` calls ([shared-figure.md](shared-figure.md)).

## Before and after
Pictures of her a second, and the work of the drawing process in hundredths of one processor (small window, the graphics chip's own work left out):

| | touched | untouched for a minute, before | untouched for a minute, now |
|---|---|---|---|
| Town | 30 | 30, work 96 | 12, work 48 |
| Oxford Street | 30 | 30, work 61 | 12, work 26 |
| Wardrobe | 30 | 30, work 37 | 12, work 16 |
| Pharmacy, a hint waiting: the shelf | 60, now 30 | 60 | 12 |
| Clocks running in the background, per second | | 2 to 10 | 0 |

These compare one version with the next; they are not a phone's figures. How long the screen of a phone stays lit by itself decides how much of the calm pace is ever reached.

## What still costs something
The two pieces of music written in code (`code:ballad`, `code:latenight`) take about seven times the work of a recording, all the time they play. While nobody is there none of them is begun. Turning them into
recordings would settle it, but they would then sound the same each time.
