# The laptop version

One game, one save, one address. On a laptop the pages are laid out for a wide window and her clothes come in 4K; on a phone nothing changes.

## Two answers, kept apart (`src/ui/device.js`)
- **`wide()`: the pages.** `html[data-layout=wide]` is set on a laptop whose window has room (940 px wide, 480 high, 1.2 times as wide as high). It follows the window: a narrow one gets the
  column of the phone back. All of it is `styles/wide.css`, loaded last, every rule under that one mark, plus a few sizes that code works out (`wide()` in counter, games, home, shops, spot).
- **`dense()`: her files.** The high-quality kit, only on a laptop with at least 4 GB of memory (where the browser tells) and no data saver. It never changes while the game is open.
- A laptop is a machine with a mouse or trackpad, a screen of 600 px or more, and no sign of Android, iPhone or iPad. An iPad calls itself a Mac, but has a touch screen. In doubt it is a phone.
- To offer the high-quality files on a phone one day, change `dense()` alone. Before that, measure: one 4K picture takes about 90 MB of a phone's graphics memory.
- `?layout=wide` and `?layout=phone` show the other pages, for checks. They do not change which files are fetched.

## The dense kit
- It lies in Drive `70 PRIVATE/kit-hd`. **Never put a dense file into `kit`:** every phone fetches all that is there. The server (`kitInfo` and `kitFiles` with `'hd'`) serves it behind the same tick;
  it is read again every ten minutes together with `kit`.
- Files are named like the light ones they stand in for: the one the game wears (`C021_net.glb`, else `C003_cloth.glb`, else `C001.glb`), and a dye mask only when the picture layout changed.
- `hd.json`, uploaded last: `{ "v": 1, "pieces": { "C001": { "files": ["C001.glb"], "set": {} } } }`. `set` replaces fields of the outfit's row in `kit.json`, only where the dense mesh needs it.
- Haircuts are listed the same way, with a rig of their own in `set`: `"B001": { "files": ["B001_fine.glb"], "set": { "rig": "B001_fine.glb", "live": { … } } }`. `live` has the same shape as in `kit.json`: more and thinner locks, and calmer springs (`pull`, `air`, `along`, `reach`, `link`), because on a big screen the phone's looser hair looks restless. The phone's hair stays as `kit.json` says. The shadow and the mask on her head stay the light ones. A file that can't be read: back to the light haircut.
- The same bones, names, rest pose, materials, picture layout and packing as the light file; at most 4096 px. When a light outfit is mended, its dense one must be too.
- On the device it has a store of its own (`her-hd-…`, note `crx-kit-hd`), emptied at sign-out like the light one.

## Better quality
- The gem button beside the full screen (`src/ui/quality.js`), on laptops only: `best()` in `device.js`, kept on this machine (`crx-best`), never in her save. `window` hears `crx-quality` when it is turned; whatever else makes
  the picture richer hangs on the same switch.
- Its files are a third kit, `70 PRIVATE/kit-max`, served as `'max'`: same names, same `hd.json`. On the device: `her-max-…`, note `crx-kit-max`. While a finer piece travels she wears the dense one; what `kit-max` lacks comes from `kit-hd`.
- Switching back wears the dense set at once and keeps the finer files until sign-out. Trying it: `globalThis.CRX_KIT_MAX` beside `CRX_KIT_HD`.

## The richer light (`src/ui/ocha-rays.js`)
Comes and goes with "Better quality", at once. Ejak asked for ray tracing as in a laptop game (30 December 2026). A web page has no way to the graphics chip's ray tracing: neither WebGL nor WebGPU offers it. So the same question, "is this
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
