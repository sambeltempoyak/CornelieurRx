# The economy (since v0.18.0)

Three things are counted, and each has one job.

| Reading | In the save | Comes from | Is for |
| --- | --- | --- | --- |
| **Foundation** | `coins` | the orders, the day's other prescriptions, her buildings, gifts | buildings |
| **Her purse** | `purse` | her part of each order, fees, a salary, coins on a jog | clothes, hair, the tailor |
| **Known by** | `known` | buildings, orders, answers to dilemmas; it never goes down | titles |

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
| 30 to 59 | hospital, city | £2,000 to £100,000 | £100 | up to a few years of one medicine for one hospital |
| 60 to 94 | national body | £100,000 to £10 million | £100 | one medicine for a whole country |
| 95 to 120 | world organisation | £10 million to £400 million | £100 | UNICEF bought supplies for 5.7 billion dollars in 2025 |

Her part (`herPart`) is two thirds of the first £15, which is her work, and a twentieth of the rest, never more than £100
from one order. £15 leaves her £10, £500 leaves her £34, £2,000 and anything larger £100.

The comparisons for a pharmacy and a hospital are a rough division: what England spends on medicines (£22.2 billion in 2025, half of it
in hospitals), over about 10,400 pharmacies or 200 hospital trusts, over a stock of one or two thousand medicines.

A large order comes once in a while among the usual ones, and small ones never quite stop (`whoComes`). On a bulk day
nobody comes for one box. `REST_OF_DAY` (£600) is the rest of the day's prescriptions, after the counter's own costs.

## What a building brings

A shift is one day at the counter. For a building it stands for a season, because the town's clock is quick. At closing
time each building gives the Foundation a share of its price (`YIELD`), after wages, power and upkeep, gives her £5 more
salary, and gives her name some people (`HEARD` by level, `SEEN` by part of her work).

| Part | A shift | A year | How it earns |
| --- | --- | --- | --- |
| Commercial | 3.8% | 15% | buys a little below the price it is paid |
| CMC (making) | 3.6% | 14% | paid for every batch, its own and other people's |
| Supply | 3.3% | 13% | a small share for storing and carrying |
| R&D | 2.9% | 12% | a share of every sale of what was discovered here |
| Regulatory | 2.6% | 10% | a fee for every application and inspection |
| Clinical | 2.3% | 9% | companies pay for the trials of their medicines |
| Medical Affairs | 2.0% | 8% | paid by the consultation |
| L&D | 1.8% | 7% | students and employers pay for courses |

What earns least is seen most: patients and students talk about her, a factory does not. So there is no single best way to
build, and the four players in `tools/journey.mjs` end within a tenth of each other.

The building sheet shows how the part earns, with one real case and its source (`src/content/earns.js`).

## Her own purse

| | Pays | Real example |
| --- | --- | --- |
| Her part of an order | £7 to £100 | |
| "Which class?" answered right the first time | £14 | England pays a pharmacist £14 for a talk about a new medicine |
| The condition slip answered right | £17 | England pays £17 for treating a common illness |
| A dilemma in the town, whatever she answers | £28, £83, £165, £325 by reach | public members of a research panel get £27.50 an hour, £82.50 for half a day, £165 for a day; a meeting of the Commission on Human Medicines pays £325 |
| Salary at each shift close | £5 a building, £10 a title | £840 at the very end, about £190,000 a year: the middle of what the heads of the 100 largest UK charities earn |
| Quick hands, flair | a small share of her day | |
| A coin on the jog | 50p | the NHS had its own 50p coin in 2023 |

Gifts from regular clients go to the Foundation: NHS staff may not take cash themselves, a charity may.

## Her name

`known` starts at nothing. A neighbour tells the family (5 people), one pack in ten makes a friend, and at closing time every
building adds the people who hear of her through it. A dilemma answered well is talked about as much as a whole shift, a fair
answer three quarters as much, another one a third: people argue about it, and nobody is punished. It stops at 8.25 billion,
which is everybody.

A title asks for people who know her and for the parts of her work that would earn it in the real world. `at` is only its
place on the shelf.

## What things cost

- **Buildings**: the 120 researched prices, unchanged (`LADDER`, sources beside each building). Each was read again against the
  real case it names; four texts were corrected. What was missing was not a price but what it costs to run a building and what
  it earns, which is now the share above.
- **Clothes**: gym sets £95 to £190, casual £210 to £390, smart £520 to £920, designer £2,400 to £8,800, evening £18,000 to
  £70,000; hair £55 to £95; the tailor's new colour from £8 to £14,000: a share of the
  outfit's price that grows from 7% at £70 to 20% from £1,000 (`tailorFee`), and £35 for the dress she arrived in. The whole wardrobe is about £200,000 and passes through her purse once.

## The way through

A careful player with well-played shifts owns all 120 buildings after about 270 shifts (14 hours at three minutes each), and all
the clothes on the way. Before the change the same player needed about 260 with the clothes, which were then paid from the same
money, and about 210 without them. So somebody who only builds is slower now: quick hands, right answers, dilemmas and jogs pay
her own purse and no longer the town. To make the town quicker or slower, turn `YIELD`.

| Buildings | After shift | One order | The Foundation a shift | Her a shift | Known by |
| --- | --- | --- | --- | --- | --- |
| 5 | 8 | £41 | £1,300 | £79 | 1,300 |
| 12 | 25 | £180 | £3,200 | £215 | 11,000 |
| 20 | 43 | £700 | £9,300 | £395 | 54,000 |
| 30 | 66 | £2,200 | £30,000 | £780 | 490,000 |
| 60 | 136 | £113,000 | £1.5 million | £1,020 | 72 million |
| 95 | 215 | £11 million | £143 million | £1,380 | 1.5 billion |
| 119 | 269 | £355 million | £3.7 billion | £1,500 | 8.25 billion |

First gym set after 4 shifts, first smart dress after 32, first designer coat after 44, the last evening piece, the fur coat, after about 230.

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
- Charity pay: [Civil Society](https://civilsociety.co.uk/news/average-ceo-pay-at-uks-largest-charities-rises-to-192000.html)
- Foundations that hold companies: [Wellcome](https://wellcome.org/about-us/history-wellcome), [Novo Nordisk Foundation](https://novonordiskfonden.dk/en/who-we-are/ownership/)
- How each part earns: links in `src/content/earns.js`
- The four corrected building texts: [Sanofi's Modulus](https://www.sanofi.com/en/media-room/press-releases/2024/2024-09-10-15-00-00-2943876) in place of [the plant AstraZeneca gave up](https://pharmaphorum.com/news/astrazeneca-abandons-plan-ps450m-vaccine-plant-uk); [tuition fees](https://www.gov.uk/government/publications/tuition-fees-and-student-support-2026-to-2027-academic-year/changes-to-tuition-fees-2026-to-2027-academic-year-and-2027-to-2028-academic-year); [the Crick Institute](https://www.consultancy.uk/news/amp/12828/the-queen-opens-the-francis-crick-institute-in-london); [the Royal London and Barts](https://pmc.ncbi.nlm.nih.gov/articles/PMC1403271)
- Clothes: an average dress from £69 to £338 by shop, and luxury coats from £2,000 to £6,000 ([Telegraph, 2024](https://uk.style.yahoo.com/why-high-street-clothes-now-165507584.html)); a couture evening dress from $50,000 to $300,000 ([The Fashion Law, 2019](https://www.thefashionlaw.com/haute-couture-by-the-numbers/)), one at [€100,000](https://hypebeast.com/2023/7/balenciaga-couture-52nd-collection-demna-prices-buy-looks); a cut and blow-dry £55 ([Whito, 2026](https://whito.co.uk/hairdressers/uk-haircut-price-index/)); dyeing a simple dress $40 to $100 ([The Pricer](https://www.thepricer.org/how-much-does-it-cost-to-dye-a-dress/))
- How many people: [ONS](https://www.ons.gov.uk/peoplepopulationandcommunity/populationandmigration/populationestimates/bulletins/annualmidyearpopulationestimates/mid2025), [Edinburgh](https://citypopulation.de/en/uk/admin/scotland/S12000036__city_of_edinburgh), [Birmingham](https://www.ciphr.com/infographics/biggest-cities-in-the-uk-by-population), [countries](https://worldometers.info/population/most-populous-countries/), [the world](https://datareportal.com/reports/digital-2026-global-population-trends)
- The 50p coin: [NHS England](https://www.england.nhs.uk/nhs-75-50p-coin)
