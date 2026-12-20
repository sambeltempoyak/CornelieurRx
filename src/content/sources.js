// Every real-world claim in the game points at one of these.
// checked:true  = the figure was read on the linked page in December 2026.
// checked:false = well known, written from memory, still to be read at source.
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
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2395571/', checked: false },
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
    cite: 'WHO (2017). Global surveillance and monitoring system for substandard and falsified medical products: about 1 in 10 medical products in low- and middle-income countries.',
    url: 'https://www.who.int/publications/i/item/9789241513425', checked: false },
  'nhs-az': {
    cite: 'NHS medicines A-Z (general over-the-counter guidance).',
    url: 'https://www.nhs.uk/medicines/', checked: false },
  'who-ors': {
    cite: 'WHO guidance on oral rehydration salts.',
    url: 'https://www.who.int/publications/i/item/WHO-FCH-CAH-06.1', checked: false },
  'hortus-medicus': {
    cite: 'Ministry of Health, Indonesia (2013). Health minister opens the jamu research house Hortus Medicus at B2P2TOOT, Tawangmangu, a clinical testing site for jamu.',
    url: 'https://www.kemkes.go.id/eng/menkes-resmikan-rumah-riset-jamu-hortus-medicus-di-tawangmangu', checked: true },
  'nobel-tu': {
    cite: 'The Nobel Prize in Physiology or Medicine 2015: Tu Youyou, for her discoveries concerning a novel therapy against malaria (artemisinin).',
    url: 'https://www.nobelprize.org/prizes/medicine/2015/tu/facts/', checked: false },
  'aspirin': {
    cite: 'Jeffreys D (2004). Aspirin: The Remarkable Story of a Wonder Drug. Bloomsbury. (Bayer, 1897; willow bark and salicylates.)',
    url: 'https://en.wikipedia.org/wiki/History_of_aspirin', checked: false },
  'dndi': {
    cite: 'DNDi. Fexinidazole, the first all-oral treatment for sleeping sickness (positive EMA opinion, 2018).',
    url: 'https://dndi.org/research-development/portfolio/fexinidazole/', checked: false },
  'kew-jodrell': {
    cite: 'Royal Botanic Gardens, Kew. The Jodrell Laboratory, founded 1876.',
    url: 'https://www.kew.org/science', checked: false },
  'lind': {
    cite: 'Lind J (1753). A Treatise of the Scurvy. The 1747 comparison of six remedies on HMS Salisbury. James Lind Library.',
    url: 'https://www.jameslindlibrary.org/lind-j-1753/', checked: false },
  'mrc-strep': {
    cite: 'Medical Research Council (1948). Streptomycin treatment of pulmonary tuberculosis. BMJ 2:769-782.',
    url: 'https://www.jameslindlibrary.org/medical-research-council-1948b/', checked: false },
  'cochrane': {
    cite: 'Cochrane, founded 1993: systematic reviews of health evidence.',
    url: 'https://www.cochrane.org/about-us', checked: false },
  'solidarity': {
    cite: 'WHO Solidarity Trial Consortium (2021, 2022). Repurposed antiviral drugs for COVID-19. NEJM 384:497-511; Lancet 399:1941-1953.',
    url: 'https://www.who.int/emergencies/diseases/novel-coronavirus-2019/global-research-on-novel-coronavirus-2019-ncov/solidarity-clinical-trial-for-covid-19-treatments', checked: false },
  'usp': {
    cite: 'United States Pharmacopeia, first published 1820.',
    url: 'https://www.usp.org/about/usp-history', checked: false },
  'who-aki-indonesia': {
    cite: 'WHO Indonesia (2023). Investigation of acute kidney injury in children in Indonesia: results and regulatory actions. Over 300 cases, over half fatal; DEG/EG in oral syrups; recalls by BPOM.',
    url: 'https://www.who.int/indonesia/news-room/item/01-03-2023-investigation-of-acute-kidney-injury-in-children-in-indonesia--results-and-regulatory-actions', checked: true },
  'kefauver': {
    cite: 'US FDA. Kefauver-Harris Amendments (1962): proof of effectiveness required before marketing, after thalidomide.',
    url: 'https://www.fda.gov/about-fda/fda-history-exhibits/kefauver-harris-amendments-revolutionized-drug-development', checked: false },
  'who-pq': {
    cite: 'WHO Prequalification of medicines and vaccines, used by UN procurement agencies.',
    url: 'https://extranet.who.int/prequal/', checked: false },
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
    url: 'https://news.bloomberglaw.com/health-law-and-business/worlds-largest-vaccine-maker-sees-demand-doubling-in-five-years', checked: false },
  'last-mile': {
    cite: 'Project Last Mile: Coca-Cola Foundation, Global Fund and partners, supporting public medicine supply chains in Africa.',
    url: 'https://www.projectlastmile.com/', checked: false },
  'who-epi': {
    cite: 'WHO. Vaccine storage at 2-8 °C and vaccine vial monitors.',
    url: 'https://www.who.int/teams/immunization-vaccines-and-biologicals/essential-programme-on-immunization/supply-chain', checked: false },
  'zipline': {
    cite: 'Gavi (2016). Rwanda launches world’s first national drone delivery service powered by Zipline.',
    url: 'https://www.gavi.org/news/media-room/rwanda-launches-worlds-first-national-drone-delivery-service-powered-zipline', checked: false },
  'unicef-supply': {
    cite: 'UNICEF Supply Division. The world’s largest humanitarian warehouse, Copenhagen.',
    url: 'https://www.unicef.org/supply/stories/worlds-largest-humanitarian-warehouse-transformation-through-years', checked: false },
  'who-eml': {
    cite: 'WHO (1977). The selection of essential drugs. First WHO Model List of Essential Medicines.',
    url: 'https://www.who.int/groups/expert-committee-on-selection-and-use-of-essential-medicines/essential-medicines-lists', checked: false },
  'hitap': {
    cite: 'Health Intervention and Technology Assessment Program (HITAP), Thailand, founded 2007; advises the Universal Coverage Scheme benefit package.',
    url: 'https://en.wikipedia.org/wiki/Health_Intervention_and_Technology_Assessment_Program', checked: true },
  'rps': {
    cite: 'Royal Pharmaceutical Society. History: founded 1841 as the Pharmaceutical Society of Great Britain.',
    url: 'https://www.rpharms.com/about-us/history-of-the-society', checked: false },
  'pcp': {
    cite: 'Philadelphia College of Pharmacy, founded 1821 (now Saint Joseph’s University).',
    url: 'https://en.wikipedia.org/wiki/Philadelphia_College_of_Pharmacy', checked: false },
  'ucsf-9th': {
    cite: 'UCSF School of Pharmacy. The Ninth Floor Project (1966) and the birth of clinical pharmacy.',
    url: 'https://pharmacy.ucsf.edu/about/history', checked: false },
  'fip': {
    cite: 'International Pharmaceutical Federation (FIP), founded 1912; global pharmaceutical workforce reports.',
    url: 'https://www.fip.org/about', checked: false },
  'ucl-pharmacy': {
    cite: 'UCL School of Pharmacy: founded 1842 by the Pharmaceutical Society; merged with UCL in 2012.',
    url: 'https://www.ucl.ac.uk/pharmacy/about-us', checked: false },
  'jamu-gendong': {
    cite: 'Jamu gendong: Javanese herbal tonic sellers who carry their bottles door to door.',
    url: 'https://en.wikipedia.org/wiki/Jamu', checked: false },
  'kimia-farma': {
    cite: 'Kimia Farma: Dutch East Indies pharmaceutical firms, including Rathkamp & Co., nationalised in 1957; PT Kimia Farma (Persero) from 1971.',
    url: 'https://en.wikipedia.org/wiki/Kimia_Farma', checked: true },
  'posyandu': {
    cite: 'Posyandu: Indonesia’s integrated village health posts, run by community volunteers (kader) since the 1980s.',
    url: 'https://en.wikipedia.org/wiki/Posyandu', checked: false },
  'who-atc': {
    cite: 'WHO Collaborating Centre for Drug Statistics Methodology. ATC/DDD Index: the Anatomical Therapeutic Chemical classification.',
    url: 'https://atcddd.fhi.no/atc_ddd_index/', checked: false },
};
