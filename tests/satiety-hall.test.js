import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlow } from '../app/flow.js';
import { SATIETY, satietyBefore } from '../app/satiety.js';
import { storySteps } from '../story/script.js';
import { HALL, canStand } from '../games/hall/game.js';
import { createSatietyRush } from '../games/hall/rush.js';

function fixture(steps = storySteps) {
  const games = [];
  const flow = createFlow({
    steps,
    createGame(id, finish, info) {
      const game = { id, finish, info, start() {}, update() {}, draw() {}, dispose() {} };
      games.push(game);
      return game;
    },
  });
  return { flow, games };
}

test('the story goes room (bowl) -> food game -> back to the room at night (satiety fill) -> hall -> 03', () => {
  const ids = storySteps.map((s) => s.id);
  assert.deepEqual(ids.slice(ids.indexOf('room'), ids.indexOf('bridge') + 1), ['room', 'seed', 'room-night', 'hall', 'bridge']);
  const room = storySteps.find((s) => s.id === 'room');
  assert.equal(room.exit, 'bowl', 'the bowl starts the food game');
  const seed = storySteps.find((s) => s.id === 'seed');
  assert.equal(seed.successPopup, false);
  assert.equal(seed.satietyOnSuccess, SATIETY.full);
  const night = storySteps.find((s) => s.id === 'room-night');
  assert.equal(night.kind, 'explore');
  assert.equal(night.satietyRush, true);
  assert.equal(night.night, true);
  assert.ok(!storySteps.find((s) => s.id === 'hall').satietyRush, 'the hall no longer fills satiety');
});

test('satiety starts at 20%, food game success makes it 100% and the night room gets both values to animate', () => {
  const { flow, games } = fixture();
  flow.start();
  assert.equal(flow.getState().satiety, SATIETY.start);
  flow.jump('seed');
  flow.play();
  assert.equal(games.at(-1).info.satiety, 20);
  games.at(-1).finish({ success: true, score: 10 });
  const state = flow.getState();
  assert.equal(state.satiety, 100);
  assert.equal(state.satietyFrom, 20);
  assert.equal(state.step.id, 'room-night');
  assert.equal(state.screen, 'game'); // 결과 팝업 없이 바로 기니의 방
  assert.deepEqual(games.at(-1).info, { satiety: 100, satietyFrom: 20 });
  games.at(-1).finish({ success: true, score: 0 });
  assert.equal(flow.getState().step.id, 'hall');
  games.at(-1).finish({ success: true, score: 1 });
  assert.equal(flow.getState().step.id, 'bridge');
  assert.equal(flow.getState().satiety, 100);
});

test('food game failure keeps the retry popup and satiety unchanged', () => {
  const { flow, games } = fixture();
  flow.jump('seed'); flow.play();
  games.at(-1).finish({ success: false, score: 2 });
  assert.equal(flow.getState().screen, 'result');
  assert.equal(flow.getState().satiety, 20);
});

test('going home or restarting resets satiety; jumping to the night room replays 20 -> 100', () => {
  const { flow, games } = fixture();
  flow.jump('room-night');
  assert.deepEqual(games.at(-1).info, { satiety: 100, satietyFrom: 20 });
  flow.home();
  assert.equal(flow.getState().satiety, SATIETY.start);
  flow.jump('maze');
  assert.equal(flow.getState().satiety, 80, 'the maze starts a little hungrier (satietyOnEnter)');
  flow.start();
  assert.equal(flow.getState().satiety, SATIETY.start);
  assert.deepEqual(satietyBefore(storySteps, 0), { satiety: 20, satietyFrom: 20 });
});

test('the satiety rush fills satiety from 20 to 100 step by step, then finishes', () => {
  const rush = createSatietyRush({ from: 20, to: 100, carry: { x: 124, y: 244, w: 16, h: 100 }, target: { x: 16, y: 28, w: 200 }, random: () => .5 });
  let last = rush.satiety;
  assert.equal(last, 20);
  for (let i = 0; i < 400 && !rush.done; i++) {
    rush.update(1 / 60);
    assert.ok(rush.satiety >= last);
    last = rush.satiety;
  }
  assert.equal(rush.done, true);
  assert.equal(rush.satiety, 100);
});

test('the hall is one straight walk from the start to the door', () => {
  const { start, door } = HALL;
  assert.ok(canStand(start.x, start.y));
  assert.ok(canStand(door.stand.x, door.stand.y));
  for (let x = start.x; x <= door.stand.x; x += 4) assert.ok(canStand(x, start.y), `blocked at x=${x}`);
  for (let y = start.y; y >= door.stand.y; y -= 4) assert.ok(canStand(door.stand.x, y), `blocked at y=${y}`);
});

test('the hall fits one screen (half of the old 1280) and wall props do not overlap each other or the door', () => {
  assert.equal(HALL.width, 640);
  const spans = [
    ...HALL.offices.map((x) => [x - 26, x + 26]), ...HALL.posters.map((x) => [x - 22, x + 22]),
    ...HALL.plants.map((x) => [x - 14, x + 14]), [HALL.cooler - 12, HALL.cooler + 12], [HALL.door.x - 6, HALL.door.x + HALL.door.w + 6],
  ].sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < spans.length; i++) assert.ok(spans[i][0] > spans[i - 1][1], `overlap at x=${spans[i][0]}`);
  assert.ok(spans.at(-1)[1] <= HALL.width && spans[0][0] >= 0);
  assert.ok(HALL.door.stand.x - HALL.start.x > 400, 'still a short walk to the door');
});
