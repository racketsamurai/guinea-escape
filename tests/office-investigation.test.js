import test from 'node:test';
import assert from 'node:assert/strict';
import { createOfficeInvestigation, OFFICE_INVESTIGATION } from '../games/office-investigation/game.js';
import { storySteps } from '../story/script.js';
import { art } from '../app/art.js';
import { createGameInput } from '../app/input.js';
import { officeArt } from '../assets/manifest.js';
import { sound } from '../app/sound.js';

function setup(step = { spots: {}, complete: [] }) {
  const position = {};
  const reports = [];
  const imageCalls = [];
  const textCalls = [];
  const textAlignCalls = [];
  const rectCalls = [];
  const bangRects = [];
  const triangleCalls = [];
  let fillStyle;
  let fontSize;
  let result;
  const p = {
    CENTER: 'center', LEFT: 'left',
    background() {},
    fill(...args) { fillStyle = args.length === 1 ? args[0] : args; },
    noStroke() {}, stroke() {}, noFill() {}, line() {},
    rect(...args) {
      rectCalls.push({ fill: fillStyle, args });
      if (fillStyle === '#ffd23f' && args[2] === 2 && args[3] === 2) bangRects.push(args);
    },
    triangle(...args) { triangleCalls.push(args); },
    textAlign(...args) { textAlignCalls.push(args); },
    textSize(size) { fontSize = size; },
    text(...args) { textCalls.push([...args, fontSize]); }, image(...args) { imageCalls.push(args); },
    push() {}, pop() {}, scale() {},
    translate(x, y) { position.x = x + 16; position.y = y + 16; },
  };
  const game = createOfficeInvestigation({
    p,
    step,
    onFinish(value) { result = value; },
    report(value) { reports.push(value); },
  });
  game.start();
  game.draw();
  return {
    game, position, reports, imageCalls, textCalls, textAlignCalls, rectCalls, bangRects, triangleCalls,
    result: () => result,
  };
}

function update(context, input = {}) {
  context.game.update(.03, input);
  context.game.draw();
}

function walkAxis(context, axis, target) {
  let frames = 0;
  while (Math.abs(context.position[axis] - target) > 2 && frames++ < 500) {
    const step = Math.sign(target - context.position[axis]);
    update(context, axis === 'x' ? { x: step, y: 0 } : { x: 0, y: step });
  }
  assert.ok(frames < 500, `could not walk to ${axis}=${target}; position=${JSON.stringify(context.position)}; report=${JSON.stringify(context.reports.at(-1))}`);
}

// 책상 아래 빈 줄(lane)로 내려가 가로로 이동한 뒤 목표까지 세로로 갑니다.
function walkTo(context, targetX, targetY) {
  if (targetX >= 50 && targetX <= 178 && targetY < 218) {
    walkAxis(context, 'x', 190);
    walkAxis(context, 'y', targetY);
    walkAxis(context, 'x', targetX);
    return;
  }
  if (context.position.y < 170 && context.position.x >= 40 && context.position.x <= 188) {
    walkAxis(context, 'x', 190);
  }
  if (context.position.y < 170) walkAxis(context, 'y', 170);
  walkAxis(context, 'x', 616);
  const approachY = targetY < 154 ? 170
    : targetY < 260 ? targetY : OFFICE_INVESTIGATION.lane;
  walkAxis(context, 'y', approachY);
  walkAxis(context, 'x', targetX);
  if (targetY < 154) walkAxis(context, 'y', targetY);
}

function interact(context) {
  update(context, { commands: ['act'] });
}

function navigate(context, input) {
  context.game.update(.19, { x: 0, y: 0, ...input });
  context.game.draw();
}

function enterCode(context, code = '1004', openKeypad = true) {
  if (openKeypad) interact(context);
  let index = 0;
  for (const digit of [...code, 'OK']) {
    const target = digit === 'OK' ? 11 : digit === '0' ? 10 : Number(digit) - 1;
    const rowDelta = Math.floor(target / 3) - Math.floor(index / 3);
    const colDelta = target % 3 - index % 3;
    for (let i = 0; i < Math.abs(rowDelta); i++) navigate(context, { y: Math.sign(rowDelta) });
    for (let i = 0; i < Math.abs(colDelta); i++) navigate(context, { x: Math.sign(colDelta) });
    index = target;
    if (digit !== 'OK') interact(context);
  }
  interact(context);
}

test('the office investigation follows chapter 05 and precedes its evidence wrap-up', () => {
  const ids = storySteps.map(({ id }) => id);
  assert.equal(ids[ids.indexOf('outro') + 1], 'office-investigation');
  assert.equal(storySteps.find(({ id }) => id === 'office-investigation').kind, 'explore');
  assert.equal(ids[ids.indexOf('office-investigation') + 1], 'office-evidence');
});

test('the office scene does not draw the top clue checklist', () => {
  const context = setup();
  assert.ok(!context.textCalls.some(([value]) => value === '단서를 찾아보자'));
  assert.ok(!context.rectCalls.some(({ args }) => args[0] === 344 && args[1] === 3),
    'the clue checklist panel should be removed');
});

test('the 0531 calendar date is a red herring; the 1004 code opens the safe', () => {
  const context = setup();
  const { spots } = OFFICE_INVESTIGATION;
  walkTo(context, spots.memo.x, spots.memo.y);
  interact(context);
  interact(context);
  interact(context);
  walkTo(context, spots.calendar.x, spots.calendar.y);
  interact(context);
  interact(context);
  walkAxis(context, 'x', 470);
  walkAxis(context, 'y', spots.curtain.y);
  walkAxis(context, 'x', spots.curtain.x);
  interact(context);
  walkTo(context, spots.safe.x, spots.safe.y);
  assert.ok(Math.hypot(context.position.x - spots.safe.x, context.position.y - spots.safe.y) < 42);
  const safePosition = { ...context.position };
  const progressBeforeCode = context.reports.at(-1).progress;
  enterCode(context, '0531');
  assert.equal(context.reports.at(-1).progress, progressBeforeCode,
    'the 0531 red-herring date must not open the safe');
  for (let i = 0; i < 3; i++) navigate(context, { y: -1 });
  for (let i = 0; i < 2; i++) navigate(context, { x: -1 });
  enterCode(context, '1004', false);
  assert.deepEqual(context.position, safePosition, 'keypad navigation should not move Guinea');
  assert.equal(context.result(), undefined);
  assert.ok(context.reports.at(-1).progress > .4);
});

test('after opening the safe, Space does not target it again and can inspect the settlement', () => {
  const context = setup({
    spots: {
      safeOpened: [{ speaker: '기니', text: '금고가 열렸다.' }],
      settlement: [{ speaker: '기니', text: '정산서를 확인한다.' }],
    },
    complete: [],
  });
  const { spots } = OFFICE_INVESTIGATION;
  walkTo(context, spots.curtain.x, spots.curtain.y);
  interact(context);
  walkTo(context, spots.safe.x, spots.safe.y);
  enterCode(context);
  assert.equal(context.reports.at(-1).talk?.text, '금고가 열렸다.');
  interact(context);
  interact(context);
  assert.equal(context.reports.at(-1).talk, null,
    'Space at the opened safe should not interact with it again');

  walkAxis(context, 'x', 260);
  walkAxis(context, 'y', spots.settlement.y);
  walkAxis(context, 'x', spots.settlement.x);
  interact(context);
  assert.equal(context.reports.at(-1).talk?.text, '정산서를 확인한다.');
});

test('documents can be inspected from behind after the safe opens', () => {
  const context = setup({
    spots: { settlement: [{ speaker: '기니', text: '정산서를 확인한다.' }] },
    complete: [],
  });
  const { spots } = OFFICE_INVESTIGATION;
  walkTo(context, spots.curtain.x, spots.curtain.y);
  interact(context);
  walkTo(context, spots.safe.x, spots.safe.y);
  enterCode(context);
  walkAxis(context, 'x', spots.settlement.x);
  walkAxis(context, 'y', 150);
  assert.ok(Math.hypot(context.position.x - spots.settlement.x, context.position.y - spots.settlement.y)
    > OFFICE_INVESTIGATION.reach,
  'the interaction should work while Guinea stands behind the paperwork');
  interact(context);
  assert.equal(context.reports.at(-1).talk?.text, '정산서를 확인한다.');
});

test('a document can be inspected while standing at the safe after opening it', () => {
  const context = setup({
    spots: { management: [{ speaker: '기니', text: '관리 메모를 확인한다.' }] },
    complete: [],
  });
  const { spots } = OFFICE_INVESTIGATION;
  walkTo(context, spots.curtain.x, spots.curtain.y);
  interact(context);
  walkTo(context, spots.safe.x, spots.safe.y);
  enterCode(context);
  let frames = 0;
  while (context.position.y > 139 && frames++ < 100) {
    context.game.update(.005, { x: 0, y: -1 });
    context.game.draw();
  }
  assert.ok(frames < 100, 'Guinea should be able to move to the safe side of the room');
  const distanceToManagement = Math.hypot(
    context.position.x - spots.management.x,
    context.position.y - spots.management.y,
  );
  assert.ok(distanceToManagement > 60,
    'the safe location should be beyond the previous document interaction range');
  interact(context);
  assert.equal(context.reports.at(-1).talk?.text, '관리 메모를 확인한다.');
});

test('checking both password clues does not trigger an extra safe-location line', () => {
  const context = setup();
  const { spots } = OFFICE_INVESTIGATION;
  walkTo(context, spots.memo.x, spots.memo.y);
  interact(context);
  interact(context);
  interact(context);
  walkTo(context, spots.diary.x, spots.diary.y);
  interact(context);
  for (let page = 0; page < 5; page++) update(context, { commands: ['right'] });
  interact(context);
  interact(context);
  walkTo(context, spots.calendar.x, spots.calendar.y);
  interact(context);
  assert.equal(context.reports.at(-1).talk, null,
    'checking the calendar should not trigger the removed safe-location line');
  context.bangRects.length = 0;
  context.game.draw();
  const clueMarks = OFFICE_INVESTIGATION.clues.map((id) => spots[id].mark);
  assert.ok(context.bangRects.every(([x, y]) =>
    clueMarks.every((mark) => Math.abs(x - mark.x) > 6 || Math.abs(y - mark.y) > 20)),
  'all password-clue exclamation marks should disappear');
});

test('the trophies are decoration without an exclamation mark or interaction dialogue', () => {
  const step = storySteps.find(({ id }) => id === 'office-investigation');
  const context = setup(step);
  closeTalk(context);
  const { spots } = OFFICE_INVESTIGATION;
  context.bangRects.length = 0;
  context.game.draw();
  assert.ok(!context.bangRects.some(([x, y]) => x >= 100 && x <= 116 && y >= 40 && y <= 100),
    'no exclamation mark should appear above the trophies');
  walkTo(context, spots.trophy.x, spots.trophy.y);
  interact(context);
  assert.equal(context.reports.at(-1).talk, null, 'the trophies should not open a message');
});

test('calendar and car use the requested dialogue', () => {
  const spots = storySteps.find(({ id }) => id === 'office-investigation').spots;
  assert.deepEqual(spots.calendar, [
    { speaker: '기니', text: '생: 생일 선물은\n일: 일 년 내내 기다려지는 법 ㅎㅎ' },
    { speaker: '기니', text: '윽 이 노잼 2행시는 뭐기니?' },
  ]);
  assert.deepEqual(spots.memo, [
    { speaker: '메모', text: '금고 비밀번호는 까먹지 않게\n중요한 날짜 4자리로 해둬야겠어.\n일기에도 특별하게 적어두면\n고품격 아재개그는 나만 이해하겠지 ㅎㅎ' },
  ]);
  assert.deepEqual(spots.car, [
    { speaker: '기니', text: '람보르기니를 정말 갖고 싶었나 보네. 사장에게 중요한 의미인가 보다, 기니.' },
  ]);
  assert.equal(OFFICE_INVESTIGATION.spots.trophy.mark, undefined, 'trophies should not have a marker position');
});

test('calendar and car interactions do not increase progress', () => {
  const step = storySteps.find(({ id }) => id === 'office-investigation');
  const context = setup(step);
  interact(context);
  interact(context);
  const { spots } = OFFICE_INVESTIGATION;
  walkTo(context, spots.memo.x, spots.memo.y);
  interact(context);
  interact(context);
  interact(context);
  const progressAfterMemo = context.reports.at(-1).progress;

  walkTo(context, spots.calendar.x, spots.calendar.y);
  interact(context);
  interact(context);
  interact(context);
  assert.equal(context.reports.at(-1).progress, progressAfterMemo,
    'the calendar clue should not count toward progress');

  walkTo(context, spots.car.x, spots.car.y);
  interact(context);
  interact(context);
  assert.equal(context.reports.at(-1).progress, progressAfterMemo,
    'the car photo should not count toward progress');
});

test('the desk blocks Guinea, and Space opens the curtain to reveal the safe', () => {
  const blockedContext = setup();
  walkAxis(blockedContext, 'x', 616);
  walkAxis(blockedContext, 'y', 220);
  for (let frame = 0; frame < 100; frame++) update(blockedContext, { x: -1, y: 0 });
  assert.ok(blockedContext.position.x >= 591,
    `Guinea should stop at the right edge of the desk: ${JSON.stringify(blockedContext.position)}`);

  const previous = { ...art.office };
  const safe = {}, curtainOpenL = {};
  Object.assign(art.office, { safe, curtainOpenL });
  try {
    const context = setup();
    walkTo(context, OFFICE_INVESTIGATION.spots.curtain.x, OFFICE_INVESTIGATION.spots.curtain.y);
    interact(context);
    assert.ok(context.imageCalls.some(([image]) => image === safe),
      'pressing Space at the curtain should reveal the safe immediately');
    assert.ok(context.imageCalls.some(([image]) => image === curtainOpenL),
      'the left curtain should switch to its open image');
  } finally {
    for (const key of Object.keys(art.office)) delete art.office[key];
    Object.assign(art.office, previous);
  }
});

test('the curtain opens from a wider distance in front of its shadow', () => {
  const context = setup();
  const { spots } = OFFICE_INVESTIGATION;
  walkAxis(context, 'x', spots.curtain.x);
  walkAxis(context, 'y', spots.curtain.y + 46);
  assert.ok(Math.hypot(context.position.x - spots.curtain.x, context.position.y - spots.curtain.y)
    > OFFICE_INVESTIGATION.reach);
  interact(context);
  assert.equal(context.reports.at(-1).progress, 1 / OFFICE_INVESTIGATION.required.length,
    'Space should open the curtain from the expanded interaction area');
});

test('the safe keypad is available without inspecting the clue exclamation marks', () => {
  const context = setup();
  const { spots } = OFFICE_INVESTIGATION;
  walkTo(context, spots.curtain.x, spots.curtain.y);
  interact(context);
  walkTo(context, spots.safe.x, spots.safe.y);
  context.textCalls.length = 0;
  interact(context);
  assert.ok(context.textCalls.some(([value]) => value === '금고 비밀번호'),
    'Space at the safe should open its keypad without inspecting the clues');
  assert.equal(context.reports.at(-1).progress, 1 / OFFICE_INVESTIGATION.required.length,
    'opening the keypad should not require the password clues to be checked');
});

test('the safe keypad accepts number keys and mouse clicks', () => {
  const context = setup({
    spots: {
      safe: [{ speaker: '기니', text: '비밀번호를 입력하자.' }],
      safeOpened: [{ speaker: '기니', text: '금고가 열렸다.' }],
    },
    complete: [],
  });
  const { spots } = OFFICE_INVESTIGATION;
  walkTo(context, spots.curtain.x, spots.curtain.y);
  interact(context);
  walkTo(context, spots.safe.x, spots.safe.y);
  interact(context);
  interact(context);

  update(context, { commands: ['digit1', 'digit0'] });
  assert.ok(context.textCalls.some(([value]) => value === '1 0 _ _'),
    'number keys should add digits to the code');
  context.game.pointer(324, 261); // 0
  context.game.pointer(266, 193); // 4
  assert.ok(context.textCalls.some(([value]) => value === '1 0 _ _'));
  context.game.draw();
  assert.ok(context.textCalls.some(([value]) => value === '1 0 0 4'),
    'clicking keypad buttons should add their digits');
  context.game.pointer(382, 261); // 확인
  assert.equal(context.reports.at(-1).talk?.text, '금고가 열렸다.');
});

test('Space and Enter confirm a code entered with number keys', () => {
  const openKeypad = (context) => {
    const { spots } = OFFICE_INVESTIGATION;
    walkTo(context, spots.curtain.x, spots.curtain.y);
    interact(context);
    walkTo(context, spots.safe.x, spots.safe.y);
    interact(context);
    interact(context);
  };
  for (const confirm of ['Space', 'Enter']) {
    const context = setup({
      spots: {
        safe: [{ speaker: '기니', text: '비밀번호를 입력하자.' }],
        safeOpened: [{ speaker: '기니', text: '금고가 열렸다.' }],
      },
      complete: [],
    });
    openKeypad(context);
    const controls = createGameInput();
    for (const digit of ['Digit1', 'Digit0', 'Digit0', 'Digit4']) {
      controls.keyDown(digit);
      controls.keyUp(digit);
    }
    update(context, controls.read());
    controls.keyDown(confirm);
    update(context, controls.read());
    assert.equal(context.reports.at(-1).talk?.text, '금고가 열렸다.');
  }
});

test('Space and Enter confirm a code entered by clicking keypad digits', () => {
  for (const confirm of ['Space', 'Enter']) {
    const context = setup({
      spots: {
        safe: [{ speaker: '기니', text: '비밀번호를 입력하자.' }],
        safeOpened: [{ speaker: '기니', text: '금고가 열렸다.' }],
      },
      complete: [],
    });
    const { spots } = OFFICE_INVESTIGATION;
    walkTo(context, spots.curtain.x, spots.curtain.y);
    interact(context);
    walkTo(context, spots.safe.x, spots.safe.y);
    interact(context);
    interact(context);
    for (const [px, py] of [[266, 159], [324, 261], [324, 261], [266, 193]]) {
      context.game.pointer(px, py);
    }

    const controls = createGameInput();
    controls.keyDown(confirm);
    update(context, controls.read());
    assert.equal(context.reports.at(-1).talk?.text, '금고가 열렸다.');
  }
});

test('the keypad erase button and Backspace delete one digit, and X exits the keypad', () => {
  const context = setup({
    spots: { safe: [{ speaker: '기니', text: '비밀번호를 입력하자.' }] },
    complete: [],
  });
  const { spots } = OFFICE_INVESTIGATION;
  walkTo(context, spots.curtain.x, spots.curtain.y);
  interact(context);
  walkTo(context, spots.safe.x, spots.safe.y);
  interact(context);
  interact(context);
  update(context, { commands: ['digit1', 'digit0'] });
  const controls = createGameInput();
  controls.keyDown('Backspace');
  update(context, controls.read());
  assert.ok(context.textCalls.some(([value]) => value === '1 _ _ _'),
    'Backspace should remove only the last digit');

  context.game.pointer(266, 261); // ⌫
  context.textCalls.length = 0;
  context.game.draw();
  assert.ok(context.textCalls.some(([value]) => value === '_ _ _ _'),
    'clicking ⌫ should remove one more digit without closing the keypad');

  context.game.pointer(445, 91); // X
  context.textCalls.length = 0;
  context.game.draw();
  assert.ok(!context.textCalls.some(([value]) => value === '금고 비밀번호'),
    'clicking X should close the keypad');
  const xBeforeMove = context.position.x;
  update(context, { x: 1, y: 0 });
  assert.ok(context.position.x > xBeforeMove,
    'Guinea should be able to move after leaving the keypad');
});

test('Guinea can approach the front of the desk more closely without passing through it', () => {
  const context = setup();
  walkAxis(context, 'x', 550);
  for (let frame = 0; frame < 1000 && context.position.y > 276; frame++) {
    context.game.update(.005, { x: 0, y: -1 });
    context.game.draw();
  }
  assert.ok(context.position.y >= 276 && context.position.y < 276.6,
    `Guinea should stop close to the desk front: ${JSON.stringify(context.position)}`);
});

test('the full office route lets Guinea inspect the contract, accounts, diary and car', (t) => {
  // sound.history는 같은 소리를 40ms 안에 다시 내면 빼므로, 빠른 테스트에서는 앞 테스트 영향을 받습니다.
  // 그래서 play 호출을 직접 기록합니다(테스트가 끝나면 원래대로 돌아감).
  const played = [];
  t.mock.method(sound, 'play', (name) => { played.push(name); return true; });
  const context = setup();
  const { spots } = OFFICE_INVESTIGATION;
  for (const id of ['memo', 'calendar']) {
    walkTo(context, spots[id].x, spots[id].y);
    interact(context);
    if (id === 'memo') {
      interact(context);
      interact(context);
    }
  }
  interact(context);
  interact(context);
  for (const id of ['diary', 'car']) {
    if (id === 'car') {
      walkTo(context, 470, spots[id].y);
      walkAxis(context, 'x', spots[id].x - 16);
    } else walkTo(context, spots[id].x, spots[id].y);
    interact(context);
    if (id === 'diary') {
      for (let i = 0; i < 5; i++) update(context, { commands: ['right'] });
      interact(context);
      interact(context);
    }
  }
  closeTalk(context);
  walkAxis(context, 'x', 470);
  walkAxis(context, 'y', spots.curtain.y);
  walkAxis(context, 'x', spots.curtain.x);
  interact(context);
  walkAxis(context, 'x', 260);
  context.bangRects.length = 0;
  context.game.draw();
  const safeAreaMarkerPixels = () => context.bangRects.filter(([x, y]) =>
    Math.abs(x - spots.safe.mark.x) <= 30 && y <= spots.safe.mark.y && y >= spots.safe.mark.y - 30);
  assert.ok(safeAreaMarkerPixels().length > 0, 'the unopened safe should show its marker centered above it');
  assert.ok(safeAreaMarkerPixels().every(([x]) => Math.abs(x - spots.safe.mark.x) <= 8),
    'the safe marker should not be duplicated beside the safe');
  enterCode(context);
  context.bangRects.length = 0;
  context.game.draw();
  assert.equal(safeAreaMarkerPixels().length, 0, 'the safe marker should disappear after it opens');
  for (const id of ['settlement', 'management', 'contract']) {
    walkAxis(context, 'y', spots[id].y);
    walkAxis(context, 'x', spots[id].x);
    interact(context);
  }
  assert.deepEqual(context.result(), { success: true, score: 7 }, JSON.stringify({ report: context.reports.at(-1), position: context.position }));
  for (const effect of ['interact', 'door-open', 'key-correct', 'key-clack', 'progress-up', 'game-clear']) {
    assert.ok(played.includes(effect), `expected ${effect} sound`);
  }
  assert.ok(!played.includes('target-near'), 'the exclamation mark should not play an alert sound');
});

test('the room uses the new assets, preserves clues in the drawer, and reveals the safe behind the curtain', () => {
  const previous = { ...art.office };
  const back = {}, desk = {}, deskOpen = {}, sofa = {}, table = {}, rug = {};
  const curtainL = {}, curtainR = {}, curtainOpenL = {};
  const note = {}, carKey = {}, safe = {}, cabinet = {}, calendar = {}, trophy = {}, carPhoto = {}, diary = {}, docs = {};
  Object.assign(art.office, {
    back, desk, deskOpen, sofa, table, rug,
    curtainL, curtainR, curtainOpenL, note, carKey, safe, cabinet, calendar, trophy, carPhoto, diary, docs,
  });
  try {
    const officeSpots = storySteps.find(({ id }) => id === 'office-investigation').spots;
    const context = setup({ spots: { memo: officeSpots.memo, curtain: officeSpots.curtain }, complete: [] });
    const imagePositions = (image) => context.imageCalls
      .filter(([drawn]) => drawn === image)
      .map(([, x, y, w, h]) => [x, y, w, h]);
    const assertMarkerAbove = (image, spot, gap = 12) => {
      const [x, y, w] = imagePositions(image)[0];
      assert.equal(spot.mark.x, x + w / 2);
      assert.equal(y - spot.mark.y, gap);
    };
    assert.equal(imagePositions(note).length, 0, 'the clue note should stay hidden until the drawer is inspected');
    assert.equal(imagePositions(carKey).length, 0, 'the car key should not be drawn');
    assert.equal(imagePositions(cabinet).length, 0, 'the cabinet should be removed from the room');
    assert.ok(officeArt.back.endsWith('bg-boss-office-topview-empty-new.png'));
    assert.ok(officeArt.desk.endsWith('boss-desk-large-top.png'));
    assert.ok(officeArt.curtainOpenL.endsWith('curtain-open-left-top.png'));
    assert.ok(officeArt.rug.endsWith('red-gold-rug.png'));
    assert.equal(officeArt.chair, undefined);
    assert.equal(officeArt.computerKeyboard, undefined);
    assert.equal(officeArt.armchair, undefined);
    assert.equal(officeArt.decanter, undefined);
    assert.ok(imagePositions(back).some(([x, y, w, h]) => x === 0 && y === 0 && w === 640 && h === 360));
    assert.ok(imagePositions(rug).some(([x, y, w, h]) => x === 198 && y === 168 && w === 210 && h === 140),
      'the smaller rug should fit between the sofa and desk');
    assert.ok(imagePositions(desk).some(([x, y, w, h]) => x === 438 && y === 190 && w === 144 && h === 96));
    assert.ok(!context.rectCalls.some(({ args }) =>
      [[488, 254, 44, 44], [515, 210, 38, 24]].some((position) =>
        position.every((value, index) => args[index] === value))),
    'removed chair and computer must not render as fallback rectangles');
    assert.deepEqual(imagePositions(sofa), [[50, 154, 128, 64]],
      'one sofa should remain in its original horizontal orientation');
    assert.ok(imagePositions(table).some(([x, y, w, h]) => x === 70 && y === 226 && w === 80 && h === 48),
      'the table should sit in front of the remaining sofa');
    assert.ok(imagePositions(curtainL).some(([x, y, w, h]) => x === 140 && y === 40 && w === 160 && h === 112));
    assert.ok(imagePositions(curtainR).some(([x, y, w, h]) => x === 300 && y === 40 && w === 160 && h === 112));
    assert.ok(imagePositions(calendar).some(([x, y]) => x === 500 && y === 65));
    assert.deepEqual(imagePositions(trophy), [[80, 85, 32, 32], [105, 85, 32, 32]],
      'the matching trophies should be side by side');
    assert.ok(imagePositions(carPhoto).some(([x, y]) => x === 540 && y === 70));
    assertMarkerAbove(calendar, OFFICE_INVESTIGATION.spots.calendar);
    assertMarkerAbove(diary, OFFICE_INVESTIGATION.spots.diary);
    assertMarkerAbove(carPhoto, OFFICE_INVESTIGATION.spots.car);
    assert.ok(context.rectCalls.some(({ fill, args }) =>
      fill === '#d9534f' && args[0] === 512 && args[1] === 97 && args[2] === 9 && args[3] === 7),
    'the calendar highlight should align with the relocated calendar');
    assert.equal(imagePositions(safe).length, 0, 'the safe should stay hidden behind the closed curtain');
    assert.ok(context.rectCalls.some(({ fill, args }) => fill === '#4b302d' && args[0] === 220),
      'the code should draw a pixel shadow under the curtain');
    const initialMarkers = context.bangRects;
    assert.ok(initialMarkers.some(([x]) => Math.abs(x - OFFICE_INVESTIGATION.spots.memo.mark.x) <= 6),
      'the drawer should have an exclamation mark');
    assert.ok(initialMarkers.every(([x, y]) => Math.abs(x - OFFICE_INVESTIGATION.spots.curtain.mark.x) > 12
      || Math.abs(y - OFFICE_INVESTIGATION.spots.curtain.mark.y) > 20),
    'the curtain should not show an exclamation mark');

    walkTo(context, OFFICE_INVESTIGATION.spots.memo.x, OFFICE_INVESTIGATION.spots.memo.y);
    interact(context);
    assert.ok(imagePositions(deskOpen).length > 0, 'inspecting the desk should open its drawer');
    assert.ok(imagePositions(note).some(([x, y, w, h]) =>
      x === 540 && y === 257 && w === 16 && h === 11),
    'the clue note should be drawn inside the open drawer');
    assertMarkerAbove(note, OFFICE_INVESTIGATION.spots.memo, 11);
    assert.ok(context.rectCalls.some(({ fill, args }) =>
      fill === '#fffdf5' && args[0] === 88 && args[1] === 20 && args[2] === 464 && args[3] === 330),
    'the memo should use the same page size as the diary');
    const memoLines = context.textCalls.filter(([value]) =>
      ['금고 비밀번호는 까먹지 않게', '중요한 날짜 4자리로 해둬야겠어.', '일기에도 특별하게 적어두면', '고품격 아재개그는 나만 이해하겠지 ㅎㅎ'].includes(value));
    assert.equal(memoLines.length, 4);
    assert.ok(memoLines.every(([, x, , width, height, size]) =>
      x === 120 && width === 400 && height === 44 && size === 14),
    'the memo content should use the diary text size and line spacing');
    assert.equal(memoLines[1][2] - memoLines[0][2], 40);
    assert.ok(context.textCalls.some(([value, x, y, size]) =>
      value === 'MEMO' && x === 320 && y === 82 && size === 20),
    'the memo heading should read MEMO in the diary heading style');
    assert.ok(context.textAlignCalls.some(([horizontal, vertical]) =>
      horizontal === 'center' && vertical === 'center'));

    context.imageCalls.length = 0;
    context.bangRects.length = 0;
    context.game.update(.03, { commands: ['act'] });
    context.game.draw();
    assert.deepEqual(imagePositions(note), [[540, 257, 16, 11]],
      'Space should close the enlarged note and leave the drawer note in place');
    assert.equal(context.reports.at(-1).talk?.text, '일기에 금고 비밀번호 힌트가 있나보다.');
    interact(context);
    assert.ok(context.bangRects.some(([x]) => Math.abs(x - OFFICE_INVESTIGATION.spots.memo.mark.x) > 6),
      'after opening the drawer, other objects should show exclamation marks');

    context.bangRects.length = 0;
    context.imageCalls.length = 0;
    interact(context);
    context.game.draw();
    assert.ok(context.rectCalls.some(({ fill, args }) =>
      fill === '#fffdf5' && args[0] === 88 && args[1] === 20),
    'the memo should be available to review after its exclamation mark disappears');
    assert.ok(context.bangRects.every(([x]) => Math.abs(x - OFFICE_INVESTIGATION.spots.memo.mark.x) > 6),
      'reviewing the memo should not restore its exclamation mark');
    interact(context);

    walkTo(context, OFFICE_INVESTIGATION.spots.calendar.x, OFFICE_INVESTIGATION.spots.calendar.y);
    interact(context);
    interact(context);
    walkTo(context, OFFICE_INVESTIGATION.spots.curtain.x, OFFICE_INVESTIGATION.spots.curtain.y);
    interact(context);

    context.imageCalls.length = 0;
    context.game.draw();
    assert.equal(context.reports.at(-1).talk, null,
      'opening the curtain should not show a dialogue box');
    assert.equal(officeSpots.curtain, undefined,
      'the curtain should not have a dialogue entry');
    assert.ok(imagePositions(curtainOpenL).some(([x, y]) => x === 140 && y === 40));
    assert.ok(imagePositions(safe).some(([x, y, w, h]) => x === 220 && y === 92 && w === 48 && h === 48),
      'opening the curtain should reveal the safe');
    assertMarkerAbove(safe, OFFICE_INVESTIGATION.spots.safe);
    assert.ok(context.imageCalls.findIndex(([drawn]) => drawn === safe)
      < context.imageCalls.findIndex(([drawn]) => drawn === curtainOpenL),
    'the safe should render behind the open curtain');
    assert.ok(imagePositions(curtainR).some(([x, y]) => x === 300 && y === 40),
      'the right curtain panel should stay in place');
    walkTo(context, OFFICE_INVESTIGATION.spots.safe.x, OFFICE_INVESTIGATION.spots.safe.y);
    enterCode(context);
    context.imageCalls.length = 0;
    context.game.draw();
    assert.deepEqual(imagePositions(art.office.docs), [
      [190, 160, 32, 21], [222, 160, 32, 21], [254, 160, 32, 21],
    ], 'the documents should be arranged directly in front of the safe');
  } finally {
    for (const key of Object.keys(art.office)) delete art.office[key];
    Object.assign(art.office, previous);
  }
});

test('the boss diary pages turn between dated entries with corner arrow buttons', () => {
  const context = setup();
  const { spots } = OFFICE_INVESTIGATION;
  walkTo(context, spots.memo.x, spots.memo.y);
  interact(context);
  interact(context);
  interact(context);
  walkTo(context, spots.diary.x, spots.diary.y);
  context.textCalls.length = 0;
  interact(context);

  const renderedText = () => context.textCalls.map(([value]) => value).join('\n');
  const dates = ['2026/01/30', '2026/04/14', '2026/05/31', '2026/10/04', '2026/11/07', '2026/12/17'];
  const entries = [
    ['소속사 운영이 힘들다...', '하지만 무슨 수를 써서라도', '반드시 난 부자가 될 거야.'],
    ['스타성 있는 기니피그 한 마리를 발견했다.', '지능이 그렇게 높은 것 같지도 않고..', '얘를 잘만 키우면 떼돈을 벌 것 같다.'],
    ['기니를 초고속으로 데뷔시켰다.', '미디어 반응은 꽤 나쁘지 않다.', '역시 내 안목이란.', '벌써부터 돈냄새가 솔솔 나는 기분~'],
    ['일평생 본 적 없는 금액이 통장에 찍혀 있다.', '영원한 드림카였던 람보르기니도 계약했다.', '영 머리가 나쁘면 정산이 이상한 줄도 모른다 ㅋ', '사장의 삶이 이렇게 행복하다니..'],
    ['만약에 기니가 회사 나간다고 하면', '터뜨릴 이슈를 좀 모아야겠다.', '기자 인맥도 미리 좀 쌓아둬야겠다.'],
    ['갑자기 누가 내 금고를 털어가는 악몽을 꿨다.', '깨자마자 얼마나 식겁했는지..', '불법 침입이 감지되면 3분 안에', '보안업체가 출동하도록 해야겠다.'],
  ];

  assert.ok(renderedText().includes(dates[0]));
  assert.ok(renderedText().includes('방향키·Space·화면 클릭으로 넘기기 · 마지막 쪽에서 Space로 닫기'));
  assert.ok(entries[0].every((line) => renderedText().includes(line)), renderedText());
  const firstPageLines = context.textCalls.filter(([value]) => entries[0].includes(value));
  assert.equal(firstPageLines.length, entries[0].length);
  assert.ok(firstPageLines.every(([, x, , width, height, size]) =>
    x === 120 && width === 400 && height === 44 && size === 14 && x + width / 2 === 320),
  'diary sentences should share the same centered text area');
  assert.ok(context.textAlignCalls.some(([horizontal, vertical]) =>
    horizontal === 'center' && vertical === 'center'),
  'diary body text should be center-aligned');
  assert.equal(firstPageLines[0][2], 127, 'the first sentence should sit closer to the date divider');
  assert.equal(firstPageLines[1][2] - firstPageLines[0][2], 40,
    'sentences should have 40 pixels of vertical spacing');
  assert.equal(context.triangleCalls.length, 2, 'both page-turn arrows should be drawn');
  assert.deepEqual(context.triangleCalls[0], [132, 285, 154, 270, 154, 300]);
  assert.deepEqual(context.triangleCalls[1], [508, 285, 486, 270, 486, 300]);

  for (let page = 1; page < dates.length; page++) {
    context.textCalls.length = 0;
    context.game.update(.03, { commands: ['right'] });
    context.game.draw();
    assert.ok(renderedText().includes(dates[page]));
    assert.ok(entries[page].every((line) => renderedText().includes(line)),
      `diary page ${page + 1} missing text: ${renderedText()}`);
    const firstLine = context.textCalls.find(([value]) => value === entries[page][0]);
    assert.equal(firstLine[1], 120);
    assert.equal(firstLine[2], 127, `diary page ${page + 1} should start on the same line`);
  }
  context.textCalls.length = 0;
  context.game.update(.03, { commands: ['right'] });
  context.game.draw();
  assert.ok(renderedText().includes(dates.at(-1)), 'the final page should not advance past the last entry');

  context.textCalls.length = 0;
  context.game.update(.03, { commands: ['left'] });
  context.game.draw();
  assert.ok(renderedText().includes(dates[dates.length - 2]));
  context.textCalls.length = 0;
  context.game.update(.03, { commands: ['act'] });
  context.rectCalls.length = 0;
  context.imageCalls.length = 0;
  context.game.draw();
  assert.ok(!renderedText().includes(dates[dates.length - 2]), 'Space should close the diary');
  if (art.office.diary) {
    assert.ok(context.imageCalls.some(([image, x, y, w, h]) =>
      image === art.office.diary && x === 202 && y === 174 && w === 32 && h === 27),
    'the diary should remain on the desk after closing its contents');
  } else {
    assert.ok(context.rectCalls.some(({ fill }) => fill === '#8b2f2f'),
      'the diary placeholder should remain on the desk after closing its contents');
  }
});

test('Space and clicking either side of the diary turn pages', () => {
  const context = setup();
  const { spots } = OFFICE_INVESTIGATION;
  walkTo(context, spots.memo.x, spots.memo.y);
  interact(context);
  interact(context);
  interact(context);
  walkTo(context, spots.diary.x, spots.diary.y);
  interact(context);

  context.game.update(.03, { commands: ['act'] });
  context.game.draw();
  assert.ok(context.textCalls.some(([value]) => value === '2026/04/14'),
    'Space should advance to the next diary page');

  assert.equal(context.game.pointer(500, 180), true, 'clicking the right page should be handled');
  context.textCalls.length = 0;
  context.game.draw();
  assert.ok(context.textCalls.some(([value]) => value === '2026/05/31'),
    'clicking the right page should advance the diary');

  assert.equal(context.game.pointer(140, 180), true, 'clicking the left page should be handled');
  context.textCalls.length = 0;
  context.game.draw();
  assert.ok(context.textCalls.some(([value]) => value === '2026/04/14'),
    'clicking the left page should turn back');
});

test('the diary keeps its exclamation mark until all six pages are read', () => {
  const context = setup();
  const { spots } = OFFICE_INVESTIGATION;
  const diaryMarkShown = () => {
    context.bangRects.length = 0; context.game.draw();
    return context.bangRects.some(([bx, by]) => Math.abs(bx - spots.diary.mark.x) < 12 && Math.abs(by - spots.diary.mark.y) < 20);
  };
  walkTo(context, spots.memo.x, spots.memo.y);
  interact(context); interact(context); // 메모 열고 닫기
  interact(context); // 메모를 읽은 뒤 기니 대사 닫기
  walkTo(context, spots.diary.x, spots.diary.y);
  assert.ok(diaryMarkShown(), 'the diary should start with an exclamation mark');
  interact(context); // 일기 열기
  update(context, { commands: ['right'] });
  context.game.pointer(20, 20); // 일기 바깥을 눌러 2쪽에서 닫기
  assert.ok(diaryMarkShown(), 'closing early should keep the exclamation mark');
  interact(context); // 다시 열기
  for (let i = 0; i < 5; i++) update(context, { commands: ['right'] });
  interact(context); // 6쪽에서 닫기
  assert.ok(!diaryMarkShown(), 'reading to the last page should clear the exclamation mark');
});

test('reading both the memo and diary prompts Guinea to find the safe and its code', () => {
  const context = setup();
  const { spots } = OFFICE_INVESTIGATION;
  const hasMarker = (spot) => context.bangRects.some(([x, y]) =>
    Math.abs(x - spot.mark.x) <= 6 && Math.abs(y - spot.mark.y) <= 20);
  walkTo(context, spots.memo.x, spots.memo.y);
  interact(context);
  interact(context);
  assert.equal(context.reports.at(-1).talk?.text, '일기에 금고 비밀번호 힌트가 있나보다.');
  interact(context);
  context.bangRects.length = 0;
  context.game.draw();
  assert.ok(hasMarker(spots.diary), 'the diary should be the only marked next step');
  assert.ok(!hasMarker(spots.calendar),
    'the calendar clue mark should wait until the diary is read');

  walkTo(context, spots.diary.x, spots.diary.y);
  interact(context);
  for (let page = 0; page < 5; page++) update(context, { commands: ['right'] });
  interact(context);
  assert.equal(context.reports.at(-1).talk?.text,
    '사장실 금고 위치와 비밀번호를 3분 안에 빨리 찾아야겠기니!');
  interact(context);
  context.bangRects.length = 0;
  context.game.draw();
  assert.ok(hasMarker(spots.calendar),
    'the calendar clue mark should appear after the diary is read');
});

test('the memo displays the updated four lines', () => {
  const context = setup(storySteps.find(({ id }) => id === 'office-investigation'));
  closeTalk(context);
  const { spots } = OFFICE_INVESTIGATION;
  walkTo(context, spots.memo.x, spots.memo.y);
  interact(context);
  context.textCalls.length = 0;
  context.game.draw();
  for (const line of [
    '금고 비밀번호는 까먹지 않게',
    '중요한 날짜 4자리로 해둬야겠어.',
    '일기에도 특별하게 적어두면',
    '고품격 아재개그는 나만 이해하겠지 ㅎㅎ',
  ]) {
    assert.ok(context.textCalls.some(([value]) => value === line), `memo should show: ${line}`);
  }
});

test('checked evidence can be opened again after its exclamation mark is gone', () => {
  const context = setup({ spots: { calendar: [{ speaker: '기니', text: '달력 다시 보기' }] }, complete: [] });
  const { spots } = OFFICE_INVESTIGATION;
  walkTo(context, spots.memo.x, spots.memo.y);
  interact(context); interact(context); // 메모 확인
  interact(context); // 메모를 읽은 뒤 기니 대사 닫기
  interact(context); // 메모 다시 열기
  assert.ok(context.textCalls.some(([value]) => value === 'MEMO'), 'the memo should open again');
  interact(context); // 닫기
  walkTo(context, spots.diary.x, spots.diary.y);
  interact(context); for (let i = 0; i < 5; i++) update(context, { commands: ['right'] }); interact(context);
  interact(context);
  context.textCalls.length = 0;
  interact(context); // 다 읽은 일기 다시 열기
  assert.ok(context.textCalls.some(([value]) => value === '2026/01/30'), 'the diary should reopen from the first page');
  context.game.pointer(20, 20); // 일기 바깥을 눌러 닫기
  walkTo(context, spots.calendar.x, spots.calendar.y);
  interact(context); interact(context); // 달력 확인(대사 1줄)
  interact(context); // 다시 보기
  assert.equal(context.reports.at(-1).talk?.text, '달력 다시 보기', 'the calendar line should play again');
});

test('the office investigation has a three-minute timer and flashing red lights in its final twenty seconds', () => {
  const context = setup();
  assert.equal(context.reports.at(-1).seconds, 180);

  context.game.update(159, {});
  context.game.draw();
  assert.equal(context.reports.at(-1).seconds, 21);
  assert.ok(!context.rectCalls.some(({ fill }) =>
    Array.isArray(fill) && fill[0] === 255 && fill[1] === 0 && fill[2] === 0),
  'the emergency light should stay off before the final twenty seconds');

  context.rectCalls.length = 0;
  context.game.update(1, {});
  context.game.draw();
  assert.equal(context.reports.at(-1).seconds, 20);
  assert.ok(context.rectCalls.some(({ fill, args }) =>
    Array.isArray(fill) && fill[0] === 255 && fill[1] === 0 && fill[2] === 0
      && args[0] === 0 && args[1] === 0 && args[2] === 640 && args[3] === 360),
  'red emergency light should wash over the whole room');

  context.rectCalls.length = 0;
  context.game.update(.5, {});
  context.game.draw();
  assert.equal(context.reports.at(-1).seconds, 19.5);
  assert.ok(!context.rectCalls.some(({ fill }) =>
    Array.isArray(fill) && fill[0] === 255 && fill[1] === 0 && fill[2] === 0),
  'the emergency light should switch off between flashes');

  context.game.update(19.5, {});
  assert.deepEqual(context.result(), {
    success: false,
    score: 0,
    reason: '보안업체가 출동했어요!',
  });
});

test('the sofa blocks Guinea from walking underneath it', () => {
  const context = setup();
  walkAxis(context, 'x', 100);
  for (let frame = 0; frame < 100; frame++) update(context, { x: 0, y: -1 });
  assert.ok(context.position.y >= 221,
    `Guinea should stop below the sofa: ${JSON.stringify(context.position)}`);
});

// 대화창이 닫힐 때까지 Space
function closeTalk(context) {
  for (let i = 0; i < 20 && context.reports.at(-1).talk; i++) interact(context);
  assert.equal(context.reports.at(-1).talk, null, 'the talk window should close');
}

test('documents stay in front of the safe after reading them, and can be read again', () => {
  const step = storySteps.find(({ id }) => id === 'office-investigation');
  const context = setup(step);
  closeTalk(context);
  const { spots } = OFFICE_INVESTIGATION;
  walkTo(context, spots.curtain.x, spots.curtain.y);
  interact(context);
  walkTo(context, spots.safe.x, spots.safe.y);
  interact(context); // 키패드 + '네 자리 비밀번호라…' 대사
  closeTalk(context);
  enterCode(context, '1004', false);
  closeTalk(context);
  walkAxis(context, 'y', spots.settlement.y);
  walkAxis(context, 'x', spots.settlement.x);
  interact(context);
  closeTalk(context);
  context.rectCalls.length = 0;
  context.bangRects.length = 0;
  context.game.draw();
  assert.ok(context.rectCalls.some(({ args }) => args.join() === '194,163,10,3'),
    'the settlement document should still be drawn after reading it');
  assert.ok(!context.bangRects.some(([x, y]) => Math.abs(x - spots.settlement.mark.x) <= 8 && y <= spots.settlement.mark.y && y >= spots.settlement.mark.y - 30),
    'only the settlement marker should disappear');
  interact(context);
  assert.equal(context.reports.at(-1).talk?.text, step.spots.settlement[0].text, 'the document can be read again');
});

test('after every marker is checked, Guinea wonders where the safe is, then hints at the floor 30 seconds later', () => {
  const step = storySteps.find(({ id }) => id === 'office-investigation');
  const context = setup(step);
  closeTalk(context);
  const { spots } = OFFICE_INVESTIGATION;
  walkTo(context, spots.memo.x, spots.memo.y);
  interact(context); // 메모 열기
  interact(context); // 메모 닫기
  closeTalk(context);
  walkTo(context, spots.diary.x, spots.diary.y);
  interact(context);
  for (let page = 0; page < 5; page++) update(context, { commands: ['right'] });
  interact(context);
  closeTalk(context);
  for (const id of ['calendar', 'car']) {
    assert.notEqual(context.reports.at(-1).talk?.text, '금고가 과연 어디 있을까기니?', `no hint while ${id} still has a marker`);
    walkTo(context, spots[id].x, spots[id].y);
    interact(context);
    while (context.reports.at(-1).talk && context.reports.at(-1).talk.text !== '금고가 과연 어디 있을까기니?') interact(context);
  }
  update(context);
  assert.equal(context.reports.at(-1).talk?.text, '금고가 과연 어디 있을까기니?');
  closeTalk(context);
  for (let t = 0; t < 29; t += .5) { context.game.update(.5, {}); context.game.draw(); }
  assert.equal(context.reports.at(-1).talk, null, 'the floor hint should wait 30 seconds');
  for (let t = 0; t < 2; t += .5) { context.game.update(.5, {}); context.game.draw(); }
  assert.equal(context.reports.at(-1).talk?.text, '뭔가 흔적이 있을 거야. 바닥을 자세히 봐야겠기니!');
  closeTalk(context);
  for (let t = 0; t < 40; t += .5) { context.game.update(.5, {}); context.game.draw(); }
  assert.equal(context.reports.at(-1).talk, null, 'each hint appears only once');
});

test('no safe hints appear once the curtain is already open', () => {
  const step = storySteps.find(({ id }) => id === 'office-investigation');
  const context = setup(step);
  closeTalk(context);
  const { spots } = OFFICE_INVESTIGATION;
  walkTo(context, spots.curtain.x, spots.curtain.y);
  interact(context);
  for (let t = 0; t < 60; t += .5) { context.game.update(.5, {}); context.game.draw(); }
  assert.ok(!context.reports.some(({ talk }) => talk?.text === '금고가 과연 어디 있을까기니?' || talk?.text?.startsWith('뭔가 흔적')));
});

test('the closed curtains hang still in straight folds and fold into the tied shape when opened', () => {
  const previous = { ...art.office };
  const curtainL = { width: 240, height: 168 }, curtainR = { width: 240, height: 168 }, curtainOpenL = { width: 240, height: 168 };
  Object.assign(art.office, { curtainL, curtainR, curtainOpenL });
  const rowsOf = (context, image) => context.imageCalls.filter(([img, , , , dh]) => img === image && dh === 1.5);
  const redraw = (context) => { context.imageCalls.length = 0; context.game.draw(); };
  try {
    const context = setup();
    const { spots } = OFFICE_INVESTIGATION;
    redraw(context);
    for (const image of [curtainL, curtainR]) {
      const fabric = rowsOf(context, image).filter(([, , dy]) => dy < 143); // 밑단(아래 9px) 위의 천
      assert.ok(fabric.length > 50, 'the fabric is drawn row by row');
      assert.equal(new Set(fabric.map(([, , , , , , sy]) => sy)).size, 1, 'every fabric row uses the same source row, so the folds are straight');
    }
    assert.ok(rowsOf(context, curtainL).every(([, dx]) => dx === PROPS_CURTAIN_X), 'the curtain is still while Guinea is far away');

    walkTo(context, spots.curtain.x, spots.curtain.y);
    for (let i = 0; i < 20; i++) {
      update(context);
      redraw(context);
      assert.ok(rowsOf(context, curtainL).every(([, dx]) => dx === PROPS_CURTAIN_X), 'the curtain does not sway even when Guinea is close(힌트가 너무 쉬워서 뺌)');
    }
    assert.ok(rowsOf(context, curtainR).every(([, dx]) => dx === 300), 'the right curtain stays still');

    interact(context);
    update(context); // 한 프레임 뒤(0.03초)
    redraw(context);
    assert.ok(!context.imageCalls.some(([image]) => image === curtainOpenL), 'the tied picture waits until the fold finishes');
    const widths = rowsOf(context, curtainL).map(([, , , dw]) => dw);
    assert.ok(Math.min(...widths) < 160, 'the curtain starts folding toward the tie');
    for (let i = 0; i < 20; i++) update(context);
    redraw(context);
    assert.ok(context.imageCalls.some(([image]) => image === curtainOpenL), 'after the fold the tied picture is shown');
    assert.equal(rowsOf(context, curtainL).length, 0);
  } finally {
    for (const key of Object.keys(art.office)) delete art.office[key];
    Object.assign(art.office, previous);
  }
});
const PROPS_CURTAIN_X = 140;

test('after reading the whole diary, Guinea mutters the boss-diary line for 3 seconds once', () => {
  const line = '사장은 안 어울리게 무슨 일기니';
  const context = setup({ spots: {}, complete: [], asides: { diary: line } });
  const { spots } = OFFICE_INVESTIGATION;
  const shown = () => context.textCalls.some(([value]) => value === line);
  walkTo(context, spots.memo.x, spots.memo.y);
  interact(context); interact(context); interact(context);
  walkTo(context, spots.diary.x, spots.diary.y);
  interact(context);
  for (let page = 0; page < 5; page++) interact(context);
  context.textCalls.length = 0;
  interact(context); // 마지막 쪽에서 닫기
  // 닫으면 이어지는 대사(금고 3분)가 있으면 그게 끝난 뒤에 뜸
  for (let i = 0; i < 4 && context.reports.at(-1)?.talk; i++) interact(context);
  context.textCalls.length = 0;
  update(context);
  assert.ok(shown(), 'the line appears once the diary is closed and no talk is open');
  for (let i = 0; i < 90; i++) update(context);
  context.textCalls.length = 0;
  update(context);
  assert.equal(shown(), true, 'still there before 3 seconds');
  for (let i = 0; i < 12; i++) update(context);
  context.textCalls.length = 0;
  update(context);
  assert.equal(shown(), false, 'gone after about 3 seconds');
  walkTo(context, spots.diary.x, spots.diary.y);
  interact(context);
  for (let page = 0; page < 6; page++) interact(context);
  for (let i = 0; i < 4; i++) update(context);
  context.textCalls.length = 0;
  update(context);
  assert.equal(shown(), false, 'reading it again does not repeat the line');
});
