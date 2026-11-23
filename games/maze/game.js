import { drawGuinea, facing } from '../../app/draw.js';
import { art } from '../../app/art.js';

// 사장실로 가는 길: 현서 사무실 탑뷰(빈 바닥 배경 + 가구 조각) 위에서 경비원 손전등을 피해 사장실 문까지 갑니다.
// 좌표는 코드 640×360(화면 960×540의 2/3). 현서 그림(960 기준)은 2/3 크기로 그립니다.
// 다희: 가구 배치·경비원 순찰·시작/도착 위치는 아래 상수만 고치면 됩니다. 가구 상자 = 충돌·손전등 가림 상자.

const GAME_WIDTH = 640;
const GAME_HEIGHT = 360;
const TIME_LIMIT = 20;
const MOVE_SPEED = 150;
const PLAYER_HALF_WIDTH = 14;
const PLAYER_HALF_HEIGHT = 10;
const FLASHLIGHT_RANGE = 100;
const FLASHLIGHT_HALF_ANGLE = Math.PI / 5;
const FLASHLIGHT_RAYS = 18;
const DARKNESS_ALPHA = 188;
const GOAL_REACH = 18;
const GRID = 8; // 진행도(남은 거리) 계산 칸

// 걸을 수 있는 바닥(배경 그림의 벽 안쪽)
export const FLOOR = { x: 24, y: 108, w: 588, h: 228 };
export const START = { x: 44, y: 316 };
export const GOAL = { x: 572, y: 118 }; // 배경 오른쪽 위 사장실 문 앞

// 가구 종류별 크기(현서 그림 960 기준 크기 × 2/3)
export const FURNITURE_SIZE = {
  sofa: { w: 58, h: 31 },
  bookshelf: { w: 46, h: 80 },
  plant: { w: 20, h: 38 },
  printer: { w: 27, h: 37 },
  'desk-front': { w: 64, h: 47 },
  'desk-back': { w: 67, h: 51 },
  'desk-quad': { w: 133, h: 98 },
};

// 가구 배치(왼쪽 위 모서리 x, y)
export const OFFICE_LAYOUT = [
  { type: 'sofa', x: 30, y: 102 },
  { type: 'plant', x: 94, y: 100 },
  { type: 'printer', x: 150, y: 100 },
  { type: 'bookshelf', x: 24, y: 180 },
  { type: 'desk-quad', x: 128, y: 186 },
  { type: 'desk-front', x: 300, y: 102 },
  { type: 'plant', x: 372, y: 100 },
  { type: 'desk-back', x: 318, y: 214 },
  { type: 'desk-front', x: 440, y: 150 },
  { type: 'desk-back', x: 440, y: 252 },
  { type: 'bookshelf', x: 566, y: 190 },
  { type: 'plant', x: 598, y: 112 },
  { type: 'plant', x: 286, y: 298 },
];

// 경비원 순찰 지점(순서대로 오가며, 마지막 다음은 처음으로)
export const GUARD_PATROLS = [
  { speed: 42, route: [{ x: 110, y: 306 }, { x: 250, y: 306 }] }, // 아래 복도(처음엔 기니 반대쪽을 보고 출발)
  { speed: 48, route: [{ x: 412, y: 300 }, { x: 412, y: 200 }] }, // 가운데 세로 통로
];

// 배경 벽(손전등이 벽 너머로 새지 않게)
const WALLS = [
  { x: 0, y: 0, w: GAME_WIDTH, h: FLOOR.y },
  { x: 0, y: FLOOR.y + FLOOR.h, w: GAME_WIDTH, h: GAME_HEIGHT - FLOOR.y - FLOOR.h },
  { x: 0, y: 0, w: FLOOR.x, h: GAME_HEIGHT },
  { x: FLOOR.x + FLOOR.w, y: 0, w: GAME_WIDTH - FLOOR.x - FLOOR.w, h: GAME_HEIGHT },
];

const overlaps = (ax, ay, aw, ah, b) => ax < b.x + b.w && ax + aw > b.x && ay < b.y + b.h && ay + ah > b.y;

export function createMazeGame({ p, width = GAME_WIDTH, height = GAME_HEIGHT, onFinish, report = () => {} }) {
  const furniture = OFFICE_LAYOUT.map((item) => ({ ...item, ...FURNITURE_SIZE[item.type] }));
  const blockers = [...WALLS, ...furniture];
  const guards = GUARD_PATROLS.map(({ speed, route }) => ({ speed, route, targetIndex: 1, x: 0, y: 0, angle: 0 }));
  let x = START.x, y = START.y, elapsed = 0, direction = 'right', finished = false, disposed = false;

  const canOccupy = (cx, cy) => {
    const left = cx - PLAYER_HALF_WIDTH, top = cy - PLAYER_HALF_HEIGHT, w = PLAYER_HALF_WIDTH * 2, h = PLAYER_HALF_HEIGHT * 2;
    if (left < FLOOR.x || top < FLOOR.y || left + w > FLOOR.x + FLOOR.w || top + h > FLOOR.y + FLOOR.h) return false;
    return !furniture.some((item) => overlaps(left, top, w, h, item));
  };

  // 도착 지점에서 각 칸까지 걸어서 몇 칸인지(진행도 표시용)
  const columns = Math.ceil(GAME_WIDTH / GRID), rows = Math.ceil(GAME_HEIGHT / GRID);
  const cellOf = (px, py) => ({
    c: Math.max(0, Math.min(columns - 1, Math.floor(px / GRID))),
    r: Math.max(0, Math.min(rows - 1, Math.floor(py / GRID))),
  });
  const distances = new Array(columns * rows).fill(-1);
  {
    const goalCell = cellOf(GOAL.x, GOAL.y);
    const queue = [goalCell];
    distances[goalCell.r * columns + goalCell.c] = 0;
    for (let i = 0; i < queue.length; i++) {
      const { c, r } = queue[i];
      for (const [nc, nr] of [[c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]]) {
        if (nc < 0 || nr < 0 || nc >= columns || nr >= rows || distances[nr * columns + nc] >= 0) continue;
        if (!canOccupy(nc * GRID + GRID / 2, nr * GRID + GRID / 2)) continue;
        distances[nr * columns + nc] = distances[r * columns + c] + 1;
        queue.push({ c: nc, r: nr });
      }
    }
  }
  const remainingAt = (px, py) => { const { c, r } = cellOf(px, py); return distances[r * columns + c]; };
  const totalSteps = Math.max(1, remainingAt(START.x, START.y));

  const rayRectDistance = (originX, originY, directionX, directionY, maxDistance, rect) => {
    let near = 0;
    let far = maxDistance;
    for (const [origin, dir, min, max] of [
      [originX, directionX, rect.x, rect.x + rect.w],
      [originY, directionY, rect.y, rect.y + rect.h],
    ]) {
      if (Math.abs(dir) < 1e-8) {
        if (origin < min || origin > max) return null;
        continue;
      }
      const first = (min - origin) / dir;
      const second = (max - origin) / dir;
      near = Math.max(near, Math.min(first, second));
      far = Math.min(far, Math.max(first, second));
      if (near > far) return null;
    }
    return near < maxDistance && far >= 0 ? Math.max(0, near) : null;
  };

  const castLightRay = (guard, angle) => {
    const directionX = Math.cos(angle);
    const directionY = Math.sin(angle);
    let distance = FLASHLIGHT_RANGE;
    for (const blocker of blockers) {
      const hit = rayRectDistance(guard.x, guard.y, directionX, directionY, distance, blocker);
      if (hit !== null) distance = hit;
    }
    return { x: guard.x + directionX * distance, y: guard.y + directionY * distance };
  };

  const isInGuardSight = (guard) => {
    const targetX = Math.max(x - PLAYER_HALF_WIDTH, Math.min(guard.x, x + PLAYER_HALF_WIDTH));
    const targetY = Math.max(y - PLAYER_HALF_HEIGHT, Math.min(guard.y, y + PLAYER_HALF_HEIGHT));
    const dx = targetX - guard.x;
    const dy = targetY - guard.y;
    const distance = Math.hypot(dx, dy);
    if (distance > FLASHLIGHT_RANGE) return false;
    if (distance < 1) return true;
    const angle = Math.atan2(dy, dx);
    const difference = Math.atan2(Math.sin(angle - guard.angle), Math.cos(angle - guard.angle));
    if (Math.abs(difference) > FLASHLIGHT_HALF_ANGLE) return false;
    return !blockers.some((blocker) =>
      rayRectDistance(guard.x, guard.y, dx / distance, dy / distance, distance - 0.5, blocker) !== null);
  };

  const spotted = () => guards.some(isInGuardSight);
  const atGoal = () => Math.hypot(GOAL.x - x, GOAL.y - y) < GOAL_REACH;

  const publish = () => {
    const remaining = remainingAt(x, y);
    const progress = remaining < 0 ? 0 : Math.max(0, Math.min(1, 1 - remaining / totalSteps));
    report({ label: '목적지', value: '사장실', seconds: Math.max(0, TIME_LIMIT - elapsed), progress });
  };

  const finish = (success, reason) => {
    if (finished) return;
    finished = true;
    onFinish({
      success,
      score: success ? Math.max(0, Math.ceil(TIME_LIMIT - elapsed)) : 0,
      reason: reason ?? (success ? '사장실에 도착했어요!' : '시간이 다 됐어요. 다시 도전해요.'),
    });
  };

  const resetGuard = (guard) => {
    const [first, next] = guard.route;
    guard.targetIndex = 1;
    guard.x = first.x;
    guard.y = first.y;
    guard.angle = Math.atan2(next.y - first.y, next.x - first.x);
  };

  const updateGuard = (guard, dt) => {
    let distanceToMove = guard.speed * dt;
    while (distanceToMove > 0) {
      const target = guard.route[guard.targetIndex];
      const dx = target.x - guard.x;
      const dy = target.y - guard.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 1e-6) { guard.targetIndex = (guard.targetIndex + 1) % guard.route.length; continue; }
      guard.angle = Math.atan2(dy, dx);
      const step = Math.min(distanceToMove, distance);
      guard.x += (dx / distance) * step;
      guard.y += (dy / distance) * step;
      distanceToMove -= step;
      if (step >= distance) guard.targetIndex = (guard.targetIndex + 1) % guard.route.length;
    }
  };

  const drawMap = () => {
    if (art.maze.bgEmpty) { p.image(art.maze.bgEmpty, 0, 0, width, height); return; } // 현서 빈 사무실 배경(960×540)
    p.background('#080a0d');
    p.noStroke();
    p.fill('#3a4658');
    p.rect(0, 48, width, FLOOR.y - 48);
    for (let tx = FLOOR.x, column = 0; tx < FLOOR.x + FLOOR.w; tx += 16, column++) {
      for (let ty = FLOOR.y, row = 0; ty < FLOOR.y + FLOOR.h; ty += 16, row++) {
        p.fill((column + row) % 2 === 0 ? '#2b4261' : '#263a58');
        p.rect(tx, ty, Math.min(16, FLOOR.x + FLOOR.w - tx), Math.min(16, FLOOR.y + FLOOR.h - ty));
      }
    }
    p.fill('#6b4a33'); // 사장실 문(그림 없을 때)
    p.rect(GOAL.x - 14, FLOOR.y - 36, 28, 36);
  };

  const FALLBACK_COLORS = { sofa: '#7a4a3a', bookshelf: '#6b4a33', plant: '#4f7a45', printer: '#9aa3ad' };
  const drawOfficeFurniture = () => {
    p.noStroke();
    for (const item of furniture) {
      const image = art.maze[item.type]; // 그림 크기 = 충돌 상자
      if (image) { p.image(image, item.x, item.y, item.w, item.h); continue; }
      p.fill('#17161b');
      p.rect(item.x - 1, item.y - 1, item.w + 2, item.h + 2);
      p.fill(FALLBACK_COLORS[item.type] ?? '#95613f');
      p.rect(item.x, item.y, item.w, item.h);
    }
  };

  const drawDarkness = () => {
    p.noStroke();
    p.fill(8, 10, 13, DARKNESS_ALPHA);
    p.rect(0, 0, width, height);
  };

  // 어둠 위에 도착 지점(문 앞 바닥)을 금색 테두리로 깜빡여 보여 줍니다.
  const drawGoalMarker = () => {
    const alpha = 150 + Math.round(60 * Math.sin(elapsed * 4));
    p.noStroke();
    p.fill(232, 188, 108, alpha);
    p.rect(GOAL.x - 14, GOAL.y - 10, 28, 2);
    p.rect(GOAL.x - 14, GOAL.y + 8, 28, 2);
    p.rect(GOAL.x - 14, GOAL.y - 10, 2, 20);
    p.rect(GOAL.x + 12, GOAL.y - 10, 2, 20);
  };

  const drawGuardLights = () => {
    p.noStroke();
    for (const guard of guards) {
      for (let ray = 0; ray < FLASHLIGHT_RAYS; ray++) {
        const angle1 = guard.angle - FLASHLIGHT_HALF_ANGLE + (ray / FLASHLIGHT_RAYS) * FLASHLIGHT_HALF_ANGLE * 2;
        const angle2 = guard.angle - FLASHLIGHT_HALF_ANGLE + ((ray + 1) / FLASHLIGHT_RAYS) * FLASHLIGHT_HALF_ANGLE * 2;
        const point1 = castLightRay(guard, angle1);
        const point2 = castLightRay(guard, angle2);
        p.fill(232, 188, 108, 132);
        p.triangle(guard.x, guard.y, point1.x, point1.y, point2.x, point2.y);
      }
    }
  };

  const drawGuards = () => {
    p.noStroke();
    for (const guard of guards) {
      const sprite = art.maze[`guard-${facing(guard.angle)}`]; // 현서 그림 48×48 → 코드 32
      if (sprite) { p.image(sprite, Math.round(guard.x - 16), Math.round(guard.y - 16), 32, 32); continue; }
      p.fill('#17161b');
      p.rect(Math.round(guard.x - 7), Math.round(guard.y - 7), 14, 14);
      p.fill('#59627b');
      p.rect(Math.round(guard.x - 5), Math.round(guard.y - 6), 10, 10);
      p.fill('#fff0d2');
      p.rect(Math.round(guard.x + Math.cos(guard.angle) * 7 - 1), Math.round(guard.y + Math.sin(guard.angle) * 7 - 1), 3, 3);
    }
  };

  return {
    start() {
      ({ x, y } = START);
      guards.forEach(resetGuard);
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
      guards.forEach((guard) => updateGuard(guard, step));
      if (spotted()) {
        publish();
        finish(false, '경비원에게 들켰어요!');
        return;
      }

      const inputX = Math.max(-1, Math.min(1, Number(input.x) || 0));
      const inputY = Math.max(-1, Math.min(1, Number(input.y) || 0));
      const magnitude = Math.hypot(inputX, inputY);
      if (magnitude > 0) {
        const dx = (inputX / magnitude) * MOVE_SPEED * step;
        const dy = (inputY / magnitude) * MOVE_SPEED * step;
        const segments = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 2));
        for (let i = 0; i < segments && !atGoal(); i++) {
          const nextX = x + dx / segments;
          if (canOccupy(nextX, y)) x = nextX;
          if (atGoal()) break;
          const nextY = y + dy / segments;
          if (canOccupy(x, nextY)) y = nextY;
          if (spotted()) {
            publish();
            finish(false, '경비원에게 들켰어요!');
            return;
          }
        }
        if (inputX) direction = inputX < 0 ? 'left' : 'right';
        if (inputY) direction = inputY < 0 ? 'up' : 'down';
      }

      publish();
      if (atGoal()) finish(true);
      else if (elapsed >= TIME_LIMIT) finish(false);
    },

    draw() {
      drawMap();
      drawOfficeFurniture();
      drawDarkness();
      drawGoalMarker();
      drawGuardLights();
      drawGuards();
      drawGuinea(p, x, y, direction);
    },

    dispose() {
      disposed = true;
    },
  };
}
