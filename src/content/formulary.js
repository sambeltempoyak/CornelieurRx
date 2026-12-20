// The shelf is coded by formulary class, not by single medicine.
//
// Classes follow the first level of the WHO's ATC code (Anatomical
// Therapeutic Chemical), the code most national formularies are sorted by.
// Every tile on the board is a class colour. Patients ask for real medicines
// from that class, so the player learns which class each medicine sits in.
//
// `unlock` : the Herbal garden & R&D level that opens the class.
// `tier`   : the Herbal garden & R&D level that brings the medicine to the
//            counter. Newer medicines pay more.
// Medicine lines are general knowledge. reviewed:false until a pharmacist
// has read every one.
export const CLASSES = [
  { id: 'A', name: 'Digestion & metabolism', col: '#6E9C7E', shape: 'hex', unlock: 0 },
  { id: 'C', name: 'Heart & circulation', col: '#C0605A', shape: 'heart', unlock: 0 },
  { id: 'J', name: 'Anti-infectives', col: '#4D7B90', shape: 'shield', unlock: 0 },
  { id: 'N', name: 'Nervous system & pain', col: '#8D72A8', shape: 'diamond', unlock: 0 },
  { id: 'R', name: 'Breathing & allergy', col: '#4FA3A5', shape: 'circle', unlock: 0 },
  { id: 'M', name: 'Muscles, bones & joints', col: '#B7794B', shape: 'capsule', unlock: 1 },
  { id: 'D', name: 'Skin', col: '#D69A8E', shape: 'square', unlock: 2 },
  { id: 'P', name: 'Antiparasitics', col: '#8A9A3B', shape: 'tri', unlock: 3 },
  { id: 'B', name: 'Blood', col: '#9E3D4F', shape: 'drop', unlock: 4 },
  { id: 'H', name: 'Hormones', col: '#D6A84E', shape: 'star', unlock: 5 },
];
export const CLASS = Object.fromEntries(CLASSES.map(c => [c.id, c]));

const m = (id, cls, name, tier, use, why) => ({ id, cls, name, tier, use, why, reviewed: false });
export const MEDS = [
  m('ors', 'A', 'Oral rehydration salts', 0, 'diarrhoea', 'Replaces the water and salts lost in diarrhoea.'),
  m('omep', 'A', 'Omeprazole', 0, 'heartburn', 'Lowers stomach acid, so the burning after meals settles.'),
  m('zinc', 'A', 'Zinc tablets', 1, 'a child’s diarrhoea, with ORS', 'Given with rehydration salts, zinc shortens a child’s bout of diarrhoea.'),
  m('metf', 'A', 'Metformin', 2, 'type 2 diabetes', 'Helps the body use its own insulin and lowers blood sugar.'),
  m('ondan', 'A', 'Ondansetron', 3, 'nausea and vomiting', 'Blocks the signal that makes the stomach heave.'),
  m('insul', 'A', 'Insulin', 4, 'diabetes that needs insulin', 'Replaces the hormone the pancreas no longer makes. Kept cold until opened.'),
  m('glp1', 'A', 'Semaglutide', 5, 'type 2 diabetes and weight', 'A weekly injection that copies a gut hormone, lowering sugar and appetite.'),

  m('amlo', 'C', 'Amlodipine', 0, 'high blood pressure', 'Relaxes the walls of the arteries so blood flows more easily.'),
  m('hctz', 'C', 'Hydrochlorothiazide', 0, 'high blood pressure', 'A water tablet that eases pressure by clearing a little salt and water.'),
  m('simva', 'C', 'Simvastatin', 1, 'high cholesterol', 'Lowers cholesterol made by the liver, cutting the risk of heart attack.'),
  m('enal', 'C', 'Enalapril', 2, 'blood pressure and heart failure', 'An ACE inhibitor that widens blood vessels and rests a tired heart.'),
  m('biso', 'C', 'Bisoprolol', 3, 'heart failure and angina', 'A beta blocker that slows the heart so it works less hard.'),
  m('gtn', 'C', 'Glyceryl trinitrate spray', 4, 'angina attacks', 'Sprayed under the tongue, it opens the heart’s arteries within minutes.'),
  m('sacv', 'C', 'Sacubitril with valsartan', 5, 'heart failure', 'A newer pairing that helps a weak heart and keeps people out of hospital.'),

  m('amox', 'J', 'Amoxicillin', 0, 'a bacterial chest or ear infection', 'A penicillin that kills many common bacteria. Finish the course.'),
  m('cotri', 'J', 'Co-trimoxazole', 0, 'a urine infection', 'Two antibiotics in one tablet that stop bacteria from making folate.'),
  m('doxy', 'J', 'Doxycycline', 1, 'a chest infection or acne', 'A tetracycline antibiotic. Take it upright with plenty of water.'),
  m('azith', 'J', 'Azithromycin', 2, 'trachoma or a chest infection', 'An antibiotic that stays in the body for days, so the course is short.'),
  m('inh', 'J', 'Isoniazid', 3, 'tuberculosis', 'One of the core tuberculosis medicines, taken every day for months.'),
  m('dtg', 'J', 'Dolutegravir', 4, 'HIV', 'Blocks the enzyme HIV uses to enter a cell’s DNA. One tablet a day.'),
  m('mmr', 'J', 'Measles vaccine', 5, 'protection from measles', 'Teaches the body to fight measles before it meets it. Kept cold.'),

  m('para', 'N', 'Paracetamol', 0, 'fever and pain', 'Brings down fever and eases aches, and is gentle on the stomach.'),
  m('lido', 'N', 'Lidocaine', 1, 'numbing before a stitch', 'A local anaesthetic that numbs a small area for a short while.'),
  m('fluox', 'N', 'Fluoxetine', 2, 'depression', 'An SSRI antidepressant. It takes a few weeks to help.'),
  m('carba', 'N', 'Carbamazepine', 3, 'epilepsy', 'Calms the overactive signals in the brain that cause some seizures.'),
  m('morph', 'N', 'Morphine', 4, 'severe pain', 'A strong opioid for severe pain, kept under lock and key.'),
  m('levo', 'N', 'Levodopa with carbidopa', 5, 'Parkinson’s disease', 'The brain turns levodopa into dopamine, easing stiffness and tremor.'),

  m('salb', 'R', 'Salbutamol inhaler', 0, 'a wheeze', 'Relaxes the airways within minutes, so a wheeze eases.'),
  m('cetir', 'R', 'Cetirizine', 0, 'hay fever', 'Blocks histamine, the signal behind sneezing and itchy eyes.'),
  m('beclo', 'R', 'Beclometasone inhaler', 1, 'preventing asthma attacks', 'A steroid inhaler used every day to calm the airways.'),
  m('lorat', 'R', 'Loratadine', 2, 'hives and allergy', 'A once-daily antihistamine that rarely makes people sleepy.'),
  m('budf', 'R', 'Budesonide with formoterol', 3, 'asthma, as reliever and preventer', 'One inhaler that both calms the airways and opens them.'),
  m('tiot', 'R', 'Tiotropium inhaler', 4, 'COPD', 'Keeps the airways open for a whole day in long-term lung disease.'),

  m('ibu', 'M', 'Ibuprofen', 1, 'a sprain', 'Eases pain and swelling from inflammation. Best taken with food.'),
  m('diclo', 'M', 'Diclofenac gel', 2, 'a sore knee', 'An anti-inflammatory rubbed onto the joint, so less reaches the stomach.'),
  m('allo', 'M', 'Allopurinol', 3, 'preventing gout', 'Lowers uric acid so the crystals that cause gout stop forming.'),
  m('alen', 'M', 'Alendronic acid', 4, 'thin bones', 'Slows bone loss. Taken once a week, upright, before breakfast.'),

  m('hydc', 'D', 'Hydrocortisone cream', 2, 'an eczema flare', 'A mild steroid cream that calms red, itchy skin.'),
  m('clot', 'D', 'Clotrimazole cream', 2, 'athlete’s foot', 'Stops the fungus behind athlete’s foot from growing.'),
  m('emol', 'D', 'Emollient cream', 2, 'dry, itchy skin', 'Seals moisture into dry skin and calms the itch.'),
  m('ssd', 'D', 'Silver sulfadiazine', 3, 'a burn', 'An antibacterial cream that protects a burn while it heals.'),
  m('bpo', 'D', 'Benzoyl peroxide gel', 4, 'acne', 'Clears the bacteria and dead skin that block pores.'),

  m('al', 'P', 'Artemether with lumefantrine', 3, 'malaria', 'A combination built on artemisinin, from sweet wormwood. Three days of tablets.'),
  m('alb', 'P', 'Albendazole', 3, 'worms', 'One tablet clears most gut worms. Schools give it to whole classes.'),
  m('perm', 'P', 'Permethrin cream', 4, 'scabies', 'Kills the mites behind scabies. The whole household is treated together.'),
  m('prazi', 'P', 'Praziquantel', 4, 'schistosomiasis', 'Clears the blood flukes caught from infested fresh water.'),
  m('artes', 'P', 'Artesunate injection', 5, 'severe malaria', 'Works faster than quinine in severe malaria and saves more lives.'),

  m('iron', 'B', 'Ferrous sulfate', 4, 'iron-deficiency anaemia', 'Refills the body’s iron so it can make red blood cells again.'),
  m('folic', 'B', 'Folic acid', 4, 'pregnancy, from before conception', 'Taken early in pregnancy, it lowers the risk of spine defects in the baby.'),
  m('asp', 'B', 'Low-dose aspirin', 4, 'preventing clots after a heart attack', 'A small daily dose makes platelets less sticky.'),
  m('warf', 'B', 'Warfarin', 5, 'preventing clots', 'Thins the blood. Needs regular blood tests and care with food and other medicines.'),

  m('pred', 'H', 'Prednisolone', 5, 'a bad asthma flare', 'A steroid tablet that calms swollen airways over a few days.'),
  m('dexa', 'H', 'Dexamethasone', 5, 'severe COVID-19', 'An old, cheap steroid that a large trial showed saves lives in severe COVID-19.'),
  m('thyro', 'H', 'Levothyroxine', 5, 'an underactive thyroid', 'Replaces the thyroid hormone. One tablet each morning, for life.'),
];
export const MED = Object.fromEntries(MEDS.map(x => [x.id, x]));

export const NAMES = ['Bu Sari', 'Mr Okafor', 'Dewi', 'Mrs Patel', 'Pak Joko', 'Lena', 'Tom', 'Ayu', 'Grace', 'Mas Bayu', 'Nadia', 'Arif', 'Ibu Ratna', 'Kofi', 'Mei', 'Pak Umbu', 'Rambu', 'Hana'];

// How a prescription reaches her, unlocked by campus rank.
export const MODES = [
  { id: 0, name: 'Labelled', rank: 0, hint: 'Each slip shows its formulary colour. Match that colour.' },
  { id: 1, name: 'Formulary', rank: 1, hint: 'Only the medicine’s name. You say which class it sits in.' },
  { id: 2, name: 'Indication', rank: 2, hint: 'The patient says what it is for. You choose the medicine.' },
];

// Coins and healthy years one filled prescription is worth, before campus bonuses.
export const medCoins = med => 6 + 3 * med.tier;
export const medHealth = med => 1 + 0.4 * med.tier;
