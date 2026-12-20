# Cornelieur Rx: design notes for draft 0.2

Draft 0.2 turns the grey-box draft 0.1 into one game with one idea: **a medicine travels a road, and the town is only as healthy as the weakest stop on it.** These notes cover what was wrong with 0.1, the research behind the eight pillars, how the code is built, the interface, and every asset the interface needs.

## 1. What was wrong with draft 0.1

**What worked and stays.** The calm tone with no timer and nothing to lose. The palette. Tiles that differ by shape and letter as well as colour. The "why" line after each patient. One purse for the town and the wardrobe.

**What did not work.**

1. **Three games shared a purse and nothing else.** The counter, the ledger and the run never changed each other. Nothing you did in one made the next feel different.
2. **The pillars were multipliers with building names.** "Factory: upgrades cost less" teaches nothing about medicines. Every pillar was bought the same way, whenever it was affordable, so there was never a choice to make. Scarcity and opportunity cost, the centre of health economics, were absent.
3. **The campus was a bar chart.** Eight bars in a row have no place, no flow and no neighbour. Nothing about it was spatial.
4. **The match-3 was thin.** One patient at a time meant most matches did nothing. There were no special tiles, the swap was a fade, and in the harder tiers the answer revealed itself after three doses, so thinking was optional.
5. **The committee was a quiz.** The cost-per-QALY card was the best seed in the draft, but it had a right answer, an unsourced number, and no consequence.
6. **The run asked her to read three small signs while moving.** Reading and dodging compete. It is parked for this draft (see section 7).
7. **Content was unchecked and split between two countries.** Every row said `checked:false`, sources were "general", and pounds sat beside Indonesian names.
8. **The interface was a default card app.** System font, unicode glyphs for navigation, no first screen that says what the game is.
9. **One 600-line file.** Content, rules, drawing and save were mixed, with no tests and no way to install it.

## 2. The idea of 0.2: the road and the cascade

Of 100 neighbours who need a medicine today, how many get well? The game opens on that sentence and a grid of 100 dots. At the start the answer is 5.

A treatment has to get through every stop on the road. A neighbour is lost if no medicine exists, if it is unsafe, if it is not on the town's list, if nobody can pay, if the shelf is empty, or if it is not taken as advised. These losses multiply, so six stops that each pass 60% leave under 5%. This is a **treatment cascade**. Public health uses the same picture for coverage (Tanahashi 1978) and for HIV care.

Three things follow, and they are the game:

- **The best buy is the weakest stop.** Each pillar has diminishing returns, so pouring coins into one building stops paying. The player learns to look for the bottleneck.
- **Every upgrade shows its price per healthy year.** The investment list is a cost-effectiveness league table. Choosing where to spend is the same sum a health technology assessment body does.
- **Cost and health are two currencies.** Coins are the means and healthy years are the end. They never convert into each other. Healthy years raise the town's rank; coins buy buildings and clothes.

## 3. The eight pillars

Each pillar is one dimension of pharmacoeconomics, one place on the road, one visible change on the match-3 board, and one real example with a source. The order follows the medicine: upstream on the hill, downstream on the square. The structure combines the WHO access framework (rational selection, affordable prices, sustainable financing, reliable supply) with the MDS-3 supply cycle (selection, procurement, distribution, use), and adds the two upstream steps they assume: invention and evidence.

| # | Place | Dimension | Question it answers | In the model | On the board | Real example |
|---|---|---|---|---|---|---|
| 1 | Lab on the hill | Innovation | Does a medicine exist for it? | Gate, 55% to 95% | New medicines at Lab 2 and Lab 4 | Gavi's pneumococcal Advance Market Commitment: US$1.5 billion, price capped at US$3.50 a dose |
| 2 | Trial ward | Evidence | How much good does it really do? | Healthy years per treatment, 0.30 to 1.00 | Each patient counts for more health | RECOVERY and dexamethasone: about £940 per life-year gained in the UK |
| 3 | Gatehouse | Quality and safety | Is it genuine and safe? | Gate, 80% to 99% | Patient histories are flagged on the slip | WHO Programme for International Drug Monitoring, 1968; over 35 million reports |
| 4 | Committee house | Value for money | Is it on the town's list? | Gate, 60% to 97% | Opens the committee room | NICE threshold, £25,000 to £35,000 per QALY from April 2026 |
| 5 | Insurance hall | Sustainable financing | Can someone pay for it? | Gate, 50% to 97% | More patients in each shift | Indonesia's JKN, run by BPJS Kesehatan, and its national formulary |
| 6 | Generics works | Affordable prices | Is the price fair? | Up to 60% saved on each pack, as coins | More coins from each patient | Indonesia's e-Catalogue tenders, and the worry that some prices were too low to deliver |
| 7 | Depot and cold chain | Reliable supply | Is it on the shelf today? | Gate, 60% to 98% | Fewer empty crates blocking the shelf | The MDS-3 supply cycle |
| 8 | Apotek on the square | Responsible use | Is it taken the right way? | Gate, 63% to 90% | More moves in each shift | England's New Medicine Service: adherence 74% against 63% |

The Apotek starts at 63% and reaches 74% within a few levels on purpose. Those are the New Medicine Service's two figures.

**Why these eight.** Six are gates on one road, so the player can see where neighbours fall off. One (Trial ward) is the size of the benefit and one (Generics works) is the cost. Together they are the two halves of every cost-effectiveness ratio.

**What is left out, and could become later content.** The ISPOR value flower names twelve elements of value. The game uses healthy years, costs and adherence directly, and touches severity, equity, the value of knowing and scientific spillovers in committee cases. Productivity, insurance value, fear of contagion, real option value and the value of hope are not in yet. Each would make a committee case.

### Committee cases

Nine cases, one after each shift once the Committee house is built. Each has town-sized numbers, a debrief that compares the options as coins per healthy year, and one sourced paragraph from the real world. Two are dilemmas with no right answer.

| Case | Method it teaches | Real anchor |
|---|---|---|
| Two statins, one budget | Cost-minimisation | National formulary and e-Catalogue |
| Which new medicine? | ICER against a threshold | NICE threshold |
| An old drug, a new question | Value of evidence | RECOVERY |
| A phone call from the pharmacist | Adherence, a dominant option | New Medicine Service |
| The lowest bid (dilemma) | Price against reliable supply | e-Catalogue tenders |
| An antibiotic nobody should use | Delinked payment | NHS antimicrobial subscription |
| A promise to buy | Pull incentive | Gavi AMC |
| Many a little, or a few a lot (dilemma) | Equity and severity | ISPOR value flower |
| Three odd rashes | Pharmacovigilance | WHO drug monitoring programme |

### Sources

Figures marked "read" were checked on the page itself in December 2026. The rest are well known but still need reading at source. The same list is in the game under the heroine's tab.

- Read: WHO access framework (WHO EMRO). MDS-3 (Management Sciences for Health, 2012). Lakdawalla et al. 2018, Value in Health 21(2):131-139. NICE threshold change (NICE, 2025). Wasir et al. 2019, PLoS ONE 14(11):e0225626. Elliott et al. 2017, PharmacoEconomics 35:1237-1255. Águas et al. 2021, Nature Communications 12:915. Gavi pneumococcal AMC. NHS England antimicrobial subscription (2023). WHO Programme for International Drug Monitoring.
- To check: Tanahashi 1978, Bull WHO 56(2):295-303. WHO 2017 on substandard and falsified products. The over-the-counter guidance behind the eight medicines, which a pharmacist should read line by line before anyone else plays.

## 4. The loop

1. **Counter.** A shift is a set number of moves and a queue of patients. Two patients stand at the counter at once. Matching their medicine fills their prescription. Four in a row makes a strip that clears a line; five makes a jar that clears a whole medicine. The shift pays coins and healthy years.
2. **Committee.** After each shift the committee brings one case.
3. **Town.** Coins go into the weakest stop on the road. The upgrade changes the next shift.

The shift's closing sheet names the bottleneck in the player's own play. If moves ran out, it points at the Apotek. If patients ran out, it points at the Insurance hall.

Three practice levels open with town rank. **Names**: patients ask for a medicine. **Symptoms**: they describe how they feel and she chooses from three. **History**: some patients ask for the wrong thing, and their history (an ulcer, late pregnancy, aspirin-sensitive asthma) changes the answer. Without the Gatehouse she has to ask about history herself. With it, the register flags it.

## 5. Architecture

Plain ES modules, no build step, no dependencies. It runs from any static host and installs as a PWA.

```
index.html              shell: top bar, four screens, tab bar
manifest.webmanifest    install metadata
sw.js                   offline cache, network first
styles/app.css          tokens and every component
src/main.js             boot, navigation, the town clock
src/core/store.js       the one saved state and the actions that change it
src/sim/town.js         the cascade, costs, best buy, what pillars do to a shift
src/sim/match3.js       match-3 rules on a plain grid
src/content/            pillars, medicines, cases, outfits, sources
src/screens/            town, counter, committee, ocha
src/ui/                 dom helpers, icons, avatar
tests/sim.test.mjs      11 tests on the two sim modules and the content wiring
```

Three rules hold it together.

- **The sims are pure.** `sim/town.js` and `sim/match3.js` never touch the page or the clock, so balance can be tuned and tested in Node. One test plays the town greedily and checks that half the neighbours are treated in a sensible number of days.
- **Content is data.** A new pillar, medicine, case or outfit is a new row in `src/content/`. Every real-world claim carries a source id, and a test fails if the id is missing.
- **One store.** Screens read the state, call an action, and redraw when the store says something changed. The save has a version number so later drafts can migrate it.

`src/ui/avatar.js` is the single slot for the heroine. When the rendered character is ready it replaces the placeholder there and nowhere else.

**Balance in one paragraph.** A town day is one minute. A gate at level L passes `g0 + (g1 - g0) × (1 - 0.8^L)`. A level costs `base × 1.5^L`. Coins a day are `5 + treated × 0.25 × (1 + 3.5 × saving)`. Time away earns up to 240 town days.

## 6. Interface

**Direction.** A hill town in morning mist, built from the palette draft 0.1 already had: forest ink, indigo for action, dew for paper and the road, water for sky. The display face is Bricolage Grotesque. The body face is Atkinson Hyperlegible, a face designed for legibility, which suits medicine labels.

**Four tabs.**

- **Town.** The sentence, the 100 dots coloured by where each neighbour was lost, the road map with capsules travelling and fading at the stop that fails them, then the investment list with a price per healthy year on every row. Tapping a building opens a sheet with the idea, the effect at the counter, and the real example with its source.
- **Counter.** Prescription slips with a perforated top edge and a green "Dispensed" stamp. The shelf below. Moves left, top right.
- **Committee.** An agenda paper, then a debrief with one bar per option where a shorter bar is a cheaper healthy year, then the minutes of every past case.
- **Her tab.** The wardrobe, a notebook of every medicine dispensed and every history lesson met, and the reading list.

**Things I would test with her first.** Whether the cascade sentence lands without the intro. Whether two patients at once feels generous or busy. Whether the price per healthy year reads as helpful or as homework.

## 7. Parked, and what comes next

- **The morning run** is not in 0.2. If it returns, I would make it a delivery round along the same road, where the gates are stock decisions and not text to read.
- **Sound and haptics** are absent. They are in the asset list.
- **Pharmacist review** of every medicine line and history lesson.
- **Indonesian language** and a decision on setting, since the cases already lean on Indonesian examples.
- **The remaining value-flower petals** as committee cases.
- **Fonts** load from Google Fonts. For true offline play they need to ship with the app.

## 8. UI asset map

Everything on screen today is drawn by code as a placeholder. This is the full list of what the interface needs as real art. Priority A is what a first public build needs. B makes it feel finished. C is polish.

**Format rules.** Flat illustration as SVG where it stays under about 20 KB, otherwise WebP at twice the display size. Character renders as transparent WebP. One file per state, named by its id below. Everything must read on the paper colour `#F6F4EF` and on the forest colour `#33393B`.

### Brand and shell

| ID | Asset | Count | Size and format | Used | Now | Pri |
|---|---|---|---|---|---|---|
| BR-01 | App icon | 1 master | 1024 px, exported 192, 512, maskable 512, PNG | Home screen, tab | Code-drawn capsule | A |
| BR-02 | Wordmark "Cornelieur Rx" | 1 | SVG | Top bar, splash | Live text | B |
| BR-03 | Splash and loading art | 1 | 1284 × 2778 WebP | Launch | None | B |
| BR-04 | Fonts shipped with the app | 2 families | WOFF2 | Everywhere | Google Fonts link | A |
| BR-05 | Share image | 1 | 1200 × 630 JPG | Link previews | None | C |

### Icons (24 px grid, 1.8 px stroke, SVG)

| ID | Asset | Count | Now | Pri |
|---|---|---|---|---|
| IC-01 | Tab icons: town, counter, committee, her tab | 4, each with an active state | Line placeholders | A |
| IC-02 | Currency: coin, healthy year | 2 | Flat placeholders | A |
| IC-03 | Pillar emblems: flask, clipboard, shield, scales, umbrella, factory, snowflake, cross | 8 | Line placeholders | A |
| IC-04 | Marks: moves, lock, flag, best-buy star, info, close, sound on and off | 8 | Partly present | B |

### Town

| ID | Asset | Count | Size and format | Now | Pri |
|---|---|---|---|---|---|
| TW-01 | Map background: sky, three hill layers, the road | 1, layered | 720 × 900 SVG or WebP | Code-drawn | A |
| TW-02 | Buildings, one per pillar, at four sizes (plot, small, medium, grand) | 8 × 4 = 32 | 160 px square, SVG or WebP | Code-drawn boxes with roofs | A |
| TW-03 | Homes at the end of the road | 1 | 120 px SVG | Code-drawn | B |
| TW-04 | Travelling capsule, and a puff where one is lost | 2 | 24 px SVG | Circles | B |
| TW-05 | "Most lost here" ring and best-buy badge | 2 | SVG | Code-drawn | B |
| TW-06 | Rank emblems: Hamlet, Village, Market town, Township, Healthy city | 5 | 96 px SVG | Text only | B |
| TW-07 | Dressing for the map: trees, mist bands, birds, a river | 6 to 10 | SVG | None | C |
| TW-08 | Upgrade moment: scaffolding or sparkle over a building | 1 short loop | Sprite sheet or CSS | None | C |

### Counter

| ID | Asset | Count | Size and format | Now | Pri |
|---|---|---|---|---|---|
| CT-01 | Medicine tiles: paracetamol, ibuprofen, omeprazole, cetirizine, rehydration salts, emollient, salbutamol, clotrimazole | 8 | 128 px, SVG or WebP | Canvas shapes with a letter | A |
| CT-02 | Special overlays: row strip, column strip, jar | 3 | 128 px | Canvas arrows and a star | A |
| CT-03 | Empty crate | 1, plus a break frame | 128 px | Canvas box | A |
| CT-04 | Shelf frame and cell background | 1 nine-slice | SVG | Flat fill | B |
| CT-05 | Prescription slip paper, "Rx" mark, "Dispensed" stamp, history flag | 4 | SVG | CSS | B |
| CT-06 | Patient portraits | 15, to match the name list | 96 px busts, WebP | Names only | B |
| CT-07 | Match burst, strip sweep, jar flash | 3 short loops | Sprite sheets | Fade only | C |
| CT-08 | The same medicines as small chips | 8 | 24 px SVG | Code-drawn | A, comes free with CT-01 |

### Committee

| ID | Asset | Count | Size and format | Now | Pri |
|---|---|---|---|---|---|
| CM-01 | Agenda paper and header band | 1 | CSS or SVG | CSS | B |
| CM-02 | Spot illustration for each case | 9 | 320 × 180 SVG | None | B |
| CM-03 | Verdict stamps: well judged, worth another look, fair choice | 3 | SVG | Text | C |
| CM-04 | Locked and waiting room illustration | 2 | 240 px SVG | Scales icon | C |

### The heroine and wardrobe

These come from the 3D pipeline as renders. One set per outfit keeps the wardrobe honest.

| ID | Asset | Count | Size and format | Now | Pri |
|---|---|---|---|---|---|
| AV-01 | Full body, standing, per outfit | 8 outfits | 600 × 1100 transparent WebP | Code-drawn doll | A |
| AV-02 | Counter bust per outfit, in three moods: idle, pleased, thinking | 8 × 3 = 24 | 400 × 440 transparent WebP | Doll with three mouths | A |
| AV-03 | Wardrobe thumbnail per outfit | 8 | 240 × 300 WebP | Doll | A, cropped from AV-01 |
| AV-04 | Blink and small idle motion | 1 loop per bust | 3 to 5 frames | None | C |
| AV-05 | Hairstyles as a second wardrobe row | 4 or 5 | Same as AV-01 | Not in the game yet | C |

### First run and empty states

| ID | Asset | Count | Size and format | Now | Pri |
|---|---|---|---|---|---|
| OB-01 | Welcome illustrations for the three steps | 3 | 320 × 200 SVG | Numbers in circles | B |
| OB-02 | Empty notebook, no patients waiting | 2 | 200 px SVG | Text | C |

### Sound and touch

| ID | Asset | Count | Format | Now | Pri |
|---|---|---|---|---|---|
| SD-01 | Tile sounds: pick, swap, match, cascade steps, strip, jar, crate | 9 | OGG and M4A, under 30 KB each | None | B |
| SD-02 | Interface sounds: stamp, coin, upgrade, rank up, committee gavel, wrong choice | 6 | Same | None | B |
| SD-03 | Ambience: morning town loop | 1 | 60 s loop | None | C |
| SD-04 | Haptic patterns: match, stamp, upgrade | 3 | Vibration timings in code | None | C |

**Count for a first public build (priority A):** 1 icon, 2 font families, 14 icons, 1 map background, 32 buildings, 12 counter pieces and 40 character renders. The buildings and the character renders are the two large jobs.
