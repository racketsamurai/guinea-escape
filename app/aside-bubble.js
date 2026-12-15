import { COLORS, TEXT } from './game-theme.js';

// 이스터에그 혼잣말 말풍선(12/15 시안 2번): 둥근 픽셀 상자 + 아래 그림자 + 왼쪽 아래로 기운 짧은 꼬리.
// 상자는 기니 머리 위에서 오른쪽으로 치우쳐 뜨고, 꼬리 끝이 기니 머리를 가리킵니다. 코드 좌표(640×360).
// 대사는 story/script.js의 각 장면 asides에 있습니다(복도 정수기·거울·사장 일기장).
export const ASIDE = { seconds: 3, lift: 28, height: 22, padX: 10, margin: 8, left: 8, tail: 3 };

// 띄울 혼잣말 하나를 들고 있다가, 대화창·팝업이 없을 때(free)만 보여 주고 그때만 3초를 셉니다.
export function createAside() {
  let text = null, left = 0, waiting = null;
  return {
    queue(line) { if (line) waiting = line; },
    update(dt, free) {
      if (!free) return;
      if (!text && waiting) { text = waiting; waiting = null; left = ASIDE.seconds; }
      if (text) { left -= Number.isFinite(dt) ? Math.max(0, dt) : 0; if (left <= 0) text = null; }
    },
    get text() { return text; },
    reset() { text = waiting = null; left = 0; },
  };
}

// 상자 자리: 왼쪽 끝이 기니 가운데보다 left만큼 왼쪽, 화면 밖으로 나가면 안으로 밀고 꼬리는 상자 안에서 기니 쪽으로
export function asideBox(gx, gy, textWidth) {
  const w = Math.ceil(textWidth) + ASIDE.padX * 2, h = ASIDE.height;
  const x = Math.round(Math.max(ASIDE.margin, Math.min(640 - ASIDE.margin - w, gx - ASIDE.left)));
  const y = Math.round(gy - ASIDE.lift - h);
  const tailX = Math.round(Math.max(x + 10, Math.min(x + w - 12, gx + ASIDE.tail * 2 + 2))); // 꼬리 끝 = tailX - 6 ≈ 기니 가운데
  return { x, y, w, h, tailX };
}

export function drawAside(p, gx, gy, text) {
  if (!text) return;
  p.push?.();
  p.noStroke(); p.textSize(TEXT.small);
  const width = typeof p.textWidth === 'function' ? p.textWidth(text) : text.length * TEXT.small; // 테스트용 가짜 p5는 폭을 못 잼
  const box = asideBox(gx, gy, width);
  const { x, y, w, h, tailX } = box;
  const R = (rx, ry, rw, rh) => p.rect(Math.round(rx), Math.round(ry), Math.round(rw), Math.round(rh));
  // 모서리 2단 계단 상자. t = 외곽선 두께(0이면 통째로 채움)
  const shape = (sy, t) => {
    if (!t) { R(x + 4, sy, w - 8, h); R(x + 2, sy + 2, w - 4, h - 4); R(x, sy + 4, w, h - 8); return; }
    R(x + 4, sy + t, w - 8, h - 2 * t); R(x + t + 2, sy + t, w - 2 * t - 4, h - 2 * t); R(x + t, sy + 4, w - 2 * t, h - 8);
  };
  // 꼬리: 한 단 내려갈 때마다 2px 왼쪽으로
  const tail = (baseY, inner) => {
    for (let i = 0; i < ASIDE.tail; i++) {
      const half = (ASIDE.tail - i) * 2, cx = tailX - i * 2;
      if (inner) R(cx - half, baseY + i * 2, half * 2, 2); else R(cx - half - 2, baseY + i * 2, half * 2 + 4, 2);
    }
    if (!inner) R(tailX - ASIDE.tail * 2 - 2, baseY + ASIDE.tail * 2, 4, 2);
  };
  p.fill(23, 22, 27, 90); shape(y + 3, 0); tail(y + h + 1, false);          // 그림자
  p.fill(COLORS.outline); shape(y, 0); tail(y + h - 2, false);              // 외곽선
  p.fill(COLORS.paper); shape(y, 2); tail(y + h - 2, true);                 // 종이
  p.fill(COLORS.paperShade); R(x + 4, y + h - 6, w - 8, 2);                 // 아래쪽 살짝 그늘
  p.fill(COLORS.ink); p.textAlign(p.CENTER, p.CENTER); p.text(text, x + w / 2, y + (h - 2) / 2);
  p.pop?.();
  return box;
}
