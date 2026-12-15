import test from 'node:test';
import assert from 'node:assert/strict';
import { ENDING, endingCrowd, endingPopupDue, endingLines } from '../app/ending-crowd.js';

test('the ending shows only the guineas for 3 seconds, then the thank-you popup', () => {
  assert.equal(ENDING.popupAt, 3);
  assert.equal(endingPopupDue(0), false);
  assert.equal(endingPopupDue(2.9), false);
  assert.equal(endingPopupDue(3), true);
});

test('small guineas gather on the plaza and hop a little, not all at once', () => {
  const crowd = endingCrowd(0);
  assert.ok(crowd.length >= 10, 'a crowd, not one or two');
  for (const g of crowd) {
    assert.ok(g.x > 0 && g.x < 960 && g.y > 400 && g.y <= 540, 'feet on the plaza, inside the screen');
    assert.ok(g.size <= 54, 'small guineas');
    assert.ok(!(g.x > 722 && g.y < 400), 'the university sign stays visible');
  }
  const lifts = [];
  for (let t = 0; t < 2; t += 0.05) lifts.push(...endingCrowd(t).map((g) => g.lift));
  assert.ok(Math.max(...lifts) > 0 && Math.max(...lifts) <= ENDING.hopHeight, 'a small hop');
  assert.ok(new Set(endingCrowd(0.1).map((g) => g.lift)).size > 1, 'they do not all hop in sync');
});

test('with reduced motion the guineas stand still', () => {
  for (const g of endingCrowd(1.3, { reduced: true })) assert.equal(g.lift, 0);
});

test('the thank-you text splits by name length: short names on one line, longer names on their own line', () => {
  assert.deepEqual(endingLines('기니'), ['기니들이 모두 “기니”에게', '고마워하고 있습니다']);
  assert.deepEqual(endingLines('햄찌네집'), ['기니들이 모두 “햄찌네집”에게', '고마워하고 있습니다']);
  assert.deepEqual(endingLines('든든한 고구마'), ['기니들이 모두 “든든한 고구마”에게', '고마워하고 있습니다']); // 랜덤 이름(6~8글자)도 두 줄
  assert.deepEqual(endingLines('가나다라마바사아'), ['기니들이 모두 “가나다라마바사아”에게', '고마워하고 있습니다']);
  assert.deepEqual(endingLines('가나다라마바사아자'), ['기니들이 모두', '“가나다라마바사아자”에게', '고마워하고 있습니다']);
  assert.deepEqual(endingLines('가나다라마바사아자차'), ['기니들이 모두', '“가나다라마바사아자차”에게', '고마워하고 있습니다']);
});
