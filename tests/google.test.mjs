// Which browsers show Google's account list themselves, and which need Google's own small window.
import test from 'node:test';
import assert from 'node:assert/strict';
import { listInBrowser } from '../src/core/google.js';

const nav = (...brands) => ({ userAgentData: { brands: brands.map(brand => ({ brand })) } });
test('a browser with a maker keeps the list of its own', () => {
  for (const maker of ['Google Chrome', 'Microsoft Edge', 'Opera', 'Brave', 'Samsung Internet']) assert.equal(listInBrowser(nav('Not:A-Brand', 'Chromium', maker)), true, maker);
});
test('a window inside another app gets the small window', () => {
  assert.equal(listInBrowser(nav('Not:A-Brand', 'Chromium')), false);
  assert.equal(listInBrowser(nav('Chromium', 'Not_A Brand')), false);
});
test('Safari and Firefox name nobody: nothing changes there', () => {
  assert.equal(listInBrowser({}), true);
  assert.equal(listInBrowser(undefined), true);
  assert.equal(listInBrowser(nav()), true);
});
