import test from 'node:test';
import assert from 'node:assert/strict';
import { RANDOM_NAMES, randomName } from '../app/names.js';

test('random names: 20 different names that fit the 8-character name box', () => {
  assert.equal(RANDOM_NAMES.length, 20);
  assert.equal(new Set(RANDOM_NAMES).size, 20);
  for (const name of RANDOM_NAMES) assert.ok(name.length <= 8, name);
});
test('randomName never repeats the name it was asked to skip', () => {
  for (const r of [0, 0.5, 0.999999]) {
    const name = randomName(RANDOM_NAMES[0], () => r);
    assert.ok(RANDOM_NAMES.includes(name));
    assert.notEqual(name, RANDOM_NAMES[0]);
  }
});
