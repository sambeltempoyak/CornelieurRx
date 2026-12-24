// Her popularity in words: what the number is made of, for her journal (screens/record.js) and the books (ui/books.js).
// The sums are in sim/popularity.js.
import { popularity } from '../sim/popularity.js';
import { folk } from '../sim/economy.js';

const WORDS = {
  followers: 'Followers on Instagram',
  patients: 'Patients she looks after',
  students: 'Students sponsored and trained',
  medicines: 'Medicines of her own',
  trial: 'Patients in her trials',
  countries: 'Countries that approve her medicines',
  doses: 'Doses her plants make in a year',
};
// What there is to show, each as [what, how many]. A part of her work she has not begun is left out.
export const popularityRows = (known, levels) => popularity(known, levels).filter(([, n]) => n > 0).map(([id, n]) => [WORDS[id], folk(n)]);
