import { drawGuinea } from '../../app/draw.js';
import { COLORS, TEXT } from '../../app/game-theme.js';
import { drawGauge, SATIETY_COLOR } from '../../app/gauge.js';
import { SATIETY } from '../../app/satiety.js';

// 긴 굴 복도(탑뷰): 먹이 게임 직후, 기니가 구불구불한 굴 같은 복도를 지나 끝의 문을 Space로 엽니다.
// 코드 좌표 640×360(화면 960×540), 맵은 가로 1920(화면 3장)이고 카메라가 기니를 따라 옆으로 움직입니다.
// 위쪽 48은 공통 HUD 자리. 그림은 모두 코드로 만든 픽셀 아트(한 점 = 코드 2px = 화면 3px)입니다.
export const TUNNEL = {
  width: 1920, height: 360, cell: 2,
  start: { x: 92, y: 250 },
  speed: 120,
  reach: 30,
  face: 24, // 벽 앞면 높이(위쪽 벽이 보이는 3/4 시점)
  // 걸을 수 있는 굴(사각형들을 이어 붙인 길)
  path: [
    { x: 40, y: 204, w: 520, h: 86 },
    { x: 470, y: 112, w: 110, h: 178 },
    { x: 470, y: 112, w: 560, h: 82 },
    { x: 940, y: 112, w: 110, h: 198 },
    { x: 940, y: 226, w: 520, h: 84 },
    { x: 1380, y: 150, w: 100, h: 160 },
    { x: 1380, y: 150, w: 480, h: 84 },
  ],
  door: { x: 1780, y: 104, w: 48, h: 46, stand: { x: 1804, y: 170 } }, // 마지막 굴의 위쪽 벽에 있는 문
  lanterns: [{ x: 250, y: 190 }, { x: 760, y: 98 }, { x: 1180, y: 212 }, { x: 1600, y: 136 }],
  crystals: [{ x: 524, y: 276 }, { x: 1004, y: 294 }, { x: 1330, y: 300 }, { x: 1520, y: 222 }],
  puddles: [{ x: 320, y: 262, w: 40, h: 12 }, { x: 1180, y: 276, w: 52, h: 14 }, { x: 1640, y: 206, w: 34, h: 10 }],
  timbers: [150, 420, 650, 900, 1110, 1300, 1450, 1700],
};

export const inPath = (x, y) => TUNNEL.path.some((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
// 기니 발밑 상자(가로 20, 세로 10)의 네 귀퉁이가 모두 굴 안이면 갈 수 있습니다.
export const canStand = (x, y) => [[-10, -2], [10, -2], [-10, 8], [10, 8]].every(([dx, dy]) => inPath(x + dx, y + dy));

// 작은 값 노이즈(같은 씨앗이면 늘 같은 그림)
function noise2(seed) {
  const h = (x, y) => { let n = (x * 374761393 + y * 668265263 + seed * 982451653) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
    const a = h(xi, yi) + (h(xi + 1, yi) - h(xi, yi)) * sx, b = h(xi, yi + 1) + (h(xi + 1, yi + 1) - h(xi, yi + 1)) * sx;
    return a + (b - a) * sy;
  };
}
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const PAL = {
  deep: ['#121017', '#17141d', '#1c1823'].map(hex),
  rim: ['#3b3444', '#463e50'].map(hex),
  face: ['#2a2431', '#332b3b', '#3d3446', '#473d51'].map(hex), // 위(어두움) → 아래(밝음)
  faceBase: hex('#1f1a25'),
  floor: ['#4b3a2b', '#554230', '#5f4a36', '#6a533c'].map(hex),
  floorDark: hex('#3a2c21'),
  pebble: ['#7d6650', '#8c7559'].map(hex),
  warm: hex('#ffcf7a'), cool: hex('#7fe0e6'),
};

// 맵 그림을 한 번 만듭니다(코드 2px = 한 점).
function paintWorld(p) {
  const T = TUNNEL, C = T.cell, GW = T.width / C, GH = T.height / C;
  const n1 = noise2(7), n2 = noise2(19), n3 = noise2(31);
  const floor = new Uint8Array(GW * GH);
  for (let cy = 0; cy < GH; cy++) for (let cx = 0; cx < GW; cx++) {
    const x = cx * C + 1, y = cy * C + 1, j = (n1(cx / 6, cy / 6) - .5) * 9; // 가장자리를 울퉁불퉁하게
    floor[cy * GW + cx] = T.path.some((r) => x >= r.x - j && x <= r.x + r.w + j && y >= r.y - j * .6 && y <= r.y + r.h + j) ? 1 : 0;
  }
  const isFloor = (cx, cy) => cx >= 0 && cy >= 0 && cx < GW && cy < GH && floor[cy * GW + cx] === 1;
  const lights = [...T.lanterns.map((l) => ({ ...l, c: PAL.warm, r: 70 })), ...T.crystals.map((l) => ({ ...l, c: PAL.cool, r: 40 })),
    { x: T.door.x + T.door.w / 2, y: T.door.y + T.door.h, c: PAL.warm, r: 60 }];
  const g = p.createGraphics(GW, GH); g.pixelDensity(1); g.noSmooth();
  const ctx = g.drawingContext, img = ctx.createImageData(GW, GH), d = img.data;
  const faceCells = T.face / C;
  for (let cy = 0; cy < GH; cy++) for (let cx = 0; cx < GW; cx++) {
    const v = n2(cx / 5, cy / 5), grain = n3(cx * 1.7, cy * 1.7);
    let col;
    if (isFloor(cx, cy)) {
      col = PAL.floor[Math.min(3, Math.floor(v * 3.2 + grain * .8))];
      let near = 0; for (let k = 1; k <= 3; k++) if (!isFloor(cx, cy - k) || !isFloor(cx - k, cy) || !isFloor(cx + k, cy)) { near = 4 - k; break; }
      if (near >= 2) col = PAL.floorDark; // 벽 밑 그늘
      else if (grain > .93) col = PAL.pebble[(cx + cy) & 1]; // 자갈
    } else {
      let below = 0; for (let k = 1; k <= faceCells; k++) if (isFloor(cx, cy + k)) { below = k; break; }
      if (below === 1) col = PAL.faceBase;
      else if (below) { // 벽 앞면: 아래로 갈수록 밝고 가로 결이 있음
        const band = Math.min(3, Math.floor((1 - below / faceCells) * 4 + (n1(cx / 3, cy * 1.5) - .5) * 1.2));
        col = PAL.face[Math.max(0, band)];
        if (grain > .9) col = PAL.face[Math.max(0, band - 1)];
      } else {
        let edge = false; for (let k = 1; k <= 2 && !edge; k++) edge = isFloor(cx, cy - k) || isFloor(cx - k, cy) || isFloor(cx + k, cy);
        col = edge ? PAL.rim[grain > .6 ? 1 : 0] : PAL.deep[Math.min(2, Math.floor(v * 2.4 + grain * .6))];
      }
    }
    let [r, gg, b] = col;
    for (const l of lights) { // 등불·수정 빛을 계단식으로 입힘
      const dist = Math.hypot(cx * C - l.x, cy * C - l.y), k = dist < l.r * .45 ? .32 : dist < l.r * .75 ? .2 : dist < l.r ? .1 : 0;
      if (k) { r += (l.c[0] - r) * k; gg += (l.c[1] - gg) * k; b += (l.c[2] - b) * k; }
    }
    const i = (cy * GW + cx) * 4; d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  // 소품(한 점 단위)
  const box = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x / C), Math.round(y / C), Math.max(1, Math.round(w / C)), Math.max(1, Math.round(h / C))); };
  const floorTop = (x) => { const cx = Math.round(x / C); for (let cy = 0; cy < GH; cy++) if (isFloor(cx, cy)) return cy * C; return null; };
  for (const x of T.timbers) { // 버팀목
    const top = floorTop(x); if (top == null) continue;
    box(x - 2, top - T.face, 6, T.face, '#6b4a2e'); box(x - 2, top - T.face, 2, T.face, '#8a6440'); box(x + 2, top - T.face, 2, T.face, '#4a321f');
    box(x - 10, top - T.face - 4, 22, 6, '#7a5434'); box(x - 10, top - T.face - 4, 22, 2, '#9b7048'); box(x - 10, top - T.face + 1, 22, 1, '#3e2a1a');
  }
  for (const l of T.lanterns) { // 벽 등불
    box(l.x - 1, l.y - 10, 2, 6, '#2b2520'); box(l.x - 5, l.y - 4, 10, 2, '#2b2520');
    box(l.x - 4, l.y - 2, 8, 10, '#3a2c22'); box(l.x - 2, l.y, 4, 6, '#ffd27a'); box(l.x - 1, l.y + 1, 2, 3, '#fff3c4');
  }
  for (const c of T.crystals) { // 빛나는 수정
    box(c.x - 6, c.y + 2, 4, 6, '#3d8f9c'); box(c.x - 2, c.y - 6, 4, 14, '#5cc6cf'); box(c.x + 2, c.y - 1, 4, 9, '#3fa6b2');
    box(c.x - 1, c.y - 5, 2, 6, '#c8fbff'); box(c.x - 8, c.y + 7, 16, 2, '#243a40');
  }
  for (const w of T.puddles) { // 물웅덩이
    box(w.x, w.y + 2, w.w, w.h - 4, '#23384a'); box(w.x + 4, w.y, w.w - 8, w.h, '#23384a');
    box(w.x + 6, w.y + 2, w.w - 14, 2, '#4f7590'); box(w.x + w.w - 12, w.y + w.h - 4, 4, 2, '#4f7590');
  }
  const rand = noise2(53);
  for (let i = 0; i < 60; i++) { // 위에서 늘어진 뿌리
    const x = 30 + rand(i * 3.1, 1) * 1860, top = floorTop(x); if (top == null || rand(i, 9) < .5) continue;
    const len = 6 + Math.round(rand(i, 4) * 10);
    box(x, top - T.face - 2, 2, len, '#2f2419'); box(x + 2, top - T.face + len - 4, 2, 4, '#2f2419');
  }
  // 문틀(문짝은 열리는 모습 때문에 매 프레임 그림)
  const D = T.door;
  box(D.x - 6, D.y - 6, D.w + 12, D.h + 6, '#2b2228'); box(D.x - 4, D.y - 4, D.w + 8, 4, '#7d6a58'); box(D.x - 4, D.y, 4, D.h, '#6b5848'); box(D.x + D.w, D.y, 4, D.h, '#6b5848');
  return g;
}

export function createTunnelScene({ p, onFinish, report, step = {}, satiety = SATIETY.start }) {
  const T = TUNNEL, D = T.door, data = step;
  const objectives = data.objectives ?? {};
  let x, y, direction, talk, near, opening, clock, disposed, world, dark;

  const say = (lines, then) => { talk = lines?.length ? { lines, i: 0, then } : null; if (!talk) then?.(); };
  const nearDoor = () => Math.hypot(D.stand.x - x, D.stand.y - y) < T.reach;
  const camera = () => Math.round(Math.max(0, Math.min(T.width - 640, x - 320)));

  function publish() {
    const line = talk?.lines[talk.i];
    report({
      label: '할 일',
      value: opening ? '문을 여는 중…' : near ? (objectives.door ?? 'Space로 문을 열자') : (objectives.walk ?? '굴 끝의 문까지 가자'),
      seconds: 0,
      progress: opening ? 1 : Math.max(0, Math.min(1, (x - T.start.x) / (D.stand.x - T.start.x))),
      satiety,
      talk: line ? { speaker: line.speaker, text: line.text, aside: line.aside, index: talk.i, total: talk.lines.length, mode: 'talk' } : null,
    });
  }

  // 기니 주변만 밝고 나머지는 어두운 막(4px 단위 계단). 등불·문 근처는 덜 어둡게.
  const lamps = [...T.lanterns.map((l) => ({ ...l, r: 80 })), ...T.crystals.map((c) => ({ ...c, r: 46 })), { x: D.x + D.w / 2, y: D.y + D.h, r: 70 }];
  function drawDark(cam) {
    const MW = 161, MH = 90, ctx = dark.drawingContext, img = ctx.createImageData(MW, MH), d = img.data, start = Math.floor(cam / 4) * 4;
    for (let my = 0; my < MH; my++) for (let mx = 0; mx < MW; mx++) {
      const wx = start + mx * 4 + 2, wy = my * 4 + 2;
      let light = Math.max(0, 1 - Math.hypot(wx - x, wy - (y - 6)) / 130);
      for (const l of lamps) light = Math.max(light, (1 - Math.hypot(wx - l.x, wy - l.y) / l.r) * .8);
      if (opening) light = Math.max(light, Math.min(1, opening.t / .6) * (1 - Math.hypot(wx - D.stand.x, wy - D.y) / 220));
      const level = light > .55 ? 0 : light > .35 ? .22 : light > .15 ? .4 : .58;
      const i = (my * MW + mx) * 4; d[i] = 6; d[i + 1] = 6; d[i + 2] = 14; d[i + 3] = level * 255;
    }
    ctx.putImageData(img, 0, 0);
    p.image(dark, start - cam, 0, MW * 4, MH * 4);
  }

  function drawDoor(cam) {
    const k = opening ? Math.min(1, opening.t / .6) : 0, dx = D.x - cam;
    p.noStroke();
    p.fill(k > 0 ? '#ffe7a8' : '#140f12'); p.rect(dx, D.y, D.w, D.h); // 문 너머 빛
    if (k > 0) { p.fill('#fff6da'); p.rect(dx + 8, D.y + 6, D.w - 16, D.h - 6); }
    const leaf = Math.round((D.w / 2) * (1 - k)); // 양쪽 문짝이 옆으로 열림
    for (const [lx, w] of [[dx, leaf], [dx + D.w - leaf, leaf]]) {
      if (w <= 0) continue;
      p.fill('#7a4f30'); p.rect(lx, D.y, w, D.h);
      p.fill('#94633c'); p.rect(lx, D.y, w, 3);
      p.fill('#5a3822'); for (let yy = D.y + 8; yy < D.y + D.h; yy += 12) p.rect(lx, yy, w, 2);
      p.fill('#3b3f46'); p.rect(lx, D.y + 14, w, 3); p.rect(lx, D.y + 32, w, 3);
    }
    if (!k) { p.fill('#e8bc6c'); p.rect(dx + D.w / 2 - 5, D.y + 22, 3, 4); p.rect(dx + D.w / 2 + 2, D.y + 22, 3, 4); }
    const glow = k ? 1 : .5 + .5 * Math.sin(clock * 3);
    p.fill(`rgba(255,207,122,${(.35 + glow * .4).toFixed(3)})`); p.rect(dx + 2, D.y + D.h - 2, D.w - 4, 2); // 문 밑 빛줄기
  }

  function drawPrompt(cam) {
    const m = { x: D.x + D.w / 2 - cam, y: D.y - 22 };
    p.noStroke(); p.fill(COLORS.outline); p.rect(m.x - 30, m.y - 8, 60, 17);
    p.fill(COLORS.paper); p.rect(m.x - 29, m.y - 7, 58, 15);
    p.fill(COLORS.ink); p.textAlign(p.CENTER, p.CENTER); p.textSize(TEXT.small); p.text('Space 열기', m.x, m.y + 1);
  }

  function drawMark(cam) { // 아직 멀 때: 문 위에 깜빡이는 ! 표시
    const bx = D.x + D.w / 2 - cam - 7, by = D.y - 26 + Math.round(Math.sin(clock * 4) * 2);
    p.noStroke(); p.fill(COLORS.outline); p.rect(bx - 1, by - 1, 16, 16);
    p.fill(COLORS.paper); p.rect(bx, by, 14, 14);
    p.fill(COLORS.ink); p.textAlign(p.CENTER, p.CENTER); p.textSize(TEXT.body); p.text('!', bx + 7, by + 7);
  }

  return {
    start() {
      ({ x, y } = T.start); direction = 'right'; talk = null; near = false; opening = null; clock = 0; disposed = false;
      world = paintWorld(p); dark = p.createGraphics(161, 90); dark.pixelDensity(1);
      say(data.opening);
      publish();
    },
    update(dt, input) {
      if (disposed) return;
      clock += dt;
      if (opening) { // 문 열림 → 기니가 문 안으로 → 화면 닫힘 → 다음 장면
        opening.t += dt;
        if (opening.t > .6) { y = Math.max(D.y + D.h - 10, y - 50 * dt); x += (D.stand.x - x) * Math.min(1, dt * 6); direction = 'up'; }
        publish();
        if (opening.t >= 1.6 && !opening.done) { opening.done = true; onFinish({ success: true, score: 1, reason: '' }); }
        return;
      }
      for (const command of input.commands ?? []) {
        if (command !== 'act') continue;
        if (talk) {
          talk.i++;
          if (talk.i >= talk.lines.length) { const then = talk.then; talk = null; then?.(); if (opening) break; }
        } else if (near) say(data.door, () => { opening = { t: 0, done: false }; });
      }
      if (!talk && !opening) {
        const length = Math.hypot(input.x, input.y) || 1;
        const nx = x + input.x / length * T.speed * dt, ny = y + input.y / length * T.speed * dt;
        if (canStand(nx, y)) x = nx;
        if (canStand(x, ny)) y = ny;
        if (input.x) direction = input.x < 0 ? 'left' : 'right';
        if (input.y) direction = input.y < 0 ? 'up' : 'down';
      }
      near = !talk && !opening && nearDoor();
      publish();
    },
    draw() {
      const cam = camera();
      p.background(COLORS.void); p.noSmooth();
      p.image(world, -cam, 0, T.width, T.height);
      drawDoor(cam);
      drawGuinea(p, x - cam, y, direction);
      drawDark(cam);
      if (!talk && !opening) near ? drawPrompt(cam) : drawMark(cam);
      drawGauge(p, { x: 16, y: 48, w: 170, label: '포만도', value: satiety / 100, color: SATIETY_COLOR });
      const fadeIn = Math.max(0, 1 - clock / .4), fadeOut = opening ? Math.max(0, Math.min(1, (opening.t - 1.1) / .5)) : 0, f = Math.max(fadeIn, fadeOut);
      if (f > 0) { p.noStroke(); p.fill(`rgba(8,10,13,${f.toFixed(3)})`); p.rect(0, 0, 640, 360); }
    },
    dispose() { disposed = true; talk = null; world?.remove?.(); dark?.remove?.(); world = dark = null; },
  };
}
