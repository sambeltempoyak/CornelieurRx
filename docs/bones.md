# Her bones: what a body can do

Her movements come from many hands: keyed, recorded, posed by eye. None of them knew what a joint can do. Measured on 26 December
2026 in her white dress, an elbow bent sideways by more than ten degrees in 190 of the 204 movements, what her hand turned was
wrung in the wrist in 200, and the elbow's joint sat up to 4 cm above the elbow one sees. Mending one spot moved the fault to the next one.

So the rule, Ejak's: **a fault in her arm, hand, foot, neck or back is not mended on the spot where it shows. It is mended in the limits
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
| ankle | bends and points, counted from the slope of the shoe | 39 up with her weight on it and 19 in the air, 62 pointed; edge of the sole 35 in, 20 out (15 in the source, and 5 more) |
| foot and shin | turn round the shin | the foot 30 in, 35 out; the shin 10 in, 30 out |
| toes | bend up at the ball of the foot, counted from the shoe | 0 to 70 |

1. Her hand stays where the movement has it; the elbow is found from shoulder and hand (inverse kinematics).
2. Where that asks too much of a joint, the elbow swings round the line from shoulder to hand, as little and as calmly as it can.
3. What is still too much is taken from the upper arm's turn (the forearm then comes along) and from her hand. What had turned the
   whole way round goes the short way back, in front of her.

`placeElbows` puts the joint where the elbow is seen (`ELBOWS`, a line for each outfit). `src/ui/ocha-arm.js` lets skin and sleeves
follow. Knees are hinges too, in `src/ui/ocha-knee.js`, and so are ankles and toes.

## Heels and flats
What she has on her feet decides what her feet can still do. The bones of the files did not tell heel from flat, and seven shoes hung
on their heel or their toes. So every shoe is measured on its own shape and has a line in `SHOES` (`src/ui/ocha-shoes.js`): what it
is, how high the heel stands over the ball of the foot, how the sole slopes, and where ankle and toes bend in it.

| On her feet | Outfits | Heel over ball, mm |
|---|---|---|
| high heels | C001 C004 C005 C010 C012 C013 C015 C017 C020 C021 C023 C024 C031 C032 C033 C034 C035 | 52 to 92 |
| heeled boots | C003 C009 C016 C028 C029 | 50 to 65 |
| low heels | C019 C030 | 20 to 30 |
| flats: trainers, loafers, walking and lace-up boots, pointed flats | C002 C006 C007 C008 C011 C014 C018 C022 C025 C026 C027 | 0 to 25 |

- `placeFeet` puts the joints where that foot has them and stands the shoe on heel and ball; `bendShoes` lets the front of the shoe go
  with the toes; `soled` moves the points that touch the floor along. The files of her stay as they are.
- On a heel of 32 degrees the ankle is already pointed 32 and the toes are already bent 32: her heel comes up less than in trainers.
  In flats it comes up sooner when she crouches. The ball of her foot stays where it was; knee and hips follow.
- On hands and knees her knees carry her, not the tips of her shoes.

## The standing check
After any change to her movements, her outfits or the code of her body, with her private files in FOLDER:

```
npm test
node tools/bones.mjs FOLDER        # every joint, every movement, every outfit: half a minute, ends with an error when one is outside
```

and the hand check of [restore-point.md](restore-point.md). A new outfit needs its lines in `ELBOWS` and `SHOES` first.

On 26 December 2026: 204 movements in 27 outfits, 5,508 together, all within. One thing is told but not judged: an arm that swings
round over her head passes 106 out or 99 in for a moment. Before her shoes were measured her ankle went from 60 up to 99 pointed, her
toes to 88, and a foot that stayed behind while she turned stood up to 161 degrees round.

## Where the numbers come from
- Elbow, forearm, knee, ankle: women of 20 to 44, in J. M. Soucie and others, *Range of motion measurements: reference values and a
  database for comparison studies*, 2010; [CDC Normal Joint Range of Motion Study](https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html).
- Ankle with her weight on it, 38.8 (13 of the 20 tested were women): Konor and others, *Reliability of three measures of ankle dorsiflexion
  range of motion*, 2012, [PMC3362988](https://pmc.ncbi.nlm.nih.gov/articles/PMC3362988). In the air, and the edge of the sole: table 5 in
  *World Journal of Orthopedics* 2017;8(1), [PMC5241541](https://pmc.ncbi.nlm.nih.gov/articles/PMC5241541/table/T5).
- Toes, 70 to 90 at the big toe: [podiatry anatomy, Queensland University of Technology](https://podiatry-anatomy-app.qut.edu.au/content/joints/1st-mtp-joint-rom.html).
  Heels keep the ankle pointed through the whole step: Buddhadev and others, 2023, [PMC10291901](https://pmc.ncbi.nlm.nih.gov/articles/PMC10291901).
- The turn of foot and shin has no source: it is what nearly all of her own movements keep to.
- Upper arm (raised to the side), neck, back: Luttgens and Hamilton, *Kinesiology*, 1997, as listed by [WikEM](https://wikem.org/wiki/Joint_ROM_(Table)).
- Wrist: values of the American Academy of Orthopaedic Surgeons; to the little finger 35, and the fingers: C. Eaton,
  [The Electronic Textbook of Hand Surgery](https://eatonhand.com/clf/clf218.htm).
