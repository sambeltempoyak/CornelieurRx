# Soft toys

A second secret collection, next to the statues: twelve London animals (`src/content/plushies.js`).

- **Finding.** One more can turn up in the jog for every ten buildings in the town (10, 20 ... 120). It sits by itself on the promenade
  and is hers once it reaches the middle of the screen. No page says how many there are or that one is missing.
- **The window seat** (mansion, the tab appears with the first toy): drag, throw and pile. `ui/plush-shape.js` sews each toy from round
  limbs, `ui/plush-soft.js` moves them (soft bodies, flat, at rest nothing runs), `ui/plush-scene.js` draws them.
- **In the jog afterwards.** The live animal of an owned toy walks by often. `tools/jog/pets.mjs` makes them (`assets/jog/<kind>.bin`, loaded
  only for owned toys).
- **Pictures** for the card and for phones without 3D: `tools/plush/pictures.html`.
- To look at everything: `?shelf=all`.
