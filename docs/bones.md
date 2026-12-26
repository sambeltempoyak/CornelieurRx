# Her bones: what a body can do

Her movements come from many hands: keyed, recorded, posed by eye. None of them knew what a joint can do. Measured on 26 December
2026 in her white dress, an elbow bent sideways by more than ten degrees in 190 of the 204 movements, what her hand turned was
wrung in the wrist in 200, and the elbow's joint sat up to 4 cm above the elbow one sees. Mending one spot moved the fault to the next one.

So the rule, Ejak's: **a fault in her arm, hand, neck or back is not mended on the spot where it shows. It is mended in the limits
of the joint, which hold for every movement and every outfit, and all of it is measured again.**

## How it works
`src/ui/ocha-bones.js` reads each movement as joints when it is first used, on the arms of the outfit she wears, and writes it back
within what a body can do. The files of her stay as they are.

| Joint | Moves | Between (degrees) |
|---|---|---|
| elbow | a hinge on the upper arm, to its crease only | 3 to 150 |
| upper arm | turns round its own length, so that the crease looks where the forearm goes | 90 out to 90 in |
| forearm | carries all that her hand turns, spread from elbow to wrist | 91 palm up to 82 palm down |
| wrist | only bends | 80 bent, 70 back, 20 to the thumb, 35 to the little finger |
| neck and head together | turn, nod, lean | 80, 75 back and 60 forward, 45 (and 5 more: people differ) |
| back | turn, bend, lean | 30, 30 back and 90 forward, 30 (and 5 more) |

1. Her hand stays where the movement has it; the elbow is found from shoulder and hand (inverse kinematics).
2. Where that asks too much of a joint, the elbow swings round the line from shoulder to hand, as little and as calmly as it can.
3. What is still too much is taken from the upper arm's turn (the forearm then comes along) and from her hand. What had turned the
   whole way round goes the short way back, in front of her.

`placeElbows` puts the joint where the elbow is seen (`ELBOWS`, a line for each outfit). `src/ui/ocha-arm.js` lets skin and sleeves
follow. Knees are hinges too, in `src/ui/ocha-knee.js`.

## The standing check
After any change to her movements, her outfits or the code of her body, with her private files in FOLDER:

```
npm test
node tools/bones.mjs FOLDER        # every joint, every movement, every outfit: half a minute, ends with an error when one is outside
```

and the hand check of [restore-point.md](restore-point.md). A new outfit needs its line in `ELBOWS` first.

On 26 December 2026: 204 movements in 27 outfits, 5,508 together, all within. Two things are told but not judged. An arm that swings
round over her head passes 106 out or 99 in for a moment. Her ankle, counted from a flat foot, bends up to 37 with her weight on it
and points up to 85 in high-heeled steps; the 14 and 62 of the source were measured passively, by someone moving the foot. It has no
limit yet.

## Where the numbers come from
- Elbow, forearm, knee, ankle: women of 20 to 44, in J. M. Soucie and others, *Range of motion measurements: reference values and a
  database for comparison studies*, 2010; [CDC Normal Joint Range of Motion Study](https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html).
- Upper arm (raised to the side), neck, back: Luttgens and Hamilton, *Kinesiology*, 1997, as listed by [WikEM](https://wikem.org/wiki/Joint_ROM_(Table)).
- Wrist: values of the American Academy of Orthopaedic Surgeons; to the little finger 35, and the fingers: C. Eaton,
  [The Electronic Textbook of Hand Surgery](https://eatonhand.com/clf/clf218.htm).
