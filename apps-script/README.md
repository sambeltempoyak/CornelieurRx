# Game server (Apps Script)

`Code.gs` + `appsscript.json` are the whole server. Nothing in them is an id or
an address: those live in Script Properties. The plan behind it: docs/drive.md.

## Set-up (about ten minutes, once)

1. **Drive:** make one empty folder for the game. Open it and copy its id (the
   part of the address after `/folders/`).
2. **Script:** go to script.google.com > New project. Name it. Paste `Code.gs`
   over the empty file. In Project Settings tick *Show "appsscript.json"* and
   paste `appsscript.json` over it.
3. **Properties:** Project Settings > Script Properties > Add:
   - `ROOT_FOLDER_ID` = the folder id from step 1
   - `GAME_URL` = the game's site, e.g. `https://<user>.github.io/<repo>/`
   - `DRAFT_KEY` = any word you like (optional; lets your phone read the sheet before publishing)
4. **Run `setup`** (choose it in the toolbar, press Run, allow access). It builds
   the folder tree and the content sheet, and stores their ids.
5. **Run `importSeed`** (needs the site from step 3 to be live). It fills the sheet
   from the game's current content.
6. **Run `publish`.** It writes `40 RELEASE/content.json` and caches it.
7. **Deploy:** Deploy > New deployment > Web app. Execute as: *Me*. Who has
   access: *Anyone*. Copy the address ending in `/exec`.
8. **Tell the game:** paste the `/exec` address into `config.json` (`api`) in the
   repo, or on one phone into Ocha > Settings > Game server.
9. Optional: run `installAutoPublish` so sheet edits go live within the hour.

When you change `Code.gs` later: Deploy > Manage deployments > edit > Version:
*New version*. The `/exec` address stays the same, so nothing in the game changes.

`showConfig` logs every property, to check the set-up.

The web app only reads. It never writes to Drive when a player calls it, and it
never shows a folder id.
