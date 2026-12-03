import test from 'node:test';
import assert from 'node:assert/strict';
import { createOfficeInvestigation, OFFICE_INVESTIGATION } from '../games/office-investigation/game.js';
import { storySteps } from '../story/script.js';

function setup(step = { spots: {}, complete: [] }) {
  const position = {};
  const reports = [];
  let result;
  const p = {
    CENTER: 'center', LEFT: 'left',
    background() {}, fill() {}, noStroke() {}, stroke() {}, noFill() {},
    rect() {}, textAlign() {}, textSize() {}, text() {}, image() {},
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
  return { game, position, reports, result: () => result };
}

function update(context, input = {}) {
  context.game.update(.03, input);
  context.game.draw();
}

function walkTo(context, targetX, targetY) {
  let frames = 0;
  while (Math.abs(context.position.x - targetX) > 2 && frames++ < 500) {
    update(context, { x: Math.sign(targetX - context.position.x), y: 0 });
  }
  assert.ok(frames < 500, `could not walk to x=${targetX}`);
  frames = 0;
  while (Math.abs(context.position.y - targetY) > 2 && frames++ < 500) {
    update(context, { x: 0, y: Math.sign(targetY - context.position.y) });
  }
  assert.ok(frames < 500, `could not walk to y=${targetY}`);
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
  walkTo(context, spots.trophy.x, spots.trophy.y);
  interact(context);
  walkTo(context, spots.memo.x, spots.memo.y);
  interact(context);
  walkTo(context, spots.calendar.x, spots.calendar.y);
  interact(context);
  walkTo(context, 325, 196); // move below the bookcase before crossing the room
  walkTo(context, spots.bookcase.x, spots.bookcase.y);
  interact(context);
  for (let i = 0; i < 22; i++) update(context);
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
  for (const id of ['trophy', 'memo', 'calendar']) {
    walkTo(context, spots[id].x, spots[id].y);
    interact(context);
  }
  walkTo(context, 325, 192);
  for (const id of ['diary', 'car']) {
    walkTo(context, spots[id].x, spots[id].y);
    interact(context);
  }
  walkTo(context, 365, 196);
  walkTo(context, spots.bookcase.x, spots.bookcase.y);
  interact(context);
  for (let i = 0; i < 22; i++) update(context);
  walkTo(context, spots.safe.x, spots.safe.y);
  enterCode(context);
  for (const id of ['settlement', 'management', 'contract']) {
    walkTo(context, spots[id].x, spots[id].y);
    interact(context);
  }
  assert.deepEqual(context.result(), { success: true, score: 10 }, JSON.stringify({ report: context.reports.at(-1), position: context.position }));
});
