import test from 'node:test';
import assert from 'node:assert/strict';
import { createMazeGame } from '../games/maze/game.js';

function setup() {
  const position = {};
  const walls = [];
  const partitions = [];
  let fill;
  const p = {
    background() {},
    fill(value) { fill = value; },
    noStroke() {},
    rect(x, y, w, h) {
      if (fill === '#5b6475') walls.push({ x, y, w, h });
      if (fill === '#6c3e35') partitions.push({ x, y, w, h });
    },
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
  return { game, position, reports, result: () => result, walls, partitions };
}

test('one divider is open beside the upper-left office desks', () => {
  const context = setup();
  assert.equal(context.walls.some(({ x, y, w, h }) =>
    x === 96 && y === 108 && w === 56 && h === 8), false);
});

test('the horizontal partition above the upper-left area is removed', () => {
  const context = setup();
  assert.equal(context.partitions.some(({ x, y }) => x === 148 && y === 76), false);
});

function followCells(context, cells) {
  const { game, position, result } = context;
  for (const [column, row] of cells.slice(1)) {
    const targetX = 40 + column * 56 + 28;
    const targetY = 56 + row * 56 + 28;
    let frames = 0;
    while (
      !result() &&
      (Math.abs(position.x - targetX) > 2 || Math.abs(position.y - targetY) > 2) &&
      frames++ < 2000
    ) {
      game.update(0.016, {
        x: Math.abs(position.x - targetX) > 2 ? Math.sign(targetX - position.x) : 0,
        y: Math.abs(position.y - targetY) > 2 ? Math.sign(targetY - position.y) : 0,
      });
      game.draw();
    }
  }
}

test('the office maze has a safe route around furniture and both guard patrols', () => {
  const context = setup();
  assert.equal(context.reports[0].seconds, 20);
  followCells(context, [
    [0, 4], [0, 3], [0, 2], [1, 2], [1, 3], [1, 4], [1, 3], [2, 3], [3, 3],
    [4, 3], [4, 2], [5, 2], [5, 3], [6, 3], [6, 4], [7, 4], [8, 4], [8, 3],
    [8, 2], [8, 1], [8, 0], [9, 0],
  ]);
  assert.equal(context.result()?.success, true);
});

test('entering a guard flashlight cone fails the attempt', () => {
  const context = setup();
  followCells(context, [
    [0, 4], [0, 3], [0, 2], [1, 2], [1, 3], [1, 4], [2, 4], [3, 4], [4, 4], [4, 3],
  ]);
  assert.equal(context.result()?.success, false);
  assert.equal(context.result()?.reason, '경비원에게 들켰어요!');
});
