// Twelve soft toys, ten of true animals and two of legends (their `what` says so), an easter egg of the jog. One more can turn up each time her town
// passes another ten buildings, and which one is chance; she finds it on the promenade and it moves to her window seat.
// Nobody is told how many there are: no screen may show a count, an outline or an empty place.
// `kind` is the animal in the jog that comes by more often once she owns the toy (ui/critters.js).
// `src`: where it was read, 23 and 27 Dec 2026: a name and its page, and a second pair where the story has two. `art`: the name of its files (assets/plush/, tools/plush/shape.js).
// `id` is what a save holds, so it never changes, also when another animal takes the place of a toy: whoever had the old one has the new one
// now. On 27 Dec 2026 Togo, Athena and Hamish came for three invented toys (pudding, crumpet, foxglove), and Sefton, Winter, Punch and
// Wallace for Vida the horse, Willow the donkey, King Billy the goat and the sheep of Southwark Bridge; then, after all of them had been read
// about and ranked, Winnie for Gargi the pelican, the unicorn for the Tower raven and the Jade Rabbit for Romeo the fox. The back of each tag: plushie-notes.js.
const row = (id, name, what, kind, say, src, art = id) => ({ id, name, what, kind, say, src, art });
export const PLUSHIES = [
  row('larry', 'Larry', 'The Downing Street cat', 'tabby', 'Fifteen years at Number 10 in February 2026. Prime ministers come and go; he keeps the windowsill.', ['Malay Mail', 'https://malaymail.com/news/life/2026/02/15/paw-patrol-larry-the-cat-celebrates-15-years-at-no-10-downing-street-as-uks-top-political-mouser/209302']),
  row('pudding', 'Togo', 'Sled dog, Alaska', 'sled', 'In 1925 diphtheria came to Nome. He was twelve, and led his team over 261 miles of ice and snow in the relay that brought the serum.', ['National Park Service', 'https://www.nps.gov/people/togo.htm'], 'togo'),
  row('raven', 'The unicorn', 'A legend, Blackfriars', 'unicorn', 'Two gold unicorns hold up the arms of the Society of Apothecaries. King James I gave them their charter in 1617, and the unicorns come from his own royal arms.', ['Society of Apothecaries', 'https://apothecaries.org/?p=482'], 'unicorn'),
  row('crumpet', 'Athena', 'Florence Nightingale’s owl', 'owl', 'Florence saved her from a group of boys at the Acropolis and took her home. She liked to ride on her shoulder, or in her pocket.', ['Florence Nightingale Museum', 'https://www.florence-nightingale.co.uk/?p=9740'], 'athena'),
  row('pelican', 'Winnie', 'London Zoo, 1914', 'bear', 'An army vet from Canada bought her as an orphaned cub, and took her along to the war. That December he left her at London Zoo, so tame and gentle that the children adored her.', ['London Zoo', 'https://www.londonzoo.org/zoo-stories/history-of-london-zoo/famous-animals-london-zoo/winnie-pooh-origins'], 'winnie'),
  row('romeo', 'The Jade Rabbit', 'A legend, the moon', 'moonrabbit', 'Look at the full moon and you may see him, with pestle and mortar. He grinds the elixir of long life for the goddess Chang’e.', ['The Met', 'https://www.metmuseum.org/art/collection/search/61405?pkgids=812'], 'jade-rabbit'),
  row('sheep', 'Wallace', 'The swan of Hampstead Heath', 'swan', 'He met a widow at the Swan Sanctuary, and in 2020 he moved in with her on the Heath. When she was hurt, he minded the cygnets.', ['Evening Standard', 'https://ca.news.yahoo.com/hampstead-heaths-widow-swan-reunited-155557642.html'], 'wallace'),
  row('willow', 'Winter', 'Llama, Belgium', 'llama', 'In 2016 she made antibodies against two coronaviruses. In 2020 scientists joined two copies of one of them, and in the laboratory it blocked the spike of COVID-19.', ['University of Texas at Austin', 'https://molecularbiosci.utexas.edu/news/research/antibodies-llamas-could-help-fight-against-covid-19'], 'winter'),
  row('foxglove', 'Hamish', 'Highland bull, Kilmahog', 'highlander', 'In 1996 mad cow disease condemned all cattle over three. A campaign called Save Hamish spared him, and he lived until 2014, photographed by the world.', ['Stirling Smith museum', 'https://www.smithmuseum.scot/?p=8038'], 'hamish-dossan'),
  row('vida', 'Sefton', 'Household Cavalry', 'trooper', 'In 1982 a bomb in Hyde Park hurt him so badly that he was given half a chance. After eight hours of surgery he got well, and went back on duty.', ['Household Cavalry Museum', 'https://householdcavalrymuseum.co.uk/blog/seftons-story-courage-in-the-face-of-tragedy/'], 'sefton'),
  row('billy', 'Punch', 'Ichikawa City Zoo, Japan', 'macaque', 'His mother left him, so his keepers gave him a toy orangutan. He ran to hug it whenever the others shooed him away. On his first birthday 2,500 cards came.', ['Associated Press', 'https://www.opb.org/article/2026/12/11/punch-the-orphaned-monkey-in-japan-that-moved-many-worldwide-has-died/'], 'punch'),
  row('viola', 'Viola', 'London’s husky', 'husky', 'She greets strangers on the trains and streets of London, and millions follow her walks. Now she knows the window seat.', ['Famous Birthdays', 'https://www.famousbirthdays.com/people/viola-snow.html'], 'viola-husky'),
];
export const PLUSH = Object.fromEntries(PLUSHIES.map(p => [p.id, p]));
export const plushPic = id => new URL(`../../assets/plush/${PLUSH[id].art}.webp`, import.meta.url).href;
// The next toy that may turn up, or nothing: one for every ten buildings in her town, any of those she does not have.
// `first`: the one that comes before the others in this game, when somebody chose it for her (screens/greeting.js, firstToy).
// After Viola, when she was chosen, comes Hamish.
const THEN = { viola: 'foxglove' };
export function plushDue(have, built, dice = Math.random, first = '') {
  const left = PLUSHIES.filter(p => !have.includes(p.id)); if (PLUSHIES.length - left.length >= Math.floor(built / 10)) return null;
  return left.find(p => p.id === first) || left.find(p => p.id === THEN[first]) || left[Math.floor(dice() * left.length)] || null;
}
