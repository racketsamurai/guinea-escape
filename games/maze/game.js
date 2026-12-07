import { drawGuinea, drawBang, facing, createGuineaMotion, guineaFacing } from '../../app/draw.js';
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
const FLASHLIGHT_RANGE = 72;
const FLASHLIGHT_HALF_ANGLE = Math.PI / 7;
const FLASHLIGHT_RAYS = 14;
const DARKNESS_ALPHA = 248;
const PLAYER_FLASHLIGHT_RANGE = 58;
const PLAYER_FLASHLIGHT_HALF_ANGLE = Math.PI / 5;
const GOAL_REACH = 18;
const CAUGHT_TURN_DELAY = 0.5;
const CAUGHT_DELAY = 0.35;
const GRID = 8; // 진행도(남은 거리) 계산 칸

// 걸을 수 있는 바닥(배경 그림의 벽 안쪽)
export const FLOOR = { x: 24, y: 108, w: 588, h: 228 };
export const START = { x: 44, y: 316 }; // 하단 입구에서 시작
export const GOAL = { x: 572, y: 118 }; // 배경 오른쪽 위 사장실 문 앞
const GOAL_MARK_Y = 98; // 느낌표 아래끝(문 그림 위)
const USE_CODE_MAZE_ART = false; // 현서의 사무실 애셋 사용

// 가구 종류별 크기(현서 그림 960 기준 크기 × 2/3)
export const FURNITURE_SIZE = {
  sofa: { w: 87 * 2 / 3, h: 46 * 2 / 3 },
  bookshelf: { w: 69 * 2 / 3, h: 120 * 2 / 3 },
  plant: { w: 30 * 2 / 3, h: 57 * 2 / 3 },
  printer: { w: 41 * 2 / 3, h: 55 * 2 / 3 },
  'desk-front': { w: 64, h: 70 * 2 / 3 },
  'desk-back': { w: 100 * 2 / 3, h: 77 * 2 / 3 },
  'desk-quad': { w: 199 * 2 / 3, h: 147 * 2 / 3 },
};

// 가구 배치(왼쪽 위 모서리 x, y)
export const OFFICE_LAYOUT = [
  { type: 'sofa', x: 30, y: 102 },
  { type: 'sofa', x: 385, y: 130 },
  { type: 'sofa', x: 435, y: 130 },
  { type: 'printer', x: 150, y: 100 },
  { type: 'printer', x: 340, y: 305 },
  { type: 'bookshelf', x: 24, y: 175 },
  { type: 'bookshelf', x: 490, y: 220 },
  { type: 'bookshelf', x: 530, y: 220 },
  { type: 'bookshelf', x: 570, y: 220 },
  { type: 'plant', x: 94, y: 100 },
  { type: 'plant', x: 65, y: 175 },
  { type: 'plant', x: 65, y: 195 },
  { type: 'plant', x: 65, y: 215 },
  { type: 'plant', x: 135, y: 260 },
  { type: 'plant', x: 155, y: 260 },
  { type: 'plant', x: 305, y: 120 },
  { type: 'plant', x: 325, y: 120 },
  { type: 'plant', x: 595, y: 112 },
  { type: 'desk-quad', x: 128, y: 155 },
  { type: 'desk-quad', x: 300, y: 165 },
  { type: 'desk-front', x: 190, y: 102 },
  { type: 'desk-front', x: 260, y: 102 },
  { type: 'desk-back', x: 370, y: 290 },
];

// 경비원 순찰 지점(여러 통로를 이어 순찰)
export const GUARD_PATROLS = [
  { speed: 35, route: [{ x: 64, y: 160 }, { x: 64, y: 250 }, { x: 100, y: 250 }] }, // 하단 왼편 세로 통로 순찰
  { speed: 20, route: [{ x: 580, y: 128 }, { x: 580, y: 168 }, { x: 480, y: 128 }] }, // 사장실 문 옆 고정 순찰
];

// 배경 벽(손전등이 벽 너머로 새지 않게)
const WALLS = [
  { x: 0, y: 0, w: GAME_WIDTH, h: FLOOR.y },
  { x: 0, y: FLOOR.y + FLOOR.h, w: GAME_WIDTH, h: GAME_HEIGHT - FLOOR.y - FLOOR.h },
  { x: 0, y: 0, w: FLOOR.x, h: GAME_HEIGHT },
  { x: FLOOR.x + FLOOR.w, y: 0, w: GAME_WIDTH - FLOOR.x - FLOOR.w, h: GAME_HEIGHT },
];

const overlaps = (ax, ay, aw, ah, b) => ax < b.x + b.w && ax + aw > b.x && ay < b.y + b.h && ay + ah > b.y;

const polygonsOverlap = (first, second) => {
  const axes = [];
  for (const triangle of [first, second]) {
    for (let i = 0; i < triangle.length; i++) {
      const start = triangle[i], end = triangle[(i + 1) % triangle.length];
      const axis = { x: -(end.y - start.y), y: end.x - start.x };
      if (Math.hypot(axis.x, axis.y) > 1e-8) axes.push(axis);
    }
  }
  return axes.every((axis) => {
    const project = (triangle) => triangle.map((point) => point.x * axis.x + point.y * axis.y);
    const a = project(first), b = project(second);
    return Math.max(...a) >= Math.min(...b) - 1e-6 && Math.max(...b) >= Math.min(...a) - 1e-6;
  });
};

export function lightFanIntersectsRect(lightFan, rect) {
  const bounds = [
    { x: rect.x, y: rect.y },
    { x: rect.x + rect.w, y: rect.y },
    { x: rect.x + rect.w, y: rect.y + rect.h },
    { x: rect.x, y: rect.y + rect.h },
  ];
  return lightFan.some((triangle) => polygonsOverlap(triangle, bounds));
}

export function createMazeGame({
  p, width = GAME_WIDTH, height = GAME_HEIGHT, onFinish, report = () => {}, guardPatrols = GUARD_PATROLS,
}) {
  const furniture = OFFICE_LAYOUT.map((item) => ({ ...item, ...FURNITURE_SIZE[item.type] }));
  const blockers = [...WALLS, ...furniture];
  const guards = guardPatrols.map(({ speed, route }) => ({
    speed,
    route,
    targetIndex: 1,
    direction: 1,
    waitSeconds: 0,
    decisionSeconds: 1.8,
    seed: route[0].x + route[0].y,
    x: 0,
    y: 0,
    angle: 0,
  }));
  let x = START.x, y = START.y, elapsed = 0, direction = 'right', finished = false, disposed = false, previewLayout = false;
  const motion = createGuineaMotion();
  let caughtPhase = null, caughtGuard = null, caughtAngle = 0, caughtRendered = false, caughtSeconds = 0;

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
    for (const blocker of WALLS) {
      const hit = rayRectDistance(guard.x, guard.y, directionX, directionY, distance, blocker);
      if (hit !== null) distance = hit;
    }
    return { x: guard.x + directionX * distance, y: guard.y + directionY * distance };
  };

  const lightFan = (origin, angle, halfAngle, rays, castRay) => {
    const triangles = [];
    for (let ray = 0; ray < rays; ray++) {
      const angle1 = angle - halfAngle + (ray / rays) * halfAngle * 2;
      const angle2 = angle - halfAngle + ((ray + 1) / rays) * halfAngle * 2;
      triangles.push([
        { x: origin.x, y: origin.y },
        castRay(angle1),
        castRay(angle2),
      ]);
    }
    return triangles;
  };

  const isInGuardSight = (guard) => {
    const fan = lightFan(
      guard,
      guard.angle,
      FLASHLIGHT_HALF_ANGLE,
      FLASHLIGHT_RAYS,
      (angle) => castLightRay(guard, angle),
    );
    return lightFanIntersectsRect(fan, {
      x: x - PLAYER_HALF_WIDTH,
      y: y - PLAYER_HALF_HEIGHT,
      w: PLAYER_HALF_WIDTH * 2,
      h: PLAYER_HALF_HEIGHT * 2,
    });
  };

  const pointInLightCone = (origin, angle, halfAngle, range, target) => {
    const dx = target.x - origin.x;
    const dy = target.y - origin.y;
    const distance = Math.hypot(dx, dy);
    if (distance > range || distance < 1) return false;
    const targetAngle = Math.atan2(dy, dx);
    const difference = Math.atan2(
      Math.sin(targetAngle - angle),
      Math.cos(targetAngle - angle),
    );
    return Math.abs(difference) <= halfAngle;
  };

  const isInLightOverlap = (guard) => {
    const angles = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
    const playerAngle = angles[direction] ?? 0;
    const dx = guard.x - x;
    const dy = guard.y - y;
    const distance = Math.hypot(dx, dy);
    if (distance > PLAYER_FLASHLIGHT_RANGE + 8 && distance > FLASHLIGHT_RANGE) return false;
    const playerSeesGuard = pointInLightCone(
      { x, y }, playerAngle, PLAYER_FLASHLIGHT_HALF_ANGLE, PLAYER_FLASHLIGHT_RANGE, guard,
    );
    const guardSeesPlayer = pointInLightCone(
      guard, guard.angle, FLASHLIGHT_HALF_ANGLE, FLASHLIGHT_RANGE, { x, y },
    );
    if (!playerSeesGuard || !guardSeesPlayer) return false;
    const rayX = dx / (distance || 1);
    const rayY = dy / (distance || 1);
    return !WALLS.some((wall) =>
      rayRectDistance(x, y, rayX, rayY, distance - 0.5, wall) !== null);
  };

  const guardFacesPlayer = (guard) =>
    facing(guard.angle) === facing(Math.atan2(y - guard.y, x - guard.x));
  const playerSpotsGuard = (guard) => {
    const angles = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
    const angle = angles[direction] ?? 0;
    if (!pointInLightCone(
      { x, y }, angle, PLAYER_FLASHLIGHT_HALF_ANGLE, PLAYER_FLASHLIGHT_RANGE, guard,
    )) return false;
    const dx = guard.x - x;
    const dy = guard.y - y;
    const distance = Math.hypot(dx, dy);
    return !WALLS.some((wall) =>
      rayRectDistance(x, y, dx / distance, dy / distance, distance - 0.5, wall) !== null);
  };
  const spotted = () => {
    for (const guard of guards) {
      if (playerSpotsGuard(guard)) return { guard, turnTowardPlayer: true };
      if (guardFacesPlayer(guard) && (isInGuardSight(guard) || isInLightOverlap(guard))) {
        return { guard, turnTowardPlayer: false };
      }
    }
    return null;
  };
  const beginCaught = ({ guard, turnTowardPlayer }) => {
    caughtGuard = guard;
    caughtAngle = Math.atan2(y - guard.y, x - guard.x);
    caughtPhase = turnTowardPlayer ? 'turning' : 'turned';
    caughtRendered = false;
    caughtSeconds = 0;
  };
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
    guard.targetIndex = guard.route.length > 1 ? 1 : 0;
    guard.direction = 1;
    guard.waitSeconds = 0;
    guard.decisionSeconds = 1.8 + (guard.seed % 19) / 10;
    guard.x = first.x;
    guard.y = first.y;
    guard.angle = next ? Math.atan2(next.y - first.y, next.x - first.x) : guard.angle;
  };

  const nextGuardRandom = (guard) => {
    guard.seed = (guard.seed * 1664525 + 1013904223) >>> 0;
    return guard.seed / 4294967296;
  };

  const updateGuard = (guard, dt) => {
    if (guard.route.length <= 1 || guard.route.every((point) =>
      point.x === guard.route[0].x && point.y === guard.route[0].y)) {
      guard.waitSeconds = 0;
      guard.targetIndex = 0;
      return;
    }
    if (guard.waitSeconds > 0) {
      guard.waitSeconds = Math.max(0, guard.waitSeconds - dt);
      return;
    }

    guard.decisionSeconds -= dt;
    if (guard.decisionSeconds <= 0) {
      guard.decisionSeconds = 1.8 + nextGuardRandom(guard) * 3.2;
      if (nextGuardRandom(guard) < 0.18) {
        guard.waitSeconds = 0.35 + nextGuardRandom(guard) * 0.65;
      } else if (nextGuardRandom(guard) < 0.58) {
        guard.direction *= -1;
        guard.targetIndex = (guard.targetIndex - guard.direction + guard.route.length) % guard.route.length;
      }
    }

    let distanceToMove = guard.speed * dt;
    while (distanceToMove > 0) {
      const target = guard.route[guard.targetIndex];
      const dx = target.x - guard.x;
      const dy = target.y - guard.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 1e-6) {
        guard.targetIndex = (guard.targetIndex + guard.direction + guard.route.length) % guard.route.length;
        continue;
      }
      guard.angle = Math.atan2(dy, dx);
      const step = Math.min(distanceToMove, distance);
      guard.x += (dx / distance) * step;
      guard.y += (dy / distance) * step;
      distanceToMove -= step;
      if (step >= distance) guard.targetIndex = (guard.targetIndex + guard.direction + guard.route.length) % guard.route.length;
    }
  };

  const drawMap = () => {
    if (!USE_CODE_MAZE_ART && art.maze.bgEmpty) { p.image(art.maze.bgEmpty, 0, 0, width, height); return; } // 현서 빈 사무실 배경(960×540)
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

  const FALLBACK_COLORS = {
    sofa: '#7a4a3a',
    bookshelf: '#6b4a33',
    plant: '#4f7a45',
    printer: '#9aa3ad',
    partition: '#b29a73',
  };
  const drawOfficeFurniture = () => {
    p.noStroke();
    for (const item of furniture) {
      const image = USE_CODE_MAZE_ART ? null : art.maze[item.type]; // 그림 크기 = 충돌 상자
      if (image) { p.image(image, item.x, item.y, item.w, item.h); continue; }
      p.fill('#17161b');
      p.rect(item.x - 1, item.y - 1, item.w + 2, item.h + 2);
      p.fill(FALLBACK_COLORS[item.type] ?? '#95613f');
      p.rect(item.x, item.y, item.w, item.h);
    }
  };

  const drawDarkness = () => {
    if (previewLayout) return;
    p.noStroke();
    p.fill(8, 10, 13, DARKNESS_ALPHA);
    p.rect(0, 0, width, height);
  };

  // 어둠 위, 사장실 문 앞에 기니의 방과 같은 노란 느낌표를 띄웁니다.
  const drawGoalMarker = () => drawBang(p, GOAL.x, GOAL_MARK_Y, elapsed);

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

  const castPlayerLightRay = (angle) => {
    const directionX = Math.cos(angle);
    const directionY = Math.sin(angle);
    let distance = PLAYER_FLASHLIGHT_RANGE;
    for (const blocker of WALLS) {
      const hit = rayRectDistance(x, y, directionX, directionY, distance, blocker);
      if (hit !== null) distance = hit;
    }
    return { x: x + directionX * distance, y: y + directionY * distance };
  };

  const drawPlayerLight = () => {
    const angles = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
    const angle = angles[direction] ?? 0;
    p.noStroke();
    for (let ray = 0; ray < 12; ray++) {
      const angle1 = angle - PLAYER_FLASHLIGHT_HALF_ANGLE + (ray / 12) * PLAYER_FLASHLIGHT_HALF_ANGLE * 2;
      const angle2 = angle - PLAYER_FLASHLIGHT_HALF_ANGLE + ((ray + 1) / 12) * PLAYER_FLASHLIGHT_HALF_ANGLE * 2;
      const point1 = castPlayerLightRay(angle1);
      const point2 = castPlayerLightRay(angle2);
      p.fill(255, 223, 142, 118);
      p.triangle(x, y, point1.x, point1.y, point2.x, point2.y);
    }
  };

  const drawOnlyInPlayerLight = (draw) => {
    const ctx = p.drawingContext;
    if (!ctx) { draw(); return; }
    const angles = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
    const angle = angles[direction] ?? 0;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let ray = 0; ray <= 12; ray++) {
      const rayAngle = angle - PLAYER_FLASHLIGHT_HALF_ANGLE + (ray / 12) * PLAYER_FLASHLIGHT_HALF_ANGLE * 2;
      const point = castPlayerLightRay(rayAngle);
      ctx.lineTo(point.x, point.y);
    }
    ctx.closePath();
    ctx.clip();
    draw();
    ctx.restore();
  };

  const drawGuards = () => {
    p.noStroke();
    for (const guard of guards) {
      const sprite = USE_CODE_MAZE_ART ? null : art.maze[`guard-${facing(guard.angle)}`]; // 현서 그림 48×48 → 코드 32
      if (sprite) { p.image(sprite, Math.round(guard.x - 16), Math.round(guard.y - 16), 32, 32); continue; }
      p.fill('#17161b');
      p.rect(Math.round(guard.x - 7), Math.round(guard.y - 7), 14, 14);
      p.fill('#59627b');
      p.rect(Math.round(guard.x - 5), Math.round(guard.y - 6), 10, 10);
      p.fill('#fff0d2');
      p.rect(Math.round(guard.x + Math.cos(guard.angle) * 7 - 1), Math.round(guard.y + Math.sin(guard.angle) * 7 - 1), 3, 3);
    }
  };

  // UI 없는 장면: 사무실·가구·어둠·손전등·경비원·기니
  function drawScene() {
    drawMap();
    drawOfficeFurniture();
    drawDarkness();
    drawOnlyInPlayerLight(() => {
      p.noStroke();
      p.fill(8, 10, 13, 0);
      p.rect(0, 0, width, height);
      drawMap();
      drawOfficeFurniture();
    });
    drawPlayerLight();
    drawGuardLights();
    drawGuards();
    drawGuinea(p, x, y, direction, 32, motion.pose);
  }

  return {
    start() {
      ({ x, y } = START);
      guards.forEach(resetGuard);
      elapsed = 0;
      direction = 'right';
      motion.reset();
      finished = false;
      disposed = false;
      previewLayout = false;
      caughtPhase = null;
      caughtGuard = null;
      caughtAngle = 0;
      caughtRendered = false;
      caughtSeconds = 0;
      publish();
    },

    update(dt, input = {}) {
      if (disposed || finished) return;
      const step = Number.isFinite(dt) ? Math.max(0, dt) : 0;
      if (caughtPhase) {
        if (caughtPhase === 'turning') {
          caughtSeconds += step;
          if (caughtSeconds >= CAUGHT_TURN_DELAY) {
            caughtGuard.angle = caughtAngle;
            caughtPhase = 'turned';
            caughtSeconds = 0;
            caughtRendered = false;
          }
        } else if (caughtRendered) {
          caughtSeconds += step;
          if (caughtSeconds >= CAUGHT_DELAY) {
            publish();
            finish(false, '경비원에게 들켰어요!');
          }
        }
        return;
      }
      elapsed += step;
      if ((input.commands ?? []).includes('preview')) previewLayout = !previewLayout;
      guards.forEach((guard) => updateGuard(guard, step));
      const sighting = spotted();
      if (sighting) {
        publish();
        beginCaught(sighting);
        return;
      }

      const inputX = Math.max(-1, Math.min(1, Number(input.x) || 0));
      const inputY = Math.max(-1, Math.min(1, Number(input.y) || 0));
      const magnitude = Math.hypot(inputX, inputY);
      const [fromX, fromY] = [x, y];
      if (magnitude > 0) {
        direction = guineaFacing(inputX, inputY, direction); // 대각선이면 가로(B안) — 손전등도 이 방향
        const dx = (inputX / magnitude) * MOVE_SPEED * step;
        const dy = (inputY / magnitude) * MOVE_SPEED * step;
        const segments = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 2));
        for (let i = 0; i < segments && !atGoal(); i++) {
          const nextX = x + dx / segments;
          if (canOccupy(nextX, y)) x = nextX;
          if (atGoal()) break;
          const nextY = y + dy / segments;
          if (canOccupy(x, nextY)) y = nextY;
          const sighting = spotted();
          if (sighting) {
            publish();
            beginCaught(sighting);
            return;
          }
        }
      }

      motion.update(step, x !== fromX || y !== fromY);
      publish();
      if (atGoal()) finish(true);
      else if (elapsed >= TIME_LIMIT) finish(false);
    },

    drawScene, // UI 없는 장면(안내 팝업 뒤 배경)

    draw() {
      drawScene();
      drawGoalMarker();
      if (caughtPhase === 'turned') caughtRendered = true;
    },

    dispose() {
      disposed = true;
    },
  };
}
