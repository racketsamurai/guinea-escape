import test from 'node:test';
import assert from 'node:assert/strict';
import { art } from '../app/art.js';
import { drawGuinea, createGuineaMotion, guineaFacing, GUINEA_MOTION } from '../app/draw.js';

test('diagonal input shows the sideways picture (plan B) and no input keeps the current facing', () => {
  assert.equal(guineaFacing(1, -1, 'down'), 'right');
  assert.equal(guineaFacing(-1, 1, 'up'), 'left');
  assert.equal(guineaFacing(0, -1, 'left'), 'up');
  assert.equal(guineaFacing(0, 0, 'left'), 'left');
});

test('motion switches between idle and walk, and interact plays once before returning to idle', () => {
  const m = createGuineaMotion();
  m.update(.1, false);
  assert.equal(m.pose.mode, 'idle');
  m.update(.1, true);
  assert.deepEqual(m.pose, { mode: 'walk', t: .1 });
  m.interact();
  m.update(.2, false);
  assert.equal(m.pose.mode, 'interact');
  for (let i = 0; i < 10; i++) m.update(.1, false);
  assert.equal(m.pose.mode, 'idle');
  m.interact();
  m.update(.05, true); // 걷기 시작하면 살펴보기를 바로 멈춤
  assert.equal(m.pose.mode, 'walk');
});

test('drawGuinea picks the frame from the motion sheet and stops interact on its last frame', () => {
  const calls = [];
  const p = { image: (...args) => calls.push(args) };
  art.guinea['walk-right'] = { width: 48 * 11 };
  art.guinea['interact-up'] = { width: 48 * 5 };
  try {
    drawGuinea(p, 100, 100, 'right', 32, { mode: 'walk', t: 3 / GUINEA_MOTION.walk + .001 });
    assert.deepEqual(calls[0].slice(1), [84, 84, 32, 32, 3 * 48, 0, 48, 48]);
    drawGuinea(p, 100, 100, 'up', 64, { mode: 'interact', t: 9 });
    assert.equal(calls[1][5], 4 * 48);
  } finally {
    delete art.guinea['walk-right'];
    delete art.guinea['interact-up'];
  }
});
