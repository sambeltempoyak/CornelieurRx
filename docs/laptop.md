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
- The same bones, names, rest pose, materials, picture layout and packing as the light file; at most 4096 px. When a light outfit is mended, its dense one must be too.
- On the device it has a store of its own (`her-hd-…`, note `crx-kit-hd`), emptied at sign-out like the light one.

## Better quality
- The gem button beside the full screen (`src/ui/quality.js`), on laptops only: `best()` in `device.js`, kept on this machine (`crx-best`), never in her save. `window` hears `crx-quality` when it is turned; whatever else makes
  the picture richer hangs on the same switch.
- Its files are a third kit, `70 PRIVATE/kit-max`, served as `'max'`: same names, same `hd.json`. On the device: `her-max-…`, note `crx-kit-max`. While a finer piece travels she wears the dense one; what `kit-max` lacks comes from `kit-hd`.
- Switching back wears the dense set at once and keeps the finer files until sign-out. Trying it: `globalThis.CRX_KIT_MAX` beside `CRX_KIT_HD`.

## How it arrives (`src/ui/dense.js`, `better()` in `src/ui/ocha3d.js`)
The light kit first, so the game opens as fast as on a phone. Then one piece at a time: what she wears, what is hers, what is in the shops; nothing travels during a shift or a jog. Next time what is
kept is worn from the start. A piece that is not in the list, not complete or not readable stays light. A server from before the dense kit leaves everything light.

Trying dense files before they are in Drive: `globalThis.CRX_KIT_HD = '/folder/'` beside `CRX_KIT`.
