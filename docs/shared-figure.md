# What another app uses of this game

The career app Cornelieur draws its coach with this game's live source files, from the same site (told on 27 December 2026; not live yet then).
It does without the figure when something here is missing, but a change of a name takes her away there. So these stay published and keep their
names, arguments and answers. If one has to change, tell whoever works on Cornelieur first.

- **Files:** `config.json`, `src/ui/ocha3d.js`, `src/content/outfits.js`, and what `ocha3d.js` itself imports: other files in `src/ui/`
  and `vendor/three/`. The game's players get the packed `dist/`, so nothing in the game shows it when one of these goes missing.
- **`openKit(base, from, first)`** and, on what it returns: `mount`, `unmount`, `dress`, `dye`, `mood`, `talk`, `play`, `show`, `tap`, `dance`, `turn`,
  `step`, `cam`, `canvas`.
- **The server** (`apps-script/Code.gs`): `google`, `me`, `kitInfo`, `kitFiles`, `loadSave`, `logout`.
- **In the browser** it reads `crx-account`, `crx-save-05` and the stores of her files, and never writes them.
- **Dye, since 30 December 2026:** what is given to `dye` may also hold the keys `<outfit>.second` and `<outfit>.shoes`, and what `cloth(id)` answers has a list `parts` besides what it had
  ([couture.md](couture.md)). Who uses neither sees no difference.
