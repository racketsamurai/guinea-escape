import { drawGuinea } from '../../app/draw.js';

const GAME_WIDTH = 640;
const GAME_HEIGHT = 360;
const TIME_LIMIT = 25;
const MOVE_SPEED = 150;
const PLAYER_HALF_WIDTH = 14;
const PLAYER_HALF_HEIGHT = 10;

const floors = [
  { x: 16, y: 156, w: 608, h: 76 },
  { x: 32, y: 48, w: 184, h: 96 },
  { x: 224, y: 48, w: 184, h: 96 },
  { x: 416, y: 48, w: 184, h: 96 },
  { x: 16, y: 244, w: 200, h: 100 },
  { x: 224, y: 244, w: 184, h: 100 },
  { x: 416, y: 244, w: 208, h: 100 },
  { x: 96, y: 140, w: 48, h: 32 },
  { x: 292, y: 140, w: 48, h: 32 },
  { x: 484, y: 140, w: 56, h: 32 },
  { x: 80, y: 214, w: 48, h: 40 },
  { x: 292, y: 214, w: 48, h: 40 },
  { x: 492, y: 214, w: 48, h: 40 },
];

const walls = [
  { x: 212, y: 32, w: 16, h: 132 },
  { x: 404, y: 32, w: 16, h: 132 },
  { x: 212, y: 236, w: 16, h: 114 },
  { x: 404, y: 236, w: 16, h: 114 },
];

const goal = { x: 568, y: 84 };
const startPosition = { x: 64, y: 196 };

export function createMazeGame({ p, assets = {}, width = GAME_WIDTH, height = GAME_HEIGHT, onFinish, report = () => {} }) {
  let x = startPosition.x;
  let y = startPosition.y;
  let elapsed = 0;
  let direction = 'right';
  let finished = false;
  let disposed = false;

  const isOnFloor = (px, py) => floors.some((r) =>
    px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h);

  const canOccupy = (cx, cy) => {
    const corners = [
      [cx - PLAYER_HALF_WIDTH, cy - PLAYER_HALF_HEIGHT],
      [cx + PLAYER_HALF_WIDTH, cy - PLAYER_HALF_HEIGHT],
      [cx - PLAYER_HALF_WIDTH, cy + PLAYER_HALF_HEIGHT],
      [cx + PLAYER_HALF_WIDTH, cy + PLAYER_HALF_HEIGHT],
    ];
    if (!corners.every(([px, py]) => isOnFloor(px, py))) return false;
    return !walls.some((wall) =>
      cx + PLAYER_HALF_WIDTH > wall.x &&
      cx - PLAYER_HALF_WIDTH < wall.x + wall.w &&
      cy + PLAYER_HALF_HEIGHT > wall.y &&
      cy - PLAYER_HALF_HEIGHT < wall.y + wall.h);
  };

  const publish = () => {
    const distance = Math.hypot(goal.x - x, goal.y - y);
    const progress = Math.max(0, Math.min(1, 1 - distance / 560));
    report({
      label: '목적지',
      value: '사장실',
      seconds: Math.max(0, TIME_LIMIT - elapsed),
      progress,
    });
  };

  const finish = (success) => {
    if (finished) return;
    finished = true;
    onFinish({
      success,
      score: success ? Math.max(0, Math.ceil(TIME_LIMIT - elapsed)) : 0,
      reason: success ? '사장실에 도착했어요!' : '시간이 다 됐어요. 다시 도전해요.',
    });
  };

  const drawFallbackMap = () => {
    p.background('#17243a');
    p.noStroke();
    p.fill('#293e5d');
    p.rect(0, 0, width, height);
    for (const floor of floors) {
      p.fill('#334f70');
      p.rect(floor.x, floor.y, floor.w, floor.h);
      for (let tx = floor.x; tx < floor.x + floor.w; tx += 24) {
        for (let ty = floor.y; ty < floor.y + floor.h; ty += 24) {
          if ((Math.floor(tx / 24) + Math.floor(ty / 24)) % 2 === 0) {
            p.fill('#3b5a7c');
            p.rect(tx, ty, Math.min(24, floor.x + floor.w - tx), Math.min(24, floor.y + floor.h - ty));
          }
        }
      }
    }
    p.fill('#59627b');
    for (const wall of walls) p.rect(wall.x, wall.y, wall.w, wall.h);
    for (const [tx, ty] of [[56, 72], [144, 72], [248, 72], [344, 72], [440, 72], [256, 280], [344, 280]]) {
      p.fill('#95613f');
      p.rect(tx, ty, 40, 24);
      p.fill('#d39755');
      p.rect(tx, ty, 40, 5);
      p.fill('#233048');
      p.rect(tx + 12, ty + 8, 16, 12);
    }
  };

  const drawGoal = () => {
    p.noStroke();
    p.fill('#d4a65d');
    p.rect(goal.x - 15, goal.y - 17, 30, 34);
    p.fill('#ffe1a0');
    p.rect(goal.x - 8, goal.y - 11, 16, 22);
    p.fill('#fff1c8');
    p.rect(goal.x - 4, goal.y - 7, 8, 14);
  };

  return {
    start() {
      x = startPosition.x;
      y = startPosition.y;
      elapsed = 0;
      direction = 'right';
      finished = false;
      disposed = false;
      publish();
    },

    update(dt, input = {}) {
      if (disposed || finished) return;
      const step = Number.isFinite(dt) ? Math.max(0, dt) : 0;
      elapsed += step;

      const inputX = Math.max(-1, Math.min(1, Number(input.x) || 0));
      const inputY = Math.max(-1, Math.min(1, Number(input.y) || 0));
      const magnitude = Math.hypot(inputX, inputY);
      if (magnitude > 0) {
        const dx = (inputX / magnitude) * MOVE_SPEED * step;
        const dy = (inputY / magnitude) * MOVE_SPEED * step;
        const segments = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 6));
        for (let i = 0; i < segments && Math.hypot(goal.x - x, goal.y - y) >= 28; i++) {
          const nextX = x + dx / segments;
          if (canOccupy(nextX, y)) x = nextX;
          if (Math.hypot(goal.x - x, goal.y - y) < 28) break;
          const nextY = y + dy / segments;
          if (canOccupy(x, nextY)) y = nextY;
        }
        if (inputX) direction = inputX < 0 ? 'left' : 'right';
        if (inputY) direction = inputY < 0 ? 'up' : 'down';
      }

      publish();
      if (Math.hypot(goal.x - x, goal.y - y) < 28) finish(true);
      else if (elapsed >= TIME_LIMIT) finish(false);
    },

    draw() {
      const office = assets.office;
      if (office?.width > 0) p.image(office, 0, 0, width, height);
      else drawFallbackMap();
      drawGoal();
      drawGuinea(p, x, y, direction);
    },

    dispose() {
      disposed = true;
    },
  };
}
