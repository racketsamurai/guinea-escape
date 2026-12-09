import test from 'node:test';
import assert from 'node:assert/strict';
import { createOfficeInvestigation, OFFICE_INVESTIGATION } from '../games/office-investigation/game.js';
import { storySteps } from '../story/script.js';
import { art } from '../app/art.js';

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
  assert.ok(frames < 500, `could not walk to ${axis}=${target}`);
}

// 책상 아래 빈 줄(lane)로 내려가 가로로 이동한 뒤 목표까지 세로로 갑니다.
function walkTo(context, targetX, targetY) {
  walkAxis(context, 'y', OFFICE_INVESTIGATION.lane);
  walkAxis(context, 'x', targetX);
  walkAxis(context, 'y', targetY);
}

function interact(context) {
  update(context, { commands: ['act'] });
}

function navigate(context, input) {
  context.game.update(.19, { x: 0, y: 0, ...input });
  context.game.draw();
}

function enterCode(context) {
  interact(context); // open keypad
  interact(context); // 1
  for (let i = 0; i < 3; i++) navigate(context, { y: 1 }); // backspace, then 0
  navigate(context, { x: 1 }); // 0
  interact(context);
  interact(context);
  for (let i = 0; i < 3; i++) navigate(context, { y: -1 });
  navigate(context, { x: -1 });
  navigate(context, { y: 1 }); // 4
  interact(context);
  navigate(context, { x: 1 });
  navigate(context, { y: 1 });
  navigate(context, { y: 1 });
  navigate(context, { x: 1 }); // OK
  interact(context);
}

test('the office investigation follows chapter 05 and precedes its evidence wrap-up', () => {
  const ids = storySteps.map(({ id }) => id);
  assert.equal(ids[ids.indexOf('outro') + 1], 'office-investigation');
  assert.equal(storySteps.find(({ id }) => id === 'office-investigation').kind, 'explore');
  assert.equal(ids[ids.indexOf('office-investigation') + 1], 'office-evidence');
});

test('clues can be collected in any order, reveal the safe, and the 1004 keypad opens it', () => {
  const context = setup();
  const { spots } = OFFICE_INVESTIGATION;
  walkTo(context, spots.memo.x, spots.memo.y);
  interact(context);
  interact(context);
  walkTo(context, spots.trophy.x, spots.trophy.y);
  interact(context);
  walkTo(context, spots.calendar.x, spots.calendar.y);
  interact(context);
  walkTo(context, spots.bookcase.x, spots.bookcase.y);
  interact(context);
  for (let i = 0; i < 36; i++) update(context);
  walkTo(context, spots.safe.x, spots.safe.y);
  assert.ok(Math.hypot(context.position.x - spots.safe.x, context.position.y - spots.safe.y) < 42);
  const safePosition = { ...context.position };
  enterCode(context);
  assert.deepEqual(context.position, safePosition, 'keypad navigation should not move Guinea');
  assert.equal(context.result(), undefined);
  assert.ok(context.reports.at(-1).progress > .4);
});

test('the full office route lets Guinea inspect the contract, accounts, diary and car', () => {
  const context = setup();
  const { spots } = OFFICE_INVESTIGATION;
  for (const id of ['memo', 'trophy', 'calendar']) {
    walkTo(context, spots[id].x, spots[id].y);
    interact(context);
    if (id === 'memo') interact(context);
  }
  for (const id of ['diary', 'car']) {
    walkTo(context, spots[id].x, spots[id].y);
    interact(context);
    if (id === 'diary') { for (let i = 0; i < 5; i++) update(context, { commands: ['right'] }); interact(context); }
  }
  walkTo(context, spots.bookcase.x, spots.bookcase.y);
  interact(context);
  for (let i = 0; i < 36; i++) update(context);
  walkTo(context, spots.safe.x, spots.safe.y);
  enterCode(context);
  for (const id of ['settlement', 'management', 'contract']) {
    walkTo(context, spots[id].x, spots[id].y);
    interact(context);
  }
  assert.deepEqual(context.result(), { success: true, score: 10 }, JSON.stringify({ report: context.reports.at(-1), position: context.position }));
});

test('the drawer reveals its clue note, the car key is absent, and the bookshelves expose the safe beside the sofa', () => {
  const previous = { ...art.office };
  const desk = {}, deskOpen = {}, note = {}, carKey = {}, shelf = {}, safe = {}, cabinet = {}, sofa = {};
  Object.assign(art.office, { desk, deskOpen, note, carKey, shelf, safe, cabinet, sofa });
  try {
    const memo = storySteps.find(({ id }) => id === 'office-investigation').spots.memo;
    const context = setup({ spots: { memo }, complete: [] });
    const imagePositions = (image) => context.imageCalls
      .filter(([drawn]) => drawn === image)
      .map(([, x, y, w, h]) => [x, y, w, h]);

    assert.equal(imagePositions(note).length, 0, 'the clue note should stay hidden until the drawer is inspected');
    assert.equal(imagePositions(carKey).length, 0, 'the car key should not be drawn');
    assert.equal(imagePositions(cabinet).length, 0, 'the cabinet should be removed from the room');
    assert.ok(imagePositions(sofa).some(([x, y]) => x === 30 && y === 270), 'the sofa from the updated room layout should remain');
    assert.ok(imagePositions(shelf).some(([x, y]) => x === 446 && y === 66));
    assert.ok(imagePositions(shelf).some(([x, y]) => x === 492 && y === 66));
    const initialMarkers = context.bangRects;
    assert.ok(initialMarkers.length > 0, 'the drawer should have an exclamation mark');
    assert.ok(initialMarkers.every(([x]) => x >= 238 && x <= 250), JSON.stringify(initialMarkers));

    walkTo(context, OFFICE_INVESTIGATION.spots.memo.x, OFFICE_INVESTIGATION.spots.memo.y);
    interact(context);
    assert.ok(imagePositions(deskOpen).length > 0, 'inspecting the desk should open its drawer');
    assert.ok(imagePositions(note).some(([x, y, w, h]) =>
      x === 238 && y === 208 && w === 16 && h === 11),
    'the clue note should be drawn inside the open drawer');
    assert.ok(context.rectCalls.some(({ fill, args }) =>
      fill === '#fffdf5' && args[0] === 120 && args[1] === 36 && args[2] === 400 && args[3] === 266),
    'the note overlay should use a large white rectangle');
    assert.ok(context.textCalls.some(([value, x, y, width]) =>
      value === '금고 비밀번호는 기니의 데뷔일 네 자리다. 달력과 트로피에서 데뷔 날짜를 찾아라.'
        && x === 160 && y === 126 && width === 320 && x + width / 2 === 320),
    'the clue text should be centered inside the note');
    assert.ok(context.textAlignCalls.some(([horizontal, vertical]) =>
      horizontal === 'center' && vertical === 'center'));

    context.imageCalls.length = 0;
    context.bangRects.length = 0;
    context.game.update(.03, { commands: ['act'] });
    context.game.draw();
    assert.deepEqual(imagePositions(note), [[238, 208, 16, 11]],
      'Space should close the enlarged note and leave the drawer note in place');
    assert.ok(context.bangRects.some(([x]) => x < 238 || x > 250),
      'after opening the drawer, other objects should show exclamation marks');

    for (const id of ['trophy', 'calendar']) {
      walkTo(context, OFFICE_INVESTIGATION.spots[id].x, OFFICE_INVESTIGATION.spots[id].y);
      interact(context);
    }
    walkTo(context, OFFICE_INVESTIGATION.spots.bookcase.x, OFFICE_INVESTIGATION.spots.bookcase.y);
    interact(context);
    for (let i = 0; i < 36; i++) update(context);

    context.imageCalls.length = 0;
    context.game.draw();
    assert.ok(imagePositions(shelf).some(([x, y]) => x === 342 && y === 66));
    assert.ok(imagePositions(shelf).some(([x, y]) => x === 388 && y === 66));
    assert.ok(imagePositions(safe).some(([x, y]) => x === 468 && y === 90),
      'moving the bookshelves should expose the safe');
    assert.ok(context.imageCalls.findLastIndex(([drawn]) => drawn === safe)
      > context.imageCalls.findLastIndex(([drawn]) => drawn === shelf),
    'the exposed safe should draw over the moved bookshelves');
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
  walkTo(context, spots.diary.x, spots.diary.y);
  context.textCalls.length = 0;
  interact(context);

  const renderedText = () => context.textCalls.map(([value]) => value).join('\n');
  const dates = ['2026/01/30', '2026/04/14', '2026/05/31', '2026/11/07', '2026/12/08', '2026/12/17'];
  const entries = [
    ['요즘은 소속사 운영이 참 힘들다...', '어떤 수를 써서라도 난 부자가 될 거야'],
    ['스타성 있는 기니피그 한 마리를 발견했다', '지능이 그렇게 높은 것 같지도 않고..', '얘를 잘만 키우면 떼돈을 벌 것 같다'],
    ['기니를 초고속으로 데뷔시켰다', '미디어 반응은 꽤 나쁘지 않다', '역시 내 안목이란,,'],
    ['어느새 기니 광고비로만 수십억이 통장에 꽂힌다', '내 드림카였던 람보르기니도 한 대 뽑았다', '우하하'],
    ['누가 내 금고를 털어가는 악몽을 꿨다', '깨자마자 얼마나 식겁했는지...', '불법 침입이 감지되면 3분 안에 보안업체가 출동하도록 해야겠다'],
    ['얘는 아직도 정산이 이상한지 잘 모르는 것 같다 ㅋㅋ', '바보기니'],
  ];

  assert.ok(renderedText().includes(dates[0]));
  assert.ok(entries[0].every((line) => renderedText().includes(line)));
  const firstPageLines = context.textCalls.filter(([value]) => entries[0].includes(value));
  assert.equal(firstPageLines.length, entries[0].length);
  assert.ok(firstPageLines.every(([, x, , width, height, size]) =>
    x === 120 && width === 400 && height === 44 && size === 14 && x + width / 2 === 320),
  'diary sentences should use readable, centered text');
  assert.equal(firstPageLines[0][2], 140, 'the first sentence should sit closer to the date divider');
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
  assert.ok(context.rectCalls.some(({ fill, args }) =>
    fill === '#8b2f2f' && args[0] === 176 && args[1] === 177),
  'the diary should remain on the desk after closing its contents');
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
  walkTo(context, spots.diary.x, spots.diary.y);
  assert.ok(diaryMarkShown(), 'the diary should start with an exclamation mark');
  interact(context); // 일기 열기
  update(context, { commands: ['right'] });
  interact(context); // 2쪽에서 닫기
  assert.ok(diaryMarkShown(), 'closing early should keep the exclamation mark');
  interact(context); // 다시 열기
  for (let i = 0; i < 5; i++) update(context, { commands: ['right'] });
  interact(context); // 6쪽에서 닫기
  assert.ok(!diaryMarkShown(), 'reading to the last page should clear the exclamation mark');
});

test('checked evidence can be opened again after its exclamation mark is gone', () => {
  const context = setup({ spots: { calendar: [{ speaker: '기니', text: '달력 다시 보기' }] }, complete: [] });
  const { spots } = OFFICE_INVESTIGATION;
  walkTo(context, spots.memo.x, spots.memo.y);
  interact(context); interact(context); // 메모 확인
  interact(context); // 메모 다시 열기
  assert.ok(context.textCalls.some(([value]) => value === '서랍 속 메모'), 'the memo should open again');
  interact(context); // 닫기
  walkTo(context, spots.diary.x, spots.diary.y);
  interact(context); for (let i = 0; i < 5; i++) update(context, { commands: ['right'] }); interact(context);
  context.textCalls.length = 0;
  interact(context); // 다 읽은 일기 다시 열기
  assert.ok(context.textCalls.some(([value]) => value === '2026/01/30'), 'the diary should reopen from the first page');
  interact(context);
  walkTo(context, spots.calendar.x, spots.calendar.y);
  interact(context); interact(context); // 달력 확인(대사 1줄)
  interact(context); // 다시 보기
  assert.equal(context.reports.at(-1).talk?.text, '달력 다시 보기', 'the calendar line should play again');
});

test('the office investigation has a three-minute timer and flashing red lights in its final ten seconds', () => {
  const context = setup();
  assert.equal(context.reports.at(-1).seconds, 180);

  context.game.update(170, {});
  context.game.draw();
  assert.equal(context.reports.at(-1).seconds, 10);
  assert.ok(context.rectCalls.some(({ fill, args }) =>
    Array.isArray(fill) && fill[0] === 255 && fill[1] === 0 && fill[2] === 0
      && args[0] === 0 && args[1] === 0 && args[2] === 640 && args[3] === 360),
  'red emergency light should wash over the whole room');

  context.rectCalls.length = 0;
  context.game.update(.5, {});
  context.game.draw();
  assert.equal(context.reports.at(-1).seconds, 9.5);
  assert.ok(!context.rectCalls.some(({ fill }) =>
    Array.isArray(fill) && fill[0] === 255 && fill[1] === 0 && fill[2] === 0),
  'the emergency light should switch off between flashes');

  context.game.update(9.5, {});
  assert.deepEqual(context.result(), {
    success: false,
    score: 0,
    reason: '보안업체가 출동했어요!',
  });
});
