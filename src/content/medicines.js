// Medicine classes on the shelf. `lab` is the Lab level that unlocks it.
// Pharmacology is general over-the-counter knowledge. reviewed:false until a
// pharmacist has read every line.
export const MEDS = [
  { id: 'para', name: 'Paracetamol', group: 'Pain and fever relief', col: '#5B7DB1', shape: 'circle', letter: 'P', lab: 0,
    why: 'Paracetamol brings down fever and eases aches, and is gentle on the stomach.', src: 'nhs-az', reviewed: false },
  { id: 'nsaid', name: 'Ibuprofen', group: 'Anti-inflammatory (NSAID)', col: '#C0605A', shape: 'capsule', letter: 'I', lab: 0,
    why: 'Ibuprofen eases pain and swelling from inflammation. It is best taken with food.', src: 'nhs-az', reviewed: false },
  { id: 'ppi', name: 'Omeprazole', group: 'Proton pump inhibitor', col: '#6E9C7E', shape: 'hex', letter: 'O', lab: 0,
    why: 'Omeprazole lowers stomach acid, so the burning after meals settles.', src: 'nhs-az', reviewed: false },
  { id: 'ah', name: 'Cetirizine', group: 'Antihistamine', col: '#D6A84E', shape: 'diamond', letter: 'C', lab: 0,
    why: 'Cetirizine blocks histamine, the signal behind sneezing and itchy eyes.', src: 'nhs-az', reviewed: false },
  { id: 'ors', name: 'Rehydration salts', group: 'Oral rehydration', col: '#4FA3A5', shape: 'drop', letter: 'R', lab: 0,
    why: 'Rehydration salts replace the water and salts lost in diarrhoea.', src: 'who-ors', reviewed: false },
  { id: 'emo', name: 'Emollient', group: 'Skin barrier', col: '#8D72A8', shape: 'square', letter: 'E', lab: 0,
    why: 'An emollient seals moisture into dry skin and calms the itch.', src: 'nhs-az', reviewed: false },
  { id: 'saba', name: 'Salbutamol inhaler', group: 'Reliever inhaler', col: '#3F7FA6', shape: 'shield', letter: 'S', lab: 2,
    why: 'Salbutamol relaxes the airways within minutes, so a wheeze eases.', src: 'nhs-az', reviewed: false },
  { id: 'azole', name: 'Clotrimazole cream', group: 'Antifungal', col: '#B7794B', shape: 'tri', letter: 'T', lab: 4,
    why: 'Clotrimazole stops the fungus behind athlete’s foot from growing.', src: 'nhs-az', reviewed: false },
];
export const MED = Object.fromEntries(MEDS.map(m => [m.id, m]));

export const CONDITIONS = [
  { id: 'flu', med: 'para', name: 'Fever', say: 'Hot and aching all over, 38.5 °C since last night.' },
  { id: 'head', med: 'para', name: 'Headache', say: 'A dull headache since this morning.' },
  { id: 'sprain', med: 'nsaid', name: 'Sprained ankle', say: 'Twisted my ankle on the stairs, and it’s swollen.' },
  { id: 'gerd', med: 'ppi', name: 'Heartburn', say: 'Burning in my chest after big meals.' },
  { id: 'hay', med: 'ah', name: 'Hay fever', say: 'Sneezing and itchy eyes, every dry season.' },
  { id: 'diar', med: 'ors', name: 'Diarrhoea', say: 'Loose stools since yesterday, and I feel weak.' },
  { id: 'ecz', med: 'emo', name: 'Dry, itchy skin', say: 'Dry, itchy patches on my elbows.' },
  { id: 'wheeze', med: 'saba', name: 'Wheeze', say: 'My chest gets tight and wheezy when I run. I have asthma.' },
  { id: 'foot', med: 'azole', name: 'Athlete’s foot', say: 'Itchy, flaky skin between my toes.' },
];

// History mode: the patient’s complaint points at one medicine, and their
// history makes another the safer answer.
export const HAZARDS = [
  { id: 'ulcer', cond: 'sprain', avoid: 'nsaid', use: 'para', hist: 'Stomach ulcer last year.',
    lesson: 'Ibuprofen and other NSAIDs can make an ulcer bleed. Paracetamol is the safer pain relief here.' },
  { id: 'preg', cond: 'sprain', avoid: 'nsaid', use: 'para', hist: 'Seven months pregnant.',
    lesson: 'NSAIDs are usually avoided late in pregnancy. Paracetamol is the usual first choice.' },
  { id: 'asthma', cond: 'sprain', avoid: 'nsaid', use: 'para', hist: 'Asthma that once flared after aspirin.',
    lesson: 'Some people with asthma wheeze after NSAIDs. If aspirin has caused a flare before, paracetamol is safer.' },
];

export const NAMES = ['Bu Sari', 'Mr Okafor', 'Dewi', 'Mrs Patel', 'Pak Joko', 'Lena', 'Tom', 'Ayu', 'Grace', 'Mas Bayu', 'Nadia', 'Arif', 'Ibu Ratna', 'Kofi', 'Mei'];

// Practice levels at the counter, unlocked by town rank.
export const MODES = [
  { id: 0, name: 'Names', rank: 0, hint: 'Patients ask for a medicine by name.' },
  { id: 1, name: 'Symptoms', rank: 1, hint: 'Patients describe how they feel. You choose the medicine.' },
  { id: 2, name: 'History', rank: 2, hint: 'Some patients have a history that changes the answer.' },
];
