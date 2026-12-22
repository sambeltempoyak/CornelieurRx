// The counter's words: storylines, conditions and clients.
//
// The real rows are written in the Drive sheet "CRX content" (tabs
// Storylines, Conditions, Clients) and arrive in the content bundle under the
// lower-case tab names. A copy of the rows is bundled in sheet-data.js
// (tools/import_text.mjs); the short seeds below are only the last resort. Shapes follow the sheet's columns exactly, so a bundle can replace
// a seed row for row: see useText().
//
// Storylines : id, name, classes (5 or 6 ATC letters), why, meds, stamp, tier_from
// Conditions : id, name, cls (the one right class), meds, tier
// Clients    : id, scale (1 person .. 5 world organisation), kind, name, place, classes, real, tier_from
import { MEDS } from './formulary.js';
import { SHEET } from './sheet-data.js';

const SEED_STORIES = [
  { id: 'rain', name: 'Rainy season', classes: 'R,J,N,A,D', stamp: 'rain', tier_from: 0,
    why: 'Wet weeks bring coughs and chest infections, fever, upset stomachs and damp, itchy skin.' },
  { id: 'heat', name: 'Heatwave', classes: 'A,C,D,N,S', stamp: 'heat', tier_from: 0,
    why: 'Heat dries people out, strains the heart, burns skin and eyes, and brings headaches.' },
  { id: 'flu', name: 'Flu season', classes: 'J,R,N,C,A', stamp: 'flu', tier_from: 0,
    why: 'Flu means vaccines and chest care, fever relief, and extra risk for weak hearts and diabetics.' },
  { id: 'feast', name: 'After the holidays', classes: 'A,C,N,M,R', stamp: 'feast', tier_from: 0,
    why: 'Rich food and late nights: heartburn, blood pressure, low mood, gout and winter coughs.' },
  { id: 'exams', name: 'Exam week', classes: 'N,A,R,D,G', stamp: 'exams', tier_from: 1,
    why: 'Short sleep and stress: headaches, stomach acid, asthma flares, skin flares, missed pills.' },
  { id: 'travel', name: 'Travel clinic', classes: 'P,J,A,R,D,N', stamp: 'travel', tier_from: 2,
    why: 'Travellers need malaria tablets, vaccines, rehydration salts, antihistamines and sun care.' },
  { id: 'elders', name: 'Older people’s clinic', classes: 'C,B,M,N,S,A', stamp: 'elders', tier_from: 3,
    why: 'Later life gathers heart disease, blood thinners, thin bones, memory and pain, and eye drops.' },
  { id: 'ward', name: 'Cancer day ward', classes: 'L,A,N,B,H,V', stamp: 'ward', tier_from: 4,
    why: 'Chemotherapy comes with anti-sickness medicine, pain relief, blood support, steroids and antidotes.' },
];

const SEED_CLIENTS = [
  // People are invented. Institutions are real.
  ...['Mrs Whitcombe', 'Mr Okafor', 'Dewi', 'Mrs Patel', 'Tom Hargreaves', 'Lena Fischer', 'Grace Adeyemi', 'Mr Tanaka', 'Nadia Rahman', 'Kofi Mensah', 'Mei Lin', 'Pak Joko', 'Hana Yilmaz', 'Mr Brennan']
    .map((name, i) => ({ id: `p${i + 1}`, scale: 1, kind: 'person', name, real: false })),
  ...['Borough Road Surgery', 'Harbour Lane Pharmacy', 'St Olave’s Walk-in Clinic', 'Riverside Care Home', 'Elm Court Dental Practice', 'Mill Street Midwives']
    .map((name, i) => ({ id: `c${i + 1}`, scale: 2, kind: 'clinic', name, real: false })),
  ...['Guy’s and St Thomas’ NHS Foundation Trust', 'University College London Hospitals', 'Great Ormond Street Hospital', 'Moorfields Eye Hospital', 'Hasan Sadikin General Hospital', 'Royal Marsden Hospital', 'Singapore General Hospital']
    .map((name, i) => ({ id: `h${i + 1}`, scale: 3, kind: 'hospital', name, real: true })),
  ...['NHS Supply Chain', 'NHS England', 'Kimia Farma', 'UK Health Security Agency', 'Thailand Government Pharmaceutical Organization', 'Scottish National Blood Transfusion Service']
    .map((name, i) => ({ id: `n${i + 1}`, scale: 4, kind: 'national body', name, real: true })),
  ...['UNICEF Supply Division', 'The Global Fund', 'Gavi, the Vaccine Alliance', 'Médecins Sans Frontières', 'PAHO Strategic Fund', 'World Health Organization']
    .map((name, i) => ({ id: `w${i + 1}`, scale: 5, kind: 'world organisation', name, real: true })),
];

const letters = v => (Array.isArray(v) ? v : String(v || '').split(',')).map(x => String(x).trim()).filter(Boolean);
const ids = letters;
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

export let STORIES = [], CONDITIONS = [], CLIENTS = [];

// Take rows in the sheet's shape. Anything missing falls back to the seeds;
// rows marked as dropped in `status` are left out.
export function useText({ storylines, conditions, clients } = {}, meds = MEDS) {
  const live = rows => (rows || []).filter(r => r && r.id && !/^(cut|drop|draft-off)/i.test(r.status || ''));
  const known = new Set(meds.map(m => m.cls));
  STORIES = (live(storylines).length ? live(storylines) : SEED_STORIES).map(s => ({
    id: s.id, name: s.name, why: s.why || '', stamp: s.stamp || s.id, tierFrom: +s.tier_from || 0,
    classes: letters(s.classes).filter(c => known.has(c)), meds: ids(s.meds),
  })).filter(s => s.classes.length >= 4);
  // Without a Conditions tab, each medicine's own use stands in as its condition.
  const conds = live(conditions).length ? live(conditions)
    : meds.map(m => ({ id: 'use-' + m.id, name: cap(m.use), cls: m.cls, meds: [m.id], tier: m.tier }));
  CONDITIONS = conds.map(c => ({ id: c.id, name: c.name, cls: c.cls, meds: ids(c.meds), tier: +c.tier || 0 }));
  CLIENTS = (live(clients).length ? live(clients) : SEED_CLIENTS).map(c => ({
    id: c.id, scale: Math.max(1, Math.min(5, +c.scale || 1)), kind: c.kind || '', name: c.name, place: c.place || '',
    classes: letters(c.classes), real: c.real === true || /^true$/i.test(String(c.real)), tierFrom: +c.tier_from || 0,
  }));
}
useText(SHEET);
