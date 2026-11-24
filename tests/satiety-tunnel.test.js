import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlow } from '../app/flow.js';
import { SATIETY, satietyBefore } from '../app/satiety.js';
import { storySteps } from '../story/script.js';
import { TUNNEL, canStand } from '../games/tunnel/game.js';
import { createSatietyRush } from '../games/seed/celebrate.js';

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

test('the story puts the tunnel scene right after the food game and before 03', () => {
  const ids = storySteps.map((s) => s.id);
  assert.equal(ids.indexOf('tunnel'), ids.indexOf('seed') + 1);
  assert.equal(ids.indexOf('bridge'), ids.indexOf('tunnel') + 1);
  const seed = storySteps.find((s) => s.id === 'seed');
  assert.equal(seed.successPopup, false);
  assert.equal(seed.satietyOnSuccess, SATIETY.full);
  assert.equal(storySteps.find((s) => s.id === 'tunnel').kind, 'explore');
});

test('satiety starts at 20%, the food game success fills it to 100% and skips the result popup', () => {
  const { flow, games } = fixture();
  flow.start();
  assert.equal(flow.getState().satiety, SATIETY.start);
  flow.jump('seed');
  assert.equal(flow.getState().satiety, 20);
  flow.play();
  assert.equal(games.at(-1).info.satiety, 20);
  games.at(-1).finish({ success: true, score: 10 });
  const state = flow.getState();
  assert.equal(state.satiety, 100);
  assert.equal(state.step.id, 'tunnel');
  assert.equal(state.screen, 'game');
  assert.equal(games.at(-1).id, 'tunnel');
  assert.equal(games.at(-1).info.satiety, 100);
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

test('going home or restarting resets satiety; jumping past the food game shows it full', () => {
  const { flow } = fixture();
  flow.jump('tunnel');
  assert.equal(flow.getState().satiety, 100);
  flow.home();
  assert.equal(flow.getState().satiety, SATIETY.start);
  flow.jump('maze');
  assert.equal(flow.getState().satiety, 100);
  flow.start();
  assert.equal(flow.getState().satiety, SATIETY.start);
  assert.equal(satietyBefore(storySteps, 0), 20);
});

test('the success rush fills satiety from 20 to 100 and then finishes', () => {
  const rush = createSatietyRush({ from: 20, to: 100, gauge: { x: 16, y: 88, w: 200 }, random: () => .5 });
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

test('the tunnel path connects the start to the door', () => {
  const step = 4, key = (x, y) => `${x},${y}`;
  const start = TUNNEL.start, goal = TUNNEL.door.stand;
  assert.ok(canStand(start.x, start.y));
  assert.ok(canStand(goal.x, goal.y));
  const seen = new Set([key(start.x, start.y)]), queue = [[start.x, start.y]];
  let reached = false;
  while (queue.length && !reached) {
    const [x, y] = queue.shift();
    if (Math.hypot(goal.x - x, goal.y - y) < TUNNEL.reach) reached = true;
    for (const [dx, dy] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
      const nx = x + dx, ny = y + dy;
      if (!seen.has(key(nx, ny)) && canStand(nx, ny)) { seen.add(key(nx, ny)); queue.push([nx, ny]); }
    }
  }
  assert.ok(reached, 'Guinea must be able to walk from the start to the door');
});
