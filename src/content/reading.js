// The reading list on her desk: every page and paper the game leans on, by shelf, and some to go further.
// What a part of the game cites is taken from that part itself, so the list cannot fall behind it; what is written here is
// what no other file keeps: the pages behind the counter's storylines, the statues, the money, the making, and further reading.
// Fetched only when the books are opened (it brings the medicines' papers with it).
// A reading is [reference, address or PubMed number, 1 when only its library record was open to us, not its text].
import { SOURCES, sourceOf, pageName } from './sources.js';
import { CASES } from './cases.js';
import { PILLARS } from './pillars.js';
import { CLASSES, MEDS } from './formulary.js';
import { SHEET } from './sheet-data.js';
import { EARNS } from './earns.js';
import { PLUSHIES } from './plushies.js';
import { SHOPS } from '../ui/shop-art.js';
import { JEWELS } from './jewels.js';
import { CITY } from '../ui/buildings/city.js';
import { CITY_STORIES } from './city-stories.js';
import { PAPERS as BUILT, HISTORY } from './paper-links.js';
import { CARDS } from './investment-cards.js';
import { HERBS } from './herbs.js';
import { NOTES, PAPERS, KIND, WHO_LIST } from './herb-notes.js';
import { PAPERS as MED_PAPERS, STORIES, paperUrl } from './medicine-stories.js';
import { TOOLS } from './tools.js';
import { TOOL_NOTES, SOURCES as TOOL_SOURCES } from './tool-notes.js';

const at = id => (/^http/.test(id) ? id : /^PMC/.test(id) ? `https://pmc.ncbi.nlm.nih.gov/articles/${id}/` : `https://pubmed.ncbi.nlm.nih.gov/${id}/`);
const W = 'https://en.wikipedia.org/wiki/';

// further reading beside the dilemmas, by the ladder they belong to
const DILEMMAS = {
  rnd: [
    ["Hubrecht RC, Carter E (2019). The 3Rs and Humane Experimental Technique: Implementing Change. Animals 9(10):E754.", "PMC6826930"],
    ["Knauf S, Abel L, Hallmaier-Wacker LK (2019). The Nagoya protocol and research on emerging infectious diseases. Bulletin of the World Health Organization 97(6):379.", "PMC6560375"],
    ["Vecchio I, Tornali C, Bragazzi NL et al. (2018). The Discovery of Insulin: An Important Milestone in the History of Medicine. Frontiers in endocrinology 9:613.", "PMC6205949"],
    ["Vargesson N (2015). Thalidomide-induced teratogenesis: history and mechanisms. Birth defects research. Part C, Embryo today 105(2):140-156.", "PMC4737249"]],
  clinical: [
    ["Echt DS, Liebson PR, Mitchell LB et al. (1991). Mortality and morbidity in patients receiving encainide, flecainide, or placebo. The Cardiac Arrhythmia Suppression Trial. The New England journal of medicine 324(12):781-788.", "1900101"],
    ["PREVAIL II Writing Group, Multi-National PREVAIL II Study Team, Davey RT et al. (2016). A Randomized, Controlled Trial of ZMapp for Ebola Virus Infection. The New England journal of medicine 375(15):1448-1456.", "PMC5086427"],
    ["Killingley B, Mann AJ, Kalinova M et al. (2022). Safety, tolerability and viral kinetics during SARS-CoV-2 human challenge in young adults. Nature medicine 28(5):1031-1041.", "35361992"],
    ["Waggoner MR, Lyerly AD (2022). Clinical trials in pregnancy and the \"shadows of thalidomide\": Revisiting the legacy of Frances Kelsey. Contemporary clinical trials 119:106806.", "PMC9420797"]],
  cmc: [
    ["Kishimoto TK, Viswanathan K, Ganguly T et al. (2008). Contaminated heparin associated with adverse clinical events and activation of the contact system. The New England journal of medicine 358(23):2457-2467.", "PMC3778681"],
    ["Schier JG, Rubin CS, Miller D et al. (2009). Medication-associated diethylene glycol mass poisoning: a review and discussion on the origin of contamination. Journal of public health policy 30(2):127-143.", "19597445"],
    ["Martin JP, Lloyd J (2005). The key role of vaccine vial monitors in routine and mass immunisation. Journal of the Indian Medical Association 103(12):686-687.", "16821666"]],
  regulatory: [
    ["Pottegård A, Kristensen KB, Ernst MT et al. (2018). Use of N-nitrosodimethylamine (NDMA) contaminated valsartan products and risk of cancer: Danish nationwide cohort study. BMJ 362:k3851.", "PMC6134800"],
    ["Gyawali B, Hey SP, Kesselheim AS (2019). Assessment of the Clinical Benefit of Cancer Drugs Receiving Accelerated Approval. JAMA internal medicine 179(7):906-913.", "PMC6547118"],
    ["Greene JA, Podolsky SH (2012). Reform, regulation, and pharmaceuticals: the Kefauver-Harris Amendments at 50. The New England journal of medicine 367(16):1481-1483.", "PMC4101807"]],
  commercial: [
    ["Gilbody S, Wilson P, Watt I (2005). Benefits and harms of direct to consumer advertising: a systematic review. Quality & safety in health care 14(4):246-250.", "PMC1744049"],
    ["’t Hoen EF, Veraldi J, Veraldi J et al. (2018). Medicine procurement and the use of flexibilities in the Agreement on Trade-Related Aspects of Intellectual Property Rights, 2001-2016. Bulletin of the World Health Organization 96(3):185-193.", "PMC5840629"],
    ["’t Hoen EFM, Boulet P, Baker BK (2017). Data exclusivity exceptions and compulsory licensing to promote generic medicines in the European Union: A proposal for greater coherence in European pharmaceutical legislation. Journal of pharmaceutical policy and practice 10:19.", "PMC5490222"],
    ["Alpern JD, Stauffer WM, Kesselheim AS (2014). High-cost generic drugs: implications for patients and policymakers. The New England journal of medicine 371(20):1859-1862.", "25390739"],
    ["Moon S, Jambert E, Childs M et al. (2011). A win-win solution?: A critical analysis of tiered pricing to improve access to medicines in developing countries. Globalization and health 7:39.", "PMC3214768"],
    ["Cookson R, Mirelman AJ, Griffin S et al. (2017). Using Cost-Effectiveness Analysis to Address Health Equity Concerns. Value in health 20(2):206-212.", "PMC5340318"]],
  supply: [
    ["Bero L, Carson B, Moller H et al. (2010). To give is better than to receive: compliance with WHO guidelines for drug donations during 2000-2008. Bulletin of the World Health Organization 88(12):922-929.", "PMC2995193"],
    ["Ozawa S, Evans DR, Bessias S et al. (2018). Prevalence and Estimated Economic Burden of Substandard and Falsified Medicines in Low- and Middle-Income Countries: A Systematic Review and Meta-analysis. JAMA network open 1(4):e181662.", "PMC6324280"],
    ["Nisingizwe MP, Ndishimye P, Swaibu K et al. (2022). Effect of unmanned aerial vehicle (drone) delivery on blood product delivery time and wastage in Rwanda: a retrospective, cross-sectional study and time series analysis. The Lancet. Global health 10(4):e564-e569.", "35303465"]],
  lnd: [
    ["Tonna AP, Stewart D, West B et al. (2007). Pharmacist prescribing in the UK - a literature review of current practice and research. Journal of clinical pharmacy and therapeutics 32(6):545-556.", "18021331"]],
  medaffairs: [
    ["Fickweiler F, Fickweiler W, Urbach E (2017). Interactions between physicians and the pharmaceutical industry generally and sales representatives specifically and their association with physicians’ attitudes and prescribing habits: a systematic review. BMJ open 7(9):e016408.", "PMC5623540"],
    ["Meador KJ, Baker GA, Browning N et al. (2009). Cognitive function at 3 years of age after fetal exposure to antiepileptic drugs. The New England journal of medicine 360(16):1597-1605.", "PMC2737185"],
    ["Ross JS, Hill KP, Egilman DS et al. (2008). Guest authorship and ghostwriting in publications related to rofecoxib: a case study of industry documents from rofecoxib litigation. JAMA 299(15):1800-1812.", "18413874"],
    ["Van Zee A (2009). The promotion and marketing of oxycontin: commercial triumph, public health tragedy. American journal of public health 99(2):221-227.", "18799767"]],
};

// the counter: the year and the story told in each season, and the page it was read on (a bare name is a Wikipedia page)
const SEASONS = {
  flu: [
    ["1918: The great influenza", "Spanish_flu"],
    ["1933: The virus is found", "Wilson_Smith"],
    ["1952: The world starts watching", "Influenza"],
    ["1957: A vaccine in four months", "Maurice_Hilleman"],
    ["2005: A spice shortage", "Oseltamivir"],
    ["2009: The first pandemic in 41 years", "2009_swine_flu_pandemic"]],
  rain: [
    ["1854: The Broad Street pump", "1854_Broad_Street_cholera_outbreak"],
    ["1897: The mosquito is caught", "Ronald_Ross"],
    ["1971: Salt, sugar and water", "Oral_rehydration_therapy"],
    ["1978: The Lancet on that drink", "Oral_rehydration_therapy"],
    ["2004: Zinc joins the sachet", "Oral_rehydration_therapy"],
    ["1886: A fever from floodwater", "Leptospirosis"]],
  school: [
    ["Each September: The September asthma spike", "https://experts.mcmaster.ca/scholarly-works/1527287"],
    ["1902: The first school nurse", "https://henrystreet.org/news/latest-news/school-nursing-120th-anniversary"],
    ["About 1700 BC: A wish carved on a comb", "https://archaeology.org/issues/march-april-2023/digs-discoveries/digs-israel-canaanite-comb-alphabet/"],
    ["2004: Worm tablets and attendance", "Michael_Kremer"],
    ["1969: The blue inhaler", "Salbutamol"]],
  allergy: [
    ["1819: A doctor describes his own summer", "John_Bostock_(physician)"],
    ["1859: Pollen is proved guilty", "Allergic_rhinitis"],
    ["1906: The word \"allergy\"", "Clemens_von_Pirquet"],
    ["1911: The first allergy injections", "Allergen_immunotherapy"],
    ["2016: Thunderstorm asthma", "Thunderstorm_asthma"],
    ["1987: The adrenaline pen", "Epinephrine_autoinjector"]],
  heat: [
    ["2003: Europe’s deadly August", "2003_European_heatwave"],
    ["1995: Five days in Chicago", "1995_Chicago_heat_wave"],
    ["2013: A city makes a plan", "https://www.nrdc.org/press-releases/indian-city-launches-first-ever-heat-wave-preparation-and-warning-system"],
    ["2022: Britain passes 40 degrees", "2022_United_Kingdom_heatwaves"],
    ["2024: Heat at the Hajj", "https://www.npr.org/2024/06/21/nx-s1-5013582/hajj-heat-deaths-saudi-arabia"]],
  feast: [
    ["1978: Holiday heart", "Holiday_heart_syndrome"],
    ["2018: Ten at night on Christmas Eve", "https://www.eurekalert.org/news-releases/768791"],
    ["About 1500 BC: A crocus for the toe", "Colchicine"],
    ["1984: The doctor who drank bacteria", "Barry_Marshall"],
    ["1976: The first acid blocker", "Cimetidine"],
    ["1966: A medicine for gout", "Gertrude_B._Elion"]],
  exams: [
    ["2007: Hay fever costs grades", "https://www.research.ed.ac.uk/en/publications/seasonal-allergic-rhinitis-is-associated-with-a-detrimental-effec/"],
    ["1819: Goethe’s coffee beans", "Friedlieb_Ferdinand_Runge"],
    ["1977: Steady hands for violinists", "https://pmc.ncbi.nlm.nih.gov/articles/PMC1507916"],
    ["1908: A little stress helps", "Yerkes–Dodson_law"],
    ["1958: The hormone of darkness", "Melatonin"],
    ["1985: An antihistamine without the sleep", "Terfenadine"]],
  newyear: [
    ["1984: Winter blues get a name", "Seasonal_affective_disorder"],
    ["1950: Smoking is caught", "Richard_Doll"],
    ["1978: Nicotine without smoke", "Nicorette"],
    ["2013: Dry January", "https://alcoholchange.org.uk/get-involved/campaigns/dry-january/about-dry-january"],
    ["1919: Sunlight in a lamp", "Kurt_Huldschinsky"],
    ["2009: A check-up at forty", "NHS_Health_Check"]],
  travel: [
    ["1820: Quinine from the bark", "Quinine"],
    ["1972: A medicine from an old book", "Tu_Youyou"],
    ["1937: The yellow fever vaccine", "Yellow_fever_vaccine"],
    ["1947: A lucky trolley ride", "Dimenhydrinate"],
    ["1946: DEET", "DEET"],
    ["1979: A patch behind the ear", "Transdermal_patch"]],
  haze: [
    ["1952: The Great Smog of London", "Great_Smog_of_London"],
    ["1948: Donora, Pennsylvania", "1948_Donora_smog"],
    ["2015: Fires across Sumatra and Borneo", "https://seas.harvard.edu/news/2016/09/smoke-2015-indonesian-fires-may-have-caused-100000-premature-deaths"],
    ["1993: Six Cities", "Harvard_Six_Cities_study"],
    ["2021: A stricter line", "Air_quality_guideline"]],
  pilgrim: [
    ["1865: Cholera at Mecca", "1863–1875_cholera_pandemic"],
    ["2002: A vaccine at the border", "https://wwwnc.cdc.gov/eid/article/9/6/02-0565"],
    ["2024: The hottest Hajj", "https://www.npr.org/2024/06/21/nx-s1-5013582/hajj-heat-deaths-saudi-arabia"],
    ["Every year: The largest group", "Hajj"],
    ["2013: A city for 55 days", "Kumbh_Mela"]],
  birth: [
    ["1847: Wash your hands", "Ignaz_Semmelweis"],
    ["1953: Oxytocin is made", "Vincent_du_Vigneaud"],
    ["1962: A medicine waits fifty years", "https://lshtm.ac.uk/newsevents/news/2017/woman-trial-results"],
    ["2017: The WOMAN trial", "https://lshtm.ac.uk/newsevents/news/2017/woman-trial-results"],
    ["2002: Magnesium for eclampsia", "https://eurekalert.org/news-releases/773319"],
    ["1991: Folic acid", "https://www.sjsu.edu/faculty/gerstman/hs261/Lancet1991-338-8760-131-137.htm"]],
  elders: [
    ["1785: The foxglove", "William_Withering"],
    ["1991: The Beers list", "Beers_criteria"],
    ["1955: Rat poison for a president", "Warfarin"],
    ["Late 1960s: Awakenings", "Awakenings_(book)"],
    ["2008: STOPP and START", "https://pmc.ncbi.nlm.nih.gov/articles/PMC2810806"]],
  village: [
    ["1987: As much as needed", "Ivermectin"],
    ["2015: A Nobel for a soil microbe", "Ivermectin"],
    ["2017: Togo is first", "https://www.who.int/news/item/08-04-2017-togo-first-country-in-sub-saharan-africa-to-eliminate-lymphatic-filariasis"],
    ["2012: The London Declaration", "London_Declaration_on_Neglected_Tropical_Diseases"],
    ["Every October: The month of the tablet", "https://kemkes.go.id/eng/bulan-oktober-jangan-lupa-minum-obat-pencegah-kaki-gajah-satu-kali-setahun"],
    ["1986 to today: The guinea worm", "Eradication_of_dracunculiasis"]],
  diabetes: [
    ["14 November: Why this day", "Insulin"],
    ["1922: Leonard Thompson", "Insulin"],
    ["1923: A patent for a dollar", "Insulin"],
    ["1957: From a meadow flower", "Metformin"],
    ["1982: Insulin from bacteria", "Insulin"],
    ["1969: The shape of insulin", "Insulin"]],
  women: [
    ["1960: The pill", "Combined_oral_contraceptive_pill"],
    ["1865: A door through the apothecaries", "Elizabeth_Garrett_Anderson"],
    ["1960: The woman who said no", "Thalidomide_scandal"],
    ["1962: A failed contraceptive", "Tamoxifen"],
    ["2002: A trial stops early", "Women's_Health_Initiative"],
    ["2006: A vaccine against a cancer", "HPV_vaccine"]],
  night: [
    ["1961: The antidote", "Naloxone"],
    ["1988: Half an aspirin", "https://www.acc.org/latest-in-cardiology/clinical-trials/2010/02/23/19/08/isis2"],
    ["1937: Dial 999", "999_(emergency_telephone_number)"],
    ["1965: A defibrillator in a van", "Frank_Pantridge"],
    ["1879: Dynamite for the heart", "William_Murrell_(physician)"],
    ["1970s: Saving the liver", "https://pmc.ncbi.nlm.nih.gov/articles/PMC1597048"]],
  outbreak: [
    ["2020: An old steroid", "RECOVERY_Trial"],
    ["1796: Jenner’s experiment", "Edward_Jenner"],
    ["1980: Smallpox is gone", "Smallpox"],
    ["2003: The doctor who raised the alarm", "Carlo_Urbani"],
    ["2014: Ebola in West Africa", "Western_African_Ebola_epidemic"],
    ["2020: The first dose", "Margaret_Keenan"]],
  cancer: [
    ["1942: From a weapon to a medicine", "History_of_cancer_chemotherapy"],
    ["1948: Children in remission", "History_of_cancer_chemotherapy"],
    ["1965: An accident with platinum", "History_of_cancer_chemotherapy"],
    ["1967: The first modern hospice", "Cicely_Saunders"],
    ["1971: A medicine from yew bark", "History_of_cancer_chemotherapy"],
    ["2001: A pill aimed at one fault", "Imatinib"]],
  theatre: [
    ["1846: Ether Day", "Ether_Dome"],
    ["1804: Forty years earlier, in Japan", "History_of_general_anesthesia"],
    ["1853: Chloroform for the Queen", "History_of_general_anesthesia"],
    ["1867: Lister’s carbolic", "Joseph_Lister"],
    ["1942: An arrow poison", "Harold_Griffith"],
    ["2008: A checklist", "WHO_Surgical_Safety_Checklist"]],
};
const SEASONS_MORE = {
  flu: [
    ["Taubenberger JK, Morens DM (2006). 1918 Influenza: the mother of all pandemics. Emerging infectious diseases 12(1):15-22.", "PMC3291398"]],
  rain: [
    ["Cox FE (2010). History of the discovery of the malaria parasites and their vectors. Parasites & vectors 3(1):5.", "PMC2825508"]],
  school: [
    ["Johnston NW, Johnston SL, Norman GR et al. (2006). The September epidemic of asthma hospitalization: school children as disease vectors. The Journal of allergy and clinical immunology 117(3):557-562.", "16522453"]],
  allergy: [
    ["Walker S, Khan-Wasti S, Fletcher M et al. (2007). Seasonal allergic rhinitis is associated with a detrimental effect on examination performance in United Kingdom teenagers: case-control study. The Journal of allergy and clinical immunology 120(2):381-387.", "17560637"],
    ["Hurwitz SH (1929). The lure of medical history: John Bostock (1773-1846): Author of the First Clinical Description of Hay Fever. California and western medicine 31(2):137-138.", "PMC1657091", 1]],
  exams: [
    ["Neftel KA, Adler RH, Käppeli L et al. (1982). Stage fright in musicians: a model illustrating the effect of beta blockers. Psychosomatic medicine 44(5):461-469.", "6129674"]],
  newyear: [
    ["Doll R, Hill AB (1950). Smoking and carcinoma of the lung; preliminary report. British medical journal 2(4682):739-748.", "PMC2038856", 1]],
  birth: [
    ["WOMAN Trial Collaborators (2017). Effect of early tranexamic acid administration on mortality, hysterectomy, and other morbidities in women with post-partum haemorrhage (WOMAN): an international, randomised, double-blind, placebo-controlled trial. Lancet 389(10084):2105-2116.", "PMC5446563"],
    ["Best M, Neuhauser D (2004). Ignaz Semmelweis and the birth of infection control. Quality & safety in health care 13(3):233-234.", "PMC1743827", 1]],
  elders: [
    ["Masnoon N, Shakib S, Kalisch-Ellett L et al. (2017). What is polypharmacy? A systematic review of definitions. BMC geriatrics 17(1):230.", "PMC5635569"]],
  village: [
    ["Crump A, Ōmura S (2011). Ivermectin, ’wonder drug’ from Japan: the human use perspective. Proceedings of the Japan Academy. Series B, Physical and biological sciences 87(2):13-28.", "PMC3043740"]],
  night: [
    ["Randomised trial of intravenous streptokinase, oral aspirin, both, or neither among 17,187 cases of suspected acute myocardial infarction: ISIS-2. ISIS-2 (Second International Study of Infarct Survival) Collaborative Group. Lancet 2(8607):349-360.", "2899772"]],
  outbreak: [
    ["Riedel S (2005). Edward Jenner and the history of smallpox and vaccination. Proceedings (Baylor University. Medical Center) 18(1):21-25.", "PMC1200696", 1],
    ["The Discovery of Penicillin—New Insights After More Than 75 Years of Clinical Use. Emerging infectious diseases 23(5):849-853.", "PMC5403050"]],
  cancer: [
    ["Brown JR, Thornton JL (1957). Percivall Pott (1714-1788) and chimney sweepers’ cancer of the scrotum. British journal of industrial medicine 14(1):68-70.", "PMC1037746", 1]],
};

// two shelves of their own: [group, keys in sources.js, further reading]
const PAST = [
  ["The profession", 'apothecaries rps ucl-pharmacy pcp usp fip ucsf-9th'.split(' '), [
      ["Hepler CD, Strand LM (1990). Opportunities and responsibilities in pharmaceutical care. American journal of hospital pharmacy 47(3):533-543.", "2316538"]
  ]],
  ["Quinine and empire", 'kinabureau kina-bandung kimia-farma'.split(' '), [
      ["Roersch van der Hoogte A, Pieters T (2014). Science in the service of colonial agro-industrialism: the case of cinchona cultivation in the Dutch and British East Indies, 1852-1900. Studies in history and philosophy of biological and biomedical sciences 47 Pt A:12-22.", "24981994"],
      ["Goss A (2014). Building the world’s supply of quinine: Dutch colonialism and the origins of a global pharmaceutical industry. Endeavour 38(1):8-18.", "24287061"],
      ["Gachelin G, Garner P, Ferroni E et al. (2017). Evaluating Cinchona bark and quinine for treating and preventing malaria. Journal of the Royal Society of Medicine 110(1):31-40.", "PMC5298425", 1]
  ]],
  ["Plants and those who knew them", 'kew-jodrell nobel-tu hortus-medicus jamu-gendong'.split(' '), [
      ["Atanasov AG, Waltenberger B, Pferschy-Wenzig EM et al. (2015). Discovery and resupply of pharmacologically active plant-derived natural products: A review. Biotechnology advances 33(8):1582-1614.", "PMC4748402"],
      ["Newman DJ, Cragg GM (2020). Natural Products as Sources of New Drugs over the Nearly Four Decades from 01/1981 to 09/2019. Journal of natural products 83(3):770-803.", "32162523"],
      ["Hartsock JA, Halverson CME (2023). Lost in translation: the history of the Ebers Papyrus and Dr. Carl H. von Klein. Journal of the Medical Library Association 111(4):844-851.", "PMC10621680"],
      ["Staub PO, Casu L, Leonti M (2016). Back to the roots: A quantitative survey of herbal drugs in Dioscorides’ De Materia Medica (ex Matthioli, 1568). Phytomedicine 23(10):1043-1052.", "27444350"],
      ["Limyati DA, Juniar BL (1998). Jamu Gendong, a kind of traditional medicine in Indonesia: the microbial contamination of its raw materials and endproduct. Journal of ethnopharmacology 63(3):201-208.", "10030724"],
      ["Widyowati R, Agil M (2018). Chemical Constituents and Bioactivities of Several Indonesian Plants Typically Used in Jamu. Chemical & pharmaceutical bulletin 66(5):506-518.", "29710047"]
  ]],
  ["Chance, dye and chemistry", 'aspirin insulin warfarin who-ors'.split(' '), [
      ["Winau F, Westphal O, Winau R (2004). Paul Ehrlich: in search of the magic bullet. Microbes and infection 6(8):786-789.", "15207826"],
      ["Gelpi A, Gilbertson A, Tucker JD (2015). Magic bullet: Paul Ehrlich, Salvarsan and the birth of venereology. Sexually transmitted infections 91(1):68-69.", "PMC4318855"],
      ["Cova TFGG, Pais AACC, Seixas de Melo JS (2017). Reconstructing the historical synthesis of mauveine from Perkin and Caro: procedure and details. Scientific reports 7(1):6806.", "PMC5533699"],
      ["Goldstein I, Burnett AL, Rosen RC et al. (2019). The Serendipitous Story of Sildenafil: An Unexpected Oral Therapy for Erectile Dysfunction. Sexual medicine reviews 7(1):115-128.", "30301707"]
  ]],
  ["How medicine learned to test itself", 'lind mrc-strep helsinki kefauver cochrane solidarity'.split(' '), [
      ["Bhatt A (2010). Evolution of clinical research: a history before and beyond James Lind. Perspectives in clinical research 1(1):6-10.", "PMC3149409"],
      ["Sackett DL, Rosenberg WM, Gray JA et al. (1996). Evidence based medicine: what it is and what it isn’t. BMJ 312(7023):71-72.", "PMC2349778", 1],
      ["Benedetti F, Shaibani A (2025). A brief history of placebo. Handbook of clinical neurology 213:3-15.", "41161967"],
      ["Milne I (2012). Who was James Lind, and what exactly did he achieve. Journal of the Royal Society of Medicine 105(12):503-508.", "PMC3536506", 1]
  ]],
  ["What a name tells", 'who-atc inn-stems'.split(' '), []],
];
const ACCESS = [
  ["Essential medicines", 'who-access mds3 who-eml who-pq tanahashi serum'.split(' '), []],
  ["What a year of health may cost", 'nice-threshold value-flower wasir hitap recovery nms'.split(' '), [
      ["Weinstein MC, Stason WB (1977). Foundations of cost-effectiveness analysis for health and medical practices. The New England journal of medicine 296(13):716-721.", "402576"],
      ["Teerawattananon Y, Tantivess S, Yothasamut J et al. (2009). Historical development of health technology assessment in Thailand. International journal of technology assessment in health care 25 Suppl 1:241-252.", "19527543"]
  ]],
  ["What a medicine costs to make, and to buy", 'cipla gavi-amc nhs-subscription vandoros eu-orphan'.split(' '), [
      ["DiMasi JA, Grabowski HG, Hansen RW (2016). Innovation in the pharmaceutical industry: New estimates of R&D costs. Journal of health economics 47:20-33.", "26928437"],
      ["Wouters OJ, McKee M, Luyten J (2020). Estimated Research and Development Investment Needed to Bring a New Medicine to Market, 2009-2018. JAMA 323(9):844-853.", "PMC7054832"]
  ]],
  ["Indonesia", 'posyandu biofarma who-aki-indonesia'.split(' '), [
      ["Agustina R, Dartanto T, Sitompul R et al. (2019). Universal health coverage in Indonesia: concept, progress, and challenges. Lancet 393(10166):75-102.", "30579611"],
      ["Fanda RB, Probandari A, Yuniar Y et al. (2024). The availability of essential medicines in primary health centres in Indonesia: achievements and challenges across the archipelago. The Lancet regional health. Southeast Asia 22:100345.", "PMC10934320"],
      ["Maria V, Tjandrawidjaya WN, Rahmawati A et al. (2025). Are quality medicines affordable? Evidence from a large survey of medicine price and quality in Indonesia. BMJ global health 10(5):e015416.", "PMC12104911"],
      ["Umar TP, Jain N, Azis H (2023). Endemic rise in cases of acute kidney injury in children in Indonesia and Gambia: what is the likely culprit and why? Kidney international 103(3):444-447.", "36639266"],
      ["Hidayati EL, Fahlevi R, Puspitasari HA et al. (2024). Emerging progressive atypical acute kidney injury in young children linked to ethylene glycol and diethylene glycol intoxication. Pediatric nephrology 39(3):897-904.", "37755463"]
  ]],
  ["The road and the cold", 'who-epi zipline last-mile unicef-supply who-donations ors-owid dndi'.split(' '), [
      ["Yadav P (2015). Health Product Supply Chains in Developing Countries: Diagnosis of the Root Causes of Underperformance and an Agenda for Reform. Health systems and reform 1(2):142-154.", "31546312"]
  ]],
  ["Safety and resistance", 'who-pidm who-sf amr-unga elixir'.split(' '), [
      ["Antimicrobial Resistance Collaborators (2022). Global burden of bacterial antimicrobial resistance in 2019: a systematic analysis. Lancet 399(10325):629-655.", "PMC8841637"],
      ["Elliott RA, Camacho E, Jankovic D et al. (2021). Economic analysis of the prevalence and clinical and economic burden of medication error in England. BMJ quality & safety 30(2):96-105.", "32527980"]
  ]],
  ["The pharmacist at the counter", 'nhs-az nms who-code'.split(' '), [
      ["Brown TJ, Todd A, O’Malley C et al. (2016). Community pharmacy-delivered interventions for public health priorities: a systematic review of interventions for alcohol reduction, smoking cessation and weight management, including meta-analysis for smoking cessation. BMJ open 6(2):e009828.", "PMC4780058"],
      ["Isenor JE, Edwards NT, Alia TA et al. (2016). Impact of pharmacists as immunizers on vaccination rates: A systematic review and meta-analysis. Vaccine 34(47):5708-5723.", "27765379"]
  ]],
];

// the statues she jogs past, each read again on its page on 25 Dec 2026 (sculptor, place, year)
const STATUES = [
  ['Florence Nightingale and Blind Patriotism', 'List_of_public_art_in_St_James%27s'], ['Mary Seacole', 'Statue_of_Mary_Seacole'], ['Edward Jenner', 'Statue_of_Edward_Jenner,_London'],
  ['The Edith Cavell Memorial', 'Edith_Cavell_Memorial'], ['The Broad Street pump', 'Broadwick_Street'], ['Peter Pan and Physical Energy', 'List_of_public_art_in_Kensington_Gardens'],
  ['Hodge', 'Hodge_(cat)'], ['The Shaftesbury Memorial Fountain', 'Shaftesbury_Memorial_Fountain'], ['Paddington Bear', 'Statue_of_Paddington_Bear'],
  ['The Meeting Place', 'The_Meeting_Place_(sculpture)'], ['Boadicea and Her Daughters', 'Boadicea_and_Her_Daughters'], ['Sherlock Holmes', 'Statue_of_Sherlock_Holmes,_London'],
  ['The South Bank Lion', 'South_Bank_Lion'], ['Newton', 'Newton_(Paolozzi)'], ['Nelson’s Column', 'Nelson%27s_Column'], ['Millicent Fawcett', 'Statue_of_Millicent_Fawcett'],
  ['Cleopatra’s Needle', 'Cleopatra%27s_Needle,_London'], ['John Betjeman', 'Statue_of_John_Betjeman'], ['Allies', 'Allies_(sculpture)'], ['The Victoria Memorial', 'Victoria_Memorial,_London'],
  ['The Temple Bar Memorial', 'Temple_Bar,_London'], ['The Burghers of Calais', 'The_Burghers_of_Calais'], ['Wellington Arch', 'Wellington_Arch'], ['Traffic Light Tree', 'Traffic_Light_Tree'],
  ['The Albert Memorial', 'Albert_Memorial'], ['The Chelsea Physic Garden, where Sir Hans Sloane stands', 'Chelsea_Physic_Garden']];
const BODY = [
    ["Murphy MLM, Janicki-Deverts D, Cohen S (2018). Receiving a hug is associated with the attenuation of negative mood that occurs on days with interpersonal conflict. PLoS one 13(10):e0203522.", "PMC6169869"],
    ["Pedisic Z, Shrestha N, Kovalchik S et al. (2020). Is running associated with a lower risk of all-cause, cardiovascular and cancer mortality, and is the more the better? A systematic review and meta-analysis. British journal of sports medicine 54(15):898-905.", "31685526"],
    ["Bloch YH, Toker A (2008). Doctor, is my teddy bear okay? The \"Teddy Bear Hospital\" as a method to reduce children’s fear of hospitalization. The Israel Medical Association journal 10(8-9):597-599.", "18847160"]];

// what things cost in her town, against what they cost outside it; the sums are in docs/economy.md
const PRICES = [
  ['What a pharmacy is paid', [['NHS pharmacy contract, 2026 to 2027. GOV.UK.', 'https://www.gov.uk/government/publications/community-pharmacy-contractual-framework-financial-year-2026-to-2027/community-pharmacy-contractual-framework-financial-year-2026-to-2027'],
    ['The contract settlement of 2024 to 2026. Community Pharmacy England.', 'https://cpe.org.uk/our-work/negotiations/cpcf-settlement-2024-25-and-2025-26/'],
    ['Pharmacies and prescriptions in England. The Pharmaceutical Journal.', 'https://pharmaceutical-journal.com/article/news/highest-increase-in-distance-selling-pharmacies-for-five-years-as-overall-pharmacy-number-falls'],
    ['What hospitals spend on medicines. NHS Business Services Authority, 2025.', 'https://www.nhsbsa.nhs.uk/node/15233'], ['Supply annual report 2025. UNICEF.', 'https://www.unicef.org/supply/reports/unicef-supply-annual-report-2025']]],
  ['Her own pay, and what she may accept', [['Paying members of the public for a panel. NIHR ARC East of England, 2026.', 'https://arc-eoe.nihr.ac.uk/sites/default/files/documents/ARC%20EoE%20Public%20Contributor%20Reimbursement%20Guide%20June%202026.%20Version%206.pdf'],
    ['The Commission on Human Medicines, a public appointment. GOV.UK.', 'https://apply-for-public-appointment.service.gov.uk/roles/8984'], ['Managing conflicts of interest in the NHS. NHS England.', 'https://england.nhs.uk/long-read/managing-conflicts-of-interest-in-the-nhs'],
    ['Pay at the largest charities. Civil Society.', 'https://civilsociety.co.uk/news/average-ceo-pay-at-uks-largest-charities-rises-to-192000.html'], ['The NHS 75 fifty pence coin. NHS England.', 'https://www.england.nhs.uk/nhs-75-50p-coin']]],
  ['Foundations that own companies', [['The history of Wellcome. Wellcome.', 'https://wellcome.org/about-us/history-wellcome'], ['Ownership. Novo Nordisk Foundation.', 'https://novonordiskfonden.dk/en/who-we-are/ownership/']]],
  ['What it costs to build', [['Modulus, a factory that changes shape. Sanofi, 2024.', 'https://www.sanofi.com/en/media-room/press-releases/2024/2024-09-10-15-00-00-2943876'],
    ['The vaccine plant that was given up. Pharmaphorum.', 'https://pharmaphorum.com/news/astrazeneca-abandons-plan-ps450m-vaccine-plant-uk'], ['The Francis Crick Institute opens. Consultancy.uk.', 'https://www.consultancy.uk/news/amp/12828/the-queen-opens-the-francis-crick-institute-in-london']]],
  ['Clothes and hair', [['What a high street dress costs now. The Telegraph, 2024.', 'https://uk.style.yahoo.com/why-high-street-clothes-now-165507584.html'], ['Haute couture by the numbers. The Fashion Law, 2019.', 'https://www.thefashionlaw.com/haute-couture-by-the-numbers/'],
    ['The price of a haircut. Whito, 2026.', 'https://whito.co.uk/hairdressers/uk-haircut-price-index/'], ['What it costs to dye a dress. The Pricer.', 'https://www.thepricer.org/how-much-does-it-cost-to-dye-a-dress/']]],
  ['How many people is that', [['Population estimates, mid 2025. Office for National Statistics.', 'https://www.ons.gov.uk/peoplepopulationandcommunity/populationandmigration/populationestimates/bulletins/annualmidyearpopulationestimates/mid2025'],
    ['Countries by population. Worldometer.', 'https://worldometers.info/population/most-populous-countries/'], ['Digital 2026, the world’s population. DataReportal.', 'https://datareportal.com/reports/digital-2026-global-population-trends']]]];

const MADE = [
  ['How she moves', [['CMU Graphics Lab Motion Capture Database. Carnegie Mellon University. Most of her steps and dances were recorded from real people here.', 'http://mocap.cs.cmu.edu/'],
    ['Wheatland N, Wang Y, Song H, Neff M, Zordan V, Jörg S (2015). State of the art in hand and finger modeling and animation. Computer Graphics Forum 34(2).', 'https://www.cs.ucdavis.edu/~neff/papers/Fingers_STAR_final.pdf'],
    ['How to animate hand gestures. Animation Mentor.', 'https://www.animationmentor.com/blog/tutorial-how-to-animate-hand-gestures/'], ['The expressive power of hands. Pointe Magazine.', 'https://pointemagazine.com/the-expressive-power-of-hands/']]],
  ['What she listens to', [['TAD. Lofi Compilation: Florist, Cat caffe, A cup of tea, Cue, Bartender, Rainy Forest, Oceanside. OpenGameArt, CC0.', 'https://opengameart.org/content/lofi-compilation'],
    ['omfgdude. Chill lofi inspired. OpenGameArt, CC0.', 'https://opengameart.org/content/chill-lofi-inspired']]],
  ['The letters on the signs', [['Fontsource. The open typefaces of the game, one for each outfit and shop.', 'https://fontsource.org/'], ['Igino Marini. The Fell Types, cut in the 1600s for Oxford and drawn again.', 'https://iginomarini.com/fell/']]]];

// the town's own blocks: every source on their cards (a page there is [title, text, reference, address, ...])
const LOTS = [['landmark', 'Landmarks and bridges'], ['park', 'Royal parks'], ['street', 'Victorian streets']];
const cited = pages => pages.flatMap(([, , ...from]) => from.flatMap((x, i) => (i % 2 ? [[from[i - 1], x]] : [])));
const page = ([label, u]) => { const url = /^http/.test(u) ? u : W + u; return { label, cite: pageName(url), url }; };
const paper = ([cite, id, rec]) => ({ cite, url: at(id), rec: !!rec });
const key = k => ({ cite: SOURCES[k].cite, url: SOURCES[k].url });
const once = list => { const seen = new Set(); return list.filter(x => !seen.has((x.label || '') + x.url) && seen.add((x.label || '') + x.url)); };
const cap = s => s[0].toUpperCase() + s.slice(1);

// The shelves, each { id, name, line, groups: [{ name, items: [{ label, cite, url, rec }] }] }.
// tools: the ones she has, so the list never names one she has not been given yet.
export function shelves(tools = TOOLS) {
  const own = rows => rows.map(([name, keys, more]) => ({ name, items: once([...keys.map(key), ...more.map(paper)]) }));
  return [
    { id: 'medicines', name: 'The medicines', line: 'What the story of each medicine in her drawers was written from.',
      groups: CLASSES.map(c => ({ name: cap(c.plain), items: [...new Set(MEDS.filter(m => m.cls === c.id && STORIES[m.id]).flatMap(m => STORIES[m.id][0]))].map(p => ({ cite: MED_PAPERS[p][0], url: paperUrl(p) })).sort((a, b) => a.cite.localeCompare(b.cite)) })) },
    { id: 'buildings', name: 'The buildings', line: 'What the story of each of the hundred and twenty was written from.',
      groups: PILLARS.map(p => ({ name: p.full, items: once(p.levels.flatMap(l => [...CARDS[`${p.id}:${l.n}`][0].filter(s => s[1]), BUILT[`${p.id}:${l.n}`], HISTORY[`${p.id}:${l.n}`]].filter(Boolean).map(s => ({ label: l.building, cite: s[0], url: s[1], rec: s[2] === 'record' })))) })) },
    { id: 'dilemmas', name: 'The dilemmas', line: 'The real case behind every letter on her desk, and more on the same questions.',
      groups: [...PILLARS.map(p => ({ name: p.full, items: once([...CASES.filter(c => c.pillar === p.id).map(c => ({ label: c.title, ...sourceOf(c) })), ...DILEMMAS[p.id].map(paper)]) })),
        { name: 'For the whole town', items: once(CASES.filter(c => !c.pillar).map(c => ({ label: c.title, ...sourceOf(c) }))) }].filter(g => g.items.length) },
    { id: 'counter', name: 'The counter', line: 'The seasons that bring people in, and what happened in them.',
      groups: SHEET.storylines.filter(s => SEASONS[s.id]).map(s => ({ name: s.name || s.title, items: [...SEASONS[s.id].map(page), ...(SEASONS_MORE[s.id] || []).map(paper)] })) },
    { id: 'past', name: 'Pharmacy’s past', line: 'Apothecaries, quinine, dyes, healers and the first fair tests.', groups: own(PAST) },
    { id: 'plants', name: 'The healing plants', line: 'The papers behind the forty plants she finds on her jogs.',
      groups: [{ name: 'The list they were held against', items: [{ cite: WHO_LIST[0], url: WHO_LIST[1] }] }, ...Object.entries(KIND).map(([k, name]) => ({ name, items: HERBS.filter(h => NOTES[h.id][0] === k).flatMap(h => NOTES[h.id][4].map(p => ({ label: h.name, cite: PAPERS[p][0], url: PAPERS[p][1] }))) }))] },
    ...(tools.length ? [{ id: 'tools', name: 'Tools of the trade', line: 'What the stories of her tools from the puzzle room were written from.',
      groups: [{ name: 'The tools on her shelf', items: tools.flatMap(t => TOOL_NOTES[t.id][1].map(k => ({ label: t.name, cite: TOOL_SOURCES[k][0], url: TOOL_SOURCES[k][1] }))) }] }] : []),
    { id: 'access', name: 'Who gets the medicine', line: 'Prices, supply, safety, and fairness between countries.', groups: own(ACCESS) },
    { id: 'london', name: 'London', line: 'Its landmarks and streets, statues, animals, shops, and what a run and a hug do.',
      groups: [...LOTS.map(([kind, name]) => ({ name, items: once(CITY.fixed.filter(f => f.kind === kind).flatMap(f => cited(CITY_STORIES[f.id]).map(([cite, url]) => ({ label: f.name, cite, url })))) })),
        { name: 'Statues on her run', items: STATUES.map(page) }, { name: 'The plushies', items: PLUSHIES.filter(p => p.src).map(p => ({ label: p.name, cite: p.src[0], url: p.src[1] })) },
        { name: 'The shops', items: SHOPS.flatMap(s => (s.src || [[s.by, s.link]]).map(([cite, url]) => ({ label: s.name, cite, url }))) }, { name: 'Her glasses and jewels', items: JEWELS.flatMap(j => j.src.map(([cite, url]) => ({ label: j.name, cite, url }))) }, { name: 'Running, hugging, and a hospital for bears', items: BODY.map(paper) }] },
    { id: 'money', name: 'The money', line: 'Where the prices and the pay come from.',
      groups: [{ name: 'How each part of the town earns', items: PILLARS.map(p => ({ label: p.short, cite: EARNS[p.id].src, url: EARNS[p.id].url })) }, ...PRICES.map(([name, items]) => ({ name, items: items.map(([cite, url]) => ({ cite, url })) }))] },
    { id: 'made', name: 'How the game was made', line: 'Movement, music and lettering.', groups: MADE.map(([name, items]) => ({ name, items: items.map(([cite, url]) => ({ cite, url })) })) },
  ];
}
// How many different readings there are, however many shelves they stand on.
export const readings = list => new Set(list.flatMap(s => s.groups.flatMap(g => g.items.map(i => i.url)))).size;
