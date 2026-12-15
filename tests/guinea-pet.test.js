import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlow } from '../app/flow.js';
import { guineaHit } from '../app/draw.js';
import { storySteps } from '../story/script.js';

test('clicking on the guinea picture counts, clicking beside it does not', () => {
  assert.equal(guineaHit(100, 100, 100, 100), true);
  assert.equal(guineaHit(100, 100, 120, 118), true, 'a little slack for fingers');
  assert.equal(guineaHit(100, 100, 140, 100), false);
  assert.equal(guineaHit(480, 450, 480 + 30, 450, 48), true, 'bigger guineas have a bigger hit box');
});

function fixture() {
  const pets = [];
  const flow = createFlow({
    steps: storySteps,
    createGame(id) { return { start() {}, update() {}, draw() {}, dispose() {}, pet(x, y) { pets.push([id, x, y]); return true; } }; },
  });
  return { flow, pets };
}

test('petting works in the walking scenes (room, hall, office investigation) but not in the timed games', () => {
  const { flow, pets } = fixture();
  for (const id of ['room', 'hall', 'office-investigation']) {
    flow.jump(id);
    assert.equal(flow.getState().screen, 'game');
    assert.equal(flow.pet(10, 20), true, id);
  }
  assert.deepEqual(pets.map(([id]) => id), ['room', 'hall', 'office-investigation']);
  for (const id of ['seed', 'maze', 'press']) {
    flow.jump(id); flow.play();
    assert.equal(flow.getState().screen, 'game');
    assert.equal(flow.pet(10, 20), false, `${id} is a timed game`);
  }
  flow.jump('prologue');
  assert.equal(flow.pet(10, 20), false, 'no guinea to pet on story screens');
  assert.equal(pets.length, 3);
});

test('the first room tells the player to pet the guinea, the hall does not repeat it', () => {
  const step = (id) => storySteps.find((s) => s.id === id);
  assert.ok(step('room').guideOverlay.pet.includes('쓰다듬'));
  assert.ok(!step('hall').opening.some((line) => line.text.includes('쓰다듬')));
});
