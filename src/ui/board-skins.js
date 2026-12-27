// The looks of the three puzzle boards (screens/games.js). Each game keeps its own, chosen with the little board at the top right, and
// what she chose is kept in her game (S.looks: game -> id). The first is what lies there until she chooses. The ids are promises: add,
// never rename. A look is: its three names and what Ocha says of it, the paints for the canvas (ui/games-art.js), and `ink` for the
// one without colour. What the page itself needs (squares, notes, the room behind) stands under [data-look] in styles/games.css.
//
// A new look: one more entry here, its lines in games.css, and a look at all three games.
const GILT = ['#F6DFA6', '#C99444', '#F1D08A'];

export const LOOKS = [
  {
    id: 'plum', dark: true,
    name: { tatami: 'Fresh rush', sudoku: 'Plum lacquer', fillomino: 'Physic garden' },
    say: { tatami: 'Fresh rush, still a little green.', sudoku: 'Plum lacquer with a gilt line, as it was.', fillomino: 'A physic garden, like the one the apothecaries keep in Chelsea.' },
    frame: { rim: ['#FFFDFB', '#FBE0E2', '#DCC7EC'], glow: '#C9B2DE', under: '#8E72B4', line: GILT, bed: '#4B3862', shadow: 'rgba(56,32,100,.5)' },
    dish: { from: '#FFFFFF', to: '#E3D2EC', line: '#D0A04F' },
    light: ['rgba(255,214,150,.16)', 'rgba(96,60,160,.2)'],
    mat: { across: ['#E9E5BD', '#D9D8A9', '#CFCF9F'], down: ['#D3D6A6', '#C6CC99', '#BBC290'], hi: '255,253,225', lo: '106,112,60', seam: 'rgba(92,96,56,.16)', cloth: ['#7A4B86', '#54508F', '#8C4F78'], stud: '#EBCB8B', edge: 'rgba(48,34,70,.55)' },
    tray: 'lacquer', lines: { under: 'rgba(30,14,52,.55)', over: GILT },
    garden: { ground: 'lawn', dark: false, edge: GILT, shade: 'rgba(48,74,40,.45)' },
  },
  {
    // tin glaze and cobalt: the drug jars of the old apothecaries were made of the same ware
    id: 'delft', dark: false,
    name: { tatami: 'Blue cloth', sudoku: 'Delft tiles', fillomino: 'Tiled court' },
    say: { tatami: 'Bleached straw and blue cloth. It feels like early morning.', sudoku: 'Blue and white, like the jars on an old apothecary’s shelf.', fillomino: 'A tiled court, with a bed for every herb.' },
    frame: { rim: ['#FFFFFF', '#EEF1F8', '#C9D4EA'], glow: '#B4C2DF', under: '#5E78B0', line: ['#5C7FC6', '#2C4B92', '#4B6DB6'], bed: '#33508F', shadow: 'rgba(36,52,104,.5)' },
    dish: { from: '#F2F6FF', to: '#B9C9E8', line: '#3D5FAA' },
    light: ['rgba(255,224,170,.16)', 'rgba(64,80,160,.16)'],
    mat: { across: ['#F6F0DA', '#ECE5CE', '#DFD9C5'], down: ['#E7E3D0', '#DBD9C9', '#CDCDC2'], hi: '255,255,246', lo: '122,120,96', seam: 'rgba(96,100,96,.16)', cloth: ['#2F4F95', '#4A6CB4', '#27407C'], stud: '#EAF0FC', edge: 'rgba(30,40,84,.5)' },
    tray: 'tiles', lines: { under: 'rgba(255,255,255,.95)', over: ['#4B6DB6', '#27458A', '#4465AE'] },
    garden: { ground: 'tiles', dark: false, edge: ['#5C7FC6', '#27458A', '#4465AE'], shade: 'rgba(30,48,104,.4)' },
  },
  {
    id: 'walnut', dark: true,
    name: { tatami: 'Old straw', sudoku: 'Walnut drawer', fillomino: 'Good soil' },
    say: { tatami: 'Straw goes gold like this when it has seen a few summers.', sudoku: 'Walnut and brass, like a drawer in an old dispensary.', fillomino: 'Good dark soil, raked this morning.' },
    frame: { gloss: 'rgba(255,222,172,.55)', rim: ['#B9855A', '#8E5C39', '#5E3822'], glow: '#7A4E30', under: '#3E2314', line: ['#F9E2A4', '#C08A35', '#EFCB7E'], bed: '#321B10', shadow: 'rgba(58,30,16,.55)' },
    dish: { from: '#FFFBF0', to: '#EAD6B8', line: '#B9812F' },
    light: ['rgba(255,214,140,.2)', 'rgba(60,24,40,.22)'],
    mat: { across: ['#F0D49A', '#E2BE7E', '#D3A969'], down: ['#DFBB7D', '#D1A768', '#BF9457'], hi: '255,243,200', lo: '120,78,30', seam: 'rgba(110,72,30,.18)', cloth: ['#7A3434', '#4E3625', '#8A4F28'], stud: '#F3D592', edge: 'rgba(66,34,20,.55)' },
    tray: 'wood', lines: { under: 'rgba(28,12,4,.6)', over: ['#FBE6AC', '#BE8833', '#EFCB7E'] },
    garden: { ground: 'soil', dark: true, edge: ['#FBE6AC', '#BE8833', '#EFCB7E'], shade: 'rgba(20,8,2,.6)' },
  },
  {
    // paper and ink: nothing on the board has a colour but the number she is looking at (Ejak, 26 Dec 2026)
    id: 'ink', dark: false, ink: true,
    name: { tatami: 'Ink', sudoku: 'Ink', fillomino: 'Ink' },
    say: { tatami: 'Only ink and paper. The number you choose keeps its colour.', sudoku: 'Only ink and paper. The number you choose keeps its colour.', fillomino: 'Only ink and paper. The number you choose keeps its colour.' },
    frame: { rim: ['#FFFFFF', '#F3F1F1', '#D5D3D8'], glow: '#C3C1C7', under: '#8E8B95', line: ['#5A5663', '#2B2733', '#4C4856'], bed: '#2B2733', shadow: 'rgba(30,28,36,.45)' },
    dish: { from: '#FFFFFF', to: '#E7E5E9', line: '#6A6672' },
    light: ['rgba(255,255,255,.14)', 'rgba(40,36,50,.12)'],
    mat: { across: ['#F1EFEC', '#E5E3E1', '#D9D7D7'], down: ['#D7D5D6', '#CBC9CB', '#BFBDC1'], hi: '255,255,255', lo: '70,68,76', seam: 'rgba(60,58,66,.16)', cloth: ['#2B2733', '#45414D', '#24212B'], stud: '#DEDCE2', edge: 'rgba(26,24,32,.6)' },
    tray: 'paper', lines: { under: 'rgba(255,255,255,.7)', over: ['#3A3642', '#1F1C26', '#36323E'] },
    garden: { ground: 'paper', dark: false, edge: ['#4C4856', '#1F1C26', '#36323E'], shade: 'rgba(30,28,36,.35)' },
  },
];
export const lookOf = (game, looks) => LOOKS.find(l => l.id === (looks || {})[game]) || LOOKS[0];
