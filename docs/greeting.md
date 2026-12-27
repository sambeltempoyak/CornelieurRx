# A card for one account

`src/screens/greeting.js` shows a card when the game opens: the street at night, snow, a present, and she
is in it. The code does not say for whom or what the card says. Both are in `greeting.json` in the private kit folder on
Drive, which only approved accounts receive. Taking that file away takes the card away; changing it needs no release.

- Reader: `for`, a list of names. An account that was let in (`approved`) gets the card when its Google name, or its address
  before the @, holds one of them.
- Words: `to`, `title`, `lines`, `from`, `button`.
- Every time: `versions`, a list such as `["1.0.0"]`. In those versions the card opens the game at every start; a later
  version stops it by itself.
- Once, when `versions` is not there or names others: only for a game whose welcome has not been closed yet (`S.intro`, read and never written here), and a mark on the
  phone (`crx-greeting`). A second phone receives the save, so it does not show the card again.
- `?greeting=preview` shows it to any approved account and marks nothing.

`first` is apart from the card: the id of a soft toy (`src/content/plushies.js`) that this account finds on the jog before any
other, in every version. An account that already has some finds it next. Where it is Viola, Hamish comes
right after her. `firstToy()` reads it, `plushDue()` obeys it, and the
save only ever holds what she found. Nothing in this repository says whose account it is.
