// What is going on outside the counter, told with one small picture beside the
// shift number. A design sketch for now: an event sets the scene and changes
// nothing on the shelf but which classes
// are stocked that day (`classes`; the shelf fills up from the rest if short). `art` is drawn in a 40 box.
export const EVENTS = [
  { id: 'rain', classes: ['R', 'J', 'N', 'A', 'D'], name: 'Rainy season', line: 'Rain since dawn. Wet shoes at the door, and the first coughs of the season.',
    art: '<path d="M6 21a14 13 0 0 1 28 0q-3.500-3-7 0-3.500-3-7 0-3.500-3-7 0-3.500-3-7 0z" fill="#8FB4E0"/><path d="M13 21a7 13 0 0 1 14 0" fill="#B9D2EE"/><path d="M20 20v11a3 3 0 0 1-6 0" fill="none" stroke="#5A5F86" stroke-width="2.200" stroke-linecap="round"/><path d="M20 6v3" stroke="#5A5F86" stroke-width="2.200" stroke-linecap="round"/><path d="M31 27l-1.500 4M35 24l-1.500 4M7 27l-1.500 4" stroke="#8FB4E0" stroke-width="2" stroke-linecap="round"/>' },
  { id: 'market', classes: ['A', 'C', 'M', 'N', 'R'], name: 'Market day', line: 'The hall is full by nine. Everyone has remembered their prescription at once.',
    art: '<path d="M5 14h30l-2-7H7z" fill="#F0929A"/><path d="M11 7l-1.500 7M17.500 7l-.5 7M23 7l.5 7M29 7l1.500 7" stroke="#FFF3EE" stroke-width="3"/><path d="M5 14a3.750 3.750 0 0 0 7.500 0 3.750 3.750 0 0 0 7.500 0 3.750 3.750 0 0 0 7.500 0 3.750 3.750 0 0 0 7.500 0" fill="#FBD3D0"/><rect x="8" y="19" width="24" height="15" rx="2" fill="#FFF6EA" stroke="#DDBB79" stroke-width="1.200"/><circle cx="14" cy="27" r="3" fill="#A9CB8E"/><circle cx="20" cy="27" r="3" fill="#BFA4E2"/><circle cx="26" cy="27" r="3" fill="#F7B27E"/>' },
  { id: 'heat', classes: ['A', 'D', 'S', 'R', 'C'], name: 'Dry season', line: 'Hot, bright and dusty. Water bottles on the counter and a fan in the corner.',
    art: '<circle cx="20" cy="20" r="8" fill="#F8D06A"/><path d="M20 4v5M20 31v5M4 20h5M31 20h5M8.700 8.700l3.500 3.500M27.800 27.800l3.500 3.500M31.300 8.700l-3.500 3.500M12.200 27.800l-3.500 3.500" stroke="#F0B03F" stroke-width="2.600" stroke-linecap="round"/><circle cx="17" cy="18" r="2.500" fill="#FFF3C4"/>' },
  { id: 'exams', classes: ['N', 'A', 'M', 'R', 'D'], name: 'Exam week', line: 'The school of pharmacy has exams. Students drift in between papers, short of sleep.',
    art: '<path d="M7 9q6.500-3 13 1 6.500-4 13-1v21q-6.500-3-13 1-6.500-4-13-1z" fill="#FFF6EA" stroke="#B9A6DA" stroke-width="1.500" stroke-linejoin="round"/><path d="M20 10v21" stroke="#B9A6DA" stroke-width="1.500"/><path d="M10.500 14.500q3-1 6 0M10.500 19q3-1 6 0M10.500 23.500q3-1 6 0M23.500 14.500q3-1 6 0M23.500 19q3-1 6 0" stroke="#8D72A8" stroke-width="1.500" stroke-linecap="round" fill="none"/><path d="M27 22v9l2.500-2 2.500 2v-9z" fill="#F0929A"/>' },
];
// One event runs for three shifts, then the next.
export const eventFor = shiftsDone => EVENTS[Math.floor(shiftsDone / 3) % EVENTS.length];
