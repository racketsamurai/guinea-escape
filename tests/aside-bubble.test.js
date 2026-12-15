import test from 'node:test';
import assert from 'node:assert/strict';
import { ASIDE, asideBox, createAside } from '../app/aside-bubble.js';
import { storySteps as STORY } from '../story/script.js';

test('the aside line waits for a free moment, then shows for 3 seconds once', () => {
  const aside = createAside();
  aside.queue('기니.. 안 기니..');
  aside.update(1, false);
  assert.equal(aside.text, null, 'not while a talk box or popup is open');
  aside.update(.1, true);
  assert.equal(aside.text, '기니.. 안 기니..');
  aside.update(1, false); aside.update(1, false);
  aside.update(2.8, true);
  assert.equal(aside.text, '기니.. 안 기니..', 'the 3 seconds only count while it can be seen');
  aside.update(.2, true);
  assert.equal(aside.text, null);
  aside.update(5, true);
  assert.equal(aside.text, null, 'it does not come back');
});

test('the aside bubble leans right of the guinea and stays on screen', () => {
  const mid = asideBox(320, 200, 100);
  assert.equal(mid.x, 320 - ASIDE.left);
  assert.ok(mid.tailX - ASIDE.tail * 2 >= 318 && mid.tailX - ASIDE.tail * 2 <= 324, 'tail tip points at the guinea');
  assert.ok(mid.y + mid.h < 200 - 16, 'above the head');
  const edge = asideBox(620, 200, 160);
  assert.ok(edge.x + edge.w <= 640 - ASIDE.margin);
  assert.ok(edge.tailX >= edge.x + 10 && edge.tailX <= edge.x + edge.w - 12);
});

test('the three easter-egg lines sit in the story script', () => {
  const step = (id) => STORY.find((s) => s.id === id);
  assert.equal(step('hall').asides.cooler, '복도가 뭐가 이렇게 기니');
  assert.equal(step('room').asides.mirror, '기니.. 안 기니..');
  assert.equal(step('office-investigation').asides.diary, '사장은 안 어울리게 무슨 일기니');
  assert.equal(step('room-night').asides, undefined, 'the evening room has no mirror line');
});
