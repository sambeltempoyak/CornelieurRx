# Drive, server and loading plan (v0.0.2)

Three places, three jobs:

| Place | Job | What a phone loads from it |
| --- | --- | --- |
| **Drive** (game root folder) | The workshop and the source of truth: the content sheet, design notes, heavy source files, the optimised files, releases, playtests. | Nothing directly. |
| **Apps Script** (web app, `/exec`) | Reads the content sheet once at `publish()`, keeps the result in cache, answers the game with one small JSON. | One request in the background: "I have version X". Answer: "same" (a few bytes) or the new bundle (tens of KB). |
| **GitHub Pages** (the game's site) | Serves the game itself and the game-ready binaries (`game-assets/`). CDN, gzip, cache headers, CORS. | The app shell (cached offline by the service worker) and art files as they are needed. |

Why not load art straight from Drive: Drive is not a CDN. Each file is a
redirect plus a virus-scan page for large files, there are no CORS headers for
`fetch()` (three.js needs them for GLB), quotas are per user, and listing a
folder is slow. So Drive keeps the masters and the game reads a published copy.

## The folder tree

Root folder: you make it and paste its id into the script's `ROOT_FOLDER_ID`.
`setup()` builds the rest and stores every folder id as a Script Property
(`FOLDER_CONCEPT`, `FOLDER_SRC_F`, ...). Numbers keep the order the same on a
phone, a laptop and in Drive for desktop.

```
<game root>
├─ README.txt                       written by setup(): this tree in brief
├─ 00 ADMIN                         release notes, script backups, set-up checklist
├─ 10 CONCEPT
│  ├─ CRX content  (Google Sheet)   THE content the game reads (tabs below)
│  ├─ 11 STORY                      chapters, her history, dialogue drafts
│  ├─ 12 REAL WORLD                 issue notes and source PDFs behind each claim
│  ├─ 13 MECHANICS                  balance sheets, economy curves, playtest maths
│  └─ 14 ART BRIEFS                 one brief per row id (F103.md, G-J.md ...)
├─ 20 ASSETS SOURCE                 heavy working files. The game never loads these
│  ├─ A FACE   B HAIR   C BODY   D ACCESSORIES   E CLIPS   W WARDROBE BUILDS
│  │                                (same rows as the 3D pipeline on the laptop)
│  ├─ F BUILDINGS                   F<building><stage>: F103 = R&D, stage 3
│  ├─ G SHELF TILES AND MEDICINES   class tiles, specials, crates, pack and pill art
│  ├─ H PEOPLE                      patients, buyers, committee members
│  ├─ J SCENES                      campus ground, sky, jog track, counter backdrop
│  ├─ K UI                          icons, frames, slips, fonts
│  ├─ L AUDIO                       music and sound
│  └─ M EFFECTS                     particles, stamps, confetti
├─ 30 GAME READY                    optimised copies, named by row id, flat per letter
├─ 40 RELEASE                       written by publish(): content.json, manifest.json
├─ 50 PLAYTEST                      feedback, recordings, exported saves
└─ 90 ARCHIVE                       every published content-<version>.json, old files
```

Rules that keep it fast and tidy:

1. **One id per thing.** Every asset has a row id (letter + number) and that id
   is its file name everywhere: source, game-ready, `game-assets/`, the Assets tab.
   Letters A to E and W match the laptop's `_REGISTRY/NAMING.md`; F to M are new
   for the game. I and O are skipped (they read as 1 and 0).
2. **Source and game-ready never share a folder.** `20` can be gigabytes; `30` is
   what ships, small enough for a phone.
3. **Nothing is deleted.** Old versions move to `90 ARCHIVE`.
4. **The game never lists a folder.** It reads the manifest, which already knows
   every file.

## Budgets for `30 GAME READY` (phone on 4G)

| Kind | Format | Budget |
| --- | --- | --- |
| Building stage (F) | WebP, 1024 px wide, transparent | ≤ 120 KB |
| Shelf tile set (G) | one SVG sprite or a 512 px WebP atlas | ≤ 60 KB |
| People (H) | WebP 512 px, or an SVG | ≤ 60 KB |
| 3D piece (A–E, W) | GLB, meshopt or Draco, textures KTX2/WebP ≤ 1024 px | ≤ 1.5 MB, a full W build ≤ 4 MB |
| Backdrop (J) | WebP 1440 px | ≤ 200 KB |
| Music / sound (L) | Opus or AAC, mono for sound | music ≤ 1 MB, a sound ≤ 30 KB |

The first screen should need under 1 MB in all. Everything else loads when its
screen first opens, and the service worker keeps it for offline play.

## The content sheet

`CRX content` in `10 CONCEPT`. One tab per kind of thing; the first row is the
header. `importSeed()` fills empty tabs from `data/seed.json` (made by
`node tools/export_seed.mjs` from the game's own content), so the sheet starts
where the game is.

| Tab | Read by the game now | Holds |
| --- | --- | --- |
| Classes | later | formulary classes (ATC main groups): colour, shape, unlock |
| Medicines | **yes** | id, class, name, tier, what it is for, why it works, reviewed, plus ATC code, form, strength, essential-list flag, notes |
| Patients | **yes** | names at the counter (invented), origin, notes |
| Buyers | later | clinics, cities, programmes and countries that order in bulk |
| Cases + CaseOptions | **yes** | committee cases and their options |
| Buildings + Stages | later | the eight buildings, 40 stages, real-world text, art id |
| Stories | later | chapters; only rows with status `live` are published |
| Issues | later | real-world issues and how the game touches them |
| Sources | later | the reading list |
| Strings | later | interface text, English and Bahasa Indonesia |
| Assets | **yes** (manifest) | row id, kind, file, status (`brief`, `source`, `ready`), size |

A tab the game does not read yet still travels in the bundle, so the next
version of the game can use it without a new set-up. If a tab is broken (a
medicine with an unknown class, fewer than five names...), the game ignores that
part and keeps what it has.

## How a change reaches a phone

1. Edit the sheet.
2. `publish()` in the script (or let `autoPublish` do it within the hour).
3. The next time the game opens, it fetches the new bundle in the background
   and uses it from the following start. A shift in progress is never changed.
4. With a **draft key** set in Ocha > Settings, your own phone reads the sheet
   directly, before publishing.

## Where each setting lives (no static lines)

| Setting | Where |
| --- | --- |
| Drive folder ids, sheet id, content version | Script Properties (written by `setup()` / `publish()`) |
| `ROOT_FOLDER_ID`, `GAME_URL`, optional `DRAFT_KEY`, `SEED_URL` | Script Properties (typed once by you) |
| The `/exec` address for every player | `config.json` at the site root (one line) |
| The `/exec` address for one phone | Ocha > Settings > Game server, or open the site once with `?api=<exec url>` |
