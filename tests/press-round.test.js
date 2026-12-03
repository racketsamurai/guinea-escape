import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSchedule, judgeTyping, favorScore, dodgeScore, clampOpinion, createDodge, QUESTIONS, KINDS, OPINION, TYPE_SECONDS } from '../games/press/round.js';
import { storySteps } from '../story/script.js';

// 0~1 사이 값을 차례로 돌려주는 가짜 랜덤
const seq = (...values) => { let i = 0; return () => values[i++ % values.length]; };

test('schedule: 3 rounds, each round has favor·neutral·attack once, each reporter asks once, no repeated question', () => {
  for (const random of [Math.random, seq(.1, .9, .5, .3), () => 0, () => .999]) {
    const s = buildSchedule({ random });
    assert.equal(s.length, 9);
    for (let round = 0; round < 3; round++) {
      const items = s.filter((x) => x.round === round);
      assert.deepEqual(items.map((x) => x.kind).sort(), [...KINDS].sort());
      assert.deepEqual(items.map((x) => x.reporter).sort(), [0, 1, 2]);
    }
    const asks = s.map((x) => x.question.ask);
    assert.equal(new Set(asks).size, 9, 'same question twice');
    for (const item of s.filter((x) => x.kind === 'neutral')) {
      const original = QUESTIONS.neutral.find((q) => q.ask === item.question.ask);
      assert.deepEqual([...item.question.choices].sort(), [...original.choices].sort(), 'choices are only shuffled');
    }
  }
});

test('favor answers are short enough for the 15 second timer', () => {
  assert.equal(TYPE_SECONDS, 15);
  for (const q of QUESTIONS.favor) assert.ok([...q.answer].length <= 25, q.answer);
});

test('typing: typed chars turn done (black), mistakes wrong (red), the rest todo (gray)', () => {
  const j = judgeTyping('정산은 없음', '정산를');
  assert.deepEqual(j.marks, ['done', 'done', 'wrong', 'todo', 'todo', 'todo']);
  assert.equal(j.wrong, 1);
  assert.equal(j.complete, false);
  assert.equal(judgeTyping('가나', '가나다').extra, 1);
  assert.equal(judgeTyping('가나', '가나다').complete, false);
});

test('typing: Korean composition is not judged until done, a matching last syllable completes the answer', () => {
  const j = judgeTyping('정산', '정사', true);
  assert.deepEqual(j.marks, ['done', 'composing']);
  assert.equal(j.complete, false);
  assert.equal(judgeTyping('정산', '정산', true).complete, true);
  assert.equal(judgeTyping('정산', '정산 ').complete, true, 'trailing space is fine');
});

test('opinion scores follow the agreed numbers', () => {
  assert.equal(OPINION.start, 30);
  assert.equal(favorScore(true), 12);
  assert.equal(favorScore(false), -8);
  assert.deepEqual(QUESTIONS.neutral.map((q) => q.choices.map(([, d]) => d).sort((a, b) => b - a)), QUESTIONS.neutral.map(() => [8, 3, -5]));
  assert.equal(dodgeScore(0), 6);
  assert.equal(dodgeScore(2), -6);
  assert.equal(dodgeScore(20), -15, 'one attack question loses at most 15');
  assert.equal(clampOpinion(130), 100);
  assert.equal(clampOpinion(-4), 0);
});

const ground = { y: 156, minX: 208, maxX: 432 };
function run(dodge, control, seconds = 20) {
  for (let t = 0; t < seconds && !dodge.done; t += 1 / 60) dodge.tick(1 / 60, control(dodge));
  return dodge;
}

test('dodge: every non-space letter of the question flies, standing still gets hit, then it ends', () => {
  const text = '사실 입니까?';
  const d = run(createDodge({ text, origin: { x: 320, y: 230 }, ground, startX: 320, random: () => .99 }), () => ({}));
  assert.equal(d.total, 6);
  assert.equal(d.launched, 6);
  assert.ok(d.hits >= 1, 'standing still under falling letters should be hit');
  assert.ok(d.hits <= 6);
  assert.equal(d.done, true);
});

test('dodge: a sideways letter hits a guinea that stays on the ground, a jump clears it', () => {
  const make = () => createDodge({ text: '틀려', origin: { x: 320, y: 230 }, ground, startX: 320, random: () => 0 });
  const right = () => ({ x: 1 }); // 오른쪽 끝으로 피해서 떨어지는 첫 글자는 피함
  const sweep = (d) => d.letters.find((l) => l.kind === 'sweep');
  const still = run(make(), right);
  assert.equal(sweep(still).kind, 'sweep');
  assert.equal(still.hits, 1);
  const jumper = run(make(), (d) => {
    const l = sweep(d), g = d.guinea;
    return { x: 1, jump: l.phase === 'fly' && g.x - l.x < 60 && g.x > l.x };
  });
  assert.equal(jumper.hits, 0);
  assert.equal(jumper.done, true);
});

test('press is the last game in the story and starts after the boss door', () => {
  const ids = storySteps.map((s) => s.id);
  assert.equal(ids.at(-1), 'press');
  assert.equal(ids.indexOf('press'), ids.indexOf('outro') + 1);
  const press = storySteps.find((s) => s.id === 'press');
  assert.equal(press.kind, 'game');
  assert.ok(press.brief?.goal);
});
