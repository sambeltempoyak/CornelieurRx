# When she is given a title

A title comes when enough people have heard of her and her work stands high enough (`src/content/titles.js`). The town then calls
the page of her awards, `src/screens/award.js`: the whole screen, for about eight seconds, and then a card.

1. **It comes to her.** She looks up, something comes down in the light, and she takes it with both hands. Each of the 24 titles
   has its own thing (`honours.js`), built in 3D by `src/ui/award-things.js`.
2. **She takes it in.** Four ways, by the kind of thing: a prize she holds to her heart and lifts, until it floats over her hair
   and comes back; a gift she holds and shows; a paper she reads and presses to her heart; a medal she bows for and touches.
   `GROUP` in `src/ui/ocha-award.js` says which.
3. **The card** comes up under her while she stands with it: which title it is of the 24, what she did for it, and a true story of
   people who were given such an honour, with its years and its sources (`src/content/award-stories.js`).

Rules the page keeps:

- Each title is told once (`told` in the save, as before). Two or three at once have a moment each; of a longer row only the
  highest speaks. The page itself saves nothing.
- A tap goes straight to the card. The phone's back button does the same, and then closes it.
- From her shelf, "See the moment again" plays it as often as one likes.
- It waits for what is still under way: a page that turns, another card, and the first seconds of a game, when her new moves are
  still arriving. An older set of her files, no figure, or a phone that asks for less movement: the drawn thing and the card at once.

## Her moves
They are clips of her private files, `E601` to `E607`, in `clips-award-late.bin`. The sheet says under `game.award` which clip belongs to
which way, how she stands afterwards, and the moments in it (`give`, `heart`, `high`, `end` …). The page never counts seconds: she
first comes to rest from what she was doing, and `give()` in `ocha3d.js` tells it each moment as it happens.

The arms are fitted to every outfit (the arm corrections of the same files) and stay within her joints ([bones.md](bones.md)). The
ribbon of a medal is laid over what she wears by reading the outfit's own surface, so a new outfit needs nothing.

## The stories
Every date and figure was read on the page named under it. Words between ‘ ’ stand there exactly so. `tests/award.test.mjs` keeps
them short enough for the card. To change one: read the source again first.
