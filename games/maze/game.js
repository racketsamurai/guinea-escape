import { drawGuinea } from '../../app/draw.js';

// 다희: 이 함수와 아래 임시 맵을 실제 길찾기로 교체합니다.
export function createMazeGame({ p, onFinish, report }) {
  const areas = [
    { x: 32, y: 132, w: 576, h: 96 },
    { x: 48, y: 36, w: 160, h: 112 },
    { x: 432, y: 36, w: 160, h: 112 },
    { x: 240, y: 216, w: 144, h: 112 },
  ];
  let x, y, elapsed, direction, disposed;
  const inside = (px, py) => areas.some((r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h);
  const canMove = (nx, ny) => [[-14,-10],[14,-10],[-14,10],[14,10]].every(([a,b]) => inside(nx + a, ny + b));
  return {
    start() { x = 80; y = 180; elapsed = 0; direction = 'right'; disposed = false; },
    update(dt, input) {
      if (disposed) return;
      elapsed += dt;
      const length = Math.hypot(input.x, input.y) || 1;
      const nx = x + input.x / length * 150 * dt;
      const ny = y + input.y / length * 150 * dt;
      if (canMove(nx, y)) x = nx;
      if (canMove(x, ny)) y = ny;
      if (input.x) direction = input.x < 0 ? 'left' : 'right';
      if (input.y) direction = input.y < 0 ? 'up' : 'down';
      const progress = Math.max(0, Math.min(1, 1 - Math.hypot(552-x, 72-y) / 490));
      report({ label: '목적지', value: '사장실', seconds: Math.max(0, 25 - elapsed), progress });
      if (Math.hypot(552-x, 72-y) < 30) onFinish({ success: true, score: Math.ceil(25-elapsed), reason: '작은 발걸음으로 여기까지 왔어요.' });
      else if (elapsed >= 25) onFinish({ success: false, score: 0, reason: '복도에서 길을 잃었어요. 다시 도전해요.' });
    },
    draw() {
      p.background('#172338'); p.noStroke();
      for (const r of areas) {
        p.fill('#56617b'); p.rect(r.x-6, r.y-6, r.w+12, r.h+12);
        p.fill('#344d69'); p.rect(r.x, r.y, r.w, r.h);
        for (let xx=r.x; xx<r.x+r.w; xx+=24) for (let yy=r.y; yy<r.y+r.h; yy+=24) {
          if ((Math.floor(xx/24)+Math.floor(yy/24))%2===0) {p.fill('#3b5874');p.rect(xx,yy,Math.min(24,r.x+r.w-xx),Math.min(24,r.y+r.h-yy));}
        }
      }
      for (const [xx,yy] of [[72,52],[132,52],[448,52],[260,272],[320,272]]) {
        p.fill('#9d633f'); p.rect(xx,yy,40,24); p.fill('#d39755');p.rect(xx,yy,40,5);
        p.fill('#233048');p.rect(xx+12,yy+8,16,12);
      }
      p.fill('#d4a65d');p.rect(536,54,32,36);p.fill('#ffe1a0');p.rect(544,62,16,20);
      p.fill('#edcc88');p.rect(544,104,16,4);
      drawGuinea(p,x,y,direction);
    },
    dispose() { disposed = true; },
  };
}
