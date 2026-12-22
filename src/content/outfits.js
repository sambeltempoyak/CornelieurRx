// Wardrobe. ids follow the asset rows of the 3D pipeline (C = outfit, B = hair).
// col and trim drive the placeholder doll where her model is not available.
import { outfitPrice } from '../sim/economy.js';
export const HEROINE = 'Ocha';
// No fixed prices: a piece costs a few good shifts at the later of its own
// place on the money path and where she stands now, so it is always worth
// saving for. Ask outfitCost / hairCost with her levels each time it is shown.
export const OUTFITS = [
  { id: 'C001', name: 'Pearl white dress', col: '#EFE9DF', trim: '#C8BBA8' },
  { id: 'C002', name: 'England jersey', col: '#FFFFFF', trim: '#C0605A' },
  { id: 'C007', name: 'Brown gym set', col: '#8B6A55', trim: '#5E4637' },
  { id: 'C003', name: 'Wool trench coat', col: '#B79A74', trim: '#7D6447' },
  { id: 'C009', name: 'Leather chic', col: '#3A3536', trim: '#6E6566' },
  { id: 'C004', name: 'Fur coat', col: '#D9C8B4', trim: '#A89078' },
  { id: 'C010', name: 'Glam black', col: '#22262A', trim: '#B2ABB4' },
];
export const HAIR = [
  { id: 'B001', name: 'Long', col: '#2E2A2A' },
  { id: 'B004', name: 'Short bob', col: '#2E2A2A' },
  { id: 'B005', name: 'Ponytail', col: '#2E2A2A' },
  { id: 'B003', name: 'Pixie', col: '#2E2A2A' },
];
export const outfitCost = (id, L) => outfitPrice(OUTFITS.findIndex(o => o.id === id), OUTFITS.length, L);
export const hairCost = (id, L) => outfitPrice(HAIR.findIndex(h => h.id === id), HAIR.length, L);
