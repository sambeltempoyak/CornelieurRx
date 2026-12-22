// What the home screen asks for: a building for a pillar level, her mansion,
// and the far town. Drawn art (art.js) wins; the placeholder fills the gaps.
import * as art from './art.js';
import * as ph from './placeholder.js';
import { PILLAR } from '../../content/pillars.js';

const or = (a, b) => { try { const s = a(); if (s) return s; } catch (e) { /* fall back */ } return b(); };
export const buildingSvg = (pillar, level) => or(() => art.building(pillar, level), () => ph.building(pillar, level, PILLAR[pillar]?.color));
export const mansionSvg = stage => or(() => art.mansion(stage), () => ph.mansion(stage));
export const backdropSvg = stage => or(() => art.backdrop(stage), () => ph.backdrop(stage));
// The plot box every building is drawn in.
export const PLOT_BOX = { w: 200, h: 220, cx: 100, cy: 170 };
