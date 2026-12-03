import { COLORS, TEXT } from '../../app/game-theme.js';
import { art } from '../../app/art.js';

// 기자회견장 픽셀 그림(코드 좌표 640×360, 2px 단위). 색은 기니의 방(assets/room/bg-room-pixel.png)과 맞춤:
// 크림 벽 · 세이지 징두리 · 황토/나무 틀 · 나무 바닥.
// 보통은 assets/press/의 PNG(tools/build-press-art.mjs, 방 그림을 그대로 이어 붙여 1px 음영)를 쓰고,
// 그림을 못 불러왔을 때(테스트 등)만 아래 코드 픽셀 그림을 씁니다. PNG를 다시 그리면 자리는 이 PRESS에 맞춰 주세요.
export const PRESS = {
  wallBottom: 178,                         // 벽 아래끝 = 무대 바닥 시작
  stageFront: 246,                         // 무대 앞 끝
  panel: { x: 150, y: 30, w: 340, h: 148 }, // 기니 뒤 남색 회견 판
  banner: { x: 222, y: 36, w: 196, h: 34 }, // "긴급 기자회견" 현수막
  desk: { x: 186, y: 184, w: 268, h: 58 },  // 책상(y = 윗면)
  seat: { x: 320, y: 176 },                 // 앉은 기니 가운데(아래 절반쯤 책상에 가려짐)
  standY: 156,                              // 책상 위에 선 기니 가운데 y
  guineaSize: 64,                           // 기니 크기(코드 64 = 화면 96, 이동 화면 그림의 정확히 2배)
  reporters: [
    { x: 118, jacket: '#3d5a78', shade: '#263a50', hair: '#2a2024', style: 'short', item: 'mic', foam: '#c23b3b' },
    { x: 320, jacket: '#8b6a4e', shade: '#6c4e38', hair: '#5a3a26', style: 'pony', item: 'recorder', foam: '#3f6fb0' },
    { x: 522, jacket: '#526659', shade: '#3c4c42', hair: '#c9a96e', style: 'cap', item: 'mic', foam: '#e0a526' },
  ],
  headTop: 284,                             // 기자 머리 윗끝
};

const r2 = (g, x, y, w, h, c) => { g.fill(c); g.rect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, Math.max(2, Math.round(w / 2) * 2), Math.max(2, Math.round(h / 2) * 2)); };

// 뒤쪽 배경(벽·판·현수막 천·무대·조명). 한 번만 그려 둡니다. 글자는 매 프레임 따로(선명하게) 그립니다.
export function paintPressBack(p) {
  if (art.press.back) return art.press.back;
  const g = p.createGraphics(640, 360), P = PRESS;
  g.pixelDensity(1); g.noSmooth(); g.noStroke();
  const r = (x, y, w, h, c) => r2(g, x, y, w, h, c);
  let seed = 11; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  r(0, 0, 640, 360, COLORS.void);
  // 천장 어둠 + 나무 들보(방의 나무 틀처럼)
  r(0, 0, 640, 14, '#1b1e27');
  r(0, 14, 640, 10, '#c48043'); r(0, 14, 640, 2, '#e0a065'); r(0, 22, 640, 2, '#7c5438');
  for (const x of [24, 210, 418, 600]) { r(x, 10, 16, 18, '#7c5438'); r(x + 2, 12, 12, 14, '#c48043'); r(x + 2, 12, 12, 2, '#e0a065'); }
  // 크림 벽 + 얼룩
  r(0, 24, 640, 108, '#e8bc6c');
  for (let i = 0; i < 40; i++) r(rand() * 640, 28 + rand() * 96, 8 + rand() * 30, 2 + rand() * 6, rand() < .5 ? '#f0cf8f' : '#ddb062');
  // 세이지 징두리 판(방과 같은 색)
  r(0, 132, 640, 46, '#738878'); r(0, 132, 640, 4, '#526659'); r(0, 136, 640, 2, '#8fa08e');
  for (let x = 6; x < 640; x += 14) r(x, 140, 2, 38, '#667365');
  r(0, 174, 640, 4, '#3c4c42');
  // 회견 판(남색, 금색 별 무늬)
  const pn = P.panel;
  r(pn.x - 4, pn.y - 4, pn.w + 8, pn.h + 4, '#17161b');
  r(pn.x, pn.y, pn.w, pn.h, '#2a3550'); r(pn.x, pn.y, pn.w, 2, '#3d4c6e');
  for (let row = 0, y = pn.y + 50; y < pn.y + pn.h - 8; y += 26, row++) {
    for (let x = pn.x + 16 + (row % 2) * 24; x < pn.x + pn.w - 8; x += 48) {
      r(x + 2, y, 2, 6, '#c9a96e'); r(x, y + 2, 6, 2, '#c9a96e'); r(x + 2, y + 2, 2, 2, '#fff3c4'); // 작은 별
      r(x + 12, y + 10, 10, 2, '#3d4c6e'); // 작은 글씨 줄(로고 느낌)
    }
  }
  // 현서 그림이 들어올 자리와 같은 크기의 현수막 천(빨강, 금테), 줄로 들보에 매달림
  const b = P.banner;
  r(b.x + 6, 24, 2, b.y - 24, '#5a3822'); r(b.x + b.w - 8, 24, 2, b.y - 24, '#5a3822');
  r(b.x, b.y, b.w, b.h, '#b8424f'); r(b.x, b.y, b.w, 2, '#e8bc6c'); r(b.x, b.y + b.h - 4, b.w, 2, '#e8bc6c'); r(b.x, b.y + b.h - 2, b.w, 2, '#8f2f3a');
  r(b.x + 4, b.y + 4, 2, 2, '#e8bc6c'); r(b.x + b.w - 6, b.y + 4, 2, 2, '#e8bc6c');
  // 무대 바닥(나무 마루)
  for (let y = P.wallBottom, row = 0; y < P.stageFront; y += 10, row++) {
    for (let x = -(row % 2) * 30; x < 640; x += 60) {
      r(x, y, 60, 10, ['#ac794c', '#a37148', '#b27f52', '#9c6c44'][Math.floor(rand() * 4)]);
      r(x, y, 2, 10, '#7c5438'); r(x + 2, y, 58, 2, '#c08c5a');
    }
  }
  r(0, P.wallBottom, 640, 4, 'rgba(23,22,27,.35)');
  // 무대 앞 판
  r(0, P.stageFront, 640, 10, '#7c5438'); r(0, P.stageFront, 640, 2, '#c48043'); r(0, P.stageFront + 8, 640, 2, '#4a3020');
  // 객석 바닥(어두움)
  r(0, P.stageFront + 10, 640, 360 - P.stageFront - 10, '#1d2128');
  // 조명 스탠드 두 개 + 빛
  for (const [x, dir] of [[54, 1], [586, -1]]) {
    for (const [w, a] of [[150, .06], [110, .07], [70, .08]]) { // 빛 기둥(계단식)
      for (let k = 0; k < 20; k++) {
        const t = k / 20, cx = x + dir * (20 + t * 150), half = 6 + t * w / 2;
        r(cx - half, 92 + t * 90, half * 2, 6, `rgba(255,230,160,${a})`);
      }
    }
    r(x - 2, 96, 4, P.stageFront - 96, '#3a3f50'); r(x - 12, P.stageFront - 6, 24, 4, '#3a3f50');
    r(x - 10, 80, 20, 16, '#2a2e3a'); r(x - 8 + dir * 4, 84, 12, 8, '#fff3c4'); r(x - 10, 80, 20, 2, '#5b6475');
  }
  return g;
}

// 책상(마이크·물병) + 객석 뒤통수. 기니보다 앞에 그립니다.
export function paintPressFront(p) {
  if (art.press.front) return art.press.front;
  const g = p.createGraphics(640, 360), P = PRESS, d = P.desk;
  g.pixelDensity(1); g.noSmooth(); g.noStroke(); g.clear();
  const r = (x, y, w, h, c) => r2(g, x, y, w, h, c);
  let seed = 5; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // 책상: 나무 윗판 + 세이지 천(금색 술)
  r(d.x - 2, d.y - 2, d.w + 4, 12, '#17161b');
  r(d.x, d.y, d.w, 8, '#c48043'); r(d.x, d.y, d.w, 2, '#e0a065'); r(d.x, d.y + 6, d.w, 2, '#7c5438');
  r(d.x + 4, d.y + 8, d.w - 8, d.h - 8, '#738878');
  for (let x = d.x + 10; x < d.x + d.w - 8; x += 12) r(x, d.y + 10, 2, d.h - 14, '#667365');
  r(d.x + 4, d.y + 8, d.w - 8, 2, '#526659'); r(d.x + 4, d.y + d.h - 6, d.w - 8, 2, '#e8bc6c');
  for (let x = d.x + 6; x < d.x + d.w - 6; x += 4) r(x, d.y + d.h - 4, 2, 4, '#c9a96e'); // 술
  // 마이크 3개(기니 앞, 방송사 색 스펀지)
  for (const [x, foam, lean] of [[262, '#c23b3b', 4], [286, '#3f6fb0', 4], [358, '#e0a526', -4]]) { // 기니 얼굴을 가리지 않게 양옆에
    r(x - 6, d.y - 2, 12, 4, '#2a2e3a');
    r(x - 1, d.y - 20, 2, 18, '#3a3f50');
    r(x - 4 + lean, d.y - 30, 8, 10, '#2a2e3a'); r(x - 4 + lean, d.y - 30, 8, 2, '#5b6475');
    r(x - 5 + lean, d.y - 22, 10, 6, foam);
  }
  // 물병·컵
  r(408, d.y - 26, 10, 26, '#9fc3d6'); r(410, d.y - 30, 6, 4, '#3f6fb0'); r(410, d.y - 22, 2, 18, '#d9edf5');
  r(214, d.y - 12, 12, 12, '#fff0d2'); r(216, d.y - 10, 8, 4, '#9fc3d6');
  // 이름표 자리(글자는 매 프레임)
  r(290, d.y + 14, 60, 18, '#17161b'); r(292, d.y + 16, 56, 14, '#fff0d2'); r(292, d.y + 28, 56, 2, '#f1ddbb');
  // 객석 두 줄(뒤통수), 휴대폰 든 사람 몇 명
  const hairs = ['#2a2024', '#5a3a26', '#3b2a22', '#7c5438', '#1d1a1c', '#c9a96e', '#4a3020'];
  const coats = ['#3a3f50', '#4a3a48', '#2f4a44', '#5a4632', '#30364a'];
  for (const [y, off, s] of [[262, 0, 16], [280, 14, 18]]) {
    for (let x = 6 + off; x < 640; x += 30) {
      const hx = x + Math.round(rand() * 6);
      r(hx - s / 2 - 4, y + s - 4, s + 8, 30, coats[Math.floor(rand() * coats.length)]);
      r(hx - s / 2, y, s, s, hairs[Math.floor(rand() * hairs.length)]);
      r(hx - s / 2 + 2, y - 2, s - 4, 2, hairs[Math.floor(rand() * hairs.length)]);
      if (rand() < .22) { // 휴대폰을 들어 찍는 사람
        const px = hx + (rand() < .5 ? -12 : 10);
        r(px, y - 16, 4, 14, '#a37148'); r(px - 3, y - 26, 10, 14, '#17161b'); r(px - 1, y - 24, 6, 10, '#9fd3e6');
      }
    }
  }
  return g;
}

// 현수막 글자. 비상일 때는 깜빡이며 "긴급!!"
export function drawBannerText(p, emergency, clock) {
  const b = PRESS.banner, blink = emergency && Math.floor(clock * 4) % 2 === 0;
  p.textAlign(p.CENTER, p.CENTER); p.textSize(20);
  p.fill('#5e1f28'); p.text('긴급 기자회견', b.x + b.w / 2 + 1, b.y + b.h / 2 + 1);
  p.fill(blink ? '#ffe27a' : '#fff0d2'); p.text('긴급 기자회견', b.x + b.w / 2, b.y + b.h / 2);
}
export function drawNameplate(p, name = '기니') {
  const d = PRESS.desk;
  p.textAlign(p.CENTER, p.CENTER); p.textSize(TEXT.small); p.fill(COLORS.ink); p.text(name, 320, d.y + 23);
}

// 기자 뒷모습. raise(0~1) = 마이크 든 팔을 올림, talk = 말하는 중(고개 끄덕)
export function drawReporter(p, i, { raise = 0, talk = false, clock = 0 } = {}) {
  const R = PRESS.reporters[i], x = R.x, top = PRESS.headTop + (talk ? Math.round(Math.sin(clock * 14)) : 0);
  const sprite = art.press[raise > .5 ? `reporter-${i}-raise` : `reporter-${i}`];
  if (sprite) { // 150×170 그림 = 코드 100×113.3, 무대 앞 끝(248)에 맞춤. 말할 때 1px씩 끄덕
    p.image(sprite, x - 50, 248 + (talk ? Math.round(Math.sin(clock * 14)) * 2 / 3 : 0) + (raise > 0 && raise <= .5 ? 2 / 3 : 0), 100, 170 / 1.5);
    return;
  }
  const r = (a, b, w, h, c) => r2(p, a, b, w, h, c);
  p.noStroke();
  // 팔(올린 쪽: 화면 오른쪽 어깨)
  if (raise > 0) {
    const handY = 318 - Math.round(44 * raise);
    r(x + 26, handY + 6, 12, 318 - handY, R.jacket); r(x + 34, handY + 6, 4, 318 - handY, R.shade);
    r(x + 27, handY - 2, 10, 10, '#f0c8a0');
    if (R.item === 'mic') { r(x + 30, handY - 18, 4, 16, '#2a2e3a'); r(x + 27, handY - 26, 10, 10, R.foam); r(x + 27, handY - 26, 10, 2, '#fff3c4'); }
    else { r(x + 26, handY - 14, 12, 14, '#2a2e3a'); r(x + 28, handY - 12, 8, 4, '#c23b3b'); r(x + 28, handY - 6, 8, 2, '#5b6475'); }
  }
  // 몸통·어깨
  r(x - 38, 326, 76, 40, R.jacket); r(x - 34, 318, 68, 10, R.jacket); r(x - 28, 314, 56, 6, R.jacket);
  r(x - 38, 326, 6, 40, R.shade); r(x + 32, 326, 6, 40, R.shade); r(x - 1, 320, 2, 40, R.shade);
  r(x - 10, 310, 20, 6, '#f5f0e6'); // 셔츠 깃
  r(x - 8, 304, 16, 8, '#f0c8a0');  // 목
  r(x - 10, 312, 2, 8, '#3f6fb0'); r(x + 8, 312, 2, 8, '#3f6fb0'); // 출입증 줄
  // 머리(뒤통수)
  r(x - 17, top + 10, 4, 10, '#f0c8a0'); r(x + 13, top + 10, 4, 10, '#f0c8a0'); // 귀
  r(x - 15, top + 2, 30, 28, R.hair); r(x - 13, top, 26, 4, R.hair); r(x - 11, top + 28, 22, 4, R.hair);
  r(x - 9, top + 4, 8, 2, 'rgba(255,255,255,.18)');
  if (R.style === 'pony') { r(x - 5, top - 4, 10, 6, R.hair); r(x - 4, top + 30, 8, 16, R.hair); r(x - 5, top + 22, 10, 4, '#c23b3b'); }
  if (R.style === 'cap') { r(x - 16, top - 2, 32, 12, '#c23b3b'); r(x - 16, top + 8, 32, 2, '#8f2f3a'); r(x - 4, top + 4, 8, 4, '#fff0d2'); }
  if (R.style === 'short') { r(x - 15, top + 24, 30, 4, '#1d1a1c'); }
}

// 카메라 플래시(객석): { x, y, life(0~1) }
export function drawFlash(p, f) {
  const a = Math.max(0, f.life), s = Math.round(4 + 6 * a);
  p.noStroke(); p.fill(`rgba(255,255,240,${a})`);
  p.rect(Math.round(f.x - s), Math.round(f.y - 1), s * 2, 2); p.rect(Math.round(f.x - 1), Math.round(f.y - s), 2, s * 2);
  p.fill(`rgba(255,255,255,${a})`); p.rect(Math.round(f.x - 3), Math.round(f.y - 3), 6, 6);
  p.fill(`rgba(255,250,220,${a * .25})`); p.rect(Math.round(f.x - 10), Math.round(f.y - 10), 20, 20);
}

// 비상 사태: 화면 가장자리가 빨갛게 깜빡이고 들보 위 경광등이 돎
export function drawEmergency(p, clock, k = 1) {
  const pulse = (.5 + .5 * Math.sin(clock * 9)) * k, ctx = p.drawingContext;
  p.noStroke();
  ctx.save(); ctx.globalAlpha = .1 * k + .1 * pulse; p.fill('#d0202a'); p.rect(0, 0, 640, 360); ctx.restore();
  for (let i = 0; i < 4; i++) { // 가장자리 띠(안쪽으로 옅어짐)
    p.fill(`rgba(220,30,40,${(.35 - i * .08) * pulse})`);
    p.rect(i * 6, i * 6, 640 - i * 12, 6); p.rect(i * 6, 354 - i * 6, 640 - i * 12, 6);
    p.rect(i * 6, i * 6, 6, 360 - i * 12); p.rect(634 - i * 6, i * 6, 6, 360 - i * 12);
  }
  for (const x of [236, 404]) { // 경광등(현수막 양옆 들보 위)
    const on = Math.sin(clock * 12 + x) > 0;
    p.fill('#2a2e3a'); p.rect(x - 8, 22, 16, 6);
    p.fill(on ? '#ff4a4a' : '#8f2f3a'); p.rect(x - 6, 12, 12, 10); p.fill(on ? '#ffd0c8' : '#c23b3b'); p.rect(x - 4, 14, 4, 4);
    if (on && k > .3) { p.fill('rgba(255,80,70,.25)'); p.rect(x - 30, 14, 22, 4); p.rect(x + 8, 14, 22, 4); }
  }
}
