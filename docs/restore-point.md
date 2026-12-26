# The point to go back to: her body, 26 December 2026

Change upon change had begun to spoil her arms and hands. So one state is kept from which everything later starts, and to which
she can be brought back: the game at commit `b4a87e4`, with the files of her that were served with it. Those are not in this
repository; the owner's private pack has them, with a list of what to upload and a check of her hands.

## The rule
Work on her arms, hands, fingers or movements starts from the kept files, never from the last edit. It goes live only after the
hand check of the pack finds no hand or wrist worse than in the kept state, and every joint is within what a body can do
([bones.md](bones.md)).

## Her code, back to that state
Nine files are her body, and since later that day two more, `ocha-bones.js` and `ocha-shoes.js`, which that state did not have. Nothing
of the player's game is in them, so saves are not touched:

```
git checkout b4a87e4 -- src/ui/ocha3d.js src/ui/ocha-arm.js src/ui/ocha-cloth.js src/ui/ocha-dye.js src/ui/ocha-hair.js \
  src/ui/ocha-knee.js src/ui/ocha-legs.js src/ui/ocha-light.js src/ui/moves-pack.js tests/arm.test.mjs tests/knee.test.mjs
git rm src/ui/ocha-bones.js src/ui/ocha-shoes.js tests/bones.test.mjs tests/shoes.test.mjs tools/bones.mjs
npm run build && npm test
```

`src/ui/ocha-award.js` and `src/ui/award-things.js` came later too. They may stay: without them in `ocha3d.js` the page of her awards
([awards.md](awards.md)) shows the drawn thing beside her and the card at once.

Commit it as a new change: the live branch is never forced back, and the rest of the game stays as new as it is. Do not go back
with `src/core/store.js` or `apps-script/Code.gs`: an older copy of those may not know what a newer save holds ([autosave.md](autosave.md)).
Then bring back her files with the pack: code and files belong together.

## Only the moving cloth
An outfit moves by itself because the sheet of her files has a `cloth` field for it. Without the field, and with its
`…_cloth.glb` taken out of the folder, the still outfit is worn again; it was never replaced.
