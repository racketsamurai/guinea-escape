import { art } from './art.js';

// 이동 화면 기니는 화면에서 48×48(코드 좌표 32)입니다. 현서의 48×48 PNG(assets/maze/guinea-walk-*.png)가 있으면 그 그림을,
// 없으면 아래 임시 도트를 그립니다.
const guinea = [
  '................', '....pp....pp....', '...pwwwwwwbpp...',
  '..wwwwwwwbbbb...', '..wwwwwwwbbbbw..', '.wwwwwkwwbkwbbw.',
  '.wwwwwwwwwwwwww.', '.wwwwwwwwnpwwww.', '..wwwwwwwwwwww..',
  '...wwwwwwwwww...', '....pp....pp....', '................',
];
const colors = { p: '#e6a6a2', w: '#fff1cd', b: '#b9753c', k: '#182132', n: '#a64f55' };
// 기니 움직임(현서 연속 그림 assets/guinea-moving): 모드별 초당 장수. 살펴보기는 한 번만 재생하고 끝 장면에서 멈춥니다.
export const GUINEA_MOTION = { idle: 6, walk: 14, interact: 10, interactFrames: 5 };

// 입력 방향 → 그림 방향. B안: 대각선이면 가로(왼쪽·오른쪽) 그림. 입력이 없으면 지금 방향 유지.
export function guineaFacing(x, y, current) {
  if (x) return x < 0 ? 'left' : 'right';
  if (y) return y < 0 ? 'up' : 'down';
  return current;
}

// 게임마다 하나씩: 매 프레임 update(dt, 움직이는지), 조사할 때 interact(). pose를 drawGuinea에 넘깁니다.
export function createGuineaMotion() {
  let mode = 'idle', t = 0;
  return {
    update(dt, moving) {
      // 살펴보기는 끝까지(+잠깐 멈춤) 보여 준 뒤 가만히로. 걷기 시작하면 바로 걷기.
      if (mode === 'interact' && !moving && t * GUINEA_MOTION.interact < GUINEA_MOTION.interactFrames + 2) { t += dt; return; }
      const next = moving ? 'walk' : 'idle';
      if (next !== mode) { mode = next; t = 0; }
      t += dt;
    },
    interact() { mode = 'interact'; t = 0; },
    reset() { mode = 'idle'; t = 0; },
    get pose() { return { mode, t }; },
  };
}

// 기니를 마우스·터치로 눌렀는지. (gx, gy) = 그림 가운데, (px, py) = 누른 곳(같은 좌표계). 손가락으로도 잘 눌리게 조금 넉넉히.
export const PET_SLACK = 6;
export function guineaHit(gx, gy, px, py, size = 32) {
  const half = size / 2 + PET_SLACK;
  return Math.abs(px - gx) <= half && Math.abs(py - gy) <= half;
}

// size: 코드 좌표 기준 크기(32 → 화면 48). (x, y)는 그림 가운데.
// pose = { mode: 'idle'|'walk'|'interact', t: 초 }. 없으면 가만히 첫 장(= 예전 한 장 그림과 같은 그림).
export function drawGuinea(p, x, y, direction = 'down', size = 32, pose) {
  const mode = pose?.mode ?? 'idle', sheet = art.guinea[`${mode}-${direction}`];
  if (sheet) {
    const n = Math.max(1, Math.round(sheet.width / 48)), k = Math.floor((pose?.t ?? 0) * GUINEA_MOTION[mode]);
    const i = mode === 'interact' ? Math.min(k, n - 1) : k % n;
    p.image(sheet, Math.round(x - size / 2), Math.round(y - size / 2), size, size, i * 48, 0, 48, 48);
    return;
  }
  const sprite = art.maze[`guinea-${direction}`];
  if (sprite) { p.image(sprite, Math.round(x - size / 2), Math.round(y - size / 2), size, size); return; }
  const s = size / 64;
  p.push(); p.translate(Math.round(x - size / 2), Math.round(y - size / 2)); p.scale(s); p.noStroke();
  p.fill('#122139'); p.rect(8, 48, 48, 8);
  guinea.forEach((row, r) => [...row].forEach((c, col) => {
    if (c === '.') return;
    p.fill(direction === 'up' && c === 'k' ? colors.w : colors[c]);
    const cc = direction === 'left' ? 15 - col : col;
    p.rect(cc * 4, r * 4, 4, 4);
  }));
  p.pop();
}

// 지금 가야 할 곳 위에 통통 튀는 노란 픽셀 느낌표(기니의 방·길찾기 공통).
// (x, bottom) = 느낌표 아래끝 가운데, clock = 초. 코드 2px = 화면 3px 한 칸.
export const BANG = ['.KKKK.', 'KWYYYK', 'KWYYOK', 'KYYYOK', 'KYYYOK', '.KYOK.', '.KYOK.', '..KK..', '......', '.KKKK.', 'KWYYOK', 'KYYOOK', '.KKKK.'];
export const BANG_COLORS = { K: '#17161b', Y: '#ffd23f', W: '#fff3a8', O: '#e0a526' };
export function drawBang(p, x, bottom, clock = 0, cell = 2) {
  const bounce = Math.round(Math.abs(Math.sin(clock * 5)) * 5 * 1.5) / 1.5; // 화면 1px 단위
  const left = Math.round((x - BANG[0].length * cell / 2) * 1.5) / 1.5, top = bottom - BANG.length * cell - bounce;
  p.noStroke();
  BANG.forEach((row, j) => [...row].forEach((c, i) => {
    if (BANG_COLORS[c]) { p.fill(BANG_COLORS[c]); p.rect(left + i * cell, top + j * cell, cell, cell); }
  }));
}

// 키 모양 아이콘(대화창·안내 카드의 <kbd> 키와 같은 모양: 밝은 종이색, 진한 테두리, 아래쪽이 두꺼움).
// label = 'Space' · '←' 등, cx = 가운데 x, top = 위 y(코드 좌표). 그린 너비를 돌려줍니다.
export const KEYCAP = { h: 16, pad: 5, minW: 16, line: 4 / 3, base: 8 / 3, paper: '#fffaf0', ink: '#1d1a1c', shade: '#e3d3b4' };
export function drawKeyCap(p, label, cx, top, { size = 10, h = KEYCAP.h, alpha = 255 } = {}) {
  const K = KEYCAP;
  p.push(); p.textSize(size);
  const w = Math.max(K.minW, Math.ceil(p.textWidth(label)) + K.pad * 2), x = Math.round((cx - w / 2) * 1.5) / 1.5, y = Math.round(top * 1.5) / 1.5;
  const c = (hex) => { const v = p.color(hex); v.setAlpha(alpha); return v; };
  p.noStroke(); p.fill(c(K.ink)); p.rect(x, y, w, h);
  p.fill(c(K.paper)); p.rect(x + K.line, y + K.line, w - K.line * 2, h - K.line - K.base);
  p.fill(c(K.shade)); p.rect(x + K.line, y + h - K.base - K.line, w - K.line * 2, K.line);
  p.fill(c(K.ink)); p.textAlign(p.CENTER, p.CENTER); p.text(label, x + w / 2, y + (h - K.base) / 2 + .5);
  p.pop();
  return w;
}

// 방향(라디안) → 그림 방향 이름
export function facing(angle) {
  const dx = Math.cos(angle), dy = Math.sin(angle);
  return Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
}
