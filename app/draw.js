// 연결 데모용 임시 도트입니다. 최종 캐릭터는 현서의 64×64 PNG로 교체합니다.
const guinea = [
  '................', '....pp....pp....', '...pwwwwwwbpp...',
  '..wwwwwwwbbbb...', '..wwwwwwwbbbbw..', '.wwwwwkwwbkwbbw.',
  '.wwwwwwwwwwwwww.', '.wwwwwwwwnpwwww.', '..wwwwwwwwwwww..',
  '...wwwwwwwwww...', '....pp....pp....', '................',
];
const colors = { p: '#e6a6a2', w: '#fff1cd', b: '#b9753c', k: '#182132', n: '#a64f55' };
export function drawGuinea(p, x, y, direction = 'down') {
  p.push(); p.translate(Math.round(x - 32), Math.round(y - 32)); p.noStroke();
  p.fill('#122139'); p.rect(8, 48, 48, 8);
  guinea.forEach((row, r) => [...row].forEach((c, col) => {
    if (c === '.') return;
    p.fill(direction === 'up' && c === 'k' ? colors.w : colors[c]);
    const cc = direction === 'left' ? 15 - col : col;
    p.rect(cc * 4, r * 4, 4, 4);
  }));
  p.pop();
}

export function drawFloor(p, tint = '#26364f') {
  p.background(tint); p.noStroke();
  for (let x = 0; x < 640; x += 32) for (let y = 0; y < 360; y += 32) {
    if ((x / 32 + y / 32) % 2 === 0) { p.fill('#2d3f59'); p.rect(x, y, 32, 32); }
  }
}
