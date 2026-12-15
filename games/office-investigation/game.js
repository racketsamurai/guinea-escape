import { art } from '../../app/art.js';
import { drawBang, drawGuinea, createGuineaMotion, guineaFacing, guineaHit } from '../../app/draw.js';
import { createAside, drawAside } from '../../app/aside-bubble.js';
import { talkKey } from '../../app/talk-keys.js';
import { COLORS, TEXT } from '../../app/game-theme.js';
import { sound } from '../../app/sound.js';

// 사장실 배치(640×360 코드 좌표). 960×540 애셋은 2/3 크기로 그립니다.
export const OFFICE_INVESTIGATION = {
  walk: { x: 14, y: 134, w: 612, h: 182 },
  start: { x: 315, y: 300 },
  lane: 300, // 가구 아래 빈 줄(테스트에서 가로로 지나다니는 길)
  reach: 42,
  clues: ['memo', 'calendar'],
  required: ['memo', 'curtain', 'safe', 'settlement', 'management', 'contract', 'diary'],
  spots: {
    memo: { x: 544, y: 300, mark: { x: 548, y: 246 } },
    calendar: { x: 516, y: 140, mark: { x: 516, y: 53 } },
    trophy: { x: 96, y: 140 },
    curtain: { x: 270, y: 154, interactionRange: 60, mark: { x: 270, y: 120 } },
    safe: { x: 244, y: 154, mark: { x: 244, y: 80 } },
    settlement: { x: 206, y: 200, interactionRange: 100, mark: { x: 206, y: 148 } },
    management: { x: 238, y: 200, interactionRange: 100, mark: { x: 238, y: 148 } },
    contract: { x: 270, y: 200, interactionRange: 100, mark: { x: 270, y: 148 } },
    diary: { x: 476, y: 300, mark: { x: 476, y: 195 } },
    car: { x: 560, y: 140, mark: { x: 560, y: 58 } },
  },
};

// 그림 자리 [x, y, w, h]. w·h는 960×540 애셋을 2/3 크기로 그립니다.
const PROPS = {
  desk: [438, 190, 144, 96],
  note: [540, 257, 16, 11], diary: [460, 207, 32, 27],
  rug: [198, 168, 210, 140],
  trophy: [80, 85, 32, 32], trophy2: [105, 85, 32, 32], safe: [220, 92, 48, 48],
  carPhoto: [540, 70, 40, 27],
  calendar: [500, 65, 32, 48], plantL: [22, 106, 20, 38], plantR: [600, 112, 20, 38],
  sofaL: [50, 154, 128, 64], table: [70, 226, 80, 48],
  curtainL: [140, 40, 160, 112], curtainR: [300, 40, 160, 112],
};
const DOCS = [['settlement', 190, '#9acb73'], ['management', 222, '#d9534f'], ['contract', 254, '#3d5a78']]; // 금고 바로 앞에 놓인 서류 3묶음
const TIME_LIMIT = 180;
const DIARY_ENTRIES = [
  { date: '2026/01/30', lines: ['소속사 운영이 힘들다...', '하지만 무슨 수를 써서라도', '반드시 난 부자가 될 거야.'] },
  { date: '2026/04/14', lines: ['스타성 있는 기니피그 한 마리를 발견했다.', '지능이 그렇게 높은 것 같지도 않고..', '얘를 잘만 키우면 떼돈을 벌 것 같다.'] },
  { date: '2026/05/31', lines: ['기니를 초고속으로 데뷔시켰다.', '미디어 반응은 꽤 나쁘지 않다.', '역시 내 안목이란.', '벌써부터 돈냄새가 솔솔 나는 기분~'] },
  { date: '2026/10/04', lines: ['일평생 본 적 없는 금액이 통장에 찍혀 있다.', '영원한 드림카였던 람보르기니도 계약했다.', '공부를 못 하니까 정산이 이상한 줄도 모른다 ㅋㅋ', '사장의 삶이 이렇게 행복하다니..'] },
  { date: '2026/11/07', lines: ['만약에 기니가 회사 나간다고 하면', '터뜨릴 이슈를 좀 모아야겠다.', '기자 인맥도 미리 좀 쌓아둬야겠다.'] },
  { date: '2026/12/17', lines: ['갑자기 누가 내 금고를 털어가는 악몽을 꿨다.', '깨자마자 얼마나 식겁했는지..', '불법 침입이 감지되면 3분 안에', '보안업체가 출동하도록 해야겠다.'] },
];
const FALLBACK = {
  desk: '#6d4937', deskOpen: '#6d4937', note: '#fff0d2', diary: '#8b2f2f', trophy: '#ffd23f',
  safe: '#3d5a78', safeOpen: '#263a50', carPhoto: '#d9534f',
  calendar: '#fff0d2', plant: '#5f8f4e', sofa: '#7a3a36', table: '#52786d',
  curtainL: '#874d5a', curtainR: '#874d5a', curtainOpenL: '#874d5a', docs: '#fff0d2',
};

const CODE = '1004';
const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'];

export function createOfficeInvestigation({ p, onFinish, report, step = {} }) {
  const O = OFFICE_INVESTIGATION;
  const spotLines = step.spots ?? {};
  // 플레이어가 가구 밑으로 통과하지 못하도록 가구 영역을 막습니다.
  const solids = [
    { x: 438, y: 190, w: 144, h: 82 }, // 책상 앞쪽으로 더 가까이 다가갈 수 있는 충돌 범위
    { x: 50, y: 154, w: 128, h: 64 }, // 소파
    { x: 46, y: 266, w: 80, h: 8 }, // 테이블
    { x: 22, y: 134, w: 20, h: 10 }, // 화분(왼쪽)
    { x: 610, y: 138, w: 20, h: 12 }, // 화분(오른쪽)
  ];
  let x, y, direction, seen, talk, near, done, disposed, clock = 0;
  const motion = createGuineaMotion();
  const aside = createAside(); // 이스터에그 혼잣말(일기장)
  let curtainOpen = false, safeOpen = false, keypadOpen = false, memoOpen = false, memoHintShown = false, diaryOpen = false;
  let keypadIndex = 0, keypadDelay = 0, codeInput = '', keypadDirectInput = false, diaryPage = 0, diaryRead = false;
  // 금고 힌트: 느낌표를 다 확인해도 커튼을 못 열었으면 1단계 → 그 뒤로도 30초(대화 없이 움직인 시간) 못 찾으면 2단계
  const SAFE_HINT_DELAY = 30;
  let safeHint = 0, safeHintClock = 0;
  let curtainOpenedAt = 0; // 커튼을 연 시각(접히는 움직임용)

  const say = (group, then) => {
    const lines = Array.isArray(group) ? group : group?.lines;
    talk = lines?.length ? { lines, i: 0, then, at: clock } : null;
    if (!talk) then?.();
  };

  const clueCount = () => O.clues.filter((id) => seen.has(id)).length;
  const availableTargets = () => {
    const available = seen.has('memo') ? O.clues.filter((id) => !seen.has(id)) : ['memo'];
    if (!seen.has('curtain')) available.push('curtain');
    if (seen.has('curtain')) {
      if (!safeOpen) available.push('safe');
      else available.push(...['settlement', 'management', 'contract'].filter((id) => !seen.has(id)));
    }
    if (seen.has('memo')) {
      if (!seen.has('diary')) available.push('diary');
      if (!seen.has('car')) available.push('car');
    }
    return available;
  };
  const repeatableTargets = ['memo', 'calendar', 'settlement', 'management', 'contract', 'diary', 'car'];
  const targets = () => [...new Set([...availableTargets(), ...repeatableTargets.filter((id) => seen.has(id))])];
  const markerTargets = () => {
    const available = availableTargets().filter((id) => id !== 'curtain');
    // 금고가 열리면 바닥에 드러난 서류를 바로 표시한다.
    if (safeOpen) return available;
    if (!seen.has('memo')) return available.filter((id) => id === 'memo');
    return !seen.has('diary') ? available.filter((id) => id === 'diary') : available;
  };

  const blocked = (nx, ny) => {
    const box = { x: nx - 10, y: ny - 4, w: 20, h: 10 }, w = O.walk;
    if (box.x < w.x || box.y < w.y || box.x + box.w > w.x + w.w || box.y + box.h > w.y + w.h) return true;
    return solids.some((solid) =>
      box.x < solid.x + solid.w && box.x + box.w > solid.x
        && box.y < solid.y + solid.h && box.y + box.h > solid.y,
    );
  };

  // 이미 확인해서 느낌표가 사라진 것도 가까이 가서 Space를 누르면 다시 볼 수 있음(서류 3묶음은 repeatableTargets에서 다시 읽음)
  const REVISIT = ['memo', 'calendar', 'diary', 'car'];
  const revisitable = () => REVISIT.filter((id) => seen.has(id));
  // 느낌표가 있는 것과 다시 보기 가능한 것 중 가장 가까운 것(바로 앞에 있는 물건이 열림)
  const nearest = () => [...new Set([...targets(), ...revisitable()])].map((id) => ({
    id,
    distance: Math.hypot(O.spots[id].x - x, O.spots[id].y - y),
  })).filter(({ id, distance }) => distance < (O.spots[id].interactionRange ?? O.reach))
    .sort((a, b) => a.distance - b.distance)[0]?.id ?? null;

  // 증거를 확인했다고 표시하고, 모든 증거를 다 봤으면 마무리 대사 → 성공(어느 것을 마지막에 봐도 끝남)
  const addSeen = (id) => {
    if (seen.has(id)) return;
    seen.add(id);
    sound.play('progress-up');
    if (!done && O.required.every((required) => seen.has(required))) say(step.complete, finish);
    else if (['memo', 'diary'].includes(id) && seen.has('memo') && seen.has('diary')) {
      say([{ speaker: '기니', text: '사장실 금고 위치와 비밀번호를 3분 안에 빨리 찾아야겠기니!' }]);
    }
  };
  const finish = () => {
    done = true;
    sound.play('game-clear');
    onFinish({ success: true, score: O.required.filter((id) => seen.has(id)).length });
  };

  function interact(id) {
    if (!targets().includes(id) && !revisitable().includes(id)) return;
    motion.interact();
    if (id === 'memo') {
      sound.play('interact');
      const firstLook = !seen.has(id);
      addSeen(id);
      memoOpen = true;
      if (firstLook) sound.play('door-open');
    } else if (id === 'calendar') {
      sound.play('interact');
      say(spotLines[id], () => addSeen(id));
    } else if (id === 'curtain') {
      sound.play('interact');
      addSeen(id);
      curtainOpen = true;
      curtainOpenedAt = clock;
      sound.play('door-open');
    } else if (id === 'safe') {
      sound.play('interact');
      if (safeOpen) {
        say(spotLines.safeOpened);
        return;
      }
      keypadOpen = true;
      keypadIndex = 0;
      codeInput = '';
      keypadDirectInput = false;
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

  function updateSafeHint(dt) {
    if (seen.has('curtain') || safeHint >= 2 || talk || keypadOpen || memoOpen || diaryOpen) return;
    if (safeHint === 0) {
      if (!seen.has('memo') || markerTargets().length) return; // 아직 느낌표가 남아 있음
      safeHint = 1;
      safeHintClock = 0;
      say(spotLines.safeWhere ?? [{ speaker: '기니', text: '금고가 과연 어디 있을까기니?' }]);
      return;
    }
    safeHintClock += Number.isFinite(dt) ? Math.max(0, dt) : 0;
    if (safeHintClock < SAFE_HINT_DELAY) return;
    safeHint = 2;
    say(spotLines.safeFloor ?? [{ speaker: '기니', text: '뭔가 흔적이 있을 거야. 바닥을 자세히 봐야겠기니!' }]);
  }

  function moveKeypad(dx, dy) {
    const previousIndex = keypadIndex;
    if (Math.abs(dx) >= Math.abs(dy) && dx) {
      const col = keypadIndex % 3;
      if (dx > 0 && col < 2) keypadIndex++;
      if (dx < 0 && col > 0) keypadIndex--;
    } else if (dy) {
      const row = Math.floor(keypadIndex / 3);
      if (dy > 0 && row < 3) keypadIndex += 3;
      if (dy < 0 && row > 0) keypadIndex -= 3;
    }
    if (keypadIndex !== previousIndex) keypadDirectInput = false;
  }

  function pressKeypad() {
    const value = KEYPAD[keypadIndex];
    if (value === '⌫') {
      eraseKeypadDigit();
      return;
    }
    if (value === 'OK') {
      if (codeInput === CODE) {
        keypadOpen = false;
        safeOpen = true;
        addSeen('safe');
        sound.play('door-open');
        say(spotLines.safeOpened);
      } else {
        codeInput = '';
        sound.play('key-wrong');
        say(spotLines.safeWrong);
        return;
      }
    } else if (codeInput.length < 4) {
      codeInput += value;
      sound.play('key-correct');
      sound.play('key-clack');
      return;
    }
    sound.play('key-correct');
  }

  function eraseKeypadDigit() {
    codeInput = codeInput.slice(0, -1);
    keypadDirectInput = false;
    sound.play('key-clack');
  }

  function closeKeypad() {
    keypadOpen = false;
    codeInput = '';
    keypadDirectInput = false;
    sound.play('interact');
  }

  function enterKeypadDigit(digit) {
    if (!/^\d$/u.test(digit) || codeInput.length >= 4) return;
    codeInput += digit;
    keypadDirectInput = true;
    sound.play('key-correct');
    sound.play('key-clack');
  }

  function publish() {
    const clueProgress = clueCount() / O.clues.length;
    const objective = clueProgress < 1 ? '서랍 메모와 달력에서 비밀번호 단서를 모으자'
      : !seen.has('curtain') ? '커튼 아래 그림자를 살펴보자'
        : !safeOpen ? '금고 비밀번호를 추리해 입력하자'
          : '사장실의 증거를 모두 확인하자';
    const line = talk?.lines[talk.i];
    report({
      label: '조사',
      value: objective,
      seconds: Math.max(0, TIME_LIMIT - clock),
      progress: O.required.filter((id) => seen.has(id)).length / O.required.length,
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
  function pic(id, [px, py, w, h]) {
    const image = art.office[id];
    if (image) p.image(image, px, py, w, h);
    else rect(px + 2, py + 2, w - 4, h - 4, FALLBACK[id] ?? COLORS.outline);
  }

  function drawRoom() {
    p.background(COLORS.void);
    p.noStroke();
    if (art.office.back) p.image(art.office.back, 0, 0, 640, 360);
    else {
      rect(0, 0, 640, 38, '#332227'); // 코드 임시 그림: 벽·창문·바닥
      rect(12, 38, 616, 102, '#431d16');
      rect(102, 46, 232, 58, '#1d3157');
      rect(12, 140, 616, 178, '#7a3a24');
      for (let row = 0; row < 10; row++) rect(12, 142 + row * 18, 616, 1, '#5e2d16');
      rect(0, 318, 640, 42, '#431d16');
    }
    pic('rug', PROPS.rug);
  }

  // 금고는 커튼 뒤에 두고, 닫힌 커튼 아래에는 코드로 그림자 단서를 그립니다.
  function drawWall() {
    if (curtainOpen) pic(safeOpen ? 'safeOpen' : 'safe', PROPS.safe);
    pic('carPhoto', PROPS.carPhoto);
    pic('calendar', PROPS.calendar);
    if (art.office.calendar || !art.office.back) { // 달력 날짜 표시는 코드가 그림(그림에는 글자 없음)
      rect(512, 97, 9, 7, '#d9534f');
    }
    pic('trophy', PROPS.trophy);
    pic('trophy', PROPS.trophy2);
    if (!curtainOpen) {
      rect(220, 145, 48, 3, '#4b302d');
      rect(226, 148, 36, 3, '#4b302d');
      rect(233, 151, 22, 2, '#4b302d');
    }
    drawCurtainL();
    drawCurtain(art.office.curtainR, PROPS.curtainR, 'curtainR');
  }

  // 닫힌 커튼을 곧은 주름으로 그립니다. 원본 그림은 주름이 살짝 휘어 있어서, 봉·고리와 밑단은 원본 그대로 두고
  // 그 사이 천은 밑단 바로 위 한 줄을 세로로 늘려 일자 주름으로 만듭니다.
  // rowShape(f) → [dx, w]: 위(0)~아래(1) 각 줄의 위치·너비(걷힐 때 좁힘).
  const ROD = 24 / 168, HEM = 14 / 168; // 원본 그림 높이 중 봉·고리, 밑단(물결 가장자리) 비율
  function drawCurtain(image, [cx, cy, cw, ch], fallback, rowShape = () => [0, cw]) {
    if (!(image?.width > 0 && image?.height > 0)) return pic(fallback, [cx, cy, cw, ch]); // 그림 없음·테스트
    const scaleY = image.height / ch;
    const rodH = Math.round(ch * ROD), hemH = Math.round(ch * HEM), rows = ch - rodH;
    const bandY = image.height - (hemH + 2) * scaleY; // 밑단 바로 위 한 줄(주름 위치가 밑단과 맞음)
    p.image(image, cx, cy, cw, rodH, 0, 0, image.width, rodH * scaleY);
    for (let k = 0; k < rows; k++) {
      const gy = rodH + k, hemRow = gy - (ch - hemH);
      const srcY = hemRow >= 0 ? image.height - (hemH - hemRow) * scaleY : bandY;
      const [dx, w] = rowShape(k / (rows - 1));
      p.image(image, cx + dx, cy + gy, w, 1.5, 0, srcY, image.width, scaleY); // 1.5 = 줄 사이 틈이 안 보이게 살짝 겹침
    }
  }

  // 왼쪽 커튼(금고 앞): 열면 묶인 모양으로 접힌 뒤 묶인 그림으로 바뀜
  const CURTAIN_OPEN_TIME = .45;
  function drawCurtainL() {
    const box = PROPS.curtainL, cw = box[2], image = art.office.curtainL;
    if (curtainOpen) {
      const t = Math.min(1, (clock - curtainOpenedAt) / CURTAIN_OPEN_TIME);
      if (t >= 1 || !(image?.width > 0)) return pic('curtainOpenL', box);
      const ease = 1 - (1 - t) ** 3;
      return drawCurtain(image, box, 'curtainL', (f) => {
        const tied = f < .65 ? cw - (cw - 40) * (f / .65) : 40 + (f - .65) / .35 * 16; // 묶인 그림의 천 너비(위는 넓고 끈 자리에서 가장 좁음)
        return [0, cw - (cw - tied) * ease];
      });
    }
    drawCurtain(image, box, 'curtainL');
  }

  // 바닥에 놓인 것: 서류(바닥에 납작) → 발 위치 순서대로 가구와 기니
  function drawFloor() {
    if (safeOpen) { // 서류는 확인한 뒤에도 그 자리에 남음(느낌표만 사라지고, 다시 Space로 읽을 수 있음)
      DOCS.forEach(([, dx, color]) => {
        pic('docs', [dx, 160, 32, 21]);
        rect(dx + 4, 163, 10, 3, color);
      });
    }
    const memoFound = seen.has('memo');
    const layers = [
      [286, () => {
        pic(memoFound ? 'deskOpen' : 'desk', PROPS.desk);
        pic('diary', PROPS.diary);
        if (memoFound) pic('note', PROPS.note);
      }],
      [144, () => pic('plant', PROPS.plantL)],
      [150, () => pic('plant', PROPS.plantR)],
      [218, () => pic('sofa', PROPS.sofaL)],
      [274, () => pic('table', PROPS.table)],
      [y + 10, () => drawGuinea(p, x, y, direction, 32, motion.pose)],
    ];
    layers.sort((a, b) => a[0] - b[0]).forEach(([, paint]) => paint());
  }

  function drawKeypad() {
    rect(178, 76, 284, 218, '#142237');
    p.stroke('#5b6475'); p.noFill(); p.rect(178, 76, 284, 218); p.noStroke();
    text('금고 비밀번호', 320, 95, 13, '#fff0d2');
    rect(436, 82, 18, 18, '#3d5a78');
    text('X', 445, 91, 10, '#fff0d2');
    rect(218, 108, 204, 27, '#080a0d');
    text(`${codeInput.padEnd(4, '_').split('').join(' ')}`, 320, 121, 12, '#9acb73');
    KEYPAD.forEach((value, index) => {
      const col = index % 3, row = Math.floor(index / 3);
      const bx = 244 + col * 58, by = 146 + row * 34;
      rect(bx, by, 44, 26, index === keypadIndex ? '#e8bc6c' : '#3d5a78');
      text(value, bx + 22, by + 13, 11, index === keypadIndex ? '#17161b' : '#fff0d2');
    });
    text('숫자키/클릭으로 선택, Space 입력', 320, 284, 9, '#bac1c9');
  }

  function drawMemo() {
    p.fill(8, 10, 13, 205);
    p.rect(0, 0, 640, 360);
    rect(88, 20, 464, 330, '#fffdf5');
    p.stroke('#b7a98f');
    p.noFill();
    p.rect(88, 20, 464, 330);
    p.noStroke();

    p.fill('#33251a');
    p.textAlign(p.CENTER, p.CENTER);
    p.textSize(20);
    p.text('MEMO', 320, 82);
    const memoGroup = spotLines.memo;
    const memoLine = Array.isArray(memoGroup) ? memoGroup[0] : memoGroup?.lines?.[0];
    const memoText = memoLine?.text ?? '금고 비밀번호는 까먹지 않게\n중요한 날짜 4자리로 해둬야겠어.\n일기에도 특별하게 적어두면\n고품격 아재개그는 나만 이해하겠지 ㅎㅎ';
    p.stroke('#d5c7ac');
    p.line(128, 112, 512, 112);
    p.noStroke();
    p.textSize(14);
    memoText.split(/\r?\n|(?<=\.)\s+/).forEach((line, index) => {
      p.text(line, 120, 140 + index * 40, 400, 44);
    });
    p.fill('#6c6255');
    p.textSize(11);
    p.text('Space를 눌러 닫기', 320, 338);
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
      const lineY = 127 + index * 40;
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
    p.text('방향키·Space·화면 클릭으로 넘기기 · 마지막 쪽에서 Space로 닫기', 320, 338);
  }

  function turnDiary(direction) {
    diaryPage = Math.max(0, Math.min(DIARY_ENTRIES.length - 1, diaryPage + direction));
    if (diaryPage === DIARY_ENTRIES.length - 1) diaryRead = true;
  }

  function closeDiary() {
    diaryOpen = false;
    sound.play('interact');
    if (diaryRead && !seen.has('diary')) { aside.queue(step.asides?.diary); addSeen('diary'); } // 끝까지 처음 읽었을 때 한 번
  }

  function drawEmergencyLight() {
    if (TIME_LIMIT - clock > 20 || Math.floor(clock * 2) % 2 !== 0) return;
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
      curtainOpen = safeOpen = keypadOpen = memoOpen = diaryOpen = false;
      memoHintShown = false;
      keypadIndex = keypadDelay = 0;
      codeInput = '';
      diaryPage = 0;
      diaryRead = false;
      aside.reset();
      safeHint = safeHintClock = 0;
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
      for (const command of input.commands ?? []) {
        if (diaryOpen) {
          if (command === 'left') turnDiary(-1);
          else if (command === 'right') turnDiary(1);
          else if (command === 'act') {
            if (diaryPage < DIARY_ENTRIES.length - 1) turnDiary(1);
            else closeDiary(); // 마지막 쪽에서 Space로 닫기
            if (done) return;
          }
        } else if (command === 'act' && memoOpen) {
          memoOpen = false;
          sound.play('interact');
          if (!memoHintShown) {
            memoHintShown = true;
            say(spotLines.memoRead ?? [{ speaker: '기니', text: '일기에 금고 비밀번호 힌트가 있나보다.' }]);
          }
        } else if (talk && talkKey(command, talk, clock) === 'prev') talk.i = Math.max(0, talk.i - 1);
        else if (talk && talkKey(command, talk, clock) === 'next') {
          talk.i++;
          if (talk.i >= talk.lines.length) {
            const then = talk.then;
            talk = null;
            then?.();
            if (done) return;
          }
        } else if (keypadOpen && !talk && /^digit\d$/u.test(command)) enterKeypadDigit(command.slice(-1));
        else if (command === 'backspace' && keypadOpen && !talk) eraseKeypadDigit();
        else if (command === 'act' && keypadOpen) {
          if (keypadDirectInput) keypadIndex = KEYPAD.length - 1;
          pressKeypad();
        }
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
      updateSafeHint(dt);
      aside.update(dt, !talk && !keypadOpen && !memoOpen && !diaryOpen);
      near = talk || keypadOpen || memoOpen || diaryOpen ? null : nearest();
      publish();
    },
    draw() {
      drawRoom();
      drawWall();
      drawFloor();
      if ((!talk || safeOpen) && !keypadOpen && !memoOpen && !diaryOpen) {
        markerTargets().forEach((id) => {
          const mark = O.spots[id].mark;
          drawBang(p, mark.x, mark.y, clock);
        });
      }
      if (!talk && !keypadOpen && !memoOpen && !diaryOpen) drawAside(p, x, y, aside.text);
      if (keypadOpen) drawKeypad();
      if (memoOpen) drawMemo();
      if (diaryOpen) drawDiary();
      drawEmergencyLight();
    },
    pointer(px, py) {
      if (disposed || done) return false;
      if (keypadOpen && !talk) {
        if (px >= 436 && px <= 454 && py >= 82 && py <= 100) {
          closeKeypad();
          publish();
          return true;
        }
        const col = Math.floor((px - 244) / 58), row = Math.floor((py - 146) / 34);
        if (col < 0 || col > 2 || row < 0 || row > 3) return false;
        const bx = 244 + col * 58, by = 146 + row * 34;
        if (px < bx || px > bx + 44 || py < by || py > by + 26) return false;
        keypadIndex = row * 3 + col;
        const selectedDigit = /^\d$/u.test(KEYPAD[keypadIndex]);
        keypadDirectInput = false;
        pressKeypad();
        if (selectedDigit) keypadDirectInput = true;
        publish();
        return true;
      }
      if (!diaryOpen) return false;
      if (px >= 88 && px <= 552 && py >= 20 && py <= 350) {
        turnDiary(px < 320 ? -1 : 1);
      } else {
        closeDiary();
      }
      publish();
      return true;
    },
    // 기니를 누르면 움찔(살펴보기 동작). 금고 숫자판·메모·일기가 열려 있으면 그 창이 기니를 가리므로 안 받음. 소리는 app/main.js가 냄
    guineaAt(px, py) { return !disposed && !done && !keypadOpen && !memoOpen && !diaryOpen && guineaHit(x, y, px, py); }, // 마우스가 기니 위인지(커서·하트)
    pet(px, py) {
      if (!this.guineaAt(px, py)) return false;
      motion.interact(); return true;
    },
    dispose() { disposed = true; talk = null; },
  };
}
