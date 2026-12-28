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

What is packed apart, and fetched only when wanted: her 3D figure's code, the window seat with the soft toys, the drawings and
cards of the healing plants.

## What a phone keeps, and when it changes
- First visit: the page and the packed files come from the site. The worker then keeps them, with the two typefaces,
  the lettering of the shops, the street and the first jog pictures (`ASSETS` in `tools/build-inputs.mjs`).
- Every later visit: the phone's own copy answers, with or without a signal. Nothing is asked of the site except
  `sw.js` (the browser's own check), `config.json` and what the game itself asks the server.
- A release: `sw.js` has changed, and the worker fetches only the files whose fingerprint is new. Then the newer
  version takes over by itself, at a quiet moment (`src/ui/newer.js`, since 26 Dec 2026). The game asks the site right
  after opening, on every waking and each half hour, because the browser puts its own check off while the game is busy.
  It opens the newer version when she is on the town page with nothing open, and either nobody has touched the game yet
  or it comes back from a sleep of twenty seconds or more. A game in use gets a button, "Open it now", and never more
  than that: a shift, a run, a puzzle or an open card is not touched. The game is saved first.
- Music, soft toys and the rarer animals are kept the first time they are used (store `crx-later`), and refreshed
  quietly afterwards.

Before that a release was seen only after every copy of the game had been closed, and a phone that keeps a "closed"
game asleep stayed behind: on 26 December one still ran the evening before's code with that morning's clothes, and her
arm looked bent although it was mended. So when something mended still looks broken on a phone, first ask which version
it runs: Sound and settings, in her study, shows the number and the day and hour that copy was put on the site.
A phone can still run the version before for a while. The server refuses to overwrite a newer save from an older game
(`OLD_GAME`, `docs/autosave.md`).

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
