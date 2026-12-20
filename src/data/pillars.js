/* THE EIGHT PILLARS — "from molecule to patient".
   The campus is laid out as one street that follows a medicine's life:
   discovery → approval → appraisal → price → making & moving → competition
   → dispensing → prevention. Each pillar is one dimension of the
   pharmaceutical economy, anchored to (a) a scholarly framework, (b) a real
   mechanism, (c) a real case, and (d) one game lever that changes how the
   other games behave. The levers are computed in econ/effects.js. */
export const PILLARS = [
  {
    id: 'lab', name: 'Laboratory & trials', short: 'Lab', col: '#8D72A8', base: 120,
    dimension: 'Innovation and R&D risk',
    framework: 'Lancet Commission area 5: developing missing essential medicines',
    mechanism: 'Most candidates fail. From Phase I, about 8 in 100 reach approval; money is spent long before anyone knows.',
    example: 'BIO/Informa 2011–2020: likelihood of approval from Phase I was 7.9%.',
    source: 'bio2021',
    lever: 'More pipeline slots, and better-targeted trials (a modest lift in phase success).',
    tradeoff: 'Money sunk here is money not spent on medicines people need today.',
  },
  {
    id: 'reg', name: 'Regulator & safety lab', short: 'Regulator', col: '#49546D', base: 90,
    dimension: 'Quality, safety and pharmacovigilance',
    framework: 'Lancet Commission area 3: assuring the quality and safety of medicines',
    mechanism: 'Inspection, testing of raw materials and post-market surveillance catch contaminated or substandard medicines.',
    example: 'Indonesia 2022: diethylene/ethylene glycol in children’s syrups; over 300 acute kidney injury cases, more than half fatal; BPOM recalled 47 products.',
    source: 'who_aki2023',
    lever: 'Lowers the chance of a contamination recall that empties a shelf.',
    tradeoff: 'Pays off as disasters that never happen, so it is easy to underfund.',
  },
  {
    id: 'hta', name: 'HTA house', short: 'HTA', col: '#5B7DB1', base: 70,
    dimension: 'Evidence and value (health technology assessment)',
    framework: 'Cost per QALY gained (ICER) against a willingness-to-pay threshold',
    mechanism: 'A committee compares extra cost with extra health. Below the threshold, a medicine is good value; above it, the money would buy more health elsewhere.',
    example: 'NICE raised its range from £20,000–30,000 to £25,000–35,000 per QALY from April 2026.',
    source: 'nice2025',
    lever: 'Committee cases appear more often and pay more health when judged well.',
    tradeoff: 'A threshold says no to some patients so that more patients overall are helped.',
  },
  {
    id: 'payer', name: 'Payer & pricing hall', short: 'Payer', col: '#C0605A', base: 100,
    dimension: 'Financing, pricing and market access',
    framework: 'Lancet Commission areas 1–2: paying for and making medicines affordable',
    mechanism: 'Payers negotiate prices and share risk with makers through managed entry agreements.',
    example: 'Italy (AIFA): payment-by-result returns 100% of the cost for patients who do not respond, tracked in national registries.',
    source: 'aifa2021',
    lever: 'Negotiated discount on brand prices; unlocks outcome-based deals on committee cases.',
    tradeoff: 'Push the price too low and suppliers walk away (JKN e-katalog tenders).',
  },
  {
    id: 'factory', name: 'Factory & cold chain', short: 'Factory', col: '#7B7F80', base: 110,
    dimension: 'Manufacturing and supply-chain resilience',
    framework: 'Availability (Penchansky & Thomas access dimension)',
    mechanism: 'Dependence on imported active ingredients and thin stock makes shortages likely when one link breaks.',
    example: 'Indonesia imported about 90% of pharmaceutical raw materials in 2024 (95% in 2019; target 65%). WHO 2025 found frequent shortages of insulin and paracetamol.',
    source: 'api_id2024',
    lever: 'Fewer shortages and faster restocking; shortages make a medicine rare on the counter board.',
    tradeoff: 'Local production and buffer stock cost more than cheap just-in-time imports.',
  },
  {
    id: 'generics', name: 'Generics works', short: 'Generics', col: '#6E9C7E', base: 80,
    dimension: 'Competition after patent expiry',
    framework: 'Price falls as the number of generic makers rises',
    mechanism: 'When a patent ends, each new generic maker pushes the price down.',
    example: 'FDA 2019: one generic maker, price 39% below brand; two, 54%; four, 79%; six or more, over 95%.',
    source: 'fda2019',
    lever: 'More generic makers enter off-patent medicines each year, so each dispense costs the fund less.',
    tradeoff: 'Very low prices can push makers out, and a single-source generic is a shortage waiting to happen.',
  },
  {
    id: 'apotek', name: 'Apotek row', short: 'Apotek', col: '#D6A84E', base: 50,
    dimension: 'Dispensing and quality use of medicines',
    framework: 'Lancet Commission area 4: promoting quality use; access as accessibility and acceptability',
    mechanism: 'Community pharmacies are where most people meet medicines; good counselling prevents misuse.',
    example: 'The counter itself: each patient stands for many people in the town.',
    source: 'lancet2017',
    lever: 'Counter pays her more, and each patient stands for more of the town.',
    tradeoff: 'More dispensing is not always more health; the hazards tier tests this.',
  },
  {
    id: 'square', name: 'Public health square', short: 'Square', col: '#4FA3A5', base: 140,
    dimension: 'Prevention and pull incentives',
    framework: 'Paying for availability, not volume: subscriptions and advance market commitments',
    mechanism: 'Some medicines are valuable because they exist and are not overused; prevention lowers demand altogether.',
    example: 'NHS antimicrobial subscription: a fixed yearly fee delinked from volume. Gavi pneumococcal AMC: US$1.5bn for supply at US$3.50 a dose or less.',
    source: 'nhs_amr2023',
    lever: 'Fewer preventable illnesses each day, health from prevention, and a subscription that keeps the reserve antibiotic stocked.',
    tradeoff: 'Results show up as illness that does not happen, years later.',
  },
];

export const PILLAR_BY_ID = Object.fromEntries(PILLARS.map(p => [p.id, p]));
