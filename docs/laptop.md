# The laptop version, and which files a device plays with

One game, one save, one address. On a laptop, and on a tablet lying down, the pages are laid out for a wide window. How fine her clothes are is a separate choice, on every device.

## Two answers, kept apart (`src/ui/device.js`)
- **`wide()`: the pages.** `html[data-layout=wide]` is set on a laptop or a tablet (`tablet()`) whose window has room (940 px wide, 480 high, 1.2 times as wide as high). It follows the window: a narrow or upright one gets
  the column of the phone back. All of it is `styles/wide.css`, loaded last, every rule under that one mark, plus a few sizes that code works out (`wide()` in counter, games, home, shops, spot).
- **`quality()`: her files**, `'light'`, `'hd'` or `'max'`. By itself a laptop (4 GB of memory where the browser tells, no data saver) takes `'hd'` and everything else `'light'`. **A phone or a tablet never fetches a heavy file until its player chooses it.**
- A laptop is a machine with a mouse or trackpad, a screen of 600 px or more, and no sign of Android, iPhone or iPad. An iPad calls itself a Mac, but has a touch screen. In doubt it is a phone.
- `?layout=wide` and `?layout=phone` show the other pages, for checks. They do not change which files are fetched.

## The choice: "Picture quality" (`src/ui/quality.js`)
- The gem button beside the full screen, on every device. Three sets with triangles, picture size, megabytes (from the server's own list) and graphics memory; how many pictures a second she makes here and now (`pace()`, half-way value of the
  last sixty at full pace); and a button that deletes a heavy set that lies here and is not in use.
- Kept on this device (`crx-set`; the older `crx-best` is still understood), never in her save. `window` hears `crx-quality`, and she changes at once (`better()`, `plainer()` in `src/ui/ocha3d.js`).
- `clearKit()` in `src/core/kit.js` empties the store and the note of `hd` or `max` only. A save is nowhere near it, and it refuses the light kit.
- **When a device cannot carry it:** iOS closes a page that takes too much memory without a word. While a heavy set is in use and seen, the mark `crx-heavy` stands (not on a laptop); leaving takes it off. Found at the next opening, the game goes back to the light set and says so.
- Graphics memory is worked out, not measured: 4 bytes a point, a third more for the small copies: 6 MB for 1024 px, 90 MB for 4096 px. Off a laptop only one outfit stays in memory. No real iPhone or iPad has been measured with the heavy sets yet.

## The dense kit
- It lies in Drive `70 PRIVATE/kit-hd`. **Never put a dense file into `kit`:** every phone fetches all that is there. The server (`kitInfo` and `kitFiles` with `'hd'`) serves it behind the same tick;
  it is read again every ten minutes together with `kit`.
- Files are named like the light ones they stand in for: the one the game wears (`C021_net.glb`, else `C003_cloth.glb`, else `C001.glb`), and a dye mask only when the picture layout changed.
- `hd.json`, uploaded last: `{ "v": 1, "pieces": { "C001": { "files": ["C001.glb"], "set": {} } } }`. `set` replaces fields of the outfit's row in `kit.json`, only where the dense mesh needs it.
- Haircuts are listed the same way, with a rig of their own in `set`: `"B001": { "files": ["B001_fine.glb"], "set": { "rig": "B001_fine.glb", "live": { … } } }`. `live` has the same shape as in `kit.json`: more and thinner locks, and calmer springs (`pull`, `air`, `along`, `reach`, `link`), because on a big screen the phone's looser hair looks restless. The phone's hair stays as `kit.json` says. The shadow and the mask on her head stay the light ones. A file that can't be read: back to the light haircut.
- The same bones, names, rest pose, materials, picture layout and packing as the light file; at most 4096 px. When a light outfit is mended, its dense one must be too.
- On the device it has a store of its own (`her-hd-…`, note `crx-kit-hd`), emptied at sign-out like the light one.

## Better quality
- `best()`: the set `'max'`. A third kit, `70 PRIVATE/kit-max`: same names, same `hd.json`. On the device: `her-max-…`, note `crx-kit-max`. While a finer piece travels she wears the dense one, if that is here; what `kit-max` lacks comes from `kit-hd`.
- Going to another set keeps the files until they are deleted under "Picture quality" or the player signs out. Trying it: `globalThis.CRX_KIT_MAX` beside `CRX_KIT_HD`.

## The richer light (`src/ui/ocha-rays.js`)
Comes and goes with "Better quality", at once, on a laptop only (`richLight()`): it is not measured anywhere else. Ejak asked for ray tracing as in a laptop game (30 December 2026). A web page has no way to the graphics chip's ray tracing: neither WebGL nor WebGPU offers it. So the same question, "is this
point seen from there?", is asked another way, for every picture.
- **Eight places** round her: the lamp, where the light in her pictures comes from, and seven parts of the room. From each she is drawn as a map of distances, with her own materials: whatever moves a point (bones, nets, arms, waves, a wrap) moves its shadow.
  The lamp's map is 2048, new in every picture; the room's are 512, every other one in turn.
- **Never a shadow twice.** Her pictures hold ray-traced light already. When she puts something on, the eight questions are asked once of the pose the picture was made in and kept for every point (`rest`). Only what has changed since is laid on: a new shadow
  darkens, one that went away gives a little light back. In that pose nothing is added. The lamp turns with her, as the painted light does.
- **What one sees:** soft shadows of a hand, an arm, her chin and hair, wider the further away they fall; darker creases; a real shadow on the floor in place of the disc; on satin, pearl, leather and sequins a mirrored room, dimmed where she herself stands in the way.
  Her face keeps its own light nearly whole (`calm` in `rtLay`).
- Strengths: `rtMix` = shadow, crease, light given back, reflection. Not in the jog: she is mirrored there and quick.
- Tulle, sparks and other see-through things throw no shadow and take none. Jewels throw one and take none.
- **What it costs**, measured on the laptop it is made for (Intel Arc 140T, twice the pixels, a box of 480 by 760, half-way value of 32 pictures): a plain dress 6 ms of the chip's time a picture instead of 2, the ocean gown 12, the black crystal gown 18 (one in ten 27).
  She is drawn thirty times a second, so there are 33 to spend.
- Windows writes a shader's loops out one by one when they hold a `texture2D` or a list written to by number: six seconds of standing still, once. So neither is in here, and `ready()` has the programs written while she still stands in the old light. The longest stop is now half a second, the first time.
- A phone never fetches the file, and its shaders are the ones it always had (`tests/rays.test.mjs`). Trying it anywhere: `globalThis.CRX_RAYS = true` before the figure is made.
- `isXRRenderTarget` on the maps is no mistake: three.js then uses the programs she already has, instead of making each a second time. Look there again if `vendor/three` is replaced.

## How it arrives (`src/ui/dense.js`, `better()` in `src/ui/ocha3d.js`)
The light kit first, so the game opens as fast as on a phone. Then one piece at a time: what she wears, her hair, what is hers, what is in the shops; nothing travels during a shift or a jog. Next time what is
kept is worn from the start. A piece that is not in the list, not complete or not readable stays light. A server from before the dense kit leaves everything light.

Trying dense files before they are in Drive: `globalThis.CRX_KIT_HD = '/folder/'` beside `CRX_KIT`.
