import { drawGuinea, drawFloor } from '../../app/draw.js';

// 대환: 이 함수 내부를 실제 해바라기씨 게임으로 교체합니다.
export function createSeedGame({ p, onFinish, report }) {
  let playerX, elapsed, score, seeds, spawned, disposed;
  return {
    start() { playerX = 320; elapsed = 0; score = 0; seeds = []; spawned = 0; disposed = false; },
    update(dt, input) {
      if (disposed) return;
      elapsed += dt;
      playerX = Math.max(40, Math.min(600, playerX + input.x * 250 * dt));
      if (spawned < 3 && elapsed >= 0.4 + spawned * 1.1) {
        seeds.push({ x: [320, 300, 340][spawned], y: 28 }); spawned++;
      }
      for (const seed of seeds) {
        seed.y += 95 * dt;
        if (!seed.done && seed.y > 264 && seed.y < 310 && Math.abs(seed.x - playerX) < 35) {
          seed.done = true; score++;
        }
      }
      seeds = seeds.filter((seed) => !seed.done && seed.y < 340);
      report({ label: '모은 씨앗', value: `${score} / 3`, seconds: Math.max(0, 12 - elapsed), progress: score / 3 });
      if (score >= 3) onFinish({ success: true, score, reason: '볼도 마음도 든든해졌어요.' });
      else if (elapsed >= 12) onFinish({ success: false, score, reason: '씨앗을 조금 더 모아볼까요?' });
    },
    draw() {
      drawFloor(p); p.noStroke();
      p.fill('#18263c'); p.rect(0, 0, 640, 88); p.fill('#aa8052'); p.rect(0, 84, 640, 4);
      for (let x = 24; x < 640; x += 80) {
        p.fill('#34485f'); p.rect(x, 12, 48, 54); p.fill('#eec476'); p.rect(x + 8, 28, 8, 8); p.rect(x + 28, 44, 8, 8);
      }
      p.fill('#d8a45b'); p.rect(0, 330, 640, 6); p.fill('#17263b'); p.rect(0, 336, 640, 24);
      for (const seed of seeds) {
        p.fill('#e3b653'); p.rect(seed.x - 6, seed.y - 12, 12, 24);
        p.fill('#fff0ae'); p.rect(seed.x - 2, seed.y - 8, 4, 16);
      }
      drawGuinea(p, playerX, 302);
    },
    dispose() { disposed = true; seeds = []; },
  };
}
