import { drawBang, drawGuinea } from '../../app/draw.js';
import { COLORS, TEXT } from '../../app/game-theme.js';
import { sound } from '../../app/sound.js';

export const OFFICE_INVESTIGATION = {
  walk: { x: 34, y: 58, w: 572, h: 292 },
  start: { x: 315, y: 310 },
  reach: 42,
  clues: ['memo', 'calendar', 'trophy'],
  required: ['memo', 'calendar', 'trophy', 'bookcase', 'safe', 'settlement', 'management', 'contract', 'diary', 'car'],
  spots: {
    memo: { x: 154, y: 192, mark: { x: 154, y: 174 } },
    calendar: { x: 325, y: 112, mark: { x: 325, y: 76 } },
    trophy: { x: 430, y: 196, mark: { x: 430, y: 176 } },
    bookcase: { x: 500, y: 196, mark: { x: 500, y: 170 } },
    safe: { x: 462, y: 205, mark: { x: 462, y: 185 } },
    settlement: { x: 438, y: 268, mark: { x: 438, y: 246 } },
    management: { x: 500, y: 268, mark: { x: 500, y: 246 } },
    contract: { x: 562, y: 268, mark: { x: 562, y: 246 } },
    diary: { x: 210, y: 192, mark: { x: 210, y: 170 } },
    car: { x: 365, y: 116, mark: { x: 365, y: 86 } },
  },
};

const CODE = '1004';
const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'];

export function createOfficeInvestigation({ p, onFinish, report, step = {} }) {
  const O = OFFICE_INVESTIGATION;
  const spotLines = step.spots ?? {};
  const solids = [
    { x: 96, y: 108, w: 132, h: 66 },
    { x: 252, y: 103, w: 56, h: 52 },
    { x: 442, y: 94, w: 104, h: 88 },
  ];
  let x, y, direction, seen, talk, near, done, disposed, clock = 0;
  let shelfOffset = 0, shelfMoving = false, safeOpen = false, keypadOpen = false;
  let keypadIndex = 0, keypadDelay = 0, codeInput = '';

  const say = (group, then) => {
    const lines = Array.isArray(group) ? group : group?.lines;
    talk = lines?.length ? { lines, i: 0, then } : null;
    if (!talk) then?.();
  };

  const clueCount = () => O.clues.filter((id) => seen.has(id)).length;
  const targets = () => {
    const available = O.clues.filter((id) => !seen.has(id));
    if (seen.has('memo') && seen.has('calendar') && seen.has('trophy')) {
      if (!seen.has('bookcase')) available.push('bookcase');
      else if (!safeOpen && shelfOffset >= 58) available.push('safe');
      else available.push(...['settlement', 'management', 'contract'].filter((id) => !seen.has(id)));
    }
    if (!seen.has('diary')) available.push('diary');
    if (!seen.has('car')) available.push('car');
    return available;
  };

  const blocked = (nx, ny) => {
    const box = { x: nx - 10, y: ny - 4, w: 20, h: 10 }, w = O.walk;
    if (box.x < w.x || box.y < w.y || box.x + box.w > w.x + w.w || box.y + box.h > w.y + w.h) return true;
    return solids.some((solid, i) => {
      const offset = i === 2 ? shelfOffset : 0;
      return box.x < solid.x + offset + solid.w && box.x + box.w > solid.x + offset
        && box.y < solid.y + solid.h && box.y + box.h > solid.y;
    });
  };

  const nearest = () => targets().map((id) => ({
    id,
    distance: Math.hypot(O.spots[id].x - x, O.spots[id].y - y),
  })).filter(({ distance }) => distance < O.reach).sort((a, b) => a.distance - b.distance)[0]?.id ?? null;

  const addSeen = (id) => seen.add(id);
  const finish = () => {
    done = true;
    sound.play('game-clear');
    onFinish({ success: true, score: seen.size });
  };

  function interact(id) {
    if (!targets().includes(id)) return;
    if (id === 'memo' || id === 'calendar' || id === 'trophy') {
      sound.play('interact');
      say(spotLines[id], () => addSeen(id));
    } else if (id === 'bookcase') {
      sound.play('interact');
      say(spotLines.bookcase, () => {
        seen.add(id);
        shelfMoving = true;
        sound.play('door-open');
      });
    } else if (id === 'safe') {
      sound.play('interact');
      keypadOpen = true;
      keypadIndex = 0;
      codeInput = '';
      say(spotLines.safe, () => {});
    } else if (id === 'diary' || id === 'car') {
      sound.play('interact');
      say(spotLines[id], () => addSeen(id));
    } else {
      sound.play('interact');
      say(spotLines[id], () => {
        addSeen(id);
        if (O.required.every((required) => seen.has(required))) {
          say(step.complete, finish);
        }
      });
    }
  }

  function moveKeypad(dx, dy) {
    if (Math.abs(dx) >= Math.abs(dy) && dx) {
      const col = keypadIndex % 3;
      if (dx > 0 && col < 2) keypadIndex++;
      if (dx < 0 && col > 0) keypadIndex--;
    } else if (dy) {
      const row = Math.floor(keypadIndex / 3);
      if (dy > 0 && row < 3) keypadIndex += 3;
      if (dy < 0 && row > 0) keypadIndex -= 3;
    }
  }

  function pressKeypad() {
    const value = KEYPAD[keypadIndex];
    if (value === '⌫') codeInput = codeInput.slice(0, -1);
    else if (value === 'OK') {
      if (codeInput === CODE) {
        keypadOpen = false;
        safeOpen = true;
        seen.add('safe');
        sound.play('door-open');
        say(spotLines.safeOpened);
      } else {
        codeInput = '';
        sound.play('key-wrong');
        say(spotLines.safeWrong);
      }
    } else if (codeInput.length < 4) {
      codeInput += value;
      sound.play('key-correct');
    }
  }

  function publish() {
    const clueProgress = clueCount() / O.clues.length;
    const objective = clueProgress < 1 ? '서랍 메모·달력·트로피를 조사해 단서를 모으자'
      : !seen.has('bookcase') ? '책장에 숨겨진 장치가 있는지 확인하자'
        : !safeOpen ? '금고 비밀번호를 추리해 입력하자'
          : '사장실의 증거를 모두 확인하자';
    const line = talk?.lines[talk.i];
    report({
      label: '조사',
      value: objective,
      seconds: 0,
      progress: seen.size / O.required.length,
      talk: line ? {
        speaker: line.speaker,
        text: line.text,
        aside: line.aside,
        index: talk.i,
        total: talk.lines.length,
        mode: 'talk',
      } : null,
    });
  }

  function rect(a, b, w, h, color) { p.fill(color); p.rect(a, b, w, h); }
  function text(value, tx, ty, size = TEXT.small, color = COLORS.ink, align = p.CENTER) {
    p.fill(color);
    p.textAlign(align, p.CENTER);
    p.textSize(size);
    p.text(value, tx, ty);
  }

  function drawBackground() {
    p.background(COLORS.void);
    p.noStroke();
    rect(24, 48, 592, 304, '#59433a');
    rect(34, 58, 572, 106, '#d7bd91');
    rect(34, 164, 572, 186, '#9b7958');
    for (let row = 0; row < 10; row++) rect(34, 166 + row * 18, 572, 1, '#89694d');
    rect(42, 70, 38, 56, '#88aebb');
    rect(44, 72, 34, 52, '#a9cfdb');
    rect(323, 63, 30, 43, '#fff0d2'); // calendar
    rect(327, 68, 22, 32, '#d9534f');
    text('10', 338, 79, 10, '#fff0d2');
    text('04', 338, 91, 10, '#fff0d2');
    rect(478, 66, 72, 20, '#6c3e35'); // framed car picture
    rect(485, 73, 58, 9, '#e8bc6c');
    rect(495, 74, 30, 5, '#d9534f');
    rect(499, 78, 4, 3, COLORS.outline);
    rect(519, 78, 4, 3, COLORS.outline);
    rect(96, 108, 132, 66, '#6d4937'); // desk
    rect(102, 113, 120, 55, '#b88454');
    rect(112, 121, 34, 22, '#fff0d2'); // drawer memo
    rect(116, 124, 26, 15, '#f1ddbb');
    rect(252, 103, 56, 52, '#6c3e35'); // cabinet
    rect(257, 108, 46, 42, '#b88454');
    rect(267, 121, 26, 5, '#e8bc6c');
    rect(267, 133, 26, 5, '#e8bc6c');
    rect(426, 183, 12, 12, '#e8bc6c'); // trophy at shelf front
    rect(429, 174, 6, 10, '#ffd23f');
    rect(442 + shelfOffset, 94, 104, 88, '#6c3e35'); // movable bookcase
    rect(448 + shelfOffset, 100, 92, 76, '#b88454');
    for (let i = 0; i < 4; i++) {
      rect(452 + shelfOffset + i * 22, 105, 14, 58, ['#3d5a78', '#d9534f', '#9acb73', '#e8bc6c'][i]);
    }
    if (safeOpen) {
      rect(438, 246, 42, 26, '#fff0d2'); // safe documents
      rect(442, 250, 22, 3, '#9acb73');
      rect(500, 246, 42, 26, '#fff0d2');
      rect(504, 250, 22, 3, '#d9534f');
      rect(562, 246, 42, 26, '#fff0d2');
      rect(566, 250, 22, 3, '#3d5a78');
    }
    rect(203, 181, 14, 9, '#d9534f'); // diary
    rect(366, 100, 25, 12, '#d9534f'); // toy sports car
    rect(371, 102, 13, 5, '#e8bc6c');
    rect(369, 110, 4, 3, COLORS.outline);
    rect(384, 110, 4, 3, COLORS.outline);
    rect(397, 108, 8, 3, '#e8bc6c'); // car key
    rect(397, 106, 3, 3, '#e8bc6c');
  }

  function drawSafe() {
    rect(454, 121, 42, 48, '#3d5a78');
    rect(459, 126, 32, 38, safeOpen ? '#a9cfdb' : '#263a50');
    if (!safeOpen) {
      rect(464, 134, 22, 8, '#bac1c9');
      rect(472, 146, 8, 8, '#e8bc6c');
    } else {
      rect(477, 128, 12, 31, '#e8bc6c');
    }
  }

  function drawClueSummary() {
    rect(422, 52, 194, 52, '#142237');
    p.stroke(COLORS.nightLine); p.noFill(); p.rect(422, 52, 194, 52); p.noStroke();
    text('단서', 433, 60, 10, '#fff0d2', p.LEFT);
    const clues = [
      ['memo', '메모: 데뷔일 네 자리'],
      ['calendar', '달력: 10월 4일'],
      ['trophy', '트로피: 10.04'],
    ];
    clues.forEach(([id, label], index) => {
      text(`${seen.has(id) ? '✓' : '·'} ${seen.has(id) ? label : '단서를 찾아보자'}`,
        433, 72 + index * 12, 10, seen.has(id) ? '#9acb73' : '#bac1c9', p.LEFT);
    });
  }

  function drawKeypad() {
    rect(178, 76, 284, 218, '#142237');
    p.stroke('#5b6475'); p.noFill(); p.rect(178, 76, 284, 218); p.noStroke();
    text('금고 비밀번호', 320, 95, 13, '#fff0d2');
    rect(218, 108, 204, 27, '#080a0d');
    text(`${codeInput.padEnd(4, '_').split('').join(' ')}`, 320, 121, 12, '#9acb73');
    KEYPAD.forEach((value, index) => {
      const col = index % 3, row = Math.floor(index / 3);
      const bx = 244 + col * 58, by = 146 + row * 34;
      rect(bx, by, 44, 26, index === keypadIndex ? '#e8bc6c' : '#3d5a78');
      text(value, bx + 22, by + 13, 11, index === keypadIndex ? '#17161b' : '#fff0d2');
    });
    text('방향키로 선택 · Space로 입력', 320, 284, 10, '#bac1c9');
  }

  return {
    start() {
      ({ x, y } = O.start);
      direction = 'up';
      seen = new Set();
      near = null;
      done = disposed = false;
      shelfOffset = 0;
      shelfMoving = safeOpen = keypadOpen = false;
      keypadIndex = keypadDelay = 0;
      codeInput = '';
      say(step.opening, () => say(step.guide));
      publish();
    },
    update(dt, input = {}) {
      if (disposed || done) return;
      clock += dt;
      if (shelfMoving) {
        shelfOffset = Math.min(58, shelfOffset + 100 * dt);
        if (shelfOffset >= 58) shelfMoving = false;
      }
      for (const command of input.commands ?? []) {
        if (command !== 'act') continue;
        if (talk) {
          talk.i++;
          if (talk.i >= talk.lines.length) {
            const then = talk.then;
            talk = null;
            then?.();
            if (done) return;
          }
        } else if (keypadOpen) pressKeypad();
        else if (near) interact(near);
      }
      if (!talk && keypadOpen) {
        keypadDelay -= dt;
        if ((input.x || input.y) && keypadDelay <= 0) {
          moveKeypad(input.x ?? 0, input.y ?? 0);
          keypadDelay = .18;
        }
      } else if (!talk && !keypadOpen) {
        const length = Math.hypot(input.x ?? 0, input.y ?? 0) || 1;
        const nx = x + (input.x ?? 0) / length * 110 * dt;
        const ny = y + (input.y ?? 0) / length * 110 * dt;
        if (!blocked(nx, y)) x = nx;
        if (!blocked(x, ny)) y = ny;
        if (input.x) direction = input.x < 0 ? 'left' : 'right';
        if (input.y) direction = input.y < 0 ? 'up' : 'down';
      }
      near = talk || keypadOpen ? null : nearest();
      if (near) sound.play('target-near');
      publish();
    },
    draw() {
      drawBackground();
      drawClueSummary();
      if (seen.has('bookcase') && shelfOffset >= 58) drawSafe();
      drawGuinea(p, x, y, direction);
      if (!talk && !keypadOpen) {
        targets().forEach((id) => {
          const mark = O.spots[id].mark;
          drawBang(p, mark.x, mark.y, clock);
        });
      }
      if (keypadOpen) drawKeypad();
    },
    dispose() { disposed = true; talk = null; },
  };
}
