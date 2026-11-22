import { drawGuinea, facing } from '../../app/draw.js';
import { art } from '../../app/art.js';

const GAME_WIDTH = 640;
const GAME_HEIGHT = 360;
const TIME_LIMIT = 20;
const MOVE_SPEED = 150;
const PLAYER_HALF_WIDTH = 14;
const PLAYER_HALF_HEIGHT = 10;
const MAZE_COLUMNS = 10;
const MAZE_ROWS = 5;
const CELL_SIZE = 56;
const TILE_SIZE = 16;
const MAZE_X = (GAME_WIDTH - MAZE_COLUMNS * CELL_SIZE) / 2;
const MAZE_Y = 56;
const WALL_SIZE = 8;
const GUARD_SPEEDS = [42, 48];
const FLASHLIGHT_RANGE = 100;
const FLASHLIGHT_HALF_ANGLE = Math.PI / 5;
const FLASHLIGHT_RAYS = 18;
const DARKNESS_ALPHA = 188;
const START_CELL = { column: 0, row: MAZE_ROWS - 1 };
const GOAL_CELL = { column: MAZE_COLUMNS - 1, row: 0 };
const OFFICE_FIXTURES = [
  { column: 0, row: 0, type: 'desk' },
  { column: 4, row: 0, type: 'desk' },
  { column: 0, row: 1, type: 'cabinet' },
  { column: 2, row: 1, type: 'desk' },
  { column: 4, row: 1, type: 'partition' },
  { column: 2, row: 2, type: 'cabinet' },
  { column: 3, row: 2, type: 'desk' },
  { column: 9, row: 2, type: 'desk' },
  { column: 9, row: 3, type: 'cabinet' },
  { column: 9, row: 4, type: 'partition' },
];
const GUARD_PATROLS = [
  [{ column: 4, row: 4 }, { column: 5, row: 4 }, { column: 6, row: 4 }, { column: 5, row: 4 }],
  [{ column: 6, row: 1 }, { column: 6, row: 0 }, { column: 7, row: 0 }, { column: 7, row: 1 }],
];

const cellKey = ({ column, row }) => `${column},${row}`;

function openNeighbors(cells, { column, row }) {
  return [
    { column: column + 1, row, open: column < MAZE_COLUMNS - 1 && cells[row][column].right },
    { column: column - 1, row, open: column > 0 && cells[row][column - 1].right },
    { column, row: row + 1, open: row < MAZE_ROWS - 1 && cells[row][column].down },
    { column, row: row - 1, open: row > 0 && cells[row - 1][column].down },
  ].filter(({ open }) => open).map(({ column: nextColumn, row: nextRow }) => ({
    column: nextColumn,
    row: nextRow,
  }));
}

function findRoute(cells, start, goal) {
  const queue = [start];
  const previous = new Map([[cellKey(start), null]]);
  for (let i = 0; i < queue.length; i++) {
    const current = queue[i];
    if (cellKey(current) === cellKey(goal)) break;
    for (const next of openNeighbors(cells, current)) {
      if (previous.has(cellKey(next))) continue;
      previous.set(cellKey(next), current);
      queue.push(next);
    }
  }

  const route = [];
  for (let current = goal; current; current = previous.get(cellKey(current))) {
    route.unshift(current);
  }
  return route;
}

function createMaze() {
  let randomState = 1;
  const random = () => {
    randomState = (randomState * 1664525 + 1013904223) >>> 0;
    return randomState / 4294967296;
  };
  const cells = Array.from({ length: MAZE_ROWS }, () =>
    Array.from({ length: MAZE_COLUMNS }, () => ({ right: false, down: false })));
  const visited = Array.from({ length: MAZE_ROWS }, () => Array(MAZE_COLUMNS).fill(false));
  const stack = [START_CELL];
  visited[START_CELL.row][START_CELL.column] = true;

  while (stack.length) {
    const current = stack[stack.length - 1];
    const choices = [
      { column: current.column + 1, row: current.row, direction: 'right' },
      { column: current.column - 1, row: current.row, direction: 'left' },
      { column: current.column, row: current.row + 1, direction: 'down' },
      { column: current.column, row: current.row - 1, direction: 'up' },
    ].filter(({ column, row }) =>
      column >= 0 && column < MAZE_COLUMNS &&
      row >= 0 && row < MAZE_ROWS &&
      !visited[row][column]);

    if (!choices.length) {
      stack.pop();
      continue;
    }

    for (let i = choices.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [choices[i], choices[j]] = [choices[j], choices[i]];
    }

    const next = choices[0];
    visited[next.row][next.column] = true;
    if (next.direction === 'right') cells[current.row][current.column].right = true;
    if (next.direction === 'left') cells[current.row][current.column - 1].right = true;
    if (next.direction === 'down') cells[current.row][current.column].down = true;
    if (next.direction === 'up') cells[current.row - 1][current.column].down = true;
    stack.push({ column: next.column, row: next.row });
  }

  const route = findRoute(cells, START_CELL, GOAL_CELL);
  const routeCells = new Set(route.map(cellKey));
  const branchIds = Array.from({ length: MAZE_ROWS }, () => Array(MAZE_COLUMNS).fill(null));
  for (const routeCell of route) {
    const branchId = cellKey(routeCell);
    const queue = openNeighbors(cells, routeCell).filter((cell) => !routeCells.has(cellKey(cell)));
    for (const cell of queue) branchIds[cell.row][cell.column] = branchId;
    for (let i = 0; i < queue.length; i++) {
      for (const next of openNeighbors(cells, queue[i])) {
        if (routeCells.has(cellKey(next)) || branchIds[next.row][next.column]) continue;
        branchIds[next.row][next.column] = branchId;
        queue.push(next);
      }
    }
  }

  for (let row = 0; row < MAZE_ROWS; row++) {
    for (let column = 0; column < MAZE_COLUMNS; column++) {
      const current = { column, row };
      if (column < MAZE_COLUMNS - 1) {
        const next = { column: column + 1, row };
        if (
          !cells[row][column].right &&
          !routeCells.has(cellKey(current)) &&
          !routeCells.has(cellKey(next)) &&
          branchIds[row][column] === branchIds[row][column + 1] &&
          random() < 0.72
        ) cells[row][column].right = true;
      }
      if (row < MAZE_ROWS - 1) {
        const next = { column, row: row + 1 };
        if (
          !cells[row][column].down &&
          !routeCells.has(cellKey(current)) &&
          !routeCells.has(cellKey(next)) &&
          branchIds[row][column] === branchIds[row + 1][column] &&
          random() < 0.72
        ) cells[row][column].down = true;
      }
    }
  }

  const openPassage = (first, second) => {
    if (first.row === second.row) {
      cells[first.row][Math.min(first.column, second.column)].right = true;
    } else {
      cells[Math.min(first.row, second.row)][first.column].down = true;
    }
  };
  openPassage({ column: 1, row: 0 }, { column: 1, row: 1 });
  for (let row = 0; row < MAZE_ROWS; row++) {
    for (let column = 0; column < MAZE_COLUMNS; column++) {
      const current = { column, row };
      if (routeCells.has(cellKey(current))) continue;
      for (const neighbor of [
        { column: column + 1, row },
        { column: column - 1, row },
        { column, row: row + 1 },
        { column, row: row - 1 },
      ]) {
        if (
          neighbor.column >= 0 && neighbor.column < MAZE_COLUMNS &&
          neighbor.row >= 0 && neighbor.row < MAZE_ROWS &&
          routeCells.has(cellKey(neighbor))
        ) openPassage(current, neighbor);
      }
    }
  }
  for (const patrol of GUARD_PATROLS) {
    for (let i = 0; i < patrol.length; i++) {
      openPassage(patrol[i], patrol[(i + 1) % patrol.length]);
    }
  }

  const distances = Array.from({ length: MAZE_ROWS }, () => Array(MAZE_COLUMNS).fill(-1));
  distances[GOAL_CELL.row][GOAL_CELL.column] = 0;
  const queue = [GOAL_CELL];
  for (let i = 0; i < queue.length; i++) {
    const { column, row } = queue[i];
    for (const neighbor of openNeighbors(cells, { column, row })) {
      if (distances[neighbor.row][neighbor.column] < 0) {
        distances[neighbor.row][neighbor.column] = distances[row][column] + 1;
        queue.push(neighbor);
      }
    }
  }

  const walls = [];
  const mapWidth = MAZE_COLUMNS * CELL_SIZE;
  const mapHeight = MAZE_ROWS * CELL_SIZE;
  walls.push(
    { x: MAZE_X - WALL_SIZE, y: MAZE_Y - WALL_SIZE, w: mapWidth + WALL_SIZE * 2, h: WALL_SIZE },
    { x: MAZE_X - WALL_SIZE, y: MAZE_Y + mapHeight, w: mapWidth + WALL_SIZE * 2, h: WALL_SIZE },
    { x: MAZE_X - WALL_SIZE, y: MAZE_Y, w: WALL_SIZE, h: mapHeight },
    { x: MAZE_X + mapWidth, y: MAZE_Y, w: WALL_SIZE, h: mapHeight },
  );
  for (let row = 0; row < MAZE_ROWS; row++) {
    for (let column = 0; column < MAZE_COLUMNS; column++) {
      const x = MAZE_X + column * CELL_SIZE;
      const y = MAZE_Y + row * CELL_SIZE;
      if (column < MAZE_COLUMNS - 1 && !cells[row][column].right) {
        walls.push({ x: x + CELL_SIZE - WALL_SIZE / 2, y, w: WALL_SIZE, h: CELL_SIZE });
      }
      if (row < MAZE_ROWS - 1 && !cells[row][column].down) {
        walls.push({ x, y: y + CELL_SIZE - WALL_SIZE / 2, w: CELL_SIZE, h: WALL_SIZE });
      }
    }
  }

  return { cells, distances, walls, mapWidth, mapHeight, route };
}

export function createMazeGame({ p, width = GAME_WIDTH, height = GAME_HEIGHT, onFinish, report = () => {} }) {
  const maze = createMaze();
  const totalSteps = maze.distances[START_CELL.row][START_CELL.column];
  const routeCells = new Set(maze.route.map(cellKey));
  const goal = {
    x: MAZE_X + GOAL_CELL.column * CELL_SIZE + CELL_SIZE / 2,
    y: MAZE_Y + GOAL_CELL.row * CELL_SIZE + CELL_SIZE / 2,
  };
  const furniture = OFFICE_FIXTURES
    .filter((fixture) => !routeCells.has(cellKey(fixture)))
    .map((fixture) => {
      const size = fixture.type === 'desk' ? { w: 64, h: 48 }
        : fixture.type === 'partition' ? { w: 64, h: 16 }
          : { w: 32, h: 48 };
      return {
        ...fixture,
        ...size,
        x: MAZE_X + fixture.column * CELL_SIZE + (CELL_SIZE - size.w) / 2,
        y: MAZE_Y + fixture.row * CELL_SIZE + (CELL_SIZE - size.h) / 2,
      };
    });
  const blockers = [...maze.walls, ...furniture];
  const guards = GUARD_PATROLS.map((route, index) => {
    const first = route[0];
    const next = route[1];
    return {
      route,
      targetIndex: 1,
      speed: GUARD_SPEEDS[index],
      angle: Math.atan2(next.row - first.row, next.column - first.column),
      x: MAZE_X + first.column * CELL_SIZE + CELL_SIZE / 2,
      y: MAZE_Y + first.row * CELL_SIZE + CELL_SIZE / 2,
    };
  });
  let x = MAZE_X + START_CELL.column * CELL_SIZE + CELL_SIZE / 2;
  let y = MAZE_Y + START_CELL.row * CELL_SIZE + CELL_SIZE / 2;
  let elapsed = 0;
  let direction = 'right';
  let finished = false;
  let disposed = false;

  const cellAt = (px, py) => ({
    column: Math.max(0, Math.min(MAZE_COLUMNS - 1, Math.floor((px - MAZE_X) / CELL_SIZE))),
    row: Math.max(0, Math.min(MAZE_ROWS - 1, Math.floor((py - MAZE_Y) / CELL_SIZE))),
  });

  const canOccupy = (cx, cy) => {
    if (
      cx - PLAYER_HALF_WIDTH < MAZE_X ||
      cx + PLAYER_HALF_WIDTH > MAZE_X + maze.mapWidth ||
      cy - PLAYER_HALF_HEIGHT < MAZE_Y ||
      cy + PLAYER_HALF_HEIGHT > MAZE_Y + maze.mapHeight
    ) return false;
    return !maze.walls.some((wall) =>
      cx + PLAYER_HALF_WIDTH > wall.x &&
      cx - PLAYER_HALF_WIDTH < wall.x + wall.w &&
      cy + PLAYER_HALF_HEIGHT > wall.y &&
      cy - PLAYER_HALF_HEIGHT < wall.y + wall.h) &&
      !furniture.some((item) =>
        cx + PLAYER_HALF_WIDTH > item.x &&
        cx - PLAYER_HALF_WIDTH < item.x + item.w &&
        cy + PLAYER_HALF_HEIGHT > item.y &&
        cy - PLAYER_HALF_HEIGHT < item.y + item.h);
  };

  const rayRectDistance = (originX, originY, directionX, directionY, maxDistance, rect) => {
    let near = 0;
    let far = maxDistance;
    for (const [origin, direction, min, max] of [
      [originX, directionX, rect.x, rect.x + rect.w],
      [originY, directionY, rect.y, rect.y + rect.h],
    ]) {
      if (Math.abs(direction) < 1e-8) {
        if (origin < min || origin > max) return null;
        continue;
      }
      const first = (min - origin) / direction;
      const second = (max - origin) / direction;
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
    return {
      x: guard.x + directionX * distance,
      y: guard.y + directionY * distance,
    };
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

  const publish = () => {
    const cell = cellAt(x, y);
    const remaining = maze.distances[cell.row][cell.column];
    const progress = Math.max(0, Math.min(1, 1 - remaining / totalSteps));
    report({
      label: '목적지',
      value: '사장실',
      seconds: Math.max(0, TIME_LIMIT - elapsed),
      progress,
    });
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

  const updateGuard = (guard, dt) => {
    let distanceToMove = guard.speed * dt;
    while (distanceToMove > 0) {
      const target = guard.route[guard.targetIndex];
      const targetX = MAZE_X + target.column * CELL_SIZE + CELL_SIZE / 2;
      const targetY = MAZE_Y + target.row * CELL_SIZE + CELL_SIZE / 2;
      const dx = targetX - guard.x;
      const dy = targetY - guard.y;
      const distance = Math.hypot(dx, dy);
      guard.angle = Math.atan2(dy, dx);
      const step = Math.min(distanceToMove, distance);
      guard.x += (dx / distance) * step;
      guard.y += (dy / distance) * step;
      distanceToMove -= step;
      if (step >= distance) {
        guard.targetIndex = (guard.targetIndex + 1) % guard.route.length;
      }
    }
  };

  const drawMap = () => {
    p.background('#080a0d');
    p.noStroke();
    p.fill('#24364f');
    p.rect(MAZE_X, MAZE_Y, maze.mapWidth, maze.mapHeight);
    for (let tx = MAZE_X, column = 0; tx < MAZE_X + maze.mapWidth; tx += TILE_SIZE, column++) {
      for (let ty = MAZE_Y, row = 0; ty < MAZE_Y + maze.mapHeight; ty += TILE_SIZE, row++) {
        p.fill((column + row) % 2 === 0 ? '#2b4261' : '#263a58');
        p.rect(tx, ty, TILE_SIZE, TILE_SIZE);
      }
    }
    p.fill('#5b6475');
    for (const wall of maze.walls) p.rect(wall.x, wall.y, wall.w, wall.h);
  };

  const drawGoal = () => {
    if (art.maze.door) { p.image(art.maze.door, goal.x - 16, goal.y - 16, 32, 32); return; } // 현서 그림 48×48 → 코드 32
    p.noStroke();
    p.fill('#e8bc6c');
    p.rect(goal.x - 12, goal.y - 16, 24, 32);
    p.fill('#142237');
    p.rect(goal.x - 7, goal.y - 11, 14, 22);
    p.fill('#fff0d2');
    p.rect(goal.x - 3, goal.y - 7, 6, 14);
  };

  const drawDarkness = () => {
    p.noStroke();
    p.fill(8, 10, 13, DARKNESS_ALPHA);
    p.rect(0, 0, width, height);
  };

  const drawGuardLights = () => {
    p.noStroke();
    for (const guard of guards) {
      for (let ray = 0; ray < FLASHLIGHT_RAYS; ray++) {
        const angle1 = guard.angle - FLASHLIGHT_HALF_ANGLE +
          (ray / FLASHLIGHT_RAYS) * FLASHLIGHT_HALF_ANGLE * 2;
        const angle2 = guard.angle - FLASHLIGHT_HALF_ANGLE +
          ((ray + 1) / FLASHLIGHT_RAYS) * FLASHLIGHT_HALF_ANGLE * 2;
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
      p.fill('#46302a');
      p.rect(Math.round(guard.x - 4), Math.round(guard.y + 4), 3, 5);
      p.rect(Math.round(guard.x + 1), Math.round(guard.y + 4), 3, 5);
      p.fill('#fff0d2');
      p.rect(
        Math.round(guard.x + Math.cos(guard.angle) * 7 - 1),
        Math.round(guard.y + Math.sin(guard.angle) * 7 - 1),
        3,
        3,
      );
    }
  };

  const drawOfficeFurniture = () => {
    p.noStroke();
    for (const item of furniture) {
      const image = art.maze[item.type]; // 현서 그림(desk 96×72, cabinet 48×72, partition 96×24) → 코드 2/3 크기, 충돌 상자와 같은 자리
      if (image) { p.image(image, item.x, item.y, item.w, item.h); continue; }
      p.fill('#17161b');
      p.rect(item.x - 2, item.y - 2, item.w + 4, item.h + 4);
      p.fill(item.type === 'desk' ? '#95613f' : item.type === 'cabinet' ? '#59627b' : '#6c3e35');
      p.rect(item.x, item.y, item.w, item.h);
      if (item.type === 'desk') {
        p.fill('#d39755');
        p.rect(item.x, item.y, item.w, 6);
        p.fill('#233048');
        p.rect(item.x + item.w / 2 - 7, item.y + 10, 14, 10);
      } else if (item.type === 'cabinet') {
        p.fill('#b88454');
        p.rect(item.x + 5, item.y + 8, item.w - 10, 3);
        p.rect(item.x + 5, item.y + item.h - 11, item.w - 10, 3);
      } else {
        p.fill('#b88454');
        p.rect(item.x, item.y + 2, item.w, 4);
      }
    }
  };

  return {
    start() {
      x = MAZE_X + START_CELL.column * CELL_SIZE + CELL_SIZE / 2;
      y = MAZE_Y + START_CELL.row * CELL_SIZE + CELL_SIZE / 2;
      guards.forEach((guard) => {
        const first = guard.route[0];
        const next = guard.route[1];
        guard.targetIndex = 1;
        guard.x = MAZE_X + first.column * CELL_SIZE + CELL_SIZE / 2;
        guard.y = MAZE_Y + first.row * CELL_SIZE + CELL_SIZE / 2;
        guard.angle = Math.atan2(next.row - first.row, next.column - first.column);
      });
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
        for (let i = 0; i < segments && Math.hypot(goal.x - x, goal.y - y) >= 18; i++) {
          const nextX = x + dx / segments;
          if (canOccupy(nextX, y)) x = nextX;
          if (Math.hypot(goal.x - x, goal.y - y) < 18) break;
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
      if (Math.hypot(goal.x - x, goal.y - y) < 18) finish(true);
      else if (elapsed >= TIME_LIMIT) finish(false);
    },

    draw() {
      drawMap();
      drawOfficeFurniture();
      drawGoal();
      drawDarkness();
      drawGuardLights();
      drawGuards();
      drawGuinea(p, x, y, direction);
    },

    dispose() {
      disposed = true;
    },
  };
}
