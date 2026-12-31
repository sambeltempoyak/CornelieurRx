# The economy (since v0.18.0; the pace since v1.0.1; her late pay since v1.6.0)

Three things are counted, and each has one job.

| Reading | In the save | Comes from | Is for |
| --- | --- | --- | --- |
| **Foundation** | `coins` | the orders, the day's other prescriptions, her buildings, gifts, puzzle boards | buildings |
| **Her purse** | `purse` | her part of each order, fees, a salary, puzzle boards, coins on a jog | clothes, hair, the tailor |
| **Popularity** | `known` | buildings, orders, answers to dilemmas; it never goes down | titles |

The round is closed: an order pays both purses, the Foundation builds, a building pays the Foundation and adds to her
salary and her name, her name and the right buildings bring a title, a title adds to her salary. No money moves by hand
between the two purses.

**Why a foundation.** The town is built with money that has no owners. That is how some of the largest medicine money in
the world is held: the Wellcome Trust was left a whole medicine company, and the Novo Nordisk Foundation still controls one.
"Trust" would have been confused with the measure of that name in Medical Affairs.

All numbers are in `src/sim/economy.js`; clothes in `src/content/outfits.js`; titles in `src/content/titles.js`.
`node tools/journey.mjs` plays the whole way with four kinds of player.

## What was wrong before (v0.17.1)

- One purse paid for a vaccine plant and a gym set, so clothes had to be priced like vaccine plants: £1,300 for the first
  gym set, £330 million for the last evening dress.
- Pay was worked out backwards from the price of the next building (always a third of it), so a neighbour's single pack
  could pay £222 on the first day.
- 120 buildings cost £66.5 billion and brought in nothing.
- Titles only counted buildings.
- A coin on a jog was worth £3 on the first day and £17 million at the end.

## Orders

| Buildings | Usual client | One order | Her part | Real size to compare |
| --- | --- | --- | --- | --- |
| 0 to 7 | a person | £11 to £48 | £7 to £12 | one pack and the work of dispensing it |
| 8 to 29 | clinic, pharmacy | £150 to £2,000 | £17 to £100 | some months of one medicine for one pharmacy |
| 30 to 59 | hospital, city | £2,000 to £100,000 | £100 to £160 | up to a few years of one medicine for one hospital |
| 60 to 94 | national body | £100,000 to £10 million | £160 to £280 | one medicine for a whole country |
| 95 to 120 | world organisation | £10 million to £400 million | £280 to £440 | UNICEF bought supplies for 5.7 billion dollars in 2025 |

Her part (`herPart`) is two thirds of the first £15, which is her work, and a twentieth of the rest until that makes £100,
at an order of about £1,800. From there it grows with a small root of the order (`HERS.root`, 0.12): about 320 times the order
doubles her part. £15 leaves her £10, £500 leaves her £34, £2,000 leaves £101, £100,000 leaves £162, £10 million £281 and
£400 million £438. Her share shrinks all the way, from two thirds to 0.0005%, and her part never stands still.

The comparisons for a pharmacy and a hospital are a rough division: what England spends on medicines (£22.2 billion in 2025, half of it
in hospitals), over about 10,400 pharmacies or 200 hospital trusts, over a stock of one or two thousand medicines.

A large order comes once in a while among the usual ones, and small ones never quite stop (`whoComes`). On a bulk day
nobody comes for one box. `REST_OF_DAY` (£600) is the rest of the day's prescriptions, after the counter's own costs.

## What a building brings

A shift is one day at the counter. For a building it stands for half a year, because the town's clock is quick. At closing
time each building gives the Foundation a share of its price (`YIELD`), after wages, power and upkeep, gives her £5 more
salary, and adds to her popularity (`HEARD` by level, `SEEN` by part of her work).

| Part | A shift | A year | How it earns |
| --- | --- | --- | --- |
| Commercial | 6% | 12% | buys a little below the price it is paid |
| CMC (making) | 5.75% | 11.5% | paid for every batch, its own and other people's |
| Supply | 5.25% | 10.5% | a small share for storing and carrying |
| R&D | 4.5% | 9% | a share of every sale of what was discovered here |
| Regulatory | 4.25% | 8.5% | a fee for every application and inspection |
| Clinical | 3.75% | 7.5% | companies pay for the trials of their medicines |
| Medical Affairs | 3.25% | 6.5% | paid by the consultation |
| L&D | 3% | 6% | students and employers pay for courses |

Until v1.0.0 a shift stood for a season (1.8% to 3.8% a shift). The game then asked for too many shifts between two
buildings, so since v1.0.1 a shift brings the Foundation about a third more: 1.25 to 1.4 times from eight buildings on,
about 1.1 in the very first shifts, which live on prescriptions. Orders and `REST_OF_DAY` were left as they are, because
they have real sizes behind them. `tests/economy.test.mjs` keeps the old shares (`V100`) and holds the rise to that range:
more, and never twice as much.

## What a puzzle board brings

A board cleared in the puzzle room is a sponsored one, as a sponsored walk is: friends of the Foundation give for it. The
gift is a share of an ordinary day (`boardGift`) that follows the thinking a board asks for: a sixth of a day for each minute
(`src/sim/puzzle-pay.js`), from 0.58 for an easy fillomino over 1 for a medium tatami to 2.17 for a hard sudoku. A well-played
shift brings about 1.3 such days in three minutes. See `docs/minigames.md`.

What earns least is seen most: patients and students talk about her, a factory does not. So there is no single best way to
build, and the four players in `tools/journey.mjs` end within a tenth of each other.

The building sheet shows how the part earns, with one real case and its source (`src/content/earns.js`).

## Her own purse

| | Pays | Real example |
| --- | --- | --- |
| Her part of an order | £7 to about £440 | pay grows far more slowly than what is run: see "The late game" |
| A cleared puzzle board | a share of her ordinary shift: 0.58 for an easy fillomino, 1 for a medium tatami, 2.17 for a hard sudoku (`boardFee`) | a fee for her time, by the measure the Foundation's gift has |
| "Which class?" answered right the first time | £14 | England pays a pharmacist £14 for a talk about a new medicine |
| The condition slip answered right | £17 | England pays £17 for treating a common illness |
| A dilemma in the town, whatever she answers | £28, £83, £165, £325 by reach | public members of a research panel get £27.50 an hour, £82.50 for half a day, £165 for a day; a meeting of the Commission on Human Medicines pays £325 |
| Salary at each shift close | £5 a building, £10 a title | £840 at the very end, about £190,000 a year: the middle of what the heads of the 100 largest UK charities earn |
| Quick hands, flair | a small share of her day | |
| A coin on the jog | 50p | the NHS had its own 50p coin in 2023 |

Gifts from regular clients go to the Foundation: NHS staff may not take cash themselves, a charity may.

## Her popularity

The game calls it popularity; in the save it is `known`, everyone who has heard of her. `known` starts at nothing. A neighbour tells the family (5 people), one pack in ten makes a friend, and at closing time every
building adds the people who hear of her through it. A dilemma answered well is talked about as much as a whole shift, a fair
answer three quarters as much, another one a third: people argue about it, and nobody is punished. The ceiling is
everybody alive, 8.3 billion in the middle of 2026 (`WORLD`; [United Nations, World Population Prospects 2024](https://population.un.org/wpp/)).
Up to 7 billion (`FAMOUS`, what the last title asks for) her name travels freely. Beyond it only those who had not heard of her count
(`newToHer`), so a shift of the finished town, about 269 million people, adds about 42 million at first and less each time; the number comes near
everybody and never passes it. Every page shows what is really added.

A title asks for popularity and for the parts of her work that would earn it in the real world. `at` is only its
place on the shelf.

Her journal (Record, `src/screens/record.js`) and the books say what the number looks like: followers on Instagram, worked
out from it (`followers` in `src/sim/popularity.js`: about one in six of a village, one in twenty of the world), and what her
own ladders already count level by level: patients, students sponsored and trained, medicines of her own, patients in
trials, countries that approve her medicines, doses a year (`REACHED`, checked against the ladders' texts by
`tests/games.test.mjs`).

## What things cost

- **Buildings**: the 120 researched prices, unchanged (`LADDER`, sources beside each building). Each was read again against the
  real case it names; four texts were corrected. What was missing was not a price but what it costs to run a building and what
  it earns, which is now the share above.
- **Clothes**: gym sets £95 to £190, casual £210 to £390, smart £520 to £920, designer £2,400 to £8,800, evening £16,000 to
  £36,000, the couture of Hygieia £48,000 to £130,000; hair £55 to £95; the tailor's new colour from £8 to £26,000: a share of the
  outfit's price that grows from 7% at £70 to 20% from £1,000 (`tailorFee`), and £35 for the dress she arrived in. A couture dress has three colours, and its second cloth costs half of that, its shoes a quarter. The whole wardrobe is about £801,000 and passes through her purse once.

## The way through

A careful player with well-played shifts owns all 120 buildings after about 210 shifts (ten and a half hours at three
minutes each) and holds all 24 titles by then. By then she has earned about £325,000: what two gowns of Hygieia and ten
other outfits cost (Ejak's measure, 30 December 2026). Someone who buys every piece and every jewel, cheapest first, has
the kebaya at about shift 175 and the champagne gown at about 196, and after the last building the crimson one at about
218, the ivory one 249, the black crystal one 283, the burning one 319 and the ocean gown, the dearest thing in the game,
at about 356: something to go on for when the town stands (`tools/journey.mjs` counts the jewels since v1.6.0, never the
tailor). With two medium boards after every three shifts the town takes about 130 shifts and 86 boards, and the ocean
gown comes at about 216. Until v1.0.0 the town took about 270 shifts. To make the town quicker or slower, turn `YIELD`;
`HEARD` follows it, so that titles keep step with buildings. To bring the gowns sooner or later, turn `HERS.root`.

| Buildings | After shift | One order | The Foundation a shift | Her a shift | Popularity |
| --- | --- | --- | --- | --- | --- |
| 5 | 8 | £44 | £1,500 | £82 | 1,700 |
| 12 | 21 | £220 | £4,200 | £230 | 10,000 |
| 20 | 36 | £690 | £12,300 | £410 | 59,000 |
| 30 | 53 | £2,200 | £41,000 | £820 | 530,000 |
| 60 | 105 | £111,000 | £2 million | £1,460 | 73 million |
| 95 | 166 | £12 million | £203 million | £2,400 | 1.6 billion |
| 119 | 207 | £340 million | £4.8 billion | £3,520 | 7.24 billion |

First gym set after 4 shifts, first smart outfit after 25, first designer piece after 40 (with the jewels bought too, about 50), first evening dress after about 126, the kebaya after about 175, the ocean gown, the last of all, after about 356.

## The late game (v1.6.0, 30 December 2026)

Until v1.5.1 her part of an order stopped at £100. She reached that at about 30 buildings, and from there a shift left her
£800 to £1,560 whatever she ran, while the Foundation's shift grew 117,000 times and her clothes 140 times. The whole
wardrobe (£801,000, and £36,000 of jewels) stood against £209,000 earned while the town was built, so the ocean gown came
at about shift 630, three times the journey. Puzzle boards paid only the Foundation, which widened the gap for whoever
played them.

Two rules were changed and no price: her part grows with a small root of a large order, and a board pays her a fee.
The first 42 shifts are exactly as before. The root was first set at a quarter (v1.6.0, some minutes live): every gown
came by ten shifts after the last building. Ejak then gave the measure that holds since v1.6.1: with her 120th building
she can afford two gowns of Hygieia and ten other outfits, about £325,000 earned by then, which is a root of 0.12. At the
end she earns about £3,500 a shift, about £790,000 a year if a shift is a working day: four times the head of a large
charity (£192,000), half the base salary of the head of GSK (£1.4 million in 2025). A further gown is then 30 to 37
shifts away.

No save changed: both rules only decide what the next shift or board pays. Nobody was given back pay.

Left as it is: the salary (£5 a building, as much for a corner pharmacy as for a vaccine plant), the tailor (a new colour
for the ocean gown is £26,000, far above any real dyeing), and the Foundation, which has nothing to buy after the last
building.

The next building is never far: the cheapest one is at most three good shifts away for a careful builder (usually two), and
no building keeps any kind of builder waiting longer than six.

At the counter a special piece always waits on the shelf (`keepSpecial` in `src/sim/loop.js`), so there is always a move,
and the light of quick hands grows with the orders (`DIAL.moves`). `node tools/balance.mjs` plays it: a good player needs
about 14 moves a shift where it was 20, and the light goes out in about one shift in a hundred.

## Older games

Opened once by `twoPurses()` in `src/core/store.js`: the whole old balance stays with the Foundation, her purse opens with the pay
of her last three shifts, which is a dress and not a whole wardrobe, and she is as well known as others with as many buildings, at least enough for every title she had.
Clothes she owns stay hers. A sheet tells her about it once. Tests: `tests/saves.test.mjs`, `tests/autosave.test.mjs`.

## Left out, on purpose or for want of a source

- What the medicines in an order cost to buy. The slip shows what the client pays.
- Tax, loans, wages of anybody but her.
- The price of a couture kebaya was not found; the evening dresses follow prices of French couture. Gym sets follow the shops'
  general level, no single price was confirmed.
- London, the Netherlands, the European Union, Wembley and the O2 arena in "more than ..." and the number of hospital trusts and of
  medicines in stock come from general knowledge or a search result, not from a page that was read.

## Sources

Looked up on 23 December 2026.

- Pharmacy fees in England, the £1.1 billion the pharmacies may keep, the £17: [NHS pharmacy contract 2026 to 2027](https://www.gov.uk/government/publications/community-pharmacy-contractual-framework-financial-year-2026-to-2027/community-pharmacy-contractual-framework-financial-year-2026-to-2027); the £14: [Community Pharmacy England](https://cpe.org.uk/our-work/negotiations/cpcf-settlement-2024-25-and-2025-26/)
- Number of pharmacies and prescriptions, from which the £600 comes: [The Pharmaceutical Journal](https://pharmaceutical-journal.com/article/news/highest-increase-in-distance-selling-pharmacies-for-five-years-as-overall-pharmacy-number-falls)
- What hospitals spend on medicines: [NHSBSA, 2025](https://www.nhsbsa.nhs.uk/node/15233); what UNICEF buys: [supply report 2025](https://www.unicef.org/supply/reports/unicef-supply-annual-report-2025)
- What a German pharmacy and wholesaler may add: [Bundesgesundheitsministerium](https://www.bundesgesundheitsministerium.de/arzneimittelpreise)
- Panel fees: [NIHR ARC East of England, 2026](https://arc-eoe.nihr.ac.uk/sites/default/files/documents/ARC%20EoE%20Public%20Contributor%20Reimbursement%20Guide%20June%202026.%20Version%206.pdf); the £325: [public appointments, Commission on Human Medicines](https://apply-for-public-appointment.service.gov.uk/roles/8984)
- Gifts to NHS staff: [NHS England](https://england.nhs.uk/long-read/managing-conflicts-of-interest-in-the-nhs)
- Pay of the heads of GSK and AstraZeneca in 2025: [the Guardian, by inkl](https://www.inkl.com/news/emma-walmsley-s-pay-rose-almost-50-to-15-6m-in-final-year-as-gsk-boss); Wellcome's head of investments: [the Guardian, by inkl](https://inkl.com/news/wellcome-trust-criticised-over-11m-in-payouts-to-senior-investment-team); NHS pay bands 2026 to 2027: [NHS Employers](https://www.nhsemployers.org/articles/pay-scales-202627) (looked up on 30 December 2026)
- Charity pay: [Civil Society](https://civilsociety.co.uk/news/average-ceo-pay-at-uks-largest-charities-rises-to-192000.html)
- Foundations that hold companies: [Wellcome](https://wellcome.org/about-us/history-wellcome), [Novo Nordisk Foundation](https://novonordiskfonden.dk/en/who-we-are/ownership/)
- How each part earns: links in `src/content/earns.js`
- The four corrected building texts: [Sanofi's Modulus](https://www.sanofi.com/en/media-room/press-releases/2024/2024-09-10-15-00-00-2943876) in place of [the plant AstraZeneca gave up](https://pharmaphorum.com/news/astrazeneca-abandons-plan-ps450m-vaccine-plant-uk); [tuition fees](https://www.gov.uk/government/publications/tuition-fees-and-student-support-2026-to-2027-academic-year/changes-to-tuition-fees-2026-to-2027-academic-year-and-2027-to-2028-academic-year); [the Crick Institute](https://www.consultancy.uk/news/amp/12828/the-queen-opens-the-francis-crick-institute-in-london); [the Royal London and Barts](https://pmc.ncbi.nlm.nih.gov/articles/PMC1403271)
- Clothes: an average dress from £69 to £338 by shop, and luxury coats from £2,000 to £6,000 ([Telegraph, 2024](https://uk.style.yahoo.com/why-high-street-clothes-now-165507584.html)); a couture evening dress from $50,000 to $300,000 ([The Fashion Law, 2019](https://www.thefashionlaw.com/haute-couture-by-the-numbers/)), one at [€100,000](https://hypebeast.com/2023/7/balenciaga-couture-52nd-collection-demna-prices-buy-looks); a cut and blow-dry £55 ([Whito, 2026](https://whito.co.uk/hairdressers/uk-haircut-price-index/)); dyeing a simple dress $40 to $100 ([The Pricer](https://www.thepricer.org/how-much-does-it-cost-to-dye-a-dress/))
- How many people: [ONS](https://www.ons.gov.uk/peoplepopulationandcommunity/populationandmigration/populationestimates/bulletins/annualmidyearpopulationestimates/mid2025), [Edinburgh](https://citypopulation.de/en/uk/admin/scotland/S12000036__city_of_edinburgh), [Birmingham](https://www.ciphr.com/infographics/biggest-cities-in-the-uk-by-population), [countries](https://worldometers.info/population/most-populous-countries/), [the world](https://datareportal.com/reports/digital-2026-global-population-trends)
- The 50p coin: [NHS England](https://www.england.nhs.uk/nhs-75-50p-coin)
