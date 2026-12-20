/* HTA committee cases. Numbers are illustrative and the town's own; the
   mechanism behind each case is real and sourced.
   Option fields:
     best:  the answer the case is teaching (still no "losing")
     fx:    { fund, health, flag, stock:{medId:delta}, generics:{medId:+n} }
     needs: pillar id and level that unlock the option ("payer:3")      */
export const TOWN_THRESHOLD = 30000; // per QALY, inside NICE's 2026 range

export const COMMITTEE = [
  {
    id: 'statin', topic: 'Cost-minimisation',
    q: 'Two statins for the town formulary. For most patients they lower cholesterol about the same. Generic: 30 a year per patient. New brand: 480 a year.',
    options: [
      { label: 'List the generic', best: true, fx: { fund: 120, health: 2 } },
      { label: 'List the new brand', fx: { fund: -60, health: 2 } },
    ],
    why: 'When outcomes are about equal, choose the cheaper one (cost-minimisation). The money saved treats more people.',
    source: 'lancet2017',
  },
  {
    id: 'icer', topic: 'Cost per QALY',
    q: 'Budget for one new medicine. Drug X: +0.5 QALY for 10,000 more (20,000 per QALY). Drug Y: +0.1 QALY for 8,000 more (80,000 per QALY). The town pays up to 30,000 per QALY.',
    options: [
      { label: 'Fund Drug X', best: true, fx: { fund: -40, health: 8 } },
      { label: 'Fund Drug Y', fx: { fund: -40, health: 1 } },
    ],
    why: 'Cost per QALY gained (the ICER) is extra cost ÷ extra health. X sits under the threshold; Y is far above it even though it is cheaper in total. NICE now uses £25,000–35,000 per QALY.',
    source: 'nice2025',
  },
  {
    id: 'budget', topic: 'Budget impact',
    q: 'A cure for a chronic liver infection is good value per QALY, but treating everyone this year would use most of the health fund and leave shelves thin.',
    options: [
      { label: 'Treat everyone now', fx: { fund: -400, health: 14, stockAll: -0.35 } },
      { label: 'Sickest first, over three years', best: true, fx: { fund: -140, health: 10 } },
      { label: 'Do not fund it', fx: { health: -4 } },
    ],
    why: 'Value per QALY is not the same as affordability. Budget impact asks what else the money stops paying for this year; phasing by need keeps the rest of the system running. (Illustrative; real payers have phased hepatitis C cures this way.)',
    source: 'lancet2017',
  },
  {
    id: 'mea', topic: 'Managed entry agreement',
    q: 'A new cancer medicine looks promising, but nobody is sure how many patients will respond. Full price is high.',
    options: [
      { label: 'List at full price', fx: { fund: -220, health: 6 } },
      { label: 'Payment-by-result deal', best: true, needs: 'payer:3', fx: { fund: -90, health: 6 } },
      { label: 'Decline for now', fx: { health: -3 } },
    ],
    why: 'A managed entry agreement shares the uncertainty. In Italy, AIFA’s payment-by-result has the maker repay the full cost for patients who do not respond, tracked in a registry before anyone can prescribe.',
    source: 'aifa2021',
  },
  {
    id: 'tender', topic: 'Procurement price',
    q: 'The national e-catalogue tender for omeprazole. Bidders: one at a price below what it costs them to make, two at a fair price.',
    options: [
      { label: 'Take the rock-bottom bid', fx: { fund: 80, stock: { ppi: -0.7 } } },
      { label: 'Split it between two fair bids', best: true, fx: { fund: 20, generics: { ppi: 1 } } },
    ],
    why: 'A price too low to supply at is not a saving: under JKN, pharmacists reported e-catalogue prices so low that suppliers struggled, and omeprazole was among the medicines often missing. Two suppliers also protect against one failing.',
    source: 'wasir2019',
  },
  {
    id: 'amr', topic: 'Pull incentive',
    q: 'The reserve antibiotic should be used as little as possible. How should the town pay its maker?',
    options: [
      { label: 'Per pack sold', fx: { fund: -30 } },
      { label: 'A fixed yearly subscription', best: true, fx: { fund: -80, flag: 'amrSubscription', health: 3 } },
    ],
    why: 'Paying per pack rewards selling more, which speeds resistance. The NHS pays a fixed annual fee delinked from volume, so the antibiotic stays available without anyone gaining from overuse.',
    source: 'nhs_amr2023',
  },
  {
    id: 'amc', topic: 'Advance market commitment',
    q: 'No maker will build a pneumonia-vaccine line for a town this small. Donors offer to pool money in advance if makers promise a low long-term price.',
    options: [
      { label: 'Join the commitment', best: true, fx: { fund: -150, flag: 'amcVaccine', health: 5 } },
      { label: 'Wait until it is cheap', fx: { health: -2 } },
    ],
    why: 'An advance market commitment pays for supply before it exists. Gavi’s pneumococcal AMC committed US$1.5bn in exchange for makers supplying at US$3.50 a dose or less.',
    source: 'gavi_amc',
  },
  {
    id: 'recall', topic: 'Quality assurance',
    q: 'After a contaminated syrup was recalled, the safety lab asks for money to test every batch of solvent that enters the town.',
    options: [
      { label: 'Fund batch testing', best: true, fx: { fund: -100, flag: 'batchTesting', health: 4 } },
      { label: 'The recall is over; move on', fx: {} },
    ],
    why: 'In Indonesia in 2022, diethylene and ethylene glycol in children’s syrups caused over 300 cases of acute kidney injury, more than half fatal. BPOM traced gaps in the raw-material supply chain.',
    source: 'who_aki2023',
  },
];

/* Pipeline candidates: each one, if approved, brings a pipeline medicine
   (content.js, pipeline:true) up for listing. */
export const CANDIDATES = [
  { id: 'cand-abx', med: 'abx', name: 'Reserve antibiotic for resistant infections', phaseCost: [60, 120, 260, 80] },
  { id: 'cand-ins', med: 'ins', name: 'Heat-stable insulin for the islands', phaseCost: [50, 110, 220, 70] },
];
