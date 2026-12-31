# Soft toys

A second secret collection, next to the statues: twelve animals, ten true ones and two legends of the pharmacy (the tag says so), each with
its story and a source (`src/content/plushies.js`).

- **Ids and names.** A save holds a toy's `id`, and that never changes. When another animal takes the place of a toy, whoever had
  the old one has the new one in the same place on the seat, and no save is touched. On 27 December 2026 that happened to ten: `foxglove` is
  Hamish, `pudding` Togo, `crumpet` Athena (these three were invented before), `vida` Sefton, `willow` Winter, `billy` Punch, `sheep` Wallace the swan, `pelican` Winnie the bear, `raven` the
  apothecaries’ unicorn and `romeo` the Jade Rabbit. A toy's files go by its own name (`art`), a new name for a new look: a phone keeps
  what it once fetched under the old one.

- **The tag has two sides** (`tag`, `turnTag` in `screens/plushies.js`): the story in front, and on the back what the animal has to do with medicine, London and old tales
  (`src/content/plushie-notes.js`, by `art`; loaded when the room opens). A line stands there only when it was read at its source and is true of that animal or its kind.
- **Finding.** One more can turn up in the jog for every ten buildings in the town (10, 20 ... 120), drawn by lot from those she does not have
  (where Viola was chosen to come first, Hamish is second: `THEN`). It sits by itself on the promenade
  and is hers once it reaches the middle of the screen. No page says how many there are or that one is missing.
- **The window seat** (a page of its own, `screens/rooms.js`; her menu in the town offers it from the first toy on): drag, throw and pile. `ui/plush-soft.js` moves them (soft bodies, flat;
  at rest nothing runs), `ui/plush-scene.js` draws them: a coarse body of about 2,400 triangles with a photograph of its cloth on it,
  dented where a neighbour presses. Loaded only when the room opens, let go when it closes.
- **Where they come from.** `tools/plush/shape.js` sculpts each toy, `tools/plush/pictures.cjs` photographs them: `assets/plush/body/` (the
  light bodies), `assets/plush/<name>.webp` (pictures for the jog and its card), `ui/plush-bodies.js` (weights). One toy alone:
  `node tools/plush/pictures.cjs http://localhost:8080 hamish-dossan`, and in the jog `node tools/jog/pets.mjs`, then
  `node tools/jog/walk.cjs http://localhost:8080 highlander`. Hair that hangs over a face is marked `over`, so that the eyes stay on the face behind it.
  `almond` gives an eye a dark lid and a slant, `grid` a coarser light body (under 3,000 triangles), `slim` keeps a thin part that stands free (a tongue) thin on the light body.
  Viola (`viola-husky`, since v1.6.2) sits as a dog does, on straight forelegs: with the round head and the soles in front that the others share she looked like a cat.
- **In the jog afterwards.** The live animal of an owned toy walks by often, as flat pictures: `ui/critters.js`, `assets/walk/`, made by
  `tools/jog/pets.mjs` (shapes) and `tools/jog/walk.cjs` (photographs).
- **Speed.** `tools/plush/compare.html` runs the furry toys of v0.15.0, the light ones and flat pictures on the phone that opens it.
- **The way in.** She pulls one of her toys up with both hands, hugs it and throws it up (clip E128, 2.76 s until the page moves; `ui/plush-toy.js`
  puts the toy between her palms, `tripTick()` in `ui/ocha3d.js` holds it there), and it falls back into the room. A kit without E128 plays the
  one-hand throw E127, which stays the move to the minigames. `screens/plushies.js`:
  `fetchPlushies()` on the tap; then either `mountPlushies(el, { without: id })`, everything real before the page moves, or
  `mountPlushies(el, { empty: true })`, two pictures only, and `warmPlushies(id)` once the page stands still; then `dropPlushies({ first, x })`.
- **The window** is a picture too: drawn in `tools/plush/room.js`, photographed by `tools/plush/room.cjs` (after a change to the seat as well).
- To look at everything: `?shelf=all`.
