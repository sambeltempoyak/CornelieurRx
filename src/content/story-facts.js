// What each storyline is about, and true stories behind it.
// `about` is the short paragraph on the story page; `facts` are real events,
// people and studies, one shown each time the page opens (they take turns).
// Each fact: [when, headline, what happened]. Numbers are kept to those the
// sources state plainly; where estimates differ the wording says "about".
export const STORY_FACTS = {
  flu: {
    about: 'Every winter the flu and its cousins come back a little changed. The shelf fills with medicines for fever and aches, for coughs and tight chests, and with the vaccine that has to be remade each year.',
    facts: [
      ['1918', 'The great influenza', 'About a third of the world caught it and an estimated 50 million people died. There was no vaccine and no antiviral: only nursing, rest and aspirin.'],
      ['1933', 'The virus is found', 'In London, Wilson Smith, Christopher Andrewes and Patrick Laidlaw passed human flu to ferrets and proved a virus caused it. Later a ferret sneezed on a researcher and gave it back.'],
      ['1952', 'The world starts watching', 'The WHO set up a network of laboratories to track flu strains. It still meets twice a year to choose what goes into the next vaccine.'],
      ['1957', 'A vaccine in four months', 'Maurice Hilleman read of a flu outbreak in Hong Kong in the newspaper, asked for a sample, and had 40 million doses made before the wave reached America.'],
      ['2005', 'A spice shortage', 'Oseltamivir was made from shikimic acid, taken from Chinese star anise. When countries stockpiled it against bird flu, the spice itself ran short.'],
      ['2009', 'The first pandemic in 41 years', 'On 11 June 2009 the WHO declared the H1N1 "swine flu" a pandemic, the first since 1968.'],
    ],
  },
  rain: {
    about: 'When the rains come, water goes where it should not. Dirty water brings diarrhoea, standing water breeds mosquitoes, and damp skin never quite dries.',
    facts: [
      ['1854', 'The Broad Street pump', 'John Snow mapped cholera deaths in Soho, London, and traced them to one water pump. The handle was taken off. It is the founding story of epidemiology.'],
      ['1897', 'The mosquito is caught', 'Ronald Ross, an army doctor in India, found the malaria parasite in the stomach of a mosquito. He won the Nobel Prize in 1902.'],
      ['1971', 'Salt, sugar and water', 'In refugee camps during the Bangladesh war, Dilip Mahalanabis ran out of drips and gave cholera patients a drink of salts and glucose. Deaths in his camp fell steeply.'],
      ['1978', 'The Lancet on that drink', 'The Lancet called oral rehydration "potentially the most important medical advance of this century". It has since saved tens of millions of lives.'],
      ['2004', 'Zinc joins the sachet', 'The WHO and UNICEF advised giving zinc with oral rehydration salts: it shortens a child\'s diarrhoea and helps prevent the next bout.'],
      ['1886', 'A fever from floodwater', 'Adolf Weil described a fever with jaundice in German farm workers. We call it leptospirosis; it still surges after floods, carried in water fouled by rats.'],
    ],
  },
  school: {
    about: 'A classroom shares everything. Within weeks of term starting come head lice, worms, sticky eyes and wheezy chests, and a queue of parents at the counter.',
    facts: [
      ['Each September', 'The September asthma spike', 'Canadian researchers found children\'s asthma admissions peak about two and a half weeks after school returns, year after year. Colds shared in class are the trigger.'],
      ['1902', 'The first school nurse', 'Lina Rogers was sent into four New York schools for a one-month trial. Within weeks the city made her post permanent: its first municipal school nurse.'],
      ['About 1700 BC', 'A wish carved on a comb', 'An ivory comb found at Lachish carries the oldest known sentence in an alphabet: a wish that the tusk may root out the lice of hair and beard.'],
      ['2004', 'Worm tablets and attendance', 'A study in Kenyan schools by Edward Miguel and Michael Kremer found that deworming children cut absence by about a quarter. Kremer later shared a Nobel Prize in economics.'],
      ['1969', 'The blue inhaler', 'Salbutamol, developed by David Jack\'s team at Allen and Hanburys in Hertfordshire, went on sale as Ventolin. It is still the reliever most children carry.'],
    ],
  },
  allergy: {
    about: 'When the grass and trees flower, the body of one person in four treats pollen as an enemy. Noses, eyes and skin flare, and for a few the reaction is an emergency.',
    facts: [
      ['1819', 'A doctor describes his own summer', 'John Bostock told a London medical society about the "summer catarrh" he had suffered every June since childhood. It was the first description of hay fever.'],
      ['1859', 'Pollen is proved guilty', 'Charles Blackley of Manchester, a sufferer himself, rubbed pollen into scratches on his skin and flew kites with sticky slides to count grains in the air.'],
      ['1906', 'The word "allergy"', 'The Viennese children\'s doctor Clemens von Pirquet coined it, for a body that reacts differently after meeting something once.'],
      ['1911', 'The first allergy injections', 'Leonard Noon at St Mary\'s Hospital, London, gave small rising doses of grass pollen extract. The same idea is used in clinics today.'],
      ['2016', 'Thunderstorm asthma', 'On 21 November a storm over Melbourne burst pollen grains into fine dust. Thousands struggled to breathe within hours and ten people died.'],
      ['1987', 'The adrenaline pen', 'The EpiPen was approved in the United States. Its inventor, Sheldon Kaplan, had first designed the injector for soldiers facing nerve agents.'],
    ],
  },
  heat: {
    about: 'A heatwave is the quietest disaster. Bodies lose water and salt, skin burns, hearts work harder, and it is the old and the alone who are most at risk.',
    facts: [
      ['2003', 'Europe\'s deadly August', 'The heatwave of summer 2003 caused about 70,000 extra deaths across Europe. Many were older people living alone in city flats.'],
      ['1995', 'Five days in Chicago', 'More than 700 people died in one July week. The study of who died, and why nobody checked on them, changed how cities plan for heat.'],
      ['2013', 'A city makes a plan', 'After a 2010 heatwave killed hundreds of people, Ahmedabad in India wrote South Asia\'s first heat action plan: early warnings, public advice, trained health workers.'],
      ['2022', 'Britain passes 40 degrees', 'On 19 July 2022 the United Kingdom recorded 40.3 °C at Coningsby in Lincolnshire, its first reading above 40.'],
      ['2024', 'Heat at the Hajj', 'More than 1,300 pilgrims died as temperatures in Mecca passed 51 °C. Most had no access to the cooled tents and transport.'],
    ],
  },
  feast: {
    about: 'After a season of rich food, drink and late nights, the body sends its bill: heartburn, a gouty toe, a heart that skips. The shelf answers with old remedies and newer ones.',
    facts: [
      ['1978', 'Holiday heart', 'The American doctor Philip Ettinger named "holiday heart syndrome": a racing, irregular heartbeat in otherwise healthy people after a weekend or holiday of heavy drinking.'],
      ['2018', 'Ten at night on Christmas Eve', 'A Swedish study of 283,000 heart attacks over sixteen years found the risk highest on Christmas Eve, peaking at about 10 pm.'],
      ['About 1500 BC', 'A crocus for the toe', 'The autumn crocus appears in the Egyptian Ebers papyrus for swollen joints. Its active part, colchicine, is still prescribed for gout.'],
      ['1984', 'The doctor who drank bacteria', 'To prove that a bacterium causes stomach ulcers, the Australian Barry Marshall swallowed a culture of it and fell ill. He and Robin Warren won the Nobel Prize in 2005.'],
      ['1976', 'The first acid blocker', 'Cimetidine, designed by James Black\'s team in England, cut stomach acid so well that ulcer surgery became rare. It was the first medicine to earn a billion dollars a year.'],
      ['1966', 'A medicine for gout', 'Allopurinol, from Gertrude Elion and George Hitchings, lowers the uric acid that causes gout. They shared a Nobel Prize in 1988.'],
    ],
  },
  exams: {
    about: 'Exams arrive with the pollen. Students sleep too little, stare at screens too long, drink too much coffee, and sneeze through the paper.',
    facts: [
      ['2007', 'Hay fever costs grades', 'A study of 1,834 British teenagers found those with hay fever symptoms on exam days had about 40% higher odds of dropping a grade, and more so if they took a drowsy antihistamine.'],
      ['1819', 'Goethe\'s coffee beans', 'The poet Goethe handed the young chemist Friedlieb Runge a box of coffee beans and asked what was in them. Runge isolated caffeine.'],
      ['1977', 'Steady hands for violinists', 'A Lancet study gave string players a beta blocker before performing. Their tremor eased and judges scored them higher. The medicine calms the body, not the mind.'],
      ['1908', 'A little stress helps', 'Robert Yerkes and John Dodson showed that performance rises with arousal up to a point, then falls. Psychologists still draw it as an upside-down U.'],
      ['1958', 'The hormone of darkness', 'Aaron Lerner at Yale isolated melatonin, the signal the brain sends when it gets dark. Bright screens late at night hold it back.'],
      ['1985', 'An antihistamine without the sleep', 'Terfenadine was the first antihistamine that did not make people drowsy. Safer successors such as loratadine and cetirizine followed.'],
    ],
  },
  newyear: {
    about: 'January is for resolutions made in the dark. People try to stop smoking, start running, and finally book the check-up they put off all last year.',
    facts: [
      ['1984', 'Winter blues get a name', 'Norman Rosenthal, a South African doctor who felt his mood sink in northern winters, described seasonal affective disorder and tested bright light as a treatment.'],
      ['1950', 'Smoking is caught', 'Richard Doll and Austin Bradford Hill published their study of London hospital patients in the BMJ: heavy smokers were far more likely to have lung cancer.'],
      ['1978', 'Nicotine without smoke', 'Nicotine gum, developed in Sweden by Ove Fernö after submarine crews switched to chewing tobacco, went on sale as Nicorette.'],
      ['2013', 'Dry January', 'The first official Dry January ran in Britain with a few thousand people. It began after Emily Robinson gave up alcohol for a month before a half marathon.'],
      ['1919', 'Sunlight in a lamp', 'In Berlin, Kurt Huldschinsky cured children of rickets with a mercury lamp. It led to the discovery of vitamin D, the one we run short of in winter.'],
      ['2009', 'A check-up at forty', 'England began the NHS Health Check, offering adults aged 40 to 74 a look at blood pressure, cholesterol and diabetes risk every five years.'],
    ],
  },
  travel: {
    about: 'A holiday carries the body somewhere it has never been: new mosquitoes, new food, a new time zone. A good travel bag is a small pharmacy.',
    facts: [
      ['1820', 'Quinine from the bark', 'The French pharmacists Pierre Pelletier and Joseph Caventou isolated quinine from cinchona bark. The bitter tonic the British drank against malaria in India became the gin and tonic.'],
      ['1972', 'A medicine from an old book', 'Tu Youyou, working in a secret Chinese project, found artemisinin in sweet wormwood after reading a 1,600-year-old recipe. She won the Nobel Prize in 2015.'],
      ['1937', 'The yellow fever vaccine', 'Max Theiler made the 17D vaccine that is still used. One dose protects for life, and some borders will not let you in without the yellow card that proves it.'],
      ['1947', 'A lucky trolley ride', 'At Johns Hopkins, a woman testing a new allergy medicine found she could ride the trolley without her lifelong travel sickness. The medicine became Dramamine.'],
      ['1946', 'DEET', 'The mosquito repellent DEET, developed in 1944 for the United States Army after jungle warfare, entered military use in 1946 and reached the public in 1957.'],
      ['1979', 'A patch behind the ear', 'The scopolamine patch for motion sickness was approved in the United States, the first medicine delivered through a skin patch.'],
    ],
  },
  haze: {
    about: 'When forests or cities burn, the smoke settles for days. The smallest particles reach deep into lungs and blood, and the shelf turns to inhalers, eye drops and heart medicines.',
    facts: [
      ['1952', 'The Great Smog of London', 'For five days in December coal smoke sat over the city. The government counted about 4,000 deaths, and later studies suggest about 12,000. The Clean Air Act followed in 1956.'],
      ['1948', 'Donora, Pennsylvania', 'Smog from a zinc works was trapped over the small town for five days. Twenty people died and nearly half the town fell ill. It began America\'s clean air laws.'],
      ['2015', 'Fires across Sumatra and Borneo', 'Smoke from burning forest and peat covered much of Southeast Asia for weeks. A Harvard and Columbia study estimated about 100,000 early deaths.'],
      ['1993', 'Six Cities', 'A Harvard study followed 8,000 adults in six American cities for years and found people in the dirtiest air died sooner. It turned attention to fine particles.'],
      ['2021', 'A stricter line', 'The WHO halved its guideline for fine particles in air. By its own count, almost everyone on Earth breathes air that is over the limit.'],
    ],
  },
  pilgrim: {
    about: 'When millions travel to one holy place, they bring their health with them. Crowds share coughs, heat strains hearts, feet blister, and long-term medicines must not run out.',
    facts: [
      ['1865', 'Cholera at Mecca', 'Cholera killed tens of thousands of pilgrims and travelled home with the survivors to Europe and beyond. Governments met in Constantinople the next year: an early step toward world health rules.'],
      ['2002', 'A vaccine at the border', 'After a meningitis outbreak spread from the Hajj in 2000, Saudi Arabia required every pilgrim to carry proof of the four-strain meningitis vaccine.'],
      ['2024', 'The hottest Hajj', 'More than 1,300 pilgrims died as the temperature in Mecca passed 51 °C. Most had travelled without permits and had no shelter.'],
      ['Every year', 'The largest group', 'Indonesia sends more Hajj pilgrims than any other country, over 200,000 a year. Each flight group travels with its own doctor and nurses.'],
      ['2013', 'A city for 55 days', 'For the Kumbh Mela at Allahabad, India built a temporary city with hospitals and clinics for tens of millions of pilgrims, then took it down again.'],
    ],
  },
  birth: {
    about: 'Most births go well, and a few medicines make the rest safe: iron for the blood, clean hands against infection, and a medicine that makes the womb contract and stops bleeding.',
    facts: [
      ['1847', 'Wash your hands', 'In Vienna, Ignaz Semmelweis made doctors wash in chlorinated lime before delivering babies. Deaths from childbed fever on his ward fell from 18% that April to under 2% by summer.'],
      ['1953', 'Oxytocin is made', 'Vincent du Vigneaud built oxytocin in the laboratory, the first hormone of its kind ever synthesised. He won the Nobel Prize two years later.'],
      ['1962', 'A medicine waits fifty years', 'Utako Okamoto and her husband invented tranexamic acid in Japan to stop bleeding after birth, but could not persuade doctors to test it.'],
      ['2017', 'The WOMAN trial', 'A trial in 20,000 women in 21 countries showed tranexamic acid cut deaths from bleeding after birth by about a third when given within three hours.'],
      ['2002', 'Magnesium for eclampsia', 'The Magpie trial in 33 countries found that magnesium sulfate, a very cheap medicine, halved the risk of eclampsia fits.'],
      ['1991', 'Folic acid', 'A British Medical Research Council trial showed folic acid before and in early pregnancy prevented about seven in ten cases of spina bifida in families at risk.'],
    ],
  },
  elders: {
    about: 'Growing old often means a kitchen drawer of medicines: one for the heart, one for the blood, one for the bones, one for the eyes. The art is in making them work together.',
    facts: [
      ['1785', 'The foxglove', 'William Withering of Birmingham published his careful account of foxglove for dropsy, after being asked his opinion of an old family recipe for it. Its descendant, digoxin, is still used.'],
      ['1991', 'The Beers list', 'The American geriatrician Mark Beers published a list of medicines that do more harm than good in older people. Pharmacists still check prescriptions against it.'],
      ['1955', 'Rat poison for a president', 'Warfarin, found in spoiled sweet clover that made cattle bleed, was first sold to kill rats. It became respectable when President Eisenhower took it after a heart attack.'],
      ['Late 1960s', 'Awakenings', 'Oliver Sacks gave the new medicine levodopa to patients frozen for decades after sleeping sickness, and watched them wake for a time. It remains the main treatment for Parkinson\'s disease.'],
      ['2008', 'STOPP and START', 'Doctors in Cork, Ireland, published two lists: medicines to stop in older people, and helpful ones that are often forgotten.'],
    ],
  },
  village: {
    about: 'Some parasites can only be beaten if everyone is treated at once. So once a year whole villages, sick or well, take the same tablets on the same day.',
    facts: [
      ['1987', 'As much as needed', 'Merck promised to give away ivermectin for river blindness, "as much as needed, for as long as needed". The programme is still running.'],
      ['2015', 'A Nobel for a soil microbe', 'Satoshi Ōmura found the microbe near a golf course in Japan; William Campbell turned its product into ivermectin. They shared the Nobel Prize.'],
      ['2017', 'Togo is first', 'Togo became the first country in sub-Saharan Africa to eliminate lymphatic filariasis, elephantiasis, as a public health problem.'],
      ['2012', 'The London Declaration', 'Drug companies, governments and charities met in London and pledged to control or eliminate ten neglected tropical diseases, with billions of donated tablets.'],
      ['Every October', 'The month of the tablet', 'Indonesia holds a yearly month in which districts where elephantiasis persists take the preventive tablets together.'],
      ['1986 to today', 'The guinea worm', 'A campaign led by the Carter Center has taken guinea worm from an estimated 3.5 million cases a year to a handful, with no vaccine and no medicine: mostly water filters and teaching.'],
    ],
  },
  diabetes: {
    about: 'Sugar that stays in the blood slowly harms vessels, eyes, nerves and feet. Caring for diabetes is never one medicine: it is a whole shelf, for life.',
    facts: [
      ['14 November', 'Why this day', 'World Diabetes Day is the birthday of Frederick Banting, who with Charles Best first drew insulin from a pancreas in Toronto in 1921.'],
      ['1922', 'Leonard Thompson', 'A fourteen-year-old boy dying in a Toronto hospital was the first person given insulin. He lived thirteen more years.'],
      ['1923', 'A patent for a dollar', 'Banting, Best and Collip assigned their insulin patent to the University of Toronto for a token one dollar, so that nobody could keep it from patients.'],
      ['1957', 'From a meadow flower', 'The French doctor Jean Sterne tested metformin, a medicine that grew out of research on the meadow plant goat\'s rue, and named it Glucophage, "sugar eater". It is now the first medicine most patients receive.'],
      ['1982', 'Insulin from bacteria', 'Human insulin made by engineered bacteria went on sale, the first medicine ever produced by genetic engineering. Until then insulin came from pigs and cattle.'],
      ['1969', 'The shape of insulin', 'After 35 years of work, Dorothy Hodgkin in Oxford mapped the structure of insulin with X-rays.'],
    ],
  },
  women: {
    about: 'From first periods to the menopause, women\'s health draws on many shelves at once: hormones, iron, pain relief, bone care and cancer screening.',
    facts: [
      ['1960', 'The pill', 'The United States approved the first contraceptive pill. Britain\'s health service began to offer it the following year.'],
      ['1865', 'A door through the apothecaries', 'Barred from medical schools, Elizabeth Garrett Anderson took the exam of the Society of Apothecaries in London and became the first woman to qualify as a doctor in Britain.'],
      ['1960', 'The woman who said no', 'Frances Kelsey, new at the American drug regulator, refused to approve thalidomide without better safety data. Her country was spared most of the tragedy.'],
      ['1962', 'A failed contraceptive', 'Tamoxifen was made at ICI in Cheshire by the chemist Dora Richardson as a hoped-for morning-after pill. It failed at that and became the most used breast cancer medicine.'],
      ['2002', 'A trial stops early', 'The Women\'s Health Initiative halted its trial of combined hormone therapy over risks. Use fell around the world overnight; later analysis showed a more balanced picture.'],
      ['2006', 'A vaccine against a cancer', 'The first vaccine against the virus that causes cervical cancer was approved. Harald zur Hausen, who found the link, won the Nobel Prize in 2008.'],
    ],
  },
  night: {
    about: 'On a Friday night the emergency department sees it all at once: an overdose, a crushing chest pain, a seizure, a child who cannot breathe. Each has a medicine that works in minutes.',
    facts: [
      ['1961', 'The antidote', 'Jack Fishman and Mozes Lewenstein patented naloxone. It reverses an opioid overdose within minutes, and is now carried by police and families.'],
      ['1988', 'Half an aspirin', 'The ISIS-2 trial in 17,187 patients showed that aspirin given during a heart attack cut deaths by about a quarter. It costs pennies.'],
      ['1937', 'Dial 999', 'London opened the world\'s first emergency telephone number on 30 June 1937.'],
      ['1965', 'A defibrillator in a van', 'Frank Pantridge in Belfast built a portable defibrillator powered by car batteries and put it in an ambulance. Heart care could now come to the patient.'],
      ['1879', 'Dynamite for the heart', 'William Murrell in London reported that nitroglycerin eased angina. Alfred Nobel, who made his fortune from it as an explosive, was later prescribed it himself.'],
      ['1970s', 'Saving the liver', 'Laurie Prescott\'s team in Edinburgh showed that acetylcysteine protects the liver after a paracetamol overdose if given in time.'],
    ],
  },
  outbreak: {
    about: 'A new infection fills the wards before anyone has a cure. What saves people at first is often simple: oxygen, fluids, careful nursing, and old medicines tested quickly and honestly.',
    facts: [
      ['2020', 'An old steroid', 'Within a hundred days the British RECOVERY trial showed that dexamethasone, a cheap steroid from 1957, cut deaths in ventilated Covid patients by about a third.'],
      ['1796', 'Jenner\'s experiment', 'Edward Jenner scratched cowpox from a milkmaid\'s hand into the arm of eight-year-old James Phipps. The word vaccine comes from vacca, the Latin for cow.'],
      ['1980', 'Smallpox is gone', 'The WHO declared smallpox eradicated, the only human disease ever wiped out. The last natural case was in Somalia in 1977.'],
      ['2003', 'The doctor who raised the alarm', 'Carlo Urbani, a WHO doctor in Hanoi, recognised SARS as a new disease and warned the world. He caught it and died within weeks.'],
      ['2014', 'Ebola in West Africa', 'The largest Ebola outbreak in history killed more than 11,000 people. A vaccine tested in Guinea during the outbreak proved highly protective.'],
      ['2020', 'The first dose', 'On 8 December 2020, Margaret Keenan, aged 90, received the first Covid vaccine given outside a trial, in Coventry, England.'],
    ],
  },
  cancer: {
    about: 'Treating cancer takes two kinds of medicine: those that attack the disease, and those that make the attack bearable by easing sickness, pain and infection.',
    facts: [
      ['1942', 'From a weapon to a medicine', 'At Yale, Louis Goodman and Alfred Gilman gave a relative of mustard gas to a man with lymphoma, and his tumours shrank. Chemotherapy began there.'],
      ['1948', 'Children in remission', 'In Boston, Sidney Farber gave a folic acid blocker to children with leukaemia and saw the first remissions, brief as they were.'],
      ['1965', 'An accident with platinum', 'Barnett Rosenberg was passing electric current through bacteria when they stopped dividing. The cause was platinum from his electrodes. Cisplatin went on to cure most testicular cancer.'],
      ['1967', 'The first modern hospice', 'Cicely Saunders, a nurse who became a doctor, opened St Christopher\'s Hospice in London and showed that regular morphine by mouth lets dying people live without pain.'],
      ['1971', 'A medicine from yew bark', 'Monroe Wall and Mansukh Wani reported the structure of taxol, found in the bark of the Pacific yew. It became one of the most used cancer medicines.'],
      ['2001', 'A pill aimed at one fault', 'Imatinib, for a form of leukaemia, was approved in 2001. It blocks the single faulty protein that drives the disease, and most patients now live for decades.'],
    ],
  },
  theatre: {
    about: 'One operation borrows from half the pharmacy: a medicine to sleep, one for pain, one to relax the muscles, one against infection, one against clots, one against sickness.',
    facts: [
      ['1846', 'Ether Day', 'On 16 October in Boston, the dentist William Morton put a patient to sleep with ether while a surgeon removed a tumour from his neck. The room is still called the Ether Dome.'],
      ['1804', 'Forty years earlier, in Japan', 'Hanaoka Seishū removed a breast cancer from a patient put to sleep with a herbal mixture he had spent twenty years developing.'],
      ['1853', 'Chloroform for the Queen', 'John Snow, the same doctor who traced cholera to a pump, gave Queen Victoria chloroform for the birth of Prince Leopold. Pain relief in labour became respectable.'],
      ['1867', 'Lister\'s carbolic', 'In Glasgow, Joseph Lister dressed wounds with carbolic acid and deaths after amputation fell sharply. Surgery became clean.'],
      ['1942', 'An arrow poison', 'In Montreal, Harold Griffith used curare, the South American arrow poison, to relax a patient\'s muscles during surgery. Anaesthesia has used its descendants ever since.'],
      ['2008', 'A checklist', 'The WHO published a one-page surgical safety checklist. In its first study, across eight hospitals worldwide, deaths after surgery fell by almost half.'],
    ],
  },
};
