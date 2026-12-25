// Every real-world claim in the game points at one of these, by its key. The reading list on her desk is made from them and
// from src/content/reading.js. checked: true = opened and read, in its open text or its abstract, in December 2026.
export const SOURCES = {
  'who-access': {
    cite: 'WHO framework for access to essential medicines: rational selection, affordable prices, sustainable financing, reliable health and supply systems.',
    url: 'https://www.emro.who.int/essential-medicines/strategy-access', checked: true },
  'mds3': {
    cite: 'Management Sciences for Health (2012). MDS-3: Managing Access to Medicines and Health Technologies. Selection, procurement, distribution, use.',
    url: 'https://msh.org/resources/mds-3-managing-access-to-medicines-and-health-technologies/', checked: true },
  'value-flower': {
    cite: 'Lakdawalla D, Doshi J, Garrison L, Phelps C, Basu A, Danzon P (2018). Defining elements of value in health care: an ISPOR Special Task Force report. Value in Health 21(2):131-139.',
    url: 'https://www.ispor.org/publications/journals/value-outcomes-spotlight/vos-archives/issue/view/navigating-the-changing-heor-publishing-landscape/novel-elements-of-the-value-flower-fake-or-truly-novel', checked: true },
  'tanahashi': {
    cite: 'Tanahashi T (1978). Health service coverage and its evaluation. Bulletin of the World Health Organization 56(2):295-303.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2395571/', checked: true },
  'nice-threshold': {
    cite: 'NICE (2025). Changes to NICE’s cost-effectiveness thresholds confirmed: from £20,000-£30,000 to £25,000-£35,000 per QALY, from April 2026.',
    url: 'https://www.nice.org.uk/news/articles/changes-to-nice-s-cost-effectiveness-thresholds-confirmed', checked: true },
  'wasir': {
    cite: 'Wasir R, Irawati S, Makady A, Postma M, Goettsch W, Feenstra T, Buskens E (2019). The implementation of HTA in medicine pricing and reimbursement policies in Indonesia. PLoS ONE 14(11):e0225626.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6881021/', checked: true },
  'nms': {
    cite: 'Elliott RA, Tanajewski L, Gkountouras G, et al. (2017). Cost effectiveness of support for people starting a new medication for a long-term condition through community pharmacies (New Medicine Service). PharmacoEconomics 35:1237-1255.',
    url: 'https://link.springer.com/doi/10.1007/s40273-017-0554-9', checked: true },
  'recovery': {
    cite: 'Águas R, Mahdi A, Shretta R, et al. (2021). Potential health and economic impacts of dexamethasone treatment for patients with COVID-19. Nature Communications 12:915.',
    url: 'https://www.nature.com/articles/s41467-021-21134-2', checked: true },
  'gavi-amc': {
    cite: 'Gavi. Pneumococcal Advance Market Commitment: US$1.5 billion from six donors, price capped at US$3.50 a dose.',
    url: 'https://www.gavi.org/investing-gavi/innovative-financing/pneumococcal-advance-market-commitment-amc/how-it-works', checked: true },
  'nhs-subscription': {
    cite: 'NHS England (2023). Antimicrobial subscription model: cefiderocol and ceftazidime-avibactam paid by fixed annual fee, not by volume.',
    url: 'https://www.england.nhs.uk/2023/07/nhs-steps-up-battle-against-life-threatening-infections-following-successful-world-first-pilot/', checked: true },
  'who-pidm': {
    cite: 'WHO Programme for International Drug Monitoring, founded 1968; Uppsala Monitoring Centre keeps VigiBase, over 35 million reports by July 2023.',
    url: 'https://www.who.int/teams/regulation-prequalification/regulation-and-safety/pharmacovigilance/networks/pidm', checked: true },
  'who-sf': {
    cite: 'Ozawa S, Evans DR, Bessias S, et al. (2018). Prevalence and estimated economic burden of substandard and falsified medicines in low- and middle-income countries: a systematic review and meta-analysis. JAMA Network Open 1(4):e181662.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6324280/', checked: true },
  'nhs-az': {
    cite: 'NHS medicines A-Z (general over-the-counter guidance).',
    url: 'https://www.nhs.uk/medicines/', checked: true },
  'who-ors': {
    cite: 'Mahfuz M, Tariful Islam Khan AKM, Yunus M (2024). Development of oral rehydration salt solution: a triumph of medical science. Indian Journal of Medical Research 160(1):6-9.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11463858/', checked: true },
  'hortus-medicus': {
    cite: 'Ministry of Health, Indonesia (2013). Health minister opens the jamu research house Hortus Medicus at B2P2TOOT, Tawangmangu, a clinical testing site for jamu.',
    url: 'https://www.kemkes.go.id/eng/menkes-resmikan-rumah-riset-jamu-hortus-medicus-di-tawangmangu', checked: true },
  'nobel-tu': {
    cite: 'Miller LH, Su X (2011). Artemisinin: discovery from the Chinese herbal garden. Cell 146(6):855-858.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3414217/', checked: true },
  'aspirin': {
    cite: 'Rezabakhsh A, Mahmoodpoor A, Soleimanpour H (2021). Historical perspective of aspirin: a journey from discovery to clinical practice. Journal of Cardiovascular and Thoracic Research 13(2):179-180.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8302889/', checked: true },
  'dndi': {
    cite: 'Mesu VKBK, Kalonji WM, Bardonneau C, et al. (2018). Oral fexinidazole for late-stage African Trypanosoma brucei gambiense trypanosomiasis: a pivotal multicentre, randomised, non-inferiority trial. Lancet 391:144-154.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/29113731/', checked: true },
  'kew-jodrell': {
    cite: 'Rudall PJ (2022). From ‘New Botany’ to ‘New Systematics’: an historical perspective on the Jodrell Laboratory. Kew Bulletin 77:807-818. The laboratory opened in 1876.',
    url: 'https://link.springer.com/article/10.1007/s12225-022-10061-0', checked: true },
  'lind': {
    cite: 'Baron JH (2009). Sailors’ scurvy before and after James Lind: a reassessment. Nutrition Reviews 67(6):315-332.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/19519673/', checked: true },
  'mrc-strep': {
    cite: 'Crofton J (2006). The MRC randomized trial of streptomycin and its legacy: a view from the clinical front line. James Lind Library; Journal of the Royal Society of Medicine 99:531-534.',
    url: 'https://www.jameslindlibrary.org/articles/the-mrc-randomized-trial-of-streptomycin-and-its-legacy-a-view-from-the-clinical-front-line/', checked: true },
  'cochrane': {
    cite: 'Cochrane. About us: systematic reviews of health evidence.',
    url: 'https://www.cochrane.org/about-us', checked: true },
  'solidarity': {
    cite: 'WHO Solidarity Trial Consortium (2021). Repurposed antiviral drugs for Covid-19: interim WHO Solidarity Trial results. New England Journal of Medicine 384(6):497-511.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7727327/', checked: true },
  'usp': {
    cite: 'United States Pharmacopeia. What is a pharmacopeia? The first was published in 1820, with formulas for 217 drugs.',
    url: 'https://qualitymatters.usp.org/what-pharmacopeia', checked: true },
  'who-aki-indonesia': {
    cite: 'WHO Indonesia (2023). Investigation of acute kidney injury in children in Indonesia: results and regulatory actions. Over 300 cases, over half fatal; DEG/EG in oral syrups; recalls by BPOM.',
    url: 'https://www.who.int/indonesia/news-room/item/01-03-2023-investigation-of-acute-kidney-injury-in-children-in-indonesia--results-and-regulatory-actions', checked: true },
  'kefauver': {
    cite: 'Greene JA, Podolsky SH (2012). Reform, regulation, and pharmaceuticals: the Kefauver-Harris Amendments at 50. New England Journal of Medicine 367(16):1481-1483.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4101807/', checked: true },
  'who-pq': {
    cite: '’t Hoen EFM, Hogerzeil HV, Quick JD, Sillo HB (2014). A quiet revolution in global public health: the World Health Organization’s Prequalification of Medicines Programme. Journal of Public Health Policy 35(2):137-161.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/24430804/', checked: true },
  'kina-bandung': {
    cite: 'West Java Provincial Government. Bandung Quinine Factory: a trace of the history of the Indonesian pharmaceutical industry since 1896 (nationalised 1958, now part of Kimia Farma).',
    url: 'https://jabarprov.go.id/en/berita/pabrik-kina-bandung-jejak-sejarah-industri-farmasi-indonesia-sejak-1896-25200', checked: true },
  'cipla': {
    cite: 'Médecins Sans Frontières (7 February 2001). AIDS triple therapy for less than $1 a day: Cipla offers US$350 per patient per year, against about US$10,400 in the US.',
    url: 'https://www.doctorswithoutborders.org/latest/aids-triple-therapy-less-1-day', checked: true },
  'biofarma': {
    cite: 'VOI (2023). Bio Farma vaccines exported to 153 countries; the company says its polio vaccine accounts for 70% of global use.',
    url: 'https://voi.id/en/amp/339363', checked: true },
  'serum': {
    cite: 'Bloomberg Law. World’s largest vaccine maker (Serum Institute of India) sees demand doubling in five years.',
    url: 'https://news.bloomberglaw.com/health-law-and-business/worlds-largest-vaccine-maker-sees-demand-doubling-in-five-years', checked: true },
  'last-mile': {
    cite: 'Project Last Mile: Coca-Cola Foundation, Global Fund and partners, supporting public medicine supply chains in Africa.',
    url: 'https://www.projectlastmile.com/', checked: true },
  'who-epi': {
    cite: 'Lloyd J, Cheyne J (2017). The origins of the vaccine cold chain and a glimpse of the future. Vaccine 35(17):2115-2120.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/28364918/', checked: true },
  'zipline': {
    cite: 'Nisingizwe MP, Ndishimye P, Swaibu K, et al. (2022). Effect of unmanned aerial vehicle (drone) delivery on blood product delivery time and wastage in Rwanda. Lancet Global Health 10(4):e564-e569.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/35303465/', checked: true },
  'unicef-supply': {
    cite: 'UNICEF Supply Division. The world’s largest humanitarian warehouse, Copenhagen.',
    url: 'https://www.unicef.org/supply/stories/worlds-largest-humanitarian-warehouse-transformation-through-years', checked: true },
  'who-eml': {
    cite: 'Laing R, Waning B, Gray A, Ford N, ’t Hoen E (2003). 25 years of the WHO essential medicines lists: progress and challenges. Lancet 361:1723-1729.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/12767751/', checked: true },
  'hitap': {
    cite: 'Health Intervention and Technology Assessment Program (HITAP), Thailand, founded 2007; advises the Universal Coverage Scheme benefit package.',
    url: 'https://en.wikipedia.org/wiki/Health_Intervention_and_Technology_Assessment_Program', checked: true },
  'rps': {
    cite: 'Royal Pharmaceutical Society. History: founded 1841 as the Pharmaceutical Society of Great Britain.',
    url: 'https://www.rpharms.com/about-us/history-of-the-society', checked: true },
  'pcp': {
    cite: 'Philadelphia College of Pharmacy, founded 1821 (now Saint Joseph’s University).',
    url: 'https://en.wikipedia.org/wiki/Philadelphia_College_of_Pharmacy', checked: true },
  'ucsf-9th': {
    cite: 'UCSF School of Pharmacy. History: the hospital pharmacy service of 1966 and the start of clinical pharmacy.',
    url: 'https://pharmacy.ucsf.edu/about/history', checked: true },
  'fip': {
    cite: 'International Pharmaceutical Federation (FIP). About: founded in 1912.',
    url: 'https://www.fip.org/about', checked: true },
  'ucl-pharmacy': {
    cite: 'UCL School of Pharmacy. History of the school: founded in 1842 as the College of the Pharmaceutical Society; part of UCL since 2012.',
    url: 'https://www.ucl.ac.uk/life-sciences/pharmacy/about/history-school', checked: true },
  'jamu-gendong': {
    cite: 'Diniyati D, Widiyanto A, Sanudin S, et al. (2024). Household resilience of women migrant worker sellers of jamu gendong. F1000Research 13:25.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11585856/', checked: true },
  'kimia-farma': {
    cite: 'Kimia Farma: Dutch East Indies pharmaceutical firms, including Rathkamp & Co., nationalised in 1957; PT Kimia Farma (Persero) from 1971.',
    url: 'https://en.wikipedia.org/wiki/Kimia_Farma', checked: true },
  'posyandu': {
    cite: 'Anwar F, Khomsan A, Sukandar D, Riyadi H, Mudjajanto ES (2010). High participation in the Posyandu nutrition program improved children nutritional status. Nutrition Research and Practice 4(3):208-214.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2895701/', checked: true },
  'who-atc': {
    cite: 'WHO Collaborating Centre for Drug Statistics Methodology. ATC/DDD Index: the Anatomical Therapeutic Chemical classification.',
    url: 'https://atcddd.fhi.no/atc_ddd_index/', checked: true },
  'mmv-box': {
    cite: 'Spangenberg T, Burrows JN, Kowalczyk P, et al. (2013). The open access malaria box: a drug discovery catalyst for neglected diseases. PLoS ONE 8(6):e62906.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3684613/', checked: true },
  'drug-odds': {
    cite: 'Drug development. Wikipedia: how few candidates reach approval, and what it costs.',
    url: 'https://en.wikipedia.org/wiki/Drug_development', checked: true },
  'helsinki': {
    cite: 'Declaration of Helsinki. Wikipedia: adopted by the World Medical Association in 1964, and the debate on placebo.',
    url: 'https://en.wikipedia.org/wiki/Declaration_of_Helsinki', checked: true },
  'bassler': {
    cite: 'Bassler D, Briel M, Montori VM, et al. (2010). Stopping randomized trials early for benefit and estimation of treatment effects: systematic review and meta-regression analysis. JAMA 303(12):1180-1187.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/20332404/', checked: true },
  'fda-women': {
    cite: 'Embryo Project Encyclopedia. The FDA guideline of 1993 on gender differences in the clinical evaluation of drugs, which reversed the advice of 1977.',
    url: 'https://embryo.asu.edu/pages/guideline-study-and-evaluation-gender-differences-clinical-evaluation-drugs-july-1993-united', checked: true },
  'elixir': {
    cite: 'Wax PM (1995). Elixirs, diluents, and the passage of the 1938 Federal Food, Drug and Cosmetic Act. Annals of Internal Medicine 122(6):456-461.',
    url: 'https://pubmed.ncbi.nlm.nih.gov/7856995/', checked: true },
  'fda-oos': {
    cite: 'US FDA. Investigating out-of-specification test results for pharmaceutical production: guidance for industry.',
    url: 'https://www.fda.gov/media/158416/download', checked: true },
  'fda-aa': {
    cite: 'Accelerated approval. Wikipedia: the FDA programme begun in 1992, approval on a surrogate and the trials that must follow.',
    url: 'https://en.wikipedia.org/wiki/Accelerated_approval_(FDA)', checked: true },
  'who-reliance': {
    cite: 'WHO (2021). Good reliance practices in the regulation of medical products: high level principles and considerations. Technical Report Series 1033, Annex 10.',
    url: 'https://www.who.int/publications/m/item/annex-10-trs-1033', checked: true },
  'vandoros': {
    cite: 'Vandoros S, Kanavos P (2013). The generics paradox revisited: empirical evidence from regulated markets. Applied Economics 45(22):3230-3239.',
    url: 'https://ideas.repec.org/a/taf/applec/v45y2013i22p3230-3239.html', checked: true },
  'eu-orphan': {
    cite: 'Orphan drug. Wikipedia: the EU limit of 5 in 10,000 people and ten years of market exclusivity.',
    url: 'https://en.wikipedia.org/wiki/Orphan_drug', checked: true },
  'who-donations': {
    cite: 'Cañigueral-Vila N, Chen JC, Frenkel-Rorden L, Laing R (2015). Improvements for international medicine donations: a review of the World Health Organization Guidelines for Medicine Donations, 3rd edition. Journal of Pharmaceutical Policy and Practice 8:28.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4628229/', checked: true },
  'who-code': {
    cite: 'WHO (2010). Global Code of Practice on the International Recruitment of Health Personnel, reviewed in 2015 by the World Health Assembly (WHA68.32).',
    url: 'https://www.who.int/publications/i/item/wha68.32', checked: true },
  'abpi-code': {
    cite: 'Prescription Medicines Code of Practice Authority. Clauses 11 and 31 guidance: answering a question that was not prompted, and not promoting an unlicensed use.',
    url: 'https://www.pmcpa.org.uk/media/xcfnihqk/final-clause-31-and-clause-11-guidance-1-september.pdf', checked: true },
  'amr-unga': {
    cite: 'WHO (26 September 2024). World leaders commit to decisive action on antimicrobial resistance.',
    url: 'https://www.who.int/news/item/26-09-2024-world-leaders-commit-to-decisive-action-on-antimicrobial-resistance', checked: true },
  'inn-stems': {
    cite: 'Kopp-Kubel S (1995). International Nonproprietary Names (INN) for pharmaceutical substances. Bulletin of the World Health Organization 73(3):275-279.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2486664/', checked: true },
  'insulin': {
    cite: 'Vecchio I, Tornali C, Bragazzi NL, Martini M (2018). The discovery of insulin: an important milestone in the history of medicine. Frontiers in Endocrinology 9:613.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6205949/', checked: true },
  'kinabureau': {
    cite: 'Van der Hoogte AR, Pieters T (2016). Quinine, malaria, and the Cinchona Bureau: marketing practices and knowledge circulation in a Dutch transoceanic cinchona-quinine enterprise (1920s-30s). Journal of the History of Medicine and Allied Sciences 71(2):197-225.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4887601/', checked: true },
  'ors-owid': {
    cite: 'Our World in Data. Oral rehydration therapy: a low-tech solution that has saved millions of lives.',
    url: 'https://ourworldindata.org/oral-rehydration-therapy', checked: true },
  'apothecaries': {
    cite: 'Worshipful Society of Apothecaries. Wikipedia: the royal charter of 1617 and the physic garden of 1673.',
    url: 'https://en.wikipedia.org/wiki/Worshipful_Society_of_Apothecaries', checked: true },
  'warfarin': {
    cite: 'Warfarin. Wikipedia: from spoiled sweet clover to rat poison to medicine, and the Wisconsin foundation in its name.',
    url: 'https://en.wikipedia.org/wiki/Warfarin', checked: true },
};

// Pages a dilemma links by address alone: what to call them.
const PAGES = {
  'https://pubmed.ncbi.nlm.nih.gov/18199864/': 'Turner EH, Matthews AM, Linardatos E, Tell RA, Rosenthal R (2008). Selective publication of antidepressant trials and its influence on apparent efficacy. New England Journal of Medicine 358(3):252-260.',
  'https://pubmed.ncbi.nlm.nih.gov/19144931/': 'Haynes AB, Weiser TG, Berry WR, et al. (2009). A surgical safety checklist to reduce morbidity and mortality in a global population. New England Journal of Medicine 360(5):491-499.',
  'https://pmc.ncbi.nlm.nih.gov/articles/PMC6464969/': 'Jefferson T, Jones MA, Doshi P, et al. (2014). Neuraminidase inhibitors for preventing and treating influenza in adults and children. Cochrane Database of Systematic Reviews (4):CD008965.',
  'https://www.ema.europa.eu/en/news/emas-proactive-publication-clinical-data-success': 'European Medicines Agency. EMA’s proactive publication of clinical data a success.',
  'https://www.icmje.org/recommendations/browse/roles-and-responsibilities/defining-the-role-of-authors-and-contributors.html': 'International Committee of Medical Journal Editors. Defining the role of authors and contributors.',
  'https://www.who.int/news/item/28-11-2017-1-in-10-medical-products-in-developing-countries-is-substandard-or-falsified': 'WHO (28 November 2017). 1 in 10 medical products in developing countries is substandard or falsified.',
  'https://www.nuffieldtrust.org.uk/research/independent-prescribing-in-the-uk-workforce-ambitions-and-implementation-challenges': 'Nuffield Trust. Independent prescribing in the UK: workforce ambitions and implementation challenges.',
  'https://www.legislation.gov.uk/uksi/2018/181/note': 'The Pharmacy (Preparation and Dispensing Errors) Order 2018, explanatory note. legislation.gov.uk.',
};
const SITES = [[/who\.int/, 'World Health Organization'], [/pmc\.ncbi|pubmed/, 'PubMed'], [/cdc\.gov/, 'Centers for Disease Control and Prevention'], [/npr\.org/, 'NPR'], [/nrdc\.org/, 'Natural Resources Defense Council'], [/eurekalert/, 'EurekAlert'], [/henrystreet/, 'Henry Street Settlement'],
  [/archaeology\.org/, 'Archaeology magazine'], [/mcmaster/, 'McMaster University'], [/lshtm/, 'London School of Hygiene and Tropical Medicine'], [/kemkes/, 'Ministry of Health, Indonesia'], [/seas\.harvard/, 'Harvard School of Engineering'], [/acc\.org/, 'American College of Cardiology'],
  [/alcoholchange/, 'Alcohol Change UK'], [/research\.ed\.ac/, 'University of Edinburgh'], [/sjsu/, 'San José State University']];
// What to call a page known only by its address.
export function pageName(url) {
  if (PAGES[url]) return PAGES[url];
  const w = url.match(/wikipedia\.org\/wiki\/([^?#]+)/); if (w) { let n = w[1]; try { n = decodeURIComponent(n); } catch (e) { /* as it is */ } return n.replace(/_/g, ' ') + '. Wikipedia.'; }
  const s = SITES.find(([re]) => re.test(url)); return (s ? s[1] : new URL(url).hostname.replace(/^www\./, '')) + '.';
}
// The source of a dilemma: { cite, url }, or null when it has none.
export const sourceOf = c => (SOURCES[c.src] ? { cite: SOURCES[c.src].cite, url: SOURCES[c.src].url } : c.url ? { cite: pageName(c.url), url: c.url } : null);
