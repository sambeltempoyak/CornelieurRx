# How the game reaches a phone (v0.23.0)

The source is plain modules, as before: `dev.html`, `src/`, `styles/`. Players do not get those. They get a packed
copy, made by one script.

## The three made things
`npm run build` (`tools/build.mjs`, with esbuild) writes:

- `dist/c/*.js`: the code in a few files instead of a hundred, and `dist/app-….css`: the thirteen style sheets in one.
  Every file is named by its own contents, so a file that did not change keeps its name.
- `index.html`: `dev.html` pointing at those.
- `sw.js`: `tools/sw.src.js` with the list of files a phone keeps and a fingerprint of each.

They are committed, because the site is served straight from the branch. `tests/build.test.mjs` fails when the source
is newer than the packed copy.

What is packed apart, and fetched only when wanted: her 3D figure's code, the window seat with the soft toys.

## What a phone keeps, and when it changes
- First visit: the page and the packed files come from the site. The worker then keeps them, with the two typefaces,
  the lettering of the shops, the street and the first jog pictures (`ASSETS` in `tools/build-inputs.mjs`).
- Every later visit: the phone's own copy answers, with or without a signal. Nothing is asked of the site except
  `sw.js` (the browser's own check), `config.json` and what the game itself asks the server.
- A release: the browser sees that `sw.js` changed and fetches only the files whose fingerprint is new. The game that
  is open is left as it is and says once that a newer version is ready. The newer one opens the next time the game
  is started after being closed. So a release is seen one opening later than before.
- Music, soft toys and the rarer animals are kept the first time they are used (store `crx-later`), and refreshed
  quietly afterwards.

A phone can therefore run the version before for one more opening. The server already refuses to overwrite a newer
save from an older game (`OLD_GAME`, `docs/autosave.md`), and its message, close the game and open it again, is
exactly what brings the newer version.

## What the worker may delete
Its own two stores (`crx-shell`, `crx-later`) and the stores of the worker before it (`crx-v…`). Never `her-kit-…`
(her private files), `crx-town` (the painted town) or the phone's storage, where the game itself is kept. A test
counts the deletes in `tools/sw.src.js`.

## Moving over from v0.22
Tried in a browser on a secure local copy of the site, 24 Dec 2026: a phone on v0.22.3 with a game, her files and a
painted town opened the new site. First opening: the new game, old worker still in charge, new worker waiting.
Second opening: new worker in charge, old store gone, game, her files and town untouched, the site asked only for
`sw.js` and `config.json`. With no signal the game opened. A later release with one changed line fetched
`index.html` and one code file.

## Her figure in memory
Only the last three outfits and two haircuts stay in graphics memory (`keepFew` in `src/ui/ocha3d.js`). One that was
let go is read again from the phone's copy of her files when she next wears it.
