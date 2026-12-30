# The couture dresses

Hygieia sells seven: the burgundy kebaya (C021, £48,000), the champagne satin gown (C031, £60,000), the crimson sequin gown (C030, £75,000),
and, dearest of all, the four that are alive: Selene, the ivory satin gown with a white fur stole in which it snows (C034, £110,000), Nyx, the black crystal gown with a night in it (C032, £120,000), Persephone, the burgundy satin dress that burns (C033, £125,000), and Amphitrite, the ocean wave gown (C035, £130,000). These last six are the finale: at her own pay they come after the last building of the town ([economy.md](economy.md)). What sets the seven apart is a
skirt that moves as one sheet of cloth, and three colours at the tailor.

## The skirt is a net of small bones
`src/ui/ocha-net.js`, loaded by `ocha3d.js` for an outfit whose entry in the kit sheet has a `net`.

- A gown has 20 strands of 9 joints. The kebaya has two nets: the batik skirt (17 by 8, closed all round) and the shawl over it (5 by 8), sewn to it.
  The joints are bones like her own in the outfit's one skin, so the whole dress stays one draw and one picture.
- The strands of `ocha-cloth.js` swing each for itself, which suits a hem or a scarf. Here every joint also holds on to its neighbours: a knee that
  lifts one fold takes the next ones along, a turn winds the skirt up, the train lies on the floor and is drawn after her.
- It is position based dynamics (Müller and others, 2006), two rounds a step (the kebaya four), then the joints are kept out of her legs (cones round
  thigh, knee and shin) and above the floor. How it was sewn is kept in the way each joint hangs from the one above, so the drawing comes back when she stands still.
- What it costs: about 3 ms a step on a processor slowed four times (her fur coat 1.5, a plain dress 0.8). It was 15 to 25 at first; most of that was asking
  every place about every part of her legs, so `meeting()` now sorts out once a step which of them can touch at all. Measure again after a change in the loops.
- The three carry a 2048 picture, the other outfits 1024: sequins, satin and batik need it, and only one dress is loaded at a time (360 to 800 KB).
- Nothing is loaded for it but the dress. It rests with the rest of her (`rest.js`).
- `feel` in the sheet says how a cloth behaves (heavy sequins, light satin, stiff batik); the defaults are `FEEL` in the file.
- It falls while she stands and sways once, slowly, when she moves. What keeps it so (all in `FEEL`): `air` is strong, `pull` towards the drawing is weak at the hem, and
  every joint takes `calm` of its speed from those round it, so a sway goes through the whole skirt and a flutter dies. Of every step and turn of her hips the cloth is
  given `carry` and `whirl` at once; only the rest has to be caught up with. What hardly moves comes to rest (`still`), nothing goes faster than `swift`.
- A leg moves the cloth but never throws it: `shove()` takes away nearly all the speed a push would give. Before that the slit's edge whipped about for ever, even
  while she stood, because each push gave a little more than the last one took. If a skirt ever trembles again, look there first.
- What is drawn (`glide`) follows the net a moment later and at most `step` a sixtieth of a second, so a stamp or a whirl shows as cloth that glides over.
- `fly` in a dress's `feel` (the champagne gown has 1, the crimson gown 0.6, the kebaya 0) opens the skirt in a fast turn, by a finger or in a dance: from the way it falls to the way it was
  drawn, about a metre wide with the hem lifted, and rounder than that by `flare`. It starts at about 140 degrees a second and is full at 340. A shake to and fro, a jog
  or a slow turn does not count. When she stops it swings on a little and falls in about a second.
- C021 keeps its older `cloth` beside its `net`: a copy of the game from before nets still finds everything it asks for.

- `hang` in a net (optional): how the skirt falls when nothing holds it out. Both gowns were drawn with the skirt blown wide, so held to their drawing they stood
  round her like a crinoline. The shape in `hang` comes from a study of the whole dress as fine cloth (below): it wraps her right leg and
  opens softly to the hem. Without it a net hangs as it was drawn.
- `lap` (optional): the wrap lies on her right thigh and is carried by it. `on` names the thigh and the lower leg, `at` lists the joints: how firmly each is held (most at the
  hip, nothing below the knee), how much of its place the lower leg gives, and that place. The fabric sways from the thigh, it does not stand off it.
- `lie` (optional, with `lap`): for every place on the net how near it may come to the round of her leg, in mm, measured on the fine cloth. The cones round her legs are a little
  fatter than her legs, and without it they blow a close skirt up. When a thigh leaves the place it stood in the cloth gets more room, `lift` and, for a high knee, `high`.
- A net without `lap` and `lie` (the kebaya) moves as it did before them.

## How a skirt is studied
Every dress of Hygieia is studied before its bones are fitted; the pictures of the front alone once hid that a skirt hung like a tube.

- The skirt of the original high model becomes a fine sheet (600 by 150 points) and falls and moves as cloth over her real legs, in three takes from the game: a fast turn, a whirl and a jog.
- The net is then fitted to it: `hang` is its standing shape, `feel` is searched until the joints stay nearest to the cloth's (about 5 cm in a whole jog or whirl; it was 12 and more).
- Checked at four heights, 80, 60, 40 and 20 cm: how wide is the skirt, standing, against the original? Then every movement for legs, jumps and trembling, on the bones' limits too.
- The light sheet is looked at as it stands in the game: where a crumple of the original became a torn edge, or two layers cross, it is laid smooth there and nowhere else.

## Tulle and crystals that shine
The black crystal gown is a short dress with a train of tulle behind it. `src/ui/ocha-sheer.js` and `src/ui/ocha-glow.js`.

- The train is a second mesh in the outfit's file whose material is called `sheer`, on the same bones (its net is open in front: `open: 1`). It is drawn last and hides nothing, so `ocha-tuck.js` leaves her legs alone.
- How much one sees through it is a gradient, near solid down the middle of her back and thinning to clear edges. It is written at every point of the mesh (the alpha of `COLOR_0`), smoother and lighter than a picture.
  Where the cloth turns away from the eye it goes darker, as tulle does. Gathers and specks of crystal are worked out in the shader.
- `sheer: { edge, middle, glow, specks }` beside the outfit in the kit sheet: how close the weave is at the edges and in the middle, how strong the lights round the crystals, how strong the specks.
- `glow: { map, much }` beside it names the light map (emission map) of the dress: white where it shines by itself. There the light of the room no longer dims it, and it shines in the tailor's colour if it has one.
- The soft light round a crystal and the flare at its tip are small squares in the tulle's mesh that always face the player; they cost two triangles each and no picture.

## Hanging sleeves
The burgundy satin dress has two long sleeves of thin cloth that hang from her lower arms. Each is a net of its own (`net.parts`), 8 strands of 6 joints, beside the 20 by 5 of the short skirt.

- `side: 1` in a part says that the sheet is sewn along an arm. When the arm hangs down its strands lie one behind the other and nothing in them says which way the cloth faces, so it is told by the arm.
- `sleeves: 1` in `sheer`: the thin cloth on her arm bends round the elbow exactly as the skin in it does (`ocha-arm.js`). Close to the arm the cloth goes with the arm, further down with the net.
- Her own arm is a few millimetres slimmer inside the sleeve, at the elbow, so that no skin comes through the bend.
- Where a skirt starts at her hips (the gold belt), the row of the bodice under the belt goes with her hips too; else a gap opens when they tilt.

## A stole that hangs from her elbows
The ivory gown has a white fur stole over her back and arms, with long ends that hang from her elbows. Each end is a part of `net.parts`, 3 strands of 10 joints, sewn to her upper and lower arm.

- `side: 1` as for a sleeve, so that the ends never hide a leg (`ocha-tuck.js`), and `round: 1`: a stole is thick, with a skin all round. Its three strands are not free: each row across the fur is one piece, and the rows are a spine with limits as her own joints have them (`spine` in
  `ocha-net.js`, `limits: [bend, turn]` in radians from row to row, .95 and .45). Left to themselves the strands changed places in 177 of her 211 moves; the bones there turned right about and the fur between them was crushed. What is
  drawn follows the net piece by piece, each turning towards the net's own.
- The first row asks the arm which way it looks, stands half way between the arm and what hangs from it, and stays clear of her hips: so the fur goes over her elbow in a round.
- A row is one piece, so a point of the fur needs only its middle bone; that leaves room among its four bones for both arm bones, and the fur by her elbow no longer tears into points.
- `over: 1`: the ends lie on the skirt and are kept out of it. `floor` is how high above the ground the net stays, for something thicker than cloth.
- `inside` tells where the skirt lies in the picture. Only there the back of the cloth is darkened (`lining`); a bit of fur that turns over stays as light as the rest.
- `seam: 1` on the skirt: the last row that is sewn all round looks up only. Below it the two edges of the wrap go their own ways, and without this the seam opened by a finger.
- Up on her arms the stole goes no more than two thirds with the arm itself, by her elbow nine tenths, and there more with the upper arm than with the forearm: something laid over an arm bends with it but does not turn with it.
- The patches of the skirt are cut along its folds as it hangs, not all one way. A fold's edge is a clean line then, and no saw.

## The sea in the ocean gown
Its idle animation is an ocean that is worked out as it is drawn (`src/ui/ocha-sea.js`): no film, no recorded waves, nothing to download. She stands still, her skirt's bones hang still, and the sea in it moves.

- **The swell** lifts the cloth itself, in the vertex shader, before her bones move it: waves travel from her waist to the floor and over the wave on her shoulder. A crest has a long back and a short, steep
  front; its top runs ahead of its foot, so it leans over and spills (after Gerstner). It stands about 7 cm high, three times the kit's `wave`, and one passes every five seconds. They come in sets, a high one here and a
  low one there, with small water running across. Near the hem the wave runs outwards along the floor. The painted water goes along, forward on a crest and back in a trough.
- **The white** is no paint that lies still. Where the picture is white, short rollers run through it one behind the other, in the cloth (about 2 cm) and in the colour: a bright lip, a hollow with water in it.
- **The surf** rides on the big waves: whole along the front of a crest, torn open into lace behind it, with the shadow of the overhang in front and light coming through the thin top. The lace, a slow cloud and
  the net of light are one 256 picture that the code makes itself when the dress is first worn.
- **The spray**: 420 drops fly off the breaking crests, each from its own place on the foam, on the same bones as the cloth. One more draw, made from the mesh, nothing to download.
- Once round the skirt every wave comes out the same (whole turns of `uv.x`), so that the two layers of the wrap move as one. On the bodice both faces of a thick edge move the same way, and cloth close to her
  skin hardly moves: there is no body under it.
- **The light** is two nets that slide over each other and shine where they meet, as on the floor of shallow water. The painted water sways under all of it.
- Kit field `sea: { wave, surf, light, skirt }`: the height of a ripple in metres, two shares, and how much of the picture the skirt has to itself (its upper part, waist above and hem below, so that the way down the skirt is the way down the picture).
- The mesh says where: `COLOR_0` red how far the cloth may rise (nothing at the waist and on her skin), alpha 1 on cloth and 0 on her skin and heels. It is never a colour.
- The foam takes the tailor's second colour, the water (also the hollows between the rollers) the first, the heels the third.

## The night in Nyx
The black crystal gown carries a starry night that is worked out as it is drawn (`src/ui/ocha-night.js`), as the ocean gown carries its sea. She stands still, the night goes on.

- **The sky**: deep blue brush strokes that stream along a milky way and wind in great whorls, after Van Gogh. **The stars**: three depths that shift against each other as one looks past the dress, so the cloth
  is a window with the night behind it; each twinkles for itself, the great ones have rays.
- **Constellations** (Orion, the Swan, Cassiopeia, the Lyre, the Plough, the Southern Cross) draw themselves over the train star by star, stand a while and fade. **Shooting stars** cross skirt and train every
  one to three seconds. **Star dust**, 260 specks, rises off the train and goes out in the air.
- On the dress the night lies where the GREEN of the light map is; on the tulle it is everywhere, and where it shines the veil is thicker, so that one sees the stars and not the wall behind them.
- Its two pictures are made by the code when the dress is first worn; nothing to download. Kit field `night: { sky, stars }`, two strengths.
- The tailor's main colour tints the sky, the second colour the stars, the third the heels.

## The snow in Selene
It snows on the ivory satin: every flake is worked out as it is drawn (`src/ui/ocha-snow.js`), as the night in Nyx is. Only a pattern in the cloth: nothing is added to the dress and its shape is not touched.
- Four depths of flakes fall down the cloth with a little sway, the near ones faster than the far ones; now and then one is a crystal with six arms. Snow gathers along the hem and glitters as she moves.
- White flakes need something darker behind them, so slow clouds of moonlit blue pass over the ivory: hardly any on the bodice, more down the skirt. On a dyed satin the dusk is quieter, for the cloth has a colour of its own.
- A flake is round to the eye wherever it lies, because its distance is measured on the screen. Where the cloth is seen from its edge there are none, or they would be splinters.
- It lies where the red of the tailor's mask is, the same picture the shine reads: nothing to download. An outfit without `shine` gets no snow. Kit field `snow: { flakes, dusk }`, two strengths.

## A short skirt that wraps her legs
Skin weights carry a narrow skirt where it was sewn, over legs that stand apart; when she crosses them it hangs round her like a box, 5 to 8 cm off her thighs. `src/ui/ocha-wrap.js` lays it on her instead, in the
vertex shader after her bones have moved it: between her two thighs runs one sheet, and every point stands as far from it as her own leg is round there and a few millimetres more.

- `COLOR_0` of the outfit's mesh says it: red how much a point is laid on (none at the waist, all at the hem), green how far from the sheet, 1 = 25 cm. It is never a colour.
- Kit field `wrap: { left: [hip, knee], right: [hip, knee] }`: the line of each thigh in metres, in the pose the dress was sewn in.
- The strip of thigh just above the hem is laid on the same way and a little tighter, inside the cloth, so that no skin shows through the edge.

## A bigger budget
Hygieia's dresses may have more points than any other outfit, so that the glamour stays: up to 50,000 triangles (25,000 quads) against about 17,000, one 2048 picture and
under 1 MB for the file. About half of them are the skirt, a grid with its lines where the folds are; the rest goes to her hands, legs and sandals, which show in the slit.
It costs a phone little, because only one outfit is loaded and it stays one draw. More than 65,535 points would double the size of its index.

## Her legs never come through
The net is coarse and she is quick, so a heel or a knee can still pass through the cloth. `src/ui/ocha-tuck.js` does not draw that piece: the graphics chip
keeps a note beside every point where the outside of the skirt is seen (the stencil), and her legs are drawn only where no note forbids it. Only the leg that
steps out of the slit may stand in front. The outfit is drawn in five to ten parts for it, all on the same bones, points and picture. Without a
stencil she is drawn as before. Under both gowns lies a plain, full layer in the main cloth, dyed along with it, so high under the wrap that no movement shows it.

## Reflection
- The main cloth has the live shine of [shops.md](shops.md), "Silk, pearl and leather": the champagne gown `satin`, the crimson gown and the kebaya
  `evening`, a satin with little white in it, because the white of the lamp turned crimson pink.
- The second cloth has its own, `src/ui/ocha-spark.js`, under `game.spark` in the kit sheet: `{ "C030": { "much": 0.8, "sparks": 1, "fine": 300, "row": [...] } }`.
  `much` is the strength of the bands, `sparks` that of the sequins: each sits a little askew at an angle of its own and flashes when she turns it to the
  light. `fine` and `row` say how small they are on the bodice and along the skirt's strips. The batik has the bands without sequins.
- Both lie on top of the dye, so they work in every colour. An older copy of the game does not know `spark` and leaves it out.

## Three colours
- In the save a colour belongs to a key, and a couture dress has three keys: `C021` (the main cloth, as it always was), `C021.second`, `C021.shoes`.
  They live in the same fields as every dye, `dyes`, `colours` and `dropped` ([autosave.md](autosave.md)), so no field was added and nothing renamed. A kebaya
  dyed before this keeps its colour. An older copy of the game does not know the two new keys: it leaves off the one that is worn and keeps the paid ones.
- What the second cloth is: the batik of the kebaya, the sequins of the crimson gown, the lining of the champagne one.
- The tailor asks a fifth of the price for the main cloth, half of that for the second and a quarter of it for the shoes (`PART`, `tailorFee`). What is changed in one visit is one order.
- The kit sheet: `game.dye.<ID>` has `map`, `name` and `col` as every outfit has, and `more`, a second picture (red the second cloth, green the shoes, blue the light of both),
  with `second` and `shoes`, each a `name` and a `col`. `lining` in it means the inside of the main cloth, `glint` keeps the sparkle of sequins white.
- `cloth(id)` of the kit answers as before and adds `parts`, one line for each colour. What is given to `dye` may hold the longer keys too.

## The fire of Persephone
The burgundy satin dress (C033) burns as a sheet of paper does. Ejak's wishes, 30 December 2026: no flames, sparks or train ("too much and cheap"), no picture of fire, all of it procedural; the satin keeps its own look and the dress its
own shape at rest; a burning edge like paper that runs **down**, not too fast, over the satin **and the sheer sleeves**; the cloth moves with it like the waves of the ocean gown; small glowing things float round her, as Nyx has her stars.
- **The line** (`src/ui/ocha-fire.js`, worked out as it is drawn): `fireLine()` tells how long ago a line passed a place. Two are on their way at once, 56 cm apart, 24 cm a second, from neckline to hem, each with a slant and a ragged
  edge of its own that creeps on unevenly; little holes begin to burn in front of it. The cloth browns, then comes a thin bright thread with a narrow glow, then char with embers, and about 10 cm behind it the cloth is whole again.
- What is painted red burns, skin and gold do not. Sheer cloth gets denser where it burns, else a glow in it could not be seen.
- **The swell**: up to 6 cm at the hem where a line passes, a long back and a steep front, less at her sides where her hands hang. The satin's sheen tilts with it. Between two lines the cloth hangs in its own folds.
- **The aura** (30 December, his wish: "some aura or plasma radiating from her dress", strongest where the line burns): `plasma()` hangs 150 soft tufts of light on the satin and 150 on the sleeves. They stretch away from the cloth, are drawn
  14 cm behind it (34 cm for a sleeve, which may hang in front of her), so that they stand round her outline and never cover the dress, and read the same `fireLine()`: faint everywhere, wide and bright in a band that goes down with the line. Thin threads run through them, not drawn flames.
- **The embers**: `embers()`, 110 small squares in one draw, float up round her hips and follow her a little late.
- Kit field `fire: { wave, much, fast, light }`: how far the cloth lifts (.055 is about 6 cm), how strongly it burns, metres a second, how much light falls beside the line. `flames` and `train` are no longer read.
- The tailor's colours dye the satin and the gold as on any dress; the ember keeps the colour of fire.
- A phone without the soft light (`plain`) gets the dress as it was.
- In a shader line that is put together here, never a `//` remark before the closing bracket: it swallows the rest.

**Her hips.** They looked dented at the back and swollen at the sides, though the model is smooth: the skirt's bones did it. `hang` came from a cloth study that let this short draped skirt collapse by 5 cm at the back, and the round of
her thighs pushed it out by 4 cm at the sides. A short skirt that is drawn close to her keeps its drawn shape: `hang` = `p`, the rows below the belt go with her hips at the sides and the back (`lap` on `Hips`: 1, .6, .15), but not
in front, where a raised knee must be able to lift the cloth. `lie` tells how near her thigh each joint was drawn, and `feel: { lift: .05, high: [.7, 1], press: .3 }`. To see such a thing, look at the figure in plain grey, beside the model as it was drawn.
