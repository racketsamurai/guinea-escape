import test from 'node:test';
import assert from 'node:assert/strict';
import { createMazeGame, OFFICE_LAYOUT, FURNITURE_SIZE } from '../games/maze/game.js';

function setup() {
  const position = {};
  const p = {
    background() {},
    fill() {},
    noStroke() {},
    rect() {},
    image() {},
    push() {},
    pop() {},
    scale() {},
    triangle() {},
    translate(x, y) {
      position.x = x + 16;
      position.y = y + 16;
    },
  };
  let result;
  const reports = [];
  const game = createMazeGame({
    p,
    onFinish: (value) => { result = value; },
    report: (value) => reports.push(value),
  });
  game.start();
  game.draw();
  return { game, position, reports, result: () => result };
}

// 각 지점까지 한 축씩 걸어가고, { wait: 초 }면 그 자리에서 기다립니다.
function walk(context, points) {
  const { game, position, result } = context;
  for (const point of points) {
    if (point.wait) {
      for (let t = 0; t < point.wait && !result(); t += 0.016) { game.update(0.016, {}); game.draw(); }
      continue;
    }
    const [targetX, targetY] = point;
    let frames = 0;
    while (!result() && (Math.abs(position.x - targetX) > 2 || Math.abs(position.y - targetY) > 2) && frames++ < 2000) {
      game.update(0.016, {
        x: Math.abs(position.x - targetX) > 2 ? Math.sign(targetX - position.x) : 0,
        y: Math.abs(position.y - targetY) > 2 ? Math.sign(targetY - position.y) : 0,
      });
      game.draw();
    }
  }
}

const SAFE_ROUTE = [[100, 316], [100, 165], [290, 165], { wait: 3.5 }, [412, 165], [412, 226], [530, 226], [530, 140], [572, 118]];

test('the office route reaches the boss door by waiting for the middle guard', () => {
  const context = setup();
  assert.equal(context.reports[0].seconds, 20);
  assert.equal(context.reports[0].progress, 0);
  walk(context, SAFE_ROUTE);
  assert.equal(context.result()?.success, true);
  assert.ok(context.reports.at(-1).progress > 0.9);
});

test('walking into a guard flashlight fails the attempt', () => {
  const context = setup();
  walk(context, SAFE_ROUTE.filter((point) => !point.wait)); // 기다리지 않고 바로 가면 가운데 경비원에게 들킴
  assert.equal(context.result()?.success, false);
  assert.equal(context.result()?.reason, '경비원에게 들켰어요!');
});

test('furniture blocks movement', () => {
  const context = setup();
  const quad = OFFICE_LAYOUT.find((item) => item.type === 'desk-quad');
  walk(context, [[100, 316], [100, 235]]);
  for (let i = 0; i < 40; i++) context.game.update(0.016, { x: 1, y: 0 }); // 4인 책상 쪽으로 밀기
  context.game.draw();
  assert.ok(context.position.x + 14 <= quad.x + 0.5, `기니가 책상(${quad.x}) 안으로 들어감: ${context.position.x}`);
  assert.equal(FURNITURE_SIZE['desk-quad'].w, 133);
});

test('time runs out after 20 seconds', () => {
  const context = setup();
  walk(context, [[100, 316], [100, 165], { wait: 25 }]);
  assert.equal(context.result()?.success, false);
});
