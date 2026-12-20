/* CONTENT LAYER. Pharmacology is general OTC knowledge; `checked:false`
   until a pharmacist has reviewed the wording. Economic fields are game
   values, tuned for play, shaped by the sources in sources.js.

   Medicine economic fields
   - brand:     price per course while only the originator sells it
   - patentEnd: game year the patent ends (0 = already off patent)
   - generics:  number of generic makers at start
   - imported:  share of the active ingredient (API) bought from abroad (0..1)
   - listed:    on the town formulary at start (pipeline medicines start false)
*/
export const MEDICINES = [
  { id: 'para', name: 'Paracetamol', group: 'Analgesic / antipyretic', col: '#5B7DB1', shape: 'circle', letter: 'P',
    why: 'Paracetamol brings down fever and eases aches, and is gentle on the stomach.',
    brand: 6, patentEnd: 0, generics: 6, imported: 0.9, listed: true, source: 'nhs_az', checked: false },
  { id: 'nsaid', name: 'Ibuprofen', group: 'NSAID', col: '#C0605A', shape: 'capsule', letter: 'I',
    why: 'Ibuprofen eases pain and swelling from inflammation; best taken with food.',
    brand: 8, patentEnd: 0, generics: 4, imported: 0.9, listed: true, source: 'nhs_az', checked: false },
  { id: 'ppi', name: 'Omeprazole', group: 'Proton pump inhibitor', col: '#6E9C7E', shape: 'hex', letter: 'O',
    why: 'Omeprazole lowers stomach acid, so the burning after meals settles.',
    brand: 14, patentEnd: 0, generics: 2, imported: 0.95, listed: true, source: 'nhs_az', checked: false },
  { id: 'ah', name: 'Cetirizine', group: 'Antihistamine', col: '#D6A84E', shape: 'diamond', letter: 'C',
    why: 'Cetirizine blocks histamine, the signal behind sneezing and itchy eyes.',
    brand: 10, patentEnd: 2, generics: 0, imported: 0.95, listed: true, source: 'nhs_az', checked: false },
  { id: 'ors', name: 'Oral rehydration salts', group: 'Rehydration', col: '#4FA3A5', shape: 'drop', letter: 'R',
    why: 'Rehydration salts replace the water and salts lost in diarrhoea.',
    brand: 3, patentEnd: 0, generics: 5, imported: 0.4, listed: true, source: 'nhs_az', checked: false },
  { id: 'emo', name: 'Emollient', group: 'Skin barrier', col: '#8D72A8', shape: 'square', letter: 'E',
    why: 'An emollient seals moisture into dry skin and calms the itch.',
    brand: 9, patentEnd: 1, generics: 0, imported: 0.6, listed: true, source: 'nhs_az', checked: false },
  /* Pipeline medicines: they appear on the shelf only after the lab gets
     them approved and the HTA committee lists them. */
  { id: 'abx', name: 'Reserve antibiotic', group: 'Antibiotic (last line)', col: '#3E7C6B', shape: 'tri', letter: 'A',
    why: 'A reserve antibiotic is kept back for infections that resist the usual ones; every unneeded use makes resistance come sooner.',
    brand: 40, patentEnd: 99, generics: 0, imported: 1, listed: false, pipeline: true, source: 'nhs_amr2023', checked: false },
  { id: 'ins', name: 'Heat-stable insulin', group: 'Insulin', col: '#B7795A', shape: 'star', letter: 'H',
    why: 'Insulin lets the body use sugar from food; a heat-stable form survives where the cold chain is weak.',
    brand: 30, patentEnd: 99, generics: 0, imported: 1, listed: false, pipeline: true, source: 'who_id2025', checked: false },
];

export const CONDITIONS = [
  { id: 'flu', med: 'para', name: 'Flu-like fever', say: 'Hot and aching all over, 38.5 °C since last night.', preventable: true },
  { id: 'sprain', med: 'nsaid', name: 'Sprained ankle', say: 'Twisted my ankle on the stairs, it’s swollen.' },
  { id: 'gerd', med: 'ppi', name: 'Heartburn', say: 'Burning in my chest after big meals.' },
  { id: 'hay', med: 'ah', name: 'Hay fever', say: 'Sneezing and itchy eyes, every spring.' },
  { id: 'diar', med: 'ors', name: 'Diarrhoea', say: 'Loose stools since yesterday, I feel weak.', preventable: true },
  { id: 'ecz', med: 'emo', name: 'Dry, itchy skin', say: 'Dry, itchy patches on my elbows.' },
  { id: 'cre', med: 'abx', name: 'Resistant infection', say: 'The hospital says the usual antibiotics stopped working on my infection.' },
  { id: 'dm', med: 'ins', name: 'Type 1 diabetes', say: 'My insulin spoiled in the heat on the boat from the island.' },
];

/* Tier 3 hazards. The draft board card said "NSAID locked until PPI first";
   the safer real answer for an ulcer history is to avoid the NSAID and use
   paracetamol, so the game teaches that. */
export const HAZARDS = [
  { id: 'ulcer', ask: 'sprain', avoid: 'nsaid', use: 'para', hist: 'History: stomach ulcer last year.',
    lesson: 'NSAIDs like ibuprofen can make an ulcer bleed. Paracetamol is the safer pain relief here.' },
  { id: 'preg', ask: 'sprain', avoid: 'nsaid', use: 'para', hist: 'She is 7 months pregnant.',
    lesson: 'NSAIDs are usually avoided in late pregnancy; paracetamol is the usual first choice.' },
];

export const NAMES = ['Bu Sari', 'Mr Okafor', 'Dewi', 'Mrs Patel', 'Pak Joko', 'Lena', 'Tom', 'Ayu', 'Grace', 'Mas Bayu', 'Nadia', 'Arif', 'Ina Rambu', 'Umbu Hapu'];

/* Run claims: well-established public-health facts. */
export const CLAIMS = [
  { t: 'Colds are caused by viruses', m: 'Antibiotics cure a cold', fact: 'Antibiotics don’t work on viruses, so they don’t help a cold.' },
  { t: 'The flu jab can’t give you flu', m: 'The flu jab gives you flu', fact: 'The injected flu vaccine has no live virus; it can’t cause flu.' },
  { t: 'Paracetamol has a daily maximum', m: 'Double up if pain is bad', fact: 'Taking more than the daily maximum of paracetamol can damage the liver.' },
  { t: 'Wash hands for about 20 seconds', m: 'A quick rinse is enough', fact: 'Soap and about 20 seconds of scrubbing remove far more germs.' },
  { t: 'Grapefruit can interact with medicines', m: 'Natural means always safe', fact: 'Grapefruit changes how some medicines are broken down; “natural” isn’t automatically safe.' },
  { t: 'Missed a dose? Don’t double the next', m: 'Missed a dose? Take two next time', fact: 'Doubling up after a missed dose can cause side effects; check the leaflet instead.' },
  { t: 'Generics have the same active ingredient', m: 'Generics are weaker copies', fact: 'An approved generic has the same active ingredient, strength and effect as the brand; it is cheaper because the patent has ended.' },
  { t: 'Finish antibiotics as your prescriber says', m: 'Save leftover antibiotics for next time', fact: 'Leftover antibiotics used without advice may be the wrong drug and help resistance grow.' },
];
