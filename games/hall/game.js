import { drawGuinea, drawBang, drawKeyCap, createGuineaMotion, guineaFacing, guineaHit } from '../../app/draw.js';
import { talkKey } from '../../app/talk-keys.js';
import { COLORS, TEXT } from '../../app/game-theme.js';
import { HUD, HUD_ROW, hudRowY } from '../../app/gauge.js';
import { SATIETY } from '../../app/satiety.js';
import { LAYOUT as SEED } from '../seed/layout.js';
import { createSatietyRush } from './rush.js';
import { sound } from '../../app/sound.js';
import { art } from '../../app/art.js';
import { createAside, drawAside } from '../../app/aside-bubble.js';

// 숙소 복도(탑뷰, 건물 안 곧은 복도). 먹이 게임 뒤 기니의 방(room-night)을 나온 다음 장면입니다.
// (포만도 채우기 연출은 이제 room-night에서 합니다. 아래 1)은 step.satietyRush가 있을 때만)
// 1) 들어오면 먹이 게임의 꽉 찬 진행도 게이지가 같은 자리에 보이고, 음식이 "슉슉" 날아 왼쪽 위 포만도로 쌓입니다(rush.js).
// 2) 그다음 기니가 복도를 걸어 끝의 문 앞에서 Space로 열면 다음 장면(03)으로 갑니다.
// 코드 좌표 640×360(화면 960×540), 맵 가로 640(화면 1장 — 예전 1280의 절반, 카메라는 고정). 위쪽 48은 공통 게이지 자리.
// 그림: assets/hall/(tools/build-hall-art.mjs, 기니 그림과 같은 "1칸 = 화면 2px" 픽셀). 못 불러오면 아래 paintHall 코드 그림을 씁니다.
// HALL 자리를 바꾸면 build-hall-art.mjs의 숫자도 맞춰 그림을 다시 만들어 주세요.
export const HALL = {
  width: 640, height: 360,
  walk: { x: 24, y: 156, w: 592, h: 140 }, // 기니 발밑이 다닐 수 있는 바닥
  start: { x: 80, y: 228 },
  speed: 120,
  reach: 30,
  wallTop: 40, floorY: 150, frontY: 300,
  door: { x: 556, y: 92, w: 48, h: 176 / 3, stand: { x: 580, y: 172 } }, // 복도 끝 문(뒤쪽 벽, 오른쪽 끝에서 84 안쪽)
  offices: [190, 450],      // 닫힌 방문(가로 52)
  posters: [70, 300, 510],  // 기니 포스터(가로 44)
  lamps: [130, 240, 392],   // 벽등
  plants: [250],
  cooler: 350,
};

export const canStand = (x, y) => {
  const w = HALL.walk, b = { x: x - 10, y: y - 2, w: 20, h: 10 };
  return b.x >= w.x && b.y >= w.y && b.x + b.w <= w.x + w.w && b.y + b.h <= w.y + w.h;
};

// 복도 그림을 한 번 만듭니다(픽셀 아트: 2px 단위 사각형).
function paintHall(p) {
  const H = HALL, g = p.createGraphics(H.width, H.height);
  g.pixelDensity(1); g.noSmooth(); g.noStroke();
  const r = (x, y, w, h, c) => { g.fill(c); g.rect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, Math.round(w / 2) * 2 || 2, Math.round(h / 2) * 2 || 2); };
  let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // 천장 쪽 어둠과 몰딩
  r(0, 0, H.width, H.wallTop, '#151821'); r(0, H.wallTop - 4, H.width, 4, '#232734');
  // 벽지(세로 줄무늬)
  r(0, H.wallTop, H.width, H.floorY - H.wallTop, '#454b63');
  for (let x = 0; x < H.width; x += 12) r(x, H.wallTop, 4, H.floorY - H.wallTop, '#3f455b');
  r(0, H.wallTop, H.width, 4, '#5c627a'); r(0, H.wallTop + 4, H.width, 2, '#2f3445');
  // 아래쪽 나무 징두리 판
  const wy = 116;
  r(0, wy, H.width, H.floorY - wy, '#6b4a34'); r(0, wy, H.width, 2, '#8a6446'); r(0, wy + 2, H.width, 2, '#4e3626');
  for (let x = 8; x < H.width; x += 64) { r(x, wy + 8, 52, 2, '#7d5a40'); r(x, wy + 8, 2, 22, '#7d5a40'); r(x, wy + 28, 52, 2, '#563b29'); r(x + 50, wy + 8, 2, 22, '#563b29'); }
  r(0, H.floorY - 4, H.width, 4, '#2a2028'); // 걸레받이
  // 바닥: 가로 나무 마루
  for (let y = H.floorY, row = 0; y < H.frontY; y += 12, row++) {
    for (let x = -(row % 2) * 32; x < H.width; x += 64) {
      r(x, y, 64, 12, ['#6e5038', '#76563c', '#6a4c35', '#72533a'][Math.floor(rand() * 4)]);
      r(x, y, 2, 12, '#4e3826'); r(x + 2, y, 62, 2, '#80603f');
    }
    r(0, y + 10, H.width, 2, '#5a412d');
  }
  for (let i = 0; i < 130; i++) r(rand() * H.width, H.floorY + rand() * (H.frontY - H.floorY), 2, 2, rand() < .5 ? '#5f4430' : '#86664a'); // 나뭇결 점
  r(0, H.floorY, H.width, 6, 'rgba(10,8,12,.35)'); // 벽 밑 그늘
  // 가운데 긴 카펫
  const cy = 198, ch = 56;
  r(0, cy, H.width, ch, '#6b2f36'); r(0, cy + 4, H.width, 2, '#c9a96e'); r(0, cy + ch - 6, H.width, 2, '#c9a96e');
  for (let x = 16; x < H.width; x += 32) { r(x, cy + 24, 8, 8, '#7d3a42'); r(x + 2, cy + 22, 4, 12, '#7d3a42'); r(x - 2, cy + 26, 12, 4, '#7d3a42'); r(x + 2, cy + 26, 4, 4, '#a5545c'); }
  // 앞쪽 벽 윗면
  r(0, H.frontY, H.width, H.height - H.frontY, '#1b1e27'); r(0, H.frontY, H.width, 4, '#3a3f50'); r(0, H.frontY + 4, H.width, 2, '#272b37');
  // 방문(닫힘)
  for (const x of H.offices) {
    r(x - 26, 74, 52, 76, '#2e2420'); r(x - 22, 78, 44, 72, '#5a3a26'); r(x - 22, 78, 44, 2, '#74503a');
    r(x - 16, 86, 32, 18, '#2a3550'); r(x - 14, 88, 28, 2, '#4a5a7a'); r(x - 18, 112, 36, 2, '#4a3020'); r(x - 18, 130, 36, 2, '#4a3020');
    r(x + 12, 118, 4, 4, '#e8bc6c'); r(x - 10, 66, 20, 6, '#c9a96e'); r(x - 8, 68, 16, 2, '#8a6a3e');
  }
  // 기니 포스터
  for (const x of H.posters) {
    r(x - 22, 56, 44, 52, '#17161b'); r(x - 20, 58, 40, 48, '#c9a96e'); r(x - 17, 61, 34, 38, '#e8bc6c'); r(x - 17, 99, 34, 4, '#b8424f');
    g.push(); drawGuinea(g, x, 82, 'down', 26); g.pop(); g.noStroke();
    r(x - 3, 52, 6, 4, '#8a8a90');
  }
  // 벽등과 불빛 웅덩이
  for (const x of H.lamps) {
    for (const [hw, hh, a] of [[90, 46, .05], [66, 34, .07], [42, 22, .09]]) { // 바닥 위 빛(계단식 타원)
      for (let dy = -hh; dy <= hh; dy += 2) { const w = hw * Math.sqrt(1 - (dy / hh) ** 2); r(x - w, 210 + dy, w * 2, 2, `rgba(255,214,140,${a})`); }
    }
    for (const [hw, a] of [[46, .06], [30, .08], [16, .1]]) r(x - hw, H.wallTop + 8, hw * 2, 70, `rgba(255,214,140,${a})`); // 벽 위 빛
    r(x - 8, 46, 16, 4, '#8a6a3e'); r(x - 6, 50, 12, 8, '#fff3c4'); r(x - 4, 58, 8, 2, '#c9a96e');
  }
  // 화분
  for (const x of H.plants) {
    r(x - 10, 134, 20, 18, '#8a5a3c'); r(x - 12, 132, 24, 4, '#a56d48'); r(x - 8, 150, 16, 2, 'rgba(0,0,0,.3)');
    r(x - 14, 108, 10, 24, '#3f7a44'); r(x + 2, 104, 12, 28, '#4f8f4f'); r(x - 4, 96, 10, 36, '#5ea35a'); r(x - 2, 100, 4, 6, '#8cc77d');
  }
  // 정수기
  r(H.cooler - 12, 104, 24, 46, '#cfd6de'); r(H.cooler - 12, 104, 24, 2, '#eef2f6'); r(H.cooler - 8, 84, 16, 20, '#7fb8e6'); r(H.cooler - 6, 86, 4, 14, '#b9dcf5');
  r(H.cooler - 6, 116, 12, 4, '#5a6470'); r(H.cooler + 2, 122, 4, 2, '#d9534f'); r(H.cooler - 6, 122, 4, 2, '#6fa8dc');
  // 끝 문틀과 표지
  const D = H.door;
  r(D.x - 6, D.y - 6, D.w + 12, D.h + 6, '#2e2420'); r(D.x - 4, D.y - 4, D.w + 8, 2, '#8a6a52');
  r(D.x + 6, D.y - 20, D.w - 12, 12, '#2f6b4a'); r(D.x + 8, D.y - 18, D.w - 16, 8, '#4fae7a');
  return g;
}

export function createHallScene({ p, onFinish, report, step = {}, satiety = SATIETY.start, satietyFrom = satiety }) {
  const H = HALL, D = H.door, data = step;
  let x, y, direction, talk, near, opening, clock, disposed, room, rush;
  const motion = createGuineaMotion();

  const say = (lines, then) => { talk = lines?.length ? { lines, i: 0, then, at: clock } : null; if (!talk) then?.(); };
  const camera = () => Math.round(Math.max(0, Math.min(H.width - 640, x - 320)));

  function publish() {
    const line = talk?.lines[talk.i];
    report({
      seconds: 0,
      progress: opening ? 1 : rush && !rush.done ? 0 : Math.max(0, Math.min(1, (x - H.start.x) / (D.stand.x - H.start.x))),
      satiety: rush ? rush.satiety : satiety,
      satietyGlow: rush ? rush.glow : 0,
      still: !!opening || !!(rush && !rush.done), // 연출 중엔 발소리 없음(app/sound-hooks.js)
      talk: line ? { speaker: line.speaker, text: line.text, aside: line.aside, index: talk.i, total: talk.lines.length, mode: 'talk' } : null,
    });
  }

  function drawDoor(cam) {
    const k = opening ? Math.min(1, opening.t / .6) : 0, dx = D.x - cam;
    p.noStroke();
    p.fill(k > 0 ? '#ffe7a8' : '#140f12'); p.rect(dx, D.y, D.w, D.h);
    if (k > 0) { p.fill('#fff6da'); p.rect(dx + 8, D.y + 6, D.w - 16, D.h - 6); }
    const leaf = Math.round((D.w / 2) * (1 - k)); // 양쪽 문짝이 옆으로 열림
    const L = art.hall['leaf-l'], R = art.hall['leaf-r'];
    if (L && R) { // 그림 문짝(36×88): 왼쪽은 오른쪽 끝부분, 오른쪽은 왼쪽 끝부분만 보이며 벽 속으로 밀려 들어감
      if (leaf > 0) { const sw = leaf * 1.5; p.image(L, dx, D.y, leaf, D.h, L.width - sw, 0, sw, L.height); p.image(R, dx + D.w - leaf, D.y, leaf, D.h, 0, 0, sw, R.height); }
    } else for (const lx of [dx, dx + D.w - leaf]) {
      if (leaf <= 0) continue;
      p.fill('#7a4f30'); p.rect(lx, D.y, leaf, D.h);
      p.fill('#94633c'); p.rect(lx, D.y, leaf, 2);
      p.fill('#5a3822'); p.rect(lx + 4, D.y + 8, Math.max(0, leaf - 8), 18); p.rect(lx + 4, D.y + 32, Math.max(0, leaf - 8), 18);
    }
    if (!k && !(L && R)) { p.fill('#e8bc6c'); p.rect(dx + D.w / 2 - 6, D.y + 30, 4, 4); p.rect(dx + D.w / 2 + 2, D.y + 30, 4, 4); }
    const glow = k ? 1 : .5 + .5 * Math.sin(clock * 3);
    p.fill(255, 207, 122, (.35 + glow * .4) * 255); p.rect(dx + 2, D.y + D.h - 2, D.w - 4, 2); // 문 밑 빛줄기
  }
  // 문 위 표시(비상구 표지판 위): 멀 때는 게임 공통 느낌표, 가까우면 느낌표 옆에 Space 키(공통 키 아이콘)
  function drawMark(cam, near) {
    const cx = D.x + D.w / 2 - cam, bottom = D.y - 12;
    drawBang(p, near ? cx - 18 : cx, bottom, clock);
    if (near) drawKeyCap(p, 'Space', cx + 10, bottom - 18);
  }

  const aside = createAside(); let passedCooler = false; // 이스터에그 혼잣말(정수기)
  return {
    start() {
      aside.reset(); passedCooler = false;
      ({ x, y } = H.start); direction = 'right'; talk = null; near = false; opening = null; clock = 0; disposed = false; motion.reset();
      room = art.hall.back ?? paintHall(p);
      const m = SEED.gauge; // 먹이 게임의 세로 게이지 자리 그대로
      rush = data.satietyRush && satietyFrom < satiety
        ? createSatietyRush({ from: satietyFrom, to: satiety, carry: { x: m.x, y: m.y, w: m.w, h: m.h }, target: { x: HUD.x, y: hudRowY(HUD_ROW.satiety), w: HUD.w } })
        : null;
      if (!rush) say(data.opening);
      publish();
    },
    update(dt, input) {
      if (disposed) return;
      clock += dt;
      if (rush && !rush.done) { // 채우기 연출 중에는 움직이지 않음
        rush.update(dt); input.commands = []; motion.update(dt, false);
        if (rush.done) say(data.opening);
        publish(); return;
      }
      if (opening) { // 문 열림 → 기니가 문 안으로 → 화면 닫힘 → 다음 장면
        opening.t += dt;
        if (opening.t > .6) { y = Math.max(D.y + D.h - 6, y - 50 * dt); x += (D.stand.x - x) * Math.min(1, dt * 6); direction = 'up'; }
        motion.update(dt, opening.t > .6 && opening.t < 1.6);
        publish();
        if (opening.t >= 1.6 && !opening.done) { opening.done = true; onFinish({ success: true, score: 1, reason: '' }); }
        return;
      }
      for (const command of input.commands ?? []) {
        const key = talkKey(command, talk, clock);
        if (talk && key === 'prev') { talk.i = Math.max(0, talk.i - 1); continue; }
        if (talk ? key !== 'next' : command !== 'act') continue;
        if (talk) {
          talk.i++;
          if (talk.i >= talk.lines.length) { const then = talk.then; talk = null; then?.(); if (opening) break; }
        } else if (near) { motion.interact(); sound.play('interact'); say(data.door, () => { opening = { t: 0, done: false }; sound.play('door-open'); }); }
      }
      let moved = false;
      if (!talk && !opening) {
        const length = Math.hypot(input.x, input.y) || 1;
        const nx = x + input.x / length * H.speed * dt, ny = y + input.y / length * H.speed * dt;
        const [ox, oy] = [x, y];
        if (canStand(nx, y)) x = nx;
        if (canStand(x, ny)) y = ny;
        moved = x !== ox || y !== oy;
        direction = guineaFacing(input.x, input.y, direction);
      }
      motion.update(dt, moved);
      if (!passedCooler && x >= H.cooler) { passedCooler = true; aside.queue(data.asides?.cooler); } // 정수기를 지나가면 혼잣말
      aside.update(dt, !talk && !opening);
      near = !talk && !opening && Math.hypot(D.stand.x - x, D.stand.y - y) < H.reach;
      publish();
    },
    draw() {
      const cam = camera();
      p.background(COLORS.void); p.noSmooth();
      p.image(room, -cam, 0, H.width, H.height);
      drawDoor(cam);
      drawGuinea(p, x - cam, y, direction, 32, motion.pose);
      if (rush && !rush.done) rush.draw(p);
      else if (!talk && !opening) { drawMark(cam, near); drawAside(p, x - cam, y, aside.text); }
      const fadeIn = Math.max(0, 1 - clock / .35), fadeOut = opening ? Math.max(0, Math.min(1, (opening.t - 1.1) / .5)) : 0, f = Math.max(fadeIn, fadeOut);
      if (f > 0) { const ctx = p.drawingContext; ctx.save(); ctx.globalAlpha = f; ctx.fillStyle = COLORS.void; ctx.fillRect(0, 0, 640, 360); ctx.restore(); }
    },
    // 기니를 누르면 움찔(살펴보기 동작). 문으로 들어가는 중에는 안 받음. 소리는 app/main.js가 냄
    guineaAt(px, py) { return !disposed && !opening && guineaHit(x - camera(), y, px, py); }, // 마우스가 기니 위인지(커서·하트)
    pet(px, py) {
      if (!this.guineaAt(px, py)) return false;
      motion.interact(); return true;
    },
    dispose() { disposed = true; talk = null; if (room !== art.hall.back) room?.remove?.(); room = null; },
  };
}
