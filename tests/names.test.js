import test from 'node:test';
import assert from 'node:assert/strict';
import { RANDOM_NAMES, randomName, NAME_MAX, clampName } from '../app/names.js';

test('random names: 20 different names that fit the 10-character name box', () => {
  assert.equal(RANDOM_NAMES.length, 20);
  assert.equal(new Set(RANDOM_NAMES).size, 20);
  for (const name of RANDOM_NAMES) assert.ok([...name].length <= NAME_MAX, name);
});
test('names stop at 10 characters, counting Korean, letters and emoji as one each', () => {
  assert.equal(NAME_MAX, 10);
  assert.equal(clampName('가나다라마바사아자차카타'), '가나다라마바사아자차');
  assert.equal(clampName('ABCDEFGHIJK'), 'ABCDEFGHIJ');
  assert.equal([...clampName('🐹🐹🐹🐹🐹🐹🐹🐹🐹🐹🐹')].length, 10);
  assert.equal(clampName('햄찌'), '햄찌');
});
test('randomName never repeats the name it was asked to skip', () => {
  for (const r of [0, 0.5, 0.999999]) {
    const name = randomName(RANDOM_NAMES[0], () => r);
    assert.ok(RANDOM_NAMES.includes(name));
    assert.notEqual(name, RANDOM_NAMES[0]);
  }
});
