import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlow } from '../app/flow.js';
import { stageOf, stageSteps } from '../app/stages.js';
import { storySteps } from '../story/script.js';
import { satietyBefore } from '../app/satiety.js';

test('stages are the screens you play (not story screens): 6 in all', () => {
  assert.deepEqual(stageSteps(storySteps).map((s) => s.id), ['room', 'seed', 'hall', 'maze', 'office-investigation', 'press']);
  assert.deepEqual(stageOf(storySteps, 'room'), { stage: 1, stageTotal: 6 });
  assert.deepEqual(stageOf(storySteps, 'press'), { stage: 6, stageTotal: 6 });
  assert.deepEqual(stageOf(storySteps, 'room-night'), { stage: 2, stageTotal: 6 }, 'the night room shares the food game stage');
  assert.deepEqual(stageOf(storySteps, 'hall'), { stage: 3, stageTotal: 6 });
});

test('satiety: 20% at first, 100% after the food game, then slowly down to 40% at the press conference', () => {
  const at = (id) => satietyBefore(storySteps, storySteps.findIndex((s) => s.id === id) + 1).satiety;
  assert.equal(at('room'), 20);
  assert.equal(at('room-night'), 100);
  assert.equal(at('hall'), 100);
  assert.equal(at('maze'), 80);
  assert.equal(at('office-investigation'), 60);
  assert.equal(at('press'), 40);
  assert.equal(at('epilogue'), 40, 'it stays after the press conference');
});

test('playing through: entering a hungrier step lowers satiety once and remembers the old value', () => {
  const flow = createFlow({ steps: storySteps, createGame() { return { start() {}, update() {}, draw() {}, dispose() {} }; } });
  flow.jump('hall');
  assert.equal(flow.getState().satiety, 100);
  flow.jump('maze');
  assert.deepEqual([flow.getState().satietyFrom, flow.getState().satiety], [100, 80]);
});

test('story screens can step back one line with prev()', () => {
  const flow = createFlow({ steps: storySteps, createGame() { return { start() {}, update() {}, draw() {}, dispose() {} }; } });
  flow.start();
  flow.prev();
  assert.equal(flow.getState().lineIndex, 0, 'nothing before the first line');
  flow.next(); flow.next();
  assert.equal(flow.getState().lineIndex, 2);
  flow.prev();
  assert.equal(flow.getState().lineIndex, 1);
});
