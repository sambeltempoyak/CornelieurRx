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
    url: 'https://www.ispor.org/publications/journals/value-in-health/abstract/Volume-25--Issue-4/The-History-and-Future-of-the-ISPOR-Value-Flower-Addressing-Limitations-of-Conventional-Cost-Effectiveness-Analysis', checked: true },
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
};
