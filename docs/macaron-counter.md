# The macaron counter (design, not yet released)

- **Box, not cabinet.** The shelf is a sky-blue macaron gift box, its lid is the sign, each cell a pleated paper cup. `styles/counter.css`.
- **Tiles.** Each formulary class keeps its letter and shape and becomes a macaron with its own sugar trim (`SHELL` and `macaron()` in `src/ui/sugar.js`). Four in a row: icing arrows. Five: a butterfly. Quarantined batches are tied gift boxes. Each picture is baked once into a small canvas at screen size.
- **Hall.** `src/ui/hall-art.js` draws a glass-vaulted market arcade in one-point perspective, as one SVG string, `day` or `night` by the phone's clock. `setHall()` also takes the address of a picture.
- **Moved.** Practice levels and the class names are in the "?" sheet. The game header is hidden at the counter; the sign and the plates carry it.
- **Her picture** is not in this repository. `globalThis.CRX_ART.counter` gives its address; without it the drawn placeholder stands in.
- **Preview.** `globalThis.CRX_PREVIEW = { screen, S }` opens one screen with a given game, with no sign-in and no server.
- **Small motions.** Matched macarons hop to the slip (or contract) that asked for them; the box rattles on a refresh; at closing the box and signs fade so the hall and its tree show above the summary.
- **Tried and dropped:** the shelf as a drawer at the bottom with the slips above it. The board belongs in the middle of the screen.
