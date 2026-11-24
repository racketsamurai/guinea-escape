import { COLORS, TEXT, UI, CODE_SCALE } from './game-theme.js';

// 캔버스용 가로 게이지 한 줄: [이름][막대][숫자]. 모든 이동 화면 왼쪽 위 공통 게이지(drawHud)가 씁니다.
// 좌표는 게임 코드 기준(640×360). 자리·크기의 기준 값은 game-theme.js의 UI.hud(960 기준)입니다. value는 0~1.
export const GAUGE = { h: UI.hud.row / CODE_SCALE, labelW: 40, valueW: 38 };
export const SATIETY_COLOR = '#f0a95a';

// 진행도 색: 낮음 빨강 → 주황 → 초록(옛 ENERGY 게이지와 같은 규칙)
export function progressColor(p, n) {
  return n < .5 ? p.lerpColor(p.color(COLORS.danger), p.color(COLORS.warn), n * 2)
    : p.lerpColor(p.color(COLORS.warn), p.color(COLORS.ok), (n - .5) * 2);
}

export function drawGauge(p, { x, y, w, label, value, color, text, glow = 0 }) {
  const h = GAUGE.h, n = Math.max(0, Math.min(1, value));
  const r = (a, b, ww, hh, c) => { p.fill(c); p.rect(a, b, ww, hh); };
  p.push();
  p.translate(Math.round(x), Math.round(y)); p.noStroke();
  r(0, 0, w, h, glow > 0 ? p.lerpColor(p.color('#b6b5a9'), p.color('#fff3c4'), glow) : '#b6b5a9');
  r(2, 2, w - 4, h - 4, '#1d2128');
  p.textSize(TEXT.small); p.textAlign(p.LEFT, p.CENTER); p.fill(COLORS.light);
  p.text(label, 6, h / 2 + 1);
  const bx = GAUGE.labelW, bw = w - GAUGE.labelW - GAUGE.valueW, by = 5, bh = h - 10;
  r(bx, by, bw, bh, '#30363f');
  const filled = Math.round(bw * n);
  if (filled > 0) {
    r(bx, by, filled, bh, color);
    r(bx, by, filled, 2, 'rgba(255,255,255,.35)');
    r(bx, by + bh - 2, filled, 2, 'rgba(0,0,0,.25)');
  }
  for (let i = 1; i < 10; i++) r(bx + Math.round(bw * i / 10), by, 1, bh, 'rgba(10,12,16,.55)'); // 10% 눈금
  if (glow > 0) r(bx, by, bw, bh, `rgba(255,246,210,${(glow * .45).toFixed(3)})`);
  p.textAlign(p.RIGHT, p.CENTER); p.fill(glow > 0 ? '#fff3c4' : COLORS.light);
  p.text(text ?? `${Math.round(n * 100)}%`, w - 6, h / 2 + 1);
  p.pop();
}

// 모든 이동·게임 화면 왼쪽 위의 공통 게이지(옛 '할 일' 막대 대신). 진행도 → 포만도 → (시간 제한 장면만) 남은 시간.
export const HUD = { x: UI.hud.x / CODE_SCALE, y: UI.hud.y / CODE_SCALE, w: UI.hud.w / CODE_SCALE, gap: UI.hud.gap / CODE_SCALE };
export const hudRowY = (row) => HUD.y + row * (GAUGE.h + HUD.gap);
export function drawHud(p, { progress = 0, satiety = 0, seconds = 0, maxSeconds = 0, satietyGlow = 0 }) {
  drawGauge(p, { x: HUD.x, y: hudRowY(0), w: HUD.w, label: '진행도', value: progress, color: progressColor(p, progress) });
  drawGauge(p, { x: HUD.x, y: hudRowY(1), w: HUD.w, label: '포만도', value: satiety / 100, color: SATIETY_COLOR, glow: satietyGlow });
  if (seconds > 0) drawGauge(p, { x: HUD.x, y: hudRowY(2), w: HUD.w, label: '시간', value: maxSeconds ? seconds / maxSeconds : 1, color: '#8fb8de', text: `${Math.ceil(seconds)}초` });
}
