import { MORE_CASES } from './cases-more.js';
import { SIXTY_CASES } from './cases-sixty.js';
// Committee cases. Each is a real kind of decision from health technology
// assessment, with town-sized numbers. Numbers inside `ask` and `options` are
// illustrative. The `real` paragraph is the sourced part.
// best: index of the option that buys most health for the budget,
//       or null when the case is a true dilemma with no single right answer.
export const CASES = [
  {
    id: 'statins', title: 'Two statins, one budget', method: 'Cost-minimisation',
    ask: 'Both statins lower cholesterol about equally. The town has £12,000 for them this year.',
    options: [
      { label: 'List the generic', detail: '£30 a person each year', cost: 12000, hy: 80, note: 'Treats 400 neighbours.' },
      { label: 'List the new brand', detail: '£480 a person each year', cost: 12000, hy: 5, note: 'Treats 25 neighbours.' },
    ],
    best: 0,
    learn: 'When two medicines work equally well, choose the cheaper one. The saving is not a cut. It is health for the next 375 people.',
    real: 'A formulary is this choice made many times. Indonesia’s national formulary and its e-Catalogue of tendered prices exist to make it for a whole country.', src: 'wasir',
  },
  {
    id: 'icer', title: 'Which new medicine?', method: 'Cost per healthy year (ICER)',
    ask: 'The town will pay up to £30,000 for each healthy year gained. Two new medicines are on the table.',
    options: [
      { label: 'Fund medicine X', detail: '£10,000 more, 0.5 healthy years more', cost: 10000, hy: 0.5, note: '£20,000 for each healthy year.' },
      { label: 'Fund medicine Y', detail: '£8,000 more, 0.1 healthy years more', cost: 8000, hy: 0.1, note: '£80,000 for each healthy year.' },
    ],
    best: 0,
    learn: 'Divide the extra cost by the extra health. X is under the town’s limit. Y looks cheaper, but each healthy year from it costs four times as much.',
    real: 'NICE in England uses this sum. Its usual limit is £25,000 to £35,000 for each quality-adjusted life year, raised from £20,000 to £30,000 in April 2026.', src: 'nice-threshold',
  },
  {
    id: 'trial', title: 'An old drug, a new question', method: 'Value of evidence',
    ask: 'A new illness is filling the ward. Doctors are trying an old, cheap steroid, but nobody knows if it helps.',
    options: [
      { label: 'Pay for a fair trial', detail: '£4,000, and an answer in weeks', cost: 4000, hy: 120, note: 'The town learns what works and stops paying for what does not.' },
      { label: 'Buy the costly new antiviral', detail: '£4,000, and no proof yet', cost: 4000, hy: 15, note: 'Hope, at a high price.' },
    ],
    best: 0,
    learn: 'Knowing is worth money. A good trial of a cheap medicine can add more health than a new product without proof.',
    real: 'The RECOVERY trial showed that dexamethasone saves lives in severe COVID-19. One estimate put the cost at about £940 for each year of life gained in the UK.', src: 'recovery',
  },
  {
    id: 'nms', title: 'A phone call from the pharmacist', method: 'Adherence',
    ask: 'Many neighbours stop a new medicine in the first weeks. The committee has £2,000.',
    options: [
      { label: 'Pay pharmacists to follow up', detail: 'Two short talks after a new prescription', cost: 2000, hy: 50, note: 'More people keep taking the medicine, and fewer come back sicker.' },
      { label: 'Print leaflets', detail: 'One for every bag', cost: 2000, hy: 8, note: 'Most are never read.' },
    ],
    best: 0,
    learn: 'Health gained and money saved together is called a dominant choice. It is rare, and worth taking every time.',
    real: 'England’s New Medicine Service raised adherence from 63% to 74%, added health, and cost about £144 less for each patient. It was 96.7% likely to be good value.', src: 'nms',
  },
  {
    id: 'tender', title: 'The lowest bid', method: 'Price and supply',
    ask: 'Two makers bid to supply the town’s blood pressure tablets for a year.',
    options: [
      { label: 'Take the lowest price', detail: '40% cheaper, and late twice last year', cost: 6000, hy: 60, note: 'More money left over, if the lorry comes.' },
      { label: 'Take the reliable maker', detail: 'Full price, and never late', cost: 10000, hy: 75, note: 'Shelves stay full.' },
    ],
    best: null,
    learn: 'There is no clean answer. A low price buys health only if the medicine still arrives. Good tenders score price and reliability together.',
    real: 'People working with Indonesia’s e-Catalogue told researchers that some tendered prices were so low they could affect quality and distribution.', src: 'wasir',
  },
  {
    id: 'antibiotic', title: 'Paying for an antibiotic nobody should use', method: 'Delinked payment',
    ask: 'A new antibiotic works against resistant infections. It should be kept for the worst cases, so the maker would sell very little.',
    options: [
      { label: 'Pay a fixed yearly fee', detail: 'The same sum whether one pack is used or a hundred', cost: 5000, hy: 70, note: 'The maker earns by keeping it available.' },
      { label: 'Pay for each pack', detail: 'The usual way', cost: 5000, hy: 20, note: 'The maker earns only when it is used a lot.' },
    ],
    best: 0,
    learn: 'If pay follows volume, the maker needs the antibiotic to be overused. A subscription pays for it to be there.',
    real: 'The NHS in England was the first to pay this way, with fixed yearly fees for cefiderocol and ceftazidime-avibactam that do not depend on how much is used.', src: 'nhs-subscription',
  },
  {
    id: 'amc', title: 'A promise to buy', method: 'Pull incentive',
    ask: 'Children on the far hills need a vaccine that no maker thinks is worth building a factory for.',
    options: [
      { label: 'Promise to buy at a capped price', detail: 'Pay only if someone makes it', cost: 8000, hy: 150, note: 'Makers can plan a factory around the promise.' },
      { label: 'Wait for the market', detail: 'Costs nothing today', cost: 0, hy: 0, note: 'The vaccine may arrive in ten years.' },
    ],
    best: 0,
    learn: 'A promise can be an investment. It moves the risk from the maker to the buyer, and costs nothing if nobody delivers.',
    real: 'Gavi’s pneumococcal Advance Market Commitment gathered US$1.5 billion from six donors and capped the price at US$3.50 a dose.', src: 'gavi-amc',
  },
  {
    id: 'equity', title: 'Many a little, or a few a lot', method: 'Equity and severity',
    ask: 'One budget, £9,000. Two programmes ask for it.',
    options: [
      { label: 'Hay fever tablets for 600 people', detail: '100 healthy years in total', cost: 9000, hy: 100, note: 'Many mild gains.' },
      { label: 'Treatment for 12 gravely ill children', detail: '80 healthy years in total', cost: 9000, hy: 80, note: 'A few very large gains.' },
    ],
    best: null,
    learn: 'A healthy year is not always worth the same to a town. Many committees give extra weight to severe illness and to people who start with less.',
    real: 'Severity of disease and equity are two petals of the ISPOR value flower, a map of what a plain count of healthy years leaves out.', src: 'value-flower',
  },
  {
    id: 'register', title: 'Three odd rashes', method: 'Pharmacovigilance',
    ask: 'Three neighbours on a new medicine have come to your counter with the same unusual rash.',
    options: [
      { label: 'Report it to the safety register', detail: 'Ten minutes of your shift', cost: 100, hy: 40, note: 'Three reports in one town may match three hundred elsewhere.' },
      { label: 'Wait and see', detail: 'It may be chance', cost: 0, hy: 0, note: 'Nobody else can see your counter.' },
    ],
    best: 0,
    learn: 'Rare harms show only when many small reports are put together. Reporting is cheap, and the signal is worth a great deal.',
    real: 'The WHO Programme for International Drug Monitoring began in 1968. Its database held over 35 million reports by 2023.', src: 'who-pidm',
  },
];
// Seventeen more cards, most of them true dilemmas, spread over the eight pillars.
CASES.push(...MORE_CASES, ...SIXTY_CASES);
