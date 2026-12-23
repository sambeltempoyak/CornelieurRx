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

The content calls only read, and no call ever shows a folder or file id.

## Accounts, her files and the owner's page (v0.2.1)

People sign in with Google. The game sends Google's signed ID token; the script
asks Google about it (`oauth2.googleapis.com/tokeninfo`) and checks that it was
made for this game, by Google, is in date, has not been used before, and
carries a verified email. No password is stored. Password accounts from before
are gone: `setup` wipes their hashes and sessions; a row with an email is taken
over by the first Google sign-in with that verified address (its save and tick
stay), rows without an email can be deleted.

After pasting a newer `Code.gs`: **run `setup` once more**, then Deploy > Manage
deployments > edit > *New version*.

- **Google client:** made once in Google Cloud (Google Auth Platform > Clients >
  Web application, authorised JavaScript origin = the site's origin). The id is
  public. It is in `config.json` (`googleClientId`) for the game and in
  `GOOGLE_CLIENT_ID` at the top of the players section of `Code.gs` for the
  server; a Script Property of the same name wins.
- **Players** tab in *CRX players*: one row per account, with the verified
  email. Tick `approved` for people you know, here or on the owner's page.
  Your own email in `ADMIN_EMAILS` counts as approved.
- **Her files:** put them in `70 PRIVATE/kit` (flat, with `kit.json`) and run
  `indexKit` after every change. The folder is never shared. The script hands
  a file only to a signed-in, ticked account and checks the tick on every
  request. The game keeps them on the phone after the first load and removes
  them when the account signs out or loses the tick. This decides who receives
  her files; it cannot stop someone who received them from keeping a copy.
- **Owner's page:** `<site>/admin/`. The page is public and empty; the figures
  come from the script, only for a Google account in `ADMIN_EMAILS`.
- **Saves:** `60 PLAYERS/saves/save-<id>.json`, one per player.
  Each save also writes the readable tabs *Saves*, *Buildings* and *Additions* in
  *CRX players*; they make themselves at the first save (docs/autosave.md).
- An account can be signed in on up to five devices, for 90 days each. The
  sheet keeps only a fingerprint of each session key.
- Never share `60 PLAYERS` or `70 PRIVATE`.
