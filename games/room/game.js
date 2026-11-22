import { drawGuinea } from '../../app/draw.js';
import { COLORS, TEXT } from '../../app/game-theme.js';
import { lookAt } from '../../story/looks.js';

// 기니 방: 조감도로 돌아다니다 물건 앞에서 Space(말하기)를 누르면 대사가 나옵니다.
// 대사 문구는 story/script.js의 room 단계에서 고칩니다. 그림은 코드로 그린 임시 그림입니다.
// 코드 좌표 640×360(화면 960×540), 위쪽 48(화면 72)px는 공통 상단 표시 자리. 기니는 코드 32 = 화면 48. 규칙: docs/design/화면_디자인_규칙.md
export const ROOM = {
  wall: { x: 16, y: 48, w: 608, h: 56 },
  floor: { x: 16, y: 104, w: 608, h: 240 },
  walk: { x: 32, y: 116, w: 576, h: 220 },   // 기니 발 상자가 움직일 수 있는 범위
  start: { x: 320, y: 214 },
  reach: 40,                                  // 이 거리 안이면 상호작용
  solids: [
    { x: 40, y: 220, w: 96, h: 110 },   // 침대
    { x: 448, y: 294, w: 32, h: 18 },   // 밥그릇
  ],
  spots: {
    mirror: { x: 136, y: 128, mark: { x: 136, y: 50 } },
    phone: { x: 166, y: 262, mark: { x: 102, y: 224 } },
    bowl: { x: 464, y: 280, mark: { x: 464, y: 276 } },
    door: { x: 544, y: 128, mark: { x: 544, y: 50 } },
  },
};

export function createRoomScene({ p, onFinish, report, step }) {
  const R = ROOM, data = step ?? {};
  const spotLines = data.spots ?? {}, sequence = data.sequence ?? data.required ?? ['mirror', 'phone', 'bowl'], objectives = data.objectives ?? {};
  let x, y, direction, seen, talk, near, clock, done, disposed;
  // 대사 묶음: 배열이면 이동 화면 대화창, { closeup: true, lines }이면 확대 일러스트 대사(대사 화면과 같은 연출)
  const say = (group, then) => {
    const lines = Array.isArray(group) ? group : group?.lines;
    talk = lines?.length ? { lines, i: 0, then, mode: group?.closeup ? 'closeup' : 'talk', look: group?.look } : null; if (!talk) then?.();
  };
  const currentTarget = () => sequence.find((id) => !seen.has(id)) ?? 'door';
  const blocked = (nx, ny) => {
    const box = { x: nx - 13, y: ny - 2, w: 26, h: 12 }, w = R.walk; // 그림 몸통 아래쪽(발) 기준(기니 32 = 화면 48)
    if (box.x < w.x || box.y < w.y || box.x + box.w > w.x + w.w || box.y + box.h > w.y + w.h) return true;
    return R.solids.some((s) => box.x < s.x + s.w && box.x + box.w > s.x && box.y < s.y + s.h && box.y + box.h > s.y);
  };
  const nearest = () => {
    const id = currentTarget(), s = R.spots[id];
    return Math.hypot(s.x - x, s.y - y) < R.reach ? id : null;
  };
  function interact(id) {
    if (id !== currentTarget()) return;
    if (id === 'door') {
      return say(spotLines.door, () => { done = true; onFinish({ success: true, score: sequence.length, reason: '' }); });
    }
    say(spotLines[id], () => seen.add(id));
  }
  function publish() {
    const target = currentTarget();
    const complete = sequence.filter((id) => seen.has(id)).length;
    const fallback = { mirror: '거울을 확인해보자', phone: '휴대폰을 확인해보자', bowl: '방을 조금 더 살펴보자', door: '문으로 나가자' };
    const line = talk?.lines[talk.i];
    report({ label: '할 일', value: objectives[target] ?? fallback[target] ?? '방을 둘러보자',
      seconds: 0, progress: complete / sequence.length,
      talk: line ? { speaker: line.speaker, text: line.text, aside: line.aside, index: talk.i, total: talk.lines.length, mode: talk.mode, look: lookAt(talk.lines, talk.i, talk.look) } : null }); // look: 그림 구성(story/looks.js)
  }
  function drawRoom() {
    const r = (a, b, w, h, c) => { p.fill(c); p.rect(a, b, w, h); };
    p.background(COLORS.void); p.noStroke();
    const { wall, floor } = R;
    r(wall.x, wall.y, wall.w, wall.h, '#4a3f5c');
    for (let xx = wall.x; xx < wall.x + wall.w; xx += 24) r(xx, wall.y, 2, wall.h, '#55496a');
    r(wall.x, wall.y + wall.h - 4, wall.w, 4, '#2b2236');
    r(floor.x, floor.y, floor.w, floor.h, '#8a6a4f');
    for (let yy = floor.y + 16; yy < floor.y + floor.h; yy += 16) r(floor.x, yy, floor.w, 1, '#7a5c44');
    r(240, 180, 160, 96, '#c96a7b'); r(244, 184, 152, 88, '#a2465a');
    // 거울과 슈퍼스타 포스터(벽)
    r(116, 56, 40, 44, '#c9a96e'); r(120, 60, 32, 36, '#9fc3d6'); r(124, 64, 6, 12, '#d8edf5');
    r(168, 58, 44, 38, '#e8bc6c'); r(171, 61, 38, 32, '#5a3f6e');
    drawGuinea(p, 190, 79, 'down', 26);
    // 문(벽)
    r(520, 52, 48, 52, '#6b4a33'); r(524, 56, 40, 48, '#86603f'); r(556, 78, 4, 4, '#e8bc6c');
    // 침대와 휴대폰
    r(40, 220, 96, 110, '#3e4a73'); r(46, 226, 84, 26, '#e9e2d0'); r(40, 262, 96, 68, '#7f93c7'); r(40, 262, 96, 4, '#a3b3dc');
    r(96, 244, 12, 18, '#1c2230'); r(98, 246, 8, 12, '#7fd0e6');
    // 빈 밥그릇
    r(448, 296, 32, 14, '#c0c7cf'); r(452, 296, 24, 4, '#6b7480'); r(450, 308, 28, 2, '#8d959e');
  }
  function drawMark(id) {
    const m = R.spots[id].mark, bx = m.x - 7, by = m.y - 2;
    p.noStroke(); p.fill(COLORS.outline); p.rect(bx - 1, by - 1, 16, 16);
    p.fill(COLORS.paper); p.rect(bx, by, 14, 14);
    p.fill(COLORS.ink); p.textAlign(p.CENTER, p.CENTER); p.textSize(TEXT.body); p.text('!', m.x, by + 7);
  }
  return {
    start() {
      ({ x, y } = R.start); direction = 'down'; seen = new Set(); near = null; clock = 0; done = false; disposed = false;
      say(data.opening, () => say(data.guide)); publish(); // 확대 대사로 깨어남 → 조작 안내 → 자유 이동
    },
    update(dt, input) {
      if (disposed || done) return;
      clock += dt;
      for (const command of input.commands ?? []) {
        if (command !== 'act') continue;
        if (talk) {
          talk.i++;
          if (talk.i >= talk.lines.length) { const then = talk.then; talk = null; then?.(); if (done) return; }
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
      drawRoom();
      drawGuinea(p, x, y, direction);
      if (!talk && !done) drawMark(currentTarget());
    },
    dispose() { disposed = true; talk = null; },
  };
}
