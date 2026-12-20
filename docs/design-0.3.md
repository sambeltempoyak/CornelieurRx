# Cornelieur Rx, draft 0.3: her campus, her choices

Draft 0.3 drops the road of draft 0.2. Ocha builds her own university and pharmacy campus, in whatever order she likes. Every investment pays twice: once at the match-3 counter, and once on the campus, where a building visibly grows. Every one of the 40 stages is a real chapter of the pharmaceutical economy, with a source.

## 1. Why the road went

Draft 0.2 modelled a treatment cascade: of 100 neighbours, how many get well, with a share lost at each of eight stops. It was tidy, and it was wrong for this game in three ways.

1. **It played the game for her.** A cascade has one right answer at every moment, the weakest stop. The game even painted a "Best buy" star on it. Choosing was reduced to obeying.
2. **The stops were not the industry's investment points.** "Insurance hall" and "Committee house" are things a health system does, not things a pharmacist-founder builds and owns. A player cannot invest in national insurance.
3. **The match-3 used single medicines as tiles.** Paracetamol, ibuprofen and so on as colours capped the shelf at a few medicines, and taught brand recognition, not pharmacology.

## 2. The idea of 0.3

**A campus, eight buildings, five stages each, free order.** There is no best buy, no bottleneck marker, no ranking of buildings. Each building changes a different thing at the counter, so the choice is about what kind of shift she wants next, not about a hidden optimum.

**Two rewards for every stage.**

- *The counter.* Each stage changes the match-3 in one concrete way: new medicines and formulary classes, more patients, more moves, fewer blocked tiles, higher prices, worldwide big-batch orders. The text on each card is computed from the same function the shift uses, so the promise and the effect never drift apart.
- *The campus.* Each stage redraws the building. R&D starts as a wooden hut beside raised herb beds, and ends as a university lab with a great glasshouse, with the garden still around it.

**One real example per stage.** The ladder inside each building runs from a humble, often Indonesian, beginning to a global institution. Tapping a building shows all five, with sources.

## 3. The eight buildings

The eight follow the pharmaceutical value chain as the industry and health economists describe it: discovery, clinical development, regulation, manufacturing, distribution, market access (pricing, reimbursement and HTA), the workforce that runs it, and dispensing. Financing (insurance) is folded into market access, because it is the payer's decision a manufacturer meets.

| Building | Dimension | At the counter, per stage | Stage 1 → stage 5, real examples |
|---|---|---|---|
| Herbal garden & R&D | Discovery | New medicines (tier = stage) and new ATC classes: M at 1, D at 2, P at 3, B at 4, H at 5 | Tawangmangu jamu garden and Hortus Medicus (2013) → artemisinin, Tu Youyou → aspirin from willow bark, Bayer 1897 → DNDi's fexinidazole → Kew's Jodrell Laboratory |
| Clinical research hospital | Clinical evidence | Healthy years per patient ×1.5 per stage; proven medicines +8% coins per stage | Lind's scurvy trial, 1747 → MRC streptomycin trial, 1948 → RECOVERY and dexamethasone → Cochrane, 1993 → WHO Solidarity trial |
| Quality control lab | Regulation & quality | Quarantined batches on the shelf: 5 → 0 | The pharmacopoeia (USP 1820, Farmakope Indonesia) → Indonesia's 2022 syrup crisis (DEG/EG, over 300 cases, over half fatal) → WHO drug monitoring, 1968 → Kefauver-Harris after thalidomide, 1962 → WHO prequalification |
| Production plant | Manufacturing & scale | Big-batch orders, filled with spare tiles across shifts: 24 tiles for 140 coins → 84 tiles for 2,400 | Compounding (puyer) → Bandung quinine factory, 1896 → Cipla's US$350-a-year HIV triple therapy, 2001 → Bio Farma, 153 countries → Serum Institute of India |
| Cold chain & logistics hub | Supply chain | Moves per shift: 15 → 30 | MDS-3 supply cycle → Project Last Mile → 2–8 °C cold chain and vial monitors → Zipline in Rwanda, 2016 → UNICEF's Copenhagen warehouse |
| Health economics institute | Pricing & reimbursement (HTA) | Prescription prices ×1.3 per stage; opens the committee room | WHO Essential Medicines List, 1977 → NICE threshold → Thailand's HITAP, 2007 → Indonesia's JKN, Fornas and e-Catalogue → Gavi's pneumococcal AMC |
| School of pharmacy | Workforce & knowledge | A third patient at the counter from stage 2; doses per prescription 8 → 4 | Pharmaceutical Society, 1841 → Philadelphia College of Pharmacy, 1821 → UCSF Ninth Floor Project → FIP, 1912 → the School of Pharmacy joining UCL, 2012 |
| Teaching pharmacy | Access & responsible use | Patients per shift 3 → 8; coins earned while away | Jamu gendong → Kimia Farma from nationalised colonial firms, 1957 → England's New Medicine Service → posyandu → JKN at the counter |

The Indonesian thread is deliberate: jamu, cinchona and quinine in Bandung, Kimia Farma's colonial genealogy, BPOM and the syrup crisis, Bio Farma, JKN. Each is set beside a global counterpart, so the campus tells a story from a plantation colony's herb garden to a public, global pharmacy.

**Sources.** Every stage points at an entry in `src/content/sources.js`. 14 of the 38 sources behind the stages were read on the source page in December 2026 (marked "Read" in the game's reading list). The rest are well known and written from memory; they are marked "To check".

## 4. The match-3 in 0.3

- **Tiles are formulary classes.** Ten WHO ATC main groups, each with a colour, a shape and its ATC letter: A digestion & metabolism, B blood, C heart & circulation, D skin, H hormones, J anti-infectives, M muscles & joints, N nervous system & pain, P antiparasitics, R breathing & allergy. Five classes are on the shelf in a shift.
- **Patients ask for real medicines.** 54 medicines from the WHO essential medicines tradition, spread over the classes, unlocked by the R&D stage. Newer medicines turn up more often and pay more.
- **Three ways a prescription reads**, opened by campus rank: *Labelled* shows the class colour on the slip; *Formulary* shows only the medicine, and she picks its class; *Indication* gives only what it is for, and she picks the medicine.
- **Big-batch orders** sit above the desk. Spare tiles of the ordered class flow into the order instead of being wasted, across as many shifts as it takes.
- **Kept from 0.2:** strips from four in a row, jars from five, crates (now "quarantined batches"), hints after seven seconds, no timer, nothing to lose, the committee room and the wardrobe.

## 4b. Jog and focus (0.3.1)

- **Jog** is an endless runner in the spirit of the browser's offline dinosaur. Ocha jogs past her own campus (the skyline grows with the buildings). Tap or Space to jump over cones, puddles, benches, a cat, crates and scooters; pick up coins (3 each). Bumping into something ends the run; everything collected is kept.
- **Focus** (0 to 100) is Ocha's own health. A jog adds focus, more the longer she runs (about +23 for a minute). Each shift costs 10, and it fades slowly with time.
- **Focus changes the counter.** Sharp (70+): hints after 2.5 s, two shelf refreshes, +2 moves. Steady (40+): normal hints, one refresh. Tired (20+): no hints, −2 moves, +1 quarantined batch. Drained: no hints, −4 moves, +2 batches, and a "Go for a jog" button.
- **Offline.** When the device loses its connection, the game offers a jog, as the browser does with its dinosaur.

## 5. What changed in the code

- `src/content/pillars.js`: eight buildings, each with five `stages` of `{ name, look, real }`.
- `src/content/formulary.js` (new, replaces `medicines.js`): ATC classes and 54 medicines.
- `src/sim/campus.js` (new, replaces `town.js`): `effects(levels)` is the one place the campus changes the counter; `counterChange()` writes the card text from it.
- `src/ui/campus-art.js` (new): an isometric campus drawn from blocks, 40 stage drawings, all placeholders for real art.
- `src/screens/campus.js` (new, replaces `town.js`): the campus, the building cards, the five-stage ladder sheet.
- `src/screens/counter.js`: class tiles, three prescription modes, orders, two or three patients at once.
- Save key moved to `crx-save-03`, so a 0.2 save does not break 0.3.
- Tests: 12, covering the stage ladder, that every stage changes the counter, costs, class coverage and the match-3 rules.

## 6. Open questions

1. **Pharmacist review.** Every medicine line (`reviewed:false`) and its ATC class need a pharmacist's eye.
2. **Indonesian classes.** Fornas sorts medicines by therapeutic class, not ATC. ATC was chosen because it is international and letter-coded; switching to Fornas classes is a content change only.
3. **Where the campus is.** It reads as Java now (jamu, Bandung). If she should build in Sumba or elsewhere, the stage-1 examples can follow.
4. **Healthy years.** They are now an impact score only, not spent and not a rank. Should they unlock something (wardrobe, a campus festival)?
5. **Balance.** A full campus costs about 40,000 coins. A mid-game shift earns 200 to 600. This has not been play-tested by a person.
6. **History mode** (the patient's history changes the answer) was dropped with the old medicine list. It can return inside the Indication mode.

## 7. UI asset map, 0.3

Priority A is needed for a first public build, B makes it feel finished, C is polish. Format: flat illustration, SVG under about 20 KB or WebP at twice display size, transparent background, readable on paper `#F6F4EF`.

### Campus (new in 0.3; replaces the town map)

| ID | Asset | Count | Notes | Pri |
|---|---|---|---|---|
| CP-01 | Campus ground: paving, the 3 × 3 grid of plots, the edge | 1 | Isometric, 30° | A |
| CP-02 | The quad in the middle: fountain, paths, four trees | 1 | Could later hold Ocha, idle | B |
| CP-03 | Empty plot with a coloured stake sign, per building | 8 (or 1 tinted) | Shows what can be built there | A |
| CP-04 | **Building stages**: 8 buildings × 5 stages | 40 | Each brief is the stage's `look` line in `pillars.js`. Same footprint, same camera, same light. Must read at 64 px (card thumbnail) and 120 px (sheet) | A |
| CP-05 | Construction moment: scaffold and dust puff | 1 animated (6–8 frames) | Plays when a stage is bought | B |
| CP-06 | Life on campus: students, a gardener, vans, drones | 6–10 small sprites | Appear as stages unlock | C |
| CP-07 | Day and night tint, rain | 2 overlays | Calm loop | C |
| CP-08 | Plot labels with five stage pips | 1 style | Now live text | B |

### Counter

| ID | Asset | Count | Notes | Pri |
|---|---|---|---|---|
| CT-01 | **Class tiles**, one per ATC group, with its letter | 10 | Shape and colour both carry meaning (colour-blind safe) | A |
| CT-02 | Special tiles: strip (horizontal, vertical), jar, for each class | 10 × 3, or 3 overlays | Overlays are cheaper | A |
| CT-03 | Quarantined batch (blocker) and its break | 1 + 4 frames | Now a brown crate | A |
| CT-04 | Clear burst and drop dust | 2 effects | | B |
| CT-05 | Prescription slip: paper, torn top, Rx mark, done stamp | 1 set | | A |
| CT-06 | Big-batch order card: crate stack, progress bar, buyer badge per plant stage | 1 card + 5 badges | Buyers: district, province, national programme, regional pool, worldwide | A |
| CT-07 | Patient portraits | 12–18 | Diverse, Indonesian-first; neutral and happy | B |
| CT-08 | Ocha behind the counter, three moods | 3 renders per outfit | From the 3D pipeline | A |
| JG-01 | Jogging Ocha: run cycle and jump, per outfit | 6–8 frames + 1 | From the 3D pipeline or a 2D sprite sheet | A |
| JG-02 | Path obstacles: cone, puddle, bench, cat, crate, scooter | 6 | | A |
| JG-03 | Jog backdrop: sky, hills, campus skyline layers | 3 layers | Parallax | B |
| JG-04 | Focus icon and meter, four band colours | 1 + 4 | | A |
| CT-09 | Prescription-mode chips: Labelled, Formulary, Indication | 3 icons | | B |

### Committee, her room, shell

| ID | Asset | Count | Notes | Pri |
|---|---|---|---|---|
| CM-01 | Committee room backdrop and agenda card | 1 + 1 | Now plain card | B |
| CM-02 | Cost-per-healthy-year bars | 1 style | Now CSS | C |
| OC-01 | Wardrobe renders, full body, per outfit | 8 | From the 3D pipeline | A |
| OC-02 | Formulary notebook page and class tabs | 1 + 10 | | B |
| SH-01 | App icon set, splash, wordmark | 1 set | | A |
| SH-02 | Tab icons: campus, counter, committee, her room | 4 × 2 states | | A |
| SH-03 | Building emblems for cards and toasts | 8 | | B |
| SH-04 | Fonts shipped with the app (Bricolage Grotesque, Atkinson Hyperlegible) | 2 families | For offline play | A |
| SH-05 | Sounds: swap, clear, order shipped, building rises | 4–6 | | B |
