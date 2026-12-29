// Her jewellery and glasses: what Sapphire Prescription on Oxford Street sells (screens/shops.js) and her wardrobe keeps (screens/wardrobe.js).
// ui/jewel-things.js draws each piece by its id, ui/ocha-jewels.js puts it on her. Ids are in players' saves: never rename or remove one (docs/autosave.md).
// slot: the place on her. shop: who sells it. say: what it is, in a few words. story: something true from the history of medicine that it was drawn after, and where that was read.
// long: a chain down to her waist, so the camera stays further off. Prices follow real ones (docs/jewels.md).
// Each name is set in lettering of its own (styles/titles.css): run tools/titles.py after renaming or adding a piece.
export const SLOTS = [
  { id: 'eyes', name: 'Glasses', none: 'No glasses' }, { id: 'ears', name: 'Earrings', none: 'No earrings' }, { id: 'neck', name: 'Necklace', none: 'No necklace' },
  { id: 'wrist', name: 'Bracelet', none: 'No bracelet' }, { id: 'finger', name: 'Ring', none: 'No ring' },
];
const jewel = (id, slot, shop, price, name, say, story, src, more) => ({ id, slot, shop, price, name, say, story, src, ...more });
export const JEWELS = [
  /* glasses */
  jewel('D201', 'eyes', 'sapphire', 160, 'Benzene rings', 'Gold wire glasses, six sides each',
    'In 1825 Michael Faraday found benzene in the oily leftovers of lamp gas, working in the basement of the Royal Institution. His little vial is still there. The same ring of six carbon atoms is inside aspirin and paracetamol.',
    [['Royal Institution', 'https://www.rigb.org/explore-science/explore/collection/michael-faradays-sample-benzene']]),
  jewel('D202', 'eyes', 'sapphire', 240, 'Amber bottle', 'Sunglasses of medicine bottle glass',
    'Medicine bottles are brown for the same reason we wear sunglasses. Amber glass takes in ultraviolet and violet light, which is strong enough to break weak bonds in a medicine. Some lose half their strength within minutes.',
    [['Schott, on amber glass', 'https://www.schott.com/en-tw/solutions-magazine/edition-2-2023/mirroring-natures-most-powerful-protection']]),
  jewel('D203', 'eyes', 'sapphire', 365, 'Dispensing specs', 'Round glasses in tortoiseshell acetate',
    'When the National Health Service began in 1948 it had 33 frames to choose from, in nickel, gold-filled metal or acetate. They were made to work, not to charm, and four of them were free.',
    [['Science Museum Group Journal', 'https://journal.sciencemuseum.ac.uk/article/rather-unspectacular/'], ['V&A', 'https://www.vam.ac.uk/blog/museum-life/spectacular-nhs-spectacles']]),
  jewel('D204', 'eyes', 'sapphire', 540, 'Mauve measles', 'Plum cat-eye frames with mauve glass',
    'William Perkin was eighteen and trying to make quinine when he made a purple dye instead. By 1859 so many women in London wore it that Punch wrote of a spreading malady, the mauve measles.',
    [['Smithsonian Magazine', 'https://www.smithsonianmag.com/smart-news/how-malaria-gave-us-mauve-180958427/']]),
  /* earrings */
  jewel('D101', 'ears', 'sapphire', 45, 'Little capsules', 'Coral and cream enamel',
    'Jules César Lehuby thought of a capsule in two halves in 1846. He dipped silvered metal pins in gelatine and let it dry. Since 1931 a machine has made both halves and slid them together.',
    [['Capsugel, Hard gelatin capsules today and tomorrow', 'https://www.capsugel.com/cpsl-web/kc/library/hard-gelatin-capsules-today-and-tomorrow.pdf']]),
  jewel('D102', 'ears', 'sapphire', 220, 'Sugared pills', 'Pearl studs on gold',
    'Round and white, like a pill in its sugar coat. Coats once hid the smell and the taste, and rich patients had theirs rolled in gold or silver leaf. The leaf could keep the medicine from working at all.',
    [['Museum of Health Care, Kingston', 'https://museumofhealthcare.blog/pill-silverer-from-the-collection-13']]),
  jewel('D103', 'ears', 'sapphire', 1900, 'Foxglove bells', 'Mauve enamel bells on gold',
    'An old woman in Shropshire kept a secret remedy for dropsy. William Withering was asked about it in 1775, saw that the foxglove was what worked, and wrote down ten years of patients for other doctors to learn from.',
    [['William Withering, An Account of the Foxglove, 1785', 'https://gutenberg.org/cache/epub/24886/pg24886-images.html']]),
  jewel('D104', 'ears', 'sapphire', 150, 'Lunar silver', 'Silver crescents',
    'Alchemists called silver Luna, the moon, so silver nitrate became lunar caustic. From 1881 Carl Credé put a weak solution of it in the eyes of newborn babies, to keep them from an infection caught at birth.',
    [['Merriam-Webster', 'https://www.merriam-webster.com/dictionary/lunar%20caustic'], ['Encyclopedia.com, Silver nitrate', 'https://encyclopedia.com/science/academic-and-educational-journals/silver-nitrate']]),
  /* necklaces */
  jewel('D301', 'neck', 'sapphire', 95, 'One more coffee', 'A caffeine molecule on a fine chain',
    'Ferdinand Runge took caffeine out of the coffee bean in 1819. It works beside a painkiller too: with about a mug of coffee’s worth, one more person in fourteen gets good relief.',
    [['Library of Congress', 'https://blogs.loc.gov/inside_adams/2022/10/caffeine/'], ['Cochrane', 'https://www.cochrane.org/CD009281']]),
  jewel('D302', 'neck', 'sapphire', 320, 'A scruple or two', 'Old weights: scruple, drachm, ounce',
    'The three signs a chemist once weighed by: a scruple, a drachm and an ounce. An Act of 1858 did away with them, yet they were not laid to rest until the middle of the 1960s.',
    [['Apothecaries’ Weights, The Scruples of a Chemist', 'https://www.apothecariesweights.com/articles/the-scruples-of-a-chemist/']]),
  jewel('D303', 'neck', 'sapphire', 3400, 'Pearl cordial', 'A row of pearls with gold between',
    'Tiny pearls were ground to powder and prescribed to settle the stomach and gladden the heart. It went on until the eighteenth century, when people began to suspect that chalk did the same.',
    [['A. C. Wootton, Chronicles of Pharmacy, 1910', 'https://gutenberg.org/files/67414/67414-h/67414-h.htm']]),
  jewel('D304', 'neck', 'sapphire', 5200, 'The pomander', 'A gold ball for perfume on a long chain',
    'People once believed that sickness travelled in bad air. They wore a pierced metal ball at the neck with ambergris, musk or cloves in it, and doctors held one to the nose when they went to see the plague.',
    [['Royal College of Physicians', 'https://history.rcp.ac.uk/blog/disease-air-exploring-relationship-between-health-and-smell'], ['Science Museum Group, a pomander', 'https://collection.sciencemuseumgroup.org.uk/objects/co133282/gold-filigree-pomander-pomander']], { long: true }),
  /* bracelets */
  jewel('D401', 'wrist', 'sapphire', 110, 'Read by touch', 'A gold bar that says care in Braille',
    'Run a finger over a medicine box and you will feel small dots. European law asks for the name of every medicine in Braille on its box, a rule that came in 2004. The dots on her bracelet say care.',
    [['Directive 2001/83/EC, article 56a', 'https://www.legislation.gov.uk/eudr/2001/83/article/56a/data.html']]),
  jewel('D402', 'wrist', 'sapphire', 680, 'Pulse watch', 'It tells the real time',
    'Sand-glasses and water clocks were no good for counting a pulse. In 1707 John Floyer wrote of a watch that was, by Samuel Watson, with a hand for the seconds and a lever to stop it. Hers tells the real time.',
    [['Sir John Floyer and the Physician’s Pulse-Watch', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5195217/'], ['Wood Library-Museum', 'https://www.woodlibrarymuseum.org/wp-content/uploads/reflections/025_Physician_Pulse_Watch_GS_Bause.pdf']]),
  jewel('D403', 'wrist', 'sapphire', 4600, 'Perfectly sober', 'Violet stones in cups of gold',
    'Greeks and Romans drank from cups cut out of amethyst, sure that the stone would keep them from getting drunk. It does nothing of the kind. It does not react with alcohol at all.',
    [['McGill University, Office for Science and Society', 'https://www.mcgill.ca/oss/article/history-general-science/tryst-amethyst']]),
  jewel('D404', 'wrist', 'sapphire', 18, 'Only a bangle', 'Twisted copper',
    'Many people wear copper against aching joints. In a trial in York, 70 of them wore one of four wristbands at a time over five months. Copper did no more than a placebo. So this one is only pretty.',
    [['University of York, 2013', 'https://www.york.ac.uk/news-and-events/news/2013/research/copper-bracelets/']]),
  /* rings */
  jewel('D451', 'finger', 'sapphire', 130, 'Insulin crystal', 'A clear crystal in gold',
    'Dorothy Hodgkin took the first X-ray photograph of an insulin crystal in 1935. She kept coming back to it until 1969, when she and her team could show its whole shape.',
    [['Science Museum Group', 'https://collection.sciencemuseumgroup.org.uk/objects/co8040655/molecular-model-showing-the-structure-of-insulin-england-1967-molecular-model']]),
  jewel('D452', 'finger', 'sapphire', 1500, 'Take this', 'A gold signet with the prescription sign',
    'The R stands for recipe, which is Latin for take. In the sixteenth century a stroke through its leg showed that the word was cut short, and that sign still opens a prescription.',
    [['Merriam-Webster', 'https://www.merriam-webster.com/word-of-the-day/rx-2013-06-12']]),
  jewel('D453', 'finger', 'sapphire', 6800, 'Crystal violet', 'One large violet stone',
    'In 1884 Hans Christian Gram coloured bacteria with a violet dye. Some kept the colour and some let it go, and the two kinds are still called after him, Gram-positive and Gram-negative.',
    [['Linda Hall Library', 'https://www.lindahall.org/about/news/scientist-of-the-day/hans-christian-gram/']]),
  jewel('D455', 'finger', 'sapphire', 9400, 'Repeat prescription', 'A sapphire between two diamonds',
    'Sapphire was once swallowed. An electuary of gems, thirty-six things ground together with sapphire, pearls and gold leaf, was prescribed for King Edward I in 1306, for dysentery. Doctors gave it up in the eighteenth century.',
    [['Hektoen International, Electuary of gems', 'https://hekint.org/2025/09/15/johannes-mesues-electuary-of-gems/']]),
  jewel('D454', 'finger', 'sapphire', 390, 'Cramp rings', 'A band of gold and a band of silver',
    'For more than two hundred years the kings and queens of England blessed rings against cramp and epilepsy. They were given out every Good Friday, until Mary Tudor’s reign ended in 1558.',
    [['Science Museum Group', 'https://collection.sciencemuseumgroup.org.uk/objects/co106807/metal-cramp-ring-english-1308-1558']]),
];
export const JEWEL = Object.fromEntries(JEWELS.map(j => [j.id, j]));
// What hides a place in some of her clothes (the kit's jewels.json says which), as the shop and the wardrobe say it: 'Hidden now by her scarf'.
export const COVERED = { scarf: 'her scarf', pearls: 'the pearls these clothes have', bow: 'the bow at her collar', sleeve: 'her long sleeve' };
// A true story and the pages it comes from, as the shop and the wardrobe show it (a shop's own story has one: by, link).
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const tale = s => `<p>${esc(s.story)}</p>${(s.src || [[s.by, s.link]]).map(([by, link]) => `<a href="${esc(link)}" target="_blank" rel="noopener">${esc(by)}</a>`).join('')}`;
