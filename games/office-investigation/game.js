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
    bookcase: { x: 492, y: 160, mark: { x: 492, y: 74 } },
    safe: { x: 492, y: 158, mark: { x: 492, y: 92 } },
    settlement: { x: 436, y: 194, mark: { x: 436, y: 160 } },
    management: { x: 472, y: 194, mark: { x: 472, y: 160 } },
    contract: { x: 508, y: 194, mark: { x: 508, y: 160 } },
    diary: { x: 196, y: 246, mark: { x: 196, y: 174 } },
    car: { x: 556, y: 154, mark: { x: 556, y: 58 } },
  },
};

// 그림 자리 [x, y, w, h]. w·h = 그림 크기 × 2/3. 그림이 없으면 같은 자리에 코드 색 상자를 그립니다.
const PROPS = {
  desk: [170, 168, 96, 64], note: [238, 208, 16, 11], diary: [174, 175, 32, 27],
  trophy: [296, 79, 32, 32], shelf: [446, 66, 46, 80], shelf2: [492, 66, 46, 80], safe: [468, 90, 48, 48],
  carPhoto: [536, 58, 40, 27], sofa: [30, 270, 58, 31],
  calendar: [578, 66, 32, 48], plantL: [22, 106, 20, 38], plantR: [590, 112, 20, 38],
};
const DOCS = [['settlement', 420, '#9acb73'], ['management', 456, '#d9534f'], ['contract', 492, '#3d5a78']]; // 금고 앞 바닥 서류 3묶음(색 = 구분 띠)
const SHELF_SLIDE = 104;
const TIME_LIMIT = 180;
const DIARY_ENTRIES = [
  { date: '2026/01/30', lines: ['요즘은 소속사 운영이 참 힘들다...', '어떤 수를 써서라도 난 부자가 될 거야'] },
  { date: '2026/04/14', lines: ['스타성 있는 기니피그 한 마리를 발견했다', '지능이 그렇게 높은 것 같지도 않고..', '얘를 잘만 키우면 떼돈을 벌 것 같다'] },
  { date: '2026/05/31', lines: ['기니를 초고속으로 데뷔시켰다', '미디어 반응은 꽤 나쁘지 않다', '역시 내 안목이란,,'] },
  { date: '2026/11/07', lines: ['어느새 기니 광고비로만 수십억이 통장에 꽂힌다', '내 드림카였던 람보르기니도 한 대 뽑았다', '우하하'] },
  { date: '2026/12/08', lines: ['누가 내 금고를 털어가는 악몽을 꿨다', '깨자마자 얼마나 식겁했는지...', '불법 침입이 감지되면 3분 안에 보안업체가 출동하도록 해야겠다'] },
  { date: '2026/12/17', lines: ['얘는 아직도 정산이 이상한지 잘 모르는 것 같다 ㅋㅋ', '바보기니 ㅋ'] },
];
const FALLBACK = {
  desk: '#6d4937', deskOpen: '#6d4937', note: '#fff0d2', diary: '#8b2f2f', trophy: '#ffd23f', shelf: '#6c3e35',
  safe: '#3d5a78', safeOpen: '#263a50', carPhoto: '#d9534f',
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
    { x: 446, y: 128, w: 46, h: 18, shelf: true }, // 책장 왼쪽
    { x: 492, y: 128, w: 46, h: 18, shelf: true }, // 책장 오른쪽
    { x: 22, y: 134, w: 20, h: 10 }, // 화분(왼쪽)
    { x: 590, y: 138, w: 20, h: 12 }, // 화분(오른쪽)
  ];
  let x, y, direction, seen, talk, near, done, disposed, clock = 0;
  const motion = createGuineaMotion();
  let shelfOffset = 0, shelfMoving = false, safeOpen = false, keypadOpen = false, memoOpen = false, diaryOpen = false;
  let keypadIndex = 0, keypadDelay = 0, codeInput = '', diaryPage = 0, diaryRead = false;

  const say = (group, then) => {
    const lines = Array.isArray(group) ? group : group?.lines;
    talk = lines?.length ? { lines, i: 0, then } : null;
    if (!talk) then?.();
  };

  const clueCount = () => O.clues.filter((id) => seen.has(id)).length;
  const targets = () => {
    if (!seen.has('memo')) return ['memo'];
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

  // 이미 확인해서 느낌표가 사라진 것도 가까이 가서 Space를 누르면 다시 볼 수 있음(서류는 집어 가서 제외)
  const REVISIT = ['memo', 'calendar', 'trophy', 'diary', 'car'];
  const revisitable = () => REVISIT.filter((id) => seen.has(id));
  // 느낌표가 있는 것과 다시 보기 가능한 것 중 가장 가까운 것(바로 앞에 있는 물건이 열림)
  const nearest = () => [...new Set([...targets(), ...revisitable()])].map((id) => ({
    id,
    distance: Math.hypot(O.spots[id].x - x, O.spots[id].y - y),
  })).filter(({ distance }) => distance < O.reach).sort((a, b) => a.distance - b.distance)[0]?.id ?? null;

  // 증거를 확인했다고 표시하고, 모든 증거를 다 봤으면 마무리 대사 → 성공(어느 것을 마지막에 봐도 끝남)
  const addSeen = (id) => {
    seen.add(id);
    if (!done && O.required.every((required) => seen.has(required))) say(step.complete, finish);
  };
  const finish = () => {
    done = true;
    sound.play('game-clear');
    onFinish({ success: true, score: seen.size });
  };

  function interact(id) {
    if (!targets().includes(id) && !revisitable().includes(id)) return;
    motion.interact();
    if (id === 'memo') {
      sound.play('interact');
      seen.add(id);
      memoOpen = true;
    } else if (id === 'calendar' || id === 'trophy') {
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
    } else if (id === 'diary') {
      sound.play('interact'); // 마지막(6쪽)까지 넘겨 봐야 확인한 것으로 침(그 전에는 느낌표가 남음)
      diaryPage = 0;
      diaryOpen = true;
    } else if (id === 'car') {
      sound.play('interact');
      say(spotLines[id], () => addSeen(id));
    } else {
      sound.play('interact');
      say(spotLines[id], () => addSeen(id));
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
      seconds: Math.max(0, TIME_LIMIT - clock),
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
        pic('diary', PROPS.diary);
        if (memoFound) pic('note', PROPS.note);
      }],
      [146, () => {
        pic('shelf', PROPS.shelf, -shelfOffset);
        pic('shelf', PROPS.shelf2, -shelfOffset);
      }],
      [144, () => pic('plant', PROPS.plantL)],
      [150, () => pic('plant', PROPS.plantR)],
      [301, () => pic('sofa', PROPS.sofa)],
      [y + 10, () => drawGuinea(p, x, y, direction, 32, motion.pose)],
    ];
    layers.sort((a, b) => a[0] - b[0]).forEach(([, paint]) => paint());
    if (shelfOffset >= SHELF_SLIDE) pic(safeOpen ? 'safeOpen' : 'safe', PROPS.safe);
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

  function drawMemo() {
    p.fill(8, 10, 13, 205);
    p.rect(0, 0, 640, 360);
    rect(120, 36, 400, 266, '#fffdf5');
    p.stroke('#b7a98f');
    p.noFill();
    p.rect(120, 36, 400, 266);
    p.noStroke();

    p.fill('#33251a');
    p.textAlign(p.CENTER, p.CENTER);
    p.textSize(21);
    p.text('서랍 속 메모', 320, 88);
    const memoGroup = spotLines.memo;
    const memoLine = Array.isArray(memoGroup) ? memoGroup[0] : memoGroup?.lines?.[0];
    p.textSize(18);
    p.text(
      memoLine?.text ?? '금고 비밀번호는 기니의 데뷔일 네 자리다. 달력과 트로피에서 날짜를 찾아라.',
      160, 126, 320, 100,
    );
    p.textSize(12);
    p.text('Space를 눌러 닫기', 320, 270);
  }

  function drawDiary() {
    p.fill(8, 10, 13, 205);
    p.rect(0, 0, 640, 360);
    rect(88, 20, 464, 330, '#fffdf5');
    p.stroke('#b7a98f');
    p.noFill();
    p.rect(88, 20, 464, 330);
    p.noStroke();

    const entry = DIARY_ENTRIES[diaryPage];
    p.fill('#33251a');
    p.textAlign(p.CENTER, p.CENTER);
    p.textSize(20);
    p.text(entry.date, 320, 82);
    p.stroke('#d5c7ac');
    p.line(128, 112, 512, 112);
    p.noStroke();
    p.textAlign(p.CENTER, p.CENTER);
    p.textSize(14);
    entry.lines.forEach((line, index) => {
      const lineY = 140 + index * 40;
      p.text(line, 120, lineY, 400, 44);
    });

    p.fill(diaryPage > 0 ? '#9a5d36' : '#c9c4b8');
    p.triangle(132, 285, 154, 270, 154, 300);
    p.fill(diaryPage < DIARY_ENTRIES.length - 1 ? '#9a5d36' : '#c9c4b8');
    p.triangle(508, 285, 486, 270, 486, 300);
    p.fill('#6c6255');
    p.textSize(11);
    p.text(`${diaryPage + 1} / ${DIARY_ENTRIES.length}`, 320, 318);
    p.textSize(11);
    p.text('Space를 눌러 닫기', 320, 338);
  }

  function drawEmergencyLight() {
    if (TIME_LIMIT - clock > 10 || Math.floor(clock * 2) % 2 !== 0) return;
    p.noStroke();
    p.fill(255, 0, 0, 80);
    p.rect(0, 0, 640, 360);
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
      shelfMoving = safeOpen = keypadOpen = memoOpen = diaryOpen = false;
      keypadIndex = keypadDelay = 0;
      codeInput = '';
      diaryPage = 0;
      diaryRead = false;
      say(step.opening, () => say(step.guide));
      publish();
    },
    update(dt, input = {}) {
      if (disposed || done) return;
      clock += Number.isFinite(dt) ? Math.max(0, dt) : 0;
      if (clock >= TIME_LIMIT) {
        clock = TIME_LIMIT;
        publish();
        done = true;
        onFinish({ success: false, score: 0, reason: '보안업체가 출동했어요!' });
        return;
      }
      if (shelfMoving) {
        shelfOffset = Math.min(SHELF_SLIDE, shelfOffset + 100 * dt);
        if (shelfOffset >= SHELF_SLIDE) shelfMoving = false;
      }
      for (const command of input.commands ?? []) {
        if (diaryOpen) {
          if (command === 'left') diaryPage = Math.max(0, diaryPage - 1);
          else if (command === 'right') diaryPage = Math.min(DIARY_ENTRIES.length - 1, diaryPage + 1);
          else if (command === 'act') {
            diaryOpen = false;
            sound.play('interact');
            if (diaryRead && !seen.has('diary')) addSeen('diary'); // 6쪽까지 읽고 닫으면 확인 완료
            if (done) return;
          }
          if (diaryPage === DIARY_ENTRIES.length - 1) diaryRead = true;
        } else if (command === 'act' && memoOpen) {
          memoOpen = false;
          sound.play('interact');
        } else if (command === 'act' && talk) {
          talk.i++;
          if (talk.i >= talk.lines.length) {
            const then = talk.then;
            talk = null;
            then?.();
            if (done) return;
          }
        } else if (command === 'act' && keypadOpen) pressKeypad();
        else if (command === 'act' && near) interact(near);
      }
      if (!talk && keypadOpen) {
        keypadDelay -= dt;
        if ((input.x || input.y) && keypadDelay <= 0) {
          moveKeypad(input.x ?? 0, input.y ?? 0);
          keypadDelay = .18;
        }
      }
      let moved = false;
      if (!talk && !keypadOpen && !memoOpen && !diaryOpen) {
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
      near = talk || keypadOpen || memoOpen || diaryOpen ? null : nearest();
      if (near && targets().includes(near)) sound.play('target-near'); // 다시 보기만 가능한 것에서는 알림음 없음
      publish();
    },
    draw() {
      drawRoom();
      drawWall();
      drawFloor();
      drawClueSummary();
      if (!talk && !keypadOpen && !memoOpen && !diaryOpen) {
        targets().forEach((id) => {
          const mark = O.spots[id].mark;
          drawBang(p, mark.x, mark.y, clock);
        });
      }
      if (keypadOpen) drawKeypad();
      if (memoOpen) drawMemo();
      if (diaryOpen) drawDiary();
      drawEmergencyLight();
    },
    dispose() { disposed = true; talk = null; },
  };
}
