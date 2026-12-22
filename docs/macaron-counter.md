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
