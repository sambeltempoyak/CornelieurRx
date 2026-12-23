# Notes for Claude

## Players' saves come first
A player's game must survive every change to this code. Before touching the save (`src/core/store.js`), content ids, the
order of the plots, cloud sync (`src/core/account.js`) or the server (`apps-script/Code.gs`), and before any rebuild of the
architecture, read `docs/autosave.md`, "Before a rebuild". In short:

- Every earlier save must open with nothing missing: `npm test` opens the ones in `tests/saves/`. Never edit or delete
  those files and never weaken `tests/saves.test.mjs`.
- Add ids and fields, never rename or remove them. If one must change, translate it in `migrate()`, raise `VERSION`, and add
  a save made by the version before. New ids and fields: `node tools/save_shape.mjs`.
- The server must understand both the old and the new shape before the game changes.
- This repository is public: no real player's save, name or address in it. The saves in `tests/saves/` are made by code.
