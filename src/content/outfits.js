// Wardrobe. ids follow the asset rows of the 3D pipeline (C = outfit, B = hair).
// col and trim drive the placeholder doll where her model is not available.
import { priceAlong } from '../sim/economy.js';
export const HEROINE = 'Ocha';
// Prices sit along the same money path as the investments: `at` is how far
// along it (0 to 1) she is when the piece costs about two good shifts.
const at = share => priceAlong(share, 2);
export const OUTFITS = [
  { id: 'C001', name: 'Pearl white dress', price: 0, col: '#EFE9DF', trim: '#C8BBA8' },
  { id: 'C002', name: 'England jersey', price: at(0.03), col: '#FFFFFF', trim: '#C0605A' },
  { id: 'C007', name: 'Brown gym set', price: at(0.08), col: '#8B6A55', trim: '#5E4637' },
  { id: 'C003', name: 'Wool trench coat', price: at(0.15), col: '#B79A74', trim: '#7D6447' },
  { id: 'C009', name: 'Leather chic', price: at(0.25), col: '#3A3536', trim: '#6E6566' },
  { id: 'C004', name: 'Fur coat', price: at(0.4), col: '#D9C8B4', trim: '#A89078' },
  { id: 'C010', name: 'Glam black', price: at(0.6), col: '#22262A', trim: '#B2ABB4' },
];
export const HAIR = [
  { id: 'B001', name: 'Long', price: 0, col: '#2E2A2A' },
  { id: 'B004', name: 'Short bob', price: at(0.02), col: '#2E2A2A' },
  { id: 'B005', name: 'Ponytail', price: at(0.06), col: '#2E2A2A' },
  { id: 'B003', name: 'Pixie', price: at(0.12), col: '#2E2A2A' },
];
