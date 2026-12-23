// Thirty statues and artworks of London that she can come upon while jogging.
// Each one waits until she has jogged `km` kilometres in all, then goes by once
// on the promenade and moves to her shelf. Until then the shelf shows its outline.
// `med: true` marks the ones that belong to medicine and pharmacy.
// Facts (maker, year, place, and what each story states) were read against
// Wikipedia, Historic England, Art Fund and Atlas Obscura on 23 Dec 2026.
const row = (id, name, by, place, year, story, med) => ({ id, name, by, place, year, story, med: !!med });

const LIST = [
  row('nightingale', 'Florence Nightingale', 'Arthur George Walker', 'Waterloo Place', '1915',
    'The lady with the lamp, in bronze on a tall granite base. She stands as part of the Guards Crimean War Memorial, the war in which she turned nursing into a profession.', true),
  row('hodge', 'Hodge', 'Jon Bickley', 'Gough Square', '1997',
    'Samuel Johnson’s favourite cat, sitting on a copy of his master’s dictionary beside two empty oyster shells. The words below him are Johnson’s own: “a very fine cat indeed.”'),
  row('eros', 'The Shaftesbury Memorial Fountain', 'Alfred Gilbert', 'Piccadilly Circus', '1893',
    'Everyone calls him Eros. He is really Anteros, his brother, cast in aluminium over a bronze fountain, in memory of the 7th Earl of Shaftesbury.'),
  row('paddington', 'Paddington Bear', 'Marcus Cornish', 'Paddington station, platform 1', '2000',
    'A small bronze bear under the station clock, on his suitcase, with a label round his neck. His author Michael Bond unveiled him on 24 February 2000.'),
  row('snow', 'The Broad Street pump', 'A replica pump', 'Broadwick Street, Soho', '1992',
    'In 1854 the physician John Snow traced a cholera outbreak to the water from one street pump, when most doctors still blamed bad air. The memorial pump stands where it was, and its handle comes off and goes back on once a year, in a small ceremony.', true),
  row('meeting', 'The Meeting Place', 'Paul Day', 'St Pancras station', '2007',
    'Nine metres of bronze under the station roof: a couple holding each other where the trains from the Continent arrive. The sculptor modelled them on himself and his wife.'),
  row('boadicea', 'Boadicea and Her Daughters', 'Thomas Thornycroft', 'Westminster Bridge', '1902',
    'The queen of the Iceni in her scythed chariot, facing Big Ben. Thornycroft began the group in 1856; it was set up on the bridge only in June 1902, long after his death.'),
  row('seacole', 'Mary Seacole', 'Martin Jennings', 'St Thomas’ Hospital gardens', '2016',
    'She strides forward as if into the wind, facing Parliament across the river. The bronze disc behind her shows the ground in Crimea where her “British Hotel” stood. It is widely held to be the first statue in Britain of a named Black woman.', true),
  row('holmes', 'Sherlock Holmes', 'John Doubleday', 'Baker Street station', '1999',
    'Three metres tall in a deerstalker and an Inverness cape, pipe in hand, a few steps from the address that never existed when the stories were written.'),
  row('lion', 'The South Bank Lion', 'William F. Woodington', 'Westminster Bridge', '1837',
    'He is made of Coade stone, a fired ceramic that weather hardly touches. He stood on the roof of the Lion Brewery in Lambeth, and has guarded the east end of the bridge since 1966.'),
  row('newton', 'Newton', 'Eduardo Paolozzi', 'The British Library', '1995',
    'After William Blake’s print of 1795: Newton bent over his dividers, measuring the world and missing it. Paolozzi built him in bronze like a jointed machine.'),
  row('peterpan', 'Peter Pan', 'George Frampton', 'Kensington Gardens', '1912',
    'J. M. Barrie paid for it and had it put up on the night of 30 April 1912 without asking anyone, so that children would find it in the morning as if the fairies had left it.'),
  row('jenner', 'Edward Jenner', 'William Calder Marshall', 'Kensington Gardens', '1858',
    'The country doctor who gave the world vaccination, seated with his papers. He was unveiled in Trafalgar Square in 1858 and moved to the gardens four years later, out of the company of generals.', true),
  row('nelson', 'Nelson’s Column', 'William Railton', 'Trafalgar Square', '1843',
    'Almost fifty-two metres of granite column, built from 1840 to 1843, with E. H. Baily’s Nelson on top. Landseer’s four bronze lions arrived in 1867.'),
  row('banksy', 'Blind Patriotism', 'Banksy', 'Waterloo Place', '2026',
    'A man in a suit steps off his plinth into the air, his own flag blown over his face. It appeared in Waterloo Place on 29 April 2026.'),
  row('fawcett', 'Millicent Fawcett', 'Gillian Wearing', 'Parliament Square', '2018',
    'The first statue of a woman in Parliament Square, and the first there made by a woman. Her banner reads “Courage calls to courage everywhere”.'),
  row('needle', 'Cleopatra’s Needle', 'For Thutmose III, at Heliopolis', 'Victoria Embankment', 'about 1450 BC',
    'Older than London by a long way: cut for Thutmose III about 1450 BC, taken to Alexandria in 12 BC, and raised beside the Thames in 1878. The bronze sphinxes are Victorian, by George Vulliamy.'),
  row('cavell', 'The Edith Cavell Memorial', 'George Frampton', 'St Martin’s Place', '1920',
    'A nurse who treated the wounded of both sides in occupied Brussels and was shot in 1915 for helping soldiers escape. She stands in white marble before a granite pylon. Her words “Patriotism is not enough” were added in 1924.', true),
  row('betjeman', 'John Betjeman', 'Martin Jennings', 'St Pancras station', '2007',
    'The poet holds on to his hat and looks up at the roof he helped to save. He led the campaign in the 1960s that kept the station from being pulled down.'),
  row('allies', 'Allies', 'Lawrence Holofcener', 'Bond Street', '1995',
    'Churchill and Roosevelt talking on a bench, with just enough room left between them for you to sit down.'),
  row('victoria', 'The Victoria Memorial', 'Thomas Brock, with Aston Webb', 'In front of Buckingham Palace', '1911',
    'Nearly twenty-five metres of white marble at the end of The Mall, with a gilded Winged Victory on top and the Queen seated below, facing the avenue. Unveiled in 1911, finished in 1924.'),
  row('lister', 'The Lister Memorial', 'Thomas Brock', 'Portland Place', '1924',
    'Joseph Lister, who made surgery clean, in bronze on grey Aberdeen granite. A woman points up to him and a boy holds a garland. He lived a short walk away, at 12 Park Crescent.', true),
  row('templebar', 'The Temple Bar Memorial', 'Horace Jones', 'Fleet Street', '1880',
    'Where the old gate of Temple Bar stood, between the City of London and Westminster. The dragon on top is by Charles Bell Birch.'),
  row('energy', 'Physical Energy', 'George Frederic Watts', 'Kensington Gardens', '1907',
    'A rider on a rearing horse, shading his eyes to look for what comes next. Watts worked on it for years; this bronze cast came to the gardens in 1907.'),
  row('burghers', 'The Burghers of Calais', 'Auguste Rodin', 'Victoria Tower Gardens', '1889',
    'Six men of Calais walking out to give themselves up to the English king, so that their town would be spared after eleven months of siege. The Art Fund gave London its cast, and Rodin helped to choose the place beside Parliament.'),
  row('arch', 'Wellington Arch', 'Decimus Burton', 'Hyde Park Corner', '1830',
    'Built from 1826 to 1830 and moved a short way in the 1880s. The bronze on top, by Adrian Jones, came in 1912: Victory coming down on a chariot with four horses.'),
  row('trafficlight', 'Traffic Light Tree', 'Pierre Vivant', 'Trafalgar Way, Poplar', '1998',
    'Eight metres tall, with seventy-five sets of lights that obey no traffic at all. It stood on a roundabout at Canary Wharf until 2011 and was lit again near Billingsgate Market in 2014.'),
  row('albert', 'The Albert Memorial', 'George Gilbert Scott', 'Kensington Gardens', '1872',
    'A Gothic canopy opened in 1872, facing the Royal Albert Hall. Under it sits the Prince in gilded bronze, begun by John Henry Foley and finished by Thomas Brock, with the catalogue of the Great Exhibition in his hand.'),
  row('keats', 'John Keats', 'Stuart Williamson', 'Guy’s Hospital', '2007',
    'He sits in a stone alcove that was once part of old London Bridge. Keats registered at Guy’s in October 1815 and gained his apothecary’s licence in 1816. By that December he had told his guardian he would be a poet instead.', true),
  row('sloane', 'Sir Hans Sloane', 'Michael Rysbrack', 'Chelsea Physic Garden', '1737',
    'The Worshipful Society of Apothecaries founded this garden in 1673 to grow the plants that medicines were made from. In 1722 Sloane leased it to them for five pounds a year, for ever, and they put up his statue in thanks.', true),
];

// Further and further apart: the first after one short jog, the last at about sixteen kilometres.
export const STATUES = LIST.map((s, i) => ({ ...s, km: Math.round((0.15 + 0.2 * i + 0.012 * i * i) * 20) / 20 }));
export const STATUE = Object.fromEntries(STATUES.map(s => [s.id, s]));
// The next one she has not found and has run far enough for (metres in all), or nothing.
export const statueDue = (found, metres) => STATUES.find(s => !found.includes(s.id) && s.km * 1000 <= metres) || null;
export const statueNext = found => STATUES.find(s => !found.includes(s.id)) || null;
