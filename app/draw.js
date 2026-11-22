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
// size: 코드 좌표 기준 크기(32 → 화면 48). (x, y)는 그림 가운데.
export function drawGuinea(p, x, y, direction = 'down', size = 32) {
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

// 방향(라디안) → 그림 방향 이름
export function facing(angle) {
  const dx = Math.cos(angle), dy = Math.sin(angle);
  return Math.abs(dx) >= Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
}
