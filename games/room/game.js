import { drawGuinea } from '../../app/draw.js';
import { COLORS, TEXT } from '../../app/game-theme.js';
import { lookAt } from '../../story/looks.js';
import { sound } from '../../app/sound.js';

const SPOT_SOUND = { phone: 'phone-open', bowl: 'bowl-empty', door: 'door-open' }; // 살펴보기 소리 뒤에 이어서

// 기니 방: 현재 목표를 하나씩 따라 거울 → 휴대폰 → 밥그릇 → 문 순서로 확인합니다.
// 코드 좌표 640×360(화면 960×540), 위쪽 48(화면 72)px는 공통 HUD 자리입니다.
export const ROOM = {
  walk: { x: 32, y: 116, w: 576, h: 220 },
  start: { x: 190, y: 220 },
  reach: 42,
  solids: [
    { x: 42, y: 210, w: 130, h: 116 }, // 침대
    { x: 180, y: 258, w: 40, h: 52 },  // 협탁
    { x: 474, y: 228, w: 94, h: 64 },  // 낮은 수납장
  ],
  spots: {
    mirror: { x: 190, y: 138, mark: { x: 190, y: 104 }, glow: { x: 158, y: 106, w: 64, h: 62 } },
    phone:  { x: 258, y: 270, mark: { x: 258, y: 242 }, glow: { x: 245, y: 250, w: 26, h: 40 } },
    bowl:   { x: 430, y: 286, mark: { x: 430, y: 258 }, glow: { x: 410, y: 272, w: 42, h: 26 } },
    door:   { x: 558, y: 138, mark: { x: 558, y: 102 }, glow: { x: 530, y: 104, w: 56, h: 66 } },
  },
};

export function createRoomScene({ p, onFinish, report, step, assets = {} }) {
  const R = ROOM, data = step ?? {};
  const spotLines = data.spots ?? {};
  const sequence = data.sequence ?? data.required ?? ['mirror', 'phone', 'bowl'];
  const objectives = data.objectives ?? {};
  let x, y, direction, seen, talk, near, done, disposed;

  const say = (group, then) => {
    const lines = Array.isArray(group) ? group : group?.lines;
    talk = lines?.length
      ? { lines, i: 0, then, mode: group?.closeup ? 'closeup' : 'talk', look: group?.look }
      : null;
    if (!talk) then?.();
  };

  const currentTarget = () => sequence.find((id) => !seen.has(id)) ?? 'door';

  const blocked = (nx, ny) => {
    const box = { x: nx - 13, y: ny - 2, w: 26, h: 12 }, w = R.walk;
    if (box.x < w.x || box.y < w.y || box.x + box.w > w.x + w.w || box.y + box.h > w.y + w.h) return true;
    return R.solids.some((s) => box.x < s.x + s.w && box.x + box.w > s.x && box.y < s.y + s.h && box.y + box.h > s.y);
  };

  const nearest = () => {
    const id = currentTarget();
    const spot = R.spots[id];
    return Math.hypot(spot.x - x, spot.y - y) < R.reach ? id : null;
  };

  function interact(id) {
    if (id !== currentTarget()) return;
    sound.play('interact');
    if (SPOT_SOUND[id]) sound.play(SPOT_SOUND[id], { delay: .12 });
    if (id === 'door') {
      return say(spotLines.door, () => {
        done = true;
        onFinish({ success: true, score: sequence.length, reason: '' });
      });
    }
    say(spotLines[id], () => seen.add(id));
  }

  function publish() {
    const target = currentTarget();
    const line = talk?.lines[talk.i];
    const complete = sequence.filter((id) => seen.has(id)).length;
    const fallback = {
      mirror: '거울을 확인해보자',
      phone: '휴대폰을 확인해보자',
      bowl: '방을 조금 더 살펴보자',
      door: '문으로 나가자',
    };
    report({
      label: '할 일',
      value: objectives[target] ?? fallback[target] ?? '방을 둘러보자',
      seconds: 0,
      progress: complete / sequence.length,
      talk: line ? {
        speaker: line.speaker,
        text: line.text,
        aside: line.aside,
        index: talk.i,
        total: talk.lines.length,
        mode: talk.mode,
        look: lookAt(talk.lines, talk.i, talk.look),
      } : null,
    });
  }

  function rect(a, b, w, h, c) { p.fill(c); p.rect(a, b, w, h); }

  function drawFallbackBackground() {
    p.background(COLORS.void); p.noStroke();
    rect(16, 48, 608, 70, '#4a3f5c');
    for (let xx = 24; xx < 624; xx += 24) rect(xx, 48, 2, 70, '#55496a');
    rect(16, 116, 608, 228, '#8a6a4f');
    for (let yy = 132; yy < 344; yy += 16) rect(16, yy, 608, 1, '#7a5c44');
    rect(42, 210, 130, 116, '#3e4a73');
    rect(50, 218, 114, 30, '#e9e2d0');
    rect(50, 252, 114, 66, '#7f93c7');
    rect(232, 208, 160, 88, '#a2465a');
    rect(240, 216, 144, 72, '#c96a7b');
    rect(474, 228, 94, 64, '#72503a');
    rect(48, 62, 86, 54, '#35557d');
    rect(392, 66, 92, 48, '#b88454');
  }

  function drawInteractiveObjects() {
    p.noStroke();
    // 거울 + 슈퍼스타 포스터
    rect(166, 108, 48, 60, '#17161b'); rect(170, 112, 40, 52, '#c9a96e'); rect(174, 116, 32, 44, '#9fc3d6');
    rect(220, 110, 48, 58, '#17161b'); rect(224, 114, 40, 50, '#e8bc6c');
    drawGuinea(p, 244, 140, 'down', 26);
    // 휴대폰
    rect(250, 254, 16, 26, '#17161b'); rect(253, 257, 10, 20, '#7fd0e6');
    // 빈 밥그릇
    rect(412, 280, 38, 16, '#17161b'); rect(416, 282, 30, 10, '#c0c7cf'); rect(420, 283, 22, 4, '#6b7480');
    // 문
    rect(532, 108, 52, 64, '#17161b'); rect(538, 114, 40, 58, '#86603f'); rect(570, 142, 4, 4, '#e8bc6c');
  }

  function drawTarget(id) {
    const g = R.spots[id].glow;
    p.noStroke(); p.fill(COLORS.gold);
    p.rect(g.x, g.y, g.w, 2); p.rect(g.x, g.y + g.h - 2, g.w, 2);
    p.rect(g.x, g.y, 2, g.h); p.rect(g.x + g.w - 2, g.y, 2, g.h);

    const m = R.spots[id].mark, bx = m.x - 7, by = m.y - 2;
    p.fill(COLORS.outline); p.rect(bx - 1, by - 1, 16, 16);
    p.fill(COLORS.paper); p.rect(bx, by, 14, 14);
    p.fill(COLORS.ink); p.textAlign(p.CENTER, p.CENTER); p.textSize(TEXT.body); p.text('!', m.x, by + 7);
  }

  return {
    start() {
      ({ x, y } = R.start);
      direction = 'up'; seen = new Set(); near = null; done = false; disposed = false;
      say(data.opening, () => say(data.guide));
      publish();
    },
    update(dt, input) {
      if (disposed || done) return;
      for (const command of input.commands ?? []) {
        if (command !== 'act') continue;
        if (talk) {
          talk.i++;
          if (talk.i >= talk.lines.length) {
            const then = talk.then; talk = null; then?.();
            if (done) return;
          }
        } else if (near) interact(near);
      }
      if (!talk) {
        const length = Math.hypot(input.x, input.y) || 1;
        const nx = x + input.x / length * 120 * dt, ny = y + input.y / length * 120 * dt;
        if (!blocked(nx, y)) x = nx;
        if (!blocked(x, ny)) y = ny;
        if (input.x) direction = input.x < 0 ? 'left' : 'right';
        if (input.y) direction = input.y < 0 ? 'up' : 'down';
      }
      near = talk ? null : nearest();
      publish();
    },
    draw() {
      if (assets.room) p.image(assets.room, 0, 0, 640, 360);
      else drawFallbackBackground();
      drawInteractiveObjects();
      drawGuinea(p, x, y, direction);
      if (!talk && !done) drawTarget(currentTarget());
    },
    dispose() { disposed = true; talk = null; },
  };
}
