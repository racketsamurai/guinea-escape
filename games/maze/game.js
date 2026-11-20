import { drawGuinea } from '../../app/draw.js';

// 다희: 이 함수와 아래 임시 맵을 실제 길찾기로 교체합니다.
// 코드 좌표 640×360(화면 960×540으로 1.5배 확대)을 끝까지 채웁니다. 규칙: docs/design/화면_디자인_규칙.md
// 위쪽 48(화면 72)px에는 공통 상단 표시(목적지·남은 시간)가 겹치므로 길·목적지를 두지 않습니다.
export function createMazeGame({ p, onFinish, report }) {
  const areas = [
    { x: 16, y: 156, w: 608, h: 88 },   // 복도
    { x: 40, y: 56, w: 184, h: 112 },   // 왼쪽 사무실
    { x: 416, y: 56, w: 184, h: 112 },  // 사장실
    { x: 232, y: 232, w: 176, h: 112 }, // 아래 사무실
  ];
  const goal = { x: 568, y: 92 };
  let x, y, elapsed, direction, disposed;
  const inside = (px, py) => areas.some((r) => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h);
  const canMove = (nx, ny) => [[-14,-10],[14,-10],[-14,10],[14,10]].every(([a,b]) => inside(nx + a, ny + b));
  return {
    start() { x = 64; y = 200; elapsed = 0; direction = 'right'; disposed = false; },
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
      const distance = Math.hypot(goal.x - x, goal.y - y);
      const progress = Math.max(0, Math.min(1, 1 - distance / 520));
      report({ label: '목적지', value: '사장실', seconds: Math.max(0, 25 - elapsed), progress });
      if (distance < 30) onFinish({ success: true, score: Math.ceil(25-elapsed), reason: '작은 발걸음으로 여기까지 왔어요.' });
      else if (elapsed >= 25) onFinish({ success: false, score: 0, reason: '복도에서 길을 잃었어요. 다시 도전해요.' });
    },
    draw() {
      p.background('#141f31'); p.noStroke();
      for (const r of areas) { p.fill('#56617b'); p.rect(r.x-6, r.y-6, r.w+12, r.h+12); }
      for (const r of areas) {
        p.fill('#344d69'); p.rect(r.x, r.y, r.w, r.h);
        for (let xx=r.x; xx<r.x+r.w; xx+=24) for (let yy=r.y; yy<r.y+r.h; yy+=24) {
          if ((Math.floor(xx/24)+Math.floor(yy/24))%2===0) {p.fill('#3b5874');p.rect(xx,yy,Math.min(24,r.x+r.w-xx),Math.min(24,r.y+r.h-yy));}
        }
      }
      for (const [xx,yy] of [[64,72],[144,72],[432,72],[256,296],[336,296]]) {
        p.fill('#9d633f'); p.rect(xx,yy,40,24); p.fill('#d39755');p.rect(xx,yy,40,5);
        p.fill('#233048');p.rect(xx+12,yy+8,16,12);
      }
      p.fill('#d4a65d');p.rect(goal.x-16,goal.y-18,32,36);p.fill('#ffe1a0');p.rect(goal.x-8,goal.y-10,16,20);
      p.fill('#edcc88');p.rect(goal.x-8,goal.y+22,16,4);
      drawGuinea(p,x,y,direction);
    },
    dispose() { disposed = true; },
  };
}
