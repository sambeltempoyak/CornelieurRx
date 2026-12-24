// The card for one account: who receives it, and that neither its reader nor its words are in this repository.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const src = readFileSync(new URL('../src/screens/greeting.js', import.meta.url), 'utf8');
const isFor = new Function(src.match(/export (function isFor[\s\S]*?\n\})/)[1] + '; return isFor;')();

test('it goes to an account that was let in and carries the name, and to nobody else', () => {
  const card = { for: ['Annabel'] };
  assert.ok(isFor(card, { approved: true, name: 'Annabel', email: 'x@example.org' }));
  assert.ok(isFor(card, { approved: true, name: 'A.', email: 'annabelsmith@example.org' }));
  assert.ok(!isFor(card, { approved: false, name: 'Annabel', email: 'x@example.org' }), 'not before the door has let her in');
  assert.ok(!isFor(card, { approved: true, name: 'Bea', email: 'bea@annabel.example' }), 'the domain does not count');
  assert.ok(!isFor(card, null));
  assert.ok(!isFor({}, { approved: true, name: 'Annabel', email: '' }));
  assert.ok(!isFor({ for: [''] }, { approved: true, name: 'Annabel', email: '' }), 'an empty name is not everybody');
});

test('it opens every start only in the versions it names', () => {
  const everyTime = new Function('return ' + src.match(/export const everyTime = (.*);\n/)[1])();
  assert.ok(everyTime({ versions: ['1.0.0'] }, 'v1.0.0'));
  assert.ok(!everyTime({ versions: ['1.0.0'] }, 'v1.0.1') && !everyTime({}, 'v1.0.0') && !everyTime({ versions: ['1.0.0'] }, undefined));
});

test('the card lives with her private files, and showing it writes nothing to the save', () => {
  assert.ok(!existsSync(new URL('../greeting.json', import.meta.url)) && !existsSync(new URL('../kit/greeting.json', import.meta.url)));
  assert.ok(!/patch\(|save\(|\bS\.\w+\s*=[^=]/.test(src), 'the save is only read');
});
