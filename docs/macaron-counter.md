# The macaron counter (design, not yet released)

- **A drawer, not a cabinet.** The shelf is an open medicine drawer that slides out from under the counter for a shift and back at closing. Only its walls lean; the tiles stay square and full size. Its face carries focus, refresh and help. Matched macarons hop to the slip that asked for them. `styles/counter.css`.
- **Open left column.** Ocha and the Christmas tree stand there; everything to read is on the right, everything to touch is below.
- **Tiles.** Each formulary class keeps its letter and shape and becomes a macaron with its own sugar trim (`SHELL` and `macaron()` in `src/ui/sugar.js`). Four in a row: icing arrows. Five: a butterfly. Quarantined batches are tied gift boxes. Each picture is baked once into a small canvas at screen size.
- **Hall.** `src/ui/hall-art.js` draws a glass-vaulted market arcade in one-point perspective, as one SVG string, `day` or `night` by the phone's clock. `setHall()` also takes the address of a picture.
- **Moved.** The practice levels and class names are in the "?" sheet. The game header is hidden at the counter; the sign and the plates carry it.
- **Her picture** is not in this repository. `globalThis.CRX_ART.counter` gives its address; without it the drawn placeholder stands in.
- **Preview.** `globalThis.CRX_PREVIEW = { screen, S }` opens one screen with a given game, with no sign-in and no server.
