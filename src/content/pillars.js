// The eight investment pillars, in the order a medicine travels the road:
// from the lab on the hill down to the apotek on the square.
//
// kind 'gate'   : a share of treatments gets through (g0 at level 0, towards g1).
// kind 'effect' : how much good each treatment does.
// kind 'price'  : how far each coin stretches.
//
// Each pillar is one pharmacoeconomic dimension, one place in town,
// one visible change on the match-3 board, and one real-world example.
export const PILLARS = [
  {
    id: 'lab', name: 'Lab on the hill', short: 'Lab', dim: 'Innovation',
    question: 'Does a medicine exist for it?', lost: 'no medicine exists yet',
    kind: 'gate', g0: 0.55, g1: 0.95, base: 40, color: '#8D72A8',
    concept: 'New medicines are costly and risky to invent. Towns steer invention with push funding (grants up front) and pull funding (a promised reward for success).',
    board: lv => lv >= 4 ? 'Two extra medicines at the counter.' : lv >= 2 ? 'One extra medicine at the counter. Another at level 4.' : 'A new medicine reaches the counter at level 2.',
    real: { title: 'Gavi’s vaccine promise', src: 'gavi-amc',
      text: 'Six donors promised US$1.5 billion to buy pneumococcal vaccines for poorer countries if makers supplied them at no more than US$3.50 a dose. The promise came first, and the factories followed.' },
  },
  {
    id: 'trial', name: 'Trial ward', short: 'Trials', dim: 'Evidence',
    question: 'How much good does it really do?', lost: '',
    kind: 'effect', g0: 0.30, g1: 1.00, base: 45, color: '#5B7DB1',
    concept: 'A fair trial shows how many healthy years a medicine truly adds. Without it, a town pays for hope.',
    board: () => 'Each patient you help counts for more healthy years.',
    real: { title: 'The RECOVERY trial', src: 'recovery',
      text: 'A large public trial found that dexamethasone, an old and cheap steroid, saves lives in severe COVID-19. One estimate put it at about £940 for each year of life gained in the UK.' },
  },
  {
    id: 'gate', name: 'Gatehouse', short: 'Safety', dim: 'Quality and safety',
    question: 'Is it genuine and safe?', lost: 'unsafe or fake',
    kind: 'gate', g0: 0.80, g1: 0.99, base: 35, color: '#7B7F80',
    concept: 'A regulator checks each medicine before it enters town, and keeps listening for harms afterwards. That listening is called pharmacovigilance.',
    board: lv => lv >= 1 ? 'Patient histories are flagged on the slip.' : 'At level 1 the safety register flags patient histories for you.',
    real: { title: 'The world’s side-effect register', src: 'who-pidm',
      text: 'Since 1968 the WHO Programme for International Drug Monitoring has gathered reports of side effects. Its database in Uppsala held over 35 million reports by 2023.' },
  },
  {
    id: 'committee', name: 'Committee house', short: 'Committee', dim: 'Value for money',
    question: 'Is it on the town’s list?', lost: 'not on the town’s list',
    kind: 'gate', g0: 0.60, g1: 0.97, base: 50, color: '#49546D',
    concept: 'No town can pay for everything. A committee weighs extra cost against extra health, and lists what gives the most health for the budget. This is health technology assessment.',
    board: lv => lv >= 1 ? 'The committee asks you one question after each shift.' : 'Opens the committee room, with a real decision after each shift.',
    real: { title: 'NICE’s threshold', src: 'nice-threshold',
      text: 'In England, NICE usually says yes to a medicine that costs up to £25,000 to £35,000 for each quality-adjusted life year gained. Until April 2026 the range was £20,000 to £30,000.' },
  },
  {
    id: 'insure', name: 'Insurance hall', short: 'Insurance', dim: 'Sustainable financing',
    question: 'Can someone pay for it?', lost: 'cannot pay',
    kind: 'gate', g0: 0.50, g1: 0.97, base: 50, color: '#4FA3A5',
    concept: 'When everyone pays a little into one pool, nobody is ruined by an illness. The wider the pool, the more neighbours can come to the counter.',
    board: lv => `More covered patients come to each shift (${3 + Math.floor(lv / 2)} now).`,
    real: { title: 'Indonesia’s JKN', src: 'wasir',
      text: 'Indonesia’s national health insurance, run by BPJS Kesehatan, pays for the medicines on the national formulary. The law asks that the list is chosen with health technology assessment.' },
  },
  {
    id: 'factory', name: 'Generics works', short: 'Generics', dim: 'Affordable prices',
    question: 'Is the price fair?', lost: '',
    kind: 'price', g0: 0, g1: 0.6, base: 45, color: '#C0605A',
    concept: 'When a patent ends, other makers may copy the medicine. Competition and buying in bulk bring the price down, so the same budget treats more people.',
    board: () => 'Each patient you help leaves more coins in the purse.',
    real: { title: 'Tenders and the e-Catalogue', src: 'wasir',
      text: 'Indonesia lists tendered medicine prices in a national e-Catalogue. Researchers heard that some winning prices were so low that quality and delivery could suffer. Cheap is good only if it still arrives.' },
  },
  {
    id: 'depot', name: 'Depot and cold chain', short: 'Depot', dim: 'Reliable supply',
    question: 'Is it on the shelf today?', lost: 'out of stock',
    kind: 'gate', g0: 0.60, g1: 0.98, base: 40, color: '#D6A84E',
    concept: 'A medicine that is chosen and paid for still has to arrive, cold if it must be cold. Stock-outs waste every step before them.',
    board: lv => lv >= 6 ? 'No empty crates on your shelf.' : `Fewer empty crates block your shelf (${6 - lv} now).`,
    real: { title: 'The supply cycle', src: 'mds3',
      text: 'The standard handbook, MDS-3, describes supply as a cycle of selection, procurement, distribution and use. A break at any point empties the shelf.' },
  },
  {
    id: 'apotek', name: 'Apotek on the square', short: 'Apotek', dim: 'Responsible use',
    question: 'Is it taken the right way?', lost: 'not taken as advised',
    kind: 'gate', g0: 0.63, g1: 0.90, base: 40, color: '#6E9C7E',
    concept: 'A medicine helps only if it is taken as advised. A pharmacist’s follow-up is one of the cheapest ways to add health.',
    board: lv => `More moves in each shift (${16 + lv} now).`,
    real: { title: 'England’s New Medicine Service', src: 'nms',
      text: 'When pharmacists followed up people starting a new medicine, 74% took it as advised, against 63% without. The service gained health and cost less, and was 96.7% likely to be good value.' },
  },
];

export const PILLAR = Object.fromEntries(PILLARS.map(p => [p.id, p]));

// Town ranks, by healthy years gained in total.
export const RANKS = [
  { at: 0, name: 'Hamlet' },
  { at: 60, name: 'Village' },
  { at: 300, name: 'Market town' },
  { at: 1200, name: 'Township' },
  { at: 5000, name: 'Healthy city' },
];
