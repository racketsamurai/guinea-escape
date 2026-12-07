import { art } from '../../app/art.js';
import { drawBang, drawGuinea, createGuineaMotion, guineaFacing } from '../../app/draw.js';
import { COLORS, TEXT } from '../../app/game-theme.js';
import { sound } from '../../app/sound.js';

// 사장실 배치(640×360 코드 좌표). 그림은 현서 그림(assets/office-investigation/, 960 기준)을 2/3로 그립니다.
// 바닥 140~318, 벽 38~140, 창문 102~334. 책장은 왼쪽으로 SHELF_SLIDE만큼 밀려 뒤의 금고가 드러납니다.
export const OFFICE_INVESTIGATION = {
  walk: { x: 14, y: 134, w: 612, h: 182 },
  start: { x: 315, y: 300 },
  lane: 256, // 책상 아래 빈 줄(테스트에서 가로로 지나다니는 길)
  reach: 42,
  clues: ['memo', 'calendar', 'trophy'],
  required: ['memo', 'calendar', 'trophy', 'bookcase', 'safe', 'settlement', 'management', 'contract', 'diary', 'car'],
  spots: {
    memo: { x: 245, y: 246, mark: { x: 245, y: 170 } },
    calendar: { x: 594, y: 162, mark: { x: 594, y: 66 } },
    trophy: { x: 312, y: 152, mark: { x: 312, y: 82 } },
    bookcase: { x: 469, y: 160, mark: { x: 469, y: 74 } },
    safe: { x: 469, y: 158, mark: { x: 469, y: 92 } },
    settlement: { x: 436, y: 194, mark: { x: 436, y: 160 } },
    management: { x: 472, y: 194, mark: { x: 472, y: 160 } },
    contract: { x: 508, y: 194, mark: { x: 508, y: 160 } },
    diary: { x: 196, y: 246, mark: { x: 196, y: 174 } },
    car: { x: 532, y: 162, mark: { x: 532, y: 58 } },
  },
};

// 그림 자리 [x, y, w, h]. w·h = 그림 크기 × 2/3. 그림이 없으면 같은 자리에 코드 색 상자를 그립니다.
const PROPS = {
  desk: [170, 168, 96, 64], note: [224, 177, 32, 21], diary: [180, 175, 32, 27],
  trophy: [296, 79, 32, 32], shelf: [446, 66, 46, 80], safe: [445, 90, 48, 48],
  carPhoto: [508, 58, 48, 32], cabinet: [516, 98, 32, 48], carKey: [522, 101, 21, 16],
  calendar: [578, 66, 32, 48], plantL: [22, 106, 20, 38], plantR: [590, 112, 20, 38], sofa: [30, 270, 58, 31],
};
const DOCS = [['settlement', 420, '#9acb73'], ['management', 456, '#d9534f'], ['contract', 492, '#3d5a78']]; // 금고 앞 바닥 서류 3묶음(색 = 구분 띠)
const SHELF_SLIDE = 58;
const FALLBACK = {
  desk: '#6d4937', deskOpen: '#6d4937', note: '#fff0d2', diary: '#8b2f2f', trophy: '#ffd23f', shelf: '#6c3e35',
  safe: '#3d5a78', safeOpen: '#263a50', carPhoto: '#d9534f', cabinet: '#6c3e35', carKey: '#e8bc6c',
  calendar: '#fff0d2', plant: '#5f8f4e', sofa: '#7a3a36', docs: '#fff0d2',
};

const CODE = '1004';
const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'];

export function createOfficeInvestigation({ p, onFinish, report, step = {} }) {
  const O = OFFICE_INVESTIGATION;
  const spotLines = step.spots ?? {};
  // 바닥에 닿는 아랫부분만 막습니다(위에서 내려다보는 시점이라 가구 윗부분 뒤로는 지나갈 수 있음).
  const solids = [
    { x: 172, y: 182, w: 92, h: 48 }, // 책상
    { x: 446, y: 128, w: 46, h: 18, shelf: true }, // 책장
    { x: 516, y: 130, w: 32, h: 16 }, // 캐비닛
    { x: 22, y: 134, w: 20, h: 10 }, // 화분(왼쪽)
    { x: 590, y: 138, w: 20, h: 12 }, // 화분(오른쪽)
    { x: 30, y: 278, w: 58, h: 22 }, // 소파
  ];
  let x, y, direction, seen, talk, near, done, disposed, clock = 0;
  const motion = createGuineaMotion();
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
      else if (!safeOpen && shelfOffset >= SHELF_SLIDE) available.push('safe');
      else available.push(...['settlement', 'management', 'contract'].filter((id) => !seen.has(id)));
    }
    if (!seen.has('diary')) available.push('diary');
    if (!seen.has('car')) available.push('car');
    return available;
  };

  const blocked = (nx, ny) => {
    const box = { x: nx - 10, y: ny - 4, w: 20, h: 10 }, w = O.walk;
    if (box.x < w.x || box.y < w.y || box.x + box.w > w.x + w.w || box.y + box.h > w.y + w.h) return true;
    return solids.some((solid) => {
      const left = solid.x - (solid.shelf ? shelfOffset : 0);
      return box.x < left + solid.w && box.x + box.w > left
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
    motion.interact();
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

  // 그림 한 장: 현서 그림이 있으면 그 그림, 없으면(테스트·불러오기 실패) 같은 자리에 색 상자.
  function pic(id, [px, py, w, h], dx = 0) {
    const image = art.office[id];
    if (image) p.image(image, px + dx, py, w, h);
    else rect(px + dx + 2, py + 2, w - 4, h - 4, FALLBACK[id] ?? COLORS.outline);
  }

  function drawRoom() {
    p.background(COLORS.void);
    p.noStroke();
    if (art.office.back) { p.image(art.office.back, 0, 0, 640, 360); return; }
    rect(0, 0, 640, 38, '#332227'); // 코드 임시 그림: 벽·창문·바닥
    rect(12, 38, 616, 102, '#431d16');
    rect(102, 46, 232, 58, '#1d3157');
    rect(12, 140, 616, 178, '#7a3a24');
    for (let row = 0; row < 10; row++) rect(12, 142 + row * 18, 616, 1, '#5e2d16');
    rect(0, 318, 640, 42, '#431d16');
  }

  // 벽에 붙은 것(뒤에 있는 것): 금고 → 달력·액자·트로피
  function drawWall() {
    if (seen.has('bookcase') || shelfOffset > 0) pic(safeOpen ? 'safeOpen' : 'safe', PROPS.safe);
    pic('carPhoto', PROPS.carPhoto);
    pic('calendar', PROPS.calendar);
    if (art.office.calendar || !art.office.back) { // 달력 날짜 표시는 코드가 그림(그림에는 글자 없음)
      rect(593, 98, 9, 7, '#d9534f');
    }
    pic('trophy', PROPS.trophy);
  }

  // 바닥에 놓인 것: 서류(바닥에 납작) → 발 위치 순서대로 가구와 기니
  function drawFloor() {
    if (safeOpen) {
      DOCS.forEach(([id, dx, color]) => {
        if (seen.has(id)) return;
        pic('docs', [dx, 160, 32, 21]);
        rect(dx + 4, 163, 10, 3, color);
      });
    }
    const memoFound = seen.has('memo');
    const layers = [
      [232, () => {
        pic(memoFound ? 'deskOpen' : 'desk', PROPS.desk);
        if (!seen.has('diary')) pic('diary', PROPS.diary);
        if (memoFound) pic('note', PROPS.note);
      }],
      [146, () => pic('shelf', PROPS.shelf, -shelfOffset)],
      [146, () => { pic('cabinet', PROPS.cabinet); pic('carKey', PROPS.carKey); }],
      [144, () => pic('plant', PROPS.plantL)],
      [150, () => pic('plant', PROPS.plantR)],
      [301, () => pic('sofa', PROPS.sofa)],
      [y + 10, () => drawGuinea(p, x, y, direction, 32, motion.pose)],
    ];
    layers.sort((a, b) => a[0] - b[0]).forEach(([, paint]) => paint());
  }

  // 위쪽 게이지와 '처음으로' 사이 빈 띠에 단서 3개
  function drawClueSummary() {
    rect(344, 3, 152, 34, '#142237');
    p.stroke(COLORS.nightLine); p.noFill(); p.rect(344, 3, 152, 34); p.noStroke();
    const clues = [
      ['memo', '메모: 데뷔일 네 자리'],
      ['calendar', '달력: 10월 4일'],
      ['trophy', '트로피: 10.04'],
    ];
    clues.forEach(([id, label], index) => {
      text(`${seen.has(id) ? '✓' : '·'} ${seen.has(id) ? label : '단서를 찾아보자'}`,
        351, 10 + index * 10, 9, seen.has(id) ? '#9acb73' : '#bac1c9', p.LEFT);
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
      motion.reset();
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
        shelfOffset = Math.min(SHELF_SLIDE, shelfOffset + 100 * dt);
        if (shelfOffset >= SHELF_SLIDE) shelfMoving = false;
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
      }
      let moved = false;
      if (!talk && !keypadOpen) {
        const length = Math.hypot(input.x ?? 0, input.y ?? 0) || 1;
        const nx = x + (input.x ?? 0) / length * 110 * dt;
        const ny = y + (input.y ?? 0) / length * 110 * dt;
        const [ox, oy] = [x, y];
        if (!blocked(nx, y)) x = nx;
        if (!blocked(x, ny)) y = ny;
        moved = x !== ox || y !== oy;
        direction = guineaFacing(input.x, input.y, direction);
      }
      motion.update(dt, moved);
      near = talk || keypadOpen ? null : nearest();
      if (near) sound.play('target-near');
      publish();
    },
    draw() {
      drawRoom();
      drawWall();
      drawFloor();
      drawClueSummary();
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
