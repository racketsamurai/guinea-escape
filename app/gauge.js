import { COLORS, TEXT, UI, CODE_SCALE } from './game-theme.js';

// 캔버스용 가로 게이지 한 줄: [이름][막대][숫자]. 모든 이동 화면 왼쪽 위 공통 게이지(drawHud)가 씁니다.
// 좌표는 게임 코드 기준(640×360). 자리·크기의 기준 값은 game-theme.js의 UI.hud(960 기준)입니다. value는 0~1.
// 모든 줄이 같은 칸: [이름 labelW][막대][숫자 valueW]. 이름·숫자는 각 칸 가운데 정렬(줄마다 막대 시작·끝이 맞음)
export const GAUGE = { h: UI.hud.row / CODE_SCALE, labelW: 52, valueW: 38 };
const labelX = () => GAUGE.labelW / 2 + 1, valueX = (w) => w - GAUGE.valueW / 2 - 1;
export const SATIETY_COLOR = '#f0a95a';
export const OPINION_COLOR = '#e8789a'; // 여론(기자회견 games/press)

// 진행도 색: 낮음 빨강 → 주황 → 초록(옛 ENERGY 게이지와 같은 규칙)
export function progressColor(p, n) {
  return n < .5 ? p.lerpColor(p.color(COLORS.danger), p.color(COLORS.warn), n * 2)
    : p.lerpColor(p.color(COLORS.warn), p.color(COLORS.ok), (n - .5) * 2);
}

// glow(0~1) = 반짝임, glowColor = 반짝이는 색(기본 밝은 노랑, 여론이 내려갈 때는 빨강)
const rgba = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a.toFixed(3)})`;
export function drawGauge(p, { x, y, w, label, value, color, text, glow = 0, glowColor = '#fff3c4' }) {
  const h = GAUGE.h, n = Math.max(0, Math.min(1, value));
  const r = (a, b, ww, hh, c) => { p.fill(c); p.rect(a, b, ww, hh); };
  p.push();
  p.translate(Math.round(x), Math.round(y)); p.noStroke();
  r(0, 0, w, h, glow > 0 ? p.lerpColor(p.color('#b6b5a9'), p.color(glowColor), glow) : '#b6b5a9');
  r(2, 2, w - 4, h - 4, '#1d2128');
  p.textSize(TEXT.small); p.textAlign(p.CENTER, p.CENTER); p.fill(COLORS.light);
  p.text(label, labelX(), h / 2 + 1);
  const bx = GAUGE.labelW, bw = w - GAUGE.labelW - GAUGE.valueW, by = 5, bh = h - 10;
  r(bx, by, bw, bh, '#30363f');
  const filled = Math.round(bw * n);
  if (filled > 0) {
    r(bx, by, filled, bh, color);
    r(bx, by, filled, 2, 'rgba(255,255,255,.35)');
    r(bx, by + bh - 2, filled, 2, 'rgba(0,0,0,.25)');
  }
  for (let i = 1; i < 10; i++) r(bx + Math.round(bw * i / 10), by, 1, bh, 'rgba(10,12,16,.55)'); // 10% 눈금
  if (glow > 0) r(bx, by, bw, bh, rgba(glowColor, glow * .45));
  p.textAlign(p.CENTER, p.CENTER); p.fill(glow > 0 ? glowColor : COLORS.light);
  p.text(text ?? `${Math.round(n * 100)}%`, valueX(w), h / 2 + 1);
  p.pop();
}

// 스테이지 칸 게이지: 전체 total칸 중 앞에서 stage칸을 색칠합니다(지금 몇 단계인지).
export const STAGE_COLOR = '#e8bc6c';
export function drawStageGauge(p, { x, y, w, stage = 0, total = 1 }) {
  const h = GAUGE.h, r = (a, b, ww, hh, c) => { p.fill(c); p.rect(a, b, ww, hh); };
  p.push();
  p.translate(Math.round(x), Math.round(y)); p.noStroke();
  r(0, 0, w, h, '#b6b5a9'); r(2, 2, w - 4, h - 4, '#1d2128');
  p.textSize(TEXT.small); p.textAlign(p.CENTER, p.CENTER); p.fill(COLORS.light);
  p.text('스테이지', labelX(), h / 2 + 1);
  const bx = GAUGE.labelW, bw = w - GAUGE.labelW - GAUGE.valueW, by = 5, bh = h - 10, gap = 2;
  const cell = (bw - gap * (total - 1)) / total;
  for (let i = 0; i < total; i++) {
    const cx = Math.round(bx + i * (cell + gap)), cw = Math.round(bx + (i + 1) * (cell + gap) - gap) - cx;
    const on = i < stage;
    r(cx, by, cw, bh, on ? STAGE_COLOR : '#30363f');
    if (on) { r(cx, by, cw, 2, 'rgba(255,255,255,.35)'); r(cx, by + bh - 2, cw, 2, 'rgba(0,0,0,.25)'); }
  }
  p.textAlign(p.CENTER, p.CENTER); p.fill(COLORS.light);
  p.text(`${stage}/${total}`, valueX(w), h / 2 + 1);
  p.pop();
}

// 이동·게임 화면 왼쪽 위의 공통 상태표(모든 스테이지가 같은 모양):
//  0 스테이지(전체 중 몇 단계) → 1 포만도 → 2 시간(제한시간이 없는 스테이지는 빈 칸) → 3 여론(기자회견만)
export const HUD = { x: UI.hud.x / CODE_SCALE, y: UI.hud.y / CODE_SCALE, w: UI.hud.w / CODE_SCALE, gap: UI.hud.gap / CODE_SCALE };
export const HUD_ROW = { stage: 0, satiety: 1, time: 2, opinion: 3 };
export const hudRowY = (row) => HUD.y + row * (GAUGE.h + HUD.gap);
export function drawHud(p, { stage = 0, stageTotal = 1, satiety = 0, seconds = 0, maxSeconds = 0, satietyGlow = 0, satietyTint, opinion = null, opinionGlow = 0, opinionTint }) {
  drawStageGauge(p, { x: HUD.x, y: hudRowY(HUD_ROW.stage), w: HUD.w, stage, total: stageTotal });
  drawGauge(p, { x: HUD.x, y: hudRowY(HUD_ROW.satiety), w: HUD.w, label: '포만도', value: satiety / 100, color: SATIETY_COLOR, glow: satietyGlow, glowColor: satietyTint });
  if (seconds > 0) drawGauge(p, { x: HUD.x, y: hudRowY(HUD_ROW.time), w: HUD.w, label: '시간', value: maxSeconds ? seconds / maxSeconds : 1, color: '#8fb8de', text: `${Math.ceil(seconds)}초` });
  else drawGauge(p, { x: HUD.x, y: hudRowY(HUD_ROW.time), w: HUD.w, label: '시간', value: 0, color: '#8fb8de', text: '' }); // 제한시간 없는 스테이지: 빈 칸
  if (opinion != null) drawGauge(p, { x: HUD.x, y: hudRowY(HUD_ROW.opinion), w: HUD.w, label: '여론', value: opinion / 100, color: OPINION_COLOR, glow: opinionGlow, glowColor: opinionTint, text: `${Math.round(opinion)}` });
}
