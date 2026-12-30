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

## Her body has a point to go back to
Before any work on her arms, hands, fingers or movements read `docs/restore-point.md`: it starts from the kept state of
26 December 2026, not from the last edit, and passes the hand check before it goes live.

Ejak's rule: never mend only the spot where a fault shows. Go back to the limits of the joints (`docs/bones.md`,
`src/ui/ocha-bones.js`), mend it there for every movement and outfit, and run `node tools/bones.mjs` on all of them.

## The site serves a packed game
Players get `index.html`, `dist/` and `sw.js`. All three are written by `npm run build` (`tools/build.mjs`) from `dev.html`,
`src/`, `styles/` and `tools/sw.src.js`: never edit them by hand. Work on the source and open `dev.html` to see it.

- After any change to the source, and before a release: `npm install` (once), `npm run build`, commit the result with the
  change. `npm test` fails when this was forgotten; without it the change would not reach players.
- A new page-level style sheet is a `<link>` line in `dev.html`. A file players need offline from the first visit goes in
  `ASSETS` in `tools/build-inputs.mjs`.
- A merge conflict in `dist/`, `index.html` or `sw.js`: take either side, run `npm run build`, commit.
- A clock or a picture that repeats goes through `src/ui/rest.js`, so that nothing runs in the background (`docs/battery.md`).
- The offline worker deletes only its own stores. Read the first comment of `tools/sw.src.js` and `docs/build.md` before
  changing what a phone keeps or removes.
- The laptop has pages and files of its own: read `docs/laptop.md` before changing a page's layout, and look at it at 1366x650 too.
- `src/` and `vendor/` stay published beside the packed game: the career app Cornelieur draws its coach with them. Before renaming or
  removing anything of `src/ui/ocha3d.js`, `src/content/outfits.js` or the server's actions, read `docs/shared-figure.md`.
