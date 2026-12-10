import test from 'node:test';
import assert from 'node:assert/strict';
import { createMazeGame, GUARD_PATROLS, OFFICE_LAYOUT, FURNITURE_SIZE, lightFanIntersectsRect } from '../games/maze/game.js';

function setup(guardPatrols) {
  const position = {};
  let triangles = [];
  let lastFrame;
  let finishFrame;
  const p = {
    background() {},
    fill() {},
    noStroke() {},
    rect() {},
    image() {},
    push() {},
    pop() {},
    scale() {},
    triangle(...points) { triangles.push(points); },
    translate(x, y) {
      position.x = x + 16;
      position.y = y + 16;
    },
  };
  let result;
  const reports = [];
  const game = createMazeGame({
    p,
    guardPatrols,
    onFinish: (value) => { result = value; finishFrame = lastFrame; },
    report: (value) => reports.push(value),
  });
  const draw = game.draw.bind(game);
  game.draw = () => {
    triangles = [];
    draw();
    lastFrame = { position: { ...position }, triangles };
  };
  game.start();
  game.draw();
  return {
    game, position, reports, result: () => result,
    finishFrame: () => finishFrame, frame: () => lastFrame,
  };
}

function playerWasInGuardLight(frame) {
  if (!frame) return false;
  const { x, y } = frame.position;
  const player = { x: x - 14, y: y - 10, w: 28, h: 20 };
  return frame.triangles.slice(12).some((points) => {
    const triangle = [[points[0], points[1]], [points[2], points[3]], [points[4], points[5]]]
      .map(([px, py]) => ({ x: px, y: py }));
    return lightFanIntersectsRect([triangle], player);
  });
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

// 사장실 문 앞 경비원(GUARD_PATROLS[1], 한 바퀴 약 12초)이 등을 돌릴 때까지 통로(450, 180)에서 기다렸다가 지나감.
// 기다림 0.9~1.0초 또는 7~8초면 통과(0.1초 단위로 확인) → 넉넉한 쪽 가운데 7.5초.
const SAFE_ROUTE = [[320, 316], [320, 276], [450, 276], [450, 180], { wait: 7.5 }, [572, 180], [572, 108], [572, 118]];

test('the maze route reaches the boss door', () => {
  const context = setup();
  assert.equal(context.reports[0].seconds, 20);
  assert.equal(context.reports[0].progress, 0);
  assert.equal(GUARD_PATROLS.length, 2);
  assert.ok(GUARD_PATROLS.some(({ route }) => route.length >= 2));
  walk(context, SAFE_ROUTE);
  assert.equal(context.result()?.success, true);
  assert.equal(context.reports.at(-1).still, true); // 문 여는 연출(경비원 멈춤) 뒤에 성공
  assert.equal(context.reports.at(-1).progress, 1);
});

test('walking into a guard flashlight fails the attempt', () => {
  const context = setup();
  walk(context, [{ wait: 0.5 }, [44, 316], [44, 326], [44, 250]]);
  assert.equal(context.result()?.success, false);
  assert.equal(context.result()?.reason, '경비원에게 들켰어요!');
  assert.ok(playerWasInGuardLight(context.finishFrame()), '실패 화면 전에 경비원 손전등이 기니를 비춰야 함');
});

test('a guard flashlight grazing the edge of Guinea is detected', () => {
  const employeeLight = [[
    { x: 0, y: 0 }, { x: 72, y: -35 }, { x: 72, y: 35 },
  ]];
  assert.equal(lightFanIntersectsRect(employeeLight, { x: 54, y: 27, w: 28, h: 20 }), true);
  assert.equal(lightFanIntersectsRect(employeeLight, { x: 54, y: 41, w: 28, h: 20 }), false);
});

test("a guard spotted by Guinea turns toward her after 0.5 seconds, then shows the light before failing", () => {
  const context = setup([{ speed: 0, route: [{ x: 44, y: 280 }, { x: 44, y: 279 }] }]);
  context.game.update(0.016, { y: -1 });
  context.game.draw();

  assert.equal(context.result(), undefined);
  const firstGuardRay = context.frame().triangles[12];
  assert.ok(firstGuardRay[3] < firstGuardRay[1], 'the guard should keep facing its original direction at first');
  for (let i = 0; i < 31; i++) {
    context.game.update(0.016, {});
    context.game.draw();
  }
  assert.ok(context.frame().triangles[12][3] < context.frame().triangles[12][1], 'the guard should not turn before 0.5 seconds');
  context.game.update(0.016, {});
  context.game.draw();
  assert.ok(context.frame().triangles[12][3] > context.frame().triangles[12][1], 'the guard should turn toward Guinea after 0.5 seconds');
  for (let i = 0; i < 20; i++) {
    context.game.update(0.016, {});
    context.game.draw();
  }
  assert.equal(context.result(), undefined, 'show the guard light before the failure screen');
  context.game.update(0.04, {});
  assert.equal(context.result()?.reason, '경비원에게 들켰어요!');
  assert.ok(playerWasInGuardLight(context.finishFrame()));
});

test('furniture blocks movement', () => {
  const context = setup();
  const quad = OFFICE_LAYOUT.find((item) => item.type === 'desk-quad');
  walk(context, [[100, 316], [100, 235]]);
  for (let i = 0; i < 40; i++) context.game.update(0.016, { x: 1, y: 0 }); // 4인 책상 쪽으로 밀기
  context.game.draw();
  assert.ok(context.position.x + 14 <= quad.x + 0.5, `기니가 책상(${quad.x}) 안으로 들어감: ${context.position.x}`);
  assert.equal(FURNITURE_SIZE['desk-quad'].w, 199 * 2 / 3);
});

test('time runs out after 20 seconds', () => {
  const context = setup();
  walk(context, [[100, 316], [100, 165], { wait: 25 }]);
  assert.equal(context.result()?.success, false);
});
