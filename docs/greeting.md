# A card for one account

`src/screens/greeting.js` shows a card once, before the welcome of a new game: the street at night, snow, a present, and she
is in it. The code does not say for whom or what the card says. Both are in `greeting.json` in the private kit folder on
Drive, which only approved accounts receive. Taking that file away takes the card away; changing it needs no release.

- Reader: `for`, a list of names. An account that was let in (`approved`) gets the card when its Google name, or its address
  before the @, holds one of them.
- Words: `to`, `title`, `lines`, `from`, `button`.
- Once: only for a game whose welcome has not been closed yet (`S.intro`, read and never written here), and a mark on the
  phone (`crx-greeting`). A second phone receives the save, so it does not show the card again.
- `?greeting=preview` shows it to any approved account and marks nothing.
